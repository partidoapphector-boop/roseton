import { CASILLAS, destinos, MEDALLON, CENTRO } from '../js/tablero.js';
import { Juego, Banco } from '../js/juego.js';
import assert from 'node:assert';
assert.equal(CASILLAS.length, 73);
const cuenta = {}; CASILLAS.forEach(c => { cuenta[c.t] = (cuenta[c.t] || 0) + 1; if (c.t === 'color') cuenta['c' + c.c] = (cuenta['c' + c.c] || 0) + 1; assert.equal(c.v.length, c.t === 'centro' ? 6 : c.t === 'otra' ? 3 : 2, 'vecinos ' + c.i); });
console.log(cuenta);
let iguales = 0; CASILLAS.forEach(c => c.v.forEach(v => { if (c.c != null && c.c === CASILLAS[v].c) iguales++; })); assert.equal(iguales, 0, 'colores pegados');
CASILLAS.forEach((a, i) => CASILLAS.forEach((b, j) => { if (j > i) { const d = Math.hypot(a.x - b.x, a.y - b.y); assert(d > 0.1, `muy juntas ${i} ${j} ${d}`); } }));
for (const c of CASILLAS) for (let n = 1; n <= 6; n++) for (const d of destinos(c.i, n)) { assert.equal(d.camino.length, n + 1); d.camino.forEach((x, k) => { if (k) assert(CASILLAS[d.camino[k - 1]].v.includes(x)); if (k > 1) assert.notEqual(x, d.camino[k - 2]); }); }
const datos = { peque: [], adulto: [] }; for (const n in datos) for (let c = 0; c < 6; c++) datos[n][c] = Array.from({ length: 30 }, (_, i) => [`${n}${c}-${i}`, 'ok', 'a', 'b', 'c']);
for (const [meta, modo] of [[6, 'opciones'], [3, 'opciones'], [6, 'voz']]) {
  const largos = [];
  for (let s = 0; s < 300; s++) {
    const n = 1 + s % 6, g = new Juego({ meta, modo, banco: new Banco(datos), jugadores: Array.from({ length: n }, (_, i) => ({ id: 'j' + i, nombre: 'J' + i, emb: 'sol', nivel: i % 2 ? 'peque' : 'adulto' })) });
    let turnos = 0;
    while (g.e.fase !== 'fin') {
      assert(turnos++ < 20000, 'no acaba');
      assert(g.tirar()); assert(!g.tirar()); assert(g.parado()); assert(g.e.destinos.length >= 2);
      // jugador sensato: va a por un quesito si puede, o al centro si ya los tiene
      const lleno = g.lleno(), dist = destino => { const obj = lleno ? [CENTRO] : MEDALLON.filter((_, c) => !g.j.q[c]); const q = [[destino, 0]], v = new Set([destino]); for (const [x, d] of q) { if (obj.includes(x)) return d; for (const y of CASILLAS[x].v) if (!v.has(y)) { v.add(y); q.push([y, d + 1]); } } };
      const m = [...g.e.destinos].sort((a, b) => dist(a.casilla) - dist(b.casilla))[0];
      assert(!g.mover(999)); assert(g.mover(m.casilla)); assert(g.llegar());
      if (g.e.fase === 'color') g.color(Math.floor(Math.random() * 6));
      if (g.e.fase === 'pregunta') {
        const t = g.e.turno, antes = g.j.q.reduce((a, b) => a + b, 0), med = CASILLAS[g.j.pos], tenia = med.t === 'medallon' && g.j.q[med.c], ok = Math.random() < .6;
        assert.equal(g.e.p.op[g.e.p.ok], 'ok'); assert(g.e.p.texto.startsWith(g.j.nivel));
        modo === 'voz' ? g.juzgar(ok) : ok ? g.responder(g.e.p.ok) : Math.random() < .3 ? g.agotado() : g.responder((g.e.p.ok + 1) % 4);
        const j = g.e.jug[t], des = j.q.reduce((a, b) => a + b, 0);
        assert.equal(des - antes, ok && med.t === 'medallon' && !tenia ? 1 : 0);
        g.seguir(); if (g.e.fase !== 'fin') assert.equal(g.e.turno, ok ? t : (t + 1) % n);
      }
    }
    assert(g.lleno(g.e.jug.find(j => j.id === g.e.gana))); largos.push(turnos);
  }
  largos.sort((a, b) => a - b); console.log('meta', meta, modo, 'tiradas mediana', largos[150], 'máx', largos.at(-1));
}
const g = new Juego({ banco: new Banco(datos), jugadores: ['a', 'b', 'c'].map(id => ({ id, nombre: id, emb: 'sol', nivel: 'adulto' })) });
g.saltar(); assert.equal(g.j.id, 'b'); g.quitar('a'); assert.equal(g.j.id, 'b'); g.quitar('b'); assert.equal(g.j.id, 'c'); assert(!g.quitar('c'));
const b = new Banco(datos), v = new Set(); for (let i = 0; i < 30; i++) v.add(b.saca('adulto', 0)[0]); assert.equal(v.size, 30);
console.log('REGLAS BIEN');
