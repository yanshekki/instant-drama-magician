import { describe, expect, it } from 'vitest'
import { LLM_PRESET_CATALOG } from './openaiCompatible'
import {
  effectiveMediaProviderKey,
  resolveDefaultImageModel,
  resolveDefaultVideoModel,
  suggestedChatModels,
  suggestedImageModels,
  suggestedVideoModels
} from './modelSuggestions'

describe('modelSuggestions', () => {
  it('provides non-empty chat model suggestions for every non-custom preset', () => {
    for (const def of LLM_PRESET_CATALOG) {
      const list = suggestedChatModels(def.id)
      if (def.id === 'custom') {
        expect(list).toEqual([])
      } else {
        expect(list.length, def.id).toBeGreaterThan(0)
        expect(list).toContain(def.defaultModel)
      }
    }
    expect(suggestedChatModels('unknown-id' as never)).toEqual([])
  })

  it('resolves image and video model suggestions for both dedicated and same-as-llm modes', () => {
    expect(effectiveMediaProviderKey(null, 'google-openai')).toBe('google-openai')
    expect(effectiveMediaProviderKey('same-as-llm', 'xai')).toBe('xai')
    expect(effectiveMediaProviderKey('kling', 'openai')).toBe('kling')

    expect(suggestedImageModels('same-as-llm', 'google-openai')).toContain(
      'gemini-2.5-flash-image'
    )
    expect(suggestedImageModels('fal', 'openai')[0]).toContain('fal-ai/')
    expect(suggestedImageModels('custom', 'custom')).toEqual([])

    expect(suggestedVideoModels('same-as-llm', 'google-openai')).toContain(
      'veo-3.1-generate-preview'
    )
    expect(suggestedVideoModels('kling', 'openai')).toContain('kling-v4')
    expect(suggestedVideoModels('minimax', 'minimax')).toContain('MiniMax-H3')
    expect(suggestedVideoModels('custom', 'custom')).toEqual([])
  })

  it('maps blank channel models to provider-appropriate media models while preserving gateway/custom chat model', () => {
    expect(
      resolveDefaultImageModel({
        imageProvider: 'same-as-llm',
        llmProvider: 'google-openai',
        chatModel: 'gemini-3.8-flash'
      })
    ).toBe('gemini-2.5-flash-image')

    expect(
      resolveDefaultImageModel({
        imageProvider: 'same-as-llm',
        llmProvider: 'grok-gateway',
        chatModel: 'grok-4.7'
      })
    ).toBe('grok-4.7')

    expect(
      resolveDefaultImageModel({
        imageProvider: 'unknown-provider',
        llmProvider: 'custom',
        chatModel: 'my-chat'
      })
    ).toBe('my-chat')

    expect(
      resolveDefaultVideoModel({
        videoProvider: 'same-as-llm',
        llmProvider: 'google-openai',
        chatModel: 'gemini-3.8-flash'
      })
    ).toBe('veo-3.1-generate-preview')

    expect(
      resolveDefaultVideoModel({
        videoProvider: 'same-as-llm',
        llmProvider: 'grok-gateway',
        chatModel: 'grok-4.7'
      })
    ).toBe('grok-4.7')

    expect(
      resolveDefaultVideoModel({
        videoProvider: 'unknown-video',
        llmProvider: 'custom',
        chatModel: 'my-chat'
      })
    ).toBe('my-chat')
  })
})
