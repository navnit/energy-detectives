import { CHAIN, DEVICES, JOB, JOB_ORDER, SOURCES, chainOptions, outcome } from './model'

test('every job has at least one solution that works, and every working pair has a chain', () => {
  for (const job of JOB_ORDER) {
    const works = JOB[job].sources.flatMap((s) => JOB[job].devices.map((d) => [s, d] as const)).filter(([s, d]) => outcome(job, s, d).works)
    expect(works.length).toBeGreaterThan(0)
    for (const [s] of works) expect(CHAIN[`${job}:${s}`]).toBeDefined()
  }
})

// Alternative solutions that are scientifically valid are accepted.
test('the bell works from the socket or from a battery', () => {
  expect(outcome('bell', 'socket', 'bell').works).toBe(true)
  expect(outcome('bell', 'battery', 'bell').works).toBe(true)
})

test('a wrong device is reported before a wrong source, and each has its own reason', () => {
  expect(outcome('torch', 'socket', 'fan')).toEqual({ works: false, wrong: 'device' })
  expect(outcome('torch', 'socket', 'torch')).toEqual({ works: false, wrong: 'source' })
  expect(outcome('cart', 'battery', 'cart')).toEqual({ works: false, wrong: 'source' })
})

test('the chain question offers the right chain and two that are not, in a varied order', () => {
  for (const key of Object.keys(CHAIN)) {
    const options = chainOptions(key as keyof typeof CHAIN)
    expect(options).toHaveLength(3)
    expect(options.filter((o) => o.right)).toHaveLength(1)
    expect(new Set(options.map((o) => o.forms.join())).size).toBe(3)
  }
  const firsts = Object.keys(CHAIN).map((k) => chainOptions(k as keyof typeof CHAIN).findIndex((o) => o.right))
  expect(new Set(firsts).size).toBeGreaterThan(1)
})

test('every source and device offered is one the model knows', () => {
  for (const job of JOB_ORDER) {
    for (const s of JOB[job].sources) expect(SOURCES).toContain(s)
    for (const d of JOB[job].devices) expect(DEVICES).toContain(d)
  }
})
