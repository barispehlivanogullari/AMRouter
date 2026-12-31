// Ic kanallari, flans plakalarini ve kanal eksenlerini STEP (AP214, mm) olarak yazar. Tarayicida ve Node'da calisir, ek paket yok.
// yaz({ B, aci, ad, kanallar:[{ ad, r, damla, koseler, yaricap }], flanslar:[...], ic, eksen }) -> { metin, uyari, kati, egri, sapma }
// flans: { ad, o, e, a, b, t, dik, por:[{ x, y, ro, r, damla, ci, s }] }   govde.js flanslar() ciktisi, dunya koordinatinda
// Rota duz cizgi ve cember yaylarindan olusur: yuvarlak kanal tam silindir ve torus yuzeylerle yazilir. Damla kesitin yatik tavani cizgide duzlem, yayda B-spline yuzeydir.
// Eksen egrisi: rotadan gecen kubik B-spline (C2), uclarda tam teget.
function Step() {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], car = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ek = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]], fark = (a, b) => ek(a, b, -1), kat = (a, k) => a.map(x => x * k), boy = a => Math.hypot(...a), bir = a => kat(a, 1 / (boy(a) || 1)), eksi = a => kat(a, -1), PI2 = 2 * Math.PI;
  const dik = t => { const a = Math.abs(t[0]) < .7 ? [1, 0, 0] : [0, 1, 0]; return bir(ek(a, t, -dot(a, t))); };
  const don = (t, u, f) => ek(kat(u, Math.cos(f)), car(t, u), Math.sin(f)); // u'yu t etrafinda dondurur (u dik t)
  const mod = x => { x %= PI2; return x < -1e-9 ? x + PI2 : Math.max(0, x); };

  // --- dosya
  function Dosya() {
    const L = [], ger = x => { if (!Number.isFinite(x)) throw Error('Bad number in the geometry'); let s = Math.abs(x) < 1e-12 ? '0' : String(+x.toFixed(9)); if (/e/.test(s)) s = x.toFixed(12); return s.includes('.') ? s : s + '.'; }, uc = p => '(' + p.map(ger).join(',') + ')', koy = s => { L.push(s); return '#' + L.length; };
    const met = s => "'" + [...String(s)].map(c => c === "'" ? "''" : c === '\\' ? '\\\\' : c >= ' ' && c <= '~' ? c : '\\X2\\' + [...Array(c.length)].map((_, i) => c.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')).join('') + '\\X0\\').join('') + "'";
    const P = p => koy(`CARTESIAN_POINT('',${uc(p)})`), D = d => koy(`DIRECTION('',${uc(bir(d))})`), E = (o, z, x) => koy(`AXIS2_PLACEMENT_3D('',${P(o)},${D(z)},${D(x)})`);
    const dugum = K => { const m = [], u = []; for (const k of K) if (u.length && Math.abs(k - u.at(-1)) < 1e-12) m[m.length - 1]++; else { u.push(k); m.push(1); } return `(${m}),(${u.map(ger)})`; };
    return {
      L, koy, met, ger, P, D, E,
      kose: p => ({ p, id: koy(`VERTEX_POINT('',${P(p)})`) }),
      duz: (a, b) => { const d = fark(b, a); return koy(`LINE('',${P(a)},${koy(`VECTOR('',${D(d)},1.)`)})`); },
      cember: (o, z, x, r) => koy(`CIRCLE('',${E(o, z, x)},${ger(r)})`),
      egri: (c, ad = '') => koy(`B_SPLINE_CURVE_WITH_KNOTS(${met(ad)},3,(${c.C.map(P)}),.UNSPECIFIED.,.F.,.F.,${dugum(c.K)},.UNSPECIFIED.)`),
      kenar: (a, b, c) => ({ a, b, id: koy(`EDGE_CURVE('',${a.id},${b.id},${c},.T.)`) }),
      yuzey: (A, B, K) => koy(`B_SPLINE_SURFACE_WITH_KNOTS('',1,3,((${A.map(P)}),(${B.map(P)})),.UNSPECIFIED.,.F.,.F.,.F.,(2,2),${dugum(K).replace(/^(\(.*?\)),(.*)$/, '$1,(0.,1.),$2')},.UNSPECIFIED.)`),
      // halkalar: [[{k:kenar, y:+1|-1}, ...], ...]; ilki dis sinir
      yuz: (s, halkalar, yon = true) => koy(`ADVANCED_FACE('',(${halkalar.map((h, i) => { for (let j = 0; j < h.length; j++) { const p = h[j], q = h[(j + 1) % h.length]; if ((p.y > 0 ? p.k.b : p.k.a) !== (q.y > 0 ? q.k.a : q.k.b)) throw Error('Open loop in a face'); } return koy(`${i ? 'FACE_BOUND' : 'FACE_OUTER_BOUND'}('',${koy(`EDGE_LOOP('',(${h.map(x => koy(`ORIENTED_EDGE('',*,*,${x.k.id},${x.y > 0 ? '.T.' : '.F.'})`))}))`)},.T.)`); })}),${s},${yon ? '.T.' : '.F.'})`),
      kati: (ad, F) => koy(`MANIFOLD_SOLID_BREP(${met(ad)},${koy(`CLOSED_SHELL('',(${F}))`)})`),
    };
  }
  const ters = h => [...h].reverse().map(x => ({ k: x.k, y: -x.y }));

  // --- kubik B-spline: verilen noktalardan gecer, uc turevleri verilir
  function spline(Q, u, d0, d1) {
    const n = Q.length - 1; if (n === 1) { const h = u[1] - u[0]; return { C: [Q[0], ek(Q[0], d0, h / 3), ek(Q[1], d1, -h / 3), Q[1]], K: [u[0], u[0], u[0], u[0], u[1], u[1], u[1], u[1]] }; }
    const K = [u[0], u[0], u[0], ...u, u[n], u[n], u[n]], C = Array(n + 3); C[0] = Q[0]; C[1] = ek(Q[0], d0, (u[1] - u[0]) / 3); C[n + 1] = ek(Q[n], d1, -(u[n] - u[n - 1]) / 3); C[n + 2] = Q[n];
    // i. ic noktada (dugum K[i+3]) sifirdan farkli uc taban
    const A = [], Bb = [], Cc = [], R = []; for (let i = 1; i < n; i++) { const t = u[i], k = i + 3, a = K[k + 1] - K[k - 2], b = K[k + 1] - K[k - 1], c = K[k + 2] - K[k - 1], x0 = (K[k + 1] - t) ** 2 / (a * b), x2 = (t - K[k - 1]) ** 2 / (c * b); A.push(x0); Cc.push(x2); Bb.push(1 - x0 - x2); R.push([...Q[i]]); }
    const m = n - 1; R[0] = ek(R[0], C[1], -A[0]); R[m - 1] = ek(R[m - 1], C[n + 1], -Cc[m - 1]);
    for (let i = 1; i < m; i++) { const w = A[i] / Bb[i - 1]; Bb[i] -= w * Cc[i - 1]; R[i] = ek(R[i], R[i - 1], -w); } for (let i = m - 1; i >= 0; i--) C[i + 2] = kat(i === m - 1 ? R[i] : ek(R[i], C[i + 3], -Cc[i]), 1 / Bb[i]);
    return { C, K };
  }
  function deger({ C, K }, t) { const n = C.length - 1; let k = 3; while (k < n && t >= K[k + 1]) k++; const d = [0, 1, 2, 3].map(j => C[k - 3 + j]); for (let r = 1; r <= 3; r++) for (let j = 3; j >= r; j--) { const i = k - 3 + j, a = (t - K[i]) / (K[i + 4 - r] - K[i]); d[j] = ek(kat(d[j - 1], 1 - a), d[j], a); } return d[3]; }

  // --- rota: duz ve yay parcalari
  function parcala(k) {
    const Q = k.koseler, n = Q.length, u = [], l = [], o = []; for (let i = 0; i + 1 < n; i++) { const d = fark(Q[i + 1], Q[i]); l.push(boy(d)); u.push(boy(d) > 1e-9 ? bir(d) : u[i - 1] || [1, 0, 0]); }
    const al = Array(n).fill(0), T = Array(n).fill(0); for (let i = 1; i < n - 1; i++) { al[i] = Math.acos(Math.max(-1, Math.min(1, dot(u[i - 1], u[i])))); if (al[i] > 1e-5) T[i] = k.yaricap[i] * Math.tan(al[i] / 2); else al[i] = 0; }
    for (let i = 0; i + 1 < n; i++) {
      const s = l[i] - T[i] - T[i + 1]; if (s < -1e-3 || al[i] > 2.9) return null;
      if (s > 1e-4) o.push({ p0: ek(Q[i], u[i], T[i]), p1: ek(Q[i + 1], u[i], -T[i + 1]), t0: u[i], t1: u[i], L: s });
      if (al[i + 1]) { const a = al[i + 1], R = k.yaricap[i + 1], m = bir(ek(u[i + 1], u[i], -Math.cos(a))), O = ek(ek(Q[i + 1], u[i], -T[i + 1]), m, R); o.push(yay(O, u[i], m, R, a)); }
    }
    return o;
  }
  // yay: merkez O, baslangic tegeti u, iceri yon m
  const yay = (O, u, m, R, a) => { const f = x => ek(ek(O, m, -R * Math.cos(x)), u, R * Math.sin(x)), g = x => ek(kat(u, Math.cos(x)), m, Math.sin(x)); return { yay: true, O, u, m, R, a, w: car(u, m), f, g, p0: f(0), p1: f(a), t0: g(0), t1: g(a), L: R * a }; };

  function eksenEgri(Y) {
    const N = []; let s = 0; for (const p of Y) { const n = p.yay ? Math.max(3, Math.ceil(p.a / .12)) : 1, ad = []; if (p.yay) for (let i = 1; i <= n; i++) ad.push(i / n); else { const h = Math.min(p.L / 4, 1); ad.push(...[h, 2 * h].map(x => x / p.L)); const kal = p.L - 4 * h, m = Math.floor(kal / 8); for (let i = 1; i <= m; i++) ad.push((2 * h + kal * i / (m + 1)) / p.L); ad.push((p.L - 2 * h) / p.L, (p.L - h) / p.L, 1); }
      if (!N.length) N.push([p.p0, 0]); let son = 0; for (const x of ad) if (x - son > 1e-6) { N.push([p.yay ? p.f(x * p.a) : ek(p.p0, fark(p.p1, p.p0), x), s + x * p.L]); son = x; } s += p.L; }
    const c = spline(N.map(x => x[0]), N.map(x => x[1]), Y[0].t0, Y.at(-1).t1); let en = 0; s = 0; for (const p of Y) { for (let i = 0; i <= 40; i++) en = Math.max(en, boy(fark(deger(c, s + p.L * i / 40), p.yay ? p.f(p.a * i / 40) : ek(p.p0, fark(p.p1, p.p0), i / 40)))); s += p.L; } return { c, en };
  }

  // --- kanal katisi
  function kanal(d, k, Y, B, cl) {
    const r = k.r, W = t => { const v = ek(B, t, -dot(B, t)), ct = boy(v), h = k.damla && ct > cl ? r * ct / cl : r; return h - r > 1e-4 ? { U: kat(v, 1 / ct), h, fl: Math.acos(r / h) } : { U: ct > 1e-9 ? kat(v, 1 / ct) : null, h: r, fl: 0 }; };
    // yaylar kesitin yuvarlaktan damlaya gectigi yerde bolunur
    const Z = []; for (const p of Y) {
      if (!p.yay || !k.damla) { Z.push({ ...p, damla: W(p.t0).fl > 0 }); continue; }
      const a = dot(B, p.u), b = dot(B, p.m), g = Math.hypot(a, b), f0 = Math.atan2(b, a), s = Math.sqrt(1 - cl * cl), K = [0]; for (const x of [s, -s]) if (g > Math.abs(x) + 1e-9) for (const y of [1, -1]) { const f = mod(f0 + y * Math.acos(x / g)); if (f > 1e-5 && f < p.a - 1e-5) K.push(f); } K.sort((x, y) => x - y); K.push(p.a);
      for (let i = 0; i + 1 < K.length; i++) { const q = yay(p.O, p.g(K[i]), kat(ek(kat(p.u, -Math.sin(K[i])), p.m, Math.cos(K[i])), 1), p.R, K[i + 1] - K[i]), dm = Math.max(W(q.t0).fl, W(q.t1).fl, W(q.g(q.a / 2)).fl) > 0; Z.push({ ...q, damla: dm }); }
    }
    for (let i = Z.length - 1; i > 0; i--) if (Z[i].yay && Z[i - 1].yay && !Z[i].damla && !Z[i - 1].damla && boy(fark(Z[i].O, Z[i - 1].O)) < 1e-9 && dot(Z[i].w, Z[i - 1].w) > 0) { const p = Z[i - 1]; Z.splice(i - 1, 2, { ...yay(p.O, p.u, p.m, p.R, p.a + Z[i].a), damla: false }); }
    // yuvarlak parcalar boyuna iki yarim yuzeye bolunur: yayda bukum duzlemine dik iki yonden
    Z.forEach((p, i) => { if (!p.damla) p.b = p.yay ? p.w : null; }); Z.forEach((p, i) => { if (!p.damla && !p.b) { const y = [Z[i - 1], Z[i + 1]].find(q => q && q.yay && !q.damla); p.b = y ? bir(ek(y.w, p.t0, -dot(y.w, p.t0))) : dik(p.t0); } });
    // kesitler (ek yerleri)
    const J = [...Z.map(p => ({ p: p.p0, t: p.t0 })), { p: Z.at(-1).p1, t: Z.at(-1).t1 }].map(j => ({ ...j, ...W(j.t), V: [] }));
    const nokta = (j, y, uz = r) => { const e = j.V.find(q => q.uz === uz && dot(q.y, y) > 1 - 1e-10); if (e) return e; const v = { ...d.kose(ek(j.p, y, uz)), y, uz }; j.V.push(v); return v; };
    Z.forEach((p, i) => { p.s = [J[i], J[i + 1]].map(j => { if (!p.damla) return { v0: nokta(j, p.b), v1: nokta(j, eksi(p.b)) }; if (!j.fl) { const q = nokta(j, j.U); return { a: q, k: q, b: q }; } return { a: nokta(j, don(j.t, j.U, -j.fl)), k: nokta(j, j.U, j.h), b: nokta(j, don(j.t, j.U, j.fl)) }; }); });
    for (const j of J) { // kesit kenarlari, t etrafinda saat yonunun tersine
      const x = j.U || j.V[0].y, aci = v => mod(Math.atan2(dot(v.y, car(j.t, x)), dot(v.y, x))), C = () => d.cember(j.p, j.t, x, r); j.cev = v => v.uz === r ? aci(v) : 0; const S = j.V.filter(v => v.uz === r).sort((p, q) => aci(p) - aci(q)); j.K = [];
      if (j.fl) { const k2 = j.V.find(v => v.uz !== r), b = S[0], a = S.at(-1); for (let i = 0; i + 1 < S.length; i++) j.K.push(d.kenar(S[i], S[i + 1], C())); j.K.push(d.kenar(a, k2, d.duz(a.p, k2.p)), d.kenar(k2, b, d.duz(k2.p, b.p))); }
      else S.forEach((v, i) => j.K.push(d.kenar(v, S[(i + 1) % S.length], C())));
      j.yol = (a, b, tam) => { const o = []; if (a === b && !tam) return o; let v = a; do { const e = j.K.find(q => q.a === v); o.push({ k: e, y: 1 }); v = e.b; } while (v !== b && o.length < 20); return o; };
    }
    const F = []; let sapma = 0; const cep = (alt, sag, ust, sol) => [...alt, { k: sag, y: 1 }, ...ters(ust), { k: sol, y: -1 }];
    Z.forEach((p, i) => {
      const [j0, j1] = [J[i], J[i + 1]], [s0, s1] = p.s, boru = () => p.yay ? d.koy(`TOROIDAL_SURFACE('',${d.E(p.O, p.w, eksi(p.m))},${d.ger(p.R)},${d.ger(r)})`) : d.koy(`CYLINDRICAL_SURFACE('',${d.E(p.p0, p.t0, j0.U || dik(p.t0))},${d.ger(r)})`);
      if (!p.damla) {
        const kn = (a, b, y) => d.kenar(a, b, p.yay ? d.cember(ek(p.O, p.w, y * r), p.w, eksi(p.m), p.R) : d.duz(a.p, b.p)), e0 = kn(s0.v0, s1.v0, 1), e1 = kn(s0.v1, s1.v1, -1);
        F.push(d.yuz(boru(), [cep(j0.yol(s0.v0, s0.v1), e1, j1.yol(s1.v0, s1.v1), e0)]), d.yuz(boru(), [cep(j0.yol(s0.v1, s0.v0), e0, j1.yol(s1.v1, s1.v0), e1)])); return;
      }
      if (!p.yay) {
        const e = q => d.kenar(s0[q], s1[q], d.duz(s0[q].p, s1[q].p)), a = e('a'), k2 = e('k'), b = e('b'), dz = q => d.koy(`PLANE('',${d.E(s0[q].p, s0[q].y, p.t0)})`);
        F.push(d.yuz(boru(), [cep(j0.yol(s0.b, s0.a), a, j1.yol(s1.b, s1.a), b)]), d.yuz(dz('a'), [cep(j0.yol(s0.a, s0.k), k2, j1.yol(s1.a, s1.k), a)]), d.yuz(dz('b'), [cep(j0.yol(s0.k, s0.b), b, j1.yol(s1.k, s1.b), k2)])); return;
      }
      // damla yay: kesit yuvarlaktan baslarsa acilma karekok gibidir; parametre ona gore secilir
      const c0 = !j0.fl, c1 = !j1.fl, F0 = x => p.a * (c0 && c1 ? (1 - Math.cos(Math.PI * x)) / 2 : c0 ? x * x : c1 ? 1 - (1 - x) * (1 - x) : x);
      const ham = t => r * boy(ek(B, t, -dot(B, t))) / cl, k0 = c0 ? ham(p.t0) - r : 0, k1 = c1 ? ham(p.t1) - r : 0; // uc tam sinirda degilse (en cok 0.1 mm / 1000) tepe yuvarlaga surekli iner
      const kes = f => { const t = p.g(f), v = ek(B, t, -dot(B, t)), ct = boy(v), U = kat(v, 1 / ct), h = Math.max(r, r * ct / cl - k0 * (1 - f / p.a) - k1 * f / p.a), fl = Math.acos(Math.min(1, r / h)), q = p.f(f); return { a: ek(q, don(t, U, -fl), r), b: ek(q, don(t, U, fl), r), k: ek(q, U, h) }; };
      const al = (x, q) => x === 0 ? s0[q].p : x === 1 ? s1[q].p : kes(F0(x))[q], tur = (g, x, y) => { const h = 1e-3 * y; return kat(ek(ek(ek(kat(g(x), -11), g(x + h), 18), g(x + 2 * h), -9), g(x + 3 * h), 2), 1 / (6 * h)); };
      let n = Math.max(6, Math.ceil(p.a / .12)), S, en; for (;; n *= 2) {
        const u = Array.from({ length: n + 1 }, (_, i) => i / n), kur = g => spline(u.map(g), u, tur(g, 0, 1), tur(g, 1, -1)); S = { a: kur(x => al(x, 'a')), b: kur(x => al(x, 'b')), k: kur(x => al(x, 'k')), t: kur(x => x === 0 ? s0.k.p : x === 1 ? s1.k.p : kes(p.a * x).k) };
        en = 0; for (let i = 0; i < 6 * n; i++) { const x = (i + .5) / (6 * n), z = kes(F0(x)); for (const q of 'abk') en = Math.max(en, boy(fark(deger(S[q], x), z[q]))); en = Math.max(en, boy(fark(deger(S.t, x), kes(p.a * x).k))); } if (en < 5e-6 || n > 400) break; }
      sapma = Math.max(sapma, en);
      const a = d.kenar(s0.a, s1.a, d.egri(S.a)), b = d.kenar(s0.b, s1.b, d.egri(S.b)), k2 = d.kenar(s0.k, s1.k, d.egri(S.t));
      F.push(d.yuz(boru(), [cep(j0.yol(s0.b, s0.a, true), a, j1.yol(s1.b, s1.a, true), b)]), d.yuz(d.yuzey(S.a.C, S.k.C, S.a.K), [cep(j0.yol(s0.a, s0.k), k2, j1.yol(s1.a, s1.k), a)]), d.yuz(d.yuzey(S.k.C, S.b.C, S.a.K), [cep(j0.yol(s0.k, s0.b), b, j1.yol(s1.k, s1.b), k2)]));
    });
    const hal = j => j.K.length === 1 ? [{ k: j.K[0], y: 1 }] : j.yol(j.K[0].a, j.K[0].a, true), a = J[0], b = J.at(-1);
    F.push(d.yuz(d.koy(`PLANE('',${d.E(a.p, eksi(a.t), dik(a.t))})`), [ters(hal(a))]), d.yuz(d.koy(`PLANE('',${d.E(b.p, b.t, dik(b.t))})`), [hal(b)]));
    return { id: d.kati(k.ad, F), sapma };
  }

  // --- flans: cizgi ve yaydan kontur, duzleme dik kalinlik
  // kontur parcasi: { p, q } cizgi ya da { p, q, c, r, y } yay (y: +1 saat yonunun tersi)
  function disKontur(f) {
    const C = [...f.por, ...(f.civ || [])]; if (f.dik) { const x0 = Math.min(...C.map(c => c.x - c.ro)), x1 = Math.max(...C.map(c => c.x + c.ro)), y0 = Math.min(...C.map(c => c.y - c.ro)), y1 = Math.max(...C.map(c => c.y + c.ro)), K = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; return K.map((p, i) => ({ p, q: K[(i + 1) % 4] })); }
    const n = 7200, sira = []; let on = -1; for (let i = 0; i < n; i++) { const a = PI2 * i / n, s = C.map(c => c.x * Math.cos(a) + c.y * Math.sin(a) + c.ro), m = Math.max(...s); if (on < 0 || s[on] < m - 1e-7) on = s.indexOf(m); if (!sira.length || sira.at(-1)[0] !== on) sira.push([on, 1]); else sira.at(-1)[1]++; }
    if (sira.length > 1 && sira[0][0] === sira.at(-1)[0]) sira[0][1] += sira.pop()[1]; let D = sira.filter(x => x[1] > 6).map(x => x[0]); D = D.filter((x, i) => D.length < 2 || x !== D[(i + 1) % D.length]);
    if (D.length < 2) { const c = C[D[0]], p = [c.x + c.ro, c.y], q = [c.x - c.ro, c.y]; return [{ p, q, c: [c.x, c.y], r: c.ro, y: 1 }, { p: q, q: p, c: [c.x, c.y], r: c.ro, y: 1 }]; }
    const tg = D.map((i, k) => { const a = C[i], b = C[D[(k + 1) % D.length]], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), f0 = Math.atan2(dy, dx) - Math.acos(Math.max(-1, Math.min(1, (a.ro - b.ro) / l))), v = [Math.cos(f0), Math.sin(f0)]; return { p: [a.x + a.ro * v[0], a.y + a.ro * v[1]], q: [b.x + b.ro * v[0], b.y + b.ro * v[1]] }; });
    return D.flatMap((i, k) => { const g = tg[(k + D.length - 1) % D.length], c = C[i], p = g.q, q = tg[k].p, o = { c: [c.x, c.y], r: c.ro, y: 1 }, a0 = Math.atan2(p[1] - c.y, p[0] - c.x), a = mod(Math.atan2(q[1] - c.y, q[0] - c.x) - a0); // 180 dereceden buyuk yay ikiye bolunur
      if (a > 3) { const z = [c.x + c.ro * Math.cos(a0 + a / 2), c.y + c.ro * Math.sin(a0 + a / 2)]; return [{ p, q: z, ...o }, { p: z, q, ...o }, tg[k]]; } return [{ p, q, ...o }, tg[k]]; });
  }
  function delik(f, c, B, cl) { // saat yonunde
    const o = { c: [c.x, c.y], r: c.r, y: -1 }, ct = Math.hypot(dot(B, f.a), dot(B, f.b)), h = c.damla && ct > cl ? c.r * ct / cl : c.r, z = a => [c.x + c.r * Math.cos(a), c.y + c.r * Math.sin(a)];
    if (h - c.r <= 1e-4) return [{ p: z(0), q: z(Math.PI), ...o }, { p: z(Math.PI), q: z(0), ...o }];
    const u = Math.atan2(dot(B, f.b), dot(B, f.a)), fl = Math.acos(c.r / h), K = [c.x + h * Math.cos(u), c.y + h * Math.sin(u)], a = z(u - fl), b = z(u + fl), alt = z(u + Math.PI); return [{ p: b, q: K }, { p: K, q: a }, { p: a, q: alt, ...o }, { p: alt, q: b, ...o }];
  }
  function flans(d, f, delikler) {
    const nk = (p, h) => ek(ek(ek(f.o, f.a, p[0]), f.b, p[1]), f.e, h), F = [], on = [], arka = [], kor = (f.civ || []).map(c => { const z = a => [c.x + c.r * Math.cos(a), c.y + c.r * Math.sin(a)], o = { c: [c.x, c.y], r: c.r, y: -1 }; return Object.assign([{ p: z(0), q: z(Math.PI), ...o }, { p: z(Math.PI), q: z(0), ...o }], { dip: c.boy }); });
    // disli port: genis delik dibinde kanal deligine kadar halka yuzey
    const HP = delikler.flatMap(H => { const p = H.vida; if (!p) return [H]; const z = a => [p.x + p.vr * Math.cos(a), p.y + p.vr * Math.sin(a)], o = { c: [p.x, p.y], r: p.vr, y: -1 }; H.ust = p.vboy; return [H, Object.assign([{ p: z(0), q: z(Math.PI), ...o }, { p: z(Math.PI), q: z(0), ...o }], { dip: p.vboy, icte: H })]; });
    for (const H of [disKontur(f), ...HP, ...kor]) { const DB = H.dip || f.t, UB = H.ust ? -H.ust : 0; // dip: kor civata deligi
      const ust = H.map(s => d.kose(nk(s.p, UB))), alt = H.map(s => d.kose(nk(s.p, -DB))), dk = H.map((s, i) => d.kenar(alt[i], ust[i], d.duz(alt[i].p, ust[i].p))), n = H.length;
      const egri = (s, h) => s.c ? d.cember(nk(s.c, h), kat(f.e, s.y), fark(nk(s.p, h), nk(s.c, h)), s.r) : d.duz(nk(s.p, h), nk(s.q, h)), eu = H.map((s, i) => d.kenar(ust[i], ust[(i + 1) % n], egri(s, UB))), ea = H.map((s, i) => d.kenar(alt[i], alt[(i + 1) % n], egri(s, -DB)));
      H.forEach((s, i) => { const yon = fark(nk(s.q, 0), nk(s.p, 0)), y = s.c ? d.koy(`CYLINDRICAL_SURFACE('',${d.E(nk(s.c, -DB), f.e, fark(nk(s.p, 0), nk(s.c, 0)))},${d.ger(s.r)})`) : d.koy(`PLANE('',${d.E(nk(s.p, 0), car(bir(yon), f.e), yon)})`); F.push(d.yuz(y, [cep2(ea[i], dk[(i + 1) % n], eu[i], dk[i])], !s.c || s.y > 0)); });
      if (H.ust) H.agiz = eu.map(k => ({ k, y: 1 })); else on.push(eu.map(k => ({ k, y: 1 }))); if (H.dip) F.push(d.yuz(d.koy(`PLANE('',${d.E(nk(H[0].c, -DB), f.e, f.a)})`), [ters(ea.map(k => ({ k, y: 1 }))), ...(H.icte ? [H.icte.agiz] : [])])); else arka.push(ters(ea.map(k => ({ k, y: 1 }))));
    }
    F.push(d.yuz(d.koy(`PLANE('',${d.E(f.o, f.e, f.a)})`), on), d.yuz(d.koy(`PLANE('',${d.E(nk([0, 0], -f.t), eksi(f.e), f.a)})`), arka)); return d.kati(f.ad, F);
  }
  const cep2 = (alt, sag, ust, sol) => [{ k: alt, y: 1 }, { k: sag, y: 1 }, { k: ust, y: -1 }, { k: sol, y: -1 }];

  function yaz(G) {
    const d = Dosya(), B = bir(G.B), cl = Math.cos(G.aci * Math.PI / 180), uyari = [], kati = [], egri = []; let sapma = 0, eksenSapma = 0;
    const Y = G.kanallar.map(k => { const y = parcala(k); return y && y.length ? y : null; });
    G.kanallar.forEach((k, i) => {
      if (!Y[i]) { uyari.push(`${k.ad} left out: its bends overlap. Solve the route errors first.`); return; }
      if (G.ic) { if (Y[i].some(p => p.yay && p.R < k.r * 1.0005)) uyari.push(`${k.ad}: no solid, the bend radius is not larger than the channel radius. Raise the bend radius.`); else { const q = kanal(d, k, Y[i], B, cl); kati.push(q.id); sapma = Math.max(sapma, q.sapma); } }
      if (G.eksen) { const q = eksenEgri(Y[i]); egri.push(d.egri(q.c, k.ad + ' centerline')); eksenSapma = Math.max(eksenSapma, q.en); }
    });
    for (const f of G.flanslar || []) {
      // delik, kanal plakanin icinden dik ve duz geciyorsa acilir
      const kap = [], del = f.por.filter(c => { const y = Y[c.ci], p = y && (c.s ? y.at(-1) : y[0]), t = p && (c.s ? p.t1 : eksi(p.t0)); const ok = !!p && !p.yay && dot(t, f.e) > 1 - 1e-6 && p.L > f.t - 1e-3; if (!ok) kap.push(G.kanallar[c.ci].ad); return ok; }).map(c => Object.assign(delik(f, c, B, cl), c.vr > c.r * (c.damla ? 1 / cl : 1) + .05 && c.vboy < f.t ? { vida: c } : {}));
      if (kap.length) uyari.push(`${f.ad}: no hole for ${kap.join(', ')}, the channel bends inside the plate. Subtract the channel solid instead.`); kati.push(flans(d, f, del));
    }
    if (!kati.length && !egri.length) return { metin: '', uyari, kati: 0, egri: 0, sapma, eksenSapma };
    const u = d.koy("(LENGTH_UNIT()NAMED_UNIT(*)SI_UNIT(.MILLI.,.METRE.))"), an = d.koy("(NAMED_UNIT(*)PLANE_ANGLE_UNIT()SI_UNIT($,.RADIAN.))"), sr = d.koy("(NAMED_UNIT(*)SI_UNIT($,.STERADIAN.)SOLID_ANGLE_UNIT())"), bl = d.koy(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-05),${u},'distance_accuracy_value','')`), cx = d.koy(`(GEOMETRIC_REPRESENTATION_CONTEXT(3)GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((${bl}))GLOBAL_UNIT_ASSIGNED_CONTEXT((${u},${an},${sr}))REPRESENTATION_CONTEXT('',''))`);
    const ac = d.koy("APPLICATION_CONTEXT('core data for automotive mechanical design processes')"); d.koy(`APPLICATION_PROTOCOL_DEFINITION('international standard','automotive_design',2000,${ac})`);
    const ad = d.met(G.ad || 'manifold'), pr = d.koy(`PRODUCT(${ad},${ad},'',(${d.koy(`PRODUCT_CONTEXT('',${ac},'mechanical')`)}))`); d.koy(`PRODUCT_RELATED_PRODUCT_CATEGORY('part',$,(${pr}))`);
    const ds = d.koy(`PRODUCT_DEFINITION_SHAPE('','',${d.koy(`PRODUCT_DEFINITION('design','',${d.koy(`PRODUCT_DEFINITION_FORMATION('','',${pr})`)},${d.koy(`PRODUCT_DEFINITION_CONTEXT('part definition',${ac},'design')`)})`)})`), eks = d.E([0, 0, 0], [0, 0, 1], [1, 0, 0]);
    const kr = kati.length && d.koy(`ADVANCED_BREP_SHAPE_REPRESENTATION(${ad},(${[eks, ...kati]}),${cx})`), er = egri.length && d.koy(`GEOMETRICALLY_BOUNDED_WIREFRAME_SHAPE_REPRESENTATION('centerlines',(${eks},${d.koy(`GEOMETRIC_CURVE_SET('centerlines',(${egri}))`)}),${cx})`);
    if (kr && er) { const s = d.koy(`SHAPE_REPRESENTATION(${ad},(${eks}),${cx})`); d.koy(`SHAPE_DEFINITION_REPRESENTATION(${ds},${s})`); d.koy(`SHAPE_REPRESENTATION_RELATIONSHIP('','',${s},${kr})`); d.koy(`SHAPE_REPRESENTATION_RELATIONSHIP('','',${s},${er})`); } else d.koy(`SHAPE_DEFINITION_REPRESENTATION(${ds},${kr || er})`);
    const zaman = new Date().toISOString().slice(0, 19), metin = `ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION(('Manifold channels, flanges and centerlines'),'2;1');\nFILE_NAME(${ad},'${zaman}',(''),(''),'AMRouter','AMRouter','');\nFILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));\nENDSEC;\nDATA;\n${d.L.map((s, i) => `#${i + 1}=${s};`).join('\n')}\nENDSEC;\nEND-ISO-10303-21;\n`;
    return { metin, uyari, kati: kati.length, egri: egri.length, sapma, eksenSapma };
  }
  return { yaz };
}
if (typeof module !== 'undefined') module.exports = Step;
