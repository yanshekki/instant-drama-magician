/**
 * Controllable HTTP server for browser remote control.
 * Used by CLI (`server/index.ts`) and Electron (Settings toggle).
 */
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse
} from 'http'
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  statSync,
  unlinkSync
} from 'fs'
import { basename, extname, join, resolve } from 'path'
import { Transform } from 'stream'
import { pipeline } from 'stream/promises'
import { createRuntime, type AppRuntime } from '../../runtime/createRuntime'
import { pathToFileUrl } from '../../domain/appPaths'
import { toAppError } from '../../types/errors'
import type { PrismaClient } from '../../types/prisma'
import {
  applyHttpInvokeGuards,
  isHttpChannelAllowed,
  redactHttpInvokeResult
} from '../../domain/httpChannelPolicy'
import {
  contentDispositionFilename,
  isStaticFileInside,
  safeUploadSubdir
} from '../../domain/pathJail'
import {
  authCookieHeader,
  clearAuthCookieHeader,
  corsHeadersForRequest,
  tokenFromAuthorization,
  tokenFromCookieHeader,
  tokensEqual
} from '../../domain/webAuth'

export interface WebServerStartOptions {
  dataDir: string
  port: number
  host?: string
  authToken?: string
  /** When true, skip auth (local tests / explicit escape hatch only). */
  authDisabled?: boolean
  staticDir?: string
  appVersion?: string
  isPackaged?: boolean
  /**
   * Desktop must pass the Electron PrismaClient so we do not open a second
   * SQLite handle (Windows CANTOPEN / SQLITE_BUSY / WAL lock).
   */
  getPrisma?: () => PrismaClient
  /** Override for tests; production stays at 512MB. */
  uploadMaxBytes?: number
}

export interface WebServerStatus {
  running: boolean
  port: number
  host: string
  url: string
  authToken: string
  authRequired: boolean
  authDisabled: boolean
  staticReady: boolean
  error: string | null
  channels: number
}

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
}

const INVOKE_MAX_BYTES = 4 * 1024 * 1024
const UPLOAD_MAX_BYTES = 512 * 1024 * 1024
const REQUEST_TIMEOUT_MS = 30 * 60 * 1000
const MAX_PARALLEL_GEN = 4

/** Stream limiter so large uploads are not buffered in memory. */
export function createUploadByteLimiter(maxBytes: number): Transform {
  let uploaded = 0
  return new Transform({
    transform(chunk, _enc, cb) {
      const buf = Buffer.from(chunk)
      uploaded += buf.length
      if (uploaded > maxBytes) {
        cb(new Error('Upload too large (max 512MB)'))
        return
      }
      cb(null, buf)
    }
  })
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  })
  res.end(JSON.stringify(body))
}

function readBody(req: IncomingMessage, maxBytes = INVOKE_MAX_BYTES): Promise<string> {
  return readBodyBuffer(req, maxBytes).then((b) => b.toString('utf8'))
}

/** Exported for unit tests (upload size limit). */
export function readBodyBuffer(
  req: IncomingMessage,
  maxBytes = UPLOAD_MAX_BYTES
): Promise<Buffer> {
  return new Promise((resolveBody, reject) => {
    const chunks: Buffer[] = []
    let total = 0
    req.on('data', (c) => {
      const buf = Buffer.from(c)
      total += buf.length
      if (total > maxBytes) {
        reject(
          new Error(
            maxBytes <= INVOKE_MAX_BYTES
              ? 'Request too large'
              : 'Upload too large (max 512MB)'
          )
        )
        req.destroy()
        return
      }
      chunks.push(buf)
    })
    req.on('end', () => resolveBody(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

export { generateWebServerToken } from '../../domain/webServerToken'


/** Exported for residual unit tests. */
export function isLoopbackRemote(ra: string | undefined): boolean {
  return (
    ra === '127.0.0.1' ||
    ra === '::1' ||
    ra === '::ffff:127.0.0.1'
  )
}

/**
 * Health and invoke must agree. Empty token is never anonymous — loopback
 * still requires a minted token (desktop UI uses IPC, not this HTTP path).
 */
export function requestRequiresAuth(opts: {
  authDisabled: boolean
  authToken: string
  remoteAddress?: string
}): boolean {
  if (opts.authDisabled) return false
  void opts.authToken
  void opts.remoteAddress
  return true
}


/** Bearer token from Authorization (query `token=` is ignored for auth). */
export function tokenFromRequestUrl(
  authorization: string | undefined,
  url: string | undefined,
  host: string | undefined
): string {
  const fromHeader = tokenFromAuthorization(authorization)
  if (fromHeader) return fromHeader
  // Residual tests still cover query parsing; auth no longer trusts it.
  try {
    const u = new URL(url || '/', `http://${host || 'localhost'}`)
    return (u.searchParams.get('token') || '').trim()
  } catch {
    return ''
  }
}

function requestToken(req: IncomingMessage): string {
  const fromHeader = tokenFromAuthorization(req.headers.authorization)
  if (fromHeader) return fromHeader
  return tokenFromCookieHeader(req.headers.cookie)
}

export class EmbeddedWebServer {
  private server: Server | null = null
  private runtime: AppRuntime | null = null
  private port = 8787
  private host = '127.0.0.1'
  private authToken = ''
  private authDisabled = false
  private staticDir = ''
  private appVersion = '1.0.0'
  private lastError: string | null = null
  private genInFlight = 0

  getStatus(): WebServerStatus {
    const running = Boolean(this.server?.listening)
    const displayHost =
      this.host === '0.0.0.0' || this.host === '::' ? '127.0.0.1' : this.host
    return {
      running,
      port: this.port,
      host: this.host,
      url: `http://${displayHost}:${this.port}/`,
      authToken: this.authToken,
      authRequired: !this.authDisabled,
      authDisabled: this.authDisabled,
      staticReady: this.staticDir ? existsSync(this.staticDir) : false,
      error: this.lastError,
      channels: this.runtime?.channels().length ?? 0
    }
  }

  async start(opts: WebServerStartOptions): Promise<WebServerStatus> {
    if (this.server?.listening) {
      await this.stop()
    }

    this.port = Math.max(1, Math.min(65535, Math.floor(opts.port) || 8787))
    this.host = (opts.host || '127.0.0.1').trim() || '127.0.0.1'
    this.authToken = (opts.authToken || '').trim()
    this.authDisabled = Boolean(opts.authDisabled)
    this.appVersion = opts.appVersion || '1.0.0'
    this.staticDir = resolve(
      opts.staticDir || join(process.cwd(), 'out', 'renderer')
    )
    this.lastError = null
    this.genInFlight = 0

    const dataDir = resolve(opts.dataDir)
    mkdirSync(dataDir, { recursive: true })

    try {
      // Prefer dataDir DB — do not inherit process.env.DATABASE_URL (e.g. ./prisma/dev.db)
      this.runtime = createRuntime({
        dataDir,
        databaseUrl: pathToFileUrl(join(dataDir, 'instant-drama.db')),
        appVersion: this.appVersion,
        isPackaged: opts.isPackaged,
        platform: process.platform,
        transport: 'http',
        hostOverrides: opts.getPrisma
          ? { getPrisma: opts.getPrisma }
          : undefined
      })
    } catch (e) {
      this.lastError = e instanceof Error ? e.message : String(e)
      throw e
    }

    const runtime = this.runtime
    const authDisabled = this.authDisabled
    const authToken = this.authToken
    const staticDir = this.staticDir
    const appVersion = this.appVersion
    const uploadMaxBytes = Math.max(
      1,
      Math.floor(opts.uploadMaxBytes ?? UPLOAD_MAX_BYTES)
    )

    const maybeSetAuthCookie = (req: IncomingMessage, res: ServerResponse): void => {
      if (authDisabled || !authToken) return
      const presented = requestToken(req)
      if (presented && tokensEqual(presented, authToken)) {
        res.setHeader('Set-Cookie', authCookieHeader(authToken))
      }
    }

    const checkAuth = (req: IncomingMessage): boolean => {
      if (
        !requestRequiresAuth({
          authDisabled,
          authToken,
          remoteAddress: req.socket.remoteAddress || ''
        })
      ) {
        return true
      }
      if (!authToken) return false
      const presented = requestToken(req)
      return Boolean(presented) && tokensEqual(presented, authToken)
    }

    const serveStatic = (req: IncomingMessage, res: ServerResponse): void => {
      if (!existsSync(staticDir)) {
        sendJson(res, 503, {
          message:
            'SPA not built. Run npm run build:web, or open via Electron UI only for API.'
        })
        return
      }
      const u = new URL(req.url || '/', `http://${req.headers.host}`)
      let rel = decodeURIComponent(u.pathname)
      if (rel === '/') rel = '/index.html'
      let filePath = join(staticDir, rel)
      if (
        !isStaticFileInside(staticDir, filePath) ||
        !existsSync(filePath) ||
        statSync(filePath).isDirectory()
      ) {
        filePath = join(staticDir, 'index.html')
      }
      if (!existsSync(filePath) || !isStaticFileInside(staticDir, filePath)) {
        res.writeHead(404)
        res.end('Not found')
        return
      }
      const ext = extname(filePath).toLowerCase()
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=3600'
      })
      createReadStream(filePath).pipe(res)
    }

    const mimeFor = (p: string): string =>
      MIME[extname(p).toLowerCase()] || 'application/octet-stream'

    this.server = createServer(async (req, res) => {
      const method = req.method || 'GET'
      const url = req.url || '/'
      req.setTimeout(REQUEST_TIMEOUT_MS)

      const cors = corsHeadersForRequest({
        origin: typeof req.headers.origin === 'string' ? req.headers.origin : '',
        host: typeof req.headers.host === 'string' ? req.headers.host : ''
      })
      for (const [k, v] of Object.entries(cors)) {
        res.setHeader(k, v)
      }
      if (method === 'OPTIONS') {
        res.writeHead(204)
        res.end()
        return
      }

      try {
        if (
          method === 'GET' &&
          (url === '/api/health' || url.startsWith('/api/health?'))
        ) {
          sendJson(res, 200, {
            ok: true,
            version: appVersion,
            runtime: 'web',
            channels: runtime.channels().length,
            authRequired: requestRequiresAuth({
              authDisabled,
              authToken,
              remoteAddress: req.socket.remoteAddress || ''
            }),
            authDisabled
          })
          return
        }

        if (method === 'POST' && url.startsWith('/api/logout')) {
          res.setHeader('Set-Cookie', clearAuthCookieHeader())
          sendJson(res, 200, { ok: true })
          return
        }

        if (method === 'GET' && url.startsWith('/api/channels')) {
          if (!checkAuth(req)) {
            sendJson(res, 401, { message: 'Unauthorized' })
            return
          }
          maybeSetAuthCookie(req, res)
          sendJson(res, 200, { channels: runtime.channels() })
          return
        }

        if (method === 'POST' && url.startsWith('/api/invoke')) {
          if (!checkAuth(req)) {
            sendJson(res, 401, {
              code: 'AI_UNAUTHORIZED',
              message:
                'Unauthorized — set Authorization: Bearer <token>'
            })
            return
          }
          maybeSetAuthCookie(req, res)
          const raw = await readBody(req, INVOKE_MAX_BYTES)
          let parsed: { channel?: string; args?: unknown[] }
          try {
            parsed = JSON.parse(raw || '{}') as {
              channel?: string
              args?: unknown[]
            }
          } catch {
            sendJson(res, 400, { message: 'Invalid JSON body' })
            return
          }
          const channel = String(parsed.channel || '')
          const args = Array.isArray(parsed.args) ? parsed.args : []
          if (!channel) {
            sendJson(res, 400, { message: 'channel is required' })
            return
          }
          if (!isHttpChannelAllowed(channel)) {
            sendJson(res, 403, {
              code: 'VALIDATION',
              message: 'errors.httpChannelDenied'
            })
            return
          }
          const heavy =
            channel === 'generation:run' || channel.endsWith(':aiFill')
          if (heavy) {
            if (this.genInFlight >= MAX_PARALLEL_GEN) {
              sendJson(res, 429, {
                code: 'RATE_LIMIT',
                message: 'errors.rateLimitHint'
              })
              return
            }
            this.genInFlight += 1
          }
          try {
            const guarded = applyHttpInvokeGuards(channel, args)
            const result = await runtime.invoke(channel, guarded)
            sendJson(res, 200, {
              ok: true,
              result: redactHttpInvokeResult(channel, result)
            })
          } catch (err) {
            const body = toAppError(err)
            const status =
              body.code === 'NOT_FOUND'
                ? 404
                : body.code === 'VALIDATION'
                  ? 400
                  : body.code === 'AI_UNAUTHORIZED'
                    ? 401
                    : 500
            sendJson(res, status, { ok: false, error: body })
          } finally {
            if (heavy) this.genInFlight = Math.max(0, this.genInFlight - 1)
          }
          return
        }

        if (method === 'GET' && url.startsWith('/api/media')) {
          if (!checkAuth(req)) {
            sendJson(res, 401, { message: 'Unauthorized' })
            return
          }
          maybeSetAuthCookie(req, res)
          const u = new URL(url, `http://${req.headers.host}`)
          const p = u.searchParams.get('p') || ''
          const abs = runtime.resolveMediaPath(p)
          if (!abs) {
            res.writeHead(404)
            res.end('Not found')
            return
          }
          const st = statSync(abs)
          const ext = extname(abs).toLowerCase()
          const headers: Record<string, string | number> = {
            'Content-Type': mimeFor(abs),
            'Content-Length': st.size,
            'Cache-Control': 'private, max-age=60',
            'X-Content-Type-Options': 'nosniff'
          }
          if (ext === '.svg') {
            headers['Content-Security-Policy'] = 'sandbox'
          }
          res.writeHead(200, headers)
          createReadStream(abs).pipe(res)
          return
        }

        // Attachment download (export / save-as)
        if (method === 'GET' && url.startsWith('/api/download')) {
          if (!checkAuth(req)) {
            sendJson(res, 401, { message: 'Unauthorized' })
            return
          }
          maybeSetAuthCookie(req, res)
          const u = new URL(url, `http://${req.headers.host}`)
          const p = u.searchParams.get('p') || ''
          const abs = runtime.resolveMediaPath(p)
          if (!abs) {
            res.writeHead(404)
            res.end('Not found')
            return
          }
          const st = statSync(abs)
          const name = contentDispositionFilename(basename(abs))
          res.writeHead(200, {
            'Content-Type': mimeFor(abs),
            'Content-Length': st.size,
            'Content-Disposition': `attachment; filename="${name}"`,
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff'
          })
          createReadStream(abs).pipe(res)
          return
        }

        // Raw body upload (zip / images) → media/uploads
        if (method === 'POST' && url.startsWith('/api/upload')) {
          if (!checkAuth(req)) {
            sendJson(res, 401, { message: 'Unauthorized' })
            return
          }
          maybeSetAuthCookie(req, res)
          try {
            const u = new URL(url, `http://${req.headers.host}`)
            const rawName = u.searchParams.get('name') || `upload-${Date.now()}`
            const safeName = basename(rawName).replace(
              /[^\w.\-()+\u4e00-\u9fff]/g,
              '_'
            )
            const destDir = safeUploadSubdir(
              runtime.mediaRoot,
              u.searchParams.get('subdir')
            )
            mkdirSync(destDir, { recursive: true })
            const dest = join(
              destDir,
              `${Date.now()}-${safeName || 'file'}`
            )
            const limiter = createUploadByteLimiter(uploadMaxBytes)
            try {
              await pipeline(req, limiter, createWriteStream(dest))
            } catch (err) {
              try {
                unlinkSync(dest)
              } catch {
                /* */
              }
              throw err
            }
            const st = statSync(dest)
            sendJson(res, 200, {
              ok: true,
              filePath: dest,
              fileName: basename(dest),
              bytes: st.size
            })
          } catch (err) {
            sendJson(res, 400, {
              message: err instanceof Error ? err.message : String(err)
            })
          }
          return
        }

        if (method === 'GET' && !url.startsWith('/api/')) {
          serveStatic(req, res)
          return
        }

        sendJson(res, 404, { message: 'Not found' })
      } catch (err) {
        sendJson(res, 500, {
          message: err instanceof Error ? err.message : String(err)
        })
      }
    })

    await new Promise<void>((resolveListen, reject) => {
      const onErr = (err: Error): void => {
        this.lastError = err.message
        this.server = null
        reject(err)
      }
      this.server!.once('error', onErr)
      this.server!.listen(this.port, this.host, () => {
        this.server!.off('error', onErr)
        this.lastError = null
        resolveListen()
      })
    })

    return this.getStatus()
  }

  async stop(): Promise<WebServerStatus> {
    const server = this.server
    this.server = null
    if (server) {
      await new Promise<void>((resolveClose) => {
        server.close(() => resolveClose())
        // Force-close if stuck
        setTimeout(() => resolveClose(), 2000)
      })
    }
    if (this.runtime) {
      try {
        await this.runtime.dispose()
      } catch {
        /* ignore */
      }
      this.runtime = null
    }
    this.lastError = null
    this.genInFlight = 0
    return this.getStatus()
  }
}

/** Process-wide singleton for Electron main. */
let shared: EmbeddedWebServer | null = null

export function getEmbeddedWebServer(): EmbeddedWebServer {
  if (!shared) shared = new EmbeddedWebServer()
  return shared
}
