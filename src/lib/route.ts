export type Route = { screen: 'library' } | { screen: 'ramp'; demo: boolean } | { screen: 'evidence' } | { screen: 'kitchen' } | { screen: 'scan' } | { screen: 'sort' } | { screen: 'launcher' } | { screen: 'windup' } | { screen: 'torch' } | { screen: 'fuel' } | { screen: 'follow' } | { screen: 'shift' } | { screen: 'chain' }

/** Reads the address after the #. Anything unknown is the library, so no link is ever a dead end. */
export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#/, '').split('/').filter(Boolean)
  if (parts[0] === 'ramp') {
    if (parts.length === 1) return { screen: 'ramp', demo: false }
    if (parts.length === 2 && parts[1] === 'demo') return { screen: 'ramp', demo: true }
  }
  if (parts.length === 1 && (parts[0] === 'evidence' || parts[0] === 'kitchen' || parts[0] === 'scan' || parts[0] === 'sort' || parts[0] === 'launcher' || parts[0] === 'windup' || parts[0] === 'torch' || parts[0] === 'fuel' || parts[0] === 'follow' || parts[0] === 'shift' || parts[0] === 'chain')) return { screen: parts[0] }
  return { screen: 'library' }
}
