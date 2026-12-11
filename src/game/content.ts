import type { Save } from "./save";
import type { HeroId } from "./types";

export type Extra =
  | "none"
  | "moon"
  | "crown"
  | "ribbon"
  | "star"
  | "wave"
  | "belt"
  | "goggles";

export type Skin = {
  id: string;
  hero: HeroId;
  name: string;
  blurb: string;
  need: string;
  jacket: string;
  jacketDark: string;
  cloth: string;
  clothDark: string;
  accent: string;
  hair: string;
  hairHi: string;
  shoe: string;
  skin: string;
  skinShade: string;
  extra: Extra;
  unlocked: (save: Save) => boolean;
};

const shards = (n: number) => (s: Save) => s.shards.length >= n;
const cleared = (i: number) => (s: Save) => Boolean(s.cleared[i]);

export const SKINS: Skin[] = [
  {
    id: "kira-sakura",
    hero: "kira",
    name: "Sakura",
    blurb: "Blouson rose, jupe claire. Le style de départ, celui des toits.",
    need: "Déjà à toi",
    jacket: "#ff4d8d",
    jacketDark: "#c2185b",
    cloth: "#f7f1e8",
    clothDark: "#e4d8c8",
    accent: "#ffd0e2",
    hair: "#1a1422",
    hairHi: "#ff4d8d",
    shoe: "#1a1422",
    skin: "#f3c7b0",
    skinShade: "#e0a88e",
    extra: "none",
    unlocked: () => true,
  },
  {
    id: "kira-lune",
    hero: "kira",
    name: "Lune",
    blurb: "Argent froid, écharpe pâle, une épingle de lune dans la mèche.",
    need: "3 éclats",
    jacket: "#e7eef8",
    jacketDark: "#b7c5d6",
    cloth: "#d5e2f2",
    clothDark: "#b9cbe0",
    accent: "#9fd8ff",
    hair: "#241c33",
    hairHi: "#d5e7ff",
    shoe: "#2a3142",
    skin: "#f3c7b0",
    skinShade: "#e0a88e",
    extra: "moon",
    unlocked: shards(3),
  },
  {
    id: "kira-nuit",
    hero: "kira",
    name: "Nuit violette",
    blurb: "Manteau sombre, liseré sakura. Pour les ruelles après minuit.",
    need: "Finir le Pont Néon",
    jacket: "#3c2a55",
    jacketDark: "#241833",
    cloth: "#221c2c",
    clothDark: "#141018",
    accent: "#ff4d8d",
    hair: "#120e18",
    hairHi: "#c9a6ff",
    shoe: "#120e18",
    skin: "#f3c7b0",
    skinShade: "#e0a88e",
    extra: "goggles",
    unlocked: cleared(2),
  },
  {
    id: "kira-imperatrice",
    hero: "kira",
    name: "Impératrice",
    blurb: "Rouge profond, or discret, une couronne minuscule.",
    need: "Finir le Temple",
    jacket: "#9d1c3d",
    jacketDark: "#5c1024",
    cloth: "#1a1422",
    clothDark: "#100c14",
    accent: "#ffb020",
    hair: "#1a1422",
    hairHi: "#ffb020",
    shoe: "#1a1422",
    skin: "#f3c7b0",
    skinShade: "#e0a88e",
    extra: "crown",
    unlocked: cleared(4),
  },
  {
    id: "kira-aurore",
    hero: "kira",
    name: "Aurore",
    blurb: "Teal et rubans. Le style de celles qui ont tout ramassé.",
    need: "18 éclats",
    jacket: "#2ec4b6",
    jacketDark: "#128a80",
    cloth: "#f7f1e8",
    clothDark: "#e4d8c8",
    accent: "#ff4d8d",
    hair: "#1a1422",
    hairHi: "#2ec4b6",
    shoe: "#143f3c",
    skin: "#f3c7b0",
    skinShade: "#e0a88e",
    extra: "ribbon",
    unlocked: shards(18),
  },
  {
    id: "kai-mangue",
    hero: "kai",
    name: "Mangue",
    blurb: "Sweat ambre, jean bleu, lacets orange. Le classique.",
    need: "Déjà à toi",
    jacket: "#ffb020",
    jacketDark: "#d4840c",
    cloth: "#3a6ea5",
    clothDark: "#274e78",
    accent: "#fff6e4",
    hair: "#6b3a22",
    hairHi: "#e0a15a",
    shoe: "#f4efe6",
    skin: "#f0c09a",
    skinShade: "#d9a57d",
    extra: "none",
    unlocked: () => true,
  },
  {
    id: "kai-ocean",
    hero: "kai",
    name: "Océan",
    blurb: "Sweat teal, vague cousue sur la poitrine.",
    need: "3 éclats",
    jacket: "#2ec4b6",
    jacketDark: "#128a80",
    cloth: "#1e3a5f",
    clothDark: "#14283f",
    accent: "#d7fff8",
    hair: "#3a2418",
    hairHi: "#7dcea0",
    shoe: "#f4efe6",
    skin: "#f0c09a",
    skinShade: "#d9a57d",
    extra: "wave",
    unlocked: shards(3),
  },
  {
    id: "kai-bombe",
    hero: "kai",
    name: "Bombe",
    blurb: "Rouge criard, étoile sur le coude. La fête foraine approuve.",
    need: "Finir le Pont Néon",
    jacket: "#e23b4a",
    jacketDark: "#9d1c2c",
    cloth: "#1a1422",
    clothDark: "#100c14",
    accent: "#ffb020",
    hair: "#2a140c",
    hairHi: "#ffb020",
    shoe: "#1a1422",
    skin: "#f0c09a",
    skinShade: "#d9a57d",
    extra: "star",
    unlocked: cleared(2),
  },
  {
    id: "kai-menthe",
    hero: "kai",
    name: "Menthe",
    blurb: "Sweat pâle, pantalon crème. Plus doux, mêmes poings.",
    need: "Finir le Temple",
    jacket: "#8fd9b0",
    jacketDark: "#4ea67c",
    cloth: "#f3efe6",
    clothDark: "#ddd4c4",
    accent: "#2ec4b6",
    hair: "#5c341c",
    hairHi: "#f4efe6",
    shoe: "#2a3142",
    skin: "#f0c09a",
    skinShade: "#d9a57d",
    extra: "none",
    unlocked: cleared(4),
  },
  {
    id: "kai-champion",
    hero: "kai",
    name: "Champion",
    blurb: "Or, ceinture, regard de quelqu'un qui a fini la ville.",
    need: "18 éclats",
    jacket: "#f0c14a",
    jacketDark: "#c48a12",
    cloth: "#f7f1e8",
    clothDark: "#e4d8c8",
    accent: "#1a1422",
    hair: "#4a2a16",
    hairHi: "#ffb020",
    shoe: "#1a1422",
    skin: "#f0c09a",
    skinShade: "#d9a57d",
    extra: "belt",
    unlocked: shards(18),
  },
];

export function skinById(id: string): Skin {
  return SKINS.find((s) => s.id === id) ?? SKINS[0]!;
}

export function skinsFor(hero: HeroId): Skin[] {
  return SKINS.filter((s) => s.hero === hero);
}

export function activeSkin(save: Save): Skin {
  const id = save.hero === "kira" ? save.skinKira : save.skinKai;
  const skin = skinById(id);
  if (skin.hero !== save.hero || !skin.unlocked(save)) {
    return skinsFor(save.hero)[0]!;
  }
  return skin;
}

export type HeroStats = {
  id: HeroId;
  name: string;
  style: string;
  line: string;
  speed: number;
  jump: number;
  djump: number;
  dash: number;
  dmg: [number, number, number];
  knock: [number, number, number];
  atk: [number, number, number];
  squash: number;
};

export const HEROES: Record<HeroId, HeroStats> = {
  kira: {
    id: "kira",
    name: "Kira",
    style: "Anime",
    line: "Coursière des toits. Plus légère, plus vive, enchaînements serrés.",
    speed: 330,
    jump: -700,
    djump: -620,
    dash: 920,
    dmg: [7, 8, 15],
    knock: [150, 180, 280],
    atk: [0.18, 0.18, 0.28],
    squash: 0.7,
  },
  kai: {
    id: "kai",
    name: "Kaï",
    style: "Cartoon",
    line: "Bagarreur de la fête. Plus lourd, coups qui poussent, rebonds francs.",
    speed: 275,
    jump: -640,
    djump: -560,
    dash: 760,
    dmg: [9, 11, 20],
    knock: [230, 280, 440],
    atk: [0.22, 0.22, 0.34],
    squash: 1.45,
  },
};

export const STORY = [
  "La ville de Rift est fendue en deux. D'un côté les néons doux, de l'autre les lampions trop forts.",
  "Au centre, le Cœur Dual avale les deux styles. Kira et Kaï sont les seuls à pouvoir traverser sans se défaire.",
  "Tu n'en joues qu'un. L'autre attend au vestiaire. Les éclats, eux, sont partagés.",
];

export const OUTRO = [
  "Le gardien tombe. Les deux quartiers respirent le même air, une minute.",
  "Ce n'est pas la paix. C'est une porte. Le Mode Rift rouvre tout, plus dur.",
  "Change de peau. Change de héros. La ville aime qu'on revienne.",
];
