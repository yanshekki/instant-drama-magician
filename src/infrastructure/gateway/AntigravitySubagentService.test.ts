import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  ANTIGRAVITY_DOCS_URL,
  GOOGLE_AI_STUDIO_KEY_URL,
  GOOGLE_ULTRA_CREDITS_URL,
  detectAntigravityEnvironment,
  installAntigravityDirectorSkill,
  normalizeSkillForAntigravity,
  resolveAgyCliPath,
  runAntigravityDirectorTask
} from './AntigravitySubagentService'

describe('AntigravitySubagentService', () => {
  const dirs: string[] = []
  const makeTmp = (): string => {
    const d = mkdtempSync(join(tmpdir(), 'idm-agy-test-'))
    dirs.push(d)
    return d
  }

  afterEach(() => {
    for (const d of dirs.splice(0)) {
      rmSync(d, { recursive: true, force: true })
    }
  })

  it('exports official URLs and resolves agy CLI path across platforms', () => {
    expect(ANTIGRAVITY_DOCS_URL).toContain('antigravity.google')
    expect(GOOGLE_AI_STUDIO_KEY_URL).toContain('aistudio.google.com')
    expect(GOOGLE_ULTRA_CREDITS_URL).toContain('developers.google.com')

    expect(
      resolveAgyCliPath({
        which: () => '/custom/bin/agy',
        exists: () => false
      })
    ).toBe('/custom/bin/agy')

    expect(
      resolveAgyCliPath({
        which: () => null,
        homeDir: '/home/u',
        platform: 'win32',
        exists: (p) => p.endsWith('agy.exe')
      })
    ).toContain('agy.exe')

    expect(
      resolveAgyCliPath({
        which: () => null,
        homeDir: '/home/u',
        platform: 'darwin',
        exists: () => false
      })
    ).toBeNull()
  })

  it('detectAntigravityEnvironment checks CLI, desktop app, and installed skill', () => {
    const home = makeTmp()
    const env0 = detectAntigravityEnvironment({
      which: () => null,
      homeDir: home,
      platform: 'linux',
      exists: (p) => existsSync(p)
    })
    expect(env0.agyPath).toBeNull()
    expect(env0.agyAppInstalled).toBe(false)
    expect(env0.agySkillInstalled).toBe(false)

    // Install skill into home
    const proj = makeTmp()
    mkdirSync(join(proj, 'skills', 'idm'), { recursive: true })
    writeFileSync(
      join(proj, 'skills', 'idm', 'SKILL.md'),
      '---\nname: instant-drama\ndescription: test\n---\n# Skill\n'
    )
    writeFileSync(join(proj, 'skills', 'idm', 'SKILL-ZH.md'), '# 中文指南\n')

    const installed = installAntigravityDirectorSkill({
      projectRoot: proj,
      homeDir: home
    })
    expect(installed.ok).toBe(true)
    expect(installed.filesWritten.length).toBe(2)
    expect(readFileSync(installed.skillPath, 'utf8')).toContain('instant-drama')

    const env1 = detectAntigravityEnvironment({
      which: () => null,
      homeDir: home,
      platform: 'darwin',
      exists: (p) => p === '/Applications/Antigravity.app' || existsSync(p)
    })
    expect(env1.agyAppInstalled).toBe(true)
    expect(env1.agySkillInstalled).toBe(true)
  })

  it('installAntigravityDirectorSkill falls back to built-in skill markdown when files absent or missing frontmatter', () => {
    expect(normalizeSkillForAntigravity('plain without frontmatter')).toContain(
      'name: instant-drama'
    )

    const home = makeTmp()
    const emptyProj = makeTmp()
    const installed = installAntigravityDirectorSkill({
      projectRoot: emptyProj,
      resourcesPath: emptyProj,
      homeDir: home
    })
    expect(existsSync(installed.skillPath)).toBe(true)
    expect(readFileSync(installed.skillPath, 'utf8')).toContain('instant-drama')
  })

  it('runAntigravityDirectorTask executes unmodified agy -p and handles missing/error/empty cases', async () => {
    await expect(
      runAntigravityDirectorTask({
        prompt: 'Break down script',
        agyPath: null,
        which: () => null
      })
    ).rejects.toMatchObject({ message: 'errors.antigravityCliMissing' })

    // Force resolveAgyCliPath to miss too by passing explicit empty detection via custom exec test
    const out = await runAntigravityDirectorTask({
      prompt: 'Break down episode',
      agyPath: '/usr/local/bin/agy',
      execFileImpl: async (bin, args) => {
        expect(bin).toBe('/usr/local/bin/agy')
        expect(args).toEqual(['-p', 'Break down episode'])
        return { stdout: '{"title":"Neon Rain"}\n', stderr: '', exitCode: 0 }
      }
    })
    expect(out).toBe('{"title":"Neon Rain"}')

    await expect(
      runAntigravityDirectorTask({
        prompt: 'Fail task',
        agyPath: '/usr/local/bin/agy',
        execFileImpl: async () => ({
          stdout: '',
          stderr: 'Not signed in',
          exitCode: 1
        })
      })
    ).rejects.toMatchObject({ message: 'errors.antigravityTaskFailed' })

    await expect(
      runAntigravityDirectorTask({
        prompt: 'Empty task',
        agyPath: '/usr/local/bin/agy',
        execFileImpl: async () => ({
          stdout: '   ',
          stderr: '',
          exitCode: 0
        })
      })
    ).rejects.toMatchObject({ message: 'errors.antigravityTaskFailed' })
  })
})
