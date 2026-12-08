import { EventEmitter } from 'events'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  GrokDeviceAuthController,
  checkGrokCliAuth,
  defaultExecFile,
  findGeneratedMediaFile,
  mimeFromExt,
  parseDeviceAuthOutput,
  parseGrokJsonResponse,
  parseGrokModelsOutput,
  runGrokChatCompletion,
  runGrokLogout,
  runGrokMediaTool,
  runGrokOauthLogin,
  sanitizedGrokEnv
} from './GrokBuildRunner'

describe('GrokBuildRunner', () => {
  const dirs: string[] = []
  const makeTmp = (): string => {
    const d = mkdtempSync(join(tmpdir(), 'idm-gbr-test-'))
    dirs.push(d)
    return d
  }

  afterEach(() => {
    for (const d of dirs.splice(0)) {
      rmSync(d, { recursive: true, force: true })
    }
  })

  it('defaultExecFile handles exit 0 and errors', async () => {
    const ok = await defaultExecFile(process.execPath, ['-e', 'process.stdout.write("hi")'], {})
    expect(ok.exitCode).toBe(0)
    expect(ok.stdout).toBe('hi')

    const fail = await defaultExecFile(process.execPath, ['-e', 'process.exit(3)'], {})
    expect(fail.exitCode).toBe(3)

    const missing = await defaultExecFile('/no/such/grok-binary-xyz', [], {})
    expect(missing.exitCode).toBe(1)
  })

  it('sanitizedGrokEnv strips secrets and keeps safe & GROK_/XAI_ keys', () => {
    const env = sanitizedGrokEnv({
      PATH: '/usr/bin',
      HOME: '/Users/test',
      DATABASE_URL: 'file:secret.db',
      IDM_AUTH_TOKEN: 'secret-tok',
      IDM_TOKEN: 'secret-2',
      GROK_HOME: '/tmp/gh',
      XAI_REGION: 'us',
      RANDOM_SECRET: 'nope',
      EMPTY_KEY: undefined
    })
    expect(env.PATH).toBe('/usr/bin')
    expect(env.GROK_HOME).toBe('/tmp/gh')
    expect(env.XAI_REGION).toBe('us')
    expect(env.DATABASE_URL).toBeUndefined()
    expect(env.IDM_AUTH_TOKEN).toBeUndefined()
    expect(env.IDM_TOKEN).toBeUndefined()
    expect(env.RANDOM_SECRET).toBeUndefined()
  })

  it('parses models output, device auth output, json responses, and mime extensions', () => {
    expect(
      parseGrokModelsOutput('* grok-4.7\n- grok-4.5\ngrok-4\nignore me\n+ grok-4.7')
    ).toEqual(['grok-4.7', 'grok-4.5', 'grok-4'])

    expect(
      parseDeviceAuthOutput(
        'Open https://accounts.x.ai/oauth2/device and enter Code: abcd-1234'
      )
    ).toEqual({
      verificationUrl: 'https://accounts.x.ai/oauth2/device',
      userCode: 'ABCD-1234'
    })

    expect(
      parseDeviceAuthOutput('Visit https://example.com/verify token 9988-7766')
    ).toEqual({
      verificationUrl: 'https://example.com/verify',
      userCode: '9988-7766'
    })
    expect(parseDeviceAuthOutput('no url here')).toEqual({
      verificationUrl: null,
      userCode: null
    })

    expect(parseGrokJsonResponse('')).toBe('')
    expect(parseGrokJsonResponse('log line\n{"text":"hello world"}')).toBe('hello world')
    expect(parseGrokJsonResponse('{"message":{"content":"nested"}}')).toBe('nested')
    expect(parseGrokJsonResponse('{"unknown":1}')).toBe('{"unknown":1}')
    expect(parseGrokJsonResponse('plain text fallback')).toBe('plain text fallback')

    expect(mimeFromExt('.jpg')).toBe('image/jpeg')
    expect(mimeFromExt('.jpeg')).toBe('image/jpeg')
    expect(mimeFromExt('.webp')).toBe('image/webp')
    expect(mimeFromExt('.gif')).toBe('image/gif')
    expect(mimeFromExt('.mp4')).toBe('video/mp4')
    expect(mimeFromExt('.webm')).toBe('video/webm')
    expect(mimeFromExt('.mov')).toBe('video/quicktime')
    expect(mimeFromExt('.png')).toBe('image/png')
  })

  it('checkGrokCliAuth, runGrokOauthLogin, and runGrokLogout handle success and failure', async () => {
    const authOk = await checkGrokCliAuth('/bin/grok', {
      execFileImpl: async () => ({
        stdout: '* grok-4.7\n* grok-4.5',
        stderr: '',
        exitCode: 0
      })
    })
    expect(authOk.authenticated).toBe(true)
    expect(authOk.models).toEqual(['grok-4.7', 'grok-4.5'])

    const authDefaultModels = await checkGrokCliAuth('/bin/grok', {
      execFileImpl: async () => ({ stdout: 'ok', stderr: '', exitCode: 0 })
    })
    expect(authDefaultModels.authenticated).toBe(true)
    expect(authDefaultModels.models).toContain('grok-4.7')

    const authFail = await checkGrokCliAuth('/bin/grok', {
      execFileImpl: async () => ({
        stdout: '',
        stderr: 'Not logged in. Run grok login.',
        exitCode: 1
      })
    })
    expect(authFail.authenticated).toBe(false)

    const authEmptyFail = await checkGrokCliAuth('/bin/grok', {
      execFileImpl: async () => ({ stdout: '', stderr: '', exitCode: 1 })
    })
    expect(authEmptyFail.authenticated).toBe(false)

    const loginOk = await runGrokOauthLogin('/bin/grok', {
      execFileImpl: async () => ({ stdout: '', stderr: '', exitCode: 0 })
    })
    expect(loginOk.ok).toBe(true)

    const loginFail = await runGrokOauthLogin('/bin/grok', {
      execFileImpl: async () => ({ stdout: '', stderr: '', exitCode: 1 })
    })
    expect(loginFail.ok).toBe(false)

    const logoutOk = await runGrokLogout('/bin/grok', {
      execFileImpl: async () => ({ stdout: '', stderr: '', exitCode: 0 })
    })
    expect(logoutOk.ok).toBe(true)

    const logoutFail = await runGrokLogout('/bin/grok', {
      execFileImpl: async () => ({ stdout: '', stderr: '', exitCode: 1 })
    })
    expect(logoutFail.ok).toBe(false)
  })

  it('GrokDeviceAuthController handles pending code, close 0, close non-zero, error, and cancel', async () => {
    const ctrl = new GrokDeviceAuthController()
    const makeFakeChild = () => {
      const proc = new EventEmitter() as EventEmitter & {
        stdout: EventEmitter
        stderr: EventEmitter
        kill: ReturnType<typeof vi.fn>
      }
      proc.stdout = new EventEmitter()
      proc.stderr = new EventEmitter()
      proc.kill = vi.fn()
      return proc
    }

    let child = makeFakeChild()
    const p1 = ctrl.startOrPoll('/bin/grok', {
      spawnImpl: (() => {
        setTimeout(() => {
          child.stdout.emit(
            'data',
            'Open https://accounts.x.ai/device and enter code: WXYZ-1234\n'
          )
        }, 20)
        return child
      }) as never,
      initialWaitMs: 600
    })
    const st1 = await p1
    expect(st1.status).toBe('pending')
    expect(st1.userCode).toBe('WXYZ-1234')
    expect(st1.verificationUrl).toContain('accounts.x.ai')

    // Finish auth
    child.emit('close', 0)
    const st2 = await ctrl.startOrPoll('/bin/grok', { initialWaitMs: 50 })
    expect(st2.status).toBe('authenticated')

    // Restart and fail with error event
    child = makeFakeChild()
    const pErr = ctrl.startOrPoll('/bin/grok', {
      restart: true,
      spawnImpl: (() => {
        setTimeout(() => child.emit('error', new Error('spawn boom')), 10)
        return child
      }) as never,
      initialWaitMs: 300
    })
    const stErr = await pErr
    expect(stErr.status).toBe('failed')
    expect(stErr.message).toContain('spawn boom')

    // Restart and close with exit code 2 + cancel
    child = makeFakeChild()
    const pWait = ctrl.startOrPoll('/bin/grok', {
      restart: true,
      spawnImpl: (() => child) as never,
      initialWaitMs: 80
    })
    const stWait = await pWait
    expect(stWait.status).toBe('pending')
    child.emit('close', 2)
    const stFail = await ctrl.startOrPoll('/bin/grok', {
      spawnImpl: (() => child) as never,
      initialWaitMs: 20
    })
    expect(stFail.status).toBe('pending')
    ctrl.cancel()
  })

  it('runGrokChatCompletion handles text, small vision prompt-json, large vision prompt-file, and errors', async () => {
    const tmp = makeTmp()
    const chatRes = await runGrokChatCompletion(
      '/bin/grok',
      {
        model: 'grok-4.7',
        messages: [
          { role: 'system', content: 'Be brief' },
          { role: 'user', content: 'Say hi' }
        ]
      },
      {
        tmpRoot: tmp,
        execFileImpl: async (_f, args) => {
          expect(args).toContain('--prompt-file')
          return { stdout: '{"text":"Hello director!"}', stderr: '', exitCode: 0 }
        }
      }
    )
    expect(chatRes.choices[0]?.message.content).toBe('Hello director!')

    // Small vision (both ACP block and image_url data URL) -> --prompt-json
    const smallB64 = Buffer.from('tiny-img').toString('base64')
    await runGrokChatCompletion(
      '/bin/grok',
      {
        messages: [
          {
            role: 'user',
            content: [
              null as never,
              { type: 'text', text: 'Describe' },
              { type: 'image', mimeType: 'image/jpeg', data: smallB64 },
              {
                type: 'image_url',
                image_url: { url: `data:image/webp;base64,${smallB64}` }
              },
              {
                type: 'image_url',
                image_url: { url: `data:image/gif;base64,${smallB64}` }
              }
            ]
          }
        ]
      },
      {
        tmpRoot: tmp,
        execFileImpl: async (_f, args) => {
          expect(args).toContain('--prompt-json')
          return { stdout: '{"response":"Vision OK"}', stderr: '', exitCode: 0 }
        }
      }
    )

    // Large vision (> 28_000 chars) -> falls back to --prompt-file to prevent E2BIG
    const bigB64 = 'A'.repeat(30_000)
    await runGrokChatCompletion(
      '/bin/grok',
      {
        messages: [
          {
            role: 'user',
            content: [{ type: 'image', mimeType: 'image/png', data: bigB64 }]
          }
        ]
      },
      {
        tmpRoot: tmp,
        execFileImpl: async (_f, args) => {
          expect(args).toContain('--prompt-file')
          return { stdout: '{"text":"Big OK"}', stderr: '', exitCode: 0 }
        }
      }
    )

    await expect(
      runGrokChatCompletion(
        '/bin/grok',
        { messages: [{ role: 'user', content: 'x' }] },
        {
          tmpRoot: tmp,
          execFileImpl: async () => ({
            stdout: '',
            stderr: 'boom',
            exitCode: 1
          })
        }
      )
    ).rejects.toThrow(/Grok CLI exited/)
  })

  it('runGrokMediaTool and findGeneratedMediaFile cover image-gen, image-edit, image_to_video, reference_to_video, session harvest, and errors', async () => {
    const tmp = makeTmp()
    const grokHome = join(tmp, 'grok-home')

    // 1) image-gen writing output.png directly in sandbox
    const genImg = await runGrokMediaTool(
      '/bin/grok',
      {
        kind: 'image-gen',
        prompt: 'Neon detective',
        aspectRatio: '9:16'
      },
      {
        tmpRoot: tmp,
        grokHome,
        execFileImpl: async (_f, _args, opts) => {
          writeFileSync(join(String(opts.cwd), 'output.png'), Buffer.from([1, 2, 3, 4]))
          return { stdout: '{}', stderr: '', exitCode: 0 }
        }
      }
    )
    expect(genImg.mime).toBe('image/png')
    expect(genImg.bytes.length).toBe(4)

    // 2) image-edit harvesting from ~/.grok/sessions/<encoded>/<uuid>/images/
    const editImg = await runGrokMediaTool(
      '/bin/grok',
      {
        kind: 'image-edit',
        prompt: 'Add rain',
        aspectRatio: '16:9',
        imageBytes: Buffer.from([9, 9, 9])
      },
      {
        tmpRoot: tmp,
        grokHome,
        execFileImpl: async (_f, _args, opts) => {
          const realCwd = realpathSync(String(opts.cwd))
          const sessImgDir = join(
            grokHome,
            'sessions',
            encodeURIComponent(realCwd),
            '11111111-1111-4111-8111-111111111111',
            'images'
          )
          mkdirSync(sessImgDir, { recursive: true })
          writeFileSync(join(sessImgDir, 'gen.webp'), Buffer.from([7, 8, 9]))
          return { stdout: '{}', stderr: '', exitCode: 0 }
        }
      }
    )
    expect(editImg.mime).toBe('image/webp')

    // 3) video with voices -> reference_to_video
    const voicedVid = await runGrokMediaTool(
      '/bin/grok',
      {
        kind: 'video',
        prompt: 'She speaks',
        seconds: 6,
        aspectRatio: '9:16',
        imageBytes: Buffer.from([1, 2]),
        voices: ['ara']
      },
      {
        tmpRoot: tmp,
        grokHome,
        execFileImpl: async (_f, args, opts) => {
          expect(args).toContain('reference_to_video')
          writeFileSync(join(String(opts.cwd), 'nested.mp4'), Buffer.from([0, 0, 0, 32]))
          return { stdout: '{}', stderr: '', exitCode: 0 }
        }
      }
    )
    expect(voicedVid.mime).toBe('video/mp4')

    // 4) video without voices + imageBytes -> image_to_video, plus text-only video
    await runGrokMediaTool(
      '/bin/grok',
      {
        kind: 'video',
        prompt: 'Camera pan',
        seconds: 10,
        imageBytes: Buffer.from([1, 2])
      },
      {
        tmpRoot: tmp,
        grokHome,
        execFileImpl: async (_f, args, opts) => {
          expect(args).toContain('image_to_video')
          mkdirSync(join(String(opts.cwd), 'sub'), { recursive: true })
          writeFileSync(join(String(opts.cwd), 'sub', 'clip.mp4'), Buffer.from([5, 6]))
          return { stdout: '{}', stderr: '', exitCode: 0 }
        }
      }
    )

    await runGrokMediaTool(
      '/bin/grok',
      { kind: 'video', prompt: 'Text video' },
      {
        tmpRoot: tmp,
        grokHome,
        execFileImpl: async (_f, _args, opts) => {
          writeFileSync(join(String(opts.cwd), 'output.mp4'), Buffer.from([5, 6]))
          return { stdout: '{}', stderr: '', exitCode: 0 }
        }
      }
    )

    // 5) Error when no media produced
    await expect(
      runGrokMediaTool(
        '/bin/grok',
        { kind: 'image-gen', prompt: 'Empty' },
        {
          tmpRoot: tmp,
          grokHome,
          execFileImpl: async () => ({ stdout: '', stderr: 'bad', exitCode: 2 })
        }
      )
    ).rejects.toThrow(/Grok media CLI exited/)

    await expect(
      runGrokMediaTool(
        '/bin/grok',
        { kind: 'video', prompt: 'Empty 0' },
        {
          tmpRoot: tmp,
          grokHome,
          execFileImpl: async () => ({ stdout: '', stderr: '', exitCode: 0 })
        }
      )
    ).rejects.toThrow(/without producing a video/)

    expect(findGeneratedMediaFile(join(tmp, 'nonexistent'), 'image', grokHome)).toBeNull()
  })
})
