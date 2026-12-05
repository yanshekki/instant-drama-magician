import '../../../lib/i18n'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { PitchDeckModal } from './PitchDeckModal'

describe('PitchDeckModal', () => {
  it('renders pitch deck preview and downloads standalone HTML file', () => {
    const onClose = vi.fn()
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:pitch')
      URL.revokeObjectURL = vi.fn()
    }
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined)

    render(
      <PitchDeckModal
        open={true}
        onClose={onClose}
        data={{
          storyTitle: 'Midnight Express',
          styleNote: 'Noir thriller',
          aspectRatio: '9:16',
          colorLut: 'teal-orange',
          totalDurationSec: 10,
          characters: [{ name: 'Lin', description: 'Detective' }],
          scenes: [{ sceneNumber: 1, title: 'Station', description: 'Platform' }],
          shots: [
            {
              startTime: 0,
              endTime: 5,
              characterName: 'Lin',
              sceneTitle: 'Station',
              dialogue: 'All aboard!'
            }
          ]
        }}
      />
    )

    expect(screen.getByTestId('pitch-deck-modal')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /HTML/i }))
    expect(clickSpy).toHaveBeenCalledTimes(1)
    clickSpy.mockRestore()
  })
})
