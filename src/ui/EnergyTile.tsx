import type { CSSProperties } from 'react'

export interface TileInfo {
  name: string
  caption: string
  /** Stored energy is a rectangle. Energy in action is a pill. */
  kind: 'stored' | 'action'
  /** The energy's colour, as a CSS colour or variable. */
  colour: string
}

interface EnergyTileProps {
  info: TileInfo
  /** Show the short explanation under the name. */
  caption: boolean
  /** Picked up, waiting to be put in a space. */
  selected?: boolean
  disabled?: boolean
  /** With `onClick` the tile is a button; without, it is a picture of a tile. */
  onClick?: () => void
  testId?: string
}

export function EnergyTile({ info, caption, selected = false, disabled = false, onClick, testId }: EnergyTileProps) {
  const shape = info.kind === 'stored' ? 'rect' : 'pill'
  const style = { '--tile': info.colour } as CSSProperties
  const body = (
    <>
      <span className="tile__name">{info.name}</span>
      {caption && <span className="tile__caption">{info.caption}</span>}
    </>
  )
  if (!onClick) {
    return (
      <span className="tile" data-shape={shape} data-testid={testId} style={style}>
        {body}
      </span>
    )
  }
  return (
    <button
      type="button"
      className="tile"
      data-shape={shape}
      data-testid={testId}
      style={style}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      {body}
    </button>
  )
}
