import { describe, expect, it, vi, afterEach } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'

let desktopCap = true
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'en' } })
}))
vi.mock('../lib/webCapability', () => ({
  canUse: () => desktopCap
}))

import { ExportFinalDialog } from './ExportFinalDialog'

describe('ExportFinalDialog', () => {
  afterEach(() => cleanup())

  it('returns null when closed', () => {
    const { container } = render(
      <ExportFinalDialog
        open={false}
        onCancel={() => undefined}
        onConfirm={() => undefined}
      />
    )
    expect(container.firstChild).toBeNull()
  })

  it('renders fields, quick packs, LUT/grain/subtitle selectors, and confirms options', () => {
    ;(window as unknown as { electronAPI?: unknown }).electronAPI = {}
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    try {
      render(
        <ExportFinalDialog
          open
          initial={{ exportProfile: 'fast', bgmVolume: 0.3 }}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      )
      expect(screen.getByText('export.dialogTitle')).toBeTruthy()

      // Quick packs (9:16 + 16:9)
      fireEvent.click(screen.getByText('export.quickPack916'))
      fireEvent.click(screen.getByText('export.quickPack169'))

      const selects = document.querySelectorAll('select')
      fireEvent.change(selects[0]!, { target: { value: 'balanced' } })
      fireEvent.change(selects[1]!, { target: { value: '9:16' } })
      fireEvent.change(selects[2]!, { target: { value: 'cyberpunk' } })
      fireEvent.change(selects[3]!, { target: { value: 'classic-35mm' } })
      fireEvent.change(selects[4]!, { target: { value: 'comic' } })

      const checks = document.querySelectorAll('input[type="checkbox"]')
      checks.forEach((c) => fireEvent.click(c))

      const numbers = document.querySelectorAll('input[type="number"]')
      fireEvent.change(numbers[0]!, { target: { value: '0.5' } })
      fireEvent.change(numbers[1]!, { target: { value: '' } })

      fireEvent.click(screen.getByText('common.cancel'))
      expect(onCancel).toHaveBeenCalled()

      fireEvent.click(screen.getByText('export.confirmExport'))
      expect(onConfirm).toHaveBeenCalledWith(
        expect.objectContaining({
          bgmVolume: 0.5,
          colorLut: 'cyberpunk',
          filmGrain: 'classic-35mm'
        })
      )
    } finally {
      delete (window as unknown as { electronAPI?: unknown }).electronAPI
    }
  })

  it('shows busy state', () => {
    render(
      <ExportFinalDialog
        open
        busy
        onCancel={() => undefined}
        onConfirm={() => undefined}
      />
    )
    expect(screen.getByText('common.exporting')).toBeTruthy()
  })
})
