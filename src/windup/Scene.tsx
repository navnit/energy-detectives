import type { ReactNode } from 'react'
import { MARK_LABEL } from './copy'
import { SceneLabel } from '../ui/SceneLabel'
import { FLOOR_Y, PER_TURN, ROBOT_W, START_X, TURN_OPTIONS, markX, robotAt, walkDuration } from './model'
import type { Turns } from './model'
import type { Moment } from './state'

/**
 * The Wind-up Toy's picture: a robot with a key in its back, on a long table with three
 * numbered lines. Ink and blue-greys; energy colours only in the lens.
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'
const PINK = '#CF4687'
const GREEN = '#23914B'
const RED = '#CC3B33'
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** The robot with its left edge at `x`. Its key is on its back, on the left, since it walks right. */
function Robot({ x, keyTurns, walking, whirr }: { x: number; keyTurns: number; walking: boolean; whirr: boolean }) {
  const y = FLOOR_Y
  return (
    <g data-part="robot" transform={`translate(${x} 0)`}>
      {/* The key: a shaft and a bow, turned a third of a turn for each wind */}
      <path d={`M6 ${y - 58}h-18`} {...line} stroke={INK} strokeWidth="5" />
      <g data-part="key" data-turns={keyTurns} transform={`rotate(${keyTurns * 45} -16 ${y - 58})`}>
        {/* A flat paddle with a hole, like the key on a wind-up toy */}
        <rect x="-22" y={y - 76} width="12" height="36" rx="6" fill={MID} stroke={INK} strokeWidth="3.5" />
        <circle cx="-16" cy={y - 66} r="2.5" fill={INK} />
        <circle cx="-16" cy={y - 50} r="2.5" fill={INK} />
      </g>
      {/* Legs, stepping while it walks */}
      <g className={walking ? 'robot-step' : undefined}>
        <rect x="18" y={y - 22} width="14" height="22" rx="3" fill={DARK} stroke={INK} strokeWidth="3" />
      </g>
      <g className={walking ? 'robot-step robot-step--late' : undefined}>
        <rect x="54" y={y - 22} width="14" height="22" rx="3" fill={DARK} stroke={INK} strokeWidth="3" />
      </g>
      {/* Body, arms, head with eyes and an aerial */}
      <rect x="6" y={y - 82} width={ROBOT_W - 12} height="62" rx="8" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d={`M24 ${y - 60}h38M24 ${y - 48}h38`} {...line} stroke={MID} strokeWidth="4" />
      <path d={`M${ROBOT_W - 6} ${y - 70}l14 16`} {...line} stroke={INK} strokeWidth="5" />
      <rect x="18" y={y - 116} width="50" height="36" rx="8" fill={PALE} stroke={INK} strokeWidth="5" />
      <circle cx="34" cy={y - 98} r="4.5" fill={INK} />
      <circle cx="54" cy={y - 98} r="4.5" fill={INK} />
      <path d={`M43 ${y - 116}v-14`} {...line} stroke={INK} strokeWidth="4" />
      <circle cx="43" cy={y - 133} r="5" fill={MID} stroke={INK} strokeWidth="3" />
      {whirr && (
        <g {...line} stroke={INK} strokeWidth="4" data-part="whirr">
          <path d={`M${ROBOT_W + 14} ${y - 104}q8 10 0 20M${ROBOT_W + 26} ${y - 112}q14 18 0 36`} />
        </g>
      )}
    </g>
  )
}

interface SceneProps {
  /** Where the robot's left edge is. */
  robotX: number
  keyTurns: number
  walking: boolean
  label: string
  /** The key's name: it is small, and the button says to turn it. */
  keyLabel: string
  dimmed?: boolean
  children?: ReactNode
}

export function WindupScene({ robotX, keyTurns, walking, label, keyLabel, dimmed = false, children }: SceneProps) {
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height={FLOOR_Y} fill={WALL} />
      {/* The long table top */}
      <rect x="20" y={FLOOR_Y} width="984" height="22" rx="4" fill={MID} stroke={INK} strokeWidth="4" />
      <path d={`M60 ${FLOOR_Y + 22}v86M964 ${FLOOR_Y + 22}v86`} {...line} stroke={INK} strokeWidth="8" />
      {/* Three lines marked on the table, named by place */}
      {TURN_OPTIONS.map((n) => (
        <g key={n}>
          <path d={`M${markX(n)} ${FLOOR_Y - 14}v36`} {...line} stroke={INK} strokeWidth="4" strokeDasharray="6 5" />
          <text x={markX(n)} y={FLOOR_Y + 54} fontSize="19" fontWeight="700" fill={INK} textAnchor="middle">
            {MARK_LABEL[n]}
          </text>
        </g>
      ))}
      <Robot x={robotX} keyTurns={keyTurns} walking={walking} whirr={walking} />
      {!dimmed && !walking && <SceneLabel x={robotX - 16} y={FLOOR_Y - 92} text={keyLabel} />}
      {dimmed && <rect x="0" y="0" width="1024" height="508" fill="#FFFFFF" opacity="0.35" />}
      {children}
    </svg>
  )
}

/** Where the robot is at a lens moment. */
export function lensX(turns: Turns, moment: Moment): number {
  if (moment === 'wound') return START_X
  if (moment === 'walking') return robotAt(turns, walkDuration(turns) / 2)
  return START_X + PER_TURN * turns
}

const BLOCK = { w: 36, h: 24, gap: 8 }

function Blocks({ n, x, colour, kind, caption, sub, testId }: { n: number; x: number; colour: string; kind: 'stored' | 'action'; caption: string; sub?: string; testId: string }) {
  const y = FLOOR_Y - 210
  const width = n * BLOCK.w + (n - 1) * BLOCK.gap
  const left = Math.max(x - width / 2, 16)
  const mid = left + width / 2
  return (
    <g data-testid={testId}>
      <text x={Math.max(mid, 110)} y={y - 14} fontSize="17" fontWeight="700" fill={INK} textAnchor="middle">
        {caption}
      </text>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} data-block={kind} x={left + i * (BLOCK.w + BLOCK.gap)} y={y} width={BLOCK.w} height={BLOCK.h} rx={kind === 'stored' ? 4 : BLOCK.h / 2} fill={colour} stroke={INK} strokeWidth="2.5" />
      ))}
      {sub && (
        <text x={Math.max(mid, 110)} y={y + BLOCK.h + 22} fontSize="16" fill={INK} textAnchor="middle">
          {sub}
        </text>
      )}
    </g>
  )
}

/** The lens's blocks for one moment of the last go: the same number of blocks at every moment. */
export function LensBlocks({ turns, moment, words }: { turns: Turns; moment: Moment; words: { stored: string; moving: string; whirr: string; warming: string } }) {
  const x = lensX(turns, moment) + ROBOT_W / 2
  if (moment === 'wound') return <Blocks n={turns} x={x} colour={PINK} kind="stored" caption={words.stored} testId="blocks-wound" />
  if (moment === 'walking') return <Blocks n={turns} x={x} colour={GREEN} kind="action" caption={words.moving} sub={words.whirr} testId="blocks-walking" />
  const end = lensX(turns, 'stopped') + ROBOT_W
  return (
    <g>
      <rect x={START_X} y={FLOOR_Y - 4} width={end - START_X} height="10" rx="5" fill={RED} opacity="0.55" />
      <Blocks n={turns} x={(START_X + end) / 2} colour={RED} kind="action" caption={words.warming} sub={words.whirr} testId="blocks-stopped" />
    </g>
  )
}
