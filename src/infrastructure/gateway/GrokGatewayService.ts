/**
 * Built-in In-Process Grok Build Bridge & Subscription Connector (`127.0.0.1` loopback only).
 *
 * Replaces the discontinued external `grok-cli-to-openai-compatible` (`gctoac`) package:
 * - Binds strictly to `127.0.0.1` (never `0.0.0.0` — impossible to expose or share across LAN)
 * - Uses an ephemeral per-process `gk_live_…` bearer key
 * - Routes Chat, Vision, Image Gen/Edit, and 6s/10s Video (`image_to_video` & `reference_to_video`
 *   with preset `voices[]`) directly to the user's unmodified official `grok` CLI
 * - Provides official `grok login --oauth`, `grok login --device-auth`, `grok logout`,
 *   Hermes Local Proxy (`127.0.0.1:8645`) detection, and Google Antigravity (`agy`) skill setup.
 */
import { randomBytes, randomUUID, timingSafeEqual } from 'crypto'
import { existsSync } from 'fs'
import { execFileSync } from 'child_process'
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse
} from 'http'
import { basename, join } from 'path'
import { GROK_GATEWAY_BASE_URL } from '../../domain/gatewayDefaults'
import { AppError } from '../../types/errors'
import {
  ANTIGRAVITY_DOCS_URL,
  GOOGLE_AI_STUDIO_KEY_URL,
  GOOGLE_ULTRA_CREDITS_URL,
  detectAntigravityEnvironment,
  installAntigravityDirectorSkill
} from './AntigravitySubagentService'
import {
  GrokDeviceAuthController,
  checkGrokCliAuth,
  runGrokChatCompletion,
  runGrokLogout,
  runGrokMediaTool,
  runGrokOauthLogin,
  type DeviceAuthState,
  type ExecFileFn,
  type SpawnFn
} from './GrokBuildRunner'

export const HERMES_PROXY_BASE_URL = 'http://127.0.0.1:8645/v1'

export type GrokInstallState =
  | 'ready'
  | 'grok_auth_missing'
  | 'gateway_starting'
  | 'gateway_missing'
  | 'grok_build_missing'
  | 'unhealthy'
  | 'error'

export interface GrokGatewayStatus {
  state: GrokInstallState
  message: string
  /** Legacy field preserved (`'in-process'` — external gctoac removed) */
  gctoacPath: string | null
  /** `grok` (Grok Build) binary path if found */
  grokPath: string | null
  /** True when `grok` CLI has an active signed-in subscription session */
  grokAuthenticated?: boolean
  /** True when local `hermes proxy start` (`127.0.0.1:8645`) is reachable */
  hermesProxyOk?: boolean
  /** Path to `agy` (Google Antigravity CLI) if installed */
  agyPath?: string | null
  /** True when Antigravity desktop app or config folder is detected */
  agyAppInstalled?: boolean
  /** True when `~/.gemini/config/skills/instant-drama/SKILL.md` is installed */
  agySkillInstalled?: boolean
  agySkillPath?: string
  /** Loopback bridge health */
  healthOk: boolean
  port: number
  baseUrl: string
  adminUrl: string
  version?: string
  details?: string
}

const DEFAULT_PORT = 3847

/** PATH lookup helper (cross-platform). */
export function whichOnPath(
  command: string,
  opts: {
    platform?: string
    execSync?: (cmd: string, o: { encoding: BufferEncoding }) => string
    exists?: (p: string) => boolean
  } = {}
): string | null {
  const platform = opts.platform ?? process.platform
  const exists = opts.exists ?? ((p: string) => existsSync(p))
  if (!/^[A-Za-z0-9._-]+$/.test(command)) return null
  try {
    let which = ''
    if (opts.execSync) {
      which = opts.execSync(
        platform === 'win32' ? `where ${command}` : `command -v ${command}`,
        { encoding: 'utf-8' as const }
      )
    } else {
      which = execFileSync(platform === 'win32' ? 'where' : 'which', [command], {
        encoding: 'utf-8'
      })
    }
    const first = which.trim().split(/\r?\n/)[0]
    if (first && exists(first)) return first
  } catch {
    /* not on PATH */
  }
  return null
}

export interface NodeLaunch {
  execPath: string
  env: NodeJS.ProcessEnv
  usedElectronAsNode: boolean
}

function looksLikeElectronBinary(filePath: string): boolean {
  return /electron/i.test(basename(filePath))
}

function looksLikeNodeBinary(filePath: string): boolean {
  return /^node(\.exe)?$/i.test(basename(filePath))
}

export function resolveNodeLaunch(
  opts: {
    execPath?: string
    env?: NodeJS.ProcessEnv
    platform?: string
    which?: typeof whichOnPath
    exists?: (p: string) => boolean
  } = {}
): NodeLaunch {
  const envIn = opts.env ?? process.env
  const current = opts.execPath ?? process.execPath
  const exists = opts.exists ?? ((p: string) => existsSync(p))
  const which = opts.which ?? whichOnPath
  const env: NodeJS.ProcessEnv = { ...envIn }

  const candidates: Array<string | undefined> = [
    envIn.NODE_BINARY,
    envIn.npm_node_execpath,
    looksLikeElectronBinary(current) ? undefined : current,
    which('node', { platform: opts.platform, exists }) ?? undefined,
    '/usr/local/bin/node',
    '/usr/bin/node'
  ]

  for (const candidate of candidates) {
    if (!candidate || !exists(candidate)) continue
    if (looksLikeElectronBinary(candidate)) continue
    if (!looksLikeNodeBinary(candidate)) continue
    delete env.ELECTRON_RUN_AS_NODE
    return { execPath: candidate, env, usedElectronAsNode: false }
  }

  env.ELECTRON_RUN_AS_NODE = '1'
  return { execPath: current, env, usedElectronAsNode: true }
}

interface VideoJobEntry {
  id: string
  status: 'queued' | 'in_progress' | 'completed' | 'failed'
  bytes: Buffer | null
  error: string | null
  createdAt: number
}

export interface GrokGatewayOptions {
  port?: number
  baseUrl?: string
  projectRoot?: string
  homeDir?: string
  fetchImpl?: typeof fetch
  execFileImpl?: ExecFileFn
  spawnImpl?: SpawnFn
  whichImpl?: typeof whichOnPath
  existsImpl?: (p: string) => boolean
}

function readRequestBuffer(
  req: IncomingMessage,
  maxBytes = 52_428_800
): Promise<Buffer> {
  return new Promise((resolveBuf, rejectBuf) => {
    const chunks: Buffer[] = []
    let total = 0
    req.on('data', (chunk: Buffer) => {
      total += chunk.length
      if (total > maxBytes) {
        req.destroy()
        rejectBuf(new Error('Payload too large'))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolveBuf(Buffer.concat(chunks)))
    req.on('error', rejectBuf)
  })
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  payload: unknown
): void {
  const body = JSON.stringify(payload)
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  })
  res.end(body)
}

export class GrokGatewayService {
  private readonly port: number
  private readonly projectRoot: string
  private readonly homeDir?: string
  private readonly fetchFn: typeof fetch
  private readonly execFileImpl?: ExecFileFn
  private readonly spawnImpl?: SpawnFn
  private readonly whichImpl: typeof whichOnPath
  private readonly existsImpl: (p: string) => boolean

  private server: Server | null = null
  private activePort: number
  private starting: Promise<GrokGatewayStatus> | null = null
  private localApiKey: string = `gk_live_${randomBytes(20).toString('hex')}`
  private cachedModels: string[] = ['grok-4.7', 'grok-4.5', 'grok-4', 'grok-3-mini']
  private cachedAuth: { ok: boolean; at: number; msg: string } | null = null
  private readonly docsStore = new Map<string, Buffer>()
  private readonly videoJobs = new Map<string, VideoJobEntry>()
  private readonly deviceAuth = new GrokDeviceAuthController()

  constructor(
    portOrOpts: number | GrokGatewayOptions = DEFAULT_PORT,
    projectRoot = process.cwd()
  ) {
    if (typeof portOrOpts === 'number') {
      this.port = portOrOpts
      this.activePort = portOrOpts
      this.projectRoot = projectRoot
      this.fetchFn = fetch.bind(globalThis)
      this.whichImpl = whichOnPath
      this.existsImpl = (p) => existsSync(p)
    } else {
      const parsedPort = portOrOpts.baseUrl
        ? Number(new URL(portOrOpts.baseUrl).port || DEFAULT_PORT)
        : (portOrOpts.port ?? DEFAULT_PORT)
      this.port = Number.isFinite(parsedPort) && parsedPort >= 0 ? parsedPort : DEFAULT_PORT
      this.activePort = this.port
      this.projectRoot = portOrOpts.projectRoot ?? projectRoot
      this.homeDir = portOrOpts.homeDir
      this.fetchFn = portOrOpts.fetchImpl ?? fetch.bind(globalThis)
      this.execFileImpl = portOrOpts.execFileImpl
      this.spawnImpl = portOrOpts.spawnImpl
      this.whichImpl = portOrOpts.whichImpl ?? whichOnPath
      this.existsImpl = portOrOpts.existsImpl ?? ((p) => existsSync(p))
    }
  }

  get baseUrl(): string {
    return `http://127.0.0.1:${this.activePort}/v1`
  }

  get adminUrl(): string {
    return 'https://accounts.x.ai'
  }

  getLocalApiKey(): string {
    return this.localApiKey
  }

  /** Legacy helper retained (`'in-process'` built-in bridge, no gctoac needed). */
  resolveGctoacPath(): string {
    return 'in-process'
  }

  /** Resolve official Grok Build CLI binary (`grok`). */
  resolveGrokBuildPath(): string | null {
    const which = this.whichImpl('grok', { exists: this.existsImpl })
    if (which) return which
    const home =
      this.homeDir || process.env.HOME || process.env.USERPROFILE || ''
    const isWin = process.platform === 'win32'
    const bin = isWin ? 'grok.exe' : 'grok'
    const candidates = [
      join(home, '.grok', 'bin', bin),
      join(home, '.local', 'bin', bin),
      '/opt/homebrew/bin/grok',
      '/usr/local/bin/grok'
    ]
    for (const p of candidates) {
      if (this.existsImpl(p)) return p
    }
    return null
  }

  async checkGrokSubscriptionAuth(force = false): Promise<{
    authenticated: boolean
    models: string[]
    message: string
  }> {
    const grokPath = this.resolveGrokBuildPath()
    if (!grokPath) {
      return {
        authenticated: false,
        models: [],
        message: 'Grok Build CLI not installed'
      }
    }
    const now = Date.now()
    if (!force && this.cachedAuth && now - this.cachedAuth.at < 10_000) {
      return {
        authenticated: this.cachedAuth.ok,
        models: this.cachedModels,
        message: this.cachedAuth.msg
      }
    }
    const res = await checkGrokCliAuth(grokPath, {
      execFileImpl: this.execFileImpl
    })
    if (res.models.length > 0) {
      this.cachedModels = res.models
    }
    this.cachedAuth = {
      ok: res.authenticated,
      at: now,
      msg: res.message
    }
    return res
  }

  async probeHermesProxy(timeoutMs = 1_000): Promise<boolean> {
    try {
      const res = await this.fetchFn(`${HERMES_PROXY_BASE_URL}/models`, {
        signal: AbortSignal.timeout(timeoutMs)
      })
      return res.ok || res.status === 401
    } catch {
      return false
    }
  }

  async healthCheck(timeoutMs = 2_000): Promise<boolean> {
    if (this.server?.listening) return true
    try {
      const res = await this.fetchFn(
        `http://127.0.0.1:${this.activePort}/health`,
        { signal: AbortSignal.timeout(timeoutMs) }
      )
      return res.ok
    } catch {
      return false
    }
  }

  async getStatus(opts?: { forceAuthCheck?: boolean }): Promise<GrokGatewayStatus> {
    const grokPath = this.resolveGrokBuildPath()
    const healthOk = await this.healthCheck()
    const hermesProxyOk = await this.probeHermesProxy()
    const agy = detectAntigravityEnvironment({
      which: (cmd) => this.whichImpl(cmd, { exists: this.existsImpl }),
      exists: this.existsImpl,
      homeDir: this.homeDir
    })

    const base = {
      gctoacPath: 'in-process',
      grokPath,
      hermesProxyOk,
      agyPath: agy.agyPath,
      agyAppInstalled: agy.agyAppInstalled,
      agySkillInstalled: agy.agySkillInstalled,
      agySkillPath: agy.agySkillPath,
      healthOk,
      port: this.activePort,
      baseUrl: this.baseUrl,
      adminUrl: this.adminUrl
    }

    if (!grokPath) {
      return {
        ...base,
        grokAuthenticated: false,
        state: 'grok_build_missing',
        message:
          'Grok Build CLI not found. Install the official `grok` CLI, then click Connect.'
      }
    }

    const auth = await this.checkGrokSubscriptionAuth(Boolean(opts?.forceAuthCheck))
    if (!auth.authenticated) {
      return {
        ...base,
        grokAuthenticated: false,
        state: 'grok_auth_missing',
        message: 'Grok CLI installed — sign in with your Grok Ultra / SuperGrok account.'
      }
    }

    if (healthOk) {
      return {
        ...base,
        grokAuthenticated: true,
        state: 'ready',
        message: `Grok Ultra Bridge online · 127.0.0.1:${this.activePort}`
      }
    }

    if (this.starting) {
      return {
        ...base,
        grokAuthenticated: true,
        state: 'gateway_starting',
        message: 'Starting local Grok Bridge…'
      }
    }

    return {
      ...base,
      grokAuthenticated: true,
      state: 'unhealthy',
      message: `Local Grok Bridge idle on 127.0.0.1:${this.activePort}`
    }
  }

  async ensureRunning(): Promise<GrokGatewayStatus> {
    const grokPath = this.resolveGrokBuildPath()
    if (!grokPath) {
      return this.getStatus()
    }
    if (this.server?.listening) {
      return this.getStatus()
    }
    if (await this.healthCheck()) {
      return this.getStatus()
    }
    if (this.starting) {
      return this.starting
    }
    this.starting = this.startLoopbackServer()
      .then(() => this.getStatus())
      .finally(() => {
        this.starting = null
      })
    return this.starting
  }

  async validateApiKey(apiKey: string | null | undefined): Promise<boolean> {
    const key = apiKey?.trim()
    if (!key) return false
    if (this.server?.listening && key === this.localApiKey) return true
    try {
      const res = await this.fetchFn(`${this.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(3_000)
      })
      return res.ok
    } catch {
      return false
    }
  }

  static parseCreatedApiKey(text: string): string | null {
    if (!text) return null
    const labeled = text.match(/^\s*key:\s+(gk_live_[A-Za-z0-9_-]+)\s*$/im)
    if (labeled?.[1]) return labeled[1]
    const all = [...text.matchAll(/\b(gk_live_[A-Za-z0-9_-]{16,})\b/g)].map(
      (m) => m[1]!
    )
    if (all.length === 0) return null
    return all.sort((a, b) => b.length - a.length)[0]!
  }

  async ensureRunningWithApiKey(
    existingKey?: string | null
  ): Promise<{
    status: GrokGatewayStatus
    apiKey: string | null
    keyCreated: boolean
  }> {
    const status = await this.ensureRunning()
    if (status.state === 'grok_build_missing') {
      return { status, apiKey: null, keyCreated: false }
    }
    const existing = existingKey?.trim() || ''
    if (existing && (await this.validateApiKey(existing))) {
      return { status, apiKey: existing, keyCreated: false }
    }
    if (this.server?.listening) {
      return {
        status: await this.getStatus(),
        apiKey: this.localApiKey,
        keyCreated: true
      }
    }
    return { status, apiKey: null, keyCreated: false }
  }

  async loginGrokOauth(): Promise<{
    ok: boolean
    message: string
    status: GrokGatewayStatus
  }> {
    const grokPath = this.resolveGrokBuildPath()
    if (!grokPath) {
      throw new AppError(
        'AI_UNAVAILABLE',
        'errors.grokCliMissing',
        'Install the official Grok Build CLI (`grok`) first.'
      )
    }
    this.deviceAuth.cancel()
    const res = await runGrokOauthLogin(grokPath, {
      execFileImpl: this.execFileImpl
    })
    this.cachedAuth = null
    const status = await this.ensureRunning()
    const refreshed = await this.getStatus({ forceAuthCheck: true })
    return {
      ok: res.ok && Boolean(refreshed.grokAuthenticated),
      message: res.message,
      status: refreshed.healthOk ? refreshed : status
    }
  }

  async loginGrokDeviceAuth(opts?: { restart?: boolean }): Promise<
    DeviceAuthState & { gatewayStatus: GrokGatewayStatus }
  > {
    const grokPath = this.resolveGrokBuildPath()
    if (!grokPath) {
      throw new AppError(
        'AI_UNAVAILABLE',
        'errors.grokCliMissing',
        'Install the official Grok Build CLI (`grok`) first.'
      )
    }
    const state = await this.deviceAuth.startOrPoll(grokPath, {
      spawnImpl: this.spawnImpl,
      restart: opts?.restart
    })
    if (state.status === 'authenticated') {
      this.cachedAuth = null
      await this.ensureRunning()
    }
    const gatewayStatus = await this.getStatus({
      forceAuthCheck: state.status === 'authenticated'
    })
    return {
      ...state,
      gatewayStatus
    }
  }

  async logoutGrok(): Promise<{
    ok: boolean
    message: string
    status: GrokGatewayStatus
  }> {
    const grokPath = this.resolveGrokBuildPath()
    if (!grokPath) {
      return {
        ok: false,
        message: 'Grok Build CLI not installed',
        status: await this.getStatus()
      }
    }
    this.deviceAuth.cancel()
    const res = await runGrokLogout(grokPath, {
      execFileImpl: this.execFileImpl
    })
    this.cachedAuth = { ok: false, at: Date.now(), msg: 'Signed out' }
    return {
      ok: res.ok,
      message: res.message,
      status: await this.getStatus()
    }
  }

  async installAntigravitySkill(): Promise<{
    ok: true
    skillDir: string
    skillPath: string
    filesWritten: string[]
    status: GrokGatewayStatus
  }> {
    const installed = installAntigravityDirectorSkill({
      projectRoot: this.projectRoot,
      homeDir: this.homeDir,
      exists: this.existsImpl
    })
    return {
      ...installed,
      status: await this.getStatus()
    }
  }

  async stop(): Promise<void> {
    this.deviceAuth.cancel()
    this.docsStore.clear()
    this.videoJobs.clear()
    if (!this.server) return
    const srv = this.server
    this.server = null
    await new Promise<void>((resolveClose) => {
      srv.close(() => resolveClose())
    })
  }

  private isAuthorized(req: IncomingMessage): boolean {
    const hdr = String(req.headers.authorization ?? '').trim()
    if (!hdr) return false
    const token = hdr.replace(/^Bearer\s+/i, '').trim()
    const a = Buffer.from(token)
    const b = Buffer.from(this.localApiKey)
    if (a.length !== b.length) return false
    return timingSafeEqual(a, b)
  }

  private async startLoopbackServer(): Promise<void> {
    if (this.server?.listening) return

    const srv = createServer((req, res) => {
      void this.handleHttpRequest(req, res)
    })

    await new Promise<void>((resolveListen, rejectListen) => {
      const onError = (err: NodeJS.ErrnoException): void => {
        srv.removeListener('listening', onListening)
        rejectListen(err)
      }
      const onListening = (): void => {
        srv.removeListener('error', onError)
        const addr = srv.address()
        if (addr && typeof addr === 'object') {
          this.activePort = addr.port
        }
        this.server = srv
        resolveListen()
      }
      srv.once('error', onError)
      srv.once('listening', onListening)
      // Strictly 127.0.0.1 loopback — never 0.0.0.0
      srv.listen(this.port, '127.0.0.1')
    })
  }

  private async handleHttpRequest(
    req: IncomingMessage,
    res: ServerResponse
  ): Promise<void> {
    const method = (req.method || 'GET').toUpperCase()
    const urlObj = new URL(req.url || '/', `http://127.0.0.1:${this.activePort}`)
    const pathname = urlObj.pathname

    if (method === 'GET' && pathname === '/health') {
      sendJson(res, 200, {
        ok: true,
        mode: 'in-process-grok-build',
        host: '127.0.0.1'
      })
      return
    }

    if (!this.isAuthorized(req)) {
      sendJson(res, 401, {
        error: { message: 'Unauthorized local bridge token', code: 'unauthorized' }
      })
      return
    }

    const grokPath = this.resolveGrokBuildPath()
    if (!grokPath) {
      sendJson(res, 503, {
        error: { message: 'Grok Build CLI (`grok`) is not installed' }
      })
      return
    }

    try {
      if (method === 'GET' && pathname === '/v1/models') {
        const auth = await this.checkGrokSubscriptionAuth()
        if (!auth.authenticated) {
          sendJson(res, 401, {
            error: { message: auth.message }
          })
          return
        }
        sendJson(res, 200, {
          object: 'list',
          data: auth.models.map((id) => ({
            id,
            object: 'model',
            owned_by: 'xai-subscription'
          }))
        })
        return
      }

      if (method === 'POST' && pathname === '/v1/chat/completions') {
        const raw = await readRequestBuffer(req)
        const body = JSON.parse(raw.toString('utf8') || '{}') as {
          model?: string
          messages?: Array<{ role?: string; content?: unknown }>
        }
        const completion = await runGrokChatCompletion(grokPath, body, {
          execFileImpl: this.execFileImpl
        })
        sendJson(res, 200, completion)
        return
      }

      if (method === 'POST' && pathname === '/v1/images/generations') {
        const raw = await readRequestBuffer(req)
        const body = JSON.parse(raw.toString('utf8') || '{}') as {
          prompt?: string
          model?: string
          aspect_ratio?: string
        }
        const img = await runGrokMediaTool(
          grokPath,
          {
            kind: 'image-gen',
            prompt: String(body.prompt ?? ''),
            model: body.model,
            aspectRatio: body.aspect_ratio
          },
          { execFileImpl: this.execFileImpl }
        )
        sendJson(res, 200, {
          created: Math.floor(Date.now() / 1000),
          data: [{ b64_json: img.bytes.toString('base64') }]
        })
        return
      }

      if (method === 'POST' && pathname === '/v1/images/edits') {
        const raw = await readRequestBuffer(req)
        const ct = String(req.headers['content-type'] ?? '')
        const webReq = new Request('http://127.0.0.1/v1/images/edits', {
          method: 'POST',
          headers: { 'content-type': ct },
          body: new Uint8Array(raw)
        })
        const form = await webReq.formData()
        const prompt = String(form.get('prompt') ?? '')
        const model = String(form.get('model') ?? '') || undefined
        const aspectRatio = String(form.get('aspect_ratio') ?? '') || undefined
        const fileEntry = form.get('image')
        let imageBytes: Buffer | undefined
        if (fileEntry && typeof (fileEntry as Blob).arrayBuffer === 'function') {
          imageBytes = Buffer.from(await (fileEntry as Blob).arrayBuffer())
        }
        const img = await runGrokMediaTool(
          grokPath,
          {
            kind: imageBytes ? 'image-edit' : 'image-gen',
            prompt,
            model,
            aspectRatio,
            imageBytes
          },
          { execFileImpl: this.execFileImpl }
        )
        sendJson(res, 200, {
          created: Math.floor(Date.now() / 1000),
          data: [{ b64_json: img.bytes.toString('base64') }]
        })
        return
      }

      if (method === 'POST' && pathname === '/v1/documents') {
        const raw = await readRequestBuffer(req)
        const ct = String(req.headers['content-type'] ?? '')
        let fileBuf: Buffer | null = null
        if (ct.includes('multipart/form-data')) {
          const webReq = new Request('http://127.0.0.1/v1/documents', {
            method: 'POST',
            headers: { 'content-type': ct },
            body: new Uint8Array(raw)
          })
          const form = await webReq.formData()
          const f = form.get('file') ?? form.get('image')
          if (f && typeof (f as Blob).arrayBuffer === 'function') {
            fileBuf = Buffer.from(await (f as Blob).arrayBuffer())
          }
        } else {
          fileBuf = raw
        }
        const docId = `doc_${randomUUID()}`
        if (fileBuf && fileBuf.length > 0) {
          // Bound cache size so long sessions don't leak memory
          if (this.docsStore.size >= 32) {
            const oldest = this.docsStore.keys().next().value
            if (oldest) this.docsStore.delete(oldest)
          }
          this.docsStore.set(docId, fileBuf)
        }
        sendJson(res, 200, { id: docId, document_id: docId })
        return
      }

      if (method === 'POST' && pathname === '/v1/videos') {
        const raw = await readRequestBuffer(req)
        const body = JSON.parse(raw.toString('utf8') || '{}') as {
          prompt?: string
          model?: string
          seconds?: number
          aspect_ratio?: string
          source_document_id?: string
          voices?: string[]
        }
        const jobId = `vid_${randomUUID()}`
        const refBytes = body.source_document_id
          ? this.docsStore.get(body.source_document_id)
          : undefined
        const job: VideoJobEntry = {
          id: jobId,
          status: 'in_progress',
          bytes: null,
          error: null,
          createdAt: Date.now()
        }
        if (this.videoJobs.size >= 24) {
          const oldest = this.videoJobs.keys().next().value
          if (oldest) this.videoJobs.delete(oldest)
        }
        this.videoJobs.set(jobId, job)

        void runGrokMediaTool(
          grokPath,
          {
            kind: 'video',
            prompt: String(body.prompt ?? ''),
            model: body.model,
            seconds: body.seconds,
            aspectRatio: body.aspect_ratio,
            imageBytes: refBytes,
            voices: Array.isArray(body.voices) ? body.voices : undefined
          },
          { execFileImpl: this.execFileImpl }
        )
          .then((out) => {
            job.bytes = out.bytes
            job.status = 'completed'
          })
          .catch((err) => {
            job.error = err instanceof Error ? err.message : String(err)
            job.status = 'failed'
          })

        sendJson(res, 200, { id: jobId, object: 'video', status: job.status })
        return
      }

      const videoMatch = /^\/v1\/videos\/([^/]+)(\/content)?$/.exec(pathname)
      if (method === 'GET' && videoMatch) {
        const id = decodeURIComponent(videoMatch[1]!)
        const isContent = Boolean(videoMatch[2])
        const job = this.videoJobs.get(id)
        if (!job) {
          sendJson(res, 404, { error: { message: 'Video job not found' } })
          return
        }
        if (!isContent) {
          sendJson(res, 200, {
            id: job.id,
            object: 'video',
            status: job.status,
            error: job.error
          })
          return
        }
        if (job.status !== 'completed' || !job.bytes) {
          sendJson(res, 409, {
            error: { message: job.error || 'Video job is not completed yet' }
          })
          return
        }
        res.writeHead(200, {
          'Content-Type': 'video/mp4',
          'Content-Length': String(job.bytes.length),
          'Cache-Control': 'no-store'
        })
        res.end(job.bytes)
        return
      }

      sendJson(res, 404, { error: { message: `Not found: ${method} ${pathname}` } })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      sendJson(res, 502, { error: { message } })
    }
  }

  static grokBuildInstallUrl(): string {
    return 'https://x.ai/'
  }

  static grokBuildInstallCommand(): string {
    return 'curl -fsSL https://x.ai/cli/install.sh | bash'
  }

  static gatewayDocsUrl(): string {
    return 'https://docs.x.ai/docs'
  }

  static googleAiStudioKeyUrl(): string {
    return GOOGLE_AI_STUDIO_KEY_URL
  }

  static googleUltraCreditsUrl(): string {
    return GOOGLE_ULTRA_CREDITS_URL
  }

  static antigravityDocsUrl(): string {
    return ANTIGRAVITY_DOCS_URL
  }
}

let instance: GrokGatewayService | null = null

export function getGrokGatewayService(): GrokGatewayService {
  if (!instance) {
    instance = new GrokGatewayService(DEFAULT_PORT, process.cwd())
  }
  return instance
}

export function isGrokGatewayPreset(
  provider: string | undefined | null
): boolean {
  return !provider || provider === 'grok-gateway'
}

void GROK_GATEWAY_BASE_URL
