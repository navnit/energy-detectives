import type { ReactNode } from 'react'
import { ChoiceIcon as TownIcon } from '../town/Scene'
import { Detective } from '../ui/Detective'
import { TILE_COLOUR } from '../ui/tiles'
import { GREEN_AT, GREEN_SCALE } from './layout'
import type { SourceId, Station } from './model'

/**
 * The Town Festival's pictures: an evening on the town green, with the moon up. Each station is
 * drawn in a 220 by 170 box. What a station gives out is drawn in ink while it runs, and takes its
 * energy colour only once the child has named it (the reward for noticing).
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#E4E9F1'
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const GROUND = 150

interface StationProps {
  /** Running now, or ready: what it gives out is drawn. */
  on: boolean
  /** 0 to 1 while it first runs; 1 once it has run. */
  t: number
  /** What comes out has been named: it takes its energy colours. */
  found: boolean
  /** The source chosen, drawn once the station runs on it. */
  source: SourceId | null
  /** Drawn as part of the whole green: one moon for the sky, and one town hall (the music's). */
  onGreen?: boolean
}

const paint = (found: boolean, form: 'light' | 'thermal' | 'sound' | 'kinetic') => (found ? TILE_COLOUR[form] : INK)

/** A short wavy line rising from (x, y): warming. */
function Warmth({ x, y, colour }: { x: number; y: number; colour: string }) {
  return <path d={`M${x} ${y}q-3-3 0-6t0-6 0-6`} {...line} stroke={colour} strokeWidth="2" data-part="warming" />
}

function Moon({ x, y, r = 10 }: { x: number; y: number; r?: number }) {
  return (
    <g data-part="moon">
      <circle cx={x} cy={y} r={r} fill={PALE} stroke={INK} strokeWidth="2.5" />
      <circle cx={x + r * 0.55} cy={y - r * 0.3} r={r * 0.85} fill={WALL} />
    </g>
  )
}

/** A string of bulbs between two poles, far out on the green, with a limp flag. */
function Lights({ on, t, found, source, onGreen }: StationProps) {
  const bulbs = [0.18, 0.34, 0.5, 0.66, 0.82]
  // The wire droops between the pole tops at (18, 40) and (172, 40).
  const at = (f: number) => ({ x: 18 + 154 * f, y: 40 + 4 * 26 * f * (1 - f) })
  // The bulbs come on one after another as the try starts.
  const lit = (i: number) => on && t >= i * 0.12
  return (
    <>
      {!onGreen && (
        <>
          <Moon x={198} y={22} />
          {/* The town hall, far away at the edge of the green */}
          <path d="M190 150V118l13-10 13 10V150" fill={MID} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="199" y="132" width="8" height="18" fill={DARK} stroke={INK} strokeWidth="2" />
        </>
      )}
      {/* A flag on its pole, hanging still: no wind */}
      <path d="M58 150V100" stroke={INK} strokeWidth="3" />
      <path d="M59 102h4l2 20-6 2z" fill={MID} stroke={INK} strokeWidth="2" strokeLinejoin="round" data-part="flag" />
      {/* The poles and the drooping wire */}
      <path d={`M18 ${GROUND}V38M172 ${GROUND}V38`} stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M18 40Q95 92 172 40" {...line} stroke={INK} strokeWidth="2.5" />
      {bulbs.map((f, i) => {
        const p = at(f)
        const glowing = lit(i)
        return (
          <g key={f} data-part="bulb" data-lit={glowing}>
            <path d={`M${p.x} ${p.y}v5`} stroke={INK} strokeWidth="2" />
            <rect x={p.x - 3} y={p.y + 4} width="6" height="4" fill={DARK} stroke={INK} strokeWidth="1.5" />
            <circle cx={p.x} cy={p.y + 13} r="6" stroke={INK} strokeWidth="2" style={{ fill: glowing ? (found ? `color-mix(in srgb, ${TILE_COLOUR.light} 45%, white)` : PALE) : MID }} />
            {glowing && (
              <>
                <path d={`M${p.x - 11} ${p.y + 15}h-4M${p.x + 11} ${p.y + 15}h4M${p.x - 8} ${p.y + 23}l-3 3M${p.x + 8} ${p.y + 23}l3 3M${p.x} ${p.y + 23}v4`} {...line} stroke={paint(found, 'light')} strokeWidth="2" data-part="rays" />
                <Warmth x={p.x + 10} y={p.y + 8} colour={paint(found, 'thermal')} />
              </>
            )}
          </g>
        )
      })}
      {/* The battery pack at the foot of the first pole, its wire running up the pole */}
      {on && source === 'battery' && (
        <g data-part="battery">
          <rect x="24" y="134" width="30" height="16" rx="3" fill={MID} stroke={INK} strokeWidth="2.5" />
          <path d="M30 142h6M33 139v6" stroke={INK} strokeWidth="2" />
          <path d="M24 140h-6" stroke={INK} strokeWidth="2.5" />
        </g>
      )}
    </>
  )
}

/** A stage beside the town hall: a speaker, a microphone, and a socket on the hall wall. */
function Music({ on, t, found, source, onGreen }: StationProps) {
  // The speaker's cone moves in and out while the band plays.
  const beat = on && t < 1 ? Math.sin(t * Math.PI * 16) * 1.5 : 0
  return (
    <>
      {!onGreen && <Moon x={200} y={22} />}
      {/* The town hall, with a socket low on its wall */}
      <path d="M4 150V66l34-22 34 22V150" fill={PALE} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <rect x="20" y="78" width="16" height="16" fill={MID} stroke={INK} strokeWidth="2" />
      <rect x="30" y="112" width="18" height="38" fill={MID} stroke={INK} strokeWidth="2.5" />
      <g data-part="socket">
        <rect x="56" y="122" width="12" height="12" rx="2" fill={PALE} stroke={INK} strokeWidth="2" />
        <path d="M60 126v4M64 126v4" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
      </g>
      {/* The stage */}
      <rect x="84" y="128" width="126" height="22" fill={MID} stroke={INK} strokeWidth="3" />
      {/* A microphone on its stand */}
      <path d="M112 128V92M104 128h16" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <rect x="108" y="82" width="8" height="12" rx="4" fill={DARK} stroke={INK} strokeWidth="2" />
      {/* The speaker */}
      <g data-part="speaker">
        <rect x="150" y="70" width="40" height="58" rx="4" fill={PALE} stroke={INK} strokeWidth="3" />
        <circle cx="170" cy="84" r="5" fill={MID} stroke={INK} strokeWidth="2" />
        <circle cx="170" cy="108" r={12 + beat} fill={MID} stroke={INK} strokeWidth="2.5" data-part="cone" />
        <circle cx="170" cy="108" r="4" fill={DARK} />
      </g>
      {on && source === 'socket' && <path d="M68 128q8 10 22 10H150q8 0 8-10" {...line} stroke={INK} strokeWidth="2.5" data-part="cable" />}
      {on && (
        <>
          <path d="M196 92q8 16 0 32M204 86q12 22 0 44" {...line} stroke={paint(found, 'sound')} strokeWidth="3" data-part="sound" />
          <Warmth x={160} y={64} colour={paint(found, 'thermal')} />
          <Warmth x={180} y={64} colour={paint(found, 'thermal')} />
        </>
      )}
    </>
  )
}

/**
 * A roundabout seen from the side: a disc on a centre post, with four bars to hold. The detective
 * stands beside it; with Your push, its hand is on a bar while it turns.
 */
function Ride({ on, t, found, source, onGreen }: StationProps) {
  const cx = 132
  const rx = 66
  const ry = 11
  const top = 126
  // It turns fast at first and slows down: one and a half turns over the try.
  const eased = 1 - (1 - t) * (1 - t)
  const turn = on ? eased * Math.PI * 3 : 0
  const bars = [0, 1, 2, 3].map((k) => {
    const a = turn + (k * Math.PI) / 2 + Math.PI / 4
    const x = cx + rx * 0.82 * Math.cos(a)
    const y = top + ry * 0.82 * Math.sin(a)
    return { k, a, x, y, front: Math.sin(a) >= 0 }
  })
  const bar = (b: (typeof bars)[number]) => (
    <path key={b.k} d={`M${b.x} ${b.y}V${b.y - 28}Q${b.x} ${top - 36} ${cx + (b.x - cx) * 0.2} ${top - 38}`} {...line} stroke={INK} strokeWidth="3" data-part="bar" />
  )
  const pushing = on && source === 'push'
  return (
    <>
      {!onGreen && <Moon x={202} y={22} />}
      {/* The base, the disc, then the bars behind the post, the post, and the bars in front */}
      <path d={`M${cx - 20} ${GROUND}l6-${GROUND - top - 4}h28l6 ${GROUND - top - 4}z`} fill={DARK} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx={cx} cy={top + 4} rx={rx} ry={ry} fill={DARK} stroke={INK} strokeWidth="2.5" />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill={MID} stroke={INK} strokeWidth="3" data-part="disc" />
      {bars.filter((b) => !b.front).map(bar)}
      <path d={`M${cx} ${top}V${top - 40}`} stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx={cx} cy={top - 42} r="5" fill={DARK} stroke={INK} strokeWidth="2.5" />
      {bars.filter((b) => b.front).map(bar)}
      {on && (
        <>
          {/* It creaks where it turns on its post, and warms a little there as it rubs */}
          <path d={`M${cx + 12} ${top - 48}l4-4 2 5 4-4`} {...line} stroke={paint(found, 'sound')} strokeWidth="2" data-part="sound" />
          <path d={`M${cx - 22} ${top - 48}l-4-4-2 5-4-4`} {...line} stroke={paint(found, 'sound')} strokeWidth="2" />
          <Warmth x={cx - 8} y={top - 8} colour={paint(found, 'thermal')} />
          <Warmth x={cx + 8} y={top - 8} colour={paint(found, 'thermal')} />
          {/* Drawn while it slows and after, like its sound and warmth: the question is what comes out as it turns */}
          <path d={`M${cx + rx + 8} ${top - 10}q6 10 0 20M${cx - rx - 8} ${top - 10}q-6 10 0 20`} {...line} stroke={paint(found, 'kinetic')} strokeWidth="2.5" data-part="moving" />
        </>
      )}
      {/* The detective, beside the roundabout: hands on a bar while pushing */}
      <Detective x={12} ground={GROUND} scale={0.5} hands={pushing && t < 0.4 ? { right: [116, -64] } : {}} />
    </>
  )
}

const DRAW: Record<Station, (p: StationProps) => ReactNode> = {
  lights: (p) => <Lights {...p} />,
  music: (p) => <Music {...p} />,
  ride: (p) => <Ride {...p} />,
}

export function StationDrawing({ id, x = 0, y = 0, scale = 1, ...p }: StationProps & { id: Station; x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-station={id} data-on={p.on}>
      {DRAW[id](p)}
    </g>
  )
}

/** One station, large, while the child works on it. */
export function StationPicture({ id, label, ...p }: StationProps & { id: Station; label: string }) {
  return (
    <svg viewBox="0 0 220 170" width="440" height="340" role="img" aria-label={label} className="festival-picture">
      <rect x="0" y="0" width="220" height="170" fill={WALL} />
      <path d={`M0 ${GROUND}H220V170H0z`} fill={MID} />
      <path d={`M0 ${GROUND}H220`} stroke={INK} strokeWidth="3" />
      <StationDrawing id={id} {...p} />
    </svg>
  )
}

/** The whole green: every station, the ready ones working. */
export function FestivalGreen({ states, label }: { states: Record<Station, StationProps>; label: string }) {
  return (
    <svg viewBox="0 0 1024 440" width="1024" height="440" role="img" aria-label={label} className="lab festival-green">
      <rect x="0" y="0" width="1024" height="440" fill={WALL} />
      {[
        [120, 40],
        [300, 70],
        [520, 30],
        [700, 60],
        [860, 96],
      ].map(([sx, sy]) => (
        <path key={sx} d={`M${sx} ${sy - 5}v10M${sx - 5} ${sy}h10`} stroke={DARK} strokeWidth="2" strokeLinecap="round" />
      ))}
      <Moon x={950} y={52} r={22} />
      {/* Bunting across the green: triangles of cloth on a drooping string */}
      <path d="M0 96Q256 150 512 96T1024 96" {...line} stroke={INK} strokeWidth="2.5" />
      {Array.from({ length: 21 }, (_, i) => {
        const x = 18 + i * 48
        const u = (x % 512) / 512
        const y = 96 + 2 * 27 * u * (1 - u) * 2
        return <path key={i} d={`M${x - 13} ${y}L${x + 13} ${y}L${x} ${y + 26}z`} fill={i % 2 ? PALE : MID} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      })}
      <path d="M0 393H1024V440H0z" fill={MID} />
      {(Object.keys(GREEN_AT) as Station[]).map((id) => (
        <StationDrawing key={id} id={id} x={GREEN_AT[id].x} y={GREEN_AT[id].y} scale={GREEN_SCALE} {...states[id]} onGreen />
      ))}
      <path d="M0 393H1024" stroke={INK} strokeWidth="4" />
    </svg>
  )
}

/** A small picture for each source choice. Your push is a mitten hand. */
export function SourceIcon({ id }: { id: SourceId }) {
  if (id !== 'push') return <TownIcon id={id} />
  return (
    <svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true" className="town-icon">
      <path d="M6 26h12" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M6 26h12" stroke={MID} strokeWidth="4" strokeLinecap="round" />
      <circle cx="24" cy="26" r="7" fill={DARK} stroke={INK} strokeWidth="2.5" />
      <circle cx="27" cy="19" r="3.5" fill={DARK} stroke={INK} strokeWidth="2" />
      <path d="M33 22l4-2M34 27h4M33 32l4 2" {...line} stroke={INK} strokeWidth="2" />
    </svg>
  )
}
