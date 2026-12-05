/**
 * AI9-style Composer Assist Bar (M1 + M2):
 *  - M1: Ordered `@Image1..N` role-bound chips + 1-click "Insert all @Image jobs"
 *  - M2: `/` Slash Helper popover (Camera moves, Colour palettes, Voice & listener-still tags),
 *        which also opens automatically when the user types a trailing `/query` in the prompt.
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  buildOneJobPerRefBlock,
  extractTrailingSlashQuery,
  filterSlashHelpers,
  formatRefTagInstruction,
  insertHelperIntoPrompt,
  pickSlashInsertText,
  type ComposerRefTag,
  type SlashHelperCategory,
  type SlashHelperItem
} from '../../domain/composerHelpers'

interface ComposerAssistBarProps {
  promptValue: string
  onPromptChange: (next: string) => void
  refTags: ComposerRefTag[]
  mode: 'image' | 'video'
  locale?: string
  disabled?: boolean
}

const CATEGORIES: Array<{ id: SlashHelperCategory | 'all'; key: string }> = [
  { id: 'all', key: 'composer.catAll' },
  { id: 'camera', key: 'composer.catCamera' },
  { id: 'palette', key: 'composer.catPalette' },
  { id: 'voice', key: 'composer.catVoice' }
]

export function ComposerAssistBar({
  promptValue,
  onPromptChange,
  refTags,
  mode,
  locale,
  disabled = false
}: ComposerAssistBarProps): JSX.Element {
  const { t } = useTranslation()
  const [slashOpen, setSlashOpen] = useState(false)
  const [category, setCategory] = useState<SlashHelperCategory | 'all'>('all')
  const [search, setSearch] = useState('')

  const trailingSlash = extractTrailingSlashQuery(promptValue)
  const menuVisible = !disabled && (slashOpen || trailingSlash !== null)
  const activeQuery = trailingSlash !== null ? trailingSlash : search

  const items = filterSlashHelpers({
    query: activeQuery,
    category,
    mode
  })

  const handleInsertRef = (tag: ComposerRefTag): void => {
    const line = formatRefTagInstruction(tag, locale)
    onPromptChange(insertHelperIntoPrompt(promptValue, line))
  }

  const handleInsertAllRefs = (): void => {
    const block = buildOneJobPerRefBlock(refTags, locale)
    onPromptChange(insertHelperIntoPrompt(promptValue, block))
  }

  const handlePickSlash = (item: SlashHelperItem): void => {
    const phrase = pickSlashInsertText(item, locale)
    onPromptChange(insertHelperIntoPrompt(promptValue, phrase))
    setSlashOpen(false)
    setSearch('')
  }

  return (
    <div
      data-testid="composer-assist-bar"
      data-tour="composer-assist"
      className="relative mb-2 rounded-2xl border border-ink-800/90 bg-ink-950/75 p-2.5 backdrop-blur-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* M1: @Image1..N role-bound reference chips */}
        <div
          className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"
          data-tour="composer-ref-tags"
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-ink-500">
            @
          </span>
          {refTags.length > 0 ? (
            <>
              {refTags.map((rt) => (
                <button
                  key={rt.sectionId}
                  type="button"
                  disabled={disabled}
                  data-testid={`composer-ref-chip-${rt.refNumber}`}
                  onClick={() => handleInsertRef(rt)}
                  title={formatRefTagInstruction(rt, locale)}
                  className="inline-flex items-center gap-1 rounded-full border border-mint-400/35 bg-mint-950/35 px-2.5 py-0.5 text-[11px] font-medium text-mint-200 transition hover:border-mint-400 hover:bg-mint-900/50 disabled:opacity-40"
                >
                  <span className="font-mono font-bold text-mint-300">
                    {rt.tag}
                  </span>
                  <span className="max-w-[7rem] truncate text-ink-200">
                    {rt.title}
                  </span>
                  <span className="rounded-full bg-ink-900/90 px-1.5 text-[9px] text-ink-400">
                    {t(`composer.role.${rt.role}`)}
                  </span>
                </button>
              ))}
              {refTags.length > 1 ? (
                <button
                  type="button"
                  disabled={disabled}
                  data-testid="composer-insert-all-refs"
                  onClick={handleInsertAllRefs}
                  className="rounded-full border border-brand-500/40 bg-brand-950/50 px-2.5 py-0.5 text-[10px] font-semibold text-brand-200 transition hover:border-mint-400/50 hover:text-mint-200 disabled:opacity-40"
                >
                  + {t('composer.insertAllRefs')}
                </button>
              ) : null}
            </>
          ) : (
            <span className="text-[11px] text-ink-500">
              {t('composer.noRefChips')}
            </span>
          )}
        </div>

        {/* M2: `/` Slash Helper Menu Trigger */}
        <button
          type="button"
          disabled={disabled}
          data-testid="composer-slash-toggle"
          data-tour="composer-slash-menu"
          aria-expanded={menuVisible}
          onClick={() => setSlashOpen((prev) => !prev)}
          className={[
            'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition disabled:opacity-40',
            menuVisible
              ? 'border-mint-400/65 bg-mint-950/60 text-mint-200 shadow-glow-fusion'
              : 'border-ink-700/80 bg-ink-900/85 text-ink-200 hover:border-mint-400/50 hover:text-mint-200'
          ].join(' ')}
        >
          <span className="font-mono font-bold text-mint-300">/</span>
          <span>{t('composer.slashTrigger')}</span>
        </button>
      </div>

      {/* Floating Slash Helper Palette */}
      {menuVisible ? (
        <div
          role="region"
          aria-label={t('composer.slashMenuAria')}
          data-testid="composer-slash-popover"
          className="mt-2.5 rounded-2xl border border-ink-700/85 bg-ink-900/95 p-2.5 shadow-theme-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`composer-cat-${c.id}`}
                  onClick={() => setCategory(c.id)}
                  className={[
                    'rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition',
                    category === c.id
                      ? 'idm-cta-fusion text-white'
                      : 'border border-ink-700/80 bg-ink-950/70 text-ink-300 hover:text-ink-50'
                  ].join(' ')}
                >
                  {t(c.key)}
                </button>
              ))}
            </div>
            <input
              type="text"
              data-testid="composer-slash-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('composer.slashSearchPlaceholder')}
              className="h-7 w-40 rounded-full border border-ink-700/80 bg-ink-950 px-2.5 text-[11px] text-ink-100 placeholder:text-ink-500 focus:border-mint-400/70 focus:outline-none"
            />
          </div>

          <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`composer-slash-item-${item.id}`}
                onClick={() => handlePickSlash(item)}
                className="flex flex-col items-start gap-0.5 rounded-xl border border-ink-800/90 bg-ink-950/75 px-2.5 py-1.5 text-left transition hover:border-mint-400/50 hover:bg-ink-900"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-ink-100">
                    {t(item.labelKey)}
                  </span>
                  <span className="font-mono text-[10px] text-mint-300">
                    {item.trigger}
                  </span>
                </div>
                <span className="line-clamp-1 text-[10px] text-ink-400">
                  {pickSlashInsertText(item, locale)}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
