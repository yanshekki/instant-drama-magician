import { describe, expect, it, vi } from 'vitest'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import {
  CloudAsyncVideoProvider,
  detectCloudVideoFlavor
} from './CloudAsyncVideoProvider'

describe('CloudAsyncVideoProvider', () => {
  it('detects all 8 cloud video flavors and returns null for OpenAI/Seedance/SD', () => {
    expect(detectCloudVideoFlavor('kling', 'https://api-singapore.klingai.com')).toBe(
      'kling'
    )
    expect(detectCloudVideoFlavor('fal', 'https://queue.fal.run')).toBe('fal')
    expect(
      detectCloudVideoFlavor(
        'same-as-llm',
        'https://generativelanguage.googleapis.com/v1beta/openai'
      )
    ).toBe('google-veo')
    expect(detectCloudVideoFlavor('xai', 'https://api.x.ai/v1')).toBe('xai')
    expect(
      detectCloudVideoFlavor(
        'dashscope',
        'https://dashscope.aliyuncs.com/compatible-mode/v1'
      )
    ).toBe('dashscope-wan')
    expect(detectCloudVideoFlavor('minimax', 'https://api.minimax.io/v1')).toBe(
      'minimax'
    )
    expect(
      detectCloudVideoFlavor('zhipu', 'https://open.bigmodel.cn/api/paas/v4')
    ).toBe('zhipu')
    expect(
      detectCloudVideoFlavor('siliconflow', 'https://api.siliconflow.cn/v1')
    ).toBe('siliconflow')
    expect(detectCloudVideoFlavor('openai', 'https://api.openai.com/v1')).toBeNull()
  })

  it('probes key presence and rejects generate without key', async () => {
    const noKey = new CloudAsyncVideoProvider({
      flavor: 'xai',
      baseUrl: 'https://api.x.ai/v1',
      apiKey: '',
      model: 'grok-imagine-video-1.5',
      maxRetries: 0
    })
    expect((await noKey.probe()).available).toBe(false)
    await expect(
      noKey.generate({
        prompt: 'test',
        durationSeconds: 6,
        outputPath: '/tmp/out.mp4'
      })
    ).rejects.toThrow()

    const withKey = new CloudAsyncVideoProvider({
      flavor: 'xai',
      baseUrl: 'https://api.x.ai/v1',
      apiKey: 'xai-k',
      model: 'grok-imagine-video-1.5'
    })
    expect((await withKey.probe()).available).toBe(true)
  })

  it('executes create → poll → download across all 8 cloud video flavors', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'idm-cloud-vid-'))
    const refImg = join(dir, 'ref.png')
    writeFileSync(refImg, Buffer.from([137, 80, 78, 71]))

    try {
      const videoBytes = Uint8Array.from([0, 0, 0, 24, 102, 116, 121, 112])

      // 1. google-veo
      {
        const out = join(dir, 'veo.mp4')
        const fn = vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ name: 'operations/op-1' }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ done: false }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                done: true,
                response: {
                  generateVideosResponse: {
                    generatedVideos: [
                      {
                        video: {
                          uri: 'https://generativelanguage.googleapis.com/v1beta/files/f1?alt=media'
                        }
                      }
                    ]
                  }
                }
              }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(new Response(videoBytes, { status: 200 }))
        const p = new CloudAsyncVideoProvider({
          flavor: 'google-veo',
          baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
          apiKey: 'gem-k',
          model: 'veo-3.1-generate-preview',
          pollMs: 1,
          maxRetries: 0,
          fetchImpl: fn as unknown as typeof fetch
        })
        const res = await p.generate({
          prompt: 'Origami bird',
          durationSeconds: 8,
          aspectRatio: '9:16',
          refImagePath: refImg,
          outputPath: out
        })
        expect(res.jobId).toBe('operations/op-1')
        expect(readFileSync(out).length).toBe(videoBytes.length)
      }

      // 2. xai
      {
        const out = join(dir, 'xai.mp4')
        const fn = vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ request_id: 'req-x1' }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ status: 'processing' }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                status: 'done',
                video: { url: 'https://assets.x.ai/v.mp4' }
              }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(new Response(videoBytes, { status: 200 }))
        const p = new CloudAsyncVideoProvider({
          flavor: 'xai',
          baseUrl: 'https://api.x.ai/v1',
          apiKey: 'xai-k',
          model: 'grok-imagine-video-1.5',
          pollMs: 1,
          maxRetries: 0,
          fetchImpl: fn as unknown as typeof fetch
        })
        await p.generate({
          prompt: 'Cyber alley',
          durationSeconds: 6,
          refImagePath: refImg,
          outputPath: out
        })
        expect(readFileSync(out).length).toBe(videoBytes.length)
      }

      // 3. dashscope-wan
      {
        const out = join(dir, 'wan.mp4')
        const fn = vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ output: { task_id: 'wan-1' } }), {
              status: 200
            })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                output: {
                  task_status: 'SUCCEEDED',
                  video_url: 'https://cdn.aliyun.com/wan.mp4'
                }
              }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(new Response(videoBytes, { status: 200 }))
        const p = new CloudAsyncVideoProvider({
          flavor: 'dashscope-wan',
          baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
          apiKey: 'ds-k',
          model: 'wan3.0-video-prime',
          pollMs: 1,
          maxRetries: 0,
          fetchImpl: fn as unknown as typeof fetch
        })
        await p.generate({
          prompt: 'Rain lantern',
          durationSeconds: 10,
          aspectRatio: '1:1',
          outputPath: out
        })
        expect(readFileSync(out).length).toBe(videoBytes.length)
      }

      // 4. minimax
      {
        const out = join(dir, 'mm.mp4')
        const fn = vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ task_id: 'mm-1' }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({ status: 'Success', file_id: 'file-99' }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                file: { download_url: 'https://cdn.minimax.io/m.mp4' }
              }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(new Response(videoBytes, { status: 200 }))
        const p = new CloudAsyncVideoProvider({
          flavor: 'minimax',
          baseUrl: 'https://api.minimax.io/v1',
          apiKey: 'mm-k',
          model: 'MiniMax-H3',
          pollMs: 1,
          maxRetries: 0,
          fetchImpl: fn as unknown as typeof fetch
        })
        await p.generate({
          prompt: 'Smile',
          durationSeconds: 6,
          refImagePath: refImg,
          outputPath: out
        })
        expect(readFileSync(out).length).toBe(videoBytes.length)
      }

      // 5. zhipu
      {
        const out = join(dir, 'zp.mp4')
        const fn = vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ id: 'zp-1' }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                task_status: 'SUCCESS',
                video_result: [{ url: 'https://cdn.bigmodel.cn/z.mp4' }]
              }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(new Response(videoBytes, { status: 200 }))
        const p = new CloudAsyncVideoProvider({
          flavor: 'zhipu',
          baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
          apiKey: 'zp-k',
          model: 'cogvideox-3',
          pollMs: 1,
          maxRetries: 0,
          fetchImpl: fn as unknown as typeof fetch
        })
        await p.generate({
          prompt: ' lantern',
          durationSeconds: 6,
          generateAudio: true,
          outputPath: out
        })
        expect(readFileSync(out).length).toBe(videoBytes.length)
      }

      // 6. siliconflow
      {
        const out = join(dir, 'sf.mp4')
        const fn = vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ requestId: 'sf-1' }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                status: 'Succeed',
                results: { videos: [{ url: 'https://s3.siliconflow.cn/v.mp4' }] }
              }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(new Response(videoBytes, { status: 200 }))
        const p = new CloudAsyncVideoProvider({
          flavor: 'siliconflow',
          baseUrl: 'https://api.siliconflow.cn/v1',
          apiKey: 'sf-k',
          model: 'Wan-AI/Wan2.1-I2V-14B-720P',
          pollMs: 1,
          maxRetries: 0,
          fetchImpl: fn as unknown as typeof fetch
        })
        await p.generate({
          prompt: 'Waves',
          durationSeconds: 6,
          aspectRatio: '9:16',
          outputPath: out
        })
        expect(readFileSync(out).length).toBe(videoBytes.length)
      }

      // 7. kling
      {
        const out = join(dir, 'kl.mp4')
        const fn = vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ data: { task_id: 'kl-1' } }), {
              status: 200
            })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                data: {
                  task_status: 'succeed',
                  task_result: { videos: [{ url: 'https://cdn.klingai.com/k.mp4' }] }
                }
              }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(new Response(videoBytes, { status: 200 }))
        const p = new CloudAsyncVideoProvider({
          flavor: 'kling',
          baseUrl: 'https://api-singapore.klingai.com',
          apiKey: 'kl-k',
          model: 'kling-v4',
          pollMs: 1,
          maxRetries: 0,
          fetchImpl: fn as unknown as typeof fetch
        })
        await p.generate({
          prompt: 'Sword draw',
          durationSeconds: 10,
          refImagePath: refImg,
          outputPath: out
        })
        expect(readFileSync(out).length).toBe(videoBytes.length)
      }

      // 8. fal
      {
        const out = join(dir, 'fal.mp4')
        const fn = vi
          .fn()
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                request_id: 'fal-1',
                status_url: 'https://queue.fal.run/req/fal-1/status',
                response_url: 'https://queue.fal.run/req/fal-1'
              }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ status: 'COMPLETED' }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({ video: { url: 'https://fal.media/f.mp4' } }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(new Response(videoBytes, { status: 200 }))
        const p = new CloudAsyncVideoProvider({
          flavor: 'fal',
          baseUrl: 'https://fal.run',
          apiKey: 'fal-k',
          model: '/fal-ai/veo3',
          pollMs: 1,
          maxRetries: 0,
          fetchImpl: fn as unknown as typeof fetch
        })
        await p.generate({
          prompt: 'Drone shot',
          durationSeconds: 5,
          outputPath: out
        })
        expect(readFileSync(out).length).toBe(videoBytes.length)
      }

      // Failed job status branch
      {
        const fn = vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ request_id: 'x-fail' }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({ status: 'failed', error: { message: 'policy' } }),
              { status: 200 }
            )
          )
        const p = new CloudAsyncVideoProvider({
          flavor: 'xai',
          baseUrl: 'https://api.x.ai/v1',
          apiKey: 'xai-k',
          model: 'grok-imagine-video-1.5',
          pollMs: 1,
          maxRetries: 0,
          fetchImpl: fn as unknown as typeof fetch
        })
        await expect(
          p.generate({
            prompt: 'bad',
            durationSeconds: 6,
            outputPath: join(dir, 'fail.mp4')
          })
        ).rejects.toThrow(/policy/)
      }
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('covers submit/poll/download HTTP errors, timeout, and per-flavor failure/pending states', async () => {
    const mk = (
      flavor: Parameters<typeof CloudAsyncVideoProvider>[0]['flavor'],
      fn: unknown,
      baseUrl = 'not-a-valid-url',
      timeoutSec = 60
    ) =>
      new CloudAsyncVideoProvider({
        flavor,
        baseUrl,
        apiKey: 'k',
        model: '',
        pollMs: 1,
        timeoutSec,
        maxRetries: 0,
        fetchImpl: fn as typeof fetch
      })

    // HTTP 401 on submit
    await expect(
      mk(
        'kling',
        vi.fn().mockResolvedValue(new Response('bad', { status: 401 }))
      ).generate({ prompt: 'p', durationSeconds: 5, outputPath: '/tmp/x.mp4' })
    ).rejects.toThrow()

    // Missing job IDs across flavors
    for (const flavor of [
      'google-veo',
      'xai',
      'dashscope-wan',
      'minimax',
      'zhipu',
      'siliconflow',
      'kling',
      'fal'
    ] as const) {
      await expect(
        mk(
          flavor,
          vi.fn().mockResolvedValue(new Response('{}', { status: 200 }))
        ).generate({ prompt: 'p', durationSeconds: 5, outputPath: '/tmp/x.mp4' })
      ).rejects.toThrow()
    }

    // Poll HTTP 500 error & timeout
    await expect(
      mk(
        'xai',
        vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ id: 'j1' }), { status: 200 })
          )
          .mockResolvedValueOnce(new Response('err', { status: 500 }))
      ).generate({ prompt: 'p', durationSeconds: 5, outputPath: '/tmp/x.mp4' })
    ).rejects.toThrow()

    await expect(
      mk(
        'xai',
        vi.fn().mockResolvedValue(
          new Response(JSON.stringify({ id: 'j2', status: 'pending' }), {
            status: 200
          })
        ),
        'https://api.x.ai/v1',
        0
      ).generate({ prompt: 'p', durationSeconds: 5, outputPath: '/tmp/x.mp4' })
    ).rejects.toThrow()

    // Download HTTP 404 error
    await expect(
      mk(
        'xai',
        vi
          .fn()
          .mockResolvedValueOnce(
            new Response(JSON.stringify({ id: 'j3' }), { status: 200 })
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({ status: 'done', url: 'https://cdn/404.mp4' }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(new Response('missing', { status: 404 }))
      ).generate({ prompt: 'p', durationSeconds: 5, outputPath: '/tmp/x.mp4' })
    ).rejects.toThrow()

    // Per-flavor pending -> failed states
    const cases: Array<{
      flavor: Parameters<typeof CloudAsyncVideoProvider>[0]['flavor']
      submit: Record<string, unknown>
      pending: Record<string, unknown>
      failed: Record<string, unknown>
    }> = [
      {
        flavor: 'google-veo',
        submit: { name: 'operations/1' },
        pending: { done: false },
        failed: { done: true, error: { message: 'veo-err' } }
      },
      {
        flavor: 'dashscope-wan',
        submit: { task_id: 'd1' },
        pending: { output: { task_status: 'RUNNING' } },
        failed: { output: { task_status: 'FAILED', message: 'wan-err' } }
      },
      {
        flavor: 'minimax',
        submit: { task_id: 'm1' },
        pending: { status: 'Processing' },
        failed: { status: 'Fail', base_resp: { status_msg: 'mm-err' } }
      },
      {
        flavor: 'zhipu',
        submit: { id: 'z1' },
        pending: { task_status: 'PROCESSING' },
        failed: { task_status: 'FAIL', error: { message: 'zp-err' } }
      },
      {
        flavor: 'siliconflow',
        submit: { requestId: 's1' },
        pending: { status: 'InProgress' },
        failed: { status: 'Failed', reason: 'sf-err' }
      },
      {
        flavor: 'kling',
        submit: { task_id: 'k1' },
        pending: { data: { task_status: 'processing' } },
        failed: { data: { task_status: 'failed', task_status_msg: 'kl-err' } }
      },
      {
        flavor: 'fal',
        submit: {
          request_id: 'f1',
          status_url: 'https://queue.fal.run/s',
          response_url: 'https://queue.fal.run/r'
        },
        pending: { status: 'IN_PROGRESS' },
        failed: { status: 'FAILED', error: 'fal-err' }
      }
    ]

    for (const c of cases) {
      const fn = vi
        .fn()
        .mockResolvedValueOnce(
          new Response(JSON.stringify(c.submit), { status: 200 })
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify(c.pending), { status: 200 })
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify(c.failed), { status: 200 })
        )
      await expect(
        mk(c.flavor, fn).generate({
          prompt: 'p',
          durationSeconds: 5,
          outputPath: '/tmp/x.mp4'
        })
      ).rejects.toThrow()
    }

    await expect(
      mk(
        'fal',
        vi
          .fn()
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                request_id: 'evil',
                status_url: 'https://queue.fal.run/s'
              }),
              { status: 200 }
            )
          )
          .mockResolvedValueOnce(
            new Response(
              JSON.stringify({
                status: 'COMPLETED',
                response_url: 'https://evil.example/steal'
              }),
              { status: 200 }
            )
          )
      ).generate({
        prompt: 'p',
        durationSeconds: 5,
        outputPath: '/tmp/x.mp4'
      })
    ).rejects.toThrow(/blockedOutboundUrl/)
  })
})
