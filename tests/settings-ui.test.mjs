import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSync } from 'esbuild'
import { JSDOM } from 'jsdom'
import path from 'node:path'
import { createPrismPetsConfigStore } from '../src/client/config-store.ts'

const output = buildSync({
  stdin: {
    contents: `
      export { default as React, act } from 'react';
      export { createRoot } from 'react-dom/client';
      export { Simulate } from 'react-dom/test-utils';
      export { renderToStaticMarkup } from 'react-dom/server.browser';
      export { PetSettings } from './src/client/PetSettings.tsx';
      export { PetPanel } from './src/client/PetPanel.tsx';
      export { PetStage } from './src/client/PetStage.tsx';
      export { mascotArt } from './src/vendor/dual-mascot-rig.js';
      export { PetSettingsForm } from './src/client/settings-form.ts';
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
    '@deepseek-ai/dsh-client-store': path.resolve('tests/snapshot-store-shim.ts'),
    '@deepseek-ai/dsh-client-ui-primitives': path.resolve('tests/settings-primitives-shim.tsx'),
  },
})
const { PetSettings, PetPanel, PetStage, PetSettingsForm, ClawdIcon, React, createRoot, renderToStaticMarkup, act, Simulate, mascotArt } = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`)
globalThis.IS_REACT_ACT_ENVIRONMENT = true

function mountWindow(t, dom) {
  for (const key of ['window', 'document', 'HTMLElement', 'Element', 'navigator']) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value: dom.window[key], configurable: true })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous)
      else delete globalThis[key]
    })
  }
  t.after(() => dom.window.close())
}

test('minimal console keeps only roster and display controls with independent immediate saves', (t) => {
  const dom = new JSDOM('<!doctype html><div id="root"></div>', { pretendToBeVisual: true })
  mountWindow(t, dom)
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
    habitat: { text: habitat }, reducedMotion: { text: 'false' }, winter: { text: 'false' },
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
  assert.equal(dom.window.document.querySelectorAll('[role="switch"]').length, 3)
  const cards = () => [...dom.window.document.querySelectorAll('.dsh-prism-pets-settings__mascot')]
  assert.equal(cards().length, 5)
  assert.equal(dom.window.document.querySelectorAll('canvas').length, 5)
  assert.equal(cards()[0].disabled, true)
  assert.equal(cards()[0].getAttribute('aria-pressed'), 'true')
  assert.equal(cards()[0].getAttribute('aria-label'), 'settings.mascots.c1: settings.lastPet')
  assert.equal(cards()[1].getAttribute('aria-label'), 'settings.mascots.k1: settings.addPet')
  act(() => cards()[1].click())
  assert.deepEqual(commits.at(-1), ['mascot', 'r:c1,k1'])
  assert.equal(edits.length, 0)

  mascot = 'r:c1,k1,d1,w1+m'
  render()
  assert.equal(cards().every(card => card.getAttribute('aria-pressed') === 'true'), true)
  act(() => cards()[3].click())
  assert.deepEqual(commits.at(-1), ['mascot', 'r:c1,k1,d1+m'])
  act(() => cards()[4].click())
  assert.deepEqual(commits.at(-1), ['mascot', 'r:c1,k1,d1,w1'])

  const range = dom.window.document.querySelector('input[type="range"]')
  assert.equal(range.getAttribute('aria-valuetext'), '100%')
  range.value = '1.25'
  act(() => { Simulate.change(range) })
  assert.deepEqual(commits.at(-1), ['scale', '1.25'])
  act(() => dom.window.document.querySelector('[role="switch"][aria-label="settings.habitat.title"]').click())
  assert.deepEqual(commits.at(-1), ['habitat', 'false'])
  act(() => dom.window.document.querySelector('[role="switch"][aria-label="settings.reducedMotion.title"]').click())
  assert.deepEqual(commits.at(-1), ['reducedMotion', 'true'])
  act(() => dom.window.document.querySelector('[role="switch"][aria-label="settings.winter.title"]').click())
  assert.deepEqual(commits.at(-1), ['winter', 'true'])
  scale = '1.25'
  enabled = 'false'
  render()
  assert.equal(range.getAttribute('aria-valuetext'), '125%')
  assert.ok(dom.window.document.querySelector('section').textContent.includes('settings.mascot.empty'))
  assert.ok(cards().every(card => card.getAttribute('aria-pressed') === 'false'))

  act(() => root.unmount())
})

test('tavern, settings and composer share one persistent roster without recreating the tavern', async (t) => {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://localhost/', pretendToBeVisual: true })
  const { window } = dom
  const { document } = window
  mountWindow(t, dom)
  await import('../src/vendor/dock-mascot-stage.js')
  await import('../src/vendor/mascot-codex-ui.js')
  const root = createRoot(document.querySelector('#root'))
  const config = createPrismPetsConfigStore(window.localStorage)
  const form = new PetSettingsForm(config.scope)
  const props = form.inject()
  const store = props.hooks.petForm
  await props.commit('mascot', 'r:c1,w1')
  const usePetForm = select => React.useSyncExternalStore(store.subscribe, () => select(store.getSnapshot()))
  let composer = null
  const mountStage = (_, opts) => {
    composer = opts.mascot
    return { setState() {}, dispose() { composer = null } }
  }
  function Composer() {
    const current = React.useSyncExternalStore(config.subscribe, config.getConfig)
    return React.createElement(PetStage, { config: current, useSession: select => select(null), mountStage })
  }
  const tabs = () => [...document.querySelectorAll('[role=tab]')]
  const roster = () => [...document.querySelectorAll('[data-tavern-slot][aria-pressed=true]')].map(b => b.dataset.tavernSlot).join('')
  const drawn = []
  // The packaged rig is a module, not a window global. Track the real sprite draws.
  for (const method of ['drawMainActor', 'drawMiniCrab']) {
    const draw = mascotArt[method]
    t.mock.method(mascotArt, method, (g, kind, pose, ...args) => {
      drawn.push(pose === 'sleep' ? `${kind}:sleep` : kind)
      return draw(g, kind, pose, ...args)
    })
  }
  const sleepingMinis = ['cowboy:sleep', 'shades:sleep', 'wizard:sleep']
  window.HTMLCanvasElement.prototype.getContext = function () {
    if (!this.matches('.prism-tavern-canvas')) return null
    return { clearRect() { drawn.length = 0 }, fillRect() {} }
  }
  const translate = key => key
  try {
    act(() => root.render(React.createElement(React.Fragment, null,
      React.createElement(PetPanel, { ...props, t: translate, usePetForm }), React.createElement(Composer))))
    assert.equal(tabs().length, 3)
    act(() => tabs()[2].click())
    assert.equal(roster(), 'cw')
    assert.deepEqual(drawn, ['clawd', 'cat:sleep', 'dragon:sleep', 'whale', ...sleepingMinis])
    assert.equal(composer, 'r:c1,w1')
    const canvas = document.querySelector('.prism-tavern-canvas')
    act(() => document.querySelector('[data-tavern-slot=k]').click())
    assert.equal(roster(), 'ckw')
    assert.deepEqual(drawn, ['clawd', 'cat', 'dragon:sleep', 'whale', ...sleepingMinis])
    assert.equal(composer, 'r:c1,k1,w1')
    assert.equal(createPrismPetsConfigStore(window.localStorage).getConfig().mascot, composer)
    for (const [preset, actors, spec] of [['off','',null], ['crab','c','r:c1'], ['quad','ckdw','r:c1,k1,d1,w1'], ['quad-minis','ckdwm','r:c1,k1,d1,w1+m']]) {
      const btn = document.querySelector(`[data-tavern-preset="${preset}"]`)
      act(() => btn.click())
      assert.equal(roster(), actors)
      assert.equal(composer, spec)
      assert.ok(document.querySelector('.prism-tavern-canvas') === canvas)
      if (preset === 'off') assert.deepEqual(drawn, ['clawd:sleep', 'cat:sleep', 'dragon:sleep', 'whale:sleep', ...sleepingMinis])
      if (preset === 'quad-minis') assert.deepEqual(drawn, ['clawd', 'cat', 'dragon', 'whale', 'cowboy', 'shades', 'wizard'])
      assert.equal(btn.getAttribute('aria-pressed'), 'true')
    }
    act(() => tabs()[1].click())
    assert.equal(document.querySelector('[data-tavern-slot]'), null)
    assert.ok(document.querySelector('.dsh-prism-pets-codex__host').textContent.trim())
    act(() => tabs()[2].click())
    assert.equal(roster(), 'ckdwm')
    for (const [spec, expected] of [['r:k1,d1', 'kd'], ['r:w1+m', 'wm'], ['minis','m'], ['r:c1','c']]) {
      let saved
      act(() => { saved = props.commit('mascot', spec) })
      assert.equal(await saved, true)
      assert.equal(roster(), expected)
      assert.equal(composer, spec)
      assert.equal(document.querySelectorAll('.prism-tavern-canvas').length, 1)
    }
    act(() => document.querySelector('[data-tavern-preset=off]').click())
    act(() => tabs()[0].click())
    const cards = [...document.querySelectorAll('.dsh-prism-pets-settings__mascot')]
    assert.equal(cards.some(card => card.getAttribute('aria-pressed') === 'true'), false)
    act(() => cards[3].click())
    assert.equal(composer, 'r:w1')
    act(() => tabs()[2].click())
    assert.equal(roster(), 'w')
  } finally {
    act(() => root.unmount())
    form.dispose()
  }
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
