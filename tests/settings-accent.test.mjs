import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { JSDOM } from 'jsdom'

const css = (await readFile(new URL('../src/styles/pet-settings.css', import.meta.url), 'utf8'))
  .replace(/\s+/g, ' ')
const rule = selector => new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`, 'i')

test('save button can resolve its border tokens outside the settings content element', () => {
  const dom = new JSDOM('<!doctype html><html><head></head><body><div class="form"><div class="dsh-prism-pets-settings"></div><div class="footer"><button disabled>保存</button></div></div></body></html>')
  const style = dom.window.document.createElement('style')
  style.textContent = css
  dom.window.document.head.append(style)
  const computed = dom.window.getComputedStyle(dom.window.document.querySelector('button'))
  assert.equal(computed.getPropertyValue('--prism-pet-save-disabled-border').trim(), '#77716b', 'disabled border token reaches the sibling save button')
  assert.equal(computed.getPropertyValue('--prism-pet-save-border').trim(), '#4a1d10', 'enabled border token also reaches the same button')
  dom.window.close()
})

test('Prism orange distinguishes active controls while disabled controls stay neutral', () => {
  const root = css.match(rule('.dsh-prism-pets-settings'))
  assert.ok(root, 'settings root rule exists')
  assert.match(root[1], /--prism-pet-accent:\s*#d97757/i)

  const activeRange = css.match(rule('.dsh-prism-pets-settings__range:not(:disabled)'))
  assert.ok(activeRange, 'enabled range accent rule exists')
  assert.match(activeRange[1], /accent-color:\s*var\(--prism-pet-accent\)/i)

  const disabledRange = css.match(rule('.dsh-prism-pets-settings__range:disabled'))
  assert.ok(disabledRange, 'disabled range stays neutral')
  assert.doesNotMatch(disabledRange[1], /accent-color:\s*var\(--prism-pet-accent\)/i)

  const activeSwitch = css.match(rule('.dsh-prism-pets-settings [role="switch"][aria-checked="true"]:not(:disabled)'))
  assert.ok(activeSwitch, 'enabled checked switch rule exists')
  assert.match(activeSwitch[1], /background:\s*var\(--prism-pet-accent\)/i)
  const disabledSwitch = css.match(rule('.dsh-prism-pets-settings [role="switch"]:disabled'))
  assert.ok(disabledSwitch, 'disabled switch stays neutral')
  assert.match(disabledSwitch[1], /background:\s*var\(--prism-pet-neutral\)/i)

  const activeSave = css.match(rule('.dsh-prism-pets-settings ~ div > button:not(:disabled)'))
  assert.ok(activeSave, 'enabled save button rule exists')
  assert.match(activeSave[1], /background:\s*var\(--prism-pet-save-surface\)/i)
  assert.match(activeSave[1], /color:\s*var\(--prism-pet-save-ink\)/i)
  assert.match(activeSave[1], /border:\s*1px solid var\(--prism-pet-save-border\)/i)
  const disabledSave = css.match(rule('.dsh-prism-pets-settings ~ div > button:disabled'))
  assert.ok(disabledSave, 'disabled save keeps its own neutral fill and visible border')
  assert.match(disabledSave[1], /background:\s*var\(--prism-pet-save-disabled-surface\)/i)
  assert.match(disabledSave[1], /color:\s*var\(--prism-pet-save-disabled-ink\)/i)
  assert.match(disabledSave[1], /border:\s*1px solid var\(--prism-pet-save-disabled-border\)/i)
  assert.match(disabledSave[1], /opacity:\s*1\b/i)
  const allSaveStates = css.match(rule('.dsh-prism-pets-settings ~ div > button'))
  assert.ok(allSaveStates, 'every save button state declares a border')
  assert.match(allSaveStates[1], /border:\s*1px solid var\(--prism-pet-save-disabled-border\)/i)
  assert.match(allSaveStates[1], /box-shadow:\s*none/i)
  assert.doesNotMatch(allSaveStates[1], /\btransform\s*:/i)
  assert.doesNotMatch(activeSave[1], /box-shadow|transform|transition/i)
  for (const state of ['hover', 'active']) {
    const ruleForState = css.match(rule(`.dsh-prism-pets-settings ~ div > button:not(:disabled):${state}`))
    assert.ok(ruleForState, `${state} only changes the button colors`)
    assert.match(ruleForState[1], /border-color:\s*var\(--prism-pet-save-border\)/i)
    assert.doesNotMatch(ruleForState[1], /\btransform\s*:|box-shadow\s*:|border\s*:/i)
  }
  const rootTokens = Object.fromEntries([...`${root[1]} ${allSaveStates[1]}`.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map(match => [match[1], match[2]]))
  const luminance = hex => {
    const channels = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16) / 255)
      .map(value => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
  }
  const contrast = (first, second) => {
    const a = luminance(rootTokens[first])
    const b = luminance(rootTokens[second])
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  }
  assert.ok(rootTokens['--prism-pet-accent'], 'existing range and switch accent remains orange')
  assert.match(root[1], /--prism-pet-neutral:\s*var\(--dsw-alias-border-l3\)/i, 'existing neutral control token remains defined')
  assert.ok(contrast('--prism-pet-save-surface', '--prism-pet-save-disabled-surface') >= 3, 'enabled and disabled button surfaces differ by at least 3:1')
  assert.ok(contrast('--prism-pet-save-ink', '--prism-pet-save-surface') >= 4.5, 'enabled button text reaches 4.5:1')
  assert.ok(contrast('--prism-pet-save-disabled-ink', '--prism-pet-save-disabled-surface') >= 4.5, 'disabled button text remains readable at 4.5:1')
  assert.ok(contrast('--prism-pet-save-border', '--prism-pet-save-surface') >= 2, 'enabled border is visible against its own fill')
  assert.ok(contrast('--prism-pet-save-disabled-border', '--prism-pet-save-disabled-surface') >= 3, 'disabled border is clearly visible against its own fill')
})
