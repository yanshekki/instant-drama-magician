/**
 * Shared visual tokens for library search + filter toolbars.
 * All interactive controls share a fixed 40px height for a professional, aligned look.
 */
export const libraryToolbar = {
  panel:
    'rounded-2xl border border-ink-800/85 bg-ink-900/75 p-3.5 shadow-theme-sm backdrop-blur-md sm:p-4',
  /** All interactive controls: 40px */
  controlH: 'h-10',
  searchInput:
    'h-10 w-full min-w-[12rem] rounded-full border border-ink-700/80 bg-ink-950/85 py-0 pl-10 pr-4 text-sm text-ink-50 shadow-theme-sm placeholder:text-ink-500 focus:border-mint-400/70 focus:outline-none focus:ring-2 focus:ring-brand-500/25',
  select:
    'h-10 w-full min-w-0 cursor-pointer appearance-none rounded-full border border-ink-700/80 bg-ink-950/85 py-0 pl-3.5 pr-8 text-sm text-ink-100 shadow-theme-sm focus:border-mint-400/70 focus:outline-none focus:ring-2 focus:ring-brand-500/25',
  selectActive:
    'border-mint-400/60 bg-brand-950/90 text-mint-200 ring-1 ring-brand-500/35',
  label:
    'mb-1 block h-4 truncate text-[11px] font-medium leading-4 tracking-wide text-ink-400',
  sectionTitle:
    'mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500',
  filterGrid:
    'grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  clearBtn:
    'inline-flex h-10 shrink-0 items-center justify-center rounded-full border border-ink-700/80 bg-ink-900/85 px-4 text-sm font-medium text-ink-200 transition hover:border-mint-400/50 hover:bg-ink-800 hover:text-ink-50 disabled:cursor-not-allowed disabled:opacity-40',
  clearBtnActive:
    'border-mint-400/60 bg-brand-950 text-mint-200 hover:border-brand-400 hover:bg-brand-900'
} as const
