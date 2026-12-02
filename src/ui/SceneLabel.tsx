/**
 * A name written beside something in a picture that cannot be tapped. Plain bold text with a
 * white edge so it reads over any drawing; no border, so it never looks like a button.
 */
export function SceneLabel({ x, y, text, anchor = 'middle', size = 17 }: { x: number; y: number; text: string; anchor?: 'start' | 'middle' | 'end'; size?: number }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight="700"
      fill="#14202E"
      stroke="#FFFFFF"
      strokeWidth="5"
      strokeLinejoin="round"
      paintOrder="stroke"
      textAnchor={anchor}
      data-label={text}
    >
      {text}
    </text>
  )
}
