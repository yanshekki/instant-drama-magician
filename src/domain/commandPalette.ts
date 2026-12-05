/**
 * Pure fuzzy command catalog & scorer for the Global ⌘K Command Palette.
 */

export type CommandCategory =
  | 'navigation'
  | 'action'
  | 'story'
  | 'provider'

export interface CommandPaletteItem {
  id: string
  category: CommandCategory
  title: string
  subtitle?: string
  keywords?: string
  shortcut?: string
  icon?: string
}

/**
 * Case-insensitive token + subsequence fuzzy match score (>0 means match).
 */
export function scoreCommandMatch(
  item: CommandPaletteItem,
  rawQuery: string
): number {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return 1

  const hayTitle = item.title.toLowerCase()
  const haySub = (item.subtitle ?? '').toLowerCase()
  const hayKw = (item.keywords ?? '').toLowerCase()
  const combined = `${hayTitle} ${haySub} ${hayKw}`

  if (hayTitle === q) return 120
  if (hayTitle.startsWith(q)) return 100
  if (hayTitle.includes(q)) return 80

  const tokens = q.split(/\s+/).filter(Boolean)
  if (tokens.length > 0 && tokens.every((tk) => combined.includes(tk))) {
    return 60
  }

  // Subsequence match on title + keywords (e.g. "sb" -> "storyboard")
  let qi = 0
  for (let i = 0; i < combined.length && qi < q.length; i++) {
    if (combined[i] === q[qi]) qi += 1
  }
  if (qi === q.length) return 25

  return 0
}

export function filterCommandPaletteItems<T extends CommandPaletteItem>(
  items: readonly T[],
  query: string,
  limit = 24
): T[] {
  const trimmed = query.trim()
  if (!trimmed) {
    return items.slice(0, limit)
  }
  return items
    .map((item) => ({ item, score: scoreCommandMatch(item, trimmed) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.item)
}
