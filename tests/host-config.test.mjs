import assert from 'node:assert/strict';
import test from 'node:test';
import { apply, Config, PRISM_PETS_CONFIG_GLOBAL } from '../src/host/index.ts';
import { DEFAULT_CONFIG } from '../src/config.ts';

test('all persisted settings are served through volatile config fields', () => {
  for (const field of Object.keys(DEFAULT_CONFIG)) {
    assert.equal(Config.dict[field].meta.volatile, true, field);
  }
});

test('host resolves volatile values for the initial browser global', () => {
  let inject;
  const registrations = {};
  const ctx = {
    on(event, listener) {
      assert.equal(event, 'webserver/index-inject');
      inject = listener;
    },
    inject(deps, callback) {
      assert.deepEqual(deps, ['ui']);
      callback();
    },
    ui: { settings: { section(options) {
      registrations.section = options;
      return { entry(...args) { registrations.entry = args; } };
    } } },
    plugins: { detail(id) {
      registrations.detail = id;
      return { slot(...args) { registrations.slot = args; } };
    } },
  };
  const config = Object.fromEntries(Object.entries({
    enabled: false,
    mascot: 'minis',
    scale: 1.25,
    habitat: false,
    reducedMotion: true,
  }).map(([key, value]) => [key, { get: () => value }]));
  apply(ctx, config);
  const table = [];
  inject(table);
  assert.equal(table.length, 1);
  assert.equal(table[0].name, PRISM_PETS_CONFIG_GLOBAL);
  assert.deepEqual(table[0].value, {
    enabled: false,
    mascot: 'minis',
    scale: 1.25,
    habitat: false,
    reducedMotion: true,
  });
  assert.deepEqual(registrations.section, { ns: 'prism-pets', order: 80 });
  assert.equal(registrations.detail, '@local/dsh-prism-pets');
  assert.equal(registrations.entry[2], 'settings.section');
  assert.deepEqual(registrations.entry[3], { id: 'prism-pets' });
  assert.equal(registrations.slot[0], 'plugins.bundle.config');
  assert.equal(registrations.slot[3], 'plugins.bundle.config');
});
