import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  TTS_PROVIDER_CATALOG,
  TTS_PROVIDER_IDS,
  VOICE_EMOTIONS,
  clampVoiceSpeed,
  defaultVoiceForProvider,
  readCharacterVoiceProfile,
  writeCharacterVoiceProfile,
  type CharacterVoiceProfile,
  type TtsProviderId
} from '../../domain/characterVoice'
import { getApi } from '../../lib/api'
import { parseIpcError } from '../../lib/ipc'
import { useToast } from '../context/ToastContext'
import { formatUserError } from '../lib/formatUserError'
import { Button, Input, Label, Select } from './ui'

export interface CharacterVoiceCardProps {
  profileJson: string | null | undefined
  characterName?: string
  onChangeProfileJson: (nextProfileJson: string) => void
}

export function CharacterVoiceCard({
  profileJson,
  characterName,
  onChangeProfileJson
}: CharacterVoiceCardProps): JSX.Element {
  const { t } = useTranslation()
  const toast = useToast()
  const current = readCharacterVoiceProfile(profileJson)
  const [sampleText, setSampleText] = useState('')
  const [previewBusy, setPreviewBusy] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const enabled = current !== null
  const active: CharacterVoiceProfile = current ?? {
    provider: 'system-local',
    voiceId: defaultVoiceForProvider('system-local'),
    speed: 1
  }
  const meta = TTS_PROVIDER_CATALOG[active.provider]

  const commit = (next: CharacterVoiceProfile | null): void => {
    onChangeProfileJson(writeCharacterVoiceProfile(profileJson, next))
  }

  const handleToggle = (checked: boolean): void => {
    if (!checked) {
      commit(null)
      return
    }
    commit({
      provider: 'system-local',
      voiceId: defaultVoiceForProvider('system-local'),
      speed: 1
    })
  }

  const handleProviderChange = (provider: TtsProviderId): void => {
    const nextMeta = TTS_PROVIDER_CATALOG[provider]
    commit({
      provider,
      voiceId: nextMeta.voices[0]?.id ?? 'default',
      model: nextMeta.defaultModel,
      speed: active.speed ?? 1,
      emotion: active.emotion
    })
  }

  const handlePreview = async (): Promise<void> => {
    const nameLabel = characterName?.trim() || '主角'
    const text =
      sampleText.trim() ||
      t('voice.defaultSampleLine', {
        name: nameLabel,
        defaultValue: `你好，我是${nameLabel}，這一場戲準備開拍。`
      })
    setPreviewBusy(true)
    try {
      const res = await getApi().media.previewTts({
        text,
        provider: active.provider,
        voiceId: active.voiceId,
        model: active.model,
        speed: active.speed ?? 1,
        emotion: active.emotion
      })
      const preview = await getApi().media.toPreviewUrl(res.filePath)
      if (audioRef.current) {
        audioRef.current.pause()
      }
      const audio = new Audio(preview.url)
      audioRef.current = audio
      await audio.play()
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    } finally {
      setPreviewBusy(false)
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-ink-700/80 bg-ink-900/50 p-3.5 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-mint-500/15 text-xs text-mint-300">
              🔊
            </span>
            <h4 className="text-xs font-semibold tracking-wide text-ink-100">
              {t('voice.cardTitle', {
                defaultValue: '專屬配音聲線庫（TTS 角色綁定）'
              })}
            </h4>
          </div>
          <p className="mt-0.5 text-[11px] text-ink-400">
            {t('voice.cardHint', {
              defaultValue:
                '綁定後，分鏡試聽與成片輸出會自動使用此角色的專屬聲線。'
            })}
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink-700/80 bg-ink-950/70 px-3 py-1 text-xs text-ink-200">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => handleToggle(e.target.checked)}
          />
          {t('voice.enableCharacterVoice', { defaultValue: '啟用專屬聲線' })}
        </label>
      </div>

      {enabled ? (
        <div className="space-y-3 pt-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>
                {t('voice.providerLabel', { defaultValue: '配音供應商' })}
              </Label>
              <Select
                value={active.provider}
                onChange={(e) =>
                  handleProviderChange(e.target.value as TtsProviderId)
                }
              >
                {TTS_PROVIDER_IDS.map((pid) => (
                  <option key={pid} value={pid}>
                    {t(TTS_PROVIDER_CATALOG[pid].labelKey, {
                      defaultValue:
                        pid === 'system-local'
                          ? '本機免金鑰語音（macOS / 系統）'
                          : pid === 'openai'
                            ? 'OpenAI TTS (gpt-4o-mini-tts)'
                            : pid === 'minimax'
                              ? 'MiniMax 海螺語音 (Speech-02 HD)'
                              : pid === 'siliconflow'
                                ? 'SiliconFlow (CosyVoice2 / Fish)'
                                : pid === 'elevenlabs'
                                  ? 'ElevenLabs Multilingual v2'
                                  : '自訂 HTTP 語音端點'
                    })}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>
                {t('voice.presetVoiceLabel', { defaultValue: '預設音色' })}
              </Label>
              <Select
                value={
                  meta.voices.some((v) => v.id === active.voiceId)
                    ? active.voiceId
                    : '__custom__'
                }
                onChange={(e) => {
                  if (e.target.value === '__custom__') return
                  commit({ ...active, voiceId: e.target.value })
                }}
              >
                {meta.voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
                <option value="__custom__">
                  {t('voice.customVoiceIdOption', {
                    defaultValue: '自訂 Voice ID…'
                  })}
                </option>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label>
                {t('voice.voiceIdLabel', { defaultValue: 'Voice ID / 克隆編號' })}
              </Label>
              <Input
                value={active.voiceId}
                onChange={(e) => commit({ ...active, voiceId: e.target.value })}
                placeholder="alloy / female-shaonv"
              />
            </div>
            <div>
              <Label>{t('voice.speedLabel', { defaultValue: '語速 (0.5x–2.0x)' })}</Label>
              <Input
                type="number"
                min={0.5}
                max={2}
                step={0.05}
                value={active.speed ?? 1}
                onChange={(e) =>
                  commit({
                    ...active,
                    speed: clampVoiceSpeed(e.target.value)
                  })
                }
              />
            </div>
            <div>
              <Label>{t('voice.emotionLabel', { defaultValue: '情緒語氣' })}</Label>
              <Select
                value={active.emotion ?? 'neutral'}
                onChange={(e) =>
                  commit({ ...active, emotion: e.target.value })
                }
              >
                {VOICE_EMOTIONS.map((em) => (
                  <option key={em} value={em}>
                    {t(`voice.emotion.${em}`, { defaultValue: em })}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              className="flex-1"
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              placeholder={t('voice.samplePlaceholder', {
                defaultValue: '輸入一句台詞試聽音色（留空自動帶入角色自我介紹）…'
              })}
            />
            <Button
              variant="secondary"
              loading={previewBusy}
              onClick={() => void handlePreview()}
              className="shrink-0"
            >
              {t('voice.previewBtn', { defaultValue: '🔊 試聽聲線' })}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
