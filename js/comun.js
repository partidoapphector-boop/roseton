// Piezas pequeñas que usan la pantalla y el mando.
import { ICONOS, EMBLEMAS } from './tablero.js';
import { pintaFicha } from './vidriera.js';
export const $ = s => document.querySelector(s);
export function el(tag, p = {}, ...h) {   // crea un elemento; los textos entran siempre como texto, nunca como código
  const [t, ...c] = tag.split('.'), n = document.createElement(t || 'div'); if (c.length) n.className = c.join(' ');
  for (const [k, v] of Object.entries(p)) { if (v == null || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'k') n.dataset.k = v; else if (k === 'style') n.style.cssText = v; else if (v === true) n.setAttribute(k, ''); else n.setAttribute(k, v); }
  n.append(...h.flat().filter(x => x != null && x !== false)); return n;
}
export function ico(id, relleno = false) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', relleno ? 'i r' : 'i'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', relleno ? EMBLEMAS[id][1] : ICONOS[id]); if (relleno) p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s;
}
export function ficha(emb, q, px = 110) { const c = pintaFicha(px * Math.min(2, devicePixelRatio || 1), emb, q); c.setAttribute('aria-hidden', 'true'); return c; }
export const guarda = (k, v) => { try { localStorage.setItem('roseton.' + k, JSON.stringify(v)); } catch { /* sin almacenamiento se juega igual */ } };
export const lee_ = (k, d = null) => { try { return JSON.parse(localStorage.getItem('roseton.' + k)) ?? d; } catch { return d; } };
let bloqueo; export async function despiertaPantalla() { const pide = async () => { try { bloqueo = await navigator.wakeLock?.request('screen'); } catch { /* no disponible */ } }; await pide(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (!bloqueo || bloqueo.released)) pide(); }); }
export const limpia = (s, n = 14) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
