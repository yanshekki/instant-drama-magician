/**
 * Path confinement for IPC / HTTP file arguments.
 * Dialog-selected paths stay caller-controlled; client-supplied paths must
 * remain under the app data / media roots (except trusted local CLI).
 */
import { existsSync, lstatSync, mkdirSync, readlinkSync, realpathSync } from 'fs'
import { basename, dirname, join, resolve, sep } from 'path'
import { AppError } from '../types/errors'

export type PathJailTransport = 'desktop' | 'http' | 'cli'

export function shouldJailClientPaths(transport: PathJailTransport | undefined): boolean {
  return transport === 'http' || transport === 'desktop'
}

function lexicalExists(p: string): boolean {
  try {
    lstatSync(p)
    return true
  } catch {
    return false
  }
}

/** Resolve + realpath of the longest existing prefix (macOS /var → /private/var). */
export function resolveMaybeRealpath(
  p: string,
  opts?: { realpathFn?: (path: string) => string; depth?: number }
): string {
  const depth = opts?.depth ?? 0
  const resolved = resolve(p)
  if (depth > 32) return resolved
  const missing: string[] = []
  let current = resolved
  while (!lexicalExists(current)) {
    const parent = dirname(current)
    if (parent === current) break
    missing.unshift(basename(current))
    current = parent
  }
  if (!lexicalExists(current)) {
    return missing.length ? resolve(current, ...missing) : current
  }
  const rp = opts?.realpathFn ?? realpathSync
  let real = current
  const st = lstatSync(current)
  if (st.isSymbolicLink()) {
    try {
      real = rp(current)
    } catch {
      const target = readlinkSync(current)
      const absTarget = resolve(dirname(current), target)
      return resolveMaybeRealpath(
        missing.length ? resolve(absTarget, ...missing) : absTarget,
        { realpathFn: opts?.realpathFn, depth: depth + 1 }
      )
    }
  } else {
    try {
      if (existsSync(current)) real = rp(current)
    } catch {
      real = current
    }
  }
  return missing.length ? resolve(real, ...missing) : real
}

export function isPathInsideRoot(root: string, target: string): boolean {
  const base = resolveMaybeRealpath(root)
  const resolved = resolveMaybeRealpath(target)
  return resolved === base || resolved.startsWith(base + sep)
}

export function assertPathInsideRoot(
  root: string,
  target: string,
  message = 'errors.pathOutsideDataDir'
): string {
  const resolved = resolveMaybeRealpath(target)
  if (!isPathInsideRoot(root, resolved)) {
    throw new AppError('VALIDATION', message, resolved)
  }
  return resolved
}

export function assertPathInsideAny(
  roots: string[],
  target: string,
  message = 'errors.pathOutsideDataDir'
): string {
  const resolved = resolveMaybeRealpath(target)
  if (roots.some((root) => isPathInsideRoot(root, resolved))) {
    return resolved
  }
  throw new AppError('VALIDATION', message, resolved)
}

/** Create `root/name` if needed; refuse when the directory (or a dangling symlink) escapes. */
export function ensureJailedSubdir(root: string, name: string): string {
  const seg = basename(String(name || '').replace(/\\/g, '/'))
  if (!seg || seg === '.' || seg === '..') {
    throw new AppError('VALIDATION', 'errors.pathOutsideDataDir', name)
  }
  const dest = join(root, seg)
  try {
    lstatSync(dest)
  } catch {
    mkdirSync(dest, { recursive: true })
  }
  return assertPathInsideRoot(root, dest)
}

/** Prisma ids are cuids; still reject path separators and `..`. */
export function sanitizeStoryId(storyId: string): string {
  const id = String(storyId || '').trim()
  if (!id || id.includes('..') || id.includes('/') || id.includes('\\') || id.includes('\0')) {
    throw new AppError('VALIDATION', 'errors.invalidStoryId', id)
  }
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    throw new AppError('VALIDATION', 'errors.invalidStoryId', id)
  }
  return id
}

export function safeUploadSubdir(mediaRoot: string, subdir: string | null | undefined): string {
  const raw = String(subdir || 'uploads').replace(/\0/g, '')
  const destDir = resolve(mediaRoot, raw)
  assertPathInsideRoot(mediaRoot, destDir)
  return destDir
}

export function isStaticFileInside(staticDir: string, filePath: string): boolean {
  const base = resolve(staticDir)
  const resolved = resolve(filePath)
  return resolved === base || resolved.startsWith(base + sep)
}

export function contentDispositionFilename(name: string): string {
  const base = basename(String(name || 'download')).replace(/[\r\n"]/g, '')
  return base || 'download'
}

export function tmpSoulEditPath(tmpDir: string, characterId: string): string {
  const slug = (characterId || 'character')
    .replace(/[^\w\u4e00-\u9fff-]+/g, '_')
    .slice(0, 40)
  return join(tmpDir, `soul_edit_${slug}_${Date.now()}.md`)
}
