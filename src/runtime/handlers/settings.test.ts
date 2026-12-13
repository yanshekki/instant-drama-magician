import { describe, expect, it, vi } from 'vitest'
import { makeHandlerContext, invokeRegistered } from '../../test/handlerTestUtils'
import { registerSettingsHandlers } from './settings'

describe('registerSettingsHandlers', () => {
  it('registers settings channels', () => {
    const ctx = makeHandlerContext()
    registerSettingsHandlers(ctx)
    const handlers = (ctx as { handlers: Map<string, unknown> }).handlers
    expect(handlers.has('settings:get')).toBe(true)
    expect(handlers.has('settings:set')).toBe(true)
  })

  it('settings:get returns store and logs migration once', async () => {
    const append = vi.fn()
    const store = {
      load: vi.fn(() => ({ uiLanguage: 'en' })),
      save: vi.fn(),
      lastLoadMigrated: true
    }
    const ctx = makeHandlerContext({
      settingsStore: store as never,
      activity: { append, readRecent: vi.fn(), query: vi.fn(), clear: vi.fn(), kinds: vi.fn(), path: '/l' } as never
    })
    registerSettingsHandlers(ctx)
    const handlers = (ctx as { handlers: Map<string, unknown> }).handlers
    const s = await invokeRegistered(handlers as never, 'settings:get')
    expect(s).toMatchObject({ uiLanguage: 'en' })
    expect(append).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'settings', message: expect.stringMatching(/39281/) })
    )
    expect(store.lastLoadMigrated).toBe(false)
  })

  it('settings:set saves, rebinds AI, rebuilds menu on language change', async () => {
    const rebindAi = vi.fn()
    const rebuildApplicationMenu = vi.fn()
    const store = {
      load: vi.fn(() => ({
        uiLanguage: 'zh-HK',
        llmProvider: 'openai',
        webServerEnabled: false
      })),
      save: vi.fn((p: object) => ({
        uiLanguage: 'en',
        llmProvider: 'openai',
        webServerEnabled: false,
        ...p
      })),
      lastLoadMigrated: false
    }
    const ctx = makeHandlerContext({
      settingsStore: store as never,
      rebindAi,
      host: {
        mode: 'electron',
        userData: '/tmp/u',
        mediaRoot: '/tmp/m',
        appVersion: '1',
        isPackaged: false,
        platform: 'linux',
        getPrisma: vi.fn(),
        settingsStore: store,
        activity: { append: vi.fn() },
        dialog: {},
        shell: {},
        getMainWindow: () => null,
        rebuildApplicationMenu
      } as never
    })
    registerSettingsHandlers(ctx)
    const handlers = (ctx as { handlers: Map<string, unknown> }).handlers
    const next = await invokeRegistered(handlers as never, 'settings:set', {
      uiLanguage: 'en'
    })
    expect(store.save).toHaveBeenCalled()
    expect(rebindAi).toHaveBeenCalled()
    expect(rebuildApplicationMenu).toHaveBeenCalled()
    expect(next).toMatchObject({ uiLanguage: 'en' })
  })

  it('settings:set starts gateway for grok providers and syncs web server', async () => {
    const gwMod = await import('../../infrastructure/gateway/GrokGatewayService')
    const ensureRunning = vi.fn(async () => ({}))
    vi.spyOn(gwMod, 'getGrokGatewayService').mockReturnValue({
      ensureRunning
    } as never)
    const syncMod = await import('./embeddedWebServerSync')
    const sync = vi
      .spyOn(syncMod, 'syncEmbeddedWebServer')
      .mockResolvedValue({ running: true } as never)

    const rebuildApplicationMenu = vi.fn(() => {
      throw new Error('menu fail')
    })
    const store = {
      load: vi.fn(() => ({
        uiLanguage: 'zh-HK',
        llmProvider: 'openai',
        webServerEnabled: false
      })),
      save: vi.fn((p: object) => ({
        uiLanguage: 'en',
        llmProvider: 'grok-gateway',
        imageProvider: 'grok-gateway',
        videoProvider: 'grok-gateway',
        webServerEnabled: true,
        webServerPort: 8787,
        ...p
      })),
      lastLoadMigrated: false
    }
    const ctx = makeHandlerContext({
      settingsStore: store as never,
      rebindAi: vi.fn(),
      host: {
        mode: 'electron',
        userData: '/tmp/u',
        mediaRoot: '/tmp/m',
        appVersion: '1',
        isPackaged: false,
        platform: 'linux',
        getPrisma: vi.fn(),
        settingsStore: store,
        activity: { append: vi.fn() },
        dialog: {},
        shell: {},
        getMainWindow: () => null,
        rebuildApplicationMenu
      } as never
    })
    registerSettingsHandlers(ctx)
    const handlers = (ctx as { handlers: Map<string, unknown> }).handlers
    await invokeRegistered(handlers as never, 'settings:set', {
      uiLanguage: 'en',
      llmProvider: 'grok-gateway',
      webServerEnabled: true,
      webServerPort: 9000
    })
    await new Promise((r) => setTimeout(r, 30))
    expect(ensureRunning).toHaveBeenCalled()
    expect(sync).toHaveBeenCalled()
    expect(rebuildApplicationMenu).toHaveBeenCalled()
  })

  it('HTTP settings:get redacts keys; settings:set drops sentinel patches', async () => {
    const store = {
      load: vi.fn(() => ({
        uiLanguage: 'en',
        apiKey: 'sk-live',
        imageApiKey: 'ik',
        webServerAuthToken: 'tok'
      })),
      save: vi.fn((p: object) => ({
        uiLanguage: 'en',
        apiKey: 'sk-live',
        imageApiKey: 'ik',
        webServerAuthToken: 'tok',
        ...p
      })),
      lastLoadMigrated: false
    }
    const ctx = makeHandlerContext({
      settingsStore: store as never,
      host: {
        ...(makeHandlerContext().host as object),
        transport: 'http',
        settingsStore: store
      } as never
    })
    registerSettingsHandlers(ctx)
    const handlers = (ctx as { handlers: Map<string, unknown> }).handlers
    await expect(
      invokeRegistered(handlers as never, 'settings:get')
    ).resolves.toMatchObject({
      apiKey: '[set]',
      imageApiKey: '[set]',
      webServerAuthToken: '[set]'
    })
    await invokeRegistered(handlers as never, 'settings:set', {
      apiKey: '[set]',
      imageApiKey: 'new-ik',
      model: 'x'
    })
    const patch = store.save.mock.calls[0][0] as Record<string, unknown>
    expect(patch.apiKey).toBeUndefined()
    expect(patch.imageApiKey).toBe('new-ik')
    expect(patch.model).toBe('x')
  })
})
