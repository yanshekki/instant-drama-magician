import '../../../lib/i18n'
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { writeShotStudioMeta } from '../../../domain/cinemaRig'
import { ToastProvider } from '../../context/ToastContext'
import { createMockApi } from '../../../test/mockApi'
import { AnimaticScreeningModal } from './AnimaticScreeningModal'

describe('AnimaticScreeningModal', () => {
  let api: ReturnType<typeof createMockApi>

  beforeEach(() => {
    api = createMockApi()
    api.media.toPreviewUrl = vi.fn().mockResolvedValue({
      url: 'idm-media://local/?p=/tmp/v.mp4',
      filePath: '/tmp/v.mp4'
    })
    ;(window as unknown as { api: unknown }).api = api
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:sfx')
      URL.revokeObjectURL = vi.fn()
    }
    vi.stubGlobal(
      'Audio',
      vi.fn().mockImplementation(() => ({
        play: vi.fn().mockResolvedValue(undefined),
        pause: vi.fn(),
        volume: 1,
        onended: null
      }))
    )
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('covers closed state, video/still/text shots, SFX + TTS triggers, overlays, and auto-advance timer', async () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <ToastProvider>
        <AnimaticScreeningModal
          open={false}
          storyTitle="Closed"
          colorLut="none"
          filmGrain="none"
          characters={[]}
          shots={[]}
          onClose={onClose}
        />
      </ToastProvider>
    )
    expect(screen.queryByTestId('animatic-screening-modal')).toBeNull()

    rerender(
      <ToastProvider>
        <AnimaticScreeningModal
          open={true}
          storyTitle="Neon Rain"
          aspectRatio="9:16"
          colorLut="cyberpunk"
          filmGrain="classic-35mm"
          characters={[{ id: 'c1', name: 'Lin' }]}
          shots={[
            {
              id: 'e1',
              startTime: 0,
              endTime: 1.6,
              dialogue: '不要動！',
              characterId: 'c1',
              mediaStatus: 'READY',
              mediaPath: '/tmp/v.mp4',
              beatContentJson: writeShotStudioMeta(null, {
                cinemaRig: {
                  body: 'arri-alexa',
                  focalMm: 85,
                  aperture: 'f/1.4',
                  motion: 'crash-zoom'
                },
                sfxCueId: 'sub-boom'
              })
            },
            {
              id: 'e2',
              startTime: 1.6,
              endTime: 3.2,
              dialogue: '真相只有一個。',
              stillPath: '/tmp/s2.png',
              characterId: 'c1'
            },
            {
              id: 'e3',
              startTime: 3.2,
              endTime: 4.8,
              dialogue: ''
            }
          ]}
          onClose={onClose}
        />
      </ToastProvider>
    )

    expect(screen.getByTestId('animatic-screening-modal')).toBeTruthy()
    expect(screen.getByTestId('safezone-916-overlay')).toBeTruthy()

    await waitFor(() =>
      expect(api.media.previewTts).toHaveBeenCalled()
    )

    // Toggle safe-zone, rule of thirds, scope bars, and voice mute
    fireEvent.click(screen.getByTestId('toggle-safezone-916'))
    fireEvent.click(screen.getByTestId('toggle-thirds-grid'))
    expect(screen.getByTestId('thirds-grid-overlay')).toBeTruthy()
    fireEvent.click(screen.getByTestId('toggle-scope-bars'))
    fireEvent.click(screen.getByRole('button', { name: /配音開/i }))

    // Pause, jump to #02 (still) and #03 (fallback text), then restart
    fireEvent.click(screen.getByRole('button', { name: /Pause|暫停/i }))
    fireEvent.click(screen.getByRole('button', { name: '#02' }))
    fireEvent.click(screen.getByRole('button', { name: '#03' }))
    fireEvent.click(screen.getByRole('button', { name: /Restart|從頭/i }))

    // Auto-advance with fake timers
    vi.useFakeTimers()
    rerender(
      <ToastProvider>
        <AnimaticScreeningModal
          open={true}
          storyTitle="Timer Test"
          aspectRatio="16:9"
          colorLut="none"
          filmGrain="subtle"
          characters={[]}
          shots={[
            { id: 't1', startTime: 0, endTime: 1.5, dialogue: '' },
            { id: 't2', startTime: 1.5, endTime: 3.0, dialogue: '' }
          ]}
          onClose={onClose}
        />
      </ToastProvider>
    )
    act(() => {
      vi.advanceTimersByTime(1600)
    })
    act(() => {
      vi.advanceTimersByTime(1600)
    })
  })
})
