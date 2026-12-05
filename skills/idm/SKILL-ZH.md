---
name: instant-drama
description: >-
  用 instant-drama CLI 控制 InstantDrama Magician——195 個共用 channel：故事、AI 導演助手、
  章節、劇情焦點（suggestFromStory/segmentKeys）、角色、角色聲線庫 TTS、戲服、場景、道具、
  動作、漫畫、劇照、三合一分鏡與時間軸、多版本片庫、生成、電影級 LUT 與程序化音效匯出、設定。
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

> **語言：** [English](./SKILL.md) · [中文](./SKILL-ZH.md)

# InstantDrama Magician（`instant-drama`）

透過 **`instant-drama` CLI**（非 GUI）控制 **InstantDrama Magician**（`v2.1.0`）。桌面／web／CLI 共用 **195** 個 channel。

## 一次性設定

- PATH 上有 `instant-drama`（repo 內 `npm install -g`／`npm link`）
- 建議對長駐 server 用 **remote**：

```bash
export IDM_URL=http://127.0.0.1:8787
export IDM_TOKEN=<server bearer>
export IDM_JSON=1
```

- 或 **local** headless：

```bash
export IDM_DATA_DIR=~/.local/share/idm
instant-drama --local doctor --json
```

盡量**不要**把 API token 貼進用戶可見對話——用環境變數。

## 永遠先探索

```bash
instant-drama doctor --json
instant-drama channels list --json
instant-drama channels describe scenes:aiFill --json
```

只呼叫 `channels list` 出現的 channel（應 **195**）。若缺少 channel，多半是二進位過舊。

## 輸出契約

- 優先 `--json` 或 `IDM_JSON=1`
- 成功：`{ "ok": true, "channel", "result", "meta" }`
- 失敗：`{ "ok": false, "error": { "code", "message" } }`
- Exit：0 成功 · 1 錯誤 · 2 用法 · 3 授權 · 4 連線

## 桌面 build 與 open

```bash
instant-drama build --json
instant-drama build --target installer --json
instant-drama open --build-if-missing --json
instant-drama open --dev
```

支援 **macOS、Ubuntu/Linux、Windows**。macOS 目標在 Mac 上建。

## 全控制（195 channels）

```bash
instant-drama channels list --json
instant-drama invoke <channel> --args '[...]' --json
instant-drama stories director-copilot --args '[{"mode":"breakdown","scriptText":"…","locale":"zh-HK"}]' --json
instant-drama timeline list-takes --args '["STORY_ID","ENTRY_ID"]' --json
instant-drama timeline select-take --args '[{"storyId":"…","entryId":"…","takeId":"…"}]' --json
instant-drama media preview-tts --args '[{"text":"你好","provider":"openai","voice":"alloy"}]' --json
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

角色表／道具板／介紹片走 **`mediaGen:extract` → `polish` → `generateImage`**（舊 `generate-sheet`／`generatePlate` 已棄用）。攝影集短片提取（`character-photoshoot-clip`）以 `profileJson.photoBook.albums` 當前相冊靜圖做像素底圖，人設參考只作視覺參考。桌面鏡頭範本在攝影集編輯欄、時間軸節拍、主視覺鏡頭選擇（靜圖與視頻 MediaGen 彈窗可再改）。`mediaGen:extract` 的 `introTemplateId` 可覆寫已存的 `cameraTemplateId`。CLI `ai-clips` 仍然使用 `introTemplateId`；`characters:renderPhotoBook` 可傳 `albumId`。

可選 payload 旗標（設定預設；**不要加新 channel**）：`continuityMode`（`storyboard`|`chain-end`）、`motionPriority`（`default`|`action`）、`advancedIdentity`、`identityCollage`、`lookPackId`（`follow-asset`|`identity-lock`|`continuous-clip`|`key-art`|`comic`）、`generateAudio`、`grokVideoVoice`（`ara`|`eve`|`leo`|`rex`|`sal`|`mio`）。用 `channels describe mediaGen:extract` 查看 argsHint。

**空間／白模：** `spatial:compileBeat` 寫出 `idm-spatial-package`（身份靜圖 + 白模 PNG）。用 `spatial:attachRef` 掛上 Blender 或走位台 playblast。該靜圖鎖定分鏡靜圖走位，成片仍走現有圖生影片。可選 `spatial:generateMesh` 為貼圖平面 glTF 代理（道具／場景優先；不承諾布料）。Blender 外掛見 [docs/blender-ZH.md](../../docs/blender-ZH.md)。此處不羅列全部 channel。

gctoac 原生片段配音為設定 + `POST /v1/videos` `voices[]`（gctoac 1.7.4+ → `reference_to_video`）。**不要**呼叫 `/v1/audio/speech`。例：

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

有 `voices[]` 時 Grok 不再使用片頭 `image_to_video` 鎖定。嚴格連續的 `last_frame` 僅限 Seedance。

## 高頻指令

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

破壞性 channel 需 `--yes` 或 `IDM_YES=1`。  
Headless 檔案對話框：`IDM_PICK_FILE`／`IDM_SAVE_PATH`。

## 典型創作流程

1. `stories seed-demo zh-HK` 或 `stories create`
2. 寫**章節**：`chapters ai-fill`／`ai-polish`；`chapters generate-cast` 抽 cast
3. 由劇情填資產：`*:ai-fill` 加 `suggestFromStory` + `segmentKeys`（見 [plot-focus.md](./plot-focus.md)）
4. 綁段落：`timeline create` 用 `characterIds`／`sceneIds`／`propIds`／`actionIds`
5. 可選：`keyArt get`／`add-shot` + `mediaGen`；`comics get`／`add-page`
6. `generation run <storyId>`
7. `media:exportFinal` 或 project backup 匯出

## AI 短劇導演守則（先規劃 → 預檢確認 → 連貫診斷）

處理多場次短劇或固定主角系列時，請遵守以下導演工作流：

1. **先純文字規劃（零 API 消耗）**：先與用戶敲定題材、視覺媒介（`photo_cinematic` 真人電影感 vs `anime_modern` 動態漫劇）、畫面比例（`9:16`／`16:9`／`1:1`）、對白語言，以及固定 Canon 編號（`C01` 角色、`L01` 場景、`P01` 道具）。
2. **`@Image` 一圖一職原則**：撰寫或潤飾 `mediaGen`／`videoPrep` 提示詞時，明確指派每張參考圖單一職責（例如 `@Image1` 僅鎖定人物五官髮型與服裝，切勿照搬其背景光影；`@Image2` 鎖定場景空間與光源方向；`@Image3` 延續上段片尾站位或道具比例）。
3. **出片前檢查對白語速**：確保每段台詞符合自然語速（中文約每秒 3.8 字、英文約每秒 2.6 詞，6s／10s 片段預留約 0.8 秒微表情反應拍）。多人同場時寫明「傾聽角色保持閉嘴（mouth still）」。
4. **Pre-Flight 製作清單確認**：執行批次 `generation run` 或多段 `videoPrep confirm` 前，先向用戶列出待生成靜圖與片段秒數清單，確認後再執行。
5. **重抽前先對症診斷**：
   - *五官／戲服漂移* → 減少競爭參考圖，強化 `@Image1` 僅鎖身份指令。
   - *漏拍反應或動作太趕* → 拆細同時發生嘅動作，或精簡超速台詞。
   - *講錯人／雙人同時開口* → 指名說話者，並為同場聽眾加上 `"mouth still"`。
   - *鏡頭跳接* → 啟用 `continuityMode: "chain-end"` 以片尾幀鎖定下一段連續性。

## Tool schema

```bash
instant-drama tools schema --openai
instant-drama tools call idm_stories_list --args '[]' --json
```

## 伺服器

```bash
instant-drama server start --port 8787 --host 127.0.0.1
```

前景行程——通常由 ops 啟動，不要在 agent 回合中途開。

## 安全

- 公網介面勿關 auth
- 刪除／全量備份匯入／批量覆寫前先確認用戶
- 對用戶摘要遮罩密鑰

聯絡：email@ysk.hk · 文件：docs/cli-ZH.md · docs/agent-cli-ZH.md · 劇情 payload：[plot-focus.md](./plot-focus.md)
