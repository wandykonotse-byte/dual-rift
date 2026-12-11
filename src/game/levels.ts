import type { DecorKind, EnemySpawn, FoeType, Level, MoverDef, Rect } from "./types";
import { PH, TILE } from "./types";

const T = TILE;

function R(x: number, y: number, w: number, h: number): Rect {
  return { x: x * T, y: y * T, w: w * T, h: h * T };
}

function at(tileX: number, floor = 12) {
  return { x: tileX * T + 6, y: floor * T - PH };
}

function foe(type: FoeType, tileX: number, floor: number, hp: number, dmg: number): EnemySpawn {
  const size = {
    hopper: [32, 50],
    bruiser: [46, 58],
    boss: [88, 110],
    dummy: [36, 68],
  }[type];
  return { type, x: tileX * T, y: floor * T - size[1], w: size[0], h: size[1], hp, dmg };
}

function spring(tileX: number, floor = 12): Rect {
  return { x: tileX * T + 6, y: floor * T - 28, w: 42, h: 28 };
}

function spikes(tileX: number, w: number, floor = 12): Rect {
  return { x: tileX * T, y: floor * T - 22, w: w * T, h: 22 };
}

function shard(level: string, i: number, tx: number, ty: number) {
  return { id: `${level}-${i}`, x: tx * T + 18, y: ty * T + 8 };
}

function goal(tx: number, floor = 12): Rect {
  return { x: tx * T, y: floor * T - 96, w: 56, h: 96 };
}

function mover(
  tx: number,
  ty: number,
  tw: number,
  th: number,
  axis: "x" | "y",
  amp: number,
  period: number,
  phase = 0,
): MoverDef {
  return { x: tx * T, y: ty * T, w: tw * T, h: th * T, axis, amp: amp * T, period, phase };
}

function decor(kind: DecorKind, tx: number, ty: number) {
  return { kind, x: tx * T, y: ty * T };
}

const H = 16 * T;

function level(partial: Level): Level {
  return partial;
}

export const LEVELS: Level[] = [
  level({
    id: "aube",
    name: "Toits de l'Aube",
    kicker: "Quartier 1 · parkour",
    brief: "Les premières fissures brillent entre les antennes. Apprends le toit avant d'apprendre à frapper.",
    theme: "dawn",
    width: 100 * T,
    height: H,
    killY: 15 * T,
    spawn: at(1.2),
    solids: [
      R(0, 12, 14, 4),
      R(16, 12, 12, 4),
      R(30, 11, 8, 5),
      R(40, 10, 6, 6),
      R(49, 12, 7, 4),
      R(55, 4, 1, 8),
      R(58, 3, 1, 9),
      R(58, 6, 6, 1),
      R(64, 8, 4, 1),
      R(68, 10, 4, 1),
      R(72, 12, 16, 4),
      R(84, 8, 4, 1),
      R(90, 12, 10, 4),
    ],
    oneways: [R(18, 9, 4, 0.45), R(56, 4, 2, 0.4)],
    hazards: [spikes(56, 2, 14)],
    springs: [spring(78)],
    shards: [shard("aube", 1, 19.2, 7.4), shard("aube", 2, 56.3, 2.6), shard("aube", 3, 85, 6.5)],
    checkpoints: [at(50), at(73)],
    goal: goal(96),
    enemies: [foe("dummy", 74, 12, 16, 0), foe("hopper", 82, 12, 22, 10), foe("hopper", 94, 12, 22, 10)],
    arenas: [],
    movers: [],
    banners: [
      { x: 80, text: "Espace ou Z : sauter. Maintiens pour aller plus haut." },
      { x: 1500, text: "Encore Espace en l'air : double saut." },
      { x: 2300, text: "Colle au mur, puis saute. C'est un wall-jump." },
      { x: 3300, text: "J attaque. Shift dash. Le mannequin ne rend pas les coups." },
    ],
    decor: [decor("antenna", 4, 12), decor("sign", 20, 12), decor("lantern", 42, 10), decor("antenna", 76, 12), decor("lamp", 93, 12)],
    boss: false,
  }),
  level({
    id: "marche",
    name: "Ruelle du Marché",
    kicker: "Quartier 2 · combat",
    brief: "Les masques teal tiennent la ruelle. Une grille tombe tant qu'il en reste. Frappe, puis avance.",
    theme: "market",
    width: 106 * T,
    height: H,
    killY: 15 * T,
    spawn: at(1.4),
    solids: [
      R(0, 12, 35, 4),
      R(38, 12, 68, 4),
      R(8, 10, 2, 2),
      R(22, 10, 3, 2),
      R(46, 10, 2, 2),
      R(60, 9, 2, 3),
      R(78, 10, 3, 2),
      R(92, 10, 2, 2),
    ],
    oneways: [R(18, 8, 4, 0.4), R(70, 8, 4, 0.4)],
    hazards: [spikes(35.2, 2.6)],
    springs: [],
    shards: [shard("marche", 1, 8.4, 8.6), shard("marche", 2, 60.3, 7.5), shard("marche", 3, 92.3, 8.6)],
    checkpoints: [at(40), at(72)],
    goal: goal(102),
    enemies: [
      foe("dummy", 5, 12, 16, 0),
      foe("hopper", 17, 12, 24, 10),
      foe("hopper", 21, 12, 24, 10),
      foe("hopper", 26, 12, 26, 10),
      foe("bruiser", 50, 12, 48, 16),
      foe("hopper", 56, 12, 26, 10),
      foe("hopper", 61, 12, 26, 10),
      foe("bruiser", 82, 12, 52, 16),
      foe("hopper", 88, 12, 28, 12),
      foe("bruiser", 94, 12, 52, 16),
    ],
    arenas: [
      { x: 14 * T, w: 16 * T },
      { x: 46 * T, w: 18 * T },
      { x: 78 * T, w: 20 * T },
    ],
    movers: [],
    banners: [
      { x: 120, text: "Trois coups s'enchaînent. Le troisième pousse plus fort." },
      { x: 14 * T, text: "La grille reste tant que les masques tiennent." },
    ],
    decor: [decor("sign", 3, 12), decor("lantern", 24, 10), decor("crate", 33, 12), decor("lamp", 68, 12), decor("sign", 100, 12)],
    boss: false,
  }),
  level({
    id: "pont",
    name: "Pont Néon",
    kicker: "Quartier 3 · le pont bouge",
    brief: "Les dalles se déplacent toutes seules. Monte dessus, attends le bon bord, et ne regarde pas le vide.",
    theme: "bridge",
    width: 108 * T,
    height: H,
    killY: 15 * T,
    spawn: at(1.2),
    solids: [
      R(0, 12, 14, 4),
      R(19, 12, 25, 4),
      R(47, 12, 14, 4),
      R(52, 7, 3, 1),
      R(64, 12, 16, 4),
      R(79, 4, 1, 8),
      R(82, 3, 1, 9),
      R(82, 6, 5, 1),
      R(87, 8, 4, 1),
      R(91, 10, 4, 1),
      R(95, 12, 13, 4),
    ],
    oneways: [R(80, 4, 2, 0.4)],
    hazards: [spikes(14.3, 4.4, 14), spikes(44, 3, 14), spikes(80, 2, 14)],
    springs: [],
    shards: [shard("pont", 1, 26, 10.2), shard("pont", 2, 52.6, 5.6), shard("pont", 3, 99, 10.2)],
    checkpoints: [at(22), at(66), at(97)],
    goal: goal(104),
    enemies: [
      foe("hopper", 24, 12, 26, 10),
      foe("hopper", 30, 12, 26, 10),
      foe("bruiser", 36, 12, 50, 16),
      foe("hopper", 68, 12, 28, 12),
      foe("hopper", 74, 12, 28, 12),
      foe("hopper", 100, 12, 30, 12),
    ],
    arenas: [
      { x: 22 * T, w: 18 * T },
      { x: 66 * T, w: 12 * T },
    ],
    movers: [
      mover(13.2, 11.15, 3.3, 0.45, "x", 3.15, 3.3, 0),
      mover(50.2, 10.4, 2.6, 0.45, "y", 1.7, 2.8, 0),
    ],
    banners: [
      { x: 200, text: "La dalle va et vient. Monte, laisse-la t'emmener." },
      { x: 47 * T, text: "Celle-ci monte. L'éclat est en haut." },
      { x: 76 * T, text: "Cheminée. Alterne les murs jusqu'à la corniche." },
    ],
    decor: [decor("lamp", 4, 12), decor("sign", 28, 12), decor("antenna", 70, 12), decor("lantern", 100, 12)],
    boss: false,
  }),
  level({
    id: "fete",
    name: "Fête Foraine",
    kicker: "Quartier 4 · rebonds",
    brief: "Le quartier cartoon rit trop fort. Les ressorts t'envoient au chapiteau. Les gants rouges, non.",
    theme: "fair",
    width: 112 * T,
    height: H,
    killY: 15 * T,
    spawn: at(1.2),
    solids: [
      R(0, 12, 28, 4),
      R(14, 7, 14, 1),
      R(28, 12, 26, 4),
      R(56, 12, 22, 4),
      R(74, 7, 10, 1),
      R(84, 12, 28, 4),
      R(90, 8, 5, 1),
    ],
    oneways: [R(40, 9, 5, 0.4), R(96, 9, 4, 0.4)],
    hazards: [spikes(24, 2), spikes(62, 3)],
    springs: [spring(12), spring(70), spring(88)],
    shards: [shard("fete", 1, 20, 5.5), shard("fete", 2, 77, 5.5), shard("fete", 3, 91.4, 6.4)],
    checkpoints: [at(34), at(76, 7), at(98)],
    goal: goal(106),
    enemies: [
      foe("hopper", 6, 12, 26, 10),
      foe("bruiser", 36, 12, 54, 16),
      foe("bruiser", 44, 12, 54, 16),
      foe("hopper", 50, 12, 28, 12),
      foe("bruiser", 92, 12, 56, 16),
      foe("hopper", 100, 12, 30, 12),
    ],
    arenas: [
      { x: 34 * T, w: 18 * T },
      { x: 88 * T, w: 16 * T },
    ],
    movers: [mover(58, 10.6, 3, 0.45, "x", 2.4, 2.6, 1)],
    banners: [
      { x: 180, text: "Le ressort sous tes pieds t'envoie au chapiteau." },
      { x: 34 * T, text: "Les brutes télégraphient. Recule pendant le rouge, punis après." },
    ],
    decor: [decor("tent", 2, 12), decor("wheel", 18, 7), decor("lamp", 48, 12), decor("tent", 96, 12), decor("wheel", 104, 12)],
    boss: false,
  }),
  level({
    id: "temple",
    name: "Temple de Pluie",
    kicker: "Quartier 5 · précision",
    brief: "Chaque mur est une prise. Chaque erreur, une chute. Le temple ne pardonne que les checkpoints.",
    theme: "temple",
    width: 124 * T,
    height: H,
    killY: 15 * T,
    spawn: at(1.2),
    solids: [
      R(0, 12, 12, 4),
      R(15, 12, 8, 4),
      R(26, 11, 8, 5),
      R(36, 10, 6, 6),
      R(45, 12, 8, 4),
      R(52, 4, 1, 8),
      R(55, 3, 1, 9),
      R(55, 6, 5, 1),
      R(60, 8, 4, 1),
      R(64, 10, 4, 1),
      R(68, 12, 16, 4),
      R(86, 12, 8, 4),
      R(84, 7, 6, 1),
      R(97, 12, 8, 4),
      R(108, 11, 6, 5),
      R(116, 12, 8, 4),
    ],
    oneways: [R(18, 9, 3, 0.4), R(53, 4, 2, 0.4), R(72, 8, 4, 0.4)],
    hazards: [spikes(12, 3, 14), spikes(53, 2, 14), spikes(94, 3)],
    springs: [spring(82)],
    shards: [shard("temple", 1, 18.6, 7.5), shard("temple", 2, 85.6, 5.5), shard("temple", 3, 109.4, 9.3)],
    checkpoints: [at(28, 11), at(70), at(100)],
    goal: goal(118),
    enemies: [
      foe("hopper", 8, 12, 30, 12),
      foe("hopper", 72, 12, 30, 12),
      foe("bruiser", 76, 12, 58, 16),
      foe("hopper", 80, 12, 30, 12),
      foe("bruiser", 89, 12, 58, 18),
      foe("hopper", 101, 12, 32, 12),
      foe("hopper", 119, 12, 32, 12),
    ],
    arenas: [{ x: 69 * T, w: 14 * T }],
    movers: [mover(23.2, 10.8, 2.4, 0.4, "y", 1.5, 3.1, 0.4)],
    banners: [
      { x: 160, text: "Les pics ne pardonnent pas. Saute large." },
      { x: 38 * T, text: "Cheminée. Alterne les murs, garde le cap vers le haut." },
      { x: 70 * T, text: "Ressort, puis la plateforme haute. L'éclat y est." },
    ],
    decor: [decor("shrine", 3, 12), decor("lantern", 30, 11), decor("shrine", 66, 12), decor("lantern", 110, 10), decor("shrine", 119, 12)],
    boss: false,
  }),
  level({
    id: "coeur",
    name: "Cœur Dual",
    kicker: "Quartier 6 · le gardien",
    brief: "Il porte les deux styles sur le même manteau. Esquive le poing, le rush, puis l'onde. Saute quand le sol s'allume.",
    theme: "core",
    width: 30 * T,
    height: H,
    killY: 15 * T,
    spawn: at(3),
    solids: [R(0, 0, 1, 16), R(29, 0, 1, 16), R(1, 12, 28, 4), R(12, 5, 6, 1)],
    oneways: [R(3, 8, 5, 0.45), R(22, 8, 5, 0.45)],
    hazards: [],
    springs: [],
    shards: [shard("coeur", 1, 4.2, 6.5), shard("coeur", 2, 23.2, 6.5), shard("coeur", 3, 14.2, 3.5)],
    checkpoints: [at(4)],
    goal: goal(26),
    enemies: [foe("boss", 14, 12, 210, 18)],
    arenas: [],
    movers: [],
    banners: [{ x: 80, text: "Saute l'onde. Punis-le quand il reprend son souffle." }],
    decor: [decor("shrine", 8, 12), decor("shrine", 24, 12)],
    boss: true,
  }),
];

export function levelIndex(id: string): number {
  return LEVELS.findIndex((l) => l.id === id);
}
