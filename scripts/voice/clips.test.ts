import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { allSpokenLines } from '../../src/ramp/copy'

// The recorded voice must keep up with the wording. If a line is added or reworded,
// this fails until the clips are recorded again: uv run scripts/voice/generate.py <voice>
const manifest = JSON.parse(readFileSync('src/voice/manifest.json', 'utf8')) as {
  voice: string
  clips: Record<string, string>
}

test('every line the guide can say has a recorded clip', () => {
  const missing = allSpokenLines().filter((line) => !manifest.clips[line])
  expect(missing).toEqual([])
})

test('every clip in the manifest is a real audio file', () => {
  for (const file of Object.values(manifest.clips)) {
    expect(existsSync(`public/voice/${file}`), file).toBe(true)
    expect(statSync(`public/voice/${file}`).size, file).toBeGreaterThan(4000)
  }
})

test('there are no clips left over from old wording', () => {
  const used = new Set(Object.values(manifest.clips))
  const extra = readdirSync('public/voice').filter((f) => f.endsWith('.m4a') && !used.has(f))
  expect(extra).toEqual([])
  expect(Object.keys(manifest.clips).filter((line) => !allSpokenLines().includes(line))).toEqual([])
})

test('the list of spoken lines covers the lines the guide shows on each step', () => {
  const lines = allSpokenLines()
  for (const line of [
    'Where should the ball start so it rolls all the way to the flag?',
    'Which start will get the ball to the flag? Talk to your partner, then hands up.',
    'Same ball, same track. High rolled further than Medium. Look closer to find out why.',
    'The ball is moving and the track is warming. Both are energy in action.',
    'Fill both empty spaces first.',
    'Test the Medium start and the High start first. Then look closer and count their blocks.',
    'Yes. A higher start means more stored energy, so the ball can roll further.',
  ]) {
    expect(lines).toContain(line)
  }
})
