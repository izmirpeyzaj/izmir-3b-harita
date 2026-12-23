// Simge yapıların modelleri (cevre). Her fonksiyon bir THREE.Group döndürür.
// Yerel eksenler: -z kuzey (deniz tarafı), +z güney, -x batı.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  const koy = IZ.koy;
  const { uzuv, lamba, guvercin, semsiye, kisi, palmiye, cicekTarhi, bank, agac, cam, bayrak, golgesiz, flamingo, araba, zurafa, fil, ucakModeli } = IZ.parca;

  // ---------- Bu dosyanın ortak parçaları ----------
  const CAM = { isik: '#ffcf80', puruz: 0.3, doku: 'cam' }, CAMR = '#3c5a70';
  const SU = { puruz: 0.22, doku: 'duz' }, SUR = '#5f9099';
  const YUKARI = new THREE.Vector3(0, 1, 0);
  const TAU = Math.PI * 2;
  // Duman ve buhar: tek yarı saydam malzeme
  const BUHAR = new THREE.MeshStandardMaterial({ color: '#dfe3e2', roughness: 1, transparent: true, opacity: 0.3, depthWrite: false });
  const buharTopu = (r) => new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), BUHAR);

  function ekleyici(g) {
    return (m, x, y, z, ry) => { g.add(koy(m, x, y, z, ry)); return m; };
  }
  function rastgele(tohum) {
    return () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
  }
  function ag(geo, renk, o) {
    const m = new THREE.Mesh(geo, IZ.mat(renk, o));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  // Üçgen listesinden ([[x,y,z] x3]) düz yüzeyli ağ
  function ucgenAg(T, renk, o) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(T.flat(), 3));
    geo.computeVertexNormals();
    return ag(geo, renk, o);
  }
  const dortgen = (T, a, b, c, d) => T.push(a, b, c, a, c, d);

  // Hareketli parça: içi kendi içinde birleştirilir, bütün olarak canlı kalır
  function canliYap(k) {
    IZ.birlestir(k);
    k.userData.canli = true;
    return k;
  }

  // Zemine serilen ince, gölge düşürmeyen döşeme
  function dosek(w, d, renk, doku, h) { return golgesiz(IZ.kutu(w, h || 0.03, d, renk, { doku: doku || 'parke' })); }
  function camKutu(w, h, d) { return golgesiz(IZ.kutu(w, h, d, CAMR, CAM)); }

  // İki nokta arasında kare kesitli çubuk
  function cubuk(a, b, kalin, renk, o) {
    const p = new THREE.Vector3(...a), yon = new THREE.Vector3(...b).sub(p);
    const m = ag(new THREE.BoxGeometry(kalin, yon.length(), kalin), renk, o);
    m.position.copy(p).addScaledVector(yon, 0.5);
    m.quaternion.setFromUnitVectors(YUKARI, yon.normalize());
    return m;
  }

  // Dikmeli korkuluk; noktalar [[x,y,z],...] dikme tabanlarını izler
  function korkuluk(g, noktalar, h, renk, adim, kalin) {
    const k = kalin || 0.03;
    for (let i = 0; i < noktalar.length - 1; i++) {
      const a = noktalar[i], b = noktalar[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const n = Math.max(1, Math.round(L / (adim || 0.5)));
      for (let j = i ? 1 : 0; j <= n; j++) {
        const u = j / n;
        g.add(golgesiz(koy(IZ.kutu(k, h, k, renk), a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u)));
      }
      for (const y of [h, h * 0.55]) g.add(cubuk([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], k * 1.15, renk));
    }
  }
  function halkaNokta(cx, y, cz, rx, rz, n, a0, a1) {
    const s = [];
    for (let i = 0; i <= n; i++) {
      const a = (a0 || 0) + ((a1 === undefined ? TAU : a1 - (a0 || 0)) * i) / n;
      s.push([cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz]);
    }
    return s;
  }

  // Kemer eğrisi (soldan sağa). c = 0 yarım daire, c > 0 sivri kemer; ek: eş merkezli dışa kayma
  function yay(w, c, n, ek) {
    const R = w / 2 + (c || 0) + (ek || 0), uc = Math.acos(-(c || 0) / R), s = [];
    for (let i = 0; i <= n; i++) { const a = Math.PI - ((Math.PI - uc) * i) / n; s.push([(c || 0) + R * Math.cos(a), R * Math.sin(a)]); }
    for (let i = n - 1; i >= 0; i--) s.push([-s[i][0], s[i][1]]);
    return s;
  }
  function yukselt(noktalar, d, renk, o) {
    const s = new THREE.Shape(noktalar.map((p) => new THREE.Vector2(p[0], p[1])));
    return ag(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), renk, o);
  }
  // Üstü kemerli levha (pencere, kapı): h tepe yüksekliğidir
  function kemerLevha(w, h, d, renk, o, c) {
    const y = yay(w, c, 5), s = h - y[5][1];
    return yukselt([[-w / 2, 0]].concat(y.map((p) => [p[0], p[1] + s]), [[w / 2, 0]]), d, renk, o);
  }
  // Kemer taşı halkası (özengi çizgisi y = 0)
  function kemerHalka(w, kalin, d, renk, o, c, n) {
    return yukselt(yay(w, c, n || 7, kalin).concat(yay(w, c, n || 7).reverse()), d, renk, o);
  }
  // Altı kemer gözleriyle oyulmuş duvar; gozler: [{ x, w, s (özengi yüksekliği), c }]
  function gozluDuvar(w, h, d, gozler, renk, o) {
    const p = [[-w / 2, h], [-w / 2, 0]];
    gozler.forEach((k) => {
      p.push([k.x - k.w / 2, 0]);
      yay(k.w, k.c, 7).forEach((q) => p.push([k.x + q[0], k.s + q[1]]));
      p.push([k.x + k.w / 2, 0]);
    });
    p.push([w / 2, 0], [w / 2, h]);
    return yukselt(p, d, renk, o);
  }

  // Kırma çatı: mahya uzun kenar boyunca
  function kirmaCati(w, h, d, renk, o) {
    const x = w / 2, z = d / 2, mx = Math.max(0.02, x - z * 0.95), mz = Math.max(0.02, z - x * 0.95), T = [];
    const A = [-x, 0, z], B = [x, 0, z], C = [x, 0, -z], D = [-x, 0, -z];
    const a = [-mx, h, mz], b = [mx, h, mz], c = [mx, h, -mz], e = [-mx, h, -mz];
    dortgen(T, A, B, b, a); dortgen(T, B, C, c, b); dortgen(T, C, D, e, c); dortgen(T, D, A, a, e); dortgen(T, a, b, c, e); dortgen(T, D, C, B, A);
    const g = new THREE.Group();
    g.add(ucgenAg(T, renk, o || { doku: 'kiremit' }));
    return g;
  }
  // Kalınlıklı beşik çatı: mahya yerel z boyunca, kalkan duvarı kapalı
  function besikCati(w, h, d, renk, duvar, o) {
    const g = new THREE.Group(), aci = Math.atan2(h, w / 2), L = Math.hypot(h, w / 2) + 0.16;
    g.add(IZ.besikCati(w, h, d - 0.02, duvar, { doku: 'siva' }));
    for (const s of [-1, 1]) {
      const p = IZ.kutu(L, 0.07, d + 0.26, renk, o || { doku: 'kiremit' });
      p.rotation.z = -s * aci;
      g.add(koy(p, s * (w / 4 + 0.08 * Math.cos(aci)), h / 2 - 0.08 * Math.sin(aci), 0));
    }
    g.add(koy(IZ.kutu(0.1, 0.07, d + 0.28, renk, o || { doku: 'kiremit' }), 0, h + 0.03, 0));
    return g;
  }

  // Çerçeveli, denizlikli pencere: yüzü yerel +z, orijini alt orta
  // Cam geride, söve ve denizlik önde: pencere duvarın içinde görünür
  function pencere(g, x, y, z, w, h, ry, cerceve, panjur) {
    const p = new THREE.Group(), c = cerceve || '#ddd6c6';
    p.add(koy(camKutu(w, h, 0.04), 0, 0, -0.005));
    for (const s of [-1, 1]) p.add(koy(IZ.kutu(0.055, h, 0.09, c), s * (w / 2 + 0.02), 0, 0.02));
    p.add(koy(IZ.kutu(w + 0.1, 0.06, 0.1, c), 0, h, 0.025));
    p.add(koy(IZ.kutu(w + 0.18, 0.045, 0.15, c, { doku: 'mermer' }), 0, -0.045, 0.045));
    p.add(golgesiz(koy(IZ.kutu(0.025, h, 0.03, c), 0, 0, 0.02)), golgesiz(koy(IZ.kutu(w, 0.022, 0.028, c), 0, h * 0.64, 0.02)));
    if (panjur) for (const s of [-1, 1]) p.add(koy(IZ.kutu(w * 0.48, h + 0.06, 0.035, panjur, { doku: 'ahsap' }), s * (w * 0.74 + 0.06), -0.03, 0.05));
    g.add(koy(p, x, y, z, ry));
  }
  function kapi(g, x, y, z, w, h, ry, renk, kasa) {
    const p = new THREE.Group();
    p.add(koy(IZ.kutu(w + 0.14, h + 0.08, 0.06, kasa || '#e6dcc6'), 0, 0, 0));
    p.add(golgesiz(koy(IZ.kutu(w, h, 0.05, renk || '#6b4a33', { doku: 'ahsap' }), 0, 0, 0.03)));
    p.add(golgesiz(koy(IZ.kutu(0.02, h * 0.92, 0.02, '#3a2a1e'), 0, 0.03, 0.055)));
    p.add(koy(IZ.kutu(w + 0.3, 0.07, 0.26, '#cfc6ae', { doku: 'tas' }), 0, 0, 0.13));
    g.add(koy(p, x, y, z, ry));
  }

  // Çizgi harfler: 2x4 ızgarada kırık çizgiler ("0004" = (0,0)-(0,4))
  const HARF = {
    A: '0003142320|0222', B: '000414231202|12211000', C: '24040020', D: '00041423211000', E: '24040020|0222', F: '240400|0222', G: '240400202212', H: '0004|2024|0222',
    I: '1014', K: '0004|240220', L: '040020', M: '0004122420', N: '00042024', O: '0004242000', P: '0004242202', R: '0004242202|1220', S: '240402222000',
    T: '0424|1014', U: '04002024', V: '041024', Y: '041224|1012', Z: '04240020', 2: '042422020020', 3: '04242000|0222', 4: '040222|2420', 5: '240402222000', 6: '240400202202'
  };
  // Türkçe harfler: temel harf + işaret çizgileri (ızgara birimiyle x0, y0, x1, y1)
  const NOKTA = [[0, 4.95, 0.5, 4.95], [1.5, 4.95, 2, 4.95]], CENGEL = [[1, -0.3, 1, -1.05], [1.25, -0.95, 0.5, -0.95]];
  const ISARET = {
    'İ': ['I', [[0.72, 4.95, 1.28, 4.95]]], 'Ü': ['U', NOKTA], 'Ö': ['O', NOKTA], 'Ş': ['S', CENGEL], 'Ç': ['C', CENGEL],
    'Ğ': ['G', [[0.25, 5.25, 0.7, 4.85], [0.6, 4.85, 1.4, 4.85], [1.3, 4.85, 1.75, 5.25]]]
  };
  function yazi(g, metin, x, y, z, boy, renk, ry, o) {
    const p = new THREE.Group(), b = boy / 4, k = boy * 0.17, adim = boy * 0.78;
    [...metin].forEach((h, i) => {
      const [temel, isaret] = ISARET[h] || [h, []];
      if (!HARF[temel]) return;
      const ox = (i - (metin.length - 1) / 2) * adim - b;
      isaret.forEach(([x0, y0, x1, y1]) => p.add(golgesiz(cubuk([ox + x0 * b, y0 * b, 0], [ox + x1 * b, y1 * b, 0], k * 0.8, renk, o))));
      HARF[temel].split('|').forEach((s) => {
        const n = s.match(/../g).map((q) => [ox + +q[0] * b, (q[1] === '/' ? -1 : +q[1]) * b, 0]);
        for (let j = 0; j < n.length - 1; j++) p.add(golgesiz(cubuk(n[j], n[j + 1], k, renk, o)));
      });
    });
    g.add(koy(p, x, y, z, ry));
  }

  // Bitki ve taş
  function cali(g, x, y, z, r, renk) {
    const m = ag(new THREE.IcosahedronGeometry(r, 1), renk || '#55723f', { doku: 'yaprak' });
    m.scale.set(1.15, 0.85, 1);
    g.add(koy(m, x, y + r * 0.6, z, x * 3 + z));
  }
  function kaya(g, x, y, z, r, renk) {
    const m = ag(new THREE.DodecahedronGeometry(r, 0), renk || '#a09a8c', { doku: 'tas' });
    m.scale.set(1.2, 0.75, 0.95);
    m.rotation.set(x * 2, z * 3 + x, z);
    g.add(koy(m, x, y + r * 0.35, z));
  }
  function sazlik(g, x, y, z, h, renk) {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + x * 5, m = IZ.koni(0.035, h * (0.8 + 0.2 * i), 3, renk || '#8fa356');
      m.rotation.set(Math.sin(a) * 0.22, 0, Math.cos(a) * 0.22);
      g.add(koy(m, x + Math.cos(a) * 0.06, y, z + Math.sin(a) * 0.06));
    }
    g.add(koy(IZ.silindir(0.03, 0.03, 0.14, 5, '#7a5233'), x, y + h * 0.82, z));
    g.add(koy(IZ.kutu(0.014, h * 0.85, 0.014, '#8fa356'), x, y, z));
  }

  // Düzensiz kıyılı gölet: kumlu kenar + su; taban y'dedir
  function bicim(cx, cz, rx, rz, n, oynama, tohum) {
    const r = rastgele(tohum || 7), a1 = r() * 6, a2 = r() * 6, s = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, k = 1 + oynama * (Math.sin(a * 2 + a1) * 0.6 + Math.sin(a * 3 + a2) * 0.4);
      s.push([cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k]);
    }
    return s;
  }
  function golet(g, y, cx, cz, rx, rz, oynama, tohum, kiyiRenk) {
    g.add(golgesiz(koy(IZ.kabarik(bicim(cx, cz, rx + 0.22, rz + 0.22, 30, oynama, tohum), 0.04, kiyiRenk || '#d8cba4', { doku: 'duz' }), 0, y, 0)));
    g.add(golgesiz(koy(IZ.kabarik(bicim(cx, cz, rx, rz, 30, oynama, tohum), 0.07, SUR, SU), 0, y, 0)));
  }
  function nilufer(g, x, y, z) {
    g.add(golgesiz(koy(IZ.silindir(0.17, 0.17, 0.02, 7, '#5a9a4a'), x, y, z)));
    g.add(golgesiz(koy(IZ.silindir(0.11, 0.11, 0.02, 7, '#6fae55'), x + 0.24, y, z + 0.12)));
    g.add(golgesiz(koy(IZ.koni(0.07, 0.1, 5, '#f2a0c0'), x, y + 0.02, z)));
  }
  function ordek(g, x, y, z, ry, renk) {
    const k = new THREE.Group(), r = renk || '#ffffff';
    const b = ag(new THREE.IcosahedronGeometry(0.11, 1), r);
    b.scale.set(1.45, 0.75, 0.9);
    k.add(koy(b, 0, 0.05, 0));
    k.add(koy(IZ.koni(0.05, 0.12, 4, r), -0.15, 0.07, 0));
    k.add(koy(ag(new THREE.IcosahedronGeometry(0.06, 1), renk ? '#2f6b4a' : r), 0.13, 0.18, 0));
    k.add(koy(IZ.kutu(0.08, 0.025, 0.05, '#f0a429'), 0.2, 0.16, 0));
    g.add(koy(k, x, y, z, ry));
  }
  function kugu(g, x, y, z, ry) {
    const k = new THREE.Group();
    const b = ag(new THREE.IcosahedronGeometry(0.17, 1), '#ffffff');
    b.scale.set(1.5, 0.75, 0.95);
    k.add(koy(b, 0, 0.07, 0));
    k.add(uzuv([0.16, 0.08, 0], [0.24, 0.3, 0], 0.035, 0.028, '#ffffff'));
    k.add(uzuv([0.24, 0.3, 0], [0.17, 0.42, 0], 0.028, 0.03, '#ffffff'));
    k.add(uzuv([0.17, 0.42, 0], [0.31, 0.38, 0], 0.035, 0.015, '#c77a3c'));
    g.add(koy(k, x, y, z, ry));
  }
  // Kademeli fıskiye
  // Ortada ince fışkırma, çevrede parabol çizen su yayları
  function fiskiye(g, x, y, z, h) {
    const o = { doku: 'duz' }, r = '#c9dcde', T = [];
    g.add(golgesiz(uzuv([x, y, z], [x, y + h, z], 0.022, 0.008, r, o)));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a), R = h * 0.34, H = h * 0.62;
      const n = (u) => [x + c * R * u, y + H * 4 * u * (1 - u) * 0.9 + 0.01, z + s * R * u];
      for (let j = 0; j < 7; j++) {
        const p = n(j / 7), q = n((j + 1) / 7), w = 0.006 + 0.008 * (j / 7);
        const e = (v, k) => [v[0] - s * w * k, v[1], v[2] + c * w * k];
        dortgen(T, e(p, -1), e(p, 1), e(q, 1), e(q, -1)); dortgen(T, e(p, 1), e(p, -1), e(q, -1), e(q, 1));
      }
    }
    g.add(golgesiz(ucgenAg(T, r, o)));
  }

  // Dalgalı/eğri levha çatı: f(u,v) yükseklik (u, v: -0.5..0.5)
  function dalgaliCati(w, d, nx, nz, f, kalin, renk, o) {
    const konum = [], dizin = [], E = nx + 1, N = E * (nz + 1);
    for (const alt of [0, kalin]) for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx - 0.5, v = j / nz - 0.5;
      konum.push(u * w, f(u, v) - alt, v * d);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * E + i, b = a + 1, c = a + E, e = c + 1;
      dizin.push(a, c, e, a, e, b, N + a, N + e, N + c, N + a, N + b, N + e);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
    geo.setIndex(dizin);
    geo.computeVertexNormals();
    const g = new THREE.Group(), T = [], P = (i, j, alt) => { const k = (j * E + i + (alt ? N : 0)) * 3; return [konum[k], konum[k + 1], konum[k + 2]]; };
    for (let i = 0; i < nx; i++) { dortgen(T, P(i, nz, 1), P(i + 1, nz, 1), P(i + 1, nz), P(i, nz)); dortgen(T, P(i + 1, 0, 1), P(i, 0, 1), P(i, 0), P(i + 1, 0)); }
    for (let j = 0; j < nz; j++) { dortgen(T, P(nx, j + 1, 1), P(nx, j, 1), P(nx, j), P(nx, j + 1)); dortgen(T, P(0, j, 1), P(0, j + 1, 1), P(0, j + 1), P(0, j)); }
    g.add(ag(geo, renk, o), ucgenAg(T, renk, o));
    return g;
  }

  // Tekne/gemi gövdesi: pruva +x. gen(t) yarı genişlik, ust(t) güverte yüksekliği (t: 0 kıç, 1 pruva)
  function tekneGovdesi(L, gen, altOran, yAlt, ust, one, renk, n, o) {
    const T = [], N = n || 12, K = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, x = (t - 0.5) * L, w = gen(t), kay = one * t * t * t;
      K.push([[x, yAlt, -w * altOran], [x + kay, ust(t), -w], [x + kay, ust(t), w], [x, yAlt, w * altOran]]);
    }
    for (let i = 0; i < N; i++) {
      const a = K[i], b = K[i + 1];
      dortgen(T, a[3], b[3], b[2], a[2]); dortgen(T, b[0], a[0], a[1], b[1]); dortgen(T, a[2], b[2], b[1], a[1]); dortgen(T, a[0], b[0], b[3], a[3]);
    }
    dortgen(T, K[0][0], K[0][3], K[0][2], K[0][1]);
    dortgen(T, K[N][3], K[N][0], K[N][1], K[N][2]);
    return ucgenAg(T, renk, o || { doku: 'duz' });
  }
  const sivriPruva = (B, k) => (t) => B * (t < 0.5 ? 0.82 + 0.36 * t : Math.max(0.03, 1 - Math.pow((t - 0.5) * 2, k || 2.2)));

  // Köy evi: kapısı +z cephesinde, mahyası x boyunca
  function koyEvi(w, h, d, o) {
    const e = new THREE.Group(), k = ekleyici(e), iki = h > 1.3;
    k(IZ.pahli(w, h, d, 0.03, o.renk, { doku: o.doku || 'moloz' }), 0, 0, 0);
    k(IZ.kutu(w + 0.08, 0.2, d + 0.08, '#a3977e', { doku: 'moloz' }), 0, 0, 0);
    if (iki) k(IZ.kutu(w + 0.05, 0.07, d + 0.05, '#8a6a4a', { doku: 'ahsap' }), 0, h * 0.5, 0);
    k(besikCati(d, o.catiH || 0.55, w, o.cati || '#b0684c', o.renk), 0, h, 0, Math.PI / 2);
    kapi(e, o.kapiX || 0, 0, d / 2 + 0.02, 0.4, 0.72, 0, o.kapi);
    const py = iki ? h * 0.62 : h * 0.42;
    for (const s of [-1, 1]) {
      pencere(e, s * w * 0.32, py, d / 2 + 0.01, 0.24, 0.36, 0, '#f1ead8', o.panjur);
      pencere(e, s * w * 0.28, py, -d / 2 - 0.01, 0.24, 0.36, Math.PI, '#f1ead8');
      pencere(e, s * (w / 2 + 0.01), py, 0, 0.24, 0.36, (s * Math.PI) / 2, '#f1ead8');
    }
    k(IZ.kutu(0.24, 0.62, 0.24, o.renk, { doku: 'moloz' }), -w * 0.3, h + 0.2, -d * 0.18);
    k(IZ.kutu(0.32, 0.05, 0.32, '#b0684c'), -w * 0.3, h + 0.82, -d * 0.18);
    if (o.balkon) {
      const by = h * 0.52, bw = w * 0.62;
      k(IZ.kutu(bw, 0.07, 0.46, '#8a6a4a', { doku: 'ahsap' }), 0, by, d / 2 + 0.23);
      korkuluk(e, [[-bw / 2 + 0.03, by + 0.07, d / 2 + 0.04], [-bw / 2 + 0.03, by + 0.07, d / 2 + 0.42], [bw / 2 - 0.03, by + 0.07, d / 2 + 0.42], [bw / 2 - 0.03, by + 0.07, d / 2 + 0.04]], 0.26, '#6b4a33', 0.2, 0.025);
      for (const s of [-1, 1]) k(IZ.kutu(0.06, by, 0.06, '#6b4a33'), s * (bw / 2 - 0.05), 0, d / 2 + 0.4);
      kapi(e, 0, by + 0.07, d / 2 + 0.02, 0.3, h - by - 0.18, 0, o.kapi);
    }
    return e;
  }

  // Tavanı ahşap çubuklu çardak; orijini taban ortasında
  function cardak(w, h, d, renk, yesil) {
    const c = new THREE.Group(), k = ekleyici(c), n = Math.round(w / 0.28);
    for (const x of [-1, 1]) for (const z of [-1, 1]) k(IZ.kutu(0.09, h, 0.09, renk, { doku: 'ahsap' }), x * (w / 2 - 0.1), 0, z * (d / 2 - 0.1));
    for (const z of [-1, 1]) k(IZ.kutu(w, 0.09, 0.09, renk, { doku: 'ahsap' }), 0, h, z * (d / 2 - 0.1));
    for (let i = 0; i <= n; i++) k(IZ.kutu(0.05, 0.07, d + 0.16, renk, { doku: 'ahsap' }), -w / 2 + 0.04 + (i * (w - 0.08)) / n, h + 0.09, 0);
    if (yesil) {
      const r = rastgele(31);
      for (let i = 0; i < 11; i++) cali(c, (r() - 0.5) * w * 0.9, h + 0.08, (r() - 0.5) * d * 0.9, 0.24 + r() * 0.12, i % 2 ? '#64804a' : '#55723f');
      for (let i = 0; i < 6; i++) k(IZ.koni(0.07, 0.2, 5, '#6b3a7a'), (r() - 0.5) * w * 0.7, h, (r() - 0.5) * d * 0.7).rotation.x = Math.PI;
    }
    return c;
  }
  function piknikMasasi(g, x, y, z, ry) {
    const p = new THREE.Group(), o = { doku: 'ahsap' };
    p.add(koy(IZ.kutu(0.9, 0.05, 0.42, '#a8824f', o), 0, 0.36, 0));
    for (const s of [-1, 1]) {
      p.add(koy(IZ.kutu(0.9, 0.04, 0.16, '#8f6b43', o), 0, 0.2, s * 0.36));
      p.add(cubuk([s * 0.32, 0, 0.34], [s * 0.32, 0.36, -0.06], 0.045, '#7a5a40'), cubuk([s * 0.32, 0, -0.34], [s * 0.32, 0.36, 0.06], 0.045, '#7a5a40'));
    }
    g.add(koy(p, x, y, z, ry));
  }
  function salincak(g, x, y, z, ry) {
    const s = new THREE.Group();
    for (const a of [-0.7, 0.7]) s.add(cubuk([a, 0, 0.35], [a, 1.3, 0], 0.05, '#5f7a86'), cubuk([a, 0, -0.35], [a, 1.3, 0], 0.05, '#5f7a86'));
    s.add(cubuk([-0.76, 1.3, 0], [0.76, 1.3, 0], 0.06, '#96544a'));
    [[-0.32, 0.14], [0.32, -0.2]].forEach(([a, k]) => {
      for (const b of [-0.1, 0.1]) s.add(golgesiz(cubuk([a + b, 1.28, 0], [a + b, 0.42, k], 0.014, '#555555')));
      s.add(koy(IZ.kutu(0.28, 0.035, 0.16, '#b89a5a'), a, 0.4, k));
    });
    g.add(koy(s, x, y, z, ry));
  }
  function kaydirak(g, x, y, z, ry) {
    const s = new THREE.Group();
    for (const a of [-0.25, 0.25]) for (const b of [-0.25, 0.25]) s.add(koy(IZ.kutu(0.05, 1.0, 0.05, '#5f7a86'), a, 0, b));
    s.add(koy(IZ.kutu(0.6, 0.05, 0.6, '#a8824f', { doku: 'ahsap' }), 0, 0.78, 0));
    s.add(koy(IZ.piramit(0.8, 0.4, 0.8, '#96544a', { doku: 'duz' }), 0, 1.3, 0));
    for (const a of [-0.25, 0.25]) for (const b of [-0.25, 0.25]) s.add(koy(IZ.kutu(0.04, 0.32, 0.04, '#5f7a86'), a, 1.0, b));
    s.add(cubuk([0, 0.8, 0.28], [0, 0.1, 1.25], 0.04, '#b89a5a'));
    const k = IZ.kutu(0.36, 0.03, 1.2, '#b89a5a');
    k.rotation.x = 0.625;
    s.add(koy(k, 0, 0.45, 0.78));
    for (const a of [-0.18, 0.18]) s.add(cubuk([a, 0.9, 0.3], [a, 0.2, 1.27], 0.04, '#96544a'));
    for (let i = 0; i < 4; i++) s.add(koy(IZ.kutu(0.36, 0.03, 0.05, '#8f9ba3'), 0, 0.15 + i * 0.19, -0.44 + i * 0.045));
    for (const a of [-0.18, 0.18]) s.add(cubuk([a, 0, -0.5], [a, 0.82, -0.28], 0.035, '#8f9ba3'));
    g.add(koy(s, x, y, z, ry));
  }
  function bilgiPanosu(g, x, y, z, ry) {
    const p = new THREE.Group();
    for (const s of [-0.26, 0.26]) p.add(koy(IZ.kutu(0.05, 0.85, 0.05, '#6b4a33'), s, 0, 0));
    p.add(koy(IZ.kutu(0.74, 0.42, 0.05, '#f4efe2'), 0, 0.42, 0.03));
    p.add(golgesiz(koy(IZ.kutu(0.62, 0.12, 0.02, '#4a6b7a'), 0, 0.66, 0.065)));
    for (const h of [0.47, 0.55]) p.add(golgesiz(koy(IZ.kutu(0.56, 0.025, 0.02, '#8f887a'), 0, h, 0.065)));
    g.add(koy(p, x, y, z, ry));
  }
  function konteyner(g, x, y, z, renk, ry) {
    const k = new THREE.Group();
    k.add(IZ.kutu(1.2, 0.5, 0.48, renk, { doku: 'metal' }));
    for (let i = 0; i < 7; i++) k.add(golgesiz(koy(IZ.kutu(0.05, 0.42, 0.53, renk, { doku: 'metal' }), -0.51 + i * 0.17, 0.04, 0)));
    g.add(koy(k, x, y, z, ry));
  }
  function kamyon(g, x, z, renk, ry, y) {
    const k = new THREE.Group(), e = ekleyici(k);
    e(IZ.pahli(1.15, 0.52, 0.44, 0.03, '#f4f4ef', { doku: 'metal' }), -0.25, 0.17, 0);
    e(IZ.kutu(1.17, 0.1, 0.455, renk), -0.25, 0.34, 0);
    e(IZ.kutu(1.6, 0.06, 0.3, '#3a3f45'), 0, 0.11, 0);
    e(IZ.pahli(0.36, 0.42, 0.42, 0.05, renk, { doku: 'duz' }), 0.58, 0.13, 0);
    e(camKutu(0.04, 0.16, 0.36), 0.75, 0.34, 0);
    e(camKutu(0.18, 0.13, 0.45), 0.6, 0.36, 0);
    for (const a of [-0.65, -0.42, 0.55]) for (const s of [-1, 1]) { const t = IZ.silindir(0.09, 0.09, 0.06, 8, '#2b2b2b'); t.rotation.x = Math.PI / 2; e(t, a, 0.09, s * 0.19 - 0.03); }
    g.add(koy(k, x, y === undefined ? 0.13 : y, z, ry));
  }
  function camlar(g, liste) { liste.forEach(([x, z, s], i) => cam(g, x, z, s, i % 2 ? '#3f5f3d' : '#4a6a42')); }
  function agaclar(g, liste) { liste.forEach(([x, z, s], i) => agac(g, x, z, s, ['#5a7644', '#4d6b3e', '#6b8450'][i % 3])); }

  // ---------- Ege Serbest Bölgesi ve Uzay Kampı ----------
  function serbestBolge() {
    const g = new THREE.Group(), k = ekleyici(g), beyaz = '#e6e8e6';
    k(IZ.pahli(11.4, 0.1, 9.6, 0.03, '#cfcbbd', { doku: 'beton' }), 0, 0, 0);
    k(dosek(11.36, 1.0, '#7d828a', 'asfalt'), 0, 0.1, 0.8);
    for (let x = -5.2; x < 5.4; x += 0.8) k(golgesiz(IZ.kutu(0.4, 0.015, 0.05, '#f4f4ef')), x, 0.13, 0.8);
    for (const z of [0.2, 1.4]) k(IZ.kutu(11.36, 0.06, 0.1, '#e6e1d2', { doku: 'beton' }), 0, 0.1, z);
    for (const [x, z, w, d] of [[-0.6, -2.9, 0.7, 3.4], [4.7, -3.0, 1.0, 3.2], [-5.35, 3.2, 0.5, 3], [2.6, 4.3, 5.4, 0.7]]) k(dosek(w, d, '#86985f', 'cim', 0.05), x, 0.1, z);

    // Üretim binaları: panel cephe, şerit pencere, yükleme kapıları, çatı ışıklıkları
    function uretim(x, z, w, d, h, renk, serit) {
      const b = new THREE.Group(), e = ekleyici(b);
      e(IZ.pahli(w, h, d, 0.04, renk, { doku: 'duz' }), 0, 0, 0);
      e(IZ.kutu(w + 0.08, 0.16, d + 0.08, '#9aa3a8', { doku: 'beton' }), 0, 0, 0);
      e(IZ.kutu(w + 0.08, 0.2, d + 0.08, serit, { doku: 'duz' }), 0, h - 0.14, 0);
      for (const s of [-1, 1]) {
        e(camKutu(w * 0.9, 0.3, 0.06), 0, h * 0.5, s * (d / 2 + 0.01));
        for (let a = -w * 0.45; a <= w * 0.451; a += (w * 0.9) / 8) e(golgesiz(IZ.kutu(0.05, h - 0.3, 0.06, '#c3ccd1')), a, 0.16, s * (d / 2 + 0.05));
        e(camKutu(0.06, 0.3, d * 0.8), s * (w / 2 + 0.01), h * 0.5, 0);
      }
      for (let i = 0; i < 3; i++) {
        const a = -w * 0.28 + i * w * 0.28;
        e(IZ.kutu(0.5, 0.52, 0.06, '#6d7a84', { doku: 'duz' }), a, 0.05, d / 2 + 0.09);
        e(IZ.kutu(0.64, 0.05, 0.3, serit), a, 0.6, d / 2 + 0.2);
      }
      for (let i = 0; i < 3; i++) e(golgesiz(IZ.besikCati(0.36, 0.18, d * 0.55, '#b9d3de', { doku: 'duz' })), -w * 0.3 + i * w * 0.2, h + 0.05, -0.1);
      for (const a of [0.24, 0.4]) {
        e(IZ.pahli(0.42, 0.24, 0.42, 0.03, '#b4bcc1', { doku: 'duz' }), w * a, h + 0.05, d * 0.2);
        e(IZ.silindir(0.14, 0.14, 0.04, 8, '#5a6068'), w * a, h + 0.29, d * 0.2);
      }
      g.add(koy(b, x, 0.1, z));
    }
    uretim(-3.2, -2.7, 4.4, 3.0, 1.5, '#e9eef1', '#5f7d92');
    uretim(2.1, -3.0, 3.6, 2.4, 1.7, '#f1e8d4', '#a88a66');
    uretim(-3.5, 3.4, 3.2, 2.0, 1.3, '#dfe6ea', '#5b7f74');

    // Uzay Kampı: kubbeli bina
    const ux = 3.3, uz = 2.75;
    k(IZ.torna([[1.62, 0], [1.62, 0.12], [1.5, 0.16], [1.5, 0.95], [1.6, 1.0], [1.6, 1.12], [1.45, 1.15], [1.38, 1.5], [1.18, 1.92], [0.84, 2.24], [0.42, 2.42], [0, 2.47]], 24, beyaz, { doku: 'duz' }), ux, 0.1, uz);
    k(golgesiz(IZ.silindir(1.53, 1.53, 0.42, 24, CAMR, CAM)), ux, 0.46, uz);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; k(IZ.kutu(0.07, 0.86, 0.07, '#dfe6ea'), ux + Math.cos(a) * 1.55, 0.2, uz + Math.sin(a) * 1.55, -a); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; k(ag(new THREE.TorusGeometry(1.42, 0.018, 3, 18, Math.PI), '#aebac2'), ux, 1.17, uz, a).scale.y = 0.915; }
    k(IZ.pahli(1.5, 0.8, 0.5, 0.04, '#2b3f6b', { doku: 'duz' }), ux, 0.1, uz - 1.6);
    k(camKutu(1.0, 0.55, 0.06), ux, 0.12, uz - 1.86);
    k(IZ.kutu(1.8, 0.07, 0.7, '#a8483a'), ux, 0.9, uz - 1.75);
    yazi(g, 'UZAY KAMPI', ux, 1.0, uz - 2.08, 0.26, '#ffffff', Math.PI);

    // Roket, fırlatma kulesi ve rampası
    const rx = 0.3, rz = 3.1;
    k(IZ.torna([[0.75, 0], [0.75, 0.12], [0.55, 0.16], [0.5, 0.26], [0, 0.26]], 16, '#a7b0b6', { doku: 'beton' }), rx, 0.1, rz);
    k(IZ.torna([[0.2, 0], [0.3, 0.22], [0.27, 0.3], [0.3, 0.34], [0.3, 1.75], [0.23, 1.95], [0.23, 2.75], [0.2, 3.0], [0.12, 3.3], [0.04, 3.5], [0.015, 3.85], [0, 3.86]], 16, beyaz, { doku: 'duz' }), rx, 0.36, rz);
    for (const [r, y, h, c] of [[0.31, 1.0, 0.24, '#a8483a'], [0.31, 1.5, 0.1, '#2b2b2b'], [0.24, 2.5, 0.16, '#2b2b2b'], [0.24, 3.0, 0.08, '#a8483a']]) k(IZ.silindir(r, r, h, 16, c, { doku: 'duz' }), rx, 0.36 + y, rz);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.78, f = yukselt([[0.24, 0.1], [0.62, 0], [0.62, 0.22], [0.28, 0.75]], 0.04, '#a8483a', { doku: 'duz' });
      k(f, rx, 0.36, rz, a);
    }
    const kx = rx - 0.75;
    for (const a of [-0.16, 0.16]) for (const b of [-0.16, 0.16]) k(IZ.kutu(0.045, 3.3, 0.045, '#a8483a'), kx + a, 0.1, rz + b);
    for (let i = 0; i < 6; i++) {
      const y = 0.3 + i * 0.55, s = i % 2 ? 1 : -1;
      g.add(golgesiz(cubuk([kx - 0.16 * s, y, rz + 0.16], [kx + 0.16 * s, y + 0.55, rz + 0.16], 0.025, '#a8483a')), golgesiz(cubuk([kx - 0.16 * s, y, rz - 0.16], [kx + 0.16 * s, y + 0.55, rz - 0.16], 0.025, '#a8483a')));
    }
    for (const y of [1.2, 2.5]) k(IZ.kutu(0.5, 0.05, 0.14, '#8f9ba3'), kx + 0.3, y, rz);
    k(IZ.kutu(0.44, 0.05, 0.44, '#8f9ba3'), kx, 3.4, rz);

    // Uzay mekiği maketi (kaide üstünde)
    const m = new THREE.Group(), me = ekleyici(m);
    const gv = IZ.torna([[0.17, 0], [0.25, 0.06], [0.25, 1.3], [0.21, 1.55], [0.12, 1.72], [0, 1.78]], 14, beyaz, { doku: 'duz' });
    gv.rotation.z = -Math.PI / 2;
    me(gv, -0.85, 0.3, 0);
    const kanat = IZ.kabarik([[0.55, 0.22], [0.0, 0.42], [-0.62, 0.95], [-0.82, 0.95], [-0.82, -0.95], [-0.62, -0.95], [0.0, -0.42], [0.55, -0.22]], 0.06, beyaz, { doku: 'duz' });
    me(kanat, 0, 0.12, 0);
    me(golgesiz(IZ.kabarik([[0.5, 0.2], [0.0, 0.38], [-0.62, 0.9], [-0.8, 0.9], [-0.8, -0.9], [-0.62, -0.9], [0.0, -0.38], [0.5, -0.2]], 0.03, '#2b2f34', { doku: 'duz' })), 0, 0.08, 0);
    me(yukselt([[-0.8, 0.45], [-0.28, 0.45], [-0.72, 1.0], [-0.92, 1.0]], 0.05, beyaz, { doku: 'duz' }), 0, 0, 0);
    me(golgesiz(IZ.pahli(0.18, 0.1, 0.32, 0.03, '#1d2a36')), 0.55, 0.42, 0);
    for (const s of [-1, 1]) { const t = IZ.torna([[0.1, 0], [0.06, 0.16], [0.06, 0.2]], 10, '#3a3f45', { doku: 'duz' }); t.rotation.z = -Math.PI / 2; me(t, -1.02, 0.32, s * 0.1); }
    for (const x of [-0.4, 0.3]) k(IZ.silindir(0.05, 0.08, 0.5, 8, '#8f9ba3'), 5.0 + x * Math.cos(0.5), 0.1, -0.35 - x * Math.sin(0.5));
    k(m, 5.0, 0.5, -0.35, 0.5);

    // Çanak anten
    k(IZ.silindir(0.05, 0.08, 0.5, 6, '#8f9ba3'), 5.05, 0.1, 4.3);
    const canak = IZ.torna([[0, 0], [0.22, 0.05], [0.42, 0.18], [0.44, 0.18], [0.23, 0.02], [0, -0.04]], 16, beyaz, { doku: 'duz' });
    canak.rotation.set(0.7, 0, 0.3);
    k(canak, 5.05, 0.66, 4.3);

    // Giriş takı, güvenlik kulübesi, bariyer
    for (const s of [-1, 1]) k(IZ.pahli(0.3, 1.5, 0.3, 0.04, '#e6e1d2', { doku: 'beton' }), -0.6 + s * 1.05, 0.1, -4.4);
    k(IZ.pahli(2.7, 0.42, 0.36, 0.04, '#5f7d92', { doku: 'duz' }), -0.6, 1.6, -4.4);
    yazi(g, 'ESBAŞ', -0.6, 1.7, -4.6, 0.24, '#ffffff', Math.PI);
    k(IZ.kutu(0.4, 0.6, 0.4, '#f4f4ef'), 0.0, 0.1, -4.1);
    k(camKutu(0.42, 0.22, 0.42), 0.0, 0.38, -4.1);
    k(IZ.kutu(0.52, 0.05, 0.52, '#5f7d92'), 0.0, 0.7, -4.1);
    g.add(cubuk([-0.3, 0.5, -4.35], [-1.5, 0.5, -4.35], 0.04, '#a8483a'));

    // Konteyner sahası ve kamyonlar
    [['#a8483a', -1.35, 0.1, 3.0], ['#5b7f74', -1.35, 0.1, 3.58], ['#a88a66', -1.35, 0.1, 4.16], ['#5f7d92', -1.35, 0.6, 3.3], ['#c96a34', -1.35, 0.6, 3.9]].forEach(([r, x, y, z]) => konteyner(g, x, y, z, r, 0));
    kamyon(g, -2.4, 0.55, '#5f7d92', 0);
    kamyon(g, 2.2, 1.08, '#a8483a', Math.PI);
    araba(g, 0.2, 0.55, '#cfa23c', 0);
    bayrak(g, 1.0, -4.3, 2.8);
    kisi(g, 1.9, 0.1, 0.1 + 1.55, '#c77a3c');
    kisi(g, 1.45, 0.1, 1.75, '#5f7d92');
    kisi(g, 1.2, 0.1, 2.0, '#c77a3c');
    agaclar(g, [[5.0, -4.2, 0.8], [4.6, -2.6, 0.7], [-5.3, 2.2, 0.7], [-0.6, -2.0, 0.7]]);
    for (const x of [-4.8, -1.6, 1.6]) lamba(g, x, 0.1, 1.55, 1.4);
    return g;
  }

  // ---------- Reşat Nuri Güntekin Çocuk Kütüphanesi ----------
  function guntekin() {
    const g = new THREE.Group(), k = ekleyici(g);
    const tas = '#cfc0a0', ahsap = '#8a6a4a', cati = '#b0684c';
    k(IZ.pahli(8.6, 0.1, 8.6, 0.03, '#8a9a66', { doku: 'cim' }), 0, 0, 0);
    k(dosek(1.0, 4.1, '#dccfae'), 0, 0.1, 2.15);
    k(dosek(7.0, 0.7, '#dccfae'), 0, 0.1, 2.3);
    k(dosek(3.6, 0.9, '#dccfae'), 0, 0.1, 0.55);

    // İki katlı kesme taş "kule" bağ evi
    const ex = 0, ez = -1.3, w = 2.8, d = 2.6, h = 3.2, yy = 0.1;
    k(IZ.pahli(w, h, d, 0.03, tas, { doku: 'moloz' }), ex, yy, ez);
    k(IZ.pahli(w + 0.16, 0.24, d + 0.16, 0.03, '#a99a7b', { doku: 'tas' }), ex, yy, ez);
    k(IZ.kutu(w + 0.1, 0.1, d + 0.1, '#b9a987', { doku: 'tas' }), ex, 1.7, ez);
    k(IZ.kutu(w + 0.14, 0.12, d + 0.14, '#b9a987', { doku: 'tas' }), ex, 3.18, ez);
    // Köşe taşları
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 8; i++) {
      const u = i % 2;
      k(golgesiz(IZ.kutu(u ? 0.34 : 0.22, 0.17, u ? 0.22 : 0.34, '#e0d4b8', { doku: 'duz' })), sx * (w / 2 - (u ? 0.14 : 0.08)), 0.38 + i * 0.35, ez + sz * (d / 2 - (u ? 0.08 : 0.14)));
    }
    k(IZ.kutu(w + 0.5, 0.08, d + 0.5, '#7a5a40', { doku: 'ahsap' }), ex, 3.3, ez);
    k(kirmaCati(w + 0.62, 0.95, d + 0.62, cati), ex, 3.38, ez);
    k(IZ.kutu(0.34, 0.9, 0.34, tas, { doku: 'moloz' }), 0.8, 3.5, ez - 0.45);
    k(IZ.kutu(0.44, 0.07, 0.44, '#b9a987'), 0.8, 4.4, ez - 0.45);
    for (const s of [-1, 1]) k(IZ.kutu(0.06, 0.14, 0.36, cati), 0.8 + s * 0.12, 4.47, ez - 0.45);
    // Cumba: payandalı ahşap çıkma
    const cz = ez + d / 2 + 0.28;
    k(IZ.pahli(1.6, 1.15, 0.6, 0.03, '#a8824f', { doku: 'ahsap' }), 0, 1.92, cz);
    k(camKutu(1.36, 0.58, 0.64), 0, 2.25, cz);
    k(camKutu(1.64, 0.58, 0.36), 0, 2.25, cz);
    for (const x of [-0.68, -0.23, 0.23, 0.68]) k(golgesiz(IZ.kutu(0.05, 0.6, 0.03, '#f1ead8')), x, 2.24, cz + 0.335);
    k(golgesiz(IZ.kutu(1.4, 0.04, 0.03, '#f1ead8')), 0, 2.62, cz + 0.335);
    k(IZ.kutu(1.74, 0.07, 0.72, '#6b4a33', { doku: 'ahsap' }), 0, 1.87, cz);
    k(kirmaCati(1.9, 0.26, 0.86, cati), 0, 3.07, cz);
    for (const x of [-0.65, 0.65]) g.add(cubuk([x, 1.3, ez + d / 2], [x, 1.87, cz + 0.22], 0.08, '#6b4a33', { doku: 'ahsap' }));
    // Kemerli kapı ve panjurlu pencereler
    const on = ez + d / 2;
    k(kemerLevha(0.94, 1.36, 0.12, '#e0d4b8', { doku: 'tas' }), 0, yy, on);
    k(golgesiz(kemerLevha(0.68, 1.2, 0.18, '#3f6f5f', { doku: 'ahsap' })), 0, yy, on);
    k(golgesiz(IZ.kutu(0.02, 1.1, 0.02, '#22403a')), 0, yy, on + 0.1);
    for (let i = 0; i < 2; i++) k(IZ.kutu(1.3 - i * 0.24, 0.07, 0.5 - i * 0.2, '#cfc3a4', { doku: 'tas' }), 0, yy + i * 0.07, on + 0.25 - i * 0.1);
    const pj = '#4f8a78';
    for (const s of [-1, 1]) {
      pencere(g, s * 1.0, 0.75, on + 0.01, 0.3, 0.55, 0, '#e0d4b8', pj);
      pencere(g, s * 1.12, 2.2, on + 0.01, 0.2, 0.55, 0, '#e0d4b8');
      for (const y of [0.75, 2.2]) {
        for (const z of [-0.65, 0.65]) pencere(g, s * (w / 2 + 0.01), y, ez + z, 0.32, 0.58, (s * Math.PI) / 2, '#e0d4b8', pj);
        pencere(g, s * 0.7, y, ez - d / 2 - 0.01, 0.32, 0.58, Math.PI, '#e0d4b8', pj);
      }
    }
    k(IZ.kutu(1.5, 0.26, 0.06, '#4a6b7a'), 0, 1.5, on + 0.04);

    // Asma çardağı ve sedir
    k(cardak(2.2, 1.45, 1.9, ahsap, true), -2.9, 0.1, 0.9);
    k(IZ.silindir(0.05, 0.08, 1.5, 6, '#6b4a33'), -3.75, 0.1, 0.2);
    piknikMasasi(g, -2.9, 0.1, 0.9, 0.2);
    kisi(g, -2.45, 0.1, 1.55, '#8f5a72');

    // Dev kitap yığını, açık kitap ve üstünde çalıkuşu
    const kx = -2.4, kz = 3.3;
    [['#8f5a72', 0, 1.0], ['#557d74', 0.3, 0.9], ['#c2984e', -0.2, 0.95], ['#4b6685', 0.1, 0.8]].forEach(([renk, ry, b], i) => {
      const t = new THREE.Group();
      t.add(IZ.kutu(b, 0.04, b * 0.72, renk), koy(IZ.kutu(b, 0.04, b * 0.72, renk), 0, 0.16, 0), koy(IZ.kutu(b * 0.94, 0.12, b * 0.66, '#f6efdc', { doku: 'duz' }), 0.01, 0.04, 0), koy(IZ.kutu(0.04, 0.2, b * 0.72, renk), -b / 2, 0, 0));
      k(t, kx, 0.1 + i * 0.2, kz, ry);
    });
    for (const s of [-1, 1]) { const y = IZ.kutu(0.5, 0.05, 0.6, '#fffaf0', { doku: 'duz' }); y.rotation.z = s * 0.28; k(y, kx + s * 0.24, 0.95, kz, 0); }
    k(ag(new THREE.IcosahedronGeometry(0.1, 1), '#c96a34'), kx, 1.16, kz).scale.set(1.3, 1, 0.9);
    k(ag(new THREE.IcosahedronGeometry(0.065, 1), '#8a4a2a'), kx + 0.12, 1.27, kz);
    k(IZ.koni(0.02, 0.07, 4, '#c2984e'), kx + 0.17, 1.27, kz).rotation.z = -Math.PI / 2;
    g.add(cubuk([kx - 0.1, 1.16, kz], [kx - 0.27, 1.24, kz], 0.045, '#8a4a2a'));

    // Oyun alanı
    k(golgesiz(IZ.kabarik(bicim(2.6, 1.5, 1.35, 2.5, 24, 0.06, 5), 0.03, '#e2c98f', { doku: 'duz' })), 0, 0.09, 0.3);
    kaydirak(g, 2.4, 0.12, 0.1, 0);
    salincak(g, 2.7, 0.12, 3.35, 0);
    kisi(g, 1.7, 0.1, 2.35, '#c2984e');
    kisi(g, 0.5, 0.1, 2.5, '#4b6685');
    kisi(g, -1.5, 0.1, 3.0, '#a8483a');

    // Bahçe duvarı, bahçe kapısı, ağaçlar
    const dv = '#c3b494';
    k(IZ.kutu(8.5, 0.42, 0.18, dv, { doku: 'moloz' }), 0, 0.1, -4.18);
    for (const s of [-1, 1]) {
      k(IZ.kutu(0.18, 0.42, 8.5, dv, { doku: 'moloz' }), s * 4.18, 0.1, 0);
      k(IZ.kutu(3.45, 0.42, 0.18, dv, { doku: 'moloz' }), s * 2.5, 0.1, 4.18);
      k(IZ.pahli(0.32, 0.85, 0.32, 0.03, '#e0d4b8', { doku: 'tas' }), s * 0.68, 0.1, 4.12);
      k(IZ.piramit(0.4, 0.16, 0.4, cati, { doku: 'duz' }), s * 0.68, 0.95, 4.12);
    }
    agaclar(g, [[-3.3, -3.0, 1.2], [3.2, -3.1, 1.1], [3.4, -1.5, 0.8]]);
    cam(g, -3.4, -1.3, 1.0);
    lamba(g, 0.8, 0.1, 1.5, 1.4);
    bank(g, -1.2, 0.1, 1.75, 0);
    cicekTarhi(g, -1.05, 0.1, 0.35, 0.7, 0.24, ['#a8483a', '#c9ad5c', '#8f5a72']);
    cicekTarhi(g, 1.05, 0.1, 0.35, 0.7, 0.24, ['#8f5a72', '#ffffff', '#c9ad5c']);
    return g;
  }

  // ---------- İzmir Demokrasi Üniversitesi ----------
  function demokrasiUni() {
    const g = new THREE.Group(), k = ekleyici(g);
    const duvar = '#f0f1ed', vurgu = '#8f3f5e', gri = '#c6cdd1';
    k(IZ.pahli(10.4, 0.1, 9.4, 0.03, '#87995f', { doku: 'cim' }), 0, 0, 0);
    k(dosek(6.6, 3.7, '#dcd2ba'), 0.4, 0.1, 1.9);
    k(dosek(1.6, 1.1, '#dcd2ba'), 0.6, 0.1, 4.15);
    for (let i = 0; i < 4; i++) k(golgesiz(IZ.kutu(6.5, 0.012, 0.05, '#b7aa8c')), 0.4, 0.13, 0.7 + i * 0.85);

    // Şerit pencereli, düşey güneş kırıcılı blok
    function blok(x, z, w, d, kat, ry) {
      const b = new THREE.Group(), e = ekleyici(b), kh = 0.72, h = kat * kh + 0.3;
      e(IZ.pahli(w, h, d, 0.04, duvar, { doku: 'siva' }), 0, 0, 0);
      e(IZ.kutu(w + 0.08, 0.18, d + 0.08, '#8f989d', { doku: 'tas' }), 0, 0, 0);
      for (let i = 0; i < kat; i++) {
        const y = 0.3 + i * kh;
        for (const s of [-1, 1]) {
          e(camKutu(w - 0.4, 0.42, 0.06), 0, y, s * (d / 2 + 0.01));
          e(camKutu(0.06, 0.42, d - 0.5), s * (w / 2 + 0.01), y, 0);
          e(IZ.kutu(w - 0.3, 0.05, 0.14, gri), 0, y + 0.44, s * (d / 2 + 0.05));
        }
      }
      const n = Math.round((w - 0.4) / 0.42);
      for (let i = 0; i <= n; i++) for (const s of [-1, 1]) e(golgesiz(IZ.kutu(0.05, h - 0.45, 0.1, i % 5 === 2 ? vurgu : '#ffffff')), -(w - 0.4) / 2 + (i * (w - 0.4)) / n, 0.22, s * (d / 2 + 0.06));
      e(IZ.kutu(w + 0.14, 0.12, d + 0.14, '#dfe3e4', { doku: 'beton' }), 0, h, 0);
      e(IZ.kutu(w - 0.3, 0.03, d - 0.3, '#aeb5b8', { doku: 'beton' }), 0, h + 0.12, 0);
      e(IZ.pahli(0.7, 0.26, 0.6, 0.03, '#b4bcc1', { doku: 'metal' }), -w * 0.28, h + 0.14, 0);
      for (let i = 0; i < 3; i++) { const p = IZ.kutu(0.5, 0.03, 0.4, '#2c4468', { doku: 'duz' }); p.rotation.x = 0.45; e(p, w * 0.1 + i * 0.58, h + 0.26, 0); }
      g.add(koy(b, x, 0.1, z, ry));
    }
    blok(0, -2.1, 7.2, 2.2, 4);
    blok(-3.6, 1.1, 3.8, 2.1, 3, Math.PI / 2);
    // Camlı giriş atriyumu
    k(golgesiz(IZ.kutu(2.2, 3.5, 0.9, '#8fbcd2', { isik: '#ffe2a8', puruz: 0.25, doku: 'cam' })), 0.7, 0.1, -0.7);
    for (let i = 0; i <= 5; i++) k(golgesiz(IZ.kutu(0.045, 3.5, 0.05, '#ffffff')), -0.4 + i * 0.44, 0.1, -0.23);
    for (let i = 1; i <= 5; i++) { k(golgesiz(IZ.kutu(2.24, 0.04, 0.05, '#ffffff')), 0.7, 0.1 + i * 0.66, -0.225); }
    k(IZ.kutu(2.44, 0.14, 1.1, vurgu), 0.7, 3.6, -0.7);
    k(IZ.pahli(3.0, 0.12, 1.3, 0.03, '#ffffff', { doku: 'beton' }), 0.7, 1.25, 0.3);
    k(IZ.kutu(3.04, 0.05, 1.34, vurgu), 0.7, 1.2, 0.3);
    for (const x of [-1.25, 1.25]) k(IZ.silindir(0.06, 0.06, 1.1, 8, gri), 0.7 + x, 0.1, 0.75);
    for (let i = 0; i < 3; i++) k(IZ.kutu(2.8 - i * 0.2, 0.06, 0.7 - i * 0.18, '#cfc6ae', { doku: 'tas' }), 0.7, 0.1 + i * 0.06, 0.02 - i * 0.05);
    yazi(g, 'DEMOKRASİ', 0.7, 1.42, 0.92, 0.3, vurgu, 0);
    yazi(g, 'İDÜ', 2.7, 2.35, -0.86, 0.5, vurgu, 0);

    // Çimli basamaklı açık amfi
    for (let i = 0; i < 4; i++) {
      const r = 1.0 + i * 0.36, s = new THREE.Shape();
      if (i === 0) k(golgesiz(IZ.silindir(0.95, 0.95, 0.05, 20, '#c9b48a', { doku: 'ahsap' })), 2.9, 0.12, 1.9);
      s.absarc(0, 0, r + 0.36, 0, 1.9, false); s.absarc(0, 0, r, 1.9, 0, true);
      k(ag(new THREE.ExtrudeGeometry(s, { depth: 0.16 * (i + 1), bevelEnabled: false, curveSegments: 12 }).rotateX(Math.PI / 2).translate(0, 0.16 * (i + 1), 0), i % 2 ? '#d6ceb9' : '#c9c0a8', { doku: 'tas' }), 2.9, 0.1, 1.9, 0.5);
    }
    [[3.6, 3.05, 0.42, '#4b6685'], [4.35, 2.55, 0.58, '#c2984e'], [3.0, 3.75, 0.58, '#557d74']].forEach(([x, z, y, c]) => kisi(g, x, 0.1 + y * 0.6, z, c));

    // Meydan: demokrasi anıtı (yükselen eller gibi açılan sütunlar), havuz
    k(IZ.torna([[0.85, 0], [0.85, 0.2], [0.75, 0.24], [0.7, 0.18], [0, 0.18]], 20, '#d9d2c0', { doku: 'mermer' }), 0.2, 0.1, 2.5);
    k(golgesiz(IZ.silindir(0.7, 0.7, 0.02, 20, SUR, SU)), 0.2, 0.3, 2.5);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; g.add(cubuk([0.2 + Math.cos(a) * 0.12, 0.25, 2.5 + Math.sin(a) * 0.12], [0.2 + Math.cos(a) * 0.45, 1.5 + i * 0.1, 2.5 + Math.sin(a) * 0.45], 0.08, i % 2 ? '#ffffff' : vurgu)); }
    k(ag(new THREE.IcosahedronGeometry(0.2, 1), '#d9b23c', { doku: 'metal' }), 0.2, 1.5, 2.5);

    // Öğrenciler, bank, bisiklet park yeri, ağaçlar
    [[-1.3, 1.6, '#a8483a'], [-1.0, 1.75, '#4b6685'], [1.3, 3.2, '#c2984e'], [0.9, 1.35, '#557d74'], [0.6, 4.2, '#75627f'], [-1.7, 3.2, '#8f5a72']].forEach(([x, z, c]) => kisi(g, x, 0.13, z, c));
    bank(g, -1.7, 0.13, 2.6, Math.PI / 2);
    bank(g, 1.5, 0.13, 2.4, Math.PI / 2);
    lamba(g, -1.9, 0.1, 3.7, 1.5);
    lamba(g, 1.9, 0.1, 3.7, 1.5);
    bayrak(g, -2.1, 4.1, 3.0);
    agaclar(g, [[-4.6, -3.9, 1.0], [4.6, -3.7, 1.1], [4.6, -0.3, 0.9], [-1.0, 4.2, 0.8], [2.4, 4.25, 0.8], [-4.5, 3.9, 0.9], [0, -4.1, 0.9]]);
    for (let i = 0; i < 6; i++) cali(g, i < 3 ? -2.0 : 4.3, 0.1, -0.5 + (i % 3) * 0.45, 0.2);
    return g;
  }

  // ---------- Kavacık Köyü ve Bağları ----------
  function kavacik() {
    const g = new THREE.Group(), k = ekleyici(g), mor = '#5b2f6e', ahsap = '#7a5a40';
    k(IZ.pahli(11.0, 0.1, 9.6, 0.03, '#a3a574', { doku: 'cim' }), 0, 0, 0);
    k(dosek(1.0, 9.5, '#cfc09a'), -0.7, 0.1, 0);
    k(dosek(1.6, 0.6, '#cfc09a'), -1.8, 0.1, -1.9);
    // Taş köy evleri (kapıları köy yoluna, +x'e bakar)
    [[-3.5, -3.3, 1.8, 1.5, 1.7, 0.1, '#c4b698', '#4f7f8a', 1], [-3.3, -0.7, 1.7, 1.75, 1.6, -0.12, '#cfc1a1', '#8a4a33', 0], [-4.0, 1.7, 1.7, 1.25, 1.6, 0.18, '#bdaf91', '#4f8a5a', 0], [-2.8, 3.7, 1.5, 1.5, 1.4, 0, '#cfc1a1', '#4b6685', 1]]
      .forEach(([x, z, w, h, d, ry, renk, kapiR, b], i) => k(koyEvi(w, h, d, { renk, kapi: kapiR, panjur: kapiR, balkon: b, cati: i % 2 ? '#b0684c' : '#b8775a' }), x, 0.1, z, Math.PI / 2 + ry));
    // Kuru taş duvarlar
    for (const [a, b] of [[[-1.45, 0.35], [-1.35, 2.6]], [[-5.2, 0.6], [-2.4, 0.55]], [[0.35, -4.4], [5.2, -4.4]], [[0.3, 4.55], [5.2, 4.55]]]) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      k(IZ.kutu(L, 0.3, 0.2, '#b3a688', { doku: 'moloz' }), (a[0] + b[0]) / 2, 0.1, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]));
    }
    // Köy çeşmesi: kemerli ayna taşı, yalak, su
    const cz = -4.25;
    k(IZ.pahli(1.0, 1.1, 0.36, 0.03, '#b8aa8a', { doku: 'tas' }), -0.7, 0.1, cz);
    k(IZ.besikCati(1.16, 0.3, 0.46, '#a3957a', { doku: 'tas' }), -0.7, 1.2, cz);
    k(golgesiz(kemerLevha(0.6, 0.8, 0.06, '#8f8368', { doku: 'tas' })), -0.7, 0.25, cz + 0.18);
    k(IZ.kutu(1.0, 0.28, 0.42, '#a3957a', { doku: 'tas' }), -0.7, 0.1, cz + 0.4);
    k(golgesiz(IZ.kutu(0.84, 0.02, 0.28, SUR, SU)), -0.7, 0.38, cz + 0.4);
    g.add(golgesiz(cubuk([-0.7, 0.72, cz + 0.2], [-0.7, 0.4, cz + 0.36], 0.04, '#d8eff7')));
    // Bağ: sürülmüş toprak, tel askılar, asmalar ve salkımlar
    const r = rastgele(17);
    k(golgesiz(IZ.kutu(5.1, 0.03, 8.0, '#b3956c', { doku: 'duz' })), 2.75, 0.1, 0.1);
    for (let i = 0; i < 6; i++) {
      const x = 0.62 + i * 0.86;
      k(golgesiz(IZ.kutu(0.4, 0.07, 7.8, '#94744d', { doku: 'duz' })), x, 0.1, 0.1);
      for (let z = -3.7; z <= 4.01; z += 1.52) k(IZ.kutu(0.05, 0.85, 0.05, ahsap), x, 0.1, z);
      for (const y of [0.55, 0.88]) k(golgesiz(IZ.kutu(0.012, 0.012, 7.7, '#8f8f8f')), x, y, 0.1);
      for (let j = 0; j < 10; j++) {
        const z = -3.35 + j * 0.77;
        k(golgesiz(IZ.kutu(0.05, 0.4, 0.05, '#6b4a33')), x, 0.12, z);
        const a = ag(new THREE.IcosahedronGeometry(0.3 + r() * 0.05, 1), ['#64804a', '#55723f', '#758c52'][Math.floor(r() * 3)], { doku: 'yaprak' });
        a.scale.set(0.72, 0.85, 1.25);
        k(a, x, 0.68, z, r());
        for (let s = -1; s <= 1; s += 2) if (r() > 0.35) k(golgesiz(IZ.koni(0.075, 0.2, 5, mor, { doku: 'duz' })), x + s * 0.2, 0.42, z + (r() - 0.5) * 0.4).rotation.x = Math.PI;
      }
    }
    // Hasat: sepetler, kasalı traktör, bağcılar
    [[0.05, 2.2], [0.12, 2.75], [-0.02, 3.3]].forEach(([x, z]) => {
      k(IZ.torna([[0.15, 0], [0.22, 0.24], [0.24, 0.25], [0.2, 0.24], [0, 0.2]], 9, '#b08a55', { doku: 'ahsap' }), x, 0.13, z);
      for (let i = 0; i < 5; i++) k(golgesiz(ag(new THREE.IcosahedronGeometry(0.075, 0), i % 2 ? mor : '#7a4a8a')), x + Math.cos(i * 1.3) * 0.1, 0.4, z + Math.sin(i * 1.3) * 0.1);
    });
    const t = new THREE.Group(), te = ekleyici(t);
    te(IZ.pahli(0.5, 0.2, 0.24, 0.03, '#a8483a', { doku: 'duz' }), 0.22, 0.2, 0);
    te(IZ.kutu(0.26, 0.12, 0.34, '#a8483a'), -0.14, 0.2, 0);
    te(IZ.kutu(0.05, 0.2, 0.2, '#3a3f45'), -0.22, 0.32, 0);
    te(IZ.silindir(0.02, 0.02, 0.24, 5, '#3a3f45'), 0.3, 0.4, 0.06);
    for (const [x, y, z, R] of [[-0.14, 0.18, 0.24, 0.18], [-0.14, 0.18, -0.24, 0.18], [0.36, 0.11, 0.17, 0.11], [0.36, 0.11, -0.17, 0.11]]) { const c = IZ.silindir(R, R, 0.09, 10, '#2b2b2b'); c.rotation.x = Math.PI / 2; te(c, x, y, z - 0.045); }
    te(IZ.kutu(0.8, 0.06, 0.5, ahsap), -0.95, 0.2, 0);
    for (const z of [-0.24, 0.24]) te(IZ.kutu(0.8, 0.16, 0.03, '#5b7f74'), -0.95, 0.26, z);
    for (const x of [-1.34, -0.56]) te(IZ.kutu(0.03, 0.16, 0.5, '#5b7f74'), x, 0.26, 0);
    te(IZ.kutu(0.72, 0.14, 0.42, mor, { doku: 'yaprak' }), -0.95, 0.27, 0);
    for (const z of [-0.26, 0.26]) { const c = IZ.silindir(0.11, 0.11, 0.06, 10, '#2b2b2b'); c.rotation.x = Math.PI / 2; te(c, -0.95, 0.11, z - 0.03); }
    te(IZ.kutu(0.3, 0.04, 0.05, '#3a3f45'), -0.42, 0.2, 0);
    k(t, -0.75, 0.13, 1.1, -Math.PI / 2);
    kisi(g, 0.12, 0.1, 1.6, '#8f5a72');
    kisi(g, 1.05, 0.13, 2.4, '#c2984e');
    kisi(g, 2.75, 0.13, -1.7, '#4b6685');
    kisi(g, -1.35, 0.13, -1.9, '#75627f');
    // Üzüm festivali bayrakları (yol üstünde iki direk arası)
    for (const z of [-3.2, -0.4]) { k(IZ.silindir(0.04, 0.05, 2.3, 6, ahsap), 0.02, 0.1, z); }
    const ip = [[0.02, 2.35, -3.2], [0.02, 2.1, -2.3], [0.02, 2.02, -1.8], [0.02, 2.1, -1.3], [0.02, 2.35, -0.4]];
    g.add(golgesiz(IZ.boru(ip, 0.012, '#6b4a33')));
    ['#a8483a', '#c2984e', '#6b3a7a', '#557d74', '#a8483a', '#c2984e', '#6b3a7a'].forEach((renk, i) => {
      const f = yukselt([[-0.13, 0], [0.13, 0], [0, -0.28]], 0.02, renk);
      k(f, 0.02, 2.0 + Math.pow((i - 3) / 3, 2) * 0.25, -1.8 + (i - 3) * 0.38, Math.PI / 2);
    });
    // Festival heykeli: dev salkım
    k(IZ.silindir(0.3, 0.36, 0.25, 8, '#b8aa8a', { doku: 'tas' }), -1.7, 0.1, -1.9);
    for (let s = 0; s < 4; s++) for (let i = 0; i < 4 - s; i++) { const a = (i / (4 - s)) * TAU + s; k(ag(new THREE.IcosahedronGeometry(0.12, 1), s % 2 ? '#6b3a7a' : mor, { doku: 'duz' }), -1.7 + Math.cos(a) * (3 - s) * 0.055, 1.05 - s * 0.2, -1.9 + Math.sin(a) * (3 - s) * 0.055); }
    k(IZ.kutu(0.2, 0.03, 0.16, '#55723f'), -1.64, 1.17, -1.9, 0.6);
    agaclar(g, [[-5.0, -1.9, 1.0], [-4.9, 3.6, 1.0]]);
    camlar(g, [[-5.0, 0.1, 1.0], [-2.0, -4.3, 0.8]]);
    return g;
  }

  // ---------- İzmir Kuş Cenneti ----------
  // Orijin kıyı çizgisindedir: +z deniz (sığ lagün), -z kara.
  function kusCenneti() {
    const g = new THREE.Group(), k = ekleyici(g), ahsap = '#9a8468', koyu = '#75624c', r = rastgele(23), T = { doku: 'ahsap' };
    k(IZ.kutu(11, 0.12, 5.4, '#a9a873', { doku: 'cim' }), 0, 0, -2.7);
    // Tuzcul çayır lekeleri: deniz börülcesi kızılı ve kuru ot
    [[-4.3, -1.5, 0.9, 0.5, '#8f6a58'], [1.2, -2.6, 1.0, 0.6, '#97705c'], [4.6, -1.3, 0.7, 0.4, '#8f6a58'], [-0.9, -4.7, 1.2, 0.4, '#b3a873'], [2.2, -4.7, 0.9, 0.4, '#b3a873']]
      .forEach(([x, z, a, b, c], i) => k(golgesiz(IZ.kabarik(bicim(x, z, a, b, 16, 0.18, 40 + i), 0.02, c, { doku: 'cim' })), 0, 0.12, 0));
    // Lagün: çamur tabanı, sığ su gözleri ve toprak tuzla setleri
    const set = (rx, rz, dy) => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * TAU, c = Math.cos(a), q = Math.sin(a), d = 1 + dy * (Math.sin(a * 5 + 1) + Math.sin(a * 9)); return [Math.sign(c) * Math.pow(Math.abs(c), 0.45) * rx * d, 2.6 + Math.sign(q) * Math.pow(Math.abs(q), 0.45) * rz * d]; });
    k(IZ.kabarik(set(5.5, 3.4, 0.012), 0.36, '#a89a78', { doku: 'duz' }), 0, -0.58, 0);
    k(golgesiz(IZ.kabarik(set(5.75, 3.65, 0.025), 0.22, '#9a9078', { doku: 'duz' })), 0, -0.62, 0);
    [[-3.0, 1.75, 2.35, 1.2, 3], [1.7, 1.75, 2.0, 1.2, 9], [-2.4, 4.5, 2.7, 1.1, 14], [3.0, 4.45, 2.15, 1.15, 21]].forEach(([x, z, a, b, t], i) => {
      k(golgesiz(IZ.kabarik(bicim(x, z, a + 0.16, b + 0.14, 28, 0.06, t), 0.03, '#d6ccb2', { doku: 'duz' })), 0, -0.24, 0);
      k(golgesiz(IZ.kabarik(bicim(x, z, a, b, 28, 0.06, t), 0.05, ['#86aaa4', '#7fa3a3', '#a99a93', '#8bada6'][i], SU)), 0, -0.24, 0);
    });
    // Tuz yığınları (Çamaltı Tuzlası)
    [[4.75, 3.0, 0.42], [4.3, 2.85, 0.3], [5.05, 2.35, 0.3]].forEach(([x, z, b]) => k(IZ.koni(b, b * 0.8, 12, '#eeeae2', { doku: 'duz' }), x, -0.22, z));
    // Yapay üreme adası ve çamurdan yuvalar
    k(golgesiz(IZ.kabarik(bicim(-3.2, 1.9, 1.0, 0.5, 18, 0.1, 4), 0.1, '#998763', { doku: 'duz' })), 0, -0.21, 0);
    for (let i = 0; i < 9; i++) {
      const x = -3.95 + (i % 5) * 0.36 + (i > 4 ? 0.18 : 0), z = 1.72 + (i > 4 ? 0.34 : 0) + r() * 0.06;
      k(IZ.torna([[0.13, 0], [0.085, 0.1], [0.09, 0.12], [0.05, 0.1], [0, 0.09]], 8, '#8a7856', { doku: 'duz' }), x, -0.12, z);
      if (i % 3 === 1) { const y = ag(new THREE.IcosahedronGeometry(0.055, 1), '#b5b0a9'); y.scale.set(1.3, 1, 0.9); k(y, x, 0.03, z); }
    }
    [[-4.4, 1.5, 0.3], [-3.3, 1.12, 2.1], [-2.2, 2.6, 4.0], [-4.6, 2.4, 1.2], [-1.4, 1.4, 3.3], [-1.3, 1.85, 2.9], [0.7, 1.6, 0.8], [1.5, 2.2, 5.0], [1.0, 1.2, 2.6], [1.9, 1.75, 5.4], [2.6, 1.9, 3.7],
      [-3.4, 4.3, 1.9], [-3.7, 4.65, 2.3], [-1.3, 4.8, 0.2], [-2.6, 4.9, 3.6], [-1.9, 4.1, 5.4], [2.4, 4.3, 2.6], [3.7, 4.9, 4.4]]
      .forEach(([x, z, ry], i) => flamingo(g, x, -0.19, z, 0.56 + (i % 4) * 0.07, ry));
    // Tepeli pelikanlar
    [[4.3, 4.5, 0.4], [2.9, 1.2, 2.4], [-0.1, 4.1, 1.2]].forEach(([x, z, ry]) => {
      const p = new THREE.Group(), e = ekleyici(p), beyaz = '#e9e7e0', b = ag(new THREE.IcosahedronGeometry(0.17, 1), beyaz);
      b.scale.set(1.5, 0.75, 0.9);
      e(b, 0, 0.09, 0);
      p.add(uzuv([0.16, 0.1, 0], [0.25, 0.28, 0], 0.045, 0.032, beyaz), uzuv([0.25, 0.28, 0], [0.2, 0.42, 0], 0.032, 0.036, beyaz), uzuv([0.21, 0.43, 0], [0.5, 0.33, 0], 0.036, 0.01, '#b99a62'), uzuv([0.23, 0.39, 0], [0.42, 0.32, 0], 0.036, 0.012, '#c08048'));
      for (const s of [-1, 1]) { const w = ag(new THREE.IcosahedronGeometry(0.14, 1), '#cfcfc9'); w.scale.set(1.5, 0.55, 0.3); e(w, -0.05, 0.13, s * 0.12); }
      k(p, x, -0.19, z, ry);
    });
    // Ak balıkçıllar
    [[0.1, 1.3], [-0.5, 3.6], [4.9, 1.6]].forEach(([x, z], i) => {
      const p = new THREE.Group(), c = '#efeee8', b = ag(new THREE.IcosahedronGeometry(0.09, 1), c);
      b.scale.set(1.6, 0.75, 0.8); b.rotation.z = 0.35;
      p.add(koy(b, 0, 0.36, 0), uzuv([0.1, 0.4, 0], [0.12, 0.58, 0], 0.025, 0.018, c), uzuv([0.12, 0.58, 0], [0.18, 0.68, 0], 0.018, 0.022, c), uzuv([0.17, 0.68, 0], [0.31, 0.66, 0], 0.016, 0.004, '#b99a4a'));
      for (const s of [-0.03, 0.03]) p.add(golgesiz(cubuk([0, 0.3, s], [0.01, 0, s], 0.012, '#3a3a36')));
      k(p, x, -0.2, z, i * 2.2);
    });
    // Sazlıklar
    for (let i = 0; i < 36; i++) {
      const x = -5.3 + i * 0.3;
      if (Math.abs(x - 3.4) < 0.5) continue;
      sazlik(g, x, 0.1, -0.22 - r() * 0.75, 0.5 + r() * 0.35, i % 2 ? '#a39c66' : '#83905a');
    }
    for (const [x, z] of [[-0.45, 1.0], [-0.55, 2.3], [-0.4, 3.1], [0.35, 3.3], [5.2, 1.0], [-5.3, 3.3], [-5.2, 0.6]]) sazlik(g, x, -0.24, z, 0.6, '#83905a');
    // Gözlem kulesi: çapraz bağlı ayaklar, dış merdiven, tahta korkuluklu açık platform
    const kx = 3.4, kz = -2.6;
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) { g.add(cubuk([kx + dx * 0.8, 0.1, kz + dz * 0.8], [kx + dx * 0.66, 2.1, kz + dz * 0.66], 0.1, ahsap, T)); k(IZ.kutu(0.24, 0.12, 0.24, '#b5b0a2', { doku: 'beton' }), kx + dx * 0.8, 0.08, kz + dz * 0.8); }
    for (const s of [-1, 1]) for (const y of [0.3, 1.2]) {
      const a = 0.79 - y * 0.07, b = 0.79 - (y + 0.85) * 0.07;
      g.add(cubuk([kx - a, y, kz + s * a], [kx + b, y + 0.85, kz + s * b], 0.045, koyu, T), cubuk([kx + a, y, kz + s * a], [kx - b, y + 0.85, kz + s * b], 0.045, koyu, T), cubuk([kx + s * a, y, kz - a], [kx + s * b, y + 0.85, kz + b], 0.045, koyu, T), cubuk([kx - a, y + 0.02, kz + s * a], [kx + a, y + 0.02, kz + s * a], 0.05, koyu, T));
    }
    k(IZ.kutu(1.85, 0.09, 1.85, ahsap, T), kx, 2.1, kz);
    for (let i = 0; i < 4; i++) {
      const y = 2.2 + i * 0.105, c = i % 2 ? '#9a8468' : '#8d785e';
      for (const s of [-1, 1]) k(IZ.kutu(1.74, 0.085, 0.04, c, T), kx, y, kz + s * 0.85);
      k(IZ.kutu(0.04, 0.085, 1.64, c, T), kx + 0.85, y, kz); k(IZ.kutu(0.04, 0.085, 1.0, c, T), kx - 0.85, y, kz + 0.33);
    }
    for (const dx of [-0.82, 0, 0.82]) for (const dz of [-0.8, 0.8]) k(IZ.kutu(0.075, 0.48, 0.075, koyu, T), kx + dx, 2.19, kz + dz);
    for (const s of [-1, 1]) k(IZ.kutu(1.86, 0.05, 0.13, koyu, T), kx, 2.64, kz + s * 0.85); k(IZ.kutu(0.13, 0.05, 1.83, koyu, T), kx + 0.85, 2.64, kz);
    for (const z of [-0.98, -0.6]) {
      g.add(cubuk([kx - 2.3, 0.12, kz + z], [kx - 0.9, 2.12, kz + z], 0.06, koyu, T), cubuk([kx - 2.3, 0.55, kz + z], [kx - 0.9, 2.55, kz + z], 0.04, koyu, T));
      for (let i = 0; i < 5; i++) k(IZ.kutu(0.035, 0.42, 0.035, koyu, T), kx - 2.25 + i * 0.32, 0.18 + i * 0.457, kz + z);
    }
    for (let i = 0; i < 12; i++) k(IZ.kutu(0.15, 0.035, 0.36, ahsap, T), kx - 2.2 + i * 0.112, 0.24 + i * 0.16, kz - 0.79);
    kisi(g, kx + 0.35, 2.19, kz + 0.5, '#5b7f74');
    kisi(g, kx - 0.3, 2.19, kz + 0.5, '#8a5a4c');
    // Kazıklı ahşap yürüyüş yolu, gözlem platformu ve üç ayaklı dürbün
    const TH = ['#9a8468', '#8d785e', '#a38d70'];
    for (let i = 0; i < 24; i++) k(golgesiz(IZ.kutu(0.66, 0.045, 0.128, TH[i % 3], T)), kx, 0.14, -1.62 + i * 0.142);
    for (const s of [-0.24, 0.24]) k(IZ.kutu(0.06, 0.08, 3.4, koyu, T), kx + s, 0.06, 0.05);
    for (const z of [-0.6, 0.1, 0.85, 1.6, 2.35]) for (const s of [-0.28, 0.28]) k(IZ.silindir(0.04, 0.045, 0.5, 6, koyu, T), kx + s, -0.35, z);
    for (let i = 0; i < 6; i++) k(IZ.kutu(1.3, 0.045, 0.128, TH[i % 3], T), kx, 0.14, 1.79 + i * 0.142);
    korkuluk(g, [[kx - 0.32, 0.18, 0.0], [kx - 0.32, 0.18, 1.72], [kx - 0.62, 0.18, 1.75], [kx - 0.62, 0.18, 2.54], [kx + 0.62, 0.18, 2.54], [kx + 0.62, 0.18, 1.75], [kx + 0.32, 0.18, 1.72], [kx + 0.32, 0.18, 0.0]], 0.34, koyu, 0.42, 0.03);
    kisi(g, kx + 0.2, 0.18, 2.2, '#7c7f63');
    for (let i = 0; i < 3; i++) g.add(cubuk([kx - 0.25, 0.52, 2.2], [kx - 0.25 + Math.cos(i * 2.1) * 0.12, 0.18, 2.2 + Math.sin(i * 2.1) * 0.12], 0.018, '#3a3f45'));
    g.add(uzuv([kx - 0.25, 0.53, 2.08], [kx - 0.25, 0.56, 2.38], 0.025, 0.04, '#3a3f45'));
    // Ziyaretçi merkezi: iki katlı, badanalı, kırma kiremit çatılı ve bacalı ev; önünde ahşap revak
    const vx = -2.6, vz = -3.5, D2 = { doku: 'duz' };
    k(IZ.pahli(3.0, 1.95, 1.6, 0.03, '#e3dccb', { doku: 'siva' }), vx, 0.1, vz);
    k(IZ.kutu(3.1, 0.3, 1.7, '#a3977f', { doku: 'moloz' }), vx, 0.1, vz); k(IZ.kutu(3.06, 0.06, 1.66, '#cfc5ae', D2), vx, 1.13, vz);
    k(IZ.kutu(3.5, 0.06, 2.1, '#8d785e', T), vx, 2.03, vz); k(kirmaCati(3.6, 0.78, 2.2, '#a9694f'), vx, 2.08, vz);
    k(IZ.kutu(0.28, 0.7, 0.28, '#e3dccb', D2), vx + 0.85, 2.3, vz + 0.2); k(IZ.kutu(0.36, 0.06, 0.36, '#a9694f', D2), vx + 0.85, 3.0, vz + 0.2);
    for (const y of [0.48, 1.35]) {
      for (const x of [-1.05, -0.62, 0.62, 1.05]) pencere(g, vx + x, y, vz + 0.8, 0.28, 0.44, 0, '#6f5b45');
      for (const x of [-0.9, 0, 0.9]) pencere(g, vx + x, y, vz - 0.8, 0.3, 0.44, Math.PI, '#6f5b45');
      for (const s of [-1, 1]) pencere(g, vx + s * 1.5, y, vz, 0.34, 0.42, (s * Math.PI) / 2, '#6f5b45');
    }
    kapi(g, vx, 0.1, vz + 0.81, 0.5, 0.76, 0, '#5f6f62', '#6f5b45'); pencere(g, vx, 1.35, vz + 0.8, 0.3, 0.44, 0, '#6f5b45');
    k(IZ.kutu(3.1, 0.07, 0.6, ahsap, T), vx, 0.1, vz + 1.2);
    for (const x of [-1.45, -0.5, 0.5, 1.45]) k(IZ.kutu(0.07, 0.8, 0.07, koyu, T), vx + x, 0.16, vz + 1.45);
    k(IZ.kutu(3.1, 0.07, 0.07, koyu, T), vx, 0.95, vz + 1.45);
    const sc = IZ.kutu(3.25, 0.05, 0.75, '#a9694f', { doku: 'kiremit' }); sc.rotation.x = 0.2; k(sc, vx, 1.05, vz + 1.3);
    k(dosek(1.0, 2.3, '#c2b48e', 'duz'), -0.45, 0.115, -2.4);
    k(dosek(4.6, 0.5, '#c2b48e', 'duz', 0.035), 0.6, 0.12, -1.5);
    bilgiPanosu(g, -0.6, 0.12, -1.05, 0.2);
    // Küçük çatılı ahşap yön levhaları
    for (const [x, z, ry] of [[1.7, -1.0, 0.15], [-4.6, -1.15, -0.2]]) {
      const p = new THREE.Group(), e = ekleyici(p);
      for (const s of [-0.34, 0.34]) e(IZ.kutu(0.06, 0.8, 0.06, koyu, T), s, 0, 0); e(IZ.kutu(0.7, 0.34, 0.04, '#8d785e', T), 0, 0.36, 0); for (let i = 0; i < 3; i++) e(golgesiz(IZ.kutu(0.5 - i * 0.1, 0.03, 0.05, '#d8ceb4')), 0, 0.44 + i * 0.08, 0);
      e(besikCati(0.34, 0.14, 0.86, '#6f5b45', '#6f5b45'), 0, 0.8, 0, Math.PI / 2); k(p, x, 0.1, z, ry);
    }
    kisi(g, -0.1, 0.14, -1.7, '#4b6685');
    kisi(g, 0.4, 0.14, -1.45, '#8f5a72');
    agaclar(g, [[-4.9, -4.5, 0.8], [0.4, -4.6, 0.9], [1.5, -4.0, 0.7], [5.0, -4.6, 0.85]]);
    // Ilgın çalıları
    for (const [x, z] of [[-5.0, -1.7], [-4.7, -2.2], [1.4, -2.7], [5.1, -1.4], [4.95, -3.4], [0.2, -3.4]]) { cali(g, x, 0.1, z, 0.24, '#8b8f66'); cali(g, x + 0.2, 0.1, z + 0.12, 0.17, '#a08a7a'); }

    // Lagün üstünde süzülen flamingolar: kanatları çırpan canlı parçalar
    const ucanlar = [0, 1, 2].map((i) => {
      const u = new THREE.Group(), pembe = '#dfa8ab', b = ag(new THREE.IcosahedronGeometry(0.075, 1), pembe);
      b.scale.set(1.9, 0.75, 0.8);
      u.add(koy(b, 0, 0, 0), uzuv([0.12, 0.02, 0], [0.42, 0.04, 0], 0.022, 0.014, pembe), uzuv([0.42, 0.045, 0], [0.51, 0.005, 0], 0.024, 0.008, '#3a2a2a'), uzuv([-0.11, 0, 0], [-0.48, 0.02, 0], 0.013, 0.008, '#b8707c'));
      const kanat = [-1, 1].map((yon) => {
        const w = new THREE.Group();
        w.add(koy(kanatLevha([[0.1, 0], [0.09, 0.24], [-0.05, 0.24], [-0.1, 0]], yon, '#cf7480'), 0, 0.03, 0), koy(kanatLevha([[0.09, 0.24], [0.0, 0.5], [-0.05, 0.48], [-0.05, 0.24]], yon, '#2e2a2c'), 0, 0.03, 0));
        u.add(canliYap(w));
        return w;
      });
      g.add(canliYap(u));
      return { k: u, kanat, faz: i * 0.35 };
    });
    g.userData.guncelle = (t) => {
      ucanlar.forEach((o, i) => {
        const a = t * 0.45 - o.faz;
        o.k.position.set(Math.cos(a) * 3.8, 3.5 + i * 0.25 + Math.sin(t + i) * 0.2, 2.4 + Math.sin(a) * 2.6);
        o.k.rotation.y = Math.atan2(-Math.cos(a) * 2.6, -Math.sin(a) * 3.8);
        const c = Math.sin(t * 7 + i) * 0.5;
        o.kanat[0].rotation.x = c;
        o.kanat[1].rotation.x = -c;
      });
    };
    g.userData.guncelle(0);
    return g;
  }
  function kanatLevha(p, yon, renk) { return IZ.kabarik(p.map(([x, z]) => [x, z * yon]), 0.015, renk, { doku: 'duz' }); }

  // ---------- İzmir Doğal Yaşam Parkı ----------
  function dogalYasam() {
    const g = new THREE.Group(), k = ekleyici(g), ahsap = '#94795a', koyu = '#6f5b45', T = { doku: 'ahsap' };
    k(IZ.torna([[5.9, 0], [5.9, 0.05], [5.75, 0.1], [0, 0.1]], 40, '#8a9a66', { doku: 'cim' }), 0, 0, 0);
    k(dosek(0.9, 2.2, '#c9bd9f'), -1.4, 0.1, 4.0);
    const yol = new THREE.Shape(); yol.absarc(0, 0, 3.25, 0, TAU, false);
    const ic = new THREE.Path(); ic.absarc(0, 0, 2.8, 0, TAU, true); yol.holes.push(ic);
    k(golgesiz(ag(new THREE.ExtrudeGeometry(yol, { depth: 0.02, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2), '#c9bd9f', { doku: 'parke' })), -1.9, 0.1, -0.4);
    // Afrika savanı
    const sx = -1.9, sz = -0.4;
    k(golgesiz(IZ.silindir(2.72, 2.72, 0.05, 36, '#c0aa78', { doku: 'duz' })), sx, 0.1, sz);
    [[-2.9, -1.4, 0.8, 0.5], [-1.0, 0.9, 0.9, 0.5], [-3.2, 0.7, 0.6, 0.6]].forEach(([x, z, a, b], i) => k(golgesiz(IZ.kabarik(bicim(x, z, a, b, 14, 0.2, 60 + i), 0.03, '#a69a62', { doku: 'cim' })), 0, 0.145, 0));
    korkuluk(g, halkaNokta(sx, 0.12, sz, 2.72, 2.72, 26), 0.32, koyu, 1, 0.045);
    zurafa(g, -2.9, -1.1, 0.85, 0.5);
    zurafa(g, -1.0, 0.7, 0.7, 2.6);
    // Akasya: şemsiye taçlı savan ağacı
    [[-3.55, 0.8, 1.0], [-0.75, -2.0, 0.85]].forEach(([x, z, s]) => {
      const dal = (a, b, r1, r2) => g.add(uzuv([x + a[0] * s, 0.12 + a[1] * s, z + a[2] * s], [x + b[0] * s, 0.12 + b[1] * s, z + b[2] * s], r1 * s, r2 * s, '#75624c'));
      dal([0, 0, 0], [0.1, 1.0, 0], 0.08, 0.05);
      for (const q of [[0.55, 1.7, 0.1], [-0.4, 1.72, -0.15], [0.1, 1.78, 0.35], [0.15, 1.76, -0.4]]) dal([0.1, 0.96, 0], q, 0.045, 0.02);
      [[0.55, 1.72, 0.1, 0.55], [-0.4, 1.77, -0.12, 0.52], [0.08, 1.88, 0.05, 0.6], [0.1, 1.8, 0.42, 0.42], [0.15, 1.78, -0.42, 0.45]].forEach(([a, y, b, R]) => { const t = ag(new THREE.IcosahedronGeometry(R * s, 1), '#6b7a45', { doku: 'yaprak' }); t.scale.y = 0.26; k(t, x + a * s, 0.12 + y * s, z + b * s); });
    });
    // Zebralar
    [[-1.9, -1.5, 0.4], [-2.4, 0.9, 2.4], [-3.3, -0.1, 5.2]].forEach(([x, z, ry]) => {
      const a = new THREE.Group(), b = '#e2dfd6', s = '#2f2d2b', gv = ag(new THREE.IcosahedronGeometry(0.17, 1), b);
      gv.scale.set(1.55, 0.95, 0.75);
      a.add(koy(gv, 0, 0.44, 0));
      for (let i = 0; i < 6; i++) { const q = -0.2 + i * 0.075, R = 0.165 * Math.sqrt(1 - Math.pow(q / 0.27, 2)) + 0.004, h = IZ.silindir(R, R, 0.03, 10, s); h.scale.set(0.98, 1, 0.77); h.rotation.z = Math.PI / 2; a.add(golgesiz(koy(h, q + 0.015, 0.44, 0))); }
      for (const x of [-0.18, 0.17]) for (const q of [-0.065, 0.065]) { a.add(uzuv([x, 0.4, q], [x + 0.015, 0.2, q], 0.045, 0.024, b), uzuv([x + 0.015, 0.2, q], [x, 0, q], 0.022, 0.018, b)); for (const y of [0.1, 0.2]) a.add(golgesiz(koy(IZ.kutu(0.048, 0.025, 0.048, s), x + 0.01, y, q))); }
      a.add(uzuv([0.2, 0.48, 0], [0.36, 0.72, 0], 0.075, 0.048, b), uzuv([0.34, 0.74, 0], [0.5, 0.63, 0], 0.052, 0.035, b), uzuv([0.48, 0.64, 0], [0.54, 0.6, 0], 0.036, 0.03, s), cubuk([0.17, 0.62, 0], [0.33, 0.82, 0], 0.035, s), cubuk([-0.25, 0.5, 0], [-0.31, 0.24, 0], 0.022, s));
      for (const q of [-0.035, 0.035]) a.add(koy(IZ.koni(0.02, 0.07, 4, b), 0.34, 0.77, q));
      k(a, x, 0.14, z, ry);
    });
    k(golgesiz(IZ.kabarik(bicim(-1.6, -0.35, 0.55, 0.35, 16, 0.12, 6), 0.03, SUR, SU)), 0, 0.14, 0);
    for (const [x, z, b] of [[-1.0, -0.5, 0.2], [-4.2, -1.0, 0.24], [-3.0, -2.3, 0.2], [-2.75, -2.4, 0.13]]) kaya(g, x, 0.13, z, b, '#a58f6d');
    // Asya filleri bölümü: kaya duvarlı alan, su çukuru, kütük, gölgelik
    k(golgesiz(IZ.silindir(1.95, 1.95, 0.05, 28, '#b3a079', { doku: 'duz' })), 2.9, 0.1, -1.6);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; kaya(g, 2.9 + Math.cos(a) * 1.98, 0.08, -1.6 + Math.sin(a) * 1.98, 0.13 + ((i * 7) % 5) * 0.022, i % 2 ? '#9d9382' : '#8a8274'); }
    fil(g, 2.4, -1.7, 0.95, -0.5);
    fil(g, 3.4, -0.6, 0.58, 0.9);
    k(golgesiz(IZ.kabarik(bicim(3.9, -2.0, 0.5, 0.5, 18, 0.08, 3), 0.03, SUR, SU)), 0, 0.14, 0);
    k(cardak(1.0, 1.3, 0.9, koyu), 2.7, 0.14, -2.85);
    // Göl, flamingolar, ada
    golet(g, 0.1, 2.3, 2.7, 1.9, 1.35, 0.07, 12);
    [[1.3, 2.3, 0.6, 0.4], [1.7, 3.1, 0.66, 2.2], [3.3, 2.2, 0.56, 4.0], [0.95, 2.9, 0.55, 1.2], [1.5, 2.65, 0.6, 5.1]].forEach(([x, z, s, ry]) => flamingo(g, x, 0.16, z, s, ry));
    k(golgesiz(IZ.kabarik(bicim(2.7, 3.0, 0.5, 0.38, 14, 0.1, 8), 0.14, '#7d9160', { doku: 'cim' })), 0, 0.1, 0);
    palmiye(g, 2.7, 0.22, 3.0, 0.7);
    ordek(g, 2.2, 0.17, 2.0, 0.7); ordek(g, 2.5, 0.17, 1.8, 0.9, '#7c6e60'); ordek(g, 3.7, 0.17, 3.0, 2.0);
    for (const a of [0.1, 0.35, 0.6, 0.85, 5.2, 5.5, 5.8]) sazlik(g, 2.3 + Math.cos(a) * 2.02, 0.1, 2.7 + Math.sin(a) * 1.45, 0.5);
    // Sazdan çatılı barınaklar
    [[-0.4, -4.3, 0.75, 0.4], [1.0, 0.75, 0.42, -1.4]].forEach(([x, z, r, ry]) => {
      k(IZ.silindir(r, r * 1.04, 0.8, 16, '#cdbb94', { doku: 'siva' }), x, 0.1, z);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k(IZ.silindir(0.03, 0.03, 0.85, 5, koyu), x + Math.cos(a) * r * 1.2, 0.1, z + Math.sin(a) * r * 1.2); }
      k(IZ.torna([[r * 1.5, 0], [r * 1.1, 0.32 * r], [r * 1.14, 0.36 * r], [r * 0.7, 0.74 * r], [r * 0.74, 0.78 * r], [0.05, 1.45 * r], [0.03, 1.6 * r], [0, 1.6 * r]], 18, '#a08a5e', T), x, 0.86, z);
      const kp = new THREE.Group(); kapi(kp, 0, 0, r + 0.02, 0.3, 0.6, 0, '#4a3a2c', koyu); k(kp, x, 0.1, z, ry);
    });
    // Maymun adası: tırmanma direkleri ve halatlar
    const mx = -3.9, mz = 3.35;
    k(golgesiz(IZ.silindir(0.85, 0.85, 0.05, 20, SUR, SU)), mx, 0.1, mz);
    k(IZ.silindir(0.45, 0.55, 0.22, 12, '#7d9160', { doku: 'cim' }), mx, 0.1, mz);
    for (const [x, z, h] of [[-0.25, -0.15, 1.3], [0.28, 0, 1.5], [-0.05, 0.28, 1.1]]) k(IZ.silindir(0.035, 0.045, h, 6, ahsap, T), mx + x, 0.3, mz + z);
    for (const [a, b] of [[[-0.25, 1.5, -0.15], [0.28, 1.65, 0]], [[0.28, 1.45, 0], [-0.05, 1.32, 0.28]]]) { const o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.14, (a[2] + b[2]) / 2]; g.add(golgesiz(IZ.boru([a, o, b].map((q) => [mx + q[0], q[1], mz + q[2]]), 0.016, '#a8987a'))); }
    for (const [x, y, z] of [[0.28, 1.86, 0], [-0.12, 0.4, 0.0], [0.05, 0.4, -0.2]]) { const b = ag(new THREE.IcosahedronGeometry(0.06, 1), '#6b553f'); b.scale.y = 1.25; k(b, mx + x, y, mz + z); k(ag(new THREE.IcosahedronGeometry(0.042, 1), '#8a6d50'), mx + x + 0.02, y + 0.1, mz + z); }
    // Giriş takı ve gişe
    const gx = -1.4, gz = 4.85;
    for (const s of [-1, 1]) { k(IZ.pahli(0.5, 0.55, 0.42, 0.03, '#a3977f', { doku: 'moloz' }), gx + s * 1.1, 0.1, gz); k(IZ.silindir(0.1, 0.12, 1.65, 9, ahsap, T), gx + s * 1.1, 0.6, gz); g.add(cubuk([gx + s * 1.1, 1.4, gz], [gx + s * 0.75, 1.75, gz], 0.07, ahsap, T)); }
    for (const y of [1.72, 2.2]) k(IZ.kutu(2.9, 0.09, 0.1, koyu, T), gx, y, gz);
    for (const s of [-0.7, 0.7]) k(IZ.kutu(0.03, 0.12, 0.03, '#3f4648'), gx + s, 1.64, gz + 0.1);
    k(IZ.kutu(1.75, 0.4, 0.06, '#7f6a50', T), gx, 1.25, gz + 0.1);
    yazi(g, 'DOĞAL YAŞAM', gx, 1.355, gz + 0.145, 0.18, '#e6dcc0', 0);
    k(besikCati(0.75, 0.3, 3.0, '#a08a5e', '#94795a', T), gx, 2.29, gz, Math.PI / 2);
    k(IZ.pahli(0.7, 0.8, 0.6, 0.03, '#ddd2ba', { doku: 'siva' }), gx + 2.15, 0.1, 4.65);
    pencere(g, gx + 2.15, 0.45, 4.96, 0.4, 0.28, 0, koyu);
    k(kirmaCati(1.0, 0.3, 0.9, '#a08a5e', T), gx + 2.15, 0.9, 4.65);
    [[-1.7, 4.0, '#8a5a4c'], [-1.2, 3.7, '#4b6685'], [1.05, -1.0, '#b3935a'], [0.9, -0.5, '#8f5a72'], [1.9, 0.9, '#557d74'], [-1.9, 5.3, '#75627f']].forEach(([x, z, c]) => kisi(g, x, 0.12, z, c));
    bank(g, 0.35, 0.1, 1.9, 0.3);
    lamba(g, -0.7, 0.1, 3.5, 1.3);
    agaclar(g, [[-4.7, -2.6, 0.9], [-5.1, 1.5, 0.8], [0.4, 4.9, 0.7], [4.8, 0.9, 0.85], [1.5, -4.6, 0.9]]);
    camlar(g, [[-2.5, -4.6, 0.85], [4.6, -3.3, 0.85], [2.8, -4.4, 0.75]]);
    return g;
  }

  // ---------- İzmir Atatürk Organize Sanayi Bölgesi ----------
  function aosb() {
    const g = new THREE.Group(), k = ekleyici(g), M = { doku: 'metal' }, B = { doku: 'beton' }, celik = '#7d8385';
    k(IZ.pahli(11.4, 0.1, 9.8, 0.03, '#b7b2a4', B), 0, 0, 0);
    k(dosek(11.36, 1.1, '#6f7276', 'asfalt'), 0, 0.1, 0.5);
    for (let x = -5.2; x < 5.4; x += 0.8) k(golgesiz(IZ.kutu(0.4, 0.015, 0.04, '#dcdad0')), x, 0.13, 0.5);
    for (const z of [-0.12, 1.12]) k(IZ.kutu(11.36, 0.06, 0.1, '#cfc9ba', B), 0, 0.1, z);

    // Testere dişi (şed) çatılı fabrika holü: dik yüzler camlı
    function fabrika(x, z, w, d, renk, n, serit) {
      const b = new THREE.Group(), e = ekleyici(b), h = 1.5, p = w / n;
      e(IZ.kutu(w, h, d, renk, M), 0, 0, 0);
      e(IZ.kutu(w + 0.08, 0.4, d + 0.08, '#a56f58', { doku: 'tugla' }), 0, 0, 0);
      e(IZ.kutu(w + 0.1, 0.05, d + 0.1, '#bdb8aa', B), 0, 0.4, 0);
      e(IZ.kutu(w + 0.06, 0.1, d + 0.06, serit), 0, h - 0.12, 0);
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 + i * p;
        e(yukselt([[0, 0], [p, 0], [p - 0.05, 0.62]], d, renk, M), x0, h, 0);
        const c = IZ.kutu(Math.hypot(p, 0.62) + 0.06, 0.05, d + 0.12, '#9aa1a2', { doku: 'kursun' }); c.rotation.z = Math.atan2(0.62, p - 0.05);
        e(c, x0 + p / 2 - 0.03, h + 0.3, 0);
        const cm = camKutu(0.04, 0.42, d - 0.3); cm.rotation.z = 0.08; e(cm, x0 + p - 0.005, h + 0.1, 0);
        for (let q = -d / 2 + 0.3; q < d / 2; q += 0.4) e(golgesiz(IZ.kutu(0.025, 0.46, 0.03, '#c9cdcb')), x0 + p + 0.015, h + 0.08, q);
        for (const s of [-1, 1]) {
          const cz = s * (d / 2 + 0.01);
          e(camKutu(p * 0.66, 0.36, 0.05), x0 + p / 2, 0.8, cz);
          for (let q = -1; q <= 1; q++) e(golgesiz(IZ.kutu(0.025, 0.36, 0.03, '#d6d8d3')), x0 + p / 2 + q * p * 0.17, 0.8, cz + s * 0.03);
          e(golgesiz(IZ.kutu(p * 0.66, 0.025, 0.035, '#d6d8d3')), x0 + p / 2, 0.97, cz + s * 0.03);
          e(IZ.kutu(p * 0.72, 0.04, 0.1, '#bdb8aa'), x0 + p / 2, 0.76, cz + s * 0.03);
          e(IZ.kutu(0.09, h, 0.09, '#a3aaac', M), x0, 0, s * (d / 2 + 0.03));
        }
      }
      const kz = z < 0 ? 1 : -1;
      for (const a of [-0.25, 0.25]) {
        e(IZ.kutu(0.66, 0.72, 0.05, '#cfc9ba'), w * a, 0, kz * (d / 2 + 0.055));
        for (let i = 0; i < 6; i++) e(golgesiz(IZ.kutu(0.56, 0.095, 0.04, i % 2 ? '#7f898e' : '#77828a', M)), w * a, 0.02 + i * 0.108, kz * (d / 2 + 0.085));
        e(IZ.kutu(0.84, 0.04, 0.36, serit, M), w * a, 0.76, kz * (d / 2 + 0.2));
      }
      g.add(koy(b, x, 0.1, z));
    }
    fabrika(-2.8, -2.55, 5.0, 3.5, '#d3cebf', 4, '#4a6a86');
    fabrika(3.3, -2.8, 3.4, 3.0, '#c4c9ca', 3, '#96544a');
    fabrika(-3.0, 3.1, 4.4, 2.6, '#d2c8b0', 3, '#5b7f74');
    // Tuğla baca
    k(IZ.pahli(0.9, 0.35, 0.9, 0.04, '#a99a7b', { doku: 'tas' }), 0.7, 0.1, -3.6);
    k(IZ.torna([[0.36, 0], [0.33, 0.5], [0.22, 3.7], [0.27, 3.78], [0.27, 3.92], [0.22, 3.98], [0.22, 4.12], [0.15, 4.12], [0.15, 3.9], [0, 3.9]], 16, '#a56f58', { doku: 'tugla' }), 0.7, 0.42, -3.6);
    for (const y of [1.2, 2.1, 3.0]) k(golgesiz(IZ.silindir(0.362 - y * 0.034, 0.366 - y * 0.034, 0.05, 16, '#5f5a55', M)), 0.7, 0.42 + y, -3.6);
    // Silolar, geçit köprüsü, konveyör
    for (const x of [1.35, 2.5, 3.65]) {
      for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; k(IZ.kutu(0.07, 0.6, 0.07, '#6d747a'), x + Math.cos(a) * 0.42, 0.1, 2.5 + Math.sin(a) * 0.42); }
      k(IZ.torna([[0.08, 0], [0.5, 0.42], [0.52, 0.45], [0.52, 1.95], [0.44, 2.08], [0.14, 2.3], [0.14, 2.4], [0, 2.4]], 20, '#c0c5c6', M), x, 0.32, 2.5);
      for (const y of [0.85, 1.2, 1.55, 1.9, 2.2]) k(golgesiz(IZ.silindir(0.535, 0.535, 0.025, 20, '#9da4a6', M)), x, y, 2.5);
      for (const s of [-0.09, 0.09]) g.add(golgesiz(cubuk([x + s, 0.1, 3.06], [x + s, 2.4, 3.06], 0.02, '#8d8464')));
      for (let y = 0.25; y < 2.4; y += 0.2) k(golgesiz(IZ.kutu(0.18, 0.015, 0.02, '#8d8464')), x, y, 3.06);
    }
    k(IZ.kutu(3.0, 0.04, 0.3, celik, M), 2.5, 2.73, 2.5);
    korkuluk(g, [[1.02, 2.77, 2.63], [3.98, 2.77, 2.63]], 0.24, '#a8955a', 0.4, 0.02);
    g.add(cubuk([4.0, 2.8, 2.5], [5.2, 0.45, 2.5], 0.16, '#8f9ba3', M), cubuk([4.6, 0.1, 2.5], [4.6, 1.6, 2.5], 0.07, '#6d747a'));
    k(IZ.pahli(0.5, 0.45, 0.5, 0.04, '#6d7a84', M), 5.2, 0.1, 2.5);
    // Su kulesi
    const wx = 4.9, wz = 4.0;
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(cubuk([wx + a * 0.42, 0.1, wz + b * 0.42], [wx + a * 0.28, 2.45, wz + b * 0.28], 0.055, celik));
    for (const y of [0.3, 1.0, 1.7]) {
      const a = 0.42 - (y - 0.1) * 0.061, b = 0.42 - (y + 0.6) * 0.061;
      for (const s of [-1, 1]) g.add(golgesiz(cubuk([wx - a, y, wz + s * a], [wx + b, y + 0.7, wz + s * b], 0.022, celik)), golgesiz(cubuk([wx + a, y, wz + s * a], [wx - b, y + 0.7, wz + s * b], 0.022, celik)), golgesiz(cubuk([wx + s * a, y, wz - a], [wx + s * b, y + 0.7, wz + b], 0.022, celik)), golgesiz(cubuk([wx + s * a, y, wz - a], [wx + s * a, y, wz + a], 0.03, celik)));
    }
    k(IZ.torna([[0, 0], [0.35, 0.05], [0.55, 0.2], [0.58, 0.3], [0.58, 0.75], [0.62, 0.78], [0.4, 0.98], [0.08, 1.08], [0, 1.18]], 20, '#8fa3ad', M), wx, 2.36, wz);
    k(IZ.silindir(0.05, 0.05, 2.3, 8, '#8fa3ad'), wx, 0.1, wz);
    // Boru köprüsü (yolun üstünden)
    for (const z of [-0.35, 1.35]) { for (const s of [-0.22, 0.22]) k(IZ.kutu(0.06, 1.5, 0.06, '#8d9496'), -0.05 + s, 0.1, z); k(IZ.kutu(0.62, 0.06, 0.08, '#8d9496'), -0.05, 1.6, z); }
    [['#a8955a', -0.15], ['#7a929c', 0.02], ['#96665a', 0.16]].forEach(([c, x]) => g.add(IZ.boru([[-0.05 + x, 0.9, -1.0], [-0.05 + x, 1.66, -0.85], [-0.05 + x, 1.72, -0.5], [-0.05 + x, 1.72, 1.45], [-0.05 + x, 1.66, 1.75], [-0.05 + x, 0.1, 1.85]], 0.052, c, M)));
    // Kamyonlar, forklift, paletler, çalışanlar
    kamyon(g, -2.2, 0.25, '#96544a', 0);
    kamyon(g, 3.0, 0.78, '#4a6a86', Math.PI);
    araba(g, 4.9, 0.25, '#c9c9c2', 0);
    for (const [x, z] of [[-0.4, 3.0], [-0.4, 3.6], [0.15, 3.3]]) { k(IZ.kutu(0.42, 0.06, 0.42, '#94795a', { doku: 'ahsap' }), x, 0.1, z); for (let i = 0; i < 6; i++) k(IZ.kutu(0.185, 0.17, 0.185, i % 2 ? '#b39a76' : '#a68c67'), x + (i % 2 ? 0.1 : -0.1), 0.16 + (i > 3 ? 0.17 : 0), z + (i % 4 < 2 ? 0.1 : -0.1)); }
    const f = new THREE.Group(), fe = ekleyici(f);
    fe(IZ.pahli(0.4, 0.2, 0.26, 0.03, '#c29a42'), 0, 0.08, 0);
    for (const x of [-0.12, 0.14]) for (const z of [-0.1, 0.1]) fe(IZ.kutu(0.025, 0.32, 0.025, '#2b2b2b'), x, 0.26, z);
    fe(IZ.kutu(0.32, 0.03, 0.26, '#3a3f45'), 0.01, 0.57, 0);
    for (const z of [-0.08, 0.08]) { fe(IZ.kutu(0.03, 0.62, 0.03, '#3a3f45'), 0.23, 0.04, z); fe(IZ.kutu(0.26, 0.02, 0.04, '#3a3f45'), 0.37, 0.1, z); }
    for (const x of [-0.12, 0.14]) { const t = IZ.silindir(0.07, 0.07, 0.3, 8, '#2b2b2b'); t.rotation.x = Math.PI / 2; fe(t, x, 0.07, -0.15); }
    k(f, 0.2, 0.1, 2.35, 0.6);
    kisi(g, 0.7, 0.1, 2.0, '#c77a3c'); kisi(g, -0.6, 0.1, 2.3, '#4a6a86'); kisi(g, 0.9, 0.1, -0.5, '#c77a3c');
    bayrak(g, -5.2, 1.6, 2.8);
    yazi(g, 'AOSB', -3.0, 1.17, 1.7, 0.2, '#4a6a86', Math.PI);
    agaclar(g, [[5.1, 1.55, 0.65], [0.5, 4.4, 0.75], [2.2, 4.4, 0.65], [-0.45, 4.45, 0.65], [5.35, -4.5, 0.65]]);
    for (const x of [-3.6, -1.2, 1.6, 4.2]) lamba(g, x, 0.1, 1.2, 1.5);
    // Bacadan çıkan duman
    const dumanlar = [0, 1, 2, 3].map(() => {
      const d = new THREE.Group();
      [[0, 0, 0, 0.28], [0.22, 0.08, 0.05, 0.2], [-0.18, 0.05, -0.1, 0.19], [0.05, 0.2, 0.05, 0.18]].forEach(([x, y, z, r]) => d.add(koy(buharTopu(r), x, y, z)));
      g.add(canliYap(d));
      return d;
    });
    g.userData.guncelle = (t) => {
      dumanlar.forEach((d, i) => {
        const u = (t * 0.2 + i / 4) % 1;
        d.position.set(0.7 + u * u * 1.5, 4.6 + u * 2.3, -3.6);
        d.rotation.y = t * 0.3 + i;
        d.scale.setScalar((0.45 + u) * (u > 0.75 ? (1 - u) / 0.25 : 1) + 0.001);
      });
    };
    g.userData.guncelle(0);
    return g;
  }

  // ---------- Adnan Menderes Havalimanı ----------
  function havalimani() {
    const g = new THREE.Group(), k = ekleyici(g), beyaz = '#e9ebea', celik = '#8d9496', cizgi = '#dcdad0', M = { doku: 'duz' }, B = { doku: 'beton' };
    const CEPHE = { isik: '#ffd994', puruz: 0.2, doku: 'cam' }, CEPHER = '#4f8a84';
    k(IZ.pahli(19, 0.1, 12.4, 0.03, '#9ea678', { doku: 'cim' }), 0, 0, 0);
    // Pist (güneyde, doğu-batı doğrultusunda): banket, eşik, orta çizgi, teker izleri, kenar ışıkları
    k(dosek(18.6, 1.9, '#83857f', 'asfalt'), 0, 0.1, 4.6);
    k(dosek(18.4, 1.6, '#55585b', 'asfalt', 0.05), 0, 0.1, 4.6);
    const boya = (w, d, x, z, renk) => k(golgesiz(IZ.kutu(w, 0.015, d, renk || cizgi)), x, 0.155, z);
    for (let x = -5.6; x <= 5.61; x += 0.8) boya(0.42, 0.05, x, 4.6);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 12; i++) boya(0.62, 0.06, s * 8.75, 3.94 + i * 0.12);
      boya(18.3, 0.035, 0, 4.6 + s * 0.75);
      for (const z of [-0.3, 0.3]) boya(0.7, 0.13, s * 6.75, 4.6 + z);
      for (let i = 0; i < 3; i++) for (const z of [-0.45, 0.45]) boya(0.35, 0.04, s * (5.9 - i * 0.7), 4.6 + z);
      for (let x = -9; x <= 9.01; x += 1.5) k(golgesiz(IZ.kutu(0.06, 0.08, 0.06, '#efe0b0', { isik: '#ffdf8a', guc: 1.6 })), x, 0.13, 4.6 + s * 0.88);
    }
    const no = new THREE.Group(); yazi(no, '34', 0, -0.25, 0, 0.5, cizgi, 0); no.rotation.set(-Math.PI / 2, 0, Math.PI / 2); no.position.set(7.75, 0.135, 4.6); g.add(no);
    // Taksi yolları ve apron; sarı kılavuz çizgileri, beton derzleri
    k(dosek(18.4, 0.8, '#686b6c', 'asfalt'), 0, 0.1, 2.7);
    for (const x of [-8.2, 0, 8.2]) k(dosek(0.8, 0.62, '#686b6c', 'asfalt'), x, 0.1, 3.38);
    k(dosek(12.4, 3.75, '#a6a59b', 'beton'), -1.8, 0.1, 0.42);
    const serit = (w, d, x, z, renk, y) => k(golgesiz(IZ.kutu(w, 0.012, d, renk)), x, y || 0.14, z);
    for (let x = -7.4; x < 4.4; x += 0.8) serit(0.015, 3.7, x, 0.42, '#8b8a81', 0.125);
    for (let z = -1.0; z < 2.2; z += 0.8) serit(12.3, 0.015, -1.8, z, '#8b8a81', 0.125);
    serit(18.2, 0.035, 0, 2.7, '#c9a53f');
    for (const x of [-8.2, 0, 8.2]) serit(0.035, 1.0, x, 3.2, '#c9a53f');
    const PARK = [-5.6, -2.95, -0.3, 2.3];
    for (const x of PARK) { serit(0.035, 2.9, x, 1.2, '#c9a53f'); serit(0.4, 0.035, x, -0.25, '#c9a53f'); }
    for (const x of [-6.95, -4.28, -1.63, 1.0, 3.6]) serit(0.03, 2.4, x, 0.3, cizgi);

    // Cam cepheli terminal gövdesi: beton subasman, doğramalar, kat silmesi
    const tx = -3.2, tz = -2.75, W = 6.6;
    function camCephe(x, z, w, d, h, n) {
      k(IZ.pahli(w + 0.12, 0.45, d + 0.12, 0.02, '#c5c3b9', B), x, 0.1, z);
      k(golgesiz(IZ.kutu(w, h, d, CEPHER, CEPHE)), x, 0.5, z);
      for (const s of [-1, 1]) {
        for (let i = 0; i <= n; i++) k(golgesiz(IZ.kutu(0.032, h, 0.05, beyaz)), x - w / 2 + (i * w) / n, 0.5, z + s * (d / 2 + 0.015));
        for (const y of [0.45, 0.72]) k(golgesiz(IZ.kutu(w, 0.028, 0.045, beyaz)), x, 0.5 + h * y, z + s * (d / 2 + 0.015));
        k(IZ.kutu(w + 0.06, 0.09, 0.14, '#cfd2d0'), x, 0.5 + h * 0.2, z + s * (d / 2 + 0.03));
        for (let i = 0; i <= 6; i++) k(golgesiz(IZ.kutu(0.05, h, 0.032, beyaz)), x + s * (w / 2 + 0.015), 0.5, z - d / 2 + (i * d) / 6);
      }
    }
    // İç hatlar terminali: kenetli gri metal çatı, baklava ışıklıklar ve çatıdan taşan üç basık kubbe
    camCephe(tx, tz, W, 2.0, 1.25, 18);
    const cati = (u, v) => 0.52 * (1 - Math.pow(Math.abs(v) * 2, 1.7));
    k(dalgaliCati(W + 0.7, 3.4, 2, 14, cati, 0.07, '#a9b0b2', M), tx, 1.8, tz);
    for (let i = 0; i <= 18; i++) k(golgesiz(dalgaliCati(0.022, 3.38, 1, 8, (u, v) => cati(u, v) + 0.022, 0.03, '#8b9396', M)), tx - 3.6 + i * 0.4, 1.8, tz);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const x = tx - 2.75 + i * 1.1, p = [[-0.3, 1.1], [0, 1.27], [0.3, 1.1], [0, 0.93]].map(([a, z]) => [x + a, 1.8 + cati(0, z / 3.4) + 0.05, tz + s * z]), R = [];
      if (s > 0) dortgen(R, p[0], p[1], p[2], p[3]); else dortgen(R, p[3], p[2], p[1], p[0]);
      g.add(golgesiz(ucgenAg(R, CAMR, CAM)));
    }
    for (const x of [-2.2, 0, 2.2]) { const c = k(IZ.torna([[0.92, 0], [0.92, 0.05], [0.74, 0.14], [0.45, 0.215], [0, 0.25]], 28, '#d3d8d9', M), tx + x, 2.25, tz); c.scale.z = 0.82; const b = k(golgesiz(IZ.silindir(0.9, 0.9, 0.09, 28, '#9fc4bb', CAM)), tx + x, 2.17, tz); b.scale.z = 0.82; }
    // Kara tarafında beyaz, kırık hatlı portal çerçeveler
    for (let i = 0; i < 6; i++) {
      const p = yukselt([[0, 0], [0.16, 0], [0.62, 1.42], [1.15, 1.72], [1.15, 1.9], [0.5, 1.62]], 0.24, beyaz, M);
      k(p, tx - 3.0 + i * 1.2, 0.1, tz - 2.02, -Math.PI / 2);
    }
    // Uçaklara açılan uzun, düz çatılı iskele binası
    k(IZ.pahli(10.9, 0.4, 0.46, 0.02, '#c5c3b9', B), -1.75, 0.1, -1.62); k(golgesiz(IZ.kutu(10.86, 0.62, 0.44, CEPHER, CEPHE)), -1.75, 0.5, -1.62);
    k(IZ.pahli(11.1, 0.08, 0.72, 0.02, '#b4babb', M), -1.75, 1.12, -1.6);
    for (let i = 0; i <= 20; i++) k(golgesiz(IZ.kutu(0.028, 0.62, 0.03, beyaz)), -7.18 + i * 0.543, 0.5, -1.385); k(golgesiz(IZ.kutu(10.86, 0.028, 0.03, beyaz)), -1.75, 0.8, -1.385);
    // Dış hatlar terminali: ucu camla kapanan büyük beşik tonoz; arada alçak bağlantı
    const dx = 1.75, ton = (v) => 1.05 * Math.sqrt(1 - 3.5 * v * v) - 0.36;
    camCephe(dx, tz, 2.4, 2.0, 1.0, 10);
    k(dalgaliCati(2.9, 3.0, 2, 20, (u, v) => ton(v), 0.08, '#a9b0b2', M), dx, 1.74, tz);
    for (let i = 0; i < 9; i++) k(golgesiz(dalgaliCati(0.028, 3.0, 1, 12, (u, v) => ton(v) + 0.026, 0.035, '#8b9396', M)), dx - 1.4 + i * 0.35, 1.74, tz);
    for (const s of [-1, 1]) {
      const y = []; for (let i = 0; i <= 14; i++) { const v = i / 14 - 0.5; y.push([v * 2.86, ton(v * 0.955) + 0.26]); }
      k(golgesiz(yukselt([[-1.43, 0]].concat(y, [[1.43, 0]]), 0.04, CEPHER, CEPHE)), dx + s * 1.36, 1.48, tz, Math.PI / 2);
      for (let i = -3; i <= 3; i++) k(golgesiz(IZ.kutu(0.05, ton(i * 0.13) + 0.24, 0.03, beyaz)), dx + s * 1.385, 1.48, tz + i * 0.38);
      k(golgesiz(IZ.kutu(0.05, 0.03, 2.4, beyaz)), dx + s * 1.385, 1.8, tz);
      k(dalgaliCati(0.12, 3.12, 1, 20, (u, v) => ton(v) + 0.03, 0.14, '#7f888b', M), dx + s * 1.45, 1.74, tz);
    }
    k(golgesiz(IZ.kutu(0.6, 1.1, 1.7, CEPHER, CEPHE)), 0.33, 0.45, tz); k(IZ.kutu(0.6, 0.36, 1.74, '#c5c3b9', B), 0.33, 0.1, tz); k(IZ.kutu(0.7, 0.07, 2.2, '#b4babb', M), 0.33, 1.55, tz);
    // Kara tarafı: gidiş katı viyadüğü ve taksiler
    const vx = tx + 1.4, vz = tz - 2.02;
    k(IZ.kutu(9.4, 0.07, 0.62, '#7a7c7b', { doku: 'asfalt' }), vx, 0.78, vz);
    for (const s of [-1, 1]) { k(IZ.kutu(9.4, 0.12, 0.04, '#c5c3b9', B), vx, 0.78, vz + s * 0.32); k(golgesiz(IZ.kutu(9.4, 0.02, 0.02, celik)), vx, 0.96, vz + s * 0.32); }
    for (let x = -4.4; x <= 4.41; x += 1.1) k(IZ.pahli(0.16, 0.68, 0.34, 0.03, '#c5c3b9', B), vx + x, 0.1, vz);
    for (let i = 0; i < 8; i++) k(golgesiz(IZ.kutu(0.24, 0.05, 0.4, '#c5c3b9', B)), vx - 4 + i * 1.1, 0.8, vz + 0.5);
    ['#c9a53f', '#c9a53f', '#dedcd4', '#4f5a63'].forEach((c, i) => { const p = new THREE.Group(); araba(p, 0, 0, c, 0); k(p, -4.8 + i * 1.5, 0.74, vz); });
    k(IZ.pahli(1.5, 0.3, 0.06, 0.02, '#3f4d58'), tx, 1.28, -1.36);
    yazi(g, 'İZMİR', tx, 1.33, -1.32, 0.2, '#f0efe9', 0, { isik: '#ffffff', guc: 0.8 });
    // Körükler: teleskopik geçit, döner başlık, tekerlekli ayak
    for (const x of PARK) {
      const y = 0.66, a = [x + 0.72, -1.35], b = [x + 0.34, 0.2], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      k(IZ.silindir(0.2, 0.2, 0.36, 12, '#d0d3d1', M), a[0], y - 0.03, -1.45);
      k(IZ.silindir(0.07, 0.07, 0.56, 8, celik), a[0], 0.1, -1.45);
      const p = new THREE.Group(), e = ekleyici(p);
      e(IZ.pahli(0.27, 0.29, L * 0.56, 0.02, '#d8dad7', M), 0, y, L * 0.28);
      e(IZ.pahli(0.22, 0.24, L * 0.52, 0.02, '#c2c6c5', M), 0, y + 0.025, L * 0.76);
      e(camKutu(0.285, 0.09, L * 0.5), 0, y + 0.13, L * 0.28);
      e(golgesiz(IZ.kutu(0.29, 0.05, L * 0.56, '#96544a')), 0, y + 0.03, L * 0.28);
      e(IZ.pahli(0.32, 0.32, 0.24, 0.03, '#4a5157'), 0, y - 0.01, L);
      for (const s of [-0.09, 0.09]) e(IZ.kutu(0.04, 0.56, 0.04, celik), s, 0.13, L * 0.78);
      const t = IZ.silindir(0.07, 0.07, 0.26, 8, '#2b2b2b'); t.rotation.z = Math.PI / 2; e(t, 0.13, 0.2, L * 0.78);
      k(p, a[0], 0, a[1], Math.atan2(b[0] - a[0], b[1] - a[1]));
    }
    // Kontrol kulesi
    const qx = 5.3, qz = -2.9;
    k(IZ.pahli(1.3, 0.7, 1.2, 0.03, '#cfcabb', B), qx, 0.1, qz);
    for (const s of [-1, 1]) for (const x of [-0.4, 0, 0.4]) pencere(g, qx + x, 0.38, qz + s * 0.6, 0.24, 0.24, s > 0 ? 0 : Math.PI, '#b9b4a6');
    k(IZ.kutu(1.36, 0.06, 1.26, '#b9b4a6', B), qx, 0.8, qz);
    // Sekizgen gövde yukarıda huni gibi açılır; üstünde balkon, geniş cam kabin ve küçük üst kat
    k(IZ.torna([[0.33, 0], [0.29, 2.15], [0.33, 2.35], [0.66, 3.12], [0.7, 3.14], [0.7, 3.36], [0, 3.37]], 8, '#d9d8d1', B), qx, 0.1, qz);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 8 + i * 1.571; for (let j = 0; j < 5; j++) k(camKutu(0.08, 0.17, 0.05), qx + Math.sin(a) * 0.275, 0.95 + j * 0.3, qz + Math.cos(a) * 0.275, a); }
    k(golgesiz(IZ.torna([[0.705, 0], [0.705, 0.07], [0, 0.07]], 8, '#5d6b73', M)), qx, 3.24, qz);
    korkuluk(g, halkaNokta(qx, 3.47, qz, 0.66, 0.66, 8), 0.17, celik, 0.5, 0.018);
    k(golgesiz(IZ.torna([[0.46, 0], [0.56, 0.46], [0, 0.46]], 8, CAMR, CAM)), qx, 3.48, qz);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, q = i % 2 ? 0.925 : 1; g.add(golgesiz(cubuk([qx + Math.sin(a) * 0.47 * q, 3.48, qz + Math.cos(a) * 0.47 * q], [qx + Math.sin(a) * 0.57 * q, 3.94, qz + Math.cos(a) * 0.57 * q], 0.026, beyaz))); }
    k(IZ.torna([[0, 0], [0.62, 0], [0.7, 0.05], [0.7, 0.16], [0.52, 0.2], [0, 0.22]], 8, '#c3c8c8', M), qx, 3.94, qz); k(IZ.torna([[0.34, 0], [0.34, 0.22], [0, 0.23]], 8, '#8d9496', M), qx, 4.14, qz);
    for (const [a, b, h] of [[0.2, 0.1, 0.7], [-0.22, 0.05, 0.55], [0.02, -0.2, 0.85], [-0.08, 0.2, 0.45]]) k(golgesiz(IZ.silindir(0.012, 0.018, h, 5, beyaz)), qx + a, 4.36, qz + b);
    k(golgesiz(IZ.kutu(0.4, 0.05, 0.05, '#a8564a')), qx, 4.5, qz, 0.7);
    // Otopark
    k(dosek(10.8, 0.85, '#686b6c', 'asfalt'), -1.8, 0.1, -5.72);
    const AR = ['#8f3f38', '#dedcd4', '#4a6480', '#3f464c', '#dedcd4', '#b8bab8', '#8b8f90', '#dedcd4', '#2f3338', '#7a756a'];
    // Otoparktaki araçlar sade tutulur: gövde, cam kuşağı, tavan, tekerlekler
    const parkli = (x, renk) => { k(IZ.kutu(0.27, 0.1, 0.56, renk, M), x, 0.16, -5.72); k(IZ.kutu(0.23, 0.08, 0.3, '#2c3a44', M), x, 0.26, -5.74); k(IZ.kutu(0.21, 0.02, 0.24, renk, M), x, 0.34, -5.74); for (const z of [-0.17, 0.17]) k(golgesiz(IZ.kutu(0.285, 0.09, 0.1, '#26292b', M)), x, 0.125, -5.72 + z); };
    for (let i = 0; i <= 18; i++) { serit(0.025, 0.7, -7.0 + i * 0.57, -5.72, cizgi); if (i < 18 && (i * 7) % 5) parkli(-6.715 + i * 0.57, AR[(i * 3) % 10]); }
    // Hangar: tonoz çatılı, kayar kapıları yarı açık
    const hx = 7.4, hz = 0.3, kes = (w, b) => yay(w, 0, 10).map(([p, q]) => [p, q * b]);
    k(IZ.kutu(2.8, 1.1, 2.4, '#b9c0c1', M), hx, 0.1, hz);
    k(yukselt(kes(2.96, 0.45), 2.5, '#a3abac', M), hx, 1.18, hz);
    for (let i = 0; i < 7; i++) k(yukselt(kes(3.0, 0.455), 0.04, '#8d9496', M), hx, 1.18, hz - 1.26 + i * 0.42);
    k(golgesiz(IZ.kutu(2.3, 0.95, 0.03, '#2a3136')), hx, 0.1, hz + 1.21);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) k(IZ.kutu(0.42, 0.95, 0.04, i ? '#9aa3a5' : '#8d979a', M), hx + s * (0.98 - i * 0.3), 0.1, hz + 1.25 + i * 0.05);
    k(IZ.kutu(2.5, 0.06, 0.16, celik), hx, 1.06, hz + 1.28);
    k(dosek(2.8, 0.7, '#a6a59b', 'beton'), hx, 0.1, 1.95);
    // Radar, yakıt tankları, rüzgâr tulumu, çevre çiti
    for (let i = 0; i < 4; i++) g.add(cubuk([8.6 + (i & 1 ? 0.3 : -0.3), 0.1, -3.6 + (i & 2 ? 0.3 : -0.3)], [8.6 + (i & 1 ? 0.2 : -0.2), 1.0, -3.6 + (i & 2 ? 0.2 : -0.2)], 0.05, celik));
    k(IZ.kutu(0.6, 0.05, 0.6, celik), 8.6, 0.98, -3.6);
    k(ag(new THREE.IcosahedronGeometry(0.38, 2), '#dddfdc', { doku: 'duz' }), 8.6, 1.36, -3.6);
    for (const x of [6.9, 7.75]) k(IZ.torna([[0.36, 0], [0.36, 0.6], [0.3, 0.66], [0, 0.72]], 20, '#d3d5d1', M), x, 0.1, -3.7);
    for (const z of [-3.1, -4.3]) k(IZ.kutu(2.1, 0.14, 0.05, '#c5c3b9', B), 7.3, 0.1, z);
    k(IZ.silindir(0.02, 0.028, 0.9, 6, beyaz), 6.2, 0.1, 5.85);
    [[0, 0.98, 0.075], [0.18, 0.96, 0.062], [0.32, 0.94, 0.054], [0.48, 0.91, 0.04]].forEach(([x, y, r], i, d) => { if (i < 3) g.add(uzuv([6.2 + x, y, 5.85], [6.2 + d[i + 1][0], d[i + 1][1], 5.85], r, d[i + 1][2], i === 1 ? beyaz : '#c87044')); });
    korkuluk(g, [[-9.4, 0.1, 6.08], [9.4, 0.1, 6.08]], 0.3, celik, 0.95, 0.018);
    // Park halindeki uçaklar (burunları terminale dönük) ve yer hizmetleri
    ['#a03c36', '#3f5f86', '#a03c36'].forEach((c, i) => k(ucakModeli(c), PARK[i], 0.13, 1.35, Math.PI / 2));
    [[-4.3, 1.15], [-1.63, 0.95]].forEach(([x, z]) => {
      k(IZ.pahli(0.2, 0.13, 0.16, 0.02, '#c29a42'), x, 0.16, z);
      for (let i = 1; i < 4; i++) { k(IZ.kutu(0.16, 0.04, 0.17, '#6d747a'), x, 0.17, z + i * 0.23); k(IZ.kutu(0.14, 0.09, 0.14, ['#4b6685', '#8a7356', '#6f5560'][i - 1]), x, 0.21, z + i * 0.23); }
    });
    k(IZ.pahli(0.85, 0.3, 0.26, 0.03, '#dedcd4', { doku: 'duz' }), 2.4, 0.18, 1.1, 0.5); k(camKutu(0.78, 0.12, 0.275), 2.4, 0.31, 1.1, 0.5);
    const tk = IZ.silindir(0.12, 0.12, 0.55, 12, '#d3d5d1', M); tk.rotation.z = Math.PI / 2; k(tk, 3.95, 0.32, 1.7); k(IZ.pahli(0.18, 0.24, 0.22, 0.03, '#a03c36'), 4.12, 0.17, 1.7); k(IZ.kutu(0.8, 0.05, 0.2, '#3a3f45'), 3.75, 0.16, 1.7);
    [[-4.7, 0.3], [-2.1, 0.4], [0.75, 0.6], [1.4, 1.7]].forEach(([x, z]) => kisi(g, x, 0.13, z, '#c77a3c'));
    for (const x of [-7.6, 4.0]) { k(IZ.silindir(0.035, 0.05, 1.9, 6, celik), x, 0.1, -0.9); k(golgesiz(IZ.kutu(0.4, 0.12, 0.1, '#f0ead4', { isik: '#ffdf8a', guc: 1.6 })), x, 1.95, -0.86); }
    bayrak(g, 3.9, -4.2, 2.6);
    agaclar(g, [[5.2, -5.5, 0.6], [6.6, -5.5, 0.7], [8.4, -5.4, 0.7], [-8.6, -5.4, 0.7], [-8.7, -3.6, 0.6]]);
    for (const z of [-2.0, -3.2, -4.4]) palmiye(g, -7.7, 0.1, z, 0.75);
    // Kalkış yapan uçak
    const kalkan = canliYap(ucakModeli('#a03c36'));
    g.add(kalkan);
    g.userData.guncelle = (t) => {
      const u = (t * 0.07) % 1;
      let x, y, egim = 0, s = Math.min(1, u / 0.03);
      if (u < 0.5) {
        const p = u / 0.5;
        x = -8 + 12 * p * p;
        y = 0.15;
      } else {
        const q = (u - 0.5) / 0.5;
        x = 4 + 24 * q;
        y = 0.15 + 9 * Math.pow(q, 1.4);
        egim = Math.min(0.32, q * 2.4);
        if (q > 0.8) s = (1 - q) / 0.2;
      }
      kalkan.position.set(x, y, 4.6);
      kalkan.rotation.z = egim;
      kalkan.scale.setScalar(s + 0.001);
    };
    g.userData.guncelle(0.5);
    return g;
  }

  // ---------- Fuar İzmir ----------
  // Plan: yuvarlak meydanı batıdan saran hilal hol, doğudan saran kavisli fuaye, ondan yelpaze gibi
  // açılan turkuaz çatılı holler; kuzeyde ince uzun kolonlu dev giriş revakı ve silindir kule.
  function fuarIzmir() {
    const g = new THREE.Group(), k = ekleyici(g), krem = '#d3cdbd', beyaz = '#dfe0db', turk = '#3f9298', turkK = '#357f86', gri = '#c3c7c7';
    const T = { doku: 'duz', saf: true }, B = { doku: 'beton' }, D = { doku: 'duz' }, MX = -2.75, MZ = 0.3;
    k(IZ.pahli(12.4, 0.1, 10.4, 0.03, '#a5a59b', { doku: 'asfalt' }), 0, 0, 0);
    // Yay biçimli kütle: r0(a)..r1(a) arası; [x, z] noktaları
    const yayPlan = (a0, a1, n, r0, r1) => { const p = [], q = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; p.push([MX + Math.cos(a) * r0(a, i / n), MZ + Math.sin(a) * r0(a, i / n)]); q.push([MX + Math.cos(a) * r1(a, i / n), MZ + Math.sin(a) * r1(a, i / n)]); } return p.concat(q.reverse()); };
    const yayDik = (r, a, y0, y1, kalin, renk) => g.add(golgesiz(cubuk([MX + Math.cos(a) * r, y0, MZ + Math.sin(a) * r], [MX + Math.cos(a) * r, y1, MZ + Math.sin(a) * r], kalin, renk)));
    // Meydan döşemesi, halkalar, orta havuz
    k(golgesiz(IZ.silindir(2.2, 2.2, 0.04, 44, '#c9c0ab', { doku: 'parke' })), MX, 0.1, MZ);
    for (const r of [0.9, 1.55]) { const h = ag(new THREE.RingGeometry(r, r + 0.07, 40).rotateX(-Math.PI / 2), '#8f8778', D); k(golgesiz(h), MX, 0.165, MZ); }
    k(IZ.torna([[0.5, 0], [0.5, 0.13], [0.42, 0.13], [0.4, 0.07], [0, 0.07]], 24, '#cfc8b8', { doku: 'mermer' }), MX, 0.12, MZ); k(golgesiz(IZ.silindir(0.41, 0.41, 0.02, 24, SUR, SU)), MX, 0.2, MZ); fiskiye(g, MX, 0.2, MZ, 0.6);
    // Hilal hol: cam zemin, krem bant, turkuaz saçak ve çatı
    const h0 = 1.32, h1 = 4.98, sis = (e) => (a, u) => 2.25 + e + 1.05 * Math.pow(Math.sin(u * Math.PI), 0.55);
    k(IZ.kabarik(yayPlan(h0, h1, 40, () => 2.25, sis(0)), 0.95, krem, B), 0, 0.1, 0);
    k(golgesiz(IZ.kabarik(yayPlan(h0 + 0.05, h1 - 0.05, 40, () => 2.23, sis(0.02)), 0.5, CAMR, CAM)), 0, 0.3, 0);
    k(IZ.kabarik(yayPlan(h0 - 0.03, h1 + 0.03, 40, () => 2.13, sis(0.1)), 0.34, turk, T), 0, 1.0, 0);
    k(golgesiz(IZ.kabarik(yayPlan(h0 + 0.04, h1 - 0.04, 40, () => 2.22, sis(0.01)), 0.03, '#4d9fa4', T)), 0, 1.33, 0);
    for (let i = 1; i < 26; i++) { const u = i / 26, a = h0 + (h1 - h0) * u, r1 = sis(0)(a, u); yayDik(2.22, a, 0.12, 1.02, 0.035, beyaz); yayDik(r1 + 0.02, a, 0.12, 1.02, 0.035, beyaz); g.add(golgesiz(cubuk([MX + Math.cos(a) * 2.24, 1.365, MZ + Math.sin(a) * 2.24], [MX + Math.cos(a) * (r1 - 0.02), 1.365, MZ + Math.sin(a) * (r1 - 0.02)], 0.022, turkK, T))); }
    // Kavisli fuaye: meydana bakan kolonlu cam cephe, açık renkli çatı
    const f0 = -1.16, f1 = 1.12;
    k(golgesiz(IZ.kabarik(yayPlan(f0, f1, 26, () => 2.42, () => 3.3), 1.75, '#5f8790', CAM)), 0, 0.1, 0);
    k(IZ.kabarik(yayPlan(f0 - 0.02, f1 + 0.02, 26, () => 2.4, () => 3.34), 0.2, krem, B), 0, 0.86, 0);
    k(IZ.kabarik(yayPlan(f0 - 0.04, f1 + 0.04, 26, () => 2.08, () => 3.4), 0.22, beyaz, D), 0, 1.84, 0);
    for (let i = 0; i <= 18; i++) { const a = f0 + ((f1 - f0) * i) / 18; yayDik(2.18, a, 0.12, 1.86, 0.055, gri); yayDik(2.41, a, 0.12, 1.86, 0.026, beyaz); }
    for (let i = 0; i < 6; i++) { const a = f0 + 0.3 + i * 0.34; k(golgesiz(IZ.kutu(0.5, 0.05, 0.16, CAMR, CAM)), MX + Math.cos(a) * 2.8, 2.06, MZ + Math.sin(a) * 2.8, -a); }
    // Yelpaze holler: kademeli yükseklik, turkuaz sandviç panel, hafif kırma çatı
    [[-0.3, 2.95, 5.0, 1.72], [0.2, 2.75, 5.15, 1.95], [0.68, 2.6, 3.35, 1.58]].forEach(([a, w, L, h], n) => {
      const b = new THREE.Group(), e = ekleyici(b), r0 = 3.15;
      e(IZ.kutu(L, h, w, krem, B), L / 2, 0, 0); e(IZ.kutu(L + 0.05, h * 0.5, w + 0.05, turk, T), L / 2, h * 0.5, 0);
      const ct = [[0, h, -w / 2 - 0.06], [L + 0.06, h, -w / 2 - 0.06], [L + 0.06, h + 0.2, 0], [0, h + 0.2, 0], [L + 0.06, h, w / 2 + 0.06], [0, h, w / 2 + 0.06]], R = [];
      dortgen(R, ct[0], ct[3], ct[2], ct[1]); dortgen(R, ct[3], ct[5], ct[4], ct[2]); R.push(ct[1], ct[2], ct[4]); e(ucgenAg(R, '#4d9fa4', T), 0, 0.012, 0);
      for (let i = 1; i < L / 0.42; i++) for (const s of [-1, 1]) b.add(golgesiz(cubuk([i * 0.42, h + 0.222, 0], [i * 0.42, h + 0.022, s * (w / 2 + 0.05)], 0.02, turkK, T)));
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) e(golgesiz(IZ.kutu(L * 0.2, 0.05, w * 0.12, CAMR, CAM)), L * (0.22 + i * 0.28), h + 0.12, s * w * 0.25);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const x = L * (0.3 + i * 0.15); if ((n === 0 && s > 0) || (n === 1 && x < L * 0.5) || (n === 2 && s < 0)) continue; e(golgesiz(IZ.kutu(0.42, 0.52, 0.05, '#7f898c')), x, 0, s * (w / 2 + 0.03)); e(IZ.kutu(0.52, 0.04, 0.22, beyaz), x, 0.56, s * (w / 2 + 0.1)); }
      for (let i = 0; i < 4; i++) { const z = -w * 0.36 + i * w * 0.24; e(golgesiz(IZ.kutu(0.05, 0.5, 0.4, '#7f898c')), L + 0.03, 0, z); e(camKutu(0.05, 0.16, 0.42), L + 0.035, h * 0.62, z); }
      yazi(b, 'ABC'[n], L + 0.045, h * 0.8, 0, 0.26, beyaz, Math.PI / 2, D);
      k(b, MX + Math.cos(a) * r0, 0.1, MZ + Math.sin(a) * r0, -a);
    });
    // Giriş revakı: öne doğru kalınlaşan dev alınlık, iki sıra ince uzun kolon, uzay kafes tavan
    const PX = 0.35, ON = -4.3, PW = 5.0;
    k(yukselt([[1.0, 2.62], [1.0, 3.22], [-1.35, 3.12], [-1.35, 2.42]], PW, krem, D), PX, 0, -3.3, Math.PI / 2);
    k(golgesiz(IZ.kutu(PW + 0.03, 0.05, 0.04, '#aaa595')), PX, 2.62, ON - 0.005); k(golgesiz(IZ.kutu(PW - 0.1, 0.02, 2.2, '#b9b5a8')), PX, 3.175, -3.1);
    for (let i = 0; i <= 10; i++) { const x = PX - PW / 2 + 0.2 + (i * (PW - 0.4)) / 10; k(IZ.silindir(0.05, 0.055, 2.5, 8, gri), x, 0.12, ON + 0.22); if (i % 2 === 0) k(IZ.silindir(0.05, 0.055, 2.42, 8, gri), x, 0.12, ON + 0.95); k(golgesiz(IZ.silindir(0.075, 0.06, 0.07, 8, '#e9e3cf', { isik: '#ffe0a0', guc: 1.6 })), x, 2.44, ON + 0.22); if (i < 10) for (const s of [0, 1]) g.add(golgesiz(cubuk([x + s * 0.46, 2.56, ON + 0.25], [x + (1 - s) * 0.46, 2.38, ON + 1.5], 0.018, '#a5aaaa'))); }
    k(IZ.kutu(PW - 0.3, 2.3, 0.75, '#c9c1ac', { doku: 'tas' }), PX, 0.1, -2.32); k(golgesiz(IZ.kutu(PW - 0.7, 1.75, 0.05, '#5f8790', CAM)), PX, 0.2, -2.71);
    for (let i = 0; i <= 14; i++) k(golgesiz(IZ.kutu(0.03, 1.78, 0.05, beyaz)), PX - (PW - 0.7) / 2 + (i * (PW - 0.7)) / 14, 0.2, -2.74); for (const y of [0.85, 1.4]) k(golgesiz(IZ.kutu(PW - 0.7, 0.03, 0.05, beyaz)), PX, y, -2.74);
    for (let i = 0; i < 3; i++) k(IZ.kutu(PW + 0.5 - i * 0.2, 0.06, 2.1 - i * 0.18, '#c9c0ab', { doku: 'tas' }), PX, 0.1 + i * 0.02, -3.45 + i * 0.09);
    yazi(g, 'FUAR İZMİR', PX, 2.76, ON - 0.02, 0.27, '#5a6468', Math.PI, { doku: 'duz', isik: '#ffffff', guc: 0.8 });
    // Silindir kule: bantlı gövde, kafes taç
    const KX = -2.75, KZ = -3.35; k(IZ.silindir(0.4, 0.42, 3.7, 20, '#b9bebd', D), KX, 0.1, KZ); for (let i = 0; i < 17; i++) k(golgesiz(IZ.silindir(0.425, 0.425, 0.045, 20, i % 3 ? '#cfd3d1' : '#8f9798', D)), KX, 0.35 + i * 0.2, KZ);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.add(golgesiz(cubuk([KX + Math.cos(a) * 0.4, 3.78, KZ + Math.sin(a) * 0.4], [KX + Math.cos(a) * 0.4, 4.2, KZ + Math.sin(a) * 0.4], 0.022, gri))); } for (const y of [4.0, 4.2]) k(golgesiz(ag(new THREE.TorusGeometry(0.4, 0.016, 4, 20).rotateX(Math.PI / 2), gri)), KX, y, KZ);
    // Bayraklar, ziyaretçiler, yeşil bantlar, otopark
    for (let i = 0; i < 6; i++) { const x = -1.9 + i * 0.86; k(IZ.silindir(0.016, 0.024, 1.5, 6, '#c9cccb'), x, 0.1, -4.98); k(IZ.kutu(0.34, 0.2, 0.015, ['#e6e4dc', turk][i % 2], T), x + 0.18, 1.35, -4.98); } bayrak(g, 3.4, -4.75, 2.6);
    k(golgesiz(IZ.kabarik([[-6.1, -5.1], [-3.3, -5.1], [-3.5, -3.9], [-4.6, -2.9], [-6.1, -2.1]], 0.05, '#84955f', { doku: 'cim' })), 0, 0.1, 0); k(golgesiz(IZ.kabarik([[4.0, -5.1], [6.1, -5.1], [6.1, -4.2], [4.4, -4.2]], 0.05, '#84955f', { doku: 'cim' })), 0, 0.1, 0);
    [[-0.6, -4.7, '#8a5a4c'], [0.5, -4.8, '#4b6685'], [1.1, -3.7, '#b3935a'], [-0.9, -3.6, '#8f5a72'], [2.0, -4.6, '#557d74'], [-3.4, 1.0, '#75627f'], [-2.2, 1.3, '#3f4a56'], [-3.6, -0.3, '#7a756a'], [-1.6, -0.5, '#8a5a4c']].forEach(([x, z, c], i) => kisi(g, x, i === 2 || i === 3 ? 0.2 : 0.14, z, c));
    const AR = ['#8f3f38', '#dedcd4', '#4a6480', '#3f464c', '#dedcd4', '#b8bab8'];
    for (let i = 0; i <= 10; i++) { k(golgesiz(IZ.kutu(0.025, 0.012, 0.66, '#dcdad0')), -5.9 + i * 0.57, 0.105, 4.65); if (i < 10 && i % 3 !== 1) araba(g, -5.615 + i * 0.57, 4.65, AR[i % 6], Math.PI / 2); }
    agaclar(g, [[-5.4, -4.5, 0.65], [-4.4, -4.4, 0.6], [5.5, -4.65, 0.6]]);
    return g;
  }

  // Kızılçam: uzun, hafif eğik kızıl gövde; üstte yayvan, dağınık tepe
  function kizilcam(g, s, n) {
    const e = ((n * 37) % 10) / 10 - 0.5, h = 1.05 * s, x = e * 0.22 * s;
    g.add(uzuv([0, 0, 0], [x, h, e * 0.1 * s], 0.05 * s, 0.028 * s, '#7a5a45'));
    [[0, 0, 0.36], [0.2, -0.2, 0.25], [-0.2, -0.1, 0.27]].slice(0, n % 3 ? 2 : 3).forEach(([a, y, b], i) => { const t = ag(new THREE.IcosahedronGeometry(b * s, 1), ['#4f6538', '#5b7040', '#46592f'][(i + n) % 3], { doku: 'yaprak' }); t.scale.y = 0.62; t.rotation.y = n + i; g.add(koy(t, x + a * s, h + y * s, a * 0.8 * s * (n % 2 ? 1 : -1))); });
  }

  // ---------- Balçova Teleferik ----------
  // Alt istasyon kuzeyde (-z), hat güneydeki tepeye çıkar.
  function teleferik() {
    const g = new THREE.Group(), k = ekleyici(g), M = { doku: 'duz' }, B = { doku: 'beton' };
    const beyaz = '#dcdcd4', vurgu = '#96544a', celik = '#8d9496', koyu = '#3a3f45';
    // Dede Dağı yamacı: üstü düz, etekleri sırtlı tepe
    const TZ = 5.4, H = 5.0, IC = 1.75;
    const taban = (a) => 4.95 - 0.28 * (Math.sin(a * 3 + 1) + Math.sin(a * 5 + 2) * 0.5);
    function yukseklik(x, z) {
      const dz = z - TZ, r = Math.hypot(x, dz), a = Math.atan2(dz, x), R = taban(a);
      if (r <= IC) return H;
      const u = Math.min(1, (r - IC) / (R - IC)), orta = Math.sin(u * Math.PI);
      return Math.max(0, H * (1 - u) * (1 - 0.26 * orta) + orta * (0.22 * Math.sin(a * 7 + u * 3) + 0.14 * Math.sin(x * 3.1 + z * 2.3)));
    }
    const TT = [[], []], N = 48, KT = 13;
    const nokta = (i, j) => { const a = ((i % N) / N) * TAU - Math.PI, r = j === 0 ? 0 : IC + ((taban(a) - IC) * (j - 1)) / (KT - 1), x = Math.cos(a) * r, z = TZ + Math.sin(a) * r; return [x, j === KT ? 0 : yukseklik(x, z), z]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < KT; j++) {
      const a = nokta(i, j), b = nokta(i + 1, j), c = nokta(i + 1, j + 1), d = nokta(i, j + 1);
      const s = Math.sin(i * 0.9 + j * 0.7) + Math.sin(i * 0.37 - j * 1.1);
      if (j === 0) TT[0].push(a, c, d); else dortgen(TT[s < -0.9 ? 1 : 0], a, b, c, d);
    }
    ['#7c8c5b', '#828d5b'].forEach((renk, i) => g.add(ucgenAg(TT[i], renk, { doku: 'cim' })));
    // Yamaçtaki kızılçamlar, maki ve kayalar
    const r = rastgele(41);
    for (let i = 0, n = 0; i < 400 && n < 30; i++) {
      const a = r() * TAU, m = 2.35 + r() * 2.4, x = Math.cos(a) * m, z = TZ + Math.sin(a) * m, y = yukseklik(x, z);
      if ((Math.abs(x) < 1.2 && z < TZ) || y < 0.12) continue;
      n++;
      if (n % 3 === 0) { cali(g, x, y - 0.06, z, 0.16 + r() * 0.12, n % 2 ? '#66753f' : '#56683c'); continue; }
      const p = new THREE.Group(); kizilcam(p, 0.62 + r() * 0.36, n);
      k(p, x, y - 0.17, z);
    }
    for (const [x, z, b] of [[-1.7, 2.6, 0.26], [-1.45, 2.4, 0.16], [1.9, 2.9, 0.3], [2.3, 3.3, 0.2], [-2.4, 3.6, 0.24], [0.8, 1.9, 0.18], [-0.7, 2.4, 0.16], [-3.4, 5.8, 0.28], [-1.95, 2.75, 0.2], [2.15, 3.0, 0.22], [2.9, 6.9, 0.34], [3.15, 6.6, 0.24], [2.7, 7.3, 0.2], [-1.6, 8.2, 0.34], [-1.25, 8.4, 0.24], [0.6, 8.6, 0.26], [-3.1, 6.3, 0.2], [1.0, 2.15, 0.13]]) kaya(g, x, yukseklik(x, z) - 0.08, z, b, '#9b9280');

    // Hat: kabinlerin izlediği eğri (iki direkten geçen, hafif sarkan halat)
    const DUR = [[-3.1, 2.45], [0.0, 4.1], [3.05, 5.75], [5.3, 6.5]], Z0 = DUR[0][0], Z1 = DUR[3][0], SARK = [0.13, 0.12, 0.05];
    function hatY(z) {
      const i = z < DUR[1][0] ? 0 : z < DUR[2][0] ? 1 : 2, a = DUR[i], b = DUR[i + 1], p = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0])));
      return a[1] + (b[1] - a[1]) * p - Math.sin(p * Math.PI) * SARK[i];
    }
    for (const x of [-0.55, 0.55]) for (const ust of [0, 0.09]) {
      const p = [];
      for (let i = 0; i <= 24; i++) { const z = Z0 + ((Z1 - Z0) * i) / 24; p.push([x + (ust ? Math.sign(x) * 0.07 : 0), hatY(z) + ust, z]); }
      for (let i = 0; i < 24; i++) g.add(golgesiz(cubuk(p[i], p[i + 1], ust ? 0.016 : 0.026, koyu)));
    }
    // Direkler: gri çelik boru gövde, kafes konsol, uzun makara bataryaları, merdiven ve bakım platformu; tepe başında çift direk
    [[DUR[1][0], DUR[1][1]], [DUR[2][0], DUR[2][1]], [3.72, hatY(3.72)]].forEach(([z, y]) => {
      const dy = yukseklik(0, z) - 0.05, ust = y + 0.16, h = ust - dy, dr = 0.09 + h * 0.016;
      k(IZ.silindir(dr + 0.13, dr + 0.17, 0.2, 14, '#b1ac9f', B), 0, dy - 0.06, z);
      k(IZ.silindir(0.085, dr, h, 14, '#a9b0b1', M), 0, dy, z);
      for (let q = 0.5; q < h - 0.2; q += 0.95) k(golgesiz(IZ.silindir(dr + 0.012 - (dr - 0.085) * (q / h), dr + 0.012 - (dr - 0.085) * (q / h), 0.035, 14, celik)), 0, dy + q, z);
      for (const s of [-0.045, 0.045]) g.add(golgesiz(cubuk([s, dy + 0.15, z + dr + 0.05], [s, ust, z + 0.13], 0.013, koyu)));
      for (let q = 0.25; q < h; q += 0.36) k(golgesiz(IZ.kutu(0.09, 0.012, 0.012, koyu)), 0, dy + q, z + dr + 0.05 - (dr - 0.08) * (q / h));
      // Konsol: iki yan kiriş, aralarında çapraz bağlar
      for (const s of [-1, 1]) { for (const e of [0, 0.17]) g.add(golgesiz(cubuk([-0.86, ust + e, z + s * 0.13], [0.86, ust + e, z + s * 0.13], 0.03, celik))); for (let i = 0; i < 6; i++) { const a = -0.86 + i * 0.2867; g.add(golgesiz(cubuk([a, ust + (i % 2) * 0.17, z + s * 0.13], [a + 0.2867, ust + ((i + 1) % 2) * 0.17, z + s * 0.13], 0.018, celik))); } }
      for (let i = 0; i <= 4; i++) k(golgesiz(IZ.kutu(0.03, 0.03, 0.26, celik)), -0.86 + i * 0.43, ust + 0.15, z);
      const eg = Math.atan2(hatY(z + 0.4) - hatY(z - 0.4), 0.8);
      for (const x of [-0.55, 0.55]) {
        const m = new THREE.Group(), e = ekleyici(m), ds = Math.sign(x) * 0.075;
        e(golgesiz(IZ.kutu(0.03, 0.05, 1.05, koyu)), ds, -0.1, 0); e(golgesiz(IZ.kutu(0.16, 0.02, 1.1, celik)), Math.sign(x) * 0.2, -0.13, 0);
        for (let i = -3; i <= 3; i++) { const c = golgesiz(IZ.silindir(0.052, 0.052, 0.05, 6, '#4d5358')); c.rotation.z = Math.PI / 2; e(c, 0.025, -0.07, i * 0.15); }
        for (const q of [-0.5, 0, 0.5]) e(golgesiz(IZ.kutu(0.014, 0.2, 0.014, celik)), Math.sign(x) * 0.27, -0.12, q); e(golgesiz(IZ.kutu(0.014, 0.014, 1.05, celik)), Math.sign(x) * 0.27, 0.08, 0);
        m.rotation.x = -eg; k(m, x, y, z); g.add(cubuk([x + ds, ust, z], [x + ds, y - 0.1, z], 0.05, celik));
      }
    });
    // İstasyon: kapalı alt kat, yükseltilmiş peron, tambur makara, kavisli metal örtü
    function istasyon(z, y, w, d, altH, catiY, yon, yer) {
      const b = new THREE.Group(), e = ekleyici(b), kh = catiY - altH;
      e(IZ.pahli(w, altH, d, 0.03, beyaz, { doku: 'siva' }), 0, 0, 0);
      e(IZ.kutu(w + 0.06, 0.16, d + 0.06, '#9b9280', { doku: 'tas' }), 0, 0, 0);
      e(IZ.kutu(w + 0.14, 0.07, d + 0.14, '#b1ac9f', B), 0, altH - 0.02, 0);
      if (altH > 1) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pencere(b, s * w / 2, 0.42, -d * 0.3 + i * d * 0.3, 0.42, 0.5, (s * Math.PI) / 2, '#7d8385');
      for (const x of [-1, 1]) for (const q of [-1, 0, 1]) e(IZ.kutu(0.07, kh + 0.12, 0.07, celik), x * (w / 2 - 0.12), altH, q * (d / 2 - 0.12));
      e(camKutu(w - 0.4, kh * 0.8, 0.04), 0, altH + 0.05, yon * (d / 2 - 0.12));
      for (let i = 0; i <= 6; i++) e(golgesiz(IZ.kutu(0.03, kh * 0.95, 0.06, celik)), -(w - 0.4) / 2 + (i * (w - 0.4)) / 6, altH + 0.05, yon * (d / 2 - 0.12));
      for (const s of [-1, 1]) { e(camKutu(0.04, 0.38, d - 0.4), s * (w / 2 - 0.12), altH + 0.05, 0); e(golgesiz(IZ.kutu(0.055, 0.035, d - 0.3, celik)), s * (w / 2 - 0.12), altH + 0.43, 0); }
      const cf = (u, v) => 0.4 * (1 - 4 * u * u) - yon * v * 0.16;
      e(dalgaliCati(w + 0.5, d + 0.8, 16, 3, cf, 0.06, '#c3c8c7', { doku: 'duz' }), 0, catiY + 0.1, 0);
      for (const v of [-0.5, 0.5]) e(golgesiz(dalgaliCati(w + 0.52, 0.05, 16, 1, (u) => cf(u, v) + 0.015, 0.11, vurgu)), 0, catiY + 0.1, v * (d + 0.8));
      for (let i = -1; i <= 1; i++) e(golgesiz(dalgaliCati(w + 0.4, 0.05, 12, 1, (u) => cf(u, i * 0.28) - 0.05, 0.08, celik)), 0, catiY + 0.1, i * 0.28 * (d + 0.8));
      k(b, 0, y, z);
      // Halatın döndüğü yatay tambur ve motor
      k(IZ.torna([[0, 0], [0.12, 0], [0.12, 0.03], [0.46, 0.03], [0.55, 0], [0.52, 0.05], [0.55, 0.1], [0.46, 0.07], [0.12, 0.07], [0.12, 0.12], [0, 0.12]], 24, '#a8955a', M), 0, yer[0] - 0.05, yer[1]);
      k(IZ.silindir(0.07, 0.07, y + catiY + 0.4 - yer[0], 10, celik), 0, yer[0], yer[1]);
      k(IZ.pahli(0.6, 0.16, 0.7, 0.03, '#7d8385', M), 0, yer[0] + 0.2, yer[1]);
    }
    istasyon(-3.7, 0, 3.0, 2.3, 1.3, 2.8, -1, [DUR[0][1], Z0]);
    istasyon(5.7, H, 2.4, 1.7, 0.5, 1.9, 1, [DUR[3][1], Z1]);
    // Alt istasyon girişi: saçak, tabela, gişe, sıra bekleyenler
    const gz = -4.85;
    kapi(g, 0, 0, gz - 0.02, 0.8, 0.78, Math.PI, '#4d646e', celik);
    for (const x of [-1.0, 1.0]) pencere(g, x, 0.35, gz, 0.52, 0.45, Math.PI, '#7d8385');
    k(IZ.pahli(2.6, 0.06, 0.6, 0.02, '#b9bfbf', M), 0, 1.02, gz - 0.3);
    for (const x of [-1.2, 1.2]) k(IZ.silindir(0.03, 0.03, 1.02, 8, celik), x, 0, gz - 0.52);
    k(IZ.pahli(2.3, 0.34, 0.08, 0.02, '#3f4d58'), 0, 1.42, gz - 0.06);
    yazi(g, 'TELEFERİK', 0, 1.46, gz - 0.115, 0.2, '#f0efe9', Math.PI, { isik: '#ffffff', guc: 0.8 });
    k(IZ.pahli(0.9, 0.95, 0.9, 0.03, beyaz, { doku: 'siva' }), 2.4, 0, -4.4);
    pencere(g, 2.4, 0.4, -4.85, 0.5, 0.34, Math.PI, '#7d8385');
    k(kirmaCati(1.15, 0.28, 1.15, '#a9694f'), 2.4, 0.95, -4.4);
    k(dosek(5.4, 0.8, '#c2b9a4'), 0.4, 0, -5.3);
    korkuluk(g, [[0.6, 0, -5.5], [1.9, 0, -5.5]], 0.3, celik, 0.65, 0.025);
    [[1.7, -5.25, '#4b6685'], [1.4, -5.3, '#b3935a'], [1.1, -5.25, '#8f5a72'], [0.8, -5.27, '#557d74'], [-0.7, -5.3, '#75627f'], [-1.0, -5.45, '#8a5a4c']].forEach(([x, z, c]) => kisi(g, x, 0.03, z, c));
    kisi(g, 1.1, 1.35, -3.2, '#8a5a4c');
    lamba(g, -1.9, 0, -5.3, 1.4);
    const a2 = new THREE.Group(); agaclar(a2, [[-2.5, -3.6, 0.75], [2.7, -2.7, 0.7]]); k(a2, 0, -0.1, 0);
    // Üst istasyon: ahşap seyir terası, korkuluk, dürbün, masalar, bayrak
    k(IZ.kabarik(halkaNokta(0, 0, TZ, 1.95, 1.95, 28).slice(0, 28).map((p) => [p[0], p[2]]), 0.06, '#a08868', { doku: 'ahsap' }), 0, H, 0);
    for (let i = 0; i < 10; i++) { const a = Math.PI + 0.1 + i * 0.33, c = Math.cos(a), s = Math.sin(a); if (Math.abs(c) > 0.45) g.add(cubuk([c * 1.85, H + 0.02, TZ + s * 1.85], [c * 2.0, yukseklik(c * 2.0, TZ + s * 2.0) - 0.15, TZ + s * 2.0], 0.05, '#75624c')); }
    korkuluk(g, halkaNokta(0, H + 0.06, TZ, 1.88, 1.88, 20, -Math.PI / 2 + 0.72, Math.PI * 1.5 - 0.72), 0.34, celik, 0.8, 0.024);
    for (const x of [-1.55, 1.55]) semsiye(g, x, H + 0.06, 5.1, '#c9bd9f');
    k(IZ.silindir(0.03, 0.05, 0.36, 6, koyu), -1.25, H + 0.06, 4.35);
    g.add(uzuv([-1.2, H + 0.46, 4.45], [-1.32, H + 0.5, 4.17], 0.035, 0.05, koyu));
    kisi(g, -0.98, H + 0.06, 4.5, '#557d74'); kisi(g, 1.0, H + 0.06, 4.35, '#8a5a4c'); kisi(g, 1.3, H + 0.06, 4.45, '#4b6685');
    const by = new THREE.Group(); bayrak(by, 0, 0, 1.6); k(by, 1.4, H - 0.05, 6.4);

    // Sekiz kişilik kabinler
    const kabinler = [], renkler = ['#c23a35', '#c3c433', '#2f6fa8', '#2f8a50'];
    [-0.55, 0.55].forEach((x, s) => [0, 0.5].forEach((faz, i) => {
      const c = new THREE.Group(), e = ekleyici(c), renk = renkler[s * 2 + i], Y = { doku: 'duz', saf: true };
      // Halat kıskacı, kıvrık askı kolu; altı renkli, üstü koyu camlı yumurta gövde
      e(golgesiz(IZ.pahli(0.07, 0.07, 0.26, 0.015, celik)), 0, 0.0, 0);
      c.add(golgesiz(IZ.boru([[0, 0.02, 0], [Math.sign(x) * 0.1, -0.1, 0], [Math.sign(x) * 0.1, -0.24, 0], [0, -0.36, 0]], 0.02, koyu)));
      const don = (p, rk, o) => { const m = IZ.torna(p, 12, rk, o); m.scale.z = 1.14; return e(m, 0, -0.92, 0); };
      don([[0, 0], [0.13, 0], [0.205, 0.04], [0.245, 0.13], [0.255, 0.24], [0, 0.24]], renk, Y);
      golgesiz(don([[0.25, 0.24], [0.245, 0.36], [0.215, 0.47], [0.16, 0.53]], '#33474d', { isik: '#ffe2a0', puruz: 0.15, doku: 'cam' })); don([[0.165, 0.525], [0.12, 0.565], [0, 0.58]], '#2f3538', Y);
      for (const a of [0.55, 2.59, 3.69, 5.73]) c.add(golgesiz(cubuk([Math.cos(a) * 0.255, -0.68, Math.sin(a) * 0.29], [Math.cos(a) * 0.17, -0.39, Math.sin(a) * 0.19], 0.022, '#2f3538')));
      for (const a of [-1, 1]) e(golgesiz(IZ.kutu(0.05, 0.1, 0.32, '#5f6468')), a * 0.27, -0.86, 0);
      g.add(canliYap(c));
      kabinler.push({ k: c, x, faz: faz + s * 0.25, yon: s ? -1 : 1 });
    }));
    // Kabinler bir halatta çıkar, diğerinde iner
    g.userData.guncelle = (t) => {
      kabinler.forEach((c) => {
        let u = (t * 0.045 + c.faz) % 1;
        if (c.yon < 0) u = 1 - u;
        const z = Z0 + u * (Z1 - Z0);
        c.k.position.set(c.x, hatY(z), z);
      });
    };
    g.userData.guncelle(0);
    return g;
  }

  // ---------- Balçova Termal (Agamemnon Kaplıcaları) ----------
  function agamemnon() {
    const g = new THREE.Group(), k = ekleyici(g), duvar = '#d9ccb0', mermer = '#d5d0c3', kursun = '#8a9294', tas = { doku: 'tas' };
    const kubbe = (r, x, y, z) => { k(IZ.torna([[r * 1.06, 0], [r * 1.06, r * 0.08], [r, r * 0.12], [r * 0.95, r * 0.42], [r * 0.8, r * 0.68], [r * 0.55, r * 0.88], [r * 0.28, r * 0.98], [0, r]], 24, kursun, { doku: 'kursun' }), x, y, z); k(IZ.torna([[0.02, 0], [0.05, 0.05], [0.02, 0.1], [0.035, 0.14], [0.01, 0.18], [0, 0.3]], 8, '#b39a55', { doku: 'metal' }), x, y + r - 0.01, z); };
    k(IZ.pahli(8.6, 0.1, 7.4, 0.03, '#cdc2a8', { doku: 'parke' }), 0, 0, 0);
    // Hamam gövdesi: moloz subasman, kesme taş duvar, saçak silmesi
    k(IZ.pahli(6.0, 1.9, 2.6, 0.03, duvar, tas), 0, 0.1, 1.9);
    k(IZ.kutu(6.1, 0.3, 2.7, '#a99c82', { doku: 'moloz' }), 0, 0.1, 1.9);
    k(IZ.kutu(6.2, 0.08, 2.8, mermer), 0, 1.95, 1.9); k(IZ.kutu(6.32, 0.07, 2.92, mermer), 0, 2.03, 1.9);
    k(IZ.torna([[1.42, 0], [1.42, 0.08], [1.34, 0.1], [1.34, 0.52], [1.42, 0.56], [1.42, 0.62], [0, 0.62]], 8, duvar, tas), 0, 2.1, 1.9);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3927; const p = kemerLevha(0.28, 0.34, 0.06, CAMR, CAM); k(golgesiz(p), Math.sin(a) * 1.24, 2.24, 1.9 + Math.cos(a) * 1.24, a); }
    kubbe(1.25, 0, 2.72, 1.9);
    // Kubbe fil gözleri
    for (const [n, e] of [[10, 0.55], [7, 0.95]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; k(golgesiz(IZ.torna([[0.06, 0], [0.05, 0.05], [0, 0.07]], 6, CAMR, CAM)), Math.cos(a) * Math.cos(e) * 1.22, 2.72 + Math.sin(e) * 1.2, 1.9 + Math.sin(a) * Math.cos(e) * 1.22); }
    for (const x of [-2.2, 2.2]) { k(IZ.silindir(0.78, 0.8, 0.22, 16, duvar, tas), x, 2.1, 1.9); kubbe(0.7, x, 2.32, 1.9); }
    for (const x of [-2.75, 2.75]) { k(IZ.pahli(0.2, 0.7, 0.2, 0.02, duvar, tas), x, 2.1, 2.9); k(IZ.kutu(0.28, 0.05, 0.28, mermer), x, 2.8, 2.9); }
    for (const x of [-2.4, -1.44, -0.48, 0.48, 1.44, 2.4]) { k(golgesiz(kemerLevha(0.34, 0.66, 0.06, CAMR, CAM)), x, 0.85, 3.2); k(kemerHalka(0.34, 0.07, 0.1, mermer), x, 1.34, 3.2); k(IZ.kutu(0.5, 0.05, 0.12, mermer), x, 0.8, 3.21); }
    for (const s of [-1, 1]) for (const z of [1.4, 2.4]) { k(golgesiz(kemerLevha(0.34, 0.66, 0.06, CAMR, CAM)), s * 3.0, 0.85, z, Math.PI / 2); k(kemerHalka(0.34, 0.07, 0.1, mermer), s * 3.0, 1.34, z, Math.PI / 2); }
    // Yedi gözlü revak: sütunlar, başlıklar, kemerler
    const RZ = 0.05;
    for (let i = 0; i < 8; i++) k(IZ.torna([[0.13, 0], [0.13, 0.06], [0.09, 0.1], [0.075, 0.82], [0.09, 0.85], [0.13, 0.96], [0.13, 1.0], [0, 1.0]], 12, mermer, { doku: 'mermer' }), -2.8 + i * 0.8, 0.18, RZ);
    k(gozluDuvar(5.9, 0.62, 0.24, Array.from({ length: 7 }, (_, i) => ({ x: -2.4 + i * 0.8, w: 0.6, s: 0.02, c: 0.06 })), duvar, tas), 0, 1.18, RZ);
    k(IZ.kutu(6.0, 0.06, 0.34, mermer), 0, 1.8, RZ);
    const cs = IZ.kutu(6.1, 0.06, 0.85, '#a9694f', { doku: 'kiremit' }); cs.rotation.x = -0.12; k(cs, 0, 1.86, 0.28);
    k(IZ.kutu(6.1, 0.08, 0.8, mermer, { doku: 'mermer' }), 0, 0.1, 0.25);
    k(kemerLevha(0.62, 1.0, 0.08, '#5f4a38', { doku: 'ahsap' }), 0, 0.18, 0.6); k(kemerHalka(0.62, 0.1, 0.14, mermer), 0, 0.87, 0.6);
    for (const x of [-2.4, -1.6, -0.8, 0.8, 1.6, 2.4]) k(golgesiz(kemerLevha(0.32, 0.6, 0.06, CAMR, CAM)), x, 0.6, 0.6);
    // Termal havuzlar: basamaklı mermer kenar, sıcak su kaynağı
    for (const [x, z, a, b, t] of [[-1.7, -1.75, 1.45, 1.1, 3], [1.75, -2.0, 1.05, 0.95, 8]]) {
      k(IZ.kabarik(bicim(x, z, a + 0.2, b + 0.2, 32, 0.04, t), 0.12, mermer, { doku: 'mermer' }), 0, 0.1, 0);
      k(golgesiz(IZ.kabarik(bicim(x, z, a, b, 32, 0.04, t), 0.02, '#79aeb0', SU)), 0, 0.225, 0);
      for (const s of [-0.09, 0.09]) g.add(IZ.boru([[x + a + 0.08, 0.2, z + s], [x + a + 0.08, 0.5, z + s], [x + a - 0.06, 0.52, z + s], [x + a - 0.12, 0.24, z + s]], 0.014, '#b9c0c0', { doku: 'metal' }));
      kisi(g, x - 0.5, -0.12, z, '#b98d6e'); kisi(g, x + 0.25, -0.14, z + 0.3, '#5f7a86');
    }
    [[-0.1, -1.1, 0.3], [0.1, -1.3, 0.24], [0.25, -1.05, 0.2], [0.05, -1.15, 0.2]].forEach(([x, z, b], i) => kaya(g, x, 0.1 + (i === 3 ? 0.25 : 0), z, b, '#a39a86'));
    g.add(golgesiz(cubuk([-0.05, 0.55, -1.25], [-0.3, 0.24, -1.5], 0.07, '#d3e4e4')));
    // Antik kalıntılar: yivli sütunlar, devrik tambur, arşitrav, amforalar
    [[3.7, -0.5, 1.8, 1], [3.7, -1.35, 1.8, 1], [3.7, -2.2, 1.0, 0], [3.7, -3.0, 0.45, 0]].forEach(([x, z, h, tam]) => {
      k(IZ.kutu(0.46, 0.12, 0.46, mermer, { doku: 'mermer' }), x, 0.1, z);
      k(IZ.torna([[0.2, 0], [0.2, 0.05], [0.16, 0.1], [0.135, h], [0, h]], 14, mermer, { doku: 'mermer' }), x, 0.22, z);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; g.add(golgesiz(cubuk([x + Math.cos(a) * 0.158, 0.34, z + Math.sin(a) * 0.158], [x + Math.cos(a) * 0.136, 0.2 + h, z + Math.sin(a) * 0.136], 0.018, '#c2bcad'))); }
      if (tam) k(IZ.torna([[0.13, 0], [0.2, 0.1], [0.22, 0.12], [0.22, 0.17], [0, 0.17]], 14, mermer), x, 0.2 + h, z);
    });
    k(IZ.pahli(0.4, 0.2, 1.35, 0.02, mermer, { doku: 'mermer' }), 3.7, 2.17, -0.92);
    const dv = IZ.silindir(0.16, 0.17, 0.6, 14, mermer, { doku: 'mermer' }); dv.rotation.set(Math.PI / 2, 0, 0.5); k(dv, 3.0, 0.27, -3.3);
    for (const [x, z] of [[4.05, -1.8], [4.0, -2.6]]) k(IZ.torna([[0.04, 0], [0.14, 0.2], [0.13, 0.32], [0.05, 0.42], [0.07, 0.5], [0, 0.5]], 10, '#a56f58', { doku: 'duz' }), x, 0.1, z);
    // Dinlenme: şezlonglar, şemsiyeler, bitkiler
    for (const [x, z, ry] of [[-3.85, -1.2, 0], [-3.85, -2.0, 0], [-1.7, -3.3, 1.57], [0.0, -3.25, 1.57], [1.4, -3.35, 1.57]]) { const s = new THREE.Group(), e = ekleyici(s); e(IZ.kutu(0.3, 0.05, 0.62, '#dcd6c6'), 0, 0.12, 0); const y = IZ.kutu(0.3, 0.05, 0.3, '#dcd6c6'); y.rotation.x = -0.7; e(y, 0, 0.22, -0.4); for (const a of [-0.13, 0.13]) for (const b of [-0.25, 0.25]) e(IZ.kutu(0.03, 0.12, 0.03, '#94795a'), a, 0, b); k(s, x, 0.1, z, ry); }
    semsiye(g, -3.85, 0.1, -2.7, '#c9bd9f'); semsiye(g, -0.8, 0.1, -3.3, '#c9bd9f');
    palmiye(g, 3.9, 0.1, 0.7, 0.9); palmiye(g, -3.9, 0.1, 0.4, 1.0);
    agaclar(g, [[-3.7, 3.2, 0.7], [3.75, 3.2, 0.7]]);
    for (const [x, z] of [[-3.5, 1.2], [-3.5, 2.2], [3.5, 1.6], [3.5, 2.4]]) cali(g, x, 0.1, z, 0.2, '#66753f');
    kisi(g, -0.6, 0.1, -0.4, '#dcd6c6'); kisi(g, 2.9, 0.1, -0.7, '#4b6685');
    // Sudan yükselen buhar
    const buhar = [[-2.1, -1.9], [-1.3, -1.5], [1.7, -2.0]].map(([x, z], i) => {
      const b = canliYap(koyGrup([[0, 0, 0, 0.13], [0.12, 0.1, 0.04, 0.1], [-0.08, 0.18, -0.03, 0.08]].map(([a, y, c, r]) => koy(buharTopu(r), a, y, c))));
      g.add(b);
      return { b, x, z, i };
    });
    g.userData.guncelle = (t) => buhar.forEach(({ b, x, z, i }) => {
      const u = (t * 0.16 + i / 3) % 1;
      b.position.set(x + Math.sin(t * 0.7 + i * 2) * 0.1, 0.3 + u * 0.9, z);
      b.scale.setScalar(Math.sin(u * Math.PI) * 0.9 + 0.001);
    });
    g.userData.guncelle(1);
    return g;
  }
  function koyGrup(parcalar) { const g = new THREE.Group(); g.add(...parcalar); return g; }

  // ---------- İnciraltı Deniz Müzesi ----------
  // Orijin kıyı çizgisindedir: -z deniz. Su yüzeyi y = -0.55 dolayındadır.
  function denizMuzesi() {
    const g = new THREE.Group(), k = ekleyici(g), M = { doku: 'metal' }, D = { doku: 'duz' };
    const gri = '#8a949b', acik = '#9ba4a9', koyu = '#4d555b', siyah = '#33383c', tel = '#b9bfc0';
    k(IZ.pahli(10.4, 0.1, 4.4, 0.03, '#c4baa2', { doku: 'parke' }), 0, 0, 2.6);
    k(IZ.pahli(10.4, 0.75, 1.4, 0.03, '#aba393', { doku: 'beton' }), 0, -0.65, 0);
    k(IZ.kutu(10.4, 0.05, 0.16, '#8d8676', { doku: 'beton' }), 0, 0.1, -0.6);
    // TCG Ege (F-256): Knox sınıfı fırkateyn. Pruva -x yönündedir; gövde yerelde +x pruva olarak kurulup döndürülür.
    const f = new THREE.Group(), e = ekleyici(f), L = 7.2, GY = 0.08;
    const gen = (t) => 0.6 * (t < 0.55 ? 0.78 + 0.4 * t : Math.max(0.025, 1 - Math.pow((t - 0.55) / 0.45, 1.9)));
    const guv = (t) => GY + 0.3 * Math.pow(Math.max(0, (t - 0.45) / 0.55), 2);
    e(tekneGovdesi(L, (t) => gen(t) * 0.93, 0.8, -0.85, () => -0.5, 0.05, '#6e4038', 18, D), 0, 0, 0);
    e(tekneGovdesi(L, gen, 0.93, -0.5, guv, 0.5, gri, 18, D), 0, 0, 0);
    e(golgesiz(tekneGovdesi(L, (t) => gen(t) * 0.93 + 0.012, 1, -0.53, () => -0.47, 0.06, '#26292b', 18, D)), 0, 0, 0);
    e(golgesiz(tekneGovdesi(L - 0.1, (t) => gen(t) * 0.95, 1, 0.02, (t) => guv(t) + 0.012, 0.48, '#6d7578', 18, D)), 0, 0, 0);
    // Üst yapı kademeleri
    const kat = (x, y, w, h, d, r) => e(IZ.pahli(w, h, d, 0.025, r || acik, D), x, y, 0);
    kat(0.15, GY, 3.9, 0.34, 0.88); kat(0.95, GY + 0.34, 1.3, 0.3, 0.72); kat(1.05, GY + 0.64, 0.95, 0.26, 0.66);
    kat(-1.65, GY, 1.2, 0.6, 0.92, '#b4bcbf'); kat(-0.95, GY + 0.34, 0.5, 0.34, 0.8, '#b4bcbf'); kat(-1.35, GY + 0.6, 0.6, 0.12, 0.7, '#b4bcbf');
    for (const s of [-1, 1]) { const a = IZ.silindir(0.13, 0.13, 0.02, 18, '#e1e4e3', D); a.rotation.x = Math.PI / 2; e(golgesiz(a), -1.75, GY + 0.32, s * 0.46 - 0.01); const b = IZ.silindir(0.095, 0.095, 0.03, 18, '#4a6f96', D); b.rotation.x = Math.PI / 2; e(golgesiz(b), -1.75, GY + 0.32, s * 0.462 - 0.015); }
    e(golgesiz(IZ.kutu(0.97, 0.09, 0.68, CAMR, CAM)), 1.05, GY + 0.75, 0);
    for (const s of [-1, 1]) e(IZ.pahli(0.42, 0.05, 0.24, 0.015, acik, D), 1.2, GY + 0.62, s * 0.42);
    // Direk-baca ("mack"): Knox sınıfının tanıtıcı gövdesi
    e(IZ.torna([[0.27, 0], [0.24, 0.3], [0.2, 0.62], [0.2, 0.7], [0.29, 0.74], [0.29, 1.02], [0.22, 1.06], [0.2, 1.16], [0, 1.17]], 20, '#bcc3c5', D), 0.05, GY + 0.34, 0);
    e(golgesiz(IZ.silindir(0.205, 0.205, 0.05, 20, '#2b2e30')), 0.05, GY + 1.45, 0); for (const y of [1.1, 1.38]) e(golgesiz(IZ.silindir(0.34, 0.34, 0.025, 20, acik, D)), 0.05, GY + y, 0);
    f.add(cubuk([0.05, GY + 1.4, 0], [0.05, GY + 2.5, 0], 0.04, koyu));
    // Kafes direk
    for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.571, n = 5, P = (j, q) => { const c = 0.14 * (1 - j / 7), b = a + q * 1.571; return [0.05 + Math.cos(b) * c, GY + 1.5 + j * 0.17, Math.sin(b) * c]; }; f.add(golgesiz(cubuk(P(0, 0), P(n, 0), 0.02, tel))); for (let j = 0; j < n; j++) f.add(golgesiz(cubuk(P(j, 0), P(j + 1, 1), 0.012, tel))); }
    for (const [y, w] of [[1.7, 0.7], [2.05, 0.5]]) f.add(cubuk([0.05, GY + y, -w / 2], [0.05, GY + y, w / 2], 0.025, koyu));
    e(IZ.kutu(0.1, 0.16, 0.62, koyu), 0.24, GY + 1.5, 0); e(IZ.kutu(0.05, 0.05, 0.4, koyu), 0.05, GY + 2.2, 0);
    for (const s of [-1, 1]) f.add(golgesiz(cubuk([0.05, GY + 2.4, 0], [2.4, 0.3, s * 0.2], 0.008, koyu)), golgesiz(cubuk([0.05, GY + 2.4, 0], [-2.9, 0.12, s * 0.3], 0.008, koyu)));
    // 127 mm baş top, sekizli ASROC lançeri, füze ve hafif toplar
    e(IZ.silindir(0.2, 0.22, 0.06, 14, koyu), 2.5, 0.16, 0);
    e(IZ.torna([[0.2, 0], [0.19, 0.12], [0.13, 0.22], [0, 0.25]], 12, acik, D), 2.5, 0.22, 0);
    f.add(uzuv([2.62, 0.34, 0], [3.2, 0.44, 0], 0.028, 0.02, koyu));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) e(IZ.kutu(0.34, 0.09, 0.08, i % 2 ? acik : tel), 1.85, 0.17 + (i > 1 ? 0.1 : 0), s * (i % 2 ? 0.05 : 0.14));
    e(IZ.silindir(0.12, 0.14, 0.1, 10, koyu), -2.2, GY + 0.0, 0); e(IZ.torna([[0.08, 0], [0.08, 0.14], [0.05, 0.22], [0, 0.23]], 12, '#c9cccb', D), -2.2, GY + 0.1, 0);
    // Seyir radarı, filikalar, lombozlar, havalandırmalar
    e(IZ.silindir(0.025, 0.03, 0.2, 6, koyu), 1.05, GY + 0.9, 0); e(IZ.kutu(0.05, 0.05, 0.42, acik), 1.05, GY + 1.1, 0, 0.5);
    for (const s of [-1, 1]) {
      const b = tekneGovdesi(0.62, sivriPruva(0.085, 2), 0.6, 0, () => 0.11, 0.06, '#b8744a', 6, D); e(b, -0.75, GY + 0.36, s * 0.42);
      for (const x of [-0.95, -0.55]) f.add(IZ.boru([[x, GY + 0.34, s * 0.3], [x, GY + 0.6, s * 0.34], [x, GY + 0.62, s * 0.46]], 0.014, tel));
      for (let i = 0; i < 8; i++) e(camKutu(0.05, 0.05, 0.02), -1.5 + i * 0.45, GY + 0.17, s * (i ? 0.445 : 0.465));
      for (let i = 0; i < 9; i++) { const t = 0.14 + i * 0.075, q = (t - 0.5) * L; e(camKutu(0.045, 0.045, 0.03), q, -0.13, s * (gen(t) * 0.975)); }
      // Vardavela
      const v = []; for (let i = 0; i <= 13; i++) { const t = 0.02 + i * 0.073; v.push([(t - 0.5) * L + 0.5 * t * t * t, guv(t), s * (gen(t) - 0.03)]); }
      korkuluk(f, v, 0.14, tel, 1, 0.01);
      // Borda numarası
      const n = new THREE.Group(); yazi(n, 'F256', -0.12, 0, 0, 0.25, '#dfe1de', s > 0 ? 0 : Math.PI, D); e(n, 2.12, -0.3, s * (gen(0.795) * 0.965 + 0.012), -s * 0.19);
    }
    // Helikopter güvertesi ve AB-212
    e(golgesiz(IZ.kutu(1.1, 0.02, 0.86, '#5b6366')), -2.92, GY + 0.015, 0);
    const da = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.014, 3, 24), IZ.mat('#dfe1de')); da.rotation.x = Math.PI / 2; e(da, -2.95, GY + 0.04, 0);
    const hl = new THREE.Group(), h = ekleyici(hl), hb = ag(new THREE.IcosahedronGeometry(0.13, 2), '#5d6a72', D);
    hb.scale.set(1.75, 0.95, 0.85); h(hb, 0.05, 0.19, 0);
    h(golgesiz(IZ.pahli(0.16, 0.1, 0.19, 0.04, CAMR, CAM)), 0.17, 0.17, 0);
    hl.add(uzuv([-0.1, 0.22, 0], [-0.52, 0.27, 0], 0.055, 0.02, '#5d6a72'));
    h(IZ.kutu(0.07, 0.16, 0.02, '#5d6a72'), -0.52, 0.26, 0); h(IZ.kutu(0.16, 0.07, 0.1, '#525e66'), 0, 0.3, 0); h(IZ.silindir(0.015, 0.015, 0.09, 6, koyu), 0, 0.35, 0);
    h(golgesiz(IZ.kutu(1.05, 0.012, 0.045, siyah)), 0, 0.44, 0, 0.5); h(golgesiz(IZ.kutu(0.16, 0.012, 0.02, siyah)), -0.52, 0.36, 0.02).rotation.z = 0.7;
    for (const s of [-0.08, 0.08]) { hl.add(cubuk([-0.16, 0.02, s], [0.2, 0.02, s], 0.016, koyu)); for (const x of [-0.08, 0.12]) hl.add(cubuk([x, 0.02, s], [x, 0.12, s * 0.7], 0.012, koyu)); }
    e(hl, -2.95, GY + 0.04, 0, Math.PI);
    e(IZ.silindir(0.012, 0.015, 0.5, 5, tel), -3.52, GY, 0); e(IZ.kutu(0.3, 0.19, 0.015, '#b3202a'), -3.68, GY + 0.3, 0);
    k(f, -1.9, 0, -2.0, Math.PI);

    // TCG Pirireis (S-343): denizaltı, pruva -x yönünde
    const d = new THREE.Group(), de = ekleyici(d);
    const gv = IZ.torna([[0, 0], [0.1, 0.12], [0.24, 0.6], [0.37, 1.3], [0.42, 2.0], [0.42, 4.1], [0.38, 4.6], [0.27, 4.95], [0.12, 5.1], [0, 5.13]], 20, siyah, D);
    gv.rotation.z = -Math.PI / 2; de(gv, -2.56, -0.48, 0);
    de(tekneGovdesi(4.1, sivriPruva(0.17, 3), 1.3, -0.16, () => 0.0, 0.05, '#3d4347', 12, D), 0.12, 0, 0);
    de(IZ.kabarik([[0.62, 0], [0.5, 0.11], [0.15, 0.16], [-0.35, 0.13], [-0.62, 0], [-0.35, -0.13], [0.15, -0.16], [0.5, -0.11]], 0.62, siyah, D), 0.35, -0.01, 0);
    de(IZ.kabarik([[0.55, 0], [0.42, 0.09], [0.1, 0.13], [-0.32, 0.1], [-0.54, 0], [-0.32, -0.1], [0.1, -0.13], [0.42, -0.09]], 0.03, '#454c51', D), 0.35, 0.61, 0);
    for (const [x, hh, r] of [[0.55, 0.55, 0.022], [0.4, 0.75, 0.018], [0.15, 0.4, 0.03], [0.0, 0.62, 0.014]]) de(IZ.silindir(r, r, hh, 7, '#6d7579'), x, 0.6, 0);
    de(IZ.kutu(0.16, 0.05, 0.06, '#6d7579'), 0.15, 1.0, 0);
    for (const s of [-1, 1]) {
      de(camKutu(0.09, 0.05, 0.02), 0.78, 0.45, s * 0.115); de(IZ.kutu(0.3, 0.025, 0.36, siyah), 1.95, -0.36, s * 0.3);
      yazi(d, 'S343', 0.3, 0.24, s * 0.168, 0.17, '#dfe1de', s > 0 ? 0 : Math.PI, D);
      const v = []; for (let i = 0; i <= 7; i++) v.push([-1.7 + i * 0.52, 0.0, s * 0.14]); if (s > 0) korkuluk(d, v, 0.15, '#7d8587', 1, 0.009);
    }
    de(yukselt([[-0.3, 0], [0.12, 0], [0, 0.62], [-0.28, 0.62]], 0.045, siyah, D), -2.25, -0.55, 0);
    de(IZ.kutu(0.3, 0.03, 0.8, siyah), -2.3, -0.5, 0);
    k(d, 2.75, 0, -4.3, Math.PI);
    // Rampalar, babalar, halatlar, usturmaçalar, can simitleri
    for (const [x, z0, z1, y1] of [[-1.0, -0.55, -1.5, 0.12]]) { const p = IZ.kutu(0.34, 0.03, 1.05, '#94795a', { doku: 'ahsap' }); k(p, x, 0.13, (z0 + z1) / 2); korkuluk(g, [[x - 0.16, y1, z0], [x - 0.16, y1, z1]], 0.26, tel, 0.3, 0.014); korkuluk(g, [[x + 0.16, y1, z0], [x + 0.16, y1, z1]], 0.26, tel, 0.3, 0.014); }
    k(IZ.kutu(0.34, 0.03, 3.5, '#94795a', { doku: 'ahsap' }), 2.3, 0.02, -2.35);
    for (const s of [-0.16, 0.16]) korkuluk(g, [[2.3 + s, 0.04, -0.65], [2.3 + s, 0.04, -4.05]], 0.26, tel, 0.5, 0.014);
    // Pas kırmızısı çelik duba ve beyaz bağlama şamandıraları
    k(IZ.pahli(1.3, 0.3, 0.8, 0.03, '#7a453a', D), 2.3, -0.42, -2.7); korkuluk(g, [[1.72, -0.12, -3.05], [1.72, -0.12, -2.35]], 0.24, '#8a4c40', 0.35, 0.02);
    for (const [x, z] of [[-4.9, -3.7], [-2.6, -4.3], [0.4, -4.1]]) { const s = ag(new THREE.IcosahedronGeometry(0.16, 1), '#e6e6df', D); s.scale.y = 0.7; k(s, x, -0.52, z); g.add(golgesiz(IZ.boru([[x, -0.45, z], [x + 0.3, -0.42, z + 0.6], [x + 0.55, 0.1, -2.5]], 0.012, '#d8d2c0'))); }
    for (const s of [-0.5, 0.5]) k(IZ.silindir(0.07, 0.07, 0.8, 8, '#6d6656'), 2.3 + s, -0.9, -2.7);
    for (const x of [-4.6, -2.9, 0.6, 4.4]) { k(IZ.torna([[0.08, 0], [0.055, 0.05], [0.055, 0.13], [0.09, 0.17], [0.08, 0.2], [0, 0.21]], 10, siyah, M), x, 0.1, -0.4); const u = IZ.silindir(0.08, 0.08, 0.4, 10, '#2f3335'); k(u, x + 0.5, -0.5, -0.78); }
    [[[-4.6, 0.24, -0.4], [-4.5, -0.02, -1.0], [-4.35, 0.12, -1.55]], [[0.6, 0.24, -0.4], [0.7, 0.0, -1.0], [0.8, 0.1, -1.52]], [[4.4, 0.24, -0.4], [4.4, -0.3, -2.2], [4.3, -0.1, -4.2]]].forEach((h) => g.add(golgesiz(IZ.boru(h, 0.014, '#9a8a68'))));
    // Müze binası: iki katlı, bantlı pencereler, giriş saçağı
    const bx = -2.5, bz = 3.3;
    k(IZ.pahli(4.0, 1.5, 1.9, 0.03, '#d9d6cb', { doku: 'siva' }), bx, 0.1, bz);
    k(IZ.kutu(4.08, 0.22, 1.98, '#9d9585', { doku: 'tas' }), bx, 0.1, bz);
    k(IZ.kutu(4.06, 0.26, 1.96, '#3f566a'), bx, 1.31, bz); k(IZ.pahli(4.16, 0.12, 2.06, 0.02, '#c5c1b5', { doku: 'beton' }), bx, 1.6, bz);
    for (const x of [-1.6, -1.1, -0.6, 0.6, 1.1, 1.6]) { pencere(g, bx + x, 0.55, bz - 0.95, 0.32, 0.55, Math.PI, '#eceae2'); pencere(g, bx + x, 0.55, bz + 0.95, 0.32, 0.55, 0, '#eceae2'); }
    for (const s of [-1, 1]) for (const z of [-0.45, 0.45]) pencere(g, bx + s * 2, 0.55, bz + z, 0.32, 0.55, (s * Math.PI) / 2, '#eceae2');
    kapi(g, bx, 0.1, bz - 0.97, 0.6, 0.8, Math.PI, '#4a6378', '#eceae2');
    k(IZ.pahli(1.4, 0.06, 0.5, 0.02, '#c5c1b5'), bx, 1.02, bz - 1.2);
    yazi(g, 'DENİZ MÜZESİ', bx, 1.34, bz - 1.0, 0.155, '#e6e3d8', Math.PI);
    k(IZ.pahli(0.5, 0.2, 0.36, 0.02, '#aeb3b2', M), bx + 1.1, 1.72, bz + 0.3);
    // Bahçe sergisi: çapa, torpido, mayın, hücumbot pervanesi, geleneksel tekne
    k(IZ.pahli(1.0, 0.18, 0.8, 0.02, '#b5ae9e', { doku: 'tas' }), 1.6, 0.1, 2.5);
    g.add(cubuk([1.6, 0.3, 2.5], [1.6, 1.05, 2.5], 0.07, siyah, M), cubuk([1.32, 0.95, 2.5], [1.88, 0.95, 2.5], 0.05, siyah, M), IZ.boru([[1.24, 0.55, 2.5], [1.36, 0.36, 2.5], [1.6, 0.3, 2.5], [1.84, 0.36, 2.5], [1.96, 0.55, 2.5]], 0.04, siyah, M));
    const hk = ag(new THREE.TorusGeometry(0.07, 0.02, 5, 12), siyah, M); k(hk, 1.6, 1.12, 2.5);
    const tp = IZ.torna([[0, 0], [0.04, 0.02], [0.1, 0.2], [0.1, 1.45], [0.07, 1.6], [0, 1.66]], 14, '#6f7a72', M); tp.rotation.z = Math.PI / 2; k(tp, 5.0, 0.5, 1.5);
    for (const x of [3.7, 4.6]) k(IZ.kutu(0.08, 0.3, 0.26, '#8d8676'), x, 0.1, 1.5);
    k(IZ.silindir(0.14, 0.18, 0.18, 8, '#8d8676'), 0.55, 0.1, 3.6); k(ag(new THREE.IcosahedronGeometry(0.22, 2), siyah, M), 0.55, 0.47, 3.6);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 0.62 - i * 0.05, r = Math.sqrt(Math.max(0, 0.0484 - (y - 0.47) * (y - 0.47))); g.add(cubuk([0.55 + Math.cos(a) * r, y, 3.6 + Math.sin(a) * r], [0.55 + Math.cos(a) * r * 1.35, 0.47 + (y - 0.47) * 1.35, 3.6 + Math.sin(a) * r * 1.35], 0.03, '#6d6458')); }
    const tk = new THREE.Group(); tk.add(tekneGovdesi(1.7, sivriPruva(0.27, 2.2), 0.35, 0, (t) => 0.3 + 0.14 * Math.pow(Math.abs(t - 0.45) * 1.9, 2), 0.12, '#dcd8cc', 12, D), golgesiz(koy(tekneGovdesi(1.72, (t) => sivriPruva(0.27, 2.2)(t) + 0.012, 1, 0.24, () => 0.28, 0.1, '#4a6a86', 12, D), 0, 0, 0)));
    tk.add(cubuk([0.15, 0.3, 0], [0.15, 1.35, 0], 0.035, '#94795a'), cubuk([-0.1, 0.55, 0], [0.45, 1.25, 0], 0.025, '#94795a'));
    k(tk, 3.4, 0.24, 3.2, 0.25); for (const x of [-0.5, 0.4]) k(IZ.kutu(0.09, 0.2, 0.4, '#75624c', { doku: 'ahsap' }), 3.4 + x, 0.1, 3.2 - x * 0.25, 0.25);
    bilgiPanosu(g, 2.4, 0.1, 1.75, Math.PI); bayrak(g, 0.3, 1.6, 3.0);
    [[-0.2, 1.4, '#8f5a72'], [3.0, 2.2, '#4b6685'], [-3.6, 1.6, '#b3935a'], [0.0, -0.2, '#557d74'], [-1.0, -1.05, '#4b6685'], [2.35, -2.6, '#7a756a']].forEach(([x, z, c], i) => kisi(g, x, i === 5 ? 0.05 : i === 4 ? 0.16 : 0.1, z, c));
    for (const x of [-4.6, 1.3, 4.9]) lamba(g, x, 0.1, 0.55, 1.4);
    bank(g, -2.0, 0.1, 0.6, Math.PI); bank(g, 3.0, 0.1, 0.6, Math.PI);
    agaclar(g, [[4.7, 4.1, 0.75], [-4.8, 1.2, 0.65], [2.2, 4.3, 0.65]]);
    return g;
  }

  // ---------- Narlıdere Yukarıköy ----------
  function yukarikoy() {
    const g = new THREE.Group(), k = ekleyici(g), tas = '#bfb39a', beyaz = '#ddd5c2', ahsap = '#75624c';
    k(IZ.torna([[5.4, 0], [5.15, 0.3], [4.9, 0.5], [0, 0.5]], 36, '#959b6c', { doku: 'cim' }), 0, 0, 0);
    const Y = 0.5;
    k(golgesiz(IZ.silindir(1.75, 1.75, 0.03, 28, '#b9ad93', { doku: 'parke' })), 0, Y, 0);
    for (const [x, z, w, d, ry] of [[1.2, 3.2, 0.7, 3.4, 0.3], [-1.6, -2.4, 0.6, 2.6, 0.5], [3.4, -0.4, 3.0, 0.6, 0.1]]) k(dosek(w, d, '#b9ad93', 'parke', 0.025), x, Y, z, ry);
    [[-2.6, -1.8, 0.4, 1.5, beyaz, 'siva', '#5f7a86', 1], [2.5, -2.2, -0.5, 1.7, tas, 'moloz', '#6b7f62', 1], [3.0, 1.3, 1.4, 1.45, beyaz, 'siva', '#8a5a4c', 0], [-0.4, 3.1, 3.1, 1.6, tas, 'moloz', '#5f7a86', 1], [-3.2, 1.4, 1.9, 1.35, beyaz, 'siva', '#6b7f62', 0], [0.2, -3.6, 0.1, 1.45, tas, 'moloz', '#8a5a4c', 0]]
      .forEach(([x, z, ry, h, renk, doku, pj, b], i) => k(koyEvi(1.8, h, 1.45, { renk, doku, panjur: pj, kapi: pj, balkon: b, cati: i % 2 ? '#a9694f' : '#b0785c', catiH: 0.5 }), x, Y, z, ry));
    // Meydan: ulu çınar, taş set, çeşme
    k(IZ.torna([[0.62, 0], [0.62, 0.24], [0.44, 0.28], [0.44, 0.2], [0, 0.2]], 16, '#b3a78e', { doku: 'tas' }), 0.3, Y, 0.2);
    g.add(uzuv([0.3, Y, 0.2], [0.36, 1.75, 0.18], 0.24, 0.15, '#8a7f6a'));
    [[-0.45, 2.55, 0.1], [1.05, 2.5, 0.45], [0.45, 2.75, -0.55], [0.1, 2.5, 0.95], [0.4, 3.0, 0.2]].forEach(([x, y, z], i) => { g.add(uzuv([0.36, 1.65, 0.18], [x, y, z], 0.1, 0.04, '#8a7f6a')); for (let j = 0; j < 3; j++) { const a = i * 1.7 + j * 2.1; k(ag(new THREE.IcosahedronGeometry(0.46 - j * 0.05, 1), ['#5b6f42', '#66794a', '#51653c'][j], { doku: 'yaprak' }), x + Math.cos(a) * 0.3, y + 0.12 + j * 0.13, z + Math.sin(a) * 0.3); } });
    k(IZ.pahli(0.8, 1.0, 0.3, 0.02, '#c9bfa8', { doku: 'tas' }), -1.25, Y, -0.7); k(IZ.besikCati(0.92, 0.22, 0.38, '#b3a78e', { doku: 'tas' }), -1.25, Y + 1.0, -0.7);
    k(golgesiz(kemerLevha(0.46, 0.66, 0.05, '#9f937b', { doku: 'tas' })), -1.25, Y + 0.16, -0.54); k(IZ.kutu(0.8, 0.24, 0.36, '#b3a78e', { doku: 'tas' }), -1.25, Y, -0.36);
    k(golgesiz(IZ.kutu(0.66, 0.015, 0.24, SUR, SU)), -1.25, Y + 0.24, -0.36); g.add(golgesiz(cubuk([-1.25, Y + 0.5, -0.52], [-1.25, Y + 0.25, -0.4], 0.025, '#d3e4e4')));
    // Nar ağaçları
    [[-1.7, -4.0], [4.2, -0.9], [1.9, 3.9], [-4.3, -0.4], [-2.6, 3.3]].forEach(([x, z], i) => {
      for (const s of [-1, 0, 1]) g.add(uzuv([x, Y, z], [x + s * 0.16, Y + 0.75, z + (s ? 0.08 : -0.14)], 0.045, 0.025, ahsap));
      for (let j = 0; j < 4; j++) { const a = j * 1.6 + i; k(ag(new THREE.IcosahedronGeometry(0.3, 1), j % 2 ? '#5f7440' : '#6b7f48', { doku: 'yaprak' }), x + Math.cos(a) * 0.2, Y + 0.95 + (j % 2) * 0.2, z + Math.sin(a) * 0.2); }
      for (let j = 0; j < 7; j++) { const a = j * 0.9 + i; k(golgesiz(ag(new THREE.IcosahedronGeometry(0.055, 1), '#96382f', { saf: true })), x + Math.cos(a) * 0.44, Y + 0.78 + (j % 3) * 0.16, z + Math.sin(a) * 0.44); }
    });
    // Kuru taş duvarlar, basamaklar, odun yığını, nar sepetleri, tavuklar
    for (let i = 0; i < 14; i++) { const a = 2.05 + i * 0.16; if (i === 6) continue; k(IZ.kutu(0.74, 0.34, 0.2, '#a89c84', { doku: 'moloz' }), Math.cos(a) * 4.6, Y - 0.06, Math.sin(a) * 4.6, Math.PI / 2 - a); }
    for (let i = 0; i < 4; i++) k(IZ.kutu(1.0, 0.14, 0.34, '#b3a78e', { doku: 'tas' }), 1.65 + i * 0.07, 0.38 - i * 0.12, 4.7 + i * 0.2, 0.3);
    for (let i = 0; i < 9; i++) { const o = IZ.silindir(0.055, 0.055, 0.6, 6, '#86705a', { doku: 'ahsap' }); o.rotation.z = Math.PI / 2; const s = i < 4 ? 0 : i < 7 ? 1 : 2; k(o, -3.75, Y + 0.055 + s * 0.095, 2.55 + (i - [0, 4, 7][s]) * 0.11 + s * 0.055); }
    for (const [x, z] of [[-0.9, 1.0], [-0.55, 1.15], [1.35, -0.7]]) { k(IZ.torna([[0.11, 0], [0.17, 0.17], [0.15, 0.17], [0.12, 0.12], [0, 0.12]], 10, '#9c8058', { doku: 'ahsap' }), x, Y + 0.03, z); for (let j = 0; j < 4; j++) k(golgesiz(ag(new THREE.IcosahedronGeometry(0.055, 1), '#96382f', { saf: true })), x + Math.cos(j * 1.57) * 0.06, Y + 0.2, z + Math.sin(j * 1.57) * 0.06); }
    for (const [x, z, a] of [[0.9, 1.45, 0], [1.25, 1.15, 2], [-0.3, -1.3, 4]]) { const t = new THREE.Group(), b = ag(new THREE.IcosahedronGeometry(0.06, 1), '#d8cdb8'); b.scale.set(1.35, 1, 0.9); t.add(koy(b, 0, 0.1, 0), koy(IZ.koni(0.035, 0.1, 4, '#8a5a3c'), -0.08, 0.11, 0), uzuv([0.05, 0.12, 0], [0.09, 0.19, 0], 0.028, 0.022, '#d8cdb8'), koy(IZ.kutu(0.03, 0.03, 0.012, '#96382f'), 0.09, 0.2, 0), koy(IZ.kutu(0.05, 0.06, 0.03, '#b39a55'), 0, 0, 0)); k(t, x, Y + 0.02, z, a); }
    lamba(g, -1.5, Y, 1.0, 1.3); lamba(g, 1.55, Y, -1.1, 1.3); bank(g, 1.35, Y + 0.03, 0.4, -Math.PI / 2);
    [[-0.6, 0.65, '#8f5a72'], [1.0, -0.4, '#4b6685'], [-1.0, -0.05, '#7a756a'], [1.4, 2.6, '#b3935a']].forEach(([x, z, c]) => kisi(g, x, Y + 0.03, z, c));
    const as = new THREE.Group(); agaclar(as, [[-3.9, -2.6, 0.7]]); camlar(as, [[1.8, -3.9, 0.7]]); k(as, 0, Y - 0.1, 0);
    return g;
  }

  // ---------- Narlıdere Sahilevleri kıyı parkı ----------
  // Orijin kıyı çizgisindedir: -z deniz.
  function sahilevleri() {
    const g = new THREE.Group(), k = ekleyici(g), ahsap = '#9a8468', koyu = '#75624c', A = { doku: 'ahsap' }, celik = '#8d9496';
    k(IZ.pahli(10.4, 0.1, 4.2, 0.03, '#8a9a66', { doku: 'cim' }), 0, 0, 2.3);
    k(IZ.pahli(10.4, 0.7, 0.6, 0.03, '#a59d8c', { doku: 'beton' }), 0, -0.6, 0.0);
    for (let i = 0; i < 26; i++) if (Math.abs(-5 + i * 0.4) > 0.65) kaya(g, -5 + i * 0.4, -0.62, -0.42 - (i % 3) * 0.12, 0.2 + (i % 4) * 0.03, i % 2 ? '#989080' : '#87806f');
    k(dosek(10.38, 0.9, '#c9bd9f'), 0, 0.1, 0.72); k(dosek(10.38, 0.5, '#8f5f52', 'asfalt'), 0, 0.1, 1.45); for (let x = -5; x < 5.1; x += 0.5) k(golgesiz(IZ.kutu(0.25, 0.012, 0.025, '#dcdad0')), x, 0.13, 1.45);
    for (const s of [-1, 1]) korkuluk(g, [[s * 0.6, 0.1, -0.2], [s * 5.1, 0.1, -0.2]], 0.32, celik, 0.5, 0.022);
    // Ahşap iskele
    for (let i = 0; i < 28; i++) k(IZ.kutu(1.0, 0.05, 0.155, [ahsap, '#8d785e', '#a38d70'][i % 3], A), 0, -0.02, -0.25 - i * 0.165);
    for (let i = 0; i < 6; i++) k(IZ.kutu(2.6, 0.05, 0.155, [ahsap, '#8d785e', '#a38d70'][i % 3], A), 0, -0.02, -4.86 + i * 0.165 - 0.01 * i);
    for (const x of [-0.42, 0.42]) k(IZ.kutu(0.08, 0.1, 4.7, koyu, A), x, -0.12, -2.5);
    for (const z of [-1, -2.2, -3.4, -4.7]) for (const x of [-0.42, 0.42]) k(IZ.silindir(0.06, 0.06, 0.95, 8, koyu, A), x, -1.0, z);
    for (const x of [-1.15, 1.15]) for (const z of [-4.05, -4.75]) k(IZ.silindir(0.06, 0.06, 1.2, 8, koyu, A), x, -1.0, z);
    for (const s of [-1, 1]) korkuluk(g, [[s * 0.47, 0.03, -0.4], [s * 0.47, 0.03, -3.9]], 0.32, koyu, 0.58, 0.028);
    // Yelkenli, balıkçı sandalı, kancabaş: gerçek tekne gövdeleri
    [[-2.6, -2.2, 0.3, '#e0ddd3', '#8f4a42', 1], [2.5, -3.0, -0.4, '#dcd8cc', '#4a6a86', 1], [-3.4, -4.4, 1.2, '#cfc6b0', '#5b7f74', 0]].forEach(([x, z, ry, renk, s, y]) => {
      const t = new THREE.Group(), e = ekleyici(t), G = sivriPruva(0.3, 2.3), D = { doku: 'duz' };
      e(tekneGovdesi(1.8, G, 0.4, -0.12, (u) => 0.22 + 0.1 * u * u, 0.18, renk, 14, D), 0, 0, 0);
      e(golgesiz(tekneGovdesi(1.8, (u) => G(u) + 0.01, 1, 0.13, (u) => 0.18 + 0.08 * u * u, 0.17, s, 14, D)), 0, 0, 0);
      e(golgesiz(tekneGovdesi(1.6, (u) => G(u) * 0.84, 1, 0.2, (u) => 0.235 + 0.1 * u * u, 0.14, '#a38d70', 12, A)), 0, 0, 0);
      if (y) {
        e(IZ.pahli(0.55, 0.14, 0.32, 0.04, renk, D), 0.15, 0.24, 0); e(camKutu(0.42, 0.06, 0.33), 0.15, 0.29, 0);
        e(IZ.silindir(0.016, 0.024, 2.0, 7, celik), 0.2, 0.24, 0); t.add(cubuk([0.2, 0.5, 0], [-0.72, 0.5, 0], 0.03, celik));
        e(yukselt([[0.17, 0.56], [-0.7, 0.56], [-0.45, 1.1], [0.17, 2.15]], 0.015, '#e9e6dc', D), 0, 0, 0); e(yukselt([[0.25, 1.85], [0.25, 0.6], [0.92, 0.4]], 0.015, '#e2ded2', D), 0, 0, 0);
        t.add(golgesiz(cubuk([0.2, 2.22, 0], [1.0, 0.34, 0], 0.007, celik)), golgesiz(cubuk([0.2, 2.22, 0], [-0.85, 0.24, 0], 0.007, celik)));
      } else {
        e(IZ.pahli(0.42, 0.36, 0.34, 0.03, '#e0ddd3', D), 0.1, 0.24, 0); e(camKutu(0.43, 0.12, 0.28), 0.1, 0.42, 0); e(IZ.pahli(0.54, 0.04, 0.44, 0.01, s), 0.1, 0.6, 0);
        for (const q of [-0.5, -0.38]) { const m = IZ.silindir(0.09, 0.09, 0.3, 10, '#7a6a48'); m.rotation.x = Math.PI / 2; e(m, q, 0.32, -0.15); }
      }
      k(t, x, -0.5, z, ry);
    });
    for (const [x, z] of [[1.5, -1.5], [4.2, -4.2], [-4.6, -2.8]]) { k(ag(new THREE.IcosahedronGeometry(0.1, 1), '#b8744a'), x, -0.5, z); k(IZ.silindir(0.015, 0.015, 0.25, 5, '#b8744a'), x, -0.42, z); }
    kisi(g, 0.95, 0.03, -4.4, '#5b7f74'); g.add(uzuv([1.02, 0.35, -4.5], [1.35, 0.95, -5.2], 0.01, 0.005, '#3a3a3a')); g.add(golgesiz(cubuk([1.35, 0.95, -5.2], [1.4, -0.5, -5.5], 0.004, '#cfd2d0'))); k(IZ.silindir(0.07, 0.06, 0.13, 8, '#5f6d78'), 1.2, 0.03, -4.25);
    guvercin(g, -1.0, 0.03, -4.5, 2.0); guvercin(g, -0.6, 0.03, -4.7, 3.4);
    // Çardak ve piknik masaları
    k(cardak(2.2, 1.25, 1.6, ahsap, true), 3.6, 0.1, 3.2); piknikMasasi(g, 3.6, 0.1, 3.2, 0.1); piknikMasasi(g, 1.4, 0.1, 3.6, 0.5);
    // Oyun alanı: kauçuk zemin, kaydırak, salıncak
    k(golgesiz(IZ.kabarik(bicim(-3.1, 3.05, 1.75, 1.05, 26, 0.05, 4), 0.03, '#a8705c', { doku: 'asfalt' })), 0, 0.09, 0); k(golgesiz(IZ.kabarik(bicim(-3.8, 3.0, 0.7, 0.6, 20, 0.05, 6), 0.02, '#6d8590', { doku: 'asfalt' })), 0, 0.115, 0);
    kaydirak(g, -4.2, 0.12, 2.5, 0.5); salincak(g, -2.5, 0.12, 3.2, 0.2); kisi(g, -3.3, 0.12, 3.6, '#b3935a');
    // Spor aletleri, tarhlar, banklar, lambalar, ağaçlar
    for (const z of [2.6, 3.6]) { g.add(cubuk([-0.3, 0.1, z], [-0.3, 1.15, z], 0.05, '#7f8a8c'), cubuk([0.4, 0.1, z], [0.4, 1.15, z], 0.05, '#7f8a8c'), cubuk([-0.3, 1.12, z], [0.4, 1.12, z], 0.035, '#5f7a86')); }
    for (const [x, c] of [[-2.0, ['#a05048', '#c9ad5c']], [0.6, ['#9a6478', '#e0ddd3']], [3.4, ['#c9ad5c', '#a05048']]]) cicekTarhi(g, x, 0.1, 1.95, 1.2, 0.3, c);
    for (const x of [-4.4, -1.2, 1.6, 4.4]) bank(g, x, 0.13, 1.02, Math.PI);
    for (const x of [-3.0, 0.2, 3.0]) lamba(g, x, 0.1, 1.05, 1.6);
    [[-0.6, 0.6, '#8f5a72'], [2.6, 0.65, '#4b6685'], [2.4, 2.6, '#b3935a'], [-3.7, 0.55, '#7a756a']].forEach(([x, z, c]) => kisi(g, x, 0.13, z, c));
    // Bisikletli
    const bs = new THREE.Group(); for (const x of [-0.2, 0.2]) bs.add(koy(ag(new THREE.TorusGeometry(0.11, 0.012, 4, 14), '#2f3335'), x, 0.12, 0));
    bs.add(cubuk([-0.2, 0.12, 0], [-0.06, 0.3, 0], 0.018, '#8f4a42'), cubuk([-0.06, 0.3, 0], [0.15, 0.3, 0], 0.018, '#8f4a42'), cubuk([0.2, 0.12, 0], [0.14, 0.38, 0], 0.018, '#8f4a42'), cubuk([0, 0.12, 0], [0.15, 0.3, 0], 0.018, '#8f4a42'));
    kisi(bs, -0.04, 0.18, 0, '#4b6685'); k(bs, 4.2, 0.13, 1.45);
    agaclar(g, [[-4.9, 3.9, 0.75], [-1.2, 4.0, 0.8], [2.3, 4.15, 0.7]]); palmiye(g, -1.6, 0.1, 2.3, 0.75); palmiye(g, 2.2, 0.1, 2.3, 0.75); palmiye(g, 5.0, 0.1, 2.2, 0.7);
    return g;
  }

  // ---------- Kızılçullu Su Kemerleri ----------
  // Meles vadisini aşan, birbirine koşut iki kemer dizisi. Öndekinin üst sırası ince uzun gözlü; dere üstünde
  // büyük alt kemer ve onun üstünde basık orta kemer vardır, yanlarda göz sırası yamaca oturdukça kısalır.
  function suKemerleri() {
    const g = new THREE.Group(), k = ekleyici(g), r = rastgele(53);
    const tas = '#9c907a', koyu = '#857a67', acik = '#b0a48c', tugla = '#94705c', T = { doku: 'tas' }, MZ = { doku: 'moloz' }, TG = { doku: 'tugla' };
    const yumusak = (a, b, v) => { const q = Math.min(1, Math.max(0, (v - a) / (b - a))); return q * q * (3 - 2 * q); };
    // Vadi yamaçları: ortada dere, iki yanda yükselip levha kenarına inen sırtlar
    const zemin = (x, z) => 0.1 + (1.85 * yumusak(0.95, 4.3, Math.abs(x)) + 0.07 * Math.sin(x * 2.7 + z * 2.1) * yumusak(1.1, 2, Math.abs(x))) * (1 - yumusak(1.55, 2.7, Math.abs(z + 0.45) - 0.35)) * (1 - 0.94 * yumusak(4.75, 5.3, Math.abs(x)));
    const TZ = [], NX = 36, NZ = 18;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const P = (a, b) => { const x = -5.3 + (a / NX) * 10.6, z = -2.7 + (b / NZ) * 5.4; return [x, a % NX && b % NZ ? zemin(x, z) : 0.1, z]; }, a = P(i, j);
      dortgen(TZ, a, P(i, j + 1), P(i + 1, j + 1), P(i + 1, j));
    }
    g.add(ucgenAg(TZ, '#8b905f', { doku: 'cim' })); k(IZ.kutu(10.6, 0.09, 5.4, '#8b7a5b', { doku: 'duz' }), 0, 0, 0);
    // Meles Çayı
    const dere = (en, ek) => { const s = [], q = []; for (let i = 0; i <= 14; i++) { const z = -2.68 + i * 0.3829, x = 0.12 * Math.sin(z * 1.5); s.push([x - en - ek * Math.sin(z * 4), z]); q.push([x + en + ek * Math.sin(z * 3 + 1), z]); } return s.concat(q.reverse()); };
    k(golgesiz(IZ.kabarik(dere(0.84, 0.06), 0.09, '#a29782', MZ)), 0, 0.07, 0); k(golgesiz(IZ.kabarik(dere(0.55, 0.06), 0.03, '#6f8c80', SU)), 0, 0.15, 0);
    for (let i = 0; i < 30; i++) { const z = -2.55 + r() * 5.1, s = i % 2 ? 1 : -1; kaya(g, 0.12 * Math.sin(z * 1.5) + s * (0.42 + r() * 0.42), 0.13, z, 0.06 + r() * 0.1, ['#9a917f', '#aaa08c', '#867e6e'][i % 3]); }

    // Ayakta duran gözleri delik olarak bırakan duvar: goz = [x, genişlik, taban y, özengi y, sivrilik]
    function duvar(x0, x1, ust, d, z, gozler, renk, doku) {
      const s = new THREE.Shape([[x0, 0.1], [x1, 0.1], [x1, ust], [x0, ust]].map((p) => new THREE.Vector2(p[0], p[1])));
      gozler.forEach(([x, w, y0, y1, c]) => { const h = new THREE.Path(), n = [[x - w / 2, y0]].concat(yay(w, c, 6).map((q) => [x + q[0], y1 + q[1]]), [[x + w / 2, y0]]); h.setFromPoints(n.map((q) => new THREE.Vector2(q[0], q[1]))); s.holes.push(h); });
      // Gece: eteklerden vuran projektörlerin taşa verdiği sıcaklık
      k(ag(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), renk, { doku, isik: '#b98a5c', guc: 0.05 }), 0, 0, z);
      gozler.forEach(([x, w, y0, y1, c]) => {
        k(kemerHalka(w - 0.005, 0.085, d + 0.035, tugla, TG, c, 6), x, y1, z);
        // Gece kemer içini yalayan sıcak ışık
        k(golgesiz(yukselt(yay(w, c, 6, 0.003).concat(yay(w, c, 6, -0.012).reverse()), d * 0.82, '#a08a70', { doku: 'duz', isik: '#ffb869', guc: 0.75 })), x, y1, z);
      });
    }
    // Ön kemer: dokuz ince uzun üst göz
    const UST = 4.05, Z1 = 0.75, GZ = [];
    for (let i = -4; i <= 4; i++) { const x = i * 1.12, y = i ? Math.max(2.02, zemin(x, Z1) + 0.02) : 3.02; GZ.push([x, i ? 0.8 : 0.72, y, i ? 3.42 : 3.44, 0.03]); }
    GZ.push([0, 1.3, 1.98, 2.24, 0], [0, 1.72, 0.12, 0.88, 0]);
    for (const s of [-1, 1]) GZ.push([s * 1.62, 0.5, 1.35, 1.6, 0], [s * 1.62, 0.52, 0.55, 0.85, 0]);
    duvar(-5.15, 5.15, UST, 0.56, Z1, GZ, tas, 'moloz');
    // Dere ayaklarının iri destekleri; tepelerinde ot bitmiş
    for (const s of [-1, 1]) for (const q of [-1, 1]) {
      const b = [[-0.24, 0.1, 0], [0.24, 0.1, 0], [0.24, 0.1, 0.62], [-0.24, 0.1, 0.62], [-0.19, 1.95, 0], [0.19, 1.95, 0], [0.19, 1.95, 0.3], [-0.19, 1.95, 0.3]], R = [];
      dortgen(R, b[3], b[2], b[6], b[7]); dortgen(R, b[2], b[1], b[5], b[6]); dortgen(R, b[0], b[3], b[7], b[4]); dortgen(R, b[7], b[6], b[5], b[4]);
      k(ucgenAg(R, koyu, MZ), s * 1.1, 0, Z1 + q * 0.27, q > 0 ? 0 : Math.PI); cali(g, s * 1.1, 1.9, Z1 + q * 0.42, 0.13, '#8b8f55');
    }
    // Taş silmeler, su yolu ve yer yer kopmuş kapak taşları
    k(IZ.kutu(2.75, 0.07, 0.64, acik, T), 0, 1.88, Z1); k(IZ.kutu(10.34, 0.06, 0.64, acik, T), 0, UST, Z1);
    for (const s of [-1, 1]) k(IZ.kutu(10.2, 0.14, 0.14, tas, MZ), 0, UST + 0.06, Z1 + s * 0.2); k(golgesiz(IZ.kutu(10.2, 0.02, 0.28, '#5f5647', { doku: 'duz' })), 0, UST + 0.06, Z1);
    for (let i = 0; i < 21; i++) { if ([3, 4, 9, 14, 15, 19].includes(i)) continue; const p = IZ.kutu(0.46, 0.07, 0.6, i % 3 ? acik : tas, T); p.rotation.z = (r() - 0.5) * 0.06; k(p, -4.95 + i * 0.495, UST + 0.2, Z1); }
    // Arka kemer: daha alçak, sık ve küçük gözlü
    const Z2 = -1.55, GA = []; for (let i = -5; i <= 5; i++) { const x = i * 0.84; if (Math.abs(i) > 0) GA.push([x, 0.58, Math.max(1.6, zemin(x, Z2) + 0.02), 2.35, 0.03]); } GA.push([0, 0.6, 1.95, 2.4, 0], [0, 1.4, 0.12, 0.85, 0]);
    duvar(-4.75, 4.75, 2.92, 0.42, Z2, GA, '#91866f', 'moloz'); k(IZ.kutu(9.55, 0.07, 0.5, acik, T), 0, 2.92, Z2); for (let i = 0; i < 9; i++) if (i % 4 !== 2) k(IZ.kutu(0.9, 0.08, 0.4, i % 2 ? tas : koyu, MZ), -4.2 + i * 1.05, 2.98, Z2);
    // Kırık uçlar ve düşmüş taşlar
    for (const s of [-1, 1]) { k(IZ.pahli(0.2, 3.0, 0.5, 0.05, koyu, MZ), s * 5.16, 0.1, Z1); kaya(g, s * 5.14, 3.0, Z1, 0.2, tas); }
    for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (1.5 + r() * 3.2), z = 1.45 + r() * 0.8, b = IZ.pahli(0.14 + r() * 0.16, 0.12 + r() * 0.08, 0.16 + r() * 0.1, 0.02, [tas, koyu, acik][i % 3], { doku: 'duz' }); b.rotation.set(r() * 0.5, 0, r() * 0.5 - 0.25); k(b, x, zemin(x, z) - 0.03, z, r() * 3); }
    // Duvarda biten otlar ve sarkan sarmaşık
    for (const [x, z, y] of [[-3.5, Z1, UST + 0.16], [-2.95, Z1, UST + 0.16], [-0.5, Z1, UST + 0.16], [2.0, Z1, UST + 0.16], [4.5, Z1, UST + 0.16], [-2.2, Z2, 3.0], [2.8, Z2, 3.0], [0.5, Z1 + 0.2, 1.92], [-0.6, Z1 + 0.2, 1.92]]) cali(g, x, y, z, 0.09 + r() * 0.07, '#7d8a50');
    for (const [x, n] of [[2.8, 6], [-1.68, 4]]) for (let i = 0; i < n; i++) { const c = ag(new THREE.IcosahedronGeometry(0.13, 1), i % 2 ? '#5c6e3f' : '#6a7c48', { doku: 'yaprak' }); c.scale.z = 0.45; k(c, x + (r() - 0.5) * 0.2, 2.7 - i * 0.17, Z1 + 0.31); }
    // Vadi bitkisi: sazlar, çalılar, ağaçlar
    for (const z of [-2.4, -0.9, -0.5, 1.6, 2.0, 2.45]) for (const s of [-1, 1]) sazlik(g, s * (0.72 + r() * 0.12), 0.12, z, 0.42);
    const yer = (f) => (x, z, ...a) => { const p = new THREE.Group(); f(p, 0, 0, ...a); k(p, x, zemin(x, z) - 0.12, z); };
    [[-2.9, -0.45, 0.62], [-4.0, -0.5, 0.55], [3.2, -0.4, 0.62], [2.0, -0.55, 0.5], [-4.6, 2.1, 0.6], [4.5, 2.0, 0.55], [1.5, 2.25, 0.55]].forEach(([x, z, s], i) => yer(agac)(x, z, s, ['#66793f', '#5c6e3f', '#7d8a50'][i % 3]));
    for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * (1.25 + r() * 3.4), z = i % 3 ? 1.3 + r() * 1.0 : -0.9 + r() * 1.1; cali(g, x, zemin(x, z) - 0.03, z, 0.13 + r() * 0.12, i % 3 ? '#6f7d45' : '#8b8a52'); }
    // Çoban ve koyunlar, ziyaretçiler, bilgi panosu
    [[-2.1, 2.1, 0.4], [-2.6, 1.8, 2.4], [-1.7, 1.75, 3.6], [-3.1, 2.15, 5.2]].forEach(([x, z, ry]) => {
      const a = new THREE.Group(), yun = ag(new THREE.IcosahedronGeometry(0.105, 1), '#d3cab6', { doku: 'siva' }); yun.scale.set(1.35, 0.95, 0.9);
      a.add(koy(yun, 0, 0.2, 0), uzuv([0.13, 0.23, 0], [0.23, 0.16, 0], 0.045, 0.028, '#4d4238')); for (const q of [-0.08, 0.08]) for (const s of [-0.045, 0.045]) a.add(golgesiz(koy(IZ.kutu(0.022, 0.14, 0.022, '#4d4238'), q, 0, s)));
      k(a, x, zemin(x, z), z, ry);
    });
    kisi(g, -1.35, zemin(-1.35, 2.2), 2.2, '#6b5f4c'); kisi(g, 2.6, zemin(2.6, 2.1), 2.1, '#4b6685'); kisi(g, 2.95, zemin(2.95, 2.2), 2.2, '#8f5a72'); bilgiPanosu(g, 3.6, zemin(3.6, 2.35) - 0.02, 2.35, 0.2);
    return g;
  }

  // ---------- Hasanağa Bahçesi ----------
  function hasanaga() {
    const g = new THREE.Group(), k = ekleyici(g), tas = '#bdb39c', demir = '#3f4648';
    k(IZ.pahli(9.6, 0.1, 8.6, 0.03, '#84955f', { doku: 'cim' }), 0, 0, 0);
    k(dosek(1.0, 8.5, '#c2b69a'), 0, 0.1, 0); k(dosek(9.5, 0.9, '#c2b69a', 'parke', 0.035), 0, 0.1, 0.4);
    k(golgesiz(IZ.silindir(1.0, 1.0, 0.04, 28, '#c9bfa6', { doku: 'parke' })), 0, 0.1, 0.4);
    // Kemerli taş kapı, demir kanatlar, çevre duvarı ve parmaklık
    for (const s of [-1, 1]) { k(IZ.pahli(0.46, 1.9, 0.46, 0.03, '#cfc4a9', { doku: 'tas' }), s * 1.0, 0.1, -4.1); k(IZ.kutu(0.58, 0.1, 0.58, '#ddd4bd'), s * 1.0, 0.1, -4.1); k(IZ.kutu(0.56, 0.07, 0.56, '#ddd4bd'), s * 1.0, 1.62, -4.1); }
    k(gozluDuvar(2.46, 0.95, 0.36, [{ x: 0, w: 1.54, s: 0.0, c: 0 }], '#cfc4a9', { doku: 'tas' }), 0, 1.69, -4.1); k(kemerHalka(1.54, 0.12, 0.42, '#ddd4bd', { doku: 'duz' }, 0, 9), 0, 1.69, -4.1);
    k(IZ.kutu(2.66, 0.09, 0.5, '#ddd4bd'), 0, 2.64, -4.1); k(IZ.pahli(2.1, 0.36, 0.34, 0.03, '#cfc4a9', { doku: 'duz' }), 0, 2.73, -4.1); k(IZ.kutu(2.2, 0.06, 0.42, '#ddd4bd'), 0, 3.09, -4.1); yazi(g, 'HASANAĞA', 0, 2.82, -4.28, 0.18, '#4c4336', Math.PI);
    for (const s of [-1, 1]) { const q = new THREE.Group(); for (let i = 0; i < 7; i++) q.add(golgesiz(koy(IZ.kutu(0.022, 1.35 + i * 0.03, 0.022, demir), 0.05 + i * 0.11, 0.03, 0))); for (const y of [0.12, 0.75, 1.3]) q.add(koy(IZ.kutu(0.74, 0.03, 0.03, demir), 0.38, y, 0)); k(q, s * 0.77, 0.1, -4.1, s > 0 ? 1.25 + Math.PI / 2 : Math.PI / 2 - 1.25 + 0.0); }
    const duvar = (x, z, w, ry) => { const b = new THREE.Group(); b.add(IZ.kutu(w, 0.26, 0.18, tas, { doku: 'moloz' }), koy(IZ.kutu(w, 0.04, 0.24, '#cfc4a9'), 0, 0.26, 0)); for (let i = 0; i <= w / 0.2; i++) b.add(golgesiz(koy(IZ.kutu(0.018, 0.34, 0.018, demir), -w / 2 + 0.02 + i * 0.2, 0.3, 0))); b.add(koy(IZ.kutu(w, 0.02, 0.025, demir), 0, 0.58, 0)); k(b, x, 0.1, z, ry); };
    for (const s of [-1, 1]) { duvar(s * 2.95, -4.18, 3.4); duvar(s * 2.65, 4.18, 4.1); }
    for (const s of [-1, 1]) { k(IZ.kutu(0.22, 0.32, 8.3, '#5f7044', { doku: 'yaprak' }), s * 4.66, 0.1, 0); }
    // Yarım daire amfi tiyatro ve ahşap sahne
    for (let i = 0; i < 4; i++) { const s = new THREE.Shape(), r0 = 0.95 + i * 0.32; s.absarc(0, 0, r0 + 0.33, 0, Math.PI, false); s.absarc(0, 0, r0, Math.PI, 0, true); const h = 0.14 * (i + 1); k(ag(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 16 }).rotateX(-Math.PI / 2), i % 2 ? '#c6bca5' : tas, { doku: 'tas' }), 2.6, 0.1, 3.1); }
    k(IZ.pahli(2.3, 0.2, 0.75, 0.02, '#94795a', { doku: 'ahsap' }), 2.6, 0.1, 3.55); k(IZ.kutu(2.3, 0.05, 0.05, '#75624c'), 2.6, 1.55, 3.85); for (const s of [-1.1, 1.1]) k(IZ.kutu(0.05, 1.45, 0.05, '#75624c'), 2.6 + s, 0.1, 3.85); k(golgesiz(IZ.kutu(2.1, 1.2, 0.02, '#6d6458')), 2.6, 0.32, 3.86);
    [[2.3, 3.5, 0.3, '#8f5a72'], [2.95, 3.55, 0.3, '#4b6685'], [1.75, 2.35, 0.24, '#7a756a'], [3.2, 2.1, 0.24, '#b3935a'], [2.5, 1.7, 0.38, '#557d74']].forEach(([x, z, y, c]) => kisi(g, x, y, z, c));
    // Çay bahçesi ve ahşap saçaklı çay ocağı
    k(golgesiz(IZ.kabarik(bicim(-2.7, -2.0, 1.75, 1.75, 26, 0.05, 5), 0.02, '#b9ac8d', { doku: 'duz' })), 0, 0.1, 0);
    [[-3.6, -2.2], [-2.1, -2.7], [-3.3, -0.9], [-1.85, -1.3]].forEach(([x, z], i) => semsiye(g, x, 0.12, z, i % 2 ? '#c9bd9f' : '#8d9a86'));
    k(IZ.pahli(1.6, 1.0, 0.95, 0.03, '#d9ccb0', { doku: 'siva' }), -3.6, 0.1, -3.5); k(IZ.kutu(1.66, 0.2, 1.01, '#a3977f', { doku: 'moloz' }), -3.6, 0.1, -3.5); k(kirmaCati(2.0, 0.42, 1.35, '#a9694f'), -3.6, 1.1, -3.5);
    pencere(g, -3.85, 0.48, -3.02, 0.6, 0.4, 0, '#75624c'); kapi(g, -3.05, 0.1, -3.02, 0.3, 0.72, 0, '#5b6f5a'); k(IZ.kutu(0.2, 0.4, 0.2, '#a3977f', { doku: 'moloz' }), -4.1, 1.25, -3.7);
    // Süs havuzu ve fıskiye
    k(IZ.torna([[1.12, 0], [1.12, 0.22], [1.16, 0.24], [1.16, 0.3], [0.96, 0.3], [0.94, 0.16], [0, 0.16]], 28, '#cfc8b8', { doku: 'mermer' }), -2.8, 0.1, 2.7); k(golgesiz(IZ.silindir(0.95, 0.95, 0.02, 28, SUR, SU)), -2.8, 0.31, 2.7);
    k(IZ.torna([[0.2, 0], [0.09, 0.1], [0.08, 0.35], [0.34, 0.46], [0.38, 0.52], [0.3, 0.5], [0.06, 0.46], [0.05, 0.62], [0, 0.64]], 18, '#cfc8b8', { doku: 'mermer' }), -2.8, 0.3, 2.7); fiskiye(g, -2.8, 0.9, 2.7, 0.35);
    for (let i = 0; i < 8; i++) { const a = i * 0.785; g.add(golgesiz(cubuk([-2.8 + Math.cos(a) * 0.37, 0.8, 2.7 + Math.sin(a) * 0.37], [-2.8 + Math.cos(a) * 0.46, 0.33, 2.7 + Math.sin(a) * 0.46], 0.014, '#d3e4e4'))); }
    // Ulu ağaçlar ve servi sırası (Aliotti bahçesinden kalan)
    [[3.9, -3.4, 1.25], [2.3, -2.6, 1.15], [4.0, -1.5, 1.0], [-4.1, 1.5, 1.1], [-1.2, 3.8, 0.9], [1.0, -3.0, 0.8], [4.2, 1.2, 0.8], [-4.1, 3.8, 0.9]].forEach(([x, z, s], i) => agac(g, x, z, s, ['#5b6f42', '#4d6038', '#6a7c48'][i % 3]));
    palmiye(g, -1.3, 0.1, -3.7, 1.0); palmiye(g, 1.3, 0.1, -3.75, 0.0 + 1.0);
    // Tarhlar, büst, banklar, lambalar, salıncak
    for (const z of [-2.7, -1.5, 1.8, 3.0]) for (const s of [-1, 1]) if (z < 1 || s < 0) cicekTarhi(g, s * 0.78, 0.1, z, 0.3, 0.9, z < -2 || z > 2 ? ['#a05048', '#c9ad5c', '#e0ddd3'] : ['#9a6478', '#e0ddd3']);
    const tunc = { doku: 'metal', metal: 0.45, puruz: 0.55 };
    k(IZ.pahli(0.5, 0.12, 0.5, 0.02, '#cfc8b8'), 0, 0.14, 0.4); k(IZ.pahli(0.32, 0.72, 0.32, 0.02, '#cfc8b8', { doku: 'mermer' }), 0, 0.26, 0.4); k(IZ.kutu(0.4, 0.05, 0.4, '#cfc8b8'), 0, 0.98, 0.4);
    k(IZ.torna([[0.14, 0], [0.17, 0.08], [0.12, 0.16], [0.05, 0.2], [0.05, 0.25], [0, 0.25]], 14, '#6b5d42', tunc), 0, 1.03, 0.4).scale.z = 0.7; const bs = ag(new THREE.IcosahedronGeometry(0.085, 2), '#6b5d42', tunc); bs.scale.set(0.9, 1.2, 1); k(bs, 0, 1.36, 0.4);
    salincak(g, 3.0, 0.1, -0.75, 0); kaydirak(g, 1.7, 0.1, -1.2, 0.4);
    lamba(g, -1.4, 0.1, -3.2, 1.4); lamba(g, 0.7, 0.1, 1.2, 1.4); lamba(g, -0.7, 0.1, 3.9, 1.4); bank(g, -0.75, 0.13, 0.95, Math.PI); bank(g, 1.6, 0.13, 0.95, Math.PI); bank(g, -2.4, 0.13, 0.95, Math.PI);
    [[-0.1, -2.2, '#4b6685'], [-1.5, 0.4, '#8f5a72'], [0.2, 2.4, '#557d74'], [2.2, 0.35, '#b3935a'], [-1.4, 2.9, '#7a756a']].forEach(([x, z, c]) => kisi(g, x, 0.14, z, c));
    return g;
  }

  // Yarış atı: önü +x; bacak çiftleri ayrı gruplarda döner. binici: forma rengi
  function yarisAti(renk, binici) {
    const a = new THREE.Group(), yele = '#2b211a', gv = ag(new THREE.IcosahedronGeometry(0.13, 2), renk, { doku: 'duz' });
    gv.scale.set(1.85, 0.95, 0.78); a.add(koy(gv, 0, 0.43, 0));
    a.add(uzuv([0.17, 0.46, 0], [0.36, 0.68, 0], 0.085, 0.048, renk), uzuv([0.33, 0.69, 0], [0.5, 0.58, 0], 0.05, 0.03, renk), cubuk([0.12, 0.55, 0], [0.33, 0.74, 0], 0.025, yele), uzuv([-0.22, 0.48, 0], [-0.4, 0.3, 0], 0.03, 0.012, yele));
    for (const s of [-0.022, 0.022]) a.add(koy(IZ.koni(0.014, 0.05, 4, renk), 0.34, 0.72, s));
    const bacak = [0.17, -0.19].map((x, i) => {
      const b = new THREE.Group();
      for (const s of [-0.055, 0.055]) { const o = s > 0 ? 0.07 : -0.03; b.add(uzuv([0, 0.02, s], [o, -0.18, s], 0.045, 0.024, renk), uzuv([o, -0.18, s], [o - 0.03 + i * 0.01, -0.36, s], 0.02, 0.016, renk), koy(IZ.kutu(0.04, 0.03, 0.035, yele), o - 0.02, -0.38, s)); }
      IZ.birlestir(b); b.traverse(golgesiz); b.position.set(x, 0.39, 0); a.add(b); return b;
    });
    if (binici) { a.add(golgesiz(koy(IZ.kutu(0.18, 0.02, 0.2, '#e0ddd3'), 0, 0.54, 0)), uzuv([-0.05, 0.6, 0], [0.14, 0.74, 0], 0.055, 0.05, binici), koy(ag(new THREE.IcosahedronGeometry(0.045, 1), binici), 0.19, 0.8, 0)); for (const s of [-1, 1]) a.add(uzuv([-0.05, 0.6, s * 0.05], [0.07, 0.5, s * 0.115], 0.035, 0.022, '#e0ddd3'), uzuv([0.12, 0.72, s * 0.05], [0.24, 0.62, s * 0.03], 0.02, 0.014, binici)); }
    return { a, bacak };
  }

  // ---------- Şirinyer Hipodromu ----------
  function hipodrom() {
    const g = new THREE.Group(), k = ekleyici(g), beyaz = '#dfe0da', celik = '#8d9496', M = { doku: 'duz' }, B = { doku: 'beton' }, OZ = 0.6;
    // Pist: iki uzun düzlük ve iki yarım daire dönüş. s = 0..1 çevre boyunca konum, r dönüş yarıçapı
    const DZ = 2.4, konum = (r, s) => {
      const c = 4 * DZ + TAU * r; let q = (((s % 1) + 1) % 1) * c;
      if (q < 2 * DZ) return [DZ - q, r]; q -= 2 * DZ;
      if (q < Math.PI * r) { const a = q / r; return [-DZ - Math.sin(a) * r, Math.cos(a) * r]; } q -= Math.PI * r;
      if (q < 2 * DZ) return [-DZ + q, -r]; q -= 2 * DZ;
      const a = q / r; return [DZ + Math.sin(a) * r, -Math.cos(a) * r];
    };
    const cevre = (r, n) => { const p = []; for (let i = 0; i < n; i++) p.push(konum(r, i / n)); return p; };
    const oval = (r, h, renk, doku, y) => k(golgesiz(IZ.kabarik(cevre(r, 72), h, renk, { doku })), 0, y, OZ);
    k(IZ.pahli(7.4, 0.06, 0.6, 0.02, '#b7b2a4', B), 0, 0, -3.2);
    // Dış kum pist, iç çim pist ve orta alan
    oval(3.5, 0.06, '#a99c78', 'duz', 0); oval(3.38, 0.03, '#b59f76', 'duz', 0.055); oval(2.55, 0.03, '#8d9a63', 'cim', 0.075); oval(2.42, 0.03, '#728a4c', 'cim', 0.09); oval(1.75, 0.03, '#879862', 'cim', 0.105);
    const cit = (r, y, n, h) => { const p = cevre(r, n).map((q) => [q[0], y, OZ + q[1]]); p.push(p[0]); for (let i = 0; i < n; i++) { k(golgesiz(IZ.kutu(0.025, h, 0.025, beyaz)), p[i][0], y, p[i][2]); g.add(golgesiz(cubuk([p[i][0], y + h, p[i][2]], [p[i + 1][0], y + h, p[i + 1][2]], 0.03, beyaz))); } };
    cit(3.44, 0.06, 56, 0.24); cit(2.48, 0.1, 48, 0.24); cit(1.77, 0.12, 40, 0.2);
    // Tribün: basamaklı oturma, basın katı, konsol çatı ve makaslar
    const T0 = -3.55, renkler = ['#5f7a86', '#8a5a4c', '#b3a67c'];
    for (let i = 0; i < 9; i++) { k(IZ.kutu(6.4, 0.3 + i * 0.19, 0.25, i % 2 ? '#b9b5a8' : '#aeaa9d', B), 0, 0, T0 - i * 0.25); for (let b = 0; b < 4; b++) k(golgesiz(IZ.kutu(1.36, 0.05, 0.1, renkler[b % 3])), -2.35 + b * 1.567, 0.3 + i * 0.19, T0 - i * 0.25 - 0.04); }
    for (const s of [-1, 1]) k(yukselt([[0, 0], [2.3, 0], [2.3, 2.0], [0, 0.48]], 0.08, '#a29e91', B), s * 3.24, 0, T0 + 0.12, Math.PI / 2);
    k(IZ.pahli(6.4, 0.95, 0.5, 0.03, '#cfcabb', { doku: 'siva' }), 0, 1.82, -5.95 + 0.05); k(golgesiz(IZ.kutu(6.1, 0.42, 0.04, CAMR, CAM)), 0, 2.12, -5.64); for (let i = 0; i <= 12; i++) k(golgesiz(IZ.kutu(0.03, 0.42, 0.05, beyaz)), -3.05 + i * 0.508, 2.12, -5.62);
    k(IZ.pahli(6.4, 1.82, 0.36, 0.02, '#bdb8aa', B), 0, 0, -5.97); for (let i = 0; i < 8; i++) for (const y of [0.35, 1.1]) pencere(g, -2.8 + i * 0.8, y, -6.15, 0.4, 0.4, Math.PI, '#a29e91');
    for (let i = 0; i < 7; i++) { const x = -3.15 + i * 1.05; g.add(cubuk([x, 2.7, -5.85], [x, 3.55, -5.75], 0.07, celik, M), cubuk([x, 3.5, -5.75], [x, 3.02, -3.15], 0.05, celik, M), cubuk([x, 2.95, -5.6], [x, 3.2, -4.3], 0.035, celik, M)); for (let j = 0; j < 3; j++) g.add(golgesiz(cubuk([x, 3.0 + j * 0.08, -5.4 + j * 0.42], [x, 3.38 - j * 0.09, -5.1 + j * 0.42], 0.018, celik))); }
    const ct = IZ.kutu(6.9, 0.07, 3.0, '#c9cdca', { doku: 'kursun' }); ct.rotation.x = 0.17; k(ct, 0, 3.32, -4.42); k(IZ.kutu(6.94, 0.2, 0.05, '#5f7a86'), 0, 2.98, -2.93);
    for (const x of [-1.6, 1.6]) for (let i = 0; i < 9; i++) k(golgesiz(IZ.kutu(0.16, 0.06, 0.12, '#cfcabb')), x, 0.36 + i * 0.19, T0 - i * 0.25 + 0.06);
    // Seyirciler
    const r = rastgele(19), sr = ['#8a5a4c', '#4b6685', '#b3935a', '#dcd8cc', '#557d74', '#8f5a72', '#4f565b'];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 22; j++) { if (r() > 0.42) continue; const x = -3.0 + j * 0.285, z = T0 - i * 0.25 - 0.02, y = 0.34 + i * 0.19; k(golgesiz(IZ.kutu(0.11, 0.17, 0.08, sr[Math.floor(r() * 7)])), x, y, z); k(golgesiz(IZ.kutu(0.065, 0.075, 0.065, '#b98d6e')), x, y + 0.175, z); }
    // Gece yarışları için projektör direkleri
    [[-5.4, -2.6], [5.6, -2.2], [-3.0, 4.2], [3.0, 4.2]].forEach(([x, z]) => { k(IZ.silindir(0.035, 0.06, 3.3, 8, celik, M), x, 0, z); const p = new THREE.Group(); p.add(IZ.kutu(0.7, 0.3, 0.05, '#5f6468')); for (let i = 0; i < 8; i++) p.add(golgesiz(koy(IZ.kutu(0.13, 0.1, 0.04, '#e6e2d0', { isik: '#fff1c4', guc: 1.6 }), -0.255 + (i % 4) * 0.17, 0.04 + (i > 3 ? 0.13 : 0), 0.04))); p.rotation.x = 0.25; p.rotation.order = 'YXZ'; k(p, x, 3.3, z, Math.atan2(-x, OZ - z)); });
    // Bitiş direği, hakem kulesi, skor tabelası, start kapanı
    k(IZ.silindir(0.025, 0.03, 1.1, 8, beyaz), 0, 0.08, -2.98); const bd = ag(new THREE.TorusGeometry(0.14, 0.03, 6, 20), '#96382f'); k(bd, 0, 1.3, -2.98); g.add(golgesiz(cubuk([0, 0.09, -2.8], [0, 0.09, -1.98], 0.03, beyaz)));
    for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) k(IZ.kutu(0.05, 1.0, 0.05, celik), 1.6 + x, 0.12, -0.72 + z); k(IZ.pahli(0.8, 0.45, 0.6, 0.02, '#cfcabb'), 1.6, 1.1, -0.72); k(camKutu(0.7, 0.2, 0.62), 1.6, 1.25, -0.72); k(IZ.kutu(0.9, 0.05, 0.7, '#8a5a4c'), 1.6, 1.55, -0.72);
    for (const x of [-0.7, 0.7]) k(IZ.kutu(0.08, 0.7, 0.08, celik), -1.4 + x, 0.13, 0.9); k(IZ.pahli(2.0, 0.85, 0.14, 0.02, '#2f3638'), -1.4, 0.75, 0.9);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { k(golgesiz(IZ.kutu(1.1, 0.07, 0.02, '#c9ad5c', { isik: '#ffd27a', guc: 1.2 })), -1.62, 0.88 + i * 0.22, 0.9 + s * 0.075); k(golgesiz(IZ.kutu(0.34, 0.07, 0.02, '#c9ad5c', { isik: '#ffd27a', guc: 1.2 })), -0.72, 0.88 + i * 0.22, 0.9 + s * 0.075); }
    const sk = new THREE.Group(); for (let i = 0; i <= 8; i++) { sk.add(koy(IZ.kutu(0.7, 0.5, 0.025, '#5b7f74'), 0, 0.04, -0.4 + i * 0.1 * 1.0)); } sk.add(koy(IZ.kutu(0.75, 0.12, 0.88, '#5b7f74', M), 0, 0.56, 0)); for (const s of [-0.4, 0.4]) { const w = IZ.silindir(0.07, 0.07, 0.05, 8, '#2b2b2b'); w.rotation.x = Math.PI / 2; sk.add(koy(w, 0.2, 0.07, s)); } k(sk, 5.2, 0, 3.6, 0.7);
    golet(g, 0.09, 1.4, 1.1, 0.95, 0.5, 0.08, 9); ordek(g, 1.2, 0.17, 1.0, 0.5); for (const [x, z] of [[0.3, 0.2], [2.9, 0.9], [2.5, -0.3], [-0.5, -0.5], [-2.9, 0.6], [-2.7, 1.4]]) cali(g, x, 0.12, z, 0.17, '#66793f');
    // Ahırlar ve padok
    k(IZ.pahli(2.6, 0.85, 1.0, 0.02, '#d2c6ab', { doku: 'siva' }), 5.0, 0, -4.2); k(IZ.kutu(2.66, 0.16, 1.06, '#a3977f', { doku: 'moloz' }), 5.0, 0, -4.2); k(besikCati(1.15, 0.42, 2.6, '#a9694f', '#d2c6ab'), 5.0, 0.85, -4.2, Math.PI / 2);
    for (let i = 0; i < 5; i++) { k(golgesiz(IZ.kutu(0.3, 0.32, 0.03, '#2f2a24')), 4.0 + i * 0.5, 0.42, -3.69); k(IZ.kutu(0.32, 0.36, 0.04, '#5b6f5a', { doku: 'ahsap' }), 4.0 + i * 0.5, 0.04, -3.69); }
    k(golgesiz(IZ.silindir(0.62, 0.62, 0.03, 24, '#b59f76', { doku: 'duz' })), 5.3, 0, -2.95); cit2(g, 5.3, -2.95, 0.62, beyaz);
    const gz = yarisAti('#5f4433'); k(gz.a, 5.3, 0.02, -2.7, 0.3); kisi(g, 5.7, 0.03, -2.85, '#4b6685');
    bayrak(g, -3.9, -3.7, 3.0); agaclar(g, [[-5.0, -3.6, 0.8], [-4.6, -5.2, 0.8], [6.0, -5.2, 0.7], [4.2, -5.4, 0.75]]); kisi(g, 0.6, 0.06, -3.2, '#7a756a'); kisi(g, -1.4, 0.06, -3.25, '#8f5a72');
    // Yarışan atlar; başları yerel -x yönündedir
    const atlar = [['#6b4a35', '#8f3f38', 2.75], ['#33271f', '#b3935a', 2.92], ['#7a5a42', '#4b6685', 2.83], ['#8a857c', '#557d74', 3.05], ['#513626', '#75627f', 3.14]].map(([renk, forma, R], i) => {
      // Dörtnalın iki anı (toplanma ve açılma) sırayla gösterilir; her at tek çizim çağrısıdır
      const dis = new THREE.Group(), an = [[0.55, -0.6], [-0.5, 0.45]].map((b) => { const y = yarisAti(renk, forma); y.bacak.forEach((q, j) => (q.rotation.z = b[j])); y.a.rotation.y = Math.PI; const p = new THREE.Group(); p.add(y.a); IZ.birlestir(p); p.traverse(golgesiz); dis.add(p); return p; });
      dis.userData.canli = true; g.add(dis);
      return { a: dis, an, r: R, faz: -i * 0.013 };
    });
    g.userData.guncelle = (t) => {
      atlar.forEach((o) => {
        const s = -(t * 0.075 + o.faz + Math.sin(t * 0.3 + o.r * 9) * 0.008), dv = t * 11 + o.r * 5, p = konum(o.r, s), q = konum(o.r, s - 0.004), i = Math.sin(dv) > 0 ? 1 : 0;
        o.a.position.set(p[0], 0.09 + Math.abs(Math.sin(dv * 0.5)) * 0.05, OZ + p[1]);
        o.a.rotation.y = Math.atan2(q[1] - p[1], p[0] - q[0]);
        o.an[0].visible = !i; o.an[1].visible = !!i;
      });
    };
    g.userData.guncelle(0);
    return g;
  }
  function cit2(g, x, z, r, renk) { korkuluk(g, halkaNokta(x, 0, z, r, r, 14), 0.26, renk, 1, 0.022); }

  // ---------- Buca Gölet ----------
  function bucaGolet() {
    const g = new THREE.Group(), k = ekleyici(g), ahsap = '#9a8468', koyu = '#75624c', A = { doku: 'ahsap' };
    k(IZ.torna([[5.5, 0], [5.45, 0.06], [5.3, 0.1], [0, 0.1]], 40, '#84955f', { doku: 'cim' }), 0, 0, 0);
    // Göl kıyısını izleyen yürüyüş yolu, taş kenar, su
    const kiyi = (e) => bicim(0.1, 0, 3.45 + e, 2.95 + e, 44, 0.085, 13);
    k(golgesiz(IZ.kabarik(kiyi(0.72), 0.02, '#c2b69a', { doku: 'parke' })), 0, 0.1, 0); k(IZ.kabarik(kiyi(0.14), 0.08, '#a89d86', { doku: 'moloz' }), 0, 0.1, 0); k(golgesiz(IZ.kabarik(kiyi(0), 0.03, '#7f9378', SU)), 0, 0.17, 0);
    const yk = kiyi(0.78); for (let i = 0; i < 44; i++) { const a = yk[i], b = yk[(i + 1) % 44]; if (i > 7 && i < 13) continue; if (i % 2 === 0) k(golgesiz(IZ.kutu(0.03, 0.26, 0.03, koyu)), a[0], 0.1, a[1]); g.add(golgesiz(cubuk([a[0], 0.34, a[1]], [b[0], 0.34, b[1]], 0.022, koyu))); }
    // Adacık ve kemerli ahşap köprü
    k(IZ.kabarik(bicim(-0.9, 0.5, 0.95, 0.7, 20, 0.08, 6), 0.2, '#7d8f5a', { doku: 'cim' }), 0, 0.1, 0);
    const as = new THREE.Group(); [[0, 0, 0.85], [-0.5, 0.2, 0.62], [0.45, 0.1, 0.7], [0.1, -0.35, 0.6]].forEach(([x, z, s], i) => agac(as, x, z, s, ['#5b6f42', '#6a7c48', '#62763f'][i % 3])); k(as, -0.95, 0.19, 0.5); for (let i = 0; i < 10; i++) { const a = i * 0.63; kaya(g, -0.9 + Math.cos(a) * 0.98, 0.17, 0.5 + Math.sin(a) * 0.72, 0.12, i % 2 ? '#989080' : '#87806f'); }
    const kp = (u) => [-1.75 - u * 1.95, 0.26 + 0.34 * Math.sin(u * Math.PI), 0.5 + u * 0.25]; for (let i = 0; i < 15; i++) { const p = kp(i / 14), b = IZ.kutu(0.135, 0.035, 0.5, i % 2 ? ahsap : '#8d785e', A); b.rotation.set(0, 0.128, Math.cos((i / 14) * Math.PI) * -0.45); b.rotation.order = 'YZX'; k(b, p[0], p[1], p[2]).rotation.y = 0.128; }
    for (const s of [-0.24, 0.24]) korkuluk(g, [0, 0.25, 0.5, 0.75, 1].map((u) => { const p = kp(u); return [p[0], p[1] + 0.02, p[2] + s]; }), 0.28, koyu, 0.5, 0.024);
    // Fıskiyeler, su bisikletleri, kuğular, ördekler, nilüferler
    fiskiye(g, 1.3, 0.18, 0.6, 1.5); 
    [[-1.6, -1.2, '#b3935a', 0.4], [0.2, 2.2, '#5f7a86', 2.8]].forEach(([x, z, renk, ry]) => { const b = new THREE.Group(), e = ekleyici(b); for (const s of [-0.15, 0.15]) e(tekneGovdesi(0.72, sivriPruva(0.075, 2), 0.7, 0, () => 0.13, 0.06, '#dcd8cc', 7), 0, 0, s); e(IZ.pahli(0.42, 0.06, 0.36, 0.02, renk), -0.02, 0.13, 0); for (const s of [-0.09, 0.09]) { e(IZ.pahli(0.13, 0.1, 0.13, 0.02, renk), -0.12, 0.17, s); e(IZ.kutu(0.03, 0.17, 0.13, renk), -0.19, 0.2, s); } for (const q of [-0.2, 0.16]) for (const s of [-0.16, 0.16]) e(golgesiz(IZ.kutu(0.015, 0.36, 0.015, '#8d9496')), q, 0.17, s); e(IZ.pahli(0.48, 0.03, 0.4, 0.01, '#dcd8cc'), -0.02, 0.53, 0); k(b, x, 0.16, z, ry); });
    kugu(g, 2.5, 0.18, -1.3, 0.4); kugu(g, 2.0, 0.18, -1.7, 1.0); kugu(g, 1.6, 0.18, 1.7, 3.4); ordek(g, -2.2, 0.18, 1.6, 0.4); ordek(g, -2.5, 0.18, 1.4, 0.9, '#7c6e60'); ordek(g, 0.9, 0.18, -0.3, 3);
    for (const [x, z] of [[-2.7, -0.7], [-2.4, -1.1], [2.5, 1.5], [-0.3, -2.4], [0.1, -2.5]]) nilufer(g, x, 0.2, z);
    for (let i = 20; i < 29; i++) { const p = kiyi(-0.12)[i]; sazlik(g, p[0], 0.14, p[1], 0.5); }
    // Gezinti teknesi: beyaz borda, turuncu-kırmızı küpeşte ve güneşlik
    const gt = new THREE.Group(), gn = sivriPruva(0.26, 2.4), ge = ekleyici(gt); ge(tekneGovdesi(1.75, gn, 0.6, 0, (t) => 0.24 + 0.12 * Math.pow(Math.abs(t - 0.45) * 1.9, 2), 0.1, '#ded9cc', 14, { doku: 'duz' }), 0, 0, 0); ge(golgesiz(tekneGovdesi(1.77, (t) => gn(t) + 0.014, 1, 0.17, () => 0.235, 0.1, '#b9502f', 14, { doku: 'duz', saf: true })), 0, 0, 0);
    for (const q of [-0.55, -0.1, 0.35]) for (const s of [-0.19, 0.19]) ge(golgesiz(IZ.kutu(0.022, 0.42, 0.022, '#94795a')), q, 0.2, s); ge(IZ.pahli(1.1, 0.035, 0.5, 0.015, '#b9502f', { doku: 'duz', saf: true }), -0.1, 0.62, 0); for (const s of [-0.15, 0.15]) ge(golgesiz(IZ.kutu(0.9, 0.05, 0.1, '#94795a', A)), -0.1, 0.24, s); k(gt, 1.0, 0.15, -1.35, 0.35);
    // Kıyıdan suya uzanan kahve köşkü: turuncu ahşap direkler, kiremit çatı, masalar
    const ks = new THREE.Group(), ke = ekleyici(ks), dr = '#b0703f'; ke(IZ.kutu(1.7, 0.07, 1.3, ahsap, A), 0, 0.2, 0); for (const x of [-0.75, 0, 0.75]) for (const z of [-0.55, 0.55]) { ke(IZ.kutu(0.11, 1.05, 0.11, dr, A), x, 0.25, z); ke(IZ.silindir(0.05, 0.05, 0.3, 6, koyu, A), x, -0.05, z); }
    for (const z of [-0.55, 0.55]) ke(IZ.kutu(1.75, 0.1, 0.1, dr, A), 0, 1.24, z); ke(kirmaCati(2.15, 0.5, 1.75, '#a9694f'), 0, 1.33, 0); korkuluk(ks, [[-0.75, 0.27, 0.5], [-0.75, 0.27, -0.55], [0.75, 0.27, -0.55], [0.75, 0.27, 0.5]], 0.3, dr, 0.3, 0.024); for (const x of [-0.38, 0.38]) { ke(IZ.kutu(0.3, 0.03, 0.3, '#ded9cc'), x, 0.5, 0); ke(IZ.kutu(0.05, 0.24, 0.05, koyu), x, 0.27, 0); } kisi(ks, 0.05, 0.27, 0.15, '#8f5a72'); ke(golgesiz(IZ.kutu(0.12, 0.12, 0.12, '#e8dcb8', { isik: '#ffce80', guc: 1.6 })), 0, 1.1, 0); k(ks, 3.05, 0, 0.15, Math.PI / 2);
    // Seyir iskelesi
    for (let i = 0; i < 9; i++) k(IZ.kutu(1.5, 0.045, 0.13, i % 2 ? ahsap : '#8d785e', A), 1.9, 0.24, -3.25 + i * 0.137); korkuluk(g, [[1.18, 0.28, -2.5], [1.18, 0.28, -2.12], [2.62, 0.28, -2.12], [2.62, 0.28, -2.5]], 0.3, koyu, 0.36, 0.024);
    // Göl kahvesi: cam cepheli, ahşap saçaklı, teraslı
    k(IZ.pahli(1.8, 1.0, 1.1, 0.03, '#d5c8ad', { doku: 'siva' }), 3.4, 0.1, 2.95, -0.75); const kf = new THREE.Group(); for (const s of [-0.55, 0, 0.55]) pencere(kf, s, 0.3, -0.55, 0.4, 0.5, Math.PI, '#75624c'); for (const s of [-0.5, 0.5]) pencere(kf, s, 0.4, 0.55, 0.3, 0.4, 0, '#75624c'); kf.add(koy(kirmaCati(2.3, 0.5, 1.6, '#a9694f'), 0, 1.0, 0), koy(IZ.kutu(0.2, 0.4, 0.2, '#a3977f', { doku: 'moloz' }), 0.5, 1.2, 0.2)); k(kf, 3.4, 0.1, 2.95, -0.75);
    semsiye(g, 4.35, 0.12, 1.6, '#8d9a86');
    // Zeki-Metin amfi tiyatro: göle bakan basamaklar ve sahne
    for (let i = 0; i < 4; i++) { const s = new THREE.Shape(), r0 = 0.62 + i * 0.27, h = 0.12 * (i + 1); s.absarc(0, 0, r0 + 0.28, 0, Math.PI, false); s.absarc(0, 0, r0, Math.PI, 0, true); k(ag(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 14 }).rotateX(-Math.PI / 2), i % 2 ? '#c6bca5' : '#b5ab94', { doku: 'tas' }), -0.6, 0.1, 3.65, Math.PI); }
    k(golgesiz(IZ.silindir(0.6, 0.6, 0.05, 24, '#94795a', A)), -0.6, 0.12, 3.6); kisi(g, -0.6, 0.17, 3.55, '#8f5a72'); kisi(g, -1.1, 0.34, 4.35, '#4b6685'); kisi(g, 0.05, 0.34, 4.4, '#b3935a');
    // Piknik alanı, ağaçlar, lambalar, gezenler
    piknikMasasi(g, -3.4, 0.1, 3.35, 0.7); piknikMasasi(g, -4.55, 0.1, -1.1, 1.4); piknikMasasi(g, -2.3, 0.1, -4.1, 0.2);
    [[-4.6, 0.2, 0.8], [-3.5, -3.3, 0.9], [-1.0, -4.5, 0.85], [0.6, -4.5, 0.75], [4.7, -0.6, 0.8], [-4.2, 2.3, 0.8], [-2.3, 4.4, 0.8], [1.4, 4.6, 0.75], [3.7, -3.2, 0.8]].forEach(([x, z, s], i) => (i % 3 === 2 ? cam(g, x, z, s, '#4a6540') : agac(g, x, z, s, ['#5b6f42', '#6a7c48'][i % 2])));
    for (const i of [4, 16, 27, 37]) { const p = kiyi(0.62)[i]; lamba(g, p[0], 0.1, p[1], 1.4); } bank(g, -0.6, 0.12, -3.55, 0);
    [[4.05, 0.95, '#8f5a72'], [-0.1, -3.4, '#4b6685'], [2.0, -2.8, '#557d74'], [-3.85, 1.0, '#7a756a']].forEach(([x, z, c], i) => kisi(g, x, i === 2 ? 0.29 : 0.12, z, c));
    return g;
  }

  // ---------- Yeşilova Höyüğü ----------
  function yesilova() {
    const g = new THREE.Group(), k = ekleyici(g), toprak = '#ab9870', koyuT = '#857250', kerpic = '#a8906c', saz = '#a8925e', D = { doku: 'duz' }, A = { doku: 'ahsap' }, direk = '#75624c';
    k(IZ.torna([[5.4, 0], [5.35, 0.06], [5.2, 0.1], [0, 0.1]], 36, '#959b6c', { doku: 'cim' }), 0, 0, 0);
    const Y = 0.6, cx = 1.0, cz = 0.9;
    // Alçak höyük: orta açmalar çukurda kalacak biçimde halka kütle
    const dis = bicim(cx, cz, 3.0, 2.55, 36, 0.05, 3), et = bicim(cx, cz, 3.7, 3.2, 36, 0.05, 3), TE = [];
    for (let i = 0; i < 36; i++) { const j = (i + 1) % 36; dortgen(TE, [et[i][0], 0.09, et[i][1]], [dis[i][0], Y, dis[i][1]], [dis[j][0], Y, dis[j][1]], [et[j][0], 0.09, et[j][1]]); }
    k(ucgenAg(TE, '#8f965f', { doku: 'cim' }), 0, 0, 0);
    // Kazı ızgarası: 3 x 2 plankare; araları toprak seddeli, tabanları farklı derinlikte
    const s = new THREE.Shape(dis.map((p) => new THREE.Vector2(p[0], -p[1]))), W = 1.05, DZ = 1.15, plan = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = cx - 1.2 + i * 1.2, z = cz - 0.65 + j * 1.3, h = new THREE.Path(); h.moveTo(x - W / 2, -(z - DZ / 2)); h.lineTo(x - W / 2, -(z + DZ / 2)); h.lineTo(x + W / 2, -(z + DZ / 2)); h.lineTo(x + W / 2, -(z - DZ / 2)); h.closePath(); s.holes.push(h); plan.push([x, z, 0.16 + ((i * 2 + j) % 3) * 0.1]); }
    k(ag(new THREE.ExtrudeGeometry(s, { depth: 0.44, bevelEnabled: false }).rotateX(-Math.PI / 2), toprak, D), 0, Y - 0.44, 0);
    plan.forEach(([x, z, y], i) => {
      k(golgesiz(IZ.kutu(W + 0.04, 0.03, DZ + 0.04, i % 2 ? koyuT : '#91805c', D)), x, y, z);
      // Taş temelli yapı kalıntıları, ocak, çömlekler
      if (i % 2 === 0) { for (let q = 0; q < 6; q++) kaya(g, x - 0.38 + q * 0.15, y + 0.02, z - 0.25, 0.07, '#8f8776'); for (let q = 0; q < 4; q++) kaya(g, x - 0.38, y + 0.02, z - 0.12 + q * 0.14, 0.07, '#9d9584'); }
      else { k(IZ.torna([[0.2, 0], [0.2, 0.08], [0.13, 0.09], [0.12, 0.03], [0, 0.03]], 12, '#6b5a44', D), x - 0.15, y + 0.03, z + 0.15); }
      k(IZ.torna([[0.04, 0], [0.09, 0.08], [0.08, 0.14], [0.05, 0.17], [0.065, 0.2], [0.05, 0.2], [0, 0.08]], 10, '#9a5f48', D), x + 0.28, y + 0.03, z + 0.25);
      for (const a of [-1, 1]) for (const b of [-1, 1]) k(golgesiz(IZ.kutu(0.02, 0.16, 0.02, '#dcd8cc')), x + a * (W / 2 + 0.05), Y, z + b * (DZ / 2 + 0.05));
      for (const b of [-1, 1]) g.add(golgesiz(cubuk([x - W / 2 - 0.05, Y + 0.13, z + b * (DZ / 2 + 0.05)], [x + W / 2 + 0.05, Y + 0.13, z + b * (DZ / 2 + 0.05)], 0.006, '#dcd8cc')));
    });
    // Koruma çatısı: çelik makaslı hafif tonoz
    for (const x of [-0.95, 1.0, 2.95]) for (const b of [-1, 1]) { k(IZ.silindir(0.04, 0.04, 1.35, 8, '#8d9496'), x, Y - 0.05, cz + b * 1.6); k(IZ.kutu(0.2, 0.08, 0.2, '#b1ac9f'), x, Y - 0.03, cz + b * 1.6); }
    const cf = (u, v) => 0.5 * (1 - 4 * v * v); k(dalgaliCati(4.4, 3.7, 2, 14, cf, 0.035, '#d9d5c6', D), cx, 1.86, cz); for (const x of [-1.95, 0, 1.95]) { k(golgesiz(dalgaliCati(0.05, 3.66, 1, 14, (u, v) => cf(u, v) - 0.04, 0.05, '#8d9496')), cx + x, 1.86, cz); g.add(golgesiz(cubuk([cx + x, 1.88, cz - 1.6], [cx + x, 1.88, cz + 1.6], 0.025, '#8d9496'))); for (const q of [-0.8, 0, 0.8]) g.add(golgesiz(cubuk([cx + x, 1.88, cz + q], [cx + x, 1.82 + cf(0, q / 3.7), cz + q], 0.018, '#8d9496'))); }
    // Kazı ekibi, el arabası, elek, toprak yığınları
    kisi(g, 1.0, 0.2, 0.2, '#b3935a'); kisi(g, 2.35, 0.3, 1.75, '#4b6685'); kisi(g, -0.8, Y, 2.55, '#8a5a4c'); k(IZ.koni(0.42, 0.34, 12, toprak, D), -0.95, Y - 0.12, 2.9); k(IZ.koni(0.3, 0.24, 10, koyuT, D), 3.3, Y - 0.08, -0.4);
    const ea = new THREE.Group(), e = ekleyici(ea); e(tekneGovdesi(0.42, () => 0.15, 0.6, 0.14, () => 0.3, 0.05, '#5b7f74', 2), 0, 0, 0); const tk = IZ.silindir(0.08, 0.08, 0.04, 12, '#2f3335'); tk.rotation.x = Math.PI / 2; e(tk, 0.28, 0.08, -0.02); for (const q of [-0.11, 0.11]) ea.add(cubuk([0.28, 0.1, q * 0.3], [-0.45, 0.28, q], 0.02, '#8d9496'), cubuk([-0.15, 0.2, q], [-0.18, 0, q], 0.02, '#8d9496')); k(ea, -0.55, Y, 2.75, 0.5);
    // Neolitik köy canlandırması: dal örgü üstü kerpiç duvar, saz kırma çatı
    [[-3.1, -1.1, 1.8, 1.3], [-1.7, -3.0, 2.9, 1.4], [-3.5, 1.1, 1.4, 1.2]].forEach(([x, z, ry, w], i) => {
      const b = new THREE.Group(), q = ekleyici(b), d = 1.05, h = 0.72;
      q(IZ.pahli(w, h, d, 0.06, kerpic, { doku: 'siva' }), 0, 0, 0); for (let t = 0; t < 9; t++) kaya(b, -w / 2 + t * (w / 8), 0, d / 2 + 0.02, 0.07, '#8f8776');
      q(golgesiz(IZ.kutu(0.28, 0.52, 0.04, '#362a20')), 0, 0, d / 2); for (const t of [-0.17, 0.17]) q(IZ.silindir(0.03, 0.03, 0.58, 6, direk, A), t, 0, d / 2 + 0.02); q(IZ.kutu(0.44, 0.05, 0.07, direk, A), 0, 0.55, d / 2 + 0.02);
      for (const [y, t, r] of [[h, 1.36, 0.42], [h + 0.2, 1.05, 0.38], [h + 0.42, 0.66, 0.3]]) q(kirmaCati(w * t + 0.05, r, d * t + 0.1, y > h ? saz : '#98834f', A), 0, y, 0);
      for (const t of [-1, 0, 1]) for (const u of [-1, 1]) { b.add(cubuk([t * w * 0.3 - 0.03, h + 0.62, u * 0.1], [t * w * 0.3 + 0.05, h + 0.8, -u * 0.07], 0.025, direk)); } q(IZ.kutu(w * 0.7, 0.03, 0.035, direk, A), 0, h + 0.71, 0);
      for (let t = 0; t < 6; t++) q(IZ.silindir(0.02, 0.02, 0.12, 5, direk), -w / 2 + 0.12 + t * (w - 0.24) / 5, h - 0.05, d / 2 + 0.03).rotation.x = Math.PI / 2;
      k(b, x, 0.1, z, ry + (i ? 0 : 0));
    });
    k(IZ.torna([[0.72, 0], [0.7, 0.7], [0, 0.7]], 20, kerpic, { doku: 'siva' }), -1.6, 0.1, 3.7); k(IZ.torna([[1.0, 0], [0.7, 0.32], [0.73, 0.35], [0.36, 0.74], [0.39, 0.77], [0.04, 1.1], [0, 1.2]], 20, saz, A), -1.6, 0.76, 3.7); k(golgesiz(IZ.kutu(0.28, 0.5, 0.05, '#362a20')), -1.6 - 0.66, 0.1, 3.45, -1.9);
    // Avlu: ocak, öğütme taşı, küpler, post germe askısı, çit
    k(golgesiz(IZ.kabarik(bicim(-2.7, 0.1, 1.25, 1.4, 22, 0.1, 9), 0.02, '#aa9a74', D)), 0, 0.1, 0); for (let i = 0; i < 8; i++) kaya(g, -2.0 + Math.cos(i * 0.785) * 0.2, 0.11, 0.1 + Math.sin(i * 0.785) * 0.2, 0.06, '#7d7466');
    k(golgesiz(IZ.koni(0.09, 0.26, 6, '#c77a3c', { isik: '#ffb060' })), -2.0, 0.13, 0.1); for (let i = 0; i < 3; i++) g.add(cubuk([-2.0 + Math.cos(i * 2.1) * 0.2, 0.12, 0.1 + Math.sin(i * 2.1) * 0.2], [-2.0, 0.62, 0.1], 0.02, direk)); k(IZ.torna([[0, 0], [0.09, 0.04], [0.1, 0.1], [0.08, 0.15], [0, 0.1]], 10, '#5a4a3c', D), -2.0, 0.36, 0.1);
    [[-2.4, -1.75, 1.1], [-2.55, 0.6, 0.9], [-0.85, -2.3, 1.2], [-0.65, 3.4, 1.0], [-2.3, 0.75, 0.7]].forEach(([x, z, b]) => { const c = IZ.torna([[0.05, 0], [0.12, 0.12], [0.12, 0.2], [0.07, 0.28], [0.09, 0.33], [0.06, 0.32], [0, 0.2]], 12, '#96604a', D); c.scale.setScalar(b); k(c, x, 0.1, z); });
    kaya(g, -1.85, 0.1, 1.2, 0.18, '#8f8776'); k(ag(new THREE.IcosahedronGeometry(0.06, 1), '#7d7466'), -1.85, 0.3, 1.2).scale.x = 1.7; kisi(g, -1.55, 0.1, 1.2, '#8a7458'); kisi(g, -2.4, 0.1, -0.4, '#7a6248');
    for (const z of [-0.45, 0.45]) k(IZ.silindir(0.028, 0.032, 0.9, 6, direk), -4.5, 0.1, z); g.add(cubuk([-4.5, 0.95, -0.55], [-4.5, 0.95, 0.55], 0.03, direk), cubuk([-4.5, 0.25, -0.45], [-4.5, 0.25, 0.45], 0.022, direk)); k(yukselt([[-0.3, 0], [-0.18, 0.12], [-0.32, 0.5], [0, 0.44], [0.32, 0.5], [0.18, 0.12], [0.3, 0]], 0.015, '#9c8058', D), -4.5, 0.35, 0, Math.PI / 2);
    for (let i = 0; i < 26; i++) { const a = 2.2 + i * 0.082, x = Math.cos(a) * 4.95, z = -Math.sin(a) * 4.95; k(golgesiz(IZ.silindir(0.022, 0.028, 0.5 + (i % 3) * 0.06, 5, '#8d785e')), x, 0.1, z); if (i < 25) { const b = a + 0.082; for (const y of [0.25, 0.42]) g.add(golgesiz(cubuk([x, y, z], [Math.cos(b) * 4.95, y, -Math.sin(b) * 4.95], 0.025, '#9a8468'))); } }
    // Ziyaretçi merkezi: yatay, ahşap güneş kırıcılı yarışma yapısı
    k(IZ.pahli(2.9, 1.0, 1.4, 0.02, '#cdc3ad', { doku: 'beton' }), 2.3, 0.1, -3.5); k(golgesiz(IZ.kutu(2.4, 0.66, 0.05, CAMR, CAM)), 2.3, 0.24, -2.79); for (let i = 0; i < 25; i++) k(golgesiz(IZ.kutu(0.035, 0.9, 0.09, i % 3 ? '#94795a' : '#86705a', A)), 1.0 + i * 0.108, 0.16, -2.68); k(IZ.pahli(3.3, 0.11, 2.0, 0.02, '#b1ac9f', { doku: 'beton' }), 2.3, 1.1, -3.4); k(IZ.kutu(3.0, 0.06, 0.7, '#b9ad93', { doku: 'parke' }), 2.3, 0.1, -2.5); for (const x of [0.85, 3.75]) k(IZ.kutu(0.07, 1.0, 0.07, '#8d9496'), x, 0.1, -2.5); for (const x of [-0.8, 0, 0.8]) pencere(g, 2.3 + x, 0.42, -4.2, 0.4, 0.4, Math.PI, '#75624c');
    bilgiPanosu(g, 0.4, 0.1, -2.2, 0.2); bilgiPanosu(g, 4.2, 0.1, -1.8, -0.5); [[0.6, -1.95, '#8f5a72'], [1.4, -2.3, '#557d74'], [3.1, -2.35, '#4b6685']].forEach(([x, z, c]) => kisi(g, x, 0.12, z, c));
    agaclar(g, [[4.4, 2.7, 0.75], [-4.0, -3.0, 0.75], [4.7, -0.6, 0.65], [0.0, -4.6, 0.7]]); for (const [x, z] of [[4.5, 1.2], [2.6, 4.5], [0.4, 4.6], [4.6, -2.6]]) cali(g, x, 0.1, z, 0.2, '#7d8a50');
    return g;
  }

  // ---------- Homeros Vadisi ----------
  function homeros() {
    const g = new THREE.Group(), k = ekleyici(g), A = { doku: 'ahsap' }, ahsap = '#9a8468', koyu = '#75624c', r = rastgele(29);
    // Vadi tabanı ve iki yanda yükselen yamaçlar (tek kütle)
    const GX = -0.4, GZ = -0.7, yuk = (x, z) => {
      const m = Math.hypot(x, z), tepe = (a, b, R, h) => { const d = Math.hypot(x - a, z - b) / R; return d < 1 ? h * Math.pow(1 - d * d, 1.6) : 0; };
      return (0.1 + tepe(-3.1, 2.9, 2.6, 2.0) + tepe(3.0, 2.8, 2.4, 1.75) + tepe(3.9, -2.2, 1.7, 1.0) + 0.05 * Math.sin(x * 2.1) * Math.sin(z * 2.4)) * Math.min(1, Math.max(0, (5.6 - m) / 0.5));
    };
    const TT = [[], []], N = 52, KT = 18, P = (i, j) => { const a = ((i % N) / N) * TAU - Math.PI, m = (5.6 * j) / KT, x = Math.cos(a) * m, z = Math.sin(a) * m; return [x, yuk(x, z), z]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < KT; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), dik = Math.max(a[1], b[1], c[1], d[1]) - Math.min(a[1], b[1], c[1], d[1]); const h = TT[dik > 0.36 ? 1 : 0]; if (j === 0) h.push(a, c, d); else dortgen(h, a, b, c, d); }
    g.add(ucgenAg(TT[0], '#828f5c', { doku: 'cim' }), ucgenAg(TT[1], '#87905f', { doku: 'cim' }));
    // Gölet
    golet(g, 0.12, GX, GZ, 2.6, 1.75, 0.09, 17, '#a89d86'); k(golgesiz(IZ.kabarik(bicim(GX, GZ, 2.56, 1.71, 40, 0.09, 17), 0.02, '#74876a', SU)), 0, 0.185, 0);
    // Beton kıyı kuşağı ve ahşap kazık çit
    const ky = bicim(GX, GZ, 2.84, 1.99, 60, 0.09, 17), kc = bicim(GX, GZ, 2.6, 1.75, 60, 0.09, 17);
    ky.forEach((a, i) => { const b = ky[(i + 1) % 60], c = kc[i], d = kc[(i + 1) % 60], R = [], y = 0.225; dortgen(R, [a[0], y, a[1]], [c[0], y, c[1]], [d[0], y, d[1]], [b[0], y, b[1]]); dortgen(R, [a[0], 0.05, a[1]], [a[0], y, a[1]], [b[0], y, b[1]], [b[0], 0.05, b[1]]); g.add(ucgenAg(R, '#aaa595', { doku: 'beton' })); if (a[1] > 0.4 && a[0] > 0.5 && a[0] < 1.6) return; k(golgesiz(IZ.kutu(0.045, 0.36, 0.045, i % 2 ? ahsap : '#8d785e', A)), a[0], 0.2, a[1]); for (const q of [0.34, 0.5]) g.add(golgesiz(cubuk([a[0], q, a[1]], [b[0], q, b[1]], 0.03, ahsap, A))); });
    // Kaya sırtından basamak basamak inen şelale
    const kat = [[1.75, 2.3, 1.25], [1.6, 1.95, 0.92], [1.45, 1.6, 0.6], [1.25, 1.25, 0.32]]; kat.forEach(([x, z, y], i) => { for (const s of [-1, 1]) kaya(g, x + s * 0.42, y - 0.42, z + 0.05, 0.4 - i * 0.03, i % 2 ? '#8d8675' : '#9d9584'); k(IZ.pahli(0.62, Math.max(0.3, y), 0.42, 0.05, '#8d8675', { doku: 'tas' }), x, 0.08, z); });
    const SU_YOL = [], SY = []; kat.forEach(([x, z, y]) => SU_YOL.push([x, y + 0.095, z + 0.2], [x, y + 0.095, z - 0.2], [x - 0.02, y + 0.03, z - 0.25])); SU_YOL.push([1.05, 0.2, 0.8]);
    for (let i = 0; i < SU_YOL.length - 1; i++) { const a = SU_YOL[i], b = SU_YOL[i + 1], w = 0.17; dortgen(SY, [a[0] + w, a[1], a[2]], [b[0] + w, b[1], b[2]], [b[0] - w, b[1], b[2]], [a[0] - w, a[1], a[2]]); }
    g.add(golgesiz(ucgenAg(SY, '#bdd0d2', { doku: 'duz' })));
    for (const [x, z, b] of [[1.0, 0.65, 0.13], [0.85, 0.5, 0.09], [1.15, 0.55, 0.08]]) { const c = golgesiz(ag(new THREE.IcosahedronGeometry(b, 1), '#dde8e8', { doku: 'duz' })); c.scale.y = 0.4; k(c, x, 0.2, z); }
    // Homeros'un mağarası: sol yamaçta kaya oyuğu
    const mx = -2.0, mz = 1.45, my = yuk(mx, mz) - 0.12; k(golgesiz(kemerLevha(0.6, 0.72, 0.3, '#221d18', { doku: 'duz' })), mx, my, mz + 0.12, Math.PI + 0.45); for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI, c = Math.cos(a) * 0.44; kaya(g, mx + c * Math.cos(0.45), my + Math.sin(a) * 0.66 - 0.06, mz + c * 0.43 - 0.03, 0.2, i % 2 ? '#8d8675' : '#9d9584'); }
    // Kemerli ahşap köprü (gölün üstünden)
    const kp = (u) => [GX + 0.1, 0.22 + 0.5 * Math.sin(u * Math.PI), GZ - 2.15 + u * 4.3]; for (let i = 0; i < 30; i++) { const p = kp(i / 29), b = IZ.kutu(0.66, 0.04, 0.142, i % 3 ? ahsap : '#8d785e', A); b.rotation.x = -Math.cos((i / 29) * Math.PI) * 0.35; k(b, p[0], p[1], p[2]); }
    for (const s of [-0.31, 0.31]) { korkuluk(g, [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((u) => { const p = kp(u); return [p[0] + s, p[1] + 0.02, p[2]]; }), 0.32, koyu, 0.4, 0.026); for (const u of [0.25, 0.5, 0.75]) { const p = kp(u); k(IZ.silindir(0.045, 0.05, p[1] - 0.02, 7, koyu, A), p[0] + s * 0.85, 0.05, p[2]); } for (let i = 0; i < 6; i++) { const a = kp(i / 6), b = kp((i + 1) / 6); g.add(cubuk([a[0] + s * 0.85, a[1] - 0.03, a[2]], [b[0] + s * 0.85, b[1] - 0.03, b[2]], 0.055, koyu, A)); } }
    // Homeros büstü: mermer kaide, sakallı baş
    const hx = 2.4, hz = -3.5, mer = '#cdc7b8', MM = { doku: 'mermer' }, hy = yuk(hx, hz) - 0.03; k(golgesiz(IZ.silindir(0.8, 0.8, 0.04, 24, '#b9ad93', { doku: 'parke' })), hx, hy, hz); k(IZ.pahli(0.62, 0.12, 0.62, 0.02, mer, MM), hx, hy, hz); k(IZ.pahli(0.42, 0.8, 0.42, 0.02, mer, MM), hx, hy + 0.12, hz); k(IZ.pahli(0.52, 0.07, 0.52, 0.02, mer, MM), hx, hy + 0.92, hz);
    const bu = new THREE.Group(), be = ekleyici(bu); be(IZ.torna([[0.1, 0], [0.2, 0.05], [0.22, 0.16], [0.13, 0.25], [0.075, 0.28], [0.07, 0.36], [0, 0.36]], 16, mer, MM), 0, 0, 0).scale.z = 0.72; const bs = ag(new THREE.IcosahedronGeometry(0.115, 2), mer, MM); bs.scale.set(0.88, 1.15, 1); be(bs, 0, 0.45, 0); const sk = ag(new THREE.IcosahedronGeometry(0.09, 1), '#c0b9a8', MM); sk.scale.set(0.85, 1.25, 0.75); be(sk, 0, 0.35, -0.07); be(IZ.koni(0.018, 0.06, 4, mer), 0, 0.43, -0.12); const sc = ag(new THREE.TorusGeometry(0.105, 0.025, 5, 14), '#c0b9a8', MM); sc.rotation.x = 1.35; be(sc, 0, 0.5, 0); k(bu, hx, hy + 0.99, hz); k(golgesiz(IZ.kutu(0.3, 0.16, 0.02, '#6b5d42')), hx, hy + 0.5, hz - 0.215); yazi(g, 'HOMEROS', hx, hy + 0.555, hz - 0.23, 0.045, '#d9d2bd', Math.PI);
    // Piknik çardağı, masalar, yol
    k(cardak(1.4, 1.15, 1.3, koyu), -3.4, yuk(-3.4, -2.7) - 0.03, -2.7); k(kirmaCati(1.75, 0.42, 1.65, '#a9694f'), -3.4, yuk(-3.4, -2.7) + 1.29, -2.7); piknikMasasi(g, -3.4, yuk(-3.4, -2.7), -2.7, 0.2); piknikMasasi(g, -1.6, yuk(-1.6, -3.9), -3.9, 0.6);
    for (let i = 0; i < 17; i++) { const a = 3.35 + i * 0.165, x = GX + Math.cos(a) * 3.35, z = GZ + Math.sin(a) * 2.55; if (Math.hypot(x, z) < 5) k(golgesiz(IZ.silindir(0.34, 0.34, 0.025, 10, '#b9ad93', { doku: 'duz' })), x, yuk(x, z) + 0.005 + (i % 2) * 0.006, z); }
    // Yamaçlardan çıkan kayalar, çam ormanı, çınarlar, maki
    for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1, x = s * 3.05 + (r() - 0.5) * 2.8, z = 2.8 + (r() - 0.5) * 2.6; if (yuk(x, z) > 0.4) kaya(g, x, yuk(x, z) - 0.1, z, 0.14 + r() * 0.16, i % 3 ? '#9d9584' : '#8d8675'); }
    let n = 0; for (let i = 0; i < 300 && n < 26; i++) { const x = (r() - 0.5) * 10, z = (r() - 0.5) * 10, m = Math.hypot(x, z), y = yuk(x, z); if (m > 4.9 || m < 2 || y < 0.45 || Math.hypot(x - 1.5, z - 1.6) < 1.1 || Math.hypot(x - mx, z - mz) < 0.8) continue; n++; if (n % 4 === 0) { cali(g, x, y - 0.05, z, 0.2, '#6b7a45'); continue; } const p = new THREE.Group(); cam(p, 0, 0, 0.5 + r() * 0.35, n % 2 ? '#3f5a38' : '#4a6540'); k(p, x, y - 0.15, z); }
    [[-4.5, 0.2, 0.8], [0.9, -4.5, 0.75], [4.5, 0.6, 0.75], [-0.1, 3.6, 0.8], [0.9, 4.3, 0.7]].forEach(([x, z, s], i) => { const p = new THREE.Group(); agac(p, 0, 0, s, ['#5b6f42', '#6a7c48'][i % 2]); k(p, x, yuk(x, z) - 0.12, z); });
    // Su yaşamı, sazlar, kır çiçekleri
    ordek(g, -1.9, 0.19, -1.1, 0.5); ordek(g, -2.2, 0.19, -0.7, 0.9, '#7c6e60'); ordek(g, 1.1, 0.19, -1.4, 3.3); kugu(g, 0.9, 0.19, -0.6, 2.4); for (const [x, z] of [[-1.4, 0.2], [-1.2, -1.9], [0.8, -2.0], [1.4, -0.2]]) nilufer(g, x, 0.2, z);
    for (let a = 3.4; a < 5.9; a += 0.2) if (Math.abs(a - 4.85) > 0.35) sazlik(g, GX + Math.cos(a) * 2.62, 0.12, GZ + Math.sin(a) * 1.8, 0.5);
    const ck = []; for (let i = 0; i < 24; i++) { const a = r() * TAU, x = GX + Math.cos(a) * (3.1 + r() * 0.5), z = GZ + Math.sin(a) * (2.2 + r() * 0.5); if (Math.hypot(x, z) < 4.9) ck.push([x, z]); } ck.forEach(([x, z], i) => { k(golgesiz(ag(new THREE.IcosahedronGeometry(0.035, 0), ['#c9ad5c', '#e0ddd3', '#a3697c', '#a85a45'][i % 4])), x, yuk(x, z) + 0.1, z); k(golgesiz(IZ.kutu(0.012, 0.1, 0.012, '#6b7f48')), x, yuk(x, z), z); });
    lamba(g, 0.35, 0.1, -3.1, 1.2); lamba(g, -0.95, 0.1, 1.65, 1.2); bank(g, 3.3, yuk(3.3, -3.4), -3.4, -1.2);
    kisi(g, -2.75, yuk(-2.75, -2.9), -2.9, '#8f5a72'); kisi(g, GX + 0.05, 0.75, GZ + 0.2, '#b3935a'); kisi(g, GX + 0.25, 0.73, GZ - 0.4, '#4b6685'); kisi(g, 2.0, yuk(2.0, -4.1), -4.1, '#557d74');
    return g;
  }

  Object.assign((IZ.yapilar = IZ.yapilar || {}), {
    'serbest-bolge': serbestBolge,
    'guntekin': guntekin,
    'demokrasi-uni': demokrasiUni,
    'kavacik': kavacik,
    'kus-cenneti': kusCenneti,
    'dogal-yasam': dogalYasam,
    'aosb': aosb,
    'havalimani': havalimani,
    'fuar-izmir': fuarIzmir,
    'teleferik': teleferik,
    'balcova-termal': agamemnon,
    'deniz-muzesi': denizMuzesi,
    'yukarikoy': yukarikoy,
    'sahilevleri': sahilevleri,
    'su-kemerleri': suKemerleri,
    'hasanaga': hasanaga,
    'hipodrom': hipodrom,
    'buca-golet': bucaGolet,
    'yesilova': yesilova,
    'homeros': homeros
  });
})();
