import type { ReactElement } from 'react'
import { TILE_COLOUR } from '../ui/tiles'
import { FLIGHT, SECONDS, ballHeight, bellShake, flowAt, swingAngle } from './model'
import type { CaseId, Out, Plan } from './model'

/**
 * Ten Tokens' pictures, in the scene's units (viewBox 0 0 1024 508). The things themselves are in
 * ink and blue-greys; only the tokens, a model of energy, carry energy colours.
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

type Form = Out | 'electrical'

export interface BoxSpec {
  form: Form
  label: string
  x: number
  y: number
  w: number
  h: number
}

/** A token's place in a box: five to a row, two rows, centred. */
function slot(box: BoxSpec, i: number, size: number) {
  const gap = size * 1.25
  const rowW = 4 * gap + size
  return { x: box.x + (box.w - rowW) / 2 + (i % 5) * gap, y: box.y + box.h * 0.42 + Math.floor(i / 5) * size * 0.75 }
}

function Token({ x, y, form, size }: { x: number; y: number; form: Form; size: number }) {
  return <rect x={x} y={y} width={size} height={size * 0.6} rx={size * 0.3} stroke={INK} strokeWidth={size > 20 ? 2 : 1.5} style={{ fill: TILE_COLOUR[form] }} data-part="token" />
}

/**
 * The boxes and the tokens in them, `t` seconds in. Ten start in the first box; each leaves in turn
 * and rises in a small arc to its place in the box it goes to.
 */
export function TokenBoxes({ start, outs, plan, t, steady = false, size = 26 }: { start: BoxSpec; outs: Record<Out, BoxSpec | undefined>; plan: Plan; t: number; steady?: boolean; size?: number }) {
  const now = flowAt(plan, t, steady)
  const boxes = [start, ...(Object.values(outs).filter(Boolean) as BoxSpec[])]
  return (
    <g>
      {boxes.map((b) => {
        const count = b === start ? now.start : now.landed[b.form as Out]
        return (
          <g key={b.form} data-box={b === start ? 'start' : b.form} data-count={count}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="14" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
            <text x={b.x + b.w / 2} y={b.y + Math.min(30, b.h * 0.3)} fontSize={size > 20 ? 20 : 16} fontWeight="800" fill={INK} textAnchor="middle">
              {b.label}
            </text>
            {Array.from({ length: count }, (_, i) => {
              const at = slot(b, i, size)
              return <Token key={i} x={at.x} y={at.y} form={b.form} size={size} />
            })}
          </g>
        )
      })}
      {now.flying.map(({ k, to, part, slot: landing }) => {
        const from = slot(start, 9 - k, size)
        const dest = slot(outs[to]!, landing, size)
        const ease = part * part * (3 - 2 * part)
        return <Token key={k} x={from.x + (dest.x - from.x) * ease} y={from.y + (dest.y - from.y) * ease - 40 * Math.sin(Math.PI * part)} form={to} size={size} />
      })}
    </g>
  )
}

/** A swing seen from the side: an A-frame, and a seat on its ropes swinging from the top. */
function Swing({ t }: { t: number }) {
  const angle = (swingAngle(t) * 180) / Math.PI
  return (
    <g data-part="swing" data-angle={angle.toFixed(1)}>
      <path d="M170 480L300 200L430 480" {...line} stroke={INK} strokeWidth="10" />
      <path d="M170 480L300 200L430 480" {...line} stroke={MID} strokeWidth="4" />
      <path d="M230 360h140" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      {/* Ropes and seat turn together about the top, so the seat is always carried by its ropes */}
      <g transform={`rotate(${angle} 300 204)`}>
        <path d="M300 204V410" stroke={INK} strokeWidth="4" />
        <rect x="270" y="406" width="60" height="12" rx="4" fill={DARK} stroke={INK} strokeWidth="3.5" />
      </g>
      <circle cx="300" cy="204" r="8" fill={MID} stroke={INK} strokeWidth="3.5" />
    </g>
  )
}

/** A school bell on a bracket from the wall, rocking as it rings, with lines of sound that fade. */
function Bell({ t }: { t: number }) {
  const angle = (bellShake(t) * 180) / Math.PI
  const loud = Math.max(0, 1 - t / SECONDS)
  return (
    <g data-part="bell">
      <rect x="110" y="190" width="30" height="290" fill={MID} stroke={INK} strokeWidth="4" />
      <path d="M140 236H300" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M300 236v14" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <g transform={`rotate(${angle} 300 250)`}>
        {/* The clapper hangs out slightly below the rim so it can be seen ringing */}
        <path d="M300 256v86" stroke={DARK} strokeWidth="4" strokeLinecap="round" />
        <circle cx="300" cy="345" r="9" fill={DARK} stroke={INK} strokeWidth="3" />
        <path d="M254 330q0-80 46-80t46 80l12 14h-116z" fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M262 330h76" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>
      <g {...line} stroke={INK} strokeWidth="4" opacity={loud}>
        <path d="M378 270q16 22 0 44M398 254q28 38 0 76" />
        <path d="M222 270q-16 22 0 44M202 254q-28 38 0 76" />
      </g>
      <path d="M0 480H600" stroke={INK} strokeWidth="5" />
    </g>
  )
}

/** A ball bouncing lower each time, with its shadow on the floor growing as it comes down. */
function Ball({ t }: { t: number }) {
  const h = ballHeight(t)
  const r = 28
  const y = 480 - r - h
  return (
    <g data-part="ball" data-height={Math.round(h)}>
      <path d="M40 480H600" stroke={INK} strokeWidth="5" />
      <ellipse cx="300" cy="484" rx={30 - h / 14} ry="5" fill={MID} />
      <circle cx="300" cy={y} r={r} fill={PALE} stroke={INK} strokeWidth="5" />
      <path d={`M${300 - r + 4} ${y}q${r - 4} -14 ${2 * r - 8} 0`} {...line} stroke={DARK} strokeWidth="3" />
      <path d={`M${300 - r + 6} ${y + 9}q${r - 6} 12 ${2 * r - 12} 0`} {...line} stroke={DARK} strokeWidth="3" />
    </g>
  )
}

const CASE_PICTURE: Record<CaseId, (t: number) => ReactElement> = {
  swing: (t) => <Swing t={t} />,
  bell: (t) => <Bell t={t} />,
  ball: (t) => <Ball t={t} />,
}

const OUT_W = 320
const CASE_BOXES = (labels: Record<'start' | 'thermal' | 'sound', string>) => ({
  start: { form: 'kinetic' as Form, label: labels.start, x: 20, y: 14, w: OUT_W, h: 132 },
  outs: {
    kinetic: undefined,
    thermal: { form: 'thermal' as Form, label: labels.thermal, x: 352, y: 14, w: OUT_W, h: 132 },
    sound: { form: 'sound' as Form, label: labels.sound, x: 684, y: 14, w: OUT_W, h: 132 },
  },
})

/** Step 1: the case on the left, its ten tokens in boxes across the top. */
export function CaseScene({ id, t, plan, label, boxLabel, model }: { id: CaseId; t: number; plan: Plan; label: string; boxLabel: Record<'start' | 'thermal' | 'sound', string>; model: string }) {
  const boxes = CASE_BOXES(boxLabel)
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height="508" fill={WALL} />
      {CASE_PICTURE[id](t)}
      <TokenBoxes start={boxes.start} outs={boxes.outs} plan={plan} t={t} />
      <text x="20" y="172" fontSize="17" fontWeight="700" fill={INK}>
        {model}
      </text>
    </svg>
  )
}

/** A desk fan: base, stand, guard and four blades, turned by `angle` degrees, with its plug and cable. */
export function Fan({ x, y, scale = 1, angle, plug = true }: { x: number; y: number; scale?: number; angle: number; plug?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-part="fan" data-angle={Math.round(angle)}>
      {plug && (
        <>
          <path d="M-174 140q50 0 114 8" {...line} stroke={INK} strokeWidth="4" />
          <rect x="-196" y="126" width="22" height="26" rx="4" fill={PALE} stroke={INK} strokeWidth="3.5" />
        </>
      )}
      <rect x="-60" y="140" width="120" height="16" rx="6" fill={MID} stroke={INK} strokeWidth="4" />
      <path d="M0 140V70" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <circle cx="0" cy="0" r="74" fill={PALE} stroke={INK} strokeWidth="5" />
      <g transform={`rotate(${angle})`}>
        {[0, 90, 180, 270].map((a) => (
          <path key={a} transform={`rotate(${a})`} d="M0 0q-14-40 6-60q22 14 0 60z" fill={MID} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        ))}
      </g>
      <circle cx="0" cy="0" r="11" fill={DARK} stroke={INK} strokeWidth="3.5" />
      {/* The guard's wires, drawn over the blades */}
      <g {...line} stroke={INK} strokeWidth="2" opacity="0.55">
        <circle cx="0" cy="0" r="50" />
        <path d="M-74 0H74M0 -74V74" />
      </g>
    </g>
  )
}

/** The fan turns while switched on, slowing for its last half second; its angle comes from one clock. */
function fanAngle(t: number, running: boolean): number {
  if (!running && t === 0) return 0
  const end = SECONDS - FLIGHT
  const spin = 900
  return t < end ? spin * t : spin * end + spin * Math.min(t - end, 0.5) * (1 - Math.min(t - end, 0.5))
}

/** Step 2: the fan, its ten tokens going from Electrical into three boxes. */
export function FanScene({ t, running, plan, label, boxLabel, model }: { t: number; running: boolean; plan: Plan; label: string; boxLabel: Record<'electrical' | Out, string>; model: string }) {
  const w = 240
  const box = (form: Form, i: number): BoxSpec => ({ form, label: boxLabel[form], x: 20 + i * (w + 8), y: 14, w, h: 132 })
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height="508" fill={WALL} />
      <Fan x={250} y={320} angle={fanAngle(t, running || t > 0)} />
      <TokenBoxes start={box('electrical', 0)} outs={{ kinetic: box('kinetic', 1), thermal: box('thermal', 2), sound: box('sound', 3) }} plan={plan} t={t} steady />
      <text x="20" y="172" fontSize="17" fontWeight="700" fill={INK}>
        {model}
      </text>
    </svg>
  )
}

/** Step 3: two fans side by side, each with its own four small boxes. */
export function FansScene({ t, running, plans, names, label, boxLabel, model }: { t: number; running: boolean; plans: Record<'a' | 'b', Plan>; names: Record<'a' | 'b', string>; label: string; boxLabel: Record<'electrical' | Out, string>; model: string }) {
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height="508" fill={WALL} />
      {(['a', 'b'] as const).map((id, half) => {
        const x0 = 20 + half * 502
        const box = (form: Form, i: number): BoxSpec => ({ form, label: boxLabel[form], x: x0 + 170 + (i % 2) * 160, y: 14 + Math.floor(i / 2) * 136, w: 152, h: 128 })
        return (
          <g key={id} data-fan={id}>
            <text x={x0 + 78} y="40" fontSize="22" fontWeight="800" fill={INK} textAnchor="middle">
              {names[id]}
            </text>
            <Fan x={x0 + 86} y={146} scale={0.62} plug={false} angle={fanAngle(t, running || t > 0) * (id === 'a' ? 1 : 0.6)} />
            <TokenBoxes start={box('electrical', 0)} outs={{ kinetic: box('kinetic', 1), thermal: box('thermal', 2), sound: box('sound', 3) }} plan={plans[id]} t={t} steady size={18} />
          </g>
        )
      })}
      <text x="20" y="298" fontSize="16" fontWeight="700" fill={INK}>
        {model}
      </text>
    </svg>
  )
}
