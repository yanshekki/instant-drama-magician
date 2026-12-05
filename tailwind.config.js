/** @type {import('tailwindcss').Config} */

/** Build a full 50–950 scale from CSS variables. */
function cssScale(prefix) {
  const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
  /** @type {Record<string, string>} */
  const out = {}
  for (const s of steps) {
    out[s] = `rgb(var(--${prefix}-${s}) / <alpha-value>)`
  }
  return out
}

module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: ['class', '[class~="theme-dark"]'],
  theme: {
    extend: {
      colors: {
        brand: cssScale('brand'),
        mint: cssScale('mint'),
        ink: cssScale('ink'),
        emerald: cssScale('emerald'),
        amber: cssScale('amber'),
        rose: cssScale('rose'),
        /** Theme-aware (inverted in light) — group badges, caps */
        sky: cssScale('sky'),
        violet: cssScale('violet'),
        /** Theme-aware dimmer for modals */
        overlay: 'rgb(var(--overlay) / <alpha-value>)'
      },
      fontFamily: {
        sans: [
          'Inter',
          'Plus Jakarta Sans',
          'Noto Sans TC',
          'PingFang HK',
          'PingFang TC',
          'system-ui',
          '-apple-system',
          'sans-serif'
        ]
      },
      boxShadow: {
        'theme-sm':
          '0 1px 2px rgb(var(--shadow-rgb) / 0.08), 0 2px 8px rgb(var(--shadow-rgb) / 0.12)',
        'theme-md':
          '0 8px 28px rgb(var(--shadow-rgb) / 0.22), 0 2px 8px rgb(var(--shadow-rgb) / 0.12)',
        'glow-fusion':
          '0 0 22px rgb(0 254 217 / 0.22), 0 4px 16px rgb(59 130 246 / 0.28)',
        'glow-mint':
          '0 0 20px rgb(0 254 217 / 0.32)'
      }
    }
  },
  plugins: []
}
