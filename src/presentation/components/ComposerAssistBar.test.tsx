import { describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ComposerAssistBar } from './ComposerAssistBar'
import type { ComposerRefTag } from '../../domain/composerHelpers'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string) => k
  })
}))

const sampleTags: ComposerRefTag[] = [
  {
    tag: '@Image1',
    refNumber: 1,
    sectionId: 'c1',
    title: 'Hero',
    role: 'identity',
    isEditBase: true
  },
  {
    tag: '@Image2',
    refNumber: 2,
    sectionId: 's1',
    title: 'Station',
    role: 'spatial',
    isEditBase: false
  }
]

describe('ComposerAssistBar', () => {
  it('renders empty ref hint when no refTags and inserts slash helper via toggle + search + category', () => {
    const onChange = vi.fn()
    render(
      <ComposerAssistBar
        promptValue="Opening shot."
        onPromptChange={onChange}
        refTags={[]}
        mode="image"
        locale="en"
      />
    )
    expect(screen.getByText('composer.noRefChips')).toBeTruthy()
    expect(screen.queryByTestId('composer-slash-popover')).toBeNull()

    fireEvent.click(screen.getByTestId('composer-slash-toggle'))
    expect(screen.getByTestId('composer-slash-popover')).toBeTruthy()

    fireEvent.click(screen.getByTestId('composer-cat-voice'))
    fireEvent.change(screen.getByTestId('composer-slash-search'), {
      target: { value: 'mouth' }
    })
    fireEvent.click(screen.getByTestId('composer-slash-item-vox-listener-still'))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]?.[0]).toContain('mouth still')
    cleanup()
  })

  it('inserts single @Image chip, all @Image directives, and auto-opens on trailing /query', () => {
    const onChange = vi.fn()
    render(
      <ComposerAssistBar
        promptValue="Scene 1 /orb"
        onPromptChange={onChange}
        refTags={sampleTags}
        mode="video"
        locale="zh-HK"
      />
    )
    // Auto-opened due to trailing `/orb`
    expect(screen.getByTestId('composer-slash-popover')).toBeTruthy()
    fireEvent.click(screen.getByTestId('composer-slash-item-cam-orbit'))
    expect(onChange).toHaveBeenLastCalledWith(
      expect.stringContaining('環繞主體')
    )

    fireEvent.click(screen.getByTestId('composer-ref-chip-1'))
    expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining('@Image1'))

    fireEvent.click(screen.getByTestId('composer-insert-all-refs'))
    const blockCall = onChange.mock.calls.at(-1)?.[0] as string
    expect(blockCall).toContain('@Image1')
    expect(blockCall).toContain('@Image2')
    cleanup()
  })
})
