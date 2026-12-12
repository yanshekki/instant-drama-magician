import {
  GROK_GATEWAY_BASE_URL,
  GROK_GATEWAY_VIDEO_PATH
} from '../domain/gatewayDefaults'
import {
  isImageCapableProvider,
  isVideoCapableProvider,
  type LlmProviderPreset
} from '../domain/openaiCompatible'
import {
  coerceColorScheme,
  type ColorSchemePref
} from '../domain/colorScheme'
import {
  coerceUiLanguage,
  type UiLanguage
} from '../domain/uiLanguages'
import { getSheetVariant } from '../domain/characterSheetVariants'
import { getScenePlateVariant } from '../domain/scenePlateVariants'
import { getPropPlateVariant } from '../domain/propPlateVariants'
import {
  coerceContinuityMode,
  coerceMotionPriority,
  type ContinuityMode,
  type MotionPriority
} from '../domain/generationModes'
import {
  coerceLookPackId,
  type LookPackId
} from '../domain/lookPacks'
import { coerceGrokVideoVoice } from '../domain/grokVideoVoices'
import {
  clampSdCfg,
  clampSdDenoising,
  clampSdMotionBucket,
  clampSdSteps,
  clampSdVideoFps,
  coerceSdSampler,
  DEFAULT_SD_CFG,
  DEFAULT_SD_DENOISING,
  DEFAULT_SD_MOTION_BUCKET,
  DEFAULT_SD_MOTION_MODULE,
  DEFAULT_SD_NEGATIVE,
  DEFAULT_SD_SAMPLER,
  DEFAULT_SD_STEPS,
  DEFAULT_SD_VIDEO_FPS
} from '../domain/stableDiffusion'
import {
  clampChatTimeoutMs,
  clampImageTimeoutMs,
  clampVideoTimeoutSec,
  detectRequestWaitPreset,
  type RequestWaitPreset
} from '../domain/requestWait'

export type VideoMode = 'auto' | 'http' | 'stub'
export type ExportProfile = 'fast' | 'balanced'
export type TransitionMode = 'cut' | 'fade'
/** OpenAI-compat sizes accepted by Grok Gateway OPENAI_IMAGE_SIZES */
export type ImagePixelSize = '1024x1024' | '1792x1024' | '1024x1792'
export type { LlmProviderPreset }
export type { UiLanguage }
export type { ColorSchemePref }
export { UI_LANGUAGES, isUiLanguage, coerceUiLanguage } from '../domain/uiLanguages'
export {
  COLOR_SCHEME_PREFS,
  coerceColorScheme,
  isColorSchemePref
} from '../domain/colorScheme'

/** Image channel may share LLM endpoint or use its own (incl. Seedream / fal.ai / SD). */
export type ImageProviderMode =
  | 'same-as-llm'
  | LlmProviderPreset
  | 'seedream'
  | 'fal'
  | 'stable-diffusion'
/**
 * Video channel: inherit chat, stub placeholders, OpenAI-compatible/cloud preset, Seedance, Kling, fal.ai, or SD.
 */
export type VideoProviderMode =
  | 'same-as-llm'
  | 'stub'
  | LlmProviderPreset
  | 'seedance'
  | 'kling'
  | 'fal'
  | 'stable-diffusion'

export interface AppSettings {
  videoMode: VideoMode
  /**
   * LLM (chat) OpenAI-compatible preset.
   */
  llmProvider: LlmProviderPreset
  /** Chat base, e.g. http://127.0.0.1:3847/v1 */
  baseUrl: string
  videoPath: string
  apiKey: string
  model: string
  /** Chat completion timeout (ms) */
  chatTimeoutMs: number
  /** Fast / standard / patient / custom — chips on Settings → App. */
  requestWaitPreset: RequestWaitPreset

  /** Image generation endpoint (empty base/key → inherit LLM) */
  imageProvider: ImageProviderMode
  imageBaseUrl: string
  imageApiKey: string
  /** Channel model id when image ≠ chat (e.g. Seedream). Empty → provider default. */
  imageModel: string

  /** Video generation endpoint */
  videoProvider: VideoProviderMode
  videoBaseUrl: string
  videoApiKey: string
  /** Channel model id when video ≠ chat (e.g. Seedance). Empty → provider default. */
  videoModel: string

  defaultMaxClipSeconds: number
  burnSubtitles: boolean
  includeSilentAudio: boolean
  exportProfile: ExportProfile
  /** Video HTTP client */
  videoPollMs: number
  videoTimeoutSec: number
  videoMaxRetries: number
  videoConcurrency: number
  /** Audio */
  bgmPath: string | null
  bgmVolume: number
  /** Dialogue TTS level when mixed into final export (0–1) */
  dialogueVolume: number
  /** BGM multiplier while dialogue TTS plays (0–1) */
  duckRatio: number
  ttsEnabled: boolean
  ttsVoice: string
  ttsHttpUrl: string
  /** After export, reveal file in folder manager */
  openExportFolder: boolean
  /** UX */
  snapEnabled: boolean
  snapGridSec: number
  /** UI language (synced with i18n) */
  uiLanguage: UiLanguage
  /** Appearance: system (OS) | light | dark */
  colorScheme: ColorSchemePref
  /** OS notification when a long AI / export wait finishes */
  desktopNotifyEnabled: boolean
  /** Skip OS notification while the app window is focused and visible */
  desktopNotifyWhenUnfocusedOnly: boolean
  /** Also notify when the wait ends in failure (not user cancel) */
  desktopNotifyOnFailure: boolean
  /** Prefer a system alert sound when the OS supports it */
  desktopNotifySound: boolean
  /** Grok video clip aspect_ratio */
  aspectRatio: string
  /** Final export clip transition */
  transitionMode: TransitionMode
  transitionSec: number
  /** First-run UX */
  firstRunSeen: boolean
  /** Last generation used stub/degraded clips */
  lastGenerationDegraded: boolean

  // ── Photo / Image (Grok Imagine via /v1/images/*) ─────────
  /** Requested pixel size for bible / turnaround sheets (maps → 16:9) */
  imageSizeWide: ImagePixelSize
  /** Expression sheets (maps → 1:1) */
  imageSizeSquare: ImagePixelSize
  /** Costume / tall sheets (maps → 9:16) */
  imageSizeTall: ImagePixelSize
  /** 2× Lanczos + unsharp after gen (Grok native ~720p/1K) */
  imageEnhance: boolean
  /** Upscale only when longest edge is below this */
  imageEnhanceMaxEdge: number
  imageEnhanceScale: number
  /** Image gen / edit HTTP timeout (ms) */
  imageTimeoutMs: number
  /** Stable Diffusion WebUI / Stability extras */
  sdSteps: number
  sdCfgScale: number
  sdSampler: string
  sdDenoising: number
  sdNegativePrompt: string
  sdMotionBucket: number
  sdVideoFps: number
  sdMotionModule: string
  /** ComfyUI API-format workflow JSON with {{PROMPT}} placeholders (video). */
  sdComfyWorkflow: string

  /**
   * Timeline clip-to-clip lock.
   * storyboard = current refine UX (own still may win edit base).
   * chain-end = previous end-frame wins; Generate All is sequential.
   */
  continuityMode: ContinuityMode
  /** Raise bound action plates in polish / I2V ref order. */
  motionPriority: MotionPriority
  /** Auto-pick gallery identity pack + force multi-vision polish. */
  advancedIdentity: boolean
  /** Stitch multi refs into one edits-API plate. */
  identityCollage: boolean
  /** Built-in look pack id (follow-asset is a no-op overlay). */
  lookPackId: LookPackId
  /** Ask video providers for native audio when they support it. */
  generateAudio: boolean
  /** Grok reference_to_video preset voice when generateAudio is on. */
  grokVideoVoice: string
  /** Keep clip audio on export instead of stripping with -an. */
  preserveClipAudio: boolean

  // ── Embedded web server (browser remote control) ───────────
  /** When true, desktop app starts HTTP server for browser clients */
  webServerEnabled: boolean
  webServerPort: number
  /** 0.0.0.0 = LAN; 127.0.0.1 = this machine only */
  webServerHost: string
  /** Bearer token for browser login; required whenever the HTTP server is on */
  webServerAuthToken: string

  /**
   * Version of Disclaimer + Acceptable Use the user last accepted
   * (must match LEGAL_VERSION in domain/legal.ts).
   */
  legalAcceptedVersion: string | null
  /** ISO timestamp of last legal acceptance */
  legalAcceptedAt: string | null
}

/** Gateway-allowed OpenAI-style sizes (pixel request; Grok maps to aspect). */
export const IMAGE_PIXEL_SIZES: ImagePixelSize[] = [
  '1024x1024',
  '1792x1024',
  '1024x1792'
]

export const VIDEO_ASPECT_RATIOS = ['16:9', '9:16', '1:1', '4:3', '3:4'] as const

export const DEFAULT_SETTINGS: AppSettings = {
  videoMode: 'auto',
  llmProvider: 'grok-gateway',
  baseUrl: GROK_GATEWAY_BASE_URL,
  videoPath: GROK_GATEWAY_VIDEO_PATH,
  /** Placeholder — paste key for selected provider */
  apiKey: '',
  model: 'grok-4.5',
  chatTimeoutMs: 120_000,
  requestWaitPreset: 'standard',
  imageProvider: 'same-as-llm',
  imageBaseUrl: '',
  imageApiKey: '',
  imageModel: '',
  videoProvider: 'same-as-llm',
  videoBaseUrl: '',
  videoApiKey: '',
  videoModel: '',
  defaultMaxClipSeconds: 6,
  burnSubtitles: true,
  includeSilentAudio: true,
  exportProfile: 'balanced',
  videoPollMs: 2000,
  videoTimeoutSec: 300,
  videoMaxRetries: 3,
  videoConcurrency: 1,
  bgmPath: null,
  bgmVolume: 0.25,
  dialogueVolume: 1,
  duckRatio: 0.35,
  ttsEnabled: false,
  ttsVoice: 'default',
  ttsHttpUrl: '',
  openExportFolder: true,
  snapEnabled: true,
  snapGridSec: 0.5,
  uiLanguage: 'zh-HK',
  colorScheme: 'system',
  desktopNotifyEnabled: true,
  desktopNotifyWhenUnfocusedOnly: true,
  desktopNotifyOnFailure: true,
  desktopNotifySound: true,
  aspectRatio: '16:9',
  transitionMode: 'fade',
  transitionSec: 0.3,
  firstRunSeen: false,
  lastGenerationDegraded: false,
  // Photo defaults — max supported sizes per layout
  imageSizeWide: '1792x1024',
  imageSizeSquare: '1024x1024',
  imageSizeTall: '1024x1792',
  imageEnhance: true,
  imageEnhanceMaxEdge: 1600,
  imageEnhanceScale: 2,
  imageTimeoutMs: 300_000,
  sdSteps: DEFAULT_SD_STEPS,
  sdCfgScale: DEFAULT_SD_CFG,
  sdSampler: DEFAULT_SD_SAMPLER,
  sdDenoising: DEFAULT_SD_DENOISING,
  sdNegativePrompt: DEFAULT_SD_NEGATIVE,
  sdMotionBucket: DEFAULT_SD_MOTION_BUCKET,
  sdVideoFps: DEFAULT_SD_VIDEO_FPS,
  sdMotionModule: DEFAULT_SD_MOTION_MODULE,
  sdComfyWorkflow: '',
  continuityMode: 'storyboard',
  motionPriority: 'default',
  advancedIdentity: false,
  identityCollage: false,
  lookPackId: 'follow-asset',
  generateAudio: false,
  grokVideoVoice: 'ara',
  preserveClipAudio: false,
  webServerEnabled: false,
  webServerPort: 8787,
  webServerHost: '127.0.0.1',
  webServerAuthToken: '',
  legalAcceptedVersion: null,
  legalAcceptedAt: null
}

/** Keys that belong to the Video settings card (for “reset defaults”). */
export const VIDEO_SETTING_KEYS = [
  'videoMode',
  'videoPath',
  'aspectRatio',
  'videoConcurrency',
  'videoMaxRetries',
  'videoPollMs',
  'videoTimeoutSec',
  'defaultMaxClipSeconds',
  'continuityMode',
  'motionPriority',
  'generateAudio',
  'grokVideoVoice',
  'preserveClipAudio',
  'sdMotionBucket',
  'sdVideoFps',
  'sdMotionModule',
  'sdComfyWorkflow'
] as const satisfies ReadonlyArray<keyof AppSettings>

/** Keys that belong to the Photo settings card. */
export const PHOTO_SETTING_KEYS = [
  'imageSizeWide',
  'imageSizeSquare',
  'imageSizeTall',
  'imageEnhance',
  'imageEnhanceMaxEdge',
  'imageEnhanceScale',
  'imageTimeoutMs',
  'sdSteps',
  'sdCfgScale',
  'sdSampler',
  'sdDenoising',
  'sdNegativePrompt',
  'advancedIdentity',
  'identityCollage',
  'lookPackId'
] as const satisfies ReadonlyArray<keyof AppSettings>

export function pickDefaults<K extends keyof AppSettings>(
  keys: readonly K[]
): Pick<AppSettings, K> {
  const out = {} as Pick<AppSettings, K>
  for (const k of keys) {
    out[k] = DEFAULT_SETTINGS[k]
  }
  return out
}

export function applyVideoDefaults(s: AppSettings): AppSettings {
  return { ...s, ...pickDefaults(VIDEO_SETTING_KEYS) }
}

export function applyPhotoDefaults(s: AppSettings): AppSettings {
  return { ...s, ...pickDefaults(PHOTO_SETTING_KEYS) }
}

const VALID_IMAGE_SIZES = new Set<string>(IMAGE_PIXEL_SIZES)

function clampImageSize(
  v: unknown,
  fallback: ImagePixelSize
): ImagePixelSize {
  if (typeof v === 'string' && VALID_IMAGE_SIZES.has(v)) {
    return v as ImagePixelSize
  }
  return fallback
}

export function mergeSettings(partial?: Partial<AppSettings> | null): AppSettings {
  const merged = { ...DEFAULT_SETTINGS, ...(partial ?? {}) }
  // Backfill corrupt/empty from older settings files
  if (!merged.chatTimeoutMs || merged.chatTimeoutMs < 1000) {
    merged.chatTimeoutMs = DEFAULT_SETTINGS.chatTimeoutMs
  }
  merged.chatTimeoutMs = clampChatTimeoutMs(merged.chatTimeoutMs)
  if (!merged.llmProvider) {
    merged.llmProvider = DEFAULT_SETTINGS.llmProvider
  }
  if (!merged.imageProvider || !isImageCapableProvider(String(merged.imageProvider))) {
    // Empty, unknown, or chat-only (no OpenAI /images/* for this app)
    merged.imageProvider = DEFAULT_SETTINGS.imageProvider
  }
  if (merged.imageBaseUrl == null) merged.imageBaseUrl = ''
  if (merged.imageApiKey == null) merged.imageApiKey = ''
  if (merged.imageModel == null) merged.imageModel = ''
  if (!merged.videoProvider || !isVideoCapableProvider(String(merged.videoProvider))) {
    // Empty, unknown, or no OpenAI-style /videos for this app’s video client
    merged.videoProvider = DEFAULT_SETTINGS.videoProvider
  }
  if (merged.videoBaseUrl == null) merged.videoBaseUrl = ''
  if (merged.videoApiKey == null) merged.videoApiKey = ''
  if (merged.videoModel == null) merged.videoModel = ''
  merged.uiLanguage = coerceUiLanguage(
    merged.uiLanguage,
    DEFAULT_SETTINGS.uiLanguage
  )
  merged.colorScheme = coerceColorScheme(
    merged.colorScheme,
    DEFAULT_SETTINGS.colorScheme
  )
  if (!merged.videoPath?.trim()) {
    merged.videoPath = DEFAULT_SETTINGS.videoPath
  }
  if (!merged.baseUrl?.trim()) {
    merged.baseUrl = DEFAULT_SETTINGS.baseUrl
  }
  if (!merged.videoMode) {
    merged.videoMode = DEFAULT_SETTINGS.videoMode
  }
  if (!merged.aspectRatio?.trim()) {
    merged.aspectRatio = DEFAULT_SETTINGS.aspectRatio
  }
  if (!merged.videoConcurrency || merged.videoConcurrency < 1) {
    merged.videoConcurrency = DEFAULT_SETTINGS.videoConcurrency
  }
  if (merged.videoMaxRetries == null || merged.videoMaxRetries < 0) {
    merged.videoMaxRetries = DEFAULT_SETTINGS.videoMaxRetries
  }
  if (!merged.videoPollMs || merged.videoPollMs < 200) {
    merged.videoPollMs = DEFAULT_SETTINGS.videoPollMs
  }
  if (!merged.videoTimeoutSec || merged.videoTimeoutSec < 10) {
    merged.videoTimeoutSec = DEFAULT_SETTINGS.videoTimeoutSec
  }
  merged.videoTimeoutSec = clampVideoTimeoutSec(merged.videoTimeoutSec)
  if (
    !merged.defaultMaxClipSeconds ||
    ![5, 6, 8, 10, 15].includes(merged.defaultMaxClipSeconds)
  ) {
    merged.defaultMaxClipSeconds =
      merged.defaultMaxClipSeconds && merged.defaultMaxClipSeconds >= 8
        ? 10
        : DEFAULT_SETTINGS.defaultMaxClipSeconds
  }
  merged.imageSizeWide = clampImageSize(
    merged.imageSizeWide,
    DEFAULT_SETTINGS.imageSizeWide
  )
  merged.imageSizeSquare = clampImageSize(
    merged.imageSizeSquare,
    DEFAULT_SETTINGS.imageSizeSquare
  )
  merged.imageSizeTall = clampImageSize(
    merged.imageSizeTall,
    DEFAULT_SETTINGS.imageSizeTall
  )
  if (typeof merged.imageEnhance !== 'boolean') {
    merged.imageEnhance = DEFAULT_SETTINGS.imageEnhance
  }
  if (!merged.imageEnhanceMaxEdge || merged.imageEnhanceMaxEdge < 512) {
    merged.imageEnhanceMaxEdge = DEFAULT_SETTINGS.imageEnhanceMaxEdge
  }
  if (!merged.imageEnhanceScale || merged.imageEnhanceScale < 1) {
    merged.imageEnhanceScale = DEFAULT_SETTINGS.imageEnhanceScale
  }
  if (!merged.imageTimeoutMs || merged.imageTimeoutMs < 10_000) {
    merged.imageTimeoutMs = DEFAULT_SETTINGS.imageTimeoutMs
  } else if (merged.imageTimeoutMs === 180_000) {
    // Previous factory default — bump so existing installs match Gateway headroom.
    merged.imageTimeoutMs = DEFAULT_SETTINGS.imageTimeoutMs
  }
  merged.imageTimeoutMs = clampImageTimeoutMs(merged.imageTimeoutMs)
  merged.sdSteps = clampSdSteps(merged.sdSteps)
  merged.sdCfgScale = clampSdCfg(merged.sdCfgScale)
  merged.sdSampler = coerceSdSampler(merged.sdSampler)
  merged.sdDenoising = clampSdDenoising(merged.sdDenoising)
  if (typeof merged.sdNegativePrompt !== 'string') {
    merged.sdNegativePrompt = DEFAULT_SD_NEGATIVE
  }
  merged.sdMotionBucket = clampSdMotionBucket(merged.sdMotionBucket)
  merged.sdVideoFps = clampSdVideoFps(merged.sdVideoFps)
  if (typeof merged.sdMotionModule !== 'string' || !merged.sdMotionModule.trim()) {
    merged.sdMotionModule = DEFAULT_SD_MOTION_MODULE
  }
  if (typeof merged.sdComfyWorkflow !== 'string') {
    merged.sdComfyWorkflow = ''
  }
  merged.requestWaitPreset = detectRequestWaitPreset({
    chatTimeoutMs: merged.chatTimeoutMs,
    imageTimeoutMs: merged.imageTimeoutMs,
    videoTimeoutSec: merged.videoTimeoutSec
  })
  merged.continuityMode = coerceContinuityMode(merged.continuityMode)
  merged.motionPriority = coerceMotionPriority(merged.motionPriority)
  merged.lookPackId = coerceLookPackId(merged.lookPackId)
  if (typeof merged.advancedIdentity !== 'boolean') {
    merged.advancedIdentity = DEFAULT_SETTINGS.advancedIdentity
  }
  if (typeof merged.identityCollage !== 'boolean') {
    merged.identityCollage = DEFAULT_SETTINGS.identityCollage
  }
  if (typeof merged.generateAudio !== 'boolean') {
    merged.generateAudio = DEFAULT_SETTINGS.generateAudio
  }
  merged.grokVideoVoice = coerceGrokVideoVoice(merged.grokVideoVoice)
  if (typeof merged.preserveClipAudio !== 'boolean') {
    merged.preserveClipAudio = DEFAULT_SETTINGS.preserveClipAudio
  }
  if (typeof merged.desktopNotifyEnabled !== 'boolean') {
    merged.desktopNotifyEnabled = DEFAULT_SETTINGS.desktopNotifyEnabled
  }
  if (typeof merged.desktopNotifyWhenUnfocusedOnly !== 'boolean') {
    merged.desktopNotifyWhenUnfocusedOnly =
      DEFAULT_SETTINGS.desktopNotifyWhenUnfocusedOnly
  }
  if (typeof merged.desktopNotifyOnFailure !== 'boolean') {
    merged.desktopNotifyOnFailure = DEFAULT_SETTINGS.desktopNotifyOnFailure
  }
  if (typeof merged.desktopNotifySound !== 'boolean') {
    merged.desktopNotifySound = DEFAULT_SETTINGS.desktopNotifySound
  }
  if (typeof merged.webServerEnabled !== 'boolean') {
    merged.webServerEnabled = DEFAULT_SETTINGS.webServerEnabled
  }
  if (
    !merged.webServerPort ||
    merged.webServerPort < 1 ||
    merged.webServerPort > 65535
  ) {
    merged.webServerPort = DEFAULT_SETTINGS.webServerPort
  }
  if (!merged.webServerHost?.trim()) {
    merged.webServerHost = DEFAULT_SETTINGS.webServerHost
  }
  if (merged.webServerAuthToken == null) {
    merged.webServerAuthToken = ''
  }
  if (merged.legalAcceptedVersion === undefined) {
    merged.legalAcceptedVersion = null
  }
  if (merged.legalAcceptedAt === undefined) {
    merged.legalAcceptedAt = null
  }
  return merged
}

/** Resolve OpenAI-style size → Grok aspect_ratio. */
export function aspectFromImageSize(size: string): string {
  if (size === '1024x1792') return '9:16'
  if (size === '1024x1024') return '1:1'
  return '16:9'
}

/** Character sheet variant → configured pixel size. */
export function imageSizeForSheetVariant(
  settings: Pick<
    AppSettings,
    'imageSizeWide' | 'imageSizeSquare' | 'imageSizeTall'
  >,
  variant: string
): ImagePixelSize {
  const cls = getSheetVariant(variant).sizeClass
  if (cls === 'square') return settings.imageSizeSquare
  if (cls === 'tall') return settings.imageSizeTall
  return settings.imageSizeWide
}

/** Scene plate variant → configured pixel size. */
export function imageSizeForScenePlate(
  settings: Pick<
    AppSettings,
    'imageSizeWide' | 'imageSizeSquare' | 'imageSizeTall'
  >,
  variant: string
): ImagePixelSize {
  const cls = getScenePlateVariant(variant).sizeClass
  if (cls === 'square') return settings.imageSizeSquare
  if (cls === 'tall') return settings.imageSizeTall
  return settings.imageSizeWide
}

/** Prop plate → pixel size. */
export function imageSizeForPropPlate(
  settings: Pick<
    AppSettings,
    'imageSizeWide' | 'imageSizeSquare' | 'imageSizeTall'
  >,
  variant: string
): ImagePixelSize {
  const cls = getPropPlateVariant(variant).sizeClass
  if (cls === 'square') return settings.imageSizeSquare
  if (cls === 'tall') return settings.imageSizeTall
  return settings.imageSizeWide
}
