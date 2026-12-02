import { START_ORDER, STARTS, reachesFlag } from './model'
import type { StartId } from './model'
import type { Moment, Step, TileId, WhyId } from './state'

/** Every piece of text in the Ramp Challenge. Components never hold their own wording. */

export const START_LABEL: Record<StartId, string> = { low: 'Low', medium: 'Medium', high: 'High' }

export const STEP_LABEL: Record<Step, string> = {
  predict: '1 Predict',
  test: '2 Test',
  lens: '3 Look closer',
  explain: '4 Explain',
}

export const MOMENT_LABEL: Record<Moment, string> = {
  top: 'At the top',
  down: 'Rolling down',
  track: 'On the rough track',
  particles: 'Zoom in',
  stopped: 'Stopped',
}

export const TILE: Record<TileId | 'kinetic', { name: string; caption: string; kind: 'stored' | 'action' }> = {
  gravitational: { name: 'Gravitational potential', caption: 'stored because of height', kind: 'stored' },
  chemical: { name: 'Chemical', caption: 'stored in food and fuel', kind: 'stored' },
  elastic: { name: 'Elastic potential', caption: 'stored in a stretch', kind: 'stored' },
  kinetic: { name: 'Kinetic', caption: 'movement energy', kind: 'action' },
  thermal: { name: 'Thermal', caption: 'warming', kind: 'action' },
  sound: { name: 'Sound', caption: 'what you hear', kind: 'action' },
  light: { name: 'Light', caption: 'what you see', kind: 'action' },
}

export const TILE_ORDER: TileId[] = ['gravitational', 'chemical', 'elastic', 'thermal', 'sound', 'light']

export const WHY_LABEL: Record<WhyId, string> = {
  'more-stored': 'It had more stored energy at the start.',
  heavier: 'The ball was heavier.',
  smoother: 'The track was smoother.',
}

export const WHY_ORDER: WhyId[] = ['more-stored', 'heavier', 'smoother']

export const COPY = {
  title: 'Ramp Challenge',
  back: 'Back to the activity library',
  stepsLabel: 'Steps',
  notebook: 'Notebook',
  hearAgain: 'Hear this again',
  stopTalking: 'Stop talking',
  guideAlt: 'The guide, a badger detective holding a magnifying glass',
  scene: { roughTrack: 'Rough track', flag: 'Flag' },
  predict: {
    guide: 'Where should the ball start so it rolls all the way to the flag?',
    chooseStart: 'Choose a start',
    letItGo: 'Let it go',
    onHold: 'on hold',
    demoQuestion: 'Which start will get the ball to the flag?',
    demoTalk: 'Talk to your partner, then hands up.',
  },
  test: {
    rolling: 'Watch the ball.',
    nothingYet: 'Choose a start in step 1, then let the ball go.',
    chooseAStart: 'Choose a start',
    tries: 'Your tries',
    notTried: 'not tried',
    short: 'stopped short',
    reached: 'reached the flag',
    oneShort: 'The ball stopped before the flag. Try another start and see what changes.',
    oneReached: 'The ball reached the flag. Try another start and see what changes.',
    tryAnother: 'Try another start',
    watchAgain: 'Watch again',
    lookCloser: 'Look closer',
  },
  lens: {
    chip: 'Lens on: this view is a model',
    momentsLabel: 'Moments in the roll',
    tellStory: 'Tell the energy story',
    next: 'Next',
    stopOf: (n: number, total: number, name: string) => `${n} of ${total}: ${name}`,
    jiggleAgain: 'Watch them jiggle again',
    nothingTested: 'Choose a start in step 1 and let the ball go. Then look closer.',
    storedTile: 'Stored energy, waiting',
    storedTileSub: 'More blocks mean more is waiting.',
    zoom: 'Zoomed in: a model of the tiny particles',
    warmTrack: ['Warm track', 'jiggling faster'],
    coolTrack: ['Cool track', 'still jiggling, more slowly'],
    guide: {
      top: 'The glow is energy waiting in the ball. Compare your starts, then follow the roll.',
      down: 'As the ball rolls down, the waiting energy turns into moving.',
      // These two lines give the reason the ball stops: the rough track rubs on it, and the
      // rubbing turns its moving energy into warming and sound until none is left.
      track: 'The rough track rubs on the ball. The rubbing slows the ball and warms the track.',
      // Warm and cool particles both jiggle. Warm ones jiggle faster.
      particles: 'Zoom in. Everything is made of tiny particles that jiggle. On the warm track they jiggle faster.',
      stopped:
        'The ball stopped when all its moving energy had turned into warming and sound. The energy has not vanished.',
    } satisfies Record<Moment, string>,
    labels: {
      storedLess: ['Stored energy', 'less is waiting now'],
      storedWas: ['Stored energy', 'was waiting here at the start'],
      movingFaster: ['Moving', 'faster and faster'],
      movingAlong: ['Moving', 'the ball rolls along'],
      warming: ['Warming', 'track and ball, just a little'],
      // Only the ball: the particles beside this label are still jiggling.
      stopped: ['Stopped', 'the ball is not moving now'],
      warmer: ['Warmer', 'track, ball and air, just a little'],
    },
  },
  story: {
    guide: "Tell the ball's energy story. Fill the two empty spaces.",
    panels: { top: 'At the top', down: 'Rolling down', end: 'Stopped at the flag' },
    pictures: {
      top: 'The ball waiting at the top of the ramp',
      down: 'The ball rolling down the ramp',
      end: 'The ball stopped on the rough track at the flag',
    },
    emptyTop: 'Tap a tile to put it here',
    emptyEnd: 'More than one tile fits here',
    tilesLabel: 'Energy tiles',
    fillBoth: 'Fill both empty spaces first.',
    topStoredWrong: 'That energy is stored, but not because of height. What made energy wait in the ball at the top?',
    topInAction: 'At the top the ball is not moving yet. Look for a stored energy.',
    endStored: 'Stored energy is waiting. At the end something was happening. What was it?',
    endLight: 'Nothing lit up. Think about what the lens showed on the rough track.',
    clueTop: 'The ball was high up on the ramp.',
    clueEnd: 'Remember the jiggling particles on the track.',
    right: 'That is the story: stored energy at the top, movement on the way down, then warming and a little sound.',
    next: 'Next',
    // Shown on the space itself, so the child can see which tile to change without reading the hint.
    tryAnother: 'Try another tile',
    rightMark: 'Right',
  },
  why: {
    guide: 'Why did the ball from High roll further?',
    medium: ['Medium start', 'stopped short'],
    high: ['High start', 'reached the flag'],
    pictures: {
      medium: 'The ball from the Medium start stopped before the flag',
      high: 'The ball from the High start reached the flag',
    },
    hintBefore: 'Not sure? Tap',
    hintAfter: 'to see the lens again.',
    // For a child who has not tested both starts: the lens would only say "test it to see".
    hintUntestedBefore: 'Not sure? Test Medium and High first, then tap',
    hintUntestedAfter: 'to see them in the lens.',
    clueUntested: 'Test the Medium start and the High start first. Then look closer and count their blocks.',
    answersLabel: 'Choose an answer',
    heavier: 'It was the same ball both times. What was different about the start?',
    smoother: 'It was the same track both times. What was different about the start?',
    clue: 'Count the blocks at the top for High and for Medium.',
    right: 'Yes. A higher start means more stored energy, so the ball can roll further.',
    backToLibrary: 'Back to the library',
    notThis: 'Not this one',
    // The ending: shown, not spoken. The guide's own line says the finding aloud.
    doneTitle: 'Case closed',
    doneFound: 'You found out: a higher start means more stored energy.',
  },
  clue: 'A clue',
  check: 'Check',
  notebookDialog: {
    title: 'Detective notebook',
    close: 'Close',
    story: 'At the top: gravitational potential, stored. Rolling down: kinetic, in action. At the end: thermal and sound, in action.',
    rule: 'A higher start means more stored energy.',
    // Clearing just this activity, for a child who wants a fresh go or the next child at the device.
    restart: 'Start this activity again',
    restartConfirm: 'Clear the tries and the notebook for Ramp Challenge? This cannot be undone.',
    restartYes: 'Clear them',
    restartNo: 'Keep them',
  },
  teacher: {
    demo: 'Demo mode',
    nothingSaved: 'nothing is saved',
    support: 'Support',
    full: 'Full',
    reduced: 'Reduced',
    releaseHold: 'Release hold',
    holdAtPredict: 'Hold at Predict',
    reset: 'Reset',
    skipTalking: 'Skip talking',
    exit: 'Exit',
  },
} as const

/** "stopped short", "reached the flag" or "not tried" for the tries list. */
export function tryOutcome(start: StartId, tested: StartId[]): string {
  if (!tested.includes(start)) return COPY.test.notTried
  return reachesFlag(start) ? COPY.test.reached : COPY.test.short
}

export function stoppedHere(start: StartId): string {
  return `${START_LABEL[start]} stopped here`
}

export function testItToSee(start: StartId): string {
  return `${START_LABEL[start]}: test it to see`
}

/** What the guide says once the ball has stopped. */
export function testGuide(tested: StartId[], lastRun: StartId): string {
  const other = [...tested].reverse().find((s) => s !== lastRun)
  if (!other) return reachesFlag(lastRun) ? COPY.test.oneReached : COPY.test.oneShort
  const [further, nearer] = STARTS[lastRun].blocks > STARTS[other].blocks ? [lastRun, other] : [other, lastRun]
  const compared = `Same ball, same track. ${START_LABEL[further]} rolled further than ${START_LABEL[nearer]}.`
  // While a start is still untried, point at it. Only when all three are done, send the child to the lens.
  const untried = START_ORDER.find((s) => !tested.includes(s))
  return untried ? `${compared} Now try ${START_LABEL[untried]}.` : `${compared} Look closer to find out why.`
}

const LAB = 'The science lab. A plank leans on a stack of books to make a ramp'
const TRACK = 'A strip of sandpaper, the rough track, leads along the bench to a flag.'

function markerSentence(markers: StartId[]): string {
  if (markers.length === 0) return ''
  const names = markers.map((s) => START_LABEL[s]).join(' and ')
  return markers.length === 1
    ? ` A marker shows where the ${names} try stopped.`
    : ` Markers show where the ${names} tries stopped.`
}

/** The scene described in words, for people who cannot see it. */
export const SCENE_LABEL = {
  predict(chosen: StartId | null, markers: StartId[]): string {
    const ball = chosen ? `The ball is on ${START_LABEL[chosen]}.` : 'No start is chosen yet.'
    return `${LAB}, with three starting spots marked High, Medium and Low. ${ball} ${TRACK}${markerSentence(markers)}`
  },
  rolling(start: StartId): string {
    return `${LAB}. The ball is rolling from the ${START_LABEL[start]} start towards the flag.`
  },
  result(start: StartId, markers: StartId[]): string {
    const end = reachesFlag(start) ? 'reached the flag' : 'stopped before the flag'
    return `The ball started on ${START_LABEL[start]}, rolled down the ramp and along the rough track, and ${end}.${markerSentence(markers)}`
  },
}

export function startLabel(start: StartId): string {
  return `${START_LABEL[start]} start`
}

export function reachedLabel(start: StartId): string {
  return `${START_LABEL[start]} reached the flag`
}

export const STOPPED_SHORT = ['Stopped here', 'still this far to go'] as const

const BLOCK_WORDS = ['', 'one block', 'two blocks', 'three blocks']
const PARTICLES =
  'Two zoomed-in models show tiny particles: on the warm track they jiggle faster, on the cool track they still jiggle but more slowly.'

/** The lens view described in words. Like the lens itself, it never names an energy form. */
export function lensSceneLabel(moment: Moment, tested: StartId[], lastRun: StartId | null): string {
  const lab = 'The science lab with the lights dimmed and the lens on.'
  if (tested.length === 0 || lastRun === null) {
    return `${lab} No start has been tested yet, so no energy is shown.`
  }
  const from = `from the ${START_LABEL[lastRun]} start`
  switch (moment) {
    case 'top': {
      const shown = (['high', 'medium', 'low'] as StartId[])
        .map((s) =>
          tested.includes(s)
            ? `The ${START_LABEL[s]} start has ${BLOCK_WORDS[STARTS[s].blocks]}.`
            : `${START_LABEL[s]} has not been tested, so nothing is shown.`,
        )
        .join(' ')
      return `${lab} Before the ball is let go, a glow around it shows stored energy. ${shown}`
    }
    case 'down':
      return `${lab} The ball is rolling down the ramp ${from}. The glow of stored energy around it is smaller, and green movement streaks trail behind it.`
    case 'track':
      return `${lab} The ball ${from} is rolling along the rough track with green movement streaks behind it. A dashed outline at the start shows where stored energy was waiting. The track behind the ball glows red where it has warmed.`
    case 'particles':
      return `${lab} The ball ${from} is on the rough track, and the track behind it glows red where it has warmed. ${PARTICLES}`
    case 'stopped':
      return `${lab} The ball ${from} has stopped on the rough track. The ball is not moving. The track it crossed glows faint red where it has warmed.`
  }
}

/**
 * Every line the guide can say, exactly as it is spoken. The recorded voice clips are
 * made from this list, so a line added to the activity must be added here too.
 */
export function allSpokenLines(): string[] {
  const starts: StartId[] = ['low', 'medium', 'high']
  // Every comparison, both with one start still to try and with all three tried.
  const comparisons = starts.flatMap((a) =>
    starts
      .filter((b) => b !== a)
      .flatMap((b) => [testGuide([a, b], b), testGuide([...starts.filter((s) => s !== a && s !== b), a, b], b)]),
  )
  const lines = [
    COPY.predict.guide,
    `${COPY.predict.demoQuestion} ${COPY.predict.demoTalk}`,
    COPY.test.rolling,
    COPY.test.nothingYet,
    COPY.test.oneShort,
    COPY.test.oneReached,
    ...comparisons,
    COPY.lens.nothingTested,
    ...Object.values(COPY.lens.guide),
    COPY.story.guide,
    COPY.story.fillBoth,
    COPY.story.topStoredWrong,
    COPY.story.topInAction,
    COPY.story.endStored,
    COPY.story.endLight,
    COPY.story.clueTop,
    COPY.story.clueEnd,
    COPY.story.right,
    COPY.why.guide,
    COPY.why.heavier,
    COPY.why.smoother,
    COPY.why.clue,
    COPY.why.clueUntested,
    COPY.why.right,
  ]
  return [...new Set(lines)]
}
