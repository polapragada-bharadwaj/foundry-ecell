import Image from 'next/image'

// IIM Trichy logo (public/brand/iim-trichy-logo.png, 186×345, transparent).
const LOGO_W = 186
const LOGO_H = 345

interface BrandMarkProps {
  /** Rendered height in px; width follows the logo's aspect ratio. */
  height?: number
  /**
   * Set on dark (navy) backgrounds. The logo's "IIM TRICHY" lettering is navy,
   * so it sits on a white tile there to stay legible.
   */
  onDark?: boolean
  priority?: boolean
}

export default function BrandMark({ height = 40, onDark = false, priority = false }: BrandMarkProps) {
  const width = Math.round((height * LOGO_W) / LOGO_H)
  const img = (
    <Image
      src="/brand/iim-trichy-logo.png"
      alt="IIM Tiruchirappalli"
      width={width}
      height={height}
      priority={priority}
      // Always eager: the navbar preloads this same small file, and the server
      // then renders every copy eager. A lazy client value causes a hydration
      // mismatch, and eager costs nothing since the file is already loaded.
      loading="eager"
      style={{ display: 'block', width, height }}
    />
  )

  if (!onDark) return img

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      background: '#fff', borderRadius: 2, padding: '5px 7px', flexShrink: 0,
    }}>
      {img}
    </span>
  )
}
