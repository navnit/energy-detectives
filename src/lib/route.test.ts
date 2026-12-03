import { parseRoute } from './route'

test.each([
  ['', { screen: 'library' }],
  ['#', { screen: 'library' }],
  ['#/', { screen: 'library' }],
  ['#/ramp', { screen: 'ramp', demo: false }],
  ['#/ramp/', { screen: 'ramp', demo: false }],
  ['#/ramp/demo', { screen: 'ramp', demo: true }],
  ['#/evidence', { screen: 'evidence' }],
  ['#/evidence/', { screen: 'evidence' }],
  ['#/evidence/demo', { screen: 'library' }],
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
  ['#/scan/demo', { screen: 'library' }],
  ['#/nonsense', { screen: 'library' }],
  ['#/ramp/other', { screen: 'library' }],
])('parseRoute(%j)', (hash, route) => {
  expect(parseRoute(hash)).toEqual(route)
})
