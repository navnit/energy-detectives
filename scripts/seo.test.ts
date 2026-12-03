import { existsSync, readFileSync } from 'node:fs'

// What search engines and link previews read. The game itself is drawn by JavaScript, so this is
// most of what they see: a broken tag here quietly hides the game from people looking for it.
const html = readFileSync('index.html', 'utf8')
const meta = (attr: string, name: string) => html.match(new RegExp(`<meta\\s+${attr}="${name}"\\s+content="([^"]*)"`))?.[1]

test('the page has a title and a description short enough to be shown whole', () => {
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''
  expect(title).toMatch(/^Energy Detectives/)
  expect(title.length).toBeLessThanOrEqual(65)
  const description = html.match(/name="description"\s+content="([^"]*)"/)?.[1] ?? ''
  expect(description.length).toBeGreaterThan(100)
  expect(description.length).toBeLessThanOrEqual(160)
})

test('it names its one address, and its sharing image is there', () => {
  expect(html).toContain('<link rel="canonical" href="https://science.navnit.me/" />')
  expect(meta('property', 'og:image')).toBe('https://science.navnit.me/og.png')
  expect(existsSync('public/og.png')).toBe(true)
  expect(existsSync('public/robots.txt')).toBe(true)
  expect(readFileSync('public/sitemap.xml', 'utf8')).toContain('<loc>https://science.navnit.me/</loc>')
})

test('the structured data parses and says it is free, for ages 7 to 11', () => {
  const json = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? ''
  const data = JSON.parse(json)
  expect(data.isAccessibleForFree).toBe(true)
  expect(data.typicalAgeRange).toBe('7-11')
  expect(data.url).toBe('https://science.navnit.me/')
})

test('the wording follows the house rules: no exclamation marks or em dashes', () => {
  const words = [...html.matchAll(/content="([^"]*)"/g)].map((m) => m[1]).join(' ')
  expect(words).not.toMatch(/[!—]/)
})
