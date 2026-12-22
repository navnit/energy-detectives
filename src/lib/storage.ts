import { KIND_ORDER, SETTINGS } from '../evidence/model'
import type { Kind, SettingKey } from '../evidence/model'
import { START_ORDER } from '../ramp/model'
import { APPLIANCE_ORDER, ROUND_ORDER, THING_ORDER } from '../scan/model'
import type { ApplianceId, RoundId, ThingId } from '../scan/model'
import { CARD_ORDER, STORED_ORDER } from '../sort/model'
import { SQUASH_ORDER } from '../launcher/model'
import type { Squash } from '../launcher/model'
import { TURN_OPTIONS } from '../windup/model'
import type { Turns } from '../windup/model'
import { BATTERY_ORDER } from '../torch/model'
import type { BatteryId } from '../torch/model'
import { FOOD_ORDER } from '../fuel/model'
import type { FoodId } from '../fuel/model'
import { CASE_ORDER } from '../follow/model'
import type { CaseId } from '../follow/model'
import { ALL_ROUNDS } from '../shift/model'
import type { RoundKey } from '../shift/model'
import { ROUND_ORDER as CHAIN_ROUNDS } from '../chain/model'
import type { RoundId as ChainRound } from '../chain/model'
import { CLUE_ORDER } from '../car/model'
import type { Clue } from '../car/model'
import { CASE_ORDER as TOKEN_CASES } from '../tokens/model'
import type { CaseId as TokenCase } from '../tokens/model'
import { CHAIN_KEYS as TOWN_KEYS } from '../town/model'
import type { ChainKey as TownKey } from '../town/model'
import { STATION_ORDER as FESTIVAL_STATIONS } from '../festival/model'
import type { Station as FestivalStation } from '../festival/model'
import type { CardId, StoredId } from '../sort/model'
import type { StartId } from '../ramp/model'

export type Support = 'full' | 'reduced'
/** Whether each new line is read out by itself, or only when the speaker button is tapped. */
export type ReadAloud = 'auto' | 'ask'
/** Calm switches off the jiggling and pulsing in the lens. The ball still rolls. */
export type Motion = 'full' | 'calm'
/** Sound effects (bells, music, rolling): separate from the guide's voice. */
export type Sounds = 'on' | 'off'
/** How far a child has got with an activity, as shown on its card in the library. */
export type ActivityStatus = 'not-tried' | 'practising' | 'alone'
export type RampStatus = ActivityStatus

/** What every activity keeps about its case, beside the work done in it. */
export interface CaseRecord {
  completed: boolean
  /** The case has been closed at least once with no clue and no wrong answer. */
  clean: boolean
  /** This go has had a wrong answer or a clue and is not finished yet: leaving must not forget it. */
  slipped?: true
}

export interface Saved {
  v: 1
  support: Support
  /** The guide's voice, by name. Null until someone picks one, which means the usual voice. */
  voice: string | null
  readAloud: ReadAloud
  motion: Motion
  sounds: Sounds
  ramp: {
    /** Starts whose roll has finished. */
    tested: StartId[]
    completed: boolean
    /** The latest completion used no clue and had no wrong Check. */
    clean: boolean
    slipped?: true
  }
  /** Level 1, Evidence Hunt (the playground). */
  evidence: HuntProgress
  /** Level 1, Kitchen Clues. */
  kitchen: HuntProgress
  /** Level 2, Scan the Town. */
  scan: {
    /** Things scanned in the living room. */
    scanned: ThingId[]
    /** Pictures named correctly. */
    named: RoundId[]
    /** Working things whose energy in and out was checked right. */
    solved: ApplianceId[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 3, Waiting or Happening?. */
  sort: {
    /** Still things let go in the first step. */
    released: StoredId[]
    /** Cards sorted into the right pile. */
    sorted: CardId[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 3, Elastic Launcher. */
  launcher: {
    /** Squashes launched. */
    tried: Squash[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 3, Wind-up Toy. */
  windup: {
    /** Numbers of turns let go with. */
    tried: Turns[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 3, Battery and Torch. */
  torch: {
    /** Batteries put in and switched on, or found too big. */
    tried: BatteryId[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 3, Fuel for the Detective. */
  fuel: {
    /** Snacks eaten before a finished run. */
    tried: FoodId[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 4, Where Did It Go?. */
  follow: {
    /** Cases whose arrow was drawn the right way. */
    solved: CaseId[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 5, Shapeshifter Workshop. */
  shift: {
    /** Rounds answered right, as `step:round`. */
    done: RoundKey[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 6, Chain Builder. */
  chain: {
    /** Rounds whose chain was right. */
    done: ChainRound[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 7, The Stopped Car. */
  car: {
    /** Clues found after the car stopped. */
    found: Clue[]
    /** The car has been pushed and has stopped. */
    rolled: boolean
    /** The tokens have been counted (step 2), and the two floors explained (step 3). */
    counted: boolean
    floors: boolean
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 7, Ten Tokens. */
  tokens: {
    /** Cases watched in step 1. */
    watched: TokenCase[]
    /** The fan's questions (step 2) and the two fans' (step 3) answered. */
    fan: boolean
    fans: boolean
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 8, Spark Town. */
  town: {
    /** Jobs done, each as the pair that made it work, as `job:source`. */
    fixed: TownKey[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
  /** Level 8, The Town Festival. */
  festival: {
    /** Stations ready: their source chosen, outputs found and chain read. */
    ready: FestivalStation[]
    completed: boolean
    clean: boolean
    slipped?: true
  }
}

/** How far a child has got with one of the Level 1 hunts. */
export interface HuntProgress {
  /** Things tried in the first picture whose evidence card was picked correctly. */
  tried: string[]
  /** Kinds of evidence found in the second picture. */
  spotted: Kind[]
  completed: boolean
  clean: boolean
  slipped?: true
}

const HUNTS: SettingKey[] = ['evidence', 'kitchen']

const KEY = 'energy-detectives'

export const DEFAULT_SAVED: Saved = {
  v: 1,
  support: 'full',
  voice: null,
  readAloud: 'auto',
  motion: 'full',
  sounds: 'on',
  ramp: { tested: [], completed: false, clean: false },
  evidence: { tried: [], spotted: [], completed: false, clean: false },
  kitchen: { tried: [], spotted: [], completed: false, clean: false },
  scan: { scanned: [], named: [], solved: [], completed: false, clean: false },
  sort: { released: [], sorted: [], completed: false, clean: false },
  launcher: { tried: [], completed: false, clean: false },
  windup: { tried: [], completed: false, clean: false },
  torch: { tried: [], completed: false, clean: false },
  fuel: { tried: [], completed: false, clean: false },
  follow: { solved: [], completed: false, clean: false },
  shift: { done: [], completed: false, clean: false },
  chain: { done: [], completed: false, clean: false },
  car: { found: [], rolled: false, counted: false, floors: false, completed: false, clean: false },
  tokens: { watched: [], fan: false, fans: false, completed: false, clean: false },
  town: { fixed: [], completed: false, clean: false },
  festival: { ready: [], completed: false, clean: false },
}

/** A copy of the defaults that is safe to change: no arrays shared with DEFAULT_SAVED. */
function freshSaved(): Saved {
  return {
    ...DEFAULT_SAVED,
    ramp: { ...DEFAULT_SAVED.ramp, tested: [] },
    evidence: { ...DEFAULT_SAVED.evidence, tried: [], spotted: [] },
    kitchen: { ...DEFAULT_SAVED.kitchen, tried: [], spotted: [] },
    scan: { ...DEFAULT_SAVED.scan, scanned: [], named: [], solved: [] },
    sort: { ...DEFAULT_SAVED.sort, released: [], sorted: [] },
    launcher: { ...DEFAULT_SAVED.launcher, tried: [] },
    windup: { ...DEFAULT_SAVED.windup, tried: [] },
    torch: { ...DEFAULT_SAVED.torch, tried: [] },
    fuel: { ...DEFAULT_SAVED.fuel, tried: [] },
    follow: { ...DEFAULT_SAVED.follow, solved: [] },
    shift: { ...DEFAULT_SAVED.shift, done: [] },
    chain: { ...DEFAULT_SAVED.chain, done: [] },
    car: { ...DEFAULT_SAVED.car, found: [] },
    tokens: { ...DEFAULT_SAVED.tokens, watched: [] },
    town: { ...DEFAULT_SAVED.town, fixed: [] },
    festival: { ...DEFAULT_SAVED.festival, ready: [] },
  }
}

/** Keeps the known values from a stored list, once each, in the order they were stored. */
function known<T extends string | number>(stored: unknown, allowed: readonly T[]): T[] {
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
  if (parsed.sounds === 'on' || parsed.sounds === 'off') fresh.sounds = parsed.sounds
  if (isRecord(parsed.ramp)) {
    fresh.ramp.tested = known(parsed.ramp.tested, START_ORDER)
    fresh.ramp.completed = parsed.ramp.completed === true
    fresh.ramp.clean = parsed.ramp.clean === true
  }
  for (const hunt of HUNTS) {
    const stored = parsed[hunt]
    if (!isRecord(stored)) continue
    // Each hunt keeps only its own things: a playground thing is not a kitchen thing.
    fresh[hunt].tried = known(stored.tried, SETTINGS[hunt].objectOrder)
    fresh[hunt].spotted = known(stored.spotted, KIND_ORDER)
    fresh[hunt].completed = stored.completed === true
    fresh[hunt].clean = stored.clean === true
  }
  if (isRecord(parsed.scan)) {
    fresh.scan.scanned = known(parsed.scan.scanned, THING_ORDER)
    fresh.scan.named = known(parsed.scan.named, ROUND_ORDER)
    fresh.scan.solved = known(parsed.scan.solved, APPLIANCE_ORDER)
    fresh.scan.completed = parsed.scan.completed === true
    fresh.scan.clean = parsed.scan.clean === true
  }
  if (isRecord(parsed.sort)) {
    fresh.sort.released = known(parsed.sort.released, STORED_ORDER)
    fresh.sort.sorted = known(parsed.sort.sorted, CARD_ORDER)
    fresh.sort.completed = parsed.sort.completed === true
    fresh.sort.clean = parsed.sort.clean === true
  }
  if (isRecord(parsed.launcher)) {
    fresh.launcher.tried = known(parsed.launcher.tried, SQUASH_ORDER)
    fresh.launcher.completed = parsed.launcher.completed === true
    fresh.launcher.clean = parsed.launcher.clean === true
  }
  if (isRecord(parsed.windup)) {
    fresh.windup.tried = known(parsed.windup.tried, TURN_OPTIONS)
    fresh.windup.completed = parsed.windup.completed === true
    fresh.windup.clean = parsed.windup.clean === true
  }
  if (isRecord(parsed.torch)) {
    fresh.torch.tried = known(parsed.torch.tried, BATTERY_ORDER)
    fresh.torch.completed = parsed.torch.completed === true
    fresh.torch.clean = parsed.torch.clean === true
  }
  if (isRecord(parsed.fuel)) {
    fresh.fuel.tried = known(parsed.fuel.tried, FOOD_ORDER)
    fresh.fuel.completed = parsed.fuel.completed === true
    fresh.fuel.clean = parsed.fuel.clean === true
  }
  if (isRecord(parsed.follow)) {
    fresh.follow.solved = known(parsed.follow.solved, CASE_ORDER)
    fresh.follow.completed = parsed.follow.completed === true
    fresh.follow.clean = parsed.follow.clean === true
  }
  if (isRecord(parsed.shift)) {
    fresh.shift.done = known(parsed.shift.done, ALL_ROUNDS)
    fresh.shift.completed = parsed.shift.completed === true
    fresh.shift.clean = parsed.shift.clean === true
  }
  if (isRecord(parsed.chain)) {
    fresh.chain.done = known(parsed.chain.done, CHAIN_ROUNDS)
    fresh.chain.completed = parsed.chain.completed === true
    fresh.chain.clean = parsed.chain.clean === true
  }
  if (isRecord(parsed.car)) {
    fresh.car.found = known(parsed.car.found, CLUE_ORDER)
    fresh.car.rolled = parsed.car.rolled === true
    fresh.car.counted = parsed.car.counted === true
    fresh.car.floors = parsed.car.floors === true
    fresh.car.completed = parsed.car.completed === true
    fresh.car.clean = parsed.car.clean === true
  }
  if (isRecord(parsed.tokens)) {
    fresh.tokens.watched = known(parsed.tokens.watched, TOKEN_CASES)
    fresh.tokens.fan = parsed.tokens.fan === true
    fresh.tokens.fans = parsed.tokens.fans === true
    fresh.tokens.completed = parsed.tokens.completed === true
    fresh.tokens.clean = parsed.tokens.clean === true
  }
  if (isRecord(parsed.town)) {
    // One pair per job: a second pair for the same job is not kept.
    const fixed = known(parsed.town.fixed, TOWN_KEYS)
    fresh.town.fixed = fixed.filter((k, i) => fixed.findIndex((o) => o.split(':')[0] === k.split(':')[0]) === i)
    fresh.town.completed = parsed.town.completed === true
    fresh.town.clean = parsed.town.clean === true
  }
  if (isRecord(parsed.festival)) {
    fresh.festival.ready = known(parsed.festival.ready, FESTIVAL_STATIONS)
    fresh.festival.completed = parsed.festival.completed === true
    fresh.festival.clean = parsed.festival.clean === true
  }
  for (const key of ACTIVITY_KEYS) {
    const stored = parsed[key]
    if (isRecord(stored) && stored.slipped === true) fresh[key].slipped = true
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
export type ActivityKey = 'ramp' | 'scan' | 'sort' | 'launcher' | 'windup' | 'torch' | 'fuel' | 'follow' | 'shift' | 'chain' | 'car' | 'tokens' | 'town' | 'festival' | SettingKey

/**
 * An activity's record after something happens in it. The one rule for every activity:
 * - "Can do alone" needs a case closed with no clue and no wrong answer in that go, over however many
 *   visits it took. Once earned it is kept; a clean replay after a helped first go earns it.
 * - While a finished case is played again, its record is left as it was, so a replay left halfway
 *   loses nothing. Closing it can only earn "Can do alone".
 */
export function caseAfter<R extends CaseRecord>(
  before: R,
  work: Omit<R, keyof CaseRecord>,
  now: { closed: boolean; slipped: boolean; replaying: boolean },
): R {
  const clean = before.clean || (now.closed && !now.slipped)
  if (now.replaying) return clean === before.clean ? before : { ...before, clean }
  const { slipped, ...rest } = { ...before, ...work, completed: before.completed || now.closed, clean }
  // Only a first go is remembered between visits: a finished case asks everything afresh each time.
  return { ...rest, ...(!rest.completed && (slipped || now.slipped) ? { slipped: true } : {}) } as R
}

export const ACTIVITY_KEYS: ActivityKey[] = ['evidence', 'kitchen', 'scan', 'sort', 'ramp', 'launcher', 'windup', 'torch', 'fuel', 'follow', 'shift', 'chain', 'car', 'tokens', 'town', 'festival']

/** "Not tried yet" until something is done; "Can do alone" after a completion with no clue and no wrong answer. */
export function activityStatus(saved: Saved, activity: ActivityKey): ActivityStatus {
  const started =
    activity === 'ramp'
      ? saved.ramp.tested.length > 0
      : activity === 'car'
        ? saved.car.found.length > 0 || saved.car.rolled || saved.car.counted || saved.car.floors
      : activity === 'tokens'
        ? saved.tokens.watched.length > 0 || saved.tokens.fan || saved.tokens.fans
      : activity === 'town'
        ? saved.town.fixed.length > 0
      : activity === 'festival'
        ? saved.festival.ready.length > 0 || saved.festival.completed
      : activity === 'follow'
        ? saved.follow.solved.length > 0
        : activity === 'shift' || activity === 'chain'
          ? saved[activity].done.length > 0
      : activity === 'launcher' || activity === 'windup' || activity === 'torch' || activity === 'fuel'
        ? saved[activity].tried.length > 0
      : activity === 'scan'
        ? saved.scan.scanned.length + saved.scan.named.length + saved.scan.solved.length > 0
        : activity === 'sort'
          ? saved.sort.released.length + saved.sort.sorted.length > 0
          : saved[activity].tried.length + saved[activity].spotted.length > 0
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
