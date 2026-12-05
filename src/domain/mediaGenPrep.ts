/**
 * Shared media generation prep: material sections → multi-vision LLM polish → one export.
 * Used by action plates first; video / other assets adopt the same shape.
 */
import type { ActionCastRef } from './actionCastRefs'
import { orderCastRefsForBinding } from './actionCastRefs'
import {
  buildActionPlatePrompt,
  type ActionProfileFields
} from './actionMasterPrompt'
import {
  actionLayoutPrompt,
  getActionPanelLayout,
  type ActionPanelLayoutId
} from './actionPlateVariants'
import { artStylePrompt, getArtStyle } from './characterArtStyles'
import { SPATIAL_ROLE_MODEL_LINES } from './spatialRef'
import { PromptCatalog, resolvePromptContext } from '../prompts'
import { assembleSystemPrompt } from './promptTemplates'
import {
  buildComicPanelInstructions,
  getComicPageLayout
} from './comicPageLayouts'
import {
  comicFormatLockKey,
  coerceComicPageFormat
} from './comicPageFormat'
import type { ComicPanelSlot } from './comicPanelScript'
import {
  coerceContinuityMode,
  coerceMotionPriority,
  timelineOwnStillEditPriority,
  type ContinuityMode,
  type MotionPriority
} from './generationModes'
import { formatSectionRefRoleLine } from './composerHelpers'

export type MediaGenKind =
  // images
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
  // videos
  | 'comic-intro'
  | 'character-intro'
  | 'scene-intro'
  | 'prop-intro'
  | 'costume-intro'
  | 'action-intro'
  | 'timeline-clip'
  | 'character-photoshoot-clip'

/** Image export vs video (still + generateVideo) pipeline. */
export function mediaGenMode(kind: MediaGenKind): 'image' | 'video' {
  if (
    kind.endsWith('-intro') ||
    kind === 'timeline-clip' ||
    kind === 'character-photoshoot-clip'
  ) {
    return 'video'
  }
  return 'image'
}

export const ALL_MEDIA_GEN_KINDS: MediaGenKind[] = [
  'action-plate',
  'character-sheet',
  'scene-plate',
  'prop-plate',
  'story-cover',
  'costume-dress',
  'costume-swap',
  'atmosphere-swap',
  'timeline-still',
  'character-photoshoot',
  'comic-page',
  'key-art',
  'comic-intro',
  'character-intro',
  'scene-intro',
  'prop-intro',
  'costume-intro',
  'action-intro',
  'timeline-clip',
  'character-photoshoot-clip'
]

export type MaterialSectionKind =
  | 'ref-image'
  | 'text-profile'
  | 'prompt-block'
  | 'user-extra'

export type MaterialEntityType =
  | 'character'
  | 'costume'
  | 'scene'
  | 'prop'
  | 'gallery'
  | 'continuity'
  | 'action'
  | 'story'
  | 'hardRules'
  | 'layout'
  | 'art'
  | 'other'
  | 'comic'
  | 'spatial'

/** UI grouping — refs (images) vs task text vs hard rules. */
export type MaterialSectionGroup = 'refs' | 'task' | 'rules'

export interface MediaGenMaterialSection {
  id: string
  kind: MaterialSectionKind
  /**
   * Display name only (e.g. 「阿明」). UI prefixes localized entity type label.
   * Technical English for the model lives in `text`, not here.
   */
  title: string
  entityType?: MaterialEntityType
  imagePath?: string | null
  /** English / model-facing technical block for LLM polish (not primary UI copy). */
  text: string
  include: boolean
  canBeEditBase?: boolean
  /** Higher wins for default edit base (character > costume > … > gallery board). */
  editBasePriority?: number
  /** UI section group. Default inferred from kind/entityType. */
  group?: MaterialSectionGroup
  /** Still job: identity / spatial / motion / style. */
  refRole?: 'identity' | 'spatial' | 'motion' | 'style'
}

export function materialSectionGroup(
  s: MediaGenMaterialSection
): MaterialSectionGroup {
  if (s.group) return s.group
  if (s.entityType === 'hardRules') return 'rules'
  if (s.kind === 'ref-image' || s.imagePath?.trim()) return 'refs'
  return 'task'
}

export function groupMaterialSections(sections: MediaGenMaterialSection[]): {
  refs: MediaGenMaterialSection[]
  task: MediaGenMaterialSection[]
  rules: MediaGenMaterialSection[]
} {
  const refs: MediaGenMaterialSection[] = []
  const task: MediaGenMaterialSection[] = []
  const rules: MediaGenMaterialSection[] = []
  for (const s of sections) {
    const g = materialSectionGroup(s)
    if (g === 'refs') refs.push(s)
    else if (g === 'rules') rules.push(s)
    else task.push(s)
  }
  return { refs, task, rules }
}

/**
 * Stable 1-based index for every section that has an image path.
 * Order follows `sections` (not include / edit-base filters).
 */
export function imageRefNumberById(
  sections: Pick<MediaGenMaterialSection, 'id' | 'imagePath'>[]
): Map<string, number> {
  const map = new Map<string, number>()
  let n = 0
  for (const s of sections) {
    if (!s.imagePath?.trim()) continue
    n += 1
    map.set(s.id, n)
  }
  return map
}

export interface MediaGenGenOptions {
  panelLayout?: string
  /** Character sheet package id (出圖方案) */
  sheetVariant?: string
  /** Scene / prop plate variant id */
  plateVariant?: string
  artStyle?: string
  aspectRatio?: string
  size?: string
  durationSeconds?: number
  useIdentityEdit: boolean
  /**
   * When true, never image_edit (nude/base body packages).
   * Cleared by extract when wardrobe layer forbids identity clone.
   */
  forcePureLayout?: boolean
  /** Gallery label for commit (English short tag) */
  galleryLabel?: string
  /** Wardrobe / plate layer tag for gallery commit */
  layer?: string
  /** Comic page film: page-pan vs timeline-style drama */
  comicVideoScheme?: 'page' | 'drama'
  /** Comic still page format */
  pageFormat?: 'tall' | 'square' | 'wide'
}

export interface MediaGenPrepDraft {
  kind: MediaGenKind
  entityIds: Record<string, string | undefined>
  sections: MediaGenMaterialSection[]
  editBaseSectionId: string | null
  polishedPrompt: string
  userExtraPrompt: string
  genOptions: MediaGenGenOptions
  resultPath?: string
  stillPromptUsed?: string
  polished?: boolean
}

/**
 * Shell phases — image and video share materials/polish, then diverge.
 * Video never leaves this shell for a second wizard.
 */
export type MediaGenShellPhase =
  | 'loading-extract'
  | 'materials'
  | 'loading-polish'
  | 'review-prompt'
  | 'loading-generate' // image final OR video keyframe gen
  | 'result' // image result
  | 'keyframe' // video: still preview
  | 'loading-director' // video: polish motion prompt, stay on confirm step
  | 'loading-video'
  | 'confirm-video'
  | 'video-done'
  | 'error'

/** @deprecated use MediaGenShellPhase */
export type MediaGenPrepPhase = MediaGenShellPhase

export type MediaGenShellStepId =
  | 'materials'
  | 'polish'
  | 'generate'
  | 'result'
  | 'keyframe'
  | 'confirm-video'
  | 'video-done'

export function shellStepsForMode(
  mode: 'image' | 'video'
): MediaGenShellStepId[] {
  if (mode === 'video') {
    return ['materials', 'polish', 'keyframe', 'confirm-video', 'video-done']
  }
  return ['materials', 'polish', 'generate', 'result']
}

/** Map live phase → stepper index (0-based). */
export function shellPhaseToStepIndex(
  phase: MediaGenShellPhase,
  mode: 'image' | 'video'
): number {
  if (mode === 'video') {
    switch (phase) {
      case 'loading-extract':
      case 'materials':
        return 0
      case 'loading-polish':
      case 'review-prompt':
        return 1
      case 'loading-generate':
      case 'keyframe':
        return 2
      case 'loading-director':
      case 'loading-video':
      case 'confirm-video':
        return 3
      case 'video-done':
        return 4
      case 'error':
        return 0
      default:
        return 0
    }
  }
  switch (phase) {
    case 'loading-extract':
    case 'materials':
      return 0
    case 'loading-polish':
    case 'review-prompt':
      return 1
    case 'loading-generate':
      return 2
    case 'result':
      return 3
    case 'error':
      return 0
    default:
      return 0
  }
}

export function isMediaGenPrepPhaseLocked(phase: MediaGenShellPhase): boolean {
  return (
    phase === 'loading-extract' ||
    phase === 'loading-polish' ||
    phase === 'loading-director' ||
    phase === 'loading-generate' ||
    phase === 'loading-video'
  )
}

/** i18n key under mediaGen.steps.* */
export function shellStepLabelKey(stepId: MediaGenShellStepId): string {
  const map: Record<MediaGenShellStepId, string> = {
    materials: 'materials',
    polish: 'polish',
    generate: 'generate',
    result: 'result',
    keyframe: 'keyframe',
    'confirm-video': 'confirmVideo',
    'video-done': 'videoDone'
  }
  return map[stepId]
}

/** Sections the user marked include=true (for polish / display). */
export function includedMaterialSections(
  sections: MediaGenMaterialSection[]
): MediaGenMaterialSection[] {
  return sections.filter((s) => s.include)
}

/** Absolute paths of included ref images (deduped, order preserved). */
export function includedMaterialImagePaths(
  sections: MediaGenMaterialSection[]
): string[] {
  const out: string[] = []
  for (const s of includedMaterialSections(sections)) {
    const p = s.imagePath?.trim()
    if (p && !out.includes(p)) out.push(p)
  }
  return out
}

export function pickDefaultEditBaseSectionId(
  sections: MediaGenMaterialSection[]
): string | null {
  let best: MediaGenMaterialSection | null = null
  for (const s of sections) {
    if (!s.include || !s.canBeEditBase) continue
    const p = s.imagePath?.trim()
    if (!p) continue
    if (
      !best ||
      (s.editBasePriority ?? 0) > (best.editBasePriority ?? 0)
    ) {
      best = s
    }
  }
  return best?.id ?? null
}

export function resolveEditBasePath(
  sections: MediaGenMaterialSection[],
  editBaseSectionId: string | null | undefined
): string | null {
  if (!editBaseSectionId) return null
  const s = sections.find((x) => x.id === editBaseSectionId)
  if (!s?.include || !s.canBeEditBase) return null
  const p = s.imagePath?.trim()
  return p || null
}

const CAST_PRIORITY: Record<string, number> = {
  character: 100,
  costume: 80,
  scene: 60,
  prop: 40,
  gallery: 10
}

export interface BuildActionPlateMaterialsInput {
  actionId: string
  profile: ActionProfileFields
  castRefs: ActionCastRef[]
  /** Selected identity / gallery stills (靜圖庫). Default: not edit-base. */
  galleryIdentityPaths?: string[]
  panelLayout?: ActionPanelLayoutId | string | null
  artStyleId?: string | null
  /** When true, allow identity edit; default edit base = character if present. */
  preferIdentityEdit?: boolean
  locale?: string | null
}

/**
 * Build material sections for action multi-panel plate.
 * Cast stills default include=true; gallery multi-panel boards default include=false
 * and cannot be edit base (avoids re-layout of unrelated salon boards).
 */
export function buildActionPlateMaterialSections(
  input: BuildActionPlateMaterialsInput
): {
  sections: MediaGenMaterialSection[]
  editBaseSectionId: string | null
  fallbackPrompt: string
  genOptions: MediaGenGenOptions
} {
  const sections: MediaGenMaterialSection[] = []
  const locale = input.locale ?? 'zh-HK'
  const layout = getActionPanelLayout(input.panelLayout)
  const art = getArtStyle(input.artStyleId ?? undefined)
  const profile = input.profile

  let castIdx = 0
  for (const r of orderCastRefsForBinding(input.castRefs)) {
    castIdx += 1
    const name = (r.entityName || r.entityId || 'unnamed').trim()
    const type = r.entityType
    const lockLine =
      type === 'character'
        ? PromptCatalog.t(locale, 'continuity.identity')
        : type === 'costume'
          ? PromptCatalog.t(locale, 'costumeIntro.wardrobeLock')
          : type === 'scene'
            ? PromptCatalog.t(locale, 'continuity.space')
            : PromptCatalog.t(locale, 'propIntro.objectLock')
    sections.push({
      id: `cast_${type}_${r.entityId || castIdx}`,
      kind: 'ref-image',
      // UI localizes type label; title is name only
      title: name,
      entityType: type,
      imagePath: r.imagePath?.trim() || null,
      text: [
        `Entity: ${type} "${name}"${r.roleHint ? ` (${r.roleHint})` : ''}.`,
        lockLine,
        'Use this still as visual ground truth in every panel when included.'
      ].join(' '),
      include: Boolean(r.imagePath?.trim()),
      canBeEditBase: Boolean(r.imagePath?.trim()),
      editBasePriority: CAST_PRIORITY[type] ?? 20,
      group: 'refs'
    })
  }

  const galleryPaths = (input.galleryIdentityPaths ?? [])
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p))
  galleryPaths.forEach((path, i) => {
    sections.push({
      id: `gallery_${i}`,
      kind: 'ref-image',
      title: String(i + 1),
      entityType: 'gallery',
      imagePath: path,
      text: 'Prior multi-panel board or identity still from action gallery. Prefer cast stills over re-layout of this board. Do NOT copy unrelated people or locations from this board when cast is present.',
      // Default OFF so old salon boards do not dominate polish / edit base
      include: false,
      canBeEditBase: false,
      editBasePriority: CAST_PRIORITY.gallery,
      group: 'refs'
    })
  })

  sections.push({
    id: 'action_profile',
    kind: 'text-profile',
    title: profile.name || 'Action',
    entityType: 'action',
    text: [
      `Action name: ${profile.name || 'Action'}.`,
      profile.description ? `Sequence: ${profile.description}` : '',
      profile.intention ? `Intention: ${profile.intention}` : '',
      profile.motionNotes ? `Body/tempo: ${profile.motionNotes}` : '',
      profile.cameraNotes ? `Camera: ${profile.cameraNotes}` : '',
      profile.visualTags ? `Tags: ${profile.visualTags}` : ''
    ]
      .filter(Boolean)
      .join('\n'),
    include: true,
    group: 'task'
  })

  sections.push({
    id: 'panel_layout',
    kind: 'prompt-block',
    title: `${layout.id} · ${layout.panelCount}`,
    entityType: 'layout',
    text: [
      PromptCatalog.t(locale, 'action.geometry.panelCount', {
        n: layout.panelCount,
        list: Array.from({ length: layout.panelCount }, (_, i) => i + 1).join(
          ', '
        )
      }),
      actionLayoutPrompt(layout, locale) + '.',
      `Beat labels: ${layout.beatLabels.join(' → ')}.`
    ].join(' '),
    include: true,
    group: 'task'
  })

  sections.push({
    id: 'art_style',
    kind: 'prompt-block',
    title: art.id,
    entityType: 'art',
    text: PromptCatalog.t(locale, 'comic.artMedium', {
      art: artStylePrompt(art.id, locale)
    }),
    include: true,
    group: 'task'
  })

  if (profile.hardRules?.trim()) {
    sections.push({
      id: 'hard_rules',
      kind: 'prompt-block',
      title: 'HARD RULES',
      entityType: 'hardRules',
      text: profile.hardRules.trim(),
      include: true,
      group: 'rules'
    })
  }

  const hasCastImage = sections.some(
    (s) =>
      s.entityType &&
      ['character', 'costume', 'scene', 'prop'].includes(s.entityType) &&
      s.imagePath?.trim() &&
      s.include
  )

  // With cast: pure generate by default (multi-vision polish carries identity).
  // Without cast but identity requested: may use gallery (but gallery canBeEditBase false).
  const preferIdentity = input.preferIdentityEdit === true && !hasCastImage
  const editBaseSectionId = preferIdentity
    ? pickDefaultEditBaseSectionId(sections)
    : hasCastImage
      ? // Still allow character as optional base if user turns identity on later
        pickDefaultEditBaseSectionId(sections)
      : null

  const fallbackPrompt = buildActionPlatePrompt({
    profile,
    panelLayout: layout.id,
    artStyleId: art.id,
    castRefs: input.castRefs,
    mode: 'generate',
    identityLock: false,
    locale
  })

  return {
    sections,
    // Default: null edit base when cast present → generateImage after polish
    editBaseSectionId: hasCastImage ? null : editBaseSectionId,
    fallbackPrompt,
    genOptions: {
      panelLayout: layout.id,
      artStyle: art.id,
      useIdentityEdit: false
    }
  }
}

/**
 * Text package for polish LLM (Ref#i maps to image order in multi-vision).
 */
export function buildMediaGenPolishUserText(opts: {
  kind: MediaGenKind
  locale?: string
  includedSections: MediaGenMaterialSection[]
  taskHint?: string
}): string {
  const locale = opts.locale ?? 'zh-HK'
  const ctx = resolvePromptContext(locale)
  const hasImages = includedMaterialImagePaths(opts.includedSections).length > 0
  const lines: string[] = []
  lines.push(
    PromptCatalog.t(locale, 'mediaGen.writeOne'),
    PromptCatalog.t(locale, 'mediaGen.returnOnly'),
    PromptCatalog.t(locale, 'mediaGen.singleComposite')
  )
  if (hasImages) {
    lines.push(PromptCatalog.t(locale, 'mediaGen.lockRefs'))
  } else {
    lines.push(ctx.noRefPolishDirective)
  }
  if (opts.taskHint?.trim()) {
    lines.push(
      '',
      PromptCatalog.t(locale, 'mediaGen.polishTask', {
        hint: opts.taskHint.trim()
      })
    )
  }
  lines.push(
    '',
    PromptCatalog.t(locale, 'mediaGen.polishKind', { kind: opts.kind }),
    '',
    PromptCatalog.t(locale, 'mediaGen.polishMaterials')
  )
  let refI = 0
  for (const s of opts.includedSections) {
    const hasImg = Boolean(s.imagePath?.trim())
    const tagged = s.entityType ? ` [${s.entityType}]` : ''
    if (hasImg) {
      refI += 1
      lines.push(
        '',
        `### ${PromptCatalog.t(locale, 'mediaGen.polishRef', {
          n: refI,
          title: `${s.title}${tagged}`
        })}`,
        formatSectionRefRoleLine(refI, s, locale),
        s.text
      )
    } else {
      lines.push('', `### ${s.title}${tagged}`, s.text)
    }
  }
  lines.push(
    '',
    PromptCatalog.t(locale, 'mediaGen.polishEndMaterials'),
    ctx.imagePolishDirective,
    ctx.outputLock
  )
  return lines.join('\n')
}

export function buildMediaGenPolishSystemPrompt(
  locale: string = 'zh-HK',
  opts?: {
    mode?: 'image' | 'video'
    hasImages?: boolean
    templateId?: string | null
  }
): string {
  const ctx = resolvePromptContext(locale)
  const lock = ctx.outputLock
  const hasImages = opts?.hasImages === true
  const noRef = hasImages ? [] : [ctx.noRefPolishDirective]
  const base =
    opts?.mode === 'video'
      ? [
          PromptCatalog.t(locale, 'mediaGen.videoSystem'),
          PromptCatalog.t(locale, 'mediaGen.videoMerge'),
          PromptCatalog.t(locale, 'mediaGen.returnOnly'),
          PromptCatalog.t(locale, 'mediaGen.videoInclude'),
          PromptCatalog.t(locale, 'mediaGen.videoFacts'),
          ...(hasImages
            ? [PromptCatalog.t(locale, 'mediaGen.videoNoSwap')]
            : noRef),
          PromptCatalog.t(locale, 'mediaGen.videoHardRules'),
          PromptCatalog.t(locale, 'mediaGen.honorCameraTemplate'),
          PromptCatalog.t(locale, 'mediaGen.refRoles'),
          lock
        ].join('\n')
      : [
          PromptCatalog.t(locale, 'mediaGen.imageSystem'),
          hasImages
            ? PromptCatalog.t(locale, 'mediaGen.imageMergeStills')
            : PromptCatalog.t(locale, 'mediaGen.imageMergeText'),
          PromptCatalog.t(locale, 'mediaGen.returnOnly'),
          ...(hasImages
            ? [
                PromptCatalog.t(locale, 'mediaGen.imagePriority'),
                PromptCatalog.t(locale, 'mediaGen.imageNoSwap')
              ]
            : noRef),
          PromptCatalog.t(locale, 'mediaGen.imageFacts'),
          PromptCatalog.t(locale, 'mediaGen.imageLayout'),
          PromptCatalog.t(locale, 'mediaGen.imagePackage'),
          PromptCatalog.t(locale, 'mediaGen.imageHardRules'),
          PromptCatalog.t(locale, 'mediaGen.honorCameraTemplate'),
          PromptCatalog.t(locale, 'mediaGen.refRoles'),
          lock
        ].join('\n')
  return assembleSystemPrompt({
    locale,
    templateId: opts?.templateId,
    family: 'media',
    base
  })
}

const PREAMBLE_SENTENCE =
  /^(?:i(?:'ll| will| am going to|'m going to| can| need to| should| have|'ve)|let'?s(?:\s+me)?|let me|found|checking|looking|searching|opening|scanning|我先|我會|讓我先?|我去|我嚟|我來|檢查|搵吓|搵下|尋找)\b/i

const PREAMBLE_TOPIC =
  /\b(workspace|wikipedia|media-run(?:\s+folder)?|attached reference stills)\b/i

const VISUAL_PROMPT_START =
  /^(?:single\s+\d+:\d+|a\s+(?:single|seamless|photoreal|cinematic|live-action)|photoreal|cinematic|live-action|\d+:\d+|character bible|一張|單一|寫實)/i

/** Mid-sentence cut when chatter is glued to the real director prompt. */
const VISUAL_PROMPT_INLINE =
  /\b(?:Single\s+\d+:\d+|Photoreal(?:istic)?\s|Cinematic\s+live-action|live-action\s+photoreal|character bible of|一張|單一合成)/i

function isPreambleSentence(s: string): boolean {
  const t = s.trim()
  if (!t) return true
  if (VISUAL_PROMPT_START.test(t)) return false
  if (PREAMBLE_SENTENCE.test(t)) return true
  if (PREAMBLE_TOPIC.test(t) && /still|reference|folder|attached|lock/i.test(t)) {
    return true
  }
  return false
}

function splitPromptSentences(text: string): string[] {
  const spaced = text.replace(/([.!?。！？])(?=\S)/g, '$1 ')
  return spaced
    .split(/(?<=[.!?。！？])\s+/)
    .map((p) => p.trim())
    .filter(Boolean)
}

/**
 * Drop leading assistant planning / search chatter leaked into a polish body.
 * Keeps hard-rules and director text that follows.
 */
export function stripMediaGenPreamble(text: string): string {
  const src = text.trim()
  if (!src) return ''
  const sentences = splitPromptSentences(src)
  let i = 0
  while (i < sentences.length && isPreambleSentence(sentences[i])) {
    const inline = VISUAL_PROMPT_INLINE.exec(sentences[i])
    if (inline && inline.index > 0) {
      sentences[i] = sentences[i].slice(inline.index).trim()
      break
    }
    i += 1
  }
  return sentences.slice(i).join(' ').trim()
}

/** Loose extract: strip fences, headings, leaked assistant preamble. */
export function extractPolishedMediaPrompt(raw: string): string {
  let t = (raw ?? '').trim()
  if (!t) return ''
  const fence = /^```(?:\w+)?\s*([\s\S]*?)```$/m.exec(t)
  if (fence) t = fence[1].trim()
  t = t.replace(/^#+\s*.+$/m, '').trim()
  return stripMediaGenPreamble(t)
}

export function actionPlateTaskHint(
  panelLayout?: string | null,
  actionName?: string | null
): string {
  const layout = getActionPanelLayout(panelLayout)
  return `Generate ONE composite MOTION DIRECTION board with EXACTLY ${layout.panelCount} panels (${layout.id}) for action "${actionName || 'Action'}". Each panel = one beat of the motion sequence. Cinematic short-drama still; no watermark.`
}

/** Generic still/plate materials for character sheet / scene / prop / story cover. */
export function buildGenericEntityMaterialSections(opts: {
  kind: MediaGenKind
  name: string
  profileText: string
  hardRules?: string | null
  artStyleId?: string | null
  galleryPaths?: string[]
  preferIdentityEdit?: boolean
  /**
   * Layout / package section (出圖方案, plate variant, costume task).
   * Included as task material so polish sees exact geometry.
   */
  layoutSection?: {
    id?: string
    title: string
    text: string
  } | null
  /** Professional template prompt (variant builders). Overrides generic fallback. */
  fallbackPrompt?: string | null
  /** Nude/base packages: never use identity edit base. */
  forcePureLayout?: boolean
  /** Extra genOptions merged into return (variant ids, labels, …). */
  genOptionsExtra?: Partial<MediaGenGenOptions>
  locale?: string | null
}): {
  sections: MediaGenMaterialSection[]
  editBaseSectionId: string | null
  fallbackPrompt: string
  genOptions: MediaGenGenOptions
} {
  const sections: MediaGenMaterialSection[] = []
  const locale = opts.locale ?? 'zh-HK'
  const art = getArtStyle(opts.artStyleId ?? undefined)
  const paths = (opts.galleryPaths ?? [])
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p))
  const forcePure = opts.forcePureLayout === true

  paths.forEach((path, i) => {
    sections.push({
      id: `gallery_${i}`,
      kind: 'ref-image',
      title: opts.name || String(i + 1),
      entityType:
        opts.kind === 'character-sheet' ||
        opts.kind === 'costume-dress' ||
        opts.kind === 'costume-swap' ||
        opts.kind === 'character-intro' ||
        opts.kind === 'costume-intro'
          ? 'character'
          : opts.kind === 'scene-plate' ||
              opts.kind === 'atmosphere-swap' ||
              opts.kind === 'scene-intro'
            ? 'scene'
            : opts.kind === 'prop-plate' || opts.kind === 'prop-intro'
              ? 'prop'
              : opts.kind === 'story-cover'
                ? 'story'
                : 'gallery',
      imagePath: path,
      text: forcePure
        ? `Reference still for ${opts.kind}. Do NOT clone wardrobe or layout from this image when producing a pure layout package — use only for identity cues if at all.`
        : `Identity / style reference still for ${opts.kind}. Match subject look when included.`,
      include: true,
      // Nude/base packages must not image_edit from clothed refs
      canBeEditBase: !forcePure,
      editBasePriority: 100 - i,
      group: 'refs'
    })
  })

  sections.push({
    id: 'profile',
    kind: 'text-profile',
    title: opts.name || 'Profile',
    entityType:
      opts.kind === 'character-sheet' ||
      opts.kind === 'costume-dress' ||
      opts.kind === 'costume-swap' ||
      opts.kind === 'character-intro' ||
      opts.kind === 'costume-intro'
        ? 'character'
        : opts.kind === 'scene-plate' ||
            opts.kind === 'atmosphere-swap' ||
            opts.kind === 'scene-intro'
          ? 'scene'
          : opts.kind === 'prop-plate' || opts.kind === 'prop-intro'
            ? 'prop'
            : 'story',
    text: opts.profileText,
    include: true,
    group: 'task'
  })

  if (opts.layoutSection?.text?.trim()) {
    sections.push({
      id: opts.layoutSection.id || 'layout_package',
      kind: 'prompt-block',
      title: opts.layoutSection.title,
      entityType: 'layout',
      text: opts.layoutSection.text.trim(),
      include: true,
      group: 'task'
    })
  }

  sections.push({
    id: 'art_style',
    kind: 'prompt-block',
    title: art.id,
    entityType: 'art',
    text: PromptCatalog.t(locale, 'comic.artMedium', {
      art: artStylePrompt(art.id, locale)
    }),
    include: true,
    group: 'task'
  })

  if (opts.hardRules?.trim()) {
    sections.push({
      id: 'hard_rules',
      kind: 'prompt-block',
      title: 'HARD RULES',
      entityType: 'hardRules',
      text: opts.hardRules.trim(),
      include: true,
      group: 'rules'
    })
  }

  const preferIdentity =
    !forcePure && opts.preferIdentityEdit === true
  const editBaseSectionId = preferIdentity
    ? pickDefaultEditBaseSectionId(sections)
    : null

  const fallbackPrompt =
    (opts.fallbackPrompt && opts.fallbackPrompt.trim()) ||
    [
      `Generate one high-quality short-drama ${opts.kind} image for "${opts.name}".`,
      opts.profileText,
      opts.layoutSection?.text?.trim() || null,
      `Art: ${art.promptBlock || art.id}`,
      'No watermark, no app UI chrome.'
    ]
      .filter(Boolean)
      .join('\n')

  return {
    sections,
    editBaseSectionId,
    fallbackPrompt,
    genOptions: {
      artStyle: art.id,
      useIdentityEdit: Boolean(editBaseSectionId),
      forcePureLayout: forcePure,
      ...(opts.genOptionsExtra || {})
    }
  }
}

/**
 * Materials for one timeline beat still / clip refine (MediaGen shell).
 * Prefers previous continuity as edit base (same rule as resolveTimelineStillRefs).
 */
export function timelineBeatTaskHint(opts: {
  locale?: string | null
  storyTitle: string
  beatN: number
  forVideo?: boolean
}): string {
  const zh = (opts.locale || '').toLowerCase().startsWith('zh')
  const title = opts.storyTitle.trim() || (zh ? '故事' : 'Story')
  const n = opts.beatN
  if (opts.forVideo) {
    return zh
      ? `故事「${title}」第 ${n} 段：由靜圖做短劇圖生影片。有上一段畫面時須連續鎖定。含鏡頭運動與對白表演。`
      : `Still then short-drama video for story "${title}" beat #${n}. Continuity-lock previous frame when attached. Include camera motion and dialogue performance.`
  }
  return zh
    ? `故事「${title}」第 ${n} 段短劇靜圖（單一電影感畫面）。有上一段畫面時須連續鎖定。無浮水印。`
    : `One cinematic short-drama still for story "${title}" beat #${n}. Continuity-lock previous frame when attached. No watermark.`
}

export type TimelineBoundEntityRef = {
  id?: string
  name: string
  imagePath?: string | null
}

export function buildTimelineBeatMaterialSections(opts: {
  kind: 'timeline-still' | 'timeline-clip'
  storyTitle: string
  displayIndex: number
  dialogue?: string | null
  beatBlock?: string | null
  previousContinuityPath?: string | null
  previousBeatIndex?: number
  /** This beat's own continuity / storyboard still, if already on disk. */
  ownStillPath?: string | null
  continuityLockText?: string | null
  castRefPath?: string | null
  castRefName?: string | null
  /** @deprecated prefer characters[] — kept for single-primary callers */
  characterName?: string | null
  characterImagePath?: string | null
  sceneLabel?: string | null
  sceneImagePath?: string | null
  propName?: string | null
  propImagePath?: string | null
  /** Multi-cast library stills (all bound characters). */
  characters?: TimelineBoundEntityRef[]
  scenes?: TimelineBoundEntityRef[]
  props?: TimelineBoundEntityRef[]
  /** Bound action plates — always attached to polish when present. */
  actions?: TimelineBoundEntityRef[]
  continuityMode?: ContinuityMode | string | null
  motionPriority?: MotionPriority | string | null
  hardRules?: string | null
  artStyleId?: string | null
  durationSeconds?: number
  styleNote?: string | null
  /** Optional video-oriented fallback when kind is timeline-clip. */
  fallbackPrompt?: string | null
  locale?: string | null
  /** White-model / clay playblast for blocking + camera. */
  spatialPlayblastPath?: string | null
  usePlayblastAsFirstFrame?: boolean
}): {
  sections: MediaGenMaterialSection[]
  editBaseSectionId: string | null
  fallbackPrompt: string
  genOptions: MediaGenGenOptions
  taskHint: string
} {
  const sections: MediaGenMaterialSection[] = []
  const locale = opts.locale ?? 'zh-HK'
  const art = getArtStyle(opts.artStyleId ?? undefined)
  const beatN = opts.displayIndex || 1
  const isVideo = opts.kind === 'timeline-clip'
  const seenPaths = new Set<string>()

  const pushRef = (s: MediaGenMaterialSection): void => {
    const p = s.imagePath?.trim()
    if (p) {
      if (seenPaths.has(p)) return
      seenPaths.add(p)
    }
    sections.push(s)
  }

  const continuityMode = coerceContinuityMode(opts.continuityMode)
  const motionPriority = coerceMotionPriority(opts.motionPriority)
  const prev = opts.previousContinuityPath?.trim() || null
  if (prev) {
    pushRef({
      id: 'prev_clip',
      kind: 'ref-image',
      title: opts.previousBeatIndex
        ? String(opts.previousBeatIndex)
        : '',
      entityType: 'continuity',
      imagePath: prev,
      text: [
        `CONTINUITY KEYFRAME from previous beat${
          opts.previousBeatIndex ? ` #${opts.previousBeatIndex}` : ''
        }.`,
        'This is the END/LOCK frame of the prior shot. Match identity, wardrobe, set, lighting.',
        'New beat continues from this visual state — do not hard-cut to a different actor or location.'
      ].join(' '),
      include: true,
      canBeEditBase: true,
      editBasePriority: 200,
      group: 'refs'
    })
  }

  const own = opts.ownStillPath?.trim() || null
  if (own) {
    pushRef({
      id: 'own_still',
      kind: 'ref-image',
      title: String(beatN),
      entityType: 'continuity',
      imagePath: own,
      text: [
        `STORYBOARD STILL for this beat #${beatN}.`,
        'Use as the keyframe / identity lock for this shot when generating video.',
        'Do not replace the actor, wardrobe, or set unless the beat text requires it.'
      ].join(' '),
      include: true,
      canBeEditBase: true,
      editBasePriority: timelineOwnStillEditPriority(continuityMode),
      group: 'refs',
      refRole: 'identity'
    })
  }

  const spatial = opts.spatialPlayblastPath?.trim() || null
  if (spatial) {
    const asFirst = opts.usePlayblastAsFirstFrame === true
    pushRef({
      id: 'spatial_white_model',
      kind: 'ref-image',
      title: 'white-model',
      entityType: 'spatial',
      imagePath: spatial,
      text: [
        SPATIAL_ROLE_MODEL_LINES.spatial,
        asFirst
          ? 'User opted to use this blockout as first_frame — identity stills still apply for faces when included.'
          : 'Do not use this still as the pixel edit base. Identity stills remain the visual ground truth.'
      ].join(' '),
      include: true,
      canBeEditBase: asFirst,
      editBasePriority: asFirst ? 90 : 15,
      group: 'refs',
      refRole: 'spatial'
    })
  }

  const cast = opts.castRefPath?.trim() || null
  if (cast) {
    pushRef({
      id: 'cast_ref',
      kind: 'ref-image',
      title: opts.castRefName || opts.characterName || 'Cast',
      entityType: 'character',
      imagePath: cast,
      text: 'Advanced cast look / costume still. IDENTITY LOCK face and body proportions.',
      include: true,
      canBeEditBase: false,
      editBasePriority: 150,
      group: 'refs'
    })
  }

  const charList: TimelineBoundEntityRef[] =
    opts.characters && opts.characters.length > 0
      ? opts.characters
      : opts.characterName || opts.characterImagePath
        ? [
            {
              name: opts.characterName || 'Character',
              imagePath: opts.characterImagePath
            }
          ]
        : []

  charList.forEach((c, i) => {
    const img = c.imagePath?.trim() || null
    if (!img) return
    pushRef({
      id: `character_ref_${c.id || i}`,
      kind: 'ref-image',
      title: c.name || `Character ${i + 1}`,
      entityType: 'character',
      imagePath: img,
      text: `Character library still for "${c.name || 'cast'}". ${SPATIAL_ROLE_MODEL_LINES.identity}`,
      include: !cast || i === 0,
      canBeEditBase: false,
      editBasePriority: 120 - i,
      group: 'refs',
      refRole: 'identity'
    })
  })

  const sceneList: TimelineBoundEntityRef[] =
    opts.scenes && opts.scenes.length > 0
      ? opts.scenes
      : opts.sceneLabel || opts.sceneImagePath
        ? [
            {
              name: opts.sceneLabel || 'Scene',
              imagePath: opts.sceneImagePath
            }
          ]
        : []

  sceneList.forEach((sc, i) => {
    const img = sc.imagePath?.trim() || null
    if (!img) return
    pushRef({
      id: `scene_ref_${sc.id || i}`,
      kind: 'ref-image',
      title: sc.name || `Scene ${i + 1}`,
      entityType: 'scene',
      imagePath: img,
      text: `Location plate — ${SPATIAL_ROLE_MODEL_LINES.identity} SPACE LOCK architecture, materials, light direction.`,
      include: true,
      canBeEditBase: false,
      editBasePriority: 60 - i,
      group: 'refs',
      refRole: 'identity'
    })
  })

  const propList: TimelineBoundEntityRef[] =
    opts.props && opts.props.length > 0
      ? opts.props
      : opts.propName || opts.propImagePath
        ? [
            {
              name: opts.propName || 'Prop',
              imagePath: opts.propImagePath
            }
          ]
        : []

  propList.forEach((pr, i) => {
    const img = pr.imagePath?.trim() || null
    if (!img) return
    pushRef({
      id: `prop_ref_${pr.id || i}`,
      kind: 'ref-image',
      title: pr.name || `Prop ${i + 1}`,
      entityType: 'prop',
      imagePath: img,
      text: `Prop still for "${pr.name || 'item'}". ${SPATIAL_ROLE_MODEL_LINES.identity} Match when the beat uses this prop.`,
      include: true,
      canBeEditBase: false,
      editBasePriority: 40 - i,
      group: 'refs',
      refRole: 'identity'
    })
  })

  const actionList: TimelineBoundEntityRef[] = opts.actions ?? []
  const actionEditPriority = motionPriority === 'action' ? 190 : 50
  actionList.forEach((ac, i) => {
    const img = ac.imagePath?.trim() || null
    if (!img) return
    pushRef({
      id: `action_ref_${ac.id || i}`,
      kind: 'ref-image',
      title: ac.name || `Action ${i + 1}`,
      entityType: 'action',
      imagePath: img,
      text: [
        `MOTION BOARD for "${ac.name || 'action'}".`,
        'Match body direction, blocking, and camera implied by this plate.',
        motionPriority === 'action'
          ? 'Motion-priority: treat this board as a strong action constraint (still below previous-clip continuity).'
          : 'Always attached when bound — not last-resort.'
      ].join(' '),
      include: true,
      canBeEditBase: motionPriority === 'action',
      editBasePriority: actionEditPriority - i,
      group: 'refs',
      refRole: 'motion'
    })
  })

  const primaryChar = charList[0]?.name || opts.characterName || null
  const primaryScene = sceneList[0]?.name || opts.sceneLabel || null
  const primaryProp = propList[0]?.name || opts.propName || null
  const castNames = charList.map((c) => c.name).filter(Boolean)

  const zh = (opts.locale || '').toLowerCase().startsWith('zh')
  const beatText = [
    opts.beatBlock?.trim() || null,
    opts.dialogue?.trim()
      ? zh
        ? `對白：${opts.dialogue.trim()}`
        : `Dialogue: ${opts.dialogue.trim()}`
      : null
  ]
    .filter(Boolean)
    .join('\n')

  sections.push({
    id: 'beat_profile',
    kind: 'text-profile',
    title: zh ? `第 ${beatN} 段` : `Beat #${beatN}`,
    entityType: 'story',
    text: [
      zh ? `故事：${opts.storyTitle}` : `Story: ${opts.storyTitle}`,
      zh
        ? `第 ${beatN} 段${isVideo ? ` · ${opts.durationSeconds || 10} 秒片段` : ' · 關鍵幀靜圖'}`
        : `Beat #${beatN}${isVideo ? ` · ${opts.durationSeconds || 10}s clip` : ' · keyframe still'}`,
      opts.styleNote?.trim()
        ? zh
          ? `風格：${opts.styleNote.trim().slice(0, 300)}`
          : `Style: ${opts.styleNote.trim().slice(0, 300)}`
        : null,
      beatText ||
        (zh
          ? '無對白——演出此段視覺動作。'
          : 'No dialogue — play the visual action of this beat.'),
      castNames.length > 0
        ? zh
          ? `角色：${castNames.join('、')}。`
          : `Cast: ${castNames.join(', ')}.`
        : primaryChar
          ? zh
            ? `主角色：${primaryChar}`
            : `Primary character: ${primaryChar}`
          : null,
      primaryScene
        ? zh
          ? `場景：${primaryScene}`
          : `Location: ${primaryScene}`
        : null,
      primaryProp
        ? zh
          ? `道具：${primaryProp}`
          : `Prop: ${primaryProp}`
        : null
    ]
      .filter(Boolean)
      .join('\n'),
    include: true,
    group: 'task'
  })

  if (opts.continuityLockText?.trim()) {
    sections.push({
      id: 'continuity_lock',
      kind: 'prompt-block',
      title: 'Continuity',
      entityType: 'continuity',
      text: opts.continuityLockText.trim(),
      include: true,
      group: 'task'
    })
  }

  sections.push({
    id: 'art_style',
    kind: 'prompt-block',
    title: art.id,
    entityType: 'art',
    text: PromptCatalog.t(locale, 'comic.artMedium', {
      art: artStylePrompt(art.id, locale)
    }),
    include: true,
    group: 'task'
  })

  if (opts.hardRules?.trim()) {
    sections.push({
      id: 'hard_rules',
      kind: 'prompt-block',
      title: 'HARD RULES',
      entityType: 'hardRules',
      text: opts.hardRules.trim(),
      include: true,
      group: 'rules'
    })
  }

  // Timeline keyframe: library stills are vision refs only. Pixel edit
  // base is this beat's still (if any), else the previous beat still.
  const editBaseSectionId = pickDefaultEditBaseSectionId(sections)
  // First polish is always the keyframe still, even when kind is timeline-clip.
  const taskHint = timelineBeatTaskHint({
    locale: opts.locale,
    storyTitle: opts.storyTitle,
    beatN,
    forVideo: false
  })

  const fallbackPrompt =
    (opts.fallbackPrompt && opts.fallbackPrompt.trim()) ||
    [
      taskHint,
      opts.continuityLockText?.trim() || null,
      beatText || null,
      castNames.length > 0
        ? zh
          ? `角色焦點：${castNames.join('、')}。`
          : `Character focus: ${castNames.join(', ')}.`
        : primaryChar
          ? zh
            ? `角色焦點：${primaryChar}。`
            : `Character focus: ${primaryChar}.`
          : null,
      zh
        ? `美術：${art.promptBlock || art.id}`
        : `Art: ${art.promptBlock || art.id}`,
      isVideo
        ? zh
          ? '運動：自然表演、鏡頭意圖清楚、短劇節奏；無字幕疊加。'
          : 'Motion: natural performance, clear camera intent, short-drama pacing; no text overlay.'
        : zh
          ? '電影感短劇；解剖正確；無字幕疊加。'
          : 'Cinematic short drama; anatomically correct; no text overlay.'
    ]
      .filter(Boolean)
      .join('\n')

  return {
    sections,
    editBaseSectionId,
    fallbackPrompt,
    taskHint,
    genOptions: {
      artStyle: art.id,
      durationSeconds: opts.durationSeconds,
      useIdentityEdit: Boolean(editBaseSectionId)
    }
  }
}

export function comicPageTaskHint(opts: {
  locale?: string | null
  storyTitle: string
  pageOrder: number
  panelCount: number
}): string {
  const locale = PromptCatalog.locale(opts.locale)
  const title =
    opts.storyTitle.trim() || PromptCatalog.t(locale, 'hardRules.labelStory')
  return PromptCatalog.t(locale, 'comic.taskHint', {
    title,
    n: Math.max(1, opts.pageOrder),
    count: opts.panelCount
  })
}

export function buildComicPageMaterialSections(opts: {
  storyTitle: string
  pageOrder: number
  styleNote?: string | null
  layoutId?: string | null
  artStyleId?: string | null
  hardRules?: string | null
  slots: ComicPanelSlot[]
  galleryPaths?: string[]
  previousPagePath?: string | null
  ownPagePath?: string | null
  preferIdentityEdit?: boolean
  allowOwnEditBase?: boolean
  pageFormat?: string | null
  locale?: string | null
}): {
  sections: MediaGenMaterialSection[]
  editBaseSectionId: string | null
  fallbackPrompt: string
  taskHint: string
  genOptions: MediaGenGenOptions
} {
  const locale = PromptCatalog.locale(opts.locale)
  const layout = getComicPageLayout(opts.layoutId)
  const art = getArtStyle(opts.artStyleId ?? undefined)
  const captions = opts.slots.map((s) => s.caption.trim())
  const panelBlock = buildComicPanelInstructions(layout, captions, locale)
  const sections: MediaGenMaterialSection[] = []
  const storyTitle =
    opts.storyTitle.trim() || PromptCatalog.t(locale, 'hardRules.labelStory')

  const prev = opts.previousPagePath?.trim()
  if (prev) {
    sections.push({
      id: 'prev_page',
      kind: 'ref-image',
      title: storyTitle,
      entityType: 'continuity',
      imagePath: prev,
      text: PromptCatalog.t(locale, 'comic.prevPage'),
      include: true,
      canBeEditBase: false,
      editBasePriority: 40,
      group: 'refs'
    })
  }

  const own = opts.ownPagePath?.trim()
  if (own) {
    sections.push({
      id: 'own_page',
      kind: 'ref-image',
      title: storyTitle,
      entityType: 'comic',
      imagePath: own,
      text: PromptCatalog.t(locale, 'comic.ownPage'),
      include: true,
      canBeEditBase: opts.allowOwnEditBase !== false,
      editBasePriority: 120,
      group: 'refs'
    })
  }

  const paths = (opts.galleryPaths ?? [])
    .map((p) => p?.trim())
    .filter((p): p is string => Boolean(p))
  paths.forEach((path, i) => {
    sections.push({
      id: `gallery_${i}`,
      kind: 'ref-image',
      title: String(i + 1),
      entityType: 'gallery',
      imagePath: path,
      text: PromptCatalog.t(locale, 'comic.galleryRef'),
      include: true,
      canBeEditBase: !own,
      editBasePriority: 90 - i,
      group: 'refs'
    })
  })

  const profileParts = [
    PromptCatalog.t(locale, 'comic.profileLine', {
      title: storyTitle,
      n: Math.max(1, opts.pageOrder)
    }),
    opts.styleNote?.trim()
      ? PromptCatalog.t(locale, 'comic.styleBible', {
          note: opts.styleNote.trim()
        })
      : '',
    panelBlock
  ].filter(Boolean)

  sections.push({
    id: 'profile',
    kind: 'text-profile',
    title: storyTitle,
    entityType: 'comic',
    text: profileParts.join('\n'),
    include: true,
    group: 'task'
  })

  sections.push({
    id: 'layout_package',
    kind: 'prompt-block',
    title: layout.id,
    entityType: 'layout',
    text: panelBlock,
    include: true,
    group: 'task'
  })

  sections.push({
    id: 'art_style',
    kind: 'prompt-block',
    title: art.id,
    entityType: 'art',
    text: PromptCatalog.t(locale, 'comic.artMedium', {
      art: artStylePrompt(art.id, locale)
    }),
    include: true,
    group: 'task'
  })

  if (opts.hardRules?.trim()) {
    sections.push({
      id: 'hard_rules',
      kind: 'prompt-block',
      title: PromptCatalog.t(locale, 'comic.hardRules'),
      entityType: 'hardRules',
      text: opts.hardRules.trim(),
      include: true,
      group: 'rules'
    })
  }

  const preferIdentity = opts.preferIdentityEdit !== false
  const editBaseSectionId = preferIdentity
    ? pickDefaultEditBaseSectionId(sections)
    : null
  const taskHint = comicPageTaskHint({
    locale,
    storyTitle,
    pageOrder: opts.pageOrder,
    panelCount: layout.panelCount
  })
  const fmt = coerceComicPageFormat(opts.pageFormat) ?? layout.sizeClass
  const formatLock = PromptCatalog.t(locale, comicFormatLockKey(fmt))
  const fallbackPrompt = [
    taskHint,
    formatLock,
    panelBlock,
    PromptCatalog.t(locale, 'comic.artMedium', {
      art: artStylePrompt(art.id, locale)
    }),
    opts.styleNote?.trim()
      ? PromptCatalog.t(locale, 'comic.styleBible', {
          note: opts.styleNote.trim()
        })
      : null,
    PromptCatalog.t(locale, 'comic.fallbackClose')
  ]
    .filter(Boolean)
    .join('\n')

  return {
    sections,
    editBaseSectionId,
    fallbackPrompt,
    taskHint,
    genOptions: {
      panelLayout: layout.id,
      artStyle: art.id,
      useIdentityEdit: Boolean(editBaseSectionId),
      pageFormat: fmt,
      aspectRatio:
        fmt === 'wide' ? '16:9' : fmt === 'square' ? '1:1' : '9:16'
    }
  }
}
