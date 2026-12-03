import type { ReactNode } from 'react'
import type { MachineId, SceneId } from './model'

/**
 * Shapeshifter Workshop's pictures, in ink and blue-greys. A machine switched on shows what it
 * gives out (rays, sound, warmth, moving air) in ink: what the energy became, not a colour clue.
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** A plug in a socket and its wire, for machines that run on electricity. */
function Plug({ toX, toY }: { toX: number; toY: number }) {
  return (
    <g data-part="plug">
      <rect x="10" y="150" width="30" height="30" rx="5" fill={PALE} stroke={INK} strokeWidth="3.5" />
      <rect x="16" y="157" width="18" height="16" rx="3" fill={MID} stroke={INK} strokeWidth="3" />
      <path d={`M25 173q0 18 24 18H${toX - 10}q10 0 10-10V${toY}`} {...line} stroke={INK} strokeWidth="3.5" />
    </g>
  )
}

/** Warmth rising: three wavy lines. */
const Warmth = ({ x, y, gap = 16 }: { x: number; y: number; gap?: number }) => (
  <g {...line} stroke={INK} strokeWidth="3.5" data-part="warmth">
    {[0, 1, 2].map((i) => (
      <path key={i} d={`M${x + i * gap} ${y}q-5-7 0-14t0-14`} />
    ))}
  </g>
)

/** Sound: arcs spreading out. */
const Sound = ({ x, y, left = false }: { x: number; y: number; left?: boolean }) => {
  // Arcs open away from the machine: to the right, or to the left when `left`.
  const d = left ? -1 : 1
  return (
    <g {...line} stroke={INK} strokeWidth="4" data-part="sound">
      <path d={`M${x} ${y - 16}q${12 * d} 16 0 32M${x + 14 * d} ${y - 28}q${22 * d} 28 0 56`} />
    </g>
  )
}

const MACHINE: Record<MachineId, (running: boolean) => ReactNode> = {
  lamp: (on) => (
    <>
      <Plug toX={120} toY={186} />
      <path d="M120 186V96M94 188h52" {...line} stroke={INK} strokeWidth="6" />
      <path d="M90 50h60l16 46H74z" fill={on ? '#FFFFFF' : PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {on && (
        <>
          <g {...line} stroke={INK} strokeWidth="4" data-part="light">
            <path d="M96 104l-14 22M120 106v26M144 104l14 22" />
          </g>
          <Warmth x={106} y={44} gap={14} />
        </>
      )}
    </>
  ),
  heater: (on) => (
    <>
      <Plug toX={90} toY={176} />
      {/* An electric heater: a box with a grille and two feet */}
      <rect x="80" y="70" width="120" height="104" rx="10" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M100 86v72M120 86v72M140 86v72M160 86v72M180 86v72" {...line} stroke={on ? INK : MID} strokeWidth="5" />
      <path d="M92 174v12M188 174v12" {...line} stroke={INK} strokeWidth="6" />
      {on && <Warmth x={110} y={60} gap={28} />}
    </>
  ),
  fan: (on) => (
    <>
      <Plug toX={130} toY={186} />
      <path d="M130 186V136M104 188h52" {...line} stroke={INK} strokeWidth="6" />
      <circle cx="130" cy="88" r="50" fill={PALE} stroke={INK} strokeWidth="4.5" />
      <g className={on ? 'fan-spin' : undefined}>
        <circle cx="130" cy="88" r="46" fill="none" />
        <path d="M130 88q-6-34 12-40 10 18-12 40zM130 88q34-6 40 12-18 10-40-12zM130 88q6 34-12 40-10-18 12-40zM130 88q-34 6-40-12 18-10 40 12z" fill={MID} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      </g>
      <circle cx="130" cy="88" r="7" fill={INK} />
      {on && (
        <>
          <g {...line} stroke={INK} strokeWidth="4" data-part="air">
            <path d="M190 70q8-6 16 0t16 0M194 92q8-6 16 0t16 0M190 114q8-6 16 0t16 0" />
          </g>
          <Sound x={70} y={64} left />
        </>
      )}
    </>
  ),
  speaker: (on) => (
    <>
      <Plug toX={96} toY={182} />
      <rect x="86" y="40" width="80" height="142" rx="10" fill={PALE} stroke={INK} strokeWidth="5" />
      <circle cx="126" cy="76" r="16" fill={MID} stroke={INK} strokeWidth="4" />
      <circle cx="126" cy="136" r="28" fill={MID} stroke={INK} strokeWidth="4" />
      <circle cx="126" cy="136" r="9" fill={INK} />
      {on && <Sound x={178} y={110} />}
    </>
  ),
  solar: (on) => (
    <>
      {/* A solar panel on a stand, with a wire to a battery it is charging */}
      {on && (
        <g data-part="sun">
          <circle cx="40" cy="36" r="20" fill={PALE} stroke={INK} strokeWidth="4" />
          <path d="M40 6v-4M40 70v-4M6 36h-4M78 36h-4M16 12l-3-3M64 60l3 3M16 60l-3 3M64 12l3-3" {...line} stroke={INK} strokeWidth="3.5" />
          <path d="M62 52l30 22M54 62l28 26" {...line} stroke={INK} strokeWidth="3" strokeDasharray="6 7" />
        </g>
      )}
      <path d="M86 70l110-24 10 66-110 24z" fill={MID} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M123 62l10 66M160 54l10 66M90 103l110-24" {...line} stroke={DARK} strokeWidth="2.5" />
      <path d="M150 126v58M126 186h48" {...line} stroke={INK} strokeWidth="6" />
      <path d="M200 100q24 0 24 30v44" {...line} stroke={INK} strokeWidth="3.5" />
      <rect x="206" y="172" width="32" height="18" rx="4" fill={PALE} stroke={INK} strokeWidth="3.5" />
      <path d="M214 181h6M217 178v6M228 181h5" {...line} stroke={INK} strokeWidth="2" />
      {on && <path d="M210 160l6-10h-6l6-10" {...line} stroke={INK} strokeWidth="3" data-part="charging" />}
    </>
  ),
}

export function MachinePicture({ id, running, label, big = false }: { id: MachineId; running: boolean; label: string; big?: boolean }) {
  return (
    <svg viewBox="0 0 250 200" width={big ? 375 : 200} height={big ? 300 : 160} role="img" aria-label={label} className="machine-picture" data-machine={id} data-running={running}>
      <rect x="0" y="0" width="250" height="200" rx="14" fill={WALL} />
      {MACHINE[id](running)}
    </svg>
  )
}

/** Step 3: one picture per scene, 560 by 280 units. */
export function ScenePicture({ id, label }: { id: SceneId; label: string }) {
  return (
    <svg viewBox="0 0 560 280" width="560" height="280" role="img" aria-label={label} className="round-picture" data-scene={id}>
      <rect x="0" y="0" width="560" height="280" rx="18" fill={WALL} />
      <path d="M0 240H560" stroke={MID} strokeWidth="4" />
      {SCENE[id]}
    </svg>
  )
}

const SCENE: Record<SceneId, ReactNode> = {
  spoon: (
    <>
      {/* A glass of warm water with a spoon in it, drawn back to front so the spoon is inside */}
      <path d="M200 90h160l-12 150H212z" fill={PALE} />
      <path d="M244 220L340 50" {...line} stroke={INK} strokeWidth="12" />
      <path d="M244 220L340 50" {...line} stroke={MID} strokeWidth="6" />
      <path d="M203 120h154l-9 120H212z" fill={MID} opacity="0.6" />
      <path d="M200 90h160l-12 150H212z" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <Warmth x={236} y={80} gap={28} />
      {/* Warmth moving from the water into the spoon */}
      <path d="M300 160q20-30 18-70" {...line} stroke={INK} strokeWidth="3" strokeDasharray="5 7" />
    </>
  ),
  fall: (
    <>
      {/* A ball dropped from a shelf: shown high, then lower and faster */}
      <path d="M150 70h90" {...line} stroke={INK} strokeWidth="6" />
      <circle cx="195" cy="52" r="18" fill="none" stroke={DARK} strokeWidth="3" strokeDasharray="5 6" />
      <path d="M195 74v60" {...line} stroke={MID} strokeWidth="3" strokeDasharray="4 8" />
      <circle cx="195" cy="176" r="22" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M175 140v-22M195 136v-28M215 140v-22" {...line} stroke={INK} strokeWidth="4" />
    </>
  ),
  kick: (
    <>
      <path d="M190 60L250 200" {...line} stroke={INK} strokeWidth="40" />
      <path d="M190 60L250 200" {...line} stroke="#3B4D6C" strokeWidth="32" />
      <path d="M232 196h44q22 0 22 18v8H232z" fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <circle cx="348" cy="204" r="34" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M348 192l12 9-5 14h-14l-5-14z" fill={INK} />
      <path d="M396 190h40M400 206h48M396 222h40" {...line} stroke={INK} strokeWidth="5" />
    </>
  ),
  torch: (
    <>
      <path d="M128 168L440 120V240L128 192Z" fill="#FFFFFF" opacity="0.85" />
      <rect x="440" y="60" width="90" height="180" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M440 105h90M440 150h90M440 195h90M485 60v45M485 150v45" {...line} stroke={MID} strokeWidth="3" />
      <rect x="20" y="160" width="90" height="40" rx="10" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M110 166l18-8v44l-18-8z" fill={MID} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M140 180h40M138 166l36-12M138 194l36 12" {...line} stroke={INK} strokeWidth="4" />
    </>
  ),
}
