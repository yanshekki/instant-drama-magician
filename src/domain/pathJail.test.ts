import { describe, expect, it } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import {
  assertPathInsideAny,
  assertPathInsideRoot,
  contentDispositionFilename,
  ensureJailedSubdir,
  isPathInsideRoot,
  isStaticFileInside,
  resolveMaybeRealpath,
  sanitizeStoryId,
  safeUploadSubdir,
  shouldJailClientPaths,
  tmpSoulEditPath
} from './pathJail'

describe('pathJail', () => {
  it('jails http and desktop but not cli', () => {
    expect(shouldJailClientPaths('http')).toBe(true)
    expect(shouldJailClientPaths('desktop')).toBe(true)
    expect(shouldJailClientPaths('cli')).toBe(false)
    expect(shouldJailClientPaths(undefined)).toBe(false)
  })

  it('sanitizes story ids', () => {
    expect(sanitizeStoryId('clxyz123')).toBe('clxyz123')
    expect(() => sanitizeStoryId('../etc')).toThrow(/invalidStoryId/)
    expect(() => sanitizeStoryId('a/b')).toThrow(/invalidStoryId/)
    expect(() => sanitizeStoryId('')).toThrow(/invalidStoryId/)
    expect(() => sanitizeStoryId('bad id!')).toThrow(/invalidStoryId/)
    expect(() => sanitizeStoryId('x'.repeat(200))).toThrow(/invalidStoryId/)
  })

  it('confines paths with prefix + sep', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-jail-'))
    const media = join(dir, 'media')
    mkdirSync(media)
    const file = join(media, 'a.mp4')
    writeFileSync(file, 'x')
    expect(isPathInsideRoot(media, file)).toBe(true)
    expect(isPathInsideRoot(media, dir)).toBe(false)
    expect(assertPathInsideRoot(media, file)).toBeTruthy()
    expect(() => assertPathInsideRoot(media, join(dir, 'settings.json'))).toThrow(
      /pathOutsideDataDir/
    )
    expect(assertPathInsideAny([media, dir], join(dir, 'settings.json'))).toBeTruthy()
    rmSync(dir, { recursive: true, force: true })
  })

  it('rejects symlink escape from upload subdir', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-up-'))
    const media = join(dir, 'media')
    mkdirSync(media)
    const dest = safeUploadSubdir(media, 'uploads')
    expect(dest.startsWith(media)).toBe(true)
    expect(() => safeUploadSubdir(media, '..')).toThrow(/pathOutsideDataDir/)
    expect(() => safeUploadSubdir(media, '/tmp')).toThrow(/pathOutsideDataDir/)
    rmSync(dir, { recursive: true, force: true })
  })

  it('static prefix uses resolved sep', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-st-'))
    expect(isStaticFileInside(dir, join(dir, 'index.html'))).toBe(true)
    expect(isStaticFileInside(dir, dir + 'evil')).toBe(false)
    rmSync(dir, { recursive: true, force: true })
  })

  it('strips CRLF from Content-Disposition names', () => {
    expect(contentDispositionFilename('a\r\n".mp4')).toBe('a.mp4')
    expect(contentDispositionFilename('/tmp/x')).toBe('x')
    expect(contentDispositionFilename('')).toBe('download')
  })

  it('builds a tmp soul edit path', () => {
    const p = tmpSoulEditPath('/tmp', 'char 1!')
    expect(p).toMatch(/soul_edit_char_1_/)
    expect(tmpSoulEditPath('/tmp', '')).toMatch(/soul_edit_character_/)
  })

  it('blocks symlink pointing outside root when target exists', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-sym-'))
    const media = join(dir, 'media')
    mkdirSync(media)
    const secret = join(dir, 'secret.txt')
    writeFileSync(secret, 's')
    const link = join(media, 'link')
    try {
      symlinkSync(secret, link)
      expect(() => assertPathInsideRoot(media, link)).toThrow(/pathOutsideDataDir/)
    } catch (e) {
      if ((e as { message?: string }).message?.includes('pathOutsideDataDir')) {
        /* expected */
      } else if (process.platform === 'win32') {
        /* symlink may require privilege */
      } else {
        throw e
      }
    }
    rmSync(dir, { recursive: true, force: true })
  })

  it('keeps the path when realpath of a cyclic symlink throws', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-loop-'))
    const link = join(dir, 'cycle')
    try {
      symlinkSync('cycle', link)
      expect(resolveMaybeRealpath(join(link, 'missing.txt'))).toContain('missing')
    } catch (e) {
      if (process.platform === 'win32') {
        /* symlink may require privilege */
      } else {
        throw e
      }
    }
    rmSync(dir, { recursive: true, force: true })
  })

  it('falls back when realpathSync throws on an existing path', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-rp-'))
    const file = join(dir, 'a.txt')
    writeFileSync(file, 'x')
    expect(
      resolveMaybeRealpath(file, {
        realpathFn: () => {
          throw Object.assign(new Error('ELOOP'), { code: 'ELOOP' })
        }
      })
    ).toContain('a.txt')
    rmSync(dir, { recursive: true, force: true })
  })

  it('treats dangling symlinks as their outside target', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-dangle-'))
    const media = join(dir, 'media')
    mkdirSync(media)
    const link = join(media, 'out.zip')
    const outside = join(dir, 'missing-outside.zip')
    try {
      symlinkSync(outside, link)
      expect(() => assertPathInsideRoot(media, link)).toThrow(/pathOutsideDataDir/)
      expect(resolveMaybeRealpath(link)).toBe(resolveMaybeRealpath(outside))
    } catch (e) {
      if ((e as { message?: string }).message?.includes('pathOutsideDataDir')) {
        /* expected */
      } else if (process.platform === 'win32') {
        /* symlink may require privilege */
      } else {
        throw e
      }
    }
    rmSync(dir, { recursive: true, force: true })
  })

  it('ensureJailedSubdir creates inside root and rejects escapes', () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-ens-'))
    const created = ensureJailedSubdir(dir, 'exports')
    expect(isPathInsideRoot(dir, created)).toBe(true)
    expect(() => ensureJailedSubdir(dir, '..')).toThrow(/pathOutsideDataDir/)
    expect(() => ensureJailedSubdir(dir, '')).toThrow(/pathOutsideDataDir/)
    const outside = join(tmpdir(), `idm-ens-out-${Date.now()}`)
    try {
      symlinkSync(outside, join(dir, 'bad-exports'))
      expect(() => ensureJailedSubdir(dir, 'bad-exports')).toThrow(
        /pathOutsideDataDir/
      )
    } catch (e) {
      if ((e as { message?: string }).message?.includes('pathOutsideDataDir')) {
        /* expected */
      } else if (process.platform === 'win32') {
        /* symlink may require privilege */
      } else {
        throw e
      }
    }
    expect(resolveMaybeRealpath(join(dir, 'nope.txt'), { depth: 33 })).toContain(
      'nope'
    )
    rmSync(dir, { recursive: true, force: true })
  })
})
