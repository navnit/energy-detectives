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
  // Clearing just this activity, for a child who wants a fresh go or the next child at the device.
  restart: 'Start this activity again',
  restartConfirm: (activity: string) => `Clear the tries and the notebook for ${activity}? This cannot be undone.`,
  restartYes: 'Clear them',
  restartNo: 'Keep them',
} as const
