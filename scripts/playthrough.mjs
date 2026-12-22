// Plays the whole app in the installed Chrome and checks what a person would see.
// Usage: node scripts/playthrough.mjs [base-url] [screenshot-dir]
import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync } from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:4173/'
const out = process.argv[3]
if (out) mkdirSync(out, { recursive: true })

let failures = 0
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
  if (!ok) failures++
}

const browser = await chromium.launch({ channel: 'chrome' })

async function open(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, ...options })
  const page = await context.newPage()
  const problems = []
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  page.on('pageerror', (e) => problems.push(e.message))
  await page.goto(base)
  const h = {
    page,
    problems,
    button: (name) => page.getByRole('button', { name, exact: typeof name === 'string' }),
    /** A link, with a click that waits out the app's 400 ms pause after a screen change. */
    link: (name) => {
      const found = page.getByRole('link', { name, exact: typeof name === 'string' })
      return { click: () => h.settle().then(() => found.click()) }
    },
    settle: () => page.waitForTimeout(430),
    /** In the library, opens Level 3, where the Ramp Challenge lives. A new child's library opens on Level 1. */
    level3: async () => {
      await page.getByRole('button', { name: /Unlock Hidden Energy/ }).click()
      await page.waitForTimeout(150)
    },
    tap: (name) => h.settle().then(() => h.button(name).click()),
    shot: (name) => (out ? page.screenshot({ path: `${out}/${name}.png` }) : null),
    tile: (name) =>
      h.settle().then(() => page.getByRole('group', { name: 'Energy tiles' }).getByRole('button', { name }).click()),
    /** True if the text is on screen, allowing a moment for the screen to change. */
    sees: (text) =>
      page
        .getByText(text, { exact: true })
        .first()
        .waitFor({ timeout: 1500 })
        .then(() => true, () => false),
    close: () => context.close(),
    /** Every button and link on screen is at least 44 px each way, measured on the unscaled stage. */
    async targets(where) {
      const small = await page.evaluate(() => {
        const scale = Number(document.querySelector('[data-testid=stage]').style.getPropertyValue('--stage-scale'))
        return [...document.querySelectorAll('button, a')]
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && r.height > 0)
          .filter(({ el, r }) => {
            return r.width / scale < 43.5 || r.height / scale < 43.5
          })
          .map(({ el, r }) => `${el.textContent.trim() || el.getAttribute('aria-label')} ${Math.round(r.width)}x${Math.round(r.height)}`)
      })
      check(small.length === 0, `${where}: every target is at least 44 px${small.length ? ' — too small: ' + small.join('; ') : ''}`)
    },
    /** No HTML text on screen is smaller than 14 px. */
    async textSizes(where) {
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('.stage *')]
          .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
          .filter((el) => !(el instanceof SVGElement))
          .filter((el) => parseFloat(getComputedStyle(el).fontSize) < 14)
          .map((el) => `${el.textContent.trim().slice(0, 30)} (${getComputedStyle(el).fontSize})`),
      )
      check(small.length === 0, `${where}: no text under 14 px${small.length ? ' — ' + small.join('; ') : ''}`)
    },
    /** Nothing spills outside the stage, and the stage sits inside the window. */
    async fits(where) {
      const r = await page.evaluate(() => {
        const s = document.querySelector('[data-testid=stage]').getBoundingClientRect()
        const spill = [...document.querySelectorAll('.stage button, .stage a, .stage p, .stage h1, .stage h2')]
          .map((el) => ({ el, b: el.getBoundingClientRect() }))
          .filter(({ b }) => b.width > 0 && (b.left < s.left - 1 || b.right > s.right + 1 || b.top < s.top - 1 || b.bottom > s.bottom + 1))
          .map(({ el }) => el.textContent.trim().slice(0, 30))
        return { left: s.left, top: s.top, right: s.right, bottom: s.bottom, w: innerWidth, h: innerHeight, spill }
      })
      const inside = r.left >= -0.5 && r.top >= -0.5 && r.right <= r.w + 0.5 && r.bottom <= r.h + 0.5
      const centred = Math.abs(r.left - (r.w - r.right)) < 1 && Math.abs(r.top - (r.h - r.bottom)) < 1
      check(inside && centred, `${where}: stage fits the window and is centred`)
      check(r.spill.length === 0, `${where}: nothing spills out of the stage${r.spill.length ? ' — ' + r.spill.join('; ') : ''}`)
    },
  }
  return h
}

const story = async (h, where = 'explain story') => {
  await h.tile(/^Gravitational/)
  await h.tile(/^Thermal/)
  // The last space holds up to three tiles. Full, it must still fit above the tray.
  await h.tile(/^Sound/)
  await h.tile(/^Light/)
  check(await h.sees('Full. Tap a tile to take it out.'), `${where}: the last space says when it is full`)
  await h.fits(`${where}, last space full`)
  await h.shot('p-story-full')
  await h.settle()
  await h.page.getByRole('group', { name: 'Stopped at the flag' }).getByRole('button', { name: /^Light/ }).click()
  await h.settle()
  await h.button('Check').dblclick()
  check(await h.sees('That is the story: stored energy at the top, movement on the way down, then warming and a little sound.'), 'a double tap on Check stays on the story line')
}

// 1. The whole activity at 1024×768 ---------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await h.level3()
  check(await h.sees('Not tried yet'), 'library opens with Ramp Challenge not tried')
  await h.targets('library')
  await h.textSizes('library')
  await h.fits('library')
  await h.level3()
  await h.link(/Ramp Challenge/).click()
  // Wait for Predict itself, so what follows measures it and not the library it replaced.
  await h.button('Let it go').waitFor()
  await h.targets('predict')
  await h.textSizes('predict')
  // Choosing a start adds a tick to its button; no button may move because of it.
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().left)))
  const before = await places()
  await h.tap('Medium')
  check(before.length === 4 && JSON.stringify(await places()) === JSON.stringify(before), 'choosing a start moves no button on Predict')
  await h.tap('Let it go')
  check(await page.evaluate(() => document.activeElement !== document.body), 'focus is not lost when "Let it go" disappears')
  await h.button('Try another start').waitFor({ timeout: 6000 })
  check(await h.sees('Medium: stopped short'), 'Medium stops short')
  check(await page.evaluate(() => document.activeElement !== document.body), 'focus is not lost when the roll ends')
  await h.targets('test')
  await h.fits('test')
  await h.tap('Try another start')
  // The guide remembers the try that was just made.
  check(await h.sees('Medium stopped short. Which start will you try next?'), 'back on Predict, the guide says what the last try did')
  await h.tap('Medium')
  check(await h.sees('You have tried Medium already. Let it go to watch it again, or pick another start.'), 'the guide notices a start that was already tried')
  await h.tap('High')
  check(await h.sees('Medium stopped short. Which start will you try next?'), 'picking a new start clears that notice')
  await h.tap('Let it go')
  await h.button('Look closer').waitFor({ timeout: 6000 })
  check(await h.sees('High: reached the flag'), 'High reaches the flag')
  check(await h.sees('Same ball, same track. High rolled further than Medium. Now try Low.'), 'guide compares the two tries and names the start still to try')
  await h.shot('p1-test')
  // All three starts tested: the case can close only once the experiment is done.
  await h.tap('Try another start')
  await h.tap('Low')
  await h.tap('Let it go')
  await h.button('Look closer').waitFor({ timeout: 6000 })
  check(await h.sees('Low: stopped short'), 'Low stops short too')
  await h.settle()
  await h.button('Look closer').dblclick()
  check(
    (await h.button('At the top').getAttribute('aria-pressed')) === 'true' &&
      (await h.button('3 Look closer').getAttribute('aria-current')) === 'step',
    'a double tap on "Look closer" opens the lens at the top and goes no further',
  )
  await h.targets('lens')
  await h.textSizes('lens')
  for (const [moment, line] of [
    ['At the top', 'The glow is energy waiting in the ball. Compare your starts, then follow the roll.'],
    ['Rolling down', 'As the ball rolls lower, some stored energy turns into moving. Count the blocks: the same number as at the top.'],
    ['On the rough track', 'The rough track rubs on the ball. The rubbing slows the ball and warms the track.'],
    ['Zoom in', 'Zoom in. Everything is made of tiny particles that jiggle. On the warm track they jiggle faster.'],
    ['Stopped', 'The ball stopped when all its moving energy had turned into warming and sound. The energy has not vanished.'],
  ]) {
    await h.tap(moment)
    check(await h.sees(line), `lens "${moment}" shows its line`)
    await h.fits(`lens ${moment}`)
  }
  await h.shot('p1-lens')
  // The big button leads through the stops; only the last one offers the story.
  await h.tap('At the top')
  check((await h.button('Tell the energy story').count()) === 0, 'the story button is not offered at the first lens stop')
  for (let i = 0; i < 4; i++) await h.tap('Next')
  check((await h.button('Stopped').getAttribute('aria-pressed')) === 'true', 'four taps on Next reach the last lens stop')
  await h.tap('Tell the energy story')
  check(
    await page.evaluate(() => {
      const el = document.activeElement
      return el?.classList.contains('guide__words') && getComputedStyle(el).outlineStyle === 'none'
    }),
    'after a tap, the guide line takes focus without drawing a ring that looks like a text box',
  )
  await h.targets('explain story')
  await h.textSizes('explain story')
  await story(h)
  await h.tap('Next')
  await h.targets('explain why')
  await h.tap('It had more stored energy at the start.')
  await h.settle()
  await h.button('Check').dblclick()
  check(await h.sees('Yes. A higher start means more stored energy, so the ball can roll further.'), 'a double tap on the right answer stays on the praise')
  await h.fits('explain why')
  await h.shot('p1-why')
  await h.tap('Notebook')
  check(await h.sees('A higher start means more stored energy.'), 'notebook holds the finding')
  await h.targets('notebook')
  await page.keyboard.press('Escape')
  check((await page.getByRole('dialog').count()) === 0, 'Escape closes the notebook')
  await h.tap('Notebook')
  await h.tap('Close')
  check(
    await page.evaluate(() => document.activeElement?.textContent?.trim() === 'Notebook'),
    'closing the notebook hands focus back to the Notebook button',
  )
  await h.link('Back to the library').click()
  await h.level3()
  check(await h.sees('Can do alone'), 'library shows "Can do alone" after a clean run')
  await page.reload()
  await h.level3()
  check(await h.sees('Can do alone'), 'status is remembered after a reload')
  await h.level3()
  await h.link(/Ramp Challenge/).click()
  check(await h.sees('Welcome back, detective. You closed this case before. Can you do it again?'), 'after a reload the guide welcomes the child back and remembers the case was closed')
  await h.tap('Notebook')
  check(await h.sees('A higher start means more stored energy.'), 'the notebook still holds the finding after a reload')
  await page.keyboard.press('Escape')
  await h.tap('2 Test')
  check((await h.sees('Medium: stopped short')) && (await h.sees('High: reached the flag')), 'tries are remembered after a reload')
  check(h.problems.length === 0, `no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 2. Other window sizes, and resizing mid-roll ------------------------------------------------
for (const [w, hgt] of [[1920, 1080], [1366, 650], [820, 1180]]) {
  const h = await open({ viewport: { width: w, height: hgt } })
  const { page } = h
  await h.fits(`${w}x${hgt} library`)
  await h.level3()
  await h.link(/Ramp Challenge/).click()
  await h.tap('High')
  await h.tap('Let it go')
  await page.waitForTimeout(900)
  await page.setViewportSize({ width: Math.round(w * 0.8), height: Math.round(hgt * 0.9) })
  await page.waitForTimeout(150)
  await h.fits(`${w}x${hgt} resized mid-roll`)
  await h.button('Try another start').waitFor({ timeout: 6000 })
  check(await h.sees('High: reached the flag'), `${w}x${hgt}: the roll finishes after a resize`)
  await page.setViewportSize({ width: w, height: hgt })
  await h.tap('Look closer')
  await h.tap('On the rough track')
  await h.fits(`${w}x${hgt} lens`)
  await h.shot(`p2-${w}x${hgt}`)
  await h.tap('Notebook')
  const ratio = await page.evaluate(() => {
    const d = document.querySelector('dialog').getBoundingClientRect()
    const s = document.querySelector('[data-testid=stage]').getBoundingClientRect()
    return d.width / s.width
  })
  check(Math.abs(ratio - 680 / 1024) < 0.02, `${w}x${hgt}: the notebook scales with the stage`)
  await h.close()
}

// 3. Keyboard only ----------------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  /** Tabs until the focused control's name matches, then checks that a focus ring is drawn. */
  const focusTo = async (pattern) => {
    for (let i = 0; i < 80; i++) {
      await page.keyboard.press('Tab')
      const f = await page.evaluate(() => {
        const el = document.activeElement
        if (el === document.body) return { name: '', ring: false }
        const cs = getComputedStyle(el)
        const labelled = (el.getAttribute('aria-labelledby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' ')
        return {
          name: (el.getAttribute('aria-label') ?? (labelled.trim() || el.textContent)).trim(),
          ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 3,
        }
      })
      if (pattern.test(f.name)) {
        if (!f.ring) check(false, `focus ring on "${f.name}"`)
        return true
      }
    }
    check(false, `keyboard can reach ${pattern}`)
    return false
  }
  const press = async (pattern, key = 'Enter') => {
    await h.settle()
    return (await focusTo(pattern)) && page.keyboard.press(key)
  }

  await press(/^3Unlock Hidden Energy/)
  await press(/^Ramp Challenge/)
  await press(/^Medium$/, 'Space')
  await press(/^Let it go$/)
  await h.button('Try another start').waitFor({ timeout: 6000 })
  await press(/^Try another start$/)
  await press(/^High$/)
  await press(/^Let it go$/)
  await h.button('Look closer').waitFor({ timeout: 6000 })
  // Low as well, so all three starts are tested and finishing Explain closes the case.
  await press(/^Try another start$/)
  await press(/^Low$/)
  await press(/^Let it go$/)
  await h.button('Look closer').waitFor({ timeout: 6000 })
  await press(/^Look closer$/)
  await press(/^Stopped$/)
  await press(/^Tell the energy story$/)
  check(
    await page.evaluate(() => {
      const el = document.activeElement
      const cs = getComputedStyle(el)
      return el?.classList.contains('guide__words') && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 3
    }),
    'from the keyboard, the guide line takes focus with a ring',
  )
  await press(/^Gravitational potential/)
  await h.settle()
  check(
    await page.evaluate(() => document.activeElement !== document.body && !!document.activeElement?.closest('.activity__bottom')),
    'placing a tile from the keyboard keeps focus in the tray, not on the page',
  )
  await press(/^Sound/)
  await press(/^Thermal/)
  // A tile in the last space is taken out with Enter, and focus stays in that space.
  await press(/^Thermal.*take it out/)
  check(
    await page.evaluate(() => !!document.activeElement?.closest('[role="group"]')?.textContent?.includes('Another tile can go here')),
    'taking a tile out keeps focus in the last space',
  )
  await press(/^Check$/)
  await press(/^Next$/)
  await press(/^It had more stored energy/)
  await press(/^Check$/)
  check(await h.sees('Yes. A higher start means more stored energy, so the ball can roll further.'), 'the whole activity can be done from the keyboard')
  await press(/^Notebook$/)
  check((await page.getByRole('dialog').count()) === 1, 'keyboard opens the notebook')
  await page.keyboard.press('Escape')
  await press(/^Back to the library$/)
  await h.level3()
  check(await h.sees('Can do alone'), 'keyboard returns to the library')
  await focusTo(/^Grown-ups/)
  // A held key repeats. The repeats that arrive after the panel opens must not close it.
  await page.keyboard.down('Enter')
  await page.waitForTimeout(1700)
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  check((await page.getByRole('dialog', { name: 'Grown-ups' }).count()) === 1, 'holding Enter opens the grown-ups panel and it stays open')
  await h.shot('p3-keyboard-grownups')
  check(h.problems.length === 0, `keyboard run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 4. Reduced motion -----------------------------------------------------------------------------
for (const reduce of [false, true]) {
  const h = await open({ reducedMotion: reduce ? 'reduce' : 'no-preference' })
  const { page } = h
  await h.level3()
  await h.link(/Ramp Challenge/).click()
  await h.tap('Medium')
  await h.tap('Let it go')
  const ballX = () => page.locator('[data-testid=ball] circle').first().getAttribute('cx')
  await page.waitForTimeout(500)
  const a = await ballX()
  await page.waitForTimeout(700)
  const b = await ballX()
  check(Number(b) > Number(a) + 20, `${reduce ? 'reduced motion' : 'normal motion'}: the ball rolls`)
  await h.button('Try another start').waitFor({ timeout: 6000 })
  await h.tap('Look closer')
  await h.tap('Zoom in')
  const moving = () => page.evaluate(() => document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)
  const movingAtStart = await moving()
  const anim = await page.evaluate(() => ({
    fast: getComputedStyle(document.querySelector('.jig-fast')).animationName,
    slow: getComputedStyle(document.querySelector('.jig-slow')).animationName,
    glow: getComputedStyle(document.querySelector('.warm-pulse')).animationName,
  }))
  if (reduce) check(anim.fast === 'none' && anim.slow === 'none' && anim.glow === 'none', 'reduced motion: particles and glow are still')
  else {
    check(anim.fast === 'jig' && anim.slow === 'jig-small' && anim.glow === 'warm', 'normal motion: warm particles jiggle fast, cool ones slowly, and the glow breathes')
    check(movingAtStart > 0, 'normal motion: the particles are jiggling when the zoom opens')
    await page.waitForTimeout(5300)
    check((await moving()) === 0, 'normal motion: everything has stopped moving by itself within about five seconds')
    await h.tap('Watch them jiggle again')
    await page.waitForTimeout(300)
    check((await moving()) > 0, 'normal motion: "Watch them jiggle again" starts the jiggle again')
    // Calm, chosen in the app, switches the movement off without touching the device's settings.
    await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('energy-detectives') ?? '{"v":1}')
      localStorage.setItem('energy-detectives', JSON.stringify({ ...saved, v: 1, motion: 'calm' }))
    })
    await page.goto(base)
    await page.reload()
    await h.level3()
    await h.link(/Ramp Challenge/).click()
    await h.tap('3 Look closer')
    await h.tap('Zoom in')
    await page.waitForTimeout(300)
    check((await moving()) === 0, 'calm movement: nothing in the lens moves')
    check((await h.button('Watch them jiggle again').count()) === 0, 'calm movement: no replay button')
  }
  await h.close()
}

// 5. Demo mode ------------------------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await h.level3()
  await h.link(/Ramp Challenge/).click()
  await h.tap('Low')
  await h.tap('Let it go')
  await h.button('Try another start').waitFor({ timeout: 6000 })
  await h.link('Back to the activity library').click()
  const before = await page.evaluate(() => localStorage.getItem('energy-detectives'))

  const grown = h.button(/Grown-ups/)
  const box = await grown.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(500)
  await page.mouse.up()
  await page.waitForTimeout(300)
  check((await page.getByRole('dialog').count()) === 0, 'a short press on Grown-ups opens nothing')
  await page.mouse.down()
  await page.waitForTimeout(1700)
  await page.mouse.up()
  check((await page.getByRole('dialog', { name: 'Grown-ups' }).count()) === 1, 'a 1.5 s hold opens the grown-ups panel')
  await h.targets('grown-ups panel')
  await h.link('Start teacher demo').click()
  check(await h.sees('nothing is saved'), 'demo mode opens')
  await h.targets('demo')
  await h.textSizes('demo')
  await h.fits('demo')
  const barHeight = await page.evaluate(() => document.querySelector('.teacher').getBoundingClientRect().height)
  check(Math.abs(barHeight - 60) < 1, 'the teacher bar stays on one line')
  await h.tap('2 Test')
  check(await h.sees('Low: not tried'), 'demo mode starts with no tries')
  await h.tap('1 Predict')
  await h.tap('Medium')
  check(await h.button(/Let it go/).isDisabled(), 'demo mode starts on hold')
  await h.shot('p5-demo-held')
  await h.tap('Release hold')
  await h.tap('Let it go')
  await h.button('Try another start').waitFor({ timeout: 6000 })
  await h.tap('3 Look closer')
  await h.fits('demo lens')
  await h.tap('4 Explain')
  await story(h, 'demo explain')
  await h.fits('demo explain')
  await h.tap('Next')
  await h.tap('It had more stored energy at the start.')
  await h.tap('Check')
  await h.fits('demo explain why, case closed')
  await h.tap('Reset')
  await h.tap('2 Test')
  check(await h.sees('Medium: not tried'), 'Reset clears the demo tries')
  await h.link('Exit').click()
  const after = await page.evaluate(() => localStorage.getItem('energy-detectives'))
  check(before === after, 'the demo saved nothing')
  await page.reload()
  await h.level3()
  check(await h.sees('Practising'), "the child's own progress is untouched by the demo")

  // The next student: an adult clears the tries and the notebook, and the settings stay.
  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('energy-detectives'))
    localStorage.setItem('energy-detectives', JSON.stringify({ ...saved, voice: 'meera', motion: 'calm' }))
  })
  await page.reload()
  const holdGrownUps = async () => {
    const box = await h.button(/Grown-ups/).boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.waitForTimeout(1700)
    await page.mouse.up()
  }
  await holdGrownUps()
  await h.tap('Clear tries and notebook')
  await h.targets('grown-ups panel, asking before clearing')
  await h.fits('grown-ups panel, asking before clearing')
  await h.shot('p5-new-student-ask')
  await h.tap('Keep them')
  await page.keyboard.press('Escape')
  await h.level3()
  check(await h.sees('Practising'), '"Keep them" leaves the progress alone')
  await holdGrownUps()
  await h.tap('Clear tries and notebook')
  await h.tap('Clear them')
  check(await h.sees('Cleared. Ready for a new student.'), 'the panel says the work was cleared')
  await h.shot('p5-new-student-done')
  await page.keyboard.press('Escape')
  await h.level3()
  check(await h.sees('Not tried yet'), 'the library is back to "Not tried yet" for the next student')
  await page.reload()
  await h.level3()
  check(await h.sees('Not tried yet'), 'it is still cleared after a reload')
  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('energy-detectives')))
  check(kept.voice === 'meera' && kept.motion === 'calm', 'the voice and movement settings were kept')
  await h.level3()
  await h.link(/Ramp Challenge/).click()
  await h.tap('2 Test')
  check(await h.sees('Low: not tried'), 'the next student starts with no tries')

  // One activity can also be started again from its own notebook.
  await h.tap('1 Predict')
  await h.tap('Medium')
  await h.tap('Let it go')
  await h.button('Try another start').waitFor({ timeout: 6000 })
  await h.link('Back to the activity library').click()
  await h.level3()
  check(await h.sees('Practising'), 'a new try is saved before starting again')
  await h.level3()
  await h.link(/Ramp Challenge/).click()
  await h.tap('Notebook')
  await h.tap('Start this activity again')
  await h.targets('notebook, asking before starting again')
  await h.shot('p5-start-again-ask')
  await h.tap('Clear them')
  check((await page.getByRole('dialog').count()) === 0, 'starting again closes the notebook')
  check((await h.button('1 Predict').getAttribute('aria-current')) === 'step', 'starting again goes back to Predict')
  check(await page.evaluate(() => document.activeElement !== document.body), 'focus is not lost after starting again')
  const restarted = await page.evaluate(() => JSON.parse(localStorage.getItem('energy-detectives')))
  check(restarted.ramp.tested.length === 0 && restarted.voice === 'meera', 'the activity is cleared and the settings are kept')
  await h.link('Back to the activity library').click()
  await h.level3()
  check(await h.sees('Not tried yet'), 'the library shows the activity as not tried')
  check(h.problems.length === 0, `demo run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 6. The recorded voice ---------------------------------------------------------------------------
{
  const voice = JSON.parse(readFileSync('src/voice/manifest.json', 'utf8'))
  const h = await open()
  const { page } = h
  // Every clip, in every voice, must be something this browser can actually decode and play.
  const everyClip = Object.keys(voice.voices).flatMap((v) => Object.values(voice.clips).map((f) => `${v}/${f}`))
  const decoded = await page.evaluate(async (files) => {
    const ctx = new AudioContext()
    const out = []
    for (const file of files) {
      try {
        const res = await fetch(`./voice/${file}`)
        const audio = await ctx.decodeAudioData(await res.arrayBuffer())
        out.push({ file, ok: res.ok && audio.duration > 0.8, seconds: audio.duration })
      } catch (e) {
        out.push({ file, ok: false, error: String(e) })
      }
    }
    return out
  }, everyClip)
  const bad = decoded.filter((d) => !d.ok)
  const names = Object.keys(voice.voices).join(', ')
  check(bad.length === 0, `all ${decoded.length} voice clips (${names}) load and decode${bad.length ? ' — failed: ' + bad.map((b) => b.file).join(', ') : ''}`)
  const total = decoded.reduce((a, d) => a + (d.seconds ?? 0), 0)
  check(total > 60 * Object.keys(voice.voices).length, `the clips hold ${Math.round(total)} seconds of speech`)

  // In the activity, each new line fetches its own clip and the browser voice stays silent.
  await page.addInitScript(() => {
    // Note every clip the page starts playing, and whether the browser let it play.
    window.__played = []
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      const entry = { file: this.src.split('/').slice(-2).join('/'), started: false }
      window.__played.push(entry)
      const result = play.call(this)
      result.then(() => (entry.started = true), () => {})
      return result
    }
    window.__browserVoiceLines = []
    const speak = window.speechSynthesis.speak.bind(window.speechSynthesis)
    window.speechSynthesis.speak = (u) => {
      window.__browserVoiceLines.push(u.text)
      speak(u)
    }
  })
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  const asked = []
  page.on('response', (r) => r.url().includes('/voice/') && asked.push(`${r.status()} ${r.url().split('/').pop()}`))
  await h.level3()
  await h.link(/Ramp Challenge/).click()
  await page.waitForTimeout(600)
  const question = `${voice.default}/${voice.clips['Where should the ball start so it rolls all the way to the flag?']}`
  const played = (file) => page.evaluate((f) => window.__played.filter((p) => p.file === f && p.started).length, file)
  check((await played(question)) === 1, 'opening Predict plays the recorded question')
  // While the line is being read the speaker button is a stop button.
  check((await h.button('Stop talking').count()) === 1, 'the speaker button offers to stop the line while it is being read')
  await h.tap('Stop talking')
  check((await page.evaluate(() => [...document.querySelectorAll('audio')].length)) === 0 && (await h.button('Hear this again').count()) === 1, '"Stop talking" stops the line and the button offers to read it again')
  await h.tap('Hear this again')
  await page.waitForTimeout(400)
  check((await played(question)) === 2, '"Hear this again" plays the clip again')
  await h.tap('Medium')
  await h.tap('Let it go')
  await h.button('Try another start').waitFor({ timeout: 6000 })
  await page.waitForTimeout(400)
  const short = `${voice.default}/${voice.clips['The ball stopped before the flag. Try another start and see what changes.']}`
  check((await played(short)) === 1, 'the result line plays its recorded clip')
  check((await page.evaluate(() => window.__browserVoiceLines.length)) === 0, 'the browser voice is never used when clips exist')
  // Choosing another voice says hello in it, and the guide then keeps that voice, even after a reload.
  const other = Object.keys(voice.voices).find((v) => v !== voice.default)
  if (other) {
    const label = voice.voices[other].label
    await h.link('Back to the activity library').click()
    await page.waitForTimeout(300)
    const grown = h.button(/Grown-ups/)
    const box = await grown.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.waitForTimeout(1700)
    await page.mouse.up()
    await h.targets('grown-ups panel with voices')
    await h.shot('p6-voice-panel')
    await page.getByRole('group', { name: 'Voice' }).getByRole('button', { name: label }).click()
    await page.waitForTimeout(500)
    const hello = `${other}/${voice.clips['Hello, detective. I am your guide.']}`
    check((await played(hello)) === 1, `choosing ${label} plays a hello in that voice`)
    check(
      (await page.getByRole('group', { name: 'Voice' }).getByRole('button', { name: label }).getAttribute('aria-pressed')) === 'true',
      `${label} is shown as the voice in use`,
    )
    await page.reload()
    await h.level3()
    await h.link(/Ramp Challenge/).click()
    await page.waitForTimeout(600)
    // This child has a try saved from before the reload, so the guide welcomes them back.
    const theirs = `${other}/${voice.clips['Welcome back, detective. Pick a start and let the ball go.']}`
    check((await played(theirs)) === 1, `after a reload the guide still speaks as ${label}`)
  }
  check((await page.evaluate(() => window.__browserVoiceLines.length)) === 0, 'the browser voice is still never used')
  check(asked.every((a) => /^20[06]/.test(a)), `every clip request succeeded${asked.some((a) => !/^20[06]/.test(a)) ? ' — ' + asked.join(', ') : ''}`)
  check(h.problems.length === 0, `voice run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 7. Level 1, Evidence Hunt -----------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  check((await h.button(/Find the Evidence/).getAttribute('aria-current')) === 'true', 'a new child\'s library opens on Level 1')
  await h.targets('library, level 1')
  await h.link(/Evidence Hunt/).click()
  check(await h.sees('Tap something in the playground and see what happens.'), 'Evidence Hunt opens on "Try it"')
  await h.targets('evidence: try it')
  await h.textSizes('evidence: try it')
  await h.fits('evidence: try it')
  const thing = async (name) => {
    await h.settle()
    await page.getByRole('group', { name: 'Things to try' }).getByRole('button', { name }).click()
  }
  await thing(/^Torch/)
  check(await h.sees('What changed? Pick a card.'), 'tapping a thing asks what changed')
  await h.targets('evidence: cards')
  const inkBefore = await page.evaluate(() => document.querySelector('[data-thing=torch]').getAttribute('data-state'))
  await h.tap('It made a sound')
  check(await h.sees('Look again. Tap it once more and watch what it does.'), 'a wrong card gets "look again"')
  await h.tap('It lit up')
  const after = await page.evaluate(() => document.querySelector('[data-thing=torch]').getAttribute('data-state'))
  check(inkBefore === 'acting' && after === 'found', 'the torch shines in ink until its evidence is named, then in colour')
  for (const [name, card] of [[/^Swing/, 'It moved'], [/^Football/, 'It moved'], [/^Bell/, 'It made a sound'], [/^Hands/, 'It got warmer'], [/^Rubber band/, 'It changed shape']]) {
    await thing(name)
    await h.tap(card)
  }
  check(await h.sees('Evidence found: 5 of 5 kinds'), 'all five kinds of evidence are collected')
  await h.shot('p7-try-done')
  await page.waitForTimeout(5200)
  check((await page.evaluate(() => document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)) === 0, 'nothing in the playground is still moving after five seconds')
  await h.tap('Next')
  check(await h.sees('Find something that is moving.'), '"Find it" asks for something moving')
  await h.targets('evidence: find it')
  await h.fits('evidence: find it')
  await h.tap(/^Bicycle/)
  check(await h.sees('Nothing is happening there right now. That does not mean it has no energy.'), 'a thing at rest is not said to have no energy')
  check(await h.sees('Looking for: something moving'), 'the goal stays on screen after a miss')
  for (const name of [/^Roundabout/, /^Lamp/, /^Radio/, /^Hot drink/, /^Trampoline/]) await h.tap(name)
  check(await h.sees('Found: 5 of 5 kinds'), 'all five kinds are found in the second picture')
  await h.shot('p7-find-done')
  await h.tap('Next')
  await h.targets('evidence: say it')
  await h.textSizes('evidence: say it')
  await h.tap(/^By what it does/)
  await h.settle()
  await h.button('Check').dblclick()
  check(await h.sees('Case closed'), 'the right answer closes the case, and a double tap does not leave the page')
  await h.fits('evidence: done')
  await h.shot('p7-done')
  await h.tap('Notebook')
  check(await h.sees('Movement: swing, football'), 'the notebook lists where each kind of evidence was found')
  await page.keyboard.press('Escape')
  await h.link('Back to the library').click()
  check(await h.sees('Practising'), 'the library shows Evidence Hunt as practised (one wrong card and one miss)')
  check((await h.button(/Find the Evidence/).getAttribute('aria-current')) === 'true', 'the library opens on Level 1 after coming back from it')
  check(h.problems.length === 0, `evidence run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 8. Level 1, Kitchen Clues: the same hunt in a second setting ----------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await h.link(/Kitchen Clues/).click()
  check(await h.sees('Tap something in the kitchen and see what happens.'), 'Kitchen Clues opens on "Try it"')
  await h.targets('kitchen: try it')
  await h.fits('kitchen: try it')
  const thing = async (name) => {
    await h.settle()
    await page.getByRole('group', { name: 'Things to try' }).getByRole('button', { name }).click()
  }
  for (const [name, card] of [[/^Fridge/, 'It lit up'], [/^Tap/, 'It moved'], [/^Whisk/, 'It moved'], [/^Timer/, 'It made a sound'], [/^Pan/, 'It got warmer'], [/^Sponge/, 'It changed shape']]) {
    await thing(name)
    await h.tap(card)
  }
  check(await h.sees('Evidence found: 5 of 5 kinds'), 'all five kinds of evidence are found in the kitchen')
  await h.shot('p8-kitchen-try')
  await h.tap('Next')
  await h.targets('kitchen: find it')
  await h.fits('kitchen: find it')
  for (const name of [/^Fan/, /^Fairy lights/, /^Alarm clock/, /^Toaster/, /^Dough/]) await h.tap(name)
  check(await h.sees('Found: 5 of 5 kinds'), 'all five kinds are found in the second kitchen picture')
  await h.shot('p8-kitchen-find')
  await h.tap('Next')
  check(await h.sees('The fridge light is on, but nothing in the fridge is moving. Is that evidence of energy?'), 'the kitchen closes with a new case')
  await h.textSizes('kitchen: say it')
  await h.tap('Yes. Light is evidence of energy.')
  await h.tap('Check')
  check(await h.sees('Case closed'), 'the right answer closes the kitchen case')
  await h.link('Back to the library').click()
  check(await h.sees('Can do alone'), 'a clean run of Kitchen Clues is saved as done alone')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('energy-detectives')))
  check(saved.kitchen.completed && saved.evidence.tried.length === 0, 'Kitchen Clues is saved separately from Evidence Hunt')
  check(h.problems.length === 0, `kitchen run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 9. Level 2, Scan the Town ---------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: /Scan the Town/ }).click()
  await h.link(/Scan the Town/).click()
  check(await h.sees('Tap a thing to scan it with the lens. The lens names an energy you can find there.'), 'Scan the Town opens on "Scan it"')
  await h.targets('scan: scan it')
  await h.textSizes('scan: scan it')
  await h.fits('scan: scan it')
  const thing = async (name) => {
    await h.settle()
    await page.getByRole('group', { name: 'Things to scan' }).getByRole('button', { name }).click()
  }
  const lampBefore = await page.evaluate(() => document.querySelector('[data-thing=lamp]').getAttribute('data-found'))
  await thing(/^Lamp/)
  const lampAfter = await page.evaluate(() => document.querySelector('[data-thing=lamp]').getAttribute('data-found'))
  check(lampBefore === 'false' && lampAfter === 'true', 'the lamp is drawn in ink until it is scanned, then in colour')
  check(await h.sees('It lights up.'), 'the lens card names the energy beside the thing')
  await h.fits('scan: lens card over the lamp')
  await thing(/^Warm water/)
  check(await page.getByTestId('water-zoom').isVisible(), 'the warm water zooms in to its particles')
  await page.waitForTimeout(5200)
  check((await page.evaluate(() => document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)) === 0, 'the particles stop jiggling within five seconds')
  await h.tap('Jiggle again')
  for (const name of [/^Speaker/, /^Charger/, /^Apple/, /^Battery/, /^Toy car/]) {
    await thing(name)
    await h.fits(`scan: lens card over ${name.source.slice(1)}`)
  }
  check(await h.sees('Forms met: 6 of 6'), 'seven things meet all six forms')
  await h.shot('p9-scan-done')
  await h.tap(/^Next/)
  check(await h.sees('The football is rolling. Which energy does it have because it is moving?'), '"Name it" asks about the first picture')
  await h.targets('scan: name it')
  await h.textSizes('scan: name it')
  await h.fits('scan: name it')
  check(await h.button('Next picture').isDisabled(), '"Next picture" is there, waiting, before the picture is named')
  await h.tile(/^Sound/)
  check(await h.sees('Look again. What is the football doing?'), 'a wrong tile gets a hint')
  check(await h.sees('The football is rolling. Which energy does it have because it is moving?'), 'the question stays on screen while the guide gives the hint')
  for (const [i, tile] of [/^Kinetic/, /^Light/, /^Sound/, /^Thermal/, /^Electrical/, /^Chemical/].entries()) {
    if (i > 0) await h.tap('Next picture')
    await h.tile(tile)
  }
  check(await h.sees('Yes. Food stores chemical energy.'), 'the last picture is named, and the guide says why')
  check(await h.button(/^Next/).isEnabled(), 'all six pictures are named and Next is ready')
  await h.tap(/^Next/)
  check(await h.sees('Goes in'), '"Find them all" shows what goes in and what comes out')
  await h.targets('scan: find them all')
  await h.textSizes('scan: find them all')
  await page.waitForTimeout(5200)
  // The fan is switched on, so it keeps turning; everything else has come to rest within five seconds.
  const moving = await page.evaluate(() =>
    document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && !a.effect?.target?.classList.contains('fan-spin')).length,
  )
  check(moving === 0, 'after five seconds only the running fan is still moving')
  // Keyboard: a placed tile's button is disabled, and focus must not fall to the page.
  await page.getByRole('group', { name: 'Energy tiles' }).getByRole('button', { name: /^Electrical/ }).focus()
  await h.settle()
  await page.keyboard.press('Enter')
  await h.settle()
  check(
    await page.evaluate(() => document.activeElement !== document.body && !!document.activeElement?.closest('.activity__bottom')),
    'scan: placing a tile from the keyboard keeps focus in the tray',
  )
  for (const tile of [/^Kinetic/, /^Light/]) await h.tile(tile)
  await h.fits('scan: three tiles placed')
  await h.tap('Check')
  check(await h.sees('The fan does not light up. Look at what it does.'), 'a wrong tile coming out of the fan gets a hint')
  check(await h.sees('Not this one'), 'the wrong tile is marked where it is')
  // Keyboard: taking a tile out keeps focus in the "Comes out" space.
  await page.getByRole('group', { name: 'Comes out' }).getByRole('button', { name: /^Light/ }).focus()
  await h.settle()
  await page.keyboard.press('Enter')
  await h.settle()
  check(await page.evaluate(() => document.activeElement?.closest('[role=group]')?.textContent.includes('Kinetic')), 'taking a tile out by keyboard keeps focus in the space')
  await h.tile(/^Sound/)
  await h.tile(/^Thermal/)
  await h.tap('Check')
  check(await h.sees('Yes. Electrical energy goes in. Kinetic, sound and thermal energy come out.'), 'the fan is right')
  await h.tap(/^Next/)
  for (const tile of [/^Electrical/, /^Light/, /^Sound/, /^Thermal/]) await h.tile(tile)
  await h.settle()
  await h.button('Check').dblclick()
  check(await h.sees('Case closed'), 'the TV closes the case, and a double tap does not leave the page')
  await h.fits('scan: done')
  await h.shot('p9-done')
  await h.tap('Notebook')
  check(await h.sees('Chemical: apple, battery'), 'the notebook lists where each form was met')
  await page.keyboard.press('Escape')
  await h.link('Back to the library').click()
  check((await h.button(/Scan the Town/).getAttribute('aria-current')) === 'true', 'the library opens on Level 2 after coming back from it')
  check(await h.sees('Practising'), 'the library shows Scan the Town as practised (wrong tiles were picked)')
  check(h.problems.length === 0, `scan run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 10. Level 3, Waiting or Happening? -------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await h.level3()
  const level3 = await page.getByRole('list', { name: 'Activities' }).getByRole('link').evaluateAll((links) => links.map((a) => a.getAttribute('href')))
  check(level3[0] === '#/sort' && level3[1] === '#/ramp', 'Level 3 lists Waiting or Happening? first, then the Ramp Challenge')
  await h.link(/Waiting or Happening/).click()
  check(await h.sees('These four are all still. Tap one. What could it do if you let it go?'), 'Waiting or Happening? opens on the still things')
  await h.targets('sort: still things')
  await h.textSizes('sort: still things')
  await h.fits('sort: still things')
  const thing = async (name) => {
    await h.settle()
    await page.getByRole('group', { name: 'Things to let go' }).getByRole('button', { name }).click()
  }
  await thing(/^Ball up high/)
  check(await h.button('Let it roll').isDisabled(), '"Let it roll" waits for a prediction')
  await h.tap('Stay still for ever')
  await h.tap('Let it roll')
  check(await h.sees('It did not stay still. Up high, the ball was storing energy. Let go, it rolled down.'), 'a "nothing happens" guess is answered by what happened, not marked wrong')
  check((await page.evaluate(() => document.querySelector('[data-stored=ball]').getAttribute('data-done'))) === 'true', 'the ball takes its colour once let go')
  await h.fits('sort: stored energy card')
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().right)))
  for (const [name, guess, go] of [[/^Stretched band/, 'Fling the ball forward', 'Let the band go'], [/^Battery/, 'Light up the torch', 'Put it in the torch'], [/^Banana/, 'Help the detective run', 'Eat the banana']]) {
    await thing(name)
    await h.tap(guess)
    const before = await places()
    await h.tap(go)
    await h.settle()
    if (name.source.includes('Banana')) {
      // The guess buttons go once something is let go; the buttons on the right must not move.
      const after = await places()
      check(JSON.stringify(after.slice(-2)) === JSON.stringify(before.slice(-2)), 'letting the last thing go moves no button')
    }
  }
  check(await h.sees('All four were storing energy, waiting to make something happen. The word potential means just that: it could make something happen later.'), 'after all four, the guide explains the word potential')
  await page.waitForTimeout(5200)
  check((await page.evaluate(() => document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)) === 0, 'nothing on the bench is still moving after five seconds')
  await h.shot('p10-released')
  await h.tap(/^Next/)
  check(await h.sees('Each card says which energy to think about. Is it waiting, or happening now? Sort each card.'), '"Sort them" asks waiting or happening')
  await h.targets('sort: cards')
  await h.textSizes('sort: cards')
  await h.fits('sort: cards')
  const answer = async (name) => {
    await h.settle()
    await page.getByRole('group', { name: 'Where does it go?' }).getByRole('button', { name }).click()
  }
  await answer(/^Happening now/)
  check(await h.sees('Look again. Is anything moving or happening yet?'), 'a wrong pile gets a hint')
  check(await h.sees('Not this one'), 'the wrong pile is marked on its button')
  // Keyboard: the right answer disables both answers; focus must not fall to the page.
  await page.getByRole('group', { name: 'Where does it go?' }).getByRole('button', { name: /^Waiting/ }).focus()
  await h.settle()
  await page.keyboard.press('Enter')
  await h.settle()
  check(await page.evaluate(() => document.activeElement?.textContent?.includes('Next card')), 'after sorting from the keyboard, focus moves to Next card')
  const piles = ['happening', 'waiting', 'happening', 'waiting', 'happening', 'waiting', 'happening', 'happening', 'happening', 'happening']
  for (const [i, pile] of piles.entries()) {
    await h.tap('Next card')
    if (i === 4) {
      check(await page.getByTestId('particles-fast').isVisible(), 'the warm cup shows its particles jiggling')
      await answer(/^Waiting/)
      check(await h.sees('The cup is holding its warmth, but look closer: its particles are jiggling right now. This is already happening.'), 'the warm cup under Waiting gets the redirection')
    }
    await answer(pile === 'waiting' ? /^Waiting/ : /^Happening now/)
  }
  check(await h.sees('Case closed'), 'sorting every card closes the case')
  await h.fits('sort: done')
  await h.shot('p10-done')
  await h.tap('Notebook')
  check(await h.sees('Stored energy, waiting:'), 'the notebook shows both piles')
  await page.keyboard.press('Escape')
  await h.link('Back to the library').click()
  check((await h.button(/Unlock Hidden Energy/).getAttribute('aria-current')) === 'true', 'the library opens on Level 3 after coming back from it')
  check(await page.getByRole('link', { name: /Waiting or Happening/ }).textContent().then((t) => t.includes('Practising')), 'the library shows Waiting or Happening? as practised (wrong piles were picked)')
  check(h.problems.length === 0, `sort run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 11. Level 3, Elastic Launcher ----------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await h.level3()
  await h.link(/Elastic Launcher/).click()
  check(await h.sees('How much should you squash the spring so the car stops on the mat? Pick one, then let it go.'), 'Elastic Launcher opens on Launch')
  await h.targets('launcher: launch')
  await h.textSizes('launcher: launch')
  await h.fits('launcher: launch')
  check(await h.button('Let it go').isDisabled(), '"Let it go" waits for a squash')
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().left)))
  const before = await places()
  await h.tap('A little')
  check(JSON.stringify(await places()) === JSON.stringify(before), 'choosing a squash moves no button')
  for (const [squash, result] of [['A little', 'Too short. The car stopped before the mat. Try more squash.'], ['More', 'On the mat. That squash was just right.']]) {
    await h.tap(squash)
    await h.tap('Let it go')
    check(await page.getByText(result, { exact: true }).waitFor({ timeout: 5000 }).then(() => true, () => false), `${squash}: ${result}`)
  }
  await h.tap('A lot')
  await h.tap('Let it go')
  check(await page.getByText('You tried all three. Look closer to see why they went different distances.', { exact: true }).waitFor({ timeout: 5000 }).then(() => true, () => false), 'after all three, the guide points to Look closer')
  await page.waitForTimeout(5200)
  check((await page.evaluate(() => document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)) === 0, 'nothing is still moving five seconds after a launch')
  check(await h.sees('A lot: too far'), 'the tries card keeps each result')
  await h.shot('p11-launched')
  await h.tap('Look closer')
  await h.targets('launcher: look closer')
  await h.fits('launcher: look closer')
  const blocks = async (id) => page.evaluate((id) => document.querySelectorAll(`[data-testid=${id}] [data-block]`).length, id)
  check((await blocks('blocks-squashed')) === 3, 'the lens shows 3 stored blocks in the spring squashed a lot')
  await h.tap('Moving')
  check((await blocks('blocks-moving')) === 3, 'the same 3 blocks are moving with the car')
  await h.tap('Stopped')
  check((await blocks('blocks-stopped')) === 3, 'the same 3 blocks are warming when the car has stopped')
  await h.shot('p11-lens')
  await h.tap('Explain')
  await h.targets('launcher: explain')
  await h.textSizes('launcher: explain')
  const answers = (name) => h.settle().then(() => page.getByRole('group', { name: 'Answers' }).getByRole('button', { name }).click())
  await answers(/^Elastic potential/)
  await h.tap(/^Next question/)
  await answers('It was used up')
  check(await h.sees('Energy is never used up. It goes somewhere. What did the lens show when the car stopped?'), '"used up" is answered: energy is never used up')
  check(await h.sees('The car stopped. Where did its moving energy go?'), 'the question stays on screen during the hint')
  await answers(/^Into warming/)
  await h.tap(/^Next question/)
  await answers('More squash stored more energy')
  check(await h.sees('Case closed'), 'three right answers close the case')
  await h.fits('launcher: done')
  await h.shot('p11-done')
  await h.link('Back to the library').click()
  check(await page.getByRole('link', { name: /Elastic Launcher/ }).textContent().then((t) => t.includes('Practising')), 'the library shows the launcher as practised (one wrong answer)')
  check(h.problems.length === 0, `launcher run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 12. Level 3, Wind-up Toy -----------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await h.level3()
  await h.fits('library, level 3 with four activities')
  await h.link(/Wind-up Toy/).click()
  check(await h.sees('Turn the key to wind the robot: one, two or three turns. Then let it go.'), 'Wind-up Toy opens on Wind it')
  await h.targets('windup: wind it')
  await h.textSizes('windup: wind it')
  await h.fits('windup: wind it')
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom .controls > .controls button')].map((b) => Math.round(b.getBoundingClientRect().left)))
  const before = await places()
  await h.tap('Turn the key')
  check(await h.sees('Before you let go: what will the robot do?'), 'before the first go, the guide asks for a guess')
  check(await h.button('Let it go').isDisabled(), '"Let it go" waits for the guess')
  await h.fits('windup: guess card')
  await h.tap('Stay still')
  await h.tap('Let it go')
  check(await page.getByText('It did not stay still. Wound up, the robot was storing energy. Let go, it walked and whirred.', { exact: true }).waitFor({ timeout: 5000 }).then(() => true, () => false), 'a "stay still" guess is answered by what happened')
  check(JSON.stringify(await places()) === JSON.stringify(before), 'winding and letting go moves no button on the right')
  for (const turns of [2, 3]) {
    for (let i = 0; i < turns; i++) await h.tap('Turn the key')
    await h.tap('Let it go')
    await page.getByText(/^Two turns|^You tried one, two and three turns/).waitFor({ timeout: 6000 }).catch(() => {})
  }
  check(await page.getByText('You tried one, two and three turns. Look closer to see why they went different distances.', { exact: true }).waitFor({ timeout: 6000 }).then(() => true, () => false), 'after one, two and three turns, the guide points to Look closer')
  await page.waitForTimeout(5200)
  check((await page.evaluate(() => document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)) === 0, 'nothing is still moving five seconds after the robot stops')
  await h.shot('p12-walked')
  await h.tap('Look closer')
  await h.fits('windup: look closer')
  const blocks = (id) => page.evaluate((id) => document.querySelectorAll(`[data-testid=${id}] [data-block]`).length, id)
  check((await blocks('blocks-wound')) === 3, 'three turns: three blocks wound up')
  await h.tap('Walking')
  check((await blocks('blocks-walking')) === 3, 'the same three blocks while walking')
  await h.tap('Explain')
  await h.targets('windup: explain')
  const answers = (name) => h.settle().then(() => page.getByRole('group', { name: 'Answers' }).getByRole('button', { name }).click())
  await answers(/^Elastic potential/)
  await h.tap(/^Next question/)
  await answers(/^Kinetic/)
  await h.tap('Check')
  check(await h.sees('Right so far, but something else was happening. Listen as it walks.'), 'a missing sound tile is hinted')
  check(await h.sees('Something is missing'), 'the missing tile is marked on screen')
  await answers(/^Sound/)
  await h.tap('Check')
  await h.tap(/^Next question/)
  await answers('From nowhere: winding makes energy')
  check(await h.sees('Energy is never made from nothing. What turned the key?'), '"from nowhere" is answered: energy is never made from nothing')
  await answers('From your arm, and the food you ate')
  check(await h.sees('Case closed'), 'three right answers close the case')
  await h.fits('windup: done')
  await h.shot('p12-done')
  await h.link('Back to the library').click()
  check(await page.getByRole('link', { name: /Wind-up Toy/ }).textContent().then((t) => t.includes('Practising')), 'the library shows the Wind-up Toy as practised')
  check(h.problems.length === 0, `windup run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 13. Level 3, Battery and Torch ------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await h.level3()
  await h.fits('library, level 3 with five activities')
  await h.link(/Battery and Torch/).click()
  check(await h.sees('Make the torch shine. Tap a battery to put it in, then switch on.'), 'Battery and Torch opens on Make it shine')
  await h.targets('torch: make it shine')
  await h.textSizes('torch: make it shine')
  await h.fits('torch: make it shine')
  const battery = (name) => h.settle().then(() => page.getByRole('group', { name: 'Batteries' }).getByRole('button', { name }).click())
  await battery(/^Big/)
  check(await h.sees('That battery is too big. It will not go in.'), 'the big battery will not go in')
  await battery(/^Tiny/)
  check(await h.sees('It is in. Will the torch light up when you switch it on?'), 'with a battery in, the guide asks for a guess')
  check(await h.button('Switch on').isDisabled(), 'the switch waits for the guess')
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().left)))
  const before = await places()
  await h.tap('Yes, it will light')
  await h.tap('Switch on')
  check(await h.sees('It does not light. The tiny battery is too short to touch both ends, so nothing can flow.'), 'the tiny battery is too short: no light')
  check(JSON.stringify(await places()) === JSON.stringify(before), 'switching on moves no button')
  await battery(/^Medium/)
  await h.tap('No, it will not')
  await h.tap('Switch on')
  check(await h.sees('It does light up. The battery fits and touches both ends, so energy can flow to the bulb.'), 'the medium battery lights the torch, and a "no" guess is answered')
  check(await page.locator('[data-part=beam]').count() === 1, 'the torch shines')
  await h.tap('Switch off')
  check(await h.sees('Switched off. The battery is still storing energy, waiting.'), 'switched off, the battery is still storing energy')
  await h.shot('p13-shine')
  await h.tap('Look closer')
  await h.fits('torch: look closer')
  const blocks = (id) => page.evaluate((id) => document.querySelectorAll(`[data-testid=${id}] [data-block]`).length, id)
  check((await blocks('blocks-off')) === 3, 'three blocks stored in the battery')
  await h.tap('Along the wire')
  check((await blocks('blocks-wire')) === 3, 'the same three carried along the wire')
  await h.tap('At the bulb')
  check((await blocks('blocks-bulb')) === 3, 'the same three shining out of the bulb')
  await h.tap('Explain')
  await h.targets('torch: explain')
  await h.textSizes('torch: explain')
  for (const t of [/^Chemical/, /^Electrical/, /^Light/, /^Thermal/]) await h.tile(t)
  await h.fits('torch: chain filled')
  await h.tap('Check')
  check(await h.sees('Yes. Chemical energy stored in the battery, carried along the wire as electrical energy, out of the bulb as light, and a little thermal.'), 'the chain is right')
  await h.tap(/^Next/)
  await h.tap('Sending electrical energy to the bulb')
  check(await h.sees('Switched off, nothing flows along the wire. Where is the energy?'), '"sending electrical energy" is answered: nothing flows when off')
  await h.tap('Storing chemical energy, waiting')
  check(await h.sees('Case closed'), 'the right answer closes the case')
  await h.fits('torch: done')
  await h.shot('p13-done')
  await h.link('Back to the library').click()
  check(await page.getByRole('link', { name: /Battery and Torch/ }).textContent().then((t) => t.includes('Practising')), 'the library shows Battery and Torch as practised')
  check(h.problems.length === 0, `torch run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 14. Level 3, Fuel for the Detective -----------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await h.level3()
  await h.fits('library, level 3 with all six activities')
  check((await page.getByRole('list', { name: 'Coming soon' }).count()) === 0, 'every Level 3 activity is built')
  await h.link(/Fuel for the Detective/).click()
  check(await h.sees('The detective wants to run to the tree. Choose a snack for the detective to eat first.'), 'Fuel for the Detective opens on Fuel up')
  await h.targets('fuel: fuel up')
  await h.textSizes('fuel: fuel up')
  await h.fits('fuel: fuel up')
  check(await h.button('Run').isDisabled(), '"Run" waits for a snack')
  const snack = (name) => h.settle().then(() => page.getByRole('group', { name: 'Snacks' }).getByRole('button', { name }).click())
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().left)))
  const before = await places()
  for (const [name, food] of [[/^Banana/, 'banana'], [/^Sandwich/, 'sandwich'], [/^Apple/, 'apple']]) {
    await snack(name)
    await h.tap('Run')
    await page.waitForTimeout(2600)
    if (food !== 'apple') check(await h.sees(`The detective ran to the tree and got warm. The energy came from the ${food}.`), `after the ${food}, the detective runs to the tree`)
  }
  check(await h.sees('Every snack you tried did the same: food stores energy. Look closer to see where it went.'), 'every snack works the same, and the guide says so')
  check(JSON.stringify(await places()) === JSON.stringify(before), 'eating and running move no button')
  await page.waitForTimeout(5200)
  check((await page.evaluate(() => document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)) === 0, 'nothing is still moving five seconds after the run')
  await h.shot('p14-ran')
  await h.tap('Look closer')
  await h.fits('fuel: look closer')
  const blocks = (id) => page.evaluate((id) => document.querySelectorAll(`[data-testid=${id}] [data-block]`).length, id)
  check((await blocks('blocks-food')) === 3, 'three blocks stored in the snack')
  await h.tap('Running')
  check((await blocks('blocks-running')) === 3, 'the same three while running')
  await h.tap('At the tree')
  check((await blocks('blocks-tree')) === 3, 'the same three warming at the tree')
  await h.tap('Explain')
  await h.targets('fuel: explain')
  await h.textSizes('fuel: explain')
  for (const t of [/^Chemical/, /^Kinetic/, /^Thermal/]) await h.tile(t)
  await h.tap('Check')
  check(await h.sees('Yes. The body used some of the chemical energy stored in the food. It became kinetic energy and thermal energy as the detective ran.'), 'the chain is right')
  await h.tap(/^Next/)
  await h.tap('It was used up')
  check(await h.sees('Energy is never used up. Where did the lens show it at the tree?'), '"used up" is answered: energy is never used up')
  await h.tap('It became movement, then warming of the body and the air')
  check(await h.sees('Case closed'), 'the right answer closes the case')
  await h.fits('fuel: done')
  await h.shot('p14-done')
  await h.link('Back to the library').click()
  check(await page.getByRole('link', { name: /Fuel for the Detective/ }).textContent().then((t) => t.includes('Practising')), 'the library shows Fuel for the Detective as practised')
  check(h.problems.length === 0, `fuel run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 16. Level 4, Where Did It Go? -----------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: /Follow the Energy/ }).click()
  await h.fits('library, level 4')
  await h.link(/Where Did It Go/).click()
  check(await h.sees('One marble is rolling towards one that is still. Tap Go and watch.'), 'Where Did It Go? opens on the marbles')
  await h.targets('follow: marbles')
  await h.textSizes('follow: marbles')
  await h.fits('follow: marbles')
  const things = () => page.getByRole('group', { name: 'Things in the picture' }).getByRole('button')
  const tapThing = (i) => h.settle().then(() => things().nth(i).click())
  const order = ['marbles', 'kick', 'spoon', 'spoonBack', 'torch', 'bell', 'sun']
  const src = { marbles: 0, kick: 0, spoon: 0, spoonBack: 1, torch: 0, bell: 0, sun: 0 }
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().left)).join(' '))
  for (const [i, c] of order.entries()) {
    const before = await places()
    await h.tap('Go')
    await page.waitForTimeout(500)
    check(before === (await places()), `${c}: Go moves no button`)
    if (i === 0) {
      // Wrong way round first, to see the mark and the hint.
      await tapThing(1)
      await tapThing(0)
      check(await h.sees('Look again. Which marble was moving before they hit?'), 'an arrow the wrong way round gets a hint')
      check(await h.sees('Tap where the energy came from, then where it went.'), 'the instruction stays on screen during the hint')
    }
    await tapThing(src[c])
    await tapThing(1 - src[c])
    check((await page.locator('[data-part=arrow]').count()) === 1, `${c}: the arrow is drawn once it is the right way`)
    if (i === 3) await h.fits('follow: reversed spoon solved')
    if (i < order.length - 1) await h.tap(/^Next/)
  }
  await page.waitForTimeout(5200)
  check((await page.evaluate(() => document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)) === 0, 'nothing is still moving five seconds after the last case')
  check(await h.sees('Case closed'), 'seven arrows close the case')
  await h.fits('follow: done')
  await h.shot('p16-done')
  await h.link('Back to the library').click()
  check(await page.getByRole('link', { name: /Where Did It Go/ }).textContent().then((t) => t.includes('Practising')), 'the library shows Where Did It Go? as practised')
  check(h.problems.length === 0, `follow run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 17. Level 5, Shapeshifter Workshop -------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: /Energy Shapeshifter/ }).click()
  await h.fits('library, level 5')
  await h.link(/Shapeshifter Workshop/).click()
  check(await h.sees('You have electricity. Make light. Which machine will do it?'), 'Shapeshifter Workshop opens on the first job')
  await h.targets('shift: machines')
  await h.textSizes('shift: machines')
  await h.fits('shift: machines')
  const machine = (name) => h.settle().then(() => page.getByRole('group', { name: 'Machines' }).getByRole('button', { name }).click())
  await machine(/^Heater/)
  check(await h.sees('A heater changes electrical energy into warming. Try another machine.'), 'a wrong machine runs and says what it makes')
  for (const name of [/^Lamp/, /^Fan/, /^Speaker/, /^Heater/, /^Solar/]) {
    await machine(name)
    if (name.source !== '^Solar') await h.tap(/^Next/)
  }
  check(await h.sees('Yes. A solar panel changes light into electrical energy.'), 'the last job is the solar panel')
  await h.tap(/^Next/)
  await h.targets('shift: wanted')
  await h.fits('shift: wanted')
  const answer = (name) => h.settle().then(() => page.getByRole('group', { name: 'Answers' }).getByRole('button', { name }).click())
  await answer(/^Sound/)
  check(await h.sees('That happens too, but is it what you want here? Think about the job.'), 'an unwanted output is acknowledged, not called wrong')
  for (const name of [/^Kinetic/, /^Light/, /^Sound/]) {
    await answer(name)
    await h.tap(/^Next/)
  }
  check(await h.sees('Is this a transfer, a change of form, or both?'), 'the last step asks transfer, change or both')
  await h.targets('shift: which kind')
  for (const [i, name] of ['Transfer: it moves to another thing', 'Change: it becomes another form', 'Both', 'Both'].entries()) {
    await h.tap(name)
    if (i < 3) await h.tap(/^Next/)
  }
  check(await h.sees('Case closed'), 'twelve right answers close the case')
  await h.fits('shift: done')
  await h.shot('p17-done')
  await page.waitForTimeout(3200)
  check((await page.evaluate(() => document.querySelector('.stage').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length)) === 0, 'nothing is still moving a few seconds after the last answer')
  await h.link('Back to the library').click()
  check(await page.getByRole('link', { name: /Shapeshifter Workshop/ }).textContent().then((t) => t.includes('Practising')), 'the library shows the workshop as practised')
  check(h.problems.length === 0, `shift run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 18. Level 6, Chain Builder -------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: /Connect the Energy Chain/ }).click()
  await h.fits('library, level 6')
  await h.link(/Chain Builder/).click()
  check(await h.sees('Build the chain for the light we want from the lamp. Put the tiles in order, then check.'), 'Chain Builder opens on the lamp')
  await h.targets('chain: build')
  await h.textSizes('chain: build')
  await h.fits('chain: build')
  const space = (n) => h.settle().then(() => page.getByRole('group', { name: 'The chain' }).getByRole('button', { name: new RegExp(`^Space ${n}`) }).click())
  await h.tile(/^Light/)
  await h.tile(/^Electrical/)
  await h.tap('Check')
  check(await h.sees('Look again at the start. Where does the energy come from, or where is it stored?'), 'a chain in the wrong order gets a hint about its start')
  await space(2)
  await space(1)
  await h.tile(/^Electrical/)
  await h.tile(/^Light/)
  await h.tap('Check')
  check(await h.sees('Yes. Electrical energy along the wire, light from the lamp, and a little warming too.'), 'the lamp chain is right')
  const build = { fall: [/^Gravitational/, /^Kinetic/], torch: [/^Chemical/, /^Electrical/, /^Light/], drum: [/^Chemical/, /^Kinetic/, /^Sound/] }
  for (const tiles of Object.values(build)) {
    await h.tap(/^Next/)
    for (const t of tiles) await h.tile(t)
    await h.tap('Check')
  }
  await h.tap(/^Next/)
  check(await h.sees('One link is missing. Which energy goes in the gap?'), 'step 2 shows a missing link')
  await h.fits('chain: missing link')
  for (const [i, t] of [/^Electrical/, /^Chemical/, /^Kinetic/].entries()) {
    await h.tile(t)
    if (i < 2) await h.tap(/^Next/)
  }
  await h.tap(/^Next/)
  check(await h.sees('This chain is in the wrong order. Tap two tiles to swap them, then check.'), 'step 3 asks for a chain to be fixed')
  await h.targets('chain: fix it')
  // light, chemical, electrical -> chemical, electrical, light
  await space(1)
  await space(2)
  await space(2)
  await space(3)
  await h.tap('Check')
  check(await h.sees('Yes, fixed. Chemical, then electrical, then light.'), 'swapping two tiles twice fixes the torch chain')
  await h.tap(/^Next/)
  // electrical, light, kinetic -> kinetic, electrical, light
  await space(1)
  await space(3)
  await space(2)
  await space(3)
  await h.tap('Check')
  await h.tap(/^Next/)
  check(await h.sees('The mixer gives out three things at once. Fill all three branches, then check.'), 'step 4 is the branch')
  await h.fits('chain: branch')
  for (const t of [/^Sound/, /^Thermal/, /^Kinetic/]) await h.tile(t)
  await h.tap('Check')
  check(await h.sees('Case closed'), 'the branch closes the case')
  await h.fits('chain: done')
  await h.shot('p18-done')
  await h.link('Back to the library').click()
  check(await page.getByRole('link', { name: /Chain Builder/ }).textContent().then((t) => t.includes('Practising')), 'the library shows Chain Builder as practised')
  check(h.problems.length === 0, `chain run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 19. Steps look tappable, every step has its own address, and the lesson links page ---------------
{
  // The same list as ACTIVITY_STEPS in src/lib/route.ts.
  const STEPS = {
    evidence: ['try', 'find', 'say'],
    kitchen: ['try', 'find', 'say'],
    scan: ['scan', 'name', 'all'],
    sort: ['release', 'sort'],
    ramp: ['predict', 'test', 'lens', 'explain'],
    launcher: ['launch', 'lens', 'explain'],
    windup: ['wind', 'lens', 'explain'],
    torch: ['shine', 'lens', 'explain'],
    fuel: ['fuel', 'lens', 'explain'],
    follow: ['moving', 'heating', 'carried', 'new'],
    shift: ['machine', 'main', 'which'],
    chain: ['build', 'gap', 'fix', 'branch'],
    car: ['roll', 'tokens', 'floors', 'explain'],
    tokens: ['slow', 'fan', 'fans', 'explain'],
    town: ['town', 'fix'],
    festival: ['lights', 'music', 'ride', 'festival'],
  }
  const h = await open()
  const { page } = h
  for (const [activity, steps] of Object.entries(STEPS)) {
    for (const [i, step] of steps.entries()) {
      await page.goto(`${base}#/${activity}/${step}`)
      const pills = page.getByRole('list', { name: 'Steps' }).getByRole('button')
      await pills.first().waitFor()
      await page.waitForTimeout(150)
      const ok = (await pills.count()) === steps.length && (await pills.nth(i).getAttribute('aria-current')) === 'step'
      check(ok, `#/${activity}/${step} opens on step ${i + 1}`)
    }
    await h.fits(`${activity}: header with raised steps`)
    // A step not yet opened is drawn with the raised edge every other button has, so it reads as tappable.
    const edge = await page.getByRole('list', { name: 'Steps' }).getByRole('button').first().evaluate((el) => getComputedStyle(el).boxShadow)
    check(edge !== 'none', `${activity}: the steps have a raised edge like other buttons`)
  }
  check(h.problems.length === 0, `step links: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}
{
  const h = await open()
  const { page } = h
  const grown = h.button(/Grown-ups/)
  const box = await grown.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(1700)
  await page.mouse.up()
  await h.link('Open lesson links').click()
  const opened = await page.getByRole('heading', { level: 1, name: 'Lesson links' }).waitFor({ timeout: 2000 }).then(() => true, () => false)
  check(opened, 'the grown-ups panel opens the lesson links page')
  await h.fits('lesson links')
  await h.targets('lesson links')
  await h.textSizes('lesson links')
  check((await page.getByRole('link', { name: /^\d / }).count()) === 52, 'lesson links lists all 52 steps')
  // From the keyboard: focus a step link and press Enter.
  await page.getByRole('list', { name: 'Chain Builder' }).getByRole('link', { name: '3 Fix it' }).focus()
  await page.keyboard.press('Enter')
  check(await h.sees('This chain is in the wrong order. Tap two tiles to swap them, then check.'), 'a lesson link opens Chain Builder on Fix it, from the keyboard')
  await page.goto(`${base}#/lessons`)
  await h.link('Back to the activity library').click()
  const back = await page.getByRole('button', { name: /^Grown-ups/ }).waitFor({ timeout: 2000 }).then(() => true, () => false)
  check(back, 'lesson links has a way back to the library')
  check(h.problems.length === 0, `lesson links: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 20. Level 7, The Stopped Car ---------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  const press = (name) => h.settle().then(() => page.getByRole('button', { name, exact: true }).click())
  const answer = (question, name) => h.settle().then(() => page.getByRole('group', { name: question }).getByRole('button', { name, exact: true }).click())
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().left)).join(','))
  await page.getByRole('button', { name: /The Missing Energy Mystery/ }).click()
  await h.fits('library, level 7')
  await h.link(/The Stopped Car/).click()
  check(await h.sees("A note in the case file says the car's energy vanished when it stopped. Push the car and watch."), 'The Stopped Car opens on the case file and the push')
  await h.targets('car: roll')
  await h.textSizes('car: roll')
  await h.fits('car: roll')
  const before = await places()
  await press('Push')
  await page.waitForTimeout(3600)
  check(await h.sees('The car slowed down and stopped. Look for clues: check the wheels, check the floor, and listen.'), 'after the push the car stops and the clues open')
  for (const c of ['Check wheels', 'Check floor', 'Listen']) await press(c)
  check(await h.sees('Wheels: a tiny bit warmer'), 'a clue found is written on the scene')
  check(before === (await places()), 'car: no bottom button moves once the clues are ticked')
  await press('Tokens')
  await press('Push')
  await page.waitForTimeout(4100)
  const counts = await page.evaluate(() => [...document.querySelectorAll('[data-box]')].map((b) => `${b.dataset.box}:${b.dataset.count}`).join(' '))
  check(counts === 'kinetic:0 thermal:8 sound:2', `after the roll the tokens are 0, 8 and 2 (${counts})`)
  await h.fits('car: tokens')
  await h.targets('car: tokens')
  await answer('How many tokens are still in Moving?', '10')
  check(await h.sees('Not this one'), 'a wrong count is marked at the answer')
  await answer('How many tokens are still in Moving?', '0')
  await answer('How many tokens are there altogether?', '10')
  check(await h.sees('Yes, still ten. Eight went into warming and two into sound. Every token is still here.'), 'counting all ten tokens is right')
  await press('Two floors')
  await press('Carpet')
  await press('Push both')
  await page.waitForTimeout(4100)
  const lanes = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-lane]')].map((l) => [l.dataset.lane, Number(l.dataset.distance)])))
  check(lanes.carpet < lanes.smooth / 2, `the car on the carpet stops much sooner (${lanes.carpet} against ${lanes.smooth})`)
  await h.fits('car: two floors')
  await h.targets('car: two floors')
  check(!(await page.getByText('Why did the car on the carpet stop sooner?').count()), 'two floors: the why question is not shown before what was noticed')
  await answer('Which car stopped sooner?', 'Carpet')
  await answer('Why did the car on the carpet stop sooner?', 'The carpet rubs more')
  await press('Explain')
  await h.settle()
  await page.getByRole('group', { name: 'Answers' }).getByRole('button', { name: /^Kinetic/ }).click()
  await press('Next')
  await press('Into warming and sound')
  await press('Next')
  await press('No. It went into warming and sound.')
  check(await h.sees('Case closed'), 'explaining where the energy went closes the case')
  await h.fits('car: done')
  await h.shot('p20-done')
  await h.link('Back to the library').click()
  const card = await page.getByRole('link', { name: /The Stopped Car/ }).textContent()
  check(card.includes('Practising'), 'the library shows The Stopped Car as practised after a wrong count')
  check(h.problems.length === 0, `car run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 21. Level 7, Ten Tokens ---------------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  const press = (name) => h.settle().then(() => page.getByRole('button', { name, exact: true }).click())
  const answer = (question, name) => h.settle().then(() => page.getByRole('group', { name: question }).getByRole('button', { name, exact: true }).click())
  const counts = () => page.evaluate(() => [...document.querySelectorAll('[data-box]')].map((b) => `${b.dataset.box}:${b.dataset.count}`).join(' '))
  await page.getByRole('button', { name: /The Missing Energy Mystery/ }).click()
  await h.link(/Ten Tokens/).click()
  check(await h.sees('A swing is moving. Where will its ten tokens go as it slows down? Pick every box you think, then watch.'), 'Ten Tokens opens on the swing and a guess')
  await h.targets('tokens: slowing down')
  await h.textSizes('tokens: slowing down')
  await h.fits('tokens: slowing down')
  const expected = { swing: 'start:0 thermal:9 sound:1', bell: 'start:0 thermal:3 sound:7', ball: 'start:0 thermal:7 sound:3' }
  for (const [c, want] of Object.entries(expected)) {
    await press('Warming')
    await press('Watch')
    await page.waitForTimeout(4900)
    const got = await counts()
    check(got === want, `${c}: all ten tokens land where the model says (${got})`)
    await press('Next')
  }
  check(await h.sees('A fan gets ten tokens of electrical energy. Switch it on for a moment and watch where they go.'), 'Next after the third case goes on to the fan')
  await press('Switch on')
  await page.waitForTimeout(4900)
  await h.fits('tokens: the fan')
  await h.targets('tokens: the fan')
  await answer('How many tokens went into moving air?', '7')
  await answer('Which part do we want from a fan?', 'Moving air')
  await answer('How many tokens are there altogether now?', '10')
  check(await h.sees('Yes, still ten. Every token went somewhere.'), 'the fan still has all ten tokens')
  await press('Two fans')
  await press('Switch both on')
  await page.waitForTimeout(4900)
  const fans = await page.evaluate(() => [...document.querySelectorAll('[data-fan]')].map((f) => [...f.querySelectorAll('[data-box]')].map((b) => b.dataset.count).join('/')).join(' '))
  check(fans === '0/7/2/1 0/4/4/2', `the two fans end at 7, 2, 1 and 4, 4, 2 (${fans})`)
  await h.fits('tokens: two fans')
  await h.targets('tokens: two fans')
  await answer('Which fan sent more tokens to moving air?', 'Fan A')
  await answer('Which fan is better for cooling you down?', 'Fan A')
  await press('Explain')
  await press('Into sound and warming')
  await press('Next')
  await press('10')
  await press('Next')
  await press('It slows down and warms the room a tiny bit')
  check(await h.sees('Case closed'), 'Ten Tokens closes once every step is done')
  await h.fits('tokens: done')
  await h.link('Back to the library').click()
  const card = await page.getByRole('link', { name: /Ten Tokens/ }).textContent()
  check(card.includes('Can do alone'), 'the library shows Ten Tokens as done alone')
  check(h.problems.length === 0, `tokens run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 22. Every button a screen reader meets has a name; answering alone never closes a case -----------
{
  const h = await open()
  const { page } = h
  for (const hash of ['#/ramp', '#/kitchen/say', '#/sort', '#/car', '#/tokens']) {
    await page.goto(base + hash)
    await page.waitForTimeout(600)
    const snap = await page.locator('body').ariaSnapshot()
    const unnamed = snap.split('\n').filter((l) => /- button\s*(\[|$)/.test(l.trim()) || /- button ""/.test(l))
    check(unnamed.length === 0, `${hash}: every button in the accessibility tree has a name${unnamed.length ? ' — ' + unnamed.join(' | ') : ''}`)
  }
  // A lesson link straight to Say, answered right, is not a closed case: the clues were never found.
  await page.goto(base + '#/kitchen/say')
  await page.waitForTimeout(600)
  await h.fits('kitchen: say, question beside its answers')
  await h.targets('kitchen: say')
  await h.tap('Yes. Light is evidence of energy.')
  await h.tap('Check')
  check(await h.sees('Nearly there. Find all five kinds of clue in step 2 to close the case.'), 'answering Say alone does not close the hunt, and says what is left')
  check(!(await page.getByText('Case closed').count()), 'no "Case closed" without the hunt')
  await h.tap('Find it')
  check(await page.getByRole('list', { name: 'Steps' }).getByRole('button', { name: '2 Find it' }).getAttribute('aria-current') === 'step', 'the Nearly note offers the step that is left')
  check(h.problems.length === 0, `closing rules: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 23. Level 8, Spark Town ---------------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  const press = (name) => h.settle().then(() => page.getByRole('button', { name, exact: true }).click())
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().left)).join(','))
  await page.getByRole('button', { name: /Power the Town/ }).click()
  await h.fits('library, level 8')
  check(!(await page.getByText('More levels are coming soon.').count()), 'with every level built, the library promises no more')
  await h.link(/Spark Town/).click()
  check(await h.sees('Spark Town needs help. Tap a place that needs fixing.'), 'Spark Town opens on its map')
  await h.targets('town: map')
  await h.textSizes('town: map')
  await h.fits('town: map')
  await press('Next job')
  check(await h.sees('The playground sign should glow in the daytime, and no wire reaches it. Choose an energy source and a device, then try it.'), 'Next job opens the first job')
  await h.targets('town: fix')
  await h.fits('town: fix')
  const before = await places()
  await press('Wall socket')
  await press('Electric fan')
  await press('Try it')
  await page.waitForTimeout(2300)
  check(await h.sees('The fan gives out moving air. Is that what this job needs?'), 'a wrong device says what it gives out')
  check(await h.sees('Not this one'), 'the wrong choice is marked where it is')
  await press('Lamp')
  await press('Try it')
  await page.waitForTimeout(2300)
  check(await h.sees('No wire reaches the sign, so a socket cannot power it.'), 'a wrong source says why it cannot work here')
  await press('Solar panel')
  await press('Try it')
  await page.waitForTimeout(2300)
  check(await h.sees('It works. The sign glows, with no wire from the town. Which chain shows how?'), 'a pair that works fixes the job')
  check((await page.locator('[data-place=sign]').getAttribute('data-working')) === 'true', 'the sign is drawn working')
  check(before === (await places()), 'town: no bottom button moves through a job')
  await h.fits('town: chain question')
  await h.targets('town: chain question')
  await page.getByRole('button', { name: 'Light, then Electrical, then Light' }).click()
  check(await h.sees('Yes. Light from the sun, electrical energy along the wire, light from the sign.'), 'the right chain is read back')
  const pairs = [['Battery', 'Torch'], ['Battery', 'Electric bell'], ['Wind turbine', 'Electric pump'], ['Ball on a ramp', 'Toy cart'], ['Wall socket', 'Electric fan'], ['High water tank', 'Turbine and generator']]
  for (const [source, device] of pairs) {
    await press('Next job')
    await press(source)
    await press(device)
    await press('Try it')
    await page.waitForTimeout(2300)
    // Find the right chain by trying each in turn, as a child might.
    for (let i = 0; i < 3; i++) {
      const done = await page.locator('.town-chain--right').count()
      if (done) break
      await h.settle()
      await page.locator('.town-chain').nth(i).click()
    }
    check((await page.locator('.town-chain--right').count()) === 1, `${device}: the job works and its chain is found`)
  }
  await press('Next job')
  check(await h.sees('Case closed. Spark Town works. You chose energy sources and devices, and read their energy chains.') || (await h.sees('Every job in Spark Town is done. The whole town works.')), 'all seven jobs done closes the case')
  check((await page.locator('[data-working=true]').count()) === 7, 'every place on the map is drawn working')
  await h.fits('town: done')
  await h.shot('p23-town')
  check(h.problems.length === 0, `town run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 23b. Level 8, The Town Festival --------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  const press = (name) => h.settle().then(() => page.getByRole('button', { name, exact: true }).click())
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().left)).join(','))
  const outputs = () => page.getByRole('group', { name: 'What comes out? Pick every one.' })
  await page.getByRole('button', { name: /Power the Town/ }).click()
  await h.link(/The Town Festival/).click()
  check(await h.sees('The festival lights hang across the green. The green is far from the town hall, and the flags hang still. Choose an energy source, then try it.'), 'the festival opens on the lights')
  await h.targets('festival: lights')
  await h.textSizes('festival: lights')
  await h.fits('festival: lights')
  const before = await places()
  await press('Wall socket')
  await press('Try it')
  check(await h.sees('The socket is in the town hall, and no wire reaches the green.'), 'a source that is not there says why, at once')
  check(await h.sees('Not this one'), 'the wrong source is marked where it is')
  const run = async (source, outs, chain) => {
    await press(source)
    await press('Try it')
    await page.waitForTimeout(2600)
    for (const o of outs) await h.settle().then(() => outputs().getByRole('button', { name: o, exact: true }).click())
    await press('Check')
    await press(chain)
  }
  await press('Battery pack')
  await press('Try it')
  await page.waitForTimeout(2600)
  check((await page.locator('[data-part=bulb][data-lit=true]').count()) === 5, 'the battery lights every bulb')
  await h.settle().then(() => outputs().getByRole('button', { name: 'Light', exact: true }).click())
  await press('Check')
  check(await h.sees('Something else comes out too. Look at the wavy lines above the bulbs.'), 'the warming that comes out too is asked for')
  await h.settle().then(() => outputs().getByRole('button', { name: 'Thermal', exact: true }).click())
  await press('Check')
  await h.fits('festival: chain question')
  await h.targets('festival: chain question')
  check(before === (await places()), 'festival: no bottom button moves through a station')
  await press('Chemical, then Electrical, then Light')
  check(await h.sees('Yes. Chemical energy in the battery, electrical energy along the wire, light from the bulbs. The lights are ready.'), 'the right chain makes the lights ready')
  await press('Next')
  await run('Wall socket', ['Sound', 'Thermal'], 'Electrical, then Sound')
  check(await h.sees('Yes. Electrical energy from the socket, sound from the speaker. The music is ready.'), 'the music is ready')
  await h.fits('festival: music')
  await press('Next')
  await run('Your push', ['Kinetic', 'Sound', 'Thermal'], 'Chemical, then Kinetic')
  check(await h.sees('Yes. Chemical energy from the food you ate, kinetic energy as the roundabout turns. The ride is ready.'), 'the ride is ready')
  await press('Next')
  check(await h.sees('Everything is ready. Tap Start the festival.'), 'with all three ready, the festival can start')
  await h.targets('festival: the green')
  await h.fits('festival: the green')
  await press('Start the festival')
  await page.getByRole('dialog', { name: 'Energy Detective' }).waitFor({ timeout: 7000 })
  check(await page.getByRole('dialog').getByText('Energy moves from one thing to another.').isVisible(), 'the title comes with what was found out')
  await h.fits('festival: the title')
  await page.keyboard.press('Escape')
  check(await h.sees('Case closed. The festival is running, and you are an Energy Detective. Here is what you found out.'), 'the case closes with the festival')
  check(await page.getByRole('button', { name: 'What you found out' }).isVisible(), 'what was found out can be opened again')
  await h.shot('p23b-festival')
  check(h.problems.length === 0, `festival run: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 23c. The festival, keyboard only: focus never drops to the page ----------------------------------------
{
  const h = await open()
  const { page } = h
  await page.goto(base + '#/festival/music')
  await page.waitForTimeout(700)
  const focused = () => page.evaluate(() => (document.activeElement === document.body ? '' : (document.activeElement.getAttribute('aria-label') ?? document.activeElement.textContent).trim()))
  const tabTo = async (pattern) => {
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab')
      if (pattern.test(await focused())) return true
    }
    return false
  }
  await h.settle()
  check(await tabTo(/Wall socket/), 'keyboard reaches a source')
  await page.keyboard.press('Enter')
  check(await tabTo(/Try it/), 'keyboard reaches Try it')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(2700)
  check((await focused()) !== '', 'after a station runs, focus is still on a control')
  check(await tabTo(/^Sound$/), 'keyboard reaches a tile')
  await page.keyboard.press('Enter')
  check(await tabTo(/^Thermal$/), 'keyboard reaches another tile')
  await page.keyboard.press('Enter')
  check(await tabTo(/^Check$/), 'keyboard reaches Check')
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  check((await focused()) !== '', 'after Check, focus does not drop to the page')
  check(await h.sees('Yes. Sound, the job we want, and a little warming too. Which chain shows how it works?'), 'the outputs can be found from the keyboard')
  // The ending: Start, the title opening by itself as the festival ends, and closing it with Escape.
  await page.evaluate(() => localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, festival: { ready: ['lights', 'music', 'ride'], completed: false, clean: false } })))
  await page.goto(base + '#/festival/festival')
  await page.reload()
  await page.waitForTimeout(700)
  await h.settle()
  check(await tabTo(/Start the festival/), 'keyboard reaches Start the festival')
  await page.keyboard.press('Enter')
  await page.getByRole('dialog', { name: 'Energy Detective' }).waitFor({ timeout: 7000 })
  await page.waitForTimeout(200)
  check(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog'))), 'when the title opens, focus is inside it')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  check((await page.getByRole('dialog').count()) === 0, 'Escape closes the title')
  check((await focused()) !== '', 'after the title closes, focus is on a control, not the page')
  check(await tabTo(/Back to the library/), 'keyboard reaches Back to the library after the festival')
  await h.close()
}

// 24. A running fan keeps turning; Calm stops it ------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await page.goto(base + '#/scan/all')
  await page.waitForTimeout(600)
  const angle = () => page.evaluate(() => getComputedStyle(document.querySelector('.fan-spin')).transform)
  await page.waitForTimeout(6000)
  const a = await angle()
  await page.waitForTimeout(170)
  check(a !== (await angle()), 'a running fan is still turning after six seconds')
  await page.evaluate(() => localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, motion: 'calm' })))
  await page.reload()
  await page.waitForTimeout(600)
  check((await page.evaluate(() => getComputedStyle(document.querySelector('.fan-spin')).animationName)) === 'none', 'Calm stops the fan')
  await h.close()
}

// 25. Credits ----------------------------------------------------------------------------------------
{
  const h = await open()
  const { page } = h
  await h.link('Credits').click()
  check(await h.sees('Energy Detectives was made by Navnit.'), 'the library opens the credits')
  check(await h.sees('Atkinson Hyperlegible, by the Braille Institute of America. SIL Open Font License 1.1.'), 'the credits name the fonts and their licence')
  await h.fits('credits')
  await h.targets('credits')
  await h.textSizes('credits')
  await h.link('Back to the activity library').click()
  const back = await page.getByRole('link', { name: 'Credits' }).waitFor({ timeout: 2000 }).then(() => true, () => false)
  check(back, 'the credits lead back to the library')
  await h.close()
}

// 15. Buttons stay put when Look closer becomes the next thing to do ------------------------------
{
  const h = await open()
  const { page } = h
  const places = () => page.evaluate(() => [...document.querySelectorAll('.activity__bottom button')].map((b) => Math.round(b.getBoundingClientRect().left)).join(' '))
  for (const [hash, saved] of [
    ['#/launcher', { launcher: { tried: ['little', 'more', 'lot'], completed: false, clean: false } }],
    ['#/windup', { windup: { tried: [1, 2, 3], completed: false, clean: false } }],
    ['#/torch', { torch: { tried: ['medium'], completed: false, clean: false } }],
    ['#/fuel', { fuel: { tried: ['banana'], completed: false, clean: false } }],
  ]) {
    await page.goto(base + hash)
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await page.waitForTimeout(500)
    const fresh = await places()
    await page.evaluate((s) => localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, ...s })), saved)
    await page.reload()
    await page.waitForTimeout(500)
    check(fresh === (await places()), `${hash.slice(2)}: no button moves once Look closer is highlighted`)
  }
  await h.close()
}

// 26. Between visits: a slip is remembered, and a closed case can be played again -------------------
{
  const h = await open()
  const { page } = h
  const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('energy-detectives')))
  const visit = async (hash, saved) => {
    await page.goto(base + hash)
    if (saved) await page.evaluate((s) => localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, ...s })), saved)
    await page.reload()
    await h.settle()
  }
  const onGuide = () => page.evaluate(() => Boolean(document.activeElement?.closest('.activity__guide')))
  const done = { completed: true, clean: false }
  const finished = {
    scan: { scanned: ['lamp', 'speaker', 'water', 'charger', 'apple', 'battery', 'car'], named: ['football', 'torch', 'bell', 'soup', 'circuit', 'sandwich'], solved: ['fan', 'tv'], ...done },
    sort: { released: ['ball', 'band', 'battery', 'banana'], sorted: ['raised-ball', 'rolling-ball', 'battery', 'lamp', 'banana', 'warm-cup', 'band', 'bell', 'fan', 'cold-drink', 'hands'], ...done },
    launcher: { tried: ['little', 'more', 'lot'], ...done },
    windup: { tried: [1, 2, 3], ...done },
    follow: { solved: ['marbles', 'kick', 'spoon', 'spoonBack', 'torch', 'bell', 'sun'], ...done },
    shift: { done: ['machine:light', 'machine:move', 'machine:sound', 'machine:warm', 'machine:charge', 'main:fan', 'main:lamp', 'main:speaker', 'which:spoon', 'which:fall', 'which:kick', 'which:torch'], ...done },
    chain: { done: ['lamp', 'fall', 'torch', 'drum', 'torchGap', 'drumGap', 'solarGap', 'torchFix', 'windFix', 'mixer'], ...done },
    car: { found: ['wheels', 'floor', 'sound'], rolled: true, counted: true, floors: true, ...done },
    tokens: { watched: ['swing', 'bell', 'ball'], fan: true, fans: true, ...done },
    town: { fixed: ['sign:solar', 'torch:battery', 'bell:socket', 'pump:wind', 'cart:spring', 'cool:socket', 'village:tank'], ...done },
    festival: { ready: ['lights', 'music', 'ride'], ...done },
  }
  for (const name of Object.keys(finished)) {
    await visit(`#/${name}`, finished)
    const again = h.button('Play again')
    // Some open on the closed case; in the others it is on the last step.
    if (!(await again.count())) await page.locator('.pills button').last().click()
    await again.waitFor({ timeout: 3000 })
    await h.fits(`${name}: closed case`)
    await h.targets(`${name}: closed case`)
    await h.shot(`p26-${name}`)
    const before = JSON.stringify((await kept())[name])
    await h.settle()
    // From the keyboard, as well as by tapping: the button goes away, and focus must not go with it.
    await again.focus()
    await page.keyboard.press('Enter')
    await h.settle()
    check((await again.count()) === 0 && (await onGuide()), `${name}: Play again starts the case again, with focus on the guide's line`)
    check(JSON.stringify((await kept())[name]) === before, `${name}: a replay left halfway loses nothing`)
  }

  await visit('#/chain', { chain: { ...finished.chain, done: finished.chain.done.slice(0, -1), completed: false } })
  for (const t of [/^Light/, /^Thermal/, /^Kinetic/]) await h.tile(t)
  await h.tap('Check')
  await visit('#/chain')
  for (const t of [/^Sound/, /^Thermal/, /^Kinetic/]) await h.tile(t)
  // A double tap on the last answer must not start the case again.
  await h.settle()
  await h.button('Check').dblclick()
  check(await h.sees('Case closed'), 'a double tap on the last answer stays on the closed case')
  await h.link('Back to the library').click()
  const card = page.getByRole('link', { name: /Chain Builder/ })
  check((await card.textContent()).includes('Practising'), 'a mistake is still remembered after leaving and coming back')
  check(!(await card.textContent()).includes('Try this next'), '"Try this next" moves on from a finished activity')
  await visit('#/chain/fix')
  check(await h.sees('This chain is in the wrong order. Tap two tiles to swap them, then check.'), 'a lesson link opens its step on a device that has finished the activity')
  check(h.problems.length === 0, `between visits: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

// 27. A wrong answer keeps the question, a choice moves nothing, and nothing covers the words.
{
  const h = await open()
  const { page } = h
  const visit = async (hash, saved = {}) => {
    await page.goto(base + hash)
    await page.evaluate((s) => localStorage.setItem('energy-detectives', JSON.stringify({ v: 1, sounds: 'off', readAloud: 'ask', ...s })), saved)
    await page.reload()
    await h.settle()
  }
  const places = (sel) => page.locator(sel).evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width].map(Math.round).join() }).join(' '))
  /** Presses each button of a row in turn; none of the row's buttons may move or change width. */
  const holdsStill = async (sel, what) => {
    const before = await places(sel)
    let same = true
    for (let i = 0; i < (await page.locator(sel).count()); i++) {
      await page.locator(sel).nth(i).click()
      await page.waitForTimeout(80)
      if ((await places(sel)) !== before) same = false
    }
    check(same, `${what}: choosing one moves none of them`)
  }
  /** The words of every tile and space fit inside it. */
  const wordsFit = async (what) => {
    const out = await page.evaluate(() =>
      [...document.querySelectorAll('.tile, .answer, .chunky, .name__question')].filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim().slice(0, 40)))
    check(out.length === 0, `${what}: the words fit${out.length ? ' — spilling: ' + out.join('; ') : ''}`)
  }
  /** A mark may touch the edge of a button or tile, never its words or the next question's. */
  const wordsClear = async (what) => {
    // Measured on the letters themselves, not their boxes: a mark may touch a tile's edge, never its words.
    const covered = await page.evaluate(() => {
      const marks = [...document.querySelectorAll('.mark--wrong')]
      const words = document.createTreeWalker(document.querySelector('.activity'), NodeFilter.SHOW_TEXT)
      const hit = []
      while (words.nextNode()) {
        const node = words.currentNode
        if (!node.textContent.trim() || node.parentElement.closest('.mark, .visually-hidden, .activity__guide')) continue
        const range = document.createRange()
        range.selectNodeContents(node)
        for (const r of range.getClientRects())
          for (const m of marks) {
            const b = m.getBoundingClientRect()
            // The top 4 px of a line's box are empty; the tails of g and y reach almost to its bottom.
            if (r.left < b.right && r.right > b.left && r.top + 4 < b.bottom && r.bottom - 1 > b.top) hit.push(node.textContent.trim())
          }
      }
      return hit
    })
    check(covered.length === 0, `${what}: no mark covers any words${covered.length ? ' — covered: ' + covered.join('; ') : ''}`)
  }
  /** Nothing in the middle of the screen reaches under the bottom bar. */
  const aboveBar = async (what) => {
    const under = await page.evaluate(() => {
      const top = document.querySelector('.activity__bottom').getBoundingClientRect().top
      return [...document.querySelectorAll('.explain *, .activity__scene button, .activity__scene p, .activity__scene .mark')].filter((e) => e instanceof HTMLElement && e.textContent.trim() && e.getClientRects().length && e.getBoundingClientRect().bottom > top + 1).map((e) => e.textContent.trim().slice(0, 40))
    })
    check(under.length === 0, `${what}: all of it is above the bottom bar${under.length ? ' — under it: ' + under.slice(0, 3).join('; ') : ''}`)
  }

  for (let n = 0; n < 7; n++) {
    await visit('#/town')
    await page.locator('.town-spot').nth(n).click()
    await h.settle()
    await holdsStill('.town-row__options button', `Spark Town, job ${n + 1}`)
    const lines = await page.locator('.town-row__options').evaluateAll((rows) => rows.map((r) => new Set([...r.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().top))).size))
    check(lines.every((k) => k === 1), `Spark Town, job ${n + 1}: each row of choices is one line (${lines.join()})`)
  }
  await h.tap('High water tank')
  await h.tap('Turbine and generator')
  await h.tap('Try it')
  await page.locator('.town-chain').first().waitFor({ timeout: 8000 })
  await aboveBar('Spark Town, the village: three chains to choose from')
  await h.shot('p27-village')
  for (const s of ['lights', 'music', 'ride']) {
    await visit(`#/festival/${s}`)
    await holdsStill('.festival-source', `festival, ${s}`)
  }
  await visit('#/tokens/slow')
  await holdsStill('.tokens-answers button', 'Ten Tokens, the guess')
  const ticks = await page.locator('.tokens-answers svg').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))
  check(ticks.length === 3 && ticks.every((w) => w >= 18), `Ten Tokens: what was guessed shows its tick (${ticks.join()})`)
  await h.shot('p27-tokens')
  await visit('#/car/floors')
  await holdsStill('.car-answers button', 'The Stopped Car, the guess')

  // Each round of Chain Builder with its longest tiles in place, then a wrong check.
  const wrong = [
    ['#/chain/build', {}, [/^Gravitational/, /^Chemical/], 'a chain to build'],
    ['#/chain/build', { chain: { done: ['lamp', 'fall'], completed: false, clean: false } }, [/^Gravitational/, /^Chemical/, /^Electrical/], 'a chain of three'],
    ['#/chain/gap', {}, [/^Gravitational/], 'a missing link'],
    ['#/chain/fix', {}, [], 'a chain to fix'],
    ['#/chain/branch', {}, [/^Chemical/, /^Light/, /^Kinetic/], 'a branch'],
    ['#/torch/explain', {}, [/^Light/, /^Electrical/, /^Sound/], 'the torch chain'],
    ['#/fuel/explain', {}, [/^Light/, /^Kinetic/], 'the snack chain'],
    ['#/scan/all', {}, [/^Electrical/, /^Kinetic/, /^Sound/], 'the fan'],
    ['#/scan/all', {}, [/^Electrical/, /^Kinetic/, /^Sound/, /^Light/], 'the fan, with three tiles out'],
    ['#/ramp/explain', {}, [/^Chemical/, /^Thermal/, /^Sound/, /^Light/], "the ball's story"],
    ['#/ramp/demo', {}, [/^Chemical/, /^Thermal/, /^Sound/, /^Light/], "the ball's story, teacher demo"],
  ]
  for (const [hash, saved, tiles, what] of wrong) {
    await visit(hash, saved)
    if (hash.endsWith('demo')) await h.tap('4 Explain')
    const asked = await page.locator('.name__question').first().textContent()
    for (const t of tiles) await h.tile(t)
    if (await h.button('Check').count()) await h.tap('Check')
    await page.waitForTimeout(150)
    check((await page.locator('.name__question').first().textContent()) === asked && (await page.locator('.guide__text').textContent()) !== asked, `${what}: the question stays when the guide gives a hint`)
    await wordsFit(what)
    await aboveBar(what)
    const clash = await page.evaluate(() => {
      const q = document.querySelector('.name__question').getBoundingClientRect()
      return [...document.querySelectorAll('.explain .space, .explain .placed, .explain .picture')].some((e) => { const r = e.getBoundingClientRect(); return r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top })
    })
    check(!clash, `${what}: the question covers nothing`)
    await wordsClear(what)
    await h.shot(`p27-${what.replace(/\W+/g, '-')}`)
  }
  await visit('#/ramp/explain')
  for (const t of [/^Gravitational/, /^Thermal/]) await h.tile(t)
  await h.tap('Check')
  await h.tap('Next')
  await h.tap('The ball was heavier.')
  await h.tap('Check')
  check(await h.sees('Why did the ball from High roll further?'), 'why it rolled further: the question stays after a wrong answer')
  await aboveBar('why it rolled further')
  await h.shot('p27-why')
  await visit('#/shift/machine')
  await h.tap(/Heater/)
  await aboveBar('a machine to pick')
  await h.shot('p27-machine')
  await visit('#/sort/sort')
  await h.tap('Happening now')
  await aboveBar('a card to sort')
  await h.shot('p27-sort')
  await visit('#/evidence')
  await h.tap('Swing')
  await h.tap('It lit up')
  check(await page.locator('.scene-goal').isVisible(), 'the evidence cards: the question stays after a wrong card')
  await h.shot('p27-evidence')

  await visit('#/car/explain')
  await h.tap(/^Kinetic/)
  const clear = await h.button(/^Kinetic/).evaluate((e) => getComputedStyle(e).opacity)
  check(clear === '1', 'the right tile stays clear while the others fade back')
  await h.shot('p27-right')
  // Marks and notes that hang below what they belong to, on the screens with the least room.
  await visit('#/town')
  await page.locator('.town-spot').nth(6).click()
  for (const t of ['Wind turbine', 'Turbine and generator', 'Try it']) await h.tap(t)
  await page.locator('.mark--wrong').first().waitFor({ timeout: 8000 })
  await wordsClear('Spark Town, the village: a wrong source')
  for (const t of ['High water tank', 'Try it']) await h.tap(t)
  await page.locator('.town-chain').nth(2).waitFor({ timeout: 8000 })
  await h.settle()
  await page.locator('.town-chain').nth(2).click()
  await aboveBar('Spark Town, the village: a wrong chain')
  await visit('#/tokens/fan')
  await h.tap('Switch on')
  await page.locator('.tokens-answers button:enabled').first().waitFor({ timeout: 8000 })
  await h.tap('2')
  await wordsClear('Ten Tokens, the fan: a wrong count')
  // The third question also has a 7, so the answers are found by their question.
  await page.getByRole('group', { name: 'How many tokens went into moving air?' }).getByRole('button', { name: '7' }).click()
  await page.getByRole('group', { name: 'Which part do we want from a fan?' }).getByRole('button', { name: 'Sound' }).click()
  await wordsClear('Ten Tokens, the fan: a wrong part')
  await aboveBar('Ten Tokens, the fan')
  await h.shot('p27-fan')
  await visit('#/tokens/slow')
  await h.tap('Warming')
  await h.tap('Watch')
  await page.locator('.tokens-answers button:disabled').first().waitFor()
  const borders = await page.locator('.tokens-answers button').evaluateAll((els) => els.map((e) => getComputedStyle(e).borderTopStyle))
  check(borders.join() === 'solid,dashed,dashed', `Ten Tokens: the guess can still be told apart after watching (${borders.join()})`)
  await visit('#/sort/sort', { sort: { released: [], sorted: ['raised-ball', 'rolling-ball', 'battery', 'lamp', 'banana', 'warm-cup', 'band', 'bell', 'fan', 'cold-drink', 'hands'], completed: false, clean: false } })
  await aboveBar('every card sorted, still things left')
  await h.shot('p27-sorted')
  for (const [k, tiles] of [['fuel', [/^Chemical/, /^Kinetic/]], ['torch', [/^Chemical/, /^Electrical/, /^Thermal/]]]) {
    await visit(`#/${k}/explain`)
    for (const t of tiles) await h.tile(t)
    await h.tap('Check')
    check(await h.sees('Something is missing'), `${k}: a missing tile is pointed out`)
    await wordsClear(`${k}: something is missing`)
  }
  for (const [k, part] of [['launcher', { tried: ['little', 'more', 'lot'] }], ['windup', { tried: [1, 2, 3] }], ['torch', { tried: ['medium'] }], ['fuel', { tried: ['apple'] }]]) {
    await visit(`#/${k}/lens`, { [k]: { ...part, completed: false, clean: false } })
    check(await h.sees('Lens on: this view is a model'), `${k}: the lens says it is a model`)
    await h.shot(`p27-lens-${k}`)
  }
  check(h.problems.length === 0, `wrong answers: no errors in the console${h.problems.length ? ' — ' + h.problems.join(' | ') : ''}`)
  await h.close()
}

await browser.close()
console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`)
process.exit(failures === 0 ? 0 : 1)
