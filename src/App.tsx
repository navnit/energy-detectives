import { useCallback, useEffect, useState } from 'react'
import { parseRoute } from './lib/route'
import { loadSaved, saveSaved } from './lib/storage'
import type { Saved } from './lib/storage'
import { Library } from './library/Library'
import { RampActivity } from './ramp/RampActivity'
import { Stage } from './ui/Stage'

export default function App() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  // Progress lives here in memory and is copied to the browser's storage when it changes,
  // so the library stays up to date even where storage is blocked.
  const [saved, setSaved] = useState(loadSaved)

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const save = useCallback((next: Saved) => {
    setSaved(next)
    saveSaved(next)
  }, [])

  return (
    <Stage>
      {route.screen === 'ramp' ? (
        // The key gives demo mode and normal play separate, fresh activity state.
        <RampActivity key={route.demo ? 'demo' : 'play'} demo={route.demo} saved={saved} onSave={save} />
      ) : (
        <Library saved={saved} onSupportChange={(support) => save({ ...saved, support })} />
      )}
    </Stage>
  )
}
