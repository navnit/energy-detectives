// Plays the app in the installed Chrome and saves screenshots, for checking the look by eye.
// Usage: node scripts/shots.mjs <out-dir> [base-url]
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const out = process.argv[2] ?? 'shots'
const base = process.argv[3] ?? 'http://localhost:5173/'
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1024, height: 768 } })
page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()))
page.on('pageerror', (e) => console.log('page error:', e.message))

const shot = (name) => page.screenshot({ path: `${out}/${name}.png` })
// The app ignores taps for 400 ms after the screen changes, so wait a little before each one.
const tap = async (name) => {
  await page.waitForTimeout(430)
  await page.getByRole('button', { name, exact: typeof name === 'string' }).click()
}
const settle = (ms = 300) => page.waitForTimeout(ms)

const steps = (await import(new URL(process.argv[4] ?? './shots-steps.mjs', import.meta.url))).default
await steps({ page, base, shot, tap, settle })
await browser.close()
