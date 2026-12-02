import { START_ORDER } from '../ramp/model'
import type { StartId } from '../ramp/model'

export type Support = 'full' | 'reduced'
/** Whether each new line is read out by itself, or only when the speaker button is tapped. */
export type ReadAloud = 'auto' | 'ask'
/** Calm switches off the jiggling and pulsing in the lens. The ball still rolls. */
export type Motion = 'full' | 'calm'
export type RampStatus = 'not-tried' | 'practising' | 'alone'

export interface Saved {
  v: 1
  support: Support
  /** The guide's voice, by name. Null until someone picks one, which means the usual voice. */
  voice: string | null
  readAloud: ReadAloud
  motion: Motion
  ramp: {
    /** Starts whose roll has finished. */
    tested: StartId[]
    completed: boolean
    /** The latest completion used no clue and had no wrong Check. */
    clean: boolean
  }
}

const KEY = 'energy-detectives'

export const DEFAULT_SAVED: Saved = {
  v: 1,
  support: 'full',
  voice: null,
  readAloud: 'auto',
  motion: 'full',
  ramp: { tested: [], completed: false, clean: false },
}

function browserStorage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Reads saved progress. Anything missing, blocked, unreadable or from another
 * version gives the defaults, so the app always starts.
 */
export function loadSaved(storage: Pick<Storage, 'getItem'> | undefined = browserStorage()): Saved {
  const fresh: Saved = { ...DEFAULT_SAVED, ramp: { ...DEFAULT_SAVED.ramp, tested: [] } }
  let parsed: unknown
  try {
    const raw = storage?.getItem(KEY)
    if (!raw) return fresh
    parsed = JSON.parse(raw)
  } catch {
    return fresh
  }
  if (!isRecord(parsed) || parsed.v !== 1) return fresh

  if (parsed.support === 'full' || parsed.support === 'reduced') fresh.support = parsed.support
  if (typeof parsed.voice === 'string' && parsed.voice !== '') fresh.voice = parsed.voice
  if (parsed.readAloud === 'auto' || parsed.readAloud === 'ask') fresh.readAloud = parsed.readAloud
  if (parsed.motion === 'full' || parsed.motion === 'calm') fresh.motion = parsed.motion
  if (isRecord(parsed.ramp)) {
    const { tested, completed, clean } = parsed.ramp
    if (Array.isArray(tested)) {
      fresh.ramp.tested = START_ORDER.filter((s) => tested.includes(s)).sort(
        (a, b) => tested.indexOf(a) - tested.indexOf(b),
      )
    }
    fresh.ramp.completed = completed === true
    fresh.ramp.clean = clean === true
  }
  return fresh
}

/** Writes saved progress. A full or blocked store is ignored: playing matters more than saving. */
export function saveSaved(saved: Saved, storage: Pick<Storage, 'setItem'> | undefined = browserStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(saved))
  } catch {
    // Nothing useful to do; the child keeps playing.
  }
}

export function rampStatus(saved: Saved): RampStatus {
  if (saved.ramp.tested.length === 0) return 'not-tried'
  return saved.ramp.completed && saved.ramp.clean ? 'alone' : 'practising'
}

/** The activities whose progress is saved. More are added here as they are built. */
export type ActivityKey = 'ramp'

/**
 * One activity started again: its tries, finding and notebook are cleared.
 * Other activities, and how the device is set up, are left as they are.
 */
export function withoutActivityProgress(saved: Saved, activity: ActivityKey): Saved {
  return { ...saved, [activity]: { ...DEFAULT_SAVED[activity], tested: [] } }
}

/**
 * The same device, ready for the next student: every activity is cleared.
 * How the device is set up (support, voice, reading aloud, movement) stays.
 */
export function withoutProgress(saved: Saved): Saved {
  return withoutActivityProgress(saved, 'ramp')
}
