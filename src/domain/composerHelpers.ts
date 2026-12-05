/**
 * M1 + M2 Composer Helpers (inspired by ai9app-media-agent-skill):
 *  - M1: Ordered @Image1..@ImageN tags with explicit one-job-per-reference directives
 *        (prevents identity portraits from hijacking scene lighting or room layout).
 *  - M2: `/` Slash Helper catalog for camera moves, colour palettes, and voice/dialogue cues
 *        (including multi-character "listener keeps mouth still" safeguard).
 */
import type {
  MaterialEntityType,
  MediaGenMaterialSection
} from './mediaGenPrep'

export type ComposerRefRole =
  | 'identity'
  | 'spatial'
  | 'motion'
  | 'continuity'
  | 'style'

export interface ComposerRefTag {
  /** Stable upload-order tag: @Image1, @Image2, ... */
  tag: string
  refNumber: number
  sectionId: string
  title: string
  role: ComposerRefRole
  isEditBase: boolean
}

export type SlashHelperCategory = 'camera' | 'palette' | 'voice'

export interface SlashHelperItem {
  id: string
  category: SlashHelperCategory
  /** Short slash command token, e.g. `/push-in` */
  trigger: string
  labelKey: string
  insertEn: string
  insertZhHk: string
}

/**
 * Infer a single primary job for a reference image section so identity refs
 * never compete with spatial/lighting or continuity references.
 */
export function inferSectionRefRole(
  section: Pick<MediaGenMaterialSection, 'refRole' | 'entityType'>
): ComposerRefRole {
  if (section.refRole === 'spatial') return 'spatial'
  if (section.refRole === 'motion') return 'motion'
  if (section.refRole === 'style') return 'style'
  if (section.entityType === 'continuity') return 'continuity'
  if (section.entityType === 'scene' || section.entityType === 'spatial') {
    return 'spatial'
  }
  if (section.entityType === 'action') return 'motion'
  if (section.entityType === 'art') return 'style'
  return 'identity'
}

/**
 * Build ordered @Image1..@ImageN descriptors for all included image sections.
 * Follows the exact upload/vision order sent to multi-vision polish & video providers.
 */
export function buildComposerRefTags(
  sections: Array<
    Pick<
      MediaGenMaterialSection,
      'id' | 'title' | 'imagePath' | 'include' | 'refRole' | 'entityType'
    >
  >,
  editBaseSectionId?: string | null
): ComposerRefTag[] {
  const tags: ComposerRefTag[] = []
  let n = 0
  for (const s of sections) {
    if (!s.include || !s.imagePath?.trim()) continue
    n += 1
    tags.push({
      tag: `@Image${n}`,
      refNumber: n,
      sectionId: s.id,
      title: s.title.trim() || `Ref ${n}`,
      role: inferSectionRefRole(s),
      isEditBase: Boolean(editBaseSectionId && editBaseSectionId === s.id)
    })
  }
  return tags
}

function isZhLocale(locale?: string): boolean {
  return Boolean(locale && /^zh/i.test(locale.trim()))
}

/**
 * Format a single-responsibility @ImageN instruction ("one job per tag").
 */
export function formatRefTagInstruction(
  item: Pick<ComposerRefTag, 'tag' | 'title' | 'role'>,
  locale?: string
): string {
  const zh = isZhLocale(locale)
  switch (item.role) {
    case 'spatial':
      return zh
        ? `使用 ${item.tag}（${item.title}）鎖定空間場景構圖、建築佈局與主光源方向。`
        : `Use ${item.tag} (${item.title}) strictly for location layout, spatial geometry and lighting direction.`
    case 'motion':
      return zh
        ? `使用 ${item.tag}（${item.title}）鎖定肢體走位、動作節奏與鏡頭運動軌跡。`
        : `Use ${item.tag} (${item.title}) strictly for body blocking, pose progression and motion rhythm.`
    case 'continuity':
      return zh
        ? `緊接 ${item.tag}（${item.title}）片尾畫面，延續人物站位、視線方向與手持道具狀態。`
        : `Continue directly from ${item.tag} (${item.title}), preserving final pose, eyeline and prop state.`
    case 'style':
      return zh
        ? `使用 ${item.tag}（${item.title}）鎖定色彩氛圍與筆觸材質，不覆寫人物五官。`
        : `Use ${item.tag} (${item.title}) strictly for colour palette and surface texture only.`
    case 'identity':
    default:
      return zh
        ? `使用 ${item.tag}（${item.title}）僅鎖定人物五官、髮型與服裝特徵，切勿照搬其背景或光影。`
        : `Use ${item.tag} (${item.title}) strictly for face, hair and wardrobe identity — do not copy its background or lighting.`
  }
}

/**
 * Build a multi-line manifest assigning each included @ImageN exactly one job.
 */
export function buildOneJobPerRefBlock(
  tags: ReadonlyArray<Pick<ComposerRefTag, 'tag' | 'title' | 'role'>>,
  locale?: string
): string {
  if (tags.length === 0) return ''
  return tags.map((t) => formatRefTagInstruction(t, locale)).join('\n')
}

/**
 * Single-line role directive used inside buildMediaGenPolishUserText per image ref.
 */
export function formatSectionRefRoleLine(
  refNumber: number,
  section: Pick<
    MediaGenMaterialSection,
    'title' | 'refRole' | 'entityType'
  >,
  locale?: string
): string {
  const role = inferSectionRefRole({
    refRole: section.refRole,
    entityType: section.entityType as MaterialEntityType | undefined
  })
  return formatRefTagInstruction(
    {
      tag: `@Image${refNumber}`,
      title: section.title.trim() || `Ref ${refNumber}`,
      role
    },
    locale
  )
}

export const SLASH_HELPER_CATALOG: readonly SlashHelperItem[] = [
  // ── Camera Moves ───────────────────────────────────────────
  {
    id: 'cam-push-in',
    category: 'camera',
    trigger: '/push-in',
    labelKey: 'composer.slash.pushIn',
    insertEn:
      'Slow cinematic push-in towards the subject, holding on subtle facial micro-expression.',
    insertZhHk: '鏡頭緩慢推進至人物特寫，停留捕捉細膩眼神與微表情反應。'
  },
  {
    id: 'cam-orbit',
    category: 'camera',
    trigger: '/orbit',
    labelKey: 'composer.slash.orbit',
    insertEn:
      'Smooth parallax orbit around the subject while keeping focus locked on the eyes.',
    insertZhHk: '環繞主體平滑視差運鏡，焦點穩定鎖定人物雙眼。'
  },
  {
    id: 'cam-dolly-zoom',
    category: 'camera',
    trigger: '/dolly-zoom',
    labelKey: 'composer.slash.dollyZoom',
    insertEn:
      'Dramatic dolly-zoom isolating the protagonist as background perspective compresses.',
    insertZhHk: '戲劇性希區考克變焦（Dolly Zoom），壓縮背景透視突顯主角心理震動。'
  },
  {
    id: 'cam-tracking',
    category: 'camera',
    trigger: '/tracking',
    labelKey: 'composer.slash.tracking',
    insertEn:
      'Low-angle steady tracking shot following the subject through the space.',
    insertZhHk: '低角度穩定跟拍鏡頭，緊隨角色步伐穿行空間。'
  },
  {
    id: 'cam-handheld',
    category: 'camera',
    trigger: '/handheld',
    labelKey: 'composer.slash.handheld',
    insertEn:
      'Grounded handheld camera with subtle organic breathing motion for tense realism.',
    insertZhHk: '紀實手持呼吸感微晃鏡頭，營造緊湊真實臨場張力。'
  },
  {
    id: 'cam-locked',
    category: 'camera',
    trigger: '/locked',
    labelKey: 'composer.slash.locked',
    insertEn:
      'Locked tripod composition; let physical acting and lighting carry the beat.',
    insertZhHk: '固定腳架鎖定構圖，以人物肢體調度與光影變化推進戲劇節拍。'
  },
  // ── Colour & Lighting Palettes ─────────────────────────────
  {
    id: 'pal-cyber-mint',
    category: 'palette',
    trigger: '/cyber-mint',
    labelKey: 'composer.slash.cyberMint',
    insertEn:
      'Use an Obsidian & Neon Mint colour palette (deep #050810 shadows, cyan-mint rim light, wet urban reflections).',
    insertZhHk:
      '採用黑曜霓虹薄荷色調（深邃暗部、青綠輪廓光、潮濕城市反光質感）。'
  },
  {
    id: 'pal-noir-amber',
    category: 'palette',
    trigger: '/noir-amber',
    labelKey: 'composer.slash.noirAmber',
    insertEn:
      'Use a Neo-Noir Tungsten & Rain palette (warm practical key light from screen right, cold steel-blue shadow fill).',
    insertZhHk:
      '採用新黑色電影暖燈冷雨色調（畫面右側暖色實景主光、冷藍暗部補光）。'
  },
  {
    id: 'pal-golden-dusk',
    category: 'palette',
    trigger: '/golden-dusk',
    labelKey: 'composer.slash.goldenDusk',
    insertEn:
      'Use a Golden Hour Cinema palette (low-angle warm backlight, soft halation, natural skin tones).',
    insertZhHk:
      '採用黃昏逆光電影色調（低角度琥珀色逆光、柔和光暈與自然真實膚色）。'
  },
  {
    id: 'pal-cel-anime',
    category: 'palette',
    trigger: '/cel-anime',
    labelKey: 'composer.slash.celAnime',
    insertEn:
      'Use a High-Contrast Anime Cel palette (clean crisp linework, saturated key colours, sharp cel shadow planes).',
    insertZhHk:
      '採用高對比動漫賽璐珞色板（俐落線稿、鮮明主色、分明戲劇化明暗切面）。'
  },
  // ── Voice, Delivery & Multi-Speaker Continuity ─────────────
  {
    id: 'vox-whisper',
    category: 'voice',
    trigger: '/whisper',
    labelKey: 'composer.slash.whisper',
    insertEn:
      '[whisper] Spoken in a hushed, close-mic breathy tone; lip movement matches dialogue.',
    insertZhHk: '[耳語] 以貼近收音的壓低氣聲演繹，嘴型精準對齊對白。'
  },
  {
    id: 'vox-urgent',
    category: 'voice',
    trigger: '/urgent',
    labelKey: 'composer.slash.urgent',
    insertEn:
      '[urgent] Tense, rapid delivery with a sharp breath before the line.',
    insertZhHk: '[急促] 語氣緊繃急促，開口前帶短促吸氣反應。'
  },
  {
    id: 'vox-pause',
    category: 'voice',
    trigger: '/pause',
    labelKey: 'composer.slash.pause',
    insertEn: '[stop] Hold a 1.5-second silent reaction beat before continuing.',
    insertZhHk: '[停頓] 留出 1.5 秒靜默眼神反應拍，再接後續動作。'
  },
  {
    id: 'vox-listener-still',
    category: 'voice',
    trigger: '/listener-still',
    labelKey: 'composer.slash.listenerStill',
    insertEn:
      'Only the named speaker moves their lips; all other characters keep mouth still and react silently.',
    insertZhHk:
      '僅指定說話者嘴部開合；同場傾聽角色保持閉嘴（mouth still），僅以眼神與微表情反應。'
  }
]

/**
 * Filter slash helpers by category and optional query text (with or without leading `/`).
 */
export function filterSlashHelpers(opts: {
  query?: string
  category?: SlashHelperCategory | 'all'
  mode?: 'image' | 'video'
}): SlashHelperItem[] {
  const raw = (opts.query ?? '').trim().replace(/^\/+/, '').toLowerCase()
  const cat = opts.category ?? 'all'
  const filtered = SLASH_HELPER_CATALOG.filter((item) => {
    if (cat !== 'all' && item.category !== cat) return false
    if (!raw) return true
    return (
      item.trigger.toLowerCase().includes(raw) ||
      item.insertEn.toLowerCase().includes(raw) ||
      item.insertZhHk.toLowerCase().includes(raw)
    )
  })
  if (opts.mode === 'image') {
    return [...filtered].sort((a, b) =>
      a.category === 'palette' && b.category !== 'palette'
        ? -1
        : b.category === 'palette' && a.category !== 'palette'
          ? 1
          : 0
    )
  }
  return filtered
}

export function pickSlashInsertText(
  item: SlashHelperItem,
  locale?: string
): string {
  return isZhLocale(locale) ? item.insertZhHk : item.insertEn
}

/**
 * Detect trailing `/query` token at the end of a prompt so typing `/` can auto-filter.
 */
export function extractTrailingSlashQuery(text: string): string | null {
  const m = /(?:^|\s)\/([a-zA-Z0-9_-]*)$/.exec(text)
  return m ? m[1] : null
}

/**
 * Insert a helper phrase or @Image directive into prompt text.
 * If the text ends with a `/partial` trigger token, replaces that token cleanly.
 */
export function insertHelperIntoPrompt(
  currentText: string,
  insertion: string
): string {
  const cleanInsert = insertion.trim()
  if (!cleanInsert) return currentText
  const stripped = currentText.replace(/(?:^|(\s))\/[a-zA-Z0-9_-]*$/, '$1')
  const base = stripped.trimEnd()
  if (!base) return cleanInsert
  const sep = base.endsWith('\n') ? '' : '\n'
  return `${base}${sep}${cleanInsert}`
}
