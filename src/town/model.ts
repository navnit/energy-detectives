/**
 * Level 8, Spark Town: seven town jobs. For each, a power source and a device are chosen and tried;
 * a pair that works fixes that part of the town, and then its energy chain is chosen.
 */
import type { EnergyForm } from '../ui/shared-copy'

export type Step = 'town' | 'fix'
export const STEP_ORDER: Step[] = ['town', 'fix']

export type JobId = 'sign' | 'torch' | 'bell' | 'pump' | 'cart' | 'cool' | 'village'
export const JOB_ORDER: JobId[] = ['sign', 'torch', 'bell', 'pump', 'cart', 'cool', 'village']

export type SourceId = 'battery' | 'socket' | 'solar' | 'wind' | 'tank' | 'spring' | 'ramp'
export const SOURCES: SourceId[] = ['battery', 'socket', 'solar', 'wind', 'tank', 'spring', 'ramp']
export type DeviceId = 'lamp' | 'torch' | 'bell' | 'fan' | 'heater' | 'pump' | 'cart' | 'generator'
export const DEVICES: DeviceId[] = ['lamp', 'torch', 'bell', 'fan', 'heater', 'pump', 'cart', 'generator']

interface Job {
  /** The choices offered, in the order shown. */
  sources: SourceId[]
  devices: DeviceId[]
  /** The device the job needs, and the sources that can power it here. */
  device: DeviceId
  works: SourceId[]
}

export const JOB: Record<JobId, Job> = {
  sign: { sources: ['solar', 'socket', 'battery'], devices: ['bell', 'lamp', 'fan'], device: 'lamp', works: ['solar', 'battery'] },
  torch: { sources: ['socket', 'battery', 'solar'], devices: ['fan', 'bell', 'torch'], device: 'torch', works: ['battery'] },
  bell: { sources: ['ramp', 'socket', 'battery'], devices: ['bell', 'lamp', 'fan'], device: 'bell', works: ['socket', 'battery'] },
  pump: { sources: ['socket', 'solar', 'wind'], devices: ['lamp', 'pump', 'bell'], device: 'pump', works: ['wind'] },
  cart: { sources: ['battery', 'spring', 'ramp'], devices: ['cart', 'fan', 'lamp'], device: 'cart', works: ['spring', 'ramp'] },
  cool: { sources: ['socket', 'spring', 'battery'], devices: ['heater', 'fan', 'lamp'], device: 'fan', works: ['socket', 'battery'] },
  village: { sources: ['wind', 'tank', 'solar'], devices: ['fan', 'bell', 'generator'], device: 'generator', works: ['tank'] },
}

export type Outcome = { works: true } | { works: false; wrong: 'device' | 'source' }

/** What happens when a pair is tried. The device is checked first: it is what the job asks for. */
export function outcome(job: JobId, source: SourceId, device: DeviceId): Outcome {
  if (device !== JOB[job].device) return { works: false, wrong: 'device' }
  if (!JOB[job].works.includes(source)) return { works: false, wrong: 'source' }
  return { works: true }
}

export type ChainKey = `${JobId}:${SourceId}`

/** The main energy chain for each pair that works. Additional outputs (a little warming) are left out. */
export const CHAIN: Partial<Record<ChainKey, EnergyForm[]>> = {
  'sign:solar': ['light', 'electrical', 'light'],
  'sign:battery': ['chemical', 'electrical', 'light'],
  'torch:battery': ['chemical', 'electrical', 'light'],
  'bell:socket': ['electrical', 'sound'],
  'bell:battery': ['chemical', 'electrical', 'sound'],
  'pump:wind': ['kinetic', 'electrical', 'kinetic'],
  'cart:spring': ['elastic', 'kinetic'],
  'cart:ramp': ['gravitational', 'kinetic'],
  'cool:socket': ['electrical', 'kinetic'],
  'cool:battery': ['chemical', 'electrical', 'kinetic'],
  'village:tank': ['gravitational', 'kinetic', 'electrical', 'light'],
}

export interface ChainOption {
  forms: EnergyForm[]
  /** Right, the right tiles in the wrong order, or one wrong tile. */
  kind: 'right' | 'order' | 'tile'
  right: boolean
}

/**
 * The right chain and two that are not: the same tiles in the wrong order, and one with a wrong
 * tile. The right one's place changes from job to job, so its position cannot be learned.
 */
export function chainOptions(key: ChainKey): ChainOption[] {
  const right = CHAIN[key]!
  let reversed = [...right].reverse()
  if (reversed.join() === right.join()) reversed = [right[1], right[0], ...right.slice(2)]
  const swapAt = right.length - 1
  const stranger: EnergyForm = right[swapAt] === 'sound' ? 'light' : 'sound'
  const wrongTile = right.map((f, i) => (i === swapAt ? stranger : f))
  const options: ChainOption[] = [
    { forms: right, kind: 'right', right: true },
    { forms: reversed, kind: 'order', right: false },
    { forms: wrongTile, kind: 'tile', right: false },
  ]
  const turn = (Object.keys(CHAIN).indexOf(key) * 2) % 3
  return [...options.slice(turn), ...options.slice(0, turn)]
}

/** The source that made a job work, once it has: the chain belongs to that pair. */
export const keyOf = (job: JobId, source: SourceId): ChainKey => `${job}:${source}`
export const CHAIN_KEYS = Object.keys(CHAIN) as ChainKey[]
export const jobOf = (key: ChainKey) => key.split(':')[0] as JobId
