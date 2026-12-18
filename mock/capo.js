/* Il capo dello scudo, disegnato: fascia in cima con tre insegne (o una spada sola, distesa), e figure spostate sotto. Condiviso da editor e plancia;
   regole e colori stanno in CAPI, dentro le due pagine. Coordinate dello scudo: 300×360, bordo da x 40 a 260 e da y 22. */
(() => {
  const FONDO = 80, GIU = (344 - FONDO) / 322;           // dove finisce la fascia, e quanto si accorcia il resto
  const y = v => FONDO + (v - 22) * GIU;
  /* croce: icona disegnata; aquila: il token del gioco; le altre vengono da stemmi veri (assets/insegne, vedi CREDITS.md) */
  const insegna = (K, aquila, cx, cy, s) => {
    if (K.img === 'cannone' || K.img === 'corona') s *= 1.2;        // larghe e basse: più grandi, per pesare come le altre
    const box = z => `x="${cx - z / 2}" y="${cy - z / 2}" width="${z}" height="${z}"`;
    if (K.rigenera) return `<svg ${box(s)} viewBox="-32 -32 64 64" fill="#fff">${window.ICONE['croce']}</svg>`;
    const spada = K.img === 'spada';                       // inclinata nell'originale: qui è orizzontale
    return `<image href="${K.img ? `../assets/insegne/${K.img}.png` : aquila}" ${box(s)}${spada ? ` transform="rotate(19 ${cx} ${cy})"` : ''}/>`;
  };
  window.Capo = {
    insegna,
    fascia: (K, aquila) => `<rect x="0" y="0" width="300" height="${FONDO}" fill="${K.bg}"/>${K.img === 'spada' ? insegna(K, aquila, 150, 53, 182) : [86, 150, 214].map(x => insegna(K, aquila, x, 53, 46)).join('')}<path d="M0 ${FONDO} H300" stroke="#3a2a12" stroke-width="4"/>`,
    area: ([x, t, w, h]) => { const a = t ? y(t) : 0; return [x, a, w, (t + h >= 360 ? 360 : y(t + h)) - a]; },
    figura: ([x, t, s]) => [150 + (x - 150) * .92, y(t), s * .84],
    taglio: cut => cut.replace('M0 180', `M0 ${y(180)}`)
  };
})();
