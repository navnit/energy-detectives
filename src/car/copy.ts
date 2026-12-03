import type { AnswerId, Clue, Guess, QuestionId, Step } from './model'
import { CLUE_ORDER, QUESTIONS } from './model'
import type { CarState } from './state'

/** Every piece of text in The Stopped Car. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { roll: '1 Roll it', tokens: '2 Tokens', floors: '3 Two floors', explain: '4 Explain' }

const CLUE_LINE: Record<Clue, string> = {
  wheels: "The wheels are a tiny bit warmer than before. Too little to feel with your hand, but a detective's thermometer shows it.",
  floor: 'The floor where the car rolled is a tiny bit warmer too. The wheels rubbed on it as they turned.',
  sound: 'Listen. The wheels made a quiet rumble as they rolled. That is sound.',
}

const QUESTION: Record<QuestionId, string> = {
  moving: 'How many tokens are still in Moving?',
  total: 'How many tokens are there altogether?',
  stopped: 'Which car stopped sooner?',
  why: 'Why did the car on the carpet stop sooner?',
  less: 'When the car slowed down, which energy did it have less of?',
  most: 'Where did that energy go? Your clues will tell you.',
  claim: "The case file says the car's energy vanished. Is that right?",
}

const RIGHT_LINE: Record<QuestionId, string> = {
  moving: 'Yes, none. The car is not moving now, so there are no tokens in Moving.',
  total: 'Yes, still ten. Eight went into warming and two into sound. Every token is still here.',
  stopped: 'Yes. The car on the carpet stopped much sooner. Why?',
  why: 'Yes. The rough carpet rubs more on the wheels, so the moving energy goes into warming sooner. Both cars still have all ten tokens.',
  less: 'Yes. As it slowed, it had less kinetic energy, and none once it stopped.',
  most: 'Yes. Your clues showed it: warmer wheels, a warmer floor and a quiet rumble.',
  claim: 'Yes. Energy cannot be made or destroyed. When the car stopped, its energy moved into warming and sound around it.',
}

/** A first wrong answer gets a hint about that answer. */
const HINT: Partial<Record<QuestionId, Partial<Record<AnswerId, string>>>> = {
  moving: { n2: 'Those two are in Sound. Look at the Moving box.', n10: 'That was at the start. Look at the Moving box now.' },
  total: { n0: 'Count every box: Moving, Warming and Sound.', n8: 'Count the Sound box too.' },
  stopped: {
    onSmooth: 'Look again at where each car stopped. Which one went less far?',
    bothSame: 'Look again. Did they stop in the same place?',
  },
  why: { weaker: 'Both cars got the same push. They started with the same ten tokens.', heavier: 'They are the same kind of car. What is different under the wheels?' },
  less: {
    thermal: 'Warming went up, not down. Which energy does a moving thing have?',
    sound: 'Sound came out. Which energy did the moving car have?',
    chemical: 'Chemical energy is stored in food, fuel and batteries. Which energy does a moving thing have?',
  },
  most: {
    light: 'Did the car give out light? Look at your clues.',
    electrical: 'There is no wire here. Look at your clues.',
  },
  claim: {
    vanished: 'Count the tokens again. Were there still ten?',
    still: 'The car has stopped, so its moving energy is not in it now. Where did the tokens go?',
  },
}

/** A second wrong answer on the same question gets a stronger hint. */
const HINT_MORE: Record<QuestionId, string> = {
  moving: 'Count the tokens in the Moving box. Is the car still moving?',
  total: 'Add them up: Warming has eight and Sound has two.',
  stopped: 'The car that stopped sooner is the one that went less far.',
  why: 'Look at the two floors. Which one is rough?',
  less: 'It is the energy of moving things.',
  most: 'Your clues were warmer wheels, a warmer floor and a quiet rumble.',
  claim: 'All ten tokens were still there, just in other boxes.',
}

export const COPY = {
  title: 'The Stopped Car',
  welcomeBack: 'Welcome back, detective. The case of the stopped car is still open.',
  welcomeBackDone: 'Welcome back, detective. You closed this case before.',
  roll: {
    ask: "A note in the case file says the car's energy vanished when it stopped. Push the car and watch.",
    afterRoll: 'The car slowed down and stopped. Look for clues: check the wheels, check the floor, and listen.',
    clue: (c: Clue) => CLUE_LINE[c],
    allClues: 'Three clues: warmer wheels, a warmer floor and a quiet sound. Now count the tokens in step 2.',
    caseFile: 'Case file',
    claim: "The car's energy vanished when it stopped.",
    cluesTitle: 'Clues',
    clueName: { wheels: 'Wheels', floor: 'Floor', sound: 'Sound' } as Record<Clue, string>,
    clueFound: { wheels: 'a tiny bit warmer', floor: 'a tiny bit warmer', sound: 'a quiet rumble' } as Record<Clue, string>,
    notYet: 'not checked yet',
    cluesLabel: 'Clues to check',
    check: { wheels: 'Check wheels', floor: 'Check floor', sound: 'Listen' } as Record<Clue, string>,
    push: 'Push',
    next: 'Tokens',
    scene: 'A detective next to a toy car on a smooth floor',
    rolling: 'The toy car is rolling along the floor and slowing down',
    stopped: 'The toy car has stopped further along the floor',
  },
  tokens: {
    ask: "Ten tokens stand for the car's moving energy. Push the car and watch where they go.",
    afterRoll: 'The car has stopped. Count the tokens in each box, then answer.',
    box: { kinetic: 'Moving', thermal: 'Warming', sound: 'Sound' },
    model: 'A model, not a measurement.',
    questionsLabel: 'Questions about the tokens',
    push: 'Push',
    next: 'Two floors',
    scene: (moving: number, warming: number, sound: number) => `A toy car on a floor. Tokens: ${moving} in Moving, ${warming} in Warming, ${sound} in Sound.`,
  },
  floors: {
    ask: 'Same car, same push, two floors. Which car will stop sooner?',
    guessQuestion: 'Which car will stop sooner?',
    guess: { smooth: 'Smooth floor', carpet: 'Carpet', same: 'Both the same' } as Record<Guess, string>,
    afterGuess: 'Now push both cars and watch.',
    bothStopped: 'Both cars have stopped. What did you notice?',
    smoothFloor: 'Smooth floor',
    carpet: 'Carpet',
    questionsLabel: 'Questions about the two floors',
    push: 'Push both',
    next: 'Explain',
    scene: 'Two toy cars side by side, one on a smooth floor and one on a carpet',
    after: 'The car on the smooth floor rolled much further than the car on the carpet',
  },
  explain: {
    question: (q: QuestionId) => QUESTION[q],
    right: (q: QuestionId) => RIGHT_LINE[q],
    hint: (q: QuestionId, a: AnswerId) => HINT[q]?.[a] ?? HINT_MORE[q],
    hintMore: (q: QuestionId) => HINT_MORE[q],
    answer: {
      n0: '0',
      n2: '2',
      n8: '8',
      n10: '10',
      warmSound: 'Into warming and sound',
      light: 'Into light',
      electrical: 'Into electricity',
      onSmooth: 'Smooth floor',
      onCarpet: 'Carpet',
      bothSame: 'Both the same',
      rubs: 'The carpet rubs more',
      weaker: 'It had less energy',
      heavier: 'It was heavier',
      vanished: 'Yes. It vanished when the car stopped.',
      spread: 'No. It went into warming and sound.',
      still: 'No. It is still moving inside the car.',
    } as Partial<Record<AnswerId, string>>,
    count: (n: number) => `Question ${n} of 3`,
    answersLabel: 'Answers',
    notThis: 'Not this one',
    next: 'Next',
    nearly: 'Nearly there. Count the tokens in step 2 to close the case.',
    goTokens: 'Count tokens',
    doneLine: 'Case closed. When something stops, its energy has not vanished. It has moved into warming and sound around it.',
    doneTitle: 'Case closed',
    doneFound: 'The car stopped because its moving energy went into warming and sound. Every bit of it is still somewhere.',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    clues: 'Clues found',
    finding: 'Energy is never made or destroyed. When the car stopped, its moving energy went into warming and sound.',
  },
} as const

export function carLine(state: CarState): string {
  if (state.message !== null) return state.message
  const closed = state.completed && QUESTIONS.explain.every((q) => state.answered.includes(q))
  if (state.memory.returning) return state.completed ? COPY.welcomeBackDone : COPY.welcomeBack
  switch (state.step) {
    case 'roll':
      if (CLUE_ORDER.every((c) => state.found.includes(c))) return COPY.roll.allClues
      return state.rolled ? COPY.roll.afterRoll : COPY.roll.ask
    case 'tokens':
      if (state.answered.includes('total')) return COPY.explain.right('total')
      return state.tokenRolled ? COPY.tokens.afterRoll : COPY.tokens.ask
    case 'floors':
      if (state.answered.includes('why')) return COPY.explain.right('why')
      if (state.answered.includes('stopped')) return COPY.explain.right('stopped')
      if (state.compared) return COPY.floors.bothStopped
      return state.guess ? COPY.floors.afterGuess : COPY.floors.ask
    case 'explain': {
      if (closed) return COPY.explain.doneLine
      const q = QUESTIONS.explain[state.explainAt]
      if (q === 'claim' && state.answered.includes('claim') && !state.answered.includes('total')) return COPY.explain.nearly
      return COPY.explain.question(q)
    }
  }
}

export function allCarLines(): string[] {
  const questions = Object.keys(QUESTION) as QuestionId[]
  return [
    ...new Set<string>([
      COPY.welcomeBack,
      COPY.welcomeBackDone,
      COPY.roll.ask,
      COPY.roll.afterRoll,
      COPY.roll.allClues,
      ...Object.values(CLUE_LINE),
      COPY.tokens.ask,
      COPY.tokens.afterRoll,
      COPY.floors.ask,
      COPY.floors.afterGuess,
      COPY.floors.bothStopped,
      ...questions.flatMap((q) => [QUESTION[q], RIGHT_LINE[q], HINT_MORE[q], ...Object.values(HINT[q] ?? {})]),
      COPY.explain.nearly,
      COPY.explain.doneLine,
    ]),
  ]
}
