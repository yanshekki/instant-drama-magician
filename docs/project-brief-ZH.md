# 瞬劇魔法師（InstantDrama Magician）— 專業產品規格

> **語言：** [English](./project-brief.md) · [中文](./project-brief-ZH.md)

**專案名稱：** 瞬劇魔法師（InstantDrama Magician）  
**Tagline：** AI 專業短劇生成桌面工具  
**類型：** 跨平台 Electron 桌面應用  

> ### 現況註記（v2.1.0）
>
> | 項目 | 目前 |
> |------|------|
> | 版本 | **2.1.0** |
> | 頁面 | Stories（章節＋多選劇情焦點＋Bento 就緒度面板） · Characters（＋角色專屬聲線庫） · **Costumes** · Scenes · Props · **Actions** · **三合一導演工作檯**（**分鏡 `/storyboard`** · **流程 `/timeline-v2`** · **軌道 `/timeline`**） · **Comics** · **劇照** · Activity · Settings（＋ `⌘K` 全局指令面板 & `⌘J` AI 導演助手） |
> | Studio Pro（`v2.1.0`） | 光學攝影機參數艙 · 全螢幕動態分鏡試映室（9:16 安全框） · 8 款電影級 LUT ＋ 35mm 顆粒 · 黃金 3 秒張力曲線 ＋ 程序化 WAV 音效 · A/B 多版本片庫 · 導演提案書 HTML/PDF |
> | 供應商矩陣 | **24** 款對話模型 · **15** 款影像 · **14** 款影片 · **5** 款 TTS 引擎 |
> | i18n | **10** 種語系（`2,792` 鍵）；完成後作業系統通知；系統／導演提示詞十語正文（PromptCatalog + packs）；香港／中國大陸書面語；**攝影集**＋鏡頭範本；**進階碼板 chrome** |
> | CLI／Web | 完整 **195** channel 共用 runtime |
> | 聯絡 | **email@ysk.hk** · YSK Limited |
> | 用戶說明 | [../README-ZH.md](../README-ZH.md) · [../README.md](../README.md) |
> | 文件總覽 | [README-ZH.md](./README-ZH.md) |
>
> 以下保留 **原始啟動規格** 摘要。

<p align="center">
  <img src="../src/assets/screen/7.png" alt="時間軸流程——同一套故事同一張圖" width="100%">
</p>

## 專案目標

建立專業、模組化、可擴展的 AI 短劇生成器。用戶在獨立頁面創作人物、場景、道具與多個故事，再以 **線性時間軸** 控制生成。系統支援 idea 到成片流程，並因 AI 影片時長限制（6s／10s）提供精準時間軸管理。

## 核心技術棧

- **Frontend：** React 18 + TypeScript + TailwindCSS + Vite  
- **Desktop：** Electron + electron-vite  
- **Database：** SQLite + Prisma  
- **AI：** OpenAI-compatible（預設 Grok CLI 閘道）  
- **i18n：** react-i18next（現 10 語）  
- **Media：** FFmpeg（`ffmpeg-static`）、自訂時間軸 UI  

## 架構

Clean Architecture + 分層：Presentation · Application · Domain · Infrastructure。  
共用 `registerAllHandlers` 驅動 Electron IPC、Web `/api/invoke`、CLI `instant-drama invoke`。

## 獨立創作頁（原規格 + 已出貨）

1. Stories  
2. Characters（soul.md／SoulMD Hub）  
3. Scenes  
4. Props  
5. **三合一導演工作檯**：分鏡（`/storyboard`）、流程（`/timeline-v2`）、軌道（`/timeline`）  
6. **Costumes**（已出貨）  
7. **Actions**（已出貨）  
8. **Comics**（已出貨）  
9. **Key art／劇照**（已出貨）  
10. **Activity**（已出貨）  
11. **Settings**（已出貨）  

## 相關

- [architecture-ZH.md](./architecture-ZH.md) · [commercial-ZH.md](./commercial-ZH.md) · 聯絡 [email@ysk.hk](mailto:email@ysk.hk)
