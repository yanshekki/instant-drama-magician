import { describe, expect, it } from 'vitest'
import {
  SLASH_HELPER_CATALOG,
  buildComposerRefTags,
  buildOneJobPerRefBlock,
  extractTrailingSlashQuery,
  filterSlashHelpers,
  formatRefTagInstruction,
  formatSectionRefRoleLine,
  inferSectionRefRole,
  insertHelperIntoPrompt,
  pickSlashInsertText
} from './composerHelpers'

describe('composerHelpers (M1 @Image role tags + M2 / slash helpers)', () => {
  it('infers explicit ref roles across entity types and explicit overrides', () => {
    expect(inferSectionRefRole({ refRole: 'spatial' })).toBe('spatial')
    expect(inferSectionRefRole({ refRole: 'motion' })).toBe('motion')
    expect(inferSectionRefRole({ refRole: 'style' })).toBe('style')
    expect(inferSectionRefRole({ entityType: 'continuity' })).toBe('continuity')
    expect(inferSectionRefRole({ entityType: 'scene' })).toBe('spatial')
    expect(inferSectionRefRole({ entityType: 'spatial' })).toBe('spatial')
    expect(inferSectionRefRole({ entityType: 'action' })).toBe('motion')
    expect(inferSectionRefRole({ entityType: 'art' })).toBe('style')
    expect(inferSectionRefRole({ entityType: 'character' })).toBe('identity')
  })

  it('builds ordered @Image1..@ImageN tags only for included image sections', () => {
    const tags = buildComposerRefTags(
      [
        {
          id: 'c1',
          title: 'Courier',
          imagePath: '/a.png',
          include: true,
          entityType: 'character'
        },
        {
          id: 'skip-off',
          title: 'Off',
          imagePath: '/b.png',
          include: false,
          entityType: 'prop'
        },
        {
          id: 'text-only',
          title: 'Script',
          imagePath: null,
          include: true,
          entityType: 'story'
        },
        {
          id: 's1',
          title: '   ',
          imagePath: '/c.png',
          include: true,
          entityType: 'scene'
        }
      ],
      's1'
    )

    expect(tags).toEqual([
      {
        tag: '@Image1',
        refNumber: 1,
        sectionId: 'c1',
        title: 'Courier',
        role: 'identity',
        isEditBase: false
      },
      {
        tag: '@Image2',
        refNumber: 2,
        sectionId: 's1',
        title: 'Ref 2',
        role: 'spatial',
        isEditBase: true
      }
    ])
  })

  it('formats one-job-per-tag directives in English and Traditional Chinese', () => {
    const roles = [
      'identity',
      'spatial',
      'motion',
      'continuity',
      'style'
    ] as const
    for (const role of roles) {
      const en = formatRefTagInstruction(
        { tag: '@Image1', title: 'Hero', role },
        'en'
      )
      const zh = formatRefTagInstruction(
        { tag: '@Image1', title: '主角', role },
        'zh-HK'
      )
      expect(en).toContain('@Image1')
      expect(zh).toContain('@Image1')
      expect(en).not.toBe(zh)
    }

    expect(buildOneJobPerRefBlock([], 'en')).toBe('')
    const block = buildOneJobPerRefBlock(
      [
        { tag: '@Image1', title: 'Hero', role: 'identity' },
        { tag: '@Image2', title: 'Alley', role: 'spatial' }
      ],
      'en'
    )
    expect(block.split('\n')).toHaveLength(2)

    const line = formatSectionRefRoleLine(
      3,
      { title: '', entityType: 'continuity' },
      'zh-HK'
    )
    expect(line).toContain('@Image3')
    expect(line).toContain('Ref 3')
  })

  it('filters slash helper items by category, query, and image/video priority', () => {
    expect(SLASH_HELPER_CATALOG.length).toBeGreaterThanOrEqual(12)
    const allVideo = filterSlashHelpers({ mode: 'video' })
    expect(allVideo[0]?.category).toBe('camera')

    const allImage = filterSlashHelpers({ mode: 'image' })
    expect(allImage[0]?.category).toBe('palette')

    const voiceOnly = filterSlashHelpers({ category: 'voice', query: '/mouth' })
    expect(voiceOnly.some((x) => x.id === 'vox-listener-still')).toBe(true)

    const item = SLASH_HELPER_CATALOG[0]!
    expect(pickSlashInsertText(item, 'en')).toBe(item.insertEn)
    expect(pickSlashInsertText(item, 'zh-HK')).toBe(item.insertZhHk)
  })

  it('detects trailing slash query and inserts helper text cleanly', () => {
    expect(extractTrailingSlashQuery('Shot 1 /push')).toBe('push')
    expect(extractTrailingSlashQuery('/orbit')).toBe('orbit')
    expect(extractTrailingSlashQuery('https://example.com/path')).toBeNull()
    expect(extractTrailingSlashQuery('Plain sentence')).toBeNull()

    expect(insertHelperIntoPrompt('', '   ')).toBe('')
    expect(insertHelperIntoPrompt('/pu', 'Slow push in.')).toBe('Slow push in.')
    expect(insertHelperIntoPrompt('Shot 1. /orb', 'Smooth orbit.')).toBe(
      'Shot 1.\nSmooth orbit.'
    )
    expect(insertHelperIntoPrompt('Line 1\n', 'Line 2')).toBe('Line 1\nLine 2')
  })
})
