/* Il capo dello scudo, disegnato: fascia in cima con tre insegne (o due spade incrociate, una volta sola), e figure spostate sotto. Condiviso da editor e battaglia;
   qui stanno nomi, colori e insegne, nelle regole (campioni.js) che cosa fa ogni capo. Coordinate dello scudo: 300×360, bordo da x 40 a 260 e da y 22. */
(() => {
  const FONDO = 80, GIU = (344 - FONDO) / 322;           // dove finisce la fascia, e quanto si accorcia il resto
  const y = v => FONDO + (v - 22) * GIU;
  const CAPI = {
    spada:     { name:'Capo di spada',      img:'spada',   bg:'#CD0707' },
    aquila:    { name:'Capo d\'aquila',     img:'',        bg:'#E0A81E' },
    croce:     { name:'Capo di Malta',      img:'',        bg:'#B32020', icona:'croce' },
    cannone:   { name:'Capo di cannone',    img:'cannone', bg:'#1B7F4B' },
    giglio:    { name:'Capo del giglio',    img:'giglio',  bg:'#1E5AA8' },
    api:       { name:'Capo delle api',     img:'api',     bg:'#C62828' },
    corona:    { name:'Capo di corona',     img:'corona',  bg:'#5A2D6E' },
    arco:      { name:'Capo d\'arco',       img:'arco',    bg:'#8E3A8C' },
    leone:     { name:'Capo del leone',     img:'', token:'leone',     bg:'#8E5B16' },
    cinghiale: { name:'Capo del cinghiale', img:'', token:'cinghiale', bg:'#4B5D3A' },
    gigante:   { name:'Capo del gigante',   img:'', token:'gigante',   bg:'#5A5148' },
    lupo:      { name:'Capo del lupo',      img:'', token:'lupo',      bg:'#4A4E69' },
    viverna:   { name:'Capo della viverna', img:'', token:'viverna',   bg:'#7A3E48' }
  };
  /* croce: icona disegnata; aquila e token: token del gioco; le altre vengono da stemmi veri (assets/insegne, vedi CREDITS.md) */
  const insegna = (K, aquila, cx, cy, s) => {
    if (['arco', 'cannone', 'corona', 'spada'].includes(K.img)) s *= 1.2;  // larghe e basse: più grandi, per pesare come le altre
    const box = z => `x="${cx - z / 2}" y="${cy - z / 2}" width="${z}" height="${z}"`;
    if (K.icona) return `<svg ${box(s)} viewBox="-32 -32 64 64" fill="#fff">${window.ICONE[K.icona]}</svg>`;
    if (K.token) return `<image href="../assets/tokens/${K.token}-nat.png" ${box(s)}/>`;
    return `<image href="${K.img ? `../assets/insegne/${K.img}.png` : aquila}" ${box(s)}/>`;
  };
  window.Capo = {
    CAPI,
    insegna,
    fascia: (K, aquila) => `<rect x="0" y="0" width="300" height="${FONDO}" fill="${K.bg}"/>${K.img === 'spada' ? insegna(K, aquila, 150, 56, 66) : [86, 150, 214].map(x => insegna(K, aquila, x, 53, 46)).join('')}<path d="M0 ${FONDO} H300" stroke="#3a2a12" stroke-width="4"/>`,
    area: ([x, t, w, h]) => { const a = t ? y(t) : 0; return [x, a, w, (t + h >= 360 ? 360 : y(t + h)) - a]; },
    figura: ([x, t, s]) => [150 + (x - 150) * .92, y(t), s * .84],
    taglio: cut => cut.replace('M0 180', `M0 ${y(180)}`)
  };
})();
