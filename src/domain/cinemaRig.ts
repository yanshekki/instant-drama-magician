/**
 * Higgsfield-style Deterministic Cinema Camera Rig, Optical Simulation,
 * SMPTE Timecode formatter, and Non-Destructive Shot Studio Metadata.
 * Stored inside `TimelineEntry.beatContentJson` alongside screenplay units.
 */

export const CAMERA_BODY_IDS = [
  'arri-alexa',
  'kodak-35mm',
  'anamorphic-scope',
  'vintage-vhs'
] as const
export type CameraBodyId = (typeof CAMERA_BODY_IDS)[number]

export const FOCAL_LENGTHS_MM = [16, 24, 35, 50, 85, 135] as const
export type FocalLengthMm = (typeof FOCAL_LENGTHS_MM)[number]

export const APERTURE_STOPS = [
  'f/1.4',
  'f/2.0',
  'f/2.8',
  'f/5.6',
  'f/11'
] as const
export type ApertureStop = (typeof APERTURE_STOPS)[number]

export const CAMERA_MOTION_IDS = [
  'static',
  'dolly-in',
  'crash-zoom',
  'orbit-360',
  'crane-up',
  'handheld',
  'snorricam',
  'whip-pan'
] as const
export type CameraMotionId = (typeof CAMERA_MOTION_IDS)[number]

export interface CinemaRigConfig {
  body: CameraBodyId
  focalMm: FocalLengthMm
  aperture: ApertureStop
  motion: CameraMotionId
}

export interface ShotStudioMeta {
  cinemaRig?: CinemaRigConfig
  sfxCueId?: string
  tensionOverride?: number
}

export const DEFAULT_CINEMA_RIG: CinemaRigConfig = {
  body: 'arri-alexa',
  focalMm: 35,
  aperture: 'f/2.0',
  motion: 'dolly-in'
}

export const CAMERA_BODY_META: Record<
  CameraBodyId,
  { labelKey: string; defaultLabel: string; promptSpec: string }
> = {
  'arri-alexa': {
    labelKey: 'rig.body.arriAlexa',
    defaultLabel: 'ARRI Alexa 35 數位電影機',
    promptSpec:
      'ARRI Alexa 35 digital cinema sensor, wide 17-stop dynamic range, natural roll-off highlights'
  },
  'kodak-35mm': {
    labelKey: 'rig.body.kodak35mm',
    defaultLabel: 'Kodak Vision3 35mm 菲林機',
    promptSpec:
      '35mm Kodak Vision3 500T celluloid film stock, organic fine grain, warm halation'
  },
  'anamorphic-scope': {
    labelKey: 'rig.body.anamorphicScope',
    defaultLabel: 'Cooke 2.39:1 變形寬銀幕鏡頭組',
    promptSpec:
      'Cooke Anamorphic/i 2x cinema glass, oval bokeh, subtle horizontal cyan optical flare'
  },
  'vintage-vhs': {
    labelKey: 'rig.body.vintageVhs',
    defaultLabel: '90s 復古手持 DV / 紀實磁帶',
    promptSpec:
      '1990s MiniDV camcorder aesthetic, raw documentary texture, subtle scanline edge'
  }
}

export const CAMERA_MOTION_META: Record<
  CameraMotionId,
  {
    labelKey: string
    defaultLabel: string
    shortBadge: string
    svgPath: string
    promptSpec: string
  }
> = {
  static: {
    labelKey: 'rig.motion.static',
    defaultLabel: '定鏡鎖定 (Locked Tripod)',
    shortBadge: 'Static',
    svgPath: 'M 24 20 m -5 0 a 5 5 0 1 0 10 0 a 5 5 0 1 0 -10 0',
    promptSpec: 'Locked-off tripod composition, zero camera shake, disciplined framing'
  },
  'dolly-in': {
    labelKey: 'rig.motion.dollyIn',
    defaultLabel: '軌道慢推 (Slow Dolly In)',
    shortBadge: 'Dolly In',
    svgPath: 'M 24 34 L 24 10 M 18 16 L 24 10 L 30 16',
    promptSpec: 'Smooth mechanical dolly push-in along rails toward the subject'
  },
  'crash-zoom': {
    labelKey: 'rig.motion.crashZoom',
    defaultLabel: '急推變焦 (Crash Zoom)',
    shortBadge: 'Crash Zoom',
    svgPath: 'M 10 34 L 24 12 L 38 34 M 24 34 L 24 12',
    promptSpec: 'High-impact dramatic crash zoom snap directly onto subject expression'
  },
  'orbit-360': {
    labelKey: 'rig.motion.orbit360',
    defaultLabel: '環繞運鏡 (Parallax Orbit)',
    shortBadge: 'Orbit',
    svgPath: 'M 10 22 A 14 9 0 1 1 38 22 A 14 9 0 0 1 18 30',
    promptSpec: 'Smooth circular parallax orbit around the hero subject with background motion'
  },
  'crane-up': {
    labelKey: 'rig.motion.craneUp',
    defaultLabel: '搖臂升空 (Jib Crane Up)',
    shortBadge: 'Crane Up',
    svgPath: 'M 14 34 Q 24 26 32 8 M 26 10 L 32 8 L 35 14',
    promptSpec: 'Sweeping cinema crane jib rising upward to reveal spatial scale'
  },
  handheld: {
    labelKey: 'rig.motion.handheld',
    defaultLabel: '紀實手持 (Cinema Handheld)',
    shortBadge: 'Handheld',
    svgPath: 'M 8 22 Q 14 14 20 24 T 32 20 T 40 22',
    promptSpec: 'Intimate organic shoulder-rig handheld micro-movement, visceral immediacy'
  },
  snorricam: {
    labelKey: 'rig.motion.snorricam',
    defaultLabel: '貼臉跟拍 (SnorriCam Rig)',
    shortBadge: 'SnorriCam',
    svgPath: 'M 24 12 L 24 28 M 14 20 L 34 20 M 16 12 L 32 28',
    promptSpec: 'Body-mounted SnorriCam chest rig locked onto actor face while background rushes'
  },
  'whip-pan': {
    labelKey: 'rig.motion.whipPan',
    defaultLabel: '高速甩鏡 (Kinetic Whip Pan)',
    shortBadge: 'Whip Pan',
    svgPath: 'M 8 20 L 40 20 M 33 14 L 40 20 L 33 26',
    promptSpec: 'Fast lateral kinetic whip-pan with natural directional motion blur settling cleanly'
  }
}

export function coerceCameraBody(v: unknown): CameraBodyId {
  return typeof v === 'string' &&
    (CAMERA_BODY_IDS as readonly string[]).includes(v)
    ? (v as CameraBodyId)
    : DEFAULT_CINEMA_RIG.body
}

export function coerceFocalLength(v: unknown): FocalLengthMm {
  const n = typeof v === 'number' ? v : Number(v)
  return (FOCAL_LENGTHS_MM as readonly number[]).includes(n)
    ? (n as FocalLengthMm)
    : DEFAULT_CINEMA_RIG.focalMm
}

export function coerceAperture(v: unknown): ApertureStop {
  return typeof v === 'string' &&
    (APERTURE_STOPS as readonly string[]).includes(v)
    ? (v as ApertureStop)
    : DEFAULT_CINEMA_RIG.aperture
}

export function coerceCameraMotion(v: unknown): CameraMotionId {
  return typeof v === 'string' &&
    (CAMERA_MOTION_IDS as readonly string[]).includes(v)
    ? (v as CameraMotionId)
    : DEFAULT_CINEMA_RIG.motion
}

export function normalizeCinemaRig(raw: unknown): CinemaRigConfig | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const o = raw as Record<string, unknown>
  return {
    body: coerceCameraBody(o.body),
    focalMm: coerceFocalLength(o.focalMm),
    aperture: coerceAperture(o.aperture),
    motion: coerceCameraMotion(o.motion)
  }
}

export function formatCinemaRigBadge(rig: CinemaRigConfig): string {
  const motionBadge = CAMERA_MOTION_META[rig.motion].shortBadge
  return `${rig.focalMm}mm · ${rig.aperture} · ${motionBadge}`
}

export function compileCinemaRigPrompt(rig: CinemaRigConfig): string {
  const body = CAMERA_BODY_META[rig.body].promptSpec
  const motion = CAMERA_MOTION_META[rig.motion].promptSpec
  const dofDesc =
    rig.aperture === 'f/1.4' || rig.aperture === 'f/2.0'
      ? 'shallow depth of field with creamy optical bokeh'
      : rig.aperture === 'f/11'
        ? 'deep focus sharp across foreground and background'
        : 'balanced cinema depth of field'
  const lensDesc =
    rig.focalMm <= 24
      ? `${rig.focalMm}mm wide-angle cinema prime lens, expansive spatial perspective`
      : rig.focalMm >= 85
        ? `${rig.focalMm}mm telephoto portrait prime lens, flattering facial compression`
        : `${rig.focalMm}mm cinema prime lens, natural theatrical framing`
  return `Optical camera rig: ${body}; ${lensDesc} at ${rig.aperture} (${dofDesc}). Camera motion: ${motion}.`
}

/**
 * Format seconds into professional SMPTE timecode `HH:MM:SS:FF` (default 24fps).
 */
export function formatSmpteTimecode(seconds: number, fps = 24): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0
  const safeFps = Math.max(1, Math.round(fps))
  const totalFrames = Math.round(safe * safeFps)
  const ff = totalFrames % safeFps
  const totalSeconds = Math.floor(totalFrames / safeFps)
  const ss = totalSeconds % 60
  const mm = Math.floor(totalSeconds / 60) % 60
  const hh = Math.floor(totalSeconds / 3600)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${pad(hh)}:${pad(mm)}:${pad(ss)}:${pad(ff)}`
}

function parseJsonObject(
  json: string | null | undefined
): Record<string, unknown> {
  if (!json?.trim()) return { version: 1, units: [] }
  try {
    const parsed = JSON.parse(json) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const obj = { ...(parsed as Record<string, unknown>) }
      if (obj.version === undefined) obj.version = 1
      if (!Array.isArray(obj.units)) obj.units = []
      return obj
    }
  } catch {
    /* ignore malformed JSON */
  }
  return { version: 1, units: [] }
}

export function readShotStudioMeta(
  beatContentJson: string | null | undefined
): ShotStudioMeta {
  if (!beatContentJson?.trim()) return {}
  try {
    const parsed = JSON.parse(beatContentJson) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {}
    }
    const o = parsed as Record<string, unknown>
    const cinemaRig = normalizeCinemaRig(o.cinemaRig)
    const sfxCueId =
      typeof o.sfxCueId === 'string' && o.sfxCueId.trim()
        ? o.sfxCueId.trim()
        : undefined
    const tensionOverride =
      typeof o.tensionOverride === 'number' &&
      Number.isFinite(o.tensionOverride)
        ? Math.min(100, Math.max(0, Math.round(o.tensionOverride)))
        : undefined
    return {
      ...(cinemaRig ? { cinemaRig } : {}),
      ...(sfxCueId ? { sfxCueId } : {}),
      ...(tensionOverride !== undefined ? { tensionOverride } : {})
    }
  } catch {
    return {}
  }
}

export function writeShotStudioMeta(
  existingBeatContentJson: string | null | undefined,
  patch: {
    cinemaRig?: CinemaRigConfig | null
    sfxCueId?: string | null
    tensionOverride?: number | null
  }
): string {
  const root = parseJsonObject(existingBeatContentJson)
  if (patch.cinemaRig !== undefined) {
    if (patch.cinemaRig === null) delete root.cinemaRig
    else root.cinemaRig = normalizeCinemaRig(patch.cinemaRig)
  }
  if (patch.sfxCueId !== undefined) {
    if (!patch.sfxCueId?.trim()) delete root.sfxCueId
    else root.sfxCueId = patch.sfxCueId.trim()
  }
  if (patch.tensionOverride !== undefined) {
    if (
      patch.tensionOverride === null ||
      !Number.isFinite(patch.tensionOverride)
    ) {
      delete root.tensionOverride
    } else {
      root.tensionOverride = Math.min(
        100,
        Math.max(0, Math.round(patch.tensionOverride))
      )
    }
  }
  return JSON.stringify(root)
}
