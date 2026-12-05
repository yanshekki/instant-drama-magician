/**
 * Shared library showcase card layout (stories / characters / costumes / scenes / props).
 * Caps card width so large app windows do not produce huge tiles.
 */

/**
 * Grid: phone = 1 full-width column; sm+ auto-fill capped cards.
 * Avoid minmax(16rem) which overflows ~320px viewports.
 */
export const libraryGridClass =
  'grid w-full grid-cols-1 justify-start gap-4 sm:gap-5 sm:grid-cols-[repeat(auto-fill,minmax(15rem,21rem))] sm:justify-start'

/** Outer article shell — full width on phone, capped on larger screens. */
export const libraryCardClass =
  'group relative flex w-full max-w-none flex-col overflow-hidden rounded-2xl border border-ink-800/90 bg-ink-900/85 shadow-theme-sm backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-mint-400/45 hover:shadow-glow-fusion sm:max-w-[21rem]'

/** Cover / media region — cinema aspect with smooth dark backing. */
export const libraryMediaClass =
  'relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-ink-950'

/**
 * Count / status pill on photo (always light-on-dark — sits on imagery).
 * Do not use text-ink-* here: light theme ink-100 is dark and becomes unreadable.
 */
export const libraryMediaBadgeClass =
  'pointer-events-none absolute right-2.5 top-2.5 z-10 rounded-full border border-white/15 bg-black/60 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white shadow-sm backdrop-blur-md'

/** Text + actions body under the media. */
export const libraryBodyClass = 'flex min-h-0 flex-1 flex-col p-4'

/** Footer row for Edit / Delete on library cards (every asset page). */
export const libraryCardActionsRowClass =
  'mt-auto flex items-center gap-2 border-t border-ink-800/70 pt-3.5'

/**
 * Equal-width compact card action button (secondary Edit, ghost Delete).
 * Overrides Button h-10 so library grids stay dense and consistent.
 */
export const libraryCardActionBtnClass =
  'min-w-0 flex-1 !h-8 !min-h-8 !rounded-full !py-0 text-xs font-medium'

/** Delete / danger text on ghost card button */
export const libraryCardActionDeleteClass =
  `${libraryCardActionBtnClass} text-rose-300 hover:text-rose-200`
