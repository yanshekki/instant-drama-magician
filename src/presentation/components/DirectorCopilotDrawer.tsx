/**
 * AI Director Copilot Drawer (⌘J) —
 * 1) One-Click Script-to-Storyboard Breakdown Wizard (Cast + Scenes + Props + Shots)
 * 2) Conversational Natural-Language Batch Shot Revision
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  formatCopilotBeatDialogue,
  type CopilotBreakdownPlan,
  type CopilotRevisionPatch
} from '../../domain/directorCopilot'
import { getApi } from '../../lib/api'
import { parseIpcError } from '../../lib/ipc'
import { useToast } from '../context/ToastContext'
import { formatUserError } from '../lib/formatUserError'
import { Button, Input, Label, Select, Textarea } from './ui'

export interface DirectorCopilotDrawerProps {
  open: boolean
  storyId: string | null
  aspectRatio?: string
  onClose: () => void
  onApplied?: (storyId: string) => void
}

export function DirectorCopilotDrawer({
  open,
  storyId,
  aspectRatio = '9:16',
  onClose,
  onApplied
}: DirectorCopilotDrawerProps): JSX.Element | null {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [tab, setTab] = useState<'breakdown' | 'revise'>('breakdown')
  const [engine, setEngine] = useState<'default' | 'antigravity'>('default')
  const [scriptText, setScriptText] = useState('')
  const [targetBeats, setTargetBeats] = useState(6)
  const [aspect, setAspect] = useState(aspectRatio === '16:9' ? '16:9' : '9:16')
  const [busy, setBusy] = useState(false)
  const [plan, setPlan] = useState<CopilotBreakdownPlan | null>(null)
  const [excludedBeats, setExcludedBeats] = useState<Record<number, boolean>>({})

  const [instruction, setInstruction] = useState('')
  const [reviseSummary, setReviseSummary] = useState('')
  const [patches, setPatches] = useState<CopilotRevisionPatch[]>([])

  if (!open) return null

  const handleAnalyzeBreakdown = async (): Promise<void> => {
    if (!scriptText.trim()) {
      toast.error(
        t('copilot.needScript', { defaultValue: '請先輸入小說段落、大綱或劇本內容' })
      )
      return
    }
    setBusy(true)
    try {
      const res = await getApi().stories.directorCopilot({
        mode: 'breakdown',
        storyId: storyId ?? undefined,
        scriptText,
        targetBeats,
        aspectRatio: aspect,
        locale: i18n.language,
        engine
      })
      if (res.mode === 'breakdown') {
        setPlan(res.plan)
        setExcludedBeats({})
      }
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    } finally {
      setBusy(false)
    }
  }

  const handleApproveBreakdown = async (): Promise<void> => {
    if (!plan) return
    setBusy(true)
    try {
      const api = getApi()
      let targetStoryId = storyId
      if (!targetStoryId) {
        const created = (await api.stories.create({
          title: plan.title || 'Instant Drama',
          styleNote: plan.styleNote || null
        })) as { id: string }
        targetStoryId = created.id
      } else if (plan.styleNote) {
        await api.stories.update(targetStoryId, { styleNote: plan.styleNote })
      }

      const charIdByName = new Map<string, string>()
      for (const ch of plan.characters) {
        const row = (await api.characters.create({
          name: ch.name,
          description: ch.description || ch.name,
          appearance: ch.appearance ?? null,
          costume: ch.costume ?? null,
          gender: ch.gender ?? null
        })) as { id: string }
        charIdByName.set(ch.name.toLowerCase(), row.id)
        await api.stories.linkCharacter({
          storyId: targetStoryId,
          characterId: row.id
        })
      }

      const sceneIdByTitle = new Map<string, string>()
      for (let i = 0; i < plan.scenes.length; i++) {
        const sc = plan.scenes[i]!
        const row = (await api.scenes.create({
          sceneNumber: i + 1,
          title: sc.title,
          description: sc.description || sc.title,
          mood: sc.mood ?? null,
          lighting: sc.lighting ?? null
        })) as { id: string }
        sceneIdByTitle.set(sc.title.toLowerCase(), row.id)
        await api.stories.linkScene({
          storyId: targetStoryId,
          sceneId: row.id,
          sceneNumber: i + 1
        })
      }

      const propIdByName = new Map<string, string>()
      for (const pr of plan.props) {
        const row = (await api.props.create({
          name: pr.name,
          description: pr.description || pr.name
        })) as { id: string }
        propIdByName.set(pr.name.toLowerCase(), row.id)
        await api.stories.linkProp({
          storyId: targetStoryId,
          propId: row.id
        })
      }

      const existingEntries = (await api.timeline.list(targetStoryId)) as Array<{
        endTime?: number
      }>
      let cursorSec = existingEntries.reduce(
        (mx, e) => Math.max(mx, Number(e.endTime) || 0),
        0
      )

      const firstCharId = [...charIdByName.values()][0] ?? null
      const firstSceneId = [...sceneIdByTitle.values()][0] ?? null

      let nextOrder = existingEntries.length
      for (let i = 0; i < plan.beats.length; i++) {
        if (excludedBeats[i]) continue
        const beat = plan.beats[i]!
        const dur = Math.max(2, beat.durationSec || 5)
        const cId =
          (beat.characterName &&
            charIdByName.get(beat.characterName.toLowerCase())) ||
          firstCharId
        const sId =
          (beat.sceneTitle &&
            sceneIdByTitle.get(beat.sceneTitle.toLowerCase())) ||
          firstSceneId
        const pId =
          (beat.propName && propIdByName.get(beat.propName.toLowerCase())) ||
          null
        await api.timeline.create({
          storyId: targetStoryId,
          order: nextOrder,
          startTime: cursorSec,
          endTime: cursorSec + dur,
          dialogue: formatCopilotBeatDialogue(beat),
          characterId: cId,
          sceneId: sId,
          propId: pId
        })
        nextOrder += 1
        cursorSec += dur
      }

      toast.success(
        t('copilot.populatedSuccess', {
          defaultValue: '已自動建立角色、場景與分鏡故事板！'
        })
      )
      onApplied?.(targetStoryId)
      onClose()
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    } finally {
      setBusy(false)
    }
  }

  const handleProposeRevise = async (): Promise<void> => {
    if (!storyId) {
      toast.error(t('copilot.needStoryForRevise', { defaultValue: '請先選擇一個故事' }))
      return
    }
    if (!instruction.trim()) return
    setBusy(true)
    try {
      const res = await getApi().stories.directorCopilot({
        mode: 'revise',
        storyId,
        instruction,
        locale: i18n.language,
        engine
      })
      if (res.mode === 'revise') {
        setReviseSummary(res.summary)
        setPatches(res.patches)
      }
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    } finally {
      setBusy(false)
    }
  }

  const handleApplyRevise = async (): Promise<void> => {
    if (!storyId || patches.length === 0) return
    setBusy(true)
    try {
      const api = getApi()
      for (const p of patches) {
        await api.timeline.update(p.entryId, {
          dialogue: p.dialogue
        })
      }
      toast.success(
        t('copilot.revisedSuccess', {
          count: patches.length,
          defaultValue: `已批次更新 ${patches.length} 個分鏡！`
        })
      )
      setPatches([])
      onApplied?.(storyId)
      onClose()
    } catch (e) {
      toast.error(formatUserError(parseIpcError(e).message, t))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[88] flex justify-end bg-overlay/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t('copilot.drawerTitle', { defaultValue: 'AI 導演助手 Copilot' })}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-ink-700/80 bg-ink-950/95 shadow-theme-lg backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-ink-800/80 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-mint-500/15 px-2 py-0.5 text-xs font-bold text-mint-300">
                ⌘J
              </span>
              <h2 className="text-base font-semibold text-ink-50">
                {t('copilot.drawerTitle', { defaultValue: 'AI 導演助手 Copilot' })}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-ink-400">
              {t('copilot.drawerSubtitle', {
                defaultValue: '一鍵小說拆解分鏡 · 自然語言批次改鏡'
              })}
            </p>
          </div>
          <Button variant="ghost" onClick={onClose} className="!h-8 !text-xs">
            {t('common.close', { defaultValue: '關閉' })}
          </Button>
        </div>

        <div className="flex items-center justify-between gap-2 border-b border-ink-800/80 bg-ink-950/80 px-5 py-2">
          <span className="text-[11px] font-medium text-ink-400">
            {t('copilot.engineLabel')}
          </span>
          <div className="inline-flex rounded-lg border border-ink-800 bg-ink-900/70 p-0.5">
            <button
              type="button"
              onClick={() => setEngine('default')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                engine === 'default'
                  ? 'bg-ink-800 text-mint-200 shadow-sm'
                  : 'text-ink-400 hover:text-ink-200'
              }`}
            >
              {t('copilot.engineDefault')}
            </button>
            <button
              type="button"
              onClick={() => setEngine('antigravity')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                engine === 'antigravity'
                  ? 'bg-brand-500/25 text-brand-200 shadow-sm'
                  : 'text-ink-400 hover:text-ink-200'
              }`}
            >
              {t('copilot.engineAntigravity')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 border-b border-ink-800/80 bg-ink-900/40 p-2">
          <button
            type="button"
            onClick={() => setTab('breakdown')}
            className={`rounded-xl py-2 text-xs font-semibold transition ${
              tab === 'breakdown'
                ? 'idm-cta-fusion text-white shadow-sm'
                : 'text-ink-300 hover:bg-ink-800/70'
            }`}
          >
            {t('copilot.tabBreakdown', { defaultValue: '✨ 一鍵劇本拆解嚮導' })}
          </button>
          <button
            type="button"
            onClick={() => setTab('revise')}
            className={`rounded-xl py-2 text-xs font-semibold transition ${
              tab === 'revise'
                ? 'idm-cta-fusion text-white shadow-sm'
                : 'text-ink-300 hover:bg-ink-800/70'
            }`}
          >
            {t('copilot.tabRevise', { defaultValue: '🎬 對話式批次改鏡' })}
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {tab === 'breakdown' ? (
            <>
              <div>
                <Label>
                  {t('copilot.scriptInputLabel', {
                    defaultValue: '貼上小說章節、故事大綱或對白劇本'
                  })}
                </Label>
                <Textarea
                  size="lg"
                  value={scriptText}
                  onChange={(e) => setScriptText(e.target.value)}
                  placeholder={t('copilot.scriptPlaceholder', {
                    defaultValue:
                      '例如：深夜暴雨的霓虹街角，女偵探阿琳推開古董鐘錶店木門，櫃檯上放著一枚正在倒數的懷錶…'
                  })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>{t('copilot.targetShotsLabel', { defaultValue: '目標鏡數' })}</Label>
                  <Select
                    value={String(targetBeats)}
                    onChange={(e) => setTargetBeats(Number(e.target.value) || 6)}
                  >
                    <option value="4">4 鏡（精簡預告）</option>
                    <option value="6">6 鏡（標準短劇）</option>
                    <option value="8">8 鏡（完整單集）</option>
                    <option value="12">12 鏡（深度敘事）</option>
                  </Select>
                </div>
                <div>
                  <Label>{t('copilot.aspectLabel', { defaultValue: '目標畫幅' })}</Label>
                  <Select
                    value={aspect}
                    onChange={(e) => setAspect(e.target.value)}
                  >
                    <option value="9:16">9:16 豎屏短劇</option>
                    <option value="16:9">16:9 橫屏電影</option>
                  </Select>
                </div>
              </div>

              <Button
                loading={busy}
                onClick={() => void handleAnalyzeBreakdown()}
                className="w-full"
              >
                {t('copilot.analyzeBtn', { defaultValue: '✨ AI 智能拆解全套分鏡' })}
              </Button>

              {plan ? (
                <div className="space-y-3 rounded-2xl border border-mint-400/35 bg-ink-900/60 p-4">
                  <div>
                    <div className="text-xs font-bold text-mint-300">
                      {plan.title}
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-400">
                      {plan.styleNote}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {plan.characters.map((c) => (
                      <span
                        key={c.name}
                        className="rounded-full border border-brand-400/40 bg-brand-950/60 px-2.5 py-0.5 text-brand-200"
                      >
                        👤 {c.name}
                      </span>
                    ))}
                    {plan.scenes.map((s) => (
                      <span
                        key={s.title}
                        className="rounded-full border border-mint-400/40 bg-mint-950/60 px-2.5 py-0.5 text-mint-200"
                      >
                        🏙️ {s.title}
                      </span>
                    ))}
                    {plan.props.map((p) => (
                      <span
                        key={p.name}
                        className="rounded-full border border-ink-700 bg-ink-950 px-2.5 py-0.5 text-ink-300"
                      >
                        🔮 {p.name}
                      </span>
                    ))}
                  </div>

                  <div className="space-y-2">
                    {plan.beats.map((b, idx) => {
                      const checked = !excludedBeats[idx]
                      return (
                        <label
                          key={`${b.shotTitle}-${idx}`}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-xs transition ${
                            checked
                              ? 'border-ink-700/80 bg-ink-950/80 text-ink-100'
                              : 'border-ink-800/50 bg-ink-950/30 text-ink-500 opacity-60'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={checked}
                            onChange={(e) =>
                              setExcludedBeats((prev) => ({
                                ...prev,
                                [idx]: !e.target.checked
                              }))
                            }
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 font-semibold">
                              <span>
                                #{idx + 1} · {b.shotTitle}
                              </span>
                              <span className="font-mono text-[10px] text-mint-300">
                                {b.durationSec}s
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-ink-300">
                              {formatCopilotBeatDialogue(b)}
                            </p>
                          </div>
                        </label>
                      )
                    })}
                  </div>

                  <Button
                    loading={busy}
                    onClick={() => void handleApproveBreakdown()}
                    className="w-full"
                  >
                    {t('copilot.approveBtn', {
                      defaultValue: '🚀 核准並一鍵建立角色 · 場景 · 分鏡'
                    })}
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {[
                  '將前 3 鏡改為霓虹雨夜特寫，對白更具懸疑感',
                  '為所有鏡頭補上明確運鏡標註（推鏡 / 特寫 / 跟拍）',
                  '把對白精簡成適合 9:16 豎屏短劇的快節奏金句'
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setInstruction(chip)}
                    className="rounded-full border border-ink-700/80 bg-ink-900/70 px-2.5 py-1 text-[11px] text-ink-300 transition hover:border-mint-400/50 hover:text-ink-100"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <div>
                <Label>
                  {t('copilot.reviseInputLabel', {
                    defaultValue: '告訴 AI 導演你想如何修改現有分鏡'
                  })}
                </Label>
                <Input
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  placeholder={t('copilot.revisePlaceholder', {
                    defaultValue: '例如：把第 2 到第 4 鏡改成緊張對峙特寫…'
                  })}
                />
              </div>

              <Button
                loading={busy}
                disabled={!instruction.trim()}
                onClick={() => void handleProposeRevise()}
                className="w-full"
              >
                {t('copilot.proposeReviseBtn', {
                  defaultValue: '🎬 預覽批次改鏡建議'
                })}
              </Button>

              {patches.length > 0 ? (
                <div className="space-y-2.5 rounded-2xl border border-brand-400/35 bg-ink-900/60 p-4">
                  {reviseSummary ? (
                    <p className="text-xs font-medium text-mint-200">
                      {reviseSummary}
                    </p>
                  ) : null}
                  {patches.map((p) => (
                    <div
                      key={p.entryId}
                      className="rounded-xl border border-ink-800 bg-ink-950/80 p-2.5 text-xs"
                    >
                      <div className="font-semibold text-ink-100">
                        {p.dialogue}
                      </div>
                      {p.reason ? (
                        <div className="mt-0.5 text-[11px] text-ink-400">
                          {p.reason}
                        </div>
                      ) : null}
                    </div>
                  ))}
                  <Button
                    loading={busy}
                    onClick={() => void handleApplyRevise()}
                    className="w-full"
                  >
                    {t('copilot.applyReviseBtn', {
                      count: patches.length,
                      defaultValue: `✓ 套用全部修改 (${patches.length})`
                    })}
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
