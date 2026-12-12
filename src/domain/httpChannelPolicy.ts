/**
 * HTTP `/api/invoke` channel policy. Desktop IPC is unchanged.
 */
import { specFor } from '../runtime/channelManifest'
import type { AppSettings } from '../types/settings'

const HTTP_DENY_EXACT = new Set([
  'gateway:openAdmin',
  'app:importFullBackup',
  'media:openClip',
  'webServer:start',
  'webServer:stop',
  'webServer:generateToken',
  'activity:openLogFolder',
  'updates:download',
  'updates:install'
])

const HTTP_DENY_PREFIX = ['shell:', 'desktopNotify:']

const HTTP_SETTINGS_STRIP = new Set([
  'webServerAuthToken',
  'webServerHost',
  'webServerPort',
  'webServerEnabled'
])

export const SETTINGS_SECRET_KEYS = ['webServerAuthToken'] as const

export function isHttpChannelAllowed(channel: string): boolean {
  const ch = String(channel || '')
  if (!ch) return false
  if (HTTP_DENY_EXACT.has(ch)) return false
  if (HTTP_DENY_PREFIX.some((p) => ch.startsWith(p))) return false
  if (specFor(ch).desktopOnly) return false
  return true
}

export function stripHttpSettingsPatch(
  partial: Partial<AppSettings>
): Partial<AppSettings> {
  const out: Partial<AppSettings> = { ...partial }
  for (const key of HTTP_SETTINGS_STRIP) {
    delete (out as Record<string, unknown>)[key]
  }
  return out
}

export function redactSettingsSecrets<T extends Record<string, unknown>>(
  settings: T
): T {
  // Keep provider keys intact so Settings UI can still read/edit them over HTTP.
  // Only hide the LAN bearer — the caller already proved they have it.
  const out: Record<string, unknown> = { ...settings }
  for (const key of SETTINGS_SECRET_KEYS) {
    const v = out[key]
    if (typeof v === 'string') {
      out[key] = v ? '[set]' : ''
    }
  }
  return out as T
}

export function redactWebServerStatus<T extends { authToken?: string }>(
  status: T
): T & { authTokenSet: boolean } {
  return {
    ...status,
    authToken: '',
    authTokenSet: Boolean(status.authToken)
  }
}

export function applyHttpInvokeGuards(
  channel: string,
  args: unknown[]
): unknown[] {
  if (channel === 'settings:set' && args[0] && typeof args[0] === 'object') {
    return [stripHttpSettingsPatch(args[0] as Partial<AppSettings>), ...args.slice(1)]
  }
  if (channel === 'app:exportFullBackup' && args[0] && typeof args[0] === 'object') {
    return [{ ...(args[0] as object), includeSecrets: false }, ...args.slice(1)]
  }
  return args
}

export function redactHttpInvokeResult(channel: string, result: unknown): unknown {
  if (result == null || typeof result !== 'object') return result
  if (channel === 'settings:get' || channel === 'settings:set') {
    return redactSettingsSecrets(result as Record<string, unknown>)
  }
  if (channel === 'webServer:status') {
    return redactWebServerStatus(result as { authToken?: string })
  }
  if (channel === 'webServer:generateToken') {
    const r = result as { token?: string; settings?: Record<string, unknown> }
    return {
      ...r,
      token: r.token ? '[set]' : '',
      settings: r.settings ? redactSettingsSecrets(r.settings) : r.settings
    }
  }
  return result
}
