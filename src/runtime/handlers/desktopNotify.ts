/**
 * Show an OS notification when a long AI / export wait settles.
 */
import type { DesktopNotifyShowInput } from '../../domain/desktopNotify'
import type { HandlerContext } from './context'

export function registerDesktopNotifyHandlers(ctx: HandlerContext): void {
  const { reg, host } = ctx

  reg('desktopNotify:show', async (raw: DesktopNotifyShowInput) => {
    const clean = (s: string): string =>
      s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, 180)
    const title = typeof raw?.title === 'string' ? clean(raw.title.trim()) : ''
    const body = typeof raw?.body === 'string' ? clean(raw.body.trim()) : ''
    if (!title && !body) {
      return { ok: false as const, reason: 'error' as const }
    }
    const show = host.showDesktopNotification
    if (!show) {
      return { ok: false as const, reason: 'unsupported' as const }
    }
    try {
      return await show({
        title: title || body,
        body,
        silent: Boolean(raw?.silent),
        tag: typeof raw?.tag === 'string' ? raw.tag : undefined,
        unfocusedOnly: Boolean(raw?.unfocusedOnly)
      })
    } catch (err) {
      return {
        ok: false as const,
        reason: 'error' as const,
        message: err instanceof Error ? err.message : String(err)
      }
    }
  })
}
