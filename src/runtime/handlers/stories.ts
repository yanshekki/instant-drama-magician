import { PromptCatalog, resolvePromptContext } from '../../prompts'
import { defaultStoryTitle, defaultDuration, maybeAppendMultiRef } from '../../domain/residualLabels'
import {
  filterChaptersForPrompt,
  formatChaptersForPrompt
} from '../../domain/storyChapterPrompt'
/**
 * Domain IPC handlers (split for maintainability).
 */
import { existsSync, writeFileSync } from 'fs'
import { DemoSeedService } from '../../application/services'
import type { CreateStoryInput } from '../../types/domain'
import { chatContentText } from '../../types/domain'
import { AppError } from '../../types/errors'
import type { HandlerContext } from './context'

export function registerStoriesHandlers(ctx: HandlerContext): void {
  const {
    reg,
    host,
    stories,
    generation,
    activity,
    settingsStore
  } = ctx

// ─── Stories ───────────────────────────────────────────────
reg(
  'stories:list',
  (async () => stories().list())
)
reg(
  'stories:get',
  (async ( id: string) => stories().get(id))
)
reg(
  'stories:create',
  (async ( input: CreateStoryInput) => stories().create(input))
)
reg(
  'stories:update',
  (
    async (
      id: string,
      data: {
        title?: string
        status?: string
        styleNote?: string | null
        hardRules?: string | null
        artStyle?: string | null
        coverPath?: string | null
        refGalleryJson?: string | null
      }
    ) => stories().update(id, data)
  )
)

/** Poster / list cover for a story (pure generate by default). */
reg(
  'stories:generateCover',
  (
    async (
      payload: {
        storyId: string
        referenceImagePath?: string | null
        referenceImagePaths?: string[] | null
        useIdentityEdit?: boolean
        idea?: string | null
        locale?: string
        promptOverride?: string | null
        promptTemplateId?: string | null
      }
    ) => {
      const locale = PromptCatalog.locale(payload.locale)
      const row = await stories().get(payload.storyId)
      const title = String(
        (row as { title?: string }).title ??
          defaultStoryTitle(locale)
      )
      const styleNote =
        typeof (row as { styleNote?: string | null }).styleNote === 'string'
          ? (row as { styleNote: string }).styleNote
          : ''
      const idea = (payload.idea ?? '').trim()
      const {
        aspectFromImageSize
      } = await import('../../types/settings')
      const { getArtStyle } = await import(
        '../../domain/characterArtStyles'
      )
      const { allRefPaths, appendMultiRefNote, pickPrimaryRefPath } =
        await import('../../domain/imageGenConfirm')
      const artStyle = getArtStyle(
        (row as { artStyle?: string | null }).artStyle ?? undefined
      )
      const size = ctx.settings.imageSizeWide || '1792x1024'
      const aspectRatio = aspectFromImageSize(size)
      const coverLang = resolvePromptContext(String(locale || 'zh-HK'))
      const { assembleSystemPrompt, shouldForceCinematic } = await import(
        '../../domain/promptTemplates'
      )
      const posterLead = shouldForceCinematic(payload.promptTemplateId)
        ? [
            PromptCatalog.t(locale, 'cover.posterLead'),
            PromptCatalog.t(locale, 'tpl.system.cinematicLock')
          ].join(' ')
        : PromptCatalog.t(locale, 'cover.posterLead')
      const recipeTail = assembleSystemPrompt({
        locale,
        templateId: payload.promptTemplateId,
        family: 'media',
        base: ''
      }).trim()
      const basePrompt = [
        posterLead,
        PromptCatalog.t(locale, 'cover.titleMood', { title }),
        artStyle.promptBlock,
        styleNote
          ? PromptCatalog.t(locale, 'cover.styleBible', { style: styleNote })
          : '',
        idea ? PromptCatalog.t(locale, 'cover.extraDir', { idea }) : '',
        PromptCatalog.t(locale, 'cover.establishing'),
        PromptCatalog.t(locale, 'cover.medium'),
        recipeTail,
        coverLang.outputLock
      ]
        .filter(Boolean)
        .join(' ')
      const refList = allRefPaths(
        payload.referenceImagePath,
        payload.referenceImagePaths
      ).filter((p) => existsSync(p))
      const primary = pickPrimaryRefPath(
        payload.referenceImagePath,
        refList
      )
      const refPath =
        primary && existsSync(primary) ? primary : null
      const usedEdit = Boolean(
        payload.useIdentityEdit === true && refPath
      )
      const override =
        typeof payload.promptOverride === 'string' &&
        payload.promptOverride.trim()
          ? payload.promptOverride.trim()
          : null
      const editPrefix = PromptCatalog.t(locale, 'cover.editPrefix')
      let prompt = override ?? (usedEdit ? editPrefix + basePrompt : basePrompt)
      if (!override) {
        prompt = maybeAppendMultiRef(prompt, refList, locale, appendMultiRefNote)
      }
      const img = usedEdit
        ? await ctx.aiClient.editImage({
            prompt,
            imagePath: refPath!,
            size,
            aspectRatio
          })
        : await ctx.aiClient.generateImage({ prompt, size, aspectRatio })
      const store = generation().getMediaStore()
      store.ensureTmpDir()
      const outPath = store.tmpImagePath('story_cover', '.png')
      writeFileSync(outPath, Buffer.from(img.b64, 'base64'))
      return {
        path: outPath,
        draft: true,
        usedEdit,
        label: PromptCatalog.t(locale, 'cover.label')
      }
    }
  )
)

reg(
  'stories:commitCover',
  (
    async (
      payload: { storyId: string; path: string; label?: string }
    ) => {
      const row = await stories().get(payload.storyId)
      if (!payload.path || !existsSync(payload.path)) {
        throw new AppError('NOT_FOUND', 'errors.draftNotFound')
      }
      const store = generation().getMediaStore()
      const finalPath = store.promoteTmpStoryImage(
        payload.storyId,
        payload.path,
        'cover'
      )
      const {
        appendGalleryItem,
        parseCharacterGallery,
        serializeCharacterGallery
      } = await import('../../domain/characterGallery')
      const gallery = parseCharacterGallery(
        (row as { refGalleryJson?: string | null }).refGalleryJson,
        {
          refImagePath: (row as { coverPath?: string | null }).coverPath
        }
      )
      const nextGallery = appendGalleryItem(gallery, {
        path: finalPath,
        kind: 'sheet',
        label: payload.label ?? 'Story cover'
      })
      const updated = await stories().update(payload.storyId, {
        coverPath: finalPath,
        refGalleryJson: serializeCharacterGallery(nextGallery)
      })
      return {
        story: updated,
        path: finalPath,
        gallery: nextGallery
      }
    }
  )
)
reg(
  'stories:delete',
  (async ( id: string) => stories().delete(id))
)
reg(
  'stories:seedDemo',
  (async ( locale?: string) => {
    const result = await new DemoSeedService(host.getPrisma()).seed(locale ?? 'zh-HK')
    settingsStore.save({ firstRunSeen: true })
    return result
  })
)

/** AI style bible from title / idea. */
reg(
  'stories:aiFillMeta',
  (
    async (
      payload: {
        storyId?: string
        title?: string
        idea?: string
        existingStyleNote?: string | null
        existingHardRules?: string | null
        locale?: string
        promptTemplateId?: string | null
      }
    ) => {
      const locale = payload.locale ?? 'zh-HK'
      let title = payload.title?.trim() || ''
      let existingStyleNote = payload.existingStyleNote
      let existingHardRules = payload.existingHardRules
      if (payload.storyId) {
        const s = await stories().get(payload.storyId)
        title = title || s.title
        existingStyleNote =
          existingStyleNote ?? (s as { styleNote?: string | null }).styleNote
        existingHardRules =
          existingHardRules ??
          (s as { hardRules?: string | null }).hardRules
      }
      if (!title && !payload.idea?.trim()) {
        throw new AppError(
          'VALIDATION',
          'errors.ideaOrDraftRequired',
          'Enter a story title or idea first'
        )
      }
      const {
        buildStoryMetaSystemPrompt,
        buildStoryMetaUserPrompt,
        extractStoryMetaJson
      } = await import('../../domain/storyMasterPrompt')
      const contextSnippets: string[] = []
      if (payload.storyId) {
        const full = await host.getPrisma().story.findUnique({
          where: { id: payload.storyId },
          include: {
            storyCharacters: {
              take: 16,
              include: { character: true }
            },
            storyScenes: {
              take: 16,
              include: { scene: true },
              orderBy: { sceneNumber: 'asc' }
            },
            storyProps: { take: 12, include: { prop: true } }
          }
        })
        for (const link of full?.storyCharacters ?? []) {
          const c = link.character
          contextSnippets.push(
            `cast: ${c.name} — ${(c.description || c.appearance || '').slice(0, 120)}`
          )
        }
        for (const link of full?.storyScenes ?? []) {
          const s = link.scene
          contextSnippets.push(
            `scene #${link.sceneNumber}: ${(s.title || s.description || '').slice(0, 100)}`
          )
        }
        for (const link of full?.storyProps ?? []) {
          contextSnippets.push(`prop: ${link.prop.name}`)
        }
      }
      const completion = await ctx.aiClient.chat({
        messages: [
          {
            role: 'system',
            content: buildStoryMetaSystemPrompt(
              locale,
              payload.promptTemplateId
            )
          },
          {
            role: 'user',
            content: buildStoryMetaUserPrompt({
              title: title || PromptCatalog.t(locale, 'story.untitled'),
              idea: payload.idea,
              existingStyleNote,
              existingHardRules,
              contextSnippets,
              locale
            })
          }
        ],
        max_tokens: 1200
      })
      const raw = chatContentText(completion.choices[0]?.message.content)
      const meta = extractStoryMetaJson(raw, locale)
      activity.append({
        kind: 'story',
        message: 'aiFillMeta',
        storyId: payload.storyId,
        meta: {
          chars: meta.styleNote.length,
          hardRules: meta.hardRules.length
        }
      })
      return {
        styleNote: meta.styleNote,
        hardRules: meta.hardRules,
        raw
      }
    }
  )
)

/**
 * AI script beats → optional replace timeline entries.
 * Maps character/scene/prop names to cast ids when possible.
 */
reg(
  'stories:aiFillScript',
  (
    async (
      payload: {
        storyId: string
        idea?: string
        locale?: string
        /** When true, delete existing timeline then create new beats */
        replace?: boolean
        promptTemplateId?: string | null
        chapterIds?: string[]
      }
    ) => {
      const locale = payload.locale ?? 'zh-HK'
      if (!payload.storyId) {
        throw new AppError('VALIDATION', 'errors.storyIdRequired')
      }
      const story = await stories().get(payload.storyId)
      const pickedChapters = filterChaptersForPrompt(
        (
          (story as {
            chapters?: Array<{
              id: string
              order: number
              title: string
              body: string
            }>
          }).chapters ?? []
        ),
        payload.chapterIds
      )
      if (
        Array.isArray(payload.chapterIds) &&
        payload.chapterIds.length > 0 &&
        pickedChapters.length === 0
      ) {
        throw new AppError('VALIDATION', 'errors.chaptersRequired')
      }
      const {
        beatAiMaxBeats,
        beatAiMaxTokens,
        buildStoryBeatsSystemPrompt,
        buildStoryBeatsUserPrompt,
        extractStoryBeatsJson,
        resolveBeatIds
      } = await import('../../domain/storyMasterPrompt')
      const maxBeats = beatAiMaxBeats(pickedChapters.length)
      const maxTokens = beatAiMaxTokens(maxBeats)
      const storyActions = (
        story as {
          actions?: Array<{
            id: string
            name: string
            description?: string | null
            motionNotes?: string | null
          }>
        }
      ).actions ?? []
      const completion = await ctx.aiClient.chat({
        messages: [
          {
            role: 'system',
            content: buildStoryBeatsSystemPrompt(
              locale,
              payload.promptTemplateId,
              { maxBeats }
            )
          },
          {
            role: 'user',
            content: buildStoryBeatsUserPrompt({
              title: story.title,
              styleNote: (story as { styleNote?: string | null }).styleNote,
              idea: payload.idea,
              characters: story.characters.map((c) => ({
                name: c.name,
                description: [
                  c.description,
                  c.appearance,
                  c.costume,
                  c.personality
                ]
                  .filter(Boolean)
                  .join(' · ')
                  .slice(0, 200),
                spokenLanguages: (
                  c as { spokenLanguages?: string | null }
                ).spokenLanguages
              })),
              scenes: story.scenes.map((s) => ({
                sceneNumber: s.sceneNumber,
                title: s.title,
                description: [s.description, s.script]
                  .filter(Boolean)
                  .join(' | ')
                  .slice(0, 220)
              })),
              props: story.props.map((p) => ({
                name: p.name,
                description: p.description
              })),
              actions: storyActions.map((a) => ({
                name: a.name,
                description: a.description,
                motionNotes: a.motionNotes
              })),
              chaptersText: formatChaptersForPrompt(
                pickedChapters.map((c, i) => ({
                  order: c.order ?? i,
                  title: c.title ?? '',
                  body: c.body ?? ''
                })),
                locale
              ),
              locale
            })
          }
        ],
        max_tokens: maxTokens,
        timeoutMs: 240_000
      })
      const raw = chatContentText(completion.choices[0]?.message.content)
      const drafts = extractStoryBeatsJson(raw, locale)
      const cast = {
        characters: story.characters.map((c) => ({
          id: c.id,
          name: c.name
        })),
        scenes: story.scenes.map((s) => ({
          id: s.id,
          sceneNumber: s.sceneNumber,
          title: s.title,
          description: s.description
        })),
        props: story.props.map((p) => ({ id: p.id, name: p.name })),
        actions: storyActions.map((a) => ({ id: a.id, name: a.name }))
      }

      if (payload.replace !== false) {
        await host.getPrisma().timelineEntry.deleteMany({
          where: { storyId: payload.storyId }
        })
      }

      const created: Array<{
        id: string
        dialogue: string
        beatContentJson: string | null
        characterId: string | null
        sceneId: string | null
        propId: string | null
        order: number
      }> = []
      let orderBase = 0
      let timeCursor = 0
      if (payload.replace === false) {
        const max = await host.getPrisma().timelineEntry.aggregate({
          where: { storyId: payload.storyId },
          _max: { order: true, endTime: true }
        })
        orderBase = (max._max.order ?? -1) + 1
        timeCursor = max._max.endTime ?? 0
      }
      const { serializeIdList } = await import(
        '../../domain/timelineBindings'
      )
      const { snapVideoSeconds } = await import(
        '../../domain/videoDuration'
      )
      for (let i = 0; i < drafts.length; i++) {
        const ids = resolveBeatIds(drafts[i], cast)
        const order = orderBase + i
        // AI video hard limit is 6|10s — never create beats longer than that
        // or multi-select / dialogue save will fail validation on update.
        const dur = snapVideoSeconds(
          typeof ids.durationSeconds === 'number'
            ? ids.durationSeconds
        /* v8 ignore next */
            : defaultDuration(null)
        )
        const start = timeCursor
        const end = start + dur
        timeCursor = end
        const row = await host.getPrisma().timelineEntry.create({
          data: {
            storyId: payload.storyId,
            startTime: start,
            endTime: end,
            order,
            dialogue: drafts[i].dialogue || drafts[i].scriptText,
            beatContentJson: drafts[i].beatContentJson,
            characterId: ids.characterId,
            sceneId: ids.sceneId,
            propId: ids.propId,
            actionId: ids.actionId,
            characterIds: serializeIdList(ids.characterIds),
            sceneIds: serializeIdList(ids.sceneIds),
            propIds: serializeIdList(ids.propIds),
            actionIds: serializeIdList(ids.actionIds)
          }
        })
        created.push({
          id: row.id,
          dialogue: row.dialogue ?? '',
          beatContentJson:
            (row as { beatContentJson?: string | null }).beatContentJson ??
        /* v8 ignore next */
            null,
          characterId: row.characterId,
          sceneId: row.sceneId,
          propId: row.propId,
          order: row.order
        })
      }
      activity.append({
        kind: 'story',
        message: 'aiFillScript',
        storyId: payload.storyId,
        meta: { beats: created.length, replace: payload.replace !== false }
      })
      return { beats: created, drafts, raw }
    }
  )
)

reg(
  'stories:directorCopilot',
  (
    async (payload: {
      mode: 'breakdown' | 'revise'
      storyId?: string
      scriptText?: string
      instruction?: string
      locale?: string
      targetBeats?: number
      aspectRatio?: string
      engine?: 'default' | 'antigravity'
    }) => {
      const {
        buildBreakdownCopilotMessages,
        buildFallbackBreakdownPlan,
        buildReviseCopilotMessages,
        parseBreakdownCopilotResponse,
        parseReviseCopilotResponse
      } = await import('../../domain/directorCopilot')
      const locale = String(payload?.locale || ctx.settings.uiLanguage || 'zh-HK')
      const aspect = String(payload?.aspectRatio || ctx.settings.aspectRatio || '16:9')
      const useAntigravity = payload?.engine === 'antigravity'

      const runCopilotMessages = async (
        messages: Array<{ role: string; content: unknown }>
      ): Promise<string> => {
        if (useAntigravity) {
          const { runAntigravityDirectorTask } = await import(
            '../../infrastructure/gateway/AntigravitySubagentService'
          )
          const { whichOnPath } = await import(
            '../../infrastructure/gateway/GrokGatewayService'
          )
          const prompt = messages
            .map((m) => `[${m.role.toUpperCase()}]\n${chatContentText(m.content as never)}`)
            .join('\n\n')
          return runAntigravityDirectorTask({
            prompt,
            which: (cmd) => whichOnPath(cmd)
          })
        }
        const resp = await ctx.aiClient.chat({
          messages: messages as never
        })
        return chatContentText(resp.choices[0]?.message.content)
      }

      if (payload?.mode === 'revise') {
        if (!payload.storyId) {
          throw new AppError('VALIDATION', 'errors.storyNotFound')
        }
        const entriesRaw = await host.getPrisma().timelineEntry.findMany({
          where: { storyId: payload.storyId },
          orderBy: { order: 'asc' }
        })
        const entries = entriesRaw.map((e, idx) => ({
          id: e.id,
          index: idx + 1,
          dialogue: e.dialogue ?? '',
          durationSec: Math.max(2, Math.round(e.endTime - e.startTime))
        }))
        const instruction = (payload.instruction ?? '').trim()
        if (!instruction || entries.length === 0) {
          return { mode: 'revise' as const, summary: '', patches: [] }
        }
        try {
          const raw = await runCopilotMessages(
            buildReviseCopilotMessages({
              instruction,
              locale,
              entries
            })
          )
          const parsed = parseReviseCopilotResponse(
            raw,
            new Set(entries.map((e) => e.id))
          )
          return { mode: 'revise' as const, ...parsed }
        } catch (err) {
          if (useAntigravity && err instanceof AppError) throw err
          return { mode: 'revise' as const, summary: '', patches: [] }
        }
      }

      const scriptText = (payload?.scriptText ?? '').trim()
      if (!scriptText) {
        return {
          mode: 'breakdown' as const,
          plan: buildFallbackBreakdownPlan('', payload?.targetBeats ?? 4),
          degraded: true
        }
      }
      try {
        const raw = await runCopilotMessages(
          buildBreakdownCopilotMessages({
            scriptText,
            locale,
            targetBeats: payload?.targetBeats,
            aspectRatio: aspect
          })
        )
        return {
          mode: 'breakdown' as const,
          plan: parseBreakdownCopilotResponse(raw, scriptText),
          degraded: false
        }
      } catch (err) {
        if (useAntigravity && err instanceof AppError) throw err
        return {
          mode: 'breakdown' as const,
          plan: buildFallbackBreakdownPlan(scriptText, payload?.targetBeats ?? 4),
          degraded: true
        }
      }
    }
  )
)

}
