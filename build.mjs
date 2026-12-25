import { build } from 'esbuild'
import { writeFile } from 'node:fs/promises'

await build({
  entryPoints: ['src/host/index.ts'],
  outfile: 'index.js',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  external: ['@deepseek-ai/schemastery'],
  minify: true,
  legalComments: 'inline',
})

const result = await build({
  entryPoints: ['src/client/index.ts'],
  outfile: 'client.js',
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  loader: { '.png': 'dataurl' },
  external: ['react', '@deepseek-ai/dsh-client-ui-primitives'],
  define: { 'process.env.NODE_ENV': '"production"' },
  minify: true,
  legalComments: 'inline',
})

const cssOutput = result.outputFiles.find(output => output.path.endsWith('.css'))
const css = cssOutput?.text ?? ''
if (cssOutput) await writeFile('client.css', cssOutput.contents)

for (const output of result.outputFiles) {
  if (output.path.endsWith('.css')) continue
  const source = output.text
  const wrapped = [
    'window.__ModuleLoader__.load({',
    "  id: '@local/dsh-prism-pets',",
    '  factory(require) {',
    `    const __prismPetsCss = ${JSON.stringify(css)};`,
    "    const __prismPetsCssId = '@local/dsh-prism-pets/client.css';",
    "    if (typeof document !== 'undefined') {",
    "      let tag = document.querySelector('style[data-plugin-css=' + JSON.stringify(__prismPetsCssId) + ']');",
    "      if (!tag) {",
    "        tag = document.createElement('style');",
    "        tag.dataset.plugin = '@local/dsh-prism-pets';",
    '        tag.dataset.pluginCss = __prismPetsCssId;',
    '        document.head.appendChild(tag);',
    '      }',
    '      tag.textContent = __prismPetsCss;',
    '    }',
    '    const module = { exports: {} };',
    '    const exports = module.exports;',
    source,
    '    return module.exports;',
    '  },',
    '});',
    '',
  ].join('\n')
  await writeFile('client.js', wrapped)
}
