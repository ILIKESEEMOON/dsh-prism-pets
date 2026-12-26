import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSync } from 'esbuild'
import { JSDOM } from 'jsdom'
import path from 'node:path'
import { createPrismPetsConfigStore } from '../src/client/config-store.ts'

const output = buildSync({
  stdin: {
    contents: "export { PetSettingsForm } from './src/client/settings-form.ts'",
    resolveDir: process.cwd(),
    loader: 'js',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  alias: {
    '@deepseek-ai/dsh-client-ui-primitives': path.resolve('node_modules/@deepseek-ai/dsh-client-ui-primitives/src/client/settings-form/form-model.ts'),
    '@deepseek-ai/dsh-client-store': path.resolve('tests/snapshot-store-shim.ts'),
  },
})
const { PetSettingsForm } = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`)

test('control changes commit immediately and consecutive changes never wait for a saving lock', async () => {
  const dom = new JSDOM('', { url: 'https://prism-pets.test' })
  const config = createPrismPetsConfigStore(dom.window.localStorage)
  const form = new PetSettingsForm(config.scope)
  const injected = form.inject()
  assert.equal(typeof injected.commit, 'function')
  assert.equal(await injected.commit('mascot', 'r:k1'), true)
  assert.equal(config.getConfig().mascot, 'r:k1')
  assert.equal(injected.hooks.petForm.getSnapshot().dirty, false)
  assert.equal(await injected.commit('scale', '1.2'), true)
  assert.equal(config.getConfig().scale, 1.2)
  assert.equal(await injected.commit('enabled', 'false'), true)
  assert.equal(config.getConfig().enabled, false)
  assert.equal(await injected.commit('scale', 'invalid'), false)
  assert.equal(config.getConfig().scale, 1.2)
  form.dispose()
  dom.window.close()
})
