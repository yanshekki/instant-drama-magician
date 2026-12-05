import { NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  readTimelinePagePref,
  timelineRouteForPref,
  writeTimelinePagePref
} from '../../lib/timelinePagePref'

const STORYBOARD = '/storyboard'
const BOARD = '/timeline-v2'
const TRACK = '/timeline'

export function isTimelinePath(pathname: string): boolean {
  return pathname === STORYBOARD || pathname === TRACK || pathname === BOARD
}

const chipBase =
  'inline-flex h-8 min-h-8 items-center justify-center rounded-full px-2.5 text-[11px] font-semibold transition-all'

function chipClass(active: boolean): string {
  return [
    chipBase,
    active
      ? 'idm-cta-fusion text-white shadow-sm'
      : 'text-ink-300 hover:bg-ink-800/80 hover:text-ink-50'
  ].join(' ')
}

/** Compact 分鏡 / 流程 / 軌道 switch — same timeline, three director views. */
export function TimelineViewSwitch({
  className = ''
}: {
  className?: string
}): JSX.Element {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  return (
    <div
      role="group"
      aria-label={t('nav.timeline')}
      data-tour="timeline-view-switch"
      className={[
        'inline-flex overflow-hidden rounded-full border border-ink-700/80 bg-ink-950/85 p-0.5 backdrop-blur-md',
        className
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <NavLink
        to={STORYBOARD}
        onClick={() => writeTimelinePagePref('storyboard')}
        className={chipClass(pathname === STORYBOARD)}
      >
        {t('nav.timelineStoryboard', { defaultValue: '分鏡' })}
      </NavLink>
      <NavLink
        to={BOARD}
        onClick={() => writeTimelinePagePref('v2')}
        className={chipClass(pathname === BOARD)}
      >
        {t('nav.timelineBoard')}
      </NavLink>
      <NavLink
        to={TRACK}
        onClick={() => writeTimelinePagePref('classic')}
        className={chipClass(pathname === TRACK)}
      >
        {t('nav.timelineTrack')}
      </NavLink>
    </div>
  )
}

/** Sidebar group: one Timeline feature, three display modes (supports collapsed icon rail). */
export function TimelineViewNav({
  collapsed = false
}: {
  collapsed?: boolean
} = {}): JSX.Element {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const on = isTimelinePath(pathname)

  if (collapsed) {
    return (
      <NavLink
        to={on ? pathname : timelineRouteForPref(readTimelinePagePref())}
        data-testid="nav-timeline-group"
        data-tour="nav-timeline"
        title={t('nav.timeline')}
        aria-label={t('nav.timeline')}
        className={[
          'mx-auto flex h-10 w-10 items-center justify-center rounded-xl transition-all',
          on
            ? 'bg-gradient-to-br from-brand-900/90 to-mint-900/60 text-mint-300 ring-1 ring-mint-400/45 shadow-glow-fusion'
            : 'text-ink-400 hover:bg-ink-800/80 hover:text-ink-100'
        ].join(' ')}
      >
        <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden>
          <rect x="2.5" y="4" width="6" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="11.5" y="4" width="6" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="5" y="11.5" width="10" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8.5 6.25h3M10 8.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </NavLink>
    )
  }

  return (
    <div
      data-testid="nav-timeline-group"
      data-tour="nav-timeline"
      className={[
        'rounded-2xl border px-2.5 py-2.5 transition-all',
        on
          ? 'border-mint-400/40 bg-gradient-to-br from-brand-950/90 to-mint-950/35 shadow-glow-fusion'
          : 'border-ink-800/70 bg-ink-950/40 hover:border-ink-700/80 hover:bg-ink-800/40'
      ].join(' ')}
    >
      <div className="flex items-center gap-2 px-1">
        <svg
          viewBox="0 0 20 20"
          fill="none"
          className={['h-4 w-4 shrink-0', on ? 'text-mint-300' : 'text-ink-400'].join(' ')}
          aria-hidden
        >
          <rect x="2.5" y="4" width="6" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="11.5" y="4" width="6" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
          <rect x="5" y="11.5" width="10" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8.5 6.25h3M10 8.5v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <p
          className={[
            'text-xs font-semibold tracking-wide',
            on ? 'text-mint-200' : 'text-ink-200'
          ].join(' ')}
        >
          {t('nav.timeline')}
        </p>
      </div>
      <p className="px-1 pb-2 pt-1 text-[10px] leading-snug text-ink-500">
        {t('nav.timelineViewHint')}
      </p>
      <div className="grid grid-cols-3 gap-1 rounded-full border border-ink-800/80 bg-ink-950/80 p-0.5">
        <NavLink
          to={STORYBOARD}
          onClick={() => writeTimelinePagePref('storyboard')}
          className={chipClass(pathname === STORYBOARD)}
        >
          {t('nav.timelineStoryboard', { defaultValue: '分鏡' })}
        </NavLink>
        <NavLink
          to={BOARD}
          onClick={() => writeTimelinePagePref('v2')}
          className={chipClass(pathname === BOARD)}
        >
          {t('nav.timelineBoard')}
        </NavLink>
        <NavLink
          to={TRACK}
          onClick={() => writeTimelinePagePref('classic')}
          className={chipClass(pathname === TRACK)}
        >
          {t('nav.timelineTrack')}
        </NavLink>
      </div>
    </div>
  )
}
