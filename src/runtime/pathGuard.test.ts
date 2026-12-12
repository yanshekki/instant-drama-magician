import { describe, expect, it, afterEach } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import {
  jailClientPath,
  jailClientPathOptional,
  jailHttpPath
} from './pathGuard'
import type { HandlerHost } from './HandlerHost'

describe('pathGuard', () => {
  let dir: string | undefined

  afterEach(() => {
    if (dir) {
      rmSync(dir, { recursive: true, force: true })
      dir = undefined
    }
  })

  function makeHost(transport: HandlerHost['transport']): HandlerHost {
    dir = mkdtempSync(join(tmpdir(), 'idm-pg-'))
    const mediaRoot = join(dir, 'media')
    mkdirSync(mediaRoot, { recursive: true })
    writeFileSync(join(mediaRoot, 'clip.mp4'), 'x')
    writeFileSync(join(dir, 'settings.json'), '{}')
    return {
      mode: 'headless',
      transport,
      userData: dir,
      mediaRoot,
      appVersion: '1',
      isPackaged: false,
      platform: 'linux',
      getPrisma: () => ({}) as never,
      settingsStore: {} as never,
      activity: {} as never,
      dialog: {} as never,
      shell: {} as never,
      getMainWindow: () => null
    }
  }

  it('leaves CLI paths unjailed', () => {
    const host = makeHost('cli')
    expect(jailClientPath(host, '/etc/passwd')).toBe('/etc/passwd')
    expect(jailHttpPath(host, '/etc/passwd')).toBe('/etc/passwd')
    expect(jailClientPathOptional(host, '  ')).toBe('')
    expect(jailClientPathOptional(host, null)).toBe('')
    expect(jailClientPathOptional(host, '/etc/passwd')).toBe('/etc/passwd')
  })

  it('jails desktop client paths under userData / media', () => {
    const host = makeHost('desktop')
    const inside = join(host.mediaRoot, 'clip.mp4')
    expect(jailClientPath(host, inside)).toBeTruthy()
    expect(jailClientPathOptional(host, inside)).toBeTruthy()
    expect(() => jailClientPath(host, '/etc/passwd')).toThrow(/pathOutsideDataDir/)
    expect(jailHttpPath(host, '/etc/passwd')).toBe('/etc/passwd')
  })

  it('jails HTTP shell paths', () => {
    const host = makeHost('http')
    const inside = join(host.userData, 'settings.json')
    expect(jailHttpPath(host, inside)).toBeTruthy()
    expect(() => jailHttpPath(host, '/etc/passwd')).toThrow(/pathOutsideDataDir/)
  })
})
