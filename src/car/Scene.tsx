import { Detective } from '../ui/Detective'
import { SceneLabel } from '../ui/SceneLabel'
import { TILE_COLOUR } from '../ui/tiles'
import { CAR_W, GOES, START_X, TOKENS, leaveTime, travelled } from './model'
import type { Clue, Destination, Floor, TokensNow } from './model'

/**
 * The Stopped Car's pictures, in the scene's units (viewBox 0 0 1024 508). Ink and blue-greys;
 * energy colours appear only on clues once found and on the tokens, which are a model of energy.
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const FLOOR_Y = 400
const WHEEL_R = 9

/** The toy car with its back at `x` and its bottom at `y`. Its wheels turn by how far it has rolled. */
function Car({ x, y, rolled }: { x: number; y: number; rolled: number }) {
  const turn = (rolled / WHEEL_R) * (180 / Math.PI)
  return (
    <g data-part="car" transform={`translate(${x} 0)`}>
      <path d={`M0 ${y - 9}v-24q0-6 6-6h14l14-18h28l14 18h2q6 0 6 6v24z`} fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d={`M38 ${y - 52}h22l10 14H30z`} fill={MID} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {[20, CAR_W - 20].map((wx) => (
        <g key={wx} transform={`rotate(${turn} ${wx} ${y - WHEEL_R})`} data-part="wheel">
          <circle cx={wx} cy={y - WHEEL_R} r={WHEEL_R} fill={DARK} stroke={INK} strokeWidth="4" />
          <path d={`M${wx - 6} ${y - WHEEL_R}H${wx + 6}`} stroke={PALE} strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

/**
 * A smooth floor is a plain line; a carpet is a thick, soft band of looped pile, and the car rides
 * on top of it. `depth` is how far the floor's own band reaches down.
 */
const CARPET = 14
function Ground({ y, floor, from = 0, to = 1024, depth = 508 - y }: { y: number; floor: Floor; from?: number; to?: number; depth?: number }) {
  const loops = Math.floor((to - from) / 9)
  return (
    <g data-part={floor === 'carpet' ? 'carpet' : 'floor'}>
      <rect x={from} y={y} width={to - from} height={depth} fill="#DCE3EC" />
      <path d={`M${from} ${y}H${to}`} stroke={INK} strokeWidth="5" />
      {floor === 'carpet' && (
        <>
          <rect x={from} y={y - CARPET} width={to - from} height={CARPET} fill="#9AA8BC" />
          {/* The pile: rows of small loops, close together, as a carpet looks from the side */}
          <path d={Array.from({ length: loops }, (_, i) => `M${from + i * 9} ${y - 3}q4.5 -${CARPET + 2} 9 0`).join('')} {...line} stroke={DARK} strokeWidth="2.5" />
          <path d={`M${from} ${y - CARPET}H${to}`} stroke={INK} strokeWidth="2" strokeDasharray="3 6" />
        </>
      )}
    </g>
  )
}

const top = (y: number, floor: Floor) => (floor === 'carpet' ? y - CARPET + 2 : y)

/** Warming: small wavy lines rising. */
function Wiggles({ x, y, n = 2, colour }: { x: number; y: number; n?: number; colour: string }) {
  return (
    <g {...line} strokeWidth="3" style={{ stroke: colour }}>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={`M${x + i * 10} ${y}q-4-5 0-10t0-10`} />
      ))}
    </g>
  )
}

interface RollProps {
  /** How far the car has rolled from its start. */
  distance: number
  found: readonly Clue[]
  label: string
}

/** Step 1: the detective has pushed the car along a smooth floor. Clues show only once found, in colour. */
export function RollScene({ distance, found, label }: RollProps) {
  const x = START_X + distance
  const warm = TILE_COLOUR.thermal
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height={FLOOR_Y} fill={WALL} />
      <Ground y={FLOOR_Y} floor="smooth" />
      <Detective x={40} ground={FLOOR_Y} />
      {/* The detective's arm, out where the push ended */}
      <path d={`M112 ${FLOOR_Y - 50}q30 6 54 18`} {...line} stroke={INK} strokeWidth="7" />
      <path d={`M112 ${FLOOR_Y - 50}q30 6 54 18`} {...line} stroke={MID} strokeWidth="3" />
      {found.includes('floor') && distance > 0 && (
        <g data-clue="floor">
          <path d={`M${START_X + 20} ${FLOOR_Y + 9}H${x + CAR_W - 20}`} {...line} strokeWidth="4" strokeDasharray="10 9" style={{ stroke: warm }} />
          {Array.from({ length: Math.max(1, Math.floor(distance / 120)) }, (_, i) => (
            <Wiggles key={i} x={START_X + 60 + i * 120} y={FLOOR_Y + 34} colour={warm} />
          ))}
        </g>
      )}
      <Car x={x} y={FLOOR_Y} rolled={distance} />
      {found.includes('wheels') && (
        <g data-clue="wheels">
          {[20, CAR_W - 20].map((wx) => (
            <circle key={wx} cx={x + wx} cy={FLOOR_Y - WHEEL_R} r={WHEEL_R + 6} fill="none" strokeWidth="3" strokeDasharray="5 4" style={{ stroke: warm }} />
          ))}
        </g>
      )}
      {found.includes('sound') && (
        <g data-clue="sound" {...line} strokeWidth="4" style={{ stroke: TILE_COLOUR.sound }}>
          <path d={`M${x + CAR_W + 12} ${FLOOR_Y - 30}q9 12 0 24M${x + CAR_W + 24} ${FLOOR_Y - 40}q16 22 0 44`} />
        </g>
      )}
    </svg>
  )
}

/** Where one token sits in a box: five to a row, two rows. */
const BOX_W = 180
const BOX_H = 150
const BOX_Y = 14
const BOX_X = { kinetic: 20, thermal: 212, sound: 404 } as const
type Box = keyof typeof BOX_X
function slot(box: Box, i: number) {
  return { x: BOX_X[box] + 13 + (i % 5) * 32, y: BOX_Y + 62 + Math.floor(i / 5) * 32 }
}

function Token({ x, y, form }: { x: number; y: number; form: Box }) {
  return <rect x={x} y={y} width="26" height="16" rx="8" stroke={INK} strokeWidth="2" style={{ fill: TILE_COLOUR[form] }} data-part="token" />
}

interface TokenProps {
  distance: number
  tokens: TokensNow
  label: string
  boxLabel: Record<Box, string>
  model: string
}

/**
 * Step 2: ten tokens for the car's moving energy, in three boxes above the floor. A token on its
 * way rises in a small arc from its place in Moving to the next place in its new box.
 */
export function TokenScene({ distance, tokens, label, boxLabel, model }: TokenProps) {
  const x = START_X + distance
  const landedBefore = (k: number, to: Destination) => GOES.slice(0, k).filter((d) => d === to).length
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height={FLOOR_Y} fill={WALL} />
      <Ground y={FLOOR_Y} floor="smooth" />
      <Detective x={40} ground={FLOOR_Y} />
      <path d={`M112 ${FLOOR_Y - 50}q30 6 54 18`} {...line} stroke={INK} strokeWidth="7" />
      <path d={`M112 ${FLOOR_Y - 50}q30 6 54 18`} {...line} stroke={MID} strokeWidth="3" />
      <Car x={x} y={FLOOR_Y} rolled={distance} />
      {(Object.keys(BOX_X) as Box[]).map((box) => (
        <g key={box} data-box={box} data-count={tokens[box]}>
          <rect x={BOX_X[box]} y={BOX_Y} width={BOX_W} height={BOX_H} rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
          <text x={BOX_X[box] + BOX_W / 2} y={BOX_Y + 34} fontSize="20" fontWeight="800" fill={INK} textAnchor="middle">
            {boxLabel[box]}
          </text>
          {Array.from({ length: tokens[box] }, (_, i) => {
            const at = slot(box, i)
            return <Token key={i} x={at.x} y={at.y} form={box} />
          })}
        </g>
      ))}
      {tokens.flying.map(({ k, to, part }) => {
        const from = slot('kinetic', TOKENS - 1 - k)
        const dest = slot(to, landedBefore(k, to))
        const ease = part * part * (3 - 2 * part)
        return <Token key={k} x={from.x + (dest.x - from.x) * ease} y={from.y + (dest.y - from.y) * ease - 40 * Math.sin(Math.PI * part)} form={to} />
      })}
      <text x={20} y={BOX_Y + BOX_H + 28} fontSize="17" fontWeight="700" fill={INK}>
        {model}
      </text>
    </svg>
  )
}

/** Step 3's two lanes: the same car on a smooth floor above and on a carpet below. */
const LANE: Record<Floor, number> = { smooth: 300, carpet: 470 }
const LANE_START = 60
const STRIP_X = 800

interface FloorsProps {
  /** Seconds since both cars were pushed: they move together, so one value draws both. */
  t: number
  label: string
  laneLabel: Record<Floor, string>
}

export function FloorsScene({ t, label, laneLabel }: FloorsProps) {
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height="508" fill={WALL} />
      {(['smooth', 'carpet'] as Floor[]).map((floor) => {
        const y = LANE[floor]
        const d = travelled(floor, t)
        return (
          <g key={floor} data-lane={floor} data-distance={Math.round(d)}>
            <Ground y={y} floor={floor} to={1024} depth={floor === 'smooth' ? 34 : 508 - y} />
            <Car x={LANE_START + d} y={top(y, floor)} rolled={d} />
            <SceneLabel x={LANE_START + 70} y={y + 26} text={laneLabel[floor]} />
            {/* This car's ten tokens: each turns from Moving to where it went as the car slows. */}
            <g data-part="strip">
              {Array.from({ length: TOKENS }, (_, k) => (
                <rect
                  key={k}
                  x={STRIP_X + k * 21}
                  y={y - 44}
                  width="17"
                  height="12"
                  rx="6"
                  stroke={INK}
                  strokeWidth="1.5"
                  style={{ fill: TILE_COLOUR[t >= leaveTime(floor, k) ? GOES[k] : 'kinetic'] }}
                />
              ))}
            </g>
          </g>
        )
      })}
    </svg>
  )
}
