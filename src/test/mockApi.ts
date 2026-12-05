/**
 * Shared ElectronApi mock for hooks / pages / components.
 */
import { vi } from 'vitest'
import type { ElectronApi } from '../types/electron-api'

export function createMockApi(
  overrides: Partial<Record<keyof ElectronApi, unknown>> = {}
): ElectronApi {
  const api = {
    stories: {
      list: vi.fn().mockResolvedValue([]),
      get: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 's1' }),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({ ok: true }),
      seedDemo: vi.fn().mockResolvedValue({ storyId: 's1', title: 'Demo' }),
      generateCover: vi.fn().mockResolvedValue({ path: '/tmp/c.png' }),
      commitCover: vi.fn().mockResolvedValue({ path: '/tmp/c.png' }),
      aiFillMeta: vi.fn().mockResolvedValue({ styleNote: 'cinematic' }),
      aiFillScript: vi.fn().mockResolvedValue({
        beats: [{ order: 0, dialogue: 'Hi' }],
        drafts: [],
        raw: ''
      }),
      linkCharacter: vi.fn().mockResolvedValue({}),
      unlinkCharacter: vi.fn().mockResolvedValue({}),
      linkScene: vi.fn().mockResolvedValue({}),
      unlinkScene: vi.fn().mockResolvedValue({}),
      linkProp: vi.fn().mockResolvedValue({}),
      unlinkProp: vi.fn().mockResolvedValue({}),
      linkAction: vi.fn().mockResolvedValue({}),
      unlinkAction: vi.fn().mockResolvedValue({}),
      listCast: vi.fn().mockResolvedValue([]),
      setCharacterCostume: vi.fn().mockResolvedValue({}),
      directorCopilot: vi.fn().mockResolvedValue({
        mode: 'breakdown',
        plan: {
          title: 'Demo Episode',
          styleNote: 'Cinematic',
          characters: [],
          scenes: [],
          props: [],
          beats: []
        },
        degraded: false
      })
    },
    chapters: {
      list: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: 'ch1', title: '', body: '', order: 0 }),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({ ok: true }),
      reorder: vi.fn().mockResolvedValue([]),
      aiFill: vi.fn().mockResolvedValue({
        chapters: [],
        replaced: true,
        drafts: [],
        raw: ''
      }),
      aiPolish: vi.fn().mockResolvedValue({ chapter: {}, raw: '' }),
      generateCast: vi.fn().mockResolvedValue({
        preview: true,
        plan: { characters: [], scenes: [], props: [], actions: [] },
        summary: { create: 0, link: 0, skip: 0 },
        drafts: { characters: [], scenes: [], props: [], actions: [] },
        raw: ''
      })
    },
    characters: {
      list: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: 'c1' }),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({ ok: true }),
      aiFill: vi.fn().mockResolvedValue({}),
      generateSheet: vi.fn().mockResolvedValue({ path: '/tmp/s.png' }),
      commitSheet: vi.fn().mockResolvedValue({
        path: '/tmp/s.png',
        character: { id: 'c1', costume: null },
        gallery: []
      }),
      generateSoul: vi.fn().mockResolvedValue({}),
      importSoulMd: vi.fn().mockResolvedValue({}),
      importSoulMdUrl: vi.fn().mockResolvedValue({}),
      readSoulContent: vi.fn().mockResolvedValue(''),
      writeSoulContent: vi.fn().mockResolvedValue({}),
      suggestWardrobe: vi.fn().mockResolvedValue([]),
      swapCostume: vi.fn().mockResolvedValue({}),
      generateIntroVideo: vi.fn().mockResolvedValue({}),
      renderPhotoBook: vi.fn().mockResolvedValue({
        path: '/tmp/photobook.mp4',
        videoMode: 'ai-clips',
        photoBook: { albums: [] }
      })
    },
    scenes: {
      list: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: 'sc1' }),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({ ok: true }),
      aiFill: vi.fn().mockResolvedValue({}),
      generatePlate: vi.fn().mockResolvedValue({ path: '/tmp/p.png' }),
      commitPlate: vi.fn().mockResolvedValue({
        path: '/tmp/p.png',
        gallery: []
      }),
      generateIntroVideo: vi.fn().mockResolvedValue({}),
      swapAtmosphere: vi.fn().mockResolvedValue({}),
      copyGalleryFrom: vi.fn().mockResolvedValue({})
    },
    props: {
      list: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: 'p1' }),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({ ok: true }),
      aiFill: vi.fn().mockResolvedValue({}),
      generatePlate: vi.fn().mockResolvedValue({ path: '/tmp/p.png' }),
      commitPlate: vi.fn().mockResolvedValue({
        path: '/tmp/p.png',
        gallery: []
      }),
      generateIntroVideo: vi.fn().mockResolvedValue({})
    },
    actions: {
      list: vi.fn().mockResolvedValue([]),
      get: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'a1' }),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({ ok: true }),
      linkStory: vi.fn().mockResolvedValue({ ok: true }),
      unlinkStory: vi.fn().mockResolvedValue({ ok: true }),
      aiFill: vi.fn().mockResolvedValue({ profile: {}, profileJson: '{}', raw: '' }),
      generatePlate: vi.fn().mockResolvedValue({ path: '/tmp/a.png' }),
      commitPlate: vi.fn().mockResolvedValue({
        path: '/tmp/a.png',
        gallery: []
      }),
      generateIntroVideo: vi.fn().mockResolvedValue({})
    },
    comics: {
      get: vi.fn().mockResolvedValue({
        comic: { id: 'comic-1', storyId: 's1', artStyle: null, hardRules: null },
        pages: []
      }),
      update: vi.fn().mockResolvedValue({}),
      addPage: vi.fn().mockResolvedValue({
        id: 'page-1',
        panelLayout: 'grid-2x2',
        order: 0,
        mediaStatus: 'EMPTY'
      }),
      updatePage: vi.fn().mockResolvedValue({}),
      deletePage: vi.fn().mockResolvedValue({ ok: true }),
      deletePageVideo: vi.fn().mockResolvedValue({
        ok: true,
        removedPath: '/tmp/v.mp4',
        videoPath: null
      }),
      setPageVideoPrimary: vi.fn().mockResolvedValue({
        ok: true,
        videoPath: '/tmp/v.mp4'
      }),
      autoPaginate: vi.fn().mockResolvedValue({
        created: 1,
        layout: 'grid-2x2',
        pages: []
      }),
      importToTimeline: vi.fn().mockResolvedValue({
        imported: 1,
        entryIds: ['e1'],
        path: '/tmp/page.png'
      })
    },
    keyArt: {
      get: vi.fn().mockResolvedValue({
        book: { id: 'ka-1', storyId: 's1', artStyle: null, hardRules: null },
        shots: []
      }),
      update: vi.fn().mockResolvedValue({}),
      addShot: vi.fn().mockResolvedValue({ id: 'shot-1', shotType: 'cover' }),
      updateShot: vi.fn().mockResolvedValue({}),
      deleteShot: vi.fn().mockResolvedValue({ ok: true }),
      deleteShotImage: vi.fn().mockResolvedValue({
        ok: true,
        removedPath: '/tmp/a.png',
        imagePath: null
      }),
      setShotImagePrimary: vi.fn().mockResolvedValue({
        ok: true,
        imagePath: '/tmp/a.png'
      }),
      setAsStoryCover: vi.fn().mockResolvedValue({
        ok: true,
        storyId: 's1',
        coverPath: '/tmp/a.png'
      })
    },
    costumes: {
      list: vi.fn().mockResolvedValue([]),
      get: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'co1' }),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({ ok: true }),
      listForCharacter: vi.fn().mockResolvedValue([]),
      linkCharacter: vi.fn().mockResolvedValue({}),
      unlinkCharacter: vi.fn().mockResolvedValue({}),
      setActive: vi.fn().mockResolvedValue({}),
      aiFill: vi.fn().mockResolvedValue({}),
      generateDressed: vi.fn().mockResolvedValue({}),
      appendTryOnStill: vi.fn().mockResolvedValue({
        path: '/cos/tryon.png',
        costume: {},
        gallery: []
      }),
      generateIntroVideo: vi.fn().mockResolvedValue({})
    },
    timeline: {
      list: vi.fn().mockResolvedValue([]),
      create: vi.fn().mockResolvedValue({ id: 't1' }),
      update: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue({ ok: true }),
      reorder: vi.fn().mockResolvedValue({ ok: true }),
      setMedia: vi.fn().mockResolvedValue({}),
      clearEntryStill: vi.fn().mockResolvedValue({}),
      getAdvancedPrep: vi.fn().mockResolvedValue({}),
      setCastPrep: vi.fn().mockResolvedValue({}),
      listTakes: vi.fn().mockResolvedValue({
        entryId: 't1',
        activePath: null,
        takes: []
      }),
      selectTake: vi.fn().mockResolvedValue({
        ok: true,
        entryId: 't1',
        activePath: '/tmp/t1.mp4',
        takes: []
      }),
      deleteTake: vi.fn().mockResolvedValue({
        ok: true,
        entryId: 't1',
        removedPath: '/tmp/t1.mp4',
        activePath: null,
        takes: []
      })
    },
    desktopNotify: {
      show: vi.fn().mockResolvedValue({ ok: false, reason: 'unsupported' })
    },
    settings: {
      get: vi.fn().mockResolvedValue({
        uiLanguage: 'en',
        legalAcceptedVersion: '1.0.0',
        legalAcceptedAt: '2026-01-01T00:00:00.000Z',
        firstRunSeen: true,
        webServerPort: 8787,
        baseUrl: 'http://127.0.0.1:3847/v1',
        model: 'grok-4.5',
        apiKey: '',
        llmProvider: 'openai-compatible',
        videoMode: 'stub',
        imageProvider: 'same-as-llm',
        videoProvider: 'stub',
        colorScheme: 'system'
      }),
      set: vi.fn().mockImplementation(async (p: unknown) => p)
    },
    ai: {
      status: vi.fn().mockResolvedValue({ available: true, message: 'ok' }),
      listModels: vi.fn().mockResolvedValue([]),
      listSdModels: vi.fn().mockResolvedValue([]),
      testChat: vi.fn().mockResolvedValue({ ok: true }),
      probeChat: vi.fn().mockResolvedValue({ available: true }),
      probeVideo: vi.fn().mockResolvedValue({ available: false }),
      applyGrokDefaults: vi.fn().mockResolvedValue({}),
      applyLlmPreset: vi.fn().mockResolvedValue({})
    },
    app: {
      getInfo: vi
        .fn()
        .mockResolvedValue({ version: '1.0.0', name: 'IDM', channels: 137 }),
      exportFullBackup: vi.fn().mockResolvedValue({ ok: true }),
      importFullBackup: vi.fn().mockResolvedValue({ ok: true }),
      rebuildMenu: vi.fn().mockResolvedValue({ ok: true }),
      onMenuAction: vi.fn(() => () => undefined)
    },
    media: {
      checkFfmpeg: vi.fn().mockResolvedValue({ available: true }),
      toPreviewUrl: vi.fn().mockResolvedValue({ url: 'x', filePath: 'y' }),
      pickRefImage: vi.fn().mockResolvedValue(null),
      pickBgm: vi.fn().mockResolvedValue(null),
      saveAs: vi.fn().mockResolvedValue(null),
      listExports: vi.fn().mockResolvedValue([]),
      exportFinal: vi.fn().mockResolvedValue({}),
      exportPreflight: vi.fn().mockResolvedValue({ ok: true }),
      exportConcat: vi.fn().mockResolvedValue({}),
      exportStoryboard: vi.fn().mockResolvedValue({}),
      importClip: vi.fn().mockResolvedValue({}),
      openClip: vi.fn().mockResolvedValue({}),
      deleteExport: vi.fn().mockResolvedValue({}),
      discardSheetDraft: vi.fn().mockResolvedValue({}),
      previewTts: vi
        .fn()
        .mockResolvedValue({ filePath: '/tmp/tts.wav', provider: 'system-local' })
    },
    activity: {
      recent: vi.fn().mockResolvedValue([]),
      query: vi.fn().mockResolvedValue({
        entries: [],
        path: '/tmp/activity.jsonl'
      }),
      clear: vi.fn().mockResolvedValue({ ok: true }),
      getPath: vi.fn().mockResolvedValue({ path: '/tmp/a.log' }),
      openLogFolder: vi.fn().mockResolvedValue({ ok: true })
    },
    diagnostics: {
      full: vi.fn().mockResolvedValue({})
    },
    webServer: {
      status: vi.fn().mockResolvedValue({ running: false }),
      start: vi.fn().mockResolvedValue({}),
      stop: vi.fn().mockResolvedValue({}),
      generateToken: vi.fn().mockResolvedValue('token')
    },
    generation: {
      run: vi.fn().mockResolvedValue({ success: true, steps: [] }),
      runClip: vi.fn().mockResolvedValue({}),
      cancel: vi.fn().mockResolvedValue({ ok: true }),
      progress: vi.fn().mockResolvedValue(null),
      onProgress: vi.fn(() => () => undefined)
    },
    updates: {
      status: vi.fn().mockResolvedValue({
        status: 'idle',
        channel: 'desktop-dev',
        currentVersion: '0.0.0',
        canCheck: false,
        canDownload: false,
        canAutoInstall: false,
        source: 'none'
      }),
      check: vi.fn().mockResolvedValue({
        status: 'dev-skipped',
        channel: 'desktop-dev',
        currentVersion: '0.0.0'
      }),
      download: vi.fn().mockResolvedValue({ status: 'dev-skipped' }),
      install: vi.fn().mockResolvedValue({ ok: false }),
      checkNpm: vi.fn().mockResolvedValue({
        packageName: 'instant-drama-magician',
        currentVersion: '0.0.0',
        latestVersion: null,
        updateAvailable: false,
        checkedAt: new Date().toISOString(),
        installCommand: 'npm install -g instant-drama-magician@latest'
      }),
      openReleasePage: vi.fn().mockResolvedValue({
        ok: true,
        url: 'https://github.com/yanshekki/instant-drama-magician/releases'
      }),
      onState: vi.fn(() => () => undefined)
    },
    shell: {
      openExternal: vi.fn().mockResolvedValue({ ok: true }),
      openPath: vi.fn().mockResolvedValue({ ok: true }),
      showItemInFolder: vi.fn().mockResolvedValue({ ok: true })
    },
    project: {
      exportBackup: vi.fn().mockResolvedValue({}),
      importBackup: vi.fn().mockResolvedValue({})
    },
    support: {
      exportReport: vi.fn().mockResolvedValue({})
    },
    gateway: {
      status: vi.fn().mockResolvedValue({}),
      ensure: vi.fn().mockResolvedValue({}),
      installHints: vi.fn().mockResolvedValue({}),
      openAdmin: vi.fn().mockResolvedValue({})
    },
    souls: {
      list: vi.fn().mockResolvedValue({
        data: [],
        total_pages: 1,
        current_page: 1
      }),
      get: vi.fn().mockResolvedValue(null),
      searchLocal: vi.fn().mockResolvedValue({ items: [] }),
      categories: vi.fn().mockResolvedValue([]),
      suggestions: vi.fn().mockResolvedValue([]),
      ensureIndex: vi.fn().mockResolvedValue({
        count: 0,
        pages: 0,
        fromCache: true,
        suggestions: []
      })
    },
    spatial: {
      compileBeat: vi.fn().mockResolvedValue({
        kind: 'idm-spatial-package',
        storyId: 's1',
        entryId: 'e1',
        refs: [],
        blocking: { version: 1, aspect: '16:9', markers: [], camera: {} },
        playblastPath: '/tmp/playblast.png'
      }),
      importPackage: vi.fn().mockResolvedValue({ kind: 'idm-spatial-package' }),
      attachRef: vi.fn().mockResolvedValue({ playblastPath: '/tmp/playblast.png' }),
      blenderStatus: vi.fn().mockResolvedValue({
        available: false,
        path: null,
        version: null
      }),
      generateMesh: vi.fn().mockResolvedValue({ mesh: { path: '/tmp/x.gltf' } })
    },
    videoPrep: {
      create: vi.fn().mockResolvedValue({}),
      confirm: vi.fn().mockResolvedValue({}),
      openFromStill: vi.fn().mockResolvedValue({}),
      regenStill: vi.fn().mockResolvedValue({})
    },
    mediaGen: {
      extract: vi.fn().mockResolvedValue({
        kind: 'action-plate',
        entityIds: {},
        sections: [],
        editBaseSectionId: null,
        fallbackPrompt: 'FALLBACK',
        taskHint: 'task',
        genOptions: { useIdentityEdit: false },
        hardRules: null
      }),
      polish: vi.fn().mockResolvedValue({
        polishedPrompt: 'POLISHED PROMPT LONG ENOUGH',
        polished: true,
        imageCount: 0
      }),
      generateImage: vi.fn().mockResolvedValue({
        path: '/tmp/media-gen.png',
        draft: true
      })
    },
    ...overrides
  }
  return api as unknown as ElectronApi
}

export function stubGetApi(api: ElectronApi = createMockApi()): void {
  vi.mock('../../lib/api', () => ({
    getApi: () => api,
    isElectron: () => false,
    isWebRuntime: () => true
  }))
}

/**
 * Re-apply default vi.fn implementations onto an existing mock API.
 * Needed because src/test/setup.ts calls vi.restoreAllMocks() after each test,
 * which clears mockResolvedValue on module-level createMockApi() instances.
 */
export function reseedMockApi(
  api: ElectronApi,
  overrides: Partial<Record<keyof ElectronApi, unknown>> = {}
): ElectronApi {
  const fresh = createMockApi(overrides) as unknown as Record<string, Record<string, unknown>>
  const target = api as unknown as Record<string, Record<string, unknown>>
  for (const ns of Object.keys(fresh)) {
    if (!target[ns] || typeof fresh[ns] !== 'object') {
      target[ns] = fresh[ns]
      continue
    }
    Object.assign(target[ns], fresh[ns])
  }
  return api
}
