export default async function steps({ page, base, shot, tap, settle }) {
  await page.goto(base + '#/ramp')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await settle()
  await tap('3 Look closer')
  await shot('10-lens-empty')
  const run = async (name, ms) => {
    await tap('1 Predict')
    await tap(name)
    await tap('Let it go')
    await settle(ms)
  }
  const moments = async (tag) => {
    await tap('3 Look closer')
    await shot(`11-${tag}-top`)
    await tap('Rolling down')
    await shot(`12-${tag}-down`)
    await tap('On the rough track')
    await shot(`13-${tag}-track`)
    await tap('Stopped')
    await shot(`14-${tag}-stopped`)
  }
  await run('Medium', 3000)
  await moments('medium')
  await run('High', 3600)
  await moments('high')
  await run('Low', 2300)
  await moments('low')
}
