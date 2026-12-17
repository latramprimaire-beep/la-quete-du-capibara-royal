import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Heart,
  HelpCircle,
  KeyRound,
  Pause,
  Settings,
  Shield,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DungeonFloor,
  EncounterState,
  PlayerHudState,
} from '../game/types';
import { VirtualInput } from './DungeonCanvas';
import { MiniMap } from './MiniMap';

interface GameHudProps {
  hud: PlayerHudState;
  floor: DungeonFloor;
  playerGridX: number;
  playerGridZ: number;
  playerYaw: number;
  exploredSet: Set<string>;
  minimapTick: number;
  encounter: EncounterState | null;
  soundEnabled: boolean;
  nearTrapId: string | null;
  virtualInputRef: React.MutableRefObject<VirtualInput>;
  turnTriggerRef: React.MutableRefObject<'left' | 'right' | null>;
  onAnswer: (value: number) => void;
  onTriggerInteract: () => void;
  onToggleSound: () => void;
  onOpenParentMenu: () => void;
  onTogglePause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  floor,
  playerGridX,
  playerGridZ,
  playerYaw,
  exploredSet,
  minimapTick,
  encounter,
  soundEnabled,
  nearTrapId,
  virtualInputRef,
  turnTriggerRef,
  onAnswer,
  onTriggerInteract,
  onToggleSound,
  onOpenParentMenu,
  onTogglePause,
}) => {
  const setDir = (dir: keyof VirtualInput, active: boolean) => {
    virtualInputRef.current[dir] = active;
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4">
      {/* Top Row: Left Stats + Right Minimap & Utility Controls */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Status Panel */}
        <div className="pointer-events-auto rounded-xl border border-white/15 bg-[#141824]/92 px-4 py-3 shadow-lg">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="font-semibold text-amber-300">{hud.floorTitle}</span>
            <span className="text-slate-600">·</span>
            <span>{hud.floorSubtitle}</span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1" aria-label={`Vie ${hud.hp} sur ${hud.maxHp}`}>
              {Array.from({ length: hud.maxHp }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 ${
                    i < hud.hp ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
              <Shield className="h-4 w-4" />
              <span className="tabular-nums">Bouclier : {hud.shield}</span>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Coins className="h-4 w-4" />
              <span className="tabular-nums">{hud.gold} or</span>
            </div>

            <div
              className={`flex items-center gap-1.5 text-xs font-semibold ${
                hud.hasKey ? 'text-emerald-300' : 'text-slate-400'
              }`}
            >
              <KeyRound className="h-4 w-4" />
              <span>{hud.hasKey ? 'Clé trouvée' : 'Clé manquante'}</span>
            </div>
          </div>

          {hud.cluesFound.length > 0 && (
            <div className="mt-2 border-t border-white/10 pt-1.5 text-[11px] text-amber-200/90">
              {hud.cluesFound[hud.cluesFound.length - 1]}
            </div>
          )}
        </div>

        {/* Top-Right Minimap & Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleSound}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#141824]/92 text-slate-200 transition-colors hover:border-white/30 hover:text-white"
              title={soundEnabled ? 'Couper le son' : 'Activer le son'}
              aria-label={soundEnabled ? 'Couper le son' : 'Activer le son'}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              onClick={onOpenParentMenu}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-white/15 bg-[#141824]/92 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-white/30 hover:text-white"
            >
              <Settings className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline">Tables</span>
            </button>
            <button
              onClick={onTogglePause}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#141824]/92 text-slate-200 transition-colors hover:border-white/30 hover:text-white"
              title="Pause"
              aria-label="Mettre en pause"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
          <MiniMap
            floor={floor}
            playerGridX={playerGridX}
            playerGridZ={playerGridZ}
            playerYaw={playerYaw}
            exploredSet={exploredSet}
            renderTick={minimapTick}
          />
        </div>
      </div>

      {/* Bottom Edge: D-Pad during exploration OR 4 lightweight 2D answer rectangles during encounter */}
      <div className="flex flex-col items-center gap-2">
        {!encounter ? (
          <div className="pointer-events-auto flex w-full max-w-3xl items-end justify-between gap-4">
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/15 bg-[#141824]/92 p-1.5 shadow-lg">
              <div />
              <button
                onPointerDown={() => setDir('up', true)}
                onPointerUp={() => setDir('up', false)}
                onPointerLeave={() => setDir('up', false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-slate-200 active:bg-amber-500 active:text-slate-950"
                aria-label="Avancer"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <div />
              <button
                onClick={() => {
                  turnTriggerRef.current = 'left';
                }}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-slate-200 active:bg-amber-500 active:text-slate-950"
                aria-label="Quart de tour à gauche"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                onPointerDown={() => setDir('down', true)}
                onPointerUp={() => setDir('down', false)}
                onPointerLeave={() => setDir('down', false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-slate-200 active:bg-amber-500 active:text-slate-950"
                aria-label="Reculer"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  turnTriggerRef.current = 'right';
                }}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5 text-slate-200 active:bg-amber-500 active:text-slate-950"
                aria-label="Quart de tour à droite"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col items-end gap-2">
              {hud.nearPrompt && (
                <div className="flex items-center gap-3 rounded-xl border border-amber-400/50 bg-[#141824]/95 px-4 py-2.5 text-sm font-medium text-amber-200 shadow-lg">
                  <span>{hud.nearPrompt}</span>
                  {nearTrapId && (
                    <button
                      onClick={onTriggerInteract}
                      className="whitespace-nowrap rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                    >
                      Interagir
                    </button>
                  )}
                </div>
              )}
              <div className="rounded-xl border border-white/10 bg-[#141824]/90 px-4 py-2 text-xs text-slate-300">
                Z/S ou ↑/↓ : avancer · Q/D ou ←/→ : quart de tour
              </div>
            </div>
          </div>
        ) : (
          /* Minimal 2D answer rectangles only — zero clutter */
          <div className="pointer-events-auto flex flex-col items-center gap-2">
            {encounter.hadErrorOnCurrent && (
              <div className="flex max-w-xl items-center gap-2 rounded-lg border border-sky-400/35 bg-[#111827]/95 px-3.5 py-1.5 text-xs text-sky-100 shadow-md">
                <HelpCircle className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                <span>{encounter.question.hint}</span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {encounter.question.choices.map((choice, idx) => {
                const wasWrong = encounter.lastWrongAnswer === choice;
                return (
                  <button
                    key={`${choice}_${idx}`}
                    onClick={() => onAnswer(choice)}
                    className={`font-math min-w-[84px] rounded-lg border px-6 py-3 text-xl font-bold shadow-lg transition-colors active:scale-95 ${
                      wasWrong
                        ? 'border-rose-400/50 bg-rose-950/85 text-rose-200'
                        : 'border-sky-400/50 bg-[#141824]/95 text-white hover:border-amber-400 hover:bg-amber-500 hover:text-slate-950'
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
