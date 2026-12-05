/**
 * Storyboard Grid View (分鏡故事板網格) — Studio Pro Cinema Edition v2.1.0.
 * Integrates:
 *  - OLED Darkroom + Conic Laser Border Beam + SMPTE Timecode + Live Equalizer Bars
 *  - Higgsfield-style Optical Camera Rig Inspector (CinemaRigModal)
 *  - DaVinci/ShotDeck Live Cinema LUT Strip & 5-Swatch DNA Bar (CinemaLutStrip)
 *  - Golden 3-Seconds Hook & Emotional Tension Curve + Procedural SFX (PacingCurvePanel)
 *  - Full-Screen Animatic Screening Room + 9:16 Safe-Zone Simulator (AnimaticScreeningModal)
 *  - Showrunner Pitch Deck & Call-Sheet Exporter (PitchDeckModal)
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { resolveBeatSpeakerVoice } from '../../domain/characterVoice'
import {
  formatCinemaRigBadge,
  formatSmpteTimecode,
  readShotStudioMeta,
  writeShotStudioMeta,
  type CinemaRigConfig
} from '../../domain/cinemaRig'
import {
  COLOR_LUT_CATALOG,
  readStoryColorGradePref,
  writeStoryColorGradePref,
  type ColorLutId,
  type FilmGrainLevel
} from '../../domain/colorGrading'
import {
  analyzeStoryPacing,
  isSfxCueId,
  SFX_CUE_CATALOG,
  SFX_CUE_IDS,
  synthesizeSfxWavBytes,
  type SfxCueId
} from '../../domain/pacingAndSfx'
import { computeStoryReadiness } from '../../domain/storyReadiness'
import { getApi } from '../../lib/api'
import { parseIpcError } from '../../lib/ipc'
import { DirectorCopilotDrawer } from '../components/DirectorCopilotDrawer'
import { ExportFinalDialog } from '../components/ExportFinalDialog'
import { LocalMediaImage } from '../components/LocalMediaImage'
import { PageHeader } from '../components/PageHeader'
import { StoryBentoHud } from '../components/StoryBentoHud'
import { AnimaticScreeningModal } from '../components/timeline/AnimaticScreeningModal'
import { CinemaLutStrip } from '../components/timeline/CinemaLutStrip'
import { CinemaRigModal } from '../components/timeline/CinemaRigModal'
import { PacingCurvePanel } from '../components/timeline/PacingCurvePanel'
import { PitchDeckModal } from '../components/timeline/PitchDeckModal'
import { TakeCompareModal } from '../components/timeline/TakeCompareModal'
import { TimelineViewSwitch } from '../components/timeline/TimelineViewNav'
import { Button, EmptyState, Select } from '../components/ui'
import { useToast } from '../context/ToastContext'
import { useTimelineV2Studio } from '../hooks/useTimelineV2Studio'
import { formatUserError } from '../lib/formatUserError'
import { pageRootClass } from '../lib/mobileLayout'
import { writeTimelinePagePref } from '../lib/timelinePagePref'

export function StoryboardPage(): JSX.Element {
  const s = useTimelineV2Studio()
  const { t } = s
  const navigate = useNavigate()
  const toast = useToast()

  const [copilotOpen, setCopilotOpen] = useState(false)
  const [screeningOpen, setScreeningOpen] = useState(false)
  const [pitchDeckOpen, setPitchDeckOpen] = useState(false)
  const [showPacingCurve, setShowPacingCurve] = useState(true)
  const [rigModalEntryId, setRigModalEntryId] = useState<string | null>(null)
  const [compareEntry, setCompareEntry] = useState<{
    id: string
    label: string
  } | null>(null)
  const [draftDialogues, setDraftDialogues] = useState<Record<string, string>>(
    {}
  )
  const [ttsBusyId, setTtsBusyId] = useState<string | null>(null)
  const [speakingEntryId, setSpeakingEntryId] = useState<string | null>(null)
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null)
  const [videoUrls, setVideoUrls] = useState<Record<string, string>>({})
  const [colorLut, setColorLut] = useState<ColorLutId>('none')
  const [filmGrain, setFilmGrain] = useState<FilmGrainLevel>('none')
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    writeTimelinePagePref('storyboard')
  }, [])

  useEffect(() => {
    const pref = readStoryColorGradePref(s.activeStoryId)
    setColorLut(pref.colorLut)
    setFilmGrain(pref.filmGrain)
  }, [s.activeStoryId])

  const handleLutChange = (nextLut: ColorLutId): void => {
    setColorLut(nextLut)
    writeStoryColorGradePref(s.activeStoryId, { colorLut: nextLut })
  }

  const handleGrainChange = (nextGrain: FilmGrainLevel): void => {
    setFilmGrain(nextGrain)
    writeStoryColorGradePref(s.activeStoryId, { filmGrain: nextGrain })
  }

  const sortedEntries = useMemo(
    () => [...s.entries].sort((a, b) => a.startTime - b.startTime),
    [s.entries]
  )

  const readiness = useMemo(
    () =>
      computeStoryReadiness({
        characters: s.castCharacters,
        entries: sortedEntries,
        stillPaths: s.stillByEntryId
      }),
    [s.castCharacters, sortedEntries, s.stillByEntryId]
  )

  const pacingReport = useMemo(
    () => analyzeStoryPacing(sortedEntries),
    [sortedEntries]
  )

  const charById = useMemo(
    () => new Map(s.castCharacters.map((c) => [c.id, c])),
    [s.castCharacters]
  )
  const sceneById = useMemo(
    () => new Map(s.castScenes.map((sc) => [sc.id, sc])),
    [s.castScenes]
  )
  const propById = useMemo(
    () => new Map(s.castProps.map((p) => [p.id, p])),
    [s.castProps]
  )

  const lutSpec = COLOR_LUT_CATALOG[colorLut]

  const storyPicker = (
    <Select
      aria-label={t('timeline.story')}
      className="!w-[12rem]"
      value={s.activeStoryId ?? ''}
      onChange={(e) => {
        s.setActiveStoryId(e.target.value || null)
        s.selectClip(null)
      }}
      disabled={s.stories.length === 0}
    >
      {s.stories.length === 0 ? (
        <option value="">{t('timeline.noStories')}</option>
      ) : (
        s.stories.map((story) => (
          <option key={story.id} value={story.id}>
            {story.title}
          </option>
        ))
      )}
    </Select>
  )

  const handleAddShot = async (): Promise<void> => {
    if (!s.activeStoryId) return
    const lastEnd = sortedEntries.reduce(
      (mx, e) => Math.max(mx, Number(e.endTime) || 0),
      0
    )
    try {
      await getApi().timeline.create({
        storyId: s.activeStoryId,
        order: sortedEntries.length,
        startTime: lastEnd,
        endTime: lastEnd + (s.clipSeconds || 5),
        dialogue: '',
        characterId: s.castCharacters[0]?.id ?? null,
        sceneId: s.castScenes[0]?.id ?? null
      })
      await s.reload()
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    }
  }

  const handleInlineDialogueBlur = async (
    entryId: string,
    original: string
  ): Promise<void> => {
    const draft = draftDialogues[entryId]
    if (draft === undefined || draft === original) return
    try {
      await getApi().timeline.update(entryId, { dialogue: draft })
      await s.reload()
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    }
  }

  const handleSaveShotRig = async (
    entry: (typeof sortedEntries)[number],
    nextRig: CinemaRigConfig | null
  ): Promise<void> => {
    try {
      const nextJson = writeShotStudioMeta(entry.beatContentJson, {
        cinemaRig: nextRig
      })
      await getApi().timeline.update(entry.id, { beatContentJson: nextJson })
      setRigModalEntryId(null)
      await s.reload()
      toast.success(
        t('rig.savedToast', { defaultValue: '已更新鏡頭物理攝影機參數' })
      )
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    }
  }

  const handleSetShotSfx = async (
    entry: (typeof sortedEntries)[number],
    sfxId: string
  ): Promise<void> => {
    try {
      const nextJson = writeShotStudioMeta(entry.beatContentJson, {
        sfxCueId: sfxId || null
      })
      await getApi().timeline.update(entry.id, { beatContentJson: nextJson })
      await s.reload()
      if (isSfxCueId(sfxId)) {
        const wav = synthesizeSfxWavBytes(sfxId, 1.8)
        const blob = new Blob([wav.buffer as ArrayBuffer], { type: 'audio/wav' })
        const url = URL.createObjectURL(blob)
        const a = new Audio(url)
        a.onended = () => URL.revokeObjectURL(url)
        void a.play().catch(() => undefined)
      }
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    }
  }

  const handleSpeakShot = async (
    entry: (typeof sortedEntries)[number]
  ): Promise<void> => {
    const text = (draftDialogues[entry.id] ?? entry.dialogue ?? '').trim()
    if (!text) {
      toast.error(
        t('storyboard.noDialogueToSpeak', {
          defaultValue: '此鏡頭尚未填寫對白，請先輸入台詞再試聽'
        })
      )
      return
    }
    setTtsBusyId(entry.id)
    try {
      const speaker = resolveBeatSpeakerVoice({
        characterId: entry.characterId,
        characterIds: entry.characterIds,
        characters: s.castCharacters,
        fallbackVoice: s.settings?.ttsVoice,
        fallbackHttpUrl: s.settings?.ttsHttpUrl
      })
      const res = await getApi().media.previewTts({
        text,
        provider: speaker.provider,
        voiceId: speaker.voiceId,
        model: speaker.model,
        speed: speaker.speed,
        emotion: speaker.emotion
      })
      const preview = await getApi().media.toPreviewUrl(res.filePath)
      if (audioRef.current) audioRef.current.pause()
      const audio = new Audio(preview.url)
      audioRef.current = audio
      setSpeakingEntryId(entry.id)
      audio.onended = () => setSpeakingEntryId(null)
      await audio.play()
    } catch (e) {
      setSpeakingEntryId(null)
      toast.error(formatUserError(parseIpcError(e).message, t))
    } finally {
      setTtsBusyId(null)
    }
  }

  const handleToggleInlineVideo = async (
    entryId: string,
    mediaPath: string | null | undefined
  ): Promise<void> => {
    if (!mediaPath) return
    if (playingVideoId === entryId) {
      setPlayingVideoId(null)
      return
    }
    if (!videoUrls[entryId]) {
      try {
        const res = await getApi().media.toPreviewUrl(mediaPath)
        setVideoUrls((prev) => ({ ...prev, [entryId]: res.url }))
      } catch (e) {
        toast.error(formatUserError(parseIpcError(e).message, t))
        return
      }
    }
    setPlayingVideoId(entryId)
  }

  if (!s.activeStoryId) {
    return (
      <div className={pageRootClass}>
        <PageHeader
          title={t('storyboard.pageTitle', { defaultValue: '分鏡故事板' })}
          subtitle={t('storyboard.pageSubtitle', {
            defaultValue:
              '視覺化鳥瞰全集鏡頭、首尾幀連貫鎖定、角色配音試聽與多版本抽卡對比。'
          })}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <TimelineViewSwitch />
              {s.stories.length > 0 ? storyPicker : null}
              <Button variant="secondary" onClick={() => setCopilotOpen(true)}>
                {t('copilot.openBtn', { defaultValue: '✨ 導演助手' })}
              </Button>
            </div>
          }
        />
        <div className="p-6">
          <EmptyState
            icon="🎬"
            message={`${t('timeline.noStories')} — ${t(
              'storyboard.emptyNoStoryHint',
              {
                defaultValue:
                  '可先前往「故事」建立專案，或直接開啟導演助手貼上劇本一鍵生成。'
              }
            )}`}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setCopilotOpen(true)}>
                  {t('copilot.openBtn', { defaultValue: '✨ 導演助手' })}
                </Button>
                <Button variant="secondary" onClick={() => navigate('/')}>
                  {t('timeline.goStories', { defaultValue: '前往故事' })}
                </Button>
              </div>
            }
          />
        </div>
        <DirectorCopilotDrawer
          open={copilotOpen}
          storyId={null}
          aspectRatio={s.settings?.aspectRatio}
          onClose={() => setCopilotOpen(false)}
          onApplied={(newStoryId) => {
            s.setActiveStoryId(newStoryId)
            void s.reload()
          }}
        />
      </div>
    )
  }

  const rigTargetEntry = rigModalEntryId
    ? sortedEntries.find((e) => e.id === rigModalEntryId) ?? null
    : null
  const rigTargetIndex = rigTargetEntry
    ? sortedEntries.findIndex((e) => e.id === rigTargetEntry.id) + 1
    : 0

  return (
    <div className={`${pageRootClass} relative overflow-x-hidden`}>
      {/* Ambient Breathing Cinema Backlight */}
      <div
        className="idm-ambient-glow pointer-events-none fixed left-1/2 top-24 z-0 h-[42vh] w-[60vw] -translate-x-1/2 rounded-full blur-[130px]"
        style={{ backgroundColor: `${lutSpec.ambientHex}1a` }}
      />

      <PageHeader
        title={t('storyboard.pageTitle', { defaultValue: '分鏡故事板' })}
        subtitle={
          s.activeStory?.title
            ? `${s.activeStory.title} · ${t('storyboard.pageSubtitleShort', {
                defaultValue: '電影分鏡網格 · 首尾幀鎖定 · 逐鏡配音與多版本抽卡'
              })}`
            : t('storyboard.pageSubtitle', {
                defaultValue:
                  '視覺化鳥瞰全集鏡頭、首尾幀連貫鎖定、角色配音試聽與多版本抽卡對比。'
              })
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <TimelineViewSwitch />
            {storyPicker}
            <Button
              variant="secondary"
              disabled={sortedEntries.length === 0}
              onClick={() => setScreeningOpen(true)}
            >
              {t('screening.openBtn', { defaultValue: '🎬 試片室預演' })}
            </Button>
            <Button
              variant="secondary"
              onClick={() => setPitchDeckOpen(true)}
            >
              {t('pitch.openBtn', { defaultValue: '📋 招商提案書' })}
            </Button>
            <Button variant="secondary" onClick={() => setCopilotOpen(true)}>
              {t('copilot.openBtn', { defaultValue: '✨ 導演助手' })}
            </Button>
            <Button variant="secondary" onClick={() => void handleAddShot()}>
              + {t('storyboard.addShot', { defaultValue: '新增分鏡' })}
            </Button>
            <Button
              variant="secondary"
              disabled={s.busy || sortedEntries.length === 0}
              onClick={() => void s.handleGenerate()}
            >
              {s.busy
                ? t('common.generating', { defaultValue: '生成中…' })
                : t('storyboard.batchGenerate', {
                    defaultValue: '⚡ 批次生成全片'
                  })}
            </Button>
            <Button
              disabled={s.exporting || sortedEntries.length === 0}
              onClick={() => s.setExportDialogOpen(true)}
            >
              {s.exporting
                ? t('common.exporting')
                : t('timeline.toolbarExportFinal')}
            </Button>
          </div>
        }
      />

      {s.timelineErrorBannerElement(s.error, s.actionError, (m) =>
        s.formatUserError(m, t)
      )}

      <div className="relative z-10 space-y-4 p-4 sm:p-6">
        <StoryBentoHud
          metrics={readiness}
          aspectRatio={s.settings?.aspectRatio || '16:9'}
          onOpenCopilot={() => setCopilotOpen(true)}
          onOpenExport={() => s.setExportDialogOpen(true)}
        />

        {/* Cinema LUT Color Grading Strip + 5-Swatch DNA Bar */}
        <CinemaLutStrip
          colorLut={colorLut}
          filmGrain={filmGrain}
          onChangeLut={handleLutChange}
          onChangeGrain={handleGrainChange}
        />

        {/* Golden 3-Seconds Hook & Emotional Tension Curve */}
        {sortedEntries.length > 0 ? (
          <div>
            <div className="mb-1.5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPacingCurve((v) => !v)}
                className="text-[11px] font-medium text-ink-400 transition hover:text-mint-300"
              >
                {showPacingCurve
                  ? t('pacing.hideToggle', {
                      defaultValue: '▾ 收起黃金三秒與張力曲線'
                    })
                  : t('pacing.showToggle', {
                      defaultValue: '▸ 展開黃金三秒與張力曲線'
                    })}
              </button>
            </div>
            {showPacingCurve ? (
              <PacingCurvePanel
                report={pacingReport}
                onSelectShot={(num) => {
                  const el = document.querySelector(
                    `[data-testid="storyboard-card-${num}"]`
                  )
                  el?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
                }}
              />
            ) : null}
          </div>
        ) : null}

        {sortedEntries.length === 0 ? (
          <EmptyState
            icon="🎞️"
            message={`${t('storyboard.emptyShotsTitle', {
              defaultValue: '尚未建立任何分鏡鏡頭'
            })} — ${t('storyboard.emptyShotsHint', {
              defaultValue:
                '貼上小說或大綱讓「導演助手」自動拆解角色、場景與分鏡，或手動新增第一個鏡頭。'
            })}`}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => setCopilotOpen(true)}>
                  {t('copilot.analyzeCta', {
                    defaultValue: '✨ 一鍵劇本智能拆鏡'
                  })}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => void handleAddShot()}
                >
                  + {t('storyboard.addShot', { defaultValue: '新增分鏡' })}
                </Button>
              </div>
            }
          />
        ) : (
          <div
            data-testid="storyboard-grid"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
          >
            {sortedEntries.map((entry, idx) => {
              const prevEntry = idx > 0 ? sortedEntries[idx - 1] : null
              const prevHasFrame = Boolean(
                prevEntry &&
                  (s.stillByEntryId[prevEntry.id] ||
                    (prevEntry.mediaStatus === 'READY' && prevEntry.mediaPath))
              )
              const ownStill = s.stillByEntryId[entry.id] ?? null
              const hasReadyVideo =
                entry.mediaStatus === 'READY' && Boolean(entry.mediaPath)
              const duration = Math.max(
                0.5,
                Math.round((entry.endTime - entry.startTime) * 10) / 10
              )
              const primaryChar = entry.characterId
                ? charById.get(entry.characterId)
                : undefined
              const primaryScene = entry.sceneId
                ? sceneById.get(entry.sceneId)
                : undefined
              const primaryProp = entry.propId
                ? propById.get(entry.propId)
                : undefined
              const dialogueVal =
                draftDialogues[entry.id] ?? entry.dialogue ?? ''
              const isClipBusy =
                s.clipBusyId === entry.id ||
                s.stillBusy ||
                entry.mediaStatus === 'GENERATING'
              const studioMeta = readShotStudioMeta(entry.beatContentJson)
              const isSpeaking = speakingEntryId === entry.id

              return (
                <article
                  key={entry.id}
                  data-testid={`storyboard-card-${idx + 1}`}
                  className={`idm-darkroom-glass group flex flex-col overflow-hidden rounded-2xl border bg-ink-950/80 transition duration-200 hover:border-mint-400/50 hover:shadow-glow-fusion ${
                    isClipBusy
                      ? 'idm-conic-beam border-mint-400/60'
                      : 'border-ink-800/85'
                  }`}
                >
                  <div className="idm-film-sprocket w-full" />

                  {/* Top Shot Header + SMPTE Timecode + Continuity Seam Bridge */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-ink-800/75 bg-ink-900/60 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-gradient-to-r from-brand-600 to-mint-500 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                        #{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="idm-smpte-code font-mono text-[10px] text-ink-400">
                        {formatSmpteTimecode(entry.startTime)} · {duration}s
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {idx > 0 ? (
                        <span
                          title={t('storyboard.seamTooltip', {
                            defaultValue:
                              '自動承接上一鏡尾幀與視覺設定，保持人物與光影連貫'
                          })}
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            prevHasFrame
                              ? 'border-mint-400/45 bg-mint-500/15 text-mint-200'
                              : 'border-ink-700/80 bg-ink-900/80 text-ink-400'
                          }`}
                        >
                          {prevHasFrame
                            ? t('storyboard.seamLocked', {
                                defaultValue: '🔗 鎖定上鏡尾幀'
                              })
                            : t('storyboard.seamText', {
                                defaultValue: '⛓️ 劇本連貫'
                              })}
                        </span>
                      ) : null}

                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          hasReadyVideo
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : isClipBusy
                              ? 'bg-amber-500/20 text-amber-200'
                              : 'bg-ink-800 text-ink-400'
                        }`}
                      >
                        {hasReadyVideo
                          ? t('storyboard.statusReady', {
                              defaultValue: '已出片'
                            })
                          : isClipBusy
                            ? t('storyboard.statusGenerating', {
                                defaultValue: '生成中'
                              })
                            : ownStill
                              ? t('storyboard.statusStill', {
                                  defaultValue: '已有分鏡圖'
                                })
                              : t('storyboard.statusDraft', {
                                  defaultValue: '待出圖'
                                })}
                      </span>
                    </div>
                  </div>

                  {/* Cinema Preview Frame with Live LUT Filter + Film Grain */}
                  <div className="relative aspect-video w-full overflow-hidden bg-ink-900/90">
                    <div
                      className="h-full w-full"
                      style={{
                        filter:
                          lutSpec.cssFilter !== 'none'
                            ? lutSpec.cssFilter
                            : undefined
                      }}
                    >
                      {playingVideoId === entry.id && videoUrls[entry.id] ? (
                        <video
                          src={videoUrls[entry.id]}
                          controls
                          autoPlay
                          playsInline
                          className="h-full w-full bg-black object-contain"
                        />
                      ) : ownStill ? (
                        <LocalMediaImage
                          filePath={ownStill}
                          alt={`Shot ${idx + 1}`}
                          variant="fill"
                          maxHeightClass="h-full max-h-none"
                          objectFit="cover"
                          showActions={false}
                          className="h-full w-full rounded-none border-0"
                        />
                      ) : primaryScene?.refImagePath ? (
                        <LocalMediaImage
                          filePath={primaryScene.refImagePath}
                          alt={primaryScene.title || 'Scene'}
                          variant="fill"
                          maxHeightClass="h-full max-h-none"
                          objectFit="cover"
                          showActions={false}
                          className="h-full w-full rounded-none border-0 opacity-65"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-1.5 text-ink-500">
                          <span className="text-2xl opacity-60">🎬</span>
                          <span className="text-[11px]">
                            {t('storyboard.noFrameYet', {
                              defaultValue:
                                '點擊下方「分鏡圖」或「動態片」生成畫面'
                            })}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Top-Left Optical Camera Rig Trigger Pill */}
                    <button
                      type="button"
                      data-testid={`open-rig-${idx + 1}`}
                      onClick={() => setRigModalEntryId(entry.id)}
                      className={`absolute left-2 top-2 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold backdrop-blur-md transition ${
                        studioMeta.cinemaRig
                          ? 'border-mint-400/60 bg-black/75 text-mint-200 hover:bg-black/90'
                          : 'border-white/20 bg-black/55 text-ink-200 hover:border-mint-400/50 hover:text-mint-200'
                      }`}
                    >
                      🎥{' '}
                      {studioMeta.cinemaRig
                        ? formatCinemaRigBadge(studioMeta.cinemaRig)
                        : t('rig.chipDefault', { defaultValue: '光學機位' })}
                    </button>

                    {/* Floating Play & Multi-Take Badges */}
                    <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                      {hasReadyVideo ? (
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleInlineVideo(
                              entry.id,
                              entry.mediaPath
                            )
                          }
                          className="rounded-full border border-white/25 bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md transition hover:border-mint-400 hover:text-mint-200"
                        >
                          {playingVideoId === entry.id
                            ? t('storyboard.hideVideo', {
                                defaultValue: '⏹ 收起預覽'
                              })
                            : t('storyboard.playVideo', {
                                defaultValue: '▶ 播放鏡頭'
                              })}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          setCompareEntry({
                            id: entry.id,
                            label: `#${idx + 1}`
                          })
                        }
                        className="rounded-full border border-white/20 bg-black/65 px-2.5 py-1 text-[10px] font-medium text-ink-100 backdrop-blur-md transition hover:border-mint-400/60 hover:text-mint-200"
                      >
                        {t('takes.compareChip', { defaultValue: '🎞️ A/B 版本' })}
                      </button>
                    </div>
                  </div>

                  {/* Bound Entities + Per-Shot SFX Selector Strip */}
                  <div className="flex flex-wrap items-center gap-1.5 px-3 pt-2.5 text-[11px]">
                    {primaryChar ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-brand-500/35 bg-brand-950/50 px-2 py-0.5 text-brand-200">
                        👤 {primaryChar.name}
                      </span>
                    ) : null}
                    {primaryScene ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-mint-500/35 bg-mint-950/45 px-2 py-0.5 text-mint-200">
                        🏙️{' '}
                        {primaryScene.title || `#${primaryScene.sceneNumber}`}
                      </span>
                    ) : null}
                    {primaryProp ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-ink-700 bg-ink-900 px-2 py-0.5 text-ink-300">
                        🔮 {primaryProp.name}
                      </span>
                    ) : null}

                    <select
                      aria-label={`SFX #${idx + 1}`}
                      value={studioMeta.sfxCueId ?? ''}
                      onChange={(e) =>
                        void handleSetShotSfx(entry, e.target.value)
                      }
                      className="ml-auto max-w-[7.5rem] truncate rounded-full border border-ink-700/80 bg-ink-900/80 px-2 py-0.5 text-[10px] text-ink-200 focus:border-mint-400/60 focus:outline-none"
                    >
                      <option value="">
                        {t('sfx.noneOption', { defaultValue: '+ 卡點音效' })}
                      </option>
                      {SFX_CUE_IDS.map((cid: SfxCueId) => (
                        <option key={cid} value={cid}>
                          {SFX_CUE_CATALOG[cid].icon}{' '}
                          {t(SFX_CUE_CATALOG[cid].labelKey, {
                            defaultValue: SFX_CUE_CATALOG[cid].defaultLabel
                          })}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Inline Dialogue & Camera Script */}
                  <div className="flex-1 px-3 py-2">
                    <textarea
                      rows={2}
                      value={dialogueVal}
                      onChange={(e) =>
                        setDraftDialogues((prev) => ({
                          ...prev,
                          [entry.id]: e.target.value
                        }))
                      }
                      onBlur={() =>
                        void handleInlineDialogueBlur(
                          entry.id,
                          entry.dialogue ?? ''
                        )
                      }
                      placeholder={t('storyboard.dialoguePlaceholder', {
                        defaultValue: '輸入此鏡對白、動作或 [運鏡提示]…'
                      })}
                      className="w-full resize-none rounded-xl border border-ink-800/80 bg-ink-900/60 px-2.5 py-1.5 text-xs leading-relaxed text-ink-100 placeholder:text-ink-500 focus:border-mint-400/60 focus:outline-none"
                    />
                  </div>

                  {/* Shot Action Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-ink-800/75 bg-ink-900/40 px-3 py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        variant="secondary"
                        disabled={isClipBusy}
                        onClick={() => s.genStill(true, entry.id)}
                        className="!h-7 !min-h-7 !px-2.5 !text-[11px]"
                      >
                        {t('storyboard.genStillBtn', {
                          defaultValue: '🖼️ 分鏡圖'
                        })}
                      </Button>
                      <Button
                        variant="primary"
                        disabled={isClipBusy}
                        onClick={() => void s.handleRunClip(entry.id)}
                        className="!h-7 !min-h-7 !px-2.5 !text-[11px]"
                      >
                        {t('storyboard.genVideoBtn', {
                          defaultValue: '🎬 動態片'
                        })}
                      </Button>
                      <Button
                        variant="ghost"
                        loading={ttsBusyId === entry.id}
                        onClick={() => void handleSpeakShot(entry)}
                        title={t('storyboard.speakTooltip', {
                          defaultValue: '使用角色綁定聲線試聽此句對白'
                        })}
                        className="!h-7 !min-h-7 !px-2 !text-[11px]"
                      >
                        {isSpeaking ? (
                          <span className="inline-flex h-3 items-end gap-0.5">
                            <span className="idm-eq-bar h-full w-0.5 bg-mint-300" />
                            <span className="idm-eq-bar h-full w-0.5 bg-brand-400" />
                            <span className="idm-eq-bar h-full w-0.5 bg-mint-300" />
                          </span>
                        ) : (
                          '🔊'
                        )}
                      </Button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          s.selectClip(entry.id)
                          navigate('/timeline-v2')
                        }}
                        className="rounded-lg px-1.5 py-1 text-[10px] font-medium text-ink-400 transition hover:text-mint-300"
                      >
                        {t('storyboard.openInNodeBoard', {
                          defaultValue: '節點 ↗'
                        })}
                      </button>
                      <button
                        type="button"
                        onClick={() => void s.handleDeleteClip(entry)}
                        title={t('common.delete')}
                        aria-label={t('common.delete')}
                        className="rounded-lg px-1.5 py-1 text-xs text-ink-500 transition hover:bg-rose-950/60 hover:text-rose-300"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>

      <ExportFinalDialog
        open={s.exportDialogOpen}
        initial={{
          ...s.exportInitial,
          colorLut,
          filmGrain
        }}
        busy={s.exporting}
        onCancel={() => s.setExportDialogOpen(false)}
        onConfirm={(opts) => void s.handleExportFinal(opts)}
      />

      <DirectorCopilotDrawer
        open={copilotOpen}
        storyId={s.activeStoryId}
        aspectRatio={s.settings?.aspectRatio}
        onClose={() => setCopilotOpen(false)}
        onApplied={() => void s.reload()}
      />

      <TakeCompareModal
        open={compareEntry !== null}
        storyId={s.activeStoryId}
        entryId={compareEntry?.id ?? ''}
        shotLabel={compareEntry?.label ?? ''}
        onClose={() => setCompareEntry(null)}
        onChanged={() => void s.reload()}
      />

      <CinemaRigModal
        open={rigTargetEntry !== null}
        shotLabel={`#${String(rigTargetIndex).padStart(2, '0')}`}
        initialRig={
          rigTargetEntry
            ? readShotStudioMeta(rigTargetEntry.beatContentJson).cinemaRig
            : undefined
        }
        onClose={() => setRigModalEntryId(null)}
        onSave={(nextRig) => {
          if (rigTargetEntry) void handleSaveShotRig(rigTargetEntry, nextRig)
        }}
      />

      <AnimaticScreeningModal
        open={screeningOpen}
        storyTitle={s.activeStory?.title || 'InstantDrama'}
        aspectRatio={s.settings?.aspectRatio}
        colorLut={colorLut}
        filmGrain={filmGrain}
        characters={s.castCharacters}
        shots={sortedEntries.map((e) => ({
          id: e.id,
          startTime: e.startTime,
          endTime: e.endTime,
          dialogue: e.dialogue,
          beatContentJson: e.beatContentJson,
          mediaPath: e.mediaPath,
          mediaStatus: e.mediaStatus,
          stillPath:
            s.stillByEntryId[e.id] ??
            (e.sceneId ? sceneById.get(e.sceneId)?.refImagePath : null) ??
            null,
          characterId: e.characterId,
          characterIds: e.characterIds,
          characterName: e.characterId
            ? charById.get(e.characterId)?.name
            : undefined,
          sceneTitle: e.sceneId ? sceneById.get(e.sceneId)?.title ?? undefined : undefined
        }))}
        onClose={() => setScreeningOpen(false)}
      />

      <PitchDeckModal
        open={pitchDeckOpen}
        onClose={() => setPitchDeckOpen(false)}
        data={{
          storyTitle: s.activeStory?.title || 'InstantDrama Episode',
          styleNote: s.activeStory?.styleNote,
          aspectRatio: s.settings?.aspectRatio || '16:9',
          colorLut,
          totalDurationSec: readiness.totalDurationSec,
          characters: s.castCharacters.map((c) => ({
            name: c.name,
            description: c.description,
            costume: c.costume
          })),
          scenes: s.castScenes.map((sc, i) => ({
            sceneNumber: sc.sceneNumber ?? i + 1,
            title: sc.title,
            description: sc.description
          })),
          shots: sortedEntries.map((e) => ({
            startTime: e.startTime,
            endTime: e.endTime,
            dialogue: e.dialogue,
            beatContentJson: e.beatContentJson,
            characterName: e.characterId
              ? charById.get(e.characterId)?.name
              : undefined,
            sceneTitle: e.sceneId
              ? sceneById.get(e.sceneId)?.title || `#${sceneById.get(e.sceneId)?.sceneNumber}`
              : undefined
          }))
        }}
      />
    </div>
  )
}
