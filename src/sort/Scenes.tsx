import type { CSSProperties, ReactNode } from 'react'
import { Hand } from '../evidence/Scenes'
import type { EnergyForm } from '../ui/shared-copy'
import { Badger } from '../ui/Badger'
import { CARD_FORM } from './model'
import type { CardId, StoredId } from './model'

/**
 * The pictures of Waiting or Happening?, in ink and blue-greys. A thing takes its energy's
 * colour only once it has been let go or sorted: colour is the reward, never the clue.
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'

export const FORM_COLOUR: Record<EnergyForm, string> = {
  gravitational: '#0E8686',
  chemical: '#D9700F',
  elastic: '#CF4687',
  kinetic: '#23914B',
  thermal: '#CC3B33',
  sound: '#7447C2',
  light: '#C79200',
  electrical: '#1F6FD6',
}

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const tint = (form: EnergyForm, on: boolean) => (on ? FORM_COLOUR[form] : INK)
const wash = (form: EnergyForm, on: boolean) => (on ? `color-mix(in srgb, ${FORM_COLOUR[form]} 30%, white)` : PALE)

/** Starts a moved part where it was, and lets it travel to where it is drawn. Calm skips to the end. */
const from = (dx: number, dy: number): CSSProperties => ({ '--from-x': `${dx}px`, '--from-y': `${dy}px` }) as CSSProperties

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Where each still thing stands on the bench, in scene units (stage pixels). */
export const STORED_BOX: Record<StoredId, Box> = {
  ball: { x: 30, y: 196, w: 230, h: 204 },
  band: { x: 240, y: 286, w: 250, h: 114 },
  battery: { x: 600, y: 226, w: 176, h: 174 },
  banana: { x: 792, y: 262, w: 226, h: 138 },
}

interface ReleaseProps {
  released: readonly StoredId[]
  /** How often each thing has been let go on this visit. A new count plays that thing again; zero shows it at rest. */
  plays: Record<StoredId, number>
  label: string
}

/** Step 1: a lab bench with four still things, each drawn let go once it has been. */
export function ReleaseScene({ released, plays, label }: ReleaseProps) {
  const done = (id: StoredId) => released.includes(id)
  // Only a thing let go on this visit moves; one let go before is simply shown where it ended up.
  const moving = (id: StoredId) => plays[id] > 0
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height="400" fill={WALL} />
      <rect x="0" y="400" width="1024" height="108" fill="#DCE3EC" />
      <path d="M0 400H1024" stroke={INK} strokeWidth="5" />
      <g key={`ball${plays.ball}`}>
        <BallOnSlope done={done('ball')} moving={moving('ball')} />
      </g>
      {/* Drawn larger than life, scaled about the foot of each set-up, so small parts read. */}
      <g key={`band${plays.band}`} transform="translate(395 400) scale(1.4) translate(-395 -400)">
        <BandAndCar done={done('band')} moving={moving('band')} />
      </g>
      <g key={`battery${plays.battery}`} transform="translate(645 400) scale(1.15) translate(-645 -400)">
        <BatteryAndTorch done={done('battery')} moving={moving('battery')} />
      </g>
      <g key={`banana${plays.banana}`}>
        <BananaAndDetective done={done('banana')} moving={moving('banana')} />
      </g>
    </svg>
  )
}

function BallOnSlope({ done, moving }: { done: boolean; moving: boolean }) {
  return (
    <g data-stored="ball" data-done={done}>
      {/* A tall block with a slope down to the bench */}
      <path d="M44 400V244H110L246 400Z" fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {done ? (
        <g className={moving ? 'go-from' : undefined} style={from(-150, -158)}>
          <circle cx="232" cy="382" r="16" fill={wash('gravitational', true)} stroke={tint('gravitational', true)} strokeWidth="5" />
        </g>
      ) : (
        <circle cx="80" cy="226" r="16" fill={PALE} stroke={INK} strokeWidth="5" />
      )}
    </g>
  )
}

function BandAndCar({ done, moving }: { done: boolean; moving: boolean }) {
  const band = tint('elastic', done)
  return (
    <g data-stored="band" data-done={done}>
      {/* Two posts, one behind the other, with a rubber band between them */}
      <path d="M408 400V328M424 400V336" {...line} stroke={INK} strokeWidth="7" />
      {done ? (
        <path d="M408 340L424 346" {...line} stroke={band} strokeWidth="5" />
      ) : (
        <path d="M408 340L360 366L424 346" {...line} stroke={band} strokeWidth="5" />
      )}
      {/* The toy car: pressed back into the band, or flung forward past the posts */}
      <g className={done && moving ? 'go-from' : undefined} style={done ? from(-150, 0) : undefined}>
        <g transform={done ? 'translate(150 0)' : undefined}>
          <path d="M290 392v-18q0-5 5-5h12l10-14h30l10 14h4q4 0 4 5v18z" fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <circle cx="306" cy="392" r="9" fill={DARK} stroke={INK} strokeWidth="4" />
          <circle cx="346" cy="392" r="9" fill={DARK} stroke={INK} strokeWidth="4" />
        </g>
      </g>
    </g>
  )
}

function BatteryAndTorch({ done, moving }: { done: boolean; moving: boolean }) {
  return (
    <g data-stored="battery" data-done={done}>
      {/* A torch standing on its end, pointing up */}
      <rect x="652" y="296" width="44" height="104" rx="8" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M644 296h60l-8-26h-44z" fill={MID} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <rect x="664" y="320" width="20" height="14" rx="3" fill={INK} />
      {done ? (
        <>
          {/* The battery is inside now, seen through a window in the torch */}
          <rect x="660" y="344" width="28" height="48" rx="4" fill={wash('chemical', true)} stroke={tint('chemical', true)} strokeWidth="4" />
          <g className={moving ? 'go-fade' : undefined} {...line} stroke={FORM_COLOUR.light} strokeWidth="6">
            <path d="M674 256V214M650 258l-20-34M698 258l20-34" />
          </g>
        </>
      ) : (
        <g>
          {/* Waiting beside the torch, on the side away from the car */}
          <rect x="706" y="372" width="52" height="28" rx="6" fill={PALE} stroke={INK} strokeWidth="5" />
          <rect x="758" y="380" width="7" height="12" rx="2" fill={INK} />
          <path d="M716 386h9M720.5 381.5v9M740 386h9" {...line} stroke={INK} strokeWidth="3.5" />
        </g>
      )}
    </g>
  )
}

function BananaAndDetective({ done, moving }: { done: boolean; moving: boolean }) {
  return (
    <g data-stored="banana" data-done={done}>
      {done ? (
        // Only the peel is left; the detective runs, with movement lines behind.
        <path d="M808 396q22-24 28-2 6-22 28 2" {...line} stroke={tint('chemical', true)} strokeWidth="6" />
      ) : (
        <g>
          <path d="M800 360q40 40 80-6q-2 40-42 40t-38-34z" fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <path d="M880 354l7-10" {...line} stroke={INK} strokeWidth="6" />
        </g>
      )}
      <g className={done && moving ? 'go-from' : undefined} style={done ? from(-60, 0) : undefined}>
        <svg x={done ? 926 : 908} y="282" width="96" height="114" viewBox="0 0 104 112" aria-hidden="true">
          <Badger label="" size={104} />
        </svg>
      </g>
      {done && <path d="M914 320h-18M908 342h-24M914 364h-18" {...line} stroke={FORM_COLOUR.kinetic} strokeWidth="5" />}
    </g>
  )
}

/** Step 2: one card picture, 300 by 210 units. Ink until sorted, then its energy's colour. */
export function CardPicture({ card, sorted, label, calm }: { card: CardId; sorted: boolean; label: string; calm?: boolean }) {
  return (
    <svg viewBox="0 0 300 210" width="480" height="336" role="img" aria-label={label} className="card-picture" data-card={card} data-found={sorted}>
      <rect x="0" y="0" width="300" height="210" rx="16" fill={WALL} />
      {CARD_DRAWING[card](sorted, CARD_FORM[card], calm ?? false)}
    </svg>
  )
}

/** The lens's view inside a still thing: warm particles jiggle fast, cool ones slowly, never not at all. */
function ParticleBubble({ cx, cy, fast, on }: { cx: number; cy: number; fast: boolean; on: boolean }) {
  const dots: Array<[number, number]> = [
    [-22, -20],
    [6, -26],
    [26, -10],
    [-28, 6],
    [-4, 0],
    [22, 14],
    [-14, 24],
    [10, 26],
  ]
  return (
    <g data-testid={fast ? 'particles-fast' : 'particles-slow'}>
      <circle cx={cx} cy={cy} r="44" fill="#FFFFFF" stroke={tint('thermal', on)} strokeWidth="4" />
      {dots.map(([dx, dy], i) => (
        <circle
          key={i}
          className={fast ? 'jig-fast' : 'jig-slow'}
          style={{ animationDelay: `${-0.07 * i}s` }}
          cx={cx + dx}
          cy={cy + dy}
          r="6"
          fill={tint('thermal', on)}
        />
      ))}
    </g>
  )
}

const floor = <path d="M0 180H300" stroke={MID} strokeWidth="4" />

const CARD_DRAWING: Record<CardId, (on: boolean, form: EnergyForm, calm: boolean) => ReactNode> = {
  'raised-ball': (on, form) => (
    <>
      {floor}
      {/* A tall cupboard with a ball resting on top */}
      <rect x="108" y="62" width="84" height="118" rx="4" fill={PALE} stroke={INK} strokeWidth="6" />
      <path d="M150 66v110M138 118v12M162 118v12" {...line} stroke={INK} strokeWidth="4" />
      <circle cx="150" cy="40" r="19" fill={wash(form, on)} stroke={tint(form, on)} strokeWidth="6" />
    </>
  ),
  'rolling-ball': (on, form) => (
    <>
      {floor}
      <g {...line} stroke={tint(form, on)} strokeWidth="6">
        <path d="M70 140h46M58 158h56M74 176h40" />
      </g>
      {/* A football: a dark patch in the middle with seams out to the edge */}
      <circle cx="160" cy="154" r="24" fill={PALE} stroke={INK} strokeWidth="6" />
      <path d="M160 143l11 8-4 13h-14l-4-13z" fill={INK} />
      <path d="M160 143v-11M171 151l11-4M167 164l7 10M153 164l-7 10M149 151l-11-4" {...line} stroke={INK} strokeWidth="3" />
    </>
  ),
  battery: (on, form) => (
    <>
      <rect x="80" y="76" width="130" height="60" rx="10" fill={wash(form, on)} stroke={tint(form, on)} strokeWidth="6" />
      <rect x="210" y="92" width="12" height="28" rx="3" fill={INK} />
      <path d="M100 106h18M109 97v18M178 106h18" {...line} stroke={INK} strokeWidth="5" />
    </>
  ),
  lamp: (on, form) => (
    <>
      {floor}
      <g {...line} stroke={tint(form, on)} strokeWidth="6">
        <path d="M120 116l-20 26M150 120v32M180 116l20 26" />
      </g>
      <path d="M116 46h68l18 56H98z" fill={on ? wash(form, true) : PALE} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <path d="M150 102v74M122 178h56" {...line} stroke={INK} strokeWidth="7" />
    </>
  ),
  banana: (on, form) => (
    <path d="M70 92q80 70 160-6q-16 54-80 54t-80-48z" fill={wash(form, on)} stroke={tint(form, on)} strokeWidth="6" strokeLinejoin="round" />
  ),
  'warm-cup': (on, form) => (
    <>
      <g {...line} stroke={tint(form, on)} strokeWidth="5">
        <path d="M70 70q-8-10 0-20t0-20M92 70q-8-10 0-20t0-20" />
      </g>
      <path d="M52 80h60l-6 80H58z" fill={PALE} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <path d="M112 98q20 0 20 18t-22 18" {...line} stroke={INK} strokeWidth="6" />
      <path d="M150 118L176 112" {...line} stroke={DARK} strokeWidth="3" strokeDasharray="3 6" />
      <ParticleBubble cx={226} cy={104} fast on={on} />
    </>
  ),
  band: (on, form) => (
    <>
      {/* Two fingers holding a rubber band stretched long and thin between them */}
      <rect x="52" y="60" width="26" height="90" rx="13" fill={PALE} stroke={INK} strokeWidth="5" />
      <rect x="222" y="60" width="26" height="90" rx="13" fill={PALE} stroke={INK} strokeWidth="5" />
      <rect x="66" y="92" width="168" height="22" rx="11" fill="none" stroke={tint(form, on)} strokeWidth="6" />
      <path d="M34 104h-16M266 104h16" {...line} stroke={INK} strokeWidth="4" />
    </>
  ),
  bell: (on, form) => (
    <>
      <path d="M150 34v14" {...line} stroke={INK} strokeWidth="6" />
      <path d="M150 48q-40 0-42 50l-10 36h104l-10-36q-2-50-42-50z" fill={PALE} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      <circle cx="150" cy="146" r="10" fill={INK} />
      <g {...line} stroke={tint(form, on)} strokeWidth="6">
        <path d="M216 76q16 28 0 56M236 62q26 42 0 84M84 76q-16 28 0 56M64 62q-26 42 0 84" />
      </g>
    </>
  ),
  fan: (on, form) => (
    <>
      <path d="M150 162v26M118 190h64" {...line} stroke={INK} strokeWidth="7" />
      <circle cx="150" cy="94" r="64" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M150 94q-8-44 14-50 14 22-14 50zM150 94q44-8 50 14-22 14-50-14zM150 94q8 44-14 50-14-22 14-50zM150 94q-44 8-50-14 22-14 50 14z" fill={MID} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="150" cy="94" r="8" fill={INK} />
      <g {...line} stroke={tint(form, on)} strokeWidth="5">
        <path d="M78 54a80 80 0 0 1 30-26M222 134a80 80 0 0 1-30 26" />
      </g>
    </>
  ),
  'cold-drink': (on) => (
    <>
      <path d="M50 52h66l-8 108H58z" fill={PALE} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
      {/* Ice cubes */}
      <rect x="62" y="70" width="20" height="20" rx="3" fill="#FFFFFF" stroke={DARK} strokeWidth="3" transform="rotate(-10 72 80)" />
      <rect x="84" y="82" width="20" height="20" rx="3" fill="#FFFFFF" stroke={DARK} strokeWidth="3" transform="rotate(12 94 92)" />
      <path d="M150 112L176 106" {...line} stroke={DARK} strokeWidth="3" strokeDasharray="3 6" />
      <ParticleBubble cx={226} cy={104} fast={false} on={on} />
    </>
  ),
  hands: (on, form) => (
    <>
      {/* Level 1's two hands, larger, rubbing together */}
      <g transform="translate(150 118) scale(1.7) translate(-964 -340)" stroke={INK} strokeWidth="2.5" {...line}>
        <Hand x={952} mirror />
        <Hand x={976} />
      </g>
      <g {...line} stroke={tint(form, on)} strokeWidth="5">
        <path d="M84 96q8-10 0-20t0-20M216 96q8-10 0-20t0-20" />
      </g>
    </>
  ),
}
