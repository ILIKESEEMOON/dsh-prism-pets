import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { createPrismPetsConfigStore } from '../src/client/config-store.ts'

function storage() {
  const dom = new JSDOM('', { url: 'https://prism-pets.test' })
  return { dom, storage: dom.window.localStorage }
}

test('shared config scope saves once, notifies and persists', async () => {
  const { dom, storage: store } = storage()
  const config = createPrismPetsConfigStore(store)
  assert.equal(config.scope.getSnapshot().status, 'ready')
  assert.equal(config.scope.getSnapshot().writable, true)
  assert.equal(config.getConfig(), config.getConfig())
  let notifications = 0
  const dispose = config.subscribe(() => { notifications += 1 })
  assert.equal(await config.scope.mutate([
    { op: 'set', path: ['mascot'], value: 'r:k1' },
    { op: 'set', path: ['habitat'], value: false },
  ], 0), true)
  assert.equal(config.getConfig().mascot, 'r:k1')
  assert.equal(config.getConfig().habitat, false)
  assert.equal(notifications, 1)
  assert.equal(createPrismPetsConfigStore(store).getConfig().mascot, 'r:k1')
  assert.equal(await config.scope.mutate([{ op: 'set', path: ['scale'], value: 1.25 }], 0), false)
  dispose()
  await config.scope.mutate([{ op: 'set', path: ['scale'], value: 1.25 }], 1)
  assert.equal(notifications, 1)
  dom.window.close()
})

test('corrupt storage and write failures retain safe in-memory config', async () => {
  const { dom, storage: store } = storage()
  store.setItem('dsh-prism-pets:config:v2', '{broken')
  const recovered = createPrismPetsConfigStore(store)
  assert.equal(recovered.getConfig().mascot, 'r:c1')
  dom.window.close()
  const failing = { getItem() { throw new Error('read blocked') }, setItem() { throw new Error('write blocked') } }
  const config = createPrismPetsConfigStore(failing)
  assert.equal(config.getConfig().enabled, true)
  assert.equal(await config.scope.mutate([{ op: 'set', path: ['enabled'], value: false }], 0), true)
  assert.equal(config.getConfig().enabled, false)
})

test('browser default uses localStorage for saved combinations', async () => {
  const { dom } = storage()
  const previous = globalThis.window
  globalThis.window = dom.window
  try {
    const config = createPrismPetsConfigStore()
    await config.scope.mutate([{ op: 'set', path: ['mascot'], value: 'r:k1,w1' }], 0)
    assert.equal(JSON.parse(dom.window.localStorage.getItem('dsh-prism-pets:config:v2')).mascot, 'r:k1,w1')
  } finally {
    if (previous === undefined) delete globalThis.window
    else globalThis.window = previous
    dom.window.close()
  }
})
