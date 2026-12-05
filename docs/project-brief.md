# InstantDrama Magician — Professional Project Specification

> **Language:** [English](./project-brief.md) · [中文](./project-brief-ZH.md)

**Project name:** InstantDrama Magician (瞬劇魔法師)  
**Tagline:** AI professional short-drama desktop tool  
**Type:** Cross-platform Electron desktop application  

> ### Status note (v2.1.0)
>
> | Item | Current |
> |------|---------|
> | Version | **2.1.0** |
> | Pages | Stories (chapters + multi-select plot beats + Bento Readiness HUD) · Characters (+ Character Voice Bank) · **Costumes** · Scenes · Props · **Actions** · **3-in-1 Director Workspace** (**Storyboard `/storyboard`** · **Flow `/timeline-v2`** · **Track `/timeline`**) · **Comics** · **Key art** · Activity · Settings (+ `⌘K` Command Palette & `⌘J` AI Director Copilot) |
> | Studio Pro (`v2.1.0`) | Optical Camera Rig Console · Full-Screen Animatic Screening Room (9:16 safe-zone) · 8 Cinema LUTs + 35mm Film Grain · Golden 3s Tension Curve + Procedural WAV SFX · Multi-Take A/B Vault · Showrunner Pitch Deck HTML/PDF |
> | Providers | **24** Chat/LLM · **15** Image · **14** Video · **5** TTS engines |
> | i18n | **10** locales (`2,792` keys); OS completion notifications; native system / director prompts (PromptCatalog + packs); HK / Mainland written Chinese; **photo book** + camera templates; **advanced field-kit chrome** |
> | CLI / Web | Full **195**-channel shared runtime |
> | Contact | **email@ysk.hk** · YSK Limited |
> | User guides | [../README.md](../README.md) · [../README-ZH.md](../README-ZH.md) |
> | Docs index | [README.md](./README.md) |
>
> Sections below preserve the **original bootstrap specification**.

<p align="center">
  <img src="../src/assets/screen/7.png" alt="Timeline pipeline — one story, one board" width="100%">
</p>

## Project goal

Build a professional, modular, extensible AI short-drama generator. Users create characters, scenes, props, and multiple stories on independent pages, then control short-film generation with a **linear timeline**. The system supports idea-to-film workflows and precise timeline management given AI video length limits (6s/10s).

## Core tech stack

- **Frontend:** React 18 + TypeScript + TailwindCSS + Vite  
- **Desktop:** Electron + electron-vite  
- **Database:** SQLite + Prisma  
- **AI:** OpenAI-compatible (default Grok CLI gateway)  
- **i18n:** react-i18next (10 languages today)  
- **Media:** FFmpeg (`ffmpeg-static`), custom timeline UI  

## Architecture

Clean Architecture + feature layers: Presentation · Application · Domain · Infrastructure.  
Shared `registerAllHandlers` powers Electron IPC, Web `/api/invoke`, and CLI `instant-drama invoke`.

## Independent creation pages (original + shipped extras)

1. Stories  
2. Characters (soul.md / SoulMD Hub)  
3. Scenes  
4. Props  
5. **3-in-1 Director Workspace**: Storyboard (`/storyboard`), Flow (`/timeline-v2`), Track (`/timeline`)  
6. **Costumes** (shipped)  
7. **Actions** (shipped)  
8. **Comics** (shipped)  
9. **Key art** (shipped)  
10. **Activity** (shipped)  
11. **Settings** (shipped)  

## Related

- [architecture.md](./architecture.md) · [commercial.md](./commercial.md) · Contact [email@ysk.hk](mailto:email@ysk.hk)
