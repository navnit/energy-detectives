/** Small line icons. All are decorative: the text beside them carries the meaning. */

const base = {
  viewBox: '0 0 24 24',
  'aria-hidden': true,
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

export const LensIcon = ({ size = 18 }: { size?: number }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.8">
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="M15 15l5.5 5.5" />
  </svg>
)

export const BackIcon = () => (
  <svg {...base} width="24" height="24" strokeWidth="3">
    <path d="M15 5l-7 7 7 7" />
  </svg>
)

export const NotebookIcon = () => (
  <svg {...base} width="22" height="22" strokeWidth="2.2">
    <rect x="5" y="3.5" width="14" height="17" rx="2" />
    <path d="M9 3.5v17M12 8h4M12 12h4" />
  </svg>
)

export const SpeakerIcon = () => (
  <svg {...base} width="22" height="22" strokeWidth="2.4">
    <path d="M4 10v4h4l5 4V6L8 10H4z" />
    <path d="M16 9a4 4 0 0 1 0 6" />
  </svg>
)

export const TickIcon = () => (
  <svg {...base} width="22" height="22" strokeWidth="3.4">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)

export const PlayIcon = () => (
  <svg {...base} width="22" height="22" fill="currentColor" strokeWidth="2">
    <path d="M8 5l11 7-11 7V5z" />
  </svg>
)

export const AgainIcon = () => (
  <svg {...base} width="20" height="20" strokeWidth="2.4">
    <path d="M4 12a8 8 0 1 0 2.6-5.9" />
    <path d="M4 4v4h4" />
  </svg>
)

export const LockIcon = ({ size = 19 }: { size?: number }) => (
  <svg {...base} width={size} height={size} strokeWidth="2.4">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)

export const BulbIcon = () => (
  <svg {...base} width="20" height="20" strokeWidth="2.2">
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
  </svg>
)

export const ArrowIcon = () => (
  <svg {...base} width="34" height="34" strokeWidth="2.6">
    <path d="M4 12h15M13 6l6 6-6 6" />
  </svg>
)

export const CloseIcon = () => (
  <svg {...base} width="22" height="22" strokeWidth="2.8">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

export const StopIcon = () => (
  <svg {...base} width="20" height="20" fill="currentColor" strokeWidth="2">
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
)

export const NextIcon = () => (
  <svg {...base} width="24" height="24" strokeWidth="3">
    <path d="M5 12h13M12 6l6 6-6 6" />
  </svg>
)
