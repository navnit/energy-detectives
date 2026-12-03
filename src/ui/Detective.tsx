import { Badger } from './Badger'

const INK = '#14202E'
const COAT = '#B7C3D4'
const TROUSERS = '#3B4D6C'
const PAW = '#3B4D6C'

/** A point in the detective's own drawing: x across from its left edge, y up from the ground (negative). */
export type BodyPoint = readonly [number, number]

/** Where the shoulders are, at the top corners of the coat. */
const SHOULDER = { left: [26, -60], right: [70, -60] } as const
/** Hands hanging at the sides, just below the coat. */
const DOWN = { left: [14, -30], right: [82, -30] } as const

/** An arm: a sleeve from the shoulder to the hand, and a mitten hand with a thumb. */
function Arm({ from, to, thumb }: { from: BodyPoint; to: BodyPoint; thumb: 'left' | 'right' }) {
  const d = `M${from[0]} ${from[1]}L${to[0]} ${to[1]}`
  const side = thumb === 'left' ? -1 : 1
  return (
    <g data-part="arm">
      <path d={d} stroke={INK} strokeWidth="15" strokeLinecap="round" />
      <path d={d} stroke={COAT} strokeWidth="9" strokeLinecap="round" />
      <circle cx={to[0] + side * 5} cy={to[1] - 3} r="3.6" fill={PAW} stroke={INK} strokeWidth="2.5" />
      <circle cx={to[0]} cy={to[1]} r="7" fill={PAW} stroke={INK} strokeWidth="3" data-part="hand" />
    </g>
  )
}

/** A leg: a trouser leg, and a rounded shoe centred under it (seen from the front). */
function Leg({ x }: { x: number }) {
  return (
    <g data-part="leg">
      <rect x={x} y="-30" width="13" height="24" rx="5" fill={TROUSERS} stroke={INK} strokeWidth="3" />
      <ellipse cx={x + 6.5} cy="-5" rx="10" ry="5.5" fill={INK} data-part="shoe" />
      <ellipse cx={x + 4} cy="-7" rx="3.5" ry="1.6" fill="#586D90" />
    </g>
  )
}

/**
 * The detective standing on the ground: the guide's badger head on a little coat, two arms with
 * mitten hands, and two legs with shoes. `x` is the left edge and `ground` the y of the ground.
 * Hands hang at the sides unless `hands` puts one or both somewhere (pushing a car, holding
 * drumsticks), in the detective's own units. While `running`, the body bobs and the legs step in
 * turn (a few seconds at most; switched off under Calm).
 */
export function Detective({
  x,
  ground,
  scale = 1,
  running = false,
  hands = {},
}: {
  x: number
  ground: number
  scale?: number
  running?: boolean
  hands?: { left?: BodyPoint; right?: BodyPoint }
}) {
  const left = hands.left ?? DOWN.left
  const right = hands.right ?? DOWN.right
  // Arms hanging down go behind the coat, so the shoulders are hidden; arms reaching out go in front.
  const leftBehind = !hands.left
  const rightBehind = !hands.right
  return (
    <g transform={`translate(${x} ${ground}) scale(${scale})`} data-part="detective">
      <g className={running ? 'detective-bob' : undefined}>
        <g className={running ? 'detective-step' : undefined}>
          <Leg x={30} />
        </g>
        <g className={running ? 'detective-step detective-step--late' : undefined}>
          <Leg x={53} />
        </g>
        {leftBehind && <Arm from={SHOULDER.left} to={left} thumb="right" />}
        {rightBehind && <Arm from={SHOULDER.right} to={right} thumb="left" />}
        <rect x="20" y="-68" width="56" height="44" rx="14" fill={COAT} stroke={INK} strokeWidth="4" />
        <path d="M48 -66v38" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        <svg x="8" y="-146" width="80" height="86" viewBox="0 0 104 112" aria-hidden="true">
          <Badger label="" size={104} />
        </svg>
        {!leftBehind && <Arm from={SHOULDER.left} to={left} thumb="right" />}
        {!rightBehind && <Arm from={SHOULDER.right} to={right} thumb="left" />}
      </g>
    </g>
  )
}
