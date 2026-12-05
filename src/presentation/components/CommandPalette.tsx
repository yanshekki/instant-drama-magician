/**
 * Linear / Raycast style Global ⌘K Command Palette.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { applyColorScheme } from '../../domain/colorScheme'
import {
  filterCommandPaletteItems,
  type CommandPaletteItem
} from '../../domain/commandPalette'
import { getApi } from '../../lib/api'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'

export interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  onOpenCopilot: () => void
}

interface ExecutableCommand extends CommandPaletteItem {
  run: () => void | Promise<void>
}

export function CommandPalette({
  open,
  onClose,
  onOpenCopilot
}: CommandPaletteProps): JSX.Element | null {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const { stories, setActiveStoryId, refreshAiStatus } = useApp()
  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setSelectedIdx(0)
    const timer = setTimeout(() => inputRef.current?.focus(), 10)
    return () => clearTimeout(timer)
  }, [open])

  const commands = useMemo<ExecutableCommand[]>(() => {
    const go = (path: string) => (): void => {
      navigate(path)
      onClose()
    }

    const base: ExecutableCommand[] = [
      {
        id: 'act-copilot',
        category: 'action',
        icon: '✨',
        title: t('cmdk.openCopilot', { defaultValue: '開啟 AI 導演助手 Copilot' }),
        subtitle: t('cmdk.openCopilotSub', {
          defaultValue: '一鍵小說拆解分鏡 · 自然語言批次改鏡'
        }),
        shortcut: '⌘J',
        keywords: 'ai director copilot breakdown script 拆鏡 導演',
        run: () => {
          onClose()
          onOpenCopilot()
        }
      },
      {
        id: 'nav-storyboard',
        category: 'navigation',
        icon: '🎞️',
        title: t('cmdk.goStoryboard', { defaultValue: '前往分鏡故事板（網格視圖）' }),
        subtitle: '/storyboard',
        keywords: 'storyboard grid shots 分鏡 故事板',
        run: go('/storyboard')
      },
      {
        id: 'nav-board',
        category: 'navigation',
        icon: '🕸️',
        title: t('cmdk.goNodeBoard', { defaultValue: '前往流程節點畫布（Node Board）' }),
        subtitle: '/timeline-v2',
        keywords: 'node board graph canvas 流程 節點',
        run: go('/timeline-v2')
      },
      {
        id: 'nav-track',
        category: 'navigation',
        icon: '✂️',
        title: t('cmdk.goTrack', { defaultValue: '前往多軌時間軸（NLE 軌道）' }),
        subtitle: '/timeline',
        keywords: 'timeline track nle 軌道 時間軸',
        run: go('/timeline')
      },
      {
        id: 'nav-stories',
        category: 'navigation',
        icon: '📖',
        title: t('nav.stories'),
        subtitle: '/',
        keywords: 'stories hub project 故事 專案',
        run: go('/')
      },
      {
        id: 'nav-characters',
        category: 'navigation',
        icon: '👤',
        title: t('nav.characters'),
        subtitle: '/characters',
        keywords: 'characters cast voice 角色 聲線 配音',
        run: go('/characters')
      },
      {
        id: 'nav-costumes',
        category: 'navigation',
        icon: '👘',
        title: t('nav.costumes'),
        subtitle: '/costumes',
        keywords: 'costumes wardrobe 戲服 服裝',
        run: go('/costumes')
      },
      {
        id: 'nav-scenes',
        category: 'navigation',
        icon: '🏙️',
        title: t('nav.scenes'),
        subtitle: '/scenes',
        keywords: 'scenes location 場景 地點',
        run: go('/scenes')
      },
      {
        id: 'nav-props',
        category: 'navigation',
        icon: '🔮',
        title: t('nav.props'),
        subtitle: '/props',
        keywords: 'props items 道具 物品',
        run: go('/props')
      },
      {
        id: 'nav-actions',
        category: 'navigation',
        icon: '⚡',
        title: t('nav.actions'),
        subtitle: '/actions',
        keywords: 'actions motion pose 動作 運鏡',
        run: go('/actions')
      },
      {
        id: 'nav-comics',
        category: 'navigation',
        icon: '🗯️',
        title: t('nav.comics'),
        subtitle: '/comics',
        keywords: 'comics manga 漫畫 漫劇',
        run: go('/comics')
      },
      {
        id: 'nav-keyart',
        category: 'navigation',
        icon: '🖼️',
        title: t('nav.keyArt'),
        subtitle: '/key-art',
        keywords: 'key art poster cover 劇照 海報 封面',
        run: go('/key-art')
      },
      {
        id: 'nav-settings',
        category: 'navigation',
        icon: '⚙️',
        title: t('nav.settings'),
        subtitle: '/settings',
        keywords: 'settings api key model 設定 金鑰 模型',
        run: go('/settings')
      },
      {
        id: 'act-aspect-916',
        category: 'action',
        icon: '📱',
        title: t('cmdk.setAspect916', {
          defaultValue: '切換專案畫幅：9:16 豎屏短劇（Reels / Shorts / 抖音）'
        }),
        keywords: '9:16 vertical shorts reels tiktok 豎屏 直向',
        run: async () => {
          await getApi().settings.set({ aspectRatio: '9:16' })
          toast.success('已切換為 9:16 豎屏短劇畫幅')
          onClose()
        }
      },
      {
        id: 'act-aspect-169',
        category: 'action',
        icon: '🎬',
        title: t('cmdk.setAspect169', {
          defaultValue: '切換專案畫幅：16:9 橫屏電影（YouTube / Cinema）'
        }),
        keywords: '16:9 horizontal cinema youtube 橫屏 電影',
        run: async () => {
          await getApi().settings.set({ aspectRatio: '16:9' })
          toast.success('已切換為 16:9 橫屏電影畫幅')
          onClose()
        }
      },
      {
        id: 'act-theme-dark',
        category: 'action',
        icon: '🌙',
        title: t('cmdk.themeDark', { defaultValue: '外觀主題：深曜黑劇院模式（Dark）' }),
        keywords: 'theme dark obsidian 深色 暗色',
        run: async () => {
          applyColorScheme('dark')
          await getApi().settings.set({ colorScheme: 'dark' })
          onClose()
        }
      },
      {
        id: 'act-theme-light',
        category: 'action',
        icon: '☀️',
        title: t('cmdk.themeLight', { defaultValue: '外觀主題：明亮紙本模式（Light）' }),
        keywords: 'theme light 明亮 淺色',
        run: async () => {
          applyColorScheme('light')
          await getApi().settings.set({ colorScheme: 'light' })
          onClose()
        }
      }
    ]

    for (const st of stories) {
      base.push({
        id: `story-${st.id}`,
        category: 'story',
        icon: '🎞️',
        title: `${t('cmdk.switchStoryPrefix', { defaultValue: '切換並打開分鏡：' })}${st.title}`,
        subtitle: st.status,
        keywords: `story ${st.title}`,
        run: () => {
          setActiveStoryId(st.id)
          navigate('/storyboard')
          onClose()
        }
      })
    }

    for (const p of [
      { id: 'grok-gateway', label: 'Grok Gateway (:3847)' },
      { id: 'openai', label: 'OpenAI (GPT-6 / o4)' },
      { id: 'gemini', label: 'Google Gemini' },
      { id: 'anthropic', label: 'Anthropic Claude' },
      { id: 'deepseek', label: 'DeepSeek' },
      { id: 'openrouter', label: 'OpenRouter' }
    ]) {
      base.push({
        id: `prov-${p.id}`,
        category: 'provider',
        icon: '🤖',
        title: `${t('cmdk.switchProviderPrefix', { defaultValue: '切換對話模型預設：' })}${p.label}`,
        keywords: `provider model llm ${p.id} ${p.label}`,
        run: async () => {
          await getApi().ai.applyLlmPreset(p.id)
          await refreshAiStatus()
          toast.success(`${p.label} ✓`)
          onClose()
        }
      })
    }

    return base
  }, [navigate, onClose, onOpenCopilot, refreshAiStatus, setActiveStoryId, stories, t, toast])

  const filtered = useMemo(
    () => filterCommandPaletteItems(commands, query, 18),
    [commands, query]
  )

  useEffect(() => {
    setSelectedIdx(0)
  }, [query])

  if (!open) return null

  const activeItem = filtered[selectedIdx] ?? filtered[0] ?? null

  const handleKeyDown = (e: React.KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (filtered.length > 0) {
        setSelectedIdx((i) => (i + 1) % filtered.length)
      }
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (filtered.length > 0) {
        setSelectedIdx((i) => (i - 1 + filtered.length) % filtered.length)
      }
      return
    }
    if (e.key === 'Enter' && activeItem) {
      e.preventDefault()
      void activeItem.run()
    }
  }

  return (
    <div
      className="fixed inset-0 z-[95] flex items-start justify-center bg-overlay/70 p-4 pt-[12vh] backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={t('cmdk.dialogTitle', { defaultValue: '全域指令面板' })}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-ink-700/85 bg-ink-950/95 shadow-theme-lg backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-ink-800/85 px-4 py-3">
          <span className="text-sm text-mint-300">⌘K</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('cmdk.searchPlaceholder', {
              defaultValue: '搜尋頁面、切換故事、開啟 AI 導演助手、切換 9:16 畫幅或模型…'
            })}
            className="flex-1 bg-transparent text-sm text-ink-50 placeholder:text-ink-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-ink-700/80 px-2 py-0.5 font-mono text-[10px] text-ink-400 hover:text-ink-100"
          >
            ESC
          </button>
        </div>

        <ul
          role="listbox"
          className="max-h-[56vh] divide-y divide-ink-900/60 overflow-y-auto p-2"
        >
          {filtered.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-ink-500">
              {t('cmdk.noResults', { defaultValue: '找不到相符的指令或專案' })}
            </li>
          ) : (
            filtered.map((item, idx) => {
              const selected = idx === selectedIdx
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => void item.run()}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      selected
                        ? 'bg-gradient-to-r from-brand-950/90 to-mint-950/50 text-mint-100 ring-1 ring-mint-400/40'
                        : 'text-ink-200 hover:bg-ink-900/70'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="text-base">{item.icon ?? '⚡'}</span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">
                          {item.title}
                        </div>
                        {item.subtitle ? (
                          <div className="truncate text-[11px] text-ink-400">
                            {item.subtitle}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    {item.shortcut ? (
                      <span className="shrink-0 rounded-md border border-ink-700/80 bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] text-ink-300">
                        {item.shortcut}
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })
          )}
        </ul>
      </div>
    </div>
  )
}
