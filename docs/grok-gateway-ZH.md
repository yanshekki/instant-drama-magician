# InstantDrama ↔ 訂閱直連與 OpenAI 相容 LLM

> **語言：** [English](./grok-gateway.md) · [中文](./grok-gateway-ZH.md)

App 使用統一的 **OpenAI-compatible** 客戶端（`/v1/models` · `/v1/chat/completions`），並內建零封號風險的 **Grok Ultra／SuperGrok** 與 **Google AI Ultra** 雙訂閱接入方案（已徹底移除停更的 `gctoac` 套件）。

| Preset | Base URL 例 | 驗證／金鑰 |
|--------|-------------|------------|
| **Grok Ultra／SuperGrok（內建訂閱直連）**（預設） | `http://127.0.0.1:3847/v1` | 本機隨機 `gk_live_…` + 官方 `grok login` OAuth |
| **Hermes 本機訂閱 Proxy** | `http://127.0.0.1:8645/v1` | 本機 `hermes proxy start`（`sk-hermes-local`） |
| **Google Gemini（Google AI Ultra）** | `https://generativelanguage.googleapis.com/v1beta/openai` | 每月 Ultra AI Studio 免費額度金鑰（`AIza…`）+ Antigravity `agy` Skill |
| **OpenAI** | `https://api.openai.com/v1` | `sk-…` |
| **Custom／各家雲端** | 見設定目錄 | 各家 Bearer |

完整影像／影片供應商（Veo 3.1、Nano Banana、Seedance／Seedream、Kling、fal.ai…）：[video-providers-ZH.md](./video-providers-ZH.md)。

## 1. 內建 Grok 訂閱直連橋接（取代 `gctoac`）

外部 `grok-cli-to-openai-compatible`（`gctoac`）已停止維護並徹底移除。InstantDrama 現已於主程序內建 **`127.0.0.1:3847` 本機安全橋接**：

1. 只需安裝官方未修改的 **Grok Build** CLI（`grok`）。
2. **嚴格鎖定 `127.0.0.1` 本機迴路**：絕不綁定 `0.0.0.0`，杜絕區域網外露或誤觸多人共享限制。
3. **一鍵 OAuth 訂閱登入**：
   - 桌面版：按 **「一鍵瀏覽器登入（OAuth）」** → 呼叫原裝 `grok login --oauth`（`accounts.x.ai`）。
   - Web 遠端／無瀏覽器環境：按 **「使用驗證碼登入（Device Code）」** → 呼叫 `grok login --device-auth` 並於介面顯示短驗證碼。
   - InstantDrama 絕不讀取、解析或上載 `~/.grok/auth.json` 內的憑證。
4. **完整多模態短劇管線**：
   - `GET /v1/models` 與 `POST /v1/chat/completions`（多圖或長提示自動改走 `--prompt-file` 防止 `E2BIG`）。
   - `POST /v1/images/generations` 與 `POST /v1/images/edits` 呼叫 `grok` 內建 `image_gen`／`image_edit`。
   - `POST /v1/documents` + `POST /v1/videos`（支援 6 秒／10 秒 `image_to_video` 首幀鎖定，或帶 `voices[]` 如 `ara`、`eve`、`leo`、`rex`、`sal`、`mio` 的 `reference_to_video` 原生配音短片）。

## 2. Hermes 本機訂閱 Proxy（`:8645`）

若你已在本機執行 **Hermes Agent** 的 `hermes proxy start`（`http://127.0.0.1:8645/v1`），可在設定直接選擇 **Hermes 本機訂閱 Proxy**（或按偵測提示橫幅）一鍵連通。

## 3. Google AI Ultra 與 Antigravity（`agy`）零風險合規接入

100% 遵守 Google **Antigravity 附加服務條款（第 6 條 Safe Harbor）**，零封號風險：

1. **Gemini 對話 + Nano Banana 生圖 + Veo 3.1 生片**：
   - 於「設定 → Google Gemini」按 **「開啟 AI Studio 領額度／取金鑰」**，領取 Google AI Ultra 每月附送的 \$40–\$100 免費開發者額度。
   - 貼上 `AIza…` 金鑰後按 **「一鍵同步此金鑰至對話 + 生圖 + Veo 3.1」**，即可同時打通三條通道。
2. **Google Antigravity（`agy`）導演 Skill 與 `⌘J` 免金鑰 Subagent**：
   - 按 **「一鍵安裝 Antigravity 導演 Skill」**，自動將 195 功能的 `instant-drama` Skill 安裝至 `~/.gemini/config/skills/instant-drama/SKILL.md`。
   - 於 **`⌘J` AI 導演助手 Copilot** 頂部切換至 **「Google Antigravity（agy Ultra 訂閱）」**，即可以獨立 Subagent 方式呼叫本機未修改的 `agy -p` 執行劇本拆解與批次改鏡（絕不將 `agy` 改裝為通用 `/v1/chat/completions` Proxy）。

## 相關

- [video-providers-ZH.md](./video-providers-ZH.md) · [cli-ZH.md](./cli-ZH.md) · 聯絡 [email@ysk.hk](mailto:email@ysk.hk)
