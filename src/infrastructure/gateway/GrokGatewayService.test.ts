import { EventEmitter } from 'events'
import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  GrokGatewayService,
  HERMES_PROXY_BASE_URL,
  getGrokGatewayService,
  isGrokGatewayPreset,
  resolveNodeLaunch,
  whichOnPath
} from './GrokGatewayService'

describe('GrokGatewayService (in-process 127.0.0.1 Grok Build bridge)', () => {
  const dirs: string[] = []
  const services: GrokGatewayService[] = []

  const makeTmp = (): string => {
    const d = mkdtempSync(join(tmpdir(), 'idm-gw-test-'))
    dirs.push(d)
    return d
  }

  afterEach(async () => {
    for (const s of services.splice(0)) {
      await s.stop()
    }
    for (const d of dirs.splice(0)) {
      rmSync(d, { recursive: true, force: true })
    }
  })

  it('exports static URLs, parseCreatedApiKey, whichOnPath, resolveNodeLaunch, and preset helper', () => {
    expect(HERMES_PROXY_BASE_URL).toBe('http://127.0.0.1:8645/v1')
    expect(GrokGatewayService.grokBuildInstallUrl()).toContain('x.ai')
    expect(GrokGatewayService.grokBuildInstallCommand()).toContain('curl')
    expect(GrokGatewayService.gatewayDocsUrl()).toContain('x.ai')
    expect(GrokGatewayService.googleAiStudioKeyUrl()).toContain('aistudio.google.com')
    expect(GrokGatewayService.googleUltraCreditsUrl()).toContain('developers.google.com')
    expect(GrokGatewayService.antigravityDocsUrl()).toContain('antigravity.google')
    expect(getGrokGatewayService()).toBe(getGrokGatewayService())
    expect(isGrokGatewayPreset(undefined)).toBe(true)
    expect(isGrokGatewayPreset('grok-gateway')).toBe(true)
    expect(isGrokGatewayPreset('openai')).toBe(false)

    expect(GrokGatewayService.parseCreatedApiKey('')).toBeNull()
    expect(GrokGatewayService.parseCreatedApiKey('nope')).toBeNull()
    expect(
      GrokGatewayService.parseCreatedApiKey('  key: gk_live_1234567890abcdef  ')
    ).toBe('gk_live_1234567890abcdef')
    expect(
      GrokGatewayService.parseCreatedApiKey(
        'gk_live_short123456789012 and gk_live_much_longer_token_1234567890'
      )
    ).toBe('gk_live_much_longer_token_1234567890')

    expect(
      whichOnPath('grok', {
        execSync: () => '/usr/local/bin/grok\n',
        exists: () => true
      })
    ).toBe('/usr/local/bin/grok')
    expect(
      whichOnPath('grok', {
        platform: 'win32',
        execSync: () => 'C:\\grok.exe',
        exists: () => false
      })
    ).toBeNull()
    expect(
      whichOnPath('grok', {
        execSync: () => {
          throw new Error('missing')
        }
      })
    ).toBeNull()

    const nodeHit = resolveNodeLaunch({
      execPath: '/Applications/Electron.app/Contents/MacOS/Electron',
      env: { NODE_BINARY: '/usr/local/bin/node', ELECTRON_RUN_AS_NODE: '1' },
      exists: (p) => p === '/usr/local/bin/node',
      which: () => null
    })
    expect(nodeHit.usedElectronAsNode).toBe(false)
    expect(nodeHit.execPath).toBe('/usr/local/bin/node')

    const electronFallback = resolveNodeLaunch({
      execPath: '/Applications/Electron',
      env: {},
      exists: () => false,
      which: () => null
    })
    expect(electronFallback.usedElectronAsNode).toBe(true)
    expect(electronFallback.env.ELECTRON_RUN_AS_NODE).toBe('1')
  })

  it('handles missing grok binary and unauthenticated states cleanly', async () => {
    const home = makeTmp()
    const gwMissing = new GrokGatewayService({
      port: 0,
      projectRoot: home,
      homeDir: home,
      whichImpl: () => null,
      existsImpl: () => false,
      fetchImpl: async () => {
        throw new Error('offline')
      }
    })
    services.push(gwMissing)
    expect(gwMissing.resolveGctoacPath()).toBe('in-process')
    expect(gwMissing.resolveGrokBuildPath()).toBeNull()

    const stMissing = await gwMissing.getStatus()
    expect(stMissing.state).toBe('grok_build_missing')
    expect(stMissing.grokAuthenticated).toBe(false)
    expect((await gwMissing.checkGrokSubscriptionAuth()).authenticated).toBe(false)

    const ensuredMissing = await gwMissing.ensureRunningWithApiKey()
    expect(ensuredMissing.apiKey).toBeNull()

    await expect(gwMissing.loginGrokOauth()).rejects.toMatchObject({
      message: 'errors.grokCliMissing'
    })
    await expect(gwMissing.loginGrokDeviceAuth()).rejects.toMatchObject({
      message: 'errors.grokCliMissing'
    })
    const outMissing = await gwMissing.logoutGrok()
    expect(outMissing.ok).toBe(false)

    // Installed via home fallback (~/.grok/bin/grok) but not signed in yet
    const fakeGrok = join(home, '.grok', 'bin', 'grok')
    const gwUnauth = new GrokGatewayService({
      port: 0,
      projectRoot: home,
      homeDir: home,
      whichImpl: () => null,
      existsImpl: (p) => p === fakeGrok,
      fetchImpl: async (url) => {
        if (String(url).includes('8645')) {
          return new Response('{}', { status: 200 })
        }
        throw new Error('down')
      },
      execFileImpl: async (_bin, args) => {
        if (args[0] === 'models') {
          return { stdout: '', stderr: 'Not logged in', exitCode: 1 }
        }
        return { stdout: 'ok', stderr: '', exitCode: 0 }
      }
    })
    services.push(gwUnauth)
    const stUnauth = await gwUnauth.getStatus()
    expect(stUnauth.state).toBe('grok_auth_missing')
    expect(stUnauth.hermesProxyOk).toBe(true)
  })

  it('runs loopback 127.0.0.1 HTTP server for health, models, chat, images, documents, videos, OAuth, device-code, logout, and skill install', async () => {
    const home = makeTmp()
    const fakeGrok = '/usr/local/bin/grok'
    let authed = true

    const gw = new GrokGatewayService({
      port: 0,
      projectRoot: home,
      homeDir: home,
      whichImpl: (cmd) => (cmd === 'grok' ? fakeGrok : null),
      existsImpl: () => false,
      execFileImpl: async (_bin, args, opts) => {
        if (args[0] === 'models') {
          return authed
            ? { stdout: '* grok-4.7\n* grok-4.5', stderr: '', exitCode: 0 }
            : { stdout: '', stderr: 'login required', exitCode: 1 }
        }
        if (args[0] === 'login' && args[1] === '--oauth') {
          authed = true
          return { stdout: 'Logged in', stderr: '', exitCode: 0 }
        }
        if (args[0] === 'logout') {
          authed = false
          return { stdout: 'Logged out', stderr: '', exitCode: 0 }
        }
        if (args.includes('--tools')) {
          const toolIdx = args.indexOf('--tools')
          const tool = args[toolIdx + 1] ?? ''
          if (tool.includes('video')) {
            writeFileSync(
              join(String(opts.cwd), 'output.mp4'),
              Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70])
            )
          } else {
            writeFileSync(
              join(String(opts.cwd), 'output.png'),
              Buffer.from([0x89, 0x50, 0x4e, 0x47])
            )
          }
          return { stdout: '{}', stderr: '', exitCode: 0 }
        }
        return { stdout: '{"text":"Scene 1 ready"}', stderr: '', exitCode: 0 }
      },
      spawnImpl: (() => {
        const proc = new EventEmitter() as EventEmitter & {
          stdout: EventEmitter
          stderr: EventEmitter
          kill: ReturnType<typeof vi.fn>
        }
        proc.stdout = new EventEmitter()
        proc.stderr = new EventEmitter()
        proc.kill = vi.fn()
        setTimeout(() => {
          proc.stdout.emit(
            'data',
            'Visit https://accounts.x.ai/device Code: TEST-9999\n'
          )
          proc.emit('close', 0)
        }, 15)
        return proc
      }) as never
    })
    services.push(gw)

    const { status, apiKey, keyCreated } = await gw.ensureRunningWithApiKey()
    expect(status.state).toBe('ready')
    expect(status.healthOk).toBe(true)
    expect(keyCreated).toBe(true)
    expect(apiKey).toMatch(/^gk_live_/)

    // Second call reuses existing key
    const second = await gw.ensureRunningWithApiKey(apiKey)
    expect(second.keyCreated).toBe(false)
    expect(second.apiKey).toBe(apiKey)

    const origin = gw.baseUrl.replace(/\/v1$/, '')
    const authHeaders = {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }

    // Health (no auth needed)
    const hRes = await fetch(`${origin}/health`)
    expect(hRes.status).toBe(200)
    const hJson = (await hRes.json()) as { host: string }
    expect(hJson.host).toBe('127.0.0.1')

    // Unauthorized request
    const unauthRes = await fetch(`${gw.baseUrl}/models`)
    expect(unauthRes.status).toBe(401)

    // Models
    const mRes = await fetch(`${gw.baseUrl}/models`, { headers: authHeaders })
    expect(mRes.status).toBe(200)
    const mJson = (await mRes.json()) as { data: Array<{ id: string }> }
    expect(mJson.data.map((x) => x.id)).toContain('grok-4.7')

    // Chat completions
    const cRes = await fetch(`${gw.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        model: 'grok-4.7',
        messages: [{ role: 'user', content: 'Write beat 1' }]
      })
    })
    expect(cRes.status).toBe(200)
    const cJson = (await cRes.json()) as {
      choices: Array<{ message: { content: string } }>
    }
    expect(cJson.choices[0]?.message.content).toBe('Scene 1 ready')

    // Image generation
    const iRes = await fetch(`${gw.baseUrl}/images/generations`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ prompt: 'Poster', aspect_ratio: '9:16' })
    })
    expect(iRes.status).toBe(200)
    const iJson = (await iRes.json()) as { data: Array<{ b64_json: string }> }
    expect(iJson.data[0]?.b64_json).toBeTruthy()

    // Image edit (multipart)
    const editForm = new FormData()
    editForm.append('prompt', 'Change lighting')
    editForm.append(
      'image',
      new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }),
      'ref.png'
    )
    const eRes = await fetch(`${gw.baseUrl}/images/edits`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: editForm
    })
    expect(eRes.status).toBe(200)

    // Document upload + Video job + Poll + Content
    const docForm = new FormData()
    docForm.append(
      'file',
      new Blob([new Uint8Array([4, 5, 6])], { type: 'image/png' }),
      'frame.png'
    )
    const dRes = await fetch(`${gw.baseUrl}/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: docForm
    })
    const docJson = (await dRes.json()) as { id: string }
    expect(docJson.id).toMatch(/^doc_/)

    const vRes = await fetch(`${gw.baseUrl}/videos`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        prompt: 'Hero turns around',
        seconds: 6,
        source_document_id: docJson.id,
        voices: ['ara']
      })
    })
    const vJson = (await vRes.json()) as { id: string }
    expect(vJson.id).toMatch(/^vid_/)

    // Wait briefly for async job completion
    let vidDone = false
    for (let i = 0; i < 20; i++) {
      const pRes = await fetch(`${gw.baseUrl}/videos/${vJson.id}`, {
        headers: authHeaders
      })
      const pJson = (await pRes.json()) as { status: string }
      if (pJson.status === 'completed') {
        vidDone = true
        break
      }
      await new Promise((r) => setTimeout(r, 25))
    }
    expect(vidDone).toBe(true)

    const contentRes = await fetch(`${gw.baseUrl}/videos/${vJson.id}/content`, {
      headers: authHeaders
    })
    expect(contentRes.status).toBe(200)
    expect((await contentRes.arrayBuffer()).byteLength).toBeGreaterThan(0)

    // Unknown video & unknown route -> 404
    const missVid = await fetch(`${gw.baseUrl}/videos/vid_missing`, {
      headers: authHeaders
    })
    expect(missVid.status).toBe(404)
    const missRoute = await fetch(`${gw.baseUrl}/unknown`, {
      headers: authHeaders
    })
    expect(missRoute.status).toBe(404)

    // Logout -> OAuth login -> Device auth -> Antigravity skill install
    const out = await gw.logoutGrok()
    expect(out.ok).toBe(true)
    const unauthModels = await fetch(`${gw.baseUrl}/models`, {
      headers: authHeaders
    })
    expect(unauthModels.status).toBe(401)

    const relogin = await gw.loginGrokOauth()
    expect(relogin.ok).toBe(true)

    const devAuth = await gw.loginGrokDeviceAuth({ restart: true })
    expect(devAuth.status).toBe('authenticated')

    const skillRes = await gw.installAntigravitySkill()
    expect(skillRes.ok).toBe(true)
    expect(skillRes.skillPath).toContain('instant-drama')
  })

  it('covers idle/unhealthy status, remote validateApiKey, raw document upload, failed video 409, and 502 error handling', async () => {
    const home = makeTmp()
    let failMedia = false

    // Instance 1: authenticated but not started -> unhealthy, plus remote validateApiKey
    const gwIdle = new GrokGatewayService({
      baseUrl: 'http://127.0.0.1:0',
      projectRoot: home,
      homeDir: home,
      whichImpl: (c) => (c === 'grok' ? '/usr/local/bin/grok' : null),
      existsImpl: () => false,
      fetchImpl: async (u) => {
        if (String(u).endsWith('/models')) {
          return new Response('{}', { status: 200 })
        }
        throw new Error('offline')
      },
      execFileImpl: async () => ({
        stdout: '* grok-4.7',
        stderr: '',
        exitCode: 0
      })
    })
    services.push(gwIdle)
    const idleSt = await gwIdle.getStatus()
    expect(idleSt.state).toBe('unhealthy')
    expect(await gwIdle.validateApiKey('')).toBe(false)
    expect(await gwIdle.validateApiKey('gk_live_remote')).toBe(true)

    const gwFailKey = new GrokGatewayService({
      port: 0,
      projectRoot: home,
      homeDir: home,
      whichImpl: () => '/usr/local/bin/grok',
      existsImpl: () => false,
      fetchImpl: async () => {
        throw new Error('net down')
      },
      execFileImpl: async (_b, args) => {
        if (args.includes('--tools') && failMedia) {
          return { stdout: '', stderr: 'media fail', exitCode: 2 }
        }
        return { stdout: '* grok-4.7', stderr: '', exitCode: 0 }
      }
    })
    services.push(gwFailKey)
    expect(await gwFailKey.validateApiKey('gk_live_bad')).toBe(false)

    // Concurrent ensureRunning shares in-flight starting promise
    const [e1, e2] = await Promise.all([
      gwFailKey.ensureRunning(),
      gwFailKey.ensureRunning()
    ])
    expect(e1.healthOk).toBe(true)
    expect(e2.healthOk).toBe(true)

    const { apiKey } = await gwFailKey.ensureRunningWithApiKey()
    const headers = { Authorization: `Bearer ${apiKey}` }

    // Raw binary POST /v1/documents (evicts when > 32)
    for (let i = 0; i < 34; i++) {
      const r = await fetch(`${gwFailKey.baseUrl}/documents`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/octet-stream' },
        body: Buffer.from([1, 2, 3])
      })
      expect(r.status).toBe(200)
    }

    // Failed video job -> 409 on /content
    failMedia = true
    const vf = await fetch(`${gwFailKey.baseUrl}/videos`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Will fail', seconds: 6 })
    })
    const vfJson = (await vf.json()) as { id: string }
    await new Promise((r) => setTimeout(r, 40))
    const c409 = await fetch(`${gwFailKey.baseUrl}/videos/${vfJson.id}/content`, {
      headers
    })
    expect(c409.status).toBe(409)

    // Malformed JSON -> 502 catch
    const badJson = await fetch(`${gwFailKey.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: '{invalid-json'
    })
    expect(badJson.status).toBe(502)

    // Video job eviction (> 24 jobs)
    for (let i = 0; i < 25; i++) {
      await fetch(`${gwFailKey.baseUrl}/videos`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: `Clip ${i}`, seconds: 6 })
      })
    }

    // Second instance sharing same port sees healthCheck=true, and listen conflict throws EADDRINUSE
    const activePort = Number(new URL(gwFailKey.baseUrl).port)
    let grokPresent = true
    const gwPeer = new GrokGatewayService({
      port: activePort,
      projectRoot: home,
      homeDir: home,
      whichImpl: () => (grokPresent ? '/usr/local/bin/grok' : null),
      existsImpl: () => false,
      execFileImpl: async () => ({ stdout: '* grok-4.7', stderr: '', exitCode: 0 })
    })
    services.push(gwPeer)
    const peerEnsured = await gwPeer.ensureRunningWithApiKey()
    expect(peerEnsured.status.healthOk).toBe(true)

    // Force startLoopbackServer on occupied port -> EADDRINUSE error branch
    await expect(
      (gwPeer as unknown as { startLoopbackServer: () => Promise<void> }).startLoopbackServer()
    ).rejects.toThrow()

    // Simulate grok binary disappearing while server is up -> 503
    const gwDynamic = new GrokGatewayService({
      port: 0,
      projectRoot: home,
      homeDir: home,
      whichImpl: () => (grokPresent ? '/usr/local/bin/grok' : null),
      existsImpl: () => false,
      execFileImpl: async () => ({ stdout: '* grok-4.7', stderr: '', exitCode: 0 })
    })
    services.push(gwDynamic)
    const dyn = await gwDynamic.ensureRunningWithApiKey()
    grokPresent = false
    const res503 = await fetch(`${gwDynamic.baseUrl}/models`, {
      headers: { Authorization: `Bearer ${dyn.apiKey}` }
    })
    expect(res503.status).toBe(503)
  })
})
