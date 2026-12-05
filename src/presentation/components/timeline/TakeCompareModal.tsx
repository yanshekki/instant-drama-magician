/**
 * Side-by-Side A/B Multi-Take Vault & Synchronized Compare Modal.
 */
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ClipTake } from '../../../domain/clipTakes'
import { getApi } from '../../../lib/api'
import { parseIpcError } from '../../../lib/ipc'
import { useToast } from '../../context/ToastContext'
import { formatUserError } from '../../lib/formatUserError'
import { Button } from '../ui'

export interface TakeCompareModalProps {
  open: boolean
  storyId: string
  entryId: string
  shotLabel: string
  onClose: () => void
  onChanged?: () => void
}

export function TakeCompareModal({
  open,
  storyId,
  entryId,
  shotLabel,
  onClose,
  onChanged
}: TakeCompareModalProps): JSX.Element | null {
  const { t } = useTranslation()
  const toast = useToast()
  const [takes, setTakes] = useState<ClipTake[]>([])
  const [activePath, setActivePath] = useState<string | null>(null)
  const [leftId, setLeftId] = useState<string>('')
  const [rightId, setRightId] = useState<string>('')
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const leftVideoRef = useRef<HTMLVideoElement | null>(null)
  const rightVideoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    if (!open || !storyId || !entryId) return
    let cancelled = false
    setBusy(true)
    void getApi()
      .timeline.listTakes(storyId, entryId)
      .then(async (res) => {
        if (cancelled) return
        setTakes(res.takes)
        setActivePath(res.activePath)
        setLeftId(res.takes[0]?.id ?? '')
        setRightId(res.takes[1]?.id ?? res.takes[0]?.id ?? '')
        const resolved: Record<string, string> = {}
        for (const tk of res.takes) {
          try {
            const p = await getApi().media.toPreviewUrl(tk.path)
            resolved[tk.id] = p.url
          } catch {
            /* ignore missing file */
          }
        }
        if (!cancelled) setUrls(resolved)
      })
      .catch((e) => {
        if (!cancelled) toast.error(formatUserError(parseIpcError(e).message, t))
      })
      .finally(() => {
        if (!cancelled) setBusy(false)
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, storyId, entryId])

  if (!open) return null

  const leftTake = takes.find((tk) => tk.id === leftId) ?? takes[0] ?? null
  const rightTake = takes.find((tk) => tk.id === rightId) ?? takes[1] ?? leftTake

  const handleSyncPlay = (): void => {
    for (const v of [leftVideoRef.current, rightVideoRef.current]) {
      if (!v) continue
      v.currentTime = 0
      void v.play()
    }
  }

  const handlePin = async (takeId: string): Promise<void> => {
    setBusy(true)
    try {
      const res = await getApi().timeline.selectTake(storyId, entryId, takeId)
      setActivePath(res.activePath)
      setTakes(res.takes)
      toast.success(
        t('takes.pinnedToast', { defaultValue: '已設為當前採用鏡頭版本' })
      )
      onChanged?.()
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (takeId: string): Promise<void> => {
    setBusy(true)
    try {
      const res = await getApi().timeline.deleteTake(storyId, entryId, takeId)
      setActivePath(res.activePath)
      setTakes(res.takes)
      if (leftId === takeId) setLeftId(res.takes[0]?.id ?? '')
      if (rightId === takeId) setRightId(res.takes[1]?.id ?? res.takes[0]?.id ?? '')
      onChanged?.()
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-overlay/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t('takes.modalTitle', { defaultValue: '多版本抽卡保險箱 & A/B 對比' })}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-ink-700/80 bg-ink-950/95 shadow-theme-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-800/80 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-ink-50">
              {t('takes.modalTitle', {
                defaultValue: '多版本抽卡保險箱 & A/B 對比'
              })}{' '}
              <span className="text-mint-300">· {shotLabel}</span>
            </h2>
            <p className="mt-0.5 text-xs text-ink-400">
              {t('takes.modalHint', {
                defaultValue:
                  '每次重新生成影片都會自動保存歷史版本，可隨時並排同步播放並切換採用版本。'
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {takes.length > 0 ? (
              <Button
                variant="secondary"
                onClick={handleSyncPlay}
                className="!h-9 !text-xs"
              >
                {t('takes.syncPlay', { defaultValue: '▶ 同步重播 A / B' })}
              </Button>
            ) : null}
            <Button
              variant="ghost"
              onClick={onClose}
              className="!h-9 !text-xs"
            >
              {t('common.close', { defaultValue: '關閉' })}
            </Button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {takes.length === 0 ? (
            <div className="rounded-xl border border-ink-800/80 bg-ink-900/40 p-8 text-center text-sm text-ink-400">
              {t('takes.emptyState', {
                defaultValue: '此鏡頭尚未有已生成的影片版本。生成後會自動收入保險箱。'
              })}
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  {
                    slot: 'A',
                    take: leftTake,
                    selectedId: leftTake?.id ?? '',
                    onPick: setLeftId,
                    ref: leftVideoRef
                  },
                  {
                    slot: 'B',
                    take: rightTake,
                    selectedId: rightTake?.id ?? '',
                    onPick: setRightId,
                    ref: rightVideoRef
                  }
                ].map(({ slot, take, selectedId, onPick, ref }) => {
                  const isPrimary =
                    Boolean(take?.path) && take?.path === activePath
                  return (
                    <div
                      key={slot}
                      className={`space-y-2.5 rounded-xl border p-3 ${
                        isPrimary
                          ? 'border-mint-400/60 bg-mint-500/5'
                          : 'border-ink-800/80 bg-ink-900/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-100">
                          <span className="rounded bg-brand-500/20 px-1.5 py-0.5 text-[11px] text-brand-300">
                            {slot}
                          </span>
                          {isPrimary ? (
                            <span className="rounded-full bg-mint-500/20 px-2 py-0.5 text-[10px] font-semibold text-mint-300">
                              {t('takes.activeBadge', { defaultValue: '當前採用 ✓' })}
                            </span>
                          ) : null}
                        </span>
                        <select
                          aria-label={`Slot ${slot}`}
                          className="rounded-lg border border-ink-700 bg-ink-950 px-2.5 py-1 text-xs text-ink-100"
                          value={selectedId}
                          onChange={(e) => onPick(e.target.value)}
                        >
                          {takes.map((tk, i) => (
                            <option key={tk.id} value={tk.id}>
                              {`Take #${takes.length - i}`}
                              {tk.provider ? ` · ${tk.provider}` : ''}
                              {tk.model ? ` (${tk.model})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="aspect-video overflow-hidden rounded-lg bg-black/80">
                        {take && urls[take.id] ? (
                          <video
                            ref={ref}
                            src={urls[take.id]}
                            controls
                            playsInline
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-ink-500">
                            {t('takes.loadingPreview', {
                              defaultValue: '載入預覽中…'
                            })}
                          </div>
                        )}
                      </div>

                      {take ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-400">
                          <span>
                            {[take.provider, take.model]
                              .filter(Boolean)
                              .join(' · ') || 'Local Video'}
                          </span>
                          <div className="flex gap-1.5">
                            {!isPrimary ? (
                              <Button
                                variant="primary"
                                disabled={busy}
                                onClick={() => void handlePin(take.id)}
                                className="!h-7 !px-2.5 !text-[11px]"
                              >
                                {t('takes.pinBtn', { defaultValue: '設為採用版本' })}
                              </Button>
                            ) : null}
                            {takes.length > 1 ? (
                              <Button
                                variant="ghost"
                                disabled={busy}
                                onClick={() => void handleDelete(take.id)}
                                className="!h-7 !px-2 !text-[11px] text-rose-300 hover:text-rose-200"
                              >
                                {t('common.delete', { defaultValue: '刪除' })}
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
