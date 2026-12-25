import assert from 'node:assert/strict'
import test from 'node:test'
import { JSDOM } from 'jsdom'
import { observeComposerOffset, readComposerOffset } from '../src/client/use-composer-offset.ts'

function fixture() {
  const dom = new JSDOM('<div id="parent"><div id="tasks"></div><div class="_card_test"><div><div id="stage"></div></div></div></div>')
  const document = dom.window.document
  const stage = document.querySelector('#stage')
  const card = document.querySelector('._card_test')
  const tasks = document.querySelector('#tasks')
  card.getBoundingClientRect = () => ({ top: 300 })
  tasks.getBoundingClientRect = () => ({ bottom: 228, height: 72 })
  return { dom, document, stage, card, tasks }
}

test('composer offset measures the exact gap and handles empty geometry', () => {
  const scene = fixture()
  assert.equal(readComposerOffset(scene.stage), 72)
  scene.tasks.remove()
  assert.equal(readComposerOffset(scene.stage), 0)
  scene.dom.window.close()
})

test('observer follows task height, removal and cleans up listeners', () => {
  const scene = fixture()
  const frames = []
  const previousFrame = globalThis.requestAnimationFrame
  const previousCancel = globalThis.cancelAnimationFrame
  globalThis.requestAnimationFrame = callback => { frames.push(callback); return frames.length }
  globalThis.cancelAnimationFrame = () => {}
  const ResizeMock = class {
    static instance
    constructor(callback) { this.callback = callback; this.targets = new Set(); ResizeMock.instance = this }
    observe(target) { this.targets.add(target) }
    disconnect() { this.targets.clear() }
    trigger() { this.callback() }
  }
  const MutationMock = class {
    static instance
    constructor(callback) { this.callback = callback; MutationMock.instance = this }
    observe() {}
    disconnect() { this.disconnected = true }
    trigger() { this.callback() }
  }
  const previousResize = globalThis.ResizeObserver
  const previousMutation = globalThis.MutationObserver
  globalThis.ResizeObserver = ResizeMock
  globalThis.MutationObserver = MutationMock
  scene.dom.window.ResizeObserver = ResizeMock
  scene.dom.window.MutationObserver = MutationMock
  const values = []
  const dispose = observeComposerOffset(scene.stage, value => values.push(value))
  assert.deepEqual(values, [72])
  scene.tasks.getBoundingClientRect = () => ({ bottom: 156, height: 144 })
  ResizeMock.instance.trigger()
  for (const callback of frames.splice(0)) callback()
  assert.deepEqual(values, [72, 144])
  scene.tasks.remove()
  MutationMock.instance.trigger()
  for (const callback of frames.splice(0)) callback()
  assert.deepEqual(values, [72, 144, 0])
  dispose()
  assert.equal(MutationMock.instance.disconnected, true)
  assert.equal(ResizeMock.instance.targets.size, 0)
  Object.assign(globalThis, {
    requestAnimationFrame: previousFrame,
    cancelAnimationFrame: previousCancel,
    ResizeObserver: previousResize,
    MutationObserver: previousMutation,
  })
  scene.dom.window.close()
})
