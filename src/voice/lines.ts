import { LIBRARY } from '../library/copy'
import { allSpokenLines } from '../ramp/copy'

/** Every line that is spoken anywhere in the app. Each voice has one recorded clip per line. */
export function allVoiceLines(): string[] {
  return [LIBRARY.grownUps.voiceSample, ...allSpokenLines()]
}
