// El mando: recibe el estado de la pantalla y manda órdenes. No decide nada por su cuenta.
import { CATS, CASILLAS, EMBLEMAS, trazo } from './tablero.js';
import { Red } from './red.js';
import { pintaVidriera, pintaFicha, silueta, lienzo } from './vidriera.js';
import { $, el, ico, ficha, guarda, lee_, despiertaPantalla, limpia } from './comun.js';

const par = new URLSearchParams(location.search), prueba = par.get('yo');
const id = prueba || (() => { let i = lee_('id'); if (!i) guarda('id', i = 'm' + Math.random().toString(36).slice(2, 12)); return i; })();
let perfil = prueba ? { nombre: '', emb: null, nivel: 'adulto' } : lee_('perfil', { nombre: '', emb: null, nivel: 'adulto' });
let sala = (par.get('s') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4), red, e = null, editando = false, pend = null, num = Date.now() % 1e10, clave = '', finT = 0, sel = null, ultimo = 0;
const vibra = p => { try { navigator.vibrate?.(p); } catch { /* sin vibración */ } };
const boton = (t, fn, cls = 'bot.vid.luz', p = {}) => el('button.' + cls, { type: 'button', onclick: fn, ...p }, t);
const yo = () => e?.jug.find(j => j.id === id), nom = i => e.jug.find(j => j.id === i)?.n ?? '';

// ---------- órdenes ----------
function manda(t, d = {}) { const m = { id, n: ++num, t, ...d }; pend = { m, v: 0 }; red.envia(m); }
setInterval(() => { if (pend && red) { if (pend.v++ > 9) pend = null; else red.envia(pend.m); } }, 1300);
setInterval(() => { if (red) red.envia({ id, t: 'hola', pide: !e || Date.now() - ultimo > 9000 }); }, 5000);
function recibe(s) {
  if (!s || !Array.isArray(s.jug)) return; ultimo = Date.now(); if (e && s.b === e.b && s.v <= e.v) return; const antes = e; e = s;
  if (pend && s.a?.[id] === pend.m.n) pend = null; if (s.tl != null) finT = performance.now() + s.tl;
  if (s.f === 'tirar' && s.t === id && (antes?.f !== 'tirar' || antes.t !== id)) vibra([90, 60, 140]); if (s.f === 'resultado' && antes?.f !== 'resultado' && s.t === id) vibra(s.res.ok ? [60, 40, 60, 40, 160] : 320);
  if (s.f === 'color' && s.elige === id && antes?.f !== 'color') vibra(120); pinta();
}
setInterval(() => { const mal = red && e && Date.now() - ultimo > 13000; $('#red').hidden = !mal; if (mal) { $('#red').textContent = 'Sin señal de la pantalla. Reconectando…'; if (Date.now() - ultimo > 20000 && Date.now() % 12000 < 1000) red.reanima(true); } }, 1000);

// ---------- entrar ----------
function pideCodigo(msg) {
  const i = el('input.cod', { maxlength: 4, autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', id: 'cod', 'aria-label': 'Código de la sala', oninput: () => { i.value = i.value.toUpperCase().replace(/[^A-Z]/g, ''); } });
  $('#cuerpo').replaceChildren(el('form.medio', { onsubmit: v => { v.preventDefault(); if (i.value.length === 4) { sala = i.value; conecta(); } else i.focus(); } }, el('h1.g', {}, 'Rosetón'), el('p.p', {}, msg || 'Escribe las cuatro letras que salen en la pantalla.'), i, el('button.bot.vid.luz', { type: 'submit' }, 'Entrar'), el('a.enl', { href: './' }, 'Quiero abrir el juego en esta pantalla')));
}
function conecta() {
  e = null; clave = ''; red?.cierra(); red = new Red({ sala, pantalla: false, recibe, estado: () => { if (!e) red?.envia({ id, t: 'hola', pide: true }); }, vias: par.get('vias')?.split(',') });
  $('#cuerpo').replaceChildren(el('div.medio', {}, el('h1.g', {}, 'Rosetón'), el('p.p', { id: 'busca' }, 'Buscando la pantalla…'), boton('Cambiar el código', () => { red.cierra(); red = null; pideCodigo(); }, 'enl')));
  let n = 0; const iv = setInterval(() => { if (e || !red) return clearInterval(iv); red.envia({ id, t: 'hola', pide: true }); if (++n === 9 && $('#busca')) $('#busca').textContent = `No encuentro la sala ${sala}. Mira que el juego siga abierto en la pantalla y que el código sea ese. Sigo probando.`; }, 1500);
}
function formulario() {
  const usados = new Set(e.jug.filter(j => j.id !== id).map(j => j.e)), libres = Object.keys(EMBLEMAS).filter(k => !usados.has(k)); if (!libres.includes(perfil.emb)) perfil.emb = libres[0];
  const i = el('input', { maxlength: 14, id: 'nombre', autocomplete: 'off', placeholder: 'Tu nombre', value: perfil.nombre || null, oninput: () => { perfil.nombre = i.value; } });
  const emb = el('div.emb', { role: 'group', 'aria-label': 'Tu ficha' }), niv = el('div.niv', { role: 'group', 'aria-label': 'Tus preguntas' });
  const p1 = () => emb.replaceChildren(...Object.entries(EMBLEMAS).map(([k, [t]]) => el('button', { type: 'button', 'aria-label': t, 'aria-pressed': String(perfil.emb === k), disabled: usados.has(k), onclick: () => { perfil.emb = k; p1(); } }, ico(k, true))));
  const p2 = () => niv.replaceChildren(...[['peque', 'Preguntas de niños', 4], ['adulto', 'Preguntas de adultos', 3]].map(([v, t, k]) => el('button.vid', { type: 'button', k, 'aria-pressed': String(perfil.nivel === v), onclick: () => { perfil.nivel = v; p2(); } }, t))); p1(); p2();
  $('#cuerpo').replaceChildren(el('h2', {}, editando ? 'Tus datos' : 'Entra en la partida'), el('label', {}, 'Nombre', i), el('div.campo', {}, 'Tu ficha', emb), el('div.campo', {}, 'Tus preguntas', niv),
    boton(editando ? 'Guardar' : 'Entrar', () => { const n = limpia(i.value); if (!n) return i.focus(); perfil.nombre = n; if (!prueba) guarda('perfil', perfil); editando = false; manda('entra', { nombre: n, emb: perfil.emb, nivel: perfil.nivel }); despiertaPantalla(); vibra(40); clave = ''; $('#cuerpo').replaceChildren(el('div.medio', {}, el('p.p', {}, 'Entrando…'))); }, 'bot.vid.luz', { style: 'margin-top:auto' }));
}

// ---------- pantallas de juego ----------
const PUNTOS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const dado = (n, cls = '', p = {}) => el('button.dado' + cls, { type: 'button', 'aria-label': 'Tirar el dado', ...p }, PUNTOS[n].map(k => el('i', { style: `grid-area:${Math.ceil(k / 3)}/${(k - 1) % 3 + 1}` })));
const centro = (...h) => $('#cuerpo').replaceChildren(el('div.medio', {}, ...h));
function pinta() {
  if (editando && yo()) return; const j = yo(), mia = e.t === id;
  // Solo se repinta cuando cambia algo que se ve, para no cortar un toque a medias.
  const k = !j ? 'form' + e.jug.map(x => x.id + x.e) : JSON.stringify([e.f, e.t, e.jug.map(x => [x.id, x.n, x.e, x.q]), e.d, e.p?.x, e.elige, e.res, e.pausa, e.otra, e.f === 'elegir' && e.des]);
  if (k === clave) { if (e.f === 'elegir' && mia && e.sel != null && e.sel !== sel && !pend) { sel = e.sel; marca(); } return; } clave = k;
  const kc = e.c != null && ['pregunta', 'resultado'].includes(e.f) ? e.c : ''; if (kc === '') delete document.body.dataset.k; else document.body.dataset.k = kc;
  if (!j) { $('#yo').replaceChildren(); if (document.activeElement?.id === 'nombre') { clave = ''; return; } return formulario(); }
  $('#yo').replaceChildren(ficha(j.e, (j.q || '111111').split('').map(Number), 60), el('span', {}, j.n), el('small', {}, e.f === 'sala' ? 'Sala ' + sala : `${(j.q || '').replace(/0/g, '').length} de ${e.cfg.meta} quesitos`));
  if (e.pausa) return centro(el('h2.g', {}, 'En pausa'), el('p.p', {}, 'Se reanuda desde la pantalla.'));
  const F = { sala: pSala, tirar: pTirar, rodando: pTirar, elegir: pElegir, moviendo: pMira, color: pColor, pregunta: pPregunta, resultado: pResultado, fin: pFin }; (F[e.f] || pMira)(j, mia); scrollTo(0, 0);
}
function pSala(j) {
  $('#cuerpo').replaceChildren(el('div.medio.grande', {}, ficha(j.e, [1, 1, 1, 1, 1, 1], 180), el('h2', {}, `Ya estás dentro, ${j.n}`), el('p.p', {}, 'Cuando estéis todos, cualquiera puede empezar.'), el('ul.gente', {}, e.jug.filter(x => x.id !== id).map(x => el('li', {}, ficha(x.e, [1, 1, 1, 1, 1, 1], 44), x.n)))),
    boton(e.jug.length > 1 ? 'Empezar la partida' : 'Empezar yo solo', ev => { ev.currentTarget.disabled = true; manda('empieza'); }), boton('Cambiar mi nombre, ficha o preguntas', () => { editando = true; formulario(); }, 'enl'));
}
function pTirar(j, mia) {
  if (!mia) return pMira(); if (e.f === 'rodando') return centro(dado(5, '.va'), el('p.p', {}, 'Mira la pantalla'));
  const d = dado(5, '', { onclick: () => { d.classList.add('va'); vibra([30, 30, 30, 30, 60]); manda('tira'); } }); centro(el('h2.g', {}, e.otra ? '¡Tira otra vez!' : 'Te toca'), d, el('p.p', {}, 'Toca el dado para tirar'));
}
let mapa, capa;
function pElegir(j, mia) {
  if (!mia) return pMira(); sel = e.sel;
  const w = Math.min(innerWidth - 32, innerHeight * .46, 430) * Math.min(3, devicePixelRatio || 1); if (!mapa || Math.abs(mapa.width - w) > 2) mapa = pintaVidriera(Math.round(w), { textos: false }); capa = lienzo(mapa.width);
  const caja = el('div.mapa', { onclick: v => { const b = caja.getBoundingClientRect(), x = ((v.clientX - b.left) / b.width - .5) * 2.22, y = ((v.clientY - b.top) / b.height - .5) * 2.22; let m = null, d = .3; for (const [i] of e.des) { const q = Math.hypot(CASILLAS[i].x - x, CASILLAS[i].y - y); if (q < d) { d = q; m = i; } } if (m != null) elige(m); } }, mapa, capa);
  $('#cuerpo').replaceChildren(caja, el('div.des', {}, e.des.map(([i, t, c], n) => el('button.vid', { type: 'button', k: c ?? 'n', 'data-i': i, onclick: () => elige(i) }, el('b', {}, String(n + 1)), el('span', {}, t === 'otra' ? 'Tira otra vez' : t === 'centro' ? 'Al centro' : CATS[c].nombre, t === 'medallon' && el('em', {}, j.q[c] === '1' ? 'Medallón (ya lo tienes)' : 'Con quesito'), t === 'centro' && el('em', {}, j.q.replace(/0/g, '').length >= e.cfg.meta ? 'Pregunta final' : 'Eliges color'))))),
    el('div.fijo-abajo', {}, boton('', v => { v.currentTarget.disabled = true; vibra(40); manda('mueve', { c: sel }); }, 'bot.vid.luz', { id: 'mover' }))); marca();
}
function elige(i) { sel = i; vibra(15); manda('marca', { c: i }); marca(); }
function marca() {
  const m = $('#mover'); if (!m) return; m.disabled = sel == null; m.textContent = sel == null ? `Has sacado un ${e.d}: elige casilla` : `Mover a la casilla ${e.des.findIndex(d => d[0] === sel) + 1}`;
  document.querySelectorAll('.des button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.i === sel)));
  const W = capa.width, x = capa.getContext('2d'), R = W / 2.22; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, W); x.setTransform(R, 0, 0, R, W / 2, W / 2); silueta(x, .036); x.fillStyle = 'rgba(9,7,10,.72)'; x.fill();
  for (const [i] of e.des) { const c = CASILLAS[i]; x.save(); trazo(x, c); x.clip(); x.drawImage(mapa, -1.11, -1.11, 2.22, 2.22); x.restore(); trazo(x, c); x.lineWidth = i === sel ? .035 : .018; x.strokeStyle = '#fff'; x.stroke(); }
  e.des.forEach(([i], n) => { const c = CASILLAS[i], r = i === sel ? .062 : .048; x.beginPath(); x.arc(c.x, c.y, r, 0, 7); x.fillStyle = i === sel ? '#fff' : '#f4ead8'; x.fill(); x.lineWidth = .013; x.strokeStyle = '#0d0b0a'; x.stroke(); x.save(); x.setTransform(1, 0, 0, 1, W / 2 + c.x * R, W / 2 + c.y * R); x.fillStyle = '#1b1613'; x.font = `800 ${r * 1.5 * R}px "Alegreya Sans"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n + 1, 0, r * .08 * R); x.restore(); });
  const j = yo(), c = CASILLAS[j.p], f = pintaFicha(R * .26, j.e, j.q.split('').map(Number)); x.drawImage(f, c.x - .13, c.y - .13, .26, .26);
}
function pMira() { const n = nom(e.t), m = { tirar: `Le toca a ${n}`, rodando: `${n} está tirando`, elegir: `${n} ha sacado un ${e.d}`, moviendo: `${n} mueve su ficha`, color: `${nom(e.elige)} elige color` }[e.f] || 'Mira la pantalla'; const t = e.jug.find(j => j.id === e.t); centro(el('div.grande', {}, t && ficha(t.e, t.q.split('').map(Number), 180)), el('h2', {}, m), e.t !== id && ['tirar', 'elegir'].includes(e.f) && el('p.p', {}, 'Los demás, a mirar la pantalla')); }
function pColor(j) {
  if (e.elige !== id) return pMira(); $('#cuerpo').replaceChildren(el('h2', {}, e.final ? `Elige el color de la pregunta final de ${nom(e.t)}` : 'Elige color'), el('div.col', {}, CATS.map((c, k) => el('button.vid', { type: 'button', k, onclick: v => { document.querySelectorAll('.col button').forEach(b => { b.disabled = true; b.style.opacity = b === v.currentTarget ? 1 : .3; }); vibra(30); manda('color', { k }); } }, ico(c.id), c.nombre))));
}
const cab = () => el('div.cab', {}, ico(CATS[e.c].id), el('div.g', {}, CATS[e.c].nombre), el('b', { id: 'seg' }));
function pPregunta(j, mia) {
  const c = $('#cuerpo'), barra = el('div.barra', {}, el('i', { id: 'barra' })), preg = el('p.preg' + (e.p.x.length > 90 ? '.l' : ''), {}, e.p.x);
  if (e.p.o && mia) c.replaceChildren(cab(), barra, preg, el('div.ops', {}, e.p.o.map((o, i) => el('button.vid', { type: 'button', onclick: v => { if (document.querySelector('.ops .el')) return; v.currentTarget.classList.add('el'); vibra(30); manda('resp', { i }); } }, el('u', {}, 'ABCD'[i]), o))));
  else if (e.p.o || mia) c.replaceChildren(cab(), barra, preg, el('p.p', { style: 'margin:auto 0' }, mia ? 'Contesta en voz alta. Los demás dirán si está bien.' : `Responde ${nom(e.t)}`));
  else c.replaceChildren(cab(), barra, preg, el('p.p', { style: 'margin-top:auto' }, `La respuesta es (que no la vea ${nom(e.t)}):`), el('div.resp.g', {}, e.p.r), el('div.juicio', {}, boton('Bien', () => { vibra(30); manda('juzga', { ok: true }); }, 'bot.vid', { k: 4 }), boton('Mal', () => { vibra(30); manda('juzga', { ok: false }); }, 'bot.vid', { k: 1 })));
  tic();
}
function pResultado(j, mia) {
  const r = e.res, t = r.ok ? '¡Correcta!' : r.tiempo ? 'Se acabó el tiempo' : 'No era esa'; centro(el('h2.g', { style: 'font-size:3.4rem' }, mia ? t : r.ok ? `${nom(e.t)} acierta` : `${nom(e.t)} falla`), !r.ok && el('p.p', {}, 'La respuesta era'), !r.ok && el('div.resp.g', {}, e.p.r), r.quesito && el('p.p', { style: 'color:var(--sol);font-weight:700' }, `Quesito de ${CATS[e.c].nombre}`), r.ok && !e.gana && mia && el('p.p', {}, 'Ahora vuelves a tirar'), mia && !r.quesito && boton('Seguir', v => { v.currentTarget.disabled = true; manda('sigue'); }));
}
function pFin(j) { const g = e.jug.find(x => x.id === e.gana); centro(el('div.grande', {}, g && ficha(g.e, g.q.split('').map(Number), 180)), el('h2.g', { style: 'font-size:3.4rem' }, e.gana === id ? '¡Has ganado!' : `Ha ganado ${g?.n ?? ''}`), boton('Jugar otra', v => { v.currentTarget.disabled = true; manda('otra'); })); }
function tic() { const s = $('#seg'); if (!s || !e) return; const q = Math.max(0, finT - performance.now()); if (e.tl == null) { s.textContent = '60'; return; } s.textContent = Math.ceil(q / 1000); s.className = q < 10000 ? 'ay' : ''; $('#barra').style.transform = `scaleX(${q / 60000})`; }
setInterval(() => { if (e?.f === 'pregunta' && !e.pausa) tic(); }, 200);
globalThis.__e = () => e;
document.fonts.load('800 20px "Alegreya Sans"').catch(() => {}); sala.length === 4 ? conecta() : pideCodigo();
