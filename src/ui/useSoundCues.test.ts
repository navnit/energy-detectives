import { renderHook } from '@testing-library/react'
import { evidenceCues } from '../evidence/sounds'
import { makeEvidenceReducer } from '../evidence/state'
import { PLAYGROUND } from '../evidence/model'
import { PLAYGROUND_COPY } from '../evidence/copy'
import { initialEvidenceState } from '../evidence/state'
import { rampCues } from '../ramp/sounds'
import { simulateRun } from '../ramp/model'
import { initialRampState, rampReducer } from '../ramp/state'
import { sortCues } from '../sort/sounds'
import { initialSortState, sortReducer } from '../sort/state'
import { townCues } from '../town/sounds'
import { initialTownState, townReducer } from '../town/state'
import { useSoundCues } from './useSoundCues'

const played = vi.fn()
vi.mock('../lib/sfx', () => ({ playSound: (...args: unknown[]) => played(...args) }))
beforeEach(() => played.mockClear())

test('ringing the playground bell plays a bell', () => {
  const reducer = makeEvidenceReducer(PLAYGROUND, PLAYGROUND_COPY)
  const { result } = renderHook(() => useSoundCues(initialEvidenceState(), reducer, evidenceCues))
  result.current({ type: 'act', object: 'bell' })
  expect(played).toHaveBeenCalledWith('bell', expect.anything())
})

// A tap the rules ignore makes no sound: Let it go before a guess does nothing, so it is silent.
test('a tap that does nothing makes no sound', () => {
  const chosen = sortReducer(initialSortState(), { type: 'choose', thing: 'ball' })
  const { result } = renderHook(() => useSoundCues(chosen, sortReducer, sortCues))
  result.current({ type: 'letGo' })
  expect(played).not.toHaveBeenCalled()
})

test('the ramp ball rumbles for exactly as long as it rolls', () => {
  const chosen = rampReducer(initialRampState(), { type: 'choose', start: 'high' })
  const { result } = renderHook(() => useSoundCues(chosen, rampReducer, rampCues))
  result.current({ type: 'release' })
  expect(played).toHaveBeenCalledWith('roll', expect.objectContaining({ seconds: simulateRun('high').duration }))
})

// Only a pair that works brings the place to life with its sound; a wrong pair stays quiet.
test('the school bell rings only when the pair works', () => {
  const at = (source: 'socket' | 'ramp') =>
    [{ type: 'openJob', job: 'bell' }, { type: 'pickSource', source }, { type: 'pickDevice', device: 'bell' }].reduce(
      (s, a) => townReducer(s, a as Parameters<typeof townReducer>[1]),
      initialTownState(),
    )
  const wrong = renderHook(() => useSoundCues(at('ramp'), townReducer, townCues))
  wrong.result.current({ type: 'tryIt' })
  expect(played).not.toHaveBeenCalled()
  const right = renderHook(() => useSoundCues(at('socket'), townReducer, townCues))
  right.result.current({ type: 'tryIt' })
  expect(played).toHaveBeenCalledWith('schoolBell', expect.anything())
})
