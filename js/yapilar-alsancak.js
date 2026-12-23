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
    C: [[1, 0.95, 0.3, 1], [0.3, 1, 0, 0.6], [0, 0.6, 0, 0.35], [0, 0.35, 0.3, 0], [0.3, 0, 1, 0.05]], E: [[0, 0, 0, 1], [0, 1, 0.9, 1], [0, 0.5, 0.75, 0.5], [0, 0, 0.9, 0]],
    F: [[0, 0, 0, 1], [0, 1, 0.9, 1], [0, 0.5, 0.75, 0.5]], G: [[1, 0.95, 0.3, 1], [0.3, 1, 0, 0.5], [0, 0.5, 0.3, 0], [0.3, 0, 1, 0.05], [1, 0.05, 1, 0.45], [1, 0.45, 0.6, 0.45]],
    H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], I: [[0.5, 0, 0.5, 1]], K: [[0, 0, 0, 1], [0, 0.42, 1, 1], [0.35, 0.6, 1, 0]], L: [[0, 0, 0, 1], [0, 0, 0.9, 0]],
    M: [[0, 0, 0, 1], [0, 1, 0.5, 0.35], [0.5, 0.35, 1, 1], [1, 1, 1, 0]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], O: [[0.3, 0, 0, 0.5], [0, 0.5, 0.3, 1], [0.3, 1, 0.7, 1], [0.7, 1, 1, 0.5], [1, 0.5, 0.7, 0], [0.7, 0, 0.3, 0]],
    P: [[0, 0, 0, 1], [0, 1, 0.9, 0.95], [0.9, 0.95, 0.9, 0.5], [0.9, 0.5, 0, 0.45]], R: [[0, 0, 0, 1], [0, 1, 0.9, 0.95], [0.9, 0.95, 0.9, 0.5], [0.9, 0.5, 0, 0.45], [0.4, 0.45, 1, 0]],
    S: [[1, 0.95, 0.15, 1], [0.15, 1, 0.05, 0.55], [0.05, 0.55, 0.95, 0.45], [0.95, 0.45, 0.85, 0], [0.85, 0, 0, 0.05]], T: [[0.5, 0, 0.5, 1], [0, 1, 1, 1]],
    U: [[0, 1, 0, 0.2], [0, 0.2, 0.5, 0], [0.5, 0, 1, 0.2], [1, 0.2, 1, 1]], V: [[0, 1, 0.5, 0], [0.5, 0, 1, 1]], Y: [[0, 1, 0.5, 0.5], [1, 1, 0.5, 0.5], [0.5, 0.5, 0.5, 0]], Z: [[0, 1, 1, 1], [1, 1, 0, 0], [0, 0, 1, 0]]
  };
  HARF['İ'] = HARF.I.concat([[0.5, 1.15, 0.5, 1.27]]);
  HARF['Ş'] = HARF.S.concat([[0.5, -0.08, 0.42, -0.26]]);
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

  // Cam cephe örgüsü: binlerce cam panoyu malzemeye göre tek ağda toplar
  function camOrgusu() {
    const kume = new Map();
    return {
      // m merkezli, ry dönüşlü kütlenin yuz numaralı cephesine (0:+z 1:+x 2:-z 3:-x) pano koyar
      pano(m, ry, yuz, x, y, uzak, w, h, renk, o) {
        const anahtar = renk + (o ? o.isik : '');
        if (!kume.has(anahtar)) kume.set(anahtar, { renk, o, k: [], n: [] });
        const c = kume.get(anahtar), a = ry + (yuz * PI) / 2, C = Math.cos(a), S = Math.sin(a);
        const nokta = (px, py) => [m[0] + px * C + uzak * S, m[1] + py, m[2] - px * S + uzak * C];
        const A = nokta(x - w / 2, y), B = nokta(x + w / 2, y), D = nokta(x + w / 2, y + h), E = nokta(x - w / 2, y + h);
        c.k.push(...A, ...B, ...D, ...A, ...D, ...E);
        for (let i = 0; i < 6; i++) c.n.push(S, 0, C);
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
    // Lozan Kapısı: ince dikmeler üstünde yatay tabla ve ışıklı fuar kuşağı
    const lozan = grupla(g, 0, 0, -7.0, PI);
    for (const s of [-1, 1]) {
      lozan.add(koy(IZ.pahli(0.5, 2.5, 0.5, 0.06, beyaz, MERMER), s * 1.35, 0, 0));
      lozan.add(koy(IZ.kutu(0.12, 3.4, 0.7, kirmizi, DUZ), s * 1.72, 0, 0));
      lozan.add(koy(IZ.kutu(0.56, 0.12, 0.56, celik, DUZ), s * 1.35, 0.3, 0));
      lozan.add(koy(IZ.kutu(0.5, 1.5, 0.4, '#efe4cc', SIVA), s * 2.1, 0, 0));
      lozan.add(koy(camYuzu(0.3, 0.45), s * 2.1, 0.7, 0.22));
    }
    lozan.add(koy(IZ.pahli(3.6, 0.3, 0.9, 0.06, beyaz, MERMER), 0, 2.5, 0));
    lozan.add(koy(IZ.kutu(2.5, 0.24, 0.94, '#2f4d6b', DUZ), 0, 2.53, 0));
    for (const r of [0, PI]) yazi(grupla(lozan, 0, 0, 0, r), 'İZMİR FUARI', 0, 2.56, 0.485, 0.15, '#fff6d8', KADRAN);
    for (let i = 0; i < 5; i++) {
      lozan.add(koy(IZ.silindir(0.02, 0.02, 0.8, 4, celik, DUZ), -1.2 + i * 0.6, 2.8, 0));
      lozan.add(koy(IZ.kutu(0.3, 0.2, 0.02, i % 2 ? '#ffffff' : '#e30a17', DUZ), -1.04 + i * 0.6, 3.36, 0));
    }
    // Basmane Kapısı: yuvarlak kemerli taş kapı
    const basmane = grupla(g, -7.0, 0, 0, -PI / 2);
    basmane.add(IZ.kemerli(2.6, 2.5, 0.5, 1.5, 2.0, '#efe4cc', TAS));
    silme(basmane, 0, 2.5, 0, 2.6, 0.5, 0.1, beyaz, MERMER, 0.26);
    for (const s of [-1, 1]) {
      basmane.add(koy(IZ.pahli(0.55, 2.0, 0.7, 0.05, '#e3d6b8', TAS), s * 1.5, 0, 0));
      basmane.add(koy(IZ.kure(0.2, '#fff3c4', KADRAN), s * 1.5, 2.2, 0));
    }
    // Paraşüt Kulesi: revaklı giriş holü
    g.add(koy(IZ.silindir(2.05, 2.15, 0.12, 28, '#d9d2c3', MERMER), 0, 0.12, 0));
    g.add(koy(IZ.silindir(1.5, 1.5, 0.95, 24, beyaz, SIVA), 0, 0.24, 0));
    for (let i = 0; i < 12; i++) {
      const p = grupla(g, 0, 0, 0, (i * PI) / 6);
      p.add(koy(IZ.silindir(0.07, 0.08, 0.95, 8, beyaz, MERMER), 0.48, 0.24, 1.78));
      if (i !== 6) p.add(koy(camYuzu(0.52, 0.62), 0, 0.42, 1.515));
      else kapi(grupla(p, 0, 0, 1.49), 0, 0.24, 0.6, 0.8, '#7a5038', { camli: true });
    }
    g.add(koy(IZ.torna([[1.5, 0], [2.1, 0], [2.2, 0.06], [2.2, 0.2], [2.05, 0.24], [0.9, 0.5]], 28, beyaz, SIVA), 0, 1.19, 0));
    g.add(koy(halka(2.2, 0.045, kirmizi, DUZ, 28).rotateX(PI / 2), 0, 1.33, 0));
    // Yukarı incelen gövde, düşey kaburgalar, kırmızı bilezikler
    const yaricap = (y) => 0.86 - 0.36 * Math.pow((y - 1.5) / 8, 0.7);
    const profil = [];
    for (let i = 0; i <= 8; i++) profil.push([yaricap(1.5 + i), 1.5 + i]);
    g.add(IZ.torna(profil.concat([[0.8, 9.8], [1.35, 10.02], [1.62, 10.08], [1.62, 10.26], [0, 10.26]]), 20, beyaz, { doku: 'beton' }));
    for (let i = 0; i < 8; i++) {
      const p = grupla(g, 0, 0, 0, (i * PI) / 4);
      for (let k = 0; k < 4; k++) p.add(uzuv([0, 1.5 + k * 2, yaricap(1.5 + k * 2) + 0.01], [0, 3.5 + k * 2, yaricap(3.5 + k * 2) + 0.01], 0.05, 0.05, '#ffffff', DUZ));
      p.add(uzuv([0, 9.4, 0.5], [0, 10.05, 1.4], 0.04, 0.03, '#ffffff', DUZ));
      if (i % 2) [2.7, 4.6, 6.5, 8.3].forEach((y) => {
        const q = grupla(g, 0, y, 0, (i * PI) / 4 + PI / 8);
        q.add(koy(camYuzu(0.15, 0.5), 0, 0, yaricap(y) + 0.02));
        q.add(koy(cerceve(0.15, 0.5, 0.04, 0.05, '#d9d2c3', DUZ), 0, 0, yaricap(y) - 0.015));
      });
    }
    for (const y of [3.5, 5.6, 7.7]) g.add(koy(IZ.silindir(yaricap(y) + 0.09, yaricap(y) + 0.09, 0.16, 20, kirmizi, DUZ), 0, y, 0));
    // Seyir katı: korkuluk, camlı kabin, külah
    g.add(koy(halka(1.63, 0.05, kirmizi, DUZ, 24).rotateX(PI / 2), 0, 10.17, 0));
    for (const y of [10.55, 10.8]) g.add(koy(halka(1.54, 0.022, celik, DUZ, 24).rotateX(PI / 2), 0, y, 0));
    for (let i = 0; i < 16; i++) g.add(koy(IZ.silindir(0.02, 0.02, 0.56, 4, celik, DUZ), Math.cos((i * PI) / 8) * 1.54, 10.26, Math.sin((i * PI) / 8) * 1.54));
    g.add(koy(IZ.silindir(0.62, 0.62, 1.25, 16, beyaz, SIVA), 0, 10.26, 0));
    for (let i = 0; i < 8; i++) grupla(g, 0, 10.55, 0, (i * PI) / 4).add(koy(camYuzu(0.3, 0.6), 0, 0, 0.632));
    g.add(koy(IZ.torna([[0.62, 0], [0.86, 0.02], [0.86, 0.1], [0.5, 0.26], [0.16, 0.55], [0.06, 0.8], [0, 0.82]], 20, kirmizi, METAL), 0, 11.5, 0));
    // Paraşüt kolları: üçgen kafes kiriş, gergi, çekme halkası
    for (let i = 0; i < 3; i++) {
      const kol = grupla(g, 0, 11.35, 0, (i * PI * 2) / 3);
      kol.add(uzuv([0.4, 0.3, 0], [3.05, 0.3, 0], 0.035, 0.03, celik, METAL));
      for (const s of [-0.1, 0.1]) kol.add(uzuv([0.4, 0.05, s], [3.05, 0.26, s * 0.4], 0.028, 0.02, celik, METAL));
      for (let k = 0; k < 6; k++) kol.add(uzuv([0.5 + k * 0.42, k % 2 ? 0.3 : 0.08 + k * 0.03, 0], [0.92 + k * 0.42, k % 2 ? 0.11 + k * 0.03 : 0.3, 0], 0.015, 0.015, celik, METAL));
      kol.add(uzuv([0, 1.0, 0], [2.4, 0.32, 0], 0.012, 0.012, '#555555', DUZ));
      kol.add(koy(IZ.silindir(0.012, 0.012, 0.75, 4, '#555555', DUZ), 2.9, -0.45, 0));
      kol.add(koy(halka(0.2, 0.02, kirmizi, DUZ, 12).rotateX(PI / 2), 2.9, -0.46, 0));
    }
    g.add(koy(IZ.silindir(0.02, 0.025, 1.2, 5, '#555555', DUZ), 0, 12.25, 0));
    g.add(koy(IZ.kutu(0.6, 0.38, 0.03, '#e30a17', DUZ), 0.32, 13.05, 0));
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
  // Bronz gövdede Anadolu uygarlıklarının kabartma kuşakları, tepede uçar gibi duran atlılar.
  function cumhuriyetAgaci() {
    const g = new THREE.Group();
    const tunc = '#8a6f47', koyu = '#6b5638', altin = '#d9b23c', T = { metal: 0.35, puruz: 0.5, doku: 'metal' };
    g.add(IZ.silindir(3.2, 3.3, 0.1, 36, '#e2dbcb', PARKE));
    [[2.75, '#d8cfbd'], [2.35, '#e6dfcf'], [1.95, '#d8cfbd']].forEach(([r, k], i) => g.add(koy(IZ.silindir(r, r + 0.03, 0.12, 36, k, MERMER), 0, 0.1 + i * 0.12, 0)));
    g.add(koy(IZ.torna([[1.45, 0], [1.45, 0.12], [1.3, 0.2], [1.2, 0.42], [1.28, 0.5], [0, 0.5]], 28, '#cfc7b6', MERMER), 0, 0.46, 0));
    // Gövde: birbirine dolanan kalın bronz damarlar
    g.add(koy(IZ.torna([[0.95, 0], [0.72, 0.5], [0.6, 1.4], [0.55, 2.8], [0.62, 3.7], [0.5, 4.2], [0.28, 4.7], [0, 5.1]], 16, koyu, T), 0, 0.9, 0));
    const uclar = [];
    for (let i = 0; i < 9; i++) {
      const a0 = (i * PI * 2) / 9, n = [];
      for (let k = 0; k <= 5; k++) {
        const a = a0 + k * 0.2, r = [1.12, 0.82, 0.68, 0.62, 0.66, 0.85][k];
        n.push([Math.cos(a) * r, 0.92 + k * 0.76, Math.sin(a) * r]);
      }
      const b = a0 + 1.15, R = i % 3 === 0 ? 1.35 : 2.15, Y = i % 3 === 0 ? 7.15 : 6.1 + (i % 3) * 0.3;
      n.push([Math.cos(b) * R * 0.72, Y - 0.75, Math.sin(b) * R * 0.72], [Math.cos(b) * R, Y, Math.sin(b) * R]);
      g.add(IZ.boru(n, 0.15, i % 2 ? tunc : '#977a50', T));
      uclar.push([Math.cos(b) * R, Y, Math.sin(b) * R, b]);
      // Yan dallar ve yapraklar
      for (const s of [-1, 1]) {
        const c = b + s * 0.42, u = [Math.cos(c) * R * 1.02, Y - 0.25 + s * 0.15, Math.sin(c) * R * 1.02];
        g.add(uzuv([Math.cos(b) * R * 0.7, Y - 0.78, Math.sin(b) * R * 0.7], u, 0.08, 0.04, tunc, T));
        for (let y = 0; y < 3; y++) {
          const yp = IZ.kure(0.2, rast(i * 9 + y + s) < 0.35 ? altin : '#7d8f62', T);
          yp.scale.set(1.35, 0.22, 0.75);
          yp.rotation.set(rast(i + y) * 1.4 - 0.7, -c + y, 0.4 * s);
          g.add(koy(yp, u[0] + (rast(i * 5 + y) - 0.5) * 0.5, u[1] - 0.05 + y * 0.12, u[2] + (rast(i * 3 + y * 7) - 0.5) * 0.5));
        }
      }
    }
    // Kabartma kuşakları: Hitit, Selçuklu, Osmanlı ve Cumhuriyet
    [1.55, 2.4, 3.25, 4.05].forEach((y, k) => {
      const r = 0.8 - k * 0.03;
      for (const dy of [-0.06, 0.52]) g.add(koy(halka(r + 0.06, 0.035, altin, T, 24).rotateX(PI / 2), 0, y + dy, 0));
      for (let i = 0; i < 10; i++) {
        const p = grupla(g, 0, y, 0, (i * PI) / 5 + k * 0.3);
        p.add(koy(IZ.pahli(0.34, 0.46, 0.1, 0.03, koyu, T), 0, 0, r - 0.04));
        p.add(koy(IZ.kutu(0.11 + (k % 2) * 0.05, 0.26, 0.06, '#b08f58', T), 0, 0.04, r + 0.03));
        p.add(koy(IZ.kure(0.05, '#b08f58', T), 0, 0.36, r + 0.03));
      }
    });
    // On atlı: dal uçlarında dokuz, tepede bir
    uclar.concat([[0, 7.35, 0, 0.6]]).forEach(([x, y, z, b], i) => {
      const at = grupla(g, x, y, z, -b), r = i === 9 ? altin : '#a5874f';
      at.rotation.z = 0.24;
      const gv = IZ.kure(0.2, r, T);
      gv.scale.set(1.7, 0.8, 0.75);
      at.add(koy(gv, 0, 0.06, 0));
      at.add(uzuv([0.24, 0.1, 0], [0.44, 0.42, 0], 0.09, 0.06, r, T));
      at.add(uzuv([0.4, 0.42, 0], [0.62, 0.34, 0], 0.065, 0.04, r, T));
      for (const s of [-0.08, 0.08]) {
        at.add(uzuv([0.24, 0.0, s], [0.58, -0.14, s], 0.04, 0.025, r, T));
        at.add(uzuv([-0.24, 0.0, s], [-0.58, -0.18, s], 0.045, 0.025, r, T));
      }
      at.add(uzuv([-0.3, 0.12, 0], [-0.66, 0.14, 0], 0.05, 0.01, koyu, T));
      at.add(uzuv([-0.04, 0.18, 0], [0.02, 0.5, 0], 0.09, 0.07, tunc, T));
      at.add(koy(IZ.kure(0.075, tunc, T), 0.04, 0.6, 0));
      at.add(uzuv([0.02, 0.44, 0.06], [0.24, 0.72, 0.1], 0.03, 0.02, tunc, T));
    });
    // Meydan: yazıt taşları, projektörler, çiçek tarhları, güvercinler
    for (let i = 0; i < 5; i++) {
      const p = grupla(g, 0, 0, 0, (i * PI * 2) / 5 + 0.63);
      p.add(koy(IZ.pahli(0.9, 0.62, 0.26, 0.04, '#cfc7b6', MERMER), 0, 0.22, 2.55));
      p.add(koy(IZ.kutu(0.7, 0.4, 0.03, '#4a4f55', DUZ), 0, 0.33, 2.685));
      for (let k = 0; k < 3; k++) p.add(koy(IZ.kutu(0.5 - k * 0.1, 0.03, 0.01, '#d9c9a0', DUZ), 0, 0.62 - k * 0.09, 2.705));
      const q = grupla(g, 0, 0, 0, (i * PI * 2) / 5 + 1.26);
      q.add(koy(IZ.pahli(0.2, 0.14, 0.2, 0.03, '#3a3f45', DUZ), 0, 0.46, 1.7));
      q.add(koy(IZ.kutu(0.14, 0.03, 0.14, '#fff3c4', { isik: '#ffdf8a', guc: 1.6 }), 0, 0.6, 1.7));
    }
    [[-2.6, 0.9, 1], [2.7, -0.6, 3], [0.6, 2.9, 5], [-0.9, -2.9, 2]].forEach(([x, z, a]) => guvercin(g, x, 0.1, z, a));
    kisi(g, 2.3, 0.22, -1.8, '#9c5b7c');
    kisi(g, 2.6, 0.22, -1.5, '#4d6c8e');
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

  // ---------- Alsancak Garı ----------
  function alsancakGari() {
    const g = new THREE.Group();
    const duvar = '#dfcda6', tas = '#d9c49a', cati = '#b06a50';
    g.add(koy(golgesiz(IZ.kutu(11.4, 0.08, 6.0, '#d6cbb4', PARKE)), 0.3, 0, -0.2));
    // Yan kanatlar ve yüksek orta salon
    const kanat = (x, w) => {
      g.add(koy(IZ.kutu(w, 0.3, 3.3, '#b9a67f', TAS), x, 0, 0));
      g.add(koy(IZ.kutu(w - 0.06, 2.4, 3.2, duvar, TAS), x, 0.3, 0));
      silme(g, x, 2.7, 0, w - 0.06, 3.2, 0.12, tas, DUZ, 0.34);
      koseTasi(g, x, 0.3, 0, w - 0.06, 2.4, 3.2, '#f4ead0');
      oluk(g, x, 0.3, 0, w - 0.06, 2.4, 3.2);
    };
    kanat(-2.35, 3.1);
    kanat(3.95, 3.1);
    kirmaCati(g, -2.35, 2.87, 0, 3.4, 1.05, 3.55, cati);
    kirmaCati(g, 3.95, 2.87, 0, 3.4, 1.05, 3.55, cati);
    g.add(koy(IZ.kutu(3.3, 0.3, 3.7, '#b9a67f', TAS), 0.8, 0, 0));
    g.add(koy(IZ.kutu(3.2, 3.2, 3.6, duvar, TAS), 0.8, 0.3, 0));
    koseTasi(g, 0.8, 0.3, 0, 3.2, 3.2, 3.6, '#f4ead0');
    silme(g, 0.8, 3.5, 0, 3.2, 3.6, 0.12, tas, DUZ, 0.34);
    g.add(koy(IZ.besikCati(3.5, 1.0, 3.9, cati, KIREMIT), 0.8, 3.67, 0));
    g.add(uzuv([0.8, 4.68, -1.97], [0.8, 4.68, 1.97], 0.06, 0.06, '#bd7d61', DUZ));
    // Orta cephe: vitraylı büyük kemer, alınlıkta gül pencere, giriş
    for (const yz of [-1, 1]) {
      const p = grupla(g, 0.8, 0, yz * 1.8, yz < 0 ? PI : 0);
      const vitray = ['#5d8aa6', '#c98a4c', '#5d8aa6', '#c98a4c', '#5d8aa6'];
      p.add(koy(cerceve(1.9, 1.75, 0.13, 0.12, '#f4ead0', TAS, 'yuvarlak'), 0, 1.55, 0));
      p.add(koy(camYuzu(1.9, 1.75, 'yuvarlak'), 0, 1.55, 0.03));
      vitray.forEach((r, i) => {
        const c = PI * (i / 5 + 0.1);
        p.add(uzuv([0, 2.35, 0.05], [Math.cos(c) * 0.93, 2.35 + Math.sin(c) * 0.93, 0.05], 0.018, 0.018, '#f4ead0', DUZ));
        const dilim = new THREE.RingGeometry(0.5, 0.74, 4, 1, (i * PI) / 5 + 0.36, PI / 5 - 0.08);
        if (i < 4) p.add(koy(golgesiz(ag(dilim, r, { isik: r, doku: 'cam', puruz: 0.3 })), 0, 2.35, 0.04));
      });
      for (const x of [-0.48, 0, 0.48]) p.add(koy(IZ.kutu(0.04, 0.85, 0.04, '#f4ead0', DUZ), x, 1.5, 0.05));
      p.add(koy(IZ.kutu(1.9, 0.05, 0.05, '#f4ead0', DUZ), 0, 2.33, 0.05));

      const u = new THREE.Shape([new THREE.Vector2(-1.72, 0), new THREE.Vector2(1.72, 0), new THREE.Vector2(0, 0.98)]);
      p.add(koy(levha(u, 0.1, '#e8d8b4', DUZ), 0, 3.67, 0.08));
      const gul = IZ.silindir(0.24, 0.24, 0.05, 14, CAM, SICAK);
      p.add(koy(gul.rotateX(PI / 2), 0, 4.0, 0.16));
      p.add(koy(halka(0.27, 0.05, '#f4ead0', DUZ, 14), 0, 4.0, 0.2));
      kapi(p, 0, 0.3, 0.8, 1.05, '#5a3b2a', { camli: true });
      for (const s of [-1, 1]) {
        kapi(p, s * 1.08, 0.3, 0.42, 0.95, '#5a3b2a', { camli: true });
        const e = uzuv([s * 1.94, 3.68, 0.17], [0, 4.76, 0.17], 0.07, 0.07, '#f4ead0', DUZ);
        p.add(e);
      }
    }
    // Kanat pencereleri
    for (const yz of [-1, 1]) for (const cx of [-2.35, 3.95]) {
      const p = grupla(g, cx, 0, yz * 1.6, yz < 0 ? PI : 0);
      for (const x of [-0.98, 0, 0.98]) {
        pencere(p, x, 0.85, 0.52, 1.35, { kemer: 'yuvarlak', sove: '#f4ead0', dogra: '#efe6d2', t: 0.1 });
        p.add(koy(IZ.pahli(0.14, 0.2, 0.14, 0.03, '#f4ead0', DUZ), x, 2.2, 0.05));
      }
    }
    pencere(grupla(g, 5.47, 0, 0, PI / 2), -0.7, 0.85, 0.52, 1.35, { kemer: 'yuvarlak', sove: '#f4ead0', t: 0.1 });
    pencere(grupla(g, 5.47, 0, 0, PI / 2), 0.7, 0.85, 0.52, 1.35, { kemer: 'yuvarlak', sove: '#f4ead0', t: 0.1 });
    // Dökme demir giriş saçağı ve üstündeki gar levhası
    const levhasi = grupla(g, 0.8, 0, -2.9, PI);
    levhasi.add(koy(IZ.kutu(2.3, 0.3, 0.05, '#2b3a4a', DUZ), 0, 1.52, 0));
    yazi(levhasi, 'ALSANCAK GARI', 0, 1.595, 0.035, 0.15, '#f6efe0', KADRAN);
    g.add(koy(IZ.kutu(3.0, 0.07, 1.05, '#7f8f92', METAL), 0.8, 1.42, -2.42));
    g.add(koy(IZ.kutu(3.06, 0.16, 0.04, '#4f6a5c', DUZ), 0.8, 1.3, -2.95));
    for (let i = 0; i <= 14; i++) g.add(koy(IZ.koni(0.06, 0.12, 4, '#4f6a5c', DUZ).rotateX(PI), 0.8 - 1.47 + i * 0.21, 1.31, -2.95));
    for (const x of [-0.6, 2.2]) g.add(koy(IZ.torna([[0.1, 0], [0.1, 0.14], [0.05, 0.22], [0.045, 1.1], [0.1, 1.3]], 8, '#4f6a5c', DUZ), x, 0.08, -2.85));
    basamak(g, 0.8, 0.08, -2.05, 3.2, 2);
    for (const x of [-3.2, -1.4, 3.1, 4.8]) baca(g, x, 3.3, 0.7, 0.75);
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
    lamba(g, 4.0, 0.08, -2.7, 1.5);
    agac(g, 5.7, -2.4, 0.85, '#688d55');
    cicekTarhi(g, -2.4, 0.08, -2.1, 1.8, 0.3, ['#b04a3c', '#ffffff']);
    cicekTarhi(g, 4.0, 0.08, -2.1, 1.8, 0.3, ['#d8b85e', '#ffffff']);
    return g;
  }

  // ---------- Folkart Towers ----------
  // İkiz kuleler: üst kısım düz cam prizma, alt üçte birlik bölüm beyaz balkon bantlarıyla dalgalanır.
  function folkart() {
    const g = new THREE.Group();
    const camlar = ['#557f9f', '#658fae', '#7aa2be', '#94b7cd', '#b3cddb'], beyaz = '#f4f7f9', koyu = '#5b6f80';
    const OFIS = { isik: '#ffdf9a', guc: 1.1, doku: 'cam', puruz: 0.3 }, SERIT = { isik: '#ffffff', guc: 1.2, doku: 'duz' };
    g.add(IZ.kutu(13.0, 0.08, 8.6, '#d4d0c2', PARKE));
    const orgu = camOrgusu();
    // Podyum: beyaz bantlı, geri çekilen çarşı ve otopark katları
    for (let i = 0; i < 3; i++) {
      const w = 12.0 - i * 0.9, d = 6.8 - i * 0.5, y = 0.08 + i * 0.6;
      g.add(koy(IZ.pahli(w, 0.42, d, 0.12, koyu, DUZ), 0, y, 0.4));
      katCami(orgu, { m: [0, 0, 0.4], w: w - 0.3, d, y, h: 0.4, kolW: 16, kolD: 9, renkler: ['#557f9f', '#7aa2be'], isik: 0.3, sicak: OFIS, tohum: i + 60 });
      g.add(koy(IZ.pahli(w + 0.3, 0.18, d + 0.3, 0.06, beyaz, DUZ), 0, y + 0.42, 0.4));
      for (let x = -w / 2 + 0.3; x < w / 2; x += 0.86) g.add(koy(IZ.kutu(0.05, 0.42, 0.1, beyaz, DUZ), x, y, 0.4 - d / 2 - 0.06));
    }
    const H = 20, n = 40, kh = H / n, w = 3.0, d = 2.3, dalga = 0.42, taban = 1.86;
    [[-3.0, 0.9], [3.0, 0.0]].forEach(([tx, tz], kn) => {
      const kule = grupla(g, tx, taban, tz), kayma = (t) => (t < dalga ? Math.sin((t / dalga) * PI * 2) * 0.42 : 0);
      const n0 = Math.ceil(n * dalga);
      for (let i = 0; i < n; i++) {
        const y = i * kh, ox = kayma(i / n), alt = i < n0;
        if (alt) kule.add(koy(IZ.kutu(w, kh, d, koyu, DUZ), ox, y, 0));
        katCami(orgu, { m: [tx + ox, taban, tz], w, d, y, h: kh, kolW: 9, kolD: 5, renkler: camlar, isik: 0.3, sicak: OFIS, tohum: i * 3 + kn * 400 });
        if (alt) {
          // Dalgalı balkon tablası, cam korkuluk ve ayırıcılar
          kule.add(koy(IZ.pahli(w + 0.44, 0.11, d + 0.44, 0.1, beyaz, DUZ), ox, y + kh - 0.11, 0));
          for (const s of [-1, 1]) kule.add(koy(IZ.kutu(w + 0.3, 0.14, 0.03, '#a9cbe0', DUZ), ox, y + (i ? 0 : 0.02), s * (d / 2 + 0.17)));
          if (i % 2) for (const s of [-1, 1]) for (const x of [i % 4 === 1 ? -0.75 : 0.75]) kule.add(koy(IZ.kutu(0.05, kh - 0.11, 0.18, beyaz, DUZ), ox + x, y, s * (d / 2 + 0.1)));
        } else if (i % 2 === 0) {
          kule.add(koy(IZ.kutu(w + 0.1, 0.05, d + 0.1, '#c9d9e6', DUZ), 0, y, 0));
        }
        // Sağ kenardaki kesintisiz beyaz kanat dalgayı izler
        for (const s of [-1, 1]) kule.add(koy(IZ.kutu(0.2, kh, 0.42, beyaz, DUZ), ox + w / 2 + 0.12, y, s * (d / 2 - 0.09)));
        kule.add(koy(IZ.kutu(0.14, 0.1, d - 0.5, beyaz, DUZ), ox + w / 2 + 0.09, y + kh - 0.1, 0));
        if (alt) {
          for (const e of [-1, 1]) kule.add(koy(IZ.kutu(0.14, kh, 0.3, beyaz, DUZ), ox - w / 2 - 0.09, y, e * (d / 2 - 0.05)));
          kule.add(koy(IZ.kutu(0.03, 0.14, d - 0.4, '#a9cbe0', DUZ), ox - w / 2 - 0.18, y, 0));
        }
        if (i % (alt ? 1 : 4) === 0) for (const s of [-1, 1]) kule.add(koy(golgesiz(IZ.kutu(0.05, kh * (alt ? 0.8 : 3.8), 0.03, '#ffffff', SERIT)), ox + w / 2 + 0.12, y, s * (d / 2 + 0.13)));
      }
      const y0 = n0 * kh;
      kule.add(koy(IZ.kutu(w, H - y0, d, koyu, DUZ), 0, y0, 0));
      // Düşey giydirme cephe profilleri
      for (let i = 0; i <= 9; i += 3) for (const s of [-1, 1]) kule.add(koy(IZ.kutu(0.05, H - y0, 0.07, '#dbe6ee', DUZ), -w / 2 + (i * w) / 9, y0, s * (d / 2 + 0.03)));
      for (let i = 0; i <= 6; i += 3) kule.add(koy(IZ.kutu(0.07, H - y0, 0.05, '#dbe6ee', DUZ), -w / 2 - 0.03, y0, -d / 2 + (i * d) / 6));
      // Taç: yükselen beyaz kanat, eğik çerçeve, teknik kat ve ışıklı yazı
      kule.add(koy(IZ.kutu(0.2, 1.9, d + 0.24, beyaz, DUZ), w / 2 + 0.12, H, 0));
      kule.add(koy(IZ.kutu(0.14, 1.25, d + 0.24, beyaz, DUZ), -w / 2 - 0.02, H, 0));
      const ust = IZ.kutu(w + 0.36, 0.12, d + 0.24, beyaz, DUZ);
      ust.rotation.z = 0.2;
      kule.add(koy(ust, 0.02, H + 1.5, 0));
      kule.add(koy(IZ.kutu(w - 0.4, 0.95, d - 0.5, koyu, DUZ), 0, H, 0));
      for (let i = 1; i < 8; i++) for (const s of [-1, 1]) kule.add(koy(IZ.kutu(0.06, 1.24 + i * 0.07, 0.1, beyaz, DUZ), -w / 2 + (i * w) / 8, H, s * (d / 2 + 0.03)));
      for (const s of [-1, 1]) {
        const p = grupla(kule, 0, H - 0.62, s * (d / 2 + 0.07), s < 0 ? PI : 0);
        p.add(IZ.kutu(2.6, 0.46, 0.04, '#33424f', DUZ));
        yazi(p, 'FOLKART', 0, 0.1, 0.04, 0.27, '#ffffff', SERIT);
      }
      kule.add(koy(IZ.silindir(0.02, 0.03, 0.5, 5, '#8f9ba3', DUZ), w / 2 + 0.12, H + 1.9, 0));
      kule.add(koy(IZ.kure(0.08, '#ff5a4a', IKAZ), w / 2 + 0.12, H + 2.4 - 0.2, 0));
      // Kule eteğinden podyuma süzülen beyaz kanatlar
      kule.add(IZ.boru([[w / 2 + 0.1, 1.5, -d / 2], [w / 2 + 0.05, 0.9, -d / 2 - 0.5], [w / 2, 0.1, -d / 2 - 1.2], [w / 2, -0.55, -d / 2 - 1.75]], 0.09, beyaz, DUZ));
      kule.add(IZ.boru([[-w / 2, 1.0, -d / 2], [-w / 2, 0.5, -d / 2 - 0.4], [-w / 2, 0.04, -d / 2 - 0.9]], 0.08, beyaz, DUZ));
    });
    orgu.bitir(g);
    // Podyum bahçesi
    g.add(koy(IZ.pahli(2.5, 0.12, 4.8, 0.05, '#7f9f62', CIM), 0, taban, 0.6));
    for (const [x, z] of [[-0.7, -1.2], [0.6, -0.3], [-0.5, 0.8], [0.7, 1.7], [-0.6, 2.5]]) cali(g, x, taban + 0.1, z, 0.32);
    g.add(koy(golgesiz(IZ.kutu(0.4, 0.03, 4.4, '#e6dcc2', PARKE)), 0.05, taban + 0.12, 0.6));
    // Giriş: cam lobi, ince ayaklı saçak, palmiyeler, araçlar
    g.add(koy(IZ.pahli(2.8, 0.1, 1.0, 0.04, beyaz, DUZ), 0, 1.0, -3.35));
    const lobi = grupla(g, 0, 0.08, -3.05, PI);
    lobi.add(IZ.kutu(2.4, 0.9, 0.1, '#dbe6ee', DUZ));
    for (let i = 0; i < 5; i++) lobi.add(koy(camYuzu(0.42, 0.8, '', OFIS, '#9cc3d9'), -0.94 + i * 0.47, 0.04, 0.07));
    for (const x of [-1.2, 1.2]) g.add(koy(IZ.silindir(0.04, 0.05, 0.95, 8, '#8f9ba3', DUZ), x, 0.08, -3.7));
    for (const x of [-5.6, -3.4, 3.4, 5.6]) palmiye(g, x, 0.08, -3.75, 0.9);
    ['#b04a3c', '#f2f2ee', '#46719c', '#3f4a56'].forEach((r, i) => araba(g, -1.8 + i * 1.2, -4.05, r, 0));
    kisi(g, -0.4, 0.08, -3.5, '#4d6c8e');
    return g;
  }

  // ---------- Mistral İzmir ----------
  // Katlar yükseldikçe bir sağa bir sola döner; ofis kulesi camgöbeği cam, konut kulesi beyaz bantlıdır.
  function mistral() {
    const g = new THREE.Group();
    const beyaz = '#f2f5f7', camlar = ['#4d8583', '#5c9592', '#70a7a3', '#8bbab5', '#a9cdc8'];
    const OFIS = { isik: '#d8fff2', guc: 0.75, doku: 'cam', puruz: 0.3 }, MAVI = { isik: '#4f8fff', guc: 1.5, doku: 'duz' };
    const ucgen = (t, f, a) => Math.sin(t * PI * 2 * f) * a;
    g.add(IZ.kutu(10.6, 0.1, 7.8, '#d4d0c2', PARKE));
    // Alışveriş ve çarşı podyumu: vitrinler, ahşap güneş kırıcı kuşak, teras bahçesi
    g.add(koy(IZ.pahli(9.6, 1.0, 6.2, 0.08, '#dfe3e6', { doku: 'beton' }), 0, 0.1, 0.4));
    for (const [cx, cz, ry, en] of [[0, -2.7, PI, 9.2], [0, 3.5, 0, 9.2], [4.8, 0.4, PI / 2, 5.8], [-4.8, 0.4, -PI / 2, 5.8]]) {
      const p = grupla(g, cx, 0.1, cz, ry), n = Math.round(en / 0.62);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * (en / n);
        p.add(koy(camYuzu(en / n - 0.08, 0.56, '', SICAK), x, 0.06, 0.025));
        p.add(koy(IZ.kutu(0.05, 0.56, 0.08, beyaz, DUZ), x + en / n / 2, 0.06, 0.03));
      }
      p.add(koy(IZ.kutu(en, 0.05, 0.3, '#a8794c', AHSAP), 0, 0.64, 0.14));
    }
    yazi(grupla(g, 2.2, 0, -2.73, PI), 'MISTRAL', 0, 0.85, 0, 0.18, '#2f6fd1', MAVI);
    g.add(koy(IZ.pahli(9.3, 0.1, 5.9, 0.03, '#c9c1ac', PARKE), 0, 1.1, 0.4));
    for (const [x, z] of [[0.2, -1.6], [0.3, 2.7], [4.1, 2.6], [-4.2, 2.8], [4.2, -1.8]]) {
      g.add(koy(IZ.pahli(0.9, 0.16, 0.6, 0.04, '#7f9f62', CIM), x, 1.2, z));
      cali(g, x, 1.32, z, 0.26);
    }
    const orgu = camOrgusu();
    // Ofis kulesi: köşeleri kıvrılan cam gövde
    const ox = -2.4, oz = 0.5, y0 = 1.2, n = 36, kh = 0.597, W = 2.66;
    const ofis = grupla(g, ox, y0, oz);
    for (let i = 0; i < n; i++) {
      const a = ucgen((i + 0.5) / n, 1.5, 0.3);
      ofis.add(koy(IZ.pahli(W, kh, W, 0.12, '#5d7f7e', DUZ), 0, i * kh, 0, a));
      katCami(orgu, { m: [ox, y0, oz], ry: a, w: W - 0.24, d: W, y: i * kh, h: kh, kolW: 7, kolD: 0, renkler: camlar, isik: 0.34, sicak: OFIS, tohum: i * 5 });
      katCami(orgu, { m: [ox, y0, oz], ry: a, w: W, d: W - 0.24, y: i * kh, h: kh, kolW: 0, kolD: 7, renkler: camlar, isik: 0.34, sicak: OFIS, tohum: i * 5 + 1 });
      if (i % 3 === 0) ofis.add(koy(IZ.pahli(W + 0.1, 0.05, W + 0.1, 0.02, '#a6e0d8', DUZ), 0, i * kh, 0, a));
    }
    // Köşeler boyunca kıvrılan parlak profiller
    for (let s = 0; s < 4; s++) {
      const nk = [];
      for (let i = 0; i <= 18; i++) { const a = ucgen(i / 18, 1.5, 0.3) + PI / 4 + (s * PI) / 2, r = W * 0.688; nk.push([Math.sin(a) * r, (i * n * kh) / 18, Math.cos(a) * r]); }
      ofis.add(IZ.boru(nk, 0.05, '#d3f0eb', DUZ));
    }
    // Eğik taç ve anten
    const son = ucgen(1, 1.5, 0.3), Hk = n * kh, tac = grupla(ofis, 0, Hk, 0, son);
    tac.add(IZ.kutu(W - 0.6, 0.5, W - 0.6, '#5c6f74', DUZ));
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
      const u = -W / 2 + 0.06 + (i * (W - 0.12)) / 8;
      tac.add(koy(IZ.kutu(0.05, 0.62 + (u / W) * 0.4, 0.05, '#bfe6e0', DUZ), u, 0, s * (W / 2 - 0.05)));
      tac.add(koy(IZ.kutu(0.05, 0.62 + (s * 0.5) * 0.4, 0.05, '#bfe6e0', DUZ), s * (W / 2 - 0.05), 0, u));
    }
    const kapak = IZ.pahli(W + 0.12, 0.08, W + 0.12, 0.03, '#bfe6e0', DUZ);
    kapak.rotation.z = Math.atan(0.4 / W);
    tac.add(koy(kapak, 0, 0.6, 0));
    tac.add(koy(IZ.silindir(0.015, 0.03, 0.95, 5, '#6d747a', DUZ), 0.8, 0.7, 0.6));
    tac.add(koy(IZ.kure(0.08, '#ff5a4a', IKAZ), 0.8, 1.62, 0.6));
    for (const r of [0, PI]) {
      const p = grupla(ofis, 0, Hk - 0.95, 0, ucgen((n - 1.5) / n, 1.5, 0.3) + r);
      p.add(koy(halka(0.26, 0.05, '#2f6fd1', MAVI, 16), -0.72, 0.35, W / 2 + 0.08));
      yazi(p, 'MISTRAL', 0.42, 0.24, W / 2 + 0.08, 0.24, '#e8f1ff', MAVI);
    }
    // Konut kulesi: beyaz tablalar, cam korkuluklar
    const kx = 2.7, kz = 0.2, n2 = 28, kh2 = 0.545, konut = grupla(g, kx, y0, kz);
    for (let i = 0; i < n2; i++) {
      const a = ucgen((i + 0.5) / n2, 1.1, -0.34), y = i * kh2;
      konut.add(koy(IZ.kutu(1.94, kh2, 1.84, '#3f4f5a', DUZ), 0, y, 0, a));
      katCami(orgu, { m: [kx, y0, kz], ry: a, w: 1.94, d: 1.84, y, h: kh2 - 0.1, kolW: 5, kolD: 5, renkler: ['#64808f', '#7a95a2', '#93abb5'], isik: 0.4, sicak: SICAK, tohum: i * 7 + 900 });
      konut.add(koy(IZ.pahli(2.5, 0.12, 2.38, 0.1, beyaz, DUZ), 0, y + kh2 - 0.12, 0, a));
      const p = grupla(konut, 0, y, 0, a);
      if (i) for (const s of [-1, 1]) {
        p.add(koy(IZ.kutu(2.2, 0.15, 0.03, '#b5d3de', DUZ), 0, 0, s * 1.13));
        p.add(koy(IZ.kutu(0.03, 0.15, 2.08, '#b5d3de', DUZ), s * 1.19, 0, 0));
        p.add(koy(IZ.kutu(0.05, kh2 - 0.12, 0.24, beyaz, DUZ), s * (i % 2 ? 0.4 : 0.58), 0, 1.03));
        p.add(koy(IZ.kutu(0.05, kh2 - 0.12, 0.24, beyaz, DUZ), s * (i % 2 ? 0.58 : 0.4), 0, -1.03));
      }
    }
    const ku = grupla(konut, 0, n2 * kh2, 0, ucgen(1, 1.1, -0.34));
    ku.add(IZ.kutu(1.2, 0.5, 1.1, '#8fa0a8', DUZ));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) ku.add(koy(IZ.kutu(0.1, 0.9, 0.1, beyaz, DUZ), sx * 1.12, 0, sz * 1.06));
    for (let i = 0; i < 9; i++) ku.add(koy(IZ.kutu(0.08, 0.08, 2.3, beyaz, DUZ), -1.12 + i * 0.28, 0.9, 0));
    for (const s of [-1, 1]) ku.add(koy(IZ.kutu(2.42, 0.1, 0.1, beyaz, DUZ), 0, 0.92, s * 1.1));
    orgu.bitir(g);
    // Giriş meydanı
    g.add(koy(IZ.pahli(3.2, 0.1, 1.0, 0.04, beyaz, DUZ), -1.0, 0.95, -3.1));
    for (const x of [-2.4, 0.4]) g.add(koy(IZ.silindir(0.04, 0.05, 0.85, 8, '#8f9ba3', DUZ), x, 0.1, -3.45));
    for (const x of [-4.6, -3.0, 1.2, 3.0, 4.6]) palmiye(g, x, 0.1, -3.4, 0.85);
    kisi(g, -1.4, 0.1, -3.3, '#9c5b7c');
    kisi(g, -0.6, 0.1, -3.5, '#4d6c8e');
    kisi(g, 1.9, 0.1, -3.3, '#c29a50');
    return g;
  }

  // ---------- Ege Perla ----------
  // Farklı yükseklikte iki kule; alışveriş bölümünün çatısı iki ucundan yürünerek çıkılan yeşil bir yamaçtır.
  function egePerla() {
    const g = new THREE.Group();
    const bronz = '#8a6f55', acik = '#c2b094', orgu = camOrgusu();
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
    function kule(x, z, w, d, H, renk, tohum) {
      const k = grupla(g, x, 0.1, z), alt = 2.6, kh = 0.52;
      // Kaide ayakları ve geri çekilmiş lobi
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) k.add(koy(IZ.kutu(0.26, alt, 0.26, '#d6cdb6', { doku: 'beton' }), sx * (w / 2 - 0.25), 0, sz * (d / 2 - 0.22)));
      k.add(koy(IZ.kutu(w * 0.6, alt, d * 0.6, '#3b4650', DUZ), 0, 0, 0));
      katCami(orgu, { m: [x, 0.1, z], w: w * 0.6, d: d * 0.6, y: alt - 1.0, h: 0.95, kolW: 4, kolD: 3, renkler: [CAM], isik: 1, sicak: SICAK, tohum });
      const n = Math.round((H - alt) / kh);
      k.add(koy(IZ.kutu(w - 0.24, n * kh, d - 0.24, '#38434d', DUZ), 0, alt, 0));
      for (let i = 0; i < n; i++) {
        const y = alt + i * kh;
        katCami(orgu, { m: [x, 0.1, z], w: w - 0.24, d: d - 0.24, y: y + 0.18, h: kh - 0.18, kolW: 9, kolD: 5, renkler: ['#54646f', '#697b86', '#83949d'], isik: 0.4, sicak: SICAK, tohum: tohum + i * 11 });
        k.add(koy(IZ.pahli(w + 0.04, 0.2, d + 0.04, 0.05, renk, DUZ), 0, y, 0));
        // Bantlar üç katlık öbekler halinde bir sağa bir sola taşarak geniş teras olur
        const o = Math.floor(i / 3) % 2 ? 1 : -1;
        for (const sz of [-1, 1]) k.add(koy(IZ.pahli(w * 0.5, 0.2, 0.3, 0.05, renk, DUZ), sz * o * w * 0.23, y, sz * (d / 2 + 0.1)));
        // Düşey güneş kırıcılar taşmayan yarıda
        for (const sz of [-1, 1]) for (let j = 0; j < 3; j++) k.add(koy(IZ.kutu(0.04, kh - 0.2, 0.1, renk, DUZ), -sz * o * (0.14 + j * 0.17) * w, y + 0.2, sz * (d / 2 - 0.06)));
      }
      const y1 = alt + n * kh;
      k.add(koy(IZ.pahli(w + 0.04, 0.3, d + 0.04, 0.05, renk, DUZ), 0, y1, 0));
      k.add(koy(IZ.kutu(w * 0.55, 0.45, d * 0.55, '#aeb7bc', METAL), 0, y1 + 0.3, 0));
      for (let i = 0; i < 6; i++) k.add(koy(IZ.kutu(0.05, 0.5, d * 0.62, renk, DUZ), (i - 2.5) * w * 0.12, y1 + 0.3, 0));
      k.add(koy(IZ.kure(0.08, '#ff5a4a', IKAZ), 0, y1 + 0.86, 0));
    }
    kule(-2.2, 1.0, 3.2, 1.9, 19.0, bronz, 1);
    kule(2.6, 0.2, 2.8, 1.9, 13.4, acik, 700);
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
    const duvar = '#dfcb9c', tas = '#f6efe0', cati = '#a8644c';
    g.add(koy(IZ.kutu(12.4, 0.15, 8.4, '#d6cfc0', PARKE), 0, 0, 1.2));
    // Yan kanatlar
    for (const x of [-3.9, 3.9]) {
      g.add(koy(IZ.kutu(3.6, 0.35, 3.2, '#cdbd94', TAS), x, 0.15, 0));
      g.add(koy(IZ.kutu(3.5, 2.25, 3.1, duvar, TAS), x, 0.5, 0));
      koseTasi(g, x, 0.5, 0, 3.5, 2.25, 3.1, tas);
      oluk(g, x, 0.5, 0, 3.5, 2.25, 3.1);
      silme(g, x, 2.75, 0, 3.5, 3.1, 0.1, tas, DUZ, 0.24);
      kirmaCati(g, x, 2.92, 0, 3.75, 0.95, 3.4, cati);
      for (const yz of [-1, 1]) {
        const p = grupla(g, x, 0, yz * 1.55, yz < 0 ? PI : 0);
        for (const dx of [-1.1, 0, 1.1]) {
          pencere(p, dx, 0.95, 0.56, 1.3, { kemer: 'yuvarlak', sove: tas, soveO: DUZ, t: 0.1 });
          p.add(koy(IZ.pahli(0.14, 0.18, 0.14, 0.03, tas, DUZ), dx, 2.24, 0.05));
        }
      }
      const yan = grupla(g, x + Math.sign(x) * 1.75, 0, 0, (Math.sign(x) * PI) / 2);
      for (const dx of [-0.75, 0.75]) pencere(yan, dx, 0.95, 0.56, 1.3, { kemer: 'yuvarlak', sove: tas, soveO: DUZ, t: 0.1 });
    }
    for (const x of [-4.9, -2.9, 2.9, 4.9]) baca(g, x, 3.15, 0.35, 0.75);
    // Orta kütle: üç yüksek kemer, plasterler, neoklasik alınlık
    g.add(koy(IZ.kutu(4.5, 0.35, 3.9, '#cdbd94', TAS), 0, 0.15, 0));
    g.add(koy(IZ.kutu(4.4, 3.25, 3.8, duvar, TAS), 0, 0.5, 0));
    silme(g, 0, 3.75, 0, 4.4, 3.8, 0.13, tas, DUZ, 0.22);
    g.add(koy(IZ.besikCati(4.7, 1.15, 3.9, cati, KIREMIT), 0, 3.92, 0));
    g.add(uzuv([0, 5.08, -1.95], [0, 5.08, 1.95], 0.06, 0.06, '#bd7d61', DUZ));
    for (const yz of [-1, 1]) {
      const p = grupla(g, 0, 0, yz * 1.9, yz < 0 ? PI : 0);
      for (const x of [-2.0, -0.67, 0.67, 2.0]) {
        p.add(koy(IZ.kutu(0.3, 2.9, 0.1, tas, DUZ), x, 0.5, 0.05));
        p.add(koy(IZ.pahli(0.42, 0.16, 0.18, 0.03, tas, DUZ), x, 3.4, 0.07));
        p.add(koy(IZ.pahli(0.42, 0.2, 0.18, 0.03, tas, DUZ), x, 0.5, 0.07));
      }
      for (const x of [-1.33, 0, 1.33]) {
        kapi(p, x, 0.28, 0.72, 1.2, '#4f6a5c', { camli: true, sove: tas });
        p.add(koy(camYuzu(0.72, 1.0, 'yuvarlak'), x, 1.75, 0.03));
        p.add(koy(cerceve(0.72, 1.0, 0.1, 0.1, tas, DUZ, 'yuvarlak'), x, 1.75, 0));
        for (const a of [0.25, 0.5, 0.75]) p.add(uzuv([x, 2.39, 0.045], [x + Math.cos(a * PI) * 0.35, 2.39 + Math.sin(a * PI) * 0.35, 0.045], 0.014, 0.014, '#f4efe2', DUZ));
        p.add(koy(IZ.kutu(0.72, 0.04, 0.03, '#f4efe2', DUZ), x, 2.38, 0.045));
      }
      // Alınlık: üçgen taş yüzey, eğik silmeler, saat
      const u = new THREE.Shape([new THREE.Vector2(-2.3, 0), new THREE.Vector2(2.3, 0), new THREE.Vector2(0, 1.12)]);
      p.add(koy(levha(u, 0.12, '#f3e3b8', DUZ), 0, 3.92, 0));
      for (const s of [-1, 1]) p.add(uzuv([s * 2.42, 3.96, 0.14], [0, 5.13, 0.14], 0.08, 0.08, tas, DUZ));
      saat(p, 0, 4.36, 0.13, 0.29);
      for (const s of [-1, 1]) p.add(uzuv([s * 0.45, 4.12, 0.14], [s * 1.35, 4.1, 0.14], 0.07, 0.02, tas, DUZ));
      p.add(koy(IZ.kutu(2.5, 0.26, 0.04, '#2b3a4a', DUZ), 0, 3.02, 0.12));
      yazi(p, 'BASMANE GARI', 0, 3.075, 0.15, 0.15, '#f6efe0', KADRAN);
    }
    basamak(g, 0, 0.15, -2.2, 4.6, 2);
    // Dökme demir giriş saçağı
    g.add(koy(IZ.kutu(4.8, 0.06, 1.0, '#8f9ba3', METAL), 0, 1.62, -2.5));
    g.add(koy(IZ.kutu(4.86, 0.14, 0.04, '#4f6a5c', DUZ), 0, 1.54, -3.02));
    for (let i = 0; i <= 20; i++) g.add(koy(IZ.koni(0.06, 0.11, 4, '#4f6a5c', DUZ).rotateX(PI), -2.35 + i * 0.235, 1.55, -3.02));
    for (const x of [-2.2, -0.72, 0.72, 2.2]) {
      g.add(koy(IZ.torna([[0.1, 0], [0.1, 0.14], [0.05, 0.22], [0.045, 1.15], [0.1, 1.4]], 8, '#4f6a5c', DUZ), x, 0.15, -2.9));
      g.add(uzuv([x, 1.25, -2.88], [x, 1.6, -2.5], 0.02, 0.02, '#4f6a5c', DUZ));
    }
    // Tepe bayrağı
    g.add(koy(IZ.silindir(0.025, 0.03, 1.3, 6, '#dddddd', DUZ), 0, 5.1, 0));
    g.add(koy(IZ.kutu(0.7, 0.42, 0.03, '#e30a17', DUZ), 0.38, 5.95, 0));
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
    for (let i = 0; i <= 44; i++) g.add(koy(IZ.koni(0.07, 0.13, 4, celik, DUZ).rotateX(PI), -5.17 + i * 0.235, 2.24, 3.8));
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
  // Birinci Ulusal Mimarlık cephesi: sivri kemerler, Kütahya çinisi panolar, geniş ahşap saçak, köşe kubbeleri.
  function elhamra() {
    const g = new THREE.Group();
    const duvar = '#efe2c6', tas = '#dccba3', cini = '#2a8a9c', lacivert = '#24548c', kursun = '#8b9a9c', ahsap = '#7a5a40';
    g.add(IZ.kutu(6.8, 0.2, 9.0, '#d6cfc0', PARKE));
    // Salon ve yan cepheler
    g.add(koy(IZ.kutu(5.5, 0.4, 7.4, '#c4b48e', TAS), 0, 0.2, 0.2));
    g.add(koy(IZ.kutu(5.4, 3.9, 7.4, duvar, SIVA), 0, 0.5, 0.2));
    silme(g, 0, 4.4, -0.5, 5.4, 4.9, 0.1, tas, DUZ, 0.3);
    kirmaCati(g, 0, 4.57, -0.5, 5.65, 1.05, 5.1, '#b06a50');
    for (const s of [-1, 1]) {
      const p = grupla(g, s * 2.7, 0, -0.4, (s * PI) / 2);
      for (const x of [-1.9, -0.65, 0.6, 1.85]) {
        pencere(p, x, 2.35, 0.55, 1.4, { kemer: 'sivri', sove: tas, soveO: DUZ, dogra: ahsap, kayit: 2 });
        pencere(p, x, 0.95, 0.5, 0.75, { sove: tas, soveO: DUZ, dogra: ahsap });
      }
      for (const x of [-2.5, -1.27, -0.02, 1.22, 2.45]) p.add(koy(IZ.kutu(0.2, 3.9, 0.12, tas, DUZ), x, 0.5, 0.05));
      p.add(koy(IZ.kutu(5.1, 0.12, 0.1, tas, DUZ), 0, 2.02, 0.05));
    }
    // Sahne kulesi
    g.add(koy(IZ.kutu(4.8, 5.6, 2.2, duvar, SIVA), 0, 0.2, 3.0));
    silme(g, 0, 5.8, 3.0, 4.8, 2.2, 0.08, tas, DUZ, 0.3);
    for (const x of [-2.2, 0, 2.2]) for (const s of [-1, 1]) g.add(koy(IZ.kutu(0.24, 5.6, 0.08, tas, DUZ), x, 0.2, 3.0 + s * 1.12));
    for (const s of [-1, 1]) for (const x of [-1.1, 1.1]) {
      const p = grupla(g, x, 0, 3.0 + s * 1.1, s < 0 ? PI : 0);
      if (s > 0) for (let i = 0; i < 6; i++) p.add(koy(IZ.kutu(1.2, 0.07, 0.07, '#6b7780', DUZ), 0, 4.55 + i * 0.13, 0.02));
      if (s > 0) p.add(koy(cerceve(1.2, 0.8, 0.07, 0.08, tas, DUZ), 0, 4.5, 0));
    }
    kapi(grupla(g, 0, 0, 4.1), 1.1, 0.2, 0.9, 1.3, '#6a4a34');
    // Ön cephe kütlesi
    g.add(koy(IZ.kutu(5.8, 4.75, 1.2, duvar, SIVA), 0, 0.2, -3.5));
    const on = grupla(g, 0, 0, -4.1, PI);
    // Baklava desenli çini pano
    const ciniPano = (p, x, y, w, h) => {
      p.add(koy(IZ.kutu(w, h, 0.03, cini, DUZ), x, y, 0.02));
      p.add(koy(cerceve(w, h, 0.04, 0.06, tas, DUZ), x, y, 0));
      const nx = Math.max(1, Math.round(w / 0.2)), ny = Math.max(1, Math.round(h / 0.2));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const k = golgesiz(ag(new THREE.PlaneGeometry(0.11, 0.11).rotateZ(PI / 4), (i + j) % 2 ? lacivert : '#f4f0e6', DUZ));
        p.add(koy(k, x + ((i + 0.5) / nx - 0.5) * w, y + ((j + 0.5) / ny) * h, 0.042));
      }
    };
    for (const x of [-1.6, 0, 1.6]) {
      kapi(on, x, 0.32, 0.85, 1.2, '#5a3b2a', { camli: true, sove: tas });
      // Üst kat: sivri kemerli büyük pencere, renkli tepelik
      pencere(on, x, 1.95, 1.0, 2.15, { kemer: 'sivri', sove: '#f3e8cd', soveO: DUZ, dogra: ahsap, kayit: 2, t: 0.12, denizlik: false });
      for (const dx of [-0.25, 0.25]) on.add(koy(IZ.kutu(0.025, 1.4, 0.03, ahsap, DUZ), x + dx, 1.96, 0.035));
      ciniPano(on, x, 4.42, 1.15, 0.24);
    }
    for (const x of [-0.8, 0.8]) {
      ciniPano(on, x, 2.4, 0.26, 1.3);
      // Mukarnas başlıklı ince sütunce
      on.add(koy(IZ.silindir(0.06, 0.06, 1.6, 8, '#f3e8cd', MERMER), x, 1.8, 0.14));
      on.add(koy(IZ.torna([[0.06, 0], [0.09, 0.05], [0.09, 0.1], [0.14, 0.16], [0.14, 0.24]], 8, tas, DUZ), x, 3.4, 0.14));
      // Afiş panoları
      on.add(koy(IZ.kutu(0.46, 0.78, 0.05, '#f4f0e6', DUZ), x, 0.55, 0.03));
      on.add(koy(IZ.kutu(0.36, 0.5, 0.03, x < 0 ? '#9c5b7c' : '#c29a50', DUZ), x, 0.76, 0.06));
    }
    // Balkon: taş tabla, konsollar, torna parmaklık; altında saçak ampulleri
    on.add(koy(IZ.pahli(4.8, 0.14, 0.62, 0.04, tas, DUZ), 0, 1.7, 0.31));
    for (let i = 0; i < 7; i++) {
      on.add(koy(IZ.kutu(0.12, 0.2, 0.4, tas, DUZ), -2.1 + i * 0.7, 1.5, 0.2));
      on.add(koy(IZ.kutu(0.08, 0.06, 0.08, '#fff3c4', { isik: '#ffdf8a', guc: 1.6 }), -1.75 + (i % 6) * 0.7, 1.63, 0.52));
    }
    korkuluk(on, -2.3, 2.3, 1.84, 0.56, 0.34, ahsap, 0.15);
    // Çini kuşak ve geniş ahşap saçak
    g.add(koy(IZ.kutu(5.9, 0.07, 1.3, tas, DUZ), 0, 4.75, -3.5));
    g.add(koy(IZ.pahli(6.7, 0.12, 2.1, 0.03, ahsap, AHSAP), 0, 4.98, -3.62));
    g.add(koy(IZ.kutu(6.5, 0.1, 1.9, '#b06a50', KIREMIT), 0, 5.1, -3.62));
    for (let i = 0; i < 15; i++) {
      on.add(koy(IZ.kutu(0.09, 0.16, 0.52, ahsap, AHSAP), -2.1 + i * 0.3, 4.82, 0.26));
    }
    // Köşe kuleleri: sivri pencere, çini madalyon, kurşun kubbe
    for (const x of [-2.75, 2.75]) {
      const k = grupla(g, x, 0, -3.5);
      k.add(koy(IZ.kutu(0.95, 5.3, 1.36, duvar, TAS), 0, 0.2, 0));
      silme(k, 0, 5.5, 0, 0.95, 1.36, 0.06, tas, DUZ);
      k.add(koy(IZ.torna([[0.5, 0], [0.5, 0.26], [0.56, 0.3], [0.56, 0.36], [0.5, 0.38], [0.52, 0.5], [0.45, 0.72], [0.28, 0.92], [0.1, 1.03], [0.04, 1.1], [0, 1.1]], 20, kursun, { doku: 'kursun' }), 0, 5.67, 0));
      for (let i = 0; i < 8; i++) grupla(k, 0, 5.72, 0, (i * PI) / 4).add(koy(camYuzu(0.13, 0.17, 'yuvarlak'), 0, 0, 0.51));
      k.add(koy(IZ.torna([[0.03, 0], [0.06, 0.06], [0.02, 0.12], [0.045, 0.18], [0.01, 0.24], [0.01, 0.4], [0, 0.4]], 8, '#d9b23c', DUZ), 0, 6.75, 0));
      const p = grupla(k, 0, 0, -0.68, PI);
      pencere(p, 0, 2.55, 0.42, 1.25, { kemer: 'sivri', sove: '#f3e8cd', soveO: DUZ, dogra: ahsap });
      pencere(p, 0, 0.8, 0.4, 0.75, { kemer: 'sivri', sove: '#f3e8cd', soveO: DUZ, dogra: ahsap });
      ciniPano(p, 0, 4.15, 0.6, 0.42);
      p.add(koy(IZ.kutu(1.0, 0.1, 0.1, tas, DUZ), 0, 1.95, 0.03));
      const q = grupla(k, Math.sign(x) * 0.475, 0, 0, (Math.sign(x) * PI) / 2);
      pencere(q, 0, 2.55, 0.42, 1.25, { kemer: 'sivri', sove: '#f3e8cd', soveO: DUZ, dogra: ahsap });
      ciniPano(q, 0, 4.15, 0.6, 0.42);
    }
    basamak(g, 0, 0.2, -4.25, 4.6, 1);
    g.add(koy(IZ.silindir(0.025, 0.03, 1.2, 6, '#dddddd', DUZ), 0, 5.97, 3.0));
    g.add(koy(IZ.kutu(0.7, 0.42, 0.03, '#e30a17', DUZ), 0.38, 6.74, 3.0));
    lamba(g, -3.15, 0.2, -4.25, 1.4);
    lamba(g, 3.15, 0.2, -4.25, 1.4);
    return g;
  }

  // ---------- Atatürk Müzesi ----------
  function ataturkMuzesi() {
    const g = new THREE.Group();
    const duvar = '#f7f3e9', beyaz = '#fffdf6', cati = '#b06a50', pan = '#4f7a5a', tas = '#d9d2c3', demir = '#30353a';
    g.add(IZ.kutu(6.4, 0.12, 6.4, '#8a9f6b', CIM));
    g.add(koy(golgesiz(IZ.kutu(1.4, 0.03, 1.6, '#e2d6bb', PARKE)), 0, 0.12, -2.4));
    // Bodrum kaidesi, iki kat, kat silmesi, köşe taşları
    g.add(koy(IZ.kutu(4.72, 0.42, 3.92, '#cfc6b2', TAS), 0, 0.12, 0.6));
    g.add(koy(IZ.kutu(4.6, 3.18, 3.8, duvar, SIVA), 0, 0.54, 0.6));
    g.add(koy(IZ.kutu(4.74, 0.12, 3.94, beyaz, DUZ), 0, 2.02, 0.6));
    g.add(koy(IZ.kutu(4.68, 0.06, 3.88, beyaz, DUZ), 0, 1.94, 0.6));
    koseTasi(g, 0, 0.54, 0.6, 4.6, 1.38, 3.8, tas);
    koseTasi(g, 0, 2.16, 0.6, 4.6, 1.5, 3.8, beyaz);
    oluk(g, 0, 0.54, 0.6, 4.6, 3.18, 3.8, '#e6e1d4');
    silme(g, 0, 3.72, 0.6, 4.6, 3.8, 0.14, beyaz, MERMER, 0.2);
    // Dört cephe: üst katta üçgen alınlıklı, altta düz lentolu pencereler
    const alinlikli = (p, x, y, w, h) => {
      pencere(p, x, y, w, h, { sove: beyaz, soveO: DUZ, kepenk: pan, dogra: beyaz });
      const u = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.16, 0), new THREE.Vector2(w / 2 + 0.16, 0), new THREE.Vector2(0, 0.2)]);
      p.add(koy(levha(u, 0.12, beyaz, DUZ), x, y + h + 0.13, 0));
      p.add(koy(IZ.kutu(w + 0.36, 0.05, 0.14, beyaz, DUZ), x, y + h + 0.08, 0.05));
    };
    for (const [cx, cz, ry, xs] of [[0, -1.3, PI, [-1.55, 1.55]], [0, 2.5, 0, [-1.55, 0, 1.55]], [2.3, 0.6, PI / 2, [-1.1, 0.0, 1.1]], [-2.3, 0.6, -PI / 2, [-1.1, 0.0, 1.1]]]) {
      const p = grupla(g, cx, 0, cz, ry), w = xs.length === 3 && Math.abs(cx) > 1 ? 0.44 : 0.56;
      xs.forEach((x) => {
        pencere(p, x, 0.82, w, 0.92, { sove: beyaz, soveO: DUZ, kepenk: pan, dogra: beyaz });
        p.add(koy(IZ.kutu(w + 0.34, 0.07, 0.14, beyaz, DUZ), x, 1.83, 0.05));
        alinlikli(p, x, 2.38, w, 0.92);
        p.add(koy(IZ.kutu(0.34, 0.16, 0.03, demir, DUZ), x, 0.24, 0.07));
      });
    }
    // Mermer sütunlu giriş ve üstündeki kapalı cumba
    basamak(g, 0, 0.12, -2.35, 1.9, 4, '#efeade');
    g.add(koy(IZ.kutu(1.9, 0.42, 0.9, '#e6dfcf', MERMER), 0, 0.12, -1.75));
    for (const x of [-0.75, 0.75]) {
      sutun(g, x, 0.54, -2.05, 0.085, 1.4, beyaz, 12);
      g.add(koy(IZ.kutu(0.16, 1.4, 0.08, beyaz, DUZ), x, 0.54, -1.32));
    }
    kapi(grupla(g, 0, 0, -1.3, PI), 0, 0.54, 0.7, 1.15, '#5a3b2a', { camli: true, sove: beyaz });
    g.add(koy(IZ.pahli(2.0, 0.16, 1.02, 0.04, beyaz, MERMER), 0, 1.94, -1.76));
    g.add(koy(IZ.kutu(1.8, 1.5, 0.92, duvar, SIVA), 0, 2.1, -1.75));
    const cumba = grupla(g, 0, 0, -2.21, PI);
    for (const x of [-0.55, 0, 0.55]) pencere(cumba, x, 2.52, 0.4, 0.86, { sove: beyaz, soveO: DUZ, dogra: beyaz, denizlik: false, t: 0.05 });
    cumba.add(koy(IZ.kutu(1.84, 0.07, 0.12, beyaz, DUZ), 0, 2.4, 0.05));
    for (const x of [-0.55, 0, 0.55]) cumba.add(koy(cerceve(0.34, 0.12, 0.03, 0.04, beyaz, DUZ), x, 2.2, 0));
    for (const s of [-1, 1]) {
      pencere(grupla(g, s * 0.9, 0, -1.72, (s * PI) / 2), 0, 2.52, 0.42, 0.86, { sove: beyaz, soveO: DUZ, dogra: beyaz, denizlik: false, t: 0.05 });
      g.add(koy(IZ.kutu(0.1, 1.5, 0.1, beyaz, DUZ), s * 0.9, 2.1, -2.14));
      // Cumbayı taşıyan kıvrık konsollar
      g.add(IZ.boru([[s * 0.75, 1.5, -1.34], [s * 0.75, 1.62, -1.62], [s * 0.75, 1.9, -1.72]], 0.05, beyaz, DUZ));
    }
    silme(g, 0, 3.6, -1.78, 1.8, 0.92, 0.08, beyaz, DUZ, 0.2);
    // Cumba üstünde küçük alınlık
    g.add(koy(IZ.besikCati(2.0, 0.42, 1.1, cati, KIREMIT), 0, 3.77, -1.75));
    const uc = new THREE.Shape([new THREE.Vector2(-0.98, 0), new THREE.Vector2(0.98, 0), new THREE.Vector2(0, 0.4)]);
    cumba.add(koy(levha(uc, 0.06, beyaz, DUZ), 0, 3.77, 0.09));
    cumba.add(koy(halka(0.1, 0.025, '#c9a24a', DUZ, 12), 0, 3.91, 0.17));
    // Çatı ve bacalar
    kirmaCati(g, 0, 3.89, 0.6, 4.95, 1.15, 4.15, cati);
    baca(g, 1.4, 4.1, 1.2, 0.75);
    baca(g, -1.4, 4.1, 0.2, 0.75);
    // Bayrak
    g.add(koy(IZ.silindir(0.03, 0.04, 3.6, 8, '#e6e6e6', DUZ), -2.5, 0.12, -2.4));
    g.add(koy(IZ.kure(0.06, '#d9b23c', DUZ), -2.5, 3.74, -2.4));
    g.add(koy(IZ.kutu(1.0, 0.62, 0.03, '#e30a17', DUZ), -1.97, 3.02, -2.4));
    for (const s of [-1, 1]) {
      const k = golgesiz(ag(new THREE.CircleGeometry(0.17, 14), '#ffffff', DUZ)), h = golgesiz(ag(new THREE.CircleGeometry(0.14, 14), '#e30a17', DUZ));
      const p = grupla(g, -2.02, 3.33, -2.4, s < 0 ? PI : 0);
      p.add(koy(k, 0, 0, 0.018), koy(h, 0.045, 0, 0.022), koy(golgesiz(ag(new THREE.CircleGeometry(0.06, 5), '#ffffff', DUZ)), 0.15, 0, 0.026));
    }
    // Bahçe: döküm çit, kapı babaları, büst, tarhlar, ağaçlar
    const cit = grupla(g, 0, 0.12, -3.1);
    for (const s of [-1, 1]) {
      cit.add(koy(IZ.kutu(2.15, 0.16, 0.16, tas, TAS), s * 2.05, 0, 0));
      korkuluk(cit, s * 2.05 - 1.02, s * 2.05 + 1.02, 0.14, 0, 0.5, demir, 0.16);
      cit.add(koy(IZ.pahli(0.26, 0.8, 0.26, 0.03, tas, MERMER), s * 0.85, 0, 0));
      cit.add(koy(IZ.pahli(0.34, 0.08, 0.34, 0.02, beyaz, MERMER), s * 0.85, 0.8, 0));
      cit.add(koy(IZ.kure(0.12, beyaz, DUZ), s * 0.85, 0.98, 0));
      lamba(g, s * 1.2, 0.12, -2.35, 1.3);
      cicekTarhi(g, s * 1.75, 0.12, -1.62, 1.1, 0.3, s < 0 ? ['#b04a3c', '#ffffff'] : ['#ffffff', '#b04a3c']);
    }
    const T = { metal: 0.35, puruz: 0.5, doku: 'metal' };
    g.add(koy(IZ.pahli(0.38, 0.8, 0.38, 0.04, beyaz, MERMER), -1.75, 0.12, -2.5));
    g.add(koy(IZ.torna([[0.17, 0], [0.2, 0.08], [0.17, 0.17], [0.07, 0.22], [0.065, 0.28]], 12, '#6f5d3c', T), -1.75, 0.92, -2.5));
    g.add(koy(IZ.kure(0.12, '#6f5d3c', T), -1.75, 1.3, -2.5));
    agac(g, 2.5, -2.2, 0.8);
    agac(g, -2.65, 2.5, 0.8, '#688d55');
    agac(g, 2.65, 2.45, 0.8);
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

  // ---------- Zübeyde Hanım Anıt Mezarı ----------
  // Yamanlar'dan getirilen pembe doğal kaya, kabartma portre ve sade mermer mezar.
  function zubeyde() {
    const g = new THREE.Group();
    const mermer = '#f1eee6', tas = '#dcd5c5';
    g.add(IZ.kutu(8.4, 0.1, 8.4, '#8a9f6b', CIM));
    g.add(koy(IZ.pahli(5.4, 0.15, 6.6, 0.03, '#ded6c4', PARKE), 0, 0.1, 0));
    // Yamanlar kayası ve basamaklı mermer kaide
    [[4.4, 2.8, 0], [4.0, 2.4, 0.14], [3.6, 2.0, 0.28]].forEach(([w, d, y]) => g.add(koy(IZ.pahli(w, 0.14, d, 0.03, mermer, MERMER), 0, 0.25 + y, 1.75)));
    kaya(g, 0, 0.62, 2.0, 1.5, 3.05, 0.95, '#c79a88', 1.3, 4);
    kaya(g, 1.35, 0.6, 2.1, 0.62, 0.72, 0.55, '#b98a78', 4.1, 3);
    kaya(g, -1.35, 0.6, 2.05, 0.55, 0.5, 0.5, '#c29382', 2.2, 3);
    kaya(g, 1.0, 0.62, 1.15, 0.3, 0.24, 0.26, '#b98a78', 5.2, 2);
    // Kabartma portre madalyonu ve kitabe (ön yüz -z)
    const T = { metal: 0.3, puruz: 0.5, doku: 'metal' }, tunc = '#8a6b42';
    const on = grupla(g, 0, 0, 1.1, PI);
    const dv = IZ.silindir(0.5, 0.54, 0.2, 28, tunc, T);
    dv.scale.set(0.86, 1, 1.1);
    on.add(koy(dv.rotateX(PI / 2), 0, 2.75, -0.14));
    const cer = halka(0.5, 0.05, '#b9935c', T, 28);
    cer.scale.set(0.86, 1.1, 1);
    on.add(koy(cer, 0, 2.75, 0.06));
    const bas = (r, x, y, z, sx, sy, renk) => { const b = IZ.kure(r, renk, T); b.scale.set(sx, sy, 0.45); on.add(koy(b, x, y, z)); };
    bas(0.22, 0, 2.86, 0.06, 0.98, 1.22, '#a88553');
    bas(0.14, 0, 2.84, 0.13, 0.9, 1.2, '#c9a878');
    bas(0.24, 0, 2.48, 0.05, 1.3, 0.62, '#a88553');
    on.add(koy(IZ.pahli(1.3, 0.8, 0.24, 0.03, '#8d7350', T), 0, 1.2, -0.05));
    on.add(koy(cerceve(1.18, 0.68, 0.04, 0.03, '#c9a878', DUZ), 0, 1.26, 0.07));
    for (let i = 0; i < 5; i++) on.add(koy(golgesiz(IZ.kutu([0.7, 0.95, 0.88, 0.95, 0.4][i], 0.045, 0.02, '#ecdcb0', DUZ)), 0, 1.78 - i * 0.11, 0.08));
    // Mezar: basamaklı mermer sanduka, toprağında çiçekler, baş taşı
    g.add(koy(IZ.pahli(1.7, 0.12, 2.7, 0.03, tas, MERMER), 0, 0.25, -1.3));
    g.add(koy(IZ.pahli(1.45, 0.12, 2.4, 0.03, mermer, MERMER), 0, 0.37, -1.3));
    g.add(koy(IZ.pahli(1.15, 0.42, 2.05, 0.04, mermer, MERMER), 0, 0.49, -1.3));
    g.add(koy(IZ.pahli(1.28, 0.09, 2.18, 0.03, '#ffffff', MERMER), 0, 0.91, -1.3));
    g.add(koy(golgesiz(IZ.kutu(0.7, 0.05, 1.5, '#6a9f4e', { doku: 'yaprak' })), 0, 0.98, -1.4));
    for (let i = 0; i < 12; i++) g.add(koy(IZ.kure(0.075, ['#b04a3c', '#ffffff', '#f2a0c0'][i % 3], DUZ), (i % 2 ? 0.17 : -0.17) + (rast(i) - 0.5) * 0.1, 1.06, -2.02 + i * 0.115));
    const bt = aciklik(THREE.Shape, 0.72, 0.95, 'yuvarlak');
    g.add(koy(levha(bt, 0.14, mermer, MERMER), 0, 0.98, -0.4));
    for (let i = 0; i < 3; i++) g.add(koy(golgesiz(IZ.kutu(0.4 - i * 0.07, 0.035, 0.02, '#a58a55', DUZ)), 0, 1.5 - i * 0.1, -0.41));
    basamak(g, 0, 0.25, -3.0, 2.2, 1, '#ebe6da');
    for (const s of [-1, 1]) {
      // Çelenkler: yapraklı halka, kırmızı kurdele, ayak
      const c = grupla(g, s * 1.15, 0.25, -2.7);
      c.rotation.x = 0.28;
      c.add(koy(halka(0.3, 0.09, '#3f8a45', { doku: 'yaprak' }, 18), 0, 0.5, 0));
      for (let i = 0; i < 9; i++) c.add(koy(IZ.kure(0.05, i % 3 ? '#ffffff' : '#b04a3c', DUZ), Math.cos(i * 0.7) * 0.3, 0.5 + Math.sin(i * 0.7) * 0.3, -0.08));
      const ku = IZ.kutu(0.56, 0.1, 0.02, '#b04a3c', DUZ);
      ku.rotation.z = -0.5;
      c.add(koy(ku, 0, 0.44, -0.1));
      for (const e of [-0.15, 0.15]) c.add(uzuv([e, 0, 0.0], [e * 0.6, 0.3, 0.02], 0.02, 0.02, '#6b5638', DUZ));
      // Şimşir bordür, gül sırası, lamba, mermer bank
      g.add(koy(IZ.pahli(0.34, 0.34, 6.6, 0.08, '#3f7a4a', { doku: 'yaprak' }), s * 2.9, 0.1, 0));
      cicekTarhi(g, s * 2.42, 0.25, -1.95, 0.26, 2.2, ['#b04a3c', '#ffffff', '#f2a0c0']);
      lamba(g, s * 2.35, 0.25, 0.1, 1.2);
      g.add(koy(IZ.pahli(0.36, 0.08, 1.0, 0.03, mermer, MERMER), s * 2.05, 0.47, -0.65));
      for (const z of [-1.0, -0.3]) g.add(koy(IZ.kutu(0.26, 0.22, 0.12, tas, MERMER), s * 2.05, 0.25, z));
    }
    bayrak(g, -2.35, 2.9, 4.2);
    bayrak(g, 1.75, 3.1, 4.2);
    for (const x of [-3.55, 3.55]) for (const z of [-3, -1, 1, 3]) cam(g, x, z, 1.2, '#3a6f47');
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
  function latifeKosku() {
    const g = new THREE.Group();
    const duvar = '#e2c6b7', beyaz = '#fdf9f0', cati = '#a8644c', pan = '#4f7a5a';
    g.add(IZ.kutu(8.2, 0.1, 7.6, '#8a9f6b', CIM));
    g.add(koy(IZ.kutu(5.3, 0.3, 3.7, '#d9cbb4', TAS), 0, 0.1, 0.8));
    g.add(koy(IZ.kutu(5.2, 3.1, 3.6, duvar, SIVA), 0, 0.4, 0.8));
    g.add(koy(IZ.kutu(5.32, 0.12, 3.72, beyaz, DUZ), 0, 1.95, 0.8));
    koseTasi(g, 0, 0.4, 0.8, 5.2, 1.5, 3.6, beyaz);
    koseTasi(g, 0, 2.08, 0.8, 5.2, 1.4, 3.6, beyaz);
    // Pencereler: üst katta kemerli, altta düz; hepsi yeşil panjurlu
    for (const [cx, cz, ry, xs, w] of [[0, -1.0, PI, [-1.8, 0, 1.8], 0.6], [0, 2.6, 0, [-1.8, 0, 1.8], 0.6], [2.6, 0.8, PI / 2, [-0.85, 0.85], 0.52], [-2.6, 0.8, -PI / 2, [-0.85, 0.85], 0.52]]) {
      const p = grupla(g, cx, 0, cz, ry);
      xs.forEach((x) => {
        if (!(cz < 0 && x === 0 && cx === 0)) pencere(p, x, 0.78, w, 0.92, { sove: beyaz, soveO: DUZ, kepenk: pan, dogra: beyaz });
        pencere(p, x, 2.35, w, 0.98, { kemer: 'yuvarlak', sove: beyaz, soveO: DUZ, dogra: beyaz });
        for (const s of [-1, 1]) p.add(koy(IZ.kutu(w * 0.46, 0.66, 0.04, pan, AHSAP), x + s * w * 0.88, 2.35, 0.03));
      });
    }
    kapi(grupla(g, 0, 0, -1.0, PI), 0, 0.3, 0.85, 1.35, '#5a3b2a', { camli: true, sove: beyaz });
    // İki katlı ahşap veranda: ince sütunlar, kemerli dantel, torna parmaklık
    g.add(koy(IZ.pahli(5.8, 0.2, 1.2, 0.03, '#e9e1d2', AHSAP), 0, 0.1, -1.6));
    g.add(koy(IZ.pahli(5.8, 0.14, 1.2, 0.03, beyaz, AHSAP), 0, 1.95, -1.6));
    const ver = grupla(g, 0, 0, -2.08, PI), ax = [];
    for (let i = 0; i < 6; i++) ax.push(-2.7 + i * 1.08);
    ax.forEach((x, i) => {
      for (const [y, h] of [[0.3, 1.65], [2.09, 1.41]]) {
        ver.add(koy(IZ.torna([[0.1, 0], [0.1, 0.12], [0.06, 0.18], [0.075, h * 0.45], [0.055, h - 0.24], [0.1, h - 0.12], [0.1, h]], 9, beyaz, DUZ), x, y, 0));
        if (i === 5) continue;
        // Sütunlar arası basık kemer ve köşe danteli
        const b = 1.0, s = new THREE.Shape();
        s.moveTo(-b / 2, 0); s.lineTo(b / 2, 0); s.lineTo(b / 2, -0.32);
        s.quadraticCurveTo(b * 0.3, -0.08, 0, -0.08);
        s.quadraticCurveTo(-b * 0.3, -0.08, -b / 2, -0.32);
        ver.add(koy(levha(s, 0.04, beyaz, DUZ), x + 0.54, y + h, -0.02));
        if (y > 1 || i !== 2) korkuluk(ver, x + 0.08, x + 1.0, y, 0, 0.4, beyaz, 0.13);
      }
    });
    for (const s of [-1, 1]) for (const y of [0.3, 2.09]) korkuluk(grupla(g, s * 2.72, 0, -1.55, PI / 2), -0.45, 0.45, y, 0, 0.4, beyaz, 0.15);
    basamak(g, 0, 0.1, -2.45, 1.4, 2, '#e6dfcf');
    // Veranda sundurması, saçak, ana çatı
    g.add(koy(IZ.pahli(6.0, 0.12, 1.4, 0.03, beyaz, DUZ), 0, 3.5, -1.6));
    for (let i = 0; i < 24; i++) g.add(koy(IZ.koni(0.07, 0.12, 4, beyaz, DUZ).rotateX(PI), -2.87 + i * 0.25, 3.51, -2.27));
    silme(g, 0, 3.5, 0.8, 5.2, 3.6, 0.12, beyaz, DUZ, 0.26);
    const sund = IZ.kutu(6.0, 0.07, 1.42, cati, KIREMIT);
    sund.rotation.x = -0.12;
    g.add(koy(sund, 0, 3.66, -1.6));
    kirmaCati(g, 0, 3.67, 0.8, 5.6, 1.0, 4.0, cati);
    // Seyir kulesi
    const kule = grupla(g, 0, 3.6, 0.8);
    kule.add(IZ.kutu(1.6, 1.6, 1.6, duvar, SIVA));
    koseTasi(kule, 0, 0.4, 0, 1.6, 1.2, 1.6, beyaz);
    silme(kule, 0, 1.6, 0, 1.6, 1.6, 0.1, beyaz, DUZ, 0.2);
    kirmaCati(kule, 0, 1.77, 0, 1.95, 0.8, 1.95, cati);
    for (let i = 0; i < 4; i++) {
      const p = grupla(kule, 0, 0, 0, (i * PI) / 2);
      for (const x of [-0.32, 0.32]) pencere(grupla(p, 0, 0, 0.8), x, 0.78, 0.36, 0.66, { kemer: 'yuvarlak', sove: beyaz, soveO: DUZ, dogra: beyaz, t: 0.05 });
    }
    kule.add(koy(IZ.torna([[0.09, 0], [0.11, 0.06], [0.03, 0.14], [0.06, 0.22], [0.015, 0.3], [0.012, 0.75], [0, 0.75]], 8, '#c9a24a', DUZ), 0, 2.52, 0));
    const ok = IZ.koni(0.06, 0.16, 4, '#3a3a3a', DUZ);
    ok.rotation.z = -PI / 2;
    kule.add(koy(ok, 0.14, 3.15, 0));
    kule.add(koy(IZ.kutu(0.36, 0.025, 0.025, '#3a3a3a', DUZ), 0, 3.137, 0));
    baca(g, -1.9, 3.85, 0.95, 0.8);
    baca(g, 1.9, 3.85, 0.95, 0.8);
    // Bahçe: çakıl yol, beyaz çit, gül tarhları, süs havuzu
    g.add(koy(golgesiz(IZ.kutu(1.0, 0.03, 1.3, '#e6dcc2', PARKE)), 0, 0.1, -3.1));
    const cit = grupla(g, 0, 0.1, -3.7);
    for (const s of [-1, 1]) {
      cit.add(koy(IZ.kutu(3.2, 0.1, 0.12, '#d9cbb4', TAS), s * 2.4, 0, 0));
      korkuluk(cit, s * 2.4 - 1.55, s * 2.4 + 1.55, 0.08, 0, 0.46, beyaz, 0.17);
      cit.add(koy(IZ.pahli(0.24, 0.75, 0.24, 0.03, beyaz, MERMER), s * 0.7, 0, 0));
      cit.add(koy(IZ.kure(0.12, beyaz, DUZ), s * 0.7, 0.84, 0));
      lamba(g, s * 0.95, 0.1, -3.35, 1.2);
      cicekTarhi(g, s * 1.95, 0.1, -3.05, 1.4, 0.4, ['#b04a3c', '#f2a0c0', '#ffffff']);
      // Verandaya tırmanan begonvil
      for (let i = 0; i < 7; i++) cali(g, s * (2.82 - rast(i) * 0.25), 0.2 + i * 0.44, -2.12 - rast(i + 9) * 0.1, 0.17, i % 3 ? '#9c5b7c' : '#597f4a');
    }
    agac(g, -3.4, -2.7, 0.85);
    agac(g, 3.45, -2.6, 0.9, '#688d55');
    agac(g, -3.4, 2.8, 0.95, '#4b7348');
    cam(g, 3.4, 2.8, 1.1);
    bank(g, -3.2, 0.1, 0.4, PI / 2);
    g.add(koy(IZ.torna([[0.6, 0], [0.6, 0.2], [0.64, 0.24], [0.64, 0.3], [0.52, 0.3], [0.5, 0.18], [0, 0.18]], 20, '#e3dccd', MERMER), 3.35, 0.1, 0.4));
    g.add(koy(golgesiz(IZ.silindir(0.51, 0.51, 0.02, 20, '#4b8aa3', SU)), 3.35, 0.32, 0.4));
    g.add(koy(IZ.torna([[0.12, 0], [0.06, 0.1], [0.05, 0.35], [0.2, 0.46], [0.21, 0.5], [0, 0.48]], 12, '#efece4', MERMER), 3.35, 0.3, 0.4));
    for (let i = 0; i < 5; i++) { const a = i * 1.257; g.add(IZ.boru([[3.35, 0.8, 0.4], [3.35 + Math.cos(a) * 0.2, 1.0, 0.4 + Math.sin(a) * 0.2], [3.35 + Math.cos(a) * 0.38, 0.36, 0.4 + Math.sin(a) * 0.38]], 0.014, '#e6f6fc', SU)); }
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
