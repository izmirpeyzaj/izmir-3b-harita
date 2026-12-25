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
  // ---------- Otomobiller ----------
  // Ölçüler gerçek araçlardan (1 m yaklaşık 0,225 birim): sedan ve taksi Fiat Egea, hatchback Renault Clio,
  // SUV Dacia Duster, minibüs Ford Transit, kamyonet Hyundai Porter oranlarında.
  // b: yarı boy, W: yarı en, on/arka: dingiller, r: teker, alt: marşpiyel, kat: yan kuşak, burun/kuyruk: uçların üst kotu,
  // kaput: ön cam dibi [x, y], tavan: [ön x, y, arka x, arka y], arkaCam: arka cam dibi [x, y], cam: yan cam altı [ön x, arka x, y], tw: tavan eni oranı
  const ARABA_TIP = {
    sedan: { b: 0.51, W: 0.208, on: 0.315, arka: -0.29, r: 0.071, alt: 0.052, kat: 0.168, burun: 0.186, kuyruk: 0.246, kaput: [0.2, 0.234], tavan: [0.045, 0.331, -0.165, 0.324], arkaCam: [-0.36, 0.257], cam: [0.15, -0.255, 0.236], tw: 0.74 },
    hatchback: { b: 0.455, W: 0.206, on: 0.283, arka: -0.283, r: 0.071, alt: 0.052, kat: 0.17, burun: 0.194, kuyruk: 0.226, kaput: [0.2, 0.243], tavan: [0.055, 0.336, -0.315, 0.322], arkaCam: [-0.415, 0.246], cam: [0.15, -0.315, 0.243], tw: 0.75 },
    suv: { b: 0.49, W: 0.212, on: 0.305, arka: -0.295, r: 0.083, alt: 0.078, kat: 0.198, burun: 0.236, kuyruk: 0.268, kaput: [0.2, 0.284], tavan: [0.07, 0.392, -0.33, 0.384], arkaCam: [-0.45, 0.292], cam: [0.155, -0.35, 0.283], tw: 0.78, plastik: true },
    minibus: { b: 0.57, W: 0.215, on: 0.37, arka: -0.33, r: 0.077, alt: 0.058, kat: 0.18, burun: 0.215, kuyruk: 0.27, kaput: [0.42, 0.282], tavan: [0.25, 0.49, -0.53, 0.485], arkaCam: [-0.558, 0.29], cam: [0.375, -0.5, 0.282], tw: 0.86, plastik: true, direk: 0.13, camUst: 0.05 },
    kamyonet: { b: 0.54, W: 0.205, on: 0.35, arka: -0.32, r: 0.072, alt: 0.06, kat: 0.165, burun: 0.2, kaput: [0.505, 0.235], tavan: [0.405, 0.42, 0.13], cam: [0.468, 0.17, 0.238], tw: 0.8, kasa: true }
  };
  ARABA_TIP.taksi = ARABA_TIP.sedan;
  const ARABA_OLCU = {};
  Object.keys(ARABA_TIP).forEach((t) => { ARABA_OLCU[t] = { boy: ARABA_TIP[t].b * 2, en: ARABA_TIP[t].W * 2 + 0.02 }; });
  const TAKSI_SARI = '#f0b414', KARA = '#17191c';

  // Gövde ızgarası: önden arkaya sütunlar; her sütunda marşpiyelden tavana 5 nokta (a, b, c, d, e) ve bunların aynası.
  // Dönen: { G: noktalar, S: her gözün sınıfı } — b boya, c cam, f far, s stop, p siyah plastik, d siyah direk
  function arabaIzgarasi(T) {
    const { b, W, r, alt, kat, tw } = T, R = r * 1.2, kay = r + R * 0.8, G = [], S = [];
    // xs ve ys: a..e; zs: W'ye oranlar
    const ekle = (xs, ys, zs) => {
      const y = xs.map((x, i) => [x, ys[i], zs[i] * W]);
      G.push(y.concat(y.slice().reverse().map(([x, q, z]) => [x, q, -z])));
    };
    const goz = (s) => { const g = s.split(''); S.push(g.concat(g.slice(0, 4).reverse())); }; // a-b, b-c, c-d, d-e, e-e'
    const uc1 = T.plastik ? 'p' : 'b', KAP = [0.95, 1, 0.92, 0.78, 0.46], [kx, ky] = T.kaput, [t0, ty, t1, t2] = T.tavan, cy = T.cam[2], egim = (x) => T.burun + (ky - T.burun) * Math.pow((b - x) / (b - kx), 0.7);
    const cx = kx - (T.cam[0] - kx < -0.03 ? 0.004 : 0), ust = T.camUst || 0.02, dw = tw + 0.045, ew = tw * 0.84;
    const kaputlu = (x, xa, ya, yb) => { const h = egim(x); ekle([xa, xa, x, x, x], [ya, yb, h - 0.014, h - 0.002, h + 0.004], KAP); };
    ekle([b - 0.008, b, b - 0.004, b - 0.014, b - 0.02], [alt + 0.02, kat - 0.03, T.burun - 0.014, T.burun - 0.004, T.burun], [0.7, 0.74, 0.72, 0.6, 0.36]);
    ekle([b - 0.05, b - 0.045, b - 0.055, b - 0.058, b - 0.06], [alt + 0.008, kat - 0.022, egim(b - 0.055) - 0.012, egim(b - 0.058) - 0.002, egim(b - 0.06) + 0.003], [0.93, 0.965, 0.89, 0.76, 0.44]);
    goz(uc1 + 'fbbb');
    const ara = (t) => kx + (b - 0.06 - kx) * t; // kaput boyunca üst noktalar
    kaputlu(ara(0.7), T.on + R, alt, kat); goz('bbbbb');
    kaputlu(ara(0.36), T.on + R * 0.62, kay, kat + 0.004); goz('bbbbb');
    ekle([T.on - R * 0.62, T.on - R * 0.62, cx, kx, kx + 0.012], [kay, kat + 0.004, ky - 0.012, ky, ky + 0.004], [0.95, 1, 0.93, 0.86, 0.5]); goz('bbbbb');
    ekle([T.on - R, T.on - R, T.cam[0], t0, t0 + 0.008], [alt, kat, cy, ty - ust, ty], [0.95, 1, 0.93, dw, ew]); goz('bbbcc');
    if (T.kasa) { // kabin burada biter
      ekle([t1 + 0.03, t1 + 0.03, T.cam[1], T.cam[1], t1 + 0.02], [alt, kat, cy, ty - ust, ty + 0.002], [0.95, 1, 0.94, dw, ew]); goz('bbcbb');
      ekle([t1, t1, t1, t1, t1], [alt, kat, cy, ty - ust - 0.004, ty - 0.008], [0.93, 0.97, 0.91, dw - 0.02, ew - 0.02]); goz('bbbbb');
      return { G, S };
    }
    const direk = T.direk === undefined ? -0.05 : T.direk;
    for (const x of [direk, direk - 0.02]) ekle([x, x, x, x, x], [alt, kat, cy + 0.002, ty + 0.002 - ust, ty + 0.004], [0.95, 1, 0.93, dw, ew]);
    goz('bbcbb'); goz('bbdbb');
    const [ax, ay] = T.arkaCam, ky2 = T.kuyruk, uc = Math.min(ax - 0.012, -b + 0.06), ustX = (t) => ax + (uc - ax) * t;
    ekle([T.arka + R, T.arka + R, T.cam[1], t1, t1 - 0.004], [alt, kat, cy + 0.004, t2 - ust, t2], [0.95, 1, 0.93, dw - 0.01, ew - 0.01]); goz('bbcbb');
    ekle([T.arka + R * 0.62, T.arka + R * 0.62, ax + 0.035, ax, ax - 0.012], [kay, kat + 0.004, ay - 0.008, ay, ay + 0.002], [0.95, 1, 0.93, 0.8, 0.46]); goz('bbbcc');
    for (const [q, h, t] of [[-0.62, kay, 0.5], [-1, alt, 0.9]]) { const x = ustX(t); ekle([T.arka + R * q, T.arka + R * q, x + 0.005, x, x - 0.004], [h, kat + (q > -1 ? 0.004 : 0), ay - 0.012 + (ky2 - ay) * t, ay + (ky2 - ay) * t, ay + 0.003 + (ky2 - ay) * t], [0.95, 1, 0.92, 0.78, 0.45]); goz('bbbbb'); }
    ekle([-b + 0.05, -b + 0.045, -b + 0.05, -b + 0.05, -b + 0.05], [alt + 0.015, kat, ky2 - 0.014, ky2 - 0.002, ky2 + 0.002], [0.93, 0.98, 0.9, 0.75, 0.44]); goz('bbbbb');
    ekle([-b + 0.008, -b, -b + 0.012, -b + 0.022, -b + 0.026], [alt + 0.03, kat + 0.004, ky2 - 0.018, ky2 - 0.008, ky2 - 0.004], [0.74, 0.79, 0.77, 0.62, 0.36]); goz(uc1 + 'sbbb');
    return { G, S };
  }
  // Izgarayı iki yönde n kat sıklaştırır (Catmull-Rom); yakından görülen araç için
  function izgaraSik({ G, S }, n) {
    const egri = (p, i, t) => {
      const [a, q, s, d] = [-1, 0, 1, 2].map((k) => p[Math.min(p.length - 1, Math.max(0, i + k))]);
      return q.map((_, e) => { const m = (s[e] - a[e]) * 0.4, u = (d[e] - q[e]) * 0.4, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * q[e] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * s[e] + (t3 - t2) * u; });
    };
    const sik = (p) => { const c = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) c.push(egri(p, i, k / n)); c.push(p[p.length - 1]); return c; };
    const ic = G.map(sik), G2 = [], sutunlar = ic[0].map((_, j) => sik(ic.map((k) => k[j])));
    for (let i = 0; i < sutunlar[0].length; i++) G2.push(sutunlar.map((s) => s[i]));
    return { G: G2, S: Array.from({ length: G2.length - 1 }, (_, i) => Array.from({ length: ic[0].length - 1 }, (_, j) => S[Math.floor(i / n)][Math.floor(j / n)])) };
  }
  // Belirli sınıftaki gözleri ağa çevirir; kapak: burun ve kuyruk yüzleri de katılır
  function izgaraAgi({ G, S }, sinif, renk, o, kapak, pay) {
    const u = [];
    const dortgen = (a, b, c, d) => { for (const [p, q, r] of [[a, b, c], [a, c, d]]) if (new THREE.Vector3(...q).sub(new THREE.Vector3(...p)).cross(new THREE.Vector3(...r).sub(new THREE.Vector3(...p))).length() > 1e-8) u.push(...p, ...q, ...r); };
    for (let i = 0; i < S.length; i++) for (let j = 0; j < S[i].length; j++) if (sinif.includes(S[i][j])) dortgen(G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]);
    if (kapak) [[G[0], 1], [G[G.length - 1], -1]].forEach(([h, s]) => { const n = h.length; for (let j = 0; j < n / 2 - 1; j++) { const q = [h[j], h[n - 1 - j], h[n - 2 - j], h[j + 1]]; dortgen(...(s > 0 ? q : q.reverse())); } });
    const m = agKur(u, renk, o, 34);
    if (pay) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * pay, p.getY(i) + n.getY(i) * pay, p.getZ(i) + n.getZ(i) * pay); }
    return m;
  }
  // Yan yüzeyde (x, y) noktasının gövdeden pay kadar dışı; kapı çizgisi, kol ve damalı şerit gövdeye bununla oturur
  function yanNokta({ G }, x, y, pay) {
    const M = G[0].length / 2 - 1;
    for (let i = 0; i < G.length - 1; i++) for (let j = 0; j < M; j++) {
      const k = [G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]];
      for (const [a, b, c] of [[k[0], k[1], k[2]], [k[0], k[2], k[3]]]) {
        const p = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(p) < 1e-9) continue;
        const v = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / p, w = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / p;
        if (v >= -0.001 && w >= -0.001 && v + w <= 1.001) return [x, y, a[2] + (b[2] - a[2]) * v + (c[2] - a[2]) * w + pay];
      }
    }
    return null;
  }
  // Yan yüzeye iki tarafta birden oturan dörtgenler: [[x, y] dört köşe]
  function yanEtiket(I, dortgenler, renk, o, pay) {
    const u = [];
    dortgenler.forEach((d) => {
      const p = d.map(([x, y]) => yanNokta(I, x, y, pay || 0.0025));
      if (p.some((q) => !q)) return;
      for (const s of [1, -1]) for (const k of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) u.push(p[k][0], p[k][1], p[k][2] * s);
    });
    return u.length ? agKur(u, renk, o || DUZ) : new THREE.Group();
  }
  const dik = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // x'e dik levha (plaka, ızgara, lamba); yon: +1 öne, -1 arkaya bakar
  function levhaX(x, y0, y1, z0, z1, yon, renk, o) {
    const p = [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], u = [];
    for (const k of yon > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) u.push(...p[k]);
    return agKur(u, renk, o || DUZ);
  }
  // Trafikteki tekerlek: lastik sırtı, yanağı ve jant
  function sadeTeker(g, x, z, r, en) {
    const s = Math.sign(z), u = [], jant = [], N = 9, n = (i, q, d) => [x + Math.cos((i / N) * Math.PI * 2) * q, r + Math.sin((i / N) * Math.PI * 2) * q, z - s * d];
    const uc = (l, a, b, c) => l.push(...a, ...(s > 0 ? b : c), ...(s > 0 ? c : b));
    for (let i = 0; i < N; i++) {
      uc(u, n(i, r, 0), n(i, r, en), n(i + 1, r, en)); uc(u, n(i, r, 0), n(i + 1, r, en), n(i + 1, r, 0));
      uc(u, [x, r, z], n(i, r, 0), n(i + 1, r, 0));
      uc(jant, [x, r, z + s * 0.001], n(i, r * 0.66, -0.004), n(i + 1, r * 0.66, -0.004));
    }
    g.add(agKur(u, '#1b1c1e', DUZ), agKur(jant, '#aeb4b8', BOYA));
  }
  // Oyuncunun tekerleği: yuvarlak yanaklı lastik, beş çift kollu jant, fren diski; ekseni z, dış yüzü s yönünde
  function ayrintiliTeker(r, en, s) {
    const g = new THREE.Group(), y = en / 2;
    const donel = (profil, renk, o, kenar) => { const m = IZ.torna(profil, kenar || 24, renk, o); m.geometry.rotateX((s * Math.PI) / 2); return m; };
    g.add(donel([[r * 0.7, -y], [r * 0.93, -y], [r, -y * 0.6], [r, y * 0.6], [r * 0.93, y], [r * 0.7, y * 0.92], [r * 0.7, -y]], '#1a1b1d', { doku: 'duz', puruz: 0.85 }));
    g.add(donel([[r * 0.7, y * 0.96], [r * 0.64, y * 0.9], [r * 0.62, -y * 0.3]], '#c3c8cb', { doku: 'duz', puruz: 0.3, metal: 0.4 }));
    g.add(donel([[0, -y * 0.1], [r * 0.5, -y * 0.1]].reverse(), '#5d6164', BOYA, 16), donel([[0, -y * 0.3], [r * 0.68, -y * 0.3]].reverse(), '#101113', DUZ, 16));
    for (let i = 0; i < 5; i++) for (const k of [-1, 1]) {
      const a = (i / 5) * Math.PI * 2, q = a + k * 0.17;
      g.add(cubuk([Math.cos(a + k * 0.3) * r * 0.12, Math.sin(a + k * 0.3) * r * 0.12, s * y * 0.6], [Math.cos(q) * r * 0.67, Math.sin(q) * r * 0.67, s * y * 0.78], r * 0.045, '#c3c8cb', { doku: 'duz', puruz: 0.3, metal: 0.4 }));
    }
    g.add(donel([[r * 0.17, y * 0.5], [r * 0.15, y * 0.82], [0, y * 0.86]], '#dfe2e3', BOYA, 12));
    return IZ.birlestir(g) || g;
  }
  // Yazılı levha (TAKSİ lambası, plaka)
  function yaziLevhasi(yazi, w, h, zemin, renk, tr) {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 256; c.height = Math.round((256 * h) / w);
    x.fillStyle = zemin; x.fillRect(0, 0, c.width, c.height);
    if (tr) { x.fillStyle = '#1d4fa0'; x.fillRect(0, 0, 26, c.height); }
    x.fillStyle = renk; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold ' + Math.round(c.height * 0.74) + 'px Arial, sans-serif';
    x.fillText(yazi, c.width / 2 + (tr ? 12 : 0), c.height * 0.54, c.width * 0.86);
    const d = new THREE.CanvasTexture(c);
    d.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: d, roughness: 0.5, emissiveMap: d, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.12 }));
  }

  // tur: sedan, hatchback, suv, taksi, minibus, kamyonet. o.oyuncu: yakından görülen, tekerleri dönen ve direksiyon kıran sürüm.
  function araba(tur, renk, o) {
    const tip = ARABA_TIP[tur] ? tur : 'sedan', T = ARABA_TIP[tip], oyuncu = !!(o && o.oyuncu), taksi = tip === 'taksi', g = new THREE.Group();
    const { b, W, r, kat, alt } = T, boya = otoBoya(renk || (taksi ? TAKSI_SARI : '#eceae6')), I = oyuncu ? izgaraSik(arabaIzgarasi(T), 3) : arabaIzgarasi(T);
    g.add(izgaraAgi(I, 'b', '', boya, true));
    if (T.plastik) g.add(izgaraAgi(I, 'p', '#2b2e31', DUZ));
    if (!T.kasa) g.add(izgaraAgi(I, 'd', KARA, DUZ));
    g.add(izgaraAgi(I, 'f', '#e3e7e8', FAR));
    if (!T.kasa) g.add(izgaraAgi(I, 's', '#a01c16', STOP));
    if (!oyuncu) g.add(izgaraAgi(I, 'c', CAM_RENK, KARANLIK));
    g.add(yanlar(2 * b - 0.16, kat + 0.01 - 0.04, 2 * (W - 0.05), '#0d0e0f', DUZ).translateY(0.04)); // çamurluk boşluğunun karanlık içi
    const arkaX = -b, camlar = [], boyali = (m) => { m.material = boya; return m; };

    // Kapı aralıkları, kollar
    const cizgi = (x) => { const n = oyuncu ? 8 : 2, y = (i) => alt + 0.008 + (T.cam[2] - alt - 0.016) * (i / n); return Array.from({ length: n }, (_, i) => dik(x - 0.002, x + 0.002, y(i), y(i + 1))); };
    const kapi = T.kasa ? [0.17] : tip === 'minibus' ? [0.36, 0.12, -0.13] : [T.cam[0] + 0.02, -0.06, -0.2];
    g.add(yanEtiket(I, (oyuncu ? kapi : taksi ? [] : [kapi[1] || kapi[0]]).flatMap(cizgi), '#3a3d40'));
    if (oyuncu) g.add(yanEtiket(I, (T.kasa ? [0.2] : [kapi[1] + 0.02, kapi[2] + 0.02]).map((x) => dik(x, x + 0.04, T.cam[2] - 0.034, T.cam[2] - 0.025)), '#8d9296', BOYA, 0.006));

    if (T.plastik) { // marşpiyel boyunca siyah kaplama
      const x0 = T.arka + r * 1.25, x1 = T.on - r * 1.25, n = oyuncu ? 8 : 1;
      g.add(yanEtiket(I, Array.from({ length: n }, (_, i) => dik(x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n, alt + 0.001, alt + 0.034)), '#2b2e31', DUZ, 0.004));
    }

    // Ön yüz: panjur, alt hava girişi, plaka. Arka yüz: plaka, tampon
    const by = T.burun, onX = b + 0.0015;
    g.add(levhaX(onX - 0.002, by - 0.05, by - 0.022, -W * 0.5, W * 0.5, 1, KARA));
    if (oyuncu) {
      for (let i = 0; i < 3; i++) g.add(IZ.koy(IZ.kutu(0.004, 0.002, W * 0.96, '#8b9094', BOYA), onX, by - 0.045 + i * 0.008, 0));
      g.add(IZ.koy(IZ.kutu(0.012, 0.018, W * 1.1, KARA, DUZ), b - 0.008, alt + 0.028, 0));
      for (const z of [-1, 1]) g.add(IZ.koy(IZ.kutu(0.01, 0.012, 0.03, '#e8ebeb', FAR), b - 0.01, alt + 0.034, z * W * 0.62));
      const pl = tip === 'taksi' ? '35 T 1922' : '35 IZM 35';
      for (const s of [1, -1]) { const p = yaziLevhasi(pl, 0.11, 0.026, '#f3f3ef', '#15171a', true); p.position.set(s > 0 ? b + 0.005 : arkaX - 0.003, s > 0 ? alt + 0.062 : kat - 0.02, 0); p.rotation.y = (s * Math.PI) / 2; camlar.push(p); }
      g.add(IZ.koy(IZ.kutu(0.02, 0.022, W * 1.4, KARA, DUZ), arkaX + 0.006, alt + 0.018, 0));
      g.add(yatayX(0.009, 0.03, '#8b9094', arkaX + 0.02, alt + 0.004, W * 0.6));
    } else {
      g.add(levhaX(onX, alt + 0.05, alt + 0.07, -0.05, 0.05, 1, '#f1f0ea'));
      g.add(levhaX(arkaX - (T.kasa ? 0.012 : 0.002), T.kasa ? 0.1 : kat - 0.03, T.kasa ? 0.12 : kat - 0.008, -0.05, 0.05, -1, '#f1f0ea'));
    }
    // Aynalar
    for (const s of [-1, 1]) {
      const ax = T.cam[0] - 0.03, ay = T.cam[2] + 0.004, buyuk = tip === 'minibus' || T.kasa ? 0.055 : 0.028;
      if (oyuncu) g.add(IZ.koy(boyali(IZ.pahli(0.026, buyuk, 0.036, 0.007, KARA)), ax, ay, s * (W + 0.008)));
      else for (const y of [1, -1]) g.add(levhaX(ax + y * 0.01, ay, ay + buyuk, s * W - 0.016, s * W + 0.022, y, KARA));
    }
    if (tip === 'suv') for (const s of [-1, 1]) g.add(oyuncu ? IZ.boru([[0.05, 0.38, s * W * 0.72], [0.02, 0.402, s * W * 0.72], [-0.28, 0.398, s * W * 0.71], [-0.31, 0.376, s * W * 0.7]], 0.006, '#23262a', DUZ) : IZ.koy(yanlar(0.32, 0.016, 0.01, '#23262a', DUZ), -0.13, 0.386, s * W * 0.68));
    if (tip === 'minibus') {
      g.add(yanEtiket(I, [-0.09, -0.29].map((x) => dik(x - 0.008, x + 0.008, T.cam[2] + 0.006, T.tavan[1] - T.camUst - 0.004)), '', boya, 0.003)); // yolcu camlarının direkleri
      g.add(yanEtiket(I, [dik(-0.2, 0.33, 0.2, 0.216)], '#2b5f8a', DUZ, 0.003));
    }
    if (T.kasa) {
      // Açık kasa: şasi, taban, kapaklar, dikme ve yük
      const arka = -b - 0.01, on = 0.11, boy = on - arka, orta = (on + arka) / 2, SACB = '#c9cdce';
      g.add(IZ.koy(IZ.kutu(boy, 0.05, 0.16, '#1c1e21', DUZ), orta, 0.09, 0), IZ.koy(IZ.kutu(boy, 0.016, 0.42, '#6b6f72', DUZ), orta, 0.152, 0));
      for (const s of [-1, 1]) g.add(IZ.koy(boyali(IZ.kutu(boy, 0.075, 0.012, KARA)), orta, 0.165, s * 0.204));
      g.add(IZ.koy(boyali(IZ.kutu(0.012, 0.075, 0.41, KARA)), arka + 0.006, 0.165, 0), IZ.koy(IZ.kutu(0.012, 0.14, 0.4, SACB, DUZ), on - 0.006, 0.165, 0));
      g.add(IZ.koy(IZ.kutu(0.2, 0.09, 0.3, '#a9794a', DUZ), -0.08, 0.168, 0.02), IZ.koy(IZ.kutu(0.17, 0.065, 0.32, '#5f7f58', DUZ), -0.34, 0.168, -0.01));
      for (const s of [-1, 1]) g.add(levhaX(arka - 0.002, 0.108, 0.138, s * 0.16 - 0.028, s * 0.16 + 0.028, -1, '#a01c16', STOP));
      g.add(levhaX(T.tavan[2] - 0.003, 0.3, 0.39, -0.12, 0.12, -1, CAM_RENK, KARANLIK));
    }
    if (taksi) {
      // Yanda damalı kuşak
      const d = [], n = oyuncu ? 26 : 7, x0 = 0.18, dx = 0.36 / n, h = oyuncu ? 0.0125 : 0.02;
      for (let i = 0; i < n; i++) d.push(dik(x0 - (i + 1) * dx, x0 - i * dx, 0.166 + (i % 2) * h, 0.166 + ((i % 2) + 1) * h));
      g.add(yanEtiket(I, d, KARA, DUZ, 0.0035));
      if (oyuncu) {
        g.add(IZ.koy(IZ.kutu(0.05, 0.008, 0.16, KARA, DUZ), -0.05, T.tavan[1] + 0.003, 0));
        g.add(IZ.koy(IZ.pahli(0.04, 0.042, 0.15, 0.008, '#f7e9b0', lamba('#ffd23a', 0.9)), -0.05, T.tavan[1] + 0.011, 0));
        for (const s of [1, -1]) { const y = yaziLevhasi('TAKSİ', 0.13, 0.034, '#ffcf2e', '#15171a'); y.material.emissiveIntensity = 0.35; y.position.set(-0.05 + s * 0.0212, T.tavan[1] + 0.033, 0); y.rotation.y = (s * Math.PI) / 2; camlar.push(y); }
      } else g.add(IZ.koy(IZ.kutu(0.045, 0.038, 0.14, '#f7e9b0', lamba('#ffd23a', 1.5)), -0.05, T.tavan[1], 0));
    }

    const eksenler = [[T.on, 1], [T.on, -1], [T.arka, 1], [T.arka, -1]];
    if (!oyuncu) {
      eksenler.forEach(([x, s]) => sadeTeker(g, x, s * (W - 0.004), r, 0.05));
      return bitir(g);
    }

    // ----- Oyuncu sürümü: saydam camlar, içi, sürücü, dönen tekerler, fren lambaları -----
    const koltukX = tip === 'minibus' ? 0.2 : T.kasa ? 0.24 : -0.01, taban = T.cam[2] - 0.075, IC = '#24272b', torpido = T.cam[0] - 0.005;
    g.add(IZ.koy(IZ.kutu(torpido - (T.kasa ? 0.14 : T.arkaCam[0]) , 0.02, W * 1.76, '#17191b', DUZ), (torpido + (T.kasa ? 0.14 : T.arkaCam[0])) / 2, taban - 0.02, 0));
    g.add(IZ.koy(IZ.pahli(0.05, 0.06, W * 1.7, 0.012, IC, DUZ), torpido - 0.012, taban + 0.004, 0));
    const koltuk = (x, z) => { g.add(IZ.koy(IZ.pahli(0.075, 0.03, 0.085, 0.01, IC, DUZ), x + 0.01, taban, z)); const s = IZ.pahli(0.024, 0.105, 0.085, 0.01, IC, DUZ); s.rotation.z = 0.22; g.add(IZ.koy(s, x - 0.036, taban + 0.01, z), IZ.koy(IZ.pahli(0.016, 0.026, 0.045, 0.006, IC, DUZ), x - 0.064, taban + 0.118, z)); };
    koltuk(koltukX, -0.085); koltuk(koltukX, 0.085);
    if (!T.kasa && tip !== 'minibus') { const s = IZ.pahli(0.026, 0.09, 0.32, 0.01, IC, DUZ); s.rotation.z = 0.25; g.add(IZ.koy(IZ.pahli(0.08, 0.03, 0.32, 0.01, IC, DUZ), koltukX - 0.17, taban, 0), IZ.koy(s, koltukX - 0.21, taban + 0.01, 0)); }
    // Sürücü (solda) ve direksiyon
    const sz = -0.085, sx = koltukX - 0.018, GOMLEK = '#5b7690', TEN = '#c89672';
    const govdesi = IZ.torna([[0.026, 0], [0.034, 0.03], [0.038, 0.062], [0.026, 0.08], [0.012, 0.086]], 12, GOMLEK, DUZ);
    govdesi.scale.z = 1.12;
    g.add(IZ.koy(govdesi, sx, taban + 0.022, sz), IZ.koy(IZ.kure(0.021, TEN, DUZ), sx + 0.006, taban + 0.126, sz), IZ.koy(IZ.kure(0.0222, '#2c231c', DUZ), sx + 0.0005, taban + 0.1305, sz));
    const dx0 = torpido - 0.055, dy0 = taban + 0.062, sim = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0035, 5, 16).rotateY(Math.PI / 2).rotateZ(-0.35), IZ.mat('#0f1012', DUZ));
    g.add(IZ.koy(sim, dx0, dy0, sz));
    for (const s of [-1, 1]) { const d = [(sx + dx0) / 2 + 0.005, taban + 0.052, sz + s * 0.046]; g.add(cubuk([sx, taban + 0.09, sz + s * 0.04], d, 0.0095, GOMLEK), cubuk(d, [dx0 - 0.002, dy0 + 0.01, sz + s * 0.027], 0.007, TEN)); }
    // Silecekler ve dikiz aynası
    for (const z of [-0.1, 0.03]) { const e = (t) => [T.kaput[0] + (T.tavan[0] - T.kaput[0]) * t + 0.008, T.kaput[1] + (T.tavan[1] - T.kaput[1]) * t + 0.008]; g.add(cubuk([...e(0.02), z], [...e(0.13), z + 0.11], 0.0022, '#0f1012')); }

    bitir(g);
    const camMat = new THREE.MeshStandardMaterial({ color: '#1b262c', roughness: 0.06, metalness: 0.3, transparent: true, opacity: 0.68, depthWrite: false });
    const cam = izgaraAgi(I, 'c', '', camMat);
    cam.castShadow = false;
    g.add(cam, ...camlar);
    // Fren lambaları stopların üstünde parlar
    const frenMat = new THREE.MeshStandardMaterial({ color: '#c8170c', roughness: 0.3, emissive: new THREE.Color('#ff1408'), emissiveIntensity: 1.7 });
    const fren = T.kasa ? new THREE.Group() : izgaraAgi(I, 's', '', frenMat, false, 0.0015);
    if (T.kasa) for (const s of [-1, 1]) fren.add(levhaX(-b - 0.0135, 0.108, 0.138, s * 0.16 - 0.028, s * 0.16 + 0.028, -1, '', frenMat));
    else fren.add(levhaX(T.arkaCam[0] - 0.004, T.arkaCam[1] + 0.012, T.arkaCam[1] + 0.018, -0.05, 0.05, -1, '', frenMat));
    fren.visible = false;
    g.add(fren);
    g.userData.fren = (acik) => { fren.visible = !!acik; };
    g.userData.teker = eksenler.map(([x, s]) => {
      const yon = new THREE.Group(), don = new THREE.Group();
      yon.position.set(x, r, s * (W - 0.029));
      don.add(ayrintiliTeker(r, 0.05, s));
      yon.add(don);
      g.add(yon);
      return { yon, don, on: x === T.on };
    });
    return g;
  }
  // Ekseni x boyunca kısa boru (egzoz)
  function yatayX(r, boy, renk, x, y, z) {
    const m = IZ.silindir(r, r, boy, 10, renk, BOYA);
    m.geometry.rotateZ(Math.PI / 2);
    return IZ.koy(m, x, y, z);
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
        L, dongu,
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

    const ARABA_SAYISI = 34;
    const hareketliler = [];
    // o: { hiz, durak: uçta bekleme, u, yon, yan: şerit kayması, ciftYon: dönmeden gidip gelir, donus: dönüş süresi, boy, dingil: yarı dingil aralığı }
    // vagonlar: [{ f, i, ofs, ters }]
    function hareketli(vagonlar, yol, o) {
      const h = Object.assign({ vagonlar, yol, hiz: 5, u: 0, yon: 1, yan: 0, durak: 0, bekle: 0, donus: 0.9, boy: 1, y: 0, olcek: 1, dingil: 0.3, v: 0 }, o);
      h.s = h.u * yol.L;
      h.cevrim = h.yon > 0 ? 0 : 1; // 0: eğri yönünde, 1: ters yönde (arada dönüyor)
      hareketliler.push(h);
      return h;
    }

    // ---------- Karayolu trafiği ----------
    // trafik: o an yolda olan araçlar. Alanları her karede yenilenir:
    //   { nesne: yeri ve yönü taşıyan boş nesne, tur, boy, en, x, z, aci: rotation.y, hiz, carp(vx, vz) }
    // engeller: oyunun eklediği { x, z, aci, boy, en } kayıtları; trafik bunların arkasında durur.
    const filoAraci = [], trafik = [], engeller = [];
    const KUTLE = { sedan: 1, taksi: 1, hatchback: 0.9, suv: 1.25, minibus: 1.6, kamyonet: 1.8, otobus: 4.5 };
    function trafigeEkle(h, tur, en) {
      h.arac = { nesne: new THREE.Object3D(), tur, boy: h.boy, en, x: 0, z: 0, aci: 0, hiz: 0, carp: (vx, vz) => savur(h, vx, vz) };
      h.kutle = KUTLE[tur];
      h.sapma = { x: 0, z: 0, aci: 0 }; // şeride dönerken eriyen fark
      h.sabir = 0;
      filoAraci.push(h);
    }
    // Aynı şeritte başka aracın üstüne düşmeyen bir başlangıç yeri arar
    function yerBul(h, digerleri) {
      const bos = (s) => digerleri.every((d) => d === h || d.yol !== h.yol || d.yon !== h.yon || Math.abs(d.s - s) > (d.boy + h.boy) / 2 + 0.5);
      for (let i = 0; i < 24 && !bos(h.s); i++) h.s = (h.s + h.yol.L * 0.381966) % h.yol.L;
    }
    // Çarpma: hız, taşıtın kütlesine bölünerek aktarılır; araç kayar, döner, durur ve şeridine sürerek döner
    function savur(h, vx, vz) {
      const a = h.arac, yeni = !h.savrul, k = h.savrul || (h.savrul = { x: a.x, z: a.z, aci: a.aci, vx: Math.cos(a.aci) * a.hiz * 0.6, vz: -Math.sin(a.aci) * a.hiz * 0.6, w: 0 });
      const dx = vx / h.kutle, dz = vz / h.kutle, yanal = dx * Math.sin(k.aci) + dz * Math.cos(k.aci);
      k.vx += dx; k.vz += dz;
      const v = Math.hypot(k.vx, k.vz);
      if (v > 9) { k.vx *= 9 / v; k.vz *= 9 / v; }
      // Yandan gelen darbe çok, arkadan gelen az döndürür
      k.w = THREE.MathUtils.clamp(k.w + (yanal * 1.5 + (dx * Math.cos(k.aci) - dz * Math.sin(k.aci)) * 0.35) * (rnd() < 0.5 ? -1 : 1), -9, 9);
      k.sallanti = Math.min(1, (yeni ? 0 : k.sallanti) + v * 0.12);
      k.kalan = 1.2 + rnd() * 1.2; // durduktan sonra toparlanma süresi
      k.surus = 0;
    }
    const uzunluk = (k, b) => { // eğik duran aracın h yönüne dik ve koşut yarı ölçüsü
      const c = Math.abs(Math.cos(k.aci - b)), n = Math.abs(Math.sin(k.aci - b));
      return [(k.boy * c + k.en * n) / 2, (k.boy * n + k.en * c) / 2];
    };
    // Önündeki en yakın engele göre izin verilen hız
    function onuneBak(h, dt) {
      const a = h.arac, c = Math.cos(a.aci), n = Math.sin(a.aci);
      let sinir = h.hiz, capraz = false;
      const bak = (d, digerYol) => {
        const dx = d.x - a.x, dz = d.z - a.z;
        if (dx * dx + dz * dz > 20) return;
        const ileri = dx * c - dz * n, [yb, ye] = uzunluk(d, a.aci), ara = ileri - yb - a.boy / 2;
        if (ileri <= 0 || Math.abs(dx * n + dz * c) > ye + a.en / 2 + 0.05 || ara < -a.boy * 0.7) return;
        const v = Math.sqrt(Math.max(0, 12 * (ara - 0.28)));
        if (v < sinir) { sinir = v; if (digerYol) capraz = true; }
      };
      filoAraci.forEach((d) => {
        if (d === h || !d.acik) return;
        if (d.savrul || d.yol !== h.yol) { if (d.savrul || h.sabir < 4) bak(d.arac, !d.savrul); return; }
        const ucta = h.yol.L - Math.abs(d.s - (h.yon > 0 ? 0 : h.yol.L)) < 0.02; // yolun ucunda dönüyor
        if (d.yon !== h.yon && !(d.bekle > 0 && ucta)) return;
        const ara = (d.s - h.s) * h.yon - (d.boy + h.boy) / 2;
        if (ara > -(d.boy + h.boy) / 2 && (d.s !== h.s || d.sira < h.sira)) sinir = Math.min(sinir, Math.sqrt(Math.max(0, 12 * (ara - 0.28))));
      });
      engeller.forEach((e) => bak(e, false));
      // Kavşakta karşılıklı kilitlenen araçlardan biri bir süre sonra geçer
      h.sabir = capraz && h.v < 0.1 ? h.sabir + dt * (0.8 + (h.sira % 5) * 0.12) : h.sabir > 4 ? (h.sabir + dt > 6 ? 0 : h.sabir + dt) : 0;
      return sinir;
    }
    // Savrulan aracın bir adımı; araç şeridine oturunca biter
    function savrulmaAdimi(h, dt) {
      const k = h.savrul, c = Math.cos(k.aci), n = Math.sin(k.aci);
      k.sallanti *= Math.exp(-dt * 2.5);
      if (!k.surus) {
        // Lastikler yana sürtünür, boyuna daha kolay kayar
        let ileri = k.vx * c - k.vz * n, yanal = k.vx * n + k.vz * c;
        const azalt = (v, m) => Math.sign(v) * Math.max(0, Math.abs(v) - m * dt);
        ileri = azalt(ileri, 5); yanal = azalt(yanal, 8.5);
        k.vx = ileri * c + yanal * n; k.vz = -ileri * n + yanal * c;
        k.w = azalt(k.w * Math.exp(-dt * 1.2), 5);
        const x = k.x + k.vx * dt, z = k.z + k.vz * dt, disari = B.caddeyeUzaklik(x, -z);
        if (disari > (h.korkuluklu ? -0.2 : 0.35) && disari > B.caddeyeUzaklik(k.x, -k.z)) { k.vx *= -0.25; k.vz *= -0.25; k.w *= 0.5; } // korkuluğu ya da kaldırımı aşıp binaya girmez
        else { k.x = x; k.z = z; }
        k.aci += k.w * dt;
        const v = Math.hypot(k.vx, k.vz);
        // Zincirleme: kayan araç çarptığını da iter
        if (v > 0.8) filoAraci.forEach((d) => {
          if (d === h || !d.acik) return;
          const dx = d.arac.x - k.x, dz = d.arac.z - k.z, [yb, ye] = uzunluk(d.arac, k.aci), f = dx * c - dz * n, l = dx * n + dz * c;
          if (Math.abs(f) > yb + h.boy / 2 || Math.abs(l) > ye + h.arac.en / 2 || k.vx * dx + k.vz * dz <= 0) return;
          const o = h.kutle / (h.kutle + d.kutle);
          savur(d, k.vx * h.kutle * 0.75 * (1 - o) * 2, k.vz * h.kutle * 0.75 * (1 - o) * 2);
          k.vx *= o * 0.6; k.vz *= o * 0.6;
        });
        h.v = v;
        if (v < 0.05 && Math.abs(k.w) < 0.05 && (k.kalan -= dt) <= 0) { k.surus = 0.001; k.takili = 0; h.s = enYakinS(h.yol, k.x, k.z, h.s); }
        return;
      }
      // Şeridin biraz ilerisine doğru direksiyon kırarak döner
      k.surus += dt;
      const L = h.yol.L;
      h.s = enYakinS(h.yol, k.x, k.z, h.s);
      seritYeri(h, Math.min(L, Math.max(0, h.s + h.yon * 1.3)), q1);
      seritYeri(h, h.s, q2);
      const fark = (a) => Math.atan2(Math.sin(a), Math.cos(a)), hedef = fark(Math.atan2(-(q1.z - k.z), q1.x - k.x) - k.aci);
      const uzak = Math.hypot(q2.x - k.x, q2.z - k.z), aciFark = fark(q2.aci - k.aci);
      const izin = Math.min(1.8, onuneBak(h, dt));
      h.v += THREE.MathUtils.clamp(izin - h.v, -10 * dt, 2.5 * dt);
      k.aci += THREE.MathUtils.clamp(hedef, -1, 1) * Math.min(1, h.v) * 2.6 * dt;
      k.x += Math.cos(k.aci) * h.v * dt;
      k.z -= Math.sin(k.aci) * h.v * dt;
      k.takili = h.v < 0.05 ? k.takili + dt : 0; // karşılıklı bekleyen araçlar kilitlenmesin
      if ((uzak < 0.12 && Math.abs(aciFark) < 0.2) || k.surus > 6 || k.takili > 1) {
        h.sapma = { x: k.x - q2.x, z: k.z - q2.z, aci: -aciFark };
        h.cevrim = h.yon > 0 ? 0 : 1;
        h.bekle = 0;
        h.savrul = null;
      }
    }
    // Yolun (x, z)'ye en yakın noktası; önceki yerin çevresinde arar
    function enYakinS(yol, x, z, s0) {
      let en = Infinity, s = s0;
      for (let a = Math.max(0, s0 - 6); a <= Math.min(yol.L, s0 + 6); a += 0.2) {
        yol.sor(a, p1);
        const u = (p1.x - x) * (p1.x - x) + (p1.z - z) * (p1.z - z);
        if (u < en) { en = u; s = a; }
      }
      return s;
    }
    // h'nin şeridinde s uzunluğundaki yer ve yön
    function seritYeri(h, s, c) {
      h.yol.sor(s + h.dingil, p1);
      h.yol.sor(s - h.dingil, p2);
      c.aci = Math.atan2(p2.z - p1.z, p1.x - p2.x) + (h.yon > 0 ? 0 : Math.PI);
      c.x = (p1.x + p2.x) / 2 + Math.sin(c.aci) * h.yan;
      c.z = (p1.z + p2.z) / 2 + Math.cos(c.aci) * h.yan;
    }
    const q1 = {}, q2 = {}, p1 = new THREE.Vector3(), p2 = new THREE.Vector3();
    // 0..2 arası trafik yoğunluğu (1: haritanın olağan hali); trafik dizisini yerinde yeniler
    let otobusSayisi = 0;
    function trafikYogunluk(k) {
      const n = Math.round(Math.min(2, Math.max(0, k)) * ARABA_SAYISI), m = Math.round(Math.min(1, k) * otobusSayisi);
      filolar.forEach((f) => { if (f.trafik) f.sayi = 0; });
      trafik.length = 0;
      filoAraci.forEach((h, i) => {
        const acik = i < otobusSayisi ? i < m : i - otobusSayisi < n;
        if (acik && !h.acik) { h.savrul = null; h.v = 0; h.sabir = 0; yerBul(h, filoAraci.filter((d) => d.acik)); }
        h.acik = acik;
        if (!acik) return;
        trafik.push(h.arac);
        h.vagonlar.forEach((g) => { g.f.sayi = g.i + 1; });
      });
      filolar.forEach((f) => f.aglar.forEach((a) => { a.count = f.sayi; }));
    }

    // Vapurlar: Konak-Karşıyaka ve Pasaport-Bostanlı
    const iskeleNoktasi = (id, uzak) => { const k = COG.konum[id], n = COG.yon[id]; return [k[0] + n[0] * uzak, k[1] + n[1] * uzak]; };
    const vapurYolu = (a, ua, b, ub) => tablo(a + b, () => {
      const p = iskeleNoktasi(a, ua), q = iskeleNoktasi(b, ub), ara = (t) => D(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0);
      return new THREE.CatmullRomCurve3([ara(0), ara(1 / 3), ara(2 / 3), ara(1)]);
    });
    const VAPUR = { vapur: true, hiz: 4.5, durak: 4, donus: 4, salinim: 1, boy: 5.4, dingil: 1.6, y: -0.75 };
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
    const izban = katarFilosu(tren(), 8), metro = katarFilosu(tren({ metro: true }), 4);
    (COG.yollar.tren || []).slice(0, 8).forEach((z, i) => hareketli(izban(), rayYolu(z, 0.13), Object.assign({ hiz: 6, durak: 4, u: i % 2 ? 0.7 : 0.15, yon: i % 2 ? -1 : 1 }, TREN)));
    (COG.yollar.metro || []).slice(0, 4).forEach((z, i) => hareketli(metro(), rayYolu(z, 0.12), Object.assign({ hiz: 6.5, durak: 3, u: i ? 0.6 : 0.2, yon: i ? -1 : 1 }, TREN)));

    // Otobüsler ve şehir içi trafik: ana yollarda gidip gelir
    // Yol verisinde yer yer geriye kıvrılan kısa kancalar var; araçlar bunların dışındaki en uzun parçada gider, köşeleri yuvarlayarak döner
    function aracYolu(z) {
      const uzak = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), seyrek = z.filter((p, i) => !i || i === z.length - 1 || uzak(p, z[i - 1]) > 0.05), n = [];
      seyrek.forEach((p, i) => { if (!n.length || uzak(p, n[n.length - 1]) > 1.1) n.push(p); else if (i === seyrek.length - 1 && n.length > 1) n[n.length - 1] = p; });
      const parca = [[n[0]]];
      for (let i = 1; i < n.length; i++) {
        parca[parca.length - 1].push(n[i]);
        if (i === n.length - 1) break;
        const a = Math.atan2(n[i][1] - n[i - 1][1], n[i][0] - n[i - 1][0]), b = Math.atan2(n[i + 1][1] - n[i][1], n[i + 1][0] - n[i][0]);
        if (Math.cos(b - a) < -0.1) parca.push([n[i]]);
      }
      const boy = (q) => q.reduce((t, p, i) => t + (i ? uzak(p, q[i - 1]) : 0), 0);
      let y = parca.sort((a, b) => boy(b) - boy(a))[0];
      for (let tur = 0; tur < 2; tur++) y = y.flatMap((p, i) => {
        if (!i || i === y.length - 1) return [p];
        return [y[i - 1], y[i + 1]].map((q) => { const L = uzak(p, q), t = Math.min(0.3, 0.8 / L); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; });
      });
      return y;
    }
    const yolKur = (z) => tablo(z, () => new THREE.CatmullRomCurve3(aracYolu(z).map((p) => D(p[0], p[1], 0.075)), false, 'catmullrom', 0.12));
    const caddeler = (COG.yollar.cadde || []).slice(0, 14).map(yolKur), otoyollar = (COG.yollar.otoyol || []).slice(0, 12).map(yolKur);
    const trafikFilosu = (model, adet) => { const f = filo(model, adet); f.trafik = true; return f; };
    const soloF = trafikFilosu(otobus().userData.moduller[0], 5), koruklu = otobus({ koruklu: true }).userData;
    const korukluF = koruklu.moduller.map((m) => trafikFilosu(m, 3));
    [[0, 0.1, 1], [0, 0.6, -1], [1, 0.2, 1], [1, 0.75, -1], [2, 0.4, 1], [3, 0.5, -1], [4, 0.3, 1], [5, 0.6, -1]].forEach(([h, u, yon], i) => {
      if (!caddeler[h]) return;
      const uzun = i % 3 === 0;
      const v = uzun ? korukluF.map((f, k) => Object.assign(yeni(f), { ofs: (0.5 - k) * koruklu.aralik })) : [yeni(soloF)];
      trafigeEkle(hareketli(v, caddeler[h], { hiz: 4.2, durak: 2.5, donus: 1.6, yan: 0.29, u, yon, boy: uzun ? 2.8 : 1.9, dingil: uzun ? 0.36 : 0.46 }), 'otobus', 0.5);
    });
    otobusSayisi = filoAraci.length;
    // Türkiye yollarındaki gibi çoğu beyaz, gri ve siyah
    const ARABA_RENK = ['#eceae6', '#9da2a6', '#eceae6', '#17191c', '#5a6067', '#eceae6', '#b9bcbd', '#24354a', '#eceae6', '#43484e', '#17191c', '#7a1f22', '#c4c6c5', '#eceae6', '#8d8474'];
    const TIPLER = ['sedan', 'hatchback', 'suv', 'sedan', 'taksi', 'hatchback', 'kamyonet', 'minibus', 'suv', 'hatchback', 'sedan'];
    // İlk yarısı olağan trafik, ikinci yarısı yalnız yoğun trafikte çıkar ve daha çok yola dağılır
    const olaganYollar = otoyollar.slice(0, 6).concat(caddeler.slice(0, 5)), butunYollar = otoyollar.concat(caddeler);
    const arabaTipi = Array.from({ length: ARABA_SAYISI * 2 }, (_, i) => TIPLER[(i * 4 + Math.floor(i / 11) * 3) % TIPLER.length]), arabaF = {};
    arabaTipi.forEach((t) => { if (!arabaF[t]) arabaF[t] = trafikFilosu(araba(t, '#ffffff'), arabaTipi.filter((q) => q === t).length); });
    if (butunYollar.length) arabaTipi.forEach((tip, i) => {
      const yol = i < ARABA_SAYISI ? olaganYollar[i % olaganYollar.length] : butunYollar[(i * 5) % butunYollar.length], olcu = ARABA_OLCU[tip];
      const renk = tip === 'taksi' ? TAKSI_SARI : tip === 'minibus' || tip === 'kamyonet' ? '#eceae6' : ARABA_RENK[(i * 7) % ARABA_RENK.length];
      trafigeEkle(hareketli([yeni(arabaF[tip], renk)], yol, { hiz: 4.8 + rnd() * 2.5, durak: 0.5, yan: otoyollar.includes(yol) ? 0.42 : 0.3, korkuluklu: otoyollar.includes(yol), u: rnd(), yon: i % 2 ? 1 : -1, boy: olcu.boy }), tip, olcu.en);
    });
    filoAraci.forEach((h, i) => { h.sira = i; });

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
    trafikYogunluk(1); // örnek sayılarını da yazar

    const tasiyici = new THREE.Object3D();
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
      if (h.arac) v = h.v = Math.min(v, onuneBak(h, dt), h.v + 5 * dt);
      h.s = Math.min(L - pay, Math.max(pay, h.s + h.yon * v * dt));
      if (h.yon > 0 ? h.s >= L - pay - 0.01 : h.s <= pay + 0.01) {
        // Karşı şeridin başı doluysa dönmeden bekler
        if (h.arac && filoAraci.some((d) => d !== h && d.acik && d.yol === h.yol && d.yon !== h.yon && Math.abs(d.s - h.s) < (d.boy + h.boy) / 2 + 0.2)) { h.v = 0; return 0; }
        h.yon = -h.yon;
        h.bekle = h.ciftYon ? h.durak : Math.max(h.durak, h.donus);
      }
      return v;
    }
    function yerlestir(h, no, t, v, dt) {
      const donuyor = !h.ciftYon && h.cevrim > 0 && h.cevrim < 1, cevrim = h.ciftYon ? 0 : h.cevrim * h.cevrim * (3 - 2 * h.cevrim) * Math.PI, sira = !h.ciftYon && h.cevrim > 0.5 ? -1 : 1;
      const k = h.savrul, e = h.sapma;
      if (e) { const m = Math.exp(-dt * 2.2); e.x *= m; e.z *= m; e.aci *= m; }
      h.vagonlar.forEach((g) => {
        // İki dingilin yol üstündeki yerinden vagonun yeri ve yönü bulunur; yerinde dönerken ve savrulurken vagonlar birlikte döner
        const ofs = g.ofs || 0, s = h.s + (donuyor || k ? 0 : ofs * sira), ileri = donuyor || k ? ofs : 0, o = tasiyici;
        h.yol.sor(s + h.dingil, p1);
        h.yol.sor(s - h.dingil, p2);
        const aci = k ? k.aci : Math.atan2(p2.z - p1.z, p1.x - p2.x) + cevrim + (e ? e.aci : 0), c = Math.cos(aci), n = Math.sin(aci);
        if (k) o.position.set(k.x + c * ileri, (p1.y + p2.y) / 2 + h.y, k.z - n * ileri);
        else o.position.set((p1.x + p2.x) / 2 + n * h.yan + c * ileri + (e ? e.x : 0), (p1.y + p2.y) / 2 + h.y, (p1.z + p2.z) / 2 + c * h.yan - n * ileri + (e ? e.z : 0));
        o.rotation.set(0, aci + (g.ters ? Math.PI : 0), 0);
        if (k) { o.rotation.x = Math.sin(t * 17) * 0.09 * k.sallanti; o.rotation.z = Math.sin(t * 13) * 0.05 * k.sallanti; } // darbeyle yaylanır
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
      if (!h.arac) return;
      // Dışa açılan kayıt: aracın ortası (körüklüde iki vagonun arası)
      const a = h.arac, o = tasiyici;
      a.aci = o.rotation.y;
      a.hiz = v;
      if (k) { a.x = k.x; a.z = k.z; }
      else if (h.vagonlar.length > 1 && !donuyor) { seritYeri(h, h.s, q1); a.x = q1.x; a.z = q1.z; a.aci = q1.aci; }
      else if (h.vagonlar.length > 1) { const u = h.vagonlar[h.vagonlar.length - 1].ofs; a.x = o.position.x - Math.cos(a.aci) * u; a.z = o.position.z + Math.sin(a.aci) * u; }
      else { a.x = o.position.x; a.z = o.position.z; }
      a.nesne.position.set(a.x, o.position.y, a.z);
      a.nesne.rotation.y = a.aci;
    }
    filoAraci.forEach((h, i) => yerlestir(h, i, 0, 0, 0)); // kayıtlar ilk kareden önce de doğru olsun

    return {
      trafik, engeller, trafikYogunluk,
      vapurlar: () => hareketliler.filter((h) => h.vapur).map((h) => { const p = h.yol.sor(h.s, new THREE.Vector3()) || p1; return { x: p.x, z: p.z }; }), // kartpostal ve açılış için
      guncelle: function (dt, t, isik) {
        hareketliler.forEach((h, i) => {
          if (h.arac && !h.acik) return;
          if (h.savrul) savrulmaAdimi(h, dt);
          yerlestir(h, i, t, h.savrul ? h.v : ilerle(h, dt), dt);
        });
        filolar.forEach((f) => { f.ortak.needsUpdate = true; });
        izMat.uniforms.t.value = t;
        izMat.uniforms.gunduz.value = 1 - isik;
        martiGuncelle(t);
      }
    };
  };
})();
