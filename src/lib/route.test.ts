import { ACTIVITY_STEPS, parseRoute } from './route'

test.each([
  ['', { screen: 'library' }],
  ['#', { screen: 'library' }],
  ['#/', { screen: 'library' }],
  ['#/ramp', { screen: 'ramp', demo: false }],
  ['#/ramp/', { screen: 'ramp', demo: false }],
  ['#/ramp/demo', { screen: 'ramp', demo: true }],
  ['#/evidence', { screen: 'evidence' }],
  ['#/evidence/', { screen: 'evidence' }],
  ['#/evidence/demo', { screen: 'evidence' }],
  ['#/kitchen', { screen: 'kitchen' }],
  ['#/scan', { screen: 'scan' }],
  ['#/sort', { screen: 'sort' }],
  ['#/launcher', { screen: 'launcher' }],
  ['#/windup', { screen: 'windup' }],
  ['#/torch', { screen: 'torch' }],
  ['#/fuel', { screen: 'fuel' }],
  ['#/follow', { screen: 'follow' }],
  ['#/shift', { screen: 'shift' }],
  ['#/chain', { screen: 'chain' }],
  ['#/car', { screen: 'car' }],
  ['#/car/floors', { screen: 'car', step: 'floors' }],
  ['#/tokens/fans', { screen: 'tokens', step: 'fans' }],
  ['#/town/fix', { screen: 'town', step: 'fix' }],
  ['#/nonsense', { screen: 'library' }],
  ['#/lessons', { screen: 'lessons' }],
  ['#/credits', { screen: 'credits' }],
  // A link to one step opens the activity on that step.
  ['#/chain/fix', { screen: 'chain', step: 'fix' }],
  ['#/scan/all', { screen: 'scan', step: 'all' }],
  ['#/kitchen/say', { screen: 'kitchen', step: 'say' }],
  ['#/ramp/lens', { screen: 'ramp', demo: false, step: 'lens' }],
  // A step the activity does not have opens it at its usual start, never a dead end.
  ['#/scan/demo', { screen: 'scan' }],
  ['#/ramp/other', { screen: 'ramp', demo: false }],
  ['#/chain/fix/more', { screen: 'library' }],
])('parseRoute(%j)', (hash, route) => {
  expect(parseRoute(hash)).toEqual(route)
})

test('every activity lists its steps in order, and every step has an address', () => {
  for (const [screen, steps] of Object.entries(ACTIVITY_STEPS)) {
    expect(steps.length).toBeGreaterThan(1)
    for (const step of steps) expect(parseRoute(`#/${screen}/${step}`)).toMatchObject({ screen, step })
  }
})
