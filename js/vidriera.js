// Dibujo del rosetón: piedra, plomo y vidrio. Se pinta una vez a la resolución de la pantalla.
import { CASILLAS, CATS, ICONOS, EMBLEMAS, M, PETALO, trazo } from './tablero.js';

const TAU = Math.PI * 2;
const semilla = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const lienzo = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const caminos = {};
export const camino = d => caminos[d] ||= new Path2D(d);

let grano;   // vetas y burbujas del vidrio soplado
function textura() {
  if (grano) return grano;
  const c = grano = lienzo(512), x = c.getContext('2d'), r = semilla(77);
  x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const v = r() < .5 ? 255 : 0, y = r() * 512, px = r() * 512, l = 60 + r() * 240;
    x.strokeStyle = `rgba(${v},${v},${v},${.03 + r() * .09})`; x.lineWidth = 1 + r() * 9;
    x.beginPath(); x.moveTo(px, y); x.bezierCurveTo(px + l * .3, y + r() * 26 - 13, px + l * .6, y + r() * 26 - 13, px + l, y + r() * 16 - 8); x.stroke();
  }
  for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(255,255,255,${.06 + r() * .2})`; x.beginPath(); x.arc(r() * 512, r() * 512, .5 + r() * 2.2, 0, 7); x.fill(); }
  for (let i = 0; i < 5000; i++) { const v = r() * 255 | 0; x.fillStyle = `rgba(${v},${v},${v},.07)`; x.fillRect(r() * 512, r() * 512, 2, 2); }
  return c;
}

export function icono(x, d, cx, cy, t, color, grosor = 1.9, relleno = false) {
  x.save(); x.translate(cx, cy); x.scale(t / 24, t / 24); x.translate(-12, -12);
  if (relleno) { x.fillStyle = color; x.fill(camino(d), 'evenodd'); } else { x.strokeStyle = color; x.lineWidth = grosor; x.lineJoin = x.lineCap = 'round'; x.stroke(camino(d)); }
  x.restore();
}

// Rellena el trazado actual con vidrio de un color. luz: 0 apagado … 1 a pleno sol.
function vidrio(x, col, cx, cy, r, luz, az) {
  x.save(); x.clip();
  const a = az() * TAU, g = x.createLinearGradient(cx - Math.cos(a) * r, cy - Math.sin(a) * r, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  g.addColorStop(0, col.claro); g.addColorStop(.38 + az() * .15, col.vidrio); g.addColorStop(1, mezcla(col.vidrio, col.oscuro, .5));
  x.fillStyle = g; x.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3);
  x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .95;
  x.translate(cx, cy); x.rotate(az() * TAU); const e = r * (2.4 + az()); x.drawImage(textura(), az() * 200, az() * 200, 300, 300, -e, -e, e * 2, e * 2);
  x.setTransform(x.__base); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  if (luz < 1) { x.fillStyle = `rgba(9,7,12,${1 - luz})`; x.fillRect(cx - r * 1.5, cy - r * 1.5, r * 3, r * 3); }
  x.restore();
}
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mezcla = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

function plomo(x, g = .015) {   // la tira de plomo que une los vidrios
  x.lineJoin = 'round'; x.strokeStyle = '#0d0b0a'; x.lineWidth = g; x.stroke();
  x.save(); x.translate(-g * .13, -g * .16); x.strokeStyle = 'rgba(214,204,190,.34)'; x.lineWidth = g * .2; x.stroke(); x.restore();
}
const LUNA = { vidrio: '#9fb4c9', claro: '#f3f7fb', oscuro: '#2c3847' };
const NOCHE = { vidrio: '#24344f', claro: '#4d6a96', oscuro: '#0c1322' };

export function silueta(x, extra = 0) {
  x.beginPath();
  for (let k = 0; k < 6; k++) { const p = PETALO(k); x.moveTo(p.x + M.F + M.w + extra, p.y); x.arc(p.x, p.y, M.F + M.w + extra, 0, TAU); }
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 3 + k * Math.PI / 3; x.moveTo(.925 * Math.cos(a) + .1 + extra, .925 * Math.sin(a)); x.arc(.925 * Math.cos(a), .925 * Math.sin(a), .1 + extra, 0, TAU); }
}

export function pintaVidriera(lado, { textos = true } = {}) {
  const c = lienzo(lado), x = c.getContext('2d'), R = lado / 2 / 1.11, az = semilla(4242);
  x.setTransform(R, 0, 0, R, lado / 2, lado / 2); x.__base = x.getTransform();

  // Marco de piedra
  x.save(); x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = R * .09; x.shadowOffsetY = R * .02;
  silueta(x, .035); const gp = x.createLinearGradient(-1, -1, 1, 1); gp.addColorStop(0, '#6d655b'); gp.addColorStop(.5, '#474039'); gp.addColorStop(1, '#2a2521'); x.fillStyle = gp; x.fill(); x.restore();
  x.save(); silueta(x, .035); x.clip(); x.globalCompositeOperation = 'overlay'; x.globalAlpha = .7; x.drawImage(textura(), -1.2, -1.2, 2.4, 2.4); x.restore();
  silueta(x, .006); x.fillStyle = '#0d0b0a'; x.fill();

  // Seis ojos pequeños entre los pétalos
  for (let k = 0; k < 6; k++) {
    const a = -Math.PI / 3 + k * Math.PI / 3, ox = .925 * Math.cos(a), oy = .925 * Math.sin(a);
    for (let i = 0; i < 6; i++) { const b = a + i * Math.PI / 3; x.beginPath(); x.moveTo(ox, oy); x.arc(ox, oy, .088, b, b + Math.PI / 3); x.closePath(); vidrio(x, i % 2 ? NOCHE : LUNA, ox, oy, .1, i % 2 ? .95 : .62, az); plomo(x, .008); }
  }

  // Interior de cada pétalo: vidrio oscuro de su color, con su icono y su nombre
  for (let k = 0; k < 6; k++) {
    const p = PETALO(k), r = M.F - M.w - .006, col = CATS[k];
    for (let i = 0; i < 12; i++) for (const [r0, r1, l] of [[.165, r, .4], [0, .165, .3]]) {
      const b = p.a + (i + (r0 ? 0 : .5)) * TAU / 12, d = TAU / 12;
      x.beginPath(); x.arc(p.x, p.y, r1, b, b + d); r0 ? x.arc(p.x, p.y, r0, b + d, b, true) : x.lineTo(p.x, p.y); x.closePath();
      vidrio(x, { vidrio: mezcla(col.vidrio, col.oscuro, .42), claro: mezcla(col.vidrio, col.claro, .25), oscuro: col.oscuro }, p.x + (r0 + r1) / 2 * Math.cos(b + d / 2), p.y + (r0 + r1) / 2 * Math.sin(b + d / 2), .13, l + az() * .22, az); plomo(x, .006);
    }
    x.beginPath(); x.arc(p.x, p.y, .165, 0, TAU); x.fillStyle = 'rgba(8,6,10,.5)'; x.fill(); plomo(x, .011);
    const sube = textos ? -.036 : 0; x.save(); x.shadowColor = col.vidrio; x.shadowBlur = R * .05;
    icono(x, ICONOS[col.id], p.x, p.y + sube, textos ? .135 : .19, col.claro, 1.5);
    x.restore();
    if (textos) {
      x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fbf3e4'; x.textAlign = 'center'; x.textBaseline = 'middle';   // en píxeles, para que las letras no se apelotonen
      const l = col.nombre.split(/ (?=y )/), t = Math.round((l.length > 1 ? .047 : .055) * R); x.font = `700 ${t}px "Alegreya Sans"`;
      l.forEach((s, i) => x.fillText(s, lado / 2 + p.x * R, lado / 2 + (p.y + .06) * R + i * t * .92)); x.restore();
    }
  }

  // Casillas
  for (const c of CASILLAS) {
    if (c.t === 'centro') continue;
    trazo(x, c); const col = c.t === 'otra' ? LUNA : CATS[c.c], med = c.t === 'medallon';
    vidrio(x, col, c.x, c.y, c.r || .085, 1, az);
    trazo(x, c); x.save(); x.clip(); x.strokeStyle = 'rgba(8,5,10,.42)'; x.lineWidth = .026; x.stroke(); x.restore();
    if (med) {
      for (let i = 0; i < 12; i++) { const b = i * TAU / 12; x.beginPath(); x.moveTo(c.x + .072 * Math.cos(b), c.y + .072 * Math.sin(b)); x.lineTo(c.x + c.r * Math.cos(b), c.y + c.r * Math.sin(b)); plomo(x, .006); }
      x.beginPath(); x.arc(c.x, c.y, .074, 0, TAU); vidrio(x, { ...col, vidrio: col.claro, claro: '#ffffff' }, c.x, c.y, .08, 1, az); plomo(x, .009);
      icono(x, ICONOS[col.id], c.x, c.y, .096, mezcla(col.oscuro, '#000000', .25), 2.1);
    } else if (c.t === 'otra') icono(x, ICONOS.otra, c.x, c.y, .085, '#1d2733', 2.2);
    else icono(x, ICONOS[col.id], c.x, c.y, .068, mezcla(col.oscuro, '#000000', .35), 2.1);
    trazo(x, c); plomo(x, med ? .02 : .014);
  }

  // Centro: los seis colores
  for (let k = 0; k < 6; k++) {
    const b = -Math.PI / 2 + k * Math.PI / 3 - Math.PI / 6; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, M.rc, b, b + Math.PI / 3); x.closePath();
    vidrio(x, CATS[k], .1 * Math.cos(b + Math.PI / 6), .1 * Math.sin(b + Math.PI / 6), .11, 1, az); plomo(x, .011);
  }
  x.beginPath(); for (let i = 0; i <= 12; i++) { const b = -Math.PI / 2 + i * TAU / 12, r = i % 2 ? .046 : .082; x[i ? 'lineTo' : 'moveTo'](r * Math.cos(b), r * Math.sin(b)); } x.closePath(); vidrio(x, { vidrio: '#ffe6a8', claro: '#ffffff', oscuro: '#a87420' }, 0, 0, .08, 1, az); plomo(x, .01);
  x.beginPath(); x.arc(0, 0, M.rc, 0, TAU); plomo(x, .02);

  // Resplandor general: una copia muy borrosa sumada encima
  const p1 = lienzo(lado / 14), p2 = lienzo(lado / 5); let y = p1.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, p1.width, p1.height);
  y = p2.getContext('2d'); y.imageSmoothingQuality = 'high'; y.filter = `blur(${lado / 5 * .012}px)`; y.drawImage(p1, 0, 0, p2.width, p2.height);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .3; x.imageSmoothingQuality = 'high'; x.drawImage(p2, 0, 0, lado, lado);
  return c;
}

// Ficha: un rosetón en miniatura que se va llenando con los quesitos.
export function pintaFicha(t, emb, q) {
  const c = lienzo(t), x = c.getContext('2d'); x.setTransform(t / 2.5, 0, 0, t / 2.5, t / 2, t / 2);
  x.save(); x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = t * .07; x.shadowOffsetY = t * .03; x.beginPath(); x.arc(0, 0, 1.04, 0, TAU); x.fillStyle = '#0d0b0a'; x.fill(); x.restore();
  for (let k = 0; k < 6; k++) {
    const b = -Math.PI / 2 + k * Math.PI / 3 - Math.PI / 6; x.beginPath(); x.arc(0, 0, 1, b, b + Math.PI / 3); x.arc(0, 0, .55, b + Math.PI / 3, b, true); x.closePath();
    const g = x.createRadialGradient(0, 0, .5, 0, 0, 1); if (q[k]) { g.addColorStop(0, CATS[k].claro); g.addColorStop(1, CATS[k].vidrio); } else { g.addColorStop(0, '#5a534b'); g.addColorStop(1, '#3a342f'); }
    x.fillStyle = g; x.fill(); x.strokeStyle = '#0d0b0a'; x.lineWidth = .085; x.stroke();
  }
  const g = x.createRadialGradient(-.2, -.25, .05, 0, 0, .66); g.addColorStop(0, '#fffdf7'); g.addColorStop(1, '#dccfb8'); x.beginPath(); x.arc(0, 0, .63, 0, TAU); x.fillStyle = g; x.fill(); x.strokeStyle = '#0d0b0a'; x.lineWidth = .07; x.stroke();
  icono(x, EMBLEMAS[emb]?.[1] || EMBLEMAS.sol[1], 0, 0, .86, '#1b1613', 0, true);
  x.beginPath(); x.arc(0, 0, 1.03, 0, TAU); x.strokeStyle = 'rgba(240,226,200,.75)'; x.lineWidth = .05; x.stroke();
  return c;
}

// Pared de sillares con la luz de colores que cae de la vidriera.
export function pintaMuro(w, h, cx, cy, R) {
  const c = lienzo(w, h), x = c.getContext('2d'), r = semilla(99);
  x.fillStyle = '#1c1917'; x.fillRect(0, 0, w, h);
  const al = R * .2; for (let f = 0, y = -al * .3; y < h; y += al, f++) for (let px = -(f % 2) * al * 1.1 - r() * al * .3; px < w;) {
    const an = al * (1.5 + r() * 1.1), v = r(); x.fillStyle = `rgba(${v < .5 ? '0,0,0' : '255,236,205'},${v < .5 ? .05 + r() * .16 : .01 + r() * .035})`; x.fillRect(px, y, an, al);
    x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = Math.max(1, R * .005); x.strokeRect(px, y, an, al); x.strokeStyle = 'rgba(255,240,215,.035)'; x.lineWidth = Math.max(1, R * .002); x.strokeRect(px + R * .005, y + R * .005, an, al); px += an;
  }
  x.globalCompositeOperation = 'overlay'; x.globalAlpha = .55; for (let y = 0; y < h; y += R * 1.2) for (let px = 0; px < w; px += R * 1.2) x.drawImage(textura(), px, y, R * 1.2, R * 1.2);
  x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1;
  for (let k = 0; k < 6; k++) { const p = PETALO(k), a = Math.atan2(p.y, p.x), px = cx + Math.cos(a) * R * 1.02, py = cy + Math.sin(a) * R * 1.02, g = x.createRadialGradient(px, py, 0, px, py, R * .95), q = hex(CATS[k].vidrio); g.addColorStop(0, `rgba(${q},.2)`); g.addColorStop(1, `rgba(${q},0)`); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  x.globalCompositeOperation = 'source-over'; const v = x.createRadialGradient(cx, cy, R * .8, cx, cy, Math.hypot(w, h) * .8); v.addColorStop(0, 'rgba(10,8,8,0)'); v.addColorStop(1, 'rgba(10,8,8,.86)'); x.fillStyle = v; x.fillRect(0, 0, w, h);
  return c;
}
