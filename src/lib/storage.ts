import { KIND_ORDER, OBJECT_ORDER } from '../evidence/model'
import type { Kind, ObjectId } from '../evidence/model'
import { START_ORDER } from '../ramp/model'
import type { StartId } from '../ramp/model'

export type Support = 'full' | 'reduced'
/** Whether each new line is read out by itself, or only when the speaker button is tapped. */
export type ReadAloud = 'auto' | 'ask'
/** Calm switches off the jiggling and pulsing in the lens. The ball still rolls. */
export type Motion = 'full' | 'calm'
/** How far a child has got with an activity, as shown on its card in the library. */
export type ActivityStatus = 'not-tried' | 'practising' | 'alone'
export type RampStatus = ActivityStatus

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
  /** Level 1, Evidence Hunt. */
  evidence: {
    /** Things tried in the first picture whose evidence card was picked correctly. */
    tried: ObjectId[]
    /** Kinds of evidence found in the second picture. */
    spotted: Kind[]
    completed: boolean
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
  evidence: { tried: [], spotted: [], completed: false, clean: false },
}

/** A copy of the defaults that is safe to change: no arrays shared with DEFAULT_SAVED. */
function freshSaved(): Saved {
  return {
    ...DEFAULT_SAVED,
    ramp: { ...DEFAULT_SAVED.ramp, tested: [] },
    evidence: { ...DEFAULT_SAVED.evidence, tried: [], spotted: [] },
  }
}

/** Keeps the known values from a stored list, once each, in the order they were stored. */
function known<T extends string>(stored: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(stored)) return []
  return allowed.filter((v) => stored.includes(v)).sort((a, b) => stored.indexOf(a) - stored.indexOf(b))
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
  const fresh = freshSaved()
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
    fresh.ramp.tested = known(parsed.ramp.tested, START_ORDER)
    fresh.ramp.completed = parsed.ramp.completed === true
    fresh.ramp.clean = parsed.ramp.clean === true
  }
  if (isRecord(parsed.evidence)) {
    fresh.evidence.tried = known(parsed.evidence.tried, OBJECT_ORDER)
    fresh.evidence.spotted = known(parsed.evidence.spotted, KIND_ORDER)
    fresh.evidence.completed = parsed.evidence.completed === true
    fresh.evidence.clean = parsed.evidence.clean === true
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

/** The activities whose progress is saved. More are added here as they are built. */
export type ActivityKey = 'ramp' | 'evidence'
export const ACTIVITY_KEYS: ActivityKey[] = ['evidence', 'ramp']

/** "Not tried yet" until something is done; "Can do alone" after a completion with no clue and no wrong answer. */
export function activityStatus(saved: Saved, activity: ActivityKey): ActivityStatus {
  const started = activity === 'ramp' ? saved.ramp.tested.length > 0 : saved.evidence.tried.length + saved.evidence.spotted.length > 0
  if (!started) return 'not-tried'
  const progress = saved[activity]
  return progress.completed && progress.clean ? 'alone' : 'practising'
}

export function rampStatus(saved: Saved): ActivityStatus {
  return activityStatus(saved, 'ramp')
}

/**
 * One activity started again: its tries, finding and notebook are cleared.
 * Other activities, and how the device is set up, are left as they are.
 */
export function withoutActivityProgress(saved: Saved, activity: ActivityKey): Saved {
  return { ...saved, [activity]: freshSaved()[activity] }
}

/**
 * The same device, ready for the next student: every activity is cleared.
 * How the device is set up (support, voice, reading aloud, movement) stays.
 */
export function withoutProgress(saved: Saved): Saved {
  return ACTIVITY_KEYS.reduce(withoutActivityProgress, saved)
}
