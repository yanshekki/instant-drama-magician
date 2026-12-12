import {
  assertPathInsideAny,
  shouldJailClientPaths
} from '../domain/pathJail'
import type { HandlerHost } from './HandlerHost'

export function jailClientPath(host: HandlerHost, filePath: string): string {
  if (!shouldJailClientPaths(host.transport)) return filePath
  return assertPathInsideAny([host.userData, host.mediaRoot], filePath)
}

export function jailClientPathOptional(
  host: HandlerHost,
  filePath: string | undefined | null
): string {
  const p = (filePath || '').trim()
  if (!p) return ''
  return jailClientPath(host, p)
}

/** Shell reveal/open on desktop may target a user-chosen export path. */
export function jailHttpPath(host: HandlerHost, filePath: string): string {
  if (host.transport !== 'http') return filePath
  return jailClientPath(host, filePath)
}
