import { describe, expect, it } from 'vitest'
import {
  applyHttpInvokeGuards,
  isHttpChannelAllowed,
  redactHttpInvokeResult,
  redactSettingsSecrets,
  stripHttpSettingsPatch
} from './httpChannelPolicy'

describe('httpChannelPolicy', () => {
  it('denies desktop-only and dangerous channels', () => {
    expect(isHttpChannelAllowed('stories:list')).toBe(true)
    expect(isHttpChannelAllowed('settings:get')).toBe(true)
    expect(isHttpChannelAllowed('shell:openPath')).toBe(false)
    expect(isHttpChannelAllowed('shell:openExternal')).toBe(false)
    expect(isHttpChannelAllowed('gateway:openAdmin')).toBe(false)
    expect(isHttpChannelAllowed('app:importFullBackup')).toBe(false)
    expect(isHttpChannelAllowed('webServer:generateToken')).toBe(false)
    expect(isHttpChannelAllowed('desktopNotify:show')).toBe(false)
    expect(isHttpChannelAllowed('activity:openLogFolder')).toBe(false)
    expect(isHttpChannelAllowed('app:rebuildMenu')).toBe(false)
    expect(isHttpChannelAllowed('')).toBe(false)
  })

  it('strips webServer fields from HTTP settings:set', () => {
    const next = stripHttpSettingsPatch({
      model: 'grok-4.5',
      webServerHost: '0.0.0.0',
      webServerAuthToken: 'stolen',
      webServerEnabled: true,
      webServerPort: 9
    })
    expect(next.model).toBe('grok-4.5')
    expect(next.webServerHost).toBeUndefined()
    expect(next.webServerAuthToken).toBeUndefined()
    expect(next.webServerEnabled).toBeUndefined()
  })

  it('forces includeSecrets false on HTTP backup export', () => {
    const args = applyHttpInvokeGuards('app:exportFullBackup', [
      { destPath: '/x', includeSecrets: true }
    ])
    expect(args[0]).toMatchObject({ includeSecrets: false })
    expect(applyHttpInvokeGuards('stories:list', [])).toEqual([])
  })

  it('redacts provider keys and LAN bearer over HTTP', () => {
    const red = redactSettingsSecrets({
      apiKey: 'sk-live',
      imageApiKey: 'ik',
      videoApiKey: '',
      ttsHttpUrl: 'http://127.0.0.1/tts',
      webServerAuthToken: 'stolen',
      model: 'x'
    })
    expect(red.apiKey).toBe('[set]')
    expect(red.imageApiKey).toBe('[set]')
    expect(red.videoApiKey).toBe('')
    expect(red.ttsHttpUrl).toBe('http://127.0.0.1/tts')
    expect(red.webServerAuthToken).toBe('[set]')
    expect(red.model).toBe('x')
    expect(
      redactHttpInvokeResult('webServer:status', { authToken: 'abc', running: true })
    ).toMatchObject({ authToken: '', authTokenSet: true, running: true })
    expect(
      applyHttpInvokeGuards('settings:set', [
        { model: 'x', webServerPort: 1, apiKey: '[set]', imageApiKey: 'new-key' }
      ])
    ).toEqual([{ model: 'x', imageApiKey: 'new-key' }])
    expect(
      redactHttpInvokeResult('webServer:generateToken', {
        token: 'abc',
        settings: { webServerAuthToken: 'abc', apiKey: 'k' }
      })
    ).toMatchObject({
      token: '[set]',
      settings: { webServerAuthToken: '[set]', apiKey: '[set]' }
    })
    expect(redactHttpInvokeResult('stories:list', [1])).toEqual([1])
    expect(
      redactHttpInvokeResult('settings:get', {
        webServerAuthToken: 'secret',
        apiKey: 'k'
      })
    ).toMatchObject({ webServerAuthToken: '[set]', apiKey: '[set]' })
    expect(redactHttpInvokeResult('settings:set', null)).toBeNull()
    expect(redactHttpInvokeResult('settings:get', 'plain')).toBe('plain')
    expect(applyHttpInvokeGuards('settings:set', [null])).toEqual([null])
    expect(applyHttpInvokeGuards('app:exportFullBackup', ['x'])).toEqual(['x'])
    expect(
      redactHttpInvokeResult('webServer:generateToken', {
        token: '',
        settings: undefined
      })
    ).toMatchObject({ token: '' })
    expect(isHttpChannelAllowed('app:rebuildMenu')).toBe(false)
    expect(isHttpChannelAllowed('updates:download')).toBe(false)
    expect(isHttpChannelAllowed('updates:install')).toBe(false)
    expect(isHttpChannelAllowed('media:openClip')).toBe(false)
    expect(isHttpChannelAllowed('not-a-channel')).toBe(false)
    expect(isHttpChannelAllowed('boom')).toBe(false)
    expect(isHttpChannelAllowed('project:exportBackup')).toBe(true)
    expect(isHttpChannelAllowed('settings:set')).toBe(true)
  })
})
