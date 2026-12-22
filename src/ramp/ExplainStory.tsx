import { useEffect, useId, useRef, useState } from 'react'
import type { Dispatch, RefObject } from 'react'
import type { Support } from '../lib/storage'
import { useFocusStaysIn } from '../ui/activity'
import { ChunkyButton } from '../ui/ChunkyButton'
import { EnergyTile } from '../ui/EnergyTile'
import type { TileInfo } from '../ui/EnergyTile'
import { ArrowIcon, BulbIcon, TickIcon } from '../ui/icons'
import { tileInfo } from '../ui/tiles'
import { COPY, TILE_ORDER } from './copy'
import { storyFeedback } from './explain'
import { LabScene } from './LabScene'
import { STARTS, simulateRun, stopCentre } from './model'
import type { Point } from './model'
import { END_MAX } from './state'
import type { RampAction, RampState, Slot, TileId } from './state'

const info = (id: TileId | 'kinetic'): TileInfo => tileInfo(id)

/** The part of the lab that the pictures in part 2 show: the ramp, the track and the flag. */
export const PICTURE_VIEW = '0 94 1024 316'

/**
 * The story's pictures are close-ups of each moment, so the ball is easy to find:
 * the ramp for the first two, the track and the flag for the last.
 */
const RAMP_VIEW = '0 94 600 310'
const FLAG_VIEW = '424 94 600 310'

const highRun = simulateRun('high')
const MID_SLOPE = highRun.centreAt(highRun.kinkTime / Math.SQRT2)

interface PictureProps {
  label: string
  ball: Point
  view: string
  area: string
  moving?: boolean
}

function Picture({ label, ball, view, area, moving = false }: PictureProps) {
  return (
    <div className="picture" style={{ gridArea: area }}>
      <LabScene ariaLabel={label} labels={false} plain viewBox={view} width={600} height={310} ball={{ centre: ball }}>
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
  labelId: string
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

/** The first space in the story, or the tile that has been put there. */
function Space({ labelId, placeholder, tile, caption, armed, disabled, mark, onClick }: SpaceProps) {
  const contentId = useId()
  return (
    <button
      type="button"
      style={{ gridArea: 's1' }}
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
  )
}

interface EndSpaceProps {
  labelId: string
  tiles: TileId[]
  caption: boolean
  armed: boolean
  done: boolean
  /** The one tile a Check marked as wrong, if it is in this space. */
  wrongTile: TileId | null
  addRef: RefObject<HTMLButtonElement | null>
  onAdd: () => void
  onTakeOut: (tile: TileId) => void
}

/**
 * The last space. It can hold more than one tile, because the ball's moving energy went
 * into warming and into sound. Each tile in it can be tapped to take it out again.
 */
function EndSpace({ labelId, tiles, caption, armed, done, wrongTile, addRef, onAdd, onTakeOut }: EndSpaceProps) {
  const full = tiles.length >= END_MAX
  const empty = tiles.length === 0
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      style={{ gridArea: 's3' }}
      className={`end-space${empty ? '' : ' end-space--some'}`}
    >
      {tiles.map((tile) => (
        <button
          key={tile}
          type="button"
          className={`placed${wrongTile === tile ? ' placed--wrong' : ''}`}
          disabled={done}
          onClick={() => onTakeOut(tile)}
        >
          <EnergyTile info={info(tile)} caption={caption} />
          {!done && <span className="visually-hidden">({COPY.story.takeOut})</span>}
          {wrongTile === tile && <span className="mark mark--wrong">{COPY.story.notThis}</span>}
        </button>
      ))}
      {!done && !full && (
        <button
          ref={addRef}
          type="button"
          className={`space${empty ? '' : ' space--more'}${armed ? ' space--armed' : ''}`}
          onClick={onAdd}
        >
          {empty ? (
            <span className="space__content space__content--two">
              <span>{COPY.story.emptyEnd}</span>
              <span className="space__more">{COPY.story.emptyEndMore}</span>
            </span>
          ) : (
            <span className="space__content">{COPY.story.addAnother}</span>
          )}
        </button>
      )}
      {!done && full && <p className="end-space__full">{COPY.story.endFull}</p>}
      {done && <RightMark />}
    </div>
  )
}

interface ExplainProps {
  state: RampState
  dispatch: Dispatch<RampAction>
  support: Support
}

/** Explain, part 1: put tiles on the first and last moments of the ball's energy story. */
export function ExplainStory({ state, dispatch, support }: ExplainProps) {
  // A space the child tapped, to say "the next tile goes here". Usually there is no need:
  // a tapped tile goes straight into the first space while it is empty, then into the last.
  const [armed, setArmed] = useState<Slot | null>(null)
  const { story } = state
  const done = story.checked === 'right'
  const caption = support === 'full'
  const showClue = !done && (support === 'full' || state.wrongChecks > 0)
  // After a wrong Check, point at the tile that needs changing.
  const marked = story.checked === 'wrong' ? storyFeedback(story.top, story.end) : null
  const markFor = (slot: Slot) => (done ? 'right' : marked?.slot === slot ? 'wrong' : null)
  const topLabel = useId()
  const endLabel = useId()

  // Taking a tile out of the last space removes the button that had focus: hand focus to the
  // place a new tile would go, so a keyboard user is not sent back to the top of the page.
  const addRef = useRef<HTMLButtonElement>(null)
  const [tookOut, setTookOut] = useState(0)
  useEffect(() => {
    if (tookOut > 0) addRef.current?.focus()
  }, [tookOut])

  const tapTop = () => {
    if (story.top) dispatch({ type: 'clearSlot', slot: 'top' })
    setArmed('top')
  }

  // Where a tapped tile goes: the space the child chose, else the space a Check has just
  // marked, else the first space while it is empty, else the last.
  const target: Slot = armed ?? marked?.slot ?? (story.top === null ? 'top' : 'end')
  const nowhere = target === 'end' && story.end.length >= END_MAX && marked?.slot !== 'end'
  // A placed tile's button is disabled; keep a keyboard user in the tray rather than on the page.
  const bottom = useRef<HTMLDivElement>(null)
  useFocusStaysIn(bottom, `${story.top}|${story.end.join()}|${story.checked}`)

  const tapTile = (tile: TileId) => {
    dispatch({ type: 'placeTile', slot: target, tile })
    setArmed(null)
  }

  return (
    <>
      <div className="explain explain--story">
        {/* The question stays on screen while the guide's line changes to feedback. */}
        <p className="name__question story__question">{COPY.story.guide}</p>
        <div className="story">
          <p id={topLabel} className="story__label" style={{ gridArea: 'l1' }}>
            {COPY.story.panels.top}
          </p>
          <p className="story__label" style={{ gridArea: 'l2' }}>
            {COPY.story.panels.down}
          </p>
          <p id={endLabel} className="story__label" style={{ gridArea: 'l3' }}>
            {COPY.story.panels.end}
          </p>

          <Picture label={COPY.story.pictures.top} ball={STARTS.high.centre} view={RAMP_VIEW} area="p1" />
          <Picture label={COPY.story.pictures.down} ball={MID_SLOPE} view={RAMP_VIEW} area="p2" moving />
          <Picture label={COPY.story.pictures.end} ball={stopCentre('high')} view={FLAG_VIEW} area="p3" />

          <Space
            labelId={topLabel}
            placeholder={COPY.story.emptyTop}
            tile={story.top}
            caption={caption}
            armed={armed === 'top'}
            disabled={done}
            mark={markFor('top')}
            onClick={tapTop}
          />
          <div className="story__arrow" aria-hidden="true" style={{ gridArea: 'a1' }}>
            <ArrowIcon />
          </div>
          <div className="space space--given" style={{ gridArea: 's2' }}>
            <EnergyTile info={info('kinetic')} caption={caption} testId="given-tile" />
            {done && <RightMark />}
          </div>
          <div className="story__arrow" aria-hidden="true" style={{ gridArea: 'a2' }}>
            <ArrowIcon />
          </div>
          <EndSpace
            labelId={endLabel}
            tiles={story.end}
            caption={caption}
            armed={armed === 'end'}
            done={done}
            wrongTile={marked?.slot === 'end' ? marked.tile : null}
            addRef={addRef}
            onAdd={() => setArmed('end')}
            onTakeOut={(tile) => {
              dispatch({ type: 'takeOut', tile })
              setTookOut((n) => n + 1)
            }}
          />
        </div>
      </div>

      <div ref={bottom} className="activity__bottom activity__bottom--tray">
        <div role="group" aria-label={COPY.story.tilesLabel} className="tray">
          {TILE_ORDER.map((id) => (
            <EnergyTile
              key={id}
              info={info(id)}
              caption={caption}
              disabled={done || story.top === id || story.end.includes(id) || nowhere}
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
