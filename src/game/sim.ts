import { HEROES, type HeroStats } from "./content";
import type { FoeType, HeroId, Input, Level, Rect } from "./types";
import { LEVELS } from "./levels";
import { PH, PW, VIEW_H, VIEW_W } from "./types";

export type Collider = Rect & { oneway?: boolean; id?: string };

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  g: number;
};

export type Floater = { x: number; y: number; text: string; life: number; color: string };

export type Trail = { x: number; y: number; facing: number; a: number };

type FoeState = "walk" | "punch" | "dash" | "slam" | "recover";

export type Enemy = {
  type: FoeType;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  dmg: number;
  alive: boolean;
  deadT: number;
  facing: 1 | -1;
  dir: 1 | -1;
  spawnX: number;
  spawnY: number;
  stun: number;
  flash: number;
  windup: number;
  lunge: number;
  atkCd: number;
  touchCd: number;
  jumpCd: number;
  grounded: boolean;
  lastSwing: number;
  state: FoeState;
  elapsed: number;
  did: boolean;
  wave: number;
  waveHit: boolean;
  slamArmed: boolean;
};

export type Player = {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  grounded: boolean;
  rider: string | null;
  wall: number;
  wallSlide: boolean;
  coyote: number;
  buffer: number;
  airJumps: number;
  airDash: boolean;
  jumpCut: boolean;
  drop: number;
  dashing: number;
  dashCd: number;
  iframe: number;
  attackT: number;
  attackDur: number;
  combo: number;
  swingId: number;
  lastAttack: number;
  hurtT: number;
  squash: number;
  runPhase: number;
  springCd: number;
  anim: string;
};

export type Mover = Collider & {
  id: string;
  originX: number;
  originY: number;
  axis: "x" | "y";
  amp: number;
  period: number;
  phase: number;
  dx: number;
  dy: number;
};

export type Sim = {
  level: Level;
  hero: HeroStats;
  player: Player;
  enemies: Enemy[];
  movers: Mover[];
  checkpoint: { x: number; y: number };
  collected: Set<string>;
  got: number;
  time: number;
  deaths: number;
  damage: number;
  combo: number;
  maxCombo: number;
  lastHit: number;
  status: "play" | "won";
  hitstop: number;
  trauma: number;
  banner: string;
  bannerT: number;
  shown: Set<number>;
  particles: Particle[];
  floaters: Floater[];
  trail: Trail[];
  events: string[];
  winDelay: number;
  shake: boolean;
  cam: { x: number; y: number };
  sealed: boolean[];
};

export type RunStats = {
  time: number;
  damage: number;
  deaths: number;
  shards: number;
  maxCombo: number;
  gotIds: string[];
};

function overlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function burst(sim: Sim, x: number, y: number, color: string, n: number, speed = 180) {
  for (let i = 0; i < n; i++) {
    if (sim.particles.length > 180) sim.particles.shift();
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.35 + Math.random());
    sim.particles.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 40,
      life: 0.35 + Math.random() * 0.25,
      max: 0.5,
      color,
      size: 2 + Math.random() * 3,
      g: 500,
    });
  }
}

function floater(sim: Sim, x: number, y: number, text: string, color: string) {
  if (sim.floaters.length > 24) sim.floaters.shift();
  sim.floaters.push({ x, y, text, life: 0.7, color });
}

export function createSim(
  index: number,
  heroId: HeroId,
  opts: { collected: string[]; rift: boolean; shake: boolean },
): Sim {
  const level = LEVELS[index] ?? LEVELS[0]!;
  const hero = HEROES[heroId];
  const rift = opts.rift;
  const enemies: Enemy[] = level.enemies.map((s) => ({
    type: s.type,
    x: s.x,
    y: s.y,
    w: s.w,
    h: s.h,
    vx: 0,
    vy: 0,
    hp: Math.round(s.hp * (rift && s.type !== "dummy" ? 1.5 : 1)),
    maxHp: Math.round(s.hp * (rift && s.type !== "dummy" ? 1.5 : 1)),
    dmg: Math.round(s.dmg * (rift ? 1.3 : 1)),
    alive: true,
    deadT: 0,
    facing: 1,
    dir: 1,
    spawnX: s.x,
    spawnY: s.y,
    stun: 0,
    flash: 0,
    windup: 0,
    lunge: 0,
    atkCd: 0.4,
    touchCd: 0,
    jumpCd: 0.6,
    grounded: false,
    lastSwing: -1,
    state: "walk",
    elapsed: 0,
    did: false,
    wave: 0,
    waveHit: false,
    slamArmed: false,
  }));
  if (rift && !level.boss) {
    const extra = enemies.find((e) => e.type === "hopper");
    if (extra) {
      enemies.push({
        ...extra,
        x: extra.x + 80,
        spawnX: extra.spawnX + 80,
        hp: extra.maxHp,
        alive: true,
      });
    }
  }
  const movers: Mover[] = level.movers.map((m, i) => ({
    id: `m${i}`,
    x: m.x,
    y: m.y,
    w: m.w,
    h: m.h,
    oneway: true,
    originX: m.x,
    originY: m.y,
    axis: m.axis,
    amp: m.amp,
    period: m.period,
    phase: m.phase ?? 0,
    dx: 0,
    dy: 0,
  }));
  const player: Player = {
    x: level.spawn.x,
    y: level.spawn.y,
    w: PW,
    h: PH,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: 100,
    grounded: false,
    rider: null,
    wall: 0,
    wallSlide: false,
    coyote: 0,
    buffer: 0,
    airJumps: 1,
    airDash: true,
    jumpCut: false,
    drop: 0,
    dashing: 0,
    dashCd: 0,
    iframe: 0,
    attackT: 0,
    attackDur: 0.2,
    combo: 0,
    swingId: 0,
    lastAttack: -10,
    hurtT: 0,
    squash: 0,
    runPhase: 0,
    springCd: 0,
    anim: "idle",
  };
  return {
    level,
    hero,
    player,
    enemies,
    movers,
    checkpoint: { ...level.spawn },
    collected: new Set(opts.collected),
    got: 0,
    time: 0,
    deaths: 0,
    damage: 0,
    combo: 0,
    maxCombo: 0,
    lastHit: -10,
    status: "play",
    hitstop: 0,
    trauma: 0,
    banner: level.banners[0]?.text ?? "",
    bannerT: 3.2,
    shown: new Set([0]),
    particles: [],
    floaters: [],
    trail: [],
    events: [],
    winDelay: -1,
    shake: opts.shake,
    cam: {
      x: clamp(level.spawn.x - VIEW_W * 0.35, 0, Math.max(0, level.width - VIEW_W)),
      y: clamp(level.spawn.y - VIEW_H * 0.55, 0, Math.max(0, level.height - VIEW_H)),
    },
    sealed: level.arenas.map(() => false),
  };
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function buildColliders(sim: Sim): Collider[] {
  const list: Collider[] = [];
  for (const s of sim.level.solids) list.push(s);
  for (const m of sim.movers) list.push(m);
  sim.level.arenas.forEach((a, i) => {
    if (!sim.sealed[i]) return;
    list.push({ x: a.x - 14, y: 0, w: 18, h: sim.level.height });
    list.push({ x: a.x + a.w - 4, y: 0, w: 18, h: sim.level.height });
  });
  return list;
}

function resolveX(b: { x: number; y: number; w: number; h: number; vx: number; wall: number }, solids: Collider[]) {
  b.wall = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (const s of solids) {
      if (s.oneway) continue;
      if (!overlap(b, s)) continue;
      if (b.y + b.h <= s.y + 8) continue;
      const fromLeft = b.x + b.w - s.x < s.x + s.w - b.x;
      if (b.vx > 0 || (b.vx === 0 && fromLeft)) {
        b.x = s.x - b.w - 0.01;
        b.wall = 1;
      } else {
        b.x = s.x + s.w + 0.01;
        b.wall = -1;
      }
      b.vx = 0;
    }
  }
}

function resolveY(
  b: { x: number; y: number; w: number; h: number; vy: number; grounded: boolean; rider: string | null; drop: number },
  solids: Collider[],
  prevBottom: number,
): number {
  let impact = 0;
  b.grounded = false;
  b.rider = null;
  for (let pass = 0; pass < 2; pass++) {
    for (const s of solids) {
      if (!overlap(b, s)) continue;
      if (s.oneway) {
        if (b.vy < 0) continue;
        if (prevBottom > s.y + 3) continue;
        if (b.drop > 0) continue;
        b.y = s.y - b.h;
        impact = Math.max(impact, b.vy);
        b.vy = 0;
        b.grounded = true;
        b.rider = s.id ?? null;
        continue;
      }
      if (b.vy >= 0 && prevBottom <= s.y + 10) {
        b.y = s.y - b.h;
        impact = Math.max(impact, b.vy);
        b.vy = 0;
        b.grounded = true;
        b.rider = s.id ?? null;
      } else if (b.vy < 0 && b.y < s.y + s.h && prevBottom > s.y + 4) {
        b.y = s.y + s.h;
        b.vy = 0;
      }
    }
  }
  return impact;
}

function hasFloor(solids: Collider[], x: number, y: number): boolean {
  const p = { x: x - 2, y, w: 4, h: 10 };
  return solids.some((s) => !s.oneway && overlap(p, s)) || solids.some((s) => s.oneway && overlap(p, s) && y <= s.y + 4);
}

function hurtPlayer(sim: Sim, dmg: number, fromX: number) {
  const p = sim.player;
  if (p.iframe > 0 || p.hp <= 0 || dmg <= 0) return;
  p.hp -= dmg;
  p.iframe = 0.85;
  p.hurtT = 0.28;
  p.attackT = 0;
  p.vy = -300;
  p.vx = Math.sign(p.x - fromX) * 240 || -p.facing * 240;
  sim.damage += dmg;
  sim.combo = 0;
  sim.trauma = Math.min(1, sim.trauma + 0.5);
  sim.hitstop = 0.06;
  sim.events.push("hurt");
  floater(sim, p.x, p.y - 10, `-${dmg}`, "#ff6b6b");
  burst(sim, p.x + p.w / 2, p.y + 20, "#ff4d8d", 10, 160);
  if (p.hp <= 0) respawn(sim);
}

function respawn(sim: Sim) {
  const p = sim.player;
  p.hp = 100;
  p.x = sim.checkpoint.x;
  p.y = sim.checkpoint.y;
  p.vx = 0;
  p.vy = 0;
  p.iframe = 1.25;
  p.attackT = 0;
  p.dashing = 0;
  sim.deaths += 1;
  sim.events.push("die");
  sim.trauma = Math.min(1, sim.trauma + 0.4);
  for (const e of sim.enemies) {
    if (!e.alive) continue;
    e.x = e.spawnX;
    e.y = e.spawnY;
    e.vx = 0;
    e.vy = 0;
    e.stun = 0.2;
    e.lunge = 0;
    e.windup = 0;
  }
}

function tryJump(sim: Sim) {
  const p = sim.player;
  const h = sim.hero;
  if (p.grounded || p.coyote > 0) {
    p.vy = h.jump;
    p.grounded = false;
    p.coyote = 0;
    p.buffer = 0;
    p.jumpCut = false;
    p.rider = null;
    sim.events.push("jump");
    return;
  }
  if (p.wall !== 0) {
    p.vy = -620;
    p.vx = -p.wall * 390;
    p.facing = p.wall > 0 ? -1 : 1;
    p.airJumps = 1;
    p.airDash = true;
    p.buffer = 0;
    p.jumpCut = false;
    p.coyote = 0;
    sim.events.push("wall");
    burst(sim, p.x + p.w / 2, p.y + p.h, "#f3efe6", 6, 120);
    return;
  }
  if (p.airJumps > 0) {
    p.vy = h.djump;
    p.airJumps -= 1;
    p.buffer = 0;
    p.jumpCut = false;
    sim.events.push("djump");
    burst(sim, p.x + p.w / 2, p.y + p.h, "#2ec4b6", 6, 100);
  }
}

function stepBoss(e: Enemy, p: Player, dt: number) {
  const dx = p.x + p.w / 2 - (e.x + e.w / 2);
  e.facing = dx >= 0 ? 1 : -1;
  e.elapsed += dt;
  const phase = e.hp < e.maxHp * 0.34 ? 3 : e.hp < e.maxHp * 0.66 ? 2 : 1;
  const dist = Math.abs(dx);
  if (e.state === "walk") {
    e.vx = e.facing * (phase === 1 ? 80 : 120);
    if (dist < 110 && e.elapsed > 0.45) {
      e.state = "punch";
      e.elapsed = 0;
      e.did = false;
      e.vx = 0;
    } else if (phase >= 2 && dist > 150 && e.elapsed > 1.15) {
      e.state = "dash";
      e.elapsed = 0;
      e.did = false;
    } else if (phase >= 3 && e.elapsed > 2.1) {
      e.state = "slam";
      e.elapsed = 0;
      e.vy = -560;
      e.slamArmed = true;
      e.vx = e.facing * 40;
    }
  } else if (e.state === "punch") {
    e.vx = 0;
    if (e.elapsed > 0.26 && e.elapsed < 0.42 && !e.did) e.did = true;
    if (e.elapsed > 0.56) {
      e.state = "recover";
      e.elapsed = 0;
    }
  } else if (e.state === "dash") {
    e.vx = e.facing * 480;
    if (e.elapsed > 0.4) {
      e.state = "recover";
      e.elapsed = 0;
      e.vx = 0;
      e.did = false;
    }
  } else if (e.state === "slam") {
    e.vx = e.facing * 36;
    if (e.grounded && e.elapsed > 0.18 && e.slamArmed) {
      e.wave = 12;
      e.waveHit = false;
      e.slamArmed = false;
      e.state = "recover";
      e.elapsed = 0;
      e.vx = 0;
    }
  } else {
    e.vx = 0;
    if (e.elapsed > (phase === 3 ? 0.32 : 0.48)) {
      e.state = "walk";
      e.elapsed = 0;
    }
  }
}

function stepFoe(e: Enemy, p: Player, solids: Collider[], dt: number) {
  e.atkCd = Math.max(0, e.atkCd - dt);
  e.jumpCd = Math.max(0, e.jumpCd - dt);
  e.windup = Math.max(0, e.windup - dt);
  e.lunge = Math.max(0, e.lunge - dt);
  const dx = p.x - e.x;
  const see = Math.abs(dx) < (e.type === "bruiser" ? 320 : 260) && Math.abs(p.y - e.y) < 110;
  if (see) e.facing = dx >= 0 ? 1 : -1;
  if (e.lunge > 0) {
    e.vx = e.facing * (e.type === "bruiser" ? 360 : 280);
    return;
  }
  if (e.windup > 0) {
    e.vx = 0;
    if (e.windup <= dt) e.lunge = e.type === "bruiser" ? 0.36 : 0.2;
    return;
  }
  const ahead = e.x + (e.dir > 0 ? e.w + 6 : -6);
  const floorY = e.y + e.h + 2;
  const gap = !hasFloor(solids, ahead, floorY);
  const wallProbe = { x: e.x + (e.dir > 0 ? e.w : -6), y: e.y + 8, w: 6, h: e.h * 0.5 };
  const blocked = solids.some((s) => !s.oneway && overlap(wallProbe, s));
  if (gap || blocked) e.dir = (e.dir * -1) as 1 | -1;
  if (see && Math.abs(dx) < (e.type === "bruiser" ? 64 : 50) && e.atkCd <= 0) {
    e.windup = e.type === "bruiser" ? 0.48 : 0.26;
    e.atkCd = e.type === "bruiser" ? 1.35 : 1.05;
    e.facing = dx >= 0 ? 1 : -1;
    e.dir = e.facing;
    e.vx = 0;
    return;
  }
  if (see && p.y + 30 < e.y && Math.abs(dx) < 140 && e.grounded && e.jumpCd <= 0 && e.type === "hopper") {
    e.vy = -520;
    e.jumpCd = 0.9;
  }
  const speed = see ? (e.type === "bruiser" ? 95 : 120) : e.type === "bruiser" ? 55 : 70;
  e.dir = see ? e.facing : e.dir;
  e.vx = e.dir * speed;
}

export function step(sim: Sim, dt: number, input: Input) {
  if (sim.status !== "play") return;
  const p = sim.player;
  const h = sim.hero;
  sim.time += dt;
  sim.trauma = Math.max(0, sim.trauma - dt * 1.7);
  p.iframe = Math.max(0, p.iframe - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.squash = Math.max(0, p.squash - dt);
  p.drop = Math.max(0, p.drop - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.springCd = Math.max(0, p.springCd - dt);
  if (p.attackT > 0) {
    p.attackT += dt;
    if (p.attackT > p.attackDur) p.attackT = 0;
  }
  sim.bannerT = Math.max(0, sim.bannerT - dt);

  for (const m of sim.movers) {
    const prevX = m.x;
    const prevY = m.y;
    const s = Math.sin((sim.time / m.period) * Math.PI * 2 + m.phase);
    if (m.axis === "x") {
      m.x = m.originX + s * m.amp;
      m.y = m.originY;
    } else {
      m.y = m.originY + s * m.amp;
      m.x = m.originX;
    }
    m.dx = m.x - prevX;
    m.dy = m.y - prevY;
  }

  const aliveIn = (a: { x: number; w: number }) =>
    sim.enemies.some((e) => e.alive && e.x + e.w / 2 >= a.x + 8 && e.x + e.w / 2 <= a.x + a.w - 8);
  sim.level.arenas.forEach((a, i) => {
    const inside = p.x > a.x + 28 && p.x + p.w < a.x + a.w - 8;
    if (inside && aliveIn(a)) sim.sealed[i] = true;
    if (!aliveIn(a)) sim.sealed[i] = false;
    if (!inside && p.x + p.w < a.x) sim.sealed[i] = false;
  });

  const solids = buildColliders(sim);
  if (p.rider) {
    const m = sim.movers.find((mv) => mv.id === p.rider);
    if (m) {
      p.x += m.dx;
      p.y += m.dy;
    }
  }

  if (p.attackT <= 0 && p.dashing <= 0) {
    if (input.left && !input.right) p.facing = -1;
    if (input.right && !input.left) p.facing = 1;
  }

  const dropNow = input.down && input.jumpPressed && p.grounded;
  if (dropNow) {
    p.drop = 0.18;
    p.grounded = false;
    p.vy = 40;
  } else if (input.jumpPressed) {
    p.buffer = 0.13;
  } else {
    p.buffer = Math.max(0, p.buffer - dt);
  }

  if (input.dashPressed && p.dashCd <= 0 && (p.grounded || p.airDash) && p.hurtT <= 0) {
    const dir: 1 | -1 = input.left && !input.right ? -1 : input.right && !input.left ? 1 : p.facing;
    p.facing = dir;
    p.dashing = 0.16;
    p.dashCd = 0.58;
    p.vx = dir * h.dash;
    p.vy *= 0.15;
    if (!p.grounded) p.airDash = false;
    p.iframe = Math.max(p.iframe, 0.12);
    sim.events.push("dash");
    burst(sim, p.x + p.w / 2, p.y + p.h * 0.5, "#f3efe6", 8, 80);
  }

  if (
    input.attackPressed &&
    p.hurtT <= 0 &&
    (p.attackT <= 0 || p.attackT > p.attackDur * 0.5)
  ) {
    if (sim.time - p.lastAttack > 0.48) p.combo = 0;
    else p.combo = (p.combo + 1) % 3;
    p.attackDur = h.atk[p.combo] ?? 0.22;
    p.attackT = 0.001;
    p.swingId += 1;
    p.lastAttack = sim.time;
    sim.events.push("swing");
  }

  if (p.dashing > 0) {
    p.dashing -= dt;
    p.vx = p.facing * h.dash;
    p.vy *= 0.85;
  } else {
    const wish = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const accel = (p.grounded ? 2600 : 1700) * dt;
    if (wish !== 0) {
      const target = wish * h.speed;
      const d = target - p.vx;
      p.vx += Math.sign(d) * Math.min(Math.abs(d), accel);
    } else if (p.grounded) {
      const f = Math.min(Math.abs(p.vx), 2400 * dt);
      p.vx -= Math.sign(p.vx) * f;
    } else {
      p.vx *= Math.exp(-0.7 * dt);
    }
  }

  let g = p.vy < 0 ? 1750 : 2900;
  if (input.jump && p.vy < 0 && Math.abs(p.vy) < 90) g = 1050;
  if (!input.jump && p.vy < 0 && !p.jumpCut && p.dashing <= 0) {
    p.vy *= 0.48;
    p.jumpCut = true;
  }
  if (p.dashing <= 0) {
    p.vy += g * dt;
    if (p.vy > 920) p.vy = 920;
  }

  p.wall = 0;
  p.x += p.vx * dt;
  resolveX(p, solids);
  if (p.wall === 0) {
    const dir = input.left && !input.right ? -1 : input.right && !input.left ? 1 : 0;
    if (dir !== 0 && !p.grounded) {
      const probe = { x: p.x + (dir > 0 ? p.w : -4), y: p.y + 6, w: 4, h: p.h - 14 };
      if (solids.some((s) => !s.oneway && overlap(probe, s))) p.wall = dir;
    }
  }
  p.wallSlide = p.wall !== 0 && !p.grounded && p.vy > 0 && p.dashing <= 0;
  if (p.wallSlide) p.vy = Math.min(p.vy, 150);

  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;
  const impact = resolveY(p, solids, prevBottom);
  if (impact > 360) {
    p.squash = 0.12 * h.squash;
    sim.events.push("land");
    burst(sim, p.x + p.w / 2, p.y + p.h, "#c8c2b6", 5, 70);
  }
  if (p.grounded) {
    p.coyote = 0.12;
    p.airJumps = 1;
    p.airDash = true;
  } else {
    p.coyote = Math.max(0, p.coyote - dt);
  }
  if (p.buffer > 0 && !dropNow) tryJump(sim);

  p.x = clamp(p.x, 2, sim.level.width - p.w - 2);

  if (p.springCd <= 0 && p.vy >= -10) {
    const hit = sim.level.springs.find((s) => overlap(p, s));
    if (hit) {
      p.vy = -980;
      p.grounded = false;
      p.jumpCut = false;
      p.airJumps = 1;
      p.springCd = 0.28;
      p.rider = null;
      sim.events.push("spring");
    }
  }

  if (Math.abs(p.vx) > 30 && p.grounded) p.runPhase += dt * Math.abs(p.vx) * 0.045;
  else p.runPhase += dt * 2;

  if (p.y > sim.level.killY) {
    hurtPlayer(sim, 100, p.x);
  } else {
    for (const hz of sim.level.hazards) {
      if (overlap(p, hz)) {
        hurtPlayer(sim, 100, hz.x);
        break;
      }
    }
  }

  const reach = (h.dmg[p.combo] ?? 8) > 14 ? 62 : 46;
  const active = p.attackT > 0.06 && p.attackT < 0.16;
  const hb: Rect =
    p.facing > 0
      ? { x: p.x + p.w * 0.4, y: p.y + 6, w: reach, h: p.h - 12 }
      : { x: p.x + p.w * 0.6 - reach, y: p.y + 6, w: reach, h: p.h - 12 };

  for (const e of sim.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    e.touchCd = Math.max(0, e.touchCd - dt);
    if (!e.alive) {
      e.deadT -= dt;
      continue;
    }
    if (e.stun > 0) {
      e.stun -= dt;
      e.vx *= 0.9;
    } else if (e.type === "boss") stepBoss(e, p, dt);
    else if (e.type === "dummy") e.vx = 0;
    else stepFoe(e, p, solids, dt);

    if (e.type !== "dummy") {
      const foeBody = e as Enemy & { wall: number; rider: string | null; drop: number };
      foeBody.wall = 0;
      foeBody.drop = 0;
      foeBody.rider = null;
      e.vy += 2700 * dt;
      if (e.vy > 880) e.vy = 880;
      e.x += e.vx * dt;
      resolveX(foeBody, solids);
      const pb = e.y + e.h;
      e.y += e.vy * dt;
      resolveY(foeBody, solids, pb);
    }
    if (e.y > sim.level.killY + 40) {
      e.x = e.spawnX;
      e.y = e.spawnY;
      e.vx = 0;
      e.vy = 0;
    }

    if (active && e.lastSwing !== p.swingId && overlap(hb, e) && e.alive) {
      e.lastSwing = p.swingId;
      const dmg = h.dmg[p.combo] ?? 8;
      const kb = h.knock[p.combo] ?? 180;
      e.hp -= dmg;
      e.vx = p.facing * kb;
      e.vy = -180;
      e.stun = p.combo === 2 ? 0.42 : 0.22;
      e.flash = 0.08;
      if (p.combo === 2 && e.type === "boss") {
        e.state = "recover";
        e.elapsed = 0;
      }
      sim.hitstop = p.combo === 2 ? 0.08 : 0.045;
      sim.trauma = Math.min(1, sim.trauma + (p.combo === 2 ? 0.45 : 0.25));
      if (sim.time - sim.lastHit < 1.6) sim.combo += 1;
      else sim.combo = 1;
      sim.lastHit = sim.time;
      sim.maxCombo = Math.max(sim.maxCombo, sim.combo);
      sim.events.push(p.combo === 2 ? "heavy" : "hit");
      floater(sim, e.x + e.w / 2, e.y, `${dmg}`, "#f3efe6");
      burst(sim, e.x + e.w / 2, e.y + e.h * 0.4, e.type === "bruiser" ? "#ffb020" : "#2ec4b6", 8, 200);
      if (e.hp <= 0) {
        e.alive = false;
        e.deadT = 0.35;
        burst(sim, e.x + e.w / 2, e.y + e.h / 2, "#ff4d8d", 16, 240);
        if (e.type === "boss") {
          sim.winDelay = 1.15;
          sim.events.push("win");
          sim.trauma = 0.8;
        }
      }
    }

    if (e.alive && e.stun <= 0 && e.touchCd <= 0 && e.type !== "dummy" && overlap(p, e)) {
      let dangerous = true;
      if (e.type === "boss") {
        const punching = e.state === "punch" && e.did;
        const dashing = e.state === "dash";
        dangerous = punching || dashing;
      }
      if (dangerous) {
        e.touchCd = 0.7;
        hurtPlayer(sim, e.dmg, e.x + e.w / 2);
      }
    }

    if (e.type === "boss" && e.wave > 0) {
      e.wave += dt * 460;
      if (!e.waveHit && p.grounded && p.iframe <= 0) {
        const dist = Math.abs(p.x + p.w / 2 - (e.x + e.w / 2));
        if (dist < e.wave && dist > e.wave - 34) {
          e.waveHit = true;
          hurtPlayer(sim, 20, e.x);
        }
      }
      if (e.wave > 560) e.wave = 0;
    }
  }

  for (const c of sim.level.checkpoints) {
    const box = { x: c.x - 10, y: c.y, w: 48, h: PH };
    if (overlap(p, box) && (sim.checkpoint.x !== c.x || sim.checkpoint.y !== c.y)) {
      sim.checkpoint = { x: c.x, y: c.y };
      p.hp = Math.max(p.hp, 82);
      sim.events.push("check");
    }
  }

  for (const s of sim.level.shards) {
    if (sim.collected.has(s.id)) continue;
    const box = { x: s.x - 10, y: s.y - 10, w: 36, h: 36 };
    if (overlap(p, box)) {
      sim.collected.add(s.id);
      sim.got += 1;
      sim.events.push("shard");
      sim.events.push(`shard:${s.id}`);
      burst(sim, s.x, s.y, "#ffb020", 10, 140);
    }
  }

  sim.level.banners.forEach((b, i) => {
    if (sim.shown.has(i)) return;
    if (p.x > b.x) {
      sim.shown.add(i);
      sim.banner = b.text;
      sim.bannerT = 3.4;
    }
  });

  const bossAlive = sim.enemies.some((e) => e.type === "boss" && e.alive);
  if (!bossAlive && overlap(p, sim.level.goal) && sim.winDelay < 0) {
    sim.winDelay = 0.45;
    sim.events.push("win");
  }
  if (sim.winDelay > 0) {
    sim.winDelay -= dt;
    if (sim.winDelay <= 0) sim.status = "won";
  }

  if (p.hurtT > 0) p.anim = "hurt";
  else if (p.attackT > 0) p.anim = p.combo === 2 ? "atk3" : p.combo === 1 ? "atk2" : "atk1";
  else if (p.dashing > 0) p.anim = "dash";
  else if (p.wallSlide) p.anim = "wall";
  else if (!p.grounded && p.vy < 0) p.anim = "jump";
  else if (!p.grounded) p.anim = "fall";
  else if (Math.abs(p.vx) > 28) p.anim = "run";
  else p.anim = "idle";

  if (p.dashing > 0) {
    sim.trail.push({ x: p.x, y: p.y, facing: p.facing, a: 0.45 });
    if (sim.trail.length > 6) sim.trail.shift();
  } else if (sim.trail.length) {
    const t = sim.trail[0];
    if (t) t.a -= dt * 2;
    sim.trail = sim.trail.filter((tr) => tr.a > 0);
  }

  let w = 0;
  for (const part of sim.particles) {
    part.life -= dt;
    if (part.life <= 0) continue;
    part.x += part.vx * dt;
    part.y += part.vy * dt;
    part.vy += part.g * dt;
    sim.particles[w++] = part;
  }
  sim.particles.length = w;
  w = 0;
  for (const f of sim.floaters) {
    f.life -= dt;
    f.y -= 36 * dt;
    if (f.life > 0) sim.floaters[w++] = f;
  }
  sim.floaters.length = w;

  const look = p.facing * 90 + p.vx * 0.12;
  let tx = p.x + p.w / 2 + look - VIEW_W / 2;
  let ty = p.y + p.h / 2 - 40 - VIEW_H / 2;
  tx = clamp(tx, 0, Math.max(0, sim.level.width - VIEW_W));
  ty = clamp(ty, 0, Math.max(0, sim.level.height - VIEW_H));
  const k = 1 - Math.exp(-4.2 * dt);
  sim.cam.x += (tx - sim.cam.x) * k;
  sim.cam.y += (ty - sim.cam.y) * k;
}

export function statsOf(sim: Sim): RunStats {
  return {
    time: sim.time,
    damage: sim.damage,
    deaths: sim.deaths,
    shards: sim.level.shards.filter((s) => sim.collected.has(s.id)).length,
    maxCombo: sim.maxCombo,
    gotIds: [...sim.collected],
  };
}

export function bossOf(sim: Sim): Enemy | undefined {
  return sim.enemies.find((e) => e.type === "boss" && (e.alive || e.deadT > 0));
}
