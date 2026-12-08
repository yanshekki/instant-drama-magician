/**
 * Google Antigravity (`agy`) Safe-Harbor Integration Service.
 *
 * Strictly complies with Google Antigravity Additional Terms of Service
 * (December 1, 2026 revision, Section 6 Safe Harbor):
 * 1. Installs the official `instant-drama` workspace/global skill into
 *    `~/.gemini/config/skills/instant-drama/SKILL.md` so Antigravity IDE / `agy`
 *    can orchestrate all 195 InstantDrama CLI channels using the user's own
 *    Google AI Ultra subscription.
 * 2. Invokes ONLY the unmodified `agy` CLI binary in headless mode (`agy -p`)
 *    as an autonomous task subagent for `⌘J` AI Director Copilot tasks
 *    (script breakdown & batch shot revision).
 * 3. NEVER extracts or stores Google OAuth tokens, and NEVER exposes `agy`
 *    as a generic `/v1/chat/completions` raw model proxy.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import { AppError } from '../../types/errors'
import {
  defaultExecFile,
  sanitizedGrokEnv,
  type ExecFileFn
} from './GrokBuildRunner'

export const ANTIGRAVITY_DOCS_URL = 'https://antigravity.google/docs/cli/reference'
export const GOOGLE_AI_STUDIO_KEY_URL = 'https://aistudio.google.com/apikey'
export const GOOGLE_ULTRA_CREDITS_URL = 'https://developers.google.com/program'

const FALLBACK_ANTIGRAVITY_SKILL_MD = `---
name: instant-drama
description: >-
  Use this skill when the user wants to create, break down, edit, or export AI short dramas,
  characters, costumes, scenes, props, storyboards, comics, key art, or timelines in
  InstantDrama Magician via the instant-drama CLI (195 shared channels).
---

# InstantDrama Magician Director Skill (\`instant-drama\`)

Control **InstantDrama Magician** through the \`instant-drama\` CLI.

## Discovery & Health
1. Check health and available channels:
   \`instant-drama doctor --json\`
   \`instant-drama channels list --json\`
2. Inspect any channel contract before invoking:
   \`instant-drama channels describe stories:directorCopilot --json\`

## Core Director Workflows
- List or create stories:
  \`instant-drama stories list --json\`
  \`instant-drama stories create --title "Drama Title" --json\`
- Run AI Director breakdown or batch shot revision:
  \`instant-drama stories director-copilot --args '[{"mode":"breakdown","scriptText":"...","locale":"zh-HK"}]' --json\`
- Manage characters, scenes, props, timeline beats, and final Cinema LUT exports:
  \`instant-drama characters list --json\`
  \`instant-drama timeline list --args '["STORY_ID"]' --json\`
  \`instant-drama media export-final --args '["STORY_ID",{"subtitleStyle":"viral-9-16"}]' --json\`
`

export function resolveAgyCliPath(
  opts: {
    which?: (cmd: string) => string | null
    exists?: (p: string) => boolean
    homeDir?: string
    platform?: string
  } = {}
): string | null {
  const exists = opts.exists ?? ((p: string) => existsSync(p))
  if (opts.which) {
    const hit = opts.which('agy')
    if (hit) return hit
  }
  const home = opts.homeDir ?? homedir()
  const isWin = (opts.platform ?? process.platform) === 'win32'
  const binName = isWin ? 'agy.exe' : 'agy'
  const candidates = [
    join(home, '.local', 'bin', binName),
    join(home, '.gemini', 'bin', binName),
    join(home, '.gemini', 'antigravity', 'bin', binName),
    '/opt/homebrew/bin/agy',
    '/usr/local/bin/agy',
    '/usr/bin/agy'
  ]
  for (const c of candidates) {
    if (exists(c)) return c
  }
  return null
}

export function detectAntigravityEnvironment(
  opts: {
    which?: (cmd: string) => string | null
    exists?: (p: string) => boolean
    homeDir?: string
    platform?: string
  } = {}
): {
  agyPath: string | null
  agyAppInstalled: boolean
  agySkillInstalled: boolean
  agySkillPath: string
} {
  const exists = opts.exists ?? ((p: string) => existsSync(p))
  const home = opts.homeDir ?? homedir()
  const platform = opts.platform ?? process.platform
  const agyPath = resolveAgyCliPath({ ...opts, exists, homeDir: home, platform })
  const agySkillPath = join(
    home,
    '.gemini',
    'config',
    'skills',
    'instant-drama',
    'SKILL.md'
  )
  const agySkillInstalled = exists(agySkillPath)
  const agyAppInstalled =
    Boolean(agyPath) ||
    (platform === 'darwin' && exists('/Applications/Antigravity.app')) ||
    exists(join(home, '.gemini', 'antigravity')) ||
    exists(join(home, '.gemini', 'config'))

  return {
    agyPath,
    agyAppInstalled,
    agySkillInstalled,
    agySkillPath
  }
}

export function normalizeSkillForAntigravity(rawMarkdown: string): string {
  // Ensure clean YAML frontmatter (name + description) per Antigravity skill spec
  if (!rawMarkdown.trim().startsWith('---')) {
    return FALLBACK_ANTIGRAVITY_SKILL_MD
  }
  return rawMarkdown
}

export function installAntigravityDirectorSkill(
  opts: {
    projectRoot?: string
    resourcesPath?: string
    homeDir?: string
    exists?: (p: string) => boolean
    readFile?: (p: string) => string
    mkdir?: (p: string) => void
    writeFile?: (p: string, content: string) => void
  } = {}
): {
  ok: true
  skillDir: string
  skillPath: string
  filesWritten: string[]
} {
  const root = opts.projectRoot ?? process.cwd()
  const resRoot = opts.resourcesPath ?? process.resourcesPath ?? ''
  const home = opts.homeDir ?? homedir()
  const exists = opts.exists ?? ((p: string) => existsSync(p))
  const read = opts.readFile ?? ((p: string) => readFileSync(p, 'utf8'))
  const mkdir =
    opts.mkdir ?? ((p: string) => mkdirSync(p, { recursive: true }))
  const write =
    opts.writeFile ??
    ((p: string, content: string) => writeFileSync(p, content, 'utf8'))

  const skillDir = join(home, '.gemini', 'config', 'skills', 'instant-drama')
  mkdir(skillDir)

  const enCandidates = [
    join(root, 'skills', 'idm', 'SKILL.md'),
    resRoot ? join(resRoot, 'skills', 'idm', 'SKILL.md') : ''
  ].filter(Boolean)

  let enContent = FALLBACK_ANTIGRAVITY_SKILL_MD
  for (const c of enCandidates) {
    if (exists(c)) {
      enContent = normalizeSkillForAntigravity(read(c))
      break
    }
  }

  const skillPath = join(skillDir, 'SKILL.md')
  write(skillPath, enContent)
  const filesWritten = [skillPath]

  const zhCandidates = [
    join(root, 'skills', 'idm', 'SKILL-ZH.md'),
    resRoot ? join(resRoot, 'skills', 'idm', 'SKILL-ZH.md') : ''
  ].filter(Boolean)
  for (const c of zhCandidates) {
    if (exists(c)) {
      const zhDest = join(skillDir, ' references-zh.md'.trim())
      write(zhDest, read(c))
      filesWritten.push(zhDest)
      break
    }
  }

  return {
    ok: true,
    skillDir,
    skillPath,
    filesWritten
  }
}

export async function runAntigravityDirectorTask(opts: {
  prompt: string
  agyPath?: string | null
  which?: (cmd: string) => string | null
  cwd?: string
  timeoutMs?: number
  execFileImpl?: ExecFileFn
  env?: NodeJS.ProcessEnv
}): Promise<string> {
  const agyBin =
    opts.agyPath ??
    resolveAgyCliPath({
      which: opts.which
    })
  if (!agyBin) {
    throw new AppError(
      'AI_UNAVAILABLE',
      'errors.antigravityCliMissing',
      'Install and sign in to Google Antigravity CLI (`agy`) first.'
    )
  }

  const exec = opts.execFileImpl ?? defaultExecFile
  const res = await exec(agyBin, ['-p', opts.prompt], {
    timeout: opts.timeoutMs ?? 180_000,
    cwd: opts.cwd ?? process.cwd(),
    env: sanitizedGrokEnv(opts.env),
    maxBuffer: 8 * 1024 * 1024
  })

  if (res.exitCode !== 0) {
    const detail = (res.stderr || res.stdout).trim().slice(0, 500)
    throw new AppError(
      'AI_FAILED',
      'errors.antigravityTaskFailed',
      detail || `agy exited with code ${res.exitCode}`
    )
  }

  const out = res.stdout.trim()
  if (!out) {
    throw new AppError(
      'AI_FAILED',
      'errors.antigravityTaskFailed',
      'Antigravity subagent returned empty output'
    )
  }
  return out
}
