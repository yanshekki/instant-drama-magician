/**
 * Pure Story Production Readiness metrics for the Bento HUD.
 */
import { readCharacterVoiceProfile } from './characterVoice'

export interface StoryReadinessMetrics {
  castTotal: number
  castFaceLocked: number
  castVoiceBound: number
  castPct: number
  shotsTotal: number
  stillsReady: number
  stillsPct: number
  videosReady: number
  videosPct: number
  dialogueShots: number
  dialoguePct: number
  totalDurationSec: number
  overallPct: number
}

function pct(done: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(100, Math.round((done / total) * 100))
}

export function computeStoryReadiness(params: {
  characters: ReadonlyArray<{
    id: string
    refImagePath?: string | null
    refSheetPath?: string | null
    profileJson?: string | null
  }>
  entries: ReadonlyArray<{
    id: string
    startTime: number
    endTime: number
    dialogue?: string | null
    mediaPath?: string | null
    mediaStatus?: string | null
  }>
  stillPaths?: Record<string, string | null | undefined>
}): StoryReadinessMetrics {
  const castTotal = params.characters.length
  const castFaceLocked = params.characters.filter((c) =>
    Boolean(c.refImagePath?.trim() || c.refSheetPath?.trim())
  ).length
  const castVoiceBound = params.characters.filter(
    (c) => readCharacterVoiceProfile(c.profileJson) !== null
  ).length
  const castPct = pct(castFaceLocked, castTotal)

  const shotsTotal = params.entries.length
  let stillsReady = 0
  let videosReady = 0
  let dialogueShots = 0
  let totalDurationSec = 0

  for (const e of params.entries) {
    const dur = Math.max(0, Number(e.endTime) - Number(e.startTime))
    if (Number.isFinite(dur)) totalDurationSec += dur
    const hasVideo =
      e.mediaStatus === 'READY' && Boolean(e.mediaPath?.trim())
    const hasStill = Boolean(params.stillPaths?.[e.id]?.trim()) || hasVideo
    if (hasStill) stillsReady += 1
    if (hasVideo) videosReady += 1
    if (e.dialogue?.trim()) dialogueShots += 1
  }

  const stillsPct = pct(stillsReady, shotsTotal)
  const videosPct = pct(videosReady, shotsTotal)
  const dialoguePct = pct(dialogueShots, shotsTotal)

  const overallPct =
    shotsTotal === 0 && castTotal === 0
      ? 0
      : Math.round(
          castPct * 0.25 +
            dialoguePct * 0.15 +
            stillsPct * 0.25 +
            videosPct * 0.35
        )

  return {
    castTotal,
    castFaceLocked,
    castVoiceBound,
    castPct,
    shotsTotal,
    stillsReady,
    stillsPct,
    videosReady,
    videosPct,
    dialogueShots,
    dialoguePct,
    totalDurationSec: Math.round(totalDurationSec * 10) / 10,
    overallPct
  }
}
