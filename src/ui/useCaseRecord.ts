import { useCallback, useRef, useState } from 'react'
import { DEFAULT_SAVED, caseAfter, loadSaved, withoutActivityProgress } from '../lib/storage'
import type { ActivityKey, CaseRecord, Saved } from '../lib/storage'

interface LinkOptions<K extends ActivityKey> {
  /** The step a link asked for, and those that open afresh once the case is closed. */
  step: string | undefined
  steps: readonly string[]
  /** What an activity still needs from the finished case, such as the tries its pictures show. */
  keeping?: (record: Saved[K]) => Partial<Saved[K]>
}

/**
 * One activity's saved record, from opening to closing its case. It remembers a slip between visits,
 * and tells apart three kinds of go: the first, a finished case opened again, and a finished case
 * being played again (from "Play again" or a lesson link), whose record is kept until it closes.
 */
export function useCaseRecord<K extends ActivityKey>(activity: K, savedProp: Saved | undefined, onSave: (saved: Saved) => void, link?: LinkOptions<K>) {
  const [opened] = useState(() => savedProp ?? loadSaved())
  const [linked] = useState(() => opened[activity].completed && link?.step !== undefined && link.steps.includes(link.step))
  const [start] = useState<Saved[K]>(() => (linked ? { ...DEFAULT_SAVED[activity], ...link?.keeping?.(opened[activity]) } : opened[activity]))
  const [go, setGo] = useState({ number: 0, replaying: linked, completedBefore: start.completed, slippedBefore: start.slipped === true })
  const { replaying, slippedBefore } = go

  const latest = useRef(opened)
  /** Keeps the record up to date. `closed`: the case was closed in this go, not on an earlier one. */
  const keep = useCallback(
    (work: Omit<Saved[K], keyof CaseRecord>, now: { closed: boolean; slipped: boolean }) => {
      const before = latest.current[activity]
      const after = caseAfter(before, work, { closed: now.closed, slipped: slippedBefore || now.slipped, replaying })
      if (JSON.stringify(after) === JSON.stringify(before)) return
      latest.current = { ...latest.current, [activity]: after }
      onSave(latest.current)
    },
    [activity, onSave, replaying, slippedBefore],
  )

  const newGo = (replay: boolean) => setGo((g) => ({ number: g.number + 1, replaying: replay, completedBefore: false, slippedBefore: false }))
  return {
    /** Everything saved when the activity opened: the settings are read from here. */
    opened,
    /** The record to begin from: what was saved, or a fresh one when a link reopens a closed case. */
    start,
    /** The case was already closed when this go began. */
    completedBefore: go.completedBefore,
    replaying,
    /** Goes up with each new go, so focus can return to the guide. */
    goNumber: go.number,
    keep,
    /** Starts a finished case again, clearing nothing. The activity resets its own state. */
    playAgain: () => newGo(true),
    /** Clears this activity's record. The activity resets its own state. */
    clear: () => {
      latest.current = withoutActivityProgress(latest.current, activity)
      onSave(latest.current)
      newGo(false)
    },
  }
}
