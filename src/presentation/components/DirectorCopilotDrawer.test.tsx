import '../../lib/i18n'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ToastProvider } from '../context/ToastContext'
import { createMockApi } from '../../test/mockApi'
import { DirectorCopilotDrawer } from './DirectorCopilotDrawer'

describe('DirectorCopilotDrawer', () => {
  let api: ReturnType<typeof createMockApi>

  beforeEach(() => {
    api = createMockApi()
    api.stories.directorCopilot = vi.fn().mockImplementation(async (payload: { mode: string }) => {
      if (payload.mode === 'revise') {
        return {
          mode: 'revise',
          summary: '已強化特寫鏡頭',
          patches: [
            {
              entryId: 'e1',
              dialogue: '[特寫] 今晚天台見！',
              reason: '提升懸疑感'
            }
          ]
        }
      }
      return {
        mode: 'breakdown',
        plan: {
          title: '雨夜鐘錶店',
          styleNote: 'Neon noir',
          characters: [{ name: '阿琳', description: '女偵探' }],
          scenes: [{ title: '鐘錶店', description: '古董木門' }],
          props: [{ name: '懷錶', description: '倒數計時' }],
          beats: [
            {
              shotTitle: '推門',
              durationSec: 5,
              characterName: '阿琳',
              sceneTitle: '鐘錶店',
              propName: '懷錶',
              camera: 'Close-up',
              dialogue: '誰在那裡？'
            },
            {
              shotTitle: '櫃檯',
              durationSec: 4,
              dialogue: '懷錶正在倒數。'
            }
          ]
        }
      }
    })
    ;(window as unknown as { api: unknown }).api = api
  })

  it('runs breakdown wizard, creates cast/scenes/props/beats, and runs batch shot revision', async () => {
    const onClose = vi.fn()
    const onApplied = vi.fn()

    const { rerender } = render(
      <ToastProvider>
        <DirectorCopilotDrawer
          open={false}
          storyId={null}
          onClose={onClose}
          onApplied={onApplied}
        />
      </ToastProvider>
    )
    expect(screen.queryByRole('dialog')).toBeNull()

    rerender(
      <ToastProvider>
        <DirectorCopilotDrawer
          open={true}
          storyId={null}
          onClose={onClose}
          onApplied={onApplied}
        />
      </ToastProvider>
    )

    // Empty script guard
    fireEvent.click(screen.getByRole('button', { name: /智能拆解|Break Down Episode/i }))

    // Switch engine to Antigravity and back to default, then run with Antigravity
    fireEvent.click(screen.getByRole('button', { name: /Google Antigravity/i }))
    fireEvent.click(screen.getByRole('button', { name: /目前 LLM 通道|Active LLM Channel/i }))
    fireEvent.click(screen.getByRole('button', { name: /Google Antigravity/i }))

    const textarea = screen.getByRole('textbox')
    fireEvent.change(textarea, {
      target: { value: '女偵探阿琳推開古董鐘錶店木門。' }
    })
    fireEvent.click(screen.getByRole('button', { name: /智能拆解|Break Down Episode/i }))

    await waitFor(() =>
      expect(api.stories.directorCopilot).toHaveBeenCalledWith(
        expect.objectContaining({ engine: 'antigravity', mode: 'breakdown' })
      )
    )

    await waitFor(() =>
      expect(screen.getByText('雨夜鐘錶店')).toBeTruthy()
    )

    // Uncheck second beat so only 1 beat is created
    const checkboxes = screen.getAllByRole('checkbox')
    fireEvent.click(checkboxes[1]!)

    fireEvent.click(screen.getByRole('button', { name: /核准並一鍵建立|Approve & Create/i }))
    await waitFor(() => expect(onApplied).toHaveBeenCalledWith('s1'))
    expect(api.characters.create).toHaveBeenCalledTimes(1)
    expect(api.scenes.create).toHaveBeenCalledTimes(1)
    expect(api.props.create).toHaveBeenCalledTimes(1)
    expect(api.timeline.create).toHaveBeenCalledTimes(1)

    // Switch to revise tab with existing storyId
    rerender(
      <ToastProvider>
        <DirectorCopilotDrawer
          open={true}
          storyId="s1"
          onClose={onClose}
          onApplied={onApplied}
        />
      </ToastProvider>
    )
    fireEvent.click(screen.getByRole('button', { name: /對話式批次改鏡|Batch Shot Revision/i }))
    fireEvent.click(
      screen.getByRole('button', { name: /將前 3 鏡改為霓虹雨夜特寫/i })
    )
    fireEvent.click(screen.getByRole('button', { name: /預覽批次改鏡|Preview Batch Shot/i }))

    await waitFor(() =>
      expect(screen.getByText('[特寫] 今晚天台見！')).toBeTruthy()
    )
    fireEvent.click(screen.getByRole('button', { name: /套用全部修改|Apply All Revisions/i }))
    await waitFor(() =>
      expect(api.timeline.update).toHaveBeenCalledWith('e1', {
        dialogue: '[特寫] 今晚天台見！'
      })
    )
  })
})
