import { speak, speechAvailable, stopSpeaking } from './speech'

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

afterEach(() => vi.unstubAllGlobals())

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
