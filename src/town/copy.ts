import { CHAIN_KEYS, JOB, JOB_ORDER, jobOf } from './model'
import type { ChainKey, DeviceId, JobId, SourceId, Step } from './model'
import type { TownState } from './state'

/** Every piece of text in Spark Town. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { town: '1 Spark Town', fix: '2 Fix it' }

export const JOB_NAME: Record<JobId, string> = {
  sign: 'Playground sign',
  torch: 'Emergency torch',
  bell: 'School bell',
  pump: 'Farm pump',
  cart: 'Toy cart',
  cool: 'Hot classroom',
  village: 'Village lamps',
}

/** The job, as written on screen while the child works on it. */
const PROBLEM: Record<JobId, string> = {
  sign: 'The playground sign should glow in the daytime, and no wire reaches it.',
  torch: 'The power has gone off at night. The emergency torch needs power.',
  bell: 'The school bell is silent. Make it ring.',
  pump: 'The farm needs water pumped from the well. It is windy and cloudy, and no wires reach the farm.',
  cart: 'A toy cart with no motor must roll all the way to the shop.',
  cool: 'The classroom is hot. The children need moving air.',
  village: 'It is a still night, and the village on the hill needs its lamps lit. A full water tank sits above it.',
}

const ASK: Record<JobId, string> = {
  sign: 'The playground sign should glow in the daytime, and no wire reaches it. Choose an energy source and a device, then try it.',
  torch: 'The power has gone off at night. The emergency torch needs power. Choose an energy source and a device, then try it.',
  bell: 'The school bell is silent. Make it ring. Choose an energy source and a device, then try it.',
  pump: 'The farm needs water pumped from the well. It is windy and cloudy, and no wires reach the farm. Choose an energy source and a device, then try it.',
  cart: 'A toy cart with no motor must roll all the way to the shop. Choose an energy source and a device, then try it.',
  cool: 'The classroom is hot. The children need moving air. Choose an energy source and a device, then try it.',
  village: 'It is a still night, and the village on the hill needs its lamps lit. A full water tank sits above it. Choose an energy source and a device, then try it.',
}

const WORKS: Record<JobId, string> = {
  sign: 'It works. The sign glows, with no wire from the town. Which chain shows how?',
  torch: 'It works. The torch shines through the power cut. Which chain shows how?',
  bell: 'It works. The bell rings for the start of school. Which chain shows how?',
  pump: 'It works. Water gushes up from the well. Which chain shows how?',
  cart: 'It works. The cart rolls all the way to the shop. Which chain shows how?',
  cool: 'It works. Moving air cools the classroom. Which chain shows how?',
  village: 'It works. The village lamps light up. Which chain shows how?',
}

/** A device that is not the one the job needs: it still does its own thing. */
const WRONG_DEVICE: Record<DeviceId, string> = {
  lamp: 'The lamp gives out light. Is light what this job needs?',
  torch: 'A torch gives out light. Is that what this job needs?',
  bell: 'The bell gives out sound. Is sound what this job needs?',
  fan: 'The fan gives out moving air. Is that what this job needs?',
  heater: 'The heater warms the room. That is the opposite of what this job needs.',
  pump: 'The pump moves water. Is that what this job needs?',
  cart: 'The cart rolls along. Is that what this job needs?',
  generator: 'A generator makes electricity from moving water. Is that what this job needs?',
}

/** The right device, but a source that cannot power it here, and why. */
const WRONG_SOURCE: Partial<Record<`${JobId}:${SourceId}`, string>> = {
  'sign:socket': 'No wire reaches the sign, so a socket cannot power it.',
  'torch:socket': 'The power is off, so the socket gives nothing.',
  'torch:solar': 'It is night. There is no sunlight for the solar panel.',
  'bell:ramp': 'A ball rolling down a ramp cannot make an electric bell ring.',
  'pump:socket': 'No wires reach the farm, so there is no socket.',
  'pump:solar': 'It is cloudy, so the solar panel gives very little. What is there plenty of today?',
  'cart:battery': 'The cart has no motor, so a battery cannot push it. What could start it moving?',
  'cool:spring': 'A stretched spring cannot power an electric fan.',
  'village:wind': 'It is a still night. There is no wind to turn the turbine.',
  'village:solar': 'It is night. There is no sunlight for the solar panel.',
}

const CHAIN_RIGHT: Record<ChainKey, string> = {
  'sign:solar': 'Yes. Light from the sun, electrical energy along the wire, light from the sign.',
  'sign:battery': 'Yes. Chemical energy in the battery, electrical energy along the wire, light from the sign.',
  'torch:battery': 'Yes. Chemical energy in the battery, electrical energy along the wire, light from the torch.',
  'bell:socket': 'Yes. Electrical energy from the socket, sound from the bell.',
  'bell:battery': 'Yes. Chemical energy in the battery, electrical energy along the wire, sound from the bell.',
  'pump:wind': 'Yes. Kinetic energy in the wind, electrical energy from the turbine, kinetic energy in the pump.',
  'cart:spring': 'Yes. Elastic potential energy in the spring, kinetic energy in the moving cart.',
  'cart:ramp': 'Yes. Gravitational potential energy up the ramp, kinetic energy in the moving cart.',
  'cool:socket': 'Yes. Electrical energy from the socket, kinetic energy in the moving air.',
  'cool:battery': 'Yes. Chemical energy in the battery, electrical energy along the wire, kinetic energy in the moving air.',
  'village:tank': 'Yes. Gravitational potential energy in the high water, kinetic energy as it flows, electrical energy from the generator, light in the lamps.',
} as Record<ChainKey, string>

const CHAIN_HINT = {
  order: 'Look at the order. Where does the energy start?',
  tile: 'One tile is wrong. What does the device give out at the end?',
  more: 'Read it from the energy source to what the device does.',
}

export const COPY = {
  title: 'Spark Town',
  town: {
    intro: 'Spark Town needs help. Tap a place that needs fixing.',
    welcomeBack: 'Welcome back, detective. Spark Town still needs help.',
    allFixed: 'Every job in Spark Town is done. The whole town works.',
    spotsLabel: 'Places in Spark Town',
    fixed: 'fixed',
    needsHelp: 'needs help',
    scene: (fixed: number) => `A map of Spark Town: ${fixed} of 7 places fixed`,
    nextJob: 'Next job',
  },
  fix: {
    ask: (job: JobId) => ASK[job],
    problem: (job: JobId) => PROBLEM[job],
    works: (job: JobId) => WORKS[job],
    wrongDevice: (device: DeviceId) => WRONG_DEVICE[device],
    wrongSource: (job: JobId, source: SourceId) => WRONG_SOURCE[`${job}:${source}`] ?? '',
    jobDone: 'This job is done. Tap Next job, or go back to the town.',
    count: (n: number) => `Job ${n} of 7`,
    sourcesLabel: 'Energy from',
    devicesLabel: 'Device',
    source: { battery: 'Battery', socket: 'Wall socket', solar: 'Solar panel', wind: 'Wind turbine', tank: 'High water tank', spring: 'Stretched spring', ramp: 'Ball on a ramp' } as Record<SourceId, string>,
    device: { lamp: 'Lamp', torch: 'Torch', bell: 'Electric bell', fan: 'Electric fan', heater: 'Electric heater', pump: 'Electric pump', cart: 'Toy cart', generator: 'Turbine and generator' } as Record<DeviceId, string>,
    tryIt: 'Try it',
    notThis: 'Not this one',
    chainQuestion: 'Which chain shows how it works?',
    chainsLabel: 'Energy chains',
    chainRight: (key: ChainKey) => CHAIN_RIGHT[key],
    chainHint: CHAIN_HINT,
    backToTown: 'The town',
    scene: (job: JobId, working: boolean) => `${JOB_NAME[job]}: ${working ? 'working' : 'not working yet'}`,
  },
  doneLine: 'Case closed. Spark Town works. You chose energy sources and devices, and read their energy chains.',
  welcomeBackDone: 'Welcome back, detective. You closed this case before.',
  doneTitle: 'Case closed',
  doneFound: 'You powered all of Spark Town: choosing a source that fits, the device that does the job, and reading its energy chain.',
  backToLibrary: 'Back to the library',
  notebook: {
    jobs: 'Jobs done',
    notYet: 'not done yet',
    finding: 'To power a job, choose an energy source that is there, and a device that gives out what the job needs. Its energy chain tells the story.',
  },
} as const

export function townLine(state: TownState): string {
  if (state.message !== null) return state.message
  if (state.memory.returning) return state.completed ? COPY.welcomeBackDone : COPY.town.welcomeBack
  if (state.step === 'town') {
    if (state.completed) return COPY.doneLine
    return JOB_ORDER.every((j) => state.chained.some((k) => jobOf(k) === j)) ? COPY.town.allFixed : COPY.town.intro
  }
  const key = state.working[state.job]
  if (key && state.chained.includes(key)) return COPY.fix.jobDone
  if (key) return COPY.fix.chainQuestion
  return COPY.fix.ask(state.job)
}

export function allTownLines(): string[] {
  return [
    ...new Set<string>([
      COPY.town.intro,
      COPY.town.welcomeBack,
      COPY.town.allFixed,
      ...Object.values(ASK),
      ...Object.values(WORKS),
      // Only devices offered as a wrong choice for some job (the torch, pump, cart and generator are only offered where they are right).
      ...JOB_ORDER.flatMap((j) => JOB[j].devices.filter((d) => d !== JOB[j].device).map((d) => WRONG_DEVICE[d])),
      ...(Object.values(WRONG_SOURCE) as string[]),
      ...CHAIN_KEYS.map((k) => CHAIN_RIGHT[k]),
      ...Object.values(CHAIN_HINT),
      COPY.fix.jobDone,
      COPY.fix.chainQuestion,
      COPY.doneLine,
      COPY.welcomeBackDone,
    ]),
  ]
}

