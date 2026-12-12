import { describe, expect, it } from 'vitest'
import {
  isEphemeralGatewayKey,
  redactSensitiveRecord,
  stripEphemeralGatewayKeys,
  summarizeIpcArgs
} from './settingsSecrets'

describe('settingsSecrets', () => {
  it('strips gk_live keys', () => {
    expect(isEphemeralGatewayKey('gk_live_abc')).toBe(true)
    expect(
      stripEphemeralGatewayKeys({
        apiKey: 'gk_live_abc',
        imageApiKey: 'keep',
        videoApiKey: 'gk_live_x'
      })
    ).toEqual({ apiKey: '', imageApiKey: 'keep', videoApiKey: '' })
  })

  it('redacts all key/token fields in IPC args', () => {
    const out = summarizeIpcArgs([
      {
        apiKey: 'sk',
        imageApiKey: 'ik',
        videoApiKey: 'vk',
        webServerAuthToken: 'tok',
        ttsHttpUrl: 'http://x'
      }
    ]) as unknown[]
    const o = out[0] as Record<string, string>
    expect(o.apiKey).toBe('[redacted]')
    expect(o.imageApiKey).toBe('[redacted]')
    expect(o.videoApiKey).toBe('[redacted]')
    expect(o.webServerAuthToken).toBe('[redacted]')
    expect(o.ttsHttpUrl).toBe('[set]')
    expect(redactSensitiveRecord(null)).toBeNull()
  })
})
