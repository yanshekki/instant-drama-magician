/**
 * 100% lines for electron/main/pureHelpers.ts
 */
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { join } from 'path'
import { mkdtempSync, writeFileSync, rmSync, mkdirSync, existsSync } from 'fs'
import { tmpdir } from 'os'

const mkdirThrow = vi.hoisted(() => ({ v: false }))
const execThrow = vi.hoisted(() => ({ gtk: true, desktop: true }))

vi.mock('child_process', () => ({
  execFileSync: vi.fn((cmd: string) => {
    if (cmd === 'gtk-update-icon-cache' && execThrow.gtk) {
      throw new Error('no gtk')
    }
    if (cmd === 'update-desktop-database' && execThrow.desktop) {
      throw new Error('no desktop db')
    }
    return Buffer.alloc(0)
  })
}))

vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>()
  return {
    ...actual,
    mkdirSync: (p: string, o?: object) => {
      if (mkdirThrow.v) throw new Error('mkdir deny')
      return actual.mkdirSync(p, o as never)
    }
  }
})

import {
  ensureDataRoot,
  ensureDirsNonFatal,
  resolveAppIconPathFrom,
  collectAllowedMediaRoots,
  installLinuxDesktopIconPure,
  applyWindowIconPure,
  applyMacDockIconPure,
  resolveScreenshotDefaultDir,
  disconnectPrismaSafe,
  ensureGatewayIfNeeded,
  stopEmbeddedServerSafe,
  fullBackupImportMessage,
  createNativeIconIfPresent,
  reportAppIconPath
} from './pureHelpers'

describe('pureHelpers', () => {
  let dir: string
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'idm-ph-'))
    mkdirThrow.v = false
    execThrow.gtk = true
    execThrow.desktop = true
  })
  afterEach(() => {
    mkdirThrow.v = false
    rmSync(dir, { recursive: true, force: true })
  })

  it('ensureDirsNonFatal success and catch', () => {
    mkdirThrow.v = true
    expect(() => ensureDirsNonFatal([join(dir, 'a')])).not.toThrow()
    mkdirThrow.v = false
    ensureDirsNonFatal([join(dir, 'ok')])
    expect(existsSync(join(dir, 'ok'))).toBe(true)
  })

  it('ensureDataRoot creates or throws a SQLite-path error', () => {
    ensureDataRoot(join(dir, 'root'))
    expect(existsSync(join(dir, 'root'))).toBe(true)
    mkdirThrow.v = true
    expect(() => ensureDataRoot(join(dir, 'deny'))).toThrow(
      /cannot create data root.*error 14/
    )
    mkdirThrow.v = false
  })

  it('resolveAppIconPathFrom hit and miss', () => {
    expect(resolveAppIconPathFrom(['', join(dir, 'nope.png')])).toBeUndefined()
    const icon = join(dir, 'icon.png')
    writeFileSync(icon, 'x')
    expect(resolveAppIconPathFrom([join(dir, 'miss.png'), icon])).toBe(icon)
  })

  it('collectAllowedMediaRoots all branches', () => {
    const full = collectAllowedMediaRoots({
      mediaRoot: join(dir, 'media'),
      userData: join(dir, 'ud'),
      configHome: join(dir, 'cfg'),
      cwd: dir
    })
    expect(full.length).toBe(4)
    expect(full.every((p) => p.replace(/\\/g, '/').endsWith('/media') || p === join(dir, 'media'))).toBe(
      true
    )
    const bare = collectAllowedMediaRoots({
      mediaRoot: '/m',
      userData: '/u',
      configHome: null,
      cwd: null
    })
    expect(bare).toHaveLength(1)
  })

  it('installLinuxDesktopIconPure happy + optional catches + outer catch', () => {
    const icon = join(dir, 'icon.png')
    writeFileSync(icon, Buffer.alloc(32))
    const home = join(dir, 'home')
    mkdirSync(home, { recursive: true })
    const iconsRoot = join(dir, 'icons')
    mkdirSync(iconsRoot, { recursive: true })
    writeFileSync(join(iconsRoot, '256x256.png'), Buffer.alloc(16))

    installLinuxDesktopIconPure({
      iconPath: icon,
      home,
      appIconName: 'idm-test',
      displayNameEn: 'EN',
      displayNameZh: 'ZH',
      execPath: '/bin/true',
      extraArgs: ['--class=idm-test', 'main'],
      iconsRootCandidates: [iconsRoot],
      cwd: dir,
      resourcesPath: ''
    })
    expect(
      existsSync(
        join(home, '.local', 'share', 'applications', 'idm-test.desktop')
      )
    ).toBe(true)

    // without 256 and without class arg; gtk ok
    execThrow.gtk = false
    execThrow.desktop = false
    installLinuxDesktopIconPure({
      iconPath: icon,
      home: join(dir, 'home2'),
      appIconName: 'idm2',
      displayNameEn: 'E',
      displayNameZh: 'Z',
      execPath: '/bin/true',
      extraArgs: [],
      iconsRootCandidates: [join(dir, 'missing-icons')],
      cwd: dir,
      resourcesPath: ''
    })

    // outer catch via mkdir throw
    mkdirThrow.v = true
    installLinuxDesktopIconPure({
      iconPath: icon,
      home: join(dir, 'home3'),
      appIconName: 'idm3',
      displayNameEn: 'E',
      displayNameZh: 'Z',
      execPath: '/bin/true',
      extraArgs: [],
      iconsRootCandidates: [iconsRoot],
      cwd: dir,
      resourcesPath: ''
    })
    mkdirThrow.v = false
  })

  it('applyWindowIconPure empty, linux, and throw', () => {
    const win = { setIcon: vi.fn() }
    applyWindowIconPure(
      win,
      '/x.png',
      () => ({ isEmpty: () => true }),
      'linux'
    )
    expect(win.setIcon).not.toHaveBeenCalled()

    applyWindowIconPure(
      win,
      '/x.png',
      () => ({ isEmpty: () => false }),
      'linux'
    )
    expect(win.setIcon).toHaveBeenCalledTimes(2)

    win.setIcon.mockImplementation(() => {
      throw new Error('fail')
    })
    expect(() =>
      applyWindowIconPure(
        win,
        '/x.png',
        () => ({ isEmpty: () => false }),
        'darwin'
      )
    ).not.toThrow()

    const dock = { setIcon: vi.fn() }
    applyMacDockIconPure(
      dock,
      '/x.png',
      () => ({ isEmpty: () => false }),
      'linux'
    )
    expect(dock.setIcon).not.toHaveBeenCalled()
    applyMacDockIconPure(
      undefined,
      '/x.png',
      () => ({ isEmpty: () => false }),
      'darwin'
    )
    applyMacDockIconPure(
      dock,
      '/x.png',
      () => ({ isEmpty: () => true }),
      'darwin'
    )
    expect(dock.setIcon).not.toHaveBeenCalled()
    applyMacDockIconPure(
      dock,
      '/x.png',
      () => ({ isEmpty: () => false }),
      'darwin'
    )
    expect(dock.setIcon).toHaveBeenCalledTimes(1)
    dock.setIcon.mockImplementation(() => {
      throw new Error('dock fail')
    })
    expect(() =>
      applyMacDockIconPure(
        dock,
        '/x.png',
        () => ({ isEmpty: () => false }),
        'darwin'
      )
    ).not.toThrow()
  })

  it('resolveScreenshotDefaultDir / disconnectPrismaSafe / ensureGatewayIfNeeded', async () => {
    const {
      resolveScreenshotDefaultDir,
      disconnectPrismaSafe,
      ensureGatewayIfNeeded
    } = await import('./pureHelpers')

    expect(
      resolveScreenshotDefaultDir({
        pictures: '/pics',
        desktop: '/desk',
        userData: '/ud',
        exists: (p) => p === '/pics'
      })
    ).toBe('/pics')
    expect(
      resolveScreenshotDefaultDir({
        pictures: '/pics',
        desktop: '/desk',
        userData: '/ud',
        exists: () => false
      })
    ).toBe('/desk')
    expect(
      resolveScreenshotDefaultDir({
        pictures: '/pics',
        desktop: '/desk',
        userData: '/ud',
        exists: () => {
          throw new Error('x')
        }
      })
    ).toBe('/ud')

    expect(await disconnectPrismaSafe(null)).toBeNull()
    expect(
      await disconnectPrismaSafe({
        $disconnect: async () => undefined
      })
    ).toBeNull()
    expect(
      await disconnectPrismaSafe({
        $disconnect: async () => {
          throw new Error('disc')
        }
      })
    ).toBeNull()

    await ensureGatewayIfNeeded(null)
    const invoke = vi.fn(async () => ({}))
    await ensureGatewayIfNeeded({
      settingsStore: {
        load: () => ({
          llmProvider: 'openai',
          imageProvider: 'openai',
          videoProvider: 'openai'
        })
      },
      invoke
    })
    expect(invoke).not.toHaveBeenCalled()
    await ensureGatewayIfNeeded({
      settingsStore: {
        load: () => ({
          llmProvider: 'openai',
          imageProvider: 'openai',
          videoProvider: 'grok-gateway'
        })
      },
      invoke
    })
    expect(invoke).toHaveBeenCalledWith('gateway:ensure')
    await ensureGatewayIfNeeded({
      settingsStore: {
        load: () => ({
          llmProvider: 'grok-gateway',
          imageProvider: 'grok-gateway',
          videoProvider: 'grok-gateway'
        })
      },
      invoke: async () => {
        throw new Error('gw down')
      }
    })
    await stopEmbeddedServerSafe(async () => undefined)
    await stopEmbeddedServerSafe(async () => {
      throw new Error('stop fail')
    })

    expect(fullBackupImportMessage('en', true)).toMatch(/then restart\.$/)
    expect(fullBackupImportMessage('en', false)).toMatch(/this computer/)
    expect(fullBackupImportMessage('zh-HK', true)).toMatch(/重新啟動/)
    expect(fullBackupImportMessage('zh-HK', false)).toMatch(/應用程式/)
    expect(fullBackupImportMessage('ja', false)).toMatch(/再起動/)
    expect(fullBackupImportMessage('ja', false)).not.toMatch(/This will replace/)

    expect(
      createNativeIconIfPresent(undefined, () => true, () => 'i')
    ).toBeUndefined()
    expect(
      createNativeIconIfPresent('/x.png', () => false, () => 'i')
    ).toBeUndefined()
    expect(
      createNativeIconIfPresent('/x.png', () => true, () => 'icon')
    ).toBe('icon')

    const log = vi.fn()
    const warn = vi.fn()
    reportAppIconPath('/a.png', log, warn)
    expect(log).toHaveBeenCalled()
    reportAppIconPath(undefined, log, warn)
    expect(warn).toHaveBeenCalled()
  })
})
