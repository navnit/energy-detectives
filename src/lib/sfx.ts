/**
 * Sound effects for things that make sound: bells ring, a radio plays, a ball rumbles as it rolls.
 * Every sound is made in the browser with Web Audio, so nothing is downloaded after the app loads.
 * They are kept soft and short (as long as the movement they go with, at most a few seconds), and
 * the Grown-ups panel can switch them off. Where the browser has no audio, nothing happens.
 */

export type SoundName =
  | 'bell'
  | 'schoolBell'
  | 'alarm'
  | 'timer'
  | 'music'
  | 'drum'
  | 'thud'
  | 'bounces'
  | 'roll'
  | 'whirr'
  | 'hum'
  | 'boing'
  | 'click'
  | 'clack'
  | 'creak'
  | 'munch'
  | 'water'
  | 'steps'
  | 'kick'
  | 'mixer'

export interface SoundOptions {
  /** How long a sound that goes with a movement lasts, in seconds. */
  seconds?: number
  /** Seconds to wait first, so a sound lands with its moment (marbles meeting mid-roll). */
  delay?: number
}

let enabled = true
let context: AudioContext | null = null
let noise: AudioBuffer | null = null
let master: GainNode | null = null
let limiter: DynamicsCompressorNode | null = null

/** Sound effects on or off, from the Grown-ups panel. Switching off stops anything still playing. */
export function setSoundsOn(on: boolean): void {
  if (enabled && !on) stopSounds()
  enabled = on
}

/** The one soft volume every sound goes through; a new one after sounds are stopped. */
function freshMaster(ctx: AudioContext): GainNode {
  master = ctx.createGain()
  master.gain.value = 0.32
  master.connect(limiter!)
  return master
}

/**
 * Stops whatever is still playing (a rumble can run for seconds), with a quick fade so it never
 * clicks. Used when leaving an activity and when sounds are switched off.
 */
export function stopSounds(): void {
  if (!context || !master) return
  const old = master
  const now = context.currentTime
  try {
    old.gain.cancelScheduledValues(now)
    old.gain.setValueAtTime(old.gain.value, now)
    old.gain.linearRampToValueAtTime(0, now + 0.08)
    setTimeout(() => old.disconnect(), 150)
  } catch {
    // Nothing to stop.
  }
  master = null
}

export function soundsOn(): boolean {
  return enabled
}

type AudioCtor = typeof AudioContext

function audio(): AudioContext | null {
  if (context) return context
  const Ctor: AudioCtor | undefined =
    typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext)
  if (!Ctor) return null
  try {
    context = new Ctor()
    // Everything goes through one soft volume and a limiter, so no sound is ever sharp or loud.
    limiter = context.createDynamicsCompressor()
    limiter.connect(context.destination)
    freshMaster(context)
    return context
  } catch {
    return null
  }
}

function whiteNoise(ctx: AudioContext): AudioBuffer {
  if (noise) return noise
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return noise
}

/** A tone with a quick start and a gentle fade. */
function tone(ctx: AudioContext, at: number, freq: number, length: number, level: number, type: OscillatorType = 'sine', endFreq?: number) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, at)
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, at + length)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(level, at + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  osc.connect(gain).connect(master!)
  osc.start(at)
  osc.stop(at + length + 0.05)
}

/** Filtered noise: rumbles, scrapes, splashes. `shape` gives its loudness over its length, 0 to 1. */
function hiss(ctx: AudioContext, at: number, length: number, level: number, filter: BiquadFilterType, freq: number, shape: (f: number) => number = () => 1) {
  const src = ctx.createBufferSource()
  src.buffer = whiteNoise(ctx)
  src.loop = true
  const biquad = ctx.createBiquadFilter()
  biquad.type = filter
  biquad.frequency.value = freq
  const gain = ctx.createGain()
  const steps = 24
  gain.gain.setValueAtTime(0.0001, at)
  for (let i = 1; i <= steps; i++) gain.gain.linearRampToValueAtTime(Math.max(0.0001, level * shape(i / steps)), at + (length * i) / steps)
  src.connect(biquad).connect(gain).connect(master!)
  src.start(at, Math.random())
  src.stop(at + length + 0.05)
}

/** A struck metal bell: a few partials that are not quite in tune, high ones dying first. */
function strike(ctx: AudioContext, at: number, f0: number, length: number, level: number) {
  const partials: [number, number][] = [
    [1, 1],
    [2.01, 0.5],
    [2.76, 0.35],
    [5.4, 0.18],
  ]
  for (const [ratio, amp] of partials) tone(ctx, at, f0 * ratio, length / (1 + ratio * 0.4), level * amp)
}

const SOUNDS: Record<SoundName, (ctx: AudioContext, now: number, seconds: number) => void> = {
  // A hand bell: one ring, then another softer.
  bell: (ctx, now) => {
    strike(ctx, now, 880, 1.8, 0.5)
    strike(ctx, now + 0.5, 880, 1.4, 0.32)
  },
  // An electric school bell: a fast clatter of strikes.
  schoolBell: (ctx, now, seconds) => {
    for (let t = 0; t < seconds; t += 0.055) strike(ctx, now + t, 1180, 0.12, 0.3)
  },
  // An alarm clock: two quick beeps, four times.
  alarm: (ctx, now) => {
    for (let i = 0; i < 4; i++) {
      tone(ctx, now + i * 0.32, 1900, 0.08, 0.18, 'square')
      tone(ctx, now + i * 0.32 + 0.12, 1900, 0.08, 0.18, 'square')
    }
  },
  // A kitchen timer: a little ding.
  timer: (ctx, now) => {
    strike(ctx, now, 1320, 1.1, 0.4)
  },
  // A radio or a speaker: a short cheerful tune.
  music: (ctx, now) => {
    const notes = [523, 659, 784, 659, 698, 880, 784, 1047]
    notes.forEach((f, i) => {
      tone(ctx, now + i * 0.2, f, 0.24, 0.22, 'triangle')
      if (i % 2 === 0) tone(ctx, now + i * 0.2, f / 2, 0.38, 0.12, 'sine')
    })
  },
  // A drum: a deep thump with a little skin noise.
  drum: (ctx, now) => {
    for (let i = 0; i < 3; i++) {
      tone(ctx, now + i * 0.32, 150, 0.35, 0.7, 'sine', 55)
      hiss(ctx, now + i * 0.32, 0.08, 0.25, 'bandpass', 900, (f) => 1 - f)
    }
  },
  // Something landing: one soft thud.
  thud: (ctx, now) => {
    tone(ctx, now, 140, 0.16, 0.6, 'sine', 50)
  },
  // A ball bouncing lower and lower: thuds closer together and softer.
  bounces: (ctx, now, seconds) => {
    let gap = seconds * 0.24
    let t = 0
    let level = 0.6
    while (t < seconds && level > 0.05) {
      tone(ctx, now + t, 150, 0.14, level, 'sine', 55)
      t += gap
      gap *= 0.75
      level *= 0.78
    }
  },
  // Something rolling: a low rumble that fades as it slows to a stop.
  roll: (ctx, now, seconds) => {
    hiss(ctx, now, seconds, 0.55, 'lowpass', 380, (f) => Math.min(1, f * 6) * (1 - f) ** 0.8)
  },
  // A wind-up toy: a buzzing whirr that runs down.
  whirr: (ctx, now, seconds) => {
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(110, now)
    osc.frequency.linearRampToValueAtTime(70, now + seconds)
    filter.type = 'lowpass'
    filter.frequency.value = 900
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.12, now + 0.05)
    gain.gain.linearRampToValueAtTime(0.0001, now + seconds)
    osc.connect(filter).connect(gain).connect(master!)
    osc.start(now)
    osc.stop(now + seconds + 0.05)
  },
  // A fan: a soft hum and a breath of moving air.
  hum: (ctx, now, seconds) => {
    const shape = (f: number) => Math.min(1, f * 8) * Math.min(1, (1 - f) * 6)
    hiss(ctx, now, seconds, 0.22, 'lowpass', 600, shape)
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 120
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.08, now + 0.2)
    gain.gain.linearRampToValueAtTime(0.0001, now + seconds)
    osc.connect(gain).connect(master!)
    osc.start(now)
    osc.stop(now + seconds + 0.05)
  },
  // A spring or a band let go: a wobbly boing.
  boing: (ctx, now) => {
    tone(ctx, now, 180, 0.45, 0.45, 'sine', 420)
  },
  // A switch: one small click.
  click: (ctx, now) => {
    hiss(ctx, now, 0.03, 0.5, 'highpass', 2500, (f) => 1 - f)
  },
  // Two marbles meeting: a bright clack.
  clack: (ctx, now) => {
    tone(ctx, now, 2400, 0.06, 0.4, 'triangle')
    hiss(ctx, now, 0.03, 0.3, 'highpass', 3000, (f) => 1 - f)
  },
  // A swing's ropes at the top: a slow creak.
  creak: (ctx, now) => {
    for (let i = 0; i < 2; i++) tone(ctx, now + i * 0.9, 320, 0.45, 0.08, 'sawtooth', 380)
  },
  // Eating: three crunchy bites.
  munch: (ctx, now) => {
    for (let i = 0; i < 3; i++) hiss(ctx, now + i * 0.22, 0.1, 0.4, 'bandpass', 1800, (f) => 1 - f)
  },
  // Water pumped up and splashing into a trough.
  water: (ctx, now, seconds) => {
    hiss(ctx, now, seconds, 0.3, 'bandpass', 1100, (f) => Math.min(1, f * 5) * (1 - f * 0.6))
  },
  // Running feet: soft quick steps.
  steps: (ctx, now, seconds) => {
    for (let t = 0; t < seconds; t += 0.22) tone(ctx, now + t, 110, 0.08, 0.3, 'sine', 60)
  },
  // A foot kicking a ball.
  kick: (ctx, now) => {
    tone(ctx, now, 180, 0.12, 0.6, 'sine', 70)
    hiss(ctx, now, 0.05, 0.3, 'bandpass', 1200, (f) => 1 - f)
  },
  // A food mixer: a busy whirr.
  mixer: (ctx, now, seconds) => {
    hiss(ctx, now, seconds, 0.25, 'bandpass', 700, (f) => Math.min(1, f * 6) * Math.min(1, (1 - f) * 6))
    tone(ctx, now, 210, seconds, 0.06, 'sawtooth')
  },
}

/** Plays one sound now, if sounds are on and the browser can. Never throws. */
export function playSound(name: SoundName, options: SoundOptions = {}): void {
  if (!enabled) return
  const ctx = audio()
  if (!ctx) return
  if (!master) freshMaster(ctx)
  try {
    if (ctx.state === 'suspended') void ctx.resume()
    SOUNDS[name](ctx, ctx.currentTime + 0.02 + Math.max(0, options.delay ?? 0), Math.min(Math.max(options.seconds ?? 1.5, 0.2), 6))
  } catch {
    // A sound that cannot play is not worth interrupting a child for.
  }
}
