// Simge yapıların modelleri (alsancak). Her fonksiyon bir THREE.Group döndürür.
// Yerel eksenler: -z kuzey (deniz tarafı), +z güney, -x batı. Yapıların ön cephesi -z'ye bakar.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  const koy = IZ.koy;
  const { uzuv, lamba, guvercin, kisi, palmiye, cicekTarhi, bank, agac, cam, bayrak, golgesiz, araba } = IZ.parca;
  const PI = Math.PI;

  // ---------- Ortak malzemeler ----------
  const CAM = '#4d6b80';
  const KARANLIK = { doku: 'cam', puruz: 0.3 };
  const SICAK = { isik: '#ffd27a', doku: 'cam', puruz: 0.3 };
  const KADRAN = { isik: '#fff0c0', doku: 'duz' };
  const IKAZ = { isik: '#ff3020', guc: 2 };
  const SU = { puruz: 0.4, doku: 'duz' };
  const CIM = { doku: 'cim' }, PARKE = { doku: 'parke' }, MERMER = { doku: 'mermer' }, TAS = { doku: 'tas' }, SIVA = { doku: 'siva' };
  const TUGLA = { doku: 'tugla' }, KIREMIT = { doku: 'kiremit' }, AHSAP = { doku: 'ahsap' }, METAL = { doku: 'metal' }, DUZ = { doku: 'duz' };

  // ---------- Ortak yapı parçaları ----------
  // Tohumlu, her açılışta aynı sonucu veren 0-1 arası sayı
  function rast(i) { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }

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

  // Açıklık biçimi: '' dikdörtgen, 'yuvarlak' ya da 'sivri' kemerli; taban ortası orijinde, h toplam yükseklik
  function aciklik(Sinif, w, h, kemer, alt) {
    const s = new Sinif(), a = w / 2, y0 = alt || 0;
    s.moveTo(-a, y0);
    s.lineTo(a, y0);
    if (kemer === 'yuvarlak') {
      s.lineTo(a, h - a);
      s.absarc(0, h - a, a, 0, PI, false);
    } else if (kemer === 'sivri') {
      const k = h - w * 0.72;
      s.lineTo(a, k);
      s.quadraticCurveTo(a * 0.92, k + (h - k) * 0.62, 0, h);
      s.quadraticCurveTo(-a * 0.92, k + (h - k) * 0.62, -a, k);
    } else {
      s.lineTo(a, h);
      s.lineTo(-a, h);
    }
    s.closePath();
    return s;
  }

  // Bir düzlem biçimi kal kadar kalınlaştırır (yüzü +z)
  function levha(sekil, kal, renk, o) {
    return ag(new THREE.ExtrudeGeometry(sekil, { depth: kal, bevelEnabled: false, curveSegments: 5 }), renk, o);
  }

  // Açıklığın çevresini dolanan söve/pervaz
  function cerceve(w, h, t, kal, renk, o, kemer) {
    const s = aciklik(THREE.Shape, w + 2 * t, h + t, kemer, -t);
    s.holes.push(aciklik(THREE.Path, w, h, kemer));
    return levha(s, kal, renk, o);
  }

  function camYuzu(w, h, kemer, o, renk) {
    return golgesiz(ag(new THREE.ShapeGeometry(aciklik(THREE.Shape, w, h, kemer), 5), renk || CAM, o || SICAK));
  }

  // Cepheye pencere: p cephe grubudur, yüzey z = 0, dışarısı +z
  // o: kemer, sove (renk), dogra (renk), kepenk (renk), denizlik, kayit (yatay kayıt sayısı), t (söve kalınlığı)
  function pencere(p, x, y, w, h, o) {
    o = o || {};
    const t = o.t === undefined ? 0.07 : o.t, dogra = o.dogra || '#f4efe2';
    const yanik = rast(x * 13.1 + y * 7.7 + p.position.x * 3.3 + p.position.z * 5.1 + p.rotation.y) < 0.66;
    p.add(koy(camYuzu(w, h, o.kemer, yanik ? SICAK : KARANLIK), x, y, 0.025));
    if (t) p.add(koy(cerceve(w, h, t, 0.08, o.sove || '#e9dfc9', o.soveO || TAS, o.kemer), x, y, 0));
    const ust = o.kemer === 'yuvarlak' ? h - w / 2 : o.kemer === 'sivri' ? h - w * 0.72 : h;
    p.add(koy(IZ.kutu(0.03, h - 0.02, 0.03, dogra, DUZ), x, y, 0.035));
    const n = o.kayit === undefined ? 1 : o.kayit;
    for (let i = 1; i <= n; i++) p.add(koy(IZ.kutu(w, 0.03, 0.03, dogra, DUZ), x, y + (o.kemer ? (ust * i) / n : (h * i) / (n + 1)), 0.036));
    if (o.denizlik !== false) p.add(koy(IZ.kutu(w + 2 * t + 0.1, 0.06, 0.16, o.sove || '#e9dfc9', o.soveO || TAS), x, y - t - 0.05, 0.06));
    if (o.kepenk) for (const s of [-1, 1]) {
      const kx = x + s * (w / 2 + t + w * 0.25 + 0.01);
      p.add(koy(IZ.kutu(w * 0.48, h, 0.04, o.kepenk, AHSAP), kx, y, 0.03));
      for (let i = 0; i < 4; i++) p.add(koy(IZ.kutu(w * 0.36, h * 0.03, 0.02, '#2f4a38', DUZ), kx, y + h * (0.16 + i * 0.22), 0.055));
    }
  }

  function kapi(p, x, y, w, h, renk, o) {
    o = o || {};
    p.add(koy(levha(aciklik(THREE.Shape, w, h, o.kemer), 0.04, renk, AHSAP), x, y, 0));
    p.add(koy(cerceve(w, h, 0.1, 0.12, o.sove || '#e9dfc9', TAS, o.kemer), x, y, 0));
    const govde = o.kemer ? h - w / 2 : h;
    p.add(koy(IZ.kutu(0.025, h - 0.03, 0.02, '#2a1b12', DUZ), x, y, 0.05));
    for (const s of [-1, 1]) {
      p.add(koy(IZ.kutu(w * 0.34, govde * 0.34, 0.03, '#6d4c37', AHSAP), x + s * w * 0.24, y + govde * 0.1, 0.045));
      p.add(koy(IZ.kutu(w * 0.34, govde * 0.4, 0.03, o.camli ? CAM : '#6d4c37', o.camli ? SICAK : AHSAP), x + s * w * 0.24, y + govde * 0.52, 0.045));
      p.add(koy(IZ.kutu(0.03, 0.09, 0.03, '#d9b23c', DUZ), x + s * 0.05, y + govde * 0.46, 0.07));
    }
  }

  // İki kademeli saçak silmesi (üstüne oturduğu kütlenin w x d izini dolanır); diş: silme altı diş sırası
  function silme(g, x, y, z, w, d, c, renk, o, dis) {
    g.add(koy(IZ.kutu(w + c, 0.09, d + c, renk, o), x, y, z));
    g.add(koy(IZ.kutu(w + 2 * c, 0.08, d + 2 * c, renk, o), x, y + 0.09, z));
    if (!dis) return;
    const nx = Math.round(w / dis), nz = Math.round(d / dis);
    for (const s of [-1, 1]) {
      for (let i = 0; i <= nx; i++) g.add(koy(IZ.kutu(0.07, 0.08, 0.06, renk, o), x - w / 2 + (i * w) / nx, y - 0.08, z + s * (d / 2 + 0.03)));
      for (let i = 0; i <= nz; i++) g.add(koy(IZ.kutu(0.06, 0.08, 0.07, renk, o), x + s * (w / 2 + 0.03), y - 0.08, z - d / 2 + (i * d) / nz));
    }
  }

  // Köşelerde bir uzun bir kısa örülen taş bloklar
  function koseTasi(g, x, y, z, w, h, d, renk) {
    const n = Math.max(3, Math.round(h / 0.32)), b = h / n;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < n; i++) {
      const u = i % 2 ? 0.34 : 0.22, v = i % 2 ? 0.22 : 0.34;
      g.add(koy(IZ.kutu(u, b - 0.03, v, renk, DUZ), x + sx * (w / 2 - u / 2 + 0.03), y + i * b, z + sz * (d / 2 - v / 2 + 0.03)));
    }
  }

  // Kırma çatı: mahyası uzun kenar boyunca, mahyalarda kabarık kiremit sırası
  function kirmaCati(g, x, y, z, w, h, d, renk) {
    const a = w / 2, b = d / 2, m = Math.max(0, a - b) * 1.02, n = Math.max(0, b - a) * 1.02;
    const k = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], u = m >= n ? [[-m, h, 0], [m, h, 0]] : [[0, h, -n], [0, h, n]];
    const yuz = m >= n
      ? [k[3], k[2], u[1], k[3], u[1], u[0], k[1], k[0], u[0], k[1], u[0], u[1], k[2], k[1], u[1], k[0], k[3], u[0]]
      : [k[2], k[1], u[0], k[2], u[0], u[1], k[0], k[3], u[1], k[0], u[1], u[0], k[3], k[2], u[1], k[1], k[0], u[0]];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([].concat(...yuz), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(yuz.length * 2).fill(0), 2));
    geo.computeVertexNormals();
    const c = grupla(g, x, y, z);
    c.add(ag(geo, renk, KIREMIT));
    const mahya = '#bd7d61';
    if (m || n) c.add(uzuv(u[0], u[1], 0.06, 0.06, mahya, DUZ));
    k.forEach((q) => {
      const hedef = m >= n ? (q[0] < 0 ? u[0] : u[1]) : (q[2] < 0 ? u[0] : u[1]);
      c.add(uzuv(q, hedef, 0.05, 0.05, mahya, DUZ));
    });
    return c;
  }

  // Beşik çatı, mahyası x boyunca; iki uçta kalkan silmesi
  function besikX(g, x, y, z, uz, h, d, renk, o) {
    const c = IZ.besikCati(d, h, uz, renk, o || KIREMIT);
    g.add(koy(c, x, y, z, PI / 2));
    g.add(koy(uzuv([-uz / 2, 0, 0], [uz / 2, 0, 0], 0.06, 0.06, '#bd7d61', DUZ), x, y + h + 0.01, z));
  }

  function baca(g, x, y, z, h, renk) {
    g.add(koy(IZ.kutu(0.3, h, 0.3, renk || '#a86b54', TUGLA), x, y, z));
    g.add(koy(IZ.kutu(0.4, 0.07, 0.4, '#e3d6b8', DUZ), x, y + h, z));
    for (const s of [-0.08, 0.08]) g.add(koy(IZ.silindir(0.05, 0.06, 0.16, 6, '#a5533a', DUZ), x + s, y + h + 0.07, z));
  }

  // Kaide, gövde ve başlığıyla sütun
  function sutun(g, x, y, z, r, h, renk, kenar) {
    g.add(koy(IZ.torna([[r * 1.5, 0], [r * 1.5, r * 0.5], [r * 1.1, r * 0.9], [r, r * 1.3], [r * 0.86, h - r * 1.6], [r * 0.95, h - r * 1.3], [r * 1.45, h - r * 0.6], [r * 1.5, h]], kenar || 9, renk, MERMER), x, y, z));
  }

  // Parmaklık: p içinde x1-x2 arası, z sabit
  function korkuluk(p, x1, x2, y, z, h, renk, ara) {
    const u = x2 - x1, n = Math.max(1, Math.round(u / (ara || 0.2)));
    p.add(koy(IZ.kutu(u, 0.05, 0.07, renk, DUZ), (x1 + x2) / 2, y + h - 0.05, z));
    p.add(koy(IZ.kutu(u, 0.03, 0.05, renk, DUZ), (x1 + x2) / 2, y + 0.05, z));
    for (let i = 0; i <= n; i++) p.add(koy(IZ.kutu(0.035, h - 0.05, 0.035, renk, DUZ), x1 + (u * i) / n, y, z));
  }

  function basamak(g, x, y, z, w, n, renk) {
    for (let i = 0; i < n; i++) g.add(koy(IZ.kutu(w - i * 0.16, 0.08, 0.2 * (n - i), renk || '#e6dfcf', MERMER), x, y + i * 0.08, z + 0.1 * i));
  }

  // Yaşanmışlık izleri: dört köşede yağmur iniş borusu, cephede klima dış ünitesi
  function oluk(g, x, y, z, w, h, d, renk) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const ox = x + sx * (w / 2 - 0.42), oz = z + sz * (d / 2 + 0.06);
      g.add(koy(IZ.silindir(0.03, 0.03, h - 0.1, 6, renk || '#8d8d86', METAL), ox, y, oz));
      for (const k of [0.3, 0.75]) g.add(koy(IZ.kutu(0.09, 0.03, 0.07, '#6f6f69', DUZ), ox, y + h * k, oz));
      g.add(koy(IZ.kutu(0.1, 0.12, 0.1, renk || '#8d8d86', METAL), ox, y + h - 0.12, oz));
    }
  }

  function klima(p, x, y) {
    p.add(koy(IZ.pahli(0.3, 0.2, 0.13, 0.02, '#d9dad5', DUZ), x, y, 0.1));
    p.add(koy(halka(0.06, 0.012, '#83868a', DUZ, 10), x - 0.05, y + 0.1, 0.17));
    p.add(koy(IZ.kutu(0.02, 0.3, 0.02, '#b9b7ad', DUZ), x + 0.12, y - 0.3, 0.02));
  }

  function halka(r, kal, renk, o, dilim, yay) {
    return ag(new THREE.TorusGeometry(r, kal, 5, dilim || 20, yay || PI * 2), renk, o || DUZ);
  }

  // Saat kadranı (yüzü +z)
  // Kabartma harfler: her harf birim karede çizgilerden kurulur ([x0, y0, x1, y1] ...)
  const HARF = {
    A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.38, 0.8, 0.38]], B: [[0, 0, 0, 1], [0, 1, 0.85, 0.85], [0.85, 0.85, 0.75, 0.52], [0, 0.52, 0.75, 0.52], [0.75, 0.52, 1, 0.2], [1, 0.2, 0, 0]],
    C: [[1, 0.95, 0.3, 1], [0.3, 1, 0, 0.6], [0, 0.6, 0, 0.35], [0, 0.35, 0.3, 0], [0.3, 0, 1, 0.05]], D: [[0, 0, 0, 1], [0, 1, 0.65, 0.95], [0.65, 0.95, 1, 0.5], [1, 0.5, 0.65, 0.05], [0.65, 0.05, 0, 0]], E: [[0, 0, 0, 1], [0, 1, 0.9, 1], [0, 0.5, 0.75, 0.5], [0, 0, 0.9, 0]],
    F: [[0, 0, 0, 1], [0, 1, 0.9, 1], [0, 0.5, 0.75, 0.5]], G: [[1, 0.95, 0.3, 1], [0.3, 1, 0, 0.5], [0, 0.5, 0.3, 0], [0.3, 0, 1, 0.05], [1, 0.05, 1, 0.45], [1, 0.45, 0.6, 0.45]],
    H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], I: [[0.5, 0, 0.5, 1]], K: [[0, 0, 0, 1], [0, 0.42, 1, 1], [0.35, 0.6, 1, 0]], L: [[0, 0, 0, 1], [0, 0, 0.9, 0]],
    M: [[0, 0, 0, 1], [0, 1, 0.5, 0.35], [0.5, 0.35, 1, 1], [1, 1, 1, 0]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], O: [[0.3, 0, 0, 0.5], [0, 0.5, 0.3, 1], [0.3, 1, 0.7, 1], [0.7, 1, 1, 0.5], [1, 0.5, 0.7, 0], [0.7, 0, 0.3, 0]],
    P: [[0, 0, 0, 1], [0, 1, 0.9, 0.95], [0.9, 0.95, 0.9, 0.5], [0.9, 0.5, 0, 0.45]], R: [[0, 0, 0, 1], [0, 1, 0.9, 0.95], [0.9, 0.95, 0.9, 0.5], [0.9, 0.5, 0, 0.45], [0.4, 0.45, 1, 0]],
    S: [[1, 0.95, 0.15, 1], [0.15, 1, 0.05, 0.55], [0.05, 0.55, 0.95, 0.45], [0.95, 0.45, 0.85, 0], [0.85, 0, 0, 0.05]], T: [[0.5, 0, 0.5, 1], [0, 1, 1, 1]],
    U: [[0, 1, 0, 0.2], [0, 0.2, 0.5, 0], [0.5, 0, 1, 0.2], [1, 0.2, 1, 1]], V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]], W: [[0, 1, 0.25, 0], [0.25, 0, 0.5, 0.7], [0.5, 0.7, 0.75, 0], [0.75, 0, 1, 1]], Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]], Z: [[0, 1, 1, 1], [1, 1, 0, 0], [0, 0, 1, 0]]
  };
  HARF['İ'] = HARF.I.concat([[0.5, 1.15, 0.5, 1.27]]);
  HARF['Ş'] = HARF.S.concat([[0.5, -0.08, 0.42, -0.26]]);
  HARF['Ö'] = HARF.O.concat([[0.25, 1.15, 0.25, 1.27], [0.75, 1.15, 0.75, 1.27]]);
  Object.assign(HARF, { 1: [[0.2, 0.75, 0.5, 1], [0.5, 1, 0.5, 0]], 2: [[0, 0.85, 0.5, 1], [0.5, 1, 0.95, 0.7], [0.95, 0.7, 0, 0], [0, 0, 1, 0]], 3: [[0, 1, 0.9, 0.9], [0.9, 0.9, 0.35, 0.55], [0.35, 0.55, 0.95, 0.3], [0.95, 0.3, 0, 0]], 7: [[0, 1, 1, 1], [1, 1, 0.35, 0]], 9: [[0.95, 0.5, 0.1, 0.5], [0.1, 0.5, 0.1, 0.95], [0.1, 0.95, 0.95, 0.95], [0.95, 0.95, 0.95, 0.4], [0.95, 0.4, 0.4, 0]] });
  HARF['Ü'] = HARF.U.concat([[0.25, 1.15, 0.25, 1.27], [0.75, 1.15, 0.75, 1.27]]);

  // p cephesinde (x, y) ortalı yazı; h harf boyu
  function yazi(p, metin, x, y, z, h, renk, o) {
    const en = h * 0.58, ara = h * 0.86, kal = h * 0.15, bas = x - ((metin.length - 1) * ara) / 2 - en / 2;
    [...metin].forEach((harf, i) => (HARF[harf] || []).forEach(([a, b, c, e]) => {
      const dx = (c - a) * en, dy = (e - b) * h, k = golgesiz(ag(new THREE.BoxGeometry(Math.hypot(dx, dy) + kal * 0.7, kal, 0.02), renk, o || DUZ));
      k.rotation.z = Math.atan2(dy, dx);
      p.add(koy(k, bas + i * ara + ((a + c) / 2) * en, y + ((b + e) / 2) * h, z));
    }));
  }

  function saat(p, x, y, z, r) {
    const s = grupla(p, x, y, z);
    const k = IZ.silindir(r, r, 0.05, 20, '#fffdf5', KADRAN);
    k.rotation.x = PI / 2;
    s.add(k);
    s.add(koy(halka(r * 1.04, r * 0.12, '#6b5a3c'), 0, 0, 0.04));
    for (let i = 0; i < 12; i++) {
      const c = grupla(s, 0, 0, 0.06);
      c.rotation.z = (i * PI) / 6;
      c.add(koy(IZ.kutu(r * (i % 3 ? 0.05 : 0.1), r * 0.16, 0.02, '#2c2c2c', DUZ), 0, r * 0.72, 0));
    }
    [[r * 0.7, -0.15], [r * 0.48, 1.25]].forEach(([u, a], i) => {
      const c = grupla(s, 0, 0, 0.085 + i * 0.022);
      c.rotation.z = a;
      c.add(IZ.kutu(r * 0.09, u, 0.02, '#2c2c2c', DUZ));
    });
  }

  function cali(g, x, y, z, r, renk) {
    const k = IZ.kure(r, renk || '#597f4a', { doku: 'yaprak' });
    k.scale.y = 0.82;
    g.add(koy(k, x, y + r * 0.6, z));
  }

  // Ray hattı: balast, traversler, iki ray (x boyunca)
  function ray(g, x, y, z, uz) {
    g.add(koy(IZ.kutu(uz, 0.08, 1.0, '#857b6d', { doku: 'moloz' }), x, y, z));
    for (let i = 0; i < Math.floor(uz / 0.5); i++) g.add(koy(golgesiz(IZ.kutu(0.18, 0.04, 0.84, '#5d4a3a', DUZ)), x - uz / 2 + 0.25 + i * 0.5, y + 0.08, z));
    for (const s of [-0.29, 0.29]) g.add(koy(golgesiz(IZ.kutu(uz, 0.05, 0.05, '#c3cace', DUZ)), x, y + 0.12, z + s));
  }

  // Yolcu vagonu (x boyunca); burun: -1 ise -x ucu lokomotif burnudur
  function vagon(g, x, y, z, uz, renk, serit, burun) {
    const v = grupla(g, x, y, z);
    v.userData.yeni = true;
    v.add(koy(IZ.kutu(uz - 0.3, 0.14, 0.62, '#33383d', DUZ), 0, 0.1, 0));
    for (const wx of [-uz / 2 + 0.35, -uz / 2 + 0.65, uz / 2 - 0.65, uz / 2 - 0.35]) for (const s of [-1, 1]) {
      const t = IZ.silindir(0.11, 0.11, 0.05, 9, '#22262a', DUZ);
      t.rotation.x = PI / 2;
      v.add(koy(t, wx, 0.11, s * 0.31 - 0.025));
    }
    v.add(koy(IZ.pahli(uz, 0.86, 0.8, 0.09, renk, DUZ), 0, 0.22, 0));
    v.add(koy(IZ.kutu(uz - 0.1, 0.1, 0.83, serit, DUZ), 0, 0.42, 0));
    v.add(koy(IZ.pahli(uz - 0.2, 0.12, 0.56, 0.05, '#8d969c', DUZ), 0, 1.06, 0));
    const n = Math.floor((uz - 0.5) / 0.36);
    for (const s of [0, PI]) {
      const p = grupla(v, 0, 0, s ? -0.4 : 0.4, s);
      for (let i = 0; i < n; i++) {
        const wx = (i - (n - 1) / 2) * 0.36;
        if (i === 0 || i === n - 1) p.add(koy(IZ.kutu(0.24, 0.66, 0.03, '#c9d0d4', DUZ), wx, 0.27, 0));
        p.add(koy(camYuzu(0.26 - (i % (n - 1) ? 0 : 0.08), 0.28), wx, 0.61, 0.025));
      }
    }
    if (burun) {
      const p = grupla(v, (burun * uz) / 2, 0, 0, (burun * PI) / 2);
      p.add(koy(camYuzu(0.56, 0.3), 0, 0.62, 0.02));
      p.add(koy(IZ.kutu(0.7, 0.16, 0.05, serit, DUZ), 0, 0.26, 0));
      for (const s of [-0.24, 0.24]) p.add(koy(IZ.kutu(0.12, 0.08, 0.04, '#fff6c8', KADRAN), s, 0.46, 0.01));
    }
  }

  // Yandan kesiti eğri kütle: on(y) ve arka(y) z sınırlarını verir, x1-x2 arasında uzar
  function dilim(x1, x2, on, arka, y1, y2, n, renk, o) {
    const s = new THREE.Shape(), y = (i) => y1 + ((y2 - y1) * i) / n;
    for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](-on(y(i)), y(i));
    for (let i = n; i >= 0; i--) s.lineTo(-arka(y(i)), y(i));
    return ag(new THREE.ExtrudeGeometry(s, { depth: x2 - x1, bevelEnabled: false }).rotateY(PI / 2).translate(x1, 0, 0), renk, o || DUZ);
  }

  // Kapalı panjurlu pencere: taş söve, iki kanat, yatay çıtalar
  function panjur(p, x, y, w, h, renk, sove, kemer) {
    p.add(koy(levha(aciklik(THREE.Shape, w, h, kemer), 0.04, renk, AHSAP), x, y, 0));
    p.add(koy(cerceve(w, h, 0.07, 0.07, sove, DUZ, kemer), x, y, 0));
    const cizgi = '#' + new THREE.Color(renk).multiplyScalar(0.55).getHexString();
    p.add(koy(IZ.kutu(0.022, h - 0.02, 0.02, cizgi, DUZ), x, y, 0.045));
    const n = Math.round((kemer ? h - w / 2 : h) / 0.13);
    for (let i = 1; i < n; i++) p.add(koy(golgesiz(ag(new THREE.PlaneGeometry(w - 0.08, 0.022), cizgi, DUZ)), x, y + i * 0.13, 0.061));
    p.add(koy(IZ.kutu(w + 0.24, 0.06, 0.14, sove, DUZ), x, y - 0.11, 0.05));
  }

  // Taş konsollu, demir parmaklıklı küçük balkon
  function balkon(p, x, y, w, d, tas, demir) {
    p.add(koy(IZ.pahli(w, 0.08, d, 0.02, tas, DUZ), x, y, d / 2));
    for (const s of [-1, 1]) p.add(koy(IZ.pahli(0.09, 0.22, d * 0.7, 0.03, tas, DUZ), x + s * (w / 2 - 0.12), y - 0.22, d * 0.35));
    korkuluk(p, x - w / 2 + 0.03, x + w / 2 - 0.03, y + 0.08, d - 0.04, 0.36, demir, 0.09);
    for (const s of [-1, 1]) korkuluk(grupla(p, x + s * (w / 2 - 0.03), 0, 0, PI / 2), -d + 0.06, -0.02, y + 0.08, 0, 0.36, demir, 0.1);
  }

  // Çatıdaki demiryolu amblemi: kırmızı hilal, yıldız, mavi kanatlar
  function amblem(g, x, y, z) {
    const p = grupla(g, x, y, z, PI), al = '#c8202c', mavi = '#31557c';
    p.userData.yeni = true; // 1905 görünümünde çizilmez (js/zaman.js)
    p.add(koy(halka(0.3, 0.05, al, DUZ, 18, PI * 1.6), 0, 0.42, 0));
    p.children[0].rotation.z = PI * 0.7;
    p.add(koy(IZ.silindir(0.09, 0.09, 0.04, 5, al, DUZ).rotateX(PI / 2), 0, 0.86, -0.02));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.add(uzuv([s * 0.06, 0.24 + i * 0.05, 0], [s * (0.42 + i * 0.09), 0.4 + i * 0.1, 0], 0.03, 0.025, mavi, DUZ));
    for (const s of [-0.2, 0.2]) p.add(koy(IZ.silindir(0.02, 0.02, 0.3, 4, '#555555', DUZ), s, -0.1, 0));
  }

  // Cam cephe örgüsü: binlerce cam panoyu malzemeye göre tek ağda toplar
  function camOrgusu() {
    const kume = new Map();
    // Dışarıdan bakınca sol alt, sağ alt, sağ üst, sol üst köşeleriyle düz ya da eğik cam
    function dortgen(A, B, D, E, renk, o) {
      const anahtar = renk + (o ? o.isik : '');
      if (!kume.has(anahtar)) kume.set(anahtar, { renk, o, k: [], n: [] });
      const c = kume.get(anahtar), u = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], v = [E[0] - B[0], E[1] - B[1], E[2] - B[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], b = Math.hypot(...n) || 1;
      c.k.push(...A, ...B, ...D, ...A, ...D, ...E);
      for (let i = 0; i < 6; i++) c.n.push(n[0] / b, n[1] / b, n[2] / b);
    }
    return {
      dortgen,
      // m merkezli, ry dönüşlü kütlenin yuz numaralı cephesine (0:+z 1:+x 2:-z 3:-x) pano koyar
      pano(m, ry, yuz, x, y, uzak, w, h, renk, o) {
        const a = ry + (yuz * PI) / 2, C = Math.cos(a), S = Math.sin(a);
        const nokta = (px, py) => [m[0] + px * C + uzak * S, m[1] + py, m[2] - px * S + uzak * C];
        dortgen(nokta(x - w / 2, y), nokta(x + w / 2, y), nokta(x + w / 2, y + h), nokta(x - w / 2, y + h), renk, o);
      },
      bitir(g) {
        kume.forEach((c) => {
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(c.k, 3));
          geo.setAttribute('normal', new THREE.Float32BufferAttribute(c.n, 3));
          geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((c.k.length / 3) * 2), 2));
          g.add(golgesiz(ag(geo, c.renk, c.o)));
        });
      }
    };
  }

  // Bir katın dört cephesini camla kaplar; a: { w, d, y, h, ry, kolW, kolD, renkler, isik (0-1), sicak, tohum, m }
  function katCami(orgu, a) {
    for (let yuz = 0; yuz < 4; yuz++) {
      const en = yuz % 2 ? a.d : a.w, boy = yuz % 2 ? a.w : a.d, n = yuz % 2 ? a.kolD : a.kolW, pw = en / n;
      for (let i = 0; i < n; i++) {
        const r = rast(a.tohum * 3.7 + yuz * 53 + i * 7.3), yanik = r < a.isik;
        const dalga = 0.5 + 0.34 * Math.sin(a.y * 0.55 + i * 0.5 + yuz * 1.9) + 0.16 * Math.sin(a.y * 1.7 - i * 0.9) + (rast(r * 91) - 0.5) * 0.35;
        const ton = Math.min(a.renkler.length - 1, Math.max(0, Math.floor(dalga * a.renkler.length)));
        orgu.pano(a.m, a.ry || 0, yuz, (i + 0.5) * pw - en / 2, a.y + 0.03, boy / 2 + 0.022, pw - 0.05, a.h - 0.06,
          yanik ? a.renkler[1 % a.renkler.length] : a.renkler[ton], yanik ? a.sicak : KARANLIK);
      }
    }
  }

  // ---------- Kültürpark Paraşüt Kulesi ----------
  function kulturpark() {
    const g = new THREE.Group();
    const beyaz = '#f3f0e7', kirmizi = '#b04a3c', celik = '#8a8f95', yol = '#e2d6bb';
    // Yollar: kuzeydeki Lozan Kapısı'ndan ve batıdaki Basmane Kapısı'ndan kuleye
    g.add(koy(golgesiz(IZ.kutu(1.5, 0.1, 4.6, yol, PARKE)), 0, 0, -4.5));
    g.add(koy(golgesiz(IZ.kutu(4.6, 0.1, 1.5, yol, PARKE)), -4.5, 0, 0));
    g.add(koy(golgesiz(IZ.silindir(2.9, 2.9, 0.12, 32, yol, PARKE)), 0, 0, 0));
    for (const s of [-1, 1]) {
      g.add(koy(golgesiz(IZ.kutu(0.08, 0.14, 4.2, '#c9bfa8', DUZ)), s * 0.78, 0, -4.6));
      g.add(koy(golgesiz(IZ.kutu(4.2, 0.14, 0.08, '#c9bfa8', DUZ)), -4.6, 0, s * 0.78));
      for (const t of [-6.0, -4.6, -3.2]) {
        palmiye(g, s * 1.25, 0.05, t, 1.05);
        palmiye(g, t, 0.05, s * 1.25, 1.05);
      }
      cicekTarhi(g, s * 1.05, 0.05, -5.3, 0.3, 0.9, ['#b04a3c', '#d8b85e', '#ffffff']);
      cicekTarhi(g, -5.3, 0.05, s * 1.05, 0.9, 0.3, ['#f2a0c0', '#ffffff', '#9c5b7c']);
    }
    // Lozan Kapısı: bayraklı iki ince yüksek dikme, renkli üçgenli kanatlar, iki yanda alçak saçaklar
    const lozan = grupla(g, 0, 0, -7.0, PI);
    for (const s of [-1, 1]) {
      const dikme = ag(new THREE.CylinderGeometry(0.17, 0.26, 5.4, 4).rotateY(PI / 4).translate(0, 2.7, 0), beyaz, SIVA);
      lozan.add(koy(dikme, s * 1.2, 0, 0));
      lozan.add(koy(IZ.kutu(0.16, 0.12, 0.16, '#3a3f45', DUZ), s * 1.2, 5.4, 0));
      lozan.add(koy(IZ.silindir(0.015, 0.02, 0.9, 5, '#dddddd', DUZ), s * 1.2, 5.45, 0));
      lozan.add(koy(IZ.kutu(0.16, 0.55, 0.03, '#e30a17', DUZ), s * 1.2 + 0.09, 5.62, 0));
      lozan.add(koy(IZ.pahli(0.42, 0.42, 0.42, 0.04, beyaz, SIVA), s * 0.92, 0, 0.3));
      cali(lozan, s * 0.92, 0.42, 0.3, 0.17);
      // Gişe ve saçak
      lozan.add(koy(IZ.pahli(1.9, 0.2, 1.1, 0.04, beyaz, SIVA), s * 2.35, 1.25, 0));
      for (const x of [1.65, 3.1]) for (const z of [-0.35, 0.35]) lozan.add(koy(IZ.kutu(0.16, 1.25, 0.16, beyaz, SIVA), s * x, 0, z));
      lozan.add(koy(IZ.kutu(0.5, 1.0, 0.5, '#4a545b', DUZ), s * 2.8, 0, 0));
      lozan.add(koy(camYuzu(0.36, 0.45), s * 2.8, 0.42, 0.26));
      yazi(lozan, 'LOZAN KAPISI', s * 2.35, 1.46, 0.45, 0.13, '#5f6a70', KADRAN);
    }
    const ucRenk = ['#b8323a', '#f2f0ea', '#2f4d7a', '#f2f0ea'];
    for (const y of [0.08, 0.6]) lozan.add(koy(IZ.kutu(1.6, 0.035, 0.03, '#7b8288', DUZ), 0, y, 0.12));
    for (let i = 0; i < 12; i++) for (const s of [0, 1]) {
      const u = new THREE.Shape([new THREE.Vector2(-0.065, 0), new THREE.Vector2(0.065, 0), new THREE.Vector2(s ? 0.065 : -0.065, 0.48)]);
      const l = levha(u, 0.02, ucRenk[(i + s) % 4], DUZ);
      if (s) l.position.z = 0.02;
      lozan.add(koy(l, -0.73 + i * 0.133, 0.11, 0.1 + s * 0.022));
    }
    lozan.add(koy(IZ.silindir(0.14, 0.2, 0.35, 10, '#b9bdbf', DUZ), 0, 0.1, -0.75));
    lozan.add(koy(IZ.kure(0.33, '#a9b0b5', { metal: 0.5, puruz: 0.35, doku: 'metal' }), 0, 0.76, -0.75));
    // Basmane Kapısı: yuvarlak kemerli taş kapı
    const basmane = grupla(g, -7.0, 0, 0, -PI / 2);
    basmane.add(IZ.kemerli(2.6, 2.5, 0.5, 1.5, 2.0, '#efe4cc', TAS));
    silme(basmane, 0, 2.5, 0, 2.6, 0.5, 0.1, beyaz, MERMER, 0.26);
    for (const s of [-1, 1]) {
      basmane.add(koy(IZ.pahli(0.55, 2.0, 0.7, 0.05, '#e3d6b8', TAS), s * 1.5, 0, 0));
      basmane.add(koy(IZ.kure(0.2, '#fff3c4', KADRAN), s * 1.5, 2.2, 0));
    }
    // Paraşüt Kulesi: aşağı doğru genişleyen çıplak beton gövde, iki ara sahanlık, mantar başlık
    const bet = '#cdc6b2', betAcik = '#d9d3c1', BT = { doku: 'beton' };
    g.add(koy(IZ.silindir(2.05, 2.15, 0.1, 28, '#c9c2b0', PARKE), 0, 0.1, 0));
    const yaricap = (y) => 1.16 - 0.056 * y;
    const profil = [];
    for (let i = 0; i <= 10; i++) profil.push([yaricap(0.15 + i * 0.94), 0.15 + i * 0.94]);
    g.add(IZ.torna(profil.concat([[0.92, 9.95], [1.1, 10.2], [1.1, 10.62], [0.86, 10.72], [0.86, 11.3], [0.94, 11.33], [0.94, 11.42], [0.72, 11.62], [0.36, 11.78], [0, 11.82]]), 16, bet, BT));
    for (const y of [4.0, 7.2]) {
      g.add(koy(IZ.torna([[yaricap(y), -0.2], [yaricap(y) + 0.3, 0], [yaricap(y) + 0.3, 0.1], [0, 0.1]], 16, betAcik, BT), 0, y, 0));
      for (const h of [0.26, 0.42]) g.add(koy(halka(yaricap(y) + 0.27, 0.014, '#6f7472', DUZ, 20).rotateX(PI / 2), 0, y + h, 0));
      for (let i = 0; i < 14; i++) { const a = (i * PI) / 7; g.add(koy(IZ.silindir(0.012, 0.012, 0.34, 4, '#6f7472', DUZ), Math.cos(a) * (yaricap(y) + 0.27), y + 0.1, Math.sin(a) * (yaricap(y) + 0.27))); }
    }
    // Dört yönde düşey yarık: ortada ince ayak, iki yanında merdiven sahanlığı açıklıkları
    for (let i = 0; i < 4; i++) {
      const p = grupla(g, 0, 0, 0, (i * PI) / 2);
      p.add(uzuv([0, 0.2, yaricap(0.2) + 0.03], [0, 9.6, yaricap(9.6) + 0.03], 0.075, 0.06, betAcik, BT));
      for (let k = 0; k < 13; k++) {
        const y = 0.75 + k * 0.7;
        if (Math.abs(y - 4.05) < 0.3 || Math.abs(y - 7.2) < 0.2) continue;
        for (const s of [-1, 1]) {
          const c = grupla(p, s * 0.2, y, yaricap(y) - 0.005);
          c.rotation.x = -0.056;
          c.add(koy(golgesiz(IZ.kutu(0.19, 0.44, 0.03, '#4b4a45', DUZ)), 0, 0, 0));
          c.add(koy(IZ.kutu(0.22, 0.07, 0.12, betAcik, DUZ), 0, k % 2 ? 0.02 : 0.2, 0.03));
        }
      }
      // Başlığın pencereleri
      for (const e of [0, PI / 4]) grupla(p, 0, 0, 0, e).add(koy(golgesiz(IZ.kutu(0.3, 0.3, 0.03, '#4a5358', DUZ)), 0, 10.86, 0.85));
    }
    kapi(grupla(g, 0, 0, -1.13, PI), 0, 0.15, 0.4, 0.75, '#5f666a');
    // Demir çit
    for (let i = 0; i < 36; i++) { const a = (i * PI) / 18; g.add(koy(IZ.silindir(0.022, 0.022, 0.62, 4, i % 3 ? '#a9adab' : '#4a7196', DUZ), Math.cos(a) * 1.95, 0.2, Math.sin(a) * 1.95)); }
    for (const y of [0.34, 0.74]) g.add(koy(halka(1.95, 0.016, '#a9adab', DUZ, 36).rotateX(PI / 2), 0, y, 0));
    // V biçiminde yükselen iki kafes kol, ucunda çekme halkası
    g.add(koy(IZ.silindir(0.1, 0.16, 0.4, 8, celik, METAL), 0, 11.8, 0));
    for (const s of [-1, 1]) {
      const kol = grupla(g, 0, 12.0, 0, s > 0 ? 0 : PI), P = (u, e, z) => [0.1 + u * 2.7, u * 2.2 + e * (1 - u * 0.8), z * (1 - u * 0.8)];
      for (const [e, z] of [[0.14, 0], [-0.08, 0.1], [-0.08, -0.1]]) kol.add(uzuv(P(0, e, z), P(1, e, z), 0.02, 0.016, celik, METAL));
      for (let k = 0; k < 11; k++) {
        const u = k / 11, v = (k + 1) / 11;
        for (const z of [-0.1, 0.1]) kol.add(uzuv(P(u, k % 2 ? 0.14 : -0.08, k % 2 ? 0 : z), P(v, k % 2 ? -0.08 : 0.14, k % 2 ? z : 0), 0.01, 0.01, celik, METAL));
      }
      kol.add(koy(IZ.silindir(0.008, 0.008, 1.5, 4, '#555555', DUZ), 2.8, 0.7, 0));
      kol.add(koy(halka(0.2, 0.02, kirmizi, DUZ, 12).rotateX(PI / 2), 2.8, 0.7, 0));
    }
    // Gölet: taş kıyı, adacık, fıskiye, ahşap köprü, kuğular
    const kiyi = (k) => { const n = []; for (let i = 0; i < 22; i++) { const a = (i * PI) / 11, r = k + Math.sin(a * 2 + 0.6) * 0.28 + Math.cos(a * 3) * 0.16; n.push([Math.cos(a) * r, Math.sin(a) * r * 0.92]); } return n; };
    const gol = grupla(g, 5.0, 0, 2.5);
    gol.add(IZ.kabarik(kiyi(2.35), 0.16, '#cfc4ad', { doku: 'moloz' }));
    gol.add(golgesiz(koy(IZ.kabarik(kiyi(2.12), 0.18, '#4b8a98', SU), 0, 0, 0)));
    gol.add(koy(IZ.torna([[0.5, 0], [0.5, 0.2], [0.42, 0.26], [0.16, 0.3], [0.12, 0.6], [0.34, 0.72], [0.36, 0.78], [0, 0.74]], 16, '#efece4', MERMER), -0.5, 0.1, -0.2));
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      gol.add(koy(IZ.boru([[0, 0.8, 0], [Math.cos(a) * 0.35, 1.45, Math.sin(a) * 0.35], [Math.cos(a) * 0.75, 1.1, Math.sin(a) * 0.75], [Math.cos(a) * 0.95, 0.2, Math.sin(a) * 0.95]], 0.025, '#e6f6fc', SU), -0.5, 0, -0.2));
    }
    for (let i = -3; i <= 3; i++) gol.add(koy(IZ.kutu(0.3, 0.06, 0.6, i % 2 ? '#a87a4c' : '#b98a58', AHSAP), 1.45, 0.3 + (9 - i * i) * 0.045, 0.75 + i * 0.29));
    for (const s of [-1, 1]) gol.add(koy(IZ.boru([[s * 0.3, 0.55, -0.3], [s * 0.3, 0.98, 0.35], [s * 0.3, 1.06, 0.75], [s * 0.3, 0.98, 1.15], [s * 0.3, 0.55, 1.8]], 0.03, '#8a5f3a', AHSAP), 1.45, 0, 0));
    for (const [x, z, a] of [[0.4, 1.1, 0.4], [-1.3, 0.9, 2.2], [0.5, -1.2, 4]]) {
      const k = grupla(gol, x, 0.2, z, a), gv = IZ.kure(0.12, '#ffffff', DUZ);
      gv.scale.set(1.5, 0.8, 0.95);
      k.add(koy(gv, 0, 0.05, 0));
      k.add(IZ.boru([[0.13, 0.06, 0], [0.22, 0.18, 0], [0.16, 0.28, 0], [0.24, 0.33, 0]], 0.025, '#ffffff', DUZ));
      k.add(koy(IZ.kutu(0.06, 0.025, 0.03, '#e88a2a', DUZ), 0.28, 0.32, 0));
    }
    for (const [x, z] of [[7.1, 1.0], [3.3, 4.6], [6.4, 4.7]]) agac(g, x, z, 1.0, '#5a9c50');
    bank(g, 2.55, 0.1, 1.0, PI / 3);
    // Lunapark dönme dolabı
    const dx = -4.4, dz = 4.3, dr = 1.75;
    g.add(koy(IZ.silindir(1.0, 1.1, 0.12, 16, '#d9cdb4', PARKE), dx, 0, dz));
    for (const s of [-0.34, 0.34]) for (const e of [-0.75, 0.75]) g.add(uzuv([dx + e, 0.1, dz + s * 1.3], [dx, 2.25, dz + s], 0.06, 0.04, '#f4f4ef', METAL));
    const dolap = new THREE.Group(), renkler = ['#b04a3c', '#d8b85e', '#2f8fbf', '#4f8562'];
    for (const s of [-0.22, 0.22]) {
      dolap.add(koy(halka(dr, 0.035, '#f4f4ef', DUZ, 24), 0, 0, s));
      dolap.add(koy(halka(dr * 0.55, 0.02, '#f4f4ef', DUZ, 16), 0, 0, s));
      for (let i = 0; i < 12; i++) dolap.add(uzuv([0, 0, s], [Math.cos((i * PI) / 6) * dr, Math.sin((i * PI) / 6) * dr, s], 0.018, 0.018, '#d5dbdf', DUZ));
    }
    dolap.add(koy(IZ.silindir(0.12, 0.12, 0.8, 10, kirmizi, DUZ).rotateX(PI / 2), 0, 0, -0.4));
    for (let i = 0; i < 24; i++) dolap.add(koy(IZ.kutu(0.06, 0.06, 0.06, '#fff3c4', KADRAN), Math.cos((i * PI) / 12) * dr, Math.sin((i * PI) / 12) * dr - 0.03, 0.28));
    IZ.birlestir(dolap);
    dolap.userData.canli = true;
    g.add(koy(dolap, dx, 2.25, dz));
    // Kabinler dönerken dik durur
    const kabinler = [];
    for (let i = 0; i < 8; i++) {
      const k = new THREE.Group();
      k.add(koy(IZ.silindir(0.17, 0.13, 0.2, 8, renkler[i % 4], DUZ), 0, -0.4, 0));
      k.add(koy(IZ.koni(0.21, 0.12, 8, renkler[(i + 1) % 4], DUZ), 0, -0.08, 0));
      k.add(koy(IZ.silindir(0.02, 0.02, 0.36, 4, '#d5dbdf', DUZ), 0, -0.36, 0));
      IZ.birlestir(k);
      k.userData.canli = true;
      kabinler.push(k);
      g.add(k);
    }
    // Paraşütle atlayan kişi: kulenin kolundan süzülerek iner
    const para = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const dilim = ag(new THREE.SphereGeometry(0.75, 3, 5, (i * PI) / 4, PI / 4, 0, PI / 2), i % 2 ? kirmizi : '#f4f4ef', DUZ);
      dilim.scale.y = 0.72;
      para.add(koy(dilim, 0, 1.0, 0));
      const a = (i * PI) / 4;
      para.add(uzuv([Math.cos(a) * 0.74, 1.0, Math.sin(a) * 0.74], [0, 0.34, 0], 0.008, 0.008, '#555555', DUZ));
    }
    para.add(koy(IZ.pahli(0.18, 0.3, 0.12, 0.03, '#46719c', DUZ), 0, 0.02, 0));
    para.add(koy(IZ.kure(0.075, '#f1cfa8', DUZ), 0, 0.4, 0));
    for (const s of [-1, 1]) {
      para.add(koy(IZ.kutu(0.07, 0.24, 0.08, '#3f4a56', DUZ), s * 0.05, -0.22, 0));
      para.add(uzuv([s * 0.09, 0.28, 0], [s * 0.16, 0.6, 0], 0.025, 0.02, '#46719c', DUZ));
    }
    IZ.birlestir(para);
    para.userData.canli = true;
    g.add(para);
    g.userData.guncelle = (t) => {
      const u = (t * 0.11) % 1;
      const inis = Math.min(1, u / 0.8);
      para.position.set(2.9 + Math.sin(t * 1.3) * 0.12, 9.4 - inis * 8.8, Math.cos(t * 1.1) * 0.12);
      para.rotation.z = Math.sin(t * 1.3) * 0.08;
      para.scale.setScalar(u > 0.8 ? Math.max(0.001, 1 - (u - 0.8) / 0.08) : Math.min(1, u / 0.04 + 0.001));
      dolap.rotation.z = t * 0.18;
      kabinler.forEach((k, i) => {
        const a = t * 0.18 + (i * PI) / 4;
        k.position.set(dx + Math.cos(a) * dr, 2.25 + Math.sin(a) * dr, dz);
      });
    };
    g.userData.guncelle(3);
    return g;
  }

  // ---------- Cumhuriyet Ağacı Anıtı ----------
  // Kabartmalı beyaz mermer dikme üstünde, aynı yöne dörtnala koşan atlıların koyu tunç kümesi.
  function cumhuriyetAgaci() {
    const g = new THREE.Group();
    const T = { metal: 0.15, puruz: 0.6, doku: 'metal' }, tunclar = ['#7b7264', '#8a7f6d', '#6b6358'], mermer = '#e9e7e0';
    g.add(IZ.silindir(3.2, 3.3, 0.1, 36, '#cfc8b8', PARKE));
    // Kaydırılmış dairesel mermer basamaklar
    [[2.95, 0], [2.55, 0.12], [2.1, 0.26], [1.6, 0.36]].forEach(([r, k], i) => g.add(koy(IZ.silindir(r, r + 0.02, 0.11, 40, i % 2 ? '#dcd9d0' : '#e6e3db', MERMER), k, 0.1 + i * 0.11, 0)));
    // Dikme: üç bölüm, aralarında ince derz
    [[0.54, 1.24, 1.45], [2.02, 1.14, 1.4], [3.45, 1.06, 1.25]].forEach(([y, w, h]) => {
      g.add(koy(IZ.pahli(w, h, w, 0.05, mermer, MERMER), 0, y, 0));
      g.add(koy(IZ.kutu(w + 0.08, 0.05, w + 0.08, '#d5d2c8', MERMER), 0, y + h - 0.01, 0));
    });
    // Alt iki bölümde yüksek kabartma insan dizileri, üstte yazıt satırları
    for (let yuz = 0; yuz < 4; yuz++) {
      const p = grupla(g, 0, 0, 0, (yuz * PI) / 2);
      [[0.62, 0.62], [2.08, 0.57]].forEach(([y, z], b) => {
        for (let s = 0; s < 2; s++) for (let i = 0; i < 5; i++) {
          const r = rast(yuz * 31 + b * 17 + s * 7 + i), x = -0.42 + i * 0.21, h = 0.42 + r * 0.14, y1 = y + s * 0.64;
          const govde = IZ.kure(0.1, mermer, DUZ), bas = IZ.kure(0.065, mermer, DUZ);
          govde.scale.set(0.95, 2.3, 0.6);
          govde.rotation.z = (r - 0.5) * 0.5;
          p.add(koy(govde, x, y1 + h * 0.45, z), koy(bas, x + (r - 0.5) * 0.1, y1 + h + 0.05, z + 0.02));
          if (r > 0.35) p.add(uzuv([x, y1 + h * 0.7, z + 0.05], [x + (r > 0.5 ? 0.16 : -0.16), y1 + h * (r > 0.7 ? 1.05 : 0.45), z + 0.04], 0.03, 0.022, mermer, DUZ));
        }
      });
      for (let i = 0; i < 9; i++) p.add(koy(golgesiz(IZ.kutu(0.74 - (i % 3) * 0.09, 0.025, 0.01, '#aaa79d', DUZ)), 0, 3.62 + i * 0.105, 0.535));
    }
    // Tacın gövdesi: güneye doğru savrulan, üst üste binmiş tunç levhalar
    const tac = grupla(g, 0, 4.72, 0.1, -PI / 2);
    tac.add(koy(IZ.pahli(1.3, 0.3, 1.2, 0.06, tunclar[2], T), 0, -0.02, 0));
    for (let i = 0; i < 46; i++) {
      const r = rast(i * 3.1), q = rast(i * 5.7 + 2), v = rast(i * 9.3 + 5), kat = i % 4;
      const uz = 0.9 + r * 1.0, l = IZ.kutu(uz, 0.09 + v * 0.09, 0.16 + q * 0.2, tunclar[i % 3], T);
      l.rotation.set((v - 0.5) * 0.5, (q - 0.5) * 0.55, (r - 0.42) * 0.42);
      tac.add(koy(l, (q - 0.5) * (1.5 + kat * 0.35), 0.08 + kat * 0.17 + r * 0.1, (v - 0.5) * (1.0 + kat * 0.28)));
    }
    for (let i = 0; i < 9; i++) {
      const z = -0.72 + i * 0.18, y = 0.25 + rast(i) * 0.4;
      tac.add(uzuv([0.7, y, z * 0.7], [1.55 + rast(i + 4) * 0.35, y + 0.12 + rast(i + 9) * 0.2, z * 1.1], 0.09, 0.02, tunclar[i % 3], T));
      tac.add(uzuv([-0.6, y, z * 0.7], [-1.4 - rast(i + 6) * 0.45, y - 0.06 + rast(i + 2) * 0.12, z * 1.05], 0.1, 0.03, tunclar[(i + 1) % 3], T));
    }
    // Atlılar: üç sıra halinde yükselir, en öndeki en yüksekte
    [[-1.25, 0.72, -0.5], [-0.95, 0.75, 0.52], [-0.45, 0.85, -0.05], [0.05, 0.8, 0.68], [0.15, 0.85, -0.7], [0.95, 0.72, 0.35], [1.15, 0.78, -0.35], [-0.35, 1.28, -0.4], [-0.1, 1.3, 0.35], [0.55, 1.38, -0.02]].forEach(([x, y, z], i) => {
      const at = grupla(tac, x, y, z, (rast(i + 40) - 0.5) * 0.5), r = tunclar[i % 3], r2 = tunclar[(i + 1) % 3];
      at.rotation.z = 0.08 + rast(i + 3) * 0.26;
      const gv = IZ.kure(0.2, r, T);
      gv.scale.set(1.75, 0.85, 0.75);
      at.add(koy(gv, 0, 0.06, 0));
      at.add(uzuv([0.24, 0.1, 0], [0.47, 0.4, 0], 0.1, 0.065, r, T));
      at.add(uzuv([0.43, 0.41, 0], [0.66, 0.31, 0], 0.07, 0.04, r, T));
      at.add(uzuv([0.18, 0.2, 0], [0.4, 0.5, 0], 0.045, 0.025, r2, T));
      for (const s of [-0.08, 0.08]) {
        at.add(uzuv([0.24, 0.0, s], [0.5, 0.0 + s, s], 0.05, 0.035, r, T), uzuv([0.5, 0.0 + s, s], [0.68, -0.16, s], 0.033, 0.022, r, T));
        at.add(uzuv([-0.24, 0.0, s], [-0.44, -0.12 - s, s], 0.055, 0.035, r, T), uzuv([-0.44, -0.12 - s, s], [-0.7, -0.14, s], 0.033, 0.022, r, T));
      }
      at.add(uzuv([-0.3, 0.12, 0], [-0.72, 0.2, 0], 0.055, 0.012, r2, T));
      at.add(uzuv([-0.06, 0.18, 0], [0.06, 0.5, 0], 0.09, 0.075, r2, T));
      at.add(koy(IZ.kure(0.075, r2, T), 0.1, 0.61, 0));
      at.add(uzuv([0.05, 0.45, 0.06], i % 3 ? [0.28, 0.36, 0.06] : [0.22, 0.82, 0.08], 0.032, 0.022, r2, T));
      at.add(uzuv([-0.03, 0.2, 0.09], [0.08, -0.06, 0.15], 0.045, 0.03, r2, T));
      at.add(uzuv([-0.02, 0.46, 0], [-0.32, 0.36, 0], 0.07, 0.015, r2, T));
    });
    // Meydan: projektörler, güvercinler, oturanlar
    for (let i = 0; i < 4; i++) {
      const q = grupla(g, 0.36, 0, 0, (i * PI) / 2 + PI / 4);
      q.add(koy(IZ.pahli(0.18, 0.12, 0.18, 0.03, '#3a3f45', DUZ), 0, 0.54, 1.3));
      q.add(koy(IZ.kutu(0.13, 0.03, 0.13, '#fff3c4', { isik: '#ffdf8a', guc: 1.6 }), 0, 0.66, 1.3));
    }
    [[-2.6, 0.9, 1], [2.7, -0.6, 3], [0.6, 2.9, 5], [-0.9, -2.9, 2]].forEach(([x, z, a]) => guvercin(g, x, 0.1, z, a));
    kisi(g, 2.3, 0.21, -1.4, '#9c5b7c');
    kisi(g, 2.55, 0.21, -1.0, '#4d6c8e');
    kisi(g, -2.2, 0.21, 1.4, '#46606b');
    return g;
  }

  // Tonozlu çelik peron çatısı: kemer makaslar, gergiler, oluklu örtü ve cam ışıklık (x boyunca)
  function peronCatisi(g, x, y, z, uz, en, yuk, makas) {
    const c = grupla(g, x, y, z), celik = '#4f6a5c', a = en / 2;
    const yay = (t, r) => [0, Math.sin(t) * (yuk + r), Math.cos(t) * (a + r)];
    const s = new THREE.Shape();
    for (let i = 0; i <= 12; i++) { const q = yay((i * PI) / 12, 0.06); s[i ? 'lineTo' : 'moveTo'](q[2], q[1]); }
    for (let i = 12; i >= 0; i--) { const q = yay((i * PI) / 12, 0); s.lineTo(q[2], q[1]); }
    const ortu = ag(new THREE.ExtrudeGeometry(s, { depth: uz, bevelEnabled: false }).translate(0, 0, -uz / 2).rotateY(-PI / 2), '#a9b4b8', METAL);
    c.add(ortu);
    // Mahyadaki yükseltilmiş cam ışıklık
    c.add(koy(IZ.kutu(uz - 0.6, 0.16, 0.8, '#7f8f92', METAL), 0, yuk + 0.02, 0));
    const n = Math.round((uz - 0.6) / 0.5);
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
      const p = grupla(c, -uz / 2 + 0.55 + i * 0.5, yuk + 0.2, 0, e > 0 ? 0 : PI), q = camYuzu(0.42, 0.44);
      q.rotation.x = -1.25;
      p.add(koy(q, 0, 0, 0.44));
    }
    besikX(c, 0, yuk + 0.17, 0, uz - 0.6, 0.12, 0.9, '#8d9ba0', METAL);
    for (let i = 0; i <= makas; i++) {
      const mx = -uz / 2 + 0.08 + (i * (uz - 0.16)) / makas, m = grupla(c, mx, 0, 0);
      const alt = [];
      for (let k = 0; k <= 8; k++) { const q = yay((k * PI) / 8, -0.05); alt.push([0, q[1], q[2]]); }
      for (let k = 0; k < 8; k++) m.add(uzuv(alt[k], alt[k + 1], 0.045, 0.045, celik, DUZ));
      m.add(uzuv([0, 0.02, -a], [0, 0.02, a], 0.03, 0.03, celik, DUZ));
      for (const e of [-0.5, 0, 0.5]) m.add(uzuv([0, 0.02, e * a], [0, Math.sqrt(1 - e * e) * yuk - 0.06, e * a], 0.02, 0.02, celik, DUZ));
      for (const e of [-1, 1]) {
        m.add(uzuv([0, 0.02, e * a * 0.5], [0, yuk - 0.08, 0], 0.018, 0.018, celik, DUZ));
        // Döküm sütun ve dirsek
        m.add(koy(IZ.torna([[0.13, 0], [0.13, 0.16], [0.07, 0.24], [0.055, y - 0.4], [0.1, y - 0.3], [0.12, y - 0.18]], 8, celik, DUZ), 0, -y + 0.18, e * (a - 0.12)));
      }
    }
  }

  // Garın önünde anıt olarak duran 97 numaralı buharlı lokomotif (Henschel, iki dingilli, yan su depolu); burnu +x
  function karaTren97(ust, x0, y0, z0) {
    const g = grupla(ust, x0, y0, z0), S = '#3a3e43', S2 = '#4a4f55', K = '#d1432f', P = '#b3935a', C = { doku: 'metal', puruz: 0.45 };
    const kutu = (w, h, d, r, x, y, z) => g.add(koy(IZ.kutu(w, h, d, r, C), x, y, z));
    const yatik = (r, L, renk, x, y, z, n) => { const m = IZ.silindir(r, r, L, n || 20, renk, C); m.rotation.z = -PI / 2; m.position.set(x, y, z); g.add(m); };
    const yandan = (nok, kal, renk, z) => g.add(koy(levha(new THREE.Shape(nok.map((q) => new THREE.Vector2(q[0], q[1]))), kal, renk, C), 0, 0, z));
    // Çakıl yatak, kendi rayı, ahşap babalar ve halat
    g.add(koy(IZ.pahli(2.75, 0.07, 1.02, 0.03, '#8d877c', { doku: 'moloz' }), 0, 0, 0));
    for (let i = 0; i < 11; i++) g.add(koy(IZ.kutu(0.09, 0.03, 0.62, '#5b4636', DUZ), -1.2 + i * 0.24, 0.065, 0));
    for (const s of [-1, 1]) kutu(2.6, 0.045, 0.035, '#7d7067', 0, 0.095, s * 0.2);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const x = -1.3 + i * 0.866; g.add(koy(IZ.kutu(0.06, 0.3, 0.06, '#8a6a48', DUZ), x, 0.04, s * 0.47));
      if (i < 3) g.add(IZ.boru([[x, 0.29, s * 0.47], [x + 0.433, 0.18, s * 0.47], [x + 0.866, 0.29, s * 0.47]], 0.011, '#c2ab80', DUZ));
    }
    // Kazan, duman kutusu, baca, kubbe
    yatik(0.235, 1.35, S, -0.4, 0.8, 0); yatik(0.245, 0.04, S2, 0.93, 0.8, 0); yatik(0.2, 0.025, S2, 0.965, 0.8, 0); yatik(0.03, 0.05, '#e8e3d6', 0.98, 0.8, 0, 10);
    yatik(0.24, 0.022, P, 0.53, 0.8, 0);
    g.add(koy(IZ.torna([[0.1, 0], [0.08, 0.06], [0.075, 0.36], [0.115, 0.42], [0.12, 0.47], [0.08, 0.5], [0, 0.5]], 16, S, C), 0.73, 1.0, 0));
    g.add(koy(IZ.torna([[0.18, 0], [0.155, 0.06], [0.15, 0.22], [0.12, 0.3], [0.06, 0.33], [0, 0.335]], 18, S, C), 0.34, 0.99, 0));
    kutu(0.2, 0.16, 0.26, S2, 0.0, 0.99, 0); g.add(koy(IZ.silindir(0.03, 0.03, 0.06, 8, K, C), 0.05, 1.15, 0.08));
    // Yan su depoları ve kabin yanı tek sac; altından kırmızı şerit geçer
    for (const s of [-1, 1]) {
      const z = s * 0.31, yz = grupla(g, 0, 0, s * 0.366, s < 0 ? PI : 0), X = (x) => x * s;
      yandan([[-1.05, 0.42], [-0.6, 0.42], [-0.52, 0.51], [0.59, 0.51], [0.59, 0.84], [0.42, 0.92], [-1.05, 0.92]], 0.1, S, s > 0 ? 0.26 : -0.36);
      for (const [a, b] of [[[-1.06, 0.42, z], [-0.6, 0.42, z]], [[-0.6, 0.42, z], [-0.52, 0.5, z]], [[-0.52, 0.5, z], [1.04, 0.5, z]]]) g.add(uzuv([a[0], a[1], s * 0.362], [b[0], b[1], s * 0.362], 0.013, 0.013, K, C));
      for (let i = 0; i < 17; i++) g.add(koy(golgesiz(IZ.kure(0.006, '#5a5e62', C)), -0.5 + i * 0.066, 0.545, s * 0.361));
      // Numara levhası
      yz.add(koy(IZ.kutu(0.13, 0.13, 0.014, P, C), X(-0.2), 0.63, 0), koy(IZ.kutu(0.115, 0.115, 0.016, K, C), X(-0.2), 0.6375, 0.003), koy(IZ.kutu(0.12, 0.05, 0.014, K, C), X(-0.2), 0.785, 0), koy(IZ.kutu(0.12, 0.06, 0.014, K, C), X(-0.64), 0.68, 0));
      yazi(yz, '97', X(-0.2), 0.655, 0.013, 0.085, '#ecd9a4', DUZ);
      // Kabin: oval pencere, panjur, kapı boşluğu ve pirinç kapı
      const ov = halka(0.075, 0.013, P, C, 18, PI * 2); ov.scale.y = 1.45; yz.add(koy(ov, X(-0.4), 1.055, -0.02));
      const cam = ag(new THREE.CircleGeometry(0.07, 18), '#8fa3a8', { doku: 'cam' }); cam.scale.y = 1.45; yz.add(koy(cam, X(-0.4), 1.055, -0.024));
      yz.add(koy(IZ.kutu(0.13, 0.25, 0.01, '#17181a', C), X(-0.67), 0.93, -0.024)); for (let i = 0; i < 8; i++) yz.add(koy(IZ.kutu(0.12, 0.012, 0.02, S2, C), X(-0.67), 0.95 + i * 0.028, -0.02));
      yz.add(koy(IZ.kutu(0.2, 0.26, 0.012, '#0f1011', DUZ), X(-0.9), 0.93, -0.024)); yz.add(koy(IZ.kutu(0.19, 0.42, 0.01, '#0f1011', DUZ), X(-0.9), 0.48, 0));
      for (let i = 0; i < 5; i++) yz.add(koy(IZ.kutu(0.013, 0.42, 0.013, P, C), X(-0.98 + i * 0.04), 0.48, 0.012)); for (const y of [0.48, 0.7, 0.89]) yz.add(koy(IZ.kutu(0.19, 0.016, 0.016, P, C), X(-0.9), y, 0.012));
      // Depo üstündeki kırmızı korkuluk, kazan tutamağı
      for (const y of [0.96, 1.0]) g.add(uzuv([-0.5, y, s * 0.35], [0.1, y, s * 0.35], 0.009, 0.009, K, C)); for (const x of [-0.45, -0.2, 0.08]) kutu(0.014, 0.1, 0.014, K, x, 0.91, s * 0.35);
      g.add(uzuv([0.42, 0.98, s * 0.17], [0.86, 0.98, s * 0.17], 0.01, 0.01, K, C));
      // Tekerlekler, silindir, biyel kolları
      for (const x of [0.25, -0.27]) {
        const w = IZ.silindir(0.13, 0.13, 0.05, 20, K, C), l = IZ.torna([[0.125, 0], [0.152, 0], [0.152, 0.055], [0.125, 0.055]], 22, '#cfcac0', C); w.rotation.x = l.rotation.x = PI / 2;
        g.add(koy(w, x, 0.292, s > 0 ? 0.2 : -0.25), koy(l, x, 0.292, s > 0 ? 0.205 : -0.26));
      }
      kutu(0.27, 0.24, 0.15, S2, 0.52, 0.21, s * 0.27); yatik(0.1, 0.3, S, 0.37, 0.31, s * 0.3);
      g.add(uzuv([-0.27, 0.25, s * 0.29], [0.25, 0.25, s * 0.29], 0.018, 0.018, K, C), uzuv([0.25, 0.25, s * 0.31], [0.42, 0.31, s * 0.31], 0.014, 0.014, '#cfcac0', C), uzuv([0.0, 0.4, s * 0.29], [0.4, 0.4, s * 0.29], 0.014, 0.014, K, C), uzuv([0.25, 0.25, s * 0.3], [0.2, 0.4, s * 0.3], 0.014, 0.014, K, C));
      // Ön fenerler ve kırmızı dikmeler
      kutu(0.07, 0.07, 0.09, S2, 0.84, 0.53, s * 0.27); yatik(0.068, 0.09, S, 0.8, 0.665, s * 0.27, 16); yatik(0.074, 0.02, P, 0.885, 0.665, s * 0.27, 16); yatik(0.056, 0.012, '#e9e6da', 0.9, 0.665, s * 0.27, 16);
      kutu(0.018, 0.22, 0.018, K, 1.03, 0.52, s * 0.34);
      yatik(0.045, 0.03, '#dcd8cc', 1.1, 0.24, s * 0.2, 12); yatik(0.02, 0.07, S2, 1.05, 0.24, s * 0.2, 8);
    }
    kutu(0.5, 0.03, 0.72, S, 0.8, 0.495, 0); kutu(1.9, 0.14, 0.32, '#1b1c1e', -0.05, 0.34, 0); kutu(0.1, 0.2, 0.5, S, 0.95, 0.3, 0); kutu(0.05, 0.14, 0.62, K, 1.03, 0.18, 0);
    yatik(0.055, 0.09, S, 0.9, 1.1, 0, 14); yatik(0.06, 0.018, P, 0.985, 1.1, 0, 14); yatik(0.045, 0.01, '#e9e6da', 1.0, 1.1, 0, 14);
    // Kabinin üstü öne doğru alçalır
    yandan([[-1.05, 0.9], [-0.1, 0.9], [-0.1, 1.06], [-0.28, 1.17], [-0.54, 1.25], [-1.05, 1.26]], 0.66, S, -0.33);
    for (const [a, b] of [[[-0.07, 1.06], [-0.28, 1.185]], [[-0.28, 1.185], [-0.54, 1.265]], [[-0.54, 1.265], [-1.1, 1.275]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = IZ.kutu(L + 0.01, 0.022, 0.74, S2, C); m.rotation.z = Math.atan2(a[1] - b[1], a[0] - b[0]); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); g.add(m); }
    g.add(koy(IZ.silindir(0.018, 0.024, 0.09, 8, K, C), -0.38, 1.22, 0));
  }

  // ---------- Alsancak Garı ----------
  function alsancakGari() {
    const g = new THREE.Group();
    const duvar = '#dccfae', tas = '#d3c39c', cati = '#b06a50';
    g.add(koy(golgesiz(IZ.kutu(11.4, 0.08, 6.0, '#d6cbb4', PARKE)), 0.3, 0, -0.2));
    // Meydana bakan tek katlı uzun kesme taş kol: koyu taş kemerli kapılar, kapalı panjurlar, düz parapet
    const koyuTas = '#8f8674', kahve = '#4e3a30', ferforje = '#e6e2d8', sivali = '#ece7da';
    g.add(koy(IZ.kutu(7.0, 0.3, 3.5, '#b9ab8c', TAS), 0.2, 0, 0));
    g.add(koy(IZ.kutu(6.9, 2.2, 3.4, duvar, TAS), 0.2, 0.3, 0));
    g.add(koy(IZ.kutu(7.04, 0.1, 3.54, tas, DUZ), 0.2, 2.42, 0));
    for (const s of [-1, 1]) g.add(koy(IZ.kutu(6.9, 0.24, 0.16, duvar, TAS), 0.2, 2.52, s * 1.66));
    for (const yz of [-1, 1]) {
      const p = grupla(g, 0.2, 0, yz * 1.7, yz < 0 ? PI : 0);
      for (const [x, w, h] of [[-2.95, 0.5, 1.45], [-2.05, 0.5, 1.45], [2.05, 0.5, 1.45], [2.95, 0.5, 1.45], [-0.72, 0.36, 1.25], [0.72, 0.36, 1.25]]) panjur(p, x, 0.55, w, h, kahve, koyuTas, 'yuvarlak');
      for (const x of yz < 0 ? [-1.38, 0, 1.38] : [0]) kapi(p, x, 0.12, x ? 0.46 : 0.62, x ? 1.5 : 1.78, kahve, { kemer: 'yuvarlak', sove: koyuTas });
      yazi(p, 'ALSANCAK GAR', 0, 2.12, 0.04, 0.24, '#f3efe4', KADRAN);
      // Sol uçta çatı terasının beyaz demir korkuluğu
      korkuluk(p, -3.4, -2.35, 2.76, -0.05, 0.36, ferforje, 0.12);
    }
    // Arkadan yükselen sıvalı salon: plasterler, yelpaze pencere, basık kalkan
    const sal = [4.4, 2.9, 0.2, 0.1];
    g.add(koy(IZ.kutu(sal[0], 2.3, sal[1], sivali, SIVA), sal[2], 2.4, sal[3]));
    silme(g, sal[2], 4.7, sal[3], sal[0], sal[1], 0.1, '#cfc8b8', DUZ);
    for (const yz of [-1, 1]) {
      const p = grupla(g, sal[2], 0, sal[3] + (yz * sal[1]) / 2, yz < 0 ? PI : 0), gri = '#c2bcae';
      for (const x of [-2.08, -1.28, 1.28, 2.08]) p.add(koy(IZ.kutu(0.2, 2.0, 0.08, gri, DUZ), x, 2.62, 0.02));
      p.add(koy(IZ.kutu(4.4, 0.14, 0.09, gri, DUZ), 0, 4.5, 0.02));
      for (const x of [-1.68, 1.68]) pencere(p, x, 3.1, 0.34, 0.75, { sove: gri, soveO: DUZ, dogra: '#efe6d2', kayit: 2, t: 0.05 });
      // Yelpaze pencere
      const yr = 0.86;
      p.add(koy(golgesiz(ag(new THREE.CircleGeometry(yr, 18, 0, PI), CAM, SICAK)), 0, 3.12, 0.03));
      p.add(koy(halka(yr + 0.05, 0.075, gri, DUZ, 18, PI), 0, 3.12, 0.03));
      p.add(koy(halka(yr * 0.5, 0.018, '#efe9da', DUZ, 12, PI), 0, 3.12, 0.045));
      for (let i = 1; i < 10; i++) { const c = (i * PI) / 10; p.add(uzuv([0, 3.12, 0.045], [Math.cos(c) * yr, 3.12 + Math.sin(c) * yr, 0.045], 0.013, 0.013, '#efe9da', DUZ)); }
      p.add(koy(IZ.kutu(2 * yr + 0.24, 0.08, 0.12, gri, DUZ), 0, 3.06, 0.04));
      p.add(koy(levha(new THREE.Shape([new THREE.Vector2(-2.35, 0), new THREE.Vector2(2.35, 0), new THREE.Vector2(0, 0.42)]), 0.08, sivali, SIVA), 0, 4.87, 0));
    }
    g.add(koy(IZ.besikCati(sal[0] + 0.4, 0.46, sal[1] + 0.3, '#a8a49a', DUZ), sal[2], 4.87, sal[3]));
    amblem(g, sal[2], 5.45, sal[3] - sal[1] / 2 + 0.1);
    // Sağda iki katlı kesme taş yönetim binası: düz saçak, ikili dikdörtgen pencereler
    g.add(koy(IZ.kutu(2.3, 3.5, 3.9, duvar, TAS), 4.45, 0, 0));
    koseTasi(g, 4.45, 0.1, 0, 2.3, 3.3, 3.9, tas);
    g.add(koy(IZ.kutu(2.38, 0.1, 3.98, tas, DUZ), 4.45, 1.78, 0));
    silme(g, 4.45, 3.5, 0, 2.3, 3.9, 0.12, tas, DUZ);
    g.add(koy(IZ.kutu(2.3, 0.1, 3.9, '#8f8a7d', DUZ), 4.45, 3.66, 0));
    for (const [x, z, r, xs] of [[4.45, -1.95, PI, [-0.7, 0, 0.7]], [4.45, 1.95, 0, [-0.7, 0, 0.7]], [5.6, 0, PI / 2, [-1.4, -0.7, 0, 0.7, 1.4]]]) {
      const p = grupla(g, x, 0, z, r);
      for (const u of xs) for (const y of [0.55, 2.15]) panjur(p, u, y, 0.36, 0.95, '#5a4136', '#f0e8d2');
    }
    for (const x of [-2.6, 2.2]) baca(g, x, 2.5, 1.2, 0.7);
    // Saat kulesi
    const k = grupla(g, -4.9, 0, -0.9);
    k.add(IZ.kutu(2.0, 0.4, 2.0, '#b9a67f', TAS));
    k.add(koy(IZ.kutu(1.72, 5.2, 1.72, duvar, TAS), 0, 0.4, 0));
    koseTasi(k, 0, 0.4, 0, 1.72, 5.2, 1.72, '#f4ead0');
    for (const y of [2.05, 3.7]) k.add(koy(IZ.kutu(1.84, 0.12, 1.84, tas, DUZ), 0, y, 0));
    silme(k, 0, 5.6, 0, 1.72, 1.72, 0.14, tas, DUZ, 0.34);
    for (let i = 0; i < 4; i++) {
      const p = grupla(k, 0, 0, 0, (i * PI) / 2), q = grupla(p, 0, 0, 0.86);
      pencere(q, 0, 0.95, 0.42, 0.85, { kemer: 'yuvarlak', sove: '#f4ead0' });
      pencere(q, 0, 2.5, 0.42, 0.95, { kemer: 'yuvarlak', sove: '#f4ead0' });
      // Saat yalnızca meydana bakan cephedeki kemerli nişte; öbür yüzlerde çan penceresi
      if (i === 2) {
        q.add(koy(cerceve(1.24, 1.3, 0.1, 0.12, '#f4ead0', DUZ, 'yuvarlak'), 0, 4.06, 0));
        saat(q, 0, 4.7, 0.0, 0.48);
      } else pencere(q, 0, 4.2, 0.5, 1.05, { kemer: 'yuvarlak', sove: '#f4ead0', soveO: DUZ, t: 0.1, kayit: 3 });
      q.add(koy(IZ.pahli(1.36, 0.1, 0.12, 0.03, '#f4ead0', DUZ), 0, 3.98, 0.04));
      // Kademeli çatının küçük tepe pencereleri
      p.add(koy(IZ.besikCati(0.36, 0.26, 0.5, '#8a3b2a', KIREMIT), 0, 6.22, 0.62));
      p.add(koy(IZ.kutu(0.28, 0.24, 0.48, duvar, DUZ), 0, 6.0, 0.6));
      p.add(koy(camYuzu(0.16, 0.18), 0, 6.02, 0.86));
    }
    kirmaCati(k, 0, 5.77, 0, 2.1, 1.35, 2.1, cati);
    k.add(koy(IZ.torna([[0.1, 0], [0.13, 0.08], [0.05, 0.2], [0.09, 0.32], [0.02, 0.45], [0.012, 1.1], [0, 1.1]], 9, '#c9a24a', DUZ), 0, 7.08, 0));
    k.add(koy(IZ.kutu(0.42, 0.03, 0.02, '#3a3a3a', DUZ), 0, 7.72, 0));
    kapi(grupla(k, 0, 0, 0.87, 0), 0, 0.1, 0.5, 0.75, '#5a3b2a');
    // Peronlar, raylar, tren
    g.add(koy(IZ.pahli(10.2, 0.28, 1.2, 0.03, '#d3cab3', PARKE), 1, 0, 2.62));
    g.add(koy(IZ.pahli(10.2, 0.28, 0.72, 0.03, '#d3cab3', PARKE), 1, 0, 5.2));
    g.add(koy(golgesiz(IZ.kutu(10.2, 0.02, 0.08, '#d8b85e', DUZ)), 1, 0.28, 3.1));
    g.add(koy(golgesiz(IZ.kutu(10.2, 0.02, 0.08, '#d8b85e', DUZ)), 1, 0.28, 4.94));
    ray(g, 1, 0, 4.0, 12);
    vagon(g, -2.05, 0.15, 4.0, 2.9, '#b04a3c', '#f1ede2', -1);
    vagon(g, 0.95, 0.15, 4.0, 2.9, '#f1ede2', '#b04a3c');
    vagon(g, 3.95, 0.15, 4.0, 2.9, '#f1ede2', '#b04a3c');
    peronCatisi(g, 1, 1.95, 3.9, 9.4, 3.3, 0.85, 5);
    for (const x of [-2.4, 0.2, 3.4]) bank(g, x, 0.28, 2.3);
    kisi(g, -1.1, 0.28, 2.75, '#4d6c8e');
    kisi(g, 1.7, 0.28, 2.7, '#9c5b7c');
    kisi(g, 4.6, 0.28, 2.8, '#c29a50');
    lamba(g, -2.6, 0.08, -2.7, 1.5);
    lamba(g, 2.0, 0.08, -2.95, 1.5);
    karaTren97(g, 3.62, 0.08, -2.5);
    agac(g, 5.7, -2.4, 0.85, '#688d55');
    cicekTarhi(g, -2.4, 0.08, -2.1, 1.8, 0.3, ['#b04a3c', '#ffffff']);
    return g;
  }

  // ---------- Folkart Towers ----------
  // Birbirinin eşi iki levha kule. Yandan bakınca gövdenin tamamı S çizer: ön yüz altta öne kabarır, yarı
  // boydan sonra dikleşir. Yan yüzde beyaz çerçeveli cam şerit, arkada yarı boy balkonlu blok, tepede ekran perdesi.
  function folkart() {
    const g = new THREE.Group();
    const beyaz = '#eceae4', camlar = ['#6f9cbd', '#7aa7c6', '#86b1ce', '#96bdd6'], koyu = '#5d7c92', derz = '#38546a';
    const CEPHE = { doku: 'duz', puruz: 0.35 };
    const OFIS = { isik: '#ffdf9a', guc: 1.0, doku: 'cam', puruz: 0.3 }, SERIT = { isik: '#ffffff', guc: 1.1, doku: 'duz' };
    const taban = 1.9, H = 18.8, w = 4.5, tepe = taban + H;
    const oran = (y) => (y - taban) / H;
    const kabarma = (t) => (t > -0.05 && t < 0.57 ? Math.pow(Math.sin((PI * (t + 0.05)) / 0.62), 2) : 0);
    const on = (y) => -1.0 - 1.15 * kabarma(oran(y));
    const arka = (y) => {
      const t = oran(y), k = t > 0.06 && t < 0.68 ? Math.pow(Math.sin((PI * (t - 0.06)) / 0.62), 2) : 0;
      return 0.8 - 1.0 * k + (t < 0.2 ? 1.3 * Math.pow(1 - t / 0.2, 2) : 0);
    };
    g.add(IZ.kutu(13.0, 0.08, 8.6, '#d4d0c2', PARKE));
    // Podyum: yatay beyaz bantlı otopark ve çarşı katları
    for (let i = 0; i < 4; i++) {
      const d = 6.5 - i * 0.35, y = 0.08 + i * 0.46;
      g.add(koy(IZ.kutu(12.1 - i * 0.12, 0.46, d - 0.3, '#3c4850', DUZ), 0, y, 0.2));
      g.add(koy(IZ.pahli(12.3 - i * 0.12, 0.25, d, 0.04, beyaz, DUZ), 0, y + 0.2, 0.2));
    }
    const orgu = camOrgusu();
    [[-4.15, 0.35], [4.15, 0]].forEach(([tx, tz], kn) => {
      const kule = grupla(g, tx, 0, tz), a = w / 2;
      const y = (t) => taban + t * H;
      // Koyu cam gövde; balkonlu bölümde ön yüz içeri çekilir
      kule.add(dilim(-a + 0.06, a - 0.06, (h) => on(h) + (oran(h) < 0.19 ? 0.3 : 0.03), (h) => arka(h) - 0.06, 0.08, tepe, 46, koyu, DUZ));
      // Ön yüz camları
      const n = 44, kol = 15, ic = a - 0.2, pw = (2 * ic) / kol;
      for (let i = 0; i < n; i++) {
        const t1 = i / n, t2 = (i + 1) / n, y1 = y(t1) + 0.025, y2 = y(t2) - 0.02, alt = t1 < 0.185, z = alt ? 0.27 : -0.01;
        for (let k = 0; k < kol; k++) {
          const x1 = -ic + k * pw + 0.012, x2 = x1 + pw - 0.024, r = rast(i * 17.3 + k * 5.1 + kn * 700), yanik = rast(i * 3.1 + Math.floor(k / 3) * 9.7 + kn * 90) < 0.2;
          const ton = Math.min(3, Math.floor((0.25 + 0.45 * t1 + r * 0.35) * 4));
          orgu.dortgen([tx + x2, y1, tz + on(y1) + z], [tx + x1, y1, tz + on(y1) + z], [tx + x1, y2, tz + on(y2) + z], [tx + x2, y2, tz + on(y2) + z], camlar[ton], yanik ? OFIS : CEPHE);
        }
      }
      // Balkon ızgarası
      for (let i = 0; i < 9; i++) { const h = y(i / n); kule.add(koy(IZ.kutu(2 * a - 0.2, 0.1, 0.26, beyaz, DUZ), 0, h, on(h) + 0.16)); }
      for (let k = 1; k < 8; k++) kule.add(dilim(-ic + k * 0.5125 - 0.025, -ic + k * 0.5125 + 0.025, (h) => on(h) + 0.05, (h) => on(h) + 0.3, taban, y(0.19), 6, beyaz));
      // Kabaran camın üstündeki beyaz kaburgalar ve üç yatay kuşak
      for (let k = 1; k < 5; k++) kule.add(dilim(-a + k * w / 5 - 0.05, -a + k * w / 5 + 0.05, (h) => on(h) - 0.1, (h) => on(h) + 0.05, y(0.18), y(0.475), 14, beyaz));
      for (const [t, k] of [[0.19, 0.12], [0.415, 0.09], [0.475, 0.09], [0.5, 0.09]]) kule.add(koy(IZ.kutu(w + 0.08, k, 0.22, beyaz, DUZ), 0, y(t), on(y(t)) + 0.0));
      // Yan şeritlerin beyaz çerçevesi, iki yüzde de zemine dek iner
      for (const s of [-1, 1]) {
        const x1 = s > 0 ? a - 0.16 : -a - 0.04, x2 = x1 + 0.2;
        kule.add(dilim(x1, x2, (h) => on(h) - 0.08, (h) => on(h) + 0.24, 0.08, tepe, 40, beyaz));
        kule.add(dilim(x1, x2, (h) => arka(h) - 0.2, (h) => arka(h) + 0.04, 0.08, tepe, 40, beyaz));
        for (let i = 0; i < 17; i++) {
          const h = 1.1 + i * 1.16, e = i % 2 ? 0.34 : -0.1;
          kule.add(uzuv([s * (a - 0.03), h, on(h) + 0.16], [s * (a - 0.03), h + e, arka(h + e) - 0.1], 0.04, 0.04, beyaz, DUZ));
        }
        for (let i = 0; i < 20; i++) {
          const h1 = 0.4 + i * 1.0, h2 = h1 + 1.0;
          kule.add(golgesiz(uzuv([s * (a + 0.05), h1, on(h1) + 0.08], [s * (a + 0.05), h2, on(h2) + 0.08], 0.022, 0.022, '#ffffff', SERIT)));
        }
      }
      // Arkadaki yarı boy blok: kat kat balkon tablaları
      kule.add(koy(IZ.kutu(w - 0.7, H * 0.45, 2.1, koyu, DUZ), 0, taban, 0.75));
      for (let i = 0; i <= 19; i++) kule.add(koy(IZ.kutu(w - 0.35, 0.2, 2.35, beyaz, DUZ), 0, taban + i * H * 0.0237, 0.8));
      for (const x of [-1.3, 0, 1.3]) kule.add(koy(IZ.kutu(0.16, H * 0.45, 0.12, beyaz, DUZ), x, taban, 1.96));
      // Üst bölümün arka yüzü: beyaz çekirdek ve pencere kuşakları
      kule.add(koy(IZ.kutu(w - 0.36, tepe + 1.35 - y(0.66), 0.62, beyaz, DUZ), 0, y(0.66), 0.56));
      for (let i = 0; i < 15; i++) for (const x of [-1.45, -0.5, 0.5, 1.45]) orgu.pano([tx, 0, tz], 0, 0, x, y(0.68) + i * 0.41, 0.885, 0.72, 0.27, camlar[i % 3], rast(i * 7 + x * 3 + kn) < 0.25 ? OFIS : CEPHE);
      // Tepe: ad kuşağı, arkasında çerçeveli ekran perdesi
      kule.add(koy(IZ.kutu(w + 0.1, 0.52, 0.34, '#dfe3e4', DUZ), 0, tepe, -0.94));
      yazi(grupla(kule, 0, 0, -1.12, PI), 'FOLKART', -0.93, tepe + 0.1, 0, 0.31, '#2f5f8f', SERIT);
      yazi(grupla(kule, 0, 0, -1.12, PI), 'TOWERS', 1.12, tepe + 0.1, 0, 0.27, '#5f7f9c', SERIT);
      kule.add(koy(IZ.kutu(w - 0.5, 2.7, 0.2, '#2b3640', DUZ), 0, tepe, -0.45));
      for (const s of [-1, 1]) kule.add(koy(IZ.kutu(0.3, 2.8, 0.34, beyaz, DUZ), s * (a - 0.4), tepe, -0.45));
      for (let k = 1; k < 6; k++) kule.add(koy(IZ.kutu(0.07, 2.72, 0.3, '#c9cdd0', DUZ), -a + 0.55 + k * 0.567, tepe, -0.45));
      for (let i = 1; i < 11; i++) kule.add(koy(golgesiz(IZ.kutu(w - 0.9, 0.03, 0.24, '#5d6b76', DUZ)), 0, tepe + 0.4 + i * 0.21, -0.45));
      kule.add(koy(golgesiz(IZ.kutu(1.06, 1.9, 0.02, '#7a93ad', { isik: '#8fb4e8', guc: 0.9, doku: 'duz' })), kn ? 1.13 : -1.13, tepe + 0.62, -0.59));
      kule.add(koy(IZ.kutu(w - 1.0, 0.7, 0.75, '#aeb4b6', DUZ), 0, tepe, 0.0));
      for (const s of [-1, 1]) kule.add(koy(IZ.kure(0.07, '#ff5a4a', IKAZ), s * (a - 0.4), tepe + 2.86, -0.45));
    });
    orgu.bitir(g);
    // İki kule arasındaki podyum bahçesi
    g.add(koy(IZ.pahli(3.2, 0.1, 4.2, 0.04, '#7f9f62', CIM), 0, taban, 0.3));
    for (const [x, z] of [[-1.0, -1.2], [0.9, -0.3], [-0.8, 0.9], [1.0, 1.7]]) cali(g, x, taban + 0.08, z, 0.32);
    // Giriş: cam lobi, saçak, palmiyeler, araçlar
    g.add(koy(IZ.pahli(3.0, 0.1, 0.9, 0.04, beyaz, DUZ), 0, 1.0, -3.4));
    const lobi = grupla(g, 0, 0.08, -3.02, PI);
    lobi.add(IZ.kutu(2.6, 0.9, 0.1, derz, DUZ));
    for (let i = 0; i < 5; i++) lobi.add(koy(camYuzu(0.44, 0.8, '', OFIS, '#8fb0c2'), -1.0 + i * 0.5, 0.04, 0.07));
    for (const x of [-1.3, 1.3]) g.add(koy(IZ.silindir(0.04, 0.05, 0.95, 8, '#8f9ba3', DUZ), x, 0.08, -3.7));
    for (const x of [-5.6, -3.6, 3.6, 5.6]) palmiye(g, x, 0.08, -3.75, 0.8);
    ['#8d3f38', '#f2f2ee', '#3f4a56'].forEach((r, i) => araba(g, -1.2 + i * 1.2, -4.05, r, 0));
    // Kabaran cephe güneye, İzmir merkezine bakar
    const donuk = new THREE.Group();
    donuk.add(koy(g, 0, 0, 0, PI));
    return donuk;
  }

  // ---------- Mistral İzmir ----------
  // Ofis kulesi: yüzleri yukarı doğru gezinen kırıklarla bölünen, tepede daralan camgöbeği cam gövde.
  // Konut kulesi: sık beyaz kat bantları hafifçe kayarak kıvrılır, tepesi eğik kafes taçtır.
  function mistral() {
    const g = new THREE.Group();
    const beyaz = '#e8eaea', camlar = ['#4f8d92', '#5f9da2', '#72adb1', '#8abfc1'];
    const CEPHE = { doku: 'duz', puruz: 0.35 };
    const OFIS = { isik: '#f4e6b8', guc: 0.8, doku: 'cam', puruz: 0.3 }, MAVI = { isik: '#4f8fff', guc: 1.5, doku: 'duz' };
    g.add(IZ.kutu(10.6, 0.1, 7.8, '#d4d0c2', PARKE));
    // Çarşı podyumu: uzun beyaz saçaklı, koyu camlı alçak kütle, çatısı bahçe
    g.add(koy(IZ.kutu(9.7, 1.0, 6.3, '#33434c', DUZ), 0, 0.1, 0.4));
    g.add(koy(IZ.pahli(10.3, 0.16, 6.9, 0.04, beyaz, DUZ), 0, 1.06, 0.4));
    g.add(koy(IZ.kutu(9.7, 0.06, 6.3, '#7f9a72', CIM), 0, 1.2, 0.4));
    for (const [cx, cz, ry, en] of [[0, -2.75, PI, 9.6], [0, 3.55, 0, 9.6], [4.85, 0.4, PI / 2, 6.2], [-4.85, 0.4, -PI / 2, 6.2]]) {
      const p = grupla(g, cx, 0.1, cz, ry), n = Math.round(en / 0.62);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * (en / n);
        p.add(koy(camYuzu(en / n - 0.08, 0.82, '', SICAK), x, 0.06, 0.025));
        p.add(koy(IZ.kutu(0.05, 0.95, 0.1, beyaz, DUZ), x + en / n / 2, 0, 0.04));
      }
    }
    const orgu = camOrgusu(), y0 = 1.2, ox = -2.65, oz = 0.45, n = 40, H = 20.6;
    // Ofis kulesinin y oranındaki kesiti: yüz başına bir köşe ve gezinen iki kırık
    const kesit = (t) => {
      const a = 1.78 - 0.36 * t + 0.07 * Math.sin(t * PI * 3), don = 0.09 * Math.sin(t * PI * 2.2), nk = [];
      for (let f = 0; f < 4; f++) {
        const q = don + (f * PI) / 2, C = Math.cos(q), S = Math.sin(q), k = 0.24 * Math.sin(t * PI * 2.6 + f * 1.3);
        for (const [u, d] of [[-0.97, 0], [-0.34 + k, 0.13 * Math.sin(t * PI * 2.3 + f)], [0.36 + k, -0.17 + 0.1 * Math.cos(t * PI * 2.9 + f)]]) {
          const px = u * a, pz = a * 0.97 + d;
          nk.push([ox + px * C + pz * S, oz - px * S + pz * C]);
        }
      }
      return nk;
    };
    const ara = (a, b, u) => a + (b - a) * u, N = 12;
    const sirt = (y1, y2, A, B, ic, renk, o) => {
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, c = (q) => [ara(ox, q[0], ic), ara(oz, q[1], ic)], p = c(A[i]), r = c(A[j]), s = c(B[j]), u = c(B[i]);
        orgu.dortgen([p[0], y1(i), p[1]], [r[0], y1(j), r[1]], [s[0], y2(j), s[1]], [u[0], y2(i), u[1]], renk, o);
      }
    };
    for (let i = 0; i < n; i++) {
      const A = kesit(i / n), B = kesit((i + 1) / n), h1 = y0 + (i * H) / n, h2 = y0 + ((i + 1) * H) / n;
      sirt(() => h1, () => h2, A, B, 0.985, '#356468', DUZ);
      for (let s = 0; s < N; s++) for (let k = 0; k < 3; k++) {
        const j = (s + 1) % N, u1 = k / 3 + 0.015, u2 = (k + 1) / 3 - 0.015, P = (R, u) => [ara(R[s][0], R[j][0], u), ara(R[s][1], R[j][1], u)];
        const p = P(A, u1), r = P(A, u2), q = P(B, u2), v = P(B, u1), ras = rast(i * 11.3 + s * 7.9 + k);
        const ton = Math.min(3, Math.floor(((s % 3) * 0.28 + ras * 0.35 + 0.12 * Math.sin(i * 0.4 + s)) * 4)), yanik = rast(i * 5.7 + s * 3.3) < 0.22;
        orgu.dortgen([p[0], h1 + 0.03, p[1]], [r[0], h1 + 0.03, r[1]], [q[0], h2 - 0.02, q[1]], [v[0], h2 - 0.02, v[1]], camlar[Math.max(0, ton)], yanik ? OFIS : CEPHE);
      }
    }
    // Çatıyı aşan açık renkli cam taç: üst kenarı kırık çizgidir
    const son = kesit(1), tac = (i) => y0 + H + 0.55 + 0.5 * Math.max(0, Math.sin(i * 0.72 + 0.4)), taban = () => y0 + H;
    sirt(taban, tac, son, son, 1, '#a9c8ca', CEPHE);
    const tersten = son.slice().reverse();
    sirt(taban, (i) => tac(N - 1 - i), tersten, tersten, 0.985, '#8fb0b3', CEPHE);
    for (let i = 0; i < N; i++) g.add(uzuv([son[i][0], y0 + H, son[i][1]], [son[i][0], tac(i), son[i][1]], 0.025, 0.025, '#c5d6d6', DUZ));
    g.add(koy(IZ.kutu(2.4, 0.06, 2.4, '#59656a', DUZ), ox, y0 + H, oz));
    g.add(koy(IZ.kutu(1.3, 0.55, 1.2, '#7d888c', DUZ), ox, y0 + H, oz));
    g.add(koy(IZ.silindir(0.015, 0.03, 0.9, 5, '#6d747a', DUZ), ox + 0.5, y0 + H + 0.5, oz));
    g.add(koy(IZ.kure(0.07, '#ff5a4a', IKAZ), ox + 0.5, y0 + H + 1.42, oz));
    const ad = grupla(g, ox, y0 + H - 0.55, oz - 1.62, PI);
    ad.add(koy(halka(0.22, 0.045, '#dfe9f5', MAVI, 16), -0.95, 0.42, 0));
    yazi(ad, 'MISTRAL', 0.28, 0.3, 0, 0.25, '#e8f1ff', MAVI);
    // Konut kulesi
    const kx = 2.75, kz = 0.35, n2 = 30, kh = 0.47, konut = grupla(g, kx, y0, kz);
    const durus = (t) => ({ x: 0.2 * Math.sin(t * PI * 2 - 0.6), z: 0.14 * Math.sin(t * PI * 1.7 + 1), a: 0.13 * Math.sin(t * PI * 2.1) });
    for (let i = 0; i < n2; i++) {
      const s = durus(i / n2), y = i * kh, en = 3.0 + 0.14 * Math.sin((i / n2) * PI);
      konut.add(koy(IZ.kutu(2.5, kh, 2.3, '#3b474e', DUZ), s.x, y, s.z, s.a));
      katCami(orgu, { m: [kx + s.x, y0, kz + s.z], ry: s.a, w: 2.5, d: 2.3, y, h: kh - 0.1, kolW: 6, kolD: 5, renkler: ['#566a73', '#667b84', '#788d95'], isik: 0.3, sicak: SICAK, tohum: i * 7 + 900 });
      konut.add(koy(IZ.pahli(en, 0.1, en - 0.2, 0.05, beyaz, DUZ), s.x, y + kh - 0.1, s.z, s.a));
      if (i) konut.add(koy(IZ.kutu(en - 0.1, 0.1, en - 0.3, '#b9c3c6', DUZ), s.x, y, s.z, s.a));
    }
    const s2 = durus(1), ku = grupla(konut, s2.x, n2 * kh, s2.z, s2.a);
    ku.add(IZ.kutu(1.7, 0.55, 1.5, '#8fa0a8', DUZ));
    const egim = (x) => 1.25 - x * 0.24;
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 8; i++) {
        const x = -1.42 + i * 0.355;
        ku.add(koy(IZ.kutu(0.04, egim(x), 0.04, beyaz, DUZ), x, 0, s * 1.32));
        if (i < 8) ku.add(uzuv([x, 0, s * 1.32], [x + 0.355, egim(x + 0.355), s * 1.32], 0.015, 0.015, beyaz, DUZ));
        if (i < 8) ku.add(koy(IZ.kutu(0.04, egim(s * 1.42), 0.04, beyaz, DUZ), s * 1.42, 0, -1.32 + i * 0.33));
      }
      ku.add(uzuv([-1.46, egim(-1.46), s * 1.32], [1.46, egim(1.46), s * 1.32], 0.05, 0.05, beyaz, DUZ));
      ku.add(koy(IZ.kutu(0.09, 0.09, 2.7, beyaz, DUZ), s * 1.42, egim(s * 1.42), 0));
      ku.add(uzuv([-1.42, 0.6, s * 1.33], [1.42, 0.52, s * 1.33], 0.02, 0.02, beyaz, DUZ));
    }
    for (let i = 1; i < 8; i++) { const x = -1.42 + i * 0.355; ku.add(koy(golgesiz(IZ.kutu(0.035, 0.035, 2.64, beyaz, DUZ)), x, egim(x), 0)); }
    orgu.bitir(g);
    // Çatı bahçesi ve giriş meydanı
    for (const [x, z] of [[0.2, -1.8], [0.3, 2.7], [4.3, 2.8], [-4.4, 3.0], [0.1, 0.4]]) cali(g, x, 1.24, z, 0.26);
    yazi(grupla(g, 0.1, 0, -3.1, PI), 'MISTRAL', 0, 1.24, 0, 0.24, '#e8f1ff', MAVI);
    for (const x of [-4.6, -3.0, 1.2, 3.0, 4.6]) palmiye(g, x, 0.1, -3.45, 0.8);
    kisi(g, -1.4, 0.1, -3.4, '#9c5b7c');
    kisi(g, 1.9, 0.1, -3.4, '#c29a50');
    return g;
  }

  // ---------- Ege Perla ----------
  // Farklı yükseklikte iki kule; alışveriş bölümünün çatısı iki ucundan yürünerek çıkılan yeşil bir yamaçtır.
  function egePerla() {
    const g = new THREE.Group();
    const bronz = '#8a6f55', orgu = camOrgusu();
    g.add(IZ.kutu(10.8, 0.1, 7.6, '#d4d0c2', PARKE));
    // Çarşı kütlesi ve kavisli yeşil çatı
    g.add(koy(IZ.kutu(9.8, 0.6, 5.6, '#e3ded2', { doku: 'beton' }), 0, 0.1, 0.4));
    const yamac = (x) => 0.7 + 1.1 * Math.cos((x / 4.9) * PI / 2);
    const s = new THREE.Shape();
    s.moveTo(-4.9, 0.7);
    for (let i = 0; i <= 20; i++) s.lineTo(-4.9 + i * 0.49, Math.max(0.72, yamac(-4.9 + i * 0.49)));
    s.lineTo(4.9, 0.7);
    s.closePath();
    const yesil = new THREE.ExtrudeGeometry(s, { depth: 5.6, bevelEnabled: false }).translate(0, 0, -2.4);
    g.add(ag(yesil, '#7f9f62', CIM));
    for (const yz of [-1, 1]) {
      const p = grupla(g, 0, 0, 0.4 + yz * 2.8, yz < 0 ? PI : 0);
      // Çatı kenarını izleyen beyaz korniş ve altındaki uzun vitrin
      const kn = [];
      for (let i = 0; i <= 14; i++) kn.push([-4.9 + i * 0.7, Math.max(0.74, yamac(-4.9 + i * 0.7)), 0.05]);
      p.add(IZ.boru(kn, 0.07, '#f2efe6', DUZ));
      for (let i = 0; i < 16; i++) {
        const x = -4.5 + i * 0.6, h = Math.max(0.45, yamac(x) - 0.35);
        p.add(koy(camYuzu(0.52, h), x, 0.16, 0.025));
        p.add(koy(IZ.kutu(0.05, h, 0.1, bronz, DUZ), x + 0.3, 0.16, 0.04));
        if (h > 0.9) p.add(koy(IZ.kutu(0.55, 0.08, 0.06, '#f2efe6', DUZ), x, 0.72, 0.035));
      }
    }
    // Çatı parkı: kıvrılan patika, çalılar, gezenler
    for (let i = 0; i < 17; i++) {
      const x = -4.4 + i * 0.55, b = golgesiz(IZ.kutu(0.6, 0.03, 0.42, '#e6dcc2', PARKE));
      b.rotation.z = Math.atan((yamac(x + 0.1) - yamac(x - 0.1)) / 0.2);
      g.add(koy(b, x, yamac(x), -1.35 + Math.sin(x * 0.9) * 0.45));
    }
    for (const [x, z, r] of [[-3.9, 2.6, 0.26], [-3.6, -0.4, 0.3], [-0.2, 2.6, 0.34], [0.2, 0.6, 0.3], [0.5, -2.0, 0.28], [4.2, 1.6, 0.26], [3.8, 2.6, 0.3], [-1.8, -2.0, 0.26], [4.1, -0.6, 0.24]]) cali(g, x, yamac(x) - 0.03, z, r, x > 0 ? '#577f47' : '#67904f');
    kisi(g, -3.0, yamac(-3.0), -1.6, '#9c5b7c');
    kisi(g, 0.4, yamac(0.4), -1.2, '#4d6c8e');
    // Uzun kule: kiremit rengi düşey ayaklar, derin pencere ızgarası, tepede açık loca
    const kizil = '#c39d8a', hx = -2.3, hz = 0.9, hw = 2.9, hd = 2.2, HT = 19.4, taban = 1.0;
    const uzun = grupla(g, hx, 0, hz), n = 34, kh = (HT - taban - 1.1) / n;
    uzun.add(koy(IZ.kutu(hw - 0.3, HT - 1.3, hd - 0.3, '#2c3136', DUZ), 0, 0.1, 0));
    for (let i = 0; i <= n; i++) uzun.add(koy(IZ.kutu(hw, i % 2 ? 0.1 : 0.15, hd, kizil, SIVA), 0, taban + i * kh, 0));
    const ayak = (en, kac, yon) => {
      for (let k = 0; k <= kac; k++) for (const s of [-1, 1]) {
        const u = -en / 2 + 0.09 + (k * (en - 0.18)) / kac;
        uzun.add(yon ? koy(IZ.kutu(0.18, HT - 0.3, 0.13, kizil, SIVA), s * (hw / 2 + 0.0), 0.1, u) : koy(IZ.kutu(0.13, HT - 0.3, 0.18, kizil, SIVA), u, 0.1, s * (hd / 2 + 0.0)));
      }
    };
    ayak(hw, 7, false);
    ayak(hd, 5, true);
    for (let i = 0; i < n; i++) {
      katCami(orgu, { m: [hx, 0, hz], w: hw - 0.3, d: hd - 0.3, y: taban + i * kh + 0.12, h: kh - 0.1, kolW: 7, kolD: 5, renkler: ['#46535b', '#54636c', '#64747d'], isik: 0.3, sicak: SICAK, tohum: i * 11 + 1 });
      // Yan yüzlerde açıklıklar almaşık kapanır
      for (const s of [1, 3]) for (let k = 0; k < 5; k++) if ((k + i + s) % 3 === 0) orgu.pano([hx, 0, hz], 0, s, -hd / 2 + 0.292 + k * 0.404, taban + i * kh + 0.1, hw / 2 - 0.02, 0.2, kh, '#b48f7d', SIVA);
    }
    uzun.add(koy(IZ.kutu(hw + 0.16, 0.28, 0.16, kizil, SIVA), 0, HT - 0.28, -hd / 2));
    uzun.add(koy(IZ.kutu(hw + 0.16, 0.28, 0.16, kizil, SIVA), 0, HT - 0.28, hd / 2));
    for (const s of [-1, 1]) uzun.add(koy(IZ.kutu(0.16, 0.28, hd + 0.16, kizil, SIVA), s * hw / 2, HT - 0.28, 0));
    uzun.add(koy(IZ.kutu(1.3, 0.8, 1.0, '#6f7478', METAL), 0, HT - 1.2, 0));
    uzun.add(koy(IZ.kure(0.07, '#ff5a4a', IKAZ), 0, HT - 0.3, 0));
    // Kısa kule: farklı boyda beyaz beton perdeler, aralarında yatay güneş kırıcılı katlar
    const beton = '#d6d6d0', B = { doku: 'beton' }, kx = 2.7, kz = 0.3, kisa = grupla(g, kx, 0, kz);
    [[-0.98, 0.92, 11.9, 1.9], [0.0, 1.04, 13.4, 2.5], [0.98, 0.92, 12.6, 2.1]].forEach(([x, w, h, d], b) => {
      kisa.add(koy(IZ.kutu(w - 0.06, h - 0.1, d - 0.26, '#3a444b', DUZ), x, 0.1, 0));
      const m = Math.floor((h - 1.2) / 0.4);
      for (let i = 0; i < m; i++) {
        const y = 1.1 + i * 0.4;
        kisa.add(koy(IZ.kutu(w - 0.02, 0.11, d, beton, DUZ), x, y, 0));
        kisa.add(koy(golgesiz(IZ.kutu(w - 0.04, 0.035, d - 0.04, '#b4b7b4', DUZ)), x, y + 0.2, 0));
        for (const yuz of [0, 2]) for (let k = 0; k < 3; k++) orgu.pano([kx, 0, kz], 0, yuz, (yuz ? -x : x) + (k - 1) * (w / 3 - 0.02), y + 0.11, (d - 0.26) / 2 + 0.02, w / 3 - 0.06, 0.28, ['#4b5a62', '#5a6a72', '#6a7a82'][(i + k) % 3], rast(i * 5 + k * 3 + b * 70 + yuz) < 0.3 ? SICAK : KARANLIK);
      }
      kisa.add(koy(IZ.kutu(w - 0.02, 0.2, d, beton, B), x, h - 0.1, 0));
    });
    for (const [x, h, d] of [[-1.46, 12.3, 2.1], [-0.5, 13.9, 2.75], [0.52, 14.3, 2.75], [1.46, 13.0, 2.3]]) {
      kisa.add(koy(IZ.kutu(0.14, h - 0.35, d, beton, B), x, 0.1, 0));
      // Perdelerin tepesi eğik kesilir
      const uc = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(d / 2, 0.55)]);
      kisa.add(koy(levha(uc, 0.14, beton, B), x - 0.07, h - 0.26, 0, PI / 2));
    }
    // Dereye bakan sağır yan yüz: kademeli beton levha
    kisa.add(koy(IZ.kutu(0.12, 11.3, 1.3, beton, B), -1.57, 0.1, -0.2));
    kisa.add(koy(IZ.kure(0.07, '#ff5a4a', IKAZ), 0.52, 14.6, -1.3));
    orgu.bitir(g);
    for (const x of [-4.6, -1.6, 1.6, 4.6]) palmiye(g, x, 0.1, -3.2, 0.85);
    g.add(koy(IZ.pahli(2.4, 0.1, 0.8, 0.04, '#f2f5f7', DUZ), 0, 0.86, -2.8));
    yazi(grupla(g, 0, 0, -3.2, PI), 'EGE PERLA', 0, 0.98, 0, 0.2, bronz, DUZ);
    for (const x of [-1.0, 1.0]) g.add(koy(IZ.silindir(0.035, 0.045, 0.76, 8, '#8f9ba3', DUZ), x, 0.1, -3.05));
    kisi(g, 0.5, 0.1, -3.4, '#467b70');
    kisi(g, -0.7, 0.1, -3.3, '#b04a3c');
    return g;
  }

  // ---------- Basmane Garı ----------
  function basmaneGari() {
    const g = new THREE.Group();
    const duvar = '#dfbd80', beyaz = '#ece7da', pan = '#3d5449', cati = '#b0603f';
    g.add(koy(IZ.kutu(12.4, 0.15, 8.4, '#d6cfc0', PARKE), 0, 0, 1.2));
    // İki katlı, uzun, sarı sıvalı kütle: altta kemerli açıklıklar, üstte basık kemerli yeşil panjurlu pencereler
    const W = 11.6, D = 3.2, H = 3.1, yan = 0.15;
    g.add(koy(IZ.kutu(W + 0.08, 0.35, D + 0.08, '#cfc6b2', TAS), 0, yan, 0));
    g.add(koy(IZ.kutu(W, H, D, duvar, SIVA), 0, yan, 0));
    g.add(koy(IZ.kutu(W + 0.12, 0.1, D + 0.12, beyaz, DUZ), 0, 1.72, 0));
    silme(g, 0, yan + H, 0, W, D, 0.12, beyaz, DUZ);
    koseTasi(g, 0, yan, 0, W, H, D, beyaz);
    kirmaCati(g, 0, yan + H + 0.17, 0, W + 0.4, 0.6, D + 0.4, cati);
    // Orta bölüm hafif öne çıkar, üçüncü katı ve dik kırma çatısıyla yükselir
    g.add(koy(IZ.kutu(3.2, H, D + 0.3, duvar, SIVA), 0, yan, 0));
    g.add(koy(IZ.kutu(3.28, 0.1, D + 0.4, beyaz, DUZ), 0, 1.72, 0));
    silme(g, 0, yan + H, 0, 3.2, D + 0.3, 0.12, beyaz, DUZ);
    g.add(koy(IZ.kutu(2.7, 1.25, 2.7, duvar, SIVA), 0, yan + H + 0.15, 0));
    silme(g, 0, 4.62, 0, 2.7, 2.7, 0.14, beyaz, DUZ);
    kirmaCati(g, 0, 4.79, 0, 3.1, 1.25, 3.1, cati);
    g.add(koy(IZ.kutu(0.7, 0.12, 0.5, '#8d8d86', DUZ), 0, 5.92, 0));
    amblem(g, 0, 6.1, 0);
    for (const yz of [-1, 1]) {
      const p = grupla(g, 0, 0, (yz * D) / 2, yz < 0 ? PI : 0), o = grupla(p, 0, 0, 0.15);
      for (const s of [-1, 1]) {
        for (const x of [2.1, 2.75, 3.4, 4.35, 5.2]) panjur(p, s * x, 2.05, 0.36, 0.86, pan, beyaz, x < 3.5 ? '' : 'yuvarlak');
        for (const x of [2.1, 2.75, 3.4]) {
          if (yz > 0) panjur(p, s * x, 0.6, 0.4, 0.9, pan, beyaz);
          else if (x === 2.75) kapi(p, s * x, 0.2, 0.44, 1.25, pan, { kemer: 'yuvarlak', sove: beyaz });
          else pencere(p, s * x, 0.6, 0.36, 0.86, { kemer: 'yuvarlak', sove: beyaz, soveO: DUZ, dogra: beyaz });
        }
        if (yz < 0) for (const x of [4.35, 5.2]) panjur(p, s * x, 0.6, 0.38, 0.9, pan, beyaz);
        // Ortanın iki yanındaki basık üçgen alınlıklar
        p.add(koy(levha(new THREE.Shape([new THREE.Vector2(-1.05, 0), new THREE.Vector2(1.05, 0), new THREE.Vector2(0, 0.5)]), 0.12, duvar, SIVA), s * 2.75, yan + H + 0.17, 0.05));
        for (const e of [-1, 1]) p.add(uzuv([s * 2.75 + e * 1.12, yan + H + 0.17, 0.16], [s * 2.75, yan + H + 0.7, 0.16], 0.055, 0.055, beyaz, DUZ));
        p.add(koy(halka(0.12, 0.03, beyaz, DUZ, 12), s * 2.75, yan + H + 0.36, 0.18));
        for (const x of [1.72, 3.78]) p.add(koy(IZ.kutu(0.14, H, 0.07, beyaz, DUZ), s * x, yan, 0.02));
      }
      for (const x of [-1.14, -0.38, 0.38, 1.14]) panjur(o, x, 2.0, 0.38, 0.92, pan, beyaz, 'yuvarlak');
      for (const x of yz < 0 ? [-1.05, 0, 1.05] : [0]) kapi(o, x, 0.2, x ? 0.5 : 0.62, x ? 1.25 : 1.36, pan, { kemer: 'yuvarlak', sove: beyaz, camli: true });
      for (const x of [-0.85, -0.29, 0.29, 0.85]) panjur(grupla(g, 0, 0, yz * 1.35, yz < 0 ? PI : 0), x, 3.72, 0.32, 0.68, pan, beyaz, 'yuvarlak');
      yazi(o, 'BASMANE GAR', 0, 2.98, 0.04, 0.22, '#f4f2ea', KADRAN);
    }
    for (const s of [-1, 1]) {
      const q = grupla(g, (s * W) / 2, 0, 0, (s * PI) / 2);
      for (const x of [-0.95, 0, 0.95]) for (const y of [0.6, 2.05]) panjur(q, x, y, 0.4, 0.9, pan, beyaz);
      for (const x of [-0.7, 0.7]) panjur(grupla(g, s * 1.35, 0, 0, (s * PI) / 2), x, 3.72, 0.36, 0.68, pan, beyaz, 'yuvarlak');
      baca(g, s * 4.6, 3.5, 0.4, 0.55, '#c9a06a');
    }
    // Peron, çelik makaslı saçak, raylar ve tren
    g.add(koy(IZ.pahli(10.8, 0.24, 1.55, 0.03, '#d3cab3', PARKE), 0, 0.15, 2.85));
    g.add(koy(golgesiz(IZ.kutu(10.8, 0.02, 0.08, '#d8b85e', DUZ)), 0, 0.39, 3.5));
    const celik = '#4f6a5c';
    for (let x = -4.8; x <= 4.81; x += 1.6) {
      g.add(koy(IZ.torna([[0.12, 0], [0.12, 0.16], [0.06, 0.26], [0.05, 1.5], [0.11, 1.66], [0.11, 1.74]], 8, celik, DUZ), x, 0.39, 3.2));
      g.add(uzuv([x, 2.14, 1.75], [x, 2.14, 3.75], 0.035, 0.035, celik, DUZ));
      g.add(uzuv([x, 2.62, 1.75], [x, 2.24, 3.75], 0.035, 0.035, celik, DUZ));
      for (let k = 0; k < 4; k++) g.add(uzuv([x, 2.14, 1.9 + k * 0.48], [x, 2.58 - k * 0.09, 2.14 + k * 0.48], 0.018, 0.018, celik, DUZ));
      for (const s of [-1, 1]) g.add(uzuv([x, 1.75, 3.2], [x + s * 0.42, 2.14, 3.2], 0.022, 0.022, celik, DUZ));
    }
    const sacak = IZ.kutu(10.4, 0.06, 2.1, '#a9b4b8', METAL);
    sacak.rotation.x = 0.19;
    g.add(koy(sacak, 0, 2.47, 2.77));
    for (let i = 0; i <= 22; i++) g.add(koy(IZ.koni(0.09, 0.13, 4, celik, DUZ).rotateX(PI), -5.17 + i * 0.47, 2.24, 3.8));
    g.add(koy(IZ.kutu(10.4, 0.1, 0.04, celik, DUZ), 0, 2.22, 3.8));
    ray(g, 0, 0.15, 4.4, 12.4);
    vagon(g, -3.0, 0.3, 4.4, 2.75, '#2f6fa8', '#f1ede2', -1);
    vagon(g, -0.1, 0.3, 4.4, 2.75, '#f1ede2', '#2f6fa8');
    vagon(g, 2.8, 0.3, 4.4, 2.75, '#f1ede2', '#2f6fa8');
    bank(g, -2, 0.39, 2.5);
    bank(g, 2, 0.39, 2.5);
    kisi(g, 0.3, 0.39, 3.0, '#4d6c8e');
    kisi(g, -3.2, 0.39, 2.8, '#9c5b7c');
    kisi(g, 3.5, 0.39, 2.9, '#c29a50');
    // Gar önü
    lamba(g, -3.2, 0.15, -2.7, 1.5);
    lamba(g, 3.2, 0.15, -2.7, 1.5);
    araba(g, -4.75, -2.6, '#f0b429', 0);
    araba(g, -3.9, -2.6, '#f0b429', 0);
    agac(g, 5.55, -2.35, 0.85, '#688d55');
    agac(g, 4.4, -2.4, 0.75);
    cicekTarhi(g, -3.9, 0.15, -1.85, 2.6, 0.26, ['#b04a3c', '#ffffff']);
    cicekTarhi(g, 3.9, 0.15, -1.85, 2.6, 0.26, ['#b04a3c', '#ffffff']);
    return g;
  }

  // ---------- Elhamra Sahnesi ----------
  // Orta bölüm sivri kemerli yüksek bir çerçevedir; içinde üçlü pencere ve çini, önünde metal saçak, arkasında
  // yeşillenmiş bakır kubbe. İki yanda alçak kanatlar ve köşe külahları, solda bugünkü opera girişi.
  function elhamra() {
    const g = new THREE.Group();
    const duvar = '#e0cda3', acik = '#ece3cf', cini = '#2f7f90', lacivert = '#2b4f7d', bakir = '#7fa595', koyu = '#3c2a22', ahsap = '#5a3a2c', kursun = '#4f5f5a';
    g.add(IZ.kutu(6.8, 0.2, 9.0, '#cfc7b6', PARKE));
    // Salon ve sahne bölümü
    g.add(koy(IZ.kutu(5.4, 3.7, 7.0, duvar, SIVA), 0, 0.2, 0.7));
    g.add(koy(IZ.kutu(5.5, 0.35, 7.1, '#c9bb98', TAS), 0, 0.2, 0.7));
    silme(g, 0, 3.9, 0.7, 5.4, 7.0, 0.1, acik, DUZ, 0.3);
    kirmaCati(g, 0, 4.07, 1.2, 5.6, 0.75, 6.2, '#a8644c');
    for (const s of [-1, 1]) {
      const p = grupla(g, s * 2.7, 0, 0.9, (s * PI) / 2);
      for (const x of [-2.6, -1.3, 0, 1.3, 2.6]) {
        pencere(p, x, 2.2, 0.5, 1.2, { kemer: 'sivri', sove: acik, soveO: DUZ, dogra: ahsap, kayit: 2 });
        pencere(p, x, 0.85, 0.5, 0.75, { sove: acik, soveO: DUZ, dogra: ahsap });
      }
      for (const x of [-3.2, -1.95, -0.65, 0.65, 1.95, 3.2]) p.add(koy(IZ.kutu(0.18, 3.65, 0.1, acik, DUZ), x, 0.2, 0.04));
    }
    kapi(grupla(g, 0, 0, 4.2), 0, 0.2, 0.9, 1.3, '#6a4a34');
    // Kanatlar: uzun ince pencere dizisi, çini panolar, köşede külahlı kule
    const ciniPano = (p, x, y, w, h) => {
      p.add(koy(IZ.kutu(w, h, 0.03, cini, DUZ), x, y, 0.005));
      p.add(koy(cerceve(w, h, 0.03, 0.05, acik, DUZ), x, y, 0));
      const nx = Math.max(1, Math.round(w / 0.13)), ny = Math.max(1, Math.round(h / 0.13));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const k = golgesiz(ag(new THREE.PlaneGeometry(0.07, 0.07).rotateZ(PI / 4), (i + j) % 2 ? lacivert : '#c9b98a', DUZ));
        p.add(koy(k, x + ((i + 0.5) / nx - 0.5) * w, y + ((j + 0.5) / ny) * h, 0.04));
      }
    };
    g.add(koy(IZ.kutu(6.0, 4.1, 1.5, duvar, SIVA), 0, 0.2, -3.0));
    silme(g, 0, 4.26, -3.0, 6.0, 1.5, 0.07, acik, DUZ);
    const on = grupla(g, 0, 0, -3.75, PI);
    for (const s of [-1, 1]) {
      const x = s * 2.25;
      pencere(on, x, 2.85, 0.42, 0.9, { kemer: 'yuvarlak', sove: acik, soveO: DUZ, dogra: ahsap, kayit: 2, t: 0.06 });
      ciniPano(on, x, 3.85, 0.7, 0.24);
      ciniPano(on, x, 2.35, 0.42, 0.28);
      pencere(on, x, 1.4, 0.42, 0.75, { sove: acik, soveO: DUZ, dogra: ahsap, kayit: 2, t: 0.05 });
      on.add(koy(IZ.kutu(0.9, 0.95, 0.06, '#cdbf9c', TAS), x, 0.2, 0.0));
      for (const e of [-0.42, 0.42]) on.add(koy(IZ.kutu(0.09, 4.0, 0.1, acik, DUZ), x + e, 0.2, 0.02));
      // Köşe külahı
      const k = grupla(g, s * 2.72, 4.4, -3.45);
      k.add(IZ.kutu(0.56, 0.7, 0.56, duvar, SIVA));
      for (const [dx, dz, r] of [[0, -0.285, PI], [s * 0.285, 0, (s * PI) / 2]]) k.add(koy(golgesiz(ag(new THREE.ShapeGeometry(aciklik(THREE.Shape, 0.2, 0.42, 'sivri'), 4), koyu, DUZ)), dx, 0.12, dz, r));
      k.add(koy(IZ.pahli(0.98, 0.07, 0.98, 0.02, kursun, DUZ), 0, 0.7, 0));
      k.add(koy(IZ.koni(0.6, 0.3, 4, kursun, { doku: 'kursun' }), 0, 0.77, 0, PI / 4));
      k.add(koy(IZ.kure(0.11, bakir, DUZ), 0, 1.08, 0));
    }
    // Orta bölüm: kademeli sivri alınlık
    const cerv = new THREE.Shape();
    [[-1.65, 0], [1.65, 0], [1.65, 4.35], [1.5, 4.35], [1.5, 4.62], [1.3, 4.62], [1.25, 4.9], [1.02, 4.95], [0.95, 5.2], [0.7, 5.25], [0.62, 5.5], [-0.62, 5.5], [-0.7, 5.25], [-0.95, 5.2], [-1.02, 4.95], [-1.25, 4.9], [-1.3, 4.62], [-1.5, 4.62], [-1.5, 4.35], [-1.65, 4.35]].forEach(([x, y], i) => cerv[i ? 'lineTo' : 'moveTo'](x, y));
    const yuzey = grupla(on, 0, 0.2, 0);
    yuzey.add(levha(cerv, 0.42, duvar, SIVA));
    for (const s of [-1, 1]) yuzey.add(koy(IZ.kutu(0.34, 4.3, 0.1, duvar, SIVA), s * 1.52, 0, 0.42));
    for (const s of [-1, 1]) yuzey.add(koy(IZ.pahli(0.44, 0.1, 0.2, 0.03, acik, DUZ), s * 1.52, 4.3, 0.44));
    yuzey.add(koy(IZ.pahli(1.36, 0.09, 0.56, 0.03, acik, DUZ), 0, 5.46, 0.2));
    for (let i = 0; i < 5; i++) yuzey.add(koy(IZ.kure(0.07, acik, DUZ), -0.4 + i * 0.2, 5.24, 0.43));
    // Büyük kemer: çini zemin üstünde, ortası yüksek üçlü pencere
    yuzey.add(koy(cerceve(2.3, 2.95, 0.13, 0.12, acik, DUZ, 'sivri'), 0, 2.05, 0.4));
    yuzey.add(koy(golgesiz(ag(new THREE.ShapeGeometry(aciklik(THREE.Shape, 2.3, 2.95, 'sivri'), 8), cini, DUZ)), 0, 2.05, 0.43));
    for (let i = 0; i < 60; i++) {
      const x = -1.0 + rast(i) * 2.0, y = 3.2 + rast(i + 70) * 1.75;
      if (y > 4.85 - Math.abs(x) * 1.25 || (Math.abs(x) < 0.36 && y < 4.6) || y < 3.9 - Math.max(0, Math.abs(x) - 0.95) * 4) continue;
      yuzey.add(koy(golgesiz(ag(new THREE.PlaneGeometry(0.09, 0.09).rotateZ(PI / 4), i % 2 ? lacivert : '#cfc08f', DUZ)), x, y, 0.442));
    }
    yuzey.add(koy(IZ.kutu(2.3, 1.05, 0.04, acik, DUZ), 0, 2.05, 0.425));
    for (const [x, w, h] of [[-0.74, 0.62, 1.72], [0, 0.66, 2.42], [0.74, 0.62, 1.72]]) {
      yuzey.add(koy(levha(aciklik(THREE.Shape, w + 0.16, h + 0.1, 'yuvarlak'), 0.05, acik, DUZ), x, 2.2, 0.42));
      yuzey.add(koy(camYuzu(w - 0.04, h, 'yuvarlak', rast(x + 3) < 0.7 ? SICAK : KARANLIK, '#3b3431'), x, 2.2, 0.485));
      for (const dx of [-w / 6, w / 6]) yuzey.add(koy(IZ.kutu(0.022, h - w * 0.4, 0.02, ahsap, DUZ), x + dx, 2.2, 0.495));
      for (let k = 1; k < 5; k++) yuzey.add(koy(IZ.kutu(w - 0.06, k === 3 ? 0.07 : 0.022, 0.02, k === 3 ? acik : ahsap, DUZ), x, 2.2 + k * 0.38, 0.497));
      yuzey.add(koy(IZ.kutu(w - 0.1, 0.04, 0.08, acik, DUZ), x, 2.12, 0.49));
    }
    for (const x of [-0.37, 0.37]) yuzey.add(koy(IZ.silindir(0.045, 0.05, 1.5, 8, acik, MERMER), x, 2.2, 0.53));
    // Metal saçak ve üç sivri kemerli kapı
    const sac = IZ.kutu(3.5, 0.06, 0.95, kursun, METAL);
    sac.rotation.x = 0.16;
    yuzey.add(koy(sac, 0, 1.9, 0.86));
    yuzey.add(koy(IZ.kutu(3.5, 0.12, 0.04, '#3d4643', DUZ), 0, 1.76, 1.33));
    for (let i = 0; i < 18; i++) yuzey.add(koy(IZ.koni(0.06, 0.1, 4, '#3d4643', DUZ).rotateX(PI), -1.67 + i * 0.196, 1.77, 1.33));
    for (const s of [-1, 1]) for (const x of [1.6]) yuzey.add(IZ.boru([[s * x, 1.3, 0.5], [s * x, 1.6, 0.62], [s * x, 1.78, 1.1]], 0.025, '#3d4643', DUZ));
    yuzey.add(koy(IZ.kutu(2.4, 0.42, 0.04, '#3f5a60', DUZ), 0, 1.38, 0.42));
    for (const x of [-0.72, 0, 0.72]) {
      yuzey.add(koy(levha(aciklik(THREE.Shape, 0.56, 1.5, 'sivri'), 0.05, koyu, AHSAP), x, 0.1, 0.43));
      yuzey.add(koy(cerceve(0.56, 1.5, 0.08, 0.1, acik, DUZ, 'sivri'), x, 0.1, 0.42));
      yuzey.add(koy(IZ.kutu(0.02, 1.4, 0.02, '#1d1410', DUZ), x, 0.1, 0.49));
      for (const s of [-1, 1]) for (const y of [0.22, 0.75]) yuzey.add(koy(IZ.kutu(0.18, 0.42, 0.02, '#53382b', AHSAP), x + s * 0.13, y, 0.485));
    }
    for (const x of [-1.08, -0.36, 0.36, 1.08]) yuzey.add(koy(IZ.silindir(0.06, 0.07, 1.0, 8, '#d3cbb8', MERMER), x, 0.05, 0.52));
    for (const s of [-1, 1]) {
      yuzey.add(koy(IZ.kutu(0.11, 0.2, 0.11, '#fff3c4', { isik: '#ffdf8a', guc: 1.4 }), s * 1.35, 1.3, 0.72));
      yuzey.add(koy(IZ.koni(0.1, 0.12, 6, '#6f5d3c', DUZ), s * 1.35, 1.5, 0.72));
    }
    // Yeşillenmiş bakır kubbe
    const kb = grupla(g, 0, 4.2, -2.35);
    kb.add(IZ.silindir(1.28, 1.34, 0.85, 24, duvar, SIVA));
    kb.add(koy(IZ.silindir(1.38, 1.38, 0.1, 24, acik, DUZ), 0, 0.85, 0));
    kb.add(koy(IZ.torna([[1.3, 0], [1.31, 0.18], [1.22, 0.5], [1.02, 0.8], [0.72, 1.04], [0.36, 1.18], [0, 1.22]], 24, bakir, { doku: 'kursun' }), 0, 0.95, 0));
    for (let i = 0; i < 16; i++) { const a = (i * PI) / 8, C = Math.cos(a), S = Math.sin(a); kb.add(IZ.boru([[1.31 * C, 1.0, 1.31 * S], [1.23 * C, 1.45, 1.23 * S], [0.73 * C, 2.0, 0.73 * S], [0.05 * C, 2.18, 0.05 * S]], 0.018, '#93b5a6', DUZ)); }
    // Soldaki basık kemerli opera girişi
    const op = grupla(g, 2.0, 0.2, -3.8, PI);
    const gir = grupla(g, 3.05, 0.2, -1.6, PI);
    gir.add(koy(IZ.kutu(0.62, 1.75, 1.6, duvar, SIVA), 0, 0, 0));
    gir.add(koy(levha(aciklik(THREE.Shape, 0.48, 1.2, 'yuvarlak'), 0.05, ahsap, AHSAP), 0, 0, 0.79));
    gir.add(koy(cerceve(0.48, 1.2, 0.07, 0.07, acik, DUZ, 'yuvarlak'), 0, 0, 0.79));
    gir.add(koy(IZ.kutu(0.6, 0.13, 0.08, '#6e2430', DUZ), 0, 1.36, 0.84));
    gir.add(koy(IZ.kutu(0.7, 0.1, 1.7, acik, DUZ), 0, 1.75, 0));
    op.add(koy(IZ.silindir(0.02, 0.025, 2.3, 5, '#dddddd', DUZ), -0.75, 0, 0.35));
    op.add(koy(IZ.kutu(0.5, 0.32, 0.02, '#e30a17', DUZ), -0.48, 1.92, 0.35));
    for (const s of [-1, 1]) {
      lamba(g, s * 3.15, 0.2, -4.25, 1.4);
      g.add(koy(IZ.pahli(0.9, 0.16, 0.24, 0.04, '#cfc7b4', TAS), s * 2.3, 0.2, -4.25));
    }
    return g;
  }

  // ---------- Atatürk Müzesi ----------
  // Kordon'a bitişik nizam bakan mermer konak: yedi akslı cephe, mavi panjurlar, demir balkonlar,
  // ortada kemerli kapı ve üstünde koyu ahşap cumba. Çatı korniş arkasında kalır.
  function ataturkMuzesi() {
    const g = new THREE.Group();
    const mermer = '#dcdcd8', acik = '#ebeae5', derz = '#bfc0bd', mavi = '#7d9dbd', demir = '#2f343a', ahsap = '#46332a';
    const W = 6.0, D = 4.0, cz = 0.9, zOn = cz - D / 2;
    g.add(IZ.kutu(6.4, 0.12, 6.4, '#c5beae', PARKE));
    g.add(koy(IZ.kutu(W + 0.08, 0.5, D + 0.08, '#cfcfca', MERMER), 0, 0.12, cz));
    g.add(koy(IZ.kutu(W, 3.5, D, mermer, MERMER), 0, 0.6, cz));
    const p = grupla(g, 0, 0, zOn, PI);
    // Yatay mermer derzleri ve kat silmeleri
    for (let i = 0; i < 14; i++) if (i !== 6) p.add(koy(golgesiz(IZ.kutu(W, 0.018, 0.01, derz, DUZ)), 0, 0.8 + i * 0.235, 0.004));
    p.add(koy(IZ.kutu(W + 0.1, 0.07, 0.12, acik, DUZ), 0, 0.62, 0.03));
    p.add(koy(IZ.kutu(W + 0.06, 0.09, 0.12, acik, DUZ), 0, 2.2, 0.03));
    p.add(koy(IZ.kutu(W + 0.06, 0.05, 0.08, acik, DUZ), 0, 2.36, 0.02));
    for (const s of [-1, 1]) for (const x of [0.92, 2.86]) p.add(koy(IZ.kutu(0.2, 3.4, 0.07, acik, DUZ), s * x, 0.68, 0.02));
    // Korniş ve alçak parapet
    silme(g, 0, 4.1, cz, W, D, 0.12, acik, DUZ, 0.2);
    g.add(koy(IZ.kutu(W + 0.1, 0.22, D + 0.1, mermer, MERMER), 0, 4.27, cz));
    g.add(koy(IZ.kutu(W - 0.1, 0.06, D - 0.1, '#9d9a90', DUZ), 0, 4.47, cz));
    for (const s of [-1, 1]) for (const x of [0.9, 2.2]) p.add(koy(IZ.pahli(0.3, 0.08, 0.05, 0.02, derz, DUZ), s * x, 4.34, 0.06));
    // Kapalı mavi panjurlar; üst kat pencereleri alınlıklı ve balkonlu
    const alinlik = (x, y, w) => {
      p.add(koy(IZ.kutu(w, 0.05, 0.16, acik, DUZ), x, y, 0.06));
      p.add(koy(levha(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, 0.15)]), 0.12, acik, DUZ), x, y + 0.05, 0));
    };
    for (const s of [-1, 1]) {
      for (const x of [1.42, 2.38]) {
        panjur(p, s * x, 0.95, 0.46, 0.98, mavi, acik);
        p.add(koy(IZ.kutu(0.74, 0.07, 0.14, acik, DUZ), s * x, 2.04, 0.05));
        panjur(p, s * x, 2.6, 0.44, 1.02, mavi, acik);
        alinlik(s * x, 3.74, 0.78);
        balkon(p, s * x, 2.44, 0.84, 0.34, acik, demir);
      }
      // Kapının iki yanında dar pencere, üstünde niş
      panjur(p, s * 0.68, 0.95, 0.24, 0.98, mavi, acik);
      p.add(koy(golgesiz(ag(new THREE.ShapeGeometry(aciklik(THREE.Shape, 0.2, 0.8, 'yuvarlak'), 5), '#b4b6b4', DUZ)), s * 0.7, 2.7, 0.012));
      p.add(koy(cerceve(0.2, 0.8, 0.04, 0.05, acik, DUZ, 'yuvarlak'), s * 0.7, 2.7, 0));
      for (const x of [1.42, 2.38]) p.add(koy(golgesiz(IZ.kutu(0.3, 0.14, 0.03, demir, DUZ)), s * x, 0.3, 0.035));
    }
    // Kemerli giriş
    p.add(koy(cerceve(0.62, 1.32, 0.11, 0.1, acik, DUZ, 'yuvarlak'), 0, 0.6, 0));
    p.add(koy(levha(aciklik(THREE.Shape, 0.62, 1.32, 'yuvarlak'), 0.02, '#2e3f50', DUZ), 0, 0.6, 0.005));
    p.add(koy(camYuzu(0.5, 0.28, 'yuvarlak', SICAK, '#54789a'), 0, 1.6, 0.03));
    for (const s of [-1, 1]) {
      p.add(koy(IZ.kutu(0.26, 0.92, 0.03, '#3c4f61', AHSAP), s * 0.145, 0.62, 0.03));
      for (let i = 0; i < 4; i++) p.add(koy(halka(0.055, 0.01, '#9aa3a8', DUZ, 8), s * 0.145, 0.86 + i * 0.17, 0.055));
    }
    yazi(p, 'ATATÜRK MÜZESİ', 0, 2.075, 0.03, 0.085, '#4a4a46', DUZ);
    basamak(g, 0, 0.12, zOn - 0.65, 1.1, 6, '#d5d5d0');
    // Orta cumba: koyu ahşap doğrama, taş konsollu taban, demir parmaklık
    balkon(p, 0, 2.44, 1.08, 0.5, acik, demir);
    for (const x of [-0.16, 0.16]) p.add(koy(IZ.pahli(0.09, 0.22, 0.34, 0.03, acik, DUZ), x, 2.22, 0.17));
    p.add(koy(IZ.kutu(0.9, 1.5, 0.36, ahsap, AHSAP), 0, 2.52, 0.17));
    for (const x of [-0.29, 0, 0.29]) for (const [y, h] of [[2.72, 0.62], [3.4, 0.4]]) p.add(koy(camYuzu(0.24, h, '', SICAK, '#8fa3ad'), x, y, 0.36));
    for (const s of [-1, 1]) for (const [y, h] of [[2.72, 0.62], [3.4, 0.4]]) p.add(koy(camYuzu(0.22, h, '', SICAK, '#8fa3ad'), s * 0.46, y, 0.17, (s * PI) / 2));
    p.add(koy(IZ.pahli(1.08, 0.1, 0.5, 0.02, ahsap, AHSAP), 0, 4.0, 0.18));
    // Yan ve arka yüzler sade
    for (const [x, z, r, xs] of [[0, cz + D / 2, 0, [-2.2, -0.75, 0.75, 2.2]], [W / 2, cz, PI / 2, [-1.1, 1.1]], [-W / 2, cz, -PI / 2, [-1.1, 1.1]]]) {
      const q = grupla(g, x, 0, z, r);
      for (const u of xs) for (const y of [0.95, 2.62]) panjur(q, u, y, 0.44, 0.95, mavi, acik);
      q.add(koy(IZ.kutu((r ? D : W) + 0.06, 0.09, 0.1, acik, DUZ), 0, 2.2, 0.02));
    }
    baca(g, 1.6, 4.5, 1.9, 0.5, '#c9c7bf');
    // Kaldırım: iki gönder, palmiyeler, gezenler
    for (const x of [-0.95, 0.95]) {
      g.add(koy(IZ.silindir(0.03, 0.045, 4.6, 8, '#b9bfc3', DUZ), x, 0.12, -2.35));
      g.add(koy(IZ.kutu(0.75, 0.46, 0.02, x > 0 ? '#e30a17' : '#f2f2ee', DUZ), x + 0.4, 4.2, -2.35));
    }
    palmiye(g, 2.65, 0.12, -2.4, 0.95);
    palmiye(g, -2.65, 0.12, -2.4, 0.95);
    kisi(g, 1.6, 0.12, -2.1, '#c97a3c');
    kisi(g, 1.85, 0.12, -2.3, '#3f5a86');
    kisi(g, -0.4, 0.12, -2.7, '#9c5b7c');
    lamba(g, -1.9, 0.12, -2.9, 1.5);
    return g;
  }

  // ---------- Tarihi Havagazı Fabrikası ----------
  function havagazi() {
    const g = new THREE.Group();
    const tugla = '#a5674f', koyu = '#87503e', tas = '#e3d6b8', cati = '#7d868c', celik = '#59636b';
    g.add(IZ.kutu(10.4, 0.1, 8.4, '#cfc6ae', PARKE));
    // Kalkanlı tuğla hol: w x boyunca, d z boyunca; çatı mahyası uzun eksende. n: uzun cephedeki kemerli pencere sayısı
    function hol(x, z, uz, en, h, ch, ry, n) {
      const k = grupla(g, x, 0.1, z, ry);
      k.add(IZ.kutu(uz + 0.1, 0.3, en + 0.1, tas, TAS));
      k.add(koy(IZ.kutu(uz, h - 0.3, en, tugla, TUGLA), 0, 0.3, 0));
      k.add(koy(IZ.kutu(uz + 0.1, 0.12, en + 0.1, koyu, TUGLA), 0, h - 0.12, 0));
      const c = IZ.besikCati(en + 0.35, ch, uz + 0.24, cati, METAL);
      k.add(koy(c, 0, h, 0, PI / 2));
      k.add(uzuv([-uz / 2 - 0.12, h + ch, 0], [uz / 2 + 0.12, h + ch, 0], 0.05, 0.05, '#6a7278', DUZ));
      const ara = uz / n;
      for (const s of [-1, 1]) {
        const p = grupla(k, 0, 0, (s * en) / 2, s < 0 ? PI : 0);
        for (let i = 0; i < n; i++) pencere(p, (i - (n - 1) / 2) * ara, 0.7, 0.5, 1.35, { kemer: 'yuvarlak', sove: koyu, soveO: TUGLA, dogra: '#4a565e', kayit: 2, t: 0.1 });
        for (let i = 0; i <= n; i++) p.add(koy(IZ.kutu(0.2, h - 0.12, 0.1, koyu, TUGLA), (i - n / 2) * ara * 0.985, 0, 0.05));
        // Saçak altı kirpi tuğla sırası
        for (let i = 0; i < uz / 0.24; i++) p.add(koy(IZ.kutu(0.1, 0.1, 0.07, tugla, DUZ), -uz / 2 + 0.12 + i * 0.24, h - 0.24, 0.035));
        // Kalkan duvarı: yuvarlak pencere, büyük kapı ve taş omuzluk
        const q = grupla(k, (s * uz) / 2, 0, 0, (s * PI) / 2);
        const u = new THREE.Shape([new THREE.Vector2(-en / 2 - 0.1, 0), new THREE.Vector2(en / 2 + 0.1, 0), new THREE.Vector2(0, ch * 0.96)]);
        q.add(koy(levha(u, 0.16, tugla, TUGLA), 0, h, 0));
        for (const e of [-1, 1]) q.add(uzuv([e * (en / 2 + 0.2), h, 0.14], [0, h + ch + 0.05, 0.14], 0.07, 0.07, tas, DUZ));
        const r = IZ.silindir(0.24, 0.24, 0.04, 14, CAM, SICAK);
        q.add(koy(r.rotateX(PI / 2), 0, h + ch * 0.36, 0.16));
        q.add(koy(halka(0.27, 0.05, tas, DUZ, 14), 0, h + ch * 0.36, 0.2));
        kapi(q, 0, 0, 0.95, 1.6, '#3f5a52', { kemer: 'yuvarlak', sove: koyu, camli: true });
        for (const e of [-1, 1]) pencere(q, e * (en / 2 - 0.55), 0.7, 0.42, 1.2, { kemer: 'yuvarlak', sove: koyu, soveO: TUGLA, dogra: '#4a565e', t: 0.08 });
      }
      return k;
    }
    // Ana hol ve çatı feneri
    const ana = hol(-1.6, 1.8, 6.4, 3.0, 2.6, 1.1, 0, 6);
    ana.add(koy(IZ.kutu(4.0, 0.42, 0.7, '#8f9aa0', METAL), 0, 3.3, 0));
    for (const s of [0, PI]) {
      const p = grupla(ana, 0, 3.42, s ? -0.35 : 0.35, s);
      for (let i = 0; i < 8; i++) p.add(koy(camYuzu(0.4, 0.24), -1.75 + i * 0.5, 0, 0.025));
    }
    ana.add(koy(IZ.besikCati(0.95, 0.3, 4.2, cati, METAL), 0, 3.72, 0, PI / 2));
    hol(3.4, -1.6, 4.2, 2.6, 2.2, 0.9, PI / 2, 4);
    // Sekizgen kaideli, yukarı incelen tuğla baca
    g.add(koy(IZ.pahli(1.35, 0.9, 1.35, 0.06, koyu, TUGLA), 3.2, 0.1, 2.75));
    silme(g, 3.2, 1.0, 2.75, 1.25, 1.25, 0.06, tas, DUZ);
    g.add(koy(IZ.torna([[0.54, 0], [0.5, 0.5], [0.33, 7.1], [0.35, 7.2], [0.42, 7.35], [0.47, 7.55], [0.47, 7.75], [0.38, 7.85], [0.38, 8.0], [0.26, 8.0], [0.26, 7.6]], 18, tugla, TUGLA), 3.2, 1.17, 2.75));
    for (const y of [2.6, 4.4, 6.2]) {
      const r = 0.51 - ((y - 1.17) / 7.1) * 0.18;
      g.add(koy(IZ.silindir(r + 0.05, r + 0.05, 0.13, 18, tas, DUZ), 3.2, y, 2.75));
      g.add(koy(halka(r + 0.05, 0.018, celik, DUZ, 18).rotateX(PI / 2), 3.2, y + 0.7, 2.75));
    }
    g.add(koy(IZ.silindir(0.015, 0.02, 0.95, 4, '#555555', DUZ), 3.55, 9.1, 2.75));
    for (let i = 0; i < 24; i++) g.add(koy(IZ.kutu(0.16, 0.02, 0.05, celik, DUZ), 3.2, 1.5 + i * 0.3, 2.75 - 0.55 + i * 0.0072));
    // Gazometre: perçinli kuşaklı çan, kafes kolonlar, çember kirişler
    const gx = -2.4, gz = -2.0, gm = grupla(g, gx, 0.1, gz);
    gm.add(IZ.torna([[2.0, 0], [2.0, 0.32], [1.9, 0.34], [1.9, 1.5], [1.86, 1.58], [1.5, 1.78], [0.9, 1.95], [0, 2.03]], 32, '#8fa0a8', METAL));
    for (const y of [0.34, 0.75, 1.15, 1.5]) gm.add(koy(halka(1.92, 0.03, '#75868e', DUZ, 32).rotateX(PI / 2), 0, y, 0));
    for (let i = 0; i < 16; i++) grupla(gm, 0, 0, 0, (i * PI) / 8).add(koy(IZ.kutu(0.06, 1.15, 0.04, '#75868e', DUZ), 0, 0.35, 1.91));
    gm.add(koy(IZ.silindir(0.14, 0.18, 0.2, 10, celik, DUZ), 0, 2.0, 0));
    const N = 8, R = 2.15;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * PI * 2, b = ((i + 1) / N) * PI * 2, A = [Math.sin(a) * R, Math.cos(a) * R], B = [Math.sin(b) * R, Math.cos(b) * R];
      const p = grupla(gm, 0, 0, 0, a);
      for (const s of [-0.1, 0.1]) p.add(koy(IZ.kutu(0.05, 3.6, 0.05, celik, DUZ), s, 0, R));
      for (let k = 0; k < 7; k++) p.add(uzuv([k % 2 ? 0.1 : -0.1, 0.1 + k * 0.5, R], [k % 2 ? -0.1 : 0.1, 0.6 + k * 0.5, R], 0.018, 0.018, celik, DUZ));
      p.add(koy(IZ.pahli(0.34, 0.12, 0.2, 0.03, tas, DUZ), 0, 0, R));
      p.add(koy(IZ.kure(0.08, celik, DUZ), 0, 3.66, R));
      for (const y of [2.3, 2.5, 3.4, 3.55]) gm.add(uzuv([A[0], y, A[1]], [B[0], y, B[1]], 0.028, 0.028, celik, DUZ));
      gm.add(uzuv([A[0], 2.5, A[1]], [B[0], 3.4, B[1]], 0.018, 0.018, celik, DUZ));
      gm.add(uzuv([A[0], 3.4, A[1]], [B[0], 2.5, B[1]], 0.018, 0.018, celik, DUZ));
    }
    // Gaz borusu ve vana
    g.add(IZ.boru([[-0.55, 0.3, -1.4], [0.0, 0.3, -1.0], [0.05, 0.3, -0.3], [0.05, 0.3, 0.25]], 0.1, '#6a7278', METAL));
    g.add(koy(halka(0.13, 0.025, '#b04a3c', DUZ, 12).rotateX(PI / 2), 0.05, 0.62, -0.55));
    g.add(koy(IZ.silindir(0.02, 0.02, 0.3, 5, celik, DUZ), 0.05, 0.35, -0.55));
    // Avlu
    g.add(koy(IZ.pahli(1.8, 0.1, 1.9, 0.03, '#8a9f6b', CIM), 1.0, 0.1, -1.6));
    agac(g, 1.0, -1.6, 0.95);
    for (const s of [-1, 1]) {
      const x = 0.8 + s * 0.95;
      g.add(koy(IZ.kutu(0.42, 1.6, 0.42, tugla, TUGLA), x, 0.1, -3.9));
      g.add(koy(IZ.pahli(0.54, 0.12, 0.54, 0.03, tas, DUZ), x, 1.7, -3.9));
      g.add(koy(IZ.kure(0.13, '#fff3c4', KADRAN), x, 1.95, -3.9));
      const kan = grupla(g, x - s * 0.22, 0.1, -3.9, s > 0 ? PI + 0.7 : -0.7);
      korkuluk(kan, 0, 0.7, 0.05, 0, 1.25, '#30353a', 0.1);
    }
    g.add(IZ.boru([[-0.15, 1.8, -3.9], [0.2, 2.25, -3.9], [0.8, 2.45, -3.9], [1.4, 2.25, -3.9], [1.75, 1.8, -3.9]], 0.04, '#30353a', DUZ));
    bank(g, 0.35, 0.1, -0.3);
    bank(g, 1.6, 0.1, -0.3);
    lamba(g, -0.1, 0.1, -3.1, 1.5);
    lamba(g, 1.85, 0.1, -0.1, 1.5);
    kisi(g, 0.8, 0.1, -3.2, '#4d6c8e');
    kisi(g, 1.1, 0.1, -3.0, '#9c5b7c');
    return g;
  }

  // ---------- Karşıyaka İskelesi ve Çarşı ----------
  // Orijin kıyı çizgisindedir: +z deniz, -z çarşı.
  function karsiyakaIskele() {
    const g = new THREE.Group();
    const duvar = '#f6eedc', beyaz = '#fffaf0', cati = '#b9553a', demir = '#4a565e';
    g.add(koy(IZ.kutu(8.4, 0.1, 8.2, '#e6dcc2', PARKE), 0, 0, -4.4));
    // İskele binası: kemerli bekleme salonu, geniş saçak, saatli fener kulesi
    g.add(koy(IZ.kutu(6.1, 0.25, 2.5, '#cfc3a6', TAS), 0, 0.1, -1.7));
    g.add(koy(IZ.kutu(6.0, 1.95, 2.4, duvar, SIVA), 0, 0.35, -1.7));
    silme(g, 0, 2.3, -1.7, 6.0, 2.4, 0.12, beyaz, DUZ, 0.42);
    kirmaCati(g, 0, 2.47, -1.7, 6.5, 0.85, 2.9, cati);
    for (const yz of [-1, 1]) {
      const p = grupla(g, 0, 0, -1.7 + yz * 1.2, yz < 0 ? PI : 0);
      for (const x of [-2.4, -1.55, 1.55, 2.4]) pencere(p, x, 0.62, 0.56, 1.35, { kemer: 'yuvarlak', sove: beyaz, soveO: DUZ, dogra: '#3f6f8a', t: 0.09 });
      for (const x of [-0.62, 0, 0.62]) kapi(p, x, 0.2, 0.5, 1.5, '#3f6f8a', { camli: true, sove: beyaz, kemer: 'yuvarlak' });
      for (const x of [-2.9, -1.98, -1.1, 1.1, 1.98, 2.9]) p.add(koy(IZ.kutu(0.16, 1.95, 0.09, beyaz, DUZ), x, 0.35, 0.04));
      p.add(koy(IZ.kutu(2.1, 0.26, 0.05, '#24548c', DUZ), 0, 1.98, 0.04));
      yazi(p, 'KARŞIYAKA', 0, 2.04, 0.075, 0.14, '#ffffff', KADRAN);
    }
    for (const s of [-1, 1]) for (const z of [-0.6, 0.6]) pencere(grupla(g, s * 3, 0, -1.7, (s * PI) / 2), z, 0.62, 0.56, 1.35, { kemer: 'yuvarlak', sove: beyaz, soveO: DUZ, dogra: '#3f6f8a', t: 0.09 });
    const kule = grupla(g, 0, 2.3, -1.7);
    kule.add(IZ.kutu(1.3, 1.5, 1.3, duvar, SIVA));
    koseTasi(kule, 0, 0.3, 0, 1.3, 1.2, 1.3, beyaz);
    silme(kule, 0, 1.5, 0, 1.3, 1.3, 0.1, beyaz, DUZ, 0.2);
    kirmaCati(kule, 0, 1.67, 0, 1.6, 0.6, 1.6, cati);
    for (let i = 0; i < 4; i++) saat(grupla(kule, 0, 0, 0, (i * PI) / 2), 0, 0.98, 0.65, 0.34);
    kule.add(koy(IZ.silindir(0.012, 0.02, 0.3, 5, demir, DUZ), 0, 2.2, 0));
    // İskele: kazıklar, ahşap döşeme, çelik saçak
    g.add(koy(IZ.kutu(2.2, 0.22, 4.6, '#b9b09c', { doku: 'beton' }), 0, -0.2, 1.9));
    for (let i = 0; i < 15; i++) g.add(koy(IZ.kutu(2.2, 0.06, 0.28, i % 2 ? '#a8794c' : '#b58755', AHSAP), 0, 0.04, -0.25 + i * 0.305));
    for (const z of [0.6, 1.9, 3.2, 4.0]) for (const x of [-0.95, 0.95]) {
      g.add(koy(IZ.silindir(0.11, 0.13, 1.05, 9, '#6f5a44', AHSAP), x, -1.1, z));
      if (z < 4) g.add(koy(halka(0.12, 0.05, '#22262a', DUZ, 10).rotateY(PI / 2), x * 1.2, -0.1, z + 0.4));
    }
    for (const z of [0.5, 1.6, 2.7, 3.8]) {
      for (const x of [-0.85, 0.85]) g.add(koy(IZ.torna([[0.09, 0], [0.09, 0.1], [0.045, 0.16], [0.04, 1.35], [0.08, 1.55]], 8, demir, DUZ), x, 0.1, z));
      for (const s of [-1, 1]) g.add(uzuv([s * 1.1, 1.66, z], [0, 1.98, z], 0.03, 0.03, demir, DUZ));
      g.add(uzuv([-1.05, 1.66, z], [1.05, 1.66, z], 0.025, 0.025, demir, DUZ));
    }
    for (const s of [-1, 1]) {
      const o = IZ.kutu(1.24, 0.05, 3.8, '#8fa9b5', METAL);
      o.rotation.z = -s * 0.285;
      g.add(koy(o, s * 0.58, 1.84, 2.15));
    }
    g.add(uzuv([0, 2.05, 0.25], [0, 2.05, 4.05], 0.04, 0.04, '#6f8a96', DUZ));
    for (const s of [-1, 1]) {
      const p = grupla(g, s * 1.05, 0.1, 2.3, PI / 2);
      korkuluk(p, -1.8, 1.8, 0, 0, 0.48, '#e8ecee', 0.4);
      g.add(koy(IZ.torna([[0.13, 0], [0.09, 0.06], [0.08, 0.16], [0.14, 0.2], [0.12, 0.27], [0, 0.29]], 10, '#3a3a3a', DUZ), s * 0.82, 0.1, 4.05));
      lamba(g, s * 3.6, 0.1, -0.6, 1.5);
    }
    const sim = grupla(g, 1.13, 0.38, 2.4, PI / 2);
    sim.add(halka(0.16, 0.045, '#f4f4ef', DUZ, 16));
    for (let i = 0; i < 4; i++) sim.add(halka(0.16, 0.048, '#e85d4a', DUZ, 3, PI / 5).rotateZ((i * PI) / 2));
    guvercin(g, 0.5, 0.1, 3.9, 1.0);
    guvercin(g, -0.6, 0.1, 3.4, 4.0);
    // Çarşı sokağı: vitrin, tente, balkon ve parapet
    const renkler = ['#b04a3c', '#467b70', '#c29a50', '#4d6c8e'], boya = ['#f6f1e4', '#efd9b4', '#e9c9b4', '#dfe5dc', '#f3e6c4', '#e6dccb'];
    let k = 0;
    for (const x of [-2.6, 2.6]) {
      const ic = x < 0 ? 1 : -1;
      for (const z of [-4.2, -5.9, -7.6]) {
        const h = 2.0 + (k % 3) * 0.5, b = grupla(g, x, 0.1, z), r = renkler[k % 4];
        b.add(IZ.kutu(2.4, h, 1.6, boya[k], SIVA));
        silme(b, 0, h, 0, 2.4, 1.6, 0.06, beyaz, DUZ);
        b.add(koy(IZ.kutu(2.3, 0.16, 1.5, '#a86b54', { doku: 'kiremit' }), 0, h + 0.12, 0));
        b.add(koy(IZ.pahli(0.42, 0.34, 0.3, 0.04, '#d5dbdf', DUZ), -0.3 - ic * 0.4, h + 0.28, 0.35));
        const p = grupla(b, ic * 1.2, 0, 0, (ic * PI) / 2);
        p.add(koy(IZ.kutu(1.5, 0.95, 0.04, '#4a3a2c', AHSAP), 0, 0, 0.01));
        p.add(koy(camYuzu(0.82, 0.66), -0.28, 0.16, 0.05));
        p.add(koy(camYuzu(0.42, 0.8), 0.46, 0.04, 0.05));
        p.add(koy(IZ.kutu(1.5, 0.2, 0.07, r, DUZ), 0, 1.02, 0.03));
        for (let i = 0; i < 5; i++) p.add(koy(IZ.kutu(0.12, 0.09, 0.02, '#fffaf0', DUZ), -0.4 + i * 0.2, 1.08, 0.075));
        // Çizgili tente
        for (let i = 0; i < 7; i++) {
          const t = IZ.kutu(0.205, 0.03, 0.62, i % 2 ? '#fffaf0' : r, DUZ);
          t.rotation.x = 0.36;
          p.add(koy(t, -0.615 + i * 0.205, 0.86, 0.34));
          p.add(koy(IZ.kutu(0.205, 0.09, 0.02, i % 2 ? '#fffaf0' : r, DUZ), -0.615 + i * 0.205, 0.68, 0.63));
        }
        for (let y = 1.36; y + 0.52 < h; y += 0.72) for (const dx of [-0.4, 0.4]) pencere(p, dx, y, 0.36, 0.5, { sove: beyaz, soveO: DUZ, dogra: beyaz, t: 0.05 });
        if (h > 2.4) {
          p.add(koy(IZ.kutu(1.4, 0.05, 0.3, beyaz, DUZ), 0, 1.27, 0.16));
          korkuluk(p, -0.68, 0.68, 1.32, 0.29, 0.26, demir, 0.23);
        }
        // Sokağa bakmayan yüzlerde pencereler ve klimalar
        const arka = grupla(b, -ic * 1.2, 0, 0, (-ic * PI) / 2);
        klima(arka, 0, 1.2);
        for (const dx of [-0.4, 0.4]) for (let y = 0.5; y + 0.52 < h; y += 0.85) pencere(arka, dx, y, 0.36, 0.5, { sove: beyaz, soveO: DUZ, dogra: beyaz, t: 0.05 });
        if (z < -7) for (const dx of [-0.7, 0.1]) for (let y = 0.6; y + 0.52 < h; y += 0.85) pencere(grupla(b, 0, 0, -0.8, PI), dx, y, 0.36, 0.5, { sove: beyaz, soveO: DUZ, dogra: beyaz, t: 0.05 });
        if (z < -7) klima(grupla(b, 0, 0, -0.8, PI), 0.75, 1.3);
        k++;
      }
    }
    // Sokak üstünde ışık dizileri
    for (const z of [-4.6, -5.9, -7.2]) {
      g.add(IZ.boru([[-1.38, 1.98, z], [0, 1.72, z], [1.38, 1.98, z]], 0.012, '#3a3f45', DUZ));
      for (let i = 0; i < 7; i++) { const x = -1.05 + i * 0.35; g.add(koy(golgesiz(IZ.kutu(0.06, 0.07, 0.06, '#fff3c4', { isik: '#ffdf8a', guc: 1.6 })), x, 1.65 + x * x * 0.14, z)); }
    }
    for (const z of [-3.6, -6.8]) palmiye(g, 0, 0.1, z, 0.95);
    kisi(g, 0.4, 0.1, -4.6, '#4d6c8e');
    kisi(g, -0.4, 0.1, -6.0, '#9c5b7c');
    kisi(g, 0.5, 0.1, -7.7, '#467b70');
    kisi(g, -1.8, 0.1, -0.3, '#c29a50');
    // Simit arabası
    const sa = grupla(g, -0.2, 0.1, -5.3);
    sa.add(koy(IZ.pahli(0.6, 0.34, 0.35, 0.03, '#b04a3c', DUZ), 0, 0.12, 0));
    sa.add(koy(IZ.kutu(0.54, 0.24, 0.3, '#cfe3f0', DUZ), 0, 0.46, 0));
    sa.add(koy(IZ.pahli(0.72, 0.05, 0.48, 0.02, '#f4f0e6', DUZ), 0, 0.72, 0));
    for (const s of [-1, 1]) sa.add(koy(halka(0.11, 0.025, '#2e3338', DUZ, 12), 0.12, 0.12, s * 0.2));
    bayrak(g, 3.4, -0.25, 3.4);
    return g;
  }

  // Doğal kaya: yüzeyi tohumlu dalgalarla bozulmuş, düz kesik yüzlü kütle
  function kaya(g, x, y, z, rx, ry, rz, renk, tohum, ayrinti) {
    const geo = new THREE.IcosahedronGeometry(1, ayrinti || 2), k = geo.attributes.position;
    for (let i = 0; i < k.count; i++) {
      const a = k.getX(i), b = k.getY(i), c = k.getZ(i);
      const kat = Math.sin(b * 9 + a * 2.4 + tohum), s = 1 + 0.12 * Math.sin(a * 3.1 + tohum) * Math.cos(b * 2.7 + tohum * 2) + 0.07 * Math.sin(c * 5.3 + b * 4.1 + tohum) + 0.045 * Math.sin(a * 9 + c * 8 + tohum * 3) + 0.03 * Math.sign(kat) * Math.sqrt(Math.abs(kat));
      k.setXYZ(i, a * s * rx, Math.max(b * s, -0.55) * ry, c * s * rz);
    }
    geo.computeVertexNormals();
    const m = ag(geo, renk, { doku: 'siva' });
    g.add(koy(m, x, y + ry * 0.55, z));
    return m;
  }

  // Kayadaki tunç büst: başörtüsü çene altında daralarak biter. +z ön, baş merkezi sıfırda
  function zubeydeBustu() {
    const H = IZ.heykel(60), cift = (f) => { f(-1); f(1); };
    H.boru([0, 0.1, -0.05], [0, -0.06, -0.05], 0.29, 0.285, 0.01, [0.95, 1.05, 0.95]);
    // Örtünün yanlardan inip göğüste sivrilen uçları
    H.zincir([[0, -0.2, -0.02, 0.25], [0, -0.38, 0.0, 0.2], [0.01, -0.54, 0.0, 0.12], [0.03, -0.64, 0, 0.05]], 0.08, [1.1, 1, 0.75]);
    H.boru([0, 0.01, 0.3], [0, -0.1, 0.3], 0.235, 0.205, 0.016, [0.83, 1.08, 1], true);
    H.boru([0, 0.045, 0.02], [0, -0.03, 0.035], 0.212, 0.21, 0.004, [0.9, 1, 1]).boru([0, -0.085, 0.085], [0, -0.155, 0.1], 0.162, 0.132, 0.07);
    cift((t) => {
      H.boru([t * 0.08, -0.065, 0.185], [t * 0.09, -0.075, 0.175], 0.06, 0.056, 0.05);
      H.zincir([[t * 0.032, 0.058, 0.236, 0.012], [t * 0.082, 0.07, 0.222, 0.013], [t * 0.135, 0.044, 0.18, 0.008]], 0.02);
      H.boru([t * 0.072, 0.016, 0.262], [t * 0.09, 0.013, 0.252], 0.032, 0.028, 0.022, [1.45, 0.85, 1], true).boru([t * 0.074, 0.011, 0.218], [t * 0.086, 0.01, 0.213], 0.024, 0.022, 0.005, [1.4, 0.85, 1]);
      H.boru([t * 0.02, -0.058, 0.268], [t * 0.023, -0.059, 0.262], 0.014, 0.014, 0.014);
      H.zincir([[t * 0.045, -0.07, 0.262, 0.004], [t * 0.075, -0.125, 0.236, 0.007]], 0.018, null, true);
      H.boru([t * 0.004, -0.115, 0.25], [t * 0.036, -0.119, 0.24], 0.01, 0.005, 0.012).boru([t * 0.004, -0.136, 0.249], [t * 0.03, -0.135, 0.24], 0.012, 0.006, 0.012);
      H.zincir([[t * 0.2, 0.15, 0.13, 0.003], [t * 0.245, -0.06, 0.13, 0.008], [t * 0.17, -0.3, 0.2, 0.009], [t * 0.06, -0.48, 0.17, 0.003]], 0.03, null, true);
    });
    H.zincir([[0, 0.045, 0.234, 0.013], [0, -0.01, 0.256, 0.015], [0, -0.05, 0.274, 0.019]], 0.016).zincir([[-0.044, -0.126, 0.24, 0.002], [0, -0.126, 0.262, 0.004], [0.044, -0.126, 0.24, 0.002]], 0.005, null, true);
    H.zincir([[-0.15, -0.24, 0.17, 0.01], [-0.03, -0.38, 0.17, 0.018], [0.06, -0.54, 0.11, 0.008]], 0.03, null, true);
    return H.ag(0.0165, [-0.36, -0.72, -0.36, 0.36, 0.44, 0.4], ['#141a19', '#33403d', '#71837d'].map((q) => new THREE.Color(q)).concat(1.2), 5200);
  }

  // Yamanlar kayası: dış çizgisi fotoğraftan ölçülmüş yontulmamış blok. +z ön, x sağa, taban y = 0, boy 4 birim
  let kayaMalzeme = null;
  function yamanlarKayasi() {
    const kes = [[0, -1.55, 1.55, 0.98], [0.5, -1.55, 1.54, 0.95], [1, -1.53, 1.49, 0.9], [1.55, -1.45, 1.41, 0.84], [2.05, -1.32, 1.34, 0.77], [2.6, -1.08, 1.28, 0.68], [3.03, -0.86, 1.21, 0.6], [3.35, -0.58, 1.17, 0.52], [3.66, -0.1, 1.08, 0.42], [3.87, 0.18, 0.94, 0.32], [4, 0.36, 0.62, 0.14]];
    const olc = (h, e) => { let k = 1; while (k < kes.length - 1 && kes[k][0] < h) k++; const a = kes[k - 1], b = kes[k], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))); return a[e] + (b[e] - a[e]) * t; };
    const sac = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
    const gur = (x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), y3 = (t) => t * t * (3 - 2 * t), a = y3(x - X), b = y3(y - Y), c = y3(z - Z), k = (p, q, t) => p + (q - p) * t;
      return k(k(k(sac(X, Y, Z), sac(X + 1, Y, Z), a), k(sac(X, Y + 1, Z), sac(X + 1, Y + 1, Z), a), b), k(k(sac(X, Y, Z + 1), sac(X + 1, Y, Z + 1), a), k(sac(X, Y + 1, Z + 1), sac(X + 1, Y + 1, Z + 1), a), b), c) * 2 - 1;
    };
    const N = 168, M = 88, K = [], R = [], I = [], UV = [], us = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.5), aci = [];
    // Köşeler çevre boyunca eşit aralıkla dizilir; yoksa ön yüzün ortası seyrek kalır
    const cev = [0]; for (let i = 1, q = [1, 0]; i <= 2000; i++) { const a = i / 2000 * PI * 2, w = [us(Math.cos(a)), us(Math.sin(a))]; cev.push(cev[i - 1] + Math.hypot((w[0] - q[0]) * 1.4, (w[1] - q[1]) * 0.8)); q = w; }
    for (let i = 0, k = 0; i < N; i++) { while (cev[k] < cev[2000] * i / N) k++; aci.push(k / 2000 * PI * 2); }
    const ton = ['#a89484', '#c4a28d', '#a8a297', '#5f544c', '#cfc4b8'].map((q) => new THREE.Color(q)), r = new THREE.Color();
    for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
      const h = j / M * 4, a = aci[i], c = Math.cos(a), s = Math.sin(a);
      const l = olc(h, 1), g = olc(h, 2), d = olc(h, 3);
      let x = (l + g) / 2 + us(c) * (g - l) / 2, z = us(s) * d;
      // Damarlar düşeye yakın uzanır; büyük düzlemler, orta oyuklar, ince pürüz
      const e = x * 0.95 + h * 0.16, iri = gur(e * 1.3 + 7, h * 0.7, z * 1.3), orta = gur(e * 4.2, h * 1.3 + 3, z * 4 + 5), ince = gur(x * 13, h * 9, z * 13), yarik = Math.pow(1 - Math.abs(gur(e * 2.6 + 11, h * 0.55 + 2, z * 2.2)), 7);
      const it = 0.13 * iri + 0.05 * orta + 0.03 * ince + 0.035 * Math.round(gur(e * 2.1 + 4, h * 0.9 + 6, z * 2) * 3) - 0.1 * yarik, son = Math.min(1, (4 - h) / 0.35);
      // Büstün oturduğu yer düzdür
      const buyuk = s > 0 ? Math.min(1, Math.hypot((x + 0.02) / 0.55, (h - 2.02) / 0.6)) : 1;
      x += us(c) * it * 0.8 * son; z += us(s) * it * (0.35 + 0.65 * buyuk) * son;
      K.push(x, h + 0.05 * orta * son, z);
      const orta2 = Math.exp(-Math.pow((x + 0.02) / 0.3, 2)) * (h < 2.6 ? 1 : 0.4), leke = Math.max(0, gur(x * 3.1 + 2, h * 0.7 + 9, z * 2)), koyu = Math.max(0, Math.min(1, (Math.exp(-Math.pow((x - 0.68) / 0.24, 2)) * (h > 0.7 && h < 2.7 ? 1 : 0.25) + yarik) * (0.65 + 0.5 * orta)));
      r.copy(ton[0]).lerp(ton[2], leke * 0.9).lerp(ton[1], Math.max(0, Math.min(1, orta2 * 0.75 + 0.35 * iri))).lerp(ton[3], koyu * 0.75).lerp(ton[4], Math.max(0, gur(x * 7, h * 6, z * 7) - 0.45) * 1.1).multiplyScalar(0.92 + 0.16 * ince + 0.1 * orta);
      R.push(r.r, r.g, r.b);
      UV.push(x * 0.55 + z * 0.4, h * 0.42);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; I.push(a, a + N, b, b, a + N, b + N); }
    const t = K.length / 3;
    K.push(0.49, 4.02, 0); UV.push(0.27, 1.69); R.push(ton[2].r, ton[2].g, ton[2].b);
    for (let i = 0; i < N; i++) I.push(M * N + i, t, M * N + (i + 1) % N);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(K, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(R, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setIndex(I);
    geo.computeVertexNormals();
    if (!kayaMalzeme) {
      // Taşın gözeneği ve ince damarları: kenarları birbirini tutan gri doku
      const B = 256, tv = document.createElement('canvas'), cx = tv.getContext('2d'), im = cx.createImageData(B, B);
      const dn = (x, y, f, q) => { const m = (v) => ((v % f) + f) % f, X = Math.floor(x * f), Y = Math.floor(y * f), y3 = (t) => t * t * (3 - 2 * t), a = y3(x * f - X), b = y3(y * f - Y), k = (i, j) => sac(m(X + i), m(Y + j), q); return (k(0, 0) * (1 - a) + k(1, 0) * a) * (1 - b) + (k(0, 1) * (1 - a) + k(1, 1) * a) * b; };
      for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) {
        const x = i / B, y = j / B, damar = Math.pow(1 - Math.abs(2 * dn(x + 0.06 * dn(x, y, 5, 3), y, 9, 1) - 1), 9), v = 0.5 + 0.22 * dn(x, y, 9, 2) + 0.2 * dn(x, y, 31, 4) + 0.24 * dn(x, y, 90, 5) - 0.28 * damar, o = (j * B + i) * 4;
        im.data[o] = im.data[o + 1] = im.data[o + 2] = Math.max(0, Math.min(255, v * 255)); im.data[o + 3] = 255;
      }
      tv.width = tv.height = B; cx.putImageData(im, 0, 0);
      const dk = new THREE.CanvasTexture(tv); dk.wrapS = dk.wrapT = THREE.RepeatWrapping; dk.colorSpace = THREE.SRGBColorSpace; dk.anisotropy = 4;
      kayaMalzeme = new THREE.MeshStandardMaterial({ color: new THREE.Color(1.5, 1.52, 1.55), vertexColors: true, map: dk, bumpMap: dk, bumpScale: 1.5, roughness: 0.95, metalness: 0, emissive: '#ffe2c4', emissiveIntensity: 0 });
      kayaMalzeme.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;'); };
      kayaMalzeme.userData.guc = 0.16; // gece çimdeki projektörler
      IZ.isikliMalzemeler.push(kayaMalzeme);
    }
    const m = new THREE.Mesh(geo, kayaMalzeme);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  // ---------- Zübeyde Hanım Anıt Mezarı ----------
  // Fotoğrafa göre: yuvarlak çim göbekte tek kaya, üstünde tunç büst; önünde yazıt ve koyu taş kaplama. on: +z ön, x sağa
  function zubeyde() {
    const g = new THREE.Group(), on = grupla(g, 0, 0, 0, PI), r = 3.72, tas = ['#ab9488', '#b8a296', '#9f8a80'];
    g.add(IZ.kutu(8.4, 0.1, 8.4, '#cbbfb2', PARKE));
    on.add(koy(IZ.silindir(r, r, 0.26, 56, '#5f9a3c', CIM), 0, 0.06, 0));
    // Kesme taş bordür
    for (let i = 0; i < 44; i++) { const a = (i + 0.5) / 44 * PI * 2; on.add(koy(IZ.pahli(0.525, 0.27, 0.26, 0.025, tas[(i * 7) % 3], { doku: 'siva' }), Math.sin(a) * r, 0.1, Math.cos(a) * r, a)); }
    const kaya4 = yamanlarKayasi(); kaya4.scale.setScalar(0.92);
    on.add(koy(kaya4, 0, 0.28, -0.75));
    // Büst, kayanın ön yüzüne yarı gömülü
    const bust = zubeydeBustu(); bust.scale.setScalar(0.62); bust.rotation.x = -0.1;
    on.add(koy(bust, -0.02, 2.3, 0.05));
    // Koyu taş kaplama: öne doğru genişler
    const yol = new THREE.Shape(); [[-1.12, -3.56], [1.12, -3.56], [0.55, -1.0], [-0.55, -1.0]].forEach(([x, y], i) => (i ? yol.lineTo(x, y) : yol.moveTo(x, y)));
    const kap = ag(new THREE.ExtrudeGeometry(yol, { depth: 0.05, bevelEnabled: false }), '#64666a', { doku: 'mermer', puruz: 0.55 });
    kap.rotation.x = -PI / 2; on.add(koy(kap, 0, 0.31, 0));
    // Yazıt: hafif geriye yatık mermer levha
    const yz = grupla(on, 0, 0.36, 1.32); yz.rotation.x = -0.42;
    yz.add(IZ.pahli(0.86, 0.6, 0.12, 0.02, '#a6abae', MERMER));
    ['ATATÜRKÜN ANASI', 'ZÜBEYDE', 'BURADA GÖMÜLÜDÜR', 'ÖLÜMÜ 1923'].forEach((m, i) => yazi(yz, m, 0, 0.45 - i * 0.115, 0.065, 0.056, i % 2 ? '#a3342b' : '#2f3336', DUZ));
    // Siklamenler: yaprak öbeği ve üstünde açan çiçek
    const cicek = (x, z, renk, i) => {
      const q = 0.75 + rast(i) * 0.4, y = golgesiz(ag(new THREE.IcosahedronGeometry(0.115 * q, 0), '#3d6e35', { doku: 'yaprak' }));
      y.scale.y = 0.6; y.rotation.y = i; on.add(koy(y, x, 0.35, z)); y.rotation.y = i;
      for (let k = 0; k < 3; k++) { const c = golgesiz(ag(new THREE.OctahedronGeometry(0.045 * q, 0), renk, DUZ)); c.rotation.set(rast(i + k * 9) * 0.8, i + k, 0); c.scale.y = 1.25; on.add(koy(c, x + (rast(i * 3 + k) - 0.5) * 0.2, 0.42 + rast(i * 5 + k) * 0.06, z + (rast(i * 7 + k) - 0.5) * 0.2)); }
    };
    const KIRMIZI = ['#c8202f', '#d8273a', '#b51a35'];
    let n = 0;
    for (let i = 0; i < 100; i++) { const a = i / 100 * PI * 2, x = Math.sin(a) * (r - 0.34), z = Math.cos(a) * (r - 0.34); if (!(z > 0 && Math.abs(x) < 1.25)) cicek(x, z, KIRMIZI[i % 3], n++); }
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) for (const e of [0.14, 0.36]) cicek(s * (0.55 + (i / 9) * 0.5 + e), 1.05 + (i / 9) * 2.2, KIRMIZI[(i + n) % 3], n++);
    for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2, x = Math.sin(a) * (1.58 + (i % 2) * 0.16), z = -0.7 + Math.cos(a) * (1.12 + (i % 2) * 0.16); cicek(x, z, '#fbf8f4', n++); }
    // Çimdeki projektörler
    for (const [x, z] of [[-2.35, 1.85], [2.35, 1.85], [-2.9, 0.2]]) { const p = grupla(on, x, 0.32, z, Math.atan2(-x, -0.75 - z)); const k = IZ.kutu(0.3, 0.22, 0.07, '#23272a', DUZ); k.rotation.x = -0.45; p.add(koy(IZ.kutu(0.05, 0.1, 0.05, '#23272a', DUZ), 0, 0, 0), koy(k, 0, 0.08, 0)); }
    bayrak(g, 2.35, 1.1, 4.6);
    bayrak(g, -2.35, 1.1, 4.6);
    // Arkada alçak taş duvar, çit ve uzun ağaçlar
    g.add(koy(IZ.kutu(8.2, 0.34, 0.2, '#a8978b', { doku: 'siva' }), 0, 0.1, 3.98), koy(IZ.pahli(8.0, 0.4, 0.26, 0.08, '#3f6f38', { doku: 'yaprak' }), 0, 0.3, 4.16));
    for (const [x, z, b] of [[-3.7, 3.5, 1.7], [3.7, 3.5, 1.6], [-3.85, -3.8, 1.15], [3.85, -3.8, 1.15]]) cam(g, x, z, b, '#5c8050');
    return g;
  }

  // ---------- Bostanlı Yaya Köprüsü ve Gün Batımı Terası ----------
  // Orijin kıyı çizgisindedir: +z deniz.
  function bostanli() {
    const g = new THREE.Group();
    const tahta = ['#c9a26b', '#bb935c', '#d1ac77', '#b58a55'], celik = '#e9ecec', koyu = '#5a6068';
    const SERIT = { isik: '#ffcf80', guc: 1.3, doku: 'duz' };
    g.add(koy(IZ.kutu(12, 0.08, 4.8, '#e6dcc2', PARKE), 0.6, 0, -2.6));
    g.add(koy(golgesiz(IZ.kutu(9.0, 0.03, 0.85, '#84a066', CIM)), -0.9, 0.08, -4.5));
    // Gün batımı terası: suya inen geniş ahşap kademeler, tek tek tahtalar, altında ışık şeridi
    const kademe = (y, z, d, w, i) => {
      const n = Math.round(d / 0.24), e = d / n;
      g.add(koy(IZ.kutu(w - 0.1, 0.16, d - 0.04, '#7d6242', AHSAP), -1.8, y - 0.2, z));
      for (let k = 0; k < n; k++) g.add(koy(IZ.kutu(w, 0.06, e - 0.03, tahta[(k * 3 + i) % 4], AHSAP), -1.8, y - 0.05, z - d / 2 + (k + 0.5) * e));
      if (i) g.add(koy(golgesiz(IZ.kutu(w - 0.3, 0.03, 0.03, '#ffe2a8', SERIT)), -1.8, y - 0.09, z + d / 2 + 0.005));
    };
    kademe(0.55, -1.4, 2.0, 7.0, 0);
    for (let i = 0; i < 5; i++) kademe(0.45 - i * 0.2, 0.1 + i * 0.95, 0.96, 7.0 - i * 0.3, i + 1);
    for (const x of [-4.8, -2.8, -0.8, 1.2]) for (const z of [1.4, 2.7, 3.8]) g.add(koy(IZ.silindir(0.06, 0.07, 0.75, 7, koyu, METAL), x + (x < 0 ? 0.15 : -0.15) * (z > 3 ? 2 : 1), -0.95 + (3.8 - z) * 0.05, z));
    // Terasın arkasındaki ahşap sırtlık ve bitki kasaları
    for (let i = 0; i < 24; i++) if (i < 9 || i > 14) g.add(koy(IZ.kutu(0.2, 0.42 + (i % 3) * 0.05, 0.08, tahta[i % 4], AHSAP), -5.1 + i * 0.287, 0.55, -2.33));
    for (const x of [-4.4, 0.8]) {
      g.add(koy(IZ.kutu(1.3, 0.3, 0.4, '#8a6a46', AHSAP), x, 0.55, -2.0));
      for (let i = 0; i < 3; i++) cali(g, x - 0.4 + i * 0.4, 0.8, -2.0, 0.2, i % 2 ? '#7a9a64' : '#93b98a');
    }
    // Gün batımını izleyenler (oturan ve ayakta)
    const oturan = (x, y, z, renk) => {
      g.add(koy(IZ.pahli(0.2, 0.26, 0.15, 0.05, renk, DUZ), x, y, z));
      g.add(koy(IZ.kure(0.1, '#e8c4a0', DUZ), x, y + 0.36, z));
      g.add(koy(IZ.pahli(0.2, 0.09, 0.3, 0.03, '#3f4a56', DUZ), x, y + 0.01, z + 0.2));
      g.add(koy(IZ.kutu(0.18, 0.2, 0.08, '#3f4a56', DUZ), x, y - 0.17, z + 0.36));
    };
    [[-3.6, 0.45, 0.26, '#b04a3c'], [-3.25, 0.45, 0.26, '#4d6c8e'], [-2.2, 0.25, 1.21, '#4d6c8e'], [-0.6, 0.45, 0.26, '#c29a50'], [0.2, 0.05, 2.16, '#467b70'], [-0.12, 0.05, 2.16, '#9c5b7c'], [-3.0, 0.05, 2.16, '#9c5b7c'], [-1.6, -0.15, 3.1, '#8e5bb5']].forEach((q) => oturan(...q));
    // Dere ve taş kıyıları
    g.add(koy(golgesiz(IZ.kutu(1.9, 0.07, 4.9, '#4b8aa3', SU)), 4.6, 0.04, -2.55));
    for (const s of [-1, 1]) g.add(koy(IZ.kutu(0.18, 0.2, 4.9, '#cfc6ae', { doku: 'moloz' }), 4.6 + s * 1.02, 0.04, -2.55));
    // Yaya köprüsü: çelik kaburgalı kavisli döşeme; deniz tarafında oturma kademeleri
    const kx = 4.6, yay = (u) => 0.28 + (1 - u * u) * 0.62, N = 18;
    for (let i = 0; i < N; i++) {
      const u = -1 + (2 * (i + 0.5)) / N, x = kx + u * 2.05, egim = Math.atan((-2 * u * 0.62) / 2.05);
      const t = IZ.kutu(0.215, 0.06, 1.25, tahta[(i * 3) % 4], AHSAP);
      t.rotation.z = egim;
      g.add(koy(t, x, yay(u), -2.3));
      // Denize bakan basamaklı oturma sıraları
      for (let k = 0; k < 3; k++) {
        const y = yay(u) - 0.06 - k * 0.17, al = 0.3;
        if (Math.abs(u) > 0.92 - k * 0.12) continue;
        const b = IZ.kutu(0.215, 0.05, al - 0.02, tahta[(i + k) % 4], AHSAP);
        b.rotation.z = egim;
        g.add(koy(b, x, y - 0.06, -1.52 + k * al));
      }
    }
    for (const [z, d, r] of [[-2.93, 0, 0.07], [-1.68, 0, 0.07], [-0.78, 0.44, 0.06]]) {
      const n = [];
      for (let i = 0; i <= 10; i++) { const u = (-1 + i / 5) * (d ? 0.72 : 1); n.push([kx + u * 2.05, yay(u) - 0.1 - d, z]); }
      g.add(IZ.boru(n, r, celik, METAL));
    }
    for (let i = -3; i <= 3; i++) {
      const u = i * 0.22;
      g.add(uzuv([kx + u * 2.05, yay(u) - 0.1, -2.93], [kx + u * 2.05, yay(u) - 0.1, -1.68], 0.03, 0.03, celik, METAL));
      g.add(uzuv([kx + u * 2.05, yay(u) - 0.12, -1.68], [kx + u * 2.05, yay(u) - 0.54, -0.78], 0.035, 0.03, celik, METAL));
    }
    // Kara tarafında ince korkuluk
    const ust = [];
    for (let i = 0; i <= 12; i++) {
      const u = -1 + i / 6, x = kx + u * 2.05;
      ust.push([x, yay(u) + 0.52, -2.95]);
      g.add(koy(IZ.kutu(0.03, 0.52, 0.03, celik, DUZ), x, yay(u), -2.95));
    }
    g.add(IZ.boru(ust, 0.03, '#a8794c', AHSAP));
    g.add(IZ.boru(ust.map(([x, y, z]) => [x, y - 0.24, z]), 0.012, celik, DUZ));
    g.add(IZ.boru(ust.map(([x, y]) => [x, y - 0.55, -1.63]), 0.02, '#ffe2a8', SERIT));
    oturan(4.1, yay(-0.24) - 0.08, -1.5, '#9c5b7c');
    oturan(4.9, yay(0.15) - 0.25, -1.2, '#c29a50');
    kisi(g, 5.5, yay(0.44) + 0.06, -2.4, '#3d8b7d');
    // Bisiklet yolu ve bisikletli
    g.add(koy(golgesiz(IZ.kutu(8.8, 0.03, 0.55, '#a56a5e', { doku: 'asfalt' })), -0.9, 0.07, -3.5));
    for (let i = 0; i < 11; i++) g.add(koy(golgesiz(IZ.kutu(0.36, 0.012, 0.03, '#ffffff', DUZ)), -4.9 + i * 0.8, 0.1, -3.5));
    const bis = grupla(g, -2.4, 0.1, -3.6);
    for (const x of [-0.27, 0.27]) {
      bis.add(koy(halka(0.17, 0.02, '#2e3338', DUZ, 14), x, 0.18, 0));
      for (let i = 0; i < 3; i++) { const c = IZ.kutu(0.34, 0.01, 0.01, '#c9d0d4', DUZ); c.rotation.z = (i * PI) / 3; bis.add(koy(c, x, 0.18, 0)); }
    }
    [[[-0.27, 0.18, 0], [-0.1, 0.42, 0]], [[-0.1, 0.42, 0], [0.18, 0.44, 0]], [[-0.27, 0.18, 0], [0, 0.18, 0]], [[0, 0.18, 0], [-0.1, 0.46, 0]], [[0, 0.18, 0], [0.18, 0.44, 0]], [[0.27, 0.18, 0], [0.16, 0.56, 0]]].forEach(([a, b]) => bis.add(uzuv(a, b, 0.018, 0.018, '#b04a3c', DUZ)));
    bis.add(uzuv([-0.1, 0.5, 0], [0.04, 0.86, 0], 0.08, 0.075, '#46719c', DUZ));
    bis.add(uzuv([0.04, 0.8, 0.07], [0.18, 0.58, 0.08], 0.025, 0.02, '#46719c', DUZ));
    bis.add(uzuv([-0.08, 0.5, 0.05], [0.04, 0.2, 0.06], 0.045, 0.03, '#3f4a56', DUZ));
    bis.add(koy(IZ.kure(0.1, '#e8c4a0', DUZ), 0.08, 0.98, 0));
    bis.add(koy(IZ.kure(0.105, '#d8b85e', DUZ, true), 0.08, 1.0, 0));
    for (const x of [-5.0, 1.9, 6.3]) lamba(g, x, 0.08, -4.0, 1.7);
    agac(g, 2.6, -3.9, 0.75);
    agac(g, 6.35, -1.2, 0.65);
    kisi(g, -4.6, 0.55, -1.4, '#c29a50');
    kisi(g, -1.2, 0.55, -1.6, '#4d6c8e');
    kisi(g, -0.9, 0.55, -1.5, '#b04a3c');
    bank(g, 0.4, 0.1, -4.5);
    bank(g, -3.6, 0.1, -4.5);
    guvercin(g, -4.7, 0.45, 0.2, 1.0);
    guvercin(g, 1.2, 0.55, -0.7, 3.0);
    // Açıkta yelkenli
    const tekne = grupla(g, 3.2, -0.62, 3.6, 0.5);
    const gvd = new THREE.Shape();
    gvd.moveTo(-0.72, -0.2);
    gvd.lineTo(0.2, -0.26);
    gvd.quadraticCurveTo(0.6, -0.18, 0.82, 0);
    gvd.quadraticCurveTo(0.6, 0.18, 0.2, 0.26);
    gvd.lineTo(-0.72, 0.2);
    tekne.add(ag(new THREE.ExtrudeGeometry(gvd, { depth: 0.28, bevelEnabled: false, curveSegments: 5 }).rotateX(-PI / 2), '#f8f8f4', DUZ));
    const kus = ag(new THREE.ExtrudeGeometry(gvd, { depth: 0.07, bevelEnabled: false, curveSegments: 5 }).rotateX(-PI / 2), '#467b70', DUZ);
    kus.scale.set(1.03, 1, 1.06);
    tekne.add(koy(kus, 0, 0.17, 0));
    tekne.add(koy(IZ.pahli(0.5, 0.14, 0.28, 0.05, '#c9a26b', AHSAP), -0.1, 0.28, 0));
    tekne.add(koy(IZ.silindir(0.015, 0.025, 1.9, 6, '#dddddd', DUZ), 0.14, 0.28, 0));
    const yelken = (n) => ag(new THREE.ExtrudeGeometry(new THREE.Shape(n.map((q) => new THREE.Vector2(q[0], q[1]))), { depth: 0.02, bevelEnabled: false }), '#ffffff', DUZ);
    tekne.add(koy(yelken([[0, 0], [0, 1.55], [-0.2, 1.0], [-0.72, 0]]), 0.1, 0.5, 0));
    tekne.add(koy(yelken([[0, 0], [0.55, -0.12], [0, 1.25]]), 0.19, 0.5, 0));
    return g;
  }

  // ---------- Latife Hanım Köşkü ----------
  // Pembe sıvalı, sade iki katlı köşk: taş söveli pencereler, koyu panjurlar, basık kiremit çatı, demir korkuluklu merdiven.
  function latifeKosku() {
    const g = new THREE.Group();
    const duvar = '#dfb9a4', tas = '#d5cbb6', beyaz = '#eeeae0', pan = '#4a3530', demir = '#2b2f33';
    const W = 6.0, D = 4.2, cz = 0.7, H = 3.7, y0 = 0.1;
    g.add(IZ.kutu(8.2, 0.1, 7.6, '#7f9a5f', CIM));
    g.add(koy(IZ.kutu(W + 0.1, 0.72, D + 0.1, '#d9b19c', SIVA), 0, y0, cz));
    g.add(koy(IZ.kutu(W, H, D, duvar, SIVA), 0, y0, cz));
    g.add(koy(IZ.kutu(W + 0.16, 0.08, D + 0.16, tas, DUZ), 0, y0 + 0.72, cz));
    // Geniş beyaz kademeli saçak silmesi ve basık çatı
    for (let i = 0; i < 4; i++) g.add(koy(IZ.kutu(W + 0.08 + i * 0.13, 0.09, D + 0.08 + i * 0.13, beyaz, DUZ), 0, y0 + H - 0.28 + i * 0.09, cz));
    kirmaCati(g, 0, y0 + H + 0.08, cz, W + 0.66, 0.62, D + 0.66, '#a8644c');
    baca(g, 1.9, y0 + H + 0.3, cz + 0.5, 0.65, '#c99f8a');
    baca(g, -1.9, y0 + H + 0.3, cz + 0.7, 0.65, '#c99f8a');
    const lento = (p, x, y, w) => {
      p.add(koy(IZ.kutu(w, 0.07, 0.12, tas, DUZ), x, y, 0.04));
      p.add(koy(IZ.kutu(w + 0.1, 0.05, 0.17, tas, DUZ), x, y + 0.07, 0.06));
    };
    // Ön cephe: üstte altı pencere, altta kapının iki yanında ikişer pencere
    const on = grupla(g, 0, 0, cz - D / 2, PI);
    for (const x of [-2.45, -1.5, -0.55, 0.55, 1.5, 2.45]) {
      pencere(on, x, 2.45, 0.42, 0.82, { sove: tas, soveO: DUZ, dogra: '#e6e2d8', kayit: 2 });
      lento(on, x, 3.36, 0.62);
    }
    for (const x of [-2.3, -1.25, 1.25, 2.3]) {
      panjur(on, x, 1.1, 0.5, 0.92, pan, tas);
      lento(on, x, 2.12, 0.72);
      on.add(koy(golgesiz(IZ.kutu(0.36, 0.22, 0.02, '#4a4640', DUZ)), x, 0.38, 0.055));
      on.add(koy(cerceve(0.36, 0.22, 0.06, 0.05, tas, DUZ), x, 0.38, 0.05));
      for (let k = 0; k < 4; k++) on.add(koy(golgesiz(IZ.kutu(0.015, 0.22, 0.02, '#b7b2a6', DUZ)), x - 0.13 + k * 0.087, 0.38, 0.075));
    }
    kapi(on, 0, 0.82, 0.7, 1.28, '#39332f', { camli: true, sove: tas });
    for (const s of [-1, 1]) on.add(koy(IZ.kutu(0.13, 1.42, 0.14, tas, DUZ), s * 0.5, 0.8, 0.04));
    lento(on, 0, 2.24, 1.2);
    on.add(koy(IZ.kutu(0.3, 0.2, 0.02, '#2f2c28', DUZ), 0.78, 1.55, 0.01));
    // Mermer merdiven ve kıvrık demir korkuluk
    for (let i = 0; i < 7; i++) g.add(koy(IZ.kutu(1.15 + i * 0.05, 0.103, 0.2, '#c5c0b4', MERMER), 0, 0.82 - (i + 1) * 0.103, cz - D / 2 - 0.42 - i * 0.2));
    g.add(koy(IZ.kutu(1.15, 0.72, 0.36, '#c5c0b4', MERMER), 0, y0, cz - D / 2 - 0.16));
    for (const s of [-1, 1]) {
      g.add(koy(levha(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1.45, 0), new THREE.Vector2(0, 0.72)]), 0.08, '#b9b4a8', TAS), s * 0.62 - 0.04, y0, cz - D / 2 - 0.32, PI / 2));
      const Y = (k) => 0.82 - k * 0.103, Z = (k) => cz - D / 2 - 0.3 - k * 0.2;
      g.add(IZ.boru([[s * 0.55, Y(0) + 0.5, cz - D / 2], [s * 0.55, Y(0) + 0.5, Z(0)], [s * 0.57, Y(3.5) + 0.5, Z(3.5)], [s * 0.72, Y(7) + 0.5, Z(7)]], 0.022, demir, DUZ));
      for (let k = 0; k <= 14; k++) g.add(koy(IZ.silindir(0.011, 0.011, 0.5, 4, demir, DUZ), s * (0.55 + Math.pow(k / 14, 3) * 0.17), Y(k / 2), Z(k / 2)));
    }
    // Yan ve arka yüzler
    for (const [x, z, r, xs] of [[W / 2, cz, PI / 2, [-1.3, 0, 1.3]], [-W / 2, cz, -PI / 2, [-1.3, 0, 1.3]], [0, cz + D / 2, 0, [-2.2, -0.9, 0.9, 2.2]]]) {
      const p = grupla(g, x, 0, z, r);
      xs.forEach((u) => {
        panjur(p, u, 2.45, 0.44, 0.85, pan, tas);
        lento(p, u, 3.38, 0.64);
        panjur(p, u, 1.1, 0.48, 0.9, pan, tas);
        lento(p, u, 2.1, 0.68);
      });
    }
    // Bahçe: taş yol, çift kollu fenerler, tanıtım panoları, selviler, alçak çit
    g.add(koy(golgesiz(IZ.kutu(1.2, 0.03, 1.1, '#d8d3c6', PARKE)), 0, 0.1, -3.25));
    for (const s of [-1, 1]) {
      const f = grupla(g, s * 0.95, 0.1, -2.75);
      f.add(IZ.torna([[0.07, 0], [0.07, 0.1], [0.03, 0.18], [0.025, 1.55], [0.05, 1.6], [0, 1.62]], 7, demir, DUZ));
      for (const e of [-1, 1]) {
        f.add(IZ.boru([[0, 1.35, 0], [e * 0.13, 1.33, 0], [e * 0.18, 1.45, 0]], 0.014, demir, DUZ));
        f.add(koy(IZ.silindir(0.055, 0.035, 0.13, 6, '#fff3c4', { isik: '#ffdf8a', guc: 1.4 }), e * 0.18, 1.46, 0));
        f.add(koy(IZ.koni(0.075, 0.08, 6, demir, DUZ), e * 0.18, 1.59, 0));
      }
      const cit = grupla(g, s * 2.35, 0.1, -3.72);
      cit.add(IZ.kutu(3.3, 0.14, 0.12, '#cfc7b4', TAS));
      korkuluk(cit, -1.62, 1.62, 0.14, 0, 0.42, demir, 0.18);
      cicekTarhi(g, s * 1.9, 0.1, -2.0, 1.5, 0.34, ['#b04a3c', '#f2a0c0', '#ffffff']);
      g.add(koy(IZ.silindir(0.02, 0.025, 2.1, 6, '#c9cdd0', DUZ), s * 0.22 + 2.6, 0.1, -2.6));
      g.add(koy(IZ.kutu(0.1, 0.5, 0.05, '#c8202c', DUZ), s * 0.22 + 2.6, 1.6, -2.6));
    }
    for (const [x, z] of [[-1.9, -2.9], [-2.75, -2.75]]) {
      g.add(koy(IZ.kutu(0.6, 0.6, 0.04, '#3c4248', DUZ), x, 0.45, z, 0.25));
      for (const s of [-0.26, 0.26]) g.add(koy(IZ.kutu(0.04, 1.0, 0.05, '#2f343a', DUZ), x + s, 0.1, z - s * 0.25));
    }
    IZ.parca.selvi(g, -3.6, 0.1, -2.4, 1.25);
    IZ.parca.selvi(g, 3.65, 0.1, -2.3, 1.35);
    cam(g, 3.6, 3.0, 1.1);
    agac(g, -3.6, 2.9, 0.95, '#4b7348');
    bank(g, 3.55, 0.1, 0.4, -PI / 2);
    return g;
  }

  // ---------- Bornova Büyük Park ----------
  function buyukPark() {
    const g = new THREE.Group();
    const yol = '#e6dcc2';
    g.add(IZ.silindir(5.25, 5.25, 0.1, 40, '#84a066', CIM));
    g.add(koy(golgesiz(IZ.kutu(10.2, 0.03, 0.9, yol, PARKE)), 0, 0.1, 0));
    g.add(koy(golgesiz(IZ.kutu(0.9, 0.034, 10.2, yol, PARKE)), 0, 0.1, 0));
    g.add(koy(golgesiz(IZ.silindir(2.1, 2.1, 0.045, 32, yol, PARKE)), 0, 0.1, 0));
    // Mermer havuz, iki kademeli fıskiye, ördekler
    g.add(koy(IZ.torna([[1.42, 0], [1.42, 0.22], [1.48, 0.28], [1.48, 0.36], [1.26, 0.36], [1.24, 0.2], [0, 0.2]], 32, '#e3dccd', MERMER), 0, 0.1, 0));
    g.add(koy(golgesiz(IZ.silindir(1.25, 1.25, 0.03, 32, '#4b8aa3', SU)), 0, 0.38, 0));
    g.add(koy(IZ.torna([[0.24, 0], [0.2, 0.1], [0.09, 0.18], [0.08, 0.5], [0.5, 0.66], [0.54, 0.74], [0.1, 0.7], [0.07, 1.05], [0.24, 1.16], [0.26, 1.22], [0, 1.2]], 20, '#efece4', MERMER), 0, 0.35, 0));
    for (let i = 0; i < 8; i++) {
      const p = grupla(g, 0, 0, 0, (i * PI) / 4);
      p.add(IZ.boru([[0, 1.55, 0], [0.12, 1.95, 0], [0.32, 1.7, 0], [0.42, 1.1, 0]], 0.018, '#e6f6fc', SU));
      p.add(IZ.boru([[0.52, 1.08, 0], [0.68, 1.0, 0], [0.8, 0.42, 0]], 0.02, '#e6f6fc', SU));
    }
    for (const [x, z, a] of [[0.85, 0.55, 0.5], [-0.9, -0.45, 2.4], [0.3, -1.0, 4]]) {
      const o = grupla(g, x, 0.41, z, a), gv = IZ.kure(0.1, '#ffffff', DUZ);
      gv.scale.set(1.5, 0.75, 0.95);
      o.add(koy(gv, 0, 0.04, 0));
      o.add(koy(IZ.kure(0.055, '#3f8a45', DUZ), 0.14, 0.15, 0));
      o.add(koy(IZ.kutu(0.06, 0.02, 0.04, '#f0b429', DUZ), 0.21, 0.14, 0));
    }
    // Müzik köşkü
    const ck = grupla(g, -2.75, 0.1, -2.65), beyaz = '#fbf7ef';
    ck.add(IZ.silindir(1.2, 1.25, 0.12, 8, '#d6cfc0', MERMER));
    ck.add(koy(IZ.silindir(1.08, 1.12, 0.12, 8, '#e9e1d2', AHSAP), 0, 0.12, 0));
    for (let i = 0; i < 8; i++) {
      const p = grupla(ck, 0, 0.24, 0, (i * PI) / 4 + PI / 8);
      p.add(koy(IZ.silindir(0.045, 0.055, 1.35, 7, beyaz, DUZ), 0, 0, 0.95));
      const q = grupla(ck, 0, 0.24, 0, (i * PI) / 4), yari = 0.95 * Math.sin(PI / 8), uz = 0.95 * Math.cos(PI / 8);
      const s = new THREE.Shape();
      s.moveTo(-yari, 0); s.lineTo(yari, 0); s.lineTo(yari, -0.28); s.quadraticCurveTo(0, 0.08, -yari, -0.28);
      q.add(koy(levha(s, 0.03, beyaz, DUZ), 0, 1.35, uz));
      if (i !== 1) korkuluk(q, -yari + 0.05, yari - 0.05, 0, uz, 0.4, beyaz, 0.12);
    }
    ck.add(koy(IZ.torna([[1.25, 0], [1.28, 0.05], [0.9, 0.32], [0.45, 0.58], [0.16, 0.86], [0.05, 1.0], [0.07, 1.06], [0, 1.16]], 8, '#b06a50', KIREMIT), 0, 1.59, 0));
    ck.add(koy(IZ.kure(0.09, '#d9b23c', DUZ), 0, 2.78, 0));
    // Ayfer Feray Açıkhava Tiyatrosu: yarım daire oturma kademeleri ve sahne
    const ti = grupla(g, 2.85, 0.1, -2.75, -PI / 4);
    for (let i = 0; i < 4; i++) {
      const r1 = 0.75 + i * 0.26, s = new THREE.Shape();
      s.absarc(0, 0, r1 + 0.26, 0.12, PI - 0.12, false);
      s.absarc(0, 0, r1, PI - 0.12, 0.12, true);
      s.closePath();
      ti.add(ag(new THREE.ExtrudeGeometry(s, { depth: 0.14 * (i + 1), bevelEnabled: false, curveSegments: 14 }).rotateX(-PI / 2), i % 2 ? '#d9d2c3' : '#e9e3d5', { doku: 'beton' }));
      for (let k = 0; k < 3 + i * 2; k++) if (rast(i * 7 + k) < 0.55) {
        const a = 0.35 + (k * (PI - 0.7)) / (2 + i * 2), r = r1 + 0.13;
        ti.add(koy(IZ.pahli(0.13, 0.17, 0.1, 0.03, ['#9c5b7c', '#4d6c8e', '#c29a50', '#467b70'][(i + k) % 4], DUZ), Math.cos(a) * r, 0.14 * (i + 1), -Math.sin(a) * r));
        ti.add(koy(IZ.kure(0.065, '#e8c4a0', DUZ), Math.cos(a) * r, 0.14 * (i + 1) + 0.23, -Math.sin(a) * r));
      }
    }
    ti.add(koy(IZ.pahli(1.7, 0.16, 0.8, 0.03, '#a8794c', AHSAP), 0, 0, 0.45));
    for (const s of [-1, 1]) ti.add(koy(IZ.kutu(0.07, 1.15, 0.07, '#3a3f45', DUZ), s * 0.8, 0.1, 0.8));
    ti.add(koy(IZ.kutu(1.7, 0.08, 0.1, '#3a3f45', DUZ), 0, 1.22, 0.8));
    ti.add(koy(IZ.kutu(1.54, 0.95, 0.03, '#8a2f3a', DUZ), 0, 0.24, 0.82));
    for (let i = 0; i < 4; i++) ti.add(koy(IZ.kutu(0.1, 0.08, 0.1, '#fff3c4', KADRAN), -0.6 + i * 0.4, 1.14, 0.74));
    // Oyun alanı: salıncak, kaydırak, tahterevalli
    const oy = grupla(g, 2.75, 0.1, 2.75, PI / 4);
    oy.add(golgesiz(IZ.silindir(1.25, 1.25, 0.03, 24, '#d99a6a', DUZ)));
    for (const x of [-0.95, 0.25]) for (const s of [-1, 1]) oy.add(uzuv([x, 0, s * 0.35 - 0.4], [x, 1.2, -0.4], 0.035, 0.03, '#46719c', DUZ));
    oy.add(uzuv([-0.95, 1.2, -0.4], [0.25, 1.2, -0.4], 0.035, 0.035, '#46719c', DUZ));
    for (const x of [-0.62, -0.08]) {
      for (const s of [-0.09, 0.09]) oy.add(koy(IZ.kutu(0.012, 0.82, 0.012, '#555555', DUZ), x + s, 0.36, -0.4));
      oy.add(koy(IZ.kutu(0.24, 0.04, 0.14, '#c29a50', DUZ), x, 0.34, -0.4));
    }
    const kay = grupla(oy, 0.75, 0, 0.1);
    for (const x of [-0.14, 0.14]) for (const z of [-0.4, -0.12]) kay.add(koy(IZ.kutu(0.04, 0.75, 0.04, '#b04a3c', DUZ), x, 0, z));
    kay.add(koy(IZ.kutu(0.34, 0.04, 0.34, '#d8b85e', DUZ), 0, 0.72, -0.26));
    kay.add(koy(IZ.piramit(0.44, 0.26, 0.44, '#b04a3c', DUZ), 0, 1.15, -0.26));
    for (const x of [-0.14, 0.14]) for (const z of [-0.4, -0.12]) kay.add(koy(IZ.kutu(0.03, 0.42, 0.03, '#b04a3c', DUZ), x, 0.75, z));
    for (const x of [-0.13, 0, 0.13]) kay.add(IZ.boru([[x, 0.74, -0.08], [x, 0.5, 0.15], [x, 0.16, 0.5], [x, 0.08, 0.75]], x ? 0.03 : 0.06, x ? '#d9a92c' : '#d8b85e', DUZ));
    const tah = IZ.pahli(1.2, 0.05, 0.16, 0.02, '#4f8562', DUZ);
    tah.rotation.z = 0.2;
    oy.add(koy(tah, -0.4, 0.27, 0.6));
    oy.add(koy(IZ.silindir(0.05, 0.12, 0.26, 8, '#3a3f45', DUZ), -0.4, 0, 0.6));
    kisi(oy, -0.4, 0, 1.0, '#9c5b7c');
    // Çınarlar, banklar, lambalar, tarhlar
    [[-2.7, 2.7, 1.35], [-3.95, 1.45, 1.05], [-1.45, 4.0, 1.05], [-4.3, -1.35, 0.95], [-1.3, -4.3, 0.95], [1.25, 4.5, 0.85], [4.45, 1.25, 0.85], [4.6, -1.15, 0.8], [1.15, -4.55, 0.8]]
      .forEach(([x, z, s], i) => agac(g, x, z, s, ['#597f4a', '#4b7348', '#688d55'][i % 3]));
    for (const [x, z, a] of [[1.75, 0.62, PI], [-1.75, -0.62, 0], [0.62, -1.75, -PI / 2], [-0.62, 1.75, PI / 2]]) bank(g, x, 0.14, z, a);
    for (const [x, z] of [[1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) lamba(g, x, 0.1, z, 1.45);
    cicekTarhi(g, 3.2, 0.1, 0.72, 1.6, 0.32, ['#b04a3c', '#d8b85e']);
    cicekTarhi(g, -3.2, 0.1, -0.72, 1.6, 0.32, ['#d8b85e', '#9c5b7c']);
    cicekTarhi(g, 0.72, 0.1, 3.2, 0.32, 1.6, ['#ffffff', '#b04a3c']);
    cicekTarhi(g, -0.72, 0.1, -3.2, 0.32, 1.6, ['#9c5b7c', '#ffffff']);
    kisi(g, -0.2, 0.13, 2.6, '#4d6c8e');
    kisi(g, -2.75, 0.34, -2.65, '#c29a50');
    kisi(g, 3.0, 0.13, -0.1, '#467b70');
    kisi(g, 0.15, 0.13, -3.3, '#9c5b7c');
    return g;
  }

  // ---------- Ege Üniversitesi ----------
  // Rektörlüğün yerleştiği tarihi "Büyük Ev", yanında fakülte bloğu ve kampüs kapısı.
  function egeUniversitesi() {
    const g = new THREE.Group();
    const duvar = '#e8dbbd', beyaz = '#fdf9f0', cati = '#a8644c', mavi = '#36608f', yol = '#e6dcc2';
    g.add(IZ.kutu(10.6, 0.1, 8.6, '#8a9f6b', CIM));
    g.add(koy(golgesiz(IZ.kutu(1.4, 0.03, 3.6, yol, PARKE)), 0, 0.1, -2.5));
    g.add(koy(golgesiz(IZ.kutu(8.6, 0.034, 1.1, yol, PARKE)), 0, 0.1, -0.95));
    // Büyük Ev (rektörlük)
    const ev = grupla(g, -2.6, 0.1, 1.6);
    ev.add(IZ.kutu(4.5, 0.3, 3.1, '#d2c4a4', TAS));
    ev.add(koy(IZ.kutu(4.4, 2.6, 3.0, duvar, SIVA), 0, 0.3, 0));
    ev.add(koy(IZ.kutu(4.5, 0.1, 3.1, beyaz, DUZ), 0, 1.58, 0));
    koseTasi(ev, 0, 0.3, 0, 4.4, 1.25, 3.0, beyaz);
    koseTasi(ev, 0, 1.68, 0, 4.4, 1.22, 3.0, beyaz);
    oluk(ev, 0, 0.3, 0, 4.4, 2.6, 3.0, '#e3ddcc');
    silme(ev, 0, 2.9, 0, 4.4, 3.0, 0.14, beyaz, DUZ, 0.22);
    kirmaCati(ev, 0, 3.07, 0, 4.75, 0.95, 3.35, cati);
    for (const [cx, cz, ry, xs] of [[0, -1.5, PI, [-1.75, -1.0, 0, 1.0, 1.75]], [0, 1.5, 0, [-1.6, -0.55, 0.55, 1.6]], [2.2, 0, PI / 2, [-0.85, 0, 0.85]], [-2.2, 0, -PI / 2, [-0.85, 0, 0.85]]]) {
      const p = grupla(ev, cx, 0, cz, ry);
      xs.forEach((x) => {
        const on = cz < 0;
        if (!(on && Math.abs(x) < 1.1)) pencere(p, x, 0.55, 0.38, 0.82, { sove: beyaz, soveO: DUZ, dogra: beyaz, kepenk: '#5b7f8c', t: 0.05 });
        pencere(p, x, 1.88, 0.38, 0.8, { sove: beyaz, soveO: DUZ, dogra: beyaz, kepenk: on && Math.abs(x) > 1.1 ? 0 : '#5b7f8c', t: 0.05 });
      });
    }
    kapi(grupla(ev, 0, 0, -1.5, PI), 0, 0.3, 0.6, 1.05, '#5a3b2a', { camli: true, sove: beyaz });
    // Sütunlu, alınlıklı giriş revakı
    ev.add(koy(IZ.kutu(2.3, 0.28, 0.95, '#e6dfcf', MERMER), 0, 0, -1.95));
    basamak(ev, 0, 0, -2.55, 1.6, 3);
    for (const x of [-0.95, -0.42, 0.42, 0.95]) sutun(ev, x, 0.28, -2.28, 0.075, 1.32, beyaz, 10);
    ev.add(koy(IZ.pahli(2.35, 0.16, 1.05, 0.03, beyaz, DUZ), 0, 1.6, -1.95));
    ev.add(koy(IZ.besikCati(2.4, 0.5, 1.0, cati, KIREMIT), 0, 1.76, -1.95));
    const al = new THREE.Shape([new THREE.Vector2(-1.12, 0), new THREE.Vector2(1.12, 0), new THREE.Vector2(0, 0.46)]);
    ev.add(koy(levha(al, 0.06, beyaz, DUZ), 0, 1.76, -2.49));
    for (const s of [-1, 1]) {
      ev.add(uzuv([s * 1.22, 1.78, -2.5], [0, 2.29, -2.5], 0.045, 0.045, beyaz, DUZ));
      baca(ev, s * 1.2, 3.45, 0.3, 0.75);
    }
    // Fakülte bloğu: düşey kanatlı cam cephe, mavi merdiven kulesi
    const fk = grupla(g, 2.9, 0.1, 1.8), orgu = camOrgusu();
    fk.add(IZ.kutu(3.6, 4.4, 2.6, '#e8edf0', { doku: 'beton' }));
    for (let i = 0; i < 4; i++) {
      const y = 0.35 + i * 1.02;
      katCami(orgu, { m: [2.9, 0.1, 1.8], w: 3.6, d: 2.6, y, h: 0.68, kolW: 9, kolD: 6, renkler: ['#4f7fa8', '#5b8cb4', '#47759c'], isik: 0.55, sicak: { isik: '#ffe2a0', doku: 'cam', puruz: 0.3 }, tohum: i * 9 + 40 });
      for (const s of [-1, 1]) {
        fk.add(koy(IZ.kutu(3.66, 0.07, 0.24, beyaz, DUZ), 0, y + 0.7, s * 1.36));
        for (let k = 0; k <= 9; k++) fk.add(koy(IZ.kutu(0.05, 0.7, 0.14, beyaz, DUZ), -1.8 + k * 0.4, y, s * 1.36));
      }
      for (let k = 0; k <= 6; k++) fk.add(koy(IZ.kutu(0.1, 0.7, 0.05, beyaz, DUZ), 1.83, y, -1.3 + (k * 2.6) / 6));
    }
    orgu.bitir(g);
    fk.add(koy(IZ.pahli(3.85, 0.16, 2.85, 0.04, '#c9d2d8', DUZ), 0, 4.4, 0));
    fk.add(koy(IZ.kutu(0.55, 4.85, 2.8, mavi, SIVA), -1.95, 0, 0));
    for (let i = 0; i < 6; i++) fk.add(koy(camYuzu(0.26, 0.5).rotateY(-PI / 2), -2.25, 0.5 + i * 0.7, 0.0));
    for (const z of [-1, 1]) for (let i = 0; i < 6; i++) grupla(fk, -1.95, 0, z * 1.4, z < 0 ? PI : 0).add(koy(camYuzu(0.24, 0.4), 0, 0.6 + i * 0.7, 0.025));
    kapi(grupla(fk, 0, 0, -1.49, PI), 0, 0, 1.0, 0.85, '#2b3a4a', { camli: true, sove: beyaz });
    fk.add(koy(IZ.pahli(1.7, 0.08, 0.8, 0.03, mavi, DUZ), 0, 0.98, -1.75));
    for (const x of [-0.75, 0.75]) fk.add(koy(IZ.silindir(0.035, 0.035, 0.98, 7, '#8f9ba3', DUZ), x, 0, -2.05));
    fk.add(koy(IZ.pahli(1.0, 0.4, 0.8, 0.04, '#aeb7bc', METAL), 0.8, 4.56, 0.3));
    for (let i = 0; i < 3; i++) { const p = IZ.kutu(0.55, 0.03, 0.7, '#24426a', DUZ); p.rotation.x = -0.4; fk.add(koy(p, -1.2 + i * 0.62, 4.72, -0.5)); }
    fk.add(koy(IZ.silindir(0.015, 0.02, 1.2, 4, '#6d747a', DUZ), 1.5, 4.56, 0.9));
    // Kampüs kapısı ve amblem
    const kp = grupla(g, 0, 0.1, -3.8, PI);
    for (const s of [-1, 1]) {
      kp.add(koy(IZ.pahli(0.7, 0.24, 0.7, 0.04, '#d6cfc0', MERMER), s * 1.4, 0, 0));
      kp.add(koy(IZ.kutu(0.46, 1.96, 0.46, beyaz, TAS), s * 1.4, 0.24, 0));
      kp.add(koy(IZ.kutu(0.1, 1.6, 0.03, mavi, DUZ), s * 1.4, 0.45, 0.24));
      kp.add(koy(IZ.kutu(1.2, 0.5, 0.2, '#e9e1d2', TAS), s * 2.25, 0, 0));
      korkuluk(kp, s * 2.25 - 0.55, s * 2.25 + 0.55, 0.5, 0, 0.35, '#30353a', 0.15);
    }
    kp.add(koy(IZ.pahli(3.8, 0.42, 0.62, 0.05, beyaz, MERMER), 0, 2.2, 0));
    for (const s of [1, -1]) {
      const p = grupla(kp, 0, 0, 0, s < 0 ? PI : 0);
      p.add(koy(IZ.kutu(2.9, 0.22, 0.03, mavi, DUZ), 0, 2.3, 0.32));
      yazi(p, 'EGE ÜNİVERSİTESİ', 0, 2.34, 0.345, 0.12, '#ffffff', KADRAN);
      const d = IZ.silindir(0.3, 0.3, 0.06, 20, mavi, DUZ);
      p.add(koy(d.rotateX(PI / 2), 0, 2.94, 0.0));
      p.add(koy(halka(0.3, 0.035, beyaz, DUZ, 20), 0, 2.94, 0.06));
      p.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.19, 5), '#ffffff', DUZ)), 0, 2.94, 0.085));
    }
    bayrak(g, -3.4, -3.7, 3.4);
    [[3.9, -2.9, 1.0], [2.4, -3.0, 0.85], [-4.4, -2.5, 0.9], [4.75, -0.3, 0.75], [0.15, 3.6, 0.85]].forEach(([x, z, s], i) => agac(g, x, z, s, i % 2 ? '#688d55' : '#4b7348'));
    cam(g, -4.8, 3.75, 0.95);
    cam(g, 4.75, 3.75, 0.95);
    // Yerleşke: süs havuzu, lambalar, banklar, öğrenciler
    g.add(koy(IZ.torna([[0.6, 0], [0.6, 0.18], [0.65, 0.22], [0.65, 0.28], [0.52, 0.28], [0.5, 0.16], [0, 0.16]], 20, '#e3dccd', MERMER), 0, 0.1, -0.95));
    g.add(koy(golgesiz(IZ.silindir(0.51, 0.51, 0.02, 20, '#4b8aa3', SU)), 0, 0.3, -0.95));
    for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(IZ.boru([[0, 0.3, -0.95], [Math.cos(a) * 0.14, 0.85, -0.95 + Math.sin(a) * 0.14], [Math.cos(a) * 0.38, 0.34, -0.95 + Math.sin(a) * 0.38]], 0.016, '#e6f6fc', SU)); }
    for (const z of [-3.0, -1.9]) for (const x of [-0.95, 0.95]) lamba(g, x, 0.1, z, 1.4);
    bank(g, 2.9, 0.1, -1.75);
    bank(g, -3.3, 0.1, -1.75);
    cicekTarhi(g, -1.9, 0.1, -2.4, 1.3, 0.34, ['#b04a3c', '#d8b85e', '#ffffff']);
    cicekTarhi(g, 1.9, 0.1, -2.4, 1.3, 0.34, ['#d8b85e', '#b04a3c', '#ffffff']);
    kisi(g, 0.3, 0.13, -2.6, '#9c5b7c');
    kisi(g, -0.25, 0.13, -1.95, '#4d6c8e');
    kisi(g, 1.7, 0.13, -0.8, '#c29a50');
    kisi(g, -1.4, 0.13, -0.85, '#467b70');
    kisi(g, 2.5, 0.13, -0.95, '#b04a3c');
    return g;
  }

  Object.assign((IZ.yapilar = IZ.yapilar || {}), {
    'kulturpark': kulturpark,
    'cumhuriyet-agaci': cumhuriyetAgaci,
    'alsancak-gari': alsancakGari,
    'folkart': folkart,
    'mistral': mistral,
    'ege-perla': egePerla,
    'basmane-gari': basmaneGari,
    'elhamra': elhamra,
    'ataturk-muzesi': ataturkMuzesi,
    'havagazi': havagazi,
    'karsiyaka-iskele': karsiyakaIskele,
    'zubeyde-hanim': zubeyde,
    'bostanli': bostanli,
    'latife-kosku': latifeKosku,
    'buyuk-park': buyukPark,
    'ege-universitesi': egeUniversitesi
  });
})();
