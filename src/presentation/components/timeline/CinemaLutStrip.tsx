/**
 * DaVinci Resolve / ShotDeck style Interactive Visual LUT Strip & 5-Swatch Palette Bar.
 */
import { useTranslation } from 'react-i18next'
import {
  COLOR_LUT_CATALOG,
  COLOR_LUT_IDS,
  FILM_GRAIN_LEVELS,
  type ColorLutId,
  type FilmGrainLevel
} from '../../../domain/colorGrading'

export interface CinemaLutStripProps {
  colorLut: ColorLutId
  filmGrain: FilmGrainLevel
  onChangeLut: (lut: ColorLutId) => void
  onChangeGrain: (grain: FilmGrainLevel) => void
}

export function CinemaLutStrip({
  colorLut,
  filmGrain,
  onChangeLut,
  onChangeGrain
}: CinemaLutStripProps): JSX.Element {
  const { t } = useTranslation()
  const activeSpec = COLOR_LUT_CATALOG[colorLut]

  return (
    <section
      data-testid="cinema-lut-strip"
      className="idm-darkroom-glass rounded-2xl border border-ink-800/85 bg-ink-950/75 px-4 py-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-brand-500/15 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-mint-300">
            COLOR LUT
          </span>
          <span className="text-xs font-semibold text-ink-100">
            {t('lut.stripTitle', {
              defaultValue: '電影調色風格與色彩基因色票'
            })}
          </span>
          {/* ShotDeck 5-Swatch DNA Bar */}
          <div
            className="ml-1 inline-flex items-center overflow-hidden rounded-full border border-white/15 p-0.5"
            title={activeSpec.swatches.join(' · ')}
          >
            {activeSpec.swatches.map((hex) => (
              <span
                key={hex}
                className="h-3.5 w-5 first:rounded-l-full last:rounded-r-full"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <span className="hidden font-mono text-[10px] text-ink-500 xl:inline">
            {activeSpec.swatches.join(' · ')}
          </span>
        </div>

        {/* 35mm Film Grain Selector */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-ink-400">
            {t('lut.grainLabel', { defaultValue: '底片顆粒' })}:
          </span>
          {FILM_GRAIN_LEVELS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onChangeGrain(g)}
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                filmGrain === g
                  ? 'border-mint-400/60 bg-mint-500/15 text-mint-200'
                  : 'border-ink-700/80 bg-ink-900/70 text-ink-400 hover:text-ink-100'
              }`}
            >
              {t(`lut.grain.${g}`, {
                defaultValue:
                  g === 'none'
                    ? '無顆粒'
                    : g === 'subtle'
                      ? '細膩微粒'
                      : '35mm 菲林感'
              })}
            </button>
          ))}
        </div>
      </div>

      {/* Horizontal Visual LUT Cards */}
      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
        {COLOR_LUT_IDS.map((id) => {
          const spec = COLOR_LUT_CATALOG[id]
          const active = colorLut === id
          return (
            <button
              key={id}
              type="button"
              data-testid={`lut-chip-${id}`}
              onClick={() => onChangeLut(id)}
              className={`group flex shrink-0 items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition ${
                active
                  ? 'border-mint-400/65 bg-gradient-to-r from-brand-950/90 to-mint-950/55 text-mint-100 shadow-glow-fusion'
                  : 'border-ink-800/80 bg-ink-900/60 text-ink-300 hover:border-ink-600 hover:text-ink-50'
              }`}
            >
              <span
                className="h-5 w-7 shrink-0 rounded-md border border-white/15 shadow-inner transition-transform group-hover:scale-105"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${spec.swatches[1]} 0%, ${spec.swatches[2]} 52%, ${spec.swatches[3]} 100%)`
                }}
              />
              <span className="text-[11px] font-semibold">
                {t(spec.labelKey, { defaultValue: spec.defaultLabel })}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
