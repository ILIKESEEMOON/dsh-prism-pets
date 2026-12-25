import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bindInput, mapSessionToStreaming } from '../src/client/input-bridge.ts';

function cards() {
  const dom = new JSDOM(`<!doctype html><body>
    <div data-testid="agent-input-box" id="left"><div id="left-stage"></div><div contenteditable="true"></div></div>
    <div data-testid="agent-input-box" id="right"><div id="right-stage"></div><div contenteditable="true"></div></div>
  </body>`);
  return { dom, document: dom.window.document };
}

test('input bridge stays inside its own composer and reads latest text', () => {
  const { dom, document } = cards();
  const seen = [];
  const dispose = bindInput(document.querySelector('#left-stage'), text => seen.push(text));
  const left = document.querySelector('#left [contenteditable]');
  const right = document.querySelector('#right [contenteditable]');
  right.textContent = 'wrong card';
  right.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(seen, []);
  left.textContent = 'hello';
  left.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  left.textContent = 'hello?';
  left.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(seen, ['hello', 'hello?']);
  dispose();
  left.textContent = 'after dispose';
  left.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(seen, ['hello', 'hello?']);
  dom.window.close();
});

test('input bridge supports textareas and missing editors', () => {
  const dom = new JSDOM('<div data-testid="agent-input-box"><div id="stage"></div><textarea></textarea></div><div id="empty"></div>');
  const seen = [];
  const dispose = bindInput(dom.window.document.querySelector('#stage'), text => seen.push(text));
  const textarea = dom.window.document.querySelector('textarea');
  textarea.value = 'text!';
  textarea.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(seen, ['text!']);
  assert.doesNotThrow(() => bindInput(dom.window.document.querySelector('#empty'), () => {})());
  dispose();
  dom.window.close();
});

test('input bridge finds a real DSH card without test ids', () => {
  const dom = new JSDOM(`<!doctype html><body>
    <section class="_card_ab12cd"><div class="_overlayAnchor_ef34gh"><div id="stage"></div></div><div contenteditable="true"></div></section>
    <div contenteditable="true" id="outside">outside</div>
  </body>`);
  const seen = [];
  const dispose = bindInput(dom.window.document.querySelector('#stage'), text => seen.push(text));
  const editor = dom.window.document.querySelector('._card_ab12cd [contenteditable]');
  editor.textContent = 'inside?';
  editor.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(seen, ['inside?']);
  dispose();
  dom.window.close();
});

test('session state maps active phases to streaming', () => {
  assert.equal(mapSessionToStreaming({ running: true, phase: null }), true);
  assert.equal(mapSessionToStreaming({ running: false, phase: 'idle' }), false);
  for (const phase of ['running', 'stopping', 'restarting', 'scheduling']) {
    assert.equal(mapSessionToStreaming({ running: false, phase }), true);
  }
  assert.equal(mapSessionToStreaming(undefined), false);
});
