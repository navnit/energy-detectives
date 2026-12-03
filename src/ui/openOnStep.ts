/**
 * Opens an activity on the step a link asked for (`#/chain/fix`), exactly as if the child had tapped
 * that step, and with that step's own line rather than "Welcome back". A step the activity does not
 * have leaves it at its usual start.
 */
export function openOnStep<T extends { memory: { returning: boolean } }, S extends string>(
  state: T,
  reducer: (state: T, action: { type: 'goStep'; step: S }) => T,
  steps: readonly S[],
  step: string | undefined,
): T {
  const known = steps.find((s) => s === step)
  if (known === undefined) return state
  const opened = reducer(state, { type: 'goStep', step: known })
  return { ...opened, memory: { ...opened.memory, returning: false } }
}
