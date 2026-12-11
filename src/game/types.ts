export const TILE = 48;
export const PW = 28;
export const PH = 52;
export const VIEW_W = 960;
export const VIEW_H = 540;

export type ThemeId = "dawn" | "market" | "bridge" | "fair" | "temple" | "core";
export type HeroId = "kira" | "kai";
export type FoeType = "hopper" | "bruiser" | "boss" | "dummy";
export type DecorKind =
  | "antenna"
  | "sign"
  | "lantern"
  | "tent"
  | "wheel"
  | "shrine"
  | "lamp"
  | "crate";

export type Rect = { x: number; y: number; w: number; h: number };

export type EnemySpawn = {
  type: FoeType;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  dmg: number;
};

export type MoverDef = {
  x: number;
  y: number;
  w: number;
  h: number;
  axis: "x" | "y";
  amp: number;
  period: number;
  phase?: number;
};

export type Level = {
  id: string;
  name: string;
  kicker: string;
  brief: string;
  theme: ThemeId;
  width: number;
  height: number;
  killY: number;
  spawn: { x: number; y: number };
  solids: Rect[];
  oneways: Rect[];
  hazards: Rect[];
  springs: Rect[];
  shards: { id: string; x: number; y: number }[];
  checkpoints: { x: number; y: number }[];
  goal: Rect;
  enemies: EnemySpawn[];
  arenas: { x: number; w: number }[];
  movers: MoverDef[];
  banners: { x: number; text: string }[];
  decor: { kind: DecorKind; x: number; y: number }[];
  boss: boolean;
};

export type Input = {
  left: boolean;
  right: boolean;
  down: boolean;
  jump: boolean;
  jumpPressed: boolean;
  attack: boolean;
  attackPressed: boolean;
  dash: boolean;
  dashPressed: boolean;
};
