/**
 * Non-destructive Multi-Take Vault for timeline video clips.
 * Stored as a JSON sidecar per entry (`{storyId}/clips/{entryId}_takes.json`)
 * with versioned MP4 files (`{entryId}_{takeId}.mp4`) so regenerating a shot
 * never overwrites or loses earlier takes.
 */

export interface ClipTake {
  id: string
  path: string
  provider?: string
  model?: string
  durationSec?: number
  createdAt: string
  label?: string
}

export function newClipTakeId(): string {
  return `tk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function parseClipTakes(
  json?: string | null,
  legacy?: { mediaPath?: string | null }
): ClipTake[] {
  const items: ClipTake[] = []
  const seen = new Set<string>()
  if (json?.trim()) {
    try {
      const arr = JSON.parse(json) as unknown
      if (Array.isArray(arr)) {
        for (const raw of arr) {
          if (!raw || typeof raw !== 'object') continue
          const o = raw as Record<string, unknown>
          const path = typeof o.path === 'string' ? o.path.trim() : ''
          if (!path || seen.has(path)) continue
          seen.add(path)
          items.push({
            id:
              typeof o.id === 'string' && o.id.trim()
                ? o.id.trim()
                : `legacy_${items.length}`,
            path,
            ...(typeof o.provider === 'string' && o.provider.trim()
              ? { provider: o.provider.trim() }
              : {}),
            ...(typeof o.model === 'string' && o.model.trim()
              ? { model: o.model.trim() }
              : {}),
            ...(typeof o.durationSec === 'number' &&
            Number.isFinite(o.durationSec) &&
            o.durationSec > 0
              ? { durationSec: Math.round(o.durationSec * 10) / 10 }
              : {}),
            createdAt:
              typeof o.createdAt === 'string' && o.createdAt.trim()
                ? o.createdAt.trim()
                : new Date(0).toISOString(),
            ...(typeof o.label === 'string' && o.label.trim()
              ? { label: o.label.trim() }
              : {})
          })
        }
      }
    } catch {
      /* ignore corrupt sidecar */
    }
  }
  const legacyPath = legacy?.mediaPath?.trim()
  if (legacyPath && !seen.has(legacyPath)) {
    items.push({
      id: 'legacy_primary',
      path: legacyPath,
      createdAt: new Date(0).toISOString()
    })
  }
  return items
}

export function serializeClipTakes(items: ClipTake[]): string {
  return JSON.stringify(items)
}

export function prependClipTake(
  items: ClipTake[],
  next: ClipTake
): ClipTake[] {
  const rest = items.filter((t) => t.path !== next.path && t.id !== next.id)
  return [next, ...rest]
}

export function removeClipTakeById(
  items: ClipTake[],
  takeId: string
): { next: ClipTake[]; removed: ClipTake | null } {
  const target = items.find((t) => t.id === takeId) ?? null
  if (!target) return { next: items, removed: null }
  return {
    next: items.filter((t) => t.id !== takeId),
    removed: target
  }
}

export function pickActiveClipTakePath(
  items: ClipTake[],
  preferred?: string | null
): string | null {
  if (items.length === 0) return null
  const pref = preferred?.trim()
  if (pref && items.some((t) => t.path === pref)) return pref
  return items[0]!.path
}
