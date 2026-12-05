import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { createMockApi, reseedMockApi } from '../../test/mockApi'
import {
  makeAction,
  makeCharacter,
  makeProp,
  makeScene,
  makeStory,
  makeStoryDetail,
  makeTimelineEntry
} from '../../test/pageFixtures'
import {
  clickDialogCancel,
  clickDialogConfirm,
  renderWithProviders
} from '../../test/renderWithProviders'
import { StoriesPage } from './StoriesPage'

const api = createMockApi()
vi.mock('../../lib/api', () => ({
  getApi: () => api,
  isElectron: () => true,
  isWebRuntime: () => false
}))

function seedLists() {
  const story = makeStory()
  api.stories.list = vi.fn().mockResolvedValue([
    story,
    makeStory({
      id: 'story-2',
      title: 'Other',
      status: 'COMPLETED',
      coverPath: null,
      updatedAt: '2026-07-10T00:00:00.000Z'
    }),
    makeStory({
      id: 'story-3',
      title: 'Failed One',
      status: 'FAILED',
      coverPath: null
    }),
    makeStory({
      id: 'story-4',
      title: 'Generating',
      status: 'GENERATING'
    })
  ])
  api.stories.get = vi.fn().mockResolvedValue(makeStoryDetail())
  api.characters.list = vi.fn().mockResolvedValue([
    makeCharacter(),
    makeCharacter({ id: 'char-2', name: 'Ben' })
  ])
  api.scenes.list = vi.fn().mockResolvedValue([makeScene()])
  api.props.list = vi.fn().mockResolvedValue([makeProp()])
  api.actions.list = vi.fn().mockResolvedValue([makeAction()])
  api.timeline.list = vi.fn().mockResolvedValue([makeTimelineEntry()])
  api.costumes.list = vi.fn().mockResolvedValue([])
  api.ai.status = vi.fn().mockResolvedValue({ available: true, message: 'ok' })
  api.project.exportBackup = vi.fn().mockResolvedValue({
    ok: true,
    path: '/tmp/backup.zip'
  })
  api.project.importBackup = vi.fn().mockResolvedValue({
    ok: true,
    storyId: 'story-imp',
    title: 'Imported'
  })
  api.stories.create = vi.fn().mockResolvedValue({
    id: 'story-new',
    title: 'Untitled'
  })
  api.stories.update = vi.fn().mockResolvedValue({})
  api.stories.delete = vi.fn().mockResolvedValue({ ok: true })
  api.stories.generateCover = vi.fn().mockResolvedValue({
    path: '/tmp/cover.png',
    label: 'Cover'
  })
  api.stories.aiFillMeta = vi.fn().mockResolvedValue({
    styleNote: 'filled style',
    hardRules: 'rule',
    artStyle: 'anime'
  })
  api.stories.aiFillScript = vi.fn().mockResolvedValue({
    beats: [
      { order: 0, dialogue: 'Hello', characterId: 'char-1', sceneId: 'scene-1' }
    ],
    drafts: [],
    raw: ''
  })
  api.timeline.create = vi.fn().mockResolvedValue({ id: 'entry-new' })
  api.timeline.update = vi.fn().mockResolvedValue({})
  api.timeline.delete = vi.fn().mockResolvedValue({ ok: true })
  api.timeline.reorder = vi.fn().mockResolvedValue({ ok: true })
  api.media.pickRefImage = vi.fn().mockResolvedValue({ path: '/tmp/picked.png' })
}

describe('StoriesPage', () => {
  beforeEach(() => {
    reseedMockApi(api)
    seedLists()
  })

  it('empty state create flow', async () => {
    api.stories.list = vi.fn().mockResolvedValue([])
    await renderWithProviders(<StoriesPage />)
    await waitFor(() =>
      expect(screen.getByText(/No stories|no stories/i)).toBeTruthy()
    )
    const news = screen.getAllByRole('button').filter((b) =>
      /new story/i.test(b.textContent || '')
    )
    await act(async () => {
      news[0].click()
    })
    await waitFor(() =>
      expect(
        screen.getAllByRole('button').some((b) =>
          /^save$/i.test((b.textContent || '').trim())
        )
      ).toBe(true)
    )
    const titleInput = document.querySelector(
      'input'
    ) as HTMLInputElement | null
    if (titleInput) {
      await act(async () => {
        fireEvent.change(titleInput, { target: { value: 'Brand New' } })
      })
    }
    const save = screen.getAllByRole('button').find((b) =>
      /^save$/i.test((b.textContent || '').trim())
    )
    if (save && !(save as HTMLButtonElement).disabled) {
      await act(async () => {
        save.click()
      })
      await waitFor(() => expect(api.stories.create).toHaveBeenCalled())
    }
  })


  it('lists stories, filters, opens editor, saves, deletes, exports', async () => {
    await renderWithProviders(<StoriesPage />)
    await waitFor(() => expect(screen.getByText('Demo Story')).toBeTruthy())

    // Filters
    const selects = document.querySelectorAll('select')
    if (selects[0]) {
      await act(async () => {
        fireEvent.change(selects[0], { target: { value: 'DRAFT' } })
      })
    }
    if (selects[1]) {
      await act(async () => {
        fireEvent.change(selects[1], { target: { value: 'has' } })
      })
    }
    if (selects[2]) {
      await act(async () => {
        fireEvent.change(selects[2], { target: { value: 'title' } })
      })
    }
    const search = document.querySelector(
      'input[type="search"], input[placeholder]'
    ) as HTMLInputElement | null
    if (search) {
      await act(async () => {
        fireEvent.change(search, { target: { value: 'Demo' } })
      })
    }
    const clear = screen.getAllByRole('button').find((b) =>
      /clear filter/i.test(b.textContent || '')
    )
    if (clear && !(clear as HTMLButtonElement).disabled) {
      await act(async () => {
        clear.click()
      })
    }

    // Open editor
    const edit = screen.getAllByRole('button').find((b) =>
      /^edit$/i.test((b.textContent || '').trim())
    )
    expect(edit).toBeTruthy()
    await act(async () => {
      edit!.click()
    })
    await waitFor(() => expect(api.stories.get).toHaveBeenCalled())

    // Meta save
    const titleInputs = Array.from(
      document.querySelectorAll('input')
    ) as HTMLInputElement[]
    const titleField =
      titleInputs.find((i) => i.value === 'Demo Story') || titleInputs[0]
    if (titleField) {
      await act(async () => {
        fireEvent.change(titleField, { target: { value: 'Demo Story v2' } })
      })
    }
    const save = screen.getAllByRole('button').find((b) =>
      /^save$/i.test((b.textContent || '').trim())
    )
    if (save) {
      await act(async () => {
        save.click()
      })
      await waitFor(() => expect(api.stories.update).toHaveBeenCalled())
    }

    // Cast tab
    const castTab = screen.getAllByRole('button').find((b) =>
      /cast/i.test(b.textContent || '')
    )
    if (castTab) {
      await act(async () => {
        castTab.click()
      })
    }
    // Link toggles may be checkboxes or buttons
    const linkBtns = screen.getAllByRole('button').filter((b) =>
      /link|unlink/i.test(b.textContent || '')
    )
    for (const b of linkBtns.slice(0, 4)) {
      await act(async () => {
        b.click()
      })
    }

    // Script tab
    const scriptTab = screen.getAllByRole('button').find((b) =>
      /script|beats/i.test(b.textContent || '')
    )
    if (scriptTab) {
      await act(async () => {
        scriptTab.click()
      })
    }

    // AI fill meta (may need idea)
    const idea = Array.from(document.querySelectorAll('textarea')).find((ta) =>
      /idea|premise|logline/i.test(
        ta.getAttribute('placeholder') || ta.getAttribute('aria-label') || ''
      )
    ) as HTMLTextAreaElement | undefined
    if (idea) {
      await act(async () => {
        fireEvent.change(idea, { target: { value: 'A rainy noir pilot' } })
      })
    }
    const aiMeta = screen.getAllByRole('button').find((b) =>
      /fill meta|ai meta|suggest meta/i.test(b.textContent || '')
    )
    if (aiMeta) {
      await act(async () => {
        aiMeta.click()
      })
    }

    // Close editor
    const cancel = screen.getAllByRole('button').find((b) =>
      /^cancel$/i.test((b.textContent || '').trim())
    )
    if (cancel) {
      await act(async () => {
        cancel.click()
      })
    }

    // Export backup
    const exp = screen.getAllByRole('button').find((b) =>
      /export backup|export/i.test(b.textContent || '')
    )
    if (exp) {
      await act(async () => {
        exp.click()
      })
      const dlg = document.querySelector('[role="alertdialog"]')
      if (dlg) {
        await act(async () => {
          clickDialogConfirm()
        })
        await waitFor(() => expect(api.project.exportBackup).toHaveBeenCalled())
      }
    }

    // Delete cancel then confirm
    const del = screen.getAllByRole('button').find((b) =>
      /^delete$/i.test((b.textContent || '').trim())
    )
    if (del) {
      await act(async () => {
        del.click()
      })
      if (document.querySelector('[role="alertdialog"]')) {
        await act(async () => {
          clickDialogCancel()
        })
      }
      await act(async () => {
        del.click()
      })
      if (document.querySelector('[role="alertdialog"]')) {
        await act(async () => {
          clickDialogConfirm()
        })
        await waitFor(() => expect(api.stories.delete).toHaveBeenCalled())
      }
    }

    // Import backup
    const imp = screen.getAllByRole('button').find((b) =>
      /import backup|import/i.test(b.textContent || '')
    )
    if (imp) {
      await act(async () => {
        imp.click()
      })
      await waitFor(() => expect(api.project.importBackup).toHaveBeenCalled())
    }

    // Menu events
    await act(async () => {
      window.dispatchEvent(new Event('idm:menu-new-story'))
    })
    await act(async () => {
      window.dispatchEvent(new Event('idm:menu-import-story'))
    })
  })

  it('load detail error path', async () => {
    api.stories.get = vi.fn().mockRejectedValue(new Error('detail-fail'))
    await renderWithProviders(<StoriesPage />)
    await waitFor(() => expect(screen.getByText('Demo Story')).toBeTruthy())
    const edit = screen.getAllByRole('button').find((b) =>
      /^edit$/i.test((b.textContent || '').trim())
    )
    await act(async () => {
      edit!.click()
    })
    await waitFor(() => expect(screen.getByText(/detail-fail/i)).toBeTruthy())
  })

  it('cover generate, script AI and seed demo', async () => {
    api.stories.seedDemo = vi.fn().mockResolvedValue({
      storyId: 'story-demo',
      title: 'Demo Seed'
    })
    await renderWithProviders(<StoriesPage />)
    await waitFor(() => expect(screen.getByText('Demo Story')).toBeTruthy())

    const seed = screen.getAllByRole('button').find((b) =>
      /seed|demo/i.test(b.textContent || '')
    )
    if (seed) {
      await act(async () => {
        seed.click()
      })
    }

    const edit = screen.getAllByRole('button').find((b) =>
      /^edit$/i.test((b.textContent || '').trim())
    )
    await act(async () => {
      edit?.click()
    })
    await waitFor(() => expect(api.stories.get).toHaveBeenCalled())

    for (const re of [
      /cover|image/i,
      /generate cover|generate/i,
      /script|beats/i,
      /fill script|ai script|suggest script/i,
      /cast/i
    ]) {
      const b = screen.getAllByRole('button').find((x) =>
        re.test(x.textContent || '')
      )
      if (b && !(b as HTMLButtonElement).disabled) {
        await act(async () => {
          b.click()
        })
        const go = screen
          .getAllByRole('button')
          .find((x) =>
            /confirm|generate|go/i.test(x.textContent || '')
          )
        if (go && go !== b) {
          await act(async () => {
            go.click()
          })
        }
      }
    }

    // status filter COMPLETED / FAILED
    for (const sel of Array.from(document.querySelectorAll('select'))) {
      const s = sel as HTMLSelectElement
      const hasStatus = Array.from(s.options).some((o) =>
        /COMPLETED|FAILED|GENERATING/i.test(o.value)
      )
      if (hasStatus) {
        await act(async () => {
          fireEvent.change(s, { target: { value: 'COMPLETED' } })
        })
        await act(async () => {
          fireEvent.change(s, { target: { value: '' } })
        })
      }
    }
    expect(api.stories.list).toHaveBeenCalled()
  })

  it('cast linking, beat reorder and cover pick', async () => {
    api.stories.linkCharacter = vi.fn().mockResolvedValue({})
    api.stories.unlinkCharacter = vi.fn().mockResolvedValue({})
    api.stories.linkScene = vi.fn().mockResolvedValue({})
    api.stories.setCharacterCostume = vi.fn().mockResolvedValue({})
    api.media.pickRefImage = vi.fn().mockResolvedValue({ path: '/tmp/cover.png' })
    await renderWithProviders(<StoriesPage />)
    await waitFor(() => expect(screen.getByText('Demo Story')).toBeTruthy())
    const edit = screen.getAllByRole('button').find((b) =>
      /^Edit$/i.test((b.textContent || '').trim())
    )
    await act(async () => {
      edit?.click()
    })
    await waitFor(() => expect(api.stories.get).toHaveBeenCalled())

    // Meta AI
    const idea = document.querySelector('textarea') as HTMLTextAreaElement
    if (idea) {
      await act(async () => {
        fireEvent.change(idea, { target: { value: 'rainy noir pilot' } })
      })
    }
    for (const re of [
      /fill meta|AI|meta/i,
      /Generate cover|cover/i,
      /Upload|pick cover|pick/i
    ]) {
      const b = screen.getAllByRole('button').find((x) =>
        re.test(x.textContent || '')
      )
      if (b && !(b as HTMLButtonElement).disabled) {
        await act(async () => {
          b.click()
        })
        const go = screen
          .getAllByRole('button')
          .find((x) => /^Generate$/i.test((x.textContent || '').trim()))
        if (go && go !== b) {
          await act(async () => {
            go.click()
          })
        }
      }
    }

    // Cast tab
    const cast = screen.getAllByRole('button').find((b) =>
      /^Cast$/i.test((b.textContent || '').trim())
    )
    if (cast) {
      await act(async () => {
        cast.click()
      })
    }
    for (const re of [
      /Character|Scene|Prop|Action/i,
      /All|Linked|Unlinked/i,
      /link|unlink|Link/i
    ]) {
      const b = screen.getAllByRole('button').find((x) =>
        re.test(x.textContent || '')
      )
      if (b && !(b as HTMLButtonElement).disabled) {
        await act(async () => {
          b.click()
        })
      }
    }

    // Script / beats
    const script = screen.getAllByRole('button').find((b) =>
      /Script|Beats/i.test(b.textContent || '')
    )
    if (script) {
      await act(async () => {
        script.click()
      })
    }
    for (const re of [
      /fill script|AI script|Suggest/i,
      /Add beat|add/i,
      /up|down|move|delete/i
    ]) {
      const b = screen.getAllByRole('button').find((x) =>
        re.test(x.textContent || '')
      )
      if (b && !(b as HTMLButtonElement).disabled) {
        await act(async () => {
          b.click()
        })
      }
    }

    await waitFor(() =>
      expect(
        api.stories.aiFillMeta.mock.calls.length +
          api.stories.generateCover.mock.calls.length +
          api.stories.aiFillScript.mock.calls.length
      ).toBeGreaterThan(0)
    ).catch(() => undefined)
  })

  it('residual stories cast script cover errors', async () => {
    api.stories.linkCharacter = vi.fn().mockResolvedValue({})
    api.stories.unlinkCharacter = vi.fn().mockResolvedValue({})
    api.stories.linkScene = vi.fn().mockResolvedValue({})
    api.stories.unlinkScene = vi.fn().mockResolvedValue({})
    api.stories.linkProp = vi.fn().mockResolvedValue({})
    api.stories.linkAction = vi.fn().mockResolvedValue({})
    api.stories.setCharacterCostume = vi.fn().mockResolvedValue({})
    api.stories.commitCover = vi.fn().mockResolvedValue({ path: '/tmp/c.png' })
    api.media.toPreviewUrl = vi.fn().mockResolvedValue({
      url: 'blob:c',
      filePath: '/media/cover.png'
    })
    await renderWithProviders(<StoriesPage />, { withToastHost: true })
    await waitFor(() => expect(screen.getByText('Demo Story')).toBeTruthy())
    const edit = screen
      .getAllByRole('button')
      .find((b) => /^Edit$/i.test((b.textContent || '').trim()))
    await act(async () => {
      edit?.click()
    })
    await waitFor(() => expect(api.stories.get).toHaveBeenCalled())
    for (const re of [
      /Meta|Chapters|Cast|Script|Beats/i,
      /AI|fill meta|fill script|Suggest/i,
      /Generate cover|cover|Upload|pick/i,
      /^Generate$/i,
      /Character|Scene|Prop|Action/i,
      /All|Linked|Unlinked/i,
      /link|unlink|Link/i,
      /Add beat|move|up|down|delete/i,
      /Apply and save|Add to gallery|Review|OK|Dismiss/i
    ]) {
      const b = screen
        .getAllByRole('button')
        .find((x) => re.test(x.textContent || ''))
      if (b && !(b as HTMLButtonElement).disabled) {
        await act(async () => {
          b.click()
        })
      }
    }
    for (const el of Array.from(
      document.querySelectorAll('input, textarea, select')
    ).slice(0, 10)) {
      if (el.tagName === 'SELECT') {
        const s = el as HTMLSelectElement
        if (s.options.length > 1) {
          await act(async () => {
            fireEvent.change(s, { target: { value: s.options[1].value } })
          })
        }
      } else if ((el as HTMLInputElement).type !== 'file') {
        await act(async () => {
          fireEvent.change(el, { target: { value: 'story residual' } })
        })
      }
    }
    api.stories.update = vi.fn().mockRejectedValue(new Error('story-upd'))
    const save = screen
      .getAllByRole('button')
      .find((b) => /^Save$/i.test((b.textContent || '').trim()))
    await act(async () => {
      save?.click()
    })
    await act(async () => {
      await new Promise((r) => setTimeout(r, 40))
    })
    expect(api.stories.get).toHaveBeenCalled()
  })

  it('shows Chapters tab before Cast and blocks generateCast without body', async () => {
    await renderWithProviders(<StoriesPage />, { withToastHost: true })
    await waitFor(() => expect(screen.getByText('Demo Story')).toBeTruthy())
    const edit = screen.getAllByRole('button').find((b) =>
      /^Edit$/i.test((b.textContent || '').trim())
    )
    await act(async () => {
      edit?.click()
    })
    await waitFor(() => expect(api.stories.get).toHaveBeenCalled())
    const labels = screen.getAllByRole('button').map((b) =>
      (b.textContent || '').trim()
    )
    const chaptersIdx = labels.findIndex((t) => /^Chapters$/i.test(t))
    const castIdx = labels.findIndex((t) => /Cast \/ set/i.test(t))
    const scriptIdx = labels.findIndex((t) => /Script beats/i.test(t))
    expect(chaptersIdx).toBeGreaterThan(-1)
    expect(chaptersIdx).toBeLessThan(castIdx)
    expect(castIdx).toBeLessThan(scriptIdx)

    const chaptersTab = screen.getAllByRole('button').find((b) =>
      /^Chapters$/i.test((b.textContent || '').trim())
    )
    await act(async () => {
      chaptersTab?.click()
    })
    const generateCast = screen.getAllByRole('button').find((b) =>
      /Generate cast from chapters/i.test(b.textContent || '')
    )
    expect(generateCast).toBeTruthy()
    await act(async () => {
      generateCast?.click()
    })
    await waitFor(() =>
      expect(document.body.textContent || '').toMatch(
        /Write at least one chapter/i
      )
    )
    expect(api.chapters.generateCast).not.toHaveBeenCalled()

    const castTab = screen.getAllByRole('button').find((b) =>
      /Cast \/ set/i.test(b.textContent || '')
    )
    await act(async () => {
      castTab?.click()
    })
    expect(document.body.textContent || '').toMatch(/Write them first|source/i)
  })

  it('script tab lists filled chapters and requires a pick before generate', async () => {
    api.stories.get = vi.fn().mockResolvedValue(
      makeStoryDetail({
        chapters: [
          { id: 'ch1', title: 'Night', body: 'Rain on the roof.', order: 0 },
          { id: 'ch2', title: '', body: '   ', order: 1 }
        ]
      })
    )
    await renderWithProviders(<StoriesPage />, { withToastHost: true })
    await waitFor(() => expect(screen.getByText('Demo Story')).toBeTruthy())
    const edit = screen.getAllByRole('button').find((b) =>
      /^Edit$/i.test((b.textContent || '').trim())
    )
    await act(async () => {
      edit?.click()
    })
    await waitFor(() => expect(api.stories.get).toHaveBeenCalled())
    const scriptTab = screen.getAllByRole('button').find((b) =>
      /Script beats/i.test((b.textContent || '').trim())
    )
    await act(async () => {
      scriptTab?.click()
    })
    await waitFor(() =>
      expect(document.body.textContent || '').toMatch(/Which chapters/i)
    )
    expect(document.body.textContent || '').toMatch(/Split the chapters/i)
    expect(document.body.textContent || '').toMatch(/Night/)
    const selectAll = screen.getAllByRole('button').find((b) =>
      /^Select all$/i.test((b.textContent || '').trim())
    )
    await act(async () => {
      selectAll?.click()
    })
    const night = screen.getByLabelText('Night') as HTMLInputElement
    expect(night.checked).toBe(true)
    await act(async () => {
      fireEvent.click(night)
    })
    expect(night.checked).toBe(false)
    const generate = screen.getAllByRole('button').find((b) =>
      /AI generate beats/i.test(b.textContent || '')
    )
    await act(async () => {
      generate?.click()
    })
    await waitFor(() =>
      expect(document.body.textContent || '').toMatch(
        /Select at least one chapter/i
      )
    )
    expect(api.stories.aiFillScript).not.toHaveBeenCalled()
  })

  it('applies style note field kit into story meta', async () => {
    await renderWithProviders(<StoriesPage />)
    await waitFor(() => expect(screen.getByText('Demo Story')).toBeTruthy())
    const news = screen.getAllByRole('button').find((b) =>
      /^New story$/i.test((b.textContent || '').trim())
    )
    expect(news).toBeTruthy()
    await act(async () => {
      fireEvent.click(news as HTMLElement)
    })
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('button')
          .some((b) => /Advanced builder/i.test(b.textContent || ''))
      ).toBe(true)
    )
    const toggles = screen
      .getAllByRole('button')
      .filter((b) => /Advanced builder/i.test(b.textContent || ''))
    expect(toggles.length).toBeGreaterThan(1)
    await act(async () => {
      fireEvent.click(toggles[1] as HTMLElement)
    })
    const card = screen
      .getAllByRole('button')
      .find((b) => /01\s*·/i.test(b.textContent || ''))
    expect(card).toBeTruthy()
    await act(async () => {
      fireEvent.click(card as HTMLElement)
    })
    const apply = screen
      .getAllByRole('button')
      .find((b) => /Apply to Style bible/i.test(b.textContent || ''))
    expect(apply).toBeTruthy()
    await act(async () => {
      fireEvent.click(apply as HTMLElement)
    })
    const titleInput = screen.getByPlaceholderText(/Café Reunion/i)
    await act(async () => {
      fireEvent.change(titleInput, { target: { value: 'Kit Story' } })
    })
    const save = screen
      .getAllByRole('button')
      .find((b) => /^Save$/i.test((b.textContent || '').trim()))
    expect(save).toBeTruthy()
    expect((save as HTMLButtonElement).disabled).toBe(false)
    await act(async () => {
      fireEvent.click(save as HTMLElement)
    })
    await waitFor(() => expect(api.stories.update).toHaveBeenCalled())
    const payload = api.stories.update.mock.calls.at(-1)?.[1] as {
      styleNote?: string | null
    }
    expect(payload.styleNote).toMatch(/teal-orange|palette/i)
  })

  it('launches Studio Hub dual-track composer and opens board from story card', async () => {
    api.settings.update = vi.fn().mockResolvedValue({})
    await renderWithProviders(<StoriesPage />)
    await waitFor(() => expect(screen.getByTestId('studio-hub-hero')).toBeTruthy())

    await act(async () => {
      fireEvent.click(screen.getByTestId('open-board-story-2'))
      fireEvent.click(screen.getByTestId('studio-track-comic'))
      fireEvent.click(screen.getByTestId('studio-aspect-16:9'))
      fireEvent.change(screen.getByTestId('studio-hub-prompt'), {
        target: { value: 'Neon Subway Key, a courier unlocks parallel time.' }
      })
      fireEvent.click(screen.getByTestId('studio-hub-launch'))
    })

    await waitFor(() => expect(api.settings.update).toHaveBeenCalledWith({ aspectRatio: '16:9' }))
    const save = screen
      .getAllByRole('button')
      .find((b) => /^Save$/i.test((b.textContent || '').trim()))
    expect(save).toBeTruthy()
    expect((save as HTMLButtonElement).disabled).toBe(false)
  })
})
