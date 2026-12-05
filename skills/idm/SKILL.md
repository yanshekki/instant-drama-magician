---
name: instant-drama
description: >-
  Control InstantDrama Magician via the instant-drama CLI — 195 shared channels
  for stories, AI Director Copilot, chapters, plot beats (suggestFromStory/segmentKeys),
  characters, Character Voice Bank TTS, costumes, scenes, props, actions, comics,
  key art, 3-in-1 Storyboard/Timeline, Multi-Take Vault, generation, Cinema LUT
  & procedural SFX export, and settings.
metadata:
  {
    "openclaw":
      {
        "emoji": "🎬",
        "requires": { "bins": ["instant-drama"] },
        "homepage": "https://github.com/yanshekki/instant-drama-magician"
      }
  }
---

> **Language:** [English](./SKILL.md) · [中文](./SKILL-ZH.md)

# InstantDrama Magician (`instant-drama`)

You control **InstantDrama Magician** (`v2.1.0`) through the **`instant-drama` CLI** (not the GUI). Desktop, web, and CLI share **195** channels.

## Setup (once)

- Binary on PATH: `instant-drama` (`npm install -g` / `npm link` in the app repo)
- Prefer **remote** mode against a running server:

```bash
export IDM_URL=http://127.0.0.1:8787
export IDM_TOKEN=<bearer from server>
export IDM_JSON=1
```

- Or **local** headless:

```bash
export IDM_DATA_DIR=~/.local/share/idm
instant-drama --local doctor --json
```

**Never** paste API tokens into user-visible chat if avoidable — use env.

## Always start with discovery

```bash
instant-drama doctor --json
instant-drama channels list --json
instant-drama channels describe scenes:aiFill --json
```

Only call channels that appear in `channels list` (expect **195**). If a channel is missing, the binary is likely outdated.

## Output contract

- Prefer `--json` or `IDM_JSON=1`
- Success: `{ "ok": true, "channel", "result", "meta" }`
- Failure: `{ "ok": false, "error": { "code", "message" } }`
- Exit codes: 0 ok · 1 error · 2 usage · 3 auth · 4 connect

## Desktop app build & open

```bash
instant-drama build --json
instant-drama build --target installer --json
instant-drama open --build-if-missing --json
instant-drama open --dev
```

Supports **macOS, Ubuntu/Linux, Windows**. Build macOS targets on a Mac.

## Full control (195 channels)

```bash
instant-drama channels list --json
instant-drama invoke <channel> --args '[...]' --json
instant-drama stories director-copilot --args '[{"mode":"breakdown","scriptText":"…","locale":"zh-HK"}]' --json
instant-drama timeline list-takes --args '["STORY_ID","ENTRY_ID"]' --json
instant-drama timeline select-take --args '[{"storyId":"…","entryId":"…","takeId":"…"}]' --json
instant-drama media preview-tts --args '[{"text":"Hello","provider":"openai","voice":"alloy"}]' --json
instant-drama media export-final --args '["STORY_ID",{"colorLut":"cyberpunk","filmGrain":"classic-35mm","subtitleStyle":"viral-9-16","bakeShotSfx":true}]' --json
instant-drama chapters list --args '["STORY_ID"]' --json
instant-drama scenes ai-fill --args '[{"storyId":"…","suggestFromStory":true,"segmentKeys":["chapter:…","beat:…"]}]' --json
instant-drama keyArt get --args '["STORY_ID"]' --json
instant-drama costumes append-try-on-still --args '[{"costumeId":"…","sourcePath":"/path.png"}]' --json
instant-drama mediaGen extract --args '[{"kind":"timeline-still","storyId":"…","entryId":"…"}]' --json
instant-drama mediaGen extract --args '[{"kind":"character-sheet","characterId":"…","advancedIdentity":true,"identityCollage":true,"lookPackId":"identity-lock"}]' --json
instant-drama mediaGen extract --args '[{"kind":"character-photoshoot","characterId":"…","sceneId":"…","propIds":["…"],"actionId":"…","shotId":"…"}]' --json
instant-drama mediaGen extract --args '[{"kind":"character-photoshoot-clip","characterId":"…","sceneId":"…","shotId":"…","sourceImagePath":"/still.png","skipStillIfExists":true}]' --json
instant-drama videoPrep confirm --args '[{"kind":"character-photoshoot-clip","characterId":"…","shotId":"…","stillPath":"/still.png","professionalPrompt":"…"}]' --json
instant-drama characters render-photo-book --args '[{"characterId":"…","mode":"ai-clips","albumId":"album_default","introTemplateId":"hero-walkin"}]' --json
instant-drama characters render-photo-book --args '[{"characterId":"…","mode":"ai-clips","albumId":"album_default","concatOnly":true}]' --json
instant-drama characters render-photo-book --args '[{"characterId":"…","mode":"slideshow"}]' --json
instant-drama mediaGen extract --args '[{"kind":"timeline-clip","storyId":"…","entryId":"…","continuityMode":"chain-end","motionPriority":"action"}]' --json
instant-drama spatial compile-beat --args '[{"storyId":"…","entryId":"…"}]' --json
instant-drama spatial attach-ref --args '[{"storyId":"…","entryId":"…","playblastPath":"/tmp/playblast.png"}]' --json
instant-drama timeline get-advanced-prep --args '["STORY_ID"]' --json
instant-drama videoPrep create --args '[{"kind":"timeline-clip","storyId":"…","entryId":"…","stillOnly":true}]' --json
instant-drama generation run STORY_ID --json
instant-drama media check-ffmpeg --json
```

Sheets / plates / intros go through **`mediaGen:extract` → `polish` → `generateImage`** (legacy `generate-sheet` / `generatePlate` channels are deprecated). Photo-book clip extract (`character-photoshoot-clip`) uses the current album’s stills in `profileJson.photoBook.albums` as the pixel edit base; identity refs stay vision-only. GUI camera template is chosen on the photo-book editor, timeline beat, and key-art shot (and can be changed in the MediaGen popup for stills and video). Payload `introTemplateId` on `mediaGen:extract` overrides stored `cameraTemplateId`. CLI `ai-clips` still takes `introTemplateId`; `characters:renderPhotoBook` accepts optional `albumId`.

Opt-in payload flags (Settings defaults; **do not add channels**): `continuityMode` (`storyboard`|`chain-end`), `motionPriority` (`default`|`action`), `advancedIdentity`, `identityCollage`, `lookPackId` (`follow-asset`|`identity-lock`|`continuous-clip`|`key-art`|`comic`), `generateAudio`, `grokVideoVoice` (`ara`|`eve`|`leo`|`rex`|`sal`|`mio`). Describe with `channels describe mediaGen:extract`.

**Spatial / white-model:** `spatial:compileBeat` writes an `idm-spatial-package` (identity stills + clay PNG). Attach a Blender or shot-stage playblast with `spatial:attachRef`. That still locks blocking for storyboard stills; existing I2V is unchanged. Optional `spatial:generateMesh` is a textured-plane glTF proxy (props/scenes first; not cloth). Blender add-on: [docs/blender.md](../../docs/blender.md). Do not list every channel here.

Grok native clip voice is Settings + `POST /v1/videos` `voices[]` (gctoac 1.7.4+ → `reference_to_video`). Do **not** call `/v1/audio/speech`. Example:

```bash
instant-drama settings set --args '[{"generateAudio":true,"grokVideoVoice":"ara"}]' --json
instant-drama videoPrep confirm --args '[{"kind":"timeline-clip","storyId":"…","entryId":"…","stillPath":"/path/still.png","professionalPrompt":"…"}]' --json
```

```json
{
  "prompt": "… Spoken dialogue uses preset voices <AUDIO_0> in character order (ara).",
  "seconds": 6,
  "aspect_ratio": "16:9",
  "voices": ["ara"]
}
```

With `voices[]`, Grok leaves first-frame `image_to_video` lock. Chain-end `last_frame` is Seedance-only.

## High-frequency commands

```bash
instant-drama stories list --json
instant-drama stories create --title "Title" --json
instant-drama stories get <id> --json
instant-drama stories delete <id> --yes --json
instant-drama stories seed-demo zh-HK --json
instant-drama settings get --json
instant-drama settings set locale zh-HK --json
instant-drama ai status --json
instant-drama app info --json
```

Destructive channels require `--yes` or `IDM_YES=1`.  
Headless file dialogs: `IDM_PICK_FILE` / `IDM_SAVE_PATH`.

## Typical creative flow

1. `stories seed-demo zh-HK` or `stories create`
2. Write **chapters**: `chapters ai-fill` / `ai-polish`; extract cast with `chapters generate-cast`
3. Fill assets from plot: `*:ai-fill` with `suggestFromStory` + `segmentKeys` (see [plot-focus.md](./plot-focus.md))
4. Bind beats: `timeline create` with `characterIds` / `sceneIds` / `propIds` / `actionIds`
5. Optional desks: `keyArt get` / `add-shot` + `mediaGen`; `comics get` / `add-page`
6. `generation run <storyId>`
7. Export via `media:exportFinal` or project backup

## AI Drama Showrunner Rules (Plan → Approve → Continuity)

For multi-scene short dramas or recurring characters, follow this disciplined loop:

1. **Plan in text first (zero generation calls)**: Settle genre, medium (`photo_cinematic` live-action vs `anime_modern` comic drama), aspect ratio (`9:16` / `16:9` / `1:1`), spoken language, and compact Canon IDs (`C01` character, `L01` location, `P01` prop).
2. **One job per `@Image` reference**: When polishing or writing `mediaGen` / `videoPrep` prompts, assign each reference still exactly one role (`@Image1` = face/hair/wardrobe identity only; `@Image2` = location geometry & lighting; `@Image3` = continuity end-frame or prop scale) so portraits never hijack scene lighting.
3. **Validate dialogue pacing before video**: Keep spoken lines within natural delivery pace (~3.8 CJK chars/s or ~2.6 words/s, leaving ~0.8s reaction room per 6s/10s clip). When two characters share a shot, state *"listener keeps mouth still"*.
4. **Pre-Flight Manifest & Approval**: Before batch `generation run` or multi-clip `videoPrep confirm`, present a numbered list of planned asset stills and clip durations and wait for user confirmation.
5. **Diagnose before retrying**:
   - *Face/outfit drift* → fewer competing refs, explicit `@Image1` identity-only directive.
   - *Missed reaction/beat* → split dense action or shorten overpaced dialogue.
   - *Wrong speaker* → name speaker + enforce `"mouth still"` on listeners.
   - *Jump cut* → enable `continuityMode: "chain-end"` so previous clip's end frame anchors the next cut.

## Tool schema

```bash
instant-drama tools schema --openai
instant-drama tools call idm_stories_list --args '[]' --json
```

## Server

```bash
instant-drama server start --port 8787 --host 127.0.0.1
```

Foreground — usually started by ops, not mid-agent-turn.

## Safety

- Do not disable auth on public interfaces
- Confirm before delete / full backup import / bulk overwrites
- Redact secrets in user-visible summaries

Contact: email@ysk.hk · Docs: docs/cli.md · docs/agent-cli.md · Plot payload: [plot-focus.md](./plot-focus.md)
