import { useId } from 'react'
import { COPY, START_LABEL, testItToSee } from './copy'
import { Ball } from './LabScene'
import { KINK, START_ORDER, STARTS, stopCentre } from './model'
import type { Point, StartId } from './model'
import type { Moment } from './state'

/**
 * What the lens adds to the dimmed lab: the only colour on screen.
 * Teal is energy stored and waiting, green is moving, red is warming.
 * Stored energy gets square-cornered labels; energy in action gets pills.
 * The labels describe; they never name the energy form.
 */

const TEAL = '#36C9C6'
const GREEN = '#4BD97F'
const RED = '#FF6A5B'
const WHITE = '#FFFFFF'
const SOFT = '#E3EAF4'
const PALE = '#C3D3EA'

/** The slope of the plank, in degrees, for drawing streaks behind a ball rolling down it. */
const SLOPE_DEG = (Math.atan2(290, 380) * 180) / Math.PI

const STYLE = {
  stored: { fill: '#103A42', stroke: TEAL, round: false },
  moving: { fill: '#123B28', stroke: GREEN, round: true },
  warming: { fill: '#4A1E22', stroke: RED, round: true },
  plain: { fill: '#1B2C4A', stroke: PALE, round: false },
}

const labelWidth = ([title, sub]: readonly [string, string]) => Math.max(sub.length * 7.9, title.length * 10.6) + 40

interface LabelProps {
  x: number
  y: number
  lines: readonly [string, string]
  kind: keyof typeof STYLE
  /** Dashed outline: the energy was here, and is not any more. */
  past?: boolean
}

function Label({ x, y, lines, kind, past = false }: LabelProps) {
  const { fill, stroke, round } = STYLE[kind]
  const w = labelWidth(lines)
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height="66"
        rx={round ? 33 : kind === 'plain' ? 12 : 8}
        fill={fill}
        stroke={stroke}
        strokeWidth="3"
        strokeDasharray={past ? '9 6' : undefined}
      />
      <text x={x + w / 2} y={y + 28} fontSize="19" fontWeight="700" fill={WHITE} textAnchor="middle">
        {lines[0]}
      </text>
      <text x={x + w / 2} y={y + 51} fontSize="16.5" fill={SOFT} textAnchor="middle">
        {lines[1]}
      </text>
    </g>
  )
}

function Chip() {
  return (
    <g>
      <rect x="20" y="18" width="336" height="44" rx="22" fill={WHITE} />
      <g fill="none" stroke="#14202E" strokeWidth="2.8" strokeLinecap="round">
        <circle cx="45" cy="38.5" r="7" />
        <path d="M50.5 44l6 6" />
      </g>
      <text x="68" y="46" fontSize="17" fontWeight="700" fill="#14202E">
        {COPY.lens.chip}
      </text>
    </g>
  )
}

/** The height of one block of stored energy: the start spots are this far apart. */
const BLOCK_HEIGHT = STARTS.medium.centre.y - STARTS.high.centre.y

/** The point on the ramp `drop` units lower than `from`. All the start spots lie on one straight slope. */
function alongRamp(from: Point, drop: number): Point {
  const run = (KINK.x - STARTS.high.centre.x) / (KINK.y - STARTS.high.centre.y)
  return { x: from.x + drop * run, y: from.y + drop }
}

const BLOCK = { w: 36, h: 24, gap: 8 }
const BLOCK_COLOUR = { stored: TEAL, moving: GREEN, warming: RED }

interface BlockRowProps {
  testId: string
  at: Point
  kind: keyof typeof BLOCK_COLOUR
  /** Blocks of this kind now. Low has a single block, so this can be a half. */
  full: number
  /** Blocks that were this kind and have turned into something else: dashed outlines. */
  gone?: number
}

/**
 * A row of energy blocks beside a lens label: the same blocks the child counted at the top.
 * Stored blocks are rectangles; moving and warming ones are pills. A dashed outline marks a
 * block that has turned into another kind, so the count never drops and nothing goes missing.
 */
function BlockRow({ testId, at, kind, full, gone = 0 }: BlockRowProps) {
  const { w, h, gap } = BLOCK
  const colour = BLOCK_COLOUR[kind]
  const rx = kind === 'stored' ? 5 : h / 2
  const pieces: { size: number; solid: boolean }[] = []
  const add = (amount: number, solid: boolean) => {
    for (let i = 0; i < Math.floor(amount); i++) pieces.push({ size: 1, solid })
    if (amount % 1) pieces.push({ size: amount % 1, solid })
  }
  add(full, true)
  add(gone, false)
  let x = at.x
  return (
    <g data-testid={testId}>
      {pieces.map(({ size, solid }, i) => {
        const half = size < 1
        // A half of a pill is drawn a little wider, so it still reads as a pill and not a dot.
        const width = half ? w / 2 + (kind === 'stored' ? 0 : 6) : w
        const left = x
        x += width + (half && i + 1 < pieces.length && !pieces[i + 1].solid ? 2 : gap)
        const halfMark = half ? { 'data-half': '' } : {}
        return solid ? (
          <rect
            key={i}
            data-block={kind}
            {...halfMark}
            x={left}
            y={at.y}
            width={width}
            height={h}
            rx={Math.min(rx, width / 2)}
            fill={colour}
          />
        ) : (
          <rect
            key={i}
            data-block="gone"
            {...halfMark}
            x={left + 1.5}
            y={at.y + 1.5}
            width={width - 3}
            height={h - 3}
            rx={Math.min(rx, width / 2) - 1}
            fill="none"
            stroke={colour}
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
        )
      })}
    </g>
  )
}

/** The dashed ring left at the start once the ball has rolled away. */
function StartOutline({ at }: { at: Point }) {
  return (
    <g>
      <circle cx={at.x} cy={at.y} r="28" fill="none" stroke={TEAL} strokeWidth="3" strokeDasharray="5 7" />
      <circle
        cx={at.x}
        cy={at.y}
        r="18"
        fill={TEAL}
        fillOpacity="0.14"
        stroke={TEAL}
        strokeWidth="2"
        strokeDasharray="4 5"
      />
    </g>
  )
}

function Streaks({ at, angle = 0, blur }: { at: Point; angle?: number; blur: string }) {
  const d = 'M-78 -10h42M-90 0h52M-78 10h42'
  return (
    <g transform={`translate(${at.x} ${at.y}) rotate(${angle})`} fill="none" stroke={GREEN} strokeLinecap="round">
      <path d={d} strokeWidth="9" strokeOpacity="0.5" filter={blur} />
      <path d={d} strokeWidth="5" />
    </g>
  )
}

const DOTS: [dx: number, dy: number][] = [
  [-26, -26],
  [12, -30],
  [-32, 8],
  [4, 4],
  [34, 0],
  [-8, 34],
]

/** A zoomed-in circle of particles. Warm ones jiggle fast; cool ones still jiggle, slowly. */
function Particles({ cx, warm }: { cx: number; warm: boolean }) {
  const cy = 155
  const caption = warm ? COPY.lens.warmTrack : COPY.lens.coolTrack
  return (
    <g data-testid={warm ? 'particles-warm' : 'particles-cool'}>
      <text x={cx} y="66" fontSize="17" fontWeight="700" fill={WHITE} textAnchor="middle">
        {caption[0]}
      </text>
      <text x={cx} y="87" fontSize="16.5" fill={SOFT} textAnchor="middle">
        {caption[1]}
      </text>
      <circle cx={cx} cy={cy} r="58" fill="#0A1120" stroke={warm ? RED : '#8FA6C8'} strokeWidth="4" />
      <path
        d={`M${cx - 44} ${cy - 22}A50 50 0 0 1 ${cx - 14} ${cy - 47}`}
        fill="none"
        stroke={WHITE}
        strokeOpacity="0.28"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {DOTS.map(([dx, dy], i) => {
        const x = cx + dx
        const y = cy + dy
        const marks = warm ? `M${x + 11} ${y - 8}q5 8 0 16M${x - 11} ${y - 8}q-5 8 0 16` : `M${x + 11} ${y - 4}q3 4 0 8`
        return (
          <g key={i}>
            <path d={marks} fill="none" stroke={RED} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.75" />
            <circle
              className={warm ? 'jig-fast' : 'jig-slow'}
              style={{ animationDelay: `${-(warm ? 0.05 : 0.3) * i}s` }}
              cx={x}
              cy={y}
              r="7"
              fill={RED}
            />
          </g>
        )
      })}
    </g>
  )
}

/** The warmed stretch of track from the foot of the ramp to `toX`. */
function WarmStrip({ toX, faint, ids }: { toX: number; faint: boolean; ids: { warm: string; blur: string } }) {
  const from = KINK.x
  return (
    <g>
      <defs>
        <linearGradient id={ids.warm} x1={from} y1="0" x2={toX} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={RED} stopOpacity={faint ? 0.3 : 0.05} />
          <stop offset="1" stopColor={RED} stopOpacity={faint ? 0.6 : 1} />
        </linearGradient>
      </defs>
      <rect
        className="warm-pulse"
        x={from}
        y="393"
        width={toX - from}
        height="20"
        rx="10"
        fill={`url(#${ids.warm})`}
        filter={`url(#${ids.blur})`}
      />
      <rect x={from} y="400" width={toX - from} height="8" rx="2" fill={`url(#${ids.warm})`} />
    </g>
  )
}

/** Two zoomed-in circles, one over the warm track and one over the cool track, and where they point. */
function ParticleViews() {
  return (
    <g>
      <text x="760" y="36" fontSize="17" fontWeight="700" fill={WHITE} textAnchor="middle">
        {COPY.lens.zoom}
      </text>
      <path d="M500 397L611 206" fill="none" stroke={RED} strokeWidth="2.5" strokeDasharray="4 7" strokeLinecap="round" />
      <path d="M980 397L902 209" fill="none" stroke="#8FA6C8" strokeWidth="2.5" strokeDasharray="4 7" strokeLinecap="round" />
      <circle cx="980" cy="404" r="7" fill="none" stroke="#8FA6C8" strokeWidth="2.5" />
      <circle cx="500" cy="404" r="7" fill="none" stroke={WHITE} strokeOpacity="0.8" strokeWidth="2.5" />
      <Particles cx={640} warm />
      <Particles cx={880} warm={false} />
    </g>
  )
}

interface LensOverlayProps {
  moment: Moment
  /** Starts whose roll has finished. Only these have their stored energy shown. */
  tested: StartId[]
  /** The try that the later stops replay. */
  lastRun: StartId | null
  /** Changes when the child asks to watch the particles jiggle again. */
  jiggleRun?: number
}

export function LensOverlay({ moment, tested, lastRun, jiggleRun = 0 }: LensOverlayProps) {
  const uid = useId()
  const ids = { warm: `${uid}-warm`, blur: `${uid}-blur` }
  const blur = `url(#${ids.blur})`
  const defs = (
    <defs>
      <filter id={ids.blur} x="-50%" y="-200%" width="200%" height="500%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
    </defs>
  )

  if (moment === 'top' || lastRun === null || tested.length === 0) {
    return (
      <g>
        {defs}
        <Chip />
        {START_ORDER.map((start) => {
          const { centre: c, blocks } = STARTS[start]
          if (!tested.includes(start)) {
            return (
              <g key={start}>
                <circle cx={c.x} cy={c.y} r="24" fill="none" stroke={PALE} strokeWidth="2.5" strokeDasharray="6 6" />
                <text x={c.x + 38} y={c.y + 6} fontSize="18" fill={PALE}>
                  {testItToSee(start)}
                </text>
              </g>
            )
          }
          const r = 22 + 9 * blocks
          const labelX = c.x + r + 14
          return (
            <g key={start}>
              <circle cx={c.x} cy={c.y} r={r + 4} fill={TEAL} fillOpacity="0.3" filter={blur} />
              <circle
                data-testid={`glow-${start}`}
                className="warm-pulse"
                cx={c.x}
                cy={c.y}
                r={r}
                fill={TEAL}
                fillOpacity="0.22"
                stroke={TEAL}
                strokeWidth="3"
              />
              <Ball centre={c} dimmed />
              <text
                x={labelX}
                y={c.y - 8}
                fontFamily="'Baloo 2', system-ui, sans-serif"
                fontSize="24"
                fontWeight="700"
                fill={WHITE}
              >
                {START_LABEL[start]}
              </text>
              <g data-testid={`blocks-${start}`}>
                {Array.from({ length: blocks }, (_, i) => (
                  <rect key={i} x={labelX + i * 34} y={c.y + 2} width="28" height="20" rx="4" fill={TEAL} />
                ))}
              </g>
            </g>
          )
        })}
        {tested.length > 0 && (
          <g>
            <rect x="590" y="160" width="330" height="74" rx="8" fill="#103A42" stroke={TEAL} strokeWidth="3" />
            <text x="608" y="190" fontSize="19" fontWeight="700" fill={WHITE}>
              {COPY.lens.storedTile}
            </text>
            <text x="608" y="215" fontSize="16.5" fill={SOFT}>
              {COPY.lens.storedTileSub}
            </text>
          </g>
        )}
      </g>
    )
  }

  const from = STARTS[lastRun].centre
  const { labels } = COPY.lens
  // Each stop shows the ball where one block of energy has turned into the next kind. Low has
  // only one block, so there it is half and half.
  const { blocks } = STARTS[lastRun]
  const turned = blocks === 1 ? 0.5 : 1

  if (moment === 'down') {
    // The ball has dropped by one block's worth of height, so one block of stored energy is moving.
    const ball = alongRamp(from, turned * BLOCK_HEIGHT)
    const roll = Math.hypot(ball.x - from.x, ball.y - from.y) / 18
    const storedW = labelWidth(labels.storedLess)
    const movingW = labelWidth(labels.movingFaster)
    return (
      <g>
        {defs}
        <Chip />
        <StartOutline at={from} />
        <path d={`M${ball.x + 16} ${ball.y - 22}L560 153`} stroke={TEAL} strokeWidth="2.5" strokeLinecap="round" />
        <path d={`M${ball.x + 24} ${ball.y - 4}L560 247`} stroke={GREEN} strokeWidth="2.5" strokeLinecap="round" />
        <Streaks at={ball} angle={SLOPE_DEG} blur={blur} />
        <circle cx={ball.x} cy={ball.y} r="30" fill={TEAL} fillOpacity="0.3" filter={blur} />
        <circle cx={ball.x} cy={ball.y} r="26" fill={TEAL} fillOpacity="0.22" stroke={TEAL} strokeWidth="3" />
        <Ball centre={ball} roll={roll} dimmed />
        <Label x={560} y={120} lines={labels.storedLess} kind="stored" />
        <Label x={560} y={214} lines={labels.movingFaster} kind="moving" />
        <BlockRow
          testId="down-stored"
          kind="stored"
          at={{ x: 560 + storedW + 14, y: 141 }}
          full={blocks - turned}
          gone={turned}
        />
        <BlockRow testId="down-moving" kind="moving" at={{ x: 560 + movingW + 14, y: 235 }} full={turned} />
      </g>
    )
  }

  // On the track, one block of moving has turned into warming: each block of energy carries the
  // ball the same distance along the rough track.
  const end = stopCentre(lastRun)
  const onTrack = { x: KINK.x + ((end.x - KINK.x) * turned) / blocks, y: KINK.y }

  if (moment === 'particles') {
    // The particles get this stop to themselves: nothing else is labelled, so the eye goes to them.
    return (
      <g>
        {defs}
        <Chip />
        <WarmStrip toX={onTrack.x - 6} faint={false} ids={ids} />
        <ellipse cx={onTrack.x} cy="401" rx="17" ry="6" fill={RED} fillOpacity="0.9" filter={blur} />
        <Ball centre={onTrack} dimmed />
        {/* A new key starts the jiggle again. */}
        <g key={jiggleRun}>
          <ParticleViews />
        </g>
      </g>
    )
  }

  const stopped = moment === 'stopped'
  const ball = stopped ? stopCentre(lastRun) : onTrack
  const above = stopped ? labels.stopped : labels.movingAlong
  const aboveW = labelWidth(above)
  const aboveX = Math.min(ball.x - aboveW / 2, 848 - aboveW)
  const below = stopped ? labels.warmer : labels.warming
  const leaderX = Math.max(500, (KINK.x + ball.x) / 2)
  const pastX = lastRun === 'low' ? 300 : from.x + 47
  const pastY = lastRun === 'low' ? 190 : from.y - 35

  return (
    <g>
      {defs}
      <Chip />
      <StartOutline at={from} />
      {!stopped && (
        <>
          {lastRun === 'low' && <path d={`M${from.x} 268V256`} stroke={TEAL} strokeWidth="2.5" strokeLinecap="round" />}
          <Label x={pastX} y={pastY} lines={labels.storedWas} kind="stored" past />
        </>
      )}
      <WarmStrip toX={ball.x - (stopped ? 0 : 6)} faint={stopped} ids={ids} />
      <path d={`M${leaderX} 413V435`} stroke={RED} strokeWidth="2.5" strokeLinecap="round" />
      <Label x={476} y={435} lines={below} kind="warming" />
      <BlockRow
        testId={stopped ? 'stopped-warming' : 'track-warming'}
        kind="warming"
        at={{ x: 476 + labelWidth(below) + 14, y: 456 }}
        full={stopped ? blocks : turned}
      />
      {!stopped && <Streaks at={ball} blur={blur} />}
      <ellipse cx={ball.x} cy="401" rx="17" ry="6" fill={RED} fillOpacity={stopped ? 0.6 : 0.9} filter={blur} />
      <Ball centre={ball} dimmed />
      <path
        d={`M${ball.x} ${ball.y - 21}L${Math.min(ball.x, aboveX + aboveW - 26)} 349`}
        stroke={stopped ? PALE : GREEN}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <Label x={aboveX} y={283} lines={above} kind={stopped ? 'plain' : 'moving'} />
      <BlockRow
        testId={stopped ? 'stopped-moving' : 'track-moving'}
        kind="moving"
        // Once stopped, the label sits near the flag, so the outlines go on its other side.
        at={{ x: stopped ? aboveX - 14 - blocks * (BLOCK.w + BLOCK.gap) + BLOCK.gap : aboveX + aboveW + 14, y: 304 }}
        full={stopped ? 0 : blocks - turned}
        gone={stopped ? blocks : turned}
      />
    </g>
  )
}
