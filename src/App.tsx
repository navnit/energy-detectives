import { useCallback, useEffect, useState } from 'react'
import { parseRoute } from './lib/route'
import { setSoundsOn, stopSounds } from './lib/sfx'
import type { Route } from './lib/route'
import { speak } from './lib/speech'
import { loadSaved, saveSaved, withoutProgress } from './lib/storage'
import type { Saved } from './lib/storage'
import { LIBRARY } from './library/copy'
import { Library } from './library/Library'
import { EvidenceActivity } from './evidence/EvidenceActivity'
import { KITCHEN_PACK, PLAYGROUND_PACK } from './evidence/packs'
import { RampActivity } from './ramp/RampActivity'
import { ScanActivity } from './scan/ScanActivity'
import { SortActivity } from './sort/SortActivity'
import { LauncherActivity } from './launcher/LauncherActivity'
import { WindupActivity } from './windup/WindupActivity'
import { TorchActivity } from './torch/TorchActivity'
import { FuelActivity } from './fuel/FuelActivity'
import { FollowActivity } from './follow/FollowActivity'
import { ShiftActivity } from './shift/ShiftActivity'
import { ChainActivity } from './chain/ChainActivity'
import { CarActivity } from './car/CarActivity'
import { TokensActivity } from './tokens/TokensActivity'
import { TownActivity } from './town/TownActivity'
import { FestivalActivity } from './festival/FestivalActivity'
import { Lessons } from './library/Lessons'
import { Credits } from './library/Credits'
import { Stage } from './ui/Stage'
import { VOICES, resolveVoice, speakWithVoice } from './voice/voices'

/** The level an activity belongs to, so the library can open where the child just was. */
const LEVEL_OF: Record<Route['screen'], number | undefined> = { library: undefined, lessons: undefined, credits: undefined, evidence: 1, kitchen: 1, scan: 2, sort: 3, ramp: 3, launcher: 3, windup: 3, torch: 3, fuel: 3, follow: 4, shift: 5, chain: 6, car: 7, tokens: 7, town: 8, festival: 8 }
const levelOf = (route: Route): number | undefined => LEVEL_OF[route.screen]

export default function App() {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash))
  // Progress lives here in memory and is copied to the browser's storage when it changes,
  // so the library stays up to date even where storage is blocked.
  const [saved, setSaved] = useState(loadSaved)

  const [lastLevel, setLastLevel] = useState(() => levelOf(parseRoute(window.location.hash)))

  useEffect(() => {
    const onHashChange = () => {
      const next = parseRoute(window.location.hash)
      // A sound from the activity just left stops with it.
      stopSounds()
      setRoute(next)
      setLastLevel((level) => levelOf(next) ?? level)
    }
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
  // Sound effects follow the Grown-ups setting the same way, before any screen can make one.
  setSoundsOn(saved.sounds !== 'off')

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
        <RampActivity key={`${route.demo ? 'demo' : 'play'}/${route.step ?? ''}`} demo={route.demo} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'evidence' || route.screen === 'kitchen' ? (
        // The key gives each hunt its own, fresh activity state.
        <EvidenceActivity
          key={`${route.screen}/${route.step ?? ''}`}
          startStep={route.step}
          pack={route.screen === 'kitchen' ? KITCHEN_PACK : PLAYGROUND_PACK}
          saved={saved}
          onSave={save}
        />
      ) : route.screen === 'scan' ? (
        <ScanActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'sort' ? (
        <SortActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'launcher' ? (
        <LauncherActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'windup' ? (
        <WindupActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'torch' ? (
        <TorchActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'fuel' ? (
        <FuelActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'follow' ? (
        <FollowActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'shift' ? (
        <ShiftActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'chain' ? (
        <ChainActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'car' ? (
        <CarActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'tokens' ? (
        <TokensActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'town' ? (
        <TownActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'festival' ? (
        <FestivalActivity key={route.step ?? ''} startStep={route.step} saved={saved} onSave={save} />
      ) : route.screen === 'lessons' ? (
        <Lessons />
      ) : route.screen === 'credits' ? (
        <Credits />
      ) : (
        <Library
          level={lastLevel}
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
