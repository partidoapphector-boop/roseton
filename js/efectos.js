// Capa animada sobre la vidriera: casillas iluminadas, fichas, esquirlas de vidrio y rayos de luz.
import { CASILLAS, CATS, trazo } from './tablero.js';
import { lienzo, pintaVidriera, pintaMuro, pintaFicha, silueta, mezcla } from './vidriera.js';
const TAU = Math.PI * 2, quieto = matchMedia('(prefers-reduced-motion: reduce)');
const suave = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

export class Escena {
  constructor({ muro, vid, fx }) {
    Object.assign(this, { muro, vid, fx, x: fx.getContext('2d'), fichas: new Map(), esquirlas: [], destinos: [], sel: null, sombra: 0, sombraA: 0, destello: null, fiesta: 0, sprites: {}, tope: 2, lento: 0, activa: null });
    this.motas = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), z: .3 + Math.random() * .7, f: Math.random() * 9 }));
    this.halo = {}; addEventListener('resize', () => { clearTimeout(this.tr); this.tr = setTimeout(() => this.mide(), 160); });
    this.mide(); let ant = performance.now(); const bucle = t => { const d = Math.min(64, t - ant); ant = t; this.#calidad(d); this.pinta(t, d); requestAnimationFrame(bucle); }; requestAnimationFrame(bucle);
  }
  mide() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, this.tope, Math.sqrt(8.3e6 / (w * h)));
    const ancha = w / h > 1.15, lado = ancha ? Math.min(h, w * .6) : Math.min(w, h * .56);
    this.w = w; this.h = h; this.dpr = dpr; this.lado = lado; this.cx = ancha ? Math.max(lado / 2, w * .3) : w / 2; this.cy = ancha ? h / 2 : lado / 2; this.R = lado / 2 / 1.11;
    const r = document.documentElement.style; r.setProperty('--lado', lado + 'px'); r.setProperty('--panel', (ancha ? this.cx + lado / 2 : 0) + 'px'); r.setProperty('--cx', this.cx + 'px'); r.setProperty('--cy', this.cy + 'px');
    const pon = (c, d, l, t, cw, ch) => { c.width = d.width; c.height = d.height; c.getContext('2d').drawImage(d, 0, 0); Object.assign(c.style, { left: l + 'px', top: t + 'px', width: cw + 'px', height: ch + 'px' }); };
    pon(this.muro, pintaMuro(w * dpr, h * dpr, this.cx * dpr, this.cy * dpr, this.R * dpr), 0, 0, w, h);
    pon(this.vid, pintaVidriera(Math.round(lado * dpr)), this.cx - lado / 2, this.cy - lado / 2, lado, lado);
    this.fx.width = w * dpr; this.fx.height = h * dpr; this.sprites = {}; this.alMedir?.();
  }
  #calidad(d) {   // si el equipo va justo, baja la resolución de la capa animada
    this.lento = this.lento * .97 + d * .03; this.cuadros = (this.cuadros || 0) + 1;
    if (this.cuadros > 240 && this.lento > 30 && this.dpr > 1 && !this.bajado) { this.bajado = true; this.fx.width = this.w; this.fx.height = this.h; this.dprFx = 1; this.sprites = {}; }
  }
  punto(i) { const c = CASILLAS[i]; return { x: this.cx + c.x * this.R, y: this.cy + c.y * this.R }; }
  casillaEn(px, py) { let m = null, d = .1; for (const i of this.destinos) { const c = CASILLAS[i.casilla], q = Math.hypot((px - this.cx) / this.R - c.x, (py - this.cy) / this.R - c.y); if (q < d) { d = q; m = i.casilla; } } return m; }
  ponFichas(jug, activa) {
    this.activa = activa; const vistos = new Set();
    for (const j of jug) { vistos.add(j.id); let f = this.fichas.get(j.id); if (!f) this.fichas.set(j.id, f = { x: 0, y: 0, pos: j.pos, sale: performance.now() }); f.emb = j.emb; f.q = j.q; f.id = j.id; if (!f.anda) { f.pos = j.pos; } }
    for (const id of this.fichas.keys()) if (!vistos.has(id)) this.fichas.delete(id);
  }
  mueve(id, camino, paso) {
    const f = this.fichas.get(id), T = quieto.matches ? 120 : 270;
    return new Promise(ok => { f.anda = { camino, t0: performance.now(), T, i: 0, paso, ok }; });
  }
  estalla(px, py, k, n = 90, fuerza = 1) {
    if (quieto.matches) n = 12;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (.15 + Math.random() ** 1.6 * 1.15) * this.R * fuerza, col = k == null ? CATS[i % 6] : CATS[k]; this.esquirlas.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - this.R * .25, g: Math.random() * TAU, vg: (Math.random() - .5) * 11, t: 0, d: 1 + Math.random() * 1.4, s: this.R * (.012 + Math.random() * .036), c: Math.random() < .35 ? col.claro : col.vidrio, f: [Math.random(), Math.random(), Math.random()] }); }
  }
  brilla(px, py, k, dura = 900, r = 1.1) { this.destello = { x: px, y: py, k, t0: performance.now(), dura, r }; }
  #luz(k) {
    return this.halo[k] ||= (() => { const c = lienzo(256), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128), col = k === 'b' ? '#ffe9bd' : CATS[k].vidrio, q = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)); g.addColorStop(0, `rgba(${q},1)`); g.addColorStop(.25, `rgba(${q},.5)`); g.addColorStop(1, `rgba(${q},0)`); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return c; })();
  }
  #rayos() {
    return this.haz ||= (() => { const c = lienzo(768), x = c.getContext('2d'); x.translate(384, 384); for (let i = 0; i < 30; i++) { const a = i * TAU / 30 + Math.random() * .1, an = .02 + Math.random() * .07, q = [1, 3, 5].map(j => parseInt(CATS[i % 6].claro.slice(j, j + 2), 16)), g = x.createRadialGradient(0, 0, 90, 0, 0, 384); g.addColorStop(0, `rgba(${q},.55)`); g.addColorStop(1, `rgba(${q},0)`); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 384, a - an, a + an); x.fill(); } return c; })();
  }
  pinta(t, dt) {
    const { x, R } = this, e = this.fx.width / this.w; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.fx.width, this.fx.height); x.setTransform(e, 0, 0, e, 0, 0);
    const calma = quieto.matches;
    this.sombra += (this.sombraA - this.sombra) * Math.min(1, dt / 160);

    // Luz que se pasea despacio por el cristal
    x.globalCompositeOperation = 'lighter';
    if (!calma) { const a = t / 9000; x.globalAlpha = .15 * (1 - this.sombra); const s = R * 1.5; x.drawImage(this.#luz('b'), this.cx + Math.cos(a) * R * .5 - s / 2, this.cy + Math.sin(a * 1.3) * R * .5 - s / 2, s, s); }
    if (this.fiesta > 0 || !calma) { x.save(); x.translate(this.cx, this.cy); x.rotate(t / 26000); x.globalAlpha = (.09 + this.fiesta * .4) * (1 - this.sombra * .8); const s = R * (3.1 + this.fiesta); x.drawImage(this.#rayos(), -s / 2, -s / 2, s, s); x.restore(); }

    // Sombra sobre todo el tablero salvo las casillas a las que se puede ir
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    if (this.sombra > .01) {
      x.save(); x.translate(this.cx, this.cy); x.scale(R, R); silueta(x, .036); x.fillStyle = `rgba(9,7,10,${this.sombra * .68})`; x.fill(); x.restore();
      const rec = this.vid, d = rec.width / this.lado;
      for (const o of this.destinos) {
        const c = CASILLAS[o.casilla], sel = o.casilla === this.sel, la = calma ? .6 : .5 + .5 * Math.sin(t / 300 + c.i), px = this.cx + c.x * R, py = this.cy + c.y * R, m = R * .125;
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = sel ? .95 : .35 + .3 * la; const s = R * (sel ? .62 : .4); x.drawImage(this.#luz(c.c ?? 'b'), px - s / 2, py - s / 2, s, s);
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.save(); x.translate(this.cx, this.cy); x.scale(R, R); trazo(x, c); x.save(); x.clip(); x.drawImage(rec, (c.x * R + this.lado / 2 - m) * d, (c.y * R + this.lado / 2 - m) * d, m * 2 * d, m * 2 * d, c.x - m / R, c.y - m / R, m * 2 / R, m * 2 / R); x.restore();
        trazo(x, c); x.lineWidth = sel ? .022 : .013; x.strokeStyle = sel ? '#fff' : `rgba(255,250,235,${.55 + .4 * la})`; x.stroke(); x.restore();
      }
      if (this.sel != null) { const o = this.destinos.find(z => z.casilla === this.sel); if (o) { x.fillStyle = '#fffaf0'; for (let i = 1; i < o.camino.length; i++) { const a = this.punto(o.camino[i - 1]), b = this.punto(o.camino[i]); for (const u of [.33, .66]) { x.globalAlpha = calma ? .8 : .35 + .65 * (Math.sin(t / 130 - i * 1.4 - u * 2) * .5 + .5); x.beginPath(); x.arc(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, R * .009, 0, TAU); x.fill(); } } x.globalAlpha = 1; } }
      // Números de los destinos, iguales que en el móvil
      this.destinos.forEach((o, i) => { const c = CASILLAS[o.casilla], q = Math.hypot(c.x, c.y) || 1, des = c.t === 'medallon' ? .15 : .118, a = Math.atan2(c.y, c.x), lado = c.f === 'rect' ? a + Math.PI / 2 : c.t === 'centro' ? -Math.PI / 2 : a, px = this.cx + (c.x + Math.cos(lado) * (c.t === 'centro' ? .1 : des)) * R, py = this.cy + (c.y + Math.sin(lado) * (c.t === 'centro' ? .1 : des)) * R, r = R * .037; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fillStyle = o.casilla === this.sel ? '#fff' : '#f4ead8'; x.fill(); x.lineWidth = r * .18; x.strokeStyle = '#0d0b0a'; x.stroke(); x.fillStyle = '#1b1613'; x.font = `800 ${r * 1.45}px "Alegreya Sans"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, px, py + r * .06); });
    }

    // Fichas
    const grupos = {}; for (const f of this.fichas.values()) if (!f.anda) (grupos[f.pos] ||= []).push(f);
    for (const g of Object.values(grupos)) g.forEach((f, i) => { const c = CASILLAS[f.pos], n = g.length, r = n < 2 ? 0 : c.t === 'centro' ? .105 : .046 + n * .005, a = i * TAU / n - Math.PI / 2 + (n === 2 ? Math.PI / 2 : 0); f.ox = c.x + Math.cos(a) * r; f.oy = c.y + Math.sin(a) * r; f.esc = n < 2 ? 1 : n < 4 ? .84 : .7; });
    const orden = [...this.fichas.values()].sort((a, b) => (a.id === this.activa) - (b.id === this.activa));
    for (const f of orden) {
      let sube = 0, esc = f.esc || 1;
      if (f.anda) {
        const n = f.anda, tr = (t - n.t0) / n.T, i = Math.min(n.camino.length - 2, Math.max(0, Math.floor(tr))), u = Math.min(1, Math.max(0, tr - i)), a = CASILLAS[n.camino[i]], b = CASILLAS[n.camino[i + 1]], v = suave(u);
        f.x = a.x + (b.x - a.x) * v; f.y = a.y + (b.y - a.y) * v; sube = Math.sin(u * Math.PI) * .055; esc = 1.12;
        while (n.i < Math.min(n.camino.length - 1, Math.floor(tr))) { n.i++; const p = CASILLAS[n.camino[n.i]], pt = this.punto(p.i); n.paso?.(n.i); this.estalla(pt.x, pt.y, p.c ?? null, 7, .3); this.brilla(pt.x, pt.y, p.c ?? 'b', 380, .3); }
        if (tr >= n.camino.length - 1) { f.pos = n.camino.at(-1); f.x = CASILLAS[f.pos].x; f.y = CASILLAS[f.pos].y; f.anda = null; n.ok(); }
      } else if (f.ox != null) { const q = Math.min(1, dt / 90); f.x += (f.ox - f.x) * q; f.y += (f.oy - f.y) * q; }
      const act = f.id === this.activa, px = this.cx + f.x * R, py = this.cy + (f.y - sube) * R, tm = R * .172 * esc * (act && !calma && !f.anda ? 1.06 + .05 * Math.sin(t / 260) : 1);
      if (act) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = .75; const s = R * .4; x.drawImage(this.#luz('b'), px - s / 2, py - s / 2, s, s); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
      const k = f.emb + f.q.join(''), sp = this.sprites[k] ||= pintaFicha(Math.ceil(R * .25 * e), f.emb, f.q);
      x.drawImage(sp, px - tm / 2 * 1.25, py - tm / 2 * 1.25, tm * 1.25, tm * 1.25);
    }

    // Destello, esquirlas y polvo en la luz
    x.globalCompositeOperation = 'lighter';
    if (this.destello) { const q = this.destello, u = (t - q.t0) / q.dura; if (u >= 1) this.destello = null; else { x.globalAlpha = (1 - u) ** 1.6 * .95; const s = R * q.r * (.6 + u * 1.4) * 2; x.drawImage(this.#luz(q.k), q.x - s / 2, q.y - s / 2, s, s); } }
    if (!calma) for (const m of this.motas) { const px = ((m.x + t / 90000 * m.z) % 1) * this.w, py = ((m.y - t / 140000 * m.z + 10) % 1) * this.h, s = R * .022 * m.z; x.globalAlpha = .1 + .22 * Math.abs(Math.sin(t / 1900 + m.f)); x.drawImage(this.#luz('b'), px - s / 2, py - s / 2, s, s); }
    x.globalCompositeOperation = 'source-over'; const s = dt / 1000;
    this.esquirlas = this.esquirlas.filter(p => (p.t += s) < p.d);
    for (const p of this.esquirlas) { p.vy += R * 1.25 * s; p.vx *= 1 - .7 * s; p.x += p.vx * s; p.y += p.vy * s; p.g += p.vg * s; const u = p.t / p.d; x.save(); x.translate(p.x, p.y); x.rotate(p.g); x.scale(1, Math.abs(Math.cos(p.g * 1.7)) * .8 + .2); x.globalAlpha = (1 - u) ** .8 * .92; x.fillStyle = p.c; x.beginPath(); x.moveTo(-p.s, -p.s * p.f[0]); x.lineTo(p.s * (.4 + p.f[1]), -p.s * .7); x.lineTo(p.s * p.f[2], p.s); x.closePath(); x.fill(); x.lineWidth = Math.max(.6, p.s * .12); x.strokeStyle = 'rgba(255,255,255,.7)'; x.stroke(); x.restore(); }
    x.globalAlpha = 1;
    if (this.fiesta > 0 && !calma && Math.random() < dt / 260) this.estalla(Math.random() * this.w, Math.random() * this.h * .55, null, 34, .7);
  }
}
