import type { RampStatus } from '../lib/storage'

/** Every piece of text in the activity library. */

export interface Level {
  number: number
  title: string
  place?: string
  about?: string
}

export const LEVELS: Level[] = [
  { number: 1, title: 'Find the Evidence' },
  { number: 2, title: 'Scan the Town' },
  {
    number: 3,
    title: 'Unlock Hidden Energy',
    place: 'Science laboratory',
    about: 'Discover energy that is stored even when nothing is moving.',
  },
  { number: 4, title: 'Follow the Energy' },
  { number: 5, title: 'Energy Shapeshifter' },
  { number: 6, title: 'Connect the Energy Chain' },
  { number: 7, title: 'The Missing Energy Mystery' },
  { number: 8, title: 'Power the Town' },
]

export type ActivityId = 'ramp' | 'launcher' | 'windup' | 'torch' | 'fuel' | 'sort'

export const LEVEL_3_ACTIVITIES: { id: ActivityId; title: string; about: string; href?: string }[] = [
  { id: 'ramp', title: 'Ramp Challenge', about: 'Pick where the ball starts. Will it reach the flag?', href: '#/ramp' },
  { id: 'launcher', title: 'Elastic Launcher', about: 'Squash a spring to launch a toy car.' },
  { id: 'windup', title: 'Wind-up Toy', about: 'Wind it, guess, then let it go.' },
  { id: 'torch', title: 'Battery and Torch', about: 'Put the battery in and switch on.' },
  { id: 'fuel', title: 'Fuel for the Detective', about: "Choose food for a detective's run." },
  { id: 'sort', title: 'Waiting or Happening?', about: 'Sort cards: stored or in action.' },
]

export const STATUS_LABEL: Record<RampStatus, string> = {
  'not-tried': 'Not tried yet',
  practising: 'Practising with clues',
  alone: 'Can do alone',
}

export const LIBRARY = {
  title: 'Energy Detectives',
  heading: 'Activity library',
  levelsLabel: 'Levels',
  activitiesLabel: 'Activities',
  levelsNote: 'More levels are coming soon.',
  soon: 'soon',
  level: (level: Level) => (level.place ? `Level ${level.number} · ${level.place}` : `Level ${level.number}`),
  comingSoon: 'Coming soon',
  tryNext: 'Try this next',
  grownUps: {
    button: ['Grown-ups', 'press and hold'],
    buttonLabel: 'Grown-ups: press and hold to open teacher and support settings',
    title: 'Grown-ups',
    close: 'Close',
    support: 'Support',
    full: 'Full',
    reduced: 'Reduced',
    fullAbout: 'Tiles show a short explanation, and a clue is always there.',
    reducedAbout: 'Tiles show names only, and a clue appears after a wrong answer.',
    readAloud: 'Read aloud',
    everyLine: 'Every line',
    whenAsked: 'When asked',
    readAloudAbout: 'The speaker button always reads the line, and stops it while it is being read.',
    motion: 'Movement',
    motionOn: 'On',
    motionCalm: 'Calm',
    motionAbout: 'Calm stops the jiggling and pulsing in the lens. The ball still rolls.',
    voice: 'Voice',
    // Spoken, never shown: what a voice says when it is picked, so it can be heard before choosing.
    voiceSample: 'Hello, detective. I am your guide.',
    newStudent: 'New student',
    reset: 'Clear tries and notebook',
    resetAbout: 'Clears every activity for the next student on this device. The settings above stay as they are.',
    resetConfirm: 'Clear the tries and the notebook? This cannot be undone.',
    resetYes: 'Clear them',
    resetNo: 'Keep them',
    resetDone: 'Cleared. Ready for a new student.',
    teacherDemo: 'Teacher demo',
    demo: 'Start teacher demo',
    demoAbout: 'For showing the Ramp Challenge to a class. It starts on hold and saves nothing.',
  },
} as const
