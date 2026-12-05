/**
 * Short-Drama Golden 3-Seconds Hook & Emotional Tension Curve Analyzer
 * + Zero-Dependency Procedural 16-bit PCM WAV Cinema SFX & Ambience Synthesizer.
 */
import { readShotStudioMeta } from './cinemaRig'

export const SFX_CUE_IDS = [
  'rain-night',
  'sub-boom',
  'heartbeat',
  'whoosh',
  'suspense-riser',
  'cyber-hum'
] as const

export type SfxCueId = (typeof SFX_CUE_IDS)[number]

export interface SfxCueMeta {
  id: SfxCueId
  icon: string
  labelKey: string
  defaultLabel: string
  tensionBoost: number
}

export const SFX_CUE_CATALOG: Record<SfxCueId, SfxCueMeta> = {
  'rain-night': {
    id: 'rain-night',
    icon: '🌧️',
    labelKey: 'sfx.rainNight',
    defaultLabel: '深夜暴雨環境音',
    tensionBoost: 10
  },
  'sub-boom': {
    id: 'sub-boom',
    icon: '⚡',
    labelKey: 'sfx.subBoom',
    defaultLabel: '懸疑重低音衝擊 (Boom)',
    tensionBoost: 24
  },
  heartbeat: {
    id: 'heartbeat',
    icon: '💓',
    labelKey: 'sfx.heartbeat',
    defaultLabel: '緊張雙重怒跳心跳',
    tensionBoost: 20
  },
  whoosh: {
    id: 'whoosh',
    icon: '🌬️',
    labelKey: 'sfx.whoosh',
    defaultLabel: '高速轉場呼嘯 (Whoosh)',
    tensionBoost: 16
  },
  'suspense-riser': {
    id: 'suspense-riser',
    icon: '🔔',
    labelKey: 'sfx.suspenseRiser',
    defaultLabel: '驚悚高頻拉升 (Riser)',
    tensionBoost: 22
  },
  'cyber-hum': {
    id: 'cyber-hum',
    icon: '🌃',
    labelKey: 'sfx.cyberHum',
    defaultLabel: '賽博霓虹電流底噪',
    tensionBoost: 12
  }
}

export function isSfxCueId(v: unknown): v is SfxCueId {
  return typeof v === 'string' && (SFX_CUE_IDS as readonly string[]).includes(v)
}

export interface ShotPacingPoint {
  entryId: string
  shotNumber: number
  startTime: number
  durationSec: number
  tension: number
  sfxCueId?: SfxCueId
}

export interface StoryPacingReport {
  points: ShotPacingPoint[]
  hookScore: number
  cliffhangerScore: number
  peakShotNumber: number | null
  verdict: 'strong' | 'needs-hook' | 'needs-climax' | 'empty'
}

const HIGH_STAKES_RE =
  /[!！?？]|秘密|真相|殺|死|血|誰|快逃|不准|背叛|反轉|警報|爆炸|倒數|槍|刀|驚|betray|kill|secret|blood|run|bomb|gun|shock/i

export function scoreShotTension(entry: {
  dialogue?: string | null
  startTime: number
  endTime: number
  beatContentJson?: string | null
}): { tension: number; sfxCueId?: SfxCueId } {
  const meta = readShotStudioMeta(entry.beatContentJson)
  const sfxCueId = isSfxCueId(meta.sfxCueId) ? meta.sfxCueId : undefined
  if (meta.tensionOverride !== undefined) {
    return { tension: meta.tensionOverride, ...(sfxCueId ? { sfxCueId } : {}) }
  }

  let score = 42
  const dur = Math.max(0.5, Number(entry.endTime) - Number(entry.startTime))
  if (dur <= 3.5) score += 14
  else if (dur <= 5) score += 7

  const text = (entry.dialogue ?? '').trim()
  if (text) {
    score += 8
    if (HIGH_STAKES_RE.test(text)) score += 18
    if (/[!！]{1,}/.test(text)) score += 8
  }

  const motion = meta.cinemaRig?.motion
  if (motion === 'crash-zoom' || motion === 'whip-pan' || motion === 'snorricam') {
    score += 18
  } else if (motion === 'handheld' || motion === 'orbit-360') {
    score += 10
  }

  if (sfxCueId) {
    score += SFX_CUE_CATALOG[sfxCueId].tensionBoost
  }

  return {
    tension: Math.min(98, Math.max(18, Math.round(score))),
    ...(sfxCueId ? { sfxCueId } : {})
  }
}

export function analyzeStoryPacing(
  entries: ReadonlyArray<{
    id: string
    startTime: number
    endTime: number
    dialogue?: string | null
    beatContentJson?: string | null
  }>
): StoryPacingReport {
  if (entries.length === 0) {
    return {
      points: [],
      hookScore: 0,
      cliffhangerScore: 0,
      peakShotNumber: null,
      verdict: 'empty'
    }
  }

  const sorted = [...entries].sort((a, b) => a.startTime - b.startTime)
  const points: ShotPacingPoint[] = sorted.map((e, idx) => {
    const { tension, sfxCueId } = scoreShotTension(e)
    return {
      entryId: e.id,
      shotNumber: idx + 1,
      startTime: e.startTime,
      durationSec: Math.max(0.5, Math.round((e.endTime - e.startTime) * 10) / 10),
      tension,
      ...(sfxCueId ? { sfxCueId } : {})
    }
  })

  // Golden 3-Seconds Hook: first shot (+ second if starting within first 3.5s)
  const hookCandidates = points.filter((p, i) => i === 0 || p.startTime < 3.5)
  const hookScore = Math.round(
    hookCandidates.reduce((acc, p) => acc + p.tension, 0) /
      hookCandidates.length
  )

  const last = points[points.length - 1]!
  const cliffhangerScore = last.tension

  let peak = points[0]!
  for (const p of points) {
    if (p.tension > peak.tension) peak = p
  }

  const verdict: StoryPacingReport['verdict'] =
    hookScore < 60
      ? 'needs-hook'
      : peak.tension < 68
        ? 'needs-climax'
        : 'strong'

  return {
    points,
    hookScore,
    cliffhangerScore,
    peakShotNumber: peak.shotNumber,
    verdict
  }
}

/**
 * Synthesize a 16-bit mono PCM `.wav` byte array (`Uint8Array`) for any built-in
 * Cinema SFX cue. Works identically in Node.js (FFmpeg export) and Browser (`Blob`).
 */
export function synthesizeSfxWavBytes(
  cueId: SfxCueId,
  durationSeconds = 2.5,
  sampleRate = 22050
): Uint8Array {
  const safeDur = Math.min(15, Math.max(0.4, durationSeconds))
  const numSamples = Math.max(1, Math.floor(safeDur * sampleRate))
  const dataSize = numSamples * 2
  const buf = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buf)

  const writeAscii = (offset: number, str: string): void => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  // RIFF WAVE header
  writeAscii(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeAscii(8, 'WAVE')
  writeAscii(12, 'fmt ')
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true) // PCM = 1
  view.setUint16(22, 1, true) // Mono = 1
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true) // byteRate
  view.setUint16(32, 2, true) // blockAlign
  view.setUint16(34, 16, true) // bitsPerSample
  writeAscii(36, 'data')
  view.setUint32(40, dataSize, true)

  // Deterministic PRNG so tests & exports are 100% reproducible
  let seed = 0x9e3779b9
  const rand = (): number => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return (seed / 0xffffffff) * 2 - 1
  }

  let lpState = 0
  let phase = 0
  let phase2 = 0

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate
    const progress = i / numSamples
    const fadeEdge = Math.min(1, t / 0.04, (safeDur - t) / 0.08)
    let sample = 0

    if (cueId === 'rain-night') {
      const white = rand()
      lpState = lpState * 0.84 + white * 0.16
      const droplet = (i % 1900 < 18 ? Math.sin(t * 2600) * 0.18 : 0)
      sample = (lpState * 0.65 + white * 0.09 + droplet) * 0.45
    } else if (cueId === 'sub-boom') {
      const env = Math.exp(-t * 2.4)
      const freq = 34 + 58 * Math.exp(-t * 7.5)
      phase += (2 * Math.PI * freq) / sampleRate
      const rumble = rand() * 0.18 * Math.exp(-t * 5)
      sample = (Math.sin(phase) * 0.82 + Math.sin(phase * 2) * 0.22 + rumble) * env
    } else if (cueId === 'heartbeat') {
      const cycle = t % 0.82
      const lub =
        cycle < 0.14
          ? Math.sin((cycle / 0.14) * Math.PI) * Math.sin(2 * Math.PI * 52 * cycle)
          : 0
      const dub =
        cycle >= 0.2 && cycle < 0.34
          ? Math.sin(((cycle - 0.2) / 0.14) * Math.PI) *
            Math.sin(2 * Math.PI * 43 * (cycle - 0.2)) *
            0.85
          : 0
      sample = (lub + dub) * 0.85
    } else if (cueId === 'whoosh') {
      const env = Math.sin(Math.pow(progress, 0.65) * Math.PI)
      const white = rand()
      const alpha = 0.2 + 0.65 * env
      lpState = lpState * (1 - alpha) + white * alpha
      sample = lpState * env * 0.75
    } else if (cueId === 'suspense-riser') {
      const freq1 = 190 + 420 * Math.pow(progress, 1.7)
      const freq2 = freq1 * 1.498 // tritone suspense interval
      phase += (2 * Math.PI * freq1) / sampleRate
      phase2 += (2 * Math.PI * freq2) / sampleRate
      const env = Math.pow(progress, 1.2) * 0.55
      sample = (Math.sin(phase) * 0.55 + Math.sin(phase2) * 0.45) * env
    } else {
      // cyber-hum
      phase += (2 * Math.PI * 58) / sampleRate
      phase2 += (2 * Math.PI * 116) / sampleRate
      const buzz = Math.sin(phase) * 0.35 + Math.sin(phase2) * 0.2 + rand() * 0.04
      sample = buzz * 0.55
    }

    const clamped = Math.max(-1, Math.min(1, sample * Math.max(0, fadeEdge)))
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true)
  }

  return new Uint8Array(buf)
}
