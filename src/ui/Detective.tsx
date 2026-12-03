import { Badger } from './Badger'

/**
 * The detective standing on the ground: the guide's badger head on a little coat and two legs.
 * `x` is the left edge and `ground` the y of the ground. While `running`, the body bobs and the
 * legs step in turn (a few seconds at most; switched off under Calm).
 */
export function Detective({ x, ground, scale = 1, running = false }: { x: number; ground: number; scale?: number; running?: boolean }) {
  return (
    <g transform={`translate(${x} ${ground}) scale(${scale})`} data-part="detective">
      <g className={running ? 'detective-bob' : undefined}>
        <g className={running ? 'detective-step' : undefined}>
          <rect x="30" y="-30" width="12" height="30" rx="5" fill="#3B4D6C" stroke="#14202E" strokeWidth="3" />
        </g>
        <g className={running ? 'detective-step detective-step--late' : undefined}>
          <rect x="54" y="-30" width="12" height="30" rx="5" fill="#3B4D6C" stroke="#14202E" strokeWidth="3" />
        </g>
        <rect x="20" y="-68" width="56" height="44" rx="14" fill="#B7C3D4" stroke="#14202E" strokeWidth="4" />
        <path d="M48 -66v38" fill="none" stroke="#14202E" strokeWidth="2.5" strokeLinecap="round" />
        <svg x="8" y="-146" width="80" height="86" viewBox="0 0 104 112" aria-hidden="true">
          <Badger label="" size={104} />
        </svg>
      </g>
    </g>
  )
}
