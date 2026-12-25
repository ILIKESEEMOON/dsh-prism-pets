import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import '../build.mjs';

const require = createRequire(import.meta.url);

test('client artifact registers a loadable DSH module', async () => {
  let definition;
  const style = { dataset: {}, textContent: '' };
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(value) { definition = value; },
      },
    },
    document: {
      querySelector() { return null; },
      createElement() { return style; },
      head: { appendChild(node) { assert.equal(node, style); } },
    },
  };
  const artifact = await readFile(new URL('../client.js', import.meta.url), 'utf8');
  vm.runInNewContext(artifact, sandbox);
  assert.equal(definition.id, '@local/dsh-prism-pets');
  const plugin = definition.factory(request => {
    if (request === 'react' || request === 'react/jsx-runtime') return require(request);
    if (request === '@deepseek-ai/dsh-client-ui-primitives') {
      return new Proxy({}, { get: (_, key) => key === 'SettingsFormModel'
        ? class SettingsFormModelStub { bind() { return {}; } actions() { return {}; } }
        : class PrimitiveStub {} });
    }
    throw new Error(`Unexpected browser external: ${request}`);
  });
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'locale']);
  assert.equal(typeof plugin.apply, 'function');
  assert.match(artifact, /settings\.section/);
  assert.match(artifact, /fill:"currentColor"/);
  assert.match(artifact, /fillRule:"evenodd"/);
  assert.match(artifact, /M4 5h1v2H4zM11 5h1v2H11z/);
  assert.match(artifact, /plugins\.bundle\.config/);
  assert.doesNotMatch(artifact, /plugins\.row\.config/);
  const registrations = [];
  plugin.apply({
    effect(callback) { callback(); },
    locale: { register() {}, bind() { return (key) => key; } },
    slots: {
      inject(name, callback) { registrations.push(callback()); },
      register(options, component) { return { name: options.name, options, component }; },
    },
  });
  assert.equal(registrations.find(row => row.name === 'settings.section').options.id, 'prism-pets');
  assert.equal(registrations.find(row => row.name === 'plugins.bundle.config').options.id, '@local/dsh-prism-pets#prism-pets');
  assert.equal(registrations.find(row => row.name === 'plugins.bundle.config').options.key, '@local/dsh-prism-pets');
  assert.equal('view' in registrations.find(row => row.name === 'settings.section').options.inject(), false);
  assert.equal(registrations.find(row => row.name === 'settings.section.icon').options.id, 'prism-pets');
  assert.equal(registrations.find(row => row.name === 'settings.section').options.label(), 'settings.enabled.title');
  const css = await readFile(new URL('../client.css', import.meta.url), 'utf8');
  assert.equal(style.dataset.plugin, '@local/dsh-prism-pets');
  assert.equal(style.dataset.pluginCss, '@local/dsh-prism-pets/client.css');
  assert.equal(style.textContent, css);
  assert.match(css, /\.dsh-prism-pets__stage/);
  assert.match(css, /\.ag-v2-mascot-actor/);
});

test('host artifact exports schema and apply', async () => {
  const host = await import(new URL('../index.js', import.meta.url));
  assert.equal(typeof host.apply, 'function');
  assert.ok(host.Config);
});
