import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HeartCrack, Play, RotateCcw, Settings } from 'lucide-react';
import { CanvasCallbacks, DungeonCanvas } from './components/DungeonCanvas';
import { GameHud } from './components/GameHud';
import { ParentMenuModal } from './components/ParentMenuModal';
import { TitleScreen } from './components/TitleScreen';
import { VictoryModal } from './components/VictoryModal';
import { gameAudio } from './game/audio';
import { createDungeonFloors, ROYAL_CLUES } from './game/dungeon';
import {
  generateQuestion,
  loadMasteryMap,
  loadPedagogyConfig,
  masteryKey,
  recordMasteryResult,
  resetMasteryMap,
  savePedagogyConfig,
} from './game/pedagogy';
import {
  DungeonFloor,
  EncounterState,
  GameScreen,
  HeroGender,
  OperationType,
  PedagogyConfig,
  PlayerHudState,
  SessionStats,
  TableMastery,
} from './game/types';

const INITIAL_STATS = (): SessionStats => ({
  totalQuestions: 0,
  firstTryCorrect: 0,
  totalErrors: 0,
  enemiesDefeated: 0,
  trapsDefused: 0,
  goldCollected: 0,
  bestStreak: 0,
  currentStreak: 0,
  practicedKeys: [],
  durationSec: 0,
});

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('title');
  const [heroGender, setHeroGender] = useState<HeroGender>('chevalier');
  const [config, setConfig] = useState<PedagogyConfig>(() => {
    const loaded = loadPedagogyConfig();
    gameAudio.enabled = loaded.soundEnabled;
    return loaded;
  });
  const [mastery, setMastery] = useState<Record<string, TableMastery>>(() => loadMasteryMap());
  const [showParentMenu, setShowParentMenu] = useState(false);

  // Dungeon & Exploration State
  const [floors, setFloors] = useState<DungeonFloor[]>(() => createDungeonFloors());
  const [floorIndex, setFloorIndex] = useState(0);
  const [floorRevision, setFloorRevision] = useState(0);
  const [playerGrid, setPlayerGrid] = useState<{ x: number; z: number }>({ x: 1, z: 1 });
  const [playerYaw, setPlayerYaw] = useState<number>(-Math.PI / 2);
  const [exploredByFloor, setExploredByFloor] = useState<Array<Set<string>>>(() => [
    new Set(),
    new Set(),
    new Set(),
  ]);
  const [minimapTick, setMinimapTick] = useState(0);

  // Player & Session State
  const [hp, setHp] = useState(5);
  const maxHp = 5;
  const [shield, setShield] = useState(1);
  const [gold, setGold] = useState(0);
  const [cluesFound, setCluesFound] = useState<string[]>([]);
  const [nearPrompt, setNearPrompt] = useState<string | null>(null);
  const [nearTrapId, setNearTrapId] = useState<string | null>(null);
  const [nearMerchantId, setNearMerchantId] = useState<string | null>(null);
  const [activeMerchantId, setActiveMerchantId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [encounter, setEncounter] = useState<EncounterState | null>(null);
  const [stats, setStats] = useState<SessionStats>(() => INITIAL_STATS());
  const sessionStartRef = useRef<number>(Date.now());

  // Refs passed into 3D loop
  const stepTriggerRef = useRef<'forward' | 'backward' | null>(null);
  const turnTriggerRef = useRef<'left' | 'right' | null>(null);
  const interactTriggerRef = useRef(false);
  const combatPulseRef = useRef<'none' | 'hit' | 'bounce'>('none');

  const currentFloor = floors[floorIndex];
  const activeMerchant = useMemo(
    () => currentFloor.merchants.find((m) => m.id === activeMerchantId) ?? null,
    [currentFloor.merchants, activeMerchantId],
  );

  useEffect(() => {
    if (!activeMerchantId) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.code === 'Escape') setActiveMerchantId(null);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [activeMerchantId]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const totalStars = useMemo(() => {
    return Object.values(mastery).reduce((sum, m) => sum + m.stars, 0);
  }, [mastery]);

  const handleUpdateConfig = useCallback((next: PedagogyConfig) => {
    setConfig(next);
    gameAudio.enabled = next.soundEnabled;
    savePedagogyConfig(next);
  }, []);

  const handleResetMastery = useCallback(() => {
    setMastery(resetMasteryMap());
  }, []);

  const startNewGame = useCallback(() => {
    const freshFloors = createDungeonFloors();
    setFloors(freshFloors);
    setFloorIndex(0);
    setFloorRevision((r) => r + 1);
    setExploredByFloor([new Set(), new Set(), new Set()]);
    setHp(maxHp);
    setShield(1);
    setGold(0);
    setCluesFound([]);
    setEncounter(null);
    setActiveMerchantId(null);
    setNearPrompt(null);
    setNearTrapId(null);
    setNearMerchantId(null);
    setStats(INITIAL_STATS());
    sessionStartRef.current = Date.now();
    setScreen('playing');
    gameAudio.playHeroVoice(heroGender);
    showToast('Étage 1 : Vaincs le boss pour obtenir la clé !');
  }, [heroGender, showToast]);

  const pickBossOperation = useCallback(
    (stepIndex: number): OperationType | undefined => {
      const ops: OperationType[] = (['addition', 'subtraction', 'multiplication'] as OperationType[]).filter(
        (op) => config.enabledOps[op],
      );
      if (ops.length === 0) return undefined;
      return ops[stepIndex % ops.length];
    },
    [config.enabledOps],
  );

  const startEnemyEncounter = useCallback(
    (enemyId: string) => {
      const enemy = currentFloor.enemies.find((e) => e.id === enemyId);
      if (!enemy || enemy.defeated) return;

      const preferred =
        enemy.kind === 'boss'
          ? pickBossOperation(enemy.maxShields - enemy.shieldsLeft)
          : enemy.preferredOp;

      const question = generateQuestion(config, mastery, preferred);
      setEncounter({
        mode: 'combat',
        targetId: enemy.id,
        title: enemy.name,
        subtitle:
          enemy.kind === 'boss'
            ? enemy.dropsKey
              ? "Boss de l'étage · Détient la clé"
              : 'Épreuve finale des 3 opérations'
            : 'Brise son bouclier mathématique !',
        kind: enemy.kind,
        stepsTotal: enemy.maxShields,
        stepsDone: enemy.maxShields - enemy.shieldsLeft,
        question,
        hadErrorOnCurrent: false,
        lastFeedback: null,
        lastWrongAnswer: null,
        rewardHint: `Récompense : +${enemy.rewardGold} pièces d'or`,
      });
    },
    [currentFloor.enemies, config, mastery, pickBossOperation],
  );

  const startTrapEncounter = useCallback(
    (trapId: string) => {
      const trap = currentFloor.traps.find((t) => t.id === trapId);
      if (!trap || trap.resolved) return;

      const question = generateQuestion(config, mastery, trap.preferredOp);
      const rewardLabel =
        trap.rewardType === 'heal'
          ? `Récompense : +${trap.rewardAmount} cœurs de soin`
          : trap.rewardType === 'shield'
          ? `Récompense : +${trap.rewardAmount} bouclier`
          : trap.rewardType === 'clue'
          ? `Récompense : Indice royal & +${trap.rewardAmount} or`
          : `Récompense : +${trap.rewardAmount} or`;

      setEncounter({
        mode: 'trap',
        targetId: trap.id,
        title: trap.name,
        subtitle: trap.kind === 'coffre' ? 'Ouvre le cadenas arithmétique' : 'Neutralise le mécanisme',
        kind: trap.kind,
        stepsTotal: trap.stepsTotal,
        stepsDone: trap.stepsDone,
        question,
        hadErrorOnCurrent: false,
        lastFeedback: null,
        lastWrongAnswer: null,
        rewardHint: rewardLabel,
      });
    },
    [currentFloor.traps, config, mastery],
  );

  const handleAnswer = useCallback(
    (chosenValue: number) => {
      if (!encounter) return;
      const q = encounter.question;
      const isCorrect = chosenValue === q.answer;
      const mKey = masteryKey(q.op, q.table);

      if (isCorrect) {
        gameAudio.playAttackHit(heroGender);
        combatPulseRef.current = 'hit';

        const updatedMastery = recordMasteryResult(
          mastery,
          q.op,
          q.table,
          !encounter.hadErrorOnCurrent,
          encounter.hadErrorOnCurrent,
        );
        setMastery(updatedMastery);

        setStats((prev) => {
          const nextStreak = encounter.hadErrorOnCurrent ? 0 : prev.currentStreak + 1;
          const practiced = prev.practicedKeys.includes(mKey)
            ? prev.practicedKeys
            : [...prev.practicedKeys, mKey];
          return {
            ...prev,
            totalQuestions: prev.totalQuestions + 1,
            firstTryCorrect: prev.firstTryCorrect + (encounter.hadErrorOnCurrent ? 0 : 1),
            currentStreak: nextStreak,
            bestStreak: Math.max(prev.bestStreak, nextStreak),
            practicedKeys: practiced,
          };
        });

        const nextStepsDone = encounter.stepsDone + 1;

        if (encounter.mode === 'combat') {
          const enemy = currentFloor.enemies.find((e) => e.id === encounter.targetId);
          if (enemy) {
            enemy.shieldsLeft = Math.max(0, enemy.maxShields - nextStepsDone);
            if (nextStepsDone >= encounter.stepsTotal) {
              enemy.defeated = true;
              setGold((g) => g + enemy.rewardGold);
              setStats((s) => ({
                ...s,
                enemiesDefeated: s.enemiesDefeated + 1,
                goldCollected: s.goldCollected + enemy.rewardGold,
              }));
              if (enemy.dropsKey && currentFloor.key && !currentFloor.key.collected) {
                currentFloor.key.collected = true;
                gameAudio.playKeyPickup();
                showToast(
                  `${enemy.name} vaincu ! Tu obtiens : ${currentFloor.key.name} (+${enemy.rewardGold} or) !`,
                );
              } else {
                gameAudio.playEnemyDefeat();
                showToast(`${enemy.name} vaincu ! +${enemy.rewardGold} pièces d'or.`);
              }
              setMinimapTick((t) => t + 1);
              setEncounter(null);
              return;
            }
            const nextPreferred =
              enemy.kind === 'boss'
                ? pickBossOperation(nextStepsDone)
                : enemy.preferredOp;
            const nextQ = generateQuestion(config, updatedMastery, nextPreferred);
            setEncounter({
              ...encounter,
              stepsDone: nextStepsDone,
              question: nextQ,
              hadErrorOnCurrent: false,
              lastWrongAnswer: null,
              lastFeedback: 'Coup parfait ! Encore un bouclier à briser !',
            });
          }
        } else {
          // Trap / Chest defusal
          const trap = currentFloor.traps.find((t) => t.id === encounter.targetId);
          if (trap) {
            trap.stepsDone = nextStepsDone;
            if (nextStepsDone >= encounter.stepsTotal) {
              trap.resolved = true;
              gameAudio.playTrapDefuse();
              setStats((s) => ({ ...s, trapsDefused: s.trapsDefused + 1 }));
              setMinimapTick((t) => t + 1);

              if (trap.rewardType === 'heal') {
                setHp((h) => Math.min(maxHp, h + trap.rewardAmount));
                showToast(`${trap.name} résolu ! +${trap.rewardAmount} cœurs récupérés.`);
              } else if (trap.rewardType === 'shield') {
                setShield((sh) => sh + trap.rewardAmount);
                showToast(`${trap.name} neutralisé ! +${trap.rewardAmount} bouclier.`);
              } else if (trap.rewardType === 'clue') {
                setGold((g) => g + trap.rewardAmount);
                const clue = ROYAL_CLUES[cluesFound.length % ROYAL_CLUES.length];
                setCluesFound((c) => [...c, clue]);
                showToast(`Coffre ouvert ! +${trap.rewardAmount} or et un indice royal.`);
              } else {
                setGold((g) => g + trap.rewardAmount);
                showToast(`Mécanisme résolu ! +${trap.rewardAmount} pièces d'or.`);
              }
              setEncounter(null);
              return;
            }
            const nextQ = generateQuestion(config, updatedMastery, trap.preferredOp);
            setEncounter({
              ...encounter,
              stepsDone: nextStepsDone,
              question: nextQ,
              hadErrorOnCurrent: false,
              lastWrongAnswer: null,
              lastFeedback: 'Sceau déverrouillé ! Plus qu’une opération !',
            });
          }
        }
      } else {
        // Gentle non-punitive feedback + pedagogical hint
        gameAudio.playShieldBounce();
        combatPulseRef.current = 'bounce';

        if (!encounter.hadErrorOnCurrent) {
          setStats((s) => ({
            ...s,
            totalErrors: s.totalErrors + 1,
            currentStreak: 0,
          }));
        }

        if (shield > 0) {
          setShield((sh) => Math.max(0, sh - 1));
        } else {
          const nextHp = Math.max(0, hp - 1);
          setHp(nextHp);
          if (nextHp === 0) {
            gameAudio.playGameOver();
            setEncounter(null);
            setStats((s) => ({
              ...s,
              durationSec: Math.round((Date.now() - sessionStartRef.current) / 1000),
            }));
            setScreen('gameover');
            return;
          }
        }

        setEncounter({
          ...encounter,
          hadErrorOnCurrent: true,
          lastWrongAnswer: chosenValue,
          lastFeedback: `Oups, ${chosenValue} rebondit ! Observe l'indice et réessaie.`,
        });
      }
    },
    [
      encounter,
      heroGender,
      mastery,
      currentFloor,
      config,
      pickBossOperation,
      showToast,
      cluesFound.length,
      shield,
      hp,
    ],
  );

  const handleBuyPotion = useCallback(
    (merchantId: string) => {
      const merchant = currentFloor.merchants.find((m) => m.id === merchantId);
      if (!merchant || merchant.potionsLeft <= 0) return;
      if (gold < merchant.potionPrice) {
        showToast("Tu n'as pas assez d'or !");
        return;
      }
      if (hp >= maxHp) {
        showToast('Tes cœurs sont déjà au maximum !');
        return;
      }
      merchant.potionsLeft -= 1;
      setGold((g) => g - merchant.potionPrice);
      setHp((h) => Math.min(maxHp, h + merchant.healAmount));
      gameAudio.playPotionBuy();
      setMinimapTick((t) => t + 1);
      showToast(`Potion achetée ! +${merchant.healAmount} cœurs récupérés.`);
    },
    [currentFloor.merchants, gold, hp, maxHp, showToast],
  );

  const canvasCallbacks = useMemo<CanvasCallbacks>(
    () => ({
      onPlayerMoveGrid: (gx, gz) => {
        setPlayerGrid({ x: gx, z: gz });
        setExploredByFloor((prev) => {
          const currentSet = prev[floorIndex];
          let added = false;
          for (let dz = -2; dz <= 2; dz++) {
            for (let dx = -2; dx <= 2; dx++) {
              const nx = gx + dx;
              const nz = gz + dz;
              if (
                nx >= 0 &&
                nx < currentFloor.width &&
                nz >= 0 &&
                nz < currentFloor.height
              ) {
                const k = `${nx},${nz}`;
                if (!currentSet.has(k)) {
                  currentSet.add(k);
                  added = true;
                }
              }
            }
          }
          if (added) {
            setMinimapTick((t) => t + 1);
          }
          return prev;
        });
      },
      onPlayerYawChange: (yaw) => {
        setPlayerYaw(yaw);
      },
      onStartEnemyEncounter: startEnemyEncounter,
      onStartTrapEncounter: startTrapEncounter,
      onOpenMerchant: (merchantId) => {
        setActiveMerchantId(merchantId);
      },
      onCollectKey: () => {
        if (currentFloor.key && !currentFloor.key.collected) {
          currentFloor.key.collected = true;
          gameAudio.playKeyPickup();
          setMinimapTick((t) => t + 1);
          showToast(`${currentFloor.key.name} récupérée !`);
        }
      },
      onOpenGate: () => {
        if (!currentFloor.gateOpen) {
          currentFloor.gateOpen = true;
          gameAudio.playGateOpen();
          setMinimapTick((t) => t + 1);
          showToast('La herse se lève dans un grondement de pierre !');
        }
      },
      onReachExit: () => {
        const bossAlive = currentFloor.enemies.some((e) => e.dropsKey && !e.defeated);
        if (bossAlive || (currentFloor.key && !currentFloor.key.collected)) {
          showToast("Tu dois d'abord vaincre le boss de l'étage pour obtenir la clé !");
          return;
        }
        if (floorIndex < floors.length - 1) {
          const nextIdx = floorIndex + 1;
          setFloorIndex(nextIdx);
          setFloorRevision((r) => r + 1);
          setActiveMerchantId(null);
          gameAudio.playKeyPickup();
          showToast(`Bienvenue à l'étage ${nextIdx + 1} · Vaincs son boss pour obtenir la clé !`);
        } else {
          // Floor 3 Sanctuary reached -> Rescue the Capybara Royal!
          gameAudio.playVictoryFanfare();
          setStats((s) => ({
            ...s,
            durationSec: Math.round((Date.now() - sessionStartRef.current) / 1000),
          }));
          setScreen('victory');
        }
      },
      onNearPromptChange: (prompt, trapId, merchantId) => {
        setNearPrompt(prompt);
        setNearTrapId(trapId);
        setNearMerchantId(merchantId);
      },
      onRuneClicked: (choiceValue) => {
        handleAnswer(choiceValue);
      },
    }),
    [
      floorIndex,
      currentFloor,
      floors.length,
      startEnemyEncounter,
      startTrapEncounter,
      showToast,
      handleAnswer,
    ],
  );

  const hudState: PlayerHudState = {
    hp,
    maxHp,
    shield,
    gold,
    hasKey: Boolean(currentFloor.key?.collected),
    keyName: currentFloor.key?.name ?? null,
    floorIndex,
    floorTitle: currentFloor.title,
    floorSubtitle: currentFloor.subtitle,
    cluesFound,
    nearPrompt,
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#14161F]">
      {/* Persistent 3D WebGL Dungeon / Diorama Viewport */}
      <DungeonCanvas
        screen={screen}
        heroGender={heroGender}
        floor={currentFloor}
        floorRevision={floorRevision}
        encounter={encounter}
        activeMerchantId={activeMerchantId}
        stepTriggerRef={stepTriggerRef}
        turnTriggerRef={turnTriggerRef}
        interactTriggerRef={interactTriggerRef}
        combatPulseRef={combatPulseRef}
        callbacks={canvasCallbacks}
      />

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          heroGender={heroGender}
          config={config}
          totalStars={totalStars}
          onSelectGender={(g) => {
            setHeroGender(g);
            gameAudio.playHeroVoice(g);
          }}
          onUpdateConfig={handleUpdateConfig}
          onOpenParentMenu={() => setShowParentMenu(true)}
          onStartGame={startNewGame}
        />
      )}

      {/* Active Gameplay HUD */}
      {(screen === 'playing' || screen === 'paused') && (
        <GameHud
          hud={hudState}
          floor={currentFloor}
          playerGridX={playerGrid.x}
          playerGridZ={playerGrid.z}
          playerYaw={playerYaw}
          exploredSet={exploredByFloor[floorIndex]}
          minimapTick={minimapTick}
          encounter={encounter}
          activeMerchant={activeMerchant}
          soundEnabled={config.soundEnabled}
          nearTrapId={nearTrapId}
          nearMerchantId={nearMerchantId}
          stepTriggerRef={stepTriggerRef}
          turnTriggerRef={turnTriggerRef}
          onAnswer={handleAnswer}
          onBuyPotion={handleBuyPotion}
          onCloseMerchant={() => setActiveMerchantId(null)}
          onTriggerInteract={() => {
            interactTriggerRef.current = true;
          }}
          onToggleSound={() =>
            handleUpdateConfig({ ...config, soundEnabled: !config.soundEnabled })
          }
          onOpenParentMenu={() => setShowParentMenu(true)}
          onTogglePause={() => setScreen((s) => (s === 'paused' ? 'playing' : 'paused'))}
        />
      )}

      {/* Transient Non-Intrusive Toast Banner */}
      {toastMessage && screen === 'playing' && (
        <div className="pointer-events-none fixed top-24 left-1/2 z-30 -translate-x-1/2 rounded-xl border border-amber-400/40 bg-[#141824]/95 px-5 py-2.5 text-sm font-semibold text-amber-200 shadow-xl">
          {toastMessage}
        </div>
      )}

      {/* Pause Overlay */}
      {screen === 'paused' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-amber-400/30 bg-[#171B26] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-white">Quête en pause</h2>
            <p className="mt-1 text-sm text-slate-300">{currentFloor.title}</p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                onClick={() => setScreen('playing')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                <Play className="h-4 w-4 fill-current" />
                Reprendre l&apos;aventure
              </button>
              <button
                onClick={() => setShowParentMenu(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1E2332] px-5 py-3 text-sm font-semibold text-slate-200 hover:border-white/30"
              >
                <Settings className="h-4 w-4 text-amber-400" />
                Réglages des tables
              </button>
              <button
                onClick={() => {
                  setEncounter(null);
                  setActiveMerchantId(null);
                  setScreen('title');
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-2.5 text-xs font-medium text-slate-400 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retour à l&apos;écran titre
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Overlay when 0 hearts left */}
      {screen === 'gameover' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-rose-500/35 bg-[#171B26] p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
              <HeartCrack className="h-7 w-7" />
            </div>
            <h2 className="font-display mt-3 text-2xl font-bold text-white">Plus aucun cœur !</h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Tes forces t&apos;ont quitté à l&apos;étage {floorIndex + 1}. Pense à garder de l&apos;or pour
              acheter des potions de soin auprès des marchands !
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#1E2332] p-3 text-xs">
              <div>
                <div className="text-slate-400">Ennemis</div>
                <div className="mt-0.5 font-bold tabular-nums text-white">{stats.enemiesDefeated}</div>
              </div>
              <div>
                <div className="text-slate-400">Bonnes rép.</div>
                <div className="mt-0.5 font-bold tabular-nums text-emerald-300">
                  {stats.firstTryCorrect}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Or amassé</div>
                <div className="mt-0.5 font-bold tabular-nums text-amber-300">{stats.goldCollected}</div>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                onClick={startNewGame}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
              >
                <RotateCcw className="h-4 w-4" />
                Recommencer la quête
              </button>
              <button
                onClick={() => {
                  setEncounter(null);
                  setActiveMerchantId(null);
                  setScreen('title');
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#1E2332] px-5 py-2.5 text-xs font-semibold text-slate-300 hover:border-white/30 hover:text-white"
              >
                Retour à l&apos;écran titre
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Celebration Modal */}
      {screen === 'victory' && (
        <VictoryModal
          heroGender={heroGender}
          stats={stats}
          mastery={mastery}
          onPlayAgain={startNewGame}
          onOpenParentMenu={() => setShowParentMenu(true)}
        />
      )}

      {/* Parent / Teacher Settings & Mastery Modal */}
      {showParentMenu && (
        <ParentMenuModal
          config={config}
          mastery={mastery}
          onUpdateConfig={handleUpdateConfig}
          onResetMastery={handleResetMastery}
          onClose={() => setShowParentMenu(false)}
        />
      )}
    </div>
  );
}
