import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

export const STAGE_W = 1024
export const STAGE_H = 768

/** The largest scale at which the 1024×768 stage fits the window. */
export function fitScale(windowW: number, windowH: number): number {
  return Math.max(0.1, Math.min(windowW / STAGE_W, windowH / STAGE_H))
}

function readWindow() {
  return { w: window.innerWidth, h: window.innerHeight }
}

export function Stage({ children }: { children: ReactNode }) {
  const [size, setSize] = useState(readWindow)

  useEffect(() => {
    const onResize = () => setSize(readWindow())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const scale = fitScale(size.w, size.h)
  const left = (size.w - STAGE_W * scale) / 2
  const top = (size.h - STAGE_H * scale) / 2

  return (
    <div className="stage-window">
      <div
        className="stage"
        data-testid="stage"
        style={
          {
            left: `${left}px`,
            top: `${top}px`,
            transform: `scale(${scale})`,
            // Dialogs open above the page, outside this transform, and scale themselves with this.
            '--stage-scale': String(scale),
          } as CSSProperties
        }
      >
        {children}
      </div>
    </div>
  )
}
