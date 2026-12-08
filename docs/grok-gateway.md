# InstantDrama ↔ Subscription Connectors & OpenAI-Compatible LLM

> **Language:** [English](./grok-gateway.md) · [中文](./grok-gateway-ZH.md)

The app uses one unified **OpenAI-compatible** client (`/v1/models` · `/v1/chat/completions`), plus built-in zero-risk subscription connectors for **Grok Ultra / SuperGrok** and **Google AI Ultra** (no discontinued `gctoac` dependency required).

| Preset | Base URL example | Auth / Key |
|--------|------------------|------------|
| **Grok Ultra / SuperGrok (Built-in Bridge)** (default) | `http://127.0.0.1:3847/v1` | Ephemeral local `gk_live_…` + official `grok login` OAuth |
| **Hermes Subscription Proxy** | `http://127.0.0.1:8645/v1` | Local `hermes proxy start` (`sk-hermes-local`) |
| **Google Gemini (Google AI Ultra)** | `https://generativelanguage.googleapis.com/v1beta/openai` | Monthly Ultra AI Studio key (`AIza…`) + Antigravity `agy` Skill |
| **OpenAI** | `https://api.openai.com/v1` | `sk-…` |
| **Custom / Cloud** | See Settings catalog | Vendor Bearer |

Full image/video providers (Veo 3.1, Nano Banana, Seedance/Seedream, Kling, fal.ai…): [video-providers.md](./video-providers.md).

## 1. Built-in Grok Subscription Bridge (replaces `gctoac`)

External `grok-cli-to-openai-compatible` (`gctoac`) has been retired and completely removed. InstantDrama now includes an **in-process loopback bridge (`127.0.0.1:3847`)**:

1. Requires only the official unmodified **Grok Build** CLI (`grok`).
2. **Strictly loopback (`127.0.0.1`)**: never binds to `0.0.0.0`, preventing LAN exposure or accidental credential sharing.
3. **One-Click OAuth Sign-In**:
   - Desktop: clicks **One-Click Browser Sign-In** → runs `grok login --oauth` (`accounts.x.ai`).
   - Web Remote / Headless: clicks **Sign In with Device Code** → runs `grok login --device-auth` and displays the short verification code in Settings.
   - InstantDrama never reads, parses, or uploads `~/.grok/auth.json`.
4. **Full Multimodal Pipeline**:
   - `GET /v1/models` & `POST /v1/chat/completions` (auto-switches large vision payloads to `--prompt-file` to prevent `E2BIG`).
   - `POST /v1/images/generations` & `POST /v1/images/edits` via `grok` built-in `image_gen` / `image_edit`.
   - `POST /v1/documents` + `POST /v1/videos` (6s or 10s `image_to_video`, or `reference_to_video` with preset `voices[]` such as `ara`, `eve`, `leo`, `rex`, `sal`, `mio`).

## 2. Hermes Local Subscription Proxy (`:8645`)

If you already run **Hermes Agent** with `hermes proxy start` (`http://127.0.0.1:8645/v1`), pick **Hermes Subscription Proxy** (or click the detected Hermes banner in Settings) to connect in one click.

## 3. Google AI Ultra & Antigravity (`agy`) Safe-Harbor Setup

To comply 100% with Google's **Antigravity Additional Terms of Service (Section 6 Safe Harbor)** with zero account risk:

1. **Gemini Chat + Nano Banana Image + Veo 3.1 Video**:
   - Open Settings → **Google Gemini** → click **Claim Credits & Get Key (AI Studio)** to claim your bundled monthly Google AI Ultra developer credits (\$40–\$100/mo).
   - Paste your `AIza…` key and click **Sync Key to Chat + Image + Veo 3.1** to enable all three channels at once.
2. **Google Antigravity (`agy`) Director Skill & `⌘J` Subagent**:
   - Click **One-Click Install Antigravity Director Skill** to install the 195-channel `instant-drama` skill into `~/.gemini/config/skills/instant-drama/SKILL.md`.
   - In **`⌘J` AI Director Copilot**, switch the engine pill to **Google Antigravity (`agy` Ultra)** to invoke the unmodified local `agy -p` binary as a standalone subagent for script breakdown and batch shot revision (never repurposed as a raw `/v1/chat/completions` proxy).

## Related

- [video-providers.md](./video-providers.md) · [cli.md](./cli.md) · Contact [email@ysk.hk](mailto:email@ysk.hk)
