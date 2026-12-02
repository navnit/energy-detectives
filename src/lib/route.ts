export type Route = { screen: 'library' } | { screen: 'ramp'; demo: boolean } | { screen: 'evidence' }

/** Reads the address after the #. Anything unknown is the library, so no link is ever a dead end. */
export function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#/, '').split('/').filter(Boolean)
  if (parts[0] === 'ramp') {
    if (parts.length === 1) return { screen: 'ramp', demo: false }
    if (parts.length === 2 && parts[1] === 'demo') return { screen: 'ramp', demo: true }
  }
  if (parts[0] === 'evidence' && parts.length === 1) return { screen: 'evidence' }
  return { screen: 'library' }
}
