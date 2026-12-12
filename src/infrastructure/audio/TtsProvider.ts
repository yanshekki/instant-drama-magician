import { spawn } from 'child_process'
import { existsSync, mkdirSync, writeFileSync } from 'fs'
import { dirname, join } from 'path'
import {
  TTS_PROVIDER_CATALOG,
  clampVoiceSpeed,
  type TtsProviderId
} from '../../domain/characterVoice'
import { AppError } from '../../types/errors'
import { fetchUntrustedHttps } from '../../domain/outboundUrl'

export interface TtsRequest {
  text: string
  outputPath: string
  voice?: string
  provider?: TtsProviderId
  model?: string
  speed?: number
  emotion?: string
  apiKey?: string
  endpointUrl?: string
}

export interface TtsProvider {
  readonly id: string
  available(): Promise<boolean>
  speak(request: TtsRequest): Promise<{ outputPath: string; degraded?: boolean }>
}

export class HttpTtsProvider implements TtsProvider {
  readonly id = 'http-tts'
  constructor(
    private readonly url: string,
    private readonly apiKey: string
  ) {}

  async available(): Promise<boolean> {
    return Boolean(this.url)
  }

  async speak(request: TtsRequest): Promise<{ outputPath: string }> {
    ensurePathParent(request.outputPath)
    const res = await fetch(this.url, {
      method: 'POST',
      headers: {
        ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        text: request.text,
        voice: request.voice,
        ...(request.speed !== undefined ? { speed: clampVoiceSpeed(request.speed) } : {})
      }),
      signal: AbortSignal.timeout(60_000)
    })
    if (!res.ok) throw new AppError('IO', 'errors.ttsHttpFailed', String(res.status))
    const buf = Buffer.from(await res.arrayBuffer())
    writeFileSync(request.outputPath, buf)
    return { outputPath: request.outputPath }
  }
}

export class CloudTtsProvider implements TtsProvider {
  readonly id = 'cloud-tts'
  constructor(
    private readonly provider: Exclude<TtsProviderId, 'system-local' | 'custom-http'>,
    private readonly apiKey: string,
    private readonly endpointOverride?: string
  ) {}

  async available(): Promise<boolean> {
    return Boolean(this.apiKey.trim())
  }

  async speak(request: TtsRequest): Promise<{ outputPath: string }> {
    const key = (request.apiKey ?? this.apiKey).trim()
    if (!key) {
      throw new AppError('VALIDATION', 'errors.ttsUnavailable')
    }
    ensurePathParent(request.outputPath)
    const meta = TTS_PROVIDER_CATALOG[this.provider]
    const endpoint =
      request.endpointUrl?.trim() ||
      this.endpointOverride?.trim() ||
      meta.defaultEndpoint
    const voice = request.voice?.trim() || meta.voices[0]?.id || 'alloy'
    const model = request.model?.trim() || meta.defaultModel
    const speed = clampVoiceSpeed(request.speed ?? 1)

    if (this.provider === 'elevenlabs') {
      const base = endpoint.replace(/\/+$/, '')
      const url = `${base}/${encodeURIComponent(voice)}`
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'xi-api-key': key,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg'
        },
        body: JSON.stringify({
          text: request.text,
          model_id: model
        }),
        signal: AbortSignal.timeout(60_000)
      })
      if (!res.ok) {
        throw new AppError('IO', 'errors.ttsHttpFailed', String(res.status))
      }
      writeFileSync(request.outputPath, Buffer.from(await res.arrayBuffer()))
      return { outputPath: request.outputPath }
    }

    if (this.provider === 'minimax') {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          text: request.text,
          stream: false,
          voice_setting: {
            voice_id: voice,
            speed,
            vol: 1,
            pitch: 0,
            ...(request.emotion ? { emotion: request.emotion } : {})
          },
          audio_setting: {
            sample_rate: 32000,
            bitrate: 128000,
            format: 'mp3',
            channel: 1
          }
        }),
        signal: AbortSignal.timeout(60_000)
      })
      if (!res.ok) {
        throw new AppError('IO', 'errors.ttsHttpFailed', String(res.status))
      }
      const ct = res.headers?.get?.('content-type') || ''
      if (ct.includes('audio/')) {
        writeFileSync(request.outputPath, Buffer.from(await res.arrayBuffer()))
        return { outputPath: request.outputPath }
      }
      const body = (await res.json()) as {
        data?: { audio?: string; audio_file?: string }
      }
      const hex = body.data?.audio?.trim()
      if (hex) {
        writeFileSync(request.outputPath, Buffer.from(hex, 'hex'))
        return { outputPath: request.outputPath }
      }
      const fileUrl = body.data?.audio_file?.trim()
      if (fileUrl) {
        const dl = await fetchUntrustedHttps(fileUrl, {
          signal: AbortSignal.timeout(60_000)
        })
        if (!dl.ok) {
          throw new AppError('IO', 'errors.ttsHttpFailed', String(dl.status))
        }
        writeFileSync(request.outputPath, Buffer.from(await dl.arrayBuffer()))
        return { outputPath: request.outputPath }
      }
      throw new AppError('IO', 'errors.ttsHttpFailed', 'empty minimax audio')
    }

    // OpenAI & SiliconFlow share `/audio/speech` schema
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        input: request.text,
        voice,
        response_format: 'mp3',
        speed
      }),
      signal: AbortSignal.timeout(60_000)
    })
    if (!res.ok) {
      throw new AppError('IO', 'errors.ttsHttpFailed', String(res.status))
    }
    writeFileSync(request.outputPath, Buffer.from(await res.arrayBuffer()))
    return { outputPath: request.outputPath }
  }
}

export class LocalCliTtsProvider implements TtsProvider {
  readonly id = 'local-cli-tts'
  private bin: string | null = null

  async available(): Promise<boolean> {
    this.bin = await this.detect()
    return this.bin !== null
  }

  async speak(request: TtsRequest): Promise<{ outputPath: string; degraded?: boolean }> {
    const bin = this.bin ?? (await this.detect())
    if (!bin) throw new AppError('VALIDATION', 'errors.ttsBinaryMissing')
    ensurePathParent(request.outputPath)

    if (bin === 'espeak') {
      await run(bin, ['-w', request.outputPath, request.text])
      return { outputPath: request.outputPath }
    }
    if (bin === 'say') {
      const rateArgs =
        request.speed && request.speed !== 1
          ? ['-r', String(Math.round(180 * clampVoiceSpeed(request.speed)))]
          : []
      const baseArgs = [
        '-o',
        request.outputPath,
        '--data-format=LEI16@22050',
        ...rateArgs,
        request.text
      ]
      if (request.voice?.trim() && request.voice !== 'default') {
        try {
          await run('say', ['-v', request.voice.trim(), ...baseArgs])
          return { outputPath: request.outputPath }
        } catch {
          // Requested voice may not be installed on this Mac — retry default OS voice
        }
      }
      await run('say', baseArgs)
      return { outputPath: request.outputPath }
    }
    // piper: echo text | piper -m model -f out (model may be missing → fail)
    await run('sh', [
      '-c',
      `printf %s ${shellQuote(request.text)} | piper --output_file ${shellQuote(request.outputPath)}`
    ])
    return { outputPath: request.outputPath }
  }

  private async detect(): Promise<string | null> {
    for (const name of ['espeak', 'espeak-ng', 'piper', 'say']) {
      if (await commandExists(name)) return name === 'espeak-ng' ? 'espeak' : name
    }
    return null
  }
}

export class CompositeTtsProvider implements TtsProvider {
  readonly id = 'composite-tts'
  constructor(
    private readonly httpUrl: string,
    private readonly apiKey: string,
    private readonly local = new LocalCliTtsProvider()
  ) {}

  async available(): Promise<boolean> {
    if (this.httpUrl || this.apiKey) return true
    return this.local.available()
  }

  async speak(request: TtsRequest): Promise<{ outputPath: string; degraded?: boolean }> {
    const p = request.provider
    const key = (request.apiKey ?? this.apiKey).trim()
    const url = (request.endpointUrl ?? this.httpUrl).trim()

    if (
      p &&
      p !== 'system-local' &&
      p !== 'custom-http' &&
      key
    ) {
      try {
        return await new CloudTtsProvider(p, key, url || undefined).speak(request)
      } catch {
        // fall through to HTTP / local fallback
      }
    }

    if ((p === 'custom-http' || !p) && url) {
      try {
        return await new HttpTtsProvider(url, key).speak(request)
      } catch {
        // fall through
      }
    }

    if (await this.local.available()) {
      return this.local.speak(request)
    }
    throw new AppError('VALIDATION', 'errors.ttsUnavailable')
  }
}

function commandExists(cmd: string): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn('which', [cmd])
    child.on('close', (code) => resolve(code === 0))
    child.on('error', () => resolve(false))
  })
}

/** Exported for residual unit tests. */
export function assertSpawnExitOk(code: number | null, cmd: string): void {
  if (code === 0) return
  throw new Error(`${cmd} exited ${code}`)
}

/** Exported for residual unit tests. */
export function settleSpawn(
  code: number | null,
  cmd: string,
  resolve: () => void,
  reject: (e: unknown) => void
): void {
  try {
    assertSpawnExitOk(code, cmd)
    resolve()
  } catch (e) {
    reject(e)
  }
}

function run(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'ignore' })
    child.on('error', reject)
    child.on('close', (code) => settleSpawn(code, cmd, resolve, reject))
  })
}

function shellQuote(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`
}

export function ttsClipPath(mediaRoot: string, storyId: string, entryId: string): string {
  return join(mediaRoot, storyId, 'tts', `${entryId}.wav`)
}

export function ensurePathParent(filePath: string): void {
  mkdirSync(dirname(filePath), { recursive: true })
}

export function fileReady(path: string): boolean {
  return existsSync(path)
}
