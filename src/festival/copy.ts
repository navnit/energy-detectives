import type { EnergyForm } from '../ui/shared-copy'
import { STATION, STATION_ORDER } from './model'
import type { ChainKind, SourceId, Station, Step } from './model'
import type { FestivalState } from './state'

/** Every piece of text in The Town Festival. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { lights: '1 Lights', music: '2 Music', ride: '3 Ride', festival: '4 Festival' }

export const STATION_NAME: Record<Station, string> = { lights: 'Festival lights', music: 'Music stage', ride: 'Roundabout' }

/** The job, as written on screen while the child works on it. */
const PROBLEM: Record<Station, string> = {
  lights: 'The festival lights hang across the green. The green is far from the town hall, and the flags hang still.',
  music: 'The band plays on the stage beside the town hall, all evening. The sun has set.',
  ride: 'The roundabout has no motor. Someone has to start it turning.',
}

const ASK: Record<Station, string> = {
  lights: 'The festival lights hang across the green. The green is far from the town hall, and the flags hang still. Choose an energy source, then try it.',
  music: 'The band plays on the stage beside the town hall, all evening. The sun has set. Choose an energy source, then try it.',
  ride: 'The roundabout has no motor. Someone has to start it turning. Choose an energy source, then try it.',
}

const NO_SUN = 'The sun has set. There is no sunlight for the solar panel.'

/** A source that is not there tonight, and why. It never runs. */
const WRONG_SOURCE: Partial<Record<`${Station}:${SourceId}`, string>> = {
  'lights:socket': 'The socket is in the town hall, and no wire reaches the green.',
  'lights:wind': 'Look at the flags. They hang still. There is no wind tonight.',
  'music:solar': NO_SUN,
  'music:spring': 'A spring pushes for a moment. The music must play all evening.',
  'ride:battery': 'The roundabout has no motor, so a battery has nothing to turn.',
  'ride:solar': NO_SUN,
}

const RUNS: Record<Station, string> = {
  lights: 'The lights are on. What comes out of them? Pick every one, then Check.',
  music: 'The band is playing. What comes out of the speaker? Pick every one, then Check.',
  ride: 'The roundabout is turning. What comes out of it? Pick every one, then Check.',
}

/** A tile that does not come out, said where the child can check it. */
const NOT_OUT: Partial<Record<`${Station}:${EnergyForm}`, string>> = {
  'lights:sound': 'The lights make no sound. Listen again.',
  'lights:kinetic': 'Nothing moves in the lights. Look again.',
  'music:light': 'The speaker does not light up. Look again.',
  'music:electrical': 'Electrical energy goes in along the cable. What comes out?',
  'ride:light': 'The roundabout does not light up. Look again.',
}

/** Something that comes out but was not picked: where to look or listen for it. */
const MISSING: Partial<Record<`${Station}:${EnergyForm}`, string>> = {
  'lights:light': 'Something else comes out too. What do you see?',
  'lights:thermal': 'Something else comes out too. Look at the wavy lines above the bulbs.',
  'music:sound': 'Something else comes out too. What do you hear?',
  'music:thermal': 'Something else comes out too. Look at the wavy lines by the speaker.',
  'ride:kinetic': 'Something else comes out too. Look at what it does.',
  'ride:sound': 'Something else comes out too. Listen as it turns.',
  'ride:thermal': 'Something else comes out too. Look at the wavy lines in the middle, where it rubs.',
}

const OUTPUTS_MORE: Record<Station, string> = {
  lights: 'The bulbs give out light, and they warm up a little. Pick those two.',
  music: 'The speaker gives out sound, and it warms up a little. Pick those two.',
  ride: 'It moves, it creaks, and it warms a little where it rubs. Pick those three.',
}

const OUT_RIGHT: Record<Station, string> = {
  lights: 'Yes. Light, the job we want, and a little warming too. Which chain shows how it works?',
  music: 'Yes. Sound, the job we want, and a little warming too. Which chain shows how it works?',
  ride: 'Yes. Movement, the job we want, and some sound and warming too. Which chain shows how it works?',
}

const CHAIN_TILE_HINT: Record<Station, string> = {
  lights: 'One tile is wrong. What do the lights give out at the end?',
  music: 'One tile is wrong. What does the speaker give out?',
  ride: 'One tile is wrong. Where did your push get its energy?',
}
const CHAIN_ORDER_HINT = 'Look at the order. Where does the energy start?'
const CHAIN_MORE = 'Read it from the energy source to what it does.'

const CHAIN_RIGHT: Record<Station, string> = {
  lights: 'Yes. Chemical energy in the battery, electrical energy along the wire, light from the bulbs. The lights are ready.',
  music: 'Yes. Electrical energy from the socket, sound from the speaker. The music is ready.',
  ride: 'Yes. Chemical energy from the food you ate, kinetic energy as the roundabout turns. The ride is ready.',
}

const READY: Record<Station, string> = {
  lights: 'The lights are ready. Tap Next.',
  music: 'The music is ready. Tap Next.',
  ride: 'The ride is ready. Tap Next.',
}

/** What each level found out, for the summary that comes with the title. One fixed line each. */
export const FINDINGS: { level: number; title: string; finding: string }[] = [
  { level: 1, title: 'Find the Evidence', finding: 'Energy shows itself when things move, light up, make a sound, get warmer or change shape.' },
  { level: 2, title: 'Scan the Town', finding: 'Energy has names: light, sound, kinetic, thermal, electrical and chemical.' },
  { level: 3, title: 'Unlock Hidden Energy', finding: 'Energy can be stored, waiting: high up, stretched or squashed, in food and in batteries.' },
  { level: 4, title: 'Follow the Energy', finding: 'Energy moves from one thing to another.' },
  { level: 5, title: 'Energy Shapeshifter', finding: 'Machines change energy from one form into another.' },
  { level: 6, title: 'Connect the Energy Chain', finding: 'An energy chain shows each step, from the source to the job.' },
  { level: 7, title: 'The Missing Energy Mystery', finding: 'Energy is never used up. It spreads out, mostly as warming and sound.' },
  { level: 8, title: 'Power the Town', finding: 'To do a job, choose a source that is there and a device that does the job.' },
]

export const COPY = {
  title: 'The Town Festival',
  station: {
    ask: (s: Station) => ASK[s],
    problem: (s: Station) => PROBLEM[s],
    wrongSource: (s: Station, source: SourceId) => WRONG_SOURCE[`${s}:${source}`] ?? '',
    runs: (s: Station) => RUNS[s],
    notOut: (s: Station, form: EnergyForm) => NOT_OUT[`${s}:${form}`] ?? '',
    missing: (s: Station, form: EnergyForm) => MISSING[`${s}:${form}`] ?? '',
    outputsMore: (s: Station) => OUTPUTS_MORE[s],
    outRight: (s: Station) => OUT_RIGHT[s],
    chainHint: (s: Station, kind: Exclude<ChainKind, 'right'> | 'more') => (kind === 'more' ? CHAIN_MORE : kind === 'order' ? CHAIN_ORDER_HINT : CHAIN_TILE_HINT[s]),
    chainRight: (s: Station) => CHAIN_RIGHT[s],
    ready: (s: Station) => READY[s],
    count: (s: Station) => `Station ${STATION_ORDER.indexOf(s) + 1} of 3`,
    sourcesLabel: 'Energy from',
    source: { battery: 'Battery pack', socket: 'Wall socket', wind: 'Wind turbine', solar: 'Solar panel', spring: 'Stretched spring', push: 'Your push' } as Record<SourceId, string>,
    outputsLabel: 'What comes out? Pick every one.',
    chainsLabel: 'Which chain shows how it works?',
    tryIt: 'Try it',
    check: 'Check',
    next: 'Next',
    notThis: 'Not this one',
    scene: (s: Station, working: boolean) => `${STATION_NAME[s]}: ${working ? 'working' : 'not working yet'}`,
  },
  festival: {
    notReady: 'Get the lights, the music and the ride ready first. Then start the festival.',
    startAsk: 'Everything is ready. Tap Start the festival.',
    playing: 'The lights glow, the band plays and the roundabout turns.',
    start: 'Start the festival',
    goTo: (s: Station) => `Get the ${s === 'lights' ? 'lights' : s === 'music' ? 'music' : 'ride'} ready`,
    stationsLabel: 'The three stations',
    readyMark: 'ready',
    notReadyMark: 'not ready yet',
    scene: (n: number) => `The town green at night: ${n} of 3 stations ready`,
    found: 'What you found out',
  },
  award: {
    title: 'Energy Detective',
    intro: 'You got the whole festival running. This is what you found out on the way.',
    level: (n: number) => `Level ${n}`,
    closedHere: 'a case closed here',
    close: 'Close',
  },
  doneLine: 'Case closed. The festival is running, and you are an Energy Detective. Here is what you found out.',
  welcomeBack: 'Welcome back, detective. The festival still needs you.',
  welcomeBackDone: 'Welcome back, detective. You closed this case before.',
  backToLibrary: 'Back to the library',
  notebook: {
    stations: 'Stations ready',
    notYet: 'not ready yet',
    readyNow: 'ready',
    finding: 'To get a job done, choose a source that is there, notice everything that comes out, and read its energy chain.',
  },
} as const

export function festivalLine(state: FestivalState): string {
  if (state.message !== null) return state.message
  if (state.memory.returning) return state.completed ? COPY.welcomeBackDone : COPY.welcomeBack
  if (state.step === 'festival') {
    if (state.completed) return COPY.doneLine
    return state.ready.length === STATION_ORDER.length ? COPY.festival.startAsk : COPY.festival.notReady
  }
  const s = state.step
  if (state.ready.includes(s)) return COPY.station.ready(s)
  if (state.outputsRight.includes(s)) return COPY.station.outRight(s)
  if (state.ran.includes(s)) return COPY.station.runs(s)
  return COPY.station.ask(s)
}

export function allFestivalLines(): string[] {
  return [
    ...new Set<string>([
      ...STATION_ORDER.flatMap((s) => [
        ASK[s],
        RUNS[s],
        OUTPUTS_MORE[s],
        OUT_RIGHT[s],
        CHAIN_TILE_HINT[s],
        CHAIN_RIGHT[s],
        READY[s],
        ...STATION[s].sources.filter((x) => x !== STATION[s].source).map((x) => COPY.station.wrongSource(s, x)),
        ...STATION[s].offered.filter((f) => !STATION[s].out.includes(f)).map((f) => COPY.station.notOut(s, f)),
        ...STATION[s].out.map((f) => COPY.station.missing(s, f)),
      ]),
      CHAIN_ORDER_HINT,
      CHAIN_MORE,
      COPY.festival.notReady,
      COPY.festival.startAsk,
      COPY.festival.playing,
      COPY.doneLine,
      COPY.welcomeBack,
      COPY.welcomeBackDone,
    ]),
  ]
}
