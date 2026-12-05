import { describe, expect, it } from 'vitest'
import { writeShotStudioMeta } from './cinemaRig'
import { buildPitchDeckHtml } from './pitchDeckHtml'

describe('buildPitchDeckHtml', () => {
  it('renders standalone HTML pitch deck with swatches, escaped HTML, cast, scenes, and optical shot table', () => {
    const html = buildPitchDeckHtml({
      storyTitle: 'Neon <Rain>',
      styleNote: 'Cyberpunk detective thriller',
      aspectRatio: '9:16',
      colorLut: 'cyberpunk',
      totalDurationSec: 12.5,
      characters: [
        { name: '阿琳', description: '女偵探', costume: '深藍風衣' }
      ],
      scenes: [
        { sceneNumber: 1, title: '鐘錶店', description: '深夜霓虹反光' }
      ],
      shots: [
        {
          startTime: 0,
          endTime: 5,
          characterName: '阿琳',
          sceneTitle: '鐘錶店',
          dialogue: '「不要動！」',
          beatContentJson: writeShotStudioMeta(null, {
            cinemaRig: {
              body: 'arri-alexa',
              focalMm: 85,
              aperture: 'f/1.4',
              motion: 'crash-zoom'
            },
            sfxCueId: 'sub-boom'
          })
        }
      ]
    })

    expect(html).toContain('<!DOCTYPE html>')
    expect(html).toContain('Neon &lt;Rain&gt;')
    expect(html).toContain('85mm · f/1.4 · Crash Zoom')
    expect(html).toContain('#00fed9')
    expect(html).toContain('深藍風衣')

    // Empty cast & scenes fallback
    const emptyHtml = buildPitchDeckHtml({
      storyTitle: 'Minimal',
      aspectRatio: '16:9',
      colorLut: 'none',
      totalDurationSec: 0,
      characters: [],
      scenes: [],
      shots: []
    })
    expect(emptyHtml).toContain('No cast linked yet.')
  })
})
