# 影片、影像、對話與配音供應商（`v2.1.0`）

> **語言：** [English](./video-providers.md) · [中文](./video-providers-ZH.md)

設定存於 userData／`IDM_DATA_DIR` 下的 `settings.json`。型別：`src/types/settings.ts`；預設目錄：`src/domain/openaiCompatible.ts`；雲端影像適配器：`src/infrastructure/ai/cloudImageAdapters.ts`；雲端異步影片適配器：`src/infrastructure/ai/video/CloudAsyncVideoProvider.ts`；配音引擎：`src/infrastructure/audio/TtsProvider.ts`。

## 影片模式（`videoMode`）

| 模式 | 行為 |
|------|------|
| `auto` | 優先真實 HTTP 影片；失敗回落 FFmpeg **stub** 色塊 |
| `http` | 一律使用設定的影片 HTTP 供應商 |
| `stub` | 僅色塊／佔位（無模型） |

## 影片供應商（`videoProvider` — 14 款預設 + `same-as-llm`／`stub`）

| 值 | 行為 |
|----|------|
| `same-as-llm` | 在能力允許時繼承 chat base URL／key |
| `stub` | 色塊佔位 |
| `grok-gateway` | Grok 本機閘道 `/v1/videos` |
| `seedance` | 字節／火山方舟／BytePlus **Seedance**（`seedance-2-0`、`doubao-seedance-1-0-pro` 等） |
| `openai-sora` | OpenAI **Sora 2**（`sora-2`、`sora-2-pro`） |
| `google-veo` | Google Gemini **Veo 3.1**（`veo-3.1-generate-preview`） |
| `kling` | **Kling 可靈官方**（`kling-v2-master`） |
| `runway` | **Runway Gen-4**（`gen4_turbo`） |
| `luma` | **Luma Dream Machine Ray 2**（`ray-2`） |
| `minimax-video` | **MiniMax 海螺 Hailuo**（`MiniMax-Hailuo-02`） |
| `wan-video` | 阿里百煉 **萬相 Wan 2.6**（`wan2.6-i2v`） |
| `zhipu-video` | 智譜 **CogVideoX**（`cogvideox-2`） |
| `siliconflow-video` | **SiliconFlow 硅基流動**（`Wan-AI/Wan2.2-I2V-A14B`） |
| `fal-video` | **fal.ai 多模型影片中樞**（Veo／Kling／Wan／Hunyuan／PixVerse／Pika） |
| `comfyui-video` | 本機 **ComfyUI** 影片工作流 |
| `custom` | 任意 OpenAI 風格 `/v1/videos` 異步 HTTP 端點 |

### Grok CLI OpenAI Videos

1. `POST {baseUrl}/videos`，`seconds` 為 **6 或 10**  
2. 輪詢 `GET {baseUrl}/videos/{id}` 至 `completed`  
3. 下載 `GET {baseUrl}/videos/{id}/content`  

可選：`aspect_ratio`（預設 `16:9`）、上傳角色 ref 後的 `source_document_id`。設定啟用 `generateAudio` 時，**gctoac 1.7.4+** 會傳送 `voices[]`（最多 3 個：`ara` `eve` `leo` `rex` `sal` `mio`）並改為 **`reference_to_video`**——**不再使用片頭 `image_to_video` 鎖定**。嚴格連續的 `last_frame` 仍僅限 Seedance（Grok 忽略 `lastFramePath`）。舊閘道拒絕 `voices` 會再試一次不帶該欄（活動紀錄會記下已捨棄）。IDM **不接駁** `/v1/audio/speech`（仍然 mock）。見 [grok-gateway-ZH.md](./grok-gateway-ZH.md)。

### Seedance（火山方舟／BytePlus）

- Base 例：`https://ark.cn-beijing.volces.com/api/v3`  
- 預設模型例：`doubao-seedance-1-0-pro`  
- 需方舟 API Key；**非** Grok `/v1/videos` 協定  

## 時長 snap

`snapVideoSeconds(d)`：`**d >= 8 → 10**`，否則 **`6`**。時間軸 AI clip 僅提供 6s／10s。

## 空間靜圖再圖生影片

Grok 與 Seedance 1.0 仍只吃 **一張** 首幀（`refImagePath`），Seedance 另可選 `lastFramePath`。它們**不能**一次吞白模影片加多張身份靜圖。`spatial:*` 掛上 **PNG**，讓 MediaGen 在**分鏡靜圖**鎖定走位；出片再用該靜圖（或着裝身份靜圖）做首幀。若改用白模當首幀，臉部鎖定會變弱。見 [blender-ZH.md](./blender-ZH.md)。

## 影像供應商（`imageProvider` — 15 款預設 + `same-as-llm`）

| 值 | 行為 |
|----|------|
| `same-as-llm` | 能力允許時用 chat 端點 |
| `grok-gateway` | Grok 本機閘道 `/v1/images/generations` 與 `/edits` |
| `openai-image` | OpenAI **GPT Image**（`gpt-image-1.5`、`gpt-image-1`） |
| `google-imagen` | Google **Imagen / Nano Banana** |
| `seedream` | BytePlus／火山方舟 **Seedream**（`seedream-5-0`、`doubao-seedream-4-0`） |
| `fal-flux` | **fal.ai FLUX**（`fal-ai/flux-pro/v1.1-ultra`） |
| `bfl-flux` | **Black Forest Labs 官方**（`flux-pro-1.1-ultra`、`flux-kontext-max`） |
| `recraft` | **Recraft V3**（`recraftv3`） |
| `ideogram` | **Ideogram V3**（`V_3`） |
| `stability` | **Stability AI Ultra**（SD 3.5／Ultra） |
| `siliconflow-image` | **SiliconFlow 硅基流動**（`Kwai-Kolors/Kolors`、`Qwen/Qwen-Image`） |
| `zhipu-image` | 智譜 **CogView-4** |
| `wanx-image` | 阿里百煉 **萬相／Qwen-Image** |
| `xai-image` | **xAI Grok Aurora**（`grok-2-image-1212`） |
| `comfyui` | 本機 **ComfyUI** 出圖工作流 |
| `sd-webui` | 本機 **Stable Diffusion WebUI**（AUTOMATIC1111／Forge `/sdapi/v1/txt2img`） |

## LLM 對話預設（`llmProvider` — 24 款）

| 分類 | 預設代號 |
|------|----------|
| **推薦首選** | `grok-gateway`（**預設** · `http://127.0.0.1:3847/v1`）、`openai`、`openrouter`、`anthropic`、`google-openai` |
| **國際與極速推理雲** | `xai`、`groq`、`together`、`fireworks`、`cerebras`、`sambanova`、`mistral`、`perplexity`、`nvidia-nim`、`github-models` |
| **亞洲與中英劇本旗艦** | `deepseek`、`kimi`（Moonshot）、`qwen`（通義千問）、`zhipu`（智譜 GLM）、`doubao`（火山豆包）、`stepfun`（階躍星辰）、`minimax`、`siliconflow` |
| **本機與自訂端點** | `ollama`、`lmstudio`、`vllm`（vLLM／SGLang）、`custom`（任意 OpenAI-compatible URL） |

## 角色專屬聲線庫與 TTS 供應商（`v2.1.0`）

可為每位角色獨立綁定（`profileJson.voiceConfig`）或在設定頁配置全域預設，支援 `media:previewTts` 即時試聽及匯出成片自動混音：

| 引擎 | 說明 |
|------|------|
| `system` | 免金鑰本機系統語音（macOS `say`、Windows SAPI、Linux `espeak-ng`） |
| `openai` | OpenAI `/v1/audio/speech`（`gpt-4o-mini-tts`、`tts-1-hd`） |
| `elevenlabs` | ElevenLabs `eleven_multilingual_v2` 高表現力角色配音 |
| `fish-audio` | Fish Audio `/v1/tts`（`speech-1.6`） |
| `minimax` | MiniMax T2A v2（`speech-02-hd`） |

## 設定旋鈕

| 鍵 | 預設 | 含義 |
|----|------|------|
| `videoPollMs` | 2000 | 輪詢間隔 |
| `videoTimeoutSec` | 300 | 單 job 逾時 |
| `videoMaxRetries` | 3 | 重試 |
| `videoConcurrency` | 1 | 並行（`chain-end` 連續會強制為 1） |
| `aspectRatio` | `16:9` | 比例 |
| `continuityMode` | `storyboard` | `chain-end` 等待上一段片尾 |
| `motionPriority` | `default` | `action` 提高已綁定動作板 |
| `generateAudio` | false | 為 true 時 Seedance `--with_audio`／`generate_audio`；gctoac 1.7+ `voices[]` → `reference_to_video` |
| `grokVideoVoice` | `ara` | 啟用原生音訊時 gctoac 預設聲線 |
| `preserveClipAudio` | false | 匯出保留片段音訊，不以 `-an` 剝除 |
| `lookPackId` | `follow-asset` | 內建配方快照 |

另有：`burnSubtitles`、`ttsEnabled`、`bgmPath`、`duckRatio`、轉場 `cut`|`fade`、`advancedIdentity`、`identityCollage`。

## 診斷

- 設定 → **測試 Chat**／模型列表  
- `instant-drama ai status --json` · `instant-drama media check-ffmpeg --json`  
- 支援報告會遮罩 API key  

## 相關

- [grok-gateway-ZH.md](./grok-gateway-ZH.md) · [architecture-ZH.md](./architecture-ZH.md) · [../README-ZH.md](../README-ZH.md)
