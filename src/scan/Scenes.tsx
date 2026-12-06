import type { ReactNode } from 'react'
import { SceneLabel } from '../ui/SceneLabel'
import type { ApplianceId, Form, RoundId, ThingId } from './model'

/**
 * The pictures of Scan the Town, in the same ink and blue-greys as the other levels.
 * The part of a thing that shows its energy (the lamp's rays, the speaker's sound, the
 * wire) is drawn in plain ink until the child has scanned or named it. Only then does
 * it take its energy's colour: colour is the reward for noticing, never a clue.
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'
const FLOOR = '#DCE3EC'

/** Each form's colour, the same as its tile's. */
export const FORM_COLOUR: Record<Form, string> = {
  kinetic: '#23914B',
  light: '#C79200',
  sound: '#7447C2',
  thermal: '#CC3B33',
  electrical: '#1F6FD6',
  chemical: '#D9700F',
}

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Ink until found, then the form's colour. */
const tint = (form: Form, found: boolean) => (found ? FORM_COLOUR[form] : INK)
/** A soft fill that appears only once found. */
const wash = (form: Form, found: boolean) => (found ? `color-mix(in srgb, ${FORM_COLOUR[form]} 30%, white)` : PALE)

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Where each thing stands in the living room, in scene units (stage pixels). The tappable area matches it. */
export const THING_BOX: Record<ThingId, Box> = {
  lamp: { x: 34, y: 100, w: 124, h: 300 },
  speaker: { x: 176, y: 236, w: 104, h: 164 },
  water: { x: 318, y: 252, w: 92, h: 78 },
  charger: { x: 438, y: 236, w: 162, h: 94 },
  apple: { x: 626, y: 258, w: 78, h: 72 },
  battery: { x: 722, y: 270, w: 92, h: 60 },
  car: { x: 836, y: 318, w: 170, h: 82 },
}
/** Left to right, as they stand: the order the keyboard visits them. */
export const THING_ACROSS: ThingId[] = ['lamp', 'speaker', 'water', 'charger', 'apple', 'battery', 'car']

/** The jiggling particles of the warm water, seen through the lens. */
const DOTS: Array<[number, number]> = [
  [-34, -30],
  [0, -40],
  [34, -28],
  [-46, 4],
  [-12, -6],
  [22, 2],
  [50, 8],
  [-30, 34],
  [4, 30],
  [36, 38],
]

export function WaterZoom({ label }: { label: string }) {
  const cx = 364
  const cy = 128
  return (
    <g data-testid="water-zoom" role="img" aria-label={label}>
      <path d={`M${cx - 30} ${cy + 76}L340 262M${cx + 30} ${cy + 76}L388 262`} {...line} stroke={DARK} strokeWidth="2.5" strokeDasharray="4 7" />
      <circle cx={cx} cy={cy} r="82" fill="#FFFFFF" stroke={FORM_COLOUR.thermal} strokeWidth="5" />
      {DOTS.map(([dx, dy], i) => {
        const x = cx + dx
        const y = cy + dy
        // Static motion arcs stay visible once the animation stops or under Calm / reduced motion.
        const marks = `M${x + 12} ${y - 8}q5 8 0 16M${x - 12} ${y - 8}q-5 8 0 16`
        return (
          <g key={i}>
            <path d={marks} fill="none" stroke={FORM_COLOUR.thermal} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.75" />
            <circle
              className="jig-fast"
              style={{ animationDelay: `${-0.05 * i}s` }}
              cx={x}
              cy={y}
              r="9"
              fill={FORM_COLOUR.thermal}
            />
          </g>
        )
      })}
    </g>
  )
}

function Lamp({ found }: { found: boolean }) {
  const c = tint('light', found)
  return (
    <g data-thing="lamp" data-found={found}>
      {/* Rays from the shade */}
      <g {...line} stroke={c} strokeWidth="5">
        <path d="M64 200l-22 30M96 206v36M128 200l22 30" />
      </g>
      <path d="M58 124h76l18 62H40z" fill={found ? wash('light', true) : PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M96 186v206M66 396h60" {...line} stroke={INK} strokeWidth="6" />
    </g>
  )
}

function Speaker({ found }: { found: boolean }) {
  const c = tint('sound', found)
  return (
    <g data-thing="speaker" data-found={found}>
      <rect x="186" y="246" width="70" height="150" rx="10" fill={PALE} stroke={INK} strokeWidth="5" />
      <circle cx="221" cy="286" r="16" fill={MID} stroke={INK} strokeWidth="4" />
      <circle cx="221" cy="350" r="26" fill={MID} stroke={INK} strokeWidth="4" />
      <circle cx="221" cy="350" r="8" fill={INK} />
      {/* Sound coming out */}
      <g {...line} stroke={c} strokeWidth="5">
        <path d="M264 330q10 20 0 40M276 318q18 32 0 64" />
      </g>
    </g>
  )
}

function Table() {
  return (
    <g {...line} stroke={INK} strokeWidth="5">
      <path d="M300 330h128" strokeWidth="7" />
      <path d="M312 334v62M416 334v62" />
    </g>
  )
}

function Water({ found }: { found: boolean }) {
  const c = tint('thermal', found)
  return (
    <g data-thing="water" data-found={found}>
      {/* Steam: the water is warm */}
      <g {...line} stroke={c} strokeWidth="4">
        <path d="M352 262q-6-8 0-16t0-16M370 262q-6-8 0-16t0-16" />
      </g>
      <path d="M392 282q18 0 18 16t-20 16" {...line} stroke={INK} strokeWidth="5" />
      <path d="M338 270h56l-6 56h-44z" fill={wash('thermal', found)} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M342 284h48" stroke={DARK} strokeWidth="3" />
    </g>
  )
}

function Sideboard() {
  return (
    <g>
      <rect x="500" y="330" width="330" height="66" rx="4" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M665 336v54M540 364h20M770 364h20" {...line} stroke={INK} strokeWidth="4" />
    </g>
  )
}

function Charger({ found }: { found: boolean }) {
  const c = tint('electrical', found)
  return (
    <g data-thing="charger" data-found={found}>
      {/* Wall socket with the plug in it */}
      <rect x="448" y="248" width="44" height="44" rx="6" fill={PALE} stroke={INK} strokeWidth="4" />
      <rect x="456" y="258" width="28" height="24" rx="4" fill={MID} stroke={INK} strokeWidth="4" />
      {/* The wire, carrying energy to the phone */}
      <path d="M470 282q0 44 44 44h42" {...line} stroke={c} strokeWidth={found ? 7 : 5} />
      {/* A phone standing on the sideboard, charging: a screen with a battery picture on it */}
      <rect x="556" y="264" width="34" height="64" rx="7" fill={PALE} stroke={INK} strokeWidth="4.5" />
      <rect x="562" y="274" width="22" height="42" rx="3" fill={MID} />
      <path d="M568 270h10" {...line} stroke={INK} strokeWidth="2.5" />
      <rect x="566" y="288" width="14" height="20" rx="2" fill={PALE} stroke={INK} strokeWidth="2.5" />
      <rect x="570" y="285" width="6" height="3" rx="1" fill={INK} />
      <rect x="568" y="298" width="10" height="8" fill={INK} />
    </g>
  )
}

export function Apple({ found }: { found: boolean }) {
  return (
    <g data-thing="apple" data-found={found}>
      <path
        d="M665 286q-6-6-16-6-16 0-16 20 0 26 18 26 6 0 14-4 8 4 14 4 18 0 18-26 0-20-16-20-10 0-16 6z"
        fill={wash('chemical', found)}
        stroke={tint('chemical', found)}
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M665 286q0-12 6-20" {...line} stroke={INK} strokeWidth="4" />
      <path d="M672 272q10-8 18-2-6 8-18 2z" fill={MID} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </g>
  )
}

function Battery({ found }: { found: boolean }) {
  return (
    <g data-thing="battery" data-found={found}>
      <rect x="732" y="290" width="68" height="36" rx="6" fill={wash('chemical', found)} stroke={tint('chemical', found)} strokeWidth="5" />
      <rect x="800" y="300" width="8" height="16" rx="2" fill={INK} />
      <path d="M748 308h12M754 302v12M778 308h12" {...line} stroke={INK} strokeWidth="3.5" />
    </g>
  )
}

function Car({ found }: { found: boolean }) {
  const c = tint('kinetic', found)
  return (
    <g data-thing="car" data-found={found}>
      {/* Movement lines behind: it is rolling to the right */}
      <g {...line} stroke={c} strokeWidth="5">
        <path d="M846 350h30M838 366h36M850 382h24" />
      </g>
      <g>
        <path d="M884 386v-26q0-6 6-6h16l14-20h44l16 20h8q6 0 6 6v26z" fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M926 340h16v14h-28zM950 340h12l10 14h-22z" fill={MID} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <circle cx="908" cy="386" r="13" fill={DARK} stroke={INK} strokeWidth="4" />
        <circle cx="972" cy="386" r="13" fill={DARK} stroke={INK} strokeWidth="4" />
      </g>
    </g>
  )
}

interface RoomProps {
  scanned: readonly ThingId[]
  label: string
  /** The zoomed-in particles, drawn while the warm water is being scanned. */
  zoom?: ReactNode
}

/** Step 1: a living room with seven things to scan. */
export function RoomScene({ scanned, label, zoom }: RoomProps) {
  const found = (id: ThingId) => scanned.includes(id)
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height="400" fill={WALL} />
      <rect x="0" y="400" width="1024" height="108" fill={FLOOR} />
      <path d="M0 400H1024" stroke={MID} strokeWidth="4" />
      {/* A picture on the wall and a window, kept pale so they stay in the background */}
      <g stroke="#C3CCD9" strokeWidth="4" fill="#F7F9FC">
        <rect x="560" y="70" width="130" height="96" rx="4" />
        <rect x="770" y="54" width="180" height="150" rx="4" />
        <path d="M860 54v150M770 129h180" fill="none" />
      </g>
      <Table />
      <Sideboard />
      <Lamp found={found('lamp')} />
      <Speaker found={found('speaker')} />
      <Water found={found('water')} />
      <Charger found={found('charger')} />
      <Apple found={found('apple')} />
      <Battery found={found('battery')} />
      <Car found={found('car')} />
      {zoom}
    </svg>
  )
}

/** Step 2: one picture per round, 560 by 280 units. */
export function RoundPicture({ round, named, label }: { round: RoundId; named: boolean; label: string }) {
  return (
    <svg viewBox="0 0 560 280" width="560" height="280" role="img" aria-label={label} className="round-picture" data-round={round} data-found={named}>
      <rect x="0" y="0" width="560" height="280" rx="18" fill={WALL} />
      {ROUND_DRAWING[round](named)}
    </svg>
  )
}

const ROUND_DRAWING: Record<RoundId, (found: boolean) => ReactNode> = {
  football: (found) => (
    <>
      <rect x="0" y="216" width="560" height="64" fill="#D5DED7" />
      <path d="M0 216H560" stroke={MID} strokeWidth="4" />
      <g {...line} stroke={tint('kinetic', found)} strokeWidth="7">
        <path d="M150 150h70M130 178h86M156 206h60" />
      </g>
      <circle cx="300" cy="170" r="46" fill={PALE} stroke={INK} strokeWidth="6" />
      <path d="M300 148l20 14-8 22h-24l-8-22z" fill={INK} />
      <path d="M300 148v-24M320 162l22-8M312 184l14 20M288 184l-14 20M280 162l-22-8" {...line} stroke={INK} strokeWidth="4" />
    </>
  ),
  torch: (found) => (
    <>
      <g {...line} stroke={tint('light', found)} strokeWidth="7">
        <path d="M346 112l90-40M352 140h110M346 168l90 40" />
      </g>
      {found && <path d="M330 104l140-60v192l-140-60z" fill={FORM_COLOUR.light} fillOpacity="0.18" />}
      <rect x="120" y="116" width="150" height="48" rx="10" fill={PALE} stroke={INK} strokeWidth="6" />
      <path d="M270 110h40l20-14v88l-20-14h-40z" fill={MID} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <rect x="180" y="104" width="30" height="14" rx="4" fill={INK} />
    </>
  ),
  bell: (found) => (
    <>
      <path d="M280 52v20" {...line} stroke={INK} strokeWidth="8" />
      <path d="M280 72q-56 0-60 70l-12 50h144l-12-50q-4-70-60-70z" fill={PALE} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <circle cx="280" cy="208" r="13" fill={INK} />
      <g {...line} stroke={tint('sound', found)} strokeWidth="7">
        <path d="M376 112q22 40 0 80M406 92q36 60 0 120M184 112q-22 40 0 80M154 92q-36 60 0 120" />
      </g>
    </>
  ),
  soup: (found) => (
    <>
      <g {...line} stroke={tint('thermal', found)} strokeWidth="6">
        <path d="M236 104q-10-14 0-28t0-28M276 100q-10-14 0-28t0-28M316 104q-10-14 0-28t0-28" />
      </g>
      {/* A spoon standing in the soup */}
      <path d="M318 146L388 70" {...line} stroke={INK} strokeWidth="14" />
      <path d="M318 146L388 70" {...line} stroke={MID} strokeWidth="6" />
      {/* The bowl from the side, its top showing the soup with bits in it */}
      <path d="M166 140h228q0 82-114 82t-114-82z" fill={PALE} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <ellipse cx="280" cy="140" rx="114" ry="20" fill={wash('thermal', found)} stroke={INK} strokeWidth="6" />
      <g fill={MID} stroke={INK} strokeWidth="2.5">
        <circle cx="236" cy="138" r="7" />
        <rect x="262" y="130" width="13" height="11" rx="2" />
        <circle cx="300" cy="144" r="6" />
        <circle cx="216" cy="146" r="5" />
      </g>
      <path d="M318 140l-6 6" {...line} stroke={INK} strokeWidth="6" />
      <path d="M236 222h88" {...line} stroke={INK} strokeWidth="8" />
    </>
  ),
  circuit: (found) => {
    const w = tint('electrical', found)
    return (
      <>
        {/* Two wires from the battery's ends to the bulb's base */}
        <path d="M224 188H382V156M92 188H62V244H418V156" {...line} stroke={w} strokeWidth={found ? 9 : 6} />
        {/* The battery, lying flat */}
        <rect x="92" y="160" width="120" height="56" rx="8" fill={PALE} stroke={INK} strokeWidth="6" />
        <rect x="212" y="176" width="12" height="24" rx="2" fill={INK} />
        <path d="M118 188h16M126 180v16M180 188h16" {...line} stroke={INK} strokeWidth="4" />
        {/* The bulb, lit */}
        <rect x="376" y="124" width="48" height="34" rx="6" fill={MID} stroke={INK} strokeWidth="5" />
        <circle cx="400" cy="92" r="38" fill={PALE} stroke={INK} strokeWidth="6" />
        <path d="M386 104l7-14 7 14 7-14" {...line} stroke={INK} strokeWidth="4" />
        <path d="M400 38V18M444 54l14-12M356 54l-14-12M450 96h20M350 96h-20" {...line} stroke={INK} strokeWidth="5" />
      </>
    )
  },
  sandwich: (found) => <Sandwich found={found} />,
}

/**
 * A sandwich half lying on a plate, seen from the front and a little above: the triangle of
 * bread on top, and along the front the cut, showing bread, lettuce, ham and bread in layers.
 */
export function Sandwich({ found }: { found: boolean }) {
  const crust = tint('chemical', found)
  const bread = wash('chemical', found)
  const top = 'M150 140L410 140L330 66Z'
  return (
    <>
      <ellipse cx="280" cy="208" rx="176" ry="26" fill={PALE} stroke={INK} strokeWidth="6" />
      {/* The cut face: layers stacked from the plate up */}
      <rect x="150" y="172" width="260" height="22" fill={bread} />
      <rect x="150" y="160" width="260" height="12" fill={DARK} opacity="0.6" />
      <path d="M150 158q10-10 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0" {...line} stroke={DARK} strokeWidth="7" />
      <rect x="150" y="140" width="260" height="14" fill={bread} />
      <rect x="150" y="140" width="260" height="54" rx="4" fill="none" stroke={crust} strokeWidth="6" />
      {/* The top slice: a triangle of bread with its crust */}
      <path d={top} fill={bread} stroke={crust} strokeWidth="8" strokeLinejoin="round" />
      <path d="M186 132L382 132L326 82Z" fill="none" stroke={found ? crust : DARK} strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
    </>
  )
}

/** Step 3: a working fan or TV, 480 by 330 units, with its plug and wire. */
export function AppliancePicture({ appliance, solved, label, parts }: { appliance: ApplianceId; solved: boolean; label: string; parts: { plug: string; wire: string } }) {
  return (
    <svg viewBox="0 0 480 330" width="480" height="330" role="img" aria-label={label} className="appliance-picture" data-appliance={appliance} data-found={solved}>
      <rect x="0" y="0" width="480" height="330" rx="18" fill={WALL} />
      <path d="M0 300H480" stroke={MID} strokeWidth="4" />
      {/* Socket, plug and the wire that brings energy in */}
      <rect x="22" y="200" width="44" height="44" rx="6" fill={PALE} stroke={INK} strokeWidth="4" />
      <rect x="30" y="210" width="28" height="24" rx="4" fill={MID} stroke={INK} strokeWidth="4" />
      {APPLIANCE_DRAWING[appliance](solved)}
      {/* The hints say to follow the wire to the plug, so both are named. */}
      <SceneLabel x={44} y={190} text={parts.plug} />
      <SceneLabel x={130} y={284} text={parts.wire} />
    </svg>
  )
}

const APPLIANCE_DRAWING: Record<ApplianceId, (found: boolean) => ReactNode> = {
  fan: (found) => (
    <>
      <path d="M44 234q0 56 60 60h150" {...line} stroke={tint('electrical', found)} strokeWidth={found ? 8 : 5} />
      {/* Stand and base */}
      <path d="M250 300h80M290 296V176" {...line} stroke={INK} strokeWidth="8" />
      {/* Guard and blades, spinning */}
      <circle cx="290" cy="130" r="88" fill={PALE} stroke={INK} strokeWidth="5" />
      {/* The invisible circle centres the turning on the hub */}
      <g className="fan-spin">
        <circle cx="290" cy="130" r="80" fill="none" />
        <path d="M290 130q-10-60 20-70 20 30-20 70zM290 130q60-10 70 20-30 20-70-20zM290 130q10 60-20 70-20-30 20-70zM290 130q-60 10-70-20 30-20 70 20z" fill={MID} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      </g>
      <circle cx="290" cy="130" r="12" fill={INK} />
      {/* The motor behind the blades, at the top of the stand */}
      <rect x="270" y="210" width="40" height="30" rx="8" fill={MID} stroke={INK} strokeWidth="5" />
      {/* The blades are turning, and the air is pushed out */}
      <g {...line} stroke={tint('kinetic', found)} strokeWidth="5">
        <path d="M196 84a110 110 0 0 1 40-36M384 176a110 110 0 0 1-40 36" />
        <path d="M392 104q12-8 24 0t24 0M398 134q12-8 24 0t24 0M392 164q12-8 24 0t24 0" />
      </g>
      {/* A hum */}
      <g {...line} stroke={tint('sound', found)} strokeWidth="5">
        <path d="M182 150q-12 18 0 36M166 140q-20 28 0 56" />
      </g>
      {/* The motor gets a little warm */}
      <g {...line} stroke={tint('thermal', found)} strokeWidth="4">
        <path d="M252 250q-6-8 0-16t0-16M328 250q-6-8 0-16t0-16" />
      </g>
    </>
  ),
  tv: (found) => (
    <>
      <path d="M44 234q0 56 60 60h156" {...line} stroke={tint('electrical', found)} strokeWidth={found ? 8 : 5} />
      {/* Stand */}
      <path d="M260 254v42M210 296h100" {...line} stroke={INK} strokeWidth="8" />
      {/* Screen, lit */}
      <rect x="120" y="40" width="280" height="200" rx="12" fill="#3B4D6C" stroke={INK} strokeWidth="6" />
      <rect x="138" y="58" width="244" height="164" rx="6" fill={found ? `color-mix(in srgb, ${FORM_COLOUR.light} 40%, white)` : PALE} stroke={tint('light', found)} strokeWidth="5" />
      {/* Something on the screen: a hill and a sun */}
      <path d="M150 212q60-70 120-20t100-30v50H150z" fill={MID} />
      <circle cx="320" cy="104" r="18" fill={MID} />
      {/* Sound from the speakers */}
      <g {...line} stroke={tint('sound', found)} strokeWidth="5">
        <path d="M414 120q12 20 0 40M428 106q22 34 0 68" />
      </g>
      {/* The back of the TV gets a little warm */}
      <g {...line} stroke={tint('thermal', found)} strokeWidth="4">
        <path d="M180 32q-6-8 0-16t0-16M260 32q-6-8 0-16t0-16M340 32q-6-8 0-16t0-16" />
      </g>
    </>
  ),
}
