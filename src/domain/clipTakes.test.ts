import { describe, expect, it } from 'vitest'
import {
  newClipTakeId,
  parseClipTakes,
  pickActiveClipTakePath,
  prependClipTake,
  removeClipTakeById,
  serializeClipTakes
} from './clipTakes'

describe('clipTakes domain', () => {
  it('generates unique tk_ ids', () => {
    const a = newClipTakeId()
    const b = newClipTakeId()
    expect(a).toMatch(/^tk_/)
    expect(a).not.toBe(b)
  })

  it('parses valid, partial, corrupt, and legacy takes safely', () => {
    expect(parseClipTakes(null)).toEqual([])
    expect(parseClipTakes('{bad')).toEqual([])
    expect(parseClipTakes('{}')).toEqual([])

    const raw = JSON.stringify([
      null,
      { path: '   ' },
      {
        id: 'tk_1',
        path: '/media/s1/clips/e1_tk1.mp4',
        provider: 'seedance',
        model: 'seedance-2.5',
        durationSec: 6.04,
        createdAt: '2026-05-01T00:00:00.000Z',
        label: 'Hero Take'
      },
      // duplicate path ignored
      { id: 'tk_dup', path: '/media/s1/clips/e1_tk1.mp4' },
      // missing id/createdAt defaults
      { path: '/media/s1/clips/e1_tk0.mp4' }
    ])
    const parsed = parseClipTakes(raw, {
      mediaPath: '/media/s1/clips/e1.mp4'
    })
    expect(parsed).toHaveLength(3)
    expect(parsed[0]).toEqual({
      id: 'tk_1',
      path: '/media/s1/clips/e1_tk1.mp4',
      provider: 'seedance',
      model: 'seedance-2.5',
      durationSec: 6,
      createdAt: '2026-05-01T00:00:00.000Z',
      label: 'Hero Take'
    })
    expect(parsed[1]?.id).toBe('legacy_1')
    expect(parsed[2]?.id).toBe('legacy_primary')
  })

  it('prepends, removes, serializes, and picks active take path', () => {
    const base = parseClipTakes(null, { mediaPath: '/m/old.mp4' })
    const added = prependClipTake(base, {
      id: 'tk_new',
      path: '/m/new.mp4',
      provider: 'kling',
      createdAt: '2026-06-01T00:00:00.000Z'
    })
    expect(added.map((t) => t.id)).toEqual(['tk_new', 'legacy_primary'])
    expect(parseClipTakes(serializeClipTakes(added))).toHaveLength(2)

    expect(pickActiveClipTakePath([], '/m/old.mp4')).toBeNull()
    expect(pickActiveClipTakePath(added, '/m/old.mp4')).toBe('/m/old.mp4')
    expect(pickActiveClipTakePath(added, '/m/missing.mp4')).toBe('/m/new.mp4')

    const miss = removeClipTakeById(added, 'nope')
    expect(miss.removed).toBeNull()
    expect(miss.next).toHaveLength(2)

    const hit = removeClipTakeById(added, 'tk_new')
    expect(hit.removed?.path).toBe('/m/new.mp4')
    expect(hit.next.map((t) => t.id)).toEqual(['legacy_primary'])
  })
})
