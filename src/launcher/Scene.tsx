import type { ReactNode } from 'react'
import { SceneLabel } from '../ui/SceneLabel'
import { BLOCKS, BOX, CAR_W, FLOOR_Y, LAUNCH_X, SPRING_LENGTH, SPRING_REST, WALL_X, carAt, launchDuration, stopX } from './model'
import type { Squash } from './model'
import type { Moment } from './state'

/**
 * The Elastic Launcher's picture: a wall, a spring, a toy car, a rough floor and a mat
 * lying on the floor. In ink and blue-greys; energy colours appear only in the lens.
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

/** A spring from the wall to `length` along, as a zigzag with a plate at its free end. */
function Spring({ length, colour = INK }: { length: number; colour?: string }) {
  const coils = 7
  const y = FLOOR_Y - 26
  const step = (length - 10) / coils
  let d = `M${WALL_X} ${y}`
  for (let i = 0; i < coils; i++) {
    const x = WALL_X + 5 + i * step
    d += `L${x + step / 4} ${y - 16}L${x + (3 * step) / 4} ${y + 16}`
  }
  d += `L${WALL_X + length - 5} ${y}`
  return (
    <g data-part="spring" data-length={Math.round(length)}>
      <path d={d} {...line} stroke={colour} strokeWidth="5" />
      <rect x={WALL_X + length - 6} y={y - 24} width="8" height="48" rx="3" fill={DARK} stroke={INK} strokeWidth="3" />
    </g>
  )
}

/** The toy car with its back at `x`. */
function Car({ x, ghost = false }: { x: number; ghost?: boolean }) {
  const y = FLOOR_Y
  return (
    <g data-part={ghost ? 'marker' : 'car'} opacity={ghost ? 0.35 : 1} transform={`translate(${x} 0)`}>
      <path
        d={`M0 ${y - 9}v-24q0-6 6-6h14l14-18h28l14 18h2q6 0 6 6v24z`}
        fill={PALE}
        stroke={INK}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d={`M38 ${y - 52}h22l10 14H30z`} fill={MID} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* Wheels with a spoke each, turned by how far the car has rolled, so they can be seen to roll */}
      {[20, CAR_W - 20].map((wx) => (
        <g key={wx} transform={`rotate(${((x - LAUNCH_X) / 9) * (180 / Math.PI)} ${wx} ${y - 9})`} data-part="wheel">
          <circle cx={wx} cy={y - 9} r="9" fill={DARK} stroke={INK} strokeWidth="4" />
          <path d={`M${wx - 6} ${y - 9}H${wx + 6}`} stroke={PALE} strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

interface SceneProps {
  /** The spring's length now. */
  spring: number
  /** Where the car's back is now. */
  carX: number
  /** Squashes already tried, each marked where its car stopped. */
  markers?: readonly Squash[]
  markerLabels?: Record<Squash, string>
  label: string
  boxLabel: string
  floorLabel: string
  /** The spring's name, written above it. */
  springLabel: string
  dimmed?: boolean
  children?: ReactNode
}

export function LauncherScene({ spring, carX, markers = [], markerLabels, label, boxLabel, floorLabel, springLabel, dimmed = false, children }: SceneProps) {
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height={FLOOR_Y} fill={WALL} />
      <rect x="0" y={FLOOR_Y} width="1024" height={508 - FLOOR_Y} fill="#DCE3EC" />
      {/* The rough floor: small bumps all along it */}
      <path d={`M0 ${FLOOR_Y}H1024`} stroke={INK} strokeWidth="5" />
      <path
        d={Array.from({ length: 50 }, (_, i) => `M${LAUNCH_X + i * 16} ${FLOOR_Y + 6}l5 -4l5 4`).join('')}
        {...line}
        stroke={DARK}
        strokeWidth="2.5"
      />
      <text x="930" y={FLOOR_Y + 40} fontSize="17" fontWeight="700" fill={INK} textAnchor="middle">
        {floorLabel}
      </text>
      {/* The mat lying on the floor: the car should stop on it */}
      <rect x={BOX.from} y={FLOOR_Y - 7} width={BOX.to - BOX.from} height="9" rx="3" fill={DARK} stroke={INK} strokeWidth="3" />
      <path d={Array.from({ length: 8 }, (_, i) => `M${BOX.from + 10 + i * 16} ${FLOOR_Y - 5}v5`).join('')} stroke={PALE} strokeWidth="3" />
      <text x={(BOX.from + BOX.to) / 2} y={FLOOR_Y + 36} fontSize="18" fontWeight="700" fill={INK} textAnchor="middle">
        {boxLabel}
      </text>
      {/* The wall the spring is fixed to */}
      <rect x={WALL_X - 30} y={FLOOR_Y - 110} width="30" height="110" fill={MID} stroke={INK} strokeWidth="5" />
      {markers.map((squash) => (
        <g key={squash}>
          <Car x={stopX(squash)} ghost />
          {markerLabels && (
            <text x={stopX(squash) + CAR_W / 2} y={FLOOR_Y - 66} fontSize="16" fontWeight="700" fill={INK} textAnchor="middle">
              {markerLabels[squash]}
            </text>
          )}
        </g>
      ))}
      <Spring length={spring} />
      {!dimmed && <SceneLabel x={WALL_X + 40} y={FLOOR_Y - 60} text={springLabel} />}
      <Car x={carX} />
      {dimmed && <rect x="0" y="0" width="1024" height="508" fill="#FFFFFF" opacity="0.35" />}
      {children}
    </svg>
  )
}

/** Where the car and spring are at a lens moment. */
export function lensPose(squash: Squash, moment: Moment): { spring: number; carX: number } {
  if (moment === 'squashed') return { spring: SPRING_LENGTH[squash], carX: WALL_X + SPRING_LENGTH[squash] }
  if (moment === 'moving') return { spring: SPRING_REST, carX: carAt(squash, launchDuration(squash) / 2) }
  return { spring: SPRING_REST, carX: stopX(squash) }
}

const BLOCK = { w: 36, h: 24, gap: 8 }

/** A row of energy blocks with a caption: rectangles for stored energy, pills for energy in action. */
function Blocks({ n, x, y, colour, kind, caption, sub, testId }: { n: number; x: number; y: number; colour: string; kind: 'stored' | 'action'; caption: string; sub?: string; testId: string }) {
  const width = n * BLOCK.w + (n - 1) * BLOCK.gap
  const left = x - width / 2
  return (
    <g data-testid={testId} data-blocks={n}>
      <text x={x} y={y - 14} fontSize="17" fontWeight="700" fill={INK} textAnchor="middle">
        {caption}
      </text>
      {sub && (
        <text x={x} y={y + BLOCK.h + 22} fontSize="16" fill={INK} textAnchor="middle">
          {sub}
        </text>
      )}
      {Array.from({ length: n }, (_, i) => (
        <rect
          key={i}
          data-block={kind}
          x={left + i * (BLOCK.w + BLOCK.gap)}
          y={y}
          width={BLOCK.w}
          height={BLOCK.h}
          rx={kind === 'stored' ? 4 : BLOCK.h / 2}
          fill={colour}
          stroke={INK}
          strokeWidth="2.5"
        />
      ))}
    </g>
  )
}

/** The lens's blocks for one moment of the last launch: the same number at every moment. */
export function LensBlocks({ squash, moment, words }: { squash: Squash; moment: Moment; words: { stored: string; moving: string; warming: string; sound: string } }) {
  const n = BLOCKS[squash]
  const pose = lensPose(squash, moment)
  if (moment === 'squashed') {
    return <Blocks n={n} x={Math.max(WALL_X + SPRING_LENGTH[squash] / 2 + 20, 150)} y={FLOOR_Y - 130} colour={PINK} kind="stored" caption={words.stored} testId="blocks-squashed" />
  }
  if (moment === 'moving') {
    return <Blocks n={n} x={pose.carX + CAR_W / 2} y={FLOOR_Y - 130} colour={GREEN} kind="action" caption={words.moving} testId="blocks-moving" />
  }
  // Stopped: the energy is now in the warmed floor along the car's path, and a little sound.
  const mid = (LAUNCH_X + stopX(squash) + CAR_W) / 2
  return (
    <g>
      <rect x={LAUNCH_X} y={FLOOR_Y - 4} width={stopX(squash) + CAR_W - LAUNCH_X} height="10" rx="5" fill={RED} opacity="0.55" />
      <Blocks n={n} x={mid} y={FLOOR_Y - 130} colour={RED} kind="action" caption={words.warming} sub={words.sound} testId="blocks-stopped" />
    </g>
  )
}
