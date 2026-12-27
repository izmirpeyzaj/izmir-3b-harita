// İlgi alanı kataloğundaki yerler (js/mekanlar.js) için türe göre üretilen minyatür modeller.
// Her tür kendi kütle dilini kullanır; aynı türden yerler sıra numarası (kütle, çatı, ana renk) ve
// kimlikten türeyen tohumla (küçük ayrıntılar) birbirinden ayrılır. Tanınmış yerler `veri.id` ile özelleşir.
// Taban yaklaşık 6x6 birimdir. Yerel eksenler: +z ön cephe (sokak), -z arka.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  const koy = IZ.koy, P = IZ.parca;

  // ---------- Tohumlu rastgele ve sıra ----------
  function tohum(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
  }
  const sec = (r, dizi) => dizi[Math.floor(r() * dizi.length)];
  // Yerin kendi türü içindeki sırası: aynı türden komşular farklı kütle ve renk alsın
  function sira(v) {
    const i = (IZ.YERLER || []).filter((y) => y.tur === v.tur).findIndex((y) => y.id === v.id);
    return i < 0 ? 0 : i;
  }
  const don = (dizi, i) => dizi[i % dizi.length];

  // ---------- Renkler ve paylaşılan ışıklı malzemeler ----------
  // Güneşte solmuş sıva, ağarmış kiremit, boyası matlaşmış doğrama tonları
  const AHSAP = '#85694c', KOYU_AHSAP = '#54402f', CELIK = '#74797c', KOYU = '#3b3e41', BEYAZ = '#eae4d7', SU = '#5b8796', TASR = '#c8b995';
  const SIVA = ['#e0d3b6', '#d2b795', '#cdbb90', '#e3dccd', '#c3a18a', '#bcc4bc', '#d6c595', '#c0b0ac', '#b3bcc1'];
  const CATI = ['#a65f48', '#b27258', '#97604a', '#a87a60'];
  const PANJUR = ['#56705f', '#5c7486', '#75553f', '#6f7f80', '#7c504a'];
  const TENTE = ['#94493d', '#587a70', '#b8965a', '#53697f', '#875f6f', '#6c7c58', '#8c8374', '#a8714f'];
  const KISI = ['#4d5f75', '#8a4a42', '#a88e5c', '#55706a', '#6b6278', '#d9d4c8', '#3a3f45', '#8c6f62'];
  const CICEK = ['#a8463c', '#c9a352', '#a8587c', '#e6e0d2', '#77679a'];
  const YAPRAK = ['#66784a', '#586c42', '#76855a', '#828a5e'];
  const ARABA = ['#7d2f2b', '#dcdcd8', '#33373b', '#3f5a78', '#8b9095', '#b8b4aa'];
  const DUZ = { doku: 'duz' }, AHSAP_O = { doku: 'ahsap' }, TAS = { doku: 'tas' }, BETON = { doku: 'beton' }, METAL = { doku: 'metal' };
  // Doku verilmeyen küçük parçalar boyalı düz yüzeydir
  const yuzey = (renk, o) => o || (renk === AHSAP || renk === KOYU_AHSAP ? AHSAP_O : DUZ);

  // Tüm katalog yalnızca bu ışıklı malzemeleri paylaşır; bir model en çok üçünü kullanır.
  const CAM = ['#2f3f4a', { isik: '#ffc66c', guc: 0.6 }];
  const VITRIN = ['#5f7680', { isik: '#ffd08a', guc: 0.4, puruz: 0.3 }];
  const AMPUL = ['#fff3c4', { isik: '#ffdf8a', guc: 1.6 }];
  const NEON = [['#ff4fa3', { isik: '#ff4fa3', guc: 0.75 }], ['#4fd2ff', { isik: '#4fd2ff', guc: 0.7 }], ['#b7ff4f', { isik: '#b7ff4f', guc: 0.6 }]];

  // ---------- Kısa yerleştiriciler ----------
  function blok(g, x, y, z, w, h, d, renk, o, ry) { const m = koy(IZ.kutu(w, h, d, renk, yuzey(renk, o)), x, y, z, ry); g.add(m); return m; }
  function kutle(g, x, y, z, w, h, d, renk, o, ry) { const m = koy(IZ.pahli(w, h, d, 0.035, renk, yuzey(renk, o)), x, y, z, ry); g.add(m); return m; }
  function direk(g, x, y, z, r, h, renk, kenar, o) { const m = koy(IZ.silindir(r, r, h, kenar || 5, renk, yuzey(renk, o)), x, y, z); g.add(m); return m; }
  function isikli(g, x, y, z, w, h, d, malzeme, ry) { return blok(g, x, y, z, w, h, d, malzeme[0], malzeme[1], ry); }
  function kubbe(g, x, y, z, r, h, renk, o, kenar) {
    const p = [];
    for (let i = 0; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; p.push([Math.max(0.001, Math.cos(a) * r), Math.sin(a) * h]); }
    const m = koy(IZ.torna(p, kenar || 14, renk, o || { doku: 'kursun' }), x, y, z);
    g.add(m);
    return m;
  }
  function ag(geo, renk, o) {
    const m = new THREE.Mesh(geo, IZ.mat(renk, o));
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  // Birkaç üçgenlik küçük topak (ampul, çiçek, meyve, çalı)
  function top(g, x, y, z, s, renk, o) { const m = koy(ag(new THREE.OctahedronGeometry(s, 0), renk, yuzey(renk, o)), x, y, z); g.add(m); return m; }
  function cali(g, x, y, z, s, renk) {
    const m = koy(ag(new THREE.IcosahedronGeometry(s, 0), renk || '#61754a', { doku: 'yaprak' }), x, y + s * 0.6, z, x * 3 + z);
    m.scale.y = 0.85;
    g.add(m);
    return m;
  }
  // Yatık silindir; eksen 'x' ya da 'z', konum merkezdir
  function yatik(g, x, y, z, r, uz, eksen, renk, kenar, o) {
    const m = IZ.silindir(r, r, uz, kenar || 8, renk, yuzey(renk, o));
    m.geometry.translate(0, -uz / 2, 0);
    m.rotation[eksen === 'x' ? 'z' : 'x'] = Math.PI / 2;
    g.add(koy(m, x, y, z));
    return m;
  }
  // Yuvarlak kemerli dolu levha (pencere, kapı, niş); orijin taban merkezinde, yüzü +z
  function kemerLevha(g, x, y, z, w, h, d, renk, o, ry) {
    const s = new THREE.Shape(), k = w / 2;
    s.moveTo(-k, 0); s.lineTo(k, 0); s.lineTo(k, h - k);
    s.absarc(0, h - k, k, 0, Math.PI, false);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 4 });
    geo.translate(0, 0, -d / 2);
    const m = koy(ag(geo, renk, o), x, y, z, ry);
    g.add(m);
    return m;
  }
  // Yay kesitli tonoz çatı: açıklık x, uzunluk z
  function tonozCati(g, x, y, z, w, h, d, renk, o, ry) {
    const s = new THREE.Shape();
    s.absellipse(0, 0, w / 2, h, 0, Math.PI, false, 0);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 });
    geo.translate(0, 0, -d / 2);
    const m = koy(ag(geo, renk, o), x, y, z, ry);
    g.add(m);
    return m;
  }
  // Mahyalı kırma çatı (saçağıyla)
  function kirmaCati(g, x, y, z, w, h, d, renk) {
    const X = w / 2, Z = d / 2, mx = Math.max(0, X - Z), mz = Math.max(0, Z - X);
    const a = [-X, 0, Z], b = [X, 0, Z], c = [X, 0, -Z], e = [-X, 0, -Z], m1 = [-mx, h, mz], m2 = [mx, h, -mz];
    const yuz = mx > 0 ? [a, b, m2, a, m2, m1, c, e, m1, c, m1, m2, b, c, m2, e, a, m1]
      : [a, b, m1, c, e, m2, b, c, m2, b, m2, m1, e, a, m1, e, m1, m2];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(yuz.flat()), 3));
    geo.computeVertexNormals();
    g.add(koy(ag(geo, renk, { doku: 'kiremit' }), x, y + 0.07, z));
    blok(g, x, y, z, w, 0.07, d, '#b9ae9a');
    if (mx > mz) blok(g, x, y + h + 0.045, z, mx * 2 + 0.1, 0.05, 0.1, renk); else if (mz) blok(g, x, y + h + 0.045, z, 0.1, 0.05, mz * 2 + 0.1, renk);
  }
  function besik(g, x, y, z, w, h, d, renk, ry, o) {
    g.add(koy(IZ.besikCati(w, h, d, renk, o || { doku: 'kiremit' }), x, y, z, ry));
  }

  // ---------- Ortak ayrıntılar ----------
  // Bordürlü taban
  function zemin(g, w, d, renk, doku, z) {
    blok(g, 0, 0, z || 0, w, 0.07, d, '#b9b0a0', { doku: 'beton' });
    blok(g, 0, 0.02, z || 0, w - 0.16, 0.08, d - 0.16, renk || '#c4bba8', { doku: doku || 'parke' });
  }
  function serit(g, x, z, w, d, renk, doku, y, ry) { return blok(g, x, y || 0.1, z, w, 0.03, d, renk, { doku: doku || 'duz' }, ry); }
  function insan(g, x, z, r, y) { P.kisi(g, x, y || 0.1, z, sec(r, KISI)); }
  function kalabalik(g, r, n, x, z, w, d, y) { for (let i = 0; i < n; i++) insan(g, x + (r() - 0.5) * w, z + (r() - 0.5) * d, r, y); }
  function saksi(g, x, z, renk, y) {
    g.add(koy(IZ.silindir(0.17, 0.12, 0.26, 6, '#a0654b'), x, y || 0.1, z));
    cali(g, x, (y || 0.1) + 0.24, z, 0.2, '#61754a');
    top(g, x + 0.08, (y || 0.1) + 0.52, z + 0.06, 0.07, renk || '#9a463b');
    top(g, x - 0.1, (y || 0.1) + 0.45, z + 0.1, 0.07, renk || '#9a463b');
  }
  function tarh(g, r, x, z, w, d, n, renkler) {
    blok(g, x, 0.1, z, w, 0.1, d, '#66764a', { doku: 'cim' });
    for (let i = 0; i < n; i++) top(g, x + (r() - 0.5) * (w - 0.12), 0.25, z + (r() - 0.5) * (d - 0.12), 0.07 + r() * 0.03, sec(r, renkler || CICEK));
  }
  function sandalye(g, x, z, ry, renk, y) {
    const s = new THREE.Group();
    blok(s, 0, 0.13, 0, 0.2, 0.05, 0.2, renk);
    blok(s, 0, 0, -0.09, 0.2, 0.36, 0.03, renk);
    g.add(koy(s, x, y || 0.1, z, ry));
  }
  // Örtülü masa ve iki sandalye; golgelik verilirse şemsiyeli
  function masa(g, x, z, r, o) {
    o = o || {};
    const y = o.y || 0.1, sr = o.sandalye || AHSAP, a = o.aci || 0, dx = Math.cos(a) * 0.38, dz = Math.sin(a) * 0.38;
    if (o.golgelik) P.semsiye(g, x, y, z, o.golgelik);
    else {
      direk(g, x, y, z, 0.035, 0.32, KOYU, 4);
      if (o.kare) { blok(g, x, y + 0.3, z, 0.42, 0.05, 0.42, o.ortu || BEYAZ, null, a); blok(g, x, y + 0.355, z, 0.2, 0.02, 0.43, o.serit || '#9a463b', null, a); } else direk(g, x, y + 0.31, z, 0.24, 0.05, o.ortu || BEYAZ, 8);
      blok(g, x + 0.06, y + 0.37, z, 0.05, 0.12, 0.05, o.sise || '#c3cfcc');
    }
    sandalye(g, x + dx, z + dz, -a - Math.PI / 2, sr, y);
    sandalye(g, x - dx, z - dz, -a + Math.PI / 2, sr, y);
    if (r() < (o.dolu || 0.4)) insan(g, x + dx, z + dz, r, y + 0.16);
  }
  // Çizgili, saçaklı tente (+z'ye uzanır)
  function tente(g, x, y, z, w, renk, cikinti, ry) {
    const t = new THREE.Group(), c = cikinti || 0.75, n = Math.max(3, Math.min(9, Math.round(w / 0.36))), a = w / n;
    for (let i = 0; i < n; i++) {
      const rk = i % 2 ? BEYAZ : renk, p = IZ.kutu(a, 0.04, c / Math.cos(0.38), rk, { doku: 'duz' });
      p.rotation.x = 0.38;
      t.add(koy(p, -w / 2 + (i + 0.5) * a, -c * 0.2, c / 2));
      blok(t, -w / 2 + (i + 0.5) * a, -c * 0.4 - 0.13, c, a, 0.15, 0.03, rk, { doku: 'duz' });
    }
    g.add(koy(t, x, y, z, ry));
  }
  // Dikdörtgen ya da kemerli kontur; taban ortası orijinde
  function kontur(w, h, kemerli, s) {
    const k = w / 2, n = [[-k, 0], [k, 0]];
    if (!kemerli) return n.concat([[k, h], [-k, h]]);
    for (let i = 0; i <= s; i++) { const a = (i / s) * Math.PI; n.push([Math.cos(a) * k, h - k + Math.sin(a) * k]); }
    return n;
  }
  // Ortası boş çerçeve (söve, doğrama): ön yüz, iç ve dış yanaklar; arkası duvara dayanır
  function halka(dis, ic, d, renk, o) {
    const k = [], n = dis.length;
    const dort = (a, b, c, e) => k.push(...a, ...b, ...c, ...a, ...c, ...e);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = dis[i], B = dis[j], C = ic[j], D = ic[i];
      dort([...A, d], [...B, d], [...C, d], [...D, d]);
      dort([...D, d], [...C, d], [...C, 0], [...D, 0]);
      dort([...B, d], [...A, d], [...A, 0], [...B, 0]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(k), 3));
    geo.computeVertexNormals();
    return ag(geo, renk, o || DUZ);
  }
  const dilim = (w) => (w < 0.4 ? 4 : 6);
  const cerceve = (w, h, t, d, renk, kemerli, o) => halka(kontur(w + 2 * t, h + 2 * t, kemerli, dilim(w)).map(([x, y]) => [x, y - t]), kontur(w, h, kemerli, dilim(w)), d, renk, o);
  function levha(w, h, malzeme, kemerli) {
    if (!kemerli) { const p = new THREE.PlaneGeometry(w, h); p.translate(0, h / 2, 0); return ag(p, malzeme[0], malzeme[1]); }
    return ag(new THREE.ShapeGeometry(new THREE.Shape(kontur(w, h, true, dilim(w)).map(([x, y]) => new THREE.Vector2(x, y)))), malzeme[0], malzeme[1]);
  }
  // Sövesinin içine gömülü pencere; ry duvarın baktığı yön.
  // o: { cerceve, dograma, panjur, denizlik, kemerli, sade, malzeme }
  function pencere(g, x, y, z, w, h, ry, o) {
    o = o || {};
    const p = new THREE.Group(), c = o.cerceve || BEYAZ, dg = o.dograma || '#ded8ca';
    p.add(cerceve(w, h, 0.055, 0.1, c, o.kemerli));
    const cam = levha(w, h, o.malzeme || CAM, o.kemerli);
    cam.position.z = 0.022;
    p.add(cam);
    if (!o.sade) { const ic = cerceve(w - 0.05, h - 0.05, 0.026, 0.05, dg, o.kemerli); ic.position.y = 0.025; p.add(ic); }
    if (!o.yalin) blok(p, 0, 0.01, 0.035, 0.028, h - 0.03, 0.04, dg);
    if (!o.sade && h > 0.4) blok(p, 0, h * 0.62, 0.035, w - 0.02, 0.028, 0.04, dg);
    if (o.denizlik) blok(p, 0, -0.09, 0.06, w + 0.2, 0.045, 0.14, c);
    if (o.panjur) for (const k of [-1, 1]) blok(p, k * (w * 0.75 + 0.045), -0.03, 0.03, w * 0.46, h + 0.06, 0.035, o.panjur);
    g.add(koy(p, x, y, z, ry));
  }
  // Bir kütlenin dört yüzüne pencere dizer. yuzler: 'o' ön, 'a' arka, 'y' yanlar
  function pencereler(g, x, z, w, d, y, h, o) {
    o = o || {};
    const yuzler = o.yuzler || 'oay', gen = o.gen || 0.32, ara = o.ara || 0.8;
    const dizi = (uz, cb) => { const n = Math.max(1, Math.round((uz - 0.2) / ara)); for (let i = 0; i < n; i++) cb(-uz / 2 + 0.1 + (i + 0.5) * ((uz - 0.2) / n)); };
    if (yuzler.includes('o')) dizi(w, (t) => { if (!o.atla || Math.abs(t) > o.atla) pencere(g, x + t, y, z + d / 2, gen, h, 0, o); });
    const yan = { kemerli: o.kemerli, cerceve: o.cerceve, malzeme: o.malzeme, sade: true, yalin: true };
    if (yuzler.includes('a')) dizi(w, (t) => pencere(g, x + t, y, z - d / 2, gen, h, Math.PI, yan));
    if (yuzler.includes('y')) for (const s of [-1, 1]) dizi(d, (t) => pencere(g, x + s * w / 2, y, z + t, gen, h, s * Math.PI / 2, yan));
  }
  // Söveli, tablalı kapı ve eşik basamağı
  function kapi(g, x, y, z, w, h, renk, kemerli, ry) {
    const p = new THREE.Group(), r = renk || KOYU_AHSAP;
    p.add(cerceve(w, h, 0.07, 0.12, BEYAZ, kemerli));
    const k = levha(w, h, [r, renk ? DUZ : AHSAP_O], kemerli);
    k.position.z = 0.022;
    p.add(k);
    blok(p, 0, 0, 0.025, 0.02, h * 0.95, 0.03, KOYU);
    for (const s of [-1, 1]) for (const t of [0.1, 0.52]) blok(p, s * w * 0.24, h * t, 0.03, w * 0.3, h * 0.32, 0.03, r, renk ? DUZ : AHSAP_O);
    blok(p, 0, -0.02, 0.14, w + 0.24, 0.06, 0.26, TASR, TAS);
    g.add(koy(p, x, y, z, ry));
  }
  // Ahşap doğramalı dükkân vitrini
  function vitrin(g, x, y, z, w, h, renk, ry) {
    const t = new THREE.Group(), n = Math.max(2, Math.round(w / 0.7)), rk = renk || KOYU;
    t.add(cerceve(w, h, 0.07, 0.12, rk));
    const c = levha(w, h, VITRIN);
    c.position.z = 0.025;
    t.add(c);
    blok(t, 0, 0, 0.05, w, 0.2, 0.07, rk);
    blok(t, 0, h * 0.78, 0.045, w, 0.04, 0.05, rk);
    for (let i = 1; i < n; i++) blok(t, -w / 2 + (i * w) / n, 0.2, 0.045, 0.045, h - 0.2, 0.05, rk);
    g.add(koy(t, x, y, z, ry));
  }
  // Işıklı yazı çizgisi olan tabela
  // Işıklı kutu harfli tabela levhası
  function tabela(g, x, y, z, w, renk, ry, isik) {
    const t = new THREE.Group(), n = Math.max(3, Math.min(8, Math.round(w / 0.2))), a = (w * 0.68) / n;
    blok(t, 0, 0, 0, w, 0.3, 0.07, renk);
    blok(t, 0, 0.3, 0.02, w + 0.05, 0.035, 0.12, KOYU);
    for (let i = 0; i < n; i++) if (n < 6 || i !== n >> 1) isikli(t, (i - (n - 1) / 2) * a, 0.09, 0.03, a * (i % 3 ? 0.55 : 0.7), i % 3 === 1 ? 0.09 : 0.13, 0.04, isik || AMPUL);
    g.add(koy(t, x, y, z, ry));
  }
  function tel(g, a, b, sark, renk) {
    let o = a;
    for (let i = 1; i <= 4; i++) {
      const t = i / 4, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sark, a[2] + (b[2] - a[2]) * t];
      const v1 = new THREE.Vector3(...o), v2 = new THREE.Vector3(...p), yon = v2.clone().sub(v1);
      const m = ag(new THREE.CylinderGeometry(0.014, 0.014, yon.length(), 3, 1, true), renk || KOYU);
      m.position.copy(v1).add(v2).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), yon.normalize());
      g.add(m);
      o = p;
    }
  }
  // Tele dizili ampuller; a ve b [x,y,z]
  function ampuller(g, a, b, n, sark) {
    const s = sark === undefined ? 0.25 : sark;
    tel(g, a, b, s);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      top(g, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * s - 0.07, a[2] + (b[2] - a[2]) * t, 0.07, AMPUL[0], AMPUL[1]);
    }
  }
  function korkuluk(g, x, z, w, y, renk, ry, h) {
    const t = new THREE.Group(), n = Math.max(2, Math.round(w / 0.45)), H = h || 0.36;
    for (let i = 0; i <= n; i++) blok(t, -w / 2 + (i * w) / n, 0, 0, 0.035, H, 0.035, renk || BEYAZ);
    blok(t, 0, H, 0, w + 0.05, 0.05, 0.06, renk || BEYAZ);
    blok(t, 0, H * 0.45, 0, w, 0.03, 0.03, renk || BEYAZ);
    g.add(koy(t, x, y, z, ry));
  }
  function klima(g, x, y, z) { blok(g, x, y, z, 0.5, 0.32, 0.4, '#c3c8cb', { doku: 'metal' }); direk(g, x, y + 0.32, z, 0.15, 0.05, KOYU, 8); }
  // İzmir damlarının güneş enerjili su ısıtıcısı
  function gunesIsitici(g, x, y, z) {
    const p = IZ.kutu(0.6, 0.04, 0.6, '#27405c', { doku: 'duz' });
    p.rotation.x = 0.7;
    g.add(koy(p, x, y + 0.25, z));
    yatik(g, x, y + 0.52, z - 0.3, 0.11, 0.62, 'x', '#e4e9ec', 8);
    blok(g, x, y, z - 0.3, 0.5, 0.42, 0.05, CELIK);
  }
  function baca(g, x, y, z, h, renk) { blok(g, x, y, z, 0.26, h, 0.26, renk || '#a0654b', { doku: 'tugla' }); blok(g, x, y + h, z, 0.34, 0.07, 0.34, BEYAZ); }
  // Çardak: dört direk, latalar; yesil ise asma yapraklı ve üzümlü
  function pergola(g, r, x, z, w, d, h, renk, yesil) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) blok(g, x + sx * (w / 2 - 0.05), 0.1, z + sz * (d / 2 - 0.05), 0.09, h, 0.09, renk);
    for (const sz of [-1, 1]) blok(g, x, 0.1 + h, z + sz * (d / 2 - 0.05), w + 0.2, 0.1, 0.08, renk);
    const n = Math.round(w / 0.45);
    for (let i = 0; i <= n; i++) blok(g, x - w / 2 + (i * w) / n, 0.2 + h, z, 0.05, 0.07, d + 0.25, renk);
    if (!yesil) return;
    // Izgaraya serpilmiş yassı yaprak kümeleri lataları örter, kenarlardan biraz sarkar
    const nx = Math.round(w / 0.4), nz = Math.round(d / 0.4);
    for (let i = 0; i < nx * nz; i++) {
      if (r() < 0.12) continue;
      const kx = i % nx, kz = (i / nx) | 0, kenar = kz === nz - 1 || kx === 0, px = x + ((kx + 0.2 + r() * 0.6) / nx - 0.5) * (w + 0.2), pz = z + ((kz + 0.2 + r() * 0.6) / nz - 0.5) * (d + 0.25);
      const m = top(g, px, 0.27 + h - (kenar ? r() * 0.12 : 0), pz, 0.26 + r() * 0.1, sec(r, YAPRAK), { doku: 'yaprak' });
      m.scale.y = kenar ? 0.5 : 0.28; m.rotation.set((r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4);
      if (i % 9 === 0) top(g, px, h - 0.02, pz, 0.08, '#54405e').scale.y = 1.6;
    }
    blok(g, x - w / 2 + 0.05, 0.1, z - d / 2 + 0.12, 0.08, h, 0.08, '#6b4e36');
  }
  function varil(g, x, z, y) {
    g.add(koy(IZ.torna([[0.001, 0], [0.17, 0], [0.22, 0.25], [0.17, 0.5], [0.001, 0.5]], 9, '#7a5638', { doku: 'ahsap' }), x, y || 0.1, z));
    direk(g, x, (y || 0.1) + 0.32, z, 0.215, 0.05, KOYU, 9);
  }
  function balikFigur(g, x, y, z, s, renk, ry) {
    const b = new THREE.Group(), govde = ag(new THREE.IcosahedronGeometry(0.3, 1), renk);
    govde.scale.set(1.5, 0.8, 0.4);
    b.add(govde);
    const k = ag(new THREE.ConeGeometry(0.22, 0.34, 4), renk);
    k.rotation.z = -Math.PI / 2;
    k.scale.z = 0.35;
    b.add(koy(k, -0.52, 0, 0));
    for (const sz of [-1, 1]) top(b, 0.26, 0.07, sz * 0.11, 0.04, KOYU);
    b.scale.setScalar(s);
    b.rotation.y = ry || 0;
    b.position.set(x, y, z);
    g.add(b);
    return b;
  }
  // Kabarık bordalı küçük tekne; orijin su çizgisinde
  function tekne(g, x, y, z, s, renk, ry, tip) {
    const t = new THREE.Group();
    const taban = [[-0.8, -0.26], [0.35, -0.28], [0.75, -0.14], [0.95, 0], [0.75, 0.14], [0.35, 0.28], [-0.8, 0.26]];
    t.add(koy(IZ.kabarik(taban, 0.2, BEYAZ, { doku: 'duz' }), 0, 0, 0));
    t.add(koy(IZ.kabarik(taban.map(([a, b]) => [a * 1.04, b * 1.1]), 0.07, renk, { doku: 'duz' }), 0, 0.2, 0));
    blok(t, -0.1, 0.28, 0, 1.1, 0.02, 0.36, '#b98d5a', { doku: 'ahsap' });
    if (tip === 'bagli') {
      // Limanda: yelkeni bumbaya sarılı
      direk(t, 0.1, 0.27, 0, 0.022, 2.3, '#d5d5cf', 4); blok(t, 0.1, 1.55, 0, 0.02, 0.02, 0.4, '#d5d5cf');
      blok(t, -0.36, 0.56, 0, 0.86, 0.1, 0.1, renk); blok(t, 0.18, 0.27, 0, 0.62, 0.13, 0.32, BEYAZ);
    } else if (tip === 'yelken') {
      direk(t, 0.1, 0.27, 0, 0.022, 2.3, '#e4e4de', 4);
      const u = new THREE.BufferGeometry();
      const a = [0.06, 0.55, 0.02], b = [-0.78, 0.55, 0.12], c = [0.08, 2.45, 0.02], e = [0.15, 0.4, 0], f = [0.88, 0.35, 0.05], h = [0.12, 2.2, 0];
      u.setAttribute('position', new THREE.BufferAttribute(new Float32Array([a, b, c, c, b, a, e, f, h, h, f, e].flat()), 3));
      u.computeVertexNormals();
      t.add(ag(u, '#fdfbf4', { doku: 'duz' }));
      blok(t, -0.36, 0.5, 0.07, 0.86, 0.035, 0.035, '#d8d8d2');
    } else if (tip === 'motor') {
      kutle(t, -0.1, 0.27, 0, 0.75, 0.26, 0.38, BEYAZ);
      blok(t, -0.08, 0.36, 0, 0.77, 0.1, 0.4, '#2b3a4a');
    } else {
      blok(t, -0.35, 0.28, 0, 0.38, 0.32, 0.32, BEYAZ);
      blok(t, -0.35, 0.6, 0, 0.46, 0.05, 0.4, renk);
      direk(t, 0.2, 0.28, 0, 0.02, 0.9, AHSAP, 4);
    }
    t.scale.setScalar(s);
    g.add(koy(t, x, y, z, ry));
    return t;
  }
  function iskele(g, x, z, w, d, y) {
    blok(g, x, y, z, w, 0.08, d, '#94795a', { doku: 'ahsap' });
    const n = Math.round(Math.max(w, d) / 0.9);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
      const t = i / n - 0.5;
      direk(g, w >= d ? x + t * (w - 0.1) : x + s * (w / 2 - 0.05), 0, w >= d ? z + s * (d / 2 - 0.05) : z + t * (d - 0.1), 0.05, y + 0.2, '#6b4e36', 5);
    }
  }
  function mangal(g, x, z) {
    blok(g, x, 0.1, z, 0.9, 0.42, 0.42, '#8a4a36', { doku: 'tugla' });
    isikli(g, x, 0.5, z, 0.76, 0.05, 0.1, AMPUL);
    for (let i = 0; i < 4; i++) { blok(g, x - 0.28 + i * 0.18, 0.58, z, 0.03, 0.03, 0.56, '#b9bfc4'); blok(g, x - 0.28 + i * 0.18, 0.565, z, 0.08, 0.06, 0.3, '#7a3a22'); }
    blok(g, x, 1.25, z, 1.0, 0.08, 0.55, '#8f6a4c', METAL);
    g.add(koy(IZ.silindir(0.1, 0.42, 0.38, 4, '#8f6a4c', METAL), x, 1.33, z, Math.PI / 4));
    direk(g, x, 1.7, z, 0.08, 0.6, CELIK, 6);
    for (const s of [-1, 1]) blok(g, x + s * 0.45, 0.5, z - 0.2, 0.05, 0.78, 0.05, CELIK);
  }
  function donerSisi(g, x, y, z, s) {
    const d = new THREE.Group();
    direk(d, 0, 0, 0, 0.3, 0.08, CELIK, 8);
    direk(d, 0, 0.08, 0, 0.03, 1.5, '#b9bfc4', 5);
    d.add(koy(IZ.torna([[0.001, 0], [0.16, 0.02], [0.24, 0.3], [0.36, 0.85], [0.33, 1.02], [0.001, 1.06]], 10, '#a5582f', { doku: 'duz' }), 0, 0.2, 0));
    d.add(koy(IZ.silindir(0.27, 0.22, 0.12, 10, '#c97a45', { doku: 'duz' }), 0, 0.52, 0));
    blok(d, 0, 0.12, -0.42, 0.55, 1.2, 0.08, KOYU);
    isikli(d, 0, 0.25, -0.38, 0.42, 0.95, 0.06, AMPUL);
    d.scale.setScalar(s);
    g.add(koy(d, x, y, z));
  }
  function kazan(g, x, z) {
    blok(g, x, 0.1, z, 0.75, 0.36, 0.6, '#cdbf9f', { doku: 'tas' });
    g.add(koy(IZ.torna([[0.001, 0], [0.24, 0.02], [0.3, 0.2], [0.26, 0.34], [0.29, 0.37], [0.001, 0.37]], 10, '#8f6a4c', METAL), x, 0.46, z));
    direk(g, x, 0.84, z, 0.23, 0.02, '#e8b766', 10);
  }

  // Katlı, dört cephesi işlenmiş bina. Dönen değer çatı tabanının yüksekliğidir.
  // o: { x, z, w, d, kat, katH, siva, doku, cati: kirma|besik|yan|duz|teras, catiRenk, panjur, dukkan, balkon, cumba, kemerli }
  function bina(g, r, o) {
    const x = o.x || 0, z = o.z || 0, w = o.w, d = o.d, kat = o.kat, H = o.katH || 0.95, siva = o.siva || sec(r, SIVA), on = z + d / 2;
    const ust = 0.1 + kat * H, renk = o.catiRenk || sec(r, CATI);
    kutle(g, x, 0.1, z, w, kat * H, d, siva, { doku: o.doku || 'siva' });
    blok(g, x, 0.1, z, w + 0.08, 0.18, d + 0.08, '#b8ab94', { doku: 'tas' });
    for (let k = 0; k < kat; k++) {
      if (k) blok(g, x, 0.1 + k * H - 0.04, z, w + 0.1, 0.07, d + 0.1, o.silme || BEYAZ, { doku: 'duz' });
      const orta = (o.balkon || o.cumba) && k ? 0.62 : 0;
      pencereler(g, x, z, w, d, 0.1 + k * H + H * 0.3, H * 0.52, { panjur: k || !o.dukkan ? o.panjur : null, kemerli: o.kemerli, denizlik: !o.kemerli, atla: orta, yuzler: k === 0 && o.dukkan ? 'ay' : 'oay', ara: o.ara, gen: o.gen });
      if (k && o.cumba) {
        kutle(g, x, 0.1 + k * H, on + 0.2, 1.1, H * 0.92, 0.46, o.cumba);
        pencere(g, x - 0.25, 0.1 + k * H + H * 0.3, on + 0.43, 0.32, H * 0.48, 0);
        pencere(g, x + 0.25, 0.1 + k * H + H * 0.3, on + 0.43, 0.32, H * 0.48, 0);
        blok(g, x, 0.1 + k * H + H * 0.92, on + 0.22, 1.24, 0.06, 0.56, BEYAZ);
        if (k === 1) for (const s of [-1, 1]) blok(g, x + s * 0.4, 0.1 + H - 0.26, on + 0.1, 0.09, 0.26, 0.22, KOYU_AHSAP);
      } else if (k && o.balkon) {
        blok(g, x, 0.1 + k * H - 0.05, on + 0.22, 1.3, 0.09, 0.5, BEYAZ);
        korkuluk(g, x, on + 0.44, 1.2, 0.04 + k * H, o.balkon);
        pencere(g, x, 0.16 + k * H, on, 0.46, H * 0.72, 0);
      }
    }
    if (o.dukkan) vitrin(g, x - w * 0.13, 0.12, on, w * 0.62, H * 0.72, o.dukkan);
    if (o.dukkan) kapi(g, x + w * 0.34, 0.1, on, Math.min(0.5, w * 0.16), H * 0.72, o.dukkan);
    // Yaşanmışlık: yağmur oluğu, duvarda klima, çanak anten, sayaç kutusu
    for (const s of [-1, 1]) blok(g, x + s * (w / 2 - 0.07), 0.1, on + 0.045, 0.05, kat * H, 0.05, '#a9a598');
    if (kat > 1) { blok(g, x + w / 2 + 0.11, 0.1 + H * (kat - 1) - 0.05, z - d * 0.05, 0.18, 0.24, 0.36, '#d5d2c8'); yatik(g, x + w / 2 + 0.2, 0.07 + H * (kat - 1), z - d * 0.05, 0.09, 0.02, 'x', '#85898a', 7); }
    blok(g, x - w / 2 - 0.05, 0.55, z + d * 0.38, 0.08, 0.22, 0.16, '#b9b7ae');
    const cati = o.cati || 'kirma';
    if (cati === 'kirma') kirmaCati(g, x, ust, z, w + 0.4, o.catiH || 0.62, d + 0.4, renk);
    else if (cati === 'besik') besik(g, x, ust, z, w + 0.35, o.catiH || 0.8, d + 0.35, renk);
    else if (cati === 'yan') besik(g, x, ust, z, d + 0.35, o.catiH || 0.8, w + 0.35, renk, Math.PI / 2);
    else {
      blok(g, x, ust, z, w + 0.14, 0.1, d + 0.14, BEYAZ);
      for (const s of [-1, 1]) { blok(g, x, ust + 0.1, z + s * d / 2, w + 0.06, 0.18, 0.1, siva); blok(g, x + s * w / 2, ust + 0.1, z, 0.1, 0.18, d - 0.12, siva); }
      if (cati === 'duz') { klima(g, x + w * 0.25, ust + 0.1, z - d * 0.2); if (w > 2) gunesIsitici(g, x - w * 0.25, ust + 0.1, z); }
    }
    if (cati !== 'duz' && cati !== 'teras' && !o.bacasiz) baca(g, x + w * 0.28, ust + 0.1, z - d * 0.22, 0.75, siva);
    return ust;
  }

  // ---------- Yeme-içme ----------
  // Yemeğe göre ön bahçedeki ocak
  function mutfakOcagi(g, id, x, z) {
    if (/doner/.test(id)) donerSisi(g, x, 0.1, z, 0.75);
    else if (/corba|borek/.test(id)) kazan(g, x, z);
    else if (/scappi/.test(id)) {
      // Kubbeli taş pizza fırını
      blok(g, x, 0.1, z, 0.9, 0.42, 0.8, '#b39a76', TAS);
      kubbe(g, x, 0.52, z, 0.4, 0.38, '#a0654b', { doku: 'tugla' }, 10);
      kemerLevha(g, x, 0.53, z + 0.37, 0.32, 0.26, 0.1, AMPUL[0], AMPUL[1]);
      direk(g, x, 0.8, z - 0.15, 0.06, 0.7, KOYU, 6);
    } else mangal(g, x, z);
  }
  // Masaları verilen noktalara dizer; golgelik verilirse her üçüncüsü şemsiyeli olur
  function sofralar(g, r, yer, o, golgelik) {
    yer.forEach(([x, z], i) => masa(g, x, z, r, Object.assign({}, o, { golgelik: golgelik && i % 3 === 0 ? golgelik : null })));
  }

  function restoran(v, r) {
    const g = new THREE.Group(), n = sira(v), m = n % 5, renk = don(TENTE, n * 3 + 1), siva = don(SIVA, n * 2 + n % 3);
    zemin(g, 6.2, 6.2, don(['#c4bba8', '#b8a88e', '#b5b5af', '#c2b199'], n));
    let terasZ = 1.4;
    if (m === 0) {
      // Tek katlı ocakbaşı: alçak kiremit çatı, bakır davlumbaz, ahşap sundurma
      const ust = bina(g, r, { z: -1.6, w: 5.2, d: 2.6, kat: 1, katH: 1.15, siva, cati: 'yan', catiH: 0.85, catiRenk: don(CATI, n), dukkan: KOYU_AHSAP, bacasiz: true });
      baca(g, -1.3, ust + 0.3, -1.9, 0.8, '#a0654b');
      g.add(koy(IZ.silindir(0.1, 0.3, 0.25, 4, '#8f6a4c', METAL), -1.3, ust + 1.18, -1.9, Math.PI / 4));
      pergola(g, r, -0.4, 0.45, 4.0, 1.4, 1.02, KOYU_AHSAP, false);
      tabela(g, -0.4, 1.28, 1.2, 1.7, renk);
      terasZ = 1.7;
    } else if (m === 1) {
      // Üstü teras lokantası olan köşe yapısı
      const ust = bina(g, r, { x: -0.4, z: -1.5, w: 4.6, d: 2.8, kat: 2, siva, cati: 'teras', dukkan: don(PANJUR, n), cumba: don(SIVA, n + 4) });
      for (const [x, z] of [[-1.7, -1.5], [-0.3, -1.9], [1.0, -1.4]]) P.semsiye(g, x, ust + 0.1, z, '#d6cbb2');
      korkuluk(g, -0.4, -0.14, 4.4, ust + 0.28, KOYU, 0, 0.2);
      tente(g, -1.6, 0.98, -0.05, 1.7, renk, 0.6);
      tabela(g, -0.4, 0.84, 0.35, 1.05, renk);
    } else if (m === 2) {
      // Taş ev lokanta: beşik çatı, panjur ve balkon
      bina(g, r, { x: 0.5, z: -1.5, w: 3.8, d: 2.9, kat: 2, siva: don(['#c8b995', '#b9ab8c', '#cdbf9f'], n), doku: 'tas', cati: 'besik', catiH: 0.95, catiRenk: don(CATI, n), panjur: don(PANJUR, n), balkon: KOYU, dukkan: don(PANJUR, n) });
      kutle(g, -2.1, 0.1, -1.7, 1.4, 1.1, 2.3, siva, { doku: 'siva' });
      besik(g, -2.1, 1.2, -1.7, 1.65, 0.42, 2.55, don(CATI, n + 1), 0);
      pencere(g, -2.1, 0.42, -0.55, 0.6, 0.42, 0, { denizlik: true });
      tente(g, 0.0, 0.98, -0.03, 2.4, renk, 0.6);
      tabela(g, -2.1, 0.92, -0.5, 1.0, renk);
    } else if (m === 3) {
      // Çağdaş ızgara evi: cam cephe, konsol ahşap saçak, sıvalı kule
      kutle(g, 0.9, 0.1, -1.6, 3.2, 1.2, 2.6, '#6f6d68', BETON);
      vitrin(g, 0.9, 0.12, -0.3, 2.8, 1.02, KOYU);
      vitrin(g, 2.5, 0.12, -1.6, 2.0, 1.02, KOYU, Math.PI / 2);
      blok(g, 0.6, 1.3, -1.2, 4.4, 0.14, 3.9, '#8a6846', AHSAP_O);
      blok(g, 0.6, 1.44, -1.2, 4.2, 0.03, 3.7, '#9a978f', BETON);
      kutle(g, -1.7, 0.1, -1.9, 1.9, 2.3, 2.0, siva, { doku: 'siva' });
      for (let i = 0; i < 9; i++) blok(g, -2.52 + i * 0.205, 0.3, -0.86, 0.07, 1.95, 0.07, '#8a6846', AHSAP_O);
      blok(g, -1.7, 2.4, -1.9, 2.0, 0.07, 2.1, '#a8a49a', BETON);
      direk(g, -2.2, 2.4, -2.3, 0.1, 0.7, '#a7abad', 8, METAL);
      klima(g, 1.4, 1.47, -2.2);
      tabela(g, -1.7, 1.75, -0.78, 1.4, KOYU);
      for (const s of [-1.3, 2.6]) direk(g, s, 0.1, 0.6, 0.045, 1.2, KOYU, 6);
    } else {
      // Dar yüksek ev ile alçak salon yan yana
      bina(g, r, { x: -1.6, z: -1.6, w: 2.1, d: 2.7, kat: 3, katH: 0.88, siva, cati: 'kirma', catiRenk: don(CATI, n), cumba: don(SIVA, n + 3), panjur: don(PANJUR, n + 1) });
      const ust = bina(g, r, { x: 1.15, z: -1.7, w: 3.2, d: 2.4, kat: 1, katH: 1.1, siva: don(SIVA, n + 5), cati: 'duz', dukkan: don(PANJUR, n) });
      tente(g, 0.8, ust - 0.12, -0.45, 2.5, renk, 0.65);
      tabela(g, 1.15, ust - 0.03, -0.45, 1.8, renk);
    }
    mutfakOcagi(g, v.id, 2.4, m === 1 ? -1.4 : 0.9);
    // Teras: her yerde başka örtü ve dizilim
    const o = { kare: n % 2 === 0, ortu: don([BEYAZ, '#a08f74', '#d6c8a8', '#7a6a55'], n), serit: renk, sandalye: don([AHSAP, KOYU, '#a8977a', '#5d6b5f'], n) };
    sofralar(g, r, (m % 2 ? [[-2.2, 0], [-0.7, 0.1], [0.8, 0], [-1.5, 1.1], [0.1, 1.15], [1.8, 1.1]] : [[-2.1, 0.1], [-0.6, 0], [0.8, 0.1], [-2.0, 1.1], [-0.4, 1.1], [1.2, 1.1]]).map(([x, z]) => [x, terasZ + z]), o, m === 0 ? null : don(['#d6cbb2', '#8d4b40', '#5f7464'], n));
    for (const x of [-2.75, 2.75]) saksi(g, x, 2.8, don(CICEK, n));
    if (n % 3 === 0) P.palmiye(g, 2.75, 0.1, -2.8, 0.85); else if (n % 3 === 1) P.agac(g, 2.75, -2.7, 0.75, don(YAPRAK, n)); else P.selvi(g, 2.85, 0.1, -2.75, 0.8);
    P.lamba(g, -2.85, 0.1, 0.4, 1.3);
    return g;
  }

  // Asmalı avlu, ampul dizileri, uzun rakı masaları
  function meyhane(v, r) {
    const g = new THREE.Group(), n = sira(v), m = n % 4, renk = don(TENTE, n * 3 + 2), yon = n % 2 ? 1 : -1;
    const ege = /kalimera|buzuki/.test(v.id), siva = ege ? '#eeece4' : don(['#c79a7c', '#d3c094', '#b7c0ba', '#c4a184', '#a9b4bb', '#d9cdb4'], n), dogr = ege ? '#4d7192' : don(PANJUR, n + 1), kiremit = don(CATI, n);
    zemin(g, 6.2, 6.2, don(['#ad9d82', '#b3a793', '#a3957f'], n), 'tas');
    if (m === 0) {
      // L biçimli eski ev
      bina(g, r, { z: -2.05, w: 5.4, d: 1.7, kat: 2, katH: 0.92, siva, panjur: dogr, cati: 'kirma', catiRenk: kiremit, dukkan: dogr });
      bina(g, r, { x: yon * 2.2, z: 0.0, w: 1.3, d: 2.2, kat: 1, katH: 1.0, siva, cati: 'besik', catiH: 0.45, catiRenk: kiremit, bacasiz: true });
    } else if (m === 1) {
      // Cumbalı Rum evi ve sokağa açılan duvar
      bina(g, r, { x: yon, z: -1.7, w: 3.3, d: 2.4, kat: 2, siva, panjur: dogr, cumba: dogr, cati: 'kirma', catiRenk: kiremit, dukkan: dogr });
      blok(g, -yon * 1.8, 0.1, -2.6, 2.2, 1.2, 0.2, '#b9ab8c', { doku: 'moloz' });
      blok(g, -yon * 1.8, 1.3, -2.6, 2.3, 0.07, 0.3, kiremit, { doku: 'kiremit' });
    } else if (m === 2) {
      // Tek katlı taş mahzen, tuğla kemerli kapılar
      kutle(g, 0, 0.1, -1.9, 5.2, 1.4, 2.0, '#b5a27e', { doku: 'moloz' });
      besik(g, 0, 1.5, -1.9, 2.35, 0.7, 5.5, kiremit, Math.PI / 2);
      for (const x of [-1.7, 0, 1.7]) {
        g.add(koy(cerceve(0.72, 1.0, 0.14, 0.09, '#96604a', true, { doku: 'tugla' }), x, 0.1, -0.9));
        if (x) pencere(g, x, 0.2, -0.9, 0.62, 0.86, 0, { kemerli: true, cerceve: '#96604a', dograma: dogr }); else kapi(g, x, 0.1, -0.9, 0.6, 0.9, dogr, true);
      }
      baca(g, 1.9, 1.75, -2.1, 0.7);
    } else {
      // Dar iki katlı bina, damda ikinci sofra
      const x = -yon * 1.2, ust = bina(g, r, { x, z: -1.8, w: 2.9, d: 2.2, kat: 2, siva, cati: 'teras', panjur: dogr, balkon: KOYU, dukkan: dogr });
      for (const [dx, dz] of [[-0.6, -0.1], [0.6, 0.15]]) masa(g, x + dx, -1.8 + dz, r, { y: ust + 0.1, ortu: BEYAZ });
      for (const s of [-1.4, 1.4]) direk(g, x + s, ust + 0.1, -0.8, 0.025, 0.95, KOYU, 4);
      ampuller(g, [x - 1.4, ust + 1.0, -0.8], [x + 1.4, ust + 1.0, -0.8], 6, 0.2);
      bina(g, r, { x: yon * 1.6, z: -2.1, w: 2.0, d: 1.6, kat: 1, siva: don(SIVA, n + 2), cati: 'besik', catiH: 0.5, catiRenk: kiremit, bacasiz: true });
    }
    // Avlu duvarı, asma ve sofralar
    for (const s of [-1, 1]) { blok(g, s * 2.95, 0.1, 1.9, 0.16, 0.5, 2.2, '#b9ab8c', { doku: 'moloz' }); blok(g, s * 2.95, 0.6, 1.9, 0.22, 0.05, 2.26, TASR, TAS); }
    pergola(g, r, 0, 1.45, 4.4, 1.9, 1.55, ege ? BEYAZ : AHSAP, true);
    const serit2 = ege ? '#6f8fa8' : don(['#94493d', '#8c8374', '#53697f', '#b8965a'], n), sand = ege ? '#4d7192' : don([AHSAP, KOYU_AHSAP, '#5d7060'], n);
    sofralar(g, r, [0, 1, 2, 3, 4, 5].map((i) => [-1.6 + (i % 3) * 1.6, 0.85 + (i > 2 ? 1.15 : 0)]), { kare: true, ortu: BEYAZ, serit: serit2, sandalye: sand, dolu: 0.45 });
    for (const x of [-2.5, 2.5]) direk(g, x, 0.1, 2.85, 0.03, 1.9, KOYU, 5);
    ampuller(g, [-2.5, 2.0, 2.85], [2.5, 2.0, 2.85], 9, 0.3);
    for (const s of [-1, 1]) ampuller(g, [s * 2.5, 2.0, 2.85], [s * 2.2, 2.0, -0.6], 5, 0.2);
    tabela(g, m === 1 ? yon : m === 3 ? -yon * 1.2 : 0, m === 2 ? 1.16 : 0.84, m === 1 ? 0.0 : m === 3 ? -0.42 : m === 2 ? -0.84 : -1.1, 1.3, renk);
    // Her meyhanenin kendi nesnesi
    if (/tulumba/.test(v.id)) {
      direk(g, 2.45, 0.1, 0.2, 0.09, 0.7, '#4a6152', 8, METAL); direk(g, 2.45, 0.8, 0.2, 0.12, 0.07, '#4a6152', 8, METAL);
      blok(g, 2.45, 0.62, 0.36, 0.06, 0.06, 0.26, '#4a6152'); blok(g, 2.45, 0.86, 0.02, 0.04, 0.04, 0.6, KOYU).rotation.x = -0.45;
      blok(g, 2.45, 0.1, 0.55, 0.45, 0.2, 0.36, TASR, TAS);
    } else if (/mumlu/.test(v.id)) {
      for (let i = 0; i < 8; i++) { const x = 2.25 + (i % 4) * 0.16, z = i > 3 ? 0.22 : 0, h = 0.16 + (i % 3) * 0.1; direk(g, x, 0.1, z, 0.045, h, BEYAZ, 6); top(g, x, 0.14 + h, z, 0.045, AMPUL[0], AMPUL[1]); }
    } else if (ege) {
      // Duvara sarılan begonvil
      for (let i = 0; i < 12; i++) cali(g, -yon * (2.3 + r() * 0.5), 0.2 + i * 0.13, -0.75 + r() * 0.2, 0.2 + r() * 0.08, i % 3 ? '#96506f' : '#66784a');
    } else if (m !== 0) { varil(g, 2.45, 0.0); varil(g, 2.55, 0.45); }
    saksi(g, -yon * 2.6, 0.3, don(CICEK, n));
    return g;
  }

  // Deniz üstünde iskele sofraları, bağlı tekne ve ağlar
  function balik(v, r) {
    const g = new THREE.Group(), n = sira(v), m = n % 4, mavi = don(['#53697f', '#5a7f86', '#3f566c', '#8a5248', '#5f7f74'], n), yon = n % 2 ? 1 : -1, beyaz = '#e8e5dc';
    zemin(g, 6.2, 3.7, '#c4bba8', 'parke', -1.25);
    blok(g, 0, 0, 1.85, 6.2, 0.05, 2.5, SU, { doku: 'cam' });
    blok(g, 0, 0, 0.62, 6.2, 0.15, 0.14, '#a89c84', TAS);
    if (m === 0) {
      bina(g, r, { z: -1.9, w: 5.0, d: 1.9, kat: 1, katH: 1.1, siva: beyaz, cati: 'kirma', catiRenk: don(CATI, n), dukkan: mavi });
      tente(g, -0.6, 1.05, -0.92, 3.2, mavi, 0.65);
    } else if (m === 1) {
      // İki katlı gazino: camlı üst salon ve balkonu
      kutle(g, 0, 0.1, -1.95, 4.6, 1.0, 1.9, '#d9d2c2', { doku: 'siva' });
      vitrin(g, 0, 0.12, -1.0, 3.9, 0.82, mavi);
      blok(g, 0, 1.1, -1.7, 5.0, 0.12, 2.6, beyaz, BETON);
      kutle(g, 0, 1.22, -2.0, 4.4, 0.95, 1.8, '#d9d2c2', { doku: 'siva' });
      vitrin(g, 0, 1.24, -1.1, 4.0, 0.85, beyaz);
      for (const s of [-1, 1]) vitrin(g, s * 2.2, 1.24, -1.95, 1.4, 0.85, beyaz, s * Math.PI / 2);
      kirmaCati(g, 0, 2.17, -1.8, 5.0, 0.55, 2.6, don(CATI, n + 1));
      korkuluk(g, 0, -0.45, 4.8, 1.22, beyaz);
      for (const x of [-2.2, 0, 2.2]) direk(g, x, 0.1, -0.55, 0.05, 2.07, beyaz, 6);
    } else if (m === 2) {
      // Kayıkhane biçimli, ahşap kaplama, kenet çatı
      kutle(g, yon * 0.9, 0.1, -1.8, 3.0, 1.35, 2.2, don(['#6f8390', '#c9c2b2'], n >> 2), AHSAP_O);
      besik(g, yon * 0.9, 1.45, -1.8, 3.4, 0.95, 2.6, '#7b868c', 0, METAL);
      vitrin(g, yon * 0.9, 0.12, -0.7, 2.3, 1.0, beyaz);
      pencere(g, yon * 0.9, 1.6, -0.5, 0.4, 0.4, 0, { kemerli: true });
      kutle(g, -yon * 1.7, 0.1, -2.1, 1.8, 1.0, 1.5, beyaz, { doku: 'siva' });
      blok(g, -yon * 1.7, 1.1, -2.1, 2.0, 0.08, 1.7, '#a8a49a', BETON);
      klima(g, -yon * 1.7, 1.18, -2.2);
      pencere(g, -yon * 1.7, 0.42, -1.35, 0.9, 0.42, 0, { denizlik: true });
    } else {
      bina(g, r, { x: yon * 0.6, z: -1.9, w: 3.6, d: 1.9, kat: 2, katH: 0.95, siva: beyaz, panjur: mavi, balkon: mavi, cati: 'duz', dukkan: mavi });
      pergola(g, r, -yon * 2.1, -1.5, 1.5, 2.1, 1.2, beyaz, true);
      sofralar(g, r, [[-yon * 2.1, -1.9], [-yon * 2.1, -1.1]], { kare: true });
    }
    const tx = m === 3 ? yon * 0.6 : m === 2 ? yon * 0.9 : 0, tz = m === 1 ? -0.38 : m === 2 ? -0.62 : -0.3;
    tabela(g, tx, m === 1 ? 0.86 : m === 2 ? 1.15 : 0.84, tz, 1.7, mavi);
    if (m === 0 || m === 3) for (const s of [-0.7, 0.7]) direk(g, tx + s, 0.1, tz, 0.03, 0.75, KOYU, 5);
    // Direğe asılı küçük balık levhası
    direk(g, yon * 2.85, 0.1, 0.35, 0.035, 1.45, KOYU, 6);
    balikFigur(g, yon * 2.5, 1.35, 0.35, 0.5, '#8fa0a8', yon > 0 ? 0 : Math.PI);
    // İskele ve sofralar
    const ix = yon * -0.9;
    iskele(g, ix, 1.55, 3.6, 1.9, 0.16);
    sofralar(g, r, [[-1.2, -0.4], [0.05, -0.45], [1.25, -0.4], [-0.6, 0.5], [0.75, 0.5]].map(([x, z]) => [ix + x, 1.55 + z]), { y: 0.24, kare: true, ortu: BEYAZ, serit: mavi, sandalye: don(['#d6d0c0', mavi, AHSAP], n), dolu: 0.45 }, n % 2 ? '#d6cbb2' : null);
    for (const x of [-1.75, 1.75]) direk(g, ix + x, 0.24, 2.42, 0.03, 1.5, '#cfc9ba', 5);
    ampuller(g, [ix - 1.75, 1.75, 2.42], [ix + 1.75, 1.75, 2.42], 8, 0.25);
    tekne(g, yon * 2.05, 0.03, 1.85, 0.85, mavi, Math.PI / 2 + 0.12 * yon, n % 3 === 2 ? 'motor' : '');
    if (n % 3 !== 1) tekne(g, yon * 1.5, 0.03, 2.85, 0.42, don(TENTE, n + 2), 0.3, '');
    // Buzlu balık tezgâhı ve kuruyan ağ
    blok(g, yon * 2.25, 0.1, 0.05, 0.9, 0.36, 0.45, '#c9cfd1', METAL);
    blok(g, yon * 2.25, 0.46, 0.05, 0.84, 0.04, 0.4, '#e6ecee');
    for (let i = 0; i < 4; i++) balikFigur(g, yon * 2.25 - 0.3 + i * 0.2, 0.53, 0.05, 0.24, i % 2 ? '#8fa0a8' : '#b58474', Math.PI / 2);
    for (const s of [-0.5, 0.5]) direk(g, -yon * 2.75, 0.1, s, 0.03, 0.9, AHSAP, 4);
    for (let i = 0; i < 5; i++) { blok(g, -yon * 2.75, 0.3 + i * 0.15, 0, 0.012, 0.012, 1.0, '#5f7a80'); blok(g, -yon * 2.75, 0.25, -0.44 + i * 0.22, 0.012, 0.68, 0.012, '#5f7a80'); }
    return g;
  }

  // Köy bahçesinde serpme kahvaltı
  function kahvalti(v, r) {
    const g = new THREE.Group(), dere = /dere/.test(v.id), yx = dere ? -1.2 : 1.0, dogr = dere ? '#56705f' : '#5c7486';
    zemin(g, 6.4, 6.4, '#7f8d5c', 'cim');
    bina(g, r, { x: yx, z: -1.9, w: 3.2, d: 2.1, kat: 1, katH: 1.1, siva: dere ? '#8f7454' : '#c9b893', doku: dere ? 'ahsap' : 'moloz', cati: 'yan', catiH: 0.9, panjur: dogr });
    kapi(g, yx, 0.1, -0.83, 0.42, 0.78, dogr);
    pergola(g, r, yx, -0.2, 3.0, 1.1, 1.05, AHSAP, !dere);
    serit(g, yx, 1.6, 0.8, 2.9, '#b7a785', 'parke');
    if (dere) {
      // Taşlı dere, kemerli köprü ve suya yakın sedirler
      serit(g, 2.35, 0, 1.0, 6.2, SU, 'cam');
      for (let i = 0; i < 26; i++) cali(g, 2.35 + (i % 2 ? 0.58 : -0.58) + (r() - 0.5) * 0.14, 0.03, -3.0 + i * 0.24, 0.1 + r() * 0.09, i % 3 ? '#9a958a' : '#87827a');
      g.add(koy(IZ.kemerli(1.7, 0.42, 0.6, 1.0, 0.36, '#b9ab8c', TAS), 2.35, 0.08, 1.7));
      for (const s of [-1, 1]) blok(g, 2.35, 0.5, 1.7 + s * 0.27, 1.7, 0.14, 0.07, '#b9ab8c', TAS);
      for (const z of [-1.6, 0]) { blok(g, 1.2, 0.1, z, 1.0, 0.18, 1.2, AHSAP); blok(g, 1.2, 0.28, z, 0.9, 0.05, 1.1, '#8a4a42'); blok(g, 1.2, 0.33, z, 0.42, 0.1, 0.42, AHSAP); blok(g, 1.2, 0.43, z, 0.46, 0.015, 0.46, BEYAZ); insan(g, 0.85, z + 0.3, r, 0.26); }
    } else {
      // Çiçek tarhları, kümes ve tavuklar
      for (let i = 0; i < 3; i++) tarh(g, r, -2.1, -2.6 + i * 0.55, 1.7, 0.3, 12, i % 2 ? ['#c9a352', '#e6e0d2'] : ['#a8587c', '#a8463c']);
      blok(g, -2.5, 0.1, -0.6, 0.7, 0.45, 0.6, '#7d6148', AHSAP_O); besik(g, -2.5, 0.55, -0.6, 0.9, 0.28, 0.8, '#8b9092', 0, METAL);
      for (let i = 0; i < 4; i++) { const x = -1.8 + r() * 0.8, z = -0.8 + r() * 0.8; top(g, x, 0.18, z, 0.075, i % 2 ? '#dcd6c8' : '#8a5638').scale.x = 1.4; top(g, x + 0.09, 0.26, z, 0.035, '#9a463b'); }
    }
    sofralar(g, r, dere ? [[-2.2, 0.9], [-0.7, 1.2], [-2.2, 2.3], [-0.6, 2.4], [0.9, 2.3]] : [[-2.1, 1.0], [-0.5, 1.1], [-2.0, 2.3], [-0.4, 2.4], [2.3, 1.0], [2.2, 2.2]], { kare: true, ortu: BEYAZ, serit: dere ? '#6c7c58' : '#94493d', dolu: 0.6 });
    // Semaver tezgâhı
    blok(g, yx + 1.35, 0.1, 0.55, 0.5, 0.36, 0.4, AHSAP);
    g.add(koy(IZ.torna([[0.001, 0], [0.09, 0.02], [0.06, 0.07], [0.12, 0.18], [0.11, 0.28], [0.045, 0.32], [0.06, 0.39], [0.001, 0.4]], 9, '#a88a52', METAL), yx + 1.35, 0.46, 0.55));
    P.agac(g, dere ? 0.9 : -0.9, -2.7, 1.15, YAPRAK[1]);
    P.agac(g, -2.85, dere ? -2.85 : 0.1, 0.8);
    P.agac(g, dere ? -2.85 : 2.95, dere ? -0.2 : -0.5, 0.75, YAPRAK[3]);
    for (let i = 0; i < 8; i++) if (i !== 4) blok(g, -2.8 + i * 0.8, 0.1, 3.05, 0.07, 0.36, 0.05, AHSAP);
    for (const y of [0.2, 0.34]) { blok(g, -1.6, y, 3.08, 2.5, 0.04, 0.03, AHSAP); blok(g, 2.0, y, 3.08, 1.7, 0.04, 0.03, AHSAP); }
    return g;
  }

  // İki yüzlü ayaklı menü tahtası
  function ayakliTabela(g, x, z) {
    for (const s of [-1, 1]) { const p = IZ.kutu(0.3, 0.46, 0.025, AHSAP, AHSAP_O); p.rotation.x = -s * 0.2; g.add(koy(p, x, 0.1, z + s * 0.1)); }
    const y = IZ.kutu(0.24, 0.36, 0.03, KOYU, DUZ); y.rotation.x = -0.2; g.add(koy(y, x, 0.16, z + 0.105));
  }
  // Duvardan çıkan yuvarlak levha; simge iki yüzüne çizilir
  function asmaLevha(g, x, y, z, renk, simge) {
    blok(g, x, y + 0.5, z + 0.22, 0.03, 0.03, 0.5, KOYU);
    yatik(g, x, y + 0.24, z + 0.26, 0.22, 0.05, 'x', renk, 12);
    for (const s of [-1, 1]) simge(g, x + s * 0.03, y + 0.24, z + 0.26);
  }

  function kafe(v, r) {
    const g = new THREE.Group(), n = sira(v), m = n % 4, renk = don(TENTE, n * 2 + 1);
    zemin(g, 6.2, 6.2, don(['#c4bba8', '#bba98b', '#bdbdb5', '#b5a78e'], n));
    if (v.id === 'kirk-merdiven') {
      // Eski evler arasında taş merdiven; basamaklara serilmiş minderler
      for (let i = 0; i < 12; i++) {
        const y = 0.1 + 0.17 * (i + 1), z = 1.75 - i * 0.37;
        blok(g, 0.4, 0.1, z, 2.6, y - 0.1, 0.38, i % 2 ? '#bfb296' : '#b7aa8f', TAS);
        if (i % 3 === 1) for (const x of [-0.45, 1.25]) { blok(g, x, y, z, 0.34, 0.05, 0.3, don(TENTE, i + (x > 0 ? 2 : 0))); if (r() < 0.75) insan(g, x, z, r, y + 0.04); }
      }
      bina(g, r, { x: -2.1, z: -1.2, w: 1.8, d: 3.4, kat: 3, katH: 0.88, siva: '#c9a284', panjur: '#56705f', cumba: '#d3c094' });
      bina(g, r, { x: 2.45, z: -1.4, w: 1.3, d: 3.0, kat: 2, siva: '#b3bcc1', panjur: '#5c7486', bacasiz: true });
      tente(g, 2.45, 0.95, 0.1, 1.1, TENTE[0], 0.55);
      sofralar(g, r, [[-2.1, 1.6], [2.3, 1.5], [-0.7, 2.7], [1.3, 2.7], [-2.3, 2.6]], { ortu: '#d6c8a8', sandalye: '#8a4a42' });
      ampuller(g, [-1.2, 2.2, 0.5], [1.8, 1.8, 0.1], 7, 0.25);
      ampuller(g, [-1.2, 2.6, -1.2], [1.8, 1.9, -1.4], 7, 0.25);
      return g;
    }
    if (m === 1) {
      // Teras kafe: çiçekli çardak ve çatı katı şemsiyeleri
      const ust = bina(g, r, { z: -1.7, w: 4.6, d: 2.4, kat: 2, siva: '#e3dccd', cati: 'teras', dukkan: '#66784a', balkon: BEYAZ });
      for (const x of [-1.5, 0, 1.5]) P.semsiye(g, x, ust + 0.1, -1.6, '#d8c99a');
      korkuluk(g, 0, -0.52, 4.4, ust + 0.28, BEYAZ, 0, 0.2);
      pergola(g, r, 0, 0.6, 4.6, 1.7, 1.2, BEYAZ, true);
      for (let i = 0; i < 26; i++) top(g, (r() - 0.5) * 4.6, 1.55, 0.6 + (r() - 0.5) * 1.6, 0.045, '#f3f0e4');
    } else if (m === 2) {
      // Kıyı pavyonu: daire planlı cam salon
      direk(g, 0, 0.1, -1.2, 2.2, 0.14, '#b8b2a4', 20, BETON);
      g.add(koy(IZ.torna([[1.7, 0], [1.7, 1.0]], 20, VITRIN[0], VITRIN[1]), 0, 0.24, -1.2));
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; blok(g, Math.cos(a) * 1.72, 0.24, -1.2 + Math.sin(a) * 1.72, 0.06, 1.0, 0.06, '#d8d4c9', null, -a); }
      g.add(koy(IZ.torna([[1.6, 0], [2.3, 0.02], [2.34, 0.1], [1.6, 0.3], [0.5, 0.52], [0.45, 0.6], [0.001, 0.62]], 20, '#7f8c8c', METAL), 0, 1.24, -1.2));
      P.palmiye(g, -2.6, 0.1, -2.4, 1.0); P.palmiye(g, 2.7, 0.1, -2.6, 0.9);
    } else if (m === 3) {
      // Kesme taş konak, geniş bahçe ağacı
      bina(g, r, { x: -0.7, z: -1.6, w: 3.8, d: 2.5, kat: 2, siva: '#c8b995', doku: 'tas', kemerli: true, balkon: KOYU, dukkan: KOYU_AHSAP });
      P.agac(g, 2.3, -1.9, 1.2, YAPRAK[1]);
      tarh(g, r, 2.3, -0.5, 1.2, 0.5, 14);
      tente(g, -1.2, 0.98, -0.3, 2.2, '#7c504a', 0.6);
    } else {
      bina(g, r, { x: -0.5, z: -1.5, w: 3.9, d: 2.8, kat: 2, dukkan: don(PANJUR, n), cumba: don(SIVA, n + 2) });
      tente(g, -1.0, 0.98, -0.05, 2.2, renk, 0.6);
      P.agac(g, 2.4, -1.7, 1.0);
    }
    if (m !== 2) asmaLevha(g, 1.1, 1.0, m === 1 ? -0.45 : -0.3, KOYU, (k, x, y, z) => { blok(k, x, y - 0.07, z, 0.02, 0.12, 0.15, BEYAZ); blok(k, x, y - 0.04, z + 0.1, 0.02, 0.06, 0.05, BEYAZ); });
    ayakliTabela(g, 2.7, 0.5);
    sofralar(g, r, [[-2.1, 1.5], [-0.7, 1.7], [0.8, 1.5], [2.2, 1.5], [-1.4, 2.6], [0.1, 2.65], [1.6, 2.6]], { ortu: don([BEYAZ, '#d6c8a8', '#a08a68'], n), sandalye: don(['#a8977a', '#7a6a55', KOYU, AHSAP], n) }, m !== 1 ? don(['#d6cbb2', renk], n) : null);
    P.lamba(g, -2.85, 0.1, 0.5, 1.3);
    return g;
  }

  // Pastane ve fırın: boydan boya vitrin ya da tuğla ocak
  function pastane(v, r) {
    const g = new THREE.Group(), n = sira(v), firin = /firin/.test(v.id);
    const pastel = don(['#d9bdb8', '#bfcabd', '#d8caa0', '#c4bccb', '#b9c5ca', '#d6bf9f', '#dcd0c4'], n), renk = don(['#7e5563', '#55706a', '#6e4f38', '#665d78', '#53697f', '#8a4a42', '#8a6444'], n);
    const o = { ortu: BEYAZ, sandalye: don(['#d0c8b8', renk, '#a8977a'], n) };
    zemin(g, 6.0, 6.0, don(['#cbc4b6', '#bfb29b'], n));
    if (firin) {
      // Taş fırın: yüksek baca, odun istifi, gevrek arabası
      const iki = n % 2 === 1, ust = bina(g, r, { x: -0.6, z: -1.6, w: 4.2, d: 2.6, kat: iki ? 2 : 1, katH: 1.05, siva: iki ? '#cfa988' : '#c8b995', doku: iki ? 'siva' : 'tas', cati: iki ? 'kirma' : 'yan', panjur: iki ? '#75553f' : null, dukkan: KOYU_AHSAP, bacasiz: true });
      baca(g, 1.0, ust, -2.3, 1.35, '#96604a');
      kutle(g, 2.2, 0.1, -1.5, 1.3, 0.9, 1.6, '#a0654b', { doku: 'tugla' });
      kubbe(g, 2.2, 1.0, -1.5, 0.62, 0.42, '#a87a60', { doku: 'tugla' }, 14);
      g.add(koy(cerceve(0.42, 0.3, 0.08, 0.1, '#7a4a38', true, { doku: 'tugla' }), 2.2, 0.46, -0.7));
      kemerLevha(g, 2.2, 0.46, -0.69, 0.42, 0.3, 0.04, AMPUL[0], AMPUL[1]);
      for (let i = 0; i < 14; i++) yatik(g, 2.05 + (i % 5) * 0.13 + (i > 9 ? 0.06 : 0), 0.17 + Math.floor(i / 5) * 0.12, 0.1, 0.06, 0.5, 'z', i % 3 ? '#85694c' : '#74593f', 5, { doku: 'kabuk' });
      tente(g, -1.1, 1.02, -0.28, 2.4, renk, 0.6);
      tabela(g, -1.1, 1.05, -0.24, 1.7, renk);
      const ax = -1.9, az = 1.5;
      blok(g, ax, 0.34, az, 0.95, 0.26, 0.5, '#8a4a42'); blok(g, ax, 0.6, az, 0.9, 0.02, 0.46, BEYAZ);
      for (const sx of [-0.43, 0.43]) for (const sz of [-0.21, 0.21]) blok(g, ax + sx, 0.6, az + sz, 0.03, 0.4, 0.03, KOYU);
      blok(g, ax, 1.0, az, 1.05, 0.05, 0.6, '#8a4a42');
      for (const s of [-0.3, 0.3]) for (const t of [-1, 1]) yatik(g, ax + s, 0.26, az + t * 0.27, 0.16, 0.03, 'z', KOYU, 10);
      for (let i = 0; i < 10; i++) { const s = ag(new THREE.TorusGeometry(0.085, 0.028, 4, 8), '#9a6a3c', DUZ); s.rotation.x = Math.PI / 2; g.add(koy(s, ax - 0.3 + (i % 4) * 0.2, 0.65 + Math.floor(i / 4) * 0.055, az + (i % 2) * 0.08)); }
      insan(g, ax, az - 0.5, r);
      sofralar(g, r, [[1.2, 1.4], [2.4, 1.5], [-0.9, 2.5], [0.6, 2.5], [2.0, 2.55]], o, '#d6cbb2');
    } else {
      // Yuvarlak köşeli köşe pastanesi
      const iki = n % 2 === 0, H = 1.05, ust = 0.1 + (iki ? 2 : 1) * H + (iki ? 0 : 0.25);
      const plan = (k) => { const p = [[-2.4, -1.6], [2.2, -1.6]]; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; p.push([1.0 + Math.cos(a) * 1.2, Math.sin(a) * 1.2]); } p.push([-2.4, 1.2]); return p.map(([x, z]) => [x * k, z * k]).reverse(); };
      const kat = (y, h, k, rk, d) => g.add(koy(IZ.kabarik(plan(k), h, rk, d || DUZ), 0, y, -1.2));
      kat(0.1, 0.3, 1.02, renk);
      kat(0.4, H - 0.4, 0.98, VITRIN[0], VITRIN[1]);
      kat(H, ust - H, 1, pastel, { doku: 'siva' });
      kat(H - 0.02, 0.09, 1.05, BEYAZ);
      kat(ust - 0.05, 0.08, 1.05, BEYAZ); kat(ust + 0.03, 0.14, 0.99, pastel, { doku: 'siva' });
      kutle(g, -0.1, 0.1, -2.45, 4.64, ust - 0.15, 0.85, pastel, { doku: 'siva' });
      for (let i = 0; i < 7; i++) blok(g, -2.32 + i * 0.55, 0.3, -0.03, 0.05, H - 0.32, 0.06, renk);
      for (let i = 0; i < 4; i++) blok(g, 2.17, 0.3, -2.4 + i * 0.4, 0.06, H - 0.32, 0.05, renk);
      kapi(g, -0.4, 0.1, -0.02, 0.44, 0.8, renk);
      if (iki) {
        for (let i = 0; i < 4; i++) pencere(g, -1.9 + i * 0.85, 0.42 + H, 0.0, 0.36, 0.5, 0, { kemerli: n % 4 === 0, denizlik: true, panjur: n % 4 ? renk : null });
        pencere(g, 2.2, 0.42 + H, -1.6, 0.36, 0.5, Math.PI / 2, { sade: true, denizlik: true });
        kirmaCati(g, -0.1, ust + 0.17, -1.4, 4.4, 0.5, 2.5, don(CATI, n));
      } else { klima(g, -1.4, ust + 0.03, -2.0); gunesIsitici(g, 0.6, ust + 0.03, -2.0); }
      tente(g, -1.6, 1.02, 0.02, 1.7, renk, 0.55); tente(g, 0.6, 1.02, 0.02, 1.3, renk, 0.55);
      tabela(g, -0.5, 1.1, 0.07, 1.8, renk);
      asmaLevha(g, 1.0, 1.35, -0.02, renk, (k, x, y, z) => { blok(k, x, y - 0.1, z, 0.02, 0.09, 0.2, BEYAZ); blok(k, x, y - 0.01, z, 0.02, 0.08, 0.13, pastel); });
      // Kaldırımdaki tatlı tezgâhı: dükkâna göre pasta, bomba ya da tepsi şambali
      blok(g, 1.75, 0.1, 0.65, 1.0, 0.4, 0.42, renk); blok(g, 1.75, 0.5, 0.65, 1.05, 0.03, 0.46, '#d9d5ca', { doku: 'mermer' });
      for (let i = 0; i < 8; i++) {
        const x = 1.4 + (i % 4) * 0.23, z = i > 3 ? 0.77 : 0.54;
        if (/bomba/.test(v.id)) g.add(koy(IZ.kure(0.085, '#a87848', DUZ), x, 0.6, z));
        else if (/sambali/.test(v.id)) blok(g, x, 0.53, z, 0.2, 0.09, 0.18, '#a8743c');
        else { direk(g, x, 0.53, z, 0.08, 0.07, don(['#d8c8b8', '#5d4030', '#c9a0a0'], i), 8); top(g, x, 0.62, z, 0.025, '#9a463b'); }
      }
      sofralar(g, r, [[-2.1, 1.3], [-0.6, 1.4], [0.6, 1.7], [-1.4, 2.4], [0.0, 2.55], [1.5, 2.5]], o, don([renk, '#d6cbb2'], n));
    }
    ayakliTabela(g, 2.6, 2.7);
    saksi(g, -2.75, 0.4, '#a8587c'); saksi(g, 2.75, 0.4, '#c9a352');
    P.lamba(g, -2.8, 0.1, 2.75, 1.3);
    return g;
  }

  // ---------- Sokak, çarşı, pazar, gece ----------
  function motosiklet(g, x, z, renk, ry) {
    const t = new THREE.Group();
    for (const s of [-0.24, 0.24]) yatik(t, s, 0.11, 0, 0.11, 0.05, 'z', '#2c2e30', 10);
    blok(t, 0, 0.13, 0, 0.32, 0.12, 0.1, renk); blok(t, -0.08, 0.25, 0, 0.26, 0.04, 0.1, KOYU); blok(t, -0.24, 0.27, 0, 0.18, 0.18, 0.2, renk);
    blok(t, 0.2, 0.14, 0, 0.03, 0.26, 0.03, CELIK); blok(t, 0.19, 0.39, 0, 0.03, 0.02, 0.24, KOYU);
    g.add(koy(t, x, 0.1, z, ry));
  }
  // Sandviççi büfesi: apartman altında açık tezgâh, tabureler
  function bufe(v, r) {
    const g = new THREE.Group(), n = sira(v), tek = n % 2 === 1, renk = don(['#8a4a42', '#a8854f', '#55706a', '#53697f', '#6c7c58', '#875f6f'], n), celik = '#a9adae';
    zemin(g, 6.0, 6.0, don(['#b5b0a4', '#bfb299', '#b0b2ae'], n));
    bina(g, r, { z: -1.75, w: 5.2, d: 2.2, kat: 2, katH: tek ? 1.1 : 0.95, siva: don(SIVA, n + 1), cati: tek ? 'duz' : 'kirma', cumba: tek ? don(SIVA, n + 4) : null, balkon: tek ? null : KOYU, panjur: tek ? null : don(PANJUR, n), dukkan: KOYU });
    kutle(g, -0.5, 0.1, -0.25, 3.4, 0.36, 0.55, renk); blok(g, -0.5, 0.46, -0.2, 3.5, 0.04, 0.68, celik, METAL);
    isikli(g, -1.2, 0.5, -0.32, 1.6, 0.22, 0.34, VITRIN); blok(g, -1.2, 0.72, -0.32, 1.66, 0.025, 0.4, celik, METAL);
    tente(g, -0.5, 1.02, -0.6, 3.7, renk, 1.15);
    tabela(g, -0.5, 0.96, -0.56, 2.6, KOYU);
    if (/kokorec/.test(v.id)) {
      // Közde dönen kokoreç
      blok(g, 0.55, 0.5, -0.2, 0.9, 0.12, 0.3, KOYU, METAL); isikli(g, 0.55, 0.6, -0.2, 0.8, 0.03, 0.2, AMPUL);
      yatik(g, 0.55, 0.74, -0.2, 0.065, 0.75, 'x', '#74452a', 8); yatik(g, 0.55, 0.74, -0.2, 0.012, 1.0, 'x', celik, 4);
    } else for (let i = 0; i < 9; i++) { const b = IZ.kure(0.075, '#b98d58', DUZ); b.scale.set(1.5, 0.7, 0.9); g.add(koy(b, 0.2 + (i % 5) * 0.2, 0.55 + (i > 4 ? 0.07 : 0), -0.2)); }
    for (let i = 0; i < 6; i++) { const x = -1.95 + i * 0.58; direk(g, x, 0.1, 0.45, 0.025, 0.24, KOYU, 4); direk(g, x, 0.33, 0.45, 0.1, 0.05, don([renk, '#8c8374'], i), 8); if (i % 3 === n % 3) insan(g, x, 0.45, r, 0.33); }
    // Ayaküstü masaları, istiflenmiş kasalar, kurye motosikleti
    for (const [x, z] of [[-1.8, 1.7], [0, 1.9], [1.8, 1.7], [-0.9, 2.6]]) { direk(g, x, 0.1, z, 0.03, 0.42, KOYU, 4); direk(g, x, 0.52, z, 0.22, 0.035, '#c9c4b6', 9); insan(g, x + 0.35, z, r); if (r() < 0.3) insan(g, x - 0.33, z + 0.12, r); }
    for (let i = 0; i < 5; i++) blok(g, 2.5 + (i % 2) * 0.06, 0.1 + i * 0.13, 0.1, 0.38, 0.12, 0.3, i % 2 ? '#7a5f45' : '#8a4a42');
    varil(g, 2.05, 0.1);
    motosiklet(g, 2.0, 2.7, renk, 0.4);
    P.agac(g, -2.65, 0.8, 0.7, don(YAPRAK, n));
    P.lamba(g, 2.75, 0.1, 2.2, 1.4);
    return g;
  }

  // Bir sıra bitişik dükkân; yüzleri +z, uzunluk x boyunca
  function dukkanSirasi(r, uzunluk, o) {
    const g = new THREE.Group(), H = 0.86;
    let x = -uzunluk / 2, i = o.i || 0;
    while (x < uzunluk / 2 - 0.4) {
      let w = 1.3 + r() * 0.5;
      if (uzunluk / 2 - x - w < 0.9) w = uzunluk / 2 - x;
      const kat = o.kat + (o.tekKat ? 0 : Math.floor(r() * 2)), siva = don(o.siva || SIVA, i * 2 + 1), c = x + w / 2, h = kat * H, renk = don(o.tente || TENTE, i * 3), dg = don(['#ded8ca', '#6b5a48', '#8a8d8a'], i);
      blok(g, c, 0.1, 0, w - 0.02, h, 1.5, siva, { doku: o.doku || 'siva' });
      vitrin(g, c, 0.1, 0.75, w - 0.4, 0.64, don([KOYU, KOYU_AHSAP, renk], i));
      for (let k = 1; k < kat; k++) {
        blok(g, c, 0.07 + k * H, 0, w, 0.05, 1.56, BEYAZ);
        for (const s of [-0.23, 0.23]) pencere(g, c + s * w, 0.34 + k * H, 0.75, 0.26, 0.42, 0, { kemerli: o.kemerli, sade: true, dograma: dg, malzeme: o.malzeme });
      }
      if (kat > 1 && i % 3 === 0) { blok(g, c, 0.05 + H, 0.92, w * 0.8, 0.06, 0.34, '#cfc8b8'); korkuluk(g, c, 1.07, w * 0.76, 0.11 + H, KOYU, 0, 0.26); }
      if (kat > 1 && i % 3 === 1) blok(g, c, 0.62 + H, 0.83, 0.28, 0.2, 0.16, '#d5d2c8');
      if (i % 3 !== 2) tente(g, c, 0.86, 0.77, w - 0.25, renk, 0.45); else tabela(g, c, 0.77, 0.82, w - 0.45, renk);
      if ((o.kiremit || i % 2) && !o.duz) besik(g, c, 0.1 + h, 0, 1.72, 0.4, w, don(CATI, i), Math.PI / 2);
      else { blok(g, c, 0.1 + h, 0, w, 0.1, 1.62, BEYAZ); blok(g, c, 0.2 + h, 0.74, w - 0.04, 0.14, 0.07, siva); if (i % 2) gunesIsitici(g, c, 0.2 + h, 0); else klima(g, c, 0.2 + h, -0.2); }
      // Arka cephe: kat başına bir pencere, altta servis kapısı
      for (let k = 0; k < kat; k++) g.add(koy(levha(k ? 0.34 : 0.4, k ? 0.4 : 0.62, k ? o.malzeme || CAM : ['#6f6a62', DUZ]), c + (k ? 0 : w * 0.2), 0.12 + k * (H + 0.2), -0.763, Math.PI));
      x += w; i++;
    }
    return g;
  }

  const MEYVE = ['#94473c', '#c39a4c', '#6a7d4c', '#54405e', '#b8763f', '#a8a65c'];
  function tezgah(g, r, x, z, renk, o) {
    o = o || {};
    blok(g, x, 0.1, z, 1.0, 0.3, 0.6, '#8a7152', AHSAP_O);
    for (const dx of [-0.25, 0.25]) {
      const c = sec(r, o.kumas ? TENTE : MEYVE);
      blok(g, x + dx, 0.4, z, 0.46, 0.07, 0.56, o.kumas ? c : '#7a6248');
      if (o.kumas) blok(g, x + dx, 0.47, z, 0.34, 0.08, 0.36, sec(r, TENTE));
      else for (let i = 0; i < 5; i++) top(g, x + dx - 0.13 + (i % 3) * 0.13, 0.48, z + (i > 2 ? 0.13 : -0.13), 0.075, c);
    }
    if (o.ortusuz) return;
    for (const s of [-0.48, 0.48]) for (const t of [-0.3, 0.42]) blok(g, x + s, 0.1, z + t, 0.03, t < 0 ? 1.1 : 0.93, 0.03, CELIK);
    const p = IZ.kutu(1.14, 0.025, 0.98, renk, DUZ);
    p.rotation.x = 0.23;
    g.add(koy(p, x, 1.13, z + 0.06));
    blok(g, x, 0.93, z + 0.54, 1.14, 0.1, 0.02, renk);
  }

  function sokak(v, r) {
    if (/kokorec|kumru|bufe/.test(v.id)) return bufe(v, r);
    const g = new THREE.Group(), havra = v.id === 'havra-sokagi';
    zemin(g, 6.6, 7.0, havra ? '#a3967e' : '#bdb6a8', havra ? 'tas' : 'parke');
    serit(g, 0, 0, havra ? 1.5 : 1.9, 6.8, havra ? '#b0a388' : '#cdc5b3', 'parke');
    for (const s of [-1, 1]) g.add(koy(dukkanSirasi(r, 6.6, { kat: havra ? 1 : 2, i: s > 0 ? 0 : 4, kiremit: havra, siva: havra ? ['#c8b995', '#d3c094', '#b39a76', '#cfa988'] : null, kemerli: havra }), s * 2.4, 0, 0, -s * Math.PI / 2));
    if (havra) {
      // Sebze-meyve tezgâhları ve sokağa gerilmiş bezler
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const t = new THREE.Group(); tezgah(t, r, 0, 0, '', { ortusuz: true }); g.add(koy(t, s * 0.95, 0, -2.4 + i * 1.6, -s * Math.PI / 2)); }
      for (let i = 0; i < 4; i++) { const b = IZ.kutu(3.0, 0.02, 0.9, don(['#d9cfb8', '#9a6a58', '#c4ae80', '#7f979e'], i), DUZ); b.rotation.z = (i % 2 ? 1 : -1) * 0.1; g.add(koy(b, 0, 1.6, -2.4 + i * 1.6)); }
    } else {
      for (let i = 0; i < 3; i++) P.agac(g, 0, -2.3 + i * 2.3, 0.62, don(YAPRAK, i));
      for (const z of [-1.15, 1.15]) P.bank(g, 0, 0.1, z, 0);
      for (let i = 0; i < 3; i++) ampuller(g, [-1.6, 2.2, -2.6 + i * 2.4], [1.6, 2.2, -2.0 + i * 2.4], 5, 0.25);
    }
    kalabalik(g, r, 5, 0, 0, 1.0, 6);
    return g;
  }

  function neonCerceve(g, x, y, z, w, h, renk) {
    for (const s of [-1, 1]) isikli(g, x + s * w / 2, y, z, 0.035, h, 0.035, renk);
    for (const k of [0, h]) isikli(g, x, y + k, z, w + 0.035, 0.035, 0.035, renk);
    isikli(g, x, y + h * 0.45, z, w * 0.65, 0.045, 0.035, renk);
  }

  function gece(v, r) {
    const g = new THREE.Group(), n = sira(v), neon = don(NEON, n);
    if (/sokagi|kucukpark/.test(v.id)) {
      // Eğlence sokağı: karşılıklı barlar, sokağa taşan masalar
      const eski = /sokagi/.test(v.id);
      zemin(g, 6.6, 7.0, '#8b8680', 'tas');
      for (const s of [-1, 1]) {
        g.add(koy(dukkanSirasi(r, 6.6, { malzeme: VITRIN, kat: eski ? 1 : 2, i: s > 0 ? 1 : 5, kiremit: eski, siva: eski ? ['#c79a7c', '#b3bcc1', '#cfa988', '#b7c0ba'] : ['#7d868d', '#9f8f97', '#8d9892', '#b5a488'] }), s * 2.4, 0, 0, -s * Math.PI / 2));
        for (let i = 0; i < 3; i++) { isikli(g, s * 1.42, 1.0, -2.3 + i * 2.1, 0.05, 0.4, 0.05, neon); blok(g, s * 1.46, 0.95, -2.3 + i * 2.1, 0.035, 0.5, 0.34, KOYU); }
        for (let i = 0; i < 4; i++) masa(g, s * 0.95, -2.4 + i * 1.55, r, { aci: Math.PI / 2, ortu: don(['#6b5a48', '#8c8374'], i), sandalye: KOYU, dolu: 0.6 });
      }
      for (let i = 0; i < 4; i++) ampuller(g, [-1.6, 1.8, -2.7 + i * 1.7], [1.6, 1.8, -2.2 + i * 1.7], 6, 0.3);
      kalabalik(g, r, 2, 0, 0, 0.5, 6);
      return g;
    }
    zemin(g, 6.2, 6.2, don(['#85817b', '#978b7b', '#787d81'], n), 'tas');
    if (/hayal|ooze|645/.test(v.id)) {
      // Canlı müzik mekânı: penceresiz depo kütlesi, ışıklı saçak, kuyruk bariyerleri
      const h = 2.1 + (n % 3) * 0.25, tugla = /hayal/.test(v.id), govde = tugla ? '#7f5444' : /ooze/.test(v.id) ? '#4a4e52' : '#6b645d', dk = { doku: tugla ? 'tugla' : 'beton' };
      kutle(g, 0, 0.1, -1.4, 5.2, h, 3.0, govde, dk);
      blok(g, 0, 0.1 + h, -1.4, 5.35, 0.1, 3.15, KOYU);
      for (let i = 0; i < 6; i++) blok(g, -2.52 + i * 1.008, 0.1, 0.12, 0.14, h, 0.1, govde, dk);
      kutle(g, 0, 1.05, 0.5, 3.0, 0.42, 0.85, KOYU);
      isikli(g, 0, 1.13, 0.9, 2.8, 0.26, 0.08, VITRIN);
      for (let i = 0; i < 9; i++) blok(g, -1.1 + i * 0.27, 1.17, 0.95, i % 3 ? 0.12 : 0.18, 0.16, 0.02, KOYU);
      for (let i = 0; i < 12; i++) top(g, -1.4 + i * 0.255, 1.02, 0.86, 0.04, AMPUL[0], AMPUL[1]);
      for (const s of [-0.36, 0.36]) kapi(g, s, 0.1, 0.1, 0.56, 0.84, '#5a3230');
      neonCerceve(g, 0, 1.62, 0.2, 2.0, h - 1.75, neon);
      for (const s of [-1, 1]) for (const k of [0, 1]) { const x = s * (1.51 + k * 0.52); blok(g, x, 0.35, 0.12, 0.4, 0.56, 0.03, KOYU); blok(g, x, 0.38, 0.14, 0.34, 0.5, 0.03, don(TENTE, n + s + k * 2 + 2)); }
      klima(g, -1.8, h + 0.2, -2.2); klima(g, 1.2, h + 0.2, -2.0); direk(g, 2.0, h + 0.2, -2.2, 0.16, 0.6, '#9a9d9e', 8, METAL);
      blok(g, 2.68, 0.1, -1.4, 0.16, h * 0.8, 0.5, '#9a9d9e', METAL);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { direk(g, s * 0.8, 0.1, 1.1 + i * 0.55, 0.02, 0.36, '#a08a58', 5); if (i) blok(g, s * 0.8, 0.4, 0.83 + i * 0.55, 0.025, 0.03, 0.55, '#6e3338'); }
      kalabalik(g, r, 8, 0, 1.9, 1.0, 1.8);
      for (const x of [-2.2, 2.2]) for (const z of [1.3, 2.4]) { varil(g, x, z); insan(g, x + 0.35, z, r); }
      motosiklet(g, -1.4, 2.75, '#5a3230', 1.2);
      return g;
    }
    // Pub: koyu ahşap cephe, asma levha, fıçı masalar
    const m = n % 3, sarap = /wine/.test(v.id), on = m === 1 ? 0.1 : -0.1;
    const govde = don(['#84584a', '#c8b995', '#cfc8b8', '#7d867c', '#96604a'], n), ahsap = sarap ? '#5a3a40' : don(['#3c4f44', '#573a34', '#3a4a5a', '#4a3829'], n);
    const w = m === 2 ? 3.6 : 4.8, x0 = m === 2 ? -0.9 : 0, ny = m === 1 ? 1.5 : 1.36;
    bina(g, r, { x: x0, z: on - 1.4, w, d: 2.8, kat: m === 1 ? 1 : 2, katH: m === 1 ? 1.25 : 0.98, siva: govde, doku: govde[1] === '8' || govde[1] === '9' ? 'tugla' : 'siva', cati: m === 1 ? 'besik' : m === 2 ? 'duz' : 'kirma', catiH: 1.1, catiRenk: m === 1 ? '#5f6468' : don(CATI, n), bacasiz: m === 1 });
    blok(g, x0, 0.1, on + 0.05, w - 0.3, 0.92, 0.12, ahsap, AHSAP_O);
    for (const s of [-1, 1]) {
      const px = x0 + s * w * 0.27, pw = w * 0.27;
      pencere(g, px, 0.4, on + 0.11, pw, 0.46, 0, { cerceve: ahsap, dograma: '#a08a58' });
      for (const k of [-0.25, 0.25]) blok(g, px + k * pw, 0.41, on + 0.15, 0.025, 0.44, 0.03, '#a08a58');
      saksi(g, px, on + 0.4, don(CICEK, n));
    }
    kapi(g, x0, 0.1, on + 0.11, 0.42, 0.78, ahsap, true);
    blok(g, x0, 1.02, on + 0.1, w - 0.2, 0.05, 0.28, ahsap); tabela(g, x0, 1.07, on + 0.2, w * 0.6, KOYU);
    neonCerceve(g, x0, ny + 0.06, on + (m === 1 ? 0.24 : 0.13), m === 1 ? 0.9 : w * 0.3, 0.36, neon);
    if (m === 2) { pergola(g, r, 1.95, -1.3, 1.9, 2.4, 1.25, KOYU_AHSAP, sarap); for (const z of [-2.0, -0.8]) { varil(g, 1.95, z); insan(g, 1.55, z, r); } }
    // Levha simgesi: yonca, yelken, kemik, kadeh ya da bira
    asmaLevha(g, x0 + w / 2 - 0.25, 1.2, on + 0.05, ahsap, (k, x, y, z) => {
      if (/molly/.test(v.id)) [[0, 0.07], [-0.07, -0.03], [0.07, -0.03]].forEach(([a, b]) => top(k, x, y + b, z + a, 0.06, '#7f9a68'));
      else if (/kalyon/.test(v.id)) { blok(k, x, y - 0.1, z, 0.02, 0.05, 0.22, '#a07848'); blok(k, x, y - 0.03, z, 0.02, 0.15, 0.14, BEYAZ); }
      else if (/dog/.test(v.id)) { blok(k, x, y - 0.02, z, 0.02, 0.05, 0.18, BEYAZ); for (const a of [-0.1, 0.1]) for (const b of [-0.02, 0.05]) top(k, x, y + b, z + a, 0.04, BEYAZ); }
      else if (sarap) { top(k, x, y + 0.05, z, 0.08, '#8a3f50'); blok(k, x, y - 0.12, z, 0.02, 0.13, 0.02, BEYAZ); blok(k, x, y - 0.13, z, 0.02, 0.02, 0.1, BEYAZ); }
      else { blok(k, x, y - 0.1, z, 0.02, 0.16, 0.12, '#b8924e'); blok(k, x, y + 0.06, z, 0.02, 0.04, 0.14, BEYAZ); }
    });
    if (/kalyon/.test(v.id)) { direk(g, 2.6, 0.1, 0.5, 0.04, 2.3, KOYU_AHSAP, 6); blok(g, 2.6, 1.7, 0.5, 0.9, 0.035, 0.035, KOYU_AHSAP); for (const s of [-0.45, 0.45]) tel(g, [2.6 + s, 1.72, 0.5], [2.6, 2.35, 0.5], 0); }
    [[-2.2, 1.2], [-0.9, 1.4], [0.9, 1.4], [2.2, 1.2], [-1.6, 2.4], [0, 2.5], [1.6, 2.4]].forEach(([x, z], i) => { if (i % 2) masa(g, x, z, r, { ortu: '#7a6248', sandalye: ahsap, dolu: 0.6 }); else { varil(g, x, z); direk(g, x, 0.6, z, 0.25, 0.04, '#94795a', 9, AHSAP_O); insan(g, x + 0.36, z, r); } });
    for (const x of [-2.75, 2.75]) direk(g, x, 0.1, 2.85, 0.03, 1.8, KOYU, 5);
    ampuller(g, [-2.75, 1.9, 2.85], [2.75, 1.9, 2.85], 10, 0.3);
    ampuller(g, [-2.75, 1.9, 2.85], [x0 - w / 2, 1.8, 0.1], 6, 0.2);
    return g;
  }

  // Altı boş yay çatı ve kemer kaburgaları (açıklık x, uzunluk z)
  function tonozKabuk(g, x, y, z, w, h, d, renk, kaburga, malzeme) {
    const geo = new THREE.CylinderGeometry(1, 1, d, 12, 1, true, -Math.PI / 2, Math.PI);
    geo.rotateX(-Math.PI / 2);
    geo.computeBoundingBox();
    if (geo.boundingBox.max.y < 0.5) geo.rotateZ(Math.PI);
    geo.scale(w / 2, h, 1);
    const ic = geo.clone().scale(0.97, 0.94, 1), ind = ic.index.array;
    for (let i = 0; i < ind.length; i += 3) { const t = ind[i]; ind[i] = ind[i + 1]; ind[i + 1] = t; }
    ic.attributes.normal.array.forEach((n, i, a) => { a[i] = -n; });
    for (const q of [geo, ic]) g.add(koy(ag(q, renk, malzeme || METAL), x, y, z));
    const n = Math.max(1, Math.round(d / 1.6));
    for (let k = 0; k <= n; k++) { const t = ag(new THREE.TorusGeometry(1, 0.035, 4, 12, Math.PI), kaburga, DUZ); t.scale.set(w / 2, h, 1); g.add(koy(t, x, y, z - d / 2 + 0.05 + (k / n) * (d - 0.1))); }
  }

  function pazar(v, r) {
    const g = new THREE.Group(), id = v.id;
    zemin(g, 6.8, 6.6, '#aca79b', 'beton');
    if (/yukarikoy/.test(id)) {
      // Köy meydanı: ulu çınar, taş çeşme, ahşap tezgâhlar
      bina(g, r, { x: -1.8, z: -2.3, w: 2.6, d: 1.6, kat: 2, katH: 0.88, siva: '#b9ab8c', doku: 'moloz', panjur: '#56705f' });
      bina(g, r, { x: 1.3, z: -2.4, w: 2.2, d: 1.4, kat: 1, siva: '#d3c7ac', doku: 'moloz', cati: 'yan', panjur: '#5c7486' });
      P.agac(g, 0, 0.1, 1.9, YAPRAK[1]);
      direk(g, 0, 0.1, 0.1, 0.75, 0.2, '#b9ab8c', 12, TAS);
      blok(g, 2.85, 0.1, -2.3, 0.7, 1.0, 0.3, '#b9ab8c', TAS); blok(g, 2.85, 0.1, -1.98, 0.7, 0.24, 0.4, '#a89c84', TAS); blok(g, 2.85, 0.32, -1.98, 0.56, 0.05, 0.28, SU, { doku: 'cam' });
      for (const [x, z, a] of [[-2.4, -0.5, 1.2], [-2.3, 1.1, 0.9], [-1.0, 2.3, 0.2], [0.6, 2.4, 0], [2.1, 1.6, -0.8], [2.5, 0.1, -1.4]]) { const t = new THREE.Group(); tezgah(t, r, 0, 0, sec(r, ['#cfc4aa', '#b5a27e', '#c4ae80'])); g.add(koy(t, x, 0, z, a)); }
      kalabalik(g, r, 8, 0, 1.2, 3.2, 1.2);
      return g;
    }
    const kumas = /bostanli|ozkanlar/.test(id), acik = /bostanli/.test(id);
    [-2.3, -0.75, 0.8, 2.35].forEach((z, k) => {
      for (let i = 0; i < 5; i++) if (!(k === 1 && i === 2)) tezgah(g, r, -2.5 + i * 1.25, z, don(['#d9cfb8', '#94493d', '#6b8390', '#c4ae80', '#6c7c58'], i * 3 + k), { kumas: kumas && k % 2 === 1, ortusuz: !acik });
      kalabalik(g, r, 3, 0, z + 0.7, 5.4, 0.2);
    });
    if (/ozkanlar/.test(id)) {
      // Çevre yolu viyadüğü
      for (const x of [-2.6, 0, 2.6]) { kutle(g, x, 0.1, -0.02, 0.45, 2.2, 0.8, '#aeaba2', BETON); blok(g, x, 2.2, -0.02, 0.55, 0.28, 3.6, '#a5a299', BETON); }
      blok(g, 0, 2.48, -0.02, 6.8, 0.26, 3.9, '#b8b5ac', BETON);
      blok(g, 0, 2.74, -0.02, 6.8, 0.03, 3.4, '#5b5e61', { doku: 'asfalt' });
      for (const s of [-1, 1]) { blok(g, 0, 2.74, -0.02 + s * 1.85, 6.8, 0.2, 0.12, '#c4c1b8', BETON); blok(g, 0, 2.98, -0.02 + s * 1.85, 6.8, 0.03, 0.03, CELIK); }
      for (let i = 0; i < 7; i++) blok(g, -3 + i, 2.765, -0.02, 0.45, 0.02, 0.05, '#d8d4c8');
      for (const [x, z, c] of [[-1.8, 0.8, 0], [0.9, 0.8, 1], [0.2, -0.85, 3], [2.4, -0.85, 4]]) { const t = new THREE.Group(); P.araba(t, 0, 0, ARABA[c], 0); g.add(koy(t, x, 2.67, z)); }
      for (const x of [-1.5, 1.5]) P.lamba(g, x, 2.77, -1.7, 1.1);
    } else if (/buca/.test(id)) {
      // Kemer çatılı kapalı pazar
      for (const x of [-3.1, 0, 3.1]) { for (const z of [-3.0, 0, 3.0]) direk(g, x, 0.1, z, 0.07, 1.9, '#8a5f48', 6); blok(g, x, 1.9, 0, 0.1, 0.12, 6.4, '#8a5f48'); }
      for (const s of [-1, 1]) tonozKabuk(g, s * 1.56, 2.0, 0, 3.1, 0.8, 6.5, '#b9bdbd', '#8a5f48');
    } else if (/bozyaka/.test(id)) {
      // Testere dişli, ışıklıklı çatı
      for (const x of [-3.1, 3.1]) { for (const z of [-3.0, -1, 1, 3.0]) blok(g, x, 0.1, z, 0.13, 1.85, 0.13, '#5c7486'); blok(g, x, 1.9, 0, 0.12, 0.12, 6.4, '#5c7486'); }
      for (let i = 0; i < 4; i++) { const z = -2.4 + i * 1.6, p = IZ.kutu(6.7, 0.06, 1.72, '#b4b9ba', METAL); p.rotation.x = 0.36; g.add(koy(p, 0, 2.3, z)); isikli(g, 0, 2.02, z - 0.76, 6.5, 0.52, 0.04, VITRIN); for (let k = 0; k < 8; k++) blok(g, -3.2 + k * 0.914, 2.02, z - 0.78, 0.05, 0.54, 0.06, '#8a8f90'); }
    } else {
      // Açık pazar: direkler arasına gerili brandalar
      for (const x of [-3.1, 3.1]) { for (const z of [-3, 3]) direk(g, x, 0.1, z, 0.04, 2.0, CELIK, 6); P.lamba(g, x, 0.1, 0, 2.2); }
      for (const [c, x, a] of [['#d9cfb8', -2.1, 0.12], ['#c4ae80', 2.1, -0.12]]) for (const z of [-1.9, 1.3]) { const b = IZ.kutu(1.9, 0.02, 2.6, c, DUZ); b.rotation.set(z > 0 ? 0.05 : -0.05, 0, a); g.add(koy(b, x, 1.85, z)); }
      for (const z of [-3, 3]) tel(g, [-3.1, 2.05, z], [3.1, 2.05, z], 0.2);
    }
    return g;
  }

  function carsi(v, r) {
    const g = new THREE.Group(), moda = /kemalettin/.test(v.id);
    zemin(g, 7.0, 6.8, moda ? '#b7ad99' : '#bdb6a8');
    serit(g, 0, 0, 1.9, 6.6, '#cdc5b3', 'parke');
    // Moda merkezi: kesme taş, kemerli I. Ulusal Mimarlık cepheleri; Karşıyaka: palmiyeli yaya çarşısı
    for (const s of [-1, 1]) g.add(koy(dukkanSirasi(r, 6.4, moda ? { kat: 2, i: s > 0 ? 0 : 3, siva: ['#c8b995', '#bfae88', '#d3c7ac'], doku: 'tas', kemerli: true, tente: ['#6e3f42', '#47596a', '#a08a58'], duz: true } : { kat: 2, i: s > 0 ? 2 : 6 }), s * 2.5, 0, 0, -s * Math.PI / 2));
    if (moda) {
      // Podyum ve kıyafet mankenleri
      serit(g, 0, 0, 0.8, 5.6, '#6e3f42', 'duz', 0.13);
      for (let i = 0; i < 3; i++) {
        const z = -2.2 + i * 2.2, x = i % 2 ? 0.55 : -0.55;
        direk(g, x, 0.13, z, 0.12, 0.03, KOYU, 8); direk(g, x, 0.15, z, 0.012, 0.2, CELIK, 4);
        g.add(koy(IZ.torna([[0.001, 0], [0.16, 0], [0.06, 0.22], [0.09, 0.36], [0.03, 0.43], [0.001, 0.44]], 9, don(TENTE, i * 2 + 1), DUZ), x, 0.2, z));
      }
      for (let i = 0; i < 3; i++) ampuller(g, [-1.7, 2.4, -2.4 + i * 2.4], [1.7, 2.4, -2.4 + i * 2.4], 6, 0.3);
    } else {
      for (let i = 0; i < 3; i++) P.palmiye(g, 0, 0.1, -2.3 + i * 2.3, 1.0);
      for (const z of [-1.8, 0, 1.8]) { P.bank(g, 0, 0.1, z, 0); tarh(g, r, 0, z + 0.32, 0.8, 0.22, 7); }
      for (const s of [-1, 1]) blok(g, s * 1.25, 0.1, 3.2, 0.14, 1.9, 0.14, CELIK);
      blok(g, 0, 1.95, 3.2, 2.7, 0.1, 0.16, CELIK); tabela(g, 0, 2.05, 3.2, 2.2, '#55706a');
    }
    kalabalik(g, r, 2, 0, 0, 1.5, 5.8);
    P.lamba(g, 1.1, 0.1, -3.0, 1.5); P.lamba(g, -1.1, 0.1, 2.4, 1.5);
    return g;
  }

  // ---------- Alışveriş merkezleri ----------
  function otopark(g, r, x, z, w, cift) {
    serit(g, x, z, w, cift ? 1.9 : 1.2, '#66686a', 'asfalt');
    const n = Math.floor(w / 0.62);
    let kalan = cift || w > 5.5 ? 3 : 2;
    for (let i = 0; i <= n; i++) blok(g, x - (n * 0.62) / 2 + i * 0.62, 0.135, z, 0.03, 0.015, cift ? 1.8 : 1.1, '#cfccc2');
    for (let i = 0; i < n; i++) if (kalan && r() < 0.6) { kalan--; P.araba(g, x - (n * 0.62) / 2 + (i + 0.5) * 0.62, z + (cift ? 0.45 : 0), sec(r, ARABA), Math.PI / 2); }
  }
  // Panel derzli, vitrinli mağaza kütlesi; ön yüzü +z
  function magazaKutlesi(g, x, z, w, d, h, renk, atla) {
    kutle(g, x, 0.1, z, w, h, d, renk, BETON);
    const n = Math.max(2, Math.round(w / 0.9)), px = (i) => x - w / 2 + ((i + 0.5) * w) / n;
    for (let i = 1; i < n; i++) blok(g, x - w / 2 + (i * w) / n, 0.1, z + d / 2 + 0.01, 0.025, h, 0.04, '#a29d92');
    for (let i = 0; i < n; i++) if (!atla || Math.abs(px(i) - x) > atla) {
      vitrin(g, px(i), 0.1, z + d / 2, w / n - 0.2, 0.7, KOYU);
      if (i % 2 === 0) tabela(g, px(i), h - 0.38, z + d / 2 + 0.04, w / n - 0.3, don(['#5a4a44', '#47596a', '#7c504a', '#4f5f52'], i));
    }
    blok(g, x, 0.1 + h, z, w + 0.1, 0.12, d + 0.1, '#cfcac0');
    // Arkada yükleme kapıları ve havalandırma ızgaraları
    for (let i = 0; i < n; i++) { blok(g, px(i), 0.1, z - d / 2, w / n - 0.35, i % 2 ? 0.75 : 0.62, 0.06, i % 2 ? '#8d9294' : '#6f7476'); if (i % 2) blok(g, px(i), h - 0.45, z - d / 2, 0.5, 0.25, 0.05, '#5a5e60'); }
    blok(g, x, 0.86, z + d / 2 + 0.16, w, 0.05, 0.36, '#8d9294', DUZ);
  }
  function catiMakineleri(g, r, x, z, w, d, y, n) {
    for (let i = 0; i < n; i++) { const px = x + ((i + 0.5) / n - 0.5) * w, pz = z + (r() - 0.5) * d; if (i % 3 === 2) yatik(g, px, y + 0.1, pz, 0.09, 0.7, 'z', '#a4a8a9', 8, DUZ); else klima(g, px, y, pz); }
  }
  // Çelik kaburgalı cam tonoz; uzunluk z
  function camTonoz(g, x, y, z, w, h, d) {
    tonozCati(g, x, y, z, w, h, d, VITRIN[0], VITRIN[1]);
    const n = Math.max(2, Math.round(d / 0.8));
    for (let i = 0; i <= n; i++) { const t = ag(new THREE.TorusGeometry(1, 0.03, 3, 9, Math.PI), '#c4c7c6', DUZ); t.scale.set(w / 2 + 0.01, h + 0.01, 1); g.add(koy(t, x, y, z - d / 2 + (i * d) / n)); }
    blok(g, x, y + h - 0.01, z, 0.05, 0.04, d, '#c4c7c6');
  }
  function camCephe(g, x, y, z, w, h, d, nx, ny) {
    isikli(g, x, y, z, w, h, d, VITRIN);
    for (let i = 0; i <= nx; i++) blok(g, x - w / 2 + (i * w) / nx, y, z, 0.04, h, d + 0.06, '#c4c7c6');
    for (let i = 1; i <= ny; i++) blok(g, x, y + (i * h) / ny - 0.02, z, w + 0.05, 0.04, d + 0.05, '#c4c7c6');
  }

  // Her merkezin kütle dili
  const AVM = {
    'izmirpark-avm': { tip: 'kutu', renk: '#c9c4b8', vurgu: '#7c504a' },
    'agora-avm': { tip: 'kavis', renk: '#cdc2ac', vurgu: '#96604a' },
    'palmiye-avm': { tip: 'kutu', renk: '#d0cdbf', vurgu: '#5f7464' },
    'ege-park-balcova': { tip: 'tonoz', renk: '#bfc3c0', vurgu: '#53697f' },
    'ozdilek-izmir': { tip: 'otel', renk: '#d4cfc4', vurgu: '#5c7486' }
  };
  function avm(v, r) {
    const g = new THREE.Group(), o = AVM[v.id] || { tip: 'kutu', renk: '#cbc6ba', vurgu: '#53697f' }, T = o.tip, palmiyeli = /palmiye|ege-park/.test(v.id);
    zemin(g, 7.0, 7.0, '#b3afa6', 'parke');
    if (T === 'kutu') {
      // Panel cepheli kapalı merkez, ortada cam giriş atriyumu
      magazaKutlesi(g, 0, -1.4, 6.3, 3.6, 1.9, o.renk, 0.9);
      camCephe(g, 0, 0.1, 0.45, 1.8, 2.3, 0.5, 4, 4);
      blok(g, 0, 2.4, 0.45, 2.1, 0.12, 0.9, o.vurgu); tabela(g, 0, 2.52, 0.6, 1.7, o.vurgu);
      if (palmiyeli) {
        direk(g, 0, 2.1, -1.4, 1.1, 0.2, '#c9c5ba', 16); kubbe(g, 0, 2.3, -1.4, 1.05, 0.6, VITRIN[0], VITRIN[1], 16);
        for (let i = 0; i < 4; i++) { const t = ag(new THREE.TorusGeometry(1.06, 0.025, 4, 14, Math.PI), '#c4c7c6', DUZ); t.scale.y = 0.58; t.rotation.y = (i * Math.PI) / 4; g.add(koy(t, 0, 2.3, -1.4)); }
      } else { blok(g, -1.6, 2.12, -1.5, 2.4, 0.5, 1.7, '#b5b0a5', BETON); blok(g, 1.8, 2.12, -1.8, 1.6, 0.35, 1.2, '#b5b0a5', BETON); }
      catiMakineleri(g, r, 0, -2.75, 5.4, 0.3, 2.12, 5);
    } else if (T === 'kavis') {
      // Kavisli kat bantları, cam cephe ve üstte cam tonoz
      const kat = 2;
      const yay = (k, s) => { const p = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * (i / 14); p.push([Math.cos(a) * 3.2 * k, Math.sin(a) * 1.9 * k - s * 0.25]); } return p; };
      const plan = (k, s) => yay(k, s).concat([[-3.2 * k, -1.7], [3.2 * k, -1.7]]).reverse();
      for (let k = 0; k < kat; k++) {
        const s = 1 - k * 0.13, y = 0.1 + k * 0.85, on = yay(s * 0.955, k);
        g.add(koy(IZ.kabarik(plan(s * 0.94, k), 0.85, VITRIN[0], VITRIN[1]), 0, y, -1.3));
        g.add(koy(IZ.kabarik(plan(s, k), 0.24, o.renk, BETON), 0, y + 0.7, -1.3));
        for (let i = 1; i < 14; i++) { blok(g, on[i][0], y, on[i][1] - 1.3, 0.05, 0.72, 0.05, '#c9c6bc'); }
      }
      const cy = 0.14 + kat * 0.85;
      camTonoz(g, 0, cy, -1.5, 1.4, 0.55, 2.4);
      catiMakineleri(g, r, 0, -2.4, 4, 0.4, cy, 4);
      camCephe(g, 0, 0.1, 0.6, 1.3, 1.5, 0.3, 3, 3); tabela(g, 0, 1.62, 0.7, 1.5, o.vurgu);
    } else if (T === 'tonoz') {
      // Uzun gövde üstünde cam tonozlu çarşı omurgası
      const h = 1.8;
      magazaKutlesi(g, 0, -1.5, 6.3, 3.4, h, o.renk, 0.95);
      for (const s of [-1, 1]) tonozCati(g, s * 2.1, h + 0.2, -1.5, 1.9, 0.35, 3.3, '#a9adab', DUZ);
      blok(g, 0, 0.1, -0.9, 2.0, h + 0.5, 4.0, o.renk, BETON);
      camTonoz(g, 0, h + 0.6, -0.9, 1.9, 0.7, 4.0);
      camCephe(g, 0, 0.1, 1.08, 1.7, h + 0.1, 0.12, 4, 4);
      tabela(g, 0, h + 0.24, 1.14, 1.6, o.vurgu);
    } else {
      // Alçak merkez ve yanında balkonlu otel
      const kat = 7, tx = -2.0, tz = -1.9, H = 0.62, u = kat * H + 1.0;
      magazaKutlesi(g, 0.9, -1.3, 4.5, 3.4, 1.6, o.renk);
      kutle(g, tx, 0.1, tz, 2.3, kat * H + 0.9, 2.0, o.renk, { doku: 'siva' });
      for (let k = 0; k < kat; k++) {
        const y = 0.95 + k * H;
        blok(g, tx, y - 0.05, tz, 2.38, 0.06, 2.08, '#e0dbd0');
        for (let i = 0; i < 3; i++) {
          const x = tx - 0.72 + i * 0.72;
          pencere(g, x, y + 0.06, tz + 1, 0.5, 0.44, 0, { sade: true, cerceve: o.renk }); blok(g, x, y - 0.03, tz + 1.12, 0.62, 0.05, 0.28, '#e0dbd0'); isikli(g, x, y + 0.02, tz + 1.25, 0.62, 0.18, 0.02, VITRIN);
          g.add(koy(levha(0.6, 0.44, CAM), x, y + 0.06, tz - 1.03, Math.PI));
        }
        for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g.add(koy(levha(0.7, 0.44, CAM), tx + s * 1.18, y + 0.06, tz - 0.45 + i * 0.9, s * Math.PI / 2));
      }
      blok(g, tx, u, tz, 2.4, 0.16, 2.1, BEYAZ); blok(g, tx, u + 0.16, tz - 0.2, 1.1, 0.35, 0.9, '#b5b0a5', BETON); tabela(g, tx, u + 0.16, tz + 0.95, 1.6, o.vurgu);
      camCephe(g, 1.2, 0.1, 0.55, 1.4, 1.75, 0.4, 3, 3); blok(g, 1.2, 1.85, 0.6, 1.7, 0.08, 0.8, o.vurgu); tabela(g, 1.2, 1.93, 0.8, 1.4, o.vurgu);
      catiMakineleri(g, r, 1.2, -2.2, 3.2, 0.6, 1.82, 4);
    }
    // Önde otopark ya da bahçe, totem levha
    otopark(g, r, -0.3, 2.75, 5.6, false);
    blok(g, 3.15, 0.1, 2.75, 0.4, 1.6, 0.12, KOYU); tabela(g, 3.15, 1.3, 2.8, 0.44, o.vurgu); tabela(g, 3.15, 0.9, 2.8, 0.4, '#8c8374');
    for (const x of [-3.15, 3.0]) if (palmiyeli) P.palmiye(g, x, 0.1, 1.6, 0.75); else P.agac(g, x, 1.85, 0.45, don(YAPRAK, x < 0 ? 1 : 0));
    kalabalik(g, r, 3, 0, 1.8, 4.6, 0.4);
    return g;
  }

  // Açık sokaklı outlet: alçak mağazalarla çevrili avlu ve otopark
  function outlet(v, r) {
    const g = new THREE.Group(), n = sira(v), vurgu = don(['#7c504a', '#53697f', '#5f7464'], n), siva = don([['#d3c094', '#c9a284', '#e3dccd', '#b7c0ba'], ['#c9c4b8', '#b3bcc1', '#d6d2c8'], ['#cfa988', '#d8c9a8', '#c3a18a']], n);
    zemin(g, 7.0, 7.0, '#b9b3a7', 'parke');
    const o = (i) => ({ kat: 1, i, kiremit: n !== 1, duz: n === 1, siva });
    g.add(koy(dukkanSirasi(r, 6.4, o(n)), 0, 0, -2.55));
    for (const s of [-1, 1]) g.add(koy(dukkanSirasi(r, 3.0, o(n + 3 + s)), s * 2.6, 0, -0.1, -s * Math.PI / 2));
    serit(g, 0, -0.2, 3.0, 3.0, '#cdc5b3', 'parke');
    if (n === 0) {
      // Saat kuleli küçük meydan
      kutle(g, 0, 0.1, -0.2, 0.6, 2.3, 0.6, TASR, TAS); blok(g, 0, 1.65, -0.2, 0.7, 0.06, 0.7, BEYAZ); kirmaCati(g, 0, 2.4, -0.2, 0.85, 0.5, 0.85, CATI[0]);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, m = ag(new THREE.CircleGeometry(0.18, 14), VITRIN[0], VITRIN[1]); g.add(koy(m, Math.sin(a) * 0.32, 2.05, -0.2 + Math.cos(a) * 0.32, a)); }
    } else if (n === 1) {
      // Çelik direkli membran örtüler
      for (const z of [-0.95, 0.55]) { for (const x of [-1.25, 1.25]) direk(g, x, 0.1, z, 0.05, 1.7, '#a9adab', 6, DUZ); g.add(koy(IZ.torna([[1.35, 0], [0.7, 0.22], [0.25, 0.6], [0.08, 0.95], [0.001, 0.97]], 12, '#d6d1c4', DUZ), 0, 1.75, z)); }
    } else { camTonoz(g, 0, 1.75, -0.2, 2.4, 0.6, 2.6); for (const x of [-1.15, 1.15]) for (const z of [-1.4, -0.2, 1.0]) direk(g, x, 0.1, z, 0.05, 1.65, CELIK, 6); }
    for (const x of [-0.85, 0.85]) { P.bank(g, x, 0.1, 0.4, x < 0 ? Math.PI / 2 : -Math.PI / 2); cali(g, x, 0.1, -0.5, 0.24); }
    kalabalik(g, r, 1, 0, 0, 2.6, 2.6);
    otopark(g, r, -0.3, 2.45, 5.8, true);
    blok(g, 3.1, 0.1, 1.75, 0.5, 1.9, 0.16, vurgu); tabela(g, 3.1, 1.55, 1.8, 0.52, KOYU);
    for (const x of [-3.15, 3.2]) P.agac(g, x, 3.05, 0.45);
    return g;
  }

  // ---------- Spor ve sahne ----------
  // Basamaklı tribün: önü +z, en alt sıra önde
  function tribun(g, r, x, z, w, sir, ry, renkler, cati, o) {
    o = o || {};
    const t = new THREE.Group(), dh = 0.21, dz = 0.24, h = sir * dh + 0.15, bol = Math.max(2, Math.round(w / 1.1));
    for (let i = 0; i < sir; i++) {
      blok(t, 0, 0, -i * dz, w, 0.15 + (i + 1) * dh, dz, '#a9a59b', BETON);
      for (let k = 0; k < bol; k++) blok(t, -w / 2 + ((k + 0.5) * w) / bol, 0.15 + (i + 1) * dh, -i * dz - 0.03, w / bol - 0.09, 0.06, 0.12, don(renkler, k + (i > sir / 2 ? 1 : 0)));
    }
    for (let i = 0; i < w * 6; i++) { const s = Math.floor(r() * sir); top(t, (r() - 0.5) * (w - 0.3), 0.27 + (s + 1) * dh, -s * dz - 0.02, 0.055, sec(r, r() < 0.5 ? renkler : KISI)); }
    const ar = -(sir - 0.5) * dz, np = Math.max(2, Math.round(w / 0.8));
    blok(t, 0, 0, ar - 0.07, w, h + 0.45, 0.14, o.dis || '#b8b3a8', BETON);
    for (let i = 0; i <= np; i++) blok(t, -w / 2 + (i * w) / np, 0, ar - 0.2, 0.1, h + (cati ? 1.0 : 0.4), 0.16, '#a29d92', BETON);
    for (let i = 0; i < np; i++) t.add(koy(levha(w / np - 0.22, 0.5, i % 2 ? CAM : [o.panel || renkler[0], DUZ]), -w / 2 + ((i + 0.5) * w) / np, 0.45, ar - 0.165, Math.PI));
    if (cati) {
      const c = IZ.kutu(w + 0.1, 0.07, sir * dz + 0.55, '#c9cbc7', DUZ);
      c.rotation.x = -0.1;
      t.add(koy(c, 0, h + 0.95, ar + (sir * dz) / 2));
      for (let i = 0; i <= np; i++) { const k = IZ.kutu(0.04, 0.06, sir * dz + 0.5, '#8d9294', DUZ); k.rotation.x = -0.1; t.add(koy(k, -w / 2 + (i * w) / np, h + 0.88, ar + (sir * dz) / 2)); }
    }
    g.add(koy(t, x, 0.1, z, ry));
  }
  function saha(g, w, d, y) {
    blok(g, 0, y, 0, w + 0.3, 0.02, d + 0.3, '#5c7046', { doku: 'cim' });
    for (let i = 0; i < 8; i++) blok(g, -w / 2 + ((i + 0.5) * w) / 8, y + 0.01, 0, w / 8, 0.03, d, i % 2 ? '#64794b' : '#6f8455', { doku: 'cim' });
    const c = (x, z, a, b) => blok(g, x, y + 0.03, z, a, 0.03, b, '#e6e4da');
    c(0, -d / 2 + 0.05, w - 0.1, 0.03); c(0, d / 2 - 0.05, w - 0.1, 0.03); c(0, 0, 0.03, d - 0.1);
    for (const s of [-1, 1]) { c(s * (w / 2 - 0.05), 0, 0.03, d - 0.1); c(s * (w / 2 - 0.5), 0, 0.03, d * 0.5); for (const t of [-1, 1]) c(s * (w / 2 - 0.27), t * d * 0.25, 0.46, 0.03); blok(g, s * (w / 2 - 0.02), y + 0.05, 0, 0.03, 0.2, 0.42, '#eceae2'); }
    const o = ag(new THREE.RingGeometry(d * 0.15, d * 0.15 + 0.03, 18), '#e6e4da', DUZ); o.rotation.x = -Math.PI / 2; g.add(koy(o, 0, y + 0.062, 0));
  }
  function projektor(g, x, z, h) {
    g.add(koy(IZ.silindir(0.045, 0.08, h, 6, '#9a9d9e', DUZ), x, 0.1, z));
    const p = new THREE.Group();
    blok(p, 0, 0, 0, 0.72, 0.42, 0.06, CELIK);
    for (let i = 0; i < 8; i++) isikli(p, -0.27 + (i % 4) * 0.18, 0.05 + (i > 3 ? 0.19 : 0), 0.05, 0.13, 0.13, 0.06, AMPUL);
    p.rotation.set(0.25, Math.atan2(-x, -z), 0, 'YXZ');
    g.add(koy(p, x, h, z));
  }

  const STAD = {
    'bornova-aziz-kocaoglu-stadyumu': { renk: ['#3f5a86', '#3f5a86', '#c9c4b6'], dis: '#c3c5c6', yan: 3, uc: true, sir: 5, panel: '#3f5a86' },
    'buca-arena': { renk: ['#b5b0a4', '#4b5f7a', '#b5b0a4'], dis: '#a8a397', yan: 2, acik: true, sir: 5, panel: '#8f8a7e' }
  };
  function stadyum(v, r) {
    const g = new THREE.Group();
    zemin(g, 7.2, 7.2, '#b0aca2', 'beton');
    if (/izmir-ataturk/.test(v.id)) {
      // Koşu pistli elips çanak; yalnızca batı tribünü örtülü
      const E = 0.8, elips = (p, renk, o, y) => { const m = koy(IZ.torna(p, 32, renk, o), 0, y || 0.1, 0); m.scale.z = E; g.add(m); };
      elips([[2.35, 0], [2.35, 0.25], [2.55, 0.25], [2.55, 0.42], [2.75, 0.42], [2.75, 0.6], [2.95, 0.6], [2.95, 0.8], [3.15, 0.8], [3.15, 1.02], [3.35, 1.02], [3.35, 1.4], [3.5, 1.4], [3.05, 0.55], [3.05, 0]], '#cdc3a8', BETON);
      elips([[3.12, 0], [3.12, 0.42], [3.18, 0.44], [3.18, 0.54], [2.9, 0.54]], '#c08a58', saf());
      for (const [R, y, c] of [[2.45, 0.27, '#6f8390'], [2.65, 0.44, '#c9c4b6'], [2.85, 0.62, '#6f8390'], [3.05, 0.82, '#c9c4b6'], [3.24, 1.04, '#8a5248']]) elips([[R + 0.06, y], [R + 0.06, y + 0.05], [R - 0.06, y + 0.05]], c, DUZ);
      elips([[2.34, 0], [2.34, 0.04], [0.001, 0.04]], '#8f5a48', DUZ, 0.12);
      for (const R of [1.98, 2.1, 2.22]) { const c = ag(new THREE.RingGeometry(R, R + 0.025, 32), '#ddd6c8', DUZ); c.rotation.x = -Math.PI / 2; c.scale.y = E; g.add(koy(c, 0, 0.185, 0)); }
      elips([[1.9, 0], [1.9, 0.03], [0.001, 0.03]], '#64794b', { doku: 'cim' }, 0.155);
      saha(g, 2.5, 1.65, 0.18);
      // Dışa açılan sarı payandalar
      for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, t = new THREE.Group(), p = IZ.kutu(0.26, 1.05, 0.07, '#c9ab45', saf()); p.rotation.z = -0.42; t.add(koy(p, -0.02, 0, 0)); g.add(koy(t, Math.cos(a) * 3.13, 0.56, Math.sin(a) * 3.13 * E, -Math.atan2(Math.sin(a) * E, Math.cos(a)))); }
      for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; blok(g, Math.cos(a) * 3.12, 0.12, Math.sin(a) * 3.12 * E, 0.08, 0.3, 0.4, i % 3 ? '#8a5f3c' : KOYU, null, -a); }
      for (let i = 0; i < 80; i++) { const a = r() * 6.28, k = Math.floor(r() * 5); top(g, Math.cos(a) * (2.45 + k * 0.2), 0.46 + k * 0.19, Math.sin(a) * (2.45 + k * 0.2) * E, 0.055, sec(r, KISI)); }
      for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * 0.15, c = IZ.kutu(1.15, 0.06, 0.52, '#c9cbc7', DUZ); c.rotation.set(0, -a, 0.14, 'YXZ'); g.add(koy(c, Math.cos(a) * 3.05, 2.05, Math.sin(a) * 3.05 * E)); blok(g, Math.cos(a) * 3.5, 1.3, Math.sin(a) * 3.5 * E, 0.09, 0.95, 0.09, '#a29d92', BETON); }
      for (const [x, z] of [[-3.0, -2.9], [3.0, -2.9], [-3.0, 2.9], [3.0, 2.9]]) projektor(g, x, z, 3.7);
      return g;
    }
    const s = STAD[v.id] || { renk: ['#53697f', '#c9c4b6'], dis: '#b8b3a8', yan: 2, sir: 4 }, w = 3.9, d = 2.5, ust = s.sir * 0.21;
    saha(g, w, d, 0.1);
    for (const k of [-1, 1]) blok(g, 0, 0.1, k * (d / 2 + 0.27), w, 0.16, 0.03, '#8b8d8a');
    tribun(g, r, 0, -d / 2 - 0.45, w + 0.4, s.sir, 0, s.renk, !s.acik, s);
    tribun(g, r, 0, d / 2 + 0.45, w + 0.4, s.sir, Math.PI, s.renk, s.yan > 2, s);
    if (s.yan === 3) tribun(g, r, -(w / 2 + 0.45), 0, d + 0.2, s.uc ? 4 : 3, Math.PI / 2, s.renk, !!s.uc, s);
    for (const x of [-3.0, 3.0]) for (const z of [-2.6, 2.6]) projektor(g, x, z, 3.2);
    // Skorbord
    blok(g, 2.75, 0.1, 0, 0.08, 1.0, 0.08, CELIK); blok(g, 2.75, 1.1, 0, 0.12, 0.7, 1.5, KOYU); isikli(g, 2.68, 1.25, 0, 0.04, 0.35, 1.1, AMPUL);
    P.agac(g, 3.1, 1.4, 0.55); P.agac(g, 3.1, -1.4, 0.6, YAPRAK[1]);
    return g;
  }

  // Ayaklı, camlı afiş panosu
  function afis(g, x, z, renk, ry) {
    const t = new THREE.Group();
    blok(t, 0, 0, 0, 0.46, 1.0, 0.08, KOYU); blok(t, 0, 0.26, 0.03, 0.38, 0.68, 0.08, renk); blok(t, 0, 0.34, 0.05, 0.26, 0.14, 0.08, BEYAZ); blok(t, 0.05, 0.58, 0.05, 0.16, 0.24, 0.08, '#b5a27e');
    g.add(koy(t, x, 0.1, z, ry));
  }
  // +z'den -z'ye yükselen basamaklar
  function basamaklar(g, x, z, w, n, renk) { for (let i = 0; i < n; i++) blok(g, x, 0.1, z - i * 0.17, w - i * 0.06, 0.085 * (i + 1), 0.18, renk || '#c4bba8', TAS); }

  function salon(v, r) {
    const g = new THREE.Group(), n = sira(v), id = v.id;
    zemin(g, 6.6, 6.6, don(['#c0b9aa', '#b5b3ab', '#c4bca9'], n));
    if (/spor|voleybol/.test(id)) {
      // Kapalı spor salonu: geniş açıklıklı üç çatı türü
      const m = /halkapinar/.test(id) ? 1 : /voleybol/.test(id) ? 2 : 3, renk = don(['#5f7464', '#53697f', '#8a5248', '#6b6f73'], m), oz = 1.35;
      const h = 1.7, z = -0.9;
      kutle(g, 0, 0.1, z, 5.4, h, 3.8, don(['', '#c9c4b8', '#c3b8a2', '#bfc3c0'], m), BETON);
      if (m === 1) { tonozCati(g, 0, 0.1 + h, z, 5.6, 1.0, 4.0, '#a9adab', DUZ); for (let i = 0; i < 6; i++) { const t = ag(new THREE.TorusGeometry(1, 0.03, 4, 14, Math.PI), '#8d9294', DUZ); t.scale.set(2.83, 1.03, 1); g.add(koy(t, 0, 0.1 + h, z - 1.95 + i * 0.78)); } }
      else if (m === 2) { besik(g, 0, 0.1 + h, z, 5.7, 0.75, 4.1, '#9aa3a5', 0, DUZ); for (let i = 0; i < 7; i++) besik(g, 0, 0.13 + h, z - 1.95 + i * 0.65, 5.74, 0.77, 0.05, '#7f8789', 0, DUZ); }
      else { blok(g, 0, 0.1 + h, z, 5.6, 0.4, 4.0, '#8d9294', DUZ); for (let i = 0; i < 9; i++) blok(g, -2.6 + i * 0.65, 0.5 + h, z, 0.06, 0.1, 4.1, '#c4c7c6'); }
      for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) blok(g, -2.7 + i * 0.9, 0.1, z + s * 1.92, 0.14, h, 0.2, '#a29d92', BETON);
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) g.add(koy(levha(0.62, 0.42, CAM), -2.25 + i * 0.9, 1.15, z + s * 1.925, s > 0 ? 0 : Math.PI));
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(koy(levha(0.7, 0.35, CAM), s * 2.725, 1.2, z - 1.35 + i * 0.9, s * Math.PI / 2));
      blok(g, 0, 0.1, z, 5.46, 0.3, 3.88, renk);
      camCephe(g, 0, 0.1, oz, 2.6, 0.95, 0.9, 5, 2); blok(g, 0, 1.05, oz + 0.15, 3.0, 0.12, 1.4, renk); tabela(g, 0, 1.17, oz + 0.7, 2.3, KOYU);
      for (const x of [-1.35, 1.35]) direk(g, x, 0.1, oz + 0.75, 0.045, 0.95, CELIK, 6);
      for (const x of [-2.5, 2.4]) P.agac(g, x, 2.6, 0.55);
      P.bayrak(g, -2.95, 1.7, 1.9);
      motosiklet(g, 2.8, 1.75, '#6b6f73', 1.4);
    } else if (/tepekule/.test(id)) {
      // Kongre merkezi: cam perde cepheli çok katlı blok ve silindir salon
      kutle(g, -0.9, 0.1, -1.4, 3.6, 3.3, 2.4, '#5f6e76', { doku: 'cam' });
      for (let k = 0; k < 5; k++) { blok(g, -0.9, 0.7 + k * 0.62, -1.4, 3.68, 0.07, 2.48, '#c9c6bc'); for (let i = 0; i < 5; i++) g.add(koy(levha(0.58, 0.46, (i + k) % 3 ? CAM : VITRIN), -2.3 + i * 0.7, 0.2 + k * 0.62, -0.175)); }
      for (let i = 0; i <= 5; i++) blok(g, -2.65 + i * 0.7, 0.1, -0.16, 0.05, 3.3, 0.06, '#c9c6bc');
      blok(g, -0.9, 3.4, -1.4, 3.8, 0.14, 2.6, BEYAZ); klima(g, -1.6, 3.54, -1.9); klima(g, -0.2, 3.54, -1.7);
      direk(g, 1.7, 0.1, -0.5, 1.4, 1.5, '#c3b8a2', 24, { doku: 'siva' }); direk(g, 1.7, 1.6, -0.5, 1.5, 0.1, BEYAZ, 24); kubbe(g, 1.7, 1.7, -0.5, 1.4, 0.3, '#8d9294', DUZ, 24);
      camCephe(g, -0.6, 0.1, 0.35, 2.2, 0.95, 0.9, 4, 2); blok(g, -0.6, 1.05, 0.5, 2.6, 0.1, 1.4, KOYU); tabela(g, -0.6, 1.15, 1.1, 2.0, '#53697f');
      for (let i = 0; i < 3; i++) P.bayrak(g, -2.8 + i * 0.95, 2.6, 1.8);
      P.agac(g, 2.7, 1.9, 0.6); P.agac(g, 2.7, -2.8, 0.7);
    } else {
      // Kültür merkezi: sahne kulesi, fuaye; dört ayrı cephe düzeni
      const m = n % 4, tas = don(['#c8b995', '#cfc8b8', '#b9a68a', '#c4c1b8', '#d3c7ac'], n), vur = don(['#7c504a', '#53697f', '#5f7464', '#875f6f', '#8a6444'], n), dk = [TAS, { doku: 'siva' }, BETON, BETON][m], kx = m === 2 ? 0.9 : 0;
      kutle(g, 0, 0.1, -1.0, 5.0, 1.8, 3.6, tas, dk);
      blok(g, 0, 1.9, -1.0, 5.15, 0.12, 3.75, BEYAZ);
      kutle(g, kx, 0.1, -2.0, 2.8, 2.9, 1.62, don([tas, '#a89c84', '#8d8578', tas], m), dk); blok(g, kx, 3.0, -2.0, 2.95, 0.12, 1.75, BEYAZ);
      pencereler(g, 0, -1.0, 5.0, 3.6, 0.95, 0.55, { yuzler: 'y', ara: 0.95, kemerli: m === 0 });
      if (m === 0) {
        // Revaklı taş cephe
        for (let i = 0; i < 5; i++) g.add(koy(IZ.kemerli(0.96, 1.5, 0.22, 0.62, 1.2, tas, TAS), -1.92 + i * 0.96, 0.1, 1.35));
        blok(g, 0, 1.6, 1.1, 5.0, 0.14, 0.8, BEYAZ); vitrin(g, 0, 0.1, 0.8, 3.6, 1.1, KOYU_AHSAP); tabela(g, 0, 1.76, 1.35, 2.2, vur);
      } else if (m === 1) {
        // Yüksek ince sütunlu saçak
        blok(g, 0, 1.72, 1.35, 5.2, 0.17, 1.1, BEYAZ); for (let i = 0; i < 6; i++) blok(g, -2.4 + i * 0.96, 0.1, 1.75, 0.13, 1.62, 0.16, BEYAZ);
        vitrin(g, 0, 0.1, 0.8, 4.2, 1.35, KOYU); tabela(g, 0, 1.89, 1.8, 2.4, vur);
      } else if (m === 2) {
        // Asimetrik: cam fuaye ve sağır duvar
        camCephe(g, -1.1, 0.1, 1.1, 2.6, 1.7, 0.7, 5, 3); kutle(g, 1.4, 0.1, 1.05, 2.1, 1.5, 0.7, vur, BETON); for (let i = 0; i < 6; i++) blok(g, 0.55 + i * 0.34, 0.3, 1.42, 0.08, 1.1, 0.05, tas);
        tabela(g, 1.4, 1.6, 1.3, 1.6, KOYU); blok(g, -1.1, 1.8, 1.42, 2.9, 0.1, 1.05, BEYAZ);
      } else {
        // Dikey beton lamelli cephe
        vitrin(g, 0, 0.1, 0.8, 4.4, 0.76, KOYU); for (let i = 0; i < 15; i++) blok(g, -2.38 + i * 0.34, 0.98, 0.95, 0.09, 0.92, 0.3, tas, BETON); blok(g, 0, 0.9, 1.1, 5.1, 0.08, 1.0, vur); tabela(g, 0, 0.98, 1.5, 2.0, vur);
      }
      serit(g, 0, 2.3, 2.2, 1.6, '#a59d8e', 'parke'); for (const s of [-1, 1]) { P.bank(g, s * 1.5, 0.1, 2.5, 0); cali(g, s * 1.95, 0.1, 1.95, 0.2); }
      for (const x of [-2.4, 2.4]) afis(g, x, 2.4, don(TENTE, n + (x > 0 ? 3 : 0)));
      klima(g, -1.9, 2.02, -0.6); klima(g, 1.9, 2.02, 0.2);
      P.agac(g, -2.95, -2.8, 0.6, don(YAPRAK, n)); if (n % 2) P.selvi(g, 3.0, 0.1, -2.7, 0.8); else P.palmiye(g, 2.95, 0.1, -2.7, 0.9);
      for (const x of [-2.95, 2.95]) P.lamba(g, x, 0.1, 1.4, 1.3);
    }
    kalabalik(g, r, 5, 0, 2.75, 4.5, 0.7);
    return g;
  }

  // Halka dilimi biçiminde kabarık basamak; açı +z'den ölçülür
  function halkaDilim(g, x, y, z, R1, R2, a0, a1, h, renk, o) {
    const p = [], N = 12;
    for (let i = 0; i <= N; i++) { const a = a0 + (i / N) * (a1 - a0); p.push([Math.sin(a) * R1, Math.cos(a) * R1]); }
    for (let i = N; i >= 0; i--) { const a = a0 + (i / N) * (a1 - a0); p.push([Math.sin(a) * R2, Math.cos(a) * R2]); }
    g.add(koy(IZ.kabarik(p, h, renk, o), x, y, z));
  }
  // Açık hava sahnesi: yelpaze basamaklar, kafes kirişli sahne
  function acikhava(v, r) {
    const g = new THREE.Group(), n = sira(v), kat = 6 + (n % 3), renk = don(['#6f8390', '#8a5248', '#6c7c58', '#b0a68e', '#6b6278'], n), aci = [1.05, 0.9, 1.15][n % 3], kafes = '#a4a8a9';
    zemin(g, 6.8, 6.8, don(['#7f8d5c', '#a89f8a', '#858f62'], n), n % 3 === 1 ? 'parke' : 'cim');
    for (let k = 0; k < kat; k++) {
      const R = 1.35 + k * 0.33, h = 0.17 * (k + 1), s = Math.round(R * 4.2);
      halkaDilim(g, 0, 0.1, -0.55, R, R + 0.34, -aci, aci, h, k % 2 ? '#b5b0a4' : '#beb9ac', BETON);
      for (let i = 0; i < s; i++) { const a = -aci + 0.09 + ((i + 0.5) / s) * (2 * aci - 0.18), x = Math.sin(a) * (R + 0.18), z = -0.55 + Math.cos(a) * (R + 0.18); if (Math.abs(Math.abs(a) - 0.36) < 0.06) continue; blok(g, x, 0.1 + h, z, 0.16, 0.05, 0.13, renk, null, a); if (r() < 0.1) insan(g, x, z, r, 0.1 + h); }
    }
    // Sahne: ahşap döşeme, kafes direkler, ses kuleleri
    const H = n % 2 ? 1.9 : 2.3;
    blok(g, 0, 0.1, -2.1, 3.8, 0.28, 1.7, '#4c4a47'); blok(g, 0, 0.38, -2.1, 3.7, 0.03, 1.6, '#8a7152', AHSAP_O);
    for (const x of [-1.95, 1.95]) for (const z of [-2.85, -1.3]) { for (const d of [-0.07, 0.07]) blok(g, x + d, 0.1, z, 0.03, H, 0.03, kafes); for (let i = 0; i < 6; i++) blok(g, x, 0.2 + i * (H / 6), z, 0.2, 0.02, 0.02, kafes).rotation.z = i % 2 ? 0.7 : -0.7; }
    for (const z of [-2.85, -1.3]) for (const d of [0, 0.16]) blok(g, 0, 0.1 + H + d, z, 4.1, 0.035, 0.035, kafes);
    if (n % 2) tonozKabuk(g, 0, 0.3 + H, -2.08, 4.1, 0.75, 1.8, '#c9c8c0', '#8d9294'); else blok(g, 0, 0.32 + H, -2.05, 4.3, 0.07, 2.0, '#55585a');
    blok(g, 0, 0.4, -2.85, 3.7, H - 0.35, 0.06, '#3b3a3c'); blok(g, 0, 0.75, -2.8, 2.2, 1.0, 0.04, don(TENTE, n + 1));
    for (let i = 0; i < 7; i++) isikli(g, -1.5 + i * 0.5, H - 0.06, -1.3, 0.13, 0.13, 0.13, AMPUL);
    for (const x of [-1.55, 1.55]) for (let i = 0; i < 4; i++) blok(g, x, 0.41 + i * 0.25, -1.45, 0.36, 0.23, 0.28, '#2f3032');
    for (const [x, z] of [[-0.6, -2.0], [0, -1.7], [0.7, -2.1]]) insan(g, x, z, r, 0.41);
    if (/asik-veysel/.test(v.id)) for (const [x, z] of [[-3, -2.9], [3, -2.9], [-3.0, -0.2], [3.0, -0.2]]) P.cam(g, x, z, 0.8); else for (const x of [-3.0, 3.0]) if (n % 2) P.selvi(g, x, 0.1, -2.6, 0.9); else P.agac(g, x, -2.6, 0.7, YAPRAK[1]);
    for (const x of [-3.1, 3.1]) P.lamba(g, x, 0.1, -1.0, 1.6);
    return g;
  }

  // Eğimli çatılı kütle: önde h1, arkada h2 yüksekliği
  function kama(g, x, z, w, h1, h2, d, renk, o) {
    const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(d / 2, h2); s.lineTo(-d / 2, h1); s.closePath();
    const q = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); q.translate(0, 0, -w / 2); q.rotateY(Math.PI / 2);
    g.add(koy(ag(q, renk, o), x, 0.1, z));
    const c = IZ.kutu(w + 0.14, 0.09, Math.hypot(d, h2 - h1) + 0.15, '#7d8486', DUZ); c.rotation.x = Math.atan2(h2 - h1, d); g.add(koy(c, x, 0.1 + (h1 + h2) / 2, z));
  }
  function sahne(v, r) {
    const id = v.id;
    if (/acikhava/.test(id)) return acikhava(v, r);
    const g = new THREE.Group(), n = sira(v);
    zemin(g, 6.6, 6.6, '#b7b1a4');
    if (/narlidere/.test(id)) {
      // Konser salonu: iki eğimli çatılı kütle, önde cam fuaye
      const tas = '#cbc6ba';
      kama(g, 1.1, -1.1, 2.9, 1.5, 3.1, 3.7, tas, BETON); for (const [x, zz] of [[-1.8, -2.56], [0.4, -2.96], [1.8, -2.96]]) blok(g, x, 0.1, zz, 0.7, 0.9, 0.05, '#6f7476');
      kama(g, -1.8, -1.0, 2.1, 1.1, 2.1, 3.1, tas, BETON);
      camCephe(g, 0.2, 0.1, 1.05, 4.8, 1.45, 0.9, 9, 3);
      blok(g, 0.2, 1.55, 1.3, 5.4, 0.12, 1.7, '#dcd8cd', BETON);
      for (let i = 0; i < 6; i++) direk(g, -2.2 + i * 0.96, 0.1, 2.0, 0.045, 1.46, CELIK, 8);
      tabela(g, 1.7, 1.67, 2.05, 1.6, KOYU);
      serit(g, 0.2, 2.7, 3.0, 1.1, '#a59d8e', 'parke'); for (const x of [-1.7, 2.1]) P.bank(g, x, 0.1, 2.6, 0);
      for (const x of [-2.9, 3.0]) afis(g, x, 2.6, don(TENTE, x > 0 ? 3 : 0));
      P.agac(g, -2.95, 1.5, 0.5); P.selvi(g, 3.0, 0.1, -2.7, 0.8);
      kalabalik(g, r, 6, 0.2, 2.95, 3.4, 0.2);
      return g;
    }
    if (/cliff|arena/.test(id)) {
      // Açık alan konseri: büyük kafes sahne, seyirci alanı, gölgelikli bar
      const ucurum = /cliff/.test(id), kafes = '#a4a8a9';
      serit(g, 0, 0.9, 6.2, 3.8, ucurum ? '#a89f8a' : '#7f8d5c', ucurum ? 'parke' : 'cim');
      blok(g, 0, 0.1, -2.0, 4.8, 0.4, 1.9, '#3f3e3d'); blok(g, 0, 0.5, -2.0, 4.7, 0.03, 1.8, '#5d5348', AHSAP_O);
      for (const x of [-2.4, -0.8, 0.8, 2.4]) blok(g, x, 0.1, -2.85, 0.09, 2.8, 0.09, kafes); for (const x of [-2.4, 2.4]) blok(g, x, 0.1, -1.15, 0.12, 2.8, 0.12, kafes);
      for (const z of [-2.85, -2.0, -1.15]) for (const d of [0, 0.2]) blok(g, 0, 2.75 + d, z, 5.0, 0.04, 0.04, kafes);
      for (let i = 0; i < 11; i++) blok(g, -2.3 + i * 0.46, 2.85, -1.15, 0.5, 0.03, 0.03, kafes).rotation.z = i % 2 ? 0.42 : -0.42;
      if (ucurum) blok(g, 0, 3.0, -2.0, 5.1, 0.05, 1.95, '#55585a'); else tonozKabuk(g, 0, 3.0, -2.0, 5.0, 0.8, 2.0, '#4a4e52', kafes);
      blok(g, 0, 0.8, -2.78, 3.4, 1.7, 0.06, '#26282a'); isikli(g, 0, 0.9, -2.74, 3.2, 1.5, 0.04, NEON[ucurum ? 1 : 0]);
      for (let i = 0; i < 7; i++) blok(g, -1.35 + i * 0.45, 0.92, -2.71, 0.34, 0.3 + r() * 1.0, 0.04, '#322c3a');
      for (const x of [-2.05, 2.05]) for (let i = 0; i < 6; i++) blok(g, x, 2.5 - i * 0.22, -1.0 + i * i * 0.008, 0.42, 0.2, 0.22, '#2f3032');
      for (let i = 0; i < 10; i++) isikli(g, -1.6 + i * 0.355, 2.66, -1.15, 0.1, 0.1, 0.12, AMPUL);
      for (const x of [-0.8, 0, 0.9]) insan(g, x, -1.7, r, 0.53);
      kalabalik(g, r, 15, 0, 0.7, 4.6, 2.2);
      for (let i = 0; i < 9; i++) blok(g, -2.2 + i * 0.55, 0.1, -0.75, 0.5, 0.26, 0.03, '#8d9294');
      blok(g, 2.3, 0.1, 2.75, 1.3, 0.4, 0.4, KOYU_AHSAP); for (const x of [1.75, 2.85]) direk(g, x, 0.1, 2.9, 0.025, 1.0, CELIK, 4); blok(g, 2.3, 1.1, 2.8, 1.5, 0.04, 0.9, '#d6cbb2');
      if (ucurum) { korkuluk(g, -0.8, 3.1, 4.6, 0.1, KOYU); P.semsiye(g, -2.5, 0.1, 2.5, '#d6cbb2'); } else for (const x of [-2.9, -2.1]) P.agac(g, x, 3.0, 0.55);
      ampuller(g, [-3.0, 1.9, 2.6], [3.0, 1.9, 2.6], 9, 0.3); for (const x of [-3, 3]) direk(g, x, 0.1, 2.6, 0.03, 1.85, KOYU, 5);
      return g;
    }
    // Performans salonu: dönüştürülmüş hangar, neonlu saçak
    const neon = don(NEON, n), z = -1.1, tek = n % 2, govde = tek ? '#5e6467' : '#7a5a4c';
    kutle(g, 0, 0.1, z, 5.2, 1.9, 3.8, govde, tek ? DUZ : { doku: 'tugla' });
    if (tek) tonozCati(g, 0, 2.0, z, 5.4, 0.75, 3.9, '#7d8486', DUZ); else for (let i = 0; i < 3; i++) besik(g, -1.73 + i * 1.73, 2.0, z, 1.76, 0.6, 3.9, '#7d8486', 0, DUZ);
    for (let i = 0; i < 12; i++) blok(g, -2.55 + i * 0.464, 0.1, z + 1.91, 0.05, 1.88, 0.05, tek ? '#50565a' : '#6b4d41');
    kutle(g, 0, 1.0, z + 2.25, 2.8, 0.4, 0.8, KOYU); isikli(g, 0, 1.08, z + 2.63, 2.6, 0.24, 0.07, VITRIN); for (let i = 0; i < 8; i++) blok(g, -0.95 + i * 0.27, 1.12, z + 2.68, i % 3 ? 0.12 : 0.18, 0.15, 0.02, KOYU);
    neonCerceve(g, 0, 1.5, z + 1.97, 3.4, 0.4, neon);
    for (const s of [-0.65, 0, 0.65]) kapi(g, s, 0.1, z + 1.92, 0.5, 0.8, '#3f2f30');
    for (const s of [-1, 1]) { afis(g, s * 2.1, z + 2.15, don(TENTE, n + s + 2)); for (let i = 0; i < 3; i++) pencere(g, s * 2.6, 1.05, z - 1.1 + i * 1.1, 0.7, 0.45, s * Math.PI / 2, { sade: true, cerceve: KOYU, malzeme: VITRIN }); }
    for (let i = 0; i < 5; i++) { direk(g, 1.0, 0.1, 1.4 + i * 0.4, 0.02, 0.36, '#a08a58', 5); if (i) blok(g, 1.0, 0.4, 1.2 + i * 0.4, 0.025, 0.03, 0.4, '#6e3338'); }
    kalabalik(g, r, 10, -0.2, 2.2, 1.8, 1.4);
    P.araba(g, -2.4, 2.4, '#33373b', 0.1); P.lamba(g, 2.6, 0.1, 2.6, 1.5); P.agac(g, 2.9, -2.9, 0.5);
    return g;
  }

  // Düşey neon levha: iki yüzünde çerçeve ve harf çizgileri
  function neonDikey(g, x, y, z, renk) {
    for (const s of [-1, 1]) { for (const k of [-0.24, 0.24]) isikli(g, x + s * 0.085, y, z + k, 0.02, 1.5, 0.03, renk); for (let i = 0; i < 5; i++) isikli(g, x + s * 0.085, y + 0.12 + i * 0.28, z, 0.02, 0.17, i % 2 ? 0.2 : 0.28, renk); }
  }
  function sinema(v, r) {
    const g = new THREE.Group(), n = sira(v), renk = '#7c3f3a', siva = '#cdbf9f', S = { doku: 'siva' }, nx = 1.9;
    zemin(g, 6.2, 6.2, '#b9b2a4');
    // Salon kütlesi ve basamaklı art deco cephe
    kutle(g, 0, 0.1, -1.4, 4.8, 2.2, 3.2, siva, S); blok(g, 0, 2.3, -1.4, 4.95, 0.12, 3.35, BEYAZ);
    // Arka cephe: acil çıkışlar, sahne arkası pencereleri ve yağmur olukları
    for (const s of [-1, 1]) { blok(g, s * 1.5, 0.1, -3.0, 0.62, 0.85, 0.06, '#6f7476'); blok(g, s * 1.5, 1.05, -3.1, 0.85, 0.05, 0.24, BEYAZ); blok(g, s * 2.2, 0.1, -3.03, 0.06, 2.2, 0.06, CELIK); }
    for (let i = 0; i < 4; i++) { g.add(koy(levha(0.4, 0.4, VITRIN), -1.5 + i, 1.45, -3.012, Math.PI)); blok(g, -1.5 + i, 1.38, -3.03, 0.5, 0.05, 0.08, BEYAZ); }
    kutle(g, 0, 0.1, 0.3, 4.4, 2.6, 0.5, siva, S); kutle(g, 0, 0.1, 0.42, 2.6, 3.0, 0.5, siva, S); blok(g, 0, 3.1, 0.42, 2.75, 0.1, 0.62, BEYAZ); blok(g, 0, 2.7, 0.3, 4.55, 0.08, 0.6, BEYAZ);
    for (const i of [-2, 0, 2]) blok(g, i * 0.45, 1.75, 0.68, 0.1, 1.25, 0.08, BEYAZ);
    for (const s of [-1, 1]) { pencere(g, s * 1.75, 1.6, 0.55, 0.34, 0.75, 0, { denizlik: true, malzeme: VITRIN }); pencere(g, s * 0.45, 1.85, 0.67, 0.3, 0.9, 0, { sade: true, malzeme: VITRIN }); }
    // Işıklı saçak: ampul kuşağı ve film adı satırları
    blok(g, 0, 1.12, 1.15, 3.7, 0.5, 1.1, renk); isikli(g, 0, 1.2, 1.7, 3.4, 0.34, 0.06, VITRIN);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 10; i++) if ((i * 7 + k * 3) % 4) blok(g, -1.4 + i * 0.31, 1.25 + k * 0.15, 1.74, 0.2, 0.09, 0.02, KOYU);
    for (let i = 0; i < 15; i++) for (const y of [1.14, 1.6]) top(g, -1.75 + i * 0.25, y, 1.72, 0.04, AMPUL[0], AMPUL[1]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) top(g, s * 1.87, 1.36, 0.75 + i * 0.27, 0.04, AMPUL[0], AMPUL[1]);
    blok(g, nx, 1.75, 1.0, 0.14, 1.7, 0.55, renk); neonDikey(g, nx, 1.85, 1.0, NEON[n % 2]);
    // Gişe, kapılar, afiş kutuları
    for (const s of [-0.5, 0.5]) kapi(g, s, 0.1, 0.68, 0.7, 0.86, '#6b4a34'); for (const s of [-1, 1]) vitrin(g, s * 1.75, 0.3, 0.56, 0.7, 0.6, renk);
    kutle(g, 0, 0.1, 1.35, 0.5, 0.8, 0.4, renk); isikli(g, 0, 0.45, 1.4, 0.36, 0.3, 0.36, VITRIN);
    for (const s of [-1, 1]) { afis(g, s * 2.4, 1.4, don(TENTE, n * 3 + s + 1)); afis(g, s * 2.4, 2.3, don(TENTE, n * 3 + s + 4), -s * 0.4); }
    serit(g, 0, 2.2, 1.1, 1.6, '#6e3338');
    klima(g, -1.4, 2.42, -2.0); klima(g, 0.4, 2.42, -2.3); gunesIsitici(g, 1.7, 2.42, -1.6);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) blok(g, s * 2.42, 0.3, -2.2 + i * 1.3, 0.05, 1.6, 0.5, BEYAZ);
    kalabalik(g, r, 6, 0, 2.3, 3.0, 1.3);
    P.agac(g, -2.8, -2.6, 0.6); P.lamba(g, 2.85, 0.1, 2.9, 1.4);
    return g;
  }

  // Eğri boyunca yatay şerit. secici(i) yanlışsa dilim atlanır
  function egriSerit(g, egri, N, a, b, y, renk, doku, secici) {
    const k = [], n = (i, o) => { const p = egri.getPoint(i / N), t = egri.getTangent(i / N); return [p.x + t.z * o, y, p.z - t.x * o]; };
    for (let i = 0; i < N; i++) if (!secici || secici(i)) { const A = n(i, a), B = n(i, b), C = n(i + 1, b), D = n(i + 1, a); k.push(...(a > b ? [...A, ...C, ...B, ...A, ...D, ...C] : [...A, ...B, ...C, ...A, ...C, ...D])); }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(k), 3)); q.computeVertexNormals();
    if (q.attributes.normal.getY(0) < 0) { const p = q.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let c = 0; c < 3; c++) { const t = p[i + 3 + c]; p[i + 3 + c] = p[i + 6 + c]; p[i + 6 + c] = t; } q.computeVertexNormals(); }
    g.add(ag(q, renk, { doku }));
  }
  function kartPisti(v, r) {
    const g = new THREE.Group(), go = /go-park/.test(v.id), N = 44;
    zemin(g, 6.8, 6.8, go ? '#9a9688' : '#7f8d5c', go ? 'beton' : 'cim');
    const yol = go ? [[-2.6, 1.9], [-0.6, 2.5], [0.4, 1.3], [1.7, 2.4], [2.7, 1.2], [1.6, 0.1], [2.5, -1.0], [0.9, -0.8], [-0.3, 0.3], [-1.5, -0.7], [-2.7, 0.2]] : [[-2.6, 2.3], [0.3, 2.6], [2.6, 2.3], [2.6, 0.9], [0.8, 0.9], [0.5, -0.1], [2.5, -0.5], [1.5, -1.3], [-0.6, -0.9], [-0.9, 0.9], [-2.3, 0.4]];
    const egri = new THREE.CatmullRomCurve3(yol.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
    egriSerit(g, egri, N, -0.36, 0.36, 0.135, '#55585a', 'asfalt');
    for (const s of [-1, 1]) for (const k of [0, 1]) egriSerit(g, egri, N, s * 0.34, s * 0.43, 0.16, k ? '#8f4a40' : '#d8d4c9', 'duz', (i) => i % 2 === k);
    for (let i = 0; i < 26; i++) { const a = egri.getPoint((i % 13) / 13), t = egri.getTangent((i % 13) / 13), s = i > 12 ? 0.53 : -0.53; direk(g, a.x - t.z * s, 0.1, a.z + t.x * s, 0.08, 0.13, i % 3 ? '#2f3032' : '#c9c4b6', 7); }
    const kartlar = [0, 1, 2, 3].map((i) => {
      const k = new THREE.Group();
      blok(k, 0, 0.03, 0, 0.36, 0.05, 0.2, don(['#8a3a34', '#53697f', '#b8965a', '#5f7464'], i)); for (const a of [-0.12, 0.12]) for (const b of [-0.12, 0.12]) yatik(k, a, 0.05, b, 0.05, 0.05, 'z', '#2c2e30', 7);
      direk(k, -0.03, 0.08, 0, 0.055, 0.13, '#3a3f45', 6); top(k, -0.03, 0.27, 0, 0.065, don(['#d6d2c8', '#b8965a'], i));
      IZ.birlestir(k); k.userData.canli = true; g.add(k);
      return k;
    });
    // Pit binası ve damalı bitiş takı
    kutle(g, -1.2, 0.1, -2.5, 3.6, 1.0, 1.2, '#c9c4b8', BETON); vitrin(g, -1.2, 0.12, -1.9, 3.0, 0.78, KOYU); blok(g, -1.2, 1.1, -2.3, 3.9, 0.09, 1.7, '#8a5248'); tabela(g, -1.2, 1.19, -1.6, 2.0, KOYU);
    const p0 = egri.getPoint(0.04), t0 = egri.getTangent(0.04), tak = new THREE.Group();
    for (const s of [-0.58, 0.58]) blok(tak, 0, 0.1, s, 0.06, 0.95, 0.06, CELIK); for (let i = 0; i < 8; i++) for (const k of [0, 1]) blok(tak, 0, 1.05 + k * 0.1, -0.49 + i * 0.14, 0.05, 0.1, 0.14, (i + k) % 2 ? '#2f3032' : '#dcd8cd');
    g.add(koy(tak, p0.x, 0, p0.z, Math.atan2(-t0.z, t0.x)));
    projektor(g, 2.8, -2.8, 2.4); projektor(g, -3.0, 3.1, 2.4); P.agac(g, 1.9, -2.6, 0.7);
    kalabalik(g, r, 5, -1.2, -1.6, 2.8, 0.2);
    g.userData.guncelle = (t) => kartlar.forEach((k, i) => { const u = (((t * 0.045 + i * 0.23 + Math.sin(t * 0.3 + i) * 0.015) % 1) + 1) % 1, a = egri.getPoint(u), d = egri.getTangent(u), y = i % 2 ? 0.12 : -0.12; k.position.set(a.x - d.z * y, 0.14, a.z + d.x * y); k.rotation.y = Math.atan2(-d.z, d.x); });
    return g;
  }
  // Spor tesisi: tutkal ahşap kemerli havuz salonu ve açık sahalar
  function spor(v, r) {
    if (/kart|go-park/.test(v.id)) return kartPisti(v, r);
    const g = new THREE.Group(), z = -1.5;
    zemin(g, 6.8, 6.8, '#7f8d5c', 'cim');
    kutle(g, -0.6, 0.1, z, 4.4, 0.6, 3.2, '#c4bba8', TAS);
    tonozCati(g, -0.6, 0.7, z, 4.5, 1.5, 3.1, '#9aa3a5', DUZ);
    for (let i = 0; i < 6; i++) { const t = ag(new THREE.TorusGeometry(1, 0.035, 4, 14, Math.PI), '#8a6846', AHSAP_O); t.scale.set(2.3, 1.55, 1.3); g.add(koy(t, -0.6, 0.68, z - 1.55 + i * 0.62)); }
    const cam = ag(new THREE.CircleGeometry(1, 14, 0, Math.PI), VITRIN[0], VITRIN[1]); cam.scale.set(2.1, 1.38, 1); g.add(koy(cam, -0.6, 0.7, z + 1.58)); for (let i = 0; i < 6; i++) { const x = -1.6 + i * 0.64; blok(g, -0.6 + x, 0.7, z + 1.59, 0.04, 1.35 * Math.sqrt(1 - (x / 2.1) ** 2), 0.04, BEYAZ); }
    kapi(g, -0.6, 0.1, z + 1.62, 0.7, 0.8, KOYU); tabela(g, 0.8, 0.3, z + 1.63, 1.0, '#53697f');
    // Açık basketbol ve tenis kortları
    serit(g, -1.7, 1.9, 2.7, 2.0, '#8f5a48'); serit(g, 1.5, 1.9, 2.7, 2.0, '#5c7486');
    for (const x of [-1.7, 1.5]) for (const [a, b, c, d] of [[0, -0.9, 2.5, 0.03], [0, 0.9, 2.5, 0.03], [-1.25, 0, 0.03, 1.83], [1.25, 0, 0.03, 1.83], [0, 0, 0.03, 1.8]]) blok(g, x + a, 0.13, 1.9 + b, c, 0.025, d, '#e0ddd2');
    for (const s of [-1, 1]) { direk(g, -1.7 + s * 1.28, 0.1, 1.9, 0.03, 0.9, CELIK, 5); blok(g, -1.7 + s * 1.2, 0.85, 1.9, 0.03, 0.32, 0.5, '#dcd8cd'); const c = ag(new THREE.TorusGeometry(0.07, 0.012, 4, 8), '#8f4a40', DUZ); c.rotation.x = Math.PI / 2; g.add(koy(c, -1.7 + s * 1.1, 0.92, 1.9)); }
    blok(g, 1.5, 0.13, 1.9, 0.02, 0.28, 1.9, '#4a4e52');
    for (let i = 0; i < 8; i++) direk(g, -3.1 + i * 0.88, 0.1, 3.05, 0.02, 0.8, '#5f7464', 4); for (const y of [0.45, 0.88]) blok(g, 0, y, 3.05, 6.2, 0.02, 0.02, '#5f7464');
    kalabalik(g, r, 4, -1.7, 1.9, 2, 1.4); kalabalik(g, r, 2, 1.5, 1.9, 2.2, 1.0);
    for (const [x, zz, s] of [[2.4, -2.6, 0.9], [2.9, -1.4, 0.7], [2.3, -0.4, 0.6], [-3.1, 0.4, 0.5]]) P.agac(g, x, zz, s, don(YAPRAK, Math.round(s * 10)));
    for (const x of [-3.2, 3.2]) P.lamba(g, x, 0.1, 0.8, 1.8);
    return g;
  }

  // ---------- Lunapark ve marina ----------
  function lunapark(v, r) {
    const g = new THREE.Group(), R = 2.35, dolap = new THREE.Group(), cark = new THREE.Group(), kabinler = [];
    zemin(g, 6.8, 6.8, '#b0a999', 'parke');
    // Dönme dolap: çift çember, gergi kolları, kabinler
    for (const z of [-0.2, 0.2]) {
      cark.add(koy(ag(new THREE.TorusGeometry(R, 0.035, 3, 32), '#d6d2c8', DUZ), 0, 0, z)); cark.add(koy(ag(new THREE.TorusGeometry(R * 0.72, 0.02, 3, 22), '#d6d2c8', DUZ), 0, 0, z));
      for (let i = 0; i < 12; i++) { const k = IZ.kutu(0.03, R, 0.03, '#d6d2c8', DUZ); k.rotation.z = (i / 12) * Math.PI * 2; cark.add(koy(k, 0, 0, z)); }
    }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; top(cark, Math.cos(a) * R, Math.sin(a) * R, 0.26, 0.055, AMPUL[0], AMPUL[1]); }
    yatik(cark, 0, 0, 0, 0.16, 0.62, 'z', '#8a5248', 12);
    IZ.birlestir(cark); dolap.add(cark);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, k = new THREE.Group(), c = don(['#8a4a42', '#53697f', '#b8965a', '#5f7464'], i);
      blok(k, 0, -0.42, 0, 0.36, 0.17, 0.32, c); for (const x of [-0.16, 0.16]) blok(k, x, -0.25, 0, 0.025, 0.2, 0.05, BEYAZ); blok(k, 0, -0.05, 0, 0.42, 0.05, 0.38, c);
      IZ.birlestir(k); k.position.set(-Math.sin(a) * R, Math.cos(a) * R, 0); dolap.add(k); kabinler.push(k);
    }
    dolap.position.set(-0.9, 3.05, -1.5); dolap.userData.canli = true; g.add(dolap);
    for (const z of [-1.95, -1.05]) { for (const s of [-1, 1]) { const a = IZ.kutu(0.1, 3.15, 0.1, '#8d9294', DUZ); a.rotation.z = s * 0.33; g.add(koy(a, -0.9 + s * 1.02, 0.1, z)); } blok(g, -0.9, 1.2, z, 1.4, 0.06, 0.06, '#8d9294'); }
    blok(g, -0.9, 0.1, -1.5, 2.6, 0.14, 1.5, '#8a7152', AHSAP_O);
    // Atlıkarınca
    const karinca = new THREE.Group();
    direk(karinca, 0, 0, 0, 1.05, 0.12, '#b8a88e', 18); direk(karinca, 0, 0.12, 0, 0.2, 1.05, '#b5a27e', 10);
    karinca.add(koy(IZ.torna([[1.15, 0], [1.18, 0.14], [0.6, 0.38], [0.14, 0.62], [0.05, 0.75], [0.001, 0.9]], 16, '#94493d', DUZ), 0, 1.12, 0));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; blok(karinca, Math.cos(a) * 1.15, 1.02, Math.sin(a) * 1.15, 0.03, 0.16, 0.36, i % 2 ? BEYAZ : '#94493d', null, -a); if (i % 2) top(karinca, Math.cos(a) * 1.17, 1.32, Math.sin(a) * 1.17, 0.045, AMPUL[0], AMPUL[1]); }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, at = new THREE.Group(), y = i % 2 ? 0.1 : 0, c = don(['#ddd6c8', '#7a5638', '#4a4038', '#b5a27e'], i);
      direk(at, 0, -0.35 - y, 0, 0.012, 1.0, '#a08a58', 4); blok(at, 0, 0, 0, 0.12, 0.13, 0.32, c); blok(at, 0, 0.08, 0.17, 0.07, 0.2, 0.09, c).rotation.x = 0.4; blok(at, 0, 0.25, 0.27, 0.06, 0.07, 0.15, c);
      for (const z of [-0.12, 0.12]) blok(at, 0, -0.15, z, 0.1, 0.16, 0.03, c); blok(at, 0, 0.12, -0.02, 0.13, 0.03, 0.12, don(TENTE, i));
      karinca.add(koy(at, Math.cos(a) * 0.78, 0.45 + y, Math.sin(a) * 0.78, -a));
    }
    IZ.birlestir(karinca); karinca.position.set(1.85, 0.1, 1.2); karinca.userData.canli = true; g.add(karinca);
    // Çarpışan araba pisti
    blok(g, -1.7, 0.1, 1.5, 2.5, 0.1, 1.8, '#5a5d60', DUZ); for (const x of [-2.9, -0.5]) for (const z of [0.65, 2.35]) blok(g, x, 0.1, z, 0.08, 1.25, 0.08, '#8a5248'); blok(g, -1.7, 1.35, 1.5, 2.7, 0.1, 2.0, '#8a5248'); blok(g, -1.7, 1.45, 1.5, 2.3, 0.05, 1.6, '#b9b4a8');
    for (let i = 0; i < 9; i++) top(g, -2.95 + i * 0.31, 1.33, 2.52, 0.045, AMPUL[0], AMPUL[1]);
    for (const [x, z, a, c] of [[-2.3, 1.2, 0.4, 0], [-1.3, 1.9, 2, 3], [-1.1, 1.0, -0.7, 2]]) { const k = new THREE.Group(); kutle(k, 0, 0, 0, 0.42, 0.15, 0.28, don(TENTE, c)); blok(k, 0, 0, 0, 0.48, 0.06, 0.34, '#2f3032'); direk(k, -0.17, 0.15, 0, 0.012, 0.95, CELIK, 4); g.add(koy(k, x, 0.2, z, a)); insan(g, x, z, r, 0.24); }
    // Gişe
    blok(g, 2.5, 0.1, -2.3, 0.9, 0.85, 0.8, '#b5a27e', AHSAP_O); vitrin(g, 2.5, 0.35, -1.89, 0.6, 0.45, '#94493d'); kirmaCati(g, 2.5, 0.95, -2.3, 1.2, 0.4, 1.1, '#94493d');
    ampuller(g, [-3.1, 2.0, 3.0], [3.1, 2.0, 3.0], 12, 0.3); for (const x of [-3.1, 3.1]) direk(g, x, 0.1, 3.0, 0.03, 1.95, KOYU, 5);
    kalabalik(g, r, 4, 0.8, 2.6, 4.2, 0.5); kalabalik(g, r, 3, 1.5, -0.8, 2.2, 1.0);
    g.userData.guncelle = (t) => { dolap.rotation.z = t * 0.18; kabinler.forEach((k) => { k.rotation.z = -t * 0.18; }); karinca.rotation.y = t * 0.6; };
    return g;
  }

  function marina(v, r) {
    const g = new THREE.Group();
    zemin(g, 6.6, 2.4, '#bdb5a4', 'parke', -2.2);
    bina(g, r, { x: -1.3, z: -2.45, w: 2.7, d: 1.4, kat: 2, katH: 0.9, cati: 'teras', siva: '#e6e3da', dukkan: '#5c7486', balkon: '#5c7486' });
    kutle(g, 1.1, 0.1, -2.6, 1.6, 1.0, 1.1, '#b9ad98', AHSAP_O); vitrin(g, 1.1, 0.12, -2.05, 1.3, 0.75, '#47596a'); blok(g, 1.1, 1.1, -2.45, 1.9, 0.08, 1.6, '#8d9294', DUZ);
    // Deniz feneri
    g.add(koy(IZ.torna([[0.24, 0], [0.16, 1.5], [0.24, 1.55], [0.24, 1.62], [0.14, 1.62]], 14, '#e0dcd0', { doku: 'siva' }), 2.85, 0.1, -1.4)); direk(g, 2.85, 1.72, -1.4, 0.13, 0.22, AMPUL[0], 10, AMPUL[1]); g.add(koy(IZ.koni(0.2, 0.2, 12, '#8a4a42', DUZ), 2.85, 1.94, -1.4)); g.add(koy(IZ.silindir(0.2, 0.218, 0.35, 14, '#8a4a42', DUZ), 2.85, 0.7, -1.4));
    // Yüzer iskeleler, babalar ve bağlı tekneler
    blok(g, -2.7, -0.27, 0.95, 0.5, 0.1, 3.9, '#94795a', AHSAP_O);
    for (let i = 0; i < 2; i++) {
      const z = 0.35 + i * 1.9;
      blok(g, 0.4, -0.27, z, 5.8, 0.1, 0.36, '#94795a', AHSAP_O); insan(g, -1 + i * 2, z, r, -0.17);
      for (let k = 0; k < 6; k++) direk(g, -2.0 + k, -0.6, z + 0.2, 0.04, 0.85, '#6b5a48', 6);
      for (let k = 0; k < 3; k++) { direk(g, -1.5 + k * 2, -0.17, z - 0.1, 0.03, 0.4, '#c9c4b6', 5); top(g, -1.5 + k * 2, 0.27, z - 0.1, 0.05, AMPUL[0], AMPUL[1]); }
    }
    for (let s = 0; s < 4; s++) for (let i = 0; i < 4 - (s > 0); i++) tekne(g, -1.4 + i * 1.35 + (r() - 0.5) * 0.1, -0.42, [-0.4, 1.07, 1.5, 2.97][s], 0.62 + r() * 0.1, sec(r, ['#53697f', '#3f566c', '#8a4a42', '#4a4d50', '#5f7f74']), (s % 2 ? -1 : 1) * Math.PI / 2 + (r() - 0.5) * 0.06, (i + s) % 4 === 3 ? 'motor' : 'bagli');
    korkuluk(g, 0.3, -1.05, 5.4, 0.1, CELIK, 0, 0.3);
    P.bayrak(g, 0.1, -1.4, 2.0); P.palmiye(g, -3.0, 0.1, -1.5, 0.75);
    sofralar(g, r, [[0.7, -1.5], [-0.8, -1.4], [-2.0, -1.4]], { ortu: BEYAZ, sandalye: '#5c7486' }, '#d6cbb2');
    return g;
  }

  // ---------- Müze, sanat ----------
  const MERMER = { doku: 'mermer' }, KURSUN = '#80888c', SIVALI = { doku: 'siva' };
  function heykel(g, x, z, tip) {
    blok(g, x, 0.1, z, 0.34, 0.34, 0.34, '#b9ab8c', TAS);
    const p = tip === 'sutun' ? [[0.13, 0], [0.11, 0.6], [0.17, 0.68], [0.17, 0.74], [0.001, 0.74]] : tip === 'kup' ? [[0.06, 0], [0.2, 0.2], [0.22, 0.36], [0.1, 0.55], [0.13, 0.62], [0.001, 0.62]] : [[0.13, 0], [0.1, 0.2], [0.13, 0.36], [0.12, 0.46], [0.04, 0.52], [0.04, 0.55], [0.07, 0.61], [0.05, 0.69], [0.001, 0.71]];
    g.add(koy(IZ.torna(p, 10, tip === 'kup' ? '#a0755a' : '#d3c9b6', tip === 'kup' ? DUZ : MERMER), x, 0.44, z));
  }
  function pankart(g, x, y, z, h, renk) { blok(g, x, y, z, 0.36, h, 0.03, renk); blok(g, x, y + h * 0.55, z + 0.01, 0.22, h * 0.22, 0.03, BEYAZ); blok(g, x, y + h, z, 0.42, 0.03, 0.05, KOYU); }
  // Kaideli, başlıklı sütun
  function sutun(g, x, y, z, r, h, renk) { g.add(koy(IZ.torna([[r * 1.35, 0], [r * 1.35, h * 0.03], [r * 1.05, h * 0.06], [r * 0.88, h * 0.9], [r * 1.35, h * 0.96], [r * 1.35, h], [0.001, h]], 9, renk, MERMER), x, y, z)); }
  // Kemerli derin açıklık: söve ve içi dolu levha
  function kemerAcik(g, x, y, z, w, h, sove, dolgu, ry) {
    const t = new THREE.Group();
    t.add(cerceve(w, h, 0.08, 0.14, sove, true)); t.add(koy(levha(w, h, dolgu, true), 0, 0, 0.025));
    g.add(koy(t, x, y, z, ry));
  }

  const MUZE = {
    'izmir-kultur-sanat-fabrikasi'(g, r) {
      // Eski Tekel sigara fabrikası: art arda beşik alınlı taş holler, tuğla baca
      const tg = { doku: 'tugla' };
      for (let i = 0; i < 4; i++) {
        const x = -2.25 + i * 1.5;
        kutle(g, x, 0.1, -1.4, 1.49, 1.5, 3.4, i === 3 ? '#a8785e' : '#c2b08c', i === 3 ? tg : TAS); besik(g, x, 1.6, -1.4, 1.52, 0.6, 3.5, '#a87a60', 0);
        besik(g, x, 1.6, 0.34, 1.52, 0.62, 0.08, '#cdbf9f', 0, TAS);
        for (const s of [-0.33, 0.33]) pencere(g, x + s, 0.4, 0.3, 0.36, 0.9, 0, { kemerli: true, cerceve: '#a0654b', dograma: KOYU });
      }
      pencereler(g, 0, -1.4, 5.98, 3.4, 0.5, 0.75, { yuzler: 'y', kemerli: true, cerceve: '#a0654b', ara: 0.9 });
      g.add(koy(IZ.torna([[0.34, 0], [0.34, 0.5], [0.24, 0.6], [0.17, 3.4], [0.23, 3.45], [0.23, 3.65], [0.001, 3.65]], 12, '#a0654b', DUZ), 2.6, 0.1, 1.15));
      camCephe(g, -0.75, 0.1, 0.75, 1.5, 0.95, 0.8, 3, 2); blok(g, -0.75, 1.05, 0.8, 1.8, 0.07, 1.1, KOYU); tabela(g, -0.75, 1.12, 1.25, 1.4, KOYU);
      serit(g, -0.6, 2.3, 5.0, 1.4, '#7f8d5c', 'cim'); P.agac(g, -2.6, 2.3, 0.8, YAPRAK[1]); P.agac(g, 0.8, 2.5, 0.65); P.bank(g, -0.9, 0.13, 2.1, 0); heykel(g, 1.7, 2.4, 'kup');
    },
    apikam(g, r) {
      // Eski itfaiye binası: araç kapıları, üst katta sık pencere, eğitim kulesi
      const tas = '#c9a88a';
      kutle(g, 0, 0.1, -1.3, 5.0, 2.2, 2.6, tas, SIVALI); blok(g, 0, 1.18, -1.3, 5.1, 0.09, 2.7, BEYAZ); blok(g, 0, 2.28, -1.3, 5.2, 0.08, 2.8, BEYAZ); kirmaCati(g, 0, 2.36, -1.3, 5.3, 0.6, 2.9, CATI[1]);
      pencereler(g, 0, -1.3, 5.0, 2.6, 1.48, 0.55, { ara: 0.62, gen: 0.32 }); pencereler(g, 0, -1.3, 5.0, 2.6, 0.45, 0.5, { yuzler: 'ya', ara: 0.9 });
      for (let i = 0; i < 4; i++) { const x = -1.8 + i * 1.2; kemerAcik(g, x, 0.1, 0.0, 0.8, 0.92, BEYAZ, ['#7c3f3a', DUZ]); for (const s of [-0.2, 0.2]) isikli(g, x + s, 0.5, 0.03, 0.2, 0.16, 0.03, CAM); blok(g, x, 0.1, 0.03, 0.02, 0.85, 0.03, KOYU); }
      kutle(g, 1.9, 2.2, -1.9, 0.8, 1.6, 0.8, tas, SIVALI); pencereler(g, 1.9, -1.9, 0.8, 0.8, 3.05, 0.45, { kemerli: true, ara: 0.7 }); kirmaCati(g, 1.9, 3.8, -1.9, 1.05, 0.35, 1.05, CATI[0]);
      // Tarihi itfaiye arabası
      const a = new THREE.Group(); blok(a, 0, 0.14, 0, 1.1, 0.2, 0.42, '#7c3530'); blok(a, 0.32, 0.34, 0, 0.36, 0.26, 0.4, '#7c3530'); blok(a, 0.33, 0.42, 0, 0.3, 0.14, 0.42, '#2b3438'); blok(a, -0.2, 0.44, 0, 0.8, 0.03, 0.2, '#b9ab8c'); for (const x of [-0.35, 0.35]) for (const s of [-1, 1]) yatik(a, x, 0.12, s * 0.2, 0.12, 0.06, 'z', '#2c2e30', 10); g.add(koy(a, -1.4, 0.1, 1.5, 0.3));
      P.agac(g, 2.7, 1.8, 0.8); P.agac(g, -2.8, 2.6, 0.7, YAPRAK[1]); P.bank(g, 0.8, 0.1, 2.3, 0);
    },
    'izmir-mask-muzesi'(g, r) {
      eskiEv(g, r, 3, '#c9a56a', '#7a4f40', '#5d4636');
      // Giriş duvarında maskeler
      for (let i = 0; i < 4; i++) { const m = new THREE.Group(), y = IZ.kure(0.15, don(['#c9b48a', '#7a4a3c', '#d3c9b6', '#5c6f62'], i), DUZ); y.scale.set(0.8, 1.15, 0.4); m.add(y); for (const s of [-0.05, 0.05]) blok(m, s, 0.02, 0.05, 0.05, 0.025, 0.03, '#2f2a26'); blok(m, 0, -0.1, 0.045, 0.08, 0.025, 0.02, '#2f2a26'); g.add(koy(m, [-1.5, -1.0, 0.4, 0.9][i], 0.62, 0.36)); }
    },
    'izmir-kadin-muzesi'(g, r) {
      eskiEv(g, r, 2, '#b7a3b0', '#7f6a80', '#e0dbd0');
      pankart(g, 0.75, 0.3, 0.34, 0.62, '#77679a'); for (const x of [-1.7, 1.2]) saksi(g, x, 0.65, '#a8587c');
    }
  };
  // Dar cephe, cumbalı eski İzmir evi ve iki komşusu
  function eskiEv(g, r, kat, siva, cumba, panjur) {
    bina(g, r, { x: -0.3, z: -1.2, w: 2.9, d: 3.0, kat, katH: 1.0, siva, cumba, panjur, cati: 'kirma' });
    kapi(g, -0.3, 0.1, 0.32, 0.5, 0.82, null, true); basamaklar(g, -0.3, 0.75, 1.1, 2);
    [[-2.5, 1], [1.95, 4]].forEach(([x, s]) => bina(g, r, { x, z: -1.5, w: 1.4, d: 2.4, kat: 2, katH: 0.88, ara: 1.6, siva: don(SIVA, s), cati: 'kirma', catiH: 0.4, bacasiz: true, panjur: don(PANJUR, s) }));
    P.bank(g, -1.8, 0.1, 2.0, 0); P.agac(g, 2.3, 1.8, 0.8); ayakliTabela(g, 0.9, 1.0);
  }
  function muze(v, r) {
    if (!MUZE[v.id]) return galeri(v, r);
    const g = new THREE.Group();
    zemin(g, 6.4, 6.4, don(['#bdb5a4', '#b5b0a2', '#c4bba8'], sira(v)));
    MUZE[v.id](g, r);
    kalabalik(g, r, 5, 0, 2.75, 4.6, 0.6);
    return g;
  }

  // Çağdaş beyaz küp: gölge derzli kaide, tepe ışıklığı, avluda heykel
  function galeri(v, r) {
    const g = new THREE.Group(), s = sira(v) % 2 ? 1 : -1, beyaz = '#dfdcd3';
    zemin(g, 6.4, 6.4, '#b5b2a9', 'beton');
    blok(g, 0, 0.1, -1.2, 4.7, 0.12, 3.1, KOYU);
    kutle(g, 0, 0.22, -1.2, 4.9, 1.35, 3.3, beyaz, SIVALI);
    blok(g, s * 0.8, 1.55, -1.5, 3.4, 0.08, 2.3, KOYU); kutle(g, s * 0.8, 1.62, -1.5, 3.6, 1.2, 2.5, beyaz, SIVALI);
    vitrin(g, -s * 0.9, 0.24, 0.45, 2.6, 1.05, KOYU); kapi(g, s * 1.2, 0.12, 0.45, 0.5, 0.9, KOYU);
    vitrin(g, s * 0.8, 1.9, -0.25, 2.8, 0.55, KOYU); vitrin(g, s * 2.6, 1.9, -1.5, 1.6, 0.55, KOYU, s * Math.PI / 2);
    for (let i = 0; i < 4; i++) besik(g, s * 0.8 - 1.2 + i * 0.8, 2.8, -1.5, 0.6, 0.34, 2.0, VITRIN[0], 0, VITRIN[1]);
    pankart(g, s * 2.1, 0.4, 0.47, 0.95, '#7c504a'); for (const k of [-1, 1]) pencereler(g, 0, -1.2, 4.9, 3.3, 0.7, 0.4, { yuzler: 'a', ara: 1.2, cerceve: beyaz });
    // Kortenden halka ve eğik taş heykel
    g.add(koy(ag(new THREE.TorusGeometry(0.5, 0.1, 6, 18), '#8a5a42', DUZ), -s * 1.7, 0.72, 2.0, 0.5)); blok(g, -s * 1.7, 0.1, 2.0, 0.8, 0.12, 0.5, '#a5a299', BETON); blok(g, s * 1.6, 0.1, 2.2, 0.3, 1.2, 0.3, '#c9c0ab', TAS, 0.5).rotation.z = 0.12;
    P.agac(g, s * 2.7, 1.2, 0.7); P.agac(g, -s * 2.8, -2.8, 0.6, YAPRAK[1]); P.bank(g, 0, 0.1, 2.6, 0);
    kalabalik(g, r, 5, 0, 2.0, 2.6, 1.0);
    return g;
  }

  // ---------- İbadet yapıları ----------
  function minare(g, x, z, R, h, tas) {
    const dk = SIVALI;
    blok(g, x, 0.1, z, R * 3, 0.75, R * 3, tas, TAS);
    g.add(koy(IZ.torna([[R * 1.9, 0], [R * 1.05, 0.35], [R, 0.4], [R * 0.92, h * 0.66], [R * 1.25, h * 0.68], [R * 1.75, h * 0.73], [R * 1.8, h * 0.74], [R * 0.78, h * 0.74], [R * 0.74, h], [R * 0.95, h + 0.03], [R * 0.95, h + 0.08], [0.001, h + 0.08]], 14, tas, dk), x, 0.85, z));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; blok(g, x + Math.cos(a) * R * 1.68, 0.85 + h * 0.74, z + Math.sin(a) * R * 1.68, 0.03, 0.17, R * 0.85, BEYAZ, null, -a); }
    blok(g, x, 0.85 + h * 0.74, z + R * 0.74, 0.14, 0.3, 0.05, KOYU_AHSAP);
    g.add(koy(IZ.torna([[R * 1.02, 0], [R * 0.7, 0.35], [R * 0.3, 0.85], [0.02, 1.15], [0.05, 1.2], [0.015, 1.25], [0.001, 1.45]], 14, KURSUN, { doku: 'kursun' }), x, 0.93 + h, z));
  }
  // Kestanepazarı düzeni: yüksek krem harim, her yanda kemerli tepe duvarı, camlı üç büyük kemerli son cemaat yeri
  function cami(v, r) {
    const g = new THREE.Group(), tas = '#d3cab5', mr = '#e0dacb', ks = '#8d9293', kO = { doku: 'kursun' }, z = -1.05, w = 3.3, H = 2.05, o = z + w / 2;
    zemin(g, 6.2, 6.2, '#b3a994', 'tas');
    kutle(g, 0, 0.1, z, w, H, w, tas, SIVALI); blok(g, 0, 0.1, z, w + 0.12, 0.3, w + 0.12, '#b9b09c', TAS); blok(g, 0, 0.1 + H, z, w + 0.16, 0.1, w + 0.16, mr); blok(g, 0, 1.32, z, w + 0.05, 0.05, w + 0.05, mr);
    for (let k = 0; k < 4; k++) {
      // Yarım daire tepe duvarı: içinde üçlü kemerli pencere
      const f = new THREE.Group();
      kemerLevha(f, 0, H - 0.15, w / 2 - 0.35, 2.1, 1.05 + 0.15, 0.75, tas, SIVALI); f.add(koy(cerceve(1.9, 1.08, 0.12, 0.1, mr, true), 0, H - 0.1, w / 2 + 0.02));
      if (k !== 2) for (const [x, h] of [[-0.36, 0.42], [0, 0.62], [0.36, 0.42]]) pencere(f, x, H + 0.05, w / 2 + 0.025, 0.2, h, 0, { kemerli: true, sade: true, yalin: true, cerceve: mr });
      if (k) { for (const x of [-0.95, 0.95]) { pencere(f, x, 0.45, w / 2, 0.32, 0.65, 0, { kemerli: true, sade: true, cerceve: mr }); f.add(koy(ag(new THREE.CircleGeometry(0.19, 8), mr, DUZ), x, 1.62, w / 2 + 0.006)); f.add(koy(ag(new THREE.CircleGeometry(0.14, 8), CAM[0], CAM[1]), x, 1.62, w / 2 + 0.012)); } pencere(f, 0, 0.45, w / 2, 0.36, 0.72, 0, { kemerli: true, sade: true, cerceve: mr }); }
      for (const x of [-1.58, 1.58]) blok(f, x, 0, w / 2, 0.16, H, 0.1, mr);
      g.add(koy(f, 0, 0.1, z, k * Math.PI / 2));
    }
    const ky = H + 0.2, alem = (x, y, zz, e) => g.add(koy(IZ.torna([[0.03 * e, 0], [0.06 * e, 0.07 * e], [0.015 * e, 0.14 * e], [0.001, 0.36 * e]], 6, '#a89456', DUZ), x, y, zz));
    direk(g, 0, ky, z, 1.2, 0.95, tas, 16, SIVALI); direk(g, 0, ky + 0.95, z, 1.27, 0.07, mr, 20); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; for (const [e, R, m] of [[0.24, 1.185, [mr, DUZ]], [0.15, 1.19, CAM]]) g.add(koy(levha(e, e * 1.6, m, true), Math.sin(a) * R, ky + 0.72 - e * 0.8, z + Math.cos(a) * R, a)); }
    kubbe(g, 0, ky + 1.0, z, 1.2, 0.95, ks, kO, 18); alem(0, ky + 1.93, z, 1.2);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { direk(g, a * 1.28, ky, z + b * 1.28, 0.36, 0.2, tas, 8, SIVALI); kubbe(g, a * 1.28, ky + 0.2, z + b * 1.28, 0.36, 0.32, ks, kO, 8); alem(a * 1.28, ky + 0.5, z + b * 1.28, 0.6); }
    // Son cemaat yeri: demir doğramalı üç yüksek kemer
    const rz = o + 0.42; kutle(g, 0, 0.1, rz, w, 0.35, 0.85, '#b9b09c', TAS); for (let i = 0; i < 3; i++) { const x = -1.05 + i * 1.05; g.add(koy(IZ.kemerli(1.05, 1.5, 0.16, 0.8, 1.32, mr, SIVALI), x, 0.45, rz + 0.36)); g.add(koy(levha(0.8, 1.32, CAM, true), x, 0.45, rz + 0.35)); for (const e of [-0.2, 0, 0.2]) blok(g, x + e, 0.45, rz + 0.38, 0.025, e ? 1.2 : 1.3, 0.03, '#6b5a44'); for (const y of [0.8, 1.2]) blok(g, x, y, rz + 0.38, 0.78, 0.03, 0.03, '#6b5a44'); }
    for (const s of [-1, 1]) blok(g, s * 1.5, 0.45, rz, 0.16, 1.5, 0.8, mr, SIVALI); blok(g, 0, 1.95, rz, w + 0.14, 0.1, 0.98, mr); for (let i = 0; i < 3; i++) kubbe(g, -1.05 + i * 1.05, 2.05, rz, 0.4, 0.2, ks, kO, 8);
    for (let i = 0; i < 4; i++) blok(g, 0, 0.1, rz + 1.08 - i * 0.17, 1.4, 0.085 * (i + 1), 0.18, '#c3bba9', TAS); kapi(g, 0, 0.45, rz + 0.43, 0.42, 0.7, null, true);
    minare(g, -1.95, -2.0, 0.18, 3.4, '#cfc6b2');
    // Şadırvan
    const sx = -1.9, sz = 2.4; g.add(koy(IZ.torna([[0.4, 0], [0.4, 0.34], [0.46, 0.36], [0.46, 0.42], [0.32, 0.42], [0.32, 0.3], [0.001, 0.3]], 8, mr, MERMER), sx, 0.1, sz)); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; direk(g, sx + Math.cos(a) * 0.6, 0.1, sz + Math.sin(a) * 0.6, 0.03, 0.85, mr, 5); } g.add(koy(IZ.torna([[0.8, 0], [0.86, 0], [0.86, 0.05], [0.4, 0.26], [0.001, 0.46]], 8, ks, kO), sx, 0.95, sz));
    P.selvi(g, 2.7, 0.1, 1.2, 0.8); for (let i = 0; i < 2; i++) P.guvercin(g, 0.8 + r() * 1.6, 0.1, 2.2 + r() * 0.7, r() * 6); kalabalik(g, r, 2, 0.9, 2.65, 2.2, 0.5);
    return g;
  }

  function hac(g, x, y, z, s) { blok(g, x, y, z, 0.05 * s, 0.55 * s, 0.05 * s, '#a89456', DUZ); blok(g, x, y + 0.33 * s, z, 0.32 * s, 0.05 * s, 0.05 * s, '#a89456', DUZ); }
  // Sivri kemerli dar pencere (İngiliz gotiği)
  function gotikPencere(g, x, y, z, w, h, ry, renk) {
    const p = new THREE.Group(), k = (a, b, c) => [[-a / 2, c], [a / 2, c], [a / 2, b * 0.62], [a * 0.3, b * 0.84], [0, b], [-a * 0.3, b * 0.84], [-a / 2, b * 0.62]];
    p.add(halka(k(w + 0.13, h + 0.08, -0.05), k(w, h, 0), 0.1, renk));
    const c = ag(new THREE.ShapeGeometry(new THREE.Shape(k(w, h, 0).map(([a, b]) => new THREE.Vector2(a, b)))), CAM[0], CAM[1]); c.position.z = 0.022; p.add(c); blok(p, 0, 0, 0.035, 0.03, h * 0.9, 0.04, renk);
    g.add(koy(p, x, y, z, ry));
  }
  function kilise(v, r) {
    const g = new THREE.Group(), id = v.id, z = -0.7;
    zemin(g, 6.2, 6.2, '#b9b1a0', 'parke');
    if (/vukolos/.test(id)) {
      // Ayavukla: taş bazilika, sekizgen kasnaklı kubbe, neoklasik alınlık
      const tas = '#c9b691', on = z + 2.2;
      kutle(g, 0, 0.1, z, 3.6, 1.9, 4.4, tas, TAS); blok(g, 0, 2.0, z, 3.78, 0.12, 4.5, BEYAZ); kutle(g, 0, 2.1, z - 0.1, 2.0, 0.5, 4.2, tas, TAS); besik(g, 0, 2.6, z - 0.1, 2.2, 0.5, 4.3, CATI[3], 0); for (const s of [-1, 1]) { const c = IZ.kutu(0.98, 0.06, 4.4, CATI[3], { doku: 'kiremit' }); c.rotation.z = -s * 0.28; g.add(koy(c, s * 1.42, 2.22, z)); }
      direk(g, 0, 2.55, z - 0.5, 0.95, 0.8, tas, 8, SIVALI); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; pencere(g, Math.sin(a) * 0.89, 2.95, z - 0.5 + Math.cos(a) * 0.89, 0.24, 0.32, a, { kemerli: true, sade: true }); } direk(g, 0, 3.35, z - 0.5, 1.03, 0.07, BEYAZ, 8); kubbe(g, 0, 3.42, z - 0.5, 0.95, 0.75, KURSUN, { doku: 'kursun' }, 16); hac(g, 0, 4.14, z - 0.5, 0.8);
      kutle(g, 0, 0.1, on - 0.1, 3.7, 2.1, 0.3, tas, TAS); for (let i = 0; i < 4; i++) blok(g, -1.35 + i * 0.9, 0.1, on + 0.07, 0.2, 2.0, 0.12, BEYAZ, MERMER); blok(g, 0, 2.1, on - 0.05, 3.95, 0.12, 0.5, BEYAZ); besik(g, 0, 2.22, on - 0.07, 3.9, 0.85, 0.4, BEYAZ, 0, DUZ); besik(g, 0, 2.28, on + 0.14, 3.2, 0.62, 0.03, '#bfac86', 0, TAS);
      for (const x of [-0.9, 0, 0.9]) { kapi(g, x, 0.1, on + 0.05, x ? 0.4 : 0.52, x ? 0.8 : 1.0, null, true); pencere(g, x, 1.4, on + 0.05, 0.28, 0.42, 0, { kemerli: true, sade: true }); }
      pencereler(g, 0, z, 3.6, 4.4, 0.7, 0.85, { yuzler: 'y', kemerli: true, ara: 0.85 }); basamaklar(g, 0, 2.15, 2.6, 3, '#b8ac93');
      for (const s of [-1, 1]) { afis(g, s * 2.3, 2.1, s > 0 ? '#53697f' : '#7c504a'); P.selvi(g, s * 2.6, 0.1, -2.6, 0.9); P.agac(g, s * 2.7, 0.3, 0.55); }
    } else {
      // Anglikan ve Baptist kiliseleri: gotik taş ya da tuğla köy kilisesi
      const ang = /anglikan/.test(id), tas = ang ? '#b5a582' : '#a87d63', dk = { doku: ang ? 'moloz' : 'tugla' }, sove = '#cfc3a8', cR = ang ? '#7d7f7c' : CATI[2], cO = { doku: 'kiremit' }, o = z + 1.95;
      kutle(g, -0.4, 0.1, z, 2.4, 1.6, 3.9, tas, dk); besik(g, -0.4, 1.7, z, 2.75, 1.35, 3.85, cR, 0, cO); for (const s of [-1, 1]) besik(g, -0.4, 1.7, z + s * 1.95, 2.5, 1.4, 0.18, tas, 0, dk);
      kutle(g, -0.4, 0.1, z - 2.3, 1.7, 1.2, 0.9, tas, dk); besik(g, -0.4, 1.3, z - 2.3, 1.95, 0.95, 1.0, cR, 0, cO);
      gotikPencere(g, -0.4, 1.3, o + 0.09, 0.62, 1.0, 0, sove); kapi(g, -0.4, 0.1, o + 0.02, 0.5, 0.82, null, true);
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const pz = z - 1.4 + i * 0.92; gotikPencere(g, -0.4 + s * 1.2, 0.5, pz, 0.28, 0.85, s * Math.PI / 2, sove); blok(g, -0.4 + s * 1.28, 0.1, pz + 0.46, 0.24, 1.05, 0.16, tas, dk); blok(g, -0.4 + s * 1.27, 1.13, pz + 0.46, 0.3, 0.05, 0.2, sove, TAS).rotation.z = -s * 0.5; }
      if (ang) {
        // Köşe payandalı kare kule, mazgallı taç
        const kx = 1.5, kz = 0.75; hac(g, -0.4, 3.08, o, 0.8);
        kutle(g, kx, 0.1, kz, 1.05, 2.9, 1.05, tas, dk); blok(g, kx, 3.0, kz, 1.16, 0.12, 1.16, sove, TAS);
        for (const a of [-1, 1]) for (const b of [-1, 1]) { blok(g, kx + a * 0.53, 0.1, kz + b * 0.53, 0.2, 2.3, 0.2, tas, dk); blok(g, kx + a * 0.45, 3.0, kz + b * 0.45, 0.2, 0.42, 0.2, sove, TAS); g.add(koy(IZ.piramit(0.2, 0.25, 0.2, sove, TAS), kx + a * 0.45, 3.42, kz + b * 0.45)); }
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); gotikPencere(g, kx + s * 0.525, 2.1, kz + c * 0.525, 0.34, 0.66, a, sove); blok(g, kx + s * 0.5, 3.12, kz + c * 0.5, 0.2, 0.18, 0.12, sove, TAS, a); }
        serit(g, 1.7, 2.1, 2.4, 1.6, '#7f8d5c', 'cim'); for (const [x, zz] of [[1.2, 1.7], [1.8, 1.8], [2.4, 1.9], [1.5, 2.5]]) blok(g, x, 0.12, zz, 0.2, 0.32, 0.06, '#a9a598', TAS);
      } else {
        blok(g, -0.4, 2.95, o - 0.2, 0.5, 0.65, 0.4, tas, dk); for (const s of [-1, 1]) g.add(koy(levha(0.26, 0.4, [KOYU, DUZ], true), -0.4, 3.08, o - 0.2 + s * 0.205, s < 0 ? Math.PI : 0)); besik(g, -0.4, 3.6, o - 0.2, 0.65, 0.35, 0.5, cR, 0, cO); hac(g, -0.4, 3.9, o - 0.2, 0.7);
        kutle(g, 1.6, 0.1, z - 0.9, 1.6, 1.0, 1.6, tas, dk); besik(g, 1.6, 1.1, z - 0.9, 1.75, 0.55, 1.8, cR, Math.PI / 2, cO); pencere(g, 1.7, 0.42, z - 0.1, 0.34, 0.45, 0, { cerceve: sove });
        serit(g, 1.7, 1.6, 2.4, 2.4, '#7f8d5c', 'cim'); tarh(g, r, 1.7, 1.6, 1.4, 0.7, 14); P.bank(g, 1.7, 0.13, 0.8, 0);
      }
      serit(g, -2.4, 0.3, 1.1, 5.2, '#7f8d5c', 'cim'); P.selvi(g, -2.5, 0.1, 2.3, 0.85); P.selvi(g, -2.5, 0.1, -2.4, 0.95); P.agac(g, 2.55, -2.6, 0.85, YAPRAK[1]); P.cam(g, 2.75, 0.5, 0.55);
      for (const [a, b] of [[-1.9, 1.7], [1.5, 2.8]]) blok(g, a, 0.1, 2.98, b, 0.4, 0.13, tas, dk);
    }
    P.lamba(g, -1.5, 0.1, 2.75, 1.3); kalabalik(g, r, 4, 0, 2.6, 2.0, 0.4);
    return g;
  }

  // Altı köşeli yıldız: iki üçgen
  function yildiz(g, x, y, z, R) { for (const a of [Math.PI / 2, -Math.PI / 2]) { const t = ag(new THREE.TorusGeometry(R, R * 0.12, 4, 3), '#a89456', DUZ); t.rotation.z = a; g.add(koy(t, x, y, z)); } }
  function sinagog(v, r) {
    const g = new THREE.Group();
    zemin(g, 6.2, 6.2, '#ada083', 'tas');
    // Havra Sokağı'ndaki alçak Osmanlı havrası: avlu, ahşap sundurma, alaturka kiremit
    const tas = '#c3b08a', ml = { doku: 'moloz' }, z = -1.5, ck = '#cdbf9f';
    kutle(g, 0, 0.1, z, 4.8, 1.35, 2.8, tas, ml); for (let i = 0; i < 3; i++) blok(g, 0, 0.4 + i * 0.4, z, 4.84, 0.05, 2.84, '#a0705a', { doku: 'tugla' }); kirmaCati(g, 0, 1.45, z, 5.3, 0.75, 3.3, CATI[3]); kutle(g, 0, 1.85, z, 1.1, 0.6, 0.9, ck, SIVALI); pencereler(g, 0, z, 1.1, 0.9, 2.12, 0.24, { ara: 0.45, gen: 0.22 }); kirmaCati(g, 0, 2.45, z, 1.4, 0.35, 1.2, CATI[3]);
    for (const x of [-1.9, -1.1, 1.1, 1.9]) pencere(g, x, 0.42, z + 1.41, 0.36, 0.6, 0, { kemerli: true, cerceve: ck, dograma: '#5c7486' }); pencereler(g, 0, z, 4.84, 2.8, 0.45, 0.65, { yuzler: 'y', kemerli: true, ara: 1.0, cerceve: ck });
    kapi(g, 0, 0.1, z + 1.41, 0.6, 0.9, '#5c7486', true);
    for (let i = 0; i < 5; i++) blok(g, -2.2 + i * 1.1, 0.1, 0.75, 0.09, 1.0, 0.09, KOYU_AHSAP); blok(g, 0, 1.08, 0.75, 4.7, 0.09, 0.1, KOYU_AHSAP); const c = IZ.kutu(4.9, 0.06, 1.15, CATI[1], { doku: 'kiremit' }); c.rotation.x = 0.2; g.add(koy(c, 0, 1.24, 0.38));
    // Avlu duvarı, kemerli taş kapı, çeşme
    for (const s of [-1, 1]) { blok(g, s * 1.85, 0.1, 2.85, 2.2, 1.0, 0.16, tas, ml); blok(g, s * 1.85, 1.1, 2.85, 2.25, 0.07, 0.26, CATI[0], { doku: 'kiremit' }); blok(g, s * 2.95, 0.1, 1.4, 0.16, 1.0, 2.8, tas, ml); } g.add(koy(IZ.kemerli(1.5, 1.6, 0.3, 0.8, 1.2, ck, TAS), 0, 0.1, 2.85)); besik(g, 0, 1.7, 2.85, 0.45, 0.2, 1.65, CATI[0], Math.PI / 2); yildiz(g, 0, 1.5, 3.02, 0.11);
    direk(g, 1.9, 0.1, 1.9, 0.32, 0.34, '#cdc4ae', 8, MERMER); direk(g, 1.9, 0.37, 1.9, 0.26, 0.09, SU, 8, { doku: 'cam' }); direk(g, 1.9, 0.1, 1.9, 0.06, 0.7, '#cdc4ae', 8, MERMER);
    P.agac(g, -2.0, 1.9, 0.85, YAPRAK[3]); P.bank(g, -1.0, 0.1, 1.5, 0); saksi(g, 0.9, 1.2, '#a8587c');
    kalabalik(g, r, 4, 0, 2.0, 1.4, 0.6); P.lamba(g, 1.1, 0.1, 2.3, 1.2);
    return g;
  }

  // ---------- Köşk, antik, han ----------
  function kosk(v, r) {
    const g = new THREE.Group(), siva = don(['#d8c9a8', '#cfa988', '#b7c0ba'], sira(v)), z = -1.1, w = 4.0, d = 3.0, H = 1.12, y0 = 0.55, u = y0 + 2 * H;
    zemin(g, 6.4, 6.4, '#7f8d5c', 'cim'); serit(g, 0, 2.3, 1.0, 1.8, '#c1b495', 'parke');
    // Levanten köşkü: taş subasman, köşe kulesi, kemerli veranda
    kutle(g, 0, 0.1, z, w + 0.2, 0.45, d + 0.2, '#b5a98e', TAS); kutle(g, 0, y0, z, w, H * 2, d, siva, SIVALI);
    for (const a of [-1, 1]) for (let i = 0; i < 8; i++) blok(g, a * (w / 2 - 0.08), y0 + i * 0.28, z - d / 2 + 0.08, i % 2 ? 0.26 : 0.36, 0.23, i % 2 ? 0.36 : 0.26, BEYAZ, TAS);
    blok(g, 0, y0 + H - 0.04, z, w + 0.12, 0.09, d + 0.12, BEYAZ); blok(g, 0, u - 0.02, z, w + 0.4, 0.12, d + 0.4, BEYAZ); for (let i = 0; i < 14; i++) blok(g, -1.95 + i * 0.3, u - 0.15, z + d / 2 + 0.09, 0.07, 0.13, 0.16, KOYU_AHSAP); kirmaCati(g, 0, u + 0.1, z, w + 0.5, 0.75, d + 0.5, CATI[1]);
    baca(g, -1.2, u + 0.3, -1.7, 0.85, '#a0654b'); baca(g, 1.0, u + 0.3, -1.6, 0.85, '#a0654b');
    for (const y of [y0 + 0.28, y0 + H + 0.26]) { for (const x of [-1.5, -0.8, 0.55]) if (y > 1 || x !== 0.55) pencere(g, x, y, z + d / 2, 0.3, 0.64, 0, { denizlik: true, panjur: '#56705f' }); pencereler(g, 0, z, w, d, y, 0.62, { yuzler: 'ya', ara: 0.9, panjur: '#56705f' }); }
    // Köşe kulesi
    const kx = 1.75, kz = z + 1.35; direk(g, kx, 0.1, kz, 0.78, u + 0.3, siva, 8, SIVALI); direk(g, kx, u + 0.4, kz, 0.88, 0.1, BEYAZ, 8); g.add(koy(IZ.torna([[0.9, 0], [0.98, 0], [0.6, 0.55], [0.18, 1.2], [0.03, 1.4], [0.07, 1.48], [0.001, 1.65]], 8, '#6f7a7a', { doku: 'kursun' }), kx, u + 0.5, kz));
    for (const y of [y0 + 0.25, y0 + H + 0.25]) for (const a of [-0.5, 0.5, 1.5]) { const t = a * Math.PI / 4; pencere(g, kx + Math.sin(t) * 0.725, y, kz + Math.cos(t) * 0.725, 0.28, 0.62, t, { sade: true, kemerli: y > 1.5 }); }
    // Veranda, balkon, merdiven
    kutle(g, -0.57, 0.1, 0.9, 2.45, 0.45, 1.05, '#b5a98e', TAS); for (let i = 0; i < 3; i++) g.add(koy(IZ.kemerli(0.78, 1.0, 0.12, 0.58, 0.86, BEYAZ, DUZ), -1.35 + i * 0.78, y0, 1.33)); blok(g, -0.57, y0 + 1.0, 0.9, 2.5, 0.1, 1.05, BEYAZ); korkuluk(g, -0.57, 1.36, 2.35, y0 + 1.1, BEYAZ, 0, 0.3); kapi(g, 0.1, y0, z + d / 2, 0.5, 0.86, null, true); basamaklar(g, 0.2, 2.1, 1.0, 5);
    // Bahçe: fıskiyeli havuz, tarh, ferforje çit
    g.add(koy(IZ.torna([[0.62, 0], [0.62, 0.18], [0.5, 0.2], [0.5, 0.08], [0.001, 0.08]], 18, '#c9c0ab', MERMER), -1.9, 0.1, 2.3)); direk(g, -1.9, 0.2, 2.3, 0.49, 0.05, SU, 18, { doku: 'cam' }); g.add(koy(IZ.torna([[0.05, 0], [0.05, 0.35], [0.2, 0.42], [0.001, 0.4]], 10, '#c9c0ab', MERMER), -1.9, 0.2, 2.3));
    tarh(g, r, 1.7, 2.3, 1.5, 0.8, 18); for (const x of [-0.7, 0.75]) for (let i = 0; i < 4; i++) cali(g, x, 0.1, 1.9 + i * 0.32, 0.15, '#586c42');
    for (const s of [-1, 1]) { blok(g, s * 1.75, 0.55, 3.08, 2.4, 0.03, 0.03, KOYU); blok(g, s * 0.55, 0.1, 3.08, 0.2, 0.8, 0.2, TASR, TAS); for (let i = 0; i < 10; i++) blok(g, s * (0.75 + i * 0.24), 0.1, 3.08, 0.025, 0.55, 0.025, KOYU); }
    P.palmiye(g, -2.75, 0.1, 0.6, 1.1); P.agac(g, 2.85, -2.75, 0.7, YAPRAK[1]); P.cam(g, -2.8, -2.8, 0.8); kalabalik(g, r, 2, 0.1, 2.6, 0.6, 0.4);
    return g;
  }

  function antik(v, r) {
    const g = new THREE.Group(), tas = '#cfc3a4', koyu = '#b5a27e', orta = '#aa9872', mer = '#cfc5ad';
    zemin(g, 6.8, 6.8, '#a39770', 'cim');
    if (/tiyatro/.test(v.id)) {
      // Yamaca oyulmuş, kısmen açılmış cavea; sahne binası kalıntıları
      const zc = 1.1;
      for (let k = 0; k < 10; k++) { const R = 1.0 + k * 0.29; halkaDilim(g, 0, 0.1, zc, R, R + 0.3, Math.PI - 1.3 + (k > 5 ? r() * 0.3 : 0), Math.PI + 1.3 - (k > 4 ? r() * 0.7 : 0), 0.17 * (k + 1), k === 5 ? koyu : k % 2 ? tas : '#c6b998', TAS); }
      for (let j = 0; j < 4; j++) { const a = 0.6 + j * 0.64; for (let k = 0; k < 8; k++) { const R = 1.06 + k * 0.29; blok(g, Math.cos(a) * R, 0.1 + 0.17 * (k + 1), zc - Math.sin(a) * R, 0.14, 0.08, 0.24, '#b3a580', TAS, a); } }
      direk(g, 0, 0.1, zc, 0.98, 0.04, '#c4b795', 24, TAS);
      for (let i = 0; i < 6; i++) blok(g, -2.0 + i * 0.8, 0.1, 2.35, 0.7, 0.3 + r() * 0.75, 0.32, i % 2 ? tas : koyu, { doku: i % 2 ? 'tas' : 'moloz' }); for (const [x, h] of [[-1.5, 1.1], [-0.6, 0.6], [0.9, 1.2], [1.7, 0.45]]) sutun(g, x, 0.1, 2.02, 0.08, h, mer);
      for (let i = 0; i < 10; i++) blok(g, (r() - 0.5) * 5.0, 0.1, 2.8 + r() * 0.35, 0.18 + r() * 0.2, 0.14, 0.16, tas, TAS, r() * 3).rotation.z = r() * 0.3;
      for (const [x, z] of [[-3.05, 1.4], [3.05, 1.0], [-3.0, -2.9], [3.0, -2.9]]) P.agac(g, x, z, 0.5 + r() * 0.15, YAPRAK[3]); for (let i = 0; i < 9; i++) cali(g, -3 + i * 0.75, 0.1, -3.15, 0.14 + r() * 0.06, '#8a8a5c');
      for (let i = 0; i < 4; i++) blok(g, 1.6 + i * 0.45, 0.1, 3.15, 0.03, 0.35, 0.03, AHSAP); blok(g, 2.28, 0.4, 3.15, 1.4, 0.03, 0.01, '#a8714f'); kalabalik(g, r, 4, 0, 1.2, 1.4, 0.6);
      return g;
    }
    // Eski Smyrna höyüğü: Athena Tapınağı podyumu, ızgara planlı ev temelleri, sur
    const y = 0.45;
    g.add(koy(IZ.kabarik([[-3.0, -3.0], [2.6, -3.1], [3.1, -0.4], [2.2, 1.0], [-0.6, 1.4], [-3.1, 0.6]].reverse(), 0.35, '#9d9068', { doku: 'cim' }), 0, 0.1, 0));
    kutle(g, -0.8, y, -1.4, 3.6, 0.3, 2.5, koyu, TAS); blok(g, -0.8, y + 0.3, -1.4, 3.3, 0.1, 2.2, tas, TAS);
    for (let i = 0; i < 5; i++) for (const zz of [-2.3, -0.5]) { const tam = zz < -1 && i < 3, h = [0.25, 0.8, 0.4, 0.95, 0.2][(i + (zz > -1 ? 2 : 0)) % 5]; g.add(koy(IZ.torna(tam ? [[0.16, 0], [0.16, 0.06], [0.11, 0.1], [0.095, 1.12], [0.17, 1.24], [0.17, 1.35], [0.001, 1.35]] : [[0.16, 0], [0.16, 0.06], [0.11, 0.1], [0.1, h], [0.001, h]], 12, mer, MERMER), -2.2 + i * 0.7, y + 0.4, zz)); }
    blok(g, -1.5, y + 1.75, -2.3, 1.75, 0.2, 0.3, mer, TAS); blok(g, -1.3, y + 1.95, -2.3, 1.0, 0.1, 0.36, '#c6b998', TAS);
    const duvar = (x, z, w, d) => blok(g, x, y, z, w, 0.12 + r() * 0.2, d, sec(r, [koyu, orta, '#bcae8a']), { doku: 'moloz' });
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const x = 1.5 + k * 0.72, z = -2.7 + i * 0.75; duvar(x, z, 0.72, 0.09); duvar(x - 0.35, z + 0.36, 0.09, 0.66); if (r() < 0.8) duvar(x + 0.1, z + 0.4, 0.4, 0.07); }
    for (let i = 0; i < 9; i++) blok(g, -2.9 + i * 0.68, 0.1, 1.75 + Math.sin(i * 0.7) * 0.2, 0.7, 0.4 + r() * 0.35, 0.4, i % 2 ? koyu : orta, TAS, 0.1 * Math.sin(i));
    for (let i = 0; i < 3; i++) yatik(g, -1.6 + i * 0.9, 0.22, 2.45, 0.12, 0.5, 'x', mer, 10, MERMER);
    // Kazı örtüsü, gezi yolu, bilgi panosu
    for (const x of [1.3, 2.5]) for (const z of [-0.4, 0.4]) direk(g, x, y, z, 0.025, 0.95, CELIK, 5); const c = IZ.kutu(1.5, 0.04, 1.1, '#cfc9ba', DUZ); c.rotation.x = 0.12; g.add(koy(c, 1.9, y + 0.95, 0.0));
    serit(g, 0.1, 3.0, 6.0, 0.45, '#94795a', 'ahsap'); for (let i = 0; i < 9; i++) blok(g, -2.78 + i * 0.72, 0.12, 2.78, 0.03, 0.3, 0.03, AHSAP); blok(g, 0.1, 0.42, 2.78, 5.9, 0.03, 0.03, AHSAP);
    blok(g, 2.7, 0.1, 2.5, 0.5, 0.45, 0.04, AHSAP); blok(g, 2.7, 0.3, 2.53, 0.42, 0.22, 0.03, BEYAZ); kalabalik(g, r, 4, 0, 3.0, 4.5, 0.2); insan(g, 1.8, 0.0, r, y);
    P.agac(g, -2.95, 2.35, 0.45, YAPRAK[3]); P.selvi(g, 3.1, 0.1, -3.0, 0.7); for (let i = 0; i < 8; i++) cali(g, -3 + r() * 5.4, 0.42, -2.85 + r() * 0.12, 0.12, '#8a8a5c');
    return g;
  }

  function han(v, r) {
    const g = new THREE.Group(), tas = don(['#c4b28d', '#b9a684'], sira(v)), tg = '#a0705a', ml = { doku: 'moloz' }, tu = { doku: 'tugla' };
    zemin(g, 6.2, 6.2, '#b0a388', 'tas');
    // Dört kanat, tuğla hatıllı moloz duvar, avluya bakan revak
    for (const [x, z, w, d] of [[0, -2.25, 5.6, 1.1], [0, 2.25, 5.6, 1.1], [-2.25, 0, 1.1, 3.4], [2.25, 0, 1.1, 3.4]]) { kutle(g, x, 0.1, z, w, 1.9, d, tas, ml); for (let i = 0; i < 3; i++) blok(g, x, 0.55 + i * 0.5, z, w + 0.04, 0.06, d + 0.04, tg, tu); blok(g, x, 2.0, z, w + 0.14, 0.09, d + 0.14, tg, tu); }
    for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) kubbe(g, -2.2 + i * 1.1, 2.09, s * 2.25, 0.45, 0.34, KURSUN, { doku: 'kursun' }, 12); for (let i = 0; i < 3; i++) kubbe(g, s * 2.25, 2.09, -1.1 + i * 1.1, 0.45, 0.34, KURSUN, { doku: 'kursun' }, 12); for (let i = 0; i < 4; i++) g.add(koy(IZ.kemerli(0.82, 0.95, 0.12, 0.6, 0.8, '#c9b691', TAS), -1.23 + i * 0.82, 0.1, s * 1.5)); blok(g, 0, 1.05, s * 1.55, 3.3, 0.07, 0.36, TASR, TAS); }
    kemerAcik(g, 0, 0.1, 2.84, 1.0, 1.4, '#c9b691', [KOYU, DUZ]); for (const x of [-2.2, -1.35, 1.35, 2.2]) { pencere(g, x, 1.2, 2.82, 0.26, 0.42, 0, { kemerli: true, sade: true, cerceve: tg }); vitrin(g, x, 0.12, 2.82, 0.6, 0.65, KOYU_AHSAP); }
    sofralar(g, r, [[-0.8, -0.6], [0.7, 0.7], [-0.7, 0.8]], { ortu: '#8a4a42', sandalye: AHSAP }); P.agac(g, 0.5, -0.5, 0.8); direk(g, -0.1, 0.1, 0.1, 0.28, 0.3, TASR, 8, MERMER); kalabalik(g, r, 3, 0, 0.2, 2, 2);
    return g;
  }
  // ---------- Fotoğrafa bakılarak yapılan yerler ----------
  // Silüet, cephe düzeni ve renkler gerçek yapının fotoğraflarıyla karşılaştırıldı; ölçüler katalog tabanına sığacak kadar kısaltıldı.
  const saf = (doku) => ({ doku: doku || 'siva', saf: true });
  function ucgenler(g, k, renk, o) {
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(k.flat(2)), 3));
    q.computeVertexNormals();
    g.add(ag(q, renk, o));
  }
  // Köşeleri yuvarlatılmış dikdörtgen kontur; n köşe başına dilim
  function yuvarlak(w, d, R, n) {
    const p = [];
    [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, k]) => { for (let i = 0; i <= n; i++) { const a = (k + i / n) * Math.PI / 2; p.push([sx * (w / 2 - R) + Math.cos(a) * R, sz * (d / 2 - R) + Math.sin(a) * R]); } });
    return p;
  }
  // Kapalı konturu eşit aralıklı n noktaya böler
  function esit(p, n) {
    const m = p.length, u = [0]; for (let i = 0; i < m; i++) u.push(u[i] + Math.hypot(p[(i + 1) % m][0] - p[i][0], p[(i + 1) % m][1] - p[i][1]));
    const c = []; for (let k = 0, i = 0; k < n; k++) { const t = (k / n) * u[m]; while (u[i + 1] <= t) i++; const f = (t - u[i]) / (u[i + 1] - u[i]), a = p[i], b = p[(i + 1) % m]; c.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
    return c;
  }
  // Çubuk harfler: her çizgi [x0, y0, x1, y1], hücre 0.62 x 1
  const HARF = {
    D: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0, 0, 0.5, 0], [0.58, 0.08, 0.58, 0.92]], F: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0, 0.5, 0.5, 0.5]],
    A: [[0, 0, 0.3, 1], [0.6, 0, 0.3, 1], [0.13, 0.35, 0.47, 0.35]], B: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0, 0.5, 0.5, 0.5], [0, 0, 0.5, 0], [0.55, 0, 0.55, 1]], C: [[0.6, 1, 0, 1], [0, 0, 0, 1], [0, 0, 0.6, 0]],
    E: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0, 0.5, 0.5, 0.5], [0, 0, 0.6, 0]], G: [[0.6, 1, 0, 1], [0, 0, 0, 1], [0, 0, 0.6, 0], [0.6, 0, 0.6, 0.5]], H: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 0.5, 0.6, 0.5]], I: [[0, 0, 0, 1]],
    K: [[0, 0, 0, 1], [0, 0.45, 0.6, 1], [0.15, 0.55, 0.6, 0]], L: [[0, 0, 0, 1], [0, 0, 0.48, 0]], M: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 1, 0.3, 0.4], [0.3, 0.4, 0.6, 1]], N: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 1, 0.6, 0]],
    O: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 1, 0.6, 1], [0, 0, 0.6, 0]], P: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0.5], [0, 0.5, 0.6, 0.5]], R: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.6, 0.5], [0, 0.5, 0.6, 0.5], [0.25, 0.5, 0.6, 0]],
    S: [[0.6, 1, 0, 1], [0, 1, 0, 0.5], [0, 0.5, 0.6, 0.5], [0.6, 0.5, 0.6, 0], [0.6, 0, 0, 0]], T: [[0.3, 0, 0.3, 1], [0, 1, 0.6, 1]], U: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 0, 0.6, 0]], V: [[0, 1, 0.3, 0], [0.6, 1, 0.3, 0]],
    W: [[0, 1, 0.12, 0], [0.12, 0, 0.3, 0.7], [0.3, 0.7, 0.48, 0], [0.48, 0, 0.6, 1]], Y: [[0, 1, 0.3, 0.5], [0.6, 1, 0.3, 0.5], [0.3, 0.5, 0.3, 0]], Z: [[0, 1, 0.6, 1], [0.6, 1, 0, 0], [0, 0, 0.6, 0]]
  };
  Object.assign(HARF, {
    'İ': [...HARF.I, [0, 1.32, 0, 1.32]], 'Ö': [...HARF.O, [0.12, 1.32, 0.12, 1.32], [0.48, 1.32, 0.48, 1.32]], 'Ü': [...HARF.U, [0.12, 1.32, 0.12, 1.32], [0.48, 1.32, 0.48, 1.32]],
    'Ğ': [...HARF.G, [0.1, 1.42, 0.3, 1.27], [0.3, 1.27, 0.5, 1.42]], 'Ç': [...HARF.C, [0.3, 0, 0.3, -0.27], [0.3, -0.27, 0.12, -0.27]], 'Ş': [...HARF.S, [0.3, 0, 0.3, -0.27], [0.3, -0.27, 0.12, -0.27]]
  });
  // Her harf kendi genişliğini alır, aralar eşit kalır; levha verilirse yazının arkası kapanır
  function harfler(g, x, y, z, w, h, yazi, renk, isik, levhaRenk) {
    const L = [...yazi], en0 = (c) => (c === ' ' ? 0.25 : Math.max(...HARF[c].map((q) => Math.max(q[0], q[2])))), top0 = L.reduce((t, c) => t + en0(c), 0), k = Math.min(h * 0.17, (w / L.length) * 0.2), ara = k * 1.9;
    const en = Math.min((w - k - ara * (L.length - 1)) / top0, h * 1.25), boy = top0 * en + ara * (L.length - 1);
    let sol = x - boy / 2;
    L.forEach((c) => {
      (HARF[c] || []).forEach(([x0, y0, x1, y1]) => {
        const dx = (x1 - x0) * en, dy = (y1 - y0) * (h - k), b = IZ.kutu(k, Math.hypot(dx, dy) + (dx && dy ? 0 : k), 0.045, renk, isik || DUZ);
        b.geometry.translate(0, -(Math.hypot(dx, dy) + (dx && dy ? 0 : k)) / 2, 0); b.rotation.z = -Math.atan2(dx, dy);
        g.add(koy(b, sol + ((x0 + x1) / 2) * en, y + k / 2 + ((y0 + y1) / 2) * (h - k), z));
      });
      sol += en0(c) * en + ara;
    });
    if (levhaRenk) blok(g, x, y - h * 0.12, z - 0.034, boy + k * 4, h * (/[İÖÜĞ]/.test(yazi) ? 1.5 : 1.24), 0.02, levhaRenk);
  }
  // Az üçgenli arka cephe penceresi: cam ve lento
  function duzPencere(g, x, y, z, w, h, ry, sove) { const t = new THREE.Group(); t.add(koy(levha(w, h, CAM), 0, 0, 0.012)); if (sove) blok(t, 0, -0.06, 0.02, w + 0.1, 0.05, 0.07, sove); g.add(koy(t, x, y, z, ry)); }
  // Sahayı dört yandan saran basamaklı tribün çanağı
  function canak(g, r, w, d, sir, beton, renkler) {
    const dh = 0.21, dz = 0.2;
    for (let k = 0; k < sir; k++) for (const s of [-1, 1]) {
      const h = 0.15 + (k + 1) * dh, zz = d / 2 + (k + 0.5) * dz, xx = w / 2 + (k + 0.5) * dz, c = don(renkler, k);
      blok(g, 0, 0.1, s * zz, w + 2 * (k + 1) * dz, h, dz, beton, BETON); blok(g, 0, 0.1 + h, s * (zz + 0.03), w + 2 * k * dz, 0.06, 0.1, c, saf('duz'));
      blok(g, s * xx, 0.1, 0, dz, h, d + 2 * k * dz, beton, BETON); blok(g, s * (xx + 0.03), 0.1 + h, 0, 0.1, 0.06, d + 2 * k * dz - 0.1, c, saf('duz'));
    }
    for (let i = 0; i < 60; i++) { const k = Math.floor(r() * sir), s = r() < 0.5 ? -1 : 1, y = 0.36 + (k + 1) * dh; if (r() < 0.6) top(g, (r() - 0.5) * w, y, s * (d / 2 + (k + 0.6) * dz), 0.05, sec(r, KISI)); else top(g, s * (w / 2 + (k + 0.6) * dz), y, (r() - 0.5) * d, 0.05, sec(r, KISI)); }
  }

  // Uzundere'deki 37,5 metrelik Nasreddin Hoca heykeli, ilk yıllarındaki boyalı haliyle (heykel bugün tek renk gri):
  // camlı yuvarlak kaidenin üstünde oturmuş, önündeki kazana kaşık sallıyor. İçi Çocuk Kültür Bilim Merkezi.
  function nasreddinHoca(g, r) {
    const cubbe = '#b9565a', yaka = '#96444a', salvar = '#4f7fae', sarik = '#e8dfc6', sargi = '#bfa276', tepe = '#3f7a4a', sakal = '#edeae2', ten = '#d7a583', kas = '#9d978c', goz = '#33302d',
      kazan = '#b0623e', kusak = '#8d4c31', sari = '#dcb646', asa = '#75503a', kaide = '#e2d6b6', paye = '#d9b98c', tumsek = '#dcb955', demir = '#7d8386';
    zemin(g, 6.4, 6.4, '#cabfac', 'parke');
    const h = new THREE.Group(), Y = 0.77, kz = 1.3, V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
    const kure = (ust, x, y, z, c, sx, sy, sz, renk, o) => { const m = koy(IZ.kure(c, renk, o || BETON), x, y, z); m.scale.set(sx, sy, sz); ust.add(m); return m; };
    // Yatay halka; eğim ve yön verilirse o yöne yatık sargı
    const halka = (ust, R, t, x, y, z, renk, egim, yon, o) => { const m = koy(ag(new THREE.TorusGeometry(R, t, 4, 20), renk, o || BETON), x, y, z); m.rotation.order = 'YXZ'; m.rotation.set(Math.PI / 2 + (egim || 0), yon || 0, 0); ust.add(m); return m; };
    // Kaide yapısı: ön yarısı camlı ve payeli, damı korkuluklu teras; çevresinde sarı tümsekler
    h.add(IZ.silindir(1.72, 1.72, Y - 0.05, 28, kaide, BETON), koy(IZ.silindir(1.78, 1.78, 0.05, 28, paye, BETON), 0, Y - 0.05, 0));
    for (let i = 0; i < 15; i++) {
      const a = (i - 7) * 0.25, b = a + 0.125;
      isikli(h, Math.sin(a) * 1.705, 0.14, Math.cos(a) * 1.705, 0.32, 0.48, 0.06, CAM, a);
      if (i < 14) blok(h, Math.sin(b) * 1.72, 0.06, Math.cos(b) * 1.72, 0.07, 0.62, 0.05, paye, BETON, b);
    }
    blok(h, 0, 0.62, 1.9, 0.8, 0.04, 0.36, paye, BETON);
    halka(h, 1.73, 0.012, 0, Y + 0.14, 0, demir, 0, 0, METAL);
    for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; blok(h, Math.sin(a) * 1.73, Y, Math.cos(a) * 1.73, 0.02, 0.14, 0.02, demir, METAL); }
    for (const [x, z, c, yk, s] of [[-1.62, 0.78, 0.6, 0.7, 1], [1.64, 0.52, 0.55, 0.62, -1], [-1.22, -1.25, 0.72, 0.98, 0], [1.18, -1.3, 0.7, 0.92, 0]]) {
      kubbe(h, x, 0, z, c, yk, tumsek, BETON, 14);
      for (let i = 0; s && i < 3; i++) { const a = s * (-0.55 - i * 0.6); kemerLevha(h, x + Math.sin(a) * c * 0.97, 0.06, z + Math.cos(a) * c * 0.97, 0.13, 0.24, 0.06, CAM[0], CAM[1], a); }
    }
    // Cübbe omuzlardan kaideye çan gibi açılır; boynunda yaka, göğsünde pencere
    const gv = koy(new THREE.Group(), 0, Y, -0.2); gv.scale.z = 0.8; h.add(gv);
    gv.add(IZ.torna([[1.2, 0], [1.22, 0.22], [1.12, 0.55], [0.98, 0.92], [0.9, 1.3], [0.84, 1.62], [0.72, 1.86], [0.52, 2.04], [0.32, 2.15], [0.25, 2.18]], 20, cubbe, BETON));
    halka(gv, 0.5, 0.055, 0, 2.05, 0, yaka, 0.15);
    isikli(h, 0, 2.14, 0.5, 0.5, 0.36, 0.06, CAM); for (const s of [-1, 1]) blok(h, s * 0.085, 2.14, 0.515, 0.02, 0.36, 0.05, cubbe, BETON); blok(h, 0, 2.31, 0.515, 0.5, 0.02, 0.05, cubbe, BETON);
    // Bacaklar: dizler iki yana açık, mavi şalvar; kalkık burunlu sarı çarıklar
    for (const s of [-1, 1]) {
      const diz = [s * 0.97, Y + 0.62, 0.68], bilek = [s * 0.84, Y + 0.2, 1.02];
      h.add(P.uzuv([s * 0.5, Y + 0.4, 0], diz, 0.44, 0.37, salvar, BETON), P.uzuv(diz, bilek, 0.36, 0.23, salvar, BETON));
      kure(h, diz[0], diz[1], diz[2], 0.37, 1, 1, 1, salvar); kure(h, bilek[0], bilek[1], bilek[2], 0.24, 1, 0.9, 1, salvar);
      kure(h, s * 0.8, Y + 0.09, 1.16, 0.15, 0.9, 0.6, 1.5, sari).rotation.y = -s * 0.4;
      const burun = koy(IZ.koni(0.06, 0.15, 6, sari, BETON), s * 0.715, Y + 0.1, 1.35); burun.rotation.x = 0.4; h.add(burun);
    }
    // Kollar: geniş yenli; ellerde parmaklar. s: başparmağın yanı
    function kol(omuz, dirsek, el, s) {
      const yon = V(el).sub(V(dirsek)).normalize(), bilek = V(el).addScaledVector(yon, -0.24).toArray(), yen = V(el).addScaledVector(yon, -0.18).toArray();
      kure(h, omuz[0] * 0.95, omuz[1] + 0.02, omuz[2] - 0.04, 0.34, 1.05, 0.9, 1, cubbe); kure(h, dirsek[0], dirsek[1], dirsek[2], 0.24, 1, 1, 1, cubbe);
      h.add(P.uzuv(omuz, dirsek, 0.27, 0.235, cubbe, BETON), P.uzuv(dirsek, bilek, 0.225, 0.26, cubbe, BETON), P.uzuv(bilek, yen, 0.27, 0.27, yaka, BETON));
      const e = koy(new THREE.Group(), el[0], el[1], el[2]);
      kure(e, 0, 0, 0, 0.18, 1.1, 0.5, 1.15, ten);
      for (let i = 0; i < 4; i++) blok(e, -0.135 + i * 0.09, -0.04, 0.2, 0.075, 0.07, 0.24, ten, BETON);
      blok(e, s * 0.2, -0.04, 0.06, 0.075, 0.07, 0.2, ten, BETON, s * 0.5);
      e.rotation.order = 'YXZ'; e.rotation.set(0.3, Math.atan2(yon.x, yon.z), 0); h.add(e);
    }
    kol([-0.66, 2.68, -0.16], [-1.08, 2.12, 0.3], [-0.62, 2.32, 0.86], 1);   // sağ el kaşığın sapında
    kol([0.66, 2.68, -0.16], [1.08, 2.1, 0.3], [0.8, 2.18, 0.96], -1);       // sol el kazanın ağzında
    // Baş: gözler, kaşlar, burun, iki yana sarkan bıyık, göğse inen sakal
    const bas = koy(new THREE.Group(), 0, 3.21, -0.08); bas.scale.setScalar(0.86); h.add(bas);
    kure(bas, 0, 0, 0, 0.41, 1, 1.06, 1, ten); kure(bas, 0, 0.01, 0.4, 0.085, 1, 1.2, 1.1, ten);
    kure(bas, 0, -0.06, -0.07, 0.425, 1, 0.95, 1, sakal);   // ensede ve şakaklarda ak saç
    for (const s of [-1, 1]) {
      blok(bas, s * 0.16, 0.15, 0.355, 0.18, 0.04, 0.06, kas, BETON, s * 0.4).rotation.z = s * -0.14;
      kure(bas, s * 0.15, 0.065, 0.36, 0.06, 1.3, 0.8, 0.5, '#f3efe6'); kure(bas, s * 0.15, 0.062, 0.385, 0.032, 1, 1, 0.6, goz);
      kure(bas, s * 0.14, -0.13, 0.385, 0.13, 1.35, 0.5, 0.7, sakal).rotation.z = s * -0.5;
    }
    const sk = koy(IZ.torna([[0.001, -0.66], [0.17, -0.55], [0.31, -0.33], [0.35, -0.14], [0.3, 0]], 14, sakal, BETON), 0, -0.09, 0.26); sk.scale.z = 0.72; sk.rotation.x = -0.42; bas.add(sk);
    // Kavuk: hafif arkaya yatık, çapraz sargılı krem gövde; üstünde sivri yeşil tepe
    const kavuk = koy(new THREE.Group(), 0, 0.48, 0), kv = new THREE.Group(); kavuk.rotation.x = -0.1; kv.scale.y = 0.58; kavuk.add(kv); bas.add(kavuk);
    kv.add(IZ.kure(0.62, sarik, BETON)); for (let i = 0; i < 5; i++) halka(kv, 0.615, 0.03, 0, 0, 0, sargi, 0.35 + (i % 2) * 0.3, i * 1.257).scale.z = 2.4;
    kavuk.add(koy(IZ.torna([[0.16, 0], [0.27, 0.1], [0.29, 0.22], [0.23, 0.36], [0.12, 0.47], [0.04, 0.54], [0.001, 0.58]], 12, tepe, BETON), 0, 0.3, 0));
    // Kazan: geniş ağızlı, kuşaklı ve kulplu; içi teras, gövdesinde yuvarlak pencereler
    h.add(koy(IZ.torna([[0.001, 0], [0.42, 0], [0.6, 0.3], [0.72, 0.75], [0.78, 1.1], [0.9, 1.22], [0.92, 1.32], [0.82, 1.32], [0.74, 1.0], [0.001, 1.0]], 22, kazan, BETON), 0, Y, kz));
    halka(h, 0.91, 0.05, 0, Y + 1.29, kz, kusak); halka(h, 0.735, 0.028, 0, Y + 0.75, kz, kusak); halka(h, 0.61, 0.028, 0, Y + 0.3, kz, kusak);
    for (const s of [-1, 1]) h.add(koy(ag(new THREE.TorusGeometry(0.14, 0.04, 4, 10), kusak, BETON), s * 0.79, Y + 0.98, kz));
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.45; h.add(koy(IZ.kure(0.055, CAM[0], CAM[1]), Math.sin(a) * 0.66, Y + 0.52, kz + Math.cos(a) * 0.66)); }
    // Kaşık kazanın ağzında, asa sağ yanında
    h.add(P.uzuv([-0.84, 2.37, 0.69], [0.5, 2.17, 1.74], 0.04, 0.035, sari, BETON)); kure(h, 0.62, 2.16, 1.83, 0.2, 0.85, 0.35, 1.25, sari).rotation.y = 0.906;
    h.add(P.uzuv([-1.5, Y, 0.45], [-1.37, 2.72, 0.34], 0.05, 0.042, asa, AHSAP_O)); kure(h, -1.37, 2.76, 0.34, 0.085, 1, 0.8, 1, asa, AHSAP_O);
    h.scale.setScalar(1.1); g.add(koy(h, 0, 0.1, -0.45));
    // Meydan: girişin iki yanında çalılar, çimler, bekçi kulübesi
    for (const s of [-1, 1]) {
      for (let i = 0; i < 2; i++) { const a = s * (0.42 + i * 0.3); cali(g, Math.sin(a) * 2.45, 0.1, -0.45 + Math.cos(a) * 2.45, 0.16, YAPRAK[(i + s + 1) % 4]); }
      serit(g, s * 2.45, -2.3, 1.3, 1.6, '#7f8d5c', 'cim');
    }
    P.agac(g, -2.5, -2.4, 0.75); P.agac(g, 2.5, -2.3, 0.7, YAPRAK[1]); P.agac(g, 2.75, 2.55, 0.6);
    kutle(g, -2.55, 0.1, 2.3, 0.5, 0.48, 0.5, '#d9d4c8'); blok(g, -2.55, 0.58, 2.3, 0.62, 0.05, 0.62, '#8e9497'); isikli(g, -2.55, 0.3, 2.56, 0.26, 0.18, 0.02, CAM);
    P.bank(g, 1.3, 0.1, 2.75, Math.PI); kalabalik(g, r, 4, -0.4, 2.7, 3.2, 0.5);
  }

  const OZEL = {
    'nasreddin-hoca-cocuk-kultur-bilim-merkezi': nasreddinHoca,
    'gursel-aksel-stadyumu'(g, r) {
      // Düşey lamelli gri kutu, ahşap tonlu kuşak ve beyaz çatı halkası, kırmızı koltuklar, camlı köşe
      zemin(g, 7.2, 7.2, '#b0aca2', 'beton');
      const W = 6.3, D = 5.2, H = 1.75, w = 3.3, d = 2.2, y = H + 0.1;
      saha(g, w, d, 0.1); canak(g, r, w, d, 6, '#8f8d88', ['#a3322c', '#a3322c', '#98302b']);
      for (const s of [-1, 1]) {
        blok(g, 0, 0.45, s * (D / 2 - 0.06), W, H - 0.35, 0.1, '#6f7274', BETON); blok(g, s * (W / 2 - 0.06), 0.45, 0, 0.1, H - 0.35, D, '#6f7274', BETON);
        for (let i = 0; i < 27; i++) blok(g, -W / 2 + 0.12 + i * (W - 0.24) / 26, 0.42, s * D / 2, 0.07, H - 0.34, 0.14, i % 4 ? '#b9b8b2' : '#d4d2ca');
        for (let i = 0; i < 22; i++) blok(g, s * W / 2, 0.42, -D / 2 + 0.12 + i * (D - 0.24) / 21, 0.14, H - 0.34, 0.07, i % 4 ? '#b9b8b2' : '#d4d2ca');
        for (let i = 0; i < 8; i++) blok(g, -W / 2 + 0.25 + i * (W - 0.5) / 7, 0.1, s * (D / 2 - 0.15), 0.12, 0.35, 0.12, '#a29d92', BETON);
        blok(g, 0, y, s * (D / 2 - 0.22), W + 0.2, 0.09, 0.55, '#8d7450', AHSAP_O); blok(g, s * (W / 2 - 0.22), y, 0, 0.55, 0.09, D - 0.98, '#8d7450', AHSAP_O);
        blok(g, 0, y, s * (D / 2 - 0.74), W - 0.99, 0.07, 0.5, '#d6d6d0'); blok(g, s * (W / 2 - 0.74), y, 0, 0.5, 0.07, D - 1.98, '#d6d6d0');
      }
      harfler(g, 0, 1.12, -d / 2 - 0.72, 2.7, 0.36, 'GÖZTEPE', '#d8b23c', saf('duz'));
      for (const x of [-1.8, 1.8]) for (const z of [-1.35, 1.35]) for (let i = 0; i < 3; i++) isikli(g, x + (i - 1) * 0.3, y - 0.05, z, 0.18, 0.06, 0.1, AMPUL);
      // Kırmızı saçaklı cam blok
      camCephe(g, 1.75, 0.6, D / 2 + 0.2, 2.6, 1.55, 0.6, 7, 3); blok(g, 1.75, 2.15, D / 2 + 0.22, 3.0, 0.09, 1.0, '#a3322c', saf('duz')); for (let i = 0; i < 4; i++) direk(g, 0.65 + i * 0.73, 0.1, D / 2 + 0.35, 0.05, 0.5, '#a29d92', 6); blok(g, 2.6, 0.85, D / 2 + 0.53, 0.45, 1.0, 0.03, '#a3322c', saf('duz'));
      P.agac(g, -2.6, 3.1, 0.55); P.agac(g, -1.2, 3.15, 0.5); kalabalik(g, r, 5, -0.3, 3.25, 3.4, 0.2);
    },
    'alsancak-mustafa-denizli-stadyumu'(g, r) {
      // Beyaz üçgen panellerden kırıklı kabuk, alt sırada koyu üçgenler
      zemin(g, 7.2, 7.2, '#b0aca2', 'beton');
      const w = 3.3, d = 2.1, N = 38;
      saha(g, w, d, 0.1); canak(g, r, w, d, 5, '#b3b0a8', ['#d9d8d2', '#d9d8d2', '#3f4245']);
      const ara = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const seviye = [[0.35, 0], [0.8, 0.16], [1.3, 0.1], [1.75, 0.28], [1.95, -0.12], [1.9, -0.85]].map(([y, dis], k) => {
        const q = esit(yuvarlak(5.7 + 2 * dis, 4.5 + 2 * dis, 0.95 + dis * 0.8, 5), N), a = [];
        for (let i = 0; i < N; i++) { const p = k % 2 ? ara(q[i], q[(i + 1) % N], 0.5) : q[i]; a.push([p[0], y, p[1]]); }
        return a;
      });
      const beyaz = [], koyu = [], gri = [];
      for (let k = 0; k < 5; k++) for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, A = seviye[k], B = seviye[k + 1];
        // Tek sıralar yarım panel kayık olduğundan üçgenler baklava biçiminde birleşir
        const t = k % 2 ? [[A[i], B[i], B[j]], [A[i], B[j], A[j]]] : [[A[i], B[i], A[j]], [A[j], B[i], B[j]]];
        t.forEach((u, e) => (k < 2 && (k === 1 ? e === 0 : e === 1) ? koyu : (i + e + k) % 5 === 0 ? gri : beyaz).push(u));
      }
      ucgenler(g, beyaz, '#dcdbd6', DUZ); ucgenler(g, gri, '#c6c6c1', DUZ); ucgenler(g, koyu, '#4b4e51', DUZ);
      for (let i = 0; i < 16; i++) { const p = yuvarlak(5.55, 4.35, 0.9, 3)[i]; blok(g, p[0], 0.1, p[1], 0.14, 0.4, 0.14, '#8d8f8e', BETON); }
      harfler(g, 0, 1.08, -d / 2 - 0.68, 2.8, 0.34, 'ALSANCAK', '#35383b');
      for (const x of [-1.3, 0, 1.3]) for (const z of [-1.25, 1.25]) isikli(g, x, 1.8, z, 0.4, 0.05, 0.08, AMPUL);
      for (const x of [-2.9, -1.7, 2.9]) P.palmiye(g, x, 0.1, 3.1, 0.75); kalabalik(g, r, 5, 0.6, 3.1, 2.6, 0.3); P.lamba(g, 0.4, 0.1, 3.3, 1.2);
    },

    mavibahce(g, r) {
      // Pembe duvarlı, krem alınlıklı klasik cephe; arkada palmiyeli avlu, beyaz teraslar ve saat kulesi
      zemin(g, 7.0, 7.0, '#b98f78', 'parke');
      const pembe = '#b0524e', krem = '#ddd3ba', S = saf(), on = 1.75, z = 1.0;
      kutle(g, 0, 0.1, z, 6.5, 2.0, 1.5, pembe, S); blok(g, 0, 2.1, z, 6.6, 0.12, 1.6, krem); blok(g, 0, 0.92, z, 6.56, 0.07, 1.56, krem);
      for (const [x, w, h] of [[-2.35, 1.25, 2.25], [0, 1.6, 2.4], [2.35, 1.25, 2.25]]) {
        kutle(g, x, 0.1, on - 0.1, w, h, 0.5, krem, SIVALI); blok(g, x, 0.1 + h, on - 0.1, w + 0.14, 0.08, 0.62, BEYAZ); besik(g, x, 0.18 + h, on - 0.1, w + 0.16, w * 0.24, 0.6, BEYAZ, 0, DUZ); besik(g, x, 0.21 + h, on + 0.21, w - 0.2, w * 0.17, 0.02, krem, 0, SIVALI);
        for (const s of [-1, 1]) blok(g, x + s * (w / 2 - 0.09), 0.1, on + 0.18, 0.13, h, 0.06, BEYAZ);
        pencere(g, x, 1.2, on + 0.15, w * 0.52, 0.95, 0, { kemerli: true, malzeme: VITRIN }); vitrin(g, x, 0.12, on + 0.15, w * 0.6, 0.75, x ? '#6f6a5e' : KOYU);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (1.05 + i * 0.26); pencere(g, x, 1.45, on, 0.15, 0.36, 0, { kemerli: true, sade: true, yalin: true, cerceve: krem }); } for (const s of [-1, 1]) { vitrin(g, s * 1.28, 0.12, on, 0.72, 0.66, KOYU); blok(g, s * 1.28, 1.08, on + 0.02, 0.6, 0.2, 0.05, '#3f4145'); harfler(g, s * 1.28, 1.13, on + 0.06, 0.5, 0.11, s > 0 ? 'MODA' : 'KAFE', BEYAZ); }
      // Avluya bakan beyaz teraslı kollar
      for (const s of [-1, 1]) {
        const x = s * 2.55;
        kutle(g, x, 0.1, -1.55, 1.3, 2.0, 3.4, '#cfcabd', SIVALI);
        for (let k = 0; k < 3; k++) {
          const y = 0.1 + k * 0.66; blok(g, x - s * 0.5, y + 0.52, -1.55, 0.75, 0.16, 3.45, '#e2dfd6'); const c = levha(3.2, 0.5, k ? CAM : VITRIN); g.add(koy(c, x - s * 0.655, y + 0.02, -1.55, -s * Math.PI / 2));
          for (let i = 0; i < 6; i++) blok(g, x - s * 0.8, y, -3.15 + i * 0.64, 0.1, 0.54, 0.1, '#e2dfd6');
          for (let i = 0; i < 4; i++) duzPencere(g, x + s * 0.65, y + 0.14, -2.85 + i * 0.85, 0.5, 0.3, s * Math.PI / 2, krem);
        }
        blok(g, x, 2.1, -1.55, 1.4, 0.1, 3.5, krem); klima(g, x + s * 0.2, 2.2, -2.4); klima(g, x + s * 0.2, 2.2, -0.7);
        blok(g, s * 1.0, 0.1, -1.5, 0.8, 0.06, 2.8, '#66764a', { doku: 'cim' }); P.palmiye(g, s * 1.0, 0.14, s > 0 ? -2.2 : -1.0, 0.8);
      }
      for (let i = 0; i < 5; i++) cali(g, i % 2 ? 0.75 : -0.75, 0.12, -2.8 + i * 0.42, 0.14, don(YAPRAK, i));
      // Saat kulesi
      kutle(g, 0, 0.1, -3.0, 0.8, 3.0, 0.7, pembe, S); for (const a of [-1, 1]) for (const b of [-1, 1]) blok(g, a * 0.37, 0.1, -3.0 + b * 0.32, 0.13, 3.0, 0.13, krem);
      blok(g, 0, 3.1, -3.0, 1.0, 0.1, 0.9, krem); for (const a of [-1, 1]) for (const b of [-1, 1]) blok(g, a * 0.28, 3.2, -3.0 + b * 0.25, 0.12, 0.45, 0.12, krem); blok(g, 0, 3.65, -3.0, 0.8, 0.08, 0.72, krem); kubbe(g, 0, 3.73, -3.0, 0.36, 0.26, '#5a5f60', DUZ, 10);
      for (const k of [0, 1]) { const m = ag(new THREE.CircleGeometry(0.2, 12), VITRIN[0], VITRIN[1]); g.add(koy(m, 0, 2.7, -3.0 + (k ? -0.37 : 0.37), k * Math.PI)); for (let i = 0; i < 3; i++) duzPencere(g, 0, 0.7 + i * 0.6, -3.0 + (k ? -0.36 : 0.36), 0.36, 0.38, k * Math.PI, krem); }
      for (const s of [-1, 1]) tarh(g, r, s * 1.9, 2.95, 2.6, 0.6, 12, ['#8a3a44', '#a8463c']); kalabalik(g, r, 5, 0, 2.5, 5, 0.3); kalabalik(g, r, 2, 0, -1.4, 0.6, 2);
    },
    'hilltown-karsiyaka'(g, r) {
      // Gri taş kaplı kutu, düşey lamel kuşağı, üstte kiremit rengi küp; köşede ince kolonlu dev saçak
      zemin(g, 7.0, 7.0, '#a9a59c', 'parke');
      const gri = '#a5a6a4', koyu = '#4a4d50';
      kutle(g, -0.6, 0.85, -1.1, 5.4, 1.15, 3.9, gri, BETON); blok(g, -0.6, 0.1, -1.1, 5.1, 0.75, 3.6, koyu); blok(g, -0.6, 0.82, -1.05, 5.5, 0.08, 4.1, koyu);
      g.add(koy(levha(4.9, 0.6, VITRIN), -0.6, 0.15, 0.71)); for (let i = 0; i < 9; i++) blok(g, -3.0 + i * 0.6, 0.1, 0.74, 0.06, 0.72, 0.08, koyu);
      blok(g, -0.6, 0.98, 0.86, 5.2, 0.55, 0.03, koyu); for (let i = 0; i < 30; i++) blok(g, -3.14 + i * 0.175, 0.98, 0.88, 0.05, 0.55, 0.08, '#c4c4c0');
      for (let i = 0; i < 16; i++) blok(g, -3.31, 0.98, -2.7 + i * 0.22, 0.06, 0.55, 0.05, '#c4c4c0');
      for (let i = 0; i < 5; i++) { duzPencere(g, -2.6 + i, 1.15, -3.06, 0.6, 0.4, Math.PI, '#8d8f8e'); blok(g, -2.6 + i, 0.1, -2.93, 0.7, 0.55, 0.05, i % 2 ? '#8d9294' : '#6f7476'); }
      kutle(g, -1.6, 2.0, -1.0, 2.7, 0.8, 2.6, '#8f9190', BETON); blok(g, -1.6, 2.06, 0.32, 2.5, 0.68, 0.05, '#8a4f46', saf('tugla')); harfler(g, -1.6, 2.86, 0.3, 2.4, 0.32, 'HILLTOWN', '#33373b', null, '#c4c4c0'); isikli(g, -1.6, 2.81, 0.32, 2.4, 0.04, 0.04, AMPUL);
      catiMakineleri(g, r, 0.9, -1.8, 1.8, 0.8, 2.0, 4);
      // Giriş saçağı
      camCephe(g, 2.45, 0.1, -0.3, 0.9, 1.5, 2.0, 2, 3); kutle(g, 2.9, 0.1, -2.0, 0.8, 1.7, 1.9, '#5a5c5c', TAS);
      blok(g, 2.35, 2.45, 0.7, 2.2, 0.13, 3.1, '#e0dfd9'); for (let i = 0; i < 9; i++) blok(g, 1.45 + i * 0.225, 2.38, 0.7, 0.05, 0.07, 2.9, '#a08a68', AHSAP_O); for (const [x, zz] of [[1.55, 1.7], [3.1, 1.7], [1.55, 0.95], [3.1, 0.95]]) direk(g, x, 0.1, zz, 0.055, 2.3, '#e0dfd9', 8); for (const x of [1.9, 2.8]) isikli(g, x, 2.36, 1.5, 0.12, 0.03, 0.12, AMPUL);
      harfler(g, 0.1, 0.12, 2.0, 1.7, 0.28, 'HILLTOWN', '#dedcd5'); for (const [x, zz] of [[0.6, 1.4], [3.1, 2.7]]) P.palmiye(g, x, 0.1, zz, 0.85); for (const x of [-3.0, -1.6]) P.agac(g, x, 1.6, 0.45);
      otopark(g, r, -1.0, 2.8, 4.2, false); kalabalik(g, r, 6, 2.0, 1.7, 1.6, 1.2);
    },
    'forum-bornova'(g, r) {
      // Kızıl tuğla döşeli açık çarşı: sekizgen köşe kulesi, ortada su kanalı, palmiyeler, kavisli gölgelik, beyaz çan kulesi
      zemin(g, 7.0, 7.0, '#b0705a', 'parke');
      const tas = '#d8cdb4';
      for (const s of [-1, 1]) g.add(koy(dukkanSirasi(r, 4.2, { kat: 1, tekKat: true, i: s > 0 ? 1 : 4, kiremit: s < 0, duz: s > 0, siva: ['#dccfb0', '#c9836f', '#e3dccd', '#d2b28a'], tente: ['#3f4145', '#94493d', '#6c7c58'] }), s * 2.6, 0, -1.35, -s * Math.PI / 2));
      g.add(koy(dukkanSirasi(r, 3.0, { kat: 1, tekKat: true, i: 2, kiremit: true, siva: ['#e3dccd', '#c9836f', '#dccfb0'], tente: ['#b8965a', '#3f4145'] }), 0, 0, -3.0));
      // Köşe kulesi
      const kx = -2.35, kz = 1.75; direk(g, kx, 0.1, kz, 0.95, 1.05, tas, 8, TAS); direk(g, kx, 1.15, kz, 1.05, 0.08, BEYAZ, 8); direk(g, kx, 1.23, kz, 0.95, 1.05, '#b0524e', 8, saf()); direk(g, kx, 2.28, kz, 1.05, 0.08, BEYAZ, 8); direk(g, kx, 2.36, kz, 0.95, 0.2, tas, 8, SIVALI); direk(g, kx, 2.56, kz, 1.02, 0.06, BEYAZ, 8);
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, R = 0.95 * Math.cos(Math.PI / 8), s = Math.sin(a), c = Math.cos(a); pencere(g, kx + s * R, 1.42, kz + c * R, 0.26, 0.62, a, { sade: true, yalin: true }); g.add(koy(levha(0.42, 0.75, VITRIN, true), kx + s * (R + 0.01), 0.12, kz + c * (R + 0.01), a)); const t = kemerLevha(g, kx + s * (R + 0.1), 0.72, kz + c * (R + 0.1), 0.5, 0.25, 0.2, '#2f3133', DUZ, a); t.scale.y = 0.9; }
      // Su kanalı, palmiyeler ve köprü
      blok(g, 0, 0.1, -0.5, 0.95, 0.09, 3.4, '#cfc3a8', TAS); blok(g, 0, 0.17, -0.5, 0.75, 0.04, 3.2, '#5f9bb0', { doku: 'cam', saf: true }); blok(g, 0, 0.28, -1.0, 1.25, 0.05, 0.4, KOYU_AHSAP); for (const s of [-1, 1]) korkuluk(g, 0, -1.0 + s * 0.2, 1.2, 0.3, KOYU, 0, 0.22);
      for (const [x, zz] of [[-0.75, -1.7], [0.75, 0.3], [-0.75, 1.0]]) P.palmiye(g, x, 0.1, zz, 0.95);
      // Sağdaki kavisli gölgelik
      for (let i = 0; i < 7; i++) { const a = -0.2 + i * 0.16, x = 2.75 - Math.sin(a) * 1.4, zz = 2.75 - Math.cos(a) * 1.9 + 0.3; const p = IZ.kutu(0.36, 0.04, 0.95, i % 2 ? '#e0dcd0' : '#55585a', DUZ); p.rotation.set(0, a + 1.4, 0.22, 'YXZ'); g.add(koy(p, x + 0.35, 1.15, zz)); if (i % 2 === 0) direk(g, x, 0.1, zz, 0.03, 1.05, KOYU, 5); }
      for (const [x, zz] of [[-0.6, 2.4], [0.8, 2.0]]) masa(g, x, zz, r, { golgelik: '#cdb48c' });
      // Çan kulesi
      g.add(koy(IZ.silindir(0.36, 0.5, 2.3, 4, '#e6e1d4', SIVALI), 1.7, 0.1, -3.0, Math.PI / 4)); for (const a of [-1, 1]) for (const b of [-1, 1]) blok(g, 1.7 + a * 0.2, 2.4, -3.0 + b * 0.2, 0.12, 0.75, 0.12, '#e6e1d4', SIVALI); blok(g, 1.7, 3.15, -3.0, 0.56, 0.1, 0.56, '#e6e1d4');
      kalabalik(g, r, 6, 0.4, 1.2, 3.0, 2.6); for (const x of [2.1, 3.1]) direk(g, x, 0.1, 2.9, 0.03, 1.75, KOYU, 5); tabela(g, 2.6, 1.62, 2.95, 1.2, '#94493d');
    },
    'istinyepark-izmir'(g, r) {
      // Krem ve kahve kuşaklı taş cephe, tepesi ağaçlı kare kule, kavisli ahşap saçaklı cam giriş, arkada cam kubbe
      zemin(g, 7.0, 7.0, '#a9a69d', 'parke');
      const krem = '#ddd2ba', kahve = '#b49a72', beyaz = '#dedcd4';
      const kusak = (x, z, w, h, d, n) => { kutle(g, x, 0.1, z, w, h, d, krem, TAS); for (let i = 0; i < n; i++) blok(g, x, 0.25 + (i * (h - 0.1)) / n, z, w + 0.03, 0.09, d + 0.03, kahve, TAS); };
      // Sol kavisli kanat
      const yay = (R, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * (a1 - a0); p.push([-1.9 + Math.sin(a) * R, -1.0 + Math.cos(a) * R]); } return p; };
      const sol = (k, h, renk, y, o) => g.add(koy(IZ.kabarik(yay(1.55 * k, -Math.PI / 2, 0.35, 8).concat([[-1.4, -3.0], [-1.9 - 1.55 * k, -3.0]]), h, renk, o), 0, y, 0));
      sol(1, 1.15, krem, 0.1, TAS); for (let i = 0; i < 4; i++) sol(1.015, 0.08, kahve, 0.3 + i * 0.26, TAS); sol(1.02, 0.05, '#7a5a40', 1.25, DUZ); sol(1.0, 0.75, beyaz, 1.3, BETON); vitrin(g, -2.3, 0.1, 0.53, 0.8, 0.75, '#6a4433'); blok(g, -2.3, 0.95, 0.6, 1.0, 0.1, 0.2, '#6a4433', AHSAP_O);
      // Kule
      kusak(-1.15, 0.45, 0.85, 2.7, 0.85, 9); for (const [dx, dz, a] of [[0, 0.44, 0], [-0.44, 0, -Math.PI / 2], [0.44, 0, Math.PI / 2]]) { const m = levha(0.5, 0.5, [beyaz, DUZ]); g.add(koy(m, -1.15 + dx, 2.05, 0.45 + dz, a)); const y = ag(new THREE.CircleGeometry(0.13, 5), '#6f6a5e', DUZ); g.add(koy(y, -1.15 + dx * 1.03, 2.34, 0.45 + dz * 1.03, a)); }
      for (const [x, z, s] of [[-1.35, 0.35, 0.26], [-0.95, 0.5, 0.3], [-1.15, 0.7, 0.2]]) cali(g, x, 2.85, z, s, '#5c6f4a');
      // Cam giriş ve saçak
      camCephe(g, 0.05, 0.1, 0.0, 1.55, 1.45, 0.3, 5, 4);
      for (let i = 0; i < 9; i++) blok(g, -0.75 + i * 0.27, 1.62 - ((i - 4) / 4) ** 2 * 0.14, 0.45, 0.2, 0.06, 1.3, '#8a6548', AHSAP_O); for (const z of [0.1, 0.95]) blok(g, 0.3, 1.52, z, 2.2, 0.05, 0.07, '#6a4433');
      // Sağ kanat
      kusak(2.05, -1.0, 2.6, 1.35, 2.7, 5); kutle(g, 1.75, 1.45, -1.3, 2.2, 0.65, 2.2, beyaz, BETON); kutle(g, 0.2, 0.1, -1.6, 2.2, 1.7, 2.6, beyaz, BETON);
      blok(g, 1.25, 0.55, 0.38, 0.6, 0.6, 0.06, '#3f4145'); blok(g, 2.5, 1.02, 0.6, 1.8, 0.05, 0.75, '#8a6548', AHSAP_O); for (let i = 0; i < 7; i++) blok(g, 1.72 + i * 0.26, 1.06, 0.6, 0.06, 0.06, 0.85, '#6a4433'); vitrin(g, 2.5, 0.1, 0.35, 1.6, 0.8, '#7a4433'); harfler(g, 2.4, 1.2, 0.39, 1.45, 0.15, 'İSTİNYEPARK', '#4a4038');
      // Arkadaki cam kubbe ve servis cephesi
      direk(g, 0.4, 1.8, -1.7, 1.2, 0.12, beyaz, 20); kubbe(g, 0.4, 1.9, -1.7, 1.12, 0.5, '#6f8d96', { doku: 'cam' }, 16); for (let i = 0; i < 4; i++) { const t = ag(new THREE.TorusGeometry(1.13, 0.02, 3, 10, Math.PI), '#d2d3cf', DUZ); t.scale.y = 0.45; t.rotation.y = (i * Math.PI) / 4; g.add(koy(t, 0.4, 1.9, -1.7)); }
      for (let i = 0; i < 5; i++) { blok(g, -2.0 + i * 1.1, 0.1, i === 4 || i === 0 ? -3.02 : -2.95, 0.7, 0.6, 0.08, i % 2 ? '#8d9294' : '#6f7476'); }
      for (const [x, z] of [[3.0, 1.6], [-3.0, 1.7]]) P.palmiye(g, x, 0.1, z, 0.75); for (let i = 0; i < 4; i++) cali(g, 1.4 + i * 0.4, 0.1, 1.35, 0.2);
      otopark(g, r, -0.3, 2.75, 4.6, false); kalabalik(g, r, 6, 0.2, 1.4, 2.4, 0.8); P.bayrak(g, 3.1, 2.7, 2.0);
    },
    'izmir-optimum'(g, r) {
      // Turuncu, krem ve gri düşey panelli kavisli cephe; köşede yüksek taş kule, ortada üçgen kafesli cam örtü
      zemin(g, 7.0, 7.0, '#aca89f', 'parke');
      const nk = (a, R) => [Math.sin(a) * R, -4.6 + Math.cos(a) * R * 0.95], renk = ['#d8ccb2', '#c9803e', '#d8ccb2', '#a9a79e', '#e0dbcd', '#c9803e', '#b8b4a8'];
      const p = []; for (let i = 0; i <= 14; i++) p.push(nk(-0.62 + i * 1.24 / 14, 5.55)); g.add(koy(IZ.kabarik(p.concat([[3.2, -3.1], [-3.2, -3.1]]), 1.75, '#cbbd9f', TAS), 0, 0.1, 0));
      for (let i = 0; i < 30; i++) { const a = -0.55 + (i * 1.1) / 29, [x, z] = nk(a, 5.58); blok(g, x, 0.85, z, 0.19, 1.05, 0.08, don(renk, i * 3 + (i >> 2)), saf('duz'), a); }
      for (let i = 0; i < 9; i++) { const a = -0.5 + i / 8, [x, z] = nk(a, 5.57); if (Math.abs(i - 4) > 0) vitrin(g, x, 0.1, z, 0.55, 0.62, KOYU, a); }
      for (let i = 0; i <= 14; i++) if (i < 14) { const a = -0.62 + (i + 0.5) * 1.24 / 14, [x, z] = nk(a, 5.6); blok(g, x, 1.88, z, 0.52, 0.08, 0.2, '#e0dbcd', null, a); }
      const t = 2.35; kutle(g, t, 0.1, 0.1, 1.2, 2.5, 1.0, '#c9b083', TAS); blok(g, t, 2.6, 0.1, 1.28, 0.08, 1.08, '#e0dbcd'); for (let i = 0; i < 4; i++) blok(g, t - 0.4 + i * 0.27, 0.95, 0.62, 0.09, 1.6, 0.05, i % 2 ? '#e0dbcd' : '#c9803e', saf('duz')); harfler(g, t, 2.72, 0.5, 1.1, 0.26, 'OPTIMUM', '#c9803e', saf('duz'), '#e0dbcd'); vitrin(g, t, 0.1, 0.61, 0.9, 0.7, KOYU);
      camCephe(g, 0, 0.1, 0.85, 1.5, 1.3, 0.4, 5, 3); blok(g, 0, 1.4, 1.0, 1.9, 0.1, 0.9, '#e0dbcd'); harfler(g, 0, 1.52, 1.35, 1.5, 0.24, 'OPTIMUM', '#6f7274', null, '#e0dbcd');
      // Üçgen kafesli cam örtü
      direk(g, -0.2, 1.85, -1.6, 1.4, 0.14, '#e0dbcd', 20); kubbe(g, -0.2, 1.98, -1.6, 1.32, 0.42, '#6f8d96', { doku: 'cam' }, 14);
      const M = 10, nokta = (f, i) => { const A = ((i + f) / M) * Math.PI * 2, R = 1.35 * Math.cos(f * 1.5); return new THREE.Vector3(-0.2 + Math.cos(A) * R, 2.0 + Math.sin(f * 1.5) * 0.47, -1.6 + Math.sin(A) * R); };
      const cubuk = (v1, v2) => { const y = v2.clone().sub(v1), m = ag(new THREE.CylinderGeometry(0.016, 0.016, y.length(), 3, 1, true), '#dfe0dc', DUZ); m.position.copy(v1).add(v2).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), y.normalize()); g.add(m); };
      const tepe = new THREE.Vector3(-0.2, 2.48, -1.6); for (let i = 0; i < M; i++) { const u = nokta(0.5, i); cubuk(nokta(0, i), u); cubuk(nokta(0, i + 1), u); cubuk(u, nokta(0.5, i + 1)); if (i % 2) cubuk(u, tepe); }
      for (let i = 0; i < 6; i++) { blok(g, -2.6 + i * 1.04, 0.1, -3.12, 0.75, 0.62, 0.06, i % 2 ? '#8d9294' : '#6f7476'); blok(g, -2.6 + i * 1.04, 1.1, -3.12, 0.8, 0.4, 0.05, don(renk, i), saf('duz')); }
      klima(g, 2.2, 1.85, -2.2); klima(g, -2.4, 1.85, -2.3); klima(g, 1.7, 1.85, -1.2);
      otopark(g, r, -0.3, 2.75, 5.6, false); for (const x of [-3.1, 3.1]) P.agac(g, x, 1.75, 0.45); kalabalik(g, r, 5, 0, 1.8, 4.4, 0.4);
    },
    'point-bornova'(g, r) {
      // İçbükey cepheli, balkon bantlı ince uzun konut kulesi; altta koyu metal kaplı alçak merkez
      zemin(g, 7.0, 7.0, '#a9a69f', 'parke');
      const W = 3.5, z0 = -1.9, koyu = '#45484c', KAT = 27, h = 0.185, y0 = 1.35, bej = '#d3cab6';
      const cizgi = (dz, w) => { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 4 - 1; p.push([(t * w) / 2, z0 + 0.45 + dz + t * t * 0.3]); } return p; };
      const plan = (dz, w, ar) => cizgi(dz, w).concat([[w / 2, z0 - ar], [-w / 2, z0 - ar]]);
      g.add(koy(IZ.kabarik(plan(0, W - 0.12, 0.6), KAT * h + 0.1, '#4d5458', { doku: 'cam' }), 0, y0, 0));
      for (let k = 0; k < KAT; k++) {
        const y = y0 + k * h; g.add(koy(IZ.kabarik(plan(0.14, W, 0.66), 0.075, bej, DUZ), 0, y, 0));
        const c = cizgi(0.02, W - 0.12); for (let i = 0; i < 8; i++) if ((i * 7 + k * 5 + (k >> 2)) % 6 === 0) { const [a, b] = [c[i], c[i + 1]]; g.add(koy(levha(0.3, 0.1, VITRIN), (a[0] + b[0]) / 2, y + 0.078, (a[1] + b[1]) / 2 + 0.012, Math.atan2(a[1] - b[1], b[0] - a[0]))); }
        if (k % 3 === 0) for (let i = 0; i < 3; i++) g.add(koy(levha(0.3, 0.1, CAM), -1.1 + ((i * 5 + k) % 8) * 0.31, y + 0.078, z0 - 0.605, Math.PI));
      }
      for (const x of [-1.45, -0.5, 0.05, 0.55, 1.45]) { const t = x / (W / 2); blok(g, x, y0, z0 + 0.5 + t * t * 0.3, 0.07, KAT * h, 0.24, bej); blok(g, x, y0, z0 - 0.62, 0.07, KAT * h, 0.1, bej); }
      const u = y0 + KAT * h; g.add(koy(IZ.kabarik(plan(0.16, W + 0.06, 0.68), 0.14, '#e4dfd2', DUZ), 0, u, 0)); blok(g, 0, u + 0.14, z0, 1.2, 0.28, 0.6, '#c3bba9', BETON); klima(g, -1.1, u + 0.14, z0 - 0.1);
      // Koyu cepheli merkez: sağda çıkmalı cam kutu, solda lamelli duvar, ortada camlı giriş
      kutle(g, -2.0, 0.1, -0.5, 2.6, 1.1, 3.4, koyu, BETON); kutle(g, 2.0, 0.1, -0.5, 2.6, 1.55, 3.4, koyu, BETON); blok(g, 0, 0.1, -0.9, 1.6, 1.25, 3.4, '#5a6e76', { doku: 'cam' });
      for (let i = 0; i < 16; i++) blok(g, -3.2 + i * 0.155, 0.25, 1.23, 0.05, 0.9, 0.08, i % 5 ? '#6b5a56' : '#8a4a40'); blok(g, 1.0, 0.1, 1.23, 0.35, 1.5, 0.06, '#8a3f38', saf('duz'));
      camCephe(g, 0, 0.1, 0.9, 1.5, 0.95, 0.35, 5, 3); blok(g, 0, 1.05, 1.1, 1.7, 0.09, 0.9, koyu); harfler(g, 0, 1.17, 1.4, 0.95, 0.22, 'POINT', '#d8d4c9', null, '#33373b');
      camCephe(g, 2.55, 0.85, 1.35, 1.2, 0.6, 0.55, 4, 2); blok(g, 2.55, 0.78, 1.35, 1.3, 0.07, 0.7, koyu); vitrin(g, 1.9, 0.1, 1.21, 1.2, 0.6, KOYU);
      for (let i = 0; i < 5; i++) blok(g, -2.6 + i * 1.3, 0.1, i === 2 ? -2.63 : -2.23, 0.8, 0.6, 0.06, '#8d9294');
      for (let i = 0; i < 5; i++) klima(g, i < 2 ? -2.6 + i * 1.1 : 1.3 + (i - 2) * 0.7, i < 2 ? 1.2 : 1.65, -0.4 + (i % 2) * 0.7);
      otopark(g, r, -0.3, 2.75, 5.6, false); for (const x of [-3.1, 3.1]) P.agac(g, x, 1.85, 0.45); kalabalik(g, r, 5, 0, 1.75, 3.6, 0.3);
    },

    'ahmed-adnan-saygun-sanat-merkezi'(g, r) {
      // Bej taş silindir salon, çevresinde kavisli revak ve kirişler, önünde basamaklı yuvarlak meydan
      zemin(g, 6.8, 6.8, '#c3b79c', 'parke');
      const tas = '#cdbd9c', acik = '#d8ccb0', cx = 0.5, cz = -1.2;
      direk(g, cx, 0.1, cz, 1.35, 2.75, tas, 28, SIVALI); direk(g, cx, 2.85, cz, 1.4, 0.07, acik, 28, SIVALI); direk(g, cx, 2.8, cz, 1.24, 0.14, '#9a917d', 24, BETON); for (const y of [1.65, 2.25]) direk(g, cx, y, cz, 1.36, 0.025, '#a99a7c', 28);
      halkaDilim(g, cx, 0.1, cz, 1.3, 2.0, -2.2, 2.2, 1.25, acik, SIVALI); halkaDilim(g, cx, 1.35, cz, 1.28, 2.45, -2.2, 2.2, 0.12, tas, SIVALI);
      for (let i = 0; i < 9; i++) { const a = -2.1 + i * 0.525, s = Math.sin(a), c = Math.cos(a); blok(g, cx + s * 2.35, 0.1, cz + c * 2.35, 0.2, 1.75, 0.22, tas, SIVALI, a); blok(g, cx + s * 1.95, 1.85, cz + c * 1.95, 0.16, 0.16, 1.2, tas, SIVALI, a); if (i < 8 && i !== 3 && i !== 4) { const b = a + 0.26; g.add(koy(levha(0.75, 0.7, VITRIN), cx + Math.sin(b) * 2.0, 0.35, cz + Math.cos(b) * 2.0, b)); } }
      halkaDilim(g, cx, 1.85, cz, 2.3, 2.5, -2.15, 2.15, 0.17, acik, SIVALI);
      // Kama biçimli yan duvarlar ve sola uzanan kiriş
      for (const [x, zz, ry] of [[2.05, -2.3, 0.5], [-0.9, -2.45, -0.4]]) { const t = new THREE.Group(); const s = new THREE.Shape(); s.moveTo(-0.9, 0); s.lineTo(0.9, 0); s.lineTo(0.9, 2.2); s.lineTo(-0.9, 1.4); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false }); t.add(ag(q, acik, SIVALI)); g.add(koy(t, x, 0.1, zz, ry)); }
      kutle(g, -2.35, 0.1, -1.4, 1.6, 1.1, 2.6, acik, SIVALI); blok(g, -2.35, 1.2, -1.4, 1.75, 0.1, 2.75, tas, SIVALI); blok(g, -2.3, 1.85, -0.1, 2.2, 0.17, 0.2, tas, SIVALI); for (const x of [-3.25, -2.4]) blok(g, x, 0.1, -0.1, 0.18, 1.78, 0.18, tas, SIVALI); for (let i = 0; i < 3; i++) { duzPencere(g, -3.15, 0.4, -2.2 + i * 0.8, 0.5, 0.45, -Math.PI / 2, tas); duzPencere(g, -2.8 + i * 0.45, 0.4, -2.7, 0.3, 0.45, Math.PI, tas); }
      kapi(g, cx, 0.1, cz - 1.33, 0.7, 0.9, KOYU, false, Math.PI); camCephe(g, cx, 0.1, 0.85, 1.35, 1.05, 0.3, 5, 2); tabela(g, cx, 1.47, 1.28, 1.5, KOYU);
      // Meydan
      const mz = 2.35; for (let k = 0; k < 3; k++) halkaDilim(g, -0.6, 0.1, mz, 0.62 + k * 0.17, 0.8 + k * 0.17, 0.5, 5.8, 0.09 * (k + 1), k % 2 ? tas : acik, TAS); direk(g, -0.6, 0.1, mz, 0.6, 0.02, '#a99a7c', 16, { doku: 'parke' }); cali(g, -0.6, 0.12, mz, 0.24);
      serit(g, 2.3, 2.5, 1.8, 1.4, '#7f8d5c', 'cim'); for (const x of [1.8, 2.7]) P.selvi(g, x, 0.1, 2.5, 0.75); P.selvi(g, -2.9, 0.1, 2.6, 0.7); P.agac(g, -2.3, 1.2, 0.55); P.lamba(g, 1.0, 0.1, 2.9, 1.3); kalabalik(g, r, 6, 0.3, 1.75, 2.2, 0.5);
    },
    'arkas-sanat-merkezi'(g, r) {
      // Beyaz bosajlı iki yan kanat, arada üç kemerli revak, kiremit saçak ve korkuluklu teras
      zemin(g, 6.4, 6.4, '#bdb5a4');
      const bz = '#e2ddd0', on = 0.55, H = 2.2, kork = (x, z, w, y, ry) => { const t = new THREE.Group(); blok(t, 0, 0, 0, w, 0.06, 0.12, bz); blok(t, 0, 0.22, 0, w, 0.06, 0.12, bz); for (let i = 0; i < w / 0.13 - 1; i++) blok(t, -w / 2 + 0.1 + i * 0.13, 0.06, 0, 0.055, 0.16, 0.05, bz); g.add(koy(t, x, y, z, ry)); };
      kutle(g, 0, 0.1, -1.6, 5.2, 2.2, 2.6, bz, SIVALI); blok(g, 0, 2.3, -1.6, 5.3, 0.1, 2.7, bz); kutle(g, 0, 2.4, -2.0, 3.2, 0.5, 1.4, bz, SIVALI); blok(g, 0, 2.9, -2.0, 3.35, 0.08, 1.55, bz);
      for (const s of [-1, 1]) {
        const x = s * 1.95; kutle(g, x, 0.1, -0.55, 1.35, H + 0.25, 2.2, bz, SIVALI); blok(g, x, H + 0.35, -0.55, 1.5, 0.12, 2.35, bz); kork(x, on + 0.05, 1.3, H + 0.47); kork(x + s * 0.68, -0.55, 2.1, H + 0.47, Math.PI / 2); blok(g, x, 1.25, -0.55, 1.42, 0.07, 2.27, bz); blok(g, x, 0.1, -0.55, 1.45, 0.32, 2.3, '#d2ccbd', TAS);
        for (let k = 0; k < 10; k++) for (const e of [-1, 1]) blok(g, x + e * 0.6, 0.45 + k * 0.2, on + 0.02, k % 2 ? 0.24 : 0.17, 0.15, 0.06, '#d2ccbd', TAS);
        for (const y of [0.55, 1.55]) { pencere(g, x, y, on, 0.32, 0.6, 0, { denizlik: true }); for (let i = 0; i < 4; i++) blok(g, x, y + 0.08 + i * 0.13, on + 0.04, 0.28, 0.05, 0.03, '#aeb5b0'); blok(g, x, y + 0.68, on + 0.05, 0.55, 0.06, 0.12, bz); }
        for (const y of [0.55, 1.5]) for (let i = 0; i < 3; i++) pencere(g, s * 2.625, y, -1.3 + i * 0.62, 0.28, 0.55, s * Math.PI / 2, { sade: true, yalin: true });
      }
      // Orta bölüm
      for (let i = 0; i < 3; i++) { g.add(koy(IZ.kemerli(0.85, 1.25, 0.2, 0.56, 1.05, bz, SIVALI), -0.85 + i * 0.85, 0.42, 0.25)); pencere(g, -0.85 + i * 0.85, 0.5, -0.29, 0.34, 0.75, 0, { sade: true }); kork(-0.85 + i * 0.85, 0.25, 0.56, 0.42); }
      blok(g, 0, 0.1, 0.0, 2.6, 0.32, 0.7, '#d2ccbd', TAS); blok(g, 0, 1.67, 0.05, 2.6, 0.08, 0.6, bz); const c = IZ.kutu(2.55, 0.05, 0.7, CATI[0], { doku: 'kiremit' }); c.rotation.x = 0.3; g.add(koy(c, 0, 2.12, 0.05)); for (let i = 0; i < 5; i++) blok(g, -1.1 + i * 0.55, 1.75, 0.28, 0.08, 0.32, 0.08, bz); kork(0, -0.28, 2.5, 2.4);
      for (let i = 0; i < 5; i++) for (const y of [0.55, 1.55]) duzPencere(g, -2.0 + i, y, -2.92, 0.36, 0.6, Math.PI, '#d2ccbd');
      direk(g, 0, 2.98, -1.9, 0.02, 0.8, CELIK, 4); blok(g, 0.2, 3.5, -1.9, 0.36, 0.22, 0.02, '#3f5a86', saf('duz'));
      for (const s of [-1, 1]) { blok(g, s * 1.75, 0.1, 2.85, 2.2, 0.45, 0.12, bz, SIVALI); blok(g, s * 0.55, 0.1, 2.85, 0.2, 0.85, 0.2, bz, SIVALI); pankart(g, s * 1.2, 0.6, 0.66, 0.9, s > 0 ? '#53697f' : '#7c504a'); } for (const x of [-2.4, 0.9, 2.5]) P.palmiye(g, x, 0.1, 1.6, 1.05); tarh(g, r, -1.2, 2.1, 1.5, 0.6, 9); basamaklar(g, 0, 0.85, 0.9, 3, '#d2ccbd');
      kalabalik(g, r, 4, 0, 3.05, 4.2, 0.1);
    },
    'izmir-etnografya-muzesi'(g, r) {
      // Koyu gri kesme taş, beyaz söveler, köşede dişli taçlı yuvarlak kule, geniş saçaklı kiremit çatı
      zemin(g, 6.4, 6.4, '#a89f8a', 'parke');
      const tas = '#8f8b84', bz = '#ddd8ca', z = -1.2, w = 4.3, d = 2.9, x0 = 0.45, H = 0.84, o = z + d / 2;
      kutle(g, x0, 0.1, z, w, H * 4, d, tas, TAS); blok(g, x0, 0.1, z, w + 0.1, 0.5, d + 0.1, '#a59f92', TAS);
      for (const y of [0.1 + H, 0.1 + 2 * H, 0.05 + 3 * H + 0.55]) blok(g, x0, y, z, w + 0.05, 0.05, d + 0.05, bz);
      for (let k = 0; k < 4; k++) for (let i = 0; i < 5; i++) { const x = x0 - 1.35 + i * 0.75, y = 0.32 + k * H; pencere(g, x, y, o, 0.27, k === 3 ? 0.44 : 0.48, 0, { cerceve: bz, kemerli: k === 3, sade: true }); if (k === 2) blok(g, x, y - 0.2, o + 0.02, 0.27, 0.13, 0.05, bz); duzPencere(g, x, y, z - d / 2, 0.28, 0.46, Math.PI, bz); if (i < 4) duzPencere(g, x0 + w / 2, y, z - 1.05 + i * 0.7, 0.28, 0.46, Math.PI / 2, bz); if (i < 2) duzPencere(g, x0 - w / 2, y, z - 1.0 + i * 0.7, 0.28, 0.46, -Math.PI / 2, bz); }
      // Balkon ve orta çıkma
      blok(g, x0 + 0.15, 0.06 + 2 * H, o + 0.2, 1.9, 0.1, 0.45, bz); blok(g, x0 + 0.15, 0.16 + 2 * H, o + 0.4, 1.9, 0.24, 0.05, bz, TAS); for (let i = 0; i < 5; i++) blok(g, x0 - 0.7 + i * 0.42, 1.52, o + 0.14, 0.08, 0.2, 0.25, bz);
      const c = 0.12 + H * 4; blok(g, x0, c, z, w + 0.7, 0.06, d + 0.8, '#6b4e36', AHSAP_O); for (let i = 0; i < 12; i++) blok(g, x0 - 2.3 + i * 0.42, c - 0.07, o + 0.2, 0.05, 0.07, 0.36, '#54402f'); kirmaCati(g, x0, c + 0.05, z, w + 0.75, 0.62, d + 0.85, CATI[2]);
      // Köşe kulesi: girişi oymalı kemerli
      const kx = x0 - w / 2, kz = o - 0.15; direk(g, kx, 0.1, kz, 0.78, H * 4 + 0.35, tas, 18, TAS); for (const y of [0.94, 1.78, 2.95]) direk(g, kx, y, kz, 0.8, 0.06, bz, 18);
      direk(g, kx, H * 4 + 0.4, kz, 0.88, 0.1, bz, 18); direk(g, kx, H * 4 + 0.5, kz, 0.8, 0.4, bz, 18, SIVALI); direk(g, kx, H * 4 + 0.9, kz, 0.9, 0.1, bz, 18); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; blok(g, kx + Math.sin(a) * 0.82, H * 4 + 1.0, kz + Math.cos(a) * 0.82, 0.24, 0.13, 0.1, tas, TAS, a); }
      for (let k = 1; k < 4; k++) for (const a of [-1.6, -0.75, 0.1]) pencere(g, kx + Math.sin(a) * 0.765, 0.3 + k * H, kz + Math.cos(a) * 0.765, 0.28, 0.5, a, { kemerli: true, sade: true, cerceve: bz }); for (let i = 0; i < 9; i++) { const a = -2.4 + i * 0.4; blok(g, kx + Math.sin(a) * 0.8, H * 4 + 0.55, kz + Math.cos(a) * 0.8, 0.16, 0.26, 0.03, KOYU, null, a); }
      const ka = -0.4, kk = new THREE.Group(); kapi(kk, 0, 0, 0, 0.42, 0.85, null, true); blok(kk, 0, 0.98, 0, 0.8, 0.32, 0.14, bz, MERMER); blok(kk, 0, 1.3, 0.02, 0.95, 0.07, 0.24, bz); g.add(koy(kk, kx + Math.sin(ka) * 0.76, 0.1, kz + Math.cos(ka) * 0.76, ka));
      // Taş merdiven, asma ve bahçe
      for (let i = 0; i < 6; i++) blok(g, -1.5, 0.1, 3.0 - i * 0.19, 1.5, 0.07 * (i + 1), 0.2, '#b8ac93', TAS); kutle(g, -2.45, 0.1, 2.5, 0.3, 0.75, 1.3, '#8f8b84', TAS); kutle(g, -0.6, 0.1, 2.5, 0.25, 0.75, 1.3, '#8f8b84', TAS);
      P.agac(g, 0.9, 1.6, 0.85, YAPRAK[1]); P.agac(g, 2.6, 1.7, 0.95); P.bank(g, 1.6, 0.1, 2.4, 0); for (let i = 0; i < 3; i++) saksi(g, 0.2 + i * 0.5, 2.8, '#a8587c'); P.lamba(g, 2.9, 0.1, 2.9, 1.3); kalabalik(g, r, 3, 1.4, 2.9, 1.8, 0.2);
    },
    'izmir-arkeoloji-muzesi'(g, r) {
      // Beyaz sıvalı kademeli kütleler, geniş kahverengi düz saçaklar; yanda çelik gölgelik altında lahit dizisi
      zemin(g, 6.4, 6.4, '#b9b09c', 'parke');
      const bz = '#dfdacd', kah = '#7f6b5c';
      const blk = (x, z, w, h, d) => { kutle(g, x, 0.1, z, w, h, d, bz, SIVALI); blok(g, x, 0.1 + h, z, w + 0.45, 0.2, d + 0.45, kah, BETON); };
      blk(-1.2, -1.7, 3.3, 2.4, 2.3); blk(1.35, -1.9, 2.3, 1.6, 2.0); blk(-1.7, -0.1, 2.1, 1.5, 1.2);
      for (let k = 0; k < 3; k++) { for (let i = 0; i < 4; i++) { if (k === 2) duzPencere(g, -2.35 + i * 0.78, 1.85, -0.55, 0.6, 0.42, 0, bz); duzPencere(g, -2.35 + i * 0.78, 0.4 + k * 0.72, -2.85, 0.5, 0.4, Math.PI, kah); } for (let i = 0; i < 3; i++) duzPencere(g, -2.85, 0.4 + k * 0.72, -2.5 + i * 0.7, 0.4, 0.4, -Math.PI / 2, kah); }
      for (let i = 0; i < 3; i++) { blok(g, -2.4 + i * 0.7, 0.1, 0.55, 0.14, 1.5, 0.16, bz, SIVALI); if (i < 2) g.add(koy(levha(0.52, 1.0, CAM), -2.05 + i * 0.7, 0.3, 0.515)); duzPencere(g, 0.65 + i * 0.7, 0.75, -0.9, 0.5, 0.5, 0, kah); duzPencere(g, 0.65 + i * 0.7, 0.6, -2.9, 0.5, 0.5, Math.PI, kah); }
      vitrin(g, -0.1, 0.1, -0.54, 0.9, 1.1, KOYU); tabela(g, -0.1, 1.28, -0.5, 1.1, KOYU); blok(g, -0.1, 1.2, -0.25, 1.2, 0.07, 0.7, kah);
      // Lahitler ve çelik gölgelik
      for (let i = 0; i < 4; i++) { const zz = -0.4 + i * 0.95; blok(g, 2.35, 0.1, zz, 0.55, 0.4, 0.75, i % 2 ? '#cfc5ad' : '#c4b18c', i % 2 ? MERMER : TAS); if (i !== 2) besik(g, 2.35, 0.5, zz, 0.62, 0.2, 0.82, i % 2 ? '#cfc5ad' : '#c4b18c', 0, i % 2 ? MERMER : TAS); direk(g, 2.95, 0.1, zz - 0.4, 0.03, 1.3, '#a9b0b2', 5); blok(g, 2.45, 1.4, zz - 0.4, 1.25, 0.05, 0.05, '#a9b0b2').rotation.z = 0.12; } for (const x of [1.95, 2.45, 2.95]) blok(g, x, 1.42 + (x - 2.45) * 0.12, 0.9, 0.04, 0.04, 3.9, '#a9b0b2');
      [[-2.4, 1.6, ''], [-1.4, 2.2, 'sutun'], [-0.3, 1.7, 'kup'], [0.7, 2.3, ''], [0.9, 0.9, 'sutun']].forEach(([x, z, t]) => heykel(g, x, z, t));
      P.cam(g, -2.8, 2.7, 0.75); P.selvi(g, 0.25, 0.1, -2.95, 0.8); P.agac(g, -2.9, 0.9, 0.5);
    },
    'bet-israel-sinagogu'(g, r) {
      // Beş bölmeli bej cephe: plastırlar, kemerli kapalı panjurlar, üçgen alınlıkta yıldız; altta renkli camlı kemerli kapılar
      zemin(g, 6.2, 6.2, '#a9a59c', 'parke');
      const bej = '#c3b89f', gri = '#99927f', bz = '#d9d3c4', z = -1.3, w = 4.3, d = 3.4, o = z + d / 2;
      kutle(g, 0, 0.1, z, w, 1.2, d, gri, TAS); kutle(g, 0, 1.3, z, w - 0.05, 1.5, d - 0.05, bej, SIVALI); blok(g, 0, 1.27, z, w + 0.12, 0.09, d + 0.12, bz); blok(g, 0, 2.62, z, w + 0.08, 0.1, d + 0.08, bz); blok(g, 0, 2.78, z, w + 0.3, 0.12, d + 0.3, bz); for (let i = 0; i < 15; i++) blok(g, -2.1 + i * 0.3, 2.71, o + 0.07, 0.1, 0.07, 0.12, bz);
      kirmaCati(g, 0, 2.9, z - 0.15, w, 0.5, d - 0.3, CATI[2]); besik(g, 0, 2.9, o - 0.05, 3.0, 0.62, 0.35, bz, 0, DUZ); besik(g, 0, 2.95, o + 0.125, 2.45, 0.47, 0.02, bej, 0, SIVALI); yildiz(g, 0, 3.13, o + 0.15, 0.13); for (const s of [-1, 1]) g.add(koy(IZ.torna([[0.1, 0], [0.1, 0.25], [0.15, 0.3], [0.05, 0.45], [0.001, 0.5]], 7, bz, TAS), s * 2.1, 2.9, o - 0.1));
      for (let i = 0; i < 5; i++) { const x = -1.68 + i * 0.84; pencere(g, x, 1.55, o - 0.025, 0.32, 0.85, 0, { kemerli: true, sade: true, cerceve: gri }); const p = levha(0.29, 0.8, ['#dcd9cf', DUZ], true); g.add(koy(p, x, 1.57, o + 0.012)); for (let k = 0; k < 4; k++) blok(g, x, 1.65 + k * 0.15, o + 0.015, 0.25, 0.02, 0.015, '#b5b0a2'); blok(g, x, 2.47, o + 0.03, 0.5, 0.06, 0.12, bz); }
      for (const x of [-2.05, -1.26, -0.42, 0.42, 1.26, 2.05]) { blok(g, x, 1.36, o + 0.02, 0.13, 1.26, 0.09, bz); blok(g, x, 2.52, o + 0.03, 0.19, 0.1, 0.13, bz); }
      for (let i = 0; i < 5; i++) { const x = -1.68 + i * 0.84, k = Math.abs(i - 2) < 2; kemerAcik(g, x, k ? 0.1 : 0.45, o, 0.46, k ? 1.0 : 0.65, bz, k ? ['#5d4636', AHSAP_O] : CAM); if (k) for (let e = 0; e < 5; e++) { const a = (e + 0.5) * Math.PI / 5; blok(g, x + Math.cos(a) * 0.12, 0.84 + Math.sin(a) * 0.12, o + 0.035, 0.09, 0.05, 0.02, e % 2 ? '#a3423a' : '#4a6f96', saf('duz')).rotation.z = a; } }
      for (const y of [0.45, 1.6]) { for (let i = 0; i < 4; i++) duzPencere(g, -1.5 + i, y, z - d / 2, 0.34, y > 1 ? 0.8 : 0.55, Math.PI, bz); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pencere(g, s * w / 2, y, z - 1.2 + i * 0.8, 0.3, y > 1 ? 0.8 : 0.55, s * Math.PI / 2, { kemerli: true, sade: true, yalin: true, cerceve: bz }); }
      // Sokak duvarı: taş ayaklar, balüstrat, koyu kapılar ve bekçi kulübesi
      for (const x of [-2.9, -1.75, -0.9, 0.9, 1.75, 2.9]) { blok(g, x, 0.1, 2.3, 0.24, 0.95, 0.24, '#a08f80', TAS); blok(g, x, 1.05, 2.3, 0.32, 0.08, 0.32, bz); } for (const s of [-1, 1]) { blok(g, s * 2.32, 0.1, 2.3, 0.95, 0.42, 0.14, '#a08f80', TAS); blok(g, s * 2.32, 0.88, 2.3, 0.95, 0.07, 0.16, bz); for (let i = 0; i < 6; i++) blok(g, s * (1.95 + i * 0.15), 0.52, 2.3, 0.07, 0.36, 0.07, bz); blok(g, s * 1.32, 0.12, 2.3, 0.62, 0.85, 0.06, '#4f3f38', AHSAP_O); } blok(g, 0, 0.1, 2.3, 1.6, 0.65, 0.12, '#a08f80', TAS); for (const x of [-1.4, 0, 1.4]) direk(g, x, 0.1, 2.05, 0.025, 1.7, '#d5d5cf', 5);
      kutle(g, 0.25, 0.1, 2.8, 0.5, 0.8, 0.4, '#e3e0d8', DUZ); blok(g, 0.25, 0.45, 2.82, 0.4, 0.28, 0.4, '#3b4a55'); blok(g, 0.25, 0.9, 2.8, 0.6, 0.06, 0.5, '#e3e0d8'); P.agac(g, -2.5, 1.5, 0.8, YAPRAK[1]); kalabalik(g, r, 3, -1.2, 2.85, 1.6, 0.2); P.lamba(g, 2.9, 0.1, 2.85, 1.3);
    },
    'salepcioglu-camii'(g, r) {
      // Kuşaklı taş set üstünde koyu yeşil taş panolu, beyaz mermer plastırlı kare harim; çift kollu merdiven, çok uzun ince minare
      zemin(g, 6.2, 6.2, '#a9a69d', 'parke');
      const mr = '#d2ccbd', yes = '#4f5a50', kum = '#b09a80', kb = '#a89a84', z = -0.9, w = 2.9, y0 = 0.95, H = 1.75, o = z + w / 2;
      kutle(g, 0, 0.1, -0.6, 5.0, 0.8, 4.0, kum, TAS); for (let i = 0; i < 3; i++) blok(g, 0, 0.22 + i * 0.24, -0.6, 5.03, 0.1, 4.03, '#8a5f4c', TAS); blok(g, 0, 0.9, -0.6, 5.1, 0.06, 4.1, mr);
      for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) blok(g, s * (0.65 + i * 0.2), 0.1, 1.72, 0.2, 0.82 - i * 0.1, 0.6, '#c3bba9', TAS); for (let i = 0; i < 6; i++) blok(g, s * (0.65 + i * 0.28), 0.95 - i * 0.14, 2.0, 0.03, 0.36, 0.03, '#d8d5cc'); const p = blok(g, s * 1.35, 0.93, 2.0, 1.6, 0.04, 0.05, '#d8d5cc'); p.rotation.z = -s * 0.46; blok(g, s * 0.55, 0.1, 2.03, 0.2, 1.3, 0.2, kum, TAS); korkuluk(g, s * 1.75, 1.36, 1.5, 0.95, '#d8d5cc', 0, 0.3); } kemerAcik(g, 0, 0.12, 1.42, 0.5, 0.65, mr, [KOYU_AHSAP, AHSAP_O]); blok(g, 0, 0.9, 1.7, 1.2, 0.06, 0.65, mr); kemerAcik(g, 0, 0.12, 2.0, 0.45, 0.62, mr, [KOYU, DUZ]);
      kutle(g, 0, y0, z, w, H, w, yes, MERMER); blok(g, 0, y0, z, w + 0.1, 0.15, w + 0.1, mr, MERMER); blok(g, 0, y0 + 0.98, z, w + 0.08, 0.07, w + 0.08, mr); blok(g, 0, y0 + H, z, w + 0.24, 0.12, w + 0.24, mr);
      for (let k = 0; k < 4; k++) { const f = new THREE.Group(), n = k * Math.PI / 2; for (const x of [-1.4, -0.5, 0.5, 1.4]) blok(f, x, 0, w / 2, 0.17, H, 0.12, mr, MERMER); for (const x of [-0.95, 0, 0.95]) { if (!(k === 0 && !x)) { kemerAcik(f, x, 0.18, w / 2, 0.36, 0.72, mr, CAM); } if (k === 2) duzPencere(f, x, 1.12, w / 2, 0.2, 0.44, 0, mr); else pencere(f, x, 1.12, w / 2, 0.2, 0.44, 0, { kemerli: true, sade: true, yalin: true, cerceve: mr }); if (k !== 2) blok(f, x, 1.05, w / 2 + 0.06, 0.4, 0.05, 0.14, mr); } besik(f, 0, H + 0.1, w / 2, 1.1, 0.3, 0.2, mr, 0, DUZ); g.add(koy(f, 0, y0, z, n)); }
      kapi(g, 0, y0, o, 0.46, 0.8, null, true); blok(g, 0, y0 + 0.92, o + 0.3, 0.9, 0.05, 0.6, '#5a5f60'); for (const s of [-1, 1]) direk(g, s * 0.38, y0, o + 0.52, 0.02, 0.92, KOYU, 5);
      // Taş renkli dilimli kubbeler ve alemleri
      const alem = (x, y, zz, k) => g.add(koy(IZ.torna([[0.03 * k, 0], [0.06 * k, 0.07 * k], [0.015 * k, 0.13 * k], [0.04 * k, 0.2 * k], [0.001, 0.36 * k]], 6, '#8a7440', DUZ), x, y, zz)), ky = y0 + H + 0.12;
      direk(g, 0, ky, z, 1.22, 0.18, mr, 20, SIVALI); kubbe(g, 0, ky + 0.18, z, 1.18, 0.98, kb, SIVALI, 20); for (let i = 0; i < 8; i++) { const t = ag(new THREE.TorusGeometry(1.19, 0.018, 3, 5, Math.PI / 2), '#95866f', DUZ); t.scale.y = 0.83; t.rotation.y = i * Math.PI / 4; g.add(koy(t, 0, ky + 0.18, z)); } alem(0, ky + 1.15, z, 1.2);
      for (const a of [-1, 1]) for (const b of [-1, 1]) { kubbe(g, a * 1.1, ky, z + b * 1.1, 0.34, 0.3, kb, SIVALI, 8); alem(a * 1.1, ky + 0.28, z + b * 1.1, 0.8); } for (const x of [-1.4, 1.4]) alem(x, ky, o - 0.02, 0.7);
      // Minare: dilimli kare kaide, uzun gövde
      const mx = -1.95, mz = o - 0.35, R = 0.19; kutle(g, mx, y0, mz, 0.62, 1.7, 0.62, mr, MERMER); for (let i = 0; i < 4; i++) for (const [a, b] of [[1, 0], [0, 1]]) blok(g, mx + (b ? -0.2 + i * 0.135 : a * -0.32), y0 + 0.2, mz + (b ? 0.32 : -0.2 + i * 0.135), 0.05, 1.3, 0.05, yes);
      g.add(koy(IZ.torna([[R * 1.6, 0], [R * 1.1, 0.25], [R, 0.3], [R * 0.95, 2.35], [R * 1.4, 2.42], [R * 1.75, 2.58], [R * 1.75, 2.72], [R * 0.8, 2.72], [R * 0.76, 3.6], [R * 0.95, 3.64], [R * 0.95, 3.7], [0.001, 3.7]], 12, '#c0b29a', SIVALI), mx, y0 + 1.7, mz)); g.add(koy(IZ.torna([[R, 0], [R * 0.55, 0.45], [0.02, 0.95], [0.045, 1.0], [0.001, 1.25]], 12, '#6d7073', { doku: 'kursun' }), mx, y0 + 5.4, mz));
      P.cam(g, 2.75, 0.9, 0.8); P.selvi(g, 2.8, 0.1, -2.7, 1.0); kalabalik(g, r, 4, 0.8, 2.75, 3, 0.3); for (let i = 0; i < 3; i++) P.guvercin(g, 0.5 + r() * 1.8, 0.1, 2.4 + r() * 0.5, r() * 6);
    },
    'aziz-yuhanna-katedrali'(g, r) {
      // Gri-pembe taş: üç kemerli derin revak, geniş saçak kuşağı, arkada yarım daire pencereli üçgen alınlık; avluda bronz heykel
      zemin(g, 6.2, 6.2, '#a5a096', 'parke');
      const tas = '#a89a8a', ac = '#c9c0b0', bz = '#dcd6c9', z = -1.1, o = 1.1;
      kutle(g, 0, 0.1, z, 2.6, 2.35, 3.9, tas, TAS); besik(g, 0, 2.45, z, 2.95, 0.85, 4.1, CATI[1], 0); besik(g, 0, 2.47, o - 0.2, 2.75, 0.8, 0.24, ac, 0, TAS); for (const s of [-1, 1]) { const c = IZ.kutu(1.62, 0.1, 0.36, bz, DUZ); c.rotation.z = -s * 0.53; g.add(koy(c, s * 0.74, 2.86, o - 0.18)); }
      { const c = kemerLevha(g, 0, 2.42, o - 0.13, 0.95, 0.475, 0.12, bz, DUZ); const p = kemerLevha(g, 0, 2.46, o - 0.1, 0.8, 0.4, 0.12, CAM[0], CAM[1]); for (let i = 1; i < 5; i++) { const a = i * Math.PI / 5; const b = blok(g, 0, 2.47, o - 0.035, 0.02, 0.38, 0.02, bz); b.rotation.z = a - Math.PI / 2; } c.scale.x = p.scale.x = 1.05; }
      for (const s of [-1, 1]) { kutle(g, s * 1.85, 0.1, z - 0.05, 1.2, 1.45, 3.7, tas, TAS); const c = IZ.kutu(1.4, 0.07, 3.85, CATI[1], { doku: 'kiremit' }); c.rotation.z = -s * 0.32; g.add(koy(c, s * 1.85, 1.68, z - 0.05)); blok(g, s * 1.85, 1.5, 0.78, 1.25, 0.12, 0.1, bz); for (let i = 0; i < 4; i++) { pencere(g, s * 2.45, 0.55, z - 1.4 + i * 0.9, 0.3, 0.7, s * Math.PI / 2, { kemerli: true, sade: true, yalin: true, cerceve: bz }); pencere(g, s * 1.3, 2.05, z - 1.4 + i * 0.9, 0.24, 0.32, s * Math.PI / 2, { kemerli: true, sade: true, yalin: true, cerceve: bz }); } kapi(g, s * 0.72, 0.1, o - 0.25, 0.32, 0.7, '#5a2f2a'); }
      // Revak
      for (let i = 0; i < 3; i++) g.add(koy(IZ.kemerli(0.88, 1.5, 0.24, 0.6, 1.25, tas, TAS), -0.88 + i * 0.88, 0.16, 1.85)); for (const s of [-1, 1]) g.add(koy(IZ.kemerli(0.95, 1.5, 0.22, 0.6, 1.25, tas, TAS), s * 1.24, 0.16, 1.4, Math.PI / 2)); for (const x of [-1.32, -0.44, 0.44, 1.32]) { blok(g, x, 0.16, 1.92, 0.3, 0.42, 0.26, '#8f8a7c', TAS); blok(g, x, 0.95, 1.92, 0.3, 0.07, 0.28, bz); }
      blok(g, 0, 1.66, 1.4, 2.75, 0.1, 1.15, bz); blok(g, 0, 1.76, 1.4, 2.65, 0.28, 1.05, '#8f857a', TAS); blok(g, 0, 2.04, 1.4, 2.85, 0.08, 1.25, bz); blok(g, 0, 2.12, 1.4, 3.05, 0.1, 1.45, bz); for (let i = 0; i < 14; i++) blok(g, -1.36 + i * 0.21, 1.98, 1.99, 0.08, 0.06, 0.08, bz);
      kapi(g, 0, 0.1, o - 0.25, 0.5, 1.05, '#5a2f2a'); hac(g, 0, 0.55, o - 0.17, 0.6); hac(g, 0, 3.28, o - 0.2, 0.9); blok(g, 0, 0.1, 1.5, 3.0, 0.06, 1.3, bz, MERMER); blok(g, 0, 0.1, 1.6, 3.3, 0.03, 1.5, bz, MERMER);
      const ap = direk(g, 0, 0.1, z - 1.95, 0.95, 1.8, tas, 14, SIVALI); ap.scale.z = 0.7; kubbe(g, 0, 1.9, z - 1.95, 0.98, 0.45, KURSUN, { doku: 'kursun' }, 14).scale.z *= 0.7;
      // Heykel ve yuvarlak budanmış ağaçlar
      g.add(koy(IZ.silindir(0.18, 0.42, 0.42, 4, bz, MERMER), 0, 0.1, 2.65, Math.PI / 4)); g.add(koy(IZ.torna([[0.13, 0], [0.09, 0.25], [0.12, 0.42], [0.04, 0.5], [0.06, 0.57], [0.04, 0.63], [0.001, 0.65]], 8, '#3f4640', DUZ), 0, 0.52, 2.65)); for (const s of [-1, 1]) { direk(g, s * 2.0, 0.1, 2.35, 0.05, 0.45, '#6b4e36', 5); const t = koy(ag(new THREE.IcosahedronGeometry(0.62, 1), '#51683c', { doku: 'yaprak' }), s * 2.0, 1.05, 2.35); t.scale.y = 1.05; g.add(t); P.bank(g, s * 2.7, 0.1, 1.5, 0); }
      P.palmiye(g, -2.8, 0.1, -2.7, 0.9); P.lamba(g, 2.85, 0.1, 2.9, 1.3); kalabalik(g, r, 4, 1.2, 2.8, 2.2, 0.2);
    },
    'karsiyaka-arena'(g, r) {
      // Beyaz bantlı iki katlı cephe, üstünde basık koyu kemerli çatı
      zemin(g, 6.6, 6.6, '#b5b3ab');
      const bz = '#d9d7cf', z = -0.7, o = z + 2.0;
      tonozCati(g, 0, 1.75, z - 0.1, 5.3, 0.95, 3.7, '#54595d', DUZ); for (let i = 0; i < 5; i++) tonozCati(g, 0, 1.76, z - 1.75 + i * 0.83, 5.36, 0.97, 0.05, '#6f7476', DUZ);
      kutle(g, 0, 0.1, z, 5.9, 0.85, 4.0, '#8d9294', BETON); for (const [y, h, e] of [[0.85, 0.32, 0.12], [1.45, 0.42, 0.24]]) blok(g, 0, y, z, 5.9 + e, h, 4.0 + e, bz); blok(g, 0, 1.15, z, 5.75, 0.32, 3.85, '#3f4c55', { doku: 'cam' });
      for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) blok(g, -2.9 + i * 0.58, 0.1, z + s * 2.03, 0.12, 1.4, 0.12, bz); for (let i = 0; i < 7; i++) blok(g, s * 2.98, 0.1, z - 1.9 + i * 0.63, 0.12, 1.4, 0.12, bz); for (let i = 0; i < 10; i++) if (i % 3) g.add(koy(levha(0.42, 0.24, VITRIN), -2.61 + i * 0.58, 1.19, z + s * 1.93, s > 0 ? 0 : Math.PI)); }
      harfler(g, -1.25, 1.55, o + 0.16, 2.2, 0.2, 'KARŞIYAKA', '#a3423a', saf('duz')); harfler(g, 1.4, 1.55, o + 0.16, 2.2, 0.2, 'SPOR SALONU', '#3f7a56', saf('duz')); blok(g, 0, 1.92, o - 0.1, 2.2, 0.4, 0.08, '#3b4a55'); for (let i = 0; i < 5; i++) blok(g, -0.84 + i * 0.42, 1.98, o - 0.05, 0.3, 0.28, 0.03, i % 2 ? '#a3423a' : '#3f7a56', saf('duz'));
      camCephe(g, 0, 0.1, o + 0.15, 2.6, 0.72, 0.35, 7, 2); blok(g, 0, 0.82, o + 0.35, 3.0, 0.08, 0.9, bz); for (const s of [-1, 1]) blok(g, s * 2.3, 0.25, o + 0.02, 0.8, 0.45, 0.04, '#3f7a56', saf('duz'));
      for (const x of [-2.9, 2.9]) { P.lamba(g, x, 0.1, 2.9, 1.7); P.agac(g, x * 0.92, 2.2, 0.5); } P.araba(g, -1.5, 2.6, '#dcdcd8', 0); P.araba(g, 1.6, 2.75, '#33373b', 0); kalabalik(g, r, 7, 0, 2.0, 3.2, 0.4);
    },
    'bati-sinemasi-bornova'(g, r) {
      // 1960'ların mahalle sineması (cephesinin fotoğrafı bulunamadı): düz saçak, güneş kırıcılar, çatıda ayaklı yazı
      zemin(g, 6.2, 6.2, '#aeaaa0');
      const siva = '#c9bfa6', mav = '#47596a';
      kutle(g, 0, 0.1, -1.6, 4.4, 1.9, 2.9, '#b9ad94', SIVALI); besik(g, 0, 2.0, -1.6, 4.7, 0.8, 3.0, CATI[2], 0); besik(g, 0, 2.0, -0.08, 4.4, 0.75, 0.06, '#b9ad94', 0, SIVALI);
      kutle(g, 0, 0.1, 0.25, 5.2, 2.25, 0.9, siva, SIVALI); blok(g, 0, 2.35, 0.25, 5.35, 0.1, 1.05, BEYAZ);
      blok(g, -0.6, 1.15, 0.72, 3.4, 1.0, 0.04, mav); for (let i = 0; i < 14; i++) blok(g, -2.2 + i * 0.247, 1.12, 0.84, 0.05, 1.06, 0.26, BEYAZ); for (const y of [1.1, 2.16]) blok(g, -0.6, y, 0.84, 3.5, 0.05, 0.3, BEYAZ);
      blok(g, 0, 0.95, 1.15, 5.0, 0.09, 1.0, BEYAZ); isikli(g, 0, 0.93, 1.15, 4.6, 0.02, 0.7, VITRIN); for (const x of [-2.2, 2.2]) direk(g, x, 0.1, 1.5, 0.035, 0.86, mav, 6); for (const x of [-1.0, -0.3, 0.4]) kapi(g, x, 0.1, 0.7, 0.55, 0.78, mav); vitrin(g, 1.55, 0.25, 0.7, 0.9, 0.6, mav);
      blok(g, 1.85, 1.2, 0.72, 1.0, 0.9, 0.06, KOYU); blok(g, 1.85, 1.26, 0.75, 0.88, 0.78, 0.05, '#94493d'); blok(g, 1.7, 1.4, 0.78, 0.35, 0.5, 0.03, '#d6c595'); blok(g, -2.1, 0.25, 0.72, 0.5, 0.62, 0.05, '#875f6f');
      for (let i = 0; i < 6; i++) blok(g, -1.5 + i * 0.6, 2.45, 0.3, 0.035, 0.7, 0.035, CELIK); for (const y of [2.62, 3.05]) blok(g, 0, y, 0.3, 3.4, 0.03, 0.03, CELIK); harfler(g, 0, 2.66, 0.36, 3.3, 0.36, 'BATI SİNEMASI', NEON[1][0], NEON[1][1], '#33373b');
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) blok(g, s * 2.24, 0.1, -2.7 + i * 0.95, 0.16, 1.85, 0.2, siva, SIVALI); for (const x of [-1.2, 1.2]) { blok(g, x, 0.1, -3.06, 0.6, 0.85, 0.05, '#6f7476'); duzPencere(g, x, 1.3, -3.05, 0.4, 0.35, Math.PI, siva); }
      for (const x of [-2.4, -1.5]) motosiklet(g, x, 2.4, x < -2 ? '#7d2f2b' : '#53697f', 1.3); P.agac(g, 2.6, 2.5, 0.75, YAPRAK[1]); P.bank(g, 0.4, 0.1, 2.7, 0); ayakliTabela(g, 1.3, 1.9); kalabalik(g, r, 7, 0, 2.0, 2.6, 0.7);
    }
  };

  // ---------- Doğa ve sahil ----------
  // Kıvrımlı yol; dönen işlev bir noktanın yola uzaklığını verir
  function patika(g, yol, gen, renk, doku) {
    const e = new THREE.CatmullRomCurve3(yol.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), N = 22;
    egriSerit(g, e, N, -gen / 2, gen / 2, 0.13, renk || '#c1b495', doku || 'parke');
    return (x, z) => { let m = 9; for (let i = 0; i <= N; i++) { const p = e.getPoint(i / N); m = Math.min(m, Math.hypot(p.x - x, p.z - z)); } return m; };
  }
  // Kıyısı taşlı, sazlı gölet
  function golet(g, r, x, z, a, b) {
    const p = [], N = 16, f = r() * 6;
    for (let i = 0; i < N; i++) { const t = (i / N) * Math.PI * 2, k = 1 + 0.12 * Math.sin(t * 3 + f); p.push([Math.cos(t) * a * k, Math.sin(t) * b * k]); }
    g.add(koy(IZ.kabarik(p.map(([u, w]) => [u * 1.07, w * 1.1]).reverse(), 0.035, '#8f866c', { doku: 'moloz' }), x, 0.1, z)); g.add(koy(IZ.kabarik(p.slice().reverse(), 0.06, SU, { doku: 'cam' }), x, 0.1, z));
    for (let i = 0; i < N; i++) if (i % 4 !== 3) { const t = top(g, x + p[i][0] * 1.08, 0.13, z + p[i][1] * 1.1, 0.09 + r() * 0.08, i % 2 ? '#9a958a' : '#87827a', BETON); t.rotation.set(i, i * 2, 0); t.scale.y = 0.7; }
    for (let i = 0; i < 6; i++) blok(g, x + p[2][0] * 0.95 + (r() - 0.5) * 0.25, 0.1, z + p[2][1] * 0.95 + (r() - 0.5) * 0.2, 0.02, 0.3 + r() * 0.2, 0.02, '#7d8450');
  }
  function kopru(g, x, z, uz, gen, ry) {
    const k = new THREE.Group(), y = (t) => 0.12 + (0.25 - t * t) * 0.9;
    for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5; blok(k, t * uz, y(t), 0, uz / 8, 0.05, gen, '#94795a', AHSAP_O); if (i % 2 === 0) for (const s of [-1, 1]) blok(k, t * uz, y(t), s * gen / 2, 0.04, 0.34, 0.04, KOYU_AHSAP); }
    for (const s of [-1, 1]) k.add(IZ.boru([-0.5, -0.25, 0, 0.25, 0.5].map((t) => [t * uz, 0.34 + y(t), s * gen / 2]), 0.02, KOYU_AHSAP, AHSAP_O));
    g.add(koy(k, x, 0, z, ry));
  }
  function cardak(g, x, z, R) {
    direk(g, x, 0.1, z, R, 0.12, '#b8ac93', 8, TAS);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4, b = i * Math.PI / 4; blok(g, x + Math.sin(a) * R * 0.86, 0.22, z + Math.cos(a) * R * 0.86, 0.06, 0.95, 0.06, AHSAP); if (i !== 0 && i !== 7) blok(g, x + Math.sin(b) * R * 0.74, 0.42, z + Math.cos(b) * R * 0.74, R * 0.6, 0.04, 0.14, AHSAP, null, b); }
    g.add(koy(IZ.torna([[R * 1.05, 0], [R * 1.15, 0], [R * 1.12, 0.07], [R * 0.45, 0.4], [0.05, 0.62], [0.001, 0.75]], 8, '#8a6a52', { doku: 'kiremit' }), x, 1.17, z));
  }
  function oyunAlani(g, x, z, s) {
    const t = new THREE.Group();
    direk(t, 0, 0, 0, 1.0, 0.035, '#9a7a5e', 16);
    for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) blok(t, -0.35 + a, 0, -0.2 + b, 0.05, 1.05, 0.05, AHSAP);
    blok(t, -0.35, 0.5, -0.2, 0.48, 0.05, 0.48, AHSAP); kirmaCati(t, -0.35, 1.05, -0.2, 0.62, 0.3, 0.62, '#8a5248');
    const k = IZ.kutu(0.24, 0.03, 0.85, '#b8965a', DUZ); k.rotation.x = 0.62; t.add(koy(k, -0.35, 0.27, 0.36));
    for (const q of [0.2, 0.75]) blok(t, q, 0, -0.35, 0.04, 0.8, 0.04, CELIK); blok(t, 0.475, 0.8, -0.35, 0.62, 0.04, 0.04, CELIK);
    for (const q of [0.36, 0.6]) { for (const w of [-0.06, 0.06]) blok(t, q + w, 0.25, -0.35, 0.012, 0.55, 0.012, KOYU); blok(t, q, 0.23, -0.35, 0.15, 0.025, 0.1, '#53697f'); }
    t.scale.setScalar(s); g.add(koy(t, x, 0.1, z));
  }
  // Boş yerlere ağaç serper. o: { bos: [[x, z, yarıçap]], yol, cam, ara, min, fark }
  function agaclar(g, r, n, o) {
    let k = 0;
    for (let i = 0; i < n * 9 && k < n; i++) {
      const x = (r() - 0.5) * 6.3, z = (r() - 0.5) * 6.3;
      if (o.bos.some(([a, b, R]) => Math.hypot(x - a, z - b) < R) || o.yol(x, z) < 0.7) continue;
      o.bos.push([x, z, o.ara || 0.95]); k++;
      const s = (o.min || 0.55) + r() * (o.fark || 0.45);
      if (r() < o.cam) P.cam(g, x, z, s); else P.agac(g, x, z, s, sec(r, YAPRAK));
    }
  }
  function ordekler(g, x, z, a, b) {
    const d = [0, 1, 2].map(() => { const k = new THREE.Group(), m = koy(IZ.kure(0.09, '#ddd9cc', DUZ), 0, 0.03, 0); m.scale.set(1.5, 0.8, 0.9); k.add(m); top(k, 0.12, 0.14, 0, 0.05, '#4f6152'); blok(k, 0.18, 0.12, 0, 0.05, 0.02, 0.03, '#b8965a'); IZ.birlestir(k); k.userData.canli = true; g.add(k); return k; });
    g.userData.guncelle = (t) => d.forEach((k, i) => { const u = t * 0.18 + i * 0.5; k.position.set(x + Math.cos(u) * a, 0.17, z + Math.sin(u) * b); k.rotation.y = -u - Math.PI / 2; });
  }

  const PARK = {
    'buca-yedigoller'(g, r, bos) {
      // Kademeli göletler, küçük çağlayanlar, köprü
      [[-2.1, -2.2, 0.85, 0.6], [-0.2, -1.7, 0.8, 0.55], [1.8, -2.0, 0.9, 0.65], [-1.9, 2.5, 0.85, 0.5], [0.3, 2.6, 0.75, 0.45], [2.2, 2.2, 0.85, 0.6]].forEach(([x, z, a, b]) => { golet(g, r, x, z, a, b); bos.push([x, z, a + 0.35]); });
      kopru(g, -0.2, -1.7, 2.0, 0.42, Math.PI / 2); ordekler(g, 1.8, -2.0, 0.5, 0.3); cardak(g, 3.0, -0.75, 0.42); bos.push([3, -0.75, 0.8], [-0.2, -1.7, 1.3]);
    },
    'bahribaba-parki'(g, r, bos) {
      // Varyant yamacı: taş istinat duvarları, merdiven, yaşlı ağaçlar
      for (let k = 0; k < 3; k++) { blok(g, 0, 0.1, -1.0 - k * 0.8, 6.8, 0.38 * (k + 1), 0.82, '#7f8d5c', { doku: 'cim' }); blok(g, 0, 0.1, -0.57 - k * 0.8, 6.8, 0.38 * (k + 1) + 0.05, 0.09, '#b5a582', { doku: 'moloz' }); }
      for (let i = 0; i < 12; i++) blok(g, 0.6, 0.1, 0.0 - i * 0.2, 0.9, 0.105 * (i + 1), 0.21, '#b8ac93', TAS);
      for (const [x, z, k] of [[-2.7, -1.0, 1], [-1.2, -1.8, 2], [-2.4, -2.6, 3], [2.2, -1.0, 1], [2.9, -1.8, 2], [1.9, -2.6, 3], [-0.4, -2.7, 3]]) { const t = new THREE.Group(); if (k === 2) P.cam(t, 0, 0, 0.7); else P.agac(t, 0, 0, 0.62, don(YAPRAK, k)); g.add(koy(t, x, 0.38 * k, z)); }
      cardak(g, 2.4, 2.4, 0.5); tarh(g, r, -1.6, 2.4, 1.6, 0.8, 20); bos.push([2.4, 2.4, 1.0], [-1.6, 2.4, 1.2]); for (let i = -3; i <= 3; i++) for (let j = -3; j < 0; j++) bos.push([i, j, 0.9]);
    },
    'asik-veysel-rekreasyon-alani'(g, r, bos) {
      // Çim amfi, gölet, oyun alanı
      for (let k = 0; k < 4; k++) { const R = 0.7 + k * 0.32; halkaDilim(g, -1.7, 0.1, -1.1, R, R + 0.33, Math.PI - 1.17, Math.PI + 1.17, 0.13 * (k + 1), k % 2 ? '#7f8d5c' : '#b5b0a4', { doku: k % 2 ? 'cim' : 'beton' }); } direk(g, -1.7, 0.1, -1.1, 0.6, 0.08, '#a9a598', 16, BETON);
      golet(g, r, 1.7, -1.9, 1.15, 0.75); ordekler(g, 1.7, -1.9, 0.7, 0.4); oyunAlani(g, 1.7, 2.4, 0.95); cardak(g, -1.4, 2.4, 0.55); bos.push([-1.7, -1.7, 1.9], [1.7, -1.9, 1.5], [1.7, 2.4, 1.3], [-1.4, 2.4, 1.0]);
    },
    'uzundere-rekreasyon-alani'(g, r, bos) {
      // Spor sahası ve taş istinatlı seyir terası
      serit(g, -1.8, -2.0, 2.6, 1.7, '#5c7486'); for (const [a, b, c, d] of [[0, -0.75, 2.4, 0.03], [0, 0.75, 2.4, 0.03], [-1.2, 0, 0.03, 1.5], [1.2, 0, 0.03, 1.5], [0, 0, 0.03, 1.5]]) blok(g, -1.8 + a, 0.13, -2.0 + b, c, 0.025, d, '#e0ddd2');
      kutle(g, 1.9, 0.1, -2.1, 2.4, 0.45, 1.8, '#b5a582', { doku: 'moloz' }); blok(g, 1.9, 0.55, -2.1, 2.5, 0.06, 1.9, '#94795a', AHSAP_O); korkuluk(g, 1.9, -2.95, 2.3, 0.61, KOYU_AHSAP, 0, 0.3); korkuluk(g, 3.05, -2.1, 1.6, 0.61, KOYU_AHSAP, Math.PI / 2, 0.3); P.semsiye(g, 2.3, 0.61, -2.2, '#d6cbb2'); basamaklar(g, 1.2, -0.65, 0.8, 4);
      oyunAlani(g, -1.7, 2.5, 0.9); cardak(g, 1.9, 2.4, 0.55); bos.push([-1.8, -2.0, 1.75], [1.9, -2.1, 1.7], [-1.7, 2.5, 1.2], [1.9, 2.4, 1.0]);
    }
  };
  function park(v, r) {
    const g = new THREE.Group(), bos = [];
    zemin(g, 7.0, 7.0, '#7f8d5c', 'cim');
    const yol = patika(g, [[-3.4, 1.6], [-1.6, 0.6], [0.2, 1.3], [1.8, 0.3], [3.4, 0.9]], 0.7);
    if (PARK[v.id]) PARK[v.id](g, r, bos); else {
      golet(g, r, 1.6, -1.9, 1.3, 0.8); ordekler(g, 1.6, -1.9, 0.8, 0.42); kopru(g, 1.6, -1.9, 2.1, 0.45, Math.PI / 2); oyunAlani(g, -1.8, 2.5, 0.95); cardak(g, -1.9, -1.6, 0.6); tarh(g, r, 1.7, 2.3, 1.6, 0.6, 18); bos.push([1.6, -1.9, 1.7], [-1.8, 2.5, 1.3], [-1.9, -1.6, 1.1], [1.7, 2.3, 1.1]);
    }
    agaclar(g, r, /yedi/.test(v.id) ? 5 : 7, { bos, yol, cam: 0.25 });
    P.bank(g, -0.7, 0.1, 1.5, 0.3); P.bank(g, 0.9, 0.1, 0.35, 0.5); P.lamba(g, -2.6, 0.1, 0.55, 1.2); P.lamba(g, 2.5, 0.1, 1.25, 1.2);
    for (const [x, z] of [[-2.2, 1.0], [0.2, 1.3], [0.45, 1.2], [2.6, 0.6]]) insan(g, x, z, r);
    return g;
  }

  // Sık orman: toprak patika, piknik masaları ya da ahşap güverte
  function orman(v, r) {
    const g = new THREE.Group(), n = sira(v), bos = [];
    zemin(g, 7.0, 7.0, don(['#77824f', '#808a5a', '#6f7a4c'], n), 'cim');
    const yol = patika(g, don([[[0, 3.4], [0.3, 1.8], [-1.3, 0.4], [0.2, -1.2], [2.0, -2.0], [3.4, -1.8]], [[-3.4, 1.4], [-1.2, 1.7], [0.6, 0.4], [2.0, 1.1], [3.4, 0.2]], [[0, 3.4], [-1.4, 2.0], [-0.6, 0.6], [1.4, 0.8], [1.8, -1.0], [-0.4, -1.8], [-3.4, -1.4]]], n), 0.55, '#a08d68', 'cim');
    const piknik = (x, z, a) => { const t = new THREE.Group(); blok(t, 0, 0.3, 0, 0.8, 0.05, 0.38, AHSAP); for (const s of [-0.32, 0.32]) { blok(t, 0, 0.17, s, 0.8, 0.04, 0.14, AHSAP); blok(t, s, 0, 0, 0.05, 0.3, 0.6, KOYU_AHSAP); } g.add(koy(t, x, 0.1, z, a)); insan(g, x + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32, r, 0.24); bos.push([x, z, 0.85]); };
    if (n === 2) {
      // Terapi ormanı: dinlenme güvertesi ve çardak
      blok(g, 1.9, 0.1, 2.2, 1.9, 0.2, 1.5, '#94795a', AHSAP_O); for (const x of [1.4, 2.3]) blok(g, x, 0.4, 2.2, 0.3, 0.05, 0.85, AHSAP).rotation.x = -0.2; insan(g, 1.85, 2.0, r, 0.3); korkuluk(g, 1.9, 2.92, 1.8, 0.3, KOYU_AHSAP, 0, 0.28); cardak(g, -2.5, 2.6, 0.5); bos.push([1.9, 2.2, 1.5], [-2.5, 2.6, 0.9]);
    } else if (n === 1) {
      golet(g, r, 1.7, -1.9, 1.4, 0.8); ordekler(g, 1.7, -1.9, 0.8, 0.4); oyunAlani(g, -2.0, -1.6, 0.85); bos.push([1.7, -1.9, 1.7], [-2.0, -1.6, 1.2]); piknik(-1.8, 2.7, 0.4); piknik(1.2, 2.4, 1.2);
    } else {
      piknik(-2.1, 2.2, 0.3); piknik(1.9, 2.3, 1.4); piknik(2.2, 0.4, 0.2); mangal(g, 1.3, 1.5); bos.push([1.3, 1.5, 0.6], [-2.2, -1.9, 1.1]);
      // Yangın gözetleme kulesi
      for (const a of [-1, 1]) for (const b of [-1, 1]) { const d = IZ.kutu(0.07, 2.3, 0.07, AHSAP, AHSAP_O); d.rotation.set(b * -0.06, 0, a * 0.06); g.add(koy(d, -2.2 + a * 0.5, 0.1, -1.9 + b * 0.5)); } blok(g, -2.2, 2.3, -1.9, 1.0, 0.07, 1.0, AHSAP); blok(g, -2.2, 2.37, -1.9, 0.75, 0.3, 0.75, AHSAP); isikli(g, -2.2, 2.67, -1.9, 0.7, 0.3, 0.7, CAM); kirmaCati(g, -2.2, 2.97, -1.9, 1.1, 0.35, 1.1, '#6f7a5e'); for (let i = 0; i < 8; i++) blok(g, -2.2, 0.35 + i * 0.25, -1.4, 0.36, 0.03, 0.04, KOYU_AHSAP); for (const s of [-0.18, 0.18]) blok(g, -2.2 + s, 0.1, -1.4, 0.03, 2.2, 0.03, KOYU_AHSAP);
    }
    // Kütük giriş takı
    if (n !== 1) { for (const s of [-0.6, 0.6]) direk(g, s, 0.1, 3.2, 0.07, 1.25, '#74593f', 7, { doku: 'kabuk' }); yatik(g, 0, 1.38, 3.2, 0.07, 1.6, 'x', '#74593f', 7, { doku: 'kabuk' }); blok(g, 0, 1.02, 3.2, 0.9, 0.24, 0.05, AHSAP); }
    const dolu = bos.slice();
    agaclar(g, r, 14, { bos, yol, cam: [0.75, 0.6, 0.9][n % 3], ara: 0.72, min: 0.62, fark: 0.6 });
    for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * 6.4, z = (r() - 0.5) * 6.4; if (yol(x, z) > 0.45 && !dolu.some(([a, b, R]) => Math.hypot(x - a, z - b) < R)) cali(g, x, 0.08, z, 0.16 + r() * 0.1, don(['#6d7a48', '#8a8a5c', '#9a958a'], i)); }
    insan(g, don([0.25, 0.6, -1.3], n), don([1.9, 0.45, 2.0], n), r); insan(g, don([-1.2, 1.8, 1.4], n), don([0.5, 1.0, 0.75], n), r);
    return g;
  }

  // Cam sera: çelik kaburga, tuğla subasman
  function sera(g, x, z, w, d, h) {
    const kr = '#d3cfc4', n = Math.round(d / 0.45), e = Math.hypot(w / 2, h * 0.6);
    kutle(g, x, 0.1, z, w, 0.22, d, '#a0705a', { doku: 'tugla' }); isikli(g, x, 0.32, z, w - 0.06, h, d - 0.06, VITRIN); besik(g, x, 0.32 + h, z, w - 0.02, h * 0.6, d - 0.04, VITRIN[0], 0, VITRIN[1]);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const pz = z - d / 2 + (i * d) / n, k = IZ.kutu(0.035, e, 0.035, kr, DUZ); blok(g, x + s * (w / 2 - 0.02), 0.32, pz, 0.04, h, 0.04, kr); k.rotation.z = s * Math.atan2(w / 2, h * 0.6); g.add(koy(k, x + s * w / 2, 0.33 + h, pz)); }
    blok(g, x, 0.3 + h * 1.6, z, 0.06, 0.05, d, kr); for (const s of [-1, 1]) { blok(g, x + s * w / 2, 0.32 + h, z, 0.05, 0.05, d, kr); for (let i = 1; i < 4; i++) blok(g, x - w / 2 + (i * w) / 4, 0.32, z + s * (d / 2 - 0.02), 0.035, h, 0.035, kr); } kapi(g, x, 0.1, z + d / 2, 0.44, 0.75, '#5f7464');
  }
  function bahce(v, r) {
    const g = new THREE.Group();
    zemin(g, 6.8, 6.8, '#7f8d5c', 'cim');
    if (/peyzaj/.test(v.id)) {
      // Fidanlık: sera, saksı sıraları, damla sulama ve çalışan fıskiyeler
      sera(g, -1.6, -1.9, 2.5, 2.2, 0.85); bina(g, r, { x: 1.8, z: -2.3, w: 2.0, d: 1.5, kat: 1, katH: 1.1, siva: '#e0d9c8', cati: 'yan', catiH: 0.55, dukkan: '#5f7464', bacasiz: true }); tabela(g, 1.8, 1.0, -1.5, 1.4, '#4f6b52');
      serit(g, 0.2, 0.1, 6.2, 0.7, '#b8ac93', 'parke'); serit(g, 0.2, 1.95, 0.7, 2.9, '#b8ac93', 'parke');
      for (let k = 0; k < 3; k++) { const z = 0.95 + k * 0.72; blok(g, -1.75, 0.1, z, 2.8, 0.06, 0.46, '#7a6248', { doku: 'cim' }); g.add(IZ.boru([[-3.15, 0.19, z + 0.2], [-0.35, 0.19, z + 0.2]], 0.015, '#2f3032', DUZ)); for (let i = 0; i < 7; i++) { const x = -2.95 + i * 0.4; g.add(koy(IZ.silindir(0.1, 0.075, 0.14, 6, '#4a4038', DUZ), x, 0.16, z)); if (k === 1) { blok(g, x, 0.28, z, 0.03, 0.22, 0.03, KOYU_AHSAP); cali(g, x, 0.44, z, 0.15, don(YAPRAK, i)); } else { cali(g, x, 0.27, z, 0.13, don(YAPRAK, i + k)); top(g, x + 0.04, 0.46, z + 0.05, 0.05, don(CICEK, i + k)); } } }
      // Örnek çim ve yağmurlama
      blok(g, 2.0, 0.1, 1.9, 2.4, 0.05, 2.2, '#6d8450', { doku: 'cim' }); for (let i = 0; i < 5; i++) g.add(koy(IZ.koni(0.16, 0.55, 7, '#5d7048', { doku: 'yaprak' }), 1.0 + i * 0.5, 0.13, 3.1));
      const fis = [[1.4, 1.4], [2.6, 1.4], [2.0, 2.3]].map(([x, z]) => { direk(g, x, 0.1, z, 0.03, 0.14, '#2f3032', 6); const f = new THREE.Group(); for (let j = 0; j < 3; j++) { const a = (j / 3) * Math.PI * 2; for (let i = 1; i < 6; i++) { const t = i / 5; top(f, Math.cos(a) * t * 0.62, 1.65 * t * (1 - t) + 0.02, Math.sin(a) * t * 0.62, 0.025 + t * 0.012, '#d3e0e2', { doku: 'cam' }); } } IZ.birlestir(f); f.position.set(x, 0.24, z); f.userData.canli = true; g.add(f); return f; });
      g.userData.guncelle = (t) => fis.forEach((f, i) => { f.rotation.y = t * 0.9 + i; });
      P.palmiye(g, 0.4, 0.1, -1.0, 0.9); P.palmiye(g, 3.0, 0.1, -0.8, 0.85); P.selvi(g, -3.1, 0.1, 0.3, 0.6); for (const z of [-2.4, -1.8]) g.add(koy(IZ.torna([[0.1, 0], [0.18, 0.2], [0.15, 0.36], [0.19, 0.4], [0.001, 0.4]], 10, '#a0654b', DUZ), 0.2, 0.1, z)); kalabalik(g, r, 3, 0.2, 1.4, 0.4, 2.2);
      return g;
    }
    // Botanik bahçesi: kubbeli palmiye evi, geometrik tarhlar, nilüfer havuzu
    const kr = '#d3cfc4', kemerK = (x, y, z, R, k, ry) => { const t = ag(new THREE.TorusGeometry(R, 0.022, 4, 12, Math.PI), kr, DUZ); t.scale.y = k; g.add(koy(t, x, y, z, ry)); };
    kutle(g, 0, 0.1, -1.9, 4.6, 0.22, 1.7, '#b5a98e', TAS); isikli(g, 0, 0.32, -1.9, 4.5, 0.8, 1.6, VITRIN); tonozCati(g, 0, 1.12, -1.9, 1.6, 0.55, 4.5, VITRIN[0], VITRIN[1], Math.PI / 2); direk(g, 0, 0.32, -1.9, 1.05, 1.2, VITRIN[0], 14, VITRIN[1]); kubbe(g, 0, 1.52, -1.9, 1.06, 0.84, VITRIN[0], VITRIN[1], 14); direk(g, 0, 2.33, -1.9, 0.2, 0.18, kr, 10); g.add(koy(IZ.koni(0.24, 0.24, 10, kr, DUZ), 0, 2.5, -1.9));
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; blok(g, Math.cos(a) * 1.05, 0.32, -1.9 + Math.sin(a) * 1.05, 0.04, 1.2, 0.04, kr, null, -a); if (i < 7) kemerK(0, 1.52, -1.9, 1.07, 0.79, a); }
    for (let i = 0; i <= 10; i++) { const x = -2.25 + i * 0.45; if (Math.abs(x) < 1) continue; for (const s of [-1, 1]) blok(g, x, 0.32, -1.9 + s * 0.8, 0.035, 0.8, 0.035, kr); kemerK(x, 1.12, -1.9, 0.8, 0.69, Math.PI / 2); } kapi(g, 0, 0.1, -0.84, 0.5, 0.85, '#5f7464');
    serit(g, 0, 1.2, 0.7, 3.9, '#b8ac93', 'parke'); serit(g, 0, 1.1, 6.2, 0.6, '#b8ac93', 'parke'); direk(g, 0, 0.1, 1.1, 0.85, 0.045, '#b8ac93', 20, { doku: 'parke' }); g.add(koy(IZ.torna([[0.55, 0], [0.55, 0.2], [0.44, 0.22], [0.44, 0.08], [0.001, 0.08]], 18, '#c9c0ab', MERMER), 0, 0.12, 1.1)); direk(g, 0, 0.2, 1.1, 0.44, 0.06, SU, 16, { doku: 'cam' });
    for (let i = 0; i < 6; i++) { const a = i * 1.05, x = Math.cos(a) * 0.27, z = 1.1 + Math.sin(a) * 0.27; direk(g, x, 0.26, z, 0.08, 0.015, '#6d8450', 7); if (i % 2) top(g, x, 0.31, z, 0.05, '#dcc3cb'); }
    for (const s of [-1, 1]) [0.3, 1.9, 2.65].forEach((z, i) => { tarh(g, r, s * 1.95, z, 1.8, 0.45, 12, don([['#9c4a40', '#b8965a'], ['#77679a', '#ddd6c8'], ['#a8587c', '#dcc3cb']], i + (s > 0 ? 1 : 0))); blok(g, s * 1.95, 0.1, z + 0.28, 1.85, 0.13, 0.07, '#586c42', { doku: 'yaprak' }); blok(g, s * 0.95, 0.1, z + 0.3, 0.12, 0.26, 0.02, KOYU); });
    P.palmiye(g, -2.9, 0.1, -2.9, 0.95); P.palmiye(g, 2.9, 0.1, -0.6, 0.9); P.selvi(g, -3.0, 0.1, -0.5, 0.7); P.cam(g, 2.95, -2.95, 0.75); P.bank(g, -1.0, 0.1, 1.1, Math.PI / 2); P.bank(g, 1.0, 0.1, 1.1, -Math.PI / 2); kalabalik(g, r, 4, 0, 2.4, 0.5, 1.2);
    return g;
  }

  function bisiklet(g, r, x, z, renk) {
    const t = new THREE.Group();
    for (const s of [-0.2, 0.2]) t.add(koy(ag(new THREE.TorusGeometry(0.12, 0.014, 3, 9), '#2f3032', DUZ), s, 0.13, 0));
    for (const [a, b, c, d] of [[-0.2, 0.13, 0.0, 0.13], [0, 0.13, 0.13, 0.32], [-0.05, 0.32, 0.13, 0.32], [0.2, 0.13, 0.14, 0.36], [-0.2, 0.13, -0.05, 0.36]]) t.add(P.uzuv([a, b, 0], [c, d, 0], 0.012, 0.012, renk, DUZ));
    insan(t, -0.03, 0, r, 0.2); g.add(koy(t, x, 0.12, z));
  }
  // Kıyı bandı: arkada çim, ortada bisiklet ve yürüyüş yolu, önde rıhtım ve deniz
  function sahil(v, r) {
    const g = new THREE.Group(), id = v.id;
    zemin(g, 7.0, 4.4, '#7f8d5c', 'cim', -1.1);
    serit(g, 0, 0.4, 7.0, 1.35, '#c1b9a8', 'parke'); serit(g, 0, -0.55, 7.0, 0.5, '#8a6456', 'asfalt'); for (let i = 0; i < 9; i++) blok(g, -3.2 + i * 0.8, 0.13, -0.55, 0.36, 0.02, 0.035, '#e0ddd2');
    blok(g, 0, -0.35, 1.15, 7.0, 0.55, 0.32, '#a89c84', TAS); for (let i = 0; i < 20; i++) cali(g, -3.35 + i * 0.35, -0.45, 1.42 + r() * 0.12, 0.17 + r() * 0.1, don(['#9a958a', '#87827a', '#a59f92'], i));
    bisiklet(g, r, -1.6, -0.62, '#8a4a42'); bisiklet(g, r, 1.9, -0.48, '#53697f');
    if (/kordon/.test(id)) {
      // Kordon: geniş çimde oturanlar, palmiyeler, fayton
      korkuluk(g, 0, 1.2, 6.8, 0.2, '#5a5d60', 0, 0.35); for (let i = 0; i < 4; i++) P.palmiye(g, -2.7 + i * 1.8, 0.1, -1.15, 1.05 + r() * 0.15);
      serit(g, 0, -2.75, 7.0, 0.85, '#6d6f70', 'asfalt'); const f = new THREE.Group(), at = '#6b4a34'; blok(f, 0, 0.26, 0, 0.6, 0.14, 0.36, '#3f2f2a'); blok(f, -0.2, 0.4, 0, 0.12, 0.26, 0.36, '#7c3f3a'); blok(f, -0.12, 0.8, 0, 0.42, 0.04, 0.42, '#2f2a28').rotation.z = 0.15; for (const [x, R] of [[-0.2, 0.2], [0.28, 0.14]]) for (const s of [-1, 1]) f.add(koy(ag(new THREE.TorusGeometry(R, 0.018, 4, 12), '#8a6846', DUZ), x, R, s * 0.22));
      blok(f, 0.95, 0.28, 0, 0.46, 0.2, 0.16, at); for (const x of [0.78, 1.12]) for (const s of [-0.05, 0.05]) blok(f, x, 0, s, 0.05, 0.3, 0.05, '#5a3e2c'); blok(f, 1.17, 0.42, 0, 0.1, 0.26, 0.1, at).rotation.z = -0.5; blok(f, 1.34, 0.62, 0, 0.22, 0.1, 0.09, at); insan(f, 0.15, 0, r, 0.38); g.add(koy(f, -0.4, 0.13, -2.75));
      for (const [x, z, c] of [[-1.8, -1.9, 0], [1.8, -1.8, 3]]) { blok(g, x, 0.1, z, 0.65, 0.025, 0.5, don(TENTE, c)); insan(g, x - 0.15, z, r, 0.03); insan(g, x + 0.18, z + 0.08, r, 0.03); }
    } else if (/goztepe/.test(id)) {
      // Denize uzanan ahşap güverte ve yaya üst geçidi
      blok(g, 1.6, -0.05, 2.3, 2.0, 0.09, 2.2, '#94795a', AHSAP_O); for (const x of [0.75, 2.45]) for (const z of [1.5, 2.4, 3.2]) direk(g, x, -0.9, z, 0.06, 0.95, '#6b5a48', 6); korkuluk(g, 1.6, 3.35, 1.9, 0.04, '#5a5d60', 0, 0.35); for (const s of [-1, 1]) korkuluk(g, 1.6 + s * 0.97, 2.35, 1.9, 0.04, '#5a5d60', Math.PI / 2, 0.35); P.bank(g, 1.6, 0.04, 2.9, 0); insan(g, 1.2, 2.2, r, 0.04); insan(g, 2.1, 2.5, r, 0.04);
      blok(g, -2.3, 1.6, -1.5, 0.75, 0.1, 3.4, '#a4a8a9', DUZ); for (const s of [-1, 1]) korkuluk(g, -2.3 + s * 0.36, -1.5, 3.3, 1.7, '#5c7486', Math.PI / 2, 0.35); for (const z of [-2.9, -0.1]) blok(g, -2.3, 0.1, z, 0.3, 1.5, 0.3, '#a9a598', BETON); for (let i = 0; i < 11; i++) blok(g, -1.85 + i * 0.16, 1.5 - i * 0.13, -0.05, 0.17, 0.06, 0.55, '#a4a8a9', DUZ);
      for (const x of [-0.8, 0.6, 2.0, 3.1]) P.agac(g, x, -1.7, 0.65 + r() * 0.15); oyunAlani(g, 1.1, -2.6, 0.7);
    } else if (/karsiyaka/.test(id)) {
      // Oturma basamakları, yelkenliler, palmiyeli yalı
      for (let i = 0; i < 3; i++) blok(g, 0, -0.2 - i * 0.13, 1.4 + i * 0.24, 3.4, 0.3, 0.26, '#b8b3a6', BETON); kalabalik(g, r, 4, 0, 1.42, 3.0, 0.1, 0.06); tekne(g, 2.6, -0.5, 2.6, 0.75, '#53697f', 0.4, 'yelken'); tekne(g, -2.5, -0.5, 2.9, 0.7, '#8a4a42', -0.3, 'yelken'); for (let i = 0; i < 4; i++) P.palmiye(g, -2.6 + i * 1.75, 0.1, -1.2, 1.0); cardak(g, 1.9, -2.5, 0.55); for (const x of [-2.2, -0.4]) tarh(g, r, x, -2.4, 1.3, 0.6, 14);
    } else {
      // Bayraklı: açık çayır, spor aletleri, iskelede balıkçı
      korkuluk(g, -1.7, 1.2, 3.4, 0.2, '#a4a8a9', 0, 0.35); iskele(g, 2.0, 2.2, 0.7, 2.0, -0.12); insan(g, 2.0, 2.9, r, -0.04); g.add(P.uzuv([2.1, 0.3, 2.95], [2.5, 0.75, 3.7], 0.012, 0.006, KOYU, DUZ)); tekne(g, 0.6, -0.5, 2.7, 0.7, '#5f7f74', 0.2, ''); for (let i = 0; i < 6; i++) P.agac(g, -3 + i * 1.2, i % 2 ? -2.7 : -1.6, 0.55 + r() * 0.25, don(YAPRAK, i));
      for (let i = 0; i < 3; i++) { blok(g, 0.2 + i * 0.6, 0.1, -2.35, 0.05, 0.7, 0.05, CELIK); blok(g, 0.2 + i * 0.6, 0.55, -2.35, 0.36, 0.04, 0.04, '#b8965a'); }
    }
    for (let i = 0; i < 4; i++) { P.lamba(g, -2.6 + i * 1.75, 0.1, 0.98, 1.5); if (i < 3) P.bank(g, -1.75 + i * 1.75, 0.1, 0.0, 0); }
    kalabalik(g, r, 4, 0, 0.55, 6.2, 0.6);
    return g;
  }

  // ---------- Bilim, çocuk, hayvan ----------
  function gezegenler(g, x, z) {
    const m = new THREE.Group(); m.add(IZ.kure(0.24, '#a87f4e', DUZ));
    for (let i = 0; i < 3; i++) { const R = 0.42 + i * 0.17, t = ag(new THREE.TorusGeometry(R, 0.014, 3, 28), '#8d9294', DUZ), a = i * 2.2; t.rotation.set(Math.PI / 2 + i * 0.35, i * 0.3, 0); m.add(t); const k = new THREE.Vector3(Math.cos(a) * R, Math.sin(a) * R, 0).applyEuler(t.rotation); m.add(koy(IZ.kure(0.06 + i * 0.012, don(['#53697f', '#8a5248', '#6f8a7a'], i), DUZ), k.x, k.y, k.z)); }
    IZ.birlestir(m); m.position.set(x, 1.35, z); m.userData.canli = true; g.add(m);
    g.add(koy(IZ.silindir(0.03, 0.09, 1.05, 8, CELIK, DUZ), x, 0.1, z)); direk(g, x, 0.1, z, 0.5, 0.12, '#a9a598', 16, BETON);
    g.userData.guncelle = (t) => { m.rotation.y = t * 0.35; };
  }
  function gozlemevi(g, r) {
    // Tepede yarıklı döner kubbe, yanında küçük kubbe
    const y = 0.5, x0 = -0.5, z0 = -0.7;
    g.add(koy(IZ.torna([[3.1, 0], [2.7, 0.3], [2.2, 0.41], [0.001, 0.42]], 20, '#7f8d5c', { doku: 'cim' }), 0, 0.09, -0.2));
    direk(g, x0, y, z0, 1.35, 1.5, '#d3cec0', 18, SIVALI); direk(g, x0, y + 1.5, z0, 1.45, 0.1, '#a4a8a9', 20, DUZ); for (let i = 0; i < 6; i++) if (i !== 1) { const a = -0.7 + i * 0.6; pencere(g, x0 + Math.sin(a) * 1.34, y + 0.55, z0 + Math.cos(a) * 1.34, 0.26, 0.5, a, { sade: true }); } kapi(g, x0 - 0.13, y, z0 + 1.33, 0.42, 0.8, KOYU, false, -0.1);
    const kb = new THREE.Group(); kubbe(kb, 0, 0, 0, 1.38, 1.32, '#bfc3c4', DUZ, 22);
    // Kubbe yarığı: önden tepeye uzanan koyu şerit ve rayları
    const yarik = ag(new THREE.CylinderGeometry(1.4, 1.4, 0.4, 10, 1, false, 0, 1.6), '#2b2e30', DUZ); yarik.rotation.set(0, 0, Math.PI / 2); yarik.rotation.order = 'YXZ'; const yk = new THREE.Group(); yk.add(yarik); yk.scale.y = 0.965; kb.add(yk); for (const s of [-0.21, 0.21]) { const t = ag(new THREE.TorusGeometry(1.4, 0.04, 4, 10, 1.62), '#8d9294', DUZ), tk = new THREE.Group(); t.rotation.y = -Math.PI / 2; tk.add(t); tk.scale.y = 0.965; kb.add(koy(tk, s, 0, 0)); }
    const t = IZ.silindir(0.13, 0.15, 0.7, 12, '#d8d5ca', DUZ); t.rotation.x = 0.8; kb.add(koy(t, 0, 0.75, 0.75));
    IZ.birlestir(kb); kb.position.set(x0, y + 1.6, z0); kb.userData.canli = true; g.add(kb);
    blok(g, 0.85, y - 0.05, -0.4, 1.2, 0.8, 0.9, '#c4bfb1', BETON); direk(g, 1.7, y - 0.1, 0.1, 0.65, 0.9, '#d3cec0', 14, SIVALI); kubbe(g, 1.7, y + 0.8, 0.1, 0.68, 0.62, '#bfc3c4', DUZ, 16); pencere(g, 1.7, y + 0.2, 0.74, 0.24, 0.38, 0, { sade: true });
    // Bahçede teleskop ve güneş saati
    for (let i = 0; i < 3; i++) { const a = i * 2.1; g.add(P.uzuv([-1.4 + Math.cos(a) * 0.25, 0.1, 2.4 + Math.sin(a) * 0.25], [-1.4, 0.7, 2.4], 0.02, 0.02, KOYU, DUZ)); } const u = IZ.silindir(0.07, 0.09, 0.75, 10, '#d8d5ca', DUZ); u.rotation.x = 0.8; g.add(koy(u, -1.4, 0.5, 2.15)); direk(g, 1.2, 0.1, 2.5, 0.4, 0.16, '#c9c0ab', 16, MERMER); blok(g, 1.2, 0.24, 2.5, 0.03, 0.4, 0.2, '#8a6a4a', DUZ).rotation.x = 0.6;
    kalabalik(g, r, 4, 0, 2.7, 2.0, 0.4); P.cam(g, -2.8, -2.7, 0.9); P.cam(g, 2.8, -2.6, 0.95); P.cam(g, 2.8, 2.5, 0.6);
    g.userData.guncelle = (s) => { kb.rotation.y = Math.sin(s * 0.08) * 1.2; };
  }
  function oyuncakMuzesi(g, r) {
    // Varyant'taki cumbalı eski ev; bahçede tahta tren, topaç, küpler
    bina(g, r, { x: -0.8, z: -1.5, w: 3.4, d: 2.7, kat: 2, katH: 1.0, siva: '#c29a86', cumba: '#ddd5c4', panjur: '#ddd5c4', cati: 'kirma' }); kapi(g, -0.8, 0.1, -0.13, 0.48, 0.82, null, true); basamaklar(g, -0.8, 0.35, 1.1, 2); kutle(g, 1.9, 0.1, -1.7, 1.7, 1.1, 2.0, '#d3c094', SIVALI); kirmaCati(g, 1.9, 1.2, -1.7, 2.0, 0.4, 2.3, CATI[1]); vitrin(g, 1.9, 0.12, -0.7, 1.3, 0.8, '#56705f');
    const tr = new THREE.Group(); [['#8a4a42', 0], ['#53697f', -0.72], ['#b8965a', -1.4]].forEach(([c, x], i) => { blok(tr, x, 0.13, 0, 0.58, i ? 0.24 : 0.14, 0.32, c); for (const a of [-0.17, 0.17]) for (const s of [-1, 1]) yatik(tr, x + a, 0.1, s * 0.17, 0.09, 0.04, 'z', '#94795a', 9); if (i) top(tr, x, 0.45, 0, 0.13, don(['#b98f70', '#7a5638'], i)); }); yatik(tr, 0.1, 0.36, 0, 0.12, 0.36, 'x', '#8a4a42', 10); direk(tr, 0.2, 0.44, 0, 0.045, 0.16, KOYU, 8); blok(tr, -0.18, 0.27, 0, 0.2, 0.34, 0.3, '#56705f'); g.add(koy(tr, 0.9, 0.1, 1.3, -0.25));
    const tp = IZ.torna([[0.001, 0], [0.05, 0.06], [0.24, 0.3], [0.24, 0.36], [0.05, 0.42], [0.03, 0.55], [0.001, 0.56]], 14, '#a8714f', AHSAP_O); tp.rotation.z = 0.2; g.add(koy(tp, 2.3, 0.1, 1.9)); for (const [x, y, z, c, a] of [[-2.3, 0.1, 1.5, 0, 0.2], [-1.95, 0.1, 1.7, 2, 0.7], [-2.15, 0.39, 1.58, 3, 0.4]]) kutle(g, x, y, z, 0.29, 0.29, 0.29, don(TENTE, c), null, a);
    P.agac(g, 2.8, 0.5, 0.6); P.bank(g, -0.5, 0.1, 2.4, 0); kalabalik(g, r, 5, 0, 2.4, 4, 0.6);
  }
  function tabiatMuzesi(g, r) {
    // Üniversite binası ve önünde dinozor iskeleti
    const k = '#cfc3a4', o = SIVALI, sv = '#cdc6b3', d = new THREE.Group();
    kutle(g, 0, 0.1, -1.7, 5.2, 1.9, 2.4, '#c4bda9', BETON); blok(g, 0, 2.0, -1.7, 5.4, 0.14, 2.6, BEYAZ); for (let i = 0; i <= 8; i++) blok(g, -2.55 + i * 0.6375, 0.1, -0.47, 0.12, 1.9, 0.14, sv, BETON); for (const y of [0.35, 1.2]) for (let i = 0; i < 8; i++) if (y > 1 || (i !== 3 && i !== 4)) pencere(g, -2.23 + i * 0.6375, y, -0.5, 0.4, 0.5, 0, { sade: true, cerceve: sv }); vitrin(g, 0, 0.1, -0.44, 1.2, 0.8, KOYU); tabela(g, 0, 0.98, -0.4, 1.5, '#5d6b4f');
    d.add(IZ.boru([[-1.7, 0.95, 0], [-1.0, 0.75, 0], [-0.4, 0.9, 0], [0.2, 1.05, 0], [0.75, 1.5, 0], [1.0, 1.75, 0]], 0.045, k, o));
    for (let i = 0; i < 7; i++) { const R = 0.22 + Math.sin((i / 6) * Math.PI) * 0.16, q = ag(new THREE.TorusGeometry(R, 0.018, 3, 8, Math.PI), k, o), kg = new THREE.Group(); q.rotation.z = Math.PI; kg.add(q); d.add(koy(kg, -0.45 + i * 0.13, 0.93 + i * 0.022, 0, Math.PI / 2)); }
    for (const s of [-1, 1]) for (const [a, b, r1, r2] of [[[-0.35, 0.88, 0.1], [-0.12, 0.5, 0.17], 0.045, 0.035], [[-0.12, 0.5, 0.17], [-0.38, 0.2, 0.17], 0.035, 0.025], [[-0.38, 0.2, 0.17], [-0.2, 0.0, 0.18], 0.03, 0.03], [[0.4, 1.0, 0.12], [0.58, 0.8, 0.12], 0.02, 0.015]]) d.add(P.uzuv([a[0], a[1], a[2] * s], [b[0], b[1], b[2] * s], r1, r2, k, o));
    blok(d, 1.22, 1.74, 0, 0.5, 0.13, 0.2, k, o); blok(d, 1.02, 1.8, 0, 0.24, 0.17, 0.24, k, o); blok(d, 1.18, 1.6, 0, 0.44, 0.06, 0.17, k, o).rotation.z = -0.25;
    g.add(koy(d, 0.1, 0.3, 1.35, 0.15)); kutle(g, 0, 0.1, 1.35, 3.2, 0.2, 0.9, '#a89c84', TAS); direk(g, 0.45, 0.3, 1.3, 0.02, 1.0, KOYU, 4); korkuluk(g, 0, 2.0, 3.2, 0.1, KOYU, 0, 0.25);
    P.agac(g, -2.6, 1.7, 0.7); P.agac(g, 2.7, 1.9, 0.65, YAPRAK[1]); kalabalik(g, r, 5, 0, 2.6, 4, 0.5);
  }
  function bilim(v, r) {
    const g = new THREE.Group(), id = v.id;
    zemin(g, 6.4, 6.4, '#bdb8ac', /gozlem/.test(id) ? 'cim' : undefined);
    if (/gozlemevi/.test(id)) { gozlemevi(g, r); return g; }
    if (/oyuncak/.test(id)) { oyuncakMuzesi(g, r); return g; }
    if (/tabiat/.test(id)) { tabiatMuzesi(g, r); return g; }
    if (/cocuk/.test(id)) {
      // Çocuk müzesi: kaydırılmış renkli kutular ve bahçede model roket
      kutle(g, -0.6, 0.1, -1.6, 4.4, 1.1, 2.5, '#d3cec0', SIVALI); [[-1.9, '#a8714f', 0.1], [-0.5, '#587a70', 0.28], [0.9, '#b8965a', 0]].forEach(([x, c, k]) => { kutle(g, x, 1.2, -1.5 + k, 1.3, 0.95, 2.4, c, SIVALI); vitrin(g, x, 1.38, -0.3 + k, 0.95, 0.58, BEYAZ); }); vitrin(g, -0.6, 0.12, -0.35, 3.4, 0.82, KOYU); pencereler(g, -0.6, -1.6, 4.4, 2.5, 0.4, 0.45, { yuzler: 'ya', ara: 0.9 });
      g.add(koy(IZ.torna([[0.24, 0], [0.3, 0.4], [0.3, 1.2], [0.2, 1.65], [0.08, 1.95], [0.001, 2.05]], 16, '#d3d0c6', DUZ), 2.35, 0.45, 1.1)); direk(g, 2.35, 1.45, 1.1, 0.305, 0.12, '#8a4a42', 16); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; blok(g, 2.35 + Math.cos(a) * 0.38, 0.15, 1.1 + Math.sin(a) * 0.38, 0.32, 0.6, 0.04, '#8a4a42', null, -a); } direk(g, 2.35, 0.1, 1.1, 0.6, 0.08, '#a9a598', 16, BETON);
      oyunAlani(g, -1.8, 1.7, 0.9); gezegenler(g, 0.4, 1.6);
    } else {
      // Bilim müzesi: planetaryum kubbeli yapı
      kutle(g, -0.6, 0.1, -1.4, 4.4, 1.7, 2.8, '#cbc8be', SIVALI); blok(g, -0.6, 1.8, -1.4, 4.55, 0.12, 2.95, BEYAZ); vitrin(g, -1.3, 0.12, 0.0, 2.5, 1.2, KOYU); for (let i = 0; i < 10; i++) blok(g, -2.6 + i * 0.29, 1.35, 0.12, 0.06, 0.4, 0.22, '#8d9294', DUZ); pencereler(g, -0.6, -1.4, 4.4, 2.8, 0.6, 0.6, { yuzler: 'ya', ara: 0.9 });
      direk(g, 1.6, 0.1, -0.9, 1.35, 1.25, '#5f6e7c', 22, SIVALI); direk(g, 1.6, 1.35, -0.9, 1.42, 0.1, BEYAZ, 22); kubbe(g, 1.6, 1.45, -0.9, 1.33, 1.2, '#b9bdbd', DUZ, 24); for (let i = 0; i < 4; i++) { const t = ag(new THREE.TorusGeometry(1.335, 0.015, 3, 14, Math.PI), '#8d9294', DUZ); t.scale.y = 0.905; g.add(koy(t, 1.6, 1.45, -0.9, i * Math.PI / 4)); } for (let i = 0; i < 4; i++) { const a = -0.6 + i * 0.6; pencere(g, 1.6 + Math.sin(a) * 1.34, 0.45, -0.9 + Math.cos(a) * 1.34, 0.3, 0.6, a, { sade: true }); }
      tabela(g, -1.3, 1.92, 0.0, 2.0, '#47596a'); gezegenler(g, -1.6, 1.8); P.agac(g, 2.7, 1.9, 0.65); P.bank(g, 0.5, 0.1, 2.0, 0);
    }
    P.agac(g, -2.85, 2.75, 0.45); kalabalik(g, r, 6, 0.6, 2.6, 3.4, 0.5);
    return g;
  }

  // Kapalı eğri boyunca alçak duvar
  function halkaDuvar(p, h, d, renk) {
    const k = [], N = p.length, s = 1 + d / 2, q = (A, B, C, D) => k.push(...A, ...B, ...C, ...A, ...C, ...D);
    for (let i = 0; i < N; i++) { const [a, b] = p[i], [c, e] = p[(i + 1) % N]; q([c * s, 0, e * s], [a * s, 0, b * s], [a * s, h, b * s], [c * s, h, e * s]); q([a, 0, b], [c, 0, e], [c, h, e], [a, h, b]); q([a, h, b], [c, h, e], [c * s, h, e * s], [a * s, h, b * s]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(k), 3)); geo.computeVertexNormals();
    return ag(geo, renk, DUZ);
  }
  function buzSalonu(g, r) {
    // Kesit gibi önü açık gösterilen kemer çatılı salon, pist ve patenciler
    zemin(g, 6.8, 6.4, '#b3afa6', 'beton'); kutle(g, 0, 0.1, -2.85, 6.2, 1.5, 0.3, '#b9c0c2', BETON); blok(g, 0, 0.1, -0.2, 5.9, 0.12, 4.6, '#8f9a9e', BETON);
    const p = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); p.push([Math.sign(c) * Math.sqrt(Math.abs(c)) * 2.55, Math.sign(s) * Math.sqrt(Math.abs(s)) * 1.6]); }
    g.add(koy(halkaDuvar(p, 0.26, 0.06, '#d3cfc4'), 0, 0.22, 0.4)); g.add(koy(IZ.kabarik(p.slice().reverse(), 0.04, '#cfdadd', { doku: 'cam' }), 0, 0.22, 0.4));
    for (const x of [-0.8, 0.8]) blok(g, x, 0.25, 0.4, 0.04, 0.025, 3.1, '#5c7486'); blok(g, 0, 0.25, 0.4, 0.05, 0.025, 3.15, '#8a4a42'); const o = ag(new THREE.RingGeometry(0.4, 0.44, 20), '#8a4a42', DUZ); o.rotation.x = -Math.PI / 2; g.add(koy(o, 0, 0.285, 0.4));
    tonozKabuk(g, 0, 1.55, -1.95, 6.3, 1.3, 2.0, '#a9adab', '#53697f'); for (const x of [-3.12, 3.12]) for (let i = 0; i < 3; i++) blok(g, x, 0.1, -2.88 + i * 0.93, 0.12, 1.47, 0.12, '#53697f'); for (let i = 0; i < 5; i++) { isikli(g, -2 + i, 1.5 + Math.sqrt(1 - ((i - 2) / 3.15) ** 2) * 1.05, -1.3, 0.5, 0.05, 0.14, AMPUL); g.add(koy(levha(0.8, 0.45, CAM), -2.4 + i * 1.2, 1.05, -2.69)); }
    tribun(g, r, 0, -1.75, 4.6, 3, 0, ['#53697f', '#c9c4b6'], false);
    const pat = [0, 1, 2, 3].map((i) => { const k = new THREE.Group(); P.kisi(k, 0, 0, 0, don(KISI, i)); IZ.birlestir(k); k.userData.canli = true; g.add(k); return k; });
    g.userData.guncelle = (t) => pat.forEach((k, i) => { const u = t * (0.35 + i * 0.04) + i * 1.6, R = 0.6 + (i % 3) * 0.2; k.position.set(Math.cos(u) * 2.2 * R, 0.26, 0.4 + Math.sin(u) * 1.3 * R); k.rotation.y = -u; });
    kutle(g, 2.3, 0.1, 2.75, 1.6, 0.9, 0.7, '#c9c4b8', BETON); vitrin(g, 2.3, 0.15, 3.1, 1.2, 0.65, KOYU); tabela(g, 2.3, 1.0, 3.0, 1.4, '#53697f'); P.agac(g, -2.9, 2.8, 0.5); kalabalik(g, r, 3, -0.6, 2.75, 3, 0.3);
  }
  // Macera parkı: ahşap kuleler arasında halat köprüler ve teleferik hattı
  function oyun(v, r) {
    const g = new THREE.Group(), n = sira(v);
    if (/buz/.test(v.id)) { buzSalonu(g, r); return g; }
    const halat = '#b5a582', kabuk = { doku: 'kabuk' }, K = n ? [[-2.2, -1.8, 1.7], [0.2, -2.3, 2.1], [2.2, -0.7, 1.5], [0.9, 1.6, 1.8], [-1.8, 1.0, 1.4]] : [[-2.3, -1.4, 1.5], [-0.2, -2.2, 1.9], [2.0, -1.8, 1.6], [1.9, 1.0, 1.9], [-1.0, 1.3, 1.6]];
    zemin(g, 6.8, 6.8, n ? '#808a5a' : '#8a8f62', 'cim'); direk(g, 0, 0.09, 0.0, 2.6, 0.03, '#94805e', 20, { doku: 'cim' });
    K.forEach(([x, z, h], i) => {
      for (const a of [-0.36, 0.36]) for (const b of [-0.36, 0.36]) direk(g, x + a, 0.1, z + b, 0.06, h + 0.55, '#74593f', 6, kabuk);
      blok(g, x, h, z, 0.95, 0.07, 0.95, '#94795a', AHSAP_O); for (const [a, b, c, d] of [[0, -0.4, 0.8, 0.03], [0, 0.4, 0.8, 0.03], [-0.4, 0, 0.03, 0.8], [0.4, 0, 0.03, 0.8]]) blok(g, x + a, h + 0.36, z + b, c, 0.03, d, halat);
      if (i % 2) insan(g, x, z, r, h + 0.07); else kirmaCati(g, x, h + 0.65, z, 1.15, 0.45, 1.15, don(['#6f7a5e', '#8a5f48'], n));
      const [x2, z2, h2] = K[(i + 1) % 5], L = Math.hypot(x2 - x, z2 - z), ux = (x2 - x) / L, uz = (z2 - z) / L, A = [x + ux * 0.48, z + uz * 0.48], B = [x2 - ux * 0.48, z2 - uz * 0.48];
      if (i === 4) { tel(g, [A[0], h + 0.9, A[1]], [B[0], h2 + 0.55, B[1]], 0.1); const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, my = (h + h2) / 2; blok(g, mx, my + 0.4, mz, 0.02, 0.24, 0.02, KOYU); insan(g, mx, mz, r, my - 0.1); return; }
      for (const s of [-1, 1]) { const ox = -uz * 0.2 * s, oz = ux * 0.2 * s; tel(g, [A[0] + ox, h + 0.42, A[1] + oz], [B[0] + ox, h2 + 0.42, B[1] + oz], 0.16, halat); }
      const m = Math.round(L * 3.4); for (let k = 1; k < m; k++) { const t = k / m; blok(g, A[0] + (B[0] - A[0]) * t, h + (h2 - h) * t - Math.sin(t * Math.PI) * 0.2 + 0.05, A[1] + (B[1] - A[1]) * t, 0.13, 0.03, 0.42, '#94795a', AHSAP_O, Math.atan2(-uz, ux)); }
    });
    // Tırmanma ağı ve tırmanma duvarı
    const [ax, az, ah] = K[0]; for (let i = 0; i < 5; i++) blok(g, ax - 0.35 + i * 0.17, 0.1, az + 0.85, 0.018, ah + 0.02, 0.018, halat).rotation.x = -0.22; for (let i = 0; i < 7; i++) blok(g, ax, 0.25 + i * 0.2, az + 0.82 - i * 0.045, 0.75, 0.018, 0.018, halat);
    const dx = n ? -0.2 : 2.7, dz = n ? 0 : -0.4, da = n ? 0.4 : 1.2; kutle(g, dx, 0.1, dz, 0.9, 1.6, 0.28, '#b0a68e', BETON, da); for (let i = 0; i < 12; i++) { const t = (r() - 0.5) * 0.75; top(g, dx + Math.cos(da) * t + Math.sin(da) * 0.15, 0.3 + i * 0.11, dz - Math.sin(da) * t + Math.cos(da) * 0.15, 0.04, don(TENTE, i)); }
    blok(g, -2.3, 0.1, 2.75, 1.1, 0.8, 0.7, '#8a7152', AHSAP_O); vitrin(g, -2.3, 0.3, 3.1, 0.8, 0.45, KOYU_AHSAP); kirmaCati(g, -2.3, 0.9, 2.75, 1.4, 0.35, 1.0, '#6f7a5e'); tabela(g, -2.3, 0.72, 3.13, 0.9, '#5f7464');
    for (const [x, z, s] of [[-3.0, -2.9, 0.9], [2.9, -2.9, 0.85], [3.0, 2.6, 0.8], [0.6, 2.9, 0.55], [-3.1, 0.0, 0.6]]) if (n) P.agac(g, x, z, s, YAPRAK[1]); else P.cam(g, x, z, s); kalabalik(g, r, 4, 0.8, 2.7, 2.6, 0.4);
    return g;
  }

  // Akvaryum: dalgalı saçak, dev tank camı, açık havuzda yunus
  function hayvan(v, r) {
    const g = new THREE.Group(), s = new THREE.Shape(), N = 20;
    zemin(g, 6.4, 6.4, '#b5b2a9');
    kutle(g, 0, 0.1, -1.7, 5.4, 1.5, 2.5, '#c9ccc8', SIVALI);
    s.moveTo(-2.9, 0); s.lineTo(2.9, 0); for (let i = N; i >= 0; i--) s.lineTo(-2.9 + (i / N) * 5.8, 0.4 + Math.sin((i / N) * Math.PI * 3) * 0.2); s.closePath(); const q = new THREE.ExtrudeGeometry(s, { depth: 3.0, bevelEnabled: false }); q.translate(0, 0, -1.5); g.add(koy(ag(q, '#6b8590', DUZ), 0, 1.6, -1.55));
    // Tank camı ve içindeki balıklar
    blok(g, -0.9, 0.15, -0.42, 3.2, 1.2, 0.14, KOYU); isikli(g, -0.9, 0.25, -0.38, 3.0, 1.0, 0.1, NEON[1]); blok(g, -0.9, 0.28, -0.35, 2.9, 0.94, 0.1, '#3f6f82', { doku: 'cam' }); for (let i = 0; i < 8; i++) balikFigur(g, -2.1 + (i % 4) * 0.75 + (i > 3 ? 0.3 : 0), 0.5 + (i > 3 ? 0.42 : 0) + r() * 0.12, -0.28, 0.28 + (i % 3) * 0.08, don(['#b8965a', '#a8714f', '#c9c4b6', '#8fa0a8'], i), i % 2 ? Math.PI : 0); for (let i = 0; i < 6; i++) blok(g, -2.2 + i * 0.5, 0.28, -0.29, 0.05, 0.16 + r() * 0.2, 0.03, i % 2 ? '#6d8450' : '#a8715f');
    camCephe(g, 1.7, 0.1, -0.2, 1.5, 1.1, 0.6, 3, 2); blok(g, 1.7, 1.2, 0.05, 1.8, 0.08, 1.1, '#6b8590'); tabela(g, 1.7, 1.28, 0.5, 1.5, '#47596a'); pencereler(g, 0, -1.7, 5.4, 2.5, 0.6, 0.4, { yuzler: 'ya', ara: 1.1, malzeme: VITRIN });
    g.add(koy(IZ.torna([[1.45, 0], [1.45, 0.36], [1.3, 0.38], [1.3, 0.1], [0.001, 0.1]], 24, '#c4c0b4', SIVALI), -0.9, 0.1, 1.6)); direk(g, -0.9, 0.2, 1.6, 1.3, 0.2, SU, 24, { doku: 'cam' }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; blok(g, -0.9 + Math.cos(a) * 1.38, 0.48, 1.6 + Math.sin(a) * 1.38, 0.03, 0.26, 0.03, '#a4a8a9'); }
    const y = new THREE.Group(), gv = IZ.kure(0.2, '#6f7d86', DUZ), ka = IZ.kure(0.17, '#c3c8c8', DUZ), yz = IZ.koni(0.09, 0.2, 4, '#5f6d76', DUZ); gv.scale.set(2.1, 0.85, 0.85); ka.scale.set(2.0, 0.7, 0.75); yz.scale.z = 0.3; yz.rotation.z = 0.5; y.add(gv, koy(ka, 0.02, -0.045, 0), koy(yz, -0.02, 0.13, 0)); blok(y, 0.45, -0.06, 0, 0.2, 0.06, 0.09, '#6f7d86'); blok(y, -0.5, -0.02, 0, 0.16, 0.03, 0.34, '#5f6d76').rotation.z = 0.2; IZ.birlestir(y); y.userData.canli = true; g.add(y);
    g.userData.guncelle = (t) => { const u = t * 0.8, z = Math.sin(t * 1.6); y.position.set(-0.9 + Math.cos(u) * 0.75, 0.38 + Math.max(-0.12, z * 0.5), 1.6 + Math.sin(u) * 0.75); y.rotation.set(0, -u - Math.PI / 2, z > -0.24 ? Math.cos(t * 1.6) * 0.7 : 0, 'YXZ'); };
    P.palmiye(g, 2.7, 0.1, 2.5, 0.9); P.palmiye(g, 2.95, 0.1, 0.9, 0.75); P.bank(g, 1.5, 0.1, 2.4, 0); kalabalik(g, r, 4, 1.4, 1.5, 1.2, 1.0); kalabalik(g, r, 3, -1.4, 0.0, 1.8, 0.1);
    return g;
  }

  // ---------- Tür tablosu ----------
  const TURLER = {
    restoran, meyhane, balik, kahvalti, kafe, pastane, sokak, gece, pazar, carsi, avm, outlet, stadyum, salon, sahne, sinema, spor,
    lunapark, marina, muze, galeri, 'kultur-merkezi': kilise, cami, kilise, sinagog, kosk, antik, han, park, orman, bahce, sahil, bilim, oyun, hayvan
  };

  IZ.mekanModeli = function (veri) {
    const r = tohum(veri.id), ozel = OZEL[veri.id], g = ozel ? new THREE.Group() : (TURLER[veri.tur] || galeri)(veri, r);
    if (ozel) ozel(g, r);
    // Gölge ayarı birleştirme grubunu böler: ışıklılar düşürmez, kalanların hepsi düşürür
    g.traverse((o) => { if (o.isMesh) o.castShadow = !(o.material.emissive && o.material.emissive.getHex()); });
    return g;
  };
  IZ.mekanTuruVar = (tur) => !!TURLER[tur];
})();
