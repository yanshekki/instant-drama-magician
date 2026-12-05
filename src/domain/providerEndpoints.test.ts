import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, type AppSettings } from '../types/settings'
import {
  imageCapablePresets,
  videoCapablePresets
} from './openaiCompatible'
import {
  arkDefaultBaseUrl,
  arkIntlBaseUrl,
  channelPresetBaseUrl,
  imageProviderOptions,
  resolveChatEndpoint,
  resolveImageEndpoint,
  resolveVideoEndpoint,
  videoProviderOptions
} from './providerEndpoints'
import { GROK_GATEWAY_BASE_URL, GROK_GATEWAY_VIDEO_PATH } from './gatewayDefaults'

function s(partial: Partial<AppSettings>): AppSettings {
  return { ...DEFAULT_SETTINGS, ...partial }
}

describe('resolveChatEndpoint', () => {
  it('uses baseUrl and apiKey from settings', () => {
    const ep = resolveChatEndpoint(
      s({ baseUrl: 'https://api.example.com/v1/', apiKey: 'k1', model: 'm1' })
    )
    expect(ep.baseUrl).toBe('https://api.example.com/v1')
    expect(ep.apiKey).toBe('k1')
    expect(ep.model).toBe('m1')
  })
})

describe('resolveImageEndpoint', () => {
  it('resolves Stable Diffusion WebUI default 7860 and fal.ai default', () => {
    const ep = resolveImageEndpoint(
      s({
        imageProvider: 'stable-diffusion',
        imageBaseUrl: '',
        imageApiKey: ''
      })
    )
    expect(ep.baseUrl).toBe('http://127.0.0.1:7860')
    expect(ep.apiKey).toBe('')

    const falEp = resolveImageEndpoint(
      s({
        imageProvider: 'fal',
        imageBaseUrl: '',
        imageApiKey: 'fal-k'
      })
    )
    expect(falEp.baseUrl).toBe('https://fal.run')
    expect(falEp.apiKey).toBe('fal-k')
    expect(falEp.model).toContain('fal-ai/')
  })

  it('inherits chat when same-as-llm and maps specialized chat preset to default image model', () => {
    const chat = s({
      baseUrl: 'http://127.0.0.1:3847/v1',
      apiKey: 'gk',
      imageProvider: 'same-as-llm'
    })
    const ep = resolveImageEndpoint(chat)
    expect(ep.baseUrl).toBe(resolveChatEndpoint(chat).baseUrl)
    expect(ep.apiKey).toBe('gk')

    const gemEp = resolveImageEndpoint(
      s({
        llmProvider: 'google-openai',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        model: 'gemini-3.8-flash',
        apiKey: 'gem-k',
        imageProvider: 'same-as-llm'
      })
    )
    expect(gemEp.model).toBe('gemini-2.5-flash-image')
  })

  it('uses dedicated image base and key', () => {
    const ep = resolveImageEndpoint(
      s({
        baseUrl: 'http://127.0.0.1:3847/v1',
        apiKey: 'chat-key',
        imageProvider: 'openai',
        imageBaseUrl: 'https://api.openai.com/v1',
        imageApiKey: 'sk-img'
      })
    )
    expect(ep.baseUrl).toBe('https://api.openai.com/v1')
    expect(ep.apiKey).toBe('sk-img')
  })

  it('fills OpenAI, xAI, and Together catalog bases when imageBaseUrl empty', () => {
    expect(
      resolveImageEndpoint(
        s({
          apiKey: 'sk-chat',
          imageProvider: 'openai',
          imageBaseUrl: '',
          imageApiKey: ''
        })
      ).baseUrl
    ).toBe('https://api.openai.com/v1')

    expect(
      resolveImageEndpoint(
        s({
          imageProvider: 'xai',
          imageBaseUrl: '',
          imageApiKey: 'xai-key'
        })
      ).baseUrl
    ).toBe('https://api.x.ai/v1')

    expect(
      resolveImageEndpoint(
        s({
          imageProvider: 'together',
          imageBaseUrl: '',
          imageApiKey: 'tg-key'
        })
      ).baseUrl
    ).toBe('https://api.together.xyz/v1')
  })
})

describe('resolveVideoEndpoint', () => {
  it('same-as-llm with grok gateway uses gateway path', () => {
    const ep = resolveVideoEndpoint(
      s({
        llmProvider: 'grok-gateway',
        baseUrl: GROK_GATEWAY_BASE_URL,
        apiKey: 'gk',
        videoProvider: 'same-as-llm',
        videoMode: 'auto'
      })
    )
    expect(ep.baseUrl).toBe(GROK_GATEWAY_BASE_URL)
    expect(ep.videoPath).toBe(GROK_GATEWAY_VIDEO_PATH)
    expect(ep.mode).toBe('auto')
    expect(ep.apiKey).toBe('gk')
  })

  it('resolves Stable Diffusion, Kling, and fal.ai video endpoints', () => {
    const sdEp = resolveVideoEndpoint(
      s({ videoProvider: 'stable-diffusion', videoBaseUrl: '' })
    )
    expect(sdEp.baseUrl).toBe('http://127.0.0.1:7860')
    expect(sdEp.videoPath).toBe('sd://video')

    const klingEp = resolveVideoEndpoint(
      s({ videoProvider: 'kling', videoBaseUrl: '', videoApiKey: 'kl' })
    )
    expect(klingEp.baseUrl).toContain('klingai.com')
    expect(klingEp.videoPath).toBe('kling://v1/videos')
    expect(klingEp.model).toBe('kling-v4')

    const falEp = resolveVideoEndpoint(
      s({ videoProvider: 'fal', videoBaseUrl: '', videoApiKey: 'fl' })
    )
    expect(falEp.baseUrl).toBe('https://queue.fal.run')
    expect(falEp.videoPath).toBe('fal://queue')
  })

  it('stub forces stub mode and custom/openai resolve cleanly', () => {
    expect(resolveVideoEndpoint(s({ videoProvider: 'stub' })).mode).toBe('stub')

    const customEp = resolveVideoEndpoint(
      s({
        videoProvider: 'custom',
        videoBaseUrl: 'https://vid.example/v1/',
        videoApiKey: 'vk',
        videoMode: 'http'
      })
    )
    expect(customEp.baseUrl).toBe('https://vid.example/v1')
    expect(customEp.mode).toBe('http')

    const oaEp = resolveVideoEndpoint(
      s({
        videoProvider: 'openai',
        videoBaseUrl: '',
        videoApiKey: 'sk-v'
      })
    )
    expect(oaEp.baseUrl).toBe('https://api.openai.com/v1')
    expect(oaEp.videoPath).toBe('https://api.openai.com/v1/videos')
  })
})

describe('provider option catalogs (capability-filtered)', () => {
  it('image tab lists same-as-llm + Seedream + fal + SD + image-capable presets', () => {
    const ids = imageProviderOptions().map((o) => o.id)
    expect(ids).toEqual([
      'same-as-llm',
      'seedream',
      'fal',
      'stable-diffusion',
      ...imageCapablePresets().map((p) => p.id)
    ])
    expect(ids).not.toContain('anthropic')
    expect(ids).not.toContain('groq')
    expect(ids).not.toContain('deepseek')
    expect(ids).not.toContain('ollama')
    expect(ids).toContain('google-openai')
    expect(ids).toContain('openrouter')
    expect(ids).toContain('volcengine')
    expect(ids).toContain('dashscope')
    expect(ids).toContain('siliconflow')
  })

  it('video tab lists same-as-llm + stub + Seedance + Kling + fal + SD + video-capable presets', () => {
    const ids = videoProviderOptions().map((o) => o.id)
    expect(ids).toEqual([
      'same-as-llm',
      'stub',
      'seedance',
      'kling',
      'fal',
      'stable-diffusion',
      ...videoCapablePresets().map((p) => p.id)
    ])
    expect(ids).not.toContain('anthropic')
    expect(ids).not.toContain('openrouter')
    expect(ids).not.toContain('ollama')
    expect(ids).toContain('kling')
    expect(ids).toContain('fal')
    expect(ids).toContain('xai')
    expect(ids).toContain('google-openai')
    expect(ids).toContain('volcengine')
    expect(ids).toContain('dashscope')
    expect(ids).toContain('minimax')
    expect(ids).toContain('zhipu')
    expect(ids).toContain('siliconflow')
  })

  it('channelPresetBaseUrl returns catalog defaults', () => {
    expect(channelPresetBaseUrl('same-as-llm')).toBe('')
    expect(channelPresetBaseUrl('stub')).toBe('')
    expect(channelPresetBaseUrl('openai')).toBe('https://api.openai.com/v1')
    expect(channelPresetBaseUrl('grok-gateway')).toBe(GROK_GATEWAY_BASE_URL)
    expect(channelPresetBaseUrl('seedance')).toContain('ark')
    expect(channelPresetBaseUrl('seedream')).toContain('ark')
    expect(channelPresetBaseUrl('kling')).toContain('klingai.com')
    expect(channelPresetBaseUrl('fal')).toContain('fal.run')
    expect(channelPresetBaseUrl('stable-diffusion')).toBe(
      'http://127.0.0.1:7860'
    )
    expect(channelPresetBaseUrl('nope' as never)).toBe('')
    expect(arkDefaultBaseUrl()).toContain('ark')
    expect(arkIntlBaseUrl()).toMatch(/byteplus|ark/i)
  })
})

describe('seedream / seedance and same-as-llm branches', () => {
  it('resolves seedream & seedance defaults and model inheritance', () => {
    const ep = resolveImageEndpoint(
      s({
        imageProvider: 'seedream',
        imageBaseUrl: '',
        imageApiKey: 'ark-key',
        imageModel: ''
      })
    )
    expect(ep.baseUrl).toMatch(/ark|volc/i)
    expect(ep.apiKey).toBe('ark-key')

    const seedInherit = resolveImageEndpoint(
      s({
        imageProvider: 'seedream',
        model: 'doubao-seedream-custom',
        imageModel: '',
        imageApiKey: '',
        apiKey: 'k'
      })
    )
    expect(seedInherit.model).toMatch(/seedream/i)

    const epV = resolveVideoEndpoint(
      s({
        videoProvider: 'seedance',
        videoBaseUrl: '',
        videoApiKey: 'ark-v',
        videoModel: ''
      })
    )
    expect(epV.videoPath).toMatch(/seedance/)

    const seedVidInherit = resolveVideoEndpoint(
      s({
        videoProvider: 'seedance',
        model: 'doubao-seedance-x',
        videoModel: '',
        videoApiKey: '',
        apiKey: 'ark'
      })
    )
    expect(seedVidInherit.model).toMatch(/seedance/i)
  })

  it('covers remaining mode & path branches', () => {
    expect(
      resolveVideoEndpoint(
        s({
          llmProvider: 'openai',
          baseUrl: 'https://api.openai.com/v1',
          apiKey: 'sk',
          videoProvider: 'same-as-llm',
          videoMode: 'http'
        })
      ).mode
    ).toBe('http')

    expect(
      resolveVideoEndpoint(
        s({
          llmProvider: 'grok-gateway',
          baseUrl: GROK_GATEWAY_BASE_URL,
          videoProvider: 'same-as-llm',
          videoMode: 'stub'
        })
      ).mode
    ).toBe('stub')

    expect(resolveChatEndpoint(s({ baseUrl: '', model: '' })).model).toBeTruthy()

    expect(
      resolveVideoEndpoint(
        s({
          videoProvider: 'openai',
          videoBaseUrl: 'https://api.openai.com/v1',
          videoPath: 'https://api.openai.com/v1/videos/custom',
          videoApiKey: 'sk'
        })
      ).videoPath
    ).toContain('custom')

    expect(
      resolveImageEndpoint(
        s({
          llmProvider: 'openai',
          apiKey: 'chat-k',
          imageProvider: 'openai',
          imageBaseUrl: '',
          imageApiKey: '',
          imageModel: 'gpt-image'
        })
      ).apiKey
    ).toBe('chat-k')

    expect(
      resolveVideoEndpoint(
        s({
          llmProvider: 'openai',
          baseUrl: 'https://api.openai.com/v1',
          videoProvider: 'same-as-llm',
          videoMode: 'auto'
        })
      ).mode
    ).toBe('auto')
    expect(
      resolveVideoEndpoint(
        s({
          llmProvider: 'openai',
          baseUrl: 'https://api.openai.com/v1',
          videoProvider: 'same-as-llm',
          videoMode: 'stub'
        })
      ).mode
    ).toBe('stub')
    expect(
      resolveVideoEndpoint(
        s({
          llmProvider: 'openai',
          baseUrl: 'https://api.openai.com/v1',
          videoProvider: 'same-as-llm',
          videoMode: undefined as never
        })
      ).mode
    ).toBe('http')

    const gw = resolveVideoEndpoint(
      s({
        videoProvider: 'grok-gateway',
        videoBaseUrl: GROK_GATEWAY_BASE_URL,
        videoPath: `${GROK_GATEWAY_BASE_URL}/videos/extra`,
        videoMode: 'http',
        videoApiKey: 'gk'
      })
    )
    expect(gw.mode).toBe('http')
    expect(gw.videoPath).toContain('videos')
  })
})
