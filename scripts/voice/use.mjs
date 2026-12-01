// Puts an already recorded voice from voice-candidates/ into the app.
// Usage: node scripts/voice/use.mjs <name>
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'

const name = process.argv[2]
const from = `voice-candidates/${name}`
if (!name || !existsSync(`${from}/manifest.json`)) {
  const have = existsSync('voice-candidates') ? readdirSync('voice-candidates').filter((n) => existsSync(`voice-candidates/${n}/manifest.json`)) : []
  console.error(`Usage: node scripts/voice/use.mjs <name>\nRecorded voices: ${have.join(', ') || 'none yet'}`)
  process.exit(1)
}
const manifest = JSON.parse(readFileSync(`${from}/manifest.json`, 'utf8'))
mkdirSync('public/voice', { recursive: true })
for (const old of readdirSync('public/voice')) rmSync(`public/voice/${old}`)
for (const file of Object.values(manifest.clips)) cpSync(`${from}/${file}`, `public/voice/${file}`)
mkdirSync('src/voice', { recursive: true })
writeFileSync('src/voice/manifest.json', JSON.stringify(manifest, null, 2) + '\n')
console.log(`The app now speaks with "${name}" (${Object.keys(manifest.clips).length} clips).`)
