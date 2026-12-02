import { useId } from 'react'
import type { ReactNode } from 'react'
import { COPY, START_LABEL, stoppedHere } from './copy'
import { BALL_R, FLAG_X, START_ORDER, STARTS, stopCentre } from './model'
import type { Point, StartId } from './model'

/**
 * The science lab: a plank leaning on a stack of books, a sandpaper track and a flag.
 * Lights on, it is drawn in blue-greys only. Dimmed, it goes dark so that the
 * energy colours drawn on top by the lens are the only colour on screen.
 */

const BOOKS: [x: number, y: number, w: number, light: string, dim: string][] = [
  [40, 370, 108, '#4A5E80', '#22355A'],
  [48, 340, 96, '#2F405C', '#1B2C4B'],
  [38, 310, 106, '#6C80A2', '#2A4068'],
  [50, 280, 92, '#3B4D6C', '#1F3154'],
  [42, 250, 104, '#586D90', '#263A60'],
  [52, 220, 90, '#2F405C', '#1B2C4B'],
  [44, 190, 100, '#6C80A2', '#2A4068'],
  [36, 160, 98, '#4A5E80', '#22355A'],
  [30, 130, 66, '#8496B4', '#2F4772'],
]

/** Rows for the "stopped here" labels, staggered so neighbours never overlap. */
const MARKER_ROW: Record<StartId, number> = { low: 448, medium: 474, high: 448 }

const INK = '#14202E'

/** A close-enough width for a 16.5px label, so it can sit on a pale pill. */
const labelWidth = (text: string) => text.length * 8.4 + 22

export interface BallProps {
  centre: Point
  /** How far the ball has turned, in radians. */
  roll?: number
  dimmed?: boolean
}

export function Ball({ centre, roll = 0, dimmed = false }: BallProps) {
  const grad = useId()
  return (
    <g data-testid="ball">
      <defs>
        <radialGradient id={grad} cx="0.3" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset={dimmed ? 0.55 : 0.6} stopColor={dimmed ? '#C9D3E2' : '#D5DDE9'} />
          <stop offset="1" stopColor={dimmed ? '#8493AD' : '#9AA8BF'} />
        </radialGradient>
      </defs>
      <circle
        cx={centre.x}
        cy={centre.y}
        r={BALL_R}
        fill={`url(#${grad})`}
        stroke={dimmed ? 'none' : INK}
        strokeWidth="2.5"
      />
      <g transform={`translate(${centre.x} ${centre.y}) rotate(${(roll * 180) / Math.PI})`}>
        <path d="M-14 6q13-13 29-3" fill="none" stroke="#7888A3" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </g>
  )
}

interface LabSceneProps {
  ariaLabel: string
  dimmed?: boolean
  /** Show the three start spots with their names. */
  spots?: boolean
  /** The start the child has picked: its spot is ringed and holds the ball. */
  chosen?: StartId | null
  ball?: BallProps | null
  /** Starts whose earlier stopping place is marked on the track. */
  markers?: StartId[]
  /** Show the "Rough track" and "Flag" labels. */
  labels?: boolean
  /** A small picture: leave out the shelf and the lamp, and ring the ball so it can be found. */
  plain?: boolean
  viewBox?: string
  width?: number
  height?: number
  /** Drawn on top of the lab: the lens, or labels for a test. */
  children?: ReactNode
}

export function LabScene({
  ariaLabel,
  dimmed = false,
  spots = false,
  chosen = null,
  ball = null,
  markers = [],
  labels = true,
  plain = false,
  viewBox = '0 0 1024 508',
  width = 1024,
  height = 508,
  children,
}: LabSceneProps) {
  const uid = useId()
  const id = (name: string) => `${uid}-${name}`
  const url = (name: string) => `url(#${id(name)})`

  return (
    <svg
      viewBox={viewBox}
      width={width}
      height={height}
      role="img"
      aria-label={ariaLabel}
      className="lab"
      fontFamily="'Atkinson Hyperlegible', system-ui, sans-serif"
    >
      <defs>
        <linearGradient id={id('wallshade')} x1="0" y1="0" x2="0" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#EDF1F6" />
          <stop offset="1" stopColor="#DCE3EC" />
        </linearGradient>
        <radialGradient id={id('night')} cx="560" cy="300" r="720" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1B2C4A" />
          <stop offset="1" stopColor="#0B1322" />
        </radialGradient>
        <linearGradient id={id('cone')} x1="0" y1="94" x2="0" y2="400" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.08" />
        </linearGradient>
        <pattern id={id('wall')} width="72" height="72" patternUnits="userSpaceOnUse">
          <path
            d="M72 0H0V72"
            fill="none"
            stroke={dimmed ? '#FFFFFF' : '#CBD4E0'}
            strokeOpacity={dimmed ? 0.035 : 1}
            strokeWidth="2"
          />
        </pattern>
        <pattern id={id('grit')} width="14" height="8" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="2.5" r="1.1" fill={dimmed ? '#7C92B8' : '#D5DDE9'} />
          <circle cx="10" cy="5.5" r="1.1" fill={dimmed ? '#7C92B8' : '#D5DDE9'} />
        </pattern>
      </defs>

      {/* Wall. The wall and bench run well past both edges, for the wider view in demo mode and for small pictures. */}
      {dimmed ? (
        <rect x="-400" y="0" width="1824" height="508" fill={url('night')} />
      ) : (
        <rect x="-400" y="0" width="1824" height="400" fill={url('wallshade')} />
      )}
      <rect x="-400" y="0" width="1824" height="400" fill={url('wall')} />

      {/* Lamp. A small picture leaves it out: cut off at the top, it looked like a smudge. */}
      {!dimmed && !plain && <path d="M474 94L372 400H628L526 94Z" fill={url('cone')} />}
      {!plain && (
        <g data-part="lamp">
          <path d="M500 0V58" stroke={dimmed ? '#2B4066' : INK} strokeWidth="2.5" />
          <path
            d="M470 94L484 58H516L530 94Z"
            fill={dimmed ? '#1D2D4A' : INK}
            stroke={dimmed ? '#2F4670' : INK}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse
            cx="500"
            cy="95"
            rx="15"
            ry="5"
            fill={dimmed ? '#27395B' : '#FFFFFF'}
            stroke={dimmed ? 'none' : INK}
            strokeWidth="2"
          />
        </g>
      )}

      {/* Shelf of lab equipment: only with the lights on. It hangs low enough to leave room for "Your tries". */}
      {!dimmed && !plain && (
        <g transform="translate(0 44)" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
          <rect x="610" y="170" width="350" height="12" rx="3" fill="#8C9BB3" />
          <path d="M640 182v16M930 182v16" fill="none" />
          <path d="M648 118h28v40q0 12-14 12t-14-12z" fill="#FFFFFF" />
          <path d="M649 142h26v16q0 11-13 11t-13-11z" fill="#B7C3D4" stroke="none" />
          <path d="M720 106h16v22l20 36q3 6-4 6h-48q-7 0-4-6l20-36z" fill="#FFFFFF" />
          <path d="M710 150h36l10 14q3 6-4 6h-48q-7 0-4-6z" fill="#B7C3D4" stroke="none" />
          <path d="M716 106h24" fill="none" />
          <circle cx="822" cy="132" r="26" fill="#C9D3E2" />
          <path d="M800 120q22 10 44 0M798 142q24-10 48 0" fill="none" strokeWidth="2" />
          <path d="M822 158v12M806 170h32" fill="none" />
          <rect x="878" y="150" width="64" height="20" rx="3" fill="#586D90" />
          <rect x="884" y="132" width="52" height="18" rx="3" fill="#3B4D6C" />
        </g>
      )}

      {/* Bench */}
      <rect x="-400" y="400" width="1824" height="22" fill={dimmed ? '#24385A' : '#B4C0D1'} />
      <rect x="-400" y="422" width="1824" height="86" fill={dimmed ? '#14223C' : '#93A3BA'} />
      <rect
        x="40"
        y="438"
        width="300"
        height="52"
        rx="8"
        fill="none"
        stroke={dimmed ? '#243A5E' : '#6F8099'}
        strokeWidth="2.5"
      />
      <path d="M168 464h44" stroke={dimmed ? '#2F4873' : '#5B6C86'} strokeWidth="5" strokeLinecap="round" />
      <rect
        x="770"
        y="438"
        width="214"
        height="52"
        rx="8"
        fill="none"
        stroke={dimmed ? '#243A5E' : '#6F8099'}
        strokeWidth="2.5"
      />
      <path d="M855 464h44" stroke={dimmed ? '#2F4873' : '#5B6C86'} strokeWidth="5" strokeLinecap="round" />

      {/* Sandpaper: the rough track, set into the bench so the ball rolls at bench height */}
      <rect
        x="470"
        y="400"
        width="540"
        height="9"
        rx="2"
        fill={dimmed ? '#2E4369' : '#55688A'}
        stroke={dimmed ? 'none' : INK}
        strokeWidth="2"
      />
      <rect x="471" y="401" width="538" height="7" rx="2" fill={url('grit')} />
      <path d="M-100 400H470M1010 400H1124" stroke={dimmed ? '#48659A' : INK} strokeWidth={dimmed ? 2 : 2.5} />

      {/* Stack of books */}
      {BOOKS.map(([x, y, w, light, dim]) => (
        <g key={y}>
          <rect
            x={x}
            y={y}
            width={w}
            height="30"
            rx="3"
            fill={dimmed ? dim : light}
            stroke={dimmed ? '#3A5380' : INK}
            strokeWidth={dimmed ? 1.5 : 2}
          />
          <path
            d={`M${x + 12} ${y + 7}v16`}
            stroke={dimmed ? '#4A6596' : '#FFFFFF'}
            strokeOpacity={dimmed ? 1 : 0.55}
            strokeWidth={dimmed ? 2 : 2.5}
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* Plank */}
      <path
        d="M90 110L470 400H450L82.7 119.5Z"
        fill={dimmed ? '#3A5078' : '#F7F9FC'}
        stroke={dimmed ? '#8FA6C8' : INK}
        strokeWidth={dimmed ? 1.5 : 2.5}
        strokeLinejoin="round"
      />
      {dimmed && <path d="M90 110L470 400" stroke="#C3D3EA" strokeWidth="2.5" strokeLinecap="round" />}

      {/* Flag in a blob of clay */}
      <ellipse
        cx={FLAG_X}
        cy="400"
        rx="16"
        ry="7"
        fill={dimmed ? '#3A5078' : '#586D90'}
        stroke={dimmed ? 'none' : INK}
        strokeWidth="2"
      />
      <path d={`M${FLAG_X} 396V310`} stroke={dimmed ? '#C3D3EA' : INK} strokeWidth="3.5" strokeLinecap="round" />
      <path
        d={`M${FLAG_X} 310L${FLAG_X + 46} 325L${FLAG_X} 340Z`}
        fill={dimmed ? '#E8EDF4' : '#FFFFFF'}
        stroke={dimmed ? '#E8EDF4' : INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {labels && !dimmed && (
        <>
          <text x={FLAG_X} y="294" fontSize="21" fontWeight="700" fill={INK} textAnchor="middle">
            {COPY.scene.flag}
          </text>
          <text x="1006" y="384" fontSize="19" fontWeight="700" fill={INK} textAnchor="end">
            {COPY.scene.roughTrack}
          </text>
        </>
      )}

      {/* Where earlier tries stopped */}
      {markers.map((start) => {
        const stop = stopCentre(start)
        const row = MARKER_ROW[start]
        return (
          <g key={start}>
            <circle
              cx={stop.x}
              cy={stop.y}
              r={BALL_R}
              fill="#FFFFFF"
              fillOpacity="0.45"
              stroke={INK}
              strokeWidth="2.5"
              strokeDasharray="5 5"
            />
            <path d={`M${stop.x} 412V${row - 19}`} stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <rect
              x={stop.x - labelWidth(stoppedHere(start)) / 2}
              y={row - 19}
              width={labelWidth(stoppedHere(start))}
              height="26"
              rx="13"
              fill="#FFFFFF"
              fillOpacity="0.88"
            />
            <text x={stop.x} y={row} fontSize="16.5" fill={INK} textAnchor="middle">
              {stoppedHere(start)}
            </text>
          </g>
        )
      })}

      {/* Start spots */}
      {spots &&
        START_ORDER.map((start) => {
          const c = STARTS[start].centre
          const picked = start === chosen
          return (
            <g key={start}>
              {picked ? (
                <circle cx={c.x} cy={c.y} r="30" fill="#FFFFFF" fillOpacity="0.6" stroke={INK} strokeWidth="4" />
              ) : (
                <circle
                  cx={c.x}
                  cy={c.y}
                  r="26"
                  fill="#FFFFFF"
                  fillOpacity="0.5"
                  stroke={INK}
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                />
              )}
              <text
                x={c.x + 42}
                y={c.y - 3}
                fontFamily="'Baloo 2', system-ui, sans-serif"
                fontSize="25"
                fontWeight="700"
                fill={INK}
              >
                {START_LABEL[start]}
              </text>
            </g>
          )
        })}
      {spots && chosen && !ball && <Ball centre={STARTS[chosen].centre} />}

      {ball && plain && (
        <circle cx={ball.centre.x} cy={ball.centre.y} r="33" fill="#FFFFFF" fillOpacity="0.7" stroke={INK} strokeWidth="5" />
      )}
      {ball && <Ball {...ball} dimmed={ball.dimmed ?? dimmed} />}

      {children}
    </svg>
  )
}
