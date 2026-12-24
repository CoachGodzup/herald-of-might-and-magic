/* Maps: every seed draws half a board, the other half is the same turned by 180°. */
import { COLS, ROWS, hexDist, inBoard, key, neighbors } from './hex.ts';
import { hashSeed, mulberry32 } from './random.ts';
import type { Edge, GameMap, MapCell, Pair, SiteId, Terrain, Wall } from './types.ts';

/* ---------- Mappe ----------
   Ogni seed ha la sua mappa. Si disegna metà plancia e l'altra metà è la stessa girata di 180°, così nessuno è avvantaggiato.
   Ordine: fiume, sentiero tra le torri, laghi, zone di terreno con le rocce, dettagli. Il sentiero resta sempre libero.
   Rocce e acqua fermano chi cammina e nessuno ci si ferma sopra; chi vola le scavalca. Le rocce fermano anche i tiri, l'acqua no.
   Il tipo di terreno è solo estetico. */
interface MapSpec {
  name: string;
  base: Terrain;
  zone: Terrain | null;
  rocks: Pair;
  edge: Edge;
  lake?: Pair;
  river?: boolean;
}
export const TERRAIN: Record<Terrain, string> = {
  verde: '#6F9E5E',
  terra: '#B5986A',
  rosso: '#B0524A',
  pietra: '#7D8084',
  nero: '#34333B',
  bianco: '#DDE3E8',
  acqua: '#5B8FB5'
};
const MAPS: Record<string, MapSpec> = {
  rocche: { name: 'Passo delle Rocche', base: 'verde', zone: null, rocks: [4, 6], edge: 'vuoto' },
  cava: { name: 'Cava di Pietra', base: 'verde', zone: 'pietra', rocks: [4, 6], edge: 'muro' },
  lande: { name: 'Lande Rosse', base: 'rosso', zone: 'pietra', rocks: [4, 6], edge: 'muro' },
  laghi: { name: 'Laghi Gemelli', base: 'verde', zone: null, rocks: [3, 4], lake: [4, 6], edge: 'vuoto' },
  fiume: { name: 'Guado del Fiume', base: 'verde', zone: null, rocks: [2, 3], river: true, edge: 'vuoto' },
  ossidiana: { name: "Gola d'Ossidiana", base: 'nero', zone: 'pietra', rocks: [4, 6], edge: 'muro' },
  neve: { name: 'Piana di Neve', base: 'bianco', zone: null, rocks: [3, 4], edge: 'vuoto' }
};
const twin = (q: number, r: number): Pair => [COLS - 1 - (r & 1) - q, ROWS - 1 - r];
/* Bonus delle caselle (SITE) e dove stanno nella mappa 'classico' */
export const SITE: Record<SiteId, { name: string; text: string; cura?: number; mira?: number }> = {
  tempio: { name: 'Tempio', cura: 2, text: 'chi ci sta a inizio round recupera 2 di salute' },
  vedetta: { name: 'Torre di guardia', mira: 1, text: 'chi tira da qui fa +1 danno' }
};
const SITES: [SiteId, number, number][] = [
  ['tempio', 4, 2],
  ['vedetta', 6, 2]
];
const CLASSIC = [
  [2, 3],
  [5, 3],
  [3, 1],
  [5, 1]
]; // seed 'classico': sempre le stesse otto rocce
export const wallAt = (map: GameMap, q: number, r: number): Wall | null => map.cells.get(key(q, r))?.wall ?? null;
export function makeMap(seed: string): GameMap {
  const rnd = mulberry32(hashSeed('mappa:' + seed)),
    int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1)),
    of = <T>(a: T[]): T => a[int(0, a.length - 1)];
  const type = seed === 'classico' ? 'rocche' : of(Object.keys(MAPS)),
    M = MAPS[type],
    [cq, cr] = [4, 4];
  const open = (q: number, r: number) => inBoard(q, r) && q >= 2 && twin(q, r)[0] >= 2; // fuori dagli schieramenti
  for (let attempt = 0; ; attempt++) {
    const cells = new Map<string, MapCell>(),
      at = (q: number, r: number) => cells.get(key(q, r))!;
    for (let r = 0; r < ROWS; r++)
      for (let q = 0; q < COLS; q++)
        if (inBoard(q, r)) cells.set(key(q, r), { q, r, tile: M.base, wall: null, road: false, span: null });
    const put = (q: number, r: number, p: Partial<MapCell>) => {
      Object.assign(at(q, r), p);
      Object.assign(at(...twin(q, r)), p);
    };
    const near = (q: number, r: number) => neighbors(q, r).filter(([a, b]) => inBoard(a, b));

    if (M.river) {
      // scende dal bordo al centro; un guado per metà, e il ponte dove passa il sentiero
      let q = cq;
      const ford = int(1, 2);
      put(cq, cr, { tile: 'acqua', span: 'ponte' });
      for (let r = cr - 1; r >= 0; r--) {
        const up = near(q, r + 1).filter(([a, b]) => b === r && a >= 3 && a <= 5 - (r & 1));
        q = of(up)[0];
        put(q, r, r === ford ? { tile: 'acqua', span: 'guado' } : { tile: 'acqua', wall: 'acqua' });
      }
    }

    const cost = new Map<string, number>(),
      from = new Map<string, string>(),
      todo = new Set([...cells.keys()]); // sentiero: il percorso meno faticoso dalla torre al centro
    const toll = new Map([...cells.keys()].map(k => [k, 1 + rnd() * 5]));
    cost.set(key(0, 4), 0);
    while (todo.size) {
      const k = [...todo].reduce((a, b) => ((cost.get(b) ?? Infinity) < (cost.get(a) ?? Infinity) ? b : a));
      todo.delete(k);
      if (!cost.has(k)) break;
      const c = cells.get(k)!;
      for (const [a, b] of near(c.q, c.r)) {
        const t = at(a, b),
          kk = key(a, b),
          d = cost.get(k)! + toll.get(kk)!;
        if (t.tile === 'acqua' && !(a === cq && b === cr)) continue;
        if (d < (cost.get(kk) ?? Infinity)) {
          cost.set(kk, d);
          from.set(kk, k);
        }
      }
    }
    for (let k: string | undefined = key(cq, cr); k; k = from.get(k)) {
      const c = cells.get(k)!;
      put(c.q, c.r, c.span ? { road: true } : { road: true, tile: 'terra' });
    }

    const clear = (c: MapCell) => open(c.q, c.r) && !c.road && !c.wall && !c.span;
    const grow = (start: MapCell, size: number, ok: (c: MapCell) => boolean) => {
      // macchia di esagoni vicini
      const blob = [start];
      while (blob.length < size) {
        const edge = blob
          .flatMap(c => near(c.q, c.r).map(([a, b]) => at(a, b)))
          .filter(c => !blob.includes(c) && ok(c));
        if (!edge.length) break;
        blob.push(of(edge));
      }
      return blob;
    };
    const half = [...cells.values()].filter(c => c.r < cr && clear(c));
    if (M.lake)
      grow(of(half.filter(c => c.r > 0)), int(...M.lake), c => c.r < cr && clear(c)).forEach(c =>
        put(c.q, c.r, { tile: 'acqua', wall: 'acqua' })
      );
    let spots = half.filter(clear);
    const { zone: soil } = M;
    if (soil) {
      const zone = grow(of(spots), int(5, 7), c => !c.road && c.r <= cr && c.q > 0);
      zone.forEach(c => put(c.q, c.r, { tile: soil }));
      spots = zone.filter(clear);
    }
    const want = int(...M.rocks);
    if (seed === 'classico')
      CLASSIC.forEach(([q, r]) => {
        if (clear(at(q, r))) put(q, r, { wall: 'roccia' });
      });
    else
      for (let i = 0; i < want && spots.length; i++) {
        const c = of(spots);
        put(c.q, c.r, { wall: 'roccia' });
        spots = spots.filter(o => o !== c && !o.wall && hexDist(o.q, o.r, c.q, c.r) > 1); // rocce staccate tra loro: ci si passa in mezzo
      }

    /* Caselle con un bonus, percorribili: il tempio risana, la torre di guardia dà +1 danno a chi tira da lì. Sempre in coppia, una per metà */
    if (seed === 'classico') SITES.forEach(([k, q, r]) => put(q, r, { site: k }));
    else
      for (const k of Object.keys(SITE) as SiteId[]) {
        const free = [...cells.values()].filter(c => c.r < cr && clear(c) && !c.site);
        if (free.length) {
          const c = of(free);
          put(c.q, c.r, { site: k });
        }
      }

    /* Buona se ci sono tutte le rocce e ogni esagono libero si raggiunge a piedi dalla torre */
    const free = [...cells.values()].filter(c => !c.wall),
      seen = new Set([key(0, 4)]),
      queue: Pair[] = [[0, 4]];
    while (queue.length)
      for (const [a, b] of near(...queue.pop()!))
        if (!at(a, b).wall && !seen.has(key(a, b))) {
          seen.add(key(a, b));
          queue.push([a, b]);
        }
    const rocks = [...cells.values()].filter(c => c.wall === 'roccia').length;
    if ((seen.size !== free.length || rocks < 2 * (seed === 'classico' ? 4 : M.rocks[0])) && attempt < 200) continue;

    const [pa, pb, pc] = [rnd() * 6, rnd() * 6, rnd() * 6];
    for (const c of cells.values()) {
      // dettagli: diversi nelle due metà, non contano per le regole
      const { q, r } = c,
        tone = Math.sin(q * 0.9 + pa) + Math.sin(r * 1.1 + pb) + Math.sin((q + r) * 0.7 + pc),
        pick = rnd();
      const shore = near(q, r).some(([a, b]) => at(a, b).tile === 'acqua');
      c.shade =
        c.road || c.tile === 'acqua'
          ? ''
          : tone > 0.8
            ? 'rgba(255,240,170,.14)'
            : tone < -0.8
              ? 'rgba(20,40,50,.16)'
              : '';
      c.x = (rnd() - 0.5) * 46;
      c.y = (rnd() - 0.5) * 26;
      c.petal = of(['#fff3d6', '#f0c94a', '#d9604c']);
      c.rock = int(1, 4);
      c.prop =
        c.wall !== 'roccia'
          ? ''
          : of(
              c.tile === 'pietra'
                ? ['rock', 'cristallo', 'rock']
                : M.base === 'rosso'
                  ? ['cactus', 'rock', 'cactus']
                  : M.base === 'nero'
                    ? ['rock', 'cristallo', 'rock']
                    : M.base === 'bianco'
                      ? ['cristallo', 'rock', 'cristallo']
                      : ['rock', 'pino', 'cipresso', 'pino', 'rock']
            );
      c.decor =
        c.wall === 'roccia' || c.span
          ? ''
          : c.tile === 'acqua'
            ? pick < 0.3
              ? 'ninfee'
              : 'onde'
            : c.tile === 'terra' || c.tile === 'pietra'
              ? pick < 0.3
                ? 'sassi'
                : ''
              : c.tile === 'rosso'
                ? pick < 0.25
                  ? 'sterpi'
                  : pick < 0.4
                    ? 'sassi'
                    : ''
                : c.tile === 'nero'
                  ? pick < 0.2
                    ? 'sassi'
                    : ''
                  : c.tile === 'bianco'
                    ? pick < 0.16
                      ? 'sassi'
                      : ''
                    : shore && pick < 0.5
                      ? 'canne'
                      : pick < 0.34
                        ? 'ciuffo'
                        : pick < 0.46
                          ? 'fiori'
                          : pick < 0.5
                            ? 'sassi'
                            : '';
    }
    return { type, name: M.name, edge: M.edge, cells };
  }
}
