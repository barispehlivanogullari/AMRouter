// Rotadan desteksiz uretilebilir basit govde. Tarayicida Web Worker, testte Node icinde calisir.
// G: { kanallar:[{ ad, r, et, damla, P, T, uc:[e|null, e|null] }], F:{r,k,U}, aci, minEt, taban(bool), yumusak(mm), sutun(bool), bosluk, flans:null|{ kalin, bag, dik(bool), rib(bool): ribler flansa ulasabiliyorsa oraya baglansin } }   uc: port disari yonu, kanal.fl:[pay|null, pay|null]: delik kenarindan flans kenarina
// civ: [{ p, e, r, boy, ad }] flans yuzune acilan kor civata delikleri; plaka deligi ve altinda min eti saracak kadar kalinlasir
// ayak: { yer:[[x,y,z]...], r, rb, rh, kalin } tabandaki baglanti civatalari. rb: delik ekseninden plaka kenarina, rh: civata basi icin bos kalan yaricap
// yumusak: hacim ortalamasinin standart sapmasi (mm). flans: ayni duzlemde, kenarlari arasi bag mm'den yakin portlar tek plakada birlesir; kenarlari keskin kalir
// Yontem: mesafe alani (voksel) + yuzey aglari. Dis cidar = ic kesit + et; alt tarafi asagi sivri damla.
// Rib kalinligi girilmez: her noktada sarkan bolgenin genisligi / 4 ve rib boyu / 12'nin buyugu; en cok genisligin .6 kati, en az minEt.
// bosluk: bu yaricapta, tepesi uretim yonunde sivri bir damlanin sigmadigi her aralik dolar; yakin kanallar birlesir, ic koseler yuvarlanir, dolgu alti sarkmaz.
// Ribler: yatik bolumun alt sirtindaki her noktadan desteksiz uretilebilen yonlere isin atilir; ilk carptigi cidar ya da tabla aday olur.
// En az malzemeli yonler dinamik programlamayla secilir, rib kesintisiz duvardir. sutun secilirse uzun duvarlar egimle sutunlara toplanir, yonler de kopabilir. Tablaya inmek pahali sayilir.
// kanal.vida: [bas, son] { r, boy, ad, dolu } port agzina es eksenli dis alti deligi; plaka kenari ve kalinligi ona gore buyur. dolu: delik basilmaz, baskidan sonra delinir
function Govde() {
  const RD = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const kes2 = (A, x, y, c) => { const o = []; for (let i = 0; i < A.length; i++) { const p = A[i], q = A[(i + 1) % A.length], a = x * p[0] + y * p[1] - c, b = x * q[0] + y * q[1] - c; if (a <= 0) o.push(p); if (a < 0 !== b < 0 && a !== b) { const t = a / (a - b); o.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); } } return o; }; // x*X + y*Y <= c tarafi
  const zarf = A => { A = [...A].sort((p, q) => p[0] - q[0] || p[1] - q[1]); const yari = L => { const o = []; for (const p of L) { while (o.length > 1) { const [a, b] = o.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 1e-9) break; o.pop(); } o.push(p); } o.pop(); return o; }; return [...yari(A), ...yari([...A].reverse())]; };
  // disbukey cokgene isaretli uzaklik ve en yakin sinir noktasi
  const yk = [0, 0]; const cok2 = (A, x, y) => { let en = 1e18, ic = true; for (let i = 0, n = A.length; i < n; i++) { const p = A[i], q = A[i + 1 === n ? 0 : i + 1], ux = q[0] - p[0], uy = q[1] - p[1], vx = x - p[0], vy = y - p[1]; if (ux * vy - uy * vx < 0) ic = false; const l = ux * ux + uy * uy, t = l ? Math.max(0, Math.min(1, (vx * ux + vy * uy) / l)) : 0, a = vx - t * ux, b = vy - t * uy, d = a * a + b * b; if (d < en) { en = d; yk[0] = p[0] + t * ux; yk[1] = p[1] + t * uy; } } return ic ? -Math.sqrt(en) : Math.sqrt(en); };
  const cek = (P, x, y) => { const u = cok2(P, x, y); return P.length < 3 ? Math.abs(u) : u; }; // cekirdege uzaklik
  const kosBul = A => A.flatMap((D, k) => D.filter((p, i) => { const q = D[(i + D.length - 1) % D.length], r = D[(i + 1) % D.length], u = Math.atan2(p[1] - q[1], p[0] - q[0]), v = Math.atan2(r[1] - p[1], r[0] - p[0]); return Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) > .25 && A.every((B, j) => j === k || cok2(B, p[0], p[1]) > -1e-6); }));
  // portlar: [{ ci, s, p, e, r, et, pay }] uretim cercevesinde (z yukari). Donen: { o, e, a, b, t, zar, A:[cokgen], uc:[{x,y,gen}], por, ... }
  function flanslar(portlar, F, aci) {
    const yat = Math.min(80, aci + 2) * RD, cl = Math.cos(yat), n = portlar.length, grup = portlar.map((_, i) => i), ro = portlar.map(p => Math.max(Math.max(p.r, p.vr || 0) + Math.max(p.pay, p.et), p.damla && F.bag >= 0 && Math.hypot(p.e[0], p.e[1]) > cl ? (p.r + p.et) / cl : 0)); // damla borunun sivri sirti plakadan tasmasin
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const p = portlar[i], q = portlar[j], v = p.p.map((x, k) => x - q.p[k]); if (dot(p.e, q.e) < .9999 || Math.abs(dot(v, p.e)) > .05 || !(p.vg && p.vg === q.vg) && Math.hypot(...v) - ro[i] - ro[j] > F.bag) continue; const g = grup[i], y = grup[j]; if (g !== y) for (let k = 0; k < n; k++) if (grup[k] === g) grup[k] = y; }
    const cg = (F.civ || []).map(c => { let en = 1e9, k = -1; portlar.forEach((p, i) => { const v = c.p.map((x, j) => x - p.p[j]); if (dot(c.e, p.e) < .9999 || Math.abs(dot(v, p.e)) > .05) return; const u = Math.hypot(...v) - ro[i]; if (u < en) { en = u; k = grup[i]; } }); return k; });
    return [...new Set(grup)].map(g => {
      const id = portlar.map((_, i) => i).filter(i => grup[i] === g), e = portlar[id[0]].e, o = portlar[id[0]].p, eh = Math.hypot(e[0], e[1]);
      const b = eh > 1e-3 ? [-e[2] * e[0] / eh, -e[2] * e[1] / eh, eh] : [0, Math.sign(e[2]) || 1, 0], a = [b[1] * e[2] - b[2] * e[1], b[2] * e[0] - b[0] * e[2], b[0] * e[1] - b[1] * e[0]];
      const por = id.map(i => { const v = portlar[i].p.map((x, k) => x - o[k]); return { ...portlar[i], x: dot(v, a), y: dot(v, b), ro: ro[i] }; });
      const civ = (F.civ || []).filter((_, i) => cg[i] === g).map(c => { const v = c.p.map((x, k) => x - o[k]); return { ...c, x: dot(v, a), y: dot(v, b), ro: c.r + Math.max(F.civEt || 2, .8 * c.r) }; }), kal = Math.max(F.kalin, ...civ.map(c => c.boy + (F.civEt || 2)), ...por.map(p => p.vr ? p.vboy + Math.max(p.et, F.civEt || 2) : 0));
      let N = [...por, ...civ].flatMap(p => Array.from({ length: 96 }, (_, i) => [p.x + p.ro * Math.cos(i * Math.PI / 48), p.y + p.ro * Math.sin(i * Math.PI / 48)]));
      if (!(F.bag >= 0)) for (const p of por) if (p.damla && eh > cl) N.push([p.x, p.y + p.ro * eh / cl]); // flanssiz agiz borunun damla kesitini izler
      if (F.dik) { const x = N.map(p => p[0]), y = N.map(p => p[1]), k = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; N = [[k[0], k[1]], [k[2], k[1]], [k[2], k[3]], [k[0], k[3]]]; }
      const zar = zarf(N), A = [zar], uc = [], xs = zar.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
      // yana bakan plakanin alti: her ucun altinda desteksiz V. Uclar portlarin altinda, aralik 30 mm'yi gecerse arada da var
      if (eh > cl * 1.02 || e[2] > cl && eh > .55) { // yukari bakan ama cok egik plakada da alt uc rible tasinir
        const ca = Math.min(1, cl / eh), S = Math.sqrt(1 - ca * ca) / ca; let X = []; for (const x of por.map(p => p.x).sort((p, q) => p - q)) if (!X.length || x - X.at(-1) > 12) X.push(x);
        X = X.flatMap((x, i) => { if (!i) return [x]; const k = Math.ceil((x - X[i - 1]) / 30); return Array.from({ length: k }, (_, j) => X[i - 1] + (x - X[i - 1]) * (j + 1) / k); });
        X.forEach((x, i) => { const l = i ? (X[i - 1] + x) / 2 : x0 - 1, r = i + 1 < X.length ? (X[i + 1] + x) / 2 : x1 + 1, D = kes2(kes2(zar, 1, 0, r), -1, 0, -l), y = Math.min(...D.map(p => p[1] - S * Math.abs(p[0] - x))); uc.push({ x, y, gen: Math.min(r, x1) - Math.max(l, x0) }); A.push(zarf([...D, [x, y]])); });
      }
      // yukari bakan plakanin alti: kenardan kanala dogru inen koni; iki port arasinda kemer
      let kon = null; if (e[2] > cl) { // koni egimi yone gore: yukari bakan yanda neredeyse yok, asagi bakan yanda sinir acisini saglayacak kadar. En cok 3 (uzayan sivri koni olmasin)
        const S = cy => { const q = cy * eh, A = e[2], a = q * q - cl * cl, b = -2 * A * q, c = A * A - cl * cl; if (Math.abs(a) < 1e-6) return b < 0 ? Math.min(3, -c / b) : 3; const u = b * b - 4 * a * c, r = u < 0 ? -1 : (-b - Math.sqrt(u)) / (2 * a); if (r > 0 && r <= 3) return r; let en = -9, y = 0; for (let S = 0; S <= 3; S += .25) { const v = (S * q - A) / Math.sqrt(1 + S * S); if (v > en) { en = v; y = S; } } return y; };
        const no = por.map((_, i) => i); por.forEach((p, i) => por.forEach((q, j) => { if (j < i && no[i] !== no[j] && Math.hypot(p.x - q.x, p.y - q.y) - p.r - p.et - q.r - q.et < 6) { const a = no[i], b = no[j]; no.forEach((v, k) => { if (v === a) no[k] = b; }); } }));
        const ky = [...new Set(no)].map(k => { const l = por.filter((_, i) => no[i] === k), P = l.map(p => [p.x, p.y]); return { P: P.length > 2 ? zarf(P) : P, r: Math.max(...l.map(p => p.r)), por: l }; });
        for (const c of ky) if (c.P.length > 2) { const A = c.P.reduce((t, p, i) => { const q = c.P[(i + 1) % c.P.length]; return t + p[0] * q[1] - p[1] * q[0]; }, 0); if (A < 1) { let en = 0, y = c.P.slice(0, 2); for (const p of c.P) for (const q of c.P) { const u = Math.hypot(p[0] - q[0], p[1] - q[1]); if (u > en) { en = u; y = [p, q]; } } c.P = y; } }
        const yakinN = (A, B) => { let en = 1e9, o = null; for (const [X, Y, t] of [[A, B, 0], [B, A, 1]]) for (const p of X) { const u = cek(Y, p[0], p[1]); if (Math.abs(u) < en) { en = Math.abs(u); o = t ? [[yk[0], yk[1]], p] : [p, [yk[0], yk[1]]]; } } return o; };
        const H = ky.map((c, i) => { let D = zar; ky.forEach((q, j) => { if (j === i) return; const [u, v] = yakinN(c.P, q.P); D = kes2(D, 2 * (v[0] - u[0]), 2 * (v[1] - u[1]), v[0] * v[0] + v[1] * v[1] - q.r * q.r - u[0] * u[0] - u[1] * u[1] + c.r * c.r); }); return D; });
        kon = { S, K: ky, h: H, boy: 0 }; H.forEach((D, i) => { for (const q of D) { const u = cek(ky[i].P, q[0], q[1]), l = Math.abs(u) || 1; kon.boy = Math.max(kon.boy, l * S((q[1] - yk[1]) / l)); } if (ky[i].P.length > 2) kon.boy += .5 * Math.min(...[0, 1].map(j => Math.max(...ky[i].P.map(p => p[j])) - Math.min(...ky[i].P.map(p => p[j])))) * 1.5; }); }
      return { o, e, a, b, t: kal, civ, por, zar, A, uc, kon, kos: kosBul(A) };
    });
  }
  const flUz = (f, x, y) => { let en = 1e9, a = 0, b = 0; for (const A of f.A) { const d = cok2(A, x, y); if (d < en) { en = d; a = yk[0]; b = yk[1]; } } yk[0] = a; yk[1] = b; return en; };
  // plakanin ve alt konisinin isaretli uzakligi. d: duzlemden disari
  const flAlan = (f, x, y, d) => {
    const s2 = flUz(f, x, y), s = -d - f.t; let m = Math.max(d, s, s2); if (m > 0 && s > 0 && s2 > 0) m = Math.hypot(s, s2); else if (d > 0 && s2 > 0) m = Math.hypot(d, s2);
    if (f.kon && s > -2 && s < f.kon.boy + 25) { let k = konUz(f, x, y, s); if (s < 0) k = Math.max(k, s2); m = Math.min(m, k); }
    return m;
  };
  const konSec = (f, x, y) => { let i = 0, en = 1e18; f.kon.K.forEach((c, k) => { const u = Math.max(0, cek(c.P, x, y)), w = u * u - c.r * c.r; if (w < en) { en = w; i = k; } }); return i; };
  const konUz = (f, x, y, s, port = -1) => { const i = port < 0 ? f.kon.K.length > 1 ? konSec(f, x, y) : 0 : port, D = f.kon.h[i], l = cek(f.kon.K[i].P, x, y), px = yk[0], py = yk[1], al = Math.abs(l), y1 = l < 0 ? -1 : 1, cx = al > 1e-6 ? y1 * (x - px) / al : 1, cy = al > 1e-6 ? y1 * (y - py) / al : 0; let t = 1e9; for (let k = 0; k < D.length; k++) { const q = D[k], r = D[(k + 1) % D.length], nx = r[1] - q[1], ny = q[0] - r[0], z = nx * cx + ny * cy; if (z > 1e-9) t = Math.min(t, (nx * (q[0] - px) + ny * (q[1] - py)) / z); } const S = f.kon.S(cy); return (s - S * (t - l)) / Math.sqrt(1 + S * S); };
  // portun koni kapanana kadar duz gitmesi gereken boy; is(yon x, yon y, derinlik) her kose icin cagrilir
  const konDer = (g, p, R, is) => g.kon.K.forEach((c, k) => { if (!c.por.includes(p)) return; for (const q of g.kon.h[k]) { cek(c.P, q[0], q[1]); const kx = yk[0], ky = yk[1], u = c.por.reduce((a, b) => Math.hypot(b.x - kx, b.y - ky) < Math.hypot(a.x - kx, a.y - ky) ? b : a); if (u !== p) continue; const x = q[0] - p.x, y = q[1] - p.y, l = Math.hypot(x, y); if (l > 0) is(x / l, y / l, g.t + g.kon.S(y / l) * Math.max(0, l - R)); } });
  // kure birlesimi: B dizilerine en kucuk uzaklik yazilir
  function kureCiz(K, B, n, lo, h) { for (const [a, b, c, r] of K) { const e = r + 5, x = [a, b, c].map((v, i) => [Math.max(0, Math.floor((v - e - lo[i]) / h)), Math.min(n[i] - 1, Math.ceil((v + e - lo[i]) / h))]); for (let z = x[2][0]; z <= x[2][1]; z++) for (let y = x[1][0]; y <= x[1][1]; y++) for (let i = x[0][0]; i <= x[0][1]; i++) { const m = i + n[0] * (y + n[1] * z), d = Math.hypot(lo[0] + i * h - a, lo[1] + y * h - b, lo[2] + z * h - c) - r; for (const A of B) if (d < A[m]) A[m] = d; } } }
  // --- bitmis agda gercek kalinlik: capi en az cidar olan kurenin giremedigi kati bolge incedir. Ag kucuk kuplere bolunur, her yonde bakilir
  function inceBul(V, I, C, t) {
    const a0 = [1e9, 1e9, 1e9], a1 = [-1e9, -1e9, -1e9]; for (let q = 0; q < I.length; q++) for (let j = 0; j < 3; j++) { const x = V[3 * I[q] + j]; if (x < a0[j]) a0[j] = x; if (x > a1[j]) a1[j] = x; }
    const u = Math.max(Math.min(.4, t / 6), Math.cbrt((a1[0] - a0[0]) * (a1[1] - a0[1]) * (a1[2] - a0[2]) / 1.4e7)), n = a0.map((x, i) => Math.ceil((a1[i] - x) / u) + 5), o = a0.map(x => x - 2 * u + .0137 * u), N = n[0] * n[1] * n[2], D = agDoldur(V, I, o, n, u), r = Math.max(.6 * t, t - .24) / 2, R = r * r / (u * u);
    uzKare(D, n); const E = new Float32Array(N); for (let m = 0; m < N; m++) E[m] = D[m] >= R ? 0 : 1e12; uzKare(E, n);
    const g = ((r + .5 * t) / u) ** 2, art = new Uint8Array(N), w = [1, -1, n[0], -n[0], n[0] * n[1], -n[0] * n[1]], yer = m => [o[0] + m % n[0] * u, o[1] + (m / n[0] | 0) % n[1] * u, o[2] + (m / (n[0] * n[1]) | 0) * u], cikti = [];
    // kanal kendi (daha ince secilmis) cidari ve iki kanalin birlestigi kosenin ici sayilmaz
    const muaf = p => { let say = 0; for (const c of C) { const L = c.r * (c.damla ? 1.42 : 1) + t + .3; let en = 1e9; for (let i = 0; i < c.p.length; i++) { const q = c.p[i], x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], e = x * x + y * y + z * z; if (e < en) en = e; } if (en < L * L) { if (c.et < t - .05) return true; say++; } } return say > 1; };
    for (let m = 0; m < N; m++) if (D[m] > 0 && E[m] > g) art[m] = muaf(yer(m)) ? 0 : 1;
    for (let m = 0; m < N; m++) if (art[m] === 1) { const q = [m], L = []; art[m] = 2; while (q.length) { const a = q.pop(); L.push(a); for (const s of w) if (art[a + s] === 1) { art[a + s] = 2; q.push(a + s); } } if (L.length * u * u * u < .15 * t * t * t) continue; let k = L[0], en = 0; const nok = []; for (const a of L) { if (E[a] > en) { en = E[a]; k = a; } let tepe = true; for (const s of w) if (D[a + s] > D[a]) tepe = false; if (tepe) { const p = yer(a); if (!nok.some(b => Math.hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2]) < .25 * t)) nok.push(p); } } let kal = 0; for (const a of nok.length ? L : [k]) if (D[a] > kal) kal = D[a]; if (kal <= 1.1 && L.length * u * u * u < .5 * t * t * t) continue; /* bir kupluk iz: keskin kenar */ cikti.push({ p: yer(k), kal: Math.max(.1, 2 * Math.sqrt(kal) * u - u), mm3: L.length * u * u * u, nok }); }
    return cikti.sort((a, b) => a.kal - b.kal);
  }
  function agDoldur(V, I, o, n, u) { const A = n[0] * n[1], K = new Array(A).fill(null), S = new Float32Array(A * n[2]); for (let q = 0; q < I.length; q += 3) { const i = 3 * I[q], j = 3 * I[q + 1], k = 3 * I[q + 2], a = V[i], b = V[i + 1], c = V[j], d = V[j + 1], e = V[k], f = V[k + 1], g = (c - a) * (f - b) - (e - a) * (d - b); if (Math.abs(g) < 1e-12) continue; const x0 = Math.ceil((Math.min(a, c, e) - o[0]) / u), x1 = Math.floor((Math.max(a, c, e) - o[0]) / u), y0 = Math.ceil((Math.min(b, d, f) - o[1]) / u), y1 = Math.floor((Math.max(b, d, f) - o[1]) / u); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = o[0] + x * u, Y = o[1] + y * u, s = ((X - a) * (f - b) - (e - a) * (Y - b)) / g, t = ((c - a) * (Y - b) - (X - a) * (d - b)) / g; if (s < 0 || t < 0 || s + t > 1) continue; const m = x + n[0] * y; (K[m] || (K[m] = [])).push(V[i + 2] + s * (V[j + 2] - V[i + 2]) + t * (V[k + 2] - V[i + 2])); } }
    for (let m = 0; m < A; m++) { const L = K[m]; if (!L) continue; L.sort((a, b) => a - b); for (let q = 0; q + 1 < L.length; q += 2) for (let z = Math.ceil((L[q] - o[2]) / u); z <= (L[q + 1] - o[2]) / u; z++) S[m + A * z] = 1e12; } return S; }
  // kare uzaklik donusumu (Felzenszwalb), yerinde
  function uzKare(F, n) { const M = Math.max(...n), f = new Float64Array(M), v = new Int32Array(M), z = new Float64Array(M + 1), g = (o, s, c) => { let b = true; for (let q = 0; q < c; q++) { f[q] = F[o + q * s]; if (f[q]) b = false; } if (b) return; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < c; q++) { let x; for (;;) { const p = v[k]; x = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); if (x <= z[k] && k > 0) k--; else break; } k++; v[k] = q; z[k] = x; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < c; q++) { while (z[k + 1] < q) k++; const d = q - v[k]; F[o + q * s] = d * d + f[v[k]]; } }, [a, b, c] = n; for (let k = 0; k < c; k++) for (let j = 0; j < b; j++) g(a * (j + b * k), 1, a); for (let k = 0; k < c; k++) for (let i = 0; i < a; i++) g(i + a * b * k, a, b); for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) g(i + a * j, a * b, c); }
  // ince yer cikarsa orasi doldurularak yeniden kurulur; en iyi sonuc verilir
  function kur(G) {
    let s = kur1(G), K = []; const puan = s => s.inceYer.reduce((t, k) => t + 1 + k.mm3, 0) + 50 * (s.acik + s.kesisen);
    for (let t = 0; t < 2 && s.inceYer.length; t++) { K = [...K, ...s.inceNok]; if (K.length > 4000) break; const y = kur1({ ...G, ekle: K, haber: G.haber && ((p, ad) => G.haber(p, 'Thickening · ' + ad)) }); if (puan(y) < puan(s)) { y.kalinlasan = K.length; s = y; } else break; }
    delete s.inceNok; return s;
  }
  function kur1(G) {
    const hb = (p, ad) => { if (G.haber) G.haber(p, ad); }; hb(.01, 'Ribs');
    const t0 = Date.now(), { F } = G, pr = v => [dot(v, F.r), dot(v, F.k), dot(v, F.U)], yat = Math.min(80, G.aci + 2) * RD, cl = Math.cos(yat), tn = Math.tan(yat), K0 = 1.7 * G.minEt, K = K0, tabanK = G.taban ? Math.max(G.minEt, G.ayak && G.ayak.yer.length ? G.ayak.kalin : 0) : 0, uyari = [];
    const C = G.kanallar.map(k => {
      const n = k.P.length / 3, al = []; for (let i = 0; i < n; i += 2) al.push(i); if (al.at(-1) !== n - 1) al.push(n - 1);
      const p = al.map(i => pr(k.P.slice(3 * i, 3 * i + 3))), t = al.map(i => pr(k.T.slice(3 * i, 3 * i + 3))), R = k.r + k.et, ct = t.map(v => Math.hypot(v[0], v[1]));
      const alt = p.map((v, i) => v[2] - R * ct[i] * Math.max(1, ct[i] / cl)), hh = [0]; for (let i = 1; i < p.length; i++) hh.push(hh[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      return { ...k, p, t, R, ct, alt, hh, uc: k.uc.map(e => e && pr(e)), w: [] };
    });
    // flans istenmese de her port agzi borunun kendi capinda kisa bir bileziktir: agiz duz ve keskin cikar
    const FL = flanslar(C.flatMap((c, ci) => c.uc.map((e, s) => e && { ci, s, p: c.p[s ? c.p.length - 1 : 0], e, r: c.r, et: c.et, pay: G.flans && c.fl && c.fl[s] != null ? c.fl[s] : 0, damla: c.damla, vg: c.vg && c.vg[s], ...(c.vida && c.vida[s] ? { vr: c.vida[s].r, vboy: c.vida[s].boy } : {}) })).filter(Boolean), G.flans ? { ...G.flans, kalin: Math.max(G.flans.kalin, G.minEt), civ: (G.civ || []).map(c => ({ ...c, p: pr(c.p), e: pr(c.e) })), civEt: G.minEt } : { kalin: 2, bag: -1e9 }, G.aci);
    const AY = G.taban && G.ayak && G.ayak.yer.length ? { ...G.ayak, yer: G.ayak.yer.map(pr) } : null, DL = [...FL.flatMap(f => f.civ.map(c => ({ p: c.p, e: c.e, r: c.r, boy: c.boy, ad: c.ad || 'Bolt' }))), ...C.flatMap((c, ci) => c.uc.map((e, s) => e && c.vida && c.vida[s] && c.vida[s].r > c.r + .05 && { p: c.p[s ? c.p.length - 1 : 0], e, r: c.vida[s].r, boy: c.vida[s].boy, ad: c.ad + ' ' + c.vida[s].ad, ci, dolu: c.vida[s].dolu }).filter(Boolean))], DY = []; for (let i = DL.length; i--;) if (DL[i].dolu) DY.push(...DL.splice(i, 1));
    const fl3 = (f, x, y, d) => [0, 1, 2].map(i => f.o[i] + x * f.a[i] + y * f.b[i] + d * f.e[i]), flans = (c, s) => FL.some(f => f.por.some(p => C[p.ci] === c && p.s === s));
    const z0 = Math.min(...C.flatMap(c => c.alt), ...FL.flatMap(f => f.zar.flatMap(q => [fl3(f, q[0], q[1], 0)[2], fl3(f, q[0], q[1], -f.t)[2]])));
    // tabana yakin dik plaka asagi dogru tam genislikte uzar: altinda dar aralik ve sivri V kalmaz, parca tabana oturur
    if (tabanK) for (const f of FL) { if (Math.abs(f.e[2]) > .02) continue; const yb = Math.min(...f.zar.map(p => p[1])), xs = f.zar.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = (z0 - f.o[2]) / f.b[2]; if (yb - y0 > tabanK + 4 && !(f.uc.length && Math.min(...f.uc.map(u => u.y)) < y0 + tabanK + 2)) continue; /* V uclari tablaya degiyorsa aralarinda kucuk ucgen bosluk kalmasin: duz etek */ f.A = [zarf([...f.zar, [x0, y0], [x1, y0]])]; f.uc = []; f.kos = kosBul(f.A); f.etek = true; }
    const lo = [1e9, 1e9, z0], hi = [-1e9, -1e9, -1e9], T = Math.max(...C.map(c => c.R)) / cl; for (const c of C) for (const v of c.p) for (let i = 0; i < 3; i++) { if (i < 2) lo[i] = Math.min(lo[i], v[i]); hi[i] = Math.max(hi[i], v[i]); }
    for (const f of FL) for (const q of [...f.zar, ...f.uc.map(u => [u.x, u.y])]) for (const d of [0, -f.t]) { const v = fl3(f, q[0], q[1], d); for (let i = 0; i < 3; i++) { if (i < 2) lo[i] = Math.min(lo[i], v[i] + T); hi[i] = Math.max(hi[i], v[i] - T); } }
    if (AY) for (const q of AY.yer) { DL.push({ p: [q[0], q[1], z0], e: [0, 0, -1], r: AY.r, boy: 1e3, ayak: true }); for (const i of [0, 1]) { lo[i] = Math.min(lo[i], q[i] - AY.rb + T); hi[i] = Math.max(hi[i], q[i] + AY.rb - T); } }
    if (tabanK) for (const i of [0, 1]) { lo[i] -= 4 + G.minEt; hi[i] += 4 + G.minEt; }
    for (let i = 0; i < 3; i++) { if (i < 2) lo[i] -= T + 1 + .6 * (G.bosluk || 0); hi[i] += T + 1 + .6 * (G.bosluk || 0); }
    const izg = [[.5, 1.6e6], [.36, 4e6], [.25, 1e7]][G.ince || 0], h = Math.max(izg[0], Math.cbrt((hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]) / izg[1])); for (let i = 0; i < 3; i++) { lo[i] -= 2.5 * h; hi[i] += 2 * h; }
    // --- ribler: c.w ucgen listesi, koselerde yari kalinlik
    const tMin = Math.max(G.minEt, 2 * h), genislik = (c, i) => c.gen ?? 2 * c.R * Math.sqrt(Math.max(0, 1 - (cl / Math.max(c.ct[i], cl)) ** 2)), kalin = (g, L) => Math.max(tMin, Math.min(.6 * g, Math.max(g / 4, L / 12)));
    let kEn = 1e9, kCok = 0;
    const topla = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]], fark = (a, b) => topla(a, b, -1), boyu = a => Math.hypot(a[0], a[1], a[2]);
    const alan = (a, b, c) => { const p = fark(b, a), q = fark(c, a); return Math.hypot(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]) / 2; };
    const TM = Math.max(...C.map(c => c.R)) / cl, NK = [], sin2 = [1e9, 1e9, -1e9, -1e9], agiz = [];
    C.forEach((c, ci) => { c.p.forEach((v, i) => { if (i % 2 === 0 || i === c.p.length - 1) NK.push(v[0], v[1], v[2], c.R); for (const j of [0, 1]) { sin2[j] = Math.min(sin2[j], v[j] - c.R * c.ct[i] ** 0); sin2[2 + j] = Math.max(sin2[2 + j], v[j] + c.R); } }); c.uc.forEach((e, s) => { if (e) agiz.push({ ci, e, p: c.p[s ? c.p.length - 1 : 0], r: c.r }); }); });
    for (const f of FL) for (const u of f.uc) for (const d of [0, -f.t]) { const v = fl3(f, u.x, u.y, d); for (const j of [0, 1]) { sin2[j] = Math.min(sin2[j], v[j]); sin2[2 + j] = Math.max(sin2[2 + j], v[j]); } }
    const nk = new Float32Array(NK), uzak = q => { let m = 1e9; for (let i = 0; i < nk.length; i += 4) { const x = nk[i] - q[0], y = nk[i + 1] - q[1], z = nk[i + 2] - q[2], d = Math.sqrt(x * x + y * y + z * z) - nk[i + 3]; if (d < m) m = d; } return m; };
    const YN = [[0, 0, -1]], tM = Math.PI / 2 - yat; for (const [t, n] of [[tM * .35, 8], [tM * .7, 16], [tM, 24]]) for (let a = 0; a < n; a++) { const f = 2 * Math.PI * a / n; YN.push([Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), -Math.cos(t)]); }
    const ACI = YN.map(a => YN.map(b => Math.acos(Math.min(1, dot(a, b)))));
    for (const f of FL) f.cap = Math.max(...f.A.flat().map(q => Math.hypot(...q))) + f.t + (f.kon ? f.kon.boy : 0);
    // isin: { L: acik boy, tabla, engel, flans }. kendi: isinin ciktigi flans
    function isin(ci, a, d, g, kendi) {
      let s = 0, engel = false;
      for (let k = 0; k < 400; k++) {
        const q = topla(a, d, s); if (q[2] <= z0 + .05) return { L: s, tabla: true, engel };
        if (d[2] > -.999 && (q[0] < sin2[0] || q[1] < sin2[1] || q[0] > sin2[2] || q[1] > sin2[3])) return null;
        for (const p of agiz) { const v = fark(q, p.p), t = dot(v, p.e); if (t < .3 || t > 30) continue; if (p.ci === ci ? Math.hypot(v[0], v[1]) < TM + K0 + 3 : boyu(topla(v, p.e, -t)) < p.r + kalin(g, s) / 2 + 1) { if (d[2] > -.999) return null; engel = true; } }
        if (AY) for (const a of AY.yer) if (Math.hypot(q[0] - a[0], q[1] - a[1]) < AY.rh + kalin(g, s) / 2 + .5) { if (d[2] > -.999) return null; engel = true; }
        let D = uzak(q); if (D < .1) return { L: s, tabla: false, engel };
        for (const f of FL) { if (f === kendi || f.bilezik && f.por[0].ci === ci) continue; const w = fark(q, f.o); if (boyu(w) - f.cap > D) continue; const dd = dot(w, f.e), v = flAlan(f, dot(w, f.a), dot(w, f.b), dd); if (v < .1) return s && dd > -1.2 ? null : { L: s, tabla: false, engel, flans: f }; if (v < D) D = v; } // on yuze oturulmaz
        s += Math.max(.35, D);
      }
      return null;
    }
    const [SC, TC] = G.sc || [15, 200];
    let ribTabla = 0, ribTop = 0, ribFlans = 0; const ribBol = [];
    // plakanin V uclari da kanal alti sirti gibi rible tasinir
    // flanssiz portun ince bilezigi borunun parcasidir: ayri rib almaz, borunun ribi agza kadar surer
    for (const f of FL) f.bilezik = f.por.length === 1 && !f.civ.length && !f.etek && !f.por[0].vr && !(f.por[0].pay > .01);
    const FR = FL.flatMap(f => f.bilezik ? [] : f.uc.map(u => { const n = 9, eh = Math.hypot(f.e[0], f.e[1]), R = u.gen / 2, ucu = R * Math.max(1, eh / cl), al = Array.from({ length: n }, (_, i) => -f.t * i / (n - 1)), yakinP = f.por.reduce((p, q) => Math.abs(q.x - u.x) < Math.abs(p.x - u.x) ? q : p); return { f, ci: yakinP.ci, R, gen: Math.min(20, .73 * u.gen), p: al.map(d => fl3(f, u.x, u.y + ucu, d)), t: al.map(() => f.e), ct: al.map(() => Math.max(eh, cl * 1.05)), hh: al.map(d => -d), w: [] }; }));
    [...C.map((c, i) => [c, i]), ...FR.map(c => [c, c.ci])].forEach(([c, ci]) => {
      const n = c.p.length, son = n - 1, al = []; for (let i = 0; i < n; i++) if (i % 2 === 0 || i === son) al.push(i);
      const ger = i => c.ct[i] > cl * 1.02; // alt sirti destek isteyen ornek
      for (let g = 0; g < al.length; g++) {
        if (!ger(al[g])) continue; const id = []; while (g < al.length && ger(al[g])) id.push(al[g++]);
        // kisa bolum tek cubuk olmasin: iki yana dogru en az 2.5 kalinlik uzatilir
        if (!G.sutun) for (let a = al.indexOf(id[0]), b = al.indexOf(id.at(-1)); c.hh[al[b]] - c.hh[al[a]] < 2.5 * tMin && (a > 0 || b + 1 < al.length);) { if (a > 0) id.unshift(al[--a]); if (b + 1 < al.length) id.push(al[++b]); }
        const N0 = id.map(i => { const t = c.t[i], ct = c.ct[i], u = ct > 1e-6 ? [-t[2] * t[0] / ct, -t[2] * t[1] / ct, ct] : [0, 0, 1], ucu = c.R * Math.max(1, ct / cl), g = genislik(c, i); return { g, u, a: topla(c.p[i], u, -ucu), hh: c.hh[i] }; }), m = N0.length;
        const w = N0.map((x, k) => (k ? (x.hh - N0[k - 1].hh) / 2 : 0) + (k + 1 < m ? (N0[k + 1].hh - x.hh) / 2 : 0) + .1), IS = N0.map(x => YN.map(d => isin(ci, x.a, d, x.g, c.f))), YK = 2, ZR = IS.map(I0 => { // yakindaki flansa zorla: en kisa yolun YK katina kadar uzaktaki flans sayilir
        if (!(G.flans && G.flans.rib)) return 0; const en = Math.min(...I0.map(q => q ? q.L : 1e9)); return I0.some(q => q && q.flans && q.L <= YK * en + 4) ? YK * en + 4 : 0; });
        const bed = (k, d) => { const q = IS[k][d]; return q ? w[k] * (q.L + 1) * kalin(N0[k].g, q.L) / tMin * (q.tabla ? 1.8 : 1) * (q.engel ? 4 : 1) * (ZR[k] && !(q.flans && q.L <= ZR[k]) ? 12 : 1) : 1e7; };
        // ayak sicramasi: komsu noktalarin ayaklari birbirinden kopmasin, tabla/cidar gecisi az olsun
        const AY = IS.map((I0, k) => I0.map((q, d) => q && topla(N0[k].a, YN[d], q.L))), sic = (k, e, d) => { const p = AY[k - 1][e], q = AY[k][d]; if (G.sutun || !p || !q) return 0; return SC * Math.max(0, boyu(fark(p, q)) - 1.6 * boyu(fark(N0[k].a, N0[k - 1].a))) + (IS[k - 1][e].tabla !== IS[k][d].tabla ? TC : 0); };
        let M = YN.map((_, d) => bed(0, d)); const geri = []; for (let k = 1; k < m; k++) { const y = [], b = []; for (let d = 0; d < YN.length; d++) { let en = 1e12, j = 0; for (let e = 0; e < YN.length; e++) { const x = M[e] + 9 * ACI[e][d] + (!G.sutun && ACI[e][d] > .5 ? 1e6 : sic(k, e, d)); if (x < en) { en = x; j = e; } } y.push(en + bed(k, d)); b.push(j); } M = y; geri.push(b); }
        const sec = [M.indexOf(Math.min(...M))]; for (let k = m - 2; k >= 0; k--) sec.unshift(geri[k][sec[0]]);
        // ayaklari komsusundan kopan dar bolum tek basina serit olur, yaninda pencere kalir: komsusuna katilir ya da genisletilir
        if (!G.sutun) for (let tur = 0; tur < 8; tur++) {
          const GEN = 3.5 * tMin, bol = S => { const o = []; for (let k = 0, a = 0; k < m; k++) if (k + 1 === m || (() => { const p = AY[k][S[k]], q = AY[k + 1][S[k + 1]]; return !p || !q || boyu(fark(p, q)) > 4 * boyu(fark(N0[k].a, N0[k + 1].a)) + 2.5; })()) { o.push([a, k]); a = k + 1; } return o; };
          const dar = S => bol(S).filter(([a, b]) => N0[b].hh - N0[a].hh < GEN).length, bedT = S => S.reduce((t, d, k) => t + bed(k, d), 0), B = bol(sec); if (B.length < 2) break;
          const n0 = dar(sec); if (!n0) break; let iyi = null, en = 1e9; const b0 = bedT(sec), dene = S => { if (S.some((d, k) => !IS[k][d] || IS[k][d].engel && !IS[k][sec[k]].engel)) return; const n = dar(S), b = bedT(S); if (n < n0 && b < 2.5 * b0 && b < en) { en = b; iyi = S; } };
          B.forEach(([a, b], i) => { if (N0[b].hh - N0[a].hh >= GEN) return; for (const kom of [i ? a - 1 : -1, i + 1 < B.length ? b + 1 : -1]) if (kom >= 0) dene(sec.map((d, k) => k >= a && k <= b ? sec[kom] : d));
            for (const [x, y] of [[-1, 0], [0, 1], [-1, 1]]) { let p = a, q = b; while (N0[q].hh - N0[p].hh < GEN && (x && p > 0 || y && q + 1 < m)) { if (x && p > 0) p--; if (y && q + 1 < m) q++; } dene(sec.map((d, k) => k >= p && k < a ? sec[a] : k > b && k <= q ? sec[b] : d)); } });
          if (G.ayik) console.log('dar serit', c.ad || 'flans', B.map(([a, b]) => (N0[b].hh - N0[a].hh).toFixed(1)).join(' '), iyi ? 'duzeldi' : 'KALDI'); if (!iyi) break; iyi.forEach((d, k) => { sec[k] = d; });
        }
        const X = N0.map((x, k) => ({ ...x, d: YN[sec[k]], ...IS[k][sec[k]] })); for (const x of X) { x.b = topla(x.a, x.d, x.L); x.t = kalin(x.g, x.L); x.ic = topla(x.a, x.u, .7 * x.t); }
        // surekli parcalar
        for (let a = 0; a < m;) { let b = a; while (b + 1 < m && dot(X[b].d, X[b + 1].d) > .8 && (!G.sutun || boyu(fark(X[b].b, X[b + 1].b)) < 5 * boyu(fark(X[b].a, X[b + 1].a)) + 2)) b++; ribBol.push(X[b].hh - X[a].hh); perde(c, yumusat(ci, X.slice(a, b + 1), c.f)); a = b + 1; }
      }
    });
    // komsu yonlerin ortalamasi alinir; ortalama yine izinli koninin icindedir. Yeni isin uygun degilse daha az gecis denenir
    function yumusat(ci, X, kendi) {
      const m = X.length; if (!G.yumusak || m < 3) return X;
      for (const kac of G.yumusak > .9 ? [Math.round(40 * Math.min(4, (G.yumusak / 1.2) ** 2)), 16, 6, 2] : [6, 2]) {
        let D = X.map(x => x.d), T = X.map(x => x.t); const ort = (A, k) => A[Math.max(0, k - 1)] + 2 * A[k] + A[Math.min(m - 1, k + 1)];
        for (let q = 0; q < kac; q++) { D = D.map((_, k) => { const v = [0, 1, 2].map(i => ort(D.map(d => d[i]), k)), l = boyu(v); return v.map(x => x / l); }); T = T.map((_, k) => ort(T, k) / 4); }
        const Y = X.map((x, k) => { const q = isin(ci, x.a, D[k], x.g, kendi); if (!q || q.engel && !x.engel || x.flans && !q.flans && G.flans && G.flans.rib || q.L > 1.5 * x.L + 3) return null; const t = Math.max(tMin, T[k]); return { ...x, flans: null, ...q, d: D[k], t, b: topla(x.a, D[k], q.L), ic: topla(x.a, x.u, .7 * t) }; });
        if (Y.every(Boolean) && Y.reduce((t, y) => t + y.L, 0) < 1.15 * X.reduce((t, x) => t + x.L, 0) + 1) return Y;
      }
      return X;
    }
    function perde(c, X) {
      const m = X.length, ist = (x, s) => topla(x.a, x.d, s), tam = X.reduce((t, x, k) => k ? t + alan(X[k - 1].a, x.a, x.b) + alan(X[k - 1].a, x.b, X[k - 1].b) : t, 0); if (Math.max(...X.map(x => x.L)) < .4) return;
      let en = { al: tam, ayak: X.map((_, k) => k), s: X.map(x => x.L) };
      // n sutun: aradaki noktalar en yakin sutunun kenarina egimle yaslanir
      const uz = X[m - 1].hh - X[0].hh, ort = X.reduce((t, x) => t + x.L, 0) / m, gen = Math.max(2 * Math.max(...X.map(x => x.t)), ort / 7);
      if (G.sutun) for (let n = 1; n * gen < uz * .8 && n < 12; n++) {
        const ayak = [], s = []; let ok = true, A = 0;
        for (let k = 0; k < m && ok; k++) {
          const h = X[k].hh - X[0].hh, me = (Math.min(n - 1, Math.floor(h / uz * n)) + .5) * uz / n; if (Math.abs(h - me) <= gen / 2 + .01) { ayak.push(k); s.push(X[k].L); continue; }
          const kn = me + Math.sign(h - me) * gen / 2; let j = k; const y = h > me ? -1 : 1; while (j + y >= 0 && j + y < m && (X[j].hh - X[0].hh - kn) * -y > .01) j += y; // sutunun kenar ornegi
          let q = 0; for (; q <= X[j].L; q += .25) { const v = fark(ist(X[j], q), X[k].a); if (-v[2] >= tn * Math.hypot(v[0], v[1])) break; } if (q > X[j].L || j === k) ok = false; ayak.push(j); s.push(q);
        }
        if (!ok) continue; for (let k = 1; k < m; k++) { const p = ist(X[ayak[k - 1]], s[k - 1]), q = ist(X[ayak[k]], s[k]); A += alan(X[k - 1].a, X[k].a, q) + (ayak[k] === ayak[k - 1] || ayak[k] === k || ayak[k - 1] === k - 1 ? alan(X[k - 1].a, q, p) : 0); }
        if (A < en.al * .92) en = { al: A, ayak, s };
      }
      // ucgenler. Uclar hedefin icine biraz gomulur
      const gom = k => { const x = X[en.ayak[k]], tamMi = en.ayak[k] === k; return topla(ist(x, en.s[k]), tamMi ? x.d : [0, 0, 0], x.tabla ? 1 : Math.min(3, .6 * x.t + 1)); }, ek = (a, b, d, i, j, k) => { if (alan(a, b, d) > 1e-3) c.w.push([a, b, d, X[i].t / 2, X[j].t / 2, X[k].t / 2]); }, A = en.ayak; for (const x of X) { kEn = Math.min(kEn, x.t); kCok = Math.max(kCok, x.t); }
      if (m === 1) { const y = [X[0].d[1] || .3, -X[0].d[0] || .3, 0], l = boyu(y), z = y.map(v => v / l * .3); ek(topla(X[0].ic, z), topla(X[0].ic, z, -1), gom(0), 0, 0, 0); }
      for (let k = 1; k < m; k++) { const p = gom(k - 1), q = gom(k), ayri = en.ayak[k] !== k && en.ayak[k - 1] !== k - 1 && en.ayak[k] !== en.ayak[k - 1]; ek(X[k - 1].ic, X[k].ic, q, k - 1, k, A[k]); if (!ayri) ek(X[k - 1].ic, q, p, k - 1, A[k], A[k - 1]); else ek(X[k - 1].ic, X[k].ic, p, k - 1, k, A[k - 1]); }
      for (const x of X) if (x.flans && x.L > .4) { (c.in = c.in || new Set()).add(x.flans); ribFlans += en.al / m; }
      ribTop += en.al; if (X.some(x => x.tabla)) ribTabla += en.al * X.filter(x => x.tabla).length / m;
    }
    for (const c of C) c.uc.forEach((e, s) => { if (e && e[2] < -cl) { const q = c.p[s ? c.p.length - 1 : 0][2]; if (q > z0 + .5) uyari.push(`${c.ad}: the ${s ? 'outlet' : 'inlet'} faces down ${(q - z0).toFixed(0)} mm above the plate and needs support.`); } });
    // ust plakanin alt konisi kapanmadan kanal bukulurse koninin ucu bosta kalir
    let sarkNot = ''; const bukuk = new Set(); let duzGer = 0; for (const g of FL) if (g.kon) g.por.forEach((p, i) => {
      const c = C[p.ci], yol = p.s ? [...c.p].reverse() : c.p, ek = r => { for (const q of yol) { const w = fark(q, g.o), dd = -dot(w, g.e); if (dd >= r) return [dot(w, g.a) - p.x, dot(w, g.b) - p.y]; } return null; };
      let gerek = 0; konDer(g, p, c.R, (x, y, der) => { const k = ek(der); if (k && -(x * k[0] + y * k[1]) > 3) gerek = Math.max(gerek, der); });
      if (gerek) { bukuk.add(c.ad); duzGer = Math.max(duzGer, Math.ceil(gerek / c.r * 5) / 10); }
    });
    if (duzGer) sarkNot = `${[...bukuk].join(', ')}: bends before the flange underside closes and leaves a thin hanging tip. Give the ports more room below the flange or use a smaller flange offset.`; // yalniz uc gercekten kaldiysa yazilir
    // noktanin ucgene uzakligi eksi en yakin noktadaki yari kalinlik
    function ucgenUzak(p, a, b, c, ra, rb, rc) {
      const ab = fark(b, a), ac = fark(c, a), ap = fark(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return boyu(ap) - ra;
      const bp = fark(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return boyu(bp) - rb;
      const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); return boyu(topla(ap, ab, -t)) - ra - t * (rb - ra); }
      const cp = fark(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return boyu(cp) - rc;
      const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); return boyu(topla(ap, ac, -t)) - ra - t * (rc - ra); }
      const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const t = (d4 - d3) / (d4 - d3 + d5 - d6); return boyu(topla(bp, fark(c, b), -t)) - rb - t * (rc - rb); }
      const k = 1 / (va + vb + vc); return boyu(topla(topla(ap, ab, -vb * k), ac, -vc * k)) - ra - vb * k * (rb - ra) - vc * k * (rc - ra);
    }
    // --- izgara
    hb(.02, 'Volume');
    const [nx, ny, nz] = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), N = nx * ny * nz, ix = (x, y, z) => x + nx * (y + ny * z), F9 = () => new Float32Array(N).fill(99);
    const ust = F9(), duz = F9(), ic = F9(), own = F9(), icK = F9(), rib = F9(), kanA = F9(), en = F9();
    const ar = (a, i, y) => Math.max(0, Math.min([nx, ny, nz][i] - 1, (y < 0 ? Math.floor : Math.ceil)((a - lo[i]) / h)));
    const azalt = (A, B) => { for (let m = 0; m < N; m++) if (B[m] < A[m]) A[m] = B[m]; };
    // sicak donguler kendi kucuk islevlerinde durur: kur cok buyuk oldugu icin tarayici derleyicisi onu hizli koda cevirmez
    const segCiz = (c, a, t, L, u, ca, sa, g0, g1, X0, X1, Y0, Y1, Z0, Z1) => {
        for (let z = Z0; z <= Z1; z++) for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
          const vx = lo[0] + x * h - a[0], vy = lo[1] + y * h - a[1], vz = lo[2] + z * h - a[2]; let s = vx * t[0] + vy * t[1] + vz * t[2]; if (s < 0 && !g0) s = 0; if (s > L && !g1) s = L;
          const qx = vx - s * t[0], qy = vy - s * t[1], qz = vz - s * t[2], d2 = qx * qx + qy * qy + qz * qz, m = x + nx * (y + ny * z); if (d2 >= en[m]) continue; en[m] = d2;
          const D = Math.sqrt(d2), A = qx * u[0] + qy * u[1] + qz * u[2], B = Math.sqrt(Math.max(0, d2 - A * A)), i = c.damla && A > D * ca ? A * ca + B * sa - c.r : D - c.r, o = -A > D * ca ? -A * ca + B * sa - c.R : D - c.R;
          icK[m] = i; own[m] = Math.min(i - c.et, o);
        }
    };
    for (const c of C) {
      const n = c.p.length, rc = T + K + 2 * h; own.fill(99); icK.fill(99); rib.fill(99); en.fill(1e9);
      for (let j = 0; j + 1 < n; j++) {
        const a = c.p[j], b = c.p[j + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); if (L < 1e-9) continue; const t = d.map(x => x / L), ct = Math.hypot(t[0], t[1]), u = ct > 1e-6 ? [-t[2] * t[0] / ct, -t[2] * t[1] / ct, ct] : [0, 0, 0];
        const ca = Math.min(1, cl / Math.max(ct, 1e-9)), sa = Math.sqrt(1 - ca * ca), g0 = j === 0 && c.uc[0], g1 = j + 2 === n && c.uc[1]; // ca: damla tegetinin acisi
        const X0 = ar(Math.min(a[0], b[0]) - rc, 0, -1), X1 = ar(Math.max(a[0], b[0]) + rc, 0, 1), Y0 = ar(Math.min(a[1], b[1]) - rc, 1, -1), Y1 = ar(Math.max(a[1], b[1]) + rc, 1, 1), Z0 = ar(Math.min(a[2], b[2]) - rc, 2, -1), Z1 = ar(Math.max(a[2], b[2]) + rc, 2, 1);
        segCiz(c, a, t, L, u, ca, sa, g0, g1, X0, X1, Y0, Y1, Z0, Z1);
      }
      ribCiz(c.w); inenKes(c);
      c.uc.forEach((e, s) => { if (e) onKes(c, e, s, (m, d) => { if (own[m] < d) own[m] = d; if (rib[m] < d) rib[m] = d; }); });
      azalt(duz, own); azalt(kanA, own); azalt(duz, rib); azalt(ic, icK);
    }
    for (const o of DL) { const g = o.r + 4 * h, u = o.ayak ? tabanK + 3 : o.boy, x0 = [0, 1, 2].map(i => ar(Math.min(o.p[i] + 6 * o.e[i], o.p[i] - u * o.e[i]) - g, i, -1)), x1 = [0, 1, 2].map(i => ar(Math.max(o.p[i] + 6 * o.e[i], o.p[i] - u * o.e[i]) + g, i, 1)); for (let z = x0[2]; z <= x1[2]; z++) for (let y = x0[1]; y <= x1[1]; y++) for (let x = x0[0]; x <= x1[0]; x++) { const w = [lo[0] + x * h - o.p[0], lo[1] + y * h - o.p[1], lo[2] + z * h - o.p[2]], t = dot(w, o.e), v = Math.max(boyu(topla(w, o.e, -t)) - o.r, -t - u), m = ix(x, y, z); if (v < ic[m]) ic[m] = v; } }
    // plaka hucreleri: is(m, x, y, d)
    function flGez(f, pay, on, is, dip) {
      const uz = f.t + (f.kon ? f.kon.boy : 0) + pay, x0 = [1e9, 1e9, 1e9], x1 = [-1e9, -1e9, -1e9]; for (const D of f.A) for (const q of D) for (const d of [on, -uz]) { const v = fl3(f, q[0], q[1], d); for (let i = 0; i < 3; i++) { x0[i] = Math.min(x0[i], v[i] - pay); x1[i] = Math.max(x1[i], v[i] + pay); } }
      const a = x0.map((v, i) => ar(v, i, -1)), b = x1.map((v, i) => ar(v, i, 1)); if (dip) a[2] = 0; for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) { const w0 = lo[0] + x * h - f.o[0], w1 = lo[1] + y * h - f.o[1], w2 = lo[2] + z * h - f.o[2], d = w0 * f.e[0] + w1 * f.e[1] + w2 * f.e[2]; if (d > on || d < -uz) continue; const v = is(ix(x, y, z), w0 * f.a[0] + w1 * f.a[1] + w2 * f.a[2], w0 * f.b[0] + w1 * f.b[1] + w2 * f.b[2], d); if (v > 7 + 2 * h) x += (v - 7 - 2 * h) / (1.6 * h) | 0; }
    }
    for (const f of FL) {
      if (FR.some(c => c.f === f)) { rib.fill(99); for (const c of FR) if (c.f === f) { ribCiz(c.w); inenKes(c); } flGez(f, K + 2 * h, 30, (m, x, y, d) => { if (rib[m] < d) rib[m] = d; }, true); azalt(duz, rib); }
      flGez(f, 5 + 2 * h, 5 + 2 * h, (m, x, y, d) => { const v = flAlan(f, x, y, d); if (v < duz[m]) duz[m] = v; if (v < kanA[m]) kanA[m] = v; return v; });
    }
    // flansa oturan ribin gomulu ucu on yuzden tasmasin
    function inenKes(c) { if (c.in) for (const f of c.in) flGez(f, 1, 4, (m, x, y, d) => { if (d > -h && rib[m] < d) rib[m] = d; }); }
    function ribCiz(L0) {
      for (const [a, b, d, ra, rb, rd] of L0) {
        const yr = Math.max(ra, rb, rd), e = yr + K + h, x0 = [0, 1, 2].map(i => ar(Math.min(a[i], b[i], d[i]) - e, i, -1)), x1 = [0, 1, 2].map(i => ar(Math.max(a[i], b[i], d[i]) + e, i, 1)), p = fark(b, a), q = fark(d, a), n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = boyu(n);
        for (let z = x0[2]; z <= x1[2]; z++) for (let y = x0[1]; y <= x1[1]; y++) for (let x = x0[0]; x <= x1[0]; x++) { const v = [lo[0] + x * h, lo[1] + y * h, lo[2] + z * h], m = ix(x, y, z), s = Math.abs((v[0] - a[0]) * n[0] + (v[1] - a[1]) * n[1] + (v[2] - a[2]) * n[2]) / l; if (s > e || s - yr >= rib[m]) continue; const f = ucgenUzak(v, a, b, d, ra, rb, rd); if (f < rib[m]) rib[m] = f; }
      }
    }
    // onceki kurulusta ince bulunan yerler: en az cidara tamamlayan kureler
    if (G.ekle) kureCiz(G.ekle.map(q => { const r = tMin / 2 + .25, p = q.slice(); for (const c of C) c.uc.forEach((e, s) => { if (!e) return; const w = fark(p, c.p[s ? c.p.length - 1 : 0]), t = dot(w, e); if (t > -r && t < r + 1 && boyu(w) < 40) for (let j = 0; j < 3; j++) p[j] -= (t + r) * e[j]; }); if (p[2] < z0 + r) p[2] = z0 + r; return [...p, r]; }), [duz, kanA], [nx, ny, nz], lo, h);
    hb(.22, 'Blending');
    ust.set(duz); // yuvarlatma tek yerde yapilir: asagidaki bosluk doldurma
    // port agzinin onundeki dilim: duzlem disina tasan malzeme kesilir
    function onKes(c, e, s, is) {
      const p = c.p[s ? c.p.length - 1 : 0], eh = Math.hypot(e[0], e[1]), g = T + K + 4 * h, X = [0, 1].map(i => [ar(p[i] - g, i, -1), ar(p[i] + g, i, 1)]);
      for (let z = 0; z < nz; z++) for (let y = X[1][0]; y <= X[1][1]; y++) for (let x = X[0][0]; x <= X[0][1]; x++) {
        const vx = lo[0] + x * h - p[0], vy = lo[1] + y * h - p[1], vz = lo[2] + z * h - p[2], d = vx * e[0] + vy * e[1] + vz * e[2]; if (d <= -h || eh < .3 && Math.abs(vz) > g || vz > g) continue; const q = Math.max(0, Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - d * d)) - c.R - .5); is(ix(x, y, z), d, d - q * q / (2 * Math.max(1, G.bosluk || 0)));
      }
    }
    const parca = f => { const g = new Uint8Array(N), y = new Int32Array(N); let s = 0; for (let i = 0; i < N; i++) { if (g[i] || f[i] >= 0 || ic[i] <= 0) continue; let b = 0, e = 0; y[e++] = i; g[i] = 1; while (b < e) { const m = y[b++]; for (const q of [m - 1, m + 1, m - nx, m + nx, m - nx * ny, m + nx * ny]) if (q >= 0 && q < N && !g[q] && f[q] < 0 && ic[q] > 0) { g[q] = 1; y[e++] = q; } } if (e > 30) s++; } return s; };
    // --- taban plakasi: tum ayaklari birlestirir
    let TB = null; if (tabanK > 0) {
      const iz = []; for (let z = 0, m = 0; z < nz; z++) { if (lo[2] + z * h > z0 + tabanK + 1) break; for (let y = 0; y < ny; y++) { let a = -1, b = -1; for (let x = 0; x < nx; x++, m++) if (duz[m] < 0) { if (a < 0) a = x; b = x; } if (a >= 0) iz.push([lo[0] + a * h, lo[1] + y * h], [lo[0] + b * h, lo[1] + y * h]); } }
      const et0 = []; for (const f of FL) for (const q of f.A.flat()) for (const d of [0, -f.t]) { const v = fl3(f, q[0], q[1], d); if (v[2] < z0 + tabanK + 1) (f.etek ? et0 : iz).push([v[0], v[1]]); }
      if (AY) for (const q of AY.yer) for (let i = 0; i < 64; i++) et0.push([q[0] + AY.rb * Math.cos(i * Math.PI / 32), q[1] + AY.rb * Math.sin(i * Math.PI / 32)]);
      if (iz.length) { let Z = zarf(iz), pay = Math.max(2, G.minEt * .7); Z = zarf(Z.flatMap(q => Array.from({ length: 48 }, (_, i) => [q[0] + pay * Math.cos(i * Math.PI / 24), q[1] + pay * Math.sin(i * Math.PI / 24)])).concat(et0));
        const sade = Z => zarf(Z).filter((q, i, A) => { const r = A[(i + 1) % A.length]; return Math.hypot(q[0] - r[0], q[1] - r[1]) > .02; }), Z0 = sade(Z); // Z0: port duzlemleriyle kesilmeden once
        for (const c of C) c.uc.forEach((e, s) => { if (!e || Math.abs(e[2]) > .01) return; const p = c.p[s ? c.p.length - 1 : 0]; Z = kes2(Z, e[0], e[1], e[0] * p[0] + e[1] * p[1]); });
        Z = sade(Z); TB = { o: [0, 0, z0], e: [0, 0, -1], a: [1, 0, 0], b: [0, 1, 0], t: tabanK, A: [Z], zar: Z, por: [], uc: [], kon: null, taban: true, kos: kosBul([Z]) }; TB.dis = { ...TB, A: [Z0], kos: kosBul([Z0]) };
        flGez(TB, 5, 5, (m, x, y, d) => { const v = flAlan(TB, x, y, d); if (v < ust[m]) ust[m] = v; if (v < duz[m]) duz[m] = v; if (v < kanA[m]) kanA[m] = v; }); }
    }
    // --- dar bosluklar. Isaretli uzaklik: yuzeye en yakin nokta 8 taramayla tasinir
    function uzaklik(f) {
      const X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), d = new Float32Array(N).fill(1e9), w = nx * ny;
      const YQ = Int32Array.of(1, -1, nx, -nx, w, -w), sinir = (m, x, y, z) => {
        const a = f[m], i = a < 0; if (f[m + 1] < 0 === i && f[m - 1] < 0 === i && f[m + nx] < 0 === i && f[m - nx] < 0 === i && f[m + w] < 0 === i && f[m - w] < 0 === i) return; let en = 9, bx = 0, by = 0, bz = 0;
        for (let c = 0; c < 6; c++) { const q = YQ[c], k = c >> 1, b = f[m + q]; if (b < 0 === i) continue; const t = a / (a - b); if (t < en) { en = t; const g = q > 0 ? t : -t; bx = k === 0 ? g : 0; by = k === 1 ? g : 0; bz = k === 2 ? g : 0; } }
        if (en > 2) return; const g0 = (f[m + 1] - f[m - 1]) / 2, g1 = (f[m + nx] - f[m - nx]) / 2, g2 = (f[m + w] - f[m - w]) / 2, g = g0 * g0 + g1 * g1 + g2 * g2; if (g > 1e-9) { const k = a / g; if (Math.abs(k) * Math.sqrt(g) <= en + .01) { bx = -k * g0; by = -k * g1; bz = -k * g2; } }
        X[m] = x + bx; Y[m] = y + by; Z[m] = z + bz; d[m] = bx * bx + by * by + bz * bz;
      };
      for (let z = 1; z + 1 < nz; z++) for (let y = 1; y + 1 < ny; y++) for (let x = 1, m = ix(1, y, z); x + 1 < nx; x++, m++) sinir(m, x, y, z);
      const tara = t => { const sx = t & 1 ? -1 : 1, sy = t & 2 ? -1 : 1, sz = t & 4 ? -1 : 1;
        for (let c = 0, z = sz > 0 ? 0 : nz - 1; c < nz; c++, z += sz) for (let b = 0, y = sy > 0 ? 0 : ny - 1; b < ny; b++, y += sy) { let m = ix(sx > 0 ? 0 : nx - 1, y, z); for (let a = 0, x = sx > 0 ? 0 : nx - 1; a < nx; a++, x += sx, m += sx) for (let k = 0; k < 3; k++) { if (k === 0 ? !a : k === 1 ? !b : !c) continue; const q = m - (k === 0 ? sx : k === 1 ? sy * nx : sz * w); if (d[q] > 1e8) continue; const e0 = X[q] - x, e1 = Y[q] - y, e2 = Z[q] - z, e = e0 * e0 + e1 * e1 + e2 * e2; if (e < d[m]) { d[m] = e; X[m] = X[q]; Y[m] = Y[q]; Z[m] = Z[q]; } } } }; for (let t = 0; t < 8; t++) tara(t);
      for (let m = 0; m < N; m++) d[m] = Math.sqrt(d[m]) * h * (f[m] < 0 ? -1 : 1); return d;
    }
    const ort3 = (F, kac) => { const kop = new Float32Array(N); for (const a of [1, nx, nx * ny]) for (let g = 0; g < kac; g++) { kop.set(F); for (let m = a; m < N - a; m++) F[m] = (kop[m - a] + kop[m] + kop[m + a]) / 3; } };
    // ribler ve gecisler hacimde ortalanir (standart sapma 0.6 ya da 1.2 mm); kanal cidarlari aynen kalir
    // buyuk degerde ince ribler erimesin: en cok 1.2 mm'lik ortalama ile birlesimi alinir, buyuk ortalama yalniz gecisleri doldurur
    if (G.yumusak) { const gec = s => Math.max(1, Math.round(s * s / (h * h) * 1.5)), sp = Float32Array.from(ust, v => Math.max(-5, Math.min(5, v))), s1 = Math.min(1.2, G.yumusak), g1 = gec(s1); ort3(sp, g1); const b = G.yumusak > 1.2 ? Float32Array.from(sp) : null; if (b) ort3(b, Math.max(1, gec(G.yumusak) - g1)); for (let m = 0; m < N; m++) sp[m] = Math.min(sp[m], b ? b[m] : 99, kanA[m]);
      // ust plakanin altindaki sivri kemer duzlesmesin: orada ortalama yok
      for (const f of FL) if (f.kon) flGez(f, 4, 0, (m, x, y, e) => { if (ust[m] >= 3.5) return; const w = Math.max(0, Math.min(1, (flAlan(f, x, y, e) - 1.5) / 2)); sp[m] = w * sp[m] + (1 - w) * Math.max(sp[m], Math.min(5, ust[m])); });
      ust.set(sp); }
    hb(.27, 'Filling gaps'); let dolgu = 0;
    if (G.bosluk > 0) (() => {
      const r = G.bosluk, w = nx * ny, ad = h * Math.cos(yat); // tepe yarim acisi 90 - yat
      const A = uzaklik(ust); for (let m = N - 1; m >= 0; m--) { const a = Math.max(0, A[m]) - r; A[m] = m + w < N ? Math.min(a, A[m + w] + ad) : a; } // damlanin sigdigi merkezler: A >= 0
      for (let m = 0; m < N; m++) A[m] = -A[m]; const B = uzaklik(A); for (let m = 0; m < N; m++) { const b = Math.max(0, B[m]) - r; B[m] = m >= w ? Math.min(b, B[m - w] + ad) : b; }
      // izgara hatasi kadar fark dolgu sayilmaz: farkin cevre ortalamasi kucukse uygulanmaz, gecis surekli kalir
      for (let m = 0; m < N; m++) { A[m] = Math.max(0, ust[m] + B[m]); B[m] = Math.min(1, A[m] / h); }
      ort3(B, 2);
      for (let m = 0; m < N; m++) if (A[m] > 0) { const y = ust[m] - A[m] * Math.max(0, Math.min(1, (B[m] - .12) / .25)); if (ust[m] > .3 * h && y < 0 && ic[m] > 0) dolgu += h * h * h; ust[m] = y; }
    })();
    for (const c of C) c.uc.forEach((e, s) => { if (!e) return; if (!flans(c, s)) onKes(c, e, s, (m, d, dk) => { const g = Math.min(dk, duz[m]); if (ust[m] < g) ust[m] = g; });
      const p = c.p[s ? c.p.length - 1 : 0]; let dolu = 0; for (let d = 2 * h; d < 25; d += h) for (let a = 0; a < 8; a++) { const x = Math.abs(e[2]) < .9 ? [e[1], -e[0], 0] : [1, 0, 0], l = Math.hypot(...x), X = x.map(v => v / l), Y = [e[1] * X[2] - e[2] * X[1], e[2] * X[0] - e[0] * X[2], e[0] * X[1] - e[1] * X[0]], q = p.map((v, i) => v + d * e[i] + c.r * .9 * (Math.cos(a * Math.PI / 4) * X[i] + Math.sin(a * Math.PI / 4) * Y[i])), g = q.map((v, i) => Math.round((v - lo[i]) / h)); if (g[0] >= 0 && g[1] >= 0 && g[2] >= 0 && g[0] < nx && g[1] < ny && g[2] < nz && q[2] > z0 && duz[ix(...g)] < -.3) dolu = 1; } if (dolu) uyari.push(`${c.ad}: a rib or the base blocks the ${s ? 'outlet' : 'inlet'}.`); });
    for (const f of FL) flGez(f, 6 + 2 * (G.bosluk || 0) + 2 * (G.yumusak || 0), 30, (m, x, y, d) => { if (d <= -h) return; const q = Math.max(0, flUz(f, x, y) - .5), g = Math.min(d - q * q / (2 * Math.max(1, G.bosluk || 0)), duz[m]); if (ust[m] < g) ust[m] = g; }, true);
    const f = ust; for (let z = 0, m = 0; z < nz; z++) { const t = z0 - (lo[2] + z * h); for (let q = 0; q < nx * ny; q++, m++) f[m] = Math.max(f[m], t); }
    // koseden degen hucreler doldurulur: her kupte dolu ve bos koseler kendi icinde kenardan bagli kalsin, ag yirtilmasin
    const onar = bosalt => {
      const ks = [0, 1, 2, 3, 4, 5, 6, 7].map(i => (i & 1) + nx * ((i >> 1 & 1) + ny * (i >> 2))), bagli = w => { if (!w) return true; let g = w & -w; for (let t = 0; t < 7; t++) for (let i = 0; i < 8; i++) if (g >> i & 1) for (const b of [1, 2, 4]) g |= w & 1 << (i ^ b); return g === w; }, kotu = new Uint8Array(256).map((_, w) => bagli(w) && bagli(255 ^ w) ? 0 : 1);
      let is = null; for (let t = 0; t < 40; t++) {
        const yeni = new Set(), bak = m => { let w = 0; for (let i = 0; i < 8; i++) if (f[m + ks[i]] < 0) w |= 1 << i; if (!kotu[w]) return; let en = 1e9, k = -1; for (let i = 0; i < 8; i++) if ((w >> i & 1) === (bosalt ? 1 : 0) && Math.abs(f[m + ks[i]]) < en) { en = Math.abs(f[m + ks[i]]); k = m + ks[i]; } f[k] = bosalt ? .2 * h : -.2 * h; for (const q of ks) if (k - q >= 0) yeni.add(k - q); };
        if (is) for (const m of is) { const x = m % nx, y = (m / nx | 0) % ny; if (x + 1 < nx && y + 1 < ny && m + ks[7] < N) bak(m); } else for (let z = 0; z + 1 < nz; z++) for (let y = 0; y + 1 < ny; y++) for (let x = 0, m = ix(0, y, z); x + 1 < nx; x++, m++) bak(m);
        if (!yeni.size) break; is = yeni;
      }
    };
    // disariya acilmayan bosluk doldurulur: icinde toz hapsolur
    let hapis = 0; (() => { const g = new Uint8Array(N), y = new Int32Array(N); let b = 0, e = 0; y[e++] = 0; g[0] = 1; while (b < e) { const m = y[b++]; for (const q of [m - 1, m + 1, m - nx, m + nx, m - nx * ny, m + nx * ny]) if (q >= 0 && q < N && !g[q] && f[q] >= 0) { g[q] = 1; y[e++] = q; } } for (let m = nx * ny * Math.ceil((z0 - lo[2]) / h + .5); m < N; m++) if (!g[m] && f[m] >= 0) { if (ic[m] > 0) hapis += h * h * h; f[m] = -.5 * h; } })();
    onar(false);
    const adet = parca(f); for (let m = 0; m < N; m++) if (-ic[m] > f[m]) f[m] = -ic[m];
    onar(true);
    // --- yuzey aglari
    hb(.43, 'Surface');
    let V = []; const HX = [], no = new Int32Array(N).fill(-1), KN = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) if (!(i >> j & 1)) KN.push([i, i | 1 << j]);
    const kose = [0, 1, 2, 3, 4, 5, 6, 7].map(i => (i & 1) + nx * ((i >> 1 & 1) + ny * (i >> 2 & 1)));
    (() => { for (let z = 0; z + 1 < nz; z++) for (let y = 0; y + 1 < ny; y++) for (let x = 0; x + 1 < nx; x++) {
      const m = ix(x, y, z); let w = 0; for (let i = 0; i < 8; i++) if (f[m + kose[i]] < 0) w |= 1 << i; if (w === 0 || w === 255) continue;
      let s = 0, X = 0, Y = 0, Z = 0; for (const [i, j] of KN) if ((w >> i & 1) !== (w >> j & 1)) { const a = f[m + kose[i]], b = f[m + kose[j]], t = a / (a - b); X += (i & 1) + t * ((j & 1) - (i & 1)); Y += (i >> 1 & 1) + t * ((j >> 1 & 1) - (i >> 1 & 1)); Z += (i >> 2) + t * ((j >> 2) - (i >> 2)); s++; }
      no[m] = V.length / 3; HX.push(x, y, z); V.push(lo[0] + (x + X / s) * h, lo[1] + (y + Y / s) * h, lo[2] + (z + Z / s) * h);
    } })();
    const I = [], ad = [1, nx, nx * ny]; (() => { for (let z = 1; z + 1 < nz; z++) for (let y = 1; y + 1 < ny; y++) for (let x = 1; x + 1 < nx; x++) { const m = ix(x, y, z), i0 = f[m] < 0; for (let e = 0; e < 3; e++) { if (i0 === f[m + ad[e]] < 0) continue; const u = ad[(e + 1) % 3], v = ad[(e + 2) % 3], a = no[m - u - v], b = no[m - v], c = no[m], d = no[m - u]; if (i0) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); } } })();
    // --- yumusatma: hacim koruyan Taubin gecisleri. Kanal ici, port agzi ve taban sabit.
    // Kanal eti eksene kesin mesafeyle korunur; rib kalinligi yuzeyden yuzeye isinla olculur, ince kalan yer iki yandan doldurulur.
    const oku = (A, x, y, z) => { x = Math.max(0, Math.min(nx - 1.001, (x - lo[0]) / h)); y = Math.max(0, Math.min(ny - 1.001, (y - lo[1]) / h)); z = Math.max(0, Math.min(nz - 1.001, (z - lo[2]) / h)); const i = x | 0, j = y | 0, k = z | 0, a = x - i, b = y - j, c = z - k, m = ix(i, j, k), w = nx * ny, L = q => (A[q] * (1 - a) + A[q + 1] * a) * (1 - b) + (A[q + nx] * (1 - a) + A[q + nx + 1] * a) * b; return L(m) * (1 - c) + L(m + w) * c; };
    const DP = []; for (const c of C) for (let j = 0; j + 1 < c.p.length; j++) { const a = c.p[j], d = fark(c.p[j + 1], a), L = boyu(d); if (L < 1e-9) continue; const t = d.map(x => x / L), ct = Math.hypot(t[0], t[1]), ca = Math.min(1, cl / Math.max(ct, 1e-9)); DP.push({ c, a, t, j, L, ca, sa: Math.sqrt(1 - ca * ca), u: ct > 1e-6 ? [-t[2] * t[0] / ct, -t[2] * t[1] / ct, ct] : [0, 0, 0], g0: j === 0 && c.uc[0], g1: j + 2 === c.p.length && c.uc[1] }); }
    const gn = [0, 0, 0], DC = DP.map(D => C.indexOf(D.c)); let gEt = 0, gC = -1;
    // en yakin kanalin dis cidarina isaretli mesafe (3 mm'den uzaksa 99); gn: disari yon, gEt: olculen et. Parcalar 4 mm'lik hucrelere gore onceden secilir
    const DF = new Float64Array(DP.length * 15); DP.forEach((D, i) => DF.set([...D.a, ...D.t, D.L, D.ca, D.sa, ...D.u, D.c.R, (D.g0 ? 1 : 0) + (D.g1 ? 2 : 0) + (D.c.damla ? 4 : 0), D.c.et], 15 * i));
    const EG = new Float64Array(DP.length * 6); DP.forEach((D, i) => [0, 1].forEach(s => { const T = D.c.t[D.j + s], k = dot(T, D.t); if (k > .7) for (let j = 0; j < 3; j++) EG[6 * i + 3 * s + j] = T[j] / k - D.t[j]; }));
    const yakinlar = new Map(), HK = 4;
    function yakin(x, y, z) {
      const i = Math.floor((x - lo[0]) / HK), j = Math.floor((y - lo[1]) / HK), k = Math.floor((z - lo[2]) / HK), g = (i + 8) + 1024 * ((j + 8) + 1024 * (k + 8)); let l = yakinlar.get(g); if (l) return l; l = [];
      const p = [lo[0] + (i + .5) * HK, lo[1] + (j + .5) * HK, lo[2] + (k + .5) * HK]; DP.forEach((D, n) => { const v = fark(p, D.a), s = Math.max(0, Math.min(D.L, dot(v, D.t))); if (boyu(topla(v, D.t, -s)) < D.c.R / cl + 3 + HK) l.push(15 * n); }); yakinlar.set(g, l); return l;
    }
    function kanalUzak(x, y, z, icte = 0, yalniz = -1) { // icte: et yerine delik yuzeyi; yalniz: tek kanal
      let en = 99, kD = -1, kA = 0, kB = 1, kU = 1, ky = 0, k0 = 0, k1 = 0, k2 = 0; const F = DF, Y = yakin(x, y, z);
      for (let n = 0; n < Y.length; n++) {
        const i = Y[n], f = F[i + 13]; if (yalniz >= 0 && DC[i / 15] !== yalniz) continue; const vx = x - F[i], vy = y - F[i + 1], vz = z - F[i + 2]; let s = vx * F[i + 3] + vy * F[i + 4] + vz * F[i + 5]; if (s < 0) { if (f & 1) continue; s = 0; } else if (s > F[i + 6]) { if (f & 2) continue; s = F[i + 6]; }
        const qx = vx - s * F[i + 3], qy = vy - s * F[i + 4], qz = vz - s * F[i + 5], d2 = qx * qx + qy * qy + qz * qz, ux = Math.sqrt(d2), R = F[i + 12] - icte * F[i + 14], ca = F[i + 7], sa = F[i + 8], A = qx * F[i + 9] + qy * F[i + 10] + qz * F[i + 11], B = Math.sqrt(Math.max(1e-12, d2 - A * A));
        let o = ux - R, y1 = 0; if (!icte && -A > ux * ca) { o = -A * ca + B * sa - R; y1 = -1; } else if (f & 4 && A > ux * ca) { o = A * ca + B * sa - R; y1 = 1; }
        if (o < en) { en = o; kD = i; kA = A; kB = B; kU = ux || 1; ky = y1; k0 = qx; k1 = qy; k2 = qz; }
      }
      if (kD < 0) return en;
      // parca duz degil: uclardaki yonlerle kubik egri. Ayak noktasi iki adimda oturur, dirsekte yuzey fasetsiz olur
      const i = kD, L = F[i + 6], e = i / 15 * 6, w = F[i + 13], ga = EG[e], gb = EG[e + 1], gc = EG[e + 2], ha = EG[e + 3], hb2 = EG[e + 4], hc2 = EG[e + 5]; let g = ((x - F[i]) * F[i + 3] + (y - F[i + 1]) * F[i + 4] + (z - F[i + 2]) * F[i + 5]) / L, qx = 0, qy = 0, qz = 0, t0 = 0, t1 = 0, t2 = 0;
      for (let k = 0; ; k++) {
        if (g < 0 && !(w & 1)) g = 0; if (g > 1 && !(w & 2)) g = 1; const c = Math.max(0, Math.min(1, g)), A = c * (1 - c) * (1 - c), B = c * c * (c - 1), A1 = (1 - c) * (1 - 3 * c), B1 = c * (3 * c - 2);
        qx = x - F[i] - L * (g * F[i + 3] + A * ga + B * ha); qy = y - F[i + 1] - L * (g * F[i + 4] + A * gb + B * hb2); qz = z - F[i + 2] - L * (g * F[i + 5] + A * gc + B * hc2);
        t0 = F[i + 3] + A1 * ga + B1 * ha; t1 = F[i + 4] + A1 * gb + B1 * hb2; t2 = F[i + 5] + A1 * gc + B1 * hc2; const l = 1 / Math.sqrt(t0 * t0 + t1 * t1 + t2 * t2); t0 *= l; t1 *= l; t2 *= l; if (k === 2) break; g += (qx * t0 + qy * t1 + qz * t2) / L;
      }
      const R = F[i + 12] - icte * F[i + 14], ux = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1e-9, ct = Math.sqrt(t0 * t0 + t1 * t1), ca = Math.min(1, cl / Math.max(ct, 1e-9)), sa = Math.sqrt(1 - ca * ca), u0 = ct > 1e-6 ? -t2 * t0 / ct : 0, u1 = ct > 1e-6 ? -t2 * t1 / ct : 0, u2 = ct > 1e-6 ? ct : 0, A = qx * u0 + qy * u1 + qz * u2; ky = !icte && -A > ux * ca ? -1 : w & 4 && A > ux * ca ? 1 : 0;
      if (ky) { const B = Math.sqrt(Math.max(1e-12, ux * ux - A * A)), a = ky * ca, b = sa / B; en = A * a + B * sa - R; gn[0] = a * u0 + b * (qx - A * u0); gn[1] = a * u1 + b * (qy - A * u1); gn[2] = a * u2 + b * (qz - A * u2); } else { en = ux - R; gn[0] = qx / ux; gn[1] = qy / ux; gn[2] = qz / ux; }
      gEt = F[i + 14] + en; gC = DC[i / 15];
      return en;
    }
    // --- kesin yuzeyler: taban, port duzlemi, plaka yani ve sirti, delikler. Her nokta ait oldugu yuzeye, kenardaki nokta iki yuzeyin kesisimine oturur;
    // kenari atlayan ag kenarlari tam kenarda bolunur. Boylece her ucgen tek yuzeyde kalir, kenar centiksiz cikar
    const YZ = []; {
      const acik = (g, x, y, d) => { const t = [flUz(g, x + .3, y) - flUz(g, x - .3, y), flUz(g, x, y + .3) - flUz(g, x, y - .3)], n = Math.hypot(...t) || 1; flUz(g, x, y); return oku(f, ...fl3(g, yk[0] + .8 * h * t[0] / n, yk[1] + .8 * h * t[1] / n, Math.max(-g.t, Math.min(0, d)))) > .25 * h; };
      YZ.push({ ad: 'Z', uz: p => p[2] - z0, pr: p => { p[2] = z0; }, ok: () => true });
      for (const g of [...FL, ...(TB ? [TB] : [])]) {
        const dd = p => dot(fark(p, g.o), g.e), xy = p => { const w = fark(p, g.o); return [dot(w, g.a), dot(w, g.b)]; }, kay = (p, v, k) => { for (let j = 0; j < 3; j++) p[j] -= k * v[j]; };
        if (!g.taban) YZ.push({ ad: 'P', g, uz: dd, pr: p => kay(p, g.e, dd(p)), ok: p => flUz(g, ...xy(p)) < .9 * h || TB && Math.abs(g.e[2]) < .01 && p[2] < z0 + tabanK + .9 * h });
        const gS = g.dis || g, et2 = g.taban ? FL.filter(f => f.etek) : []; YZ.push({ ad: 'S', g: gS, uz: p => flUz(gS, ...xy(p)), pr: p => { const [x, y] = xy(p); flUz(gS, x, y); for (let j = 0; j < 3; j++) p[j] += (yk[0] - x) * g.a[j] + (yk[1] - y) * g.b[j]; }, ok: p => { const d = dd(p); return d < .9 * h && d > -g.t - .9 * h && acik(gS, ...xy(p), d) && !et2.some(f => { const w = fark(p, f.o), e = dot(w, f.e); return e < .9 * h && e > -f.t - .9 * h && Math.abs(flUz(f, dot(w, f.a), dot(w, f.b)) - flUz(gS, ...xy(p))) < .02; }); } });
        if (g.kon) g.kon.K.forEach((_, i) => { const u = p => { const w = fark(p, g.o); return konUz(g, dot(w, g.a), dot(w, g.b), -dot(w, g.e) - g.t, i); }, enY = p => { const [x, y] = xy(p), q = g.kon.K.map(r => Math.max(0, cek(r.P, x, y)) ** 2 - r.r * r.r); return Math.sqrt(Math.max(0, q[i] - Math.min(...q))) < 2.5 * h; }, gr = p => { const n = [0, 1, 2].map(j => { const a = [...p], b = [...p]; a[j] += .02; b[j] -= .02; return u(a) - u(b); }), l = boyu(n) || 1; return n.map(x => x / l); },
            sirt = p => { const [x, y] = xy(p), q = g.kon.K.map(r => Math.sqrt(Math.max(0, Math.max(0, cek(r.P, x, y)) ** 2 - r.r * r.r))).sort((a, b) => a - b); return q.length > 1 && q[1] - q[0] < 2.5 * h && oku(f, ...topla(p, g.e, -.9 * h)) > .3 * h; }; // iki koninin arasindaki dar kemer: disari bakis komsu koniye carpar, asagi bakilir
          YZ.push({ ad: 'N', g, uz: u, pr: p => { const v = u(p), n = gr(p); kay(p, n, v); }, ok: p => dd(p) < -g.t + .9 * h && enY(p) && flUz(g, ...xy(p)) < .9 * h && (oku(f, ...topla(p, gr(p), .8 * h)) > .5 * h || sirt(p)) }); });
        else YZ.push({ ad: 'K', g, uz: p => dd(p) + g.t, pr: p => kay(p, g.e, dd(p) + g.t), ok: p => { const [x, y] = xy(p); return flUz(g, x, y) < .9 * h && oku(f, ...fl3(g, x, y, -g.t - .8 * h)) > .55 * h; } });
      }
      for (const o of DL) if (!o.ayak) YZ.push({ ad: 'D', uz: p => -dot(fark(p, o.p), o.e) - o.boy, pr: p => { const k = -dot(fark(p, o.p), o.e) - o.boy; for (let j = 0; j < 3; j++) p[j] += k * o.e[j]; }, ok: p => { const w = fark(p, o.p); return boyu(topla(w, o.e, -dot(w, o.e))) < o.r + .6 * h; } });
      C.forEach((c, ci) => { c.uc.forEach((e, s) => { if (!e || flans(c, s)) return; const o = c.p[s ? c.p.length - 1 : 0], dd = p => dot(fark(p, o), e), ra = p => { const w = fark(p, o), d = dot(w, e); return boyu(topla(w, e, -d)); };
          YZ.push({ ad: 'P', uz: dd, pr: p => { const d = dd(p); for (let j = 0; j < 3; j++) p[j] -= d * e[j]; }, ok: p => ra(p) < c.R / cl + 2 * K });
          YZ.push({ ad: 'O', uz: p => { const v = kanalUzak(p[0], p[1], p[2], 0, ci); return v; }, pr: p => { const v = kanalUzak(p[0], p[1], p[2], 0, ci); if (v < 90) for (let j = 0; j < 3; j++) p[j] -= v * gn[j]; }, ok: p => Math.abs(dd(p)) < 1.4 * h && ra(p) < c.R / cl + h && oku(f, ...topla(p, [...gn], .8 * h)) > .25 * h }); });
        YZ.push({ ad: 'B', ci, uz: p => kanalUzak(p[0], p[1], p[2], 1, ci), pr: p => { const v = kanalUzak(p[0], p[1], p[2], 1, ci); if (v < 90) for (let j = 0; j < 3; j++) p[j] -= v * gn[j]; }, ok: () => true }); });
    }
    const civ0 = YZ.length; for (const o of DL) YZ.push({ ad: 'B', ci: -1, r: o.r, dis: o.ci !== undefined, uz: p => { const w = fark(p, o.p); return boyu(topla(w, o.e, -dot(w, o.e))) - o.r; }, pr: p => { const w = fark(p, o.p), v = topla(w, o.e, -dot(w, o.e)), l = boyu(v) || 1, k = (l - o.r) / l; for (let j = 0; j < 3; j++) p[j] -= k * v[j]; }, ic: p => { const t = -dot(fark(p, o.p), o.e); return t > -h && t < (o.ayak ? tabanK : o.boy) + h; } });
    const delik0 = YZ.findIndex(y => y.ad === 'B'), ortak = (p, L, sin) => { const q = [...p]; for (let t = 0; t < 40; t++) { let en = 0; for (const i of L) { en = Math.max(en, Math.abs(YZ[i].uz(q))); YZ[i].pr(q); } if (en < 1e-4) return boyu(fark(q, p)) < sin ? q : null; } for (const i of L) if (Math.abs(YZ[i].uz(q)) > 5e-3) return null; return boyu(fark(q, p)) < sin ? q : null; };
    let ET = [], birlestir; { // ET[v]: noktanin yuzeyleri
      const n0 = V.length / 3; V = Array.from(V); const etiket = v => {
        const p = [V[3 * v], V[3 * v + 1], V[3 * v + 2]], a = []; let en = 9, enB = -1; const b = oku(ic, ...p);
        for (let i = 0; i < delik0; i++) { const y = YZ[i], d = Math.abs(y.uz(p)); if (d < .95 * h && y.ok(p)) a.push([i, d]); }
        if (Math.abs(b) < 1.6 * h) { const d = kanalUzak(p[0], p[1], p[2], 1); if (Math.abs(d) < .95 * h && !DL.some(o => { if (o.ci !== gC) return false; const w = fark(p, o.p), t = -dot(w, o.e); return t < o.boy - .9 * h && boyu(topla(w, o.e, t)) < o.r + 2 * h; })) { for (let i = a.length; i--;) if ('NKS'.includes(YZ[a[i][0]].ad)) a.splice(i, 1); a.push([YZ.findIndex(y => y.ad === 'B' && y.ci === gC), Math.abs(d)]); } for (let i = civ0; i < YZ.length; i++) if (YZ[i].ic(p)) { const d = Math.abs(YZ[i].uz(p)); if (d < .95 * h) a.push([i, d]); } }
        if (!a.length) { ET.push(null); return; } a.sort((x, y) => x[1] - y[1]); const id = a.slice(0, 4).map(x => x[0]), k = id.length, U = [];
        for (let x = 0; x < k; x++) for (let y = x + 1; y < k; y++) { for (let z = y + 1; z < k; z++) U.push([id[x], id[y], id[z]]); } for (let x = 0; x < k; x++) for (let y = x + 1; y < k; y++) U.push([id[x], id[y]]);
        const icinde = q => q.every((c, i) => { const t = (c - lo[i]) / h - HX[3 * v + i]; return t > -.2 && t < 1.2; }); let son = null; for (const L of U) { const q = ortak(p, L, 1.5 * h); if (q && icinde(q)) { son = [L, q]; break; } }
        if (!son && a[0][1] < ('BPZ'.includes(YZ[id[0]].ad) ? .7 : .4) * h) { const q = ortak(p, [id[0]], 1.2 * h); if (q) son = [[id[0]], q]; } if (!son) { ET.push(null); return; }
        // plaka kosesi (yan yuzeyin kendi kirilmasi)
        const sy = son[0].find(i => YZ[i].ad === 'S'); if (sy !== undefined && son[0].length < 3) { const g = YZ[sy].g, w = fark(son[1], g.o), d = dot(w, g.e); for (const c of g.kos) { const q = fl3(g, c[0], c[1], d); if (icinde(q)) { son = [[...son[0], -1 - sy], q]; break; } } }
        ET.push(son[0]); for (let j = 0; j < 3; j++) V[3 * v + j] = son[1][j];
      }; for (let v = 0; v < n0; v++) etiket(v);
      // kenari atlayan ag kenarlarini bol
      const bol = sec => { const nk = 67108864, e = new Map(); let n = 0; for (let q = 0; q < I.length; q += 3) for (let j = 0; j < 3; j++) { const x = I[q + j], y = I[q + (j + 1) % 3]; if (x > y) continue; const r = sec(x, y); if (r) { e.set(x * nk + y, V.length / 3); V.push(...r[0]); ET.push(r[1]); n++; } }
        if (!n) return 0; const m = I.length; for (let q = 0; q < m; q += 3) { const t = [I[q], I[q + 1], I[q + 2]], o = [0, 1, 2].map(j => e.get(Math.min(t[j], t[(j + 1) % 3]) * nk + Math.max(t[j], t[(j + 1) % 3]))), k = o.filter(x => x !== undefined).length; if (!k) continue; let Y;
          if (k === 3) Y = [t[0], o[0], o[2], o[0], t[1], o[1], o[2], o[1], t[2], o[0], o[1], o[2]]; else if (k === 1) { const j = o.findIndex(x => x !== undefined), [a, b, c] = [t[j], t[(j + 1) % 3], t[(j + 2) % 3]]; Y = [a, o[j], c, o[j], b, c]; }
          else { const j = o.findIndex(x => x === undefined), a = t[j], b = t[(j + 1) % 3], c = t[(j + 2) % 3], bc = o[(j + 1) % 3], ca = o[(j + 2) % 3], D = (x, y) => (V[3 * x] - V[3 * y]) ** 2 + (V[3 * x + 1] - V[3 * y + 1]) ** 2 + (V[3 * x + 2] - V[3 * y + 2]) ** 2; Y = [c, ca, bc]; if (D(a, bc) < D(b, ca)) Y.push(a, b, bc, a, bc, ca); else Y.push(a, b, ca, b, bc, ca); }
          for (let j = 0; j < 3; j++) I[q + j] = Y[j]; for (let j = 3; j < Y.length; j++) I.push(Y[j]); } return n; };
      for (let t = 0; t < 4; t++) if (!bol((x, y) => {
        const a = ET[x], b = ET[y]; if (!a || !b) return null; const p = [0, 1, 2].map(j => (V[3 * x + j] + V[3 * y + j]) / 2), L = Math.hypot(V[3 * x] - V[3 * y], V[3 * x + 1] - V[3 * y + 1], V[3 * x + 2] - V[3 * y + 2]); if (L < .05 * h) return null;
        const o = a.filter(i => i >= 0 && b.includes(i)); if (o.length) { // ayni yan yuzeyde ama kosenin iki yaninda
          if (a.some(i => i < 0) || b.some(i => i < 0)) return null; const s = o.find(i => YZ[i].ad === 'S'); if (s === undefined || o.length > 1 && !o.some(i => YZ[i].ad !== 'S')) return null; if (o.some(i => YZ[i].ad !== 'S') && o.length < 2) return null; const g = YZ[s].g, w = fark(p, g.o), q = [dot(w, g.a), dot(w, g.b)], d = dot(w, g.e); if (Math.abs(flUz(g, q[0], q[1])) < .08 * h) return null; let en = null, u = h; for (const c of g.kos) { const r = Math.hypot(c[0] - q[0], c[1] - q[1]); if (r < u) { u = r; en = c; } } return en && [fl3(g, en[0], en[1], d), [...o, -1 - s]]; }
        let en = null, u = 1.1 * h; for (const i of a) for (const j of b) if (i >= 0 && j >= 0) { const q = ortak(p, [i, j], 1.1 * h); if (q) { const r = boyu(fark(q, p)); if (r < u) { u = r; en = [q, [i, j]]; } } } return en;
      })) break;
      // kisa kenarlari birlestir: etiketi az olan nokta cok olana gider. Ag kapaliligi (ortak komsu 2) ve ucgen yonu korunur
      birlestir = (sin, bol2 = null) => { // bol2: kesisen bolgenin noktalari; yalniz orada, ucgen yonune bakmadan
         const nn = V.length / 3, U = Array.from({ length: nn }, () => new Set()), nt = I.length / 3; for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) U[I[3 * t + j]].add(t); const oldu = new Uint8Array(nt), nor = (a, b, c) => { const p = [0, 1, 2].map(j => V[3 * b + j] - V[3 * a + j]), q = [0, 1, 2].map(j => V[3 * c + j] - V[3 * a + j]); return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; }; let say = 0;
        const kom = v => { const o = new Set(); for (const t of U[v]) for (let j = 0; j < 3; j++) if (I[3 * t + j] !== v) o.add(I[3 * t + j]); return o; }, alt = (x, y) => !ET[x] || ET[y] && ET[x].every(i => ET[y].includes(i));
        const dene = (x, y) => { if (!alt(x, y) && Math.hypot(V[3 * x] - V[3 * y], V[3 * x + 1] - V[3 * y + 1], V[3 * x + 2] - V[3 * y + 2]) > .02 * h) return false; const A = kom(x), B = kom(y); let n = 0; for (const u of A) if (B.has(u)) n++; if (n !== 2) return false; const yo = []; for (const t of U[x]) { const k = [I[3 * t], I[3 * t + 1], I[3 * t + 2]]; if (k.includes(y)) continue; const a = nor(...k), b = nor(...k.map(u => u === x ? y : u)), la = boyu(a), lb = boyu(b); if (!bol2 && (lb < 1e-9 && la > 1e-6 || la > 1e-3 * h * h && dot(a, b) < .3 * la * lb)) return false; yo.push(t); }
          for (const t of [...U[x]]) { if (yo.includes(t)) { for (let j = 0; j < 3; j++) if (I[3 * t + j] === x) I[3 * t + j] = y; U[y].add(t); } else { oldu[t] = 1; for (let j = 0; j < 3; j++) U[I[3 * t + j]].delete(t); } } U[x].clear(); say++; return true; };
        for (let t = 0; t < nt; t++) for (let j = 0; j < 3 && !oldu[t]; j++) { const x = I[3 * t + j], y = I[3 * t + (j + 1) % 3]; if (bol2 && !(bol2.has(x) && bol2.has(y))) continue; if (Math.hypot(V[3 * x] - V[3 * y], V[3 * x + 1] - V[3 * y + 1], V[3 * x + 2] - V[3 * y + 2]) > sin) continue; if (dene(x, y) || dene(y, x)) j = -1; }
        // ignesi ince ucgen: en uzun kenari cevrilir
        if (!bol2) for (let t = 0; t < nt; t++) if (!oldu[t]) { const k = [I[3 * t], I[3 * t + 1], I[3 * t + 2]], L = [0, 1, 2].map(j => { const x = k[j], y = k[(j + 1) % 3]; return Math.hypot(V[3 * x] - V[3 * y], V[3 * x + 1] - V[3 * y + 1], V[3 * x + 2] - V[3 * y + 2]); }), j = L.indexOf(Math.max(...L)), n0 = nor(...k); if (boyu(n0) > .06 * L[j] * L[j]) continue; const x = k[j], y = k[(j + 1) % 3], c = k[(j + 2) % 3]; let o = -1; for (const u of U[x]) if (u !== t && U[y].has(u)) o = u; if (o < 0) continue; const e = [I[3 * o], I[3 * o + 1], I[3 * o + 2]].find(u => u !== x && u !== y); if (e === c || kom(c).has(e)) continue;
          if (ET[x] && ET[y]) { const o2 = ET[x].filter(i => ET[y].includes(i)); if (o2.length > 1 && !(ET[c] && o2.every(i => ET[c].includes(i)))) continue; } const a = nor(x, e, c), b = nor(e, y, c), m = nor(I[3 * o], I[3 * o + 1], I[3 * o + 2]), l = boyu(m); if (dot(a, m) < .5 * boyu(a) * l || dot(b, m) < .5 * boyu(b) * l || Math.min(boyu(a), boyu(b)) <= boyu(n0)) continue;
          U[y].delete(t); U[x].delete(o); I[3 * t] = x; I[3 * t + 1] = e; I[3 * t + 2] = c; I[3 * o] = e; I[3 * o + 1] = y; I[3 * o + 2] = c; U[e].add(t); U[c].add(o); say++; }
        let w = 0; for (let t = 0; t < nt; t++) if (!oldu[t]) { for (let j = 0; j < 3; j++) I[3 * w + j] = I[3 * t + j]; w++; } I.length = 3 * w; return say; };
      for (let t = 0; t < 8 && birlestir(.22 * h); t++);
      // kesin yuzeyde kayarak duzgun ag: nokta komsu ortalamasina gider, yuzeyine geri oturur
      const nv0 = V.length / 3, K0 = Array.from({ length: nv0 }, () => []); for (let q = 0; q < I.length; q += 3) for (let j = 0; j < 3; j++) K0[I[q + j]].push(I[q + (j + 1) % 3]);
      const kay1 = v => { const L = ET[v]; if (!L || L.length > 2 || L.some(i => i < 0)) return; let a = 0, b = 0, c = 0, n = 0; for (const u of K0[v]) { const M = ET[u]; if (L.length === 2 && !(M && L.every(i => M.includes(i)))) continue; a += V[3 * u]; b += V[3 * u + 1]; c += V[3 * u + 2]; n++; } if (n < 2 || L.length === 2 && n !== 2) return; const p = [V[3 * v], V[3 * v + 1], V[3 * v + 2]], q = ortak([p[0] + .5 * (a / n - p[0]), p[1] + .5 * (b / n - p[1]), p[2] + .5 * (c / n - p[2])], L, h); if (q && boyu(fark(q, p)) < .5 * h) for (let j = 0; j < 3; j++) V[3 * v + j] = q[j]; }; for (let t = 0; t < 8; t++) for (let v = 0; v < nv0; v++) kay1(v);
      for (let t = 0; t < 6 && birlestir(.15 * h); t++);
    }
    { const y = new Int32Array(V.length / 3).fill(-1), W = [], M = []; for (let q = 0; q < I.length; q++) { const v = I[q]; if (y[v] < 0) { y[v] = W.length / 3; W.push(V[3 * v], V[3 * v + 1], V[3 * v + 2]); M.push(ET[v]); } I[q] = y[v]; } V = W; ET = M; }
    V = Float64Array.from(V); const nv = V.length / 3, sabit = Uint8Array.from(ET, L => L ? 1 : 0), YARI = [], delikMi = q => { for (let j = 0; j < 3; j++) { const L = ET[I[q + j]]; if (!L || !L.some(i => i >= delik0)) return false; } return true; };
    if (G.izle) G.izle({ V, I, ET, YZ, f });
    { let k = Uint8Array.from(sabit, x => x ? 0 : 1); for (let t = 0; t < 3; t++) { const y = k.slice(); for (let q = 0; q < I.length; q += 3) if (k[I[q]] | k[I[q + 1]] | k[I[q + 2]]) y[I[q]] = y[I[q + 1]] = y[I[q + 2]] = 1; k = y; }
      for (let v = 0; v < nv; v++) if (sabit[v] && ET[v].length === 1 && (YZ[ET[v][0]].ad === 'N' || k[v] && 'SK'.includes(YZ[ET[v][0]].ad))) { sabit[v] = 0; if (YZ[ET[v][0]].ad !== 'N') YARI.push([v, YZ[ET[v][0]]]); }
      // ust plakanin alt konisi: yakinindaki butun serbest noktalar koninin disinda kalir
      for (const g of FL) if (g.kon) { const u = p => { const w = fark(p, g.o), s = -dot(w, g.e) - g.t; if (s > g.kon.boy + 2) return s; const x = dot(w, g.a), y = dot(w, g.b), u2 = flUz(g, x, y); return u2 > .1 ? u2 : Math.max(konUz(g, x, y, s), u2); }, y = { uz: u, pr: p => { for (let t = 0; t < 2; t++) { const v = u(p); if (v >= 0) return; const w = fark(p, g.o), x = dot(w, g.a), yy = dot(w, g.b); if (g.kon.K.length > 1) { const D2 = g.kon.K.map(r => Math.sqrt(Math.max(0, Math.max(0, cek(r.P, x, yy)) ** 2 - r.r * r.r))).sort((a, b) => a - b); if (D2[1] - D2[0] < 6 * h) return; } const n = [0, 1, 2].map(j => { const a = [...p], b = [...p]; a[j] += .02; b[j] -= .02; return u(a) - u(b); }), l = boyu(n) || 1; for (let j = 0; j < 3; j++) p[j] -= v * n[j] / l; } } }; for (let v = 0; v < nv; v++) if (!sabit[v]) { const w = [V[3 * v] - g.o[0], V[3 * v + 1] - g.o[1], V[3 * v + 2] - g.o[2]], e = -dot(w, g.e) - g.t; if (e > -h && e < g.kon.boy + 2 && flUz(g, dot(w, g.a), dot(w, g.b)) < h) YARI.push([v, y]); } } }
    hb(.5, 'Smoothing');
    // kanal cidari: iceri giren nokta disari itilir
    let ADAY = null; const adaySec = () => { ADAY = []; for (let v = 0; v < nv; v++) if (!sabit[v] && kanalUzak(V[3 * v], V[3 * v + 1], V[3 * v + 2]) < 1.5) ADAY.push(v); };
    const YS = new Float64Array(4 * YARI.length).fill(-1), AS = new Float64Array(4 * nv).fill(-1), durur = (A, i, v) => { if (!(A[i + 3] > 0)) return false; const x = V[3 * v] - A[i], y = V[3 * v + 1] - A[i + 1], z = V[3 * v + 2] - A[i + 2]; return 2.6 * (x * x + y * y + z * z) < A[i + 3] * A[i + 3]; }, yazS = (A, i, v, u) => { A[i] = V[3 * v]; A[i + 1] = V[3 * v + 1]; A[i + 2] = V[3 * v + 2]; A[i + 3] = u; };
    const kanalaYasla = () => { if (!ADAY) adaySec(); for (let i = 0; i < YARI.length; i++) { const [v, y] = YARI[i]; if (durur(YS, 4 * i, v)) continue; const p = [V[3 * v], V[3 * v + 1], V[3 * v + 2]], u = y.uz(p); yazS(YS, 4 * i, v, u); if (u < 0) { y.pr(p); for (let j = 0; j < 3; j++) V[3 * v + j] = p[j]; } } for (const v of ADAY) if (!durur(AS, 4 * v, v)) for (let y = 0; y < 3; y++) { const d = kanalUzak(V[3 * v], V[3 * v + 1], V[3 * v + 2]); yazS(AS, 4 * v, v, d); if (d > -1e-4) break; for (let j = 0; j < 3; j++) V[3 * v + j] -= d * gn[j]; if (V[3 * v + 2] < z0) V[3 * v + 2] = z0; } };
    let ribOlc = 0, onarF = null;
    if (G.yumusak) {
      const kb = new Uint32Array(nv + 1); for (const a of I) kb[a + 1]++; for (let v = 0; v < nv; v++) kb[v + 1] += kb[v]; const kn = new Uint32Array(I.length), ku = kb.slice(); for (let q = 0; q < I.length; q += 3) for (let j = 0; j < 3; j++) kn[ku[I[q + j]]++] = 3 * I[q + (j + 1) % 3];
      const oy = Uint32Array.from({ length: nv }, (_, v) => v).filter(v => !sabit[v]), top = new Float64Array(3 * nv), gec = (k, is) => {
        for (const v of oy) { let a = 0, b = 0, c = 0; const e = kb[v + 1]; for (let i = kb[v]; i < e; i++) { const q = kn[i]; a += V[q]; b += V[q + 1]; c += V[q + 2]; } const n = 1 / (e - kb[v]), m = 3 * v; top[m] = a * n - V[m]; top[m + 1] = b * n - V[m + 1]; top[m + 2] = c * n - V[m + 2]; }
        for (const v of oy) if (!is || is[v]) { const m = 3 * v; V[m] += k * top[m]; V[m + 1] += k * top[m + 1]; V[m + 2] += k * top[m + 2]; }
      };
      // katlanan ya da keskin kalan ic kenarlar ve iki halka komsusu yerel olarak ortalanir
      // cidara degen genis bolgeler (kanalin acik yuzu) tam ustune oturur; temas sinirina dogru sonumlenir, iz birakmaz
      const otur = () => { let a = new Float32Array(nv); const dd = new Float32Array(nv).fill(99); for (const v of oy) { dd[v] = kanalUzak(V[3 * v], V[3 * v + 1], V[3 * v + 2]); a[v] = dd[v] < .35 * h ? 1 : 0; } for (let y = 0; y < 8; y++) { const b = a.slice(); for (const v of oy) { let t = a[v]; for (let i = kb[v]; i < kb[v + 1]; i++) t += a[kn[i] / 3]; b[v] = t / (1 + kb[v + 1] - kb[v]); } a = b; }
        for (const v of oy) if (dd[v] < .5 * h && a[v] > .5) { const k = Math.min(1, (a[v] - .5) / .4), d = kanalUzak(V[3 * v], V[3 * v + 1], V[3 * v + 2]); for (let j = 0; j < 3; j++) V[3 * v + j] -= d * gn[j] * k * k * (3 - 2 * k); } };
      kenar2 = (() => { const e = new Map(), o = []; for (let q = 0; q < I.length; q += 3) for (let j = 0; j < 3; j++) { const x = I[q + j], y = I[q + (j + 1) % 3], k = Math.min(x, y) * 67108864 + Math.max(x, y), r = e.get(k); if (r === undefined) e.set(k, q); else { e.delete(k); if (!sabit[x] || !sabit[y]) o.push(x, y, r, q); } } return Uint32Array.from(o); })();
      onarF = (esik = .6, kac = 12) => {
        for (let t = 0; t < kac; t++) {
          let is = new Uint8Array(nv), n = 0; const no2 = new Float64Array(I.length);
          for (let q = 0; q < I.length; q += 3) { const a = 3 * I[q], b = 3 * I[q + 1], c = 3 * I[q + 2], p0 = V[b] - V[a], p1 = V[b + 1] - V[a + 1], p2 = V[b + 2] - V[a + 2], r0 = V[c] - V[a], r1 = V[c + 1] - V[a + 1], r2 = V[c + 2] - V[a + 2], m0 = p1 * r2 - p2 * r1, m1 = p2 * r0 - p0 * r2, m2 = p0 * r1 - p1 * r0, l = Math.hypot(m0, m1, m2) || 1; no2[q] = m0 / l; no2[q + 1] = m1 / l; no2[q + 2] = m2 / l; }
          for (let i = 0; i < kenar2.length; i += 4) { const o = kenar2[i + 2], q = kenar2[i + 3]; if (no2[o] * no2[q] + no2[o + 1] * no2[q + 1] + no2[o + 2] * no2[q + 2] < esik) { is[kenar2[i]] = is[kenar2[i + 1]] = 1; n++; } }
          if (!n) break; for (let y = 0; y < 2; y++) { const b = is.slice(); for (let q = 0; q < I.length; q += 3) if (is[I[q]] | is[I[q + 1]] | is[I[q + 2]]) b[I[q]] = b[I[q + 1]] = b[I[q + 2]] = 1; is = b; }
          for (let y = 0; y < 4; y++) gec(.6, is); kanalaYasla();
        }
      };
      // filtre siniri mm cinsinden: bundan kisa dalgalar silinir, izgara adimindan bagimsizdir
      const dalga = G.yumusak <= 1.2 ? 8 + 10 * G.yumusak : Math.max(15, 20 - 3 * (G.yumusak - 1.2)), kp = Math.min(.5, (Math.PI * h / dalga) ** 2), gecis = Math.max(20, Math.min(700, Math.round(1 / (kp * kp)))); if (G.ayik) console.log('gecis', gecis, 'kp', kp.toFixed(3)); for (let q = 1; q <= gecis; q++) { gec(.5); gec(1 / (kp - 2)); if (q % 100 === 0) ADAY = null; if (q % 5 === 0) { kanalaYasla(); hb(.5 + .15 * q / gecis, 'Smoothing'); } }
      ADAY = null; kanalaYasla(); otur();
      onarF();
      // rib kalinligi
      const ribV = []; for (let v = 0; v < nv; v++) if (!sabit[v] && V[3 * v + 2] > z0 + Math.max(tabanK, h) + 1 && kanalUzak(V[3 * v], V[3 * v + 1], V[3 * v + 2]) > .5) ribV.push(v);
      const hu = 2, bx = [0, 1].map(i => Math.ceil((hi[i] - lo[i] + 8) / hu) + 2), hc = (x, y, z) => (x + 1) + bx[0] * ((y + 1) + bx[1] * (z + 1)), nr = new Float64Array(3 * nv);
      let iyi = null, iyiP = 1e9, adim = 1, geri = 0, donus = false;
      for (let gz = 0; gz < 12 && ribV.length; gz++) {
        hb(Math.min(.95, .78 + .06 * gz), 'Rib thickness'); const goz = new Map(); nr.fill(0);
        const gozle = q => { const a = 3 * I[q], b = 3 * I[q + 1], c = 3 * I[q + 2], p = [0, 1, 2].map(j => V[b + j] - V[a + j]), r = [0, 1, 2].map(j => V[c + j] - V[a + j]), n = [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]]; for (const m of [a, b, c]) for (let j = 0; j < 3; j++) nr[m + j] += n[j];
          const o = [0, 1, 2].map(j => Math.floor((Math.min(V[a + j], V[b + j], V[c + j]) - lo[j]) / hu)), s = [0, 1, 2].map(j => Math.floor((Math.max(V[a + j], V[b + j], V[c + j]) - lo[j]) / hu)); for (let z = o[2]; z <= s[2]; z++) for (let y = o[1]; y <= s[1]; y++) for (let x = o[0]; x <= s[0]; x++) { const k = hc(x, y, z), g = goz.get(k); if (g) g.push(q); else goz.set(k, [q]); } }; for (let q = 0; q < I.length; q += 3) gozle(q);
        let eksik = new Float32Array(nv), en = 1e9, puan = 0;
        const olcV = v => {
          const l = Math.hypot(nr[3 * v], nr[3 * v + 1], nr[3 * v + 2]) || 1, n = [0, 1, 2].map(j => -nr[3 * v + j] / l), p = [0, 1, 2].map(j => V[3 * v + j]), M = tMin + .3, o = [0, 1, 2].map(j => Math.floor((Math.min(p[j], p[j] + M * n[j]) - lo[j]) / hu)), s = [0, 1, 2].map(j => Math.floor((Math.max(p[j], p[j] + M * n[j]) - lo[j]) / hu)); let L = 1e9;
          for (let z = o[2]; z <= s[2]; z++) for (let y = o[1]; y <= s[1]; y++) for (let x = o[0]; x <= s[0]; x++) for (const q of goz.get(hc(x, y, z)) || []) {
            const a = 3 * I[q], b = 3 * I[q + 1], c = 3 * I[q + 2], e0 = V[b] - V[a], e1 = V[b + 1] - V[a + 1], e2 = V[b + 2] - V[a + 2], f0 = V[c] - V[a], f1 = V[c + 1] - V[a + 1], f2 = V[c + 2] - V[a + 2], h0 = n[1] * f2 - n[2] * f1, h1 = n[2] * f0 - n[0] * f2, h2 = n[0] * f1 - n[1] * f0, dt = e0 * h0 + e1 * h1 + e2 * h2; if (Math.abs(dt) < 1e-9) continue;
            const s0 = p[0] - V[a], s1 = p[1] - V[a + 1], s2 = p[2] - V[a + 2], uu = (s0 * h0 + s1 * h1 + s2 * h2) / dt; if (uu < 0 || uu > 1) continue; const q0 = s1 * e2 - s2 * e1, q1 = s2 * e0 - s0 * e2, q2 = s0 * e1 - s1 * e0, vv = (n[0] * q0 + n[1] * q1 + n[2] * q2) / dt; if (vv < 0 || uu + vv > 1) continue; const t = (f0 * q0 + f1 * q1 + f2 * q2) / dt; if (t < .05 || t >= L) continue;
            const g = [e1 * f2 - e2 * f1, e2 * f0 - e0 * f2, e0 * f1 - e1 * f0]; if (dot(g, n) > .8 * boyu(g)) L = t; // yalniz karsi yuze bakan yuzey kalinliktir
          }
          if (L < en) en = L; if (G.ayik && L < tMin - .1) G.ayik.push([gz, L.toFixed(2), p.map(x => x.toFixed(0)).join(), 'kanala ' + kanalUzak(...p).toFixed(1), 'duz ' + oku(duz, ...p).toFixed(1), 'n ' + n.map(x => x.toFixed(1))].join(' ')); if (L < tMin) { eksik[v] = Math.min(.25 * h, (tMin - L) / 2 + .01); puan += (tMin - L) ** 2; }
        }; for (const v of ribV) olcV(v);
        if (donus) donus = false; else { if (puan >= iyiP) { V = iyi.slice(); if (++geri > 3) break; adim *= .5; donus = true; continue; } iyi = V.slice(); iyiP = puan; ribOlc = Math.min(en, tMin); if (en > tMin - .03) break; }
        if (gz === 11) { V = iyi; break; }
        // eksik once komsulara genisletilir, sonra ortalanir: dolgu basamak yapmaz, yuzey katlanmaz
        const komsu = (A, f) => { const B = A.slice(); for (let q = 0; q < I.length; q += 3) for (let j = 0; j < 3; j++) f(A, B, I[q + j], I[q + (j + 1) % 3]); return B; };
        for (let y = 0; y < 3; y++) eksik = komsu(eksik, (A, B, a, b) => { if (A[b] > B[a]) B[a] = A[b]; });
        const der = new Uint16Array(nv); for (const a of I) der[a]++; for (let y = 0; y < 4; y++) { eksik = komsu(eksik, (A, B, a, b) => { B[a] += A[b]; }); for (let v = 0; v < nv; v++) eksik[v] /= der[v] + 1; }
        for (let v = 0; v < nv; v++) { const l = Math.hypot(nr[3 * v], nr[3 * v + 1], nr[3 * v + 2]) || 1; for (let j = 0; j < 3; j++) nr[3 * v + j] /= l; } let nr2 = nr; for (let y = 0; y < 3; y++) nr2 = komsu(nr2, (A, B, a, b) => { B[3 * a] += A[3 * b]; B[3 * a + 1] += A[3 * b + 1]; B[3 * a + 2] += A[3 * b + 2]; });
        for (let v = 0; v < nv; v++) if (eksik[v] > .002 && !sabit[v]) { const l = Math.hypot(nr2[3 * v], nr2[3 * v + 1], nr2[3 * v + 2]) || 1; for (let j = 0; j < 3; j++) V[3 * v + j] += adim * eksik[v] * nr2[3 * v + j] / l; if (V[3 * v + 2] < z0) V[3 * v + 2] = z0; }
        kanalaYasla(); kanalaYasla();
      }
      if (iyi) V = iyi;
      dikles(120); onarF(.55, 5); dikles(60); onarF(.45, 4); dikles(30); onarF(0, 4);
    } else kanalaYasla();
    // yatik kalan dis yuz: ucgen kendi merkezi etrafinda sinir acisina dondurulur, tavan sivri kemere doner. Kanal eti ve kesin yuzeyler korunur
    function dikles(kac) {
      const ac = (G.aci - .5) * RD, cz = -Math.cos(ac), sz = Math.sin(ac), nv1 = nv, V0 = V.slice();
      for (let t = 0; t < kac; t++) {
        const nr = new Float64Array(3 * nv1), sec = []; for (let q = 0; q < I.length; q += 3) { const a = 3 * I[q], b = 3 * I[q + 1], c = 3 * I[q + 2], p0 = V[b] - V[a], p1 = V[b + 1] - V[a + 1], p2 = V[b + 2] - V[a + 2], r0 = V[c] - V[a], r1 = V[c + 1] - V[a + 1], r2 = V[c + 2] - V[a + 2], n0 = p1 * r2 - p2 * r1, n1 = p2 * r0 - p0 * r2, n2 = p0 * r1 - p1 * r0; for (const m of [a, b, c]) { nr[m] += n0; nr[m + 1] += n1; nr[m + 2] += n2; }
          if (n2 >= 0 || sabit[I[q]] && sabit[I[q + 1]] && sabit[I[q + 2]]) continue; const l = Math.hypot(n0, n1, n2); if (n2 < cz * l && V[a + 2] > z0 + .5) sec.push(q); }
        if (!sec.length) break; const D = new Map(); let say = 0;
        for (const q of sec) { const k = [I[q], I[q + 1], I[q + 2]]; let x = 0, y = 0; for (const v of k) { x += nr[3 * v]; y += nr[3 * v + 1]; } const l = Math.hypot(x, y); if (l < 1e-9) continue; x *= sz / l; y *= sz / l; const c = [0, 1, 2].map(j => (V[3 * k[0] + j] + V[3 * k[1] + j] + V[3 * k[2] + j]) / 3); for (const v of k) if (!sabit[v]) { const e = -((V[3 * v] - c[0]) * x + (V[3 * v + 1] - c[1]) * y + (V[3 * v + 2] - c[2]) * cz) / cz, g = D.get(v); if (g) { g[0] += e; g[1]++; } else D.set(v, [e, 1]); } }
        for (const [v, [e, n]] of D) V[3 * v + 2] = Math.max(V0[3 * v + 2] - 1.5, Math.min(V0[3 * v + 2] + 3, V[3 * v + 2] + Math.max(-.3 * h, Math.min(.3 * h, .7 * e / n)))); if (t % 4 === 3) kanalaYasla();
      }
      ADAY = null; kanalaYasla();
    }
    for (let t = 0; t < 8 && birlestir(.12 * h); t++);
    // agin kendini kestigi yerler aranir ve cevresi ortalanarak acilir
    const kesisen = () => { const nt = I.length / 3, H = new Map(), cv = 1.2 * h, no3 = new Float64Array(3 * nt), P3 = v => [V[3 * v], V[3 * v + 1], V[3 * v + 2]], is = new Set(); for (let t = 0; t < nt; t++) { const a = 3 * I[3 * t], b = 3 * I[3 * t + 1], c = 3 * I[3 * t + 2], p0 = V[b] - V[a], p1 = V[b + 1] - V[a + 1], p2 = V[b + 2] - V[a + 2], r0 = V[c] - V[a], r1 = V[c + 1] - V[a + 1], r2 = V[c + 2] - V[a + 2]; no3[3 * t] = p1 * r2 - p2 * r1; no3[3 * t + 1] = p2 * r0 - p0 * r2; no3[3 * t + 2] = p0 * r1 - p1 * r0; const l = Math.hypot(no3[3 * t], no3[3 * t + 1], no3[3 * t + 2]) || 1; for (let j = 0; j < 3; j++) no3[3 * t + j] /= l;
        const lo2 = [0, 1, 2].map(j => Math.floor((Math.min(V[a + j], V[b + j], V[c + j]) - lo[j]) / cv)), hi2 = [0, 1, 2].map(j => Math.floor((Math.max(V[a + j], V[b + j], V[c + j]) - lo[j]) / cv)); for (let z = lo2[2]; z <= hi2[2]; z++) for (let y = lo2[1]; y <= hi2[1]; y++) for (let x = lo2[0]; x <= hi2[0]; x++) { const k = x + 4 + 2048 * (y + 4 + 2048 * (z + 4)), g = H.get(k); if (g) g.push(t); else H.set(k, [t]); } }
      const del = (t, u) => { const A = 3 * I[3 * u], n0 = no3[3 * u], n1 = no3[3 * u + 1], n2 = no3[3 * u + 2]; for (let j = 0; j < 3; j++) { const p = 3 * I[3 * t + j], q = 3 * I[3 * t + (j + 1) % 3], d0 = n0 * (V[p] - V[A]) + n1 * (V[p + 1] - V[A + 1]) + n2 * (V[p + 2] - V[A + 2]), d1 = n0 * (V[q] - V[A]) + n1 * (V[q + 1] - V[A + 1]) + n2 * (V[q + 2] - V[A + 2]); if (d0 * d1 >= 0 || Math.abs(d0) < 1e-4 || Math.abs(d1) < 1e-4) continue; const w = d0 / (d0 - d1), x = [0, 1, 2].map(i => V[p + i] + w * (V[q + i] - V[p + i])); let ic2 = true; for (let z = 0; z < 3 && ic2; z++) { const a = P3(I[3 * u + z]), b = P3(I[3 * u + (z + 1) % 3]), e = fark(b, a), g = fark(x, a); if ((e[1] * g[2] - e[2] * g[1]) * n0 + (e[2] * g[0] - e[0] * g[2]) * n1 + (e[0] * g[1] - e[1] * g[0]) * n2 < 1e-4) ic2 = false; } if (ic2) return true; } return false; };
      let say = 0; for (const g of H.values()) for (let i = 1; i < g.length; i++) for (let j = 0; j < i; j++) { const a = g[i], b = g[j], a0 = I[3 * a], a1 = I[3 * a + 1], a2 = I[3 * a + 2], b0 = I[3 * b], b1 = I[3 * b + 1], b2 = I[3 * b + 2]; if (a0 === b0 || a0 === b1 || a0 === b2 || a1 === b0 || a1 === b1 || a1 === b2 || a2 === b0 || a2 === b1 || a2 === b2) continue; if (no3[3 * a] * no3[3 * b] + no3[3 * a + 1] * no3[3 * b + 1] + no3[3 * a + 2] * no3[3 * b + 2] > .999) continue; if (del(a, b) || del(b, a)) { say++; for (const v of [a0, a1, a2, b0, b1, b2]) is.add(v); } }
      return [say, is]; };
    let kesis = kesisen(); for (let t = 0; t < 8 && kesis[0]; t++) { let is = kesis[1]; const kom = new Map(); for (let y = 0; y < (t < 4 ? 1 : 2); y++) { const b = new Set(is); for (let q = 0; q < I.length; q += 3) if (is.has(I[q]) || is.has(I[q + 1]) || is.has(I[q + 2])) for (let j = 0; j < 3; j++) b.add(I[q + j]); is = b; } for (let q = 0; q < I.length; q += 3) for (let j = 0; j < 3; j++) if (is.has(I[q + j])) { const v = I[q + j]; if (!kom.has(v)) kom.set(v, []); kom.get(v).push(I[q + (j + 1) % 3]); }
      for (let y = 0; y < 5; y++) for (const [v, K] of kom) { const L = ET[v]; if (L && L.length > 1) continue; let m = [0, 1, 2].map(j => .5 * V[3 * v + j] + .5 * K.reduce((a, u) => a + V[3 * u + j], 0) / K.length); if (L && sabit[v]) { m = ortak(m, L, h); if (!m) continue; } for (let j = 0; j < 3; j++) V[3 * v + j] = m[j]; } kanalaYasla(); kesis = kesisen(); } 
    // duzelmeyen yerde kucuk kenarlar birlestirilir; kesisme azalmazsa geri alinir
    for (const k of [.1, .25, .45, .7, 1, .25, .7, 1.2]) { if (!kesis[0]) break; const I0 = I.slice(), V0 = V.slice(); let is = kesis[1]; if (k > .3) { const b = new Set(is); for (let q = 0; q < I.length; q += 3) if (is.has(I[q]) || is.has(I[q + 1]) || is.has(I[q + 2])) for (let j = 0; j < 3; j++) b.add(I[q + j]); is = b; } if (!birlestir(k * h, is)) continue; const y = kesisen(); if (y[0] < kesis[0]) kesis = y; else { I.length = 0; for (const x of I0) I.push(x); V = V0; } }
    if (G.ayik) { let n = 0, t = 0; for (let v = 0; v < nv; v++) if (!sabit[v]) { const d = kanalUzak(V[3 * v], V[3 * v + 1], V[3 * v + 2]); if (d < .5 * h) { t++; if (d > .06 * h) n++; } } console.log('kabarcik', n, '/', t); }
    let etOlc = 1e9; for (let v = 0; v < nv; v++) if (!sabit[v] && kanalUzak(V[3 * v], V[3 * v + 1], V[3 * v + 2]) < 90) etOlc = Math.min(etOlc, gEt);
    hb(.97, 'Measuring');
    const uclar = []; { const alt = new Uint8Array(nv).fill(1); for (let q = 0; q < I.length; q += 3) for (let j = 0; j < 3; j++) { const a = I[q + j], b = I[q + (j + 1) % 3]; if (V[3 * a + 2] > V[3 * b + 2] + 1e-6) alt[a] = 0; if (V[3 * b + 2] > V[3 * a + 2] + 1e-6) alt[b] = 0; }
      for (const v of new Set(I)) if (alt[v] && V[3 * v + 2] > z0 + .3) { const p = [V[3 * v], V[3 * v + 1], V[3 * v + 2]]; if (oku(f, p[0], p[1], p[2] - .7 * h) > 0 && oku(f, p[0], p[1], p[2] + .7 * h) < 0 && !uclar.some(u => boyu(fark(u, p)) < 3)) uclar.push(p); } }
    // --- olcum: hacim ve sarkan yuzey (aci sinirindan 3 dereceden fazla yatik)
    const es = -Math.cos((G.aci - 3) * RD), tur = new Uint8Array(I.length / 3); let hac = 0, disS = 0, icS = 0;
    for (let q = 0; q < I.length; q += 3) {
      const [a, b, c] = [0, 1, 2].map(j => [V[3 * I[q + j]], V[3 * I[q + j] + 1], V[3 * I[q + j] + 2]]), p = b.map((v, i) => v - a[i]), r = c.map((v, i) => v - a[i]), n = [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]], l = Math.hypot(...n); hac += dot(a, n) / 6; if (l < 1e-9) continue;
      const cz = (a[2] + b[2] + c[2]) / 3; if (n[2] / l < es && cz > z0 + 1.2 * h) { if (delikMi(q)) { const y = YZ[ET[I[q]].find(i => i >= delik0)], k = y.ci >= 0 && C[y.ci]; if (k ? k.damla || 2 * k.r > (G.yatay || 0) : !y.dis && 2 * y.r > (G.yatay || 0)) { tur[q / 3] = 1; icS += l / 2; } } else { tur[q / 3] = 2; disS += l / 2; } }
    }
    // bitisik sarkan ucgenler gruplanir; ortalama genisligi (2 x alan / cevre) 2 mm'den dar seritler kendini tasir, sayilmaz
    let ince = 0; {
      const u = new Int32Array(V.length / 3).map((_, i) => i), bul = i => { while (u[i] !== i) i = u[i] = u[u[i]]; return i; }, ke = new Map(), G2 = new Map(), nk2 = V.length / 3, uz = (i, j) => Math.hypot(V[3 * i] - V[3 * j], V[3 * i + 1] - V[3 * j + 1], V[3 * i + 2] - V[3 * j + 2]);
      for (let t = 0; t < tur.length; t++) if (tur[t] === 2) for (let j = 0; j < 3; j++) { const p = I[3 * t + j], q = I[3 * t + (j + 1) % 3], k = Math.min(p, q) * nk2 + Math.max(p, q); u[bul(p)] = bul(q); if (ke.has(k)) ke.delete(k); else ke.set(k, [p, q]); }
      const al2 = g => { g = bul(g); let x = G2.get(g); if (!x) G2.set(g, x = { A: 0, C: 0 }); return x; }, ta = t => { const [x, y, z] = [I[3 * t], I[3 * t + 1], I[3 * t + 2]], a = uz(x, y), b = uz(y, z), c = uz(z, x), s = (a + b + c) / 2; return Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c))); };
      for (const [p, q] of ke.values()) al2(p).C += uz(p, q); for (let t = 0; t < tur.length; t++) if (tur[t] === 2) al2(I[3 * t]).A += ta(t);
      for (let t = 0; t < tur.length; t++) if (tur[t] === 2) { const x = al2(I[3 * t]); if (2 * x.A / x.C < 2) { const a = ta(t); ince += a; disS -= a; tur[t] = 0; } }
    }
    { const y = new Int32Array(nv).fill(-1), W = [], K5 = new Map(); for (let q = 0; q < I.length; q++) { const v = I[q]; if (y[v] < 0) { const k = Math.round(V[3 * v] * 5e4) + ',' + Math.round(V[3 * v + 1] * 5e4) + ',' + Math.round(V[3 * v + 2] * 5e4), r = K5.get(k); if (r !== undefined) y[v] = r; else { K5.set(k, y[v] = W.length / 3); W.push(V[3 * v], V[3 * v + 1], V[3 * v + 2]); } } I[q] = y[v]; } V = W;
      let w = 0; for (let t = 0; t < tur.length; t++) { const a = I[3 * t], b = I[3 * t + 1], c = I[3 * t + 2]; if (a === b || b === c || a === c) continue; I[3 * w] = a; I[3 * w + 1] = b; I[3 * w + 2] = c; tur[w++] = tur[t]; } I.length = 3 * w;
      { const m = new Map(), at = new Set(); for (let t = 0; t < w; t++) { const k = [I[3 * t], I[3 * t + 1], I[3 * t + 2]].sort((a, b) => a - b).join(), r = m.get(k); if (r === undefined) m.set(k, t); else { at.add(r); at.add(t); m.delete(k); } } if (at.size) { let n = 0; for (let t = 0; t < w; t++) if (!at.has(t)) { for (let j = 0; j < 3; j++) I[3 * n + j] = I[3 * t + j]; tur[n++] = tur[t]; } I.length = 3 * n; } } }
    { // ayni kenari paylasan iki igne ucgen (genisligi mikron): karsi koseleri kaynatilir
      const nk = V.length / 3, uz = (a, b) => Math.hypot(V[3 * a] - V[3 * b], V[3 * a + 1] - V[3 * b + 1], V[3 * a + 2] - V[3 * b + 2]), E = new Map(), cift = [];
      for (let t = 0; t < I.length / 3; t++) { const k = [I[3 * t], I[3 * t + 1], I[3 * t + 2]], L = [0, 1, 2].map(j => uz(k[j], k[(j + 1) % 3])), j = L.indexOf(Math.max(...L)), a = k[j], b = k[(j + 1) % 3], c = k[(j + 2) % 3], u = (L[0] + L[1] + L[2]) / 2, al = Math.sqrt(Math.max(0, u * (u - L[0]) * (u - L[1]) * (u - L[2]))); if (2 * al > .01 * L[j] * L[j]) continue; const e = Math.min(a, b) * nk + Math.max(a, b), r = E.get(e); if (r) { if (r.c !== c && uz(r.c, c) < .02) cift.push([r.t, t, r.c, c, a, b]); } else E.set(e, { t, c }); }
      if (cift.length) { const say = new Map(); for (const x of cift) for (const v of [x[2], x[3]]) say.set(v, new Set()); for (let q = 0; q < I.length; q++) { const g = say.get(I[q]); if (g) for (let j = 0; j < 3; j++) g.add(I[q - q % 3 + j]); }
        const at = new Set(), es = new Map(); for (const [t, u, x, y, a, b] of cift) { if (es.has(x) || es.has(y) || [...es.values()].some(v => v === x || v === y)) continue; if ([...say.get(x)].some(v => v !== a && v !== b && v !== x && say.get(y).has(v))) continue; es.set(y, x); at.add(t); at.add(u); }
        let w = 0; for (let t = 0; t < I.length / 3; t++) if (!at.has(t)) { for (let j = 0; j < 3; j++) { const v = I[3 * t + j]; I[3 * w + j] = es.has(v) ? es.get(v) : v; } tur[w++] = tur[t]; } I.length = 3 * w; }
    }
    [...DL, ...DY].forEach((o, i) => { if (o.ayak) { let n = 0; for (let z = z0 + tabanK + 1.5 * h; z < hi[2]; z += h) for (let a = 0; a < 16; a++) if (oku(f, o.p[0] + (AY.rh - .5) * Math.cos(a * Math.PI / 8), o.p[1] + (AY.rh - .5) * Math.sin(a * Math.PI / 8), z) < 0) n++; if (n) uyari.push(`Mounting bolt ${i + 1 - DL.findIndex(x => x.ayak)}: the body is in the way of the screw head or the tool. Drag it to a free spot.`); return; }
      let en = 1e9, k = ''; for (const c of C) if (c !== C[o.ci]) for (const p of c.p) { const w = fark(p, o.p), t = Math.max(-o.boy, Math.min(0, dot(w, o.e))), u = boyu(topla(w, o.e, -t)) - o.r - c.r; if (u < en) { en = u; k = c.ad; } } if (en < G.minEt - .1) uyari.push(`${o.ad}: only ${Math.max(0, en).toFixed(1)} mm to ${k}, ${G.minEt} mm needed.`); });
    if (sarkNot && uclar.length) uyari.push(sarkNot);
    hb(.98, 'Checking wall thickness'); const inceY = inceBul(V, I, C, G.minEt), dunya = p => [0, 1, 2].map(j => p[0] * F.r[j] + p[1] * F.k[j] + p[2] * F.U[j]);
    const P = new Float32Array(V.length); for (let i = 0; i < V.length; i += 3) for (let j = 0; j < 3; j++) P[i + j] = V[i] * F.r[j] + V[i + 1] * F.k[j] + V[i + 2] * F.U[j];
    let acik = 0, dugum = 0; { const e = new Map(), y = new Map(), m = P.length / 3; for (let q = 0; q < I.length; q++) { const t = q - q % 3, a = I[q], b = I[t + (q + 1) % 3], k = Math.min(a, b) * m + Math.max(a, b), s = a < b ? 1 : -1, r = (e.get(k) || 0) + s; if (r) e.set(k, r); else e.delete(k); const c = (y.get(k) || 0) + 1; y.set(k, c); if (c === 3) dugum++; } acik = e.size; }
    if (inceY.length) { const L = inceY.flatMap(k => [k.p, ...k.nok]); for (let q = 0; q < I.length; q += 3) { const g = [0, 1, 2].map(j => (V[3 * I[q] + j] + V[3 * I[q + 1] + j] + V[3 * I[q + 2] + j]) / 3); if (L.some(p => boyu(fark(p, g)) < .8 * G.minEt)) tur[q / 3] = 2; } }
    return { inceNok: inceY.flatMap(k => k.nok), inceYer: inceY.map(k => ({ p: dunya(k.p), kal: k.kal, mm3: k.mm3 })), acik, dugum, hapis, uclar: uclar.map(p => [0, 1, 2].map(j => p[0] * F.r[j] + p[1] * F.k[j] + p[2] * F.U[j])), kesisen: kesis[0], flans: G.flans ? FL.length : 0, dolgu, P, I: new Uint32Array(I), tur: tur.slice(0, I.length / 3), hacim: hac, dis: Math.max(0, disS), ince, ic: icS, parca: adet, uyari, h, z0, sure: Date.now() - t0, etOlc, ribOlc, ribBol, ribAlan: ribTop, ribEn: kCok ? kEn : 0, ribCok: kCok, ribTabla: ribTop ? ribTabla / ribTop : 0, ribFlans: ribTop ? ribFlans / ribTop : 0 };
  }
  // portlar: [{ p, e, r, et, pay, damla }] dunya cercevesinde. Donen: her portta kanalin bukulmeden gitmesi istenen boy
  function duzBoy(portlar, B, flans, aci) {
    const l0 = Math.hypot(...B), U = B.map(x => x / l0), q = Math.abs(U[0]) < .9 ? [1, 0, 0] : [0, 1, 0], k = dot(q, U), l = Math.sqrt(1 - k * k), r = q.map((x, i) => (x - k * U[i]) / l), w = [U[1] * r[2] - U[2] * r[1], U[2] * r[0] - U[0] * r[2], U[0] * r[1] - U[1] * r[0]], pr = v => [dot(v, r), dot(v, w), dot(v, U)], o = portlar.map(() => 0), birim = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
    for (const g of flanslar(portlar.map((p, i) => ({ ...p, i, p: pr(p.p), e: pr(birim(p.e)) })), { ...flans, civ: (flans.civ || []).map(c => ({ ...c, p: pr(c.p), e: pr(c.e) })) }, aci)) g.por.forEach((p, i) => { o[p.i] = g.t + 1; if (g.kon) konDer(g, p, p.r + p.et, (x, y, der) => { o[p.i] = Math.max(o[p.i], der); }); });
    return o;
  }
  // K: [{ P, T, r, et }] cozulen kanallar, FL: flanslar() (uretim cercevesinde), F: cerceve. Donen: dunya koordinatinda [x,y,z]
  function ayakYer(K, FL, portlar, F, A0, aci) { // once ic kose yuvarlatmasina da yer birakilir, sigmazsa paysiz denenir
    const y = ayakYer1(K, FL, portlar, F, { ...A0, rh: A0.rh + (A0.pay || 0) }, aci); return y.length >= A0.n || !A0.pay ? y : ayakYer1(K, FL, portlar, F, A0, aci);
  }
  function ayakYer1(K, FL, portlar, F, { n, rb, rh }, aci) {
    const pr = v => [dot(v, F.r), dot(v, F.k), dot(v, F.U)], cl = Math.cos(Math.min(80, aci + 2) * RD), D = []; let z0 = 1e9;
    for (const k of K) for (let i = 0; i < k.P.length / 3; i += 3) { const p = pr(k.P.slice(3 * i, 3 * i + 3)), t = pr(k.T.slice(3 * i, 3 * i + 3)), ct = Math.hypot(t[0], t[1]); D.push([p[0], p[1], k.r + k.et]); z0 = Math.min(z0, p[2] - (k.r + k.et) * ct * Math.max(1, ct / cl)); }
    for (const f of FL) f.A.forEach((A, ai) => A.forEach((q, i) => { const s = A[(i + 1) % A.length], m = Math.max(1, Math.ceil(Math.hypot(s[0] - q[0], s[1] - q[1]) / 3)); for (let j = 0; j < m; j++) for (const d of [0, -f.t / 2, -f.t]) { const x = q[0] + (s[0] - q[0]) * j / m, y = q[1] + (s[1] - q[1]) * j / m, v = [0, 1, 2].map(c => f.o[c] + x * f.a[c] + y * f.b[c] + d * f.e[c]); D.push([v[0], v[1], 0]); if (!ai) z0 = Math.min(z0, v[2]); } }));
    if (!D.length) return []; const x0 = Math.min(...D.map(d => d[0] - d[2])), x1 = Math.max(...D.map(d => d[0] + d[2])), y0 = Math.min(...D.map(d => d[1] - d[2])), y1 = Math.max(...D.map(d => d[1] + d[2])), M = rb + rh + 4, aday = [], PL = portlar.map(p => ({ p: pr(p.p), e: pr(p.e) })).filter(p => Math.abs(p.e[2]) < .7);
    const ics = FL.map(f => { const q = f.A.flat().flatMap(a => [0, -f.t].map(d => [0, 1].map(c => f.o[c] + a[0] * f.a[c] + a[1] * f.b[c] + d * f.e[c]))); return zarf(q); }), ad = Math.max(1, Math.max(x1 - x0, y1 - y0) / 160);
    for (let x = x0 - M; x <= x1 + M; x += ad) for (let y = y0 - M; y <= y1 + M; y += ad) { if (PL.some(p => { const l = Math.hypot(p.e[0], p.e[1]); return ((x - p.p[0]) * p.e[0] + (y - p.p[1]) * p.e[1]) / l > -rb; }) || ics.some(A => A.length > 2 && cok2(A, x, y) < rh + 1)) continue; let ok = true; for (const d of D) if ((d[0] - x) ** 2 + (d[1] - y) ** 2 < (d[2] + rh + 1) ** 2) { ok = false; break; } if (ok) aday.push([x, y]); }
    const uz = x1 - x0 >= y1 - y0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, KS = { 2: [[x0, y0], [x1, y1]], 3: uz ? [[x0, y0], [x1, y0], [mx, y1]] : [[x0, y0], [x0, y1], [x1, my]], 4: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 6: uz ? [[x0, y0], [mx, y0], [x1, y0], [x1, y1], [mx, y1], [x0, y1]] : [[x0, y0], [x0, my], [x0, y1], [x1, y1], [x1, my], [x1, y0]] }[n] || []; let o = [];
    // civatalar birbirinden uzak ve parcanin iki yanina dagilmis olsun; yer yoksa aralik adim adim azalir
    const ters = (q, k, i, m) => (q[i] - m) * (k[i] - m) < 0, kisa = Math.min(x1 - x0, y1 - y0);
    for (const ar of [.7, .5, .35, 0]) { o = []; for (const k of KS) { let en = 1e9, b = null; for (const q of aday) { const u = Math.hypot(q[0] - k[0], q[1] - k[1]) - .15 * Math.min(40, Math.hypot(q[0] - mx, q[1] - my)) + (ters(q, k, 0, mx) ? .6 * (x1 - x0) : 0) + (ters(q, k, 1, my) ? .6 * (y1 - y0) + .3 * (x1 - x0) : 0); if (u < en && !o.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < Math.max(2.2 * rb, ar * kisa))) { en = u; b = q; } } if (b) o.push(b); } if (o.length === KS.length) break; }
    return o.map(q => [0, 1, 2].map(j => q[0] * F.r[j] + q[1] * F.k[j] + z0 * F.U[j]));
  }
  return { kur, flanslar, duzBoy, ayakYer };
}
if (typeof module !== 'undefined') module.exports = Govde;
