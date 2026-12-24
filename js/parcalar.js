// Modellerin ortak küçük parçaları (ağaç, insan, lamba, kemer...). IZ.parca üzerinden kullanılır.
// Ölçü: bir kat yaklaşık 0,9 birim; insan 0,5, kapı 0,6, otomobil 0,72 birim.
// Bitki ve insanlar bulundukları yere göre biraz değişir; değişim konumdan türetilir, her açılışta aynıdır.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  const koy = IZ.koy;
  const YUKARI = new THREE.Vector3(0, 1, 0);

  // ---------- Yardımcılar ----------
  // Konumdan 0-1 arası sabit sayı; k aynı yerdeki farklı kararları ayırır
  function tohum(x, z, k) {
    const s = Math.sin(x * 12.9898 + z * 78.233 + (k || 0) * 37.719) * 43758.5453;
    return s - Math.floor(s);
  }

  // Rengin biraz açığı/koyusu (l) ve sıcağı/soğuğu (h); önbellek küçük kalsın diye adımlara yuvarlanır
  const tonlar = {};
  function ton(renk, l, h) {
    l = Math.round(l * 100) / 100;
    h = Math.round((h || 0) * 100) / 100;
    const a = renk + '|' + l + '|' + h;
    if (!tonlar[a]) tonlar[a] = '#' + new THREE.Color(renk).offsetHSL(h, 0, l).getHexString();
    return tonlar[a];
  }

  function ag(geo, renk, o) {
    const m = new THREE.Mesh(geo, IZ.mat(renk, o));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Az kenarlı ama yumuşak gölgeli dönel gövde: profil [[r, y], ...] aşağıdan yukarı
  function govdeAgi(profil, kenar, renk, o) {
    return ag(new THREE.LatheGeometry(profil.map((q) => new THREE.Vector2(q[0], q[1])), kenar), renk, o);
  }

  function yuzey(konum, normal, dizin, renk, o) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
    if (normal) g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    if (dizin) g.setIndex(dizin);
    if (!normal) g.computeVertexNormals();
    return ag(g, renk, o);
  }

  // Yaprak kümesi: girintili çıkıntılı 80 üçgenlik yuvar. Birkaç biçim önceden hesaplanır.
  const KUMELER = [];
  for (let b = 0; b < 6; b++) {
    const ham = new THREE.IcosahedronGeometry(1, 1).attributes.position, no = new Map(), konum = [], normal = [], dizin = [];
    const v = new THREE.Vector3();
    for (let i = 0; i < ham.count; i++) {
      v.fromBufferAttribute(ham, i).normalize();
      const a = v.toArray().map((q) => Math.round(q * 1000)).join();
      if (!no.has(a)) {
        no.set(a, konum.length / 3);
        // Yumuşak dalgalar: komşu köşeler birlikte kabarır, siluet köşelenmez; yaprak saçağını doku verir
        const s = 0.98 + 0.1 * Math.sin(v.x * 2.7 + b * 1.9) * Math.cos(v.z * 2.3 - b) + 0.05 * Math.sin(v.y * 4.1 + b * 2.3);
        konum.push(v.x * s, v.y * s, v.z * s);
        normal.push(v.x, v.y, v.z);
      }
      dizin.push(no.get(a));
    }
    KUMELER.push({ konum, normal, dizin });
  }
  function kume(r, basik, renk, b) {
    const k = KUMELER[b % KUMELER.length], m = yuzey(k.konum, k.normal, k.dizin, renk, { doku: 'yaprak' });
    m.scale.set(r, r * basik, r);
    m.rotation.y = b * 1.3;
    return m;
  }

  // ---------- Yapı parçaları ----------
  function sutunHalkasi(grup, adet, yaricap, y, h, r, renk) {
    const kenar = r < 0.07 ? 6 : 10;
    for (let i = 0; i < adet; i++) {
      const a = (i / adet) * Math.PI * 2, x = Math.cos(a) * yaricap, z = Math.sin(a) * yaricap;
      grup.add(koy(IZ.silindir(r * 0.88, r, h, kenar, renk), x, y, z));
      if (r < 0.05) continue;
      const b = Math.min(h * 0.07, r * 0.8);
      grup.add(koy(IZ.kutu(r * 2.7, b, r * 2.7, renk), x, y, z, -a));
      grup.add(koy(IZ.kutu(r * 2.7, b, r * 2.7, renk), x, y + h - b, z, -a));
    }
  }

  // Kiremit çatılı küçük ev; kapısı +z yüzünde. Pencereler söveli, denizlikli ve panjurlu.
  function evcik(w, h, d, renk, catiRenk) {
    const g = new THREE.Group(), sove = '#e9e0cd', cam = '#26333c', kat = Math.max(1, Math.round(h / 0.95)), katH = h / kat;
    const panjur = ['#5c6f5a', '#6a5240', '#5a6b78'][Math.floor(tohum(w * 7, h + d, 1) * 3)];
    g.add(IZ.kutu(w, h, d, renk, { doku: 'siva' }));
    g.add(IZ.kutu(w + 0.06, Math.min(0.16, h * 0.12), d + 0.06, '#a99c84', { doku: 'tas' }));
    // Saçak: alın tahtası, geniş taşan kiremit çatı, oluk
    g.add(koy(IZ.kutu(w + 0.1, 0.05, d + 0.1, sove), 0, h - 0.05, 0));
    g.add(koy(IZ.kutu(w + 0.34, 0.035, d + 0.34, '#7d6750', { doku: 'ahsap' }), 0, h, 0));
    g.add(koy(IZ.piramit(w + 0.38, Math.min(w, d) * 0.3, d + 0.38, catiRenk), 0, h + 0.035, 0));
    g.add(koy(IZ.silindir(0.018, 0.018, h, 5, '#8d9296'), w / 2 + 0.02, 0, d / 2 + 0.02));
    const pw = 0.2, ph = 0.36;
    function pencere(x, y, z, ry, kepenk) {
      const p = new THREE.Group();
      p.add(IZ.kutu(pw + 0.08, ph + 0.07, 0.05, sove));
      p.add(koy(IZ.kutu(pw, ph, 0.02, cam, { doku: 'cam' }), 0, 0.035, 0.02));
      p.add(koy(IZ.kutu(0.016, ph, 0.02, sove), 0, 0.035, 0.032));
      p.add(koy(IZ.kutu(pw + 0.14, 0.025, 0.1, sove), 0, -0.02, 0.02));
      if (kepenk) for (const s of [-1, 1]) p.add(koy(IZ.kutu(pw * 0.5, ph + 0.03, 0.025, panjur, { doku: 'ahsap' }), s * (pw * 0.75 + 0.05), 0.02, 0.022));
      g.add(koy(p, x, y, z, ry));
    }
    for (let k = 0; k < kat; k++) {
      const y = k * katH + katH * 0.38;
      for (const s of [-1, 1]) {
        pencere(s * w * 0.3, y, d / 2, 0, true);
        pencere(s * w * 0.24, y, -d / 2, Math.PI, true);
        pencere(s * w / 2, y, 0, s * Math.PI / 2, false);
      }
      if (k) pencere(0, y, d / 2, 0, false);
    }
    g.add(koy(IZ.kutu(0.38, 0.68, 0.05, sove), 0, 0, d / 2));
    g.add(koy(IZ.kutu(0.28, 0.62, 0.03, '#5e3b28', { doku: 'ahsap' }), 0, 0, d / 2 + 0.02));
    g.add(koy(IZ.kutu(0.46, 0.06, 0.2, '#a99c84', { doku: 'tas' }), 0, 0, d / 2 + 0.1));
    g.add(koy(IZ.kutu(0.16, 0.42, 0.16, renk, { doku: 'siva' }), w * 0.24, h + 0.1, -d * 0.2));
    g.add(koy(IZ.kutu(0.21, 0.035, 0.21, '#a99c84'), w * 0.24, h + 0.52, -d * 0.2));
    return g;
  }

  function uzuv(p1, p2, r1, r2, renk, o) {
    const a = new THREE.Vector3(p1[0], p1[1], p1[2]), b = new THREE.Vector3(p2[0], p2[1], p2[2]);
    const yon = b.clone().sub(a);
    const m = ag(new THREE.CylinderGeometry(r2, r1, yon.length(), Math.max(r1, r2) < 0.08 ? 6 : 9), renk, o);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(YUKARI, yon.normalize());
    return m;
  }

  // Dik duran yarım daire kemer (açıklığı x ekseni boyunca)
  function kemer(g, x, y, z, r, kalin, renk, ry) {
    g.add(koy(yarimHalka(r, kalin, renk), x, y, z, ry));
  }

  // Duvara yaslı yuvarlak kemer alınlığı (yüzü +z'ye bakar)
  function alinlik(r, renk, o) {
    const m = IZ.silindir(r, r, 0.08, r < 0.25 ? 12 : 20, renk, o);
    m.rotation.x = Math.PI / 2;
    return m;
  }

  function yarimHalka(r, kalin, renk) {
    return ag(new THREE.TorusGeometry(r, kalin, kalin < 0.06 ? 4 : 6, r < 0.4 ? 9 : 14, Math.PI), renk);
  }

  function golgesiz(m) { m.castShadow = false; return m; }

  // Ekseni x boyunca uzanan basık tonoz çatı (orijin merkezde)
  function tonoz(uzunluk, r, basiklik, renk) {
    const geo = new THREE.CylinderGeometry(r, r, uzunluk, 28);
    geo.rotateZ(Math.PI / 2);
    geo.scale(1, basiklik, 1);
    return ag(geo, renk);
  }

  // ---------- Sokak ayrıntıları ----------
  // Döküm direkli sokak feneri; ışığı direğin tepesinde
  function lamba(g, x, y, z, h) {
    const demir = '#2e3336';
    g.add(koy(govdeAgi([[0.06, 0], [0.055, 0.1], [0.026, 0.15], [0.018, h]], 6, demir), x, y, z));
    g.add(koy(IZ.silindir(0.06, 0.035, 0.12, 6, '#fff3c4', { isik: '#ffdf8a', guc: 1.6 }), x, y + h, z));
    g.add(koy(IZ.koni(0.085, 0.07, 6, demir), x, y + h + 0.12, z));
  }

  function guvercin(g, x, y, z, ry) {
    const k = new THREE.Group(), renk = tohum(x, z) > 0.75 ? '#c9ccd0' : '#7f878e', o = { doku: 'duz' };
    const govde = IZ.kure(0.05, renk, o);
    govde.scale.set(1.6, 0.95, 0.95);
    k.add(koy(govde, 0, 0.055, 0));
    k.add(koy(IZ.kure(0.026, '#4f5b68', o), 0.075, 0.11, 0));
    const kuyruk = IZ.kutu(0.07, 0.012, 0.035, '#5f6870', o);
    kuyruk.rotation.z = -0.25;
    k.add(koy(kuyruk, -0.09, 0.055, 0));
    g.add(koy(k, x, y, z, ry));
  }

  // Güneş şemsiyesi: gergili kumaş dilimleri ve sarkan etek; altında masa ve iki sandalye
  function semsiye(g, x, y, z, renk) {
    const k = [], N = 8, r = 0.52, tepe = 0.17, ahsap = { doku: 'ahsap' };
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, o = (a + b) / 2;
      const p = [Math.sin(a) * r, Math.cos(a) * r], q = [Math.sin(b) * r, Math.cos(b) * r], m = [Math.sin(o) * r * 0.5, Math.cos(o) * r * 0.5];
      const y2 = tepe * 0.42; // kumaş kaburgalar arasında hafifçe çöker
      k.push(0, tepe, 0, p[0], 0, p[1], m[0], y2, m[1], m[0], y2, m[1], p[0], 0, p[1], q[0], 0, q[1], 0, tepe, 0, m[0], y2, m[1], q[0], 0, q[1]);
      k.push(p[0], 0, p[1], p[0], -0.05, p[1], q[0], -0.05, q[1], p[0], 0, p[1], q[0], -0.05, q[1], q[0], 0, q[1]);
    }
    const don = tohum(x, z) * 3;
    g.add(koy(IZ.silindir(0.014, 0.016, 0.9, 5, '#7a5f45'), x, y, z));
    g.add(koy(yuzey(k, null, null, renk, { doku: 'duz' }), x, y + 0.7, z, don));
    g.add(koy(IZ.silindir(0.15, 0.15, 0.02, 10, '#d9d2c4'), x, y + 0.21, z));
    for (const s of [-1, 1]) {
      const c = new THREE.Group();
      c.add(koy(IZ.kutu(0.13, 0.018, 0.13, '#8a6a4a', ahsap), 0, 0.12, 0));
      c.add(koy(IZ.kutu(0.13, 0.14, 0.016, '#8a6a4a', ahsap), 0, 0.13, -0.062));
      c.add(IZ.kutu(0.09, 0.12, 0.09, '#5b4a3a', ahsap));
      g.add(koy(c, x + Math.sin(don + s * 1.57) * 0.25, y, z + Math.cos(don + s * 1.57) * 0.25, don - s * 1.57));
    }
  }

  // ---------- İnsan ----------
  // Boy 0,5 birim, yüzü +z'ye bakar. Gövde, uzuv ve baş; üst üste elips halkalardan ([x, y, z, rx, rz]) örülür.
  // Tarz sevimli karikatür: baş gövdenin üçte biri, gözler iri, uzuvlar kısa ve tombul. Ölçüler gerçek orana göre yazılıdır; TOMBUL gövdeyi, KAFA başı bu orana çevirir.
  // Biçimler bir kez hesaplanıp paylaşılır, kişiler yalnız renk ve duruşla ayrılır.
  const PANTOLON = ['#2f3a4c', '#463d36', '#33373c', '#6e6152', '#56627a', '#7d7466', '#27303f'];
  const SAC = ['#231b16', '#40291c', '#32251e', '#77563a', '#9b958d', '#5a3a24'];
  const TEN = ['#d8b08c', '#c99c76', '#e2bf9e', '#b98a64'];
  const AYAKKABI = ['#2a2522', '#e8e4da', '#5b3f2b', '#3b4048'];
  const TOMBUL = (h) => h.map((q) => [q[0] * 1.18, q[1] * 0.78, q[2] * 1.25, q[3] * 1.22, q[4] * 1.35]), UZUV = (h) => h.map((q) => [q[0] * 1.25, q[1] * 0.78, q[2] * 1.25, q[3] * 1.3, q[4] * 1.35]);
  const KAFA_Y = 0.326 - 0.428 * 1.95, KAFA = (h) => h.map((q) => [q[0] * 2, q[1] * 1.95 + KAFA_Y, q[2] * 1.95, q[3] * 2, q[4] * 1.95]);
  // Yakın kişide halkaların arası yumuşak eğriyle doldurulur
  function yumusat(h) {
    if (h.length < 4) return h;
    const l = [];
    for (let i = 0; i < h.length - 1; i++) {
      const a = h[Math.max(0, i - 1)], b = h[i], e = h[i + 1], f = h[Math.min(h.length - 1, i + 2)];
      for (const t of [0, 1 / 3, 2 / 3]) l.push(b.map((_, n) => (n === 1 ? b[1] + (e[1] - b[1]) * t : 0.5 * (2 * b[n] + (e[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * e[n] - f[n]) * t * t + (3 * b[n] - a[n] - 3 * e[n] + f[n]) * t * t * t))));
    }
    l.push(h[h.length - 1]);
    return l;
  }
  function orgu(parcalar, varsayilan, sinir) {
    const p = [], d = [];
    parcalar.forEach((h) => {
      const bas = p.length / 3, kenar = h.kenar || varsayilan;
      h.forEach(([x, y, z, rx, rz]) => { for (let i = 0; i < kenar; i++) { const a = (i / kenar) * Math.PI * 2; p.push(x + Math.sin(a) * rx, y, z + Math.cos(a) * rz); } });
      for (let j = 0; j < h.length - 1; j++) for (let i = 0; i < kenar; i++) {
        const a = bas + j * kenar + i, b = bas + j * kenar + (i + 1) % kenar;
        if (h[j][1] < h[j + 1][1]) d.push(a, b, b + kenar, a, b + kenar, a + kenar); else d.push(a, b + kenar, b, a, a + kenar, b + kenar);
      }
      // Dar uçlar kapanır; geniş uçlar (etek ucu, paça) açık kalır, kenar gölgesi bozulmaz
      [[0, h[0][1] > h[1][1]], [h.length - 1, h[0][1] < h[1][1]]].forEach(([j, ust]) => { if (h[j][3] > (sinir || 0.0125)) return; const o = p.length / 3, q = (bas + j * kenar) * 3; for (let i = 0; i < kenar * 3; i++) p.push(p[q + i]); for (let i = 1; i < kenar - 1; i++) { if (ust) d.push(o, o + i, o + i + 1); else d.push(o, o + i + 1, o + i); } });
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(d);
    g.computeVertexNormals();
    return g;
  }
  const GOVDE = {
    e: [[0, 0.24, 0, 0.0465, 0.035], [0, 0.285, 0, 0.0425, 0.03], [0, 0.34, 0, 0.049, 0.031], [0, 0.385, 0, 0.056, 0.032], [0, 0.407, -0.001, 0.047, 0.025], [0, 0.42, -0.002, 0.019, 0.017]],
    k: [[0, 0.243, 0, 0.0465, 0.0355], [0, 0.285, 0, 0.0345, 0.026], [0, 0.345, 0.003, 0.042, 0.032], [0, 0.383, 0, 0.047, 0.028], [0, 0.404, -0.001, 0.039, 0.022], [0, 0.417, -0.002, 0.016, 0.015]]
  };
  const KALCA = [[0, 0.215, 0, 0.034, 0.024], [0, 0.23, 0, 0.0435, 0.0315], [0, 0.262, 0, 0.0435, 0.0315]], KALCA_K = [[0, 0.215, 0, 0.034, 0.024], [0, 0.23, 0, 0.0435, 0.0315], [0, 0.247, 0, 0.0425, 0.0315], [0, 0.262, 0, 0.034, 0.025]];
  const BAS = [[0, 0.428, 0.003, 0.012, 0.012], [0, 0.434, 0.002, 0.0205, 0.0205], [0, 0.446, 0.001, 0.0275, 0.0268], [0, 0.46, 0, 0.0295, 0.0285], [0, 0.475, -0.001, 0.0285, 0.0275], [0, 0.49, -0.002, 0.022, 0.0225], [0, 0.499, -0.002, 0.011, 0.012]];
  const BOYUN = [[0, 0.405, -0.003, 0.0125, 0.0125], [0, 0.442, -0.002, 0.0115, 0.0125]];
  const SAC_KISA = [[0, 0.446, -0.012, 0.024, 0.0175], [0, 0.46, -0.008, 0.0315, 0.0265], [0, 0.479, -0.003, 0.0315, 0.0322], [0, 0.4945, -0.003, 0.025, 0.0275], [0, 0.503, -0.003, 0.0165, 0.018], [0, 0.507, -0.003, 0.006, 0.0065]];
  const SAC_UZUN = [[0, 0.414, -0.02, 0.02, 0.008], [0, 0.428, -0.017, 0.03, 0.014], [0, 0.446, -0.011, 0.0325, 0.021]].concat(SAC_KISA.slice(1).map((h) => [h[0], h[1], h[2], h[3] + 0.0015, h[4] + 0.0008]));
  const GOZ = [-1, 1].map((s) => [[s * 0.0106, 0.454, 0.0262, 0.0022, 0.002], [s * 0.0106, 0.4575, 0.0256, 0.0046, 0.0036], [s * 0.0106, 0.4645, 0.0252, 0.0046, 0.0036], [s * 0.0106, 0.468, 0.0252, 0.0022, 0.002]]);
  const ETEK = [[0, 0.135, 0, 0.056, 0.046], [0, 0.21, 0, 0.0515, 0.0415], [0, 0.244, 0, 0.0495, 0.0385], [0, 0.257, 0, 0.0465, 0.036], [0, 0.262, 0, 0.034, 0.025]];
  // Bacak ve kol: kökten uca. a: öne açılma, b: diz/dirsek bükümü, y: yana açılma
  function bacakHalka(s, a, b) {
    const k = [s * 0.022, 0.245 - 0.108 * Math.cos(a), 0.108 * Math.sin(a)], t = [s * 0.023, k[1] - 0.108 * Math.cos(a - b), k[2] + 0.108 * Math.sin(a - b)];
    return { bilek: t, bacak: [[s * 0.0215, 0.245 - 0.016 * Math.cos(a), 0.016 * Math.sin(a), 0.0225, 0.0265], [k[0], k[1], k[2], 0.0165, 0.0185], [t[0], (k[1] + t[1]) / 2, (k[2] + t[2]) / 2 - 0.002, 0.0155, 0.0175], [t[0], t[1], t[2], 0.0125, 0.0135]],
      ayak: (y) => [[t[0], y, t[2] + 0.012, 0.0125, 0.028], [t[0], y + 0.01, t[2] + 0.011, 0.0135, 0.0285], [t[0], y + 0.02, t[2] + 0.003, 0.0115, 0.0165], [t[0], y + 0.034, t[2], 0.0115, 0.0125]] };
  }
  function kolHalka(s, a, b, y, kisa) {
    const o = [s * 0.047, 0.4, 0], d = [o[0] + s * (0.012 + 0.08 * Math.sin(y)), o[1] - 0.082 * Math.cos(a) * Math.cos(y), 0.082 * Math.sin(a)], e = [d[0] - s * 0.004 * b, d[1] - 0.076 * Math.cos(a + b), d[2] + 0.076 * Math.sin(a + b)];
    const ara = (p, q, t, r) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, r, r], r = 0.0145;
    const ust = [[o[0] - s * 0.004, 0.408, 0, 0.012, 0.013], ara(o, d, 0.12, r + 0.001), ara(o, d, 0.6, r - 0.001)];
    const el = [ara(d, e, 1, 0.0075), ara(d, e, 1.12, 0.0105), ara(d, e, 1.3, 0.005)];
    if (b > 1.2) { el[1][1] = e[1] + 0.012; el[2][1] = e[1] + 0.024; } // yukarı kalkan el
    return kisa ? { yen: ust, ten: [ara(o, d, 0.55, 0.0115), ara(o, d, 1, 0.011), ...(b > 1.2 ? [] : [ara(d, e, 0.4, 0.0105)]), ...el] } : { yen: ust.concat([ara(o, d, 1, 0.0125), ara(d, e, 0.5, 0.0115), ara(d, e, 0.95, 0.0105)]), ten: el };
  }
  // Duruşlar: [sol bacak a, b, sağ bacak a, b, sol kol a, b, sağ kol a, b]
  const DURUS = [
    [0.03, 0.04, -0.05, 0.02, 0.02, 0.2, -0.04, 0.22], [0.36, 0.08, -0.3, 0.32, -0.4, 0.25, 0.4, 0.5], [-0.3, 0.32, 0.36, 0.08, 0.4, 0.5, -0.4, 0.25],
    [0.05, 0.05, -0.02, 0.02, 0.0, 0.2, 0.35, 1.75], [0.22, 0.06, -0.2, 0.22, -0.25, 0.25, 0.25, 0.4], [0.04, 0.04, -0.06, 0.03, 0.12, 0.45, 0.2, 0.7]
  ];
  const bicimler = new Map();
  function bicim(durus, kadin, kisa, etek) {
    const ad = [durus, kadin, kisa, etek].join();
    if (bicimler.has(ad)) return bicimler.get(ad);
    const q = etek ? DURUS[durus].map((v, i) => (i < 4 ? v * 0.45 : v)) : DURUS[durus], b = [bacakHalka(-1, q[0], q[1]), bacakHalka(1, q[2], q[3])], alt = Math.min(b[0].bilek[1], b[1].bilek[1]) - 0.024, k = [kolHalka(-1, q[4], q[5], 0.26, kisa), kolHalka(1, q[6], q[7], 0.26, kisa)];
    const T = (l) => l.map(TOMBUL), yuvar = (h, n) => Object.assign(KAFA(h), { kenar: n });
    const g = {
      ust: orgu(T([GOVDE[kadin ? 'k' : 'e'], k[0].yen, k[1].yen]), 6), bacak: orgu(T(b.map((v) => v.bacak).concat(etek ? [] : [kadin ? KALCA_K : KALCA])), 6), ayak: orgu(T(b.map((v) => v.ayak(v.bilek[1] - 0.024))), 5),
      ten: orgu([yuvar(BAS, 9)].concat(T([k[0].ten, k[1].ten])), 5), sac: orgu([KAFA(kadin ? SAC_UZUN : SAC_KISA)], 9, 0.025), goz: orgu(GOZ.map(KAFA), 6), etek: etek ? orgu(T([ETEK]), 12) : null, alt: alt * 0.78
    };
    bicimler.set(ad, g);
    return g;
  }
  let hasir = null;
  function kisi(g, x, y, z, renk) {
    const t = (k) => tohum(x, z, k), al = (l, k) => l[Math.floor(t(k) * l.length)], o = { doku: 'duz' }, k = new THREE.Group();
    const kadin = t(7) < 0.48, etek = kadin && t(8) < 0.4, b = bicim(Math.floor(t(3) * DURUS.length), kadin, t(9) < 0.6, etek), ten = al(TEN, 2);
    [[b.ust, renk], [b.bacak, etek ? ten : al(PANTOLON, 1)], [b.ayak, al(AYAKKABI, 10)], [b.ten, ten], [b.sac, al(SAC, 4)], [b.goz, '#241915']].forEach(([geo, c]) => k.add(koy(ag(geo, c, o), 0, -b.alt, 0)));
    if (etek) k.add(koy(ag(b.etek, t(11) < 0.5 ? renk : al(PANTOLON, 1), o), 0, -b.alt, 0));
    if (t(12) < 0.14) { // hasır şapka
      hasir = hasir || orgu([KAFA([[0, 0.482, -0.002, 0.052, 0.054], [0, 0.487, -0.002, 0.0335, 0.0355], [0, 0.508, -0.002, 0.029, 0.031], [0, 0.516, -0.002, 0.012, 0.014]])], 10, 0.025);
      k.add(koy(ag(hasir, '#d9c48f', o), 0, -b.alt, 0));
    }
    k.scale.setScalar((kadin ? 0.95 : 1) + t(5) * 0.1);
    g.add(koy(k, x, y, z, t(6) * Math.PI * 2));
  }

  // Yakından görülen, eklemleri oynayan kişi (taksi müşterisi). Döner: grup; userData.oynat(yürüyüş evresi ya da null, el sallama evresi ya da null)
  // b: { renk, kadin, etek, sac, ten, pantolon, yasli, sapka: 'kasket'|'hasir'|'kaptan'|'baret'|'bant'|'yazma'|'fes', biyik, sakal, gozluk, onluk, canta, kaftan, kisa, atki, sade: az ayrıntılı ve hareketsiz }
  function yolcu(b) {
    const o = { doku: 'duz' }, g = new THREE.Group(), govde = new THREE.Group(), kafa = new THREE.Group(), N = b.sade ? 8 : 22, ten = b.ten || TEN[2], sac = b.sac || (b.yasli ? '#e4e1da' : SAC[0]), pant = b.pantolon || PANTOLON[0], ayk = b.ayakkabi || AYAKKABI[0];
    kafa.scale.set(2, 1.95, 1.95); kafa.position.y = KAFA_Y; govde.add(kafa);
    const yum = b.sade ? (h) => h : yumusat, birlestir = b.sade ? () => {} : IZ.birlestir;
    const ek = (h, renk, p) => { const m = ag(orgu([yum((p ? UZUV : TOMBUL)(h))], N), renk, o); (p || govde).add(m); return m; };
    const kf = (h, renk) => { const m = ag(orgu([yum(h)], N, 0.0123), renk, o); kafa.add(m); return m; };
    const sp = (h, renk) => kf(h.map((q) => [q[0], q[1] + 0.002, q[2], q[3] * 1.1, q[4] * 1.08]), renk); // başlık saçın dışında kalır
    const kure = b.sade ? [6, 5] : [14, 10];
    const nokta = (x, y, z, r, renk, sx, sy, sz, p) => { const m = ag(new THREE.SphereGeometry(r, kure[0], kure[1]), renk, o); m.scale.set(sx || 1, sy || 1, sz || 1); (p || kafa).add(koy(m, x, y, z)); return m; };
    ek(GOVDE[b.kadin ? 'k' : 'e'], b.renk);
    ek(BOYUN, ten); kf(BAS, ten);
    if (!b.etek && !b.kaftan) ek(b.kadin ? KALCA_K : KALCA, pant);
    // Yaka ve kemer
    ek([[0, 0.409, 0.001, 0.025, 0.021], [0, 0.423, 0, 0.0165, 0.0165]], b.yaka || ton(b.renk, 0.12));
    if (!b.kadin && !b.kaftan) ek([[0, 0.233, 0, 0.0452, 0.0332], [0, 0.243, 0, 0.0458, 0.0338]], '#3a2b20');
    if (!b.kadin && !b.kaftan && !b.onluk) for (let i = 0; i < 4; i++) nokta(0, (0.27 + i * 0.033) * 0.78, (0.0292 + (i > 1 ? 0.0032 : i * 0.0012)) * 1.35, 0.0036, '#f0ebe0', 1, 1, 0.5, govde);
    // Yüz: iri parlak gözler, küçük burun, al yanak, gülümseme
    const kas = b.yasli ? '#cfcbc3' : sac;
    for (const s of [-1, 1]) {
      nokta(s * 0.0112, 0.4615, 0.0238, 0.0074, '#fffdf8', 1, 1.2, 0.5);
      nokta(s * 0.0104, 0.4612, 0.0262, 0.0051, b.goz || '#3a2416', 1, 1.2, 0.42);
      nokta(s * 0.0104 + 0.0016, 0.4642, 0.0281, 0.0017, '#ffffff', 1, 1, 0.5);
      if (b.kadin) nokta(s * 0.0118, 0.4697, 0.0252, 0.0068, '#2a1b14', 1.1, 0.17, 0.5).rotation.z = -s * 0.12; // kirpik
      nokta(s * 0.0114, 0.4742, 0.0252, 0.0058, kas, 1.15, 0.26, 0.4).rotation.z = s * 0.02;
      nokta(s * 0.0192, 0.4498, 0.0191, 0.0048, '#e89a88', 1, 0.72, 0.3).rotation.y = s * 0.75;
      nokta(s * 0.0296, 0.457, -0.001, 0.0062, ten, 0.55, 1.1, 0.85);
    }
    nokta(0, 0.4537, 0.0283, 0.0037, ton(ten, -0.04), 1.15, 0.95, 0.9);
    if (b.sakal) kf([[0, 0.4215, 0.006, 0.009, 0.009], [0, 0.4285, 0.0035, 0.0195, 0.0195], [0, 0.4385, 0.0015, 0.0268, 0.0262], [0, 0.4475, -0.0015, 0.0297, 0.0272], [0, 0.452, -0.0035, 0.0302, 0.0255]], sac);
    if (b.sade) nokta(0, 0.4455, 0.0262, 0.0045, '#a8483e', 1.2, 0.3, 0.4); else {
      const g1 = ag(new THREE.TorusGeometry(0.0066, 0.0011, 8, 20, 2.3), b.sakal ? '#8a3a32' : '#a8483e', o); // gülümseme
      g1.rotation.set(0.3, 0, Math.PI + (Math.PI - 2.3) / 2);
      kafa.add(koy(g1, 0, 0.4502, b.sakal ? 0.0292 : 0.0278));
    }
    if (b.biyik) for (const s of [-1, 1]) nokta(s * 0.0048, 0.4498, 0.0272, 0.0062, sac, 1.15, 0.42, 0.45).rotation.z = -s * 0.22;
    if (b.gozluk) { for (const s of [-1, 1]) kafa.add(koy(ag(new THREE.TorusGeometry(0.0092, 0.0009, 8, 28), '#2b2522', o), s * 0.0112, 0.4612, 0.0276)); kafa.add(koy(IZ.kutu(0.0045, 0.0014, 0.0014, '#2b2522', o), 0, 0.462, 0.0285)); }
    // Saç ve başlık
    if (b.sapka === 'yazma') { sp([[0, 0.398, -0.012, 0.03, 0.022], [0, 0.43, -0.009, 0.0275, 0.0235], [0, 0.455, -0.006, 0.0305, 0.0265], [0, 0.482, -0.004, 0.0305, 0.0315], [0, 0.501, -0.004, 0.02, 0.023], [0, 0.509, -0.004, 0.006, 0.008]], b.sapkaRenk || '#e9e1cf'); } else {
      kf(b.kadin && !b.topuz ? SAC_UZUN : SAC_KISA, sac);
      if (b.topuz) nokta(0, 0.503, -0.022, 0.0135, sac);
    }
    const sr = b.sapkaRenk;
    if (b.sapka === 'kasket') { sp([[0, 0.483, -0.002, 0.0295, 0.032], [0, 0.492, -0.002, 0.034, 0.037], [0, 0.504, -0.004, 0.024, 0.028], [0, 0.509, -0.005, 0.006, 0.008]], sr || '#5a5247'); nokta(0, 0.4855, 0.035, 0.022, sr ? ton(sr, -0.08) : '#4a443b', 1.1, 0.14, 0.75); }
    if (b.sapka === 'hasir') { sp([[0, 0.484, -0.002, 0.056, 0.059], [0, 0.488, -0.002, 0.054, 0.057]], '#d9c48f'); sp([[0, 0.486, -0.002, 0.0305, 0.034], [0, 0.509, -0.002, 0.026, 0.029], [0, 0.515, -0.002, 0.012, 0.014]], '#d9c48f'); sp([[0, 0.488, -0.002, 0.0312, 0.0346], [0, 0.495, -0.002, 0.0298, 0.0332]], b.renk); }
    if (b.sapka === 'kaptan') { sp([[0, 0.482, -0.002, 0.0298, 0.0325], [0, 0.492, -0.002, 0.0298, 0.0325]], '#1f2a3a'); sp([[0, 0.492, -0.002, 0.036, 0.038], [0, 0.504, -0.004, 0.035, 0.037], [0, 0.51, -0.004, 0.02, 0.022]], '#f2efe6'); nokta(0, 0.484, 0.034, 0.021, '#15191f', 1.05, 0.14, 0.7); nokta(0, 0.491, 0.0325, 0.0045, '#d9a93b', 1, 1, 0.4); }
    if (b.sapka === 'baret') { sp([[0, 0.482, 0, 0.034, 0.041], [0, 0.487, -0.002, 0.0315, 0.0345], [0, 0.503, -0.003, 0.026, 0.029], [0, 0.515, -0.003, 0.01, 0.012]], sr || '#f2b11d'); }
    if (b.sapka === 'bant') sp([[0, 0.479, -0.003, 0.0292, 0.0318], [0, 0.485, -0.003, 0.0288, 0.0314]], sr || '#d9a93b');
    if (b.sapka === 'fes') sp([[0, 0.48, -0.003, 0.0295, 0.0315], [0, 0.495, -0.003, 0.027, 0.0285], [0, 0.516, -0.003, 0.022, 0.0235], [0, 0.5175, -0.003, 0.01, 0.011]], sr || '#8c2a22');
    if (b.etek) ek(ETEK, b.etekRenk || ton(b.renk, -0.12));
    if (b.kaftan) ek([[0, 0.03, 0, 0.058, 0.05], [0, 0.15, 0, 0.053, 0.044], [0, 0.23, 0, 0.0485, 0.037], [0, 0.275, 0, 0.0435, 0.031]], b.renk);
    if (b.onluk) { ek([[0, 0.14, 0.018, 0.043, 0.032], [0, 0.24, 0.012, 0.042, 0.029], [0, 0.285, 0.0095, 0.035, 0.0255], [0, 0.355, 0.0125, 0.031, 0.026]], '#f3efe6'); }
    if (b.atki) { ek([[0, 0.408, 0, 0.026, 0.024], [0, 0.418, 0, 0.0275, 0.0255], [0, 0.428, 0, 0.02, 0.02]], b.atki); }
    if (b.canta) { govde.add(koy(IZ.pahli(0.06, 0.05, 0.026, 0.01, b.canta, o), -0.086, 0.135, 0.012, Math.PI / 2)); govde.add(uzuv([-0.082, 0.18, 0.012], [0.034, 0.322, 0.02], 0.0032, 0.0032, b.canta, o)); }
    birlestir(govde);
    g.add(govde);
    // Uzuvlar: kök ve eklem ayrı döner
    const bogum = (kok, x, y, parcalar) => { const p = new THREE.Group(); parcalar.forEach(([h, renk]) => ek(h, renk, p)); birlestir(p); kok.add(koy(p, x, y, 0)); return p; };
    const kollar = [], bacaklar = [], kisa = b.kisa !== false && !b.kaftan;
    for (const s of [-1, 1]) {
      const ust = bogum(g, s * 0.056, 0.31, [[[[0, -0.09, 0, 0.0115, 0.0115], [0, -0.05, 0, 0.0125, 0.013], [0, -0.03, 0, 0.0128, 0.0135]], kisa ? ten : b.renk], [[[0, -0.052, 0, 0.0155, 0.0165], [0, -0.015, 0, 0.016, 0.0175], [-s * 0.002, 0.008, 0, 0.0135, 0.0155], [-s * 0.005, 0.0155, 0, 0.007, 0.009]], b.renk]]);
      const on = bogum(ust, 0, -0.067, [[[[0, -0.078, 0, 0.0075, 0.0085], [0, -0.03, 0, 0.0108, 0.0112], [0, 0.002, 0, 0.0112, 0.0114], [0, 0.009, 0, 0.007, 0.007]], kisa ? ten : b.renk], [[[0, -0.112, 0.001, 0.004, 0.005], [0, -0.106, 0.001, 0.0092, 0.0105], [0, -0.094, 0.001, 0.0118, 0.0128], [0, -0.081, 0, 0.0102, 0.0108], [0, -0.073, 0, 0.0078, 0.0085]], ten], [[[0, -0.1, 0.0155, 0.003, 0.003], [0, -0.095, 0.0145, 0.0048, 0.0048], [0, -0.086, 0.011, 0.0048, 0.0048], [0, -0.08, 0.008, 0.003, 0.003]], ten]]);
      ust.rotation.z = s * 0.3;
      kollar.push({ s, ust, on });
      const but = bogum(g, s * 0.0275, 0.191, [[[[0, -0.123, 0, 0.0115, 0.013], [0, -0.115, 0, 0.0157, 0.0172], [0, -0.1, 0, 0.0172, 0.0188], [0, -0.05, 0, 0.0212, 0.0235], [0, -0.012, 0, 0.0225, 0.0265]], b.etek || b.kaftan ? ten : pant]]);
      const baldir = bogum(but, 0, -0.0842, [[[[0, -0.112, 0, b.etek ? 0.0095 : 0.0135, b.etek ? 0.0105 : 0.0155], [0, -0.045, -0.003, 0.0155, 0.0175], [0, 0.002, 0, 0.0166, 0.0182], [0, 0.011, 0, 0.0145, 0.016], [0, 0.017, 0, 0.009, 0.01]], b.etek || b.kaftan ? ten : pant], [[[0, -0.137, 0.013, 0.0125, 0.0295], [0, -0.132, 0.013, 0.0132, 0.03]], '#1c1a18'], [[[0, -0.132, 0.012, 0.0125, 0.0288], [0, -0.123, 0.01, 0.0128, 0.0265], [0, -0.113, 0.002, 0.0112, 0.015], [0, -0.105, 0, 0.0105, 0.0115]], ayk]]);
      bacaklar.push({ s, but, baldir });
    }
    g.userData.oynat = (yuru, salla) => {
      const a = yuru === null ? 0 : Math.sin(yuru);
      bacaklar.forEach((v) => { const f = v.s * a; v.but.rotation.x = -f * (b.kaftan ? 0.16 : b.etek ? 0.26 : 0.55); v.baldir.rotation.x = yuru === null ? 0 : Math.max(0, Math.cos(yuru) * v.s) * (b.kaftan ? 0.2 : b.etek ? 0.6 : 0.85); });
      kollar.forEach((v) => { v.ust.rotation.x = v.s * a * 0.5; v.ust.rotation.z = v.s * 0.3; v.on.rotation.set(-0.22, 0, 0); });
      if (salla !== null) { const v = kollar[1]; v.ust.rotation.set(0, 0, 2.35); v.on.rotation.set(0, 0, 0.35 + Math.sin(salla) * 0.42); }
      govde.position.y = yuru === null ? 0 : Math.abs(Math.cos(yuru)) * 0.006;
    };
    g.userData.oynat(null, null);
    return g;
  }

  function cicekTarhi(g, x, y, z, w, d, renkler) {
    g.add(koy(IZ.kutu(w, 0.09, d, '#b3a78f', { doku: 'tas' }), x, y, z));
    g.add(koy(IZ.kutu(w - 0.08, 0.03, d - 0.08, '#55703f', { doku: 'cim' }), x, y + 0.09, z));
    const n = Math.max(3, Math.round(Math.max(w, d) / 0.17)), uzun = w >= d, en = Math.min(w, d);
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n - 0.5) * 0.92, kay = (tohum(x + i, z, 1) - 0.5) * en * 0.6, r = 0.05 + tohum(x, z + i, 2) * 0.035;
      g.add(koy(IZ.kure(r, i % 3 ? renkler[i % renkler.length] : '#4d6b3c', { doku: 'yaprak' }), x + (uzun ? t * w : kay), y + 0.12, z + (uzun ? kay : t * d)));
    }
  }

  // Oturağı +z'ye bakan, döküm ayaklı ahşap bank
  function bank(g, x, y, z, ry) {
    const b = new THREE.Group(), tahta = '#7f5c3e', demir = '#2e3336', o = { doku: 'ahsap' };
    for (const dx of [-0.24, 0.24]) {
      b.add(koy(IZ.kutu(0.03, 0.13, 0.17, demir), dx, 0, 0));
      b.add(koy(IZ.kutu(0.03, 0.16, 0.025, demir), dx, 0.13, -0.085));
    }
    for (const dz of [-0.045, 0.045]) b.add(koy(IZ.kutu(0.64, 0.02, 0.075, tahta, o), 0, 0.13, dz));
    for (const dy of [0.17, 0.235]) b.add(koy(IZ.kutu(0.64, 0.045, 0.018, tahta, o), 0, dy, -0.066));
    g.add(koy(b, x, y, z, ry));
  }

  // Dalgalanan ay yıldızlı bayrak (direk x, z'de; kumaş +x yönünde)
  function bayrak(g, x, z, h) {
    const G = 0.56, L = 0.84;
    const dalga = (u, v) => Math.sin(u * 8.5 + v * 1.6) * 0.075 * Math.min(1, u * 2.2);
    g.add(koy(IZ.silindir(0.016, 0.03, h + 0.02, 6, '#c9cdd0'), x, 0.1, z));
    g.add(koy(IZ.kure(0.035, '#b8923f', { doku: 'metal' }), x, h + 0.14, z));
    // Düz üçgen listesini dalgaya oturtur ve arka yüzünü ekler
    function dalgali(p, pay, renk) {
      const konum = [], normal = [], e = 0.01;
      for (const s of [1, -1]) for (let i = 0; i < p.length; i += 6) for (let j = 0; j < 3; j++) {
        const q = i + (s > 0 ? j : 2 - j) * 2, u = p[q], v = p[q + 1];
        const nx = -(dalga(u + e, v) - dalga(u - e, v)) / (2 * e), ny = -(dalga(u, v + e) - dalga(u, v - e)) / (2 * e), b = Math.hypot(nx, ny, 1);
        konum.push(u, v, dalga(u, v) + s * pay);
        normal.push((s * nx) / b, (s * ny) / b, s / b);
      }
      return koy(yuzey(konum, normal, null, renk, { doku: 'duz', saf: true }), x + 0.02, h - 0.5, z);
    }
    const bez = [], N = 12;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * L, b = ((i + 1) / N) * L;
      bez.push(a, 0, b, 0, b, G, a, 0, b, G, a, G);
    }
    g.add(dalgali(bez, 0.004, '#c8101c'));
    // Ay: iki yay arasındaki şerit; yıldız: beş kollu
    const isaret = [], mx = G * 0.5, my = G / 2, R = G * 0.25, r = G * 0.2, kay = G * 0.0625;
    const uc = Math.acos((R * R + kay * kay - r * r) / (2 * R * kay)), ucIc = Math.atan2(R * Math.sin(uc), R * Math.cos(uc) - kay);
    const nokta = (t) => {
      const a = uc + (Math.PI - uc) * 2 * t, b = ucIc + (Math.PI - ucIc) * 2 * t;
      return [[mx + Math.cos(a) * R, my + Math.sin(a) * R], [mx + kay + Math.cos(b) * r, my + Math.sin(b) * r]];
    };
    for (let i = 0; i < N; i++) {
      const [d0, i0] = nokta(i / N), [d1, i1] = nokta((i + 1) / N);
      isaret.push(...d0, ...d1, ...i1, ...d0, ...i1, ...i0);
    }
    const yx = G * 0.81, yr = G * 0.125;
    const kose = (j) => { const a = Math.PI + (j / 10) * Math.PI * 2, b = j % 2 ? yr * 0.4 : yr; return [yx + Math.cos(a) * b, my + Math.sin(a) * b]; };
    for (let i = 0; i < 10; i++) isaret.push(yx, my, ...kose(i), ...kose(i + 1));
    g.add(golgesiz(dalgali(isaret, 0.024, '#f4f4f0')));
  }

  // Önü yerel +x yönünde otomobil: gövde, eğik camlı kabin, jantlı tekerlekler, farlar
  function araba(g, x, z, renk, ry) {
    const a = new THREE.Group(), boya = { doku: 'duz', puruz: 0.32 }, koyu = { doku: 'duz' };
    a.add(koy(IZ.pahli(0.72, 0.115, 0.3, 0.035, renk, boya), 0, 0.05, 0));
    // Kabin [arka x, ön x, yarı en]: altta geniş, üstte dar
    const alt = [-0.3, 0.17, 0.138], ust = [-0.21, 0.05, 0.108], p = [], d = [];
    for (const [q, y] of [[alt, 0.16], [ust, 0.262]]) p.push([q[1], y, q[2]], [q[1], y, -q[2]], [q[0], y, -q[2]], [q[0], y, q[2]]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; d.push(...p[i], ...p[j], ...p[j + 4], ...p[i], ...p[j + 4], ...p[i + 4]); }
    a.add(yuzey(d, null, null, '#1d262c', { doku: 'cam' }));
    a.add(koy(IZ.pahli(0.275, 0.022, 0.225, 0.01, renk, boya), -0.08, 0.258, 0));
    for (const s of [-1, 1]) {
      a.add(koy(IZ.kutu(0.022, 0.1, 0.012, renk, boya), -0.075, 0.16, s * 0.122));
      for (const dx of [-0.215, 0.225]) {
        const t = ag(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 9), '#17181a', koyu);
        t.rotation.x = Math.PI / 2;
        a.add(koy(t, dx, 0.062, s * 0.13));
        a.add(koy(ag(new THREE.CircleGeometry(0.034, 7), '#a4a9ad', { doku: 'metal' }), dx, 0.062, s * 0.1575, s > 0 ? 0 : Math.PI));
      }
      a.add(koy(IZ.kutu(0.012, 0.026, 0.07, '#f3efe2', koyu), 0.357, 0.105, s * 0.095));
      a.add(koy(IZ.kutu(0.012, 0.028, 0.06, '#8c1c18', koyu), -0.357, 0.11, s * 0.1));
    }
    g.add(koy(a, x, 0.12, z, ry));
  }

  // ---------- Bitkiler ----------
  const KABUK = { doku: 'kabuk' };
  const YESIL = '#5d7a43';
  function agac(g, x, z, s, renk) {
    const a = new THREE.Group(), t = (k) => tohum(x, z, k), ana = renk ? ton(renk, -0.06) : YESIL, b = Math.floor(t(1) * 6), don = t(2) * Math.PI * 2;
    a.add(ag(new THREE.CylinderGeometry(0.05 * s, 0.085 * s, 1.2 * s, 6, 1, true).translate(0, 0.6 * s, 0), '#6d5a48', KABUK));
    a.add(koy(kume(0.56 * s, 0.82, ton(ana, (t(3) - 0.5) * 0.06, (t(4) - 0.5) * 0.04), b), 0, (1.62 + t(5) * 0.1) * s, 0));
    [[0.4, 1.24, 0.42, -0.04], [0.42, 1.42, 0.38, 0.03]].forEach(([r, y, uz, l], i) => {
      const q = don + i * (2.3 + t(6 + i) * 1.2);
      a.add(koy(kume((r + t(8 + i) * 0.1) * s, 0.78, ton(ana, l), b + 1 + i), Math.cos(q) * uz * s, (y + t(10 + i) * 0.1) * s, Math.sin(q) * uz * s));
    });
    g.add(koy(a, x, 0.1, z));
  }

  // Kızılçam: alttan yukarı daralan düzensiz dal katları
  function cam(g, x, z, s, renk) {
    const t = (k) => tohum(x, z, k), ana = ton(renk || '#47603c', (t(1) - 0.5) * 0.05 - (renk ? 0.06 : 0)), a = new THREE.Group();
    a.add(IZ.silindir(0.035 * s, 0.075 * s, 1.6 * s, 5, '#75553f', KABUK));
    const N = 9, konum = [], normal = [], dizin = [];
    // Her kat: iki halkalı, dolgun kubbe (dış kenar, omuz, tepe)
    [[0.62, 0.52, 0.66], [1.12, 0.41, 0.62], [1.58, 0.26, 0.76]].forEach(([y, r, h], kat) => {
      const bas = konum.length / 3;
      [[1, -0.12, 0.95, 0.1], [0.72, 0.45, 0.72, 0.7]].forEach(([k, yk, ny, nyuk]) => {
        for (let i = 0; i < N; i++) {
          const q = (i / N) * Math.PI * 2 + kat * 0.35, e = (0.9 + 0.2 * t(10 + kat * 10 + i)) * r * k;
          konum.push(Math.sin(q) * e * s, (y + h * yk) * s, Math.cos(q) * e * s);
          normal.push(Math.sin(q) * ny, nyuk, Math.cos(q) * ny);
        }
      });
      konum.push(0, (y + h) * s, 0, 0, (y + 0.02) * s, 0);
      normal.push(0, 1, 0, 0, -1, 0);
      const T = bas + 2 * N;
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, a = bas + i, b = bas + j, c = a + N, d = b + N;
        dizin.push(a, b, d, a, d, c, c, d, T, b, a, T + 1);
      }
    });
    a.add(yuzey(konum, normal, dizin, ana, { doku: 'yaprak' }));
    g.add(koy(a, x, 0.1, z, t(2) * 6));
  }

  // İnce uzun Akdeniz selvisi
  function selvi(g, x, y, z, s) {
    const t = tohum(x, z), ana = ton('#3c5239', (t - 0.5) * 0.06);
    g.add(koy(IZ.silindir(0.04 * s, 0.06 * s, 0.4 * s, 5, '#6d5a48', KABUK), x, y, z));
    const profil = [[0.03, 0], [0.22, 0.22], [0.29, 0.75], [0.27, 1.35], [0.17, 2.15], [0.06, 2.7], [0, 2.9]];
    const geo = new THREE.LatheGeometry(profil.map((q) => new THREE.Vector2(q[0] * s, q[1] * s)), 9), k = geo.attributes.position;
    for (let i = 0; i < k.count; i++) {
      const e = 0.88 + tohum((Math.floor(i / profil.length) % 9) + x, (i % profil.length) + z, 3) * 0.26;
      k.setX(i, k.getX(i) * e);
      k.setZ(i, k.getZ(i) * e);
    }
    const tac = ag(geo, ana, { doku: 'yaprak' });
    tac.scale.y = 0.94 + tohum(x, z, 1) * 0.12;
    g.add(koy(tac, x, y + 0.25 * s, z, t * 6));
  }

  // Palmiye yaprakları: sap boyunca kavislenen, ortası çukur, iki yüzlü şeritler
  function palmiyeTaci(tek) {
    const konum = [], normal = [], dizin = [], N = 4;
    for (let i = tek; i < 8; i += 2) {
      const a = (i / 8) * Math.PI * 2 + (i % 3) * 0.12, uz = 0.8 + (i % 4) * 0.06, kalk = 0.42 - (i % 3) * 0.2;
      const c = Math.cos(a), s = Math.sin(a);
      for (const yuz of [1, -1]) {
        const bas = konum.length / 3;
        for (let k = 0; k <= N; k++) {
          const t = k / N, x = uz * t * (1 - 0.14 * t * t), y = kalk * t * 1.7 - (0.66 + kalk) * t * t, en = [0.025, 0.1, 0.12, 0.085, 0.01][k];
          const egim = Math.atan2(1.7 * kalk - 2 * (0.66 + kalk) * t, 1), nx = -Math.sin(egim) * yuz, ny = Math.cos(egim) * yuz;
          for (const w of [-1, 0, 1]) {
            konum.push(c * x - s * w * en, y - Math.abs(w) * en * 0.6, s * x + c * w * en);
            const yan = w * 0.5 * yuz, b = Math.hypot(1, yan);
            normal.push((c * nx - s * yan) / b, ny / b, (s * nx + c * yan) / b);
          }
        }
        for (let k = 0; k < N; k++) for (const w of [0, 1]) {
          const q = bas + k * 3 + w;
          if (yuz > 0) dizin.push(q, q + 1, q + 4, q, q + 4, q + 3); else dizin.push(q, q + 4, q + 1, q, q + 3, q + 4);
        }
      }
    }
    return { konum, normal, dizin };
  }
  const TACLAR = [palmiyeTaci(0), palmiyeTaci(1)];
  function palmiye(g, x, y, z, s) {
    const p = new THREE.Group(), t = (k) => tohum(x, z, k), egik = (0.03 + t(1) * 0.12) * s, boy = 1.88 * s;
    const govde = new THREE.CylinderGeometry(0.05 * s, 0.08 * s, boy, 6, 3, true), k = govde.attributes.position;
    for (let i = 0; i < k.count; i++) { const h = k.getY(i) / boy + 0.5; k.setX(i, k.getX(i) + egik * h * h); k.setY(i, k.getY(i) + boy / 2); }
    p.add(ag(govde, '#85705c', KABUK));
    TACLAR.forEach((q, i) => {
      const tac = yuzey(q.konum, q.normal, q.dizin, i ? '#4c6639' : '#6d8449', { doku: 'yaprak' });
      tac.scale.setScalar(s);
      p.add(koy(tac, egik, boy - 0.02 * s, 0));
    });
    g.add(koy(p, x, y, z, t(2) * Math.PI * 2));
  }

  // ---------- Hayvanlar (önleri yerel +x yönündedir) ----------
  function yuvar(r, sx, sy, sz, renk) {
    const m = IZ.kure(r, renk, { doku: 'duz' });
    m.scale.set(sx, sy, sz);
    return m;
  }

  function flamingo(g, x, y, z, s, ry) {
    const f = new THREE.Group(), pembe = '#e3a3ad', bacak = '#c9707f', o = { doku: 'duz' };
    f.add(uzuv([0, 0, -0.05], [0.02, 0.52, -0.05], 0.012, 0.016, bacak, o));
    f.add(uzuv([0.05, 0.26, 0.05], [0.0, 0.52, 0.05], 0.012, 0.016, bacak, o));
    f.add(koy(yuvar(0.2, 1.3, 0.75, 0.7, pembe), 0, 0.62, 0));
    const kuyruk = IZ.koni(0.1, 0.26, 9, '#cf7d8c', o);
    kuyruk.rotation.z = 1.9;
    f.add(koy(kuyruk, -0.18, 0.62, 0));
    f.add(IZ.boru([[0.2, 0.66, 0], [0.34, 0.8, 0], [0.24, 0.96, 0], [0.27, 1.12, 0], [0.36, 1.12, 0]], 0.026, pembe, o));
    f.add(koy(yuvar(0.05, 1.2, 0.95, 0.9, '#ebbcc3'), 0.37, 1.11, 0));
    const gaga = IZ.koni(0.026, 0.13, 5, '#2b2b2b', o);
    gaga.rotation.z = -2.3;
    f.add(koy(gaga, 0.4, 1.1, 0));
    f.scale.setScalar(s * 0.62);
    g.add(koy(f, x, y, z, ry));
  }

  function zurafa(g, x, z, s, ry) {
    const a = new THREE.Group(), r = '#cfa663', k = '#80552f', o = { doku: 'duz' };
    for (const dx of [-0.26, 0.26]) for (const dz of [-0.1, 0.1]) {
      a.add(uzuv([dx, 0.06, dz], [dx * 1.02, 0.55, dz], 0.03, 0.036, r, o));
      a.add(uzuv([dx * 1.02, 0.52, dz], [dx * 0.95, 1.0, dz], 0.036, 0.07, r, o));
      a.add(koy(IZ.silindir(0.034, 0.042, 0.07, 6, '#4a3628', o), dx, 0, dz));
    }
    a.add(koy(yuvar(0.3, 1.4, 0.8, 0.6, r), 0, 1.09, 0));
    a.add(uzuv([0.24, 1.12, 0], [0.66, 2.36, 0], 0.13, 0.06, r, o));
    a.add(uzuv([0.15, 1.3, 0], [0.59, 2.42, 0], 0.03, 0.022, k, o)); // yele
    a.add(koy(yuvar(0.12, 1.5, 0.7, 0.7, r), 0.76, 2.4, 0));
    a.add(koy(yuvar(0.065, 1.2, 0.8, 0.9, k), 0.91, 2.36, 0));
    for (const dz of [-0.04, 0.04]) a.add(uzuv([0.68, 2.46, dz], [0.66, 2.58, dz * 1.3], 0.012, 0.02, k, o));
    a.add(uzuv([-0.4, 1.12, 0], [-0.47, 0.7, 0], 0.014, 0.024, k, o));
    // Benekler: gövdenin ve boynun yüzeyine gömülü basık yuvarlar
    for (const yon of [-1, 1]) {
      [[-0.26, 1.14], [-0.07, 1.2], [-0.15, 1.0], [0.1, 1.02], [0.24, 1.17], [-0.3, 1.0], [0.08, 1.16]].forEach(([bx, by], i) => {
        const ic = 1 - Math.pow(bx / 0.42, 2) - Math.pow((by - 1.09) / 0.24, 2);
        a.add(koy(yuvar(0.055 + (i % 3) * 0.012, 1, 0.9, 0.3, k), bx, by, yon * 0.178 * Math.sqrt(Math.max(0, ic))));
      });
      for (let i = 0; i < 6; i++) {
        const t = 0.16 + i * 0.13;
        a.add(koy(yuvar(0.045, 0.9, 1.2, 0.3, k), 0.24 + 0.42 * t + (i % 2 ? 0.02 : -0.03), 1.12 + 1.24 * t, yon * (0.125 - 0.068 * t)));
      }
    }
    a.scale.setScalar(s * 0.78);
    g.add(koy(a, x, 0.12, z, ry));
  }

  function fil(g, x, z, s, ry) {
    const a = new THREE.Group(), r = '#85837f', o = { doku: 'duz' };
    for (const dx of [-0.3, 0.3]) for (const dz of [-0.17, 0.17]) a.add(koy(IZ.silindir(0.12, 0.11, 0.6, 9, r, o), dx, 0, dz));
    a.add(koy(yuvar(0.42, 1.3, 0.86, 0.78, r), 0, 0.8, 0));
    a.add(koy(yuvar(0.27, 0.95, 1.05, 0.85, r), 0.58, 0.92, 0));
    for (const dz of [-1, 1]) {
      const kulak = yuvar(0.24, 0.75, 1, 0.14, '#777470');
      kulak.rotation.y = dz * 0.5;
      a.add(koy(kulak, 0.46, 0.9, dz * 0.27));
      a.add(IZ.boru([[0.74, 0.78, dz * 0.11], [0.88, 0.66, dz * 0.13], [1.0, 0.68, dz * 0.13]], 0.024, '#e6dfcd', o));
      a.add(koy(yuvar(0.02, 1, 1, 1, '#1d1f22'), 0.78, 0.99, dz * 0.15));
    }
    a.add(uzuv([0.76, 0.88, 0], [0.88, 0.5, 0], 0.1, 0.07, r, o));
    a.add(uzuv([0.875, 0.52, 0], [0.88, 0.2, 0], 0.07, 0.05, r, o));
    a.add(uzuv([0.875, 0.22, 0], [0.97, 0.1, 0], 0.05, 0.04, r, o));
    a.add(uzuv([-0.52, 0.86, 0], [-0.58, 0.45, 0], 0.022, 0.014, '#777470', o));
    a.scale.setScalar(s * 0.85);
    g.add(koy(a, x, 0.12, z, ry));
  }

  // ---------- Adnan Menderes Havalimanı ----------
  // Önü yerel +x yönündedir. Tek ağ olarak döner; hareketli kullanılsa da tek çizim çağrısıdır.
  function ucakModeli(renk) {
    const u = new THREE.Group(), beyaz = '#eef0f1', gri = '#c3c9cd', o = { doku: 'duz', puruz: 0.35 }, y = 0.4;
    const govde = IZ.torna([[0, -1.72], [0.04, -1.7], [0.11, -1.3], [0.17, -0.8], [0.17, 1.1], [0.15, 1.29], [0.1, 1.44], [0.04, 1.53], [0, 1.55]], 16, beyaz, o);
    govde.rotation.z = -Math.PI / 2;
    u.add(koy(govde, 0, y, 0));
    // Ok açılı yüzey: kökten uca incelen kanat
    function kanat(kok, uc, geri, uzun, kalin, r) {
      return IZ.kabarik([[kok / 2, 0], [-kok / 2, 0], [-geri - uc, uzun], [-geri, uzun]], kalin, r, o);
    }
    for (const s of [-1, 1]) {
      const k = kanat(0.62, 0.15, 0.42, 1.4, 0.03, gri), ku = kanat(0.34, 0.12, 0.26, 0.5, 0.02, gri);
      k.scale.z = ku.scale.z = s;
      k.rotation.x = -s * 0.07;
      u.add(koy(k, 0.1, y - 0.1, 0));
      u.add(koy(ku, -1.36, y + 0.06, 0));
      const uclu = IZ.kutu(0.12, 0.13, 0.016, renk, o);
      uclu.rotation.x = s * 0.2;
      u.add(koy(uclu, -0.4, y + 0.01, s * 1.4));
      const motor = IZ.torna([[0, 0.02], [0.035, 0], [0.065, 0.1], [0.08, 0.3], [0.072, 0.36], [0.058, 0.34], [0, 0.3]], 12, '#aab0b4', { doku: 'duz', puruz: 0.4 });
      motor.rotation.z = -Math.PI / 2;
      u.add(koy(motor, 0.05, y - 0.17, s * 0.5));
      u.add(koy(IZ.kutu(0.2, 0.08, 0.02, gri, o), 0.12, y - 0.13, s * 0.5));
    }
    const dikey = IZ.kabarik([[0.24, 0], [-0.26, 0], [-0.46, 0.6], [-0.24, 0.6]], 0.03, renk, o);
    dikey.rotation.x = -Math.PI / 2;
    u.add(koy(dikey, -1.26, y + 0.09, -0.015));
    // Pencere şeridi, kapılar ve kokpit camı
    for (const s of [-1, 1]) {
      for (let i = 0; i < 20; i++) u.add(koy(IZ.kutu(0.03, 0.036, 0.012, '#26333c', o), -0.8 + i * 0.09, y + 0.02, s * 0.165));
      for (const dx of [-0.95, 1.05]) u.add(koy(IZ.kutu(0.07, 0.13, 0.012, '#b9bfc3', o), dx, y - 0.05, s * (dx < 0 ? 0.146 : 0.163)));
    }
    u.add(koy(yuvar(0.11, 0.75, 0.42, 1, '#1d262c'), 1.36, y + 0.07, 0));
    for (const [dx, dz] of [[1.05, 0], [-0.15, -0.2], [-0.15, 0.2]]) {
      u.add(koy(IZ.silindir(0.014, 0.014, 0.28, 5, '#8d9296'), dx, 0.04, dz));
      const t = IZ.silindir(0.045, 0.045, 0.06, 9, '#1d1f22', { doku: 'duz' });
      t.rotation.x = Math.PI / 2;
      u.add(koy(t, dx, 0.045, dz - 0.03));
    }
    IZ.birlestir(u);
    return u;
  }

  IZ.parca = { sutunHalkasi, evcik, uzuv, lamba, guvercin, selvi, semsiye, kisi, yolcu, palmiye, cicekTarhi, bank, kemer, alinlik, agac, cam, bayrak, yarimHalka, golgesiz, tonoz, flamingo, araba, zurafa, fil, ucakModeli };
})();
