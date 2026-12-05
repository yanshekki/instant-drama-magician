/**
 * Glowing Emotional Tension & Golden 3-Seconds Hook Curve Panel
 * + Built-in Procedural SFX Audition Bar.
 */
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  SFX_CUE_CATALOG,
  SFX_CUE_IDS,
  synthesizeSfxWavBytes,
  type SfxCueId,
  type StoryPacingReport
} from '../../../domain/pacingAndSfx'

export interface PacingCurvePanelProps {
  report: StoryPacingReport
  onSelectShot?: (shotNumber: number, entryId: string) => void
}

export function PacingCurvePanel({
  report,
  onSelectShot
}: PacingCurvePanelProps): JSX.Element | null {
  const { t } = useTranslation()
  const [playingSfx, setPlayingSfx] = useState<SfxCueId | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  if (report.points.length === 0) return null

  const handleAuditionSfx = async (cueId: SfxCueId): Promise<void> => {
    if (playingSfx === cueId && audioRef.current) {
      audioRef.current.pause()
      setPlayingSfx(null)
      return
    }
    try {
      const wavBytes = synthesizeSfxWavBytes(cueId, 2.0)
      const blob = new Blob([wavBytes.buffer as ArrayBuffer], {
        type: 'audio/wav'
      })
      const url = URL.createObjectURL(blob)
      if (audioRef.current) {
        audioRef.current.pause()
      }
      const audio = new Audio(url)
      audioRef.current = audio
      setPlayingSfx(cueId)
      audio.onended = () => {
        setPlayingSfx(null)
        URL.revokeObjectURL(url)
      }
      await audio.play()
    } catch {
      setPlayingSfx(null)
    }
  }

  // Build smooth SVG polyline/area coordinates
  const width = 640
  const height = 84
  const padX = 24
  const padY = 12
  const n = report.points.length
  const coords = report.points.map((pt, i) => {
    const x =
      n === 1 ? width / 2 : padX + (i / (n - 1)) * (width - padX * 2)
    const y =
      height - padY - (pt.tension / 100) * (height - padY * 2)
    return { ...pt, x, y }
  })

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ')
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1]!.x.toFixed(1)} ${height} L ${coords[0]!.x.toFixed(1)} ${height} Z`
      : ''

  return (
    <section
      data-testid="pacing-curve-panel"
      className="idm-darkroom-glass rounded-2xl border border-ink-800/85 bg-ink-950/75 px-4 py-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-mint-500/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-mint-300">
            HOOK & TENSION
          </span>
          <span className="text-xs font-semibold text-ink-100">
            {t('pacing.panelTitle', {
              defaultValue: '黃金三秒開局診斷 & 全集情緒張力流光曲線'
            })}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={`rounded-full border px-2.5 py-0.5 font-semibold ${
              report.hookScore >= 65
                ? 'border-mint-400/50 bg-mint-500/15 text-mint-200'
                : 'border-amber-400/50 bg-amber-500/15 text-amber-200'
            }`}
          >
            🔥 {t('pacing.hookBadge', { defaultValue: '黃金前3秒' })}:{' '}
            {report.hookScore}
          </span>
          <span className="rounded-full border border-brand-400/40 bg-brand-950/50 px-2.5 py-0.5 font-semibold text-brand-200">
            ⚡ {t('pacing.cliffhangerBadge', { defaultValue: '尾鏡懸念' })}:{' '}
            {report.cliffhangerScore}
          </span>
          <span className="text-ink-400">
            {report.verdict === 'needs-hook'
              ? t('pacing.verdictNeedsHook', {
                  defaultValue: '建議：首鏡可加入急推變焦或重低音強化前3秒留存'
                })
              : report.verdict === 'needs-climax'
                ? t('pacing.verdictNeedsClimax', {
                    defaultValue: '建議：中後段可加入衝突對白或驚悚拉升音效推高高潮'
                  })
                : t('pacing.verdictStrong', {
                    defaultValue: '節奏極佳：開局吸睛且張力曲線層次分明 ✓'
                  })}
          </span>
        </div>
      </div>

      {/* Glowing SVG Tension Sparkline */}
      <div className="mt-2 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-20 w-full min-w-[360px] overflow-visible"
        >
          <defs>
            <linearGradient id="idmTensionGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="50%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#00fed9" />
            </linearGradient>
            <linearGradient id="idmTensionFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00fed9" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {areaPath ? <path d={areaPath} fill="url(#idmTensionFill)" /> : null}
          <path
            d={linePath}
            fill="none"
            stroke="url(#idmTensionGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {coords.map((c) => (
            <g
              key={c.entryId}
              className="cursor-pointer"
              onClick={() => onSelectShot?.(c.shotNumber, c.entryId)}
            >
              <circle
                cx={c.x}
                cy={c.y}
                r="5"
                fill="#050810"
                stroke="#00fed9"
                strokeWidth="2"
              />
              <text
                x={c.x}
                y={height - 1}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9"
                fontFamily="monospace"
              >
                #{String(c.shotNumber).padStart(2, '0')}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Quick Audition Bar for Built-in Procedural Cinema SFX */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-ink-800/75 pt-2.5">
        <span className="mr-1 text-[11px] font-medium text-ink-400">
          {t('sfx.auditionBarLabel', {
            defaultValue: '內建卡點音效試聽（可在分鏡卡直接掛載並烤入成片）：'
          })}
        </span>
        {SFX_CUE_IDS.map((id) => {
          const meta = SFX_CUE_CATALOG[id]
          const isPlaying = playingSfx === id
          return (
            <button
              key={id}
              type="button"
              data-testid={`audition-sfx-${id}`}
              onClick={() => void handleAuditionSfx(id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition ${
                isPlaying
                  ? 'border-mint-400 bg-mint-500/20 text-mint-200'
                  : 'border-ink-700/80 bg-ink-900/70 text-ink-300 hover:border-mint-400/50 hover:text-ink-50'
              }`}
            >
              <span>{meta.icon}</span>
              <span>{t(meta.labelKey, { defaultValue: meta.defaultLabel })}</span>
              {isPlaying ? (
                <span className="inline-flex h-2.5 items-end gap-0.5">
                  <span className="idm-eq-bar h-full w-0.5 bg-mint-300" />
                  <span className="idm-eq-bar h-full w-0.5 bg-mint-300" />
                  <span className="idm-eq-bar h-full w-0.5 bg-mint-300" />
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </section>
  )
}
