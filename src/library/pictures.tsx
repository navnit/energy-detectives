import type { ReactNode } from 'react'
import type { ActivityId } from './copy'

/** A small line drawing for each activity card. Decorative: the card's title says what it is. */
const DRAWINGS: Record<ActivityId, ReactNode> = {
  evidence: (
    <>
      <path d="M24 64h152" />
      <circle cx="52" cy="50" r="12" fill="#FFFFFF" />
      <path d="M74 44h12M78 52h10M74 60h12" />
      <path d="M118 30q14 0 14 16v12h-28V46q0-16 14-16zM110 58h16M118 62v4" fill="#FFFFFF" />
      <path d="M142 34q6 8 0 16M150 28q10 14 0 28" />
      <path d="M118 22v-8" />
    </>
  ),
  kitchen: (
    <>
      <path d="M24 64h152" />
      <path d="M52 30h44v22q0 6-6 6H58q-6 0-6-6z" fill="#FFFFFF" />
      <path d="M96 36h22" strokeWidth="4" />
      <path d="M62 22q5-6 0-12M74 20q5-6 0-12M86 22q5-6 0-12" />
      <circle cx="146" cy="42" r="16" fill="#FFFFFF" />
      <path d="M146 42V32M146 42l7 5M136 22l-4-5M156 22l4-5" />
    </>
  ),
  town: (
    <>
      {/* A small town: two houses and a lamp post */}
      <path d="M30 70V44l20-16 20 16v26z" fill="#FFFFFF" />
      <path d="M78 70V36l24-20 24 20v34z" fill="#FFFFFF" />
      <path d="M156 70V30M146 30h20" strokeWidth="4" />
      <circle cx="156" cy="26" r="6" fill="#FFFFFF" />
    </>
  ),
  festival: (
    <>
      {/* A festival: a string of bulbs between two poles, a speaker, and the moon */}
      <path d="M28 70V22M120 70V22" strokeWidth="4" />
      <path d="M28 24Q74 52 120 24" />
      {[46, 64, 82, 100].map((x) => (
        <circle key={x} cx={x} cy={x === 46 || x === 100 ? 40 : 46} r="5" fill="#FFFFFF" />
      ))}
      <rect x="136" y="36" width="28" height="34" rx="3" fill="#FFFFFF" />
      <circle cx="150" cy="58" r="7" />
      <circle cx="166" cy="20" r="8" fill="#FFFFFF" />
    </>
  ),
  tokens: (
    <>
      {/* Ten tokens: two rows of five small pills */}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={`a${i}`} x={44 + i * 26} y="28" width="20" height="12" rx="6" fill="#FFFFFF" />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={`b${i}`} x={44 + i * 26} y="48" width="20" height="12" rx="6" fill="#FFFFFF" />
      ))}
    </>
  ),
  car: (
    <>
      {/* A toy car with a question mark over it: where did its energy go? */}
      <path d="M40 62v-14q0-4 4-4h12l10-12h28l10 12h4q4 0 4 4v14z" fill="#FFFFFF" />
      <circle cx="58" cy="64" r="7" fill="#FFFFFF" />
      <circle cx="98" cy="64" r="7" fill="#FFFFFF" />
      <path d="M138 26q0-10 10-10t10 10q0 6-10 10v6M148 50v1" strokeWidth="4" />
    </>
  ),
  chain: (
    <>
      {/* Three tiles in a row joined by arrows: an energy chain */}
      <rect x="22" y="30" width="38" height="24" rx="4" fill="#FFFFFF" />
      <path d="M64 42h14m-5-5l5 5-5 5" strokeWidth="3" />
      <rect x="82" y="30" width="38" height="24" rx="12" fill="#FFFFFF" />
      <path d="M124 42h14m-5-5l5 5-5 5" strokeWidth="3" />
      <rect x="142" y="30" width="38" height="24" rx="12" fill="#FFFFFF" />
    </>
  ),
  shift: (
    <>
      <path d="M24 66h152" />
      {/* A lamp with rays, and a plug wire going in: electricity in, light out */}
      <path d="M34 50h30" strokeWidth="4" />
      <rect x="20" y="42" width="16" height="16" rx="3" fill="#FFFFFF" />
      <path d="M86 66V46M76 66h20M74 46h24l-6-18H80z" fill="#FFFFFF" />
      <path d="M64 50h8" strokeWidth="4" />
      <path d="M112 24l14-8M116 38h16M112 52l14 8" />
      <path d="M150 38h20m-6-6l6 6-6 6" strokeWidth="3" />
    </>
  ),
  follow: (
    <>
      <path d="M24 66h152" />
      {/* Two marbles, and an arrow from one to the other */}
      <circle cx="56" cy="52" r="13" fill="#FFFFFF" />
      <circle cx="148" cy="52" r="13" fill="#FFFFFF" />
      <path d="M76 36h46m-8-8l8 8-8 8" strokeWidth="4" />
    </>
  ),
  scan: (
    <>
      <path d="M24 64h152" />
      {/* A lamp, and a magnifying lens held over it */}
      <path d="M50 64V34M38 64h24M38 34h24l-6-14H44z" fill="#FFFFFF" />
      <circle cx="122" cy="34" r="18" fill="#FFFFFF" />
      <path d="M135 47l20 17" strokeWidth="6" />
      <path d="M114 30q4-6 10-6" />
    </>
  ),
  ramp: (
    <>
      <path d="M40 62V18l56 44z" fill="#FFFFFF" />
      <path d="M96 62h76" />
      <circle cx="52" cy="16" r="8" fill="#FFFFFF" />
      <path d="M152 62V38l16 7-16 7" />
    </>
  ),
  launcher: (
    <>
      <path d="M24 62h152" />
      <path d="M30 50h10l5-10 8 20 8-20 8 20 5-10h8" />
      <rect x="96" y="36" width="42" height="18" rx="5" fill="#FFFFFF" />
      <circle cx="106" cy="56" r="6" fill="#FFFFFF" />
      <circle cx="128" cy="56" r="6" fill="#FFFFFF" />
      <path d="M162 62V38l14 6-14 6" />
    </>
  ),
  windup: (
    <>
      <path d="M30 70h140" />
      {/* A little robot with a key in its back, walking right */}
      <rect x="84" y="36" width="34" height="26" rx="4" fill="#FFFFFF" />
      <rect x="90" y="16" width="22" height="18" rx="4" fill="#FFFFFF" />
      <circle cx="97" cy="25" r="2" fill="currentColor" />
      <circle cx="105" cy="25" r="2" fill="currentColor" />
      <path d="M92 62v8M110 62v8M84 48h-8M70 40v16" />
      <path d="M128 42q6 6 0 12M136 38q10 10 0 20" />
    </>
  ),
  torch: (
    <>
      <rect x="28" y="30" width="46" height="22" rx="4" fill="#FFFFFF" />
      <path d="M74 36h6v10h-6" />
      <path d="M98 32h34l14-8v34l-14-8H98z" fill="#FFFFFF" />
      <path d="M154 30l14-6M156 41h16M154 52l14 6" />
    </>
  ),
  fuel: (
    <>
      <circle cx="76" cy="44" r="19" fill="#FFFFFF" />
      <path d="M76 25q2-10 10-12" />
      <path d="M112 58q30-2 36-34 6 36-36 34z" fill="#FFFFFF" />
    </>
  ),
  sort: (
    <>
      <rect x="34" y="20" width="56" height="44" rx="8" fill="#FFFFFF" />
      <rect x="46" y="33" width="13" height="18" rx="2" />
      <rect x="65" y="33" width="13" height="18" rx="2" />
      <rect x="108" y="20" width="58" height="44" rx="22" fill="#FFFFFF" />
      <rect x="130" y="33" width="14" height="18" rx="4" />
    </>
  ),
}

export function ActivityPicture({ id }: { id: ActivityId }) {
  return (
    <svg
      viewBox="0 0 200 80"
      width="200"
      height="80"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {DRAWINGS[id]}
    </svg>
  )
}
