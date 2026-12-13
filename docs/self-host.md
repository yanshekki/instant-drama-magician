# Self-host — browser control (Web Service)

> **Language:** [English](./self-host.md) · [中文](./self-host-ZH.md)

Run InstantDrama Magician as a **server** and control it from a browser.  
The Electron desktop app remains available; Web and desktop share the same business handlers (**195** channels).

## Requirements

- Node.js 20+
- FFmpeg via `ffmpeg-static` or `FFMPEG_PATH`
- Disk for media library + generations

## Mode A — desktop Settings toggle (recommended)

1. Open the Electron desktop app  
2. **Settings → Application → Web server (browser control)**  
3. Enable (auto-generates a login token)  
4. Copy URL / token and open in a browser  

- **Shares the same userData** as desktop (stories, media, API settings)  
- Server restarts with the app if still enabled  
- Port, localhost/LAN, regenerate token — all in Settings  

Full browser UI needs built SPA: `npm run build:web` (included in packaged builds).

### Mobile / phone browser

- **Navigation:** below `md` (768px) the left rail becomes a **hamburger drawer** — tap ☰ to open, tap the dimmer or a nav link to close.
- **List pages:** one vertical scroll (header fixed; browse + cards scroll). Cards are full-width on narrow screens.
- **Add / Edit:** full-screen sheet; **gallery is collapsed by default** (tap to expand) so the form is always scrollable; **Save / Cancel stay sticky** at the bottom.
- **Upload:** reference images use the browser file picker + `POST /api/upload` (not a native OS dialog).
- **Timeline:** single-column stack + sticky **Generate / Export** bottom bar; Konva width follows the container.
- **Export folder open** is desktop-only; web exports download in the browser when the API returns a download URL.

## Mode B — standalone CLI process

```bash
cd instant-drama-magician
npm install
npm run build:web
npm link   # optional

export IDM_DATA_DIR=/var/lib/instant-drama
export IDM_AUTH_TOKEN='your-long-secret'
export IDM_PORT=8787
export IDM_HOST=0.0.0.0
export DATABASE_URL="file:${IDM_DATA_DIR}/instant-drama.db"
npx prisma db push
instant-drama server start
# Open http://SERVER:8787/ and paste IDM_AUTH_TOKEN

export IDM_URL=http://127.0.0.1:8787
export IDM_TOKEN="$IDM_AUTH_TOKEN"
instant-drama doctor --json
instant-drama stories list --json
```

Local one-shot (build + schema; a token is minted and printed):

```bash
npm run dev:web
# http://127.0.0.1:8787  · paste the printed IDM_AUTH_TOKEN
```

## Environment variables

| Variable | Default | Meaning |
|----------|---------|---------|
| `IDM_DATA_DIR` | `./data` | SQLite, settings.json, media/, logs/ |
| `IDM_PORT` | `8787` | HTTP port |
| `IDM_HOST` | `127.0.0.1` | Bind address (`0.0.0.0` for LAN) |
| `IDM_AUTH_TOKEN` | minted if empty | Bearer token; **always required** unless auth is explicitly disabled |
| `IDM_AUTH_DISABLED` | no | Ignored unless `NODE_ENV=test` / Vitest or `IDM_ALLOW_AUTH_DISABLED=1` |
| `IDM_STATIC_DIR` | `./out/renderer` | SPA static dir |
| `IDM_DATABASE_URL` | `file:$DATA_DIR/instant-drama.db` | Optional override |
| `FFMPEG_PATH` | auto | FFmpeg binary |

Empty token is no longer anonymous, even on loopback. Headless start mints a token, saves it to `settings.json`, and prints `IDM_AUTH_TOKEN=…`. Existing LAN clients that already have a token keep working. Bind `0.0.0.0` (or keep a saved `webServerHost`) when phones/tablets on the LAN should connect.

## API (V1)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health (no auth) |
| POST | `/api/invoke` | `{ "channel": "stories:list", "args": [] }` |
| GET | `/api/media?p=` | Media preview (auth; absolute path on server) |
| GET | `/api/download?p=` | Attachment download |
| POST | `/api/upload?name=` | Raw body upload → `media/uploads/` |
| GET | `/api/channels` | Registered channel list (**195**) |

Browser UI maps `getApi().…` to channel invokes via `HttpAppClient`.

## Desktop vs Web

Business channels use the **same runtime**. Differences are shell UX:

| Feature | Web / self-host |
|---------|-----------------|
| Stories / cast / scenes / props / costumes / timeline / generation / export | ✅ |
| Settings, AI status, models, backup channels | ✅ |
| Media preview / download / upload APIs | ✅ |
| Native OS file dialogs | Via upload API / `IDM_PICK_FILE` substitutes |
| System menu, desktop icon, electron-updater | **Desktop only** |
| Same userData as Electron | Mode A only; Mode B uses `IDM_DATA_DIR` |

If a channel returns `NOT_FOUND`, check version with `GET /api/channels` / `instant-drama channels list` — not “web not ported”.

## Reverse proxy (HTTPS recommended)

```
instant-drama.example.com {
  reverse_proxy 127.0.0.1:8787
}
```

## Security

1. A Bearer token is always required (auto-minted if you omit `IDM_AUTH_TOKEN`)  
2. Prefer bind `127.0.0.1` + reverse proxy TLS; use `IDM_HOST=0.0.0.0` only for LAN  
3. Do not put `?token=` on download URLs — log in once so the HttpOnly cookie is set  
4. Provider API keys only in server `settings.json` (mode `0600`)  
5. Media paths restricted under `media/` and `exports/`  
6. `IDM_AUTH_DISABLED=1` is ignored in production unless `IDM_ALLOW_AUTH_DISABLED=1`  

## Data directory layout

```
$IDM_DATA_DIR/
  instant-drama.db
  settings.json
  media/
  logs/activity.jsonl
```

## Troubleshooting

- **503 SPA not built** → `npm run build:web`  
- **401** → correct token / `IDM_AUTH_TOKEN`  
- **NOT_FOUND channel** → upgrade server; expect **195** channels  
- **FFmpeg** → `ffmpeg-static` or `FFMPEG_PATH`  

## Related

- [cli.md](./cli.md) · [agent-cli.md](./agent-cli.md) · Contact [email@ysk.hk](mailto:email@ysk.hk)
