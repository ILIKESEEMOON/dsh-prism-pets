import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const moduleUnderTest = { exports: {} };
vm.runInNewContext(readFileSync(new URL('../src/vendor/dual-mascot-rig.js', import.meta.url), 'utf8'), {
  module: moduleUnderTest,
  exports: moduleUnderTest.exports,
  console,
  performance,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
});
const { mountDualMascotStage: mount } = moduleUnderTest.exports;

function fixture(options = {}) {
  const dom = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true });
  const { window } = dom;
  window.requestAnimationFrame = () => 1;
  window.cancelAnimationFrame = () => {};
  window.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  window.HTMLCanvasElement.prototype.getContext = function getContext() {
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
  const host = window.document.createElement('div');
  Object.defineProperty(host, 'clientWidth', { value: 720 });
  window.document.body.append(host);
  const rig = mount(host, {
    window,
    listen: false,
    reducedMotion: true,
    mascot: 'r:c1',
    ...options,
  });
  return { dom, host, rig };
}

test('habitat is disabled by default', () => {
  const { dom, host, rig } = fixture();
  try {
    assert.equal(host.querySelector('.ag-v2-habitat-prop'), null);
  } finally {
    rig.dispose();
    dom.window.close();
  }
});

test('habitat can still be enabled explicitly', () => {
  const { dom, host, rig } = fixture({ habitat: true });
  try {
    assert.equal(host.querySelectorAll('.ag-v2-habitat-prop').length, 1);
  } finally {
    rig.dispose();
    dom.window.close();
  }
});

test('native habitat pool renders the requested time-based decorations', () => {
  const { dom, host, rig } = fixture({ habitat: true });
  try {
    assert.equal(rig.getDebugState().habitat.poolSize, 11);
    for (const mode of ['cactus', 'lamp', 'coffee', 'books', 'crystal']) {
      rig.setHabitatPreview(mode);
      assert.equal(host.querySelector('.ag-v2-habitat-prop').getAttribute('data-habitat-mode'), mode);
    }
    rig.setHabitatPreview('auto');
    assert.equal(rig.getDebugState().habitat.preview, 'auto');
  } finally {
    rig.dispose();
    assert.equal(host.querySelector('.ag-v2-habitat-prop'), null);
    dom.window.close();
  }
});
