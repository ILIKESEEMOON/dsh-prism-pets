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
  assert.equal(definition.id, 'dsh-prism-pets');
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
  assert.doesNotMatch(artifact, /settings\.section/);
  assert.match(artifact, /sidebar\.panellist/);
  assert.match(artifact, /fill:"currentColor"/);
  assert.match(artifact, /fillRule:"evenodd"/);
  assert.match(artifact, /M4 5h1v2H4zM11 5h1v2H11z/);
  assert.match(artifact, /plugins\.bundle\.config/);
  assert.doesNotMatch(artifact, /plugins\.row\.config/);
  const registrations = [];
  const pending = new Map();
  const declared = new Set();
  plugin.apply({
    effect(callback) { callback(); },
    locale: { register() {}, bind() { return (key) => key; } },
    slots: {
      inject(name, callback) { pending.set(name, callback); },
      register(options, component) {
        assert.ok(declared.has(options.name), `slot ${options.name} is not declared`);
        const row = { name: options.name, options, component };
        registrations.push(row);
        return () => {};
      },
    },
  });
  assert.equal(registrations.length, 0);
  for (const name of ['sidebar.panellist', 'main', 'plugins.bundle.config', 'conversation.input.overlay']) {
    declared.add(name);
    pending.get(name)?.();
  }
  assert.equal(registrations.find(row => row.name === 'main').options.key, 'prism-pets');
  const sidebarRow = registrations.find(row => row.name === 'sidebar.panellist');
  assert.equal(sidebarRow.options.id, 'prism-pets');
  assert.equal(sidebarRow.options.label(), 'panel.nav');
  assert.equal(registrations.find(row => row.name === 'plugins.bundle.config').options.id, 'dsh-prism-pets#prism-pets');
  assert.equal(registrations.find(row => row.name === 'plugins.bundle.config').options.key, 'dsh-prism-pets');
  assert.equal(registrations.find(row => row.name === 'conversation.input.overlay').options.id, 'prism-pets');
  assert.ok(registrations.every(row => row.name !== 'settings.section'));
  const css = await readFile(new URL('../client.css', import.meta.url), 'utf8');
  assert.equal(style.dataset.plugin, 'dsh-prism-pets');
  assert.equal(style.dataset.pluginCss, 'dsh-prism-pets/client.css');
  assert.equal(style.textContent, css);
  assert.match(css, /\.dsh-prism-pets__stage/);
  assert.match(css, /\.ag-v2-mascot-actor/);
});

test('host artifact exports schema and apply', async () => {
  const host = await import(new URL('../index.js', import.meta.url));
  assert.equal(typeof host.apply, 'function');
  assert.ok(host.Config);
});
