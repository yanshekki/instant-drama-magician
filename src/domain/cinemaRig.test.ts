import { describe, expect, it } from 'vitest'
import {
  APERTURE_STOPS,
  CAMERA_BODY_IDS,
  CAMERA_MOTION_IDS,
  FOCAL_LENGTHS_MM,
  coerceAperture,
  coerceCameraBody,
  coerceCameraMotion,
  coerceFocalLength,
  compileCinemaRigPrompt,
  formatCinemaRigBadge,
  formatSmpteTimecode,
  normalizeCinemaRig,
  readShotStudioMeta,
  writeShotStudioMeta
} from './cinemaRig'
import { parseBeatContent } from './beatContent'

describe('cinemaRig domain', () => {
  it('coerces bodies, focal lengths, apertures, and camera motions safely', () => {
    for (const b of CAMERA_BODY_IDS) expect(coerceCameraBody(b)).toBe(b)
    for (const f of FOCAL_LENGTHS_MM) expect(coerceFocalLength(f)).toBe(f)
    for (const a of APERTURE_STOPS) expect(coerceAperture(a)).toBe(a)
    for (const m of CAMERA_MOTION_IDS) expect(coerceCameraMotion(m)).toBe(m)

    expect(coerceCameraBody('bad')).toBe('arri-alexa')
    expect(coerceFocalLength(999)).toBe(35)
    expect(coerceAperture('f/0.5')).toBe('f/2.0')
    expect(coerceCameraMotion('teleport')).toBe('dolly-in')
    expect(normalizeCinemaRig(null)).toBeUndefined()
    expect(normalizeCinemaRig([])).toBeUndefined()
  })

  it('compiles optical prompt blocks across wide, standard, and telephoto rigs', () => {
    const wide = compileCinemaRigPrompt({
      body: 'anamorphic-scope',
      focalMm: 16,
      aperture: 'f/11',
      motion: 'crane-up'
    })
    expect(wide).toContain('16mm wide-angle')
    expect(wide).toContain('deep focus')
    expect(wide).toContain('Cooke Anamorphic')

    const portrait = compileCinemaRigPrompt({
      body: 'kodak-35mm',
      focalMm: 85,
      aperture: 'f/1.4',
      motion: 'dolly-in'
    })
    expect(portrait).toContain('85mm telephoto portrait')
    expect(portrait).toContain('creamy optical bokeh')
    expect(
      formatCinemaRigBadge({
        body: 'kodak-35mm',
        focalMm: 85,
        aperture: 'f/1.4',
        motion: 'dolly-in'
      })
    ).toBe('85mm · f/1.4 · Dolly In')

    const mid = compileCinemaRigPrompt({
      body: 'vintage-vhs',
      focalMm: 50,
      aperture: 'f/2.8',
      motion: 'handheld'
    })
    expect(mid).toContain('50mm cinema prime')
    expect(mid).toContain('balanced cinema depth of field')
  })

  it('formats SMPTE timecodes accurately', () => {
    expect(formatSmpteTimecode(0)).toBe('00:00:00:00')
    expect(formatSmpteTimecode(-5)).toBe('00:00:00:00')
    expect(formatSmpteTimecode(5.5, 24)).toBe('00:00:05:12')
    expect(formatSmpteTimecode(3661, 25)).toBe('01:01:01:00')
  })

  it('reads and writes shot studio metadata inside beatContentJson without breaking BeatContent units', () => {
    expect(readShotStudioMeta(null)).toEqual({})
    expect(readShotStudioMeta('{bad')).toEqual({})
    expect(readShotStudioMeta('[]')).toEqual({})
    expect(
      readShotStudioMeta(writeShotStudioMeta('{broken', { sfxCueId: 'whoosh' }))
    ).toEqual({ sfxCueId: 'whoosh' })
    expect(
      readShotStudioMeta(writeShotStudioMeta('[]', { sfxCueId: 'heartbeat' }))
    ).toEqual({ sfxCueId: 'heartbeat' })

    const existing = JSON.stringify({
      version: 1,
      mood: 'Tense',
      units: [{ type: 'dialogue', who: 'Lin', line: 'Freeze!' }]
    })
    const updated = writeShotStudioMeta(existing, {
      cinemaRig: {
        body: 'arri-alexa',
        focalMm: 85,
        aperture: 'f/1.4',
        motion: 'crash-zoom'
      },
      sfxCueId: 'rain-storm',
      tensionOverride: 120
    })

    const meta = readShotStudioMeta(updated)
    expect(meta).toEqual({
      cinemaRig: {
        body: 'arri-alexa',
        focalMm: 85,
        aperture: 'f/1.4',
        motion: 'crash-zoom'
      },
      sfxCueId: 'rain-storm',
      tensionOverride: 100
    })

    // Ensure BeatContent parser still extracts dialogue units cleanly!
    const beat = parseBeatContent('', updated)
    expect(beat?.mood).toBe('Tense')
    expect(beat?.units).toHaveLength(1)

    // Clear fields cleanly
    const cleared = writeShotStudioMeta(updated, {
      cinemaRig: null,
      sfxCueId: '',
      tensionOverride: null
    })
    expect(readShotStudioMeta(cleared)).toEqual({})
  })
})
