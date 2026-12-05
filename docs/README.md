# Documentation index · InstantDrama Magician

> **Language:** [English](./README.md) · [中文](./README-ZH.md)

Product version **2.1.0** · Vendor **YSK Limited** · Contact **[email@ysk.hk](mailto:email@ysk.hk)**

**Convention:** files **without** `-ZH` are English; files **with** `-ZH` are Chinese. Each pair must cover the same topics and facts.

## All document pairs

| English | Chinese | Topic |
|---------|---------|--------|
| [../README.md](../README.md) | [../README-ZH.md](../README-ZH.md) | Product README + screenshots |
| [README.md](./README.md) | [README-ZH.md](./README-ZH.md) | This index |
| [project-brief.md](./project-brief.md) | [project-brief-ZH.md](./project-brief-ZH.md) | Product specification |
| [architecture.md](./architecture.md) | [architecture-ZH.md](./architecture-ZH.md) | Architecture |
| [cli.md](./cli.md) | [cli-ZH.md](./cli-ZH.md) | CLI `instant-drama` |
| [blender.md](./blender.md) | [blender-ZH.md](./blender-ZH.md) | Blender spatial add-on |
| [agent-cli.md](./agent-cli.md) | [agent-cli-ZH.md](./agent-cli-ZH.md) | Agents |
| [self-host.md](./self-host.md) | [self-host-ZH.md](./self-host-ZH.md) | Web remote |
| [grok-gateway.md](./grok-gateway.md) | [grok-gateway-ZH.md](./grok-gateway-ZH.md) | Grok Gateway |
| [video-providers.md](./video-providers.md) | [video-providers-ZH.md](./video-providers-ZH.md) | Video / image providers |
| [soulmd-hub.md](./soulmd-hub.md) | [soulmd-hub-ZH.md](./soulmd-hub-ZH.md) | SoulMD Hub |
| [commercial.md](./commercial.md) | [commercial-ZH.md](./commercial-ZH.md) | Commercial release path |
| [release.md](./release.md) | [release-ZH.md](./release-ZH.md) | Release checklist |
| [legal.md](./legal.md) | [legal-ZH.md](./legal-ZH.md) | Legal versioning |
| [testing.md](./testing.md) | [testing-ZH.md](./testing-ZH.md) | Testing |
| [media-gen-deprecations.md](./media-gen-deprecations.md) | [media-gen-deprecations-ZH.md](./media-gen-deprecations-ZH.md) | MediaGen path deprecations |
| [beta.md](./beta.md) | [beta-ZH.md](./beta-ZH.md) | Historical beta |
| [production-ux.md](./production-ux.md) | [production-ux-ZH.md](./production-ux-ZH.md) | Historical production UX |
| [rc.md](./rc.md) | [rc-ZH.md](./rc-ZH.md) | Historical RC |
| [../skills/idm/SKILL.md](../skills/idm/SKILL.md) | [../skills/idm/SKILL-ZH.md](../skills/idm/SKILL-ZH.md) | OpenClaw skill |
| [../resources/README.md](../resources/README.md) | [../resources/README-ZH.md](../resources/README-ZH.md) | App icons |


## Canonical facts

| Fact | Value |
|------|--------|
| App version | `2.1.0` (`package.json`) |
| IPC / CLI channels | **195** (shared `registerAllHandlers`) |
| Legal copy version | `LEGAL_VERSION` **1.0.0** (`src/domain/legal.ts`) |
| Default LLM | Grok Gateway `http://127.0.0.1:3847/v1` (+ **24** chat / **15** image / **14** video / **5** TTS presets) |
| Director workspace | 3-in-1: Storyboard (`/storyboard` default) · Flow (`/timeline-v2`) · Track (`/timeline`) |
| AI clip duration | **6 or 10** seconds only (Grok-style video) |
| FFmpeg | **Bundled** via `ffmpeg-static`; override with `FFMPEG_PATH` |
| Packaged userData (Linux) | `~/.config/instant-drama-magician/` |
| Dev userData (Linux) | Same OS folder (`~/.config/instant-drama-magician/`) unless `IDM_DATA_DIR` / `IDM_PROFILE` |
| Contact email | **email@ysk.hk** |
| UI locales | 10: en, zh-HK, zh-CN, es, hi, ar, pt-BR, fr, ja, ru |

When code changes any of the above, update **both** language files in the same PR.

## Product screenshots

Full gallery (stories → chapters → cast → comics → key art → timeline → settings) lives in the root [README](../README.md#ui-screenshots). The timeline pipeline is the same story as three desks:

<p align="center">
  <img src="../src/assets/screen/7.png" alt="Timeline pipeline board" width="100%">
</p>

