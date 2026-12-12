import { chmodSync } from 'fs'

export const SETTINGS_FILE_MODE = 0o600

export function chmodPrivateFile(filePath: string): void {
  try {
    chmodSync(filePath, SETTINGS_FILE_MODE)
  } catch {
    /* Windows / not owner */
  }
}

export function isEphemeralGatewayKey(value: string | undefined | null): boolean {
  return Boolean(value?.startsWith('gk_live_'))
}

export function stripEphemeralGatewayKeys<T extends {
  apiKey?: string
  imageApiKey?: string
  videoApiKey?: string
}>(settings: T): T {
  const next = { ...settings }
  if (isEphemeralGatewayKey(next.apiKey)) next.apiKey = ''
  if (isEphemeralGatewayKey(next.imageApiKey)) next.imageApiKey = ''
  if (isEphemeralGatewayKey(next.videoApiKey)) next.videoApiKey = ''
  return next
}

const SECRET_ARG_KEYS = /(?:apiKey|imageApiKey|videoApiKey|webServerAuthToken|token|authToken)$/i

export function redactSensitiveRecord(
  value: unknown,
  depth = 0
): unknown {
  if (depth > 6 || value == null) return value
  if (Array.isArray(value)) {
    return value.map((v) => redactSensitiveRecord(v, depth + 1))
  }
  if (typeof value !== 'object') return value
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === 'string' && v && (SECRET_ARG_KEYS.test(k) || k === 'ttsHttpUrl')) {
      out[k] = k === 'ttsHttpUrl' ? '[set]' : '[redacted]'
    } else {
      out[k] = redactSensitiveRecord(v, depth + 1)
    }
  }
  return out
}

export function summarizeIpcArgs(args: unknown[]): unknown {
  try {
    const raw = JSON.parse(JSON.stringify(args)) as unknown[]
    const redacted = redactSensitiveRecord(raw)
    const s = JSON.stringify(redacted)
    if (s.length > 2000) return { truncated: true, preview: s.slice(0, 2000) }
    return redacted
  } catch {
    return { note: 'unserializable_args' }
  }
}
