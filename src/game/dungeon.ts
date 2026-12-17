import { DungeonFloor, TileType } from './types';

export const TILE_SIZE = 3.4;
export const WALL_HEIGHT = 3.1;

// Legend for curated 11x11 dungeon floors:
// # = wall
// . = floor
// S = start
// E = stairs / exit
// G = locked gate (opens with floor key)
// C = Royal Capybara sanctuary (Floor 3 only)
const FLOOR_LAYOUTS: string[][] = [
  // Floor 1: Les Douves de Craie (Chalk Moats)
  [
    '###########',
    '#S..#...#E#',
    '#.#.#.###G#',
    '#.#...#...#',
    '#.###.#.#.#',
    '#...#...#.#',
    '###.#.###.#',
    '#...#.....#',
    '#.#######.#',
    '#.........#',
    '###########',
  ],
  // Floor 2: La Galerie des Engrenages (Gallery of Gears)
  [
    '###########',
    '#S....#.#E#',
    '###.#.#.#G#',
    '#...#...#.#',
    '#.#####.#.#',
    '#.#...#...#',
    '#.#.#.###.#',
    '#...#.....#',
    '#.###.###.#',
    '#.....#...#',
    '###########',
  ],
  // Floor 3: Le Sanctuaire des Agrumes (Citrus Sanctuary)
  [
    '###########',
    '#S..#.....#',
    '#.#.#.###.#',
    '#.#...#C#.#',
    '#.###.#G#.#',
    '#.....#.#.#',
    '###.###.#.#',
    '#...#.....#',
    '#.#.#.###.#',
    '#...#.....#',
    '###########',
  ],
];

function parseGrid(rows: string[]): {
  grid: TileType[][];
  startX: number;
  startZ: number;
  exitX: number;
  exitZ: number;
  gateX: number;
  gateZ: number;
} {
  let startX = 1;
  let startZ = 1;
  let exitX = 9;
  let exitZ = 1;
  let gateX = 9;
  let gateZ = 2;

  const grid: TileType[][] = rows.map((row, z) =>
    row.split('').map((ch, x) => {
      if (ch === '#') return 'wall';
      if (ch === 'S') {
        startX = x;
        startZ = z;
        return 'start';
      }
      if (ch === 'E') {
        exitX = x;
        exitZ = z;
        return 'stairs';
      }
      if (ch === 'C') {
        exitX = x;
        exitZ = z;
        return 'sanctuary';
      }
      if (ch === 'G') {
        gateX = x;
        gateZ = z;
        return 'gate';
      }
      return 'floor';
    }),
  );

  return { grid, startX, startZ, exitX, exitZ, gateX, gateZ };
}

function collectDecor(grid: TileType[][]): {
  torches: Array<{ gridX: number; gridZ: number }>;
  banners: Array<{ gridX: number; gridZ: number; dirX: number; dirZ: number }>;
} {
  const torches: Array<{ gridX: number; gridZ: number }> = [];
  const banners: Array<{ gridX: number; gridZ: number; dirX: number; dirZ: number }> = [];
  const h = grid.length;
  const w = grid[0].length;

  for (let z = 1; z < h - 1; z++) {
    for (let x = 1; x < w - 1; x++) {
      if (grid[z][x] === 'wall') continue;
      // Place torches periodically on walls adjacent to floor
      if ((x + z) % 4 === 0 && grid[z - 1][x] === 'wall') {
        torches.push({ gridX: x, gridZ: z });
      } else if ((x * 3 + z) % 5 === 0 && grid[z][x - 1] === 'wall') {
        banners.push({ gridX: x, gridZ: z, dirX: 1, dirZ: 0 });
      } else if ((x + z * 2) % 7 === 0 && grid[z][x + 1] === 'wall') {
        banners.push({ gridX: x, gridZ: z, dirX: -1, dirZ: 0 });
      }
    }
  }
  return { torches, banners };
}

export function createDungeonFloors(): DungeonFloor[] {
  // Floor 1: Les Douves de Craie
  const f1 = parseGrid(FLOOR_LAYOUTS[0]);
  const f1Decor = collectDecor(f1.grid);
  const floor1: DungeonFloor = {
    index: 0,
    theme: 'douves',
    title: 'Étage 1 · Les Douves de Craie',
    subtitle: 'Additions & premiers pièges anciens',
    bannerColor: 0x2563eb,
    torchColor: 0xffb347,
    ambientHex: 0x22293a,
    fogHex: 0x161b26,
    width: 11,
    height: 11,
    ...f1,
    gateOpen: false,
    key: {
      id: 'key_f1',
      name: "Clé d'Argent des Douves",
      gridX: 1,
      gridZ: 9,
      collected: false,
      colorHex: 0xe2e8f0,
      heldByBossId: 'e1_boss',
    },
    enemies: [
      {
        id: 'e1_slime_a',
        kind: 'slime',
        name: 'Slime Arithmétique',
        gridX: 3,
        gridZ: 3,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 1,
        shieldsLeft: 1,
        preferredOp: 'addition',
        defeated: false,
        rewardGold: 15,
      },
      {
        id: 'e1_slime_b',
        kind: 'slime',
        name: 'Slime Glouton',
        gridX: 5,
        gridZ: 5,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 1,
        shieldsLeft: 1,
        preferredOp: 'addition',
        defeated: false,
        rewardGold: 15,
      },
      {
        id: 'e1_golem_gate',
        kind: 'golem',
        name: 'Golem de Craie',
        gridX: 7,
        gridZ: 7,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 2,
        shieldsLeft: 2,
        preferredOp: 'addition',
        defeated: false,
        rewardGold: 30,
      },
      {
        id: 'e1_boss',
        kind: 'boss',
        name: 'Baron Craie-Calcul',
        gridX: 1,
        gridZ: 9,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 2,
        shieldsLeft: 2,
        preferredOp: 'addition',
        defeated: false,
        rewardGold: 50,
        dropsKey: true,
      },
    ],
    traps: [
      {
        id: 't1_dalle',
        kind: 'dalle',
        name: 'Dalle Piégée de Craie',
        gridX: 1,
        gridZ: 5,
        stepsTotal: 2,
        stepsDone: 0,
        resolved: false,
        preferredOp: 'addition',
        rewardType: 'shield',
        rewardAmount: 1,
      },
      {
        id: 't1_coffre',
        kind: 'coffre',
        name: 'Coffre du Pont-Levis',
        gridX: 9,
        gridZ: 9,
        stepsTotal: 2,
        stepsDone: 0,
        resolved: false,
        preferredOp: 'addition',
        rewardType: 'clue',
        rewardAmount: 25,
      },
    ],
    merchants: [
      {
        id: 'm1_potiron',
        name: 'Maître Potiron',
        gridX: 7,
        gridZ: 1,
        potionsLeft: 2,
        maxPotions: 2,
        potionPrice: 25,
        healAmount: 2,
      },
    ],
    ...f1Decor,
  };

  // Floor 2: La Galerie des Engrenages
  const f2 = parseGrid(FLOOR_LAYOUTS[1]);
  const f2Decor = collectDecor(f2.grid);
  const floor2: DungeonFloor = {
    index: 1,
    theme: 'engrenages',
    title: 'Étage 2 · La Galerie des Engrenages',
    subtitle: 'Soustractions & mécanismes de bronze',
    bannerColor: 0xd97706,
    torchColor: 0xff9f43,
    ambientHex: 0x2c2118,
    fogHex: 0x1b1511,
    width: 11,
    height: 11,
    ...f2,
    gateOpen: false,
    key: {
      id: 'key_f2',
      name: 'Clé de Bronze Horlogère',
      gridX: 1,
      gridZ: 9,
      collected: false,
      colorHex: 0xf59e0b,
      heldByBossId: 'e2_boss',
    },
    enemies: [
      {
        id: 'e2_golem_a',
        kind: 'golem',
        name: 'Golem de Bronze',
        gridX: 5,
        gridZ: 3,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 2,
        shieldsLeft: 2,
        preferredOp: 'subtraction',
        defeated: false,
        rewardGold: 25,
      },
      {
        id: 'e2_spectre_b',
        kind: 'spectre',
        name: 'Spectre Calculateur',
        gridX: 7,
        gridZ: 7,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 2,
        shieldsLeft: 2,
        preferredOp: 'subtraction',
        defeated: false,
        rewardGold: 30,
      },
      {
        id: 'e2_slime_c',
        kind: 'slime',
        name: 'Slime Rouage',
        gridX: 3,
        gridZ: 5,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 1,
        shieldsLeft: 1,
        preferredOp: 'subtraction',
        defeated: false,
        rewardGold: 20,
      },
      {
        id: 'e2_boss',
        kind: 'boss',
        name: 'Automate Horloger',
        gridX: 1,
        gridZ: 9,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 3,
        shieldsLeft: 3,
        preferredOp: 'subtraction',
        defeated: false,
        rewardGold: 70,
        dropsKey: true,
      },
    ],
    traps: [
      {
        id: 't2_flammes',
        kind: 'flammes',
        name: 'Jet de Flammes Mécanique',
        gridX: 3,
        gridZ: 7,
        stepsTotal: 2,
        stepsDone: 0,
        resolved: false,
        preferredOp: 'subtraction',
        rewardType: 'heal',
        rewardAmount: 2,
      },
      {
        id: 't2_coffre',
        kind: 'coffre',
        name: "Coffre de l'Horloger",
        gridX: 9,
        gridZ: 9,
        stepsTotal: 2,
        stepsDone: 0,
        resolved: false,
        preferredOp: 'subtraction',
        rewardType: 'clue',
        rewardAmount: 35,
      },
    ],
    merchants: [
      {
        id: 'm2_rouage',
        name: 'Apothicaire Rouage',
        gridX: 7,
        gridZ: 1,
        potionsLeft: 2,
        maxPotions: 2,
        potionPrice: 30,
        healAmount: 2,
      },
    ],
    ...f2Decor,
  };

  // Floor 3: Le Sanctuaire des Agrumes
  const f3 = parseGrid(FLOOR_LAYOUTS[2]);
  const f3Decor = collectDecor(f3.grid);
  const floor3: DungeonFloor = {
    index: 2,
    theme: 'agrumes',
    title: 'Étage 3 · Le Sanctuaire des Agrumes',
    subtitle: 'Multiplications & sauvetage du Capybara Royal',
    bannerColor: 0x059669,
    torchColor: 0xfde047,
    ambientHex: 0x1c2b24,
    fogHex: 0x131d19,
    width: 11,
    height: 11,
    ...f3,
    gateOpen: false,
    key: {
      id: 'key_f3',
      name: 'Clé Dorée du Yuzu',
      gridX: 7,
      gridZ: 5,
      collected: false,
      colorHex: 0xfacc15,
      heldByBossId: 'e3_boss',
    },
    enemies: [
      {
        id: 'e3_spectre_a',
        kind: 'spectre',
        name: 'Spectre des Tables',
        gridX: 5,
        gridZ: 3,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 2,
        shieldsLeft: 2,
        preferredOp: 'multiplication',
        defeated: false,
        rewardGold: 30,
      },
      {
        id: 'e3_golem_b',
        kind: 'golem',
        name: 'Golem de Jade',
        gridX: 5,
        gridZ: 7,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 2,
        shieldsLeft: 2,
        preferredOp: 'multiplication',
        defeated: false,
        rewardGold: 35,
      },
      {
        id: 'e3_boss',
        kind: 'boss',
        name: 'Gardien Sombre-Calcul',
        gridX: 7,
        gridZ: 5,
        patrolAxis: 'none',
        patrolRange: 0,
        maxShields: 3,
        shieldsLeft: 3,
        defeated: false,
        rewardGold: 100,
        dropsKey: true,
      },
    ],
    traps: [
      {
        id: 't3_herse',
        kind: 'flammes',
        name: 'Brasero des Agrumes',
        gridX: 3,
        gridZ: 5,
        stepsTotal: 2,
        stepsDone: 0,
        resolved: false,
        preferredOp: 'multiplication',
        rewardType: 'shield',
        rewardAmount: 2,
      },
      {
        id: 't3_coffre',
        kind: 'coffre',
        name: 'Coffre du Grand Chambellan',
        gridX: 9,
        gridZ: 1,
        stepsTotal: 2,
        stepsDone: 0,
        resolved: false,
        preferredOp: 'multiplication',
        rewardType: 'heal',
        rewardAmount: 2,
      },
    ],
    merchants: [
      {
        id: 'm3_yuzu',
        name: 'Herboriste Yuzu',
        gridX: 5,
        gridZ: 5,
        potionsLeft: 3,
        maxPotions: 3,
        potionPrice: 35,
        healAmount: 2,
      },
    ],
    ...f3Decor,
  };

  return [floor1, floor2, floor3];
}

export function gridToWorld(gx: number, gz: number): { x: number; z: number } {
  return { x: gx * TILE_SIZE, z: gz * TILE_SIZE };
}

export function worldToGrid(wx: number, wz: number): { gx: number; gz: number } {
  return {
    gx: Math.round(wx / TILE_SIZE),
    gz: Math.round(wz / TILE_SIZE),
  };
}

export const ROYAL_CLUES = [
  'Indice : Le Capybara Royal adore se prélasser près des yuzus dorés.',
  'Indice : Sa couronne brille à la lueur des cristaux de multiplication.',
  'Indice : Le Gardien Sombre-Calcul craint les chevaliers qui connaissent leurs tables !',
];
