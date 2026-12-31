// Kanal rota cozucusu. Tarayicida Web Worker icinde, testte Node icinde calisir.
// Girdi G: { B:[x,y,z] uretim yonu, et, aci, yatay, bukum (x cap), duz (x cap), dik:bool, oncelik, kutu:null|{min,max},
//            kanallar:[{ id, ad, cap, kilit, bas:Uc, son:Uc }] }   Uc: { tip:'port', p, e } | { tip:'kanal', id, t? }  t: baglanti yeri (0..1), yoksa cozucu secer
// kanal.et: kanalin cevresindeki en az et (yoksa G.et). Iki kanal arasinda buyuk olan gecerlidir
// G.ekler: [{ o, ax:[a,b,e], lo:[3], hi:[3] }] kutuya eklenen cikintilar; kanal kutuda ya da bunlardan birinde kalmali
// G.model: { o, h, n, D } zarf modelinin isaretli uzaklik alani (model.js alan). Verilirse kanal, etiyle birlikte kutu yerine modelin icinde kalir. port.egri: port egri yuzeyde
// kanal.duzEn:[a,b]: uclarda en az duz boy (mm, flans kalinligi). kanal.duzIs:[a,b]: istenen duz boy; saglanamazsa cozum yine gecerlidir
// G.engel: [{ a, b, r, ad, k }] (k: muaf kanal, kendi disli agzi) rotanin et kadar uzagindan gecmesi gereken silindirler (civata delikleri)
// kanal.kesit: 'yuvarlak' (varsayilan) | 'damla'
// e = portun parcadan DISARI baktigi yon. Bagli kanalin ana kanali listede daha once gelmeli.
function Cozucu() {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const AGIRLIK = { kompakt: { zarf: .06, bukum: .4 }, denge: { zarf: .02, bukum: 2 }, akis: { zarf: .004, bukum: 6 } };
  const RAMPA = Math.sin(40 * Math.PI / 180); // baglanti ana kanaldan en az ~40 derece ile ayrilir

  function denetle(G) {
    const h = [], gor = new Set();
    if (!(len(G.B) > 0)) h.push('Build direction cannot be a zero vector.');
    for (const k of G.kanallar) {
      for (const [u, ad] of [[k.bas, 'inlet'], [k.son, 'outlet']]) {
        if (u.tip === 'port') { if (![...u.p, ...u.e].every(Number.isFinite) || !(len(u.e) > 0)) h.push(`${k.ad}: ${ad} position or direction is missing.`); }
        else if (!gor.has(u.id)) h.push(`${k.ad}: the channel it joins was not found.`);
      }
      if (!(k.cap > 0)) h.push(`${k.ad}: diameter must be above zero.`);
      if (k.et != null && !(k.et > 0)) h.push(`${k.ad}: wall must be above zero.`);
      gor.add(k.id);
    }
    if (h.length) return h;
    const ps = G.kanallar.flatMap(k => [k.bas, k.son].filter(u => u.tip === 'port').map(u => ({ k, u })));
    for (let i = 0; i < ps.length; i++) for (let j = 0; j < i; j++) {
      const d = len(sub(ps[i].u.p, ps[j].u.p)), g = (ps[i].k.cap + ps[j].k.cap) / 2 + Math.max(ps[i].k.et ?? G.et, ps[j].k.et ?? G.et);
      if (d < g - 1e-6) h.push(`${ps[j].k.ad} and ${ps[i].k.ad} ports are too close: ${d.toFixed(1)} mm between centres, ${g.toFixed(1)} mm needed.`);
    }
    return h;
  }

  function coz(G, sec) {
    const t0 = Date.now(), sure0 = sec.sure ?? 4000; let sure = sure0; const B = unit(G.B), cL = Math.cos(G.aci * Math.PI / 180), A = { ...(AGIRLIK[G.oncelik] || AGIRLIK.denge), damla: G.dik ? 3 : .35 };
    let tohum = (sec.tohum ?? 7) >>> 0;
    const rnd = () => { tohum = (tohum + 0x6D2B79F5) >>> 0; let t = tohum; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    const no = Object.fromEntries(G.kanallar.map((k, i) => [k.id, i]));
    const C = G.kanallar.map((k, i) => { const r = k.cap / 2, u = x => x.tip === 'port' ? { p: x.p, e: unit(x.e), egri: !!x.egri } : { ana: no[x.id], sabit: x.t }; return { i, r, W: k.et ?? G.et, Rm: G.bukum * k.cap, duz: Math.max(G.duz * k.cap, .5, ...(k.duzEn || [])), duzIs: k.duzIs || [0, 0], a: u(k.bas), b: u(k.son), kilit: !!k.kilit, yat: k.cap > G.yatay + 1e-9, damla: k.kesit === 'damla' }; });
    const N = C.length, portlar = C.flatMap(c => [c.a, c.b].filter(u => u.p).map(u => ({ ...u, r: c.r, W: c.W, i: c.i })));
    const cocuk = C.map(() => []); for (const c of C) for (const u of [c.a, c.b]) if (u.ana != null && !cocuk[u.ana].includes(c.i)) cocuk[u.ana].push(c.i);
    const soy = C.map((_, i) => { const s = [i]; for (const x of s) for (const y of cocuk[x]) if (!s.includes(y)) s.push(y); return s.sort((a, b) => a - b); });

    // --- sinir kutusu: porta bakan yuz portun yuzudur, digerlerinde manevra payi vardir
    const rx = Math.max(...C.map(c => c.r + c.W)), kutu = G.kutu || (() => {
      const min = [0, 0, 0], max = [0, 0, 0];
      for (let i = 0; i < 3; i++) for (const y of [1, -1]) {
        const bak = portlar.filter(p => p.e[i] * y > .9).map(p => p.p[i] * y), hep = portlar.map(p => p.p[i] * y + (Math.abs(p.e[i]) > .9 ? 0 : p.r + p.W));
        const s = bak.length ? Math.max(...bak, ...hep) : Math.max(...hep) + 2.5 * rx + 10; if (y > 0) max[i] = s; else min[i] = -s;
      }
      return { min, max };
    })();

    // --- zarf modeli: kesitin et payli cevresindeki 12 nokta malzemenin icinde olmali. Donen: en buyuk tasma (mm)
    const Mo = G.model || null, CS = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6), i > 6 ? 12 - i : i]);
    const uzak = Mo ? (x, y, z) => {
      const { o, h, n, D } = Mo, a = (x - o[0]) / h, b = (y - o[1]) / h, c = (z - o[2]) / h, A = Math.max(0, Math.min(n[0] - 1.001, a)), E = Math.max(0, Math.min(n[1] - 1.001, b)), F = Math.max(0, Math.min(n[2] - 1.001, c)), i = A | 0, j = E | 0, k = F | 0, u = A - i, v = E - j, w = F - k, m = i + n[0] * (j + n[1] * k), q = n[0], t = n[0] * n[1];
      const d = ((D[m] * (1 - u) + D[m + 1] * u) * (1 - v) + (D[m + q] * (1 - u) + D[m + q + 1] * u) * v) * (1 - w) + ((D[m + t] * (1 - u) + D[m + t + 1] * u) * (1 - v) + (D[m + t + q] * (1 - u) + D[m + t + q + 1] * u) * v) * w;
      return a === A && b === E && c === F ? d : d + h * Math.hypot(a - A, b - E, c - F);
    } : null;
    function halka(px, py, pz, tx, ty, tz, ux, uy, uz, r, tip, W, pay) {
      const t0 = uzak(px, py, pz); if (t0 <= -(tip + W) - pay) return 0; if (ux * ux + uy * uy + uz * uz < .5) { const k = Math.abs(tx) < .9 ? [1, 0, 0] : [0, 1, 0], q = k[0] * tx + k[1] * ty, l = Math.hypot(k[0] - q * tx, k[1] - q * ty, q * tz); ux = (k[0] - q * tx) / l; uy = (k[1] - q * ty) / l; uz = -q * tz / l; }
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux, fl = tip > r + 1e-6 ? Math.acos(r / tip) : 0; let en = Math.max(0, t0 + pay);
      for (const [c, s, i] of CS) { const f = i * Math.PI / 6, R = (f < fl ? r / Math.cos(fl - f) : r) + W, d = uzak(px + R * (c * ux + s * vx), py + R * (c * uy + s * vy), pz + R * (c * uz + s * vz)) + pay; if (d > en) en = d; } return en;
    }

    const EN = (G.engel || []).map(e => ({ ...e, d: sub(e.b, e.a) }));
    const altY = [0, 1, 2].findIndex(i => Math.abs(B[i]) > .999);
    // --- koseli yol -> yayli yol ornekleri
    function yol(c, pts, adim, gs) {
      const n = pts.length, P = [], T = [], U = [], tip = [], S = [], cl = cL, r = c.r, W = c.W;
      let boy = 0, bukum = 0, ihlal = 0, dml = 0;
      const u = [], sl = []; for (let i = 0; i + 1 < n; i++) { const d = sub(pts[i + 1], pts[i]), l = len(d); sl.push(l); u.push(l > 1e-9 ? [d[0] / l, d[1] / l, d[2] / l] : (u[i - 1] || [1, 0, 0])); }
      const al = new Array(n).fill(0), Tn = new Array(n).fill(0), Rk = new Array(n).fill(0);
      for (let i = 1; i < n - 1; i++) { al[i] = Math.acos(Math.max(-1, Math.min(1, dot(u[i - 1], u[i])))); Tn[i] = c.Rm * Math.tan(Math.min(al[i], 2.9) / 2); bukum += al[i]; if (al[i] > 2.4) ihlal += (al[i] - 2.4) * 10; }
      Tn[0] = c.a.p ? c.duz : r; Tn[n - 1] = c.b.p ? c.duz : r;
      const bos = sl.map((l, i) => { const s = l - Tn[i] - Tn[i + 1]; if (s < 0) ihlal -= s; return Math.max(0, s); });
      for (let i = 1; i < n - 1; i++) { const t = Math.tan(Math.min(al[i], 2.9) / 2); Rk[i] = t > 1e-6 ? Math.min(2.5 * c.Rm, c.Rm + c._b * .5 * Math.min(bos[i - 1], bos[i]) / t) : c.Rm; Tn[i] = Rk[i] * t; }
      Tn[0] = Tn[n - 1] = 0;
      const koy = (p, t) => {
        const bt = dot(B, t), x = B[0] - bt * t[0], y = B[1] - bt * t[1], z = B[2] - bt * t[2], ct = Math.hypot(x, y, z), k = ct > 1e-9 ? 1 / ct : 0, tp = c.damla && ct > cl ? r * ct / cl : r;
        P.push(p[0], p[1], p[2]); T.push(t[0], t[1], t[2]); U.push(x * k, y * k, z * k); tip.push(tp); S.push(boy); if (ct > cl + 1e-6) dml++;
      };
      for (let i = 0; i < sl.length; i++) {
        const s0 = Tn[i], s1 = Math.max(s0, sl[i] - Tn[i + 1]), k = Math.max(1, Math.ceil((s1 - s0) / adim));
        for (let j = i ? 1 : 0; j <= k; j++) { if (j) boy += (s1 - s0) / k; koy(add(pts[i], u[i], s0 + (s1 - s0) * j / k), u[i]); }
        if (i < sl.length - 1 && al[i + 1] > 1e-5) {
          const a = Math.min(al[i + 1], 2.9), R = Rk[i + 1], q = pts[i + 1], e = unit(sub(u[i + 1], u[i])), o = add(q, e, R / Math.cos(a / 2)), nr = unit(add(u[i + 1], u[i], -Math.cos(al[i + 1]))), m = Math.max(2, Math.ceil(R * a / adim));
          for (let j = 1; j <= m; j++) { const f = a * j / m, cf = Math.cos(f), sf = Math.sin(f); boy += R * a / m; koy(add(add(o, nr, -R * cf), u[i], R * sf), [u[i][0] * cf + nr[0] * sf, u[i][1] * cf + nr[1] * sf, u[i][2] * cf + nr[2] * sf]); }
        }
      }
      let ist = 0; if (c.a.p) ist += Math.max(0, c.duzIs[0] - (sl[0] - Tn[1] * (n > 2 ? 1 : 0))) * (n > 2 && al[1] > .05 ? 1 : 0); if (c.b.p) ist += Math.max(0, c.duzIs[1] - (sl[n - 2] - Tn[n - 2] * (n > 2 ? 1 : 0))) * (n > 2 && al[n - 2] > .05 ? 1 : 0);
      const M = S.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let ceza = ihlal, altC = 0, kutuC = 0, kutuM = 0, onC = 0, kendi = 0;
      const ekler = G.kutu && G.ekler || []; let onceIc = false, onceDis = false; const pM = Mo ? adim > .6 ? .15 + .25 * Mo.h : .1 : 0, z0M = c.a.p ? c.a.egri ? c.duz : Math.min(c.duz, 1.5 * Mo?.h + pM) : 0, z1M = c.b.p ? c.b.egri ? c.duz : Math.min(c.duz, 1.5 * Mo?.h + pM) : 0;
      const tasma = (x, tt, uu, tp, lo, hi) => { const w = Math.sqrt(Math.max(0, 1 - tt * tt)); return Math.max(0, x + Math.max(r * w, tp * uu) + W * w - hi) + Math.max(0, lo - x + Math.max(r * w, -tp * uu) + W * w); };
      const ekte = (p, t, u, tp, en) => { for (const k of ekler) { const v = sub(p, k.o); let d = 0; for (let i = 0; i < 3 && d < en; i++) d += tasma(dot(v, k.ax[i]), dot(t, k.ax[i]), dot(u, k.ax[i]), tp, k.lo[i], k.hi[i]); en = Math.min(en, d); } return en; };
      for (let q = 0; q < M; q++) {
        const ic = !(c.a.p && S[q] < c.duz - 1e-6) && !(c.b.p && S[q] > boy - c.duz + 1e-6);
        let dis = 0;
        for (let i = 0; i < 3; i++) {
          const x = P[3 * q + i], tt = T[3 * q + i], e = r * Math.sqrt(Math.max(0, 1 - tt * tt)), up = tip[q] * U[3 * q + i], eA = Math.max(e, up) + W, eE = Math.max(e, -up) + W;
          const uc = tt * tt > .98 ? 0 : 1; if (x + uc * eA > hi[i]) hi[i] = x + uc * eA; if (x - uc * eE < lo[i]) lo[i] = x - uc * eE;
          if (ic && !Mo) { const w = Math.sqrt(Math.max(0, 1 - tt * tt)); dis += Math.max(0, x + (eA - W) + W * w - kutu.max[i]) + Math.max(0, kutu.min[i] - x + (eE - W) + W * w); }
        }
        if (altY >= 0 && ic && !Mo) { const ct = Math.sqrt(Math.max(0, 1 - (T[3 * q + altY] * B[altY]) ** 2)), d = (r + W) * ct * Math.max(1, ct / cl), t = B[altY] > 0 ? kutu.min[altY] - P[3 * q + altY] + d : P[3 * q + altY] + d - kutu.max[altY]; if (t > altC) altC = t; }
        if (Mo && S[q] >= z0M - 1e-6 && S[q] <= boy - z1M + 1e-6) dis = halka(P[3 * q], P[3 * q + 1], P[3 * q + 2], T[3 * q], T[3 * q + 1], T[3 * q + 2], U[3 * q], U[3 * q + 1], U[3 * q + 2], r, tip[q], W, pM);
        if (ekler.length && !Mo) { // kutudan tasan yer bir cikintinin icinde olabilir; gecis araligi ayrica sik denetlenir
          const a3 = (A, n) => [A[3 * n], A[3 * n + 1], A[3 * n + 2]], d0 = dis > 0; if (d0) dis = ekte(a3(P, q), a3(T, q), a3(U, q), tip[q], dis);
          if (q && ic && onceIc && d0 !== onceDis) for (let m = 1; m < 10; m++) {
            const gp = adim > .6 ? .3 : 0, w = m / 10, ara = A => a3(A, q - 1).map((x, n) => x * (1 - w) + A[3 * q + n] * w), p = ara(P), t = unit(ara(T)), u = ara(U), tp = tip[q - 1] * (1 - w) + tip[q] * w; let d = 0;
            for (let n = 0; n < 3; n++) d += tasma(p[n], t[n], u[n], tp, kutu.min[n] + gp, kutu.max[n] - gp); // gp: yalniz aramada pay
            if (d > 0) d = ekte(p, t, u, tp, d); if (d > kutuM) kutuM = d; kutuC += d;
          }
          onceIc = ic; onceDis = d0;
        }
        kutuC += dis; if (dis > kutuM) kutuM = dis;
        for (const p of portlar) if (p.i !== c.i) { // portun 30 mm onu bos kalir
          const dx = P[3 * q] - p.p[0], dy = P[3 * q + 1] - p.p[1], dz = P[3 * q + 2] - p.p[2], s = Math.max(0, Math.min(30, dx * p.e[0] + dy * p.e[1] + dz * p.e[2]));
          if (s > 0) onC += Math.max(0, tip[q] + p.r + Math.max(W, p.W) - Math.hypot(dx - s * p.e[0], dy - s * p.e[1], dz - s * p.e[2]));
        }
      }
      const uz = Math.PI * c.Rm + 4 * r; if (boy > uz) for (let i = 0; i < M; i += 2) for (let j = i + 2; j < M; j += 2) if (S[j] - S[i] > uz) { const d = Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]); kendi += Math.max(0, tip[i] + tip[j] + W - d); }
      for (const [x, son] of [[c.a, 0], [c.b, 1]]) if (x.ana != null) { const g = gs[x.ana], s = (son ? c._t1 : c._t0) * g.boy, m = C[x.ana].duz * .5 + r + C[x.ana].r * .5; ceza += Math.max(0, m - s) + Math.max(0, s - g.boy + m); }
      let eng = 0; for (const e of EN) { if (e.k === c.i) continue; const [ax, ay, az] = e.a, L2 = e.d[0] * e.d[0] + e.d[1] * e.d[1] + e.d[2] * e.d[2]; for (let q = 0; q < M; q++) { const x = P[3 * q] - ax, y = P[3 * q + 1] - ay, z = P[3 * q + 2] - az, s = Math.max(0, Math.min(1, (x * e.d[0] + y * e.d[1] + z * e.d[2]) / L2)), u = Math.hypot(x - s * e.d[0], y - s * e.d[1], z - s * e.d[2]) - tip[q] - e.r - W; if (u < 0 && !(c.a.p && S[q] < c.duz) && !(c.b.p && S[q] > boy - c.duz)) eng -= u; } }
      ceza += kutuC + onC + kendi + eng;
      const f = Math.PI * (r + W) ** 2 / 1000 * boy * (1 + (c.damla || c.yat ? A.damla : 0) * dml / M) + A.bukum * bukum / (Math.PI / 2) + .3 * ist + 2 * altC;
      return { P, T, U, tip, S, n: M, boy, bukum, dml, ihlal, kutuC, kutuM, onC, kendi, eng, ceza, f, lo, hi, pts, Rk };
    }
    function nokta(g, t) { const s = t * g.boy; let a = 0, b = g.n - 1; while (b - a > 1) { const m = a + b >> 1; if (g.S[m] <= s) a = m; else b = m; } const k = g.S[b] > g.S[a] ? (s - g.S[a]) / (g.S[b] - g.S[a]) : 0; return [0, 1, 2].map(i => g.P[3 * a + i] * (1 - k) + g.P[3 * b + i] * k); }
    function geo(i, v, adim, gs) {
      const c = C[i], pts = []; v.t0 = c.a.sabit ?? v.t0; v.t1 = c.b.sabit ?? v.t1; c._t0 = v.t0; c._t1 = v.t1; c._b = v.b ?? 1; // b: bukumu genisletme orani
      if (c.a.p) { pts.push(c.a.p); if (v.tek !== 2) pts.push(add(c.a.p, c.a.e, -v.s0)); } else pts.push(nokta(gs[c.a.ana], v.t0));
      pts.push(...v.m);
      if (c.b.p) { if (!v.tek) pts.push(add(c.b.p, c.b.e, -v.s1)); pts.push(c.b.p); } else pts.push(nokta(gs[c.b.ana], v.t1));
      return yol(c, pts, adim, gs);
    }
    // iki kanal arasi: eksenler arasi mesafe - kesitlerin o yondeki destegi - et
    function cift(i, j, gi, gj, pay, enAz) {
      const ci = C[i], cj = C[j], W = Math.max(ci.W, cj.W); if (!enAz) for (let k = 0; k < 3; k++) if (gi.lo[k] - W > gj.hi[k] || gj.lo[k] - W > gi.hi[k]) return 0;
      const ri = ci.r, rj = cj.r, Pi = gi.P, Pj = gj.P, Ui = gi.U, Uj = gj.U;
      const jB = cj.a.ana === i, jS = cj.b.ana === i, iB = ci.a.ana === j, iS = ci.b.ana === j, bag = jB || jS || iB || iS;
      const kaba = Math.max(...[1.4143 * ri / Math.min(1, cL * 1.4142), 1.4143 * rj / Math.min(1, cL * 1.4142)]) * 2 + W + pay; let c = 0, en = 1e9;
      for (let a = 0; a < gi.n; a++) {
        const x = Pi[3 * a], y = Pi[3 * a + 1], z = Pi[3 * a + 2], ta = gi.tip[a]; let ra = 1e9; if (iB) ra = gi.S[a]; if (iS) ra = Math.min(ra, gi.boy - gi.S[a]);
        for (let b = 0; b < gj.n; b++) {
          const dx = Pj[3 * b] - x, dy = Pj[3 * b + 1] - y, dz = Pj[3 * b + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (!enAz && d2 > kaba * kaba) continue;
          const d = Math.sqrt(d2) || 1e-9, hi = Math.max(ri, ta * (Ui[3 * a] * dx + Ui[3 * a + 1] * dy + Ui[3 * a + 2] * dz) / d), hj = Math.max(rj, -gj.tip[b] * (Uj[3 * b] * dx + Uj[3 * b + 1] * dy + Uj[3 * b + 2] * dz) / d);
          let g = hi + hj + W + pay;
          if (bag) { let s = ra; if (jB) s = Math.min(s, gj.S[b]); if (jS) s = Math.min(s, gj.boy - gj.S[b]); if (s * RAMPA < g) { g = s * RAMPA; if (d < g) c += g - d; continue; } }
          if (d < g) c += g - d; if (d - hi - hj < en) en = d - hi - hj;
        }
      }
      return enAz ? { c, en } : c;
    }
    const zarfH = gs => { let v = 1; for (let i = 0; i < 3; i++) { let a = 1e9, b = -1e9; for (const g of gs) { if (g.lo[i] < a) a = g.lo[i]; if (g.hi[i] > b) b = g.hi[i]; } v *= b - a; } return v / 1000; };
    function durum(vs, adim, pay) { const gs = []; for (let i = 0; i < N; i++) gs[i] = geo(i, vs[i], adim, gs); const M = C.map(() => new Float64Array(N)); let c = 0, f = 0; for (let i = 0; i < N; i++) { c += gs[i].ceza; f += gs[i].f; for (let j = 0; j < i; j++) c += M[i][j] = M[j][i] = cift(i, j, gs[i], gs[j], pay); } const z = zarfH(gs); return { vs, gs, M, c, f: f + A.zarf * z, z }; }

    // --- baslangic yollari
    function ozel(i, gs) { // tek koseli ya da dumduz cozum varsa
      const c = C[i];
      if (c.a.p && c.b.p) {
        const u = c.a.e.map(x => -x), v = c.b.e.map(x => -x), w = sub(c.b.p, c.a.p), k = dot(u, v), dn = 1 - k * k;
        if (dn < 1e-6) return k < 0 && len(sub(w, u.map(x => x * dot(w, u)))) < .01 && dot(w, u) > 0 ? { tek: 2, s0: 0, s1: 0, t0: 0, t1: 0, m: [] } : null;
        const s = (dot(w, u) - k * dot(w, v)) / dn, t = (k * dot(w, u) - dot(w, v)) / dn; return s > 0 && t > 0 && len(sub(add(c.a.p, u, s), add(c.b.p, v, t))) < .01 ? { tek: 1, s0: s, s1: 0, t0: 0, t1: 0, m: [] } : null;
      }
      return null;
    }
    function yeni(i, gs) {
      const c = C[i], o = ozel(i, gs); if (o && rnd() < .5) return o;
      const v = { s0: c.duz * (1 + rnd() * 1.5) + c.Rm * rnd(), s1: c.duz * (1 + rnd() * 1.5) + c.Rm * rnd(), t0: .1 + .8 * rnd(), t1: .1 + .8 * rnd(), m: [] }, m = rnd() < .45 ? 0 : rnd() < .7 ? 1 : 2;
      if (c.a.ana != null && c.b.p || c.b.ana != null && c.a.p) { // baglantiyi porta yakin yerde ara
        const bas = c.a.ana != null, g = gs[bas ? c.a.ana : c.b.ana], p = add((bas ? c.b : c.a).p, (bas ? c.b : c.a).e, -c.duz - c.Rm); let en = 1e9, t = .5; for (let q = 0; q < g.n; q++) { const d = Math.hypot(g.P[3 * q] - p[0], g.P[3 * q + 1] - p[1], g.P[3 * q + 2] - p[2]); if (d < en) { en = d; t = g.S[q] / g.boy; } }
        if (rnd() < .6) v[bas ? 't0' : 't1'] = Math.max(.08, Math.min(.92, t + .1 * gauss()));
      }
      const g0 = c.a.p || nokta(gs[c.a.ana], v.t0), g1 = c.b.p || nokta(gs[c.b.ana], v.t1);
      for (let q = 0; q < m; q++) { const k = (q + 1) / (m + 1); const sec1 = () => [0, 1, 2].map(x => { const lo = kutu.min[x] + c.r + c.W, hi = kutu.max[x] - c.r - c.W; return Math.max(lo, Math.min(hi, rnd() < .5 ? g0[x] * (1 - k) + g1[x] * k + gauss() * 15 : lo + (hi - lo) * rnd())); }); let p = sec1(); if (Mo) for (let y = 0; y < 12 && uzak(...p) > -(c.r + c.W) * (y < 8 ? 1 : .5); y++) p = sec1(); v.m.push(p); }
      return v;
    }
    const kop = v => ({ ...v, m: v.m.map(p => [...p]) }), PAY = .2; let ADIM = 3;
    const serbest = C.map(c => c.i).filter(i => !C[i].kilit);
    let sayac = 0;
    function tavla(D, tur, sicak, adimMax, odak) {
      const adim = D.vs.map(() => adimMax), liste = odak && odak.length ? odak : serbest; if (!liste.length) return D;
      for (let k = 0; k < tur; k++) {
        const i = liste[rnd() * liste.length | 0], v = D.vs[i], x = k / tur, lam = 1 + 9 * x, T = sicak * (1 - x) ** 2 * (x < .7 ? 1 : 0), c = C[i]; if (v.tek && (v.tek === 2 || D.gs[i].ceza + D.M[i].reduce((a, b) => a + b, 0) < .05)) continue; sayac++;
        const y = kop(v), g = adim[i], h = []; if (c.a.p) h.push(0); else if (c.a.sabit == null) h.push(2, 2); if (c.b.p) h.push(1); else if (c.b.sabit == null) h.push(3, 3); for (let q = 0; q < y.m.length; q++) h.push(4 + q, 4 + q);
        const s = v.tek || !h.length || rnd() < .06 ? -1 : h[rnd() * h.length | 0];
        if (s < 0) y.b = Math.max(0, Math.min(1, (y.b ?? 1) + .35 * gauss())); else if (s === 0) y.s0 = Math.max(c.duz, y.s0 + gauss() * g); else if (s === 1) y.s1 = Math.max(c.duz, y.s1 + gauss() * g);
        else if (s < 4) { const q = s === 2 ? 't0' : 't1', ana = s === 2 ? c.a.ana : c.b.ana; y[q] = Math.max(.02, Math.min(.98, y[q] + gauss() * g / D.gs[ana].boy)); }
        else if (rnd() < .03) y.m.splice(s - 4, 1); else y.m[s - 4] = y.m[s - 4].map(a => a + gauss() * g);
        const et = soy[i], gs = D.gs.slice(), vs = D.vs.slice(); vs[i] = y; for (const e of et) gs[e] = geo(e, vs[e], ADIM, gs);
        let dc = 0, df = 0; const yM = []; for (const e of et) { dc += gs[e].ceza - D.gs[e].ceza; df += gs[e].f - D.gs[e].f; for (let j = 0; j < N; j++) { if (j === e || et.includes(j) && j > e) continue; const q = cift(e, j, gs[e], gs[j], PAY); dc += q - D.M[e][j]; yM.push(e, j, q); } }
        const z = zarfH(gs), d = df + A.zarf * (z - D.z) + lam * dc;
        if (d < 0 || T > 0 && rnd() < Math.exp(-d / T)) { D.vs = vs; D.gs = gs; D.c += dc; D.f += df + A.zarf * (z - D.z); D.z = z; for (let q = 0; q < yM.length; q += 3) D.M[yM[q]][yM[q + 1]] = D.M[yM[q + 1]][yM[q]] = yM[q + 2]; adim[i] = Math.min(12, g * 1.15); } else adim[i] = Math.max(.02, g * .97);
      }
      return D;
    }
    const kopD = D => ({ ...D, gs: D.gs.slice(), vs: D.vs.slice(), M: D.M.map(m => m.slice()) }), uyg = D => D.c < .1, iyi = (a, b) => !b || (uyg(a) !== uyg(b) ? uyg(a) : uyg(a) ? a.f < b.f - 1e-6 : a.c < b.c);

    const gecerli = (v, c) => v && Array.isArray(v.m) && !(v.tek && !ozel(c.i));
    function kur(sicakMi) { const vs = [], gs = []; for (let i = 0; i < N; i++) { const e = sec.bas && sec.bas[C[i].i] && G.kanallar[i] && sec.bas[i]; let v = (sicakMi || C[i].kilit) && gecerli(e, C[i]) ? kop(e) : yeni(i, gs); if (v.tek && !C[i].kilit) { const o = ozel(i); v = o || yeni(i, gs); } vs.push(v); gs.push(geo(i, v, ADIM, gs)); } return durum(vs, ADIM, PAY); }
    if (!N) return null;
    let en = null, ada = null, durgun = 0, sonHaber = 0; const cevrim = Math.min(1400 * Math.max(1, serbest.length), 9000), son = () => Date.now() - t0;
    if (!serbest.length) en = kur(true);
    while (serbest.length && (son() < sure * (Mo || G.ekler && G.ekler.length ? .65 : .85) || !en || !uyg(en) && sure < 3 * sure0 && (sure += sure0 / 2, true))) {
      let D; // ada: bir baslangictan surdurulen arama. Ilerlemezse bastan baslanir, en iyi hep saklanir
      if (!ada) D = tavla(kur(!en), cevrim * (en ? 1.5 : 1) | 0, !en && sec.bas ? .4 : 1.3, 7);
      else { // birkac kanali sokup yeniden rotala
        D = kopD(ada); const kotu = serbest.filter(i => ada.gs[i].ceza + ada.M[i].reduce((a, b) => a + b, 0) > .05), n = 1 + (rnd() * Math.min(3, serbest.length) | 0), sec2 = new Set();
        while (sec2.size < n) sec2.add(kotu.length && rnd() < .7 && !kotu.every(i => sec2.has(i)) ? kotu[rnd() * kotu.length | 0] : serbest[rnd() * serbest.length | 0]);
        for (let i = 0; i < N; i++) { if (sec2.has(i)) D.vs[i] = yeni(i, D.gs); D.gs[i] = geo(i, D.vs[i], ADIM, D.gs); }
        D = durum(D.vs, ADIM, PAY); D = tavla(D, cevrim * .45 | 0, .8, 6, [...sec2]); D = tavla(D, cevrim * .55 | 0, .15, 2);
      }
      if (iyi(D, ada)) { durgun = ada && uyg(ada) && ada.f - D.f < .05 ? durgun + 1 : 0; ada = kopD(D); } else durgun++;
      if (iyi(ada, en)) en = kopD(ada);
      if (durgun > 5 + 2 * serbest.length) { ada = null; durgun = 0; }
      if (sec.haber && Date.now() - sonHaber > 300) { sonHaber = Date.now(); sec.haber({ oran: Math.min(.99, son() / sure), sonuc: rapor(en, false) }); }
    }
    // cikinti agzinda kaba ornekleme kucuk tasmalari kacirir; son ayar ince adimla yapilir
    if (serbest.length && (Mo || G.ekler && G.ekler.length)) { ADIM = 1; en = durum(en.vs, ADIM, PAY); }
    if (serbest.length) { const s = kopD(en); do { const D = tavla(kopD(s), 1500, 0, .6); if (iyi(D, en)) en = kopD(D); Object.assign(s, kopD(en)); } while (son() < sure); }
    return rapor(en, true);

    // port deligi ve eti yuzun kenarindan tasiyorsa hicbir rota duzeltemez
    function kenar(i) { const c = C[i]; for (const [u, a] of [[c.a, 'inlet'], [c.b, 'outlet']]) if (u.p) { if (Math.abs(uzak(...u.p)) > .3 + .3 * Mo.h) return `the ${a} is not on the model surface`; if (u.egri) continue; const s = 1.5 * Mo.h + .1, q = add(u.p, u.e, -s); if (halka(...q, ...u.e, 0, 0, 0, c.r, c.r, c.W, 0) > .1 + .3 * Mo.h) return `the ${a} is too close to an edge or a hole of the model`; } return ''; }
    function rapor(E, ince) {
      const D = durum(E.vs, ince ? .5 : 1.5, 0), et = [], sorun = [], ad = i => G.kanallar[i].ad; let enAz = 1e9;
      const yakin = C.map(() => 1e9);
      for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { const q = cift(i, j, D.gs[i], D.gs[j], 0, true), W = Math.max(C[i].W, C[j].W); if (q.en < 1e8 && !cocuk[j].includes(i) && !cocuk[i].includes(j)) { yakin[i] = Math.min(yakin[i], q.en); yakin[j] = Math.min(yakin[j], q.en); enAz = Math.min(enAz, q.en); } if (q.en < W - .03) sorun.push(q.en < 0 ? `${ad(j)} and ${ad(i)} intersect.` : `Wall between ${ad(j)} and ${ad(i)} is ${q.en.toFixed(1)} mm, ${W} mm needed.`); else if (q.c > .5) sorun.push(`${ad(i)} joins ${ad(j)} at too shallow an angle.`); }
      D.gs.forEach((g, i) => { if (g.ihlal > .05) sorun.push(`${ad(i)}: bend radius of ${G.bukum} × Ø does not fit.`); const kn = Mo ? kenar(i) : ''; if (kn) sorun.push(`${ad(i)}: ${kn}.`); else if (g.kutuM > (Mo ? .1 + .2 * Mo.h : .1)) sorun.push(`${ad(i)}: does not fit in the ${Mo ? 'model' : 'box'}.`); if (g.onC > .3) sorun.push(`${ad(i)}: passes in front of another port.`); if (g.eng > .3) sorun.push(`${ad(i)}: runs too close to a threaded hole.`); if (g.kendi > .3) sorun.push(`${ad(i)}: runs too close to itself.`); if (g.ceza - g.ihlal - g.kutuC - g.onC - g.kendi - g.eng > .3) sorun.push(`${ad(i)}: junction is too close to the channel end.`); });
      const lo = [0, 1, 2].map(k => Math.min(...D.gs.map(g => g.lo[k]))), hi = [0, 1, 2].map(k => Math.max(...D.gs.map(g => g.hi[k])));
      return { uygun: !sorun.length, sorun, enAzEt: enAz < 1e8 ? enAz : null, lo, hi, kutu, sayac, sure: Date.now() - t0, f: D.f, bas: D.vs,
        kanallar: D.gs.map((g, i) => ({ id: G.kanallar[i].id, P: g.P, T: g.T, U: g.U, tip: g.tip, r: C[i].r, boy: g.boy, bukum: g.bukum * 180 / Math.PI, yatik: g.boy * g.dml / g.n, damla: C[i].damla, yat: C[i].yat, enAzEt: yakin[i] < 1e8 ? yakin[i] : null, koseler: g.pts, yaricap: g.Rk })) };
    }
  }
  return { coz, denetle };
}
if (typeof module !== 'undefined') module.exports = Cozucu;
