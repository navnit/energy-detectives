import type { Cue } from '../ui/useSoundCues'
import type { TorchAction, TorchState } from './state'

/** The torch's switch clicks. */
export function torchCues(_before: TorchState, _after: TorchState, action: TorchAction): Cue[] {
  return action.type === 'switch' ? [{ sound: 'click' }] : []
}
