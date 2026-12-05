/**
 * Asymmetric Bento Production Readiness HUD for Storyboard & Director Workspace.
 */
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { StoryReadinessMetrics } from '../../domain/storyReadiness'

export interface StoryBentoHudProps {
  metrics: StoryReadinessMetrics
  aspectRatio?: string
  onOpenCopilot?: () => void
  onOpenExport?: () => void
}

export function StoryBentoHud({
  metrics,
  aspectRatio = '16:9',
  onOpenCopilot,
  onOpenExport
}: StoryBentoHudProps): JSX.Element {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const cards = [
    {
      id: 'cast',
      label: t('bento.castLock', { defaultValue: '角色定妝 & 聲線' }),
      value: `${metrics.castFaceLocked}/${metrics.castTotal}`,
      sub: t('bento.voiceBoundSub', {
        count: metrics.castVoiceBound,
        defaultValue: `已綁聲線 ${metrics.castVoiceBound} 人`
      }),
      pct: metrics.castPct,
      onClick: () => navigate('/characters')
    },
    {
      id: 'stills',
      label: t('bento.storyboardStills', { defaultValue: '分鏡關鍵幀' }),
      value: `${metrics.stillsReady}/${metrics.shotsTotal}`,
      sub: `${metrics.stillsPct}% ${t('bento.readyLabel', { defaultValue: '就緒' })}`,
      pct: metrics.stillsPct
    },
    {
      id: 'videos',
      label: t('bento.videoClips', { defaultValue: '動態鏡頭片' }),
      value: `${metrics.videosReady}/${metrics.shotsTotal}`,
      sub: `${metrics.videosPct}% ${t('bento.renderedLabel', { defaultValue: '已出片' })}`,
      pct: metrics.videosPct
    },
    {
      id: 'duration',
      label: t('bento.runtime', { defaultValue: '片長 & 畫幅' }),
      value: `${metrics.totalDurationSec.toFixed(1)}s`,
      sub: `${aspectRatio} · ${metrics.dialogueShots}/${metrics.shotsTotal} ${t('bento.linesLabel', { defaultValue: '句對白' })}`,
      pct: metrics.overallPct
    }
  ]

  return (
    <section
      data-testid="story-bento-hud"
      className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5"
    >
      <div className="relative overflow-hidden rounded-2xl border border-mint-400/35 bg-gradient-to-br from-brand-950/90 via-ink-950/90 to-mint-950/40 p-3.5 shadow-theme-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-mint-300">
            {t('bento.overallTitle', { defaultValue: '成片就緒度' })}
          </span>
          <span className="rounded-full border border-mint-400/40 bg-mint-500/15 px-2 py-0.5 text-[10px] font-bold text-mint-200">
            {aspectRatio}
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="text-2xl font-extrabold tracking-tight text-ink-50">
            {metrics.overallPct}%
          </span>
          <span className="text-[11px] text-ink-400">
            {metrics.shotsTotal} {t('bento.shotsUnit', { defaultValue: '鏡' })}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink-800/80">
          <div
            className="ysk-gradient-bar h-full rounded-full transition-all duration-300"
            style={{ width: `${metrics.overallPct}%` }}
          />
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {onOpenCopilot ? (
            <button
              type="button"
              onClick={onOpenCopilot}
              className="rounded-full border border-mint-400/45 bg-mint-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-mint-200 transition hover:bg-mint-500/25"
            >
              {t('copilot.triggerShort', { defaultValue: '✨ AI 導演拆鏡' })}
            </button>
          ) : null}
          {onOpenExport ? (
            <button
              type="button"
              onClick={onOpenExport}
              className="rounded-full border border-ink-700/80 bg-ink-900/80 px-2.5 py-0.5 text-[10px] font-medium text-ink-200 transition hover:border-brand-400/50 hover:text-ink-50"
            >
              {t('bento.quickExport', { defaultValue: '輸出成片' })}
            </button>
          ) : null}
        </div>
      </div>

      {cards.map((card) => (
        <div
          key={card.id}
          onClick={card.onClick}
          role={card.onClick ? 'button' : undefined}
          tabIndex={card.onClick ? 0 : undefined}
          onKeyDown={
            card.onClick
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') card.onClick?.()
                }
              : undefined
          }
          className={`rounded-2xl border border-ink-800/80 bg-ink-950/70 p-3.5 backdrop-blur-md transition ${
            card.onClick
              ? 'cursor-pointer hover:border-mint-400/40 hover:bg-ink-900/80'
              : ''
          }`}
        >
          <div className="flex items-center justify-between text-[11px] text-ink-400">
            <span>{card.label}</span>
            <span className="font-mono text-[10px] text-ink-500">
              {card.pct}%
            </span>
          </div>
          <div className="mt-1 text-lg font-bold tracking-tight text-ink-50">
            {card.value}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-ink-400">
            {card.sub}
          </div>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-ink-800/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-mint-400 transition-all duration-300"
              style={{ width: `${card.pct}%` }}
            />
          </div>
        </div>
      ))}
    </section>
  )
}
