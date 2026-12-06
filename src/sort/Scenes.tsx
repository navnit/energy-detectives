import { useId } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Hand } from '../evidence/Scenes'
import { along, usePlayback } from '../ui/usePlayback'
import type { EnergyForm } from '../ui/shared-copy'
import { Detective } from '../ui/Detective'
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
  ball: { x: 24, y: 196, w: 248, h: 204 },
  band: { x: 276, y: 256, w: 226, h: 144 },
  battery: { x: 510, y: 320, w: 270, h: 80 },
  banana: { x: 792, y: 262, w: 226, h: 138 },
}

interface ReleaseProps {
  released: readonly StoredId[]
  /** How often each thing has been let go on this visit. A new count plays that thing again; zero shows it at rest. */
  plays: Record<StoredId, number>
  label: string
  /** Movement switched off: things let go are shown where they end up. */
  calm?: boolean
}

/** Step 1: a lab bench with four still things, each drawn let go once it has been. */
export function ReleaseScene({ released, plays, label, calm = false }: ReleaseProps) {
  const done = (id: StoredId) => released.includes(id)
  // Only a thing let go on this visit moves; one let go before is simply shown where it ended up.
  const moving = (id: StoredId) => plays[id] > 0
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height="400" fill={WALL} />
      <rect x="0" y="400" width="1024" height="108" fill="#DCE3EC" />
      <path d="M0 400H1024" stroke={INK} strokeWidth="5" />
      <g key={`ball${plays.ball}`}>
        <BallOnSlope done={done('ball')} moving={moving('ball')} calm={calm} />
      </g>
      {/* Drawn larger than life, scaled about the foot of each set-up, so small parts read. */}
      <g key={`band${plays.band}`} transform="translate(409 400) scale(1.4) translate(-395 -400)">
        <BandAndCar done={done('band')} moving={moving('band')} calm={calm} />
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

/** The ball's path: along the top of the block, down the slope's surface, and a little way along the bench. */
const BALL_PATH = [
  { x: 66, y: 228 },
  { x: 96, y: 228 },
  { x: 106, y: 234 },
  { x: 231, y: 384 },
  { x: 254, y: 384 },
]
const BALL_R = 16

function BallOnSlope({ done, moving, calm }: { done: boolean; moving: boolean; calm: boolean }) {
  // Rolls faster as it goes down: a gentle start, then quicker.
  const p = usePlayback(done && moving, 0, 1.3, calm)
  const at = done ? along(BALL_PATH, p * p) : { ...BALL_PATH[0], distance: 0 }
  const turn = (at.distance / BALL_R) * (180 / Math.PI)
  return (
    <g data-stored="ball" data-done={done}>
      {/* A tall block with a slope down to the bench */}
      <path d="M32 400V244H94L224 400Z" fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {/* The ball, with a stripe so it can be seen to roll */}
      <g transform={`translate(${at.x} ${at.y}) rotate(${turn})`} data-part="ball">
        <circle r={BALL_R} fill={wash('gravitational', done)} stroke={tint('gravitational', done)} strokeWidth="5" />
        <path d={`M${-BALL_R + 5} 0H${BALL_R - 5}`} {...line} stroke={tint('gravitational', done)} strokeWidth="3" />
      </g>
    </g>
  )
}

/**
 * A banana lying on its side, drawn in a 200 by 100 box: fat in the middle and curved, with a
 * stalk at one end, a dark tip at the other, and a ridge running along it.
 */
export function Banana({ x, y, scale = 1, stroke = INK, fill = PALE }: { x: number; y: number; scale?: number; stroke?: string; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} data-part="banana">
      <path
        d={BANANA_D}
        fill={fill}
        stroke={stroke}
        strokeWidth={5 / scale}
        strokeLinejoin="round"
      />
      <path d="M22 44C58 78 140 82 182 44" {...line} stroke={stroke} strokeWidth={3 / scale} opacity="0.55" />
      <ellipse cx="11" cy="33" rx="6" ry="5" fill={INK} />
      <path d="M192 22l7 4" {...line} stroke={INK} strokeWidth={7 / scale} />
    </g>
  )
}

const BANANA_D = 'M10 32C28 98 162 104 188 46L200 26L190 21L178 36C150 50 62 46 10 32Z'
/** Where a bite has cut the banana: a scalloped edge, three teeth marks deep. */
const BITE_EDGE = 'M56 110L56 96A13 13 0 0 0 56 72A13 13 0 0 0 56 48A13 13 0 0 0 56 24L56 0'

/** The banana once the detective has eaten some: its tip end bitten off, with a scalloped edge. */
function Bitten({ x, y, scale, colour }: { x: number; y: number; scale: number; colour: string }) {
  const id = useId()
  return (
    <g data-part="bitten" transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        <clipPath id={`${id}-left`}>
          <path d={`${BITE_EDGE}H220V110Z`} />
        </clipPath>
        <clipPath id={`${id}-banana`}>
          <path d={BANANA_D} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-left)`}>
        <path d={BANANA_D} fill={`color-mix(in srgb, ${colour} 30%, white)`} stroke={colour} strokeWidth={5 / scale} strokeLinejoin="round" />
        <path d="M22 44C58 78 140 82 182 44" {...line} stroke={colour} strokeWidth={3 / scale} opacity="0.55" />
      </g>
      <path d={BITE_EDGE} {...line} stroke={colour} strokeWidth={4 / scale} clipPath={`url(#${id}-banana)`} />
    </g>
  )
}

/**
 * A catapult: a Y-shaped frame on a little stand, its rubber band pulled back to a pouch
 * holding a soft ball. Let go, the band snaps straight and flings the ball forward.
 */
function Catapult({
  cx,
  base,
  done,
  moving,
  calm = false,
  pullX,
  pullY,
  land,
  band,
}: {
  cx: number
  base: number
  done: boolean
  moving: boolean
  calm?: boolean
  pullX: number
  pullY: number
  land: { x: number; y: number }
  band: string
}) {
  const fork = base - 50
  const tips = { l: { x: cx - 22, y: base - 92 }, r: { x: cx + 22, y: base - 92 } }
  const mid = { x: cx, y: tips.l.y }
  const p = usePlayback(done && moving, 0, 1.4, calm)
  // Not yet let go: the band pulled back to the pouch, holding the ball.
  let pouch = { x: pullX + 8, y: pullY }
  let ball = { x: pullX, y: pullY }
  if (done) {
    const RELEASE = 0.16
    if (p < RELEASE) {
      // The band snaps forward, carrying the ball in its pouch past the frame.
      const t = p / RELEASE
      const e = t * t
      pouch = { x: pullX + 8 + (mid.x + 22 - pullX - 8) * e, y: pullY + (mid.y - pullY) * e }
      ball = { x: pouch.x - 8, y: pouch.y }
    } else {
      // The ball flies on in an arc; the band twangs back and forth, then rests straight.
      const t = (p - RELEASE) / (1 - RELEASE)
      const start = { x: mid.x + 14, y: mid.y }
      const top = { x: (start.x + land.x) / 2, y: Math.min(start.y, land.y) - 70 }
      ball = {
        x: (1 - t) * (1 - t) * start.x + 2 * (1 - t) * t * top.x + t * t * land.x,
        y: (1 - t) * (1 - t) * start.y + 2 * (1 - t) * t * top.y + t * t * land.y,
      }
      const wobble = 22 * Math.cos(t * 22) * Math.exp(-t * 6)
      pouch = { x: mid.x + wobble, y: mid.y }
    }
  }
  return (
    <g data-part="catapult">
      {/* The frame: a handle on a stand, forking into two arms */}
      <rect x={cx - 18} y={base - 10} width="36" height="10" rx="3" fill={MID} stroke={INK} strokeWidth="4" />
      <path d={`M${cx} ${base - 10}V${fork}L${tips.l.x} ${tips.l.y}M${cx} ${fork}L${tips.r.x} ${tips.r.y}`} {...line} stroke={INK} strokeWidth="14" />
      <path d={`M${cx} ${base - 10}V${fork}L${tips.l.x} ${tips.l.y}M${cx} ${fork}L${tips.r.x} ${tips.r.y}`} {...line} stroke={MID} strokeWidth="6" />
      {/* The band, from both arms to its pouch: stretched back, snapping forward, then straight */}
      <path d={`M${tips.l.x} ${tips.l.y}L${pouch.x} ${pouch.y}L${tips.r.x} ${tips.r.y}`} {...line} stroke={band} strokeWidth="5" data-part="band" />
      <g data-part="stone">
        <circle cx={ball.x} cy={ball.y} r="13" fill={PALE} stroke={INK} strokeWidth="4" />
      </g>
      {!done && <path d={`M${pullX + 6} ${pullY - 14}q10 14 0 28`} {...line} stroke={DARK} strokeWidth="5" />}
    </g>
  )
}

function BandAndCar({ done, moving, calm }: { done: boolean; moving: boolean; calm: boolean }) {
  return (
    <g data-stored="band" data-done={done}>
      <Catapult cx={360} base={400} done={done} moving={moving} calm={calm} pullX={308} pullY={326} land={{ x: 450, y: 387 }} band={tint('elastic', done)} />
    </g>
  )
}

function BatteryAndTorch({ done, moving }: { done: boolean; moving: boolean }) {
  return (
    <g data-stored="battery" data-done={done}>
      {/* A hand torch lying on the bench: a grip with a switch, a flared head and a round lens */}
      <rect x="600" y="362" width="84" height="30" rx="10" fill={PALE} stroke={INK} strokeWidth="5" />
      <rect x="630" y="354" width="22" height="9" rx="3" fill={MID} stroke={INK} strokeWidth="3" />
      <path d="M684 366l30-14v50l-30-14z" fill={MID} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <ellipse cx="716" cy="377" rx="5" ry="25" fill={done ? '#FFFFFF' : PALE} stroke={INK} strokeWidth="4" />
      {done ? (
        <>
          {/* The battery is inside the grip now */}
          <rect x="608" y="369" width="56" height="16" rx="4" fill={wash('chemical', true)} stroke={tint('chemical', true)} strokeWidth="3" />
          <g className={moving ? 'go-fade' : undefined}>
            <path d="M724 360L764 340V414L724 394Z" fill={FORM_COLOUR.light} opacity="0.25" />
            <path d="M728 377h34M726 364l34-17M726 390l34 17" {...line} stroke={FORM_COLOUR.light} strokeWidth="5" />
          </g>
        </>
      ) : (
        <g>
          {/* The battery, waiting beside the torch */}
          <rect x="540" y="372" width="48" height="26" rx="6" fill={PALE} stroke={INK} strokeWidth="5" />
          <rect x="588" y="379" width="6" height="12" rx="2" fill={INK} />
          <path d="M549 385h8M553 381v8M570 385h8" {...line} stroke={INK} strokeWidth="3.5" />
        </g>
      )}
    </g>
  )
}

function BananaAndDetective({ done, moving }: { done: boolean; moving: boolean }) {
  return (
    <g data-stored="banana" data-done={done}>
      <g transform="rotate(-12 852 365)">
        {done ? <Bitten x={790} y={334} scale={0.62} colour={tint('chemical', true)} /> : <Banana x={790} y={334} scale={0.62} />}
      </g>
      <g className={done && moving ? 'go-from' : undefined} style={done ? from(-60, 0) : undefined}>
        <Detective x={done ? 924 : 908} ground={400} scale={0.9} running={done && moving} />
      </g>
      {done && <path d="M922 318h-16M916 334h-22M922 350h-16" {...line} stroke={FORM_COLOUR.kinetic} strokeWidth="5" />}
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
      {dots.map(([dx, dy], i) => {
        const x = cx + dx
        const y = cy + dy
        // Static motion marks keep warm particles reading fast and cool particles reading slow even under Calm.
        const marks = fast ? `M${x + 9} ${y - 6}q4 6 0 12M${x - 9} ${y - 6}q-4 6 0 12` : `M${x + 9} ${y - 4}q3 4 0 8`
        return (
          <g key={i}>
            <path d={marks} fill="none" stroke={tint('thermal', on)} strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.75" />
            <circle
              className={fast ? 'jig-fast' : 'jig-slow'}
              style={{ animationDelay: `${-0.07 * i}s` }}
              cx={x}
              cy={y}
              r="6"
              fill={tint('thermal', on)}
            />
          </g>
        )
      })}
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
    <g transform="rotate(-12 150 105)">
      <Banana x={50} y={50} stroke={tint(form, on)} fill={wash(form, on)} />
    </g>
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
      {floor}
      <Catapult cx={190} base={180} done={false} moving={false} pullX={110} pullY={104} land={{ x: 0, y: 0 }} band={tint(form, on)} />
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
      <g className="fan-spin">
        <circle cx="150" cy="94" r="58" fill="none" />
        <path d="M150 94q-8-44 14-50 14 22-14 50zM150 94q44-8 50 14-22 14-50-14zM150 94q8 44-14 50-14-22 14-50zM150 94q-44 8-50-14 22-14 50 14z" fill={MID} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      </g>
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
