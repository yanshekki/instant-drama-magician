import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'zh-HK' } })
}))

import { GoogleUltraSetupCard } from './GoogleUltraSetupCard'

describe('GoogleUltraSetupCard', () => {
  afterEach(() => cleanup())

  it('renders both tracks, badges, and fires all action callbacks', () => {
    const onOpenAiStudio = vi.fn()
    const onOpenCreditsPortal = vi.fn()
    const onApplyAllChannels = vi.fn()
    const onInstallAgySkill = vi.fn()
    const onOpenAgyDocs = vi.fn()

    const { rerender } = render(
      <GoogleUltraSetupCard
        apiKey=""
        busy={false}
        status={null}
        onOpenAiStudio={onOpenAiStudio}
        onOpenCreditsPortal={onOpenCreditsPortal}
        onApplyAllChannels={onApplyAllChannels}
        onInstallAgySkill={onInstallAgySkill}
        onOpenAgyDocs={onOpenAgyDocs}
      />
    )
    expect(screen.getByText('settings.googleUltraPillSafe')).toBeTruthy()
    expect(screen.getByText('settings.googleUltraSkillNotInstalledBadge')).toBeTruthy()

    fireEvent.click(screen.getByText('settings.googleUltraOpenAiStudioBtn'))
    expect(onOpenAiStudio).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('settings.googleUltraOpenProgramBtn'))
    expect(onOpenCreditsPortal).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('settings.googleUltraInstallSkillBtn'))
    expect(onInstallAgySkill).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('settings.googleUltraOpenAgyDocsBtn'))
    expect(onOpenAgyDocs).toHaveBeenCalledTimes(1)

    // Detected Antigravity without skill yet
    rerender(
      <GoogleUltraSetupCard
        apiKey="AIzaSyTest123"
        busy={false}
        status={{ agyAppInstalled: true, agySkillInstalled: false }}
        onOpenAiStudio={onOpenAiStudio}
        onOpenCreditsPortal={onOpenCreditsPortal}
        onApplyAllChannels={onApplyAllChannels}
        onInstallAgySkill={onInstallAgySkill}
        onOpenAgyDocs={onOpenAgyDocs}
      />
    )
    expect(screen.getByText('settings.googleUltraAgyDetectedBadge')).toBeTruthy()
    fireEvent.click(screen.getByText('settings.googleUltraApplyAllBtn'))
    expect(onApplyAllChannels).toHaveBeenCalledTimes(1)

    // Both key + skill ready
    rerender(
      <GoogleUltraSetupCard
        apiKey="AIzaSyTest123"
        busy={false}
        status={{ agyPath: '/usr/local/bin/agy', agySkillInstalled: true }}
        onOpenAiStudio={onOpenAiStudio}
        onOpenCreditsPortal={onOpenCreditsPortal}
        onApplyAllChannels={onApplyAllChannels}
        onInstallAgySkill={onInstallAgySkill}
        onOpenAgyDocs={onOpenAgyDocs}
      />
    )
    expect(screen.getByText('settings.googleUltraPillReady')).toBeTruthy()
    expect(screen.getByText('settings.googleUltraSkillInstalledBadge')).toBeTruthy()
    expect(screen.getByText('settings.googleUltraUpdateSkillBtn')).toBeTruthy()
  })
})
