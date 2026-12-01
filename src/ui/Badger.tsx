import { useId } from 'react'

/** The guide: a badger detective. Black and white, so it never borrows an energy colour. */
export function Badger({ label, size = 104 }: { label: string; size?: number }) {
  const clip = useId()
  return (
    <svg
      viewBox="0 0 104 112"
      width={size}
      height={(size * 112) / 104}
      role="img"
      aria-label={label}
      className="badger"
    >
      <circle cx="26" cy="30" r="13" fill="#14202E" />
      <circle cx="26" cy="30" r="6" fill="#6B7B93" />
      <circle cx="74" cy="30" r="13" fill="#14202E" />
      <circle cx="74" cy="30" r="6" fill="#6B7B93" />
      <clipPath id={clip}>
        <ellipse cx="50" cy="62" rx="40" ry="36" />
      </clipPath>
      <ellipse cx="50" cy="62" rx="40" ry="36" fill="#FFFFFF" />
      <g clipPath={`url(#${clip})`} fill="#14202E">
        <path d="M30 20C20 40 17 66 27 100L39 93C32 70 33 44 41 22Z" />
        <path d="M70 20C80 40 83 66 73 100L61 93C68 70 67 44 59 22Z" />
      </g>
      <ellipse cx="50" cy="62" rx="40" ry="36" fill="none" stroke="#14202E" strokeWidth="3.5" />
      <circle cx="33" cy="58" r="6.5" fill="#FFFFFF" />
      <circle cx="34" cy="59" r="3.2" fill="#14202E" />
      <circle cx="67" cy="58" r="6.5" fill="#FFFFFF" />
      <circle cx="66" cy="59" r="3.2" fill="#14202E" />
      <path d="M43 74Q50 70 57 74Q55 82 50 83Q45 82 43 74Z" fill="#14202E" />
      <path d="M50 83V88M43 90Q50 95 57 90" fill="none" stroke="#14202E" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M84 92L98 108" stroke="#14202E" strokeWidth="6" strokeLinecap="round" />
      <circle cx="76" cy="82" r="13" fill="#DCE6F2" stroke="#14202E" strokeWidth="4" />
      <path d="M69 78A9 9 0 0 1 77 73" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
