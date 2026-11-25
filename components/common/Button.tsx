import { ButtonHTMLAttributes, CSSProperties } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

const VARIANT: Record<string, CSSProperties> = {
  primary:   { background: 'var(--gold)', color: 'var(--ink)', border: '1px solid transparent', fontWeight: 500 },
  secondary: { background: 'transparent', color: 'var(--text-2)', border: '1px solid var(--rule-light)' },
  ghost:     { background: 'transparent', color: 'var(--text-3)', border: '1px solid transparent' },
  danger:    { background: 'transparent', color: '#b2453f', border: '1px solid rgba(178,69,63,0.4)' },
}

const SIZE: Record<string, CSSProperties> = {
  sm: { fontSize: 12, padding: '6px 14px' },
  md: { fontSize: 13, padding: '8px 18px' },
  lg: { fontSize: 13, padding: '10px 22px' },
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  style,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: 2,
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        opacity: disabled || loading ? 0.5 : 1,
        fontFamily: 'inherit',
        letterSpacing: '0.01em',
        transition: 'opacity 0.15s, background 0.15s, border-color 0.15s',
        ...VARIANT[variant],
        ...SIZE[size],
        ...style,
      }}
      {...props}
    >
      {loading ? (
        <>
          <span style={{
            width: 12, height: 12,
            border: '1.5px solid currentColor',
            borderTopColor: 'transparent',
            borderRadius: '50%',
            animation: 'spin 0.6s linear infinite',
            flexShrink: 0,
          }} />
          {children}
        </>
      ) : children}
    </button>
  )
}
