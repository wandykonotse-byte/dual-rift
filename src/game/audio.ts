import type { ThemeId } from "./types";

type Kind = OscillatorType;

const THEMES: Record<ThemeId, number[]> = {
  dawn: [220, 262, 330, 392, 330, 262],
  market: [196, 247, 294, 392, 330, 247],
  bridge: [174, 220, 261, 349, 261, 220],
  fair: [247, 311, 370, 494, 370, 311],
  temple: [164, 196, 246, 329, 246, 196],
  core: [146, 174, 220, 293, 220, 174],
};

export type Mixer = {
  unlock: () => void;
  setVolume: (v: number) => void;
  setTheme: (t: ThemeId) => void;
  play: (name: string) => void;
  tick: (dt: number) => void;
  resume: () => void;
};

export function createMixer(): Mixer {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let music: GainNode | null = null;
  let sfx: GainNode | null = null;
  let vol = 0.8;
  let theme: ThemeId = "dawn";
  let acc = 0;
  let step = 0;
  let started = false;

  function ensure(): AudioContext | null {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      music = ctx.createGain();
      sfx = ctx.createGain();
      music.gain.value = 0.22;
      sfx.gain.value = 0.7;
      music.connect(master);
      sfx.connect(master);
      master.connect(ctx.destination);
      master.gain.value = vol * vol;
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  }

  function tone(freq: number, dur: number, type: Kind, gain: number, bus: "sfx" | "music" = "sfx") {
    if (!ctx || !sfx || !music) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    const t0 = ctx.currentTime;
    g.gain.setValueAtTime(Math.max(0.0001, gain), t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(bus === "music" ? music : sfx);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  const clips: Record<string, () => void> = {
    jump: () => tone(520, 0.12, "square", 0.08),
    djump: () => tone(680, 0.12, "square", 0.07),
    wall: () => tone(440, 0.1, "triangle", 0.08),
    dash: () => tone(180, 0.14, "sawtooth", 0.06),
    swing: () => tone(210 + Math.random() * 40, 0.07, "square", 0.05),
    hit: () => {
      tone(140, 0.09, "square", 0.1);
      tone(420, 0.06, "triangle", 0.05);
    },
    heavy: () => {
      tone(90, 0.16, "sawtooth", 0.1);
      tone(240, 0.1, "square", 0.06);
    },
    hurt: () => tone(110, 0.18, "sawtooth", 0.09),
    shard: () => {
      tone(880, 0.1, "sine", 0.07);
      tone(1320, 0.14, "sine", 0.05);
    },
    spring: () => tone(300, 0.16, "triangle", 0.08),
    land: () => tone(90, 0.06, "sine", 0.04),
    check: () => tone(660, 0.12, "sine", 0.06),
    die: () => tone(80, 0.28, "sawtooth", 0.08),
    win: () => {
      tone(523, 0.14, "triangle", 0.07);
      tone(659, 0.16, "triangle", 0.06);
      tone(784, 0.22, "sine", 0.06);
    },
  };

  return {
    unlock() {
      started = true;
      ensure();
    },
    resume() {
      if (started) ensure();
    },
    setVolume(v: number) {
      vol = Math.max(0, Math.min(1, v));
      if (master && ctx) master.gain.setTargetAtTime(vol * vol, ctx.currentTime, 0.03);
    },
    setTheme(t: ThemeId) {
      theme = t;
    },
    play(name: string) {
      if (!started || vol <= 0.001) return;
      ensure();
      clips[name]?.();
    },
    tick(dt: number) {
      if (!started || vol <= 0.001) return;
      const audio = ensure();
      if (!audio || !music) return;
      acc += dt;
      const beat = theme === "fair" ? 0.28 : theme === "core" ? 0.42 : 0.34;
      const notes = THEMES[theme];
      while (acc >= beat) {
        acc -= beat;
        const freq = notes[step % notes.length] ?? 220;
        step += 1;
        if (step % 8 === 0) tone(freq / 2, beat * 1.6, "sine", 0.05, "music");
        else if (step % 2 === 0) tone(freq, beat * 0.9, "triangle", 0.04, "music");
      }
    },
  };
}
