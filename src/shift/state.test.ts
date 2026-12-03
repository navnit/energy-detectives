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
  expect(shiftLine(s)).toBe(COPY.wantNot('sound'))
  expect(COPY.wantNot('sound')).toMatch(/happens too/)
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
