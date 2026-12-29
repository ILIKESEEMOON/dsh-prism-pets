import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_CONFIG, MASCOT_OPTIONS, PRISM_PETS_ROW_KEY, PRISM_PETS_SETTINGS_NS, mascotIdsFromSpec, mascotSpecFromIds, resolveConfig } from '../src/config.ts';

test('settings namespace and plugin row key match the host contract', () => {
  assert.equal(PRISM_PETS_SETTINGS_NS, 'prism-pets');
  assert.equal(PRISM_PETS_ROW_KEY, 'dsh-prism-pets#prism-pets');
});

test('empty configuration resolves to one Clawd at normal scale', () => {
  assert.deepEqual(resolveConfig({}), {
    enabled: true,
    mascot: 'r:c1',
    scale: 1,
    habitat: true,
    reducedMotion: false,
    winter: false,
  });
  assert.equal(DEFAULT_CONFIG.mascot, 'r:c1');
  assert.equal(DEFAULT_CONFIG.habitat, true);
});

test('valid preferences and every advertised roster are preserved', () => {
  assert.deepEqual(resolveConfig({ enabled: false, mascot: 'r:k1,w1', scale: 1.25, habitat: false, reducedMotion: true }), {
    enabled: false,
    mascot: 'r:k1,w1',
    scale: 1.25,
    habitat: false,
    reducedMotion: true,
    winter: false,
  });
  for (const option of MASCOT_OPTIONS) assert.equal(resolveConfig({ mascot: option.legacy }).mascot.length > 0, true);
});

test('free mascot combinations are canonical and legacy presets migrate', () => {
  assert.equal(mascotSpecFromIds(['c1', 'k1']), 'r:c1,k1');
  assert.equal(mascotSpecFromIds(['c1', 'd1', 'w1', 'minis']), 'r:c1,d1,w1+m');
  assert.equal(mascotSpecFromIds(['k1', 'c1', 'k1']), 'r:c1,k1');
  assert.deepEqual(mascotIdsFromSpec('quad'), ['c1', 'k1', 'd1', 'w1']);
  assert.deepEqual(mascotIdsFromSpec('quad-minis'), ['c1', 'k1', 'd1', 'w1', 'minis']);
  assert.deepEqual(mascotIdsFromSpec('crab'), ['minis']);
  assert.deepEqual(mascotIdsFromSpec([]), ['c1']);
  assert.equal(resolveConfig({ mascot: 'quad' }).mascot, 'r:c1,k1,d1,w1');
  assert.equal(resolveConfig({ mascot: [] }).mascot, 'r:c1');
});

test('invalid or incomplete browser values fall back safely', () => {
  assert.equal(resolveConfig({ mascot: 'not-a-roster' }).mascot, 'r:c1');
  assert.equal(resolveConfig({ scale: 99 }).scale, 1);
  assert.equal(resolveConfig({ scale: 0.5 }).scale, 1);
  assert.equal(resolveConfig(null).enabled, true);
});
