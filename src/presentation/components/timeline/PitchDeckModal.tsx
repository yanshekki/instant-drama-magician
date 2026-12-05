/**
 * LTX / StudioBinder style Interactive Showrunner Pitch Deck & Call-Sheet Exporter Modal.
 */
import { useTranslation } from 'react-i18next'
import {
  formatCinemaRigBadge,
  formatSmpteTimecode,
  readShotStudioMeta
} from '../../../domain/cinemaRig'
import { COLOR_LUT_CATALOG } from '../../../domain/colorGrading'
import {
  buildPitchDeckHtml,
  type PitchDeckInput
} from '../../../domain/pitchDeckHtml'
import { Button } from '../ui'

export interface PitchDeckModalProps {
  open: boolean
  data: PitchDeckInput
  onClose: () => void
}

export function PitchDeckModal({
  open,
  data,
  onClose
}: PitchDeckModalProps): JSX.Element | null {
  const { t } = useTranslation()
  if (!open) return null

  const lut = COLOR_LUT_CATALOG[data.colorLut]

  const handleDownloadHtml = (): void => {
    const html = buildPitchDeckHtml(data)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const safe =
      data.storyTitle.replace(/[^a-zA-Z0-9\u4e00-\u9fff_-]+/g, '_').slice(0, 40) ||
      'pitch_deck'
    a.download = `${safe}_pitch_deck.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div
      data-testid="pitch-deck-modal"
      className="fixed inset-0 z-[91] flex items-center justify-center bg-overlay/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t('pitch.modalTitle', { defaultValue: '劇組招商提案書與分鏡通告單' })}
      onClick={onClose}
    >
      <div
        className="idm-darkroom-glass flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-ink-700/85 bg-ink-950/95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="idm-film-sprocket w-full" />
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-800/85 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-gradient-to-r from-brand-600 to-mint-500 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                PITCH DECK
              </span>
              <h2 className="text-base font-semibold text-ink-50">
                {t('pitch.modalTitle', {
                  defaultValue: '劇組招商提案書與分鏡通告單'
                })}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-ink-400">
              {t('pitch.modalHint', {
                defaultValue:
                  '自動彙整專案視覺聖經、色彩基因色票、演員陣容與光學分鏡表，可匯出獨立互動 HTML 提案檔發送予客戶或團隊。'
              })}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={handleDownloadHtml}
              className="!h-9 !text-xs"
            >
              {t('pitch.downloadHtmlBtn', {
                defaultValue: '⬇ 匯出獨立 HTML 提案包'
              })}
            </Button>
            <Button variant="ghost" onClick={onClose} className="!h-9 !text-xs">
              {t('common.close', { defaultValue: '關閉' })}
            </Button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Hero Card */}
          <div className="rounded-2xl border border-mint-400/35 bg-gradient-to-br from-brand-950/85 via-ink-950 to-mint-950/40 p-5">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="rounded-full border border-mint-400/45 bg-mint-500/15 px-2.5 py-0.5 font-semibold text-mint-200">
                {data.aspectRatio}
              </span>
              <span className="rounded-full border border-ink-700 bg-ink-900 px-2.5 py-0.5 font-mono text-ink-300">
                {data.totalDurationSec.toFixed(1)}s · {data.shots.length} Shots
              </span>
              <div className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/40 px-2 py-0.5">
                {lut.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <h3 className="mt-2 text-xl font-extrabold tracking-tight text-ink-50">
              {data.storyTitle}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-ink-300">
              {data.styleNote || 'Cinematic visual bible & storyboard call-sheet.'}
            </p>
          </div>

          {/* Cast Summary */}
          {data.characters.length > 0 ? (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-mint-300">
                {t('pitch.castHeading', { defaultValue: '主演角色陣容 (Cast Bible)' })}
              </h4>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                {data.characters.map((c) => (
                  <div
                    key={c.name}
                    className="rounded-xl border border-ink-800 bg-ink-900/60 p-3"
                  >
                    <div className="text-xs font-bold text-ink-50">
                      👤 {c.name}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-ink-400">
                      {c.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Shot Table */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-mint-300">
              {t('pitch.shotsHeading', {
                defaultValue: '分鏡拍攝通告單 (Master Shot List)'
              })}
            </h4>
            <div className="mt-2 overflow-x-auto rounded-xl border border-ink-800/90">
              <table className="w-full text-left text-xs">
                <thead className="bg-ink-900/80 text-[10px] uppercase text-ink-400">
                  <tr>
                    <th className="px-3 py-2">Shot</th>
                    <th className="px-3 py-2">SMPTE</th>
                    <th className="px-3 py-2">Cast / Scene</th>
                    <th className="px-3 py-2">Optical Rig</th>
                    <th className="px-3 py-2">Dialogue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-800/60 bg-ink-950/60">
                  {data.shots.map((sh, i) => {
                    const rig = readShotStudioMeta(sh.beatContentJson).cinemaRig
                    return (
                      <tr key={i}>
                        <td className="px-3 py-2 font-mono text-mint-300">
                          #{String(i + 1).padStart(2, '0')}
                        </td>
                        <td className="px-3 py-2 font-mono text-ink-400">
                          {formatSmpteTimecode(sh.startTime)}
                        </td>
                        <td className="px-3 py-2 text-ink-200">
                          {sh.characterName || '—'} · {sh.sceneTitle || '—'}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-brand-200">
                          {rig ? formatCinemaRigBadge(rig) : 'Standard'}
                        </td>
                        <td className="px-3 py-2 text-ink-100">
                          {sh.dialogue || '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
