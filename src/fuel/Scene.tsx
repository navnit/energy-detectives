import type { ReactNode } from 'react'
import { Apple, Sandwich } from '../scan/Scenes'
import { Banana } from '../sort/Scenes'
import { Badger } from '../ui/Badger'
import { SceneLabel } from '../ui/SceneLabel'
import { DETECTIVE_W, END_X, FOOD_ORDER, GROUND_Y, RUN_TIME, START_X, TREE_X, detectiveAt } from './model'
import type { FoodId, Moment } from './model'

/**
 * Fuel for the Detective: a park with a picnic blanket and three snacks, the detective, and a
 * tree to run to. Ink and blue-greys; energy colours appear only in the lens.
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const SKY = '#EDF1F6'
const GRASS = '#D5DED7'
const ORANGE = '#D9700F'
const GREEN = '#23914B'
const RED = '#CC3B33'
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Where each snack sits on the blanket, as a box for its tappable area. */
export const FOOD_BOX: Record<FoodId, { x: number; y: number; w: number; h: number }> = {
  banana: { x: 244, y: 330, w: 124, h: 74 },
  sandwich: { x: 384, y: 322, w: 118, h: 82 },
  apple: { x: 530, y: 320, w: 86, h: 84 },
}

function Food({ id }: { id: FoodId }) {
  if (id === 'banana') return <Banana x={250} y={350} scale={0.55} />
  if (id === 'sandwich')
    return (
      <g transform="translate(330 309) scale(0.4)">
        <Sandwich found={false} />
      </g>
    )
  return (
    <g transform="translate(-93 74)">
      <Apple found={false} />
    </g>
  )
}

/** Crumbs left on the blanket where a snack was eaten. */
function Crumbs({ id }: { id: FoodId }) {
  const b = FOOD_BOX[id]
  const cx = b.x + b.w / 2
  return (
    <g fill={MID} stroke={INK} strokeWidth="2" data-part="crumbs">
      <circle cx={cx - 14} cy={GROUND_Y - 2} r="3" />
      <circle cx={cx + 4} cy={GROUND_Y - 4} r="2.5" />
      <circle cx={cx + 16} cy={GROUND_Y - 1} r="3" />
    </g>
  )
}

interface SceneProps {
  /** The snack eaten for the run to come, or the one just done: crumbs where it was. */
  eaten: FoodId | null
  /** Where the detective's left edge is. */
  x: number
  running: boolean
  /** Warm and puffing, after a run. */
  warm: boolean
  label: string
  treeLabel: string
  dimmed?: boolean
  children?: ReactNode
}

export function ParkScene({ eaten, x, running, warm, label, treeLabel, dimmed = false, children }: SceneProps) {
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height={GROUND_Y} fill={SKY} />
      <rect x="0" y={GROUND_Y} width="1024" height={508 - GROUND_Y} fill={GRASS} />
      <path d={`M0 ${GROUND_Y}H1024`} stroke={MID} strokeWidth="4" />
      {/* The tree */}
      <rect x={TREE_X - 10} y={GROUND_Y - 130} width="24" height="130" rx="4" fill={MID} stroke={INK} strokeWidth="5" />
      <path d={`M${TREE_X - 70} ${GROUND_Y - 150}q-30-60 30-80q20-50 70-20q60-10 50 50q40 30-10 60q-30 30-80 10q-50 20-60-20z`} fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {/* The picnic blanket, lying on the grass, with its checks */}
      <path d={`M226 ${GROUND_Y + 2}H640L612 ${GROUND_Y + 34}H254Z`} fill={PALE} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d={`M296 ${GROUND_Y + 2}l-8 32M366 ${GROUND_Y + 2}l-4 32M436 ${GROUND_Y + 2}v32M506 ${GROUND_Y + 2}l4 32M576 ${GROUND_Y + 2}l8 32M240 ${GROUND_Y + 18}H626`} {...line} stroke={MID} strokeWidth="3" />
      {FOOD_ORDER.map((f) => (f === eaten ? <Crumbs key={f} id={f} /> : <g key={f} data-food={f}><Food id={f} /></g>))}
      {/* The detective: the guide's head on a little coat and legs, bobbing while it runs */}
      <g className={running ? 'dash-bob' : undefined} data-part="detective">
        <g className={running ? 'dash-step' : undefined}>
          <rect x={x + 30} y={GROUND_Y - 30} width="12" height="30" rx="5" fill="#3B4D6C" stroke={INK} strokeWidth="3" />
        </g>
        <g className={running ? 'dash-step dash-step--late' : undefined}>
          <rect x={x + 54} y={GROUND_Y - 30} width="12" height="30" rx="5" fill="#3B4D6C" stroke={INK} strokeWidth="3" />
        </g>
        <rect x={x + 20} y={GROUND_Y - 68} width="56" height="44" rx="14" fill={MID} stroke={INK} strokeWidth="4" />
        <path d={`M${x + 48} ${GROUND_Y - 66}v38`} {...line} stroke={INK} strokeWidth="2.5" />
        <svg x={x + 8} y={GROUND_Y - 146} width="80" height="86" viewBox="0 0 104 112" aria-hidden="true">
          <Badger label="" size={104} />
        </svg>
      </g>
      {running && <path d={`M${x - 10} ${GROUND_Y - 70}h-30M${x - 4} ${GROUND_Y - 50}h-40M${x - 10} ${GROUND_Y - 30}h-30`} {...line} stroke={INK} strokeWidth="5" />}
      {warm && (
        <g {...line} stroke={INK} strokeWidth="4" data-part="warm">
          <path d={`M${x + 30} ${GROUND_Y - 156}q-6-8 0-16t0-16M${x + 64} ${GROUND_Y - 156}q-6-8 0-16t0-16`} />
          <path d={`M${x + DETECTIVE_W - 6} ${GROUND_Y - 104}q10 6 0 12M${x + DETECTIVE_W + 4} ${GROUND_Y - 110}q14 12 0 24`} />
        </g>
      )}
      {!dimmed && <SceneLabel x={TREE_X + 2} y={GROUND_Y + 30} text={treeLabel} />}
      {dimmed && <rect x="0" y="0" width="1024" height="508" fill="#FFFFFF" opacity="0.35" />}
      {children}
    </svg>
  )
}

/** Where the detective stands at each lens moment. */
export function lensX(moment: Moment): number {
  if (moment === 'food') return START_X
  if (moment === 'running') return detectiveAt(RUN_TIME / 2)
  return END_X
}

const B = { w: 34, h: 22, gap: 8 }

function Blocks({ x, colours, kinds, caption, sub, testId }: { x: number; colours: string[]; kinds: Array<'stored' | 'action'>; caption: string; sub?: string; testId: string }) {
  const y = GROUND_Y - 200
  const n = colours.length
  const width = n * B.w + (n - 1) * B.gap
  const left = x - width / 2
  return (
    <g data-testid={testId}>
      <SceneLabel x={x} y={y - 12} text={caption} />
      {colours.map((c, i) => (
        <rect key={i} data-block={kinds[i]} x={left + i * (B.w + B.gap)} y={y} width={B.w} height={B.h} rx={kinds[i] === 'stored' ? 4 : B.h / 2} fill={c} stroke={INK} strokeWidth="2.5" />
      ))}
      {sub && <SceneLabel x={x} y={y + B.h + 22} text={sub} size={16} />}
    </g>
  )
}

/** The same three blocks at each moment: stored in the snack, moving and warming, then all warming. */
export function LensBlocks({ moment, food, words }: { moment: Moment; food: FoodId; words: { stored: string; moving: string; warming: string; puffing: string } }) {
  if (moment === 'food') {
    const b = FOOD_BOX[food]
    return <Blocks x={b.x + b.w / 2} colours={[ORANGE, ORANGE, ORANGE]} kinds={['stored', 'stored', 'stored']} caption={words.stored} testId="blocks-food" />
  }
  if (moment === 'running') {
    return (
      <Blocks
        x={lensX('running') + DETECTIVE_W / 2}
        colours={[GREEN, GREEN, RED]}
        kinds={['action', 'action', 'action']}
        caption={`${words.moving}, ${words.warming.toLowerCase()}`}
        testId="blocks-running"
      />
    )
  }
  return <Blocks x={END_X + DETECTIVE_W / 2} colours={[RED, RED, RED]} kinds={['action', 'action', 'action']} caption={words.warming} sub={words.puffing} testId="blocks-tree" />
}
