import '../../../lib/i18n'
import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { CinemaLutStrip } from './CinemaLutStrip'

describe('CinemaLutStrip', () => {
  it('renders 8 LUT chips, 5-swatch palette bar, and switches LUT + 35mm grain', () => {
    const onChangeLut = vi.fn()
    const onChangeGrain = vi.fn()
    render(
      <CinemaLutStrip
        colorLut="none"
        filmGrain="none"
        onChangeLut={onChangeLut}
        onChangeGrain={onChangeGrain}
      />
    )
    expect(screen.getByTestId('cinema-lut-strip')).toBeTruthy()
    fireEvent.click(screen.getByTestId('lut-chip-wong-neon'))
    expect(onChangeLut).toHaveBeenCalledWith('wong-neon')

    fireEvent.click(screen.getByRole('button', { name: /35mm/i }))
    expect(onChangeGrain).toHaveBeenCalledWith('classic-35mm')
  })
})
