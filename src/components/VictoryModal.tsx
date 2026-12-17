import React from 'react';
import { Award, Crown, RotateCcw, Settings, Star } from 'lucide-react';
import { getOperationShortSymbol } from '../game/pedagogy';
import { HeroGender, SessionStats, TableMastery } from '../game/types';

interface VictoryModalProps {
  heroGender: HeroGender;
  stats: SessionStats;
  mastery: Record<string, TableMastery>;
  onPlayAgain: () => void;
  onOpenParentMenu: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  heroGender,
  stats,
  mastery,
  onPlayAgain,
  onOpenParentMenu,
}) => {
  const accuracy =
    stats.totalQuestions > 0
      ? Math.round((stats.firstTryCorrect / stats.totalQuestions) * 100)
      : 100;

  const practicedRecords = stats.practicedKeys
    .map((k) => mastery[k])
    .filter((m): m is TableMastery => Boolean(m));

  const heroTitle =
    heroGender === 'chevalier' ? 'Chevalier Aldric' : 'Chevalière Éléonore';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-400/40 bg-[#171B26] p-6 text-[#FBF7EE] shadow-2xl sm:p-8">
        <div className="flex items-center gap-3 text-amber-300">
          <Crown className="h-7 w-7" />
          <span className="text-sm font-semibold">Quête accomplie · Bilan de session</span>
        </div>

        <h2 id="victory-title" className="font-display mt-2 text-3xl font-bold text-white">
          Le Capybara Royal est libre !
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          Bravo {heroTitle} ! Grâce à ta maîtrise des tables, le Capybara Royal retrouve sa
          quiétude au milieu des yuzus dorés du Sanctuaire.
        </p>

        {/* Key Session Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-[#1E2332] p-3.5">
            <div className="text-xs text-slate-400">1er essai</div>
            <div className="font-math mt-1 text-2xl font-bold text-emerald-400">
              {accuracy}%
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#1E2332] p-3.5">
            <div className="text-xs text-slate-400">Gardiens vaincus</div>
            <div className="font-math mt-1 text-2xl font-bold text-white">
              {stats.enemiesDefeated}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#1E2332] p-3.5">
            <div className="text-xs text-slate-400">Pièges &amp; coffres</div>
            <div className="font-math mt-1 text-2xl font-bold text-white">
              {stats.trapsDefused}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#1E2332] p-3.5">
            <div className="text-xs text-slate-400">Meilleure série</div>
            <div className="font-math mt-1 text-2xl font-bold text-amber-300">
              {stats.bestStreak}
            </div>
          </div>
        </div>

        {/* Tables Practiced */}
        {practicedRecords.length > 0 && (
          <div className="mt-6">
            <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-amber-300">
              <Award className="h-4 w-4" />
              <span>Tables travaillées pendant l&apos;expédition</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {practicedRecords.map((rec) => (
                <div
                  key={rec.key}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-[#141824] px-3 py-2"
                >
                  <span className="font-math text-xs font-bold text-white">
                    {getOperationShortSymbol(rec.op)} Table {rec.table}
                  </span>
                  <div className="flex gap-0.5">
                    {[1, 2, 3].map((i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i <= rec.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-7 flex flex-wrap gap-3">
          <button
            onClick={onPlayAgain}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
          >
            <RotateCcw className="h-4 w-4" />
            Nouvelle expédition
          </button>
          <button
            onClick={onOpenParentMenu}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1E2332] px-4 py-3 text-sm font-semibold text-slate-200 hover:border-white/30 hover:text-white"
          >
            <Settings className="h-4 w-4 text-amber-400" />
            Bilan complet &amp; tables
          </button>
        </div>
      </div>
    </div>
  );
};
