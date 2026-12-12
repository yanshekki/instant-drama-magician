import { describe, expect, it } from 'vitest'
import {
  generateWebServerToken,
  resolveOrMintWebAuthToken
} from './webServerToken'

describe('webServerToken', () => {
  it('generates a 24-byte hex token', () => {
    const t = generateWebServerToken()
    expect(t).toMatch(/^[0-9a-f]{48}$/)
    expect(generateWebServerToken()).not.toBe(t)
  })

  it('keeps an existing env or stored token', () => {
    const saved: string[] = []
    expect(
      resolveOrMintWebAuthToken({
        envToken: ' from-env ',
        storedToken: 'stored',
        authDisabled: false,
        save: (t) => saved.push(t)
      })
    ).toEqual({ token: 'from-env', minted: false })
    expect(
      resolveOrMintWebAuthToken({
        envToken: '',
        storedToken: 'stored',
        authDisabled: false,
        save: (t) => saved.push(t)
      })
    ).toEqual({ token: 'stored', minted: false })
    expect(saved).toEqual([])
  })

  it('mints and persists when empty, but not when auth is disabled', () => {
    const saved: string[] = []
    const minted = resolveOrMintWebAuthToken({
      envToken: '',
      storedToken: '',
      authDisabled: false,
      save: (t) => saved.push(t)
    })
    expect(minted.minted).toBe(true)
    expect(minted.token).toMatch(/^[0-9a-f]{48}$/)
    expect(saved).toEqual([minted.token])

    expect(
      resolveOrMintWebAuthToken({
        envToken: '',
        storedToken: '',
        authDisabled: true,
        save: (t) => saved.push(t)
      })
    ).toEqual({ token: '', minted: false })
  })
})
