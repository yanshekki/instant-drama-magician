/**
 * Unified image/video shell: materials → polish → (image result | video keyframe → confirm → done).
 * One modal for the whole journey — no jump to a second wizard.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import {
  groupMaterialSections,
  imageRefNumberById,
  isMediaGenPrepPhaseLocked,
  mediaGenMode,
  shellPhaseToStepIndex,
  shellStepLabelKey,
  shellStepsForMode,
  type MediaGenKind,
  type MediaGenMaterialSection,
  type MediaGenShellPhase
} from '../../domain/mediaGenPrep'
import { translateMediaGenSectionTitle } from '../../domain/mediaGenSectionTitleI18n'
import {
  buildMediaGenVideoDirectorFallback,
  buildMediaGenVideoPolishUserOverride,
  looksLikeEnglishKeyframeTaskHint,
  pickVideoDirectorPrompt,
  rewriteDirectorSealWording
} from '../../domain/mediaGenVideoPolishUser'
import { PromptCatalog } from '../../prompts'
import { getApi } from '../../lib/api'
import { formatIpcError } from '../../lib/ipc'

import { formatUserError } from '../lib/formatUserError'
import { notifyJobSettledSafe } from '../lib/notifyDesktop'
import { useOptionalPromptTemplate } from '../context/PromptTemplateContext'
import { Button, Label, Textarea } from './ui'
import { LocalMediaImage } from './LocalMediaImage'
import { IntroTemplatePicker } from './IntroTemplatePicker'
import { ImageOptionPicker } from './ImageOptionPicker'
import { ComposerAssistBar } from './ComposerAssistBar'
import { buildComposerRefTags } from '../../domain/composerHelpers'
import {
  DEFAULT_INTRO_VIDEO_TEMPLATE,
  mediaGenKindUsesCameraTemplate,
  mergeIntroTemplateUserExtra,
  parseIntroVideoTemplateId,
  type IntroVideoTemplateId
} from '../../domain/introVideoTemplates'

function SectionThumb({
  filePath,
  sizeClass = 'h-14 w-14',
  fit = 'cover'
}: {
  filePath: string
  sizeClass?: string
  /** cover crops; contain keeps full subject (better for sheets / multi-panel). */
  fit?: 'cover' | 'contain'
}): JSX.Element {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let cancelled = false
    void getApi()
      .media.toPreviewUrl(filePath)
      .then((r) => {
        if (!cancelled) setUrl(r.url)
      })
      .catch(() => {
        if (!cancelled) setUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [filePath])
  return (
    <div
      className={`${sizeClass} shrink-0 overflow-hidden rounded-lg border border-ink-700 bg-ink-900`}
    >
      {url ? (
        <img
          src={url}
          alt=""
          className={`h-full w-full ${
            fit === 'contain' ? 'object-contain' : 'object-cover'
          }`}
          draggable={false}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-[10px] text-ink-500">
          …
        </div>
      )}
    </div>
  )
}

function IntroTemplateField({
  value,
  onChange,
  disabled,
  boxed
}: {
  value: IntroVideoTemplateId
  onChange: (id: IntroVideoTemplateId) => void
  disabled?: boolean
  boxed?: boolean
}): JSX.Element {
  const { t } = useTranslation()
  const body = (
    <>
      <IntroTemplatePicker
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      <p className="mt-1.5 text-[11px] leading-relaxed text-ink-500">
        {t('introTemplates.hint')}
      </p>
    </>
  )
  if (!boxed) return <div>{body}</div>
  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-3">
      {body}
    </div>
  )
}

export type MediaGenPrepKind =
  | 'action-plate'
  | 'character-sheet'
  | 'scene-plate'
  | 'prop-plate'
  | 'story-cover'
  | 'costume-dress'
  | 'costume-swap'
  | 'atmosphere-swap'
  | 'timeline-still'
  | 'character-photoshoot'
  | 'comic-page'
  | 'key-art'
  | 'comic-intro'
  | 'character-intro'
  | 'scene-intro'
  | 'prop-intro'
  | 'costume-intro'
  | 'action-intro'
  | 'timeline-clip'
  | 'character-photoshoot-clip'

export interface MediaGenPrepOpenRequest {
  kind: MediaGenPrepKind
  actionId?: string
  characterId?: string
  sceneId?: string
  propId?: string
  storyId?: string
  costumeId?: string
  entryId?: string
  pageId?: string
  panelLayout?: string | null
  artStyle?: string | null
  /** Character sheet package (出圖方案) */
  sheetVariant?: string | null
  /** Scene / prop plate variant */
  plateVariant?: string | null
  galleryIdentityPaths?: string[]
  preferIdentityEdit?: boolean
  /** Costume swap / dress description */
  costumeDescription?: string
  /** Atmosphere swap text */
  atmosphereDescription?: string
  durationSeconds?: number
  /** Photo-book shot id (persist stillPath on the bag, not identity gallery). */
  shotId?: string
  /** Photo-book extra prop library ids. */
  propIds?: string[]
  /**
   * Intro / clip: use existing gallery still as keyframe (skip generateImage).
   * Source = sourceImagePath || galleryIdentityPaths[0]
   */
  skipStillIfExists?: boolean
  /** Explicit source still for skip / identity (also put in galleryIdentityPaths) */
  sourceImagePath?: string
  comicVideoScheme?: 'page' | 'drama'
  keyArtMakeMethod?: 'fresh' | 'edit' | 'identity' | 'continue'
  shotType?: string | null
  pageFormat?: 'tall' | 'square' | 'wide'
  /** Video export aspect; default 16:9 */
  aspectRatio?: string
  /**
   * Seed the user-extra box (e.g. timeline revision prompt).
   * Merged into still generate and video confirm like typed userExtra.
   */
  userExtraPrompt?: string | null
  /**
   * Camera / performance template for still + video kinds that use a single shot.
   * Not a MediaGen LLM recipe. Applied at extract (still) and director polish.
   */
  introTemplateId?: string | null
  /** Sequential timeline clip queue (after current finishes, open next). */
  queueIndex?: number
  queueTotal?: number
  queueRemaining?: string[]
  /**
   * Policy for auto-advanced queue items (B4).
   * When undefined, Host falls back to this request's skipStillIfExists.
   */
  queueSkipStillIfExists?: boolean
  /**
   * Per-entry camera templates for auto-advanced timeline clips.
   */
  queueIntroTemplateIdByEntryId?: Record<string, string | null | undefined>
  /**
   * Per-entry revision / user-extra for remaining (and current) queue clips (B1).
   * Key = timeline entryId.
   */
  queueUserExtraByEntryId?: Record<string, string>
  /**
   * Per-entry snap'd clip duration for queue handoff (R1).
   * Key = timeline entryId.
   */
  queueDurationSecondsByEntryId?: Record<string, number>
  /**
   * Photo-book clip queue: remaining shot ids + per-shot scene/still/props.
   */
  queueShotById?: Record<
    string,
    {
      stillPath: string
      sceneId: string
      actionId?: string
      propIds: string[]
      notes?: string
    }
  >
  queueIntroTemplateId?: string | null
  queueIdentityPaths?: string[]
  queueArtStyle?: string | null
  queueLocale?: string
  continuityMode?: 'storyboard' | 'chain-end'
  motionPriority?: 'default' | 'action'
  advancedIdentity?: boolean
  identityCollage?: boolean
  lookPackId?: string
  /**
   * Resume saved draft (still + prompts ready) — skip to keyframe/confirm-video.
   * Same storage as VideoPrep drafts (continue video button).
   */
  resumeDraft?: {
    polishedPrompt: string
    videoPrompt?: string
    stillPath: string
    userExtraPrompt?: string
    durationSeconds?: number
    aspectRatio?: string
    phase?: 'keyframe' | 'confirm-video' | 'review-prompt'
  }
}

export interface MediaGenPrepResult {
  path: string
  panelLayout?: string
  artStyle?: string
  usedEdit?: boolean
  promptUsed?: string
  sheetVariant?: string
  plateVariant?: string
  galleryLabel?: string
  layer?: string
  forcePureLayout?: boolean
}

function entityLabel(
  t: (k: string, o?: Record<string, unknown>) => string,
  entityType?: string
): string {
  if (!entityType) return ''
  const key = `mediaGen.entity.${entityType}`
  const v = t(key)
  return v === key ? entityType : v
}

function sectionHeading(
  t: (k: string, o?: Record<string, unknown>) => string,
  s: MediaGenMaterialSection
): string {
  return translateMediaGenSectionTitle(
    { title: s.title, entityType: s.entityType, id: s.id },
    t
  )
}

function numberedSectionHeading(
  t: (k: string, o?: Record<string, unknown>) => string,
  s: MediaGenMaterialSection,
  refNos: Map<string, number>
): string {
  const heading = sectionHeading(t, s)
  const n = refNos.get(s.id)
  if (n == null) return heading
  return `${t('mediaGen.refIndex', { n })} · ${heading}`
}

export function MediaGenPrepModal({
  open,
  request,
  onClose,
  onGenerated,
  onSaveDraft,
  onVideoDone
}: {
  open: boolean
  request: MediaGenPrepOpenRequest | null
  onClose: () => void
  /** Image accept / still ready for host (gallery draft). */
  onGenerated: (result: MediaGenPrepResult) => void
  /** Persist video mid-flow draft (compatible with hasVideoPrepDraft keys). */
  onSaveDraft?: (payload: {
    kind: string
    polishedPrompt: string
    videoPrompt: string
    stillPath: string
    userExtraPrompt: string
    durationSeconds: number
    aspectRatio: string
    sourceImagePath?: string | null
    queueIndex?: number
    queueTotal?: number
    queueRemaining?: string[]
  }) => void
  /** After video success — host may start next queue item. */
  onVideoDone?: (detail: {
    kind: string
    path: string
    stillPath: string | null
    queueRemaining?: string[]
    queueIndex?: number
    queueTotal?: number
    introTemplateId?: string | null
  }) => void
}): JSX.Element | null {
  const { t, i18n } = useTranslation()
  const { pick } = useOptionalPromptTemplate()
  const [mediaTemplateId, setMediaTemplateId] = useState<string | null>(null)
  const mode = request
    ? mediaGenMode(request.kind as MediaGenKind)
    : 'image'
  const shellSteps = shellStepsForMode(mode)

  const waitStartedAt = useRef(Date.now())
  const beginWait = (): void => {
    waitStartedAt.current = Date.now()
  }
  const settleWait = (
    outcome: 'succeeded' | 'failed' | 'degraded',
    kind: 'text' | 'image' | 'video',
    label: string
  ): void => {
    notifyJobSettledSafe({
      outcome,
      kind,
      label,
      startedAt: waitStartedAt.current,
      tagScope: request?.kind ?? kind
    })
  }

  const [phase, setPhase] = useState<MediaGenShellPhase>('loading-extract')
  const [sections, setSections] = useState<MediaGenMaterialSection[]>([])
  const [editBaseSectionId, setEditBaseSectionId] = useState<string | null>(
    null
  )
  const [fallbackPrompt, setFallbackPrompt] = useState('')
  const [taskHint, setTaskHint] = useState('')
  const [hardRules, setHardRules] = useState<string | null>(null)
  const [genOptions, setGenOptions] = useState<{
    panelLayout?: string
    artStyle?: string
    useIdentityEdit: boolean
    sheetVariant?: string
    plateVariant?: string
    forcePureLayout?: boolean
    galleryLabel?: string
    layer?: string
    aspectRatio?: string
  }>({ useIdentityEdit: false })
  const [polishedPrompt, setPolishedPrompt] = useState('')
  /** Video director prompt (second polish after keyframe). */
  const [videoPrompt, setVideoPrompt] = useState('')
  const [userExtra, setUserExtra] = useState('')
  const [introTemplateId, setIntroTemplateId] = useState<IntroVideoTemplateId>(
    DEFAULT_INTRO_VIDEO_TEMPLATE
  )
  const [durationSeconds, setDurationSeconds] = useState(10)
  const [polishedFlag, setPolishedFlag] = useState(false)
  const [imageCount, setImageCount] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [resultPath, setResultPath] = useState<string | null>(null)
  const [resultMeta, setResultMeta] = useState<MediaGenPrepResult | null>(null)
  const [videoPath, setVideoPath] = useState<string | null>(null)
  /** Continuity / skip-still path returned from extract */
  const [existingStillPath, setExistingStillPath] = useState<string | null>(
    null
  )

  const locked = isMediaGenPrepPhaseLocked(phase) || busy
  const localeTag = PromptCatalog.locale(i18n.language)
  const videoAspect =
    request?.aspectRatio === '9:16' || request?.aspectRatio === '16:9'
      ? request.aspectRatio
      : genOptions.aspectRatio === '9:16' || genOptions.aspectRatio === '16:9'
        ? genOptions.aspectRatio
        : '16:9'
  const videoDirectorFallback = useMemo(
    () =>
      buildMediaGenVideoDirectorFallback({
        locale: localeTag,
        seconds: durationSeconds || request?.durationSeconds || 10,
        aspectRatio: videoAspect,
        stillPrompt: polishedPrompt,
        beatText:
          sections.find((s) => s.id === 'beat_profile')?.text ?? null
      }),
    [
      localeTag,
      durationSeconds,
      request?.durationSeconds,
      videoAspect,
      polishedPrompt,
      sections
    ]
  )

  const videoUserExtra = mergeIntroTemplateUserExtra(
    introTemplateId,
    userExtra.trim() || null,
    i18n.language
  )

  useEffect(() => {
    if (phase !== 'confirm-video') return
    const current = videoPrompt.trim() || polishedPrompt.trim()
    if (
      looksLikeEnglishKeyframeTaskHint(current) &&
      videoDirectorFallback
    ) {
      setVideoPrompt(rewriteDirectorSealWording(videoDirectorFallback, localeTag))
      return
    }
    if (!current) return
    const rewritten = rewriteDirectorSealWording(current, localeTag)
    if (rewritten !== current) setVideoPrompt(rewritten)
  }, [
    phase,
    videoPrompt,
    polishedPrompt,
    localeTag,
    videoDirectorFallback
  ])

  const loadExtract = useCallback(async (
    templateOverride?: IntroVideoTemplateId
  ): Promise<void> => {
    if (!request) return
    setMediaTemplateId(null)
    setPhase('loading-extract')
    setErrorMessage(null)
    beginWait()
    const cameraId =
      templateOverride ??
      parseIntroVideoTemplateId(request.introTemplateId) ??
      parseIntroVideoTemplateId(request.queueIntroTemplateId) ??
      introTemplateId
    try {
      const r = await getApi().mediaGen.extract({
        kind: request.kind,
        actionId: request.actionId,
        characterId: request.characterId,
        sceneId: request.sceneId,
        propId: request.propId,
        storyId: request.storyId,
        costumeId: request.costumeId,
        entryId: request.entryId,
        pageId: request.pageId,
        panelLayout: request.panelLayout,
        artStyle: request.artStyle,
        sheetVariant: request.sheetVariant,
        plateVariant: request.plateVariant,
        galleryIdentityPaths: request.galleryIdentityPaths,
        preferIdentityEdit: request.preferIdentityEdit,
        costumeDescription: request.costumeDescription,
        atmosphereDescription: request.atmosphereDescription,
        durationSeconds: request.durationSeconds,
        skipStillIfExists:
          request.skipStillIfExists || Boolean(request.resumeDraft?.stillPath),
        sourceImagePath: request.sourceImagePath,
        locale: i18n.language,
        shotId: request.shotId,
        propIds: request.propIds,
        comicVideoScheme: request.comicVideoScheme,
        pageFormat: request.pageFormat,
        shotType: request.shotType,
        keyArtMakeMethod: request.keyArtMakeMethod,
        forcePureLayout: request.preferIdentityEdit === false,
        continuityMode: request.continuityMode,
        motionPriority: request.motionPriority,
        advancedIdentity: request.advancedIdentity,
        identityCollage: request.identityCollage,
        lookPackId: request.lookPackId,
        introTemplateId: mediaGenKindUsesCameraTemplate(request.kind)
          ? cameraId
          : undefined
      } as never)
      setSections(r.sections as MediaGenMaterialSection[])
      setEditBaseSectionId(r.editBaseSectionId ?? null)
      setFallbackPrompt(
        rewriteDirectorSealWording(r.fallbackPrompt ?? '', localeTag)
      )
      setTaskHint(r.taskHint ?? '')
      setHardRules(r.hardRules ?? null)
      setGenOptions({
        ...r.genOptions,
        aspectRatio:
          request.aspectRatio ||
          request.resumeDraft?.aspectRatio ||
          (r.genOptions as { aspectRatio?: string }).aspectRatio
      })
      const resume = request.resumeDraft
      const existing =
        resume?.stillPath?.trim() ||
        (r as { existingStillPath?: string | null }).existingStillPath?.trim() ||
        request.sourceImagePath?.trim() ||
        null
      setExistingStillPath(existing)
      setDurationSeconds(
        resume?.durationSeconds ?? request.durationSeconds ?? 10
      )
      setUserExtra(
        resume?.userExtraPrompt?.trim() ||
          (typeof request.userExtraPrompt === 'string'
            ? request.userExtraPrompt.trim()
            : '') ||
          ''
      )
      setIntroTemplateId(cameraId)
      setVideoPath(null)
      if (resume?.stillPath?.trim() && resume.polishedPrompt?.trim()) {
        // Resume draft: land on keyframe / confirm-video with prompts ready
        setPolishedPrompt(
          rewriteDirectorSealWording(resume.polishedPrompt, localeTag)
        )
        const resumeSeconds =
          resume.durationSeconds ?? request.durationSeconds ?? 10
        const resumeAspect =
          resume.aspectRatio ||
          request.aspectRatio ||
          (r.genOptions as { aspectRatio?: string }).aspectRatio ||
          '16:9'
        setVideoPrompt(
          pickVideoDirectorPrompt(
            resume.videoPrompt?.trim() || resume.polishedPrompt,
            buildMediaGenVideoDirectorFallback({
              locale: i18n.language,
              seconds: resumeSeconds,
              aspectRatio: resumeAspect,
              stillPrompt: resume.polishedPrompt,
              beatText:
                (r.sections as MediaGenMaterialSection[]).find(
                  (s) => s.id === 'beat_profile'
                )?.text ?? null
            }),
            i18n.language
          )
        )
        setResultPath(resume.stillPath.trim())
        setResultMeta({
          path: resume.stillPath.trim(),
          promptUsed: resume.polishedPrompt
        })
        const p = resume.phase || 'confirm-video'
        setPhase(
          p === 'review-prompt' || p === 'keyframe' || p === 'confirm-video'
            ? p
            : 'confirm-video'
        )
        settleWait('succeeded', 'text', t('aiJobs.step.start'))
        return
      }
      setPolishedPrompt('')
      setVideoPrompt('')
      setResultPath(null)
      setResultMeta(null)
      setPhase('materials')
      settleWait('succeeded', 'text', t('aiJobs.step.start'))
    } catch (e) {
      setErrorMessage(formatUserError(formatIpcError(e), t))
      setPhase('error')
      settleWait('failed', 'text', t('aiJobs.step.start'))
    }
    // t / settleWait are stable enough; extra deps retrigger extract forever
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, i18n.language])

  useEffect(() => {
    if (!open || !request) return
    void loadExtract()
    // Re-extract when entity / kind / package / gallery selection changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    open,
    request?.kind,
    request?.actionId,
    request?.characterId,
    request?.sceneId,
    request?.propId,
    request?.storyId,
    request?.entryId,
    request?.costumeId,
    request?.sheetVariant,
    request?.plateVariant,
    request?.artStyle,
    request?.preferIdentityEdit,
    request?.costumeDescription,
    request?.atmosphereDescription,
    // gallery paths: join so array identity changes still re-extract
    (request?.galleryIdentityPaths ?? []).join('|'),
    loadExtract
  ])

  const groups = useMemo(() => groupMaterialSections(sections), [sections])

  const imageRefNos = useMemo(() => imageRefNumberById(sections), [sections])

  const editBaseCandidates = useMemo(
    () =>
      sections.filter(
        (s) => s.include && s.canBeEditBase && s.imagePath?.trim()
      ),
    [sections]
  )

  const toggleInclude = (id: string): void => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s
        const next = !s.include
        return { ...s, include: next }
      })
    )
    // If un-including current edit base, clear it
    setEditBaseSectionId((cur) => {
      if (cur !== id) return cur
      return null
    })
  }

  const setAllInGroup = (
    list: MediaGenMaterialSection[],
    include: boolean
  ): void => {
    const ids = new Set(list.map((s) => s.id))
    setSections((prev) =>
      prev.map((s) => (ids.has(s.id) ? { ...s, include } : s))
    )
    if (!include) {
      setEditBaseSectionId((cur) =>
        cur && ids.has(cur) ? null : cur
      )
    }
  }

  const handlePolish = async (): Promise<void> => {
    const picked = mediaTemplateId || (await pick('media'))
    if (!picked) return
    setMediaTemplateId(picked)
    setBusy(true)
    setPhase('loading-polish')
    setErrorMessage(null)
    beginWait()
    try {
      const included = sections.filter((s) => s.include)
      // Always image director for the still / keyframe pipeline (video kinds too)
      const r = await getApi().mediaGen.polish({
        kind: request!.kind,
        includedSections: included as never,
        fallbackPrompt,
        taskHint,
        hardRules,
        locale: i18n.language,
        mode: 'image',
        promptTemplateId: picked
      } as never)
      setPolishedPrompt(rewriteDirectorSealWording(r.polishedPrompt, localeTag))
      setPolishedFlag(r.polished)
      setImageCount(r.imageCount)
      setVideoPrompt('')
      setPhase('review-prompt')
      settleWait('succeeded', 'text', t('aiJobs.step.llm'))
    } catch (e) {
      setErrorMessage(formatUserError(formatIpcError(e), t))
      setPhase('materials')
      settleWait('failed', 'text', t('aiJobs.step.llm'))
    } finally {
      setBusy(false)
    }
  }

  /** Second polish: motion director prompt for image-to-video (uses keyframe as ref). */
  const prepareVideoConfirm = async (): Promise<void> => {
    if (!request || !resultPath) return
    const included = sections.filter((s) => s.include)
    const seconds = durationSeconds || request.durationSeconds || 10
    const aspect = videoAspect
    const videoFallback = buildMediaGenVideoDirectorFallback({
      locale: localeTag,
      seconds,
      aspectRatio: aspect,
      stillPrompt: polishedPrompt.trim(),
      beatText: included.find((s) => s.id === 'beat_profile')?.text ?? null
    })
    // Stay on step 4: seed fallback immediately so stepper never jumps to 優化.
    if (!videoPrompt.trim()) {
      setVideoPrompt(videoFallback)
    }
    setBusy(true)
    setPhase('confirm-video')
    setErrorMessage(null)
    beginWait()
    try {
      const keyframeSection: MediaGenMaterialSection = {
        id: 'keyframe_still',
        kind: 'ref-image',
        title: PromptCatalog.t(localeTag, 'mediaGen.directorFallback'),
        entityType: 'continuity',
        imagePath: resultPath,
        text: PromptCatalog.t(localeTag, 'mediaGen.directorFallback'),
        include: true,
        canBeEditBase: false,
        group: 'refs'
      }
      const userTextOverride = buildMediaGenVideoPolishUserOverride({
        kind: request.kind,
        locale: localeTag,
        seconds,
        aspectRatio: aspect,
        hasRefImage: true,
        fallbackPrompt: videoFallback,
        hardRules,
        includedSections: [...included, keyframeSection],
        revisionPrompt: videoUserExtra,
        promptTemplateId: mediaTemplateId,
        comicVideoScheme:
          request.comicVideoScheme ||
          (genOptions as { comicVideoScheme?: 'page' | 'drama' })
            .comicVideoScheme
      })
      const r = await getApi().mediaGen.polish({
        kind: request.kind,
        includedSections: [...included, keyframeSection] as never,
        fallbackPrompt: videoFallback,
        taskHint: PromptCatalog.t(localeTag, 'mediaGen.videoTaskHint', {
          kind: request.kind
        }),
        hardRules,
        locale: localeTag,
        mode: 'video',
        userTextOverride: userTextOverride || undefined,
        promptTemplateId: mediaTemplateId
      } as never)
      setVideoPrompt(
        pickVideoDirectorPrompt(r.polishedPrompt, videoFallback, localeTag)
      )
      setPolishedFlag(r.polished)
      setPhase('confirm-video')
      settleWait('succeeded', 'text', t('aiJobs.step.llm'))
    } catch (e) {
      setErrorMessage(formatUserError(formatIpcError(e), t))
      setVideoPrompt(videoFallback)
      setPhase('confirm-video')
      settleWait('failed', 'text', t('aiJobs.step.llm'))
    } finally {
      setBusy(false)
    }
  }

  const resolveSourceStill = (): string | null => {
    if (!request) return null
    const baseSec = sections.find((s) => s.id === editBaseSectionId)
    const fromEdit =
      baseSec?.include &&
      baseSec.canBeEditBase &&
      baseSec.imagePath?.trim()
        ? baseSec.imagePath.trim()
        : null
    if (fromEdit) return fromEdit
    if (existingStillPath?.trim()) return existingStillPath.trim()
    const fromReq = request.sourceImagePath?.trim() || null
    if (fromReq) return fromReq
    if (request.kind === 'character-photoshoot-clip') return null
    const fromGallery =
      request.galleryIdentityPaths?.find((p) => p?.trim())?.trim() || null
    if (fromGallery) return fromGallery
    const fromSections = sections
      .filter((s) => s.include && s.imagePath?.trim())
      .map((s) => s.imagePath!.trim())
    return fromSections[0] ?? null
  }

  const runGenerateStill = async (): Promise<void> => {
    if (!request || !polishedPrompt.trim()) return
    setBusy(true)
    setPhase('loading-generate')
    setErrorMessage(null)
    beginWait()
    try {
      const finalPrompt = [polishedPrompt.trim(), userExtra.trim()]
        .filter(Boolean)
        .join('\n\n')
      // Intro / clip: reuse existing gallery still as keyframe (parity with videoPrep skipStill)
      if (request.skipStillIfExists && mode === 'video') {
        const src = resolveSourceStill()
        if (src) {
          const meta: MediaGenPrepResult = {
            path: src,
            artStyle: genOptions.artStyle ?? request.artStyle ?? undefined,
            usedEdit: false,
            promptUsed: finalPrompt,
            galleryLabel: genOptions.galleryLabel
          }
          setResultPath(src)
          setResultMeta(meta)
          setPhase('keyframe')
          settleWait('succeeded', 'image', t('mediaGen.generateImage'))
          return
        }
      }
      const baseSec = sections.find((s) => s.id === editBaseSectionId)
      const editBasePath =
        baseSec?.include && baseSec.canBeEditBase
          ? baseSec.imagePath?.trim() || null
          : null
      const forcePure = genOptions.forcePureLayout === true
      const useIdentityEdit = Boolean(editBasePath) && !forcePure
      const isTimeline =
        request.kind === 'timeline-still' || request.kind === 'timeline-clip'
      const persistNow =
        isTimeline ||
        request.kind === 'comic-page' ||
        request.kind === 'key-art' ||
        request.kind === 'character-photoshoot'
      const includedPaths = sections
        .filter((s) => s.include && s.imagePath?.trim())
        .map((s) => s.imagePath!.trim())
      const r = await getApi().mediaGen.generateImage({
        kind: request.kind,
        actionId: request.actionId,
        characterId: request.characterId,
        sceneId: request.sceneId,
        propId: request.propId,
        storyId: request.storyId,
        entryId: request.entryId,
        pageId: request.pageId,
        costumeId: request.costumeId,
        polishedPrompt: finalPrompt,
        editBasePath: forcePure ? null : editBasePath,
        useIdentityEdit,
        panelLayout: genOptions.panelLayout ?? request.panelLayout,
        artStyle: genOptions.artStyle ?? request.artStyle,
        sheetVariant:
          genOptions.sheetVariant ?? request.sheetVariant ?? undefined,
        plateVariant:
          genOptions.plateVariant ?? request.plateVariant ?? undefined,
        forcePureLayout: forcePure,
        galleryIdentityPaths: includedPaths,
        galleryLabel: genOptions.galleryLabel,
        hardRules,
        pageFormat:
          request.pageFormat ||
          (genOptions as { pageFormat?: 'tall' | 'square' | 'wide' })
            .pageFormat,
        shotType: request.shotType,
        keyArtMakeMethod: request.keyArtMakeMethod,
        shotId: request.shotId,
        propIds: request.propIds,
        // Timeline refine writes continuity still immediately
        persist: persistNow
      } as never)
      const meta: MediaGenPrepResult = {
        path: r.path,
        panelLayout: r.panelLayout,
        artStyle: r.artStyle,
        usedEdit: r.usedEdit,
        promptUsed: r.promptUsed || finalPrompt,
        sheetVariant: r.sheetVariant ?? genOptions.sheetVariant,
        plateVariant: r.plateVariant ?? genOptions.plateVariant,
        galleryLabel: r.galleryLabel ?? genOptions.galleryLabel,
        layer: r.layer ?? genOptions.layer,
        forcePureLayout: r.forcePureLayout ?? forcePure
      }
      setResultPath(r.path)
      setResultMeta(meta)
      if (mode === 'video') {
        setPhase('keyframe')
      } else {
        setPhase('result')
      }
      settleWait('succeeded', 'image', t('mediaGen.generateImage'))
    } catch (e) {
      setErrorMessage(formatUserError(formatIpcError(e), t))
      setPhase(mode === 'video' ? 'review-prompt' : 'review-prompt')
      settleWait('failed', 'image', t('mediaGen.generateImage'))
    } finally {
      setBusy(false)
    }
  }

  const handleConfirmVideo = async (): Promise<void> => {
    const pro = pickVideoDirectorPrompt(
      videoPrompt.trim() || polishedPrompt.trim(),
      videoDirectorFallback,
      localeTag
    )
    if (!request || !resultPath || !pro) return
    setBusy(true)
    setPhase('loading-video')
    setErrorMessage(null)
    beginWait()
    try {
      const entityIds = {
        characterId: request.characterId,
        sceneId: request.sceneId,
        propId: request.propId,
        costumeId: request.costumeId,
        actionId: request.actionId,
        storyId: request.storyId,
        entryId: request.entryId,
        pageId: request.pageId,
        shotId: request.shotId
      }
      // Prefer generated keyframe as video ref; keep original gallery path as source
      const sourceStill =
        request.kind === 'character-photoshoot-clip'
          ? resultPath
          : request.sourceImagePath?.trim() ||
            request.galleryIdentityPaths?.[0]?.trim() ||
            resultPath
      const ar =
        request.aspectRatio ||
        genOptions.aspectRatio ||
        '16:9'
      const aspectRatio =
        ar === '9:16' || ar === '16:9' ? ar : '16:9'
      const r = await getApi().videoPrep.confirm({
        kind: request.kind as
          | 'character-intro'
          | 'scene-intro'
          | 'prop-intro'
          | 'costume-intro'
          | 'action-intro'
          | 'comic-intro'
          | 'timeline-clip'
          | 'character-photoshoot-clip',
        professionalPrompt: pro,
        userExtraPrompt: videoUserExtra,
        stillPath: resultPath,
        sourceImagePath: sourceStill,
        ...entityIds,
        durationSeconds: durationSeconds || request.durationSeconds || 10,
        aspectRatio,
        locale: i18n.language,
        comicVideoScheme:
          request.comicVideoScheme ||
          (genOptions as { comicVideoScheme?: 'page' | 'drama' })
            .comicVideoScheme
      })
      if ((r as { degraded?: boolean }).degraded) {
        setErrorMessage(t('pipeline.clipDoneStub'))
        setPhase('confirm-video')
        settleWait('degraded', 'video', t('notify.videoReady'))
        return
      }
      setVideoPath(r.path)
      setPhase('video-done')
      settleWait('succeeded', 'video', t('notify.videoReady'))
      // Same event as VideoPrepHost — pages reload gallery introVideoPath + play buttons
      window.dispatchEvent(
        new CustomEvent('idm:video-prep-done', {
          detail: {
            kind: request.kind,
            entityIds,
            shotId: request.shotId,
            queueRemaining: request.queueRemaining ?? [],
            degraded: Boolean((r as { degraded?: boolean }).degraded),
            path: r.path,
            gallery: r.gallery,
            photoBook: (r as { photoBook?: unknown }).photoBook,
            stillPath: resultPath,
            sourceImagePath:
              request.kind === 'character-photoshoot-clip'
                ? resultPath
                : request.sourceImagePath ||
                  request.galleryIdentityPaths?.[0] ||
                  resultPath
          }
        })
      )
      onVideoDone?.({
        kind: request.kind,
        path: r.path,
        stillPath: resultPath,
        queueRemaining: request.queueRemaining,
        queueIndex: request.queueIndex,
        queueTotal: request.queueTotal,
        introTemplateId
      })
    } catch (e) {
      setErrorMessage(formatUserError(formatIpcError(e), t))
      setPhase('confirm-video')
      settleWait('failed', 'video', t('notify.videoReady'))
    } finally {
      setBusy(false)
    }
  }

  const handleSaveDraft = (): void => {
    if (!request || !resultPath || !onSaveDraft) return
    const pro = pickVideoDirectorPrompt(
      videoPrompt.trim() || polishedPrompt.trim(),
      videoDirectorFallback,
      localeTag
    )
    if (!pro) return
    const ar =
      request.aspectRatio === '9:16' || request.aspectRatio === '16:9'
        ? request.aspectRatio
        : genOptions.aspectRatio === '9:16' || genOptions.aspectRatio === '16:9'
          ? genOptions.aspectRatio
          : '16:9'
    onSaveDraft({
      kind: request.kind,
      polishedPrompt: polishedPrompt.trim() || pro,
      videoPrompt: pro,
      stillPath: resultPath,
      userExtraPrompt: userExtra.trim(),
      durationSeconds: durationSeconds || request.durationSeconds || 10,
      aspectRatio: ar,
      sourceImagePath:
        request.kind === 'character-photoshoot-clip'
          ? resultPath
          : request.sourceImagePath ||
            request.galleryIdentityPaths?.[0] ||
            resultPath,
      queueIndex: request.queueIndex,
      queueTotal: request.queueTotal,
      queueRemaining: request.queueRemaining
    })
  }

  const acceptImageResult = (): void => {
    if (!resultMeta) return
    onGenerated(resultMeta)
    onClose()
  }

  if (!open || !request) return null
  if (typeof document === 'undefined') return null

  const includedCount = sections.filter((s) => s.include).length
  const includedImageSections = sections.filter(
    (s) => s.include && s.imagePath?.trim()
  )
  const includedImages = includedImageSections.length
  const includedTextOnly = sections.filter(
    (s) => s.include && !s.imagePath?.trim()
  )
  const composerRefTags = buildComposerRefTags(sections, editBaseSectionId)

  const stepIndex = shellPhaseToStepIndex(phase, mode)
  const kindKey = `mediaGen.kind.${request.kind}`
  const kindRaw = t(kindKey)
  const kindLabel = kindRaw === kindKey ? request.kind : kindRaw
  const shellTitle =
    mode === 'video'
      ? `${t('mediaGen.titleVideo')} · ${kindLabel}`
      : `${t('mediaGen.titleImage')} · ${kindLabel}`
  const shellSubtitle =
    mode === 'video' ? t('mediaGen.subtitleVideo') : t('mediaGen.subtitleImage')

  const renderSectionRow = (s: MediaGenMaterialSection): JSX.Element => {
    const openTech = expandedId === s.id
    return (
      <div
        key={s.id}
        className={`flex gap-3 rounded-xl border p-3 ${
          s.include
            ? 'border-brand-600/40 bg-brand-950/15'
            : 'border-ink-800 bg-ink-900/30 opacity-80'
        }`}
      >
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 shrink-0 accent-brand-500"
          checked={s.include}
          onChange={() => toggleInclude(s.id)}
          aria-label={numberedSectionHeading(t, s, imageRefNos)}
        />
        {s.imagePath?.trim() ? (
          <SectionThumb filePath={s.imagePath.trim()} />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-ink-700 bg-ink-900 text-[10px] text-ink-500">
            {t('mediaGen.textOnly')}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-ink-50">
              {numberedSectionHeading(t, s, imageRefNos)}
            </span>
            {s.entityType ? (
              <span className="rounded-full border border-ink-700 px-1.5 py-0.5 text-[10px] text-ink-400">
                {entityLabel(t, s.entityType)}
              </span>
            ) : null}
            {s.refRole ? (
              <span className="rounded-full border border-ink-600 px-1.5 py-0.5 text-[10px] text-ink-300">
                {t(`mediaGen.refRole.${s.refRole}`)}
              </span>
            ) : null}
            {editBaseSectionId === s.id ? (
              <span className="rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                {t('mediaGen.reviewEditBaseBadge')}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-[11px] text-ink-400">
            {s.imagePath?.trim()
              ? t('mediaGen.rowHintImage')
              : t('mediaGen.rowHintText')}
          </p>
          <button
            type="button"
            className="mt-1 text-[11px] text-ink-500 underline hover:text-ink-300"
            onClick={() => setExpandedId(openTech ? null : s.id)}
          >
            {openTech ? t('mediaGen.hideTech') : t('mediaGen.showTech')}
          </button>
          {openTech ? (
            <pre className="mt-1 max-h-24 overflow-y-auto whitespace-pre-wrap rounded-lg bg-ink-950/80 p-2 font-mono text-[10px] leading-relaxed text-ink-400">
              {s.text}
            </pre>
          ) : null}
        </div>
      </div>
    )
  }

  const renderGroup = (
    title: string,
    hint: string,
    list: MediaGenMaterialSection[]
  ): JSX.Element | null => {
    if (list.length === 0) return null
    return (
      <section className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-300">
              {title}
            </h3>
            <p className="text-[11px] text-ink-500">{hint}</p>
          </div>
          <div className="flex gap-2 text-[11px]">
            <button
              type="button"
              className="text-ink-400 underline hover:text-ink-200"
              onClick={() => setAllInGroup(list, true)}
            >
              {t('mediaGen.selectAll')}
            </button>
            <button
              type="button"
              className="text-ink-400 underline hover:text-ink-200"
              onClick={() => setAllInGroup(list, false)}
            >
              {t('mediaGen.selectNone')}
            </button>
          </div>
        </div>
        <div className="space-y-2">{list.map(renderSectionRow)}</div>
      </section>
    )
  }

  const node = (
    <div
      className="fixed inset-0 z-[200] flex items-stretch justify-center bg-ink-950/90 p-0 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-busy={locked}
      aria-label={shellTitle}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        data-tour="mediagen-composer"
        className="relative flex h-[100dvh] max-h-[100dvh] w-full max-w-4xl flex-col overflow-hidden border-0 border-ink-700/85 bg-ink-950/95 shadow-glow-fusion backdrop-blur-2xl sm:h-auto sm:max-h-[94vh] sm:rounded-3xl sm:border pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div
          className="ysk-gradient-bar pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-95"
          aria-hidden
        />
        <header className="shrink-0 border-b border-ink-800/85 bg-ink-900/50 px-5 py-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    mode === 'video'
                      ? 'bg-violet-950/85 text-violet-200 ring-1 ring-violet-500/50'
                      : 'bg-mint-950/75 text-mint-200 ring-1 ring-mint-400/45'
                  }`}
                >
                  {mode === 'video'
                    ? t('mediaGen.modePillVideo')
                    : t('mediaGen.modePillImage')}
                </span>
                <h2 className="text-base font-extrabold tracking-tight text-ink-50">
                  {shellTitle}
                </h2>
                <span className="rounded-full border border-ink-700/80 bg-ink-950/80 px-2.5 py-0.5 font-mono text-[10px] text-mint-300">
                  @Image {includedImages}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-ink-400">{shellSubtitle}</p>
            </div>
            <button
              type="button"
              className="shrink-0 rounded-full border border-ink-700/80 bg-ink-900/80 px-3 py-1 text-sm text-ink-200 transition hover:border-mint-400/50 hover:bg-ink-800 disabled:opacity-40"
              disabled={locked}
              onClick={onClose}
              aria-label={t('common.cancel')}
            >
              ✕
            </button>
          </div>
          <ol className="mt-3 flex gap-1.5 rounded-full border border-ink-800/80 bg-ink-950/80 p-1 text-[10px] sm:gap-2 sm:text-[11px]">
            {shellSteps.map((stepId, i) => {
              const label = t(`mediaGen.steps.${shellStepLabelKey(stepId)}`)
              const done = i < stepIndex
              const current = i === stepIndex
              return (
                <li
                  key={stepId}
                  className={`min-w-0 flex-1 rounded-full px-1.5 py-1.5 text-center font-semibold transition-all sm:px-2.5 ${
                    current
                      ? 'idm-cta-fusion text-white shadow-sm'
                      : done
                        ? 'bg-mint-950/50 text-mint-300 ring-1 ring-mint-500/30'
                        : 'text-ink-500'
                  }`}
                >
                  <span className="hidden sm:inline">
                    {done ? '✓ ' : `${i + 1}. `}
                  </span>
                  <span className="sm:hidden">{done ? '✓' : i + 1}</span>
                  <span className="ml-0.5 sm:ml-0">{label}</span>
                </li>
              )
            })}
          </ol>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {(phase === 'loading-extract' ||
            phase === 'loading-polish' ||
            phase === 'loading-generate' ||
            phase === 'loading-video') && (
            <div className="flex min-h-[12rem] flex-col items-center justify-center gap-2 py-10">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
              <p className="text-sm text-ink-300">
                {phase === 'loading-extract'
                  ? t('mediaGen.phase.extract')
                  : phase === 'loading-polish'
                    ? t('mediaGen.phase.polish', { count: includedImages })
                    : phase === 'loading-video'
                      ? t('mediaGen.phase.loadingVideo')
                      : mode === 'video'
                        ? t('mediaGen.phase.loadingKeyframe')
                        : t('mediaGen.phase.generate')}
              </p>
            </div>
          )}

          {phase === 'error' && (
            <div className="space-y-3 py-6">
              <p className="text-sm text-rose-300">{errorMessage}</p>
              <Button onClick={() => void loadExtract()}>
                {t('common.retry')}
              </Button>
            </div>
          )}

          {phase === 'materials' && (
            <div className="space-y-5">
              {errorMessage ? (
                <p className="text-[12px] text-rose-300">{errorMessage}</p>
              ) : null}

              {request && mediaGenKindUsesCameraTemplate(request.kind) ? (
                <IntroTemplateField
                  value={introTemplateId}
                  onChange={(id) => {
                    setIntroTemplateId(id)
                    if (phase === 'materials') void loadExtract(id)
                  }}
                  disabled={locked}
                  boxed
                />
              ) : null}

              {/* Mode callout — multi vs single edit base */}
              <div className="rounded-xl border border-ink-700 bg-ink-900/50 p-3">
                <h3 className="text-xs font-semibold text-ink-200">
                  {t('mediaGen.modeTitle')}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-400">
                  {t('mediaGen.modeExplain')}
                </p>
                <div className="mt-3 space-y-2">
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-ink-800 p-2 hover:bg-ink-900">
                    <input
                      type="radio"
                      name="genMode"
                      className="mt-0.5 accent-brand-500"
                      checked={!editBaseSectionId}
                      onChange={() => setEditBaseSectionId(null)}
                    />
                    <span>
                      <span className="block text-[12px] font-medium text-ink-100">
                        {t('mediaGen.modePure')}
                      </span>
                      <span className="block text-[11px] text-ink-500">
                        {t('mediaGen.modePureHint')}
                      </span>
                    </span>
                  </label>
                  <div
                    className={`rounded-lg border border-ink-800 p-2 ${
                      editBaseCandidates.length === 0
                        ? 'opacity-50'
                        : ''
                    }`}
                  >
                    <label
                      className={`flex items-start gap-2 ${
                        editBaseCandidates.length === 0
                          ? 'cursor-not-allowed'
                          : 'cursor-pointer'
                      }`}
                    >
                      <input
                        type="radio"
                        name="genMode"
                        className="mt-0.5 accent-brand-500"
                        disabled={editBaseCandidates.length === 0}
                        checked={Boolean(editBaseSectionId)}
                        onChange={() => {
                          if (editBaseCandidates[0]) {
                            setEditBaseSectionId(editBaseCandidates[0].id)
                          }
                        }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12px] font-medium text-ink-100">
                          {t('mediaGen.modeEdit')}
                        </span>
                        <span className="block text-[11px] text-ink-500">
                          {t('mediaGen.modeEditHint')}
                        </span>
                      </span>
                    </label>
                    {editBaseSectionId ? (
                      <ImageOptionPicker
                        value={editBaseSectionId}
                        ariaLabel={t('mediaGen.editBasePicker')}
                        options={editBaseCandidates.map((s) => ({
                          id: s.id,
                          filePath: s.imagePath!.trim(),
                          label: numberedSectionHeading(t, s, imageRefNos)
                        }))}
                        onChange={(id) => setEditBaseSectionId(id)}
                      />
                    ) : null}
                  </div>
                </div>
              </div>

              {renderGroup(
                t('mediaGen.groupRefs'),
                t('mediaGen.groupRefsHint'),
                groups.refs
              )}
              {renderGroup(
                t('mediaGen.groupTask'),
                t('mediaGen.groupTaskHint'),
                groups.task
              )}
              {renderGroup(
                t('mediaGen.groupRules'),
                t('mediaGen.groupRulesHint'),
                groups.rules
              )}

              <p className="text-[11px] text-ink-500">
                {t('mediaGen.selectedSummary', {
                  sections: includedCount,
                  images: includedImages
                })}
              </p>
            </div>
          )}

          {phase === 'review-prompt' && (
            <div className="space-y-3">
              {errorMessage ? (
                <p className="text-[12px] text-rose-300">{errorMessage}</p>
              ) : null}
              <p className="text-[12px] text-ink-400">
                {polishedFlag
                  ? t('mediaGen.polishOk', { count: imageCount })
                  : t('mediaGen.polishFallback')}
              </p>

              {/* Reference stills used in multi-vision polish */}
              <div className="rounded-xl border border-ink-700 bg-ink-900/40 p-3">
                <h3 className="text-xs font-semibold text-ink-200">
                  {t('mediaGen.reviewRefsTitle')}
                </h3>
                <p className="mt-0.5 text-[11px] text-ink-500">
                  {t('mediaGen.reviewRefsHint')}
                </p>
                {includedImageSections.length > 0 ? (
                  <ul className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    {includedImageSections.map((s) => {
                      const isBase = editBaseSectionId === s.id
                      const heading = sectionHeading(t, s)
                      const refN = imageRefNos.get(s.id)
                      return (
                        <li
                          key={s.id}
                          className={`flex min-w-0 max-w-full items-center gap-3 rounded-xl border p-2 sm:w-[calc(50%-0.25rem)] ${
                            isBase
                              ? 'border-brand-500/70 bg-brand-950/30'
                              : 'border-ink-700 bg-ink-950/50'
                          }`}
                        >
                          <SectionThumb
                            filePath={s.imagePath!.trim()}
                            sizeClass="h-16 w-16 sm:h-20 sm:w-20"
                            fit="contain"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {refN != null ? (
                                <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[10px] font-medium text-ink-200">
                                  {t('mediaGen.refIndex', { n: refN })}
                                </span>
                              ) : null}
                              {isBase ? (
                                <span className="rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                                  {t('mediaGen.reviewEditBaseBadge')}
                                </span>
                              ) : null}
                            </div>
                            <p
                              className="mt-1 truncate text-[12px] font-medium text-ink-100"
                              title={heading}
                            >
                              {heading}
                            </p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <p className="mt-2 text-[11px] text-amber-200/90">
                    {t('mediaGen.reviewRefsNone')}
                  </p>
                )}
                {editBaseSectionId ? (
                  <p className="mt-2 text-[11px] text-ink-400">
                    {t('mediaGen.reviewModeEdit')}
                  </p>
                ) : (
                  <p className="mt-2 text-[11px] text-ink-400">
                    {t('mediaGen.reviewModePure')}
                  </p>
                )}
                {includedTextOnly.length > 0 ? (
                  <p className="mt-1 text-[10px] text-ink-500">
                    {t('mediaGen.reviewTextAlso', {
                      count: includedTextOnly.length
                    })}
                  </p>
                ) : null}
              </div>

              <div>
                <Label>{t('mediaGen.polishPromptImage')}</Label>
                <p className="mb-1.5 text-[10px] text-ink-500">
                  {mode === 'video'
                    ? t('mediaGen.keyframePromptHint')
                    : t('mediaGen.polishPromptImageHint')}
                </p>
                <ComposerAssistBar
                  promptValue={polishedPrompt}
                  onPromptChange={setPolishedPrompt}
                  refTags={composerRefTags}
                  mode={mode}
                  locale={i18n.language}
                  disabled={locked}
                />
                <Textarea
                  size="lg"
                  data-tour="prompt"
                  className="mt-1 min-h-[min(32vh,16rem)] font-mono text-[12px]"
                  value={polishedPrompt}
                  onChange={(e) => setPolishedPrompt(e.target.value)}
                  dir="auto"
                  spellCheck={false}
                />
              </div>
            </div>
          )}

          {/* Image result */}
          {phase === 'result' && resultPath ? (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-ink-300">
                {t('mediaGen.steps.result')}
              </h3>
              <LocalMediaImage
                filePath={resultPath}
                alt={shellTitle}
                maxHeightClass="max-h-[min(50vh,420px)]"
                objectFit="contain"
                showActions={false}
              />
            </div>
          ) : null}

          {/* Video keyframe */}
          {phase === 'keyframe' && resultPath ? (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-ink-300">
                {t('mediaGen.keyframeTitle')}
              </h3>
              <p className="text-[11px] text-ink-500">
                {t('mediaGen.keyframeHint')}
              </p>
              {errorMessage ? (
                <p className="text-[12px] text-rose-300">{errorMessage}</p>
              ) : null}
              <LocalMediaImage
                filePath={resultPath}
                alt={t('mediaGen.keyframeTitle')}
                maxHeightClass="max-h-[min(48vh,400px)]"
                objectFit="contain"
                showActions={false}
              />
              {mode === 'video' ? (
                <IntroTemplateField
                  value={introTemplateId}
                  onChange={setIntroTemplateId}
                  disabled={locked}
                  boxed
                />
              ) : null}
            </div>
          ) : null}

          {/* Confirm video (director polish stays on this step) */}
          {(phase === 'confirm-video' || phase === 'loading-director') &&
          resultPath ? (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
              <div>
                <h3 className="mb-2 text-xs font-semibold text-ink-300">
                  {t('mediaGen.keyframeTitle')}
                </h3>
                <LocalMediaImage
                  filePath={resultPath}
                  alt={t('mediaGen.keyframeTitle')}
                  maxHeightClass="max-h-[min(40vh,320px)]"
                  objectFit="contain"
                  showActions={false}
                />
              </div>
              <div className="space-y-3">
                {errorMessage ? (
                  <p className="text-[12px] text-rose-300">{errorMessage}</p>
                ) : null}
                <div>
                  <Label>{t('mediaGen.polishPromptVideo')}</Label>
                  <p className="mb-1.5 text-[10px] text-ink-500">
                    {t('mediaGen.polishPromptVideoHint')}
                  </p>
                  {busy ? (
                    <p className="mb-1 text-[11px] text-mint-300">
                      {t('mediaGen.phase.director')}
                    </p>
                  ) : null}
                  <ComposerAssistBar
                    promptValue={
                      videoPrompt.trim() ||
                      pickVideoDirectorPrompt(
                        polishedPrompt,
                        videoDirectorFallback,
                        localeTag
                      )
                    }
                    onPromptChange={setVideoPrompt}
                    refTags={composerRefTags}
                    mode="video"
                    locale={i18n.language}
                    disabled={busy}
                  />
                  <Textarea
                    size="lg"
                    data-tour="video-prompt"
                    className="mt-1 min-h-[8rem] font-mono text-[12px]"
                    disabled={busy}
                    value={
                      videoPrompt.trim() ||
                      pickVideoDirectorPrompt(
                        polishedPrompt,
                        videoDirectorFallback,
                        localeTag
                      )
                    }
                    onChange={(e) => setVideoPrompt(e.target.value)}
                    dir="auto"
                    spellCheck={false}
                  />
                </div>
                <IntroTemplateField
                  value={introTemplateId}
                  onChange={setIntroTemplateId}
                  disabled={locked}
                />
                <div>
                  <Label>{t('mediaGen.userExtra')}</Label>
                  <p className="mb-1 text-[10px] text-ink-500">
                    {t('mediaGen.userExtraHint')}
                  </p>
                  <Textarea
                    size="md"
                    value={userExtra}
                    onChange={(e) => setUserExtra(e.target.value)}
                  />
                </div>
                <div>
                  <Label>{t('mediaGen.duration')}</Label>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {[6, 10, 15].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setDurationSeconds(sec)}
                        className={[
                          'rounded-full px-3 py-1 text-xs font-semibold transition',
                          durationSeconds === sec
                            ? 'idm-cta-fusion text-white'
                            : 'border border-ink-700/80 bg-ink-900/80 text-ink-300 hover:border-mint-400/50 hover:text-ink-50'
                        ].join(' ')}
                      >
                        {sec}s
                      </button>
                    ))}
                    <input
                      type="number"
                      min={4}
                      max={15}
                      className="w-20 rounded-full border border-ink-700/80 bg-ink-900/85 px-3 py-1 text-center text-sm text-ink-100"
                      value={durationSeconds}
                      onChange={(e) =>
                        setDurationSeconds(Number(e.target.value) || 10)
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Video done — preview still + play intro (path bound on gallery via event) */}
          {phase === 'video-done' ? (
            <div className="space-y-4 py-2">
              <div className="flex flex-col items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-900/50 text-xl text-emerald-300">
                  ✓
                </div>
                <p className="text-sm font-medium text-ink-100">
                  {t('mediaGen.videoDoneOk')}
                </p>
              </div>
              {errorMessage ? (
                <p className="text-center text-[12px] text-rose-300">
                  {errorMessage}
                </p>
              ) : null}
              {resultPath ? (
                <div className="mx-auto w-full max-w-lg">
                  <LocalMediaImage
                    filePath={resultPath}
                    alt={t('mediaGen.keyframeTitle')}
                    maxHeightClass="max-h-[min(42vh,360px)]"
                    objectFit="contain"
                    showActions
                    introVideoPath={videoPath}
                  />
                </div>
              ) : videoPath ? (
                <p className="truncate text-center text-[11px] text-ink-500">
                  {videoPath}
                </p>
              ) : null}
              <p className="text-center text-[11px] text-ink-500">
                {t('mediaGen.videoDoneGalleryHint')}
              </p>
            </div>
          ) : null}
        </div>

        <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-ink-800 px-4 py-3">
          {phase === 'materials' ? (
            <>
              <Button variant="ghost" disabled={locked} onClick={onClose}>
                {t('common.cancel')}
              </Button>
              <Button
                disabled={locked || includedCount === 0}
                loading={busy}
                onClick={() => void handlePolish()}
              >
                {t('mediaGen.continuePolish')}
              </Button>
            </>
          ) : null}
          {phase === 'review-prompt' ? (
            <>
              <Button
                variant="ghost"
                disabled={locked}
                onClick={() => setPhase('materials')}
              >
                {t('mediaGen.backMaterials')}
              </Button>
              <Button
                variant="secondary"
                disabled={locked}
                loading={busy}
                onClick={() => void handlePolish()}
              >
                {t('mediaGen.repolish')}
              </Button>
              <Button
                disabled={locked || !polishedPrompt.trim()}
                loading={busy}
                onClick={() => void runGenerateStill()}
              >
                {mode === 'video'
                  ? request.skipStillIfExists && resolveSourceStill()
                    ? t('mediaGen.useStillAsKeyframe')
                    : t('mediaGen.generateKeyframe')
                  : t('mediaGen.generateImage')}
              </Button>
            </>
          ) : null}
          {phase === 'result' ? (
            <>
              <Button variant="ghost" onClick={onClose}>
                {t('mediaGen.discardResult')}
              </Button>
              <Button onClick={acceptImageResult}>
                {t('mediaGen.acceptResult')}
              </Button>
            </>
          ) : null}
          {phase === 'keyframe' ? (
            <>
              <Button
                variant="ghost"
                disabled={locked}
                onClick={() => setPhase('review-prompt')}
              >
                {t('mediaGen.backMaterials')}
              </Button>
              {onSaveDraft && resultPath ? (
                <Button
                  variant="secondary"
                  disabled={locked}
                  onClick={handleSaveDraft}
                >
                  {t('videoPrep.saveDraft')}
                </Button>
              ) : null}
              <Button
                variant="secondary"
                disabled={locked}
                loading={busy}
                onClick={() => void runGenerateStill()}
              >
                {t('mediaGen.regenKeyframe')}
              </Button>
              <Button
                disabled={locked}
                loading={busy}
                onClick={() => void prepareVideoConfirm()}
              >
                {t('mediaGen.nextConfirmVideo')}
              </Button>
            </>
          ) : null}
          {phase === 'confirm-video' || phase === 'loading-director' ? (
            <>
              <Button
                variant="ghost"
                disabled={locked}
                onClick={() => setPhase('keyframe')}
              >
                {t('mediaGen.steps.keyframe')}
              </Button>
              {onSaveDraft && resultPath ? (
                <Button
                  variant="secondary"
                  disabled={
                    locked || !(videoPrompt.trim() || polishedPrompt.trim())
                  }
                  onClick={handleSaveDraft}
                >
                  {t('videoPrep.saveDraft')}
                </Button>
              ) : null}
              <Button
                variant="secondary"
                disabled={locked}
                loading={busy}
                onClick={() => void prepareVideoConfirm()}
              >
                {t('mediaGen.repolish')}
              </Button>
              <Button
                disabled={
                  locked || !(videoPrompt.trim() || polishedPrompt.trim())
                }
                loading={busy}
                onClick={() => void handleConfirmVideo()}
              >
                {t('mediaGen.confirmGenerateVideo')}
              </Button>
            </>
          ) : null}
          {phase === 'video-done' ? (
            <Button onClick={onClose}>
              {(request.queueRemaining?.length ?? 0) > 0
                ? t('videoPrep.nextClip')
                : t('mediaGen.finish')}
            </Button>
          ) : null}
          {phase === 'error' ? (
            <Button variant="ghost" onClick={onClose}>
              {t('common.cancel')}
            </Button>
          ) : null}
        </footer>
      </div>
    </div>
  )

  return createPortal(node, document.body)
}
