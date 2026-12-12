/**
 * Open http(s)/mailto URLs without `cmd /c start` (Windows argument injection).
 */
import { execFile } from 'child_process'
import { promisify } from 'util'

const execFileAsync = promisify(execFile)

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:'])

export function parseOpenExternalUrl(raw: string): URL {
  const href = String(raw || '').trim()
  if (!href) throw new Error('url required')
  const parsed = new URL(href)
  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw new Error(`unsupported protocol ${parsed.protocol}`)
  }
  return parsed
}

export async function openExternalUrlSafe(
  raw: string,
  opts?: {
    platform?: NodeJS.Platform
    execFile?: typeof execFileAsync
  }
): Promise<void> {
  const parsed = parseOpenExternalUrl(raw)
  const href = parsed.href
  const platform = opts?.platform ?? process.platform
  const exec = opts?.execFile ?? execFileAsync
  if (platform === 'darwin') {
    await exec('open', [href])
    return
  }
  if (platform === 'win32') {
    await exec('rundll32.exe', ['url.dll,FileProtocolHandler', href])
    return
  }
  await exec('xdg-open', [href])
}

export async function openPathSafe(
  filePath: string,
  opts?: {
    platform?: NodeJS.Platform
    execFile?: typeof execFileAsync
  }
): Promise<void> {
  const p = String(filePath || '')
  if (!p) throw new Error('path required')
  const platform = opts?.platform ?? process.platform
  const exec = opts?.execFile ?? execFileAsync
  if (platform === 'darwin') {
    await exec('open', [p])
    return
  }
  if (platform === 'win32') {
    await exec('explorer.exe', [p])
    return
  }
  await exec('xdg-open', [p])
}
