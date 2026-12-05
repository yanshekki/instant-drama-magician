# Video, image, chat & TTS providers (`v2.1.0`)

> **Language:** [English](./video-providers.md) · [中文](./video-providers-ZH.md)

Settings live in `settings.json` under userData / `IDM_DATA_DIR`. Types: `src/types/settings.ts`, presets: `src/domain/openaiCompatible.ts`, cloud image adapters: `src/infrastructure/ai/cloudImageAdapters.ts`, cloud async video adapters: `src/infrastructure/ai/video/CloudAsyncVideoProvider.ts`, TTS engines: `src/infrastructure/audio/TtsProvider.ts`.

## Video mode (`videoMode`)

| Mode | Behavior |
|------|----------|
| `auto` | Prefer live HTTP video; on failure fall back to FFmpeg **stub** color clips |
| `http` | Always use configured video HTTP provider |
| `stub` | Color / placeholder clips only (no model) |

## Video provider (`videoProvider` — 14 presets + `same-as-llm` / `stub`)

| Value | Behavior |
|-------|----------|
| `same-as-llm` | Inherit chat base URL / key when capable |
| `stub` | Placeholders |
| `grok-gateway` | Grok local gateway `/v1/videos` |
| `seedance` | ByteDance / Volcengine / BytePlus **Ark Seedance** (`seedance-2-0`, `doubao-seedance-1-0-pro`, etc.) |
| `openai-sora` | OpenAI **Sora 2** (`sora-2`, `sora-2-pro`) |
| `google-veo` | Google Gemini **Veo 3.1** (`veo-3.1-generate-preview`) |
| `kling` | **Kling Official** (`kling-v2-master`) |
| `runway` | **Runway Gen-4** (`gen4_turbo`) |
| `luma` | **Luma Dream Machine Ray 2** (`ray-2`) |
| `minimax-video` | **MiniMax Hailuo** (`MiniMax-Hailuo-02`) |
| `wan-video` | Alibaba DashScope **Wan 2.6** (`wan2.6-i2v`) |
| `zhipu-video` | Zhipu **CogVideoX** (`cogvideox-2`) |
| `siliconflow-video` | **SiliconFlow** (`Wan-AI/Wan2.2-I2V-A14B`) |
| `fal-video` | **fal.ai Multi-Video Hub** (Veo / Kling / Wan / Hunyuan / PixVerse / Pika) |
| `comfyui-video` | Local **ComfyUI** video workflow |
| `custom` | Any OpenAI-style `/v1/videos` async HTTP endpoint |

### Grok CLI OpenAI Videos

1. `POST {baseUrl}/videos` with `seconds` **6 or 10**  
2. Poll `GET {baseUrl}/videos/{id}` until `completed`  
3. Download `GET {baseUrl}/videos/{id}/content`  

Optional: `aspect_ratio` (default `16:9`), `source_document_id` after uploading a character ref. With Settings `generateAudio`, **gctoac 1.7.4+** also sends `voices[]` (max 3: `ara` `eve` `leo` `rex` `sal` `mio`) and switches the job to **`reference_to_video`** — that **leaves first-frame `image_to_video` lock**. Chain-end `last_frame` remains Seedance-only (Grok ignores `lastFramePath`). Old gateways that reject `voices` get one retry without them (Activity Log: voices dropped). IDM does **not** call `/v1/audio/speech` (still mock). See [grok-gateway.md](./grok-gateway.md).

### Seedance (Volcengine Ark / BytePlus)

- Base e.g. `https://ark.cn-beijing.volces.com/api/v3`  
- Default model example: `doubao-seedance-1-0-pro`  
- Requires Ark API key; **not** Grok `/v1/videos` protocol  

## Duration snap

`snapVideoSeconds(d)`: **`d >= 8 → 10`**, else **`6`**. Timeline UI only offers 6s / 10s for AI clips.

## Spatial stills then I2V

Grok and Seedance 1.0 still take **one** first-frame image (`refImagePath`), plus Seedance `lastFramePath`. They do **not** ingest a clay playblast movie plus many identity stills in one job. `spatial:*` attaches a **PNG** so MediaGen can lock blocking on the **storyboard still**; video then uses that still (or the dressed identity still) as first frame. Opting into clay-as-first-frame **weakens face lock**. See [blender.md](./blender.md).

## Image provider (`imageProvider` — 15 presets + `same-as-llm`)

| Value | Behavior |
|-------|----------|
| `same-as-llm` | Use chat endpoint when capable |
| `grok-gateway` | Grok gateway `/v1/images/generations` & `/edits` |
| `openai-image` | OpenAI **GPT Image** (`gpt-image-1.5`, `gpt-image-1`) |
| `google-imagen` | Google **Imagen / Nano Banana** |
| `seedream` | BytePlus / Volcengine **Ark Seedream** (`seedream-5-0`, `doubao-seedream-4-0`) |
| `fal-flux` | **fal.ai FLUX** (`fal-ai/flux-pro/v1.1-ultra`) |
| `bfl-flux` | **Black Forest Labs Official** (`flux-pro-1.1-ultra`, `flux-kontext-max`) |
| `recraft` | **Recraft V3** (`recraftv3`) |
| `ideogram` | **Ideogram V3** (`V_3`) |
| `stability` | **Stability AI Ultra** (SD 3.5 / Ultra) |
| `siliconflow-image` | **SiliconFlow** (`Kwai-Kolors/Kolors`, `Qwen/Qwen-Image`) |
| `zhipu-image` | Zhipu **CogView-4** |
| `wanx-image` | Alibaba DashScope **Wanx / Qwen-Image** |
| `xai-image` | **xAI Grok Aurora** (`grok-2-image-1212`) |
| `comfyui` | Local **ComfyUI** workflow |
| `sd-webui` | Local **Stable Diffusion WebUI** (AUTOMATIC1111 / Forge `/sdapi/v1/txt2img`) |

## LLM chat presets (`llmProvider` — 24 presets)

| Category | Presets |
|----------|---------|
| **Recommended** | `grok-gateway` (**Default** · `http://127.0.0.1:3847/v1`), `openai`, `openrouter`, `anthropic`, `google-openai` |
| **Global & Fast Cloud** | `xai`, `groq`, `together`, `fireworks`, `cerebras`, `sambanova`, `mistral`, `perplexity`, `nvidia-nim`, `github-models` |
| **Asia / CJK Flagships** | `deepseek`, `kimi` (Moonshot), `qwen` (DashScope), `zhipu` (GLM), `doubao` (Volcengine Ark), `stepfun`, `minimax`, `siliconflow` |
| **Local & Custom** | `ollama`, `lmstudio`, `vllm` (vLLM / SGLang), `custom` (any OpenAI-compatible URL) |

## Character Voice Bank & TTS providers (`v2.1.0`)

Configured per-character (`profileJson.voiceConfig`) or globally in Settings, previewed via `media:previewTts` and mixed on final export:

| Engine | Notes |
|--------|-------|
| `system` | Zero-key offline OS speech (`say` on macOS, SAPI on Windows, `espeak-ng` on Linux) |
| `openai` | OpenAI `/v1/audio/speech` (`gpt-4o-mini-tts`, `tts-1-hd`) |
| `elevenlabs` | ElevenLabs `eleven_multilingual_v2` expressive character voices |
| `fish-audio` | Fish Audio `/v1/tts` (`speech-1.6`) |
| `minimax` | MiniMax T2A v2 (`speech-02-hd`) |

## Settings knobs

| Key | Default | Meaning |
|-----|---------|---------|
| `videoPollMs` | 2000 | Job poll interval |
| `videoTimeoutSec` | 300 | Per-job timeout |
| `videoMaxRetries` | 3 | Retries |
| `videoConcurrency` | 1 | Parallel video jobs (`chain-end` continuity forces 1) |
| `aspectRatio` | `16:9` | Aspect |
| `continuityMode` | `storyboard` | `chain-end` waits for previous end-frame |
| `motionPriority` | `default` | `action` raises bound motion boards |
| `generateAudio` | false | Seedance `--with_audio` / `generate_audio`; gctoac 1.7+ `voices[]` → `reference_to_video` |
| `grokVideoVoice` | `ara` | Default Grok preset voice when native audio is on |
| `preserveClipAudio` | false | Export keeps clip audio instead of `-an` |
| `lookPackId` | `follow-asset` | Built-in recipe snapshot |

Also: `burnSubtitles`, `ttsEnabled`, `bgmPath`, `duckRatio`, transition `cut`|`fade`, `advancedIdentity`, `identityCollage`.

## Diagnostics

- Settings → **Test Chat** / model list  
- `instant-drama ai status --json` · `instant-drama media check-ffmpeg --json`  
- Support report redacts API keys  

## Related

- [grok-gateway.md](./grok-gateway.md) · [architecture.md](./architecture.md) · [../README.md](../README.md)
