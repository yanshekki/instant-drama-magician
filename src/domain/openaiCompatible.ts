/**
 * OpenAI-compatible & multi-cloud AI endpoints catalog (2026).
 *
 * Chat uses POST {baseUrl}/chat/completions across all presets (including
 * Google Gemini, Anthropic, Volcengine Ark, DashScope, Zhipu, MiniMax, etc.).
 * Image & Video channels combine OpenAI-compatible endpoints with native
 * provider adapters (Gemini/Imagen/Veo, Seedream/Seedance, xAI Imagine,
 * DashScope Wan, MiniMax Hailuo, Zhipu CogVideoX, SiliconFlow, Kling, fal.ai, SD/ComfyUI).
 */

import {
  GROK_GATEWAY_BASE_URL,
  GROK_GATEWAY_VIDEO_PATH,
  LEGACY_GROK_BASE_URL,
  LEGACY_GROK_VIDEO_PATH,
  adminUrlFromBase
} from './gatewayDefaults'

export type LlmProviderPreset =
  | 'grok-gateway'
  | 'hermes-proxy'
  | 'openai'
  | 'google-openai'
  | 'anthropic'
  | 'openrouter'
  | 'xai'
  | 'volcengine'
  | 'dashscope'
  | 'zhipu'
  | 'minimax'
  | 'siliconflow'
  | 'deepseek'
  | 'kimi'
  | 'groq'
  | 'cerebras'
  | 'fireworks'
  | 'together'
  | 'mistral'
  | 'perplexity'
  | 'sambanova'
  | 'ollama'
  | 'lmstudio'
  | 'vllm'
  | 'custom'

/** Dedicated media channel providers (not chat presets). */
export type SpecialChannelProvider =
  | 'seedance'
  | 'seedream'
  | 'kling'
  | 'fal'
  | 'stable-diffusion'

/** Volcengine Ark (China) — Doubao / Seedance / Seedream */
export const VOLC_ARK_BASE_URL = 'https://ark.cn-beijing.volces.com/api/v3'
/** BytePlus ModelArk (intl) — alternate base users may paste */
export const BYTEPLUS_ARK_BASE_URL =
  'https://ark.ap-southeast.bytepluses.com/api/v3'
export const KLING_BASE_URL = 'https://api-singapore.klingai.com'
export const FAL_IMAGE_BASE_URL = 'https://fal.run'
export const FAL_VIDEO_BASE_URL = 'https://queue.fal.run'

export const DEFAULT_SEEDANCE_MODEL = 'doubao-seedance-2-0-260128'
export const DEFAULT_SEEDREAM_MODEL = 'doubao-seedream-5-0'
export const DEFAULT_KLING_MODEL = 'kling-v4'
export const DEFAULT_FAL_IMAGE_MODEL = 'fal-ai/flux-pro/v1.1-ultra'
export const DEFAULT_FAL_VIDEO_MODEL =
  'fal-ai/kling-video/v2.1/master/image-to-video'

export type LlmProviderGroup = 'recommended' | 'cloud' | 'local' | 'advanced'

export interface ProviderCaps {
  chat: boolean
  /** Supported by this app's OpenAI-compat or native cloud image adapter */
  image: boolean
  /** Supported by this app's OpenAI /videos, Seedance, SD, or CloudAsyncVideoProvider */
  video: boolean
}

export interface LlmPresetDef {
  id: LlmProviderPreset
  group: LlmProviderGroup
  /** i18n: settings.llmPreset.<labelKey> */
  labelKey: string
  /** i18n: settings.llmPresetHint.<labelKey> */
  hintKey: string
  baseUrl: string
  defaultModel: string
  docsUrl: string
  caps: ProviderCaps
  /** true = API key optional (local servers) */
  keyOptional?: boolean
  /** Host fingerprint fragments for inferLlmPreset */
  match?: string[]
}

export const OPENAI_API_BASE_URL = 'https://api.openai.com/v1'

export const LLM_PRESET_CATALOG: readonly LlmPresetDef[] = [
  // ── Recommended ────────────────────────────────────────────
  {
    id: 'grok-gateway',
    group: 'recommended',
    labelKey: 'grokGateway',
    hintKey: 'grokGateway',
    baseUrl: GROK_GATEWAY_BASE_URL,
    defaultModel: 'grok-4.7',
    docsUrl: 'https://docs.x.ai/docs',
    caps: { chat: true, image: true, video: true },
    match: ['127.0.0.1:3847', 'localhost:3847', '127.0.0.1:39281']
  },
  {
    id: 'hermes-proxy',
    group: 'recommended',
    labelKey: 'hermesProxy',
    hintKey: 'hermesProxy',
    baseUrl: 'http://127.0.0.1:8645/v1',
    defaultModel: 'grok-4.7',
    docsUrl: 'https://nousresearch.com',
    caps: { chat: true, image: true, video: false },
    keyOptional: true,
    match: ['127.0.0.1:8645', 'localhost:8645']
  },
  {
    id: 'openai',
    group: 'recommended',
    labelKey: 'openai',
    hintKey: 'openai',
    baseUrl: OPENAI_API_BASE_URL,
    defaultModel: 'gpt-6-luna',
    docsUrl: 'https://platform.openai.com/docs/api-reference',
    caps: { chat: true, image: true, video: true },
    match: ['api.openai.com']
  },
  {
    id: 'google-openai',
    group: 'recommended',
    labelKey: 'googleOpenai',
    hintKey: 'googleOpenai',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-3.8-flash',
    docsUrl: 'https://ai.google.dev/gemini-api/docs/openai',
    caps: { chat: true, image: true, video: true },
    match: ['generativelanguage.googleapis.com']
  },
  {
    id: 'anthropic',
    group: 'recommended',
    labelKey: 'anthropic',
    hintKey: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-sonnet-5-5',
    docsUrl: 'https://docs.anthropic.com/en/api/openai-sdk',
    caps: { chat: true, image: false, video: false },
    match: ['api.anthropic.com']
  },
  {
    id: 'openrouter',
    group: 'recommended',
    labelKey: 'openrouter',
    hintKey: 'openrouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'google/gemini-3.8-flash',
    docsUrl: 'https://openrouter.ai/docs',
    caps: { chat: true, image: true, video: false },
    match: ['openrouter.ai']
  },

  // ── Cloud API (Global + Asia/China Multimodal) ─────────────
  {
    id: 'xai',
    group: 'cloud',
    labelKey: 'xai',
    hintKey: 'xai',
    baseUrl: 'https://api.x.ai/v1',
    defaultModel: 'grok-4.7',
    docsUrl: 'https://docs.x.ai/docs',
    caps: { chat: true, image: true, video: true },
    match: ['api.x.ai']
  },
  {
    id: 'volcengine',
    group: 'cloud',
    labelKey: 'volcengine',
    hintKey: 'volcengine',
    baseUrl: VOLC_ARK_BASE_URL,
    defaultModel: 'doubao-seed-2-1-pro-260915',
    docsUrl: 'https://www.volcengine.com/docs/82379',
    caps: { chat: true, image: true, video: true },
    match: ['volces.com', 'bytepluses.com']
  },
  {
    id: 'dashscope',
    group: 'cloud',
    labelKey: 'dashscope',
    hintKey: 'dashscope',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    defaultModel: 'qwen4-max',
    docsUrl: 'https://help.aliyun.com/zh/model-studio/',
    caps: { chat: true, image: true, video: true },
    match: ['dashscope.aliyuncs.com', 'dashscope-intl.aliyuncs.com']
  },
  {
    id: 'zhipu',
    group: 'cloud',
    labelKey: 'zhipu',
    hintKey: 'zhipu',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    defaultModel: 'glm-5.4',
    docsUrl: 'https://open.bigmodel.cn/dev/api',
    caps: { chat: true, image: true, video: true },
    match: ['open.bigmodel.cn', 'api.z.ai']
  },
  {
    id: 'minimax',
    group: 'cloud',
    labelKey: 'minimax',
    hintKey: 'minimax',
    baseUrl: 'https://api.minimax.io/v1',
    defaultModel: 'MiniMax-M4',
    docsUrl: 'https://platform.minimax.io/docs',
    caps: { chat: true, image: true, video: true },
    match: ['api.minimax.io', 'api.minimaxi.com', 'api.minimaxi.chat']
  },
  {
    id: 'siliconflow',
    group: 'cloud',
    labelKey: 'siliconflow',
    hintKey: 'siliconflow',
    baseUrl: 'https://api.siliconflow.cn/v1',
    defaultModel: 'Qwen/Qwen4-35B-A3B',
    docsUrl: 'https://docs.siliconflow.cn',
    caps: { chat: true, image: true, video: true },
    match: ['api.siliconflow.cn', 'api.siliconflow.com']
  },
  {
    id: 'deepseek',
    group: 'cloud',
    labelKey: 'deepseek',
    hintKey: 'deepseek',
    baseUrl: 'https://api.deepseek.com/v1',
    defaultModel: 'deepseek-chat',
    docsUrl: 'https://api-docs.deepseek.com',
    caps: { chat: true, image: false, video: false },
    match: ['api.deepseek.com']
  },
  {
    id: 'kimi',
    group: 'cloud',
    labelKey: 'kimi',
    hintKey: 'kimi',
    baseUrl: 'https://api.moonshot.ai/v1',
    defaultModel: 'kimi-k3.1-pro',
    docsUrl: 'https://platform.kimi.ai/docs/overview',
    caps: { chat: true, image: false, video: false },
    match: ['api.moonshot.ai', 'api.moonshot.cn', 'platform.moonshot']
  },
  {
    id: 'groq',
    group: 'cloud',
    labelKey: 'groq',
    hintKey: 'groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    docsUrl: 'https://console.groq.com/docs/quickstart',
    caps: { chat: true, image: false, video: false },
    match: ['api.groq.com']
  },
  {
    id: 'cerebras',
    group: 'cloud',
    labelKey: 'cerebras',
    hintKey: 'cerebras',
    baseUrl: 'https://api.cerebras.ai/v1',
    defaultModel: 'llama-3.3-70b',
    docsUrl: 'https://inference-docs.cerebras.ai',
    caps: { chat: true, image: false, video: false },
    match: ['api.cerebras.ai']
  },
  {
    id: 'fireworks',
    group: 'cloud',
    labelKey: 'fireworks',
    hintKey: 'fireworks',
    baseUrl: 'https://api.fireworks.ai/inference/v1',
    defaultModel: 'accounts/fireworks/models/deepseek-v3',
    docsUrl: 'https://docs.fireworks.ai',
    caps: { chat: true, image: true, video: false },
    match: ['api.fireworks.ai']
  },
  {
    id: 'together',
    group: 'cloud',
    labelKey: 'together',
    hintKey: 'together',
    baseUrl: 'https://api.together.xyz/v1',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    docsUrl: 'https://docs.together.ai',
    caps: { chat: true, image: true, video: false },
    match: ['api.together.xyz', 'together.xyz']
  },
  {
    id: 'mistral',
    group: 'cloud',
    labelKey: 'mistral',
    hintKey: 'mistral',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-large-latest',
    docsUrl: 'https://docs.mistral.ai',
    caps: { chat: true, image: false, video: false },
    match: ['api.mistral.ai']
  },
  {
    id: 'perplexity',
    group: 'cloud',
    labelKey: 'perplexity',
    hintKey: 'perplexity',
    baseUrl: 'https://api.perplexity.ai',
    defaultModel: 'sonar-pro',
    docsUrl: 'https://docs.perplexity.ai',
    caps: { chat: true, image: false, video: false },
    match: ['api.perplexity.ai']
  },
  {
    id: 'sambanova',
    group: 'cloud',
    labelKey: 'sambanova',
    hintKey: 'sambanova',
    baseUrl: 'https://api.sambanova.ai/v1',
    defaultModel: 'Meta-Llama-3.3-70B-Instruct',
    docsUrl: 'https://docs.sambanova.ai',
    caps: { chat: true, image: false, video: false },
    match: ['api.sambanova.ai']
  },

  // ── Local Self-Hosted ──────────────────────────────────────
  {
    id: 'ollama',
    group: 'local',
    labelKey: 'ollama',
    hintKey: 'ollama',
    baseUrl: 'http://127.0.0.1:11434/v1',
    defaultModel: 'qwen3:14b',
    docsUrl: 'https://github.com/ollama/ollama/blob/main/docs/openai.md',
    caps: { chat: true, image: false, video: false },
    keyOptional: true,
    match: ['127.0.0.1:11434', 'localhost:11434']
  },
  {
    id: 'lmstudio',
    group: 'local',
    labelKey: 'lmstudio',
    hintKey: 'lmstudio',
    baseUrl: 'http://127.0.0.1:1234/v1',
    defaultModel: 'local-model',
    docsUrl: 'https://lmstudio.ai/docs',
    caps: { chat: true, image: false, video: false },
    keyOptional: true,
    match: ['127.0.0.1:1234', 'localhost:1234']
  },
  {
    id: 'vllm',
    group: 'local',
    labelKey: 'vllm',
    hintKey: 'vllm',
    baseUrl: 'http://127.0.0.1:8000/v1',
    defaultModel: 'local-model',
    docsUrl: 'https://docs.vllm.ai/en/latest/serving/openai_compatible_server.html',
    caps: { chat: true, image: false, video: false },
    keyOptional: true,
    match: ['127.0.0.1:8000', 'localhost:8000']
  },

  // ── Advanced / Aggregators (OneAPI, NewAPI, LiteLLM, Azure) ─
  {
    id: 'custom',
    group: 'advanced',
    labelKey: 'custom',
    hintKey: 'custom',
    baseUrl: '',
    defaultModel: '',
    docsUrl: 'https://platform.openai.com/docs/api-reference',
    caps: { chat: true, image: true, video: true }
  }
] as const

export const LLM_PRESET_OPTIONS = LLM_PRESET_CATALOG.map((p) => ({
  id: p.id,
  labelKey: p.labelKey,
  group: p.group
}))

export const LLM_GROUP_ORDER: LlmProviderGroup[] = [
  'recommended',
  'cloud',
  'local',
  'advanced'
]

export interface LlmEndpointFields {
  llmProvider: LlmProviderPreset
  baseUrl: string
  videoPath: string
  model: string
}

export function getLlmPresetDef(
  id: string | null | undefined
): LlmPresetDef | undefined {
  return LLM_PRESET_CATALOG.find((p) => p.id === id)
}

export function isLlmProviderPreset(id: string): id is LlmProviderPreset {
  return LLM_PRESET_CATALOG.some((p) => p.id === id)
}

/** Normalize unknown saved ids (older enum values still work). */
export function coerceLlmProviderPreset(
  id: string | null | undefined,
  baseUrl?: string
): LlmProviderPreset {
  if (id && isLlmProviderPreset(id)) return id
  if (baseUrl) return inferLlmPreset(baseUrl)
  return 'grok-gateway'
}

/** Apply preset URLs/models. Custom leaves URLs as-is. */
export function applyLlmPreset<T extends LlmEndpointFields>(
  settings: T,
  preset: LlmProviderPreset
): T {
  const def = getLlmPresetDef(preset)
  if (!def || preset === 'custom') {
    return { ...settings, llmProvider: 'custom' }
  }

  const shouldResetModel =
    !settings.model?.trim() || modelLooksForeign(settings.model, preset)

  return {
    ...settings,
    llmProvider: preset,
    baseUrl: def.baseUrl,
    videoPath:
      preset === 'grok-gateway'
        ? GROK_GATEWAY_VIDEO_PATH
        : `${def.baseUrl.replace(/\/+$/, '')}/videos`,
    model: shouldResetModel ? def.defaultModel : settings.model
  }
}

const KNOWN_FAMILY_PREFIXES: Array<{
  presets: LlmProviderPreset[]
  test: (m: string) => boolean
}> = [
  {
    presets: ['grok-gateway', 'xai'],
    test: (m) => m.startsWith('grok-') || m === 'grok-cli'
  },
  {
    presets: ['openai'],
    test: (m) => m.startsWith('gpt-') || m.startsWith('o1') || m.startsWith('o3') || m.startsWith('o4')
  },
  {
    presets: ['google-openai'],
    test: (m) => m.startsWith('gemini-')
  },
  {
    presets: ['anthropic'],
    test: (m) => m.startsWith('claude-')
  },
  {
    presets: ['kimi'],
    test: (m) => m.startsWith('kimi-') || m.startsWith('moonshot-')
  },
  {
    presets: ['deepseek'],
    test: (m) => m.startsWith('deepseek-')
  },
  {
    presets: ['volcengine'],
    test: (m) => m.startsWith('doubao-') || m.startsWith('ep-')
  },
  {
    presets: ['dashscope'],
    test: (m) => m.startsWith('qwen') || m.startsWith('qwq')
  },
  {
    presets: ['zhipu'],
    test: (m) => m.startsWith('glm-')
  },
  {
    presets: ['minimax'],
    test: (m) => m.startsWith('minimax-')
  },
  {
    presets: ['mistral'],
    test: (m) => m.startsWith('mistral-') || m.startsWith('pixtral-') || m.startsWith('codestral')
  },
  {
    presets: ['perplexity'],
    test: (m) => m.startsWith('sonar')
  },
  {
    presets: ['lmstudio', 'vllm'],
    test: (m) => m === 'local-model'
  }
]

function modelLooksForeign(model: string, preset: LlmProviderPreset): boolean {
  const m = model.trim().toLowerCase()
  if (preset === 'openrouter' || preset === 'hermes-proxy') return false
  for (const fam of KNOWN_FAMILY_PREFIXES) {
    if (fam.test(m) && !fam.presets.includes(preset)) {
      // Allow open-weight llama/qwen/deepseek on aggregators & local runtimes
      if (
        (m.startsWith('deepseek-') || m.startsWith('qwen')) &&
        ['groq', 'cerebras', 'fireworks', 'together', 'siliconflow', 'sambanova', 'ollama', 'lmstudio', 'vllm', 'volcengine'].includes(
          preset
        )
      ) {
        continue
      }
      return true
    }
  }
  if (
    (preset === 'openai' || preset === 'kimi') &&
    m.includes('llama')
  ) {
    return true
  }
  return false
}

export function inferLlmPreset(baseUrl: string): LlmProviderPreset {
  const n = normalize(baseUrl)
  if (!n) return 'custom'
  if (
    n === normalize(GROK_GATEWAY_BASE_URL) ||
    n === normalize(LEGACY_GROK_BASE_URL)
  ) {
    return 'grok-gateway'
  }
  for (const def of LLM_PRESET_CATALOG) {
    if (def.id === 'custom' || def.id === 'grok-gateway') continue
    if (def.match?.some((frag) => n.includes(frag.toLowerCase()))) {
      return def.id
    }
  }
  return 'custom'
}

export function llmPresetHintKey(preset: LlmProviderPreset): string {
  const def = getLlmPresetDef(preset)
  return def ? `llmPresetHint.${def.hintKey}` : 'llmPresetHint.custom'
}

export function supportsLocalAdmin(preset: LlmProviderPreset): boolean {
  return preset === 'grok-gateway'
}

export function supportsOpenAiVideosPath(preset: LlmProviderPreset): boolean {
  return preset === 'grok-gateway' || preset === 'custom'
}

export function providerCaps(preset: LlmProviderPreset): ProviderCaps {
  return (
    getLlmPresetDef(preset)?.caps ?? {
      chat: true,
      image: false,
      video: false
    }
  )
}

/** Presets that expose image generation for this app. */
export function imageCapablePresets(): LlmPresetDef[] {
  return LLM_PRESET_CATALOG.filter((p) => p.caps.image)
}

/** Presets that expose video generation for this app. */
export function videoCapablePresets(): LlmPresetDef[] {
  return LLM_PRESET_CATALOG.filter((p) => p.caps.video)
}

export function isSpecialChannelProvider(
  id: string | null | undefined
): id is SpecialChannelProvider {
  return (
    id === 'seedance' ||
    id === 'seedream' ||
    id === 'kling' ||
    id === 'fal' ||
    id === 'stable-diffusion'
  )
}

export function isImageCapableProvider(
  id: string | null | undefined
): boolean {
  if (!id || id === 'same-as-llm') return true
  if (id === 'seedream' || id === 'fal' || id === 'stable-diffusion') {
    return true
  }
  return isLlmProviderPreset(id) && providerCaps(id).image
}

export function isVideoCapableProvider(
  id: string | null | undefined
): boolean {
  if (!id || id === 'same-as-llm' || id === 'stub') return true
  if (
    id === 'seedance' ||
    id === 'kling' ||
    id === 'fal' ||
    id === 'stable-diffusion'
  ) {
    return true
  }
  return isLlmProviderPreset(id) && providerCaps(id).video
}

export function providerDocsUrl(preset: LlmProviderPreset): string {
  return (
    getLlmPresetDef(preset)?.docsUrl ??
    'https://platform.openai.com/docs/api-reference'
  )
}

export function providerKeyOptional(preset: LlmProviderPreset): boolean {
  return Boolean(getLlmPresetDef(preset)?.keyOptional)
}

export { adminUrlFromBase, LEGACY_GROK_VIDEO_PATH }

function normalize(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase()
}
