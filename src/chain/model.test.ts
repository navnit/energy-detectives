import { ROUND, firstWrong, startSlots } from './model'

test('a build round starts empty, a missing link with one gap, a fix in the jumbled order', () => {
  expect(startSlots('torch')).toEqual([null, null, null])
  expect(startSlots('torchGap')).toEqual(['chemical', null, 'light'])
  expect(startSlots('torchFix')).toEqual(['light', 'chemical', 'electrical'])
  expect(startSlots('mixer')).toEqual(['electrical', null, null, null])
})

test('the first space out of place is found', () => {
  expect(firstWrong('torch', ['chemical', 'light', 'electrical'])).toBe(1)
  expect(firstWrong('torch', ['chemical', 'electrical', 'light'])).toBeNull()
})

test('a branch takes its outputs in any order, each once', () => {
  expect(firstWrong('mixer', ['electrical', 'sound', 'thermal', 'kinetic'])).toBeNull()
  expect(firstWrong('mixer', ['electrical', 'sound', 'light', 'kinetic'])).toBe(2)
  expect(firstWrong('mixer', ['electrical', 'sound', 'sound', 'kinetic'])).toBe(2)
})

test('every fix round really starts out of order', () => {
  for (const id of ['torchFix', 'windFix'] as const) expect(firstWrong(id, ROUND[id].shown!)).not.toBeNull()
})
