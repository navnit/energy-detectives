import { allEvidenceLines } from '../evidence/copy'
import { LIBRARY } from '../library/copy'
import { allSpokenLines } from '../ramp/copy'
import { allScanLines } from '../scan/copy'
import { allSortLines } from '../sort/copy'
import { allLauncherLines } from '../launcher/copy'
import { allWindupLines } from '../windup/copy'
import { allTorchLines } from '../torch/copy'
import { allFuelLines } from '../fuel/copy'
import { allFollowLines } from '../follow/copy'
import { allShiftLines } from '../shift/copy'
import { allChainLines } from '../chain/copy'
import { allCarLines } from '../car/copy'
import { allTokensLines } from '../tokens/copy'
import { allTownLines } from '../town/copy'
import { allFestivalLines } from '../festival/copy'

/** Every line that is spoken anywhere in the app. Each voice has one recorded clip per line. */
export function allVoiceLines(): string[] {
  return [LIBRARY.grownUps.voiceSample, ...allEvidenceLines(), ...allScanLines(), ...allSortLines(), ...allSpokenLines(), ...allLauncherLines(), ...allWindupLines(), ...allTorchLines(), ...allFuelLines(), ...allFollowLines(), ...allShiftLines(), ...allChainLines(), ...allCarLines(), ...allTokensLines(), ...allTownLines(), ...allFestivalLines()]
}
