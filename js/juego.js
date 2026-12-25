// Reglas de la partida, sin nada de pantalla ni de red: así se pueden probar solas.
import { CASILLAS, CENTRO, CATS, destinos } from './tablero.js';

export const TIEMPO = 60;

export class Juego {
  constructor({ jugadores, banco, modo = 'opciones', meta = 6, azar = Math.random, estado = null }) {
    this.banco = banco; this.azar = azar;
    this.e = estado || {
      fase: 'tirar', turno: 0, modo, meta, dado: 0, destinos: [], sel: null, cat: null, final: false, elige: null, p: null, res: null, gana: null, otra: false, racha: 0,
      jug: jugadores.map(j => ({ id: j.id, nombre: j.nombre, emb: j.emb, nivel: j.nivel, pos: CENTRO, q: [0, 0, 0, 0, 0, 0], bien: 0, mal: 0 })),
    };
  }
  get j() { return this.e.jug[this.e.turno]; }
  lleno(j = this.j) { return j.q.reduce((a, b) => a + b, 0) >= this.e.meta; }

  tirar(valor) {
    if (this.e.fase !== 'tirar') return false;
    this.e.dado = valor || 1 + Math.floor(this.azar() * 6);
    this.e.fase = 'rodando'; this.e.otra = false; this.e.res = null;
    return true;
  }
  parado() {
    if (this.e.fase !== 'rodando') return false;
    this.e.destinos = destinos(this.j.pos, this.e.dado).map(d => ({ ...d, t: CASILLAS[d.casilla].t, c: CASILLAS[d.casilla].c ?? null }));
    // Se ordenan en el sentido de las agujas del reloj para que los números se encuentren fácil en la pantalla.
    this.e.destinos.sort((a, b) => this.#ang(a.casilla) - this.#ang(b.casilla));
    this.e.sel = null; this.e.fase = 'elegir';
    return true;
  }
  #ang(i) { const c = CASILLAS[i]; return (Math.atan2(c.y, c.x) + Math.PI * 2.5) % (Math.PI * 2) + Math.hypot(c.x, c.y) * 1e-3; }
  marcar(casilla) {
    if (this.e.fase !== 'elegir' || !this.e.destinos.some(d => d.casilla === casilla)) return false;
    this.e.sel = casilla; return true;
  }
  mover(casilla = this.e.sel) {
    if (this.e.fase !== 'elegir') return false;
    const d = this.e.destinos.find(x => x.casilla === casilla);
    if (!d) return false;
    this.e.camino = d.camino; this.e.sel = casilla; this.e.fase = 'moviendo';
    return true;
  }
  llegar() {
    if (this.e.fase !== 'moviendo') return false;
    const c = CASILLAS[this.e.sel]; this.j.pos = c.i; this.e.destinos = []; this.e.final = false; this.e.elige = null;
    if (c.t === 'otra') { this.e.otra = true; this.e.fase = 'tirar'; }
    else if (c.t === 'centro') {
      this.e.final = this.lleno();
      // En la última pregunta el color lo elige el rival siguiente; si no, el propio jugador.
      this.e.elige = this.e.jug[this.e.final ? (this.e.turno + 1) % this.e.jug.length : this.e.turno].id;
      this.e.fase = 'color';
    } else this.#pregunta(c.c);
    return true;
  }
  color(c) {
    if (this.e.fase !== 'color' || !CATS[c]) return false;
    this.#pregunta(c); return true;
  }
  #pregunta(c) {
    const [texto, bien, ...mal] = this.banco.saca(this.j.nivel, c);
    const op = [bien, ...mal]; for (let i = op.length - 1; i > 0; i--) { const k = Math.floor(this.azar() * (i + 1)); [op[i], op[k]] = [op[k], op[i]]; }
    this.e.cat = c; this.e.p = { texto, op, ok: op.indexOf(bien) }; this.e.res = null; this.e.fase = 'pregunta';
  }
  responder(i) {
    if (this.e.fase !== 'pregunta' || this.e.modo !== 'opciones' || !(i >= 0 && i < 4)) return false;
    return this.#cierra(i === this.e.p.ok, i);
  }
  juzgar(ok) { return this.e.fase === 'pregunta' && this.e.modo === 'voz' ? this.#cierra(!!ok, null) : false; }
  agotado() { return this.e.fase === 'pregunta' ? this.#cierra(false, null, true) : false; }
  #cierra(ok, elegida, tiempo = false) {
    const j = this.j, cas = CASILLAS[j.pos]; let quesito = false;
    ok ? j.bien++ : j.mal++;
    if (ok && cas.t === 'medallon' && !j.q[cas.c]) { j.q[cas.c] = 1; quesito = true; }
    this.e.res = { ok, elegida, tiempo, quesito, completa: quesito && this.lleno() };
    this.e.racha = ok ? this.e.racha + 1 : 0;
    if (ok && this.e.final) this.e.gana = j.id;
    this.e.fase = 'resultado';
    return true;
  }
  seguir() {
    if (this.e.fase !== 'resultado') return false;
    if (this.e.gana) { this.e.fase = 'fin'; return true; }
    if (!this.e.res.ok) this.#pasa();
    this.e.fase = 'tirar'; this.e.p = null; this.e.cat = null; this.e.sel = null; this.e.final = false;
    return true;
  }
  saltar() {   // desde el menú de la pantalla, si alguien se ha ido
    if (this.e.fase === 'fin') return false;
    this.#pasa(); Object.assign(this.e, { fase: 'tirar', p: null, cat: null, sel: null, destinos: [], final: false, res: null, otra: false, elige: null });
    return true;
  }
  quitar(id) {
    const i = this.e.jug.findIndex(j => j.id === id);
    if (i < 0 || this.e.jug.length < 2) return false;
    if (i === this.e.turno) this.saltar();
    this.e.jug.splice(i, 1);
    if (i < this.e.turno) this.e.turno--;
    this.e.turno %= this.e.jug.length;
    if (this.e.elige === id) this.e.elige = this.e.jug[(this.e.turno + 1) % this.e.jug.length].id;
    return true;
  }
  entrar(j) {
    this.e.jug.push({ id: j.id, nombre: j.nombre, emb: j.emb, nivel: j.nivel, pos: CENTRO, q: [0, 0, 0, 0, 0, 0], bien: 0, mal: 0 });
  }
  #pasa() { this.e.turno = (this.e.turno + 1) % this.e.jug.length; this.e.racha = 0; }
}

// Reparte preguntas sin repetir hasta gastarlas todas, también entre partidas.
export class Banco {
  constructor(datos, usadas = {}, azar = Math.random, alUsar = () => {}) { this.d = datos; this.u = usadas; this.azar = azar; this.al = alUsar; }
  saca(nivel, c) {
    const clave = nivel + c, lista = this.d[nivel][c], u = this.u[clave] ||= [];
    if (u.length >= lista.length) u.length = 0;
    const ya = new Set(u); let i;
    do i = Math.floor(this.azar() * lista.length); while (ya.has(i));
    u.push(i); this.al(this.u);
    return lista[i];
  }
}
export const leeBanco = txt => txt.split('\n').map(l => l.trim()).filter(l => l && l[0] !== '#').map(l => l.split('|').map(s => s.trim()));
