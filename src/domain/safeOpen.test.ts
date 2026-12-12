import { describe, expect, it, vi } from 'vitest'
import { openExternalUrlSafe, openPathSafe, parseOpenExternalUrl } from './safeOpen'

describe('safeOpen', () => {
  it('allows http(s)/mailto only', () => {
    expect(parseOpenExternalUrl('https://example.com/a').protocol).toBe('https:')
    expect(parseOpenExternalUrl('mailto:a@b.c').protocol).toBe('mailto:')
    expect(() => parseOpenExternalUrl('file:///etc/passwd')).toThrow(/unsupported/)
    expect(() => parseOpenExternalUrl('')).toThrow()
  })

  it('uses rundll32 on Windows instead of cmd /c start', async () => {
    const execFile = vi.fn().mockResolvedValue({ stdout: '', stderr: '' })
    await openExternalUrlSafe('https://accounts.x.ai', {
      platform: 'win32',
      execFile: execFile as never
    })
    expect(execFile).toHaveBeenCalledWith('rundll32.exe', [
      'url.dll,FileProtocolHandler',
      'https://accounts.x.ai/'
    ])
    await openPathSafe('C:\\media\\a.mp4', {
      platform: 'win32',
      execFile: execFile as never
    })
    expect(execFile).toHaveBeenCalledWith('explorer.exe', ['C:\\media\\a.mp4'])
  })

  it('uses open / xdg-open on unix', async () => {
    const execFile = vi.fn().mockResolvedValue({ stdout: '', stderr: '' })
    await openExternalUrlSafe('https://x.ai', {
      platform: 'darwin',
      execFile: execFile as never
    })
    expect(execFile.mock.calls[0][0]).toBe('open')
    await openExternalUrlSafe('https://x.ai', {
      platform: 'linux',
      execFile: execFile as never
    })
    expect(execFile.mock.calls.at(-1)?.[0]).toBe('xdg-open')
    await openPathSafe('/tmp/a.mp4', {
      platform: 'linux',
      execFile: execFile as never
    })
    expect(execFile.mock.calls.at(-1)?.[0]).toBe('xdg-open')
    await expect(openPathSafe('', { execFile: execFile as never })).rejects.toThrow(
      /path required/
    )
  })
})
