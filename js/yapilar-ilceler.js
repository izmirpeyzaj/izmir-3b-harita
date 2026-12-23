// Merkez dışındaki ilçelerin simgeleri. Her fonksiyon bir THREE.Group döndürür.
// Yerel eksenler: ön cephe +z (haritaya varsayılan bakış yönü), y yukarı. 1 birim yaklaşık 3,4 metredir;
// geniş ören yerleri ve kaleler sığsın diye küçültülmüş, simge yapılar biraz büyütülmüştür.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  const koy = IZ.koy;
  const { kisi, palmiye, agac, cam, selvi, bayrak, uzuv, golgesiz } = IZ.parca;
  const PI = Math.PI;

  // ---------- Ortak malzemeler ----------
  const MERMER = { doku: 'mermer' }, TAS = { doku: 'tas' }, MOLOZ = { doku: 'moloz' }, SIVA = { doku: 'siva' }, AHSAP = { doku: 'ahsap' };
  const KIREMIT = { doku: 'kiremit' }, TUGLA = { doku: 'tugla' }, CIM = { doku: 'cim' }, DUZ = { doku: 'duz' }, PARKE = { doku: 'parke' }, KURSUN = { doku: 'kursun' };
  const SU = { doku: 'duz', puruz: 0.25 }, SICAK = { isik: '#ffd27a', doku: 'cam', puruz: 0.3 };
  const BEYAZ = '#e6dfd0', GOLGE = '#3a332b';

  // ---------- Ortak parçalar ----------
  function rast(i) { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }
  // Yumuşak leke gürültüsü (0-1): arazide çimen, taş ve kar geçişleri düzensiz olsun
  function leke(x, z) {
    const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, q = (a, b) => rast(a * 13.7 + b * 57.3), s = (t) => t * t * (3 - 2 * t);
    const a = q(i, j) + (q(i + 1, j) - q(i, j)) * s(u), b = q(i, j + 1) + (q(i + 1, j + 1) - q(i, j + 1)) * s(u);
    return a + (b - a) * s(v);
  }
  const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function grupla(g, x, y, z, ry) {
    const p = new THREE.Group();
    g.add(koy(p, x, y, z, ry));
    return p;
  }

  function ag(geo, renk, o) {
    const m = new THREE.Mesh(geo, IZ.mat(renk, o));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Yükseklik alanı: [x0, z0, x1, z1] dikdörtgeninde nx x nz göz; h(x, z) yükseklik, renk(x, z, y, eğim) -> [renk, doku]
  function arazi(g, x0, z0, x1, z1, nx, nz, h, renk) {
    const konum = [], normal = [], kume = new Map(), X = (i) => x0 + ((x1 - x0) * i) / nx, Z = (j) => z0 + ((z1 - z0) * j) / nz, e = 0.08;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = X(i), z = Z(j), a = h(x - e, z) - h(x + e, z), b = h(x, z - e) - h(x, z + e), u = Math.hypot(a, 2 * e, b);
      konum.push(x, h(x, z), z);
      normal.push(a / u, (2 * e) / u, b / u);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      ((i + j) % 2 ? [[a, c, b], [b, c, d]] : [[a, c, d], [a, d, b]]).forEach((u) => {
        const [x, y, z] = [0, 1, 2].map((e) => (konum[u[0] * 3 + e] + konum[u[1] * 3 + e] + konum[u[2] * 3 + e]) / 3);
        if (Math.max(...u.map((q) => konum[q * 3 + 1])) < 0.005) return; // düz zeminde haritanın kendi toprağı görünür
        const r = renk(x, z, y, 1 - (normal[u[0] * 3 + 1] + normal[u[1] * 3 + 1] + normal[u[2] * 3 + 1]) / 3), k = r.join();
        if (!kume.has(k)) kume.set(k, { r, d: [] });
        kume.get(k).d.push(...u);
      });
    }
    kume.forEach(({ r, d }) => {
      const no = new Map(), kn = [], nr = [], dz = d.map((q) => {
        if (!no.has(q)) { no.set(q, kn.length / 3); kn.push(...konum.slice(q * 3, q * 3 + 3)); nr.push(...normal.slice(q * 3, q * 3 + 3)); }
        return no.get(q);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(kn, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3));
      geo.setIndex(dz);
      g.add(ag(geo, r[0], { doku: r[1] }));
    });
  }

  // Düzensiz yassı zemin (avlu, çimen, kumsal)
  function zemin(g, x, z, rx, rz, h, renk, o, tohum) {
    const n = 18, p = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2, k = 0.9 + rast((tohum || 1) * 31 + i) * 0.16;
      p.push([Math.cos(a) * rx * k, Math.sin(a) * rz * k]);
    }
    g.add(koy(IZ.kabarik(p, h, renk, o), x, 0, z));
  }

  // Antik sütun: kaide, hafif incelen gövde, çan biçimli başlık. bas: 'korint' | 'dor'; kirik: başlıksız, yarım kalmış
  function sutun(g, x, y, z, h, r, renk, o) {
    o = o || {};
    const kb = r * 0.55, bh = o.bas === 'dor' ? r * 0.8 : r * 2.1, p = [[r * 1.35, 0], [r * 1.35, kb * 0.5], [r * 1.08, kb]];
    if (o.kirik) p.push([r * 0.96, h], [0, h + r * 0.25]);
    else if (o.bas === 'dor') p.push([r * 0.82, h - bh], [r * 1.3, h - bh * 0.45]);
    else p.push([r * 0.84, h - bh], [r * 0.95, h - bh * 0.92], [r * 1.02, h - bh * 0.45], [r * 1.42, h - bh * 0.14]);
    g.add(koy(IZ.torna(p, o.kenar || 9, renk || BEYAZ, MERMER), x, y, z));
    if (!o.kirik) g.add(koy(IZ.kutu(r * 2.8, bh * (o.bas === 'dor' ? 0.45 : 0.14), r * 2.8, renk || BEYAZ, MERMER), x, y + h - bh * (o.bas === 'dor' ? 0.45 : 0.14), z));
  }

  // Üç kademeli silmeli saçaklık: arşitrav, friz, çıkmalı korniş. w x d izinin ortası x, z
  function sacaklik(g, x, y, z, w, d, h, renk) {
    g.add(koy(IZ.kutu(w, h * 0.42, d, renk, MERMER), x, y, z));
    g.add(koy(IZ.kutu(w - 0.03, h * 0.3, d - 0.03, '#d3c6ae', MERMER), x, y + h * 0.42, z));
    g.add(koy(IZ.kutu(w + 0.1, h * 0.12, d + 0.1, renk, MERMER), x, y + h * 0.72, z));
    g.add(koy(IZ.kutu(w + 0.2, h * 0.16, d + 0.2, renk, MERMER), x, y + h * 0.84, z));
  }

  // Oturma basamakları: açılışı +z'ye bakan yelpaze. merkezden r0..r1, `sira` basamak, basamak başına yükseklik dh, yay açısı `yay`
  // gecit: önünde yatay yürüme yolu bulunan basamak numaraları. Dönüş: { r, h } dış yarıçap ve tepe yüksekliği
  function basamaklar(g, x, y, z, r0, dr, dh, sira, yay, n, renk, gecit, merdiven) {
    const p = [];
    let r = r0, h = dh;
    p.push([r, 0]);
    for (let i = 0; i < sira; i++) {
      p.push([r, h]);
      r += dr * (gecit.includes(i) ? 2.2 : 1);
      p.push([r, h]);
      if (i < sira - 1) h += dh * (gecit.includes(i) ? 2 : 1);
    }
    const cevir = (profil, a0, dilim, yayi, rk, o) => {
      // LatheGeometry profili aşağıdan yukarı; iç yüz merkeze baksın diye tersten verilir
      const geo = new THREE.LatheGeometry(profil.slice().reverse().map((q) => new THREE.Vector2(q[0], q[1])), dilim, a0, yayi).toNonIndexed();
      geo.computeVertexNormals();
      g.add(koy(ag(geo, rk, o), x, y, z));
    };
    cevir(p, PI - yay / 2, n, yay, renk, TAS);
    // Işınsal merdivenler: basamakların üstünde ince, açık renkli şeritler
    for (let k = 0; k <= merdiven; k++) {
      const a = PI - yay / 2 + (yay * k) / merdiven, en = 0.16 / r;
      cevir([[r0, dh + 0.03], [r, h + 0.03]], a - en, 1, en * 2, '#ded5c2', TAS);
    }
    // İki uçtaki taş istinat duvarı
    for (const s of [-1, 1]) {
      const sekil = new THREE.Shape(p.map((q) => new THREE.Vector2(q[0], q[1] + 0.09)).concat([new THREE.Vector2(r, 0)]));
      const duvar = grupla(g, x, y, z, s * (PI - yay / 2) - PI / 2);
      duvar.add(koy(ag(new THREE.ExtrudeGeometry(sekil, { depth: 0.22, bevelEnabled: false }), '#a99c84', TAS), 0, 0, s > 0 ? -0.2 : -0.02));
    }
    return { r, h };
  }

  // İki nokta arasında mazgallı sur. mazgal: diş boyu (0 = düz)
  function sur(g, x1, z1, x2, z2, y, h, t, renk, o, mazgal) {
    const L = Math.hypot(x2 - x1, z2 - z1), p = grupla(g, (x1 + x2) / 2, y, (z1 + z2) / 2, Math.atan2(-(z2 - z1), x2 - x1));
    p.add(IZ.kutu(L, h, t, renk, o));
    if (!mazgal) return p;
    const n = Math.max(2, Math.round(L / (mazgal * 1.9)));
    for (let i = 0; i < n; i++) p.add(koy(IZ.pahli(mazgal, mazgal * 1.05, t * 0.5, 0.03, renk, o), -L / 2 + ((i + 0.5) * L) / n, h, t * 0.2));
    return p;
  }

  // Dört köşe burç: hafif eğimli etek, gövde, mazgal, mazgal delikleri
  function burc(g, x, y, z, w, h, d, renk, o, mazgal, ry) {
    const p = grupla(g, x, y, z, ry);
    p.add(IZ.kutu(w, h, d, renk, o));
    const etek = new THREE.CylinderGeometry(0.7071, 0.7071 * 1.16, h * 0.3, 4, 1, true).rotateY(PI / 4).toNonIndexed();
    etek.scale(w + 0.02, 1, d + 0.02);
    etek.computeVertexNormals();
    p.add(koy(ag(etek, renk, o), 0, h * 0.15, 0));
    p.add(koy(IZ.kutu(w + 0.08, 0.07, d + 0.08, renk, o), 0, h - 0.18, 0));
    const m = mazgal || 0.2;
    for (const [en, yer, don] of [[w, d, 0], [d, w, PI / 2]]) for (const s of [-1, 1]) {
      const n = Math.max(2, Math.round(en / (m * 1.9)));
      const k = grupla(p, 0, h, 0, don);
      for (let i = 0; i < n; i++) k.add(koy(IZ.kutu(m, m * 1.1, 0.12, renk, o), -en / 2 + m / 2 + (i * (en - m)) / (n - 1), 0, s * (yer / 2 - 0.06)));
      k.add(koy(IZ.kutu(0.07, 0.3, 0.03, GOLGE, DUZ), 0, -h * 0.4, s * (yer / 2 + 0.005)));
    }
    return p;
  }

  // Yuvarlak burç
  function yuvarlakBurc(g, x, y, z, r, h, renk, o, mazgal) {
    const p = grupla(g, x, y, z), m = mazgal || 0.2, n = Math.round((r * 2 * PI) / (m * 2));
    p.add(IZ.torna([[r * 1.12, 0], [r, h * 0.35], [r * 0.98, h - 0.2], [r * 1.04, h - 0.18], [r * 1.04, h - 0.1], [r, h - 0.08], [r, h], [0, h]], 20, renk, o));
    for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2; p.add(koy(IZ.kutu(m, m * 1.1, 0.12, renk, o), Math.sin(a) * (r - 0.06), h, Math.cos(a) * (r - 0.06), a)); }
    for (const a of [-0.7, 0, 0.7]) p.add(koy(IZ.kutu(0.07, 0.28, 0.05, GOLGE, DUZ), Math.sin(a) * r, h * 0.55, Math.cos(a) * r, a));
    return p;
  }

  // Söveli pencere; yüzey z = 0, dışarısı +z. kepenk: renk, yanik: gece ışıklı mı
  function pencere(p, x, y, z, w, h, sove, kepenk, yanik) {
    p.add(koy(IZ.kutu(w + 0.1, h + 0.1, 0.05, sove, TAS), x, y - 0.05, z));
    p.add(koy(golgesiz(IZ.kutu(w, h, 0.03, yanik ? '#4d6b80' : '#2c3840', yanik ? SICAK : { doku: 'cam', puruz: 0.3 })), x, y, z + 0.02));
    p.add(koy(IZ.kutu(0.025, h, 0.02, '#efe8da', DUZ), x, y, z + 0.036));
    p.add(koy(IZ.kutu(w + 0.18, 0.04, 0.12, sove, TAS), x, y - 0.08, z + 0.03));
    if (kepenk) for (const s of [-1, 1]) p.add(koy(IZ.kutu(w * 0.5, h + 0.02, 0.03, kepenk, AHSAP), x + s * (w * 0.77 + 0.03), y, z + 0.035));
  }

  // Ege evi: zemin katı taş, üst katı isteğe göre sıvalı; geniş saçaklı kiremit kırma çatı
  // o: { alt, ust, dokuAlt, dokuUst, kepenk, kat, sutun (cephede pencere sayısı), cumba, kapi, cati }
  function ev(g, x, y, z, w, d, o, ry) {
    const p = grupla(g, x, y, z, ry), kat = o.kat || 2, kh = 0.92, H = kat * kh, n = o.sutun || 3, tohum = x * 7.3 + z * 3.9 + w;
    p.add(IZ.kutu(w, kh, d, o.alt, o.dokuAlt || MOLOZ));
    if (kat > 1) p.add(koy(IZ.kutu(w + 0.08, H - kh, d + 0.08, o.ust || o.alt, o.dokuUst || SIVA), 0, kh, 0));
    p.add(koy(IZ.kutu(w + 0.4, 0.05, d + 0.4, '#6f5943', AHSAP), 0, H, 0));
    p.add(koy(IZ.piramit(w + 0.44, Math.min(w, d) * 0.3, d + 0.44, o.cati || '#a9664a', KIREMIT), 0, H + 0.05, 0));
    p.add(koy(IZ.kutu(0.2, 0.4, 0.2, o.ust || o.alt, SIVA), w * 0.28, H + 0.12, -d * 0.18));
    const sove = o.sove || '#e2d8c4';
    for (let k = 0; k < kat; k++) {
      const yy = k * kh + (k ? 0.24 : 0.3), tas = k ? 0.04 : 0;
      for (let i = 0; i < n; i++) {
        const xx = ((i + 0.5) / n - 0.5) * w;
        if (!k && i === Math.floor(n / 2)) continue; // kapının yeri
        if (k && o.cumba && i === Math.floor(n / 2)) continue;
        pencere(p, xx, yy, d / 2 + tas, 0.26, 0.46, sove, o.kepenk, rast(tohum + i * 3 + k * 11) < 0.6);
      }
      for (const s of [-1, 1]) {
        const yan = grupla(p, s * (w / 2 + tas), 0, 0, s * PI / 2);
        for (const q of d > 1.7 ? [-0.25, 0.25] : [0]) pencere(yan, q * d, yy, 0, 0.24, 0.44, sove, null, rast(tohum + s * 5 + k * 7 + q) < 0.5);
      }
    }
    p.add(koy(IZ.kutu(0.5, 0.74, 0.07, sove, TAS), 0, 0, d / 2));
    p.add(koy(IZ.kutu(0.36, 0.66, 0.04, o.kapi || '#4f6b74', AHSAP), 0, 0, d / 2 + 0.03));
    p.add(koy(IZ.kutu(0.6, 0.07, 0.22, '#b5a88f', TAS), 0, 0, d / 2 + 0.1));
    if (o.cumba && kat > 1) {
      const c = grupla(p, 0, kh, d / 2 + 0.2);
      c.add(IZ.kutu(0.86, 0.82, 0.36, o.cumba, AHSAP));
      c.add(koy(IZ.kutu(0.96, 0.05, 0.46, '#efe8da', AHSAP), 0, 0.82, 0));
      for (const s of [-1, 0, 1]) c.add(koy(golgesiz(IZ.kutu(0.2, 0.42, 0.02, '#4d6b80', SICAK)), s * 0.27, 0.28, 0.185));
      for (const s of [-1, 1]) c.add(koy(uzuv([0, 0, 0.12], [0, -0.26, -0.14], 0.03, 0.03, '#6f5943', AHSAP), s * 0.36, 0, 0));
    }
    return p;
  }

  // Zeytin ağacı: boğumlu kısa gövde, gümüşi basık taç
  const zeytin = (g, x, z, s) => agac(g, x, z, (s || 1) * 0.8, '#7f8a68');

  // Sandal/balıkçı teknesi: önü +x
  function tekne(g, x, y, z, ry, renk, direk) {
    const p = grupla(g, x, y, z, ry), L = 0.8, B = 0.27;
    const taban = [[-L, -B * 0.8], [-L * 0.2, -B], [L * 0.55, -B * 0.75], [L * 1.12, 0], [L * 0.55, B * 0.75], [-L * 0.2, B], [-L, B * 0.8]];
    p.add(IZ.kabarik(taban, 0.2, '#efece2', DUZ));
    const kusak = IZ.kabarik(taban.map((q) => [q[0] * 1.04, q[1] * 1.07]), 0.05, renk, DUZ);
    p.add(koy(kusak, 0, 0.17, 0));
    p.add(koy(IZ.kabarik(taban.map((q) => [q[0] * 0.86, q[1] * 0.78]), 0.012, '#9c7a55', AHSAP), 0, 0.221, 0));
    if (direk) {
      p.add(koy(IZ.silindir(0.014, 0.022, 2.1, 5, '#e9e5da', DUZ), 0.1, 0.2, 0));
      p.add(koy(IZ.kutu(0.75, 0.05, 0.05, '#cfd6da', DUZ), -0.28, 0.5, 0));
      p.add(koy(IZ.pahli(0.55, 0.12, 0.3, 0.04, '#f4f2ea', DUZ), 0.05, 0.22, 0));
    } else {
      p.add(koy(IZ.pahli(0.34, 0.3, 0.28, 0.04, '#f4f2ea', DUZ), -0.3, 0.22, 0));
      p.add(koy(golgesiz(IZ.kutu(0.02, 0.13, 0.22, '#33444d', { doku: 'cam' })), -0.125, 0.34, 0));
      p.add(koy(IZ.kutu(0.44, 0.03, 0.36, renk, DUZ), -0.3, 0.52, 0));
      p.add(koy(IZ.silindir(0.012, 0.016, 0.7, 5, '#8b6b48', DUZ), 0.3, 0.2, 0));
    }
  }

  // Osmanlı minaresi: kare kürsü, silindir gövde, şerefe, petek, kurşun külah
  function minare(g, x, y, z, h, r, renk) {
    const p = grupla(g, x, y, z);
    p.add(IZ.kutu(r * 2.7, h * 0.14, r * 2.7, renk, TAS));
    p.add(koy(IZ.torna([[r * 1.3, 0], [r, h * 0.07], [r * 0.92, h * 0.52], [r * 1.5, h * 0.57], [r * 1.5, h * 0.62], [r * 0.75, h * 0.62], [r * 0.72, h * 0.75], [r * 0.95, h * 0.755], [0, h * 0.88]], 12, renk, SIVA), 0, h * 0.14, 0));
    p.add(koy(IZ.koni(r * 0.98, h * 0.2, 12, '#7d858a', KURSUN), 0, h * 0.892, 0));
    p.add(koy(IZ.koni(0.03, 0.22, 5, '#c9a040', { doku: 'metal' }), 0, h * 1.08, 0));
  }

  // Dağınık antik bloklar
  function bloklar(g, x, z, rx, rz, adet, tohum, y) {
    for (let i = 0; i < adet; i++) {
      const a = rast(tohum + i) * PI * 2, k = Math.sqrt(rast(tohum + i + 50)), b = 0.16 + rast(tohum + i + 90) * 0.26;
      const m = i % 4 === 3 ? IZ.silindir(b * 0.7, b * 0.7, b * 0.9, 10, '#d8cfbb', MERMER) : IZ.pahli(b * 1.7, b * 0.8, b, 0.03, i % 3 ? '#d8cfbb' : '#bdb29c', MERMER);
      if (i % 5 === 4) m.rotation.z = 0.3;
      g.add(koy(m, x + Math.cos(a) * k * rx, y || 0.08, z + Math.sin(a) * k * rz, a * 2));
    }
  }

  // Oturan ya da yatan taş kütlesi gibi düzensiz kaya; tepesi sivri
  function kaya(g, x, y, z, r, h, renk, tohum) {
    const geo = new THREE.CylinderGeometry(r * 0.12, r, h, 9, 5, false).toNonIndexed(), k = geo.attributes.position;
    for (let i = 0; i < k.count; i++) {
      const X = k.getX(i), Y = k.getY(i) / h + 0.5, Z = k.getZ(i), a = Math.round(Math.atan2(Z, X) * 9 / (PI * 2)), q = Math.round(Y * 5);
      const e = 0.72 + rast(tohum + a * 7 + q * 3) * 0.62;
      k.setXYZ(i, X * e + Y * (rast(tohum) - 0.5) * r * 0.7, Y * h, Z * e + Y * (rast(tohum + 1) - 0.5) * r * 0.7);
    }
    geo.computeVertexNormals();
    g.add(koy(ag(geo, renk, { doku: 'beton' }), x, y, z));
  }

  // ---------- Efes: Celsus Kütüphanesi, Büyük Tiyatro, mermer cadde ----------
  // Cephe: sekiz alt sütun dört çift oluşturur; üstteki sütunlar kaydırılmış üç alınlıklı çift ile uçlarda tek kalan ikisidir.
  function celsus(g, x, z, ry) {
    const p = grupla(g, x, 0, z, ry), M = '#dfd0b4', K = '#cdbb9b', X = [-3.4, -2.55, -1.5, -0.65, 0.65, 1.5, 2.55, 3.4];
    // Dokuz basamaklı geniş merdiven ve iki yandaki kaideler
    for (let i = 0; i < 9; i++) p.add(koy(IZ.kutu(7.5, 0.068, 1.9 - i * 0.14, i % 2 ? '#e2d9c6' : '#d9cfba', MERMER), 0, i * 0.068, 0.55 - i * 0.07));
    for (const s of [-1, 1]) p.add(koy(IZ.pahli(0.55, 0.85, 1.7, 0.04, K, MERMER), s * 3.98, 0, 0.45));
    const Y = 0.61, ark = -0.62; // ark: cephe duvarının ön yüzü
    // Cephe duvarı parça parça örülür: kapı ve pencere boşlukları gerçekten boştur
    const duvar = (x0, x1, y0, y1) => p.add(koy(IZ.kutu(x1 - x0, y1 - y0, 0.4, M, TAS), (x0 + x1) / 2, y0, ark - 0.2));
    const kapilar = [[-2.025, 0.62, 1.5], [0, 0.82, 1.85], [2.025, 0.62, 1.5]];
    let sol = -3.8;
    kapilar.forEach(([kx, kw, kh]) => {
      duvar(sol, kx - kw / 2, Y, Y + 3.2);
      duvar(kx - kw / 2, kx + kw / 2, Y + kh, Y + 2.15); // kapı üstü
      duvar(kx - kw / 2, kx + kw / 2, Y + 2.62, Y + 3.2); // küçük pencere üstü
      sol = kx + kw / 2;
      for (const s of [-1, 1]) p.add(koy(IZ.kutu(0.1, kh + 0.1, 0.12, '#eee5d2', MERMER), kx + s * (kw / 2 + 0.05), Y, ark + 0.05));
      p.add(koy(IZ.kutu(kw + 0.34, 0.12, 0.2, '#eee5d2', MERMER), kx, Y + kh, ark + 0.08));
      p.add(koy(IZ.kutu(kw + 0.46, 0.05, 0.28, '#eee5d2', MERMER), kx, Y + kh + 0.12, ark + 0.1));
      for (const s of [-1, 1]) p.add(koy(IZ.kutu(0.05, 0.47, 0.42, '#eee5d2', MERMER), kx + s * (kw / 2 - 0.02), Y + 2.15, ark - 0.18));
    });
    duvar(sol, 3.8, Y, Y + 3.2);
    // Heykel nişleri: Sophia, Episteme, Ennoia, Arete
    [-2.975, -1.075, 1.075, 2.975].forEach((nx, i) => {
      p.add(koy(IZ.kutu(0.5, 1.42, 0.05, '#6f604b', DUZ), nx, Y + 0.42, ark + 0.005));
      p.add(koy(IZ.kemerli(0.62, 1.62, 0.12, 0.42, 1.44, '#eadfca', MERMER), nx, Y + 0.4, ark + 0.05));
      p.add(koy(IZ.pahli(0.38, 0.34, 0.24, 0.03, K, MERMER), nx, Y + 0.06, ark + 0.13));
      const h = grupla(p, nx, Y + 0.42, ark + 0.13, (i - 1.5) * 0.12);
      h.add(IZ.torna([[0.13, 0], [0.12, 0.3], [0.085, 0.56], [0.12, 0.76], [0.1, 0.88], [0.035, 0.94], [0, 0.95]], 9, '#efe9dc', MERMER));
      h.add(koy(IZ.kure(0.065, '#efe9dc', MERMER), 0, 1.0, 0.01));
      h.add(uzuv([0.1, 0.82, 0.02], [0.05, 0.52, 0.12], 0.034, 0.028, '#efe9dc', MERMER));
      h.add(uzuv([-0.1, 0.82, 0.02], [-0.12, 0.5, 0.05], 0.034, 0.028, '#efe9dc', MERMER));
      // Nişin üstündeki kabartma pano
      p.add(koy(IZ.kutu(0.52, 0.42, 0.05, '#cbb893', MERMER), nx, Y + 2.2, ark + 0.01));
    });
    // Alt kat: yüksek kaideli kompozit sütunlar, her çiftin üstünde öne çıkan saçaklık
    X.forEach((sx) => {
      p.add(koy(IZ.pahli(0.42, 0.52, 0.42, 0.03, K, MERMER), sx, Y - 0.02, 0.02));
      p.add(koy(IZ.kutu(0.48, 0.07, 0.48, '#e8decb', MERMER), sx, Y + 0.48, 0.02));
      sutun(p, sx, Y + 0.55, 0.02, 2.65, 0.135, '#e9dfcb', { kenar: 11 });
      p.add(koy(IZ.kutu(0.24, 2.65, 0.08, '#e2d6bf', MERMER), sx, Y + 0.55, ark + 0.03));
    });
    const E1 = Y + 3.2;
    sacaklik(p, 0, E1, ark - 0.18, 7.62, 0.5, 0.5, M);
    [-2.975, -1.075, 1.075, 2.975].forEach((nx) => sacaklik(p, nx, E1, -0.18, 1.2, 0.85, 0.5, '#e6dac3'));
    // Üst kat duvarı, üç pencere
    const E2 = E1 + 0.5, uh = 2.1;
    sol = -3.7;
    [-2.025, 0, 2.025].forEach((kx) => {
      duvar(sol, kx - 0.36, E2, E2 + uh);
      duvar(kx - 0.36, kx + 0.36, E2, E2 + 0.5);
      duvar(kx - 0.36, kx + 0.36, E2 + 1.5, E2 + uh);
      for (const s of [-1, 1]) p.add(koy(IZ.kutu(0.09, 1.1, 0.1, '#eee5d2', MERMER), kx + s * 0.4, E2 + 0.45, ark + 0.04));
      p.add(koy(IZ.kutu(1.02, 0.09, 0.18, '#eee5d2', MERMER), kx, E2 + 1.52, ark + 0.06));
      p.add(koy(IZ.kutu(0.94, 0.07, 0.16, '#eee5d2', MERMER), kx, E2 + 0.4, ark + 0.05));
      sol = kx + 0.36;
    });
    duvar(sol, 3.7, E2, E2 + uh);
    X.forEach((sx) => {
      p.add(koy(IZ.pahli(0.34, 0.3, 0.34, 0.03, K, MERMER), sx, E2, 0));
      sutun(p, sx, E2 + 0.3, 0, 1.8, 0.1, '#e9dfcb', { kenar: 10 });
    });
    const E3 = E2 + uh;
    sacaklik(p, 0, E3, ark - 0.18, 7.45, 0.46, 0.36, M);
    // Kaydırılmış üç aedikula: ortadaki üçgen, yandakiler yay alınlıklı
    [[-2.025, 1.5], [0, 1.75], [2.025, 1.5]].forEach(([kx, kw], i) => {
      sacaklik(p, kx, E3, -0.17, kw, 0.75, 0.36, '#e6dac3');
      if (i === 1) {
        p.add(koy(IZ.besikCati(kw + 0.22, 0.52, 0.86, '#e9dfcb', MERMER), kx, E3 + 0.36, -0.15));
        p.add(koy(IZ.besikCati(kw - 0.3, 0.34, 0.03, '#c6b490', MERMER), kx, E3 + 0.4, 0.28));
      } else {
        const yay = [];
        for (let k = 0; k <= 12; k++) { const a = PI - (k / 12) * PI; yay.push(new THREE.Vector2(Math.cos(a) * (kw + 0.22) / 2, Math.sin(a) * 0.46)); }
        p.add(koy(ag(new THREE.ExtrudeGeometry(new THREE.Shape(yay), { depth: 0.86, bevelEnabled: false }), '#e9dfcb', MERMER), kx, E3 + 0.36, -0.58));
        const ic = yay.map((v) => new THREE.Vector2(v.x * 0.78, v.y * 0.7));
        p.add(koy(ag(new THREE.ExtrudeGeometry(new THREE.Shape(ic), { depth: 0.03, bevelEnabled: false }), '#c6b490', MERMER), kx, E3 + 0.4, 0.27));
      }
    });
    for (const s of [-1, 1]) sacaklik(p, s * 3.4, E3, -0.17, 0.46, 0.75, 0.36, '#e6dac3');
    // Arkada okuma salonunun ayakta kalan alçak duvarları
    p.add(koy(IZ.kutu(6.4, 2.3, 0.35, '#b9a585', TUGLA), 0, 0, -3.6));
    for (const s of [-1, 1]) {
      p.add(koy(IZ.kutu(0.35, 3.1, 1.6, '#b9a585', MOLOZ), s * 3.2, 0, -1.75));
      p.add(koy(IZ.kutu(0.35, 1.9, 1.2, '#b9a585', MOLOZ), s * 3.2, 0, -3.1));
    }
  }

  // Mazaeus ve Mithridates Kapısı: üç kemerli, yüksek çatı duvarlı
  function mazaeus(g, x, z, ry) {
    const p = grupla(g, x, 0, z, ry), M = '#d9cbb0';
    [[-1.15, 0], [0, -0.32], [1.15, 0]].forEach(([kx, kz], i) => {
      p.add(koy(IZ.kemerli(1.16, 2.5, 0.85, i === 1 ? 0.8 : 0.72, i === 1 ? 2.05 : 1.95, M, TAS), kx, 0, kz));
      for (const s of [-1, 1]) p.add(koy(IZ.kutu(0.14, 1.55, 0.06, '#ebe1cd', MERMER), kx + s * 0.49, 0, kz + 0.44));
      p.add(koy(IZ.kutu(1.1, 0.08, 0.06, '#ebe1cd', MERMER), kx, 2.32, kz + 0.45));
    });
    for (const s of [-1, 1]) {
      sacaklik(p, s * 1.15, 2.5, 0, 1.2, 0.95, 0.42, '#e6dac3');
      p.add(koy(IZ.kutu(1.08, 0.5, 0.75, M, MERMER), s * 1.15, 2.92, 0));
      p.add(koy(IZ.kutu(1.2, 0.08, 0.86, '#e6dac3', MERMER), s * 1.15, 3.42, 0));
    }
    sacaklik(p, 0, 2.5, -0.32, 1.1, 0.95, 0.42, '#e6dac3');
  }

  function efes() {
    const g = new THREE.Group(), TX = -5.6, TZ = -1.7, YAY = PI * 1.12, r0 = 1.35;
    zemin(g, 0, 0.6, 11.2, 6.6, 0.07, '#a99f78', CIM, 3);
    // Panayır Dağı'nın yamacı tiyatroyu arkadan sarar
    const RD = 4.75, HD = 3.15;
    const yamac = (x, z) => {
      const dx = x - TX, dz = z - TZ, r = Math.hypot(dx, dz), a = Math.atan2(dx, -dz), arka = 1 - yumusak(1.45, 2.05, Math.abs(a));
      if (r < RD - 0.25) return -0.6;
      return Math.max(-0.4, (HD - 0.12 + 0.5 * yumusak(RD, RD + 0.9, r)) * arka * (1 - yumusak(RD + 0.7, RD + 2.6, r + Math.sin(a * 5) * 0.25)) - 0.02);
    };
    arazi(g, TX - 7.4, TZ - 7.4, TX + 7.4, TZ + 2.4, 38, 26, yamac, (x, z, y) => (leke(x * 1.3, z * 1.3) < 0.45 ? ['#7c8656', 'cim'] : ['#8d9163', 'cim']));
    const t = basamaklar(g, TX, 0.05, TZ, r0, 0.138, 0.136, 21, YAY, 38, '#bfb6a2', [6, 13], 11);
    // Üst galerinin ayakta kalan kemerli tonozları
    for (let i = 0; i < 9; i++) if (i !== 3 && i !== 6) {
      const a = PI + ((i / 8) - 0.5) * YAY * 0.78;
      g.add(koy(IZ.kemerli(0.95, 0.62 + (i % 3) * 0.12, 0.3, 0.42, 0.45, '#a99a7e', MOLOZ), TX + Math.sin(a) * (t.r + 0.1), t.h, TZ + Math.cos(a) * (t.r + 0.1), a + PI));
    }
    // Orkestra ve sahne binası kalıntısı
    g.add(koy(IZ.silindir(1.36, 1.36, 0.06, 28, '#dcd3c0', MERMER), TX, 0.07, TZ));
    g.add(koy(IZ.kutu(4.4, 0.5, 1.15, '#c3b699', TAS), TX, 0.05, TZ + 2.1));
    for (let i = 0; i < 9; i++) {
      const sx = TX - 2 + i * 0.5;
      g.add(koy(IZ.kemerli(0.48, 0.55, 0.12, 0.24, 0.42, '#d8ccb4', MERMER), sx, 0.05, TZ + 1.46));
      if (i % 3 !== 1) sutun(g, sx, 0.55, TZ + 1.7, 0.95 + rast(i) * 0.25, 0.06, '#ded4c0', { kirik: i % 2 === 0 });
      g.add(koy(IZ.kutu(0.44, 0.45 + rast(i + 4) * 0.7, 0.28, '#b8a98a', MOLOZ), sx, 0.55, TZ + 2.45));
    }
    // Tiyatrodan kütüphaneye uzanan mermer cadde ve sütunlu Liman Caddesi
    const tasla = (x0, z0, x1, z1, en) => {
      const L = Math.hypot(x1 - x0, z1 - z0), c = grupla(g, (x0 + x1) / 2, 0.07, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)), n = Math.round(L / 0.62), m = Math.round(en / 0.42);
      c.add(IZ.kutu(L, 0.03, en + 0.24, '#a99e88', TAS));
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) c.add(koy(IZ.kutu(L / n - 0.025, 0.045, en / m - 0.025, ['#e4dccb', '#d8cfbd', '#eae3d5'][(i * 5 + j * 3 + (i % 3)) % 3], MERMER), -L / 2 + ((i + 0.5) * L) / n, 0, -en / 2 + ((j + 0.5) * en) / m));
      return c;
    };
    const cadde = tasla(-9.2, 2.35, 9.6, 2.35, 1.25);
    for (let i = 0; i < 17; i++) for (const s of [-1, 1]) {
      const sx = -8.8 + i * 1.1;
      if (sx > 1.2 && sx < 7.4 && s < 0) continue; // kütüphanenin önü açık meydan
      const k = rast(i * 2 + s);
      sutun(cadde, sx - 0.2, 0.02, s * 0.86, k < 0.42 ? 1.7 : 0.45 + k * 0.9, 0.085, '#ded5c3', { kirik: k >= 0.42 });
    }
    const liman = tasla(TX, 3.1, TX, 6.6, 1.1);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) sutun(liman, -1.4 + i * 0.95, 0.02, s * 0.76, (i + (s > 0)) % 3 ? 1.7 : 0.8, 0.085, '#ded5c3', { kirik: (i + (s > 0)) % 3 === 0 });
    g.add(koy(IZ.kutu(8.2, 0.05, 2.1, '#d5cbb7', PARKE), 3.9, 0.06, 0.75));
    celsus(g, 3.7, -1.1, 0);
    mazaeus(g, 9.15, -0.55, -0.32);
    bloklar(g, 3, 4.6, 5.5, 1.1, 22, 5);
    bloklar(g, -8.6, 4.6, 1.6, 1.1, 8, 40);
    [[7.9, -4.4, 1.2], [10.1, -2.9, 1], [-0.6, -3.9, 1.1], [0.1, 5.3, 0.8]].forEach(([x, z, s]) => selvi(g, x, 0.05, z, s));
    [[-9.6, 5, 0.9], [8.6, 4.8, 1], [9.8, 3.9, 0.8], [5.6, -5, 1], [2.2, -5.3, 1.1]].forEach(([x, z, s]) => zeytin(g, x, z, s));
    [[2.6, 1.3], [3.3, 0.9], [4.6, 1.5], [5.4, 0.8], [1, 2.2], [-1.8, 2.5], [-3.4, 2.2], [7.4, 2.6], [-5.4, -1.4], [-5.9, -1.9], [-5.5, 4.4]].forEach(([x, z], i) => kisi(g, x, 0.13, z, ['#c94f3d', '#e9e4d8', '#3f6f9a', '#d9a53b', '#6a8f5a'][i % 5]));
    return g;
  }

  // ---------- Bergama Akropolü: dik yamaçtaki tiyatro, Trajan Tapınağı ----------
  function bergama() {
    const g = new THREE.Group(), TX = -0.6, TZ = 2.7, TY = 1.35, YAY = 2.05, r0 = 0.95, dr = 0.128, dh = 0.163, sira = 30;
    const RD = r0 + dr * (sira + 2.4), HD = TY + dh * (sira + 2);
    // Tepe düzlüğü ile tiyatro yelpazesinin oturduğu dik yamaç
    const tepe = (x, z) => {
      const kx = 1 - yumusak(5.2, 9.4, Math.abs(x + 0.3) + Math.sin(z * 1.3) * 0.5), kz = 1 - yumusak(-3.4, 4.6, z), ka = yumusak(-9.4, -6.6, z + Math.sin(x) * 0.3);
      let h = (HD + 0.12) * kx * Math.min(1, kz * 1.05) * ka;
      h += Math.sin(x * 1.7 + z) * Math.cos(z * 1.9) * 0.22 * kx * ka;
      if (z < -3 && kx > 0.9 && ka > 0.95) h = HD + 0.1; // teras düz
      const dx = x - TX, dz = z - TZ, r = Math.hypot(dx, dz), a = Math.abs(Math.atan2(dx, -dz));
      const ic = 1 - yumusak(YAY / 2, YAY / 2 + 0.32, a);
      if (r < RD + 0.2 && a < YAY / 2 + 0.32) h = h * (1 - ic) + ic * (TY - 0.35 + Math.max(0, (r - r0) / (RD - r0)) * (HD - TY));
      if (z > 2.05 && Math.abs(x - TX) < 6.2) h = Math.min(h, TY - 0.06);
      if (z > 3.45) h = Math.min(h, TY - 0.06 - (z - 3.45) * 0.85);
      return h - 0.02;
    };
    arazi(g, -10, -9.6, 9.6, 6.2, 56, 46, tepe, (x, z, y, e) => (e > 0.3 && leke(x * 1.6 + 9, z * 1.6) > 0.62 ? ['#9c9078', 'beton'] : leke(x * 0.9, z * 0.9) < 0.5 ? ['#7f8757', 'cim'] : ['#918f5f', 'cim']));
    basamaklar(g, TX, TY, TZ, r0, dr, dh, sira, YAY, 26, '#c2b9a5', [9, 19], 7);
    g.add(koy(IZ.silindir(0.94, 0.94, 0.05, 20, '#cfc4ad', TAS), TX, TY, TZ));
    // Tiyatro terası: uzun, dar; payandalı istinat duvarı ve stoa sütunları
    g.add(koy(IZ.kutu(12, 0.06, 1.35, '#c9bea6', PARKE), TX, TY - 0.05, 2.85));
    g.add(koy(IZ.kutu(12, 1.5, 0.3, '#a89a80', TAS), TX, -0.1, 3.6));
    for (let i = 0; i < 15; i++) g.add(koy(IZ.kutu(0.24, 1.25, 0.24, '#b5a78c', TAS), TX - 5.8 + i * 0.829, -0.1, 3.82));
    for (let i = 0; i < 12; i++) if (i < 3 || i > 7) sutun(g, TX - 5.6 + i * 1.02, TY, 3.3, i % 3 ? 0.5 + rast(i) * 0.5 : 1.15, 0.07, '#ddd5c5', { bas: 'dor', kirik: i % 3 !== 0 });
    // Dionysos Tapınağı'nın basamaklı podyumu (terasın kuzey ucu)
    const dn = grupla(g, TX - 5.6, TY, 2.5);
    for (let i = 0; i < 7; i++) dn.add(koy(IZ.kutu(1.2, 0.09, 1.1 - i * 0.12, '#d6ccb8', MERMER), 0, i * 0.09, -0.1 - i * 0.06));
    for (const s of [-1, 1]) sutun(dn, s * 0.4, 0.63, -0.35, 0.55, 0.07, '#e4dccc', { kirik: true });

    // Trajan Tapınağı: tonozlu teras duvarının üstünde beyaz mermer
    const T = grupla(g, 1.9, HD + 0.1, -5), W = '#f3efe6';
    for (let i = 0; i < 9; i++) T.add(koy(IZ.kemerli(0.86, 1.5, 0.5, 0.52, 1.12, '#a99b80', TAS), -3.44 + i * 0.86, -1.42, 2.55));
    T.add(koy(IZ.kutu(7.74, 1.35, 0.1, '#4a4034', DUZ), 0, -1.42, 2.36));
    T.add(koy(IZ.kutu(7.9, 0.12, 5.3, '#cfc5b0', PARKE), 0, 0, 0.1));
    T.add(koy(IZ.kutu(7.9, 0.16, 0.3, '#bfb298', TAS), 0, 0.08, 2.6));
    const by = 0.12;
    T.add(koy(IZ.kutu(3.3, 0.5, 4.1, '#d9d1c0', MERMER), 0, by, 0));
    T.add(koy(IZ.kutu(3.45, 0.09, 4.25, W, MERMER), 0, by + 0.46, 0));
    for (let i = 0; i < 6; i++) T.add(koy(IZ.kutu(2.5, 0.092, 0.7 - i * 0.1, '#e6dfd0', MERMER), 0, by + i * 0.092, 2.1 + (0.7 - i * 0.1) / 2));
    // 6 x 9 sütun düzeni; yalnız ön cephenin solu ile arka köşe tam ayakta, ötekiler kaide ya da kırık gövde
    const Y = by + 0.55, H = 2.55;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) {
      if (i > 0 && i < 5 && j > 0 && j < 8) continue;
      const sx = -1.45 + i * 0.58, sz = 1.9 - j * 0.475;
      const tam = (j === 0 && i < 4) || (i === 0 && j < 3) || (j === 8 && i > 3) || (i === 5 && j > 5);
      if (tam) sutun(T, sx, Y, sz, H, 0.115, W, { kenar: 11 });
      else sutun(T, sx, Y, sz, 0.12 + (rast(i * 9 + j) < 0.3 ? 0.7 * rast(j + 3) : 0), 0.115, W, { kirik: true, kenar: 9 });
    }
    sacaklik(T, -0.58, Y + H, 1.9, 2.05, 0.34, 0.42, W);
    sacaklik(T, -1.45, Y + H, 1.42, 0.34, 1.25, 0.42, W);
    sacaklik(T, 1.16, Y + H, -1.9, 0.92, 0.34, 0.42, W);
    sacaklik(T, 1.45, Y + H, -1.42, 0.34, 1.25, 0.42, W);
    // Alınlığın ayakta kalan sol köşesi
    const al = new THREE.Shape([[-1.7, 0], [0.42, 0], [0.3, 0.42], [-0.02, 0.62], [-0.22, 0.56]].map((q) => new THREE.Vector2(q[0], q[1])));
    T.add(koy(ag(new THREE.ExtrudeGeometry(al, { depth: 0.3, bevelEnabled: false }), W, MERMER), 0, Y + H + 0.42, 1.75));
    T.add(koy(IZ.kutu(1.7, 0.9, 1.5, '#d5cbb8', TAS), 0.1, Y, -0.9));
    // Avluyu çeviren stoaların sütun sıraları
    for (const s of [-1, 1]) {
      for (let j = 0; j < 8; j++) sutun(T, s * 3.55, 0.12, 2 - j * 0.6, 1.75, 0.075, W);
      T.add(koy(IZ.kutu(0.24, 0.2, s > 0 ? 4.5 : 2.6, W, MERMER), s * 3.55, 1.87, s > 0 ? -0.1 : 0.85));
    }
    for (let i = 0; i < 9; i++) sutun(T, -2.8 + i * 0.7, 0.35, -2.4, 1.6, 0.075, W);
    T.add(koy(IZ.kutu(6, 0.2, 0.24, W, MERMER), 0, 1.95, -2.4));
    T.add(koy(IZ.kutu(7.7, 1.5, 0.25, '#b3a68c', TAS), 0, 0, -2.85));
    // Akropol surları ve Zeus Sunağı'nın ağaçlı kaidesi
    const S = '#a4967b';
    sur(g, -6.4, -6.6, -2.4, -7.6, HD - 0.4, 1.3, 0.35, S, TAS, 0);
    burc(g, -6.3, HD - 1, -6.4, 1, 2.2, 1, S, TAS, 0.2, 0.3);
    const zs = grupla(g, -5, HD + 0.02, -4.2);
    for (let i = 0; i < 5; i++) zs.add(koy(IZ.kutu(2.6 - i * 0.24, 0.1, 2.4 - i * 0.24, i % 2 ? '#c4b99f' : '#b5a98e', TAS), 0, i * 0.1, 0));
    const ag1 = grupla(g, -5, HD + 0.4, -4.2);
    cam(ag1, 0.3, 0.1, 1.25);
    cam(ag1, -0.5, -0.4, 1);
    const ag2 = grupla(g, 0, HD, 0);
    [[-3.1, -5.6, 1.1], [-7, -4.9, 0.9], [-3.4, -4.2, 0.8]].forEach(([x, z, s]) => zeytin(ag2, x, z, s));
    const ag3 = grupla(g, 0, 0, 0);
    [[7.3, 3.6, 1], [8.3, 2.2, 0.8], [-8.4, 3.2, 1], [-7.6, 4.4, 0.8], [5.4, 5, 0.9], [-3, 5.3, 0.8]].forEach(([x, z, s]) => ag3.add(koy(((q) => { zeytin(q, 0, 0, s); return q; })(new THREE.Group()), x, Math.max(0, tepe(x, z)) - 0.08, z)));
    for (let i = 0; i < 6; i++) kisi(g, 0.6 + i * 0.75, HD + 0.22, -1.9 - (i % 3) * 0.35, ['#c94f3d', '#e9e4d8', '#3f6f9a'][i % 3]);
    kisi(g, TX - 1.6, TY + 0.02, 2.9, '#d9a53b');
    kisi(g, TX + 1.9, TY + 0.02, 2.8, '#c94f3d');
    bayrak(ag2, -6.3, -6.4, 2.6);
    return g;
  }

  // ---------- Alaçatı: yel değirmenleri, taş evler, sörf ----------
  function degirmen(g, x, y, z, s, yon) {
    const p = grupla(g, x, y, z), R = 0.98 * s, H = 2.25 * s;
    p.add(IZ.torna([[R * 1.05, 0], [R, H * 0.12], [R * 0.9, H]], 22, '#cfc3ab', MOLOZ));
    p.add(koy(IZ.torna([[R * 0.9, 0], [R * 1.06, 0.03], [R * 1.08, 0.1], [0.05, 0.72 * s], [0, 0.76 * s]], 18, '#77736b', AHSAP), 0, H, 0));
    // Kemerli kapı ve küçük pencere
    const k = grupla(p, 0, 0, 0, yon + 0.55);
    k.add(koy(IZ.kemerli(0.74, 1.1, 0.12, 0.44, 0.95, '#b9ab90', TAS), 0, 0, R * 1.0));
    k.add(koy(IZ.kutu(0.5, 0.92, 0.08, '#4d3a2b', AHSAP), 0, 0, R * 0.96));
    k.add(koy(golgesiz(IZ.kutu(0.22, 0.3, 0.06, '#4d6b80', SICAK)), 0, H * 0.72, R * 0.92));
    // Mil, on iki kol ve kolları bağlayan halat halkası
    const c = grupla(p, 0, H + 0.22 * s, 0, yon), F = new THREE.Group(), L = 1.75 * s, N = 12;
    const mil = IZ.silindir(0.05, 0.075, 1.2 * s, 7, '#6a5039', AHSAP);
    mil.rotation.x = PI / 2;
    c.add(koy(mil, 0, 0, R * 0.3));
    c.add(koy(F, 0, 0, R + 0.52 * s));
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2, b = ((i + 1) / N) * PI * 2, u = [Math.sin(a) * L, Math.cos(a) * L, 0], v = [Math.sin(b) * L, Math.cos(b) * L, 0];
      F.add(uzuv([0, 0, 0], u, 0.028, 0.016, '#7b6248', AHSAP));
      F.add(uzuv([u[0] * 0.96, u[1] * 0.96, 0], [v[0] * 0.96, v[1] * 0.96, 0], 0.009, 0.009, '#d8d0be', DUZ));
      F.add(uzuv([0, 0, 0.5 * s], [u[0] * 0.8, u[1] * 0.8, 0], 0.006, 0.006, '#d8d0be', DUZ));
    }
    F.add(uzuv([0, 0, -0.1], [0, 0, 0.52 * s], 0.045, 0.025, '#6a5039', AHSAP));
    F.add(koy(IZ.kure(0.11 * s, '#6a5039', AHSAP), 0, 0, 0));
  }

  function sorfcu(g, x, z, ry, renk, renk2, egim) {
    const p = grupla(g, x, 0.13, z, ry);
    p.add(koy(IZ.kabarik([[-0.55, -0.08], [0, -0.14], [0.5, -0.09], [0.72, 0], [0.5, 0.09], [0, 0.14], [-0.55, 0.08]], 0.045, '#f3efe4', DUZ), 0, 0, 0));
    const y = grupla(p, 0.1, 0.05, 0);
    y.rotation.x = egim;
    y.add(IZ.silindir(0.01, 0.018, 1.75, 5, '#2f3336', DUZ));
    // Yelken: iki renkli, iki yüzü de görünen ince levha
    const yelken = (n, r) => y.add(ag(new THREE.ExtrudeGeometry(new THREE.Shape(n.map((q) => new THREE.Vector2(q[0], q[1]))), { depth: 0.02, bevelEnabled: false }), r, { doku: 'duz', saf: true }));
    yelken([[-0.01, 0.95], [-0.62, 0.98], [-0.42, 1.45], [-0.08, 1.74], [0, 1.72]], renk);
    yelken([[0, 0.3], [-0.68, 0.4], [-0.74, 0.62], [-0.625, 0.96], [-0.01, 0.94]], renk2);
    y.add(uzuv([0.02, 0.62, 0.03], [-0.78, 0.6, 0.03], 0.013, 0.013, '#2f3336', DUZ));
    // Sörfçü: rüzgâra karşı geriye yaslanır
    const z1 = 0.22 * Math.sign(egim || 1);
    y.add(uzuv([-0.2, 0.02, z1 * 0.5], [-0.24, 0.32, z1 * 1.5], 0.04, 0.05, '#23303a', DUZ));
    y.add(uzuv([-0.24, 0.32, z1 * 1.5], [-0.22, 0.6, z1 * 1.6], 0.06, 0.05, '#23303a', DUZ));
    y.add(koy(IZ.kure(0.05, '#c99c76', DUZ), -0.21, 0.69, z1 * 1.55));
    y.add(uzuv([-0.22, 0.55, z1 * 1.5], [-0.26, 0.6, 0.04], 0.022, 0.018, '#c99c76', DUZ));
  }

  function alacati() {
    const g = new THREE.Group();
    zemin(g, 0, -1, 9.6, 5.6, 0.08, '#b5aa80', CIM, 7);
    // Değirmen tepesi: taş istinat duvarlı alçak set
    const tepe = (x, z) => 1.15 * (1 - yumusak(3.9, 6.6, Math.hypot((x + 2.6) * 0.72, (z + 4) * 1.75))) - 0.02;
    arazi(g, -11, -7.8, 6, 0, 36, 20, tepe, (x, z) => (leke(x * 1.2, z * 1.2) < 0.55 ? ['#93925f', 'cim'] : ['#a89f72', 'cim']));
    [[-6.6, -4.2, 0.92, -0.25], [-4, -4.7, 1, 0.05], [-1.3, -4.5, 1.05, 0.2], [1.5, -4.1, 0.95, 0.35]].forEach(([x, z, s, a]) => degirmen(g, x, tepe(x, z) - 0.1, z, s, a));
    // Arnavut kaldırımlı sokak ve iki yanında taş evler
    g.add(koy(IZ.kutu(13.4, 0.05, 1, '#a89f8f', PARKE), 0.4, 0.07, 0.55));
    const T = '#d8cbb0', EV = [
      { alt: T, dokuUst: MOLOZ, kepenk: '#5f8fa6', kapi: '#3f6f8c' }, { alt: T, ust: '#efe9dc', kepenk: '#6f8f72', cumba: '#6f8f72' },
      { alt: '#cfc0a2', dokuUst: MOLOZ, kepenk: '#7fa3b5', cumba: '#dfe6e4', kapi: '#7fa3b5' }, { alt: T, dokuUst: MOLOZ, kepenk: '#7a5f8c', kapi: '#7a5f8c' },
      { alt: '#e8e0cf', dokuAlt: SIVA, ust: '#efe9dc', kepenk: '#4f7f96', cumba: '#4f7f96' }
    ];
    [[-5.1, 2.1], [-2.75, 1.9], [-0.5, 2.1], [1.9, 2], [4.4, 2.2]].forEach(([x, w], i) => ev(g, x, 0.07, -0.95, w, 1.9, EV[i]));
    ev(g, 6.9, 0.07, -0.7, 2, 1.8, Object.assign({}, EV[1], { cumba: null }), -0.25);
    // Begonviller ve kapı önü sakızları
    [[-4, 0.1], [0.62, 0.1], [3.05, 0.1]].forEach(([x, z], i) => {
      g.add(uzuv([x, 0.05, z], [x + 0.05, 1.2, z - 0.02], 0.03, 0.02, '#6d5a48', { doku: 'kabuk' }));
      for (let k = 0; k < 6; k++) { const m = IZ.kure(0.2 + rast(i * 7 + k) * 0.1, k % 3 ? '#b03a7a' : '#5d7a43', { doku: 'yaprak' }); m.scale.z = 0.55; g.add(koy(m, x + (rast(i + k * 3) - 0.5) * 0.6, 1 + rast(k + i * 5) * 0.75, z)); }
    });
    // Sığ, turkuaz koy: kum bandı, su, rüzgâr sörfçüleri
    zemin(g, 0.6, 3.9, 8.7, 2.75, 0.06, '#dccda4', DUZ, 21);
    zemin(g, 0.9, 4.25, 8, 2.15, 0.1, '#5fb9b8', SU, 23);
    zemin(g, 1.8, 4.75, 5.9, 1.25, 0.112, '#3f9fae', SU, 24);
    sorfcu(g, -4.3, 4, 0.35, '#e4572e', '#f4efe2', 0.3);
    sorfcu(g, -1.5, 4.9, 0.1, '#2f7fd1', '#f2c230', 0.38);
    sorfcu(g, 1.6, 3.8, 0.5, '#3f9f6b', '#f4efe2', 0.24);
    sorfcu(g, 4.6, 4.8, 0.25, '#d14b8a', '#f2c230', 0.34);
    sorfcu(g, 6.6, 3.7, 0.6, '#f4efe2', '#e4572e', 0.28);
    [[-7.8, -1.6, 1], [8.4, 0.9, 0.9], [4.6, -3.4, 1.1], [5.8, -2.8, 0.9]].forEach(([x, z, s]) => zeytin(g, x, z, s));
    [[-3.6, 0.6], [-1.4, 0.45], [0.3, 0.75], [2.9, 0.5], [5.4, 0.6], [-6.6, 2.2], [3.4, 1.75]].forEach(([x, z], i) => kisi(g, x, 0.12, z, ['#e9e4d8', '#c94f3d', '#3f6f9a', '#d9a53b'][i % 4]));
    return g;
  }

  // ---------- Çeşme Kalesi ve Cezayirli Gazi Hasan Paşa anıtı ----------
  // Yürüyen aslan: önü +z
  function aslan(g, x, y, z, s, renk) {
    const p = grupla(g, x, y, z), o = { doku: 'tas' };
    p.scale.setScalar(s);
    const govde = IZ.kure(0.3, renk, o);
    govde.scale.set(0.72, 0.85, 1.7);
    p.add(koy(govde, 0, 0.62, -0.2));
    for (const [sx, sz] of [[-1, 0.12], [1, 0.22], [-1, -0.55], [1, -0.48]]) {
      p.add(uzuv([sx * 0.13, 0.55, sz], [sx * 0.14, 0.08, sz + 0.03], 0.1, 0.065, renk, o));
      p.add(koy(IZ.kutu(0.15, 0.08, 0.22, renk, o), sx * 0.14, 0, sz + 0.07));
    }
    const yele = IZ.kure(0.31, '#8d8674', { doku: 'moloz' });
    yele.scale.set(0.95, 1.15, 0.85);
    p.add(koy(yele, 0, 0.92, 0.28));
    const bas = IZ.kure(0.19, renk, o);
    bas.scale.set(0.9, 1, 1);
    p.add(koy(bas, 0, 1, 0.48));
    p.add(koy(IZ.pahli(0.17, 0.14, 0.16, 0.04, renk, o), 0, 0.87, 0.64));
    for (const k of [-1, 1]) p.add(koy(IZ.kure(0.06, renk, o), k * 0.17, 1.17, 0.4));
    p.add(uzuv([0, 0.7, -0.68], [0.05, 0.25, -0.86], 0.035, 0.03, renk, o));
  }

  function hasanPasa(g, x, z) {
    const p = grupla(g, x, 0, z), S = '#a39b89', K = '#d9d3c6';
    for (let i = 0; i < 4; i++) p.add(koy(IZ.kutu(3.4 - i * 0.42, 0.12, 2 - i * 0.3, i % 2 ? '#e2ddd1' : K, MERMER), 0, i * 0.12, 0));
    p.add(koy(IZ.pahli(1.75, 0.3, 0.95, 0.03, '#cfc8b9', MERMER), 0, 0.48, 0));
    p.add(koy(IZ.kutu(1.4, 0.09, 0.02, '#5a5347', DUZ), 0, 0.58, 0.48));
    const h = grupla(p, -0.3, 0.78, 0), t = TAS;
    // Şalvar, çizme, kuşak, cepken, palabıyıklı baş ve kavuk
    for (const s of [-1, 1]) {
      h.add(koy(IZ.torna([[0.07, 0], [0.075, 0.22], [0.14, 0.36], [0.16, 0.56], [0.12, 0.78]], 8, S, t), s * 0.12, 0, 0));
      h.add(koy(IZ.kutu(0.12, 0.07, 0.24, S, t), s * 0.12, 0, 0.05));
    }
    h.add(koy(IZ.torna([[0.2, 0.7], [0.22, 0.86], [0.19, 0.95], [0.25, 1.22], [0.2, 1.32], [0.07, 1.36], [0.065, 1.42]], 10, S, t), 0, 0, 0));
    h.add(koy(IZ.torna([[0.225, 0], [0.24, 0.06], [0.225, 0.13]], 10, '#8d8674', t), 0, 0.82, 0));
    h.add(koy(IZ.kure(0.12, S, t), 0, 1.51, 0.01));
    h.add(koy(IZ.kutu(0.2, 0.035, 0.04, '#7f7867', DUZ), 0, 1.47, 0.115));
    h.add(koy(IZ.torna([[0.125, 0], [0.165, 0.05], [0.15, 0.13], [0.09, 0.2], [0, 0.22]], 10, '#8d8674', t), 0, 1.55, 0));
    h.add(uzuv([0.22, 1.24, 0], [0.4, 0.98, 0.1], 0.07, 0.06, S, t));
    h.add(uzuv([0.4, 0.98, 0.1], [0.52, 0.86, 0.22], 0.055, 0.045, S, t));
    h.add(uzuv([-0.22, 1.24, 0], [-0.33, 0.95, 0.03], 0.07, 0.06, S, t));
    h.add(uzuv([-0.33, 0.95, 0.03], [-0.2, 0.85, 0.18], 0.055, 0.045, S, t));
    h.add(uzuv([-0.28, 0.9, 0.05], [-0.4, 0.35, -0.12], 0.022, 0.016, '#7f7867', t));
    aslan(p, 0.36, 0.78, -0.02, 0.72, S);
  }

  function cesmeKalesi() {
    const g = new THREE.Group(), S = '#bfae8b', S2 = '#b4a27f';
    zemin(g, 0, 0.6, 9.2, 7.4, 0.08, '#c9bda3', PARKE, 9);
    // Kale denizden yamaca doğru basamaklanır: iç zemin arkaya doğru yükselir
    const ic = (x, z) => (Math.abs(x) < 5.6 && z < 1.9 && z > -6.2 ? 0.75 + yumusak(1.6, -5, z) * 2.2 : -0.2);
    arazi(g, -5.7, -6.3, 5.7, 1.95, 22, 18, ic, (x, z) => (leke(x * 0.9, z * 0.9) < 0.6 ? ['#7f8a58', 'cim'] : ['#a59d70', 'cim']));
    // Ön (deniz) suru, yanlarda basamaklı surlar, arkada yüksek sur
    sur(g, -5.2, 2, 5.2, 2, 0, 2.5, 0.55, S, MOLOZ, 0.27);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) sur(g, s * 5.4, 1.9 - i * 2, s * 5.4, -0.1 - i * 2, 0, 2.6 + i * 0.75, 0.5, i % 2 ? S2 : S, MOLOZ, 0.27);
    sur(g, 5.2, -6.1, -5.2, -6.1, 0, 4.95, 0.5, S2, MOLOZ, 0.27);
    // Ara sur: iç kaleyi ayırır
    sur(g, -5.2, -1.9, 1.2, -1.9, 0.6, 2.9, 0.4, S2, MOLOZ, 0.25);
    sur(g, 1.2, -1.9, 1.2, -6, 0.6, 3.5, 0.4, S2, MOLOZ, 0.25);
    // Altı burç: önde iki yuvarlak, ortada iki, arkada iki köşeli
    yuvarlakBurc(g, -5.4, 0, 2.1, 1.25, 3.1, S, MOLOZ, 0.27);
    yuvarlakBurc(g, 5.4, 0, 2.1, 1.25, 3.1, S, MOLOZ, 0.27);
    burc(g, -5.5, 0, -2, 1.7, 4.4, 1.7, S2, MOLOZ, 0.27);
    burc(g, 5.5, 0, -2, 1.7, 4.4, 1.7, S2, MOLOZ, 0.27);
    burc(g, -5.3, 0, -6, 1.9, 5.8, 1.9, S, MOLOZ, 0.27);
    burc(g, 4.7, 0, -5.6, 2.6, 7, 2.6, S, MOLOZ, 0.3);
    const bg = grupla(g, 4.7, 6.9, -5.6);
    bayrak(bg, 0, 0, 2);
    // Önde kemerli küçük mazgal kapıları (heykelin iki yanı)
    for (const s of [-1, 1]) {
      g.add(koy(IZ.kemerli(0.7, 0.85, 0.12, 0.42, 0.68, '#d5c7a8', TAS), s * 2.7, 0.08, 2.3));
      g.add(koy(IZ.kutu(0.44, 0.66, 0.05, GOLGE, DUZ), s * 2.7, 0.08, 2.28));
    }
    // İç avlu: II. Bayezid mescidi, minare, müze yapısı
    const iy = ic(-2.6, -4);
    g.add(koy(IZ.kutu(2.4, 1.35, 1.9, '#c8b995', TAS), -2.6, iy - 0.2, -4));
    g.add(koy(IZ.piramit(2.8, 0.7, 2.3, '#a9664a', KIREMIT), -2.6, iy + 1.15, -4));
    for (const q of [-0.6, 0.6]) pencere(g, -2.6 + q, iy + 0.35, -3.05, 0.3, 0.5, '#d9ceb4', null, true);
    minare(g, -0.95, iy - 0.1, -4.4, 4.6, 0.2, '#d3c5a4');
    ev(g, 3, ic(3, -2.6), -2.9, 2, 1.4, { alt: '#c8b995', dokuUst: MOLOZ, kat: 1 });
    [[-3.6, 0.5], [2.9, 0.4], [-0.4, -0.9]].forEach(([x, z], i) => selvi(g, x, ic(x, z), z, 0.75 + i * 0.08));
    const av = grupla(g, 0, 0.85, 0);
    [[-1.8, 0.7, 0.8], [1.4, 0.9, 0.8], [4, -0.3, 0.7]].forEach(([x, z, s]) => zeytin(av, x, z, s));
    hasanPasa(g, 0, 4.7);
    [[-3.4, 5, 1.1], [3.4, 5, 1.1], [-6.2, 4.7, 1.2], [6.2, 4.7, 1.2]].forEach(([x, z, s]) => palmiye(g, x, 0.05, z, s));
    [[-1.9, 6.3], [0.6, 6.5], [1.2, 6.4], [3, 6.2], [-4.4, 5.9], [4.7, 3.9]].forEach(([x, z], i) => kisi(g, x, 0.08, z, ['#e9e4d8', '#c94f3d', '#3f6f9a', '#d9a53b'][i % 4]));
    return g;
  }

  // ---------- Foça: Beşkapılar Kalesi, taş evler, balıkçı barınağı ----------
  function foca() {
    const g = new THREE.Group(), S = '#d3bb90', S2 = '#c6ab7f';
    zemin(g, 0, -1.6, 9, 4.6, 0.1, '#bfb08c', PARKE, 13);
    // Kayalık burun üstünde sur
    const burun = (x, z) => 0.95 * (1 - yumusak(4.6, 6.6, Math.hypot(x * 0.92, (z + 2.2) * 1.9))) - 0.02;
    arazi(g, -8, -6, 8, 1.6, 34, 18, burun, (x, z, y, e) => (e > 0.12 ? ['#ab9b7c', 'beton'] : ['#8e8f5e', 'cim']));
    // Beşkapılar: beş kemerli kayıkhane cephesi
    for (let i = 0; i < 5; i++) {
      const x = -4.7 + i * 1.12;
      g.add(koy(IZ.kemerli(1.12, 2.15, 0.75, 0.74, 1.42, i % 2 ? S : S2, TAS), x, 0, 1.3));
      g.add(koy(IZ.kutu(0.78, 1.42, 0.06, '#3f342a', AHSAP), x, 0, 1.12));
      g.add(koy(IZ.kemerli(0.98, 1.6, 0.06, 0.76, 1.44, '#e2cfa8', TAS), x, 0, 1.69));
    }
    g.add(koy(IZ.kutu(5.6, 2.1, 1.1, S2, MOLOZ), -2.46, 0, 0.4));
    const m1 = grupla(g, -2.46, 2.1, 1.5);
    for (let i = 0; i < 12; i++) m1.add(koy(IZ.pahli(0.27, 0.3, 0.24, 0.03, S, TAS), -2.6 + i * 0.473, 0, 0));
    // Basamaklanan surlar ve köşeli burçlar
    burc(g, -5.9, 0, 0.9, 1.5, 3.6, 1.7, S, TAS, 0.27);
    burc(g, 1.15, 0, 0.9, 1.6, 4, 1.7, S, TAS, 0.27);
    sur(g, 1.9, 0.9, 4, 0.7, 0, 2.7, 0.5, S2, MOLOZ, 0.27);
    sur(g, 4, 0.7, 6, 0.1, 0, 2.2, 0.5, S, MOLOZ, 0.27);
    burc(g, 6.3, 0, -0.1, 1.4, 3.1, 1.5, S2, TAS, 0.27, -0.25);
    sur(g, 6.4, -0.7, 5.9, -4.4, 0, 2.2, 0.45, S2, MOLOZ, 0.25);
    sur(g, -6.2, 0.2, -6, -4.4, 0, 2.3, 0.45, S2, MOLOZ, 0.25);
    const bf = grupla(g, 1.15, 3.9, 0.9);
    bayrak(bf, 0, 0, 1.7);
    // Sur içinde Foça'nın taş evleri
    const T = '#cdb58d', y = (x, z) => burun(x, z) - 0.05;
    [[-4.3, -1.9, 1.9, '#5f8fa6'], [-1.9, -2.2, 2, '#7b5a45'], [0.5, -1.8, 1.8, '#5f7f62'], [2.9, -2.1, 2, '#4f7f96'], [-3.2, -4.3, 2, '#5f7f62'], [-0.6, -4.5, 1.9, '#4f7f96'], [1.9, -4.4, 2.1, '#7b5a45'], [4.6, -3.7, 1.8, '#5f8fa6']].forEach(([x, z, w, k], i) =>
      ev(g, x, y(x, z), z, w, 1.6, { alt: i % 3 ? T : '#dac7a3', dokuAlt: TAS, dokuUst: TAS, kepenk: k, kapi: k, cumba: i % 4 === 1 ? '#8a6a4d' : null }));
    const cg = grupla(g, 0, 0.75, 0);
    cam(cg, 4.6, -1.4, 1.25, '#5a6b3c');
    cam(cg, -5.2, -3.2, 1.1, '#5a6b3c');
    // Rıhtım, liman suyu ve tekneler
    g.add(koy(IZ.kutu(15.5, 0.16, 0.85, '#c4b79d', PARKE), 0, 0, 2.25));
    zemin(g, 0, 4.4, 8.6, 1.95, 0.06, '#3d8394', SU, 17);
    [[-5.8, 3.6, 0.2, '#2f6ea5'], [-3.4, 3.9, -0.15, '#b5443a'], [-1.1, 3.5, 0.1, '#3c7a5a'], [1.4, 4, -0.2, '#2f6ea5'], [3.7, 3.6, 0.12, '#c78a2c'], [5.8, 4.2, -0.3, '#b5443a'], [-0.2, 5.4, 0.5, '#3c7a5a']].forEach(([x, z, a, r]) => tekne(g, x, 0.02, z, a, r, false));
    tekne(g, 3, 0.02, 5.3, 0.2, '#2f6ea5', true);
    [[-7.4, 1, 1.2], [7.5, 1.1, 1.2], [3, 1.75, 1]].forEach(([x, z, s]) => palmiye(g, x, 0.08, z, s));
    [[-4.6, 2.3], [-3.9, 2.4], [-1.5, 2.2], [0.8, 2.35], [2.2, 2.3], [4.9, 2.2]].forEach(([x, z], i) => kisi(g, x, 0.16, z, ['#e9e4d8', '#c94f3d', '#3f6f9a', '#d9a53b'][i % 4]));
    return g;
  }

  // Akdeniz foku: karnı üstünde yatar, başı kalkık; önü +x
  function fok(g, x, y, z, ry, s, renk) {
    const p = grupla(g, x, y, z, ry), o = { doku: 'duz', puruz: 0.4 };
    p.scale.setScalar(s);
    const K = [[-1.05, 0.12, 0.05, 0.04], [-0.8, 0.16, 0.13, 0.1], [-0.4, 0.24, 0.25, 0.22], [0.05, 0.3, 0.31, 0.29], [0.42, 0.38, 0.27, 0.29], [0.68, 0.55, 0.19, 0.21], [0.84, 0.7, 0.155, 0.155], [1, 0.76, 0.15, 0.14], [1.13, 0.74, 0.09, 0.08], [1.17, 0.735, 0.01, 0.01]];
    const N = 12, kn = [], dz = [];
    K.forEach(([cx, cy, ry2, rz]) => { for (let i = 0; i < N; i++) { const a = (i / N) * PI * 2; kn.push(cx, cy + Math.sin(a) * ry2, Math.cos(a) * rz); } });
    for (let k = 0; k < K.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + ((i + 1) % N); dz.push(a, b, a + N, b, b + N, a + N); }
    const gv = new THREE.BufferGeometry();
    gv.setAttribute('position', new THREE.Float32BufferAttribute(kn, 3));
    gv.setIndex(dz);
    gv.computeVertexNormals();
    p.add(ag(gv, renk, o));
    for (const k of [-1, 1]) {
      const on = IZ.kure(0.2, renk, o);
      on.scale.set(1.1, 0.2, 0.55);
      on.rotation.set(k * 0.5, -k * 0.7, 0);
      p.add(koy(on, 0.25, 0.1, k * 0.33));
      const arka = IZ.kure(0.16, renk, o);
      arka.scale.set(1.3, 0.22, 0.5);
      arka.rotation.y = k * 0.35;
      p.add(koy(arka, -1.18, 0.12, k * 0.08));
      p.add(koy(IZ.kure(0.026, '#0d0d0f', { doku: 'duz', puruz: 0.15 }), 1.04, 0.82, k * 0.095));
      for (const q of [-0.02, 0.01]) p.add(uzuv([1.13, 0.73 + q, k * 0.05], [1.19, 0.69 + q * 2, k * 0.2], 0.004, 0.003, '#d9d3c4', DUZ));
    }
    p.add(koy(IZ.kure(0.03, '#17161a', DUZ), 1.165, 0.765, 0));
  }

  // ---------- Siren Kayalıkları ----------
  function siren() {
    const g = new THREE.Group();
    // Aşınmış volkanik tüf: sivri, açık renkli kuleler; dalga hizasında koyu bant
    [[0, 0, 1.5, 4.4], [-1.7, 0.4, 1.2, 3.1], [1.6, -0.3, 1.25, 3.5], [-2.9, -0.4, 0.95, 2], [2.9, 0.3, 0.95, 2.3], [0.7, -1.3, 1.1, 2.9], [-0.9, -1.2, 1.1, 3.4], [3.9, -0.2, 0.6, 1.2], [-3.9, 0.3, 0.6, 1.1]].forEach(([x, z, r, h], i) => kaya(g, x, -0.15, z, r, h, ['#d2c0a0', '#c6b08c', '#dccbad'][i % 3], i * 13 + 3));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2; kaya(g, Math.cos(a) * 3.9, -0.12, Math.sin(a) * 1.9, 0.55 + rast(i) * 0.4, 0.35 + rast(i + 9) * 0.45, '#8d7d68', i * 7 + 90); }
    // Foklar için güneşli düz sahanlık
    g.add(koy(IZ.kabarik([[-2.4, -0.5], [0.4, -0.7], [2.5, -0.4], [2.8, 0.5], [1.2, 1.05], [-1.3, 1], [-2.7, 0.5]], 0.42, '#a9977b', { doku: 'beton' }), 0.1, -0.1, 1.9));
    fok(g, -0.9, 0.31, 2.15, -0.45, 0.82, '#5d5750');
    fok(g, 1.25, 0.31, 2.1, -2.5, 0.7, '#77706a');
    fok(g, 0.25, 0.31, 1.65, -1.2, 0.42, '#36322f');
    return g;
  }

  // ---------- Şirince ----------
  function sirince() {
    const g = new THREE.Group();
    const h = (x, z) => {
      const kx = 1 - yumusak(5.4, 9, Math.abs(x) + Math.sin(z * 1.1) * 0.4), kz = 1 - yumusak(-4.6, 3.9, z), ka = yumusak(-8, -5.6, z);
      return 4.9 * kx * kz * ka + Math.sin(x * 1.2 + z * 0.8) * 0.12 * kx * ka * kz - 0.02;
    };
    zemin(g, 0, 2.2, 8.4, 2.9, 0.06, '#8f9562', CIM, 31);
    arazi(g, -9.2, -8.2, 9.2, 4.2, 42, 32, h, (x, z) => { const q = leke(x * 1.1, z * 1.1); return q < 0.4 ? ['#6f7d4a', 'cim'] : q < 0.75 ? ['#85905a', 'cim'] : ['#9a9563', 'cim']; });
    // Taş zemin katlı, beyaz sıvalı evler: hiçbiri ötekinin manzarasını kapatmayacak biçimde sekilenir
    const SIRA = [[3.1, [-5.2, -2.6, 0.1, 2.9, 5.5]], [1.2, [-6.1, -3.6, 1.4, 4.1, 6.4]], [-0.7, [-4.9, -2.3, 0.3, 2.9, 5.4]], [-2.6, [-3.8, -1, 1.7, 4.3]], [-4.4, [-2.5, 2.9]]];
    let i = 0;
    SIRA.forEach(([z, xs]) => xs.forEach((x) => {
      const w = 1.85 + rast(i + 2) * 0.55, d = 1.45, zz = z + (rast(i) - 0.5) * 0.35, taban = Math.min(h(x - w / 2, zz + d / 2), h(x + w / 2, zz + d / 2)) - 0.12;
      const p = ev(g, x, taban, zz, w, d, { alt: '#b7a78a', ust: '#efeae0', kepenk: i % 3 ? '#5b4330' : '#4f6b58', kapi: '#5b4330', sutun: w > 2.1 ? 4 : 3, cati: ['#a9664a', '#b4735a', '#99583f'][i % 3] }, (rast(i + 20) - 0.5) * 0.16);
      p.add(koy(IZ.kutu(w + 0.3, 1.1, d + 0.2, '#a39476', MOLOZ), 0, -1.08, 0)); // yamaçta seki duvarı
      i++;
    }));
    // Aziz Dimitrios Kilisesi (sırtta) ve köy camisinin minaresi
    const ky = h(0.2, -4.6) - 0.1, k = grupla(g, 0.2, ky, -4.7);
    k.add(IZ.kutu(1.5, 1.5, 2.1, '#e2d6bd', SIVA));
    k.add(koy(IZ.besikCati(1.75, 0.6, 2.3, '#a9664a', KIREMIT), 0, 1.5, 0));
    k.add(koy(IZ.besikCati(1.5, 0.5, 2.36, '#e2d6bd', SIVA), 0, 1.48, 0));
    k.add(koy(IZ.kemerli(0.7, 1, 0.1, 0.42, 0.85, '#c9baa0', TAS), 0, 0, 1.08));
    k.add(koy(IZ.kutu(0.44, 0.82, 0.05, '#4d3a2b', AHSAP), 0, 0, 1.05));
    minare(g, -1.1, h(-1.1, 1.3) - 0.2, 1.3, 3.4, 0.14, '#efe9dc');
    const dik = (x, z, f) => { const p = grupla(g, x, h(x, z) - 0.12, z); f(p); };
    [[-7.2, 0], [7.4, -0.9], [-6.2, -2.4], [-0.9, 2.2], [4.3, 2.3], [6, -3.3], [-4.8, -4.4], [-1, -5.6], [4.6, -4.9]].forEach(([x, z], j) => dik(x, z, (p) => (j % 3 ? agac(p, 0, 0, 0.75 + rast(j) * 0.25, '#71803f') : selvi(p, 0, 0, 0, 0.85))));
    [[-6.6, 2.9], [-3.6, 4.2], [1.6, 4.4], [5.7, 4], [7.3, 2.4]].forEach(([x, z], j) => zeytin(g, x, z, 0.85 + (j % 2) * 0.15));
    g.add(koy(IZ.kutu(13, 0.05, 0.7, '#b3a68b', PARKE), 0, 0.05, 4.15));
    [[-2.4, 4.15], [0.4, 4.1], [3.4, 4.2]].forEach(([x, z], j) => kisi(g, x, 0.1, z, ['#e9e4d8', '#c94f3d', '#3f6f9a'][j]));
    return g;
  }

  // ---------- Sığacık Kalesi ve limanı ----------
  function sigacik() {
    const g = new THREE.Group(), S = '#c2b08b', S2 = '#b5a27d';
    zemin(g, 0, -1.2, 8, 5.6, 0.08, '#bdb193', PARKE, 41);
    // Dikdörtgene yakın kaleiçi; surlar alçak, evler suru aşar
    sur(g, -5.6, 1.9, 5.6, 1.9, 0, 1.75, 0.5, S, MOLOZ, 0.25);
    sur(g, 5.7, 1.8, 5.7, -5.6, 0, 1.75, 0.5, S2, MOLOZ, 0.25);
    sur(g, 5.6, -5.7, -5.6, -5.7, 0, 1.75, 0.5, S2, MOLOZ, 0.25);
    sur(g, -5.7, -5.6, -5.7, 1.8, 0, 1.75, 0.5, S, MOLOZ, 0.25);
    yuvarlakBurc(g, -5.7, 0, 1.9, 1, 2.6, S, MOLOZ, 0.25);
    burc(g, 5.7, 0, 1.9, 1.7, 2.9, 1.7, S, TAS, 0.25);
    yuvarlakBurc(g, 5.7, 0, -5.7, 0.9, 2.5, S2, MOLOZ, 0.25);
    burc(g, -5.7, 0, -5.7, 1.5, 2.6, 1.5, S2, TAS, 0.25);
    // Kemerli kale kapısı
    burc(g, -1.5, 0, 2, 0.9, 2.6, 1.1, S, TAS, 0.22);
    burc(g, 0.7, 0, 2, 0.9, 2.6, 1.1, S, TAS, 0.22);
    g.add(koy(IZ.kemerli(1.35, 2.2, 0.75, 0.86, 1.55, '#d4c4a0', TAS), -0.4, 0, 2.05));
    g.add(koy(IZ.kutu(0.9, 1.55, 0.03, GOLGE, DUZ), -0.4, 0, 1.66));
    const bk = grupla(g, 5.7, 2.8, 1.9);
    bayrak(bk, 0, 0, 1.5);
    const R = ['#efe9dc', '#e4d5b4', '#d9c39b', '#e8dfd0', '#c9d3cf'], K = ['#4f7f96', '#7b5a45', '#5f7f62'];
    let i = 0;
    for (const z of [0, -2.2, -4.3]) for (const x of [-4.1, -1.9, 0.5, 2.7, 4.6]) {
      if (i === 7) { i++; continue; } // küçük meydan
      ev(g, x + (rast(i) - 0.5) * 0.3, 0.06, z + (rast(i + 5) - 0.5) * 0.3, 1.55 + rast(i + 3) * 0.3, 1.35, { alt: i % 2 ? '#cbb993' : R[i % 5], dokuAlt: i % 2 ? MOLOZ : SIVA, ust: R[i % 5], kepenk: K[i % 3], kapi: K[(i + 1) % 3], sutun: 2 + (i % 2), cumba: i % 5 === 2 ? K[i % 3] : null }, [0, PI / 2, 0, -PI / 2][i % 4] * (i % 2));
      i++;
    }
    agac(g, 0.4, -2.2, 1, '#6d8449');
    // Rıhtım, iskele ve yelkenliler
    g.add(koy(IZ.kutu(14, 0.16, 1, '#c4b79d', PARKE), 0, 0, 3.2));
    zemin(g, 0, 5.4, 7.8, 1.9, 0.06, '#3a7f94', SU, 43);
    for (const x of [-4.4, 0.4, 5]) g.add(koy(IZ.kutu(0.4, 0.14, 2.5, '#9c8564', AHSAP), x, 0.03, 4.9));
    [[-5.6, 4.6], [-5.5, 5.5], [-3.2, 4.8], [-3.2, 5.7], [-0.9, 4.6], [-0.8, 5.5], [1.7, 4.9], [1.7, 5.8], [3.8, 4.6], [3.8, 5.4], [6.2, 5]].forEach(([x, z], j) => tekne(g, x, 0.02, z, j % 2 ? PI : 0, ['#2f6ea5', '#efe9dc', '#3c5f7a'][j % 3], j % 3 !== 2));
    [[-6.9, 3, 1.1], [6.9, 2.9, 1.1]].forEach(([x, z, s]) => palmiye(g, x, 0.08, z, s));
    [[-2.6, 3.1], [-1.8, 3.3], [0.9, 3.1], [2.9, 3.3], [4.2, 3.1]].forEach(([x, z], j) => kisi(g, x, 0.16, z, ['#e9e4d8', '#c94f3d', '#3f6f9a', '#d9a53b'][j % 4]));
    return g;
  }

  // ---------- Teos: Dionysos Tapınağı ----------
  function teos() {
    const g = new THREE.Group(), W = '#dcd5c5';
    zemin(g, 0, 0, 6.6, 4.8, 0.07, '#8f9a58', CIM, 51);
    // Üç basamaklı krepis; stilobat yer yer eksik
    for (let i = 0; i < 3; i++) g.add(koy(IZ.kutu(8 - i * 0.45, 0.13, 4.7 - i * 0.45, i % 2 ? '#cfc7b4' : '#c2b9a4', MERMER), 0, 0.05 + i * 0.13, 0));
    for (let i = 0; i < 26; i++) g.add(koy(IZ.pahli(0.62, 0.1, 0.5, 0.02, i % 3 ? W : '#c9c0ac', MERMER), -3.2 + (i % 11) * 0.64, 0.44, i < 11 ? 1.6 : i < 22 ? -1.6 : 0.4 - (i % 4) * 0.45));
    // 6 x 11 İon düzeni: çoğu kaide, birkaç gövde ayakta
    for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) {
      if (i > 0 && i < 10 && j > 0 && j < 5) continue;
      const x = -3.3 + i * 0.66, z = 1.65 - j * 0.66, q = rast(i * 5 + j * 3), ayakta = (i < 2 && j === 0) || (i === 0 && j === 1) || (i === 3 && j === 0);
      if (q < 0.22 && !ayakta) continue;
      const h = ayakta ? [2.5, 2.05, 1.6, 1.25][i === 0 ? j : i === 1 ? 2 : 3] : 0.14 + (q > 0.8 ? 0.5 : 0);
      sutun(g, x, 0.52, z, h, 0.19, W, { kirik: true, kenar: 14 });
      if (ayakta) for (let k = 1; k * 0.55 < h; k++) g.add(koy(IZ.torna([[0.188, 0], [0.172, 0.015], [0.188, 0.03]], 14, '#a89f8b', MERMER), x, 0.52 + k * 0.55, z)); // tambur derzleri
    }
    // Hücre (naos) duvarının alt sıraları
    g.add(koy(IZ.kutu(4.2, 0.32, 0.22, '#c7bda8', TAS), 0.3, 0.44, 0.85));
    g.add(koy(IZ.kutu(3.4, 0.55, 0.22, '#c7bda8', TAS), 0.7, 0.44, -0.85));
    g.add(koy(IZ.kutu(0.22, 0.45, 1.9, '#c7bda8', TAS), 2.4, 0.44, 0));
    // Devrilmiş tamburlar
    [[-1.4, 2.9, 0.2], [-0.9, 3, 0.25], [-0.4, 3.1, 0.3], [2.6, 2.9, -0.5]].forEach(([x, z, a]) => { const m = IZ.silindir(0.2, 0.2, 0.42, 14, W, MERMER); m.rotation.set(PI / 2, 0, a + PI / 2); g.add(koy(m, x, 0.27, z)); });
    bloklar(g, 0, 2.95, 4.8, 0.8, 20, 60);
    bloklar(g, 0.5, -3, 4.6, 0.7, 14, 90);
    [[-5.2, -1.8, 1.15], [-4.4, -3.3, 1], [-1.8, -3.9, 1.2], [1.4, -3.9, 1.1], [4.4, -3, 1.25], [5.4, -0.6, 1], [5.2, 2.5, 0.95], [-5.4, 1.9, 0.9]].forEach(([x, z, s]) => zeytin(g, x, z, s));
    kisi(g, -2.3, 0.1, 3.6, '#c94f3d');
    kisi(g, 1.1, 0.1, 3.7, '#3f6f9a');
    return g;
  }

  // ---------- Urla: Klazomenai zeytinyağı işliği, bağlar, iskele ----------
  function urla() {
    const g = new THREE.Group(), DIREK = '#7d5e41';
    zemin(g, 0, -0.6, 8.2, 5.4, 0.07, '#a3a06a', CIM, 61);
    // İşlik: taş su basman, kerpiç duvar, ahşap direkli açık ön cephe, saz/kiremit çatı
    const p = grupla(g, -2.6, 0.06, -1.6);
    p.add(IZ.kutu(6, 0.14, 3.6, '#b8ab8f', TAS));
    p.add(koy(IZ.kutu(5.8, 0.6, 0.3, '#b9aa8a', MOLOZ), 0, 0.1, -1.6));
    p.add(koy(IZ.kutu(5.8, 1.05, 0.26, '#d2b48a', SIVA), 0, 0.7, -1.6));
    for (const s of [-1, 1]) {
      p.add(koy(IZ.kutu(0.3, 0.6, 3.2, '#b9aa8a', MOLOZ), s * 2.8, 0.1, 0));
      p.add(koy(IZ.kutu(0.26, 1.05, s < 0 ? 3.2 : 1.6, '#d2b48a', SIVA), s * 2.8, 0.7, s < 0 ? 0 : -0.8));
    }
    for (let i = 0; i < 6; i++) p.add(koy(IZ.silindir(0.07, 0.085, 1.75, 7, DIREK, AHSAP), -2.6 + i * 1.04, 0.12, 1.6));
    for (const z of [1.6, 0, -1.6]) p.add(koy(IZ.kutu(6.2, 0.13, 0.14, DIREK, AHSAP), 0, 1.8 + (z ? 0 : 0.62), z));
    for (const s of [-1, 1]) {
      const c = IZ.kutu(6.5, 0.09, 2.15, '#b0714f', KIREMIT);
      c.rotation.x = s * 0.36;
      p.add(koy(c, 0, 1.93 + 0.36, s * 0.97));
      for (let i = 0; i < 7; i++) p.add(uzuv([-2.95 + i * 0.98, 1.85, s * 1.75], [-2.95 + i * 0.98, 2.56, 0], 0.035, 0.035, DIREK, AHSAP));
    }
    p.add(koy(IZ.kutu(6.55, 0.1, 0.22, '#a5674a', KIREMIT), 0, 2.62, 0));
    // Kırma taşları: yuvarlak yatakta iki dik silindir taş (Klazomenai'nin yenilikçi değirmeni)
    const d = grupla(p, -1.55, 0.14, 0.75);
    d.add(IZ.torna([[0.72, 0], [0.74, 0.28], [0.62, 0.3], [0.58, 0.2], [0, 0.2]], 20, '#a8a194', TAS));
    d.add(koy(IZ.silindir(0.05, 0.06, 0.95, 7, DIREK, AHSAP), 0, 0.2, 0));
    d.add(uzuv([-0.95, 0.52, 0.12], [0.95, 0.52, -0.12], 0.035, 0.035, DIREK, AHSAP));
    for (const s of [-1, 1]) { const t = IZ.silindir(0.31, 0.31, 0.2, 18, '#8f897d', TAS); t.rotation.z = PI / 2; d.add(koy(t, s * 0.34 + 0.1, 0.52, 0)); }
    // Kollu pres: uzun kaldıraç, ağırlık taşları, sele yığını, kaya oyma dinlendirme havuzları
    const pr = grupla(p, 1.2, 0.14, 0.4);
    pr.add(IZ.silindir(0.4, 0.44, 0.22, 16, '#a8a194', TAS));
    for (let i = 0; i < 5; i++) pr.add(koy(IZ.torna([[0.26, 0], [0.31, 0.035], [0.26, 0.07]], 12, '#8d7146', AHSAP), 0, 0.22 + i * 0.07, 0));
    pr.add(uzuv([0.1, 0.7, -1.7], [-0.05, 0.62, 1.75], 0.075, 0.06, DIREK, AHSAP));
    for (const z of [1.1, 1.45]) { pr.add(uzuv([-0.02, 0.62, z], [-0.02, 0.36, z], 0.012, 0.012, '#c9b98f', DUZ)); pr.add(koy(IZ.pahli(0.26, 0.32, 0.22, 0.05, '#938b7c', TAS), -0.02, 0.06, z)); }
    const kap = [[0.09, 0], [0.17, 0.16], [0.19, 0.34], [0.12, 0.5], [0.07, 0.56], [0.095, 0.62], [0, 0.61]];
    for (let i = 0; i < 11; i++) g.add(koy(IZ.torna(kap, 9, i % 2 ? '#b8714c' : '#c58560', SIVA), -5.3 + (i % 6) * 0.42, 0.1, 0.75 + Math.floor(i / 6) * 0.4));
    for (let i = 0; i < 3; i++) { p.add(koy(IZ.torna([[0.3, 0], [0.32, 0.3], [0.25, 0.32], [0.23, 0.18], [0, 0.18]], 16, '#b5ab98', TAS), 2.2, 0.12, -0.9 + i * 0.75)); p.add(koy(IZ.silindir(0.235, 0.235, 0.02, 14, '#a08a2f', SU), 2.2, 0.34, -0.9 + i * 0.75)); }
    // Urla bağları: telli sıralar
    for (let s = 0; s < 7; s++) {
      const x = 2.4 + s * 0.78;
      g.add(koy(IZ.kutu(0.5, 0.03, 4.6, '#a8835c', SIVA), x, 0.07, -2.4));
      for (let i = 0; i < 7; i++) {
        const z = -4.5 + i * 0.7;
        g.add(koy(IZ.silindir(0.025, 0.03, 0.62, 4, '#7d5e41', AHSAP), x, 0.08, z));
        const m = IZ.kure(0.21, (s + i) % 3 ? '#6f8f45' : '#85a053', { doku: 'yaprak' });
        m.scale.set(0.75, 0.85, 1.5);
        g.add(koy(m, x, 0.52, z));
        if ((s + i) % 2) g.add(koy(IZ.kure(0.06, '#4b2f55', DUZ), x + 0.15, 0.4, z + 0.1));
      }
    }
    // İskele Mahallesi: taş rıhtım, ahşap iskele, sandallar
    g.add(koy(IZ.kutu(13.4, 0.15, 0.7, '#c4b79d', PARKE), 0, 0, 2.55));
    zemin(g, 0.2, 4.5, 7.4, 1.85, 0.06, '#3a8296', SU, 63);
    g.add(koy(IZ.kutu(0.7, 0.06, 2.7, '#9c8564', AHSAP), 1.1, 0.2, 4.1));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) g.add(koy(IZ.silindir(0.045, 0.05, 0.42, 6, '#6b543c', AHSAP), 1.1 + s * 0.33, 0, 3.1 + i * 0.75));
    [[-4.6, 3.8, 0.15, '#2f6ea5'], [-2.3, 4.3, -0.2, '#b5443a'], [2.9, 3.9, 0.3, '#3c7a5a'], [5, 4.3, -0.1, '#2f6ea5']].forEach(([x, z, a, r]) => tekne(g, x, 0.02, z, a, r, false));
    [[-7, -2.5, 1.2], [-6.4, 0.6, 1.1], [-5.4, -4.6, 1.1], [-2.6, -5, 1.2], [0.4, -4.7, 1.1], [0.9, 1.3, 1], [7.2, 0.9, 1]].forEach(([x, z, s]) => zeytin(g, x, z, s));
    [[-3.2, 0.35], [-0.6, 0.6], [1.1, 4.6], [3.4, 2.5], [-1.8, 2.5]].forEach(([x, z], i) => kisi(g, x, i === 2 ? 0.26 : 0.12, z, ['#e9e4d8', '#c94f3d', '#3f6f9a', '#d9a53b'][i % 4]));
    return g;
  }

  // ---------- Birgi: Çakırağa Konağı ve Ulu Cami ----------
  function cakiraga(g, x, z) {
    const p = grupla(g, x, 0.08, z), SV = '#ece3d0', AH = '#7b5a40', KOYU = '#5a4330', W = 6.2, D = 2.5, K = 1.05;
    // Taş zemin kat; üstte iki kat boyunca açık "hayat", iki uçta öne çıkan odalar
    p.add(koy(IZ.kutu(W, K, D, '#b3a181', MOLOZ), 0, 0, -0.4));
    for (const s of [-1, 1]) p.add(koy(IZ.kutu(1.55, K, 1.1, '#c0ae8c', MOLOZ), s * (W / 2 - 0.775), 0, 1.35));
    p.add(koy(IZ.kutu(W, 2 * K, 1.35, SV, SIVA), 0, K, -0.98));
    for (let k = 1; k <= 2; k++) {
      const y = k * K;
      p.add(koy(IZ.kutu(W + 0.1, 0.09, D + 0.1, AH, AHSAP), 0, y - 0.05, -0.4));
      for (const s of [-1, 1]) {
        const o = grupla(p, s * (W / 2 - 0.775), y, 1.05);
        o.add(IZ.kutu(1.65, K, 1.95, SV, SIVA));
        o.add(koy(IZ.kutu(1.75, 0.08, 2.05, AH, AHSAP), 0, -0.04, 0));
        for (let i = 0; i < 4; i++) {
          const px = -0.57 + i * 0.38;
          pencere(o, px, 0.18, 0.975, 0.22, 0.42, '#8a6a4d', null, (i + k + s) % 3 !== 0);
          o.add(koy(IZ.kutu(0.2, 0.14, 0.03, i % 2 ? '#b5483c' : '#3f7f8f', DUZ), px, 0.76, 0.98)); // tepe penceresi: renkli cam
        }
        for (const q of [-0.45, 0.45]) pencere(grupla(o, s * 0.825, 0, 0, s * PI / 2), q, 0.18, 0, 0.22, 0.42, '#8a6a4d', null, q > 0);
        for (const q of [-0.55, 0, 0.55]) o.add(uzuv([q, -0.02, 0.96], [q, -0.3, 0.6], 0.035, 0.035, AH, AHSAP));
      }
      // Hayatın Bursa kemerli ahşap direkleri ve korkuluğu
      const n = 5, gen = W - 3.2;
      for (let i = 0; i < n; i++) p.add(koy(IZ.kemerli(gen / n, K - 0.1, 0.08, gen / n - 0.1, K - 0.24, k > 1 ? '#8a6a4d' : AH, AHSAP), -gen / 2 + ((i + 0.5) * gen) / n, y + 0.03, 0.8));
      p.add(koy(IZ.kutu(gen, 0.05, 0.07, KOYU, AHSAP), 0, y + 0.34, 0.86));
      for (let i = 0; i < 18; i++) p.add(koy(IZ.kutu(0.025, 0.32, 0.025, KOYU, AHSAP), -gen / 2 + ((i + 0.5) * gen) / 18, y + 0.03, 0.86));
      // Arkadaki kalem işi bezemeli duvar ve oda kapıları
      p.add(koy(IZ.kutu(gen, 0.16, 0.02, '#6f8f96', DUZ), 0, y + 0.78, -0.29));
      for (const q of [-0.9, 0, 0.9]) p.add(koy(golgesiz(IZ.kutu(0.34, 0.66, 0.03, q ? KOYU : '#4d6b80', q ? AHSAP : SICAK)), q, y + 0.05, -0.29));
    }
    for (const q of [-0.95, 0, 0.95]) { p.add(koy(IZ.kemerli(0.95, 0.95, 0.12, 0.62, 0.8, '#c9b998', TAS), q, 0, 0.88)); p.add(koy(IZ.kutu(0.64, 0.8, 0.03, GOLGE, DUZ), q, 0, 0.855)); }
    // Çok geniş saçaklı kiremit çatı
    const y = 3 * K;
    p.add(koy(IZ.kutu(W + 1, 0.06, D + 1, AH, AHSAP), 0, y, -0.4));
    p.add(koy(IZ.piramit(W + 1.05, 0.85, D + 1.05, '#a9664a', KIREMIT), 0, y + 0.06, -0.4));
    for (const s of [-1, 1]) {
      p.add(koy(IZ.kutu(2.5, 0.06, 2.8, AH, AHSAP), s * (W / 2 - 0.775), y + 0.005, 1.15));
      p.add(koy(IZ.piramit(2.55, 0.72, 2.9, '#b06f52', KIREMIT), s * (W / 2 - 0.775), y + 0.065, 1.15));
    }
    for (const q of [-1.6, 0.4, 1.9]) p.add(koy(IZ.kutu(0.24, 0.7, 0.24, '#d9cdb4', SIVA), q, y + 0.35, -1));
  }

  function birgi() {
    const g = new THREE.Group(), T = '#9a8f7c';
    zemin(g, 0, 0, 9.4, 5.2, 0.08, '#8f9562', CIM, 71);
    cakiraga(g, -4.2, -0.4);
    // Avlu duvarı ve kapısı
    sur(g, -8.2, 3, -4.9, 3, 0.05, 0.75, 0.2, '#b9a98a', MOLOZ, 0);
    sur(g, -3.5, 3, -0.6, 3, 0.05, 0.75, 0.2, '#b9a98a', MOLOZ, 0);
    // Ulu Cami: koyu moloz taş gövde, tek beşik çatı, mermer kaplı giriş cephesi, köşede aslan heykeli
    const c = grupla(g, 4.5, 0.08, -1);
    c.add(IZ.kutu(5.4, 2.3, 4.4, T, MOLOZ));
    c.add(koy(IZ.kutu(5.46, 0.12, 4.46, '#c9c0ac', TAS), 0, 2.24, 0));
    c.add(koy(IZ.kutu(2.2, 2.32, 0.06, '#cfc7b6', MERMER), 1.62, 0, 2.2));
    const cati = IZ.besikCati(6, 1.15, 5, '#8b9093', KURSUN);
    c.add(koy(cati, 0, 2.36, 0));
    const uc = IZ.besikCati(5.3, 1, 4.42, T, MOLOZ);
    c.add(koy(uc, 0, 2.34, 0));
    // Taçkapı ve önündeki ahşap sundurma
    c.add(koy(IZ.kemerli(1.5, 1.95, 0.16, 0.72, 1.45, '#d8d0be', MERMER), -0.5, 0, 2.28));
    c.add(koy(IZ.kutu(0.76, 1.44, 0.04, '#4d3a2b', AHSAP), -0.5, 0, 2.24));
    for (const s of [-1, 1]) c.add(koy(uzuv([0, 1.5, 0.1], [0, 2.02, 0.85], 0.04, 0.04, '#5a4330', AHSAP), -0.5 + s * 0.85, 0, 2.25));
    const sd = IZ.kutu(2.3, 0.07, 1.25, '#6b5038', AHSAP);
    sd.rotation.x = 0.22;
    c.add(koy(sd, -0.5, 2.1, 2.8));
    for (let i = 0; i < 4; i++) c.add(koy(IZ.kutu(1.9 - i * 0.12, 0.07, 0.9 - i * 0.2, '#cfc7b6', TAS), -0.5, i * 0.06 - 0.06, 2.7 - i * 0.05));
    for (const q of [-2.1, 1.15, 2.1]) { pencere(c, q, 0.4, q > 0 ? 2.24 : 2.2, 0.36, 0.6, '#d8d0be', null, true); pencere(c, q, 1.45, q > 0 ? 2.24 : 2.2, 0.28, 0.42, '#d8d0be', null, true); }
    for (const s of [-1, 1]) { const yan = grupla(c, s * 2.7, 0, 0, s * PI / 2); for (const q of [-1.4, 0, 1.4]) { pencere(yan, q, 0.4, 0, 0.36, 0.6, '#d8d0be', null, true); pencere(yan, q, 1.45, 0, 0.28, 0.42, '#d8d0be', null, true); } }
    aslan(c, 2.75, 0.75, 2.05, 0.42, '#dcd5c5');
    c.add(koy(IZ.kutu(0.34, 0.75, 0.6, '#cfc7b6', MERMER), 2.75, 0, 2));
    // Sırlı tuğla kuşaklı minare
    minare(c, -2.35, 0.2, -1.95, 6.4, 0.26, '#c9a98a');
    for (let i = 0; i < 5; i++) c.add(koy(IZ.torna([[0.262, 0], [0.27, 0.03], [0.262, 0.06]], 12, '#4f9a9a', DUZ), -2.35, 1.9 + i * 0.42, -1.95));
    // Birgi deresi boyunca ulu ağaçlar, komşu evler
    ev(g, -0.1, 0.06, -3.4, 2, 1.5, { alt: '#b3a181', ust: '#ece3d0', kepenk: '#7b5a40' });
    ev(g, -8, 0.06, -2.9, 1.9, 1.5, { alt: '#b3a181', ust: '#e4d5b4', kepenk: '#5f7f62', cumba: '#7b5a40' }, 0.2);
    [[0.2, 1.2, 1.35], [8.3, 1, 1.2], [8.2, -3.2, 1.3], [-7.9, 1.2, 1.1]].forEach(([x, z, s]) => agac(g, x, z, s));
    cam(g, 2.6, 3, 1.5);
    selvi(g, 7.6, 0.06, 3, 1.05);
    selvi(g, -2.2, 0.06, -4, 1.1);
    g.add(koy(IZ.kutu(16.4, 0.05, 0.9, '#a89f8f', PARKE), 0.1, 0.06, 3.9));
    [[-4.2, 3.4], [-1.4, 3.8], [3.6, 2.8], [4.5, 3.7], [6.4, 3.9]].forEach(([x, z], i) => kisi(g, x, 0.12, z, ['#e9e4d8', '#c94f3d', '#3f6f9a', '#d9a53b'][i % 4]));
    return g;
  }

  // ---------- Meryem Ana Evi ----------
  function meryemAna() {
    const g = new THREE.Group(), T = '#b3976f', M = { doku: 'moloz' };
    zemin(g, 0, 0, 5.6, 4.4, 0.08, '#76844d', CIM, 81);
    g.add(koy(IZ.kutu(5.6, 0.05, 1.9, '#c0b397', PARKE), 0, 0.07, 1.95));
    // Haç biçimli küçük taş ev: önde alçak giriş, arkada yüksek ana mekân, sağda yan oda
    const p = grupla(g, 0, 0.08, -0.9);
    const kutle = (x, z, w, h, d) => {
      p.add(koy(IZ.kutu(w, h, d, T, M), x, 0, z));
      p.add(koy(IZ.kutu(w + 0.02, 0.05, d + 0.02, '#a0583f', TUGLA), x, h * 0.62, z)); // tuğla hatıl
      p.add(koy(IZ.kutu(w + 0.14, 0.07, d + 0.14, '#c8b48f', TAS), x, h, z));
      p.add(koy(IZ.kutu(w + 0.04, 0.05, d + 0.04, '#a98f6a', TAS), x, h + 0.07, z));
    };
    kutle(0, 0.4, 2.1, 1.75, 1.5);
    kutle(0, -1, 3, 2.1, 1.7);
    kutle(2.05, -0.75, 1.3, 1.7, 1.5);
    kutle(-1.95, -1, 1, 1.5, 1.3);
    // Ön cephe: ortada kemerli kapı, iki yanda sağır kemerler
    const kemerler = (x, y, z, w, h, ry, ic) => { const k = grupla(p, x, y, z, ry); k.add(IZ.kemerli(w + 0.22, h + 0.16, 0.08, w, h, '#a5613f', TUGLA)); k.add(koy(IZ.kutu(w + 0.02, h - 0.02, 0.03, ic, ic === GOLGE ? DUZ : M), 0, 0, -0.01)); };
    kemerler(0, 0, 1.17, 0.56, 1.18, 0, GOLGE);
    p.add(koy(golgesiz(IZ.kutu(0.3, 0.6, 0.02, '#4d6b80', SICAK)), 0, 0.2, 1.185));
    for (const s of [-1, 1]) { kemerler(s * 0.74, 0.3, 1.16, 0.34, 0.85, 0, '#9c825c'); kemerler(s * 1.06, 0.8, 0.4, 0.26, 0.55, s * PI / 2, GOLGE); }
    kemerler(2.05, 0, 0.01, 0.42, 1, 0, GOLGE);
    kemerler(2.05, 1.1, 0.01, 0.2, 0.36, 0, GOLGE);
    kemerler(-1.25, 1.25, -0.13, 0.24, 0.5, 0, GOLGE);
    kemerler(1.25, 1.3, -0.13, 0.24, 0.5, 0, GOLGE);
    // Bronz Meryem heykeli
    const h = grupla(g, -3.4, 0.08, 1.4, 0.5);
    h.add(IZ.pahli(0.6, 0.5, 0.6, 0.04, '#b5a88f', TAS));
    h.add(koy(IZ.torna([[0.17, 0], [0.16, 0.35], [0.11, 0.62], [0.13, 0.82], [0.06, 0.95], [0.08, 1.04], [0.05, 1.13], [0, 1.15]], 10, '#6d4a35', { doku: 'metal' }), 0, 0.5, 0));
    for (const s of [-1, 1]) h.add(uzuv([s * 0.1, 1.32, 0], [s * 0.26, 1.02, 0.13], 0.04, 0.03, '#6d4a35', { doku: 'metal' }));
    // Dilek duvarı ve şifalı su çeşmeleri
    g.add(koy(IZ.kutu(2.6, 0.95, 0.22, '#a99a7c', MOLOZ), 3.6, 0.07, 1.7, -0.45));
    const dv = grupla(g, 3.6, 0.07, 1.7, -0.45);
    for (let i = 0; i < 60; i++) dv.add(koy(IZ.kutu(0.06, 0.1, 0.03, i % 5 ? '#f1eee6' : ['#c9d8e8', '#eccfd0'][i % 2], DUZ), -1.2 + rast(i) * 2.4, 0.25 + rast(i + 30) * 0.6, 0.12));
    for (let i = 0; i < 9; i++) g.add(koy(IZ.kure(0.2 + rast(i) * 0.08, i % 3 ? '#4f6b3a' : '#66803f', { doku: 'yaprak' }), i < 5 ? -1.6 - i * 0.32 : 1.3 + (i - 5) * 0.34, 0.2, 0.55));
    // Bülbüldağı'nın ulu çınarları
    [[-3.6, -2, 1.7], [-1.6, -3.3, 1.8], [1.4, -3.4, 1.7], [3.7, -2.2, 1.8], [-4.4, 0.5, 1.4], [4.7, 0.1, 1.4]].forEach(([x, z, s], i) => agac(g, x, z, s, i % 2 ? '#5f7d3f' : null));
    [[-0.6, 1.4], [0.3, 1.9], [0.7, 2.2], [-1.5, 2.4], [2.5, 2.3], [1.7, 1.5]].forEach(([x, z], i) => kisi(g, x, 0.12, z, ['#e9e4d8', '#c94f3d', '#3f6f9a', '#d9a53b'][i % 4]));
    return g;
  }

  // ---------- Kızıl Avlu ve Asklepion ----------
  function kizilAvlu() {
    const g = new THREE.Group(), K = '#b57a5c', K2 = '#a56c51', T = '#a3947a';
    zemin(g, 0, 0, 9.2, 5, 0.07, '#a39d70', CIM, 91);
    // Ana yapı: çatısız dev tuğla kütle; üstte yıkık kemerli pencere sırası
    const p = grupla(g, -3, 0.05, -0.8), W = 4, D = 6, H = 4.3;
    const yanDuvar = (x, z, boy, ry, adet, kirik) => {
      const d = grupla(p, x, 0, z, ry);
      d.add(IZ.kutu(boy, 2.5, 0.55, K, TUGLA));
      d.add(koy(IZ.kutu(boy + 0.06, 0.4, 0.62, T, TAS), 0, 0, 0));
      d.add(koy(IZ.kutu(boy + 0.04, 0.09, 0.62, '#c7b594', TAS), 0, 2.42, 0));
      for (let i = 0; i < adet; i++) {
        const h = H - 2.5 - (kirik[i] || 0);
        if (h < 0.35) continue;
        d.add(koy(h > 1.3 ? IZ.kemerli(boy / adet, h, 0.5, (boy / adet) * 0.5, 1.15, i % 2 ? K : K2, TUGLA) : IZ.kutu(boy / adet, h, 0.5, K2, TUGLA), -boy / 2 + ((i + 0.5) * boy) / adet, 2.5, 0));
      }
      for (let i = 0; i < adet; i++) d.add(koy(IZ.kutu(0.16, 0.16, 0.57, GOLGE, DUZ), -boy / 2 + ((i + 0.3) * boy) / adet, 1.7, 0));
      return d;
    };
    yanDuvar(-W / 2, 0, D, PI / 2, 6, [0.2, 0, 0, 0.9, 0.3, 1.2]);
    yanDuvar(W / 2, 0, D, PI / 2, 6, [1.3, 0.4, 0, 0, 0.2, 0]);
    yanDuvar(0, -D / 2, W, 0, 4, [0, 0.3, 0.1, 0]);
    // Ön cephe: dev kapı boşluğu
    for (const s of [-1, 1]) { p.add(koy(IZ.kutu(1.2, s < 0 ? 4.1 : 3.4, 0.6, K, TUGLA), s * 1.45, 0, D / 2)); p.add(koy(IZ.kutu(0.22, 2.9, 0.68, '#cbb996', MERMER), s * 0.8, 0, D / 2)); }
    p.add(koy(IZ.kutu(1.9, 0.35, 0.68, '#cbb996', MERMER), 0, 2.9, D / 2));
    p.add(koy(IZ.kutu(W, 0.1, D, '#a89c84', PARKE), 0, 0.02, 0));
    p.add(koy(IZ.kutu(1.4, 0.7, 1.4, '#b7a98d', TAS), 0, 0.1, -1.9));
    // İki yuvarlak kule: soldaki bugün Kurtuluş Camisi
    [[-6.9, -1.6, true], [0.9, -1.6, false]].forEach(([x, z, cami]) => {
      const k = grupla(g, x, 0.05, z);
      k.add(IZ.torna([[1.42, 0], [1.4, 2.3], [1.5, 2.34], [1.5, 2.46], [1.36, 2.5], [1.36, 3.1], [1.42, 3.14], [1.42, 3.24], [0.4, 3.62], [0, 3.66]], 26, cami ? T : '#a07a5e', cami ? MOLOZ : TUGLA));
      k.add(koy(IZ.kemerli(1.1, 1.9, 0.3, 0.7, 1.6, '#b7a98d', TAS), 0, 0, 1.36));
      k.add(koy(IZ.kutu(0.72, 1.58, 0.05, GOLGE, DUZ), 0, 0, 1.38));
      for (const a of [-1, 1]) k.add(koy(golgesiz(IZ.kutu(0.34, 0.6, 0.06, '#4d6b80', SICAK)), Math.sin(a) * 1.4, 1.4, Math.cos(a) * 1.4, a));
      if (cami) minare(k, 1.5, 0, -0.9, 4.6, 0.17, '#cfc3ab');
    });
    // Avludan kalan Mısır üsluplu taşıyıcı heykel (onarılmış tek örnek)
    const s = grupla(g, -0.2, 0.05, 2.2);
    s.add(IZ.pahli(0.6, 0.3, 0.6, 0.04, '#c9bea8', MERMER));
    s.add(koy(IZ.torna([[0.16, 0], [0.17, 0.6], [0.13, 0.95], [0.2, 1.3], [0.2, 1.42], [0.09, 1.5], [0.13, 1.6], [0.13, 1.78], [0.2, 1.85], [0.18, 2.05], [0, 2.06]], 12, '#ded6c6', MERMER), 0, 0.3, 0));
    bloklar(g, -2.8, 3.4, 3, 0.9, 14, 130);
    // Asklepion: sütunlu galeri, küçük tiyatro, kutsal yolun bir parçası
    const a = grupla(g, 5.6, 0.05, 0), M = '#ddd5c5';
    a.add(koy(IZ.kutu(6, 0.08, 6.6, '#a9a479', CIM), 0, 0, 0));
    for (let i = 0; i < 3; i++) a.add(koy(IZ.kutu(6.2, 0.08, 0.75 - i * 0.16, '#cfc5b0', TAS), 0, 0.02 + i * 0.08, -0.55 - i * 0.05));
    for (let i = 0; i < 10; i++) sutun(a, -2.75 + i * 0.61, 0.26, -0.65, i < 7 ? 1.75 : 0.5 + rast(i) * 0.6, 0.09, M, { kirik: i >= 7 });
    a.add(koy(IZ.kutu(1.45, 0.14, 0.22, M, MERMER), -2.45, 2.01, -0.65));
    basamaklar(a, 0.1, 0.05, -2.3, 0.7, 0.13, 0.085, 11, PI, 20, '#c3baa6', [5], 5);
    a.add(koy(IZ.kabarik([[-0.62, -0.62], [0.62, -0.62], [0.62, 0.3], [-0.62, 0.3]], 0.03, '#d5cbb7', MERMER), 0.1, 0.08, -2.1));
    // Yılan kabartmalı sütun ve kutsal kaynak havuzu
    sutun(a, -1.7, 0.08, 1.2, 0.75, 0.16, '#efe9dc', { kirik: true, kenar: 14 });
    a.add(koy(IZ.torna([[0.55, 0], [0.55, 0.26], [0.42, 0.28], [0.4, 0.12], [0, 0.12]], 18, '#b7ad98', TAS), 0.4, 0.08, 1.4));
    a.add(koy(IZ.silindir(0.41, 0.41, 0.02, 16, '#4f8f98', SU), 0.4, 0.26, 1.4));
    for (let i = 0; i < 6; i++) for (const q of [-1, 1]) if ((i + q) % 3) sutun(a, -2.4 + i * 0.8, 0.05, 2.75 + q * 0.42, 0.35 + rast(i + q) * 0.8, 0.075, M, { kirik: true });
    a.add(koy(IZ.kutu(5.6, 0.05, 0.62, '#d3cab7', PARKE), -0.3, 0.06, 2.75));
    [[8.8, -2.6, 1.1], [8.6, 1.9, 1], [2.3, 3.6, 0.95], [-8.4, 1.6, 1.1]].forEach(([x, z, q]) => zeytin(g, x, z, q));
    selvi(g, 2.7, 0.05, -3.5, 1.1);
    selvi(g, 8, 0.05, -4, 1);
    [[-3.2, 3], [-1.2, 2.6], [4.4, 2.7], [6.3, 1.9], [5.2, 0.4]].forEach(([x, z], i) => kisi(g, x, 0.12, z, ['#e9e4d8', '#c94f3d', '#3f6f9a', '#d9a53b'][i % 4]));
    return g;
  }

  // ---------- Çandarlı Kalesi ----------
  function candarli() {
    const g = new THREE.Group(), S = '#a8906b', S2 = '#9b8462';
    zemin(g, 0, 0.3, 7, 6, 0.07, '#92955c', CIM, 101);
    // Eğimli taş etek (şiv) üstünde kare plan; beş burcun ortadaki ikisi kule gibi yükselir
    const etek = new THREE.CylinderGeometry(3.55 * 1.4142, 4.35 * 1.4142, 1, 4, 1, false).rotateY(PI / 4).toNonIndexed();
    etek.scale(1.12, 1, 0.92);
    etek.computeVertexNormals();
    g.add(koy(ag(etek, S2, MOLOZ), 0, 0.5, -0.4));
    const y = 0.95, A = 3.6, B = 2.9, z0 = -0.4, h = 2.15;
    sur(g, -A, z0 + B, A, z0 + B, y, h, 0.45, S, TAS, 0.24);
    sur(g, A, z0 + B, A, z0 - B, y, h, 0.45, S2, TAS, 0.24);
    sur(g, A, z0 - B, -A, z0 - B, y, h, 0.45, S2, TAS, 0.24);
    sur(g, -A, z0 - B, -A, z0 + B, y, h, 0.45, S, TAS, 0.24);
    burc(g, -A, y - 0.4, z0 + B, 1.35, 4.1, 1.35, S, TAS, 0.23);
    burc(g, A, y - 0.4, z0 + B, 1.35, 3.8, 1.35, S, TAS, 0.23);
    burc(g, A, y - 0.4, z0 - B, 1.35, 3.8, 1.35, S2, TAS, 0.23);
    burc(g, -A, y - 0.4, z0 - B, 1.35, 3.9, 1.35, S2, TAS, 0.23);
    burc(g, 0.5, y - 0.4, z0 + B - 0.15, 1.75, 5.7, 1.75, S, TAS, 0.26); // giriş üstündeki baş kule
    burc(g, 1.2, y - 0.4, z0 - B + 0.7, 1.6, 4.9, 1.6, S2, TAS, 0.25);
    // Kapı, tuğla kuşaklı pencereler
    g.add(koy(IZ.kemerli(1, 1.5, 0.12, 0.6, 1.15, '#bda888', TAS), -1.2, y, z0 + B + 0.25));
    g.add(koy(IZ.kutu(0.62, 1.15, 0.05, '#3f2f22', AHSAP), -1.2, y, z0 + B + 0.22));
    for (const q of [2.6, 3.7]) { g.add(koy(IZ.kemerli(0.5, 0.62, 0.08, 0.26, 0.48, '#a5613f', TUGLA), 0.5, y + q, z0 + B + 0.74)); g.add(koy(golgesiz(IZ.kutu(0.28, 0.46, 0.04, '#4d6b80', SICAK)), 0.5, y + q, z0 + B + 0.73)); }
    for (let i = 0; i < 9; i++) g.add(koy(IZ.kutu(1.1, 0.11, 0.32, '#b7a587', TAS), -1.2, 0.02, z0 + B + 2.75 - i * 0.27).translateY(i * 0.105));
    g.add(koy(IZ.kutu(6.8, 0.05, 5.4, '#b3a588', PARKE), 0, y, z0));
    const bc = grupla(g, 0.5, y + 5.2, z0 + B - 0.15);
    bayrak(bc, 0, 0, 1.8);
    [[-5.7, 2.6, 1.1], [5.9, 2.4, 1.1], [-5.9, -3, 1]].forEach(([x, z, s]) => palmiye(g, x, 0.05, z, s));
    [[5.7, -3.2, 1.1], [-5.8, 0, 0.9]].forEach(([x, z, s]) => zeytin(g, x, z, s));
    [[-1.4, 5.3], [0.8, 5.1], [2.3, 4.6], [-3.4, 4.9]].forEach(([x, z], i) => kisi(g, x, 0.08, z, ['#e9e4d8', '#c94f3d', '#3f6f9a', '#d9a53b'][i]));
    return g;
  }

  // ---------- Bozdağ: karlı doruk ----------
  function bozdag() {
    const g = new THREE.Group();
    // Doğu-batı uzanan sırt; doruklar ve kuzey-güney inen kaburgalar
    const DORUK = [[-0.8, -0.8, 5.6, 3.7], [2.5, -1, 5, 3.4], [-4.1, -0.9, 4.6, 3.2], [5.3, -0.6, 3.6, 2.7], [-6.6, -0.4, 3, 2.3]];
    const h = (x, z) => {
      let y = 0;
      DORUK.forEach(([cx, cz, b, r]) => { const d = Math.hypot((x - cx) * 0.9, (z - cz) * 1.15) / r; y = Math.max(y, b * Math.exp(-d * d * 0.7)); });
      const kenar = 1 - yumusak(0.7, 1, Math.hypot(x / 9.6, z / 6.6));
      const kaburga = Math.abs(Math.sin(x * 1.5 + Math.sin(z * 0.9) * 0.9)) * 0.5 + leke(x * 2.1, z * 2.1) * 0.35 + leke(x * 4.7, z * 4.7) * 0.18;
      return Math.max(0, y - kaburga * Math.min(1, y * 0.4)) * kenar - 0.02;
    };
    arazi(g, -9.6, -6.6, 9.6, 6.6, 84, 58, h, (x, z, y, e) => {
      const sinir = 2.75 + (leke(x * 1.9, z * 1.9) - 0.5) * 1.5 + (leke(x * 5, z * 5) - 0.5) * 0.8 + e * 0.7;
      if (y > sinir) return ['#f2f5f8', 'siva'];
      if (y > 1.75 + leke(x, z) * 0.7) return leke(x * 2.4, z * 2.4) < 0.5 ? ['#8a857c', 'beton'] : ['#79756b', 'beton'];
      return leke(x * 0.8, z * 0.8) < 0.5 ? ['#66734a', 'cim'] : ['#76824f', 'cim'];
    });
    // Karaçam kuşağı
    for (let i = 0; i < 46; i++) {
      const a = rast(i) * PI * 2, k = 0.5 + rast(i + 60) * 0.42, x = Math.cos(a) * 9 * k, z = Math.sin(a) * 5.9 * k, y = h(x, z);
      if (y < 0.12 || y > 2.1) continue;
      cam(grupla(g, x, y - 0.14, z), 0, 0, 0.5 + rast(i + 20) * 0.35);
    }
    // Kayak evi ve telesiyej direkleri
    const ey = h(1.4, 3.6);
    ev(g, 1.4, ey - 0.06, 3.6, 1.7, 1.2, { alt: '#a99b80', ust: '#8a6a4d', dokuUst: AHSAP, cati: '#8d4f3c' });
    let once = null;
    for (let i = 0; i < 5; i++) {
      const x = 2.9 - i * 0.55, z = 3.3 - i * 0.85, y = h(x, z);
      g.add(koy(IZ.silindir(0.03, 0.045, 0.85, 6, '#5a6468', { doku: 'metal' }), x, y - 0.05, z));
      g.add(koy(IZ.kutu(0.5, 0.05, 0.05, '#5a6468', { doku: 'metal' }), x, y + 0.78, z));
      const u = [x, y + 0.8, z];
      if (once) for (const s of [-1, 1]) g.add(uzuv([once[0] + s * 0.22, once[1], once[2]], [u[0] + s * 0.22, u[1], u[2]], 0.008, 0.008, '#2f3336', DUZ));
      once = u;
    }
    return g;
  }

  // ---------- Klaros: Apollon Tapınağı ve bilicilik merkezi ----------
  function claros() {
    const g = new THREE.Group(), W = '#d9d2c2';
    zemin(g, 0, 0, 6.8, 5, 0.07, '#8b9558', CIM, 111);
    // Beş basamaklı krepis, 6 x 11 Dor düzeni; çoğu sütun kaidesinde yıkık
    for (let i = 0; i < 5; i++) g.add(koy(IZ.kutu(7.6 - i * 0.32, 0.12, 4.5 - i * 0.32, i % 2 ? '#cdc5b2' : '#c0b7a2', MERMER), -0.6, 0.05 + i * 0.12, -0.7));
    for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) {
      if (i > 0 && i < 10 && j > 0 && j < 5) continue;
      const x = -3.5 + i * 0.58, z = 0.65 - j * 0.54, tam = i > 7 && j === 5, q = rast(i * 7 + j);
      if (q < 0.25 && !tam) continue;
      sutun(g, x, 0.65, z, tam ? 2.3 : 0.16 + (q > 0.7 ? q * 0.6 : 0), 0.17, W, { bas: 'dor', kirik: !tam, kenar: 14 });
    }
    sacaklik(g, 1.72, 2.95, -2.05, 1.5, 0.36, 0.36, W);
    // Kutsal suyun bulunduğu yer altı odası: kemerli iniş ve su
    g.add(koy(IZ.kutu(2.6, 0.03, 1.3, '#4f8f98', SU), -0.9, 0.655, -0.75));
    for (let i = 0; i < 4; i++) g.add(koy(IZ.kemerli(0.2, 0.62, 1.4, 0.06, 0.2, '#c7bda8', TAS), -1.9 + i * 0.66, 0.65, -0.75));
    for (const s of [-1, 1]) g.add(koy(IZ.kutu(2.9, 0.4, 0.18, '#c7bda8', TAS), -0.9, 0.65, -0.75 + s * 0.78));
    // Dev kült heykellerinin parçaları: oturan Apollon'un gövdesi, ayakta Artemis
    const ap = grupla(g, -3.05, 0.65, -0.7, PI / 2);
    ap.add(IZ.pahli(1.05, 0.7, 0.9, 0.05, '#cfc7b4', MERMER));
    ap.add(koy(IZ.torna([[0.36, 0], [0.33, 0.35], [0.42, 0.8], [0.3, 1.02], [0.12, 1.1], [0, 1.1]], 12, '#ece6d9', MERMER), 0, 0.7, -0.1));
    for (const s of [-1, 1]) ap.add(uzuv([s * 0.2, 0.85, 0.1], [s * 0.22, 0.8, 0.62], 0.17, 0.13, '#ece6d9', MERMER));
    // Hekatomb: yüz kurbanlık hayvanın bağlandığı sıra sıra halkalı bloklar
    for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) {
      const x = 3.6 + i * 0.62, z = -2.4 + j * 0.44;
      g.add(koy(IZ.pahli(0.34, 0.2, 0.26, 0.03, j % 2 ? '#c5bca8' : '#b7ad98', MERMER), x, 0.07, z));
      g.add(koy(IZ.kutu(0.09, 0.05, 0.03, '#5d5348', DUZ), x, 0.27, z));
    }
    // Sunak ve kutsal yol
    g.add(koy(IZ.kutu(1.3, 0.5, 2.2, '#c9c0ac', TAS), 2.9, 0.06, 2.6));
    g.add(koy(IZ.kutu(7, 0.05, 0.6, '#d3cab7', PARKE), -1.6, 0.06, 2.9));
    for (let i = 0; i < 6; i++) sutun(g, -4.6 + i * 1.05, 0.08, 3.4, 0.35 + rast(i + 7) * 0.7, 0.1, W, { kirik: true });
    bloklar(g, -1, 2.15, 4, 0.5, 14, 210);
    [[-5.6, -2.6, 1.1], [-3.6, -3.8, 1.1], [0.2, -4.1, 1.2], [3.4, -4, 1], [5.9, 2.4, 1], [-5.9, 1.4, 0.9]].forEach(([x, z, q]) => zeytin(g, x, z, q));
    kisi(g, -2.6, 0.12, 2.9, '#c94f3d');
    kisi(g, 0.7, 0.12, 3, '#3f6f9a');
    return g;
  }

  // ---------- Menemen: Kubilay Anıtı ----------
  function kubilay() {
    const g = new THREE.Group(), G = '#86685e', G2 = '#795c53', B = '#4a4a3e', BR = { doku: 'metal' };
    const tepe = (x, z) => 1.1 * (1 - yumusak(3, 6.2, Math.hypot(x, (z + 0.3) * 1.15))) - 0.02;
    arazi(g, -6.4, -5.8, 6.4, 5.6, 26, 24, tepe, (x, z) => (leke(x, z) < 0.5 ? ['#6f7f4a', 'cim'] : ['#7f8a55', 'cim']));
    // Üç basamaklı mermer set ve üstünde kademeli granit kütle
    for (let i = 0; i < 3; i++) g.add(koy(IZ.kutu(4.6 - i * 0.55, 0.15, 3.9 - i * 0.55, i % 2 ? '#cfc8ba' : '#ded8cb', MERMER), 0, 1.02 + i * 0.15, 0));
    const p = grupla(g, 0, 1.47, -0.25);
    // Yukarı daralan dört köşe kütle: [en, derinlik, yükseklik, üst oran]
    const kesik = (x, y, z, w, d, h, oran, renk) => {
      const geo = new THREE.CylinderGeometry(0.7071 * oran, 0.7071, h, 4, 1, false).rotateY(PI / 4).toNonIndexed();
      geo.scale(w, 1, d);
      geo.computeVertexNormals();
      p.add(koy(ag(geo, renk, TAS), x, y + h / 2, z));
    };
    kesik(0, 0, 0, 2.9, 2.2, 0.85, 0.9, G2);
    p.add(koy(IZ.kutu(2.66, 0.08, 2.02, G, TAS), 0, 0.85, 0));
    for (const s of [-1, 1]) kesik(s * 0.56, 0.9, 0, 0.78, 1.25, 3.1, 0.7, G2);
    kesik(0, 0.9, 0, 1.1, 1.05, 4.6, 0.66, G);
    kesik(0, 5.5, 0, 0.6, 0.62, 0.7, 0.72, G2);
    // Mermer kaide üstünde mızraklı genç (tunç)
    p.add(koy(IZ.pahli(0.72, 1.15, 0.5, 0.03, '#d8d1c3', MERMER), 0, 0.9, 0.78));
    for (let i = 0; i < 5; i++) p.add(koy(IZ.kutu(0.5, 0.03, 0.02, '#7a7264', DUZ), 0, 1.2 + i * 0.14, 1.03));
    const h = grupla(p, 0, 2.05, 0.8);
    for (const s of [-1, 1]) { h.add(uzuv([s * 0.09, 0.62, 0], [s * 0.12, 0.3, s * 0.04], 0.085, 0.06, B, BR)); h.add(uzuv([s * 0.12, 0.3, s * 0.04], [s * 0.13, 0.03, s * 0.05], 0.06, 0.042, B, BR)); h.add(koy(IZ.kutu(0.09, 0.05, 0.18, B, BR), s * 0.13, 0, s * 0.05 + 0.04)); }
    h.add(koy(IZ.torna([[0.13, 0.56], [0.125, 0.72], [0.18, 1.02], [0.17, 1.12], [0.055, 1.17], [0.05, 1.24]], 10, B, BR), 0, 0, 0));
    h.add(koy(IZ.kure(0.095, B, BR), 0, 1.33, 0.01));
    h.add(uzuv([-0.18, 1.08, 0], [-0.34, 1.0, 0.12], 0.05, 0.045, B, BR));
    h.add(uzuv([-0.34, 1.0, 0.12], [-0.33, 1.3, 0.16], 0.042, 0.036, B, BR));
    h.add(uzuv([0.18, 1.08, 0], [0.25, 0.8, 0.05], 0.05, 0.042, B, BR));
    h.add(uzuv([0.25, 0.8, 0.05], [0.22, 0.56, 0.12], 0.042, 0.034, B, BR));
    h.add(uzuv([-0.33, 0, 0.17], [-0.33, 1.95, 0.17], 0.016, 0.014, B, BR));
    h.add(koy(IZ.koni(0.04, 0.16, 5, B, BR), -0.33, 1.94, 0.17));
    // Tören yolu, selviler, bayraklar
    for (let i = 0; i < 9; i++) g.add(koy(IZ.kutu(1.9, 0.14, 0.42, i % 2 ? '#d5cebf' : '#c8c0b0', TAS), 0, 0.02 + (8 - i) * 0.115, 2.15 + i * 0.4));
    const by = grupla(g, 0, 1, 0);
    bayrak(by, -2.9, 0.6, 2.7);
    bayrak(by, 2.5, 0.6, 2.7);
    [[-3.3, -1.6], [-2.2, -2.7], [0, -3], [2.2, -2.7], [3.3, -1.6]].forEach(([x, z], i) => selvi(g, x, Math.max(0, tepe(x, z)) - 0.05, z, 0.9 + (i % 2) * 0.12));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.add(koy(IZ.kure(0.16, '#a8383c', { doku: 'yaprak' }), s * 1.25, Math.max(0.1, tepe(s * 1.25, 2.4 + i * 0.8)) + 0.05, 2.4 + i * 0.8));
    [[-0.5, 3], [0.6, 3.6], [-1.7, 5]].forEach(([x, z], i) => kisi(g, x, [0.85, 0.65, 0.06][i], z, ['#e9e4d8', '#c94f3d', '#3f6f9a'][i]));
    return g;
  }

  // ---------- Kemalpaşa: Karabel kaya kabartması ----------
  function karabel() {
    const g = new THREE.Group(), K = '#a49c8c';
    const h = (x, z) => (3.4 * (1 - yumusak(2.2, 5.2, Math.abs(x) + leke(z * 2, x) * 0.5)) * (1 - yumusak(-1.2, 0.9, z)) * yumusak(-5, -3.4, z)) + leke(x * 1.5, z * 1.5) * 0.25 * (1 - yumusak(3, 5.2, Math.hypot(x, z + 1))) - 0.03;
    arazi(g, -6, -5.2, 6, 4, 34, 26, h, (x, z, y, e) => (e > 0.35 ? ['#9b927f', 'beton'] : leke(x, z) < 0.5 ? ['#66734a', 'cim'] : ['#78824f', 'cim']));
    // Beşgen çerçeveli niş içinde savaşçı: sağa yürür, sağ elinde yay, sol elinde mızrak
    const p = grupla(g, 0, 0.5, 0.35);
    p.rotation.x = -0.1;
    p.add(koy(IZ.kabarik([[-1.9, -1.2], [1.8, -1.2], [2, 0.1], [0.9, 0.3], [-1.2, 0.28], [-2, 0]], 3.4, K, { doku: 'beton' }), 0, -0.5, -0.2));
    const nis = new THREE.Shape([[-0.85, 0], [0.85, 0], [0.78, 1.7], [0, 2.4], [-0.78, 1.7]].map((q) => new THREE.Vector2(q[0], q[1])));
    p.add(koy(ag(new THREE.ShapeGeometry(nis), '#7d7566', { doku: 'beton' }), 0, 0.05, 0.12));
    const R = '#b9b09d', o = { doku: 'beton' }, z = 0.14;
    p.add(uzuv([0.02, 0.98, z], [0.3, 0.12, z], 0.1, 0.065, R, o));
    p.add(uzuv([-0.04, 0.98, z], [-0.3, 0.12, z], 0.1, 0.065, R, o));
    for (const x of [0.36, -0.24]) p.add(koy(IZ.kutu(0.24, 0.07, 0.08, R, o), x, 0.08, z));
    const gv = IZ.torna([[0.2, 0], [0.13, 0.28], [0.24, 0.62], [0.08, 0.72]], 10, R, o);
    gv.scale.z = 0.4;
    p.add(koy(gv, 0, 0.85, z));
    p.add(koy(IZ.kure(0.12, R, o), 0.03, 1.68, z));
    p.add(koy(IZ.koni(0.12, 0.42, 8, R, o), 0, 1.76, z)); // sivri külah
    p.add(uzuv([0.2, 1.45, z], [0.5, 1.3, z], 0.055, 0.045, R, o));
    p.add(uzuv([-0.2, 1.45, z], [-0.46, 1.32, z], 0.055, 0.045, R, o));
    p.add(uzuv([0.52, 0.1, z], [0.52, 1.95, z], 0.022, 0.018, R, o));
    p.add(IZ.boru([[-0.4, 1.75, z], [-0.62, 1.45, z], [-0.62, 1.1, z], [-0.42, 0.85, z]], 0.025, R, o));
    for (let i = 0; i < 6; i++) p.add(koy(IZ.kutu(0.09, 0.1, 0.03, '#a89f8c', o), 0.27 + (i % 2) * 0.14, 1.55 + Math.floor(i / 2) * 0.14, 0.13));
    // Seyir yolu ve çam ormanı
    g.add(koy(IZ.kutu(5, 0.05, 0.7, '#b3a68b', PARKE), 0, 0.04, 2.3));
    [[-3.6, 0.7, 1], [-4.6, -0.8, 1.1], [3.7, 0.5, 1.05], [4.7, -1.1, 1], [-3.2, 3, 0.8], [3.6, 2.9, 0.85], [5.1, 1, 0.8]].forEach(([x, zz, q]) => cam(grupla(g, x, Math.max(0, h(x, zz)) - 0.12, zz), 0, 0, q));
    kisi(g, -0.7, 0.09, 2.3, '#c94f3d');
    kisi(g, 0.9, 0.09, 2.4, '#e9e4d8');
    return g;
  }

  // ---------- Kınık: altı kemerli su kemeri ----------
  function kinik() {
    const g = new THREE.Group(), S = '#b3a182';
    zemin(g, 0, 0.2, 6, 3.4, 0.07, '#8f9a58', CIM, 131);
    zemin(g, 0, 0.7, 5.4, 0.75, 0.085, '#5d8f8c', SU, 132);
    for (let i = 0; i < 6; i++) {
      g.add(koy(IZ.kemerli(1.4, 2.5, 0.7, 0.92, 2, i % 2 ? S : '#a99776', MOLOZ), -3.5 + i * 1.4, 0, -0.3));
      g.add(koy(IZ.kemerli(1.12, 2.16, 0.05, 0.93, 2.01, '#a5705a', TUGLA), -3.5 + i * 1.4, 0, 0.07));
    }
    g.add(koy(IZ.kutu(8.7, 0.1, 0.82, '#c4b594', TAS), 0, 2.5, -0.3));
    g.add(koy(IZ.kutu(8.6, 0.24, 0.5, S, MOLOZ), 0, 2.6, -0.3));
    for (let i = 0; i < 7; i++) g.add(koy(IZ.kutu(0.42, 0.5, 1, '#c4b594', TAS), -4.2 + i * 1.4, 0, -0.3));
    [[-4.8, 1.9, 1], [4.6, 1.8, 1.1], [-2.4, -2.2, 1.2], [1.8, -2.4, 1.1], [4.9, -1.8, 1]].forEach(([x, z, q]) => agac(g, x, z, q));
    kisi(g, -0.6, 0.08, 2.1, '#c94f3d');
    kisi(g, 1.4, 0.08, 2.3, '#e9e4d8');
    return g;
  }

  // ---------- Beydağ Barajı ----------
  function beydag() {
    const g = new THREE.Group();
    // Vadiyi kapatan kaya dolgu set; arkasında göl, iki yanda yamaçlar
    const h = (x, z) => Math.max((2.2 + leke(x, z) * 0.6) * yumusak(2.5, 5, Math.abs(x) + Math.sin(z) * 0.3) * (1 - yumusak(5.6, 7, Math.abs(x))) * (1 - yumusak(3, 4.6, Math.abs(z))), (1.7 + leke(x * 1.3, z) * 0.7) * yumusak(2.5, 3.5, -z) * (1 - yumusak(3.6, 4.7, -z)) * (1 - yumusak(5.4, 7, Math.abs(x)))) - 0.02;
    arazi(g, -7.2, -4.8, 7.2, 4.8, 36, 26, h, (x, z) => (leke(x, z) < 0.5 ? ['#6f7d4a', 'cim'] : ['#858b58', 'cim']));
    g.add(koy(IZ.kabarik([[-4.3, -3.4], [4.3, -3.4], [4.1, 0.2], [-4.1, 0.2]], 1.35, '#3f8794', SU), 0, 0, 0));
    const set = new THREE.Shape([[-1.9, 0], [1.4, 0], [0.22, 1.75], [-0.22, 1.75]].map((q) => new THREE.Vector2(q[0], q[1])));
    const geo = new THREE.ExtrudeGeometry(set, { depth: 9.4, bevelEnabled: false });
    geo.rotateY(-PI / 2);
    geo.translate(4.7, 0, 0.6);
    g.add(ag(geo, '#a59b88', MOLOZ));
    g.add(koy(IZ.kutu(9.4, 0.06, 0.42, '#6e6f6d', { doku: 'asfalt' }), 0, 1.75, 0.6));
    for (const s of [-1, 1]) g.add(koy(IZ.kutu(9.4, 0.1, 0.03, '#d9d6cd', DUZ), 0, 1.8, 0.6 + s * 0.2));
    // Dolusavak ve su alma kulesi
    for (let i = 0; i < 8; i++) g.add(koy(IZ.kutu(0.9, 0.2, 0.5, i % 2 ? '#c9c5ba' : '#bdb8ab', { doku: 'beton' }), 3.4, 1.42 - i * 0.2, 0.9 + i * 0.3));
    g.add(koy(IZ.silindir(0.24, 0.28, 2.1, 12, '#c9c5ba', { doku: 'beton' }), -1.6, 0, -1.4));
    g.add(koy(IZ.kutu(0.7, 0.3, 0.7, '#dcd8cd', { doku: 'beton' }), -1.6, 2.05, -1.4));
    zemin(g, 0, 3.2, 3.6, 0.35, 0.06, '#4f8f98', SU, 141);
    [[-2.6, 3.9, 0.8], [-1.2, 2.5, 0.7], [1.2, 3.9, 0.8], [2.4, 2.6, 0.7]].forEach(([x, z, q]) => zeytin(g, x, z, q));
    return g;
  }

  // Balık gözü haritada uzak ilçeler sıkışır: modeller komşularına değmeyecek ölçüde küçültülür
  const kucult = (kur, s) => () => {
    const g = new THREE.Group(), ic = kur();
    ic.scale.setScalar(s);
    g.add(ic);
    return g;
  };

  Object.assign((IZ.yapilar = IZ.yapilar || {}), {
    'efes': kucult(efes, 0.62),
    'bergama-akropol': kucult(bergama, 0.62),
    'alacati': kucult(alacati, 0.5),
    'cesme-kalesi': kucult(cesmeKalesi, 0.5),
    'foca': kucult(foca, 0.52),
    'siren-kayaliklari': kucult(siren, 0.6),
    'sirince': kucult(sirince, 0.62),
    'sigacik-kalesi': kucult(sigacik, 0.52),
    'teos': kucult(teos, 0.55),
    'urla-klazomenai': kucult(urla, 0.56),
    'birgi': kucult(birgi, 0.62),
    'meryem-ana': kucult(meryemAna, 0.58),
    'kizil-avlu': kucult(kizilAvlu, 0.54),
    'candarli-kalesi': kucult(candarli, 0.62),
    'claros': kucult(claros, 0.6),
    'kubilay-aniti': kucult(kubilay, 0.72),
    'karabel': kucult(karabel, 0.75),
    'kinik-su-kemeri': kucult(kinik, 0.72),
    'beydag-baraji': kucult(beydag, 0.66),
    'bozdag': bozdag
  });

  // Coğrafya betiğinin konum listesinde olmayan yerlerin gerçek enlem ve boylamı (kart bağlantıları ve günün bilmecesi)
  if (IZ.COG && IZ.COG.gercek) Object.assign(IZ.COG.gercek, {
    'kubilay-aniti': [38.6008, 27.0703], 'karabel': [38.3706, 27.456], 'kyme': [38.7591, 26.9365], 'metropolis': [38.1261, 27.3244],
    'bayindir': [38.2192, 27.6481], 'kinik-su-kemeri': [39.0876, 27.3805], 'guzelbahce': [38.37, 26.8881], 'kiraz': [38.2306, 28.2044],
    'beydag-baraji': [38.1052, 28.2144], 'tire-pazari': [38.0896, 27.7319]
  });
})();
