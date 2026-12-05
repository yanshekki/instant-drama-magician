/**
 * Character Voice Bank & Multi-Cloud TTS presets.
 * Stored inside `Character.profileJson.voiceProfile` (zero DB schema migration).
 */

export type TtsProviderId =
  | 'system-local'
  | 'openai'
  | 'minimax'
  | 'siliconflow'
  | 'elevenlabs'
  | 'custom-http'

export const TTS_PROVIDER_IDS: readonly TtsProviderId[] = [
  'system-local',
  'openai',
  'minimax',
  'siliconflow',
  'elevenlabs',
  'custom-http'
] as const

export interface TtsVoicePreset {
  id: string
  label: string
  gender?: 'female' | 'male' | 'neutral'
  langHint?: string
}

export interface TtsProviderMeta {
  id: TtsProviderId
  labelKey: string
  defaultEndpoint: string
  defaultModel: string
  models: readonly string[]
  voices: readonly TtsVoicePreset[]
  requiresApiKey: boolean
}

export interface CharacterVoiceProfile {
  provider: TtsProviderId
  voiceId: string
  model?: string
  speed?: number
  emotion?: string
}

export const VOICE_EMOTIONS = [
  'neutral',
  'happy',
  'sad',
  'angry',
  'fearful',
  'calm'
] as const
export type VoiceEmotion = (typeof VOICE_EMOTIONS)[number]

export const TTS_PROVIDER_CATALOG: Record<TtsProviderId, TtsProviderMeta> = {
  'system-local': {
    id: 'system-local',
    labelKey: 'voice.provider.systemLocal',
    defaultEndpoint: '',
    defaultModel: 'os-native',
    models: ['os-native'],
    voices: [
      { id: 'Sin-ji', label: 'Sin-ji (粵語女聲 · macOS)', gender: 'female', langHint: 'zh-HK' },
      { id: 'Ting-Ting', label: 'Ting-Ting (國語女聲 · macOS)', gender: 'female', langHint: 'zh-CN' },
      { id: 'Mei-Jia', label: 'Mei-Jia (國語女聲 · 台灣)', gender: 'female', langHint: 'zh-TW' },
      { id: 'Samantha', label: 'Samantha (English Female)', gender: 'female', langHint: 'en' },
      { id: 'Daniel', label: 'Daniel (English Male)', gender: 'male', langHint: 'en' },
      { id: 'Kyoko', label: 'Kyoko (日本語 · macOS)', gender: 'female', langHint: 'ja' },
      { id: 'Yuna', label: 'Yuna (한국어 · macOS)', gender: 'female', langHint: 'ko' }
    ],
    requiresApiKey: false
  },
  openai: {
    id: 'openai',
    labelKey: 'voice.provider.openai',
    defaultEndpoint: 'https://api.openai.com/v1/audio/speech',
    defaultModel: 'gpt-4o-mini-tts',
    models: ['gpt-4o-mini-tts', 'tts-1-hd', 'tts-1'],
    voices: [
      { id: 'coral', label: 'Coral (Warm · Expressive)', gender: 'female' },
      { id: 'nova', label: 'Nova (Bright · Energetic)', gender: 'female' },
      { id: 'shimmer', label: 'Shimmer (Clear · Gentle)', gender: 'female' },
      { id: 'sage', label: 'Sage (Calm · Narrator)', gender: 'neutral' },
      { id: 'alloy', label: 'Alloy (Balanced · Crisp)', gender: 'neutral' },
      { id: 'ash', label: 'Ash (Deep · Dramatic)', gender: 'male' },
      { id: 'onyx', label: 'Onyx (Authoritative · Low)', gender: 'male' },
      { id: 'echo', label: 'Echo (Smooth · Cinematic)', gender: 'male' }
    ],
    requiresApiKey: true
  },
  minimax: {
    id: 'minimax',
    labelKey: 'voice.provider.minimax',
    defaultEndpoint: 'https://api.minimax.io/v1/t2a_v2',
    defaultModel: 'speech-02-hd',
    models: ['speech-02-hd', 'speech-02-turbo'],
    voices: [
      { id: 'female-shaonv', label: '少女清甜 (female-shaonv)', gender: 'female', langHint: 'zh' },
      { id: 'female-yujie', label: '御姐冷艷 (female-yujie)', gender: 'female', langHint: 'zh' },
      { id: 'female-chengshu', label: '成熟溫婉 (female-chengshu)', gender: 'female', langHint: 'zh' },
      { id: 'male-qn-qingse', label: '青年清爽 (male-qn-qingse)', gender: 'male', langHint: 'zh' },
      { id: 'male-qn-jingying', label: '精英沉穩 (male-qn-jingying)', gender: 'male', langHint: 'zh' },
      { id: 'male-qn-badao', label: '霸總低沉 (male-qn-badao)', gender: 'male', langHint: 'zh' },
      { id: 'presenter_male', label: '紀錄片旁白男聲 (presenter_male)', gender: 'male', langHint: 'zh' },
      { id: 'audiobook_female_1', label: '有聲書女聲 (audiobook_female_1)', gender: 'female', langHint: 'zh' }
    ],
    requiresApiKey: true
  },
  siliconflow: {
    id: 'siliconflow',
    labelKey: 'voice.provider.siliconflow',
    defaultEndpoint: 'https://api.siliconflow.cn/v1/audio/speech',
    defaultModel: 'FunAudioLLM/CosyVoice2-0.5B',
    models: ['FunAudioLLM/CosyVoice2-0.5B', 'fishaudio/fish-speech-1.5'],
    voices: [
      { id: 'FunAudioLLM/CosyVoice2-0.5B:anna', label: 'Anna (溫柔女聲 · CosyVoice2)', gender: 'female' },
      { id: 'FunAudioLLM/CosyVoice2-0.5B:bella', label: 'Bella (活潑女聲 · CosyVoice2)', gender: 'female' },
      { id: 'FunAudioLLM/CosyVoice2-0.5B:claire', label: 'Claire (知性女聲 · CosyVoice2)', gender: 'female' },
      { id: 'FunAudioLLM/CosyVoice2-0.5B:diana', label: 'Diana (戲劇女聲 · CosyVoice2)', gender: 'female' },
      { id: 'FunAudioLLM/CosyVoice2-0.5B:alex', label: 'Alex (陽光男聲 · CosyVoice2)', gender: 'male' },
      { id: 'FunAudioLLM/CosyVoice2-0.5B:benjamin', label: 'Benjamin (磁性男聲 · CosyVoice2)', gender: 'male' },
      { id: 'FunAudioLLM/CosyVoice2-0.5B:charles', label: 'Charles (沉穩男聲 · CosyVoice2)', gender: 'male' },
      { id: 'FunAudioLLM/CosyVoice2-0.5B:david', label: 'David (敘事男聲 · CosyVoice2)', gender: 'male' }
    ],
    requiresApiKey: true
  },
  elevenlabs: {
    id: 'elevenlabs',
    labelKey: 'voice.provider.elevenlabs',
    defaultEndpoint: 'https://api.elevenlabs.io/v1/text-to-speech',
    defaultModel: 'eleven_multilingual_v2',
    models: ['eleven_multilingual_v2', 'eleven_flash_v2_5'],
    voices: [
      { id: '21m00Tcm4TlvDq8ikWAM', label: 'Rachel (Cinematic Female)', gender: 'female' },
      { id: 'EXAVITQu4vr4xnSDxMaL', label: 'Sarah (Soft Expressive)', gender: 'female' },
      { id: 'pNInz6obpgDQGcFmaJgB', label: 'Adam (Deep Narration)', gender: 'male' },
      { id: 'ErXwobaYiN019PkySvjV', label: 'Antoni (Warm Lead)', gender: 'male' },
      { id: 'TxGEqnHWrfWFTfGW9XjX', label: 'Josh (Young Dramatic)', gender: 'male' }
    ],
    requiresApiKey: true
  },
  'custom-http': {
    id: 'custom-http',
    labelKey: 'voice.provider.customHttp',
    defaultEndpoint: '',
    defaultModel: 'default',
    models: ['default'],
    voices: [{ id: 'default', label: 'Default Voice', gender: 'neutral' }],
    requiresApiKey: false
  }
}

const VOICE_PROFILE_KEY = 'voiceProfile'

export function isTtsProviderId(value: unknown): value is TtsProviderId {
  return (
    typeof value === 'string' &&
    (TTS_PROVIDER_IDS as readonly string[]).includes(value)
  )
}

export function coerceTtsProviderId(
  value: unknown,
  fallback: TtsProviderId = 'system-local'
): TtsProviderId {
  return isTtsProviderId(value) ? value : fallback
}

export function clampVoiceSpeed(speed: unknown): number {
  const n = typeof speed === 'number' ? speed : Number(speed)
  if (!Number.isFinite(n)) return 1
  return Math.round(Math.min(2, Math.max(0.5, n)) * 100) / 100
}

export function defaultVoiceForProvider(provider: TtsProviderId): string {
  const meta = TTS_PROVIDER_CATALOG[provider]
  return meta.voices[0]?.id ?? 'default'
}

function parseProfileObject(
  existing: string | null | undefined
): Record<string, unknown> {
  if (!existing?.trim()) return {}
  try {
    const parsed = JSON.parse(existing) as unknown
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { ...(parsed as Record<string, unknown>) }
    }
  } catch {
    /* ignore malformed JSON */
  }
  return {}
}

/**
 * Read a character's bound voice profile from `Character.profileJson`.
 * Returns `null` when no voice profile has been configured.
 */
export function readCharacterVoiceProfile(
  profileJson: string | null | undefined
): CharacterVoiceProfile | null {
  const root = parseProfileObject(profileJson)
  const raw = root[VOICE_PROFILE_KEY]
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const provider = coerceTtsProviderId(r.provider)
  const voiceId =
    typeof r.voiceId === 'string' && r.voiceId.trim()
      ? r.voiceId.trim()
      : defaultVoiceForProvider(provider)
  const model =
    typeof r.model === 'string' && r.model.trim() ? r.model.trim() : undefined
  const speed = r.speed !== undefined ? clampVoiceSpeed(r.speed) : undefined
  const emotion =
    typeof r.emotion === 'string' && r.emotion.trim()
      ? r.emotion.trim()
      : undefined
  return {
    provider,
    voiceId,
    ...(model ? { model } : {}),
    ...(speed !== undefined ? { speed } : {}),
    ...(emotion ? { emotion } : {})
  }
}

/**
 * Persist or clear `voiceProfile` inside `Character.profileJson` without
 * disturbing `photoBook` or any other keys stored in `profileJson`.
 */
export function writeCharacterVoiceProfile(
  existingProfileJson: string | null | undefined,
  voice: CharacterVoiceProfile | null
): string {
  const root = parseProfileObject(existingProfileJson)
  if (!voice) {
    delete root[VOICE_PROFILE_KEY]
    return JSON.stringify(root)
  }
  const provider = coerceTtsProviderId(voice.provider)
  const voiceId = voice.voiceId?.trim() || defaultVoiceForProvider(provider)
  const next: CharacterVoiceProfile = {
    provider,
    voiceId,
    ...(voice.model?.trim() ? { model: voice.model.trim() } : {}),
    ...(voice.speed !== undefined ? { speed: clampVoiceSpeed(voice.speed) } : {}),
    ...(voice.emotion?.trim() ? { emotion: voice.emotion.trim() } : {})
  }
  root[VOICE_PROFILE_KEY] = next
  return JSON.stringify(root)
}

export interface TtsSettingsContext {
  llmProvider?: string
  baseUrl?: string
  apiKey?: string
  imageProvider?: string
  imageApiKey?: string
  videoProvider?: string
  videoApiKey?: string
  ttsHttpUrl?: string
  ttsVoice?: string
}

/**
 * Resolve endpoint URL and API key for a TTS provider, reusing matching
 * channel credentials when the user already configured OpenAI / MiniMax / SiliconFlow.
 */
export function resolveTtsCredentials(
  provider: TtsProviderId,
  settings: TtsSettingsContext
): { endpointUrl: string; apiKey: string } {
  const meta = TTS_PROVIDER_CATALOG[provider]
  const customUrl = settings.ttsHttpUrl?.trim() || ''

  if (provider === 'system-local') {
    return { endpointUrl: '', apiKey: '' }
  }

  if (provider === 'custom-http') {
    return {
      endpointUrl: customUrl,
      apiKey: settings.apiKey?.trim() || ''
    }
  }

  // Pick matching key if chat/image/video uses the same provider, else primary apiKey
  let key = settings.apiKey?.trim() || ''
  if (settings.imageProvider === provider && settings.imageApiKey?.trim()) {
    key = settings.imageApiKey.trim()
  } else if (settings.videoProvider === provider && settings.videoApiKey?.trim()) {
    key = settings.videoApiKey.trim()
  }

  // Allow custom TTS URL override only when it matches the provider host or custom
  let endpointUrl = meta.defaultEndpoint
  if (
    provider === 'openai' &&
    settings.llmProvider === 'openai' &&
    settings.baseUrl?.trim()
  ) {
    const base = settings.baseUrl.trim().replace(/\/+$/, '')
    endpointUrl = `${base}/audio/speech`
  } else if (
    provider === 'siliconflow' &&
    settings.llmProvider === 'siliconflow' &&
    settings.baseUrl?.trim()
  ) {
    const base = settings.baseUrl.trim().replace(/\/+$/, '')
    endpointUrl = `${base}/audio/speech`
  }

  return { endpointUrl, apiKey: key }
}

/**
 * Resolve the voice profile for a timeline beat from its primary bound character,
 * falling back to global TTS settings when no character voice is bound.
 */
export function resolveBeatSpeakerVoice(params: {
  characterId?: string | null
  characterIds?: string[] | null
  characters: ReadonlyArray<{
    id: string
    name?: string
    profileJson?: string | null
  }>
  fallbackVoice?: string
  fallbackHttpUrl?: string
}): CharacterVoiceProfile & { characterName?: string } {
  const candidateIds = [
    params.characterId,
    ...(params.characterIds ?? [])
  ].filter((x): x is string => Boolean(x?.trim()))

  for (const cid of candidateIds) {
    const found = params.characters.find((c) => c.id === cid)
    if (!found) continue
    const vp = readCharacterVoiceProfile(found.profileJson)
    if (vp) {
      return { ...vp, characterName: found.name }
    }
  }

  if (params.fallbackHttpUrl?.trim()) {
    return {
      provider: 'custom-http',
      voiceId: params.fallbackVoice?.trim() || 'default'
    }
  }

  return {
    provider: 'system-local',
    voiceId: params.fallbackVoice?.trim() || 'Sin-ji'
  }
}
