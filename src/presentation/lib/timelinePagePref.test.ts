/** @vitest-environment happy-dom */
import { describe, expect, it, beforeEach } from 'vitest'
import {
  TIMELINE_PAGE_PREF_KEY,
  readTimelinePagePref,
  timelineRouteForPref,
  writeTimelinePagePref
} from './timelinePagePref'

describe('timelinePagePref', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('defaults to storyboard', () => {
    expect(readTimelinePagePref()).toBe('storyboard')
    expect(timelineRouteForPref()).toBe('/storyboard')
  })

  it('round-trips storyboard, v2, and classic', () => {
    writeTimelinePagePref('v2')
    expect(localStorage.getItem(TIMELINE_PAGE_PREF_KEY)).toBe('v2')
    expect(readTimelinePagePref()).toBe('v2')
    expect(timelineRouteForPref('v2')).toBe('/timeline-v2')

    writeTimelinePagePref('classic')
    expect(readTimelinePagePref()).toBe('classic')
    expect(timelineRouteForPref('classic')).toBe('/timeline')

    writeTimelinePagePref('storyboard')
    expect(readTimelinePagePref()).toBe('storyboard')
    expect(timelineRouteForPref('storyboard')).toBe('/storyboard')
  })

  it('gracefully handles storage exceptions', () => {
    const orig = globalThis.localStorage
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => {
          throw new Error('blocked')
        },
        setItem: () => {
          throw new Error('quota')
        }
      }
    })
    try {
      expect(readTimelinePagePref()).toBe('storyboard')
      expect(() => writeTimelinePagePref('v2')).not.toThrow()
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: orig
      })
    }
  })
})
