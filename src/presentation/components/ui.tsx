import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes
} from 'react'

export function Button({
  variant = 'primary',
  className = '',
  loading = false,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  /** Shows disabled state + subtle busy affordance */
  loading?: boolean
}): JSX.Element {
  const styles: Record<string, string> = {
    primary:
      'idm-cta-fusion text-white font-semibold shadow-theme-sm transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:hover:scale-100',
    secondary:
      'border border-ink-700/80 bg-ink-900/80 text-ink-100 shadow-theme-sm backdrop-blur-md hover:border-mint-400/45 hover:bg-ink-800/90 hover:text-ink-50',
    danger:
      'bg-rose-600 text-white shadow-theme-sm hover:bg-rose-500 active:scale-[0.99]',
    ghost:
      'text-ink-400 hover:bg-ink-800/75 hover:text-ink-50'
  }
  return (
    <button
      type="button"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[
        'inline-flex h-10 min-h-10 items-center justify-center gap-1.5 rounded-full px-4 py-0 text-sm font-medium leading-none transition disabled:cursor-not-allowed disabled:opacity-50',
        styles[variant],
        loading ? 'opacity-80' : '',
        className
      ].join(' ')}
      {...props}
    >
      {loading ? (
        <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80" />
      ) : null}
      {children}
    </button>
  )
}

export function Input({
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement>): JSX.Element {
  return (
    <input
      className={[
        'w-full rounded-xl border border-ink-700/80 bg-ink-900/85 px-3.5 py-2 text-sm text-ink-50 shadow-inner shadow-theme-sm backdrop-blur-sm placeholder:text-ink-500 focus:border-mint-400/70 focus:outline-none focus:ring-2 focus:ring-brand-500/25',
        className
      ].join(' ')}
      {...props}
    />
  )
}

/**
 * size controls default min-height (pages can still override with className).
 * sm  — short idea / single dialogue line
 * md  — summary / short description
 * lg  — style bible / appearance / costume
 * xl  — long multi-field profiles
 * fill — use remaining vertical space in editor panels
 */
export function Textarea({
  className = '',
  size = 'md',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'fill'
}): JSX.Element {
  const sizes: Record<string, string> = {
    sm: 'min-h-[5rem]',
    md: 'min-h-[7.5rem]',
    lg: 'min-h-[11rem]',
    xl: 'min-h-[15rem]',
    fill: 'min-h-[min(42vh,20rem)]'
  }
  return (
    <textarea
      className={[
        'w-full resize-y rounded-xl border border-ink-700/80 bg-ink-900/85 px-3.5 py-2.5 text-sm leading-relaxed text-ink-50 backdrop-blur-sm placeholder:text-ink-500 focus:border-mint-400/70 focus:outline-none focus:ring-2 focus:ring-brand-500/25',
        sizes[size] ?? sizes.md,
        className
      ].join(' ')}
      {...props}
    />
  )
}

export function Label({ children }: { children: ReactNode }): JSX.Element {
  return (
    <label className="mb-1.5 block text-xs font-medium tracking-wide text-ink-400">
      {children}
    </label>
  )
}

export function Card({
  children,
  className = ''
}: {
  children: ReactNode
  className?: string
}): JSX.Element {
  return (
    <div
      className={[
        'rounded-2xl border border-ink-800/90 bg-ink-900/75 p-4 shadow-theme-sm backdrop-blur-md transition-colors hover:border-ink-700/90',
        className
      ].join(' ')}
    >
      {children}
    </div>
  )
}

export function EmptyState({
  message,
  icon,
  action,
  className = ''
}: {
  message: string
  icon?: ReactNode
  action?: ReactNode
  className?: string
}): JSX.Element {
  return (
    <div
      className={[
        'mx-auto flex w-full max-w-lg flex-col items-center justify-center rounded-3xl border border-ink-800/90 bg-ink-900/65 px-6 py-12 text-center shadow-glass-panel backdrop-blur-xl sm:px-10 sm:py-14',
        className
      ].join(' ')}
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-mint-400/30 bg-gradient-to-br from-brand-950/90 to-mint-950/55 text-xl text-mint-300 shadow-glow-fusion">
        {icon ?? (
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="h-6 w-6"
            aria-hidden
          >
            <path
              d="M10 3.5l1.7 3.7 3.8.5-2.8 2.7.7 3.8L10 12.4l-3.4 1.8.7-3.8-2.8-2.7 3.8-.5L10 3.5Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <p className="max-w-md text-sm leading-relaxed text-ink-300">{message}</p>
      {action ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {action}
        </div>
      ) : null}
    </div>
  )
}

export function Select({
  className = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>): JSX.Element {
  return (
    <select
      className={[
        'h-10 min-h-10 w-full rounded-full border border-ink-700/80 bg-ink-900/85 px-3.5 py-0 text-sm text-ink-50 backdrop-blur-sm focus:border-mint-400/70 focus:outline-none focus:ring-2 focus:ring-brand-500/25',
        className
      ].join(' ')}
      {...props}
    >
      {children}
    </select>
  )
}
