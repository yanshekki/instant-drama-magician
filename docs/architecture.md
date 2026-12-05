# Architecture — InstantDrama Magician

> **Language:** [English](./architecture.md) · [中文](./architecture-ZH.md)

Version **2.1.0**. Presentation → Application → Domain → Infrastructure, with a **shared handler runtime** used by Electron, Web, and CLI.

## Layers

```text
Presentation (React pages / CLI / browser UI)
        │
        ▼
  IPC  |  HTTP POST /api/invoke  |  instant-drama invoke
        │
        ▼
  registerAllHandlers + HandlerHost   ← single source of truth (195 channels)
        │
        ▼
  Application services (Generation, Timeline, Export, Backup, …)
        │
        ▼
  Domain (pure TS: prompts, snap, layout, legal, providers, …)
        │
        ▼
  Infrastructure (Prisma/SQLite, AI HTTP, FFmpeg, settings, media, gateway, updater)
```

Media in the desktop app is served via privileged scheme **`idm-media://`** (range requests for video).

Same runtime, three desks — timeline board, comic page, key-art still:

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="../src/assets/screen/7.png" alt="Timeline pipeline" width="100%">
    </td>
    <td width="50%" valign="top">
      <img src="../src/assets/screen/10.png" alt="Comics finished page" width="100%">
    </td>
  </tr>
</table>

## Shared runtime

| Entry | Path | Notes |
|-------|------|--------|
| Electron | `electron/main/ipc.ts` → handlers | `userData` under Electron paths |
| CLI local | `src/cli` + `createRuntime` | `IDM_DATA_DIR` (default `OS app data root (same as desktop)`) |
| Web / server | `server/index.ts` + `EmbeddedWebServer` | Same handlers; SPA from `out/renderer` |

Channel catalog: `src/runtime/channelManifest.ts` (**195** unique ids).

Notable media & director surfaces:

| Surface | Role |
|---------|------|
| `mediaGen:*` | Unified materials → multi-vision polish → still (library + timeline refine). Payload `introTemplateId` / stored `cameraTemplateId` for single-shot kinds |
| `videoPrep:*` | Still → confirm video (timeline-clip, character-photoshoot-clip) |
| `stories:directorCopilot` | `⌘J` AI Director Copilot: script-to-episode breakdown (`mode: 'breakdown'`) and batch shot script doctor (`mode: 'revise'`) |
| `timeline:listTakes` · `selectTake` · `deleteTake` | Non-destructive Multi-Take Vault (`<entryId>_takes.json`) + Side-by-Side A/B Compare |
| `media:previewTts` | Instant Character Voice Bank sample synthesis across System OS / OpenAI / ElevenLabs / Fish Audio / MiniMax Speech-02 |
| Studio Pro domain (`v2.1.0`) | Pure TS optical camera rig (`cinemaRig.ts`), 8 cinema LUTs + 35mm grain (`colorGrading.ts`), Golden 3s tension & 16-bit PCM WAV SFX (`pacingAndSfx.ts`), Pitch Deck HTML (`pitchDeckHtml.ts`) |
| `characters:renderPhotoBook` | Stitch one photo-book album (`slideshow` / `ai-clips` / `concatOnly`) |
| `costumes:appendTryOnStill` | Dual-write try-on still into costume multi-gallery |
| Timeline advanced | End-frame continuity stills; prev keyframe edit base; refine via MediaGen |

Opt-in generation flags (defaults = current behaviour; no new channels):

- `continuityMode`: `storyboard` (default) or `chain-end` (previous end-frame wins; Generate All is sequential)
- `motionPriority`: `default` or `action` (bound action plates always polish; action mode raises them above scene/prop)
- `advancedIdentity` / `identityCollage`: auto-pick gallery stills for multi-vision polish; optional FFmpeg collage for the 1-image edits API
- `lookPackId`: `follow-asset` · `identity-lock` · `continuous-clip` · `key-art` · `comic`
- `generateAudio` / `preserveClipAudio` / `grokVideoVoice`: native clip audio when the provider supports it (Seedance `with_audio`; gctoac 1.7+ `voices[]` → `reference_to_video`, leaving first-frame lock). Export may keep clip audio. Grok ignores `last_frame`; chain-end last-frame lock is Seedance.

Pass the same fields on `mediaGen:extract` / `generateImage` payloads or Settings. `channels describe` shows `argsHint`.

## Desktop pages

| Route | Page |
|-------|------|
| `/` | Stories (chapters + plot beats) |
| `/characters` | Characters (+ SoulMD Hub, reference sheets, photo-book albums) |
| `/costumes` | Costumes (try-on dual-write multi-gallery) |
| `/scenes` | Scenes |
| `/props` | Props |
| `/actions` | Actions (motion-direction boards) |
| `/comics` | Comics studio |
| `/key-art` | Key art desk |
| `/storyboard` | **Storyboard Grid (default Director Workspace view)**: cinema shot cards, optical camera rig, animatic screening room, LUT strip, tension curve & SFX, pitch deck, A/B take vault |
| `/timeline-v2` | **Flow Graph**: media pool, compiled prompt, staged board, multi-lane track |
| `/timeline` | **Classic Track**: condition lanes + Advanced prep |
| `/audit` | Activity log |
| `/settings` | Settings |

Asset AI fill can inject plot via `suggestFromStory` + `segmentKeys` (`chapter:<id>` / `beat:<id>`; empty = entire story, chapters first). Same payload on CLI.

## Generation pipeline

```text
Chapters → Cast (generateCast) → Beats → Characters / Scenes / Props / Actions
  → Timeline → Video (6|10s) → Export
```

- Full run: `generation:run`
- Retry failures only: video step
- Cancel: `generation:cancel`
- Advanced prep: cast lock → stills → video queue

## Image prompt locks (PromptCatalog)

Character sheets, location plates, prop plates, action boards, costume swap, and atmosphere swap assemble lock and layout sentences from **PromptCatalog** in the UI language — the same policy as comic pages (`comic.*`) and art-medium lines (`art.*`). **Every catalog key is native in all ten locales** (non-English tables must not equal English). Packs (`outputLock`, sex locks, hard-rule fallbacks) follow the same locale; Hong Kong written Chinese is the source register. Geometry (panel counts, variant ids, `galleryLabel`) stays in TypeScript. Builders such as `buildCharacterSheetImagePrompt(..., locale?)` default to `zh-HK`. Production UI goes through `mediaGen:extract` and passes `payload.locale` (no extra prompt IPC channel; total runtime catalog is **195**). English `ArtStyleDef.promptBlock` and variant `layout` strings remain only so leftover queued prompts can be rewritten into the UI language. Camera still/director templates in `introVideoTemplates.ts` stay zh-HK / en until a later catalog move.

## Data paths (Linux)

| Mode | Path |
|------|------|
| Packaged Electron | `~/.config/instant-drama-magician/` |
| Dev (`!app.isPackaged`) | `~/.config/instant-drama-magician-dev/` |
| CLI / server | `IDM_DATA_DIR` |

## Related

- [cli.md](./cli.md) · [self-host.md](./self-host.md) · [video-providers.md](./video-providers.md) · [testing.md](./testing.md)
