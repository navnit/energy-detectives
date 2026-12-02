import type { ReactNode } from 'react'
import { PLAYGROUND } from './model'
import type { Kind, ObjectId, SpotId } from './model'

/**
 * The two playground pictures of Evidence Hunt, drawn in the same blue-greys and ink
 * as the lab. What a thing does (the swing swinging, the torch shining) is drawn in
 * plain ink until the child has named or found it. Only then does it take its colour,
 * so colour is the reward for noticing, never a clue to the answer.
 */

export const INK = '#14202E'
export const LIGHT = '#F7F9FC'
export const MID = '#B7C3D4'
export const DARK = '#586D90'
export const DARKER = '#3B4D6C'

/** The colour each kind of evidence has once found: the colour its energy has in later levels. */
export const KIND_COLOUR: Record<Kind, string> = {
  movement: '#23914B',
  light: '#C79200',
  sound: '#7447C2',
  warming: '#CC3B33',
  shape: '#CF4687',
}

/** Where each thing sits in the picture, in scene units. The tappable area matches it. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export const OBJECT_BOX: Record<ObjectId, Box> = {
  swing: { x: 60, y: 150, w: 180, h: 250 },
  football: { x: 270, y: 320, w: 150, h: 80 },
  bell: { x: 440, y: 230, w: 120, h: 170 },
  torch: { x: 578, y: 280, w: 170, h: 120 },
  band: { x: 765, y: 280, w: 140, h: 120 },
  hands: { x: 912, y: 268, w: 106, h: 132 },
}
/** Left to right, as they stand in the picture: the order the keyboard visits them. */
export const OBJECT_ACROSS: ObjectId[] = ['swing', 'football', 'bell', 'torch', 'band', 'hands']

export const SPOT_BOX: Record<SpotId, Box> = {
  roundabout: { x: 55, y: 318, w: 170, h: 82 },
  ball: { x: 243, y: 334, w: 74, h: 66 },
  lamp: { x: 322, y: 160, w: 86, h: 240 },
  radio: { x: 438, y: 248, w: 108, h: 82 },
  mug: { x: 552, y: 260, w: 80, h: 70 },
  kite: { x: 652, y: 334, w: 86, h: 66 },
  trampoline: { x: 740, y: 320, w: 140, h: 80 },
  bicycle: { x: 893, y: 296, w: 124, h: 104 },
}
export const SPOT_ACROSS: SpotId[] = ['roundabout', 'ball', 'lamp', 'radio', 'mug', 'kite', 'trampoline', 'bicycle']

export type ThingState = 'idle' | 'acting' | 'found'

export const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** What a picture is given: which thing is acting, what has been found, and its description in words. */
export interface TrySceneProps {
  active: string | null
  tried: string[]
  label: string
}
export interface FindSceneProps {
  spotted: Kind[]
  label: string
}

function Backdrop({ children, label, tree = false }: { children: ReactNode; label: string; tree?: boolean }) {
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <defs>
        <linearGradient id="ev-sky" x1="0" y1="0" x2="0" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EDF1F6" />
          <stop offset="1" stopColor="#DCE3EC" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="1024" height="400" fill="url(#ev-sky)" />
      {/* Clouds and a far fence, kept pale so they stay in the background */}
      <g {...line} stroke="#C3CCD9" strokeWidth="3">
        <path d="M120 86q6-22 30-18 12-22 36-8 22-6 26 16 18 2 16 16H112q-8-4 8-6z" fill="#F7F9FC" />
        <path d="M700 60q6-20 28-16 14-18 34-4 20-4 22 14 14 2 12 14H694q-6-4 6-8z" fill="#F7F9FC" />
        <path d="M0 330H1024M0 356H1024" />
        {tree && (
          <>
            <path d="M996 400V288" strokeWidth="6" />
            <path d="M996 300c-30 8-56-10-46-34-20-18-4-48 20-44 4-24 40-30 52-8 26-8 44 20 30 40 14 22-16 48-56 46z" fill="#F7F9FC" />
          </>
        )}
        <path d="M30 316V400M110 316V400M250 316V400M430 316V400M570 316V400M760 316V400M910 316V400M1000 316V400" />
      </g>
      <rect x="0" y="400" width="1024" height="22" fill="#B4C0D1" />
      <rect x="0" y="422" width="1024" height="86" fill="#93A3BA" />
      <path d="M0 400H1024" stroke={INK} strokeWidth="2.5" />
      {children}
    </svg>
  )
}

/** One thing in a picture: its state decides whether it is doing something and in what colour. */
export function Thing({ id, state, children }: { id: string; state: ThingState; children: ReactNode }) {
  return (
    <g data-thing={id} data-state={state} stroke={INK} strokeWidth="2.5" {...line}>
      {children}
    </g>
  )
}

function Swing({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.movement : INK
  return (
    <Thing id="swing" state={state}>
      <path d="M82 400L150 170L218 400" strokeWidth="5" />
      <circle cx="150" cy="170" r="6" fill={INK} />
      <g className={on ? 'go-swing' : undefined} style={{ transformOrigin: '150px 170px', transform: on ? 'rotate(18deg)' : 'none' }}>
        <path d="M138 172V318M162 172V318" />
        <rect x="124" y="318" width="52" height="11" rx="3" fill={DARK} />
      </g>
      {on && <path d="M70 300q-8-26 4-48M232 304q10-26-2-50" stroke={c} strokeWidth="5" />}
    </Thing>
  )
}

function Football({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.movement : INK
  return (
    <Thing id="football" state={state}>
      {on && <path d="M286 366h34M278 378h40M286 390h34" stroke={c} strokeWidth="5" />}
      <g className={on ? 'go-roll' : undefined} style={{ transform: on ? 'translateX(64px)' : 'none' }}>
        <circle cx="318" cy="378" r="21" fill={LIGHT} />
        <path d="M318 366l10 8-4 12h-12l-4-12zM318 357v9M328 374l9-4M324 386l6 8M312 386l-6 8M308 374l-9-4" strokeWidth="2" />
      </g>
    </Thing>
  )
}

function Bell({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.sound : INK
  return (
    <Thing id="bell" state={state}>
      <path d="M468 400V246H506" strokeWidth="5" />
      <g className={on ? 'go-ring' : undefined} style={{ transformOrigin: '506px 248px', transform: on ? 'rotate(9deg)' : 'none' }}>
        <path d="M506 250c-17 0-23 15-23 32v10h46v-10c0-17-6-32-23-32z" fill={MID} />
        <circle cx="506" cy="299" r="5" fill={INK} />
      </g>
      {on && <path d="M476 266q-9 14 0 30M464 258q-15 22 0 46M538 266q9 14 0 30M550 258q15 22 0 46" stroke={c} strokeWidth="4" />}
    </Thing>
  )
}

function Torch({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const found = state === 'found'
  const c = found ? KIND_COLOUR.light : INK
  return (
    <Thing id="torch" state={state}>
      <rect x="585" y="352" width="160" height="12" rx="3" fill={MID} />
      <path d="M602 364V400M728 364V400" strokeWidth="5" />
      {/* The beam stays above the bench it is lying on. */}
      {on && <path d="M690 324L750 288V350H690Z" fill={found ? c : '#FFFFFF'} fillOpacity={found ? 0.3 : 0.85} stroke="none" />}
      {/* A hand torch lying on the bench: grip with a switch, a flared head and a round lens. */}
      <rect x="600" y="332" width="64" height="20" rx="8" fill={DARKER} />
      <path d="M612 337v10M620 337v10M628 337v10" stroke={MID} strokeWidth="2" />
      <rect x="638" y="327" width="16" height="7" rx="3" fill={MID} />
      <path d="M662 334l20-10v36l-20-10z" fill={MID} />
      <ellipse cx="683" cy="342" rx="4.5" ry="18" fill={on ? '#FFFFFF' : LIGHT} />
      {on && <path d="M696 340h48M694 328l46-24M696 314l34-22" stroke={c} strokeWidth="4" />}
    </Thing>
  )
}

function Band({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.shape : INK
  // A rubber band looped round two thin pegs on a plank, seen from the front. Slack, it sags
  // in a loose loop; when the right peg is pulled away it stretches long and thin.
  const right = on ? 884 : 846
  return (
    <Thing id="band" state={state}>
      <path d="M835 400V356" strokeWidth="5" />
      <rect x="772" y="344" width="128" height="12" rx="3" fill={MID} />
      <path d={`M796 344V316M${right} 344V316`} strokeWidth="5" />
      {on ? (
        <path d={`M790 314H${right + 6}Q${right + 12} 322 ${right + 6} 330H790Q784 322 790 314Z`} stroke={c} strokeWidth="5" />
      ) : (
        <path d={`M790 316Q821 308 852 316Q860 326 852 334Q821 348 790 334Q782 326 790 316Z`} stroke={c} strokeWidth="5" />
      )}
      <circle cx="796" cy="313" r="5" fill={DARKER} />
      <circle cx={right} cy="313" r="5" fill={DARKER} />
      {on && <path d="M856 296h22m-6-6l6 6-6 6" stroke={c} strokeWidth="4" />}
    </Thing>
  )
}

/** One open hand, fingers up, with a cuff and a forearm. The thumb is on the right unless mirrored. */
export function Hand({ x, mirror = false }: { x: number; mirror?: boolean }) {
  return (
    <g transform={`translate(${x} 352) scale(${mirror ? -1 : 1} 1)`}>
      <path d="M-14 4L-20 46H18L14 4Z" fill={DARK} />
      <rect x="15" y="-36" width="9" height="24" rx="4.5" fill={LIGHT} transform="rotate(34 15 -14)" />
      <rect x="-15" y="-60" width="7.5" height="30" rx="3.75" fill={LIGHT} />
      <rect x="-7.4" y="-67" width="7.5" height="36" rx="3.75" fill={LIGHT} />
      <rect x="0.2" y="-65" width="7.5" height="34" rx="3.75" fill={LIGHT} />
      <rect x="7.8" y="-57" width="7.5" height="27" rx="3.75" fill={LIGHT} />
      <rect x="-15" y="-40" width="30.3" height="42" rx="9" fill={LIGHT} />
      <rect x="-17" y="-3" width="34" height="9" rx="3" fill={MID} />
    </g>
  )
}

function Hands({ state }: { state: ThingState }) {
  const on = state !== 'idle'
  const c = state === 'found' ? KIND_COLOUR.warming : INK
  // Two open hands side by side. Rubbing brings them together and slides one against the other.
  return (
    <Thing id="hands" state={state}>
      <Hand x={on ? 950 : 944} mirror />
      <g className={on ? 'go-rub' : undefined}>
        <Hand x={on ? 978 : 986} />
      </g>
      {on && <path d="M940 272q7-9 0-18M964 266q7-9 0-18M988 272q7-9 0-18" stroke={c} strokeWidth="4" />}
    </Thing>
  )
}

const TRY: Record<ObjectId, (p: { state: ThingState }) => ReactNode> = {
  swing: Swing,
  football: Football,
  bell: Bell,
  torch: Torch,
  band: Band,
  hands: Hands,
}

/** The first picture: six things to try. */
export function TryScene({ active, tried, label }: TrySceneProps) {
  return (
    <Backdrop label={label}>
      {(Object.keys(TRY) as ObjectId[]).map((id) => {
        const Draw = TRY[id]
        // A thing shows its colour once found. While it is the one being asked about, it acts in ink.
        const state: ThingState = tried.includes(id) ? 'found' : active === id ? 'acting' : 'idle'
        return <Draw key={id} state={state} />
      })}
    </Backdrop>
  )
}

/** The second picture: five things doing something and three at rest. */
export function FindScene({ spotted, label }: FindSceneProps) {
  const fx = (kind: Kind) => (spotted.includes(kind) ? KIND_COLOUR[kind] : INK)
  const state = (id: SpotId): ThingState => {
    const kind = PLAYGROUND.spotKind[id]
    return kind === null ? 'idle' : spotted.includes(kind) ? 'found' : 'acting'
  }
  const lit = spotted.includes('light')
  return (
    <Backdrop label={label} tree>
      <Thing id="roundabout" state={state('roundabout')}>
        {/* A playground roundabout: a disc on the ground, a hub, and hooped handrails to hold. */}
        <ellipse cx="140" cy="388" rx="72" ry="11" fill={MID} />
        <path d="M140 386V338" strokeWidth="5" />
        <circle cx="140" cy="336" r="5" fill={INK} />
        <path d="M84 386q2-44 56-48M196 386q-2-44-56-48M112 394q0-30 28-54M168 394q0-30-28-54" />
        <path className="go-pulse" d="M76 338q64-26 128 0M196 328l8 10-13 3" stroke={fx('movement')} strokeWidth="5" />
      </Thing>
      <Thing id="ball" state="idle">
        <circle cx="280" cy="379" r="20" fill={LIGHT} />
        <path d="M266 372q14 8 28 0" strokeWidth="2" />
      </Thing>
      <Thing id="lamp" state={state('lamp')}>
        <path d="M365 400V196" strokeWidth="5" />
        <path d="M343 196h44l-7-28h-30z" fill={INK} />
        <ellipse cx="365" cy="198" rx="17" ry="6" fill={lit ? KIND_COLOUR.light : '#FFFFFF'} />
        <path d="M365 212v18M344 208l-11 14M386 208l11 14" stroke={fx('light')} strokeWidth="4" />
      </Thing>
      <g stroke={INK} strokeWidth="2.5" {...line}>
        <rect x="430" y="330" width="212" height="12" rx="3" fill={MID} />
        <path d="M446 342V400M626 342V400" strokeWidth="5" />
      </g>
      <Thing id="radio" state={state('radio')}>
        <path d="M512 286l16-28" />
        <rect x="448" y="286" width="82" height="44" rx="7" fill={DARK} />
        <circle cx="472" cy="308" r="12" fill={MID} />
        <path d="M494 300h26M494 310h26M494 320h16" stroke={LIGHT} strokeWidth="2" />
        <path className="go-pulse" d="M540 276q9 12 0 26M552 268q15 20 0 42" stroke={fx('sound')} strokeWidth="4" />
      </Thing>
      <Thing id="mug" state={state('mug')}>
        <path d="M570 300h38v24q0 6-6 6h-26q-6 0-6-6z" fill={LIGHT} />
        <path d="M608 306q13 0 13 9t-13 9" />
        <path className="go-pulse" d="M579 292q7-9 0-18M591 292q7-9 0-18M603 292q7-9 0-18" stroke={fx('warming')} strokeWidth="4" />
      </Thing>
      <Thing id="kite" state="idle">
        {/* A kite at rest, propped on its point, with its tail and bows trailing on the ground. */}
        <path d="M692 338l24 30-22 30-24-30z" fill={LIGHT} />
        <path d="M692 338l2 60M670 368h46" strokeWidth="2" />
        <path d="M694 398q10-8 20-2t18-4" strokeWidth="2" />
        <path d="M710 391l5-7 5 7zM724 393l5-7 5 7z" fill={DARK} strokeWidth="1.5" />
      </Thing>
      <Thing id="trampoline" state={state('trampoline')}>
        <path d="M752 400V364M868 400V364M744 364H876" strokeWidth="5" />
        <path d="M750 366Q810 402 870 366" stroke={fx('shape')} strokeWidth="5" />
        <circle cx="810" cy="364" r="17" fill={LIGHT} />
        <path d="M810 328v12m-5-5l5 5 5-5" stroke={fx('shape')} strokeWidth="3.5" />
      </Thing>
      <Thing id="bicycle" state="idle">
        <circle cx="924" cy="372" r="26" fill="none" />
        <circle cx="986" cy="372" r="26" fill="none" />
        <path d="M924 372l22-40h32l8 40M946 332l-6-14h-12M978 332l10-18h12M946 332l18 40h-40" />
      </Thing>
    </Backdrop>
  )
}

/** A small picture for each kind of evidence, for the cards and the collection. */
export function KindIcon({ kind, colour = 'currentColor' }: { kind: Kind; colour?: string }) {
  const paths: Record<Kind, string> = {
    movement: 'M3 9h9M2 14h11M3 19h9M20 14m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
    light: 'M14 14m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M14 3v3M14 22v3M3 14h3M22 14h3M6 6l2 2M20 20l2 2M22 6l-2 2M6 22l2-2',
    sound: 'M5 11v6h4l6 5V6l-6 5zM19 10q4 4 0 8M22 7q7 7 0 14',
    warming: 'M8 23q-5-6 0-9t0-9M14 23q-5-6 0-9t0-9M20 23q-5-6 0-9t0-9',
    shape: 'M5 9v10M23 9v10M5 14h18M9 11l-4 3 4 3M19 11l4 3-4 3',
  }
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" fill="none" stroke={colour} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[kind]} />
    </svg>
  )
}

