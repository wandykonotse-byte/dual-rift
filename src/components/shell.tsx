import { useEffect, useRef, useState } from "react";
import { ChevronRight, Lock, Play, RotateCcw, Shirt, Sparkles } from "lucide-react";
import { HEROES, OUTRO, SKINS, STORY, activeSkin, skinById, skinsFor } from "@/game/content";
import { paintBackdrop, paintPortrait } from "@/game/draw";
import { LEVELS } from "@/game/levels";
import { Stage } from "@/game/stage";
import { betterRank, defaultSave, formatTime, loadSave, scoreRun, writeSave, type Rank, type Save } from "@/game/save";
import type { RunStats } from "@/game/sim";
import type { HeroId, ThemeId } from "@/game/types";

type Screen = "title" | "story" | "heroes" | "hub" | "wardrobe" | "help" | "brief" | "play" | "result";

type Result = RunStats & { score: number; rank: Rank; fresh: string[]; firstFinale: boolean };

const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-teal px-4 text-base font-semibold text-bg transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:opacity-40";
const ghost =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-base font-semibold text-fg transition hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal";

export function GameApp() {
  const [save, setSave] = useState<Save>(defaultSave);
  const [screen, setScreen] = useState<Screen>("title");
  const [level, setLevel] = useState(0);
  const [hard, setHard] = useState(false);
  const [wipe, setWipe] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [qa, setQa] = useState(false);

  useEffect(() => {
    const loaded = loadSave();
    setSave(loaded);
    const params = new URLSearchParams(window.location.search);
    if (params.get("qa") === "1") {
      setQa(true);
      setScreen("play");
      setLevel(0);
    }
  }, []);

  const persist = (next: Save) => {
    setSave(next);
    writeSave(next);
  };

  const chooseHero = (hero: HeroId) => {
    const next = { ...save, hero };
    const skin = hero === "kira" ? next.skinKira : next.skinKai;
    if (!skinById(skin).unlocked(next) || skinById(skin).hero !== hero) {
      if (hero === "kira") next.skinKira = "kira-sakura";
      else next.skinKai = "kai-mangue";
    }
    persist(next);
    setScreen(next.introSeen ? "hub" : "story");
  };

  const openLevel = (index: number) => {
    if (index > 0 && !save.cleared[index - 1]) return;
    setLevel(index);
    setScreen("brief");
  };

  const onWin = (stats: RunStats) => {
    const before = new Set(SKINS.filter((s) => s.unlocked(save)).map((s) => s.id));
    const shards = Array.from(new Set([...save.shards, ...stats.gotIds]));
    const cleared = save.cleared.map((c, i) => c || i === level);
    const ranked = scoreRun({
      time: stats.time,
      damage: stats.damage,
      deaths: stats.deaths,
      shards: stats.shards,
      maxCombo: stats.maxCombo,
    });
    const key = `${LEVELS[level]?.id ?? "run"}${hard ? ":rift" : ""}`;
    const firstFinale = level === 5 && !save.cleared[5];
    const next: Save = {
      ...save,
      shards,
      cleared,
      rift: save.rift || level === 5,
      ranks: { ...save.ranks, [key]: betterRank(save.ranks[key], ranked.rank) },
      best: { ...save.best, [key]: Math.max(save.best[key] ?? 0, ranked.score) },
    };
    const fresh = SKINS.filter((s) => s.unlocked(next) && !before.has(s.id)).map((s) => s.name);
    persist(next);
    setResult({ ...stats, ...ranked, fresh, firstFinale });
    setScreen("result");
  };

  if (screen === "play") {
    const skin = activeSkin(save);
    return (
      <Stage
        levelIndex={level}
        hero={save.hero}
        skinId={skin.id}
        collected={save.shards}
        rift={hard}
        volume={save.volume}
        shake={save.shake}
        qa={qa}
        onShard={(id) => {
          if (save.shards.includes(id)) return;
          persist({ ...save, shards: [...save.shards, id] });
        }}
        onWin={onWin}
        onExit={() => setScreen("hub")}
      />
    );
  }

  const hero = HEROES[save.hero];
  const skin = activeSkin(save);

  return (
    <div className="relative h-dvh overflow-hidden bg-bg font-sans text-fg">
      <Backdrop theme={screen === "brief" ? (LEVELS[level]?.theme ?? "dawn") : save.hero === "kai" ? "fair" : "dawn"} />
      <div className="relative z-10 h-full overflow-y-auto">
        {screen === "title" ? <Title onPlay={() => setScreen("heroes")} /> : null}
        {screen === "heroes" ? <Heroes onPick={chooseHero} onBack={() => setScreen("title")} /> : null}
        {screen === "story" ? (
          <Story
            onDone={() => {
              persist({ ...save, introSeen: true });
              setScreen("hub");
            }}
          />
        ) : null}
        {screen === "hub" ? (
          <Hub
            save={save}
            hard={hard}
            wipe={wipe}
            onHard={setHard}
            onWipe={() => {
              if (!wipe) {
                setWipe(true);
                return;
              }
              persist(defaultSave());
              setWipe(false);
              setHard(false);
              setScreen("title");
            }}
            onPlay={openLevel}
            onWardrobe={() => setScreen("wardrobe")}
            onHelp={() => setScreen("help")}
            onHero={() => setScreen("heroes")}
            onVolume={(volume) => persist({ ...save, volume })}
            onShake={() => persist({ ...save, shake: !save.shake })}
          />
        ) : null}
        {screen === "wardrobe" ? (
          <Wardrobe
            save={save}
            onPick={(id) => {
              const picked = skinById(id);
              if (!picked.unlocked(save)) return;
              persist(picked.hero === "kira" ? { ...save, skinKira: id, hero: "kira" } : { ...save, skinKai: id, hero: "kai" });
            }}
            onBack={() => setScreen("hub")}
          />
        ) : null}
        {screen === "help" ? <Help onBack={() => setScreen("hub")} hero={hero.name} /> : null}
        {screen === "brief" && LEVELS[level] ? (
          <Brief
            index={level}
            hero={hero.name}
            skin={skin.name}
            hard={hard}
            onStart={() => setScreen("play")}
            onBack={() => setScreen("hub")}
          />
        ) : null}
        {screen === "result" && result ? (
          <ResultCard
            result={result}
            level={level}
            cleared={save.cleared}
            onHub={() => setScreen("hub")}
            onNext={() => {
              const next = Math.min(LEVELS.length - 1, level + 1);
              setLevel(next);
              setScreen("brief");
            }}
            onReplay={() => setScreen("play")}
          />
        ) : null}
      </div>
    </div>
  );
}

function Backdrop({ theme }: { theme: ThemeId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let raf = 0;
    let dead = false;
    const loop = (t: number) => {
      if (dead) return;
      const parent = canvas.parentElement;
      const ctx = canvas.getContext("2d");
      if (parent && ctx) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = parent.clientWidth;
        const h = parent.clientHeight;
        const pw = Math.max(1, Math.floor(w * dpr));
        const ph = Math.max(1, Math.floor(h * dpr));
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw;
          canvas.height = ph;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        paintBackdrop(ctx, w, h, theme, t / 1000);
      }
      raf = requestAnimationFrame(loop);
      return;
    };
    raf = requestAnimationFrame(loop);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [theme]);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" aria-hidden />;
}

function Portrait({ hero, skinId }: { hero: HeroId; skinId: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let raf = 0;
    let dead = false;
    const loop = (t: number) => {
      if (dead) return;
      const ctx = canvas.getContext("2d");
      if (ctx) paintPortrait(ctx, canvas.width, canvas.height, hero, skinById(skinId), t / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
    };
  }, [hero, skinId]);
  return <canvas ref={ref} width={480} height={640} className="h-full w-full" aria-hidden />;
}

function Title({ onPlay }: { onPlay: () => void }) {
  return (
    <div className="flex h-full flex-col justify-between p-6 md:p-12">
      <p className="text-sm tracking-widest text-muted">ACTION · PARKOUR · SIX QUARTIERS</p>
      <div className="max-w-xl">
        <h1 className="font-display text-6xl font-extrabold leading-none md:text-8xl">
          <span className="text-sakura">DUAL</span>
          <br />
          <span className="text-amber">RIFT</span>
        </h1>
        <p className="mt-4 max-w-md text-lg text-fg">
          La ville a deux visages. Kira coupe le vent. Kaï le frappe. Toi, tu traverses jusqu'au cœur.
        </p>
        <button type="button" className={`${primary} mt-6`} onClick={onPlay}>
          <Play className="h-4 w-4" aria-hidden />
          Jouer
        </button>
      </div>
      <p className="text-sm text-muted">Anime pour Kira · Cartoon pour Kaï · Skins, rangs, mode Rift</p>
    </div>
  );
}

function Heroes({ onPick, onBack }: { onPick: (hero: HeroId) => void; onBack: () => void }) {
  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-6 p-6 md:p-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Choisis un style</p>
          <h2 className="font-display text-4xl font-bold">Deux héros, la même ville</h2>
        </div>
        <button type="button" className={ghost} onClick={onBack}>
          Retour
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <HeroCard hero="kira" onPick={onPick} />
        <HeroCard hero="kai" onPick={onPick} />
      </div>
    </div>
  );
}

function HeroCard({ hero, onPick }: { hero: HeroId; onPick: (hero: HeroId) => void }) {
  const data = HEROES[hero];
  const skin = hero === "kira" ? "kira-sakura" : "kai-mangue";
  const accent = hero === "kira" ? "border-sakura" : "border-amber";
  return (
    <button
      type="button"
      onClick={() => onPick(hero)}
      className={`flex min-h-44 flex-col overflow-hidden rounded-lg border-2 bg-surface text-left ${accent} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal md:flex-row`}
    >
      <div className="h-56 w-full md:h-auto md:w-48">
        <Portrait hero={hero} skinId={skin} />
      </div>
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className={`text-sm font-semibold ${hero === "kira" ? "text-sakura" : "text-amber"}`}>{data.style}</p>
          <h3 className="font-display text-3xl font-bold">{data.name}</h3>
          <p className="mt-2 text-sm text-muted">{data.line}</p>
        </div>
        <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal">
          Entrer <ChevronRight className="h-4 w-4" aria-hidden />
        </span>
      </div>
    </button>
  );
}

function Story({ onDone }: { onDone: () => void }) {
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center gap-6 p-6">
      <p className="text-sm tracking-widest text-sakura">AVANT LA VILLE</p>
      <div className="flex flex-col gap-4">
        {STORY.map((line) => (
          <p key={line} className="text-lg">
            {line}
          </p>
        ))}
      </div>
      <button type="button" className={primary} onClick={onDone}>
        Voir les quartiers
      </button>
    </div>
  );
}

function Hub(props: {
  save: Save;
  hard: boolean;
  wipe: boolean;
  onHard: (v: boolean) => void;
  onWipe: () => void;
  onPlay: (i: number) => void;
  onWardrobe: () => void;
  onHelp: () => void;
  onHero: () => void;
  onVolume: (v: number) => void;
  onShake: () => void;
}) {
  const skin = activeSkin(props.save);
  const hero = HEROES[props.save.hero];
  return (
    <div className="mx-auto grid min-h-full max-w-6xl gap-6 p-4 md:grid-cols-[280px_1fr] md:p-8">
      <aside className="flex flex-col gap-4 rounded-lg border border-line bg-surface/90 p-4">
        <div className="h-72 overflow-hidden rounded-lg">
          <Portrait hero={props.save.hero} skinId={skin.id} />
        </div>
        <div>
          <p className={props.save.hero === "kira" ? "text-sm text-sakura" : "text-sm text-amber"}>{hero.style}</p>
          <h2 className="font-display text-3xl font-bold">{hero.name}</h2>
          <p className="text-sm text-muted">{skin.name}</p>
        </div>
        <p className="text-sm text-amber">{props.save.shards.length} éclats</p>
        <div className="flex flex-col gap-2">
          <button type="button" className={ghost} onClick={props.onHero}>
            Changer de héros
          </button>
          <button type="button" className={ghost} onClick={props.onWardrobe}>
            <Shirt className="h-4 w-4" aria-hidden /> Vestiaire
          </button>
          <button type="button" className={ghost} onClick={props.onHelp}>
            Comment jouer
          </button>
        </div>
        <label className="flex items-center justify-between gap-3 text-sm">
          Volume
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={props.save.volume}
            aria-label="Volume"
            onChange={(e) => props.onVolume(Number(e.target.value))}
          />
        </label>
        <button type="button" className={ghost} onClick={props.onShake}>
          Secousse {props.save.shake ? "oui" : "non"}
        </button>
        {props.save.rift ? (
          <button type="button" className={props.hard ? primary : ghost} onClick={() => props.onHard(!props.hard)}>
            Mode Rift {props.hard ? "armé" : "calme"}
          </button>
        ) : null}
        <button type="button" className="min-h-11 text-left text-sm text-muted" onClick={props.onWipe}>
          <RotateCcw className="mr-1 inline h-4 w-4" aria-hidden />
          {props.wipe ? "Confirmer l'effacement" : "Effacer la progression"}
        </button>
      </aside>
      <section className="flex flex-col gap-3">
        <div>
          <p className="text-sm text-muted">Campagne</p>
          <h2 className="font-display text-4xl font-bold">Quartiers</h2>
        </div>
        {LEVELS.map((lv, i) => {
          const locked = i > 0 && !props.save.cleared[i - 1];
          const rank = props.save.ranks[lv.id];
          return (
            <button
              key={lv.id}
              type="button"
              disabled={locked}
              onClick={() => props.onPlay(i)}
              className="flex min-h-16 items-center justify-between gap-3 rounded-lg border border-line bg-surface/90 px-4 py-3 text-left disabled:opacity-45"
            >
              <span>
                <span className="block text-xs text-muted">{lv.kicker}</span>
                <span className="font-display text-xl font-bold">{lv.name}</span>
              </span>
              <span className="flex items-center gap-2 text-sm">
                {props.save.cleared[i] ? <span className="text-teal">clair</span> : null}
                {rank ? <span className="font-display text-lg text-amber">{rank}</span> : null}
                {locked ? <Lock className="h-4 w-4" aria-hidden /> : <ChevronRight className="h-4 w-4" aria-hidden />}
              </span>
            </button>
          );
        })}
      </section>
    </div>
  );
}

function Wardrobe({ save, onPick, onBack }: { save: Save; onPick: (id: string) => void; onBack: () => void }) {
  const skin = activeSkin(save);
  return (
    <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-4 p-4 md:p-8">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-4xl font-bold">Vestiaire</h2>
        <button type="button" className={ghost} onClick={onBack}>
          Retour
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-[240px_1fr]">
        <div className="h-80 overflow-hidden rounded-lg border border-line">
          <Portrait hero={save.hero} skinId={skin.id} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {skinsFor("kira").concat(skinsFor("kai")).map((s) => {
            const open = s.unlocked(save);
            const on = (s.hero === "kira" ? save.skinKira : save.skinKai) === s.id && save.hero === s.hero;
            return (
              <button
                key={s.id}
                type="button"
                disabled={!open}
                onClick={() => onPick(s.id)}
                className={`rounded-lg border px-3 py-3 text-left ${on ? "border-teal bg-surface" : "border-line bg-surface/80"} disabled:opacity-50`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{s.name}</span>
                  {!open ? <Lock className="h-4 w-4" aria-hidden /> : null}
                </span>
                <span className={`block text-xs ${s.hero === "kira" ? "text-sakura" : "text-amber"}`}>
                  {s.hero === "kira" ? "Kira" : "Kaï"}
                </span>
                <span className="mt-1 block text-sm text-muted">{open ? s.blurb : s.need}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Help({ onBack, hero }: { onBack: () => void; hero: string }) {
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col gap-4 p-6">
      <h2 className="font-display text-4xl font-bold">Comment jouer</h2>
      <ul className="flex flex-col gap-3 text-sm leading-relaxed">
        <li>
          <kbd>A</kbd> <kbd>Q</kbd> <kbd>←</kbd> gauche · <kbd>D</kbd> <kbd>→</kbd> droite. AZERTY : ZQSD marche aussi.
        </li>
        <li>
          <kbd>Espace</kbd> ou <kbd>Z</kbd> saut. Maintiens pour aller plus haut. Resaute en l'air.
        </li>
        <li>Contre un mur, saute pour un wall-jump. <kbd>Shift</kbd> dash, bref et invincible.</li>
        <li>
          <kbd>J</kbd> enchaîne trois coups. Le troisième pousse. <kbd>Bas</kbd> + saut traverse les plateformes fines.
        </li>
        <li>Les ressorts lancent. Les pics et le vide renvoient au dernier drapeau.</li>
        <li>Trois éclats par quartier. Rang S : aucun mort, les trois éclats, un passage propre.</li>
        <li>
          {hero} est sélectionné. Kira est plus vive, Kaï frappe plus lourd. Les cartes sont les mêmes.
        </li>
      </ul>
      <button type="button" className={primary} onClick={onBack}>
        Compris
      </button>
    </div>
  );
}

function Brief({
  index,
  hero,
  skin,
  hard,
  onStart,
  onBack,
}: {
  index: number;
  hero: string;
  skin: string;
  hard: boolean;
  onStart: () => void;
  onBack: () => void;
}) {
  const lv = LEVELS[index]!;
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center gap-4 p-6">
      <p className="text-sm text-muted">{lv.kicker}</p>
      <h2 className="font-display text-5xl font-bold">{lv.name}</h2>
      <p className="text-lg">{lv.brief}</p>
      <p className="text-sm text-muted">
        {hero} · {skin}
        {hard ? " · Mode Rift" : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} onClick={onStart}>
          <Play className="h-4 w-4" aria-hidden /> Lancer
        </button>
        <button type="button" className={ghost} onClick={onBack}>
          Retour
        </button>
      </div>
    </div>
  );
}

function ResultCard({
  result,
  level,
  cleared,
  onHub,
  onNext,
  onReplay,
}: {
  result: Result;
  level: number;
  cleared: boolean[];
  onHub: () => void;
  onNext: () => void;
  onReplay: () => void;
}) {
  const lv = LEVELS[level];
  const more = level < LEVELS.length - 1 && cleared[level];
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center gap-4 p-6">
      <p className="text-sm text-muted">{lv?.name}</p>
      <h2 className="font-display text-6xl font-extrabold text-amber">{result.rank}</h2>
      <p className="text-lg">{result.score} points de style</p>
      <ul className="grid grid-cols-2 gap-2 text-sm">
        <li className="rounded-lg border border-line bg-surface px-3 py-2">Temps {formatTime(result.time)}</li>
        <li className="rounded-lg border border-line bg-surface px-3 py-2">
          Éclats {result.shards}/3
        </li>
        <li className="rounded-lg border border-line bg-surface px-3 py-2">Morts {result.deaths}</li>
        <li className="rounded-lg border border-line bg-surface px-3 py-2">Combo {result.maxCombo}</li>
      </ul>
      {result.fresh.length > 0 ? (
        <p className="flex items-center gap-2 text-sakura">
          <Sparkles className="h-4 w-4" aria-hidden /> Nouveau : {result.fresh.join(", ")}
        </p>
      ) : null}
      {result.firstFinale ? (
        <div className="flex flex-col gap-2 text-sm">
          {OUTRO.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {more ? (
          <button type="button" className={primary} onClick={onNext}>
            Quartier suivant
          </button>
        ) : null}
        <button type="button" className={ghost} onClick={onReplay}>
          Rejouer
        </button>
        <button type="button" className={ghost} onClick={onHub}>
          Quartiers
        </button>
      </div>
    </div>
  );
}
