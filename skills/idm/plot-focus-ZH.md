# 劇情焦點 Payload（`suggestFromStory` + `segmentKeys`）

> **語言：** [English](./plot-focus.md) · [中文](./plot-focus-ZH.md)  
> 適用於 `characters:aiFill`、`scenes:aiFill`、`props:aiFill`、`actions:aiFill`、`costumes:aiFill` 及 `characters:suggestWardrobe`。

系統**不設**獨立的「由劇情建議」channel，請直接在 `*:aiFill` 傳入以下欄位。

## 契約欄位

| 欄位 | 必填 | 說明 |
|------|------|------|
| `suggestFromStory` | 啟用劇情注入時必填 | 必須為 `true`。若未設為 `true`，單獨傳 `storyId` **不會**注入劇情。 |
| `storyId` | 啟用建議時必填 | 當 `suggestFromStory` 為 `true` 時必填 |
| `segmentKeys` | 否 | `["chapter:<id>","beat:<id>",…]`。省略或傳 `[]` 代表**整個故事**（先章節正文，後分鏡段落） |
| `segmentKey` | 否 | **已棄用**單數欄位，請改用 `segmentKeys` |
| `idea` / `existingDraft` | 否 | 由劇情建議時可留空 |
| `promptTemplateId` | 否 | 桌面配方選擇器 ID；若用戶已選可一併傳入 |

`scene:<id>` 在後端仍可解析，惟桌面選擇器已不再列出場次。未知 key 會被忽略；若無一命中則自動回退至整個故事。

桌面的**預設勾選**（自動勾選已綁定該實體的段落）**僅限 GUI**，CLI 與 Agent 請明確傳入 `segmentKeys`。

## 範例

```bash
# 整個故事（章節優先）
instant-drama scenes ai-fill --args '[{
  "storyId":"S","suggestFromStory":true
}]' --json

# 指定章節 + 分鏡段落
instant-drama characters ai-fill --args '[{
  "storyId":"S",
  "suggestFromStory":true,
  "segmentKeys":["chapter:C1","beat:B2"]
}]' --json

instant-drama characters suggest-wardrobe --args '[{
  "characterId":"CH","storyId":"S",
  "segmentKeys":["beat:B2"]
}]' --json
```

即時查詢欄位說明：

```bash
instant-drama channels describe scenes:aiFill --json
```

## 時間軸多重綁定（相關）

`timeline:create`／`timeline:update` 支援陣列（自動截斷上限）：`characterIds` 最多 4 個、`sceneIds` 最多 2 個、`propIds` 最多 4 個、`actionIds` 最多 4 個；第一個 ID 為主要／舊版外鍵。

```bash
instant-drama timeline create --args '[{
  "storyId":"S",
  "dialogue":"…",
  "characterIds":["CH1","CH2"],
  "sceneIds":["SC1"]
}]' --json
```

`stories:aiFillScript` 亦可傳入 `chapterIds`，將指定章節正文拆解為分鏡段落。
