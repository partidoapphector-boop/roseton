// La pantalla grande manda: lleva la partida, dibuja todo y reparte el estado a los móviles.
import { CATS, CASILLAS, EMBLEMAS, ICONOS } from './tablero.js';
import { Juego, Banco, leeBanco, TIEMPO } from './juego.js';
import { Escena } from './efectos.js';
import { Red } from './red.js';
import { suena, despierta, silencio, callado, lee, calla } from './sonido.js';
import { $, el, ico, ficha, guarda, lee_, despiertaPantalla, limpia } from './comun.js';
import qrcode from './lib/qr.js';

const par = new URLSearchParams(location.search), RAPIDO = par.has('rapido') ? .12 : 1;
const espera = ms => new Promise(r => setTimeout(r, ms * RAPIDO));
const HORAS = 36e5;
const cfg = { modo: 'opciones', meta: 6, voz: false, ...lee_('ajustes', {}) };
let sala = '', red, juego = null, gente = [], fase = 'portada', reloj = null, paso = 0, vista_ = 0, vias = 0, pausado = false;
const arranque = Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ecos = {};
const datos = { peque: [], adulto: [] };

await Promise.allSettled([document.fonts.load('700 20px "Alegreya Sans"'), document.fonts.load('800 20px "Alegreya Sans"'), document.fonts.load('600 20px "Grenze Gotisch"')]);
const escena = new Escena({ muro: $('#muro'), vid: $('#vid'), fx: $('#fx') });
escena.alMedir = () => colocaDado();
const cargado = Promise.all(['ninos', 'adultos'].flatMap(n => CATS.map(async (c, i) => { const r = await fetch(`preguntas/${n}-${c.id}.txt`); if (!r.ok) throw Error(n + c.id); datos[n === 'ninos' ? 'peque' : 'adulto'][i] = leeBanco(await r.text()); })));
const banco = () => new Banco(datos, lee_('usadas', {}), Math.random, u => guarda('usadas', u));

// ---------- red ----------
let emT; function emite() { clearTimeout(emT); emT = setTimeout(() => { red?.envia(vista()); if (juego) guarda('partida', { e: juego.e, gente, cfg, cuando: Date.now() }); }, 20); }
function vista() {
  const v = { v: ++vista_, b: arranque, f: juego ? juego.e.fase : 'sala', cfg: { modo: cfg.modo, meta: cfg.meta }, a: ecos, pausa: pausado };
  if (!juego) return { ...v, jug: gente.map(g => ({ id: g.id, n: g.nombre, e: g.emb, l: g.nivel })) };
  const e = juego.e, r = { ...v, jug: e.jug.map(j => ({ id: j.id, n: j.nombre, e: j.emb, l: j.nivel, q: j.q.join(''), p: j.pos })), t: juego.j.id, d: e.dado, otra: e.otra, final: e.final };
  if (e.fase === 'elegir') { r.des = e.destinos.map(d => [d.casilla, d.t, d.c]); r.sel = e.sel; }
  if (e.fase === 'color') r.elige = e.elige;
  if (e.p) { r.c = e.cat; r.p = { x: e.p.texto, o: cfg.modo === 'opciones' ? e.p.op : null, r: cfg.modo === 'voz' || e.fase === 'resultado' ? e.p.op[e.p.ok] : null }; r.tl = reloj ? Math.max(0, Math.round(reloj.queda())) : null; r.med = CASILLAS[juego.j.pos].t === 'medallon' && !juego.j.q[e.cat]; }
  if (e.fase === 'resultado' || e.fase === 'fin') { r.res = e.res && { ...e.res, ok_: e.p?.ok }; r.gana = e.gana; }
  return r;
}
function recibe(m) {
  if (!m || typeof m.id !== 'string' || m.id.length > 24) return;
  const g = gente.find(x => x.id === m.id); if (g) { const nuevo = !g.visto; g.visto = Date.now(); if (nuevo || g.fuera) { g.fuera = false; pintaLista(); } }
  if (m.t === 'hola') { if (m.pide) emite(); return; }
  if (ecos[m.id] === m.n) { emite(); return; }   // orden repetida: solo se confirma
  ecos[m.id] = m.n; orden(m.id, m.t, m); emite();
}
setInterval(() => { if (red) emite(); let cambia = false; for (const g of gente) if (!g.local) { const f = Date.now() - g.visto > 22000; if (f !== !!g.fuera) { g.fuera = f; cambia = true; } } if (cambia) pintaLista(); }, 3500);

// ---------- órdenes: llegan del móvil o de un clic en esta pantalla ('aqui') ----------
function orden(id, t, m = {}) {
  const e = juego?.e, turno = juego && (id === 'aqui' || id === juego.j.id);
  if (t === 'entra') return entra({ id, nombre: m.nombre, emb: m.emb, nivel: m.nivel });
  if (t === 'sale') return sale(id);
  if (t === 'empieza') return !juego && gente.length ? empieza() : 0;
  if (t === 'otra') return fase === 'fin' ? nuevaPartida() : 0;
  if (!juego || pausado) return;
  if (t === 'tira' && turno) tira();
  else if (t === 'marca' && turno) { if (juego.marcar(m.c)) { escena.sel = m.c; suena.toque(); emite(); } }
  else if (t === 'mueve' && turno) mueve(m.c ?? e.sel);
  else if (t === 'color' && (id === 'aqui' || id === e.elige)) { if (juego.color(m.k)) abrePregunta(); }
  else if (t === 'resp' && turno) { if (juego.responder(m.i)) cierraPregunta(); }
  else if (t === 'juzga' && (id === 'aqui' || id !== juego.j.id || e.jug.length === 1)) { if (juego.juzgar(m.ok)) cierraPregunta(); }
  else if (t === 'sigue' && turno) siguiente();
}
function entra({ id, nombre, emb, nivel, local }) {
  nombre = limpia(nombre) || 'Jugador'; nivel = nivel === 'peque' ? 'peque' : 'adulto'; let g = gente.find(x => x.id === id);
  const usados = new Set(gente.filter(x => x.id !== id).map(x => x.emb)); if (!EMBLEMAS[emb] || usados.has(emb)) emb = Object.keys(EMBLEMAS).find(k => !usados.has(k));
  if (!g && gente.length >= 12) return;
  if (g) Object.assign(g, { nombre, emb, nivel }); else { gente.push(g = { id, nombre, emb, nivel, local, visto: Date.now() }); suena.entra(); }
  if (juego) { const j = juego.e.jug.find(x => x.id === id); if (j) Object.assign(j, { nombre, emb, nivel }); else { juego.entrar(g); aviso(`¡Entra ${nombre}!`); } }
  escena.ponFichas(juego ? juego.e.jug : gente.map(x => ({ ...x, pos: 0, q: [0, 0, 0, 0, 0, 0] })), juego?.j.id); pintaLista(); emite();
}
function sale(id) {
  if (juego && juego.e.jug.length < 2) return; const eraTurno = juego?.j.id === id;
  gente = gente.filter(g => g.id !== id); if (juego) { juego.quitar(id); if (eraTurno) retoma(); }
  escena.ponFichas(juego ? juego.e.jug : gente.map(x => ({ ...x, pos: 0, q: [0, 0, 0, 0, 0, 0] })), juego?.j.id); pintaLista(); if (juego && fase === 'juego') pintaTurno(); emite();
}

// ---------- marcha de la partida ----------
async function empieza() {
  try { await cargado; } catch { aviso('No se han cargado las preguntas'); return; }
  juego = new Juego({ jugadores: gente, banco: banco(), modo: cfg.modo, meta: cfg.meta }); suena.quesito(); entraEnPartida();
}
function entraEnPartida() { fase = 'juego'; paso++; escena.fiesta = 0; pintaPartida(); escena.ponFichas(juego.e.jug, juego.j.id); $('#dado').hidden = false; colocaDado(); emite(); }
const quien = () => juego.e.fase === 'color' ? juego.e.jug.find(j => j.id === juego.e.elige) : juego.j;
const mio = p => p === paso;
async function tira() {
  if (!juego.tirar()) return; const p = paso; pintaTurno(); emite(); suena.dado(); await ruedaDado(juego.e.dado); if (!mio(p)) return;
  juego.parado(); aElegir(); emite();
}
function aElegir() { escena.destinos = juego.e.destinos; escena.sel = juego.e.sel; escena.sombraA = 1; pintaTurno(); }
async function mueve(c) {
  if (!juego.mover(c)) return; const p = paso, id = juego.j.id; escena.destinos = []; escena.sel = null; escena.sombraA = 0; pintaTurno(); emite();
  await escena.mueve(id, juego.e.camino, i => suena.paso(i)); if (!mio(p)) return; juego.llegar(); escena.ponFichas(juego.e.jug, id); trasLlegar();
}
function trasLlegar() {
  const e = juego.e; emite();
  if (e.fase === 'tirar') { suena.otra(); aviso('¡Tira otra vez!'); pintaTurno(); }
  else if (e.fase === 'color') { suena.otra(); aviso(e.final ? '¡La última pregunta!' : '¡Al centro!'); pintaTurno(); pintaColores(); }
  else abrePregunta();
}
async function abrePregunta(rapida = false) {
  const e = juego.e, p = paso, pt = escena.punto(juego.j.pos), k = e.cat; quitaColores(); suena.color(k); escena.brilla(pt.x, pt.y, k, 1300, 1.5); escena.estalla(pt.x, pt.y, k, 60, .7);
  $('#escena').style.transformOrigin = `${pt.x}px ${pt.y}px`; $('#escena').style.transform = 'scale(1.9)'; $('#dado').hidden = true; pintaTurno(); emite();
  if (!rapida) await espera(850); if (!mio(p)) return;
  pintaTarjeta(); reloj = cuenta(TIEMPO * 1000, () => { if (juego.agotado()) cierraPregunta(); }); emite();
  if (cfg.voz) lee(e.p.texto + (cfg.modo === 'opciones' ? '. ' + e.p.op.map((o, i) => 'ABCD'[i] + ': ' + o).join('. ') : ''));
}
async function cierraPregunta() {
  const e = juego.e, r = e.res, p = ++paso; reloj?.para(); reloj = null; calla(); pintaResultado(); emite();
  if (r.ok) { suena.bien(); for (const x of [.25, .5, .75]) escena.estalla(innerWidth * x, innerHeight * .5, e.cat, 40, 1.3); } else suena.mal();
  if (r.quesito) { await espera(2300); if (!mio(p)) return; await cierraTarjeta(); await espera(520); await premio(); if (!mio(p)) return; await espera(500); }
  else await espera(r.ok ? 3400 : 6000);
  if (mio(p)) siguiente();
}
async function siguiente() {
  if (!juego || juego.e.fase !== 'resultado') return; const p = ++paso; $('#premio')?.remove(); juego.seguir(); await cierraTarjeta(); if (!mio(p)) return;
  escena.ponFichas(juego.e.jug, juego.j.id); if (juego.e.fase === 'fin') return acaba(); $('#dado').hidden = false; colocaDado(); pintaTurno(); pintaLista(); emite();
}
function acaba() { fase = 'fin'; suena.fin(); escena.fiesta = 1; escena.sombraA = 0; $('#dado').hidden = true; $('#aviso')?.remove(); $('#panel').replaceChildren(); pintaFin(); emite(); guarda('partida', null); }
function nuevaPartida() { juego = null; paso++; fase = 'sala'; escena.fiesta = 0; $('#fin')?.remove(); limpiaCapas(); guarda('partida', null); escena.ponFichas(gente.map(x => ({ ...x, pos: 0, q: [0, 0, 0, 0, 0, 0] })), null); pintaSala(); emite(); }
function limpiaCapas() { reloj?.para(); reloj = null; calla(); $('#tarjeta')?.remove(); $('#premio')?.remove(); quitaColores(); escena.destinos = []; escena.sel = null; escena.sombraA = 0; $('#escena').style.transform = ''; }
function retoma() {   // vuelve a pintar la fase en la que esté la partida
  paso++; limpiaCapas(); const e = juego.e; for (const f of escena.fichas.values()) f.anda = null;
  if (e.fase === 'rodando') { e.fase = 'tirar'; } if (e.fase === 'moviendo') { juego.llegar(); }
  escena.ponFichas(e.jug, juego.j.id); pintaPartida(); $('#dado').hidden = !['tirar', 'elegir', 'color'].includes(e.fase); colocaDado(); caraDado(e.dado || 6);
  if (e.fase === 'elegir') aElegir(); else if (e.fase === 'color') pintaColores(); else if (e.fase === 'pregunta') abrePregunta(true); else if (e.fase === 'resultado') siguiente(); else if (e.fase === 'fin') acaba();
  emite();
}
function cuenta(ms, fin) {
  let queda = ms, t0 = performance.now(), viva = true, seg = Math.ceil(ms / 1000); const val = () => pausado ? queda : queda - (performance.now() - t0);
  const c = { queda: val, para: () => { viva = false; clearInterval(iv); }, pausa: v => { if (v) queda -= performance.now() - t0; else t0 = performance.now(); } };
  const iv = setInterval(() => { if (!viva || pausado) return; const q = val(), s = Math.max(0, Math.ceil(q / 1000)); if (s !== seg) { seg = s; pintaReloj(s); if (s <= 10 && s > 0) suena.tic(s <= 3); } if (q <= 0) { c.para(); fin(); } }, 60); pintaReloj(seg); return c;
}
function pausa(v = !pausado) {
  if (fase !== 'juego' || v === pausado) return; if (v) { reloj?.pausa(true); pausado = true; calla(); document.body.append(el('button.g', { id: 'pausa', onclick: () => pausa(false) }, 'En pausa')); } else { pausado = false; reloj?.pausa(false); $('#pausa')?.remove(); } emite();
}

// ---------- dado ----------
const GIRO = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
{ const pos = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }, t = { 1: '', 6: 'rotateY(180deg)', 2: 'rotateY(90deg)', 5: 'rotateY(-90deg)', 3: 'rotateX(90deg)', 4: 'rotateX(-90deg)' };
  for (const n in t) $('.giro').append(el('div.cara', { style: `transform:${t[n]} translateZ(4rem)` }, pos[n].map(p => el('i', { style: `grid-area:${Math.ceil(p / 3)}/${(p - 1) % 3 + 1}` })))); }
const caraDado = n => { $('.giro').style.transform = `rotateX(${GIRO[n][0]}deg) rotateY(${GIRO[n][1]}deg)`; };
function colocaDado() { const h = $('#hueco')?.getBoundingClientRect(), d = $('#dado'); if (!h || d.hidden) return; d.style.transform = `translate(${h.left + h.width / 2 - d.offsetWidth / 2}px,${h.top + h.height / 2 - d.offsetHeight / 2}px)`; }
async function ruedaDado(n) {
  const d = $('#dado'), g = $('.giro'), casa = d.style.transform, w = d.offsetWidth / 2, x = escena.cx - w, y = escena.cy - w, T = 1500 * RAPIDO, [a, b] = GIRO[n], c = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!c) {
    g.animate([{ transform: g.style.transform || 'none' }, { transform: `rotateX(${a + 720}deg) rotateY(${b + 1080}deg)` }], { duration: T, easing: 'cubic-bezier(.12,.7,.25,1)' });
    await d.animate([{ transform: casa }, { transform: `translate(${x + 180}px,${y - 230}px) scale(2.1)`, offset: .28, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${x + 60}px,${y + 50}px) scale(1.75)`, offset: .52, easing: 'cubic-bezier(.1,.6,.5,1)' }, { transform: `translate(${x + 10}px,${y - 60}px) scale(1.95)`, offset: .72, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${x}px,${y}px) scale(1.8)` }], { duration: T, fill: 'forwards' }).finished;
  }
  caraDado(n); suena.cae(); escena.brilla(escena.cx, escena.cy, 'b', 700, .8); await espera(620); for (const q of d.getAnimations()) q.cancel();
  if (!c) await d.animate([{ transform: `translate(${x}px,${y}px) scale(1.8)` }, { transform: casa }], { duration: 420 * RAPIDO, easing: 'cubic-bezier(.4,0,.2,1)' }).finished; colocaDado();
}
$('#dado').addEventListener('click', () => { despierta(); orden('aqui', 'tira'); });

// ---------- lo que se ve ----------
const boton = (txt, fn, cls = 'bot vid luz', p = {}) => el('button.' + cls.replace(/ /g, '.'), { type: 'button', onclick: fn, ...p }, txt);
function pintaPortada() {
  const g = lee_('partida'), vale = g?.e && Date.now() - g.cuando < 24 * HORAS && g.e.fase !== 'fin';
  $('#panel').replaceChildren(el('div', { style: 'margin-top:auto' }, el('h1', {}, 'Rosetón')), el('p.sub', {}, 'Un juego de preguntas para toda la familia. Esta pantalla es el tablero y cada móvil, un mando.'),
    el('div.entrar', { style: 'margin-bottom:auto' }, vale && boton('Seguir la partida de antes', () => { abreSala(g.gente); Object.assign(cfg, g.cfg); cargado.then(() => { juego = new Juego({ banco: banco(), estado: g.e }); fase = 'juego'; retoma(); }); }, 'bot vid luz gr'),
      boton(vale ? 'Empezar una nueva' : 'Abrir el juego en esta pantalla', () => { guarda('partida', null); abreSala([]); pintaSala(); }, vale ? 'bot vid' : 'bot vid luz gr', { k: 5 }), el('a.enl', { href: 'mando.html' }, 'Estoy en un móvil y quiero unirme')));
}
function abreSala(g) {
  despierta(); despiertaPantalla(); fase = 'sala'; gente = g.map(x => ({ ...x, visto: Date.now() }));
  const s = lee_('sala'), L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; sala = par.get('sala') || (s && Date.now() - s.cuando < 12 * HORAS ? s.c : Array.from(crypto.getRandomValues(new Uint8Array(4)), x => L[x % L.length]).join('')); guarda('sala', { c: sala, cuando: Date.now() });
  red = new Red({ sala, pantalla: true, recibe, estado: n => { vias = n; pintaVias(); emite(); }, vias: par.get('vias')?.split(',') }); globalThis.__red = red;
}
function codigoQR(txt) {
  const q = qrcode(0, 'M'); q.addData(txt); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', `0 0 ${n} ${n}`); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Código QR para entrar con el móvil'); p.setAttribute('d', d); p.setAttribute('fill', '#1b1613'); s.append(p); return s;
}
function pintaSala() {
  const url = new URL('mando.html', location.href); url.search = '?s=' + sala; const corta = location.host + location.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
  const aj = (nom, k, ops) => el('div', {}, el('span', {}, nom), el('div.seg', {}, ops.map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(cfg[k] === v), onclick: () => { cfg[k] = v; guarda('ajustes', cfg); pintaSala(); emite(); } }, t))));
  $('#panel').replaceChildren(
    el('div.qr', {}, codigoQR(url.href), el('div', {}, el('b', {}, 'Escanea el código con la cámara del móvil'), el('p', {}, `O entra en ${corta} y escribe`), el('div.cod', {}, sala), el('p', { id: 'vias' }))),
    el('ul.gente', { id: 'gente' }),
    el('div.ajustes', {}, aj('Se responde', 'modo', [['opciones', 'Cuatro opciones'], ['voz', 'De viva voz']]), aj('Para ganar', 'meta', [[6, '6 quesitos'], [3, '3 quesitos']]), aj('Leer en voz alta', 'voz', [[false, 'No'], [true, 'Sí']])),
    el('div.pie', {}, boton('Empezar', () => orden('aqui', 'empieza'), 'bot vid luz gr', { id: 'empezar' }), el('button.enl', { type: 'button', onclick: nuevoLocal }, 'Añadir jugador sin móvil')));
  pintaLista(); pintaVias();
}
const pintaVias = () => { const v = $('#vias'); if (v) v.textContent = vias ? 'Conexión lista' : 'Conectando…'; };
function nuevoLocal() {
  const d = $('#dialogo'), i = el('input', { id: 'nom', maxlength: 14, placeholder: 'Nombre', autocomplete: 'off', 'aria-label': 'Nombre' }); let nivel = 'adulto';
  const seg = el('div.seg', {}), pon = () => seg.replaceChildren(...[['peque', 'Preguntas de niños'], ['adulto', 'Preguntas de adultos']].map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(nivel === v), onclick: () => { nivel = v; pon(); } }, t))); pon();
  const f = el('form', { onsubmit: ev => { ev.preventDefault(); if (!i.value.trim()) return i.focus(); entra({ id: 'local' + Date.now().toString(36), nombre: i.value, nivel, local: true }); d.close(); } }, el('h2', {}, 'Jugador sin móvil'), el('p', { style: 'margin-bottom:1rem;color:var(--gris)' }, 'Jugará con el ratón o el teclado de esta pantalla.'), i, seg, el('div.acc', {}, el('button.vid.luz', { type: 'submit' }, 'Añadir'), el('button', { type: 'button', onclick: () => d.close() }, 'Cancelar')));
  d.replaceChildren(f); d.showModal(); i.focus();
}
function pintaLista() {
  const s = $('#gente'); if (s) {
    s.replaceChildren(...(gente.length ? gente.map(g => el('li', {}, ficha(g.emb, [1, 1, 1, 1, 1, 1], 60), el('span', {}, g.nombre), el('small', {}, g.nivel === 'peque' ? 'niños' : 'adultos'), el('button', { type: 'button', 'aria-label': 'Quitar a ' + g.nombre, onclick: () => sale(g.id) }, '×'))) : [el('li.vacio', {}, 'Aún no ha entrado nadie')])); $('#empezar').disabled = !gente.length; s.classList.toggle('mu', gente.length > 6);
  }
  const l = $('#lista'); if (l && juego) { l.classList.toggle('dos', juego.e.jug.length > 6); l.replaceChildren(...juego.e.jug.map(j => el('li' + (j.id === juego.j.id ? '.ya' : ''), { 'data-id': j.id }, ficha(j.emb, j.q, 84), el('span', {}, j.nombre), gente.find(g => g.id === j.id)?.fuera ? el('small.off', {}, 'sin conexión') : el('small', {}, j.nivel === 'peque' ? 'niños' : 'adultos')))); }
}
function pintaPartida() { $('#fin')?.remove(); $('#panel').replaceChildren(el('div.turno', { id: 'turno' }, el('div', { id: 'dice' }), el('div', { id: 'hueco' })), el('ol.lista', { id: 'lista' })); pintaTurno(); pintaLista(); caraDado(juego.e.dado || 6); }
function pintaTurno() {
  const c = $('#dice'); if (!c || !juego) return; const e = juego.e, j = juego.j, q = quien(), sinMovil = gente.find(g => g.id === q?.id)?.local || !gente.some(g => g.id === q?.id);
  const que = { tirar: e.otra ? 'Vuelve a tirar' : sinMovil ? 'Pulsa el dado para tirar' : 'Tira el dado desde tu móvil', rodando: '¿Qué saldrá?', elegir: `Ha salido un ${e.dado}: elige casilla`, moviendo: 'Allá va…', color: e.final ? `${q.nombre} le elige el color` : 'Elige el color que quieras', pregunta: '', resultado: '' }[e.fase] ?? '';
  c.replaceChildren(el('p.de', {}, juego.lleno() ? 'Ya lo tiene todo: ¡al centro!' : 'Le toca a'), el('div.nom.g' + (j.nombre.length > 8 ? '.l' : ''), {}, j.nombre), el('p.que', {}, que)); $('#dado').classList.toggle('listo', e.fase === 'tirar'); escena.activa = j.id;
  document.querySelectorAll('#lista li').forEach(l => l.classList.toggle('ya', l.dataset.id === j.id));
}
function pintaColores() { quitaColores(); $('#lista').style.visibility = 'hidden'; document.body.append(el('div', { id: 'colores' }, CATS.map((c, k) => el('button.vid', { k, type: 'button', style: `animation-delay:${k * 60}ms`, onclick: () => orden('aqui', 'color', { k }) }, ico(c.id), c.nombre)))); }
function quitaColores() { $('#colores')?.remove(); const l = $('#lista'); if (l) l.style.visibility = ''; }
function pintaTarjeta() {
  $('#aviso')?.remove(); const e = juego.e, c = CATS[e.cat], j = juego.j, med = CASILLAS[j.pos].t === 'medallon' && !j.q[e.cat]; $('#tarjeta')?.remove();
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-100 -100 200 200'); for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + i * Math.PI / 30 + .012, b = a + Math.PI / 30 - .03, P = (r, t) => `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`, p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', `M${P(74, a)}L${P(97, a)}A97 97 0 0 1 ${P(97, b)}L${P(74, b)}z`); s.append(p); }
  const largas = e.p.op.some(o => o.length > 34);
  document.body.append(el('section', { id: 'tarjeta', k: e.cat },
    el('header', {}, ico(c.id), el('div', {}, el('div.g', {}, c.nombre), el('p', {}, `Responde ${j.nombre}`, e.final ? el('em', {}, ' y es la pregunta final') : med ? el('em', {}, ' y se juega el quesito') : '')), el('div', { id: 'reloj' }, s, el('b', {}, '60'))),
    el('h2' + (e.p.texto.length > 85 ? '.l' : ''), {}, e.p.texto),
    cfg.modo === 'opciones' ? el('div.ops' + (largas ? '.l' : ''), { id: 'ops' }, e.p.op.map((o, i) => el('button.vid', { type: 'button', onclick: () => orden('aqui', 'resp', { i }) }, el('u', {}, 'ABCD'[i]), o))) : pintaVoz(), el('footer')));
}
function pintaVoz() {
  const v = el('div.voz', { id: 'ops' }), hayJuez = juego.e.jug.some(j => j.id !== juego.j.id && !gente.find(g => g.id === j.id)?.local);
  const ver = () => v.replaceChildren(el('span.resp.g', {}, juego.e.p.op[juego.e.p.ok]), boton('Bien', () => orden('aqui', 'juzga', { ok: true }), 'bot vid', { k: 4 }), boton('Mal', () => orden('aqui', 'juzga', { ok: false }), 'bot vid', { k: 1 }));
  v.append(hayJuez ? el('span', {}, 'Contesta en voz alta. Los demás ven la respuesta en su móvil y dicen si está bien.') : el('span', {}, 'Contesta en voz alta y mira la respuesta.'), boton('Ver la respuesta', ver, 'bot vid', { k: 'n' })); return v;
}
function pintaReloj(s) { const r = $('#reloj'); if (!r) return; r.querySelector('b').textContent = s; r.classList.toggle('ay', s <= 10); r.querySelectorAll('path').forEach((p, i) => p.classList.toggle('no', i < 60 - s)); }
function pintaResultado() {
  const e = juego.e, r = e.res, t = $('#tarjeta'); if (!t) return; const ops = [...t.querySelectorAll('.ops button')]; ops.forEach((b, i) => { b.disabled = true; b.classList.add(i === e.p.ok ? 'si' : i === r.elegida ? 'no' : 'fu'); });
  if (!ops.length) $('#ops').replaceChildren(el('span.resp.g', {}, e.p.op[e.p.ok]));
  const f = t.querySelector('footer'); f.className = r.ok ? 'ok' : 'ko';
  f.replaceChildren(el('span.g', {}, r.ok ? '¡Correcta!' : r.tiempo ? '¡Se acabó el tiempo!' : 'No era esa'), el('span', {}, r.ok ? e.gana ? '' : r.quesito ? 'Y se lleva el quesito' : 'Vuelve a tirar' : e.jug.length > 1 ? `Turno para ${e.jug[(e.turno + 1) % e.jug.length].nombre}` : ''), r.quesito ? '' : boton('Seguir', () => orden('aqui', 'sigue'), 'bot vid luz'));
}
async function cierraTarjeta() { $('#escena').style.transform = ''; const t = $('#tarjeta'); if (t) { t.classList.add('fuera'); await espera(330); t.remove(); } }
async function premio() {
  const k = CASILLAS[juego.j.pos].c, c = CATS[k], j = juego.j, s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '-60 -60 120 120');
  s.innerHTML = `<defs><linearGradient id="vq" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${c.claro}"/><stop offset=".45" stop-color="${c.vidrio}"/><stop offset="1" stop-color="${c.oscuro}"/></linearGradient></defs><path d="M-24 34L-41-33A53 53 0 0 1 41-33L24 34A38 38 0 0 0-24 34z" fill="url(#vq)" stroke="#0d0b0a" stroke-width="6" stroke-linejoin="round"/><path d="M-24 34L-41-33A53 53 0 0 1 41-33L24 34A38 38 0 0 0-24 34z" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/><path d="M-30-34L-12-40L-6 22L-16 24z" fill="#fff" opacity=".28"/><g transform="translate(-16-22) scale(1.35)" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONOS[c.id]}"/></g>`;
  const caja = el('div', { id: 'premio', k }, s, el('p.g', {}, `¡Quesito de ${c.nombre} para ${j.nombre}!`)); document.body.append(caja); suena.quesito(); escena.brilla(escena.cx, escena.cy, k, 2200, 2.2); escena.estalla(escena.cx, escena.cy, k, 170, 1.5);
  const D = 1700 * RAPIDO; await s.animate([{ transform: 'scale(0) rotate(-200deg)' }, { transform: 'scale(1.15) rotate(12deg)', offset: .4 }, { transform: 'scale(1) rotate(0)', offset: .55 }, { transform: 'scale(1.04) rotate(-3deg)' }], { duration: D, easing: 'ease-out', fill: 'forwards' }).finished;
  const d = document.querySelector(`#lista li[data-id="${CSS.escape(j.id)}"] canvas`)?.getBoundingClientRect(); caja.querySelector('p').animate({ opacity: 0 }, { duration: 250, fill: 'forwards' });
  if (d) await caja.animate([{ transform: 'none' }, { transform: `translate(${d.left + d.width / 2 - escena.cx}px,${d.top + d.height / 2 - escena.cy}px) scale(.12) rotate(360deg)` }], { duration: 700 * RAPIDO, easing: 'cubic-bezier(.6,-.2,.7,1)', fill: 'forwards' }).finished;
  caja.remove(); pintaLista(); escena.ponFichas(juego.e.jug, j.id); if (d) { escena.brilla(d.left + d.width / 2, d.top + d.height / 2, k, 700, .5); escena.estalla(d.left + d.width / 2, d.top + d.height / 2, k, 40, .6); } if (juego.e.res?.completa) { aviso('¡Rosetón completo!'); await espera(900); }
}
function pintaFin() {
  const e = juego.e, g = e.jug.find(j => j.id === e.gana) || e.jug[0], cu = j => j.q.reduce((a, b) => a + b, 0), or = [...e.jug].sort((a, b) => (b === g) - (a === g) || cu(b) - cu(a) || b.bien - a.bien); $('#fin')?.remove();
  document.body.append(el('section', { id: 'fin' }, el('div.gana', {}, ficha(g.emb, [1, 1, 1, 1, 1, 1], 260), el('div', {}, el('p.sub', {}, 'Ha ganado'), el('div.nom.g' + (g.nombre.length > 8 ? '.l' : ''), {}, g.nombre))), el('table', {}, el('thead', {}, el('tr', {}, ['Jugador', 'Quesitos', 'Aciertos', 'Fallos'].map(t => el('th', {}, t)))), el('tbody', {}, or.map(j => el('tr', {}, [j.nombre, cu(j), j.bien, j.mal].map(t => el('td', {}, String(t))))))), el('div.pie', { style: 'margin-top:auto' }, boton('Jugar otra', nuevaPartida, 'bot vid luz gr'))));
}
function aviso(t) { $('#aviso')?.remove(); const a = el('div.g', { id: 'aviso', role: 'status' }, t); document.body.append(a); setTimeout(() => a.remove(), 1800); }

// ---------- menú, ratón y teclado ----------
function pintaMenu() { $('#menu').replaceChildren(el('button', { type: 'button', onclick: completa }, 'Pantalla completa'), el('button', { type: 'button', onclick: () => { silencio(!callado()); if (callado()) calla(); pintaMenu(); } }, callado() ? 'Activar sonido' : 'Quitar sonido'), el('button', { type: 'button', onclick: opciones }, 'Opciones')); }
const completa = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
function opciones() {
  const d = $('#dialogo'), x = fn => () => { d.close(); fn(); }; d.replaceChildren(el('h2', {}, 'Opciones'), sala && el('p', { style: 'margin-bottom:1.2rem' }, 'Código de la sala: ', el('b', {}, sala), '. Se puede entrar con la partida empezada.'), ...(juego ? juego.e.jug.map(j => el('div.fil', {}, el('span', {}, j.nombre), juego.e.jug.length > 1 && el('button', { type: 'button', onclick: x(() => sale(j.id)) }, 'Quitar'))) : []),
    el('div.acc', {}, juego && fase === 'juego' && [el('button', { type: 'button', onclick: x(() => pausa(true)) }, 'Pausar'), el('button', { type: 'button', onclick: x(() => { juego.saltar(); retoma(); }) }, 'Saltar turno'), el('button', { type: 'button', onclick: x(nuevoLocal) }, 'Añadir jugador sin móvil'), el('button', { type: 'button', onclick: x(nuevaPartida) }, 'Terminar la partida')], el('button.vid.luz', { type: 'button', onclick: () => d.close() }, 'Cerrar'))); d.showModal();
}
addEventListener('pointermove', ev => { if (juego?.e.fase === 'elegir') { const c = escena.casillaEn(ev.clientX, ev.clientY); document.body.style.cursor = c != null ? 'pointer' : ''; if (c != null && c !== juego.e.sel) orden('aqui', 'marca', { c }); } else document.body.style.cursor = ''; });
$('#escena').addEventListener('click', ev => { despierta(); if (juego?.e.fase === 'elegir') { const c = escena.casillaEn(ev.clientX, ev.clientY); if (c != null) orden('aqui', 'mueve', { c }); } });
addEventListener('keydown', ev => {
  if (ev.target.matches('input') || $('#dialogo').open || ev.ctrlKey || ev.metaKey) return; const k = ev.key.toLowerCase(), e = juego?.e;
  if (k === 'f') completa(); else if (k === 'p') pausa(); else if (pausado) return;
  else if (e?.fase === 'tirar' && k === ' ') { ev.preventDefault(); orden('aqui', 'tira'); } else if (e?.fase === 'elegir' && +k && e.destinos[k - 1]) orden('aqui', 'mueve', { c: e.destinos[k - 1].casilla });
  else if (e?.fase === 'pregunta' && 'abcd'.includes(k) && k.length === 1) orden('aqui', 'resp', { i: 'abcd'.indexOf(k) }); else if (e?.fase === 'resultado' && k === ' ') { ev.preventDefault(); if (!e.res.quesito) siguiente(); }
});
pintaMenu(); pintaPortada(); globalThis.__juego = () => juego; document.title = 'Rosetón';
