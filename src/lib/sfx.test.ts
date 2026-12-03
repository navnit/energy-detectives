import { playSound, setSoundsOn, soundsOn } from './sfx'

afterEach(() => {
  setSoundsOn(true)
  vi.unstubAllGlobals()
})

// Tests (and some browsers) have no Web Audio: a sound must then do nothing, quietly.
test('with no audio in the browser, playing a sound does nothing and does not throw', () => {
  expect(() => playSound('bell')).not.toThrow()
})

test('every sound plays through the browser audio when it is there', async () => {
  const made: string[] = []
  const node = () => ({ connect: (n: unknown) => n ?? node(), start: () => {}, stop: () => {}, frequency: param(), gain: param(), type: '', buffer: null, loop: false })
  const param = () => ({ value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, linearRampToValueAtTime: () => {} })
  class FakeAudio {
    state = 'running'
    currentTime = 0
    sampleRate = 8000
    destination = node()
    createOscillator() { made.push('osc'); return node() }
    createGain() { return node() }
    createBiquadFilter() { made.push('filter'); return node() }
    createBufferSource() { made.push('noise'); return node() }
    createDynamicsCompressor() { return node() }
    createBuffer() { return { getChannelData: () => new Float32Array(16000) } }
    resume() { return Promise.resolve() }
  }
  vi.stubGlobal('AudioContext', FakeAudio)
  vi.resetModules()
  const fresh = await import('./sfx')
  for (const name of ['bell', 'schoolBell', 'alarm', 'timer', 'music', 'drum', 'thud', 'bounces', 'roll', 'whirr', 'hum', 'boing', 'click', 'clack', 'creak', 'munch', 'water', 'steps', 'kick', 'mixer'] as const) {
    made.length = 0
    fresh.playSound(name, { seconds: 2 })
    expect(made.length).toBeGreaterThan(0)
  }
})

// A grown-up can switch sounds off: nothing plays, whatever the activity asks for.
test('sounds switched off play nothing', () => {
  setSoundsOn(false)
  expect(soundsOn()).toBe(false)
  expect(() => playSound('music')).not.toThrow()
})
