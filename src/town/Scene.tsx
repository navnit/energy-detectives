import type { ReactNode } from 'react'
import { TILE_COLOUR } from '../ui/tiles'
import { MAP_AT } from './layout'
import type { DeviceId, JobId, SourceId } from './model'

/**
 * Spark Town's pictures. Each place is drawn in a 220 by 170 box, in ink and blue-greys while it
 * needs help; once it works, what it does takes its energy colour (the reward for fixing it).
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const GROUND = 150

/** `t` runs from 0 to 1 while the job is first made to work; 1 once it works. */
interface PlaceProps {
  working: boolean
  t: number
  /** The source chosen for the job, where the picture shows it (the cart's ramp or spring). */
  source?: SourceId | null
}

function Sign({ working }: PlaceProps) {
  return (
    <>
      <circle cx="186" cy="30" r="14" fill={PALE} stroke={INK} strokeWidth="3" />
      <path d="M186 8v-4M208 30h4M170 14l-3-3M202 14l3-3" {...line} stroke={INK} strokeWidth="2.5" />
      <path d={`M110 ${GROUND}V84M96 ${GROUND}h28`} {...line} stroke={INK} strokeWidth="6" />
      <rect x="52" y="42" width="116" height="46" rx="8" stroke={INK} strokeWidth="4" style={{ fill: working ? TILE_COLOUR.light : PALE }} />
      <path d="M68 58h84M68 72h56" {...line} stroke={INK} strokeWidth="3.5" />
      {working && (
        <g {...line} strokeWidth="3" style={{ stroke: TILE_COLOUR.light }}>
          <path d="M40 46l-12-6M40 66h-14M40 84l-12 6M180 46l12-6M180 66h14M180 84l12 6" />
        </g>
      )}
      <path d={`M24 ${GROUND}H196`} stroke={INK} strokeWidth="3" />
    </>
  )
}

function Torch({ working }: PlaceProps) {
  return (
    <>
      <path d="M30 34q8-10 18-6-10 4-8 14-6-2-10-8z" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d={`M40 ${GROUND}V70l70-40 70 40v${GROUND - 70}z`} fill={MID} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <rect x="62" y="84" width="96" height="58" rx="6" fill={DARK} stroke={INK} strokeWidth="3" />
      {working && <path d="M104 116L156 92V140z" style={{ fill: TILE_COLOUR.light }} opacity="0.9" />}
      <rect x="70" y="110" width="30" height="12" rx="4" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d="M100 108l6-4v24l-6-4z" fill={PALE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
    </>
  )
}

function Bell({ working, t }: PlaceProps) {
  const rock = working ? Math.sin(t * 40) * 8 * (1 - t * 0.5) : 0
  return (
    <>
      <path d={`M30 ${GROUND}V64h160v${GROUND - 64}z`} fill={PALE} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M22 66L110 22l88 44" {...line} stroke={INK} strokeWidth="5" />
      <rect x="92" y="112" width="36" height="38" fill={MID} stroke={INK} strokeWidth="3" />
      <path d="M56 84h26v18H56zM138 84h26v18h-26z" fill={MID} stroke={INK} strokeWidth="3" />
      <g transform={`rotate(${rock} 110 46)`}>
        <path d="M96 66q0-20 14-20t14 20l4 4h-36z" stroke={INK} strokeWidth="3" strokeLinejoin="round" style={{ fill: working ? TILE_COLOUR.sound : PALE }} />
      </g>
      {working && (
        <g {...line} strokeWidth="3.5" style={{ stroke: TILE_COLOUR.sound }}>
          <path d="M136 50q8 10 0 20M146 42q14 18 0 36M84 50q-8 10 0 20M74 42q-14 18 0 36" />
        </g>
      )}
    </>
  )
}

function Pump({ working, t }: PlaceProps) {
  const flow = working ? Math.min(1, t * 1.5 + (t >= 1 ? 1 : 0)) : 0
  return (
    <>
      {/* The well: a round stone wall, its back drawn first */}
      <ellipse cx="62" cy="112" rx="40" ry="12" fill={DARK} stroke={INK} strokeWidth="3" />
      <path d={`M22 112v${GROUND - 112}q40 14 80 0v-${GROUND - 112}`} fill={MID} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {/* The pump and its pipe over to the trough */}
      <rect x="54" y="62" width="18" height="50" rx="4" fill={PALE} stroke={INK} strokeWidth="3.5" />
      <path d="M63 66h70v30" {...line} stroke={INK} strokeWidth="7" />
      <path d={`M120 120h80v${GROUND - 120 - 4}h-80z`} fill={PALE} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      {working && (
        <g data-part="water">
          <path d={`M133 98v${22 * flow}`} {...line} strokeWidth="6" stroke={DARK} />
          <path d="M126 104q-6 6 0 12M140 104q6 6 0 12" {...line} strokeWidth="3" style={{ stroke: TILE_COLOUR.kinetic }} />
          <path d="M124 128h72" {...line} strokeWidth="4" stroke={DARK} opacity={flow} />
        </g>
      )}
    </>
  )
}

function Cart({ working, t, source }: PlaceProps) {
  // The cart starts beside what pushes it, and rolls on to the shop once the job works.
  const START = 46
  const x = working ? START + 80 * (t >= 1 ? 1 : 1 - (1 - t) * (1 - t)) : START
  const done = working && t >= 1
  // The ball rolls down the ramp and stops at its foot, against the cart's start.
  const ball = source === 'ramp' ? (working ? { x: 34, y: GROUND - 8 } : { x: 8, y: GROUND - 46 }) : null
  // The spring is squashed against the cart, then springs back to its own length.
  const springEnd = working ? 40 : START
  return (
    <>
      <path d={`M0 ${GROUND}H220`} stroke={INK} strokeWidth="4" />
      {source === 'ramp' && (
        <g data-part="ramp">
          <path d={`M2 ${GROUND}V${GROUND - 38}L44 ${GROUND}z`} fill={MID} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          {ball && <circle cx={ball.x} cy={ball.y} r="7" fill={PALE} stroke={INK} strokeWidth="3" />}
        </g>
      )}
      {source === 'spring' && (
        <g data-part="spring">
          <rect x="2" y={GROUND - 40} width="7" height="40" fill={MID} stroke={INK} strokeWidth="3" />
          <path
            d={`M9 ${GROUND - 24}${Array.from({ length: 5 }, (_, i) => { const step = (springEnd - 9) / 5; return `L${9 + step * (i + 0.25)} ${GROUND - 32}L${9 + step * (i + 0.75)} ${GROUND - 16}` }).join('')}L${springEnd} ${GROUND - 24}`}
            {...line}
            stroke={INK}
            strokeWidth="3"
          />
        </g>
      )}
      {/* The shop at the end of the road */}
      <rect x="156" y="64" width="58" height={GROUND - 64} fill={PALE} stroke={INK} strokeWidth="4" />
      <path d="M150 64h70l-6 16h-58z" fill={MID} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="174" y="104" width="22" height="46" fill={MID} stroke={INK} strokeWidth="3" />
      <g transform={`translate(${x} 0)`} data-part="cart">
        <rect x="0" y="112" width="48" height="24" rx="4" fill={PALE} stroke={INK} strokeWidth="3.5" />
        {[10, 38].map((wx) => (
          <g key={wx} transform={`rotate(${((x - 20) / 7) * (180 / Math.PI)} ${wx} 142)`}>
            <circle cx={wx} cy="142" r="7" fill={DARK} stroke={INK} strokeWidth="3" />
            <path d={`M${wx - 4} 142h8`} stroke={PALE} strokeWidth="2.5" />
          </g>
        ))}
      </g>
      {working && !done && <path d={`M${x - 20} 120h14M${x - 24} 130h14`} {...line} strokeWidth="3" style={{ stroke: TILE_COLOUR.kinetic }} />}
    </>
  )
}

function Cool({ working, t }: PlaceProps) {
  const turn = working ? (t >= 1 ? 30 : t * 900) : 0
  return (
    <>
      <rect x="20" y="20" width="180" height={GROUND - 20} rx="6" fill={PALE} stroke={INK} strokeWidth="4" />
      <path d="M40 40h60v44H40z" fill={MID} stroke={INK} strokeWidth="3" />
      <path d="M70 40v44M40 62h60" stroke={INK} strokeWidth="2" />
      <path d={`M150 ${GROUND}V108M136 ${GROUND}h28`} {...line} stroke={INK} strokeWidth="5" />
      <circle cx="150" cy="84" r="26" fill={PALE} stroke={INK} strokeWidth="3.5" />
      <g transform={`rotate(${turn} 150 84)`}>
        {/* Once it works, the fan keeps turning: it is switched on */}
        <g className={working && t >= 1 ? 'fan-spin' : undefined}>
          <circle cx="150" cy="84" r="24" fill="none" />
          {[0, 120, 240].map((a) => (
            <path key={a} transform={`rotate(${a} 150 84)`} d="M150 84q-8-18 2-22q10 8-2 22z" fill={MID} stroke={INK} strokeWidth="2.5" />
          ))}
        </g>
      </g>
      {working && (
        <g {...line} strokeWidth="3" style={{ stroke: TILE_COLOUR.kinetic }}>
          <path d="M112 74q-6-4-12 0t-12 0M112 92q-6-4-12 0t-12 0M110 110q-6-4-12 0t-12 0" />
        </g>
      )}
    </>
  )
}

function Village({ working }: PlaceProps) {
  return (
    <>
      <path d={`M0 ${GROUND}Q56 40 118 ${GROUND}`} fill={MID} stroke={INK} strokeWidth="4" />
      {/* The full water tank on the hilltop: a round tank with water showing at its top */}
      <path d="M34 92V62q0-8 24-8t24 8v30z" fill={PALE} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <ellipse cx="58" cy="62" rx="24" ry="7" fill={DARK} stroke={INK} strokeWidth="3" />
      <path d="M40 74q4-3 8 0t8 0 8 0 8 0 8 0" {...line} stroke={DARK} strokeWidth="2.5" />
      {/* Its pipe runs down the hill to the turbine house, which has a wheel inside */}
      <path d="M80 86q22 18 34 46" {...line} stroke={INK} strokeWidth="5" />
      <rect x="106" y="122" width="36" height="28" fill={PALE} stroke={INK} strokeWidth="3" />
      <circle cx="124" cy="136" r="8" fill={MID} stroke={INK} strokeWidth="2.5" />
      <path d="M124 128v16M116 136h16" stroke={INK} strokeWidth="2" />
      {[148, 182].map((hx, i) => (
        <g key={hx}>
          <path d={`M${hx} ${GROUND}V${108 - i * 4}l14-12 14 12V${GROUND}z`} fill={PALE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <rect x={hx + 8} y={118 - i * 4} width="12" height="12" stroke={INK} strokeWidth="2.5" style={{ fill: working ? TILE_COLOUR.light : DARK }} />
        </g>
      ))}
    </>
  )
}

const PLACE: Record<JobId, (p: PlaceProps) => ReactNode> = {
  sign: (p) => <Sign {...p} />,
  torch: (p) => <Torch {...p} />,
  bell: (p) => <Bell {...p} />,
  pump: (p) => <Pump {...p} />,
  cart: (p) => <Cart {...p} />,
  cool: (p) => <Cool {...p} />,
  village: (p) => <Village {...p} />,
}

/** One place, in its own 220 by 170 box, at `x`, `y` and `scale`. */
export function Place({ id, working, t = 1, x = 0, y = 0, scale = 1, source = null }: { id: JobId; working: boolean; t?: number; x?: number; y?: number; scale?: number; source?: SourceId | null }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-place={id} data-working={working}>
      {PLACE[id]({ working, t, source })}
    </g>
  )
}

export function TownMap({ working, label, sources = {} }: { working: readonly JobId[]; label: string; sources?: Partial<Record<JobId, SourceId>> }) {
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height="508" fill={WALL} />
      {/* The roads between the places */}
      <path d="M0 236H1024M0 490H1024" stroke={MID} strokeWidth="14" />
      {(Object.keys(MAP_AT) as JobId[]).map((id) => (
        <Place key={id} id={id} working={working.includes(id)} x={MAP_AT[id].x} y={MAP_AT[id].y} source={sources[id] ?? null} />
      ))}
    </svg>
  )
}

/** A job's place, large, for Fix it. */
export function JobPicture({ id, working, t, label, source = null }: { id: JobId; working: boolean; t: number; label: string; source?: SourceId | null }) {
  return (
    <svg viewBox="0 0 220 170" width="440" height="340" role="img" aria-label={label} className="town-picture">
      <rect x="0" y="0" width="220" height="170" fill={WALL} />
      <Place id={id} working={working} t={t} source={source} />
    </svg>
  )
}

const ICON: Record<SourceId | DeviceId, ReactNode> = {
  battery: (
    <>
      <rect x="6" y="12" width="26" height="16" rx="3" fill={MID} stroke={INK} strokeWidth="2.5" />
      <rect x="32" y="16" width="4" height="8" fill={INK} />
    </>
  ),
  socket: (
    <>
      <rect x="6" y="6" width="28" height="28" rx="6" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d="M15 16v8M25 16v8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  solar: (
    <>
      <path d="M6 28l6-18h22l-6 18z" fill={MID} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M15 10l-4 18M23 10l-4 18" stroke={INK} strokeWidth="1.5" />
    </>
  ),
  wind: (
    <>
      <path d="M20 36V18" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M20 18V4M20 18l-12 7M20 18l12 7" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  tank: (
    <>
      <rect x="8" y="6" width="24" height="18" rx="3" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d="M11 14h18" stroke={DARK} strokeWidth="2" />
      <path d="M12 24v12M28 24v12" stroke={INK} strokeWidth="2.5" />
    </>
  ),
  spring: <path d="M4 20l4-8 4 16 4-16 4 16 4-16 4 16 4-16 4 8" {...line} stroke={INK} strokeWidth="2.5" />,
  ramp: (
    <>
      <path d="M4 34h32L4 12z" fill={MID} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="10" cy="9" r="5" fill={PALE} stroke={INK} strokeWidth="2.5" />
    </>
  ),
  lamp: (
    <>
      <path d="M12 6h16l5 14H7z" fill={PALE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M20 20v14M12 34h16" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  torch: (
    <>
      <rect x="4" y="15" width="20" height="10" rx="3" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d="M24 14l6-4v20l-6-4z" fill={MID} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M33 20h4M32 13l3-2M32 27l3 2" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  bell: <path d="M8 28q0-20 12-20t12 20l3 3H5z" fill={PALE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />,
  fan: (
    <>
      <circle cx="20" cy="18" r="14" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d="M20 18q-4-9 1-11 5 4-1 11zM20 18q9-4 11 1-4 5-11-1zM20 18q-5 8-10 5 1-6 10-5z" fill={MID} stroke={INK} strokeWidth="1.5" />
      <path d="M20 32v6" stroke={INK} strokeWidth="2.5" />
    </>
  ),
  heater: (
    <>
      <rect x="4" y="10" width="32" height="22" rx="4" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d="M11 13v16M18 13v16M25 13v16M32 13v16" stroke={INK} strokeWidth="2" />
    </>
  ),
  pump: (
    <>
      <rect x="8" y="10" width="12" height="26" rx="3" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d="M14 14h18v8" {...line} stroke={INK} strokeWidth="3.5" />
      <path d="M32 26v6" stroke={DARK} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  cart: (
    <>
      <rect x="4" y="12" width="32" height="14" rx="3" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <circle cx="12" cy="30" r="4" fill={DARK} stroke={INK} strokeWidth="2" />
      <circle cx="28" cy="30" r="4" fill={DARK} stroke={INK} strokeWidth="2" />
    </>
  ),
  generator: (
    <>
      <circle cx="13" cy="20" r="9" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <path d="M13 11v18M4 20h18" stroke={INK} strokeWidth="2" />
      <rect x="24" y="12" width="12" height="16" rx="2" fill={MID} stroke={INK} strokeWidth="2.5" />
    </>
  ),
}

/** A small picture of a source or a device, for its button. */
export function ChoiceIcon({ id }: { id: SourceId | DeviceId }) {
  return (
    <svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true" className="town-icon">
      {ICON[id]}
    </svg>
  )
}
