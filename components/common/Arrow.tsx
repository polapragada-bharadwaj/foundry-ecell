// A drawn arrow so controls don't rely on Unicode glyphs (↗ → ↓), which
// render with each font's own weight and metrics.
type Direction = 'right' | 'left' | 'down' | 'up-right'

const ROTATION: Record<Direction, number> = { right: 0, left: 180, down: 90, 'up-right': -45 }

export default function Arrow({ direction = 'right', size = 14 }: { direction?: Direction; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0, rotate: `${ROTATION[direction]}deg` }}
    >
      <path d="M2.5 8h10.5M9 3.5 13.5 8 9 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  )
}
