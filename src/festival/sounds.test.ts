import { festivalCues } from './sounds'
import { festivalReducer, initialFestivalState } from './state'
import type { FestivalAction } from './state'

const cuesFor = (actions: FestivalAction[], last: FestivalAction) => {
  const before = actions.reduce(festivalReducer, initialFestivalState())
  return festivalCues(before, festivalReducer(before, last), last)
}

// The child is told the lights make no sound, so they must come on silently.
test('the lights come on without a sound; the music plays and the roundabout creaks', () => {
  expect(cuesFor([{ type: 'pickSource', source: 'battery' }], { type: 'tryIt' })).toEqual([])
  expect(cuesFor([{ type: 'goStep', step: 'music' }, { type: 'pickSource', source: 'socket' }], { type: 'tryIt' }).map((c) => c.sound)).toEqual(['music'])
  expect(cuesFor([{ type: 'goStep', step: 'ride' }, { type: 'pickSource', source: 'push' }], { type: 'tryIt' }).map((c) => c.sound)).toEqual(['creak'])
})

// A source that is not there does not run, so it makes no sound.
test('a wrong source is silent', () => {
  expect(cuesFor([{ type: 'goStep', step: 'music' }, { type: 'pickSource', source: 'solar' }], { type: 'tryIt' })).toEqual([])
})
