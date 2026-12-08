import { describe, expect, it, vi, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'en' } })
}))

import { GrokGatewaySetupCard } from './GrokGatewaySetupCard'

describe('GrokGatewaySetupCard', () => {
  afterEach(() => cleanup())

  it('ready state with reauth, logout, and hermes proxy switch', () => {
    const onLoginOauth = vi.fn()
    const onLogout = vi.fn()
    const onConnectHermesProxy = vi.fn()
    render(
      <GrokGatewaySetupCard
        status={{
          state: 'ready',
          message: 'ok',
          healthOk: true,
          grokPath: '/grok',
          gctoacPath: 'in-process',
          grokAuthenticated: true,
          hermesProxyOk: true,
          keyReady: true
        }}
        busy={false}
        onRecheck={() => undefined}
        onCopyInstall={() => undefined}
        onOpenInstallPage={() => undefined}
        onLoginOauth={onLoginOauth}
        onLogout={onLogout}
        onConnectHermesProxy={onConnectHermesProxy}
      />
    )
    expect(screen.getByText('settings.grokSetupReadyBlurb')).toBeTruthy()
    expect(screen.getByText('settings.gatewayReadyManaged')).toBeTruthy()
    fireEvent.click(screen.getByText('settings.grokReauthBtn'))
    expect(onLoginOauth).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('settings.grokLogoutBtn'))
    expect(onLogout).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('settings.connectHermesProxyBtn'))
    expect(onConnectHermesProxy).toHaveBeenCalledTimes(1)
  })

  it('need_auth shows one-click OAuth, device code login, and verification prompt', () => {
    const onLoginOauth = vi.fn()
    const onLoginDevice = vi.fn()
    const onCopy = vi.fn()
    const onOpenUrl = vi.fn()
    render(
      <GrokGatewaySetupCard
        status={{
          state: 'grok_auth_missing',
          message: 'sign in',
          healthOk: false,
          grokPath: '/grok',
          gctoacPath: 'in-process',
          grokAuthenticated: false
        }}
        busy={false}
        deviceAuth={{
          status: 'pending',
          verificationUrl: 'https://accounts.x.ai/device',
          userCode: 'ABCD-1234',
          message: 'Enter code'
        }}
        onRecheck={() => undefined}
        onCopyInstall={onCopy}
        onOpenInstallPage={() => undefined}
        onLoginOauth={onLoginOauth}
        onLoginDevice={onLoginDevice}
        onOpenUrl={onOpenUrl}
      />
    )
    expect(screen.getByText('settings.grokSetupNeedAuthBlurb')).toBeTruthy()
    fireEvent.click(screen.getByText('settings.grokLoginOauthBtn'))
    expect(onLoginOauth).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('settings.grokLoginDeviceBtn'))
    expect(onLoginDevice).toHaveBeenCalledWith(true)
    fireEvent.click(screen.getByText('settings.grokCopyCodeBtn'))
    expect(onCopy).toHaveBeenCalledWith('ABCD-1234')
    fireEvent.click(screen.getByText('settings.grokOpenVerifyUrlBtn'))
    expect(onOpenUrl).toHaveBeenCalledWith('https://accounts.x.ai/device')
    fireEvent.click(screen.getByText('settings.grokVerifyDoneBtn'))
    expect(onLoginDevice).toHaveBeenCalledWith(false)
  })

  it('need_build shows install actions', () => {
    const onCopy = vi.fn()
    const onOpen = vi.fn()
    render(
      <GrokGatewaySetupCard
        status={{
          state: 'grok_build_missing',
          message: 'missing',
          healthOk: false,
          grokPath: null,
          gctoacPath: null
        }}
        busy={false}
        onRecheck={() => undefined}
        onCopyInstall={onCopy}
        onOpenInstallPage={onOpen}
      />
    )
    expect(screen.getByText('settings.grokSetupNeedBuildBlurb')).toBeTruthy()
    fireEvent.click(screen.getByText('settings.copyInstallCmd'))
    expect(onCopy).toHaveBeenCalled()
    fireEvent.click(screen.getByText('settings.grokOpenInstallPage'))
    expect(onOpen).toHaveBeenCalled()
    fireEvent.click(screen.getByText('settings.grokRecheck'))
  })

  it('need_package, unhealthy, checking, busy, null status', () => {
    for (const status of [
      {
        state: 'gateway_missing',
        message: 'm',
        healthOk: false,
        grokPath: '/g',
        gctoacPath: null
      },
      {
        state: 'unhealthy',
        message: 'm',
        healthOk: false,
        grokPath: '/g',
        gctoacPath: '/c'
      },
      {
        state: 'gateway_starting',
        message: 'm',
        healthOk: false,
        grokPath: '/g',
        gctoacPath: '/c'
      },
      {
        state: 'error',
        message: 'm',
        healthOk: false,
        grokPath: null,
        gctoacPath: null
      },
      null
    ] as const) {
      const { unmount } = render(
        <GrokGatewaySetupCard
          status={status}
          busy={status === null}
          onRecheck={() => undefined}
          onCopyInstall={() => undefined}
          onOpenInstallPage={() => undefined}
        />
      )
      expect(screen.getByText('settings.grokSetupTitle')).toBeTruthy()
      unmount()
    }
  })
})
