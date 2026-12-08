/**
 * Google AI Ultra Zero-Risk Dual-Track Setup Card:
 * 1) Claim monthly Google AI Ultra Developer Credits ($40–$100/mo in AI Studio) &
 *    one-click sync across Gemini Chat + Nano Banana Image + Veo 3.1 Video.
 * 2) One-click install of the `instant-drama` Director Skill into Antigravity
 *    (`~/.gemini/config/skills/instant-drama/SKILL.md`) to use Ultra agent quota
 *    directly in Antigravity IDE / `agy` + `⌘J` Director Copilot.
 */
import { useTranslation } from 'react-i18next'
import { Button } from './ui'

export interface GoogleUltraStatusInfo {
  agyPath?: string | null
  agyAppInstalled?: boolean
  agySkillInstalled?: boolean
  agySkillPath?: string
}

export function GoogleUltraSetupCard({
  apiKey,
  busy,
  status,
  onOpenAiStudio,
  onOpenCreditsPortal,
  onApplyAllChannels,
  onInstallAgySkill,
  onOpenAgyDocs
}: {
  apiKey: string
  busy: boolean
  status: GoogleUltraStatusInfo | null
  onOpenAiStudio: () => void
  onOpenCreditsPortal: () => void
  onApplyAllChannels: () => void
  onInstallAgySkill: () => void
  onOpenAgyDocs: () => void
}): JSX.Element {
  const { t } = useTranslation()
  const hasKey = Boolean(apiKey.trim())
  const skillInstalled = Boolean(status?.agySkillInstalled)
  const agyDetected = Boolean(status?.agyPath || status?.agyAppInstalled)

  return (
    <div className="overflow-hidden rounded-xl border border-brand-800/45 bg-gradient-to-br from-brand-950/35 to-ink-950/70">
      <div className="px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink-50">
            {t('settings.googleUltraTitle')}
          </h3>
          <span
            className={[
              'inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1',
              hasKey && skillInstalled
                ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
                : 'bg-brand-500/15 text-brand-200 ring-brand-500/30'
            ].join(' ')}
          >
            {hasKey && skillInstalled
              ? t('settings.googleUltraPillReady')
              : t('settings.googleUltraPillSafe')}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-ink-300">
          {t('settings.googleUltraBlurb')}
        </p>
      </div>

      {/* Track 1: AI Studio Monthly Ultra Credits -> Chat + Imagen + Veo 3.1 */}
      <div className="space-y-2.5 border-t border-ink-800/60 px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-ink-100">
            {t('settings.googleUltraTrack1Title')}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-ink-400">
            {t('settings.googleUltraTrack1Hint')}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            className="!text-xs"
            onClick={onOpenAiStudio}
          >
            {t('settings.googleUltraOpenAiStudioBtn')}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            className="!text-xs"
            onClick={onOpenCreditsPortal}
          >
            {t('settings.googleUltraOpenProgramBtn')}
          </Button>
          <Button
            type="button"
            loading={busy}
            disabled={!hasKey || busy}
            className="!text-xs"
            onClick={onApplyAllChannels}
          >
            {t('settings.googleUltraApplyAllBtn')}
          </Button>
        </div>
      </div>

      {/* Track 2: Antigravity Director Skill & Subagent */}
      <div className="space-y-2.5 border-t border-ink-800/60 bg-ink-950/40 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-ink-100">
              {t('settings.googleUltraTrack2Title')}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-400">
              {t('settings.googleUltraTrack2Hint')}
            </p>
          </div>
          <span
            className={[
              'rounded-full px-2 py-0.5 text-[10px] font-medium ring-1',
              skillInstalled
                ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
                : agyDetected
                  ? 'bg-amber-500/15 text-amber-200 ring-amber-500/30'
                  : 'bg-ink-800 text-ink-300 ring-ink-700'
            ].join(' ')}
          >
            {skillInstalled
              ? t('settings.googleUltraSkillInstalledBadge')
              : agyDetected
                ? t('settings.googleUltraAgyDetectedBadge')
                : t('settings.googleUltraSkillNotInstalledBadge')}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={skillInstalled ? 'secondary' : 'primary'}
            loading={busy}
            className="!text-xs"
            onClick={onInstallAgySkill}
          >
            {skillInstalled
              ? t('settings.googleUltraUpdateSkillBtn')
              : t('settings.googleUltraInstallSkillBtn')}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            className="!text-xs"
            onClick={onOpenAgyDocs}
          >
            {t('settings.googleUltraOpenAgyDocsBtn')}
          </Button>
        </div>
      </div>
    </div>
  )
}
