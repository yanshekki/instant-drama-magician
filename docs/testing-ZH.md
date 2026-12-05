# 測試指南

> **語言：** [English](./testing.md) · [中文](./testing-ZH.md)

## 指令

```bash
npm test                 # 全部單元 + 契約測試
npm run test:integration # *.integration.test.ts
npm run test:coverage    # 覆蓋率 → coverage/
npm run test:ci          # CI 入口（coverage）
```

## 佈局

| 區域 | 位置 |
|------|------|
| Helpers | `src/test/`（mockPrisma、tempRuntime、renderWithProviders） |
| Domain | `src/domain/*.test.ts` |
| Services | `src/application/services/*.test.ts` |
| CLI | `src/cli/**/*.test.ts` |
| Runtime／契約 | `src/runtime/*`、`src/contract/*` |
| Presentation | `src/presentation/**/*.test.tsx`（happy-dom） |
| Electron | `electron/*.contract.test.ts` |

## 近期焦點（2.1.0）

| 區域 | 測試（示例） |
|------|----------------|
| Studio Pro 影視級套件（`v2.1.0`） | `cinemaRig.test.ts`、`colorGrading.test.ts`、`pacingAndSfx.test.ts`、`pitchDeckHtml.test.ts`、`CinemaRigModal.test.tsx`、`CinemaLutStrip.test.tsx`、`PacingCurvePanel.test.tsx`、`AnimaticScreeningModal.test.tsx`、`PitchDeckModal.test.tsx` |
| 三合一導演工作檯與 Copilot | `StoryboardPage.test.tsx`、`TimelineViewNav.test.tsx`、`timelinePagePref.test.ts`、`directorCopilot.test.ts`、`DirectorCopilotDrawer.test.tsx`、`commandPalette.test.ts`、`CommandPalette.test.tsx`、`storyReadiness.test.ts`、`StoryBentoHud.test.tsx` |
| 多版本片庫與角色聲線庫 TTS | `clipTakes.test.ts`、`TakeCompareModal.test.tsx`、`characterVoice.test.ts`、`TtsProvider.test.ts`、`CharacterVoiceCard.test.tsx`、`ExportFinalDialog.test.tsx` |
| 多供應商雲端 AI 適配器 | `cloudImageAdapters.test.ts`、`CloudAsyncVideoProvider.test.ts`、`openaiCompatible.test.ts`、`providerEndpoints.test.ts` |
| 導演臺（條件軌） | `timelineLanes.test.ts`、`compiledTimelinePrompt.test.ts`、`timelineWorkflowExport.test.ts`、`timelineGraph.test.ts`、`useTimelineV2Studio.test.tsx`、`TimelineV2Page.test.tsx`、`KonvaTimeline.test.tsx` |
| 走位台／空間交換包 | `spatialRef.test.ts`、`spatialPackage.test.ts`、`spatialPlayblast.test.ts`、`spatialMesh.test.ts`、`spatial.test.ts`、`TimelineShotStage.test.tsx`、`TimelineSpatialPanel.test.tsx` |
| 故事章節＋劇情焦點 | `ChapterService.test.ts`、`ChapterCastService.test.ts`、`chapters.test.ts`、`plotFocus.test.ts`、`storyChapterPrompt.test.ts`、`StoryChaptersTab.test.tsx`、`PlotContextPicker.test.tsx`、`StoriesPage.test.tsx` |
| 劇照檯 | `KeyArtPage.test.tsx`、`KeyArtService.test.ts`、`keyArt.test.ts`、`keyArtShotTypes.test.ts`、`keyArtMakeMethods.test.ts`、`keyArtShotImages.test.ts` |
| 漫畫工作室 | `ComicsPage.test.tsx`、`ComicService.test.ts`、`comics.test.ts`、`comicPageLayouts.test.ts`、`comicPageFormat.test.ts`、`comicPageVideos.test.ts` |
| 作業系統完成通知 | `desktopNotify.test.ts`、`notifyDesktop.test.ts`、`showDesktopNotification.test.ts`、`SettingsPage.test.tsx` |
| Gateway 以真正 Node 啟動 | `GrokGatewayService.test.ts` |
| 不再把 stub 當成功出片 | `CompositeVideoProvider.test.ts`、`VideoPrepHost.test.tsx` |
| 本地化導演密封 | `mediaGenVideoPolishUser.test.ts`、`PromptCatalog.test.ts` |
| 分鏡連續靜圖標題 | `mediaGenSectionTitleI18n.test.ts`、`timelineMediaGen.test.ts`、`MediaGenPrepModal.test.tsx` |
| 確認出片步驟 | `mediaGen.test.ts`、`videoPrep.test.ts` |
| 配方已選卡片 | `PromptTemplateContext.test.tsx` |
| 身份鎖定＋多圖填寫 | `advancedIdentity.test.ts`、`identityCollageLayout.test.ts`、`characters/aiFill.test.ts`、`profileFillMissing.test.ts` |
| 嚴格連續片尾＋無介面靜圖 | `clipContinuityContext.test.ts`、`videoPrep/confirm.test.ts`、`ensureTimelineClipStill.test.ts`、`VideoStep.test.ts` |
| gctoac 片段聲線 | `grokVideoVoices.test.ts`、`GrokHttpVideoProvider.test.ts`、`settings.test.ts` |
| 十語 PromptCatalog | `PromptCatalog.test.ts`（非英文鍵不得等於英文；抽樣 ja／fr 身份鎖、幾何鎖、換裝；禁粵語口語） |
| 視覺欄進階碼板 | `fieldKit.test.ts`、`characterAppearanceKit.test.ts`、`FieldKitBuilder.test.tsx`、`AppearanceKitBuilder.test.tsx`，以及角色／場景／道具／動作／服裝館／故事頁 smoke |
| 角色攝影集 | `characterPhotoBook.test.ts`、`photoBook.test.ts`、`PhotoBookAlbumBar.test.tsx`、`CharactersPage.test.tsx`、`LocalMediaVideo.test.tsx` |
| 鏡頭範本 | `introVideoTemplates.test.ts`、`IntroTemplatePicker.test.tsx`、`startIntroMediaGen.test.ts`、`ImageOptionPicker.test.tsx` |

```bash
npx vitest run src/runtime/handlers/mediaGen.test.ts \
  src/presentation/components/MediaGenHost.test.tsx \
  src/domain/timelineMediaGen.test.ts \
  src/application/video/writeClipContinuityStill.test.ts
```

## 標準

- 不打真實外網 AI  
- 檔案系統／SQLite 整合用暫存目錄  
- 服務單元測試 mock Prisma  
- 覆蓋率門檻在 `vitest.config.ts` 漸進提高  

## 覆蓋現況（`v2.1.0`）

| 指標 | 狀態 |
|------|------|
| 模組 companion 測試 | 生產模組 **100%**（`458` 個測試組件） |
| V8 行覆蓋／語句覆蓋 | **≥ 99.0% 硬門檻**（現達 **99.01%**；Functions **95.75%**、Branches **90.61%**） |
| Channel 註冊數 | **195/195** 契約 + 安全 invoke 矩陣 |
| 多語系對齊 | 10 語共 **2,792** 個鍵值（`missing=0`、`extra=0`） |

## Channel 對齊與本地 CI

`src/contract/channels.contract.test.ts` + `channelParity.test.ts` 確保 headless runtime 維持 **195** 個 IPC channel。  
`channelInvoke.matrix.test.ts` 對安全無參 channel 做 invoke，不應 `NOT_FOUND`。  
執行完整本地 CI：`npm run ci`（Node 25/26+ 請加 `NODE_OPTIONS="--no-experimental-webstorage" npm run ci`）。

## 相關

- 語系對齊：`npm run locales:verify`  
- [architecture-ZH.md](./architecture-ZH.md) · [cli-ZH.md](./cli-ZH.md)
