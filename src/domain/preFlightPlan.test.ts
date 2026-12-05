import { describe, expect, it } from 'vitest'
import {
  estimateDialogueSeconds,
  summarizeTimelinePreFlight
} from './preFlightPlan'

describe('preFlightPlan', () => {
  it('estimates natural speaking duration for empty, CJK, and English lines', () => {
    expect(estimateDialogueSeconds(null)).toBe(0)
    expect(estimateDialogueSeconds('   [whisper]   ')).toBe(0)
    expect(estimateDialogueSeconds('沈執一：山下有事等住我。')).toBeGreaterThan(1.5)
    expect(
      estimateDialogueSeconds('Courier: [urgent] You came back for the brass key.')
    ).toBeGreaterThan(2.5)
  })

  it('summarizes pending clip seconds and flags overpaced clips', () => {
    const summary = summarizeTimelinePreFlight([
      {
        order: 1,
        startTime: 6,
        endTime: 12,
        mediaStatus: 'PENDING',
        dialogue:
          '沈執一：呢段對白故意寫到非常非常之長，六秒鐘之內絕對講唔晒咁多句台詞同埋呼吸停頓位，一定要提醒導演拆段或者精簡！'
      },
      {
        order: 0,
        startTime: 0,
        endTime: 6,
        mediaStatus: 'READY',
        dialogue: '沈執一：行啦。'
      },
      {
        order: 2,
        startTime: 12,
        endTime: 22,
        mediaStatus: 'FAILED',
        dialogue: null
      }
    ])

    expect(summary).toEqual({
      totalClips: 3,
      readyClips: 1,
      pendingClips: 2,
      pendingVideoSeconds: 16,
      overpacedClipNumbers: [2]
    })
  })
})
