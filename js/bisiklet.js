// Kordon'da bisiklet: Konak'tan Alsancak'a kıyı boyunca sakin bir sürüş ve dönüş. Süre ve kaybetmek yoktur.
// Güzergâh gerçek kıyı çizgisinden çıkarılır; yol, palmiyeler, banklar ve yürüyenler yalnız sürüş boyunca kurulur.
(function () {
  const THREE = window.THREE, IZ = window.IZ, S = IZ.sahne;
  if (!S || !IZ.oyun) return;
  const $ = (id) => document.getElementById(id), DOKUNMA = window.matchMedia('(pointer: coarse)').matches;
  const O = IZ.oyun.ortak, P = IZ.parca, koy = IZ.koy, DUZ = { doku: 'duz' }, Y = 0.075;
  const kis = (a, b, x) => Math.min(b, Math.max(a, x)), yumusa = (h, dt) => 1 - Math.exp(-dt * h);
  // Güzergâhın kaba noktaları (harita: x doğu, y kuzey); ince ayarı kıyı uzaklığı yapar
  const KABA = [[-7.2, 0.6], [-6, 3.6], [-4, 5.9], [-0.6, 9.6], [2.6, 13.4], [5.4, 15.6], [7.6, 18.2], [9, 21.2], [9.9, 24], [10.7, 28.2], [11.4, 30.6], [13.4, 32.9], [15, 35.2], [16, 37.6], [18, 39.8], [20.8, 43], [22.8, 45.2], [24.6, 46.8], [25.7, 49], [25.9, 51.4], [26.8, 53.4], [28, 55.2]];
  const DURAK = [
    ['konak-pier', 'Konak Pier: Eski gümrük binası. Kordon buradan sonra açılıyor.'],
    ['pasaport', 'Pasaport İskelesi: Bir çay molası için güzel yer. Vapur birazdan kalkar.'],
    ['ataturk-aniti', 'Cumhuriyet Meydanı: Atatürk Anıtı sağınızda, körfeze bakıyor.'],
    ['cumhuriyet-agaci', 'Gündoğdu Meydanı: Çimler dolu, güneş körfeze iniyor.']
  ];

  function guzergah() {
    const egri = new THREE.CatmullRomCurve3(KABA.map(([x, y]) => new THREE.Vector3(x, 0, -y)), false, 'centripetal'), n = Math.round(egri.getLength() / 0.35);
    let p = egri.getSpacedPoints(n).map((v) => [v.x, -v.z]);
    const f = S.kiyiUzakligi, ara = egri.getLength() / n;
    // Kıyıdan içeri uzaklık [yol boyu başı, sonu, uzaklık]: tramvay direği, oltacı ve Kordon parkı böyle geçilir
    const PAY = [[21.5, 25.5, 1], [42.5, 52, 1.9], [55, 80, 1.75]], ic = (i) => { const q = PAY.find((k) => i * ara >= k[0] && i * ara < k[1]); return q ? q[2] : 1.36; };
    for (let tur = 0; tur < 60; tur++) {
      p = p.map(([x, y], i) => {
        const gx = f(x + 0.5, y) - f(x - 0.5, y), gy = f(x, y + 0.5) - f(x, y - 0.5), L = Math.hypot(gx, gy);
        const h = L > 0.1 ? kis(-0.12, 0.12, ic(i) - f(x, y)) : 0;
        const q = [x + (gx / (L || 1)) * h, y + (gy / (L || 1)) * h];
        if (i < 1 || i >= p.length - 1) return q;
        const a = p[i - 1], b = p[i + 1];
        return [q[0] * 0.4 + (a[0] + b[0]) * 0.3, q[1] * 0.4 + (a[1] + b[1]) * 0.3];
      });
    }
    for (let tur = 0; tur < 30; tur++) p = p.map((q, i) => (i < 1 || i >= p.length - 1 ? q : [(p[i - 1][0] + p[i + 1][0]) / 4 + q[0] / 2, (p[i - 1][1] + p[i + 1][1]) / 4 + q[1] / 2]));
    p = p.slice(Math.round(7.4 / ara), Math.round(64.4 / ara)); // baştaki kafe ve sondaki iskele dışarıda kalır
    const yol = new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, 0, -y))), boy = yol.getLength(), N = Math.ceil(boy / 0.2), n1 = yol.getSpacedPoints(N);
    // s: yol boyunca uzaklık, o: yana kayma (eksi kara, artı deniz)
    const yer = (s, o, v) => {
      const k = kis(0, N - 0.001, (s / boy) * N), i = Math.floor(k), a = n1[i], b = n1[i + 1], c = n1[Math.min(N, i + 2)], u = k - i;
      const tx = (b.x - a.x) * (1 - u) + (c.x - b.x) * u, tz = (b.z - a.z) * (1 - u) + (c.z - b.z) * u, L = Math.hypot(tx, tz) || 1;
      v = v || new THREE.Vector3();
      v.set(a.x + (b.x - a.x) * u + (tz / L) * (o || 0), 0, a.z + (b.z - a.z) * u - (tx / L) * (o || 0));
      v.aci = Math.atan2(tx, tz);
      return v;
    };
    return { yer, boy };
  }

  // Yol şeridi: kıyıyı izleyen düz bant
  function serit(R, o1, o2, y, renk, doku, bas, son) {
    const n = Math.ceil((son - bas) / 0.25), k = [], d = [], v = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const s = bas + ((son - bas) * i) / n;
      R.yer(s, o1, v); k.push(v.x, y, v.z); R.yer(s, o2, v); k.push(v.x, y, v.z);
      if (i < n) { const a = i * 2; d.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(k, 3));
    g.setIndex(d);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < d.length; i += 3) { const t = d[i]; d[i] = d[i + 1]; d[i + 1] = t; } g.setIndex(d); g.computeVertexNormals(); }
    const m = new THREE.Mesh(g, IZ.mat(renk, { doku }));
    m.receiveShadow = true;
    return m;
  }

  // Çimin kıyısında çiçek öbekleri ve ot tutamları
  const CICEK = ['#e0567f', '#f4f0e4', '#f0b93a', '#c9548f', '#e8764a'];
  function cicekler(g, R, s, i) {
    const r = (k) => { const x = Math.sin(i * 91.7 + k * 37.3) * 43758.5; return x - Math.floor(x); };
    for (let k = 0; k < 9; k++) {
      const a = R.yer(s + (r(k) - 0.5) * 0.7, -0.72 - r(k + 20) * 0.2), h = 0.045 + r(k + 40) * 0.05;
      g.add(koy(IZ.koni(0.022, h + 0.02, 5, k % 2 ? '#6f8f45' : '#87a552', DUZ), a.x, Y, a.z));
      if (k % 3) { const c = IZ.kure(0.02 + r(k + 60) * 0.012, CICEK[(i + (k > 5 ? 1 : 0)) % 5], DUZ); c.scale.y = 0.7; g.add(koy(c, a.x, Y + h + 0.015, a.z)); }
    }
  }
  // Palmiyeden palmiyeye sarkan ışık zinciri
  function isiklar(g, R, s, i, bos) {
    if ((i + 1) % 3 === 0 || !bos.some((k) => s > k[0] + 0.3 && s + 1.1 < k[1] - 0.3)) return;
    const n = [];
    for (let k = 0; k <= 8; k++) { const u = k / 8, a = R.yer(s + u * 1.1, -0.98); n.push([a.x, Y + 1.28 - Math.sin(u * Math.PI) * 0.17, a.z]); }
    g.add(IZ.boru(n, 0.003, '#3b3630', DUZ));
    n.forEach((q, k) => { if (k % 2) g.add(koy(IZ.kure(0.017, '#ffe6b0', { isik: '#ffc870', guc: 2.2 }), q[0], q[1] - 0.018, q[2])); });
  }
  // Yola boyanmış bisiklet işareti
  function isaret(g, R, s, y) {
    if (s < 0.5 || s > R.boy - 0.5) return;
    const a = R.yer(s, -0.22 * y), t = new THREE.Group(), renk = '#f3eee0', cizgi = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = IZ.kutu(0.013, 0.002, L, renk, DUZ); m.position.set((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2); m.rotation.y = Math.atan2(q[0] - p[0], q[1] - p[1]); t.add(m); };
    for (const x of [-0.085, 0.085]) { const h = new THREE.Mesh(new THREE.RingGeometry(0.043, 0.056, 24).rotateX(-Math.PI / 2), IZ.mat(renk, DUZ)); h.position.set(x, 0.002, 0); t.add(h); }
    cizgi([-0.085, 0], [-0.035, 0.1]); cizgi([-0.035, 0.1], [0.05, 0.1]); cizgi([0.05, 0.1], [0, 0]); cizgi([0, 0], [-0.035, 0.1]); cizgi([0, 0], [-0.085, 0]); cizgi([0.085, 0], [0.045, 0.13]); cizgi([0.045, 0.13], [0.085, 0.13]); cizgi([-0.055, 0.125], [-0.015, 0.125]);
    t.scale.set(1.15, 1, 1.5);
    g.add(koy(t, a.x, Y + 0.001, a.z, a.aci + (y > 0 ? 0 : Math.PI)));
  }

  function cevre(R) {
    const parcalar = [], ADIM = 11, YESIL = [[7, 14], [20.5, 37.5], [45, 49]]; // yanında boş yer olan aralıklar: çim, palmiye, bank
    for (let bas = 0; bas < R.boy; bas += ADIM) {
      const son = Math.min(R.boy, bas + ADIM), g = new THREE.Group();
      g.add(serit(R, -0.62, 0.6, Y - 0.022, '#c3baa6', 'parke', bas, son), serit(R, -0.44, 0.44, Y - 0.008, '#b4674d', 'asfalt', bas, son));
      YESIL.forEach(([a, b]) => { const s1 = Math.max(a, bas), s2 = Math.min(b, son); if (s2 - s1 > 0.3) g.add(serit(R, -1.3, -0.62, Y - 0.004, '#8aa65c', 'cim', s1, s2)); });
      for (const o of [-0.45, 0.45]) g.add(serit(R, o - 0.012, o + 0.012, Y, '#efe9da', 'duz', bas, son));
      for (let s = bas + 0.2; s < son - 0.3; s += 0.7) g.add(serit(R, -0.01, 0.01, Y, '#efe9da', 'duz', s, s + 0.32));
      for (let i = Math.ceil(bas / 1.1); i * 1.1 < son; i++) {
        const s = i * 1.1, a = R.yer(s, -0.98);
        if (!YESIL.some((k) => s > k[0] + 0.3 && s < k[1] - 0.3)) continue;
        cicekler(g, R, s + 0.55, i);
        if (i % 3) { isiklar(g, R, s, i, YESIL); P.palmiye(g, a.x, Y, a.z, 0.85 + ((i * 7) % 5) * 0.05); continue; }
        P.bank(g, a.x, Y, a.z, a.aci + Math.PI / 2);
        if (i % 6 === 0) for (const k of [-0.16, 0.14]) { const c = R.yer(s + k, -0.8); P.kisi(g, c.x, Y, c.z, ['#c05a41', '#e8dcc0', '#3f6c8f', '#6d8449'][(i / 6 + (k > 0 ? 1 : 0)) % 4]); }
      }
      for (let i = Math.ceil((bas - 2) / 8); i * 8 + 2 < son; i++) isaret(g, R, i * 8 + 2, i % 2 ? 1 : -1);
      g.traverse((o) => { if (o.isMesh && !(o.material.userData && o.material.userData.guc)) o.castShadow = o.geometry.type !== 'BufferGeometry' || o.position.y > 0.1; });
      IZ.birlestir(g);
      S.scene.add(g);
      parcalar.push(g);
    }
    return parcalar;
  }

  // Bisiklet ve binicisi; önü +z. oynat(tekerlek açısı, pedal açısı, eğim)
  function bisikletli() {
    const g = new THREE.Group(), b = new THREE.Group(), KROM = '#b9bdc0', RENK = '#2f7f86', r = 0.105, TZ = 0.165;
    const teker = [-TZ, TZ].map((z) => {
      const t = new THREE.Group(), l = new THREE.Mesh(new THREE.TorusGeometry(r - 0.008, 0.0085, 8, 32), IZ.mat('#26282a', DUZ));
      l.rotation.y = Math.PI / 2; t.add(l);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI; t.add(P.uzuv([0, Math.cos(a) * (r - 0.012), Math.sin(a) * (r - 0.012)], [0, -Math.cos(a) * (r - 0.012), -Math.sin(a) * (r - 0.012)], 0.0014, 0.0014, KROM, DUZ)); }
      IZ.birlestir(t); t.position.set(0, r, z); g.add(t); return t;
    });
    const PED = [0, 0.095, -0.025], SELE = [0, 0.232, -0.085], GID = [0, 0.262, 0.115], c = (a, d, k, renk) => b.add(P.uzuv(a, d, k, k, renk || RENK, DUZ));
    c([0, r, -TZ], PED, 0.0055); c(PED, SELE, 0.0075); c([0, 0.2, -0.07], [0, r, -TZ], 0.005); c(PED, [0, 0.19, 0.125], 0.008); c([0, 0.2, -0.07], [0, 0.215, 0.12], 0.0075); c([0, r, TZ], GID, 0.0065);
    c([-0.066, 0.272, 0.085], [0.066, 0.272, 0.085], 0.0055, KROM); c([0, 0.262, 0.115], [0, 0.272, 0.085], 0.006, KROM);
    for (const s of [-1, 1]) c([s * 0.066, 0.272, 0.095], [s * 0.066, 0.272, 0.058], 0.0085, '#4a3226');
    const sele = IZ.kure(0.03, '#4a3226', DUZ); sele.scale.set(0.9, 0.4, 1.35); b.add(koy(sele, 0, 0.236, -0.088));
    // Çamurluk, zil, arka lamba ve hasır sepet
    for (const z of [-TZ, TZ]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r + 0.012, 0.006, 6, 18, 2.2), IZ.mat(RENK, DUZ)); m.rotation.set(0, Math.PI / 2, 0.45, 'YXZ'); b.add(koy(m, 0, r, z)); m.rotation.y = Math.PI / 2; }
    b.add(koy(IZ.kure(0.011, KROM, { doku: 'metal' }), 0.035, 0.277, 0.085), koy(IZ.kure(0.011, '#d8402c', { isik: '#ff4a30', guc: 1.2 }), 0, 0.19, -0.135));
    b.add(koy(IZ.torna([[0, 0], [0.04, 0], [0.052, 0.06], [0.055, 0.062], [0.049, 0.062], [0.038, 0.006], [0, 0.006]], 14, '#b98d52', { doku: 'ahsap' }), 0, 0.235, 0.17));
    // Sepetin önünde küçük bir demet, arkada rulo örtü
    for (let i = 0; i < 7; i++) b.add(koy(IZ.kure(0.011, CICEK[i % 5], DUZ), Math.cos(i * 2.4) * 0.028, 0.306 + (i % 3) * 0.008, 0.205 + Math.sin(i * 2.4) * 0.012));
    const rulo = IZ.silindir(0.024, 0.024, 0.11, 14, '#f1e6cc', DUZ); rulo.rotation.z = Math.PI / 2; b.add(koy(rulo, 0.055, 0.236, -0.165));
    for (const x of [-0.03, 0.03]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.0245, 0.003, 6, 18), IZ.mat('#7a4a2c', DUZ)); h.rotation.y = Math.PI / 2; b.add(koy(h, x, 0.236, -0.165)); }
    c([-0.03, 0.21, -0.225], [-0.03, 0.21, -0.09], 0.003, KROM); c([0.03, 0.21, -0.225], [0.03, 0.21, -0.09], 0.003, KROM); c([0, 0.21, -0.2], [0, r, -TZ], 0.003, KROM);
    IZ.birlestir(b); g.add(b);
    const krank = new THREE.Group(), KR = 0.036;
    krank.add(P.uzuv([-0.026, 0, 0], [0.026, 0, 0], 0.005, 0.005, KROM, DUZ));
    for (const s of [-1, 1]) krank.add(P.uzuv([s * 0.022, 0, 0], [s * 0.022, s * KR, 0], 0.0035, 0.0035, KROM, DUZ), koy(IZ.kutu(0.03, 0.006, 0.022, '#2f3234', DUZ), s * 0.034, s * KR - 0.003, 0));
    IZ.birlestir(krank); krank.position.fromArray(PED); g.add(krank);
    // Sepetteki gevrekler toplandıkça görünür
    const gevrekler = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(simitGeo(), simitMat); m.scale.setScalar(0.024); m.rotation.set(1.2 + (i % 3) * 0.35, i * 1.3, i); m.position.set(Math.cos(i * 2.4) * 0.018, 0.27 + i * 0.0065, 0.17 + Math.sin(i * 2.4) * 0.018); m.visible = false; g.add(m); return m; });

    const kisi = P.yolcu({ renk: '#d8573f', pantolon: '#3d5573', sac: '#6b4226', sapka: 'hasir', kadin: true, topuz: true, kisa: true, yaka: '#f4ecd8' }), [govde, ...uz] = kisi.children, HY = 0.191, KALDIR = 0.062, HZ = -0.078, EG = 0.3;
    kisi.position.set(0, KALDIR, HZ);
    // At kuyruğu ve uçuşan fular
    const kuyruk = new THREE.Group(), fular = new THREE.Group();
    kuyruk.add(IZ.boru([[0, 0, 0], [0, -0.012, -0.024], [0, -0.05, -0.034], [0, -0.095, -0.026]], 0.0125, '#6b4226', DUZ), koy(IZ.kure(0.0115, '#f0b93a', DUZ), 0, 0.001, -0.008));
    for (const s of [-1, 1]) { const f = IZ.boru([[0, 0, 0], [s * 0.008, 0.004, -0.04], [s * 0.016, -0.004, -0.085]], 0.007, '#f0b93a', DUZ); f.scale.y = 0.55; fular.add(f); }
    govde.add(koy(kuyruk, 0, 0.462, -0.052), koy(fular, 0, 0.402, -0.028));
    govde.rotation.x = EG; govde.position.set(0, HY - Math.cos(EG) * HY, -Math.sin(EG) * HY);
    // Yanlara göre: [kol, bacak, kol, bacak]
    const alt = (u) => u.children.find((q) => q.isGroup), kol = [uz[0], uz[2]], bacak = [uz[1], uz[3]];
    const ikiKemik = (ust, on, hy, hz, L1, L2, yon) => { // yon: 1 diz (öne), -1 dirsek (arkaya)
      const dy = hy - ust.position.y, dz = hz - ust.position.z, d = kis(0.02, (L1 + L2) * 0.998, Math.hypot(dy, dz)), fi = Math.atan2(dz, -dy);
      const a = Math.acos(kis(-1, 1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), k = Math.PI - Math.acos(kis(-1, 1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)));
      ust.rotation.set(-(fi + yon * a), 0, 0); on.rotation.set(yon * k, 0, 0);
    };
    kol.forEach((k) => { k.position.y = HY + Math.cos(EG) * 0.119; k.position.z = Math.sin(EG) * 0.119; ikiKemik(k, alt(k), 0.28 - KALDIR, 0.075 - HZ, 0.067, 0.094, -1); });
    g.add(kisi);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return {
      g, gevrekler,
      oynat(tek, ped, egim, ruzgar, t) {
        teker.forEach((t) => { t.rotation.x = tek; });
        krank.rotation.x = ped;
        bacak.forEach((k, i) => { const s = i ? 1 : -1; ikiKemik(k, alt(k), PED[1] + Math.cos(ped) * KR * s - KALDIR, PED[2] + Math.sin(ped) * KR * s - HZ, 0.0842, 0.13, 1); });
        g.rotation.z = egim;
        const u = Math.min(1, ruzgar || 0);
        kuyruk.rotation.x = 0.15 + u * 0.75 + Math.sin(t * 6) * 0.07 * (0.3 + u); kuyruk.rotation.z = Math.sin(t * 4.3) * 0.12 - egim * 2;
        fular.rotation.x = -0.9 + u * 0.85 + Math.sin(t * 11) * 0.12 * u; fular.rotation.y = Math.sin(t * 7) * 0.2;
      }
    };
  }
  let _simit = null, simitMat = null;
  const simitGeo = () => { if (!_simit) { _simit = O.simitGeometrisi(); simitMat = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#b8a878', roughness: 0.55, emissive: new THREE.Color('#5a3312'), emissiveIntensity: 0.1 }); } return _simit; };

  // "Çın çın": iki kısa metal tınısı
  function zilSesi() {
    const M = IZ.ses, b = M && M.baglam;
    if (!b || b.state !== 'running') return;
    [0, 0.13].forEach((g) => [[2350, 0.09], [3170, 0.06], [5290, 0.03]].forEach(([f, guc]) => {
      const t = b.currentTime + g, o = b.createOscillator(), k = b.createGain();
      o.frequency.value = f; k.gain.setValueAtTime(0.0001, t); k.gain.linearRampToValueAtTime(guc, t + 0.004); k.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(k); k.connect(M.cikis); o.start(t); o.stop(t + 0.6); o.onended = () => k.disconnect();
    }));
  }

  // Haritanın yola denk gelen bank ve lambaları sürüş boyunca gizlenir; dönen işlev yerine koyar
  function yoluAc(R) {
    const nokta = [], a = new THREE.Vector3(), m = new THREE.Matrix4(), sifir = new THREE.Matrix4().makeScale(0, 0, 0), geri = [];
    for (let s = 0; s < R.boy; s += 0.2) { R.yer(s, 0, a); nokta.push([a.x, a.z]); }
    S.scene.children.forEach((o) => {
      if (!o.isInstancedMesh || o.count > 400 || o.instanceMatrix.usage === THREE.DynamicDrawUsage) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        const x = m.elements[12], z = m.elements[14];
        if (!nokta.some((n) => Math.hypot(n[0] - x, n[1] - z) < 0.5)) continue;
        geri.push([o, i, m.clone()]);
        o.setMatrixAt(i, sifir); o.instanceMatrix.needsUpdate = true;
      }
    });
    return () => geri.forEach(([o, i, k]) => { o.setMatrixAt(i, k); o.instanceMatrix.needsUpdate = true; });
  }

  function bisiklet() {
    O.hazirla('ucus');
    document.body.classList.add('bisiklet');
    S.kameraSerbest = true;
    S.controls.enabled = false;
    if (IZ.ses) IZ.ses.uyandir();
    const kutu = O.kutu, kamera = S.camera, eski = { near: kamera.near, fov: kamera.fov };
    const R = guzergah(), yer = R.yer, BAS = 2.4, SON = R.boy - 2.6, cev = cevre(R), bis = bisikletli(), yoluKapat = yoluAc(R);
    S.scene.add(bis.g);
    const mod = (ad) => { S.gokyuzu.modSec(ad); document.body.classList.toggle('gece', ad === 'gece'); };
    mod('gunbatimi');

    // Her yönde 12 gevrek; dönüştekiler gidiş bitince yola dizilir
    const TOPLAM = 24, gevrek = Array.from({ length: TOPLAM / 2 }, () => { const m = new THREE.Mesh(simitGeo(), simitMat); m.scale.setScalar(0.078); m.castShadow = true; S.scene.add(m); return { m, s: 0, o: 0, var: false }; });
    const diz = (tek) => gevrek.forEach((q, i) => { q.s = BAS + 3.5 + ((SON - BAS - 6) * (i + (tek ? 0.5 : 0))) / gevrek.length; q.o = Math.sin(i * 2.1 + (tek ? 1 : 0)) * 0.3; q.var = true; q.m.visible = true; yer(q.s, q.o, q.m.position); });
    diz(false);
    // Yürüyenler
    const KILIK = [{ renk: '#c05a41', kadin: true }, { renk: '#3f6c8f', gozluk: true }, { renk: '#d9a93b', kadin: true, etek: true }, { renk: '#e8e2d4', yasli: true, sapka: 'kasket' }, { renk: '#6d8449', biyik: true }, { renk: '#8a5a83', kadin: true, sapka: 'hasir' }, { renk: '#4f8a86', canta: '#7a4a2c' }];
    const yaya = KILIK.map((k, i) => { const g = P.yolcu(k); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); S.scene.add(g); return { g, s: BAS + 6 + ((SON - BAS - 8) * i) / KILIK.length, o: i % 2 ? 0.2 : -0.18, ilk: i % 2 ? 0.2 : -0.18, hiz: (i % 3 ? 0.17 : -0.15), t: i, kac: 0, selam: 0, sayildi: false }; });

    // Yanında süzülen martılar ve ışıkta yüzen tozlar
    const martilar = Array.from({ length: 5 }, (_, i) => { const m = IZ.tasit.marti(); m.scale.setScalar(0.2 + (i % 3) * 0.03); S.scene.add(m); return { m, u: 2.5 + i * 1.7, o: 1.9 + ((i * 1.3) % 2.4), y: 1.15 + ((i * 0.37) % 0.8), f: i * 2.1 }; });
    const TOZ = 70, tozYer = new Float32Array(TOZ * 3), tozF = Array.from({ length: TOZ }, () => [Math.random() * 6, Math.random() * 1.7, Math.random() * 6, Math.random() * 6.3]);
    const tozGeo = new THREE.BufferGeometry(); tozGeo.setAttribute('position', new THREE.BufferAttribute(tozYer, 3));
    const tk = document.createElement('canvas'); tk.width = tk.height = 32;
    const tc = tk.getContext('2d'), tg = tc.createRadialGradient(16, 16, 0, 16, 16, 16); tg.addColorStop(0, 'rgba(255,255,255,1)'); tg.addColorStop(0.35, 'rgba(255,255,255,.4)'); tg.addColorStop(1, 'rgba(255,255,255,0)'); tc.fillStyle = tg; tc.fillRect(0, 0, 32, 32);
    const tozMat = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(tk), color: '#ffd9a0', size: 0.028, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    const toz = new THREE.Points(tozGeo, tozMat); toz.frustumCulled = false; S.scene.add(toz);

    kutu.innerHTML = '<div class="oyunUst"><b id="oyunBaslik">Kordon\'da bisiklet</b><span id="oyunPuan"></span><button id="oyunCik" aria-label="Oyundan çık">×</button></div>' +
      '<p id="oyunMetin"></p><p id="oyunIpucu">' + (DOKUNMA ? 'Sol düğmeler: yön · Sağ düğmeler: zil ve pedal' : 'Pedal: W ya da ↑ · Fren: S ya da ↓ · Yön: A/D ya da ←/→ · Zil: boşluk') + '</p>';
    $('oyunCik').addEventListener('click', IZ.oyun.bitir);
    const { basili, kaldir } = O.denetim(['sol', 'sag', 'yukari', 'asagi', 'hiz'], '<div><button data-t="sol" aria-label="Sola">◀</button><button data-t="sag" aria-label="Sağa">▶</button></div>' +
      '<div><button data-t="hiz" class="zil" aria-label="Zil çal">Zil</button><button data-t="yukari" aria-label="Pedal çevir">▲</button></div>');
    const metin = $('oyunMetin');
    let mesaj = 0;
    const soyle = (yazi, sn, sinif) => { metin.className = sinif || ''; metin.textContent = yazi; mesaj = sn; };
    soyle('Hedef Alsancak, sonra geri. Acele yok; sepet boş, gevrekler yolda.', 6);

    // Kısa basış iki kare arasında kaçmasın diye zil doğrudan olaydan alınır
    const zilTus = (e) => { if (e.key === ' ' && !e.repeat) zilBasildi = true; };
    window.addEventListener('keydown', zilTus);
    document.querySelector('#ucusTuslari .zil').addEventListener('pointerdown', () => { zilBasildi = true; });

    // Durum: s yol boyunca uzaklık, y gidiş yönü (1 Alsancak'a, -1 Konak'a), o yana kayma
    let s = BAS, y = 1, o = 0, hiz = 0, yan = 0, tek = 0, ped = 0, sure = 0, alinan = 0, selam = 0, donus = 0, zilBasildi = false, bitti = false, ilk = true, aksam = false;
    const duraklar = DURAK.map(([id, yazi]) => { const v = S.yerler.find((q) => q.veri.id === id); let e = 0, en = 1e9; if (v) for (let i = 0; i < R.boy; i += 0.5) { const p = yer(i), d = Math.hypot(p.x - v.grup.position.x, p.z - v.grup.position.z); if (d < en) { en = d; e = i; } } return { s: e, yazi, dedi: !v }; });
    const p = new THREE.Vector3(), kam = new THREE.Vector3(), bak = new THREE.Vector3(), q = new THREE.Vector3();
    let yon = yer(s).aci, kamYon = yon;

    S.kareler.push((dt, t) => {
      if (bitti) return;
      dt = Math.min(dt, 0.05);
      sure += dt;
      if (donus > 0) { // yol sonunda geniş dönüş
        donus = Math.max(0, donus - dt / 2.4);
        hiz += (0.5 - hiz) * yumusa(3, dt);
      } else {
        hiz += (basili.yukari ? 0.95 : 0) * dt - (basili.asagi ? 2.6 : 0) * dt;
        hiz = kis(0, 1.75, hiz * (1 - 0.32 * dt));
        yan += (((basili.sag ? 1 : 0) - (basili.sol ? 1 : 0)) * Math.min(1, hiz * 1.6) - yan) * yumusa(6, dt);
        // Sağ, gidişte kara (eksi), dönüşte deniz (artı) yanıdır
        o = kis(-0.38, 0.38, o - yan * y * 0.75 * dt);
        s = kis(BAS, SON, s + y * hiz * dt);
      }
      const u = donus > 0 ? 1 - donus : 0, kayma = donus > 0 ? Math.sin(u * Math.PI) * 0.45 : 0;
      yer(s + kayma, donus > 0 ? o + (-2 * o) * u : o, p);
      const hedefYon = p.aci + (donus > 0 ? u * Math.PI : y < 0 ? Math.PI : 0);
      yon = hedefYon - (donus > 0 ? 0 : yan * 0.3);
      tek += (hiz * dt) / 0.105;
      if (basili.yukari || donus > 0) ped += hiz * dt * 3.6;
      bis.g.position.set(p.x, Y, p.z);
      bis.g.rotation.set(0, yon, 0);
      bis.oynat(tek, ped, yan * 0.13, hiz / 1.5, t);

      // Kamera: arkada, omuz üstünde; dönüşlerde ağır ağır toparlanır
      const fark = Math.atan2(Math.sin(hedefYon - kamYon), Math.cos(hedefYon - kamYon));
      kamYon += fark * (ilk ? 1 : yumusa(donus > 0 ? 1.6 : 2.6, dt));
      const UZ = kamera.aspect < 1 ? 2.1 : 1.65;
      kam.set(p.x - Math.sin(kamYon) * UZ, 0.98, p.z - Math.cos(kamYon) * UZ);
      kamera.position.lerp(kam, ilk ? 1 : yumusa(7, dt));
      bak.set(p.x + Math.sin(kamYon) * 1.6, 0.46, p.z + Math.cos(kamYon) * 1.6);
      kamera.lookAt(bak);
      S.controls.target.copy(bak);
      const fov = 48 + hiz * 3;
      if (kamera.near !== 0.25 || Math.abs(fov - kamera.fov) > 0.1) { kamera.near = 0.25; kamera.fov += (fov - kamera.fov) * (ilk ? 1 : yumusa(2, dt)); kamera.updateProjectionMatrix(); }
      ilk = false;

      // Gevrekler
      gevrek.forEach((g, i) => {
        if (!g.var) return;
        g.m.position.y = Y + 0.24 + Math.sin(t * 2 + i) * 0.02;
        g.m.rotation.y = t * 1.6 + i;
        if (Math.abs(g.s - s) < 0.22 && Math.abs(g.o - o) < 0.19 && donus <= 0) {
          g.var = false; g.m.visible = false;
          if (alinan < bis.gevrekler.length) bis.gevrekler[alinan].visible = true;
          alinan++;
          if (IZ.ses) IZ.ses.tikla('dogru');
          if (mesaj <= 1) soyle(alinan === 1 ? 'İlk gevrek sepette. Hâlâ sıcak!' : alinan % 6 === 0 ? 'Sepet doluyor. Martılar da fark etti.' : 'Gevrek sepete girdi.', 1.6, 'dogru');
        }
      });
      martilar.forEach((k, i) => {
        const ss = s + y * (k.u - 2 + Math.sin(t * 0.23 + k.f) * 1.6), o2 = k.o + Math.sin(t * 0.4 + k.f) * 0.5;
        yer(ss, o2, q);
        k.m.position.set(q.x, k.y + Math.sin(t * 0.8 + k.f) * 0.14, q.z);
        k.m.rotation.set(0, q.aci - Math.PI / 2 + (y < 0 ? Math.PI : 0) + Math.sin(t * 0.4 + k.f) * 0.2, 0);
        k.m.userData.cirp(t * 6 + k.f, Math.max(0.08, 0.32 + Math.sin(t * 0.7 + i * 1.9) * 0.4), 0);
      });
      const sar = (a, m) => a - Math.floor(a / 6) * 6 - 3 + m; // tozlar binicinin çevresindeki kutuda döner durur
      tozF.forEach((a, i) => { tozYer[i * 3] = sar(a[0] + t * 0.05 - p.x, p.x); tozYer[i * 3 + 1] = 0.12 + a[1] + Math.sin(t * 0.5 + a[3]) * 0.08; tozYer[i * 3 + 2] = sar(a[2] + Math.sin(t * 0.3 + a[3]) * 0.2 - p.z, p.z); });
      tozGeo.attributes.position.needsUpdate = true;
      // Zil: öndekiler kenara çekilip el sallar
      const zil = zilBasildi; zilBasildi = false;
      if (zil) zilSesi();
      yaya.forEach((k) => {
        const ileri = (k.s - s) * y;
        if (zil && ileri > -0.2 && ileri < 5 && k.kac <= 0 && donus <= 0) {
          k.kac = 5; k.selam = 2.2;
          if (!k.sayildi) { k.sayildi = true; selam++; soyle('Yol verdiler, el de salladılar.', 1.8, 'dogru'); }
        }
        if (Math.abs(ileri) < 0.24 && Math.abs(k.o - o) < 0.17 && k.kac <= 0 && donus <= 0) { hiz *= 0.25; k.kac = 3; soyle('Pardon! Yaklaşırken zil çalın.', 2.2, 'yanlis'); }
        if (k.kac > 0) k.kac -= dt;
        if (k.selam > 0) k.selam -= dt;
        const el = k.selam > 0;
        k.o += ((k.kac > 0 ? (k.ilk > 0 ? 0.58 : -0.58) : k.ilk) - k.o) * yumusa(3.5, dt);
        if (!el) k.s += k.hiz * dt;
        if (k.s < BAS + 1 || k.s > SON - 1) k.hiz = k.s < BAS + 1 ? Math.abs(k.hiz) : -Math.abs(k.hiz);
        k.t += dt * 6.5;
        yer(k.s, k.o, q);
        k.g.position.set(q.x, Y, q.z);
        k.g.rotation.y = el ? Math.atan2(p.x - q.x, p.z - q.z) : q.aci + (k.hiz < 0 ? Math.PI : 0);
        k.g.userData.oynat(el ? null : k.t, el ? t * 9 : null);
      });
      duraklar.forEach((d) => { if (!d.dedi && y > 0 && s > d.s - 2) { d.dedi = true; soyle(d.yazi, 5); } });
      if (y > 0 && s >= SON) {
        y = -1; donus = 1;
        yaya.forEach((k) => { k.sayildi = false; });
        diz(true);
        soyle('Alsancak! Geri dönüyoruz; körfez şimdi sağınızda.', 5);
      }
      if (y < 0 && !aksam && s < R.boy * 0.45) { aksam = true; mod('gece'); soyle('Akşam oldu, Kordon\'un lambaları yandı.', 4); }
      $('oyunPuan').textContent = alinan + '/' + TOPLAM + ' gevrek · ' + Math.round(hiz * 11) + ' km/sa';
      if (mesaj > 0) mesaj -= dt;
      else { metin.className = ''; metin.textContent = (y > 0 ? 'Alsancak\'a ' : 'Konak\'a ') + Math.max(0, Math.round((y > 0 ? SON - s : s - BAS) * 5) * 10) + ' m'; }
      if (y < 0 && donus <= 0 && s <= BAS + 0.05) {
        bitti = true;
        const once = O.rekor.oku('bisiklet');
        if (alinan > once) O.rekor.yaz('bisiklet', alinan);
        O.tuslar.hidden = true;
        O.sonEkrani('Tur tamam', [alinan + ' gevrek topladınız, ' + selam + ' kişi size el salladı.', alinan > once ? 'Yeni rekor!' + (once ? ' Önceki: ' + once + '.' : '') : 'En iyi turunuz: ' + once + ' gevrek.', 'Kordon yerinde duruyor. Yarın yine geliriz.'], bisiklet);
      }
    });

    O.temizleyici(() => {
      kaldir(); yoluKapat(); window.removeEventListener('keydown', zilTus);
      O.sil(cev.concat(bis.g, toz, martilar.map((k) => k.m), gevrek.map((g) => g.m), yaya.map((k) => k.g)));
      _simit = null; simitMat.dispose(); tozMat.map.dispose(); tozMat.dispose();
      document.body.classList.remove('bisiklet');
      mod(document.querySelector('#modlar button[data-mod].secili').dataset.mod);
      kamera.near = eski.near; kamera.fov = eski.fov; kamera.updateProjectionMatrix();
      O.kamerayiBirak(p.x, p.z);
    });
  }

  IZ.oyun.bisiklet = bisiklet;
})();
