/**
 * Multi-cloud image generation & reference-edit helpers:
 *  - Google Gemini multimodal native image gen/edit (`gemini-2.5-flash-image` / Nano Banana)
 *  - fal.ai synchronous / model-endpoint image gen (`https://fal.run/{model}`)
 *  - Universal `data[0].url` → base64 downloader & strict-parameter retry helper
 *    for OpenAI-compatible image providers (`gpt-image-*`, SiliconFlow, Zhipu, MiniMax, xAI, Seedream, OpenRouter).
 */
import { AppError, mapChatHttpStatus } from '../../types/errors'
import { fetchUntrustedHttps } from '../../domain/outboundUrl'

export type CloudImageFlavor = 'gemini-native' | 'fal' | 'openai-compat'

export interface ImageGenOutput {
  b64: string
  mime: string
  sizeUsed: string
  aspectUsed: string
}

export function detectImageFlavor(opts: {
  provider: string
  baseUrl: string
  model: string
}): CloudImageFlavor {
  const b = opts.baseUrl.toLowerCase()
  const m = opts.model.trim().toLowerCase()
  if (opts.provider === 'fal' || b.includes('fal.run')) {
    return 'fal'
  }
  if (b.includes('generativelanguage.googleapis.com') && m.startsWith('gemini-')) {
    return 'gemini-native'
  }
  return 'openai-compat'
}

export function shouldRetryStrictImageBody(
  status: number,
  bodyText: string
): boolean {
  if (status !== 400) return false
  return /response_format|aspect_ratio|unknown parameter|extra_forbidden|unrecognized/i.test(
    bodyText
  )
}

export async function resolveImagePayloadBytes(
  item: { b64_json?: string; url?: string } | undefined,
  fetchFn: typeof fetch = fetch,
  timeoutMs = 60_000
): Promise<{ b64: string; mime: string } | null> {
  if (item?.b64_json?.trim()) {
    return { b64: item.b64_json.trim(), mime: 'image/png' }
  }
  const url = item?.url?.trim()
  if (!url) return null
  if (url.startsWith('data:')) {
    const m = /^data:([^;]+);base64,(.+)$/s.exec(url)
    if (!m) return null
    return { b64: m[2], mime: m[1] || 'image/png' }
  }
  const res = await fetchUntrustedHttps(url, {
    fetchImpl: fetchFn,
    signal: AbortSignal.timeout(timeoutMs)
  })
  if (!res.ok) {
    throw new AppError(
      'AI_FAILED',
      'errors.imageDownloadFailed',
      `HTTP ${res.status}`
    )
  }
  const ct = (res.headers.get('content-type') || 'image/png').split(';')[0]!.trim()
  const buf = Buffer.from(await res.arrayBuffer())
  return { b64: buf.toString('base64'), mime: ct || 'image/png' }
}

export async function generateGeminiNativeImage(opts: {
  apiKey: string
  model: string
  prompt: string
  size: string
  aspectRatio: string
  refImageBytes?: { bytes: Uint8Array; mime: string } | null
  timeoutMs: number
  fetchFn?: typeof fetch
}): Promise<ImageGenOutput> {
  const fetchImpl = opts.fetchFn ?? fetch
  const cleanModel = opts.model.replace(/^models\//, '').trim()
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:generateContent`

  const parts: Array<Record<string, unknown>> = []
  if (opts.refImageBytes) {
    parts.push({
      inlineData: {
        mimeType: opts.refImageBytes.mime || 'image/png',
        data: Buffer.from(opts.refImageBytes.bytes).toString('base64')
      }
    })
  }
  parts.push({ text: opts.prompt })

  const res = await fetchImpl(url, {
    method: 'POST',
    headers: {
      'x-goog-api-key': opts.apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        responseModalities: ['IMAGE', 'TEXT']
      }
    }),
    signal: AbortSignal.timeout(opts.timeoutMs)
  })

  if (!res.ok) {
    throw mapChatHttpStatus(res.status, await res.text())
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { data?: string; mimeType?: string }
        }>
      }
    }>
  }

  const imgPart = json.candidates?.[0]?.content?.parts?.find(
    (p) => p.inlineData?.data
  )?.inlineData
  if (!imgPart?.data) {
    throw new AppError(
      'AI_FAILED',
      'errors.imageApiNoB64',
      'Gemini returned no inline image data'
    )
  }

  return {
    b64: imgPart.data,
    mime: imgPart.mimeType || 'image/png',
    sizeUsed: opts.size,
    aspectUsed: opts.aspectRatio
  }
}

export async function generateFalImage(opts: {
  baseUrl: string
  apiKey: string
  model: string
  prompt: string
  size: string
  aspectRatio: string
  refImageBytes?: { bytes: Uint8Array; mime: string } | null
  timeoutMs: number
  fetchFn?: typeof fetch
}): Promise<ImageGenOutput> {
  const fetchImpl = opts.fetchFn ?? fetch
  const base = opts.baseUrl.replace(/\/+$/, '') || 'https://fal.run'
  const cleanModel = opts.model.replace(/^\/+/, '').trim() || 'fal-ai/flux/dev'
  const imageSize =
    opts.aspectRatio === '9:16'
      ? 'portrait_16_9'
      : opts.aspectRatio === '1:1'
        ? 'square_hd'
        : 'landscape_16_9'

  const body: Record<string, unknown> = {
    prompt: opts.prompt,
    image_size: imageSize,
    num_images: 1
  }
  if (opts.refImageBytes) {
    const b64 = Buffer.from(opts.refImageBytes.bytes).toString('base64')
    body.image_url = `data:${opts.refImageBytes.mime || 'image/png'};base64,${b64}`
  }

  const res = await fetchImpl(`${base}/${cleanModel}`, {
    method: 'POST',
    headers: {
      Authorization: `Key ${opts.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(opts.timeoutMs)
  })

  if (!res.ok) {
    throw mapChatHttpStatus(res.status, await res.text())
  }

  const json = (await res.json()) as {
    images?: Array<{ url?: string }>
    image?: { url?: string }
  }
  const firstUrl = json.images?.[0]?.url || json.image?.url
  const resolved = await resolveImagePayloadBytes(
    { url: firstUrl },
    fetchImpl,
    opts.timeoutMs
  )
  if (!resolved) {
    throw new AppError(
      'AI_FAILED',
      'errors.imageApiNoB64',
      'fal.ai returned no image URL'
    )
  }
  return {
    b64: resolved.b64,
    mime: resolved.mime,
    sizeUsed: opts.size,
    aspectUsed: opts.aspectRatio
  }
}
