import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { describe, expect, it, vi } from 'vitest'
import { MediaStore } from '../../infrastructure/media/MediaStore'
import { makeHandlerContext, invokeRegistered } from '../../test/handlerTestUtils'
import { registerTimelineHandlers } from './timeline'

describe('registerTimelineHandlers', () => {
  it('registers and invokes timeline + multi-take channels', async () => {
    const root = mkdtempSync(join(tmpdir(), 'tl-h-'))
    const store = new MediaStore(root)
    store.ensureStoryDirs('s1')
    const srcClip = store.clipPath('s1', 'e1')
    writeFileSync(srcClip, 'clip-bytes-1')
    const r1 = store.recordClipTake('s1', 'e1', {
      sourcePath: srcClip,
      provider: 'seedance',
      model: 'seedance-2.5',
      durationSec: 5
    })
    writeFileSync(srcClip, 'clip-bytes-2')
    const r2 = store.recordClipTake('s1', 'e1', {
      sourcePath: srcClip,
      provider: 'kling',
      model: 'kling-v4',
      durationSec: 5
    })

    let currentMediaPath: string | null = r2.take.path
    const svc = {
      list: vi.fn(async () => [{ id: 'e1' }]),
      create: vi.fn(async (input: unknown) => input),
      update: vi.fn(async (id: string, data: unknown) => ({
        id,
        ...(data as object)
      })),
      delete: vi.fn(async (id: string) => ({ id })),
      reorder: vi.fn(async () => ({ ok: true })),
      setMedia: vi.fn(async (id: string, data: { mediaPath?: string | null }) => {
        currentMediaPath = data.mediaPath ?? null
        return { id, ...data }
      })
    }

    const baseCtx = makeHandlerContext()
    const ctx = makeHandlerContext({
      timeline: () => svc as never,
      generation: () => ({ getMediaStore: () => store }) as never,
      host: {
        ...(baseCtx.host as object),
        getPrisma: () =>
          ({
            timelineEntry: {
              findUnique: vi.fn(async () => ({
                id: 'e1',
                mediaPath: currentMediaPath
              }))
            }
          }) as never
      } as never
    })
    registerTimelineHandlers(ctx)
    const h = (ctx as { handlers: Map<string, unknown> }).handlers
    expect(h.has('timeline:list')).toBe(true)

    try {
      await expect(
        invokeRegistered(h as never, 'timeline:list', 's1')
      ).resolves.toEqual([{ id: 'e1' }])
      await invokeRegistered(h as never, 'timeline:create', {
        storyId: 's1',
        startTime: 0,
        endTime: 6
      })
      await invokeRegistered(h as never, 'timeline:update', 'e1', {
        dialogue: 'hi'
      })
      await invokeRegistered(h as never, 'timeline:delete', 'e1')
      await invokeRegistered(h as never, 'timeline:reorder', 's1', ['e1', 'e2'])
      await invokeRegistered(h as never, 'timeline:setMedia', 'e1', {
        mediaStatus: 'READY',
        mediaPath: r2.take.path
      })

      const listed = (await invokeRegistered(
        h as never,
        'timeline:listTakes',
        's1',
        'e1'
      )) as { takes: unknown[]; activePath: string | null }
      expect(listed.takes).toHaveLength(2)
      expect(listed.activePath).toBe(r2.take.path)

      await expect(
        invokeRegistered(h as never, 'timeline:selectTake', 's1', 'e1', 'missing')
      ).rejects.toMatchObject({ code: 'NOT_FOUND' })

      const selected = (await invokeRegistered(
        h as never,
        'timeline:selectTake',
        's1',
        'e1',
        r1.take.id
      )) as { ok: boolean; activePath: string }
      expect(selected.ok).toBe(true)
      expect(selected.activePath).toBe(r1.take.path)

      const deleted1 = (await invokeRegistered(
        h as never,
        'timeline:deleteTake',
        's1',
        'e1',
        r1.take.id
      )) as { ok: boolean; activePath: string | null }
      expect(deleted1.ok).toBe(true)
      expect(deleted1.activePath).toBe(r2.take.path)

      const deleted2 = (await invokeRegistered(
        h as never,
        'timeline:deleteTake',
        's1',
        'e1',
        r2.take.id
      )) as { ok: boolean; activePath: string | null }
      expect(deleted2.ok).toBe(true)
      expect(deleted2.activePath).toBeNull()
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
