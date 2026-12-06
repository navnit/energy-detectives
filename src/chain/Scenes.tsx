import type { ReactNode } from 'react'
import { Detective } from '../ui/Detective'
import type { PictureId } from './model'

/** Chain Builder's pictures, 440 by 200 units, in ink and blue-greys. */

const INK = '#14202E'
const PALE = '#F7F9FC'
const MID = '#B7C3D4'
const DARK = '#586D90'
const WALL = '#EDF1F6'
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const FLOOR = 180

const Warmth = ({ x, y, gap = 16 }: { x: number; y: number; gap?: number }) => (
  <g {...line} stroke={INK} strokeWidth="3.5">
    {[0, 1, 2].map((i) => (
      <path key={i} d={`M${x + i * gap} ${y}q-5-7 0-14t0-14`} />
    ))}
  </g>
)
const Sound = ({ x, y }: { x: number; y: number }) => (
  <g {...line} stroke={INK} strokeWidth="4">
    <path d={`M${x} ${y - 14}q11 14 0 28M${x + 13} ${y - 25}q20 25 0 50`} />
  </g>
)
const Plug = ({ x, toX }: { x: number; toX: number }) => (
  <g>
    <rect x={x} y={FLOOR - 44} width="26" height="26" rx="5" fill={PALE} stroke={INK} strokeWidth="3.5" />
    <rect x={x + 5} y={FLOOR - 38} width="16" height="14" rx="3" fill={MID} stroke={INK} strokeWidth="3" />
    <path d={`M${x + 13} ${FLOOR - 24}q0 18 20 18H${toX}`} {...line} stroke={INK} strokeWidth="3.5" />
  </g>
)

const PICTURE: Record<PictureId, ReactNode> = {
  lamp: (
    <>
      <Plug x={60} toX={220} />
      <path d={`M220 ${FLOOR}V96M196 ${FLOOR}h48`} {...line} stroke={INK} strokeWidth="6" />
      <path d="M192 44h56l15 52h-86z" fill="#FFFFFF" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <g {...line} stroke={INK} strokeWidth="4">
        <path d="M194 104l-14 22M220 106v26M246 104l14 22" />
      </g>
    </>
  ),
  fall: (
    <>
      <path d="M150 52h110M170 52l10 14M240 52l-10 14" {...line} stroke={INK} strokeWidth="6" />
      <circle cx="205" cy="34" r="16" fill="none" stroke={DARK} strokeWidth="3" strokeDasharray="5 6" />
      <circle cx="205" cy="146" r="20" fill={PALE} stroke={INK} strokeWidth="5" />
      <path d="M187 112v-26M205 108v-34M223 112v-26" {...line} stroke={INK} strokeWidth="4" />
    </>
  ),
  torch: (
    <>
      {/* A torch cut open so its battery shows, shining */}
      <path d="M262 100L420 60V170L262 132Z" fill="#FFFFFF" opacity="0.9" />
      <rect x="80" y="92" width="160" height="48" rx="12" fill={PALE} stroke={INK} strokeWidth="5" />
      <rect x="96" y="102" width="104" height="28" rx="6" fill={MID} stroke={INK} strokeWidth="3.5" />
      <path d="M108 116h10M113 111v10M182 116h10" {...line} stroke={INK} strokeWidth="3" />
      <path d="M200 116h40" {...line} stroke={DARK} strokeWidth="3.5" />
      <path d="M240 98l22-12v60l-22-12z" fill={MID} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      <ellipse cx="264" cy="116" rx="5" ry="30" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
      <path d="M278 116h44M276 100l40-16M276 132l40 16" {...line} stroke={INK} strokeWidth="4" />
    </>
  ),
  drum: (
    <>
      {/* The detective beside the drum, one hand raised with a drumstick, the other at its side */}
      <Detective x={70} ground={FLOOR} scale={0.95} hands={{ right: [112, -76] }} />
      <path d={`M170 120v52q50 18 100 0v-52`} fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <ellipse cx="220" cy="120" rx="50" ry="14" fill={MID} stroke={INK} strokeWidth="5" />
      <path d="M176 128l44 40M264 128l-44 40" {...line} stroke={DARK} strokeWidth="3" />
      {/* The stick runs from the hand down to the drum's skin, where it strikes */}
      <path d="M164 104L214 118" {...line} stroke={INK} strokeWidth="8" />
      <path d="M164 104L214 118" {...line} stroke={PALE} strokeWidth="3.5" />
      <circle cx="215" cy="118" r="5" fill={DARK} stroke={INK} strokeWidth="2.5" />
      <Sound x={282} y={110} />
    </>
  ),
  solarFan: (
    <>
      <circle cx="40" cy="36" r="20" fill={PALE} stroke={INK} strokeWidth="4" />
      <path d="M40 6v-4M76 36h-4M14 12l-3-3M64 12l3-3" {...line} stroke={INK} strokeWidth="3.5" />
      <path d="M62 50l34 22" {...line} stroke={INK} strokeWidth="3" strokeDasharray="6 7" />
      <path d="M90 76l100-22 8 56-100 22z" fill={MID} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      <path d="M123 69l8 56M157 62l8 56" {...line} stroke={DARK} strokeWidth="2.5" />
      <path d={`M146 124V${FLOOR}M124 ${FLOOR}h44`} {...line} stroke={INK} strokeWidth="6" />
      <path d={`M198 100q30 0 30 40v${FLOOR - 140 - 6}h102`} {...line} stroke={INK} strokeWidth="3.5" />
      {/* A small fan, spinning */}
      <path d={`M330 ${FLOOR}V136M310 ${FLOOR}h40`} {...line} stroke={INK} strokeWidth="6" />
      <circle cx="330" cy="100" r="36" fill={PALE} stroke={INK} strokeWidth="4" />
      <g className="fan-spin">
        <circle cx="330" cy="100" r="32" fill="none" />
        <path d="M330 100q-5-24 9-28 7 13-9 28zM330 100q24-5 28 9-13 7-28-9zM330 100q5 24-9 28-7-13 9-28zM330 100q-24 5-28-9 13-7 28 9z" fill={MID} stroke={INK} strokeWidth="3" />
      </g>
      <path d="M376 86q7-5 14 0t14 0M380 104q7-5 14 0t14 0" {...line} stroke={INK} strokeWidth="3.5" />
    </>
  ),
  windLamp: (
    <>
      {/* Wind blowing a turbine round, a wire to a lamp that is lit */}
      <path d="M20 50q14-8 28 0t28 0M14 80q14-8 28 0t28 0" {...line} stroke={INK} strokeWidth="3.5" />
      <path d={`M130 ${FLOOR}L138 70h8l8 ${FLOOR - 70}`} fill={PALE} stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
      <g className="fan-spin">
        <circle cx="142" cy="66" r="56" fill="none" />
        <path d="M142 66L142 10M142 66L94 94M142 66L190 94" {...line} stroke={INK} strokeWidth="9" />
        <path d="M142 66L142 10M142 66L94 94M142 66L190 94" {...line} stroke={PALE} strokeWidth="4" />
      </g>
      <circle cx="142" cy="66" r="8" fill={MID} stroke={INK} strokeWidth="3.5" />
      <path d={`M150 ${FLOOR - 10}q60 0 60-10H318`} {...line} stroke={INK} strokeWidth="3.5" />
      <path d={`M318 ${FLOOR}V96M296 ${FLOOR}h44`} {...line} stroke={INK} strokeWidth="6" />
      <path d="M292 46h52l14 50h-80z" fill="#FFFFFF" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M294 104l-12 20M318 106v24M342 104l12 20" {...line} stroke={INK} strokeWidth="4" />
    </>
  ),
  mixer: (
    <>
      <Plug x={30} toX={160} />
      {/* A stand mixer: base, arm, head, beaters in a bowl */}
      <rect x="150" y={FLOOR - 16} width="150" height="16" rx="5" fill={MID} stroke={INK} strokeWidth="4" />
      <path d={`M170 ${FLOOR - 16}V60h40`} {...line} stroke={INK} strokeWidth="14" />
      <path d="M160 40h120q14 0 14 14v12q0 10-10 10H170q-10 0-10-10z" fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M236 76v34M252 76v34" {...line} stroke={INK} strokeWidth="4" />
      <path d="M226 110q18 26 36 0" fill="none" stroke={INK} strokeWidth="3.5" />
      <path d={`M196 110h96q-4 50-48 50t-48-50z`} fill={PALE} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      {/* Spinning, whirring, warming */}
      <path d="M220 96a26 10 0 1 0 50 0" {...line} stroke={INK} strokeWidth="3" strokeDasharray="5 6" />
      <Sound x={306} y={56} />
      <Warmth x={196} y={36} gap={16} />
    </>
  ),
}

export function ChainPicture({ id, label }: { id: PictureId; label: string }) {
  return (
    <svg viewBox="0 0 440 200" width="440" height="200" role="img" aria-label={label} className="chain-picture" data-picture={id}>
      <rect x="0" y="0" width="440" height="200" rx="16" fill={WALL} />
      <path d={`M0 ${FLOOR}H440`} stroke={MID} strokeWidth="4" />
      {PICTURE[id]}
    </svg>
  )
}
