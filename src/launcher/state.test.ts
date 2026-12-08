import { COPY, launcherLine } from './copy'
import { QUESTION_ORDER, RIGHT_ANSWER } from './model'
import { initialLauncherState, launcherReducer, lensSquash } from './state'
import type { LauncherAction, LauncherState } from './state'

const run = (actions: LauncherAction[], from: LauncherState = initialLauncherState()) => actions.reduce(launcherReducer, from)
const launched = (squash: 'little' | 'more' | 'lot', from?: LauncherState) =>
  run([{ type: 'choose', squash }, { type: 'launch' }, { type: 'launchEnded' }], from)

describe('launch', () => {
  test('nothing launches until a squash is chosen', () => {
    expect(run([{ type: 'launch' }]).running).toBe(false)
  })

  test('a launch runs, ends, is remembered, and the guide says how it went', () => {
    let s = run([{ type: 'choose', squash: 'little' }, { type: 'launch' }])
    expect(s.running).toBe(true)
    expect(s.lastRun).toBe('little')
    s = run([{ type: 'launchEnded' }], s)
    expect(s.running).toBe(false)
    expect(s.tried).toEqual(['little'])
    expect(launcherLine(s)).toBe(COPY.launch.result('short'))
  })

  test('a squash cannot be changed while the car is rolling', () => {
    const s = run([{ type: 'choose', squash: 'little' }, { type: 'launch' }, { type: 'choose', squash: 'lot' }])
    expect(s.chosen).toBe('little')
  })

  test('the third new squash gets the line that points to Look closer', () => {
    const s = launched('lot', launched('more', launched('little')))
    expect(s.tried).toEqual(['little', 'more', 'lot'])
    expect(launcherLine(s)).toBe(COPY.launch.allTried)
  })

  test('trying the same squash again is not counted twice', () => {
    expect(launched('more', launched('more')).tried).toEqual(['more'])
  })
})

describe('look closer', () => {
  test('before any launch the lens asks for one', () => {
    expect(launcherLine(run([{ type: 'goStep', step: 'lens' }]))).toBe(COPY.lens.noLaunch)
  })

  test('the lens steps through the moments of the last launch', () => {
    const s = run([{ type: 'goStep', step: 'lens' }, { type: 'goMoment', moment: 'stopped' }], launched('lot'))
    expect(launcherLine(s)).toBe(COPY.lens.line('stopped'))
  })

  test('the lens words never name a form of energy', () => {
    // Naming is the child's job in Explain.
    for (const line of [COPY.lens.line('squashed'), COPY.lens.line('moving'), COPY.lens.line('stopped'), COPY.lens.stored, COPY.lens.moving, COPY.lens.warming]) {
      expect(line).not.toMatch(/elastic|potential|kinetic|thermal/i)
    }
  })
})

describe('explain', () => {
  // Every squash tried first: the case closes only once the experiment is done.
  const atExplain = () => run([{ type: 'goStep', step: 'explain' }], initialLauncherState({ tried: ['little', 'more', 'lot'] }))

  test('a right answer is kept, and Next moves to the next question', () => {
    let s = run([{ type: 'answer', answer: 'elastic' }], atExplain())
    expect(s.answered).toEqual(['store'])
    expect(launcherLine(s)).toBe(COPY.explain.right('store'))
    s = run([{ type: 'nextQuestion' }], s)
    expect(launcherLine(s)).toBe(COPY.explain.question('stopped'))
  })

  test('a wrong answer gets a hint about that answer; a second gets a fuller hint', () => {
    let s = run([{ type: 'nextQuestion' }, { type: 'answer', answer: 'elastic' }, { type: 'nextQuestion' }, { type: 'answer', answer: 'usedUp' }], atExplain())
    expect(s.wrong).toBe('usedUp')
    expect(launcherLine(s)).toBe(COPY.explain.hint('usedUp'))
    expect(COPY.explain.hint('usedUp')).toMatch(/never used up/)
    s = run([{ type: 'answer', answer: 'backIn' }], s)
    expect(launcherLine(s)).toBe(COPY.explain.hintMore('stopped'))
    expect(s.wrongChecks).toBe(2)
  })

  test('Next does nothing until the question is answered', () => {
    expect(run([{ type: 'nextQuestion' }], atExplain()).question).toBe(0)
  })

  test('all three right closes the case', () => {
    const s = run(
      [{ type: 'answer', answer: 'elastic' }, { type: 'nextQuestion' }, { type: 'answer', answer: 'warming' }, { type: 'nextQuestion' }, { type: 'answer', answer: 'more' }],
      atExplain(),
    )
    expect(s.completed).toBe(true)
    expect(launcherLine({ ...s, message: null })).toBe(COPY.explain.doneLine)
  })
})

test('saved tries are kept, and a returning child is welcomed back', () => {
  const s = initialLauncherState({ tried: ['more'] })
  expect(s.tried).toEqual(['more'])
  expect(launcherLine(s)).toBe(COPY.launch.welcomeBack)
})

test('reset clears everything', () => {
  expect(run([{ type: 'reset' }], launched('lot'))).toEqual(initialLauncherState())
})

test('a returning child who launched before sees their last saved launch in the lens', () => {
  const s = run([{ type: 'goStep', step: 'lens' }], initialLauncherState({ tried: ['lot', 'little'] }))
  expect(s.tried).toEqual(['lot', 'little'])
  expect(lensSquash(s)).toBe('little')
  expect(launcherLine(s)).toBe(COPY.lens.line('squashed'))
})

// Answering Explain from a lesson link is not the same as doing the experiment.
test('the case closes only once every squash has been tried, and Explain says so', () => {
  let s = initialLauncherState()
  s = launcherReducer(s, { type: 'goStep', step: 'explain' })
  for (const q of QUESTION_ORDER) {
    s = launcherReducer(s, { type: 'answer', answer: RIGHT_ANSWER[q] })
    s = launcherReducer(s, { type: 'nextQuestion' })
  }
  expect(s.completed).toBe(false)
  expect(launcherLine({ ...s, message: null })).toBe(COPY.explain.nearly)
  // Going back and launching all three squashes closes the case.
  for (const squash of ['little', 'more', 'lot'] as const) {
    s = run([{ type: 'goStep', step: 'launch' }, { type: 'choose', squash }, { type: 'launch' }, { type: 'launchEnded' }], s)
  }
  expect(s.completed).toBe(true)
  const tried = initialLauncherState({ tried: ['little', 'more', 'lot'] })
  let t = launcherReducer(tried, { type: 'goStep', step: 'explain' })
  for (const q of QUESTION_ORDER) {
    t = launcherReducer(t, { type: 'answer', answer: RIGHT_ANSWER[q] })
    t = launcherReducer(t, { type: 'nextQuestion' })
  }
  expect(t.completed).toBe(true)
})

// A child who closed this case before is told so when they come back, not greeted as if halfway.
test('coming back to a closed case says it was closed before', () => {
  expect(launcherLine(initialLauncherState({ tried: ['little', 'more', 'lot'], completed: true }))).toBe(COPY.explain.welcomeBackDone)
  expect(launcherLine(initialLauncherState({ tried: ['little'] }))).toBe(COPY.launch.welcomeBack)
})
