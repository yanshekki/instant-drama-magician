# Testing guide

## Layers

| Layer | What | How |
|-------|------|-----|
| **Contract** | Channels, i18n keys, import paths | `src/contract/*`, `channelInvoke.matrix` |
| **Domain** | Pure logic | Sibling `foo.test.ts` |
| **Application** | Services / pipeline | Sibling tests + mocks |
| **Handlers** | IPC register* modules | `handlerTestUtils` + mock services |
| **CLI** | Commands | Mock `runProcess` / fs |
| **UI pages** | Large React pages | Smoke only; logic in hooks/domain |

## Recent focus areas (2.1.0)

| Area | Tests (examples) |
|------|------------------|
| Studio Pro Cinema Suite (`v2.1.0`) | `cinemaRig.test.ts`, `colorGrading.test.ts`, `pacingAndSfx.test.ts`, `pitchDeckHtml.test.ts`, `CinemaRigModal.test.tsx`, `CinemaLutStrip.test.tsx`, `PacingCurvePanel.test.tsx`, `AnimaticScreeningModal.test.tsx`, `PitchDeckModal.test.tsx` |
| 3-in-1 Director Workspace & Copilot | `StoryboardPage.test.tsx`, `TimelineViewNav.test.tsx`, `timelinePagePref.test.ts`, `directorCopilot.test.ts`, `DirectorCopilotDrawer.test.tsx`, `commandPalette.test.ts`, `CommandPalette.test.tsx`, `storyReadiness.test.ts`, `StoryBentoHud.test.tsx` |
| Multi-Take Vault & Voice Bank TTS | `clipTakes.test.ts`, `TakeCompareModal.test.tsx`, `characterVoice.test.ts`, `TtsProvider.test.ts`, `CharacterVoiceCard.test.tsx`, `ExportFinalDialog.test.tsx` |
| Multi-Provider Cloud AI Adapters | `cloudImageAdapters.test.ts`, `CloudAsyncVideoProvider.test.ts`, `openaiCompatible.test.ts`, `providerEndpoints.test.ts` |
| Director desk (condition tracks) | `timelineLanes.test.ts`, `compiledTimelinePrompt.test.ts`, `timelineWorkflowExport.test.ts`, `timelineGraph.test.ts`, `useTimelineV2Studio.test.tsx`, `TimelineV2Page.test.tsx`, `KonvaTimeline.test.tsx` |
| Spatial shot-stage | `spatialRef.test.ts`, `spatialPackage.test.ts`, `spatialPlayblast.test.ts`, `spatialMesh.test.ts`, `spatial.test.ts`, `TimelineShotStage.test.tsx`, `TimelineSpatialPanel.test.tsx` |
| Story chapters + plot focus | `ChapterService.test.ts`, `ChapterCastService.test.ts`, `chapters.test.ts`, `plotFocus.test.ts`, `storyChapterPrompt.test.ts`, `StoryChaptersTab.test.tsx`, `PlotContextPicker.test.tsx`, `StoriesPage.test.tsx` |
| Key art desk | `KeyArtPage.test.tsx`, `KeyArtService.test.ts`, `keyArt.test.ts`, `keyArtShotTypes.test.ts`, `keyArtMakeMethods.test.ts`, `keyArtShotImages.test.ts` |
| Comics studio | `ComicsPage.test.tsx`, `ComicService.test.ts`, `comics.test.ts`, `comicPageLayouts.test.ts`, `comicPageFormat.test.ts`, `comicPageVideos.test.ts` |
| OS completion notifications | `desktopNotify.test.ts`, `notifyDesktop.test.ts`, `showDesktopNotification.test.ts`, `SettingsPage.test.tsx` |
| Gateway real Node start | `GrokGatewayService.test.ts` |
| No stub video success | `CompositeVideoProvider.test.ts`, `VideoPrepHost.test.tsx` |
| Localized director seals | `mediaGenVideoPolishUser.test.ts`, `PromptCatalog.test.ts` (no leftover SPEECH/HARD/IDENTITY lock jargon) |
| Continuity still titles | `mediaGenSectionTitleI18n.test.ts`, `timelineMediaGen.test.ts`, `MediaGenPrepModal.test.tsx` |
| Video confirm step | `mediaGen.test.ts`, `videoPrep.test.ts` |
| Recipe picker selected card | `PromptTemplateContext.test.tsx` |
| Identity lock + multi-vision fill | `advancedIdentity.test.ts`, `identityCollageLayout.test.ts`, `characters/aiFill.test.ts`, `profileFillMissing.test.ts` |
| Chain-end last frame + headless still | `clipContinuityContext.test.ts`, `videoPrep/confirm.test.ts`, `ensureTimelineClipStill.test.ts`, `VideoStep.test.ts` |
| gctoac clip voices | `grokVideoVoices.test.ts`, `GrokHttpVideoProvider.test.ts`, `settings.test.ts` |
| Ten-locale PromptCatalog | `PromptCatalog.test.ts` (every non-en key ≠ English; ja/fr sheet, geometry, costume-swap samples; no HK colloquial) |
| Visual field kits | `fieldKit.test.ts`, `characterAppearanceKit.test.ts`, `FieldKitBuilder.test.tsx`, `AppearanceKitBuilder.test.tsx`, library page smokes on Characters / Scenes / Props / Actions / Costumes / Stories |
| Character photo book | `characterPhotoBook.test.ts`, `photoBook.test.ts`, `PhotoBookAlbumBar.test.tsx`, `CharactersPage.test.tsx`, `LocalMediaVideo.test.tsx` |
| Camera / shot templates | `introVideoTemplates.test.ts`, `IntroTemplatePicker.test.tsx`, `startIntroMediaGen.test.ts`, `ImageOptionPicker.test.tsx` |

```bash
npx vitest run src/runtime/handlers/mediaGen.test.ts \
  src/presentation/components/MediaGenHost.test.tsx \
  src/domain/timelineMediaGen.test.ts \
  src/application/video/writeClipContinuityStill.test.ts
```

## Alignment gate

```bash
npm run test:align
# or
node scripts/check-test-alignment.mjs
```

Every scannable module under `domain`, `application`, `runtime/handlers`, `cli`,
`infrastructure`, `lib`, `presentation/hooks|lib` must have a sibling
`*.test.ts(x)` **or** sit on the allowlist in `scripts/check-test-alignment.mjs`.

## Handler unit pattern

```ts
import { describe, expect, it, vi } from 'vitest'
import { makeHandlerContext, invokeRegistered } from '../../test/handlerTestUtils'
import { registerCharactersCrud } from './crud'

describe('characters crud handlers', () => {
  it('lists globally', async () => {
    const list = vi.fn(async () => [{ id: '1', name: 'A' }])
    const ctx = makeHandlerContext({
      characters: () => ({ list, listForStory: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() }) as never
    })
    registerCharactersCrud(ctx)
    const handlers = (ctx as { handlers: Map<string, unknown> }).handlers
    const rows = await invokeRegistered(handlers, 'characters:list')
    expect(list).toHaveBeenCalled()
    expect(rows).toEqual([{ id: '1', name: 'A' }])
  })
})
```

## Coverage & CI gates (`v2.1.0`)

**Hard CI gate (`vitest.config.ts`):** **lines ≥ 99.0%**, **statements ≥ 99.0%** (currently **99.01%** across **458** test suites; functions **95.75%**, branches **90.61%**). Pure type modules (`electron-api.ts`, `*.d.ts`, prisma client, locales) and designated large page shells covered by component tests are listed in `vitest.config.ts` `coverage.exclude`.

| Command | Scope |
|---------|--------|
| `npm run test:coverage` | Full (src + electron + server, minus excluded shells/types) |
| `npm run test:coverage:core` | domain / application / infrastructure / runtime / cli / lib |

## CI

`npm run ci` runs: `test:align` → `check-prisma-file-url.mjs` → `check-sqlite-schema-drift.mjs` → `locales:verify` (`2,792` keys × 10 locales) → `locales:frontend` → `typecheck` → `test:ci`.
(On Node 25/26+, prefix with `NODE_OPTIONS="--no-experimental-webstorage" npm run ci`.)
