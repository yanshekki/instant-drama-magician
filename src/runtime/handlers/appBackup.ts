/**
 * Domain IPC handlers (split for maintainability).
 */
import { existsSync, mkdirSync } from 'fs'
import { basename, join } from 'path'
import { fileUrlToPath, isAbsoluteFsPath } from '../../domain/appPaths'
import { AppDataBackupService, defaultFullBackupFileName } from '../../application/services'
import { ActivityLog } from '../../infrastructure/activity/ActivityLog'
import { AppError } from '../../types/errors'
import { generateWebServerToken } from '../../domain/webServerToken'
import type { OpenDialogOptionsLike } from '../HandlerHost'
import type { HandlerContext } from './context'
import { jailClientPath } from '../pathGuard'
import { assertPathInsideRoot, ensureJailedSubdir } from '../../domain/pathJail'

export function registerAppBackupHandlers(ctx: HandlerContext): void {
  const {
    reg,
    host,
    timeline,
    generation,
    mediaRoot
  } = ctx

// ─── Full app-data backup (menu / Settings / CLI headless) ─
const fullBackupService = (): AppDataBackupService => {
  const dbUrl = process.env.DATABASE_URL || ''
  let dbPath = join(host.userData, 'instant-drama.db')
  if (dbUrl.startsWith('file:')) {
    const rest = fileUrlToPath(dbUrl)
    dbPath = isAbsoluteFsPath(rest) ? rest : join(process.cwd(), rest)
  }
  if (host.resolveDatabasePath) {
    try {
      dbPath = host.resolveDatabasePath()
    } catch {
      /* keep */
    }
  }
  return new AppDataBackupService({
    userData: host.userData,
    databasePath: dbPath,
    settingsPath: join(host.userData, 'settings.json'),
    mediaRoot: mediaRoot(),
    activityLogPath: ActivityLog.defaultPath(host.userData),
    appVersion: host.appVersion,
    platform: host.platform
  })
}

reg(
  'app:exportFullBackup',
  (async (options?: {
    destPath?: string
    includeSecrets?: boolean
  }) => {
    if (host.exportFullBackup && !options?.destPath && host.transport !== 'http') {
      await host.exportFullBackup()
      return { ok: true as const }
    }
    // Headless / CLI: write zip under dataDir/exports or destPath
    const exportsDir =
      host.transport === 'http'
        ? ensureJailedSubdir(host.userData, 'exports')
        : join(host.userData, 'exports')
    if (host.transport !== 'http') {
      mkdirSync(exportsDir, { recursive: true })
    }
    let dest =
      (typeof options?.destPath === 'string' && options.destPath.trim()) ||
      process.env.IDM_SAVE_PATH ||
      join(exportsDir, defaultFullBackupFileName())
    if (host.transport === 'http') {
      dest = assertPathInsideRoot(exportsDir, dest)
    } else if (options?.destPath?.trim() || process.env.IDM_SAVE_PATH) {
      dest = jailClientPath(host, dest)
    }
    const prisma = host.getPrisma()
    try {
      await prisma.$disconnect()
    } catch {
      /* ignore */
    }
    try {
      await fullBackupService().exportToZip(dest, {
        includeSecrets:
          host.transport === 'http' ? false : Boolean(options?.includeSecrets),
        includeLogs: true
      })
      return {
        ok: true as const,
        filePath: dest,
        fileName: basename(dest)
      }
    } finally {
      try {
        await prisma.$connect()
      } catch {
        /* ignore */
      }
    }
  })
)
reg(
  'app:importFullBackup',
  (async (zipPath?: string) => {
    if (host.importFullBackup && !zipPath) {
      await host.importFullBackup()
      return { ok: true as const }
    }
    if (host.transport === 'http') {
      throw new AppError('VALIDATION', 'errors.httpChannelDenied')
    }
    let src =
      typeof zipPath === 'string' && zipPath.trim()
        ? zipPath.trim()
        : process.env.IDM_PICK_FILE || ''
    if (!src) {
      const win = host.getMainWindow()
      const options: OpenDialogOptionsLike = {
        title: 'Restore full app backup',
        filters: [{ name: 'IDM Backup', extensions: ['zip'] }],
        properties: ['openFile']
      }
      const result = win
        ? await host.dialog.showOpenDialog(win, options)
        : await host.dialog.showOpenDialog(options)
      if (result.canceled || result.filePaths.length === 0) {
        throw new AppError('VALIDATION', 'errors.importZipPathRequired')
      }
      src = result.filePaths[0]
    }
    if (zipPath?.trim()) {
      src = jailClientPath(host, src)
    }
    if (!existsSync(src)) {
      throw new AppError('NOT_FOUND', 'errors.backupZipNotFound', String(src))
    }
    const prisma = host.getPrisma()
    try {
      await prisma.$disconnect()
    } catch {
      /* ignore */
    }
    try {
      const result = await fullBackupService().importFromZip(src)
      try {
        const token = generateWebServerToken()
        host.settingsStore.save({ webServerAuthToken: token })
      } catch {
        /* remint best-effort */
      }
      return { ok: true as const, requiresReload: true, ...result }
    } finally {
      try {
        await prisma.$connect()
      } catch {
        /* ignore */
      }
    }
  })
)
reg(
  'app:rebuildMenu',
  (async () => {
    host.rebuildApplicationMenu?.()
    return { ok: true as const }
  })
)

reg(
  'media:importClip',
  (async (storyId: string, entryId: string, filePath?: string) => {
    let src =
      typeof filePath === 'string' && filePath.trim() ? filePath.trim() : ''
    if (src) {
      src = jailClientPath(host, src)
    }
    if (!src) {
      const win = host.getMainWindow()
      const options: OpenDialogOptionsLike = {
        title: 'Import video clip',
        filters: [
          { name: 'Video', extensions: ['mp4', 'webm', 'mov', 'mkv'] }
        ],
        properties: ['openFile']
      }
      const result = win
        ? await host.dialog.showOpenDialog(win, options)
        : await host.dialog.showOpenDialog(options)
      if (result.canceled || result.filePaths.length === 0) return null
      src = result.filePaths[0]
    }
    if (!existsSync(src)) {
      throw new AppError('NOT_FOUND', 'errors.videoNotFound', String(src))
    }

    const dest = generation()
      .getMediaStore()
      .importClip(storyId, entryId, src)
    await timeline().setMedia(entryId, {
      mediaPath: dest,
      mediaStatus: 'READY',
      mediaError: null
    })
    return { filePath: dest }
  })
)

reg(
  'media:openClip',
  (async ( filePath: string) => {
    const clipPath = jailClientPath(host, filePath)
    if (!existsSync(clipPath)) {
      throw new AppError('NOT_FOUND', 'errors.clipNotFound', String(clipPath))
    }
    const err = await host.shell.openPath(clipPath)
    if (err) throw new AppError('IO', err)
    return { ok: true as const }
  })
)

}
