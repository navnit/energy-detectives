import { useId, useState } from 'react'
import type { Dispatch, ReactNode } from 'react'
import type { Support } from '../lib/storage'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import type { TileInfo } from '../ui/EnergyTile'
import { ArrowIcon, BulbIcon, TickIcon } from '../ui/icons'
import { COPY, TILE, TILE_ORDER } from './copy'
import { storyFeedback } from './explain'
import { LabScene } from './LabScene'
import { STARTS, simulateRun, stopCentre } from './model'
import type { Point } from './model'
import type { RampAction, RampState, Slot, TileId } from './state'

const COLOUR: Record<TileId | 'kinetic', string> = {
  gravitational: 'var(--tile-grav)',
  chemical: 'var(--tile-chemical)',
  elastic: 'var(--tile-elastic)',
  kinetic: 'var(--tile-kinetic)',
  thermal: 'var(--tile-thermal)',
  sound: 'var(--tile-sound)',
  light: 'var(--tile-light)',
}

const info = (id: TileId | 'kinetic'): TileInfo => ({ ...TILE[id], colour: COLOUR[id] })

/** The part of the lab that the small pictures show: the ramp, the track and the flag. */
export const PICTURE_VIEW = '20 82 920 340'

const highRun = simulateRun('high')
const MID_SLOPE = highRun.centreAt(highRun.kinkTime / Math.SQRT2)

function Picture({ label, ball, moving = false }: { label: string; ball: Point; moving?: boolean }) {
  return (
    <div className="picture">
      <LabScene ariaLabel={label} labels={false} plain viewBox={PICTURE_VIEW} width={296} height={109} ball={{ centre: ball }}>
        {moving && (
          <path
            d={`M${ball.x - 44} ${ball.y - 62}l20 15M${ball.x - 60} ${ball.y - 52}l22 17`}
            stroke="#14202E"
            strokeWidth="6"
            strokeLinecap="round"
          />
        )}
      </LabScene>
    </div>
  )
}

interface SpaceProps {
  label: string
  placeholder: string
  tile: TileId | null
  caption: boolean
  armed: boolean
  disabled: boolean
  /** After a Check: this is the tile to change, or the whole story is right. */
  mark: 'wrong' | 'right' | null
  onClick: () => void
}

/** A tick on a space once the story is right. */
function RightMark() {
  return (
    <span className="mark mark--right" data-testid="right-mark">
      <TickIcon />
      <span className="visually-hidden">{COPY.story.rightMark}</span>
    </span>
  )
}

/** An empty space in the story, or the tile that has been put there. */
function Space({ label, placeholder, tile, caption, armed, disabled, mark, onClick }: SpaceProps) {
  const labelId = useId()
  const contentId = useId()
  return (
    <>
      <p id={labelId} className="story__label">
        {label}
      </p>
      <button
        type="button"
        className={`space${tile ? ' space--filled' : ''}${armed ? ' space--armed' : ''}${mark === 'wrong' ? ' space--wrong' : ''}`}
        aria-labelledby={`${labelId} ${contentId}`}
        disabled={disabled}
        onClick={onClick}
      >
        <span id={contentId} className="space__content">
          {tile ? <EnergyTile info={info(tile)} caption={caption} /> : placeholder}
          {mark === 'wrong' && <span className="mark mark--wrong">{COPY.story.tryAnother}</span>}
          {mark === 'right' && <RightMark />}
        </span>
      </button>
    </>
  )
}

interface ExplainProps {
  state: RampState
  dispatch: Dispatch<RampAction>
  support: Support
  /** The badger and its line, placed across the top. */
  guide: ReactNode
}

/** Explain, part 1: put a tile on the first and last moments of the ball's energy story. */
export function ExplainStory({ state, dispatch, support, guide }: ExplainProps) {
  // A space the child tapped, to say "the next tile goes here". Usually there is no need:
  // a tapped tile goes straight into the first empty space.
  const [armed, setArmed] = useState<Slot | null>(null)
  const { story } = state
  const done = story.checked === 'right'
  const caption = support === 'full'
  const showClue = !done && (support === 'full' || state.wrongChecks > 0)
  // After a wrong Check, point at the space whose tile needs changing.
  const wrongSlot = story.checked === 'wrong' ? storyFeedback(story.top, story.end).slot : null
  const markFor = (slot: Slot) => (done ? 'right' : wrongSlot === slot ? 'wrong' : null)

  const tapSpace = (slot: Slot) => {
    if (story[slot]) dispatch({ type: 'clearSlot', slot })
    setArmed(slot)
  }

  // One tap places a tile: in the space the child chose, else the first empty one,
  // else the one a Check has just marked as wrong.
  const firstEmpty: Slot | null = story.top === null ? 'top' : story.end === null ? 'end' : null
  const tapTile = (tile: TileId) => {
    const slot = armed ?? firstEmpty ?? wrongSlot
    if (slot === null) return
    dispatch({ type: 'placeTile', slot, tile })
    setArmed(null)
  }

  return (
    <>
      <div className="explain">
        {guide}
        <div className="story">
          <div className="story__col">
            <Picture label={COPY.story.pictures.top} ball={STARTS.high.centre} />
            <Space
              label={COPY.story.panels.top}
              placeholder={COPY.story.emptyTop}
              tile={story.top}
              caption={caption}
              armed={armed === 'top'}
              disabled={done}
              mark={markFor('top')}
              onClick={() => tapSpace('top')}
            />
          </div>
          <div className="story__arrow" aria-hidden="true">
            <ArrowIcon />
          </div>
          <div className="story__col">
            <Picture label={COPY.story.pictures.down} ball={MID_SLOPE} moving />
            <p className="story__label">{COPY.story.panels.down}</p>
            <div className="space space--given">
              <EnergyTile info={info('kinetic')} caption={caption} testId="given-tile" />
              {done && <RightMark />}
            </div>
          </div>
          <div className="story__arrow" aria-hidden="true">
            <ArrowIcon />
          </div>
          <div className="story__col">
            <Picture label={COPY.story.pictures.end} ball={stopCentre('high')} />
            <Space
              label={COPY.story.panels.end}
              placeholder={COPY.story.emptyEnd}
              tile={story.end}
              caption={caption}
              armed={armed === 'end'}
              disabled={done}
              mark={markFor('end')}
              onClick={() => tapSpace('end')}
            />
          </div>
        </div>
      </div>

      <div className="activity__bottom">
        <div role="group" aria-label={COPY.story.tilesLabel} className="tray">
          {TILE_ORDER.map((id) => (
            <EnergyTile
              key={id}
              info={info(id)}
              caption={caption}
              disabled={done || story.top === id || story.end === id}
              onClick={() => tapTile(id)}
            />
          ))}
        </div>
        <div className="controls controls--check">
          {showClue && (
            <ChunkyButton onClick={() => dispatch({ type: 'clue' })}>
              <BulbIcon />
              {COPY.clue}
            </ChunkyButton>
          )}
          {done ? (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'nextPart' })}>
              {COPY.story.next}
            </ChunkyButton>
          ) : (
            <ChunkyButton size="big" variant="primary" onClick={() => dispatch({ type: 'checkStory' })}>
              {COPY.check}
            </ChunkyButton>
          )}
        </div>
      </div>
    </>
  )
}
