/**
 * Higgsfield-style Interactive Cinema Camera & Optical Lens Rig Modal.
 * Features live animated SVG camera motion trajectories, focal length pills,
 * f-stop depth-of-field selector, and deterministic optical prompt preview.
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  APERTURE_STOPS,
  CAMERA_BODY_IDS,
  CAMERA_BODY_META,
  CAMERA_MOTION_IDS,
  CAMERA_MOTION_META,
  DEFAULT_CINEMA_RIG,
  FOCAL_LENGTHS_MM,
  compileCinemaRigPrompt,
  formatCinemaRigBadge,
  type ApertureStop,
  type CameraBodyId,
  type CameraMotionId,
  type CinemaRigConfig,
  type FocalLengthMm
} from '../../../domain/cinemaRig'
import { Button, Label } from '../ui'

export interface CinemaRigModalProps {
  open: boolean
  shotLabel: string
  initialRig?: CinemaRigConfig
  onClose: () => void
  onSave: (rig: CinemaRigConfig | null) => void
}

export function CinemaRigModal({
  open,
  shotLabel,
  initialRig,
  onClose,
  onSave
}: CinemaRigModalProps): JSX.Element | null {
  const { t } = useTranslation()
  const [rig, setRig] = useState<CinemaRigConfig>(
    () => initialRig ?? DEFAULT_CINEMA_RIG
  )

  useEffect(() => {
    if (open) {
      setRig(initialRig ?? DEFAULT_CINEMA_RIG)
    }
  }, [open, initialRig])

  if (!open) return null

  const patch = <K extends keyof CinemaRigConfig>(
    key: K,
    value: CinemaRigConfig[K]
  ): void => {
    setRig((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-overlay/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t('rig.modalTitle', {
        defaultValue: '物理攝影機與光學鏡頭控制台'
      })}
      onClick={onClose}
    >
      <div
        className="idm-darkroom-glass flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-ink-700/85 bg-ink-950/95"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="idm-film-sprocket w-full" />
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-800/85 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-gradient-to-r from-brand-600 to-mint-500 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                CINEMA RIG
              </span>
              <h2 className="text-base font-semibold text-ink-50">
                {t('rig.modalTitle', {
                  defaultValue: '物理攝影機與光學鏡頭控制台'
                })}{' '}
                <span className="text-mint-300">· {shotLabel}</span>
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-ink-400">
              {t('rig.modalSubtitle', {
                defaultValue:
                  '精準設定機身感光元件、光學焦段、景深光圈與機械運鏡軌跡，生圖與生片自動注入專業攝影指導語。'
              })}
            </p>
          </div>
          <span className="rounded-full border border-mint-400/45 bg-mint-500/15 px-3 py-1 font-mono text-xs font-semibold text-mint-200">
            🎥 {formatCinemaRigBadge(rig)}
          </span>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* 1. Camera Motion Vector Cards */}
          <div>
            <Label>
              {t('rig.motionSectionLabel', {
                defaultValue: '機械運鏡軌跡（動態向量預覽）'
              })}
            </Label>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {CAMERA_MOTION_IDS.map((mId: CameraMotionId) => {
                const m = CAMERA_MOTION_META[mId]
                const active = rig.motion === mId
                return (
                  <button
                    key={mId}
                    type="button"
                    data-testid={`rig-motion-${mId}`}
                    onClick={() => patch('motion', mId)}
                    className={`group flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition ${
                      active
                        ? 'idm-conic-beam border-mint-400/60 bg-gradient-to-br from-brand-950/90 to-mint-950/50 text-mint-200 shadow-glow-fusion'
                        : 'border-ink-800/85 bg-ink-900/55 text-ink-300 hover:border-ink-600 hover:text-ink-50'
                    }`}
                  >
                    <svg
                      viewBox="0 0 48 42"
                      className="h-9 w-12 overflow-visible"
                      aria-hidden
                    >
                      <rect
                        x="3"
                        y="3"
                        width="42"
                        height="36"
                        rx="6"
                        fill="none"
                        stroke="currentColor"
                        strokeOpacity="0.2"
                        strokeDasharray="2 2"
                      />
                      <path
                        d={m.svgPath}
                        fill="none"
                        stroke={active ? '#00fed9' : 'currentColor'}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="transition-transform duration-300 group-hover:scale-110"
                      />
                    </svg>
                    <span className="text-[11px] font-semibold leading-tight">
                      {t(m.labelKey, { defaultValue: m.defaultLabel })}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 2. Camera Body */}
          <div>
            <Label>
              {t('rig.bodySectionLabel', {
                defaultValue: '電影攝影機身與底片感光規格'
              })}
            </Label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {CAMERA_BODY_IDS.map((bId: CameraBodyId) => {
                const b = CAMERA_BODY_META[bId]
                const active = rig.body === bId
                return (
                  <button
                    key={bId}
                    type="button"
                    onClick={() => patch('body', bId)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                      active
                        ? 'border-mint-400/60 bg-mint-500/15 text-mint-100'
                        : 'border-ink-800/85 bg-ink-900/55 text-ink-300 hover:border-ink-600'
                    }`}
                  >
                    <div className="text-xs font-semibold">
                      {t(b.labelKey, { defaultValue: b.defaultLabel })}
                    </div>
                    <div className="mt-0.5 line-clamp-1 font-mono text-[10px] text-ink-400">
                      {b.promptSpec}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 3. Focal Length + Aperture */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>
                {t('rig.focalSectionLabel', {
                  defaultValue: '光學定焦鏡頭焦段 (Focal Length)'
                })}
              </Label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {FOCAL_LENGTHS_MM.map((mm: FocalLengthMm) => {
                  const active = rig.focalMm === mm
                  return (
                    <button
                      key={mm}
                      type="button"
                      onClick={() => patch('focalMm', mm)}
                      className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold transition ${
                        active
                          ? 'idm-cta-fusion border-transparent text-white'
                          : 'border-ink-700/80 bg-ink-900/70 text-ink-300 hover:border-mint-400/50'
                      }`}
                    >
                      {mm}mm
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <Label>
                {t('rig.apertureSectionLabel', {
                  defaultValue: '光圈與景深虛化 (T-Stop / Bokeh)'
                })}
              </Label>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {APERTURE_STOPS.map((stop: ApertureStop) => {
                  const active = rig.aperture === stop
                  return (
                    <button
                      key={stop}
                      type="button"
                      onClick={() => patch('aperture', stop)}
                      className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold transition ${
                        active
                          ? 'idm-cta-fusion border-transparent text-white'
                          : 'border-ink-700/80 bg-ink-900/70 text-ink-300 hover:border-mint-400/50'
                      }`}
                    >
                      {stop}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Compiled Optical Prompt Preview */}
          <div className="rounded-xl border border-ink-800/90 bg-ink-900/65 p-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-mint-300">
              {t('rig.compiledPreviewLabel', {
                defaultValue: '自動編譯光學指導語預覽'
              })}
            </div>
            <p className="mt-1 font-mono text-[11px] leading-relaxed text-ink-300">
              {compileCinemaRigPrompt(rig)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink-800/85 bg-ink-900/50 px-5 py-3">
          {initialRig ? (
            <Button
              variant="ghost"
              onClick={() => onSave(null)}
              className="!h-9 !text-xs text-rose-300 hover:text-rose-200"
            >
              {t('rig.clearBtn', { defaultValue: '清除機位鎖定' })}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose} className="!h-9 !text-xs">
              {t('common.cancel')}
            </Button>
            <Button
              onClick={() => onSave(rig)}
              className="!h-9 !text-xs"
            >
              {t('rig.applyBtn', { defaultValue: '✓ 鎖定此鏡攝影機參數' })}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
