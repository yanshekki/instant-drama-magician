/**
 * Full-Screen Animatic Screening Room (全屏動態預演試片室)
 * + 9:16 TikTok/Reels/Shorts Safe-Zone Simulator, Rule-of-Thirds Grid,
 *   2.39:1 Anamorphic Scope Bars, Live Color LUT Preview, TTS + Procedural SFX playback.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { resolveBeatSpeakerVoice } from '../../../domain/characterVoice'
import {
  formatCinemaRigBadge,
  formatSmpteTimecode,
  readShotStudioMeta
} from '../../../domain/cinemaRig'
import {
  COLOR_LUT_CATALOG,
  type ColorLutId,
  type FilmGrainLevel
} from '../../../domain/colorGrading'
import {
  isSfxCueId,
  SFX_CUE_CATALOG,
  synthesizeSfxWavBytes
} from '../../../domain/pacingAndSfx'
import { getApi } from '../../../lib/api'
import { LocalMediaImage } from '../LocalMediaImage'
import { Button } from '../ui'

export interface AnimaticShotItem {
  id: string
  startTime: number
  endTime: number
  dialogue?: string | null
  beatContentJson?: string | null
  mediaPath?: string | null
  mediaStatus?: string | null
  stillPath?: string | null
  characterId?: string | null
  characterIds?: string[] | null
  characterName?: string
  sceneTitle?: string
}

export interface AnimaticScreeningModalProps {
  open: boolean
  storyTitle: string
  aspectRatio?: string
  colorLut: ColorLutId
  filmGrain: FilmGrainLevel
  shots: AnimaticShotItem[]
  characters: ReadonlyArray<{
    id: string
    name?: string
    profileJson?: string | null
  }>
  onClose: () => void
}

export function AnimaticScreeningModal({
  open,
  storyTitle,
  aspectRatio = '9:16',
  colorLut,
  filmGrain,
  shots,
  characters,
  onClose
}: AnimaticScreeningModalProps): JSX.Element | null {
  const { t } = useTranslation()
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [voiceOn, setVoiceOn] = useState(true)
  const [safeZone916, setSafeZone916] = useState(aspectRatio === '9:16')
  const [gridOn, setGridOn] = useState(false)
  const [scopeBars, setScopeBars] = useState(false)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)

  const voiceAudioRef = useRef<HTMLAudioElement | null>(null)
  const sfxAudioRef = useRef<HTMLAudioElement | null>(null)

  const currentShot = shots[idx] ?? shots[0] ?? null
  const lutSpec = COLOR_LUT_CATALOG[colorLut]

  useEffect(() => {
    if (!open) return
    setIdx(0)
    setPlaying(true)
    setSafeZone916(aspectRatio === '9:16')
  }, [open, aspectRatio])

  // Resolve video URL if shot has READY video
  useEffect(() => {
    let cancelled = false
    setVideoUrl(null)
    if (
      !open ||
      !currentShot?.mediaPath ||
      currentShot.mediaStatus !== 'READY'
    ) {
      return
    }
    void getApi()
      .media.toPreviewUrl(currentShot.mediaPath)
      .then((r) => {
        if (!cancelled) setVideoUrl(r.url)
      })
      .catch(() => {
        if (!cancelled) setVideoUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [open, currentShot?.id, currentShot?.mediaPath, currentShot?.mediaStatus])

  // Auto-advance timer + live TTS & Procedural SFX trigger per shot
  useEffect(() => {
    if (!open || !playing || !currentShot) return
    let cancelled = false
    const durSec = Math.max(
      1.5,
      Number(currentShot.endTime) - Number(currentShot.startTime) || 4
    )

    // Play procedural SFX if attached
    const meta = readShotStudioMeta(currentShot.beatContentJson)
    if (isSfxCueId(meta.sfxCueId)) {
      try {
        const wav = synthesizeSfxWavBytes(meta.sfxCueId, Math.min(4, durSec))
        const blob = new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' })
        const url = URL.createObjectURL(blob)
        const sfxAudio = new Audio(url)
        sfxAudio.volume = 0.55
        sfxAudioRef.current = sfxAudio
        sfxAudio.onended = () => URL.revokeObjectURL(url)
        void sfxAudio.play().catch(() => undefined)
      } catch {
        /* ignore */
      }
    }

    // Play TTS dialogue if enabled
    const spoken = (currentShot.dialogue ?? '').trim()
    if (voiceOn && spoken) {
      const speaker = resolveBeatSpeakerVoice({
        characterId: currentShot.characterId,
        characterIds: currentShot.characterIds,
        characters
      })
      void getApi()
        .media.previewTts({
          text: spoken,
          provider: speaker.provider,
          voiceId: speaker.voiceId,
          model: speaker.model,
          speed: speaker.speed,
          emotion: speaker.emotion
        })
        .then((res) => getApi().media.toPreviewUrl(res.filePath))
        .then((prev) => {
          if (cancelled) return
          const a = new Audio(prev.url)
          voiceAudioRef.current = a
          void a.play().catch(() => undefined)
        })
        .catch(() => undefined)
    }

    const timer = setTimeout(() => {
      if (cancelled) return
      if (idx + 1 < shots.length) {
        setIdx((i) => i + 1)
      } else {
        setPlaying(false)
      }
    }, durSec * 1000)

    return () => {
      cancelled = true
      clearTimeout(timer)
      voiceAudioRef.current?.pause()
      sfxAudioRef.current?.pause()
    }
  }, [open, playing, idx, currentShot, voiceOn, characters, shots.length])

  const shotMeta = useMemo(
    () => readShotStudioMeta(currentShot?.beatContentJson),
    [currentShot?.beatContentJson]
  )

  if (!open || !currentShot) return null

  const isVertical = aspectRatio === '9:16' || safeZone916

  return (
    <div
      data-testid="animatic-screening-modal"
      className="fixed inset-0 z-[92] flex flex-col bg-[#03050a]/95 backdrop-blur-2xl"
      role="dialog"
      aria-modal="true"
      aria-label={t('screening.modalTitle', {
        defaultValue: '全屏動態預演試片室'
      })}
    >
      {/* Ambient Breathing Cinema Backlight */}
      <div
        className="idm-ambient-glow pointer-events-none absolute left-1/2 top-1/2 h-[56vh] w-[56vw] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[120px]"
        style={{ backgroundColor: `${lutSpec.ambientHex}26` }}
      />

      {/* Top Darkroom Control Bar */}
      <header className="idm-darkroom-glass relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/55 px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-gradient-to-r from-brand-600 to-mint-500 px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
            SCREENING ROOM
          </span>
          <h2 className="text-sm font-semibold text-white">{storyTitle}</h2>
          <span className="idm-smpte-code rounded-md border border-white/15 bg-black/70 px-2 py-0.5 font-mono text-xs text-mint-300">
            {formatSmpteTimecode(currentShot.startTime)}
          </span>
          {playing ? (
            <span className="inline-flex h-3 items-end gap-0.5">
              <span className="idm-eq-bar h-full w-0.5 bg-mint-400" />
              <span className="idm-eq-bar h-full w-0.5 bg-brand-400" />
              <span className="idm-eq-bar h-full w-0.5 bg-mint-300" />
              <span className="idm-eq-bar h-full w-0.5 bg-mint-400" />
            </span>
          ) : null}
        </div>

        {/* Viewfinder HUD Toggles */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="toggle-safezone-916"
            onClick={() => setSafeZone916((v) => !v)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              safeZone916
                ? 'border-mint-400/70 bg-mint-500/20 text-mint-200'
                : 'border-white/15 bg-white/5 text-ink-300 hover:text-white'
            }`}
          >
            {t('screening.safeZone916', { defaultValue: '📱 9:16 平台安全框' })}
          </button>
          <button
            type="button"
            data-testid="toggle-thirds-grid"
            onClick={() => setGridOn((v) => !v)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              gridOn
                ? 'border-mint-400/70 bg-mint-500/20 text-mint-200'
                : 'border-white/15 bg-white/5 text-ink-300 hover:text-white'
            }`}
          >
            {t('screening.thirdsGrid', { defaultValue: '📐 三分法網格' })}
          </button>
          <button
            type="button"
            data-testid="toggle-scope-bars"
            onClick={() => setScopeBars((v) => !v)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              scopeBars
                ? 'border-mint-400/70 bg-mint-500/20 text-mint-200'
                : 'border-white/15 bg-white/5 text-ink-300 hover:text-white'
            }`}
          >
            {t('screening.scopeBars', { defaultValue: '🎬 2.39:1 遮幅' })}
          </button>
          <button
            type="button"
            onClick={() => setVoiceOn((v) => !v)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
              voiceOn
                ? 'border-brand-400/70 bg-brand-500/20 text-brand-200'
                : 'border-white/15 bg-white/5 text-ink-400'
            }`}
          >
            {voiceOn ? '🔊 配音開' : '🔇 配音關'}
          </button>
          <Button variant="ghost" onClick={onClose} className="!h-8 !text-xs">
            {t('common.close', { defaultValue: '關閉' })}
          </Button>
        </div>
      </header>

      {/* Main Theater Viewport */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center p-4">
        <div
          className={`relative overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl transition-all duration-300 ${
            isVertical
              ? 'aspect-[9/16] h-full max-h-[72vh]'
              : 'aspect-video w-full max-w-4xl'
          }`}
        >
          {/* Visual Media with Live LUT Filter + Ken Burns Motion */}
          <div
            key={currentShot.id}
            style={{
              filter: lutSpec.cssFilter !== 'none' ? lutSpec.cssFilter : undefined
            }}
            className={`h-full w-full transition-transform duration-[4500ms] ease-out ${
              playing && !videoUrl ? 'scale-105' : 'scale-100'
            }`}
          >
            {videoUrl ? (
              <video
                src={videoUrl}
                autoPlay={playing}
                muted={false}
                playsInline
                className="h-full w-full object-cover"
              />
            ) : currentShot.stillPath ? (
              <LocalMediaImage
                filePath={currentShot.stillPath}
                alt={`Shot ${idx + 1}`}
                variant="fill"
                maxHeightClass="h-full max-h-none"
                objectFit="cover"
                showActions={false}
                className="h-full w-full border-0 rounded-none"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-ink-950 via-brand-950/40 to-black p-6 text-center">
                <span className="font-mono text-xs text-mint-300">
                  SHOT #{String(idx + 1).padStart(2, '0')}
                </span>
                <p className="max-w-md text-sm font-medium text-ink-200">
                  {currentShot.dialogue || '（純視覺動作鏡頭）'}
                </p>
              </div>
            )}
          </div>

          {/* Optional 35mm Film Grain Overlay */}
          {filmGrain !== 'none' ? (
            <div
              className="pointer-events-none absolute inset-0 mix-blend-overlay"
              style={{
                opacity: filmGrain === 'classic-35mm' ? 0.22 : 0.1,
                backgroundImage:
                  'radial-gradient(rgba(255,255,255,0.35) 1px, transparent 0)',
                backgroundSize: '3px 3px'
              }}
            />
          ) : null}

          {/* 2.39:1 Anamorphic Letterbox Bars */}
          {scopeBars ? (
            <>
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[12%] bg-black" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[12%] bg-black" />
            </>
          ) : null}

          {/* Rule of Thirds Grid + Center Reticle */}
          {gridOn ? (
            <div
              data-testid="thirds-grid-overlay"
              className="pointer-events-none absolute inset-0"
            >
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/25" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/25" />
              <div className="absolute inset-x-0 top-1/3 h-px bg-white/25" />
              <div className="absolute inset-x-0 top-2/3 h-px bg-white/25" />
              <div className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-mint-300/60" />
            </div>
          ) : null}

          {/* 9:16 TikTok / Reels / Shorts Mobile UI Safe-Zone Overlay */}
          {safeZone916 ? (
            <div
              data-testid="safezone-916-overlay"
              className="pointer-events-none absolute inset-0"
            >
              {/* Top status bar safe boundary */}
              <div className="absolute inset-x-0 top-0 flex items-center justify-between border-b border-dashed border-amber-400/50 bg-black/35 px-3 py-1.5 text-[9px] font-mono text-amber-200">
                <span>9:16 TOP SAFE ZONE</span>
                <span>Reels · TikTok · Shorts</span>
              </div>
              {/* Right-side social action icons obstruction zone */}
              <div className="absolute bottom-24 right-2 flex w-11 flex-col items-center gap-3 rounded-xl border border-dashed border-rose-400/55 bg-rose-950/30 py-3 text-[10px] text-rose-200">
                <span>👤</span>
                <span>♥</span>
                <span>💬</span>
                <span>↗</span>
              </div>
              {/* Bottom caption & progress bar obstruction zone */}
              <div className="absolute inset-x-0 bottom-0 h-20 border-t border-dashed border-rose-400/55 bg-rose-950/30 px-3 pt-1.5 text-[9px] font-mono text-rose-200">
                BOTTOM CAPTION OBSTRUCTION ZONE（字幕請保持在此線上方）
              </div>
            </div>
          ) : null}

          {/* Top-left Optical Rig & SFX Telemetry HUD */}
          <div className="pointer-events-none absolute left-3 top-9 flex flex-wrap gap-1.5">
            {shotMeta.cinemaRig ? (
              <span className="rounded-md bg-black/65 px-2 py-0.5 font-mono text-[10px] text-mint-300 backdrop-blur-sm">
                🎥 {formatCinemaRigBadge(shotMeta.cinemaRig)}
              </span>
            ) : null}
            {isSfxCueId(shotMeta.sfxCueId) ? (
              <span className="rounded-md bg-black/65 px-2 py-0.5 text-[10px] text-amber-200 backdrop-blur-sm">
                {SFX_CUE_CATALOG[shotMeta.sfxCueId].icon}{' '}
                {SFX_CUE_CATALOG[shotMeta.sfxCueId].defaultLabel}
              </span>
            ) : null}
          </div>

          {/* Live Burned-In Subtitle Preview */}
          {currentShot.dialogue?.trim() ? (
            <div
              className={`pointer-events-none absolute inset-x-4 text-center ${
                safeZone916 ? 'bottom-24' : 'bottom-6'
              }`}
            >
              <span
                className={`inline-block rounded-lg px-3 py-1 font-bold leading-snug ${
                  isVertical
                    ? 'bg-black/65 text-sm text-amber-300 shadow-[0_2px_8px_rgba(0,0,0,0.95)]'
                    : 'bg-black/70 text-sm text-white'
                }`}
              >
                {currentShot.dialogue}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Bottom Transport & Shot Strip Scrubber */}
      <footer className="idm-darkroom-glass relative z-10 border-t border-white/10 bg-black/65 px-5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setPlaying((p) => !p)}
              className="!h-8 !px-3.5 !text-xs"
            >
              {playing
                ? t('screening.pauseBtn', { defaultValue: '⏸ 暫停預演' })
                : t('screening.playBtn', { defaultValue: '▶ 繼續預演' })}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setIdx(0)
                setPlaying(true)
              }}
              className="!h-8 !px-3 !text-xs"
            >
              {t('screening.restartBtn', { defaultValue: '↺ 從頭播放' })}
            </Button>
          </div>

          <div className="flex flex-1 gap-1.5 overflow-x-auto py-0.5">
            {shots.map((sh, i) => (
              <button
                key={sh.id}
                type="button"
                onClick={() => {
                  setIdx(i)
                  setPlaying(false)
                }}
                className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                  i === idx
                    ? 'border-mint-400 bg-mint-500/20 font-bold text-mint-200'
                    : 'border-white/10 bg-white/5 text-ink-400 hover:text-white'
                }`}
              >
                #{String(i + 1).padStart(2, '0')}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}
