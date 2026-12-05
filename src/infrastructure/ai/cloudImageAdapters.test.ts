import { describe, expect, it, vi } from 'vitest'
import {
  detectImageFlavor,
  generateFalImage,
  generateGeminiNativeImage,
  resolveImagePayloadBytes,
  shouldRetryStrictImageBody
} from './cloudImageAdapters'

describe('cloudImageAdapters', () => {
  it('detects gemini-native, fal, and openai-compat image flavors', () => {
    expect(
      detectImageFlavor({
        provider: 'fal',
        baseUrl: 'https://fal.run',
        model: 'fal-ai/flux/dev'
      })
    ).toBe('fal')
    expect(
      detectImageFlavor({
        provider: 'same-as-llm',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        model: 'gemini-2.5-flash-image'
      })
    ).toBe('gemini-native')
    expect(
      detectImageFlavor({
        provider: 'same-as-llm',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        model: 'imagen-4.0-generate-001'
      })
    ).toBe('openai-compat')
    expect(
      detectImageFlavor({
        provider: 'openai',
        baseUrl: 'https://api.openai.com/v1',
        model: 'gpt-image-1.5'
      })
    ).toBe('openai-compat')
  })

  it('detects strict 400 parameter errors for retry', () => {
    expect(
      shouldRetryStrictImageBody(400, 'Unknown parameter: response_format')
    ).toBe(true)
    expect(shouldRetryStrictImageBody(400, 'Bad prompt content')).toBe(false)
    expect(
      shouldRetryStrictImageBody(500, 'Unknown parameter: response_format')
    ).toBe(false)
  })

  it('resolves b64_json, data URLs, remote URLs, and errors cleanly', async () => {
    expect(await resolveImagePayloadBytes(undefined)).toBeNull()
    expect(await resolveImagePayloadBytes({ b64_json: 'abc' })).toEqual({
      b64: 'abc',
      mime: 'image/png'
    })
    expect(
      await resolveImagePayloadBytes({ url: 'data:image/webp;base64,d2VicA==' })
    ).toEqual({
      b64: 'd2VicA==',
      mime: 'image/webp'
    })
    expect(await resolveImagePayloadBytes({ url: 'data:bad' })).toBeNull()

    const okFetch = vi.fn().mockResolvedValue(
      new Response(Uint8Array.from([1, 2, 3]), {
        status: 200,
        headers: { 'content-type': 'image/jpeg; charset=utf-8' }
      })
    )
    const remote = await resolveImagePayloadBytes(
      { url: 'https://cdn.example.com/a.jpg' },
      okFetch as unknown as typeof fetch
    )
    expect(remote).toEqual({
      b64: Buffer.from([1, 2, 3]).toString('base64'),
      mime: 'image/jpeg'
    })

    const badFetch = vi
      .fn()
      .mockResolvedValue(new Response('nope', { status: 403 }))
    await expect(
      resolveImagePayloadBytes(
        { url: 'https://cdn.example.com/403.png' },
        badFetch as unknown as typeof fetch
      )
    ).rejects.toThrow()
  })

  it('calls Gemini native generateContent with optional inline reference image', async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  { text: 'Here is the frame' },
                  { inlineData: { data: 'Z2Vt', mimeType: 'image/png' } }
                ]
              }
            }
          ]
        }),
        { status: 200 }
      )
    )
    const out = await generateGeminiNativeImage({
      apiKey: 'gem-key',
      model: 'models/gemini-2.5-flash-image',
      prompt: 'Neon alley',
      size: '1792x1024',
      aspectRatio: '16:9',
      refImageBytes: { bytes: Uint8Array.from([9, 8]), mime: 'image/jpeg' },
      timeoutMs: 5000,
      fetchFn: mockFetch as unknown as typeof fetch
    })
    expect(out.b64).toBe('Z2Vt')
    expect(mockFetch).toHaveBeenCalledTimes(1)

    const emptyFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }))
    await expect(
      generateGeminiNativeImage({
        apiKey: 'k',
        model: 'gemini-2.5-flash-image',
        prompt: 'x',
        size: '1024x1024',
        aspectRatio: '1:1',
        timeoutMs: 5000,
        fetchFn: emptyFetch as unknown as typeof fetch
      })
    ).rejects.toThrow()

    const errFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('bad key', { status: 401 }))
    await expect(
      generateGeminiNativeImage({
        apiKey: 'k',
        model: 'gemini-2.5-flash-image',
        prompt: 'x',
        size: '1024x1024',
        aspectRatio: '1:1',
        timeoutMs: 5000,
        fetchFn: errFetch as unknown as typeof fetch
      })
    ).rejects.toThrow()
  })

  it('calls fal.ai endpoint for portrait, square, and landscape with ref image', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            images: [{ url: 'data:image/png;base64,ZmFs' }]
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({}), { status: 200 })
      )
      .mockResolvedValueOnce(new Response('denied', { status: 403 }))

    const ok = await generateFalImage({
      baseUrl: 'https://fal.run/',
      apiKey: 'fal-k',
      model: '/fal-ai/nano-banana-pro',
      prompt: 'Portrait hero',
      size: '1024x1792',
      aspectRatio: '9:16',
      refImageBytes: { bytes: Uint8Array.from([1, 2]), mime: 'image/png' },
      timeoutMs: 5000,
      fetchFn: mockFetch as unknown as typeof fetch
    })
    expect(ok.b64).toBe('ZmFs')

    await expect(
      generateFalImage({
        baseUrl: '',
        apiKey: 'fal-k',
        model: '',
        prompt: 'Square',
        size: '1024x1024',
        aspectRatio: '1:1',
        timeoutMs: 5000,
        fetchFn: mockFetch as unknown as typeof fetch
      })
    ).rejects.toThrow()

    await expect(
      generateFalImage({
        baseUrl: 'https://fal.run',
        apiKey: 'fal-k',
        model: 'fal-ai/flux/dev',
        prompt: 'Wide',
        size: '1792x1024',
        aspectRatio: '16:9',
        timeoutMs: 5000,
        fetchFn: mockFetch as unknown as typeof fetch
      })
    ).rejects.toThrow()
  })
})
