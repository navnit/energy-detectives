import type { ActivityKey, ActivityStatus } from '../lib/storage'

/** Every piece of text in the activity library. */

export interface Level {
  number: number
  title: string
  place?: string
  about?: string
}

export const LEVELS: Level[] = [
  { number: 1, title: 'Find the Evidence', place: 'Playground', about: 'Discover what energy can do.' },
  { number: 2, title: 'Scan the Town', place: 'Home', about: 'Discover the different forms of energy.' },
  {
    number: 3,
    title: 'Unlock Hidden Energy',
    place: 'Science laboratory',
    about: 'Discover energy that is stored even when nothing is moving.',
  },
  { number: 4, title: 'Follow the Energy', place: 'Experiment room', about: 'Find where the energy goes.' },
  { number: 5, title: 'Energy Shapeshifter', place: 'Invention workshop', about: 'Make energy change into the form you need.' },
  { number: 6, title: 'Connect the Energy Chain', place: 'Music room', about: 'Build energy stories that make things work.' },
  { number: 7, title: 'The Missing Energy Mystery', place: 'Detective lab', about: 'Find out where energy goes when things stop.' },
  { number: 8, title: 'Power the Town', place: 'Spark Town', about: 'Choose energy sources and devices to make the town work.' },
]

export type ActivityId = 'evidence' | 'kitchen' | 'scan' | 'follow' | 'shift' | 'chain' | 'car' | 'tokens' | 'town' | 'festival' | 'ramp' | 'launcher' | 'windup' | 'torch' | 'fuel' | 'sort'

export interface Activity {
  id: ActivityId
  level: number
  title: string
  about: string
  /** Set once the activity is built: where it opens, and where its progress is saved. */
  href?: string
  saved?: ActivityKey
}

/** Every activity, built or not, in the order a child is recommended to try them. */
export const ACTIVITIES: Activity[] = [
  { id: 'evidence', level: 1, title: 'Evidence Hunt', about: 'Tap, watch and work out what energy can do.', href: '#/evidence', saved: 'evidence' },
  { id: 'kitchen', level: 1, title: 'Kitchen Clues', about: 'Spot the same five clues at home.', href: '#/kitchen', saved: 'kitchen' },
  { id: 'scan', level: 2, title: 'Scan the Town', about: 'Scan things with the lens and learn the names of energy.', href: '#/scan', saved: 'scan' },
  { id: 'sort', level: 3, title: 'Waiting or Happening?', about: 'Let still things go, then sort the cards.', href: '#/sort', saved: 'sort' },
  { id: 'ramp', level: 3, title: 'Ramp Challenge', about: 'Pick where the ball starts. Will it reach the flag?', href: '#/ramp', saved: 'ramp' },
  { id: 'launcher', level: 3, title: 'Elastic Launcher', about: 'Squash a spring to launch a toy car.', href: '#/launcher', saved: 'launcher' },
  { id: 'windup', level: 3, title: 'Wind-up Toy', about: 'Wind it, guess, then let it go.', href: '#/windup', saved: 'windup' },
  { id: 'torch', level: 3, title: 'Battery and Torch', about: 'Put the battery in and switch on.', href: '#/torch', saved: 'torch' },
  { id: 'fuel', level: 3, title: 'Fuel for the Detective', about: "Choose food for a detective's run.", href: '#/fuel', saved: 'fuel' },
  { id: 'follow', level: 4, title: 'Where Did It Go?', about: 'Watch, then draw the arrow: where did the energy go?', href: '#/follow', saved: 'follow' },
  { id: 'shift', level: 5, title: 'Shapeshifter Workshop', about: 'Pick the machine that changes energy into what you need.', href: '#/shift', saved: 'shift' },
  { id: 'chain', level: 6, title: 'Chain Builder', about: 'Put energy tiles in order, fix a chain, and build a branch.', href: '#/chain', saved: 'chain' },
  { id: 'car', level: 7, title: 'The Stopped Car', about: 'A toy car stops. Where did its energy go?', href: '#/car', saved: 'car' },
  { id: 'tokens', level: 7, title: 'Ten Tokens', about: 'A swing, a bell, a ball and two fans: where do the tokens go?', href: '#/tokens', saved: 'tokens' },
  { id: 'town', level: 8, title: 'Spark Town', about: 'Seven jobs around town: pick a source and a device, then try it.', href: '#/town', saved: 'town' },
  { id: 'festival', level: 8, title: 'The Town Festival', about: 'The last challenge: get the lights, music and ride ready.', href: '#/festival', saved: 'festival' },
]

export const STATUS_LABEL: Record<ActivityStatus, string> = {
  'not-tried': 'Not tried yet',
  practising: 'Practising',
  alone: 'Can do alone',
}

/** Who and what made the game. The fonts' licence asks for them to be credited. */
export const CREDITS = {
  title: 'Credits',
  link: 'Credits',
  back: 'Back to the activity library',
  madeBy: 'Energy Detectives was made by Navnit.',
  sections: [
    {
      heading: 'Fonts',
      lines: [
        'Baloo 2, by the Baloo 2 Project Authors (EkType). SIL Open Font License 1.1.',
        'Atkinson Hyperlegible, by the Braille Institute of America. SIL Open Font License 1.1.',
      ],
    },
    {
      heading: 'Voices',
      lines: [
        'Hazel, Bramble and Meera are made-up voices, not recordings of real people.',
        'They were made with Qwen3-TTS by the Qwen team at Alibaba, run with mlx-audio, and every line was checked with Whisper by OpenAI.',
      ],
    },
    {
      heading: 'Pictures and sounds',
      lines: ['Every picture was drawn for this game. The sounds are made in your browser as you play.'],
    },
    {
      heading: 'Built with',
      lines: ['React, Vite and TypeScript.'],
    },
  ],
} as const

/** The lesson links page: one link to every step of every activity, for grown-ups planning a lesson. */
export const LESSONS = {
  title: 'Lesson links',
  about: 'Each link opens one step. Look closer shows the last trial, so run one first. Progress saves for this device.',
  back: 'Back to the activity library',
  level: (n: number) => `Level ${n}`,
} as const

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
    sounds: 'Sound effects',
    soundsOn: 'On',
    soundsOff: 'Off',
    soundsAbout: 'Short, soft sounds when something rings, plays music, rolls or whirrs. The guide\'s voice is set separately.',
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
    lessons: 'Lesson links',
    lessonsOpen: 'Open lesson links',
    lessonsAbout: 'Open one step of any activity straight away, for a lesson on that part.',
  },
} as const
