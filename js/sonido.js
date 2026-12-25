// Campanas y cristal sintetizados en el momento: no hay ningún archivo de audio.
let ac, sal, eco, mudo = false;
export const callado = () => mudo;
export function silencio(v) { mudo = v; if (sal) sal.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .02); }
export function despierta() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (self.AudioContext || self.webkitAudioContext)(); sal = ac.createGain(); sal.gain.value = mudo ? 0 : .8;
    const co = ac.createDynamicsCompressor(); sal.connect(co); co.connect(ac.destination);
    const n = ac.sampleRate * 2.6, b = ac.createBuffer(2, n, ac.sampleRate);   // eco de catedral
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    eco = ac.createConvolver(); eco.buffer = b; const g = ac.createGain(); g.gain.value = .32; eco.connect(g); g.connect(sal);
  } catch { ac = null; }
}
const hz = n => 440 * 2 ** ((n - 69) / 12);
function campana(nota, cuando = 0, vol = .2, dura = 1.6, brillo = 1) {
  if (!ac || mudo) return; const t = ac.currentTime + cuando;
  for (const [m, v, d] of [[1, 1, 1], [2.01, .5, .7], [2.76, .32 * brillo, .45], [5.4, .16 * brillo, .22]]) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz(nota) * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dura * d);
    o.connect(g); g.connect(sal); g.connect(eco); o.start(t); o.stop(t + dura * d + .05);
  }
}
function soplo(cuando, dura, f, q, vol, f2 = f) {
  if (!ac || mudo) return; const t = ac.currentTime + cuando, n = Math.ceil(ac.sampleRate * dura), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; k.type = 'bandpass'; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(f2, t + dura);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dura); s.connect(k); k.connect(g); g.connect(sal); g.connect(eco); s.start(t);
}
const ESC = [60, 62, 64, 67, 69, 72, 74, 76];
export const suena = {
  toque: () => campana(84, 0, .08, .4),
  entra: () => { campana(72, 0, .14); campana(79, .1, .14); },
  dado: () => { let t = 0; for (let i = 0; i < 13; i++) { soplo(t, .05, 1800 + Math.random() * 1600, 5, .5 * (1 - i / 16)); t += .04 + i * .011; } },
  cae: () => { soplo(0, .16, 420, 2, .7, 160); campana(67, .02, .12, .9); },
  paso: i => campana(ESC[i % 8], 0, .15, .8),
  otra: () => { campana(76, 0, .14, .7); campana(83, .09, .14, .9); },
  color: k => { [0, 4, 7].forEach((n, i) => campana(55 + k * 2 + n, i * .05, .13, 1.8)); soplo(0, .7, 500, 1, .12, 3800); },
  tic: ult => campana(ult ? 88 : 81, 0, ult ? .13 : .06, .16, .4),
  bien: () => [72, 76, 79, 84].forEach((n, i) => campana(n, i * .085, .19, 2)),
  mal: () => { campana(48, 0, .28, 1.5, .2); campana(47, .14, .26, 1.9, .2); soplo(0, .3, 3200, 3, .22, 900); },
  quesito: () => { [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => campana(n, i * .07, .17, 2.4)); [60, 67, 72, 76].forEach(n => campana(n, .66, .16, 3.4)); soplo(.1, 1.2, 900, 1, .14, 6000); },
  fin: () => { const m = [60, 64, 67, 72, 67, 72, 76, 79, 76, 79, 84, 88]; m.forEach((n, i) => campana(n, i * .15, .18, 2.6)); [48, 60, 64, 67, 72, 84].forEach(n => campana(n, 1.95, .17, 5)); },
};
let voces = [];
export function lee(texto) {
  if (!('speechSynthesis' in self) || mudo) return; speechSynthesis.cancel(); if (!voces.length) voces = speechSynthesis.getVoices();
  const u = new SpeechSynthesisUtterance(texto.replace(/[«»]/g, '')); u.lang = 'es-ES'; const v = voces.filter(x => /^es[-_]ES/i.test(x.lang)); u.voice = v.find(x => /natural|online|google/i.test(x.name)) || v[0] || null; u.rate = 1; speechSynthesis.speak(u);
}
export const calla = () => { if ('speechSynthesis' in self) speechSynthesis.cancel(); };
