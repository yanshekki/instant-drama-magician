/** @vitest-environment happy-dom */
import { describe, expect, it, beforeEach } from 'vitest'
import {
  COLOR_LUT_CATALOG,
  COLOR_LUT_IDS,
  FILM_GRAIN_LEVELS,
  buildColorGradingFfmpegFilters,
  coerceColorLutId,
  coerceFilmGrainLevel,
  readStoryColorGradePref,
  writeStoryColorGradePref
} from './colorGrading'

describe('colorGrading domain', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('validates LUT ids, film grain levels, and 5-swatch palettes', () => {
    for (const id of COLOR_LUT_IDS) {
      expect(coerceColorLutId(id)).toBe(id)
      expect(COLOR_LUT_CATALOG[id].swatches).toHaveLength(5)
    }
    for (const g of FILM_GRAIN_LEVELS) {
      expect(coerceFilmGrainLevel(g)).toBe(g)
    }
    expect(coerceColorLutId('bad')).toBe('none')
    expect(coerceFilmGrainLevel('heavy')).toBe('none')
  })

  it('builds FFmpeg libavfilter chains for LUTs and 35mm grain', () => {
    expect(buildColorGradingFfmpegFilters('none', 'none')).toEqual([])
    expect(buildColorGradingFfmpegFilters('kodak-2383', 'subtle')).toEqual([
      COLOR_LUT_CATALOG['kodak-2383'].ffmpegFilter,
      'noise=alls=5:allf=t+u'
    ])
    expect(buildColorGradingFfmpegFilters('silver-noir', 'classic-35mm')).toEqual([
      COLOR_LUT_CATALOG['silver-noir'].ffmpegFilter,
      'noise=alls=11:allf=t+u'
    ])
  })

  it('persists per-story LUT and grain preferences safely', () => {
    expect(readStoryColorGradePref(null)).toEqual({
      colorLut: 'none',
      filmGrain: 'none'
    })
    writeStoryColorGradePref(null, { colorLut: 'cyberpunk' })
    writeStoryColorGradePref('s1', {
      colorLut: 'wong-neon',
      filmGrain: 'classic-35mm'
    })
    expect(readStoryColorGradePref('s1')).toEqual({
      colorLut: 'wong-neon',
      filmGrain: 'classic-35mm'
    })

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
      expect(readStoryColorGradePref('s1')).toEqual({
        colorLut: 'none',
        filmGrain: 'none'
      })
      expect(() =>
        writeStoryColorGradePref('s1', { colorLut: 'cyberpunk' })
      ).not.toThrow()
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: orig
      })
    }
  })
})
