import '../../../lib/i18n'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { CinemaRigModal } from './CinemaRigModal'

describe('CinemaRigModal', () => {
  it('selects motion, body, focal length, and aperture, saves rig, and supports clearing', () => {
    const onClose = vi.fn()
    const onSave = vi.fn()

    const { rerender } = render(
      <CinemaRigModal
        open={false}
        shotLabel="#01"
        onClose={onClose}
        onSave={onSave}
      />
    )
    expect(screen.queryByRole('dialog')).toBeNull()

    rerender(
      <CinemaRigModal
        open={true}
        shotLabel="#01"
        initialRig={{
          body: 'arri-alexa',
          focalMm: 35,
          aperture: 'f/2.0',
          motion: 'dolly-in'
        }}
        onClose={onClose}
        onSave={onSave}
      />
    )

    fireEvent.click(screen.getByTestId('rig-motion-crash-zoom'))
    fireEvent.click(screen.getByRole('button', { name: '85mm' }))
    fireEvent.click(screen.getByRole('button', { name: 'f/1.4' }))
    fireEvent.click(screen.getByRole('button', { name: /Kodak/i }))

    fireEvent.click(
      screen.getByRole('button', { name: /鎖定此鏡|Lock Shot Camera Rig/i })
    )
    expect(onSave).toHaveBeenCalledWith({
      body: 'kodak-35mm',
      focalMm: 85,
      aperture: 'f/1.4',
      motion: 'crash-zoom'
    })

    // Clear rig button
    fireEvent.click(screen.getByRole('button', { name: /清除機位|Clear/i }))
    expect(onSave).toHaveBeenCalledWith(null)
  })
})
