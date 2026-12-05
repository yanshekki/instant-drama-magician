import { llmPresetTitle, providerTitle, onSystemSchemeChange } from '../../domain/residualLabels'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getApi, isWebRuntime } from '../../lib/api'
import type { AppSettings } from '../../types/settings'
import {
  applyColorScheme,
  coerceColorScheme,
  watchSystemColorScheme,
  type ColorSchemePref
} from '../../domain/colorScheme'
import {
  coerceUiLanguage,
  readStoredUiLanguage
} from '../../domain/uiLanguages'
import {
  coerceLlmProviderPreset,
  getLlmPresetDef
} from '../../domain/openaiCompatible'
import { changeUiLanguage } from '../../lib/i18n'
import { useApp } from '../context/AppContext'
import { useToast } from '../context/ToastContext'
import { formatUserError } from '../lib/formatUserError'
import { useMenuActions } from '../hooks/useMenuActions'
import { AiJobHud } from './AiJobHud'
import { MediaGenHost } from './MediaGenHost'
import { AiDraftModal } from './AiDraftModal'
import { CommandPalette } from './CommandPalette'
import { DirectorCopilotDrawer } from './DirectorCopilotDrawer'
import appIcon from '../../assets/app-icon.svg'
import yskLogo from '../../assets/ysk-logo.svg'
import {
  CREATOR_LINKTREE,
  YSK_HOME_URL
} from '../../domain/creatorSupport'
import { TimelineViewNav } from './timeline/TimelineViewNav'

const YSK_HOME = YSK_HOME_URL

type NavItem =
  | { kind: 'link'; to: string; key: string; end?: boolean }
  | { kind: 'timeline' }

const NAV_ICON_PATHS: Record<string, string> = {
  stories:
    'M4 4.5A1.5 1.5 0 0 1 5.5 3h9A1.5 1.5 0 0 1 16 4.5v11a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 15.5v-11ZM7 7h6M7 10h6M7 13h4',
  characters:
    'M10 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5.5 6.75a5.5 5.5 0 0 1 11 0',
  costumes:
    'M7 4.5 10 6l3-1.5 3.5 2.5-1.5 3-2-1v6.5H7V9l-2 1-1.5-3L7 4.5Z',
  scenes:
    'M3 5.5A1.5 1.5 0 0 1 4.5 4h11A1.5 1.5 0 0 1 17 5.5v9a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5v-9Zm0 7 4-3.5 3.5 3 2.5-2 4 3',
  props:
    'M10 3 16.5 6.5v7L10 17l-6.5-3.5v-7L10 3Zm0 7v7m0-7L3.5 6.5m6.5 3.5 6.5-3.5',
  actions:
    'M11.5 3.5 5.5 11h4l-1 5.5 6-7.5h-4l1-5.5Z',
  comics:
    'M3.5 4.5h13v11h-13v-11Zm6.5 0v11M3.5 10h13',
  keyArt:
    'M10 3.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L10 13.2l-3.8 2.1.7-4.3-3.1-3 4.3-.6L10 3.5Z',
  audit:
    'M4 5.5h12M4 10h12M4 14.5h8',
  settings:
    'M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM10 3.5v1.8m0 9.4v1.8m6.5-6.5h-1.8M5.3 10H3.5m11.1-4.6-1.3 1.3M6.7 13.3l-1.3 1.3m9.2 0-1.3-1.3M6.7 6.7 5.4 5.4'
}

const navGroups: Array<{ groupKey: string; items: NavItem[] }> = [
  {
    groupKey: 'studio',
    items: [{ kind: 'link', to: '/', key: 'stories', end: true }]
  },
  {
    groupKey: 'bible',
    items: [
      { kind: 'link', to: '/characters', key: 'characters' },
      { kind: 'link', to: '/costumes', key: 'costumes' },
      { kind: 'link', to: '/scenes', key: 'scenes' },
      { kind: 'link', to: '/props', key: 'props' },
      { kind: 'link', to: '/actions', key: 'actions' }
    ]
  },
  {
    groupKey: 'production',
    items: [
      { kind: 'timeline' },
      { kind: 'link', to: '/comics', key: 'comics' },
      { kind: 'link', to: '/key-art', key: 'keyArt' }
    ]
  },
  {
    groupKey: 'system',
    items: [
      { kind: 'link', to: '/audit', key: 'audit' },
      { kind: 'link', to: '/settings', key: 'settings' }
    ]
  }
]

function ChannelLine({
  label,
  available,
  detail,
  onlineLabel,
  offlineLabel
}: {
  label: string
  available: boolean
  detail?: string
  onlineLabel: string
  offlineLabel: string
}): JSX.Element {
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[10px]">
      <span
        className={[
          'inline-block h-1.5 w-1.5 shrink-0 rounded-full',
          available
            ? 'bg-mint-400 shadow-[0_0_6px_rgba(0,254,217,0.75)]'
            : 'bg-amber-400'
        ].join(' ')}
        aria-hidden
      />
      <span className="text-ink-400">{label}:</span>
      <span
        className={
          available
            ? 'font-medium text-mint-200'
            : 'font-medium text-amber-200'
        }
      >
        {available ? onlineLabel : offlineLabel}
      </span>
      {detail && (
        <span className="truncate opacity-70" title={detail}>
          · {detail}
        </span>
      )}
    </div>
  )
}

export function Layout(): JSX.Element {
  const { t, i18n } = useTranslation()
  const { aiStatus, stories, activeStoryId, setActiveStoryId } = useApp()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [degraded, setDegraded] = useState(false)
  const [appVersion, setAppVersion] = useState<string | null>(null)
  /** Mobile nav drawer (< md). Desktop sidebar always visible. */
  const [navOpen, setNavOpen] = useState(false)
  /** Desktop collapsible icon-rail mode so canvas/timeline gets max width. */
  const [railCollapsed, setRailCollapsed] = useState(false)
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false)
  const [globalCopilotOpen, setGlobalCopilotOpen] = useState(false)
  const [updateBanner, setUpdateBanner] = useState<{
    latest: string
    current: string
    downloaded?: boolean
    /** npm channel (web SPA) — no desktop download/install buttons */
    webNpm?: boolean
  } | null>(null)
  const promptedUpdate = useRef(false)

  // Close drawer on route change (mobile)
  useEffect(() => {
    setNavOpen(false)
  }, [location.pathname])

  // Global ⌘K / Ctrl+K Command Palette & ⌘J / Ctrl+J AI Director Copilot
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (!(e.metaKey || e.ctrlKey)) return
      const k = e.key.toLowerCase()
      if (k === 'k') {
        e.preventDefault()
        setCmdPaletteOpen((v) => !v)
      } else if (k === 'j') {
        e.preventDefault()
        setGlobalCopilotOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // Native File / View / Help menu → navigate & app actions
  useMenuActions()

  // Mount-only: applying language on every i18n change would fight Settings
  // and snap the UI back to the last saved language while switching.
  useEffect(() => {
    let pref: ColorSchemePref = 'system'
    const syncTheme = (): void => {
      applyColorScheme(pref)
    }
    void getApi()
      .settings.get()
      .then((s: AppSettings) => {
        setDegraded(s.lastGenerationDegraded)
        // Saved Settings language wins (desktop + after first settings load).
        // localStorage is only the fallback before settings exist.
        const lang = coerceUiLanguage(
          s.uiLanguage || readStoredUiLanguage()
        )
        if (lang !== i18n.language) {
          void changeUiLanguage(lang)
        }
        pref = coerceColorScheme(s.colorScheme)
        syncTheme()
      })
      .catch(() => {
        syncTheme()
      })
    void getApi()
      .app.getInfo()
      .then((info) => {
        setAppVersion(info.version)
      })
      .catch(() => undefined)

    const handleUpdateState = (s: {
      status: string
      currentVersion: string
      latestVersion?: string
      message?: string
    }): void => {
      if (s.status === 'available' && s.latestVersion) {
        setUpdateBanner({
          latest: s.latestVersion,
          current: s.currentVersion
        })
        if (!promptedUpdate.current) {
          promptedUpdate.current = true
          toast.info(
            t('settings.updateAvailableToast', {
              version: s.latestVersion
            }),
            8000
          )
        }
      } else if (s.status === 'downloaded' && s.latestVersion) {
        setUpdateBanner({
          latest: s.latestVersion,
          current: s.currentVersion,
          downloaded: true
        })
        if (!promptedUpdate.current) {
          promptedUpdate.current = true
          toast.success(t('settings.updateDownloadedToast'), 8000)
        }
      }
    }

    void getApi()
      .updates.status()
      .then(handleUpdateState)
      .catch(() => undefined)
    const unsubUpdate =
      getApi().updates.onState?.(handleUpdateState) ?? (() => undefined)

    // Web SPA: desktop electron-updater is skipped — probe npm for newer CLI package
    if (isWebRuntime()) {
      void getApi()
        .updates.checkNpm()
        .then((r) => {
          if (!r.updateAvailable || !r.latestVersion) return
          setUpdateBanner({
            latest: r.latestVersion,
            current: r.currentVersion || '—',
            webNpm: true
          })
          if (!promptedUpdate.current) {
            promptedUpdate.current = true
            toast.info(
              t('settings.npmUpdateAvailable', {
                version: r.latestVersion
              }),
              8000
            )
          }
        })
        .catch(() => undefined)
    }

    // cover system-pref sync path once on mount
    onSystemSchemeChange(pref, syncTheme)
    const unwatch = watchSystemColorScheme(() => {
      /* v8 ignore next — system event rare in unit tests */
      onSystemSchemeChange(pref, syncTheme)
    })
    return () => {
      unwatch()
      unsubUpdate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only
  }, [])

  const chatOk = aiStatus?.chat?.available ?? aiStatus?.available ?? false
  const imageCh = aiStatus?.image
  const videoCh = aiStatus?.video
  const onlineLabel = t('common.onlineShort')
  const offlineLabel = t('common.offlineShort')
  // Sidebar title follows the active chat LLM (not always “Grok CLI”).
  const llmPreset = coerceLlmProviderPreset(
    aiStatus?.llmProvider,
    aiStatus?.baseUrl ?? ''
  )
  const llmDef = getLlmPresetDef(llmPreset)
  const llmTitle = llmPresetTitle(
    !llmDef,
    llmDef ? t(`settings.llmPreset.${llmDef.labelKey}`) : '',
    t('settings.llmPreset.custom')
  )
  const llmStatusLine = chatOk
    ? t('ai.providerOnline', { name: llmTitle })
    : t('ai.providerOffline', { name: llmTitle })

  const openYsk = (): void => {
    void getApi()
      .shell.openExternal(YSK_HOME)
      .catch(() => {
        window.open(YSK_HOME, '_blank', 'noopener,noreferrer')
      })
  }

  const sidebarBody = (
    <>
      {/* Top-left: App icon + product name + desktop rail collapse */}
      <div
        className={[
          'border-b border-ink-800/85',
          railCollapsed ? 'px-3.5 py-3.5 md:px-2 md:py-3' : 'px-3.5 py-3.5'
        ].join(' ')}
      >
        <div
          className={[
            'flex items-start gap-2.5',
            railCollapsed ? 'md:flex-col md:items-center md:gap-2' : ''
          ].join(' ')}
        >
          <button
            type="button"
            onClick={openYsk}
            className="mt-0.5 shrink-0 rounded-xl transition hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint-400/50 md:mt-0"
            title="YSK Limited"
            aria-label="YSK Limited"
          >
            <img
              src={appIcon}
              alt="InstantDrama Magician"
              width={38}
              height={38}
              className="h-9 w-9 rounded-xl object-contain shadow-theme-sm"
              draggable={false}
            />
          </button>
          <div
            className={[
              'min-w-0 flex-1',
              railCollapsed ? 'md:hidden' : ''
            ].join(' ')}
          >
            <div className="ysk-gradient-text text-base font-extrabold tracking-tight">
              {t('app.name')}
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-400">
              {t('app.tagline')}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {appVersion ? (
                <p className="font-mono text-[10px] text-ink-500">
                  v{appVersion}
                </p>
              ) : null}
              {isWebRuntime() ? (
                <span className="rounded-full bg-violet-950/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-violet-200 ring-1 ring-violet-700/50">
                  Web
                </span>
              ) : null}
            </div>
          </div>
          {/* Desktop rail collapse / expand toggle */}
          <button
            type="button"
            data-testid="sidebar-rail-toggle"
            data-tour="sidebar-collapse"
            className={[
              'hidden shrink-0 items-center justify-center rounded-lg border transition md:inline-flex',
              railCollapsed
                ? 'h-8 w-10 border-mint-500/40 bg-ink-950/90 text-mint-200 shadow-glow-mint hover:border-mint-400 hover:bg-mint-950/50'
                : 'h-8 w-8 border-ink-700/85 bg-ink-950/75 text-ink-300 hover:border-mint-400/50 hover:bg-ink-900 hover:text-mint-200'
            ].join(' ')}
            onClick={() => setRailCollapsed((prev) => !prev)}
            title={t('nav.toggleSidebar')}
            aria-label={t('nav.toggleSidebar')}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="h-4 w-4"
              aria-hidden
            >
              <rect
                x="2.5"
                y="3.5"
                width="15"
                height="13"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M7.5 3.5v13"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d={
                  railCollapsed
                    ? 'M10.5 7.5 13.5 10l-3 2.5'
                    : 'M13.5 7.5 10.5 10l3 2.5'
                }
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          {/* Mobile drawer close */}
          <button
            type="button"
            className="shrink-0 rounded-full p-2 text-ink-400 hover:bg-ink-800 hover:text-ink-100 md:hidden"
            onClick={() => setNavOpen(false)}
            aria-label={t('common.close')}
          >
            <span className="block text-lg leading-none" aria-hidden>
              ×
            </span>
          </button>
        </div>
        <div className="ysk-gradient-bar mt-3 h-[2px] w-full rounded-full opacity-95 shadow-[0_0_10px_rgba(0,254,217,0.3)]" />

        {/* Active Story Context Switcher */}
        {stories.length > 0 ? (
          <div
            className={['mt-3', railCollapsed ? 'md:hidden' : ''].join(' ')}
            data-tour="active-story-switcher"
          >
            <label className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.12em] text-ink-500">
              <span>{t('nav.activeStory')}</span>
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-mint-400 shadow-[0_0_6px_rgba(0,254,217,0.8)]" />
            </label>
            <select
              aria-label={t('nav.activeStory')}
              value={activeStoryId ?? ''}
              onChange={(e) => setActiveStoryId(e.target.value || null)}
              className="h-8 w-full cursor-pointer truncate rounded-full border border-ink-700/80 bg-ink-950/85 px-3 text-xs font-medium text-ink-100 focus:border-mint-400/70 focus:outline-none"
            >
              {stories.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.title}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <button
          type="button"
          data-testid="sidebar-cmdk-btn"
          onClick={() => setCmdPaletteOpen(true)}
          title={t('cmdk.triggerTooltip', {
            defaultValue: '快速搜尋與指令面板 (⌘K)'
          })}
          className={[
            'mt-2.5 flex w-full items-center justify-between rounded-xl border border-ink-700/80 bg-ink-950/70 px-3 py-1.5 text-xs text-ink-300 transition hover:border-mint-400/50 hover:text-ink-50',
            railCollapsed ? 'md:mx-auto md:h-9 md:w-9 md:justify-center md:px-0' : ''
          ].join(' ')}
        >
          <span className="flex items-center gap-2 truncate">
            <span className="text-mint-300">🔍</span>
            <span className={railCollapsed ? 'md:hidden' : 'truncate'}>
              {t('cmdk.sidebarTrigger', { defaultValue: '快速跳轉 / 指令…' })}
            </span>
          </span>
          <kbd
            className={[
              'rounded border border-ink-700 bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] text-ink-400',
              railCollapsed ? 'md:hidden' : ''
            ].join(' ')}
          >
            ⌘K
          </kbd>
        </button>
      </div>

      <nav
        className="flex flex-1 flex-col gap-3.5 overflow-y-auto p-3"
        aria-label={t('nav.main')}
        data-tour="sidebar-nav"
      >
        {navGroups.map((group) => (
          <div key={group.groupKey} className="flex flex-col gap-1">
            <p
              className={[
                'px-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-500',
                railCollapsed ? 'md:hidden' : ''
              ].join(' ')}
            >
              {t(`nav.group.${group.groupKey}`)}
            </p>
            {group.items.map((item) =>
              item.kind === 'timeline' ? (
                <TimelineViewNav key="timeline" collapsed={railCollapsed} />
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  data-tour={`nav-${item.key}`}
                  title={t(`nav.${item.key}`)}
                  className={({ isActive }) =>
                    [
                      'group/nav flex items-center gap-2.5 rounded-full px-3 py-2 text-sm font-medium transition-all',
                      'min-h-10 touch-manipulation',
                      railCollapsed ? 'md:mx-auto md:h-10 md:w-10 md:justify-center md:px-0' : '',
                      isActive
                        ? 'bg-gradient-to-r from-brand-950/95 to-mint-950/55 text-mint-200 ring-1 ring-mint-400/40 shadow-glow-fusion'
                        : 'text-ink-300 hover:bg-ink-800/75 hover:text-ink-50'
                    ].join(' ')
                  }
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-4 w-4 shrink-0 opacity-90 transition-transform group-hover/nav:scale-105"
                    aria-hidden
                  >
                    <path
                      d={NAV_ICON_PATHS[item.key]}
                      stroke="currentColor"
                      strokeWidth="1.55"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span className={railCollapsed ? 'md:hidden' : 'truncate'}>
                    {t(`nav.${item.key}`)}
                  </span>
                </NavLink>
              )
            )}
          </div>
        ))}
      </nav>

      <div
        className={[
          'space-y-2.5 border-t border-ink-800/85 p-3.5 text-xs',
          railCollapsed ? 'md:hidden' : ''
        ].join(' ')}
      >
        <div
          data-tour="ai-status"
          className={[
            'rounded-2xl border px-3 py-2.5 backdrop-blur-md transition-colors',
            chatOk
              ? 'border-mint-500/35 bg-mint-950/35 text-mint-100 shadow-glow-mint'
              : 'border-ink-700/85 bg-ink-950/75 text-ink-200'
          ].join(' ')}
        >
          <div className="font-semibold" title={aiStatus?.baseUrl ?? undefined}>
            {llmStatusLine}
          </div>
          {aiStatus?.model ? (
            <div className="mt-0.5 truncate font-mono text-[10px] opacity-70">
              {aiStatus.model}
            </div>
          ) : null}
          <ChannelLine
            label={t('ai.channelChat')}
            available={chatOk}
            onlineLabel={onlineLabel}
            offlineLabel={offlineLabel}
          />
          {imageCh != null && (
            <ChannelLine
              label={t('ai.channelImage')}
              available={imageCh.available}
              detail={providerTitle(imageCh.provider, 'same-as-llm', llmTitle)}
              onlineLabel={onlineLabel}
              offlineLabel={offlineLabel}
            />
          )}
          {videoCh != null && (
            <ChannelLine
              label={t('ai.channelVideo')}
              available={videoCh.available}
              detail={providerTitle(videoCh.provider, 'same-as-llm', llmTitle)}
              onlineLabel={onlineLabel}
              offlineLabel={offlineLabel}
            />
          )}
          {degraded && (
            <div className="mt-1 text-[10px] text-amber-200/90">
              {t('ai.lastStub')}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            void getApi()
              .shell.openExternal(CREATOR_LINKTREE)
              .catch(() => {
                window.open(CREATOR_LINKTREE, '_blank', 'noopener,noreferrer')
              })
          }}
          className="group flex w-full flex-col gap-0.5 rounded-2xl border border-brand-500/30 bg-brand-950/40 px-3 py-2 text-left transition hover:border-mint-400/50 hover:bg-brand-950/70"
          title={CREATOR_LINKTREE}
        >
          <span className="text-[10px] font-semibold text-mint-200 group-hover:text-mint-100">
            ☕ {t('creator.sidebarDonate')}
          </span>
          <span className="text-[9px] leading-snug text-ink-400 group-hover:text-ink-300">
            {t('creator.supportBlurb')}
          </span>
        </button>
        <button
          type="button"
          onClick={openYsk}
          className="group flex w-full items-center gap-2 rounded-full border border-ink-800/85 bg-ink-950/65 px-3 py-1.5 text-left transition hover:border-mint-400/40 hover:bg-brand-950/50"
          title={YSK_HOME}
        >
          <img
            src={yskLogo}
            alt=""
            width={18}
            height={18}
            className="h-[18px] w-[18px] shrink-0 object-contain opacity-90"
            draggable={false}
            aria-hidden
          />
          <span className="min-w-0 truncate text-[10px] leading-snug text-ink-400 group-hover:text-mint-300">
            {t('app.poweredBy')}
          </span>
        </button>
      </div>
    </>
  )

  return (
    <div className="flex h-[100dvh] max-h-[100dvh] overflow-hidden bg-ink-950 text-ink-50">
      {/* Mobile dimmer when drawer open */}
      {navOpen ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs md:hidden"
          aria-label={t('common.close')}
          onClick={() => setNavOpen(false)}
        />
      ) : null}

      {/* Sidebar: drawer on mobile, fixed or collapsible icon-rail on md+ */}
      <aside
        id="app-sidebar"
        data-tour="sidebar"
        className={[
          'flex w-[min(16.5rem,88vw)] shrink-0 flex-col border-r border-ink-800/85 bg-ink-900/90 shadow-theme-sm backdrop-blur-xl',
          'fixed inset-y-0 left-0 z-50 transition-all duration-200 ease-out',
          'md:relative md:z-20 md:translate-x-0',
          railCollapsed ? 'md:w-[4.5rem]' : 'md:w-64',
          navOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        ].join(' ')}
        aria-hidden={!navOpen ? undefined : undefined}
      >
        {sidebarBody}
      </aside>

      <main className="idm-studio-aurora relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Mobile top bar */}
        <div className="flex shrink-0 items-center gap-2 border-b border-ink-800 bg-ink-900/95 px-3 py-2.5 md:hidden">
          <button
            type="button"
            className="inline-flex h-11 min-w-11 items-center justify-center rounded-lg border border-ink-700 bg-ink-950 text-ink-100 touch-manipulation hover:bg-ink-800"
            onClick={() => setNavOpen(true)}
            aria-label={t('nav.openMenu')}
            aria-expanded={navOpen}
            aria-controls="app-sidebar"
          >
            <span className="flex flex-col gap-1" aria-hidden>
              <span className="block h-0.5 w-5 rounded bg-current" />
              <span className="block h-0.5 w-5 rounded bg-current" />
              <span className="block h-0.5 w-5 rounded bg-current" />
            </span>
          </button>
          <img
            src={appIcon}
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 shrink-0 rounded-lg object-contain"
            draggable={false}
            aria-hidden
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-brand-200">
              {t('app.name')}
            </div>
          </div>
          {isWebRuntime() ? (
            <span className="shrink-0 rounded-full bg-violet-950/80 px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide text-violet-200 ring-1 ring-violet-700/50">
              Web
            </span>
          ) : null}
        </div>
        {updateBanner ? (
          <div
            className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-brand-500/40 bg-brand-950/90 px-4 py-2 text-sm text-brand-50"
            role="status"
          >
            <p className="min-w-0 flex-1 text-xs leading-snug sm:text-sm">
              {updateBanner.downloaded
                ? t('settings.updateDownloadedBanner', {
                    version: updateBanner.latest
                  })
                : t('settings.updateAvailableBanner', {
                    latest: updateBanner.latest,
                    current: updateBanner.current
                  })}
            </p>
            <div className="flex shrink-0 flex-wrap gap-2">
              {updateBanner.webNpm ? (
                <button
                  type="button"
                  className="rounded-lg bg-brand-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-brand-500"
                  onClick={() => {
                    void getApi()
                      .updates.openReleasePage(updateBanner.latest)
                      .catch(() => {
                        window.open(
                          `https://github.com/yanshekki/instant-drama-magician/releases/tag/v${updateBanner.latest.replace(/^v/, '')}`,
                          '_blank',
                          'noopener,noreferrer'
                        )
                      })
                  }}
                >
                  {t('settings.openReleasePage')}
                </button>
              ) : !updateBanner.downloaded ? (
                <button
                  type="button"
                  className="rounded-lg bg-brand-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-brand-500"
                  onClick={() => {
                    void getApi()
                      .updates.download()
                      .then((s) => {
                        if (s.status === 'downloaded') {
                          setUpdateBanner({
                            latest: s.latestVersion || updateBanner.latest,
                            current: s.currentVersion,
                            downloaded: true
                          })
                          toast.success(t('settings.updateDownloadedToast'))
                        }
                      })
                      .catch(() => toast.error(t('settings.updateDownloadFail')))
                  }}
                >
                  {t('settings.downloadUpdate')}
                </button>
              ) : (
                <button
                  type="button"
                  className="rounded-lg bg-brand-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-brand-500"
                  onClick={() => {
                    void getApi()
                      .updates.install()
                      .then((r) => {
                        if (!r.ok) {
                          toast.error(
                            formatUserError(
                              r.message || t('settings.updateInstallFail'),
                              t
                            )
                          )
                        }
                      })
                      .catch(() => toast.error(t('settings.updateInstallFail')))
                  }}
                >
                  {t('settings.installUpdate')}
                </button>
              )}
              <button
                type="button"
                className="rounded-lg border border-brand-400/40 px-2.5 py-1 text-[11px] text-brand-100 hover:bg-brand-900"
                onClick={() => navigate('/settings')}
              >
                {t('settings.openUpdateSettings')}
              </button>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-[11px] text-brand-200/80 hover:text-white"
                onClick={() => setUpdateBanner(null)}
                aria-label={t('common.close')}
              >
                ×
              </button>
            </div>
          </div>
        ) : null}
        <Outlet />
        <AiJobHud />
        <AiDraftModal />
        {/* Video UX: MediaGenHost only. VideoPrepHost unmounted (legacy tests only). */}
        <MediaGenHost />
        <CommandPalette
          open={cmdPaletteOpen}
          onClose={() => setCmdPaletteOpen(false)}
          onOpenCopilot={() => setGlobalCopilotOpen(true)}
        />
        <DirectorCopilotDrawer
          open={globalCopilotOpen}
          storyId={activeStoryId}
          onClose={() => setGlobalCopilotOpen(false)}
          onApplied={(sid) => {
            setActiveStoryId(sid)
            navigate('/storyboard')
          }}
        />
      </main>
    </div>
  )
}
