import { parseRoute } from './route'

test.each([
  ['', { screen: 'library' }],
  ['#', { screen: 'library' }],
  ['#/', { screen: 'library' }],
  ['#/ramp', { screen: 'ramp', demo: false }],
  ['#/ramp/', { screen: 'ramp', demo: false }],
  ['#/ramp/demo', { screen: 'ramp', demo: true }],
  ['#/nonsense', { screen: 'library' }],
  ['#/ramp/other', { screen: 'library' }],
])('parseRoute(%j)', (hash, route) => {
  expect(parseRoute(hash)).toEqual(route)
})
