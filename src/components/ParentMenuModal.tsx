import React, { useState } from 'react';
import { BookOpen, Check, RotateCcw, Settings, Star, X } from 'lucide-react';
import {
  getOperationLabel,
  getPresetConfig,
  masteryKey,
} from '../game/pedagogy';
import {
  DifficultyPreset,
  OperationType,
  PedagogyConfig,
  TableMastery,
} from '../game/types';

interface ParentMenuModalProps {
  config: PedagogyConfig;
  mastery: Record<string, TableMastery>;
  onUpdateConfig: (next: PedagogyConfig) => void;
  onResetMastery: () => void;
  onClose: () => void;
}

export const ParentMenuModal: React.FC<ParentMenuModalProps> = ({
  config,
  mastery,
  onUpdateConfig,
  onResetMastery,
  onClose,
}) => {
  const [tab, setTab] = useState<'reglages' | 'maitrise' | 'conception'>('reglages');

  const toggleOp = (op: OperationType) => {
    const nextOps = { ...config.enabledOps, [op]: !config.enabledOps[op] };
    // Keep at least one operation active
    if (!nextOps.addition && !nextOps.subtraction && !nextOps.multiplication) return;
    onUpdateConfig({
      ...config,
      preset: 'personnalise',
      enabledOps: nextOps,
    });
  };

  const toggleTable = (num: number) => {
    const exists = config.selectedTables.includes(num);
    if (exists && config.selectedTables.length <= 1) return;
    const nextTables = exists
      ? config.selectedTables.filter((t) => t !== num)
      : [...config.selectedTables, num].sort((a, b) => a - b);
    onUpdateConfig({
      ...config,
      preset: 'personnalise',
      selectedTables: nextTables,
    });
  };

  const applyPreset = (preset: DifficultyPreset) => {
    const patch = getPresetConfig(preset);
    onUpdateConfig({
      ...config,
      ...patch,
    });
  };

  const activeOps = (['addition', 'subtraction', 'multiplication'] as OperationType[]).filter(
    (op) => config.enabledOps[op],
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-menu-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-500/30 bg-[#171B26] text-[#FBF7EE] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <Settings className="h-5 w-5 text-amber-400" />
            <h2 id="parent-menu-title" className="font-display text-xl font-semibold">
              Espace Parents &amp; Enseignants
            </h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Fermer le menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-white/10 bg-[#12151E] px-6 py-2.5">
          <button
            onClick={() => setTab('reglages')}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === 'reglages'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            Réglages des tables
          </button>
          <button
            onClick={() => setTab('maitrise')}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === 'maitrise'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            Suivi de maîtrise
          </button>
          <button
            onClick={() => setTab('conception')}
            className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === 'conception'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            Architecture pédagogique
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'reglages' && (
            <div className="space-y-6">
              {/* Difficulty Presets */}
              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-amber-300">
                  Niveau de difficulté
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(
                    [
                      { id: 'apprenti', label: 'Apprenti', desc: '+ et − · Tables 1 à 5' },
                      { id: 'ecuyer', label: 'Écuyer', desc: '+, −, × · Tables 2 à 9' },
                      { id: 'maitre', label: 'Maître Chevalier', desc: '+, −, × · Tables 3 à 12' },
                    ] as const
                  ).map((p) => {
                    const active = config.preset === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => applyPreset(p.id)}
                        className={`rounded-xl border p-3.5 text-left transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-500/15 text-white'
                            : 'border-white/10 bg-[#1E2332] text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div className="font-semibold">{p.label}</div>
                        <div className="mt-1 text-xs text-slate-400">{p.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Operations */}
              <div>
                <h3 className="mb-2.5 text-sm font-semibold text-amber-300">
                  Opérations actives
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {(['addition', 'subtraction', 'multiplication'] as OperationType[]).map((op) => {
                    const active = config.enabledOps[op];
                    return (
                      <button
                        key={op}
                        onClick={() => toggleOp(op)}
                        className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                          active
                            ? 'border-emerald-400/70 bg-emerald-500/15 text-white'
                            : 'border-white/10 bg-[#1E2332] text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <span>{getOperationLabel(op)}</span>
                        {active && <Check className="h-4 w-4 text-emerald-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Table Range 1..12 */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-amber-300">
                    Tables sélectionnées (1 à 12)
                  </h3>
                  <div className="flex gap-2 text-xs">
                    <button
                      onClick={() =>
                        onUpdateConfig({
                          ...config,
                          preset: 'personnalise',
                          selectedTables: [2, 3, 4, 5],
                        })
                      }
                      className="text-slate-300 underline hover:text-white"
                    >
                      Tables 2–5
                    </button>
                    <span className="text-slate-600">·</span>
                    <button
                      onClick={() =>
                        onUpdateConfig({
                          ...config,
                          preset: 'personnalise',
                          selectedTables: [6, 7, 8, 9],
                        })
                      }
                      className="text-slate-300 underline hover:text-white"
                    >
                      Tables 6–9
                    </button>
                    <span className="text-slate-600">·</span>
                    <button
                      onClick={() =>
                        onUpdateConfig({
                          ...config,
                          preset: 'personnalise',
                          selectedTables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
                        })
                      }
                      className="text-slate-300 underline hover:text-white"
                    >
                      Toutes
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((num) => {
                    const selected = config.selectedTables.includes(num);
                    return (
                      <button
                        key={num}
                        onClick={() => toggleTable(num)}
                        className={`font-math h-11 rounded-lg border text-sm font-bold transition-colors ${
                          selected
                            ? 'border-amber-400 bg-amber-500 text-slate-950'
                            : 'border-white/10 bg-[#1E2332] text-slate-400 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sound Setting */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-amber-300">
                  Effets sonores
                </h3>
                <button
                  onClick={() =>
                    onUpdateConfig({ ...config, soundEnabled: !config.soundEnabled })
                  }
                  className={`rounded-xl border px-4 py-2.5 text-xs font-semibold transition-colors ${
                    config.soundEnabled
                      ? 'border-emerald-400/60 bg-emerald-500/15 text-white'
                      : 'border-white/10 bg-[#1E2332] text-slate-400'
                  }`}
                >
                  {config.soundEnabled ? 'Effets sonores : Activés' : 'Effets sonores : Coupés'}
                </button>
              </div>
            </div>
          )}

          {tab === 'maitrise' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-300">
                  Les étoiles (0 à 3) reflètent la réussite au premier essai et la régularité par table.
                </p>
                <button
                  onClick={onResetMastery}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Réinitialiser
                </button>
              </div>

              {activeOps.map((op) => (
                <div key={op} className="rounded-xl border border-white/10 bg-[#1E2332] p-4">
                  <h4 className="mb-3 text-sm font-semibold text-amber-300">
                    {getOperationLabel(op)}
                  </h4>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {config.selectedTables.map((t) => {
                      const rec = mastery[masteryKey(op, t)];
                      const stars = rec?.stars ?? 0;
                      const pct =
                        rec && rec.attempts > 0
                          ? Math.round((rec.firstTryCorrect / rec.attempts) * 100)
                          : null;
                      return (
                        <div
                          key={t}
                          className="flex items-center justify-between rounded-lg border border-white/10 bg-[#141824] px-3 py-2"
                        >
                          <div>
                            <div className="font-math text-sm font-bold text-white">
                              Table {t}
                            </div>
                            <div className="tabular-nums text-[11px] text-slate-400">
                              {pct !== null ? `${pct}% (${rec.attempts} essais)` : 'À explorer'}
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5" aria-label={`${stars} étoiles`}>
                            {[1, 2, 3].map((idx) => (
                              <Star
                                key={idx}
                                className={`h-3.5 w-3.5 ${
                                  idx <= stars
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'conception' && (
            <div className="space-y-4 text-sm leading-relaxed text-slate-300">
              <div className="flex items-center gap-2 text-amber-300">
                <BookOpen className="h-4 w-4" />
                <h3 className="font-semibold">Architecture &amp; Boucle Pédagogique</h3>
              </div>
              <p>
                <strong className="text-white">1. Boucle de jeu :</strong> Exploration en 3D
                (repères visuels, bannières de couleur et mini-carte à brouillard de guerre) →
                Rencontre d&apos;un gardien ou d&apos;un piège → Résolution mathématique en 3D (cristaux
                runiques cliquables ou saisie directe) → Récompense (or, bouclier, soin, indices et
                étoiles de maîtrise).
              </p>
              <p>
                <strong className="text-white">2. Combats &amp; désamorçage sans stress :</strong> Une
                réponse juste déclenche une frappe héroïque. Une erreur fait simplement rebondir le
                coup sur le bouclier et affiche un indice visuel concret (décomposition par 5, passage
                à la dizaine, ou addition à trou) pour comprendre avant de réessayer.
              </p>
              <p>
                <strong className="text-white">3. Algorithme adaptatif :</strong> Les tables
                présentant des erreurs ou moins d&apos;étoiles reçoivent un poids plus élevé lors du
                tirage des rencontres suivantes, tout en conservant un mélange motivant avec les
                tables maîtrisées.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 bg-[#12151E] px-6 py-3.5">
          <button
            onClick={onClose}
            className="rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
          >
            Valider et revenir
          </button>
        </div>
      </div>
    </div>
  );
};
