/** Wording that is the same in every activity. */
export const SHARED = {
  back: 'Back to the activity library',
  stepsLabel: 'Steps',
  notebook: 'Notebook',
  hearAgain: 'Hear this again',
  stopTalking: 'Stop talking',
  guideAlt: 'The guide, a badger detective holding a magnifying glass',
  clue: 'A clue',
  check: 'Check',
  notebookTitle: 'Detective notebook',
  close: 'Close',
  /** A count of rounds done, in the notebook: 2 of 3. */
  doneOf: (done: number, total: number) => `${done} of ${total}`,
  /** Joins the tiles of a chain when it is read aloud: Chemical, then electrical. */
  then: ', then ',
  /** On a closed case: a new go. Unlike starting again from the notebook, it clears nothing. */
  /** On every lens that shows energy as blocks to count. */
  lensModel: 'Lens on: this view is a model',
  playAgain: 'Play again',
  // Clearing just this activity, for a child who wants a fresh go or the next child at the device.
  restart: 'Start this activity again',
  restartConfirm: (activity: string) => `Clear the tries and the notebook for ${activity}? This cannot be undone.`,
  restartYes: 'Clear them',
  restartNo: 'Keep them',
} as const

export type EnergyForm = 'gravitational' | 'chemical' | 'elastic' | 'kinetic' | 'thermal' | 'sound' | 'light' | 'electrical'

/** The energy tiles, the same in every activity. Stored energy is a rectangle; energy in action is a pill. */
export const ENERGY_TILE: Record<EnergyForm, { name: string; caption: string; kind: 'stored' | 'action' }> = {
  gravitational: { name: 'Gravitational potential', caption: 'stored because of height', kind: 'stored' },
  chemical: { name: 'Chemical', caption: 'stored in food, fuel and batteries', kind: 'stored' },
  elastic: { name: 'Elastic potential', caption: 'stored when stretched or squashed', kind: 'stored' },
  kinetic: { name: 'Kinetic', caption: 'movement energy', kind: 'action' },
  thermal: { name: 'Thermal', caption: 'jiggling particles', kind: 'action' },
  sound: { name: 'Sound', caption: 'what you hear', kind: 'action' },
  light: { name: 'Light', caption: 'what you see', kind: 'action' },
  electrical: { name: 'Electrical', caption: 'carried by electricity', kind: 'action' },
}
