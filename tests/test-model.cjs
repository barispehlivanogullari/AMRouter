// node test-model.cjs [ad] : STL zarfi okur, yuzeyleri ve uzaklik alanini sinar, icinde rota cozup kesin uzaklikla olcer
const { oku, alan, uz2 } = require('../model.js')(), { coz } = require('../cozucu.js')(), fs = require('fs');
const stl = T => { const b = Buffer.alloc(84 + 50 * T.length); b.writeUInt32LE(T.length, 80); T.forEach((t, i) => t.flat().forEach((x, j) => b.writeFloatLE(x, 96 + 50 * i + 4 * j))); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
// 2B dis cevre + istege bagli delik (ayni sayida nokta) -> z boyunca prizma. f: nokta donusumu
const prizma = (D, H, z0, z1, f = p => p) => { const T = [], n = D.length, v = (p, z) => f([p[0], p[1], z]), dort = (a, b, c, d) => T.push([a, b, c], [a, c, d]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; dort(v(D[i], z0), v(D[j], z0), v(D[j], z1), v(D[i], z1)); if (H) { dort(v(H[j], z0), v(H[i], z0), v(H[i], z1), v(H[j], z1)); dort(v(D[i], z1), v(D[j], z1), v(H[j], z1), v(H[i], z1)); dort(v(D[j], z0), v(D[i], z0), v(H[i], z0), v(H[j], z0)); } }
  if (!H) { const S = D.map((_, i) => i), cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); while (S.length > 2) { let ok = 0; for (let i = 0; i < S.length; i++) { const a = S[(i + S.length - 1) % S.length], b = S[i], c = S[(i + 1) % S.length]; if (cr(D[a], D[b], D[c]) <= 1e-9 || S.some(k => k !== a && k !== b && k !== c && cr(D[a], D[b], D[k]) >= 0 && cr(D[b], D[c], D[k]) >= 0 && cr(D[c], D[a], D[k]) >= 0)) continue; T.push([v(D[a], z1), v(D[b], z1), v(D[c], z1)], [v(D[c], z0), v(D[b], z0), v(D[a], z0)]); S.splice(i, 1); ok = 1; break; } if (!ok) throw Error('ucgenleme'); } } return T; };
const daire = (r, n, x = 0, y = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(2 * Math.PI * i / n), y + r * Math.sin(2 * Math.PI * i / n)]), kare = (a, b, n) => daire(1, n).map(([x, y]) => { const k = 1 / Math.max(Math.abs(x) / a, Math.abs(y) / b); return [x * k, y * k]; });
const P = (p, e, o = {}) => ({ tip: 'port', p, e, ...o }), k = (id, bas, son, o = {}) => ({ id, ad: id, cap: 10, et: 3, bas, son, ...o }), X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], eks = a => a.map(x => -x), s2 = Math.SQRT1_2;
const D = {
  // L govde: kisa yol dirsegin disindan gecer
  L: [prizma([[0, 0], [100, 0], [100, 30], [30, 30], [30, 100], [0, 100]], null, 0, 30), [k('A', P([100, 15, 15], X), P([15, 100, 15], Y))]],
  // ortasinda buyuk delik: kanal cevresinden dolanir
  delik: [prizma(kare(50, 40, 48), daire(16, 48), 0, 30), [k('A', P([-50, 0, 15], eks(X)), P([50, 0, 15], X)), k('B', P([-30, -26, 30], Z), P([30, -26, 30], Z), { cap: 6 })]],
  // egik yuzlu blok
  egik: [prizma([[0, 0], [90, 0], [90, 20], [50, 60], [0, 60]], null, 0, 40), [k('A', P([0, 20, 20], eks(X)), P([70, 40, 20], [s2, s2, 0]))]],
  // silindir: port egri yuzeyde
  silindir: [prizma(daire(30, 72), null, 0, 70), [k('A', P([30 * Math.cos(Math.PI / 72), 0, 50], X, { egri: true }), P([0, 0, 0], eks(Z)))]],
  // ince cidar: 10+2x3 kanal 14 mm'lik plakaya sigmaz
  ince: [prizma([[0, 0], [80, 0], [80, 14], [0, 14]], null, 0, 60), [k('A', P([0, 7, 30], eks(X)), P([80, 7, 30], X))]],
  kenar: [prizma([[0, 0], [80, 0], [80, 60], [0, 60]], null, 0, 40), [k('A', P([0, 5, 20], eks(X)), P([80, 30, 20], X))]],
};
for (const [ad, [T, kan]] of Object.entries(D)) {
  if (process.argv[2] && process.argv[2] !== ad) continue; let t = Date.now(); const buf = stl(T), m = oku(buf), t1 = Date.now() - t; t = Date.now(); const A = alan(m), t2 = Date.now() - t;
  const kesin = p => { let e = 1e18; for (let i = 0; i < m.I.length; i += 3) e = Math.min(e, uz2(...p, m.P, 3 * m.I[i], 3 * m.I[i + 1], 3 * m.I[i + 2])); return Math.sqrt(e); };
  let fark = 0, isr = 0; for (let q = 0; q < 1500; q++) { const i = Math.random() * A.D.length | 0, p = [i % A.n[0], (i / A.n[0] | 0) % A.n[1], i / A.n[0] / A.n[1] | 0].map((x, j) => A.o[j] + x * A.h), w = kesin(p); fark = Math.max(fark, Math.abs(w - Math.abs(A.D[i]))); let kat = 0; const r = [.5773, .5774, .5775]; for (let g = 0; g < m.I.length; g += 3) { const V = [0, 1, 2].map(j => [0, 1, 2].map(z => m.P[3 * m.I[g + j] + z] - p[z])), dt = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); kat += Math.atan2(dt(...V), (([a, b, c]) => { const l = V.map(v => Math.hypot(...v)), d = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2]; return l[0] * l[1] * l[2] + d(a, b) * l[2] + d(b, c) * l[0] + d(a, c) * l[1]; })(V)) * 2; } if (w > .01 && Math.abs(kat) > 6 !== A.D[i] < 0) isr++; }
  console.log(ad, 'ucgen', m.I.length / 3, 'acik', m.acik, 'hacim', m.hacim.toFixed(0), 'yuzey', m.yuzler.map(y => (y.duz ? 'duz' : 'egri') + y.alan.toFixed(0)).join(' '), '| h', A.h.toFixed(2), 'uzaklik hatasi', fark.toFixed(4), 'yanlis isaret', isr, 'sure', t1, t2);
  const r = coz({ B: Z, et: 3, aci: 45, yatay: 8, bukum: 1.2, duz: .8, oncelik: 'denge', kutu: { min: m.min, max: m.max }, model: A, kanallar: kan }, { sure: 3500 });
  r.kanallar.forEach((q, i) => { let en = 1e9, boy = 0; const n = q.tip.length; for (let j = 0; j < n; j++) { if (j) boy += Math.hypot(...[0, 1, 2].map(z => q.P[3 * j + z] - q.P[3 * j - 3 + z])); if (j % 2 || boy < 9 || boy > q.boy - 9) continue; en = Math.min(en, kesin(q.P.slice(3 * j, 3 * j + 3)) - q.r); } console.log('  ', kan[i].ad, 'boy', q.boy.toFixed(1), 'yuzeye en az et (kesin)', en.toFixed(2)); }); console.log('  ', r.uygun ? 'UYGUN' : 'SORUN ' + r.sorun.join(' | '), 'deneme', r.sayac);
  if (process.env.YAZ) fs.writeFileSync(process.env.YAZ + '/' + ad + '.stl', Buffer.from(buf));
}
