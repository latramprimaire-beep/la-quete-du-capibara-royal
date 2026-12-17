import {
  DifficultyPreset,
  MathQuestion,
  OperationType,
  PedagogyConfig,
  TableMastery,
  VisualHint,
} from './types';

const CONFIG_STORAGE_KEY = 'capybara_royal_pedagogy_config_v1';
const MASTERY_STORAGE_KEY = 'capybara_royal_mastery_v1';

export const DEFAULT_CONFIG: PedagogyConfig = {
  preset: 'ecuyer',
  enabledOps: {
    addition: true,
    subtraction: true,
    multiplication: true,
  },
  selectedTables: [2, 3, 4, 5, 6, 7, 8, 9],
  answerMode: 'runes',
  soundEnabled: true,
  zenMode: true,
};

export function getPresetConfig(preset: DifficultyPreset): Partial<PedagogyConfig> {
  switch (preset) {
    case 'apprenti':
      return {
        preset: 'apprenti',
        enabledOps: { addition: true, subtraction: true, multiplication: false },
        selectedTables: [1, 2, 3, 4, 5],
      };
    case 'ecuyer':
      return {
        preset: 'ecuyer',
        enabledOps: { addition: true, subtraction: true, multiplication: true },
        selectedTables: [2, 3, 4, 5, 6, 7, 8, 9],
      };
    case 'maitre':
      return {
        preset: 'maitre',
        enabledOps: { addition: true, subtraction: true, multiplication: true },
        selectedTables: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      };
    default:
      return { preset: 'personnalise' };
  }
}

export function loadPedagogyConfig(): PedagogyConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<PedagogyConfig>;
    const merged: PedagogyConfig = {
      ...DEFAULT_CONFIG,
      ...parsed,
      enabledOps: {
        ...DEFAULT_CONFIG.enabledOps,
        ...(parsed.enabledOps || {}),
      },
      selectedTables:
        Array.isArray(parsed.selectedTables) && parsed.selectedTables.length > 0
          ? parsed.selectedTables.filter((n) => n >= 1 && n <= 12)
          : DEFAULT_CONFIG.selectedTables,
    };
    // Ensure at least one operation is enabled
    if (
      !merged.enabledOps.addition &&
      !merged.enabledOps.subtraction &&
      !merged.enabledOps.multiplication
    ) {
      merged.enabledOps.addition = true;
    }
    return merged;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function savePedagogyConfig(config: PedagogyConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadMasteryMap(): Record<string, TableMastery> {
  try {
    const raw = localStorage.getItem(MASTERY_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, TableMastery>;
  } catch {
    return {};
  }
}

export function saveMasteryMap(map: Record<string, TableMastery>): void {
  try {
    localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetMasteryMap(): Record<string, TableMastery> {
  try {
    localStorage.removeItem(MASTERY_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return {};
}

export function masteryKey(op: OperationType, table: number): string {
  return `${op}:${table}`;
}

export function computeStars(m: TableMastery): 0 | 1 | 2 | 3 {
  if (m.attempts < 2) return m.firstTryCorrect >= 1 ? 1 : 0;
  const rate = m.firstTryCorrect / m.attempts;
  if (m.attempts >= 4 && rate >= 0.85 && m.streak >= 2) return 3;
  if (rate >= 0.65) return 2;
  if (m.firstTryCorrect >= 1) return 1;
  return 0;
}

export function recordMasteryResult(
  map: Record<string, TableMastery>,
  op: OperationType,
  table: number,
  wasFirstTry: boolean,
  hadError: boolean,
): Record<string, TableMastery> {
  const key = masteryKey(op, table);
  const prev: TableMastery = map[key] || {
    key,
    op,
    table,
    attempts: 0,
    firstTryCorrect: 0,
    errors: 0,
    streak: 0,
    stars: 0,
  };

  const next: TableMastery = {
    ...prev,
    attempts: prev.attempts + 1,
    firstTryCorrect: prev.firstTryCorrect + (wasFirstTry && !hadError ? 1 : 0),
    errors: prev.errors + (hadError ? 1 : 0),
    streak: !hadError ? prev.streak + 1 : 0,
    stars: 0,
  };
  next.stars = computeStars(next);

  const updated = { ...map, [key]: next };
  saveMasteryMap(updated);
  return updated;
}

export function pickOperation(
  config: PedagogyConfig,
  preferred?: OperationType,
): OperationType {
  const enabled = (['addition', 'subtraction', 'multiplication'] as OperationType[]).filter(
    (op) => config.enabledOps[op],
  );
  if (enabled.length === 0) return 'addition';
  if (preferred && config.enabledOps[preferred]) {
    // 75% chance to honor the zone's thematic operation for pedagogical coherence
    if (Math.random() < 0.75) return preferred;
  }
  return enabled[Math.floor(Math.random() * enabled.length)];
}

function pickAdaptiveTable(
  config: PedagogyConfig,
  mastery: Record<string, TableMastery>,
  op: OperationType,
): number {
  const tables = config.selectedTables.length > 0 ? config.selectedTables : [2, 3, 4, 5];
  // Weight tables with errors or fewer stars higher for adaptive reinforcement
  const weights = tables.map((t) => {
    const m = mastery[masteryKey(op, t)];
    if (!m) return 4; // Unseen tables get good priority
    const errorBoost = Math.min(m.errors * 1.5, 6);
    const starPenalty = (3 - m.stars) * 1.4;
    return Math.max(1, 1.5 + errorBoost + starPenalty);
  });
  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  let r = Math.random() * totalWeight;
  for (let i = 0; i < tables.length; i++) {
    r -= weights[i];
    if (r <= 0) return tables[i];
  }
  return tables[tables.length - 1];
}

function buildHint(op: OperationType, a: number, b: number, answer: number): {
  hint: string;
  visualHint: VisualHint;
} {
  if (op === 'multiplication') {
    const small = Math.min(a, b);
    const big = Math.max(a, b);
    if (small === 0) {
      return {
        hint: `Multiplier par 0 donne toujours 0 !`,
        visualHint: { type: 'grid', rows: 1, cols: 1, label: '0 groupe', steps: ['0 × quelque chose = 0'] },
      };
    }
    if (small > 5) {
      const part1 = 5 * big;
      const rem = small - 5;
      const part2 = rem * big;
      return {
        hint: `Astuce : décompose ${small} × ${big} en (5 × ${big}) + (${rem} × ${big}) = ${part1} + ${part2}.`,
        visualHint: {
          type: 'grid',
          rows: Math.min(a, 12),
          cols: Math.min(b, 12),
          label: `${a} rangées de ${b}`,
          steps: [`5 × ${big} = ${part1}`, `${rem} × ${big} = ${part2}`, `${part1} + ${part2} = ?`],
        },
      };
    }
    const repeated = Array.from({ length: small }, () => big).join(' + ');
    return {
      hint: `Pense à ${small} paquets de ${big} : ${repeated}.`,
      visualHint: {
        type: 'grid',
        rows: Math.min(a, 12),
        cols: Math.min(b, 12),
        label: `${a} rangées de ${b}`,
        steps: [repeated],
      },
    };
  }

  if (op === 'addition') {
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    const toTen = 10 - (big % 10);
    if (toTen < small && toTen > 0 && toTen < 10) {
      const rest = small - toTen;
      return {
        hint: `Passe par la dizaine : ${big} + ${toTen} = ${big + toTen}, puis ajoute encore ${rest}.`,
        visualHint: {
          type: 'bridge',
          label: 'Passage à la dizaine',
          steps: [`${big} + ${toTen} = ${big + toTen}`, `${big + toTen} + ${rest} = ?`],
        },
      };
    }
    return {
      hint: `Pars du plus grand (${big}) et avance de ${small} pas !`,
      visualHint: {
        type: 'bridge',
        label: 'Avancer pas à pas',
        steps: [`Départ : ${big}`, `Avance de +${small}`, `Tu arrives à ?`],
      },
    };
  }

  // Subtraction: a - b = answer
  return {
    hint: `Cherche ce qu'il faut ajouter à ${b} pour atteindre ${a} (${b} + ? = ${a}).`,
    visualHint: {
      type: 'complement',
      label: 'Addition à trou',
      steps: [`${a} − ${b} = ?`, `Équivalent à : ${b} + ? = ${a}`, `Indice : c'est proche de ${Math.round(answer / 5) * 5 || answer}`],
    },
  };
}

let lastCorrectChoiceIndex: number | null = null;

function generateChoices(
  op: OperationType,
  a: number,
  b: number,
  answer: number,
  avoidIndex: number | null = lastCorrectChoiceIndex,
): number[] {
  const candidates = new Set<number>([answer]);

  const plausibleOffsets =
    op === 'multiplication'
      ? [a, -a, b, -b, 1, -1, 2, -2, 10, -10]
      : [1, -1, 2, -2, 10, -10, 3, -3];

  // Shuffle offsets lightly
  const shuffledOffsets = [...plausibleOffsets].sort(() => Math.random() - 0.5);
  for (const delta of shuffledOffsets) {
    if (candidates.size >= 4) break;
    const candidate = answer + delta;
    if (candidate >= 0 && candidate !== answer) {
      candidates.add(candidate);
    }
  }

  let fallback = 1;
  while (candidates.size < 4) {
    const c = Math.max(0, answer + fallback);
    if (!candidates.has(c)) candidates.add(c);
    fallback = fallback > 0 ? -fallback : -fallback + 1;
  }

  // Fisher-Yates shuffle
  const arr = Array.from(candidates);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  // Guarantee the correct answer is never at the same index twice in a row
  const currentIdx = arr.indexOf(answer);
  if (avoidIndex !== null && currentIdx === avoidIndex) {
    const otherIndices = [0, 1, 2, 3].filter((idx) => idx !== avoidIndex);
    const swapIdx = otherIndices[Math.floor(Math.random() * otherIndices.length)];
    [arr[currentIdx], arr[swapIdx]] = [arr[swapIdx], arr[currentIdx]];
  }

  lastCorrectChoiceIndex = arr.indexOf(answer);
  return arr;
}

export function generateQuestion(
  config: PedagogyConfig,
  mastery: Record<string, TableMastery>,
  preferredOp?: OperationType,
): MathQuestion {
  const op = pickOperation(config, preferredOp);
  const table = pickAdaptiveTable(config, mastery, op);

  let a = table;
  let b = 1;
  let answer = 0;
  let prompt = '';

  if (op === 'multiplication') {
    b = 1 + Math.floor(Math.random() * 10);
    if (Math.random() < 0.5) {
      a = table;
    } else {
      a = b;
      b = table;
    }
    answer = a * b;
    prompt = `${a} × ${b} = ?`;
  } else if (op === 'addition') {
    b = 1 + Math.floor(Math.random() * 10);
    if (Math.random() < 0.5) {
      a = table;
    } else {
      a = b;
      b = table;
    }
    answer = a + b;
    prompt = `${a} + ${b} = ?`;
  } else {
    // Subtraction: keep results >= 0 and centered around the chosen table
    const other = 1 + Math.floor(Math.random() * 10);
    if (Math.random() < 0.5) {
      // table + other - table = other (table is subtrahend)
      a = table + other;
      b = table;
      answer = other;
    } else {
      // table + other - other = table (table is result)
      a = table + other;
      b = other;
      answer = table;
    }
    prompt = `${a} − ${b} = ?`;
  }

  const choices = generateChoices(op, a, b, answer);
  const { hint, visualHint } = buildHint(op, a, b, answer);

  return {
    id: `${op}_${a}_${b}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    op,
    table,
    a,
    b,
    prompt,
    answer,
    choices,
    hint,
    visualHint,
  };
}

export function getOperationLabel(op: OperationType): string {
  switch (op) {
    case 'addition':
      return 'Addition (+)';
    case 'subtraction':
      return 'Soustraction (−)';
    case 'multiplication':
      return 'Multiplication (×)';
  }
}

export function getOperationShortSymbol(op: OperationType): string {
  switch (op) {
    case 'addition':
      return '+';
    case 'subtraction':
      return '−';
    case 'multiplication':
      return '×';
  }
}
