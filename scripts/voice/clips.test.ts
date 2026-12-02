import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { allVoiceLines } from '../../src/voice/lines'

// The recorded voices must keep up with the wording. If a line is added or reworded,
// this fails until it is recorded: sh scripts/voice/record-all.sh --only-missing
const manifest = JSON.parse(readFileSync('src/voice/manifest.json', 'utf8')) as {
  default: string
  voices: Record<string, { label: string; about: string }>
  clips: Record<string, string>
}
const voices = Object.keys(manifest.voices)

test('there is at least one voice, and the usual voice is one of them', () => {
  expect(voices.length).toBeGreaterThan(0)
  expect(voices).toContain(manifest.default)
})

test('every line that is spoken has a clip name', () => {
  expect(allVoiceLines().filter((line) => !manifest.clips[line])).toEqual([])
  expect(Object.keys(manifest.clips).filter((line) => !allVoiceLines().includes(line))).toEqual([])
})

test.each(voices)('%s has a real audio file for every line, and none left over', (voice) => {
  const files = Object.values(manifest.clips)
  for (const file of files) {
    expect(existsSync(`public/voice/${voice}/${file}`), file).toBe(true)
    expect(statSync(`public/voice/${voice}/${file}`).size, file).toBeGreaterThan(4000)
  }
  expect(readdirSync(`public/voice/${voice}`).filter((f) => !files.includes(f))).toEqual([])
})

test.each(voices)('%s has a name and a description to show in the voice picker', (voice) => {
  expect(manifest.voices[voice].label).toMatch(/\S/)
  expect(manifest.voices[voice].about).toMatch(/\S/)
})

test('the spoken lines include the voice sample and the lines the guide shows', () => {
  const lines = allVoiceLines()
  for (const line of [
    'Hello, detective. I am your guide.',
    'Where should the ball start so it rolls all the way to the flag?',
    'Which start will get the ball to the flag? Talk to your partner, then hands up.',
    'Same ball, same track. High rolled further than Medium. Look closer to find out why.',
    'Same ball, same track. High rolled further than Medium. Now try Low.',
    'Same ball, same track. Medium rolled further than Low. Now try High.',
    'Fill both empty spaces first.',
    'Test the Medium start and the High start first. Then look closer and count their blocks.',
    'Yes. A higher start means more stored energy, so the ball can roll further.',
  ]) {
    expect(lines).toContain(line)
  }
})
