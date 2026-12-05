import { describe, expect, it, beforeEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { I18nextProvider } from 'react-i18next'
import i18n from 'i18next'
import { ensureTestI18n } from '../../../test/renderWithProviders'
import {
  isTimelinePath,
  TimelineViewNav,
  TimelineViewSwitch
} from './TimelineViewNav'

describe('TimelineViewNav', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('treats storyboard, board, and track routes as timeline', () => {
    expect(isTimelinePath('/storyboard')).toBe(true)
    expect(isTimelinePath('/timeline')).toBe(true)
    expect(isTimelinePath('/timeline-v2')).toBe(true)
    expect(isTimelinePath('/stories')).toBe(false)
  })

  it('renders 3-way grouped view chips (Storyboard · Board · Track)', async () => {
    await ensureTestI18n()
    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={['/storyboard']}>
          <TimelineViewNav />
          <TimelineViewSwitch />
        </MemoryRouter>
      </I18nextProvider>
    )
    expect(screen.getByTestId('nav-timeline-group')).toBeTruthy()
    expect(screen.getAllByText(/分鏡|Storyboard/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Track/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Board/i).length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByText(/Board/i)[0]!)
    fireEvent.click(screen.getAllByText(/Track/i)[0]!)
    fireEvent.click(screen.getAllByText(/分鏡|Storyboard/i)[0]!)
    fireEvent.click(screen.getAllByText(/Board/i)[1]!)
    fireEvent.click(screen.getAllByText(/Track/i)[1]!)
    fireEvent.click(screen.getAllByText(/分鏡|Storyboard/i)[1]!)
  })

  it('renders collapsed rail icon link in both active and inactive states', async () => {
    await ensureTestI18n()
    const { unmount } = render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={['/timeline']}>
          <TimelineViewNav collapsed />
        </MemoryRouter>
      </I18nextProvider>
    )
    expect(screen.getByTestId('nav-timeline-group').getAttribute('href')).toBe(
      '/timeline'
    )
    unmount()

    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter initialEntries={['/characters']}>
          <TimelineViewNav collapsed />
        </MemoryRouter>
      </I18nextProvider>
    )
    expect(screen.getByTestId('nav-timeline-group').getAttribute('href')).toBe(
      '/storyboard'
    )
  })
})
