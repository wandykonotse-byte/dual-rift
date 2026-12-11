import type { HeroId } from "./types";

export type Rank = "S" | "A" | "B" | "C";

export type Save = {
  version: 1;
  hero: HeroId;
  skinKira: string;
  skinKai: string;
  cleared: boolean[];
  shards: string[];
  ranks: Record<string, Rank>;
  best: Record<string, number>;
  rift: boolean;
  shake: boolean;
  volume: number;
  introSeen: boolean;
};

const KEY = "dual-rift-v1";

export function defaultSave(): Save {
  return {
    version: 1,
    hero: "kira",
    skinKira: "kira-sakura",
    skinKai: "kai-mangue",
    cleared: [false, false, false, false, false, false],
    shards: [],
    ranks: {},
    best: {},
    rift: false,
    shake: true,
    volume: 0.8,
    introSeen: false,
  };
}

export function loadSave(): Save {
  const base = defaultSave();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Save>;
    if (parsed.version !== 1) return base;
    return {
      ...base,
      ...parsed,
      cleared: Array.isArray(parsed.cleared) ? parsed.cleared.slice(0, 6).concat(base.cleared).slice(0, 6) : base.cleared,
      shards: Array.isArray(parsed.shards) ? parsed.shards.filter((s) => typeof s === "string") : [],
      ranks: parsed.ranks && typeof parsed.ranks === "object" ? parsed.ranks : {},
      best: parsed.best && typeof parsed.best === "object" ? parsed.best : {},
    };
  } catch {
    return base;
  }
}

export function writeSave(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* private mode */
  }
}

const RANK_ORDER: Record<Rank, number> = { C: 1, B: 2, A: 3, S: 4 };

export function betterRank(a: Rank | undefined, b: Rank): Rank {
  if (!a) return b;
  return RANK_ORDER[b] > RANK_ORDER[a] ? b : a;
}

export function scoreRun(s: {
  time: number;
  damage: number;
  deaths: number;
  shards: number;
  maxCombo: number;
}): { score: number; rank: Rank } {
  const score = Math.max(
    0,
    Math.round(9000 - s.time * 16 - s.damage * 10 - s.deaths * 650 + s.shards * 800 + s.maxCombo * 70),
  );
  let rank: Rank = "C";
  if (s.deaths === 0 && s.shards >= 3 && score >= 8800) rank = "S";
  else if (score >= 6400) rank = "A";
  else if (score >= 4200) rank = "B";
  return { score, rank };
}

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}
