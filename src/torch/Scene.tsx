import type { ReactNode } from 'react'
import { SceneLabel } from '../ui/SceneLabel'
import { BATTERY_ORDER, BATTERY_SIZE, BATTERY_SPOT, BLOCKS, BODY, BULB, SPACE, TABLE_Y } from './model'
import type { BatteryId, Moment } from './model'

/**
 * Battery and Torch: a torch drawn cut open, so its battery space, metal strips, switch and
 * bulb show, lying on a table beside three batteries. Ink and blue-greys; energy colours
 * appear only in the lens.
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'
const INSIDE = '#E2E8F0'
const ORANGE = '#D9700F'
const BLUE = '#1F6FD6'
const YELLOW = '#C79200'
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Where each battery stands on the table, as a box for the tappable area. */
export const BATTERY_BOX: Record<BatteryId, { x: number; y: number; w: number; h: number }> = {
  big: { x: 20, y: 212, w: 82, h: 188 },
  medium: { x: 222, y: 228, w: 68, h: 172 },
  tiny: { x: 400, y: 352, w: 74, h: 48 },
}

/** A battery standing on the table: a cylinder seen from the side, its + end at the top. */
function StandingBattery({ id }: { id: BatteryId }) {
  const { length, thick } = BATTERY_SIZE[id]
  const x = BATTERY_SPOT[id]
  if (id === 'tiny') {
    // A coin cell lying flat: wide and thin.
    return (
      <g data-battery={id}>
        <rect x={x} y={TABLE_Y - 12} width={thick} height="12" rx="4" fill={PALE} stroke={INK} strokeWidth="4" />
        <path d={`M${x + 12} ${TABLE_Y - 6}h8M${x + 16} ${TABLE_Y - 10}v8`} {...line} stroke={INK} strokeWidth="2.5" />
      </g>
    )
  }
  const top = TABLE_Y - length
  return (
    <g data-battery={id}>
      <rect x={x + thick / 2 - 7} y={top - 8} width="14" height="10" rx="2" fill={INK} />
      <rect x={x} y={top} width={thick} height={length} rx="8" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d={`M${x + thick / 2 - 8} ${top + 24}h16M${x + thick / 2} ${top + 16}v16M${x + thick / 2 - 8} ${TABLE_Y - 22}h16`} {...line} stroke={INK} strokeWidth="4" />
    </g>
  )
}

/** The battery inside the torch, lying along the battery space with its + end towards the bulb. */
function BatteryInside({ id }: { id: BatteryId }) {
  const { length, thick } = BATTERY_SIZE[id]
  const mid = (SPACE.top + SPACE.bottom) / 2
  const x = SPACE.from + 2
  return (
    <g data-inside={id}>
      <rect x={x} y={mid - thick / 2} width={length} height={thick} rx={id === 'tiny' ? 3 : 7} fill={PALE} stroke={INK} strokeWidth="4" />
      {id !== 'tiny' && (
        <>
          <rect x={x + length} y={mid - 6} width="6" height="12" rx="2" fill={INK} />
          <path d={`M${x + 14} ${mid}h12M${x + length - 26} ${mid}h12M${x + length - 20} ${mid - 6}v12`} {...line} stroke={INK} strokeWidth="3" />
        </>
      )}
    </g>
  )
}

interface SceneProps {
  inTorch: BatteryId | null
  on: boolean
  /** The bulb is lit: switched on with a battery that fits. */
  shining: boolean
  /** Batteries still standing on the table. */
  onTable: readonly BatteryId[]
  label: string
  parts: { wire: string; bulb: string }
  dimmed?: boolean
  children?: ReactNode
}

export function TorchScene({ inTorch, on, shining, onTable, label, parts, dimmed = false, children }: SceneProps) {
  const right = BODY.x + BODY.w
  const mid = BODY.y + BODY.h / 2
  const switchX = 650
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height={TABLE_Y} fill={WALL} />
      <rect x="0" y={TABLE_Y} width="1024" height={508 - TABLE_Y} fill="#DCE3EC" />
      <path d={`M0 ${TABLE_Y}H1024`} stroke={INK} strokeWidth="5" />

      {BATTERY_ORDER.filter((b) => onTable.includes(b)).map((b) => (
        <StandingBattery key={b} id={b} />
      ))}

      {/* The torch: little feet, a body cut open, a head with the bulb, and a lens */}
      <path d={`M${BODY.x + 40} ${BODY.y + BODY.h}v20M${right - 40} ${BODY.y + BODY.h}v20`} {...line} stroke={INK} strokeWidth="6" />
      <rect x={BODY.x} y={BODY.y} width={BODY.w} height={BODY.h} rx="14" fill={PALE} stroke={INK} strokeWidth="5" />
      <rect x={SPACE.from - 6} y={SPACE.top - 6} width={SPACE.to - SPACE.from + 14} height={SPACE.bottom - SPACE.top + 12} rx="6" fill={INSIDE} stroke={MID} strokeWidth="3" />
      {/* The spring at the back of the battery space, and the contact at its front */}
      <path d={`M${SPACE.from - 2} ${SPACE.top + 2}l6 6-6 6 6 6-6 6 6 6-6 6`} {...line} stroke={DARK} strokeWidth="3" />
      <rect x={SPACE.to + 4} y={mid - 7} width="6" height="14" rx="2" fill={DARK} />
      {inTorch && <BatteryInside id={inTorch} />}
      {/* Metal strips: front contact to the bulb, and back round the top through the switch */}
      <g {...line} stroke={DARK} strokeWidth="5" data-part="wire">
        <path d={`M${SPACE.to + 10} ${mid}H${BULB.x - 22}`} />
        <path d={`M${SPACE.from - 2} ${SPACE.top - 2}V${BODY.y + 8}H${switchX - 16}`} />
        <path d={`M${switchX + 16} ${BODY.y + 8}H${BULB.x - 17}V${BULB.y - 8}`} />
        {/* The switch closes the gap in the strip when it is on */}
        {on && <path d={`M${switchX - 16} ${BODY.y + 8}H${switchX + 16}`} />}
      </g>
      <rect x={switchX - 26} y={BODY.y - 12} width="52" height="12" rx="4" fill={MID} stroke={INK} strokeWidth="3" />
      <rect x={on ? switchX + 2 : switchX - 22} y={BODY.y - 18} width="20" height="16" rx="4" fill={INK} data-switch={on ? 'on' : 'off'} />
      {/* The head and the bulb */}
      <path d={`M${right} ${BODY.y}L${right + 80} ${BODY.y - 20}V${TABLE_Y}L${right} ${BODY.y + BODY.h}Z`} fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <rect x={BULB.x - 22} y={BULB.y - 8} width="10" height="16" rx="2" fill={DARK} />
      <circle cx={BULB.x} cy={BULB.y} r="16" fill={shining ? '#FFFFFF' : PALE} stroke={INK} strokeWidth="4" />
      <path d={`M${BULB.x - 7} ${BULB.y + 4}l4-9 3 7 3-7 4 9`} {...line} stroke={INK} strokeWidth="2.5" />
      <ellipse cx={right + 82} cy={(BODY.y - 20 + TABLE_Y) / 2} rx="6" ry="60" fill={shining ? '#FFFFFF' : PALE} stroke={INK} strokeWidth="4" />
      {shining && (
        <g {...line} stroke={INK} strokeWidth="5" data-part="beam">
          <path d={`M${right + 96} ${mid}h36M${right + 94} ${mid - 34}l30-18M${right + 94} ${mid + 34}l30 18`} />
        </g>
      )}
      {!dimmed && (
        <>
          <SceneLabel x={(SPACE.to + BULB.x) / 2} y={mid + 26} text={parts.wire} />
          <SceneLabel x={BULB.x} y={BULB.y - 26} text={parts.bulb} />
        </>
      )}
      {dimmed && <rect x="0" y="0" width="1024" height="508" fill="#FFFFFF" opacity="0.35" />}
      {children}
    </svg>
  )
}

const B = { w: 34, h: 22, gap: 8 }

function Blocks({ x, y, colour, kind, caption, sub, testId }: { x: number; y: number; colour: string; kind: 'stored' | 'action'; caption: string; sub?: string; testId: string }) {
  const width = BLOCKS * B.w + (BLOCKS - 1) * B.gap
  const left = x - width / 2
  return (
    <g data-testid={testId}>
      <SceneLabel x={x} y={y - 12} text={caption} />
      {Array.from({ length: BLOCKS }, (_, i) => (
        <rect key={i} data-block={kind} x={left + i * (B.w + B.gap)} y={y} width={B.w} height={B.h} rx={kind === 'stored' ? 4 : B.h / 2} fill={colour} stroke={INK} strokeWidth="2.5" />
      ))}
      {sub && <SceneLabel x={x} y={y + B.h + 22} text={sub} size={16} />}
    </g>
  )
}

/** The lens's blocks: the same three, stored in the battery, carried along the wire, shining out of the bulb. */
export function LensBlocks({ moment, words }: { moment: Moment; words: { stored: string; carried: string; shining: string; warming: string } }) {
  if (moment === 'off') return <Blocks x={(SPACE.from + SPACE.to) / 2} y={BODY.y - 52} colour={ORANGE} kind="stored" caption={words.stored} testId="blocks-off" />
  if (moment === 'wire') return <Blocks x={(SPACE.to + BULB.x) / 2} y={BODY.y - 52} colour={BLUE} kind="action" caption={words.carried} testId="blocks-wire" />
  return <Blocks x={BULB.x + 30} y={BODY.y - 80} colour={YELLOW} kind="action" caption={words.shining} sub={words.warming} testId="blocks-bulb" />
}
