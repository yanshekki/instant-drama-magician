import { describe, expect, it, vi, afterEach } from 'vitest'
import { makeHandlerContext, invokeRegistered } from '../../test/handlerTestUtils'
import { registerGatewayHandlers } from './gateway'

const gwMod = await import('../../infrastructure/gateway/GrokGatewayService')

describe('registerGatewayHandlers', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('registers domain channels', () => {
    const ctx = makeHandlerContext()
    registerGatewayHandlers(ctx)
    const handlers = (ctx as { handlers: Map<string, unknown> }).handlers
    expect(handlers.has('ai:probeVideo')).toBe(true)
    expect(handlers.has('ai:probeChat')).toBe(true)
    expect(handlers.has('ai:listModels')).toBe(true)
  })

  it('gateway status/ensure/installHints/openAdmin and all subscription modes', async () => {
    const status = {
      state: 'ready' as const,
      message: 'online',
      healthOk: true,
      grokPath: '/g',
      gctoacPath: 'in-process',
      grokAuthenticated: true,
      hermesProxyOk: true,
      port: 3847,
      baseUrl: 'http://127.0.0.1:8080',
      adminUrl: 'http://127.0.0.1:3847/admin'
    }
    const gw = {
      getStatus: vi.fn(async () => status),
      ensureRunningWithApiKey: vi.fn(async () => ({
        status,
        apiKey: 'gk_live_test',
        keyCreated: true
      })),
      ensureRunning: vi.fn(async () => status),
      loginGrokOauth: vi.fn(async () => ({
        ok: true,
        message: 'logged in',
        status
      })),
      loginGrokDeviceAuth: vi.fn(async (opts?: { restart?: boolean }) => ({
        status: opts?.restart ? ('pending' as const) : ('authenticated' as const),
        verificationUrl: 'https://accounts.x.ai/device',
        userCode: 'CODE-1234',
        message: 'verify',
        gatewayStatus: status
      })),
      logoutGrok: vi.fn(async () => ({
        ok: true,
        message: 'logged out',
        status: { ...status, grokAuthenticated: false }
      })),
      installAntigravitySkill: vi.fn(async () => ({
        ok: true as const,
        skillDir: '/home/.gemini/config/skills/instant-drama',
        skillPath: '/home/.gemini/config/skills/instant-drama/SKILL.md',
        filesWritten: ['/home/.gemini/config/skills/instant-drama/SKILL.md'],
        status: { ...status, agySkillInstalled: true }
      })),
      baseUrl: 'http://127.0.0.1:8080',
      adminUrl: 'http://127.0.0.1:3847/admin'
    }
    vi.spyOn(gwMod, 'getGrokGatewayService').mockReturnValue(gw as never)
    vi.spyOn(gwMod.GrokGatewayService, 'grokBuildInstallUrl').mockReturnValue('http://i')
    vi.spyOn(gwMod.GrokGatewayService, 'gatewayDocsUrl').mockReturnValue('http://d')
    vi.spyOn(gwMod.GrokGatewayService, 'grokBuildInstallCommand').mockReturnValue('cmd')

    const save = vi.fn((p: unknown) => ({
      llmProvider: 'grok-gateway',
      baseUrl: 'http://127.0.0.1:8080',
      apiKey: 'gk_live_test',
      model: 'grok-4.7',
      ...(p as object)
    }))
    const load = vi.fn(() => ({
      llmProvider: 'grok-gateway',
      apiKey: '',
      baseUrl: '',
      videoPath: '',
      model: 'grok-4.7'
    }))
    const rebindAi = vi.fn()
    const append = vi.fn()
    const openExternal = vi.fn(async () => undefined)
    const openAdminWindow = vi.fn(async (url: string) => ({
      ok: true as const,
      url,
      reused: true
    }))

    const ctx = makeHandlerContext({
      settingsStore: { load, save, lastLoadMigrated: false } as never,
      rebindAi,
      activity: {
        append,
        readRecent: vi.fn(),
        query: vi.fn(),
        clear: vi.fn(),
        kinds: vi.fn(),
        path: '/l'
      } as never,
      host: {
        ...(makeHandlerContext().host as object),
        openAdminWindow,
        shell: {
          openExternal,
          openPath: vi.fn(),
          showItemInFolder: vi.fn()
        }
      } as never
    })
    registerGatewayHandlers(ctx)
    const h = (ctx as { handlers: Map<string, unknown> }).handlers

    await expect(invokeRegistered(h as never, 'gateway:status')).resolves.toMatchObject({
      state: 'ready'
    })
    const ensured = (await invokeRegistered(h as never, 'gateway:ensure')) as {
      keyReady: boolean
    }
    expect(ensured.keyReady).toBe(true)
    expect(rebindAi).toHaveBeenCalled()
    expect(append).toHaveBeenCalled()

    // grok-login-oauth
    const oauthRes = (await invokeRegistered(h as never, 'gateway:ensure', {
      mode: 'grok-login-oauth'
    })) as { ok: boolean }
    expect(oauthRes.ok).toBe(true)

    // grok-login-device (pending then authenticated)
    const devPending = (await invokeRegistered(h as never, 'gateway:ensure', {
      mode: 'grok-login-device',
      restart: true
    })) as { deviceAuth: { status: string; userCode: string } }
    expect(devPending.deviceAuth.status).toBe('pending')
    expect(devPending.deviceAuth.userCode).toBe('CODE-1234')

    const devAuthed = (await invokeRegistered(h as never, 'gateway:ensure', {
      mode: 'grok-login-device',
      restart: false
    })) as { ok: boolean }
    expect(devAuthed.ok).toBe(true)

    // grok-logout
    const logoutRes = (await invokeRegistered(h as never, 'gateway:ensure', {
      mode: 'grok-logout'
    })) as { ok: boolean }
    expect(logoutRes.ok).toBe(true)

    // connect-hermes-proxy
    const hermesRes = (await invokeRegistered(h as never, 'gateway:ensure', {
      mode: 'connect-hermes-proxy'
    })) as { ok: boolean }
    expect(hermesRes.ok).toBe(true)

    // install-agy-skill
    const skillRes = (await invokeRegistered(h as never, 'gateway:ensure', {
      mode: 'install-agy-skill'
    })) as { ok: boolean; skillPath: string }
    expect(skillRes.ok).toBe(true)
    expect(skillRes.skillPath).toContain('SKILL.md')

    // apply-google-ultra (empty key fails validation, valid key succeeds)
    await expect(
      invokeRegistered(h as never, 'gateway:ensure', {
        mode: 'apply-google-ultra',
        apiKey: '  '
      })
    ).rejects.toMatchObject({ message: 'errors.noApiKey' })

    const ultraRes = (await invokeRegistered(h as never, 'gateway:ensure', {
      mode: 'apply-google-ultra',
      apiKey: 'AIzaSyUltraTest'
    })) as { ok: boolean }
    expect(ultraRes.ok).toBe(true)

    await expect(invokeRegistered(h as never, 'gateway:installHints')).resolves.toMatchObject({
      installCommand: 'cmd',
      googleAiStudioKeyUrl: expect.stringContaining('aistudio.google.com')
    })

    await expect(invokeRegistered(h as never, 'gateway:openAdmin')).resolves.toMatchObject({
      ok: true,
      reused: true
    })
    expect(openAdminWindow).toHaveBeenCalled()

    // without openAdminWindow → openExternal
    const ctx2 = makeHandlerContext({
      settingsStore: { load, save, lastLoadMigrated: false } as never,
      rebindAi,
      activity: {
        append,
        readRecent: vi.fn(),
        query: vi.fn(),
        clear: vi.fn(),
        kinds: vi.fn(),
        path: '/l'
      } as never,
      host: {
        ...(makeHandlerContext().host as object),
        shell: {
          openExternal,
          openPath: vi.fn(),
          showItemInFolder: vi.fn()
        }
      } as never
    })
    registerGatewayHandlers(ctx2)
    const h2 = (ctx2 as { handlers: Map<string, unknown> }).handlers
    await expect(
      invokeRegistered(h2 as never, 'gateway:openAdmin', 'http://custom')
    ).resolves.toMatchObject({
      via: 'external',
      url: expect.stringContaining('127.0.0.1:3847')
    })
    expect(openExternal).toHaveBeenCalledWith(
      expect.stringContaining('127.0.0.1:3847')
    )
  })

  it('ai probe/list/test/presets', async () => {
    const probe = vi.fn(async () => ({ id: 'v', available: true, message: 'ok' }))
    const probeChat = vi.fn(async () => ({ ok: true }))
    const listModels = vi.fn(async () => [{ id: 'm1' }])
    const testChat = vi.fn(async () => ({ ok: true, reply: 'hi' }))
    const save = vi.fn((p: unknown) => ({
      llmProvider: 'openai-compatible',
      baseUrl: 'http://x',
      videoPath: '/v',
      model: 'm',
      ...(p as object)
    }))
    const load = vi.fn(() => ({
      llmProvider: 'custom',
      baseUrl: 'http://old',
      videoPath: '',
      model: ''
    }))
    const rebindAi = vi.fn()
    const append = vi.fn()
    const ensureRunning = vi.fn(async () => ({}))
    vi.spyOn(gwMod, 'getGrokGatewayService').mockReturnValue({
      ensureRunning
    } as never)

    const ctx = makeHandlerContext({
      aiClient: {
        videoProvider: { probe },
        probeChat,
        listModels,
        testChat
      },
      settingsStore: { load, save, lastLoadMigrated: false } as never,
      rebindAi,
      activity: {
        append,
        readRecent: vi.fn(),
        query: vi.fn(),
        clear: vi.fn(),
        kinds: vi.fn(),
        path: '/l'
      } as never
    })
    registerGatewayHandlers(ctx)
    const h = (ctx as { handlers: Map<string, unknown> }).handlers

    await invokeRegistered(h as never, 'ai:probeVideo')
    await invokeRegistered(h as never, 'ai:probeChat')
    await invokeRegistered(h as never, 'ai:listModels')
    expect(await invokeRegistered(h as never, 'ai:listSdModels')).toEqual([])
    await invokeRegistered(h as never, 'ai:testChat', 'hello')
    expect(testChat).toHaveBeenCalledWith('hello')

    await invokeRegistered(h as never, 'ai:applyLlmPreset', 'openai')
    expect(rebindAi).toHaveBeenCalled()
    expect(append).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining('llm preset') })
    )

    await invokeRegistered(h as never, 'ai:applyLlmPreset', 'grok-gateway')
    await new Promise((r) => setTimeout(r, 20))

    await invokeRegistered(h as never, 'ai:applyGrokDefaults')
    expect(save).toHaveBeenCalled()
  })
})
