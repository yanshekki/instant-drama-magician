import { describe, expect, it } from 'vitest'
import {
  LLM_PRESET_CATALOG,
  OPENAI_API_BASE_URL,
  applyLlmPreset,
  coerceLlmProviderPreset,
  getLlmPresetDef,
  imageCapablePresets,
  inferLlmPreset,
  isImageCapableProvider,
  isLlmProviderPreset,
  isSpecialChannelProvider,
  isVideoCapableProvider,
  llmPresetHintKey,
  providerCaps,
  providerDocsUrl,
  providerKeyOptional,
  supportsLocalAdmin,
  supportsOpenAiVideosPath,
  videoCapablePresets
} from './openaiCompatible'
import { GROK_GATEWAY_BASE_URL } from './gatewayDefaults'

describe('openaiCompatible presets (2026 multi-provider catalog)', () => {
  const base = {
    llmProvider: 'custom' as const,
    baseUrl: 'http://example/v1',
    videoPath: 'http://example/v1/videos',
    model: 'x'
  }

  it('catalog includes global, Asia multimodal, aggregator, local, and custom presets', () => {
    const ids = LLM_PRESET_CATALOG.map((p) => p.id)
    for (const expected of [
      'grok-gateway',
      'openai',
      'google-openai',
      'anthropic',
      'openrouter',
      'xai',
      'volcengine',
      'dashscope',
      'zhipu',
      'minimax',
      'siliconflow',
      'deepseek',
      'kimi',
      'groq',
      'cerebras',
      'fireworks',
      'together',
      'mistral',
      'perplexity',
      'sambanova',
      'ollama',
      'lmstudio',
      'vllm',
      'custom'
    ]) {
      expect(ids).toContain(expected)
    }
    expect(ids.length).toBeGreaterThanOrEqual(24)
  })

  it('applies every non-custom preset with base URL + model', () => {
    for (const def of LLM_PRESET_CATALOG) {
      if (def.id === 'custom') continue
      const s = applyLlmPreset({ ...base, model: '' }, def.id)
      expect(s.llmProvider).toBe(def.id)
      expect(s.baseUrl).toBe(def.baseUrl)
      expect(s.model).toBe(def.defaultModel)
    }
  })

  it('applies openai preset and resets grok model', () => {
    const s = applyLlmPreset({ ...base, model: 'grok-4.5' }, 'openai')
    expect(s.baseUrl).toBe(OPENAI_API_BASE_URL)
    expect(s.model).toBe('gpt-6-luna')
  })

  it('custom keeps urls', () => {
    const s = applyLlmPreset(base, 'custom')
    expect(s.baseUrl).toBe(base.baseUrl)
    expect(s.llmProvider).toBe('custom')
  })

  it('infers preset from base url across global, China, and local endpoints', () => {
    expect(inferLlmPreset(GROK_GATEWAY_BASE_URL)).toBe('grok-gateway')
    expect(inferLlmPreset(OPENAI_API_BASE_URL)).toBe('openai')
    expect(inferLlmPreset('https://api.anthropic.com/v1')).toBe('anthropic')
    expect(inferLlmPreset('https://openrouter.ai/api/v1')).toBe('openrouter')
    expect(inferLlmPreset('https://ark.cn-beijing.volces.com/api/v3')).toBe(
      'volcengine'
    )
    expect(
      inferLlmPreset('https://dashscope.aliyuncs.com/compatible-mode/v1')
    ).toBe('dashscope')
    expect(inferLlmPreset('https://open.bigmodel.cn/api/paas/v4')).toBe('zhipu')
    expect(inferLlmPreset('https://api.minimax.io/v1')).toBe('minimax')
    expect(inferLlmPreset('https://api.siliconflow.cn/v1')).toBe('siliconflow')
    expect(inferLlmPreset('https://api.groq.com/openai/v1')).toBe('groq')
    expect(inferLlmPreset('http://127.0.0.1:11434/v1')).toBe('ollama')
    expect(inferLlmPreset('http://127.0.0.1:8000/v1')).toBe('vllm')
    expect(inferLlmPreset('http://127.0.0.1:9000/v1')).toBe('custom')
    expect(inferLlmPreset('   ')).toBe('custom')
  })

  it('coerces unknown ids via base url', () => {
    expect(coerceLlmProviderPreset('not-a-real-id', OPENAI_API_BASE_URL)).toBe(
      'openai'
    )
    expect(coerceLlmProviderPreset('openai')).toBe('openai')
  })

  it('caps reflect expanded multimodal image + video support', () => {
    for (const full of [
      'grok-gateway',
      'openai',
      'google-openai',
      'xai',
      'volcengine',
      'dashscope',
      'zhipu',
      'minimax',
      'siliconflow'
    ] as const) {
      expect(providerCaps(full), full).toEqual({
        chat: true,
        image: true,
        video: true
      })
    }
    expect(providerCaps('openrouter')).toEqual({
      chat: true,
      image: true,
      video: false
    })
    expect(providerCaps('fireworks').image).toBe(true)
    expect(providerCaps('together').image).toBe(true)
    expect(providerCaps('anthropic').image).toBe(false)
    expect(providerCaps('ollama').video).toBe(false)
  })

  it('isLlmProviderPreset and getLlmPresetDef', () => {
    expect(isLlmProviderPreset('openai')).toBe(true)
    expect(isLlmProviderPreset('seedream')).toBe(false)
    expect(getLlmPresetDef('openai')?.baseUrl).toBe(OPENAI_API_BASE_URL)
    expect(getLlmPresetDef('nope' as never)).toBeUndefined()
  })

  it('infers more hosts and coerce defaults', () => {
    expect(inferLlmPreset('https://api.x.ai/v1')).toBe('xai')
    expect(inferLlmPreset('https://api.deepseek.com/v1')).toBe('deepseek')
    expect(inferLlmPreset('https://api.mistral.ai/v1')).toBe('mistral')
    expect(inferLlmPreset('http://127.0.0.1:1234/v1')).toBe('lmstudio')
    expect(coerceLlmProviderPreset(null as unknown as string)).toBe(
      'grok-gateway'
    )
    expect(coerceLlmProviderPreset('custom')).toBe('custom')
  })

  it('admin / docs / key optional helpers', () => {
    expect(supportsLocalAdmin('grok-gateway')).toBe(true)
    expect(supportsLocalAdmin('openai')).toBe(false)
    expect(supportsOpenAiVideosPath('grok-gateway')).toBe(true)
    expect(supportsOpenAiVideosPath('custom')).toBe(true)
    expect(supportsOpenAiVideosPath('openai')).toBe(false)
    expect(providerDocsUrl('openai')).toMatch(/openai/)
    expect(providerKeyOptional('ollama')).toBe(true)
    expect(providerKeyOptional('vllm')).toBe(true)
    expect(providerKeyOptional('openai')).toBe(false)
    expect(llmPresetHintKey('openai')).toBeTruthy()
    expect(llmPresetHintKey('unknown' as never)).toBe('llmPresetHint.custom')
  })

  it('image/video capable filters and special channels (incl. kling & fal)', () => {
    expect(imageCapablePresets().every((p) => p.caps.image)).toBe(true)
    expect(videoCapablePresets().every((p) => p.caps.video)).toBe(true)
    expect(isSpecialChannelProvider('seedance')).toBe(true)
    expect(isSpecialChannelProvider('kling')).toBe(true)
    expect(isSpecialChannelProvider('fal')).toBe(true)
    expect(isSpecialChannelProvider('stable-diffusion')).toBe(true)
    expect(isSpecialChannelProvider('openai')).toBe(false)
    expect(isImageCapableProvider('stable-diffusion')).toBe(true)
    expect(isImageCapableProvider('fal')).toBe(true)
    expect(isImageCapableProvider('seedream')).toBe(true)
    expect(isImageCapableProvider('openrouter')).toBe(true)
    expect(isImageCapableProvider('anthropic')).toBe(false)
    expect(isVideoCapableProvider('stable-diffusion')).toBe(true)
    expect(isVideoCapableProvider('seedance')).toBe(true)
    expect(isVideoCapableProvider('kling')).toBe(true)
    expect(isVideoCapableProvider('fal')).toBe(true)
    expect(isVideoCapableProvider('xai')).toBe(true)
    expect(isVideoCapableProvider('google-openai')).toBe(true)
    expect(isVideoCapableProvider('anthropic')).toBe(false)
  })

  it('applyLlmPreset keeps custom/open-weight models where compatible and resets foreign vendor prefixes', () => {
    const s = applyLlmPreset(
      {
        llmProvider: 'custom',
        baseUrl: 'http://x',
        videoPath: 'http://x/videos',
        model: 'my-custom-model'
      },
      'deepseek'
    )
    expect(s.model).toBe('my-custom-model')

    // OpenRouter accepts any slash-namespaced model
    expect(
      applyLlmPreset({ ...base, model: 'claude-sonnet-5-5' }, 'openrouter').model
    ).toBe('claude-sonnet-5-5')

    // Open-weight deepseek/qwen kept on local/aggregator runtimes
    expect(
      applyLlmPreset({ ...base, model: 'qwen3:14b' }, 'ollama').model
    ).toBe('qwen3:14b')

    expect(
      applyLlmPreset({ ...base, model: 'gpt-4o' }, 'kimi').model
    ).not.toBe('gpt-4o')
    expect(
      applyLlmPreset({ ...base, model: 'grok-4.5' }, 'openai').model
    ).toBe('gpt-6-luna')
    expect(
      applyLlmPreset({ ...base, model: 'claude-opus-5-5' }, 'google-openai').model
    ).toBe('gemini-3.8-flash')
    expect(
      applyLlmPreset({ ...base, model: 'gemini-3.8-flash' }, 'anthropic').model
    ).toBe('claude-sonnet-5-5')
    expect(
      applyLlmPreset({ ...base, model: 'doubao-seed-2' }, 'zhipu').model
    ).toBe('glm-5.4')
    expect(
      applyLlmPreset({ ...base, model: 'glm-5.4' }, 'minimax').model
    ).toBe('MiniMax-M4')
    expect(
      applyLlmPreset({ ...base, model: 'minimax-m4' }, 'mistral').model
    ).toBe('mistral-large-latest')
    expect(
      applyLlmPreset({ ...base, model: 'mistral-large' }, 'perplexity').model
    ).toBe('sonar-pro')
    expect(
      applyLlmPreset({ ...base, model: 'sonar-pro' }, 'dashscope').model
    ).toBe('qwen4-max')
  })

  it('providerCaps fallback for unknown preset id cast', () => {
    expect(providerCaps('not-real' as never)).toEqual({
      chat: true,
      image: false,
      video: false
    })
    expect(providerDocsUrl('custom')).toBeTruthy()
  })
})
