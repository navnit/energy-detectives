import { isSpeaking, setClips, speak, speechAvailable, stopSpeaking } from './speech'

function stubSpeech(voices: unknown[] = [{ name: 'Test voice' }]) {
  const calls: string[] = []
  const synth = {
    speak: vi.fn((u: { text: string }) => calls.push(`speak:${u.text}`)),
    cancel: vi.fn(() => calls.push('cancel')),
    getVoices: () => voices,
  }
  vi.stubGlobal('speechSynthesis', synth)
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      text: string
      rate = 1
      lang = ''
      constructor(text: string) {
        this.text = text
      }
    },
  )
  return { synth, calls }
}

afterEach(() => {
  vi.unstubAllGlobals()
  setClips({}, '')
})

/** Stands in for the browser's audio player and records what was asked of it. */
function stubAudio(play: () => Promise<void> | undefined = () => Promise.resolve()) {
  const players: FakeAudio[] = []
  class FakeAudio {
    src: string
    paused = false
    listeners: Record<string, () => void> = {}
    play = vi.fn(play)
    pause = vi.fn(() => {
      this.paused = true
    })
    constructor(src: string) {
      this.src = src
      players.push(this)
    }
    addEventListener(type: string, fn: () => void) {
      this.listeners[type] = fn
    }
  }
  vi.stubGlobal('Audio', FakeAudio)
  return players
}

const CLIPS = { 'Watch the ball.': 'abc123.m4a' }

test('speechAvailable is false and speak does not throw when speechSynthesis is undefined', () => {
  expect(speechAvailable()).toBe(false)
  expect(() => speak('hello')).not.toThrow()
  expect(() => stopSpeaking()).not.toThrow()
})

test('speechAvailable is false when the browser has no voices', () => {
  stubSpeech([])
  expect(speechAvailable()).toBe(false)
})

test('speechAvailable is true when there is a voice', () => {
  stubSpeech()
  expect(speechAvailable()).toBe(true)
})

test('speak cancels the current line before starting the next', () => {
  const { calls } = stubSpeech()
  speak('one')
  speak('two')
  expect(calls).toEqual(['cancel', 'speak:one', 'cancel', 'speak:two'])
})

test('stopSpeaking cancels the current line', () => {
  const { synth } = stubSpeech()
  stopSpeaking()
  expect(synth.cancel).toHaveBeenCalledTimes(1)
})

test('a browser that throws while speaking does not break the app', () => {
  const { synth } = stubSpeech()
  synth.speak.mockImplementation(() => {
    throw new Error('not allowed')
  })
  expect(() => speak('hello')).not.toThrow()
})

test('a line with a recorded clip plays the clip, not the browser voice', () => {
  const { synth } = stubSpeech()
  const players = stubAudio()
  setClips(CLIPS, './voice/')
  speak('Watch the ball.')
  expect(players.map((p) => p.src)).toEqual(['./voice/abc123.m4a'])
  expect(players[0].play).toHaveBeenCalledTimes(1)
  expect(synth.speak).not.toHaveBeenCalled()
})

test('a line with no recorded clip falls back to the browser voice', () => {
  const { calls } = stubSpeech()
  const players = stubAudio()
  setClips(CLIPS, './voice/')
  speak('A line nobody recorded.')
  expect(players).toHaveLength(0)
  expect(calls).toContain('speak:A line nobody recorded.')
})

test('starting a new line stops the clip that was playing', () => {
  stubSpeech()
  const players = stubAudio()
  setClips({ ...CLIPS, 'Next line.': 'def456.m4a' }, './voice/')
  speak('Watch the ball.')
  speak('Next line.')
  expect(players[0].pause).toHaveBeenCalled()
  expect(players[1].play).toHaveBeenCalledTimes(1)
})

test('stopSpeaking pauses the clip', () => {
  const players = stubAudio()
  setClips(CLIPS, './voice/')
  speak('Watch the ball.')
  stopSpeaking()
  expect(players[0].pause).toHaveBeenCalledTimes(1)
})

test('speech is available when there are clips, even with no browser voice', () => {
  stubAudio()
  expect(speechAvailable()).toBe(false)
  setClips(CLIPS, './voice/')
  expect(speechAvailable()).toBe(true)
})

test('clips do not count where the browser cannot play audio', () => {
  vi.stubGlobal('Audio', undefined)
  setClips(CLIPS, './voice/')
  expect(speechAvailable()).toBe(false)
  expect(() => speak('Watch the ball.')).not.toThrow()
})

test('a clip that fails to load is read by the browser voice instead', () => {
  const { calls } = stubSpeech()
  const players = stubAudio()
  setClips(CLIPS, './voice/')
  speak('Watch the ball.')
  players[0].listeners.error()
  expect(calls).toContain('speak:Watch the ball.')
})

test('a clip that fails after the child has moved on stays quiet', () => {
  const { synth } = stubSpeech()
  const players = stubAudio()
  setClips(CLIPS, './voice/')
  speak('Watch the ball.')
  stopSpeaking()
  synth.speak.mockClear()
  players[0].listeners.error()
  expect(synth.speak).not.toHaveBeenCalled()
})

test('a browser that will not play before the first tap does not break the app', async () => {
  stubAudio(() => Promise.reject(new Error('NotAllowedError')))
  setClips(CLIPS, './voice/')
  expect(() => speak('Watch the ball.')).not.toThrow()
  await Promise.resolve()
})

test('speaking is true while a clip plays and false once it ends', () => {
  const players = stubAudio()
  setClips(CLIPS, './voice/')
  expect(isSpeaking()).toBe(false)
  speak('Watch the ball.')
  expect(isSpeaking()).toBe(true)
  players[0].listeners.ended()
  expect(isSpeaking()).toBe(false)
})

test('speaking is false after stopSpeaking', () => {
  stubAudio()
  setClips(CLIPS, './voice/')
  speak('Watch the ball.')
  stopSpeaking()
  expect(isSpeaking()).toBe(false)
})

test('an old clip ending does not switch off a newer one', () => {
  const players = stubAudio()
  setClips({ ...CLIPS, 'Next line.': 'def456.m4a' }, './voice/')
  speak('Watch the ball.')
  speak('Next line.')
  players[0].listeners.ended?.()
  expect(isSpeaking()).toBe(true)
})
