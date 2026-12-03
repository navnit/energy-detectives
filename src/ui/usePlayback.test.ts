import { along } from './usePlayback'

test('along walks straight pieces in order and reports the distance travelled', () => {
  const path = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]
  expect(along(path, 0)).toEqual({ x: 0, y: 0, distance: 0 })
  expect(along(path, 0.25)).toEqual({ x: 5, y: 0, distance: 5 })
  expect(along(path, 0.75)).toEqual({ x: 10, y: 5, distance: 15 })
  expect(along(path, 1)).toEqual({ x: 10, y: 10, distance: 20 })
})
