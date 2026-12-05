import { describe, expect, it } from 'vitest'
import {
  buildSubtitleFilterArg,
  coerceExportAspectOverride,
  coerceSubtitleStyle,
  defaultExportFinalOptions,
  subtitleForceStyleForPreset
} from './exportOptions'

describe('defaultExportFinalOptions', () => {
  it('returns balanced defaults with classic subtitle style, keep aspect, and LUT/SFX defaults', () => {
    const o = defaultExportFinalOptions()
    expect(o.exportProfile).toBe('balanced')
    expect(o.burnSubtitles).toBe(true)
    expect(o.subtitleStyle).toBe('classic')
    expect(o.aspectOverride).toBe('keep')
    expect(o.colorLut).toBe('none')
    expect(o.filmGrain).toBe('none')
    expect(o.bakeShotSfx).toBe(true)
    expect(o.bgmVolume).toBe(0.25)
    expect(o.dialogueVolume).toBe(1)
  })

  it('clamps volumes, handles NaN, and accepts fast profile + viral-9-16 + LUT + grain', () => {
    const o = defaultExportFinalOptions({
      exportProfile: 'fast',
      subtitleStyle: 'viral-9-16',
      aspectOverride: '9:16',
      colorLut: 'teal-orange',
      filmGrain: 'classic-35mm',
      bakeShotSfx: false,
      bgmVolume: 2,
      dialogueVolume: -1
    })
    expect(o.exportProfile).toBe('fast')
    expect(o.subtitleStyle).toBe('viral-9-16')
    expect(o.aspectOverride).toBe('9:16')
    expect(o.colorLut).toBe('teal-orange')
    expect(o.filmGrain).toBe('classic-35mm')
    expect(o.bakeShotSfx).toBe(false)
    expect(o.bgmVolume).toBe(1)
    expect(o.dialogueVolume).toBe(0)
    expect(defaultExportFinalOptions({ bgmVolume: Number.NaN }).bgmVolume).toBe(0)
  })

  it('treats non-fast profile as balanced and coerces unknown subtitle/aspect', () => {
    const o = defaultExportFinalOptions({
      exportProfile: 'nope' as 'balanced',
      subtitleStyle: 'bogus' as 'classic',
      aspectOverride: '4:3' as 'keep'
    })
    expect(o.exportProfile).toBe('balanced')
    expect(o.subtitleStyle).toBe('classic')
    expect(o.aspectOverride).toBe('keep')
    expect(coerceSubtitleStyle('comic')).toBe('comic')
    expect(coerceSubtitleStyle('minimal')).toBe('minimal')
    expect(coerceExportAspectOverride('16:9')).toBe('16:9')
  })

  it('builds libass subtitle filter with optional force_style presets', () => {
    expect(subtitleForceStyleForPreset('classic')).toBe('')
    expect(subtitleForceStyleForPreset(undefined)).toBe('')
    expect(buildSubtitleFilterArg('/tmp/s.srt', 'classic')).toBe(
      "subtitles='/tmp/s.srt'"
    )
    expect(buildSubtitleFilterArg('/tmp/s.srt', 'viral-9-16')).toContain(
      "force_style='Fontsize=26"
    )
    expect(buildSubtitleFilterArg('/tmp/s.srt', 'comic')).toContain(
      'Fontsize=24'
    )
    expect(buildSubtitleFilterArg('/tmp/s.srt', 'minimal')).toContain(
      'Fontsize=17'
    )
  })
})
