/* Shared types of the rules. Ids are Italian on purpose: they are saved inside shared shields and name the asset files. */
export type Side = 'A' | 'B';
export type Tincture = 'oro' | 'argento' | 'rosso' | 'azzurro' | 'nero' | 'verde';
export type FormId = 'semplice' | 'bipartito' | 'quadripartito';
export type Role = 'terra' | 'volo' | 'tiro' | 'torre';
export type BeastId =
  | 'leone'
  | 'cinghiale'
  | 'cavallo'
  | 'gigante'
  | 'aquila'
  | 'grifone'
  | 'angelo'
  | 'viverna'
  | 'arciere'
  | 'centauro'
  | 'fuciliere';
export type CreatureId = BeastId | 'torre';
export type ChiefId =
  | 'spada'
  | 'aquila'
  | 'croce'
  | 'cannone'
  | 'api'
  | 'corona'
  | 'arco'
  | 'leone'
  | 'cinghiale'
  | 'gigante'
  | 'lupo'
  | 'viverna'
  | 'giglio';

/** Offset coordinates (odd-r) as a pair and as an object. */
export type Pair = [q: number, r: number];
export interface Hex {
  q: number;
  r: number;
}
export interface Cube {
  x: number;
  y: number;
  z: number;
}
export interface Point {
  x: number;
  y: number;
}
export interface Step extends Hex {
  /** Steps walked to get here. */
  d: number;
}

export interface CreatureSpec {
  name: string;
  ruolo: Role;
  cuori: number;
  danno: number;
  vel: number;
  abil: string;
  /** Damage of a shooter against an adjacent enemy. */
  vicino?: number;
  range?: number;
  /** Hexes the target is pushed by; with `rincorsa` only after two steps. */
  spinge?: number;
  rincorsa?: boolean;
  /** Extra damage after two steps. */
  assalto?: number;
  /** Cannot be moved by anyone. */
  fermo?: boolean;
  terremoto?: number;
  fly?: boolean;
  /** Steps always left to run away after hitting. */
  fugge?: number;
  distrae?: boolean;
  /** Damage multiplier against towers. */
  torri?: number;
  cura?: number;
  pietrifica?: boolean;
  ricarica?: boolean;
  /** The Italian name is feminine. */
  fem?: boolean;
}

export interface ChiefSpec {
  text: string;
  lama?: number;
  passi?: number;
  passiLento?: number;
  cura?: number;
  scoppio?: number;
  ogni?: number;
  recluta?: number;
  rinforzo?: number;
  mira?: number;
  impeto?: number;
  zanne?: number;
  sfondamento?: number;
  preda?: number;
  scaglie?: number;
  mana?: number;
}

export interface TinctureEffect {
  lama?: number;
  danno?: number;
  salute?: number;
  vel?: number;
}

export type SpellKind = 'zona' | 'amico' | 'nemico' | 'linea';
/** Every list has three values, for strength 1, 2 and 3. */
export interface SpellSpec {
  name: string;
  kind: SpellKind;
  fx: FxKind;
  /** Defensive spell. */
  dif?: boolean;
  text(strength: number): string;
  /** Hexes around the target, damage, healing... each spell uses its own. */
  raggio?: number[];
  dura?: number[];
  cura?: number[];
  vicini?: number[];
  danno?: number[];
  brucia?: number[];
  lung?: number[];
  spinta?: number[];
  voragine?: number[];
  alberi?: number[];
  morso?: number[];
}
export interface KnownSpell {
  bg: Tincture;
  forza: number;
  costo: number;
}
export interface SpellTarget extends Hex {
  /** Direction of a line spell, 0 to 5. */
  dir?: number;
}

/** One field of a shield: background, figure colour (`null` when natural) and creature. */
export interface Field {
  bg: Tincture;
  animal: Tincture | null;
  cre: BeastId;
  nat?: boolean;
  /** Giantess: only the drawing changes. */
  donna?: boolean;
}
export interface Company {
  name: string;
  forma: FormId;
  fields: Field[];
  capo: ChiefId | null;
}

export type Terrain = 'verde' | 'terra' | 'rosso' | 'pietra' | 'nero' | 'bianco' | 'acqua';
export type Wall = 'roccia' | 'acqua' | 'voragine';
export type SiteId = 'tempio' | 'vedetta';
export type Edge = 'vuoto' | 'muro';
export interface MapCell extends Hex {
  tile: Terrain;
  wall?: Wall | null;
  road: boolean;
  span: 'ponte' | 'guado' | null;
  site?: SiteId;
  /** Grown by Living Wood: fire and earthquakes fell it. */
  tree?: boolean;
  /** Last round of a chasm. */
  until?: number;
  /* Decoration only */
  shade?: string;
  x?: number;
  y?: number;
  petal?: string;
  rock?: number;
  prop?: string;
  decor?: string;
}
export interface GameMap {
  type: string;
  name: string;
  edge: Edge;
  cells: Map<string, MapCell>;
}

export interface Unit extends Hex {
  id: number;
  side: Side;
  cre: CreatureId;
  donna?: boolean;
  tower: boolean;
  /** Tincture of the figure, `null` when natural. */
  tid: Tincture | null;
  recruit: boolean;
  hp: number;
  maxHp: number;
  vel: number;
  danno: number;
  vicino: number;
  lama: number;
  moved: number;
  attacked: boolean;
  done: boolean;
  answered: boolean;
  stunned: boolean;
  reload: boolean;
  awake: boolean;
  idle: '' | 'pietra' | 'ricarica';
  from: Hex | null;
  stomped: boolean;
  /** A recruit cannot be hit until the next round. */
  novice?: boolean;
  rooted?: boolean;
  rootedRound?: number;
  /** Just pushed: the page makes it slide instead of hop. */
  slid?: boolean;
}

export interface Zone {
  kind: 'cupola' | 'rogo';
  side: Side;
  cells: Pair[];
  until: number;
}

export type Result = 'win' | 'lose' | 'draw';
export interface GameState {
  seed: string;
  map: GameMap;
  first: Side;
  round: number;
  turn: Side;
  active: number | null;
  units: Unit[];
  over: Result | null;
  why: string;
  late: boolean;
  mana: Record<Side, number>;
  zones: Zone[];
}

/** Where a pushed unit ends up. */
export interface Shove {
  land: Hex | null;
  rock: boolean;
  edge: boolean;
  fall: boolean;
  drown: boolean;
  pit: boolean;
  crash: Unit | null;
}
/** Everything an attack does, worked out without doing it. */
export interface Outcome extends Shove {
  dmg: number;
  far: boolean;
  kill: boolean;
  ret: number;
  stun: boolean;
  mute: boolean;
  ward: boolean;
  lost: number;
  near: Unit[];
  blast: number;
}

export interface Plan {
  u: Unit;
  dest: Step;
  target: Unit | null;
  spell?: { bg: Tincture; tgt: SpellTarget } | null;
  score: number;
}

export type FxKind = Exclude<Tincture, 'oro' | 'argento'> | 'cura' | 'scudo' | 'ko' | 'colpo';
export type FloatKind = 'heal' | 'dmg' | 'ward';
/** What the page plugs into the rules: log, sounds and animations. */
export interface Hooks {
  log(side: Side | 'sys', html: string, cls?: string): void;
  float(u: Unit, text: string, kind: FloatKind): void;
  fx(at: Hex, kind: FxKind, wait?: number, quiet?: boolean): void;
  clash(att: Unit, def: Unit, far: boolean): void;
  step(u: Unit): void;
  banner(text: string, bg: Tincture): void;
}
