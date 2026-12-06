import type { CSSProperties, ReactNode } from 'react'
import { Detective } from '../ui/Detective'
import { SceneLabel } from '../ui/SceneLabel'
import { CARRIED, SOURCE } from './model'
import type { CaseId, Side } from './model'

/**
 * Where Did It Go?: one picture per case, in ink and blue-greys. Each plays its event once
 * when Go is tapped (under five seconds; Calm shows the end at once). Once the arrow is drawn
 * the right way, it takes the colour of the energy carried.
 */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'
const FLOOR = '#DCE3EC'
const FLOOR_Y = 400
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const COLOUR: Record<string, string> = {
  kinetic: '#23914B',
  thermal: '#CC3B33',
  light: '#C79200',
  sound: '#7447C2',
}

/** Starts a moved part where it was, and lets it travel to where it is drawn. */
const from = (dx: number, dy = 0, delay = 0): CSSProperties =>
  ({ '--from-x': `${dx}px`, '--from-y': `${dy}px`, animationDelay: `${delay}s` }) as CSSProperties

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Where each thing is, before and after its event, as a box for its tappable area. */
export function spotBox(c: CaseId, side: Side, played: boolean): Box {
  switch (c) {
    case 'marbles':
      if (side === 'a') return played ? { x: 467, y: 306, w: 110, h: 94 } : { x: 165, y: 306, w: 110, h: 94 }
      return played ? { x: 805, y: 306, w: 110, h: 94 } : { x: 547, y: 306, w: 110, h: 94 }
    case 'kick':
      if (side === 'a') return { x: 150, y: 150, w: 150, h: 250 }
      return played ? { x: 752, y: 306, w: 104, h: 94 } : { x: 312, y: 306, w: 104, h: 94 }
    case 'spoon':
    case 'spoonBack':
      if (side === 'a') return { x: 186, y: 262, w: 190, h: 138 }
      return played ? { x: 412, y: 96, w: 76, h: 108 } : { x: 412, y: 12, w: 76, h: 108 }
    case 'torch':
      return side === 'a' ? { x: 90, y: 300, w: 220, h: 100 } : { x: 770, y: 80, w: 170, h: 320 }
    case 'bell':
      return side === 'a' ? { x: 110, y: 150, w: 170, h: 250 } : { x: 740, y: 240, w: 130, h: 160 }
    case 'sun':
      return side === 'a' ? { x: 100, y: 30, w: 200, h: 200 } : { x: 520, y: 360, w: 300, h: 50 }
  }
}

const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })

interface SceneProps {
  c: CaseId
  played: boolean
  /** Changes on every Go, so the event plays again. */
  plays: number
  solved: boolean
  from: Side | null
  wrongArrow: { from: Side; to: Side } | null
  label: string
  words: { from: string; wrongWay: string; water: string; spoon: string }
}

export function FollowScene({ c, played, plays, solved, from: start, wrongArrow, label, words }: SceneProps) {
  const a = spotBox(c, 'a', played)
  const b = spotBox(c, 'b', played)
  const src = SOURCE[c]
  return (
    <svg viewBox="0 0 1024 508" width="1024" height="508" role="img" aria-label={label} className="lab">
      <rect x="0" y="0" width="1024" height={FLOOR_Y} fill={WALL} />
      <rect x="0" y={FLOOR_Y} width="1024" height={508 - FLOOR_Y} fill={c === 'sun' ? '#D5DED7' : FLOOR} />
      <path d={`M0 ${FLOOR_Y}H1024`} stroke={c === 'sun' ? MID : INK} strokeWidth={c === 'sun' ? 4 : 5} />
      <g key={`${c}-${played ? plays : 0}`}>{DRAW[c](played, words)}</g>
      {start !== null && <Picked box={start === 'a' ? a : b} words={words} />}
      {wrongArrow && <Arrow from={centre(wrongArrow.from === 'a' ? a : b)} to={centre(wrongArrow.to === 'a' ? a : b)} wrong label={words.wrongWay} />}
      {solved && (
        <Arrow
          from={centre(src === 'a' ? a : b)}
          to={centre(src === 'a' ? b : a)}
          colour={COLOUR[CARRIED[c]]}
          blocks
        />
      )}
    </svg>
  )
}

/** The first thing tapped: a dashed ring, and "from here". */
function Picked({ box, words }: { box: Box; words: { from: string } }) {
  return (
    <g data-part="picked">
      <rect x={box.x - 8} y={box.y - 8} width={box.w + 16} height={box.h + 16} rx="16" fill="none" stroke={INK} strokeWidth="4" strokeDasharray="10 7" />
      <SceneLabel x={box.x + box.w / 2} y={Math.max(22, box.y - 16)} text={words.from} />
    </g>
  )
}

/** An arrow between two points, shortened so it does not cover either thing. */
function Arrow({ from: p, to: q, colour = INK, wrong = false, blocks = false, label }: { from: { x: number; y: number }; to: { x: number; y: number }; colour?: string; wrong?: boolean; blocks?: boolean; label?: string }) {
  const dx = q.x - p.x
  const dy = q.y - p.y
  const len = Math.hypot(dx, dy)
  const ux = dx / len
  const uy = dy / len
  const cut = Math.min(70, len / 4)
  const s = { x: p.x + ux * cut, y: p.y + uy * cut }
  const e = { x: q.x - ux * cut, y: q.y - uy * cut }
  const head = `M${e.x - ux * 22 - uy * 14} ${e.y - uy * 22 + ux * 14}L${e.x} ${e.y}L${e.x - ux * 22 + uy * 14} ${e.y - uy * 22 - ux * 14}`
  return (
    <g data-part={wrong ? 'wrong-arrow' : 'arrow'} data-colour={colour}>
      <path d={`M${s.x} ${s.y}L${e.x} ${e.y}`} {...line} stroke="#FFFFFF" strokeWidth="14" />
      <path d={`M${s.x} ${s.y}L${e.x} ${e.y}`} {...line} stroke={colour} strokeWidth="7" strokeDasharray={wrong ? '14 10' : undefined} />
      <path d={head} {...line} stroke={colour} strokeWidth="7" />
      {wrong && label && <SceneLabel x={(s.x + e.x) / 2} y={(s.y + e.y) / 2 - 18} text={label} />}
      {blocks && (
        // Three blocks travel along the arrow once: the energy moving from one thing to the other.
        <g className="follow-travel" style={from(s.x - e.x, s.y - e.y)} data-part="travelling">
          {[-34, 0, 34].map((off) => (
            <rect key={off} x={e.x - ux * 60 - 15 + off * ux} y={e.y - uy * 60 - 10 + off * uy} width="30" height="20" rx="10" fill={colour} stroke={INK} strokeWidth="2.5" />
          ))}
        </g>
      )}
    </g>
  )
}

/** Turns a ball as it rolls: the same time as its slide, a turn of `degrees` back to rest. */
const spin = (degrees: number, seconds: number, delay = 0): CSSProperties =>
  ({ '--spin': `${degrees}deg`, animationDuration: `${seconds}s`, animationDelay: `${delay}s` }) as CSSProperties

/** A glass marble: a ball with a swirl inside. */
function Marble({ cx }: { cx: number }) {
  return (
    <g>
      <circle cx={cx} cy={FLOOR_Y - 40} r="40" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d={`M${cx - 22} ${FLOOR_Y - 52}q22-22 44 0t-10 28`} {...line} stroke={DARK} strokeWidth="5" />
      <circle cx={cx - 14} cy={FLOOR_Y - 58} r="5" fill="#FFFFFF" />
    </g>
  )
}

function Football({ cx }: { cx: number }) {
  const cy = FLOOR_Y - 42
  return (
    <g>
      <circle cx={cx} cy={cy} r="42" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d={`M${cx} ${cy - 16}l15 11-6 18h-18l-6-18z`} fill={INK} />
      <path d={`M${cx} ${cy - 16}v-24M${cx + 15} ${cy - 5}l22-7M${cx + 9} ${cy + 13}l13 18M${cx - 9} ${cy + 13}l-13 18M${cx - 15} ${cy - 5}l-22-7`} {...line} stroke={INK} strokeWidth="3.5" />
    </g>
  )
}

/** A thermometer standing beside something: its column shows how warm it is (0 to 1). */
function Thermometer({ x, before, after, played }: { x: number; before: number; after: number; played: boolean }) {
  const top = 150
  const height = 200
  const level = played ? after : before
  return (
    <g data-part="thermometer" data-level={level}>
      <rect x={x - 12} y={top} width="24" height={height} rx="12" fill={PALE} stroke={INK} strokeWidth="4" />
      <circle cx={x} cy={top + height + 10} r="18" fill={DARK} stroke={INK} strokeWidth="4" />
      <rect
        className={played ? 'follow-column' : undefined}
        style={{ '--from-scale': before / after } as CSSProperties}
        x={x - 5}
        y={top + height - height * level}
        width="10"
        height={height * level + 8}
        rx="5"
        fill={DARK}
      />
      {[0.25, 0.5, 0.75].map((t) => (
        <path key={t} d={`M${x + 12} ${top + height - height * t}h8`} stroke={INK} strokeWidth="3" />
      ))}
    </g>
  )
}

/**
 * A glass of water with a spoon standing in it. Drawn back to front so the spoon is inside: the
 * glass's back, then the spoon, then the water over the part of the spoon under it, then the
 * glass's front edge. The spoon leans on the rim, with its handle out over the top.
 */
function SpoonInWater({ warmWater, played, names }: { warmWater: boolean; played: boolean; names: { water: string; spoon: string } }) {
  const water = { before: warmWater ? 0.8 : 0.2, after: warmWater ? 0.68 : 0.34 }
  const spoon = { before: warmWater ? 0.2 : 0.85, after: warmWater ? 0.6 : 0.5 }
  const glass = 'M180 210H400L384 400H196Z'
  const waterTop = 250
  return (
    <>
      {/* The glass, from behind */}
      <path d={glass} fill={PALE} />
      {/* The spoon: held above, then lowered in until it leans on the rim */}
      <g className={played ? 'follow-slide' : undefined} style={played ? from(0, -100) : undefined} transform={played ? undefined : 'translate(0 -100)'} data-part="spoon">
        <path d="M258 340L414 120" {...line} stroke={INK} strokeWidth="14" />
        <path d="M258 340L414 120" {...line} stroke={MID} strokeWidth="7" />
        <ellipse cx="250" cy="352" rx="17" ry="26" transform="rotate(-35 250 352)" fill={MID} stroke={INK} strokeWidth="4" />
      </g>
      {/* The water, over the spoon where the spoon is under it */}
      <path d={`M${183 + (waterTop - 210) * 0.084} ${waterTop}H${397 - (waterTop - 210) * 0.084}L384 400H196Z`} fill={MID} opacity="0.62" />
      <path d={`M${184} ${waterTop}H${396}`} {...line} stroke={DARK} strokeWidth="3" />
      {/* The glass's outline, in front of everything */}
      <path d={glass} fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M176 210H404" {...line} stroke={INK} strokeWidth="6" />
      {warmWater && (
        <g {...line} stroke={INK} strokeWidth="4">
          <path d="M226 196q-6-8 0-16t0-16M266 196q-6-8 0-16t0-16M306 196q-6-8 0-16t0-16" />
        </g>
      )}
      {!warmWater && (
        <g fill="#FFFFFF" stroke={DARK} strokeWidth="3">
          <rect x="212" y="258" width="26" height="26" rx="4" transform="rotate(-12 225 271)" />
          <rect x="330" y="262" width="26" height="26" rx="4" transform="rotate(10 343 275)" />
        </g>
      )}
      <Thermometer x={110} before={water.before} after={water.after} played={played} />
      <Thermometer x={560} before={spoon.before} after={spoon.after} played={played} />
      {/* The guide says to watch the thermometers, so each one says what it measures. */}
      <SceneLabel x={110} y={138} text={names.water} />
      <SceneLabel x={560} y={138} text={names.spoon} />
    </>
  )
}

const DRAW: Record<CaseId, (played: boolean, names: { water: string; spoon: string }) => ReactNode> = {
  marbles: (played) =>
    played ? (
      <>
        <g className="follow-slide" style={from(-302)}>
          <g className="follow-spin" style={spin(-432, 0.8)}>
            <Marble cx={522} />
          </g>
        </g>
        <g className="follow-slide follow-slide--late" style={from(-258, 0, 0.8)}>
          <g className="follow-spin" style={spin(-370, 1.2, 0.8)}>
            <Marble cx={860} />
          </g>
        </g>
      </>
    ) : (
      <>
        <path d="M160 340h-50M160 360h-62M160 380h-50" {...line} stroke={INK} strokeWidth="5" />
        <Marble cx={220} />
        <Marble cx={602} />
      </>
    ),
  kick: (played) => (
    <>
      {/* A leg and shoe, swinging forward to kick */}
      <g className={played ? 'follow-kick' : undefined} style={{ transformOrigin: '220px 160px' }}>
        <path d="M220 160L240 360" {...line} stroke={INK} strokeWidth="46" />
        <path d="M220 160L240 360" {...line} stroke="#3B4D6C" strokeWidth="38" />
        <path d="M212 352h50q24 0 24 22v10H212z" fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <path d="M212 384h74" {...line} stroke={INK} strokeWidth="5" />
      </g>
      {played ? (
        <g className="follow-slide follow-slide--late" style={from(-440, 0, 0.35)}>
          <g className="follow-spin" style={spin(-600, 1.2, 0.35)}>
            <Football cx={804} />
          </g>
        </g>
      ) : (
        <Football cx={364} />
      )}
    </>
  ),
  spoon: (played, names) => <SpoonInWater warmWater played={played} names={names} />,
  spoonBack: (played, names) => <SpoonInWater warmWater={false} played={played} names={names} />,
  torch: (played) => (
    <>
      {/* A brick wall on the right */}
      <rect x="780" y="90" width="150" height="310" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M780 140h150M780 190h150M780 240h150M780 290h150M780 340h150M830 90v50M880 140v50M830 190v50M880 240v50M830 290v50M880 340v60" {...line} stroke={MID} strokeWidth="3" />
      {played && (
        <g className="follow-fade">
          <path d="M296 330L780 240V400L296 352Z" fill="#FFFFFF" opacity="0.8" />
          <ellipse cx="790" cy="320" rx="16" ry="74" fill="#FFFFFF" stroke={INK} strokeWidth="3" strokeDasharray="6 6" />
        </g>
      )}
      {/* A torch lying on a little stand, pointing at the wall */}
      <path d="M120 400v-30M260 400v-30" {...line} stroke={INK} strokeWidth="6" />
      <rect x="110" y="322" width="150" height="40" rx="12" fill={PALE} stroke={INK} strokeWidth="5" />
      <rect x="160" y="312" width="30" height="10" rx="3" fill={MID} stroke={INK} strokeWidth="3" />
      <path d="M260 326l34-14v60l-34-14z" fill={MID} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <ellipse cx="296" cy="342" rx="5" ry="30" fill={played ? '#FFFFFF' : PALE} stroke={INK} strokeWidth="4" />
    </>
  ),
  bell: (played) => (
    <>
      {/* A bell hanging from a stand */}
      <path d="M140 400V170H220" {...line} stroke={INK} strokeWidth="7" />
      <g className={played ? 'follow-ring' : undefined} style={{ transformOrigin: '220px 172px' }}>
        <path d="M220 176q-38 0-40 52l-10 34h100l-10-34q-2-52-40-52z" fill={MID} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <circle cx="220" cy="272" r="9" fill={INK} />
      </g>
      {played && (
        // Sound travelling across the room to the detective
        <g className="follow-slide" style={from(-420)}>
          <g {...line} stroke={INK} strokeWidth="5">
            <path d="M690 192q22 30 0 60M716 176q34 46 0 92" />
          </g>
        </g>
      )}
      {/* The detective, listening */}
      <Detective x={758} ground={FLOOR_Y} scale={1.1} />
    </>
  ),
  sun: (played) => (
    <>
      {/* The sun, high in the sky */}
      <circle cx="200" cy="130" r="56" fill={PALE} stroke={INK} strokeWidth="5" />
      <g {...line} stroke={INK} strokeWidth="5">
        <path d="M200 50v-20M200 230v-20M120 130h-20M300 130h-20M143 73l-14-14M271 201l-14-14M143 187l-14 14M271 59l-14 14" />
      </g>
      {played && (
        <g className="follow-fade">
          <path d="M260 180L560 370M290 160L660 360M250 200L520 380" {...line} stroke={INK} strokeWidth="3" strokeDasharray="8 10" />
          <g {...line} stroke={INK} strokeWidth="4">
            <path d="M640 350q-6-8 0-16t0-16M690 346q-6-8 0-16t0-16" />
          </g>
        </g>
      )}
      {/* The puddle: shrinking as it dries */}
      <g className={played ? 'follow-dry' : undefined} style={{ transformOrigin: '670px 392px' }} transform={played ? 'scale(0.45 0.6)' : undefined}>
        <path d="M540 392q10-22 70-20q30-12 80 0q70 0 90 18q-10 18-110 18t-130-16z" fill={MID} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      </g>
    </>
  ),
}
