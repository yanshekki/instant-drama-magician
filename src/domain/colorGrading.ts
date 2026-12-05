/**
 * Cinema Color Grading LUT Presets, 35mm Film Grain, & ShotDeck 5-Swatch Palettes.
 * Dual-engine: zero-latency CSS preview in UI + real libavfilter (`eq`, `colorbalance`,
 * `hue`, `vignette`, `noise`) baked into final MP4 exports via FFmpeg.
 */

export const COLOR_LUT_IDS = [
  'none',
  'kodak-2383',
  'teal-orange',
  'wong-neon',
  'cyberpunk',
  'makoto-anime',
  'silver-noir',
  'xianxia-mist'
] as const

export type ColorLutId = (typeof COLOR_LUT_IDS)[number]

export const FILM_GRAIN_LEVELS = ['none', 'subtle', 'classic-35mm'] as const
export type FilmGrainLevel = (typeof FILM_GRAIN_LEVELS)[number]

export interface ColorLutSpec {
  id: ColorLutId
  labelKey: string
  defaultLabel: string
  cssFilter: string
  ffmpegFilter: string
  swatches: readonly [string, string, string, string, string]
  ambientHex: string
}

export const COLOR_LUT_CATALOG: Record<ColorLutId, ColorLutSpec> = {
  none: {
    id: 'none',
    labelKey: 'lut.none',
    defaultLabel: 'Rec.709 原色直出',
    cssFilter: 'none',
    ffmpegFilter: '',
    swatches: ['#0b111e', '#1e293b', '#3b82f6', '#00fed9', '#f8fafc'],
    ambientHex: '#3b82f6'
  },
  'kodak-2383': {
    id: 'kodak-2383',
    labelKey: 'lut.kodak2383',
    defaultLabel: 'Kodak 2383 暖金菲林',
    cssFilter: 'contrast(1.1) saturate(1.08) sepia(0.14) hue-rotate(-4deg)',
    ffmpegFilter:
      'eq=contrast=1.10:saturation=1.08,colorbalance=rs=0.04:gs=0.01:bs=-0.05:rh=0.06:gh=0.03:bh=-0.04',
    swatches: ['#18120e', '#4b2e1e', '#b86b35', '#e2a857', '#f7e6c4'],
    ambientHex: '#e2a857'
  },
  'teal-orange': {
    id: 'teal-orange',
    labelKey: 'lut.tealOrange',
    defaultLabel: 'Teal & Orange 荷里活大片',
    cssFilter: 'contrast(1.14) saturate(1.16) hue-rotate(-6deg)',
    ffmpegFilter:
      'eq=contrast=1.14:saturation=1.15,colorbalance=rs=-0.06:gs=0.02:bs=0.08:rh=0.09:gh=0.02:bh=-0.07',
    swatches: ['#071e26', '#0e4d64', '#1b8a99', '#e07a38', '#f6c28b'],
    ambientHex: '#1b8a99'
  },
  'wong-neon': {
    id: 'wong-neon',
    labelKey: 'lut.wongNeon',
    defaultLabel: '王家衛霓虹暗綠',
    cssFilter: 'contrast(1.18) saturate(1.22) sepia(0.18) hue-rotate(38deg)',
    ffmpegFilter:
      'eq=contrast=1.16:saturation=1.20,colorbalance=rs=-0.05:gs=0.09:bs=-0.02:rm=-0.02:gm=0.06:bm=-0.03,vignette=PI/5',
    swatches: ['#061512', '#103b2e', '#2ea86f', '#d9a426', '#f24c3d'],
    ambientHex: '#2ea86f'
  },
  cyberpunk: {
    id: 'cyberpunk',
    labelKey: 'lut.cyberpunk',
    defaultLabel: 'Cyberpunk 賽博紫青',
    cssFilter: 'contrast(1.16) saturate(1.32) hue-rotate(12deg)',
    ffmpegFilter:
      'eq=contrast=1.15:saturation=1.30,colorbalance=rs=0.05:gs=-0.04:bs=0.12:rh=-0.04:gh=0.06:bh=0.10',
    swatches: ['#09061a', '#2b1055', '#7b2cbf', '#00bbf9', '#00fed9'],
    ambientHex: '#00bbf9'
  },
  'makoto-anime': {
    id: 'makoto-anime',
    labelKey: 'lut.makotoAnime',
    defaultLabel: '新海誠通透晴空',
    cssFilter: 'brightness(1.05) contrast(1.06) saturate(1.28)',
    ffmpegFilter:
      'eq=brightness=0.03:contrast=1.06:saturation=1.26,colorbalance=rh=0.02:gh=0.04:bh=0.08',
    swatches: ['#0f2c59', '#1d5d9b', '#75c2f6', '#f4d160', '#fbefcc'],
    ambientHex: '#75c2f6'
  },
  'silver-noir': {
    id: 'silver-noir',
    labelKey: 'lut.silverNoir',
    defaultLabel: 'Silver Noir 銀鹽黑白',
    cssFilter: 'grayscale(1) contrast(1.28) brightness(0.97)',
    ffmpegFilter: 'hue=s=0,eq=contrast=1.26:brightness=-0.02,vignette=PI/5',
    swatches: ['#09090b', '#27272a', '#52525b', '#a1a1aa', '#f4f4f5'],
    ambientHex: '#a1a1aa'
  },
  'xianxia-mist': {
    id: 'xianxia-mist',
    labelKey: 'lut.xianxiaMist',
    defaultLabel: '古風水墨青瓷柔霧',
    cssFilter:
      'contrast(0.96) saturate(0.86) brightness(1.03) hue-rotate(8deg)',
    ffmpegFilter:
      'eq=contrast=0.96:saturation=0.86:brightness=0.02,colorbalance=rs=-0.03:gs=0.03:bs=0.04',
    swatches: ['#142024', '#2c4a52', '#537ec5', '#a6c4bc', '#eef4f2'],
    ambientHex: '#a6c4bc'
  }
}

export function coerceColorLutId(value: unknown): ColorLutId {
  return typeof value === 'string' &&
    (COLOR_LUT_IDS as readonly string[]).includes(value)
    ? (value as ColorLutId)
    : 'none'
}

export function coerceFilmGrainLevel(value: unknown): FilmGrainLevel {
  return typeof value === 'string' &&
    (FILM_GRAIN_LEVELS as readonly string[]).includes(value)
    ? (value as FilmGrainLevel)
    : 'none'
}

export function buildColorGradingFfmpegFilters(
  lut?: ColorLutId,
  grain?: FilmGrainLevel
): string[] {
  const parts: string[] = []
  const safeLut = coerceColorLutId(lut)
  const lutExpr = COLOR_LUT_CATALOG[safeLut].ffmpegFilter
  if (lutExpr) parts.push(lutExpr)

  const safeGrain = coerceFilmGrainLevel(grain)
  if (safeGrain === 'subtle') {
    parts.push('noise=alls=5:allf=t+u')
  } else if (safeGrain === 'classic-35mm') {
    parts.push('noise=alls=11:allf=t+u')
  }
  return parts
}

export const STORY_LUT_STORAGE_PREFIX = 'idm.story.lut.'
export const STORY_GRAIN_STORAGE_PREFIX = 'idm.story.grain.'

export function readStoryColorGradePref(storyId: string | null | undefined): {
  colorLut: ColorLutId
  filmGrain: FilmGrainLevel
} {
  if (!storyId) return { colorLut: 'none', filmGrain: 'none' }
  try {
    const lut = coerceColorLutId(
      localStorage.getItem(`${STORY_LUT_STORAGE_PREFIX}${storyId}`)
    )
    const grain = coerceFilmGrainLevel(
      localStorage.getItem(`${STORY_GRAIN_STORAGE_PREFIX}${storyId}`)
    )
    return { colorLut: lut, filmGrain: grain }
  } catch {
    return { colorLut: 'none', filmGrain: 'none' }
  }
}

export function writeStoryColorGradePref(
  storyId: string | null | undefined,
  next: { colorLut?: ColorLutId; filmGrain?: FilmGrainLevel }
): void {
  if (!storyId) return
  try {
    if (next.colorLut !== undefined) {
      localStorage.setItem(
        `${STORY_LUT_STORAGE_PREFIX}${storyId}`,
        coerceColorLutId(next.colorLut)
      )
    }
    if (next.filmGrain !== undefined) {
      localStorage.setItem(
        `${STORY_GRAIN_STORAGE_PREFIX}${storyId}`,
        coerceFilmGrainLevel(next.filmGrain)
      )
    }
  } catch {
    /* ignore storage errors */
  }
}
