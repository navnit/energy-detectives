/**
 * Level 7, Ten Tokens. Ten tokens stand for the energy of something that slows down (a swing, a bell,
 * a bouncing ball) or of a fan, and move into the boxes it goes to. Every split is a model, not a
 * measurement. Times are in seconds.
 */

export type Step = 'slow' | 'fan' | 'fans' | 'explain'
export const STEP_ORDER: Step[] = ['slow', 'fan', 'fans', 'explain']

export type CaseId = 'swing' | 'bell' | 'ball'
export const CASE_ORDER: CaseId[] = ['swing', 'bell', 'ball']

export type Out = 'kinetic' | 'thermal' | 'sound'
/** Where each token goes, in the order they leave. */
export type Plan = readonly Out[]

const plan = (spec: Partial<Record<Out, number>>, order: Out[]): Plan => {
  const left = { ...spec }
  const out: Out[] = []
  while (out.length < 10) {
    for (const o of order) {
      if ((left[o] ?? 0) > 0) {
        out.push(o)
        left[o] = (left[o] ?? 0) - 1
      }
    }
  }
  return out
}

/** Swing: mostly warming (air and the ropes rubbing), a creak of sound. Bell: mostly sound. Ball: mostly warming, thuds of sound. */
export const CASE_PLAN: Record<CaseId, Plan> = {
  swing: plan({ thermal: 9, sound: 1 }, ['thermal', 'thermal', 'thermal', 'thermal', 'sound']),
  bell: plan({ sound: 7, thermal: 3 }, ['sound', 'sound', 'thermal']),
  ball: plan({ thermal: 7, sound: 3 }, ['thermal', 'thermal', 'sound']),
}
/** Step 1's guess: every box the child thinks the tokens will go to. Light is there to be ruled out. */
export type Guess = 'thermal' | 'sound' | 'light'
export const GUESS_ORDER: Guess[] = ['thermal', 'sound', 'light']

/** Two fans, each given ten tokens: fan A sends more of them to moving air. */
export type FanId = 'a' | 'b'
export const FAN_PLAN: Record<FanId, Plan> = {
  a: plan({ kinetic: 7, thermal: 2, sound: 1 }, ['kinetic', 'kinetic', 'thermal', 'kinetic', 'kinetic', 'sound']),
  b: plan({ kinetic: 4, thermal: 4, sound: 2 }, ['kinetic', 'thermal', 'sound', 'thermal']),
}

/** Every case and fan plays for this long: under five seconds. */
export const SECONDS = 4.6
/** How long a token takes to move between boxes. */
export const FLIGHT = 0.45

/** Tokens leave evenly while a fan runs; a slowing thing gives most of its energy away early. */
export function leaveTime(k: number, steady: boolean): number {
  const span = SECONDS - FLIGHT - 0.05
  return steady ? span * ((k + 0.5) / 10) : span * (1 - Math.sqrt((9 - k) / 10))
}

export interface Flow {
  start: number
  landed: Record<Out, number>
  flying: { k: number; to: Out; part: number; slot: number }[]
}

/** Where every token is `t` seconds in. A token in flight knows the place it will land in. */
export function flowAt(p: Plan, t: number, steady = false): Flow {
  const now: Flow = { start: 0, landed: { kinetic: 0, thermal: 0, sound: 0 }, flying: [] }
  const seen: Record<Out, number> = { kinetic: 0, thermal: 0, sound: 0 }
  p.forEach((to, k) => {
    const left = leaveTime(k, steady)
    const slot = seen[to]++
    if (t < left) now.start++
    else if (t < left + FLIGHT) now.flying.push({ k, to, part: (t - left) / FLIGHT, slot })
    else now.landed[to]++
  })
  return now
}

const fade = (t: number) => Math.max(0, 1 - t / SECONDS)

/**
 * The swing's angle from hanging straight down, in radians. It starts at the bottom, moving: the
 * tokens start in Moving, and a swing held up high would be storing energy instead.
 */
export const swingAngle = (t: number) => 0.4 * fade(t) ** 1.4 * Math.sin(Math.PI * t)

/** How far the bell rocks as it rings, in radians: a fast shiver that dies away. */
export const bellShake = (t: number) => 0.14 * fade(t) ** 2 * Math.sin(38 * t)

/**
 * The ball: it starts on the floor, already moving up from a bounce (moving, as the tokens say),
 * rising to about 220, and each bounce is three quarters as fast as the one before.
 */
const RISE = 220
const G = 1450
const KEEP = 0.75
export const BALL_REST = 0
export function ballHeight(t: number): number {
  let time = t
  let speed = Math.sqrt(2 * G * RISE)
  while (speed > 25) {
    const flight = (2 * speed) / G
    if (time < flight) return Math.max(0, speed * time - 0.5 * G * time * time)
    time -= flight
    speed *= KEEP
  }
  return BALL_REST
}

/** Questions in steps 2, 3 and 4, each with one right answer. */
export type QuestionId = 'air' | 'want' | 'all' | 'more' | 'cool' | 'bell' | 'total' | 'after'
export type AnswerId =
  | 'n2'
  | 'n7'
  | 'n10'
  | 'n3'
  | 'kinetic'
  | 'thermal'
  | 'sound'
  | 'a'
  | 'b'
  | 'same'
  | 'soundWarming'
  | 'destroyed'
  | 'shaking'
  | 'warmsRoom'
  | 'vanishes'
  | 'forever'

export const QUESTIONS = { fan: ['air', 'want', 'all'], fans: ['more', 'cool'], explain: ['bell', 'total', 'after'] } as const satisfies Record<Exclude<Step, 'slow'>, readonly QuestionId[]>

export const ANSWERS: Record<QuestionId, AnswerId[]> = {
  air: ['n2', 'n7', 'n10'],
  want: ['kinetic', 'thermal', 'sound'],
  all: ['n7', 'n10', 'n3'],
  more: ['a', 'b', 'same'],
  cool: ['a', 'b'],
  bell: ['soundWarming', 'destroyed', 'shaking'],
  total: ['n7', 'n10', 'n3'],
  after: ['warmsRoom', 'vanishes', 'forever'],
}

export const RIGHT: Record<QuestionId, AnswerId> = { air: 'n7', want: 'kinetic', all: 'n10', more: 'a', cool: 'a', bell: 'soundWarming', total: 'n10', after: 'warmsRoom' }
