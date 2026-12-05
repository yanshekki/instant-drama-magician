import { describe, expect, it } from 'vitest'
import { writeShotStudioMeta } from './cinemaRig'
import {
  SFX_CUE_IDS,
  analyzeStoryPacing,
  isSfxCueId,
  scoreShotTension,
  synthesizeSfxWavBytes
} from './pacingAndSfx'

describe('pacingAndSfx domain', () => {
  it('scores shot tension and analyzes Golden 3-Seconds hook + cliffhanger arc', () => {
    expect(analyzeStoryPacing([]).verdict).toBe('empty')

    const calmMeta = writeShotStudioMeta(null, {
      cinemaRig: {
        body: 'arri-alexa',
        focalMm: 50,
        aperture: 'f/2.8',
        motion: 'static'
      }
    })
    const weakHook = analyzeStoryPacing([
      {
        id: 'e1',
        startTime: 0,
        endTime: 8,
        dialogue: '今天天氣不錯。',
        beatContentJson: calmMeta
      },
      {
        id: 'e2',
        startTime: 8,
        endTime: 13,
        dialogue: '真相是什麼？！',
        beatContentJson: writeShotStudioMeta(null, {
          sfxCueId: 'sub-boom',
          cinemaRig: {
            body: 'arri-alexa',
            focalMm: 85,
            aperture: 'f/1.4',
            motion: 'crash-zoom'
          }
        })
      }
    ])
    expect(weakHook.verdict).toBe('needs-hook')
    expect(weakHook.peakShotNumber).toBe(2)

    const strong = analyzeStoryPacing([
      {
        id: 'e1',
        startTime: 0,
        endTime: 3,
        dialogue: '快逃！炸彈正在倒數！',
        beatContentJson: writeShotStudioMeta(null, {
          sfxCueId: 'heartbeat',
          cinemaRig: {
            body: 'kodak-35mm',
            focalMm: 24,
            aperture: 'f/2.0',
            motion: 'handheld'
          }
        })
      },
      {
        id: 'e2',
        startTime: 3,
        endTime: 7,
        dialogue: '誰在門後？',
        beatContentJson: writeShotStudioMeta(null, { tensionOverride: 92 })
      }
    ])
    expect(strong.hookScore).toBeGreaterThanOrEqual(75)
    expect(strong.cliffhangerScore).toBe(92)
    expect(strong.verdict).toBe('strong')

    const midOnly = analyzeStoryPacing([
      {
        id: 'e1',
        startTime: 0,
        endTime: 3,
        dialogue: '你好',
        beatContentJson: writeShotStudioMeta(null, { tensionOverride: 62 })
      }
    ])
    expect(midOnly.verdict).toBe('needs-climax')
    expect(scoreShotTension({ startTime: 0, endTime: 4 }).tension).toBeGreaterThan(0)
  })

  it('synthesizes valid RIFF WAVE PCM audio bytes for all 6 cinema SFX cues', () => {
    for (const id of SFX_CUE_IDS) {
      expect(isSfxCueId(id)).toBe(true)
      const bytes = synthesizeSfxWavBytes(id, 0.5, 8000)
      expect(bytes.byteLength).toBe(44 + 4000 * 2)
      const header = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!)
      expect(header).toBe('RIFF')
    }
    expect(isSfxCueId('unknown')).toBe(false)
  })
})
