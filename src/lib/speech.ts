import { useEffect, useState, useSyncExternalStore } from 'react'

/**
 * Reading the guide's lines aloud.
 *
 * Each line has a recorded clip (see scripts/voice/). A line with no clip, or whose
 * clip will not load, is read by the browser's built-in voice instead. Every function
 * is safe to call where there is no sound at all: it just does nothing.
 */

let clips: Record<string, string> = {}
let clipFolder = ''
/** The clip playing now, if any. */
let playing: HTMLAudioElement | null = null

// Whether a line is being read right now, so the speaker button can offer to stop it.
let speaking = false
const speakingListeners = new Set<() => void>()
function setSpeaking(now: boolean): void {
  if (speaking === now) return
  speaking = now
  speakingListeners.forEach((tell) => tell())
}

export function isSpeaking(): boolean {
  return speaking
}

/** True while a line is being read aloud. */
export function useSpeaking(): boolean {
  return useSyncExternalStore((tell) => {
    speakingListeners.add(tell)
    return () => speakingListeners.delete(tell)
  }, isSpeaking)
}

/** Tells the app which lines have a recorded clip, and where the clip files are served from. */
export function setClips(byLine: Record<string, string>, folder: string): void {
  clips = byLine
  clipFolder = folder
}

function canPlayClips(): boolean {
  return typeof Audio === 'function' && Object.keys(clips).length > 0
}

function synth(): SpeechSynthesis | undefined {
  if (typeof window === 'undefined') return undefined
  if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return undefined
  return window.speechSynthesis
}

function hasBrowserVoice(): boolean {
  try {
    return (synth()?.getVoices().length ?? 0) > 0
  } catch {
    return false
  }
}

/** True when lines can be read aloud: there are recorded clips, or the browser has a voice. */
export function speechAvailable(): boolean {
  return canPlayClips() || hasBrowserVoice()
}

function speakWithBrowserVoice(text: string): void {
  const s = synth()
  if (!s) return
  try {
    const line = new SpeechSynthesisUtterance(text)
    line.lang = 'en-GB'
    line.rate = 0.95
    const finished = () => !s.speaking && !playing && setSpeaking(false)
    line.onend = finished
    line.onerror = finished
    s.speak(line)
    setSpeaking(true)
  } catch {
    // A browser that refuses to speak must not stop the activity.
  }
}

/** Says a line, cutting off whatever was being said. */
export function speak(text: string): void {
  stopSpeaking()
  const file = canPlayClips() ? clips[text] : undefined
  if (!file) {
    speakWithBrowserVoice(text)
    return
  }
  try {
    const clip = new Audio(clipFolder + file)
    playing = clip
    // If the file is missing or will not play, read the line with the browser's voice,
    // unless the child has already moved on to something else.
    clip.addEventListener('error', () => {
      if (playing !== clip) return
      playing = null
      setSpeaking(false)
      speakWithBrowserVoice(text)
    })
    clip.addEventListener('ended', () => {
      if (playing !== clip) return
      playing = null
      setSpeaking(false)
    })
    setSpeaking(true)
    // Browsers refuse to play sound before the first tap. That is not an error worth reporting.
    clip.play()?.catch(() => {
      if (playing !== clip) return
      playing = null
      setSpeaking(false)
    })
  } catch {
    playing = null
    setSpeaking(false)
  }
}

export function stopSpeaking(): void {
  try {
    playing?.pause()
  } catch {
    // Nothing to stop.
  }
  playing = null
  try {
    synth()?.cancel()
  } catch {
    // Nothing to stop.
  }
  setSpeaking(false)
}

/** Whether lines can be read aloud. Some browsers load their voices a moment after the page opens. */
export function useSpeechAvailable(): boolean {
  const [available, setAvailable] = useState(speechAvailable)
  useEffect(() => {
    const s = synth()
    if (!s || typeof s.addEventListener !== 'function') return
    const update = () => setAvailable(speechAvailable())
    s.addEventListener('voiceschanged', update)
    return () => s.removeEventListener('voiceschanged', update)
  }, [])
  return available
}
