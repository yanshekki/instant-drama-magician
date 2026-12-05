import '../../lib/i18n'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '../../test/renderWithProviders'
import { createMockApi } from '../../test/mockApi'
import { CommandPalette } from './CommandPalette'

describe('CommandPalette', () => {
  let api: ReturnType<typeof createMockApi>

  beforeEach(() => {
    api = createMockApi()
    api.stories.list = vi.fn().mockResolvedValue([
      { id: 's1', title: 'Midnight Express', status: 'DRAFT' }
    ])
    ;(window as unknown as { api: unknown }).api = api
  })

  it('filters commands, navigates via keyboard, executes actions/themes/stories, and closes on Escape', async () => {
    const onClose = vi.fn()
    const onOpenCopilot = vi.fn()

    const { rerender } = await renderWithProviders(
      <CommandPalette
        open={false}
        onClose={onClose}
        onOpenCopilot={onOpenCopilot}
      />
    )
    expect(screen.queryByRole('dialog')).toBeNull()

    rerender(
      <CommandPalette
        open={true}
        onClose={onClose}
        onOpenCopilot={onOpenCopilot}
      />
    )

    const input = screen.getByPlaceholderText(/搜尋頁面|Jump to page/i)
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onOpenCopilot).toHaveBeenCalledTimes(1)

    // Navigation item
    fireEvent.change(input, { target: { value: 'Storyboard Grid' } })
    const sbOpt = await screen.findByRole('option', { name: /Go to Storyboard Grid/i })
    fireEvent.mouseEnter(sbOpt)
    fireEvent.click(sbOpt)

    // 9:16 + 16:9 aspect actions
    fireEvent.change(input, { target: { value: '9:16' } })
    fireEvent.click(await screen.findByRole('option', { name: /9:16/i }))
    await waitFor(() =>
      expect(api.settings.set).toHaveBeenCalledWith({ aspectRatio: '9:16' })
    )

    fireEvent.change(input, { target: { value: '16:9' } })
    fireEvent.click(await screen.findByRole('option', { name: /16:9/i }))
    await waitFor(() =>
      expect(api.settings.set).toHaveBeenCalledWith({ aspectRatio: '16:9' })
    )

    // Dark + Light theme actions
    fireEvent.change(input, { target: { value: 'Obsidian' } })
    fireEvent.click(await screen.findByRole('option', { name: /Obsidian|Dark/i }))
    fireEvent.change(input, { target: { value: 'Editorial Light' } })
    fireEvent.click(await screen.findByRole('option', { name: /Editorial|Light/i }))

    // Story switch command
    await waitFor(() => {
      fireEvent.change(input, { target: { value: 'Midnight Express' } })
      expect(screen.getByRole('option', { name: /Midnight Express/i })).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('option', { name: /Midnight Express/i }))

    // Provider preset
    fireEvent.change(input, { target: { value: 'Gemini' } })
    fireEvent.click(await screen.findByRole('option', { name: /Gemini/i }))
    await waitFor(() =>
      expect(api.ai.applyLlmPreset).toHaveBeenCalledWith('gemini')
    )

    // Empty state
    fireEvent.change(input, { target: { value: 'zzzz_no_match_999' } })
    expect(screen.getByText(/No matching|找不到/i)).toBeTruthy()

    // Escape closes
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })
})
