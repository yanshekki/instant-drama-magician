import { describe, expect, it } from 'vitest'
import { writeCharacterVoiceProfile } from './characterVoice'
import { computeStoryReadiness } from './storyReadiness'

describe('computeStoryReadiness', () => {
  it('returns zero metrics for an empty story', () => {
    expect(computeStoryReadiness({ characters: [], entries: [] })).toEqual({
      castTotal: 0,
      castFaceLocked: 0,
      castVoiceBound: 0,
      castPct: 0,
      shotsTotal: 0,
      stillsReady: 0,
      stillsPct: 0,
      videosReady: 0,
      videosPct: 0,
      dialogueShots: 0,
      dialoguePct: 0,
      totalDurationSec: 0,
      overallPct: 0
    })
  })

  it('computes cast face-lock, voice binding, stills, videos, dialogue, and total duration', () => {
    const m = computeStoryReadiness({
      characters: [
        {
          id: 'c1',
          refImagePath: '/chars/c1.png',
          profileJson: writeCharacterVoiceProfile(null, {
            provider: 'openai',
            voiceId: 'nova'
          })
        },
        {
          id: 'c2',
          refImagePath: null,
          refSheetPath: null,
          profileJson: null
        }
      ],
      entries: [
        {
          id: 'e1',
          startTime: 0,
          endTime: 5.5,
          dialogue: '你好',
          mediaPath: '/clips/e1.mp4',
          mediaStatus: 'READY'
        },
        {
          id: 'e2',
          startTime: 5.5,
          endTime: 11,
          dialogue: '',
          mediaPath: null,
          mediaStatus: 'EMPTY'
        }
      ],
      stillPaths: { e2: '/clips/e2_still.png' }
    })

    expect(m.castFaceLocked).toBe(1)
    expect(m.castVoiceBound).toBe(1)
    expect(m.castPct).toBe(50)
    expect(m.stillsReady).toBe(2)
    expect(m.stillsPct).toBe(100)
    expect(m.videosReady).toBe(1)
    expect(m.videosPct).toBe(50)
    expect(m.dialogueShots).toBe(1)
    expect(m.dialoguePct).toBe(50)
    expect(m.totalDurationSec).toBe(11)
    expect(m.overallPct).toBeGreaterThan(50)
  })
})
