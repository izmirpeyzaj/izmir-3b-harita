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

  const PANTOLON = ['#2f3a4c', '#463d36', '#33373c', '#6e6152', '#56627a'];
  const SAC = ['#231b16', '#40291c', '#32251e', '#77563a', '#9b958d'];
  const TEN = ['#d8b08c', '#c99c76', '#e2bf9e'];
  // Yürüyen insan: 0,5 birim boy, baş boyun yaklaşık yedide biri
  function kisi(g, x, y, z, renk) {
    const t = (k) => tohum(x, z, k), o = { doku: 'duz' }, k = new THREE.Group();
    const alt = PANTOLON[Math.floor(t(1) * 5)], ten = TEN[Math.floor(t(2) * 3)], adim = 0.12 + t(3) * 0.22;
    for (const s of [-1, 1]) {
      const bacak = ag(new THREE.CylinderGeometry(0.028, 0.018, 0.25, 4, 1, true), alt, o);
      bacak.rotation.x = s * adim;
      k.add(koy(bacak, s * 0.026, 0.125, -s * adim * 0.12));
      const kol = ag(new THREE.CylinderGeometry(0.017, 0.012, 0.19, 4, 1, true), renk, o);
      kol.rotation.set(-s * adim * 1.1, 0, s * 0.12);
      k.add(koy(kol, s * 0.07, 0.325, s * adim * 0.1));
    }
    const govde = govdeAgi([[0.042, 0.23], [0.046, 0.3], [0.058, 0.395], [0.016, 0.43]], 6, renk, o);
    govde.scale.z = 0.68;
    k.add(govde);
    const bas = ag(new THREE.SphereGeometry(0.031, 5, 4), ten, o);
    bas.scale.y = 1.2;
    k.add(koy(bas, 0, 0.458, 0));
    const sac = ag(new THREE.SphereGeometry(0.035, 6, 2, 0, Math.PI * 2, 0, Math.PI * 0.5), SAC[Math.floor(t(4) * 5)], o);
    sac.rotation.x = -0.35;
    k.add(koy(sac, 0, 0.464, -0.004));
    k.scale.setScalar(0.98 + t(5) * 0.12);
    g.add(koy(k, x, y, z, t(6) * Math.PI * 2));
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

  IZ.parca = { sutunHalkasi, evcik, uzuv, lamba, guvercin, selvi, semsiye, kisi, palmiye, cicekTarhi, bank, kemer, alinlik, agac, cam, bayrak, yarimHalka, golgesiz, tonoz, flamingo, araba, zurafa, fil, ucakModeli };
})();
