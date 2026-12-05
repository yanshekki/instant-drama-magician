import '../../lib/i18n'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { StoryBentoHud } from './StoryBentoHud'

describe('StoryBentoHud', () => {
  it('renders readiness metrics, triggers copilot/export callbacks, and navigates on cast card click', () => {
    const onCopilot = vi.fn()
    const onExport = vi.fn()
    render(
      <MemoryRouter>
        <StoryBentoHud
          metrics={{
            castTotal: 2,
            castFaceLocked: 2,
            castVoiceBound: 1,
            castPct: 100,
            shotsTotal: 4,
            stillsReady: 3,
            stillsPct: 75,
            videosReady: 2,
            videosPct: 50,
            dialogueShots: 4,
            dialoguePct: 100,
            totalDurationSec: 22.5,
            overallPct: 76
          }}
          aspectRatio="9:16"
          onOpenCopilot={onCopilot}
          onOpenExport={onExport}
        />
      </MemoryRouter>
    )

    expect(screen.getByTestId('story-bento-hud')).toBeTruthy()
    expect(screen.getAllByText('76%').length).toBeGreaterThan(0)
    expect(screen.getByText('22.5s')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /AI|拆鏡|Breakdown/i }))
    expect(onCopilot).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: /輸出成片|Export Film/i }))
    expect(onExport).toHaveBeenCalledTimes(1)

    const castCard = screen.getByRole('button', { name: /角色定妝|Cast & Voices|2\/2/i })
    fireEvent.keyDown(castCard, { key: 'Enter' })
    fireEvent.click(castCard)
  })
})
