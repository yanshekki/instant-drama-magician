import type {
  CharacterProfileFields,
  CreateChapterInput,
  CreateCharacterInput,
  CreateActionInput,
  CreatePropInput,
  CreateSceneInput,
  CreateStoryInput,
  CreateTimelineEntryInput,
  MediaStatus,
  PropProfileFields,
  SceneProfileFields,
  UpdateActionInput,
  UpdateChapterInput,
  UpdateCharacterInput,
  UpdatePropInput,
  UpdateSceneInput,
  UpdateTimelineEntryInput
} from './domain'
import type { AppSettings } from './settings'

/** Unified auto-update state (desktop GitHub + informational channels). */
export type UpdateStateDto = {
  channel?: string
  status: string
  currentVersion: string
  latestVersion?: string
  progress?: number
  message?: string
  messageKey?: string
  releaseNotes?: string | null
  releaseUrl?: string
  installCommand?: string
  canAutoInstall?: boolean
  canDownload?: boolean
  canCheck?: boolean
  errorKind?: string
  source?: string
}

export type NpmUpdateCheckDto = {
  packageName: string
  currentVersion: string
  latestVersion: string | null
  updateAvailable: boolean
  checkedAt: string
  installCommand: string
  error?: string
  channel?: string
}

/** Actions pushed from the native application menu to the renderer. */
export type MenuAction =
  | { type: 'navigate'; path: string }
  | { type: 'new-story' }
  | { type: 'export-full' }
  | { type: 'import-full' }
  | { type: 'export-story' }
  | { type: 'import-story' }
  | { type: 'export-support' }
  | { type: 'preferences' }
  | { type: 'about' }
  | { type: 'check-updates' }
  | { type: 'open-user-data' }
  | { type: 'open-media' }
  | { type: 'full-backup-exported'; filePath: string }
  | { type: 'screenshot-saved'; filePath: string }
  | { type: 'open-legal'; kind: 'disclaimer' | 'terms' }

/** Renderer-facing Electron IPC API (mirrors preload bridge). */
export interface ElectronApi {
  stories: {
    list: () => Promise<unknown>
    get: (id: string) => Promise<unknown>
    create: (input: CreateStoryInput) => Promise<{ id: string }>
    update: (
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
    ) => Promise<unknown>
    delete: (id: string) => Promise<{ ok: boolean }>
    generateCover: (payload: {
      storyId: string
      referenceImagePath?: string | null
      referenceImagePaths?: string[] | null
      useIdentityEdit?: boolean
      idea?: string | null
      locale?: string
      promptOverride?: string | null
      promptTemplateId?: string | null
    }) => Promise<{
      path: string
      draft?: boolean
      usedEdit?: boolean
      label?: string
    }>
    commitCover: (payload: {
      storyId: string
      path: string
      label?: string
    }) => Promise<{
      story: unknown
      path: string
      gallery?: unknown
    }>
    seedDemo: (locale?: string) => Promise<{ storyId: string; title: string }>
    aiFillMeta: (payload: {
      storyId?: string
      title?: string
      idea?: string
      existingStyleNote?: string | null
      existingHardRules?: string | null
      locale?: string
      promptTemplateId?: string | null
    }) => Promise<{ styleNote: string; hardRules: string; raw: string }>
    aiFillScript: (payload: {
      storyId: string
      idea?: string
      locale?: string
      replace?: boolean
      promptTemplateId?: string | null
      chapterIds?: string[]
    }) => Promise<{
      beats: Array<{
        id: string
        dialogue: string
        characterId: string | null
        sceneId: string | null
        propId: string | null
        order: number
      }>
      drafts: unknown[]
      raw: string
    }>
    linkCharacter: (payload: {
      storyId: string
      characterId: string
      roleNote?: string
      costumeId?: string | null
    }) => Promise<unknown>
    setCharacterCostume: (payload: {
      storyId: string
      characterId: string
      costumeId: string | null
    }) => Promise<unknown>
    unlinkCharacter: (payload: {
      storyId: string
      characterId: string
    }) => Promise<{ ok: boolean }>
    linkScene: (payload: {
      storyId: string
      sceneId: string
      sceneNumber?: number
    }) => Promise<unknown>
    unlinkScene: (payload: {
      storyId: string
      sceneId: string
    }) => Promise<{ ok: boolean }>
    linkProp: (payload: {
      storyId: string
      propId: string
    }) => Promise<unknown>
    unlinkProp: (payload: {
      storyId: string
      propId: string
    }) => Promise<{ ok: boolean }>
    linkAction: (payload: {
      storyId: string
      actionId: string
    }) => Promise<unknown>
    unlinkAction: (payload: {
      storyId: string
      actionId: string
    }) => Promise<{ ok: boolean }>
    listCast: (storyId: string) => Promise<{
      characters: unknown[]
      scenes: unknown[]
      props: unknown[]
      actions?: unknown[]
    }>
    directorCopilot: (payload: {
      mode: 'breakdown' | 'revise'
      storyId?: string
      scriptText?: string
      instruction?: string
      locale?: string
      targetBeats?: number
      aspectRatio?: string
      engine?: 'default' | 'antigravity'
    }) => Promise<
      | {
          mode: 'breakdown'
          plan: import('../domain/directorCopilot').CopilotBreakdownPlan
          degraded?: boolean
        }
      | {
          mode: 'revise'
          summary: string
          patches: import('../domain/directorCopilot').CopilotRevisionPatch[]
        }
    >
  }
  chapters: {
    list: (storyId: string) => Promise<unknown>
    create: (input: CreateChapterInput) => Promise<unknown>
    update: (id: string, data: UpdateChapterInput) => Promise<unknown>
    delete: (id: string) => Promise<{ ok: boolean }>
    reorder: (storyId: string, orderedIds: string[]) => Promise<unknown>
    aiFill: (payload: {
      storyId: string
      idea?: string
      locale?: string
      replace?: boolean
      chapterCount?: number
      wordsPerChapter?: number
      promptTemplateId?: string | null
    }) => Promise<{
      chapters: unknown[]
      replaced: boolean
      drafts?: unknown
      raw: string
    }>
    aiPolish: (payload: {
      storyId: string
      chapterId: string
      idea?: string
      locale?: string
      promptTemplateId?: string | null
    }) => Promise<{ chapter: unknown; raw: string }>
    generateCast: (payload: {
      storyId: string
      idea?: string
      locale?: string
      preview?: boolean
      drafts?: unknown
      promptTemplateId?: string | null
    }) => Promise<{
      preview: boolean
      plan: unknown
      summary: { create: number; link: number; skip: number }
      drafts: unknown
      raw: string
    }>
  }
  characters: {
    list: (
      opts?: string | { storyId?: string; q?: string; forStory?: boolean }
    ) => Promise<unknown>
    get: (id: string) => Promise<unknown>
    create: (input: CreateCharacterInput) => Promise<unknown>
    update: (id: string, data: UpdateCharacterInput) => Promise<unknown>
    delete: (id: string) => Promise<{ ok: boolean }>
    importSoulMd: () => Promise<{ filePath: string; content: string } | null>
    importSoulMdUrl: (url: string) => Promise<{
      url: string
      content: string
      name: string | null
      description: string
      parsed: unknown
    }>
    readSoulContent: (payload: {
      soulMdPath?: string | null
      soulHubId?: number | null
    }) => Promise<{
      source: 'hub' | 'file' | 'none'
      content: string
      id?: number
      title?: string
      path?: string
    }>
    /** Save user-edited soul markdown to a local .md file */
    writeSoulContent: (payload: {
      content: string
      filePath?: string | null
      characterId?: string | null
    }) => Promise<{ filePath: string; content: string }>
    aiFill: (payload: {
      idea?: string
      storyId?: string
      locale?: string
      /** All profile form fields currently filled */
      existingDraft?: Record<string, unknown>
      /** Full soul.md / hub markdown for identity merge */
      soulContent?: string | null
      suggestFromStory?: boolean
      /** @deprecated Prefer segmentKeys */
      segmentKey?: string | null
      segmentKeys?: string[] | null
      /** Gallery / external still — vision fill allowed with image alone */
      referenceImagePath?: string | null
      referenceImagePaths?: string[] | null
      promptTemplateId?: string | null
    }) => Promise<{
      profile: CharacterProfileFields
      profileJson: string
      raw: string
    }>
    generateSoul: (payload: {
      storyId?: string
      locale?: string
      profile: Record<string, unknown>
      existingSoul?: string | null
      userRequest?: string | null
      promptTemplateId?: string | null
    }) => Promise<{
      content: string
      filePath: string
      title: string
      raw: string
    }>
    /**
     * @deprecated Prefer `mediaGen.extract` → `polish` → `generateImage`
     * (kind `character-sheet`) then `commitSheet`.
     */
    generateSheet: (payload: {
      characterId: string
      variant?: string
      /** Identity-lock ref path; only used when useIdentityEdit is true. */
      referenceImagePath?: string | null
      /** Multi-select identity stills; first path is edit base */
      referenceImagePaths?: string[] | null
      /**
       * When true, image_edit with referenceImagePath.
       * When false/omit, pure generate so layout packages differ.
       */
      useIdentityEdit?: boolean
      /** false = draft only (default for UI); true = write gallery immediately */
      persist?: boolean
      artStyle?: string | null
      /** Full prompt override from pre-gen confirm modal */
      promptOverride?: string | null
    }) => Promise<{
      character: unknown
      path: string
      size?: string
      aspect?: string
      gallery?: Array<{
        id: string
        path: string
        kind: string
        label: string
        createdAt: string
      }>
      usedEdit?: boolean
      referencePath?: string | null
      enhance?: {
        enhanced: boolean
        before?: string
        after?: string
        reason?: string
      }
      draft?: boolean
      label?: string
      variant?: string
      layer?: string
      artStyle?: string
    }>
    /** Animate one gallery still into a self-intro video using character bible. */
    generateIntroVideo: (payload: {
      characterId: string
      sourceImagePath: string
      durationSeconds?: number
      locale?: string
    }) => Promise<{
      character: unknown
      path: string
      sourceImagePath: string
      gallery: Array<{
        id: string
        path: string
        kind: string
        label: string
        createdAt: string
        introVideoPath?: string | null
      }>
      jobId?: string
      degraded?: boolean
    }>
    commitSheet: (payload: {
      characterId: string
      path: string
      variant?: string
      label?: string
      layer?: string
      costumeDescription?: string | null
    }) => Promise<{
      character: unknown
      path: string
      gallery?: Array<{
        id: string
        path: string
        kind: string
        label: string
        createdAt: string
        layer?: string
      }>
    }>
    swapCostume: (payload: {
      characterId: string
      costumeDescription: string
      baseImagePath?: string | null
      artStyle?: string | null
      pose?: string | null
      persist?: boolean
      updateCostumeField?: boolean
    }) => Promise<{
      character: unknown
      path: string
      size?: string
      aspect?: string
      gallery?: Array<{
        id: string
        path: string
        kind: string
        label: string
        createdAt: string
        layer?: string
      }>
      basePath?: string
      pickReason?: string
      enhance?: unknown
      draft?: boolean
      label?: string
      variant?: string
      layer?: string
      costumeDescription?: string
      artStyle?: string
      pose?: string
    }>
    renderPhotoBook: (payload: {
      characterId: string
      mode: 'slideshow' | 'ai-clips'
      albumId?: string
      shotIds?: string[]
      durationSeconds?: number
      locale?: string
      introTemplateId?: string
      concatOnly?: boolean
    }) => Promise<{
      character: unknown
      path: string
      videoMode: 'slideshow' | 'ai-clips'
      photoBook: {
        albums: Array<{
          id: string
          name: string
          shots: Array<{
            id: string
            sceneId: string
            propIds: string[]
            actionId?: string
            notes?: string
            stillPath?: string
            clipPath?: string
            cameraTemplateId?: string
          }>
          videoPath?: string
          videoMode?: 'slideshow' | 'ai-clips'
        }>
      }
    }>
    suggestWardrobe: (payload: {
      characterId?: string
      storyId?: string
      /** @deprecated Prefer segmentKeys */
      segmentKey?: string | null
      segmentKeys?: string[] | null
      locale?: string
      name?: string
      appearance?: string | null
      costume?: string | null
      ageRange?: string | null
      gender?: string | null
      description?: string | null
      personality?: string | null
      visualTags?: string | null
      mannerisms?: string | null
      soulExcerpt?: string | null
      userRequest?: string | null
      existingCostumeNames?: string[]
      promptTemplateId?: string | null
    }) => Promise<{
      suggestion: {
        name: string
        costume: string
        artStyle: string
        rationale: string
      }
      raw: string
      segmentLabel?: string | null
      storyTitle?: string | null
    }>
  }
  souls: {
    list: (opts?: {
      page?: number
      limit?: number
      q?: string
      role?: string
    }) => Promise<{
      success: boolean
      count: number
      total_count?: number
      current_page?: number
      total_pages?: number
      data: Array<{
        id: number
        title: string
        description: string
        role: string | null
        domain: string | null
        role_icon?: string | null
      }>
    }>
    get: (id: number) => Promise<{
      id: number
      title: string
      description: string
      content: string
      contentFlat: string
      file_type?: string
      role?: string | null
      domain?: string | null
    }>
    categories: () => Promise<
      Array<{ id: number; name: string; slug: string; icon: string }>
    >
    ensureIndex: (force?: boolean) => Promise<{
      fromCache: boolean
      pages: number
      count: number
      builtAt: string
      suggestions: Array<{ kind: string; label: string; count?: number }>
    }>
    suggestions: () => Promise<
      Array<{ kind: string; label: string; count?: number }>
    >
    searchLocal: (
      q: string,
      limit?: number
    ) => Promise<{
      items: Array<{
        id: number
        title: string
        description: string
        role: string | null
        domain: string | null
      }>
      fromCache: boolean
    }>
  }
  scenes: {
    list: (
      opts?: string | { storyId?: string; q?: string; forStory?: boolean }
    ) => Promise<unknown>
    create: (input: CreateSceneInput) => Promise<unknown>
    update: (id: string, data: UpdateSceneInput) => Promise<unknown>
    delete: (id: string) => Promise<{ ok: boolean }>
    aiFill: (payload: {
      idea?: string
      storyId?: string
      /** @deprecated Prefer segmentKeys */
      segmentKey?: string | null
      segmentKeys?: string[] | null
      locale?: string
      existingDraft?: Record<string, string | undefined | null>
      suggestFromStory?: boolean
      sceneNumber?: number
      /** Gallery / external still — vision fill allowed with image alone */
      referenceImagePath?: string | null
      promptTemplateId?: string | null
    }) => Promise<{
      profile: SceneProfileFields & { artStyle?: string }
      profileJson: string
      raw: string
    }>
    generatePlate: (payload: {
      sceneId: string
      variant?: string
      referenceImagePath?: string | null
      referenceImagePaths?: string[] | null
      useIdentityEdit?: boolean
      persist?: boolean
      artStyle?: string | null
      promptOverride?: string | null
    }) => Promise<{
      scene: unknown
      path: string
      draft?: boolean
      label?: string
      variant?: string
      layer?: string
      artStyle?: string
      usedEdit?: boolean
      enhance?: unknown
      gallery?: unknown
    }>
    /** Animate one gallery still into a location intro video using scene bible. */
    generateIntroVideo: (payload: {
      sceneId: string
      sourceImagePath: string
      durationSeconds?: number
      locale?: string
    }) => Promise<{
      scene: unknown
      path: string
      sourceImagePath: string
      gallery: Array<{
        id: string
        path: string
        kind: string
        label: string
        createdAt: string
        layer?: string
        introVideoPath?: string | null
      }>
      jobId?: string
      degraded?: boolean
      polished?: boolean
    }>
    commitPlate: (payload: {
      sceneId: string
      path: string
      variant?: string
      label?: string
      layer?: string
      atmosphereDescription?: string | null
    }) => Promise<{
      scene: unknown
      path: string
      gallery?: unknown
    }>
    swapAtmosphere: (payload: {
      sceneId: string
      atmosphereDescription: string
      baseImagePath?: string | null
      artStyle?: string | null
      pose?: string | null
      persist?: boolean
    }) => Promise<{
      scene: unknown
      path: string
      draft?: boolean
      label?: string
      variant?: string
      layer?: string
      atmosphereDescription?: string
      artStyle?: string
      enhance?: unknown
      basePath?: string
      gallery?: unknown
    }>
    copyGalleryFrom: (payload: {
      targetSceneId: string
      sourceSceneId: string
    }) => Promise<{ scene: unknown; gallery?: unknown }>
  }
  props: {
    list: (
      opts?: string | { storyId?: string; q?: string; forStory?: boolean }
    ) => Promise<unknown>
    create: (input: CreatePropInput) => Promise<unknown>
    update: (id: string, data: UpdatePropInput) => Promise<unknown>
    delete: (id: string) => Promise<{ ok: boolean }>
    aiFill: (payload: {
      idea?: string
      storyId?: string
      locale?: string
      existingDraft?: Record<string, string | undefined | null>
      /** Explicit suggest-from-story — only then inject story title/style */
      suggestFromStory?: boolean
      /** @deprecated Prefer segmentKeys */
      segmentKey?: string | null
      segmentKeys?: string[] | null
      /** Gallery / external still — vision fill allowed with image alone */
      referenceImagePath?: string | null
      promptTemplateId?: string | null
    }) => Promise<{
      profile: PropProfileFields & { artStyle?: string }
      profileJson: string
      raw: string
    }>
    generatePlate: (payload: {
      propId: string
      variant?: string
      referenceImagePath?: string | null
      /** Multi-select identity stills; first path is edit base */
      referenceImagePaths?: string[] | null
      /** When true, image_edit with ref; default pure generate. */
      useIdentityEdit?: boolean
      persist?: boolean
      artStyle?: string | null
      /** User-edited prompt from confirm modal */
      promptOverride?: string | null
    }) => Promise<{
      prop: unknown
      path: string
      draft?: boolean
      label?: string
      variant?: string
      artStyle?: string
      usedEdit?: boolean
      enhance?: unknown
      gallery?: unknown
    }>
    /** Animate one gallery still into a prop intro video using prop bible. */
    generateIntroVideo: (payload: {
      propId: string
      sourceImagePath: string
      durationSeconds?: number
      locale?: string
    }) => Promise<{
      prop: unknown
      path: string
      sourceImagePath: string
      gallery: Array<{
        id: string
        path: string
        kind: string
        label: string
        createdAt: string
        layer?: string
        introVideoPath?: string | null
      }>
      jobId?: string
      degraded?: boolean
      polished?: boolean
    }>
    commitPlate: (payload: {
      propId: string
      path: string
      variant?: string
      label?: string
    }) => Promise<{ prop: unknown; path: string; gallery?: unknown }>
  }
  actions: {
    list: (
      opts?: string | { storyId?: string; q?: string; forStory?: boolean }
    ) => Promise<unknown>
    get: (id: string) => Promise<unknown>
    create: (input: CreateActionInput) => Promise<unknown>
    update: (id: string, data: UpdateActionInput) => Promise<unknown>
    delete: (id: string) => Promise<{ ok: boolean }>
    linkStory: (storyId: string, actionId: string) => Promise<{ ok: boolean }>
    unlinkStory: (storyId: string, actionId: string) => Promise<{ ok: boolean }>
    aiFill: (payload: {
      idea?: string
      storyId?: string
      locale?: string
      existingDraft?: Record<string, string | undefined | null>
      suggestFromStory?: boolean
      /** @deprecated Prefer segmentKeys */
      segmentKey?: string | null
      segmentKeys?: string[] | null
      /** Gallery / external still — vision fill allowed with image alone */
      referenceImagePath?: string | null
      promptTemplateId?: string | null
    }) => Promise<{
      profile: Record<string, string | undefined>
      profileJson: string
      raw: string
    }>
    generatePlate: (payload: {
      actionId: string
      panelLayout?: string | null
      referenceImagePath?: string | null
      referenceImagePaths?: string[] | null
      useIdentityEdit?: boolean
      persist?: boolean
      artStyle?: string | null
      promptOverride?: string | null
    }) => Promise<{
      action: unknown
      path: string
      draft?: boolean
      label?: string
      panelLayout?: string
      artStyle?: string
      usedEdit?: boolean
      gallery?: unknown
    }>
    generateIntroVideo: (payload: {
      actionId: string
      sourceImagePath: string
      durationSeconds?: number
      locale?: string
    }) => Promise<{
      action: unknown
      path: string
      sourceImagePath: string
      gallery?: unknown
      polished?: boolean
    }>
    commitPlate: (payload: {
      actionId: string
      path: string
      panelLayout?: string
      label?: string
    }) => Promise<{ action: unknown; path: string; gallery?: unknown }>
  }
  costumes: {
    list: (opts?: {
      q?: string
      characterId?: string
      unlinkedOnly?: boolean
    }) => Promise<
      Array<{
        id: string
        name: string
        description: string
        hardRules?: string | null
        artStyle?: string | null
        refImagePath?: string | null
        characterLinks: Array<{
          characterId: string
          dressedImagePath?: string | null
          character: {
            id: string
            name: string
            costume?: string | null
            refImagePath?: string | null
          }
        }>
      }>
    >
    get: (id: string) => Promise<unknown>
    create: (input: {
      name: string
      description: string
      hardRules?: string | null
      artStyle?: string | null
      refImagePath?: string | null
      refGalleryJson?: string | null
      characterIds?: string[]
    }) => Promise<unknown>
    update: (
      id: string,
      data: {
        name?: string
        description?: string
        hardRules?: string | null
        artStyle?: string | null
        refImagePath?: string | null
        refGalleryJson?: string | null
        characterIds?: string[]
      }
    ) => Promise<unknown>
    delete: (id: string) => Promise<{ ok: boolean }>
    linkCharacter: (payload: {
      costumeId: string
      characterId: string
    }) => Promise<unknown>
    unlinkCharacter: (payload: {
      costumeId: string
      characterId: string
    }) => Promise<unknown>
    setActive: (payload: {
      costumeId: string
      characterId: string
    }) => Promise<unknown>
    listForCharacter: (characterId: string) => Promise<
      Array<{
        id: string
        name: string
        description: string
        artStyle?: string | null
        refImagePath?: string | null
        isActive?: boolean
        dressedImagePath?: string | null
        characterLinks?: unknown[]
      }>
    >
    aiFill: (payload: {
      idea?: string
      locale?: string
      storyId?: string
      suggestFromStory?: boolean
      /** @deprecated Prefer segmentKeys */
      segmentKey?: string | null
      segmentKeys?: string[] | null
      existingDraft?: {
        name?: string | null
        description?: string | null
        artStyle?: string | null
        hardRules?: string | null
      }
      /** Gallery / external still — vision fill allowed with image alone */
      referenceImagePath?: string | null
      promptTemplateId?: string | null
    }) => Promise<{
      name: string
      description: string
      artStyle?: string | null
      hardRules?: string
      raw?: string
    }>
    generateDressed: (payload: {
      costumeId: string
      characterId: string
      baseImagePath?: string | null
      pose?: string | null
      promptOverride?: string | null
    }) => Promise<{
      path: string
      costume: unknown
      characterId: string
      gallery?: Array<{
        id: string
        path: string
        kind: string
        label: string
        createdAt: string
        layer?: string
      }>
    }>
    /** Attach try-on still to costume multi-image gallery (show for all). */
    appendTryOnStill: (payload: {
      costumeId: string
      characterId?: string | null
      sourcePath: string
      label?: string | null
    }) => Promise<{
      path: string
      costume: unknown
      gallery: Array<{
        id: string
        path: string
        kind: string
        label: string
        createdAt: string
        layer?: string
      }>
    }>
    /** Animate one costume still into a look intro video. */
    generateIntroVideo: (payload: {
      costumeId: string
      sourceImagePath: string
      durationSeconds?: number
      locale?: string
    }) => Promise<{
      costume: unknown
      path: string
      sourceImagePath: string
      gallery: Array<{
        id: string
        path: string
        kind: string
        label: string
        createdAt: string
        layer?: string
        introVideoPath?: string | null
      }>
      jobId?: string
      degraded?: boolean
      polished?: boolean
    }>
  }
  comics: {
    get: (storyId: string) => Promise<{
      comic: {
        id: string
        storyId: string
        title?: string | null
        artStyle?: string | null
        hardRules?: string | null
        pageFormat?: string | null
      }
      pages: Array<{
        id: string
        comicId: string
        order: number
        panelLayout: string
        pageFormat?: string | null
        artStyle?: string | null
        panelScriptJson?: string | null
        imagePath?: string | null
        videoPath?: string | null
        videoGalleryJson?: string | null
        mediaStatus?: string
        mediaError?: string | null
        seedPrompt?: string | null
        hardRules?: string | null
      }>
    }>
    update: (
      storyId: string,
      data: {
        title?: string | null
        artStyle?: string | null
        hardRules?: string | null
        pageFormat?: string | null
      }
    ) => Promise<unknown>
    addPage: (
      storyId: string,
      input?: {
        panelLayout?: string | null
        pageFormat?: string | null
        artStyle?: string | null
        panelScript?: Array<{
          caption: string
          timelineEntryId?: string | null
        }>
      }
    ) => Promise<{ id: string }>
    updatePage: (
      pageId: string,
      data: {
        panelLayout?: string | null
        pageFormat?: string | null
        artStyle?: string | null
        panelScript?: Array<{
          caption: string
          timelineEntryId?: string | null
        }>
        hardRules?: string | null
      }
    ) => Promise<unknown>
    deletePage: (pageId: string) => Promise<{ ok: boolean }>
    deletePageVideo: (
      pageId: string,
      videoId: string
    ) => Promise<{
      ok: boolean
      removedPath: string
      videoPath: string | null
    }>
    setPageVideoPrimary: (
      pageId: string,
      videoId: string
    ) => Promise<{ ok: boolean; videoPath: string }>
    autoPaginate: (
      storyId: string,
      layoutId?: string | null
    ) => Promise<{ created: number; layout: string; pages: unknown[] }>
    importToTimeline: (pageId: string) => Promise<{
      imported: number
      entryIds: string[]
      path: string
    }>
  }
  keyArt: {
    get: (storyId: string) => Promise<{
      book: {
        id: string
        storyId: string
        title?: string | null
        artStyle?: string | null
        hardRules?: string | null
        pageFormat?: string | null
      }
      shots: Array<{
        id: string
        keyArtId: string
        order: number
        shotType: string
        makeMethod?: string | null
        pageFormat?: string | null
        artStyle?: string | null
        brief?: string | null
        characterIdsJson?: string | null
        sceneId?: string | null
        timelineEntryId?: string | null
        comicPageId?: string | null
        cameraTemplateId?: string | null
        imagePath?: string | null
        imageGalleryJson?: string | null
        mediaStatus?: string
        hardRules?: string | null
      }>
    }>
    update: (
      storyId: string,
      data: {
        title?: string | null
        artStyle?: string | null
        hardRules?: string | null
        pageFormat?: string | null
      }
    ) => Promise<unknown>
    addShot: (
      storyId: string,
      input?: {
        shotType?: string | null
        pageFormat?: string | null
        artStyle?: string | null
        brief?: string | null
        characterIds?: string[] | null
        sceneId?: string | null
        timelineEntryId?: string | null
        comicPageId?: string | null
      }
    ) => Promise<{ id: string }>
    updateShot: (
      shotId: string,
      data: Record<string, unknown>
    ) => Promise<unknown>
    deleteShot: (shotId: string) => Promise<{ ok: boolean }>
    deleteShotImage: (
      shotId: string,
      imageId: string
    ) => Promise<{
      ok: boolean
      removedPath: string
      imagePath: string | null
    }>
    setShotImagePrimary: (
      shotId: string,
      imageId: string
    ) => Promise<{ ok: boolean; imagePath: string }>
    setAsStoryCover: (
      shotId: string
    ) => Promise<{ ok: boolean; storyId: string; coverPath: string }>
  }
  /** Media gen prep: materials checkboxes → multi-vision polish → one image */
  mediaGen: {
    extract: (payload: {
      kind: string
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
      sheetVariant?: string | null
      plateVariant?: string | null
      galleryIdentityPaths?: string[] | null
      preferIdentityEdit?: boolean
      continuityMode?: string | null
      motionPriority?: string | null
      advancedIdentity?: boolean
      identityCollage?: boolean
      lookPackId?: string | null
      shotId?: string
      propIds?: string[]
      costumeDescription?: string
      atmosphereDescription?: string
      durationSeconds?: number
      locale?: string
      skipStillIfExists?: boolean
      sourceImagePath?: string | null
      comicVideoScheme?: 'page' | 'drama'
      keyArtMakeMethod?: 'fresh' | 'edit' | 'identity' | 'continue'
      shotType?: string | null
      pageFormat?: 'tall' | 'square' | 'wide'
      introTemplateId?: string | null
    }) => Promise<{
      kind: string
      entityIds: Record<string, string | undefined>
      sections: Array<{
        id: string
        kind: string
        title: string
        entityType?: string
        imagePath?: string | null
        text: string
        include: boolean
        canBeEditBase?: boolean
        editBasePriority?: number
        group?: string
      }>
      editBaseSectionId: string | null
      fallbackPrompt: string
      taskHint: string
      genOptions: {
        panelLayout?: string
        sheetVariant?: string
        plateVariant?: string
        artStyle?: string
        useIdentityEdit: boolean
        forcePureLayout?: boolean
        galleryLabel?: string
        layer?: string
        durationSeconds?: number
      }
      hardRules?: string | null
    }>
    polish: (payload: {
      kind?: string
      includedSections: Array<Record<string, unknown>>
      fallbackPrompt: string
      taskHint?: string
      hardRules?: string | null
      locale?: string
      mode?: 'image' | 'video'
      userTextOverride?: string | null
      promptTemplateId?: string | null
    }) => Promise<{
      polishedPrompt: string
      polished: boolean
      imageCount: number
    }>
    generateImage: (payload: {
      kind?: string
      actionId?: string
      characterId?: string
      sceneId?: string
      propId?: string
      storyId?: string
      entryId?: string
      pageId?: string
      costumeId?: string
      polishedPrompt: string
      editBasePath?: string | null
      useIdentityEdit?: boolean
      panelLayout?: string | null
      artStyle?: string | null
      sheetVariant?: string | null
      plateVariant?: string | null
      forcePureLayout?: boolean
      galleryIdentityPaths?: string[] | null
      galleryLabel?: string | null
      hardRules?: string | null
      persist?: boolean
      pageFormat?: 'tall' | 'square' | 'wide'
      shotType?: string | null
      keyArtMakeMethod?: 'fresh' | 'edit' | 'identity' | 'continue'
      identityCollage?: boolean
      lookPackId?: string | null
    }) => Promise<{
      path: string
      draft?: boolean
      usedEdit?: boolean
      promptUsed?: string
      panelLayout?: string
      artStyle?: string
      sheetVariant?: string
      plateVariant?: string
      forcePureLayout?: boolean
      galleryLabel?: string
      layer?: string
      size?: string
      aspectRatio?: string
    }>
  }
  spatial: {
    compileBeat: (payload: {
      storyId: string
      entryId: string
      destDir?: string
      blocking?: unknown
      usePlayblastAsFirstFrame?: boolean
    }) => Promise<unknown>
    importPackage: (payload: {
      storyId: string
      entryId: string
      packageDir: string
    }) => Promise<unknown>
    attachRef: (payload: {
      storyId: string
      entryId: string
      playblastPath?: string
      playblastPngBase64?: string
      blocking?: unknown
      usePlayblastAsFirstFrame?: boolean
    }) => Promise<unknown>
    blenderStatus: () => Promise<{
      available: boolean
      path: string | null
      version: string | null
      addonHint?: string
    }>
    generateMesh: (payload: {
      storyId: string
      entryId: string
      entityType: string
      entityId: string
      imagePath?: string
    }) => Promise<unknown>
  }
  /** Shared video prep: materials → LLM prompt → still review → confirm video */
  videoPrep: {
    create: (payload: {
      kind:
        | 'character-intro'
        | 'scene-intro'
        | 'prop-intro'
        | 'costume-intro'
        | 'action-intro'
        | 'comic-intro'
        | 'timeline-clip'
        | 'character-photoshoot-clip'
      sourceImagePath?: string | null
      characterId?: string
      sceneId?: string
      propId?: string
      costumeId?: string
      actionId?: string
      storyId?: string
      entryId?: string
      pageId?: string
      shotId?: string
      durationSeconds?: number
      locale?: string
      skipStillIfExists?: boolean
      stillOnly?: boolean
      promptTemplateId?: string | null
    }) => Promise<{
      kind: string
      entityIds: Record<string, string | undefined>
      professionalPrompt: string
      userExtraPrompt: string
      stillPath: string
      sourceImagePath?: string | null
      durationSeconds: number
      aspectRatio: string
      materialsSummary?: string
      stillPromptUsed?: string
      polished?: boolean
      skippedStill?: boolean
    }>
    openFromStill: (payload: {
      storyId: string
      entryId: string
      locale?: string
      forcePolish?: boolean
    }) => Promise<{
      kind: string
      entityIds: Record<string, string | undefined>
      professionalPrompt: string
      userExtraPrompt: string
      stillPath: string
      sourceImagePath?: string | null
      durationSeconds: number
      aspectRatio: string
      materialsSummary?: string
      polished?: boolean
      skippedStill?: boolean
    }>
    regenStill: (payload: {
      professionalPrompt: string
      improvementNotes: string
      sourceImagePath?: string | null
      characterId?: string
      sceneId?: string
      propId?: string
      costumeId?: string
      storyId?: string
      entryId?: string
      durationSeconds?: number
      aspectRatio?: string
      locale?: string
    }) => Promise<{
      professionalPrompt: string
      stillPath: string
      stillPromptUsed?: string
      polished?: boolean
    }>
    confirm: (payload: {
      kind:
        | 'character-intro'
        | 'scene-intro'
        | 'prop-intro'
        | 'costume-intro'
        | 'action-intro'
        | 'comic-intro'
        | 'timeline-clip'
        | 'character-photoshoot-clip'
      professionalPrompt: string
      userExtraPrompt?: string | null
      stillPath: string
      sourceImagePath?: string | null
      characterId?: string
      sceneId?: string
      propId?: string
      costumeId?: string
      actionId?: string
      storyId?: string
      entryId?: string
      pageId?: string
      shotId?: string
      durationSeconds?: number
      aspectRatio?: string
      locale?: string
      comicVideoScheme?: 'page' | 'drama'
    }) => Promise<{
      path: string
      gallery?: unknown
      photoBook?: unknown
      entity?: unknown
      polished?: boolean
      promptUsed?: string
      degraded?: boolean
    }>
  }
  timeline: {
    list: (storyId: string) => Promise<unknown>
    create: (input: CreateTimelineEntryInput) => Promise<unknown>
    update: (id: string, data: UpdateTimelineEntryInput) => Promise<unknown>
    delete: (id: string) => Promise<{ ok: boolean }>
    reorder: (storyId: string, orderedIds: string[]) => Promise<unknown>
    setMedia: (
      id: string,
      data: {
        mediaPath?: string | null
        mediaStatus: MediaStatus
        mediaError?: string | null
      }
    ) => Promise<unknown>
    getAdvancedPrep: (storyId: string) => Promise<unknown>
    setCastPrep: (
      storyId: string,
      prep: {
        version?: number
        characters: Record<
          string,
          { refImagePath: string | null; costumeId: string | null }
        >
      }
    ) => Promise<unknown>
    clearEntryStill: (
      storyId: string,
      entryId: string
    ) => Promise<{ ok: boolean; stillPath: string }>
    listTakes: (
      storyId: string,
      entryId: string
    ) => Promise<{
      entryId: string
      activePath: string | null
      takes: import('../domain/clipTakes').ClipTake[]
    }>
    selectTake: (
      storyId: string,
      entryId: string,
      takeId: string
    ) => Promise<{
      ok: boolean
      entryId: string
      activePath: string | null
      takes: import('../domain/clipTakes').ClipTake[]
    }>
    deleteTake: (
      storyId: string,
      entryId: string,
      takeId: string
    ) => Promise<{
      ok: boolean
      entryId: string
      removedPath: string | null
      activePath: string | null
      takes: import('../domain/clipTakes').ClipTake[]
    }>
  }
  generation: {
    run: (
      storyId: string,
      opts?: {
        onlyFailedVideos?: boolean
        interactiveVideo?: boolean
        locale?: string
        promptTemplateId?: string | null
      }
    ) => Promise<unknown>
    runClip: (
      storyId: string,
      entryId: string,
      opts?: { revisionPrompt?: string | null }
    ) => Promise<{
      entryId: string
      mediaPath: string
      jobId?: string
      degraded?: boolean
    }>
    cancel: () => Promise<{ ok: boolean }>
    onProgress: (
      callback: (payload: {
        storyId: string
        step: string
        index: number
        total: number
        result?: { step: string; success: boolean; output?: string; error?: string }
        entryId?: string
        mediaStatus?: string
        jobId?: string
        waitingPrevious?: boolean
      }) => void
    ) => () => void
  }
  ai: {
    status: () => Promise<unknown>
    probeVideo: () => Promise<{ id: string; available: boolean; message: string }>
    probeChat: () => Promise<{
      available: boolean
      message: string
      models?: Array<{ id: string; ownedBy?: string }>
      latencyMs?: number
      healthOk?: boolean
    }>
    listModels: () => Promise<Array<{ id: string; ownedBy?: string }>>
    listSdModels: () => Promise<string[]>
    testChat: (prompt?: string) => Promise<{
      ok: boolean
      latencyMs: number
      model: string
      replyPreview: string
      message: string
    }>
    applyLlmPreset: (preset: string) => Promise<AppSettings>
    /** @deprecated use applyLlmPreset('grok-gateway') */
    applyGrokDefaults: () => Promise<AppSettings>
  }
  /** Built-in Grok Build Subscription Bridge & Google Ultra / Antigravity connector */
  gateway: {
    status: () => Promise<{
      state:
        | 'ready'
        | 'grok_auth_missing'
        | 'gateway_starting'
        | 'gateway_missing'
        | 'grok_build_missing'
        | 'unhealthy'
        | 'error'
      message: string
      gctoacPath: string | null
      grokPath: string | null
      grokAuthenticated?: boolean
      hermesProxyOk?: boolean
      agyPath?: string | null
      agyAppInstalled?: boolean
      agySkillInstalled?: boolean
      agySkillPath?: string
      healthOk: boolean
      port: number
      baseUrl: string
      adminUrl: string
      version?: string
      details?: string
    }>
    ensure: (payload?: {
      mode?:
        | 'ensure'
        | 'grok-login-oauth'
        | 'grok-login-device'
        | 'grok-logout'
        | 'connect-hermes-proxy'
        | 'install-agy-skill'
        | 'apply-google-ultra'
      apiKey?: string
      restart?: boolean
    }) => Promise<{
      state: string
      message: string
      healthOk: boolean
      gctoacPath: string | null
      grokPath: string | null
      grokAuthenticated?: boolean
      hermesProxyOk?: boolean
      agyPath?: string | null
      agyAppInstalled?: boolean
      agySkillInstalled?: boolean
      agySkillPath?: string
      port: number
      baseUrl: string
      adminUrl: string
      /** API key is configured in settings (never returned to UI) */
      keyReady?: boolean
      keyCreated?: boolean
      ok?: boolean
      deviceAuth?: {
        status: 'pending' | 'authenticated' | 'failed'
        verificationUrl: string | null
        userCode: string | null
        message: string
      }
      skillPath?: string
    }>
    installHints: () => Promise<{
      grokBuildUrl: string
      gatewayDocsUrl: string
      installCommand?: string
      googleAiStudioKeyUrl?: string
      googleUltraCreditsUrl?: string
      antigravityDocsUrl?: string
      hermesProxyUrl?: string
    }>
    /** Open account/portal UI in an in-app window or external browser. */
    openAdmin: (url?: string) => Promise<{
      ok: boolean
      url: string
      reused?: boolean
      state?: string
      healthOk?: boolean
    }>
  }
  diagnostics: {
    full: () => Promise<{
      chat: { available: boolean; message: string }
      chatProbe?: {
        available: boolean
        message: string
        models?: Array<{ id: string }>
        latencyMs?: number
        healthOk?: boolean
      }
      video: { available: boolean; message: string }
      ffmpeg: { available: boolean; message: string }
      videoMode: string
      tips: string[]
      app?: {
        version: string
        name: string
        isPackaged: boolean
        userData: string
        mediaRoot: string
      }
    }>
  }
  /** Embedded HTTP server for browser remote control (desktop only). */
  webServer: {
    status: () => Promise<{
      running: boolean
      port: number
      host: string
      url: string
      authToken: string
      authRequired: boolean
      authDisabled: boolean
      staticReady: boolean
      error: string | null
      channels: number
    }>
    start: () => Promise<{
      running: boolean
      port: number
      host: string
      url: string
      authToken: string
      authRequired: boolean
      authDisabled: boolean
      staticReady: boolean
      error: string | null
      channels: number
    }>
    stop: () => Promise<{
      running: boolean
      port: number
      host: string
      url: string
      authToken: string
      authRequired: boolean
      authDisabled: boolean
      staticReady: boolean
      error: string | null
      channels: number
    }>
    generateToken: () => Promise<{ token: string; settings: AppSettings }>
  }
  app: {
    getInfo: () => Promise<{
      version: string
      name: string
      electron: string
      userData: string
      mediaRoot: string
      isPackaged: boolean
      platform: string
    }>
    /** Native File menu / Settings: full DB+media+settings zip */
    exportFullBackup: () => Promise<{ ok: true } | null>
    /** Restore full zip (overwrites + relaunches) */
    importFullBackup: () => Promise<{ ok: true } | null>
    rebuildMenu: () => Promise<{ ok: true }>
    /** Subscribe to native menu → renderer actions */
    onMenuAction: (callback: (action: MenuAction) => void) => () => void
  }
  updates: {
    status: () => Promise<UpdateStateDto>
    check: (opts?: { silent?: boolean }) => Promise<UpdateStateDto>
    download: () => Promise<UpdateStateDto>
    install: () => Promise<{
      ok: boolean
      message?: string
      messageKey?: string
    }>
    /** Probe npm registry (CLI package) — works in desktop/dev too */
    checkNpm: () => Promise<NpmUpdateCheckDto>
    /** Open GitHub Releases page (optional version tag) */
    openReleasePage: (
      version?: string
    ) => Promise<{ ok: boolean; url: string; message?: string }>
    onState: (callback: (state: UpdateStateDto) => void) => () => void
  }
  activity: {
    recent: (limit?: number) => Promise<
      Array<{
        ts: string
        kind: string
        message: string
        level?: string
        storyId?: string
        meta?: Record<string, unknown>
      }>
    >
    query: (opts?: {
      limit?: number
      kind?: string
      level?: string
      q?: string
      since?: string
      until?: string
    }) => Promise<{
      entries: Array<{
        ts: string
        kind: string
        message: string
        level?: string
        storyId?: string
        meta?: Record<string, unknown>
      }>
      totalReturned: number
      path: string
      kinds: string[]
    }>
    clear: () => Promise<{ ok: true; path: string }>
    getPath: () => Promise<{ path: string }>
    openLogFolder: () => Promise<{ ok: true; path: string }>
  }
  support: {
    exportReport: () => Promise<{ filePath: string } | null>
  }
  settings: {
    get: () => Promise<AppSettings>
    set: (partial: Partial<AppSettings>) => Promise<AppSettings>
  }
  desktopNotify: {
    show: (payload: {
      title: string
      body: string
      silent?: boolean
      tag?: string
      unfocusedOnly?: boolean
    }) => Promise<{ ok: boolean; reason?: string }>
  }
  shell: {
    openExternal: (url: string) => Promise<{ ok: boolean }>
    openPath: (filePath: string) => Promise<{ ok: boolean }>
    showItemInFolder: (filePath: string) => Promise<{ ok: boolean }>
  }
  media: {
    pickRefImage: () => Promise<{ filePath: string; originalName?: string } | null>
    pickBgm: () => Promise<{ filePath: string } | null>
    exportStoryboard: (storyId: string) => Promise<{ outputPath: string }>
    exportConcat: (storyId: string) => Promise<{ outputPath: string }>
    exportFinal: (
      storyId: string,
      options?: Partial<{
        exportProfile: 'balanced' | 'fast'
        burnSubtitles: boolean
        subtitleStyle: 'classic' | 'viral-9-16' | 'comic' | 'minimal'
        aspectOverride: 'keep' | '9:16' | '16:9'
        colorLut: import('../domain/colorGrading').ColorLutId
        filmGrain: import('../domain/colorGrading').FilmGrainLevel
        bakeShotSfx: boolean
        includeSilentAudio: boolean
        bgmVolume: number
        dialogueVolume: number
        openExportFolder: boolean
        clipSource: 'timeline' | 'comics'
      }>
    ) => Promise<{ outputPath: string }>
    /** All export versions for a story (newest first). */
    listExports: (storyId: string) => Promise<{
      items: Array<{
        id: string
        storyId: string
        kind: 'final' | 'board'
        fileName: string
        path: string
        workPath?: string | null
        createdAt: string
        sizeBytes?: number | null
      }>
      latestPath: string | null
    }>
    /** Delete one export version by id (or path / fileName). */
    deleteExport: (
      storyId: string,
      exportId: string
    ) => Promise<{
      ok: boolean
      items: Array<{
        id: string
        storyId: string
        kind: 'final' | 'board'
        fileName: string
        path: string
        workPath?: string | null
        createdAt: string
        sizeBytes?: number | null
      }>
      latestPath: string | null
    }>
    importClip: (
      storyId: string,
      entryId: string
    ) => Promise<{ filePath: string } | null>
    openClip: (filePath: string) => Promise<{ ok: boolean }>
    toPreviewUrl: (filePath: string) => Promise<{ url: string; filePath: string }>
    /**
     * Save / download media.
     * Electron: native Save dialog → { filePath }.
     * Web: { downloadUrl, fileName } for browser attachment download.
     */
    saveAs: (
      filePath: string,
      destPath?: string,
      suggestedName?: string
    ) => Promise<{
      filePath?: string
      downloadUrl?: string
      fileName?: string
      kind?: 'image' | 'video' | 'file'
    } | null>
    /** Delete a draft sheet under media/tmp */
    discardSheetDraft: (filePath: string) => Promise<{ ok: boolean }>
    checkFfmpeg: () => Promise<{
      available: boolean
      message: string
      /** Resolved binary when available (diagnostics only) */
      path?: string
    }>
    exportPreflight: (storyId: string) => Promise<{
      ffmpeg: boolean
      ffmpegMessage: string
      readyClips: number
      totalClips: number
      willUseFallback: boolean
      warnings: string[]
      canExport: boolean
    }>
    previewTts: (payload: {
      text: string
      provider?: string
      voiceId?: string
      model?: string
      speed?: number
      emotion?: string
    }) => Promise<{ filePath: string; provider: string }>
  }
  project: {
    exportBackup: (storyId: string) => Promise<{ filePath: string } | null>
    importBackup: () => Promise<{ storyId: string; title: string } | null>
  }
}
