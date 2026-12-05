import '../../lib/i18n'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '../../test/renderWithProviders'
import { createMockApi } from '../../test/mockApi'

vi.mock('../components/timeline/KonvaTimeline', () => ({
  KonvaTimeline: () => null
}))

import { StoryboardPage } from './StoryboardPage'

describe('StoryboardPage (Studio Pro v2.1.0)', () => {
  let api: ReturnType<typeof createMockApi>

  beforeEach(() => {
    api = createMockApi()
    ;(window as unknown as { api: unknown }).api = api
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

  it('shows empty state when no story exists and opens AI Director Copilot', async () => {
    api.stories.list = vi.fn().mockResolvedValue([])
    await renderWithProviders(<StoryboardPage />, { route: '/storyboard' })

    await waitFor(() =>
      expect(screen.getAllByText(/導演助手|Copilot/i).length).toBeGreaterThan(0)
    )
    fireEvent.click(screen.getAllByRole('button', { name: /導演助手|Copilot/i })[0]!)
    expect(screen.getByRole('dialog')).toBeTruthy()
  })

  it('renders Studio Pro LUT strip, Pacing Curve, Cinema Rig modal, Screening Room, and Pitch Deck', async () => {
    api.stories.list = vi.fn().mockResolvedValue([
      { id: 's1', title: 'Neon Detective', status: 'DRAFT' }
    ])
    api.stories.get = vi.fn().mockResolvedValue({
      id: 's1',
      title: 'Neon Detective',
      status: 'DRAFT',
      styleNote: 'Noir'
    })
    api.stories.listCast = vi.fn().mockResolvedValue({
      characters: [{ id: 'c1', name: '阿琳', refImagePath: '/c1.png' }],
      scenes: [{ id: 'sc1', sceneNumber: 1, title: '雨夜街角', description: 'Neon' }],
      props: [{ id: 'p1', name: '懷錶', description: 'Watch' }],
      actions: []
    })
    api.timeline.list = vi.fn().mockResolvedValue([
      {
        id: 'e1',
        storyId: 's1',
        order: 0,
        startTime: 0,
        endTime: 5,
        dialogue: '你終於來了。',
        characterId: 'c1',
        sceneId: 'sc1',
        propId: 'p1',
        mediaStatus: 'READY',
        mediaPath: '/clips/e1.mp4'
      },
      {
        id: 'e2',
        storyId: 's1',
        order: 1,
        startTime: 5,
        endTime: 10,
        dialogue: '把信交出來！',
        characterId: 'c1',
        sceneId: 'sc1',
        propId: null,
        mediaStatus: 'EMPTY',
        mediaPath: null
      }
    ])

    await renderWithProviders(<StoryboardPage />, { route: '/storyboard' })

    await waitFor(() =>
      expect(screen.getByTestId('storyboard-grid')).toBeTruthy()
    )
    expect(screen.getByTestId('story-bento-hud')).toBeTruthy()
    expect(screen.getByTestId('cinema-lut-strip')).toBeTruthy()
    expect(screen.getByTestId('pacing-curve-panel')).toBeTruthy()

    // Switch LUT
    fireEvent.click(screen.getByTestId('lut-chip-cyberpunk'))

    // Open Cinema Rig modal on Shot #1 & save
    fireEvent.click(screen.getByTestId('open-rig-1'))
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy())
    fireEvent.click(
      screen.getByRole('button', { name: /鎖定此鏡|Lock Shot Camera Rig/i })
    )
    await waitFor(() => expect(api.timeline.update).toHaveBeenCalled())

    // Open Screening Room & close
    fireEvent.click(screen.getByRole('button', { name: /試片室預演|Screening/i }))
    await waitFor(() =>
      expect(screen.getByTestId('animatic-screening-modal')).toBeTruthy()
    )
    fireEvent.click(screen.getByRole('button', { name: /關閉|Close/i }))

    // Open Pitch Deck modal
    fireEvent.click(screen.getByRole('button', { name: /招商提案書|Pitch Deck/i }))
    await waitFor(() =>
      expect(screen.getByTestId('pitch-deck-modal')).toBeTruthy()
    )
  })
})
