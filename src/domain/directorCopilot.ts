/**
 * AI Director Copilot — pure prompt builders & resilient JSON parsers for:
 *  1) One-Click Episode Script → Cast + Scenes + Props + Storyboard Breakdown
 *  2) Conversational Natural-Language Batch Shot Revision
 */

export interface CopilotCharacterDraft {
  name: string
  description: string
  appearance?: string
  costume?: string
  gender?: string
}

export interface CopilotSceneDraft {
  title: string
  description: string
  mood?: string
  lighting?: string
}

export interface CopilotPropDraft {
  name: string
  description: string
}

export interface CopilotBeatDraft {
  shotTitle: string
  durationSec: number
  characterName?: string
  sceneTitle?: string
  propName?: string
  camera?: string
  action?: string
  dialogue: string
}

export interface CopilotBreakdownPlan {
  title: string
  styleNote: string
  characters: CopilotCharacterDraft[]
  scenes: CopilotSceneDraft[]
  props: CopilotPropDraft[]
  beats: CopilotBeatDraft[]
}

export interface CopilotRevisionPatch {
  entryId: string
  dialogue: string
  durationSec?: number
  reason?: string
}

export interface CopilotRevisionPlan {
  summary: string
  patches: CopilotRevisionPatch[]
}

export function extractFirstJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const fenceMatch = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed)
  const candidate = fenceMatch ? fenceMatch[1]!.trim() : trimmed
  const firstBrace = candidate.indexOf('{')
  const lastBrace = candidate.lastIndexOf('}')
  if (firstBrace < 0 || lastBrace <= firstBrace) return null
  try {
    const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>
    }
  } catch {
    /* ignore malformed JSON */
  }
  return null
}

function clampBeatSec(value: unknown, fallback = 5): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(15, Math.max(2, Math.round(n)))
}

export function buildBreakdownCopilotMessages(params: {
  scriptText: string
  locale?: string
  targetBeats?: number
  aspectRatio?: string
}): Array<{ role: 'system' | 'user'; content: string }> {
  const beatsCount = Math.min(16, Math.max(3, Math.round(params.targetBeats ?? 6)))
  const lang = params.locale?.trim() || 'zh-HK'
  const aspect = params.aspectRatio === '9:16' ? '9:16 vertical short-drama' : '16:9 cinema'
  return [
    {
      role: 'system',
      content: [
        'You are an executive short-drama & anime storyboard director.',
        `Respond ONLY with valid JSON (no markdown commentary) in locale "${lang}".`,
        `Format the storyboard for ${aspect} pacing with ~${beatsCount} high-impact shots.`,
        'JSON schema:',
        '{"title":"string","styleNote":"string","characters":[{"name":"string","description":"string","appearance":"string","costume":"string","gender":"string"}],"scenes":[{"title":"string","description":"string","mood":"string","lighting":"string"}],"props":[{"name":"string","description":"string"}],"beats":[{"shotTitle":"string","durationSec":5,"characterName":"string","sceneTitle":"string","propName":"string","camera":"string","action":"string","dialogue":"string"}]}'
      ].join('\n')
    },
    {
      role: 'user',
      content: params.scriptText.trim()
    }
  ]
}

export function buildFallbackBreakdownPlan(
  scriptText: string,
  targetBeats = 4
): CopilotBreakdownPlan {
  const lines = scriptText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
  const title = (lines[0] || 'Instant Drama Episode').slice(0, 40)
  const chunks =
    lines.length > 0
      ? lines.slice(0, Math.max(1, targetBeats))
      : ['Opening shot — protagonist enters frame.']
  return {
    title,
    styleNote: 'Cinematic high-contrast lighting, crisp subject focus',
    characters: [
      {
        name: '主角',
        description: '核心敘事角色',
        appearance: '鮮明面部特徵，眼神堅定',
        costume: '現代俐落造型'
      }
    ],
    scenes: [
      {
        title: '主場景',
        description: chunks[0]!.slice(0, 80),
        mood: 'Dramatic',
        lighting: 'Key rim light'
      }
    ],
    props: [],
    beats: chunks.map((line, idx) => ({
      shotTitle: `Shot ${idx + 1}`,
      durationSec: 5,
      characterName: '主角',
      sceneTitle: '主場景',
      camera: idx === 0 ? 'Medium close-up, slow push-in' : 'Tracking shot',
      action: line.slice(0, 80),
      dialogue: line
    }))
  }
}

export function parseBreakdownCopilotResponse(
  raw: string,
  fallbackScript = ''
): CopilotBreakdownPlan {
  const obj = extractFirstJsonObject(raw)
  if (!obj) {
    return buildFallbackBreakdownPlan(fallbackScript)
  }
  const str = (v: unknown, def = ''): string =>
    typeof v === 'string' && v.trim() ? v.trim() : def

  const characters: CopilotCharacterDraft[] = Array.isArray(obj.characters)
    ? obj.characters
        .map((c): CopilotCharacterDraft | null => {
          if (!c || typeof c !== 'object') return null
          const r = c as Record<string, unknown>
          const name = str(r.name)
          if (!name) return null
          return {
            name,
            description: str(r.description, name),
            ...(str(r.appearance) ? { appearance: str(r.appearance) } : {}),
            ...(str(r.costume) ? { costume: str(r.costume) } : {}),
            ...(str(r.gender) ? { gender: str(r.gender) } : {})
          }
        })
        .filter((x): x is CopilotCharacterDraft => x !== null)
    : []

  const scenes: CopilotSceneDraft[] = Array.isArray(obj.scenes)
    ? obj.scenes
        .map((s): CopilotSceneDraft | null => {
          if (!s || typeof s !== 'object') return null
          const r = s as Record<string, unknown>
          const title = str(r.title)
          if (!title) return null
          return {
            title,
            description: str(r.description, title),
            ...(str(r.mood) ? { mood: str(r.mood) } : {}),
            ...(str(r.lighting) ? { lighting: str(r.lighting) } : {})
          }
        })
        .filter((x): x is CopilotSceneDraft => x !== null)
    : []

  const props: CopilotPropDraft[] = Array.isArray(obj.props)
    ? obj.props
        .map((p): CopilotPropDraft | null => {
          if (!p || typeof p !== 'object') return null
          const r = p as Record<string, unknown>
          const name = str(r.name)
          if (!name) return null
          return {
            name,
            description: str(r.description, name)
          }
        })
        .filter((x): x is CopilotPropDraft => x !== null)
    : []

  const beats: CopilotBeatDraft[] = Array.isArray(obj.beats)
    ? obj.beats
        .map((b, i): CopilotBeatDraft | null => {
          if (!b || typeof b !== 'object') return null
          const r = b as Record<string, unknown>
          const dialogue = str(r.dialogue) || str(r.action)
          if (!dialogue) return null
          return {
            shotTitle: str(r.shotTitle, `Shot ${i + 1}`),
            durationSec: clampBeatSec(r.durationSec, 5),
            ...(str(r.characterName) ? { characterName: str(r.characterName) } : {}),
            ...(str(r.sceneTitle) ? { sceneTitle: str(r.sceneTitle) } : {}),
            ...(str(r.propName) ? { propName: str(r.propName) } : {}),
            ...(str(r.camera) ? { camera: str(r.camera) } : {}),
            ...(str(r.action) ? { action: str(r.action) } : {}),
            dialogue
          }
        })
        .filter((x): x is CopilotBeatDraft => x !== null)
    : []

  if (beats.length === 0) {
    return buildFallbackBreakdownPlan(fallbackScript)
  }

  return {
    title: str(obj.title, 'Instant Drama Episode'),
    styleNote: str(
      obj.styleNote,
      'Cinematic lighting, consistent character continuity'
    ),
    characters,
    scenes,
    props,
    beats
  }
}

export function formatCopilotBeatDialogue(beat: CopilotBeatDraft): string {
  const parts: string[] = []
  if (beat.camera?.trim()) parts.push(`[${beat.camera.trim()}]`)
  if (beat.action?.trim() && beat.action.trim() !== beat.dialogue.trim()) {
    parts.push(`(${beat.action.trim()})`)
  }
  parts.push(beat.dialogue.trim())
  return parts.join(' ')
}

export function buildReviseCopilotMessages(params: {
  instruction: string
  locale?: string
  entries: ReadonlyArray<{
    id: string
    index: number
    dialogue: string
    durationSec: number
  }>
}): Array<{ role: 'system' | 'user'; content: string }> {
  const lang = params.locale?.trim() || 'zh-HK'
  const listing = params.entries
    .map(
      (e) =>
        `Shot #${e.index} (entryId="${e.id}", ${e.durationSec}s): ${e.dialogue || '(empty)'}`
    )
    .join('\n')
  return [
    {
      role: 'system',
      content: [
        'You are an AI Storyboard Script Doctor.',
        `Respond ONLY with valid JSON in locale "${lang}".`,
        'Modify ONLY the shots relevant to the director instruction, preserving exact entryId strings.',
        'JSON schema:',
        '{"summary":"string","patches":[{"entryId":"string","dialogue":"string","durationSec":5,"reason":"string"}]}'
      ].join('\n')
    },
    {
      role: 'user',
      content: `Current Storyboard:\n${listing}\n\nDirector Instruction:\n${params.instruction.trim()}`
    }
  ]
}

export function parseReviseCopilotResponse(
  raw: string,
  validEntryIds: ReadonlySet<string>
): CopilotRevisionPlan {
  const obj = extractFirstJsonObject(raw)
  if (!obj) {
    return { summary: '', patches: [] }
  }
  const summary = typeof obj.summary === 'string' ? obj.summary.trim() : ''
  const patches: CopilotRevisionPatch[] = Array.isArray(obj.patches)
    ? obj.patches
        .map((p): CopilotRevisionPatch | null => {
          if (!p || typeof p !== 'object') return null
          const r = p as Record<string, unknown>
          const entryId = typeof r.entryId === 'string' ? r.entryId.trim() : ''
          const dialogue =
            typeof r.dialogue === 'string' ? r.dialogue.trim() : ''
          if (!entryId || !validEntryIds.has(entryId) || !dialogue) return null
          return {
            entryId,
            dialogue,
            ...(r.durationSec !== undefined
              ? { durationSec: clampBeatSec(r.durationSec) }
              : {}),
            ...(typeof r.reason === 'string' && r.reason.trim()
              ? { reason: r.reason.trim() }
              : {})
          }
        })
        .filter((x): x is CopilotRevisionPatch => x !== null)
    : []
  return { summary, patches }
}
