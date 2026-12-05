/**
 * Domain IPC handlers (split for maintainability).
 */
import { copyFileSync, existsSync } from 'fs'
import { resolve } from 'path'
import type {
  CreateTimelineEntryInput,
  UpdateTimelineEntryInput
} from '../../types/domain'
import { AppError } from '../../types/errors'
import type { HandlerContext } from './context'

export function registerTimelineHandlers(ctx: HandlerContext): void {
  const { reg, host, timeline, generation } = ctx

  // ─── Timeline ──────────────────────────────────────────────
  reg('timeline:list', async (storyId: string) => timeline().list(storyId))
  reg('timeline:create', async (input: CreateTimelineEntryInput) =>
    timeline().create(input)
  )
  reg(
    'timeline:update',
    async (id: string, data: UpdateTimelineEntryInput) =>
      timeline().update(id, data)
  )
  reg('timeline:delete', async (id: string) => timeline().delete(id))
  reg('timeline:reorder', async (storyId: string, orderedIds: string[]) =>
    timeline().reorder(storyId, orderedIds)
  )

  reg(
    'timeline:setMedia',
    async (
      id: string,
      data: {
        mediaPath?: string | null
        mediaStatus: 'EMPTY' | 'QUEUED' | 'GENERATING' | 'READY' | 'FAILED'
        mediaError?: string | null
      }
    ) => timeline().setMedia(id, data)
  )

  reg(
    'timeline:listTakes',
    async (storyId: string, entryId: string) => {
      const store = generation().getMediaStore()
      const row = await host
        .getPrisma()
        .timelineEntry.findUnique({ where: { id: entryId } })
      const takes = store.listClipTakes(
        storyId,
        entryId,
        row?.mediaPath ?? null
      )
      return {
        entryId,
        activePath: row?.mediaPath ?? null,
        takes
      }
    }
  )

  reg(
    'timeline:selectTake',
    async (storyId: string, entryId: string, takeId: string) => {
      const store = generation().getMediaStore()
      const row = await host
        .getPrisma()
        .timelineEntry.findUnique({ where: { id: entryId } })
      const takes = store.listClipTakes(
        storyId,
        entryId,
        row?.mediaPath ?? null
      )
      const chosen = takes.find((t) => t.id === takeId)
      if (!chosen || !existsSync(chosen.path)) {
        throw new AppError('NOT_FOUND', 'errors.videoNotFound', String(takeId))
      }
      // Sync canonical clipPath as well so legacy consumers stay aligned
      const canonical = store.clipPath(storyId, entryId)
      if (resolve(chosen.path) !== resolve(canonical)) {
        try {
          copyFileSync(chosen.path, canonical)
        } catch {
          /* ignore */
        }
      }
      await timeline().setMedia(entryId, {
        mediaPath: chosen.path,
        mediaStatus: 'READY',
        mediaError: null
      })
      return {
        ok: true,
        entryId,
        activePath: chosen.path,
        takes
      }
    }
  )

  reg(
    'timeline:deleteTake',
    async (storyId: string, entryId: string, takeId: string) => {
      const store = generation().getMediaStore()
      const row = await host
        .getPrisma()
        .timelineEntry.findUnique({ where: { id: entryId } })
      const result = store.deleteClipTake(
        storyId,
        entryId,
        takeId,
        row?.mediaPath ?? null
      )
      if (row?.mediaPath !== result.activePath) {
        await timeline().setMedia(entryId, {
          mediaPath: result.activePath,
          mediaStatus: result.activePath ? 'READY' : 'EMPTY',
          mediaError: null
        })
      }
      return {
        ok: result.deleted,
        entryId,
        removedPath: result.removedPath,
        activePath: result.activePath,
        takes: result.takes
      }
    }
  )
}
