/**
 * One-shot options shown when the user clicks “Export final film”.
 * Not a permanent Settings screen — last choices can still be remembered in AppSettings.
 */
import {
  coerceColorLutId,
  coerceFilmGrainLevel,
  type ColorLutId,
  type FilmGrainLevel
} from './colorGrading'

export type ExportProfile = 'balanced' | 'fast'

export type SubtitleStylePreset =
  | 'classic'
  | 'viral-9-16'
  | 'comic'
  | 'minimal'

export type ExportAspectOverride = 'keep' | '9:16' | '16:9'

export const SUBTITLE_STYLE_PRESETS: readonly SubtitleStylePreset[] = [
  'classic',
  'viral-9-16',
  'comic',
  'minimal'
] as const

export interface ExportFinalOptions {
  exportProfile: ExportProfile
  burnSubtitles: boolean
  subtitleStyle?: SubtitleStylePreset
  aspectOverride?: ExportAspectOverride
  colorLut?: ColorLutId
  filmGrain?: FilmGrainLevel
  bakeShotSfx?: boolean
  includeSilentAudio: boolean
  openExportFolder: boolean
  bgmVolume: number
  dialogueVolume: number
}

export function coerceSubtitleStyle(
  value: unknown
): SubtitleStylePreset {
  return typeof value === 'string' &&
    (SUBTITLE_STYLE_PRESETS as readonly string[]).includes(value)
    ? (value as SubtitleStylePreset)
    : 'classic'
}

export function coerceExportAspectOverride(
  value: unknown
): ExportAspectOverride {
  return value === '9:16' || value === '16:9' ? value : 'keep'
}

/**
 * Returns an ASS `force_style` clause for libass `subtitles` filter,
 * or empty string for `'classic'` (preserving FFmpeg default rendering).
 */
export function subtitleForceStyleForPreset(
  style: SubtitleStylePreset | undefined
): string {
  switch (style) {
    case 'viral-9-16':
      return 'Fontsize=26,PrimaryColour=&H0000E5FF,OutlineColour=&H00000000,BorderStyle=1,Outline=3,Shadow=1,Bold=1,Alignment=2,MarginV=58'
    case 'comic':
      return 'Fontsize=24,PrimaryColour=&H00FFF4D9,OutlineColour=&H00201008,BorderStyle=1,Outline=3,Shadow=2,Bold=1,Alignment=2,MarginV=42'
    case 'minimal':
      return 'Fontsize=17,PrimaryColour=&H00F8FAFC,OutlineColour=&H40000000,BorderStyle=1,Outline=1,Shadow=0,Bold=0,Alignment=2,MarginV=28'
    default:
      return ''
  }
}

export function buildSubtitleFilterArg(
  escapedSrtPath: string,
  style?: SubtitleStylePreset
): string {
  const force = subtitleForceStyleForPreset(style)
  if (!force) return `subtitles='${escapedSrtPath}'`
  return `subtitles='${escapedSrtPath}':force_style='${force}'`
}

export function defaultExportFinalOptions(
  partial?: Partial<ExportFinalOptions> | null
): ExportFinalOptions {
  return {
    exportProfile:
      partial?.exportProfile === 'fast' ? 'fast' : 'balanced',
    burnSubtitles: partial?.burnSubtitles ?? true,
    subtitleStyle: coerceSubtitleStyle(partial?.subtitleStyle),
    aspectOverride: coerceExportAspectOverride(partial?.aspectOverride),
    colorLut: coerceColorLutId(partial?.colorLut),
    filmGrain: coerceFilmGrainLevel(partial?.filmGrain),
    bakeShotSfx: partial?.bakeShotSfx ?? true,
    includeSilentAudio: partial?.includeSilentAudio ?? true,
    openExportFolder: partial?.openExportFolder ?? true,
    bgmVolume: clamp01(partial?.bgmVolume ?? 0.25),
    dialogueVolume: clamp01(partial?.dialogueVolume ?? 1)
  }
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.min(1, Math.max(0, n))
}
