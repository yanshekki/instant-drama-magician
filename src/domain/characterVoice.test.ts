import { describe, expect, it } from 'vitest'
import {
  TTS_PROVIDER_CATALOG,
  TTS_PROVIDER_IDS,
  clampVoiceSpeed,
  coerceTtsProviderId,
  defaultVoiceForProvider,
  isTtsProviderId,
  readCharacterVoiceProfile,
  resolveBeatSpeakerVoice,
  resolveTtsCredentials,
  writeCharacterVoiceProfile
} from './characterVoice'

describe('characterVoice domain', () => {
  it('validates and coerces TTS provider ids', () => {
    for (const id of TTS_PROVIDER_IDS) {
      expect(isTtsProviderId(id)).toBe(true)
      expect(coerceTtsProviderId(id)).toBe(id)
      expect(defaultVoiceForProvider(id).length).toBeGreaterThan(0)
      expect(TTS_PROVIDER_CATALOG[id].models.length).toBeGreaterThan(0)
    }
    expect(isTtsProviderId('unknown')).toBe(false)
    expect(isTtsProviderId(null)).toBe(false)
    expect(coerceTtsProviderId('nope', 'openai')).toBe('openai')
    expect(coerceTtsProviderId(undefined)).toBe('system-local')
  })

  it('clamps voice speed safely to 0.5..2.0', () => {
    expect(clampVoiceSpeed(1.25)).toBe(1.25)
    expect(clampVoiceSpeed(0.1)).toBe(0.5)
    expect(clampVoiceSpeed(9)).toBe(2)
    expect(clampVoiceSpeed('not-a-number')).toBe(1)
  })

  it('reads and writes voiceProfile without clobbering sibling profileJson keys', () => {
    expect(readCharacterVoiceProfile(null)).toBeNull()
    expect(readCharacterVoiceProfile('')).toBeNull()
    expect(readCharacterVoiceProfile('{bad')).toBeNull()
    expect(readCharacterVoiceProfile('[]')).toBeNull()
    expect(readCharacterVoiceProfile('{"photoBook":{"albums":[]}}')).toBeNull()

    const withBook = JSON.stringify({
      photoBook: { albums: [{ id: 'a1', name: 'Lookbook', shots: [] }] }
    })
    const updated = writeCharacterVoiceProfile(withBook, {
      provider: 'minimax',
      voiceId: 'female-yujie',
      model: 'speech-02-hd',
      speed: 1.1,
      emotion: 'calm'
    })
    const parsedRoot = JSON.parse(updated) as Record<string, unknown>
    expect(parsedRoot.photoBook).toEqual({
      albums: [{ id: 'a1', name: 'Lookbook', shots: [] }]
    })
    expect(readCharacterVoiceProfile(updated)).toEqual({
      provider: 'minimax',
      voiceId: 'female-yujie',
      model: 'speech-02-hd',
      speed: 1.1,
      emotion: 'calm'
    })

    // Defaults voiceId when blank and strips voiceProfile when null
    const blankVoice = writeCharacterVoiceProfile(updated, {
      provider: 'openai',
      voiceId: '   '
    })
    expect(readCharacterVoiceProfile(blankVoice)).toEqual({
      provider: 'openai',
      voiceId: 'coral'
    })

    const cleared = writeCharacterVoiceProfile(blankVoice, null)
    expect(readCharacterVoiceProfile(cleared)).toBeNull()
    expect(JSON.parse(cleared)).toHaveProperty('photoBook')
  })

  it('handles partial raw voiceProfile objects gracefully', () => {
    const raw = JSON.stringify({
      voiceProfile: { provider: 'elevenlabs', voiceId: '' }
    })
    expect(readCharacterVoiceProfile(raw)).toEqual({
      provider: 'elevenlabs',
      voiceId: '21m00Tcm4TlvDq8ikWAM'
    })
  })

  it('resolves credentials across system-local, custom-http, openai, siliconflow, image/video channels', () => {
    expect(resolveTtsCredentials('system-local', { apiKey: 'k' })).toEqual({
      endpointUrl: '',
      apiKey: ''
    })
    expect(
      resolveTtsCredentials('custom-http', {
        ttsHttpUrl: 'http://127.0.0.1:9000/tts',
        apiKey: 'sk-1'
      })
    ).toEqual({
      endpointUrl: 'http://127.0.0.1:9000/tts',
      apiKey: 'sk-1'
    })
    expect(
      resolveTtsCredentials('openai', {
        llmProvider: 'openai',
        baseUrl: 'https://my-proxy.example.com/v1/',
        apiKey: 'sk-oa'
      })
    ).toEqual({
      endpointUrl: 'https://my-proxy.example.com/v1/audio/speech',
      apiKey: 'sk-oa'
    })
    expect(
      resolveTtsCredentials('siliconflow', {
        llmProvider: 'siliconflow',
        baseUrl: 'https://api.siliconflow.cn/v1',
        apiKey: 'sf-key'
      })
    ).toEqual({
      endpointUrl: 'https://api.siliconflow.cn/v1/audio/speech',
      apiKey: 'sf-key'
    })
    expect(
      resolveTtsCredentials('minimax', {
        apiKey: 'chat-key',
        imageProvider: 'minimax',
        imageApiKey: 'img-mm-key'
      })
    ).toEqual({
      endpointUrl: 'https://api.minimax.io/v1/t2a_v2',
      apiKey: 'img-mm-key'
    })
    expect(
      resolveTtsCredentials('minimax', {
        apiKey: 'chat-key',
        videoProvider: 'minimax',
        videoApiKey: 'vid-mm-key'
      })
    ).toEqual({
      endpointUrl: 'https://api.minimax.io/v1/t2a_v2',
      apiKey: 'vid-mm-key'
    })
  })

  it('resolves beat speaker voice from primary/secondary bound character or fallback', () => {
    const chars = [
      { id: 'c1', name: 'NoVoice', profileJson: '{}' },
      {
        id: 'c2',
        name: 'Heroine',
        profileJson: writeCharacterVoiceProfile(null, {
          provider: 'openai',
          voiceId: 'nova',
          speed: 1.05
        })
      }
    ]
    expect(
      resolveBeatSpeakerVoice({
        characterId: 'c1',
        characterIds: ['c2'],
        characters: chars
      })
    ).toEqual({
      provider: 'openai',
      voiceId: 'nova',
      speed: 1.05,
      characterName: 'Heroine'
    })

    expect(
      resolveBeatSpeakerVoice({
        characterId: 'missing',
        characters: chars,
        fallbackHttpUrl: 'http://tts.local/speak',
        fallbackVoice: 'v-custom'
      })
    ).toEqual({
      provider: 'custom-http',
      voiceId: 'v-custom'
    })

    expect(
      resolveBeatSpeakerVoice({
        characterId: null,
        characters: chars,
        fallbackVoice: 'Ting-Ting'
      })
    ).toEqual({
      provider: 'system-local',
      voiceId: 'Ting-Ting'
    })
  })
})
