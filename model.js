// Disaridan gelen zarf modeli (STL): yuzeylerini bulur ve cozucu icin isaretli uzaklik alani kurar.
// Tarayicida Web Worker, testte Node icinde calisir. Olculer mm (olc: dosya biriminin mm karsiligi).
// oku(tampon, olc) -> { P:Float32Array kose, I:Uint32Array ucgen, yuz:Int32Array ucgen->yuzey, yuzler:[{duz,n,alan,o,a,b,en,boy}], N:Float32Array kose normali (ucgen basina 9), min, max, hacim, acik, K:Float32Array ayrit cizgileri }
// alan(m) -> { o, h, n:[nx,ny,nz], D:Float32Array }   D < 0: malzemenin ici
function Model() {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], birim = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  function ucgenler(buf) {
    const v = new DataView(buf), n = buf.byteLength >= 84 ? v.getUint32(80, true) : 0;
    if (n && 84 + 50 * n <= buf.byteLength && buf.byteLength - 84 - 50 * n < 1024) { const T = new Float64Array(9 * n); for (let t = 0; t < n; t++) for (let j = 0; j < 9; j++) T[9 * t + j] = v.getFloat32(96 + 50 * t + 4 * j, true); return T; }
    const s = new TextDecoder().decode(buf); if (/^\s*ISO-10303/.test(s)) throw Error('This is a STEP file. Save the model as STL (mm) in your CAD program and load that.');
    if (!/^\s*solid/i.test(s)) throw Error('This file is not an STL.');
    const T = [], r = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g; let m; while (m = r.exec(s)) T.push(+m[1], +m[2], +m[3]); if (!T.length || T.length % 9) throw Error('This STL has no complete triangles.'); return Float64Array.from(T);
  }

  function oku(buf, olc = 1) {
    const T = ucgenler(buf), nk = T.length / 3, min = [1e99, 1e99, 1e99], max = [-1e99, -1e99, -1e99];
    if (nk / 3 > 1e6) throw Error('This model has more than 1 million triangles. Save it with a coarser tolerance.');
    for (let i = 0; i < T.length; i++) { const x = T[i] *= olc; if (!Number.isFinite(x)) throw Error('This STL has invalid coordinates.'); const j = i % 3; if (x < min[j]) min[j] = x; if (x > max[j]) max[j] = x; }
    const kos = Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]), eps = Math.max(1e-4, kos * 2e-6); if (!(kos > 0)) throw Error('This model is empty.'); if (kos > 5000) throw Error('This model is larger than 5 m. Check the units.');
    // ayni yerdeki koseler birlestirilir (komsu kovalara da bakilir)
    const kova = new Map(), P = [], no = new Uint32Array(nk), an = (a, b, c) => a + 131080 * (b + 131080 * c), q = 4 * eps;
    for (let i = 0; i < nk; i++) {
      const p = [T[3 * i], T[3 * i + 1], T[3 * i + 2]], g = p.map((x, j) => Math.floor((x - min[j]) / q)); let bul = -1;
      const yan = p.map((x, j) => { const f = (x - min[j]) / q - g[j]; return f < .3 ? [0, -1] : f > .7 ? [0, 1] : [0]; });
      ara: for (const a of yan[0]) for (const b of yan[1]) for (const c of yan[2]) { const l = kova.get(an(g[0] + a + 1, g[1] + b + 1, g[2] + c + 1)); if (l) for (const v of l) if (Math.abs(P[3 * v] - p[0]) < eps && Math.abs(P[3 * v + 1] - p[1]) < eps && Math.abs(P[3 * v + 2] - p[2]) < eps) { bul = v; break ara; } }
      if (bul < 0) { bul = P.length / 3; P.push(...p); const k = an(g[0] + 1, g[1] + 1, g[2] + 1), l = kova.get(k); if (l) l.push(bul); else kova.set(k, [bul]); } no[i] = bul;
    }
    const I0 = []; for (let i = 0; i < nk; i += 3) if (no[i] !== no[i + 1] && no[i + 1] !== no[i + 2] && no[i] !== no[i + 2]) I0.push(no[i], no[i + 1], no[i + 2]);
    const I = Uint32Array.from(I0), nt = I.length / 3; if (!nt) throw Error('This model is empty.'); const K = v => [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
    let hacim = 0; for (let t = 0; t < nt; t++) { const a = K(I[3 * t]), b = K(I[3 * t + 1]), c = K(I[3 * t + 2]); hacim += dot(a.map((x, j) => x - min[j]), x3(b.map((x, j) => x - min[j]), c.map((x, j) => x - min[j]))) / 6; }
    if (hacim < 0) { hacim = -hacim; for (let t = 0; t < nt; t++) { const x = I[3 * t + 1]; I[3 * t + 1] = I[3 * t + 2]; I[3 * t + 2] = x; } }
    const n = new Float64Array(3 * nt), al = new Float64Array(nt); for (let t = 0; t < nt; t++) { const a = K(I[3 * t]), b = K(I[3 * t + 1]), c = K(I[3 * t + 2]), m = x3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]), l = Math.hypot(...m) || 1e-30; al[t] = l / 2; n[3 * t] = m[0] / l; n[3 * t + 1] = m[1] / l; n[3 * t + 2] = m[2] / l; }
    // kenar komsulugu
    const ke = new Map(), kom = new Int32Array(3 * nt).fill(-1); let acik = 0; for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) { const a = I[3 * t + j], b = I[3 * t + (j + 1) % 3], k = Math.min(a, b) * 4194304 + Math.max(a, b), o = ke.get(k); if (o === undefined) ke.set(k, 3 * t + j); else if (o >= 0) { kom[o] = t; kom[3 * t + j] = o / 3 | 0; ke.set(k, -1); } else acik++; } for (const o of ke.values()) if (o >= 0) acik++;
    const N3 = t => [n[3 * t], n[3 * t + 1], n[3 * t + 2]], ac = (a, b) => n[3 * a] * n[3 * b] + n[3 * a + 1] * n[3 * b + 1] + n[3 * a + 2] * n[3 * b + 2];
    // --- duz bolgeler: en buyuk ucgenden baslanir, ayni duzlemdeki komsular eklenir
    const sira = Uint32Array.from({ length: nt }, (_, t) => t).sort((a, b) => al[b] - al[a]), bol = new Int32Array(nt).fill(-1), B = [], ey = Math.max(.002, kos * 2e-5), c1 = Math.cos(.6 * Math.PI / 180);
    for (const t0 of sira) { if (bol[t0] >= 0) continue; const id = B.length, m = N3(t0), h0 = dot(m, K(I[3 * t0])), l = [t0]; let A = 0; bol[t0] = id; for (const t of l) { A += al[t]; for (let j = 0; j < 3; j++) { const k = kom[3 * t + j]; if (k < 0 || bol[k] >= 0) continue; if (al[k] > ey * ey && ac(t0, k) < c1) continue; if ([0, 1, 2].some(i => Math.abs(dot(m, K(I[3 * k + i])) - h0) > ey)) continue; bol[k] = id; l.push(k); } } B.push({ t: l, n: m, alan: A, yan: new Map() }); }
    // egri yuzey: komsusuyla yumusak (0.6-32 derece) ve benzer buyuklukte birlesen en az uc parcalik dizi
    for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) { const k = kom[3 * t + j]; if (k < 0 || bol[k] === bol[t]) continue; const c = ac(t, k); if (c > .848) B[bol[t]].yan.set(bol[k], 1); }
    const benzer = B.map((b, i) => [...b.yan.keys()].filter(k => { const r = b.alan / B[k].alan; return r > .25 && r < 4; })), egri = B.map((b, i) => benzer[i].length > 1 || benzer[i].some(k => benzer[k].length > 1));
    // egri parcalar yumusak kenarlardan birlesir
    const yz = new Int32Array(B.length).fill(-1), yuzler = [], BY = []; B.forEach((b, i) => { if (yz[i] >= 0) return; const id = yuzler.length, l = [i]; yz[i] = id; if (egri[i]) for (const x of l) for (const k of B[x].yan.keys()) if (yz[k] < 0 && egri[k]) { yz[k] = id; l.push(k); } BY.push(l); yuzler.push({ duz: !egri[i], n: b.n, alan: l.reduce((s, k) => s + B[k].alan, 0) }); });
    const yuz = new Int32Array(nt); for (let t = 0; t < nt; t++) yuz[t] = yz[bol[t]];
    // duz yuzun yerel eksenleri: a yatay (z eksenine dik), b ona dik; o = o eksenlerdeki kutunun ortasi
    yuzler.forEach((y, i) => { const m = y.n.map(x => Math.abs(x) < 1e-6 ? 0 : x); y.n = birim(m); if (!y.duz) return; const eks = y.n.findIndex(x => Math.abs(x) > .999999); if (eks >= 0) y.n = y.n.map((x, j) => j === eks ? Math.sign(x) : 0);
      const a = eks >= 0 ? [0, 1, 2].map(j => j === (eks === 0 ? 1 : 0) ? 1 : 0) : birim(Math.abs(y.n[2]) > .999 ? [1, 0, 0] : [-y.n[1], y.n[0], 0]), b = eks >= 0 ? [0, 1, 2].map(j => j === (eks === 2 ? 1 : 2) ? 1 : 0) : birim(x3(y.n, a)); let lo = [1e99, 1e99], hi = [-1e99, -1e99], h = 0, s = 0;
      for (const k of BY[i]) for (const t of B[k].t) for (let j = 0; j < 3; j++) { const p = K(I[3 * t + j]), u = dot(p, a), v = dot(p, b); if (u < lo[0]) lo[0] = u; if (u > hi[0]) hi[0] = u; if (v < lo[1]) lo[1] = v; if (v > hi[1]) hi[1] = v; h += dot(p, y.n); s++; }
      const u = (lo[0] + hi[0]) / 2, v = (lo[1] + hi[1]) / 2; h /= s; y.a = a; y.b = b; y.en = hi[0] - lo[0]; y.boy = hi[1] - lo[1]; y.o = [0, 1, 2].map(j => a[j] * u + b[j] * v + y.n[j] * h); });
    // kose normalleri: ayni yuzeyin ucgenleri arasinda ortalanir; keskin ayritta yuzeyler ayri kalir
    const N = new Float32Array(9 * nt), top = new Map(); for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) { const k = I[3 * t + j] * 2097152 + yuz[t]; let g = top.get(k); if (!g) top.set(k, g = [0, 0, 0]); const a = K(I[3 * t + j]), b = K(I[3 * t + (j + 1) % 3]), c = K(I[3 * t + (j + 2) % 3]), w = Math.acos(Math.max(-1, Math.min(1, dot(birim(b.map((x, i) => x - a[i])), birim(c.map((x, i) => x - a[i])))))); for (let i = 0; i < 3; i++) g[i] += w * n[3 * t + i]; }
    for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) N.set(yuzler[yuz[t]].duz ? yuzler[yuz[t]].n : birim(top.get(I[3 * t + j] * 2097152 + yuz[t])), 9 * t + 3 * j);
    const KC = []; for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) { const k = kom[3 * t + j]; if (k < 0 || k > t && yuz[k] !== yuz[t] && ac(t, k) < .996) KC.push(...K(I[3 * t + j]), ...K(I[3 * t + (j + 1) % 3])); }
    return { P: Float32Array.from(P), I, yuz, yuzler, N, min, max, hacim, acik, K: Float32Array.from(KC) };
  }

  // noktanin ucgene en yakin noktasina uzakliginin karesi; uv: o noktanin ucgendeki yeri
  const uv = [0, 0]; function uz2(px, py, pz, P, a, b, c) {
    const e0 = P[b] - P[a], e1 = P[b + 1] - P[a + 1], e2 = P[b + 2] - P[a + 2], f0 = P[c] - P[a], f1 = P[c + 1] - P[a + 1], f2 = P[c + 2] - P[a + 2], g0 = px - P[a], g1 = py - P[a + 1], g2 = pz - P[a + 2];
    const d1 = e0 * g0 + e1 * g1 + e2 * g2, d2 = f0 * g0 + f1 * g1 + f2 * g2; let u = 0, v = 0;
    if (d1 <= 0 && d2 <= 0); else {
      const ee = e0 * e0 + e1 * e1 + e2 * e2, ef = e0 * f0 + e1 * f1 + e2 * f2, ff = f0 * f0 + f1 * f1 + f2 * f2, d3 = d1 - ee, d4 = d2 - ef, d5 = d1 - ef, d6 = d2 - ff;
      if (d3 >= 0 && d4 <= d3) u = 1; else { const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) u = d1 / (d1 - d3); else if (d6 >= 0 && d5 <= d6) v = 1; else { const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) v = d2 / (d2 - d6); else { const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + d5 - d6); u = 1 - v; } else { const t = 1 / (va + vb + vc); u = vb * t; v = vc * t; } } } }
    }
    uv[0] = u; uv[1] = v; const x = g0 - u * e0 - v * f0, y = g1 - u * e1 - v * f1, z = g2 - u * e2 - v * f2; return x * x + y * y + z * z;
  }

  function alan({ P, I, min, max }) {
    const by = max.map((x, i) => x - min[i]), h = Math.max(.4, Math.cbrt((by[0] + 6) * (by[1] + 6) * (by[2] + 6) / 1.5e6)), n = by.map(x => Math.ceil(x / h) + 5), o = min.map((x, i) => x - (n[i] - 1 - by[i] / h) * h / 2), [nx, ny, nz] = n, M = nx * ny * nz, w = nx * ny, D = new Float32Array(M).fill(1e18), E = new Int32Array(M).fill(-1), nt = I.length / 3;
    const dene = (m, x, y, z, t) => { const d = uz2(o[0] + x * h, o[1] + y * h, o[2] + z * h, P, 3 * I[3 * t], 3 * I[3 * t + 1], 3 * I[3 * t + 2]); if (d < D[m]) { D[m] = d; E[m] = t; } };
    // yuzeyin iki yanindaki hucreler: kesin uzaklik
    for (let t = 0; t < nt; t++) { const g = [0, 1, 2].map(j => { const a = P[3 * I[3 * t] + j], b = P[3 * I[3 * t + 1] + j], c = P[3 * I[3 * t + 2] + j]; return [Math.max(0, Math.floor((Math.min(a, b, c) - o[j]) / h - 1)), Math.min(n[j] - 1, Math.ceil((Math.max(a, b, c) - o[j]) / h + 1))]; });
      const a = 3 * I[3 * t], b = 3 * I[3 * t + 1], c = 3 * I[3 * t + 2], m = birim(x3([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]])), k = m[0] * P[a] + m[1] * P[a + 1] + m[2] * P[a + 2];
      for (let z = g[2][0]; z <= g[2][1]; z++) for (let y = g[1][0]; y <= g[1][1]; y++) for (let x = g[0][0]; x <= g[0][1]; x++) if (Math.abs(m[0] * (o[0] + x * h) + m[1] * (o[1] + y * h) + m[2] * (o[2] + z * h) - k) < 1.8 * h) dene(x + nx * (y + ny * z), x, y, z, t); }
    // en yakin ucgen komsudan komsuya tasinir
    for (let g = 0; g < 8; g++) { const sx = g & 1 ? -1 : 1, sy = g & 2 ? -1 : 1, sz = g & 4 ? -1 : 1;
      for (let c = 0, z = sz > 0 ? 0 : nz - 1; c < nz; c++, z += sz) for (let b = 0, y = sy > 0 ? 0 : ny - 1; b < ny; b++, y += sy) for (let a = 0, x = sx > 0 ? 0 : nx - 1; a < nx; a++, x += sx) { const m = x + nx * (y + ny * z); let e1 = -1, e2 = -1; if (a) { e1 = E[m - sx]; if (e1 >= 0 && e1 !== E[m]) dene(m, x, y, z, e1); } if (b) { e2 = E[m - sy * nx]; if (e2 >= 0 && e2 !== e1 && e2 !== E[m]) dene(m, x, y, z, e2); } if (c) { const e = E[m - sz * w]; if (e >= 0 && e !== e1 && e !== e2 && e !== E[m]) dene(m, x, y, z, e); } } }
    // ic / dis: uc eksende isin sayimi, cogunluk karar verir (kucuk yirtiklara dayanikli)
    const oy = new Uint8Array(M), ad = [1, nx, w];
    for (let e = 0; e < 3; e++) { const i = (e + 1) % 3, j = (e + 2) % 3, L = new Map(), ki = 3.17e-4 * h, kj = 7.13e-4 * h;
      for (let t = 0; t < nt; t++) { const q = [0, 1, 2].map(s => 3 * I[3 * t + s]), A = q.map(s => (P[s + i] - o[i] - ki) / h), B = q.map(s => (P[s + j] - o[j] - kj) / h), C = q.map(s => (P[s + e] - o[e]) / h), dt = (A[1] - A[0]) * (B[2] - B[0]) - (A[2] - A[0]) * (B[1] - B[0]); if (Math.abs(dt) < 1e-14) continue;
        for (let a = Math.max(0, Math.ceil(Math.min(...A))); a <= Math.min(n[i] - 1, Math.max(...A)); a++) for (let b = Math.max(0, Math.ceil(Math.min(...B))); b <= Math.min(n[j] - 1, Math.max(...B)); b++) { const u = ((a - A[0]) * (B[2] - B[0]) - (A[2] - A[0]) * (b - B[0])) / dt, v = ((A[1] - A[0]) * (b - B[0]) - (a - A[0]) * (B[1] - B[0])) / dt; if (u < 0 || v < 0 || u + v > 1) continue; const k = a * ad[i] + b * ad[j], c = C[0] + u * (C[1] - C[0]) + v * (C[2] - C[0]), l = L.get(k); if (l) l.push(c); else L.set(k, [c]); } }
      for (const [k, l] of L) { l.sort((a, b) => a - b); for (let s = 0; s + 1 < l.length; s += 2) for (let c = Math.max(0, Math.ceil(l[s])); c <= Math.min(n[e] - 1, l[s + 1]); c++) oy[k + c * ad[e]]++; } }
    for (let m = 0; m < M; m++) D[m] = Math.sqrt(D[m]) * (oy[m] > 1 ? -1 : 1);
    return { o, h, n, D };
  }
  return { oku, alan, uz2, uv };
}
if (typeof module !== 'undefined') module.exports = Model;
