# CLI — `instant-drama` (InstantDrama Magician)

> **Language:** [English](./cli.md) · [中文](./cli-ZH.md)

Control the full app from the shell: local headless runtime or a running web server.  
For scripts, CI, and **OpenClaw / Hermes** agents.

## Install

### Global from npm (recommended)

```bash
npm install -g instant-drama-magician
instant-drama --help
instant-drama doctor --json
instant-drama update
instant-drama update install --yes   # npm install -g instant-drama-magician@latest
```

Requires **Node.js 20+**. Installs one command: **`instant-drama`**.  
CLI updates use the **npm registry**. Desktop installer updates use **GitHub Releases** (in-app Settings).  
Desktop `instant-drama build` / `instant-drama open` still need a full clone with Electron devDependencies.  
Skip CLI update probes: `IDM_SKIP_UPDATE=1`.

### From this repository

```bash
cd instant-drama-magician
npm install
npm link          # or: npm install -g .
instant-drama --help
instant-drama --help
```

Without global link:

```bash
npm run instant-drama -- doctor --json
npx tsx src/cli/bin.ts stories list --json
```

## Modes

| Mode | When | Behavior |
|------|------|----------|
| **local** | no URL / `--local` | Operate on `IDM_DATA_DIR` (default: OS app data root, same as desktop) |
| **remote** | `--url` / `IDM_URL` set | `POST {url}/api/invoke` + Bearer |

```bash
instant-drama --local --data-dir ./data doctor --json
instant-drama --local stories list --json
instant-drama server start --port 8787 --data-dir ./data
instant-drama --url http://127.0.0.1:8787 --token "$IDM_TOKEN" channels list --json
```

First-time local/server schema:

```bash
export IDM_DATA_DIR=./data
export DATABASE_URL="file:${IDM_DATA_DIR}/instant-drama.db"
npx prisma db push
```

## Global options

| Option | Meaning |
|--------|---------|
| `--json` | Single JSON on stdout |
| `--pretty` | Pretty JSON |
| `-q` / `--quiet` | Less stderr |
| `--url` | Remote base URL |
| `--token` | Bearer token |
| `--local` | Force local |
| `--data-dir` | Data directory |
| `-p` / `--profile` | Config profile |
| `-y` / `--yes` | Confirm destructive ops (`IDM_YES=1`) |

Env: `IDM_URL` `IDM_TOKEN` `IDM_AUTH_TOKEN` `IDM_DATA_DIR` `IDM_YES` `IDM_PROFILE` `IDM_JSON=1`  
Config file: `~/.config/idm/config.json`

## Desktop build / open (macOS · Ubuntu · Windows)

```bash
instant-drama build
instant-drama build --target dir --json
instant-drama build --target installer   # mac dmg · linux AppImage+deb · win nsis
instant-drama build --platform linux --target dir
instant-drama open
instant-drama open --build-if-missing
instant-drama open --dev
instant-drama launch
instant-drama desktop build|open
instant-drama app open|build
```

| Platform | dir artifact | installer |
|----------|--------------|-----------|
| Linux | `release/linux*-unpacked/instant-drama-magician` | `.AppImage`, `.deb` |
| macOS | `release/mac*/InstantDrama Magician.app` | `.dmg` |
| Windows | `release/win-unpacked/*.exe` | NSIS `.exe` |

Cross-build: mac installers need a Mac. Use `--force` only when you know the toolchain.

## Discovery & invoke

Electron, Web, and CLI share **`registerAllHandlers`** — **195** channels.

```bash
instant-drama doctor --json
instant-drama channels list
instant-drama channels list --filter stories --json
instant-drama channels describe stories:create
instant-drama tools schema --openai > tools.json
instant-drama invoke stories:list --json
instant-drama invoke stories:create '{"title":"Demo"}' --json
instant-drama invoke stories:get '["story-id"]' --json
```

## Domain sugar

```bash
instant-drama stories list|create|get|delete|seed-demo …
instant-drama settings get|set
instant-drama ai status|models|test-chat …
instant-drama app info
instant-drama characters list
instant-drama characters render-photo-book --args '[{"characterId":"C","mode":"slideshow"}]' --json
instant-drama chapters list --args '["S"]' --json
instant-drama scenes ai-fill --args '[{"storyId":"S","suggestFromStory":true,"segmentKeys":["chapter:…","beat:…"]}]' --json
instant-drama generation run <storyId> --json
instant-drama media check-ffmpeg --json
```

Namespaces include: `actions` `activity` `ai` `app` `chapters` `characters` `comics` `costumes` `desktopNotify` `diagnostics` `gateway` `generation` `keyArt` `media` `mediaGen` `project` `props` `scenes` `settings` `shell` `souls` `spatial` `stories` `support` `timeline` `updates` `videoPrep` `webServer`.

## Recent API surface (2.1.0)

Desktop, Web, and CLI share one registry. Prefer **domain sugar** or `invoke`.

**Studio Pro & Director Workspace (2.0.0–2.1.0)** add **five** channels — **195** total:
- `stories:directorCopilot` — `⌘J` AI Director Copilot (`mode: "breakdown"` for script-to-episode breakdown, `mode: "revise"` for batch shot revision)
- `media:previewTts` — synthesize a Character Voice Bank preview sample across System OS / OpenAI / ElevenLabs / Fish Audio / MiniMax Speech-02
- `timeline:listTakes`, `timeline:selectTake`, `timeline:deleteTake` — non-destructive Multi-Take Vault (`<entryId>_takes.json`) and A/B take pinning
- `media:exportFinal` accepts `colorLut` (`kodak-2383`, `teal-orange`, `cyberpunk`, `wong-neon`, `a24-mute`, `silver-noir`, `golden-hour`, `none`), `filmGrain` (`none`, `subtle`, `classic-35mm`), `subtitleStyle` (`classic`, `viral-9-16`, `comic`, `minimal`), `bakeShotSfx`, and `aspectOverride` (`keep`, `9:16`, `16:9`).

**1.8.0 field kits** add **no new channel**. The desktop advanced builder compiles into existing text columns. Selection IDs persist under `profileJson` on character / scene / prop / action create-or-update (`appearanceKit`, `costumeKit`, `voiceKit`, `mannerismKit`, `locationKit`, `setDressingKit`, `cameraKit`, `propLookKit`, `motionKit`, `hardRulesKit`). Costume-library look + story style / hard rules are apply-only (no kit bag). Image / video handlers still consume the assembled text. `channels describe characters:update` stays the contract.

**Character photo book** adds **one** channel (`characters:renderPhotoBook`). Stills use existing `mediaGen:*` (`kind=character-photoshoot`). GUI film uses `kind=character-photoshoot-clip` (same MediaGen video steps as intros: extract → polish director prompt → skip still → `videoPrep:confirm`), then `concatOnly` to stitch **the current album**. Clip extract uses that album’s stills as the pixel edit base (identity refs stay vision-only). Permanent albums live in `profileJson.photoBook.albums` (legacy top-level `shots` migrate into `album_default`; not identity `refGalleryJson`). GUI picks the camera template on the photo-book editor and can change it again in the MediaGen video shell. Timeline beats and key-art shots store `cameraTemplateId` the same way (`timeline:update` / `keyArt:updateShot`). MediaGen stills (`timeline-still`, `key-art`, `story-cover`, `character-photoshoot`) and video kinds accept payload `introTemplateId` on `mediaGen:extract`. CLI `ai-clips` still takes `introTemplateId`; optional `albumId` selects which album to stitch.

**Spatial package (1.11.4)** added **five** channels (`spatial:compileBeat`, `spatial:importPackage`, `spatial:attachRef`, `spatial:blenderStatus`, `spatial:generateMesh`). Clay / playblast stills lock blocking for storyboard stills, then existing I2V. Optional textured-plane glTF is a stage proxy, not beauty render. Blender is a CLI client — see [blender.md](./blender.md). Do not list every channel here; use `channels describe`.

**Ten-locale PromptCatalog** — sheet / plate / swap / geometry / quality locks and packs are native in all UI languages (Hong Kong written Chinese is the source register). `mediaGen:extract` passes `payload.locale`. No extra channel.

**Director desk (1.10.0)** adds **no new channel**. Timeline condition tracks compile refs into a live prompt, scope `generation.run` / clip prep to the work area, and export `idm-timeline-workflow` JSON from the desktop. Bindings still use `timeline:update`.

| Channel | Purpose | Example |
|---------|---------|---------|
| generate / AI fill | Optional `promptTemplateId` (desktop recipe picker; no silent system defaults) | Desktop: pick a recipe before generate. CLI: pass `promptTemplateId` on generate / fill / MediaGen payloads |
| `mediaGen:extract` | Build material sections (library + `timeline-still` / `timeline-clip` / `key-art` / `story-cover`). Optional: `continuityMode`, `motionPriority`, `advancedIdentity`, `identityCollage`, `lookPackId`, `introTemplateId` (camera catalog for single-shot kinds), `spatialPlayblastPath` | `instant-drama mediaGen extract --args '[{"kind":"timeline-clip","storyId":"S","entryId":"E","introTemplateId":"pov"}]' --json` |
| `mediaGen:polish` | Multi-vision prompt polish | `instant-drama mediaGen polish --args '[{...}]' --json` |
| `mediaGen:generateImage` | One still; timeline kinds write continuity path | `instant-drama mediaGen generate-image --args '[{...}]' --json` |
| `costumes:appendTryOnStill` | Append try-on still to costume multi-gallery | `instant-drama costumes append-try-on-still --args '[{"costumeId":"C","sourcePath":"/a.png"}]' --json` |
| `costumes:generateDressed` | Generate dressed still | `instant-drama costumes generate-dressed --args '[{...}]' --json` |
| `videoPrep:create` | Prep still / open clip flow | `instant-drama videoPrep create --args '[{"kind":"timeline-clip","storyId":"S","entryId":"E","stillOnly":true}]' --json` |
| `spatial:compileBeat` | Compile `idm-spatial-package` (identity stills + clay playblast). Sister channels: `importPackage`, `attachRef`, `blenderStatus`, `generateMesh` (textured-plane proxy). [blender.md](./blender.md) | `instant-drama spatial compile-beat --args '[{"storyId":"S","entryId":"E"}]' --json` |
| `videoPrep:confirm` | Confirm video from still. Timeline-clip builds Seedance `lastFramePath` from chain-end continuity (Grok ignores it). Photo-book clips (`character-photoshoot-clip`) write `clipPath` on `profileJson.photoBook` (not identity gallery). Native audio follows Settings `generateAudio` / `grokVideoVoice`. | `instant-drama videoPrep confirm --args '[{"kind":"timeline-clip","storyId":"S","entryId":"E","stillPath":"/still.png","professionalPrompt":"…"}]' --json` |
| `settings:set` | Merge settings; `generateAudio` + `grokVideoVoice` (`ara` `eve` `leo` `rex` `sal` `mio`) | `instant-drama settings set --args '[{"generateAudio":true,"grokVideoVoice":"ara"}]' --json` |
| `characters:renderPhotoBook` | Stitch one photo-book **album**: `slideshow` (ffmpeg, CLI), `ai-clips` (headless intro-style clip per still, then concat — CLI), or `concatOnly:true` (stitch existing `clipPath` files after GUI MediaGen). Optional `albumId` (default: first album, or the album that owns `shotIds`). Optional `introTemplateId` injects a camera template into CLI clip polish (shots may also store `cameraTemplateId`). Paths in `profileJson.photoBook.albums` | `instant-drama characters render-photo-book --args '[{"characterId":"C","mode":"ai-clips","albumId":"album_default","introTemplateId":"hero-walkin"}]' --json` |
| `characters:aiFill` | Optional `referenceImagePaths` (merged with `referenceImagePath`; multi-vision cap) | `instant-drama characters ai-fill --args '[{"idea":"…","referenceImagePaths":["/a.png","/b.png"]}]' --json` |
| `generation:run` | Headless story generate. Ensures timeline-clip stills then video. GUI **Start generate** is interactive (`videoPrep`) and does **not** run this path. | `instant-drama generation run STORY_ID --json` |
| `comics:get` | Get or create the comic book for a story | `instant-drama comics get --args '["S"]' --json` |
| `comics:addPage` / `updatePage` | Add or edit a page (layout, format, slots) | `instant-drama comics add-page --args '[{"storyId":"S","panelLayout":"grid-2x2"}]' --json` |
| `comics:deletePageVideo` / `setPageVideoPrimary` | Versioned page videos | `instant-drama comics delete-page-video --args '["PAGE","VID"]' --json` |
| `keyArt:get` | Get or create the key-art book for a story | `instant-drama keyArt get --args '["S"]' --json` |
| `keyArt:addShot` / `updateShot` | Add or edit a publicity still (type, format, method, `cameraTemplateId`) | `instant-drama keyArt update-shot --args '["SHOT",{"cameraTemplateId":"low-angle-hero"}]' --json` |
| `keyArt:setAsStoryCover` | Write `Story.coverPath` from a still | `instant-drama keyArt set-as-story-cover --args '["SHOT"]' --json` |
| `chapters:list` / `create` / `update` / `delete` / `reorder` | Story chapter bodies | `instant-drama chapters list --args '["S"]' --json` |
| `chapters:aiFill` / `aiPolish` | Generate or polish chapter text | `instant-drama chapters ai-fill --args '[{"storyId":"S","idea":"…"}]' --json` |
| `chapters:generateCast` | Preview or apply cast extracted from chapters | `instant-drama chapters generate-cast --args '[{"storyId":"S","preview":true}]' --json` |
| `stories:directorCopilot` | Script-to-episode breakdown or batch shot revision | `instant-drama stories director-copilot --args '[{"mode":"breakdown","scriptText":"…","locale":"zh-HK"}]' --json` |
| `timeline:listTakes` / `selectTake` / `deleteTake` | Multi-Take Vault (`<entryId>_takes.json`) | `instant-drama timeline list-takes --args '["S","E"]' --json` |
| `media:previewTts` | Character Voice Bank TTS sample | `instant-drama media preview-tts --args '[{"text":"Hello","provider":"openai","voice":"alloy"}]' --json` |
| `media:exportFinal` | Timeline film (with `colorLut`, `filmGrain`, `subtitleStyle`, `bakeShotSfx`, `aspectOverride`), or `{ clipSource: "comics" }` for pages that already have video | `instant-drama media export-final --args '["S",{"colorLut":"cyberpunk","filmGrain":"classic-35mm","subtitleStyle":"viral-9-16"}]' --json` |
| `desktopNotify:show` | OS completion notification | `instant-drama desktopNotify show --args '[{"title":"T","body":"B"}]' --json` |
| `timeline:getAdvancedPrep` | Advanced studio snapshot | `instant-drama timeline get-advanced-prep --args '["S"]' --json` |
| `timeline:setCastPrep` | Persist cast lock prep | `instant-drama timeline set-cast-prep --args '[{...}]' --json` |
| `timeline:clearEntryStill` | Clear beat continuity still | `instant-drama timeline clear-entry-still --args '[{...}]' --json` |
| `timeline:create` / `update` | Beats; multi-bind `characterIds` (max 4), `sceneIds` (max 2), `propIds` (max 4), `actionIds` (max 4); optional `cameraTemplateId` | `instant-drama timeline update --args '["E",{"cameraTemplateId":"pov"}]' --json` |
| `*:aiFill` plot focus | `suggestFromStory` + `segmentKeys` on characters / scenes / props / actions / costumes (+ wardrobe) | See **Plot focus / AI fill** below |

### Plot focus / AI fill

`suggestFromStory: true` requires `storyId`. Omit `segmentKeys` or pass `[]` to use the **entire story** (chapter bodies first, then beats). Keys are `chapter:<id>` and `beat:<id>` (`scene:<id>` still resolves; the desktop picker no longer lists scenes). Singular `segmentKey` is **deprecated**. Desktop default-check (beats already bound to this entity) is **GUI-only** — CLI must pass keys explicitly.

```bash
instant-drama scenes ai-fill --args '[{"storyId":"S","suggestFromStory":true,"segmentKeys":["chapter:C1","beat:B1"]}]' --json
instant-drama characters ai-fill --args '[{"storyId":"S","suggestFromStory":true}]' --json
instant-drama channels describe scenes:aiFill --json
```

```bash
instant-drama channels list --filter mediaGen --json
instant-drama channels list --filter costumes --json
instant-drama channels describe costumes:appendTryOnStill --json
```

### Verify CLI (smoke)

```bash
bash scripts/cli-smoke.sh
# or manually:
npm run instant-drama -- version
npm run instant-drama -- doctor --json          # expect channelCount 195
npm run instant-drama -- channels list --filter mediaGen --json
npm run instant-drama -- channels describe mediaGen:extract --json
npm run instant-drama -- channels describe costumes:appendTryOnStill --json
npm run instant-drama -- channels describe scenes:aiFill --json
npm run instant-drama -- channels describe characters:aiFill --json
npm run instant-drama -- channels describe videoPrep:confirm --json
npm run instant-drama -- help
```

Optional headless data plane (after `prisma db push` into `IDM_DATA_DIR`):

```bash
export IDM_DATA_DIR=./data
export DATABASE_URL="file:${IDM_DATA_DIR}/instant-drama.db"
npm run instant-drama -- --local --data-dir ./data stories list --json
```

FFmpeg: doctor may report unavailable if no system binary; the desktop app can use bundled `ffmpeg-static`, or set `FFMPEG_PATH`.

## Server

```bash
instant-drama server start --port 8787 --host 0.0.0.0
```

## Exit codes

| Code | Meaning |
|------|---------|
| 0 | OK |
| 1 | Business / runtime error |
| 2 | Usage error |
| 3 | Unauthorized |
| 4 | Connection failure |

## JSON contract

Success: `{ "ok": true, "channel", "result", "meta" }`  
Failure: `{ "ok": false, "error": { "code", "message" } }`

## Full coverage (100%)

| Capability | Status |
|------------|--------|
| Shared `registerAllHandlers` | ✅ Electron + web + CLI |
| Channel count | **195** |
| `instant-drama invoke` | ✅ any channel |
| Domain sugar | ✅ all namespaces |
| OpenAI tool schema | ✅ |
| OpenClaw skill | ✅ `skills/idm/SKILL.md` |
| Headless file dialogs | `IDM_PICK_FILE` / `IDM_SAVE_PATH` |

## Data directories (local)

| Context | Path |
|---------|------|
| CLI default | `OS app data (see appPaths / README)` or `IDM_DATA_DIR` |
| Common dev | `./data` |
| Packaged desktop | `~/.config/instant-drama-magician/` |
| Dev desktop | `~/.config/instant-drama-magician-dev/` |

## Related

- [agent-cli.md](./agent-cli.md) · [self-host.md](./self-host.md) · [architecture.md](./architecture.md)  
- Product: [../README.md](../README.md) · Contact: [email@ysk.hk](mailto:email@ysk.hk)
