/** Every activity's steps, in order: the parts after the # that open one step, as `#/chain/fix`. */
export const ACTIVITY_STEPS = {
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
} as const

export type ActivityScreen = keyof typeof ACTIVITY_STEPS
const isActivity = (name: string): name is ActivityScreen => Object.hasOwn(ACTIVITY_STEPS, name)

export type Route =
  | { screen: 'library' }
  | { screen: 'lessons' }
  | { screen: 'credits' }
  | { screen: 'ramp'; demo: boolean; step?: string }
  | { screen: Exclude<ActivityScreen, 'ramp'>; step?: string }

/**
 * Reads the address after the #. An activity can be followed by one of its steps. A step it does not
 * have opens it at its usual start, and anything else unknown is the library, so no link is a dead end.
 */
export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#/, '').split('/').filter(Boolean)
  if (parts.length === 1 && parts[0] === 'lessons') return { screen: 'lessons' }
  if (parts.length === 1 && parts[0] === 'credits') return { screen: 'credits' }
  const [name, part] = parts
  if (parts.length > 2 || name === undefined || !isActivity(name)) return { screen: 'library' }
  const step = part !== undefined && (ACTIVITY_STEPS[name] as readonly string[]).includes(part) ? { step: part } : {}
  if (name === 'ramp') return { screen: 'ramp', demo: part === 'demo', ...step }
  return { screen: name, ...step }
}

/** The address of one step of an activity. */
export const stepHref = (screen: ActivityScreen, step: string) => `#/${screen}/${step}`
