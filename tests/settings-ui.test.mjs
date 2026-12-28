import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSync } from 'esbuild'
import { JSDOM } from 'jsdom'
import path from 'node:path'

const output = buildSync({
  stdin: {
    contents: `
      export { default as React, act } from 'react';
      export { createRoot } from 'react-dom/client';
      export { Simulate } from 'react-dom/test-utils';
      export { renderToStaticMarkup } from 'react-dom/server.browser';
      export { PetSettings } from './src/client/PetSettings.tsx';
      export { ClawdIcon } from './src/client/ClawdIcon.tsx';
    `,
    resolveDir: process.cwd(),
    loader: 'js',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  loader: { '.png': 'dataurl' },
  alias: {
    '@deepseek-ai/dsh-client-ui-primitives': path.resolve('tests/settings-primitives-shim.tsx'),
  },
})
const { PetSettings, ClawdIcon, React, createRoot, renderToStaticMarkup, act, Simulate } = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`)
globalThis.IS_REACT_ACT_ENVIRONMENT = true

test('minimal console keeps only roster and display controls with independent immediate saves', () => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { pretendToBeVisual: true })
  for (const key of ['window', 'document', 'HTMLElement', 'Element']) {
    Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : key === 'document' ? dom.window.document : dom.window[key], configurable: true })
  }
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true })
  dom.window.HTMLCanvasElement.prototype.getContext = function getContext() {
    return new Proxy({ canvas: this }, { get: (target, key) => key in target ? target[key] : () => {} })
  }
  const root = createRoot(dom.window.document.querySelector('#root'))
  const edits = []
  const commits = []
  let mascot = 'r:c1'
  let scale = '1'
  let enabled = 'true'
  let habitat = 'true'
  const state = () => ({
    available: true, writable: true, saving: false,
    enabled: { text: enabled }, mascot: { text: mascot }, scale: { text: scale },
    habitat: { text: habitat }, reducedMotion: { text: 'false' },
  })
  const render = () => act(() => root.render(React.createElement(PetSettings, {
    t: key => key, usePetForm: selector => selector(state()),
    edit: (key, value) => { edits.push([key, value]) },
    commit: (key, value) => { commits.push([key, value]); return Promise.resolve(true) },
    save() {}, discard() {}, hooks: {},
  })))
  render()
  assert.equal([...dom.window.document.querySelectorAll('button')]
    .some(button => button.textContent === 'settings.save'), false)
  assert.equal(Boolean(dom.window.document.querySelector('.dsh-prism-pets-settings__habitatPreview')), false)
  assert.equal(Boolean(dom.window.document.querySelector('[aria-label="settings.enabled.title"]')), false)
  assert.equal(dom.window.document.querySelectorAll('.dsh-prism-pets-settings__tag').length, 0)
  assert.equal(dom.window.document.querySelectorAll('.dsh-prism-pets-settings__workspace').length, 1)
  assert.equal(dom.window.document.querySelectorAll('.dsh-prism-pets-settings__preferences').length, 1)
  assert.equal(dom.window.document.querySelectorAll('[role="switch"]').length, 2)
  const cards = () => [...dom.window.document.querySelectorAll('.dsh-prism-pets-settings__mascot')]
  assert.equal(cards().length, 5)
  assert.equal(dom.window.document.querySelectorAll('canvas').length, 5)
  assert.equal(cards()[0].disabled, true)
  assert.equal(cards()[0].getAttribute('aria-pressed'), 'true')
  cards()[1].click()
  assert.deepEqual(commits.at(-1), ['mascot', 'r:c1,k1'])
  assert.equal(edits.length, 0)

  mascot = 'r:c1,k1,d1,w1+m'
  render()
  assert.equal(cards().every(card => card.getAttribute('aria-pressed') === 'true'), true)
  cards()[3].click()
  assert.deepEqual(commits.at(-1), ['mascot', 'r:c1,k1,d1+m'])
  cards()[4].click()
  assert.deepEqual(commits.at(-1), ['mascot', 'r:c1,k1,d1,w1'])

  const range = dom.window.document.querySelector('input[type="range"]')
  range.value = '1.25'
  act(() => { Simulate.change(range) })
  assert.deepEqual(commits.at(-1), ['scale', '1.25'])
  dom.window.document.querySelector('[role="switch"][aria-label="settings.habitat.title"]').click()
  assert.deepEqual(commits.at(-1), ['habitat', 'false'])
  dom.window.document.querySelector('[role="switch"][aria-label="settings.reducedMotion.title"]').click()
  assert.deepEqual(commits.at(-1), ['reducedMotion', 'true'])

  act(() => root.unmount())
  dom.window.close()
})

test('settings section icon preserves transparent eyes and follows text color', () => {
  const markup = renderToStaticMarkup(React.createElement(ClawdIcon))
  assert.match(markup, /^<svg/)
  assert.match(markup, /fill="currentColor"/)
  assert.match(markup, /fill-rule="evenodd"/)
  assert.match(markup, /shape-rendering="crispEdges"/)
  assert.match(markup, /M4 5h1v2H4zM11 5h1v2H11z/)
  assert.doesNotMatch(markup, /mask-image|<img/)
})
