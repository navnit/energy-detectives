import { allShiftLines } from './copy'
import { COPY, shiftLine } from './copy'
import { ALL_ROUNDS, JOB, ROUNDS, SCENE_KIND, USE } from './model'
import type { JobId, SceneId, UseId } from './model'
import { initialShiftState, roundKey, shiftReducer } from './state'
import type { ShiftAction, ShiftState } from './state'

const run = (actions: ShiftAction[], from: ShiftState = initialShiftState()) => actions.reduce(shiftReducer, from)
const rightPick = (s: ShiftState): string => {
  const r = ROUNDS[s.step][s.index]
  return s.step === 'machine' ? JOB[r as JobId].answer : s.step === 'main' ? USE[r as UseId].answer : SCENE_KIND[r as SceneId]
}

test('a job asks for a machine; a wrong machine runs and says what it really makes', () => {
  let s = initialShiftState()
  expect(shiftLine(s)).toBe(COPY.jobAsk('light'))
  s = run([{ type: 'pick', value: 'heater' }], s)
  expect(s.picked).toBe('heater')
  expect(s.wrong).toEqual(['heater'])
  expect(shiftLine(s)).toBe(COPY.machineDoes('heater', 'light'))
  s = run([{ type: 'pick', value: 'lamp' }], s)
  expect(s.done).toEqual(['machine:light'])
  expect(shiftLine(s)).toBe(COPY.jobRight('light'))
})

test('making electricity from light: the lamp is said to do the opposite', () => {
  expect(COPY.machineDoes('lamp', 'charge')).toMatch(/opposite/)
})

test('an unwanted output is acknowledged as happening, not called wrong', () => {
  const s = run([{ type: 'goStep', step: 'main' }, { type: 'pick', value: 'sound' }])
  expect(shiftLine(s)).toBe(COPY.wantNot('sound', 'fan'))
  expect(COPY.wantNot('sound', 'fan')).toMatch(/happens too/)
  // A lamp does not make sound, so picking Sound for the lamp must never say "That happens too".
  const lamp = run([{ type: 'goStep', step: 'main' }, { type: 'pick', value: 'kinetic' }, { type: 'next' }, { type: 'pick', value: 'sound' }])
  expect(shiftLine(lamp)).not.toMatch(/happens too/)
})

test('Next only moves on once the round is right, then into the next step', () => {
  let s = run([{ type: 'next' }])
  expect(s.index).toBe(0)
  for (let i = 0; i < 5; i++) s = run([{ type: 'pick', value: rightPick(s) }, { type: 'next' }], s)
  expect(s.step).toBe('main')
  expect(shiftLine(s)).toBe(COPY.wantAsk('fan'))
})

test('transfer, change or both', () => {
  const s = run([{ type: 'goStep', step: 'which' }, { type: 'pick', value: 'both' }])
  expect(shiftLine(s)).toBe(COPY.sceneHint('spoon'))
  expect(run([{ type: 'pick', value: 'transfer' }], s).done).toContain('which:spoon')
})

test('every round right closes the case', () => {
  let s = initialShiftState()
  for (let i = 0; i < ALL_ROUNDS.length; i++) {
    s = run([{ type: 'pick', value: rightPick(s) }], s)
    if (i < ALL_ROUNDS.length - 1) s = run([{ type: 'next' }], s)
  }
  expect(s.completed).toBe(true)
  expect(shiftLine({ ...s, message: null })).toBe(COPY.doneLine)
})

test('a returning child opens on the first round still to do', () => {
  const s = initialShiftState({ done: ['machine:light', 'machine:move'] })
  expect(roundKey(s)).toBe('machine:sound')
  expect(shiftLine(s)).toBe(COPY.welcomeBack)
})

test('finishing step 3 first wraps Next to an open step instead of dead-ending', () => {
  let s = run([{ type: 'goStep', step: 'which' }])
  s = run([{ type: 'pick', value: 'transfer' }, { type: 'next' }, { type: 'pick', value: 'change' }, { type: 'next' }, { type: 'pick', value: 'both' }, { type: 'next' }, { type: 'pick', value: 'both' }], s)
  expect(s.completed).toBe(false)
  s = run([{ type: 'next' }], s)
  expect(s.step).toBe('machine')
})

test('returning after closing welcomes the child back as done', () => {
  const done = initialShiftState({ done: [...ALL_ROUNDS], completed: true })
  expect(done.completed).toBe(true)
  expect(shiftLine(done)).toBe(COPY.welcomeBackDone)
})

// Every line in the list is recorded in every voice, so a line the guide can never say is not in it.
test('the lines to record are only ones the guide can say', () => {
  expect(allShiftLines()).not.toContain('A solar panel needs light going in, not electricity. Try another machine.')
})
