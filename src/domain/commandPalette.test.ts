import { describe, expect, it } from 'vitest'
import {
  filterCommandPaletteItems,
  scoreCommandMatch,
  type CommandPaletteItem
} from './commandPalette'

describe('commandPalette domain', () => {
  const items: CommandPaletteItem[] = [
    {
      id: 'nav-storyboard',
      category: 'navigation',
      title: '前往分鏡故事板',
      subtitle: '/storyboard',
      keywords: 'storyboard grid shots 分鏡'
    },
    {
      id: 'act-copilot',
      category: 'action',
      title: '開啟 AI 導演助手',
      keywords: 'copilot breakdown script 拆鏡'
    },
    {
      id: 'prov-gemini',
      category: 'provider',
      title: '切換模型：Google Gemini',
      keywords: 'llm gemini flash pro'
    }
  ]

  it('scores exact, prefix, substring, multi-token, subsequence, and non-matches', () => {
    expect(scoreCommandMatch(items[0]!, '')).toBe(1)
    expect(scoreCommandMatch(items[0]!, '前往分鏡故事板')).toBe(120)
    expect(scoreCommandMatch(items[0]!, '前往分鏡')).toBe(100)
    expect(scoreCommandMatch(items[0]!, '故事板')).toBe(80)
    expect(scoreCommandMatch(items[2]!, 'gemini flash')).toBe(60)
    expect(scoreCommandMatch(items[0]!, 'stbd')).toBe(25)
    expect(scoreCommandMatch(items[0]!, 'zzzznotfound')).toBe(0)
  })

  it('filters and ranks command palette items cleanly', () => {
    expect(filterCommandPaletteItems(items, '', 2)).toHaveLength(2)
    const res = filterCommandPaletteItems(items, 'copilot')
    expect(res).toHaveLength(1)
    expect(res[0]?.id).toBe('act-copilot')
  })
})
