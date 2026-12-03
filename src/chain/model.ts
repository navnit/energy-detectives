/**
 * Level 6, Chain Builder. Energy tiles in order tell how energy goes from where it starts to
 * what it does in the end.
 */
import type { EnergyForm } from '../ui/shared-copy'

export type Step = 'build' | 'gap' | 'fix' | 'branch'
export const STEP_ORDER: Step[] = ['build', 'gap', 'fix', 'branch']

export type PictureId = 'lamp' | 'fall' | 'torch' | 'drum' | 'solarFan' | 'windLamp' | 'mixer'

export type RoundId = 'lamp' | 'fall' | 'torch' | 'drum' | 'torchGap' | 'drumGap' | 'solarGap' | 'torchFix' | 'windFix' | 'mixer'

export interface Round {
  step: Step
  picture: PictureId
  /** The chain in the right order. For a branch, the first is what goes in and the rest come out, in any order. */
  chain: EnergyForm[]
  /** Missing link: which space is empty. */
  gap?: number
  /** Fix it: the order the chain is shown in at first. */
  shown?: EnergyForm[]
}

export const ROUND: Record<RoundId, Round> = {
  lamp: { step: 'build', picture: 'lamp', chain: ['electrical', 'light'] },
  fall: { step: 'build', picture: 'fall', chain: ['gravitational', 'kinetic'] },
  torch: { step: 'build', picture: 'torch', chain: ['chemical', 'electrical', 'light'] },
  drum: { step: 'build', picture: 'drum', chain: ['chemical', 'kinetic', 'sound'] },
  torchGap: { step: 'gap', picture: 'torch', chain: ['chemical', 'electrical', 'light'], gap: 1 },
  drumGap: { step: 'gap', picture: 'drum', chain: ['chemical', 'kinetic', 'sound'], gap: 0 },
  solarGap: { step: 'gap', picture: 'solarFan', chain: ['light', 'electrical', 'kinetic'], gap: 2 },
  torchFix: { step: 'fix', picture: 'torch', chain: ['chemical', 'electrical', 'light'], shown: ['light', 'chemical', 'electrical'] },
  windFix: { step: 'fix', picture: 'windLamp', chain: ['kinetic', 'electrical', 'light'], shown: ['electrical', 'light', 'kinetic'] },
  mixer: { step: 'branch', picture: 'mixer', chain: ['electrical', 'kinetic', 'sound', 'thermal'] },
}

export const ROUNDS: Record<Step, RoundId[]> = {
  build: ['lamp', 'fall', 'torch', 'drum'],
  gap: ['torchGap', 'drumGap', 'solarGap'],
  fix: ['torchFix', 'windFix'],
  branch: ['mixer'],
}
export const ROUND_ORDER: RoundId[] = STEP_ORDER.flatMap((s) => ROUNDS[s])

export const TRAY: EnergyForm[] = ['chemical', 'gravitational', 'electrical', 'kinetic', 'light', 'sound']
export const BRANCH_TRAY: EnergyForm[] = ['chemical', 'electrical', 'kinetic', 'light', 'sound', 'thermal']
export const trayFor = (id: RoundId): EnergyForm[] => (ROUND[id].step === 'branch' ? BRANCH_TRAY : TRAY)

/** The spaces a round starts with: empty, one gap, or the jumbled order. */
export function startSlots(id: RoundId): Array<EnergyForm | null> {
  const r = ROUND[id]
  if (r.step === 'build') return r.chain.map(() => null)
  if (r.step === 'gap') return r.chain.map((f, i) => (i === r.gap ? null : f))
  if (r.step === 'fix') return [...(r.shown ?? r.chain)]
  return [r.chain[0], null, null, null]
}

/** The first space that is wrong, or null when the chain is right. Branch outputs may be in any order. */
export function firstWrong(id: RoundId, slots: ReadonlyArray<EnergyForm | null>): number | null {
  const r = ROUND[id]
  if (r.step === 'branch') {
    const outs = r.chain.slice(1)
    for (let i = 1; i < slots.length; i++) {
      const f = slots[i]
      if (f === null || !outs.includes(f) || slots.indexOf(f) !== i) return i
    }
    return null
  }
  const i = r.chain.findIndex((f, k) => slots[k] !== f)
  return i === -1 ? null : i
}
