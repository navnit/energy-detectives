import { useEffect, useState } from 'react'

/**
 * Reading lines aloud with the browser's built-in voice.
 * Every function is safe to call where there is no voice: it just does nothing.
 */

function synth(): SpeechSynthesis | undefined {
  if (typeof window === 'undefined') return undefined
  if (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return undefined
  return window.speechSynthesis
}

/** True when the browser can speak and has at least one voice to speak with. */
export function speechAvailable(): boolean {
  try {
    return (synth()?.getVoices().length ?? 0) > 0
  } catch {
    return false
  }
}

/** Says a line, cutting off whatever was being said. */
export function speak(text: string): void {
  const s = synth()
  if (!s) return
  try {
    s.cancel()
    const line = new SpeechSynthesisUtterance(text)
    line.lang = 'en-GB'
    line.rate = 0.95
    s.speak(line)
  } catch {
    // A browser that refuses to speak must not stop the activity.
  }
}

export function stopSpeaking(): void {
  try {
    synth()?.cancel()
  } catch {
    // Nothing to stop.
  }
}

/** Whether there is a voice. Some browsers load their voices a moment after the page opens. */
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
