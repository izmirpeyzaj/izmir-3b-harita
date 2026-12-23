// Simge yapıların modelleri (merkez). Her fonksiyon bir THREE.Group döndürür.
// Yerel eksenler: -z kuzey (deniz tarafı), +z güney, -x batı.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  const koy = IZ.koy;
  const { lamba, guvercin, selvi, semsiye, kisi, palmiye, cicekTarhi, bank, agac, cam, bayrak, golgesiz } = IZ.parca;
  const P = Math.PI;
  const ISIK = { isik: '#ffd27a', doku: 'cam' }, CAM = '#3a4a55';
  const ALTIN = '#c2a04a', KURSUN = '#87908f', MERMER = '#e6dfd0', KIREMIT = '#a9674f', MAHYA = '#b57b62', TUGLA = '#b58a76', AHSAP = '#634a37';
  const TUNC = { metal: 0.45, puruz: 0.5 };

  // ---------- Yapı taşları ----------
  function ag(geo, renk, o) {
    const m = new THREE.Mesh(geo, IZ.mat(renk, o));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function sacici(tohum) {
    let s = tohum;
    return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  }

  // Kemer açıklığının sınırı: sol alttan sağ alta. tip: yuvarlak, nal (at nalı), uclu (üç dilimli), sivri, basik, duz
  function egri(w, h, tip, n) {
    n = n || 8;
    const p = [[-w / 2, 0]];
    const ekle = (x, y) => {
      const s = p[p.length - 1];
      if (Math.abs(s[0] - x) + Math.abs(s[1] - y) > 1e-4) p.push([x, y]);
    };
    const yay = (cx, cy, r, a0, a1, adet) => {
      for (let i = 0; i <= adet; i++) {
        const a = a0 + ((a1 - a0) * i) / adet;
        ekle(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
    };
    if (tip === 'duz') { ekle(-w / 2, h); ekle(w / 2, h); }
    else if (tip === 'nal') { const r = w * 0.5774; yay(0, h - r, r, P + P / 6, -P / 6, n); }
    else if (tip === 'uclu') {
      const y = h - w * 0.67, d = P / 180;
      yay(-w * 0.24, y, w * 0.26, P, 80 * d, 4);
      yay(0, y + w * 0.42, w * 0.25, 215 * d, -35 * d, 8);
      yay(w * 0.24, y, w * 0.26, 100 * d, 0, 4);
    } else if (tip === 'sivri') {
      const r = w * 0.7, c = w * 0.2, a = Math.acos(c / r), y = h - Math.sqrt(r * r - c * c), m = Math.ceil(n / 2);
      yay(c, y, r, P, P - a, m);
      yay(-c, y, r, a, 0, m);
    } else if (tip === 'basik') {
      const k = w * 0.2, r = (w * w / 4 + k * k) / (2 * k), a = Math.asin(w / 2 / r);
      yay(0, h - r, r, P / 2 + a, P / 2 - a, n);
    } else yay(0, h - w / 2, w / 2, P, 0, n);
    ekle(w / 2, 0);
    return p;
  }

  function sekil(noktalar) {
    return new THREE.Shape(noktalar.map((q) => new THREE.Vector2(q[0], q[1])));
  }

  function cikar(s, d) {
    return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  }

  // Birden çok açıklıklı duvar (yüzü +z, kalınlığın ortası z=0). Açıklık: { x, y, w, h, t, n }
  // Arkası görünmeyen duvarda (arkasiz) arka yüz çizilmez.
  function duvar(w, h, d, acikliklar, renk, o, arkasiz) {
    const dis = [[-w / 2, 0]], ic = [];
    acikliklar.slice().sort((a, b) => a.x - b.x).forEach((q) => {
      const c = egri(q.w, q.h, q.t, q.n).map((e) => [e[0] + (q.x || 0), e[1] + (q.y || 0)]);
      if (q.y) ic.push(c); else dis.push(...c);
    });
    dis.push([w / 2, 0], [w / 2, h], [-w / 2, h]);
    const s = sekil(dis);
    ic.forEach((c) => s.holes.push(sekil(c)));
    let geo = cikar(s, d);
    if (arkasiz) {
      const p = geo.attributes.position.array, k = [];
      for (let i = 0; i < p.length; i += 9) if (p[i + 2] + p[i + 5] + p[i + 8] > 1e-6) for (let j = 0; j < 9; j++) k.push(p[i + j]);
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(k, 3));
      geo.computeVertexNormals();
    }
    return ag(geo.translate(0, 0, -d / 2), renk, o);
  }

  // Açıklığı dolduran ince yüzey (cam, kapı)
  function dolgu(w, h, tip, renk, o, n) {
    const m = ag(new THREE.ShapeGeometry(sekil(egri(w, h, tip, n))), renk, o);
    m.castShadow = false;
    return m;
  }

  // İki eğri arasındaki kabartma şerit: yalnız görünen yüzler (ön ve dış; ic verilirse iç)
  function serit(a, b, d, bas, adim, renk, o, ic) {
    const l = [], v = (q, z) => [q[0], q[1], z];
    for (let i = bas; i < Math.min(a.length, b.length) - 1; i += adim) {
      l.push([v(a[i], d), v(b[i], d), v(b[i + 1], d), v(a[i + 1], d)], [v(a[i], 0), v(a[i], d), v(a[i + 1], d), v(a[i + 1], 0)]);
      if (ic) l.push([v(b[i], d), v(b[i], 0), v(b[i + 1], 0), v(b[i + 1], d)]);
    }
    return dortgenler(l, renk, o);
  }

  // Kemer silmesi: açıklığın çevresini k genişliğinde sarar
  function silme(w, h, tip, k, d, renk, o, n) {
    return serit(egri(w + 2 * k, h + k, tip, n), egri(w, h, tip, n), d, 0, 1, renk, o, k > 0.08);
  }

  // Almaşık taşlı kemer: kilit taşları iki renkte sıralanır
  function almasik(g, x, y, z, w, h, tip, k, d, r1, r2, n) {
    const a = egri(w + 2 * k, h + k, tip, n), b = egri(w, h, tip, n);
    g.add(koy(serit(a, b, d, 1, 2, r1, null, true), x, y, z), koy(serit(a, b, d, 0, 2, r2, null, true), x, y, z));
  }

  // Duvar + açıklıkların içi. Açıklık ek alanları: ic ('cam' | 'kapi' | 'bos'), s (silme rengi), sk (silme genişliği), kayit (doğrama rengi)
  function cephe(g, w, h, kalin, acikliklar, renk, o) {
    g.add(duvar(w, h, kalin, acikliklar, renk, o, !acikliklar.some((q) => q.ic === 'bos')));
    acikliklar.forEach((q) => {
      const x = q.x || 0, y = q.y || 0;
      if (q.ic !== 'bos') {
        const kapi = q.ic === 'kapi';
        g.add(koy(dolgu(q.w * (q.t === 'nal' ? 1.17 : 1.02), q.h * 1.01, q.t === 'nal' ? 'yuvarlak' : q.t, kapi ? '#5a3b2a' : (q.renk || CAM), kapi ? { doku: 'ahsap' } : ISIK, q.n), x, y, -kalin * 0.15));
      }
      if (q.s) g.add(koy(silme(q.w, q.h, q.t, q.sk || 0.06, 0.05, q.s, null, q.n), x, y, kalin / 2 - 0.012));
      if (q.s && y) g.add(koy(IZ.kutu(q.w + 0.2, 0.05, 0.1, q.s), x, y - 0.05, kalin / 2 + 0.03));
      if (q.kayit) {
        g.add(koy(golgesiz(IZ.kutu(0.03, q.h * 0.98, 0.03, q.kayit)), x, y, -kalin * 0.05));
        g.add(koy(golgesiz(IZ.kutu(q.w, 0.03, 0.03, q.kayit)), x, y + q.h * 0.55, -kalin * 0.05));
      }
    });
  }

  // Dört cepheli gövde. yon: { k, g, d, b } açıklık listeleri (kuzey -z, güney +z, doğu +x, batı -x)
  function bina(w, h, d, kalin, yon, renk, o) {
    const b = new THREE.Group();
    [['g', w, d, 0], ['d', d - 2 * kalin, w, P / 2], ['k', w, d, P], ['b', d - 2 * kalin, w, -P / 2]].forEach(([ad, en, derin, ry]) => {
      const y = new THREE.Group(), p = new THREE.Group();
      cephe(p, en, h, kalin, yon[ad] || [], renk, o);
      y.add(koy(p, 0, 0, derin / 2 - kalin / 2));
      y.rotation.y = ry;
      b.add(y);
    });
    return b;
  }

  // Eşit aralıklı açıklık dizisi
  function dizi(adet, ara, ozellik) {
    const l = [];
    for (let i = 0; i < adet; i++) l.push(Object.assign({}, ozellik, { x: (i - (adet - 1) / 2) * ara + (ozellik.x || 0) }));
    return l;
  }

  // Merkez çevresinde n yüz; her yüzün önü yerel +z
  function yuzler(g, n, faz, fn) {
    for (let i = 0; i < n; i++) {
      const p = new THREE.Group();
      fn(p, i);
      p.rotation.y = (i * 2 * P) / n + faz;
      g.add(p);
    }
  }

  // Yüzü ana yönlere bakan sekizgen (r: köşe yarıçapı)
  function sekizgen(rUst, rAlt, h, renk, o) {
    const m = IZ.silindir(rUst, rAlt, h, 8, renk, o);
    m.rotation.y = P / 8;
    return m;
  }

  function sutun(r, h, renk, kenar, o) {
    const b = Math.min(r * 1.6, h * 0.14);
    return IZ.torna([[r * 1.7, 0], [r * 1.6, b * 0.5], [r, b * 1.1], [r * 0.9, h - b * 1.4], [r * 1.75, h - b * 0.35], [r * 1.75, h]], kenar || 6, renk, o);
  }

  // Mukarnas: dışa taşan sıralar halinde sarkıtlar. kenar 0 ise daire boyunca
  function mukarnas(g, x, y, z, kenar, rIc, rDis, h, sira, adet, renk, renk2) {
    for (let j = 0; j < sira; j++) {
      const r = rIc + ((rDis - rIc) * (j + 0.55)) / sira, sh = h / sira, y0 = y + j * sh;
      const t = IZ.silindir(r + 0.035, r - 0.02, sh * 0.35, kenar || 14, j % 2 ? renk : renk2);
      g.add(koy(t, x, y0 + sh * 0.65, z, kenar ? P / kenar : 0));
      const n = kenar ? kenar * adet : adet, rk = Math.min(0.09, (2 * P * r) / n * 0.62);
      for (let i = 0; i < n; i++) {
        let px, pz;
        if (kenar) {
          const k = Math.floor(i / adet), u = ((i % adet) + (j % 2 ? 0.5 : 0.25) + 0.12) / adet - 0.5, a = (k * 2 * P) / kenar, ap = r * Math.cos(P / kenar) - 0.01, s = 2 * r * Math.sin(P / kenar) * u;
          px = Math.sin(a) * ap + Math.cos(a) * s;
          pz = Math.cos(a) * ap - Math.sin(a) * s;
        } else {
          const a = ((i + (j % 2) * 0.5) * 2 * P) / n;
          px = Math.sin(a) * r; pz = Math.cos(a) * r;
        }
        const c = ag(new THREE.CylinderGeometry(rk, 0, sh * 0.8, 4, 1, true), renk2);
        g.add(koy(golgesiz(c), x + px, y0 + sh * 0.3, z + pz, Math.atan2(px, pz)));
      }
    }
  }

  // Çokgen boyunca taş korkuluk
  function korkuluk(g, y, n, r, h, renk, adet) {
    const ap = r * Math.cos(P / n), s = 2 * r * Math.sin(P / n);
    yuzler(g, n, 0, (p) => {
      p.add(koy(IZ.kutu(s, 0.05, 0.1, renk), 0, y, ap));
      p.add(koy(IZ.kutu(s, 0.06, 0.12, renk), 0, y + h - 0.06, ap));
      for (let i = 0; i < adet; i++) p.add(koy(IZ.kutu(0.05, h - 0.1, 0.05, renk), ((i + 0.5) / adet - 0.5) * (s - 0.1), y + 0.05, ap));
      p.add(koy(IZ.kutu(0.12, h + 0.06, 0.12, renk), s / 2, y, ap, P / n));
      p.add(koy(dis(0.075, 0.12, renk), s / 2, y + h + 0.06, ap));
    });
  }

  const YARIM = [[1, 0], [0.985, 0.17], [0.92, 0.39], [0.81, 0.59], [0.64, 0.77], [0.42, 0.91], [0.2, 0.98], [0, 1]];
  const SOGAN = [[0.88, 0], [0.99, 0.16], [1.03, 0.36], [0.97, 0.6], [0.8, 0.84], [0.54, 1.05], [0.28, 1.22], [0.1, 1.36], [0, 1.46]];

  function kubbe(r, basiklik, kenar, renk, o) {
    return IZ.torna(YARIM.map((q) => [q[0] * r, q[1] * r * basiklik]), kenar, renk, o || { doku: 'kursun' });
  }

  // Dilimli dönel yüzey: yivli sütun, dilimli kubbe
  function dilimli(profil, dilim, derinlik, renk, o) {
    const geo = new THREE.LatheGeometry(profil.map((q) => new THREE.Vector2(q[0], q[1])), dilim * 2);
    const k = geo.attributes.position, m = profil.length;
    for (let i = 0; i < k.count; i++) if (Math.floor(i / m) % 2) k.setXYZ(i, k.getX(i) * (1 - derinlik), k.getY(i), k.getZ(i) * (1 - derinlik));
    geo.computeVertexNormals();
    return ag(geo, renk, o);
  }

  function alem(g, x, y, z, s) {
    g.add(koy(IZ.torna([[0.07, 0], [0.03, 0.08], [0.1, 0.16], [0.1, 0.22], [0.025, 0.3], [0.065, 0.36], [0.065, 0.4], [0.018, 0.47], [0.018, 0.56]].map((q) => [q[0] * s, q[1] * s]), 5, ALTIN, { metal: 0.6, puruz: 0.35 }), x, y, z));
    const h = ag(new THREE.TorusGeometry(0.11 * s, 0.026 * s, 3, 8, P * 1.5), ALTIN, { metal: 0.6, puruz: 0.35 });
    h.rotation.z = P * 0.75;
    g.add(koy(h, x, y + 0.66 * s, z));
  }

  // Osmanlı minaresi: kürsü, pabuç, yivli gövde, mukarnaslı şerefe, petek, kurşun külah. h: şerefe altına kadar
  function minare(g, x, y, z, r, h, kursu, renk, koyu) {
    g.add(koy(IZ.pahli(r * 3, kursu, r * 3, 0.05, renk, { doku: 'tas' }), x, y, z));
    g.add(koy(IZ.kutu(r * 3.25, 0.1, r * 3.25, koyu), x, y + kursu, z));
    const y1 = y + kursu + 0.1;
    g.add(koy(sekizgen(r * 1.12, r * 1.6, 0.55, renk), x, y1, z));
    g.add(koy(IZ.torna([[r * 1.2, 0], [r * 1.2, 0.09], [r * 1.05, 0.12]], 14, koyu), x, y1 + 0.55, z));
    const y2 = y1 + 0.65, gh = y + h - y2;
    g.add(koy(dilimli([[r, 0], [r * 0.86, gh]], 10, 0.07, renk), x, y2, z));
    g.add(koy(IZ.torna([[r * 1.02, 0], [r * 1.02, 0.09]], 14, koyu), x, y2 + gh * 0.93, z));
    mukarnas(g, x, y + h, z, 0, r * 0.95, r * 1.75, 0.42, 3, 12, renk, koyu);
    const y3 = y + h + 0.42;
    g.add(koy(IZ.silindir(r * 1.95, r * 1.9, 0.08, 14, renk), x, y3, z));
    yuzler(g, 0, 0, () => {});
    const sr = new THREE.Group();
    yuzler(sr, 12, 0, (p) => {
      const en = r * 1.85 * 2 * Math.sin(P / 12);
      p.add(koy(duvar(en, 0.34, 0.04, [{ x: 0, y: 0.08, w: en * 0.45, h: 0.18, t: 'yuvarlak', n: 4 }], MERMER), 0, 0, r * 1.8));
      p.add(koy(IZ.kutu(en + 0.03, 0.05, 0.08, MERMER), 0, 0.33, r * 1.8));
    });
    g.add(koy(sr, x, y3 + 0.08, z));
    g.add(koy(IZ.silindir(r * 0.74, r * 0.78, 1.25, 12, renk), x, y3 + 0.08, z));
    g.add(koy(dolgu(r * 0.7, 0.62, 'yuvarlak', '#3a2a1e', null, 6), x, y3 + 0.1, z + r * 0.8));
    g.add(koy(IZ.torna([[r * 0.8, 0], [r * 1.02, 0.08], [r * 1.02, 0.15], [r * 0.78, 0.3], [r * 0.4, 0.95], [r * 0.12, 1.45], [0, 1.52]], 14, KURSUN, { doku: 'kursun' }), x, y3 + 1.33, z));
    alem(g, x, y3 + 2.78, z, 0.95);
    return y3;
  }

  // Yol boyunca elips kesitli yumuşak gövde: [x, y, z, rx, ry]
  function loft(halka, kenar, renk, o) {
    const konum = [], dizin = [], V = THREE.Vector3, n = halka.length;
    const c = halka.map((q) => new V(q[0], q[1], q[2]));
    halka.forEach((q, i) => {
      const t = c[Math.min(n - 1, i + 1)].clone().sub(c[Math.max(0, i - 1)]).normalize();
      const s = Math.abs(t.x) > 0.95 ? new V(0, 0, 1) : new V(1, 0, 0);
      s.addScaledVector(t, -s.dot(t)).normalize();
      const u = t.clone().cross(s);
      for (let j = 0; j < kenar; j++) {
        const a = (j / kenar) * 2 * P, v = c[i].clone().addScaledVector(s, Math.cos(a) * q[3]).addScaledVector(u, Math.sin(a) * q[4]);
        konum.push(v.x, v.y, v.z);
      }
    });
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < kenar; j++) {
      const a = i * kenar + j, b = i * kenar + (j + 1) % kenar;
      dizin.push(a, b, a + kenar, b, b + kenar, a + kenar);
    }
    const son = n * kenar;
    konum.push(c[0].x, c[0].y, c[0].z, c[n - 1].x, c[n - 1].y, c[n - 1].z);
    for (let j = 0; j < kenar; j++) {
      const k = (j + 1) % kenar;
      dizin.push(son, k, j, son + 1, (n - 1) * kenar + j, (n - 1) * kenar + k);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
    geo.setIndex(dizin);
    geo.computeVertexNormals();
    return ag(geo, renk, o);
  }

  // Köşeli yüzey: dörtgen listesinden düz gölgeli ağ
  function dortgenler(liste, renk, o) {
    const k = [];
    liste.forEach((q) => { for (const i of q.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) k.push(q[i][0], q[i][1], q[i][2]); });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(k, 3));
    geo.computeVertexNormals();
    return ag(geo, renk, o);
  }

  // Tabansız küçük sivri diş (mazgal, palmet)
  function dis(r, h, renk) {
    return golgesiz(ag(new THREE.CylinderGeometry(0, r, h, 4, 1, true).translate(0, h / 2, 0), renk));
  }

  // Alanı sıfır olan ve dışbükey dolu kütlelerin içinde kalan, hiç görünmeyen üçgenleri atar. katilar: (v) => içeride mi
  function ayikla(g, katilar) {
    g.updateMatrixWorld(true);
    const v = [0, 1, 2].map(() => new THREE.Vector3()), u = new THREE.Vector3(), w = new THREE.Vector3();
    g.traverse((m) => {
      if (!m.isMesh || m.userData.canli) return;
      const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = geo.attributes.position, n = geo.attributes.normal, kp = [], kn = [];
      for (let i = 0; i < p.count; i += 3) {
        v.forEach((q, j) => q.fromBufferAttribute(p, i + j).applyMatrix4(m.matrixWorld));
        if (u.subVectors(v[1], v[0]).cross(w.subVectors(v[2], v[0])).lengthSq() < 1e-14 || katilar.some((k) => v.every(k))) continue;
        for (let j = i; j < i + 3; j++) { kp.push(p.getX(j), p.getY(j), p.getZ(j)); kn.push(n.getX(j), n.getY(j), n.getZ(j)); }
      }
      if (kp.length === p.count * 3) return;
      const y = new THREE.BufferGeometry();
      y.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3));
      y.setAttribute('normal', new THREE.Float32BufferAttribute(kn, 3));
      m.geometry = y;
    });
  }
  const PAY = 0.004;
  const kutuIci = (x, y, z, w, h, d) => (v) => Math.abs(v.x - x) < w / 2 - PAY && v.y > y - PAY && v.y < y + h + PAY && Math.abs(v.z - z) < d / 2 - PAY;
  const sekizgenIci = (r, y0, y1) => (v) => {
    const a = Math.abs(v.x), b = Math.abs(v.z), ap = r * Math.cos(P / 8) - PAY;
    return v.y > y0 - PAY && v.y < y1 + PAY && a < ap && b < ap && (a + b) * Math.SQRT1_2 < ap;
  };

  // İnce çelik/ahşap çubuk
  function cubuk(a, b, r, renk, o) {
    const u = new THREE.Vector3(a[0], a[1], a[2]), v = new THREE.Vector3(b[0], b[1], b[2]), yon = v.clone().sub(u);
    const m = ag(new THREE.BoxGeometry(r * 2, r * 2, yon.length()), renk, o);
    m.position.copy(u).add(v).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), yon.normalize());
    return m;
  }

  // Geniş saçaklı kırma çatı: mahya uzun kenar boyunca
  function kirmaCati(w, h, d, renk, sacak) {
    const g = new THREE.Group(), x = w / 2, z = d / 2, f = Math.max(0, x - z), e = Math.max(0, z - x), y = 0.09;
    g.add(IZ.kutu(w - 0.04, 0.08, d - 0.04, sacak || '#e8dcc0'));
    g.add(dortgenler([
      [[-x, y, z], [x, y, z], [f, h, e], [-f, h, e]], [[x, y, -z], [-x, y, -z], [-f, h, -e], [f, h, -e]],
      [[x, y, z], [x, y, -z], [f, h, -e], [f, h, e]], [[-x, y, -z], [-x, y, z], [-f, h, e], [-f, h, -e]]
    ], renk, { doku: 'kiremit' }));
    if (f > 0.05) g.add(koy(IZ.kutu(2 * f, 0.07, 0.1, MAHYA), 0, h - 0.03, 0));
    if (e > 0.05) g.add(koy(IZ.kutu(0.1, 0.07, 2 * e, MAHYA), 0, h - 0.03, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(cubuk([sx * x, y, sz * z], [sx * f, h, sz * e], 0.035, MAHYA));
    return g;
  }

  // Beşik çatı (mahya z boyunca), saçaklı ve mahya kiremitli
  function besik(w, h, d, renk, o) {
    const g = new THREE.Group();
    g.add(IZ.besikCati(w, h, d, renk, o || { doku: 'kiremit' }));
    g.add(koy(IZ.kutu(0.12, 0.08, d + 0.04, MAHYA), 0, h - 0.04, 0));
    return g;
  }

  // Cumbalı İzmir evi (yüzü -z): gömme pencereler, demir konsollu cumba, panjurlar, oluk
  function cumbaliEv(w, h, d, renk, pancur) {
    const g = new THREE.Group(), soz = '#ddd3bf', p = new THREE.Group(), y = new THREE.Group();
    g.add(koy(IZ.kutu(w, h, d - 0.12, renk, { doku: 'siva' }), 0, 0, 0.06));
    g.add(IZ.kutu(w + 0.05, 0.2, d + 0.05, '#b5a88c', { doku: 'tas' }));
    p.rotation.y = P;
    cephe(y, w, h, 0.12, [
      { x: -w * 0.27, y: 0, w: w * 0.22, h: h * 0.36, t: 'yuvarlak', ic: 'kapi', s: soz, sk: 0.05, n: 6 },
      { x: w * 0.04, y: h * 0.13, w: w * 0.18, h: h * 0.22, t: 'basik', s: soz, sk: 0.04, n: 4 },
      { x: w * 0.32, y: h * 0.13, w: w * 0.18, h: h * 0.22, t: 'basik', s: soz, sk: 0.04, n: 4 },
      { x: -w * 0.32, y: h * 0.58, w: w * 0.17, h: h * 0.25, t: 'basik', s: soz, sk: 0.04, kayit: soz, n: 4 }
    ], renk, { doku: 'siva' });
    p.add(koy(y, 0, 0, d / 2 - 0.06));
    p.add(koy(IZ.kutu(w + 0.05, 0.05, 0.1, soz), 0, h * 0.48, d / 2 + 0.01));
    p.add(koy(IZ.kutu(w * 0.3, 0.07, 0.16, '#b5a88c'), -w * 0.27, 0, d / 2 + 0.08));
    for (const s of [-1, 1]) p.add(koy(golgesiz(IZ.kutu(w * 0.07, h * 0.25, 0.03, pancur)), -w * 0.32 + s * w * 0.14, h * 0.58, d / 2 + 0.02));
    // Cumba
    const cw = w * 0.5, ch = h * 0.38, cy = h * 0.52, cx = w * 0.19, cz = d / 2 + 0.15;
    p.add(koy(IZ.kutu(cw, ch, 0.3, pancur, { doku: 'ahsap' }), cx, cy, cz));
    p.add(koy(golgesiz(IZ.kutu(cw * 0.9, ch * 0.5, 0.33, CAM, ISIK)), cx, cy + ch * 0.36, cz));
    for (const t of [-0.47, -0.16, 0.16, 0.47]) p.add(koy(golgesiz(IZ.kutu(0.05, ch * 0.6, 0.37, soz)), cx + t * cw, cy + ch * 0.32, cz));
    p.add(koy(golgesiz(IZ.kutu(cw, 0.03, 0.36, soz)), cx, cy + ch * 0.62, cz));
    p.add(koy(IZ.kutu(cw + 0.1, 0.05, 0.42, soz), cx, cy + ch, cz));
    p.add(koy(IZ.kutu(cw + 0.06, 0.04, 0.36, soz), cx, cy - 0.02, cz));
    for (const t of [-0.4, 0.4]) p.add(cubuk([cx + t * cw, cy - 0.24, d / 2], [cx + t * cw, cy, d / 2 + 0.26], 0.018, '#3b4046'));
    // Yağmur oluğu
    p.add(koy(golgesiz(IZ.kutu(0.04, h, 0.04, '#8b8f90')), -w / 2 + 0.04, 0, d / 2 + 0.03));
    g.add(p);
    // Yan cephe pencereleri
    for (const s of [-1, 1]) for (const yy of [0.14, 0.6]) {
      g.add(koy(golgesiz(IZ.kutu(0.05, h * 0.27, d * 0.24, soz)), s * w / 2, h * yy, 0.05));
      g.add(koy(dolgu(d * 0.18, h * 0.23, 'duz', CAM, ISIK), s * (w / 2 + 0.03), h * (yy + 0.02), 0.05, (s * P) / 2));
    }
    for (const x of [-0.24, 0.24]) for (const yy of [0.14, 0.6]) {
      g.add(koy(golgesiz(IZ.kutu(w * 0.24, h * 0.27, 0.05, soz)), x * w, h * yy, d / 2));
      g.add(koy(dolgu(w * 0.18, h * 0.23, 'duz', CAM, ISIK), x * w, h * (yy + 0.02), d / 2 + 0.03));
    }
    g.add(koy(kirmaCati(w * 1.16, h * 0.26, d * 1.16, KIREMIT), 0, h, 0));
    g.add(koy(IZ.kutu(0.17, h * 0.28, 0.2, '#bfae92', { doku: 'siva' }), w * 0.26, h + 0.06, d * 0.16));
    g.add(koy(IZ.kutu(0.23, 0.04, 0.26, '#9c8c74'), w * 0.26, h * 1.28 + 0.06, d * 0.16));
    ayikla(g, [kutuIci(0, 0, 0.06, w, h, d - 0.12)]);
    return g;
  }

  // Kule ya da çatı üstünde bayrak direği
  function direk(g, x, y, z, h, s) {
    const b = new THREE.Group();
    bayrak(b, 0, 0, h);
    b.scale.setScalar(s);
    g.add(koy(b, x, y - 0.1 * s, z));
  }

  // Çok basamaklı merdiven: +z yönünde yükselir
  function merdiven(g, x, y, z, w, adet, bas, rih, renk) {
    for (let i = 0; i < adet; i++) g.add(koy(IZ.kutu(w, rih * (i + 1), bas, renk, { doku: 'tas' }), x, y, z + (i + 0.5) * bas));
  }

  // ---------- Saat Kulesi ----------
  // İbreler İstanbul saatini gösterir: dört kadranın akrep ve yelkovanı tek ağdır, dakikada bir yeniden konumlanır.
  function saatIbreleri(uzaklik, y, boy) {
    const geo = new THREE.BufferGeometry(), konum = new Float32Array(4 * 2 * 6 * 3), normal = new Float32Array(konum.length);
    for (let i = 0; i < konum.length; i += 3) {
      const a = (Math.floor(i / 36) * P) / 2;
      normal[i] = Math.sin(a); normal[i + 2] = Math.cos(a);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, y, 0), uzaklik * 1.6);
    const m = new THREE.Mesh(geo, IZ.mat('#1f2328'));
    m.userData.canli = true;
    let son = -1;
    m.userData.ayarla = () => {
      const dk = (Math.floor(Date.now() / 60000) + 180) % 720;
      if (dk === son) return;
      son = dk;
      let i = 0;
      for (let k = 0; k < 4; k++) {
        const c = Math.cos((k * P) / 2), s = Math.sin((k * P) / 2);
        [[(dk / 720) * 2 * P, boy * 0.58, 0.05, 0], [((dk % 60) / 60) * 2 * P, boy * 0.86, 0.035, 0.012]].forEach(([a, uz, en, on]) => {
          const ux = Math.sin(a), uy = Math.cos(a), z = uzaklik + on;
          const n = [[-ux * 0.14, -uy * 0.14], [ux * uz * 0.35 + uy * en, uy * uz * 0.35 - ux * en], [ux * uz, uy * uz], [ux * uz * 0.35 - uy * en, uy * uz * 0.35 + ux * en]];
          for (const j of [0, 1, 2, 0, 2, 3]) {
            konum[i++] = n[j][0] * c + z * s;
            konum[i++] = y + n[j][1];
            konum[i++] = -n[j][0] * s + z * c;
          }
        });
      }
      geo.attributes.position.needsUpdate = true;
    };
    m.userData.ayarla();
    return m;
  }

  function saatKulesi() {
    const g = new THREE.Group();
    const tas = '#e4d9c1', acik = '#e9e1d0', koyu = '#cdbc9c', kizil = '#b89284', yesil = '#99a294', gri = '#cfc8ba';
    const T = { doku: 'tas' }, MR = { doku: 'mermer' }, ic = '#6f614d', NIS = { isik: '#ffb768', guc: 0.4, doku: 'duz' };

    // Basamaklı mermer platform ve haç kollarını veren dört merdiven
    [[5.0, 0.16], [4.78, 0.16], [4.56, 0.14]].reduce((y, [r, h]) => { g.add(koy(sekizgen(r, r + 0.03, h, gri, MR), 0, y, 0)); return y + h; }, 0);
    g.add(koy(sekizgen(3.92, 3.98, 0.34, acik, MR), 0, 0.46, 0));
    yuzler(g, 4, 0, (p) => {
      for (let i = 0; i < 3; i++) p.add(koy(IZ.kutu(1.5, 0.255 - i * 0.085, 0.16 * (i + 1) + 0.02, gri, MR), 0, 0.46, 3.62 + 0.08 * (i + 1) - 0.01));
      for (const s of [-1, 1]) {
        p.add(koy(IZ.pahli(0.18, 0.5, 0.62, 0.03, acik), s * 0.86, 0.46, 3.9));
        p.add(koy(dis(0.12, 0.2, koyu), s * 0.86, 0.96, 4.05));
      }
    });
    // Fıskiyeli su hazneleri
    yuzler(g, 4, P / 4, (p) => {
      p.add(koy(IZ.torna([[0.3, 0], [0.42, 0.06], [0.42, 0.2], [0.34, 0.2], [0.32, 0.14]], 9, acik, MR), 0, 0.46, 3.98));
      p.add(koy(golgesiz(IZ.silindir(0.33, 0.33, 0.02, 12, '#6f9fae', { puruz: 0.2 })), 0, 0.6, 3.98));
      p.add(koy(golgesiz(IZ.koni(0.02, 0.26, 5, '#dfeaee')), 0, 0.62, 3.98));
    });

    // Dört köşede çeşmeli, at nalı kemerli, kubbeli köşkler (baldaken)
    yuzler(g, 4, P / 4, (q) => {
      const k = new THREE.Group(), r = 0.74, ap = r * Math.cos(P / 6);
      k.add(IZ.silindir(0.9, 0.94, 0.12, 6, acik, MR));
      k.add(koy(IZ.silindir(0.86, 0.86, 0.2, 6, tas, T), 0, 0.12, 0));
      // Üç kurnalı çeşme gövdesi
      k.add(koy(IZ.torna([[0.3, 0], [0.3, 0.1], [0.2, 0.16], [0.18, 0.62], [0.24, 0.7], [0.1, 0.84], [0, 0.98]], 6, acik, MR), 0, 0.32, 0));
      yuzler(k, 3, P / 3, (p) => {
        p.add(koy(IZ.torna([[0.05, 0], [0.13, 0.1], [0.15, 0.16], [0.1, 0.16]], 5, MERMER), 0, 0.46, 0.33));
        p.add(koy(golgesiz(IZ.kutu(0.03, 0.03, 0.1, '#8a7440')), 0, 0.78, 0.22));
      });
      yuzler(k, 6, P / 6, (p, i) => {
        p.add(koy(sutun(0.055, 1.02, i % 2 ? kizil : yesil, 5, MR), 0, 0.32, r));
        const y = new THREE.Group();
        y.add(koy(duvar(r - 0.02, 0.6, 0.1, [{ x: 0, y: 0, w: 0.42, h: 0.46, t: 'nal', n: 6 }], tas), 0, 1.34, ap));
        y.add(koy(IZ.kutu(r, 0.03, 0.03, koyu), 0, 1.88, ap + 0.06));
        y.rotation.y = P / 6;
        p.add(y);
      });
      k.add(koy(IZ.silindir(r + 0.14, r + 0.05, 0.09, 6, koyu), 0, 1.94, 0));
      yuzler(k, 6, 0, (p) => { for (const x of [-0.24, 0, 0.24]) p.add(koy(dis(0.055, 0.14, acik), x, 2.03, r * 0.866 + 0.03)); });
      k.add(koy(IZ.silindir(0.6, 0.62, 0.14, 14, tas), 0, 2.03, 0));
      k.add(koy(dilimli(SOGAN.filter((a, i) => i !== 1 && i !== 5).map((a) => [a[0] * 0.6, a[1] * 0.56]), 8, 0.05, '#8d958e', { doku: 'kursun' }), 0, 2.17, 0));
      alem(k, 0, 2.95, 0, 0.75);
      q.add(koy(k, 0, 0.8, 2.72, P / 6));
    });

    // 1. kat: taçkapılı sekizgen gövde
    g.add(koy(sekizgen(1.72, 1.8, 2.75, tas, T), 0, 0.8, 0));
    g.add(koy(sekizgen(1.88, 1.94, 0.22, koyu, T), 0, 0.8, 0));
    yuzler(g, 4, 0, (p) => {
      const kp = new THREE.Group();
      cephe(kp, 1.16, 2.5, 0.34, [{ x: 0, y: 0, w: 0.56, h: 1.5, t: 'nal', ic: 'kapi', n: 10 }], acik, T);
      almasik(kp, 0, 0, 0.16, 0.56, 1.5, 'nal', 0.12, 0.04, koyu, acik, 10);
      kp.add(koy(silme(0.94, 1.86, 'duz', 0.05, 0.05, koyu), 0, 0, 0.16));
      kp.add(koy(golgesiz(IZ.kutu(0.7, 0.2, 0.03, '#a9936c')), 0, 2.06, 0.17));
      for (let i = 0; i < 5; i++) kp.add(koy(dis(0.05, 0.13, acik), (i - 2) * 0.13, 2.09, 0.19));
      kp.add(koy(IZ.kutu(1.3, 0.1, 0.46, koyu), 0, 2.5, 0));
      for (let i = 0; i < 7; i++) kp.add(koy(dis(0.075, 0.2, acik), (i - 3) * 0.17, 2.6, 0.1));
      for (const s of [-1, 1]) kp.add(koy(sutun(0.06, 2.2, kizil, 5, MR), s * 0.62, 0, 0.14));
      p.add(koy(kp, 0, 0.8, 1.74));
    });
    mukarnas(g, 0, 3.55, 0, 8, 1.72, 2.0, 0.3, 2, 6, acik, koyu);
    g.add(koy(sekizgen(2.12, 2.08, 0.08, acik), 0, 3.85, 0));
    korkuluk(g, 3.93, 8, 2.0, 0.28, acik, 3);

    // 2. kat: çevresinde sütunlu galeri, üç dilimli kemerler
    const y2 = 3.93, r2 = 1.3, rg = 1.62;
    g.add(koy(sekizgen(r2, r2 + 0.03, 2.25, tas, T), 0, y2, 0));
    yuzler(g, 8, P / 8, (p) => p.add(koy(sutun(0.055, 1.12, kizil, 5, MR), 0, y2 + 0.02, rg)));
    yuzler(g, 8, 0, (p, i) => {
      const z = r2 * 0.924 + 0.02, gz = rg * 0.924, en = rg * 0.765;
      p.add(koy(duvar(en, 0.92, 0.12, [{ x: 0, y: 0, w: en * 0.76, h: 0.68, t: 'uclu' }], acik, MR, true), 0, y2 + 1.14, gz));
      p.add(koy(silme(en * 0.76, 0.68, 'uclu', 0.05, 0.04, acik), 0, y2 + 1.14, gz + 0.045));
      // Arkadaki pencere ya da niş
      p.add(koy(dolgu(0.42, 1.35, 'nal', i % 2 ? ic : CAM, i % 2 ? NIS : ISIK, 8), 0, y2 + 0.2, z));
      p.add(koy(silme(0.42, 1.35, 'nal', 0.06, 0.05, acik, null, 8), 0, y2 + 0.2, z - 0.02));
    });
    mukarnas(g, 0, y2 + 2.06, 0, 8, 1.66, 1.86, 0.24, 2, 5, acik, koyu);
    g.add(koy(sekizgen(1.96, 1.92, 0.08, acik), 0, y2 + 2.3, 0));
    korkuluk(g, y2 + 2.38, 8, 1.84, 0.26, acik, 3);

    // 3. kat: geniş yüzlerde yalancı açıklıklar, konsollu süs balkonları, ay yıldızlı madalyonlar
    const y3 = y2 + 2.38, r3 = 1.24;
    g.add(koy(sekizgen(r3, r3 + 0.05, 2.0, tas, T), 0, y3, 0));
    g.add(koy(sekizgen(r3 + 0.1, r3 + 0.14, 0.14, koyu), 0, y3, 0));
    yuzler(g, 8, P / 8, (p) => p.add(koy(sutun(0.055, 1.86, kizil, 5, MR), 0, y3 + 0.14, r3 + 0.02)));
    yuzler(g, 8, 0, (p, i) => {
      const z = r3 * 0.924 + 0.035;
      if (i % 2) {
        p.add(koy(dolgu(0.34, 1.35, 'nal', ic, NIS, 8), 0, y3 + 0.32, z));
        p.add(koy(silme(0.34, 1.35, 'nal', 0.06, 0.05, acik, null, 8), 0, y3 + 0.32, z - 0.02));
        return;
      }
      p.add(koy(silme(0.7, 1.62, 'duz', 0.045, 0.05, koyu), 0, y3 + 0.2, z - 0.02));
      for (const s of [-1, 1]) {
        p.add(koy(dolgu(0.22, 0.72, 'nal', CAM, ISIK, 8), s * 0.17, y3 + 0.46, z + 0.01));
        p.add(koy(silme(0.22, 0.72, 'nal', 0.045, 0.06, acik, null, 8), s * 0.17, y3 + 0.46, z - 0.02));
      }
      for (const x of [-0.33, 0, 0.33]) p.add(koy(sutun(0.028, 0.54, kizil, 4), x, y3 + 0.46, z + 0.06));
      p.add(koy(IZ.kutu(0.86, 0.05, 0.24, acik), 0, y3 + 0.39, z + 0.1));
      for (const x of [-0.3, 0, 0.3]) p.add(koy(IZ.kutu(0.07, 0.14, 0.17, koyu), x, y3 + 0.25, z + 0.07));
      p.add(koy(IZ.kutu(0.86, 0.035, 0.04, acik), 0, y3 + 0.62, z + 0.2));
      for (let k = 0; k <= 4; k++) p.add(koy(golgesiz(IZ.kutu(0.035, 0.19, 0.035, acik)), -0.4 + k * 0.2, y3 + 0.44, z + 0.2));
      p.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.18, 14), acik, MR)), 0, y3 + 1.52, z + 0.03));
      p.add(koy(golgesiz(ag(new THREE.TorusGeometry(0.19, 0.03, 3, 12), koyu)), 0, y3 + 1.52, z + 0.03));
      const ay = golgesiz(ag(new THREE.TorusGeometry(0.085, 0.02, 3, 8, P * 1.5), '#8d7a58'));
      ay.rotation.z = P * 0.25;
      p.add(koy(ay, -0.02, y3 + 1.52, z + 0.045));
      p.add(koy(golgesiz(IZ.kure(0.026, '#8d7a58')), 0.07, y3 + 1.52, z + 0.05));
    });
    mukarnas(g, 0, y3 + 2.0, 0, 8, r3, 1.44, 0.3, 2, 5, acik, koyu);

    // Saat katı
    const y4 = y3 + 2.28, k4 = 2.04, hs = 1.84;
    g.add(koy(IZ.pahli(k4 + 0.3, 0.12, k4 + 0.3, 0.03, koyu), 0, y4, 0));
    g.add(koy(IZ.pahli(k4, hs, k4, 0.05, tas, T), 0, y4 + 0.12, 0));
    const ys = y4 + 0.12 + hs / 2, kr = 0.64;
    yuzler(g, 4, 0, (p) => {
      const z = k4 / 2;
      const kadran = golgesiz(ag(new THREE.CircleGeometry(kr, 28), '#f3efe2', { isik: '#fff0c0', doku: 'duz' }));
      p.add(koy(kadran, 0, ys, z + 0.05));
      p.add(koy(ag(new THREE.TorusGeometry(kr + 0.03, 0.05, 3, 22), koyu), 0, ys, z + 0.04));
      p.add(koy(golgesiz(ag(new THREE.RingGeometry(kr + 0.06, kr + 0.15, 28), acik)), 0, ys, z + 0.03));
      p.add(koy(golgesiz(ag(new THREE.RingGeometry(kr * 0.69, kr * 0.71, 28), '#5a4f40')), 0, ys, z + 0.056));
      for (let k = 0; k < 12; k++) {
        const a = (k * P) / 6, m = golgesiz(ag(new THREE.PlaneGeometry(k % 3 ? 0.028 : 0.045, k % 3 ? 0.1 : 0.14), '#23262a'));
        m.rotation.z = -a;
        p.add(koy(m, Math.sin(a) * kr * 0.84, ys + Math.cos(a) * kr * 0.84, z + 0.06));
      }
      p.add(koy(golgesiz(IZ.kure(0.035, '#23262a')), 0, ys, z + 0.09));
      p.add(koy(silme(1.56, 1.62, 'duz', 0.05, 0.06, acik), 0, y4 + 0.17, z));
      // Köşe dolgularında yıldız rozetler
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const d of [0, P / 4]) {
        const m = golgesiz(ag(new THREE.PlaneGeometry(0.13, 0.13), koyu));
        m.rotation.z = d;
        p.add(koy(m, sx * 0.65, ys + sy * 0.65, z + 0.025 + d * 0.01));
      }
      p.add(koy(sutun(0.09, hs, kizil, 7, MR), z, y4 + 0.12, z));
    });
    const ibre = saatIbreleri(k4 / 2 + 0.075, ys, kr);
    g.add(ibre);
    const y5 = y4 + 0.12 + hs;
    mukarnas(g, 0, y5, 0, 4, 1.46, 1.74, 0.27, 2, 8, acik, koyu);
    g.add(koy(IZ.pahli(2.66, 0.1, 2.66, 0.04, acik), 0, y5 + 0.27, 0));
    yuzler(g, 4, 0, (p) => {
      for (let i = 0; i < 9; i++) p.add(koy(dis(0.085, 0.2, acik), (i - 4) * 0.25, y5 + 0.37, 1.24));
      p.add(koy(IZ.torna([[0.11, 0], [0.11, 0.2], [0.15, 0.24], [0.14, 0.34], [0.05, 0.52], [0, 0.6]], 8, acik), 1.22, y5 + 0.37, 1.22));
    });

    // Çanı taşıyan on iki sütunlu sekizgen baldaken, dilimli kubbe ve alem
    const y6 = y5 + 0.37, rf = 0.84;
    g.add(koy(sekizgen(0.98, 1.04, 0.2, tas, T), 0, y6, 0));
    yuzler(g, 8, P / 8, (p) => p.add(koy(sutun(0.055, 0.92, kizil, 5, MR), 0, y6 + 0.2, rf)));
    yuzler(g, 4, 0, (p) => p.add(koy(sutun(0.045, 0.92, acik, 5), 0, y6 + 0.2, 0.5)));
    g.add(koy(IZ.torna([[0.27, 0], [0.24, 0.06], [0.17, 0.2], [0.14, 0.34], [0, 0.42]], 9, '#6b5a35', TUNC), 0, y6 + 0.62, 0));
    g.add(koy(golgesiz(sekizgen(0.62, 0.62, 0.03, '#ffd9a0', { isik: '#ffcf80', guc: 0.8 })), 0, y6 + 1.6, 0));
    yuzler(g, 8, 0, (p) => {
      p.add(koy(duvar(rf * 0.765, 0.52, 0.1, [{ x: 0, y: 0, w: 0.38, h: 0.4, t: 'nal', n: 6 }], tas), 0, y6 + 1.12, rf * 0.924));
      p.add(koy(silme(0.38, 0.4, 'nal', 0.045, 0.04, acik, null, 6), 0, y6 + 1.12, rf * 0.924 + 0.04));
    });
    g.add(koy(sekizgen(1.06, 0.92, 0.12, koyu), 0, y6 + 1.64, 0));
    yuzler(g, 8, 0, (p) => { for (const x of [-0.24, 0, 0.24]) p.add(koy(dis(0.07, 0.16, acik), x, y6 + 1.76, 0.9)); });
    g.add(koy(sekizgen(0.8, 0.84, 0.14, acik), 0, y6 + 1.76, 0));
    g.add(koy(dilimli(SOGAN.map((a) => [a[0] * 0.78, a[1] * 0.74]), 10, 0.05, '#8d958e', { doku: 'kursun' }), 0, y6 + 1.9, 0));
    alem(g, 0, y6 + 2.94, 0, 1.1);

    // Meydan lambaları, güvercinler, ziyaretçiler
    yuzler(g, 8, P / 8, (p, i) => { if (i % 2) lamba(p, 0, 0.32, 4.45, 1.3); });
    [[3.5, 2.6, 0.4], [4.2, 1.3, 2.0], [2.5, 3.7, 4.1], [-4.1, 1.3, 1.0], [2.4, -3.8, 2.6]]
      .forEach(([x, z, ry]) => guvercin(g, x, 0.47, z, ry));
    kisi(g, -1.3, 0.47, 4.15, '#5b6f86');
    ayikla(g, [sekizgenIci(3.92, 0, 0.8), sekizgenIci(1.72, 0.8, 3.85), sekizgenIci(r2, y2 - 0.08, y3), sekizgenIci(r3, y3 - 0.08, y4), sekizgenIci(2.08, 3.85, 3.93), sekizgenIci(1.92, y3 - 0.08, y3),
      kutuIci(0, y4, 0, k4, y6 - y4, k4), sekizgenIci(0.98, y6, y6 + 0.2), sekizgenIci(0.8, y6 + 1.76, y6 + 1.9)]);
    g.userData.guncelle = () => ibre.userData.ayarla();
    return g;
  }

  // ---------- Konak Pier ----------
  function konakPier() {
    const g = new THREE.Group();
    const duvarR = '#e0d3ba', celik = '#5b6b69', cati = '#97a0a0', tas = '#c2b595', soz = '#e6dfcf', cam = '#4b5f66';
    const M = { doku: 'metal' };

    // Rıhtım gövdesi, ahşap döşeme, çapraz bağlı kazıklar
    g.add(koy(IZ.kutu(16.5, 0.34, 7.6, '#a39c8d', { doku: 'beton' }), 0, -0.5, 0));
    g.add(koy(IZ.kutu(16.5, 0.16, 7.6, '#94806a', { doku: 'ahsap' }), 0, -0.16, 0));
    for (let i = 0; i < 6; i++) {
      const x = -7.6 + i * 2.44;
      for (const s of [-1, 1]) {
        g.add(koy(IZ.silindir(0.15, 0.17, 1.2, 8, '#6a655b'), x, -1.6, s * 3.4));
        if (i < 5) for (const q of [0, 1]) g.add(cubuk([x + q * 2.44, -1.45, s * 3.42], [x + (1 - q) * 2.44, -0.55, s * 3.42], 0.03, '#5a534a'));
      }
    }

    // Çelik makaslı iki hol (her biri 9 göz)
    const uz = 11.6, goz = uz / 9, x0 = -0.9;
    for (const s of [-1, 1]) {
      const h = new THREE.Group();
      const pen = dizi(9, goz, { y: 0.4, w: 0.84, h: 1.06, t: 'basik', n: 5, s: soz, sk: 0.05, kayit: '#e9e4d8', renk: cam });
      h.add(bina(uz, 1.75, 3.0, 0.16, { g: pen, k: pen, b: dizi(2, 1.3, { y: 0, w: 1.0, h: 1.4, t: 'basik', n: 5, s: soz, kayit: '#e9e4d8', renk: cam }) }, duvarR, { doku: 'siva' }));
      for (const c of [-1, 1]) {
        h.add(koy(IZ.kutu(uz + 0.02, 0.3, 0.08, tas, { doku: 'tas' }), 0, 0, c * 1.5));
        for (const o of [-0.21, 0.21]) for (let i = 0; i < 9; i++) h.add(koy(golgesiz(IZ.kutu(0.022, 0.95, 0.025, '#e9e4d8')), (i - 4) * goz + o, 0.42, c * 1.42));
        for (let i = 0; i <= 9; i++) {
          const x = -uz / 2 + i * goz;
          h.add(koy(IZ.kutu(0.13, 1.76, 0.14, celik, M), x, 0, c * 1.52));
          h.add(koy(IZ.kutu(0.2, 0.08, 0.22, celik, M), x, 0, c * 1.52));
          h.add(cubuk([x, 1.35, c * 1.58], [x, 1.76, c * 1.86], 0.025, celik));
          if (i < 9) for (const q of [0, 1]) h.add(golgesiz(cubuk([x + (q * goz) / 2, 1.72 - q * 0.2, c * 1.6], [x + ((q + 1) * goz) / 2, 1.52 + q * 0.2, c * 1.6], 0.014, celik)));
        }
        for (const y of [1.52, 1.74]) h.add(koy(IZ.kutu(uz, 0.04, 0.05, celik), 0, y - 0.02, c * 1.6));
      }
      // Kenetli metal çatı ve camlı fener
      const c = new THREE.Group(), sy = uz + 0.5;
      c.rotation.y = P / 2;
      c.add(koy(IZ.besikCati(3.76, 1.2, sy, cati, { doku: 'kursun' }), 0, 1.75, 0));
      c.add(koy(IZ.kutu(0.86, 0.42, uz - 1.8, cam, ISIK), 0, 2.66, 0));
      for (let i = 0; i <= 16; i++) c.add(koy(golgesiz(IZ.kutu(0.9, 0.44, 0.04, celik)), 0, 2.66, -(uz - 1.8) / 2 + (i * (uz - 1.8)) / 16));
      c.add(koy(IZ.besikCati(1.2, 0.36, uz - 1.5, '#a9b1b0', { doku: 'kursun' }), 0, 3.08, 0));
      for (let i = 0; i <= 24; i++) {
        const z = -sy / 2 + 0.04 + (i * (sy - 0.08)) / 24;
        for (const q of [-1, 1]) c.add(golgesiz(cubuk([q * 1.88, 1.77, z], [q * 0.5, 2.65, z], 0.012, '#838d8d')));
      }
      for (const q of [-1, 1]) c.add(koy(golgesiz(IZ.kutu(0.07, 0.07, sy, '#7d8584')), q * 1.9, 1.7, 0));
      // Deniz (batı) alınlığında çelik makas ve cam dolgu
      const z = uz / 2 + 0.27, ca = golgesiz(dortgenler([[[-1.55, 0, 0], [0, 0.98, 0], [1.55, 0, 0]]], cam, ISIK));
      c.add(koy(ca, 0, 1.84, -z));
      for (const q of [-1, 1]) {
        c.add(cubuk([q * 1.88, 1.78, -z - 0.03], [0, 2.98, -z - 0.03], 0.04, celik));
        for (const [a, b] of [[[0.45, 1.8], [0.45, 2.64]], [[0.9, 1.8], [0.9, 2.36]], [[1.35, 1.8], [1.35, 2.08]], [[0, 1.8], [0.45, 2.64]], [[0.45, 1.8], [0.9, 2.36]], [[0.9, 1.8], [1.35, 2.08]]]) c.add(golgesiz(cubuk([q * a[0], a[1], -z - 0.03], [q * b[0], b[1], -z - 0.03], 0.018, celik)));
      }
      c.add(koy(IZ.kutu(3.76, 0.08, 0.09, celik), 0, 1.74, -z - 0.03));
      c.add(cubuk([0, 1.8, -z - 0.03], [0, 2.95, -z - 0.03], 0.022, celik));
      // Çatı üstü havalandırma birimleri
      for (const zz of [-3.6, 1.2, 4.0]) c.add(koy(IZ.pahli(0.42, 0.26, 0.5, 0.03, '#b4b8b4', M), s * 1.05, 2.22, zz));
      h.add(c);
      g.add(koy(h, x0, 0, s * 2.05));
    }
    // Holler arasında cam tonozlu geçit
    g.add(koy(IZ.kutu(uz - 0.1, 1.5, 1.2, '#cfc3ab', { doku: 'siva' }), x0, 0, 0));
    g.add(koy(IZ.parca.tonoz(uz + 0.3, 0.62, 0.8, '#7b959a'), x0, 1.62, 0));
    for (let i = 0; i <= 14; i++) {
      const k = golgesiz(ag(new THREE.TorusGeometry(0.64, 0.018, 4, 10, P), celik));
      k.rotation.y = P / 2;
      k.scale.y = 0.8;
      g.add(koy(k, x0 - uz / 2 + (i * uz) / 14, 1.62, 0));
    }

    // Kara tarafı: taş gümrük cephesi ve iki köşe kulesi
    const yan = [{ x: 0, y: 0.5, w: 0.7, h: 1.35, t: 'yuvarlak', s: tas }];
    const on = [{ x: 0, y: 0, w: 1.3, h: 1.9, t: 'yuvarlak', ic: 'kapi', s: tas, sk: 0.12, n: 14 }]
      .concat([-1.55, 1.55].map((x) => ({ x, y: 0.5, w: 0.72, h: 1.35, t: 'yuvarlak', s: tas, sk: 0.08, kayit: soz, n: 10 })));
    g.add(koy(bina(2.2, 2.6, 6.2, 0.18, { d: on, k: yan, g: yan }, duvarR, { doku: 'siva' }), 6.1, 0, 0));
    g.add(koy(IZ.pahli(2.46, 0.2, 5.0, 0.05, tas), 6.1, 2.6, 0));
    for (let i = 0; i < 18; i++) g.add(koy(golgesiz(IZ.kutu(0.09, 0.1, 0.12, soz)), 7.27, 2.5, -2.04 + i * 0.24));
    g.add(koy(kirmaCati(2.5, 0.75, 4.9, KIREMIT, tas), 6.1, 2.8, 0));
    for (const z of [-1.95, 1.95]) g.add(koy(IZ.kutu(2.26, 0.3, 2.4, tas, { doku: 'tas' }), 6.1, 0, z));
    // Üçgen alınlık ve tabela
    g.add(koy(IZ.besikCati(2.6, 0.7, 0.3, duvarR, { doku: 'siva' }), 7.22, 2.8, 0, P / 2));
    for (const s of [-1, 1]) g.add(cubuk([7.38, 2.82, s * 1.36], [7.38, 3.54, 0], 0.05, tas));
    g.add(koy(IZ.pahli(0.07, 0.3, 2.0, 0.02, '#323c42'), 7.27, 2.14, 0));
    for (let i = 0; i < 9; i++) if (i !== 5) g.add(koy(golgesiz(IZ.kutu(0.02, 0.13, 0.11, '#ffe9b8', { isik: '#ffdf8a' })), 7.32, 2.23, 0.78 - i * 0.195));
    for (const z of [-3.1, 3.1]) {
      const k = new THREE.Group();
      k.add(bina(1.36, 3.75, 1.36, 0.12, Object.fromEntries('kgdb'.split('').map((a) => [a, [
        { x: 0, y: 0.5, w: 0.5, h: 1.1, t: 'yuvarlak', s: tas, kayit: soz, n: 8 },
        { x: -0.24, y: 2.65, w: 0.3, h: 0.78, t: 'yuvarlak', s: tas, n: 8 }, { x: 0.24, y: 2.65, w: 0.3, h: 0.78, t: 'yuvarlak', s: tas, n: 8 }]])), duvarR, { doku: 'siva' }));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 9; i++) k.add(koy(IZ.kutu(i % 2 ? 0.18 : 0.26, 0.37, i % 2 ? 0.26 : 0.18, tas), sx * 0.61, i * 0.41, sz * 0.61));
      k.add(koy(IZ.kutu(1.48, 0.1, 1.48, tas), 0, 2.42, 0));
      k.add(koy(IZ.pahli(1.62, 0.16, 1.62, 0.04, tas), 0, 3.75, 0));
      k.add(koy(IZ.torna([[1.12, 0], [1.08, 0.08], [0.72, 0.42], [0.5, 0.8], [0.12, 1.25], [0, 1.3]], 4, cati, M), 0, 3.9, 0, P / 4));
      k.add(koy(IZ.silindir(0.015, 0.03, 0.6, 5, '#6b6f70'), 0, 5.1, 0));
      g.add(koy(k, 6.1, 0, z));
    }
    // Kara cephesi önünde fenerler ve saksılar
    for (const z of [-1.0, 1.0]) {
      g.add(koy(IZ.pahli(0.1, 0.2, 0.1, 0.02, '#fff3c4', { isik: '#ffdf8a' }), 7.32, 1.45, z));
      g.add(koy(IZ.torna([[0.13, 0], [0.18, 0.28], [0.14, 0.28]], 8, '#8d6a55'), 7.5, 0, z));
      g.add(koy(IZ.kure(0.19, '#55703f', { doku: 'yaprak' }), 7.5, 0.4, z));
    }

    // Deniz ucundaki teras: masalar, korkuluk, fenerler
    ['#c8bfa9', '#e2dccb', '#c8bfa9', '#e2dccb'].forEach((r, i) => semsiye(g, -7.35, 0, -2.55 + i * 1.7, r));
    for (const y of [0.2, 0.36, 0.52]) g.add(koy(golgesiz(IZ.kutu(0.02, 0.02, 7.4, celik)), -8.15, y, 0));
    g.add(koy(IZ.kutu(0.07, 0.04, 7.4, AHSAP), -8.15, 0.62, 0));
    for (let z = -3.7; z <= 3.71; z += 0.74) g.add(koy(IZ.kutu(0.04, 0.62, 0.04, celik), -8.15, 0, z));
    lamba(g, -7.9, 0, -3.4, 1.4);
    lamba(g, -7.9, 0, 3.4, 1.4);
    kisi(g, -7.7, 0, 0.0, '#5b6f86');
    kisi(g, 7.85, 0, 1.6, '#8a5d58');
    // Dış cephede bez tenteler
    for (const s of [-1, 1]) for (const i of [1, 3, 5, 7]) {
      const x = x0 - uz / 2 + (i + 0.5) * goz;
      for (let k = 0; k < 6; k++) {
        const t = golgesiz(IZ.kutu(0.17, 0.02, 0.4, k % 2 ? '#e2dac8' : '#9c5a4c'));
        t.rotation.x = s * 0.6;
        g.add(koy(t, x + (k - 2.5) * 0.17, 1.24, s * 3.76));
      }
    }
    // İskeleye bağlı yelkenliler
    [[-3.2, 4.75, '#3b5a70'], [-5.6, -4.75, '#7a4144'], [0.6, 4.75, '#4d6b60']].forEach(([x, z, renk]) => {
      const t = new THREE.Group();
      t.add(IZ.kabarik([[-0.95, -0.24], [0.5, -0.3], [1.1, 0], [0.5, 0.3], [-0.95, 0.24]], 0.12, renk));
      t.add(koy(IZ.kabarik([[-1.0, -0.28], [0.5, -0.34], [1.2, 0], [0.5, 0.34], [-1.0, 0.28]], 0.2, '#eceae2'), 0, 0.12, 0));
      t.add(koy(IZ.pahli(0.7, 0.16, 0.36, 0.05, '#dcd8cc'), 0, 0.32, 0));
      t.add(koy(IZ.silindir(0.015, 0.025, 2.1, 6, '#b9bcb8'), 0.3, 0.32, 0));
      t.add(cubuk([0.28, 0.7, 0], [-0.8, 0.66, 0], 0.035, '#5d6d7c'));
      t.add(golgesiz(cubuk([0.3, 2.4, 0], [1.15, 0.36, 0], 0.006, '#777777')));
      g.add(koy(t, x, -0.85, z));
    });
    return g;
  }

  // ---------- Konak Yalı Camii ----------
  function yaliCamii() {
    const g = new THREE.Group();
    const tas = '#d8caac', cini = '#4b8791', koyuCini = '#31566f', koyu = '#bda888';
    const r = 2.2, ap = r * Math.cos(P / 8), s = 2 * r * Math.sin(P / 8), h = 2.5, CN = { puruz: 0.35 };
    g.add(sekizgen(2.95, 3.02, 0.13, '#c6bfb0', { doku: 'mermer' }));
    g.add(koy(sekizgen(2.7, 2.72, 0.12, '#d4cdbe', { doku: 'mermer' }), 0, 0.13, 0));
    yuzler(g, 8, 0, (p, i) => {
      const y = new THREE.Group(), kapi = i === 4;
      const a = kapi ? [{ x: 0, y: 0, w: 0.72, h: 1.62, t: 'sivri', ic: 'kapi', n: 10 }]
        : [{ x: 0, y: 0.72, w: 0.56, h: 1.12, t: 'sivri', s: MERMER, sk: 0.05, kayit: '#d9d6cb', n: 10 }];
      cephe(y, s, h, 0.18, a, tas, { doku: 'tas' });
      // Tuğla hatıllar
      for (const b of kapi ? [2.05] : [0.24, 0.5, 2.05]) for (const q of [0, 0.075]) y.add(koy(golgesiz(IZ.kutu(s, 0.045, 0.03, TUGLA)), 0, b + q, 0.09));
      // Pencere ve kapı çevresinde Kütahya çinisi çerçeve
      const w = kapi ? 0.92 : 0.76, y0 = kapi ? 0 : 0.6, ch = kapi ? 1.86 : 1.36;
      y.add(koy(silme(w, ch, 'duz', 0.17, 0.03, cini, CN), 0, y0, 0.085));
      y.add(koy(silme(w + 0.34, ch + 0.17, 'duz', 0.03, 0.05, koyuCini, CN), 0, y0, 0.085));
      const cicek = (x, yy, k) => {
        const m = golgesiz(ag(new THREE.CircleGeometry(0.052, 4), k % 2 ? '#dfe4dc' : koyuCini));
        y.add(koy(m, x, yy, 0.125));
      };
      for (let k = 0; k < 9; k++) for (const q of [-1, 1]) cicek(q * (w / 2 + 0.085), y0 + 0.08 + k * (ch / 8.6), k);
      for (let k = 0; k < 6; k++) cicek((k - 2.5) * (w / 6), y0 + ch + 0.085, k + 1);
      p.add(koy(y, 0, 0.25, ap - 0.09));
      p.add(koy(golgesiz(IZ.kutu(s, 0.2, 0.05, cini, CN)), 0, 2.5, ap));
      for (let k = 0; k < 8; k++) p.add(koy(golgesiz(IZ.kutu(0.07, 0.1, 0.02, k % 2 ? '#dfe4dc' : koyuCini)), ((k + 0.5) / 8 - 0.5) * s, 2.55, ap + 0.025));
    });
    yuzler(g, 8, P / 8, (p) => p.add(koy(sutun(0.075, h, MERMER, 8), 0, 0.25, r)));
    // Saçak, pencereli kasnak, kurşun kubbe
    mukarnas(g, 0, 2.7, 0, 8, 2.16, 2.36, 0.18, 2, 9, MERMER, koyu);
    g.add(koy(sekizgen(2.46, 2.42, 0.1, koyu), 0, 2.88, 0));
    g.add(koy(sekizgen(2.0, 2.3, 0.14, KURSUN, { doku: 'kursun' }), 0, 2.98, 0));
    g.add(koy(sekizgen(1.92, 1.95, 0.48, tas, { doku: 'tas' }), 0, 3.1, 0));
    yuzler(g, 8, 0, (p) => {
      for (const x of [-0.38, 0.38]) {
        p.add(koy(dolgu(0.24, 0.32, 'yuvarlak', CAM, ISIK, 8), x, 3.18, 1.815));
        p.add(koy(silme(0.24, 0.32, 'yuvarlak', 0.04, 0.05, MERMER, null, 8), x, 3.18, 1.785));
      }
    });
    g.add(koy(sekizgen(2.02, 1.98, 0.08, koyu), 0, 3.58, 0));
    g.add(koy(kubbe(1.86, 0.92, 32, KURSUN), 0, 3.66, 0));
    alem(g, 0, 5.34, 0, 1.1);
    // Giriş saçağı
    for (const x of [-0.66, 0.66]) g.add(koy(sutun(0.055, 1.75, MERMER, 8), x, 0.13, -2.86));
    g.add(koy(duvar(1.46, 0.4, 0.08, [{ x: 0, y: 0, w: 1.16, h: 0.28, t: 'basik', n: 8 }], tas), 0, 1.86, -2.86));
    g.add(koy(IZ.kutu(1.62, 0.07, 1.0, koyu), 0, 2.24, -2.52));
    g.add(koy(IZ.piramit(1.56, 0.36, 0.96, KURSUN, { doku: 'kursun' }), 0, 2.31, -2.52));
    // Şadırvan
    g.add(koy(IZ.torna([[0.42, 0], [0.5, 0.06], [0.5, 0.36], [0.4, 0.36], [0.38, 0.28]], 14, MERMER, { doku: 'mermer' }), 1.95, 0.13, -1.95));
    g.add(koy(golgesiz(IZ.silindir(0.39, 0.39, 0.02, 12, '#6f9fae', { puruz: 0.2 })), 1.95, 0.42, -1.95));
    g.add(koy(IZ.torna([[0.05, 0], [0.05, 0.42], [0.16, 0.5], [0.03, 0.56], [0, 0.66]], 8, MERMER), 1.95, 0.4, -1.95));
    minare(g, -2.45, 0, 0.95, 0.27, 5.2, 1.0, tas, koyu);
    bank(g, 2.2, 0.13, 1.6, 0.9);
    return g;
  }

  // ---------- Tarihi Asansör ----------
  // Kayalık: alt çokgenden üst çokgene kırıklı yüzey, üstü düz
  function kayalik(g, alt, ust, y0, y1, renk, ustRenk, tohum) {
    const r = sacici(tohum), n = alt.length, kat = 4, h = [];
    for (let k = 0; k <= kat; k++) {
      const t = k / kat, sat = [];
      for (let i = 0; i < n; i++) {
        const s = k === 0 || k === kat ? 0 : 0.5;
        sat.push([alt[i][0] + (ust[i][0] - alt[i][0]) * t + (r() - 0.5) * s, y0 + (y1 - y0) * (t + (s ? (r() - 0.5) * 0.12 : 0)), alt[i][1] + (ust[i][1] - alt[i][1]) * t + (r() - 0.5) * s]);
      }
      h.push(sat);
    }
    const d = [];
    for (let k = 0; k < kat; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      d.push([h[k][i], h[k + 1][i], h[k + 1][j]], [h[k][i], h[k + 1][j], h[k][j]]);
    }
    g.add(dortgenler(d, renk, { doku: 'moloz' }));
    g.add(koy(IZ.kabarik(ust, 0.14, ustRenk, { doku: 'cim' }), 0, y1 - 0.09, 0));
  }

  // Dikdörtgen çevresini parçalı çokgene çevirir (kırıklı kaya sınırı için)
  function parcaliKenar(x1, z1, x2, z2, adim, oynama, tohum) {
    const r = sacici(tohum), l = [], ekle = (xa, za, xb, zb) => {
      const n = Math.max(1, Math.round(Math.hypot(xb - xa, zb - za) / adim));
      for (let i = 0; i < n; i++) l.push([xa + ((xb - xa) * i) / n + (r() - 0.5) * oynama, za + ((zb - za) * i) / n + (r() - 0.5) * oynama]);
    };
    ekle(x1, z1, x2, z1); ekle(x2, z1, x2, z2); ekle(x2, z2, x1, z2); ekle(x1, z2, x1, z1);
    return l;
  }

  function asansor() {
    const g = new THREE.Group();
    const tas = '#cbbd9e', koyuTas = '#b3a486', kaya = '#978b72', beyaz = '#e6dfcf', demir = '#3b4046';
    const TG = { doku: 'tugla' }, TS = { doku: 'tas' };

    // Yamaç: iki kademeli kayalık. Kenar sayıları eşit olsun diye alt ve üst sınır aynı bölünür.
    const sinir = (a, b, bol, t) => { const l = parcaliKenar(0, 0, 10, 10, 10 / bol, 0, 1), r = sacici(t); return l.map(([u, v]) => [a[0] + ((b[0] - a[0]) * u) / 10 + (r() - 0.5) * 0.2, a[1] + ((b[1] - a[1]) * v) / 10 + (r() - 0.5) * 0.2]); };
    kayalik(g, sinir([-8.45, 1.7], [8.45, 11.5], 10, 7), sinir([-8.2, 2.1], [8.2, 11.4], 10, 9), 0, 3.3, kaya, '#7f8a5c', 5);
    kayalik(g, sinir([-6.6, 3.9], [7.3, 11.1], 9, 3), sinir([-6.4, 4.25], [7.1, 10.9], 9, 4), 3.3, 7.2, '#8d8169', '#76824f', 11);
    // Dario Moreno Sokağı: parke taşlı
    g.add(koy(IZ.kutu(16.6, 0.07, 1.5, '#a29884', { doku: 'parke' }), 0, 0, -2.25));

    // Dört kademeli kule: en altta taş, üstteki üç kademe tuğla. Ön yüzdeki dikey açıklıkta kabin görünür.
    const z0 = 0.3, kademeler = [[2.9, 0, 2.05, koyuTas, TS], [2.62, 2.23, 1.5, TUGLA, TG], [2.42, 3.89, 1.4, TUGLA, TG], [2.24, 5.45, 1.3, TUGLA, TG]];
    kademeler.forEach(([w, y, h, renk, o]) => {
      g.add(koy(IZ.kutu(w, h, w - 0.34, renk, o), 0, y, z0 + 0.17));
      const p = new THREE.Group();
      p.add(koy(duvar(w, h, 0.16, [{ x: 0, y: 0, w: 0.72, h: h - 0.16, t: 'yuvarlak', n: 10 }], renk, o), 0, 0, w / 2 - 0.08));
      p.add(koy(golgesiz(IZ.kutu(0.76, h - 0.02, 0.02, '#2a2622')), 0, 0, w / 2 - 0.325));
      p.add(koy(silme(0.72, h - 0.16, 'yuvarlak', 0.09, 0.05, tas, null, 10), 0, 0, w / 2 - 0.01));
      for (const x of [-0.12, 0.12]) p.add(koy(golgesiz(IZ.kutu(0.025, h - 0.18, 0.03, '#59616a')), x, 0, w / 2 - 0.05));
      for (let yy = 0.35; yy < h - 0.3; yy += 0.35) p.add(koy(golgesiz(IZ.kutu(0.72, 0.02, 0.025, '#59616a')), 0, yy, w / 2 - 0.05));
      // Ön yüzde küçük kemerli pencereler
      for (const x of [-0.82, 0.82]) {
        p.add(koy(dolgu(0.26, h * 0.4, 'yuvarlak', CAM, ISIK, 8), x * (w / 2.6), h * 0.34, w / 2 + 0.012));
        p.add(koy(silme(0.26, h * 0.4, 'yuvarlak', 0.055, 0.05, tas, null, 8), x * (w / 2.6), h * 0.34, w / 2 - 0.015));
      }
      p.rotation.y = P;
      g.add(koy(p, 0, y, z0));
      for (const s of [-1, 1]) {
        const q = new THREE.Group();
        for (const x of [-0.5, 0.5]) {
          q.add(koy(dolgu(0.36, h * 0.52, 'yuvarlak', CAM, ISIK, 8), x, h * 0.26, w / 2 + 0.012));
          q.add(koy(silme(0.36, h * 0.52, 'yuvarlak', 0.07, 0.06, tas, null, 8), x, h * 0.26, w / 2 - 0.02));
          q.add(koy(IZ.kutu(0.54, 0.05, 0.12, tas), x, h * 0.26 - 0.05, w / 2 + 0.02));
        }
        q.rotation.y = (s * P) / 2;
        g.add(koy(q, 0, y, z0));
      }
      // Köşe taşları ve kademe silmesi
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; (i + 1) * 0.4 <= h + 0.02; i++) g.add(koy(IZ.kutu(i % 2 ? 0.18 : 0.29, 0.36, i % 2 ? 0.29 : 0.18, i % 2 ? tas : '#bfb091'), sx * (w / 2 - 0.07), y + i * 0.4, z0 + sz * (w / 2 - 0.07)));
      g.add(koy(IZ.pahli(w + 0.16, 0.1, w + 0.16, 0.03, tas), 0, y + h, z0));
      g.add(koy(IZ.pahli(w + 0.06, 0.08, w + 0.06, 0.02, koyuTas), 0, y + h + 0.1, z0));
    });
    // Konsollu teras katı
    const konsol = new THREE.Group();
    yuzler(konsol, 4, 0, (y) => {
      for (let k = 0; k < 8; k++) {
        const x = (k - 3.5) * 0.36;
        y.add(koy(IZ.kutu(0.11, 0.13, 0.32, tas), x, 6.62, 1.24));
        y.add(koy(IZ.kutu(0.11, 0.13, 0.56, tas), x, 6.75, 1.36));
      }
    });
    g.add(koy(konsol, 0, 0, z0));
    g.add(koy(IZ.pahli(3.6, 0.18, 3.6, 0.05, tas, TS), 0, 6.88, z0));
    const kose = dizi(3, 0.84, { y: 0.28, w: 0.58, h: 1.2, t: 'yuvarlak', s: beyaz, sk: 0.05, kayit: beyaz, n: 8 });
    g.add(koy(bina(2.75, 1.75, 2.75, 0.14, { k: kose, d: kose, b: kose, g: [{ x: 0, y: 0, w: 0.8, h: 1.4, t: 'yuvarlak', ic: 'kapi', s: beyaz }] }, '#d9ccb0', { doku: 'siva' }), 0, 7.06, z0));
    [0, 1, 3].forEach((i) => {
      const y = new THREE.Group(), k3 = new THREE.Group();
      k3.add(koy(IZ.kutu(3.5, 0.04, 0.05, demir), 0, 0.46, 1.74));
      for (let k = 0; k <= 12; k++) k3.add(koy(golgesiz(IZ.kutu(0.02, 0.46, 0.02, demir)), -1.72 + k * 0.2867, 0, 1.74));
      k3.rotation.y = P / 2 + (i * P) / 2;
      y.add(k3);
      g.add(koy(y, 0, 7.06, z0));
    });
    g.add(koy(kirmaCati(3.4, 0.8, 3.4, KIREMIT), 0, 8.81, z0));
    direk(g, 0, 9.55, z0, 1.5, 0.8);

    // Asansör kabini
    const kabin = IZ.kutu(0.6, 0.6, 0.12, '#ffe2a6', { isik: '#ffd27a', guc: 1.3 });
    kabin.castShadow = false;
    kabin.userData.canli = true;
    const kabinZ = (y) => z0 + 0.22 - (kademeler.reduce((w, k) => (y + 0.3 > k[1] ? k[0] : w), 2.9)) / 2;
    g.add(koy(kabin, 0, 0.05, kabinZ(0)));
    g.userData.guncelle = (t) => {
      // Aşağıda ve yukarıda bekleyerek gidip gelir
      const s = Math.min(1, Math.max(0, Math.sin(t * 0.35) * 0.75 + 0.5)), y = 0.05 + s * s * (3 - 2 * s) * 5.6;
      kabin.position.y = y;
      kabin.position.z = kabinZ(y);
    };

    ayikla(g, kademeler.map(([w, y, h]) => kutuIci(0, y, z0 + 0.17, w, h, w - 0.34)));

    // Yamaca köprü
    g.add(koy(IZ.kutu(1.8, 0.24, 2.6, tas, TS), 0, 6.84, 3.45));
    g.add(koy(duvar(2.5, 1.6, 1.1, [{ x: 0, y: 0, w: 1.9, h: 1.42, t: 'basik', n: 12 }], koyuTas, TS), 0, 5.24, 3.0, P / 2));
    for (const s of [-1, 1]) {
      g.add(koy(IZ.kutu(0.05, 0.04, 2.5, demir), s * 0.85, 7.54, 3.45));
      for (let k = 0; k <= 11; k++) g.add(koy(golgesiz(IZ.kutu(0.02, 0.48, 0.02, demir)), s * 0.85, 7.06, 2.25 + k * 0.22));
    }

    // Alt giriş binası
    const gir = [{ x: 0, y: 0, w: 0.86, h: 1.38, t: 'yuvarlak', ic: 'kapi', s: beyaz, sk: 0.09, n: 12 }].concat([-1.35, 1.35].map((x) => ({ x, y: 0.42, w: 0.56, h: 0.96, t: 'yuvarlak', s: beyaz, kayit: beyaz, n: 8 })));
    g.add(koy(bina(4.0, 1.8, 1.3, 0.16, { k: gir }, tas, TS), 0, 0, -1.72));
    g.add(koy(IZ.pahli(4.24, 0.12, 1.54, 0.04, koyuTas), 0, 1.8, -1.72));
    for (let i = 0; i < 15; i++) g.add(koy(IZ.kutu(0.08, 0.2, 0.08, beyaz), -1.9 + i * 0.271, 1.92, -2.38));
    g.add(koy(IZ.kutu(4.0, 0.05, 0.16, koyuTas), 0, 2.12, -2.38));
    g.add(koy(IZ.pahli(1.6, 0.22, 0.05, 0.02, '#323c42'), 0, 1.53, -2.39));
    for (let i = 0; i < 8; i++) g.add(koy(golgesiz(IZ.kutu(0.09, 0.1, 0.02, '#ffe9b8', { isik: '#ffdf8a' })), (i - 3.5) * 0.17, 1.59, -2.42));

    // Karataş evleri: sokakta ve yamaçta
    const renk = ['#d8bba4', '#a9b8b4', '#dccda4', '#c4937f', '#ddd6c6', '#b3b795', '#bfb0b8'], pan = ['#4a5f58', '#6b4038', '#46586a', '#634a37'];
    [[-6.35, 0, -0.25, 1.4, 2.5, 2.1], [-4.75, 0, -0.3, 1.5, 2.75, 2.2], [-3.1, 0, -0.2, 1.4, 2.4, 2.0], [3.1, 0, -0.2, 1.4, 2.6, 2.0], [4.75, 0, -0.3, 1.5, 2.4, 2.2], [6.4, 0, -0.25, 1.45, 2.75, 2.1],
      [-4.0, 3.35, 3.0, 1.5, 2.1, 1.3], [4.2, 3.35, 3.0, 1.5, 1.9, 1.3], [6.2, 3.35, 3.0, 1.5, 2.1, 1.3],
      [-5.0, 7.25, 8.3, 1.8, 2.1, 1.6], [-2.7, 7.25, 9.2, 1.7, 2.3, 1.6], [3.4, 7.25, 8.8, 1.8, 2.1, 1.6], [5.6, 7.25, 8.4, 1.7, 2.3, 1.6]]
      .forEach(([x, y, z, w, h, d], i) => g.add(koy(cumbaliEv(w, h, d, renk[i % 7], pan[i % 4]), x, y, z)));

    // Yokuş merdivenleri
    merdiven(g, -7.75, 0, -2.2, 0.9, 18, 0.228, 0.184, '#beb39b');
    merdiven(g, 7.8, 3.3, 3.9, 0.75, 18, 0.222, 0.218, '#beb39b');
    for (const [x, y, z, l, q] of [[-7.28, 0.6, -2.1, 3.9, 3.2], [7.4, 3.9, 4.0, 3.7, 3.7]]) {
      g.add(cubuk([x, y, z], [x, y + q, z + l], 0.02, demir));
      for (let i = 0; i <= 6; i++) g.add(golgesiz(cubuk([x, y - 0.5 + (q * i) / 6, z + (l * i) / 6], [x, y + (q * i) / 6, z + (l * i) / 6], 0.014, demir)));
    }

    // Üst teras: taş korkuluk, kafe, ağaçlar
    for (const [a, b] of [[-6.0, -1.0], [1.0, 6.7]]) {
      const n = Math.round((b - a) / 0.3);
      g.add(koy(IZ.kutu(b - a, 0.06, 0.15, tas), (a + b) / 2, 7.62, 4.6));
      for (let i = 0; i <= n; i++) g.add(koy(IZ.kutu(0.07, 0.38, 0.07, beyaz), a + ((b - a) * i) / n, 7.24, 4.6));
    }
    g.add(koy(golgesiz(IZ.kutu(12.4, 0.05, 2.5, '#b3a78f', { doku: 'parke' })), 0.35, 7.24, 5.9));
    [[-4.6, 5.5, '#c8bfa9'], [-1.6, 5.4, '#c8bfa9'], [1.7, 5.4, '#e2dccb'], [3.2, 6.3, '#c8bfa9']].forEach(([x, z, r]) => semsiye(g, x, 7.29, z, r));
    kisi(g, 0.35, 7.08, 3.4, '#5b6f86');
    kisi(g, -0.9, 0.07, -2.75, '#8a5d58');
    selvi(g, 6.5, 7.25, 6.0, 1.0);
    selvi(g, -5.9, 7.25, 10.1, 1.1);
    selvi(g, 0.5, 7.25, 10.2, 0.9);
    lamba(g, -2.35, 0.05, -2.8, 1.5);
    lamba(g, 2.35, 0.05, -2.8, 1.5);
    lamba(g, -0.75, 7.2, 4.8, 1.1);
    lamba(g, 0.75, 7.2, 4.8, 1.1);
    return g;
  }

  // ---------- Kızlarağası Hanı ----------
  function kizlaragasi() {
    const g = new THREE.Group();
    const tas = '#cdbb95', acik = '#ddd0b4', koyu = '#b8a381';
    g.add(IZ.kutu(9.5, 0.08, 9.5, '#b3a78f', { doku: 'parke' }));
    const D = 4.65, H = 2.75, ic = 2.45;
    yuzler(g, 4, 0, (p, i) => {
      // Dış cephe: altta dükkân kemerleri, üstte han odası pencereleri, almaşık taş ve tuğla örgü
      const kuzey = i === 2, en = i % 2 ? 2 * D - 0.4 : 2 * D, a = [];
      for (let k = 0; k < 8; k++) {
        const x = (k - 3.5) * 1.12;
        if (kuzey && Math.abs(x) < 1) continue;
        a.push({ x, y: 0, w: 0.74, h: 1.08, t: 'yuvarlak', ic: k % 3 === 1 ? 'kapi' : 'cam', renk: '#4a3a2c', n: 8 });
        a.push({ x, y: 1.68, w: 0.4, h: 0.72, t: 'basik', renk: '#4a3a2c', s: acik, n: 5 });
      }
      const y = new THREE.Group();
      cephe(y, en, H, 0.24, a, tas, { doku: 'tas' });
      a.forEach((q) => {
        if (!q.y) almasik(y, q.x, 0, 0.11, q.w, q.h, 'yuvarlak', 0.1, 0.04, TUGLA, acik, 8);
        else for (const t of [-0.1, 0.1]) y.add(koy(golgesiz(IZ.kutu(0.02, 0.62, 0.02, '#4b4f52')), q.x + t, q.y, 0.06));
      });
      for (const q of [1.3, 1.37, 1.55, 2.5, 2.57]) y.add(koy(golgesiz(IZ.kutu(en, 0.035, 0.03, TUGLA)), 0, q, 0.12));
      for (let k = 0; k < 34; k++) y.add(koy(golgesiz(IZ.kutu(0.09, 0.08, 0.1, acik)), (k - 16.5) * 0.272, 2.66, 0.14));
      if (!kuzey) for (let k = 0; k < 8; k += 1 + (k % 2)) {
        const t = golgesiz(IZ.kutu(0.92, 0.025, 0.42, ['#8f5148', '#52707a', '#b59a63', '#5d7a6c'][k % 4]));
        t.rotation.x = 0.5;
        y.add(koy(t, (k - 3.5) * 1.12, 1.16, 0.3));
      }
      p.add(koy(y, 0, 0.08, D - 0.12));
      // Avlu cephesi: iki katlı kemerli revak
      const v = new THREE.Group(), ie = i % 2 ? 2 * ic - 0.16 : 2 * ic + 0.16;
      v.add(duvar(ie, 1.3, 0.16, dizi(5, 0.95, { y: 0, w: 0.72, h: 1.08, t: 'yuvarlak', n: 10 }), acik, { doku: 'tas' }));
      v.add(koy(duvar(ie, 1.2, 0.16, dizi(5, 0.95, { y: 0, w: 0.74, h: 0.98, t: 'sivri', n: 10 }), acik, { doku: 'siva' }), 0, 1.42, 0));
      v.add(koy(IZ.kutu(ie, 0.12, 0.26, koyu), 0, 1.3, 0));
      for (let k = 0; k < 5; k++) {
        const x = (k - 2) * 0.95;
        almasik(v, x, 0, 0.06, 0.72, 1.08, 'yuvarlak', 0.09, 0.04, TUGLA, acik, 10);
        v.add(koy(silme(0.74, 0.98, 'sivri', 0.04, 0.03, koyu, null, 10), x, 1.42, 0.07));
        v.add(koy(golgesiz(IZ.kutu(0.74, 0.04, 0.04, AHSAP)), x, 1.76, 0.03));
        for (let q = -3; q <= 3; q++) v.add(koy(golgesiz(IZ.kutu(0.022, 0.34, 0.022, AHSAP)), x + q * 0.09, 1.42, 0.03));
      }
      for (let k = 0; k < 6; k++) v.add(koy(sutun(0.06, 0.62, MERMER, 8), Math.max(-ie / 2 + 0.1, Math.min(ie / 2 - 0.1, (k - 2.5) * 0.95)), 1.42, 0.08));
      // Revak arkası: gölgeli duvar ve dükkân kapıları
      v.add(koy(IZ.kutu(ie + 1.1, 2.6, 0.1, '#9a8868', { doku: 'siva' }), 0, 0, -0.75));
      for (let k = 0; k < 5; k++) for (const yy of [0, 1.42]) v.add(koy(dolgu(0.42, 0.86, 'yuvarlak', '#4a3a2c', ISIK, 6), (k - 2) * 0.95, yy + 0.02, -0.68));
      v.add(koy(golgesiz(IZ.kutu(ie + 1.0, 0.06, 0.66, '#a5967a')), 0, 1.34, -0.4));
      v.rotation.y = P;
      p.add(koy(v, 0, 0.08, ic));
    });
    // Halka biçimli kiremit çatı
    const y0 = 0.08 + H, e = D + 0.25, m = 3.55, u = ic - 0.2, d = [];
    const kare = (r, y) => [[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]];
    const A = kare(e, y0 + 0.06), B = kare(m, y0 + 0.72), C = kare(u, y0 + 0.06), A0 = kare(e, y0 - 0.04), C0 = kare(u, y0 - 0.04), alt = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      d.push([A[i], A[j], B[j], B[i]], [B[i], B[j], C[j], C[i]]);
      alt.push([A0[i], A0[j], A[j], A[i]], [C0[j], C0[i], C[i], C[j]], [A0[j], A0[i], C0[i], C0[j]]);
      g.add(cubuk(A[i], B[i], 0.04, MAHYA), cubuk(C[i], B[i], 0.04, MAHYA), cubuk(B[i], B[j], 0.05, MAHYA));
    }
    g.add(dortgenler(d, KIREMIT, { doku: 'kiremit' }), dortgenler(alt, koyu));
    // Bacalar
    yuzler(g, 4, 0, (p) => {
      for (const x of [-3.0, -1.0, 1.0, 3.0]) {
        p.add(koy(IZ.kutu(0.26, 0.6, 0.26, acik, { doku: 'siva' }), x, y0 + 0.34, 4.05));
        for (const t of [-0.1, 0.1]) p.add(koy(IZ.kutu(0.04, 0.1, 0.26, acik), x + t, y0 + 0.94, 4.05));
        p.add(koy(IZ.piramit(0.36, 0.16, 0.36, KIREMIT), x, y0 + 1.04, 4.05));
      }
    });
    // Kuzeydeki taçkapı
    const k = new THREE.Group();
    k.add(duvar(2.1, 3.3, 0.5, [{ x: 0, y: 0, w: 1.05, h: 1.95, t: 'sivri', n: 12 }], acik, { doku: 'tas' }, true));
    k.add(koy(dolgu(1.07, 1.97, 'sivri', '#6b4a35', { doku: 'ahsap' }, 12), 0, 0, 0.07));
    for (const x of [-0.27, 0, 0.27]) k.add(koy(golgesiz(IZ.kutu(0.03, x ? 1.5 : 1.9, 0.03, '#3f2c20')), x, 0, 0.085));
    almasik(k, 0, 0, 0.24, 1.05, 1.95, 'sivri', 0.16, 0.05, TUGLA, tas, 12);
    k.add(koy(silme(1.5, 2.3, 'duz', 0.07, 0.06, koyu), 0, 0, 0.24));
    k.add(koy(IZ.pahli(0.9, 0.34, 0.05, 0.02, '#46584c'), 0, 2.5, 0.27));
    for (let q = 0; q < 3; q++) k.add(koy(golgesiz(IZ.kutu(0.7 - q * 0.08, 0.035, 0.02, ALTIN)), 0, 2.57 + q * 0.09, 0.3));
    k.add(koy(IZ.pahli(2.3, 0.14, 0.7, 0.04, koyu), 0, 3.3, 0));
    k.add(koy(besik(0.8, 0.36, 2.36, KIREMIT), 0, 3.44, 0, P / 2));
    for (const x of [-0.9, 0.9]) k.add(koy(IZ.pahli(0.12, 0.22, 0.12, 0.03, '#fff3c4', { isik: '#ffdf8a', guc: 1.6 }), x, 1.75, 0.33));
    // Kapı kanadı dış duvarın (z = -4.65) önünde kalmalı
    g.add(koy(k, 0, 0.08, -4.64, P), koy(IZ.kutu(2.3, 0.1, 0.4, koyu, { doku: 'tas' }), 0, 0, -4.8));
    // Avludaki çay bahçesi: çınar, sofralar, halılar
    agac(g, 0.1, 0.1, 1.25, '#5b7345');
    g.add(koy(IZ.torna([[0.5, 0], [0.5, 0.22], [0.4, 0.22], [0.38, 0.14], [0, 0.14]], 10, tas, { doku: 'tas' }), 0.1, 0.08, 0.1));
    [[-1.5, -1.3, '#c8bfa9'], [1.45, -1.3, '#8f5148'], [1.5, 1.3, '#c8bfa9'], [-1.4, 1.4, '#8f5148'], [0.1, 1.75, '#c8bfa9']].forEach(([x, z, r]) => semsiye(g, x, 0.08, z, r));
    yuzler(g, 4, 0, (p, i) => {
      const y = new THREE.Group(), r = ['#7f3f42', '#48606e', '#94713f', '#64465a'][i];
      y.add(koy(IZ.kutu(0.48, 0.6, 0.025, r), 0, 0.98, 0));
      y.add(koy(golgesiz(IZ.kutu(0.34, 0.46, 0.02, '#cfbf9b')), 0, 1.05, -0.015));
      y.add(koy(golgesiz(IZ.kutu(0.2, 0.32, 0.02, r)), 0, 1.12, -0.028));
      p.add(koy(y, i % 2 ? 0.95 : -0.95, 0.85, ic - 0.14));
    });
    kisi(g, 0.6, 0.08, -1.5, '#5d7a6c');
    kisi(g, -0.8, 0.08, 0.4, '#8a5d58');
    return g;
  }

  // ---------- Smyrna Agorası ----------
  function agora() {
    const g = new THREE.Group(), r = sacici(42);
    const mermer = '#ddd5c4', tas = '#b9ab8c', koyu = '#a39677';
    const MR = { doku: 'mermer' }, TS = { doku: 'tas' }, ML = { doku: 'moloz' };
    g.add(IZ.kutu(11.5, 0.12, 8, '#ab9c78', ML));
    g.add(koy(golgesiz(IZ.kutu(6.6, 0.05, 2.2, '#7f8f55', { doku: 'cim' })), 0.2, 0.12, 0.62));

    // Korint düzeninde sütun: attik kaide, yivli gövde, akantus başlık
    function korint(x, z, h, baslik) {
      const s = new THREE.Group();
      s.add(IZ.kutu(0.6, 0.12, 0.6, mermer));
      s.add(koy(IZ.torna([[0.28, 0], [0.3, 0.05], [0.24, 0.09], [0.27, 0.14], [0.22, 0.18]], 14, mermer, MR), 0, 0.12, 0));
      s.add(koy(dilimli([[0.215, 0], [0.21, h * 0.4], [0.18, h]], 14, 0.08, mermer, MR), 0, 0.3, 0));
      if (baslik) {
        const y = 0.3 + h;
        s.add(koy(IZ.torna([[0.2, 0], [0.19, 0.05], [0.2, 0.2], [0.28, 0.34]], 12, '#cdc3ad'), 0, y, 0));
        yuzler(s, 12, 0, (p, i) => {
          const a = IZ.koni(0.06, i % 2 ? 0.24 : 0.16, 4, mermer);
          a.rotation.x = 0.34;
          p.add(koy(a, 0, y + (i % 2 ? 0.09 : 0.03), 0.195));
        });
        yuzler(s, 4, P / 4, (p) => p.add(koy(IZ.kure(0.06, mermer), 0, y + 0.31, 0.31)));
        s.add(koy(IZ.pahli(0.56, 0.08, 0.56, 0.02, mermer), 0, y + 0.34, 0));
      } else s.add(koy(IZ.torna([[0.18, 0], [0.16, 0.07], [0.08, 0.05], [0, 0.1]], 7, '#c8bda5'), 0, 0.28 + h, 0));
      g.add(koy(s, x, 0.26, z));
    }
    // Batı stoası: basamaklı stylobat üzerinde sütun dizisi
    [[10.0, 1.5], [9.7, 1.2]].forEach(([w, d], i) => g.add(koy(IZ.kutu(w, 0.07, d, i ? mermer : '#c8bda5', TS), 0.1, 0.12 + i * 0.07, -2.95)));
    for (let i = 0; i < 7; i++) korint(-4.2 + i * 1.42, -2.95, i === 6 ? 1.6 : 2.35, i < 6);
    // Arşitrav, friz, diş sırası, korniş
    const ay = 0.26 + 0.3 + 2.35 + 0.42;
    g.add(koy(IZ.kutu(6.2, 0.2, 0.44, mermer, MR), -1.36, ay, -2.95));
    g.add(koy(IZ.kutu(6.2, 0.16, 0.36, '#c8bda5'), -1.36, ay + 0.2, -2.95));
    for (let i = 0; i < 30; i++) for (const s of [-1, 1]) g.add(koy(golgesiz(IZ.kutu(0.09, 0.08, 0.1, mermer)), -4.36 + i * 0.207, ay + 0.36, -2.95 + s * 0.2));
    g.add(koy(IZ.pahli(6.0, 0.13, 0.7, 0.04, mermer, MR), -1.46, ay + 0.44, -2.95));
    g.add(koy(IZ.pahli(1.3, 0.13, 0.6, 0.04, mermer, MR), -2.6, ay + 0.57, -2.95, 0.05));
    // İkinci dizi: kırık gövdeler
    [2.35, 1.0, 0.5, 2.35, 0.8, 1.5].forEach((h, i) => korint(-4.2 + i * 1.42, -0.95, h, h > 2));

    // Bazilika bodrumu: art arda dizilen kemerler, üstte tonoz kalıntısı
    const bk = new THREE.Group();
    bk.add(IZ.kutu(6.9, 0.04, 2.0, '#8f8061', ML));
    bk.add(koy(IZ.kutu(6.9, 1.0, 0.22, tas, ML), 0, 0, 0.95));
    for (let i = 0; i < 9; i++) bk.add(koy(duvar(1.75, 1.5, 0.28, [{ x: 0, y: 0, w: 1.2, h: 1.2, t: 'yuvarlak', n: 14 }], i % 2 ? tas : koyu, TS), -3.25 + i * 0.81, 0, 0, P / 2));
    bk.add(koy(IZ.kutu(2.5, 0.16, 1.85, tas, ML), -2.05, 1.5, 0));
    for (let i = 0; i < 9; i++) bk.add(koy(IZ.pahli(0.3 + r() * 0.3, 0.12 + r() * 0.24, 0.3 + r() * 0.2, 0.03, i % 2 ? tas : koyu, ML), -3.0 + r() * 2.0, 1.66, (r() - 0.5) * 1.3, r()));
    bk.add(koy(golgesiz(IZ.kutu(0.05, 0.7, 0.9, '#6a5638', { isik: '#ffb85a', guc: 0.8 })), -3.44, 0.1, 0));
    g.add(koy(bk, -1.95, 0.12, 2.85));

    // Faustina Kapısı: ikiz kemer, kilit taşında imparatoriçe portresi
    const f = new THREE.Group();
    f.add(IZ.kutu(2.9, 0.1, 0.9, '#c8bda5', TS));
    f.add(koy(duvar(2.6, 2.25, 0.5, [-0.62, 0.62].map((x) => ({ x, y: 0, w: 0.84, h: 1.72, t: 'yuvarlak', n: 14 })), mermer, TS), 0, 0.1, 0));
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      for (const x of [-0.62, 0.62]) {
        p.add(koy(silme(0.84, 1.72, 'yuvarlak', 0.05, 0.05, '#cdc3ad', null, 14), x, 0.1, 0.24));
        p.add(koy(silme(0.94, 1.77, 'yuvarlak', 0.05, 0.08, mermer, null, 14), x, 0.1, 0.24));
        p.add(koy(IZ.pahli(0.2, 0.26, 0.1, 0.03, mermer), x, 1.72, 0.29));
        const b = IZ.kure(0.1, '#cdc3ad');
        b.scale.set(0.85, 1.15, 0.6);
        p.add(koy(b, x, 1.9, 0.36));
        p.add(koy(golgesiz(IZ.kure(0.07, '#b9ad95')), x, 2.0, 0.34));
      }
      for (const x of [-1.2, 0, 1.2]) {
        p.add(koy(IZ.kutu(0.18, 1.3, 0.09, mermer), x, 0.1, 0.27));
        p.add(koy(IZ.kutu(0.26, 0.09, 0.16, '#c8bda5'), x, 1.4, 0.27));
      }
      p.rotation.y = s > 0 ? 0 : P;
      f.add(p);
    }
    f.add(koy(IZ.pahli(2.8, 0.16, 0.7, 0.04, mermer, MR), 0, 2.35, 0));
    f.add(koy(IZ.pahli(1.5, 0.26, 0.5, 0.04, '#c8bda5', TS), -0.5, 2.51, 0));
    g.add(koy(f, 3.75, 0.12, 2.6, -0.12));

    // Kazı alanından dizili mimari parçalar
    for (let i = 0; i < 16; i++) g.add(koy(IZ.pahli(0.22 + r() * 0.4, 0.14 + r() * 0.2, 0.2 + r() * 0.2, 0.03, i % 2 ? mermer : '#c8bda5', MR), 1.9 + (i % 6) * 0.55, 0.12, -1.5 + Math.floor(i / 6) * 0.55, r() * 0.6));
    [[3.4, 0.9, 0.3], [-1.9, 0.9, -0.5], [0.2, 0.5, 1.2]].forEach(([x, z, ry]) => {
      const t = dilimli([[0, 0], [0.2, 0], [0.2, 1.0], [0, 1.0]], 14, 0.08, mermer, MR), k = new THREE.Group();
      t.rotation.z = P / 2;
      k.add(koy(t, 0.5, 0.2, 0));
      g.add(koy(k, x, 0.14, z, ry));
    });
    // Bilgi panosu, ziyaretçiler, selviler
    g.add(koy(IZ.silindir(0.03, 0.03, 0.6, 5, '#6d747a'), 5.3, 0.12, 1.2));
    g.add(koy(IZ.pahli(0.6, 0.36, 0.04, 0.015, '#4a5a63'), 5.3, 0.68, 1.2, -0.4));
    kisi(g, 2.5, 0.12, 1.2, '#5b6f86');
    kisi(g, 4.8, 0.12, 1.3, '#8a5d58');
    selvi(g, 5.35, 0.12, -0.5, 1.0);
    selvi(g, -5.35, 0.12, 0.7, 1.1);
    selvi(g, -5.35, 0.12, -1.6, 0.9);
    return g;
  }

  // ---------- Kadifekale ----------
  function kadifekale() {
    const g = new THREE.Group(), r = sacici(77);
    const tas = '#b0a284', koyu = '#998b6d', acik = '#c3b596', tug = '#9b6a54';
    const ML = { doku: 'moloz' }, TS = { doku: 'tas' };
    const R = 6.2, apR = R * Math.cos(P / 8), en = 2 * R * Math.sin(P / 8);

    // Mazgallı sur parçası; h2 verilirse üst kenar o yüksekliğe doğru yıkıktır
    function sur(w, h, h2) {
      const s = new THREE.Group(), ust = [], yikik = h2 !== undefined;
      if (yikik) {
        for (let i = 0; i < 12; i++) { const y = h + ((h2 - h) * i) / 11 + (r() - 0.5) * 0.4; ust.push([-w / 2 + (i * w) / 12, y], [-w / 2 + ((i + 0.85) * w) / 12, y - 0.06]); }
        ust.push([w / 2, h2 * 0.8]);
      } else {
        const n = Math.round(w / 0.56), a = w / n;
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + i * a;
          ust.push([x, h], [x + a * 0.2, h], [x + a * 0.2, h + 0.3], [x + a * 0.5, h + 0.4], [x + a * 0.8, h + 0.3], [x + a * 0.8, h]);
        }
        ust.push([w / 2, h]);
      }
      s.add(koy(ag(cikar(sekil([[-w / 2, 0]].concat(ust, [[w / 2, 0]])), 0.32), tas, ML), 0, 0, 0.1));
      // İç kademe (seğirdim yolu), tuğla hatıllar, kesme taş kaide
      s.add(koy(IZ.kutu(w, Math.max(0.3, (yikik ? h2 * 0.7 : h) - 0.34), 0.5, koyu, ML), 0, 0, -0.16));
      if (!yikik) for (const y of [0.75, 0.84, 1.5, 1.59]) s.add(koy(golgesiz(IZ.kutu(w, 0.04, 0.03, tug)), 0, y, 0.42));
      s.add(koy(IZ.kutu(w, 0.3, 0.98, koyu, TS), 0, 0, 0.03));
      return s;
    }
    const boy = [[2.1], [2.1], [2.0, 0.8], [2.1], [2.1], [1.1, 0.5], [1.7], [2.1]];
    yuzler(g, 8, 0, (p, i) => {
      // Yerel +z dışarı; i = 4 kuzeydeki kapı
      if (i !== 4) { p.add(koy(sur(en, boy[i][0], boy[i][1]), 0, 0, apR)); return; }
      for (const s of [-1, 1]) p.add(koy(sur(en / 2 - 0.9, 2.1), s * (en / 4 + 0.45), 0, apR));
      const k = new THREE.Group();
      cephe(k, 2.1, 2.7, 0.95, [{ x: 0, y: 0, w: 1.0, h: 1.8, t: 'yuvarlak', ic: 'bos', n: 12 }], acik, TS);
      for (const s of [-1, 1]) almasik(k, 0, 0, s > 0 ? 0.46 : -0.51, 1.0, 1.8, 'yuvarlak', 0.17, 0.05, tug, acik, 12);
      k.add(koy(IZ.kutu(2.2, 0.1, 1.05, koyu), 0, 2.3, 0));
      for (const x of [-0.84, -0.28, 0.28, 0.84]) for (const s of [-1, 1]) k.add(koy(IZ.pahli(0.34, 0.36, 0.26, 0.05, tas), x, 2.7, s * 0.34));
      p.add(koy(k, 0, 0, apR));
    });
    // Burçlar: sekizgen büyükler, arada yuvarlaklar
    yuzler(g, 8, P / 8, (p, i) => {
      if (i === 5) {
        // Yıkık burç
        for (let k = 0; k < 9; k++) p.add(koy(IZ.pahli(0.5, 0.35 + r() * 1.2, 0.45, 0.08, k % 2 ? koyu : tas, ML), Math.sin(k * 0.7) * 0.65, 0, R + Math.cos(k * 0.7) * 0.65, k * 0.7));
        return;
      }
      const b = i % 2 === 0, br = b ? 1.02 : 0.78, h = b ? 3.2 : 2.6, n = b ? 8 : 18, d = b ? P / 8 : 0;
      p.add(koy(IZ.silindir(br * 1.14, br * 1.24, 0.4, n, koyu, TS), 0, 0, R, d));
      p.add(koy(IZ.silindir(br, br * 1.1, h, n, tas, ML), 0, 0, R, d));
      for (const y of [0.85, 0.94, 1.75, 1.84]) { const t = br * (1.1 - (0.1 * y) / h) + 0.02; p.add(koy(golgesiz(IZ.silindir(t, t, 0.045, n, tug)), 0, y, R, d)); }
      p.add(koy(IZ.silindir(br * 1.2, br * 1.02, 0.26, n, acik, TS), 0, h, R, d));
      p.add(koy(IZ.silindir(br * 1.2, br * 1.2, 0.1, n, tas), 0, h + 0.26, R, d));
      const mz = new THREE.Group();
      yuzler(mz, 8, 0, (q) => q.add(koy(IZ.pahli(b ? 0.42 : 0.34, 0.36, 0.22, 0.05, koyu, ML), 0, 0, br * 1.2 * 0.92 - 0.1)));
      p.add(koy(mz, 0, h + 0.36, R));
      const mg = new THREE.Group();
      for (const a of [-1, 0, 1]) {
        const q = new THREE.Group();
        q.add(koy(dolgu(0.11, 0.55, 'yuvarlak', '#3a3226', null, 4), 0, 2.0, br * (b ? 0.985 : 1.055)));
        q.rotation.y = (a * P) / 4;
        mg.add(q);
      }
      p.add(koy(mg, 0, 0, R));
      if (i === 2) {
        direk(p, 0, h + 0.36, R, 2.3, 1.45);
      }
      // Suru gece aydınlatan projektörler
      p.add(koy(IZ.pahli(0.18, 0.12, 0.14, 0.02, '#ffe3b0', { isik: '#ffc675', guc: 1.4 }), 0, 0.02, R - br * 1.35));
    });
    // Eteklerde kayalar ve maki
    for (let i = 0; i < 26; i++) {
      const a = (i + r()) * (2 * P / 26);
      if (Math.abs(a - P) < 0.25) continue;
      const maki = i % 3 === 0, k = IZ.kure(0.2 + r() * 0.24, maki ? '#5f6e44' : i % 2 ? '#8f8369' : '#7f745d', { doku: maki ? 'yaprak' : 'moloz' });
      k.scale.set(1.2, 0.7, 1);
      g.add(koy(k, Math.sin(a) * 7.05, 0.05, Math.cos(a) * 7.05, r() * 3));
    }

    // İç avlu: patika, sütunlu Bizans sarnıcı, cami kalıntısı
    g.add(koy(golgesiz(IZ.kutu(1.0, 0.04, 5.0, '#b3a78f', { doku: 'parke' })), 0, 0, -3.2));
    const s = new THREE.Group();
    s.add(IZ.kutu(4.4, 0.12, 2.9, koyu, ML));
    s.add(koy(golgesiz(IZ.kutu(4.0, 0.02, 2.5, '#574d3b')), 0, 0.12, 0));
    for (const [w, d, x, z] of [[4.4, 0.24, 0, 1.4], [0.24, 2.5, -2.08, 0], [0.24, 2.5, 2.08, 0]]) s.add(koy(IZ.kutu(w, 1.1, d, tas, ML), x, 0, z));
    for (const z of [-1.0, -0.4, 0.2, 0.8]) {
      s.add(koy(duvar(3.9, 0.56, 0.16, dizi(7, 0.55, { y: 0, w: 0.42, h: 0.34, t: 'yuvarlak', n: 6 }), acik, TS), 0, 0.68, z));
      for (let k = 0; k < 8; k++) s.add(koy(sutun(0.05, 0.56, acik, 6), (k - 3.5) * 0.55, 0.12, z));
    }
    s.add(koy(IZ.kutu(1.9, 0.12, 1.0, koyu, ML), -1.0, 1.24, 0.5));
    g.add(koy(s, -1.2, 0, 1.3, 0.1));
    const c = new THREE.Group();
    c.add(IZ.kutu(2.2, 0.1, 2.0, koyu, ML));
    c.add(koy(duvar(2.2, 1.3, 0.24, [-0.6, 0.6].map((x) => ({ x, y: 0, w: 0.5, h: 0.95, t: 'sivri' })), acik, TS), 0, 0.1, 0.9));
    c.add(koy(duvar(1.7, 1.0, 0.24, [{ x: 0, y: 0, w: 0.5, h: 0.8, t: 'sivri' }], tas, ML), 0.98, 0.1, -0.1, P / 2));
    c.add(koy(IZ.kutu(0.24, 0.55, 1.6, tas, ML), -0.98, 0.1, 0));
    g.add(koy(c, 3.0, 0, -1.4, -0.35));
    // Çamlar, seyir köşesi
    [[-3.6, -2.0, 1.1], [2.2, 3.4, 1.35], [-2.3, -3.6, 0.9], [-3.4, 3.7, 1.1], [3.9, 1.6, 1.0], [0.6, 4.1, 0.95]].forEach(([x, z, q]) => cam(g, x, z, q, '#47613c'));
    bank(g, 2.3, 0, -3.9, 0.6);
    bank(g, -1.4, 0, -3.0, -0.3);
    kisi(g, 0.3, 0.04, -2.2, '#5b6f86');
    kisi(g, -0.2, 0.04, -3.9, '#8a5d58');
    lamba(g, 1.0, 0, -4.4, 1.2);
    lamba(g, -1.0, 0, -4.4, 1.2);
    return g;
  }

  // ---------- Pasaport İskelesi ----------
  function pasaport() {
    const g = new THREE.Group();
    const duvarR = '#dfd3bb', tas = '#c2b595', cini = '#4b8791', soz = '#e6dfcf';
    g.add(koy(IZ.kutu(7, 0.5, 5.6, '#a39c8d', { doku: 'tas' }), 0, -0.52, 0));
    g.add(koy(IZ.kutu(7, 0.03, 5.6, '#b3a78f', { doku: 'parke' }), 0, -0.02, 0));
    g.add(koy(IZ.kutu(5, 0.3, 1.8, '#94806a', { doku: 'ahsap' }), -5.5, -0.45, 0));
    for (const x of [-7.6, -6.2, -4.8]) for (const z of [-0.75, 0.75]) g.add(koy(IZ.silindir(0.12, 0.14, 1.5, 8, '#6a655b'), x, -1.6, z));
    // İki kanat: sivri kemerli üçlü pencereler, çini pano kuşağı, geniş ahşap saçak
    for (const s of [-1, 1]) {
      const k = new THREE.Group(), pen = dizi(3, 1.4, { y: 0.4, w: 0.72, h: 1.0, t: 'sivri', s: tas, sk: 0.08, kayit: soz, n: 10 });
      k.add(bina(4.6, 1.9, 1.95, 0.16, { g: pen, d: [{ x: 0, y: 0.4, w: 0.72, h: 1.0, t: 'sivri', s: tas, sk: 0.08, kayit: soz, n: 10 }], b: [{ x: 0, y: 0.4, w: 0.72, h: 1.0, t: 'sivri', s: tas, sk: 0.08, kayit: soz, n: 10 }] }, duvarR, { doku: 'siva' }));
      k.add(koy(IZ.kutu(4.66, 0.26, 2.01, tas, { doku: 'tas' }), 0, 0, 0));
      k.add(koy(golgesiz(IZ.kutu(4.63, 0.16, 1.98, cini, { puruz: 0.35 })), 0, 1.58, 0));
      for (let i = 0; i < 15; i++) {
        const m = golgesiz(ag(new THREE.CircleGeometry(0.065, 4), i % 2 ? '#dfe4dc' : '#31566f'));
        k.add(koy(m, (i - 7) * 0.31, 1.66, 1.0));
      }
      // Eliböğründe saçak payandaları
      for (let i = 0; i < 8; i++) k.add(cubuk([(i - 3.5) * 0.62, 1.5, 0.98], [(i - 3.5) * 0.62, 1.88, 1.3], 0.025, AHSAP));
      k.add(koy(kirmaCati(5.4, 0.85, 2.75, KIREMIT, AHSAP), 0, 1.9, 0));
      g.add(koy(k, 0, 0, s * 1.75, s > 0 ? 0 : P));
    }
    // Orta giriş kütlesi
    const kapi = [{ x: 0, y: 0, w: 1.0, h: 1.72, t: 'sivri', ic: 'kapi', s: tas, sk: 0.12, n: 12 }].concat(dizi(3, 0.52, { y: 2.42, w: 0.32, h: 0.6, t: 'sivri', s: tas, sk: 0.04, n: 8 }));
    const tepe = dizi(5, 0.84, { y: 2.74, w: 0.36, h: 0.4, t: 'basik', s: tas, sk: 0.04, n: 5 });
    g.add(koy(bina(4.86, 3.25, 2.3, 0.18, { d: kapi, b: kapi, g: tepe, k: tepe }, duvarR, { doku: 'siva' }), 0, 0, 0));
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      for (const z of [-1.0, 1.0]) p.add(koy(IZ.kutu(0.26, 3.25, 0.1, tas), z, 0, 2.45));
      p.add(koy(golgesiz(IZ.kutu(1.7, 0.24, 0.04, cini, { puruz: 0.35 })), 0, 2.04, 2.44));
      for (let i = 0; i < 6; i++) p.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.085, 4), i % 2 ? '#dfe4dc' : '#31566f')), (i - 2.5) * 0.28, 2.16, 2.465));
      p.add(koy(IZ.kutu(2.3, 0.07, 0.12, tas), 0, 1.92, 2.45));
      p.rotation.y = (s * P) / 2;
      g.add(p);
    }
    for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) for (const s of [-1, 1]) g.add(cubuk([x, 2.95, s * 1.15], [x, 3.22, s * 1.45], 0.025, AHSAP));
    g.add(koy(kirmaCati(5.6, 1.05, 3.1, KIREMIT, AHSAP), 0, 3.25, 0));
    direk(g, 0, 4.25, 0, 1.6, 0.95);
    // İskele tabelası
    g.add(koy(IZ.pahli(0.05, 0.24, 1.5, 0.02, '#323c42'), 2.52, 1.7, 0));
    for (let i = 0; i < 8; i++) g.add(koy(golgesiz(IZ.kutu(0.02, 0.11, 0.1, '#ffe9b8', { isik: '#ffdf8a' })), 2.555, 1.765, (i - 3.5) * 0.17));
    // Giriş saçağı (kara tarafı)
    g.add(koy(IZ.kutu(0.75, 0.06, 1.9, '#5b6b69'), 2.85, 1.98, 0));
    for (const z of [-0.85, 0.85]) g.add(koy(IZ.silindir(0.03, 0.03, 1.98, 6, '#5b6b69'), 3.15, 0, z));
    for (const z of [-2.0, 2.0]) {
      bank(g, 3.05, 0, z, P / 2);
      lamba(g, 3.3, 0, z * 1.28, 1.4);
      lamba(g, -3.3, 0, z * 1.28, 1.4);
    }

    // Körfez vapuru
    const v = new THREE.Group(), gv = (o, u) => [[-2.0, -o], [1.0, -o], [1.75, -o * 0.55], [u, 0], [1.75, o * 0.55], [1.0, o], [-2.0, o]];
    v.add(IZ.kabarik(gv(0.68, 2.1), 0.3, '#34495a'));
    v.add(koy(IZ.kabarik(gv(0.76, 2.25), 0.36, '#e4e3dc'), 0, 0.3, 0));
    v.add(koy(IZ.kutu(2.9, 0.62, 1.2, '#eeede6'), -0.35, 0.66, 0));
    v.add(koy(golgesiz(IZ.kutu(2.7, 0.28, 1.24, CAM, ISIK)), -0.35, 0.84, 0));
    for (let i = 0; i < 10; i++) v.add(koy(golgesiz(IZ.kutu(0.05, 0.3, 1.27, '#eeede6')), -1.65 + i * 0.29, 0.83, 0));
    v.add(koy(IZ.kutu(3.2, 0.06, 1.4, '#d5d3c8'), -0.35, 1.28, 0));
    v.add(koy(IZ.pahli(0.8, 0.46, 0.9, 0.05, '#eeede6'), 0.75, 1.34, 0));
    v.add(koy(golgesiz(IZ.kutu(0.83, 0.2, 0.82, CAM, ISIK)), 0.75, 1.5, 0));
    v.add(koy(IZ.torna([[0.2, 0], [0.18, 0.55], [0.2, 0.55], [0.2, 0.7], [0.14, 0.7]], 12, '#b98a45'), -0.4, 1.34, 0));
    for (const s of [-1, 1]) {
      v.add(koy(golgesiz(IZ.kutu(2.4, 0.025, 0.025, '#8b8f90')), -0.75, 1.6, s * 0.66));
      for (let i = 0; i < 9; i++) v.add(koy(golgesiz(IZ.kutu(0.02, 0.28, 0.02, '#8b8f90')), -1.95 + i * 0.3, 1.33, s * 0.66));
      for (const x of [-1.2, 0.2]) v.add(koy(golgesiz(ag(new THREE.TorusGeometry(0.11, 0.035, 5, 10), '#b05340')), x, 0.52, s * 0.78));
    }
    for (let i = 0; i < 4; i++) v.add(koy(IZ.kutu(0.1, 0.16, 0.9, AHSAP), -1.7 + i * 0.32, 1.34, 0));
    v.add(koy(IZ.silindir(0.015, 0.02, 1.0, 5, '#8b8f90'), 1.0, 1.8, 0));
    g.add(koy(v, -5.5, -0.95, -1.9));
    // İskele: babalar, korkuluk, iskele tahtası, yolcular
    for (const x of [-7.7, -6.2, -4.6]) g.add(koy(IZ.torna([[0.1, 0], [0.07, 0.06], [0.07, 0.18], [0.12, 0.22], [0.1, 0.28], [0, 0.3]], 9, '#3a3d3f'), x, -0.15, -0.74));
    for (const y of [0.1, 0.35]) g.add(koy(golgesiz(IZ.kutu(4.6, 0.03, 0.03, '#5b6b69')), -5.6, y, 0.85));
    for (let x = -7.9; x <= -3.3; x += 0.65) g.add(koy(IZ.kutu(0.035, 0.52, 0.035, '#5b6b69'), x, -0.15, 0.85));
    g.add(koy(IZ.kutu(0.5, 0.04, 0.6, AHSAP), -5.2, -0.12, -1.05));
    kisi(g, -4.6, -0.15, 0.2, '#5b6f86');
    kisi(g, -5.6, -0.15, 0.3, '#8a5d58');
    kisi(g, 2.95, 0, 1.0, '#8f7f58');
    return g;
  }

  // ---------- Aziz Polikarp Kilisesi ----------
  function polikarp() {
    const g = new THREE.Group();
    const duvarR = '#d9ccb0', tas = '#bfb091', soz = '#e2dac8', S = { doku: 'siva' }, TS = { doku: 'tas' };
    const camlar = ['#4a5f74', '#6b4a4a', '#5a6448'];
    // Yan nefler
    const yanP = dizi(5, 1.28, { y: 0.62, w: 0.46, h: 1.05, t: 'yuvarlak', s: soz, sk: 0.06, n: 8 }).map((q, i) => Object.assign(q, { renk: camlar[i % 3], kayit: '#8a8574' }));
    g.add(koy(bina(5.6, 2.05, 6.6, 0.18, { d: yanP, b: yanP, k: [-2.2, 2.2].map((x) => ({ x, y: 0.62, w: 0.46, h: 1.05, t: 'yuvarlak', s: soz, renk: camlar[0], n: 8 })) }, duvarR, S), 0, 0, 0.6));
    g.add(koy(IZ.kutu(5.68, 0.34, 6.68, tas, TS), 0, 0, 0.6));
    for (const s of [-1, 1]) {
      // Tek yöne eğimli yan nef çatısı
      const q = [[s * 3.0, 2.1, -2.9], [s * 3.0, 2.1, 4.1], [s * 1.6, 2.62, 4.1], [s * 1.6, 2.62, -2.9]];
      g.add(dortgenler([s > 0 ? q.slice().reverse() : q], KIREMIT, { doku: 'kiremit' }));
      g.add(koy(IZ.kutu(1.36, 0.09, 7.0, soz), s * 2.3, 2.02, 0.6));
      for (const z of [-2.62, 3.82]) g.add(dortgenler([[[s * 2.8, 2.08, z], [s * 1.7, 2.08, z], [s * 1.7, 2.58, z]], [[s * 1.7, 2.58, z], [s * 1.7, 2.08, z], [s * 2.8, 2.08, z]]], duvarR, S));
      for (const z of [-2.6, -1.32, -0.04, 1.24, 2.52, 3.8]) {
        g.add(koy(IZ.kutu(0.3, 1.5, 0.28, tas, TS), s * 2.93, 0, z));
        g.add(koy(IZ.besikCati(0.3, 0.26, 0.28, tas), s * 2.93, 1.5, z));
      }
    }
    // Orta nef, tepe pencereleri, beşik çatı
    const ust = dizi(5, 1.28, { y: 2.78, w: 0.36, h: 0.54, t: 'yuvarlak', s: soz, sk: 0.05, n: 8, renk: camlar[0] });
    g.add(koy(bina(3.4, 3.55, 7.4, 0.16, { d: ust, b: ust }, duvarR, S), 0, 0, 0.6));
    for (const s of [-1, 1]) for (let i = 0; i < 24; i++) g.add(koy(golgesiz(IZ.kutu(0.12, 0.09, 0.12, soz)), s * 1.76, 3.44, -2.9 + i * 0.304));
    for (const z of [-3.02, 4.22]) g.add(koy(IZ.besikCati(3.4, 1.24, 0.16, duvarR, S), 0, 3.55, z));
    g.add(koy(besik(4.0, 1.42, 7.3, KIREMIT), 0, 3.54, 0.6));
    // Apsis
    g.add(koy(IZ.silindir(1.42, 1.46, 2.6, 20, duvarR, S), 0, 0, 4.3));
    g.add(koy(IZ.silindir(1.54, 1.5, 0.1, 20, soz), 0, 2.6, 4.3));
    g.add(koy(IZ.koni(1.62, 0.85, 20, KIREMIT, { doku: 'kiremit' }), 0, 2.7, 4.3));
    for (const a of [-0.8, 0, 0.8]) {
      const p = new THREE.Group();
      p.add(koy(dolgu(0.36, 1.0, 'yuvarlak', camlar[1], ISIK, 8), 0, 0.95, 1.47));
      p.add(koy(silme(0.36, 1.0, 'yuvarlak', 0.07, 0.07, soz, null, 8), 0, 0.95, 1.43));
      p.rotation.y = a;
      g.add(koy(p, 0, 0, 4.3));
    }

    // Çan kulesi: kapı, gül pencere, niş heykeli, çan katı
    const k = new THREE.Group();
    const yanK = [{ x: 0, y: 2.7, w: 0.42, h: 1.0, t: 'yuvarlak', s: soz, renk: camlar[0], n: 8 }];
    k.add(bina(1.9, 5.2, 1.9, 0.18, { k: [{ x: 0, y: 0, w: 0.86, h: 1.62, t: 'yuvarlak', ic: 'kapi', s: soz, sk: 0.1, n: 12 }], d: yanK, b: yanK }, duvarR, S));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 14; i++) k.add(koy(IZ.kutu(i % 2 ? 0.2 : 0.3, 0.33, i % 2 ? 0.3 : 0.2, tas), sx * 0.88, i * 0.37, sz * 0.88));
    for (const y of [2.5, 4.35]) k.add(koy(IZ.pahli(2.04, 0.1, 2.04, 0.03, soz), 0, y, 0));
    const on = new THREE.Group();
    const gul = IZ.silindir(0.4, 0.4, 0.04, 20, camlar[0], ISIK);
    gul.rotation.x = P / 2;
    on.add(koy(gul, 0, 3.55, 0.95));
    on.add(koy(ag(new THREE.TorusGeometry(0.43, 0.06, 6, 20), soz), 0, 3.55, 0.98));
    for (let i = 0; i < 6; i++) { const c = golgesiz(ag(new THREE.BoxGeometry(0.03, 0.8, 0.03), soz)); c.rotation.z = (i * P) / 6; on.add(koy(c, 0, 3.55, 0.99)); }
    on.add(koy(silme(1.06, 1.9, 'yuvarlak', 0.08, 0.05, tas, null, 12), 0, 0, 0.94));
    on.add(koy(dolgu(0.34, 0.56, 'yuvarlak', '#9a8d74', null, 8), 0, 2.72, 0.965));
    on.add(koy(IZ.torna([[0.08, 0], [0.09, 0.05], [0.07, 0.24], [0.09, 0.3], [0.03, 0.36], [0.05, 0.42], [0, 0.48]], 7, MERMER), 0, 2.72, 1.02));
    on.add(koy(IZ.kutu(0.44, 0.07, 0.2, soz), 0, 2.65, 1.0));
    on.rotation.y = P;
    k.add(on);
    k.add(koy(IZ.pahli(2.16, 0.18, 2.16, 0.05, soz), 0, 5.2, 0));
    const ac = [{ x: 0, y: 0, w: 0.72, h: 1.08, t: 'yuvarlak', ic: 'bos', s: soz, n: 10 }];
    k.add(koy(bina(1.6, 1.4, 1.6, 0.2, { k: ac, g: ac, d: ac, b: ac }, duvarR, S), 0, 5.38, 0));
    k.add(koy(IZ.torna([[0.3, 0], [0.26, 0.07], [0.18, 0.24], [0.15, 0.4], [0, 0.48]], 14, '#6b5a35', TUNC), 0, 5.75, 0));
    k.add(koy(IZ.kutu(1.3, 0.08, 0.08, AHSAP), 0, 6.24, 0));
    k.add(koy(IZ.pahli(1.82, 0.12, 1.82, 0.04, soz), 0, 6.78, 0));
    k.add(koy(IZ.torna([[1.34, 0], [1.26, 0.08], [0.78, 0.6], [0.3, 1.25], [0, 1.62]], 4, KIREMIT, { doku: 'kiremit' }), 0, 6.9, 0, P / 4));
    k.add(koy(IZ.kure(0.1, ALTIN), 0, 8.5, 0));
    k.add(koy(IZ.kutu(0.05, 0.6, 0.05, ALTIN), 0, 8.55, 0));
    k.add(koy(IZ.kutu(0.34, 0.05, 0.05, ALTIN), 0, 8.92, 0));
    g.add(koy(k, 0, 0, -3.6));
    // Giriş basamakları, avlu duvarı, bahçe
    for (let i = 0; i < 2; i++) g.add(koy(IZ.kutu(1.7 - i * 0.3, 0.07, 0.6 - i * 0.2, '#c6bfb0', { doku: 'mermer' }), 0, i * 0.07, -4.82 + i * 0.08));
    for (const s of [-1, 1]) {
      g.add(koy(IZ.pahli(0.12, 0.2, 0.12, 0.03, '#fff3c4', { isik: '#ffdf8a' }), s * 0.7, 1.5, -4.64));
      g.add(koy(IZ.kutu(1.6, 0.5, 0.14, tas, TS), s * 2.1, 0, -4.7));
      for (let i = 0; i < 9; i++) g.add(koy(golgesiz(IZ.kutu(0.022, 0.42, 0.022, '#3b4046')), s * (1.4 + i * 0.175), 0.5, -4.7));
      g.add(koy(golgesiz(IZ.kutu(1.6, 0.03, 0.03, '#3b4046')), s * 2.1, 0.84, -4.7));
    }
    selvi(g, -2.4, 0, -3.8, 1.0);
    selvi(g, 2.4, 0, -3.8, 1.1);
    selvi(g, 2.5, 0, 5.0, 0.9);
    kisi(g, 0.6, 0, -5.2, '#5b6f86');
    return g;
  }

  // ---------- Atatürk Anıtı ----------
  // Atın başı yerel -z yönüne (veride batıya, denize) bakar.
  function ataturkAniti() {
    const g = new THREE.Group();
    const afyon = '#a57b70', afyonAcik = '#b38b80', afyonKoyu = '#936a60', b = '#5f5138', bk = '#463b28';
    const MR = { doku: 'mermer' }, gri = '#cfc8ba';
    // Meydan döşemesi: iç içe halkalar ve ışınsal derzler
    g.add(IZ.silindir(4.6, 4.8, 0.12, 40, '#b9b2a3', MR));
    g.add(koy(golgesiz(IZ.silindir(3.9, 3.9, 0.02, 40, '#a1816f', MR)), 0, 0.12, 0));
    g.add(koy(golgesiz(IZ.silindir(3.6, 3.6, 0.04, 40, gri, MR)), 0, 0.12, 0));
    yuzler(g, 16, 0, (p) => p.add(koy(golgesiz(IZ.kutu(0.05, 0.02, 1.0, '#a1816f')), 0, 0.15, 3.05)));
    // Zincirli babalar
    yuzler(g, 16, P / 16, (p) => {
      p.add(koy(IZ.torna([[0.08, 0], [0.06, 0.06], [0.05, 0.38], [0.08, 0.42], [0.06, 0.5], [0, 0.54]], 8, '#3f4447'), 0, 0.12, 4.1));
      const u = 2 * 4.1 * Math.tan(P / 16), l = [];
      for (let i = 0; i <= 6; i++) l.push([-Math.sin((P / 8) * (i / 6)) * 4.1, 0.55 - Math.sin((P * i) / 6) * 0.14 * u, Math.cos((P / 8) * (i / 6)) * 4.1]);
      for (let i = 0; i < 6; i++) p.add(golgesiz(cubuk(l[i], l[i + 1], 0.013, '#3f4447')));
    });
    // Çiçek tarhları
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      g.add(koy(IZ.kutu(1.0, 0.1, 1.0, afyonAcik, MR), sx * 2.62, 0.12, sz * 2.62, P / 4));
      g.add(koy(golgesiz(IZ.kutu(0.86, 0.13, 0.86, '#5f7843', { doku: 'cim' })), sx * 2.62, 0.12, sz * 2.62, P / 4));
      for (let k = 0; k < 9; k++) {
        const u = (Math.floor(k / 3) - 1) * 0.25, v = ((k % 3) - 1) * 0.25;
        g.add(koy(golgesiz(IZ.kure(0.075, k % 2 ? '#d9d4c8' : '#9c3f38')), sx * 2.62 + (u + v) * 0.7, 0.28, sz * 2.62 + (u - v) * 0.7));
      }
    }
    // Basamaklı taban, kırmızı Afyon mermeri kaide
    [[3.9, 5.0], [3.45, 4.55], [3.0, 4.1]].forEach(([w, d], i) => g.add(koy(IZ.pahli(w, 0.2, d, 0.02, i % 2 ? gri : '#bdb5a6', MR), 0, 0.12 + i * 0.2, 0)));
    g.add(koy(IZ.pahli(2.5, 0.5, 3.6, 0.04, afyonKoyu, MR), 0, 0.72, 0));
    g.add(koy(IZ.pahli(2.2, 0.14, 3.3, 0.05, afyonAcik, MR), 0, 1.22, 0));
    g.add(koy(IZ.kutu(1.8, 2.2, 2.9, afyon, MR), 0, 1.34, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(koy(IZ.pahli(0.2, 2.18, 0.2, 0.03, afyonKoyu, MR), sx * 0.84, 1.35, sz * 1.39));
    g.add(koy(IZ.pahli(2.0, 0.14, 3.1, 0.04, afyonAcik, MR), 0, 3.54, 0));
    g.add(koy(IZ.pahli(2.24, 0.14, 3.34, 0.05, afyon, MR), 0, 3.68, 0));
    g.add(koy(IZ.pahli(1.9, 0.12, 3.0, 0.03, afyonAcik, MR), 0, 3.82, 0));

    // Kabartma eri: sırtında çanta, omzunda tüfek (yüzü +z)
    function er(p, x, y, z, s, tur) {
      const e = new THREE.Group();
      for (const q of [-1, 1]) e.add(loft([[q * 0.05, 0, 0.03 * q * (tur % 2 ? 1 : -1), 0.03, 0.045], [q * 0.05, 0.14, 0.03 * q, 0.035, 0.04], [q * 0.04, 0.36, 0, 0.05, 0.055]], 6, b, TUNC));
      e.add(loft([[0, 0.3, 0, 0.1, 0.07], [0, 0.42, 0, 0.08, 0.06], [0, 0.6, 0.01, 0.11, 0.07], [0, 0.68, 0.01, 0.06, 0.05], [0, 0.72, 0.01, 0.035, 0.035]], 8, b, TUNC));
      e.add(koy(IZ.kure(0.062, b, TUNC), 0, 0.77, 0.02));
      e.add(koy(IZ.silindir(0.055, 0.066, 0.075, 7, bk, TUNC), 0, 0.79, 0.015));
      if (tur === 2) {
        // Sancaktar
        e.add(cubuk([0.12, 0.2, 0.06], [0.16, 1.22, 0.06], 0.012, bk, TUNC));
        e.add(dortgenler([[[0.16, 1.2, 0.06], [0.14, 0.9, 0.06], [-0.24, 0.82, 0.08], [-0.2, 1.1, 0.03]]], b, TUNC));
        e.add(loft([[-0.1, 0.62, 0.02, 0.03, 0.03], [0.0, 0.52, 0.1, 0.026, 0.026], [0.12, 0.58, 0.08, 0.022, 0.022]], 6, b, TUNC));
      } else {
        e.add(cubuk([-0.13, 0.25, 0.08], [0.12, 1.0, 0.05], 0.013, bk, TUNC));
        for (const q of [-1, 1]) e.add(loft([[q * 0.11, 0.62, 0.01, 0.03, 0.03], [q * 0.13, 0.48, 0.05, 0.026, 0.026], [q * -0.0, 0.46 + q * 0.12, 0.09, 0.022, 0.022]], 6, b, TUNC));
      }
      e.scale.setScalar(s);
      p.add(koy(e, x, y, z, tur % 2 ? 0.35 : -0.3));
    }
    // Üç yüzde tunç yüksek kabartma: Kurtuluş Savaşı ve İzmir'e giriş
    [[P / 2, 0.9, 2.3], [-P / 2, 0.9, 2.3], [0, 1.45, 1.3]].forEach(([ry, z, w], n) => {
      const p = new THREE.Group();
      p.add(koy(IZ.pahli(w, 1.42, 0.06, 0.02, bk, TUNC), 0, 1.62, z + 0.02));
      p.add(koy(silme(w - 0.1, 1.32, 'duz', 0.05, 0.05, b, TUNC), 0, 1.67, z + 0.03));
      const a = n < 2 ? 6 : 3;
      for (let i = 0; i < a; i++) {
        er(p, (i - (a - 1) / 2) * 0.36, 1.7, z + 0.13, 1.0 + (i % 2) * 0.06, i === (n < 2 ? 2 : 1) ? 2 : i);
        if (i < a - 1) er(p, (i + 0.5 - (a - 1) / 2) * 0.36, 1.82, z + 0.07, 0.95, i + 3);
      }
      p.rotation.y = ry;
      g.add(p);
    });
    // Ön yüzde yazıt
    g.add(koy(IZ.pahli(1.3, 1.2, 0.05, 0.02, '#d8d1c1', MR), 0, 1.78, -1.47));
    [[2.76, 0.86], [2.6, 0.98], [2.44, 0.9], [2.28, 0.7], [1.98, 0.5]].forEach(([y, w]) => { for (let i = 0; i < Math.round(w / 0.085); i++) g.add(koy(golgesiz(IZ.kutu(0.05, 0.075, 0.02, '#5c4c3c')), (i + 0.5) * 0.085 - w / 2, y, -1.5)); });
    // Çelenkler
    for (const x of [-0.72, 0.72]) {
      const c = ag(new THREE.TorusGeometry(0.27, 0.075, 6, 16), '#4c6339', { doku: 'yaprak' });
      c.rotation.x = 0.35;
      g.add(koy(c, x, 1.03, -1.96));
      g.add(koy(IZ.kutu(0.34, 0.08, 0.03, '#a3242b'), x, 0.8, -2.08));
    }
    bayrak(g, -3.3, 3.0, 4.6);
    bayrak(g, 3.3, 3.0, 4.6);

    // ---- Tunç atlı heykel (orijin: toynak hizası) ----
    const h = new THREE.Group(), ekle = (m) => { h.add(m); return m; };
    const L = (halka, kenar, renk) => ekle(loft(halka, kenar || 8, renk || b, TUNC));
    // Gövde: sağrı, karın, göğüs
    L([[0, 1.3, 1.02, 0.06, 0.08], [0, 1.26, 0.94, 0.24, 0.26], [0, 1.2, 0.72, 0.35, 0.38], [0, 1.17, 0.42, 0.35, 0.37], [0, 1.12, 0.05, 0.32, 0.34], [0, 1.14, -0.3, 0.33, 0.37], [0, 1.18, -0.6, 0.32, 0.4], [0, 1.2, -0.82, 0.25, 0.32], [0, 1.2, -0.96, 0.1, 0.16]], 16);
    // Boyun, baş, alt çene
    L([[0, 1.28, -0.5, 0.2, 0.36], [0, 1.5, -0.72, 0.17, 0.31], [0, 1.76, -0.9, 0.135, 0.245], [0, 1.99, -1.03, 0.11, 0.19], [0, 2.14, -1.1, 0.085, 0.12], [0, 2.2, -1.12, 0.03, 0.05]], 12);
    L([[0, 2.2, -1.02, 0.05, 0.06], [0, 2.15, -1.12, 0.1, 0.13], [0, 2.05, -1.25, 0.105, 0.145], [0, 1.9, -1.39, 0.08, 0.105], [0, 1.77, -1.51, 0.062, 0.08], [0, 1.7, -1.58, 0.062, 0.075], [0, 1.66, -1.62, 0.03, 0.04]], 10);
    for (const x of [-0.07, 0.07]) L([[x, 2.2, -1.06, 0.035, 0.025], [x * 1.2, 2.3, -1.07, 0.03, 0.018], [x * 1.25, 2.38, -1.09, 0.004, 0.004]], 5);
    // Yele: üst kenar boyunca dalgalı
    L([[0, 2.28, -1.08, 0.03, 0.05], [0.02, 2.2, -0.9, 0.05, 0.09], [0.04, 2.0, -0.75, 0.055, 0.1], [0.03, 1.8, -0.62, 0.055, 0.1], [0.04, 1.6, -0.45, 0.05, 0.08], [0, 1.52, -0.32, 0.02, 0.03]], 7, bk);
    // Bacaklar: sol ön bacak kalkık
    const bacak = (n, arka) => {
      const k = arka ? [0.17, 0.115, 0.075, 0.055, 0.048, 0.062] : [0.13, 0.09, 0.07, 0.05, 0.045, 0.06];
      L(n.map((q, i) => [q[0], q[1], q[2], k[i] * 0.85, k[i] * (i < 2 ? 1.35 : 1)]), 8);
      const t = n[5];
      ekle(koy(IZ.silindir(0.06, 0.085, 0.1, 9, bk, TUNC), t[0], t[1] - 0.1, t[2]));
    };
    bacak([[0.18, 1.1, -0.64], [0.19, 0.82, -0.67], [0.19, 0.55, -0.7], [0.19, 0.36, -0.69], [0.19, 0.18, -0.68], [0.19, 0.1, -0.7]]);
    bacak([[-0.18, 1.1, -0.68], [-0.19, 0.9, -0.86], [-0.19, 0.76, -1.06], [-0.19, 0.6, -1.0], [-0.19, 0.44, -0.92], [-0.19, 0.38, -0.96]]);
    bacak([[0.19, 1.14, 0.62], [0.2, 0.84, 0.68], [0.2, 0.6, 0.86], [0.2, 0.4, 0.84], [0.2, 0.18, 0.8], [0.2, 0.1, 0.77]], true);
    bacak([[-0.19, 1.14, 0.58], [-0.2, 0.84, 0.52], [-0.2, 0.6, 0.66], [-0.2, 0.4, 0.6], [-0.2, 0.18, 0.52], [-0.2, 0.1, 0.49]], true);
    // Kuyruk
    L([[0, 1.42, 0.92, 0.05, 0.05], [0, 1.42, 1.06, 0.07, 0.07], [0, 1.24, 1.2, 0.09, 0.09], [0, 0.9, 1.26, 0.1, 0.09], [0.02, 0.6, 1.24, 0.07, 0.06], [0.03, 0.4, 1.2, 0.01, 0.01]], 8, bk);
    // Eyer örtüsü, kolan, dizginler
    L([[0, 1.18, 0.36, 0.375, 0.385], [0, 1.17, 0.05, 0.36, 0.38], [0, 1.18, -0.22, 0.37, 0.4]], 16, bk);
    L([[0, 1.53, 0.34, 0.2, 0.1], [0, 1.54, 0.05, 0.21, 0.08], [0, 1.56, -0.16, 0.14, 0.09]], 8, bk);
    for (const x of [-1, 1]) {
      ekle(cubuk([x * 0.13, 1.84, -0.4], [x * 0.09, 1.78, -1.48], 0.011, bk, TUNC));
      ekle(cubuk([x * 0.1, 2.16, -1.1], [x * 0.08, 1.76, -1.48], 0.013, bk, TUNC));
    }
    // Binici: bacaklar, çizmeler, üzengi
    for (const s of [-1, 1]) {
      L([[s * 0.1, 1.68, 0.1, 0.13, 0.13], [s * 0.28, 1.56, -0.06, 0.12, 0.13], [s * 0.4, 1.36, -0.24, 0.095, 0.1], [s * 0.42, 1.26, -0.25, 0.08, 0.085]], 8);
      L([[s * 0.42, 1.32, -0.25, 0.09, 0.09], [s * 0.44, 1.06, -0.18, 0.085, 0.09], [s * 0.44, 0.8, -0.12, 0.058, 0.062], [s * 0.44, 0.7, -0.13, 0.055, 0.065]], 8, bk);
      L([[s * 0.44, 0.7, -0.06, 0.05, 0.05], [s * 0.45, 0.69, -0.2, 0.055, 0.05], [s * 0.46, 0.67, -0.34, 0.03, 0.025]], 7, bk);
      ekle(koy(golgesiz(IZ.kutu(0.14, 0.02, 0.12, b, TUNC)), s * 0.45, 0.62, -0.2));
    }
    // Mareşal üniforması: gövde, etek, yaka, kemer
    L([[0, 1.56, 0.1, 0.24, 0.24], [0, 1.72, 0.08, 0.215, 0.19], [0, 1.86, 0.06, 0.19, 0.155], [0, 2.08, 0.03, 0.235, 0.175], [0, 2.24, 0.02, 0.25, 0.15], [0, 2.34, 0.01, 0.15, 0.11], [0, 2.4, 0.0, 0.085, 0.085]], 12);
    L([[0, 1.8, 0.07, 0.205, 0.175], [0, 1.86, 0.06, 0.2, 0.168]], 12, bk);
    L([[0, 2.36, 0.0, 0.1, 0.1], [0, 2.44, -0.01, 0.085, 0.085]], 9, bk);
    // Baş ve kalpak
    L([[0, 2.42, -0.03, 0.06, 0.06], [0, 2.48, -0.03, 0.095, 0.11], [0, 2.58, -0.01, 0.115, 0.135], [0, 2.68, 0, 0.115, 0.13], [0, 2.72, 0, 0.06, 0.07]], 10);
    ekle(koy(IZ.kutu(0.035, 0.06, 0.05, b, TUNC), 0, 2.54, -0.15));
    L([[0, 2.63, 0, 0.13, 0.15], [0, 2.74, 0.0, 0.145, 0.16], [0, 2.82, 0.01, 0.13, 0.145], [0, 2.84, 0.01, 0.07, 0.08]], 12, bk);
    // Sağ kol ileriyi (denizi) gösterir, sol kol dizginlerde
    L([[0.22, 2.24, 0.02, 0.085, 0.09], [0.32, 2.2, -0.12, 0.082, 0.085], [0.38, 2.18, -0.4, 0.068, 0.07], [0.4, 2.2, -0.7, 0.05, 0.05], [0.4, 2.21, -0.78, 0.045, 0.04], [0.4, 2.21, -0.9, 0.035, 0.025]], 8);
    L([[0.39, 2.215, -0.88, 0.014, 0.014], [0.39, 2.22, -1.02, 0.01, 0.01]], 5);
    L([[-0.22, 2.24, 0.02, 0.085, 0.09], [-0.32, 2.08, 0.05, 0.08, 0.085], [-0.35, 1.9, 0.02, 0.068, 0.07], [-0.25, 1.84, -0.2, 0.052, 0.052], [-0.12, 1.84, -0.36, 0.045, 0.045]], 8);
    // Kılıç
    L([[-0.3, 1.74, 0.0, 0.03, 0.03], [-0.42, 1.4, 0.24, 0.03, 0.022], [-0.5, 1.0, 0.56, 0.024, 0.018], [-0.52, 0.86, 0.68, 0.02, 0.015]], 6, bk);
    // At ve binici haritada seçilebilsin diye kaideye göre büyütülür
    ekle(koy(IZ.pahli(0.86, 0.06, 2.1, 0.02, bk, TUNC), 0, 0, -0.05));
    h.position.y = 3.94;
    h.scale.setScalar(1.4);
    g.add(h);
    return g;
  }

  // ---------- Hisar Camii ----------
  function hisarCamii() {
    const g = new THREE.Group();
    const tas = '#d3c5a5', koyu = '#b9a685', acik = '#e0d6c1', TS = { doku: 'tas' }, KR = { doku: 'kursun' };
    const zc = 0.9, w = 6.2, H = 3.3;
    g.add(IZ.pahli(8.4, 0.2, 9.4, 0.04, '#c6bfb0', TS));
    // Harim: iki sıra pencere (altta demir parmaklıklı dikdörtgen, üstte alçı şebekeli kemerli)
    const pen = dizi(5, 1.14, { y: 0.42, w: 0.5, h: 0.86, t: 'duz', s: acik, sk: 0.07 }).concat(dizi(5, 1.14, { y: 1.95, w: 0.46, h: 0.84, t: 'sivri', s: acik, sk: 0.06, n: 8 }));
    const son = dizi(3, 1.9, { y: 0, w: 0.76, h: 1.5, t: 'basik', ic: 'kapi', s: acik, sk: 0.1, n: 8 });
    g.add(koy(bina(w, H, w, 0.22, { g: pen, d: pen, b: pen, k: son }, tas, TS), 0, 0.2, zc));
    [0, P / 2, -P / 2].forEach((ry) => {
      const p = new THREE.Group();
      for (let k = 0; k < 5; k++) {
        const x = (k - 2) * 1.14;
        for (const t of [-0.15, -0.05, 0.05, 0.15]) p.add(koy(golgesiz(IZ.kutu(0.018, 0.86, 0.018, '#3f4447')), x + t, 0.62, w / 2 - 0.05));
        for (const yy of [0.25, 0.55]) p.add(koy(golgesiz(IZ.kutu(0.5, 0.018, 0.018, '#3f4447')), x, 0.62 + yy, w / 2 - 0.05));
        p.add(koy(silme(0.6, 0.42, 'sivri', 0.05, 0.03, koyu, null, 8), x, 1.6, w / 2 - 0.01));
        for (const t of [-0.08, 0.08]) p.add(koy(golgesiz(IZ.kutu(0.02, 0.6, 0.02, acik)), x + t, 2.15, w / 2 - 0.1));
        p.add(koy(golgesiz(IZ.kutu(0.44, 0.02, 0.02, acik)), x, 2.42, w / 2 - 0.1));
      }
      for (const yy of [0.2, 1.95]) p.add(koy(IZ.kutu(w + 0.06, yy < 1 ? 0.24 : 0.06, 0.06, koyu), 0, yy, w / 2 + 0.01));
      p.rotation.y = ry;
      g.add(koy(p, 0, 0, zc));
    });
    g.add(koy(IZ.pahli(w + 0.24, 0.1, w + 0.24, 0.03, acik), 0, 0.2 + H, zc));
    g.add(koy(IZ.pahli(w + 0.4, 0.1, w + 0.4, 0.04, koyu), 0, 0.3 + H, zc));
    g.add(koy(IZ.kutu(w + 0.1, 0.06, w + 0.1, KURSUN, KR), 0, 0.4 + H, zc));
    const yc = 0.46 + H;
    // Merkezi kubbeyi çevreleyen altı küçük kubbe (iki yanda üçer)
    for (const s of [-1, 1]) for (const z of [-2.0, 0, 2.0]) {
      g.add(koy(IZ.silindir(0.88, 0.92, 0.26, 8, tas, TS), s * 2.2, yc, zc + z, P / 8));
      g.add(koy(IZ.silindir(0.94, 0.9, 0.06, 16, koyu), s * 2.2, yc + 0.26, zc + z));
      g.add(koy(kubbe(0.86, 0.78, 20, KURSUN), s * 2.2, yc + 0.32, zc + z));
      alem(g, s * 2.2, yc + 0.98, zc + z, 0.55);
    }
    // Sekiz ayağa oturan merkezi kubbe: pencereli kasnak, ağırlık kuleleri
    g.add(koy(sekizgen(2.5, 2.62, 0.5, tas, TS), 0, yc, zc));
    g.add(koy(sekizgen(2.62, 2.56, 0.08, koyu), 0, yc + 0.5, zc));
    g.add(koy(IZ.silindir(2.2, 2.24, 0.78, 32, tas, TS), 0, yc + 0.58, zc));
    const ks = new THREE.Group();
    yuzler(ks, 16, P / 16, (p) => {
      p.add(koy(dolgu(0.32, 0.52, 'yuvarlak', CAM, ISIK, 8), 0, yc + 0.68, 2.245));
      p.add(koy(silme(0.32, 0.52, 'yuvarlak', 0.05, 0.05, acik, null, 8), 0, yc + 0.68, 2.215));
    });
    yuzler(ks, 8, P / 8, (p) => {
      p.add(koy(IZ.silindir(0.2, 0.23, 0.95, 8, tas, TS), 0, yc + 0.5, 2.36));
      p.add(koy(IZ.torna([[0.27, 0], [0.26, 0.06], [0.2, 0.22], [0.07, 0.36], [0, 0.42]], 10, KURSUN, KR), 0, yc + 1.45, 2.36));
    });
    g.add(koy(ks, 0, 0, zc));
    g.add(koy(IZ.torna([[2.24, 0], [2.36, 0.08], [2.36, 0.14], [2.2, 0.18]], 32, koyu), 0, yc + 1.36, zc));
    g.add(koy(kubbe(2.2, 0.88, 40, KURSUN), 0, yc + 1.52, zc));
    alem(g, 0, yc + 3.42, zc, 1.35);
    // Mihrap çıkıntısı
    g.add(koy(IZ.pahli(1.5, 2.6, 0.4, 0.04, tas, TS), 0, 0.2, 4.15));
    g.add(koy(IZ.besikCati(0.5, 0.34, 1.6, KURSUN, KR), 0, 2.8, 4.12, P / 2));

    // Son cemaat yeri: yuvarlak kemerlerle bağlı sekiz mermer sütun, yedi kubbe, camekân
    const sy = 0.2, ara = 6.5 / 7, zs = -3.75;
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * ara;
      g.add(koy(sutun(0.085, 1.62, MERMER, 12, { doku: 'mermer' }), x, sy, zs));
      g.add(koy(IZ.kutu(0.27, 0.06, 0.27, acik), x, sy + 1.62, zs));
    }
    const kem = dizi(7, ara, { y: 0, w: ara - 0.17, h: 0.5, t: 'yuvarlak', n: 10 });
    g.add(koy(duvar(6.75, 0.72, 0.24, kem, tas, TS), 0, sy + 1.66, zs));
    kem.forEach((q) => almasik(g, q.x, sy + 1.66, zs - 0.16, q.w, q.h, 'yuvarlak', 0.07, 0.04, TUGLA, acik, 10));
    for (const s of [-1, 1]) g.add(koy(duvar(1.5, 2.38, 0.2, [{ x: 0, y: 0, w: 0.9, h: 1.9, t: 'yuvarlak', n: 10 }], tas, TS), s * 3.28, sy, -2.96, P / 2));
    g.add(koy(IZ.pahli(7.0, 0.12, 1.86, 0.04, koyu), 0, sy + 2.38, -3.0));
    g.add(koy(IZ.kutu(6.8, 0.05, 1.7, KURSUN, KR), 0, sy + 2.5, -3.0));
    for (let i = 0; i < 7; i++) {
      g.add(koy(IZ.silindir(0.42, 0.44, 0.12, 14, tas), (i - 3) * ara, sy + 2.55, -3.0));
      g.add(koy(kubbe(0.42, 0.8, 16, KURSUN), (i - 3) * ara, sy + 2.67, -3.0));
      alem(g, (i - 3) * ara, sy + 2.98, -3.0, 0.32);
      if (i !== 3) {
        g.add(koy(golgesiz(IZ.kutu(ara - 0.2, 1.58, 0.03, '#56666b', ISIK)), (i - 3) * ara, sy, zs + 0.06));
        for (const t of [-0.18, 0.18]) g.add(koy(golgesiz(IZ.kutu(0.03, 1.58, 0.05, AHSAP)), (i - 3) * ara + t, sy, zs + 0.05));
        for (const yy of [0.02, 0.5, 1.5]) g.add(koy(golgesiz(IZ.kutu(ara - 0.18, 0.05, 0.05, AHSAP)), (i - 3) * ara, sy + yy, zs + 0.05));
      }
    }
    // Minare: Kütahya çinili kürsü
    minare(g, 3.72, 0.2, -2.55, 0.3, 7.0, 1.7, tas, koyu);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) {
      const p = new THREE.Group();
      p.add(koy(golgesiz(IZ.kutu(0.18, 0.18, 0.03, (k + j) % 2 ? '#4b8791' : '#dfe4dc', { puruz: 0.35 })), (k - 1) * 0.2, 0.75 + j * 0.2, 0.455));
      p.rotation.y = (i * P) / 2;
      g.add(koy(p, 3.72, 0.2, -2.55));
    }
    // Basamaklar, şadırvan, selviler, cemaat
    for (let i = 0; i < 2; i++) g.add(koy(IZ.kutu(1.6, 0.1, 0.5 - i * 0.24, '#b9b2a3'), 0, i * 0.1, -4.85 + i * 0.1));
    selvi(g, -3.75, 0.2, -4.0, 0.9);
    selvi(g, -3.8, 0.2, 2.6, 1.0);
    selvi(g, 3.8, 0.2, 2.9, 1.0);
    lamba(g, -3.0, 0.2, -4.4, 1.3);
    lamba(g, 2.4, 0.2, -4.4, 1.3);
    kisi(g, 0.4, 0.2, -4.3, '#5b6f86');
    kisi(g, -0.7, 0.2, -4.2, '#8f7f58');
    return g;
  }

  // ---------- Kemeraltı Çarşısı ----------
  function kemeralti() {
    const g = new THREE.Group(), r = sacici(19);
    const tas = '#cfc0a0', soz = '#e2dac8', S = { doku: 'siva' };
    const bez = ['#8f5148', '#5d7a6c', '#b59a63', '#52707a', '#d6cdb8'], duvarlar = ['#dccfb5', '#d3b89c', '#cfc6ae', '#d9c79a', '#c5b7a4', '#c9a48f'];
    g.add(IZ.kutu(6.6, 0.08, 9.8, '#a29884', { doku: 'parke' }));
    g.add(koy(golgesiz(IZ.kutu(0.2, 0.015, 9.0, '#8d8472')), 0, 0.08, 0));
    // İki sıra dükkân: altta kemerli vitrin, üstte panjurlu pencereler, kiremit çatı
    let k = 0;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++, k++) {
      const z = -3.4 + i * 1.7, iki = k % 3 !== 1, h = iki ? 2.35 + (k % 2) * 0.25 : 1.6, renk = duvarlar[k % 6], pan = ['#4a5f58', '#634a37', '#46586a'][k % 3];
      const d = new THREE.Group(), on = [{ x: 0, y: 0, w: 1.16, h: 1.12, t: k % 2 ? 'basik' : 'yuvarlak', ic: 'cam', renk: '#4a3a2c', s: soz, sk: 0.07, n: 8 }];
      if (iki) on.push({ x: -0.36, y: 1.5, w: 0.3, h: 0.56, t: 'basik', s: soz, sk: 0.04, kayit: soz, n: 4 }, { x: 0.36, y: 1.5, w: 0.3, h: 0.56, t: 'basik', s: soz, sk: 0.04, kayit: soz, n: 4 });
      const uc = i % 4 ? [] : [{ x: 0, y: 0.75, w: 0.4, h: 0.55, t: 'duz', s: soz, sk: 0.05, kayit: soz }].concat(iki ? [{ x: 0, y: 1.6, w: 0.4, h: 0.55, t: 'duz', s: soz, sk: 0.05, kayit: soz }] : []);
      d.add(bina(1.64, h, 1.9, 0.14, { d: uc, b: uc, g: on, k: [{ x: -0.35, y: 0.7, w: 0.34, h: 0.5, t: 'duz', s: soz, sk: 0.04 }, { x: 0.35, y: 0.7, w: 0.34, h: 0.5, t: 'duz', s: soz, sk: 0.04 }] }, renk, S));
      if (iki) for (const x of [-0.6, -0.12, 0.12, 0.6]) d.add(koy(golgesiz(IZ.kutu(0.12, 0.56, 0.03, pan)), x, 1.5, 0.965));
      // Tabela ve harfler
      d.add(koy(IZ.pahli(1.2, 0.2, 0.05, 0.02, ['#3a4a45', '#4a3a30', '#5a3533'][k % 3]), 0, 1.2, 0.98));
      const n = 5 + (k % 4);
      for (let j = 0; j < n; j++) d.add(koy(golgesiz(IZ.kutu(0.06, 0.09, 0.02, '#ffe9b8', { isik: '#ffdf8a' })), (j - (n - 1) / 2) * 0.1, 1.25, 1.01));
      // Çizgili bez tente
      for (let j = 0; j < 7; j++) {
        const t = golgesiz(IZ.kutu(0.2, 0.02, 0.72, j % 2 ? '#d6cdb8' : bez[k % 4]));
        t.rotation.x = 0.42;
        d.add(koy(t, (j - 3) * 0.2, 1.02, 1.28));
        d.add(koy(golgesiz(IZ.kutu(0.2, 0.1, 0.015, j % 2 ? '#d6cdb8' : bez[k % 4])), (j - 3) * 0.2, 0.78, 1.61));
      }
      for (const x of [-0.66, 0.66]) d.add(golgesiz(cubuk([x, 0.72, 0.96], [x, 0.88, 1.58], 0.012, '#5b5f61')));
      // Önde tezgâh ve mal
      const mal = ['#8c6a3a', '#7f3f42', '#7d8550', '#a5823f', '#64465a'][k % 5];
      d.add(koy(IZ.kutu(0.5, 0.26, 0.26, AHSAP, { doku: 'ahsap' }), -0.36, 0, 1.14));
      for (let j = 0; j < 3; j++) d.add(koy(golgesiz(IZ.kure(0.07, [mal, '#a5823f', '#7d8550'][j])), -0.52 + j * 0.16, 0.3, 1.14));
      for (let j = 0; j < 2; j++) {
        d.add(koy(IZ.torna([[0.1, 0], [0.13, 0.12], [0.12, 0.24], [0.09, 0.24]], 8, '#b8a888'), 0.2 + j * 0.28, 0, 1.12));
        d.add(koy(golgesiz(IZ.koni(0.095, 0.08, 8, j ? '#a5653a' : mal)), 0.2 + j * 0.28, 0.23, 1.12));
      }
      const c = kirmaCati(1.72, 0.5, 2.15, ['#a9674f', '#9c6350', '#b0745a'][k % 3], soz);
      d.add(koy(c, 0, h, 0));
      // Arka cephede klima ve uydu anteni
      if (k % 2) {
        d.add(koy(IZ.pahli(0.34, 0.22, 0.14, 0.02, '#cfcfc8'), 0.3, 0.35, -1.02));
        d.add(koy(IZ.torna([[0, 0], [0.12, 0.02], [0.16, 0.06]], 10, '#b9bab4').rotateX(-0.9), 0.3, h + 0.4, -0.4));
      }
      g.add(koy(d, s * 2.25, 0.08, z, -s * P / 2));
    }
    // Kuzeydeki çarşı kapısı
    const kp = new THREE.Group();
    cephe(kp, 3.2, 3.0, 0.5, [{ x: 0, y: 0, w: 1.9, h: 2.25, t: 'basik', ic: 'bos', n: 12 }], tas, { doku: 'tas' });
    for (const s of [-1, 1]) {
      almasik(kp, 0, 0, s > 0 ? 0.24 : -0.29, 1.9, 2.25, 'basik', 0.18, 0.05, TUGLA, soz, 12);
      for (const x of [-1.38, 1.38]) kp.add(koy(IZ.kutu(0.3, 3.0, 0.08, soz), x, 0, s * 0.27));
      kp.add(koy(IZ.pahli(1.9, 0.26, 0.05, 0.02, '#3a4a45'), 0, 2.56, s * 0.27));
      for (let j = 0; j < 9; j++) kp.add(koy(golgesiz(IZ.kutu(0.1, 0.12, 0.02, '#ffe9b8', { isik: '#ffdf8a' })), (j - 4) * 0.18, 2.63, s * 0.3));
    }
    kp.add(koy(IZ.pahli(3.4, 0.12, 0.7, 0.04, soz), 0, 3.0, 0));
    kp.add(koy(besik(0.86, 0.36, 3.5, KIREMIT), 0, 3.12, 0, P / 2));
    g.add(koy(kp, 0, 0.08, -4.5));
    // Sokağı örten bez gölgelikler ve sarkan fenerler
    for (let i = 0; i < 5; i++) {
      const z = -3.0 + i * 1.5, f = [];
      for (let j = 0; j < 6; j++) {
        const y = (u) => 2.05 - Math.sin(u * P) * 0.18, x = (u) => -1.25 + u * 2.5, a = j / 6, b = (j + 1) / 6;
        const q = [[x(a), y(a), z + 0.42], [x(b), y(b), z + 0.42], [x(b), y(b), z - 0.42], [x(a), y(a), z - 0.42]];
        f.push(q, q.slice().reverse());
      }
      if (i % 2 === 0) g.add(dortgenler(f, bez[(i / 2) % 5]));
      g.add(golgesiz(cubuk([-1.35, 1.98, z + 0.75], [1.35, 1.98, z + 0.75], 0.008, '#4a4d4f')));
      for (const x of [-0.6, 0.6]) {
        g.add(golgesiz(cubuk([x, 1.98, z + 0.75], [x, 1.8, z + 0.75], 0.006, '#4a4d4f')));
        g.add(koy(IZ.torna([[0, 0], [0.06, 0.04], [0.08, 0.1], [0.05, 0.17], [0, 0.2]], 8, '#fff3c4', { isik: '#ffdf8a', guc: 1.6 }), x, 1.62, z + 0.75));
      }
    }
    // Şadırvan
    const sd = new THREE.Group();
    sd.add(IZ.torna([[0.5, 0], [0.54, 0.08], [0.5, 0.32], [0.42, 0.32], [0.4, 0.24], [0, 0.24]], 8, MERMER, { doku: 'mermer' }));
    sd.add(koy(golgesiz(IZ.silindir(0.4, 0.4, 0.02, 8, '#6f9fae', { puruz: 0.2 })), 0, 0.26, 0));
    yuzler(sd, 6, 0, (p) => p.add(koy(sutun(0.035, 1.05, MERMER, 6), 0, 0.02, 0.55)));
    yuzler(sd, 6, P / 6, (p) => p.add(koy(duvar(0.56, 0.24, 0.05, [{ x: 0, y: 0, w: 0.44, h: 0.17, t: 'basik', n: 6 }], soz), 0, 1.05, 0.48)));
    sd.add(koy(IZ.silindir(0.72, 0.68, 0.06, 6, '#b8a381'), 0, 1.29, 0));
    sd.add(koy(kubbe(0.54, 0.85, 16, KURSUN), 0, 1.35, 0));
    alem(sd, 0, 1.78, 0, 0.5);
    g.add(koy(sd, 0, 0.08, 4.25));
    // Alışveriş yapanlar
    ['#5b6f86', '#8a5d58', '#8f7f58', '#5d7a6c', '#64465a', '#7a6f60', '#4a5a63', '#a58a72'].forEach((c, i) => kisi(g, (r() - 0.5) * 1.0, 0.08, -3.7 + i * 0.95, c));
    return g;
  }

  // Görünmeyen üçgenler kurulumda bir kez ayıklanır
  const yalin = (kur) => () => { const g = kur(); ayikla(g, []); return g; };
  Object.assign((IZ.yapilar = IZ.yapilar || {}), {
    'saat-kulesi': yalin(saatKulesi),
    'konak-pier': yalin(konakPier),
    'yali-camii': yalin(yaliCamii),
    'asansor': yalin(asansor),
    'kizlaragasi': yalin(kizlaragasi),
    'agora': yalin(agora),
    'kadifekale': yalin(kadifekale),
    'pasaport': yalin(pasaport),
    'polikarp': yalin(polikarp),
    'ataturk-aniti': yalin(ataturkAniti),
    'hisar-camii': yalin(hisarCamii),
    'kemeralti': yalin(kemeralti)
  });
})();
