export const TIMELINE_PAGE_PREF_KEY = 'idm.timeline.page'

export type TimelinePagePref = 'storyboard' | 'v2' | 'classic'

export function readTimelinePagePref(): TimelinePagePref {
  try {
    const raw = localStorage.getItem(TIMELINE_PAGE_PREF_KEY)
    if (raw === 'v2' || raw === 'classic' || raw === 'storyboard') {
      return raw
    }
    return 'storyboard'
  } catch {
    return 'storyboard'
  }
}

export function writeTimelinePagePref(next: TimelinePagePref): void {
  try {
    localStorage.setItem(TIMELINE_PAGE_PREF_KEY, next)
  } catch {
    /* ignore quota / private mode */
  }
}

export function timelineRouteForPref(
  pref: TimelinePagePref = readTimelinePagePref()
): '/storyboard' | '/timeline-v2' | '/timeline' {
  if (pref === 'v2') return '/timeline-v2'
  if (pref === 'classic') return '/timeline'
  return '/storyboard'
}
