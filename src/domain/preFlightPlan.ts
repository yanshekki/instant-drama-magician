/**
 * Pre-Flight Production Summary & Dialogue Pacing Validator
 * (inspired by ai9app-media-agent-skill `ai-drama-and-characters.md` §2, §5, §8).
 *
 * Checks clip queue workload and warns when spoken dialogue is too dense
 * for a clip's duration before spending API calls / credits.
 */
import type { TimelineEntry } from '../types/domain'
import { snapVideoSeconds } from './videoDuration'

export interface TimelinePreFlightSummary {
  totalClips: number
  readyClips: number
  pendingClips: number
  pendingVideoSeconds: number
  /** 1-based clip indices whose spoken dialogue exceeds natural speaking pace */
  overpacedClipNumbers: number[]
}

/**
 * Estimate spoken duration in seconds for mixed CJK + Latin dialogue:
 *  - CJK characters: ~3.8 chars / sec natural dramatic delivery
 *  - Space-delimited words: ~2.6 words / sec natural dramatic delivery
 */
export function estimateDialogueSeconds(rawDialogue: string | null | undefined): number {
  const clean = (rawDialogue ?? '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/^[^:：]{1,16}[:：]\s*/gm, '')
    .trim()
  if (!clean) return 0

  const cjkMatches = clean.match(/[\u3400-\u9fff\uf900-\ufaff]/g)
  const cjkCount = cjkMatches ? cjkMatches.length : 0
  const latinPart = clean
    .replace(/[\u3400-\u9fff\uf900-\ufaff]/g, ' ')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .trim()
  const wordCount = latinPart ? latinPart.split(/\s+/).length : 0

  return Number((cjkCount / 3.8 + wordCount / 2.6).toFixed(1))
}

export function summarizeTimelinePreFlight(
  entries: ReadonlyArray<
    Pick<
      TimelineEntry,
      'startTime' | 'endTime' | 'dialogue' | 'mediaStatus' | 'order'
    >
  >
): TimelinePreFlightSummary {
  const sorted = [...entries].sort((a, b) => a.order - b.order)
  let readyClips = 0
  let pendingClips = 0
  let pendingVideoSeconds = 0
  const overpacedClipNumbers: number[] = []

  sorted.forEach((entry, idx) => {
    const rawDur = Math.max(1, entry.endTime - entry.startTime)
    const clipSec = snapVideoSeconds(rawDur)
    if (entry.mediaStatus === 'READY') {
      readyClips += 1
    } else {
      pendingClips += 1
      pendingVideoSeconds += clipSec
    }
    const spokenSec = estimateDialogueSeconds(entry.dialogue)
    // Leave ~0.8s breathing room for reaction beat in dramatic shots
    if (spokenSec > clipSec - 0.5) {
      overpacedClipNumbers.push(idx + 1)
    }
  })

  return {
    totalClips: sorted.length,
    readyClips,
    pendingClips,
    pendingVideoSeconds,
    overpacedClipNumbers
  }
}
