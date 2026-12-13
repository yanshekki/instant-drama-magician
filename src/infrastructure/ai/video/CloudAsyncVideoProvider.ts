/**
 * Multi-Cloud Asynchronous Video Provider (`CloudAsyncVideoProvider`).
 *
 * Implements native create → poll → download loops for major 2026 cloud video APIs:
 *  - `google-veo`: Google Gemini Veo (`:predictLongRunning` + `/v1beta/operations/...`)
 *  - `xai`: xAI Grok Imagine Video (`POST /v1/videos/generations` + `GET /v1/videos/{request_id}`)
 *  - `dashscope-wan`: Alibaba DashScope Wan 3.0 / 2.7 (`/api/v1/services/aigc/video-generation/video-synthesis` + `/api/v1/tasks/{id}`)
 *  - `minimax`: MiniMax Hailuo H3 / 2.3 (`POST /v1/video_generation` + `/v1/query/video_generation` + `/v1/files/retrieve`)
 *  - `zhipu`: Zhipu BigModel CogVideoX (`POST /videos/generations` + `GET /async-result/{id}`)
 *  - `siliconflow`: SiliconFlow (`POST /video/submit` + `POST /video/status`)
 *  - `kling`: Kuaishou Kling 4.0 / 3.0 (`POST /v1/videos/{image2video|text2video}` + `GET /v1/videos/{mode}/{id}`)
 *  - `fal`: fal.ai Queue (`POST https://queue.fal.run/{model}` + `status_url` + `response_url`)
 */
import { existsSync, readFileSync, writeFileSync } from 'fs'
import type { VideoGenRequest, VideoGenResult } from '../../../types/domain'
import { AppError, mapHttpStatusToVideoError } from '../../../types/errors'
import {
  assertFalQueueUrl,
  fetchUntrustedHttps
} from '../../../domain/outboundUrl'
import type { VideoProvider, VideoProviderStatus } from './types'
import { isRetryableError, sleep, withRetries } from './httpUtils'
import { mimeFromPath } from './SeedanceVideoProvider'
import {
  videoCreateAbortMs,
  videoDownloadAbortMs,
  videoPollAbortMs
} from '../../../domain/requestWait'

export type CloudVideoFlavor =
  | 'google-veo'
  | 'xai'
  | 'dashscope-wan'
  | 'minimax'
  | 'zhipu'
  | 'siliconflow'
  | 'kling'
  | 'fal'

export function detectCloudVideoFlavor(
  providerId: string | null | undefined,
  baseUrl: string
): CloudVideoFlavor | null {
  const p = (providerId ?? '').trim().toLowerCase()
  const b = baseUrl.trim().toLowerCase()

  if (p === 'kling' || b.includes('klingai.com')) return 'kling'
  if (p === 'fal' || b.includes('fal.run')) return 'fal'
  if (p === 'google-openai' || b.includes('generativelanguage.googleapis.com')) {
    return 'google-veo'
  }
  if (p === 'xai' || b.includes('api.x.ai')) return 'xai'
  if (p === 'dashscope' || b.includes('dashscope')) return 'dashscope-wan'
  if (p === 'minimax' || b.includes('minimax')) return 'minimax'
  if (p === 'zhipu' || b.includes('bigmodel.cn') || b.includes('api.z.ai')) {
    return 'zhipu'
  }
  if (p === 'siliconflow' || b.includes('siliconflow')) return 'siliconflow'
  return null
}

export interface CloudAsyncVideoOptions {
  flavor: CloudVideoFlavor
  baseUrl: string
  apiKey: string
  model: string
  pollMs?: number
  timeoutSec?: number
  maxRetries?: number
  aspectRatio?: string
  fetchImpl?: typeof fetch
}

function readRefDataUrl(filePath?: string | null): {
  dataUrl: string
  base64: string
  mime: string
} | null {
  if (!filePath || !existsSync(filePath)) return null
  const buf = readFileSync(filePath)
  const mime = mimeFromPath(filePath)
  const base64 = buf.toString('base64')
  return { dataUrl: `data:${mime};base64,${base64}`, base64, mime }
}

function dashscopeOrigin(baseUrl: string): string {
  try {
    return new URL(baseUrl).origin
  } catch {
    return 'https://dashscope.aliyuncs.com'
  }
}

export class CloudAsyncVideoProvider implements VideoProvider {
  readonly id: string
  readonly name: string
  private readonly flavor: CloudVideoFlavor
  private readonly baseUrl: string
  private readonly apiKey: string
  private readonly model: string
  private readonly pollMs: number
  private readonly timeoutSec: number
  private readonly maxRetries: number
  private readonly aspectRatio: string
  private readonly fetchFn: typeof fetch
  lastJobId: string | null = null
  lastJobStatus: string | null = null

  constructor(opts: CloudAsyncVideoOptions) {
    this.flavor = opts.flavor
    this.id = opts.flavor
    this.name = `Cloud Video (${opts.flavor})`
    this.baseUrl = opts.baseUrl.replace(/\/+$/, '')
    this.apiKey = opts.apiKey
    this.model = opts.model.trim()
    this.pollMs = opts.pollMs ?? 2000
    this.timeoutSec = opts.timeoutSec ?? 600
    this.maxRetries = opts.maxRetries ?? 2
    this.aspectRatio = opts.aspectRatio ?? '16:9'
    this.fetchFn = opts.fetchImpl ?? fetch.bind(globalThis)
  }

  async probe(): Promise<VideoProviderStatus> {
    if (!this.apiKey.trim()) {
      return {
        id: this.id,
        available: false,
        message: `No API key configured for ${this.flavor}`
      }
    }
    return {
      id: this.id,
      available: true,
      message: `${this.flavor} ready · ${this.model}`
    }
  }

  async generate(request: VideoGenRequest): Promise<VideoGenResult> {
    this.lastJobId = null
    this.lastJobStatus = null
    if (!this.apiKey.trim()) {
      throw new AppError(
        'AI_UNAUTHORIZED',
        'errors.noApiKey',
        `Set video API key for ${this.flavor}`
      )
    }

    return withRetries(
      async () => {
        const ref = readRefDataUrl(request.refImagePath)
        const ratio = request.aspectRatio ?? this.aspectRatio
        const seconds = Math.max(4, Math.min(30, Math.round(request.durationSeconds || 6)))

        const submitted = await this.submitTask({
          prompt: request.prompt.trim(),
          ratio,
          seconds,
          ref,
          generateAudio: request.generateAudio
        })
        this.lastJobId = submitted.jobId

        const videoUrl = await this.pollForVideoUrl(submitted)
        await this.downloadVideo(videoUrl, request.outputPath)
        return { outputPath: request.outputPath, jobId: submitted.jobId }
      },
      {
        maxRetries: this.maxRetries,
        shouldRetry: (e) => isRetryableError(e)
      }
    )
  }

  private authHeaders(): Record<string, string> {
    if (this.flavor === 'google-veo') {
      return { 'x-goog-api-key': this.apiKey }
    }
    if (this.flavor === 'fal') {
      return { Authorization: `Key ${this.apiKey}` }
    }
    return { Authorization: `Bearer ${this.apiKey}` }
  }

  private async submitTask(input: {
    prompt: string
    ratio: string
    seconds: number
    ref: { dataUrl: string; base64: string; mime: string } | null
    generateAudio?: boolean
  }): Promise<{
    jobId: string
    pollUrl: string
    responseUrl?: string
  }> {
    const headers: Record<string, string> = {
      ...this.authHeaders(),
      'Content-Type': 'application/json'
    }

    let createUrl = ''
    let body: Record<string, unknown> = {}
    let klingMode: 'image2video' | 'text2video' = 'text2video'

    switch (this.flavor) {
      case 'google-veo': {
        const cleanModel = this.model.replace(/^models\//, '') || 'veo-3.1-generate-preview'
        createUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModel)}:predictLongRunning`
        const instance: Record<string, unknown> = { prompt: input.prompt }
        if (input.ref) {
          instance.image = {
            bytesBase64Encoded: input.ref.base64,
            mimeType: input.ref.mime
          }
        }
        body = {
          instances: [instance],
          parameters: {
            sampleCount: 1,
            aspectRatio: input.ratio === '9:16' ? '9:16' : '16:9',
            durationSeconds: input.seconds >= 7 ? 8 : 6
          }
        }
        break
      }
      case 'xai': {
        createUrl = `${this.baseUrl}/videos/generations`
        body = {
          model: this.model || 'grok-imagine-video-1.5',
          prompt: input.prompt,
          duration: input.seconds,
          resolution: '720p',
          aspect_ratio: input.ratio,
          ...(input.ref ? { image_url: input.ref.dataUrl } : {})
        }
        break
      }
      case 'dashscope-wan': {
        const origin = dashscopeOrigin(this.baseUrl)
        createUrl = `${origin}/api/v1/services/aigc/video-generation/video-synthesis`
        headers['X-DashScope-Async'] = 'enable'
        const size =
          input.ratio === '9:16'
            ? '720*1280'
            : input.ratio === '1:1'
              ? '960*960'
              : '1280*720'
        body = {
          model: this.model || 'wan3.0-video-prime',
          input: {
            prompt: input.prompt,
            ...(input.ref ? { img_url: input.ref.dataUrl } : {})
          },
          parameters: {
            size,
            duration: input.seconds >= 8 ? 10 : 5
          }
        }
        break
      }
      case 'minimax': {
        createUrl = `${this.baseUrl}/video_generation`
        body = {
          model: this.model || 'MiniMax-H3',
          prompt: input.prompt,
          duration: input.seconds >= 8 ? 10 : 6,
          ...(input.ref ? { first_frame_image: input.ref.dataUrl } : {})
        }
        break
      }
      case 'zhipu': {
        createUrl = `${this.baseUrl}/videos/generations`
        body = {
          model: this.model || 'cogvideox-3',
          prompt: input.prompt,
          with_audio: Boolean(input.generateAudio),
          ...(input.ref ? { image_url: input.ref.dataUrl } : {})
        }
        break
      }
      case 'siliconflow': {
        createUrl = `${this.baseUrl}/video/submit`
        const imageSize =
          input.ratio === '9:16'
            ? '720x1280'
            : input.ratio === '1:1'
              ? '960x960'
              : '1280x720'
        body = {
          model: this.model || 'Wan-AI/Wan2.1-I2V-14B-720P',
          prompt: input.prompt,
          image_size: imageSize,
          ...(input.ref ? { image: input.ref.dataUrl } : {})
        }
        break
      }
      case 'kling': {
        klingMode = input.ref ? 'image2video' : 'text2video'
        createUrl = `${this.baseUrl}/v1/videos/${klingMode}`
        body = {
          model_name: this.model || 'kling-v4',
          prompt: input.prompt,
          aspect_ratio: input.ratio,
          duration: String(input.seconds >= 8 ? 10 : 5),
          ...(input.ref ? { image: input.ref.base64 } : {})
        }
        break
      }
      case 'fal': {
        const cleanModel =
          this.model.replace(/^\/+/, '') ||
          'fal-ai/kling-video/v2.1/master/image-to-video'
        const queueBase = this.baseUrl.includes('fal.run')
          ? this.baseUrl.replace('://fal.run', '://queue.fal.run')
          : 'https://queue.fal.run'
        createUrl = `${queueBase}/${cleanModel}`
        body = {
          prompt: input.prompt,
          aspect_ratio: input.ratio,
          duration: String(input.seconds >= 8 ? 10 : 5),
          ...(input.ref ? { image_url: input.ref.dataUrl } : {})
        }
        break
      }
    }

    const res = await this.fetchFn(createUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(videoCreateAbortMs(this.timeoutSec))
    })
    if (!res.ok) {
      throw mapHttpStatusToVideoError(res.status, await res.text())
    }

    const json = (await res.json()) as Record<string, any>
    if (this.flavor === 'google-veo') {
      const opName = String(json.name ?? '').replace(/^\/+/, '')
      if (!opName) throw new AppError('VIDEO_JOB_FAILED', 'errors.videoApiMissingJobId')
      return {
        jobId: opName,
        pollUrl: `https://generativelanguage.googleapis.com/v1beta/${opName}`
      }
    }
    if (this.flavor === 'xai') {
      const id = String(json.request_id ?? json.id ?? '')
      if (!id) throw new AppError('VIDEO_JOB_FAILED', 'errors.videoApiMissingJobId')
      return { jobId: id, pollUrl: `${this.baseUrl}/videos/${encodeURIComponent(id)}` }
    }
    if (this.flavor === 'dashscope-wan') {
      const id = String(json.output?.task_id ?? json.task_id ?? '')
      if (!id) throw new AppError('VIDEO_JOB_FAILED', 'errors.videoApiMissingJobId')
      return {
        jobId: id,
        pollUrl: `${dashscopeOrigin(this.baseUrl)}/api/v1/tasks/${encodeURIComponent(id)}`
      }
    }
    if (this.flavor === 'minimax') {
      const id = String(json.task_id ?? '')
      if (!id) throw new AppError('VIDEO_JOB_FAILED', 'errors.videoApiMissingJobId')
      return {
        jobId: id,
        pollUrl: `${this.baseUrl}/query/video_generation?task_id=${encodeURIComponent(id)}`
      }
    }
    if (this.flavor === 'zhipu') {
      const id = String(json.id ?? '')
      if (!id) throw new AppError('VIDEO_JOB_FAILED', 'errors.videoApiMissingJobId')
      return {
        jobId: id,
        pollUrl: `${this.baseUrl}/async-result/${encodeURIComponent(id)}`
      }
    }
    if (this.flavor === 'siliconflow') {
      const id = String(json.requestId ?? '')
      if (!id) throw new AppError('VIDEO_JOB_FAILED', 'errors.videoApiMissingJobId')
      return { jobId: id, pollUrl: `${this.baseUrl}/video/status` }
    }
    if (this.flavor === 'kling') {
      const id = String(json.data?.task_id ?? json.task_id ?? '')
      if (!id) throw new AppError('VIDEO_JOB_FAILED', 'errors.videoApiMissingJobId')
      return {
        jobId: id,
        pollUrl: `${this.baseUrl}/v1/videos/${klingMode}/${encodeURIComponent(id)}`
      }
    }
    // fal
    const reqId = String(json.request_id ?? '')
    const statusUrl = String(json.status_url ?? '')
    const responseUrl = String(json.response_url ?? '')
    if (!reqId || !statusUrl) {
      throw new AppError('VIDEO_JOB_FAILED', 'errors.videoApiMissingJobId')
    }
    assertFalQueueUrl(statusUrl)
    if (responseUrl) assertFalQueueUrl(responseUrl)
    return { jobId: reqId, pollUrl: statusUrl, responseUrl }
  }

  private async pollForVideoUrl(task: {
    jobId: string
    pollUrl: string
    responseUrl?: string
  }): Promise<string> {
    const deadline = Date.now() + this.timeoutSec * 1000
    while (Date.now() < deadline) {
      const isSiliconFlow = this.flavor === 'siliconflow'
      const pollInit: RequestInit = {
        method: isSiliconFlow ? 'POST' : 'GET',
        headers: isSiliconFlow
          ? { ...this.authHeaders(), 'Content-Type': 'application/json' }
          : this.authHeaders(),
        body: isSiliconFlow ? JSON.stringify({ requestId: task.jobId }) : undefined,
        signal: AbortSignal.timeout(videoPollAbortMs(this.timeoutSec))
      }
      if (this.flavor === 'fal') {
        assertFalQueueUrl(task.pollUrl)
      }
      const res =
        this.flavor === 'fal'
          ? await fetchUntrustedHttps(task.pollUrl, {
              ...pollInit,
              fetchImpl: this.fetchFn
            })
          : await this.fetchFn(task.pollUrl, pollInit)
      if (!res.ok) {
        throw mapHttpStatusToVideoError(res.status, await res.text())
      }
      const json = (await res.json()) as Record<string, any>
      const parsed = await this.inspectPollResponse(json, task.responseUrl)
      if (parsed.state === 'done' && parsed.url) {
        return parsed.url
      }
      if (parsed.state === 'failed') {
        throw new AppError(
          'VIDEO_JOB_FAILED',
          parsed.reason || 'Cloud video job failed',
          this.flavor
        )
      }
      await sleep(this.pollMs)
    }
    throw new AppError('VIDEO_TIMEOUT', 'errors.videoJobTimedOut', task.jobId)
  }

  private async inspectPollResponse(
    json: Record<string, any>,
    falResponseUrl?: string
  ): Promise<{ state: 'pending' | 'done' | 'failed'; url?: string; reason?: string }> {
    if (this.flavor === 'google-veo') {
      if (!json.done) return { state: 'pending' }
      if (json.error) {
        return { state: 'failed', reason: json.error.message || 'Veo failed' }
      }
      const uri =
        json.response?.generateVideosResponse?.generatedVideos?.[0]?.video?.uri ||
        json.response?.videos?.[0]?.uri
      return uri
        ? { state: 'done', url: String(uri) }
        : { state: 'failed', reason: 'Veo returned no video URI' }
    }

    if (this.flavor === 'xai') {
      const st = String(json.status ?? '').toLowerCase()
      this.lastJobStatus = st
      if (st === 'done' || st === 'completed' || st === 'succeeded') {
        const url = json.video?.url || json.url
        return url
          ? { state: 'done', url: String(url) }
          : { state: 'failed', reason: 'xAI returned no video URL' }
      }
      if (st === 'failed' || st === 'expired' || st === 'error') {
        return { state: 'failed', reason: json.error?.message || st }
      }
      return { state: 'pending' }
    }

    if (this.flavor === 'dashscope-wan') {
      const st = String(json.output?.task_status ?? '').toUpperCase()
      this.lastJobStatus = st
      if (st === 'SUCCEEDED') {
        const url = json.output?.video_url
        return url
          ? { state: 'done', url: String(url) }
          : { state: 'failed', reason: 'DashScope returned no video_url' }
      }
      if (st === 'FAILED' || st === 'CANCELED') {
        return { state: 'failed', reason: json.output?.message || st }
      }
      return { state: 'pending' }
    }

    if (this.flavor === 'minimax') {
      const st = String(json.status ?? '').toLowerCase()
      this.lastJobStatus = st
      if (st === 'success') {
        if (json.video_url) return { state: 'done', url: String(json.video_url) }
        const fileId = String(json.file_id ?? '')
        if (!fileId) return { state: 'failed', reason: 'MiniMax missing file_id' }
        const fileRes = await this.fetchFn(
          `${this.baseUrl}/files/retrieve?file_id=${encodeURIComponent(fileId)}`,
          {
            headers: this.authHeaders(),
            signal: AbortSignal.timeout(videoPollAbortMs(this.timeoutSec))
          }
        )
        const fileJson = (await fileRes.json()) as Record<string, any>
        const dl = fileJson.file?.download_url
        return dl
          ? { state: 'done', url: String(dl) }
          : { state: 'failed', reason: 'MiniMax missing download_url' }
      }
      if (st === 'fail' || st === 'failed') {
        return { state: 'failed', reason: json.base_resp?.status_msg || st }
      }
      return { state: 'pending' }
    }

    if (this.flavor === 'zhipu') {
      const st = String(json.task_status ?? '').toUpperCase()
      this.lastJobStatus = st
      if (st === 'SUCCESS') {
        const url = json.video_result?.[0]?.url
        return url
          ? { state: 'done', url: String(url) }
          : { state: 'failed', reason: 'Zhipu returned no video_result url' }
      }
      if (st === 'FAIL') {
        return { state: 'failed', reason: json.error?.message || 'Zhipu task failed' }
      }
      return { state: 'pending' }
    }

    if (this.flavor === 'siliconflow') {
      const st = String(json.status ?? '').toLowerCase()
      this.lastJobStatus = st
      if (st === 'succeed' || st === 'succeeded') {
        const url = json.results?.videos?.[0]?.url
        return url
          ? { state: 'done', url: String(url) }
          : { state: 'failed', reason: 'SiliconFlow returned no video url' }
      }
      if (st === 'failed' || st === 'error') {
        return { state: 'failed', reason: json.reason || st }
      }
      return { state: 'pending' }
    }

    if (this.flavor === 'kling') {
      const st = String(json.data?.task_status ?? '').toLowerCase()
      this.lastJobStatus = st
      if (st === 'succeed' || st === 'succeeded') {
        const url = json.data?.task_result?.videos?.[0]?.url
        return url
          ? { state: 'done', url: String(url) }
          : { state: 'failed', reason: 'Kling returned no video url' }
      }
      if (st === 'failed') {
        return { state: 'failed', reason: json.data?.task_status_msg || 'Kling failed' }
      }
      return { state: 'pending' }
    }

    // fal
    const st = String(json.status ?? '').toUpperCase()
    this.lastJobStatus = st
    if (st === 'COMPLETED') {
      const resUrl = falResponseUrl || String(json.response_url ?? '')
      if (!resUrl) {
        return { state: 'failed', reason: 'fal.ai returned no response url' }
      }
      assertFalQueueUrl(resUrl)
      const r = await fetchUntrustedHttps(resUrl, {
        fetchImpl: this.fetchFn,
        headers: this.authHeaders(),
        signal: AbortSignal.timeout(videoPollAbortMs(this.timeoutSec))
      })
      const payload = (await r.json()) as Record<string, any>
      const url = payload.video?.url || payload.videos?.[0]?.url
      return url
        ? { state: 'done', url: String(url) }
        : { state: 'failed', reason: 'fal.ai returned no video url' }
    }
    if (st === 'FAILED' || st === 'ERROR') {
      return { state: 'failed', reason: json.error || 'fal.ai task failed' }
    }
    return { state: 'pending' }
  }

  private async downloadVideo(url: string, dest: string): Promise<void> {
    const sendGoogleKey =
      this.flavor === 'google-veo' &&
      url.includes('generativelanguage.googleapis.com')
    const res = await fetchUntrustedHttps(url, {
      fetchImpl: this.fetchFn,
      headers: sendGoogleKey ? { 'x-goog-api-key': this.apiKey } : {},
      signal: AbortSignal.timeout(videoDownloadAbortMs(this.timeoutSec))
    })
    if (!res.ok) {
      throw new AppError(
        'IO',
        'errors.videoDownloadFailed',
        `HTTP ${res.status}`
      )
    }
    const buf = Buffer.from(await res.arrayBuffer())
    writeFileSync(dest, buf)
  }
}
