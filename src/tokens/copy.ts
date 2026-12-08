import { CASE_ORDER, QUESTIONS } from './model'
import type { AnswerId, CaseId, QuestionId, Step } from './model'
import type { TokensState } from './state'

/** Every piece of text in Ten Tokens. Components never hold their own wording. */

export const STEP_LABEL: Record<Step, string> = { slow: '1 Slowing down', fan: '2 The fan', fans: '3 Two fans', explain: '4 Explain' }

const CASE_ASK: Record<CaseId, string> = {
  swing: 'A swing is moving. Where will its ten tokens go as it slows down? Pick every box you think, then watch.',
  bell: 'A bell has just been rung. Where will its tokens go as it goes quiet? Pick every box you think, then watch.',
  ball: 'A ball is bouncing. Where will its tokens go as it stops? Pick every box you think, then watch.',
}

/** What happened, from what the child could notice. Never which box got most: that is only the model. */
const CASE_RESULT: Record<CaseId, string> = {
  swing: 'Its tokens went into warming the air and the ropes, and into the creak you heard. Still ten tokens.',
  bell: 'Its tokens went into the ringing you heard, and into warming the bell and the air. Still ten tokens.',
  ball: 'Its tokens went into warming the ball and the floor as it squashed, and into the thuds you heard. Still ten tokens.',
}

const QUESTION: Record<QuestionId, string> = {
  air: 'How many tokens went into moving air?',
  want: 'Which part do we want from a fan?',
  all: 'How many tokens are there altogether now?',
  more: 'Which fan sent more tokens to moving air?',
  cool: 'Which fan is better for cooling you down?',
  bell: 'The bell is quiet now. Where did its energy go?',
  total: 'A fan gets ten tokens. How many tokens come out altogether?',
  after: 'What happens to the moving air from a fan in the end?',
}

const RIGHT_LINE: Record<QuestionId, string> = {
  air: 'Yes, seven went into moving air.',
  want: 'Yes, moving air. The warming and the sound happen too, and go into the room.',
  all: 'Yes, still ten. Every token went somewhere.',
  more: 'Yes, fan A: seven tokens to moving air. Fan B sent only four.',
  cool: 'Yes, fan A. More of its ten tokens go into moving air, so it does its job better. Both fans still give out all ten.',
  bell: "Yes. Energy cannot be made or destroyed. The bell's energy went into sound and warming.",
  total: 'Yes, ten. What goes in all comes out somewhere, even the part that does not do the job we want.',
  after: 'Yes. The moving air slows down, and its energy warms the room a tiny bit. It is still there, just spread out.',
}

const HINT: Partial<Record<QuestionId, Partial<Record<AnswerId, string>>>> = {
  air: { n2: 'Two went into warming. Look at the Moving air box.', n10: 'Ten went in. Count only the Moving air box.' },
  want: { thermal: 'A fan does warm a little, but is that what we want it for?', sound: 'A fan hums, but is that what we want it for?' },
  all: { n7: 'Count every box, not only Moving air.', n3: 'Count every box: Moving air, Warming and Sound.' },
  more: { b: 'Count the Moving air tokens under each fan.', same: 'Look again: seven under one fan, four under the other.' },
  cool: { b: 'Fan B sends more into warming. Which one moves more air?' },
  bell: { destroyed: 'Count the tokens again. Were there still ten?', shaking: 'It is quiet and still now. Where did the tokens go?' },
  total: { n7: 'Some went into moving air. What about the warming and the sound?', n3: 'Add them all: moving air, warming and sound.' },
  after: {
    vanishes: 'Energy never vanishes. Where does moving energy go when something slows down?',
    forever: "Moving air slows down, like the swing did. Where did the swing's tokens go?",
  },
}

const HINT_MORE: Record<QuestionId, string> = {
  air: 'Count the tokens in the Moving air box.',
  want: 'What does a fan do for you on a hot day?',
  all: 'Add them up: seven, two and one.',
  more: 'Fan A has seven in Moving air. Fan B has four.',
  cool: 'Cooling you down needs moving air.',
  bell: 'You heard it ring. What else happens when things shake and rub?',
  total: 'Ten go in, so ten come out, in moving air, warming and sound.',
  after: 'Things that slow down warm what is around them.',
}

const NEARLY: Record<Exclude<Step, 'explain'>, string> = {
  slow: 'Nearly there. Watch all three cases in step 1 to close the case.',
  fan: 'Nearly there. Try the fan in step 2 to close the case.',
  fans: 'Nearly there. Compare the two fans in step 3 to close the case.',
}

export const COPY = {
  title: 'Ten Tokens',
  welcomeBack: 'Welcome back, detective. Ten tokens are waiting.',
  welcomeBackDone: 'Welcome back, detective. You closed this case before.',
  model: 'A model, not a measurement.',
  box: { start: 'Moving', electrical: 'Electrical', kinetic: 'Moving air', thermal: 'Warming', sound: 'Sound' },
  slow: {
    ask: (c: CaseId) => CASE_ASK[c],
    afterGuess: 'Now watch.',
    result: (c: CaseId) => CASE_RESULT[c],
    allWatched: 'Three cases, and every time all ten tokens were still there. Now try the fan in step 2.',
    guessQuestion: 'Where will its tokens go? Pick every box you think.',
    guess: { thermal: 'Warming', sound: 'Sound', light: 'Light' },
    guessLabel: 'Your guess',
    count: (n: number) => `Case ${n} of 3`,
    watch: 'Watch',
    next: 'Next',
    scene: {
      swing: 'A swing on two ropes, moving to and fro',
      bell: 'A bell on a bracket, just rung',
      ball: 'A ball bouncing on a floor',
    } as Record<CaseId, string>,
    stopped: {
      swing: 'The swing has stopped, hanging still',
      bell: 'The bell is still and quiet',
      ball: 'The ball has stopped bouncing and rests on the floor',
    } as Record<CaseId, string>,
  },
  fan: {
    ask: 'A fan gets ten tokens of electrical energy. Switch it on for a moment and watch where they go.',
    afterRun: 'The fan has stopped. Count the tokens, then answer.',
    questionsLabel: 'Questions about the fan',
    switchOn: 'Switch on',
    next: 'Two fans',
    scene: 'A desk fan, plugged in',
    running: 'The fan is spinning',
  },
  fans: {
    ask: 'Two fans each get ten tokens. Switch both on and watch.',
    afterRun: 'Both fans have stopped. Compare where their tokens went.',
    name: { a: 'Fan A', b: 'Fan B' },
    questionsLabel: 'Questions about the two fans',
    switchOn: 'Switch both on',
    next: 'Explain',
    scene: 'Two desk fans side by side, fan A and fan B, each with its own tokens',
  },
  explain: {
    question: (q: QuestionId) => QUESTION[q],
    right: (q: QuestionId) => RIGHT_LINE[q],
    hint: (q: QuestionId, a: AnswerId) => HINT[q]?.[a] ?? HINT_MORE[q],
    hintMore: (q: QuestionId) => HINT_MORE[q],
    answer: {
      n2: '2',
      n3: '3',
      n7: '7',
      n10: '10',
      kinetic: 'Moving air',
      thermal: 'Warming',
      sound: 'Sound',
      a: 'Fan A',
      b: 'Fan B',
      same: 'The same',
      soundWarming: 'Into sound and warming',
      destroyed: 'It was destroyed',
      shaking: 'It is still shaking inside',
      warmsRoom: 'It slows down and warms the room a tiny bit',
      vanishes: 'It vanishes',
      forever: 'It keeps moving for ever',
    } as Record<AnswerId, string>,
    count: (n: number) => `Question ${n} of 3`,
    answersLabel: 'Answers',
    notThis: 'Not this one',
    next: 'Next',
    nearly: (s: Exclude<Step, 'explain'>) => NEARLY[s],
    goTo: { slow: 'Slowing down', fan: 'The fan', fans: 'Two fans' } as Record<Exclude<Step, 'explain'>, string>,
    doneLine: 'Case closed. Energy is never made or destroyed. When things slow down or do a job, all of their energy goes somewhere.',
    doneTitle: 'Case closed',
    doneFound: 'All ten tokens were always somewhere: in what we wanted, like moving air, and in warming and sound around it.',
    backToLibrary: 'Back to the library',
  },
  notebook: {
    cases: 'Cases watched',
    notYet: 'not watched yet',
    watched: 'watched',
    caseName: { swing: 'Swing', bell: 'Bell', ball: 'Bouncing ball' } as Record<CaseId, string>,
    finding: 'Energy is never made or destroyed. A slowing swing, a quiet bell and a fan all send every token somewhere.',
  },
} as const

/** The first step still to finish before the case can close, or null. */
export function unfinished(state: TokensState): Exclude<Step, 'explain'> | null {
  if (!CASE_ORDER.every((c) => state.watched.includes(c))) return 'slow'
  if (!QUESTIONS.fan.every((q) => state.answered.includes(q))) return 'fan'
  if (!QUESTIONS.fans.every((q) => state.answered.includes(q))) return 'fans'
  return null
}

export function tokensLine(state: TokensState): string {
  if (state.message !== null) return state.message
  if (state.memory.returning) return state.completed ? COPY.welcomeBackDone : COPY.welcomeBack
  switch (state.step) {
    case 'slow': {
      const c = CASE_ORDER[state.caseAt]
      if (CASE_ORDER.every((x) => state.watched.includes(x))) return COPY.slow.allWatched
      if (state.watched.includes(c)) return COPY.slow.result(c)
      return state.guesses[c]?.length ? COPY.slow.afterGuess : COPY.slow.ask(c)
    }
    case 'fan':
      if (state.answered.includes('all')) return COPY.explain.right('all')
      return state.fanRan ? COPY.fan.afterRun : COPY.fan.ask
    case 'fans':
      if (state.answered.includes('cool')) return COPY.explain.right('cool')
      return state.fansRan ? COPY.fans.afterRun : COPY.fans.ask
    case 'explain': {
      const allAnswered = QUESTIONS.explain.every((q) => state.answered.includes(q))
      if (allAnswered && state.completed) return COPY.explain.doneLine
      const left = unfinished(state)
      if (allAnswered && left) return COPY.explain.nearly(left)
      return COPY.explain.question(QUESTIONS.explain[state.explainAt])
    }
  }
}

export function allTokensLines(): string[] {
  const questions = Object.keys(QUESTION) as QuestionId[]
  return [
    ...new Set<string>([
      COPY.welcomeBack,
      COPY.welcomeBackDone,
      ...Object.values(CASE_ASK),
      ...Object.values(CASE_RESULT),
      COPY.slow.afterGuess,
      COPY.slow.allWatched,
      COPY.fan.ask,
      COPY.fan.afterRun,
      COPY.fans.ask,
      COPY.fans.afterRun,
      ...questions.flatMap((q) => [QUESTION[q], RIGHT_LINE[q], HINT_MORE[q], ...Object.values(HINT[q] ?? {})]),
      ...Object.values(NEARLY),
      COPY.explain.doneLine,
    ]),
  ]
}
