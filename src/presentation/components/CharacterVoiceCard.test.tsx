import '../../lib/i18n'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ToastProvider } from '../context/ToastContext'
import { createMockApi } from '../../test/mockApi'
import { CharacterVoiceCard } from './CharacterVoiceCard'
import { readCharacterVoiceProfile } from '../../domain/characterVoice'

describe('CharacterVoiceCard', () => {
  const playMock = vi.fn().mockResolvedValue(undefined)
  const pauseMock = vi.fn()

  beforeEach(() => {
    playMock.mockClear()
    pauseMock.mockClear()
    vi.stubGlobal(
      'Audio',
      vi.fn().mockImplementation(() => ({
        play: playMock,
        pause: pauseMock
      }))
    )
    const api = createMockApi()
    ;(api.media as Record<string, unknown>).previewTts = vi
      .fn()
      .mockResolvedValue({ filePath: '/tmp/tts_sample.wav' })
    ;(api.media as Record<string, unknown>).toPreviewUrl = vi
      .fn()
      .mockResolvedValue({
        url: 'idm-media://local/?p=/tmp/tts_sample.wav',
        filePath: '/tmp/tts_sample.wav'
      })
    ;(window as unknown as { api: unknown }).api = api
  })

  it('toggles character voice profile, updates provider/voice/speed/emotion, and previews audio', async () => {
    let profile = '{"photoBook":{"albums":[]}}'
    const onChange = vi.fn((next: string) => {
      profile = next
    })

    const { rerender } = render(
      <ToastProvider>
        <CharacterVoiceCard
          profileJson={profile}
          characterName="阿琳"
          onChangeProfileJson={onChange}
        />
      </ToastProvider>
    )

    const toggle = screen.getByRole('checkbox') as HTMLInputElement
    expect(toggle.checked).toBe(false)

    fireEvent.click(toggle)
    expect(onChange).toHaveBeenCalled()
    expect(readCharacterVoiceProfile(profile)?.provider).toBe('system-local')

    rerender(
      <ToastProvider>
        <CharacterVoiceCard
          profileJson={profile}
          characterName="阿琳"
          onChangeProfileJson={onChange}
        />
      </ToastProvider>
    )

    const selects = screen.getAllByRole('combobox')
    // Switch provider to minimax
    fireEvent.change(selects[0]!, { target: { value: 'minimax' } })
    expect(readCharacterVoiceProfile(profile)?.provider).toBe('minimax')

    rerender(
      <ToastProvider>
        <CharacterVoiceCard
          profileJson={profile}
          characterName="阿琳"
          onChangeProfileJson={onChange}
        />
      </ToastProvider>
    )

    // Pick preset voice + emotion + speed + custom voiceId
    const selectsAfter = screen.getAllByRole('combobox')
    fireEvent.change(selectsAfter[1]!, { target: { value: 'female-yujie' } })
    rerender(
      <ToastProvider>
        <CharacterVoiceCard
          profileJson={profile}
          characterName="阿琳"
          onChangeProfileJson={onChange}
        />
      </ToastProvider>
    )
    fireEvent.change(screen.getAllByRole('combobox')[1]!, {
      target: { value: '__custom__' }
    })
    fireEvent.change(screen.getAllByRole('combobox')[2]!, {
      target: { value: 'calm' }
    })

    const voiceInput = screen.getByPlaceholderText('alloy / female-shaonv')
    fireEvent.change(voiceInput, { target: { value: 'custom_clone_01' } })

    rerender(
      <ToastProvider>
        <CharacterVoiceCard
          profileJson={profile}
          characterName="阿琳"
          onChangeProfileJson={onChange}
        />
      </ToastProvider>
    )

    const speedInput = screen.getByRole('spinbutton')
    fireEvent.change(speedInput, { target: { value: '1.15' } })

    rerender(
      <ToastProvider>
        <CharacterVoiceCard
          profileJson={profile}
          characterName="阿琳"
          onChangeProfileJson={onChange}
        />
      </ToastProvider>
    )

    expect(readCharacterVoiceProfile(profile)).toMatchObject({
      provider: 'minimax',
      voiceId: 'custom_clone_01',
      speed: 1.15
    })

    // Preview default sample + custom sample + second play pauses first audio
    const previewBtn = screen.getByRole('button', { name: /試聽|Preview Voice/i })
    fireEvent.click(previewBtn)
    await waitFor(() => expect(playMock).toHaveBeenCalledTimes(1))

    const sampleBox = screen.getByPlaceholderText(/輸入一句台詞|sample/i)
    fireEvent.change(sampleBox, { target: { value: '今晚天台見！' } })
    fireEvent.click(previewBtn)
    await waitFor(() => expect(playMock).toHaveBeenCalledTimes(2))
    expect(pauseMock).toHaveBeenCalledTimes(1)

    // Error handling path
    ;((window as unknown as { api: { media: { previewTts: ReturnType<typeof vi.fn> } } }).api.media.previewTts).mockRejectedValueOnce(
      new Error('TTS failed')
    )
    fireEvent.click(previewBtn)
    await waitFor(() =>
      expect(
        (window as unknown as { api: { media: { previewTts: ReturnType<typeof vi.fn> } } }).api.media.previewTts
      ).toHaveBeenCalledTimes(3)
    )

    // Turn off
    fireEvent.click(screen.getByRole('checkbox'))
    expect(readCharacterVoiceProfile(profile)).toBeNull()
  })
})
