import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { EventEmitter } from 'events'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'

const spawn = vi.fn()
vi.mock('child_process', () => ({
  spawn: (...a: unknown[]) => spawn(...a)
}))

import {
  HttpTtsProvider,
  CloudTtsProvider,
  LocalCliTtsProvider,
  CompositeTtsProvider,
  ttsClipPath,
  ensurePathParent,
  fileReady
} from './TtsProvider'

function child(code = 0, err?: Error) {
  const c = new EventEmitter()
  queueMicrotask(() => {
    if (err) c.emit('error', err)
    else c.emit('close', code)
  })
  return c
}

describe('TtsProvider', () => {
  let dir: string
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'tts-'))
    spawn.mockReset()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    rmSync(dir, { recursive: true, force: true })
  })

  it('HttpTtsProvider', async () => {
    const p = new HttpTtsProvider('http://tts', 'k')
    expect(await p.available()).toBe(true)
    expect(await new HttpTtsProvider('', '').available()).toBe(false)

    const out = join(dir, 'a.wav')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer
      }))
    )
    await expect(
      p.speak({ text: 'hi', outputPath: out, speed: 1.2 })
    ).resolves.toEqual({
      outputPath: out
    })

    // without apiKey header
    const noKey = new HttpTtsProvider('http://tts', '')
    await expect(noKey.speak({ text: 'hi', outputPath: out })).resolves.toEqual({
      outputPath: out
    })

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500 }))
    )
    await expect(p.speak({ text: 'hi', outputPath: out })).rejects.toMatchObject(
      { code: 'IO' }
    )
  })

  it('CloudTtsProvider covers openai, siliconflow, elevenlabs, and minimax branches', async () => {
    expect(await new CloudTtsProvider('openai', '').available()).toBe(false)
    expect(await new CloudTtsProvider('openai', 'sk-1').available()).toBe(true)
    await expect(
      new CloudTtsProvider('openai', '').speak({
        text: 'hi',
        outputPath: join(dir, 'empty.mp3')
      })
    ).rejects.toMatchObject({ code: 'VALIDATION' })

    // OpenAI / SiliconFlow
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([7, 8]).buffer
      }))
    )
    const oaOut = join(dir, 'oa.mp3')
    await expect(
      new CloudTtsProvider('openai', 'sk-oa').speak({
        text: 'hello',
        outputPath: oaOut,
        voice: 'nova',
        speed: 1.15
      })
    ).resolves.toEqual({ outputPath: oaOut })

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 401 }))
    )
    await expect(
      new CloudTtsProvider('siliconflow', 'sf-k').speak({
        text: 'hello',
        outputPath: join(dir, 'sf.mp3')
      })
    ).rejects.toMatchObject({ code: 'IO' })

    // ElevenLabs ok + fail
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([4, 5]).buffer
      }))
    )
    const elOut = join(dir, 'el.mp3')
    await expect(
      new CloudTtsProvider('elevenlabs', 'xi-k').speak({
        text: 'line',
        outputPath: elOut,
        voice: '21m00Tcm4TlvDq8ikWAM'
      })
    ).resolves.toEqual({ outputPath: elOut })

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 403 }))
    )
    await expect(
      new CloudTtsProvider('elevenlabs', 'xi-k').speak({
        text: 'line',
        outputPath: elOut
      })
    ).rejects.toMatchObject({ code: 'IO' })

    // MiniMax: hex audio, direct audio/* stream, audio_file URL (+ fail), empty error, HTTP fail
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ data: { audio: '494433' } }) // "ID3"
      }))
    )
    const mmHex = join(dir, 'mm_hex.mp3')
    await new CloudTtsProvider('minimax', 'mm-k').speak({
      text: '你好',
      outputPath: mmHex,
      emotion: 'happy'
    })
    expect(readFileSync(mmHex).toString('utf-8')).toBe('ID3')

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        headers: new Headers({ 'content-type': 'audio/mpeg' }),
        arrayBuffer: async () => new Uint8Array([1, 2]).buffer
      }))
    )
    await new CloudTtsProvider('minimax', 'mm-k').speak({
      text: 'stream',
      outputPath: join(dir, 'mm_stream.mp3')
    })

    const fetchUrl = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ data: { audio_file: 'https://cdn.example/a.mp3' } })
      })
      .mockResolvedValueOnce({
        ok: true,
        arrayBuffer: async () => new Uint8Array([6]).buffer
      })
    vi.stubGlobal('fetch', fetchUrl)
    await new CloudTtsProvider('minimax', 'mm-k').speak({
      text: 'url',
      outputPath: join(dir, 'mm_url.mp3')
    })

    const fetchUrlFail = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ data: { audio_file: 'https://cdn.example/bad.mp3' } })
      })
      .mockResolvedValueOnce({ ok: false, status: 404 })
    vi.stubGlobal('fetch', fetchUrlFail)
    await expect(
      new CloudTtsProvider('minimax', 'mm-k').speak({
        text: 'url',
        outputPath: join(dir, 'mm_url_bad.mp3')
      })
    ).rejects.toMatchObject({ code: 'IO' })

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ data: {} })
      }))
    )
    await expect(
      new CloudTtsProvider('minimax', 'mm-k').speak({
        text: 'empty',
        outputPath: join(dir, 'mm_empty.mp3')
      })
    ).rejects.toMatchObject({ code: 'IO' })

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 502 }))
    )
    await expect(
      new CloudTtsProvider('minimax', 'mm-k').speak({
        text: 'err',
        outputPath: join(dir, 'mm_err.mp3')
      })
    ).rejects.toMatchObject({ code: 'IO' })
  })

  it('LocalCliTtsProvider detect and speak (espeak, piper, macOS say with fallback)', async () => {
    const p = new LocalCliTtsProvider()
    spawn.mockImplementation((cmd: string, args: string[]) => {
      if (cmd === 'which') {
        const name = args[0]
        return child(name === 'espeak' ? 0 : 1)
      }
      return child(0)
    })
    expect(await p.available()).toBe(true)
    const out = join(dir, 'e.wav')
    await p.speak({ text: 'hello', outputPath: out })

    // piper path
    spawn.mockImplementation((cmd: string, args: string[]) => {
      if (cmd === 'which') {
        return child(args[0] === 'piper' ? 0 : 1)
      }
      return child(0)
    })
    const p2 = new LocalCliTtsProvider()
    await p2.available()
    await p2.speak({ text: 'hi', outputPath: join(dir, 'p.wav') })

    // macOS say path: first -v fails, falls back to default OS voice
    let sayCalls = 0
    spawn.mockImplementation((cmd: string, args: string[]) => {
      if (cmd === 'which') return child(args[0] === 'say' ? 0 : 1)
      if (cmd === 'say') {
        sayCalls += 1
        if (args[0] === '-v' && sayCalls === 1) return child(1)
        return child(0)
      }
      return child(0)
    })
    const pSay = new LocalCliTtsProvider()
    expect(await pSay.available()).toBe(true)
    await pSay.speak({
      text: '你好',
      outputPath: join(dir, 'say1.wav'),
      voice: 'MissingVoice',
      speed: 1.2
    })
    // Direct -v success
    await pSay.speak({
      text: '早晨',
      outputPath: join(dir, 'say2.wav'),
      voice: 'Sin-ji'
    })

    // none
    spawn.mockImplementation(() => child(1))
    const p3 = new LocalCliTtsProvider()
    expect(await p3.available()).toBe(false)
    await expect(
      p3.speak({ text: 'x', outputPath: join(dir, 'x.wav') })
    ).rejects.toMatchObject({ code: 'VALIDATION' })

    // which error
    spawn.mockImplementation(() => child(0, new Error('e')))
    expect(await new LocalCliTtsProvider().available()).toBe(false)

    // espeak-ng maps to espeak
    spawn.mockImplementation((cmd: string, args: string[]) => {
      if (cmd === 'which') return child(args[0] === 'espeak-ng' ? 0 : 1)
      return child(0)
    })
    const p4 = new LocalCliTtsProvider()
    expect(await p4.available()).toBe(true)
  })

  it('CompositeTtsProvider routes cloud, http, and local fallbacks', async () => {
    const out = join(dir, 'c.wav')
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        arrayBuffer: async () => new Uint8Array([9]).buffer
      }))
    )
    const c = new CompositeTtsProvider('http://tts', 'k')
    expect(await c.available()).toBe(true)
    await c.speak({ text: 'a', outputPath: out })
    // Explicit cloud provider
    await c.speak({
      text: 'cloud',
      outputPath: join(dir, 'cloud.mp3'),
      provider: 'openai',
      voice: 'alloy'
    })

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 500 }))
    )
    spawn.mockImplementation((cmd: string, args: string[]) => {
      if (cmd === 'which') return child(args[0] === 'espeak' ? 0 : 1)
      return child(0)
    })
    await c.speak({
      text: 'b',
      outputPath: join(dir, 'b.wav'),
      provider: 'openai'
    })

    const c2 = new CompositeTtsProvider('', '')
    spawn.mockImplementation(() => child(1))
    expect(await c2.available()).toBe(false)
    await expect(
      c2.speak({ text: 'z', outputPath: join(dir, 'z.wav') })
    ).rejects.toMatchObject({ message: 'errors.ttsUnavailable' })
  })

  it('ttsClipPath ensurePathParent fileReady', () => {
    const p = ttsClipPath(dir, 's1', 'e1')
    expect(p).toContain('tts')
    expect(p).toContain('e1.wav')
    ensurePathParent(p)
    expect(fileReady(p)).toBe(false)
    writeFileSync(p, 'x')
    expect(fileReady(p)).toBe(true)
  })
})
