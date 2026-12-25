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
  function minare(g, x, y, z, r, h, kursu, renk, koyu, o) {
    o = Object.assign({ serefe: MERMER, dilim: 0.07, yuvarlak: false }, o);
    if (o.yuvarlak) g.add(koy(IZ.silindir(r * 1.6, r * 2.15, kursu, 12, renk, { doku: 'tas' }), x, y, z), koy(IZ.silindir(r * 1.72, r * 1.72, 0.1, 12, koyu), x, y + kursu, z));
    else g.add(koy(IZ.pahli(r * 3, kursu, r * 3, 0.05, renk, { doku: 'tas' }), x, y, z), koy(IZ.kutu(r * 3.25, 0.1, r * 3.25, koyu), x, y + kursu, z));
    const y1 = y + kursu + 0.1;
    g.add(koy(sekizgen(r * 1.12, r * 1.6, 0.55, renk), x, y1, z));
    g.add(koy(IZ.torna([[r * 1.2, 0], [r * 1.2, 0.09], [r * 1.05, 0.12]], 14, koyu), x, y1 + 0.55, z));
    const y2 = y1 + 0.65, gh = y + h - y2;
    g.add(koy(dilimli([[r, 0], [r * 0.86, gh]], 10, o.dilim, renk, { doku: 'tas' }), x, y2, z));
    g.add(koy(IZ.torna([[r * 1.02, 0], [r * 1.02, 0.09]], 14, koyu), x, y2 + gh * 0.93, z));
    mukarnas(g, x, y + h, z, 0, r * 0.95, r * 1.75, 0.42, 3, 12, renk, koyu);
    const y3 = y + h + 0.42;
    g.add(koy(IZ.silindir(r * 1.95, r * 1.9, 0.08, 14, renk), x, y3, z));
    const sr = new THREE.Group();
    yuzler(sr, 12, 0, (p) => {
      const en = r * 1.85 * 2 * Math.sin(P / 12);
      p.add(koy(duvar(en, 0.34, 0.04, [{ x: 0, y: 0.08, w: en * 0.45, h: 0.18, t: 'yuvarlak', n: 4 }], o.serefe), 0, 0, r * 1.8));
      p.add(koy(IZ.kutu(en + 0.03, 0.05, 0.08, o.serefe), 0, 0.33, r * 1.8));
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
      if (!m.isMesh || m.userData.canli || m.material.vertexColors) return;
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

  // Duvar yüzünde yatay renk bantları; açıklıkların önünden geçmez. bosluk: [{ x, w, y, h }] (y: alt kenar)
  function bantlar(w, sira, kal, z, bosluk, renk, o) {
    const l = [];
    sira.forEach((y) => {
      let x = -w / 2;
      bosluk.filter((q) => y + kal > q.y && y < q.y + q.h).sort((a, b) => a.x - b.x).concat([{ x: w / 2, w: 0 }]).forEach((q) => {
        const s = q.x - q.w / 2;
        if (s - x > 0.01) l.push([[x, y, z], [s, y, z], [s, y + kal, z], [x, y + kal, z]]);
        x = Math.max(x, q.x + q.w / 2);
      });
    });
    return golgesiz(dortgenler(l, renk, o));
  }
  const sira = (a, b, adim) => { const l = []; for (let y = a; y < b - 1e-6; y += adim) l.push(y); return l; };

  // Çizgi yazı: harfler birim kutuda doğru parçaları (x1, y1, x2, y2, ...). Yüzü +z, ortalı, h: harf boyu
  const HARF = {
    B: [0, 0, 0, 1, 0, 1, 0.8, 1, 0.8, 1, 0.9, 0.5, 0, 0.5, 0.9, 0.5, 0.9, 0.5, 0.9, 0, 0.9, 0, 0, 0], M: [0, 0, 0, 1, 0, 1, 0.5, 0.4, 0.5, 0.4, 1, 1, 1, 1, 1, 0],
    U: [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 1], V: [0, 1, 0.5, 0, 0.5, 0, 1, 1], Y: [0, 1, 0.5, 0.5, 0.5, 0.5, 1, 1, 0.5, 0.5, 0.5, 0],
    A: [0, 0, 0.5, 1, 0.5, 1, 1, 0, 0.2, 0.36, 0.8, 0.36], C: [1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0], D: [0, 0, 0, 1, 0, 1, 0.9, 0.7, 0.9, 0.7, 0.9, 0.3, 0.9, 0.3, 0, 0],
    E: [0, 0, 0, 1, 0, 1, 0.9, 1, 0, 0.5, 0.75, 0.5, 0, 0, 0.9, 0], F: [0, 0, 0, 1, 0, 1, 0.9, 1, 0, 0.5, 0.75, 0.5], G: [1, 1, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0.45, 1, 0.45, 0.55, 0.45],
    H: [0, 0, 0, 1, 1, 0, 1, 1, 0, 0.5, 1, 0.5], I: [0.5, 0, 0.5, 1], K: [0, 0, 0, 1, 0, 0.45, 0.95, 1, 0.3, 0.6, 1, 0], L: [0, 1, 0, 0, 0, 0, 0.9, 0], N: [0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1],
    O: [0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0], P: [0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0.48, 1, 0.48, 0, 0.48], R: [0, 0, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0.48, 1, 0.48, 0, 0.48, 0.45, 0.48, 1, 0],
    S: [1, 1, 0, 1, 0, 1, 0, 0.5, 0, 0.5, 1, 0.5, 1, 0.5, 1, 0, 1, 0, 0, 0], T: [0.5, 0, 0.5, 1, 0, 1, 1, 1], Z: [0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0]
  };
  // Türkçe harfler: noktalı İ, yumuşak g ve kuyruklu S
  HARF['İ'] = HARF.I.concat([0.5, 1.16, 0.5, 1.28]);
  HARF['Ğ'] = HARF.G.concat([0.2, 1.28, 0.5, 1.16, 0.5, 1.16, 0.8, 1.28]);
  HARF['Ö'] = HARF.O.concat([0.25, 1.16, 0.25, 1.28, 0.75, 1.16, 0.75, 1.28]);
  HARF['Ş'] = HARF.S.concat([0.5, -0.1, 0.4, -0.28]);
  // Rakamlar, Ü ve noktalama
  HARF['Ü'] = HARF.U.concat([0.25, 1.16, 0.25, 1.28, 0.75, 1.16, 0.75, 1.28]);
  Object.assign(HARF, {
    1: [0.5, 0, 0.5, 1, 0.5, 1, 0.25, 0.8], 2: [0, 1, 1, 1, 1, 1, 1, 0.5, 1, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0, 0, 1, 0], 3: [0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 0.3, 0.5, 1, 0.5],
    9: [1, 0.5, 0, 0.5, 0, 0.5, 0, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0], '.': [0.4, 0, 0.6, 0], ':': [0.4, 0, 0.6, 0, 0.4, 0.55, 0.6, 0.55], '!': [0.5, 1, 0.5, 0.3, 0.5, 0.08, 0.5, 0]
  });
  function yazi(metin, h, renk, o, kal) {
    const l = [], en = h * 0.6, ara = h * 0.86, t = (kal || 0.13) * h * 0.5, x0 = (-(metin.length - 1) * ara - en) / 2;
    metin.split('').forEach((c, i) => {
      const s = HARF[c] || [];
      for (let k = 0; k < s.length; k += 4) {
        const a = [x0 + i * ara + s[k] * en, s[k + 1] * h], b = [x0 + i * ara + s[k + 2] * en, s[k + 3] * h], u = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = ((b[0] - a[0]) / u) * t, dy = ((b[1] - a[1]) / u) * t;
        l.push([[a[0] - dx + dy, a[1] - dy - dx, 0], [b[0] + dx + dy, b[1] + dy - dx, 0], [b[0] + dx - dy, b[1] + dy + dx, 0], [a[0] - dx - dy, a[1] - dy + dx, 0]]);
      }
    });
    return golgesiz(dortgenler(l, renk, o));
  }

  // Kare kesitli, yukarı doğru incelen gövde
  function kesikPiramit(wUst, wAlt, h, renk, o) {
    const m = IZ.silindir(wUst / Math.SQRT2, wAlt / Math.SQRT2, h, 4, renk, o);
    m.geometry.rotateY(P / 4);
    return m;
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
        [[(dk / 720) * 2 * P, boy * 0.58, boy * 0.08, 0], [((dk % 60) / 60) * 2 * P, boy * 0.86, boy * 0.055, 0.012]].forEach(([a, uz, en, on]) => {
          const ux = Math.sin(a), uy = Math.cos(a), z = uzaklik + on;
          const n = [[-ux * boy * 0.2, -uy * boy * 0.2], [ux * uz * 0.35 + uy * en, uy * uz * 0.35 - ux * en], [ux * uz, uy * uz], [ux * uz * 0.35 - uy * en, uy * uz * 0.35 + ux * en]];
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

  // Fotoğraftan alınan oranlar: geniş çeşmeli taban, sütunlu galeri, dantel oymalı ince sekizgen gövde,
  // mukarnasla dışa taşan saat katı, açık fener. Yapının tamamı krem mermer ve taştır; gece gövde kehribar, taban beyaz ışıklanır.
  function saatKulesi() {
    const g = new THREE.Group();
    const acik = '#e9e0cb', koyu = '#d3c4a3', oyma = '#c4b38f', gri = '#d5cec0', kapi = '#2f2a25', demir = '#8f8670';
    const MR = { doku: 'mermer' }, TABAN = { doku: 'tas', isik: '#ffe6c4', guc: 0.16 }, GOVDE = { doku: 'tas', isik: '#ff8a2c', guc: 0.3 };
    const taban = '#e3d8c0', govde = '#e0d3b6';
    const tac = (p, y, z, en, adet, r, h) => { for (let i = 0; i < adet; i++) p.add(koy(dis(r, h, acik), ((i + 0.5) / adet - 0.5) * en, y, z)); };

    // Basamaklı mermer platform
    [[5.0, 0.16], [4.72, 0.16], [4.44, 0.14]].reduce((y, [r, h]) => { g.add(koy(sekizgen(r, r + 0.03, h, gri, MR), 0, y, 0)); return y + h; }, 0);
    g.add(koy(sekizgen(4.0, 4.05, 0.34, '#dcd5c6', MR), 0, 0.46, 0));
    yuzler(g, 4, 0, (p) => { for (let i = 0; i < 3; i++) p.add(koy(IZ.kutu(1.7, 0.255 - i * 0.085, 0.16 * (i + 1) + 0.02, gri, MR), 0, 0.46, 3.69 + 0.08 * (i + 1) - 0.01)); });

    // 1. kat: dört yönde demir parmaklıklı at nalı kemerli kapı
    const Y = 0.8, r1 = 2.2, a1 = r1 * Math.cos(P / 8);
    g.add(koy(sekizgen(r1, r1 + 0.03, 2.6, taban, TABAN), 0, Y, 0));
    g.add(koy(sekizgen(r1 + 0.1, r1 + 0.14, 0.24, koyu), 0, Y, 0));
    yuzler(g, 4, 0, (p) => {
      p.add(koy(dolgu(0.86, 1.95, 'nal', kapi, null, 12), 0, Y, a1 + 0.02));
      p.add(koy(silme(0.86, 1.95, 'nal', 0.13, 0.07, acik, MR, 12), 0, Y, a1));
      p.add(koy(silme(1.36, 2.24, 'duz', 0.05, 0.05, koyu), 0, Y, a1));
      for (let i = -3; i <= 3; i++) p.add(koy(golgesiz(IZ.kutu(0.016, 1.85 - Math.abs(i) * 0.09, 0.016, demir)), i * 0.115, Y, a1 + 0.035));
      for (const y of [0.3, 0.75, 1.2]) p.add(koy(golgesiz(IZ.kutu(0.82, 0.016, 0.016, demir)), 0, Y + y, a1 + 0.035));
    });
    g.add(koy(sekizgen(r1 + 0.2, r1 + 0.04, 0.16, acik), 0, Y + 2.6, 0));
    yuzler(g, 4, 0, (p) => tac(p, Y + 2.76, a1 + 0.12, 1.7, 7, 0.1, 0.22));

    // Köşelerdeki dört çeşme köşkü: kare planlı, üç yanı kemerli, oymalı mermer kubbeli
    yuzler(g, 4, P / 4, (q) => {
      const k = new THREE.Group(), b = 0.66;
      k.add(koy(IZ.kutu(1.6, 0.22, 1.6, gri, MR), 0, 0, 0));
      for (const [x, z] of [[-b, b], [b, b], [-b, -0.42], [b, -0.42]]) k.add(koy(sutun(0.075, 1.16, acik, 6, MR), x, 0.22, z));
      [0, P / 2, -P / 2].forEach((ry) => {
        const y = new THREE.Group();
        y.add(koy(duvar(1.46, 1.02, 0.14, [{ x: 0, y: 0, w: 0.98, h: 0.84, t: 'nal', n: 10 }], taban, TABAN), 0, 1.38, b));
        y.add(koy(silme(0.98, 0.84, 'nal', 0.07, 0.04, acik, null, 10), 0, 1.38, b + 0.06));
        y.add(koy(silme(1.32, 0.94, 'duz', 0.04, 0.03, oyma), 0, 1.38, b + 0.06));
        tac(y, 2.52, 0.8, 1.5, 5, 0.1, 0.2);
        y.rotation.y = ry;
        k.add(y);
      });
      k.add(koy(IZ.pahli(1.66, 0.12, 1.66, 0.04, acik), 0, 2.4, 0));
      k.add(koy(IZ.silindir(0.6, 0.64, 0.1, 12, koyu), 0, 2.52, 0));
      k.add(koy(kubbe(0.58, 0.86, 16, '#dccfb2', { doku: 'mermer' }), 0, 2.62, 0));
      alem(k, 0, 3.08, 0, 0.62);
      // Sırt duvarındaki çeşme nişi, kurna ve yalak
      k.add(koy(dolgu(0.86, 1.7, 'nal', '#c9bb9e', null, 8), 0, 0.4, -0.58));
      k.add(koy(IZ.torna([[0.09, 0], [0.07, 0.34], [0.26, 0.46], [0.28, 0.54], [0.2, 0.52]], 9, MERMER, MR), 0, 0.22, 0.12));
      k.add(koy(IZ.pahli(0.9, 0.3, 0.3, 0.03, MERMER, MR), 0, 0, 0.96));
      k.add(koy(golgesiz(IZ.kutu(0.76, 0.01, 0.18, '#6f9fae', { puruz: 0.2 })), 0, 0.3, 0.96));
      q.add(koy(k, 0, Y, 2.62));
    });

    // 2. kat: çepeçevre sütunlu galeri; her kenarda üç at nalı kemer
    const y2 = Y + 2.76, rg = 2.02, ag2 = rg * Math.cos(P / 8), en = 2 * rg * Math.sin(P / 8);
    g.add(koy(sekizgen(rg + 0.06, rg + 0.1, 0.2, acik, MR), 0, y2, 0));
    g.add(koy(sekizgen(1.3, 1.3, 2.0, '#bfae8e', { doku: 'tas', isik: '#ff8a3c', guc: 0.45 }), 0, y2 + 0.2, 0));
    yuzler(g, 8, P / 8, (p) => p.add(koy(sutun(0.09, 1.2, acik, 6, MR), 0, y2 + 0.2, rg - 0.08)));
    yuzler(g, 8, 0, (p, i) => {
      for (const x of [-0.25, 0.25]) p.add(koy(sutun(0.05, 1.2, i % 2 ? '#d8c2ab' : acik, 5, MR), x, y2 + 0.2, ag2 - 0.07));
      p.add(koy(duvar(en, 0.62, 0.12, dizi(3, 0.485, { y: 0, w: 0.36, h: 0.44, t: 'nal', n: 6 }), taban, TABAN), 0, y2 + 1.4, ag2 - 0.07));
      p.add(koy(golgesiz(IZ.kutu(en, 0.03, 0.02, oyma)), 0, y2 + 1.9, ag2));
      if (i % 2 === 0) p.add(koy(dolgu(0.4, 1.3, 'nal', '#4a3d2e', ISIK, 7), 0, y2 + 0.3, 1.3 * 0.924 + 0.02));
      tac(p, y2 + 2.2, ag2 + 0.12, en, 6, 0.1, 0.2);
    });
    g.add(koy(sekizgen(rg + 0.18, rg + 0.02, 0.18, acik), 0, y2 + 2.02, 0));

    // 3. kat: ince uzun gövde; yüzeyi baklava örgülü oyma, dört yüzde balkonlu pencere ve rozet
    const y3 = y2 + 2.2, h3 = 4.45, r3 = 1.0, a3 = r3 * Math.cos(P / 8), e3 = 2 * a3 * Math.tan(P / 8);
    g.add(koy(sekizgen(r3, r3 + 0.05, h3, govde, GOVDE), 0, y3, 0));
    g.add(koy(sekizgen(r3 + 0.12, r3 + 0.2, 0.2, acik), 0, y3, 0));
    const orgu = [], c = (x1, y1, x2, y2q) => {
      const z = 0.052 - ((y1 + y2q) / 2 / h3) * 0.04, n = 0.016;
      orgu.push([[x1, y1 - n, z], [x2, y2q - n, z], [x2, y2q + n, z], [x1, y1 + n, z]]);
    };
    for (let k = 0; k < 13; k++) for (const q of [-1, 1]) {
      const b = 0.36 + k * 0.3;
      c(-0.27, q < 0 ? b : b + 0.3, 0, q < 0 ? b + 0.3 : b);
      c(0, q < 0 ? b : b + 0.3, 0.27, q < 0 ? b + 0.3 : b);
    }
    yuzler(g, 8, 0, (p, i) => {
      p.add(koy(golgesiz(dortgenler(orgu, oyma)), 0, y3, a3));
      p.add(koy(silme(0.56, 4.0, 'duz', 0.05, 0.05, acik), 0, y3 + 0.3, a3));
      if (i % 2) return;
      p.add(koy(IZ.kutu(0.46, 1.05, 0.05, acik, MR), 0, y3 + 0.98, a3 + 0.03));
      p.add(koy(dolgu(0.2, 0.62, 'nal', '#3a3026', ISIK, 7), 0, y3 + 1.18, a3 + 0.075));
      p.add(koy(silme(0.2, 0.62, 'nal', 0.05, 0.04, koyu, null, 7), 0, y3 + 1.18, a3 + 0.055));
      p.add(koy(IZ.kutu(0.5, 0.05, 0.24, acik), 0, y3 + 0.92, a3 + 0.12));
      p.add(koy(duvar(0.46, 0.2, 0.03, dizi(4, 0.1, { y: 0.04, w: 0.05, h: 0.12, t: 'duz' }), acik), 0, y3 + 0.97, a3 + 0.22));
      for (const x of [-0.16, 0.16]) p.add(koy(IZ.kutu(0.06, 0.14, 0.16, koyu), x, y3 + 0.78, a3 + 0.08));
      p.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.2, 12), acik, MR)), 0, y3 + 3.62, a3 + 0.045));
      p.add(koy(golgesiz(ag(new THREE.TorusGeometry(0.18, 0.025, 3, 12), oyma)), 0, y3 + 3.62, a3 + 0.05));
      const ay = golgesiz(ag(new THREE.TorusGeometry(0.075, 0.018, 3, 8, P * 1.5), '#8d7a58'));
      ay.rotation.z = P * 0.25;
      const yildiz = golgesiz(IZ.kure(0.022, '#8d7a58'));
      ay.userData.yeni = yildiz.userData.yeni = true; // 1905 görünümünde çizilmez (js/zaman.js)
      p.add(koy(ay, -0.015, y3 + 3.62, a3 + 0.06));
      p.add(koy(yildiz, 0.06, y3 + 3.62, a3 + 0.06));
    });
    const y4 = y3 + h3;
    mukarnas(g, 0, y4 - 0.12, 0, 8, r3, 1.26, 0.52, 3, 4, acik, oyma);

    // Saat katı: dört yüzde kadran, ara yüzlerde kemerli oyma pano
    const y5 = y4 + 0.4, h5 = 1.3, r5 = 1.22, a5 = r5 * Math.cos(P / 8), kr = 0.35, ys = y5 + 0.68;
    g.add(koy(sekizgen(r5, r5, h5, govde, GOVDE), 0, y5, 0));
    yuzler(g, 8, 0, (p, i) => {
      p.add(koy(silme(0.8, 1.1, 'duz', 0.045, 0.05, acik), 0, y5 + 0.1, a5));
      if (i % 2) {
        p.add(koy(silme(0.44, 0.86, 'nal', 0.05, 0.05, acik, null, 8), 0, y5 + 0.2, a5));
        p.add(koy(golgesiz(dortgenler(orgu.slice(0, 12).map((q) => q.map((v) => [v[0] * 0.7, (v[1] - 0.36) * 0.85, 0.02])), oyma)), 0, y5 + 0.22, a5));
        return;
      }
      p.add(koy(golgesiz(ag(new THREE.CircleGeometry(kr, 28), '#eceee8', { isik: '#e9f1ff', doku: 'duz' })), 0, ys, a5 + 0.03));
      p.add(koy(ag(new THREE.TorusGeometry(kr + 0.02, 0.04, 4, 24), '#3f5550'), 0, ys, a5 + 0.03));
      for (let k = 0; k < 12; k++) {
        const a = (k * P) / 6, m = golgesiz(ag(new THREE.PlaneGeometry(k % 3 ? 0.018 : 0.03, k % 3 ? 0.06 : 0.09), '#23262a'));
        m.rotation.z = -a;
        p.add(koy(m, Math.sin(a) * kr * 0.8, ys + Math.cos(a) * kr * 0.8, a5 + 0.045));
      }
    });
    const ibre = saatIbreleri(a5 + 0.06, ys, kr);
    g.add(ibre);
    const y6 = y5 + h5;
    g.add(koy(sekizgen(r5 + 0.2, r5 + 0.02, 0.2, acik), 0, y6, 0));
    yuzler(g, 8, 0, (p) => tac(p, y6 + 0.2, a5 + 0.12, 1.0, 4, 0.1, 0.2));

    // Açık fener: sekiz sütun, at nalı kemerler, çan, taçlı saçak ve basık taş kubbe
    const y7 = y6 + 0.2, r7 = 0.78, a7 = r7 * Math.cos(P / 8), e7 = 2 * r7 * Math.sin(P / 8);
    g.add(koy(sekizgen(0.9, 0.96, 0.18, acik, MR), 0, y7, 0));
    yuzler(g, 8, P / 8, (p) => p.add(koy(sutun(0.075, 0.74, acik, 6, MR), 0, y7 + 0.18, r7 - 0.05)));
    g.add(koy(IZ.torna([[0.22, 0], [0.19, 0.06], [0.13, 0.18], [0.1, 0.3], [0, 0.36]], 9, '#6b5a35', TUNC), 0, y7 + 0.5, 0));
    g.add(koy(golgesiz(sekizgen(0.6, 0.6, 0.03, '#fff3dc', { isik: '#fff0d8', guc: 0.9 })), 0, y7 + 1.3, 0));
    yuzler(g, 8, 0, (p) => {
      p.add(koy(duvar(e7, 0.44, 0.1, [{ x: 0, y: 0, w: 0.38, h: 0.32, t: 'nal', n: 6 }], taban, TABAN), 0, y7 + 0.92, a7 - 0.05));
      tac(p, y7 + 1.5, a7 + 0.12, e7, 3, 0.09, 0.2);
    });
    g.add(koy(sekizgen(r7 + 0.18, r7 + 0.02, 0.16, acik), 0, y7 + 1.36, 0));
    g.add(koy(kubbe(0.66, 0.62, 16, '#d8cbad', { doku: 'mermer' }), 0, y7 + 1.5, 0));
    alem(g, 0, y7 + 1.88, 0, 1.0);

    // Meydan lambaları, güvercinler, ziyaretçiler
    yuzler(g, 4, P / 8, (p) => lamba(p, 0, 0.32, 4.5, 1.3));
    [[3.7, 2.2, 0.4], [4.2, 1.3, 2.0], [-4.1, 1.3, 1.0], [2.2, -4.0, 2.6]].forEach(([x, z, ry]) => guvercin(g, x, 0.47, z, ry));
    kisi(g, -1.3, 0.47, 4.15, '#5b6f86');
    ayikla(g, [sekizgenIci(4.0, 0, 0.8), sekizgenIci(r1, Y, y2 + 0.2), sekizgenIci(1.3, y2, y3 + 0.2), sekizgenIci(r3, y3, y4 + 0.4), sekizgenIci(r5, y5, y6 + 0.2)]);
    g.userData.guncelle = () => ibre.userData.ayarla();
    return g;
  }
  // ---------- Konak Pier ----------
  // Kara cephesi doğuda (+x): solda üç taş alınlıklı ambar, ortada cam giriş, sağda sarı gümrük cephesi. Kırmızı çatılı kol batıya, denize uzanır.
  function konakPier() {
    const g = new THREE.Group();
    const tas = '#c6b897', sari = '#dcc083', turuncu = '#bd7f58', kose = '#8d8576', mermer = '#e6e1d5', cam = '#3f6f6c', celik = '#4b5654', gri = '#a9aeac', kir = '#b05d43';
    const S = { doku: 'siva' }, KR = { doku: 'kursun' }, KM = { doku: 'kiremit' }, TS = { doku: 'tas' };
    const CAMP = { isik: '#ffdf9a', doku: 'cam', guc: 0.75 };

    // Beton rıhtım ve kazıklar
    g.add(koy(IZ.kutu(16.5, 0.46, 7.6, '#a39c8d', { doku: 'beton' }), 0, -0.5, 0));
    g.add(koy(IZ.kutu(16.5, 0.04, 7.6, '#aaa292', { doku: 'parke' }), 0, -0.04, 0));
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) g.add(koy(IZ.silindir(0.16, 0.18, 1.15, 7, '#6a655b'), -7.8 + i * 2.2, -1.6, s * 3.45));

    // x boyunca uzanan beşik çatılı kütlenin çatısı; m: mahya yüksekliği
    const cati = (x0, x1, z0, z1, y, m, renk, o) => { const c = IZ.besikCati(z1 - z0, m, x1 - x0, renk, o); g.add(koy(c, (x0 + x1) / 2, y, (z0 + z1) / 2, P / 2)); };
    // Cam giydirme cephe: x boyunca, dikmeler ve kuşaklar
    const camCephe = (x0, x1, z, y, h, yon, adet) => {
      const p = new THREE.Group(), w = x1 - x0;
      p.add(koy(dolgu(w, h, 'duz', cam, CAMP), 0, 0, 0));
      for (let i = 0; i <= adet; i++) p.add(koy(golgesiz(IZ.kutu(0.04, h, 0.05, celik)), -w / 2 + (i * w) / adet, 0, 0.02));
      for (const t of [0, 0.62, 1]) p.add(koy(golgesiz(IZ.kutu(w, 0.05, 0.06, celik)), 0, t * (h - 0.05), 0.02));
      g.add(koy(p, (x0 + x1) / 2, y, z, yon > 0 ? 0 : P));
    };

    // Güneydeki üç ambar: taş alınlık, yuvarlak pencere, gri çatıda testere dişi cam fener
    const H = 1.3, xb = 0.3, xd = 7.2;
    g.add(koy(IZ.kutu(xd - xb - 0.2, H, 3.3, tas, TS), (xd + xb) / 2 - 0.1, 0, 2.05));
    for (let i = 0; i < 3; i++) {
      const z = 0.95 + i * 1.1, p = new THREE.Group();
      cati(xb, xd - 0.16, z - 0.55, z + 0.55, H, 0.5, gri, KR);
      // Fener: kuzeyi eğik cam, güneyi çatıyla aynı metal
      const a = 1.0, b = 6.4, t = H + 0.3;
      g.add(dortgenler([[[a, t, z - 0.28], [a, t + 0.52, z + 0.06], [b, t + 0.52, z + 0.06], [b, t, z - 0.28]]], '#4d8580', { doku: 'cam', isik: '#ffdf9a', guc: 0.25 }));
      g.add(dortgenler([[[a, t + 0.52, z + 0.06], [a, t, z + 0.3], [b, t, z + 0.3], [b, t + 0.52, z + 0.06]], [[b, t, z - 0.28], [b, t + 0.52, z + 0.06], [b, t, z + 0.3]], [[a, t, z + 0.3], [a, t + 0.52, z + 0.06], [a, t, z - 0.28]]], '#7f8a88', KR));
      for (let k = 0; k <= 12; k++) g.add(golgesiz(cubuk([a + (k * (b - a)) / 12, t, z - 0.29], [a + (k * (b - a)) / 12, t + 0.53, z + 0.05], 0.012, celik)));
      // Alınlık duvarı, kiremit harpuşta, pencere ve kapı
      p.add(ag(cikar(sekil([[-0.55, 0], [0.55, 0], [0.55, H + 0.04], [0, H + 0.6], [-0.55, H + 0.04]]), 0.18), tas, TS));
      for (const s of [-1, 1]) p.add(cubuk([s * 0.55, H + 0.06, 0.09], [0, H + 0.62, 0.09], 0.05, kir, KM));
      p.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.11, 14), CAM, ISIK)), 0, H + 0.14, 0.2));
      p.add(koy(golgesiz(ag(new THREE.TorusGeometry(0.13, 0.03, 4, 14), mermer)), 0, H + 0.14, 0.2));
      for (const x of [-0.27, 0.27]) {
        p.add(koy(dolgu(0.36, 0.62, 'duz', '#4d6468', ISIK), x, 0.22, 0.2));
        p.add(koy(silme(0.36, 0.62, 'duz', 0.05, 0.04, kose), x, 0.22, 0.18));
      }
      g.add(koy(p, xd - 0.18, 0, z, P / 2));
    }
    for (const z of [0.42, 3.58]) for (let i = 0; i < 4; i++) g.add(koy(IZ.kutu(i % 2 ? 0.26 : 0.36, 0.32, 0.16, kose), xd - 0.14, i * 0.33, z));
    camCephe(xb + 0.1, xd - 0.6, 3.72, 0.1, 1.05, 1, 16);
    g.add(koy(IZ.kutu(xd - xb - 0.3, 0.05, 0.5, '#8f9a98', KR), (xd + xb) / 2 - 0.1, 1.2, 3.62));

    // Orta: cam giriş holü, taş kapı babaları ve KONAK PIER yazısı
    g.add(koy(IZ.kutu(6.2, 1.2, 0.86, '#b9b3a3', S), 3.3, 0, -0.05));
    cati(xb, 6.5, -0.5, 0.42, 1.2, 0.34, '#b9c0be', KR);
    const o = new THREE.Group();
    o.add(koy(dolgu(0.86, 1.2, 'duz', cam, CAMP), 0, 0, 0));
    for (const x of [-0.4, -0.13, 0.13, 0.4]) o.add(koy(golgesiz(IZ.kutu(0.025, 1.2, 0.03, celik)), x, 0, 0.02));
    o.add(koy(golgesiz(IZ.kutu(0.86, 0.03, 0.04, celik)), 0, 0.62, 0.02));
    g.add(koy(o, 6.45, 0, -0.04, P / 2));
    for (const z of [-0.42, 0.34]) {
      g.add(koy(IZ.pahli(0.24, 0.98, 0.22, 0.02, kose, TS), 7.25, 0, z));
      g.add(koy(IZ.pahli(0.3, 0.08, 0.28, 0.02, mermer), 7.25, 0.98, z));
      g.add(koy(IZ.torna([[0.05, 0], [0.09, 0.1], [0.05, 0.16], [0, 0.2]], 7, mermer), 7.25, 1.06, z));
    }
    g.add(koy(IZ.kutu(0.05, 0.24, 1.3, celik), 7.3, 1.3, -0.04));
    g.add(koy(yazi('KONAK PIER', 0.135, '#dfe6e4', { isik: '#ffffff', guc: 1.2 }, 0.17), 7.35, 1.355, -0.04, P / 2));

    // Kuzeyde sarı gümrük cephesi: parapet, mermer söveli kapılar, üçgen tepelikli pencereler, saatli taç
    const zk = -2.05, B = 3.1;
    g.add(koy(IZ.kutu(1.0, 1.72, B, sari, S), 6.72, 0, zk));
    g.add(koy(golgesiz(IZ.kutu(0.94, 0.02, B - 0.12, '#8d5a4a')), 6.72, 1.73, zk));
    const on = new THREE.Group();
    on.add(koy(IZ.kutu(B + 0.1, 0.09, 0.1, mermer), 0, 1.36, 0.03));
    on.add(koy(IZ.kutu(B + 0.08, 0.07, 0.16, mermer), 0, 1.7, -0.02));
    on.add(koy(IZ.kutu(B + 0.04, 0.2, 0.05, mermer, { doku: 'mermer' }), 0, 0, 0.01));
    for (const x of [-0.78, 0.78]) {
      on.add(koy(dolgu(0.5, 1.06, 'basik', '#36423f', null, 8), x, 0, 0.03));
      on.add(koy(silme(0.5, 1.06, 'basik', 0.1, 0.06, mermer, null, 8), x, 0, 0.0));
      for (const t of [-0.12, 0, 0.12]) on.add(koy(golgesiz(IZ.kutu(0.02, 0.98, 0.02, '#1f2826')), x + t, 0, 0.04));
    }
    for (const x of [-1.33, -0.3, 0.3, 1.33]) {
      on.add(koy(dolgu(0.2, 0.56, 'basik', CAM, ISIK, 5), x, 0.34, 0.03));
      on.add(koy(silme(0.2, 0.56, 'basik', 0.06, 0.05, mermer, null, 5), x, 0.34, 0.0));
      on.add(koy(IZ.besikCati(0.4, 0.13, 0.07, mermer), x, 0.97, 0.03));
      on.add(koy(dis(0.03, 0.1, mermer), x, 1.1, 0.03));
    }
    on.add(koy(dolgu(0.26, 0.9, 'basik', '#36423f', null, 6), 0, 0, 0.03));
    on.add(koy(silme(0.26, 0.9, 'basik', 0.07, 0.06, mermer, null, 6), 0, 0, 0.0));
    on.add(koy(IZ.pahli(0.34, 0.36, 0.1, 0.04, mermer), 0, 1.66, 0.0));
    on.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.11, 12), '#b9a27c')), 0, 1.85, 0.06));
    on.add(koy(IZ.pahli(0.2, 0.1, 0.1, 0.03, mermer), 0, 2.0, 0.0));
    for (const x of [-1.5, -0.95, -0.5, 0.5, 0.95, 1.5]) on.add(koy(dis(0.045, 0.14, mermer), x, 1.77, -0.02));
    g.add(koy(on, 7.23, 0, zk, P / 2));

    // Sarı cephenin arkasında turuncu tuğla yan duvarlı iki uzun hol; mahyalarda ikişer kademeli fener
    g.add(koy(IZ.kutu(6.2, 1.3, B, turuncu, { doku: 'tugla' }), 3.2, 0, zk));
    for (const s of [-1, 1]) {
      const z = zk + s * 0.775;
      cati(0.1, 6.3, z - 0.79, z + 0.79, 1.3, 0.72, kir, KM);
      cati(0.6, 5.7, z - 0.3, z + 0.3, 1.86, 0.34, kir, KM);
      g.add(koy(IZ.kutu(5.0, 0.1, 0.5, '#4a4038'), 3.15, 1.78, z));
      const p = new THREE.Group();
      p.add(koy(dortgenler([[[-0.78, 0, 0], [0.78, 0, 0], [0, 0.7, 0]]], turuncu, { doku: 'tugla' }), 0, 0, 0));
      p.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.14, 14), CAM, ISIK)), 0, 0.3, 0.02));
      p.add(koy(golgesiz(ag(new THREE.TorusGeometry(0.16, 0.035, 4, 14), mermer)), 0, 0.3, 0.02));
      for (const q of [-1, 1]) p.add(cubuk([q * 0.8, 0.02, 0.02], [0, 0.74, 0.02], 0.04, mermer));
      g.add(koy(p, 6.33, 1.3, z, P / 2));
    }
    const yan = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.66;
      yan.add(koy(dolgu(0.34, 0.74, 'yuvarlak', i % 3 === 1 ? '#3d4644' : CAM, ISIK, 8), x, i % 3 === 1 ? 0 : 0.22, 0.02));
      yan.add(koy(silme(0.34, 0.74, 'yuvarlak', 0.06, 0.04, '#d9b893', null, 8), x, i % 3 === 1 ? 0 : 0.22, 0.0));
      yan.add(koy(IZ.kutu(0.05, 1.3, 0.05, celik), x + 0.33, 0, 0.04));
      yan.add(golgesiz(cubuk([x + 0.33, 0.96, 0.06], [x + 0.33, 1.28, 0.34], 0.016, celik)));
    }
    g.add(koy(yan, 3.2, 0, zk - B / 2, P));

    // Denize uzanan kol: kırmızı kırma çatılı restoranlar, güneyde boydan boya cam cephe
    g.add(koy(IZ.kutu(7.9, 1.05, 3.4, '#c9b48d', S), -3.75, 0, -1.0));
    camCephe(-7.6, 0.2, 0.75, 0.05, 1.0, 1, 18);
    g.add(koy(IZ.kutu(8.0, 0.05, 0.8, '#8f9a98', KR), -3.7, 1.1, 0.95));
    [[-1.8, 3.6], [-5.9, 3.5]].forEach(([x, w]) => {
      g.add(koy(kirmaCati(w + 0.2, 0.62, 3.7, kir, '#d8cba9'), x, 1.05, -1.05));
      g.add(koy(IZ.kutu(w * 0.52, 0.34, 1.3, '#8b5a47'), x, 1.42, -1.05));
      g.add(koy(golgesiz(IZ.kutu(w * 0.52 + 0.02, 0.14, 1.32, CAM, ISIK)), x, 1.58, -1.05));
      g.add(koy(kirmaCati(w * 0.62, 0.36, 1.7, kir, '#d8cba9'), x, 1.76, -1.05));
    });
    for (const x of [-6.9, -5.7, -4.5, -2.7, -1.5, -0.4]) {
      g.add(koy(dolgu(0.72, 0.72, 'duz', '#54524a', ISIK), x, 0.1, -2.72, P));
      const t = golgesiz(IZ.kutu(1.0, 0.03, 0.72, x > -3 ? '#e4dfd2' : '#c9c2ae'));
      t.rotation.x = -0.3;
      g.add(koy(t, x, 0.93, -3.0));
    }
    // Rıhtım kenarı: gezinti yolu, korkuluk, fenerler, masalar, bağlı tekneler
    for (const z of [-3.72]) {
      for (const y of [0.2, 0.42]) g.add(koy(golgesiz(IZ.kutu(16.2, 0.025, 0.025, celik)), 0, y, z));
      for (let i = 0; i <= 24; i++) g.add(koy(golgesiz(IZ.kutu(0.035, 0.44, 0.035, celik)), -8.1 + i * 0.675, 0, z));
    }
    for (const x of [-6.3, -3.0, 0.3, 3.4, 6.4]) lamba(g, x, 0, -3.62, 1.05);
    for (const z of [-2.3, -0.6, 1.4, 2.8]) semsiye(g, -7.95, 0, z, z < 0 ? '#c8bfa9' : '#e2dccb');
    for (const [x, z] of [[-5.6, 2.3], [-3.6, 2.3], [-1.6, 2.3]]) semsiye(g, x, 0, z, '#e2dccb');
    kisi(g, 7.8, 0, -0.3, '#8a5d58');
    kisi(g, 1.6, 0, -3.62, '#5b6f86');
    kisi(g, -4.6, 0, 2.6, '#8f7f58');
    [[-2.4, -4.75, '#3b5a70'], [3.2, -4.75, '#7a4144']].forEach(([x, z, renk]) => {
      const t = new THREE.Group();
      t.add(IZ.kabarik([[-0.95, -0.24], [0.5, -0.3], [1.1, 0], [0.5, 0.3], [-0.95, 0.24]], 0.12, renk));
      t.add(koy(IZ.kabarik([[-1.0, -0.28], [0.5, -0.34], [1.2, 0], [0.5, 0.34], [-1.0, 0.28]], 0.2, '#eceae2'), 0, 0.12, 0));
      t.add(koy(IZ.pahli(0.7, 0.16, 0.36, 0.05, '#dcd8cc'), 0, 0.32, 0));
      t.add(koy(IZ.silindir(0.015, 0.025, 2.1, 6, '#b9bcb8'), 0.3, 0.32, 0));
      t.add(cubuk([0.28, 0.7, 0], [-0.8, 0.66, 0], 0.035, '#5d6d7c'));
      g.add(koy(t, x, -0.85, z));
    });
    ayikla(g, [kutuIci((xd + xb) / 2 - 0.1, 0, 2.05, xd - xb - 0.2, H, 3.3), kutuIci(3.2, 0, zk, 6.2, 1.3, B), kutuIci(-3.75, 0, -1.0, 7.9, 1.05, 3.4)]);
    return g;
  }

  // ---------- Konak Yalı Camii ----------
  // Sekizgen gövde taş ve tuğla sıralı; kubbe kasnaksız oturur. Kapı kuzeyde (-z), kapının solunda kalın minare.
  function yaliCamii() {
    const g = new THREE.Group();
    const tas = '#d2c6b0', tugla = '#a9705a', cini = '#6fa5ae', lacivert = '#33608a', turkuaz = '#2f8f86', koyu = '#8d5b47', kursun = '#6f7678';
    const r = 2.25, ap = r * Math.cos(P / 8), s = 2 * r * Math.sin(P / 8), h = 2.55, CN = { puruz: 0.3 };
    g.add(sekizgen(3.05, 3.1, 0.1, '#cfc8ba', { doku: 'mermer' }));
    g.add(koy(sekizgen(r + 0.07, r + 0.1, 0.2, '#6d675d', { doku: 'tas' }), 0, 0.1, 0));
    g.add(koy(sekizgen(r, r, h, tas, { doku: 'tas' }), 0, 0.3, 0));
    const pano = { x: 0, w: 1.26, y: 0.1, h: 2.18 };
    yuzler(g, 8, 0, (p, i) => {
      const y = new THREE.Group(), kapi = i === 4;
      // İkişer sıra ince tuğla hatıl
      y.add(bantlar(s, sira(0.12, 2.4, 0.26), 0.045, 0.012, [pano], tugla));
      y.add(bantlar(s, sira(0.19, 2.4, 0.26), 0.03, 0.012, [pano], tugla));
      if (kapi) {
        y.add(koy(golgesiz(IZ.kutu(1.26, 2.18, 0.03, turkuaz, CN)), 0, 0.02, 0.01));
        for (let k = 0; k < 4; k++) y.add(koy(golgesiz(IZ.kutu(0.01, 2.1, 0.01, '#256f69')), (k - 1.5) * 0.34, 0.04, 0.03));
        y.add(koy(IZ.kutu(0.92, 1.72, 0.08, MERMER, { doku: 'mermer' }), 0, 0, 0.03));
        y.add(koy(dolgu(0.46, 1.16, 'basik', '#2c2925', ISIK, 8), 0, 0, 0.08));
        y.add(koy(silme(0.46, 1.16, 'basik', 0.06, 0.05, '#d8d0be', null, 8), 0, 0, 0.065));
        y.add(koy(golgesiz(IZ.kutu(0.5, 0.2, 0.02, '#cfc6b2')), 0, 1.36, 0.075));
        // Sivri tepelikli oyma taç
        y.add(koy(ag(cikar(sekil([[-0.56, 0], [0.56, 0], [0.56, 0.2], [0.36, 0.2], [0.24, 0.32], [0.1, 0.36], [0, 0.52], [-0.1, 0.36], [-0.24, 0.32], [-0.36, 0.2], [-0.56, 0.2]]), 0.1), '#ddd5c3', { doku: 'mermer' }), 0, 1.66, 0.02));
      } else {
        // Çini pano: lacivert bordür, zeminde kıvrık dal yerine baklava düzeninde çiçek
        y.add(koy(golgesiz(IZ.kutu(1.26, 2.18, 0.02, cini, CN)), 0, 0.1, 0));
        y.add(koy(silme(1.18, 2.12, 'duz', 0.04, 0.03, lacivert, CN), 0, 0.12, 0.01));
        const f = [[], []];
        for (let k = 0; k < 15; k++) for (let q = 0; q < 8; q++) {
          const x = (q - 3.5) * 0.152 + (k % 2 ? 0.03 : -0.03), yy = 0.24 + k * 0.142;
          if (Math.abs(x) < 0.44 && yy < 1.62 - Math.abs(x) * 0.9 + 0.12) continue;
          const b = (k + q) % 3 ? 0.042 : 0.055;
          f[(k + q) % 3 ? 0 : 1].push([[x - b, yy, 0.016], [x, yy - b, 0.016], [x + b, yy, 0.016], [x, yy + b, 0.016]]);
        }
        y.add(golgesiz(dortgenler(f[0], '#e2e6e0')), golgesiz(dortgenler(f[1], lacivert)));
        // Sivri kemerli mermer söve; altı parmaklıklı pencere, üstü çinili ayna
        y.add(koy(dolgu(0.78, 1.72, 'sivri', '#e4dfd2', { doku: 'mermer' }, 8), 0, 0.16, 0.022));
        y.add(koy(silme(0.6, 1.58, 'sivri', 0.09, 0.07, '#e8e4d8', null, 8), 0, 0.2, 0.02));
        y.add(koy(dolgu(0.52, 0.4, 'sivri', turkuaz, CN, 8), 0, 1.32, 0.03));
        y.add(koy(dolgu(0.5, 0.92, 'duz', '#33302b', ISIK), 0, 0.32, 0.03));
        for (const t of [-0.15, -0.05, 0.05, 0.15]) y.add(koy(golgesiz(IZ.kutu(0.018, 0.92, 0.018, '#2b2622')), t, 0.32, 0.045));
        for (const t of [0.2, 0.46, 0.72]) y.add(koy(golgesiz(IZ.kutu(0.5, 0.018, 0.018, '#2b2622')), 0, 0.32 + t, 0.05));
      }
      p.add(koy(y, 0, 0.3, ap));
    });
    // Kirpi saçak: tuğla sıraları, üstünde kurşun kaplı basık kubbe
    [[0.05, 0.08, koyu], [0.11, 0.08, tugla], [0.18, 0.08, koyu], [0.27, 0.05, kursun]].forEach(([t, k, renk], i) => g.add(koy(sekizgen(r + t, r + t - 0.03, k, renk, i === 3 ? { doku: 'kursun' } : null), 0, 2.85 + i * 0.08, 0)));
    g.add(koy(sekizgen(1.75, r + 0.2, 0.2, kursun, { doku: 'kursun' }), 0, 3.14, 0));
    g.add(koy(dilimli([[1.78, 0], [1.74, 0.28], [1.6, 0.6], [1.36, 0.9], [1.02, 1.15], [0.6, 1.33], [0.22, 1.41], [0, 1.43]], 20, 0.03, kursun, { doku: 'kursun' }), 0, 3.26, 0));
    alem(g, 0, 4.66, 0, 1.1);
    // Köşedeki külahlı yuvarlak çıkıntı
    const k = new THREE.Group();
    k.add(IZ.silindir(0.5, 0.54, 1.95, 12, tas, { doku: 'tas' }));
    for (let i = 0; i < 6; i++) k.add(koy(golgesiz(IZ.silindir(0.53, 0.53, 0.05, 12, tugla)), 0, 0.2 + i * 0.28, 0));
    k.add(koy(IZ.silindir(0.6, 0.55, 0.1, 12, koyu), 0, 1.95, 0));
    k.add(koy(IZ.torna([[0.62, 0], [0.46, 0.22], [0.2, 0.42], [0, 0.52]], 12, kursun, { doku: 'kursun' }), 0, 2.05, 0));
    g.add(koy(k, -1.72, 0.1, 1.72));
    minare(g, 1.72, 0.1, -2.05, 0.3, 5.7, 2.6, '#bfa583', '#a58a6b', { yuvarlak: true, dilim: 0.02, serefe: '#c3ab8a' });
    // Alçak demir çit ve çimen
    yuzler(g, 8, 0, (p, i) => {
      if (i === 4) return;
      const e = 2 * 3.55 * Math.tan(P / 8);
      for (const yy of [0.1, 0.34]) p.add(koy(golgesiz(IZ.kutu(e, 0.03, 0.03, '#2f3336')), 0, yy, 3.55));
      for (let q = 0; q < 9; q++) p.add(golgesiz(cubuk([((q % 9) / 9 - 0.5) * e, q % 2 ? 0.1 : 0.34, 3.55], [((q + 1) / 9 - 0.5) * e, q % 2 ? 0.34 : 0.1, 3.55], 0.01, '#2f3336')));
    });
    bank(g, -2.6, 0.1, -1.6, P * 0.75);
    kisi(g, -0.3, 0.1, -2.75, '#5b6f86');
    ayikla(g, [sekizgenIci(r, 0.3, 2.9)]);
    return g;
  }

  // ---------- Tarihi Asansör ----------
  // Kayalık: alt çokgenden üst çokgene kırıklı yüzey, üstü düz
  function kayalik(g, alt, ust, y0, y1, renk, ustRenk, tohum) {
    const r = sacici(tohum), n = alt.length, kat = 5, h = [];
    for (let k = 0; k <= kat; k++) {
      const t = k / kat, sat = [];
      for (let i = 0; i < n; i++) {
        const s = k === 0 || k === kat ? 0 : 0.95;
        sat.push([alt[i][0] + (ust[i][0] - alt[i][0]) * t + (r() - 0.5) * s, y0 + (y1 - y0) * (t + (s ? (r() - 0.5) * 0.2 : 0)), alt[i][1] + (ust[i][1] - alt[i][1]) * t + (r() - 0.5) * s]);
      }
      h.push(sat);
    }
    const d = [];
    for (let k = 0; k < kat; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      d.push([h[k][i], h[k + 1][i], h[k + 1][j]], [h[k][i], h[k + 1][j], h[k][j]]);
    }
    g.add(dortgenler(d, renk, { doku: 'siva' }));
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

  // Kule yamaçtan ayrıktır: altı beyaz kesme taş, üstü kiremit rengi tuğla. Tepede konsollu beyaz balkon,
  // üstünde kubbeli küçük makine odası; balkon köprüyle kayalığın üstüne bağlanır.
  function asansor() {
    const g = new THREE.Group();
    const tug = '#b87a5e', koyuTug = '#9b6249', kaya = '#a98a62', beyaz = '#e9e5da', demir = '#3b4046';
    const TG = { doku: 'tugla', saf: true }, TS = { doku: 'tas' };

    // Yamaç: iki kademeli kayalık. Kenar sayıları eşit olsun diye alt ve üst sınır aynı bölünür.
    const sinir = (a, b, bol, t) => { const l = parcaliKenar(0, 0, 10, 10, 10 / bol, 0, 1), r = sacici(t); return l.map(([u, v]) => [a[0] + ((b[0] - a[0]) * u) / 10 + (r() - 0.5) * 0.35, a[1] + ((b[1] - a[1]) * v) / 10 + (r() - 0.5) * 0.35]); };
    kayalik(g, sinir([-8.4, 1.8], [8.4, 11.5], 10, 7), sinir([-8.2, 2.3], [8.2, 11.4], 10, 9), 0, 3.0, kaya, '#7f8a5c', 5);
    kayalik(g, sinir([-6.6, 2.9], [7.3, 11.1], 9, 3), sinir([-6.4, 3.7], [7.1, 10.9], 9, 4), 3.0, 7.2, '#a3835a', '#76824f', 11);
    // Dario Moreno Sokağı: parke taşlı
    g.add(koy(IZ.kutu(16.6, 0.07, 1.5, '#a29884', { doku: 'parke' }), 0, 0, -2.25));

    // Kule: hafifçe incelen kare gövde. kat: [alt genişlik, üst genişlik, alt y, boy, renk]
    const z0 = 0.1, kule = new THREE.Group();
    const katlar = [[2.3, 2.0, 0, 2.55, beyaz], [1.9, 1.78, 2.75, 2.05, tug], [1.66, 1.6, 5.0, 1.45, tug]];
    katlar.forEach(([a, b, y, h, renk], n) => {
      kule.add(koy(kesikPiramit(b, a, h, renk, n ? TG : { doku: 'siva' }), 0, y, 0));
      // Kademe silmesi: üç sıra taşkın tuğla
      if (n < 2) [[0.06, 0.06], [0.14, 0.07], [0.05, 0.07]].forEach(([t, k], i) => kule.add(koy(IZ.kutu(b + 2 * t, k, b + 2 * t, i === 1 ? koyuTug : tug, TG), 0, y + h + i * 0.065, 0)));
      yuzler(kule, 4, 0, (p, yon) => {
        const yuz = (yy) => (a + ((b - a) * yy) / h) / 2;
        if (!n) {
          // Kesme taş derzleri
          for (let k = 1; k < 9; k++) p.add(koy(golgesiz(IZ.kutu(2 * yuz(k * 0.28) - 0.02, 0.014, 0.01, '#bdb8ac')), 0, y + k * 0.28, yuz(k * 0.28)));
          return;
        }
        // Köşe plasterleri (gövdeyle birlikte incelir)
        for (const s of [-1, 1]) p.add(dortgenler([[[s * a / 2 - (s > 0 ? 0.2 : 0), y, a / 2 + 0.03], [s * a / 2 + (s > 0 ? 0 : 0.2), y, a / 2 + 0.03], [s * b / 2 + (s > 0 ? 0 : 0.18), y + h, b / 2 + 0.03], [s * b / 2 - (s > 0 ? 0.18 : 0), y + h, b / 2 + 0.03]]], tug, TG));
        p.add(koy(IZ.kutu(b + 0.05, 0.1, 0.06, koyuTug, TG), 0, y + h - 0.12, b / 2 + 0.01));
        // Basık tuğla kemerli küçük pencereler: ön ve arkada ikişer, yanlarda tek
        for (const t of n === 1 ? [0.35, 1.2] : [0.25, 0.86]) for (const x of yon % 2 ? [0] : [-0.36, 0.36]) {
          const z = yuz(t + 0.2) + 0.02;
          p.add(koy(dolgu(0.2, 0.4, 'basik', '#2f2b29', ISIK, 4), x, y + t, z));
          p.add(koy(silme(0.2, 0.4, 'basik', 0.05, 0.04, koyuTug, TG, 4), x, y + t, z - 0.02));
          p.add(koy(IZ.kutu(0.32, 0.045, 0.08, '#d8cdb8'), x, y + t - 0.045, z));
        }
      });
    });
    // Eğik konsollar, beyaz balkon ve parmaklık
    yuzler(kule, 4, 0, (p) => {
      for (let k = 0; k < 7; k++) {
        const x = (k - 3) * 0.26;
        p.add(cubuk([x * 0.85, 6.32, 0.8], [x * 1.28, 6.86, 1.36], 0.035, '#4a3f38'));
        p.add(koy(IZ.kutu(0.07, 0.07, 0.6, '#4a3f38'), x * 1.28, 6.82, 1.08));
      }
      p.add(koy(IZ.kutu(2.94, 0.05, 0.07, beyaz), 0, 7.06, 1.43));
      p.add(koy(IZ.kutu(2.94, 0.06, 0.09, beyaz), 0, 7.42, 1.43));
      for (let k = 0; k < 15; k++) p.add(koy(golgesiz(IZ.kutu(0.05, 0.32, 0.05, beyaz)), (k - 7) * 0.19, 7.1, 1.43));
      p.add(koy(IZ.pahli(0.14, 0.52, 0.14, 0.03, beyaz), 1.43, 7.04, 1.43));
      p.add(koy(IZ.kure(0.08, beyaz), 1.43, 7.6, 1.43));
    });
    kule.add(koy(IZ.pahli(3.0, 0.16, 3.0, 0.04, '#d9d3c4'), 0, 6.88, 0));
    // Kubbeli makine odası
    const oda = [{ x: 0, y: 0.1, w: 0.42, h: 0.95, t: 'yuvarlak', s: koyuTug, sk: 0.06, n: 7 }];
    kule.add(koy(bina(1.24, 1.35, 1.24, 0.1, { k: oda, d: oda, b: oda, g: [Object.assign({}, oda[0], { y: 0, ic: 'kapi' })] }, tug, TG), 0, 7.04, 0));
    kule.add(koy(IZ.pahli(1.42, 0.1, 1.42, 0.03, koyuTug, TG), 0, 8.39, 0));
    kule.add(koy(IZ.torna([[0.8, 0], [0.76, 0.1], [0.66, 0.28], [0.46, 0.46], [0.2, 0.57], [0.07, 0.62], [0.05, 0.74], [0, 0.78]], 8, '#c9c6ba', { doku: 'kursun' }), 0, 8.49, 0, P / 8));
    kule.add(koy(IZ.silindir(0.008, 0.02, 0.95, 5, '#6b6f70'), 0, 9.22, 0));
    g.add(koy(kule, 0, 0, z0));

    // Çelik kirişli köprü
    g.add(koy(IZ.kutu(1.5, 0.12, 3.0, '#d9d3c4'), 0, 6.92, 3.0));
    for (const s of [-1, 1]) {
      g.add(koy(IZ.kutu(0.09, 0.3, 3.0, '#4a3f38'), s * 0.62, 6.62, 3.0));
      g.add(koy(IZ.kutu(0.08, 0.06, 2.9, beyaz), s * 0.7, 7.42, 3.05));
      for (let k = 0; k < 14; k++) g.add(koy(golgesiz(IZ.kutu(0.05, 0.38, 0.05, beyaz)), s * 0.7, 7.04, 1.7 + k * 0.21));
    }

    // Alt giriş: beyaz sıvalı, basık kemer alınlıklı, kabartma madalyonlu kapı binası
    const gir = [{ x: 0, y: 0, w: 1.0, h: 1.25, t: 'basik', ic: 'kapi', s: '#cfcabd', sk: 0.09, n: 10 }].concat([-1.2, 1.2].map((x) => ({ x, y: 0.4, w: 0.5, h: 0.8, t: 'basik', s: '#cfcabd', kayit: '#8c8577', n: 6 })));
    g.add(koy(bina(3.6, 1.62, 0.9, 0.14, { k: gir }, beyaz, { doku: 'siva' }), 0, 0, -1.42));
    g.add(koy(IZ.pahli(3.76, 0.09, 1.04, 0.03, '#d3cdbf'), 0, 1.62, -1.42));
    const al = new THREE.Group();
    al.add(koy(ag(cikar(sekil([[-1.05, 0], [1.05, 0]].concat(egri(2.1, 0.42, 'basik', 12).slice(1, -1).reverse())), 0.14), beyaz, { doku: 'siva' }), 0, 0, -0.06));
    al.add(koy(silme(2.0, 0.36, 'basik', 0.07, 0.1, '#d3cdbf', null, 12), 0, 0, 0.04));
    al.add(koy(IZ.pahli(0.5, 0.46, 0.12, 0.05, '#cfc8b6'), 0, 0.36, 0.02));
    al.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.16, 12), '#a9b3a4')), 0, 0.6, 0.09));
    al.add(koy(yazi('ASANSÖR', 0.13, '#5a4636', null, 0.16), 0, 0.06, 0.1));
    g.add(koy(al, 0, 1.71, -1.88, P));

    // Karataş evleri: sokakta ve yamaçta
    const renk = ['#d8bba4', '#a9b8b4', '#dccda4', '#c4937f', '#ddd6c6', '#b3b795', '#bfb0b8'], pan = ['#4a5f58', '#6b4038', '#46586a', '#634a37'];
    [[-6.35, 0, -0.25, 1.4, 2.5, 2.1], [-4.75, 0, -0.3, 1.5, 2.75, 2.2], [-3.1, 0, -0.2, 1.4, 2.4, 2.0], [3.1, 0, -0.2, 1.4, 2.6, 2.0], [4.75, 0, -0.3, 1.5, 2.4, 2.2], [6.4, 0, -0.25, 1.45, 2.75, 2.1],
      [3.6, 7.25, 8.8, 1.8, 2.1, 1.6], [5.7, 7.25, 8.4, 1.7, 2.3, 1.6]]
      .forEach(([x, y, z, w, h, d], i) => g.add(koy(cumbaliEv(w, h, d, renk[i % 7], pan[i % 4]), x, y, z)));

    // Kayalığın ucunda vişne rengi, beyaz söveli uzun restoran
    const pen = (n, ara) => dizi(n, ara, { y: 0.34, w: 0.3, h: 0.54, t: 'duz', s: beyaz, sk: 0.05, kayit: beyaz });
    g.add(koy(bina(4.4, 1.25, 2.2, 0.14, { k: pen(7, 0.6), g: pen(5, 0.8), d: pen(2, 0.9).concat({ x: 0, y: 0, w: 0.4, h: 0.95, t: 'duz', ic: 'kapi', s: beyaz }), b: pen(3, 0.62) }, '#8f3f40', { doku: 'siva', saf: true }), -3.7, 7.25, 5.4));
    g.add(koy(IZ.kutu(4.5, 0.12, 2.3, beyaz), -3.7, 8.5, 5.4));
    g.add(koy(kirmaCati(4.7, 0.55, 2.5, KIREMIT, beyaz), -3.7, 8.6, 5.4));
    // Kayalık kenarı boyunca beyaz dişli korkuluk
    for (const [a, b] of [[-6.1, -0.75], [0.75, 6.8]]) {
      g.add(koy(IZ.kutu(b - a, 0.06, 0.1, beyaz), (a + b) / 2, 7.58, 4.12));
      const n = Math.round((b - a) / 0.3);
      for (let i = 0; i <= n; i++) g.add(koy(golgesiz(IZ.kutu(0.06, 0.36, 0.06, beyaz)), a + ((b - a) * i) / n, 7.24, 4.12));
    }
    g.add(koy(golgesiz(IZ.kutu(7.6, 0.05, 3.2, '#b3a78f', { doku: 'parke' })), 2.7, 7.24, 5.9));
    [[1.5, 5.2, '#e2dccb'], [2.9, 5.0, '#c8bfa9'], [4.4, 5.2, '#e2dccb'], [2.2, 6.5, '#c8bfa9']].forEach(([x, z, r]) => semsiye(g, x, 7.29, z, r));

    // Yokuş merdiveni
    merdiven(g, -7.75, 0, -2.2, 0.9, 18, 0.228, 0.168, '#beb39b');
    g.add(cubuk([-7.28, 0.6, -2.1], [-7.28, 3.6, 1.8], 0.02, demir));
    for (let i = 0; i <= 6; i++) g.add(golgesiz(cubuk([-7.28, 0.1 + i * 0.5, -2.1 + i * 0.65], [-7.28, 0.6 + i * 0.5, -2.1 + i * 0.65], 0.014, demir)));
    kisi(g, 0.35, 7.04, 3.2, '#5b6f86');
    kisi(g, -0.9, 0.07, -2.4, '#8a5d58');
    selvi(g, 6.5, 7.25, 6.4, 1.0);
    selvi(g, -5.6, 7.25, 9.3, 1.1);
    selvi(g, 0.5, 7.25, 9.8, 0.9);
    // Kayalıkta tutunan maki
    [[-5.2, 3.2, 2.9], [-3.0, 3.1, 2.7], [2.6, 3.1, 2.8], [4.4, 3.2, 3.0], [6.0, 3.0, 2.8], [-6.9, 3.1, 4.5], [1.6, 5.4, 3.3], [-1.9, 5.0, 3.2]].forEach(([x, y, z], i) => {
      const m = IZ.kure(0.36 + (i % 3) * 0.1, i % 2 ? '#5f6e44' : '#6d7a48', { doku: 'yaprak' });
      m.scale.set(1.3, 0.8, 0.9);
      g.add(koy(m, x, y, z));
    });
    lamba(g, -2.1, 0.05, -2.7, 1.5);
    lamba(g, 2.1, 0.05, -2.7, 1.5);
    return g;
  }

  // ---------- Kızlarağası Hanı ----------
  // Alt kat gri kesme taş, üst kat beyaz taş ve tuğla sıralı; odaların üstünde kurşun kubbeler, tuğla bacalar.
  function kizlaragasi() {
    const g = new THREE.Group();
    const gri = '#a79e92', koyuGri = '#8a8177', beyaz = '#ddd3bf', tug = '#b28672', kursun = '#a3a7a0';
    const TS = { doku: 'tas' }, KR = { doku: 'kursun' };
    g.add(IZ.kutu(9.7, 0.08, 9.7, '#a9a294', { doku: 'parke' }));
    const D = 4.6, H1 = 1.4, H = 2.75, ic = 2.35, y0 = 0.08;

    // Beyaz ve tuğla sıralı üst duvar; söveli dikdörtgen pencereler, üstlerinde sivri tuğla ayna
    function ustDuvar(p, w, h, z, pen, kalin) {
      const a = pen.map(([x, y]) => ({ x, y, w: 0.34, h: 0.52, t: 'duz' })), y = new THREE.Group();
      y.add(koy(duvar(w, h, kalin, a, beyaz, { doku: 'siva' }, true), 0, 0, -kalin / 2));
      const engel = a.map((q) => ({ x: q.x, w: 0.48, y: q.y - 0.06, h: 0.64 }));
      y.add(bantlar(w, sira(0.02, h - 0.12, 0.17), 0.065, 0.012, engel, tug, { doku: 'tugla' }));
      a.forEach((q) => {
        y.add(koy(dolgu(0.36, 0.54, 'duz', '#37383a', ISIK), q.x, q.y, -0.08));
        y.add(koy(silme(0.34, 0.52, 'duz', 0.07, 0.04, koyuGri), q.x, q.y, 0));
        y.add(koy(dolgu(0.5, 0.3, 'sivri', tug, { doku: 'tugla' }, 4), q.x, q.y + 0.59, 0.02));
        y.add(koy(silme(0.5, 0.3, 'sivri', 0.035, 0.03, '#96695a', null, 4), q.x, q.y + 0.59, 0.005));
        for (const t of [-0.08, 0, 0.08]) y.add(koy(golgesiz(IZ.kutu(0.014, 0.52, 0.014, '#2f3133')), q.x + t, q.y, -0.03));
      });
      // Kirpi saçak
      y.add(koy(IZ.kutu(w + 0.02, 0.05, 0.08, tug), 0, h - 0.1, 0.02));
      for (let k = 0, n = Math.round(w / 0.25); k < n; k++) y.add(koy(golgesiz(IZ.kutu(0.12, 0.06, 0.1, '#c9a08a')), ((k + 0.5) / n - 0.5) * w, h - 0.05, 0.05));
      p.add(koy(y, 0, 0, z));
    }
    // Konsollara oturan, bir kat yükselen çıkma
    function cikma(p, x, w) {
      const c = new THREE.Group(), n = Math.round(w / 0.3), h = 1.95;
      for (let k = 0; k < n; k++) {
        const u = ((k + 0.5) / n - 0.5) * (w - 0.1);
        c.add(koy(IZ.kutu(0.12, 0.13, 0.2, koyuGri), u, -0.3, 0.1));
        c.add(koy(IZ.kutu(0.12, 0.14, 0.38, koyuGri), u, -0.17, 0.19));
      }
      c.add(koy(IZ.kutu(w + 0.06, 0.07, 0.46, koyuGri, TS), 0, -0.03, 0.22));
      const pen = [];
      for (const u of w > 2 ? [-0.84, -0.28, 0.28, 0.84] : [-0.3, 0.3]) pen.push([u, 0.22], [u, 1.12]);
      ustDuvar(c, w, h, 0.42, pen, 0.12);
      for (const s of [-1, 1]) {
        const y = new THREE.Group();
        y.add(koy(IZ.kutu(0.42, h, 0.04, beyaz, { doku: 'siva' }), 0, 0, -0.02));
        y.add(bantlar(0.42, sira(0.02, h - 0.12, 0.17), 0.065, 0.012, [], tug, { doku: 'tugla' }));
        y.rotation.y = (s * P) / 2;
        c.add(koy(y, s * (w / 2 - 0.005), 0, 0.21));
      }
      c.add(koy(IZ.kutu(w, 0.7, 0.5, beyaz), 0, h - 0.72, -0.25));
      c.add(koy(kirmaCati(w + 0.24, 0.3, 1.2, kursun, '#8f5744'), 0, h, -0.08));
      p.add(koy(c, x, H1, D));
    }

    yuzler(g, 4, 0, (p, i) => {
      const y = new THREE.Group(), kuzey = i === 2, en = 2 * D - (i % 2 ? 0.02 : 0), a = [];
      const dukkan = kuzey ? [-3.4, -2.1, 2.1, 3.4] : i === 3 ? [-3.6, -0.8, 0.8, 3.6] : [-3.3, -1.1, 1.1, 3.3];
      dukkan.forEach((x, k) => a.push({ x, y: 0, w: 0.62, h: 0.98, t: k % 2 ? 'yuvarlak' : 'basik', ic: k % 2 ? 'kapi' : 'cam', renk: '#4a3a2c', s: koyuGri, sk: 0.09, n: 7 }));
      if (kuzey) a.push({ x: 0, y: 0, w: 1.1, h: 0.92, t: 'yuvarlak', ic: 'bos', n: 14 });
      cephe(y, en, H1, 0.24, a, gri, TS);
      y.add(koy(IZ.kutu(en + 0.02, 0.05, 0.07, koyuGri), 0, H1 - 0.05, 0.12));
      if (kuzey) {
        // Dövme demir kaplı ana kapı ve kemer yazısı
        y.add(koy(silme(1.1, 0.92, 'yuvarlak', 0.14, 0.06, '#968b7e', TS, 14), 0, 0, 0.1));
        y.add(koy(dolgu(1.1, 0.92, 'yuvarlak', '#4b5661', { doku: 'metal' }, 14), 0, 0, 0.02));
        for (const x of [-0.2, 0.2]) y.add(koy(golgesiz(IZ.kutu(0.05, 0.86, 0.03, '#3b444e')), x, 0, 0.03));
        for (let k = 1; k < 5; k++) y.add(koy(golgesiz(IZ.kutu(1.06 - (k > 3 ? 0.3 : 0), 0.012, 0.012, '#333b44')), 0, k * 0.18, 0.035));
        // Harfler kemer kuşağının yayına tek tek dizilir
        'KIZLARAĞASI HANI'.split('').forEach((c, k) => {
          if (c === ' ') return;
          const a = (7.5 - k) * 0.142, m = koy(yazi(c, 0.085, '#efe3b8', { isik: '#ffe2a0' }, 0.2), -Math.sin(a) * 0.58, 0.37 + Math.cos(a) * 0.58, 0.175);
          m.rotation.z = a;
          y.add(m);
        });
      }
      p.add(koy(y, 0, y0, D - 0.12));
      const cik = kuzey ? [[0, 2.5]] : i === 3 ? [[-2.2, 1.3], [2.2, 1.3]] : [];
      const acik = [];
      for (let k = 0; k < 6; k++) for (const u of [-0.27, 0.27]) {
        const x = (k - 2.5) * 1.5 + u;
        if (!cik.some(([c, w]) => Math.abs(x - c) < w / 2 + 0.24)) acik.push([x, 0.26]);
      }
      ustDuvar(p, en, H - H1, D, acik, 0.22);
      p.children[p.children.length - 1].position.y = y0 + H1;
      cik.forEach(([x, w]) => cikma(p, x, w));

      // Avlu cephesi: altta dükkânlar ve kiremit saçak, üstte aynı düzende pencereler
      const v = new THREE.Group(), ie = 2 * ic;
      v.add(koy(IZ.kutu(ie, H1, 0.1, '#8d7f6b', TS), 0, y0, -0.05));
      for (let k = 0; k < 5; k++) {
        const x = (k - 2) * 0.86;
        v.add(koy(golgesiz(dolgu(0.66, 0.82, 'duz', '#5b4634', ISIK)), x, y0 + 0.06, 0.012));
        v.add(koy(golgesiz(IZ.kutu(0.3, 0.42, 0.03, ['#7f3f42', '#48606e', '#94713f', '#64465a', '#8f5148'][(k + i) % 5])), x + 0.16, y0 + 0.36, 0.04));
        v.add(koy(IZ.kutu(0.05, 0.98, 0.05, AHSAP), x + 0.43, y0, 0.52));
      }
      v.add(dortgenler([[[-ie / 2 + 0.62, 1.02, 0.66], [ie / 2 - 0.62, 1.02, 0.66], [ie / 2, 1.42, 0], [-ie / 2, 1.42, 0]]], '#a85f48', { doku: 'kiremit' }));
      v.add(koy(IZ.kutu(ie - 1.2, 0.05, 0.04, AHSAP), 0, 0.98, 0.63));
      ustDuvar(v, ie, H - H1, 0, [-1.75, -1.2, -0.28, 0.28, 1.2, 1.75].map((x) => [x, 0.26]), 0.12);
      v.children[v.children.length - 1].position.y = y0 + H1;
      v.rotation.y = P;
      p.add(koy(v, 0, 0, ic));
    });
    // Kurşun örtü ve oda kubbeleri
    const yc = y0 + H, d = [], e = D + 0.14, m = ic - 0.12, or = (D + ic) / 2;
    const kare = (r, y) => [[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]];
    const A = kare(e, yc), B = kare(or, yc + 0.24), C = kare(m, yc), A0 = kare(e, yc - 0.05), C0 = kare(m, yc - 0.05);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; d.push([A[i], A[j], B[j], B[i]], [B[i], B[j], C[j], C[i]], [A0[i], A0[j], A[j], A[i]], [C0[j], C0[i], C[i], C[j]]); }
    g.add(dortgenler(d, kursun, KR));
    yuzler(g, 4, 0, (p, i) => {
      for (let k = 0; k < 5; k++) p.add(koy(kubbe(0.56, 0.62, 12, '#adb0a9'), (k - 2) * 1.36 - 0.35, yc + 0.12, or));
      for (let k = 0; k < 4; k++) {
        const x = (k - 1.5) * 2.1, h = 0.62 + ((k * 7 + i * 3) % 4) * 0.08;
        p.add(koy(IZ.pahli(0.17, h, 0.17, 0.02, '#b8705a', { doku: 'tugla' }), x, yc + 0.02, k % 2 ? D - 0.5 : ic + 0.45));
        p.add(koy(IZ.torna([[0.13, 0], [0.13, 0.05], [0.08, 0.13], [0, 0.17]], 6, '#a9604b'), x, yc + 0.02 + h, k % 2 ? D - 0.5 : ic + 0.45));
      }
    });
    // Avluda ahşap kaburgalı branda gölgelik, masalar, halı sergileri
    const br = new THREE.Group(), n = 6, f = [];
    const yay = (u) => [Math.sin((u - 0.5) * 2.1) * 0.78, Math.cos((u - 0.5) * 2.1) * 0.62 - 0.02];
    for (let k = 0; k < n; k++) { const a = yay(k / n), b = yay((k + 1) / n), q = [[a[0], a[1], 1.35], [b[0], b[1], 1.35], [b[0], b[1], -1.35], [a[0], a[1], -1.35]]; f.push(q.slice().reverse(), q); }
    br.add(dortgenler(f, '#d9cfb8'));
    for (let j = 0; j < 5; j++) for (let k = 0; k < n; k++) { const a = yay(k / n), b = yay((k + 1) / n), z = -1.35 + j * 0.675; br.add(golgesiz(cubuk([a[0], a[1] + 0.01, z], [b[0], b[1] + 0.01, z], 0.022, '#9a5f3f'))); }
    for (const x of [-0.66, 0.66]) for (const z of [-1.3, 1.3]) br.add(koy(IZ.kutu(0.05, 0.98, 0.05, AHSAP), x, -0.68, z));
    g.add(koy(br, 0, 0.76, 0));
    for (const [x, z] of [[-1.15, -0.8], [-1.15, 0.7], [1.15, 0], [0.2, 0.2]]) {
      g.add(koy(IZ.kutu(0.3, 0.2, 0.3, '#a2483a'), x, 0.08, z));
      for (const s of [-1, 1]) g.add(koy(IZ.kutu(0.13, 0.13, 0.13, AHSAP), x + s * 0.26, 0.08, z));
    }
    kisi(g, 0.3, 0.08, -1.55, '#5d7a6c');
    kisi(g, -1.2, 0.08, 0.1, '#8a5d58');
    kisi(g, 0.9, 0.08, -4.8, '#5b6f86');
    return g;
  }

  // ---------- Smyrna Agorası ----------
  function agora() {
    const g = new THREE.Group(), r = sacici(42);
    const mermer = '#ddd5c4', tas = '#b9ab8c', koyu = '#a39677';
    const MR = { doku: 'mermer' }, TS = { doku: 'tas' }, ML = { doku: 'moloz' };
    g.add(IZ.kutu(11.5, 0.12, 8, '#b0a58d', ML));
    g.add(koy(golgesiz(IZ.kutu(6.6, 0.05, 2.2, '#7f8f55', { doku: 'cim' })), 0.2, 0.12, 0.62));

    // Korint düzeninde sütun: yüksek mermer kaide, yivsiz granit gövde, akantus başlık
    function korint(x, z, h, baslik) {
      const s = new THREE.Group();
      s.add(IZ.kutu(0.5, 0.07, 0.5, mermer, MR));
      s.add(koy(IZ.kutu(0.42, 0.36, 0.42, '#d5ccb9', MR), 0, 0.07, 0));
      s.add(koy(IZ.kutu(0.5, 0.06, 0.5, mermer, MR), 0, 0.43, 0));
      s.add(koy(IZ.torna([[0.22, 0], [0.23, 0.04], [0.18, 0.07], [0.2, 0.1], [0.165, 0.13]], 12, mermer, MR), 0, 0.49, 0));
      s.add(koy(IZ.torna([[0.162, 0], [0.16, h * 0.45], [0.164, h * 0.46], [0.158, h * 0.47], [0.142, h]].concat(baslik ? [] : [[0.08, h + 0.05], [0, h + 0.02]]), 12, '#b9b5ab', { doku: 'beton' }), 0, 0.62, 0));
      if (baslik) {
        const y = 0.62 + h;
        s.add(koy(IZ.torna([[0.15, 0], [0.15, 0.16], [0.23, 0.28]], 10, '#cdc3ad'), 0, y, 0));
        yuzler(s, 8, 0, (p, i) => {
          const a = dis(0.055, i % 2 ? 0.22 : 0.15, mermer);
          a.rotation.x = 0.34;
          p.add(koy(a, 0, y + (i % 2 ? 0.07 : 0.02), 0.15));
        });
        s.add(koy(IZ.pahli(0.46, 0.07, 0.46, 0.02, mermer), 0, y + 0.27, 0));
      }
      g.add(koy(s, x, 0.26, z));
    }
    // Batı stoası: basamaklı stylobat üzerinde sık dizili sütunlar; yalnız ilk ikisinin üstünde arşitrav kalmıştır
    [[10.4, 1.3], [10.1, 1.0]].forEach(([w, d], i) => g.add(koy(IZ.kutu(w, 0.07, d, i ? mermer : '#c8bda5', TS), 0, 0.12 + i * 0.07, -2.95)));
    for (let i = 0; i < 11; i++) korint(-4.7 + i * 0.94, -2.95, i === 7 ? 1.3 : i === 10 ? 0.7 : 2.3, i < 7 || i === 8);
    const ay = 0.26 + 0.62 + 2.3 + 0.34;
    g.add(koy(IZ.pahli(1.36, 0.16, 0.34, 0.03, mermer, MR), -4.23, ay, -2.95));
    g.add(koy(IZ.pahli(1.44, 0.09, 0.42, 0.03, '#cfc6b2', MR), -4.23, ay + 0.16, -2.95));
    // Kuzey bazilikasının seyrek kare ayakları ve kırık gövdeleri
    [1.5, 0.8, 1.5, 0.4, 1.2, 0.6].forEach((h, i) => g.add(koy(IZ.pahli(0.3, h, 0.3, 0.04, mermer, MR), -4.4 + i * 1.5, 0.12, -1.1)));

    // Bazilika bodrumu: art arda dizilen kemerler, üstte tonoz kalıntısı
    const bk = new THREE.Group();
    bk.add(IZ.kutu(6.9, 0.04, 2.0, '#8f8061', ML));
    bk.add(koy(IZ.kutu(6.9, 1.0, 0.22, tas, ML), 0, 0, 0.95));
    for (let i = 0; i < 9; i++) bk.add(koy(duvar(1.75, 1.5, 0.28, [{ x: 0, y: 0, w: 1.2, h: 1.2, t: 'yuvarlak', n: 14 }], i % 2 ? tas : koyu, TS), -3.25 + i * 0.81, 0, 0, P / 2));
    bk.add(koy(IZ.kutu(2.5, 0.16, 1.85, tas, ML), -2.05, 1.5, 0));
    for (let i = 0; i < 9; i++) bk.add(koy(IZ.pahli(0.3 + r() * 0.3, 0.12 + r() * 0.24, 0.3 + r() * 0.2, 0.03, i % 2 ? tas : koyu, ML), -3.0 + r() * 2.0, 1.66, (r() - 0.5) * 1.3, r()));
    bk.add(koy(golgesiz(IZ.kutu(0.05, 0.7, 0.9, '#6a5638', { isik: '#ffb85a', guc: 0.8 })), -3.44, 0.1, 0));
    g.add(koy(bk, -1.95, 0.12, 2.85));

    // Faustina Kapısı: ayakta kalan tek kemer; solda bütün, sağda yarım ayak
    const f = new THREE.Group(), kem = egri(1.7, 2.2, 'yuvarlak', 18), dis1 = egri(2.24, 2.47, 'yuvarlak', 18);
    f.add(IZ.kutu(3.1, 0.1, 0.8, '#c8bda5', TS));
    f.add(koy(serit(dis1.slice(1, -1), kem.slice(1, -1), 0.44, 0, 1, mermer, MR, true), 0, 0.1, -0.22));
    f.add(koy(serit(dis1.slice(1, -1), kem.slice(1, -1), 0.44, 0, 1, mermer, MR), 0, 0.1, 0.22, P));
    for (let i = 1; i < 18; i += 2) { const a = (i * P) / 18; f.add(koy(golgesiz(IZ.kutu(0.02, 0.24, 0.46, '#b5aa93')).rotateZ(a - P / 2), Math.cos(a) * 0.86, 1.45 + Math.sin(a) * 0.86, 0)); }
    for (const s of [-1, 1]) {
      f.add(koy(IZ.kutu(0.42, 1.0, 0.5, mermer, MR), s * 1.06, 0.1, 0));
      f.add(koy(IZ.pahli(0.5, 0.12, 0.58, 0.02, '#d5ccb9', MR), s * 1.06, 1.1, 0));
      f.add(koy(IZ.kutu(0.34, 0.3, 0.44, mermer, MR), s * 1.06, 1.22, 0));
    }
    // Sol ayağın üstünde akantus başlıklı plaster
    f.add(koy(IZ.kutu(0.36, 1.3, 0.42, mermer, MR), -1.3, 1.22, 0));
    f.add(koy(IZ.torna([[0.24, 0], [0.24, 0.14], [0.38, 0.32]], 4, '#d5ccb9'), -1.3, 2.52, 0, P / 4));
    f.add(koy(IZ.pahli(0.66, 0.1, 0.62, 0.02, mermer), -1.3, 2.84, 0));
    f.add(koy(IZ.pahli(0.34, 0.5, 0.4, 0.05, '#cfc6b2', MR), 1.3, 1.22, 0));
    g.add(koy(f, 3.75, 0.12, 2.6, -0.12));

    // Kazı alanından dizili mimari parçalar
    for (let i = 0; i < 16; i++) g.add(koy(IZ.pahli(0.22 + r() * 0.4, 0.14 + r() * 0.2, 0.2 + r() * 0.2, 0.03, i % 2 ? mermer : '#c8bda5', MR), 1.9 + (i % 6) * 0.55, 0.12, -1.5 + Math.floor(i / 6) * 0.55, r() * 0.6));
    [[3.4, 0.9, 0.3], [-1.9, 0.9, -0.5], [0.2, 0.5, 1.2]].forEach(([x, z, ry]) => {
      const t = IZ.torna([[0, 0], [0.16, 0], [0.16, 1.0], [0, 1.0]], 12, '#b9b5ab', { doku: 'beton' }), k = new THREE.Group();
      t.rotation.z = P / 2;
      k.add(koy(t, 0.5, 0.16, 0));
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
    const tas = '#9a8f80', koyu = '#857a6c', acik = '#d2c7ab', KAPI = { doku: 'tas' };
    // Surlar geceleri alttan aydınlatılır
    const ML = { doku: 'tas', isik: '#ffa552', guc: 0.04 }, TS = { doku: 'tas', isik: '#ffa552', guc: 0.04 };
    const R = 6.2, apR = R * Math.cos(P / 8), en = 2 * R * Math.sin(P / 8);

    // Mazgallı sur parçası; h2 verilirse üst kenar o yüksekliğe doğru yıkıktır
    function sur(w, h, h2) {
      const s = new THREE.Group(), ust = [], yikik = h2 !== undefined;
      if (yikik) {
        for (let i = 0; i < 12; i++) { const y = h + ((h2 - h) * i) / 11 + (r() - 0.5) * 0.4; ust.push([-w / 2 + (i * w) / 12, y], [-w / 2 + ((i + 0.85) * w) / 12, y - 0.06]); }
        ust.push([w / 2, h2 * 0.8]);
      } else {
        const n = Math.round(w / 0.72), a = w / n;
        for (let i = 0; i < n; i++) {
          const x = -w / 2 + i * a;
          ust.push([x, h], [x + a * 0.16, h], [x + a * 0.16, h + 0.34], [x + a * 0.84, h + 0.34], [x + a * 0.84, h]);
        }
        ust.push([w / 2, h]);
      }
      s.add(koy(ag(cikar(sekil([[-w / 2, 0]].concat(ust, [[w / 2, 0]])), 0.32), tas, ML), 0, 0, 0.1));
      // İç kademe (seğirdim yolu), kesme taş kaide
      s.add(koy(IZ.kutu(w, Math.max(0.3, (yikik ? h2 * 0.7 : h) - 0.34), 0.5, koyu, ML), 0, 0, -0.16));
      s.add(koy(IZ.kutu(w, 0.3, 0.98, koyu, TS), 0, 0, 0.03));
      return s;
    }
    const boy = [[2.4], [2.4], [2.2, 0.8], [2.4], [2.4], [1.1, 0.5], [2.2], [2.4]];
    yuzler(g, 8, 0, (p, i) => {
      // Yerel +z dışarı; i = 4 kuzeydeki kapı
      if (i !== 4) { p.add(koy(sur(en, boy[i][0], boy[i][1]), 0, 0, apR)); return; }
      for (const s of [-1, 1]) p.add(koy(sur(en / 2 - 0.9, 2.4), s * (en / 4 + 0.45), 0, apR));
      const k = new THREE.Group();
      cephe(k, 2.1, 2.75, 0.95, [{ x: 0, y: 0, w: 1.05, h: 1.75, t: 'sivri', ic: 'bos', n: 12 }], tas, TS);
      for (const s of [-1, 1]) almasik(k, 0, 0, s > 0 ? 0.46 : -0.51, 1.05, 1.75, 'sivri', 0.18, 0.05, '#c2b697', acik, 12);
      for (const x of [-0.84, -0.28, 0.28, 0.84]) for (const s of [-1, 1]) k.add(koy(IZ.kutu(0.38, 0.34, 0.26, tas, TS), x, 2.75, s * 0.34));
      p.add(koy(k, 0, 0, apR));
    });
    // Burçlar: yuvarlak, aşağı doğru genişleyen
    yuzler(g, 8, P / 8, (p, i) => {
      if (i === 5) {
        // Yıkık burç
        for (let k = 0; k < 9; k++) p.add(koy(IZ.pahli(0.5, 0.35 + r() * 1.2, 0.45, 0.08, k % 2 ? koyu : tas, ML), Math.sin(k * 0.7) * 0.65, 0, R + Math.cos(k * 0.7) * 0.65, k * 0.7));
        return;
      }
      const b = i % 2 === 0, br = b ? 1.05 : 0.82, h = b ? 3.0 : 2.75, n = 18, d = 0;
      p.add(koy(IZ.silindir(br * 1.14, br * 1.24, 0.4, n, koyu, TS), 0, 0, R, d));
      p.add(koy(IZ.silindir(br, br * 1.1, h, n, tas, ML), 0, 0, R, d));
      p.add(koy(golgesiz(IZ.silindir(br * 0.8, br * 0.8, 0.02, n, '#a89c86')), 0, h, R));
      const mz = new THREE.Group();
      yuzler(mz, 8, 0, (q) => q.add(koy(IZ.kutu(b ? 0.5 : 0.4, 0.36, 0.22, tas, TS), 0, 0, br * 0.98 - 0.13)));
      p.add(koy(mz, 0, h - 0.02, R));
      const mg = new THREE.Group();
      for (const a of [-1, 0, 1]) {
        const q = new THREE.Group();
        q.add(koy(dolgu(0.11, 0.55, 'yuvarlak', '#3a3226', null, 4), 0, 2.0, br * 1.04));
        q.rotation.y = (a * P) / 4;
        mg.add(q);
      }
      p.add(koy(mg, 0, 0, R));
      if (i === 2) {
        direk(p, 0, h, R, 2.6, 1.5);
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
    c.add(koy(duvar(1.7, 1.0, 0.24, [{ x: 0, y: 0, w: 0.5, h: 0.8, t: 'sivri' }], tas, KAPI), 0.98, 0.1, -0.1, P / 2));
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
  // Karada hardal sarısı eski karakol, denizin içinde köşesi kurşun kubbeli açık sarı iskele binası; arada mavi çatılı yolcu salonu.
  function pasaport() {
    const g = new THREE.Group();
    const hardal = '#cda75e', sari = '#e3cf97', beyaz = '#ebe5d6', soz = '#dcbb78', mavi = '#3f6c96', kir = '#ab5b43';
    const S = { doku: 'siva' }, SF = { doku: 'siva', saf: true };
    g.add(koy(IZ.kutu(4.3, 0.5, 5.8, '#a39c8d', { doku: 'tas' }), 1.35, -0.52, 0));
    g.add(koy(IZ.kutu(4.3, 0.03, 5.8, '#b9b3a6', { doku: 'parke' }), 1.35, -0.02, 0));
    g.add(koy(IZ.kutu(7.1, 0.5, 3.0, '#8f887a', { doku: 'tas' }), -4.35, -0.52, 0));
    g.add(koy(IZ.kutu(7.1, 0.03, 3.0, '#a08a70', { doku: 'ahsap' }), -4.35, -0.02, 0));
    for (let i = 0; i < 5; i++) for (const z of [-1.3, 1.3]) g.add(koy(IZ.silindir(0.17, 0.19, 1.1, 7, '#6a655b'), -7.6 + i * 1.6, -1.6, z));

    // Karakol: iki katlı, altta dar üçüz pencereler, üstte sivri tahfif kemerleri, geniş ahşap saçak
    const W = 4.0, Dd = 4.2, Hk = 2.9, k = new THREE.Group();
    const uclu = (x) => [-0.26, 0, 0.26].reduce((l, t) => l.concat({ x: x + t, y: 0.42, w: 0.18, h: 0.72, t: 'duz' }, { x: x + t, y: 1.74, w: 0.18, h: 0.74, t: 'duz' }), []);
    const yanlar = uclu(-1.25).concat(uclu(1.25)), kapiK = { x: 0, y: 0, w: 0.66, h: 1.1, t: 'basik', ic: 'kapi', n: 6 }, ort = [{ x: -0.18, y: 1.74, w: 0.22, h: 0.7, t: 'yuvarlak', n: 6 }, { x: 0.18, y: 1.74, w: 0.22, h: 0.7, t: 'yuvarlak', n: 6 }];
    k.add(bina(W, Hk, Dd, 0.16, { d: yanlar.concat(kapiK, ort), b: yanlar.concat(kapiK, ort), g: yanlar.concat(ort), k: yanlar.concat(ort) }, hardal, SF));
    yuzler(k, 4, 0, (p, i) => {
      const z = (i % 2 ? W : Dd) / 2, en = i % 2 ? Dd : W;
      p.add(koy(IZ.kutu(en + 0.03, 0.22, 0.05, '#b9ab8c', { doku: 'tas' }), 0, 0, z));
      p.add(koy(IZ.kutu(en + 0.03, 0.05, 0.05, beyaz), 0, 1.42, z));
      for (const x of [-1.25, 1.25]) {
        p.add(koy(silme(0.8, 1.02, 'sivri', 0.05, 0.05, soz, null, 8), x, 1.68, z - 0.01));
        p.add(koy(silme(0.76, 0.78, 'duz', 0.05, 0.05, soz), x, 0.4, z - 0.01));
        p.add(koy(IZ.kutu(0.84, 0.13, 0.03, beyaz), x, 1.24, z));
        for (const y of [0.36, 1.66]) p.add(koy(IZ.kutu(0.9, 0.05, 0.1, beyaz), x, y, z + 0.02));
      }
      for (const x of [-en / 2 + 0.08, en / 2 - 0.08]) p.add(koy(IZ.kutu(0.2, Hk, 0.05, soz), x, 0, z));
      for (let q = 0; q < 8; q++) p.add(golgesiz(cubuk([(q - 3.5) * 0.52, Hk - 0.32, z], [(q - 3.5) * 0.52, Hk - 0.02, z + 0.3], 0.022, AHSAP)));
    });
    k.add(koy(IZ.pahli(0.05, 0.22, 0.9, 0.02, '#2f4c78'), W / 2 + 0.3, 1.2, 0));
    k.add(koy(kirmaCati(W + 0.76, 0.95, Dd + 0.76, kir, AHSAP), 0, Hk, 0));
    for (const [x, z] of [[-1.35, 0.9], [1.3, 0.9], [0.8, -1.3], [-1.2, -1.2]]) {
      k.add(koy(IZ.pahli(0.22, 0.62, 0.22, 0.02, beyaz, S), x, Hk + 0.28, z));
      for (const t of [-0.08, 0.08]) k.add(koy(IZ.kutu(0.04, 0.14, 0.22, beyaz), x + t, Hk + 0.9, z));
      k.add(koy(IZ.piramit(0.3, 0.16, 0.3, beyaz), x, Hk + 1.04, z));
    }
    g.add(koy(k, 1.15, 0, 0));

    // Yolcu salonu: mavi çelik dikmeler, camekân, dalgalı metal çatı
    g.add(koy(golgesiz(IZ.kutu(3.5, 1.1, 1.5, '#4c6a78', { isik: '#ffe2ae', doku: 'cam', guc: 0.7 })), -2.6, 0, 0));
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
      g.add(koy(IZ.kutu(0.07, 1.32, 0.07, mavi, { doku: 'metal' }), -4.3 + i * 0.49, 0, s * 1.05));
      g.add(koy(golgesiz(IZ.kutu(0.03, 1.1, 0.02, '#dfe3e2')), -4.05 + i * 0.44, 0, s * 0.76));
    }
    for (const s of [-1, 1]) {
      g.add(koy(golgesiz(IZ.kutu(3.5, 0.3, 0.02, '#cfd4d2')), -2.6, 0, s * 0.765));
      g.add(koy(IZ.kutu(4.0, 0.2, 0.05, mavi, { doku: 'metal', saf: true }), -2.65, 1.26, s * 1.3));
      g.add(koy(yazi('PASAPORT', 0.13, '#ffffff', { isik: '#ffffff', guc: 1.1 }, 0.18), -2.65, 1.3, s * 1.335, s > 0 ? 0 : P));
    }
    g.add(koy(IZ.besikCati(2.7, 0.3, 4.0, '#54799b', { doku: 'metal' }), -2.65, 1.44, 0, P / 2));

    // Deniz üstündeki iskele binası
    const b = new THREE.Group(), w = 3.0, d = 2.2, h = 2.15;
    const pn = (n, ara) => dizi(n, ara, { y: 0.4, w: 0.24, h: 0.5, t: 'duz', s: beyaz, sk: 0.045 }).concat(dizi(n, ara, { y: 1.28, w: 0.24, h: 0.54, t: 'duz', s: beyaz, sk: 0.045 }));
    b.add(bina(w, h, d, 0.14, { g: pn(5, 0.55), k: pn(5, 0.55), b: pn(3, 0.6), d: pn(3, 0.6) }, sari, S));
    yuzler(b, 4, 0, (p, i) => {
      const z = (i % 2 ? w : d) / 2, en = i % 2 ? d : w;
      p.add(koy(IZ.kutu(en + 0.03, 0.06, 0.05, beyaz), 0, 1.03, z));
      for (const s of [-1, 1]) p.add(koy(IZ.kutu(0.16, h, 0.04, beyaz), s * (en / 2 - 0.07), 0, z));
    });
    b.add(koy(kirmaCati(w + 0.44, 0.62, d + 0.44, kir, beyaz), 0, h, 0));
    // Ortada yükselen küçük çatı katı, balkon
    b.add(koy(IZ.kutu(0.9, 0.62, 0.9, sari, S), 0.35, h + 0.1, 0));
    b.add(koy(kirmaCati(1.16, 0.3, 1.16, kir, beyaz), 0.35, h + 0.72, 0));
    b.add(koy(IZ.kutu(0.9, 0.07, 0.4, beyaz), 0, 1.12, d / 2 + 0.2));
    for (let q = 0; q < 7; q++) b.add(koy(golgesiz(IZ.kutu(0.03, 0.26, 0.03, beyaz)), (q - 3) * 0.14, 1.19, d / 2 + 0.38));
    b.add(koy(IZ.kutu(0.9, 0.04, 0.05, beyaz), 0, 1.44, d / 2 + 0.38));
    // Köşe kulesi: pencereli sekizgen, çan biçimli kurşun kubbe
    const ku = new THREE.Group();
    ku.add(koy(sekizgen(0.52, 0.52, h + 0.42, sari, S), 0, 0, 0));
    yuzler(ku, 8, 0, (p) => {
      p.add(koy(dolgu(0.2, 0.44, 'yuvarlak', CAM, ISIK, 5), 0, h - 0.18, 0.5));
      p.add(koy(silme(0.2, 0.44, 'yuvarlak', 0.04, 0.03, beyaz, null, 5), 0, h - 0.18, 0.485));
      p.add(koy(dolgu(0.2, 0.5, 'duz', CAM, ISIK), 0, 0.45, 0.5));
    });
    ku.add(koy(sekizgen(0.72, 0.56, 0.1, beyaz), 0, h + 0.4, 0));
    ku.add(koy(IZ.torna([[0.78, 0], [0.6, 0.08], [0.5, 0.18], [0.5, 0.34], [0.4, 0.54], [0.22, 0.7], [0.08, 0.8], [0.05, 0.94], [0.09, 1.0], [0, 1.12]], 14, '#a9adab', { doku: 'kursun' }), 0, h + 0.5, 0));
    b.add(koy(ku, -w / 2 + 0.12, 0, -d / 2 + 0.12));
    b.add(koy(IZ.silindir(0.012, 0.02, 1.2, 5, '#8b8f90'), 1.1, h + 0.4, 0));
    g.add(koy(b, -6.2, 0, 0.1));
    direk(g, -4.45, 0.05, 1.32, 2.1, 0.85);

    // Körfez vapuru (beyaz üst yapı, lacivert tekne) ve küçük römorkör
    const v = new THREE.Group(), gv = (o, u) => [[-2.0, -o], [1.0, -o], [1.75, -o * 0.55], [u, 0], [1.75, o * 0.55], [1.0, o], [-2.0, o]];
    v.add(IZ.kabarik(gv(0.62, 2.1), 0.32, '#2f4a7c'));
    v.add(koy(IZ.kabarik(gv(0.7, 2.25), 0.32, '#eeede6'), 0, 0.32, 0));
    v.add(koy(golgesiz(IZ.kutu(2.7, 0.14, 1.41, '#2d3b48', ISIK)), -0.45, 0.42, 0));
    v.add(koy(IZ.pahli(2.7, 0.5, 1.16, 0.1, '#eeede6'), -0.3, 0.64, 0));
    v.add(koy(golgesiz(IZ.kutu(2.5, 0.2, 1.18, '#2d3b48', ISIK)), -0.3, 0.8, 0));
    v.add(koy(IZ.pahli(0.9, 0.36, 0.8, 0.1, '#eeede6'), 0.45, 1.14, 0));
    v.add(koy(golgesiz(IZ.kutu(0.92, 0.14, 0.7, '#2d3b48', ISIK)), 0.47, 1.28, 0));
    v.add(koy(golgesiz(IZ.kutu(0.7, 0.03, 0.84, '#b0483c')), 0.45, 1.5, 0));
    for (const s of [-1, 1]) {
      v.add(koy(golgesiz(IZ.kutu(1.5, 0.02, 0.02, '#8b8f90')), -0.95, 1.36, s * 0.54));
      for (let i = 0; i < 6; i++) v.add(koy(golgesiz(IZ.kutu(0.018, 0.22, 0.018, '#8b8f90')), -1.65 + i * 0.28, 1.14, s * 0.54));
    }
    v.add(koy(IZ.silindir(0.012, 0.03, 0.6, 5, '#d9dad6'), 0.3, 1.5, 0));
    g.add(koy(v, -4.6, -0.98, -2.45));
    const m = new THREE.Group();
    m.add(IZ.kabarik([[-0.8, -0.3], [0.5, -0.3], [0.95, 0], [0.5, 0.3], [-0.8, 0.3]], 0.28, '#2f5d9a'));
    m.add(koy(IZ.pahli(0.55, 0.42, 0.42, 0.04, '#e9e6dc'), -0.05, 0.28, 0));
    m.add(koy(golgesiz(IZ.kutu(0.57, 0.14, 0.36, '#2d3b48', ISIK)), -0.05, 0.46, 0));
    m.add(koy(IZ.silindir(0.012, 0.02, 0.6, 5, '#8b8f90'), -0.2, 0.7, 0));
    g.add(koy(m, -6.4, -0.95, 2.1));

    // Babalar, halat korkuluk, lambalar, yolcular
    for (const x of [-7.6, -6.0, -4.4, -2.8]) for (const z of [-1.38, 1.38]) g.add(koy(IZ.torna([[0.09, 0], [0.06, 0.06], [0.06, 0.17], [0.11, 0.21], [0, 0.27]], 7, '#3a3d3f'), x, 0, z));
    for (const z of [-2.7, 2.7]) { lamba(g, 3.3, 0, z, 1.4); lamba(g, -0.6, 0, z, 1.4); }
    bank(g, 2.6, 0, 2.6, 0);
    kisi(g, -4.6, 0, 1.0, '#5b6f86');
    kisi(g, 3.4, 0, 0.5, '#8a5d58');
    kisi(g, 0.4, 0, 2.7, '#8f7f58');
    return g;
  }
  // ---------- Aziz Polikarp Kilisesi ----------
  // Dışı sade: krem sıvalı alçak yan nefler, tepe pencereli orta nef, köşede kiremit kubbeli küçük çan kulesi; arkasında üç katlı papaz evi.
  function polikarp() {
    const g = new THREE.Group();
    const krem = '#dcc592', golge = '#d0b67f', soz = '#e6dfcd', yesil = '#3f6b4c', kir = '#a8614a', oluk = '#8a8f8d';
    const S = { doku: 'siva' }, KM = { doku: 'kiremit' };
    g.add(IZ.kutu(6.2, 0.06, 11.2, '#aaa395', { doku: 'parke' }));
    const N = new THREE.Group(), L = 7.0, yh = 1.95, oh = 2.95;
    // Yan nefler: sağır duvarda ikişer ikiz kemerli pencere, düşey oluklar
    N.add(IZ.kutu(4.7, yh, L, krem, S));
    N.add(koy(IZ.kutu(4.74, 0.34, L + 0.04, golge, S), 0, 0, 0));
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      for (const x of [-1.9, 1.7]) {
        p.add(koy(dolgu(0.62, 1.0, 'yuvarlak', '#8d9a9e', { doku: 'siva' }, 10), x, 0.62, 0.02));
        for (const t of [-0.14, 0.14]) p.add(koy(dolgu(0.22, 0.72, 'yuvarlak', '#38454f', ISIK, 7), x + t, 0.66, 0.035));
        p.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.08, 8), '#38454f', ISIK)), x, 1.44, 0.035));
        for (let k = 0; k < 4; k++) p.add(koy(golgesiz(IZ.kutu(0.52, 0.014, 0.014, '#59646b')), x, 0.76 + k * 0.15, 0.05));
      }
      for (const x of [-3.3, -0.9, 0.7, 2.9]) p.add(koy(golgesiz(IZ.kutu(0.07, yh, 0.07, oluk)), x, 0, 0.04));
      p.add(koy(IZ.kutu(L + 0.2, 0.07, 0.09, oluk), 0, yh - 0.04, 0.2));
      p.rotation.y = (s * P) / 2;
      N.add(koy(p, s * 2.35, 0, 0));
      const q = [[s * 2.56, yh, -L / 2 - 0.08], [s * 2.56, yh, L / 2 + 0.08], [s * 1.28, 2.36, L / 2 + 0.08], [s * 1.28, 2.36, -L / 2 - 0.08]];
      N.add(dortgenler([s > 0 ? q.slice().reverse() : q], kir, KM));
      for (const z of [-L / 2, L / 2]) N.add(dortgenler([[[s * 2.35, yh, z], [s * 1.3, yh, z], [s * 1.3, 2.34, z]], [[s * 1.3, 2.34, z], [s * 1.3, yh, z], [s * 2.35, yh, z]]], krem, S));
    }
    // Orta nef: beşer yuvarlak kemerli tepe penceresi
    N.add(IZ.kutu(2.7, oh, L, krem, S));
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      for (let k = 0; k < 5; k++) {
        p.add(koy(dolgu(0.32, 0.42, 'yuvarlak', '#4a4038', ISIK, 7), (k - 2) * 1.3, 2.43, 0.02));
        p.add(koy(silme(0.32, 0.42, 'yuvarlak', 0.05, 0.03, golge, null, 7), (k - 2) * 1.3, 2.43, 0));
      }
      p.rotation.y = (s * P) / 2;
      N.add(koy(p, s * 1.35, 0, 0));
    }
    N.add(koy(besik(3.1, 0.78, L - 0.16, kir), 0, oh - 0.02, 0));
    for (const z of [-1, 1]) N.add(koy(IZ.besikCati(3.0, 0.76, 0.16, krem, S), 0, oh, z * (L / 2 - 0.05)));
    // Giriş cephesi: kemerli kapı, yuvarlak pencere
    const on = new THREE.Group();
    on.add(koy(dolgu(0.8, 1.5, 'yuvarlak', '#5a3b2a', { doku: 'ahsap' }, 12), 0, 0.06, 0.02));
    on.add(koy(silme(0.8, 1.5, 'yuvarlak', 0.12, 0.07, soz, null, 12), 0, 0.06, 0));
    on.add(koy(golgesiz(ag(new THREE.CircleGeometry(0.3, 16), '#4a5f74', ISIK)), 0, 2.36, 0.02));
    on.add(koy(golgesiz(ag(new THREE.TorusGeometry(0.32, 0.05, 4, 16), soz)), 0, 2.36, 0.02));
    for (let i = 0; i < 4; i++) { const c = golgesiz(ag(new THREE.PlaneGeometry(0.025, 0.6), soz)); c.rotation.z = (i * P) / 4; on.add(koy(c, 0, 2.36, 0.035)); }
    on.add(koy(IZ.kutu(1.3, 0.07, 0.4, '#c6bfb0'), 0, 0.05, 0.2));
    on.rotation.y = P;
    N.add(koy(on, 0, 0, -L / 2));
    // Doğu ucunda mihrap bloğu ve basık sekizgen kiremit kubbe
    N.add(koy(IZ.kutu(2.3, 2.75, 1.2, krem, S), 0, 0, L / 2 + 0.55));
    N.add(koy(IZ.kutu(2.44, 0.08, 1.34, soz), 0, 2.75, L / 2 + 0.55));
    N.add(koy(IZ.torna([[1.02, 0], [0.9, 0.2], [0.62, 0.4], [0.28, 0.52], [0, 0.56]], 8, kir, KM), 0, 2.83, L / 2 + 0.55, P / 8));
    // Çan kulesi: kare gövde pahlanarak sekizgene döner; panjurlu açıklıklar, geniş saçaklı kiremit kubbe
    const k = new THREE.Group(), kr = 0.62;
    k.add(kesikPiramit(1.42, 1.5, 2.7, krem, S));
    const d = [], T = 0.71, a8 = kr * Math.cos(P / 8), q8 = kr * Math.sin(P / 8), alt = [[-T, T], [T, T], [T, -T], [-T, -T]], us = [];
    for (let i = 0; i < 8; i++) { const a = -P / 8 + (i * P) / 4; us.push([Math.sin(a) * kr, 3.35, Math.cos(a) * kr]); }
    for (let i = 0; i < 4; i++) {
      const A = alt[i], B = alt[(i + 1) % 4];
      d.push([[A[0], 2.7, A[1]], [B[0], 2.7, B[1]], us[i * 2 + 1], us[i * 2]], [[B[0], 2.7, B[1]], us[(i * 2 + 2) % 8], us[i * 2 + 1]]);
    }
    k.add(dortgenler(d, krem, S));
    k.add(koy(sekizgen(0.4, 0.4, 0.86, '#2f2a26'), 0, 3.3, 0));
    yuzler(k, 8, 0, (p, i) => {
      p.add(koy(IZ.kutu(2 * q8 + 0.02, 0.14, 0.08, krem, S), 0, 3.32, a8 - 0.03));
      p.add(koy(IZ.kutu(2 * q8 + 0.02, 0.12, 0.08, krem, S), 0, 4.06, a8 - 0.03));
      if (i % 2) for (let t = 0; t < 7; t++) p.add(koy(golgesiz(IZ.kutu(2 * q8 - 0.12, 0.05, 0.05, '#8a7a5e')), 0, 3.5 + t * 0.08, a8 - 0.06));
      else p.add(koy(IZ.torna([[0.13, 0], [0.11, 0.05], [0.07, 0.16], [0, 0.24]], 8, '#6b5a35', TUNC), 0, 3.62, a8 - 0.1));
    });
    yuzler(k, 8, P / 8, (p) => p.add(koy(IZ.kutu(0.14, 0.86, 0.1, krem, S), 0, 3.32, kr - 0.06)));
    k.add(koy(sekizgen(0.84, 0.74, 0.07, soz), 0, 4.18, 0));
    k.add(koy(IZ.torna([[0.86, 0], [0.72, 0.16], [0.52, 0.38], [0.26, 0.54], [0, 0.6]], 8, kir, KM), 0, 4.25, 0, P / 8));
    k.add(koy(IZ.kutu(0.035, 0.6, 0.035, '#3b3b38'), 0, 4.8, 0));
    k.add(koy(IZ.kutu(0.3, 0.035, 0.035, '#3b3b38'), 0, 5.2, 0));
    N.add(koy(k, -1.45, 0, -L / 2 + 0.76));
    g.add(koy(N, -0.45, 0.06, -0.9));

    // Papaz evi: koyu geniş saçaklı, beyaz kemerli pencereli, üç katlı
    const w = 3.2, dd = 2.0, h = 3.75, pen = (n, ara) => [0.4, 1.55, 2.7].reduce((l, y, t) => l.concat(dizi(n, ara, { y, w: 0.3, h: 0.62, t: t === 1 ? 'duz' : 'yuvarlak', s: '#efece4', sk: 0.08, kayit: '#e4decf', n: 6 })), []);
    g.add(koy(bina(w, h, dd, 0.14, { g: pen(4, 0.74), d: pen(2, 0.8), b: pen(2, 0.8), k: pen(1, 1).map((q) => Object.assign(q, { x: 1.1 })) }, '#dbc08c', S), 1.2, 0.06, 4.5));
    g.add(koy(IZ.kutu(w + 0.04, 0.06, dd + 0.04, soz), 1.2, 1.36, 4.5));
    g.add(koy(kirmaCati(w + 0.7, 0.55, dd + 0.7, '#8f5a48', '#3f3a35'), 1.2, h + 0.06, 4.5));

    // Bahçe duvarı, yeşil demir kapı ve parmaklık
    const yol = new THREE.Group();
    for (const s of [-1, 1]) {
      yol.add(koy(IZ.kutu(2.1, 0.55, 0.16, krem, S), s * 1.75, 0, 0));
      yol.add(koy(golgesiz(IZ.kutu(2.1, 0.03, 0.03, yesil)), s * 1.75, 0.98, 0));
      for (let i = 0; i < 12; i++) yol.add(koy(golgesiz(IZ.kutu(0.022, 0.5, 0.022, yesil)), s * (0.8 + i * 0.172), 0.55, 0));
      yol.add(koy(IZ.pahli(0.3, 1.35, 0.3, 0.03, krem, S), s * 0.6, 0, 0));
      yol.add(koy(IZ.piramit(0.38, 0.14, 0.38, kir), s * 0.6, 1.35, 0));
      yol.add(koy(IZ.pahli(0.12, 0.18, 0.1, 0.02, '#fff3c4', { isik: '#ffdf8a' }), s * 0.6, 1.0, -0.2));
    }
    yol.add(koy(golgesiz(IZ.kutu(0.92, 1.15, 0.05, yesil, { doku: 'metal' })), 0, 0, 0));
    g.add(koy(yol, 0, 0.06, -5.35));
    for (const s of [-1, 1]) g.add(koy(golgesiz(IZ.kutu(1.4, 0.03, 0.62, '#6f7f50', { doku: 'cim' })), s * 1.8, 0.05, -4.9));
    selvi(g, 2.65, 0.06, -4.85, 1.0);
    selvi(g, -2.75, 0.06, 4.6, 1.1);
    agac(g, -1.7, 4.4, 0.8, '#5b7345');
    kisi(g, 0.4, 0.06, -4.85, '#5b6f86');
    return g;
  }

  // ---------- Atatürk Anıtı ----------
  // Pürüzsüz döküm yüzeyi: gövde, yarıçapı değişen boruların yumuşak birleşimiyle bir uzaklık alanında tanımlanır, alanın sıfır
  // yüzeyi ızgara üzerinde örülür. Eklem yerleri kaynaşır; köşe normalleri ve pas rengi de aynı alandan okunur.
  function heykel() {
    // Noktanın parçaya uzaklığı (dışarıda artı)
    const uzak = (q, x, y, z) => {
      const { s, u: [ax, ay, az, dx, dy, dz, dd] } = q;
      x = x / s[0] - ax; y = y / s[1] - ay; z = z / s[2] - az;
      const t = Math.min(1, Math.max(0, (x * dx + y * dy + z * dz) / dd));
      x -= t * dx; y -= t * dy; z -= t * dz;
      const u = Math.sqrt(x * x + y * y + z * z) || 1e-6, a = x / s[0], b = y / s[1], c = z / s[2];
      return ((u - q.r1 - (q.r2 - q.r1) * t) * u) / (Math.sqrt(a * a + b * b + c * c) || 1);
    };
    const kat = (f, d, k, oy) => { const m = Math.max(0, k - Math.abs(oy ? f + d : f - d)) / k; return oy ? Math.max(f, -d) + m * m * k / 4 : Math.min(f, d) - m * m * k / 4; };
    const parca = [], T = {
      deger: (p) => parca.reduce((f, q) => kat(f, uzak(q, p[0], p[1], p[2]), q.k, q.oy), 9),
      // Noktayı yüzeyin pay kadar dışına oturtur; sıkı değilse yalnız içeride kalanı çıkarır
      oturt(p, pay, siki) {
        p = p.slice();
        for (let i = 0; i < 2; i++) {
          const d = T.deger(p) - pay; if (!siki && d > 0) break;
          const g = [0, 1, 2].map((e) => { const a = p.slice(), b = p.slice(); a[e] += 0.004; b[e] -= 0.004; return T.deger(a) - T.deger(b); }), u = Math.hypot(...g) || 1;
          p = p.map((v, e) => v - (g[e] / u) * d);
        }
        return p;
      },
      // a ve b uçları, r1 ve r2 yarıçapları; k: kaynaşma payı, s: kesitin eksenlere göre ezilmesi, oy: yüzeyden oyulur
      boru(a, b, r1, r2, k, s, oy) { 
        s = s || [1, 1, 1]; const u = [0, 1, 2].map((e) => a[e] / s[e]), v = [0, 1, 2].map((e) => b[e] / s[e] - u[e]);
        parca.push({ a, b, r1, r2, k: k || 0.01, s, oy, u: [...u, ...v, v[0] * v[0] + v[1] * v[1] + v[2] * v[2] || 1] }); return T;
      },
      // [x, y, z, r] noktalarından geçen sürekli boru
      zincir(n, k, s, oy) { for (let i = 0; i < Math.max(1, n.length - 1); i++) { const b = n[Math.min(i + 1, n.length - 1)]; T.boru(n[i], b, n[i][3], b[3], k, s, oy); } return T; },
      // Yüzeyi örer. h: ızgara aralığı, kutu: [x0, y0, z0, x1, y1, z1]; kutu dışında kalan yüzey açık bırakılır; adet: hedef üçgen sayısı
      ag(h, kutu, ton, adet) {
        // Yoğrulmuş hâli js/anit-ag.js'te hazırsa oradan alınır (araclar/anit_pisir.js üretir); yoksa burada hesaplanır
        const yuva = T.yuva !== undefined ? T.yuva++ : agSira++, hazirAg = IZ.ANIT_AG && IZ.ANIT_AG.al(yuva);
        if (hazirAg) return tuncAg(hazirAg.konum, hazirAg.normal, hazirAg.renk, hazirAg.dizin);
        const nx = Math.ceil((kutu[3] - kutu[0]) / h) + 1, ny = Math.ceil((kutu[4] - kutu[1]) / h) + 1, nz = Math.ceil((kutu[5] - kutu[2]) / h) + 1, nn = nx * ny;
        const F = new Float32Array(nn * nz).fill(9);
        for (const q of parca) {
          const { a, b, r1, r2, k, s, oy } = q, pay = k + 3 * h, bas = [], son = [], rm = Math.max(r1, r2);
          for (let e = 0; e < 3; e++) {
            bas.push(Math.max(0, Math.ceil((Math.min(a[e], b[e]) - rm * s[e] - pay - kutu[e]) / h)));
            son.push(Math.min([nx, ny, nz][e] - 1, Math.floor((Math.max(a[e], b[e]) + rm * s[e] + pay - kutu[e]) / h)));
          }
          const [ax, ay, az, dx, dy, dz, dd] = q.u, t0 = 1 / s[0], t1 = 1 / s[1], t2 = 1 / s[2];
          for (let iz = bas[2]; iz <= son[2]; iz++) for (let iy = bas[1]; iy <= son[1]; iy++) for (let ix = bas[0]; ix <= son[0]; ix++) {
            let x = (kutu[0] + ix * h) * t0 - ax, y = (kutu[1] + iy * h) * t1 - ay, z = (kutu[2] + iz * h) * t2 - az, t = (x * dx + y * dy + z * dz) / dd;
            t = t < 0 ? 0 : t > 1 ? 1 : t;
            x -= t * dx; y -= t * dy; z -= t * dz;
            const u = Math.sqrt(x * x + y * y + z * z) || 1e-6, X = x * t0, Y = y * t1, Z = z * t2, i = ix + iy * nx + iz * nn;
            F[i] = kat(F[i], ((u - r1 - (r2 - r1) * t) * u) / (Math.sqrt(X * X + Y * Y + Z * Z) || 1), k, oy);
          }
        }
        // Üç yönlü ara değer; w verilirse eğim oraya yazılır
        const oku = (x, y, z) => {
          x = Math.min(nx - 1.001, Math.max(0, x)); y = Math.min(ny - 1.001, Math.max(0, y)); z = Math.min(nz - 1.001, Math.max(0, z));
          const i = x | 0, j = y | 0, k = z | 0, u = x - i, v = y - j, w = z - k, o = i + j * nx + k * nn;
          const c = (q) => (F[q] * (1 - u) + F[q + 1] * u) * (1 - v) + (F[q + nx] * (1 - u) + F[q + nx + 1] * u) * v;
          return c(o) * (1 - w) + c(o + nn) * w;
        };
        const kose = new Int32Array(F.length).fill(-1), K = [], N = [], R = [], D = [], [koyu, orta, acik] = ton, r = new THREE.Color(), g = [0, 0, 0];
        for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
          const o = x + y * nx + z * nn;
          let sx = 0, sy = 0, sz = 0, n = 0;
          for (let e = 0; e < 12; e++) {
            // Hücrenin on iki kenarı: eksen e >> 2, öteki iki yöndeki konum e'nin son iki biti
            const y3 = e >> 2, p = e & 1, q = (e >> 1) & 1, bx = y3 === 0 ? 0 : p, by = y3 === 1 ? 0 : y3 === 0 ? p : q, bz = y3 === 2 ? 0 : q;
            const i = o + bx + by * nx + bz * nn, f0 = F[i], f1 = F[i + (y3 === 0 ? 1 : y3 === 1 ? nx : nn)];
            if (f0 < 0 === f1 < 0) continue;
            const t = f0 / (f0 - f1);
            sx += bx + (y3 === 0 ? t : 0); sy += by + (y3 === 1 ? t : 0); sz += bz + (y3 === 2 ? t : 0); n++;
          }
          if (!n) continue;
          let X = x + sx / n, Y = y + sy / n, Z = z + sz / n;
          const egim = () => {
            const e = 0.7;
            g[0] = oku(X + e, Y, Z) - oku(X - e, Y, Z); g[1] = oku(X, Y + e, Z) - oku(X, Y - e, Z); g[2] = oku(X, Y, Z + e) - oku(X, Y, Z - e);
            const u = Math.hypot(g[0], g[1], g[2]) || 1; g[0] /= u; g[1] /= u; g[2] /= u;
          };
          egim();
          const f = Math.max(-0.5, Math.min(0.5, oku(X, Y, Z) / h));
          X -= g[0] * f; Y -= g[1] * f; Z -= g[2] * f;
          egim();
          // Oyuklar koyu, sırtlar aşınıp açılmış: komşu uzaklıkların ortalaması yüzeyin eğriliğini verir
          const e = 1.6, ort = (oku(X + e, Y, Z) + oku(X - e, Y, Z) + oku(X, Y + e, Z) + oku(X, Y - e, Z) + oku(X, Y, Z + e) + oku(X, Y, Z - e)) / 6 - oku(X, Y, Z);
          const px = kutu[0] + X * h, py = kutu[1] + Y * h, pz = kutu[2] + Z * h, leke = Math.sin(px * 9 + Math.sin(pz * 7) * 2) * Math.sin(pz * 8 + py * 2.5) * 0.12;
          const t = Math.min(1, Math.max(0, 0.45 + (ort / h) * (ton[3] || 1.3) + g[1] * 0.16 + leke));
          if (t < 0.5) r.copy(koyu).lerp(orta, t * 2); else r.copy(orta).lerp(acik, t * 2 - 1);
          kose[o] = K.length / 3;
          K.push(px, py, pz); N.push(g[0], g[1], g[2]); R.push(r.r, r.g, r.b);
        }
        for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
          const o = x + y * nx + z * nn, f0 = F[o];
          for (const [d, u, v] of [[1, nx, nn], [nx, nn, 1], [nn, 1, nx]]) {
            if (f0 < 0 === F[o + d] < 0) continue;
            const q = [kose[o], kose[o - u], kose[o - u - v], kose[o - v]];
            if (q.some((i) => i < 0)) continue;
            if (f0 >= 0) q.reverse();
            const uz = (i, j) => (K[i * 3] - K[j * 3]) ** 2 + (K[i * 3 + 1] - K[j * 3 + 1]) ** 2 + (K[i * 3 + 2] - K[j * 3 + 2]) ** 2;
            if (uz(q[0], q[2]) < uz(q[1], q[3])) D.push(q[0], q[1], q[2], q[0], q[2], q[3]); else D.push(q[0], q[1], q[3], q[1], q[2], q[3]);
          }
        }
        const m = tuncAg(K, N, R, seyrelt(K, N, D, adet));
        if (IZ.anitKaydi) { m.geometry.userData.yuva = yuva; IZ.anitKaydi.push(m.geometry); }
        return m;
      }
    };
    return T;
  }

  // Başka dosyalardaki heykeller de aynı yolla yoğrulur; yuva: hazır ağdaki sabit sıra (Atatürk Anıtı 0'dan başlar)
  IZ.heykel = (yuva) => { const H = heykel(); H.yuva = yuva; return H; };
  IZ.heykelTunc = (m, renk) => tunc(m, renk);
  // Grubun bütün tunç parçalarını tek ağda toplar (tek çizim)
  IZ.birlestirTunc = (g) => {
    const K = [], N = [], R = [], D = [], v = new THREE.Vector3(), don = new THREE.Matrix3(), ters = new THREE.Matrix4();
    g.updateMatrixWorld(true);
    ters.copy(g.matrixWorld).invert();
    g.traverse((m) => {
      if (!m.isMesh) return;
      const { position: p, normal: n, color: c } = m.geometry.attributes, y = new THREE.Matrix4().multiplyMatrices(ters, m.matrixWorld), bas = K.length / 3;
      don.getNormalMatrix(y);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(y); K.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(don).normalize(); N.push(v.x, v.y, v.z); R.push(c.getX(i), c.getY(i), c.getZ(i)); }
      for (let i = 0; i < m.geometry.index.count; i++) D.push(bas + m.geometry.index.getX(i));
    });
    g.clear();
    g.add(tuncAg(K, N, R, D));
  };

  // Düz bölgelerdeki köşeleri komşusuna çekerek üçgen sayısını hedefe indirir; kıvrımlı yerler sık kalır.
  // Köşeler yer değiştirmez, bu yüzden normal ve renk bozulmaz.
  function seyrelt(K, N, D, hedef) {
    const n = K.length / 3, Q = new Float64Array(n * 10), v = (i, e) => K[i * 3 + e];
    // Üçgenin dik vektörü y dizisine yazılır
    const yuz = (a, b, c, y) => {
      a *= 3; b *= 3; c *= 3;
      const x1 = K[b] - K[a], y1 = K[b + 1] - K[a + 1], z1 = K[b + 2] - K[a + 2], x2 = K[c] - K[a], y2 = K[c + 1] - K[a + 1], z2 = K[c + 2] - K[a + 2];
      y[0] = y1 * z2 - z1 * y2; y[1] = z1 * x2 - x1 * z2; y[2] = x1 * y2 - y1 * x2;
      return Math.sqrt(y[0] * y[0] + y[1] * y[1] + y[2] * y[2]);
    }, o = [0, 0, 0], y1 = [0, 0, 0];
    for (let i = 0; i < D.length; i += 3) {
      const u = yuz(D[i], D[i + 1], D[i + 2], o), [x, y, z] = o;
      if (u < 1e-12) continue;
      const p = [x / u, y / u, z / u]; p.push(-(p[0] * v(D[i], 0) + p[1] * v(D[i], 1) + p[2] * v(D[i], 2)));
      for (let j = i; j < i + 3; j++) for (let a = 0, t = D[j] * 10; a < 4; a++) for (let b = a; b < 4; b++) Q[t++] += p[a] * p[b] * u;
    }
    const bedel = (q, i) => { const x = v(i, 0), y = v(i, 1), z = v(i, 2); q *= 10; return Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; };
    const ko = [], kac = [], iz = new Int32Array(n);
    let damga = 0;
    for (let tur = 0; tur < 14 && D.length / 3 > hedef; tur++) {
      const bas = new Int32Array(n + 2), en = new Float64Array(n).fill(Infinity), es = new Int32Array(n), kilit = new Uint8Array(n);
      for (const i of D) bas[i + 2]++;
      for (let i = 2; i < n + 2; i++) bas[i] += bas[i - 1];
      const liste = new Int32Array(D.length);
      for (let i = 0; i < D.length; i++) liste[bas[D[i] + 1]++] = (i / 3) | 0;
      for (let i = 0; i < D.length; i++) {
        const a = D[i], b = D[i % 3 === 2 ? i - 2 : i + 1], ben = 1 - (N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2]);
        const uz = (v(a, 0) - v(b, 0)) ** 2 + (v(a, 1) - v(b, 1)) ** 2 + (v(a, 2) - v(b, 2)) ** 2;
const ek = uz * uz * (0.02 + ben * 0.6), c1 = bedel(a, b) + ek, c2 = bedel(b, a) + ek;
        if (c1 < en[a]) { en[a] = c1; es[a] = b; }
        if (c2 < en[b]) { en[b] = c2; es[b] = a; }
      }
      const s = []; for (let i = 0; i < n; i++) if (en[i] < Infinity) s.push(i);
      s.sort((a, b) => en[a] - en[b]);
      let kalan = D.length / 3 - hedef;
      for (const a of s.slice(0, Math.ceil(s.length * 0.6))) {
        if (kalan <= 0) break;
        const b = es[a], b0 = bas[a], b1 = bas[a + 1];
        if (kilit[a] || kilit[b]) continue;
        // Komşular ve kaç yüzde geçtikleri
        ko.length = kac.length = 0;
        for (let i = b0; i < b1; i++) for (let j = 0, f = liste[i] * 3; j < 3; j++) { const c = D[f + j]; if (c === a) continue; const n = ko.indexOf(c); if (n < 0) { ko.push(c); kac.push(1); } else kac[n]++; }
        // Kenardaki ya da çekilince yüzeyi düğümleyecek köşelere dokunulmaz
        let ortak = 0, uygun = kac.every((m) => m === 2);
        if (!uygun) continue;
        damga++;
        for (let i = bas[b]; i < bas[b + 1]; i++) for (let j = 0, f = liste[i] * 3; j < 3; j++) { const c = D[f + j]; if (c !== b && c !== a && iz[c] !== damga) { iz[c] = damga; if (ko.includes(c)) ortak++; } }
        if (ortak !== 2) continue;
        for (let i = b0; i < b1 && uygun; i++) {
          const f = liste[i] * 3, p = D[f], q = D[f + 1], t = D[f + 2];
          if (p === b || q === b || t === b) continue;
          const u = yuz(p, q, t, o), v = yuz(p === a ? b : p, q === a ? b : q, t === a ? b : t, y1);
          uygun = v > 1e-10 && o[0] * y1[0] + o[1] * y1[1] + o[2] * y1[2] >= 0.3 * u * v;
        }
        if (!uygun) continue;
        const yz = liste.subarray(b0, b1);
        for (const f of yz) for (let j = 0; j < 3; j++) if (D[f * 3 + j] === a) D[f * 3 + j] = b;
        for (const c of ko) kilit[c] = 1;
        kilit[a] = 1;
        for (let j = 0; j < 10; j++) Q[b * 10 + j] += Q[a * 10 + j];
        kalan -= 2;
      }
      const y = []; for (let i = 0; i < D.length; i += 3) if (D[i] !== D[i + 1] && D[i + 1] !== D[i + 2] && D[i] !== D[i + 2]) y.push(D[i], D[i + 1], D[i + 2]);
      if (y.length === D.length) break;
      D = y;
    }
    return D;
  }

  // Tunç: pas rengi köşelerde durur, gece projektörü bu renkle çarpılır; bütün anıt tek malzemedir
  let tuncMalzeme = null;
  let agSira = 0;
  function tuncAg(konum, normal, renk, dizin) {
    if (!tuncMalzeme) {
      tuncMalzeme = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35, emissive: '#fff1d6', emissiveIntensity: 0 });
      tuncMalzeme.userData.guc = 0.27;
      tuncMalzeme.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb * (0.75 + 0.5 * abs(normal.x));'); };
      IZ.isikliMalzemeler.push(tuncMalzeme);
    }
    // Seyreltmeden artakalan, kullanılmayan köşeler atılır
    const yer = new Int32Array(konum.length / 3).fill(-1), k = [], n = [], c = [];
    dizin = Array.from(dizin, (i) => {
      if (yer[i] < 0) { yer[i] = k.length / 3; for (let e = i * 3; e < i * 3 + 3; e++) { k.push(konum[e]); n.push(normal[e]); c.push(renk[e]); } }
      return yer[i];
    });
    const geo = new THREE.BufferGeometry(), m = new THREE.Mesh(geo, tuncMalzeme);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(k, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    geo.setIndex(dizin);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  // Hazır ağı (kutu, loft, çubuk) aynı tunca çevirir
  function tunc(m, renk) {
    const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, c = new THREE.Color(renk), R = [];
    for (let i = 0; i < p.count; i++) R.push(c.r, c.g, c.b);
    const y = tuncAg(p.array, n.array, R, m.geometry.index ? Array.from(m.geometry.index.array) : Array.from({ length: p.count }, (_, i) => i));
    y.position.copy(m.position); y.quaternion.copy(m.quaternion); y.scale.copy(m.scale);
    return y;
  }
  // İki yüzlü dalgalı kumaş: fn(u, v) → [x, y, z]
  function kumas(fn, nu, nv, renk) {
    const geo = new THREE.BufferGeometry(), K = [], D = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) K.push(...fn(i / nu, j / nv));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; D.push(a, b, a + 1, b, b + 1, a + 1); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(K, 3)); geo.setIndex(D); geo.computeVertexNormals();
    const on = tunc(new THREE.Mesh(geo), renk), N = Array.from(geo.attributes.normal.array, (q) => -q), g = new THREE.Group();
    g.add(on, tuncAg(K, N, Array.from(on.geometry.attributes.color.array), D.slice().reverse()));
    return g;
  }

  // Atın başı yerel -z yönüne (veride batıya, denize) bakar.
  function ataturkAniti() {
    const g = new THREE.Group();
    const tas = '#7c8778', derz = '#b9bda9', harf = '#454d3e', TS = { doku: 'duz', puruz: 0.88, isik: '#fff0d0', guc: 0.032 };
    const ton = (...l) => l.map((q) => new THREE.Color(q)), TUNC1 = ton('#343e39', '#74897f', '#c2d7c6'), TUNC2 = ton('#2b3330', '#5d6e66', '#aabeb0'), TUNC3 = ton('#2e3630', '#6d7b6e', '#c6d1bb');

    // Çimen, alçak taş seki ve kaldırım
    g.add(IZ.silindir(4.7, 4.8, 0.1, 40, '#c9c4b7', { doku: 'mermer' }));
    g.add(koy(golgesiz(IZ.silindir(4.4, 4.4, 0.05, 40, '#6f8350', { doku: 'cim' })), 0, 0.08, 0));
    g.add(koy(IZ.kutu(5.4, 0.1, 7.0, '#c9c4b7', { doku: 'mermer' }), 0, 0.1, -0.07));

    // ---- Kaide: yeşilimsi andezit bloklar, açık derzler ----
    const blok = (w, h, y, z0, z1) => g.add(koy(IZ.kutu(w, h, z1 - z0, tas, TS), 0, y, (z0 + z1) / 2));
    blok(4.4, 0.85, 0.15, -3.17, 3.03);
    blok(3.3, 0.54, 1.0, -0.1, 2.44);
    blok(2.4, 3.2, 1.0, -0.07, 1.9);
    blok(2.9, 0.54, 1.52, -2.36, -0.07);
    blok(1.9, 1.9, 2.0, -1.55, -0.07);
    blok(2.24, 0.09, 3.83, -1.74, -0.07);
    blok(2.4, 0.5, 3.92, -1.9, 1.9);
    blok(1.7, 0.36, 4.42, -1.66, 1.66);
    // Ön yarıda içbükey eğimli etek
    const etek = [[1.0, 0.62], [1.05, 0.52], [1.13, 0.36], [1.24, 0.2], [1.38, 0.08], [1.54, 0.02]], ed = [];
    for (let i = 0; i < 5; i++) {
      const [y0, a] = etek[i], [y1, b] = etek[i + 1], k = (y, o) => [[-1.45 - o, y, -0.07], [-1.45 - o, y, -2.36 - o], [1.45 + o, y, -2.36 - o], [1.45 + o, y, -0.07]], A = k(y0, a), B = k(y1, b);
      for (let j = 0; j < 3; j++) ed.push([A[j + 1], A[j], B[j], B[j + 1]]);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const [y0, a] = etek[i], [y1, b] = etek[i + 1], q = [[s * 1.4, y0, -0.07], [s * (1.45 + a), y0, -0.07], [s * (1.45 + b), y1, -0.07], [s * 1.4, y1, -0.07]]; ed.push(s > 0 ? q : q.reverse()); }
    g.add(dortgenler(ed, tas, TS));
    // Ön yüzde öne çıkan iki yazıt bloğu
    g.add(koy(IZ.kutu(1.18, 0.6, 0.3, tas, TS), 0, 1.5, -2.43));
    g.add(koy(IZ.kutu(1.5, 0.42, 0.7, tas, TS), 0, 1.0, -2.6));
    const yaz = (m, h, x, y, z, kal) => g.add(koy(yazi(m, h, harf, null, kal || 0.2), x, y, z, P));
    ['BÜYÜK', 'KURTARICIYA', 'İZMİRİN', 'MİNNET VE ŞÜKRANI'].forEach((m, i) => yaz(m, 0.072, 0, 1.95 - i * 0.12, -2.6));
    ['KURTULUŞ: 9 EYLÜL 1922', 'YAPILMA TARİHİ: NİSAN 1932'].forEach((m, i) => yaz(m, 0.056, 0, 1.25 - i * 0.12, -2.97));
    yaz('ORDULAR!', 0.11, 0.42, 4.53, -1.68);
    yaz('İLK HEDEFİNİZ AKDENİZDİR. İLERİ!', 0.084, 0, 4.24, -1.92);
    yaz('1 EYLÜL 1922', 0.06, 0.3, 4.11, -1.92);
    yaz('BAŞKUMANDAN', 0.056, -0.72, 4.1, -1.92);
    yaz('GAZİ M. KEMAL', 0.056, -0.72, 3.99, -1.92);
    // Derzler: her yüzde sıra çizgileri ve şaşırtmalı düşey kesikler
    const dz = [], r = sacici(23), derzle = (w, y0, y1, sirali, yer) => {
      const n = sirali, h = (y1 - y0) / n, c = (x0, y, x1, yy) => dz.push([[x0, y], [x1, y], [x1, yy], [x0, yy]].map(yer));
      for (let i = 0; i < n; i++) {
        if (i) c(-w / 2, y0 + i * h - 0.008, w / 2, y0 + i * h + 0.008);
        const m = Math.max(2, Math.round(w / 0.62));
        for (let k = 1; k < m; k++) {
          const x = -w / 2 + ((k + (r() - 0.5) * 0.5) * w) / m;
          c(x - 0.008, y0 + i * h, x + 0.008, y0 + (i + 1) * h);
          if (n > 1 && r() < 0.35) { const x2 = Math.min(w / 2, x + w / m * 0.55), y = y0 + (i + 0.5) * h; c(x, y - 0.008, x2, y + 0.008); }
        }
      }
    };
    for (const s of [-1, 1]) {
      const yan = (x, zc) => ([u, y]) => [s * x, y, zc - s * u];
      derzle(6.2, 0.15, 1.0, 2, yan(2.21, -0.07)); derzle(2.54, 1.0, 1.54, 1, yan(1.66, 1.17)); derzle(1.97, 1.54, 3.92, 4, yan(1.21, 0.915));
      derzle(2.29, 1.54, 2.06, 1, yan(1.46, -1.215)); derzle(3.8, 3.92, 4.42, 1, yan(1.21, 0)); derzle(3.32, 4.42, 4.78, 1, yan(0.86, 0));
    }
    const on = (z) => ([u, y]) => [-u, y, z], ar = (z) => ([u, y]) => [u, y, z];
    derzle(4.4, 0.15, 1.0, 2, on(-3.18)); derzle(2.9, 1.54, 2.06, 1, on(-2.37)); derzle(2.4, 3.92, 4.42, 1, on(-1.91)); derzle(1.7, 4.42, 4.78, 1, on(-1.67));
    derzle(4.4, 0.15, 1.0, 2, ar(3.04)); derzle(3.3, 1.0, 1.54, 1, ar(2.45)); derzle(2.4, 1.54, 4.42, 5, ar(1.91)); derzle(1.7, 4.42, 4.78, 1, ar(1.67));
    g.add(golgesiz(dortgenler(dz, derz)));

    // ---- Kabartmalar ----
    // Baş kalıpları bir kez dökülür, erlerde yinelenir. 1 birim: baş yüksekliğinin iki katı; yüz +z
    const basKalip = (tur, adet, h) => {
      const H = heykel();
      // Örtülü baş: önce örtü ve açıklığı, sonra içine oturan yüz
      const ortulu = tur === 2, o = ortulu ? 0.01 : 0;
      if (ortulu) H.boru([0, 0.07, -0.05], [0, -0.1, -0.06], 0.3, 0.28, 0.01).boru([0, -0.3, -0.02], [0, -0.37, 0.02], 0.2, 0.25, 0.04, [1, 0.7, 1]).boru([0, 0.0, 0.29], [0, -0.09, 0.29], 0.25, 0.22, 0.012, [0.86, 1.05, 1], true);
      H.boru([0, 0.04, -0.03], [0, -0.01, -0.01], 0.235, 0.22, ortulu ? 0.008 : 0.05, [0.92, 1, 1]).boru([0, -0.07, 0.05], [0, -0.16, 0.07], ortulu ? 0.175 : 0.165, ortulu ? 0.145 : 0.125, 0.06).boru([0, -0.22, -0.04], [0, -0.42, -0.05], 0.14, 0.17, 0.05);
      H.boru([0, 0.05, 0.215 - o], [0, -0.05, 0.265 - o], 0.025, 0.045, 0.025);
      for (const s of [-1, 1]) {
        H.boru([s * 0.05, 0.075, 0.2 - o], [s * 0.13, 0.065, 0.165 - o], 0.035, 0.03, 0.03).boru([s * 0.075, 0.015, 0.235 - o], [s * 0.1, 0.015, 0.215 - o], ortulu ? 0.028 : 0.038, ortulu ? 0.024 : 0.034, ortulu ? 0.035 : 0.02, null, true);
        H.boru([s * 0.2, 0.01, -0.03], [s * 0.2, -0.06, -0.03], 0.05, 0.035, 0.02);
        if (tur < 2) H.boru([s * 0.01, -0.1, 0.225], [s * 0.1, -0.125, 0.175], 0.036, 0.018, 0.015);
      }
      H.boru([0, -0.145, 0.215 - o], [0, -0.148, 0.215 - o], 0.022, 0.022, ortulu ? 0.03 : 0.015, [ortulu ? 1.7 : 2.4, ortulu ? 0.9 : 0.6, 1], true);
      if (tur === 0) H.boru([0, 0.11, -0.02], [0, 0.15, -0.03], 0.265, 0.24, 0.01, [1, 0.85, 1.05]).boru([0, 0.1, 0], [0, 0.09, 0.03], 0.35, 0.34, 0.015, [1, 0.13, 1.1]);
      else if (tur === 1) H.boru([0, 0.17, -0.04], [0, 0.22, -0.06], 0.265, 0.24, 0.01, [1, 0.6, 1.05]).boru([0, 0.115, 0.16], [0, 0.085, 0.24], 0.13, 0.1, 0.012, [1.35, 0.16, 1]);
      return H.ag(h || 0.062, [-0.42, -0.42, -0.4, 0.42, 0.46, 0.45], ortulu ? TUNC3.concat(0.5) : TUNC3, adet);
    };
    const KALIP = [290, 140].map((n) => [0, 1, 2].map((t) => basKalip(t, n)));
    const basKoy = (p, x, y, z, s, tur, don, eg) => { const m = KALIP[s > 0.29 ? 0 : 1][tur].clone(); m.scale.setScalar(s); m.rotation.set(eg || 0, don || 0, 0, 'YXZ'); p.add(koy(m, x, y, z)); m.rotation.y = don || 0; };
    // Er: boy 1 üzerinden ayak, kalça, diz, el konumlarıyla kurulur. o: {boy, don, eg (yana yatma), one (öne eğilme), el: [sol, sağ], ayak: [sol, sağ], bas}
    const er = (H, p, x, y, z, o) => {
      const b = o.boy, c = Math.cos(o.don || 0), s = Math.sin(o.don || 0), ce = Math.cos(o.eg || 0), se = Math.sin(o.eg || 0), cn = Math.cos(o.one || 0), sn = Math.sin(o.one || 0);
      // Kalçadan yukarısı eğilir, bütün gövde döndürülür
      const don = (v, r) => [x + (v[0] * c + v[2] * s) * b, y + v[1] * b, z + (v[2] * c - v[0] * s) * b, r * b];
      const ust = (v, r) => { let [a, h, d] = v; h -= 0.5; [h, d] = [h * cn - d * sn, d * cn + h * sn]; [a, h] = [a * ce - h * se, h * ce + a * se]; return don([a, h + 0.5, d], r); };
      const kk = 0.035 * b, ay = o.ayak || [[-0.08, 0, -0.03], [0.08, 0, 0.06]];
      H.zincir([ust([0, 0.4, 0], 0.128), ust([0, 0.47, 0], 0.118), ust([0, 0.56, 0], 0.092), ust([0, 0.67, 0.01], 0.104), ust([0, 0.76, 0], 0.09)], kk, [1.12, 1, 0.86]);
      ay.forEach((q, i) => {
        const t = i ? 1 : -1, diz = [q[0] * 0.62 + t * 0.02, 0.26 + q[1] * 0.6, q[2] * 0.6 + 0.07];
        H.zincir([don([t * 0.05, 0.45, 0], 0.08), don([diz[0], diz[1] + 0.07, diz[2]], 0.072), don(diz, 0.058)], 0.008 * b);
        H.zincir([don([diz[0], diz[1] - 0.05, diz[2] - 0.01], 0.046), don([q[0], q[1] + 0.11, q[2]], 0.043), don([q[0], q[1] + 0.045, q[2]], 0.038), don([q[0] * 1.05, q[1] + 0.03, q[2] + 0.1], 0.031)], 0.01 * b);
      });
      H.boru(ust([0, 0.565, 0], 0), ust([0, 0.575, 0], 0), 0.112 * b, 0.112 * b, 0.006, [1.14, 0.22, 0.9]);
      H.boru(ust([0, 0.82, 0], 0), ust([0, 0.84, 0.01], 0), 0.062 * b, 0.052 * b, 0.01 * b);
      o.el.forEach((q, i) => {
        const t = i ? 1 : -1, om = [t * 0.12, 0.77, 0], d = [(om[0] + q[0]) / 2 + t * 0.06, (om[1] + q[1]) / 2 - 0.06, (om[2] + q[2]) / 2 - 0.03];
        H.zincir([ust(om, 0.052), ust(d, 0.043), ust(q, 0.031)], kk * 0.7);
        H.boru(ust(q, 0), ust([q[0] - t * 0.01, q[1] + 0.02, q[2] + 0.015], 0), 0.034 * b, 0.028 * b, kk * 0.5);
      });
      const bs = ust([0, 0.93, 0.02], 0);
      basKoy(p, bs[0], bs[1], bs[2], 0.27 * b, o.bas || 0, (o.don || 0) + (o.bak || 0), (o.one || 0) * 0.5 + (o.kaldir || 0));
      return ust;
    };
    const cubukla = (p, a, b, k) => p.add(tunc(cubuk(a, b, k, tas), '#59645c'));
    const tufek = (p, a, b) => { const o = a.map((q, i) => q + (b[i] - q) * 0.42); cubukla(p, a, o, 0.03); cubukla(p, o, b, 0.016); };
    const kaya = (H, l, k) => l.forEach(([x, y, z, q, sy]) => H.boru([x, y, z], [x + q * 0.3, y, z + 0.02], q, q * 0.8, k || 0.05, [1.25, sy || 0.6, 1]));

    // Ön yüz (denize bakar): sancaklı kadın, çevresinde erler, arkada kalabalık. Yerel x sağa, z bakana doğru
    const on1 = new THREE.Group(), H1 = heykel();
    const U = (u, v, z, q) => [(u - 735) * 0.0021, (866 - v) * 0.0021, z, (q || 0) * 0.0021];
    on1.add(tunc(koy(IZ.kutu(2.0, 1.86, 0.1, tas), 0, 0, 0), '#5b665d'), tunc(koy(IZ.kutu(2.74, 0.07, 0.86, tas), 0, 0, 0.36), '#59645a'));
    for (const s of [-1, 1]) on1.add(tunc(koy(IZ.kutu(0.13, 1.72, 0.08, tas), s * 0.93, 0.06, 0.08), '#68756a'), tunc(koy(IZ.kutu(0.19, 0.08, 0.14, tas), s * 0.93, 1.77, 0.08), '#73806f'));
    // Kadın: şalvar, kuşak, cepken, omuzdan dökülen şal
    H1.zincir([U(655, 375, 0.5, 84), U(612, 460, 0.52, 76), U(600, 620, 0.56, 64), U(612, 730, 0.56, 42)], 0.05).zincir([U(660, 375, 0.5, 84), U(715, 470, 0.5, 74), U(728, 610, 0.5, 60), U(716, 725, 0.48, 40)], 0.05);
    H1.zincir([U(612, 740, 0.56, 28), U(616, 806, 0.57, 22), U(612, 822, 0.68, 18)], 0.02).zincir([U(716, 735, 0.48, 27), U(728, 796, 0.48, 21), U(734, 812, 0.58, 18)], 0.02);
    H1.zincir([U(657, 350, 0.5, 80), U(660, 292, 0.5, 60), U(656, 225, 0.52, 70), U(652, 165, 0.49, 62)], 0.05, [1.1, 1, 0.82]).zincir([U(650, 150, 0.48, 40), U(643, 100, 0.48, 26)], 0.04);
    H1.zincir([U(658, 430, 0.47, 80), U(662, 540, 0.46, 66), U(662, 640, 0.44, 44)], 0.05).boru(U(656, 215, 0.55), U(654, 185, 0.54), 0.1, 0.09, 0.09, [1.35, 1, 0.8]);
    // Kuşak, cepken kenarı ve şalvar kıvrımları
    H1.boru(U(658, 312, 0.5), U(658, 326, 0.5), 0.165, 0.17, 0.008, [1.08, 0.5, 0.86]);
    for (const [a, b, c, d, z] of [[630, 360, 588, 700, 0.71], [650, 350, 628, 690, 0.71], [604, 380, 566, 620, 0.66], [672, 350, 700, 690, 0.66], [692, 360, 742, 660, 0.64], [660, 360, 664, 600, 0.68]]) H1.zincir([U(a, b, z, 5), U((a + c) / 2 + 4, (b + d) / 2, z, 9), U(c, d, z - 0.03, 5)], 0.03, null, true);
    H1.zincir([U(586, 172, 0.47, 42), U(528, 80, 0.47, 36), U(508, 26, 0.48, 32)], 0.04).zincir([U(508, 26, 0.48, 31), U(560, 20, 0.52, 24), U(592, 40, 0.54, 18)], 0.03);
    H1.zincir([U(718, 170, 0.47, 42), U(778, 250, 0.45, 50), U(842, 330, 0.44, 46), U(872, 372, 0.42, 20)], 0.05, [1, 1, 0.7]).zincir([U(800, 370, 0.5, 26), U(836, 414, 0.52, 20)], 0.03);
    H1.zincir([U(575, 175, 0.42, 36), U(556, 250, 0.42, 34), U(562, 292, 0.42, 14)], 0.03, [1, 1, 0.6]);
    const kadinBasi = basKalip(2, 800, 0.034); kadinBasi.scale.setScalar(0.42); kadinBasi.rotation.x = -0.3;
    on1.add(koy(kadinBasi, ...U(642, 66, 0.52).slice(0, 3)));
    // Sancak
    cubukla(on1, U(596, 60, 0.53).slice(0, 3), U(520, -262, 0.5).slice(0, 3), 0.014);
    on1.add(kumas((u, v) => { const a = U(524, -245, 0.5), b = U(588, 25, 0.52), i = Math.pow(u, 0.8); return [a[0] + (b[0] - a[0]) * v + u * (0.62 - 0.12 * v), a[1] + (b[1] - a[1]) * v - i * (0.42 - 0.3 * v), 0.52 + Math.sin(u * 9 + v * 3) * 0.09 * (0.3 + u) + u * 0.05]; }, 14, 5, '#75857b'));
    // Önde dört er
    er(H1, on1, ...U(302, 850, 0.44).slice(0, 3), { boy: 1.14, don: 0.15, bak: 0.5, el: [[-0.06, 0.86, 0.13], [0.14, 0.52, 0.14]], bas: 0 });
    tufek(on1, U(362, 640, 0.62).slice(0, 3), U(370, 430, 0.6).slice(0, 3));
    er(H1, on1, ...U(452, 850, 0.26).slice(0, 3), { boy: 1.1, don: 0.5, one: 0.22, el: [[-0.03, 0.58, 0.16], [0.1, 0.55, 0.16]], bas: 0 });
    er(H1, on1, ...U(968, 850, 0.42).slice(0, 3), { boy: 1.24, don: -0.1, bak: 0.35, el: [[-0.1, 0.5, 0.15], [0.03, 0.62, 0.18]], ayak: [[-0.12, 0, -0.02], [0.1, 0, 0.08]], bas: 1 });
    tufek(on1, U(926, 590, 0.62).slice(0, 3), U(1092, 280, 0.66).slice(0, 3));
    er(H1, on1, ...U(1170, 850, 0.4).slice(0, 3), { boy: 1.22, don: 0.35, bak: 0.3, el: [[-0.13, 0.6, 0.12], [0.24, 0.62, 0.1]], ayak: [[-0.16, 0, -0.06], [0.14, 0, 0.12]], bas: 1 });
    tufek(on1, U(1290, 640, 0.42).slice(0, 3), U(1268, 330, 0.36).slice(0, 3));
    er(H1, on1, ...U(212, 850, 0.2).slice(0, 3), { boy: 1.3, don: -0.7, el: [[-0.1, 0.6, 0.14], [0.08, 0.66, 0.16]], bas: 0 });
    tufek(on1, U(236, 400, 0.44).slice(0, 3), U(118, 350, 0.42).slice(0, 3));
    // Arkadaki kalabalık: başlar ve omuzlar
    [[322, 226, 0.2, 1, -0.4], [372, 196, 0.13, 0, 0.5], [440, 246, 0.17, 1, 0], [368, 285, 0.27, 2, 0.3], [505, 262, 0.2, 1, 0.3], [830, 212, 0.14, 1, 0.3], [862, 188, 0.1, 0, 0.4], [888, 282, 0.24, 1, 0.1], [944, 214, 0.13, 2, 0.5], [1036, 300, 0.24, 2, 0.4], [806, 268, 0.2, 2, 0.2]].forEach(([u, v, z, t, d]) => {
      const q = U(u, v, z); basKoy(on1, q[0], q[1], z, 0.27, t, d);
      H1.boru([q[0] - 0.08, q[1] - 0.17, z - 0.04], [q[0] + 0.08, q[1] - 0.17, z - 0.04], 0.085, 0.085, 0.04).boru([q[0], q[1] - 0.2, z - 0.05], [q[0], q[1] - 0.6, z - 0.05], 0.13, 0.13, 0.05, [1, 1, 0.7]);
    });
    for (const [u, v0, v1] of [[352, 200, 115], [472, 200, 90], [828, 190, 104], [868, 180, 100], [1098, 340, 192]]) cubukla(on1, U(u, v0, 0.1).slice(0, 3), U(u + 4, v1, 0.1).slice(0, 3), 0.011);
    // Top namlusu, kaya ve otlar
    H1.boru(U(780, 596, 0.42), U(912, 520, 0.5), 0.085, 0.072, 0.02).boru(U(905, 524, 0.5), U(916, 518, 0.506), 0.085, 0.085, 0.01).boru(U(900, 527, 0.49), U(935, 507, 0.52), 0.045, 0.045, 0.01, null, true);
    kaya(H1, [[-1.12, 0.03, 0.42, 0.18], [-0.75, 0.02, 0.5, 0.2], [-0.42, 0.04, 0.45, 0.2], [-0.05, 0.08, 0.42, 0.22], [0.12, 0.14, 0.32, 0.18], [0.32, 0.05, 0.5, 0.2], [0.72, 0.05, 0.4, 0.22], [1.08, 0.08, 0.36, 0.22], [1.2, 0.2, 0.2, 0.17]]);
    H1.boru([1.12, 0.36, 0.3], [1.36, 0.36, 0.34], 0.06, 0.05, 0.02);
    // Kuşağa sokulu kama, gövdenin yüzeyine oturur
    const kama = [[610, 344], [648, 288], [684, 232]].map(([u, v]) => H1.oturt(U(u, v, 0.66).slice(0, 3), 0.004, 2));
    on1.add(tunc(loft(kama.map((p, i) => [...p, 0.013 + i * 0.006, 0.014]), 6, tas), '#747b6a'));
    on1.add(H1.ag(0.053, [-1.42, 0.03, 0.06, 1.42, 1.95, 0.92], TUNC3, 3600));
    on1.rotation.y = P;
    g.add(koy(on1, 0, 2.06, -1.55));

    // Yan yüzler. Yerel x sağa; güney (sol) yüzde top çeken erler, kuzey yüzde cepheye yürüyenler
    for (const s of [-1, 1]) {
      const p = new THREE.Group(), H = heykel();
      p.add(tunc(koy(IZ.kutu(1.5, 1.86, 0.08, tas), 0, 0, 0), '#525c53'), tunc(koy(IZ.kutu(1.5, 0.07, 0.42, tas), 0, 0, 0.2), '#59645a'));
      const u = (a, b, z) => [(a - 1210) * 0.003, (608 - b) * 0.0034, z];
      if (s < 0) {
        er(H, p, ...u(1008, 462, 0.24), { boy: 0.84, don: 0.5, eg: 0.18, el: [[0.02, 0.62, 0.17], [0.14, 0.58, 0.16]], ayak: [[-0.08, 0, 0], [0.16, 0.02, 0.04]], bas: 1 });
        er(H, p, ...u(1064, 455, 0.14), { boy: 0.86, don: 0.6, eg: 0.28, el: [[0.1, 0.55, 0.16], [0.22, 0.5, 0.14]], ayak: [[-0.02, 0, 0], [0.2, 0, 0.02]], bas: 1 });
        er(H, p, ...u(1176, 572, 0.26), { boy: 0.72, don: 0.7, eg: 0.42, el: [[0.12, 0.56, 0.16], [0.26, 0.5, 0.14]], ayak: [[-0.04, 0, 0], [0.26, 0, 0.02]], bas: 1 });
        er(H, p, ...u(1222, 548, 0.14), { boy: 0.72, don: 0.6, eg: 0.25, el: [[0.1, 0.52, 0.16], [0.24, 0.48, 0.14]], bas: 0 });
        for (const [a, b] of [[1292, 588], [1372, 590]]) er(H, p, ...u(a, b, 0.13), { boy: 0.6, don: -0.4, one: 0.35, el: [[-0.12, 0.5, 0.2], [0.1, 0.5, 0.2]], bas: 1 });
        H.boru(u(1300, 512, 0.3), u(1390, 530, 0.32), 0.12, 0.1, 0.02);
        for (const z of [0.36, 0.3]) cubukla(p, u(1026, 335 + z * 40, z), u(1370, 545, z), 0.012);
        kaya(H, [[-0.62, 0.24, 0.18, 0.27, 1.1], [-0.36, 0.22, 0.18, 0.26, 1.1], [-0.15, 0.08, 0.2, 0.22, 0.8], [0.2, 0.02, 0.2, 0.2], [0.55, 0.03, 0.18, 0.2]]);
      } else {
        // Sağdaki (öne yakın) er iri, geridekiler yokuş aşağı küçülür
        er(H, p, 0.55, 0.16, 0.26, { boy: 1.16, don: 0.9, el: [[0.0, 0.66, 0.18], [0.12, 0.56, 0.16]], ayak: [[-0.06, 0, -0.1], [0.06, 0.04, 0.14]], bas: 1 });
        er(H, p, 0.2, 0.28, 0.2, { boy: 0.96, don: 1.0, one: 0.12, el: [[-0.02, 0.62, 0.2], [0.1, 0.72, 0.18]], ayak: [[-0.06, 0, -0.14], [0.06, 0.05, 0.14]], bas: 1 });
        er(H, p, -0.08, 0.24, 0.14, { boy: 0.88, don: 1.0, one: 0.15, el: [[-0.02, 0.62, 0.2], [0.1, 0.6, 0.2]], ayak: [[-0.06, 0, -0.14], [0.06, 0, 0.14]], bas: 0 });
        er(H, p, -0.36, 0.06, 0.18, { boy: 0.74, don: 1.1, one: 0.35, el: [[-0.02, 0.6, 0.24], [0.1, 0.55, 0.22]], ayak: [[-0.06, 0, -0.16], [0.06, 0.06, 0.14]], bas: 1 });
        er(H, p, -0.6, 0.03, 0.1, { boy: 0.62, don: 1.1, one: 0.3, el: [[-0.02, 0.6, 0.24], [0.1, 0.55, 0.22]], bas: 2 });
        tufek(p, [0.4, 0.78, 0.42], [0.72, 1.18, 0.4]); tufek(p, [0.06, 0.8, 0.34], [0.38, 1.36, 0.3]);
        kaya(H, [[0.56, 0.08, 0.2, 0.24], [0.2, 0.14, 0.18, 0.24, 0.9], [-0.1, 0.12, 0.16, 0.22, 0.8], [-0.4, 0.02, 0.18, 0.2], [-0.62, 0.02, 0.14, 0.16]]);
      }
      p.add(H.ag(0.056, [-0.95, 0.03, 0.03, 0.95, 1.8, 0.66], TUNC3, 1050));
      p.rotation.y = (s * P) / 2;
      g.add(koy(p, s * 0.95, 2.06, -0.82));
    }
    bayrak(g, -3.3, 3.0, 4.6);
    bayrak(g, 3.3, 3.0, 4.6);

    // ---- Tunç atlı heykel ----
    // Ölçüler yandan çekilmiş fotoğrafın ızgarasındandır: [yatay, düşey, yana açıklık, yarıçap], 400 birim = 1; toynak tabanı düşeyde 955
    const h = new THREE.Group(), q = (n) => [n[2] / 400, (955 - n[1]) / 400, (n[0] - 500) / 400, n[3] / 400], nokta = (n) => q([n[0], n[1], n[2], 0]).slice(0, 3);
    const diz = (H, l, k, s, oy) => H.zincir(l.map(q), k / 400, s, oy), ince = (l, n) => { const c = [0, 2].map((e) => new THREE.CatmullRomCurve3(l.map((q) => new THREE.Vector3(q[e], q[e + 1], 0)))); return Array.from({ length: n + 1 }, (_, i) => { const a = c[0].getPoint(i / n), b = c[1].getPoint(i / n); return [a.x, a.y, b.x, b.y]; }); }, cift = (H, l, k, s, oy) => { for (const t of [-1, 1]) diz(H, l.map((n) => [n[0], n[1], n[2] * t, n[3]]), k, s, oy); };
    const kutu = (u0, v0, u1, v1, x) => [-x / 400, (955 - v1) / 400, (u0 - 500) / 400, x / 400, (955 - v0) / 400, (u1 - 500) / 400];
    const A = heykel(), sx = [0.78, 1, 1];
    // Gövde: göğüs, kaburga, bel, sağrı
    diz(A, [[300, 560, 0, 94], [380, 562, 0, 108], [480, 560, 0, 112], [600, 548, 0, 97], [700, 545, 0, 93], [742, 566, 0, 76]], 40, sx);
    cift(A, [[262, 560, 36, 62], [300, 600, 44, 56]], 34); cift(A, [[232, 585, 30, 38], [246, 612, 34, 34]], 22);
    cift(A, [[690, 520, 40, 58], [745, 575, 46, 62]], 34); cift(A, [[345, 470, 26, 50], [390, 560, 50, 48]], 40);
    // Boyun
    diz(A, [[318, 510, 0, 92], [308, 420, 0, 78], [306, 335, 0, 64], [290, 262, 0, 54], [256, 214, 0, 40]], 34, [0.6, 1, 1]);
    // Baş: alın, yanak, burun kemiği, çene, dudaklar
    diz(A, [[222, 218, 0, 36], [196, 232, 0, 33], [152, 272, 0, 27], [116, 296, 0, 22]], 14, [0.68, 1, 1]);
    cift(A, [[214, 262, 14, 38], [208, 280, 13, 34]], 12, [0.6, 1, 1]);
    diz(A, [[205, 298, 0, 18], [160, 312, 0, 14], [130, 324, 0, 13]], 12); diz(A, [[108, 300, 0, 21], [104, 312, 0, 14]], 8, [0.95, 1, 1]);
    diz(A, [[88, 322, 0, 4], [140, 317, 0, 3]], 4, [7, 1, 1], true);
    cift(A, [[196, 208, 21, 11], [180, 216, 21, 9]], 8); cift(A, [[190, 219, 25, 8], [188, 220, 25, 8]], 3); cift(A, [[190, 229, 27, 4], [180, 229, 26, 4]], 5, null, true);
    cift(A, [[99, 289, 12, 9], [104, 291, 12, 9]], 6); cift(A, [[95, 290, 18, 6], [101, 293, 19, 5]], 4, null, true);
    cift(A, [[196, 246, 24, 5], [140, 284, 18, 5]], 8);
    // Kulaklar
    cift(A, [[240, 188, 18, 13], [230, 164, 21, 12], [220, 138, 20, 3]], 5); cift(A, [[226, 176, 25, 5], [220, 156, 25, 4]], 4, null, true);
    // Sol ön bacak yerde, sağ ön bacak kalkık
    diz(A, [[285, 610, -46, 56], [272, 655, -46, 42], [262, 710, -45, 31], [254, 765, -44, 23]], 24); diz(A, [[253, 780, -44, 25], [252, 802, -44, 23]], 9);
    diz(A, [[250, 815, -44, 17], [241, 865, -42, 14], [233, 900, -41, 16]], 10); diz(A, [[232, 908, -41, 19], [214, 926, -40, 15], [200, 936, -40, 19]], 8); diz(A, [[200, 934, -40, 19], [182, 951, -40, 29]], 3);
    diz(A, [[272, 615, 46, 54], [225, 648, 48, 37], [165, 656, 49, 27], [122, 656, 50, 23]], 24); diz(A, [[108, 654, 50, 23], [103, 670, 50, 21]], 9);
    diz(A, [[101, 685, 50, 16], [98, 730, 50, 14], [95, 762, 50, 16]], 9); diz(A, [[97, 775, 50, 19], [116, 796, 50, 15], [124, 806, 50, 18]], 8); diz(A, [[123, 808, 50, 18], [131, 838, 50, 22]], 3);
    // Arka bacaklar: solu geride, sağı önde
    diz(A, [[738, 600, -46, 74], [752, 655, -50, 60], [790, 712, -50, 40], [832, 756, -48, 27]], 26); diz(A, [[850, 768, -48, 22], [862, 776, -48, 17]], 10); diz(A, [[852, 785, -48, 21], [858, 835, -47, 16], [856, 885, -46, 16]], 10);
    diz(A, [[856, 900, -46, 19], [838, 922, -46, 15], [826, 934, -46, 19]], 8); diz(A, [[832, 930, -46, 19], [816, 951, -46, 30]], 3);
    diz(A, [[690, 610, 46, 70], [676, 665, 48, 50], [678, 725, 48, 34], [686, 775, 48, 27]], 26); diz(A, [[694, 815, 48, 22], [706, 828, 48, 15]], 10); diz(A, [[688, 828, 48, 21], [664, 868, 47, 16], [642, 898, 46, 16]], 10);
    diz(A, [[632, 912, 46, 19], [610, 930, 46, 15], [598, 938, 46, 18]], 8); diz(A, [[606, 932, 46, 18], [582, 951, 46, 29]], 3);
    diz(A, [[640, 640, 0, 26], [610, 648, 0, 16]], 24);
    diz(A, [[0, 1005, 0, 50], [1000, 1005, 0, 50]], 1, [9, 1, 1], true);
    // Yele: perçem ve ense boyunca iki yana dökülen tutamlar
    const Y = heykel();
    diz(Y, [[232, 182, 0, 12], [206, 196, 4, 10], [192, 214, 8, 4]], 4); diz(Y, [[236, 184, -8, 11], [222, 206, -20, 9], [228, 232, -27, 3]], 4); diz(Y, [[244, 180, 6, 12], [236, 206, 24, 10], [246, 240, 30, 3]], 4);
    [[262, 178], [290, 186], [314, 204], [334, 228], [350, 256], [361, 286], [369, 316], [376, 346], [386, 374]].forEach(([a, b], i) => {
      const t = i % 2 ? 1 : 0.8;
      diz(Y, [[a - 8, b + 4, 0, 15], [a + 8, b + 18, -14 * t, 13], [a + 8 + i, b + 52 * t, -27, 9], [a + 14 + i, b + 80 * t, -30, 3]], 5, [0.75, 1, 1]);
      diz(Y, [[a - 10, b + 5, 2, 15], [a - 4, b + 28, 20, 14], [a - 6, b + 72, 34, 12], [a + 4 - i, b + 118 * t, 38, 3]], 5, [0.75, 1, 1]);
    });
    // Kuyruk: kökten kabarıp dökülen tutamlar
    const Ku = heykel();
    for (let i = 0; i < 9; i++) {
      const t = i / 8 - 0.5, x = Math.sin(i * 2.4) * 15, b = i % 3 * 16;
      diz(Ku, ince([[796, 498, 0, 15], [846, 506 + t * 26, x * 0.5, 15], [896 - t * 26, 540 + t * 44 * 0.6, x, 15], [914 + t * -44, 610 + t * 14, x * 1.2, 15], [922 + t * -48, 676 - b * 0.5, x, 12], [944 + t * -52, 738 - b - Math.abs(t) * 30, x * 0.7, 3]], 9), 5);
    }
    h.add(A.ag(0.0235, kutu(56, 122, 906, 966, 150), TUNC1, 3850));
    h.add(Y.ag(0.022, kutu(170, 150, 440, 500, 70), TUNC2, 950), Ku.ag(0.022, kutu(770, 470, 995, 770, 60), TUNC2, 750));

    // Eyer örtüsü, eyer ve kaşı
    const E = heykel();
    diz(E, [[405, 556, 0, 116], [560, 550, 0, 107]], 4, sx); diz(E, [[330, 560, 0, 160], [340, 560, 0, 160]], 4, [1, 1, 0.12], true);
    diz(E, [[446, 440, 0, 24], [520, 446, 0, 19], [574, 442, 0, 17]], 14, [1.8, 1, 2]);
    diz(E, [[480, 700, 0, 150], [500, 700, 0, 150]], 6, [1, 1, 2], true);
    h.add(E.ag(0.034, kutu(350, 400, 640, 580, 120), TUNC2, 380));
    // Kayışlar: tutma noktalarından geçen yassı boru
    // siki: 1 ata yapışık, 0 serbest (yalnız atın içine girmesi önlenir), 2 ayarsız
    const kayis = (l, k, siki, n) => {
      const c = new THREE.CatmullRomCurve3(l.map((s) => new THREE.Vector3(...nokta(s)))), y = c.getPoints(n || Math.ceil(l.length * 1.7)).map((v) => (siki === 2 ? [v.x, v.y, v.z] : A.oturt([v.x, v.y, v.z], (k * 0.45) / 400, siki)));
      h.add(tunc(loft(y.map((v) => [...v, (k * 1.1) / 400, (k * 1.1) / 400]), 3, tas), '#68796f'));
    };
    for (const t of [-1, 1]) {
      // Yanaklık, burunsalık, alınlık, gırtlak kayışı; ikişer dizgin sol elde toplanır
      kayis([[248, 176, t * 8], [246, 206, t * 27], [232, 246, t * 37], [186, 282, t * 27], [136, 316, t * 17]], 3.2, 1);
      kayis([[138, 254, 0], [146, 270, t * 19], [156, 296, t * 21], [158, 328, 0]], 3.4, 1);
      kayis([[200, 186, 0], [216, 194, t * 22], [240, 204, t * 28]], 3, 1);
      kayis([[250, 202, t * 28], [258, 262, t * 36], [240, 320, t * 24], [232, 330, 0]], 3, 1);
      kayis([[130, 318, t * 17], [190, 338, t * 34], [290, 352, t * 46], [360, 346, t < 0 ? -40 : 36], [418, 330, -20]], 3.4, 0);
      kayis([[122, 336, t * 14], [180, 366, t * 40], [270, 376, t * 54], [350, 360, t < 0 ? -46 : 44], [418, 334, -20]], 3, 0);
      // Göğüs kayışı ve kolan
      kayis([[404, 414, t * 34], [330, 440, t * 58], [262, 480, t * 60], [216, 512, t * 26], [207, 520, 0]], 4.6, 1);
      kayis([[392, 520, t * 87], [394, 580, t * 87], [398, 640, t * 56], [400, 672, 0]], 6, 1);
      // Üzengi: kayış, kavis ve taban
      kayis([[432, 480, t * 88], [424, 560, t * 99], [404, 590, t * 100]], 2.6, 2);
      kayis([[404, 588, t * 100], [390, 606, t * 114], [386, 630, t * 113], [388, 630, t * 88], [394, 606, t * 88], [404, 588, t * 100]], 2.8, 2);
    }
    kayis([[207, 520, 0], [226, 600, 0], [300, 662, 0], [396, 676, 0]], 4.4, 1);
    kayis([[420, 336, -20], [430, 362, -24], [418, 388, -30], [402, 380, -34], [420, 348, -22]], 2.6, 0);
    const pul = (n, r, renk) => { const [x, y, z] = nokta(n); h.add(tunc(loft([[x, y, z + r * 0.4, r, r], [x, y, z - r * 0.2, r * 0.9, r * 0.9], [x, y, z - r * 0.45, r * 0.35, r * 0.35]], 10, tas), renk)); };
    pul([204, 522, 0], 0.036, '#8d9c90');

    // Binici: çizmenin üstüne kabaran külot pantolon
    const B = heykel(), CZ = heykel();
    diz(B, [[542, 422, 0, 35], [470, 430, 0, 36]], 20, [1.2, 1, 1]);
    cift(B, [[540, 410, 28, 32], [492, 406, 52, 38], [440, 418, 78, 43], [408, 438, 88, 39]], 16); cift(B, [[405, 444, 88, 36], [412, 462, 91, 31]], 8);
    // Kalçadan dize inen kumaş kıvrımları
    for (const l of [[[482, 396, 90, 5], [436, 408, 114, 7], [404, 428, 120, 5]], [[480, 416, 88, 5], [436, 432, 113, 7], [408, 450, 117, 5]], [[470, 434, 82, 5], [440, 452, 100, 6], [416, 466, 108, 4]]]) cift(B, l, 9);
    cift(CZ, [[409, 462, 91, 27], [420, 520, 97, 27], [428, 566, 99, 21], [432, 600, 100, 19]], 8); cift(CZ, [[410, 482, 92, 31.5], [411, 487, 92, 31]], 5, [1, 0.35, 1]);
    cift(CZ, [[434, 612, 100, 18], [402, 612, 101, 16], [380, 608, 103, 15], [362, 605, 104, 11]], 8, [1.05, 0.85, 1]); cift(CZ, [[442, 628, 100, 11], [440, 618, 100, 13]], 3); cift(CZ, [[438, 624, 100, 9], [366, 618, 103, 9]], 3, [1.7, 0.5, 1]);
    cift(CZ, [[448, 622, 100, 4], [468, 631, 101, 3]], 2);
    h.add(B.ag(0.0235, kutu(340, 345, 625, 505, 150), TUNC2, 1100), CZ.ag(0.02, kutu(335, 440, 485, 650, 145), TUNC1, 850));
    // Ceket: göğüs, bel kemeri, geniş etek, kollar
    const C = heykel(), SG = [1.3, 1, 1];
    diz(C, [[554, 212, 0, 34], [550, 246, 0, 43], [540, 290, 0, 38], [532, 316, 0, 36]], 14, SG);
    diz(C, [[532, 318, 0, 35], [528, 345, 0, 36]], 10, SG);
    cift(C, [[530, 226, 22, 26], [530, 252, 18, 26]], 30); cift(C, [[560, 206, 40, 25], [562, 212, 54, 26]], 14);
    diz(C, [[564, 214, -56, 27], [546, 256, -70, 25], [526, 288, -72, 24]], 8); diz(C, [[526, 288, -72, 24], [482, 300, -56, 22], [440, 318, -34, 18]], 6);
    diz(C, [[556, 210, 56, 27], [505, 220, 62, 25], [456, 216, 64, 23]], 8); diz(C, [[456, 216, 64, 23], [412, 192, 62, 20], [376, 167, 60, 18]], 6); diz(C, [[372, 165, 60, 19.5], [378, 168, 60, 19.5]], 2);
    // Kol kırışıkları, cep kapakları, kemer, apoletler, düğmeler
    for (const [a, b, c] of [[520, 226, 63], [478, 222, 64], [436, 208, 64], [398, 184, 62]]) diz(C, [[a + 6, b - 24, c, 4], [a - 4, b + 22, c, 4]], 12, [4, 1, 1]);
    for (const [a, b, c] of [[556, 238, -64], [536, 270, -72], [500, 294, -62], [462, 308, -44]]) diz(C, [[a - 18, b - 10, c, 4], [a + 14, b + 14, c, 4]], 12, [4, 1, 1]);
    cift(C, [[512, 226, 24, 10], [512, 232, 24, 10]], 3, [1.4, 0.7, 1]);
    cift(C, [[562, 184, 32, 8], [564, 190, 64, 7]], 3, [1, 0.6, 1.3]);
    diz(C, [[554, 192, 0, 26], [552, 178, 0, 24]], 5);
    // Eller: sol el dizginde, sağ el denizi gösterir
    diz(C, [[438, 320, -32, 13], [424, 326, -22, 14], [418, 334, -16, 11]], 5); const El = heykel();
    diz(El, [[384, 170, 60, 12], [356, 152, 60, 12], [342, 146, 60, 13]], 5);
    for (let i = 0; i < 3; i++) diz(El, [[338 - i * 2, 146 + i * 6, 56 + i * 5, 6], [330, 154 + i * 3, 56 + i * 5, 6], [340, 160, 57 + i * 4, 5]], 2);
    diz(El, [[342, 138, 55, 7], [326, 130, 55, 5.5], [306, 119, 55, 4]], 3); diz(El, [[346, 142, 50, 6], [334, 140, 47, 5]], 2);
    h.add(C.ag(0.0225, kutu(345, 140, 640, 452, 122), TUNC2, 1800), El.ag(0.0145, kutu(290, 100, 392, 200, 90), TUNC1, 420));
    // Baş: tıraşlı yüz, düz burun, belirgin elmacık ve çene; yüz öne, denize dönük
    const S = heykel(), yz = [0.88, 1, 1], YUZ = ton('#3f4b45', '#5f7067', '#8b9c91').concat(0.45);
    diz(S, [[560, 126, 0, 27], [548, 130, 0, 25]], 8, yz); diz(S, [[543, 136, 0, 20.5], [541.5, 152, 0, 19]], 12); cift(S, [[563, 155, 13, 9.5], [541, 162, 8, 8.5]], 10);
    diz(S, [[530.5, 162, 0, 8], [533, 163.5, 0, 7]], 7, [1.6, 1, 1]); diz(S, [[561, 160, 0, 18], [558, 188, 0, 19]], 7);
    // Kaş kemeri, göz çukuru, burun, göz ve üst kapak, elmacık, dudaklar, kulak
    cift(S, [[520, 119.5, 5, 3.8], [525.5, 120, 15, 3.4]], 5); cift(S, [[517, 126.5, 9.5, 5.2], [520.5, 127, 14, 4.6]], 2.5, null, true);
    diz(S, [[521.5, 121, 0, 3.2], [517.8, 130, 0, 3.4], [514, 136.6, 0, 3.8]], 3.5); cift(S, [[518, 138.4, 4, 2.8], [522, 139, 5, 2.6]], 3.2);
    cift(S, [[525.2, 126.8, 9.5, 5.8], [526, 127, 11.5, 5.6]], 0.5, [1.2, 0.68, 1]); cift(S, [[521, 123.4, 5.5, 1.6], [519.6, 122.8, 10, 1.8], [522.8, 124, 15, 1.5]], 0.8);
    cift(S, [[530, 138, 13, 6.5], [541, 138, 17, 6]], 10);
    cift(S, [[523, 146.8, 0, 2.5], [526, 148, 9, 1.6]], 1.6); cift(S, [[523.4, 152.4, 0, 2.8], [526, 151.4, 8, 1.7]], 1.6); cift(S, [[519.8, 149.7, 0, 1.3], [524.6, 149.8, 10, 1.1]], 1, null, true); diz(S, [[519.6, 156.6, 0, 2.2], [519.6, 157, 0, 2.2]], 4, [2.6, 1, 1], true);
    cift(S, [[570, 136, 24, 5], [565, 151, 21, 3.4]], 2, [0.7, 1, 1.3]); cift(S, [[566, 143, 28, 3], [565, 147, 27, 2.6]], 2, null, true);
    diz(S, [[573, 130, 0, 23], [570, 150, 0, 16]], 8, yz);
    h.add(S.ag(0.0058, kutu(500, 112, 606, 190, 36), YUZ, 2650));
    // Subay şapkası: kasnak, geriye yatık geniş tabla, siperlik, çelenkli arma
    const kasket = (l, n, renk) => h.add(tunc(loft(l.map((s) => [...nokta([s[0], s[1], 0]), s[2] / 400, s[3] / 400]), n, tas), renk));
    kasket([[545, 135, 27, 31], [548.5, 127, 29.5, 33.5], [550.5, 121.5, 31, 35], [553.5, 115.5, 43, 46], [557.5, 110, 49, 50], [560.5, 105, 47.5, 48.5], [566, 97, 36, 37], [570, 91, 17, 18], [570.5, 90, 3, 3]], 24, '#6f8379');
    kasket([[547, 131.5, 30.4, 34.4], [549.6, 124.5, 32, 36]], 24, '#55655e');
    // Siperlik: kasnağın önünden aşağı eğilen hilal
    h.add(kumas((u, v) => { const a = (u - 0.5) * 2.4, c = Math.cos((u - 0.5) * P), w = 1 + v * 0.36 * c; return nokta([548 - Math.cos(a) * 34 * w, 127.5 + v * 5 * c - Math.cos(a) * 13, Math.sin(a) * 30 * (1 + v * 0.05)]); }, 12, 2, '#5a6a63'));
    pul([513, 101, 0], 0.016, '#93a296');
    // Kemer ve düğmeler
    h.add(tunc(loft([[531, 322, 0, 51, 41.5], [532, 311, 0, 50, 40.5]].map((s) => [...nokta(s), s[3] / 400, s[4] / 400]), 20, tas), '#55655e'));
    // Ceketin kemerden aşağı açılan eteği ve cep kapakları
    const ceketEtegi = (a, v, d) => {
      const c = Math.cos(a), k = Math.pow(v, 0.75), p = 1 + 0.035 * v * Math.sin(a * 9) + d;
      return nokta([530 - 9 * k + (45 + 24 * k) * c * p, 319 + v * (77 + 18 * c), (41 + 50 * k) * Math.sin(a) * p]);
    };
    h.add(kumas((u, v) => ceketEtegi(-u * 2 * P, v, 0), 32, 4, '#687a71'));
    for (const y of [-1, 1]) h.add(kumas((u, v) => ceketEtegi(y * (1.95 - y * (u - 0.5) * 0.62), 0.16 + v * (0.2 + 0.05 * Math.sin(u * P)), 0.035), 4, 1, '#788b81'));
    for (const v of [208, 234, 260, 286]) { const p = C.oturt(nokta([500, v, 0]), 0.002, 1); h.add(tunc(loft([[p[0], p[1], p[2] + 0.004, 0.011, 0.011], [p[0], p[1], p[2] - 0.006, 0.008, 0.008]], 6, tas), '#93a296')); }
    // Döküm tabla ve engebeli zemin
    const Z = heykel();
    diz(Z, [[190, 960, 0, 12], [850, 958, 0, 12]], 6, [6.5, 0.7, 1]); diz(Z, [[425, 950, 6, 26], [470, 950, -4, 20]], 10, [1.3, 0.9, 1]); diz(Z, [[690, 952, -30, 16], [710, 952, -20, 12]], 8);
    h.add(Z.ag(0.05, kutu(140, 910, 890, 976, 100), TUNC2, 140));
    h.add(tunc(koy(IZ.kutu(0.46, 0.05, 1.84, tas), 0, -0.035, 0), '#46524b'));
    h.scale.setScalar(1.5);
    g.add(koy(h, 0, 4.82, 0));
    return g;
  }

  // ---------- Hisar Camii ----------
  // Beyaz sıvalı kütleler kademeli yükselir, kubbeler açık gri kurşundur; revak taş kemerli ve açıktır.
  function hisarCamii() {
    const g = new THREE.Group();
    const tas = '#e4ddcd', koyu = '#c9bda5', acik = '#ece6d9', kesme = '#cdbf9f', KURSUN = '#a9aaa2', TS = { doku: 'siva' }, KT = { doku: 'tas' }, KR = { doku: 'kursun' };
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
      g.add(koy(IZ.silindir(0.94, 0.96, 0.34, 8, tas, TS), s * 2.12, yc, zc + z, P / 8));
      g.add(koy(IZ.silindir(1.0, 0.96, 0.06, 8, koyu), s * 2.12, yc + 0.34, zc + z, P / 8));
      g.add(koy(kubbe(0.92, 0.56, 18, KURSUN), s * 2.12, yc + 0.4, zc + z));
      alem(g, s * 2.12, yc + 0.9, zc + z, 0.5);
    }
    // Sekiz ayağa oturan basık merkezi kubbe: iki kademeli beyaz sekizgen, köşe payandaları, pencereli kasnak
    g.add(koy(sekizgen(2.5, 2.56, 0.85, tas, TS), 0, yc, zc));
    g.add(koy(sekizgen(2.6, 2.54, 0.08, koyu), 0, yc + 0.85, zc));
    g.add(koy(sekizgen(2.3, 2.34, 0.8, tas, TS), 0, yc + 0.93, zc));
    const ks = new THREE.Group();
    yuzler(ks, 8, 0, (p) => {
      for (const x of [-0.42, 0.42]) {
        p.add(koy(dolgu(0.34, 0.5, 'yuvarlak', CAM, ISIK, 8), x, yc + 1.04, 2.3 * 0.924 + 0.05));
        p.add(koy(silme(0.34, 0.5, 'yuvarlak', 0.05, 0.05, acik, null, 8), x, yc + 1.04, 2.3 * 0.924 + 0.02));
      }
    });
    yuzler(ks, 8, P / 8, (p) => {
      p.add(koy(IZ.kutu(0.34, 0.98, 0.3, tas, TS), 0, yc + 0.75, 2.36));
      p.add(koy(IZ.besikCati(0.4, 0.14, 0.36, KURSUN, KR), 0, yc + 1.73, 2.36));
    });
    g.add(koy(ks, 0, 0, zc));
    g.add(koy(sekizgen(2.42, 2.34, 0.1, koyu), 0, yc + 1.73, zc));
    g.add(koy(dilimli([[2.2, 0], [2.14, 0.3], [1.94, 0.68], [1.6, 1.0], [1.16, 1.24], [0.62, 1.39], [0.2, 1.44], [0, 1.45]], 24, 0.02, KURSUN, KR), 0, yc + 1.83, zc));
    alem(g, 0, yc + 3.24, zc, 1.2);
    // Mihrap çıkıntısı
    g.add(koy(IZ.pahli(1.5, 2.6, 0.4, 0.04, tas, TS), 0, 0.2, 4.15));
    g.add(koy(IZ.besikCati(0.5, 0.34, 1.6, KURSUN, KR), 0, 2.8, 4.12, P / 2));

    // Son cemaat yeri: yuvarlak kemerlerle bağlı sekiz mermer sütun, yedi kubbe, camekân
    const sy = 0.2, ara = 6.5 / 7, zs = -3.75;
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * ara;
      g.add(koy(sutun(0.1, 1.5, '#d8d2c6', 12, { doku: 'mermer' }), x, sy, zs));
      g.add(koy(IZ.kutu(0.3, 0.12, 0.3, acik), x, sy + 1.5, zs));
    }
    const kem = dizi(7, ara, { y: 0, w: ara - 0.17, h: 0.5, t: 'yuvarlak', n: 10 });
    g.add(koy(duvar(6.75, 0.76, 0.24, kem, kesme, KT), 0, sy + 1.62, zs));
    kem.forEach((q) => { const p = new THREE.Group(); almasik(p, 0, 0, 0, q.w, q.h, 'yuvarlak', 0.08, 0.04, '#b7a88a', '#ddd2b8', 14); g.add(koy(p, q.x, sy + 1.62, zs - 0.12, P)); g.add(golgesiz(cubuk([q.x - q.w / 2, sy + 1.68, zs], [q.x + q.w / 2, sy + 1.68, zs], 0.014, '#3f4447'))); });
    for (const s of [-1, 1]) g.add(koy(duvar(1.5, 2.38, 0.2, [{ x: 0, y: 0, w: 0.9, h: 1.9, t: 'yuvarlak', n: 10 }], kesme, KT), s * 3.28, sy, -2.96, P / 2));
    g.add(koy(IZ.pahli(7.0, 0.12, 1.86, 0.04, koyu), 0, sy + 2.38, -3.0));
    g.add(koy(IZ.kutu(6.8, 0.05, 1.7, KURSUN, KR), 0, sy + 2.5, -3.0));
    for (let i = 0; i < 7; i++) {
      g.add(koy(IZ.silindir(0.42, 0.44, 0.12, 14, tas), (i - 3) * ara, sy + 2.55, -3.0));
      g.add(koy(kubbe(0.42, 0.8, 16, KURSUN), (i - 3) * ara, sy + 2.67, -3.0));
      alem(g, (i - 3) * ara, sy + 2.98, -3.0, 0.32);
    }
    // Kuzeybatı köşesinde açık renk kesme taş minare
    minare(g, -3.72, 0.2, -2.5, 0.29, 7.2, 1.7, '#ddd5c5', '#c4b89f', { dilim: 0.015, serefe: '#e2dbcc' });
    // Basamaklar, selviler, cemaat
    for (let i = 0; i < 2; i++) g.add(koy(IZ.kutu(1.6, 0.1, 0.5 - i * 0.24, '#b9b2a3'), 0, i * 0.1, -4.85 + i * 0.1));
    selvi(g, 3.8, 0.2, -3.9, 0.9);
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
    g.add(IZ.kutu(6.6, 0.08, 9.8, '#9b968c', { doku: 'parke' }));
    for (const x of [-0.92, 0.92]) g.add(koy(golgesiz(IZ.kutu(0.09, 0.012, 9.4, '#80504a')), x, 0.08, 0));
    g.add(koy(golgesiz(IZ.kutu(0.16, 0.012, 9.4, '#7d776c')), 0, 0.08, 0));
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
    // Kuzey ucunda sokağın altından geçtiği eski moloz taş yapı: kemerli geçit, üstünde tek göz pencere, alçak çatı
    const kp = new THREE.Group(), MT = { doku: 'moloz' }, eskiTas = '#a08e7c';
    cephe(kp, 3.3, 3.3, 0.9, [{ x: 0, y: 0, w: 1.8, h: 1.95, t: 'yuvarlak', ic: 'bos', n: 14 }], eskiTas, MT);
    for (const s of [-1, 1]) {
      const p = new THREE.Group();
      almasik(p, 0, 0, 0.44, 1.8, 1.95, 'yuvarlak', 0.2, 0.05, '#8f7d6c', '#b9a78f', 14);
      p.add(koy(dolgu(0.3, 0.56, 'yuvarlak', '#3a322a', ISIK, 7), 0.55, 2.42, 0.47));
      p.add(koy(silme(0.3, 0.56, 'yuvarlak', 0.07, 0.05, TUGLA, null, 7), 0.55, 2.42, 0.45));
      for (const x of [-1.5, 1.5]) for (let q = 0; q < 8; q++) p.add(koy(IZ.kutu(q % 2 ? 0.3 : 0.42, 0.38, 0.06, '#b0a08a', { doku: 'tas' }), x - Math.sign(x) * (q % 2 ? 0 : 0.06), q * 0.41, 0.45));
      p.rotation.y = s > 0 ? 0 : P;
      kp.add(p);
    }
    for (const y of [3.3, 3.37]) kp.add(koy(IZ.kutu(3.4 + (y - 3.3) * 1.6, 0.07, 1.0 + (y - 3.3) * 1.6, TUGLA, { doku: 'tugla' }), 0, y, 0));
    kp.add(koy(kirmaCati(3.6, 0.4, 1.2, '#9c6350', TUGLA), 0, 3.42, 0));
    g.add(koy(kp, 0, 0.08, -4.4));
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
