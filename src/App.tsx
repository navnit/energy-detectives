import { useCallback, useEffect, useState } from 'react'
import { parseRoute } from './lib/route'
import { speak } from './lib/speech'
import { loadSaved, saveSaved, withoutProgress } from './lib/storage'
import type { Saved } from './lib/storage'
import { LIBRARY } from './library/copy'
import { Library } from './library/Library'
import { RampActivity } from './ramp/RampActivity'
import { Stage } from './ui/Stage'
import { VOICES, resolveVoice, speakWithVoice } from './voice/voices'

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

  // The guide speaks with recorded clips in the chosen voice. This is set while rendering,
  // not in an effect, so that it is in place before any screen below asks whether it can
  // speak or says its first line. Setting it again with the same voice changes nothing.
  const voice = resolveVoice(saved.voice)
  speakWithVoice(voice)

  const chooseVoice = (id: string) => {
    save({ ...saved, voice: id })
    // Say hello in the new voice straight away, so it can be heard before leaving the panel.
    speakWithVoice(id)
    speak(LIBRARY.grownUps.voiceSample)
  }

  return (
    <Stage>
      {route.screen === 'ramp' ? (
        // The key gives demo mode and normal play separate, fresh activity state.
        <RampActivity key={route.demo ? 'demo' : 'play'} demo={route.demo} saved={saved} onSave={save} />
      ) : (
        <Library
          saved={saved}
          onSettingsChange={(change) => save({ ...saved, ...change })}
          voices={VOICES}
          voice={voice}
          onVoiceChange={chooseVoice}
          onReset={() => save(withoutProgress(saved))}
        />
      )}
    </Stage>
  )
}
