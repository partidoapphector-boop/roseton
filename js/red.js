// Conexión entre la pantalla y los móviles. No hay servidor propio: cada mensaje va cifrado con el
// código de la sala y sale a la vez por varias vías gratuitas (repetidores web, servidores MQTT y
// conexión directa por la wifi). Si una falla, el mensaje llega por otra; los repetidos se descartan.

const REPETIDORES = ['wss://relay.damus.io', 'wss://nos.lol', 'wss://relay.primal.net', 'wss://nostr.mom', 'wss://offchain.pub'];
const MQTT = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const TIPO = 20777;   // mensaje efímero: el repetidor lo reparte y no lo guarda
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
const deb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const alea = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => (x % 36).toString(36)).join('');
let firmaP; const firma = () => firmaP ||= import('./lib/firma.js');

export class Red {
  constructor({ sala, pantalla, recibe, estado = () => {}, vias = null }) {
    this.yo = alea(10); this.pantalla = pantalla; this.recibe = recibe; this.estado = estado;
    this.vistos = new Set(); this.cola = Promise.resolve(); this.vias = []; this.ultimo = Date.now(); this.vivo = true;
    this.listo = this.#abre(sala, vias);
  }
  async #abre(sala, vias) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('roseton/1/' + sala)));
    this.clave = await crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']);
    const t = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', h)).slice(0, 10), x => x.toString(16).padStart(2, '0')).join('');
    this.sale = t + (this.pantalla ? 'd' : 'u'); this.entra = t + (this.pantalla ? 'u' : 'd');
    const quiere = v => !vias || vias.includes(v);
    if (quiere('local') && 'BroadcastChannel' in self) this.vias.push(new Local(this));
    if (quiere('rep')) for (const u of REPETIDORES) this.vias.push(new Repetidor(this, u));
    if (quiere('mqtt')) for (const u of MQTT) this.vias.push(new Mqtt(this, u));
    if (quiere('p2p') && 'RTCPeerConnection' in self) this.vias.push(new Directa(this, t));
    if (vias) for (const v of vias) if (v.startsWith('ws')) this.vias.push(new Mqtt(this, v));
    this.pulso = setInterval(() => this.vias.forEach(v => v.late?.()), 25000);
    const vuelve = () => { if (document.visibilityState === 'visible') this.reanima(); };
    document.addEventListener('visibilitychange', vuelve); addEventListener('online', vuelve); addEventListener('pageshow', vuelve);
  }
  get abiertas() { return this.vias.filter(v => v.abierta && v.nombre !== 'local').length; }
  cambio() { this.estado(this.abiertas); }
  reanima(fuerza = false) { for (const v of this.vias) if (fuerza || !v.abierta) v.reabre?.(); }
  envia(d) {
    this.cola = this.cola.then(async () => {
      await this.listo;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.clave, enc.encode(JSON.stringify({ i: this.yo + alea(6), d }))));
      const todo = new Uint8Array(12 + c.length); todo.set(iv); todo.set(c, 12);
      const txt = b64(todo);
      for (const v of this.vias) if (v.abierta) try { v.manda(txt); } catch { /* otra vía lo llevará */ }
    }).catch(() => {});
  }
  async llega(txt, via) {
    try {
      const u = deb64(txt), m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, this.clave, u.slice(12))));
      if (this.vistos.has(m.i)) return;
      this.vistos.add(m.i); if (this.vistos.size > 800) this.vistos = new Set([...this.vistos].slice(-400));
      this.ultimo = Date.now(); this.recibe(m.d, via);
    } catch { /* mensaje de otra sala o roto */ }
  }
  cierra() { this.vivo = false; clearInterval(this.pulso); this.vias.forEach(v => v.cierra?.()); }
}

class Local {   // otra pestaña del mismo navegador
  constructor(red) {
    this.nombre = 'local'; this.abierta = true; this.sale = new BroadcastChannel(red.sale); this.entra = new BroadcastChannel(red.entra);
    this.entra.onmessage = e => red.llega(e.data, 'local');
  }
  manda(t) { this.sale.postMessage(t); }
  cierra() { this.sale.close(); this.entra.close(); }
}

class Enchufe {   // base común: WebSocket que se reabre solo
  constructor(red, url, sub) { this.red = red; this.url = url; this.sub = sub; this.nombre = url.replace(/^wss?:\/\/|[:/].*$/g, ''); this.espera = 1000; this.abierta = false; this.#ws(); }
  #ws() {
    clearTimeout(this.t); if (!this.red.vivo) return;
    let w; try { w = this.ws = new WebSocket(this.url, this.sub); } catch { return; }
    w.binaryType = 'arraybuffer';
    w.onopen = () => this.conecta();
    w.onmessage = e => { if (w === this.ws) { this.resp = true; this.lee(e.data); } };
    w.onclose = () => { if (w !== this.ws) return; this.pon(false); this.t = setTimeout(() => this.#ws(), this.espera); this.espera = Math.min(this.espera * 1.8, 20000); };
    this.t = setTimeout(() => { if (w === this.ws && !this.abierta) w.close(); }, 12000);
  }
  pon(v) { if (this.abierta === v) return; this.abierta = v; if (v) { this.espera = 1000; clearTimeout(this.t); } this.red.cambio(); }
  reabre() { const w = this.ws; this.ws = null; this.pon(false); try { w?.close(); } catch { /* ya cerrado */ } this.espera = 1000; this.#ws(); }
  late() { if (!this.abierta) return; this.resp = false; try { this.pulsa(); } catch { /* se comprueba abajo */ } setTimeout(() => { if (!this.resp && this.abierta && this.red.vivo) this.reabre(); }, 9000); }
  cierra() { const w = this.ws; this.ws = null; clearTimeout(this.t); w?.close(); }
}

class Repetidor extends Enchufe {
  constructor(red, url) { super(red, url); this.via = 'rep'; }
  async conecta() {
    const f = await firma(); this.f = f; this.sk ||= f.schnorr.utils.randomSecretKey(); this.pk ||= f.bytesToHex(f.schnorr.getPublicKey(this.sk));
    if (this.ws?.readyState !== 1) return;
    this.ws.send(JSON.stringify(['REQ', 's', { kinds: [TIPO], '#t': [this.red.entra], since: Math.floor(Date.now() / 1000) - 5 }]));
    this.pon(true);
  }
  pulsa() { this.ws.send(JSON.stringify(['REQ', 'p', { kinds: [TIPO], '#t': ['pulso'], limit: 1 }])); }
  lee(t) { let m; try { m = JSON.parse(t); } catch { return; } if (m[0] === 'EVENT' && m[1] === 's') this.red.llega(m[2]?.content, this.nombre); }
  manda(txt) {
    const { schnorr, sha256, bytesToHex } = this.f, e = { pubkey: this.pk, created_at: Math.floor(Date.now() / 1000), kind: TIPO, tags: [['t', this.red.sale]], content: txt };
    const id = sha256(enc.encode(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content])));
    e.id = bytesToHex(id); e.sig = bytesToHex(schnorr.sign(id, this.sk)); this.ws.send(JSON.stringify(['EVENT', e]));
  }
}

const largo = n => { const o = []; do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; o.push(b); } while (n); return o; };
const cad = s => { const u = enc.encode(s); return [u.length >> 8, u.length & 255, ...u]; };
const paq = (cab, cuerpo) => new Uint8Array([cab, ...largo(cuerpo.length), ...cuerpo]);
class Mqtt extends Enchufe {   // cliente MQTT 3.1.1 mínimo, calidad 0
  constructor(red, url) { super(red, url, 'mqtt'); this.via = 'mqtt'; }
  conecta() { this.buf = new Uint8Array(0); this.ws.send(paq(0x10, [...cad('MQTT'), 4, 2, 0, 60, ...cad('rst' + alea(14))])); }
  pulsa() { this.ws.send(new Uint8Array([0xc0, 0])); }
  lee(d) {
    const n = new Uint8Array(d), b = new Uint8Array(this.buf.length + n.length); b.set(this.buf); b.set(n, this.buf.length); let p = 0;
    for (;;) {
      let q = p + 1, l = 0, m = 1, x; if (q >= b.length) break;
      do { if (q >= b.length) { this.buf = b.slice(p); return; } x = b[q++]; l += (x & 127) * m; m *= 128; } while (x & 128);
      if (q + l > b.length) break;
      const tipo = b[p] >> 4, c = b.subarray(q, q + l); p = q + l;
      if (tipo === 2 && c[1] === 0) { this.ws.send(paq(0x82, [0, 1, ...cad('roseton/' + this.red.entra), 0])); }
      else if (tipo === 9) this.pon(true);
      else if (tipo === 3) { const tl = c[0] << 8 | c[1]; this.red.llega(dec.decode(c.subarray(2 + tl)), this.nombre); }
    }
    this.buf = b.slice(p);
  }
  manda(txt) { this.ws.send(paq(0x30, [...cad('roseton/' + this.red.sale), ...enc.encode(txt)])); }
}

class Directa {   // de aparato a aparato, sin pasar por ningún servidor una vez conectados
  constructor(red, t) { this.red = red; this.id = 'rst-' + t; this.nombre = 'directa'; this.con = new Set(); this.#lib(); }
  get abierta() { return [...this.con].some(c => c.open); }
  async #lib() { if (!self.Peer) await new Promise(r => { const s = document.createElement('script'); s.src = new URL('./lib/peerjs.min.js', import.meta.url); s.onload = s.onerror = r; document.head.append(s); }); if (self.Peer) this.#arranca(); }
  #arranca() {
    clearTimeout(this.t); if (!this.red.vivo) return;
    const p = this.p = this.red.pantalla ? new Peer(this.id) : new Peer(), otra = (ms = 6000) => { if (p !== this.p) return; clearTimeout(this.t); this.t = setTimeout(() => { p.destroy(); this.#arranca(); }, ms); };
    p.on('open', () => { if (!this.red.pantalla) this.#mete(p.connect(this.id, { reliable: true }), otra); });
    p.on('connection', c => this.#mete(c)); p.on('disconnected', () => { if (p === this.p && !p.destroyed) this.red.pantalla ? setTimeout(() => { try { p.reconnect(); } catch { otra(); } }, 3000) : this.abierta || otra(); });
    p.on('error', e => { if (e.type !== 'peer-unavailable' || !this.red.pantalla) if (!this.abierta) otra(9000); });
  }
  #mete(c, roto) {
    c.on('open', () => { this.con.add(c); this.red.cambio(); });
    c.on('data', d => typeof d === 'string' && this.red.llega(d, 'directa'));
    const fin = () => { this.con.delete(c); this.red.cambio(); roto?.(); }; c.on('close', fin); c.on('error', fin);
  }
  manda(t) { for (const c of this.con) if (c.open) c.send(t); }
  reabre() { if (this.p && !this.red.pantalla) { this.p.destroy(); this.con.clear(); this.#arranca(); } }
  cierra() { clearTimeout(this.t); this.p?.destroy(); }
}
