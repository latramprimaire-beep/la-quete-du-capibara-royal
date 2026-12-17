import React from 'react';
import { Crown, Play, Settings, Shield, Sword } from 'lucide-react';
import { getPresetConfig } from '../game/pedagogy';
import { DifficultyPreset, HeroGender, PedagogyConfig } from '../game/types';

interface TitleScreenProps {
  heroGender: HeroGender;
  config: PedagogyConfig;
  totalStars: number;
  onSelectGender: (g: HeroGender) => void;
  onUpdateConfig: (next: PedagogyConfig) => void;
  onOpenParentMenu: () => void;
  onStartGame: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  heroGender,
  config,
  totalStars,
  onSelectGender,
  onUpdateConfig,
  onOpenParentMenu,
  onStartGame,
}) => {
  const applyPreset = (preset: DifficultyPreset) => {
    const patch = getPresetConfig(preset);
    onUpdateConfig({ ...config, ...patch });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-start p-6 sm:p-10">
      <div className="pointer-events-auto w-full max-w-lg rounded-2xl border border-amber-500/25 bg-[#141824]/92 p-6 shadow-2xl sm:p-8">
        {/* Subtle Kicker */}
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-amber-300">
          <Crown className="h-4 w-4" />
          <span>Aventure mathématique en 3D</span>
          {totalStars > 0 && (
            <>
              <span className="text-slate-500">·</span>
              <span className="tabular-nums text-slate-200">{totalStars} étoiles acquises</span>
            </>
          )}
        </div>

        <h1 className="font-display text-3xl font-bold leading-tight text-[#FBF7EE] sm:text-4xl [text-wrap:balance]">
          La Quête du Capybara Royal
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
          Explorez trois étages du donjon, désamorcez des pièges anciens et brisez les boucliers des
          gardiens grâce à vos tables pour libérer le Capybara Royal !
        </p>

        {/* Hero Selection */}
        <div className="mt-6">
          <div className="mb-2 text-xs font-semibold text-slate-300">
            Choisissez votre personnage
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onSelectGender('chevalier')}
              className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                heroGender === 'chevalier'
                  ? 'border-sky-400 bg-sky-500/15 text-white'
                  : 'border-white/10 bg-[#1B2030] text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-500/20 text-sky-300">
                <Sword className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold">Chevalier Aldric</div>
                <div className="truncate text-xs text-slate-400">Écu d&apos;azur &amp; panache</div>
              </div>
            </button>

            <button
              onClick={() => onSelectGender('chevaliere')}
              className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-colors ${
                heroGender === 'chevaliere'
                  ? 'border-emerald-400 bg-emerald-500/15 text-white'
                  : 'border-white/10 bg-[#1B2030] text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
                <Shield className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold">Chevalière Éléonore</div>
                <div className="truncate text-xs text-slate-400">Cimier d&apos;or &amp; émeraude</div>
              </div>
            </button>
          </div>
        </div>

        {/* Quick Difficulty Picker */}
        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-300">
            <span>Niveau des tables</span>
            <span className="font-math text-amber-300">
              Tables {config.selectedTables[0]}–{config.selectedTables[config.selectedTables.length - 1]}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'apprenti', label: 'Apprenti (1–5)' },
                { id: 'ecuyer', label: 'Écuyer (2–9)' },
                { id: 'maitre', label: 'Maître (3–12)' },
              ] as const
            ).map((lvl) => (
              <button
                key={lvl.id}
                onClick={() => applyPreset(lvl.id)}
                className={`whitespace-nowrap rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                  config.preset === lvl.id
                    ? 'border-amber-400 bg-amber-500 text-slate-950'
                    : 'border-white/10 bg-[#1B2030] text-slate-300 hover:border-white/25'
                }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={onStartGame}
            className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-amber-500 px-6 py-3.5 text-base font-bold text-slate-950 shadow-lg transition-colors hover:bg-amber-400"
          >
            <Play className="h-5 w-5 fill-current" />
            Partir à l&apos;aventure
          </button>

          <button
            onClick={onOpenParentMenu}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/15 bg-[#1B2030] px-4 py-3.5 text-sm font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white"
          >
            <Settings className="h-4 w-4 text-amber-400" />
            Parents / Tables
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span>Z/S ou ↑/↓ : avancer case par case · Q/D ou ←/→ : quart de tour</span>
          <span>·</span>
          <span>Réponses : clic sur les rectangles</span>
        </div>
      </div>
    </div>
  );
};
