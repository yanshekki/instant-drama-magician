import '../../../lib/i18n'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { writeShotStudioMeta } from '../../../domain/cinemaRig'
import { analyzeStoryPacing } from '../../../domain/pacingAndSfx'
import { PacingCurvePanel } from './PacingCurvePanel'

describe('PacingCurvePanel', () => {
  let lastAudio: { play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn>; onended: (() => void) | null }

  beforeEach(() => {
    lastAudio = {
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      onended: null
    }
    vi.stubGlobal(
      'Audio',
      vi.fn().mockImplementation(() => lastAudio)
    )
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:sfx')
      URL.revokeObjectURL = vi.fn()
    }
  })

  it('renders all verdict variants, single/multi-point curves, and SFX audition lifecycle', async () => {
    const empty = analyzeStoryPacing([])
    const { rerender } = render(<PacingCurvePanel report={empty} />)
    expect(screen.queryByTestId('pacing-curve-panel')).toBeNull()

    // Single shot needs-climax verdict
    const needsClimax = analyzeStoryPacing([
      {
        id: 'e1',
        startTime: 0,
        endTime: 4,
        dialogue: '你好',
        beatContentJson: writeShotStudioMeta(null, { tensionOverride: 62 })
      }
    ])
    rerender(<PacingCurvePanel report={needsClimax} />)
    expect(screen.getByTestId('pacing-curve-panel')).toBeTruthy()

    // Weak hook verdict
    const needsHook = analyzeStoryPacing([
      {
        id: 'e1',
        startTime: 0,
        endTime: 8,
        dialogue: '平靜',
        beatContentJson: writeShotStudioMeta(null, { tensionOverride: 30 })
      },
      {
        id: 'e2',
        startTime: 8,
        endTime: 12,
        dialogue: '爆發！',
        beatContentJson: writeShotStudioMeta(null, { tensionOverride: 88 })
      }
    ])
    rerender(<PacingCurvePanel report={needsHook} />)

    // Strong verdict + click point + SFX play/end/pause/error
    const onSelect = vi.fn()
    const strong = analyzeStoryPacing([
      {
        id: 'e1',
        startTime: 0,
        endTime: 3,
        dialogue: '快逃！炸彈！',
        beatContentJson: writeShotStudioMeta(null, { tensionOverride: 85 })
      },
      {
        id: 'e2',
        startTime: 3,
        endTime: 7,
        dialogue: '誰在那裡？',
        beatContentJson: writeShotStudioMeta(null, { tensionOverride: 90 })
      }
    ])
    rerender(<PacingCurvePanel report={strong} onSelectShot={onSelect} />)
    fireEvent.click(screen.getByText('#01'))
    expect(onSelect).toHaveBeenCalledWith(1, 'e1')

    const boomBtn = screen.getByTestId('audition-sfx-sub-boom')
    fireEvent.click(boomBtn)
    await waitFor(() => expect(lastAudio.play).toHaveBeenCalledTimes(1))
    // Switch directly to another SFX while playing
    fireEvent.click(screen.getByTestId('audition-sfx-rain-night'))
    await waitFor(() => expect(lastAudio.pause).toHaveBeenCalled())
    lastAudio.onended?.()

    // Toggle off same SFX
    fireEvent.click(boomBtn)
    fireEvent.click(boomBtn)

    // Play error catch branch
    lastAudio.play.mockRejectedValueOnce(new Error('blocked'))
    fireEvent.click(screen.getByTestId('audition-sfx-whoosh'))
  })
})
