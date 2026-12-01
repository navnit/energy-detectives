import { setClips } from '../lib/speech'
import manifest from './manifest.json'

/** A recorded voice the guide can speak with. Voices are made by the scripts in scripts/voice/. */
export interface VoiceInfo {
  id: string
  label: string
  about: string
}

export const VOICES: VoiceInfo[] = Object.entries(manifest.voices).map(([id, voice]) => ({ id, ...voice }))

/** The voice to use: the one that was chosen if it still exists, otherwise the usual one. */
export function resolveVoice(chosen: string | null): string {
  if (chosen !== null && VOICES.some((v) => v.id === chosen)) return chosen
  return VOICES.some((v) => v.id === manifest.default) ? manifest.default : (VOICES[0]?.id ?? '')
}

/** Points the guide's speech at one voice's clips. Every voice has the same file name for the same line. */
export function speakWithVoice(voice: string): void {
  if (voice === '') setClips({}, '')
  else setClips(manifest.clips, `${import.meta.env.BASE_URL}voice/${voice}/`)
}
