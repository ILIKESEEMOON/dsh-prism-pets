import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);

test('vendored Prism rig and GPL license are preserved', async () => {
  const source = await readFile(new URL('src/vendor/dual-mascot-rig.js', root), 'utf8');
  const license = await readFile(new URL('LICENSE', root), 'utf8');
  const notices = await readFile(new URL('src/vendor/README.md', root), 'utf8');
  assert.match(source, /mountDualMascotStage/);
  assert.match(notices, /f4de4e9c1a3a15b01a41a40c882fcd48825fea8f/);
  assert.match(notices, /GPL-3\.0-only/);
  assert.match(license, /GNU GENERAL PUBLIC LICENSE/);
  assert.match(license, /Version 3, 29 June 2007/);
});
