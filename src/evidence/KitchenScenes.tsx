import type { ReactNode } from 'react'
import { KITCHEN } from './model'
import type { Kind } from './model'
import { DARK, DARKER, INK, KIND_COLOUR, LIGHT, MID, Thing, line } from './Scenes'
import type { Box, FindSceneProps, ThingState, TrySceneProps } from './Scenes'

/**
 * The two pictures of Kitchen Clues, in the same style as the playground: blue-greys
 * and ink, with what a thing does drawn in ink until it has been named or found.
 */

export const KITCHEN_OBJECT_BOX: Record<string, Box> = {
  fridge: { x: 46, y: 140, w: 148, h: 260 },
  tap: { x: 228, y: 205, w: 112, h: 195 },
  whisk: { x: 384, y: 190, w: 132, h: 210 },
  timer: { x: 534, y: 215, w: 96, h: 185 },
  pan: { x: 654, y: 210, w: 168, h: 190 },
  sponge: { x: 850, y: 225, w: 144, h: 175 },
}
export const KITCHEN_OBJECT_ACROSS = ['fridge', 'tap', 'whisk', 'timer', 'pan', 'sponge']

export const KITCHEN_SPOT_BOX: Record<string, Box> = {
  fan: { x: 52, y: 232, w: 126, h: 168 },
  chair: { x: 200, y: 236, w: 92, h: 164 },
  broom: { x: 300, y: 168, w: 56, h: 232 },
  lights: { x: 380, y: 96, w: 420, h: 74 },
  clock: { x: 412, y: 226, w: 78, h: 174 },
  toaster: { x: 512, y: 232, w: 98, h: 168 },
  dough: { x: 642, y: 222, w: 126, h: 178 },
  fruit: { x: 812, y: 236, w: 98, h: 164 },
}
export const KITCHEN_SPOT_ACROSS = ['fan', 'chair', 'broom', 'lights', 'clock', 'toaster', 'dough', 'fruit']

/** An indoor wall with tiles and a floor. */
function Room({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <defs>
        <linearGradient id="kt-wall" x1="0" y1="0" x2="0" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EDF1F6" />
          <stop offset="1" stopColor="#DCE3EC" />
        </linearGradient>
        <pattern id="kt-tiles" width="72" height="72" patternUnits="userSpaceOnUse">
          <path d="M72 0H0V72" fill="none" stroke="#CBD4E0" strokeWidth="2" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="1024" height="400" fill="url(#kt-wall)" />
      <rect x="0" y="0" width="1024" height="400" fill="url(#kt-tiles)" />
      <rect x="0" y="400" width="1024" height="22" fill="#B4C0D1" />
      <rect x="0" y="422" width="1024" height="86" fill="#93A3BA" />
      <path d="M0 400H1024" stroke={INK} strokeWidth="2.5" />
      {children}
    </svg>
  )
}

const waves = (x: number, y: number) => `M${x} ${y}q7-9 0-18M${x + 22} ${y - 6}q7-9 0-18M${x + 44} ${y}q7-9 0-18`

function Fridge({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const found = state === 'found'
  const c = found ? KIND_COLOUR.light : INK
  return (
    <Thing id="fridge" state={state}>
      <rect x="62" y="150" width="118" height="250" rx="10" fill={LIGHT} />
      <path d="M62 226H180" />
      <path d="M168 176v28" strokeWidth="5" />
      {on ? (
        <>
          {/* The door stands open and the inside is lit. */}
          <rect x="72" y="238" width="98" height="150" rx="4" fill={found ? c : '#FFFFFF'} fillOpacity={found ? 0.28 : 1} />
          <path d="M72 290H170M72 340H170" strokeWidth="2" />
          <circle cx="121" cy="250" r="6" fill={found ? c : '#FFFFFF'} />
          <path d="M121 262v12M106 258l-8 10M136 258l8 10" stroke={c} strokeWidth="4" />
          <path d="M62 232L28 246V400L62 396Z" fill={MID} />
        </>
      ) : (
        <path d="M168 244v44" strokeWidth="5" />
      )}
    </Thing>
  )
}

function Tap({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.movement : INK
  return (
    <Thing id="tap" state={state}>
      {/* A sink set into the worktop, and a tap with a curved spout and a lever. */}
      <path d="M240 300v20q0 8 8 8h72q8 0 8-8v-20z" fill={LIGHT} />
      <path d="M312 296V250q0-24-24-24h-4q-18 0-18 18v6" strokeWidth="7" />
      <path d="M312 268l22-12" strokeWidth="6" />
      <circle cx="336" cy="255" r="5" fill={INK} />
      {on && <path className="go-pulse" d="M260 256V318M272 256V318M252 322l-7 4M280 322l7 4" stroke={c} strokeWidth="4" />}
    </Thing>
  )
}

function Whisk({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.movement : INK
  return (
    <Thing id="whisk" state={state}>
      {/* A balloon whisk standing in a mixing bowl: a handle and four wire loops. */}
      <g className={on ? 'go-stir' : undefined} style={{ transformOrigin: '458px 262px' }}>
        <path d="M486 172L466 218" strokeWidth="8" />
        <path d="M466 218q-34 20-24 56M466 218q-14 24-8 58M466 218q6 26 6 58M466 218q28 18 22 56" strokeWidth="3" />
      </g>
      <path d="M396 262h112q0 34-56 34t-56-34z" fill={LIGHT} />
      {on && <path d="M404 232q34-30 84-12M478 208l12 13-17 3" stroke={c} strokeWidth="4.5" />}
    </Thing>
  )
}

function Timer({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.sound : INK
  return (
    <Thing id="timer" state={state}>
      {/* A wind-up kitchen timer: a round dial with a pointer, on a flat base. No bells, unlike the alarm clock. */}
      <path d="M556 296h52l-6-12h-40z" fill={DARK} />
      <g className={on ? 'go-ring' : undefined} style={{ transformOrigin: '582px 284px', transform: on ? 'rotate(5deg)' : 'none' }}>
        <circle cx="582" cy="256" r="30" fill={LIGHT} />
        <circle cx="582" cy="256" r="9" fill={DARK} />
        <path d="M582 247V232" strokeWidth="4" />
        <path d="M582 280v-6M558 256h6M600 256h6M565 239l4 4M599 239l-4 4M565 273l4-4M599 273l-4-4" strokeWidth="2" />
      </g>
      {on && <path d="M544 238q-9 14 0 30M532 230q-15 22 0 46M620 238q9 14 0 30M632 230q15 22 0 46" stroke={c} strokeWidth="4" />}
    </Thing>
  )
}

function Pan({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.warming : INK
  return (
    <Thing id="pan" state={state}>
      <rect x="668" y="286" width="126" height="10" rx="3" fill={DARKER} />
      {on && <path d="M690 291h82" stroke={c} strokeWidth="5" />}
      <path d="M688 260h84v20q0 6-6 6h-72q-6 0-6-6z" fill={DARK} />
      <path d="M772 266h44" strokeWidth="7" />
      {on && <path className="go-pulse" d={waves(708, 250)} stroke={c} strokeWidth="4" />}
    </Thing>
  )
}

function Sponge({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.shape : INK
  return (
    <Thing id="sponge" state={state}>
      {on ? (
        <>
          {/* Squeezed: pushed in from both sides, so it is narrower and taller. */}
          <path d="M896 252q26 10 52 0q-12 22 0 44q-26-10-52 0q12-22 0-44z" fill={LIGHT} stroke={c} strokeWidth="4" />
          <path d="M866 274h18m-7-7l7 7-7 7M978 274h-18m7-7l-7 7 7 7" stroke={c} strokeWidth="4" />
        </>
      ) : (
        <>
          {/* A washing-up sponge: a soft block with a darker scouring layer on top. */}
          <rect x="878" y="262" width="88" height="34" rx="8" fill={LIGHT} />
          <path d="M878 272v-2q0-8 8-8h72q8 0 8 8v2z" fill={DARK} />
        </>
      )}
      <path d={on ? 'M912 268h2M928 276h2M918 284h2' : 'M894 280h2M912 288h2M930 280h2M948 288h2'} strokeWidth="3.5" />
    </Thing>
  )
}

const TRY: Record<string, (p: { state: ThingState }) => ReactNode> = {
  fridge: Fridge,
  tap: Tap,
  whisk: Whisk,
  timer: Timer,
  pan: Pan,
  sponge: Sponge,
}

/** The kitchen: a fridge on the floor and five things on a worktop. */
export function KitchenTryScene({ active, tried, label }: TrySceneProps) {
  return (
    <Room label={label}>
      <g stroke={INK} strokeWidth="2.5" {...line}>
        <rect x="222" y="310" width="786" height="90" fill="#C9D3E2" />
        <path d="M420 310V400M620 310V400M820 310V400M300 350h40M500 350h40M700 350h40M900 350h40" stroke="#8C9BB3" />
        <rect x="214" y="296" width="802" height="14" rx="3" fill={MID} />
      </g>
      {KITCHEN_OBJECT_ACROSS.map((id) => {
        const Draw = TRY[id]
        const state: ThingState = tried.includes(id) ? 'found' : active === id ? 'acting' : 'idle'
        return <Draw key={id} state={state} />
      })}
    </Room>
  )
}

/** A room at home: five things doing something and three at rest. */
export function KitchenFindScene({ spotted, label }: FindSceneProps) {
  const fx = (kind: Kind) => (spotted.includes(kind) ? KIND_COLOUR[kind] : INK)
  const state = (id: string): ThingState => {
    const kind = KITCHEN.spotKind[id]
    return kind === null ? 'idle' : spotted.includes(kind) ? 'found' : 'acting'
  }
  const lit = spotted.includes('light')
  const bulbs = [410, 480, 550, 620, 690, 760]
  return (
    <Room label={label}>
      <Thing id="fan" state={state('fan')}>
        <rect x="62" y="336" width="106" height="10" rx="3" fill={MID} />
        <path d="M76 346V400M154 346V400" strokeWidth="5" />
        <path d="M115 336V318M96 336h38" strokeWidth="5" />
        <circle cx="115" cy="280" r="38" fill={LIGHT} />
        <g className="fan-spin">
          <circle cx="115" cy="280" r="34" fill="none" />
          <path d="M115 280q-6-26 10-30 10 14-10 30zM115 280q26 4 26 20-16 6-26-20zM115 280q-20 14-32 4 4-16 32-4z" fill={DARK} />
        </g>
        <circle cx="115" cy="280" r="5" fill={INK} />
        <path className="go-pulse" d="M70 252q-14 28 0 56M160 252q14 28 0 56" stroke={fx('movement')} strokeWidth="5" />
      </Thing>
      <Thing id="chair" state="idle">
        <path d="M214 400V250M214 330h62M276 400V330M214 268h10M214 300h10" strokeWidth="5" />
        <rect x="210" y="324" width="72" height="10" rx="3" fill={MID} />
      </Thing>
      <Thing id="broom" state="idle">
        <path d="M318 180L332 352" strokeWidth="5" />
        <path d="M314 352h36l8 44h-52z" fill={MID} />
        <path d="M322 362v28M334 362v28M346 362v28" strokeWidth="2" />
      </Thing>
      <Thing id="lights" state={state('lights')}>
        <path d="M384 112q103 40 206 0t206 0" />
        {bulbs.map((x, i) => {
          const y = 126 + (i % 2 === 0 ? 6 : -2)
          return (
            <g key={x}>
              <path d={`M${x} ${y - 6}v6`} />
              <ellipse cx={x} cy={y + 9} rx="7" ry="9" fill={lit ? KIND_COLOUR.light : '#FFFFFF'} />
              <path d={`M${x - 13} ${y + 20}l-5 7M${x + 13} ${y + 20}l5 7M${x} ${y + 24}v8`} stroke={fx('light')} strokeWidth="3" />
            </g>
          )
        })}
      </Thing>
      <g stroke={INK} strokeWidth="2.5" {...line}>
        <rect x="390" y="300" width="600" height="12" rx="3" fill={MID} />
        <path d="M410 312V400M970 312V400" strokeWidth="5" />
      </g>
      <Thing id="clock" state={state('clock')}>
        <path d="M434 294l-6 6M468 294l6 6" strokeWidth="5" />
        <path d="M430 246q4-14 16-10M472 246q-4-14-16-10" strokeWidth="6" />
        <path d="M451 234v-8" strokeWidth="4" />
        <circle cx="451" cy="270" r="26" fill={LIGHT} />
        <path d="M451 270V254M451 270l10 6" strokeWidth="3.5" />
        <path className="go-pulse" d="M416 250q-8 12 0 26M486 250q8 12 0 26" stroke={fx('sound')} strokeWidth="4" />
      </Thing>
      <Thing id="toaster" state={state('toaster')}>
        <path d="M534 262v-10h20v10M566 262v-10h20v10" fill={LIGHT} />
        <rect x="520" y="258" width="82" height="42" rx="10" fill={MID} />
        <path d="M602 272h8v12" strokeWidth="5" />
        <path className="go-pulse" d={waves(538, 244)} stroke={fx('warming')} strokeWidth="4" />
      </Thing>
      <Thing id="dough" state={state('dough')}>
        <path d="M654 300q8-20 52-20t52 20z" fill={LIGHT} stroke={fx('shape')} strokeWidth="4" />
        <rect x="664" y="262" width="84" height="16" rx="8" fill={DARK} />
        <path d="M650 270h14M748 270h14" strokeWidth="6" />
        <path d="M706 232v20m-7-7l7 7 7-7" stroke={fx('shape')} strokeWidth="4" />
      </Thing>
      <Thing id="fruit" state="idle">
        {/* An orange, an apple with its stalk and leaf, and a banana over the rim of the bowl */}
        <circle cx="844" cy="264" r="15" fill={LIGHT} />
        <path d="M838 256l2 2M848 262l2 2M840 270l2 2" strokeWidth="2" />
        <path d="M876 254q-4-4-10-4-12 0-12 14 0 18 13 18 4 0 9-3 5 3 9 3 13 0 13-18 0-14-12-14-6 0-10 4z" fill={LIGHT} />
        <path d="M876 254q0-8 4-12" strokeWidth="2.5" />
        <path d="M880 246q8-6 13-1-6 6-13 1z" fill={MID} strokeWidth="2" />
        <path d="M826 262C834 288 884 290 902 262L908 254L902 251L896 258C882 274 846 274 826 262Z" fill={LIGHT} />
        <path d="M822 276h78q0 24-39 24t-39-24z" fill={MID} />
      </Thing>
    </Room>
  )
}
