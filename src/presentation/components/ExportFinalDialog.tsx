/**
 * Modal: confirm export options once, then run final film export
 * (with Cinema LUT Color Grading, 35mm Film Grain, Viral Subtitles, & Procedural SFX bake-in).
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  COLOR_LUT_CATALOG,
  COLOR_LUT_IDS,
  FILM_GRAIN_LEVELS,
  type ColorLutId,
  type FilmGrainLevel
} from '../../domain/colorGrading'
import {
  defaultExportFinalOptions,
  type ExportAspectOverride,
  type ExportFinalOptions,
  type ExportProfile,
  type SubtitleStylePreset
} from '../../domain/exportOptions'
import { canUse } from '../lib/webCapability'
import { Button, Input, Label, Select } from './ui'

export function ExportFinalDialog({
  open,
  initial,
  busy,
  onCancel,
  onConfirm
}: {
  open: boolean
  initial?: Partial<ExportFinalOptions> | null
  busy?: boolean
  onCancel: () => void
  onConfirm: (opts: ExportFinalOptions) => void
}): JSX.Element | null {
  const { t } = useTranslation()
  const [opts, setOpts] = useState<ExportFinalOptions>(() =>
    defaultExportFinalOptions(initial)
  )

  useEffect(() => {
    if (open) setOpts(defaultExportFinalOptions(initial))
  }, [open, initial])

  if (!open) return null

  const patch = <K extends keyof ExportFinalOptions>(
    key: K,
    value: ExportFinalOptions[K]
  ): void => {
    setOpts((o) => ({ ...o, [key]: value }))
  }

  const applyQuickPack = (pack: 'shorts-9-16' | 'cinema-16-9'): void => {
    if (pack === 'shorts-9-16') {
      setOpts((o) => ({
        ...o,
        aspectOverride: '9:16',
        burnSubtitles: true,
        subtitleStyle: 'viral-9-16',
        bakeShotSfx: true
      }))
    } else {
      setOpts((o) => ({
        ...o,
        aspectOverride: '16:9',
        burnSubtitles: true,
        subtitleStyle: 'classic',
        colorLut: o.colorLut === 'none' ? 'kodak-2383' : o.colorLut,
        filmGrain: o.filmGrain === 'none' ? 'subtle' : o.filmGrain,
        bakeShotSfx: true
      }))
    }
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-overlay/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t('export.dialogTitle')}
    >
      <div className="idm-darkroom-glass flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-ink-700/80 bg-ink-950/95">
        <div className="idm-film-sprocket w-full" />
        <div className="border-b border-ink-800/80 px-5 py-4">
          <h2 className="text-base font-semibold text-ink-50">
            {t('export.dialogTitle')}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-400">
            {t('export.dialogHint')}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => applyQuickPack('shorts-9-16')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                opts.aspectOverride === '9:16' &&
                opts.subtitleStyle === 'viral-9-16'
                  ? 'border-mint-400/60 bg-mint-500/15 text-mint-200'
                  : 'border-ink-700/80 bg-ink-900/70 text-ink-300 hover:border-mint-400/40 hover:text-ink-100'
              }`}
            >
              {t('export.quickPack916', {
                defaultValue: '📱 9:16 直向短劇包（醒目字幕）'
              })}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => applyQuickPack('cinema-16-9')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                opts.aspectOverride === '16:9' &&
                opts.subtitleStyle === 'classic'
                  ? 'border-brand-400/60 bg-brand-500/15 text-brand-200'
                  : 'border-ink-700/80 bg-ink-900/70 text-ink-300 hover:border-brand-400/40 hover:text-ink-100'
              }`}
            >
              {t('export.quickPack169', {
                defaultValue: '🎬 16:9 橫向電影包（菲林調色）'
              })}
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t('settings.exportProfile')}</Label>
              <Select
                value={opts.exportProfile}
                disabled={busy}
                onChange={(e) =>
                  patch('exportProfile', e.target.value as ExportProfile)
                }
              >
                <option value="balanced">
                  {t('settings.exportProfileBalanced')}
                </option>
                <option value="fast">{t('settings.exportProfileFast')}</option>
              </Select>
            </div>
            <div>
              <Label>
                {t('export.aspectOverrideLabel', {
                  defaultValue: '輸出畫幅'
                })}
              </Label>
              <Select
                value={opts.aspectOverride ?? 'keep'}
                disabled={busy}
                onChange={(e) =>
                  patch(
                    'aspectOverride',
                    e.target.value as ExportAspectOverride
                  )
                }
              >
                <option value="keep">
                  {t('export.aspectKeep', {
                    defaultValue: '跟隨專案設定'
                  })}
                </option>
                <option value="9:16">9:16 Reels / Shorts / 抖音</option>
                <option value="16:9">16:9 YouTube / Cinema</option>
              </Select>
            </div>
          </div>

          {/* Cinema Color Grading LUT + 35mm Film Grain Bake-In */}
          <div className="grid gap-3 rounded-xl border border-ink-800/80 bg-ink-900/40 p-3 sm:grid-cols-2">
            <div>
              <Label>
                {t('lut.exportLabel', { defaultValue: '電影調色 LUT（烤入成片）' })}
              </Label>
              <Select
                value={opts.colorLut ?? 'none'}
                disabled={busy}
                onChange={(e) =>
                  patch('colorLut', e.target.value as ColorLutId)
                }
              >
                {COLOR_LUT_IDS.map((id) => (
                  <option key={id} value={id}>
                    {t(COLOR_LUT_CATALOG[id].labelKey, {
                      defaultValue: COLOR_LUT_CATALOG[id].defaultLabel
                    })}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>
                {t('lut.grainLabel', { defaultValue: '35mm 底片顆粒質感' })}
              </Label>
              <Select
                value={opts.filmGrain ?? 'none'}
                disabled={busy}
                onChange={(e) =>
                  patch('filmGrain', e.target.value as FilmGrainLevel)
                }
              >
                {FILM_GRAIN_LEVELS.map((g) => (
                  <option key={g} value={g}>
                    {t(`lut.grain.${g}`, {
                      defaultValue:
                        g === 'none'
                          ? '無顆粒'
                          : g === 'subtle'
                            ? '細膩微粒'
                            : '35mm 菲林感'
                    })}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-2.5 rounded-xl border border-ink-800/80 bg-ink-900/40 p-3">
            <label className="flex items-center gap-2 text-sm text-ink-200">
              <input
                type="checkbox"
                disabled={busy}
                checked={opts.burnSubtitles}
                onChange={(e) => patch('burnSubtitles', e.target.checked)}
              />
              {t('settings.burnSubtitles')}
            </label>
            {opts.burnSubtitles ? (
              <div>
                <Label>
                  {t('export.subtitleStyleLabel', {
                    defaultValue: '字幕視覺風格'
                  })}
                </Label>
                <Select
                  value={opts.subtitleStyle ?? 'classic'}
                  disabled={busy}
                  onChange={(e) =>
                    patch(
                      'subtitleStyle',
                      e.target.value as SubtitleStylePreset
                    )
                  }
                >
                  <option value="classic">
                    {t('export.subtitleStyle.classic', {
                      defaultValue: '經典電影底欄（預設白字）'
                    })}
                  </option>
                  <option value="viral-9-16">
                    {t('export.subtitleStyle.viral916', {
                      defaultValue: '直向短劇醒目描邊字（高對比黃字）'
                    })}
                  </option>
                  <option value="comic">
                    {t('export.subtitleStyle.comic', {
                      defaultValue: '漫劇動感字幕（加粗立體陰影）'
                    })}
                  </option>
                  <option value="minimal">
                    {t('export.subtitleStyle.minimal', {
                      defaultValue: '極簡文藝細字（低干擾底欄）'
                    })}
                  </option>
                </Select>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm text-ink-200">
              <input
                type="checkbox"
                disabled={busy}
                checked={opts.bakeShotSfx !== false}
                onChange={(e) => patch('bakeShotSfx', e.target.checked)}
              />
              {t('sfx.bakeExportToggle', {
                defaultValue: '混入分鏡卡點環境音效 (Foley & SFX)'
              })}
            </label>
            <label className="flex items-center gap-2 text-sm text-ink-200">
              <input
                type="checkbox"
                disabled={busy}
                checked={opts.includeSilentAudio}
                onChange={(e) => patch('includeSilentAudio', e.target.checked)}
              />
              {t('settings.includeSilentAudio')}
            </label>
            {canUse('openExportFolder') ? (
              <label className="flex items-center gap-2 text-sm text-ink-200">
                <input
                  type="checkbox"
                  disabled={busy}
                  checked={opts.openExportFolder}
                  onChange={(e) => patch('openExportFolder', e.target.checked)}
                />
                {t('settings.openExportFolder')}
              </label>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{t('settings.bgmVolume')}</Label>
              <Input
                type="number"
                min={0}
                max={1}
                step={0.05}
                disabled={busy}
                value={opts.bgmVolume}
                onChange={(e) =>
                  patch('bgmVolume', Number(e.target.value) || 0)
                }
              />
            </div>
            <div>
              <Label>{t('settings.dialogueVolume')}</Label>
              <Input
                type="number"
                min={0}
                max={1}
                step={0.05}
                disabled={busy}
                value={opts.dialogueVolume}
                onChange={(e) =>
                  patch('dialogueVolume', Number(e.target.value) || 0)
                }
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-ink-800/80 bg-ink-900/40 px-5 py-3">
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            loading={busy}
            onClick={() => onConfirm(defaultExportFinalOptions(opts))}
          >
            {busy ? t('common.exporting') : t('export.confirmExport')}
          </Button>
        </div>
      </div>
    </div>
  )
}
