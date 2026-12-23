// Hareketli öğeler: vapurlar, tekneler, tramvaylar, trenler, otobüsler, arabalar, martılar.
// Model fabrikaları IZ.tasit altında dışa açılır (oyunlar da bunları kullanır); hepsinin önü yerel +x, sağı +z yönündedir.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  IZ.kur = IZ.kur || {};

  // ---------- Malzemeler ----------
  const CAM_RENK = '#1c2932', PENCERE_RENK = '#27363f';
  const DUZ = { doku: 'duz' };
  const BOYA = { puruz: 0.36, metal: 0.06, doku: 'duz' };
  const SAC = { puruz: 0.5, metal: 0.05, doku: 'metal' }; // tekne sacı: levha ekleri ve hafif kir
  const SICAK = { puruz: 0.2, isik: '#ffd08a', guc: 0.36, doku: 'cam' }; // aydınlık pencere
  const KARANLIK = { puruz: 0.2, isik: '#141a24', guc: 0.4, doku: 'cam' }; // ışıksız cam
  const FAR = { puruz: 0.2, isik: '#fff1c4', guc: 1.8, doku: 'cam' };
  const STOP = { puruz: 0.2, isik: '#ff2b1c', guc: 1.5, doku: 'cam' };
  const lamba = (renk, guc) => ({ puruz: 0.2, isik: renk, guc: guc || 1.4, doku: 'cam' });
  // Otomobil boyası ayrı ağ kalır: filoda her örnek kendi rengini alır, çevreyi hafifçe yansıtır
  const otoBoyalari = {};
  const otoBoya = (renk) => otoBoyalari[renk] || (otoBoyalari[renk] = new THREE.MeshStandardMaterial({ color: renk, roughness: 0.27, metalness: 0.22 }));

  // ---------- Kütle araçları ----------
  // Üçgen dizisinden ağ kurar; aralarındaki açı kırılma açısından küçük yüzler yumuşak gölgelenir.
  function agKur(ucgenler, renk, o, kirilma) {
    const n = ucgenler.length / 9, konum = new Float32Array(ucgenler), normal = new Float32Array(konum.length);
    const yuz = [], kose = new Map(), esik = Math.cos(((kirilma === undefined ? 42 : kirilma) * Math.PI) / 180);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const ad = (i) => Math.round(konum[i] * 2000) + ',' + Math.round(konum[i + 1] * 2000) + ',' + Math.round(konum[i + 2] * 2000);
    for (let f = 0; f < n; f++) {
      a.fromArray(konum, f * 9); b.fromArray(konum, f * 9 + 3); c.fromArray(konum, f * 9 + 6);
      const v = b.sub(a).cross(c.sub(a)).clone();
      yuz.push({ v, birim: v.clone().normalize() });
      for (let k = 0; k < 3; k++) {
        const h = ad(f * 9 + k * 3);
        if (!kose.has(h)) kose.set(h, []);
        kose.get(h).push(f);
      }
    }
    for (let f = 0; f < n; f++) for (let k = 0; k < 3; k++) {
      const i = f * 9 + k * 3, t = new THREE.Vector3();
      kose.get(ad(i)).forEach((g) => { if (g === f || yuz[g].birim.dot(yuz[f].birim) > esik) t.add(yuz[g].v); });
      t.normalize().toArray(normal, i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    const m = new THREE.Mesh(geo, o && o.isMaterial ? o : IZ.mat(renk, o));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  // Eşit noktalı kapalı halkaları birbirine bağlar, uçlarını kapatır. Yüz yönü hacimden bulunur.
  function loft(halkalar, renk, o, kirilma) {
    const u = [], ucgen = (a, b, c) => {
      const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2];
      if (Math.hypot(y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) > 1e-7) u.push(a, b, c);
    };
    const n = halkalar[0].length;
    for (let i = 0; i < halkalar.length - 1; i++) for (let k = 0; k < n; k++) {
      const p = halkalar[i], q = halkalar[i + 1], m = (k + 1) % n;
      ucgen(p[k], q[k], q[m]);
      ucgen(p[k], q[m], p[m]);
    }
    [[halkalar[0], 1], [halkalar[halkalar.length - 1], -1]].forEach(([h, yon]) => {
      const orta = [0, 1, 2].map((e) => h.reduce((t, p) => t + p[e], 0) / n);
      for (let k = 0; k < n; k++) { const m = (k + 1) % n; if (yon > 0) ucgen(orta, h[k], h[m]); else ucgen(orta, h[m], h[k]); }
    });
    let hacim = 0;
    const m = halkalar[0][0];
    for (let i = 0; i < u.length; i += 3) {
      const [a, b, c] = [u[i], u[i + 1], u[i + 2]].map((p) => [p[0] - m[0], p[1] - m[1], p[2] - m[2]]);
      hacim += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    }
    if (hacim < 0) for (let i = 0; i < u.length; i += 3) { const t = u[i + 1]; u[i + 1] = u[i + 2]; u[i + 2] = t; }
    return agKur(u.flat(), renk, o, kirilma);
  }
  // x ekseni boyunca yuvarlak köşeli kesitler: [x, alt yarı en, üst yarı en, y0, y1, üst köşe, alt köşe]
  function govde(kesitler, renk, o, kose) {
    const K = kose || 3;
    return loft(kesitler.map(([x, ea, eu, y0, y1, ru, ra]) => {
      const h = [];
      [[1, 1, eu, y1, ru, 0], [-1, 1, eu, y1, ru, 1], [-1, -1, ea, y0, ra, 2], [1, -1, ea, y0, ra, 3]].forEach(([sz, sy, e, y, r, c]) => {
        for (let k = 0; k <= K; k++) {
          const a = ((c + k / K) * Math.PI) / 2;
          h.push([x, y - sy * r + Math.sin(a) * r, sz * (e - r) + Math.cos(a) * r]);
        }
      });
      return h;
    }), renk, o);
  }
  // Tekne ve kamara planı: y yüksekliğinde, kıç xk ile baş xb arasında kapalı halka
  // burun: başın daralmaya başladığı boy, us/kok: başın sivriliği, z: yana kaydırma
  function plan(y, xk, xb, en, p) {
    p = p || {};
    const burun = p.burun || (xb - xk) * 0.4, us = p.us || 2, kok = p.kok || 1, kic = p.kic || 0.35, z = p.z || 0, yan = [];
    [1, 0.93, 0.6, 0].forEach((t) => yan.push([xk + kic * (1 - t), en * Math.pow(1 - Math.pow(t, 3), 0.4)]));
    [0, 0.3, 0.55, 0.75, 0.9, 1].forEach((t) => yan.push([xb - burun * (1 - t), en * Math.pow(1 - Math.pow(t, us), kok)]));
    const h = yan.map(([x, e]) => [x, y, z + e]);
    return h.concat(yan.reverse().map(([x, e]) => [x, y, z - e]));
  }
  const YUVARLAK = { burun: 0.7, us: 2, kok: 0.5 }; // kamaraların yuvarlak ön cephesi
  // İki nokta arasında dört köşe çubuk
  function cubuk(a, b, r, renk, o) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), y = B.clone().sub(A).normalize();
    const u = new THREE.Vector3(Math.abs(y.y) > 0.9 ? 1 : 0, Math.abs(y.y) > 0.9 ? 0 : 1, 0).cross(y).normalize(), v = u.clone().cross(y);
    const h = [A, B].map((p) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => p.clone().addScaledVector(u, s * r).addScaledVector(v, t * r).toArray()));
    return loft(h, renk, o || DUZ, 10);
  }
  // Plan halkasını izleyen korkuluk; x sınırları verilirse yalnız o arada
  function korkuluk(g, halka, h, renk, x0, x1) {
    const n = halka.length, ic = (p) => (x0 === undefined || p[0] >= x0) && (x1 === undefined || p[0] <= x1);
    for (let k = 0; k < n; k++) {
      const a = halka[k], b = halka[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      if (L < 0.04 || !ic(a) || !ic(b)) continue;
      for (const f of [1, 0.66, 0.33]) g.add(cubuk([a[0], a[1] + h * f, a[2]], [b[0], b[1] + h * f, b[2]], f === 1 ? 0.011 : 0.006, renk));
      const adet = Math.max(1, Math.round(L / 0.36));
      for (let i = 0; i < adet; i++) {
        const t = i / adet, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t;
        g.add(cubuk([x, a[1], z], [x, a[1] + h, z], 0.009, renk));
      }
    }
  }
  // Plan halkasının dış yüzüne eşit aralıklı pencereler; cerceve verilirse camın çevresinde doğrama kalır
  function pencereler(g, halka, y, h, gen, ara, o, cerceve, kalin) {
    const n = halka.length;
    for (let k = 0; k < n; k++) {
      const a = halka[k], b = halka[(k + 1) % n], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz);
      if (L < 0.1) continue;
      const adet = Math.max(1, Math.floor(L / ara)), w = Math.min(gen, L * 0.8);
      for (let i = 0; i < adet; i++) {
        const t = (i + 0.5) / adet, x = a[0] + dx * t, z = a[2] + dz * t, aci = Math.atan2(-dz, dx);
        if (cerceve) g.add(IZ.koy(IZ.kutu(w + 0.035, h + 0.035, 0.03, cerceve, DUZ), x, y - 0.0175, z, aci));
        g.add(IZ.koy(IZ.kutu(w, h, kalin || 0.07, CAM_RENK, o), x, y, z, aci));
      }
    }
  }
  // Gövdenin iki yanına oturan levha (cam, şerit, kapı): yalnız dışa bakan iki yüzü vardır
  function yanlar(w, h, d, renk, o) {
    const x = w / 2, z = d / 2, u = [];
    [z, -z].forEach((k) => { const s = Math.sign(k) * x; u.push(-s, 0, k, s, 0, k, s, h, k, -s, 0, k, s, h, k, -s, h, k); });
    return agKur(u, renk, o);
  }
  function yatay(m, x, y, z) { // tabanı z'de, ekseni z boyunca yatan silindir (tekerlek, ırgat)
    m.geometry.rotateX(Math.PI / 2);
    return IZ.koy(m, x, y, z);
  }
  function tekerlek(g, x, z, r, en) { // z: dış yüz
    const s = Math.sign(z);
    g.add(yatay(IZ.silindir(r, r, en, 10, '#1d1f22', DUZ), x, r, s > 0 ? z - en : z));
    g.add(yatay(IZ.silindir(r * 0.62, r * 0.45, 0.02, 8, '#a9afb4', BOYA), x, r, s > 0 ? z - 0.008 : z - 0.012));
  }

  // Bir modelin bütün camları ve lambaları tek malzemeyle çizilir; yaydıkları ışık köşe rengindedir.
  let isikMat = null;
  function isikMalzemesi() {
    if (isikMat) return isikMat;
    isikMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.1, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0 });
    isikMat.userData.guc = 1;
    isikMat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 yayma;\nvarying vec3 vYayma;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYayma = yayma;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vYayma;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vYayma;');
    };
    IZ.isikliMalzemeler.push(isikMat);
    return isikMat;
  }
  // Modeli tamamlar: sabit parçalar IZ.birlestir ile, ışıklı parçalar tek ağda toplanır
  function bitir(g) {
    const isikli = [], konum = [], normal = [], renk = [], yayma = [];
    g.updateMatrixWorld(true);
    const ters = g.matrixWorld.clone().invert(), m4 = new THREE.Matrix4();
    g.traverse((o) => { if (o.isMesh && o.material.userData.guc) isikli.push(o); });
    isikli.forEach((o) => {
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, c = o.material.color, e = o.material.emissive, r = Math.sin(o.position.x * 91.7 + o.position.y * 37.3) * 0.5 + 0.5;
      const k = o.material.userData.guc * (o.material.userData.guc < 0.5 ? 0.55 + r * 0.6 : 1); // her pencere aynı parlaklıkta yanmaz
      geo.applyMatrix4(m4.multiplyMatrices(ters, o.matrixWorld));
      const p = geo.attributes.position.array, q = geo.attributes.normal.array;
      for (let i = 0; i < p.length; i += 3) {
        konum.push(p[i], p[i + 1], p[i + 2]);
        normal.push(q[i], q[i + 1], q[i + 2]);
        renk.push(c.r, c.g, c.b);
        yayma.push(e.r * k, e.g * k, e.b * k);
      }
      o.parent.remove(o);
    });
    IZ.birlestir(g);
    if (konum.length) {
      const geo = new THREE.BufferGeometry();
      [['position', konum], ['normal', normal], ['color', renk], ['yayma', yayma]].forEach(([ad, d]) => geo.setAttribute(ad, new THREE.Float32BufferAttribute(d, 3)));
      const m = new THREE.Mesh(geo, isikMalzemesi());
      m.receiveShadow = true;
      g.add(m);
    }
    return g;
  }
  // Modülleri (vagonları) sırayla dizer: ilk modül öndedir
  function katar(moduller, aralik) {
    const g = new THREE.Group();
    moduller.forEach((m, i) => { m.position.x = ((moduller.length - 1) / 2 - i) * aralik; g.add(m); });
    g.userData.moduller = moduller;
    g.userData.aralik = aralik;
    return g;
  }
  // Son vagon, burnu geriye bakan bir baş vagondur
  function tersle(modul) {
    const g = new THREE.Group();
    modul.rotation.y = Math.PI;
    g.add(modul);
    return g;
  }

  // ---------- Vapurlar ve tekneler (y = 0 omurga, su yüzeyi yaklaşık y = 0,2) ----------
  function canSimidi(g, x, y, z) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12), IZ.mat('#d9602f', DUZ));
    m.castShadow = true;
    g.add(IZ.koy(m, x, y, z));
    for (const a of [0, 1, 2, 3]) g.add(IZ.koy(IZ.kutu(0.036, 0.05, 0.05, '#f1efe8', DUZ), x + Math.cos((a * Math.PI) / 2) * 0.07, y - 0.025 + Math.sin((a * Math.PI) / 2) * 0.07, z));
  }
  function yolcu(g, x, y, z, renk) {
    g.add(IZ.koy(IZ.silindir(0.028, 0.034, 0.1, 6, '#3a4048', DUZ), x, y, z));
    g.add(IZ.koy(IZ.silindir(0.034, 0.042, 0.11, 6, renk, DUZ), x, y + 0.1, z));
    g.add(IZ.koy(IZ.kure(0.03, '#c99873', DUZ), x, y + 0.235, z));
  }
  function bayrakDiregi(g, x, y, z) {
    g.add(cubuk([x, y, z], [x - 0.1, y + 0.55, z], 0.012, '#dcdad2'));
    g.add(IZ.koy(IZ.kutu(0.33, 0.2, 0.014, '#c2131e', DUZ), x - 0.26, y + 0.33, z));
    for (const s of [-1, 1]) {
      g.add(yatay(IZ.silindir(0.05, 0.05, 0.012, 10, '#ffffff', DUZ), x - 0.21, y + 0.43, s > 0 ? z + 0.008 : z - 0.02));
      g.add(yatay(IZ.silindir(0.04, 0.04, 0.012, 10, '#c2131e', DUZ), x - 0.223, y + 0.43, s > 0 ? z + 0.02 : z - 0.032));
    }
  }
  function banklar(g, xler, y, en) {
    xler.forEach((x) => {
      g.add(IZ.koy(IZ.kutu(0.12, 0.02, en, '#8d6440', DUZ), x, y + 0.08, 0));
      g.add(IZ.koy(IZ.kutu(0.02, 0.11, en, '#7c5636', DUZ), x - 0.065, y + 0.09, 0));
      for (const z of [-0.42, 0, 0.42]) g.add(IZ.koy(IZ.kutu(0.1, 0.08, 0.02, '#c9ccca', DUZ), x, y, z * en));
    });
  }
  const BEYAZ = '#efede5', GUVERTE = { doku: 'ahsap' }, GUVERTE_RENK = '#a98a66';
  function klasikVapur() {
    const g = new THREE.Group(), i = new THREE.Group(), ekle = (m) => i.add(m), LACIVERT = '#22303f', DOGRAMA = '#8d6a48';
    i.scale.z = 0.88;
    g.add(i);
    ekle(loft([plan(0, -2.3, 2.1, 0.6), plan(0.3, -2.5, 2.42, 0.86)], '#7d3329', SAC));
    ekle(loft([plan(0.3, -2.5, 2.42, 0.86), plan(0.62, -2.56, 2.56, 0.92), plan(0.98, -2.6, 2.78, 0.94)], LACIVERT, SAC));
    ekle(loft([plan(0.29, -2.515, 2.43, 0.872), plan(0.325, -2.515, 2.44, 0.876)], '#d9d5c8', DUZ));
    ekle(loft([plan(0.86, -2.64, 2.79, 0.97), plan(0.92, -2.64, 2.81, 0.97)], '#cfc9b8', DUZ)); // yumra
    ekle(loft([plan(0.94, -2.52, 2.6, 0.88), plan(1.0, -2.52, 2.6, 0.88)], GUVERTE_RENK, GUVERTE));
    for (let x = -1.7; x < 1.4; x += 0.32) for (const z of [-0.945, 0.915]) ekle(yatay(IZ.silindir(0.035, 0.035, 0.03, 7, CAM_RENK, SICAK), x, 0.64, z)); // lumbozlar
    for (const z of [-1, 1]) ekle(IZ.koy(IZ.kutu(0.12, 0.13, 0.03, '#17191c', DUZ), 2.05, 0.68, z * 0.56, z * 0.62)); // çapa
    // Birinci kat salon
    const s1 = plan(1.0, -1.95, 1.75, 0.74, YUVARLAK);
    ekle(loft([s1, plan(1.52, -1.95, 1.75, 0.74, YUVARLAK)], BEYAZ, SAC));
    pencereler(i, s1, 1.17, 0.21, 0.19, 0.27, SICAK, DOGRAMA);
    ekle(loft([plan(1.0, -1.968, 1.768, 0.758, YUVARLAK), plan(1.09, -1.968, 1.768, 0.758, YUVARLAK)], '#7f5a3c', GUVERTE));
    korkuluk(i, plan(0.98, -2.56, 2.7, 0.9), 0.2, '#e4e2da');
    // Üst güverte
    ekle(loft([plan(1.52, -2.35, 1.95, 0.9, YUVARLAK), plan(1.575, -2.35, 1.95, 0.9, YUVARLAK)], BEYAZ, DUZ));
    ekle(loft([plan(1.57, -2.28, 1.88, 0.83, YUVARLAK), plan(1.6, -2.28, 1.88, 0.83, YUVARLAK)], GUVERTE_RENK, GUVERTE));
    for (const x of [-2.0, -1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2]) for (const z of [-0.85, 0.85]) ekle(cubuk([x, 0.98, z], [x, 1.53, z], 0.015, BEYAZ));
    korkuluk(i, plan(1.6, -2.3, 1.9, 0.86, YUVARLAK), 0.2, '#e4e2da');
    const s2 = plan(1.6, -0.85, 1.4, 0.52, YUVARLAK);
    ekle(loft([s2, plan(2.06, -0.85, 1.4, 0.52, YUVARLAK)], BEYAZ, SAC));
    pencereler(i, s2, 1.76, 0.19, 0.17, 0.25, SICAK, DOGRAMA);
    ekle(loft([plan(2.06, -0.98, 1.52, 0.6, YUVARLAK), plan(2.1, -0.98, 1.52, 0.6, YUVARLAK)], BEYAZ, DUZ));
    // Kıçta tente ve banklar
    ekle(IZ.koy(IZ.pahli(1.15, 0.03, 1.4, 0.012, '#d8d2c0', DUZ), -1.52, 2.06, 0));
    for (const x of [-2.02, -1.52, -1.02]) for (const z of [-0.66, 0.66]) ekle(cubuk([x, 1.6, z], [x, 2.06, z], 0.013, BEYAZ));
    banklar(i, [-2.0, -1.7, -1.4, -1.1], 1.6, 1.0);
    [[-1.88, 0.3, '#8c3b32'], [-1.58, -0.35, '#4a6a86'], [-1.28, 0.42, '#c9b27c'], [1.6, 0.3, '#5c6f5a'], [1.65, -0.15, '#d9d6cc']].forEach(([x, z, r]) => yolcu(i, x, 1.6, z, r));
    yolcu(i, 2.05, 1.0, 0.15, '#4d5560');
    // Kaptan köşkü ve kırlangıçlar
    const s3 = plan(2.1, 0.3, 1.22, 0.4, YUVARLAK);
    ekle(loft([s3, plan(2.46, 0.3, 1.22, 0.4, YUVARLAK)], BEYAZ, SAC));
    pencereler(i, s3, 2.25, 0.15, 0.15, 0.2, SICAK, DOGRAMA);
    ekle(loft([plan(2.46, 0.2, 1.34, 0.48, YUVARLAK), plan(2.5, 0.2, 1.34, 0.48, YUVARLAK)], '#dedacd', DUZ));
    ekle(IZ.koy(IZ.kutu(0.26, 0.12, 1.24, BEYAZ, DUZ), 0.72, 2.095, 0));
    // Baca: hafif geriye yatık, sarı gövde ve siyah başlık
    const oval = (y, r) => Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return [-0.32 - (y - 2.1) * 0.14 + Math.cos(a) * r * 1.35, y, Math.sin(a) * r]; });
    ekle(loft([oval(2.1, 0.21), oval(2.64, 0.195)], '#c99a3e', SAC));
    ekle(loft([oval(2.64, 0.207), oval(2.82, 0.2)], '#1f2226', SAC));
    ekle(loft([oval(2.82, 0.15), oval(2.87, 0.15)], '#121416', DUZ));
    ekle(cubuk([-0.13, 2.12, 0.21], [-0.2, 2.75, 0.2], 0.012, '#b8b4a8'));
    for (const z of [-0.3, 0.3]) { // manika
      ekle(IZ.koy(IZ.silindir(0.045, 0.045, 0.2, 9, BEYAZ, DUZ), -0.75, 2.1, z));
      ekle(IZ.koy(IZ.kure(0.07, '#8c3b32', DUZ), -0.73, 2.33, z));
    }
    for (const z of [-0.72, 0.72]) {
      // Filika ve matafora
      const F = { z, burun: 0.3, kic: 0.12 }, s = Math.sign(z);
      ekle(loft([plan(1.76, -0.6, 0.1, 0.05, F), plan(1.89, -0.68, 0.2, 0.115, F)], BEYAZ, DUZ));
      ekle(loft([plan(1.89, -0.66, 0.17, 0.105, F), plan(1.94, -0.5, 0.02, 0.05, F)], '#c56a3a', DUZ));
      for (const x of [-0.5, 0]) { ekle(cubuk([x, 1.6, z * 0.8], [x, 2.02, z * 0.86], 0.013, '#dad7cc')); ekle(cubuk([x, 2.02, z * 0.86], [x, 1.98, z * 1.05], 0.013, '#dad7cc')); }
      canSimidi(i, -1.6, 1.72, s * 0.89);
      canSimidi(i, 0.9, 1.72, s * 0.89);
      ekle(IZ.koy(IZ.kutu(0.06, 0.05, 0.03, '#444444', lamba(z > 0 ? '#35e07a' : '#ff3a2e')), 0.75, 2.23, s * 0.6));
    }
    // Direk, çarmıh, radar, ırgat, babalar, bayrak
    ekle(cubuk([0.75, 2.5, 0], [0.68, 3.1, 0], 0.018, '#e6e2d6'));
    ekle(IZ.koy(IZ.kutu(0.05, 0.03, 0.3, '#d8d8d4', DUZ), 0.74, 2.76, 0));
    for (const z of [-0.42, 0.42]) ekle(cubuk([0.69, 3.02, 0], [0.4, 2.5, z], 0.004, '#565b60'));
    ekle(cubuk([0.69, 3.05, 0], [2.55, 1.02, 0], 0.004, '#565b60'));
    ekle(IZ.koy(IZ.kutu(0.05, 0.05, 0.05, '#fff6d8', lamba('#fff3cf', 2)), 0.68, 3.1, 0));
    ekle(yatay(IZ.silindir(0.05, 0.05, 0.24, 10, '#4b5157', DUZ), 2.25, 1.06, -0.12));
    for (const z of [-0.4, 0.4]) for (const x of [1.95, -2.35]) for (const d of [0, 0.09]) ekle(IZ.koy(IZ.silindir(0.022, 0.022, 0.07, 9, '#2b2f34', DUZ), x + d, 1.0, z));
    bayrakDiregi(i, -2.5, 1.0, 0);
    return bitir(g);
  }
  // İZDENİZ karbon katamaranı (gerçeği 39 x 11,6 m, iki yolcu katı)
  function katamaran() {
    const g = new THREE.Group(), i = new THREE.Group(), ekle = (m) => i.add(m), LACI = '#17466e', MAVI = '#2b86ad';
    i.scale.z = 0.9;
    g.add(i);
    const ON = { burun: 1.15, us: 2.2, kok: 0.55 };
    for (const z of [-0.64, 0.64]) {
      const p = { z, burun: 1.8, us: 1.8, kic: 0.15 };
      ekle(loft([plan(0, -2.4, 2.25, 0.1, p), plan(0.24, -2.52, 2.52, 0.2, p)], '#2a2f36', SAC));
      ekle(loft([plan(0.24, -2.52, 2.52, 0.2, p), plan(0.5, -2.58, 2.66, 0.26, p)], LACI, BOYA));
      ekle(loft([plan(0.5, -2.58, 2.66, 0.26, p), plan(0.84, -2.6, 2.78, 0.3, p)], BEYAZ, BOYA));
      ekle(loft([plan(0.72, -2.63, 2.75, 0.315, p), plan(0.76, -2.63, 2.77, 0.315, p)], '#30363c', DUZ)); // usturmaça
    }
    ekle(loft([plan(0.56, -2.45, 1.95, 0.86, ON), plan(0.88, -2.6, 2.36, 0.93, ON)], BEYAZ, BOYA));
    // Yatık camlı salonlar; t: 0 taban, 1 tavan
    const kat = (y0, y1, xk, xb0, xb1, e0, e1, on) => (t, pay) => plan(y0 + (y1 - y0) * t, xk - pay, xb0 + (xb1 - xb0) * t + pay, e0 + (e1 - e0) * t + pay, on);
    function kabin(f, t0, t1, w) {
      ekle(loft([f(0, 0), f(1, 0)], BEYAZ, BOYA));
      ekle(loft([f(t0, 0.02), f(t1, 0.02)], CAM_RENK, KARANLIK));
      // Aydınlık pencereler düz yan yüzlerde (halkanın 3-4 ve karşı kenarı)
      const alt = f(t0, 0)[0][1], ust = f(t1, 0)[0][1], h = f((t0 + t1) / 2, 0.018), n = h.length;
      [[h[3], h[4]], [h[n - 5], h[n - 4]]].forEach((k) => pencereler(i, k, alt + 0.025, ust - alt - 0.05, w, w + 0.045, SICAK, null, 0.035));
    }
    const k1 = kat(0.88, 1.46, -2.2, 2.2, 1.6, 0.87, 0.81, ON), k2 = kat(1.54, 2.02, -1.15, 1.35, 0.95, 0.66, 0.6, ON), k3 = kat(2.07, 2.42, -0.2, 0.92, 0.66, 0.44, 0.38, { burun: 0.7, us: 2.2, kok: 0.55 });
    kabin(k1, 0.3, 0.8, 0.3);
    ekle(loft([k1(0.02, 0.022), k1(0.13, 0.022)], MAVI, BOYA));
    ekle(loft([k1(0.16, 0.022), k1(0.21, 0.022)], LACI, BOYA));
    ekle(loft([plan(1.46, -2.5, 1.75, 0.89, ON), plan(1.52, -2.5, 1.7, 0.89, ON)], BEYAZ, BOYA));
    ekle(loft([plan(1.51, -2.42, 1.55, 0.8, ON), plan(1.54, -2.42, 1.55, 0.8, ON)], '#76858d', DUZ));
    korkuluk(i, plan(1.54, -2.45, 1.5, 0.84, ON), 0.2, '#dfe2e2', -2.5, 0.5);
    kabin(k2, 0.27, 0.8, 0.26);
    ekle(loft([k2(0.03, 0.02), k2(0.14, 0.02)], MAVI, BOYA));
    ekle(loft([plan(2.02, -1.95, 1.05, 0.7, ON), plan(2.07, -1.95, 1.0, 0.7, ON)], BEYAZ, BOYA));
    for (const z of [-0.62, 0.62]) for (const x of [-1.85, -1.5]) ekle(cubuk([x, 1.54, z], [x + 0.03, 2.03, z], 0.016, BEYAZ));
    kabin(k3, 0.25, 0.82, 0.2);
    ekle(loft([plan(2.42, -0.3, 0.8, 0.45, YUVARLAK), plan(2.46, -0.3, 0.76, 0.44, YUVARLAK)], BEYAZ, BOYA));
    banklar(i, [-2.2, -1.92, -1.64, -1.36], 1.54, 1.1);
    [[-2.06, 0.35, '#c9b27c'], [-1.8, -0.3, '#8c3b32'], [-1.5, 0.1, '#e0ded6'], [-2.33, -0.5, '#4a6a86']].forEach(([x, z, r]) => yolcu(i, x, 1.54, z, r));
    for (const z of [-0.4, 0.4]) {
      const b = govde([[-1.45, 0.09, 0.07, 2.05, 2.32, 0.03, 0.01], [-1.05, 0.09, 0.07, 2.05, 2.46, 0.03, 0.01]], LACI, BOYA), s = Math.sign(z);
      b.position.z = z;
      ekle(b);
      ekle(IZ.koy(IZ.silindir(0.035, 0.035, 0.1, 9, '#1b1d20', DUZ), -1.3, 2.36, z));
      canSimidi(i, -2.0, 1.66, s * 0.87);
      canSimidi(i, -0.6, 1.66, s * 0.87);
      for (const x of [-0.75, -0.45]) ekle(yatay(IZ.silindir(0.065, 0.065, 0.24, 10, '#f3f3ef', DUZ), x, 2.14, z - 0.12)); // can salı
      ekle(IZ.koy(IZ.kutu(0.06, 0.05, 0.03, '#444444', lamba(z > 0 ? '#35e07a' : '#ff3a2e')), 0.3, 2.3, s * 0.43));
      ekle(cubuk([0.0, 2.46, z * 0.6], [-0.12, 2.8, z * 0.3], 0.016, BEYAZ));
      ekle(IZ.koy(IZ.kutu(0.24, 0.42, 0.03, '#39424b', DUZ), -1.6, 0.9, s * 0.885)); // yolcu kapısı
    }
    ekle(IZ.koy(IZ.kutu(0.07, 0.04, 0.42, '#dfe2e2', DUZ), -0.12, 2.8, 0));
    ekle(IZ.koy(IZ.kutu(0.05, 0.035, 0.3, '#f3f3ef', DUZ), -0.06, 2.6, 0));
    ekle(cubuk([-0.12, 2.8, 0], [-0.12, 3.02, 0], 0.012, BEYAZ));
    ekle(IZ.koy(IZ.kutu(0.05, 0.05, 0.05, '#fff6d8', lamba('#fff3cf', 2)), -0.12, 3.02, 0));
    bayrakDiregi(i, -2.4, 1.54, 0);
    return bitir(g);
  }
  // Üçgen yelken: iki yüzlü, ortası rüzgârla şişkin
  function yelkenBezi(tepe, kose, ucu, sisme, renk) {
    const N = 6, nokta = (i, j) => { // i: aşağıdan yukarı, j: önden arkaya
      const s = i / N, k = j / N, x = (kose[0] + (ucu[0] - kose[0]) * k) * (1 - s) + tepe[0] * s, y = (kose[1] + (ucu[1] - kose[1]) * k) * (1 - s) + tepe[1] * s;
      return [x, y, sisme * Math.sin(Math.PI * k) * Math.sin(Math.PI * Math.min(1, 0.25 + s * 0.75)) * (1 - s * 0.5)];
    };
    const u = [], ekle = (a, b, c) => { [[a, b, c, 0.006], [a, c, b, -0.006]].forEach(([p, q, r, z]) => [p, q, r].forEach((v) => u.push(v[0], v[1], v[2] + z))); };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const a = nokta(i, j), b = nokta(i, j + 1), c = nokta(i + 1, j + 1), d = nokta(i + 1, j);
      ekle(a, b, c);
      if (i < N - 1) ekle(a, c, d);
    }
    return agKur(u, renk, DUZ, 60);
  }
  function yelkenli() {
    const g = new THREE.Group(), P = { burun: 1.1, us: 1.8, kic: 0.12 }, KAB = { burun: 0.32, us: 2, kok: 0.6, kic: 0.05 };
    g.add(loft([plan(0, -0.7, 0.55, 0.1, P), plan(0.17, -0.82, 0.8, 0.22, P), plan(0.34, -0.86, 0.98, 0.25, P)], '#ffffff', otoBoya('#ffffff')));
    g.add(loft([plan(0.27, -0.875, 0.96, 0.265, P), plan(0.295, -0.875, 0.975, 0.267, P)], '#2b3b4c', DUZ));
    g.add(loft([plan(0.34, -0.8, 0.88, 0.22, P), plan(0.365, -0.8, 0.88, 0.22, P)], GUVERTE_RENK, GUVERTE));
    g.add(loft([plan(0.36, -0.25, 0.45, 0.13, KAB), plan(0.47, -0.22, 0.34, 0.11, KAB)], BEYAZ, DUZ));
    g.add(IZ.koy(IZ.kutu(0.3, 0.04, 0.275, CAM_RENK, SICAK), 0.0, 0.4, 0));
    g.add(IZ.koy(IZ.kutu(0.3, 0.03, 0.2, '#4b3a2c', DUZ), -0.48, 0.355, 0));
    g.add(cubuk([0.2, 0.36, 0], [0.16, 2.35, 0], 0.014, '#c8ccce'));
    g.add(cubuk([0.18, 0.6, 0], [-0.72, 0.62, 0.05], 0.013, '#c8ccce'));
    [[[0.16, 2.33, 0], [-0.84, 0.36, 0]], [[0.16, 2.2, 0], [0.95, 0.36, 0]], [[0.16, 2.2, 0], [0.15, 0.36, 0.23]], [[0.16, 2.2, 0], [0.15, 0.36, -0.23]]].forEach(([a, b]) => g.add(cubuk(a, b, 0.004, '#70767b')));
    g.add(yelkenBezi([0.14, 2.28], [0.16, 0.66], [-0.7, 0.66], 0.16, '#f1ecdd'));
    g.add(yelkenBezi([0.2, 2.05], [0.92, 0.44], [0.08, 0.52], 0.14, '#ebe5d3'));
    yolcu(g, -0.55, 0.36, 0.08, '#8c3b32');
    g.add(IZ.koy(IZ.kutu(0.04, 0.04, 0.04, '#ffffff', lamba('#fff3cf', 1.6)), 0.16, 2.35, 0));
    return bitir(g);
  }
  function balikci() {
    const g = new THREE.Group(), P = { burun: 1.0, us: 1.8, kic: 0.25 }, KAB = { burun: 0.25, us: 2, kok: 0.5, kic: 0.08 };
    g.add(loft([plan(0, -0.7, 0.6, 0.16, P), plan(0.2, -0.85, 0.84, 0.29, P), plan(0.42, -0.88, 1.04, 0.33, P)], '#ffffff', otoBoya('#ffffff')));
    g.add(loft([plan(0.37, -0.905, 1.03, 0.35, P), plan(0.44, -0.905, 1.08, 0.355, P)], '#8a5a3a', GUVERTE));
    g.add(loft([plan(0.17, -0.85, 0.83, 0.285, P), plan(0.2, -0.865, 0.86, 0.3, P)], '#8a3a2c', DUZ));
    g.add(loft([plan(0.42, -0.8, 0.88, 0.27, P), plan(0.46, -0.8, 0.88, 0.27, P)], GUVERTE_RENK, GUVERTE));
    const K = plan(0.46, -0.35, 0.28, 0.18, KAB);
    g.add(loft([K, plan(0.82, -0.35, 0.28, 0.18, KAB)], BEYAZ, DUZ));
    pencereler(g, K, 0.61, 0.13, 0.14, 0.2, SICAK, '#3f6d86');
    g.add(loft([plan(0.82, -0.42, 0.36, 0.23, KAB), plan(0.855, -0.42, 0.36, 0.23, KAB)], '#4c7f98', DUZ));
    g.add(cubuk([-0.1, 0.855, 0], [-0.1, 1.45, 0], 0.014, '#7d5836'), cubuk([-0.1, 1.1, 0], [-0.75, 1.3, 0], 0.011, '#7d5836'));
    g.add(cubuk([-0.1, 1.42, 0], [1.0, 0.45, 0], 0.004, '#565b60'), cubuk([-0.1, 1.42, 0], [-0.75, 1.3, 0], 0.004, '#565b60'));
    // Ağ yığını, mantarlar, kasalar, balıkçı
    const ag = IZ.kure(0.2, '#7c6b4c', { doku: 'yaprak' }, true);
    ag.scale.set(1.1, 0.65, 1.0);
    g.add(IZ.koy(ag, -0.62, 0.45, 0));
    [[-0.5, 0.1], [-0.7, 0.12], [-0.62, -0.14], [-0.78, -0.04], [-0.55, 0]].forEach(([x, z], k) => g.add(IZ.koy(IZ.kure(0.028, '#c9803a', DUZ), x, 0.53 + (k % 2) * 0.03, z)));
    g.add(IZ.koy(IZ.kutu(0.16, 0.07, 0.12, '#5b7f94', DUZ), 0.5, 0.46, 0.1), IZ.koy(IZ.kutu(0.16, 0.07, 0.12, '#cfc7b4', DUZ), 0.48, 0.46, -0.08));
    for (const x of [-0.45, 0.1, 0.5]) for (const z of [-0.36, 0.31]) g.add(yatay(IZ.silindir(0.055, 0.055, 0.05, 10, '#1d1f22', DUZ), x, 0.3, z)); // usturmaça lastikleri
    yolcu(g, 0.7, 0.46, 0, '#b98a3a');
    g.add(IZ.koy(IZ.kutu(0.05, 0.05, 0.05, '#ffffff', lamba('#fff0c0', 2.2)), -0.1, 1.45, 0));
    return bitir(g);
  }
  const vapur = (tip) => (tip === 'katamaran' ? katamaran() : klasikVapur());

  // Dümen suyu: burundan açılan V ve kıçtaki köpük. Yarı saydam, su yüzeyinin hemen üstünde durur.
  let izMat = null;
  function kopukIzi(adet) {
    if (!izMat) {
      izMat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, fog: true,
        uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { t: { value: 0 }, gunduz: { value: 1 } }),
        vertexShader: `
          attribute float kuvvet; varying vec2 yer; varying float vK;
          #include <fog_pars_vertex>
          void main() {
            yer = position.xz; vK = kuvvet;
            vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }`,
        fragmentShader: `
          uniform float t, gunduz; varying vec2 yer; varying float vK;
          #include <fog_pars_fragment>
          float rast(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float gurultu(vec2 p) {
            vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(rast(i), rast(i + vec2(1, 0)), f.x), mix(rast(i + vec2(0, 1)), rast(i + vec2(1, 1)), f.x), f.y);
          }
          void main() {
            float geri = 2.5 - yer.x, z = abs(yer.y);
            float n = gurultu(vec2(yer.x * 2.2 + t * 3.0, yer.y * 3.4)) * 0.5 + gurultu(vec2(yer.x * 5.5 + t * 6.0, yer.y * 8.0)) * 0.3 + gurultu(vec2(yer.x * 13.0 + t * 9.0, yer.y * 17.0)) * 0.2;
            float kol = exp(-pow((z - 0.2 - 0.75 * smoothstep(0.0, 1.8, geri) - max(0.0, geri - 1.8) * 0.17) / (0.09 + max(0.0, geri) * 0.025), 2.0));
            float kic = smoothstep(-2.2, -2.8, yer.x) * smoothstep(0.9, 0.25, z);
            float a = kol * smoothstep(0.35, 0.8, n + 0.1) * 0.7 + kic * smoothstep(0.32, 0.72, n + 0.06) * 0.85;
            a *= smoothstep(0.0, 0.3, geri) * pow(clamp(1.0 - geri / 12.0, 0.0, 1.0), 1.4) * vK;
            if (a < 0.01) discard;
            gl_FragColor = vec4(mix(vec3(0.12, 0.17, 0.25), vec3(0.86, 0.9, 0.91), gunduz), a);
            #include <fog_fragment>
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`
      });
    }
    const geo = new THREE.PlaneGeometry(12, 6, 1, 1).rotateX(-Math.PI / 2).translate(-3.5, 0, 0);
    const kuvvet = new THREE.InstancedBufferAttribute(new Float32Array(adet), 1);
    geo.setAttribute('kuvvet', kuvvet);
    const m = new THREE.InstancedMesh(geo, izMat, adet);
    m.frustumCulled = false;
    m.renderOrder = 11; // denizden sonra
    const yer = new THREE.Object3D();
    m.userData.ayarla = (i, x, y, z, aci, olcek, k) => {
      yer.position.set(x, y, z);
      yer.rotation.y = aci;
      yer.scale.set(olcek, 1, olcek);
      yer.updateMatrix();
      m.setMatrixAt(i, yer.matrix);
      kuvvet.setX(i, k);
      m.instanceMatrix.needsUpdate = kuvvet.needsUpdate = true;
    };
    return m;
  }

  // ---------- Raylı taşıtlar ----------
  function pantograf(g, x, y, h, e) {
    const R = '#3b4046';
    for (const dx of [-0.12, 0.12]) for (const z of [-0.08, 0.08]) g.add(IZ.koy(IZ.silindir(0.012, 0.016, 0.035, 6, '#7c4a38', DUZ), x + dx, y, z)); // izolatörler
    g.add(IZ.koy(IZ.kutu(0.28, 0.018, 0.2, '#6b7278', DUZ), x, y + 0.033, 0));
    for (const z of [-0.06, 0.06]) {
      g.add(cubuk([x + 0.1, y + 0.05, z], [x - 0.2, y + h * 0.48, z * 0.7], 0.011, R));
      g.add(cubuk([x - 0.2, y + h * 0.48, z * 0.7], [x + 0.06, y + h, z * 0.5], 0.008, R));
    }
    for (const dx of [0, 0.08]) g.add(cubuk([x + dx, y + h, -e], [x + dx, y + h, e], 0.009, R));
    for (const z of [-1, 1]) g.add(cubuk([x + 0.04, y + h, z * e], [x + 0.04, y + h - 0.045, z * (e + 0.06)], 0.009, R));
  }
  // İki yan yüzde dalga biçimli renk kuşağı (İzmir tramvayının dalga motifi)
  function dalga(g, x0, x1, y0, tepe, genlik, z, renk, faz) {
    const u = [], N = Math.max(4, Math.round((x1 - x0) / 0.09)), y = (x) => tepe + Math.sin(x * 4.4 + faz) * genlik;
    for (let i = 0; i < N; i++) {
      const a = x0 + ((x1 - x0) * i) / N, b = x0 + ((x1 - x0) * (i + 1)) / N;
      u.push(a, y0, z, b, y0, z, b, y(b), z, a, y0, z, b, y(b), z, a, y(a), z);
      u.push(b, y0, -z, a, y0, -z, b, y(b), -z, b, y(b), -z, a, y0, -z, a, y(a), -z);
    }
    g.add(agKur(u, renk, BOYA));
  }
  // Ortak vagon: yan yüzlerde kesintisiz koyu cam kuşağı, aydınlık pencereler, çift kanatlı kapılar
  // o: { x0, x1 gövde uçları, e yarı en, y0, y1, cam: [y, h], renk, kapilar: [x...], kapiEn, kapiRenk, dipSerit, burun }
  function vagon(o) {
    const g = new THREE.Group(), { x0, x1, e, y0, y1 } = o, L = x1 - x0, orta = (x0 + x1) / 2;
    const uc = (x) => [x, e - 0.018, e - 0.04, y0 + 0.01, y1 - 0.02, 0.07, 0.02], ic = (x) => [x, e, e - 0.012, y0, y1, 0.085, 0.02];
    g.add(govde([uc(x0), ic(x0 + 0.04)].concat(o.burun ? [ic(x1)].concat(o.burun) : [ic(x1 - 0.04), uc(x1)]), o.renk || '#eceae4', BOYA));
    const [cy, ch] = o.cam;
    g.add(IZ.koy(yanlar(L - 0.06, ch + 0.05, e * 2 + 0.014, CAM_RENK, KARANLIK), orta, cy - 0.025, 0));
    // Pencereler kapıların arasını doldurur
    const p = [x0 + 0.04, ...o.kapilar.flatMap((x) => [x - o.kapiEn / 2, x + o.kapiEn / 2]), x1 - 0.04];
    for (let i = 0; i < p.length; i += 2) {
      const w = p[i + 1] - p[i], n = Math.max(1, Math.round(w / 0.32));
      if (w > 0.1) for (let k = 0; k < n; k++) g.add(IZ.koy(yanlar(w / n - 0.022, ch, e * 2 + 0.044, PENCERE_RENK, SICAK), p[i] + (w * (k + 0.5)) / n, cy, 0));
    }
    o.kapilar.forEach((x) => {
      g.add(IZ.koy(yanlar(o.kapiEn, cy + ch - y0 + 0.02, e * 2 + 0.024, '#2a2f35', DUZ), x, y0 + 0.01, 0));
      for (const s of [-1, 1]) {
        g.add(IZ.koy(yanlar(o.kapiEn / 2 - 0.016, cy + ch - y0 - 0.02, e * 2 + 0.046, o.kapiRenk, BOYA), x + (s * o.kapiEn) / 4, y0 + 0.03, 0));
        g.add(IZ.koy(yanlar(o.kapiEn / 2 - 0.05, ch + 0.1, e * 2 + 0.068, PENCERE_RENK, SICAK), x + (s * o.kapiEn) / 4, cy - 0.12, 0));
      }
    });
    (o.dipSerit || []).forEach(([y, h, renk]) => g.add(IZ.koy(yanlar(L - 0.02, h, e * 2 + 0.018, renk, BOYA), orta - (o.burun ? 0.01 : 0), y, 0)));
    return g;
  }
  function boji(g, x, r, e) {
    g.add(IZ.koy(IZ.kutu(r * 5.6, r * 0.9, e * 1.7, '#2f3337', DUZ), x, r * 0.75, 0));
    for (const dx of [-r * 1.75, r * 1.75]) for (const z of [-1, 1]) g.add(yatay(IZ.silindir(r, r, 0.035, 12, '#565c61', DUZ), x + dx, r, z > 0 ? e * 0.86 : -e * 0.86 - 0.035));
  }
  // Baş vagonun ön yüzü: burnu saran yatık cam, hedef tabelası, silecek, farlar ve küçük kırmızı kuyruk lambaları
  // cam: burun kesitleri [x, alt yarı en, üst yarı en, y0, y1]; üst kenarı 1. kesitten 2. kesite iner
  function onYuz(g, cam, farX, farY, farZ) {
    g.add(govde(cam.map(([x, a, u, y0, y1], i) => [x, a, u, y0, y1, i === cam.length - 1 ? 0.03 : 0.07, 0.015]), CAM_RENK, KARANLIK));
    const [, , eu, , ya] = cam[1], egim = Math.atan2(cam[2][0] - cam[1][0], ya - cam[2][4]), yer = (t, pay) => [cam[1][0] + (cam[2][0] - cam[1][0]) * t + Math.cos(egim) * pay, ya + (cam[2][4] - ya) * t + Math.sin(egim) * pay];
    const [tx, ty] = yer(0.3, -0.006), t = IZ.kutu(0.02, 0.05, eu * 1.3, '#2a2210', lamba('#ffa928', 1.5));
    t.rotation.z = egim;
    g.add(IZ.koy(t, tx, ty, 0));
    g.add(cubuk([...yer(1, 0.006), 0.02], [...yer(0.45, 0.006), 0.08], 0.005, '#0f1113'));
    for (const z of [-1, 1]) {
      g.add(IZ.koy(IZ.kutu(0.05, 0.036, 0.085, '#fff8e0', FAR), farX, farY, z * farZ, -z * 0.45));
      g.add(IZ.koy(IZ.kutu(0.05, 0.016, 0.075, '#8e1c17', STOP), farX, farY - 0.026, z * farZ, -z * 0.45));
    }
  }
  // Alçak tabanlı beş bölümlü körüklü tramvay (gerçeği 32 x 2,65 m): baş, asma, orta, asma, baş
  function tramvay(o) {
    const renk = (o && o.renk) || '#1f8f9a', ACIK = '#' + new THREE.Color(renk).lerp(new THREE.Color('#ffffff'), 0.45).getHexString();
    const ortak = { e: 0.215, y0: 0.045, y1: 0.63, cam: [0.29, 0.21], kapiEn: 0.29, kapiRenk: '#dcdbd6' };
    const susle = (g, x0, x1, faz) => { dalga(g, x0, x1, 0.055, 0.17, 0.03, 0.2275, ACIK, faz + 0.9); dalga(g, x0, x1, 0.055, 0.125, 0.028, 0.236, renk, faz); };
    const bas = () => {
      const g = vagon(Object.assign({ x0: -0.44, x1: 0.24, kapilar: [-0.2], burun: [[0.36, 0.213, 0.19, 0.045, 0.62, 0.085, 0.02], [0.47, 0.198, 0.15, 0.05, 0.55, 0.085, 0.03], [0.55, 0.165, 0.12, 0.07, 0.42, 0.07, 0.04], [0.575, 0.13, 0.09, 0.09, 0.3, 0.05, 0.04]] }, ortak));
      susle(g, -0.43, 0.24, 0);
      onYuz(g, [[0.3, 0.226, 0.19, 0.265, 0.48], [0.46, 0.213, 0.166, 0.265, 0.572], [0.561, 0.177, 0.132, 0.265, 0.432], [0.588, 0.142, 0.102, 0.265, 0.315]], 0.55, 0.19, 0.118);
      boji(g, 0.08, 0.045, 0.2);
      g.add(IZ.koy(IZ.pahli(0.42, 0.06, 0.28, 0.015, '#b9bfc3', DUZ), -0.12, 0.625, 0));
      for (const z of [-1, 1]) g.add(IZ.koy(IZ.kutu(0.035, 0.075, 0.03, '#23272c', DUZ), 0.36, 0.37, z * 0.25));
      return bitir(g);
    };
    // Bölümler arası körük, orta bölümlerin iki ucunda
    const koruk = (g) => { for (const s of [-1, 1]) for (const [dx, k] of [[0.452, 0.185], [0.468, 0.198], [0.484, 0.185]]) g.add(IZ.koy(IZ.kutu(0.017, 0.52, k * 2, k > 0.19 ? '#474d53' : '#30353a', DUZ), s * dx, 0.07, 0)); };
    const asma = vagon(Object.assign({ x0: -0.44, x1: 0.44, kapilar: [-0.2, 0.2] }, ortak));
    susle(asma, -0.43, 0.43, 4.4 * 0.945);
    koruk(asma);
    asma.add(IZ.koy(IZ.pahli(0.5, 0.05, 0.28, 0.015, '#b9bfc3', DUZ), 0, 0.625, 0));
    const orta = vagon(Object.assign({ x0: -0.44, x1: 0.44, kapilar: [] }, ortak));
    susle(orta, -0.43, 0.43, 4.4 * 0.945 * 2);
    boji(orta, 0, 0.045, 0.2);
    orta.add(IZ.koy(IZ.pahli(0.26, 0.06, 0.28, 0.015, '#b9bfc3', DUZ), -0.27, 0.625, 0));
    pantograf(orta, 0.12, 0.628, 0.46, 0.13);
    const a = bitir(asma), a2 = new THREE.Group();
    a.children.forEach((m) => a2.add(m.clone()));
    return katar([bas(), a, bitir(orta), a2, tersle(bas())], 0.945);
  }
  // Banliyö ve metro treni: üç vagon (oyunda daha uzun dizilebilir)
  function tren(o) {
    const metro = o && o.metro, adet = (o && o.vagon) || 3, renk = metro ? '#b23a30' : '#1d4f86', ikinci = metro ? '#6b7076' : '#3a9fb0';
    const ortak = { e: 0.285, y0: 0.1, y1: 0.8, cam: [0.42, 0.23], renk: metro ? '#d9dadb' : '#eceae4', kapiEn: 0.3, kapiRenk: renk, kapilar: [-0.74, 0, 0.74], dipSerit: [[0.125, 0.12, renk], [0.27, 0.03, ikinci]] };
    const donat = (g) => {
      for (const x of [-0.62, 0.6]) {
        g.add(IZ.koy(IZ.pahli(0.52, 0.055, 0.34, 0.015, '#b4babe', DUZ), x, 0.795, 0));
        for (const d of [-0.12, 0.12]) g.add(IZ.koy(IZ.silindir(0.07, 0.07, 0.012, 10, '#565c61', DUZ), x + d, 0.85, 0));
      }
      g.add(IZ.koy(IZ.kutu(0.7, 0.07, 0.4, '#33383d', DUZ), 0, 0.045, 0)); // alt donanım
      for (const x of [-0.82, 0.82]) boji(g, x, 0.055, 0.25);
    };
    const gecit = (g, x) => { for (const [d, k] of [[-0.03, 0.2], [0, 0.215], [0.03, 0.2]]) g.add(IZ.koy(IZ.kutu(0.031, 0.52, k * 2, k > 0.21 ? '#474d53' : '#30353a', DUZ), x + d, 0.17, 0)); };
    const bas = () => {
      const g = vagon(Object.assign({ x0: -1.19, x1: 0.94, burun: [[1.04, 0.28, 0.25, 0.1, 0.785, 0.09, 0.02], [1.17, 0.258, 0.2, 0.11, 0.7, 0.1, 0.03], [1.25, 0.215, 0.15, 0.13, 0.52, 0.09, 0.04], [1.275, 0.17, 0.11, 0.16, 0.36, 0.06, 0.05]] }, ortak));
      onYuz(g, [[1.0, 0.297, 0.25, 0.39, 0.63], [1.16, 0.273, 0.218, 0.39, 0.722], [1.262, 0.228, 0.163, 0.39, 0.532], [1.288, 0.183, 0.123, 0.39, 0.425]], 1.25, 0.31, 0.16);
      g.add(govde([[0.93, 0.294, 0.294, 0.12, 0.245, 0.02, 0.02], [1.05, 0.289, 0.289, 0.12, 0.245, 0.02, 0.02], [1.18, 0.265, 0.265, 0.13, 0.24, 0.02, 0.02], [1.29, 0.19, 0.19, 0.15, 0.24, 0.02, 0.02]], renk, BOYA, 2));
      g.add(IZ.koy(IZ.kutu(0.09, 0.05, 0.08, '#23272c', DUZ), 1.3, 0.1, 0)); // koşum takımı
      donat(g);
      gecit(g, -1.24);
      return bitir(g);
    };
    const ara = (pant) => {
      const g = vagon(Object.assign({ x0: -1.19, x1: 1.19 }, ortak));
      donat(g);
      if (pant) pantograf(g, 0, 0.795, 0.42, 0.2);
      gecit(g, -1.24); gecit(g, 1.24);
      return bitir(g);
    };
    const m = [bas()];
    for (let i = 1; i < adet - 1; i++) m.push(ara(i === 1 && !metro));
    m.push(tersle(bas()));
    return katar(m, 2.5);
  }

  // ---------- Karayolu taşıtları ----------
  // ESHOT otobüsü: mavi solo ("nazar boncuğu") ya da beyaz-mavi körüklü (iki modül)
  function otobus(o) {
    const koruklu = o && o.koruklu, MAVI = '#1f629c', ana = koruklu ? '#eceae4' : MAVI, ikinci = koruklu ? MAVI : '#eceae4';
    const E = 0.225, y0 = 0.06, y1 = 0.56;
    const uc = (x, s) => [[x - s * 0.06, E, E - 0.01, y0, y1, 0.055, 0.02], [x - s * 0.015, E - 0.01, E - 0.025, y0 + 0.008, y1 - 0.012, 0.055, 0.02], [x, E - 0.035, E - 0.05, y0 + 0.03, y1 - 0.045, 0.05, 0.03]];
    function parca(x0, x1, on, arka, kapilar, tekerler) {
      const g = new THREE.Group(), L = x1 - x0, orta = (x0 + x1) / 2;
      g.add(govde([...uc(x0, -1).reverse(), ...uc(x1, 1)], ana, BOYA));
      g.add(IZ.koy(yanlar(L - 0.14, 0.035, E * 2 + 0.014, '#33383d', DUZ), orta, 0.065, 0));
      if (arka) dalga(g, x0 + 0.06, x0 + 0.62, 0.105, 0.2, 0.05, E + 0.009, ikinci, -x0 * 4.4 - 0.4);
      else dalga(g, x0 + 0.06, x1 - 0.06, 0.105, 0.135, 0.02, E + 0.009, ikinci, 0);
      g.add(IZ.koy(yanlar(L - 0.12, 0.215, E * 2 + 0.01, CAM_RENK, KARANLIK), orta, 0.285, 0));
      const n = Math.round((L - 0.16) / 0.25);
      for (let i = 0; i < n; i++) g.add(IZ.koy(yanlar((L - 0.14) / n - 0.03, 0.17, E * 2 + 0.04, PENCERE_RENK, SICAK), x0 + 0.07 + ((L - 0.14) * (i + 0.5)) / n, 0.31, 0));
      kapilar.forEach((x) => {
        g.add(IZ.koy(IZ.kutu(0.24, 0.42, 0.03, '#23272c', DUZ), x, 0.08, E + 0.014));
        for (const s of [-1, 1]) g.add(IZ.koy(IZ.kutu(0.098, 0.375, 0.02, PENCERE_RENK, SICAK), x + s * 0.056, 0.1, E + 0.032));
      });
      tekerler.forEach((x) => {
        for (const z of [-1, 1]) {
          g.add(yatay(IZ.silindir(0.098, 0.098, 0.02, 14, '#15171a', DUZ), x, 0.082, z > 0 ? E - 0.004 : -E - 0.016));
          tekerlek(g, x, z * (E + 0.034), 0.08, 0.07);
        }
      });
      g.add(IZ.koy(IZ.pahli(Math.min(0.5, L * 0.36), 0.055, 0.32, 0.018, '#d3d6d6', DUZ), orta - 0.05, y1 - 0.008, 0));
      g.add(IZ.koy(IZ.kutu(0.16, 0.02, 0.18, '#c3c8ca', DUZ), orta + L * 0.3, y1 - 0.005, 0));
      if (on) {
        const c = govde([[-0.05, E - 0.022, E - 0.04, 0, 0.28, 0.045, 0.03], [0.014, E - 0.035, E - 0.055, 0.008, 0.268, 0.045, 0.03]], CAM_RENK, KARANLIK, 3);
        c.rotation.z = 0.05;
        g.add(IZ.koy(c, x1 + 0.008, 0.24, 0));
        g.add(IZ.koy(IZ.kutu(0.03, 0.042, 0.27, '#2a2210', lamba('#ffa928', 1.6)), x1 + 0.002, 0.455, 0));
        g.add(IZ.koy(IZ.kutu(0.03, 0.04, 0.3, '#23272c', DUZ), x1 - 0.005, 0.095, 0));
        for (const z of [-1, 1]) {
          g.add(IZ.koy(IZ.kutu(0.04, 0.042, 0.085, '#fff8e0', FAR), x1 - 0.01, 0.155, z * 0.148, -z * 0.25));
          g.add(IZ.koy(IZ.kutu(0.035, 0.1, 0.028, '#1d2023', DUZ), x1 + 0.055, 0.34, z * 0.235), cubuk([x1 - 0.03, 0.5, z * 0.195], [x1 + 0.055, 0.44, z * 0.235], 0.008, '#1d2023'));
        }
      }
      if (arka) {
        g.add(IZ.koy(IZ.kutu(0.03, 0.14, 0.3, PENCERE_RENK, SICAK), x0 - 0.004, 0.33, 0));
        for (let k = 0; k < 4; k++) g.add(IZ.koy(IZ.kutu(0.024, 0.014, 0.24, '#23272c', DUZ), x0 - 0.002, 0.12 + k * 0.028, 0));
        g.add(IZ.koy(IZ.kutu(0.02, 0.035, 0.12, '#f1f0ea', DUZ), x0 - 0.004, 0.255, 0));
        for (const z of [-1, 1]) g.add(IZ.koy(IZ.kutu(0.03, 0.1, 0.04, '#8e1c17', STOP), x0 + 0.004, 0.18, z * 0.158));
      }
      return g;
    }
    if (!koruklu) return katar([bitir(parca(-0.93, 0.93, true, true, [0.66, 0.0], [0.42, -0.5]))], 0);
    const on = parca(-0.64, 0.74, true, false, [0.48, -0.14], [0.24, -0.4]);
    [0.655, 0.68, 0.705, 0.73, 0.755, 0.78].forEach((x, i) => on.add(IZ.koy(IZ.kutu(0.026, 0.44, i % 2 ? 0.43 : 0.4, i % 2 ? '#474d53' : '#30353a', DUZ), -x, 0.09, 0)));
    return katar([bitir(on), bitir(parca(-0.6, 0.6, false, true, [0.1], [-0.2]))], 1.4);
  }
  // Binek otomobiller; tip: sedan, hatchback, suv, taksi, minibus
  const ARABA_TIP = {
    // b yarı boy, e yarı en, kaput: farların üstü, omuz: cam altı, kabin tabanı ve tavanı [arka, ön], bagaj üstü, dingil, r tekerlek
    sedan: { b: 0.5, e: 0.21, kaput: 0.205, omuz: 0.245, tavan: 0.365, taban: [-0.36, 0.2], ust: [-0.17, 0.02], bagaj: 0.25, dingil: 0.3, r: 0.07 },
    hatchback: { b: 0.44, e: 0.208, kaput: 0.215, omuz: 0.255, tavan: 0.38, taban: [-0.42, 0.19], ust: [-0.31, 0.01], bagaj: 0.26, dingil: 0.275, r: 0.07 },
    suv: { b: 0.48, e: 0.222, kaput: 0.26, omuz: 0.3, tavan: 0.44, taban: [-0.46, 0.18], ust: [-0.37, 0.02], bagaj: 0.3, dingil: 0.295, r: 0.08 }
  };
  ARABA_TIP.taksi = ARABA_TIP.sedan;
  function araba(o) {
    const tip = (o && o.tip) || 'sedan', renk = (o && o.renk) || (tip === 'taksi' ? '#e8ad1e' : '#ffffff'), g = new THREE.Group(), boya = otoBoya(renk);
    const lambalar = (x, e, y, h, yA) => {
      for (const z of [-1, 1]) {
        g.add(IZ.koy(IZ.kutu(0.05, h, 0.056, '#d9dcda', FAR), x - 0.036, y, z * (e - 0.071), -z * 0.66));
        g.add(IZ.koy(IZ.kutu(0.04, h, 0.085, '#8e1c17', STOP), -x + 0.028, yA, z * (e - 0.066), z * 0.3));
      }
      for (const s of [-1, 1]) g.add(IZ.koy(IZ.kutu(0.02, 0.03, 0.12, '#f1f0ea', DUZ), s * (x + 0.006), s > 0 ? y - 0.07 : yA - 0.06, 0)); // plaka
      g.add(IZ.koy(IZ.kutu(0.02, 0.028, 0.2, '#17191c', DUZ), x - 0.002, y - 0.035, 0)); // ızgara
    };
    const teker = (x, e, r) => {
      for (const z of [-1, 1]) {
        g.add(yatay(IZ.silindir(r + 0.013, r + 0.013, 0.016, 10, '#121315', DUZ), x, r + 0.006, z > 0 ? e - 0.013 : -e - 0.003));
        tekerlek(g, x, z * (e + 0.014), r, 0.04);
      }
    };
    if (tip === 'minibus') {
      const E = 0.215;
      g.add(govde([[-0.55, E - 0.03, E - 0.05, 0.1, 0.47, 0.05, 0.02], [-0.51, E, E - 0.02, 0.06, 0.505, 0.06, 0.02], [0.2, E, E - 0.02, 0.06, 0.505, 0.06, 0.02], [0.27, E, E - 0.025, 0.06, 0.48, 0.06, 0.02], [0.42, E - 0.002, E - 0.03, 0.06, 0.31, 0.05, 0.02], [0.52, E - 0.015, E - 0.04, 0.07, 0.25, 0.04, 0.02], [0.56, E - 0.05, E - 0.07, 0.1, 0.2, 0.03, 0.02]], renk, boya));
      g.add(IZ.koy(IZ.kutu(0.72, 0.17, E * 2 + 0.008, CAM_RENK, KARANLIK), -0.12, 0.28, 0));
      g.add(IZ.koy(IZ.kutu(0.98, 0.028, E * 2 + 0.01, '#2b5f8a', DUZ), -0.02, 0.2, 0));
      for (const x of [-0.36, -0.12, 0.12]) g.add(IZ.koy(IZ.kutu(0.21, 0.135, E * 2 + 0.036, PENCERE_RENK, SICAK), x, 0.298, 0));
      const on = govde([[-0.02, E - 0.03, E - 0.045, 0, 0.21, 0.03, 0.02], [0.014, E - 0.035, E - 0.05, 0.005, 0.205, 0.03, 0.02]], CAM_RENK, KARANLIK, 2);
      on.rotation.z = 0.74;
      g.add(IZ.koy(on, 0.415, 0.315, 0));
      g.add(IZ.koy(IZ.kutu(0.02, 0.13, 0.28, PENCERE_RENK, SICAK), -0.55, 0.29, 0));
      for (const x of [-0.34, 0.35]) teker(x, E, 0.074);
      for (const z of [-1, 1]) g.add(IZ.koy(IZ.kutu(0.03, 0.06, 0.035, '#1d2023', DUZ), 0.3, 0.3, z * (E + 0.022)));
      lambalar(0.55, E + 0.018, 0.165, 0.045, 0.2);
      return bitir(g);
    }
    const T = ARABA_TIP[tip], B = T.b, E = T.e, y0 = 0.055, k = T.kaput;
    g.add(govde([
      [-B, E - 0.055, E - 0.065, y0 + 0.05, T.bagaj - 0.05, 0.02, 0.02], [-B + 0.025, E - 0.018, E - 0.035, y0 + 0.018, T.bagaj - 0.012, 0.03, 0.02], [-B + 0.08, E - 0.006, E - 0.022, y0 + 0.005, T.bagaj, 0.035, 0.02],
      [T.taban[0] + 0.05, E, E - 0.016, y0, T.omuz, 0.035, 0.02], [T.taban[1] - 0.04, E, E - 0.016, y0, T.omuz, 0.035, 0.02], [T.taban[1] + 0.06, E - 0.002, E - 0.022, y0, T.omuz - 0.008, 0.04, 0.02],
      [B - 0.12, E - 0.008, E - 0.035, y0 + 0.004, k + 0.012, 0.045, 0.02], [B - 0.035, E - 0.03, E - 0.055, y0 + 0.018, k - 0.012, 0.04, 0.02], [B, E - 0.075, E - 0.09, y0 + 0.04, k - 0.05, 0.03, 0.02]
    ], renk, boya, 2));
    // Kabin: camdan kütle, üstünde boyalı tavan ve direkler
    const eT = E - 0.024, eU = E - 0.062;
    const halka = (y, xa, xo, e) => {
      const yan = [[xa, e - 0.045], [xa + 0.03, e - 0.012], [xa + 0.09, e], [xo - 0.1, e], [xo - 0.035, e - 0.014], [xo, e - 0.055]];
      return yan.map(([x, z]) => [x, y, z]).concat([[xo + 0.008, y, 0]], yan.slice().reverse().map(([x, z]) => [x, y, -z]), [[xa - 0.008, y, 0]]);
    };
    g.add(loft([halka(T.omuz - 0.012, T.taban[0], T.taban[1], eT), halka(T.tavan - 0.004, T.ust[0], T.ust[1], eU)], CAM_RENK, KARANLIK));
    g.add(loft([halka(T.tavan - 0.02, T.ust[0] - 0.03, T.ust[1] + 0.03, eU + 0.012), halka(T.tavan, T.ust[0] - 0.005, T.ust[1] + 0.005, eU + 0.002), halka(T.tavan + 0.014, T.ust[0] + 0.05, T.ust[1] - 0.05, eU - 0.04)], renk, boya, 60));
    for (const z of [-1, 1]) {
      g.add(cubuk([T.taban[1] - 0.02, T.omuz - 0.012, z * (eT - 0.034)], [T.ust[1] - 0.015, T.tavan - 0.01, z * (eU - 0.034)], 0.011, renk, boya));
      g.add(cubuk([T.taban[0] + 0.05, T.omuz - 0.012, z * (eT - 0.02)], [T.ust[0] + 0.035, T.tavan - 0.01, z * (eU - 0.018)], 0.02, renk, boya));
      g.add(cubuk([-0.09, T.omuz - 0.012, z * eT], [-0.09, T.tavan - 0.01, z * eU], 0.009, '#15171a'));
      g.add(IZ.koy(IZ.pahli(0.04, 0.035, 0.05, 0.01, '#23272c', DUZ), T.taban[1] - 0.08, T.omuz - 0.002, z * (E + 0.012))); // ayna
    }
    for (const x of [-0.13, 0.07]) g.add(IZ.koy(yanlar(0.035, 0.009, E * 2 + 0.008, '#8b9196', DUZ), x, T.omuz - 0.035, 0)); // kapı kolu
    for (const x of [-0.09, 0.13]) g.add(IZ.koy(yanlar(0.004, T.omuz - y0 - 0.075, E * 2 + 0.003, '#4a4f54', DUZ), x, y0 + 0.03, 0)); // kapı aralıkları
    g.add(IZ.koy(IZ.kutu(2 * T.dingil - 0.17, 0.025, E * 2 + 0.008, '#1d2023', DUZ), 0, y0 - 0.008, 0));
    for (const x of [-T.dingil, T.dingil]) teker(x, E, T.r);
    lambalar(B - 0.006, E, k - 0.062, 0.03, T.bagaj - 0.075);
    if (tip === 'taksi') {
      g.add(IZ.koy(IZ.pahli(0.06, 0.045, 0.16, 0.01, '#f6ecc4', lamba('#ffd23a', 1.5)), -0.08, T.tavan + 0.012, 0));
      for (let i = 0; i < 9; i++) g.add(IZ.koy(yanlar(0.022, 0.018, E * 2 + 0.006, '#1d2023', DUZ), -0.2 + i * 0.044, 0.165 + (i % 2) * 0.018, 0)); // dama kuşağı
    }
    return bitir(g);
  }

  // ---------- Martı ----------
  // Kanat açıklığı yaklaşık 3,6 birim. userData.cirp(evre, genlik, kivrim) kanatları oynatır.
  function marti() {
    const g = new THREE.Group(), GRI = '#98a3aa', SIYAH = '#1d2024', AK = '#f4f4f0';
    const halka = (x, y, ry, rz) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [x, y + Math.sin(a) * ry, Math.cos(a) * rz]; });
    const parca = (m) => { const p = new THREE.Group(); m.forEach((n) => p.add(n)); return bitir(p); };
    // Tüy ya da ince levha: her kesit [x ön, x arka, y, z]
    const levha = (kesit, t, renk) => loft(kesit.map(([a, b, y, z]) => [[a, y + t, z], [b, y + t, z], [b, y, z], [a, y, z]]), renk, DUZ, 30);
    const kus = [
      loft([halka(-0.74, 0.03, 0.02, 0.05), halka(-0.45, 0.01, 0.1, 0.115), halka(-0.1, 0, 0.165, 0.17), halka(0.22, 0.015, 0.16, 0.16), halka(0.42, 0.06, 0.115, 0.115), halka(0.54, 0.1, 0.105, 0.1), halka(0.64, 0.115, 0.108, 0.102), halka(0.73, 0.11, 0.08, 0.075), halka(0.78, 0.1, 0.045, 0.042)], AK, DUZ, 70),
      loft([halka(-0.62, 0.05, 0.03, 0.08), halka(-0.4, 0.07, 0.068, 0.12), halka(0, 0.09, 0.105, 0.15), halka(0.26, 0.1, 0.08, 0.115)], GRI, DUZ, 70),
      loft([halka(0.76, 0.098, 0.04, 0.034), halka(0.88, 0.093, 0.034, 0.02), halka(0.94, 0.08, 0.026, 0.014), halka(0.97, 0.058, 0.006, 0.006)], '#dba032', DUZ, 70),
      // Yelpaze kuyruk
      levha([[-0.92, -0.96, 0.02, -0.24], [-0.75, -1.01, 0.027, -0.13], [-0.6, -1.03, 0.03, 0], [-0.75, -1.01, 0.027, 0.13], [-0.92, -0.96, 0.02, 0.24]], 0.012, AK)
    ];
    for (const z of [-1, 1]) {
      kus.push(IZ.koy(IZ.kutu(0.03, 0.03, 0.02, SIYAH, DUZ), 0.67, 0.125, z * 0.093));
      kus.push(cubuk([-0.3, -0.12, z * 0.06], [-0.7, -0.05, z * 0.05], 0.013, '#d39a45'), cubuk([-0.7, -0.05, z * 0.05], [-0.82, -0.04, z * 0.06], 0.02, '#d39a45'));
    }
    kus.push(IZ.koy(IZ.kutu(0.035, 0.018, 0.034, '#b23a30', DUZ), 0.9, 0.06, 0));
    const govdeM = parca(kus);
    g.add(govdeM);
    // Kanat dilimleri: [açıklık, ön kenar x, arka kenar x, y, kalınlık]
    const kanat = (dilimler, yon, renk) => loft(dilimler.map(([z, on, arka, y, k]) => {
      const w = on - arka;
      return [[on, y, yon * z], [on - w * 0.12, y + k * 0.8, yon * z], [on - w * 0.32, y + k, yon * z], [on - w * 0.68, y + k * 0.55, yon * z], [arka, y - 0.012, yon * z], [on - w * 0.6, y - 0.006, yon * z], [on - w * 0.15, y - k * 0.45, yon * z]];
    }), renk, DUZ, 60);
    const kanatlar = [-1, 1].map((yon) => {
      const omuz = new THREE.Group(), dirsek = new THREE.Group();
      omuz.position.set(0.05, 0.09, yon * 0.1);
      dirsek.position.set(0, 0, yon * 0.72);
      omuz.add(parca([
        kanat([[0, 0.18, -0.26, 0, 0.05], [0.25, 0.25, -0.25, 0.015, 0.048], [0.5, 0.3, -0.21, 0.02, 0.04], [0.72, 0.31, -0.16, 0.02, 0.034]], yon, GRI),
        kanat([[0.02, -0.25, -0.33, 0, 0.012], [0.25, -0.24, -0.32, 0.013, 0.012], [0.5, -0.2, -0.29, 0.018, 0.012], [0.72, -0.15, -0.24, 0.02, 0.012]], yon, AK)
      ]));
      // El: gri taban ve basamaklı siyah uç tüyleri [ön x, arka x, uç açıklığı, uç x]
      const el = [kanat([[0, 0.31, -0.23, 0.02, 0.034], [0.25, 0.26, -0.21, 0.017, 0.028], [0.5, 0.13, -0.2, 0.01, 0.02]], yon, GRI)];
      [[0.13, 0.0, 0.98, -0.24], [0.04, -0.08, 0.86, -0.27], [-0.05, -0.14, 0.72, -0.27], [-0.11, -0.2, 0.6, -0.25]].forEach(([a, b, z1, x1], k) => {
        const y = 0.008 - k * 0.004, z0 = 0.48 - k * 0.02;
        el.push(levha([[a, b, y, yon * z0], [(a + x1) / 2 + 0.05, (b + x1) / 2 - 0.02, y, yon * (z0 + (z1 - z0) * 0.6)], [x1 + 0.02, x1 - 0.02, y, yon * z1]], 0.009, SIYAH));
      });
      dirsek.add(parca(el));
      omuz.add(dirsek);
      g.add(omuz);
      return { omuz, dirsek, yon };
    });
    g.userData.cirp = (evre, genlik, kivrim) => {
      const a = Math.sin(evre) * genlik + 0.14, b = Math.sin(evre - 0.95) * genlik * 0.9 - 0.2 - (kivrim || 0);
      kanatlar.forEach((k) => { k.omuz.rotation.x = -k.yon * a; k.dirsek.rotation.x = -k.yon * b; });
      govdeM.position.y = -Math.sin(evre) * genlik * 0.12;
    };
    g.userData.cirp(0, 0.4);
    return g;
  }

  IZ.tasit = { vapur, tramvay, tren, otobus, araba, marti, yelkenli, balikci, kopukIzi, loft };

  // ---------- Haritadaki filo ----------
  IZ.kur.tasitlar = function (B) {
    const { scene, D, COG, araziKodu, rnd } = B;

    // Bir modelin her ağından bir InstancedMesh kurar; aynı türden bütün taşıtlar tek çağrıyla çizilir
    const filolar = [];
    function filo(model, adet) {
      const aglar = [];
      let ortak = null;
      model.traverse((o) => {
        if (!o.isMesh) return;
        const m = new THREE.InstancedMesh(o.geometry, o.material, adet);
        if (ortak) m.instanceMatrix = ortak; else ortak = m.instanceMatrix;
        m.castShadow = o.castShadow;
        m.receiveShadow = true;
        m.frustumCulled = false; // örnekler bütün haritaya dağılır
        aglar.push(m);
        scene.add(m);
      });
      ortak.setUsage(THREE.DynamicDrawUsage);
      const f = { aglar, ortak, sayi: 0 };
      filolar.push(f);
      return f;
    }
    // Filoya yeni örnek ekler; boyası beyaz üretilen modeller örnek başına renk alır
    const yeni = (f, renk) => {
      const boya = f.aglar.find((m) => m.material === otoBoyalari['#ffffff']);
      if (boya) boya.setColorAt(f.sayi, new THREE.Color(renk || '#ffffff'));
      return { f, i: f.sayi++ };
    };

    // Eğriyi eşit aralıklı örneklere çevirir: sabit hız, uçlarda düz devam
    const tablolar = new Map();
    function tablo(anahtar, egriKur, dongu) {
      if (tablolar.has(anahtar)) return tablolar.get(anahtar);
      const e = egriKur();
      e.arcLengthDivisions = Math.max(200, Math.ceil(e.getLength() * 4));
      e.updateArcLengths();
      const L = e.getLength(), N = Math.max(2, Math.ceil(L / 0.4)), n = e.getSpacedPoints(N);
      const o = {
        L, dongu, tasitlar: [],
        sor(s, c) {
          let f = (s / L) * N;
          if (dongu) f = ((f % N) + N) % N;
          const i = Math.min(N - 1, Math.max(0, Math.floor(f)));
          return c.lerpVectors(n[i], n[i + 1], f - i);
        }
      };
      tablolar.set(anahtar, o);
      return o;
    }

    const hareketliler = [];
    // o: { hiz, durak: uçta bekleme, u, yon, yan: şerit kayması, ciftYon: dönmeden gidip gelir, donus: dönüş süresi, boy, dingil: yarı dingil aralığı }
    // vagonlar: [{ f, i, ofs, ters }]
    function hareketli(vagonlar, yol, o) {
      const h = Object.assign({ vagonlar, yol, hiz: 5, u: 0, yon: 1, yan: 0, durak: 0, bekle: 0, donus: 0.9, boy: 1, y: 0, olcek: 1, dingil: 0.3 }, o);
      h.s = h.u * yol.L;
      h.cevrim = h.yon > 0 ? 0 : 1; // 0: eğri yönünde, 1: ters yönde (arada dönüyor)
      yol.tasitlar.push(h);
      hareketliler.push(h);
    }

    // Vapurlar: Konak-Karşıyaka ve Pasaport-Bostanlı
    const iskeleNoktasi = (id, uzak) => { const k = COG.konum[id], n = COG.yon[id]; return [k[0] + n[0] * uzak, k[1] + n[1] * uzak]; };
    const vapurYolu = (a, ua, b, ub) => tablo(a + b, () => {
      const p = iskeleNoktasi(a, ua), q = iskeleNoktasi(b, ub), ara = (t) => D(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0);
      return new THREE.CatmullRomCurve3([ara(0), ara(1 / 3), ara(2 / 3), ara(1)]);
    });
    const VAPUR = { hiz: 4.5, durak: 4, donus: 4, salinim: 1, boy: 5.4, dingil: 1.6, y: -0.75 };
    const vapurYollari = [vapurYolu('konak-pier', 20, 'karsiyaka-iskele', 8), vapurYolu('pasaport', 15, 'bostanli', 9)];
    ['klasik', 'katamaran'].forEach((tip, i) => hareketli([yeni(filo(vapur(tip), 1))], vapurYollari[i], Object.assign({}, VAPUR, i ? { u: 1, yon: -1 } : {})));

    // Yelkenliler ve balıkçı tekneleri: açık suda, vapur hattından uzakta geniş halkalar çizer
    const suda = (x, y, r) => [0, 1, 2, 3, 4, 5, 6, 7].every((k) => [0.5, 1].every((m) => araziKodu(x + Math.cos((k * Math.PI) / 4) * r * m, y + Math.sin((k * Math.PI) / 4) * r * m) === 0));
    const yer = new THREE.Vector3(), tekneYerleri = [];
    for (let i = 0; tekneYerleri.length < 9 && i < 900; i++) {
      const x = -85 + rnd() * 125, y = -28 + rnd() * 95, r = tekneYerleri.length % 2 ? 4 + rnd() * 2 : 7 + rnd() * 5;
      if (!suda(x, y, r + 2.5) || tekneYerleri.some((k) => Math.hypot(k[0] - x, k[1] - y) < k[2] + r + 3)) continue;
      let uzak = true;
      vapurYollari.forEach((v) => { for (let s = 0; s < v.L; s += 2) { v.sor(s, yer); if (Math.hypot(yer.x - x, -yer.z - y) < r + 4) uzak = false; } });
      if (uzak) tekneYerleri.push([x, y, r]);
    }
    const yelkenF = filo(yelkenli(), 5), balikciF = filo(balikci(), 4);
    const TEKNE_RENK = ['#f1efe8', '#4c7f98', '#22384e', '#e6e0cf', '#f1efe8', '#3f6d5c', '#f7f6f1', '#7d3a31', '#e6e0cf'];
    tekneYerleri.forEach(([x, y, r], i) => {
      const halka = tablo('tekne' + i, () => new THREE.CatmullRomCurve3(Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2 * (i % 3 ? 1 : -1); return D(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7, 0); }), true), true);
      const yelken = i % 2 === 0;
      hareketli([yeni(yelken ? yelkenF : balikciF, TEKNE_RENK[i])], halka, { hiz: yelken ? 1.5 : 0.9, u: rnd(), salinim: 2, yatis: yelken ? 0.1 : 0, boy: 1.8, dingil: 0.6, y: -0.72, izOlcek: 0.33, olcek: yelken ? 1.25 : 1.1 });
    });

    // Tramvaylar ve trenler gerçek hatlarda gidip gelir; vagonlar rayın kıvrımını ayrı ayrı izler
    const rayYolu = (z, y) => tablo(z, () => new THREE.CatmullRomCurve3(z.map((p) => D(p[0], p[1], y)), false, 'catmullrom', 0.1));
    // Ortadan simetrik katar: baştan ortaya her modül bir filodur, kuyruktakiler ters çevrilir
    function katarFilosu(model, adet) {
      const m = model.userData.moduller, a = model.userData.aralik, son = m.length - 1, f = [];
      for (let i = 0; i <= son / 2; i++) f.push(filo(m[i], adet * (i === son / 2 ? 1 : 2)));
      return () => m.map((_, i) => Object.assign(yeni(f[Math.min(i, son - i)]), { ofs: (son / 2 - i) * a, ters: i === son }));
    }
    const tramvayF = [katarFilosu(tramvay(), 6), katarFilosu(tramvay({ renk: '#c9703f' }), 4)];
    const TRAMVAY = { hiz: 3.8, durak: 3, ciftYon: true, boy: 4.9, dingil: 0.32, yan: 0.235 };
    (COG.yollar.tramvay || []).slice(0, 5).forEach((z, i) => {
      const y = rayYolu(z, 0.1);
      hareketli(tramvayF[i % 2](), y, Object.assign({ u: 0.2 }, TRAMVAY));
      if (y.L > 28) hareketli(tramvayF[i % 2](), y, Object.assign({}, TRAMVAY, { u: 0.8, yon: -1, yan: -0.235 })); // çift hattın öbür rayı
    });
    const TREN = { ciftYon: true, boy: 7.6, dingil: 0.8 };
    const izban = katarFilosu(tren(), 4), metro = katarFilosu(tren({ metro: true }), 2);
    (COG.yollar.tren || []).slice(0, 4).forEach((z, i) => hareketli(izban(), rayYolu(z, 0.13), Object.assign({ hiz: 6, durak: 4, u: i % 2 ? 0.7 : 0.15, yon: i % 2 ? -1 : 1 }, TREN)));
    (COG.yollar.metro || []).slice(0, 2).forEach((z, i) => hareketli(metro(), rayYolu(z, 0.12), Object.assign({ hiz: 6.5, durak: 3, u: i ? 0.6 : 0.2, yon: i ? -1 : 1 }, TREN)));

    // Otobüsler ve şehir içi trafik: ana caddelerde gidip gelir
    const yolKur = (z) => tablo(z, () => new THREE.CatmullRomCurve3(z.map((p) => D(p[0], p[1], 0.075)), false, 'catmullrom', 0.12));
    const caddeler = (COG.yollar.cadde || []).slice(0, 6).map(yolKur), otoyollar = (COG.yollar.otoyol || []).slice(0, 6).map(yolKur);
    const arabaHatlari = otoyollar.concat(caddeler.slice(0, 5));
    const soloF = filo(otobus().userData.moduller[0], 5), koruklu = otobus({ koruklu: true }).userData;
    const korukluF = koruklu.moduller.map((m) => filo(m, 3));
    [[0, 0.1, 1], [0, 0.6, -1], [1, 0.2, 1], [1, 0.75, -1], [2, 0.4, 1], [3, 0.5, -1], [4, 0.3, 1], [5, 0.6, -1]].forEach(([h, u, yon], i) => {
      if (!caddeler[h]) return;
      const uzun = i % 3 === 0;
      const v = uzun ? korukluF.map((f, k) => Object.assign(yeni(f), { ofs: (0.5 - k) * koruklu.aralik })) : [yeni(soloF)];
      hareketli(v, caddeler[h], { hiz: 4.2, durak: 2.5, donus: 1.6, yan: 0.29, u, yon, boy: uzun ? 2.8 : 1.9, dingil: uzun ? 0.36 : 0.46 });
    });
    // Türkiye yollarındaki gibi çoğu beyaz, gri ve siyah
    const ARABA_RENK = ['#eceae6', '#9da2a6', '#eceae6', '#17191c', '#5a6067', '#eceae6', '#b9bcbd', '#24354a', '#eceae6', '#43484e', '#17191c', '#7a1f22', '#c4c6c5', '#eceae6', '#8d8474'];
    const TIPLER = ['sedan', 'hatchback', 'suv', 'sedan', 'taksi', 'hatchback', 'sedan', 'minibus', 'suv', 'hatchback', 'sedan'];
    const arabaTipi = Array.from({ length: 34 }, (_, i) => TIPLER[(i * 4 + Math.floor(i / 11) * 3) % TIPLER.length]), arabaF = {};
    arabaTipi.forEach((t) => { if (!arabaF[t]) arabaF[t] = filo(araba({ tip: t, renk: '#ffffff' }), arabaTipi.filter((q) => q === t).length); });
    if (arabaHatlari.length) arabaTipi.forEach((tip, i) => {
      const h = i % arabaHatlari.length;
      hareketli([yeni(arabaF[tip], tip === 'taksi' ? '#e8ad1e' : tip === 'minibus' ? '#eceae6' : ARABA_RENK[(i * 7) % ARABA_RENK.length])], arabaHatlari[h], { hiz: 4.8 + rnd() * 2.5, durak: 0.5, yan: h < otoyollar.length ? 0.42 : 0.3, u: rnd(), yon: i % 2 ? 1 : -1, boy: 1.05 });
    });

    // Körfez üstünde daireler çizen martılar
    const martiYerleri = [];
    for (let i = 0; martiYerleri.length < 12 && i < 600; i++) {
      const x = -75 + rnd() * 110, y = -25 + rnd() * 90;
      if (suda(x, y, 6)) martiYerleri.push([x, y, 5 + rnd() * 5, 6 + rnd() * 5]);
    }
    const martiKalip = marti(), martiParcalari = [];
    martiKalip.traverse((o) => {
      if (!o.isMesh) return;
      const ag = new THREE.InstancedMesh(o.geometry, o.material, martiYerleri.length);
      ag.frustumCulled = false;
      ag.castShadow = true;
      scene.add(ag);
      martiParcalari.push({ kaynak: o, ag });
    });
    const martilar = martiYerleri.map(([x, y, r, h], i) => ({ merkez: D(x, y, h), r, hiz: (0.35 + (i % 4) * 0.08) * (i % 2 ? 1 : -1), faz: i * 1.7, olcek: 0.34 + (i % 3) * 0.04 }));
    function martiGuncelle(t) {
      const k = martiKalip;
      martilar.forEach((m, i) => {
        const a = t * m.hiz + m.faz, yon = Math.sign(m.hiz);
        k.position.set(m.merkez.x + Math.cos(a) * m.r, m.merkez.y + Math.sin(t * 0.7 + m.faz) * 0.8, m.merkez.z + Math.sin(a) * m.r);
        k.rotation.set(yon * 0.32, Math.atan2(-Math.cos(a) * yon, -Math.sin(a) * yon), Math.cos(t * 0.7 + m.faz) * 0.12, 'YXZ'); // dönüşe yatar
        k.scale.setScalar(m.olcek);
        // Bir süre çırpar, bir süre süzülür
        const cirpma = THREE.MathUtils.smoothstep(Math.sin(t * 0.45 + m.faz * 2.3), -0.35, 0.35);
        k.userData.cirp(t * 7 + m.faz, 0.06 + cirpma * 0.5, (1 - cirpma) * 0.12);
        k.updateMatrixWorld(true);
        martiParcalari.forEach((p) => p.ag.setMatrixAt(i, p.kaynak.matrixWorld));
      });
      martiParcalari.forEach((p) => { p.ag.instanceMatrix.needsUpdate = true; });
    }

    // ---------- Hareket ----------
    const izler = kopukIzi(hareketliler.length);
    izler.count = 0;
    hareketliler.forEach((h) => { if (h.salinim) { h.izNo = izler.count++; h.kopuk = 0; } });
    scene.add(izler);
    filolar.forEach((f) => f.aglar.forEach((m) => { m.count = f.sayi; }));

    const p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), tasiyici = new THREE.Object3D();
    tasiyici.rotation.order = 'YXZ';
    // Taşıtı yol boyunca ilerletir, o andaki hızını döndürür
    function ilerle(h, dt) {
      const L = h.yol.L;
      if (h.yol.dongu) { h.s = (h.s + h.hiz * dt) % L; return h.hiz; }
      const pay = h.ciftYon && L > h.boy ? h.boy / 2 : 0; // raylı taşıt hattın ucundan taşmaz
      if (!h.ciftYon) h.cevrim = Math.min(1, Math.max(0, h.cevrim - (h.yon * dt) / h.donus));
      if (h.bekle > 0) { h.bekle -= dt; return 0; }
      const kalan = h.yon > 0 ? L - pay - h.s : h.s - pay, giden = L - 2 * pay - kalan;
      let v = h.hiz * Math.min(1, 0.12 + Math.max(0, Math.min(kalan, giden)) / (h.hiz * 0.7)); // uçlarda yumuşak kalkış ve duruş
      // Aynı şeritte ya da yolun ucunda öndeki taşıta yetişince arkasında kalır
      if (!h.ciftYon) h.yol.tasitlar.forEach((d) => {
        if (d === h || (d.yon !== h.yon && !(d.bekle > 0 && kalan < d.boy + h.boy + 1))) return;
        const ara = (d.s - h.s) * h.yon - (d.boy + h.boy) / 2;
        if (ara > -(d.boy + h.boy) / 3 && ara < 1) v = Math.min(v, Math.max(0, ara - 0.2) * h.hiz);
      });
      h.s = Math.min(L - pay, Math.max(pay, h.s + h.yon * v * dt));
      if (h.yon > 0 ? h.s >= L - pay - 0.01 : h.s <= pay + 0.01) {
        h.yon = -h.yon;
        h.bekle = h.ciftYon ? h.durak : Math.max(h.durak, h.donus);
      }
      return v;
    }
    function yerlestir(h, no, t, v, dt) {
      const donuyor = !h.ciftYon && h.cevrim > 0 && h.cevrim < 1, cevrim = h.ciftYon ? 0 : h.cevrim * h.cevrim * (3 - 2 * h.cevrim) * Math.PI, sira = !h.ciftYon && h.cevrim > 0.5 ? -1 : 1;
      h.vagonlar.forEach((g) => {
        // İki dingilin yol üstündeki yerinden vagonun yeri ve yönü bulunur; yerinde dönerken vagonlar birlikte döner
        const ofs = g.ofs || 0, s = h.s + (donuyor ? 0 : ofs * sira), ileri = donuyor ? ofs : 0, o = tasiyici;
        h.yol.sor(s + h.dingil, p1);
        h.yol.sor(s - h.dingil, p2);
        const aci = Math.atan2(p2.z - p1.z, p1.x - p2.x) + cevrim, c = Math.cos(aci), n = Math.sin(aci);
        o.position.set((p1.x + p2.x) / 2 + n * h.yan + c * ileri, (p1.y + p2.y) / 2 + h.y, (p1.z + p2.z) / 2 + c * h.yan - n * ileri);
        o.rotation.set(0, aci + (g.ters ? Math.PI : 0), 0);
        if (h.salinim) {
          o.position.y += Math.sin(t * 1.3 + no * 2) * 0.04;
          o.rotation.x = Math.sin(t * 0.9 + no * 1.7) * 0.022 * h.salinim + (h.yatis || 0);
          o.rotation.z = Math.sin(t * 1.15 + no) * 0.012 * h.salinim;
          h.kopuk += (Math.min(1, v / 4) - h.kopuk) * Math.min(1, dt * 1.5);
          izler.userData.ayarla(h.izNo, o.position.x, -0.52, o.position.z, aci, h.izOlcek || 1, h.izOlcek ? 0.5 : h.kopuk);
        }
        o.scale.setScalar(h.olcek);
        o.updateMatrix();
        o.matrix.toArray(g.f.ortak.array, g.i * 16);
      });
    }

    return {
      guncelle: function (dt, t, isik) {
        hareketliler.forEach((h, i) => yerlestir(h, i, t, ilerle(h, dt), dt));
        filolar.forEach((f) => { f.ortak.needsUpdate = true; });
        izMat.uniforms.t.value = t;
        izMat.uniforms.gunduz.value = 1 - isik;
        martiGuncelle(t);
      }
    };
  };
})();
