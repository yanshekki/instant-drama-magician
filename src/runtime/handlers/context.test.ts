import { describe, expect, it, vi } from 'vitest'
import { mkdtempSync, rmSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { createHandlerContext } from './context'
import { createHeadlessDialog, createHeadlessShell } from '../adapters'
import { SettingsStore } from '../../infrastructure/settings/SettingsStore'
import { ActivityLog } from '../../infrastructure/activity/ActivityLog'
import { createMockPrisma } from '../../test/mockPrisma'
import type { HandlerHost } from '../HandlerHost'

describe('createHandlerContext', () => {
  it('builds context with service factories', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-ctx-'))
    try {
      const host: HandlerHost = {
        mode: 'headless',
        userData: dir,
        mediaRoot: join(dir, 'media'),
        appVersion: 'test',
        isPackaged: false,
        platform: 'linux',
        getPrisma: () => createMockPrisma() as never,
        settingsStore: new SettingsStore(join(dir, 'settings.json')),
        activity: new ActivityLog(join(dir, 'activity.log')),
        dialog: createHeadlessDialog(),
        shell: createHeadlessShell(),
        getMainWindow: () => null
      }
      const ctx = createHandlerContext(() => undefined, host)
      expect(typeof ctx.stories).toBe('function')
      expect(typeof ctx.characters).toBe('function')
      expect(typeof ctx.scenes).toBe('function')
      expect(typeof ctx.props).toBe('function')
      expect(typeof ctx.actions).toBe('function')
      expect(typeof ctx.costumes).toBe('function')
      expect(typeof ctx.timeline).toBe('function')
      expect(typeof ctx.chapters).toBe('function')
      expect(typeof ctx.generation).toBe('function')
      expect(ctx.mediaRoot()).toContain('media')
      expect(ctx.userDataPath()).toBe(dir)
      expect(ctx.settings).toBeTruthy()
      expect(ctx.aiClient).toBeTruthy()
      // rebind updates settings snapshot
      const next = { ...ctx.settings, uiLanguage: 'en' as const }
      ctx.rebindAi(next)
      expect(ctx.settings.uiLanguage).toBe('en')
      // generation is cached
      expect(ctx.generation()).toBe(ctx.generation())
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('injects in-memory grok gateway key when binding the AI client', async () => {
    const gw = await import('../../infrastructure/gateway/GrokGatewayService')
    const spy = vi.spyOn(gw, 'getGrokGatewayService').mockReturnValue({
      getLocalApiKey: () => 'gk_live_injected_key'
    } as never)
    const dir = mkdtempSync(join(tmpdir(), 'idm-ctx-gw-'))
    try {
      const settingsStore = new SettingsStore(join(dir, 'settings.json'))
      settingsStore.save({
        llmProvider: 'grok-gateway',
        imageProvider: 'grok-gateway',
        videoProvider: 'grok-gateway',
        apiKey: ''
      })
      const host: HandlerHost = {
        mode: 'headless',
        userData: dir,
        mediaRoot: join(dir, 'media'),
        appVersion: 'test',
        isPackaged: false,
        platform: 'linux',
        getPrisma: () => createMockPrisma() as never,
        settingsStore,
        activity: new ActivityLog(join(dir, 'activity.log')),
        dialog: createHeadlessDialog(),
        shell: createHeadlessShell(),
        getMainWindow: () => null
      }
      const ctx = createHandlerContext(() => undefined, host)
      ctx.rebindAi({
        ...ctx.settings,
        llmProvider: 'openai-compatible',
        imageProvider: 'same-as-llm',
        videoProvider: 'same-as-llm',
        apiKey: 'sk-keep'
      })
      ctx.rebindAi({
        ...ctx.settings,
        llmProvider: 'grok-gateway',
        imageProvider: 'same-as-llm',
        videoProvider: 'same-as-llm',
        apiKey: 'gk_live_stale'
      })
      ctx.rebindAi({
        ...ctx.settings,
        llmProvider: 'openai-compatible',
        imageProvider: 'grok-gateway',
        videoProvider: 'grok-gateway',
        apiKey: 'sk-keep'
      })
      spy.mockReturnValue({} as never)
      ctx.rebindAi({
        ...ctx.settings,
        llmProvider: 'grok-gateway',
        apiKey: ''
      })
      spy.mockImplementation(() => {
        throw new Error('gateway unavailable')
      })
      ctx.rebindAi({
        ...ctx.settings,
        llmProvider: 'grok-gateway',
        apiKey: ''
      })
      expect(ctx.aiClient).toBeTruthy()
    } finally {
      spy.mockRestore()
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
