import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildSync } from 'esbuild';
import { JSDOM } from 'jsdom';

const output = buildSync({
  stdin: {
    contents: `
      export { default as React, act } from 'react';
      export { createRoot } from 'react-dom/client';
      export { PetStage } from './src/client/PetStage.tsx';
    `,
    resolveDir: process.cwd(),
    loader: 'js',
  },
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
});
const { PetStage, React, createRoot, act } = await import(`data:text/javascript;base64,${Buffer.from(output.outputFiles[0].text).toString('base64')}`);
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function setup({ real = false } = {}) {
  const dom = new JSDOM(`<!doctype html><body>
    <div data-testid="agent-input-box"><div id="slot"></div><div contenteditable="true"></div></div>
    <div data-testid="agent-input-box"><div contenteditable="true"></div></div>
  </body>`, { pretendToBeVisual: true });
  for (const key of ['window', 'document', 'HTMLElement', 'Element', 'MutationObserver']) {
    Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : key === 'document' ? dom.window.document : dom.window[key], configurable: true });
  }
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
  dom.window.ResizeObserver = class { observe() {} disconnect() {} };
  dom.window.HTMLCanvasElement.prototype.getContext = function getContext() {
    const target = { canvas: this };
    return new Proxy(target, {
      get(object, property) {
        if (property in object) return object[property];
        if (property === 'createLinearGradient' || property === 'createRadialGradient') return () => ({ addColorStop() {} });
        if (property === 'getImageData') return () => ({ data: new Uint8ClampedArray(4) });
        return () => {};
      },
    });
  };
  const root = createRoot(dom.window.document.querySelector('#slot'));
  const calls = { mount: [], state: [], text: [], dispose: 0 };
  const rig = {
    setState: value => calls.state.push(value),
    onUserType: value => calls.text.push(value),
    dispose: () => { calls.dispose += 1; },
  };
  const mountStage = (host, options) => {
    calls.mount.push({ host, options });
    return rig;
  };
  let session = { running: false, phase: 'idle' };
  const useSession = selector => selector(session);
  const render = config => act(() => {
    root.render(React.createElement(PetStage, { config, useSession, mountStage: real ? undefined : mountStage }));
  });
  return {
    dom, root, calls, render, mountStage,
    setSession(value) { session = value; },
  };
}

const config = override => ({ enabled: true, mascot: 'r:c1', scale: 1, habitat: true, reducedMotion: false, ...override });

test('pet stage is anchored above the composer top edge', () => {
  const css = readFileSync(new URL('../src/styles/prism-pets.css', import.meta.url), 'utf8');
  const root = css.match(/\.dsh-prism-pets\s*\{([^}]*)\}/s)?.[1];
  assert.ok(root);
  assert.match(root, /bottom:\s*calc\(100% \+ var\(--dsh-prism-pets-offset, 0px\)\)/);
  assert.doesNotMatch(root, /(?:^|\s)top:/);
  assert.match(css, /\.dsh-prism-pets \.ag-v2-habitat-prop\s*\{[^}]*right:\s*-28px !important/s);
});

test('mounts once, follows streaming and reads only the local composer', () => {
  const scene = setup();
  scene.render(config());
  assert.equal(scene.calls.mount.length, 1);
  assert.equal(scene.calls.mount[0].options.habitat, true);
  assert.deepEqual(scene.calls.state.at(-1), { streaming: false, streamTier: 1, hasError: false, camp: undefined, reducedMotion: false, winter: false });
  const editors = scene.dom.window.document.querySelectorAll('[contenteditable]');
  editors[1].textContent = 'other';
  editors[1].dispatchEvent(new scene.dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(scene.calls.text, []);
  editors[0].textContent = 'hello?';
  editors[0].dispatchEvent(new scene.dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(scene.calls.text, ['hello?']);
  scene.setSession({ running: true, phase: 'running' });
  scene.render(config());
  assert.equal(scene.calls.mount.length, 1);
  assert.deepEqual(scene.calls.state.at(-1), { streaming: true, streamTier: 3, hasError: false, camp: undefined, reducedMotion: false, winter: false });
  act(() => scene.root.unmount());
  scene.dom.window.close();
});

test('scale and reduced motion update without rebuilding the rig', () => {
  const scene = setup();
  scene.render(config());
  scene.render(config({ scale: 1.25, reducedMotion: true }));
  assert.equal(scene.calls.mount.length, 1);
  assert.deepEqual(scene.calls.state.at(-1), { streaming: false, streamTier: 1, hasError: false, camp: undefined, reducedMotion: true, winter: false });
  assert.equal(scene.dom.window.document.querySelector('.dsh-prism-pets').style.getPropertyValue('--dsh-prism-pets-scale'), '1.25');
  act(() => scene.root.unmount());
  scene.dom.window.close();
});

test('free roster changes rebuild once and disable disposes listeners and rig', () => {
  const scene = setup();
  scene.render(config());
  scene.render(config({ mascot: 'r:k1,w1' }));
  assert.equal(scene.calls.dispose, 1);
  assert.equal(scene.calls.mount.length, 2);
  assert.equal(scene.calls.mount[1].options.mascot, 'r:k1,w1');
  scene.render(config({ mascot: 'r:k1,w1', enabled: false }));
  assert.equal(scene.calls.dispose, 2);
  const editor = scene.dom.window.document.querySelector('[contenteditable]');
  editor.textContent = 'after disable';
  editor.dispatchEvent(new scene.dom.window.Event('input', { bubbles: true }));
  assert.deepEqual(scene.calls.text, []);
  act(() => scene.root.unmount());
  assert.equal(scene.calls.dispose, 2);
  scene.dom.window.close();
});

test('habitat changes rebuild the rig with the new mount option', () => {
  const scene = setup();
  scene.render(config());
  scene.render(config({ habitat: false }));
  assert.equal(scene.calls.dispose, 1);
  assert.equal(scene.calls.mount.length, 2);
  assert.equal(scene.calls.mount[1].options.habitat, false);
  act(() => scene.root.unmount());
  scene.dom.window.close();
});

test('bundled component mounts the real Prism engine with habitat', () => {
  const scene = setup({ real: true });
  scene.render(config());
  assert.ok(scene.dom.window.document.querySelectorAll('canvas').length > 0);
  assert.equal(scene.dom.window.document.querySelectorAll('.ag-v2-habitat-prop').length, 1);
  act(() => scene.root.unmount());
  assert.equal(scene.dom.window.document.querySelectorAll('canvas').length, 0);
  scene.dom.window.close();
});
