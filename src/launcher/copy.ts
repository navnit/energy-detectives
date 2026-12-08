import { QUESTION_ORDER, SQUASH_ORDER } from './model'
import type { AnswerId, QuestionId, Result, Squash } from './model'
import { lensSquash } from './state'
import type { LauncherState, Moment, Step } from './state'

/** Every piece of text in the Elastic Launcher. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { launch: '1 Launch', lens: '2 Look closer', explain: '3 Explain' }
export const SQUASH_LABEL: Record<Squash, string> = { little: 'A little', more: 'More', lot: 'A lot' }
export const MOMENT_LABEL: Record<Moment, string> = { squashed: 'Squashed', moving: 'Moving', stopped: 'Stopped' }

const RESULT_LINE: Record<Result, string> = {
  short: 'Too short. The car stopped before the mat. Try more squash.',
  in: 'On the mat. That squash was just right.',
  far: 'Too far. The car went past the mat. Try less squash.',
}
export const RESULT_LABEL: Record<Result, string> = { short: 'too short', in: 'on the mat', far: 'too far' }

/** The lens describes what it shows and never names a form: naming is the child's job in Explain. */
const LENS: Record<Moment, string> = {
  squashed: 'Squashed, the spring is storing energy. Count the blocks.',
  moving: 'Let go, the spring pushes the car. The same blocks are moving now.',
  stopped: 'The rough floor rubs on the car. The blocks went into warming, and a little sound.',
}

export const QUESTION: Record<QuestionId, string> = {
  store: 'When the spring was squashed, which energy was it storing?',
  stopped: 'The car stopped. Where did its moving energy go?',
  why: 'Why did A lot send the car furthest?',
}

/** The answers offered for each question, in the order shown. The first listed is not always right. */
export const ANSWERS: Record<QuestionId, AnswerId[]> = {
  store: ['gravitational', 'elastic', 'chemical'],
  stopped: ['usedUp', 'warming', 'backIn'],
  why: ['lighter', 'more', 'smoother'],
}

export const ANSWER_LABEL: Record<Exclude<AnswerId, 'gravitational' | 'elastic' | 'chemical'>, string> = {
  warming: 'Into warming the floor and the car, and a little sound',
  usedUp: 'It was used up',
  backIn: 'Back into the spring',
  more: 'More squash stored more energy',
  lighter: 'The car was lighter',
  smoother: 'The floor was smoother',
}

const RIGHT_LINE: Record<QuestionId, string> = {
  store: 'Yes. A squashed or stretched thing stores elastic potential energy.',
  stopped: 'Yes. The rough floor rubbed on the car. The energy went into warming and a little sound.',
  why: 'Yes. More squash stores more energy, so the car rolls further.',
}

/** A first wrong answer gets a hint about that answer; a second gets a fuller one. */
const HINT: Record<AnswerId, string> = {
  gravitational: 'Look again. That energy is stored because of height. Which tile is for a squash or a stretch?',
  chemical: 'Look again. That energy is stored in food, fuel and batteries. Which tile is for a squash or a stretch?',
  elastic: '',
  usedUp: 'Energy is never used up. It goes somewhere. What did the lens show when the car stopped?',
  backIn: 'The spring stayed where it was. What did the lens show on the floor when the car stopped?',
  warming: '',
  lighter: 'It was the same car every time. What was different?',
  smoother: 'It was the same floor every time. What was different?',
  more: '',
}
const HINT_MORE: Record<QuestionId, string> = {
  store: 'Not that one either. Find the tile that says stored when stretched or squashed.',
  stopped: 'Not that one either. Look closer again at Stopped: the blocks turned into warming.',
  why: 'Not that one either. Count the blocks for each squash in Look closer.',
}

export const COPY = {
  title: 'Elastic Launcher',
  launch: {
    intro: 'How much should you squash the spring so the car stops on the mat? Pick one, then let it go.',
    welcomeBack: 'Welcome back, detective. Pick a squash and let it go.',
    result: (result: Result) => RESULT_LINE[result],
    allTried: 'You tried all three. Look closer to see why they went different distances.',
    chooseLabel: 'How much squash?',
    letGo: 'Let it go',
    lookCloser: 'Look closer',
    tries: 'Tries',
    notYet: 'not tried yet',
    box: 'Mat',
    roughFloor: 'Rough floor',
    spring: 'Spring',
    sceneLabel: (squash: Squash | null) =>
      `A spring against a wall${squash ? `, squashed ${SQUASH_LABEL[squash].toLowerCase()}` : ''}, a toy car against it, a rough floor and a mat on the floor`,
    rolling: 'The car is rolling',
  },
  lens: {
    line: (moment: Moment) => LENS[moment],
    noLaunch: 'Launch the car first. Then look closer.',
    stopsLabel: 'Moments',
    stored: 'Stored energy, waiting',
    moving: 'Moving',
    warming: 'Warming',
    sound: 'and a little sound',
    sceneLabel: (moment: Moment, blocks: number) =>
      `Seen through the lens: ${MOMENT_LABEL[moment].toLowerCase()}, with ${blocks} ${blocks === 1 ? 'block' : 'blocks'} of energy`,
    explain: 'Explain',
    goLaunch: 'Launch',
  },
  explain: {
    nearly: 'Nearly there. Try all three squashes in step 1 to close the case.',
    goTry: 'Launch',
    question: (q: QuestionId) => QUESTION[q],
    right: (q: QuestionId) => RIGHT_LINE[q],
    hint: (a: AnswerId) => HINT[a],
    hintMore: (q: QuestionId) => HINT_MORE[q],
    count: (n: number) => `Question ${n} of ${QUESTION_ORDER.length}`,
    answersLabel: 'Answers',
    notThis: 'Not this one',
    next: 'Next question',
    doneLine: 'Case closed. A squashed spring stores energy. More squash, more energy, and the car rolls further.',
    welcomeBackDone: 'Welcome back, detective. You closed this case before.',
    doneTitle: 'Case closed',
    doneFound: 'A squashed spring stores energy. More squash, more energy, and the car rolls further.',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    tries: 'Launches',
    finding: 'A squashed spring stores elastic potential energy. More squash stores more energy, so the car rolls further.',
  },
} as const

/** What the guide says now: feedback if there is some, otherwise the step's usual line. */
export function launcherLine(state: LauncherState): string {
  if (state.message !== null) return state.message
  switch (state.step) {
    case 'launch':
      if (state.memory.returning && state.completed) return COPY.explain.welcomeBackDone
      if (state.tried.length === SQUASH_ORDER.length) return COPY.launch.allTried
      return state.memory.returning ? COPY.launch.welcomeBack : COPY.launch.intro
    case 'lens':
      return lensSquash(state) === null ? COPY.lens.noLaunch : COPY.lens.line(state.moment)
    case 'explain':
      if (state.answered.length === QUESTION_ORDER.length && !state.completed) return COPY.explain.nearly
      if (state.answered.length === QUESTION_ORDER.length) return state.memory.returning ? COPY.explain.welcomeBackDone : COPY.explain.doneLine
      return COPY.explain.question(QUESTION_ORDER[state.question])
  }
}

/** Every line the guide can say in this activity. Each one has a recorded clip per voice. */
export function allLauncherLines(): string[] {
  return [
    ...new Set<string>(
      [
        COPY.launch.intro,
        COPY.launch.welcomeBack,
        COPY.launch.allTried,
        ...Object.values(RESULT_LINE),
        COPY.lens.noLaunch,
        ...Object.values(LENS),
        ...Object.values(QUESTION),
        ...Object.values(RIGHT_LINE),
        ...Object.values(HINT),
        ...Object.values(HINT_MORE),
        COPY.explain.nearly,
        COPY.explain.doneLine,
        COPY.explain.welcomeBackDone,
      ].filter((line) => line !== ''),
    ),
  ]
}
