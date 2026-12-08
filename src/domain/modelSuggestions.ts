/**
 * Curated 2026 model catalogs & smart channel defaults across Chat, Image, and Video.
 *
 * Ensures users can pick leading models in one click AND that "same-as-llm"
 * automatically selects a valid image/video model ID instead of sending a
 * text-only model name (e.g. `gemini-3.8-flash` or `glm-5.4`) to media endpoints.
 */
import {
  DEFAULT_FAL_IMAGE_MODEL,
  DEFAULT_FAL_VIDEO_MODEL,
  DEFAULT_KLING_MODEL,
  DEFAULT_SEEDANCE_MODEL,
  DEFAULT_SEEDREAM_MODEL,
  type LlmProviderPreset
} from './openaiCompatible'

export const CHAT_MODEL_SUGGESTIONS: Record<LlmProviderPreset, readonly string[]> = {
  'grok-gateway': ['grok-4.7', 'grok-4.7-build-fast', 'grok-4.6', 'grok-4.5'],
  'hermes-proxy': ['grok-4.7', 'grok-4.5', 'gpt-6-luna', 'claude-sonnet-5-5'],
  openai: ['gpt-6-luna', 'gpt-6.2-sol', 'gpt-6.2-astra', 'gpt-4.1', 'gpt-4o'],
  'google-openai': [
    'gemini-3.8-flash',
    'gemini-4-neon',
    'gemini-4-argon',
    'gemini-2.5-pro',
    'gemini-2.5-flash'
  ],
  anthropic: [
    'claude-sonnet-5-5',
    'claude-opus-5-5',
    'claude-fable-5-2',
    'claude-haiku-5-5',
    'claude-3-7-sonnet-latest'
  ],
  openrouter: [
    'google/gemini-3.8-flash',
    'anthropic/claude-sonnet-5.5',
    'openai/gpt-6.2-sol',
    'deepseek/deepseek-v4',
    'qwen/qwen4-max'
  ],
  xai: ['grok-4.7', 'grok-4.5', 'grok-3', 'grok-3-mini'],
  volcengine: [
    'doubao-seed-2-1-pro-260915',
    'doubao-seed-evolving',
    'deepseek-v3'
  ],
  dashscope: [
    'qwen4-max',
    'qwen3.8-max',
    'qwen4-35b-a3b',
    'qwen-vl-max',
    'qwq-32b'
  ],
  zhipu: ['glm-5.4', 'glm-5.3-flash', 'glm-4v-plus', 'glm-4-plus'],
  minimax: ['MiniMax-M4', 'MiniMax-M3.1-Flash', 'MiniMax-M3'],
  siliconflow: [
    'Qwen/Qwen4-35B-A3B',
    'deepseek-ai/DeepSeek-V4',
    'Qwen/Qwen2.5-VL-72B-Instruct',
    'THUDM/GLM-5'
  ],
  deepseek: ['deepseek-chat', 'deepseek-flash', 'deepseek-reasoner'],
  kimi: [
    'kimi-k3.1-pro',
    'kimi-k3',
    'kimi-for-coding',
    'moonshot-v1-128k-vision-preview'
  ],
  groq: [
    'llama-3.3-70b-versatile',
    'meta-llama/llama-4-maverick-17b-128e-instruct',
    'qwen-qwq-32b'
  ],
  cerebras: ['llama-3.3-70b', 'llama-4-scout-17b-16e-instruct', 'qwen-3-32b'],
  fireworks: [
    'accounts/fireworks/models/deepseek-v3',
    'accounts/fireworks/models/qwen3-235b-a22b',
    'accounts/fireworks/models/llama-v3p3-70b-instruct'
  ],
  together: [
    'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    'Qwen/Qwen3-235B-A22B-fp8-tput',
    'deepseek-ai/DeepSeek-R1'
  ],
  mistral: [
    'mistral-large-latest',
    'pixtral-large-latest',
    'mistral-medium-latest',
    'mistral-small-latest'
  ],
  perplexity: ['sonar-pro', 'sonar-reasoning-pro', 'sonar'],
  sambanova: ['Meta-Llama-3.3-70B-Instruct', 'DeepSeek-R1', 'Qwen3-32B'],
  ollama: ['qwen3:14b', 'qwen2.5vl:7b', 'gemma3:12b', 'llama3.3'],
  lmstudio: ['local-model', 'qwen3-14b-instruct', 'gemma-3-12b-it'],
  vllm: ['local-model', 'Qwen/Qwen4-35B-A3B', 'meta-llama/Llama-3.3-70B-Instruct'],
  custom: []
}

const IMAGE_MODELS_BY_PROVIDER: Record<string, readonly string[]> = {
  'grok-gateway': ['grok-4.7', 'grok-imagine-image', 'grok-2-image'],
  'hermes-proxy': ['grok-imagine-image', 'gpt-image-1.5'],
  openai: ['gpt-image-1.5', 'gpt-image-1', 'dall-e-3'],
  'google-openai': [
    'gemini-2.5-flash-image',
    'imagen-4.0-generate-001',
    'imagen-3.0-generate-002'
  ],
  openrouter: [
    'google/gemini-2.5-flash-image',
    'openai/gpt-image-1',
    'black-forest-labs/flux-1.1-pro',
    'bytedance-seed/seedream-4.5'
  ],
  xai: ['grok-imagine-image', 'grok-2-image'],
  volcengine: [
    DEFAULT_SEEDREAM_MODEL,
    'seedream-5-pro',
    'doubao-seedream-4-5',
    'doubao-seedream-4-0'
  ],
  seedream: [
    DEFAULT_SEEDREAM_MODEL,
    'seedream-5-pro',
    'doubao-seedream-4-5',
    'doubao-seedream-4-0'
  ],
  dashscope: ['qwen-image', 'wanx2.1-t2i-plus', 'wanx2.1-t2i-turbo'],
  zhipu: ['cogview-4', 'glm-image', 'cogview-3-flash'],
  minimax: ['image-01'],
  siliconflow: [
    'black-forest-labs/FLUX.1-dev',
    'black-forest-labs/FLUX.1-schnell',
    'Qwen/Qwen-Image',
    'Kwai-Kolors/Kolors'
  ],
  fireworks: [
    'accounts/fireworks/models/flux-1-dev-fp8',
    'accounts/fireworks/models/flux-1-schnell-fp8'
  ],
  together: [
    'black-forest-labs/FLUX.1.1-pro',
    'black-forest-labs/FLUX.1-schnell'
  ],
  fal: [
    DEFAULT_FAL_IMAGE_MODEL,
    'fal-ai/nano-banana-pro',
    'fal-ai/flux/dev',
    'fal-ai/recraft-v3'
  ]
}

const VIDEO_MODELS_BY_PROVIDER: Record<string, readonly string[]> = {
  'grok-gateway': ['grok-4.7', 'grok-4.5'],
  openai: ['sora-2', 'sora-2-pro'],
  'google-openai': [
    'veo-3.1-generate-preview',
    'veo-3.0-generate-001',
    'veo-3.0-fast-generate-001',
    'veo-2.0-generate-001'
  ],
  xai: ['grok-imagine-video-1.5', 'grok-imagine-video'],
  volcengine: [
    DEFAULT_SEEDANCE_MODEL,
    'doubao-seedance-2-5-260628',
    'doubao-seedance-2-0-fast-260128',
    'doubao-seedance-2-0-mini-260615',
    'dreamina-seedance-2-0-260128',
    'doubao-seedance-1-0-pro'
  ],
  seedance: [
    DEFAULT_SEEDANCE_MODEL,
    'doubao-seedance-2-5-260628',
    'doubao-seedance-2-0-fast-260128',
    'doubao-seedance-2-0-mini-260615',
    'dreamina-seedance-2-0-260128',
    'doubao-seedance-1-0-pro'
  ],
  kling: [DEFAULT_KLING_MODEL, 'kling-v3', 'kling-v2-6', 'kling-v2-1-master'],
  dashscope: ['wan3.0-video-prime', 'wan2.7-i2v', 'wan2.7-t2v', 'wan2.6-i2v'],
  zhipu: ['cogvideox-3', 'cogvideox-2', 'cogvideox-flash'],
  minimax: [
    'MiniMax-H3',
    'MiniMax-Hailuo-2.3',
    'MiniMax-Hailuo-2.3-Fast',
    'video-01'
  ],
  siliconflow: [
    'Wan-AI/Wan2.1-I2V-14B-720P',
    'Wan-AI/Wan2.1-T2V-14B',
    'tencent/HunyuanVideo'
  ],
  fal: [
    DEFAULT_FAL_VIDEO_MODEL,
    'fal-ai/veo3',
    'fal-ai/bytedance/seedance/v1/pro/image-to-video',
    'fal-ai/wan-i2v',
    'fal-ai/minimax/hailuo-02/standard/image-to-video'
  ]
}

export function suggestedChatModels(preset: LlmProviderPreset): readonly string[] {
  return CHAT_MODEL_SUGGESTIONS[preset] ?? []
}

export function effectiveMediaProviderKey(
  channelProvider: string | null | undefined,
  llmProvider: LlmProviderPreset
): string {
  if (!channelProvider || channelProvider === 'same-as-llm') {
    return llmProvider
  }
  return channelProvider
}

export function suggestedImageModels(
  imageProvider: string | null | undefined,
  llmProvider: LlmProviderPreset
): readonly string[] {
  const key = effectiveMediaProviderKey(imageProvider, llmProvider)
  return IMAGE_MODELS_BY_PROVIDER[key] ?? []
}

export function suggestedVideoModels(
  videoProvider: string | null | undefined,
  llmProvider: LlmProviderPreset
): readonly string[] {
  const key = effectiveMediaProviderKey(videoProvider, llmProvider)
  return VIDEO_MODELS_BY_PROVIDER[key] ?? []
}

/**
 * Default image model when `imageModel` is blank.
 * Preserves `chatModel` on `grok-gateway` / `custom`; maps specialized cloud
 * providers to their real image generation model ID instead of a text chat model.
 */
export function resolveDefaultImageModel(opts: {
  imageProvider: string | null | undefined
  llmProvider: LlmProviderPreset
  chatModel: string
}): string {
  const key = effectiveMediaProviderKey(opts.imageProvider, opts.llmProvider)
  if (key === 'grok-gateway' || key === 'custom' || key === 'stable-diffusion') {
    return opts.chatModel
  }
  return IMAGE_MODELS_BY_PROVIDER[key]?.[0] ?? opts.chatModel
}

/**
 * Default video model when `videoModel` is blank.
 */
export function resolveDefaultVideoModel(opts: {
  videoProvider: string | null | undefined
  llmProvider: LlmProviderPreset
  chatModel: string
}): string {
  const key = effectiveMediaProviderKey(opts.videoProvider, opts.llmProvider)
  if (
    key === 'grok-gateway' ||
    key === 'custom' ||
    key === 'stub' ||
    key === 'stable-diffusion'
  ) {
    return opts.chatModel
  }
  return VIDEO_MODELS_BY_PROVIDER[key]?.[0] ?? opts.chatModel
}
