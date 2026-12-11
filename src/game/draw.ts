import { skinById, type Skin } from "./content";
import type { Enemy, Player, Sim } from "./sim";
import type { HeroId, Rect, ThemeId } from "./types";
import { VIEW_H, VIEW_W } from "./types";

const INK = "#16131c";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function capsule(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r: number,
  fill: string,
) {
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  ctx.lineWidth = r * 2 + 3.2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = r * 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx + 2, ry + 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

type Pose = {
  bob: number;
  lean: number;
  armF: number;
  armB: number;
  bendF: number;
  bendB: number;
  legF: number;
  legB: number;
  kneeF: number;
  kneeB: number;
  hair: number;
  skirt: number;
  blink: boolean;
  sx: number;
  sy: number;
};

function poseOf(p: { anim: string; attackT: number; attackDur: number; runPhase: number; vy: number; vx: number; grounded: boolean; squash: number; hurtT: number }, t: number, squashMul: number): Pose {
  const s = Math.sin(p.runPhase);
  const bob = p.anim === "run" ? Math.abs(Math.sin(p.runPhase * 2)) * -4 : Math.sin(t * 2.2) * 1.4;
  let pose: Pose = {
    bob,
    lean: 0,
    armF: 0.9,
    armB: 2.2,
    bendF: 0.3,
    bendB: 0.2,
    legF: Math.PI / 2 - 0.12,
    legB: Math.PI / 2 + 0.12,
    kneeF: 0.15,
    kneeB: 0.1,
    hair: Math.sin(t * 3) * 0.25 - p.vx * 0.0015,
    skirt: Math.sin(t * 4) * 0.15 + p.vx * 0.002,
    blink: Math.sin(t * 1.7) > 0.97,
    sx: 1,
    sy: 1,
  };
  if (p.anim === "run") {
    pose = {
      ...pose,
      lean: 0.08,
      armF: 0.5 + s * 0.9,
      armB: 0.5 - s * 0.9,
      bendF: 0.45,
      bendB: 0.45,
      legF: Math.PI / 2 - s * 0.62,
      legB: Math.PI / 2 + s * 0.62,
      kneeF: Math.max(0, s) * 1.05,
      kneeB: Math.max(0, -s) * 0.45,
    };
  } else if (p.anim === "jump") {
    pose = { ...pose, lean: -0.08, armF: -2.3, armB: -1.1, bendF: 0.2, bendB: 0.2, legF: Math.PI / 2 - 0.45, legB: Math.PI / 2 + 0.2, kneeF: 1.05, kneeB: 0.8, bob: 0 };
  } else if (p.anim === "fall") {
    pose = { ...pose, armF: -1.2, armB: 0.4, legF: Math.PI / 2 - 0.2, legB: Math.PI / 2 + 0.35, kneeF: 0.3, kneeB: 0.2, bob: 0 };
  } else if (p.anim === "wall") {
    pose = { ...pose, lean: -0.35, armF: -1.6, armB: 1.2, legF: Math.PI / 2 - 0.8, legB: Math.PI / 2 + 0.2, kneeF: 1.1, kneeB: 0.2 };
  } else if (p.anim === "dash") {
    pose = { ...pose, lean: -0.7, armF: -0.2, armB: 2.6, legF: Math.PI / 2 + 0.4, legB: Math.PI / 2 + 0.8, kneeF: 0.2, kneeB: 0.6, bob: -6 };
  } else if (p.anim === "hurt") {
    pose = { ...pose, lean: 0.4, armF: -2.2, armB: -2.4, legF: Math.PI / 2 - 0.4, legB: Math.PI / 2 + 0.5, kneeF: 0.4, kneeB: 0.3 };
  } else if (p.anim === "atk1" || p.anim === "atk2" || p.anim === "atk3") {
    const u = Math.min(1, p.attackT / Math.max(0.12, p.attackDur));
    const swing = u < 0.35 ? u / 0.35 : 1 - (u - 0.35) / 0.65;
    const heavy = p.anim === "atk3";
    pose = {
      ...pose,
      lean: heavy ? 0.2 * swing : 0.1,
      armF: 2.4 - swing * (heavy ? 3.2 : 2.6),
      bendF: 0.2 + swing * 0.4,
      armB: 1.6,
      legF: Math.PI / 2 - 0.35 * swing,
      legB: Math.PI / 2 + 0.25,
      kneeF: 0.2,
      kneeB: 0.15,
    };
  }
  if (!p.grounded) {
    const st = Math.max(-0.1, Math.min(0.14, -p.vy / 1400));
    pose.sy = 1 + st;
    pose.sx = 1 - st * 0.55;
  }
  if (p.squash > 0) {
    const k = (p.squash / 0.14) * squashMul;
    pose.sy *= 1 - 0.22 * k;
    pose.sx *= 1 + 0.16 * k;
  }
  return pose;
}

function limb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ang: number,
  bend: number,
  len: number,
  thick: number,
  fill: string,
  shoe?: string,
) {
  const a = len * 0.5;
  const b = len * 0.5;
  const x2 = x + Math.cos(ang) * a;
  const y2 = y + Math.sin(ang) * a;
  const sang = ang + bend;
  const x3 = x2 + Math.cos(sang) * b;
  const y3 = y2 + Math.sin(sang) * b;
  capsule(ctx, x, y, x2, y2, thick, fill);
  capsule(ctx, x2, y2, x3, y3, thick * 0.86, shoe ?? fill);
  return { x: x3, y: y3 };
}

function paintKira(ctx: CanvasRenderingContext2D, skin: Skin, pose: Pose, flash: boolean) {
  const C = (hex: string) => (flash ? "#fffaf4" : hex);
  const jacket = C(skin.jacket);
  const cloth = C(skin.cloth);
  const skinC = C(skin.skin);
  const hair = C(skin.hair);
  ctx.fillStyle = "rgba(8,10,16,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(pose.hair);
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.moveTo(-6, -78);
  ctx.quadraticCurveTo(-28 - pose.hair * 20, -40, -16, -8);
  ctx.quadraticCurveTo(-8, -30, -2, -70);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  limb(ctx, -6, -36, pose.legB, pose.kneeB, 34, 5.2, cloth, C(skin.shoe));
  limb(ctx, 2, -58, pose.armB, pose.bendB, 26, 4.2, jacket);

  roundRect(ctx, -13, -70, 26, 36, 8);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, -11, -68, 22, 32, 7);
  ctx.fillStyle = jacket;
  ctx.fill();
  ctx.fillStyle = C(skin.accent);
  ctx.fillRect(-3, -64, 4, 18);

  ctx.save();
  ctx.translate(0, -40);
  ctx.rotate(pose.skirt);
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.lineTo(12, -4);
  ctx.lineTo(16, 12);
  ctx.lineTo(-16, 14);
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(10, -3);
  ctx.lineTo(13, 10);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fillStyle = cloth;
  ctx.fill();
  ctx.restore();

  limb(ctx, 6, -36, pose.legF, pose.kneeF, 34, 5.4, skinC, C(skin.shoe));

  blob(ctx, 2, -82, 15, 16, skinC);
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.ellipse(0, -90, 16, 12, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = C(skin.hairHi);
  ctx.fillRect(6, -96, 4, 16);

  if (!pose.blink) {
    eye(ctx, 8, -82, true);
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -82);
    ctx.lineTo(13, -82);
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(8, -76);
  ctx.lineTo(12, -74);
  ctx.stroke();

  limb(ctx, 8, -60, pose.armF, pose.bendF, 28, 4.4, jacket);
  extra(ctx, skin, -2, -96);
}

function paintKai(ctx: CanvasRenderingContext2D, skin: Skin, pose: Pose, flash: boolean) {
  const C = (hex: string) => (flash ? "#fffaf4" : hex);
  const jacket = C(skin.jacket);
  const cloth = C(skin.cloth);
  ctx.fillStyle = "rgba(8,10,16,0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 20, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  limb(ctx, -7, -32, pose.legB, pose.kneeB, 30, 6.4, cloth, C(skin.shoe));
  limb(ctx, -2, -54, pose.armB, pose.bendB, 24, 5.4, jacket);

  roundRect(ctx, -18, -66, 36, 36, 12);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRect(ctx, -16, -64, 32, 32, 11);
  ctx.fillStyle = jacket;
  ctx.fill();
  ctx.strokeStyle = C(skin.accent);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -60);
  ctx.quadraticCurveTo(0, -48, 2, -36);
  ctx.stroke();
  if (skin.extra === "wave") {
    ctx.strokeStyle = C(skin.accent);
    ctx.beginPath();
    ctx.moveTo(-8, -46);
    ctx.quadraticCurveTo(-2, -40, 2, -46);
    ctx.quadraticCurveTo(6, -52, 10, -46);
    ctx.stroke();
  }
  if (skin.extra === "star") {
    ctx.fillStyle = C(skin.accent);
    ctx.beginPath();
    ctx.arc(8, -48, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (skin.extra === "belt") {
    ctx.fillStyle = INK;
    ctx.fillRect(-16, -38, 32, 5);
    ctx.fillStyle = C(skin.accent);
    ctx.fillRect(-3, -38, 6, 5);
  }

  limb(ctx, 7, -32, pose.legF, pose.kneeF, 30, 6.6, cloth, C(skin.shoe));

  blob(ctx, 4, -78, 18, 16, C(skin.skin));
  ctx.fillStyle = C(skin.hair);
  for (const [dx, dy, r] of [
    [-8, -90, 7],
    [0, -96, 8],
    [8, -90, 7],
    [14, -82, 5],
  ] as const) {
    ctx.beginPath();
    ctx.ellipse(dx, dy, r, r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = C(skin.hairHi);
  ctx.beginPath();
  ctx.ellipse(2, -98, 3, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!pose.blink) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(10, -78, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(11.4, -78, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(12.4, -79, 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(8, -70, 5, 0.1, 1.1);
  ctx.stroke();

  limb(ctx, 10, -56, pose.armF, pose.bendF, 26, 5.6, jacket);
  ctx.fillStyle = C(skin.skin);
  ctx.beginPath();
  ctx.arc(10 + Math.cos(pose.armF) * 26, -56 + Math.sin(pose.armF) * 26, 5, 0, Math.PI * 2);
  ctx.fill();
}

function eye(ctx: CanvasRenderingContext2D, x: number, y: number, anime: boolean) {
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(x, y, anime ? 7 : 5, anime ? 5.5 : 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2418";
  ctx.beginPath();
  ctx.ellipse(x + 1.5, y, anime ? 3.2 : 2.4, anime ? 3.6 : 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(x + 3, y - 1.6, 1.3, 0, Math.PI * 2);
  ctx.fill();
}

function extra(ctx: CanvasRenderingContext2D, skin: Skin, x: number, y: number) {
  if (skin.extra === "moon") {
    ctx.strokeStyle = skin.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x + 14, y + 6, 5, 0.6, 2.4);
    ctx.stroke();
  } else if (skin.extra === "crown") {
    ctx.fillStyle = skin.accent;
    ctx.beginPath();
    ctx.moveTo(x - 6, y + 8);
    ctx.lineTo(x - 4, y);
    ctx.lineTo(x, y + 6);
    ctx.lineTo(x + 4, y - 2);
    ctx.lineTo(x + 8, y + 6);
    ctx.lineTo(x + 12, y);
    ctx.lineTo(x + 14, y + 8);
    ctx.fill();
  } else if (skin.extra === "ribbon") {
    ctx.fillStyle = skin.accent;
    ctx.beginPath();
    ctx.moveTo(-8, -70);
    ctx.lineTo(-22, -58);
    ctx.lineTo(-8, -60);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, -66);
    ctx.lineTo(-18, -78);
    ctx.lineTo(-6, -70);
    ctx.fill();
  } else if (skin.extra === "goggles") {
    ctx.strokeStyle = skin.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(-2, -92, 16, 7);
  }
}

export function paintActor(
  ctx: CanvasRenderingContext2D,
  hero: HeroId,
  skin: Skin,
  x: number,
  y: number,
  facing: number,
  poseSrc: Parameters<typeof poseOf>[0],
  time: number,
  alpha = 1,
) {
  const pose = poseOf(poseSrc, time, hero === "kai" ? 1.45 : 0.75);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(facing * pose.sx, pose.sy);
  ctx.rotate(pose.lean);
  ctx.translate(0, pose.bob);
  if (hero === "kira") paintKira(ctx, skin, pose, false);
  else paintKai(ctx, skin, pose, false);
  ctx.restore();
}

function paintFoe(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
  if (!e.alive && e.deadT <= 0) return;
  const flash = e.flash > 0;
  const pose = poseOf(
    {
      anim: !e.alive ? "hurt" : e.lunge > 0 || e.state === "dash" ? "dash" : e.windup > 0 || e.state === "punch" || e.state === "slam" ? "atk3" : Math.abs(e.vx) > 20 ? "run" : "idle",
      attackT: e.windup > 0 ? 0.05 : 0.2,
      attackDur: 0.3,
      runPhase: time * 10,
      vy: e.vy,
      vx: e.vx,
      grounded: e.grounded,
      squash: 0,
      hurtT: e.stun > 0 ? 0.1 : 0,
    },
    time,
    1,
  );
  ctx.save();
  ctx.globalAlpha = e.alive ? 1 : e.deadT / 0.35;
  ctx.translate(e.x + e.w / 2, e.y + e.h);
  const sc = e.type === "boss" ? 1.55 : e.type === "bruiser" ? 1.12 : 1;
  ctx.scale(e.facing * sc * pose.sx, sc * pose.sy);
  ctx.rotate(pose.lean * 0.6);
  if (e.type === "dummy") {
    ctx.fillStyle = flash ? "#fff" : "#8a5a32";
    roundRect(ctx, -6, -70, 12, 70, 4);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    blob(ctx, 0, -78, 16, 14, flash ? "#fff" : "#ff4d8d");
  } else if (e.type === "bruiser") {
    limb(ctx, -8, -24, pose.legB, pose.kneeB, 22, 7, flash ? "#fff" : "#3a2a22", "#1a1422");
    limb(ctx, 8, -24, pose.legF, pose.kneeF, 22, 7, flash ? "#fff" : "#3a2a22", "#1a1422");
    blob(ctx, 0, -48, 22, 20, flash ? "#fff" : "#ffb020");
    blob(ctx, 0, -72, 14, 12, flash ? "#fff" : "#f0c09a");
    ctx.fillStyle = INK;
    ctx.fillRect(-10, -76, 18, 5);
    capsule(ctx, 12, -52, 26, -40, 7, flash ? "#fff" : "#e23b4a");
    capsule(ctx, -12, -52, -26, -36, 7, flash ? "#fff" : "#e23b4a");
  } else if (e.type === "boss") {
    ctx.fillStyle = flash ? "#fff" : "#2a1438";
    ctx.beginPath();
    ctx.moveTo(-8, -40);
    ctx.quadraticCurveTo(-36, -20, -20, 0);
    ctx.lineTo(8, 0);
    ctx.quadraticCurveTo(-10, -30, -4, -50);
    ctx.fill();
    limb(ctx, -6, -36, pose.legB, pose.kneeB, 36, 7, flash ? "#fff" : "#2a241c");
    limb(ctx, 8, -36, pose.legF, pose.kneeF, 36, 7, flash ? "#fff" : "#3a2418");
    roundRect(ctx, -20, -86, 20, 52, 8);
    ctx.fillStyle = flash ? "#fff" : "#ff4d8d";
    ctx.fill();
    roundRect(ctx, 0, -86, 20, 52, 8);
    ctx.fillStyle = flash ? "#fff" : "#ffb020";
    ctx.fill();
    blob(ctx, 2, -100, 16, 16, flash ? "#fff" : "#f3efe6");
    ctx.fillStyle = "#ff4d8d";
    ctx.fillRect(-12, -106, 14, 16);
    ctx.fillStyle = "#ffb020";
    ctx.fillRect(2, -106, 14, 16);
    if (e.state === "punch" || e.state === "slam") {
      capsule(ctx, 10, -70, 36, -50, 6, "#f3efe6");
    }
  } else {
    limb(ctx, -4, -34, pose.legB, pose.kneeB, 30, 4.6, flash ? "#fff" : "#1c2430", "#f4efe6");
    limb(ctx, 4, -34, pose.legF, pose.kneeF, 30, 4.6, flash ? "#fff" : "#1c2430", "#f4efe6");
    roundRect(ctx, -12, -64, 24, 32, 8);
    ctx.fillStyle = flash ? "#fff" : "#147a86";
    ctx.fill();
    blob(ctx, 2, -74, 12, 12, flash ? "#fff" : "#142028");
    ctx.fillStyle = "#d7fff8";
    ctx.fillRect(4, -76, 10, 3);
  }
  ctx.restore();
}

const THEME_SKY: Record<ThemeId, [string, string, string]> = {
  dawn: ["#1a1440", "#3a2458", "#ff4d8d"],
  market: ["#141828", "#243044", "#ffb020"],
  bridge: ["#101828", "#16324a", "#2ec4b6"],
  fair: ["#1a1030", "#3a2060", "#ffb020"],
  temple: ["#10141c", "#1c2838", "#9fb4c8"],
  core: ["#140818", "#2a1030", "#ff4d8d"],
};

export function paintWorld(ctx: CanvasRenderingContext2D, sim: Sim, skin: Skin, time: number) {
  const { level, cam } = sim;
  const amp = sim.shake ? sim.trauma * sim.trauma * 12 : 0;
  ctx.save();
  ctx.translate((Math.sin(time * 46) * amp) | 0, (Math.cos(time * 37) * amp * 0.7) | 0);
  ctx.translate(-cam.x, -cam.y);

  const sky = THEME_SKY[level.theme];
  const g = ctx.createLinearGradient(0, 0, 0, level.height);
  g.addColorStop(0, sky[0]);
  g.addColorStop(0.7, sky[1]);
  g.addColorStop(1, "#0e1018");
  ctx.fillStyle = g;
  ctx.fillRect(cam.x - 20, cam.y - 20, VIEW_W + 40, VIEW_H + 40);

  paintParallax(ctx, level.theme, cam.x, cam.y, time);

  for (const d of level.decor) paintDecor(ctx, d.kind, d.x, d.y, level.theme, time);

  for (const hz of level.hazards) {
    ctx.fillStyle = "#c43858";
    const n = Math.max(1, Math.floor(hz.w / 16));
    for (let i = 0; i < n; i++) {
      const x = hz.x + (i * hz.w) / n;
      ctx.beginPath();
      ctx.moveTo(x, hz.y + hz.h);
      ctx.lineTo(x + hz.w / n / 2, hz.y);
      ctx.lineTo(x + hz.w / n, hz.y + hz.h);
      ctx.fill();
    }
  }

  for (const s of level.springs) {
    ctx.strokeStyle = "#ffb020";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s.x + 6, s.y + s.h);
    ctx.lineTo(s.x + 10, s.y + 8);
    ctx.lineTo(s.x + 18, s.y + s.h - 2);
    ctx.lineTo(s.x + 26, s.y + 6);
    ctx.lineTo(s.x + s.w - 4, s.y + s.h);
    ctx.stroke();
    ctx.fillStyle = "#ff4d8d";
    ctx.fillRect(s.x, s.y + s.h - 6, s.w, 6);
  }

  for (const m of sim.movers) paintPlat(ctx, m, level.theme, true);
  for (const s of level.oneways) paintPlat(ctx, s, level.theme, true);
  for (const s of level.solids) {
    if (s.y > level.height * 0.85 && s.h > 80) paintPlat(ctx, s, level.theme, false);
    else paintPlat(ctx, s, level.theme, false);
  }

  sim.level.arenas.forEach((a, i) => {
    if (!sim.sealed[i]) return;
    ctx.fillStyle = "rgba(255,77,141,0.85)";
    ctx.fillRect(a.x - 10, cam.y, 8, VIEW_H);
    ctx.fillRect(a.x + a.w, cam.y, 8, VIEW_H);
  });

  for (const s of level.shards) {
    if (sim.collected.has(s.id)) continue;
    const bob = Math.sin(time * 3 + s.x) * 4;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.rotate(time);
    ctx.fillStyle = "#ffb020";
    ctx.strokeStyle = "#fff6e0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 12);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  for (const c of level.checkpoints) {
    const on = sim.checkpoint.x === c.x && sim.checkpoint.y === c.y;
    ctx.fillStyle = INK;
    ctx.fillRect(c.x + 16, c.y + 8, 4, 44);
    ctx.fillStyle = on ? "#2ec4b6" : "#5c6578";
    ctx.beginPath();
    ctx.moveTo(c.x + 20, c.y + 10);
    ctx.lineTo(c.x + 40, c.y + 18);
    ctx.lineTo(c.x + 20, c.y + 26);
    ctx.fill();
  }

  const bossUp = sim.enemies.some((e) => e.type === "boss" && e.alive);
  ctx.fillStyle = bossUp ? "#3a3148" : "#f3efe6";
  roundRect(ctx, level.goal.x, level.goal.y, level.goal.w, level.goal.h, 8);
  ctx.fill();
  ctx.fillStyle = "#ff4d8d";
  ctx.fillRect(level.goal.x, level.goal.y, level.goal.w / 2, level.goal.h);
  ctx.fillStyle = "#ffb020";
  ctx.fillRect(level.goal.x + level.goal.w / 2, level.goal.y, level.goal.w / 2, level.goal.h);
  if (!bossUp) {
    ctx.strokeStyle = "#2ec4b6";
    ctx.lineWidth = 3;
    ctx.strokeRect(level.goal.x + 4, level.goal.y + 4, level.goal.w - 8, level.goal.h - 8);
  }

  for (const e of sim.enemies) {
    if (e.type === "boss" && e.wave > 0) {
      ctx.strokeStyle = "rgba(255,176,32,0.85)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(e.x + e.w / 2, e.y + e.h, e.wave, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    paintFoe(ctx, e, time);
  }

  for (const tr of sim.trail) {
    paintActor(ctx, sim.hero.id, skin, tr.x + sim.player.w / 2, tr.y + sim.player.h, tr.facing, sim.player, time, tr.a);
  }
  if (sim.player.iframe <= 0 || Math.sin(time * 40) > 0) {
    paintActor(ctx, sim.hero.id, skin, sim.player.x + sim.player.w / 2, sim.player.y + sim.player.h, sim.player.facing, sim.player, time, 1);
  }

  for (const part of sim.particles) {
    ctx.globalAlpha = Math.max(0, part.life / part.max);
    ctx.fillStyle = part.color;
    ctx.fillRect(part.x, part.y, part.size, part.size);
    ctx.globalAlpha = 1;
  }
  ctx.font = "700 16px Outfit, sans-serif";
  ctx.textAlign = "center";
  for (const f of sim.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 180, VIEW_W / 2, VIEW_H / 2, 560);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(6,8,14,0.45)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (sim.player.hp < 36) {
    ctx.fillStyle = "rgba(180, 30, 60, 0.18)";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function paintPlat(ctx: CanvasRenderingContext2D, s: Rect, theme: ThemeId, thin: boolean) {
  const accent = theme === "fair" || theme === "core" ? "#ffb020" : theme === "bridge" ? "#2ec4b6" : "#ff4d8d";
  if (thin) {
    ctx.fillStyle = accent;
    roundRect(ctx, s.x, s.y, s.w, Math.max(10, s.h), 5);
    ctx.fill();
    return;
  }
  ctx.fillStyle = "#1c2230";
  roundRect(ctx, s.x, s.y, s.w, s.h, 8);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(s.x, s.y, s.w, 7);
  ctx.fillStyle = "rgba(243,239,230,0.08)";
  ctx.fillRect(s.x + 6, s.y + 12, Math.max(0, s.w - 12), 4);
}

function paintParallax(ctx: CanvasRenderingContext2D, theme: ThemeId, camX: number, camY: number, time: number) {
  const moonX = camX * 0.15 + 180;
  const moonY = camY * 0.1 + 70 + Math.sin(time * 0.3) * 4;
  ctx.fillStyle = theme === "fair" ? "#ffb020" : "#f3efe6";
  ctx.beginPath();
  ctx.arc(moonX, moonY, theme === "core" ? 26 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (theme === "core") {
    ctx.fillStyle = "#ff4d8d";
    ctx.beginPath();
    ctx.arc(moonX + 10, moonY, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  const base = camY + VIEW_H * 0.72;
  for (let i = -2; i < 14; i++) {
    const x = i * 170 - (camX * 0.2) % 170;
    const bh = 70 + ((i * 53) & 127);
    ctx.fillStyle = theme === "fair" ? "#2a1848" : "#16182a";
    ctx.fillRect(x, base - bh, 120, bh + 200);
    ctx.fillStyle = theme === "dawn" ? "rgba(255,77,141,0.45)" : "rgba(255,176,32,0.35)";
    for (let w = 0; w < 3; w++) ctx.fillRect(x + 16 + w * 28, base - bh + 18, 10, 14);
  }
  for (let i = -2; i < 16; i++) {
    const x = i * 140 - (camX * 0.45) % 140;
    const bh = 50 + ((i * 37) & 80);
    ctx.fillStyle = theme === "temple" ? "#1a2430" : "#121722";
    ctx.fillRect(x, base - bh + 40, 100, bh + 180);
  }
}

function paintDecor(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, theme: ThemeId, time: number) {
  if (kind === "antenna") {
    ctx.strokeStyle = "#a39c90";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 20, y);
    ctx.lineTo(x + 20, y - 70);
    ctx.stroke();
    ctx.strokeRect(x + 6, y - 78, 28, 10);
  } else if (kind === "sign" || kind === "lamp" || kind === "lantern") {
    ctx.fillStyle = INK;
    ctx.fillRect(x + 18, y - 64, 4, 64);
    ctx.fillStyle = kind === "lantern" || theme === "temple" ? "#ff4d8d" : "#ffb020";
    roundRect(ctx, x, y - 78, 40, 22, 4);
    ctx.fill();
  } else if (kind === "tent") {
    ctx.fillStyle = "#e23b4a";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 30, y - 50);
    ctx.lineTo(x + 60, y);
    ctx.fill();
    ctx.fillStyle = "#f3efe6";
    ctx.beginPath();
    ctx.moveTo(x + 18, y);
    ctx.lineTo(x + 30, y - 28);
    ctx.lineTo(x + 42, y);
    ctx.fill();
  } else if (kind === "wheel") {
    ctx.strokeStyle = "#ffb020";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x + 30, y - 40, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(x + 30, y - 40);
    ctx.rotate(time * 0.4);
    ctx.beginPath();
    ctx.moveTo(-28, 0);
    ctx.lineTo(28, 0);
    ctx.moveTo(0, -28);
    ctx.lineTo(0, 28);
    ctx.stroke();
    ctx.restore();
  } else if (kind === "shrine") {
    ctx.fillStyle = "#8d2a3a";
    ctx.fillRect(x, y - 10, 50, 10);
    ctx.fillStyle = "#1a1422";
    ctx.fillRect(x + 8, y - 36, 8, 26);
    ctx.fillRect(x + 34, y - 36, 8, 26);
    ctx.fillStyle = "#f3efe6";
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 36);
    ctx.lineTo(x + 25, y - 58);
    ctx.lineTo(x + 54, y - 36);
    ctx.fill();
  } else if (kind === "crate") {
    ctx.fillStyle = "#8a5a32";
    ctx.fillRect(x, y - 28, 32, 28);
    ctx.strokeStyle = INK;
    ctx.strokeRect(x, y - 28, 32, 28);
  }
}

export function paintBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, theme: ThemeId, time: number) {
  const sky = THEME_SKY[theme];
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, sky[0]);
  g.addColorStop(1, "#0e1018");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  paintParallax(ctx, theme, time * 24, h * 0.15, time);
}

export function paintPortrait(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hero: HeroId,
  skin: Skin,
  time: number,
) {
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, hero === "kira" ? "#2a1438" : "#2a2010");
  g.addColorStop(1, "#0e1018");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const player: Player = {
    x: 0,
    y: 0,
    w: 28,
    h: 52,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: 100,
    grounded: true,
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
    lastAttack: 0,
    hurtT: 0,
    squash: 0,
    runPhase: time * 2,
    springCd: 0,
    anim: "idle",
  };
  const scale = Math.min(w / 160, h / 200);
  ctx.save();
  ctx.translate(w / 2, h * 0.78);
  ctx.scale(scale, scale);
  paintActor(ctx, hero, skin, 0, 0, 1, player, time);
  ctx.restore();
}

export function portraitSkin(id: string): Skin {
  return skinById(id);
}
