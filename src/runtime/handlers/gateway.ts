/**
 * Domain IPC handlers for AI connectivity, built-in Grok Subscription Bridge,
 * Hermes Local Proxy, and Google AI Ultra / Antigravity onboarding.
 */
import { AppError } from '../../types/errors'
import type { HandlerContext } from './context'
import { isEphemeralGatewayKey } from '../../domain/settingsSecrets'
import { assertAllowedAdminUrl } from '../../domain/outboundUrl'

function persistableGatewayKey(key: string | null | undefined): { apiKey?: string } {
  const k = key?.trim() || ''
  if (!k || isEphemeralGatewayKey(k)) return {}
  return { apiKey: k }
}

export interface GatewayEnsurePayload {
  mode?:
    | 'ensure'
    | 'grok-login-oauth'
    | 'grok-login-device'
    | 'grok-logout'
    | 'connect-hermes-proxy'
    | 'install-agy-skill'
    | 'apply-google-ultra'
  apiKey?: string
  restart?: boolean
}

export function registerGatewayHandlers(ctx: HandlerContext): void {
  const { reg, host, rebindAi, activity, settingsStore } = ctx

  // ─── Built-in Grok Build Bridge & Subscription Connector ───
  reg('gateway:status', async () => {
    const {
      getGrokGatewayService
    } = await import('../../infrastructure/gateway/GrokGatewayService')
    return getGrokGatewayService().getStatus()
  })

  reg('gateway:ensure', async (payload?: GatewayEnsurePayload) => {
    const {
      getGrokGatewayService,
      HERMES_PROXY_BASE_URL
    } = await import('../../infrastructure/gateway/GrokGatewayService')
    const { applyLlmPreset } = await import('../../domain/openaiCompatible')
    const gw = getGrokGatewayService()
    const mode = payload?.mode || 'ensure'

    if (mode === 'grok-login-oauth') {
      const loginRes = await gw.loginGrokOauth()
      const current = settingsStore.load()
      const { status, apiKey, keyCreated } = await gw.ensureRunningWithApiKey(
        current.apiKey
      )
      const keyReady = Boolean(apiKey?.trim())
      if (keyReady || status.healthOk) {
        const next = settingsStore.save({
          llmProvider: 'grok-gateway',
          baseUrl: gw.baseUrl,
          ...persistableGatewayKey(apiKey)
        })
        rebindAi(next)
      }
      activity.append({
        kind: 'settings',
        message: `grok oauth login → ${loginRes.ok ? 'ok' : 'failed'}`,
        meta: { ok: loginRes.ok, state: status.state }
      })
      return {
        ...status,
        ok: loginRes.ok,
        message: loginRes.ok ? status.message : loginRes.message,
        keyReady,
        keyCreated,
        baseUrl: gw.baseUrl
      }
    }

    if (mode === 'grok-login-device') {
      const dev = await gw.loginGrokDeviceAuth({
        restart: Boolean(payload?.restart)
      })
      const current = settingsStore.load()
      let keyReady = Boolean(current.apiKey?.startsWith('gk_live_'))
      let keyCreated = false
      let finalStatus = dev.gatewayStatus
      if (dev.status === 'authenticated') {
        const ensured = await gw.ensureRunningWithApiKey(current.apiKey)
        finalStatus = ensured.status
        keyReady = Boolean(ensured.apiKey?.trim())
        keyCreated = ensured.keyCreated
        if (keyReady || finalStatus.healthOk) {
          const next = settingsStore.save({
            llmProvider: 'grok-gateway',
            baseUrl: gw.baseUrl,
            ...persistableGatewayKey(ensured.apiKey)
          })
          rebindAi(next)
        }
      }
      return {
        ...finalStatus,
        ok: dev.status === 'authenticated',
        keyReady,
        keyCreated,
        baseUrl: gw.baseUrl,
        deviceAuth: {
          status: dev.status,
          verificationUrl: dev.verificationUrl,
          userCode: dev.userCode,
          message: dev.message
        }
      }
    }

    if (mode === 'grok-logout') {
      const out = await gw.logoutGrok()
      activity.append({
        kind: 'settings',
        message: 'grok subscription logout',
        meta: { ok: out.ok }
      })
      return {
        ...out.status,
        ok: out.ok,
        keyReady: false,
        keyCreated: false,
        baseUrl: gw.baseUrl
      }
    }

    if (mode === 'connect-hermes-proxy') {
      const current = settingsStore.load()
      const patched = applyLlmPreset(current, 'hermes-proxy')
      const next = settingsStore.save({
        llmProvider: 'hermes-proxy',
        baseUrl: patched.baseUrl || HERMES_PROXY_BASE_URL,
        videoPath: patched.videoPath,
        model: patched.model,
        apiKey: current.apiKey?.trim() || 'sk-hermes-local'
      })
      rebindAi(next)
      const status = await gw.getStatus()
      activity.append({
        kind: 'settings',
        message: 'connected hermes local proxy',
        meta: { baseUrl: next.baseUrl, hermesProxyOk: status.hermesProxyOk }
      })
      return {
        ...status,
        ok: Boolean(status.hermesProxyOk),
        keyReady: true,
        keyCreated: false,
        baseUrl: next.baseUrl
      }
    }

    if (mode === 'install-agy-skill') {
      const res = await gw.installAntigravitySkill()
      activity.append({
        kind: 'settings',
        message: 'installed antigravity instant-drama skill',
        meta: { skillPath: res.skillPath }
      })
      return {
        ...res.status,
        ok: true,
        skillPath: res.skillPath,
        baseUrl: gw.baseUrl
      }
    }

    if (mode === 'apply-google-ultra') {
      const key = (payload?.apiKey ?? '').trim()
      if (!key) {
        throw new AppError(
          'VALIDATION',
          'errors.noApiKey',
          'Paste your Google AI Studio API key first.'
        )
      }
      const current = settingsStore.load()
      const patched = applyLlmPreset(current, 'google-openai')
      const next = settingsStore.save({
        llmProvider: 'google-openai',
        baseUrl: patched.baseUrl,
        videoPath: patched.videoPath,
        model: patched.model,
        apiKey: key,
        imageProvider: 'same-as-llm',
        imageBaseUrl: '',
        imageApiKey: '',
        imageModel: '',
        videoProvider: 'same-as-llm',
        videoBaseUrl: '',
        videoApiKey: '',
        videoModel: ''
      })
      rebindAi(next)
      const status = await gw.getStatus()
      activity.append({
        kind: 'settings',
        message: 'applied google ai ultra 3-channel setup',
        meta: { model: next.model }
      })
      return {
        ...status,
        ok: true,
        keyReady: true,
        keyCreated: false,
        baseUrl: next.baseUrl
      }
    }

    // Default mode === 'ensure'
    const current = settingsStore.load()
    const { status, apiKey, keyCreated } = await gw.ensureRunningWithApiKey(
      current.apiKey
    )
    const keyReady = Boolean(apiKey?.trim())
    if (keyReady || status.healthOk) {
      const next = settingsStore.save({
        llmProvider: current.llmProvider || 'grok-gateway',
        baseUrl: gw.baseUrl,
        ...persistableGatewayKey(apiKey)
      })
      rebindAi(next)
    }
    activity.append({
      kind: 'settings',
      message: `gateway ensure → ${status.state}`,
      meta: {
        healthOk: status.healthOk,
        grok: Boolean(status.grokPath),
        gctoac: Boolean(status.gctoacPath),
        keyCreated,
        keyReady
      }
    })
    return {
      ...status,
      keyReady,
      keyCreated,
      // Never return the plaintext key to the renderer
      baseUrl: gw.baseUrl
    }
  })

  reg('gateway:installHints', async () => {
    const {
      GrokGatewayService,
      HERMES_PROXY_BASE_URL
    } = await import('../../infrastructure/gateway/GrokGatewayService')
    return {
      grokBuildUrl: GrokGatewayService.grokBuildInstallUrl(),
      gatewayDocsUrl: GrokGatewayService.gatewayDocsUrl(),
      installCommand: GrokGatewayService.grokBuildInstallCommand(),
      googleAiStudioKeyUrl: GrokGatewayService.googleAiStudioKeyUrl(),
      googleUltraCreditsUrl: GrokGatewayService.googleUltraCreditsUrl(),
      antigravityDocsUrl: GrokGatewayService.antigravityDocsUrl(),
      hermesProxyUrl: HERMES_PROXY_BASE_URL
    }
  })

  reg('gateway:openAdmin', async (_url?: string) => {
    const {
      getGrokGatewayService
    } = await import('../../infrastructure/gateway/GrokGatewayService')
    const gw = getGrokGatewayService()
    const st = await gw.ensureRunning()
    const target = assertAllowedAdminUrl(st.adminUrl || gw.adminUrl)
    if (host.openAdminWindow) {
      return host.openAdminWindow(target)
    }
    await host.shell.openExternal(target)
    return {
      ok: true as const,
      url: target,
      reused: false as const,
      state: st.state,
      healthOk: st.healthOk,
      via: 'external' as const
    }
  })

  reg('ai:probeVideo', async () => ctx.aiClient.videoProvider.probe())

  reg('ai:probeChat', async () => ctx.aiClient.probeChat())

  reg('ai:listModels', async () => ctx.aiClient.listModels())

  reg('ai:listSdModels', async () =>
    typeof ctx.aiClient.listSdModels === 'function'
      ? ctx.aiClient.listSdModels()
      : []
  )

  reg('ai:testChat', async (prompt?: string) => ctx.aiClient.testChat(prompt))

  reg('ai:applyLlmPreset', async (preset: string) => {
    const {
      applyLlmPreset,
      coerceLlmProviderPreset
    } = await import('../../domain/openaiCompatible')
    const current = settingsStore.load()
    const id = coerceLlmProviderPreset(preset, current.baseUrl)
    const patched = applyLlmPreset(current, id)
    const next = settingsStore.save({
      llmProvider: patched.llmProvider,
      baseUrl: patched.baseUrl,
      videoPath: patched.videoPath,
      model: patched.model
    })
    rebindAi(next)
    if (id === 'grok-gateway') {
      void import('../../infrastructure/gateway/GrokGatewayService')
        .then(({ getGrokGatewayService }) =>
          getGrokGatewayService().ensureRunning()
        )
        .catch(() => undefined)
    }
    activity.append({
      kind: 'settings',
      message: `llm preset → ${id}`,
      meta: { baseUrl: next.baseUrl }
    })
    return next
  })

  /** @deprecated alias — same as applyLlmPreset('grok-gateway') */
  reg('ai:applyGrokDefaults', async () => {
    const { applyLlmPreset } = await import('../../domain/openaiCompatible')
    const current = settingsStore.load()
    const patched = applyLlmPreset(current, 'grok-gateway')
    const next = settingsStore.save({
      llmProvider: patched.llmProvider,
      baseUrl: patched.baseUrl,
      videoPath: patched.videoPath,
      model: patched.model
    })
    rebindAi(next)
    return next
  })
}
