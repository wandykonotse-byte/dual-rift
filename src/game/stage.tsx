import { useEffect, useRef, useState, type PointerEvent } from "react";
import { paintWorld } from "./draw";
import { createMixer, type Mixer } from "./audio";
import { bossOf, createSim, statsOf, step, type RunStats, type Sim } from "./sim";
import { skinById } from "./content";
import { LEVELS } from "./levels";
import type { HeroId, Input } from "./types";
import { VIEW_H, VIEW_W } from "./types";

type Props = {
  levelIndex: number;
  hero: HeroId;
  skinId: string;
  collected: string[];
  rift: boolean;
  volume: number;
  shake: boolean;
  qa?: boolean;
  onShard: (id: string) => void;
  onWin: (stats: RunStats) => void;
  onExit: () => void;
};

function down(set: Set<string>, codes: string[]) {
  return codes.some((c) => set.has(c));
}

function readInput(keys: Set<string>, prev: Set<string>): Input {
  const jump = down(keys, ["Space", "KeyW", "KeyZ", "ArrowUp"]);
  const attack = down(keys, ["KeyJ", "KeyK"]);
  const dash = down(keys, ["ShiftLeft", "ShiftRight", "KeyE", "KeyL"]);
  return {
    left: down(keys, ["KeyA", "KeyQ", "ArrowLeft"]),
    right: down(keys, ["KeyD", "ArrowRight"]),
    down: down(keys, ["KeyS", "ArrowDown"]),
    jump,
    jumpPressed: jump && !down(prev, ["Space", "KeyW", "KeyZ", "ArrowUp"]),
    attack,
    attackPressed: attack && !down(prev, ["KeyJ", "KeyK"]),
    dash,
    dashPressed: dash && !down(prev, ["ShiftLeft", "ShiftRight", "KeyE", "KeyL"]),
  };
}

export function Stage(props: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<Sim | null>(null);
  const mixerRef = useRef<Mixer | null>(null);
  const keysRef = useRef(new Set<string>());
  const touchRef = useRef(new Set<string>());
  const forcedRef = useRef<string[] | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [touchUi, setTouchUi] = useState(false);
  const [hud, setHud] = useState({
    hp: 100,
    shards: 0,
    total: 3,
    combo: 0,
    banner: "",
    dash: 1,
    boss: 0,
    bossMax: 0,
    time: 0,
  });

  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const apply = () => setTouchUi(mq.matches || window.innerWidth < 860);
    apply();
    mq.addEventListener("change", apply);
    window.addEventListener("resize", apply);
    return () => {
      mq.removeEventListener("change", apply);
      window.removeEventListener("resize", apply);
    };
  }, []);

  useEffect(() => {
    const sim = createSim(props.levelIndex, props.hero, {
      collected: props.collected,
      rift: props.rift,
      shake: props.shake,
    });
    simRef.current = sim;
    const mixer = createMixer();
    mixerRef.current = mixer;
    mixer.setVolume(props.volume);
    mixer.setTheme(sim.level.theme);
    const keys = keysRef.current;
    const onDown = (e: KeyboardEvent) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      keys.add(e.code);
      if (e.code === "Escape" || e.code === "KeyP") {
        pausedRef.current = !pausedRef.current;
        setPaused(pausedRef.current);
      }
      mixer.unlock();
    };
    const onUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => keys.clear();
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    const onVis = () => {
      if (document.visibilityState === "visible") mixer.resume();
    };
    document.addEventListener("visibilitychange", onVis);

    let raf = 0;
    let dead = false;
    let last = performance.now();
    let acc = 0;
    let hudAcc = 0;
    let prev = new Set<string>();
    let won = false;
    const seenShards = new Set<string>();

    const loop = (now: number) => {
      if (dead) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const current = forcedRef.current ? new Set(forcedRef.current) : new Set([...keys, ...touchRef.current]);
      if (sim.hitstop > 0) sim.hitstop -= dt;
      else if (!pausedRef.current && sim.status === "play") {
        acc += dt;
        let guard = 0;
        let spent = false;
        while (acc >= 1 / 60 && guard < 5) {
          const input = readInput(current, prev);
          if (spent) {
            input.jumpPressed = false;
            input.attackPressed = false;
            input.dashPressed = false;
          }
          step(sim, 1 / 60, input);
          spent = true;
          acc -= 1 / 60;
          guard += 1;
        }
        prev = current;
        mixer.tick(dt);
        for (const ev of sim.events) {
          if (ev.startsWith("shard:")) {
            const id = ev.slice(6);
            if (!seenShards.has(id)) {
              seenShards.add(id);
              propsRef.current.onShard(id);
            }
          } else mixer.play(ev);
        }
        sim.events.length = 0;
      }
      if (!won && sim.status === "won") {
        won = true;
        propsRef.current.onWin(statsOf(sim));
      }
      hudAcc += dt;
      if (hudAcc > 0.1) {
        hudAcc = 0;
        const boss = bossOf(sim);
        const have = sim.level.shards.filter((s) => sim.collected.has(s.id)).length;
        setHud({
          hp: Math.max(0, sim.player.hp),
          shards: have,
          total: sim.level.shards.length,
          combo: sim.combo,
          banner: sim.bannerT > 0 ? sim.banner : "",
          dash: sim.player.dashCd <= 0 ? 1 : 1 - sim.player.dashCd / 0.58,
          boss: boss?.alive ? boss.hp : 0,
          bossMax: boss?.maxHp ?? 0,
          time: sim.time,
        });
      }
      const canvas = canvasRef.current;
      const wrap = wrapRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && wrap && ctx) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cw = wrap.clientWidth;
        const ch = wrap.clientHeight;
        const pw = Math.max(1, Math.floor(cw * dpr));
        const ph = Math.max(1, Math.floor(ch * dpr));
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw;
          canvas.height = ph;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = "#0e1018";
        ctx.fillRect(0, 0, cw, ch);
        const scale = Math.min(cw / VIEW_W, ch / VIEW_H);
        ctx.translate((cw - VIEW_W * scale) / 2, (ch - VIEW_H * scale) / 2);
        ctx.scale(scale, scale);
        paintWorld(ctx, sim, skinById(propsRef.current.skinId), now / 1000);
      }
      window.__controlsTest = {
        getX: () => sim.player.x,
        getY: () => sim.player.y,
        getYaw: () => sim.player.facing,
        getSpeed: () => sim.player.vx,
        setKeys: (codes: string[]) => {
          forcedRef.current = codes;
        },
      };
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVis);
      delete window.__controlsTest;
    };
    // Restart only when the run identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.levelIndex, props.hero, props.rift]);

  useEffect(() => {
    mixerRef.current?.setVolume(props.volume);
    if (simRef.current) simRef.current.shake = props.shake;
  }, [props.volume, props.shake]);

  const press = (code: string, e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    mixerRef.current?.unlock();
    e.currentTarget.setPointerCapture(e.pointerId);
    touchRef.current.add(code);
  };
  const release = (code: string) => touchRef.current.delete(code);
  const levelName = LEVELS[props.levelIndex]?.name ?? "Quartier";

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-bg text-fg" onPointerDown={() => mixerRef.current?.unlock()}>
      <div ref={wrapRef} className="absolute inset-0">
        <canvas ref={canvasRef} className="h-full w-full touch-none" aria-label="Aire de jeu Dual Rift" />
      </div>
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 md:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="pointer-events-auto min-w-40 rounded-lg border border-line bg-surface/90 px-3 py-2">
            <div className="mb-1 flex items-center justify-between text-xs text-muted">
              <span>{levelName || "Quartier"}</span>
              <span>{Math.ceil(hud.time)}s</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-label={`Vie ${Math.round(hud.hp)}`}>
              <div className="h-full bg-sakura" style={{ width: `${hud.hp}%` }} />
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full bg-teal" style={{ width: `${hud.dash * 100}%` }} />
            </div>
          </div>
          <div className="rounded-lg border border-line bg-surface/90 px-3 py-2 text-right">
            <p className="font-display text-lg font-bold text-amber">
              {hud.shards}/{hud.total}
            </p>
            <p className="text-xs text-muted">éclats</p>
            {hud.combo > 1 ? <p className="font-display text-xl text-sakura">x{hud.combo}</p> : null}
          </div>
        </div>
        {hud.bossMax > 0 ? (
          <div className="mx-auto w-full max-w-md rounded-lg border border-line bg-surface/90 px-3 py-2">
            <p className="text-center text-xs tracking-widest text-muted">COEUR DUAL</p>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full bg-amber" style={{ width: `${(hud.boss / hud.bossMax) * 100}%` }} />
            </div>
          </div>
        ) : (
          <div />
        )}
        <div className="flex items-end justify-between gap-3">
          {hud.banner ? (
            <p className="max-w-xl rounded-lg border border-line bg-surface/90 px-3 py-2 text-sm">{hud.banner}</p>
          ) : (
            <span />
          )}
          <button
            type="button"
            className="pointer-events-auto min-h-11 rounded-lg border border-line bg-surface px-4 text-sm font-semibold"
            onClick={() => {
              pausedRef.current = true;
              setPaused(true);
            }}
          >
            Pause
          </button>
        </div>
      </div>
      {touchUi ? (
        <div className="touch-dock pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3">
          <div className="pointer-events-auto flex gap-2">
            <Touch label="Gauche" onDown={(e) => press("ArrowLeft", e)} onUp={() => release("ArrowLeft")} />
            <Touch label="Droite" onDown={(e) => press("ArrowRight", e)} onUp={() => release("ArrowRight")} />
          </div>
          <div className="pointer-events-auto flex gap-2">
            <Touch label="Dash" onDown={(e) => press("ShiftLeft", e)} onUp={() => release("ShiftLeft")} />
            <Touch label="Attaque" onDown={(e) => press("KeyJ", e)} onUp={() => release("KeyJ")} />
            <Touch label="Saut" wide onDown={(e) => press("ArrowUp", e)} onUp={() => release("ArrowUp")} />
          </div>
        </div>
      ) : null}
      {paused ? (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-bg/80 p-4">
          <div className="w-full max-w-sm rounded-lg border border-line bg-surface p-6">
            <h2 className="font-display text-3xl font-bold">Pause</h2>
            <p className="mt-2 text-sm text-muted">Flèches ou ZQSD · Espace saut · J attaque · Shift dash</p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                className="min-h-11 rounded-lg bg-teal font-semibold text-bg"
                onClick={() => {
                  pausedRef.current = false;
                  setPaused(false);
                }}
              >
                Reprendre
              </button>
              <button type="button" className="min-h-11 rounded-lg border border-line" onClick={props.onExit}>
                Quitter le quartier
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Touch({
  label,
  wide,
  onDown,
  onUp,
}: {
  label: string;
  wide?: boolean;
  onDown: (e: PointerEvent<HTMLButtonElement>) => void;
  onUp: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`min-h-14 rounded-lg border border-line bg-surface/90 text-sm font-semibold ${wide ? "min-w-24" : "min-w-14"}`}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      {label}
    </button>
  );
}

declare global {
  interface Window {
    __controlsTest?: {
      getX: () => number;
      getY: () => number;
      getYaw: () => number;
      getSpeed: () => number;
      setKeys: (codes: string[]) => void;
    };
  }
}
