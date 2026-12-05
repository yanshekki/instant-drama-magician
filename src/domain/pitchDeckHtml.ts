/**
 * Pure Showrunner Pitch Deck & Printable Storyboard Call-Sheet HTML Builder (S5).
 */
import {
  formatCinemaRigBadge,
  formatSmpteTimecode,
  readShotStudioMeta
} from './cinemaRig'
import { COLOR_LUT_CATALOG, type ColorLutId } from './colorGrading'
import { isSfxCueId, SFX_CUE_CATALOG } from './pacingAndSfx'

export interface PitchDeckInput {
  storyTitle: string
  styleNote?: string | null
  aspectRatio: string
  colorLut: ColorLutId
  totalDurationSec: number
  characters: ReadonlyArray<{
    name: string
    description?: string | null
    costume?: string | null
  }>
  scenes: ReadonlyArray<{
    sceneNumber: number
    title?: string | null
    description: string
  }>
  shots: ReadonlyArray<{
    startTime: number
    endTime: number
    dialogue?: string | null
    beatContentJson?: string | null
    characterName?: string
    sceneTitle?: string
  }>
}

function escHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function buildPitchDeckHtml(input: PitchDeckInput): string {
  const lut = COLOR_LUT_CATALOG[input.colorLut]
  const swatchesHtml = lut.swatches
    .map(
      (hex) =>
        `<div class="swatch"><span class="chip" style="background:${hex}"></span><code>${hex}</code></div>`
    )
    .join('')

  const castHtml =
    input.characters.length > 0
      ? input.characters
          .map(
            (c) =>
              `<div class="card"><h4>${escHtml(c.name)}</h4><p>${escHtml(
                c.description || ''
              )}</p>${
                c.costume
                  ? `<small>Wardrobe: ${escHtml(c.costume)}</small>`
                  : ''
              }</div>`
          )
          .join('')
      : '<p class="muted">No cast linked yet.</p>'

  const scenesHtml =
    input.scenes.length > 0
      ? input.scenes
          .map(
            (s) =>
              `<div class="card"><h4>#${s.sceneNumber} ${escHtml(
                s.title || 'Scene'
              )}</h4><p>${escHtml(s.description)}</p></div>`
          )
          .join('')
      : '<p class="muted">No scenes linked yet.</p>'

  const shotsRows = input.shots
    .map((sh, i) => {
      const meta = readShotStudioMeta(sh.beatContentJson)
      const rigBadge = meta.cinemaRig
        ? formatCinemaRigBadge(meta.cinemaRig)
        : 'Standard Prime'
      const sfxBadge = isSfxCueId(meta.sfxCueId)
        ? `${SFX_CUE_CATALOG[meta.sfxCueId].icon} ${SFX_CUE_CATALOG[meta.sfxCueId].defaultLabel}`
        : '—'
      const dur = Math.max(0.5, Math.round((sh.endTime - sh.startTime) * 10) / 10)
      return `<tr>
        <td class="mono">#${String(i + 1).padStart(2, '0')}</td>
        <td class="mono">${formatSmpteTimecode(sh.startTime)} (${dur}s)</td>
        <td>${escHtml(sh.characterName || '—')} / ${escHtml(sh.sceneTitle || '—')}</td>
        <td class="mono">${escHtml(rigBadge)}</td>
        <td>${escHtml(sfxBadge)}</td>
        <td>${escHtml(sh.dialogue || '—')}</td>
      </tr>`
    })
    .join('')

  return `<!DOCTYPE html>
<html lang="zh-HK">
<head>
<meta charset="utf-8" />
<title>${escHtml(input.storyTitle)} — Showrunner Pitch Deck</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background:#050810; color:#f8fafc; margin:0; padding:40px; }
  .wrap { max-width:1080px; margin:0 auto; }
  .hero { border:1px solid #1e293b; border-radius:20px; padding:28px; background:linear-gradient(135deg,#0b111e,#0a1636); }
  .badge { display:inline-block; padding:3px 10px; border-radius:999px; font-size:11px; background:#064e3b; color:#6ee7b7; margin-right:8px; }
  h1 { margin:12px 0 8px; font-size:28px; }
  h2 { margin-top:32px; font-size:16px; letter-spacing:0.06em; text-transform:uppercase; color:#38bdf8; }
  .swatches { display:flex; gap:12px; margin-top:14px; flex-wrap:wrap; }
  .swatch { display:flex; align-items:center; gap:6px; background:#0b111e; padding:4px 10px; border-radius:999px; border:1px solid #1e293b; font-size:12px; }
  .chip { width:16px; height:16px; border-radius:50%; display:inline-block; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(240px,1fr)); gap:14px; }
  .card { border:1px solid #1e293b; border-radius:14px; padding:14px; background:#0b111e; }
  .card h4 { margin:0 0 6px; color:#5eead4; }
  .card p { margin:0; font-size:13px; color:#cbd5e1; }
  .card small { display:block; margin-top:6px; color:#94a3b8; }
  table { width:100%; border-collapse:collapse; margin-top:12px; font-size:13px; }
  th, td { border-bottom:1px solid #1e293b; padding:10px 8px; text-align:left; vertical-align:top; }
  th { color:#94a3b8; font-size:11px; text-transform:uppercase; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size:12px; color:#67e8f9; }
  @media print {
    body { background:#fff; color:#0f172a; padding:16px; }
    .hero, .card { background:#f8fafc; border-color:#cbd5e1; }
    .card h4, h2, .mono { color:#0f172a; }
    .card p { color:#334155; }
  }
</style>
</head>
<body>
  <div class="wrap">
    <section class="hero">
      <span class="badge">INSTANTDRAMA STUDIO PRO v2.1.0</span>
      <span class="badge">${escHtml(input.aspectRatio)}</span>
      <span class="badge">${input.totalDurationSec.toFixed(1)}s · ${input.shots.length} Shots</span>
      <h1>${escHtml(input.storyTitle)}</h1>
      <p>${escHtml(input.styleNote || 'Cinematic visual bible & deterministic storyboard package.')}</p>
      <div class="swatches">${swatchesHtml}</div>
    </section>

    <h2>Cast & Character Bible</h2>
    <div class="grid">${castHtml}</div>

    <h2>Locations & Set Plates</h2>
    <div class="grid">${scenesHtml}</div>

    <h2>Master Storyboard & Camera Call-Sheet</h2>
    <table>
      <thead>
        <tr>
          <th>Shot</th>
          <th>SMPTE / Dur</th>
          <th>Cast / Scene</th>
          <th>Optical Rig</th>
          <th>SFX Cue</th>
          <th>Dialogue & Action</th>
        </tr>
      </thead>
      <tbody>${shotsRows}</tbody>
    </table>
  </div>
</body>
</html>`
}
