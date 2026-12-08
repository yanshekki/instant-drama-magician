/**
 * Direct in-process runner for the unmodified official xAI Grok Build CLI (`grok`).
 *
 * Replaces the deprecated external `grok-cli-to-openai-compatible` (`gctoac`) daemon:
 * - Zero external Express / Prisma / PM2 dependency
 * - Never reads, parses, or exfiltrates `~/.grok/auth.json` credentials
 * - Never embeds or borrows third-party OAuth client IDs (uses official `grok login`)
 * - Supports `--oauth` (browser loopback), `--device-auth` (headless code), `logout`,
 *   chat/vision completions, `image_gen`, `image_edit`, `image_to_video`, and `reference_to_video`.
 */
import {
  execFile,
  spawn,
  type ChildProcess,
  type ExecFileOptions
} from 'child_process'
import { randomUUID } from 'crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync
} from 'fs'
import { homedir, tmpdir } from 'os'
import { extname, join, resolve } from 'path'

export type ExecFileFn = (
  file: string,
  args: readonly string[],
  options: ExecFileOptions
) => Promise<{ stdout: string; stderr: string; exitCode: number }>

export type SpawnFn = typeof spawn

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif'])
const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov'])
const IGNORED_SANDBOX_FILES = new Set([
  'input.png',
  'input.jpg',
  'input.webp',
  'frame.png',
  'ref-0.png',
  'prompt.txt'
])

export function defaultExecFile(
  file: string,
  args: readonly string[],
  options: ExecFileOptions
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  return new Promise((resolvePromise) => {
    execFile(file, [...args], options, (err, stdout, stderr) => {
      const code =
        err && typeof (err as { code?: unknown }).code === 'number'
          ? ((err as { code: number }).code ?? 1)
          : err
            ? 1
            : 0
      resolvePromise({
        stdout: String(stdout ?? ''),
        stderr: String(stderr ?? (err ? err.message : '')),
        exitCode: code
      })
    })
  })
}

/** Pass only standard OS + Grok CLI variables; strip app tokens and DB URLs. */
export function sanitizedGrokEnv(
  envIn: NodeJS.ProcessEnv = process.env
): NodeJS.ProcessEnv {
  const allow = new Set([
    'PATH',
    'HOME',
    'USERPROFILE',
    'USER',
    'LOGNAME',
    'SHELL',
    'LANG',
    'LC_ALL',
    'LC_CTYPE',
    'TERM',
    'TMPDIR',
    'TMP',
    'TEMP',
    'TZ',
    'XDG_CONFIG_HOME',
    'XDG_CACHE_HOME',
    'XDG_DATA_HOME',
    'APPDATA',
    'LOCALAPPDATA',
    'SYSTEMROOT'
  ])
  const out: NodeJS.ProcessEnv = {}
  for (const [k, v] of Object.entries(envIn)) {
    if (v == null) continue
    if (k === 'DATABASE_URL' || k === 'IDM_AUTH_TOKEN' || k === 'IDM_TOKEN') {
      continue
    }
    if (allow.has(k) || k.startsWith('GROK_') || k.startsWith('XAI_')) {
      out[k] = v
    }
  }
  return out
}

export function parseGrokModelsOutput(stdout: string): string[] {
  const models: string[] = []
  for (const raw of stdout.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const bullet = line.match(/^[*+-]\s+([a-zA-Z0-9._-]+)/)
    if (bullet?.[1]) {
      models.push(bullet[1])
      continue
    }
    const bare = line.match(/^(grok-[a-zA-Z0-9._-]+)\b/i)
    if (bare?.[1]) {
      models.push(bare[1])
    }
  }
  return [...new Set(models)]
}

export function parseDeviceAuthOutput(text: string): {
  verificationUrl: string | null
  userCode: string | null
} {
  const urlMatch = text.match(
    /https:\/\/(?:accounts\.x\.ai|auth\.x\.ai|x\.ai|grok\.com)[^\s"'<>)]*/i
  )
  const anyUrl = urlMatch?.[0] ?? text.match(/https:\/\/[^\s"'<>)]+/i)?.[0] ?? null
  const labeledCode = text.match(
    /(?:code|碼|码)\s*[:：]\s*([A-Z0-9]{3,6}-[A-Z0-9]{3,6}|[A-Z0-9]{6,10})/i
  )
  const hyphenCode =
    labeledCode?.[1] ??
    text.match(/\b([A-Z0-9]{4}-[A-Z0-9]{4})\b/)?.[1] ??
    null
  return {
    verificationUrl: anyUrl,
    userCode: hyphenCode ? hyphenCode.toUpperCase() : null
  }
}

export function parseGrokJsonResponse(stdout: string): string {
  const trimmed = stdout.trim()
  if (!trimmed) return ''

  const extractObjText = (obj: unknown): string | null => {
    if (!obj || typeof obj !== 'object') return null
    const rec = obj as Record<string, unknown>
    for (const key of ['text', 'response', 'result', 'output', 'content']) {
      if (typeof rec[key] === 'string') return rec[key] as string
    }
    if (rec.message && typeof rec.message === 'object') {
      const msg = rec.message as Record<string, unknown>
      if (typeof msg.content === 'string') return msg.content
    }
    return null
  }

  const lines = trimmed.split(/\r?\n/).filter(Boolean)
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    try {
      const parsed = JSON.parse(lines[i]!) as unknown
      const hit = extractObjText(parsed)
      if (hit !== null) return hit
    } catch {
      /* continue */
    }
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown
    const hit = extractObjText(parsed)
    if (hit !== null) return hit
  } catch {
    /* fallback to plain stdout */
  }
  return trimmed
}

export async function checkGrokCliAuth(
  grokPath: string,
  opts: {
    execFileImpl?: ExecFileFn
    timeoutMs?: number
    env?: NodeJS.ProcessEnv
  } = {}
): Promise<{
  authenticated: boolean
  models: string[]
  message: string
}> {
  const exec = opts.execFileImpl ?? defaultExecFile
  const res = await exec(grokPath, ['models'], {
    timeout: opts.timeoutMs ?? 8_000,
    env: sanitizedGrokEnv(opts.env),
    maxBuffer: 1024 * 1024
  })
  const combined = `${res.stdout}\n${res.stderr}`.trim()
  const unauthRe =
    /not logged in|sign in|login required|unauthorized|authentication required|grok login/i
  if (res.exitCode !== 0 || unauthRe.test(combined)) {
    return {
      authenticated: false,
      models: [],
      message: combined || 'Grok CLI is not signed in. Run grok login.'
    }
  }
  const models = parseGrokModelsOutput(res.stdout)
  return {
    authenticated: true,
    models: models.length > 0 ? models : ['grok-4.7', 'grok-4.5', 'grok-4'],
    message: 'Grok subscription authenticated'
  }
}

export async function runGrokOauthLogin(
  grokPath: string,
  opts: {
    execFileImpl?: ExecFileFn
    timeoutMs?: number
    env?: NodeJS.ProcessEnv
  } = {}
): Promise<{ ok: boolean; message: string }> {
  const exec = opts.execFileImpl ?? defaultExecFile
  const res = await exec(grokPath, ['login', '--oauth'], {
    timeout: opts.timeoutMs ?? 180_000,
    env: sanitizedGrokEnv(opts.env),
    maxBuffer: 1024 * 1024
  })
  const msg = `${res.stdout}\n${res.stderr}`.trim()
  return {
    ok: res.exitCode === 0,
    message: msg || (res.exitCode === 0 ? 'Grok OAuth login succeeded' : 'Grok OAuth login failed')
  }
}

export async function runGrokLogout(
  grokPath: string,
  opts: {
    execFileImpl?: ExecFileFn
    timeoutMs?: number
    env?: NodeJS.ProcessEnv
  } = {}
): Promise<{ ok: boolean; message: string }> {
  const exec = opts.execFileImpl ?? defaultExecFile
  const res = await exec(grokPath, ['logout'], {
    timeout: opts.timeoutMs ?? 15_000,
    env: sanitizedGrokEnv(opts.env),
    maxBuffer: 512 * 1024
  })
  const msg = `${res.stdout}\n${res.stderr}`.trim()
  return {
    ok: res.exitCode === 0,
    message: msg || (res.exitCode === 0 ? 'Signed out of Grok CLI' : 'Grok logout failed')
  }
}

export interface DeviceAuthState {
  status: 'pending' | 'authenticated' | 'failed'
  verificationUrl: string | null
  userCode: string | null
  message: string
}

export class GrokDeviceAuthController {
  private child: ChildProcess | null = null
  private buffer = ''
  private status: DeviceAuthState['status'] = 'pending'
  private exitMessage = ''

  startOrPoll(
    grokPath: string,
    opts: {
      spawnImpl?: SpawnFn
      env?: NodeJS.ProcessEnv
      initialWaitMs?: number
      restart?: boolean
    } = {}
  ): Promise<DeviceAuthState> {
    if (opts.restart) {
      this.cancel()
    }
    if (!this.child && (this.status !== 'authenticated' || opts.restart)) {
      const spawnFn = opts.spawnImpl ?? spawn
      this.buffer = ''
      this.status = 'pending'
      this.exitMessage = ''
      const proc = spawnFn(grokPath, ['login', '--device-auth'], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: sanitizedGrokEnv(opts.env)
      })
      this.child = proc
      const onChunk = (chunk: Buffer | string): void => {
        this.buffer += String(chunk)
      }
      proc.stdout?.on('data', onChunk)
      proc.stderr?.on('data', onChunk)
      proc.on('error', (err) => {
        this.status = 'failed'
        this.exitMessage = err.message
        this.child = null
      })
      proc.on('close', (code) => {
        this.status = code === 0 ? 'authenticated' : 'failed'
        this.exitMessage =
          code === 0 ? 'Authenticated via device code' : `Exited (${code ?? 1})`
        this.child = null
      })
    }

    const waitMs = opts.initialWaitMs ?? 1_200
    return new Promise((resolveState) => {
      const started = Date.now()
      const tick = (): void => {
        const parsed = parseDeviceAuthOutput(this.buffer)
        const done = this.status !== 'pending'
        const hasCode = Boolean(parsed.verificationUrl && parsed.userCode)
        if (done || hasCode || Date.now() - started >= waitMs) {
          resolveState({
            status: this.status,
            verificationUrl: parsed.verificationUrl,
            userCode: parsed.userCode,
            message:
              this.exitMessage ||
              (hasCode
                ? 'Open verification URL and enter the code'
                : this.buffer.trim() || 'Waiting for Grok device code…')
          })
          return
        }
        setTimeout(tick, 60)
      }
      tick()
    })
  }

  cancel(): void {
    if (this.child) {
      try {
        this.child.kill('SIGTERM')
      } catch {
        /* ignore */
      }
      this.child = null
    }
    this.status = 'pending'
    this.buffer = ''
    this.exitMessage = ''
  }
}

function parseInlineImagePart(part: Record<string, unknown>): {
  mimeType: string
  base64: string
} | null {
  if (part.type === 'image' && typeof part.data === 'string') {
    return {
      mimeType: typeof part.mimeType === 'string' ? part.mimeType : 'image/png',
      base64: part.data
    }
  }
  if (part.type === 'image_url' && part.image_url && typeof part.image_url === 'object') {
    const url = String((part.image_url as { url?: unknown }).url ?? '')
    const m = /^data:([^;,]+)?(?:;[^,]*)?;base64,(.+)$/s.exec(url)
    if (m?.[2]) {
      return {
        mimeType: (m[1] || 'image/png').trim(),
        base64: m[2]
      }
    }
  }
  return null
}

function extFromMime(mime: string): string {
  const m = mime.toLowerCase()
  if (m.includes('jpeg') || m.includes('jpg')) return '.jpg'
  if (m.includes('webp')) return '.webp'
  if (m.includes('gif')) return '.gif'
  return '.png'
}

export function mimeFromExt(ext: string): string {
  switch (ext.toLowerCase()) {
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg'
    case '.webp':
      return 'image/webp'
    case '.gif':
      return 'image/gif'
    case '.mp4':
      return 'video/mp4'
    case '.webm':
      return 'video/webm'
    case '.mov':
      return 'video/quicktime'
    default:
      return 'image/png'
  }
}

function normalizeGrokModel(raw?: string): string {
  const m = raw?.trim() || ''
  if (!m || m === 'local-model') return 'grok-4.7'
  return m
}

export async function runGrokChatCompletion(
  grokPath: string,
  body: {
    model?: string
    messages?: Array<{ role?: string; content?: unknown }>
  },
  opts: {
    execFileImpl?: ExecFileFn
    timeoutMs?: number
    env?: NodeJS.ProcessEnv
    tmpRoot?: string
  } = {}
): Promise<{
  id: string
  object: 'chat.completion'
  created: number
  model: string
  choices: Array<{
    index: number
    message: { role: 'assistant'; content: string }
    finish_reason: 'stop'
  }>
}> {
  const exec = opts.execFileImpl ?? defaultExecFile
  const model = normalizeGrokModel(body.model)
  const sandbox = mkdtempSync(join(opts.tmpRoot ?? tmpdir(), 'idm-grok-chat-'))

  try {
    const blocks: Array<Record<string, unknown>> = []
    const textLines: string[] = []
    let hasVision = false
    let imgIdx = 0

    for (const msg of body.messages ?? []) {
      const role = msg.role || 'user'
      if (typeof msg.content === 'string') {
        blocks.push({ type: 'text', text: `${role}: ${msg.content}` })
        textLines.push(`${role}: ${msg.content}`)
      } else if (Array.isArray(msg.content)) {
        blocks.push({ type: 'text', text: `${role}:` })
        const partsText: string[] = []
        for (const rawPart of msg.content) {
          if (!rawPart || typeof rawPart !== 'object') continue
          const part = rawPart as Record<string, unknown>
          if (part.type === 'text' && typeof part.text === 'string') {
            blocks.push({ type: 'text', text: part.text })
            partsText.push(part.text)
            continue
          }
          const img = parseInlineImagePart(part)
          if (img) {
            hasVision = true
            blocks.push({
              type: 'image',
              mimeType: img.mimeType,
              data: img.base64
            })
            const fname = `vision-${imgIdx}${extFromMime(img.mimeType)}`
            imgIdx += 1
            writeFileSync(
              join(sandbox, fname),
              Buffer.from(img.base64, 'base64'),
              { mode: 0o600 }
            )
            partsText.push(`[Attached image: ./${fname}]`)
          }
        }
        textLines.push(`${role}: ${partsText.join('\n')}`)
      }
    }

    const promptJson = JSON.stringify(blocks)
    const args: string[] = []
    if (hasVision && promptJson.length <= 28_000) {
      args.push('--prompt-json', promptJson)
    } else {
      const promptPath = join(sandbox, 'prompt.txt')
      writeFileSync(promptPath, textLines.join('\n\n'), {
        encoding: 'utf8',
        mode: 0o600
      })
      args.push('--prompt-file', promptPath)
    }

    args.push(
      '-m',
      model,
      '--cwd',
      sandbox,
      '--output-format',
      'json',
      '--always-approve',
      '--disable-web-search',
      '--no-subagents',
      '--no-plan'
    )

    const res = await exec(grokPath, args, {
      timeout: opts.timeoutMs ?? 240_000,
      cwd: sandbox,
      env: sanitizedGrokEnv(opts.env),
      maxBuffer: 16 * 1024 * 1024
    })

    if (res.exitCode !== 0) {
      throw new Error(
        `Grok CLI exited (${res.exitCode}): ${(res.stderr || res.stdout).slice(0, 600)}`
      )
    }

    const reply = parseGrokJsonResponse(res.stdout)
    return {
      id: `chatcmpl-${randomUUID()}`,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [
        {
          index: 0,
          message: { role: 'assistant', content: reply },
          finish_reason: 'stop'
        }
      ]
    }
  } finally {
    rmSync(sandbox, { recursive: true, force: true })
  }
}

export function findGeneratedMediaFile(
  sandbox: string,
  collect: 'image' | 'video',
  grokHome: string = process.env.GROK_HOME || join(homedir(), '.grok')
): string | null {
  const exts = collect === 'video' ? VIDEO_EXTS : IMAGE_EXTS
  const candidates: string[] = []

  const scanDir = (dir: string): void => {
    if (!existsSync(dir)) return
    for (const entry of readdirSync(dir)) {
      if (IGNORED_SANDBOX_FILES.has(entry.toLowerCase())) continue
      const full = join(dir, entry)
      let st
      try {
        st = statSync(full)
      } catch {
        continue
      }
      if (st.isDirectory()) {
        scanDir(full)
      } else if (exts.has(extname(entry).toLowerCase()) && st.size > 0) {
        candidates.push(full)
      }
    }
  }

  scanDir(sandbox)

  // Also check ~/.grok/sessions/<encodeURIComponent(realpath(sandbox))>/<uuid>/{images,videos}
  if (candidates.length === 0) {
    let realSandbox = resolve(sandbox)
    try {
      realSandbox = realpathSync(sandbox)
    } catch {
      /* keep resolved */
    }
    const groupDir = join(
      grokHome,
      'sessions',
      encodeURIComponent(realSandbox)
    )
    if (existsSync(groupDir)) {
      const subdirs = collect === 'video' ? ['videos', 'images'] : ['images']
      for (const sessionUuid of readdirSync(groupDir)) {
        for (const sub of subdirs) {
          scanDir(join(groupDir, sessionUuid, sub))
        }
      }
    }
  }

  if (candidates.length === 0) return null
  candidates.sort((a, b) => {
    try {
      return statSync(b).mtimeMs - statSync(a).mtimeMs
    } catch {
      return 0
    }
  })
  const picked = candidates[0]!
  const destName =
    collect === 'video' ? 'output.mp4' : `output${extname(picked).toLowerCase() || '.png'}`
  const dest = join(sandbox, destName)
  if (resolve(picked) !== resolve(dest)) {
    try {
      copyFileSync(picked, dest)
      return dest
    } catch {
      return picked
    }
  }
  return picked
}

export async function runGrokMediaTool(
  grokPath: string,
  req: {
    kind: 'image-gen' | 'image-edit' | 'video'
    prompt: string
    model?: string
    aspectRatio?: string
    imageBytes?: Buffer
    seconds?: number
    voices?: string[]
  },
  opts: {
    execFileImpl?: ExecFileFn
    timeoutMs?: number
    env?: NodeJS.ProcessEnv
    tmpRoot?: string
    grokHome?: string
  } = {}
): Promise<{ bytes: Buffer; mime: string }> {
  const exec = opts.execFileImpl ?? defaultExecFile
  const model = normalizeGrokModel(req.model)
  const sandbox = mkdtempSync(join(opts.tmpRoot ?? tmpdir(), 'idm-grok-media-'))

  try {
    let instruction = ''
    let toolsAllow = ''

    if (req.kind === 'image-gen') {
      toolsAllow = 'image_gen'
      const aspectHint = req.aspectRatio ? ` with aspect_ratio="${req.aspectRatio}"` : ''
      instruction = [
        'Do not use web_search, web_fetch, curl, or wget.',
        `Call image_gen${aspectHint} and save the generated image as ./output.png in the current working directory.`,
        `Prompt: ${req.prompt}`
      ].join('\n')
    } else if (req.kind === 'image-edit') {
      toolsAllow = 'image_edit'
      if (req.imageBytes) {
        writeFileSync(join(sandbox, 'input.png'), req.imageBytes, { mode: 0o600 })
      }
      const aspectHint = req.aspectRatio ? ` Use aspect_ratio="${req.aspectRatio}".` : ''
      instruction = [
        'Do not use web_search, web_fetch, curl, or wget.',
        `Edit ./input.png using image_edit and save the result as ./output.png in the current working directory.${aspectHint}`,
        `Instruction: ${req.prompt}`
      ].join('\n')
    } else {
      const secs =
        req.seconds && req.seconds >= 1 && req.seconds <= 15
          ? Math.round(req.seconds)
          : 6
      const aspect = req.aspectRatio ? ` aspect_ratio="${req.aspectRatio}"` : ''
      if (req.voices && req.voices.length > 0 && req.imageBytes) {
        toolsAllow = 'reference_to_video'
        writeFileSync(join(sandbox, 'ref-0.png'), req.imageBytes, { mode: 0o600 })
        instruction = [
          'Do not use web_search, web_fetch, curl, or wget.',
          `Create a short video and save it as ./output.mp4 using reference_to_video with duration=${secs}${aspect}.`,
          'Reference images: <IMAGE_0>=./ref-0.png.',
          `Speak with preset voices in order: ${req.voices.join(', ')} (reference as AUDIO_0…).`,
          `Direction: ${req.prompt}`
        ].join('\n')
      } else if (req.imageBytes) {
        toolsAllow = 'image_to_video'
        writeFileSync(join(sandbox, 'frame.png'), req.imageBytes, { mode: 0o600 })
        instruction = [
          'Do not use web_search, web_fetch, curl, or wget.',
          `Animate ./frame.png into ./output.mp4 using image_to_video with duration=${secs}.`,
          `Motion / camera instruction: ${req.prompt}`
        ].join('\n')
      } else {
        toolsAllow = 'reference_to_video,image_to_video'
        instruction = [
          'Do not use web_search, web_fetch, curl, or wget.',
          `Generate a ${secs}s short video and save it as ./output.mp4 in the current working directory.${aspect}`,
          `Direction: ${req.prompt}`
        ].join('\n')
      }
    }

    const promptFile = join(sandbox, 'prompt.txt')
    writeFileSync(promptFile, instruction, { encoding: 'utf8', mode: 0o600 })

    const args = [
      '--prompt-file',
      promptFile,
      '-m',
      model,
      '--cwd',
      sandbox,
      '--output-format',
      'json',
      '--always-approve',
      '--permission-mode',
      'bypassPermissions',
      '--tools',
      toolsAllow,
      '--disable-web-search',
      '--no-subagents',
      '--no-plan'
    ]

    const res = await exec(grokPath, args, {
      timeout: opts.timeoutMs ?? 600_000,
      cwd: sandbox,
      env: sanitizedGrokEnv(opts.env),
      maxBuffer: 16 * 1024 * 1024
    })

    const collect = req.kind === 'video' ? 'video' : 'image'
    const found = findGeneratedMediaFile(sandbox, collect, opts.grokHome)
    if (!found) {
      throw new Error(
        res.exitCode !== 0
          ? `Grok media CLI exited (${res.exitCode}): ${(res.stderr || res.stdout).slice(0, 500)}`
          : `Grok completed without producing a ${collect} file`
      )
    }
    const bytes = readFileSync(found)
    return {
      bytes,
      mime: mimeFromExt(extname(found))
    }
  } finally {
    mkdirSync(sandbox, { recursive: true })
    rmSync(sandbox, { recursive: true, force: true })
  }
}
