// Tablero: una vidriera de seis pétalos. Aquí están las casillas, sus uniones y su forma.
// Todas las medidas van en unidades del radio del rosetón (1 = borde exterior).

export const CATS = [
  { id: 'geo', nombre: 'Geografía', vidrio: '#12b5bd', claro: '#7ff3ee', oscuro: '#06393f' },
  { id: 'esp', nombre: 'Espectáculos', vidrio: '#e02b45', claro: '#ff98a0', oscuro: '#470a17' },
  { id: 'his', nombre: 'Historia', vidrio: '#f2a516', claro: '#ffe08a', oscuro: '#4a2c04' },
  { id: 'art', nombre: 'Arte y Literatura', vidrio: '#9a4be0', claro: '#dab0ff', oscuro: '#2c1049' },
  { id: 'cie', nombre: 'Ciencia y Naturaleza', vidrio: '#2fae52', claro: '#a4f2a6', oscuro: '#0b3819' },
  { id: 'dep', nombre: 'Deportes', vidrio: '#2f62ec', claro: '#9dbcff', oscuro: '#0c1f55' },
];

// Iconos de trazo en una caja de 24 × 24.
export const ICONOS = {
  geo: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18',
  esp: 'M3 10h18v10H3zM3 10l-.6-4L20 3.200l.6 3.900zM7.500 9.300l2-4.400M13 8.500l2-4.400',
  his: 'M5 3h14M5 21h14M7 3c0 5 4 6 4.500 9C11 15 7 16 7 21M17 3c0 5-4 6-4.500 9c.5 3 4.500 4 4.500 9M9.500 18.500h5',
  art: 'M12 6.500C9.500 4.500 6 4.200 3 4.800v13.700c3-.6 6.500-.3 9 1.700c2.500-2 6-2.300 9-1.700V4.800c-3-.6-6.500-.3-9 1.700zM12 6.500v13.700',
  cie: 'M20 3.500C9 3 4 8 4.500 17.500C14 18.500 20.500 14 20 3.500zM3 21c3-6 6.500-9.500 11.500-12.500',
  dep: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8l4 2.900l-1.500 4.700h-5L8 10.900zM12 8V3.200M16 10.900l4.600-1.500M14.500 15.600l2.800 3.900M9.500 15.600l-2.800 3.900M8 10.900L3.400 9.400',
  otra: 'M19.500 8A8.500 8.500 0 1 0 20.500 13.500M20 3v5.300h-5.300',
};

// Emblemas de las fichas, rellenos.
export const EMBLEMAS = {
  sol: ['El sol', 'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4.900 3.500l2.800 2.800l-1.400 1.400l-2.800-2.800zM17.700 16.300l2.800 2.800l-1.400 1.400l-2.800-2.800zM19.100 3.500l1.400 1.400l-2.800 2.800l-1.400-1.400zM6.300 16.300l1.400 1.400l-2.800 2.800l-1.400-1.400z'],
  luna: ['La luna', 'M14.500 2.500a9.700 9.700 0 1 0 7 13.500A8.300 8.300 0 0 1 14.500 2.500z'],
  estrella: ['La estrella', 'M12 1.500l3.100 6.900l7.500.8l-5.600 5l1.600 7.400L12 17.800l-6.600 3.800L7 14.200l-5.600-5l7.500-.8z'],
  corona: ['La corona', 'M3.500 17.500L1.800 6.500l5.700 4.300L12 3.500l4.500 7.300l5.700-4.300l-1.700 11zM3.500 19h17v2.200h-17z'],
  llama: ['La llama', 'M12.500 1.500c.6 4.300 6.500 6.400 6.500 12.700a7 7 0 0 1-14 0c0-2.900 1.300-4.700 2.800-6.300c.3 1.900 1 3 2.200 3.600C9.500 8 10.200 4.300 12.500 1.500z'],
  gota: ['La gota', 'M12 1.500c4.300 5.700 7.500 9.200 7.500 13.300a7.500 7.500 0 0 1-15 0C4.500 10.700 7.700 7.200 12 1.500z'],
  corazon: ['El corazón', 'M12 21.500C4.800 15.800 1.500 12.300 1.500 8.200A5.600 5.600 0 0 1 12 5.600a5.600 5.600 0 0 1 10.500 2.600c0 4.100-3.300 7.600-10.500 13.300z'],
  torre: ['La torre', 'M5 21.500V10.500L3.500 9V3h3.200v2.200h3.200V3h4.200v2.200h3.200V3h3.200v6L19 10.500v11h-4.500V17a2.500 2.500 0 0 0-5 0v4.500z'],
  pez: ['El pez', 'M1.500 12C5 6.500 10 4.800 14 6.300c1.600.6 3 1.600 4.200 3L22.500 5.500v13l-4.300-3.800c-1.200 1.400-2.600 2.400-4.200 3C10 19.200 5 17.500 1.500 12z'],
  campana: ['La campana', 'M12 1.500a2 2 0 0 1 2 2.100c3 .9 4.700 3.600 4.700 7.200c0 3.900.9 5.300 2.300 6.700H3c1.400-1.400 2.300-2.800 2.300-6.700c0-3.600 1.700-6.300 4.700-7.200a2 2 0 0 1 2-2.100zM9.300 19h5.400a2.700 2.700 0 0 1-5.400 0z'],
  barco: ['El barco', 'M11 1.500V14H3.500zM13 5l6.500 9H13zM1.500 16h21l-3.300 5.500H4.800z'],
  hoja: ['La hoja', 'M21 2.500C9 2 3 7.500 3.500 17L2 21.500l2 .5l1.500-3.500C15 19.500 21.500 14 21 2.500z'],
};

const G = Math.PI / 180;
export const M = { D: 0.56, F: 0.365, w: 0.078, rc: 0.17, rn: 0.082, rm: 0.108, sw: 0.064 };
const angP = k => (-90 + 60 * k) * G;          // eje del pétalo k
const angN = k => (-60 + 60 * k) * G;          // unión entre el pétalo k y el k+1
const distN = M.D * Math.cos(30 * G) + Math.sqrt(M.F ** 2 - (M.D / 2) ** 2);

// ---- casillas ----
// 0 = centro · radio k,i · unión k · pétalo k,j (j=3 es el medallón)
export const CASILLAS = [];
const nueva = c => { c.i = CASILLAS.length; c.v = []; CASILLAS.push(c); return c; };
const une = (a, b) => { a.v.push(b.i); b.v.push(a.i); };

const centro = nueva({ t: 'centro', x: 0, y: 0, f: 'circ', r: M.rc });
const radios = [], uniones = [], petalos = [];
for (let k = 0; k < 6; k++) {
  const a = angN(k), l = (distN - M.rn - M.rc) / 4;
  radios[k] = [0, 1, 2, 3].map(i => {
    const d = M.rc + l * (i + 0.5);
    return nueva({ t: 'color', c: (k + [0, 3, 5, 2][i]) % 6, x: d * Math.cos(a), y: d * Math.sin(a), f: 'rect', a, d0: M.rc + l * i, d1: M.rc + l * (i + 1) });
  });
}
for (let k = 0; k < 6; k++) uniones[k] = nueva({ t: 'otra', x: distN * Math.cos(angN(k)), y: distN * Math.sin(angN(k)), f: 'circ', r: M.rn });
for (let k = 0; k < 6; k++) {
  const a = angP(k), fx = M.D * Math.cos(a), fy = M.D * Math.sin(a);
  const cx = distN * Math.cos(30 * G) - M.D, cy = distN * Math.sin(30 * G), tope = Math.atan2(cy, cx);
  const hn = 2 * Math.asin(M.rn / 2 / M.F) * 0.97, hm = 2 * Math.asin(M.rm / 2 / M.F) * 0.97, paso = (tope - hn - hm) / 3;
  petalos[k] = [];
  for (let j = 0; j < 7; j++) {
    if (j === 3) { petalos[k][j] = nueva({ t: 'medallon', c: k, x: fx + M.F * Math.cos(a), y: fy + M.F * Math.sin(a), f: 'circ', r: M.rm, k }); continue; }
    const a0 = j < 3 ? -tope + hn + paso * j : hm + paso * (j - 4), m = a + a0 + paso / 2;
    petalos[k][j] = nueva({ t: 'color', c: (k + [1, 4, 2, 0, 5, 3, 1][j] + (j === 6 ? 1 : 0)) % 6, x: fx + M.F * Math.cos(m), y: fy + M.F * Math.sin(m), f: 'arco', fx, fy, a0: a + a0, a1: a + a0 + paso, a: m });
  }
}
for (let k = 0; k < 6; k++) {
  une(centro, radios[k][0]);
  for (let i = 0; i < 3; i++) une(radios[k][i], radios[k][i + 1]);
  une(radios[k][3], uniones[k]);
  for (let j = 0; j < 6; j++) une(petalos[k][j], petalos[k][j + 1]);
  une(uniones[(k + 5) % 6], petalos[k][0]);
  une(petalos[k][6], uniones[k]);
}
export const CENTRO = centro.i;
export const MEDALLON = petalos.map(p => p[3].i);
export const PETALO = k => ({ x: M.D * Math.cos(angP(k)), y: M.D * Math.sin(angP(k)), r: M.F - M.w, a: angP(k) });

// Destinos posibles con una tirada: se elige sentido al salir y en los cruces, sin dar marcha atrás.
export function destinos(desde, n) {
  const out = new Map();
  const anda = (c, prev, camino) => {
    if (camino.length - 1 === n) { if (!out.has(c)) out.set(c, camino); return; }
    for (const s of CASILLAS[c].v) if (s !== prev) anda(s, c, [...camino, s]);
  };
  anda(desde, -1, [desde]);
  return [...out].map(([casilla, camino]) => ({ casilla, camino }));
}

export function trazo(ctx, c, m = 0) {   // contorno de una casilla, encogido m
  ctx.beginPath();
  if (c.f === 'circ') ctx.arc(c.x, c.y, Math.max(0.001, c.r - m), 0, 7);
  else if (c.f === 'rect') {
    const ca = Math.cos(c.a), sa = Math.sin(c.a), h = M.sw - m, p = (d, q) => [d * ca - q * sa, d * sa + q * ca];
    ctx.moveTo(...p(c.d0 + m, -h)); ctx.lineTo(...p(c.d1 - m, -h)); ctx.lineTo(...p(c.d1 - m, h)); ctx.lineTo(...p(c.d0 + m, h)); ctx.closePath();
  } else {
    const r0 = M.F - M.w + m, r1 = M.F + M.w - m;
    ctx.arc(c.fx, c.fy, r1, c.a0 + m / r1, c.a1 - m / r1); ctx.arc(c.fx, c.fy, r0, c.a1 - m / r0, c.a0 + m / r0, true); ctx.closePath();
  }
}
