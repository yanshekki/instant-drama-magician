import '../../../lib/i18n'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ToastProvider } from '../../context/ToastContext'
import { createMockApi } from '../../../test/mockApi'
import { TakeCompareModal } from './TakeCompareModal'

describe('TakeCompareModal', () => {
  let api: ReturnType<typeof createMockApi>

  beforeEach(() => {
    api = createMockApi()
    api.timeline.listTakes = vi.fn().mockResolvedValue({
      entryId: 'e1',
      activePath: '/media/e1_tk2.mp4',
      takes: [
        {
          id: 'tk2',
          path: '/media/e1_tk2.mp4',
          provider: 'kling',
          model: 'kling-v4',
          createdAt: '2026-06-02T00:00:00.000Z'
        },
        {
          id: 'tk1',
          path: '/media/e1_tk1.mp4',
          provider: 'seedance',
          model: 'seedance-2.5',
          createdAt: '2026-06-01T00:00:00.000Z'
        }
      ]
    })
    api.timeline.selectTake = vi.fn().mockResolvedValue({
      ok: true,
      entryId: 'e1',
      activePath: '/media/e1_tk1.mp4',
      takes: [
        {
          id: 'tk2',
          path: '/media/e1_tk2.mp4',
          provider: 'kling',
          createdAt: '2026-06-02T00:00:00.000Z'
        },
        {
          id: 'tk1',
          path: '/media/e1_tk1.mp4',
          provider: 'seedance',
          createdAt: '2026-06-01T00:00:00.000Z'
        }
      ]
    })
    api.timeline.deleteTake = vi.fn().mockResolvedValue({
      ok: true,
      entryId: 'e1',
      removedPath: '/media/e1_tk2.mp4',
      activePath: '/media/e1_tk1.mp4',
      takes: [
        {
          id: 'tk1',
          path: '/media/e1_tk1.mp4',
          provider: 'seedance',
          createdAt: '2026-06-01T00:00:00.000Z'
        }
      ]
    })
    api.media.toPreviewUrl = vi.fn().mockImplementation(async (p: string) => ({
      url: `idm-media://local/?p=${encodeURIComponent(p)}`,
      filePath: p
    }))
    ;(window as unknown as { api: unknown }).api = api
    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined)
  })

  it('handles closed, empty, error, A/B compare, sync play, pin, and delete states', async () => {
    const onClose = vi.fn()
    const onChanged = vi.fn()

    const { rerender } = render(
      <ToastProvider>
        <TakeCompareModal
          open={false}
          storyId="s1"
          entryId="e1"
          shotLabel="Shot #1"
          onClose={onClose}
          onChanged={onChanged}
        />
      </ToastProvider>
    )
    expect(screen.queryByRole('dialog')).toBeNull()

    // Empty takes state
    api.timeline.listTakes = vi
      .fn()
      .mockResolvedValueOnce({ entryId: 'e1', activePath: null, takes: [] })
    rerender(
      <ToastProvider>
        <TakeCompareModal
          open={true}
          storyId="s1"
          entryId="e1"
          shotLabel="Shot #1"
          onClose={onClose}
          onChanged={onChanged}
        />
      </ToastProvider>
    )
    await waitFor(() =>
      expect(screen.getByText(/No generated video takes|尚未有已生成/i)).toBeTruthy()
    )

    // Populated state
    api.timeline.listTakes = vi.fn().mockResolvedValue({
      entryId: 'e1',
      activePath: '/media/e1_tk2.mp4',
      takes: [
        {
          id: 'tk2',
          path: '/media/e1_tk2.mp4',
          provider: 'kling',
          model: 'kling-v4',
          createdAt: '2026-06-02T00:00:00.000Z'
        },
        {
          id: 'tk1',
          path: '/media/e1_tk1.mp4',
          provider: 'seedance',
          model: 'seedance-2.5',
          createdAt: '2026-06-01T00:00:00.000Z'
        }
      ]
    })
    rerender(
      <ToastProvider>
        <TakeCompareModal
          open={true}
          storyId="s1"
          entryId="e2"
          shotLabel="Shot #2"
          onClose={onClose}
          onChanged={onChanged}
        />
      </ToastProvider>
    )

    await waitFor(() => expect(screen.getByLabelText('Slot A')).toBeTruthy())

    fireEvent.change(screen.getByLabelText('Slot A'), {
      target: { value: 'tk1' }
    })

    fireEvent.click(screen.getByRole('button', { name: /同步重播|Sync Replay/i }))
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()

    // Pin error then success
    api.timeline.selectTake = vi
      .fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValueOnce({
        ok: true,
        entryId: 'e2',
        activePath: '/media/e1_tk1.mp4',
        takes: [
          {
            id: 'tk2',
            path: '/media/e1_tk2.mp4',
            createdAt: '2026-06-02T00:00:00.000Z'
          },
          {
            id: 'tk1',
            path: '/media/e1_tk1.mp4',
            createdAt: '2026-06-01T00:00:00.000Z'
          }
        ]
      })
    await waitFor(() =>
      expect(
        (
          screen.getAllByRole('button', {
            name: /設為採用|Pin as Active/i
          })[0] as HTMLButtonElement
        ).disabled
      ).toBe(false)
    )
    fireEvent.click(screen.getAllByRole('button', { name: /設為採用|Pin as Active/i })[0]!)
    await waitFor(() =>
      expect(
        (
          screen.getAllByRole('button', {
            name: /設為採用|Pin as Active/i
          })[0] as HTMLButtonElement
        ).disabled
      ).toBe(false)
    )
    fireEvent.click(screen.getAllByRole('button', { name: /設為採用|Pin as Active/i })[0]!)
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1))

    // Delete error then success
    api.timeline.deleteTake = vi
      .fn()
      .mockRejectedValueOnce(new Error('del fail'))
      .mockResolvedValueOnce({
        ok: true,
        entryId: 'e2',
        removedPath: '/media/e1_tk2.mp4',
        activePath: '/media/e1_tk1.mp4',
        takes: [
          {
            id: 'tk1',
            path: '/media/e1_tk1.mp4',
            createdAt: '2026-06-01T00:00:00.000Z'
          }
        ]
      })
    fireEvent.click(screen.getAllByRole('button', { name: /刪除|Delete/i })[0]!)
    await waitFor(() =>
      expect(
        (screen.getAllByRole('button', { name: /刪除|Delete/i })[0] as HTMLButtonElement)
          .disabled
      ).toBe(false)
    )
    fireEvent.click(screen.getAllByRole('button', { name: /刪除|Delete/i })[0]!)
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(2))

    fireEvent.click(screen.getByRole('button', { name: /關閉|Close/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('handles listTakes error and missing preview URL fallback gracefully', async () => {
    api.timeline.listTakes = vi
      .fn()
      .mockRejectedValueOnce(new Error('net'))
      .mockResolvedValue({
        entryId: 'e10',
        activePath: '/media/missing.mp4',
        takes: [
          {
            id: 'tk_missing',
            path: '/media/missing.mp4',
            createdAt: '2026-06-03T00:00:00.000Z'
          }
        ]
      })
    api.media.toPreviewUrl = vi.fn().mockRejectedValue(new Error('404'))
    const { rerender } = render(
      <ToastProvider>
        <TakeCompareModal
          open={true}
          storyId="s1"
          entryId="e9"
          shotLabel="Shot #9"
          onClose={() => undefined}
        />
      </ToastProvider>
    )
    await waitFor(() => expect(api.timeline.listTakes).toHaveBeenCalledTimes(1))

    rerender(
      <ToastProvider>
        <TakeCompareModal
          open={true}
          storyId="s1"
          entryId="e10"
          shotLabel="Shot #10"
          onClose={() => undefined}
        />
      </ToastProvider>
    )
    await waitFor(() =>
      expect(
        screen.getAllByText(/載入預覽中|Loading preview/i).length
      ).toBeGreaterThan(0)
    )
  })
})
