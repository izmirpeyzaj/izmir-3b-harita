// İzmir'in gururu: Türk bayrakları, bayram günleri, Hükümet Konağı ile 9 Eylül anlatımı, Fuar akşamı ve Atatürk Maskı'nın yeri.
// Sınama: ?gun=10-29 (bu yılın o günü) ya da ?tarih=2026-10-29 sayfayı o günmüş gibi açar; ?gun=11-10&saat=09.05 anma anını gösterir.
(function () {
  const THREE = window.THREE, IZ = window.IZ;
  const PI = Math.PI, koy = IZ.koy, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const sikis = (x, a, b) => Math.min(b, Math.max(a, x));
  const gecis = (a, b, x) => { const t = sikis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // Noktalardan geçen, taşma yapmayan yumuşak eğri: [[x, y], ...] -> f(x)
  function egri(n) {
    const k = n.length, e = [], m = [];
    for (let i = 0; i < k - 1; i++) e.push((n[i + 1][1] - n[i][1]) / (n[i + 1][0] - n[i][0]));
    for (let i = 0; i < k; i++) m.push(i === 0 ? e[0] : i === k - 1 ? e[k - 2] : e[i - 1] * e[i] <= 0 ? 0 : (2 * e[i - 1] * e[i]) / (e[i - 1] + e[i]));
    return (x) => {
      if (x <= n[0][0]) return n[0][1];
      if (x >= n[k - 1][0]) return n[k - 1][1];
      let i = 0;
      while (x > n[i + 1][0]) i++;
      const h = n[i + 1][0] - n[i][0], t = (x - n[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * n[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * n[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  }
  const karma = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + (c || 0) * 74.7) * 43758.5453; return s - Math.floor(s); };
  function gurultu(x, y, c) {
    const i = Math.floor(x), j = Math.floor(y), u = gecis(0, 1, x - i), v = gecis(0, 1, y - j);
    return (karma(i, j, c) * (1 - u) + karma(i + 1, j, c) * u) * (1 - v) + (karma(i, j + 1, c) * (1 - u) + karma(i + 1, j + 1, c) * u) * v;
  }


  // ---------- Atatürk Maskı'nın yeri (Buca, Yeşildere) ----------
  // Büst: js/ataturk-bust.js ("Atatürk Büstü", tansusayiner, CC BY 4.0). Yüz burada değiştirilmez, yalnız taş malzemesi verilir.
  // Kaya, yazı ve ışık burada: kaya büstün sırtını ve V biçimli alt kesiğini örter, omuzlar kayadan çıkar.
  // Ölçü: y = 0 çene altı, 1 birim baş boyu.
  const TAS_KAYA = new THREE.Color('#7f746c'), MASK_OLCEK = 5.6, KALDIR = 1.5, maskGece = { value: 0 };
  // f(u, w, v): parametreden nokta. Köşe rengi çukurlarda koyulaşır.
  function yogunAg(U, W, f, eU, eW, renk, golge, cevir) {
    const nu = U.length, nw = W.length, konum = [], renkler = [], dizin = [];
    const v = V(), a = V(), b = V(), c = V(), d = V(), n = V();
    for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) {
      f(U[i], W[j], v);
      f(U[i] - eU * 4, W[j], a); f(U[i] + eU * 4, W[j], b); f(U[i], W[j] - eW * 4, c); f(U[i], W[j] + eW * 4, d);
      n.crossVectors(b.clone().sub(a), d.clone().sub(c));
      if (cevir) n.negate();
      n.normalize();
      konum.push(v.x, v.y, v.z);
      const k = sikis(1 - (a.add(b).add(c).add(d).multiplyScalar(0.25).sub(v).dot(n) / (eW * 4)) * golge, 0.45, 1.16);
      renkler.push(renk.r * k, renk.g * k, renk.b * k);
      if (i < nu - 1 && j < nw - 1) {
        const q = j * nu + i;
        if (cevir) dizin.push(q, q + nu, q + 1, q + 1, q + nu, q + nu + 1); else dizin.push(q, q + 1, q + nu, q + 1, q + nu + 1, q + nu);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(renkler, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(nu * nw * 2).fill(1), 2)); // u: 1 kaya, 0 büst
    geo.setIndex(dizin);
    geo.computeVertexNormals();
    return geo;
  }
  // [bitiş, adım sayısı] parçalarından sıklığı değişen ızgara çizgileri
  function aralik(bas, parca) {
    const c = [bas];
    parca.forEach(([son, n]) => { const a = c[c.length - 1]; for (let i = 1; i <= n; i++) c.push(a + ((son - a) * i) / n); });
    return c;
  }
  // Çevreleyen yapay kaya: katmanlı, köşeli bloklar (düz yüzey gölgesi)
  const kayaEn = egri([[-0.85, 1.14], [-0.45, 1.04], [0, 0.92], [0.3, 0.8], [0.55, 0.69], [0.78, 0.56], [0.93, 0.42], [1.07, 0.26], [1.14, 0.02]]);
  const kayaArka = egri([[-0.85, 1.9], [0.3, 1.75], [0.7, 1.45], [0.9, 1.05], [1.07, 0.6], [1.14, 0.02]]);
  function kayaNoktasi(a, y, v) {
    const s = Math.sin(a), c = Math.cos(a), W = kayaEn(y), onu = 0.075 * gecis(1.14, 1.02, y) + 0.12 * gecis(0.1, -0.5, y);
    const r = c > 0 ? 1 / Math.pow(Math.pow(Math.abs(s) / W, 3) + Math.pow(c / Math.max(0.02, onu), 3), 1 / 3) : 1 / Math.pow(Math.pow(Math.abs(s) / W, 2.4) + Math.pow(-c / kayaArka(y), 2.4), 1 / 2.4);
    let x = r * s, z = r * c - 0.16;
    // Blok gürültüsü: hücre başına sabit çıkıntı
    const hucre = (k, c) => { const by = Math.floor(y * k * 0.8 + gurultu(x * 4, z * 4, c) * 1.8), bx = Math.floor((x + z * 0.8) * k + gurultu(y * 6, x * 3, c + 1) * 1.4 + by * 0.37); return karma(bx, by, c + 2); };
    const blok = (hucre(4.6, 2) - 0.45) * 0.12 + (hucre(10, 7) - 0.5) * 0.055 + (gurultu(x * 15 + z * 12, y * 17, 6) - 0.5) * 0.035;
    const g = gecis(1.14, 0.95, y), L = Math.hypot(s, c * 0.8);
    x += (s / L) * blok * g; z += (c / L) * blok * g * (c > 0 ? 0.55 : 1);
    return v.set(x, y + (hucre(4.6, 2) - 0.5) * 0.04 * g, z);
  }
  function kayaGeo() {
    const A = [], Y = aralik(-1.25, [[-0.4, 8], [0.9, 30], [1.06, 5], [1.14, 3]]);
    for (let i = 0; i <= 96; i++) A.push(-PI + (i / 96) * PI * 2); // kapalı çevre: açık kenar kalmaz
    const geo = yogunAg(A, Y, kayaNoktasi, 0.03, 0.02, TAS_KAYA, 0.25, false, null, -1).toNonIndexed();
    geo.deleteAttribute('normal');
    geo.computeVertexNormals();
    // Yüzeye bakan her üçgen tek renk: çatlaklar koyu, çıkıntılar açık
    const r = geo.attributes.color, p = geo.attributes.position;
    for (let i = 0; i < r.count; i += 3) {
      const k = 0.96 + 0.1 * karma(Math.floor(p.getX(i) * 9), Math.floor(p.getY(i) * 9), 2), pas = 0.9 + 0.2 * gurultu(p.getX(i) * 3, p.getY(i) * 3, 5);
      for (let j = i; j < i + 3; j++) r.setXYZ(j, r.getX(j) * k * pas, r.getY(j) * k, r.getZ(j) * k / pas);
    }
    return geo;
  }
  // Taş malzemesi: beton lekesi ve su izleri yordamsal; gece alttan vuran projektör malzemenin içinde (ek ışık kaynağı yok)
  function maskMalzemesi() {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0 });
    mat.onBeforeCompile = (g) => {
      g.uniforms.gGece = maskGece;
      g.vertexShader = g.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gK; varying vec3 gN; varying float gA;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>\ngK = (position - vec3(0., ${(0.46 * MASK_OLCEK + KALDIR).toFixed(3)}, 0.)) / ${MASK_OLCEK.toFixed(1)}; gN = normal; gA = uv.x;`);
      g.fragmentShader = g.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 gK; varying vec3 gN; varying float gA; uniform mat3 normalMatrix; uniform float gGece; vec3 gYon;
        float gH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float gG(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
          return mix(mix(mix(gH(i), gH(i + vec3(1,0,0)), f.x), mix(gH(i + vec3(0,1,0)), gH(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(gH(i + vec3(0,0,1)), gH(i + vec3(1,0,1)), f.x), mix(gH(i + vec3(0,1,1)), gH(i + vec3(1,1,1)), f.x), f.y), f.z); }
        // Kaya blokları: şaşırtmalı, eğri kenarlı kutular; kutunun rastgele yönü ve kenara uzaklığı
        vec3 gBlok(vec3 p, out float kenar){ p.x += .37 * floor(p.y) + .5 * p.y; vec3 s = floor(p), f = abs(fract(p) - .5); kenar = .5 - max(f.x, max(f.y, f.z));
          return vec3(gH(s + 5.), gH(s + 19.), gH(s + 57.)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        gYon = normalize(gN); float gBoy = fwidth(gK.x) + fwidth(gK.y), gYak = 1. - smoothstep(.006, .03, gBoy);
        if (gA > .5) { // kaya: çatlaklar, katmanlar, pürüz
          vec2 gE = vec2(gG(gK * 3.1), gG(gK * 3.7 + 21.)); float iri, ince; vec3 b = gBlok(gK * vec3(5., 3.4, 3.4) + vec3(gE.x, gE.y, gE.x) * 1.5, iri), k = gBlok(gK * vec3(13., 9., 9.) + 7. + gE.xyx * 4., ince);
          diffuseColor.rgb *= mix(.7, 1., smoothstep(.0, .07, iri)) * (.84 + .3 * gG(gK * 9.));
          gYon = normalize(gYon + (b - .5) * .8 + (k - .5) * .55 + (vec3(gG(gK * 30.), gG(gK * 30. + 31.), gG(gK * 30. + 67.)) - .5) * .45 * gYak);
        }
        // Lekeler ve su izleri yalnız kayada; büstte ince, eşit bir taş dokusu
        float gLeke = gG(gK * 1.1) * .6 + gG(gK * 3.3) * .4, gAkinti = gG(vec3(gK.x * 7., gK.y * .7, gK.z * 7.));
        diffuseColor.rgb *= mix(1., (.78 + .4 * gLeke) * (1. - .3 * smoothstep(.52, .85, gAkinti) * (.5 + gLeke)), gA);
        diffuseColor.rgb *= 1. + mix(.07, .3, gA) * (1. - smoothstep(.02, .12, gBoy)) * (gG(gK * 34.) - .5);`)
        .replace('#include <normal_fragment_maps>', 'normal = normalize(normalMatrix * gYon);')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { // projektörler yüz hizasının üstünden: ana ışık önden soldan, dolgu sağdan; alttan ışık yok
          float ana = max(0., dot(gYon, normalize(vec3(-.55, .38, .74)))), dolgu = max(0., dot(gYon, normalize(vec3(.75, .12, .65))));
          totalEmissiveRadiance += diffuseColor.rgb * gGece * mix(1., .42, gA) * (vec3(1., .94, .82) * ana * .72 + vec3(1., .84, .64) * dolgu * .2 + vec3(.05, .055, .07)); }`);
    };
    mat.customProgramCacheKey = () => 'iz-mask';
    return mat;
  }
  // Yazı levhası: kabartma harfler
  function yaziMalzemesi() {
    const t = document.createElement('canvas');
    t.width = 1024; t.height = 256; // en/boy, levhanınkiyle aynı
    const c = t.getContext('2d', { willReadFrequently: true });
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 104px "Palatino Linotype", Palatino, Georgia, serif';
    [['YURTTA BARIŞ', 68], ['DÜNYADA BARIŞ', 190]].forEach(([s, y]) => {
      c.fillStyle = 'rgba(40,26,18,.85)'; c.fillText(s, 518, y + 7);
      c.fillStyle = '#b5937a'; c.fillText(s, 512, y);
    });
    const d = new THREE.CanvasTexture(t);
    d.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: d, alphaTest: 0.4, roughness: 0.95, emissive: '#fff', emissiveMap: d, emissiveIntensity: 0 });
  }
  // Büstün alt kesiğini kapatan kaya eteği: üst kenarı göğüste alçak, omuzlara doğru yükselir; yazı bunun önüne oturur
  const etekUst = (x) => -0.5 + 0.31 * Math.pow(Math.min(1, Math.abs(x) / 0.66), 1.3) + 0.08 * gecis(0.75, 1.05, Math.abs(x));
  function etekGeo() {
    const f = (x, w, v) => {
      const ax = Math.abs(x), ust = etekUst(x) + (gurultu(x * 6 + 9, 2, 4) - 0.5) * 0.07, uc = gecis(0.8, 1.28, ax);
      const on = 0.6 - uc * 1.25, y = w < 1 ? -1.35 + (ust + 1.35) * w : ust + 0.05 * (w - 1), z = w < 1 ? on + 0.34 * Math.pow(1 - w, 1.2) : on - 0.62 * (w - 1);
      const n = (karma(Math.floor(x * 5 + Math.floor(w * 4) * 0.5), Math.floor(w * 4), 5) - 0.5) * 0.07 + (gurultu(x * 11, w * 6, 8) - 0.5) * 0.05;
      return v.set(x, y + (w > 1 ? n * 0.5 : 0), z + n * (w < 1.5 ? 1 : 0.3));
    };
    return yogunAg(aralik(-1.3, [[1.3, 44]]), aralik(0, [[1, 14], [2, 5]]), f, 0.02, 0.05, TAS_KAYA, 0.3, false);
  }
  // Yazının oturduğu düz taş: eteğin önünde, bakana göre solda
  function setGeo() {
    const f = (x, w, v) => {
      const kesit = [[-0.66, 0.5], [-0.62, 0.74], [-0.65, 0.8], [-1.03, 0.88], [-1.35, 1]], i = sikis(Math.floor(w), 0, 3), t = w - i, a = kesit[i], b = kesit[i + 1];
      const uc = Math.max(gecis(-1.04, -1.16, x), gecis(0.16, 0.3, x)), n = (gurultu(x * 12, w * 3, 8) - 0.5) * 0.025;
      return v.set(x, a[0] + (b[0] - a[0]) * t + (w < 2 ? n : 0) - uc * 0.06, a[1] + (b[1] - a[1]) * t - uc * 0.3 - Math.max(0, n));
    };
    return yogunAg(aralik(-1.16, [[0.3, 24]]), aralik(0, [[4, 10]]), f, 0.02, 0.05, TAS_KAYA, 0.3, true);
  }
  // Dosyadaki büst: boy 1, +y yukarı, yüz +z; çene altı 0.47'de. Ölçeklenip çenesi y = 0'a oturtulur.
  function bustGeo(b) {
    const g = new THREE.BufferGeometry(), renk = new THREE.Color('#b3a998'), O = 1.9;
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(b.konum), 3));
    g.setIndex(new THREE.BufferAttribute(b.dizin, 1));
    g.translate(0, -0.47, 0);
    g.scale(O, O, O);
    g.translate(0, 0, 0.17);
    g.computeVertexNormals();
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) renk.toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    return g;
  }
  let yaziMat = null;
  function ataturkMaski() {
    const g = new THREE.Group(), h = new THREE.Group(), mat = maskMalzemesi();
    const ekle = (geo) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; h.add(m); };
    ekle(kayaGeo());
    ekle(etekGeo());
    ekle(setGeo());
    ekle(bustGeo(IZ.ATATURK_BUST));
    yaziMat = yaziMalzemesi();
    h.add(koy(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3).rotateX(-0.21), yaziMat), -0.43, -0.83, 0.87));
    h.scale.setScalar(MASK_OLCEK);
    g.add(koy(h, 0, 0.46 * MASK_OLCEK + KALDIR, 0));
    return g;
  }
  // Yer kaydı js/veri.js'tedir ('ataturk-maski')
  const MASK = { x: 37.3, y: -35.5, donus: Math.atan2(-7.1, 12.6) };
  if (IZ.ATATURK_BUST) {
    IZ.yapilar = IZ.yapilar || {};
    IZ.yapilar['ataturk-maski'] = ataturkMaski;
  }
  if (IZ.COG.gercek) IZ.COG.gercek['ataturk-maski'] = [38.406056, 27.145806]; // kulturenvanteri.com

  // ---------- Takvim (Türkiye saati) ----------
  const istenen = /[?&](?:tarih=(\d{4})-|gun=)(\d\d-\d\d)(?!\d)/.exec(location.search);
  const BUGUN = istenen ? (istenen[1] || new Date().getFullYear()) + '-' + istenen[2] : new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const GUNLER = {
    '04-23': ['23 Nisan Ulusal Egemenlik ve Çocuk Bayramı kutlu olsun.', 'Atatürk\'ün çocuklara armağan ettiği gün. Şehir bugün bayraklarla donandı.'],
    '05-19': ['19 Mayıs Atatürk\'ü Anma, Gençlik ve Spor Bayramı kutlu olsun.', 'Şehir bugün bayraklarla donandı.'],
    '08-30': ['30 Ağustos Zafer Bayramı kutlu olsun.', 'On gün sonra sıra İzmir\'e gelecekti. Şehir bugün bayraklarla donandı.'],
    '09-09': ['9 Eylül kutlu olsun, İzmir.', '1922\'de bugün şehir kurtuldu, bayrak Hükümet Konağı\'na çekildi. '],
    '10-29': ['29 Ekim Cumhuriyet Bayramı kutlu olsun.', 'Şehir bugün bayraklarla donandı.'],
    '11-10': ['10 Kasım 1938', 'Mustafa Kemal Atatürk\'ü saygı, sevgi ve özlemle anıyoruz.']
  };
  const gun = GUNLER[BUGUN.slice(5)], YAS = BUGUN.slice(5) === '11-10', BAYRAM = !!gun && !YAS;
  const KURTULUS = BUGUN.slice(5) === '09-09', DONANMA = BUGUN.slice(5) === '10-29'; // körfezde fener alayı, kıyıda bayrak donanması
  // Yalnız İZFAŞ'ın duyurduğu tarihler yazılır; yeni yılın tarihi açıklanınca buraya eklenir
  const FUAR = [['2026-09-05', '2026-09-13']], FUAR_GUNU = FUAR.some(([a, b]) => BUGUN >= a && BUGUN <= b);

  // ---------- Türk bayrağı ----------
  // Ölçüler Türk Bayrağı Tüzüğü'nden (2893 sayılı kanun), G = en: boy 1,5 G; uçkurluk G/30; ay dış çapı 0,5 G, iç çapı 0,4 G,
  // merkezler arası 0,0625 G; yıldız çemberi 0,25 G, ayın iç çemberinin sol kenarından G/3 ötede; bir ucu uçkurluğa bakar.
  const BEZ_BOY = 1.5 + 1 / 30, BEZ_U = 0.94;
  function bayrakDokusu() {
    const G = 640, t = document.createElement('canvas');
    t.width = Math.round((G * BEZ_BOY) / BEZ_U); t.height = G;
    // willReadFrequently: tuval bellekte durur; ekran kartında tutulunca doku ara sıra boş yükleniyor, bayraklar siyah çıkıyordu
    const c = t.getContext('2d', { willReadFrequently: true }), u = G / 30, y = G / 2, daire = (x, r, renk) => { c.fillStyle = renk; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); };
    c.fillStyle = '#e30a17'; c.fillRect(0, 0, t.width, G);
    c.fillStyle = '#fff'; c.fillRect(0, 0, u, G);
    daire(u + 0.5 * G, 0.25 * G, '#fff');
    daire(u + 0.5625 * G, 0.2 * G, '#e30a17');
    const yx = u + (0.3625 + 1 / 3 + 0.125) * G;
    c.fillStyle = '#fff'; c.beginPath();
    for (let i = 0; i < 5; i++) { const a = PI + (i * 4 * PI) / 5; c.lineTo(yx + Math.cos(a) * 0.125 * G, y + Math.sin(a) * 0.125 * G); }
    c.fill();
    // Sağ şerit: direğin ve topuzun rengi
    const s = G * BEZ_BOY + 14;
    c.fillStyle = '#c4c8ca'; c.fillRect(s, 0, t.width, G / 2);
    c.fillStyle = '#c39a3f'; c.fillRect(s, G / 2, t.width, G / 2);
    const d = new THREE.CanvasTexture(t);
    d.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = 4;
    return d;
  }
  // Direk (yükseklik 1), topuz ve bez tek geometride; gerçek boylar örnek niteliğinden gelir. bez: 0 direk, 1 topuz, 2 kumaş
  function bayrakGeo() {
    const k = [], uv = [], tur = [], nr = [], KU = 0.985;
    const kose = (x, y, z, u, v, t, n) => { k.push(x, y, z); uv.push(u, v); tur.push(t); nr.push(n[0], n[1], n[2]); };
    for (let i = 0; i < 5; i++) {
      const p = [i, i + 1].map((q) => [Math.cos((q * PI * 2) / 5), Math.sin((q * PI * 2) / 5)]);
      [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]].forEach(([q, y]) => kose(p[q][0], y, p[q][1], KU, 0.8, 0, [p[q][0], 0, p[q][1]]));
      for (const s of [1, -1]) (s > 0 ? [0, 2, 1] : [0, 1, 2]).forEach((q) => { const n = q === 2 ? [0, s, 0] : [p[q][0], 0, p[q][1]]; kose(n[0], n[1], n[2], KU, 0.2, 1, n); });
    }
    const NX = 14, NY = 4;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++)
      [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]].forEach(([a, b]) => { const x = (i + a) / NX, y = (j + b) / NY; kose(x * BEZ_BOY, y, 0, x * BEZ_U, y, 2, [0, 0, 1]); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(k, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('bez', new THREE.Float32BufferAttribute(tur, 1));
    return g;
  }
  // l: [{ x, y, z, boy, G, direksiz }] dünya koordinatında; ruzgar: bezin uçtuğu yön
  function bayraklar(l, sakin) {
    const geo = bayrakGeo(), olcu = new Float32Array(l.length * 3), zaman = { value: 1.7 }, yarim = { value: YAS ? 1 : 0 };
    l.forEach((b, i) => olcu.set([b.boy, b.G, b.direksiz ? 0 : 1], i * 3));
    geo.setAttribute('olcu', new THREE.InstancedBufferAttribute(olcu, 3));
    const doku = bayrakDokusu();
    const mat = new THREE.MeshStandardMaterial({ map: doku, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, emissive: '#fff', emissiveMap: doku, emissiveIntensity: 0.06 });
    const dalga = (g) => {
      g.uniforms.gZ = zaman; g.uniforms.gY = yarim;
      g.vertexShader = g.vertexShader.replace('#include <common>', '#include <common>\nattribute float bez; attribute vec3 olcu; uniform float gZ, gY;')
        .replace('#include <begin_vertex>', `vec3 transformed = position;
        float gInce = .012 + .0035 * olcu.x;
        if (bez < .5) transformed = vec3(position.x * gInce, position.y * olcu.x, position.z * gInce) * olcu.z;
        else if (bez < 1.5) transformed = vec3(0., olcu.x + gInce * 1.6, 0.) + position * gInce * 2.2 * olcu.z;
        else { float f = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3, a = position.x * 5.2 - gZ * 4.1 + position.y * .9 + f, b = position.x * 9.1 - gZ * 6.3 + f * 1.7, k = min(1., position.x * 1.5);
          transformed = vec3(gInce + position.x * olcu.y * .97, olcu.x - olcu.y * (1.03 - position.y + .1 * position.x * position.x * .5) - gY * .45 * (olcu.x - olcu.y), (sin(a) * .1 + sin(b) * .03) * k * olcu.y); }`);
    };
    mat.onBeforeCompile = (g) => {
      dalga(g);
      g.vertexShader = g.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal;
        if (bez > 1.5) { float f = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3, k = min(1., position.x * 1.5);
          float e = (cos(position.x * 5.2 - gZ * 4.1 + position.y * .9 + f) * .52 + cos(position.x * 9.1 - gZ * 6.3 + f * 1.7) * .27) * k; objectNormal = normalize(vec3(-e, -e * .17, 1.)); }`);
    };
    mat.customProgramCacheKey = () => 'iz-bayrak';
    const m = new THREE.InstancedMesh(geo, mat, l.length), gol = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    gol.onBeforeCompile = dalga;
    gol.customProgramCacheKey = () => 'iz-bayrak-golge';
    m.customDepthMaterial = gol;
    const M = new THREE.Matrix4();
    l.forEach((b, i) => m.setMatrixAt(i, M.makeRotationY(b.yon === undefined ? -1.05 + Math.sin(b.x * 3 + b.z) * 0.14 : b.yon).setPosition(b.x, b.y, b.z)));
    m.castShadow = true;
    m.frustumCulled = false; // bayraklar bütün şehre yayılır
    m.userData.guncelle = (t, isik) => { if (!sakin) zaman.value = t; mat.emissiveIntensity = 0.06 + 0.3 * isik; };
    return m;
  }

  // ---------- Hükümet Konağı ----------
  // Fotoğraftan (İzmir İl Kültür ve Turizm Müdürlüğü): sarı badanalı, iki katlı, on üç eksenli cephe; ortada beş kemerli revak,
  // üstünde balkon ve üçgen alınlık. Haritada yer kaydı yoktur, Saat Kulesi kartındaki 9 Eylül anlatımının sahnesidir.
  const KONAK = { x: 4.6, y: -5.2, ry: -PI / 2, balkon: [0, 1.32, 1.02] };
  function hukumetKonagi() {
    const g = new THREE.Group(), SARI = '#e3c67e', BEYAZ = '#efe8d8', S = { doku: 'siva' }, D = { doku: 'duz' };
    const cam = (x, y, z, w, h) => { g.add(koy(IZ.kutu(w + 0.07, h + 0.08, 0.03, BEYAZ, D), x, y - 0.04, z)); g.add(koy(IZ.kutu(w, h, 0.045, '#3c4a52', { doku: 'cam', isik: '#ffca7a', guc: 0.5 }), x, y, z)); g.add(koy(IZ.kutu(0.018, h, 0.055, BEYAZ, D), x, y, z)); };
    g.add(IZ.kutu(4.5, 0.14, 1.75, '#cfc6b4', { doku: 'tas' }));
    g.add(koy(IZ.kutu(4.3, 1.95, 1.35, SARI, S), 0, 0.14, -0.1));
    g.add(koy(IZ.kutu(1.75, 1.95, 1.4, SARI, S), 0, 0.14, 0.02));
    for (const y of [1.1, 1.98]) { g.add(koy(IZ.kutu(4.38, 0.055, 1.43, BEYAZ, D), 0, y, -0.1)); g.add(koy(IZ.kutu(1.83, 0.055, 1.48, BEYAZ, D), 0, y, 0.02)); }
    for (const x of [-2.12, -0.94, 0.94, 2.12]) g.add(koy(IZ.kutu(0.09, 1.9, 0.05, BEYAZ, D), x, 0.14, 0.59));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (1.1 + i * 0.27); cam(x, 0.42, 0.58, 0.13, 0.42); cam(x, 1.36, 0.58, 0.13, 0.42); }
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.33; cam(x, 1.36, 0.725, 0.16, 0.45); g.add(koy(IZ.kutu(0.17, 0.62, 0.03, '#5b4632', { doku: 'ahsap' }), x, 0.16, 0.725)); }
    // Revak ve balkon
    for (let i = 0; i < 5; i++) g.add(koy(IZ.kemerli(0.331, 0.96, 0.07, 0.23, 0.82, BEYAZ, S), (i - 2) * 0.33, 0.14, 1.12));
    for (let i = 0; i < 6; i++) g.add(koy(IZ.silindir(0.026, 0.03, 0.62, 8, '#d9d0bd', D), (i - 2.5) * 0.33, 0.14, 1.17));
    g.add(koy(IZ.kutu(1.8, 0.07, 0.5, BEYAZ, D), 0, 1.1, 0.95));
    for (let i = 0; i < 26; i++) g.add(koy(IZ.kutu(0.022, 0.13, 0.022, BEYAZ, D), -0.86 + i * 0.0688, 1.17, 1.16));
    g.add(koy(IZ.kutu(1.78, 0.03, 0.05, BEYAZ, D), 0, 1.3, 1.16));
    for (let i = 0; i < 3; i++) g.add(koy(IZ.kutu(1.9 + i * 0.12, 0.047, 0.62 + i * 0.12, '#d8d0c0', { doku: 'tas' }), 0, 0.094 - i * 0.047, 0.98));
    // Alınlık ve kırma çatı
    g.add(koy(IZ.besikCati(1.95, 0.4, 0.12, BEYAZ, S), 0, 2.03, 0.72));
    g.add(koy(IZ.besikCati(1.7, 0.33, 0.13, SARI, S), 0, 2.055, 0.73));
    g.add(koy(IZ.besikCati(1.95, 0.4, 1.2, '#b0593f', { doku: 'kiremit' }), 0, 2.035, 0.06));
    const c = new THREE.BufferGeometry(), a = 2.25, d = 0.78, e = 1.55, h = 0.5;
    const q = [[[-a, 0, d], [a, 0, d], [e, h, 0], [-e, h, 0]], [[a, 0, -d], [-a, 0, -d], [-e, h, 0], [e, h, 0]], [[a, 0, d], [a, 0, -d], [e, h, 0], [e, h, 0]], [[-a, 0, -d], [-a, 0, d], [-e, h, 0], [-e, h, 0]]];
    c.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((p) => [p[0], p[1], p[2], p[0], p[2], p[3]].flat()), 3));
    c.computeVertexNormals();
    const cati = new THREE.Mesh(c, IZ.mat('#b0593f', { doku: 'kiremit' }));
    cati.castShadow = cati.receiveShadow = true;
    g.add(koy(cati, 0, 2.03, -0.1));
    IZ.birlestir(g);
    return g;
  }

  // ---------- Fuar akşamı: yalnız açıkken kurulur, kapanınca bütünüyle silinir ----------
  function nokta(konum, renk, boy, faz, tanim, uniforms) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
    g.setAttribute('renk', new THREE.Float32BufferAttribute(renk, 3));
    g.setAttribute('boy', new THREE.Float32BufferAttribute(boy, 1));
    g.setAttribute('faz', new THREE.Float32BufferAttribute(faz, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 renk; attribute float boy, faz; uniform float t, oran; varying vec3 vR;
        void main(){ vec3 p = position; float g = 1.; ${tanim} vec4 q = modelViewMatrix * vec4(p, 1.); vR = renk * g; gl_Position = projectionMatrix * q; gl_PointSize = clamp(boy * oran / -q.z, 1.5, 90.); }`,
      fragmentShader: 'varying vec3 vR; void main(){ float d = length(gl_PointCoord - .5) * 2.; float k = smoothstep(1., .0, d); gl_FragColor = vec4(vR * (k * k * .55 + smoothstep(.42, .2, d)), 1.); }'
    }));
    m.frustumCulled = false;
    return m;
  }
  // Havai fişek: 6 patlama sırayla; her noktanın yolu gölgelendiricide hesaplanır
  function havaiFisek(u) {
    const rnd = (i, c) => karma(i, c, 3);
    const hk = [], hr = [], hb = [], hf = [], renk = ['#ffcf6b', '#ff5a4a', '#8fd8ff', '#fff3d0', '#ff9ad0', '#9dffb0'].map((x) => new THREE.Color(x));
    for (let p = 0; p < 6; p++) for (let i = 0; i < 130; i++) {
      const y = 1 - (2 * (i + 0.5)) / 130, a = i * 2.39996, q = Math.sqrt(1 - y * y), hiz = 0.85 + rnd(i, p) * 0.3;
      hk.push(Math.cos(a) * q * hiz, y * hiz, Math.sin(a) * q * hiz);
      hr.push(renk[p].r * 1.6, renk[p].g * 1.6, renk[p].b * 1.6); hb.push(0.42); hf.push(p);
    }
    return nokta(hk, hr, hb, hf, `float s = t / 5.4 + faz / 6., tur = floor(s), y = fract(s) * 5.4; vec2 h = fract(sin(vec2(faz * 12.98 + tur * 7.1, faz * 39.3 + tur * 3.7)) * 43758.5) - .5;
      float a = max(0., y - .9); vec3 m = vec3(h.x * 15., 14.5 + h.y * 5., h.y * 9. - 5.);
      p = a > 0. ? m + position * 4.6 * (1. - exp(-a * 2.1)) - vec3(0., a * a * .55, 0.) : m * vec3(1., y / .9, 1.) + position * .05;
      g = a > 0. ? pow(max(0., 1. - a / 2.6), 1.6) * (.75 + .25 * sin(t * 30. + position.x * 90.)) : .12;`, u);
  }
  const noktaOrani = (B) => B.renderer.domElement.height * 0.9 * (B.camera.projectionMatrix.elements[5] / 2);
  function fuarKur(B, merkez, sakin) {
    const g = new THREE.Group(), u = { t: { value: 0 }, oran: { value: 1000 } }, rnd = (i, c) => karma(i, c, 3);
    const AMPUL = ['#ffd27a', '#ff8b5a', '#fff0c8', '#7fd0ff', '#ffa9c4'].map((c) => new THREE.Color(c));
    const k = [], r = [], b = [], f = [], tel = [], N = 14, R = 8.55, TEPE = [0, 8.6, 0];
    const ampul = (x, y, z, c, s) => { k.push(x, y, z); r.push(c.r * 1.5, c.g * 1.5, c.b * 1.5); b.push(s); f.push(rnd(k.length, 1) * 6.3); };
    const hat = (a, c, sark, adet, renk) => {
      let on = null;
      for (let i = 0; i <= adet; i++) {
        const t = i / adet, p = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sark * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t];
        if (on) tel.push(...on, ...p);
        on = p;
        if (i && i < adet) ampul(p[0], p[1] - 0.05, p[2], renk || AMPUL[i % 5], 0.3);
      }
    };
    // Direkler çimin kıyısında; ampul dizileri direkten direğe ve kuleye
    const direk = (i) => { const a = ((i + 0.5) / N) * PI * 2; return [Math.sin(a) * R, 2.1, Math.cos(a) * R]; };
    for (let i = 0; i < N; i++) {
      const p = direk(i);
      g.add(koy(IZ.silindir(0.035, 0.05, 2.15, 6, '#d9dde0', { doku: 'duz' }), p[0], 0, p[2]));
      hat(p, direk(i + 1), 0.35, 13);
      if (i % 2) hat(p, [Math.sin(((i + 0.5) / N) * PI * 2) * 0.75, TEPE[1], Math.cos(((i + 0.5) / N) * PI * 2) * 0.75], 0.9, 24, AMPUL[(i >> 1) % 3]);
    }
    // Işıklı giriş: batıdaki Basmane Kapısı'nın dışında üç kemerli ampul takı ve FUAR yazısı
    const kapi = koy(new THREE.Group(), -8.9, 0, 0);
    for (const z of [-1.5, 1.5]) kapi.add(koy(IZ.kutu(0.24, 2.3, 0.24, '#a8412a', { doku: 'duz' }), 0, 0, z));
    const tak = document.createElement('canvas');
    tak.width = 512; tak.height = 128;
    const c = tak.getContext('2d', { willReadFrequently: true });
    c.fillStyle = '#14263f'; c.fillRect(0, 0, 512, 128);
    c.strokeStyle = '#ffd27a'; c.lineWidth = 6; c.strokeRect(8, 8, 496, 112);
    c.fillStyle = '#ffe9b8'; c.font = '700 74px "Palatino Linotype", Palatino, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('İZMİR FUARI', 256, 68, 470);
    const doku = new THREE.CanvasTexture(tak);
    doku.colorSpace = THREE.SRGBColorSpace;
    const levha = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.8, 0.12), new THREE.MeshBasicMaterial({ map: doku }));
    kapi.add(koy(levha, 0, 2.62, 0, -PI / 2));
    g.add(kapi);
    for (const e of [0, 0.22, 0.44]) for (let i = 0; i <= 26; i++) { const a = (i / 26) * PI; ampul(-8.98, 3.05 + Math.sin(a) * (0.75 + e), Math.cos(a) * (1.62 + e), AMPUL[e ? (e > 0.3 ? 1 : 2) : 0], 0.28); }
    for (const z of [-1.5, 1.5]) for (let i = 0; i < 9; i++) ampul(-9.06, 0.2 + i * 0.25, z, AMPUL[2], 0.24);
    // Yanıp sönme: sıralı bir ışık dalgası
    g.add(nokta(k, r, b, f, 'g = .62 + .38 * sin(t * 2.2 + faz);', u));
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute(tel, 3));
    g.add(new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: '#3a3f4a' })));
    // Balonlar: ağır ağır yükselir, tepede söner
    const BN = 34, balon = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 10, 8).scale(1, 1.22, 1), new THREE.MeshStandardMaterial({ roughness: 0.35, emissive: '#6b3a30', emissiveIntensity: 0.8 }), BN), M = new THREE.Matrix4();
    const BR = ['#e30a17', '#ffffff', '#f2b134', '#2f8fbf', '#e0623f'];
    for (let i = 0; i < BN; i++) balon.setColorAt(i, new THREE.Color(BR[i % 5]));
    balon.frustumCulled = false;
    g.add(balon);
    if (!sakin && !YAS) g.add(havaiFisek(u));
    g.position.set(merkez.x, 0, merkez.z);
    IZ.birlestir(kapi);
    B.scene.add(g);
    return {
      guncelle(t) {
        u.t.value = sakin ? 1 : t;
        u.oran.value = noktaOrani(B);
        for (let i = 0; i < BN; i++) {
          const y = ((sakin ? 0 : t * (0.22 + rnd(i, 4) * 0.16)) + rnd(i, 5) * 10) % 10, a = rnd(i, 6) * 6.3, q = 2.2 + rnd(i, 7) * 5.6, s = Math.min(1, y * 1.5, (10 - y) * 0.8);
          balon.setMatrixAt(i, M.makeScale(s, s, s).setPosition(Math.cos(a) * q + Math.sin(y * 0.9 + i) * 0.4, 1 + y, Math.sin(a) * q));
        }
        balon.instanceMatrix.needsUpdate = true;
      },
      sil() {
        B.scene.remove(g);
        balon.dispose();
        doku.dispose();
        g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isPoints || o.isLine || o === levha || o === balon) o.material.dispose(); });
      }
    };
  }

  // ---------- 9 Eylül ve 29 Ekim: körfezde tekne alayı ----------
  // Yalnız o gün kurulur. Tekneler bayraklı gezer; 9 Eylül gecesi ışıkları yanar, Kordon'da fenerler yürür, havai fişek atılır.
  function tekneAlayi(B, sakin) {
    const N = 14, g = new THREE.Group(), u = { t: { value: 0 }, oran: { value: 1000 }, isik: { value: 0 } }, M = new THREE.Matrix4(), T = new THREE.Matrix4(), SU = -0.72;
    const MERKEZ = [-33, 11], YARI = [11.5, 15], tekne = [], bayrakli = [];
    for (let i = 0; i < N; i++) tekne.push({ tur: i % 3 === 1 ? 'yelkenli' : 'balikci', a: (i / N) * PI * 2, k: 1 + (karma(i, 1) - 0.5) * 0.12, s: 1.15 + karma(i, 2) * 0.35, m: new THREE.Matrix4() });
    const filo = ['balikci', 'yelkenli'].flatMap((tur) => {
      const model = IZ.tasit[tur](), sahip = tekne.filter((x) => x.tur === tur), l = [];
      model.updateMatrixWorld(true);
      model.traverse((o) => {
        if (!o.isMesh) return;
        const m = new THREE.InstancedMesh(o.geometry, o.material, sahip.length);
        m.castShadow = true;
        m.frustumCulled = false;
        g.add(m);
        l.push({ m, sahip, yerel: o.matrixWorld.clone() });
      });
      return l;
    });
    // Işık dizisi: başüstünden direğe, direkten kıça ve bordalar boyunca
    const AMPUL = ['#ffd27a', '#fff0c8', '#ff8b5a'].map((c) => new THREE.Color(c)), yerel = [];
    [[[0.95, 0.5], [0.05, 1.75], 7], [[0.05, 1.75], [-0.85, 0.5], 7]].forEach(([p, q, n]) => { for (let i = 0; i < n; i++) { const t = i / n; yerel.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - 0.5 * t * (1 - t), 0]); } });
    for (const z of [-1, 1]) for (let i = 0; i < 5; i++) yerel.push([-0.7 + i * 0.32, 0.42, z * 0.32]);
    const K = N * yerel.length, konum = new Float32Array(K * 3), renk = [], boy = [], faz = [];
    for (let i = 0; i < K; i++) { const c = AMPUL[i % 3]; renk.push(c.r * 1.7, c.g * 1.7, c.b * 1.7); boy.push(0.52); faz.push(karma(i, 3) * 6.3); }
    const isiklar = KURTULUS ? nokta(konum, renk, boy, faz, 'g = isik * (.75 + .25 * sin(t * 2.2 + faz));', u) : null;
    const konumDizi = isiklar && isiklar.geometry.attributes.position.array;
    if (isiklar) g.add(isiklar);
    // Fener alayı: Kordon kıyısı boyunca ağır ağır yürüyen ışıklar
    let fenerler = null, fenerYuru = null;
    if (KURTULUS) {
      const yol = [];
      for (let y = 8; y <= 56; y += 2) { let x = -20; while (x < 45 && !B.karada(x, y, 0.4)) x += 0.5; if (x < 45) yol.push(V(x + 1.1, 0, -y)); }
      const F = 220, n = new THREE.CatmullRomCurve3(yol).getSpacedPoints(F), r = [], b = [], f = [];
      for (let i = 0; i < F; i++) { const c = AMPUL[i % 4 ? 0 : 2]; r.push(c.r * 1.5, c.g * 1.5, c.b * 1.5); b.push(0.5); f.push(karma(i, 7) * 6.3); }
      fenerler = nokta(new Float32Array(F * 3), r, b, f, 'p.y += .05 * sin(t * 5. + faz); g = isik * (.7 + .3 * sin(t * 3. + faz * 2.));', u);
      fenerler.material.vertexShader = 'uniform float isik;\n' + fenerler.material.vertexShader;
      const yer = fenerler.geometry.attributes.position;
      fenerYuru = (z) => {
        for (let i = 0; i < F; i++) {
          const q = (i + z * 0.5) % F, j = Math.floor(q), p = n[j], w = n[j + 1], yan = (karma(i, 5) - 0.5) * 1.1, dx = w.x - p.x, dz = w.z - p.z, L = Math.hypot(dx, dz) || 1;
          yer.setXYZ(i, p.x + dx * (q - j) - (dz / L) * yan, 0.62 + karma(i, 6) * 0.14, p.z + dz * (q - j) + (dx / L) * yan);
        }
        yer.needsUpdate = true;
      };
      g.add(fenerler);
      isiklar.material.vertexShader = 'uniform float isik;\n' + isiklar.material.vertexShader;
    }
    const fisek = KURTULUS && !sakin ? havaiFisek(u) : null;
    if (fisek) { fisek.position.set(-8, 1, -52); fisek.scale.setScalar(1.15); g.add(fisek); }
    // Kıçta bayrak
    tekne.forEach((q) => bayrakli.push({ x: 0, y: 0, z: 0, boy: 1.5, G: 0.55, yon: 0 }));
    const bayrak = bayraklar(bayrakli, sakin), P = new THREE.Matrix4();
    g.add(bayrak);
    B.scene.add(g);
    const v = V();
    return {
      guncelle(t, isik) {
        const z = sakin ? 0 : t;
        u.t.value = sakin ? 1 : t;
        u.isik.value = gecis(0.35, 0.8, isik);
        u.oran.value = noktaOrani(B);
        tekne.forEach((q, i) => {
          const a = q.a - z * 0.028, x = MERKEZ[0] + Math.cos(a) * YARI[0] * q.k, y = MERKEZ[1] + Math.sin(a) * YARI[1] * q.k;
          const dx = Math.sin(a) * YARI[0], dy = -Math.cos(a) * YARI[1]; // saat yönünde ilerler
          q.m.makeRotationY(Math.atan2(dy, dx)).multiply(M.makeRotationX(Math.sin(z * 0.9 + i) * 0.045)).scale(v.set(q.s, q.s, q.s)).setPosition(x, SU + Math.sin(z * 1.1 + i * 2) * 0.04, -y);
          bayrak.setMatrixAt(i, P.makeRotationY(-1.05).setPosition(v.set(-0.78, 0.3, 0).applyMatrix4(q.m)));
          if (isiklar) yerel.forEach((p, j) => v.set(p[0], p[1], p[2]).applyMatrix4(q.m).toArray(konumDizi, (i * yerel.length + j) * 3));
        });
        filo.forEach((f) => { f.sahip.forEach((q, i) => f.m.setMatrixAt(i, T.multiplyMatrices(q.m, f.yerel))); f.m.instanceMatrix.needsUpdate = true; });
        bayrak.instanceMatrix.needsUpdate = true;
        bayrak.userData.guncelle(t, isik);
        if (isiklar) {
          isiklar.geometry.attributes.position.needsUpdate = true;
          fenerYuru(z);
          [isiklar, fenerler, fisek].forEach((o) => { if (o) o.visible = u.isik.value > 0.02; });
        }
      }
    };
  }

  // ---------- Anlatımlar ----------
  // Kaynaklar. Fuar: izfas.com.tr/about-us-our-history, ief.izfas.com.tr/history, izfas.com.tr/fuar-alanlarimiz-kulturpark,
  // DergiPark 2837402 (9 Eylül Sergisi'nin tarihi ve ziyaretçisi). 9 Eylül: milliyet.com.tr (6595342), sozcu.com.tr (wp6364039),
  // hurriyet.com.tr (21420303). 10 Eylül: N. N. Kara, "İşgal Altındaki İstanbul Basınında İzmir'in Kurtuluşu", ÇTTAD XVII/35, 2017, s. 125.
  // Adımın altıncı öğesi varsa o adımın kendi kaynağıdır. Bayrağı ilk çeken konusunda kaynaklar ayrışır; metin bu yüzden üç adı birlikte anar.
  const ANLATIM = {
    fuar: {
      ad: 'Fuarı yaşa', yerler: ['kulturpark'], mod: 'gece', kaynak: ['İZFAŞ', 'https://ief.izfas.com.tr/history'],
      adim: [
        ['1923', 'Her şey bir sergiyle başladı', '17 Şubat 1923\'te İzmir İktisat Kongresi toplandı, yanında Yerli Malları Sergisi açıldı. İZFAŞ bu sergiyi fuarın ilk adımı sayar.', [-12, 13, 13], [0, 3.5, 0]],
        ['1927', '9 Eylül Sergisi', '4 Eylül\'de İzmir Sanatlar Mektebi\'nde kapılar açıldı. Üç haftada yaklaşık 80 bin kişi gezdi. Ertesi yıl bir daha kuruldu.', [-3.2, 5.2, 3.6], [-9.4, 2.7, -0.4]],
        ['1933-1935', 'Adı büyüyen fuar', 'Önce 9 Eylül Panayırı oldu, sonra adına "uluslararası" sözü eklendi. Şehir artık dünyayı ağırlıyordu.', [4, 5.5, 8.6], [-3.5, 3.2, 0]],
        ['1 Eylül 1936', 'Yangın yerinden park', 'Belediye Başkanı Dr. Behçet Uz\'un emeğiyle, 1922 yangınının boş bıraktığı alanda Kültürpark doğdu. Fuarı Başbakan İsmet İnönü açtı.', [12, 13, 19], [0, 3.5, 0]],
        ['1937-1973', 'Hepimizin bir fuar anısı var', '1937\'de Paraşüt Kulesi, 1964\'te minyatür tren, 1971\'de fuarın ilk yürüyen merdiveni, 1973\'te Ay\'dan gelen bir taş. Merak edilen ne varsa burada görüldü.', [0.6, 2.9, 8.8], [-3.4, 3.7, 2.2]],
        ['Bugün', 'Işıklar yine yanıyor', 'İzmir Enternasyonal Fuarı 95. kez 5-13 Eylül 2026\'da Kültürpark\'ta kuruldu. Her yıl ağustos sonu ile eylül başında buluşulur; kesin tarihi İZFAŞ duyurur.', [-23, 10, 20], [0, 6.5, 0]]
      ]
    },
    eylul: {
      ad: '9 Eylül 1922', yerler: ['saat-kulesi', 'kadifekale'], mod: 'gunduz', kaynak: ['Milliyet', 'https://www.milliyet.com.tr/cadde/cuneyt-sadic/9-eylul-1922de-gondere-cekilen-bayragin-hikayesi-6595342'],
      adim: [
        ['9 Eylül 1922', 'Süvariler şehirde', 'Türk süvarileri o sabah İzmir\'e girdi ve Konak\'a, Hükümet Konağı\'na yöneldi.', [-7.4, 5.4, -1.2], [0.3, 1.5, 0]],
        ['Hükümet Konağı', 'Bayrak balkonda', 'Türk bayrağı konağın balkonundaki göndere çekildi. Yüzbaşı Şerafettin, Teğmen Ali Rıza Akıncı ve Teğmen Hamdi o anın adları olarak anılır. İlk çekenin kim olduğu kaynaktan kaynağa değişir.', [-4.4, 2.5, 1.5], [-0.6, 1.75, 0]],
        ['Aynı gün', 'Tepeden körfeze', 'Kadifekale\'de, Sarıkışla\'da ve Karşıyaka\'da da Türk bayrakları yükseldi.', 'kale'],
        ['10 Eylül 1922', 'Mustafa Kemal Paşa İzmir\'de', 'Başkomutan Mustafa Kemal Paşa, 9 Eylül akşamı Nif\'e, bugünkü Kemalpaşa\'ya geçti. Ertesi gün otomobille İzmir\'e geldi.', [-6.6, 4.2, -2.2], [0.1, 1.5, 0], ['ÇTTAD, 2017', 'https://dergipark.org.tr/en/download/article-file/474355']],
        ['Her 9 Eylül', 'Aynı yerde, aynı tören', 'Törenlerde süvarileri temsil eden bir birlik konağa gelir ve bayrağı yeniden asar. İzmir kurtuluşunu her yıl böyle kutlar.', [-6.2, 3.2, -2.6], [-0.4, 1.7, 0]]
      ]
    }
  };

  let kurulan = null; // IZ.kur.gurur'un paylaştığı bağlam
  IZ.gurur = {
    bugun: BUGUN,
    // Yer kartına anlatım düğmesi ve büstün atfı (js/sahne.js, kartEkleri)
    kartEkle(v, kutu) {
      Object.keys(ANLATIM).forEach((k) => {
        const a = ANLATIM[k];
        if (!a.yerler.includes(v.id) || !kurulan || (YAS && k === 'fuar')) return;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'gururDugme';
        b.append(IZ.ikon('oynat'), a.ad);
        if (k === 'fuar' && FUAR_GUNU) b.append(Object.assign(document.createElement('small'), { textContent: 'Fuar şu an açık' }));
        b.addEventListener('click', () => baslat(k, v.id));
        kutu.prepend(b);
      });
      const atif = v.id === 'ataturk-maski' && IZ.ATATURK_BUST && IZ.ATATURK_BUST.atif;
      if (atif) {
        const a = Object.assign(document.createElement('a'), { href: atif.adres, target: '_blank', rel: 'noopener', textContent: '3B büst: ' + atif.yazi, className: 'gururAtif' });
        kutu.append(a);
      }
    },
    baslat: (k) => baslat(k), bitir: () => { if (acik) IZ.oyun.ortak.bitir(); }
  };

  let acik = null;
  function baslat(k, yerId) {
    const S = IZ.sahne, O = IZ.oyun && IZ.oyun.ortak, A = ANLATIM[k];
    if (!S || !O || acik) return;
    const kamera = S.camera, h = S.controls.target, onceki = { p: kamera.position.clone(), h: h.clone() };
    O.hazirla('gurur');
    S.kameraSerbest = true;
    S.controls.enabled = false;
    const yaratan = (t, c, yazi) => { const e = document.createElement(t); if (c) e.className = c; if (yazi) e.textContent = yazi; return e; };
    const dugme = (c, ad, ikon, is) => { const b = yaratan('button', c); b.type = 'button'; b.setAttribute('aria-label', ad); b.title = ad; b.append(IZ.ikon(ikon)); b.addEventListener('click', is); return b; };
    const p = yaratan('section', 'panel'), govde = yaratan('div', 'gururGovde'), alt = yaratan('div', 'gururAlt'), sayi = yaratan('span');
    p.id = 'gurur';
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-label', A.ad);
    govde.setAttribute('aria-live', 'polite');
    const kaynak = yaratan('a', '', 'Kaynak: ' + A.kaynak[0]);
    Object.assign(kaynak, { href: A.kaynak[1], target: '_blank', rel: 'noopener' });
    const geri = dugme('', 'Önceki', 'geri', () => adim(acik.i - 1)), ileri = dugme('ana', 'Sonraki', 'ileri', () => (acik.i === A.adim.length - 1 ? O.bitir() : adim(acik.i + 1)));
    alt.append(geri, sayi, kaynak, ileri);
    p.append(dugme('gururKapat', 'Kapat', 'kapat', () => O.bitir()), govde, alt);
    document.body.append(p);

    const merkez = k === 'fuar' ? V(kurulan.park[0], 0, -kurulan.park[1]) : V(KONAK.x, 0, -KONAK.y);
    acik = { i: 0, p1: V(), h1: V(), h: h.clone(), fuar: k === 'fuar' ? kurulan.fuarAc() : null };
    S.modKur(A.mod);
    function adim(i) {
      if (i < 0 || i >= A.adim.length) return;
      acik.i = i;
      const [yil, bas, yazi, k0, h0, kay = A.kaynak] = A.adim[i], kale = k0 === 'kale';
      govde.replaceChildren(yaratan('p', 'gururYil', yil), yaratan('h2', '', bas), yaratan('p', '', yazi));
      sayi.textContent = i + 1 + ' / ' + A.adim.length;
      kaynak.textContent = 'Kaynak: ' + kay[0]; kaynak.href = kay[1];
      geri.disabled = !i;
      const son = i === A.adim.length - 1;
      ileri.setAttribute('aria-label', son ? 'Bitir' : 'Sonraki'); ileri.title = son ? 'Bitir' : 'Sonraki';
      ileri.replaceChildren(IZ.ikon(son ? 'onay' : 'ileri'));
      if (kale) { const q = kurulan.kale; acik.h1.set(q.x, q.y + q.boy - q.G * 1.4, q.z); acik.p1.copy(acik.h1).add(V(-11, 1.5, 9)); }
      else { acik.h1.fromArray(h0).add(merkez); acik.p1.fromArray(k0).add(merkez); }
      // Dar ekranda geri çekilir; kart altı kapladığı için bakış biraz aşağı iner
      if (kamera.aspect < 1) { acik.p1.sub(acik.h1).multiplyScalar(1.7).add(acik.h1); acik.h1.y -= acik.p1.distanceTo(acik.h1) * 0.13; }
    }
    const kare = (dt) => {
      const q = kurulan.sakin ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 1.5);
      kamera.position.lerp(acik.p1, q);
      acik.h.lerp(acik.h1, q);
      h.copy(acik.h);
      kamera.lookAt(acik.h);
    };
    const tus = (e) => {
      const is = { Escape: () => O.bitir(), ArrowRight: () => adim(acik.i + 1), ArrowLeft: () => adim(acik.i - 1) }[e.key];
      if (is) { is(); e.preventDefault(); }
      if (!['Tab', 'Enter', ' '].includes(e.key)) e.stopImmediatePropagation(); // harita kısayolları karışmasın
    };
    window.addEventListener('keydown', tus, true);
    O.temizleyici(() => {
      window.removeEventListener('keydown', tus, true);
      p.remove();
      if (acik.fuar) kurulan.fuarKapat();
      acik = null;
      document.body.classList.remove('gurur');
      S.modKur();
      kamera.position.copy(onceki.p);
      h.copy(onceki.h);
      S.kameraSerbest = false;
      S.controls.enabled = true;
      S.controls.update();
      if (yerId) setTimeout(() => { if (!S.oyunAktif) S.sec(yerId); }, 0); // açıldığı kart geri gelir
    });
    S.kareler.push(kare);
    adim(0);
    ileri.focus({ preventScroll: true });
  }

  // Bayram ve anma notu: günde bir kez, kapatılabilir
  function gunNotu() {
    const ANAHTAR = 'izmir-gun-notu';
    try { if (!istenen && localStorage.getItem(ANAHTAR) === BUGUN) return; localStorage.setItem(ANAHTAR, BUGUN); } catch (e) { /* saklama kapalı */ }
    const n = document.createElement('aside'), b = document.createElement('button'), y = document.createElement('p');
    n.id = 'gururNot';
    n.className = 'panel' + (YAS ? ' yas' : '');
    y.append(Object.assign(document.createElement('b'), { textContent: gun[0] }), gun[1]);
    if (KURTULUS) {
      const k = document.createElement('button');
      k.type = 'button';
      k.className = 'gunGoster';
      k.textContent = 'Körfezdeki ışıkları göster';
      k.addEventListener('click', () => { n.remove(); alayiGoster(); });
      y.append(k);
    }
    b.type = 'button';
    b.setAttribute('aria-label', 'Notu kapat');
    b.append(IZ.ikon('kapat'));
    b.addEventListener('click', () => n.remove());
    n.append(y, b);
    document.body.append(n);
  }

  // Gece ışığına geçer, kamerayı körfezin üstünden Kordon'a çevirir
  function alayiGoster() {
    const S = IZ.sahne, m = document.querySelector('#modlar button[data-mod="gece"]');
    if (!S || S.oyunAktif) return;
    if (m) m.click();
    S.turDurdur();
    S.kartiKapat();
    const h0 = S.controls.target.clone(), k0 = S.camera.position.clone(), h1 = V(-16, 5, -24), dar = S.camera.aspect < 1, k1 = h1.clone().add(V(-28, 9, 32).multiplyScalar(dar ? 1.35 : 1));
    let t = 0;
    const adim = (dt) => {
      t = kurulan.sakin ? 1 : Math.min(1, t + dt / 2.6);
      const k = gecis(0, 1, t);
      if (!S.oyunAktif) { S.controls.target.lerpVectors(h0, h1, k); S.camera.position.lerpVectors(k0, k1, k); }
      if (t >= 1 || S.oyunAktif) S.kareler = S.kareler.filter((f) => f !== adim);
    };
    S.kareler.push(adim);
  }

  // ---------- 10 Kasım: müzik çalmaz, ortam sesi kısılır, saat 09.05'te kısa anma ----------
  function anmaKur() {
    document.body.classList.add('yas');
    // Ses modülü sonradan yüklenir. Kullanıcının kayıtlı ayarına dokunulmaz; isterse menüden yine açabilir
    (function bekle() {
      if (!IZ.ses) { setTimeout(bekle, 150); return; }
      IZ.ses.ayar.muzik = 0;
      IZ.ses.ayar.ortam *= 0.45;
      IZ.ses.ayar.menu *= 0.5;
      IZ.ses.yenile();
      document.querySelectorAll('#sesMenu input[data-ses]').forEach((i) => { i.value = IZ.ses.ayar[i.dataset.ses] * 100; });
    })();
    const istenenSaat = /[?&]saat=(\d\d)[.:](\d\d)/.exec(location.search), an = (Date.now() + 108e5) % 864e5;
    const kalan = (9 * 60 + 5) * 6e4 - (istenen && istenenSaat ? (+istenenSaat[1] * 60 + +istenenSaat[2]) * 6e4 : an);
    if (kalan > -12e4) setTimeout(anma, Math.max(1600, kalan));
  }
  function anma() {
    const n = document.createElement('aside'), k = document.createElement('button'), eski = document.getElementById('gururNot');
    if (eski) eski.remove();
    n.id = 'anma';
    n.className = 'panel';
    n.setAttribute('role', 'status');
    const p = (etiket, yazi) => n.append(Object.assign(document.createElement(etiket), { textContent: yazi }));
    k.type = 'button';
    k.setAttribute('aria-label', 'Kapat');
    k.append(IZ.ikon('kapat'));
    n.append(k);
    document.body.append(n);
    p('b', '09.05');
    p('p', '10 Kasım 1938');
    p('p', 'Mustafa Kemal Atatürk\'ü saygıyla anıyoruz.');
    if (IZ.ses) IZ.ses.kis(true);
    const bitir = () => { if (!n.isConnected) return; n.remove(); if (IZ.ses) IZ.ses.kis(false); };
    k.addEventListener('click', bitir);
    setTimeout(bitir, 12e4); // iki dakikalık saygı duruşu kadar
  }

  // ---------- Haritaya yerleşim (js/sahne.js çağırır) ----------
  // Şehir dolgusundan önce çağrılır: Hükümet Konağı'nın yeri boş kalır, Maske'nin önünü yapı ve ağaç kapatmaz
  IZ.gurur.yerAyir = (yasaklar, agaclar) => {
    for (const d of [-1.3, 1.3]) yasaklar.push({ x: KONAK.x, y: KONAK.y + d, r: 1.7 });
    const ux = Math.sin(MASK.donus), uy = -Math.cos(MASK.donus);
    yasaklar.push({ x: MASK.x + ux * 9, y: MASK.y + uy * 9, r: 4.5 }, { x: MASK.x + ux * 11 + uy * 5, y: MASK.y + uy * 11 - ux * 5, r: 4.5 });
    for (let i = agaclar.length - 1; i >= 0; i--) {
      const dx = agaclar[i].x - MASK.x, dy = agaclar[i].y - MASK.y, ileri = dx * ux + dy * uy, yan = Math.abs(dx * uy - dy * ux);
      if ((ileri > -2 && ileri < 17 && yan < 6.5) || Math.hypot(dx, dy) < 6) agaclar.splice(i, 1);
    }
  };
  IZ.kur.gurur = function (B) {
    const { scene, COG, karada, yasaklar, agaclar, lambalar, enYakinYol, tepeKotu, binalar, yerKutulari } = B;
    const sakin = window.matchMedia('(prefers-reduced-motion: reduce)').matches, l = [];
    const konak = koy(hukumetKonagi(), KONAK.x, 0.02, -KONAK.y, KONAK.ry);
    konak.name = 'hukumet-konagi'; // js/zaman.js büyütülmüş kopyasını kullanır
    scene.add(konak);

    const XY = (o) => [o.x, o.y], agacYakin = B.izgara(agaclar, 4, XY), lambaYakin = B.izgara(lambalar, 2, (q) => [q.x, -q.z]), binaYakin = B.izgara(binalar, 8, XY);
    // Direk yeri: istenen noktadan dışa doğru ilk boşluk (yol, yapı, ağaç, lamba ve öteki direklerden uzak)
    function bos(x, y, bayir) {
      if (!karada(x, y, 0.5) || (!bayir && tepeKotu(x, y) > 0.05)) return false;
      if (l.some((d) => Math.hypot(x - d.x, y + d.z) < 2.1)) return false;
      if (Math.hypot(x - B.PARK[0], y - B.PARK[1]) < 9.4) return false; // park çimi Fuar akşamına kalır
      if (Math.abs(x - KONAK.x) < 1.6 && Math.abs(y - KONAK.y) < 2.7) return false;
      if (agacYakin(x, y, (a) => Math.hypot(x - a.x, y - a.y) < 0.6 * (a.s || 1) + 0.2) || lambaYakin(x, y, (q) => Math.hypot(x - q.x, y + q.z) < 0.4)) return false;
      if (yerKutulari.some(({ kutu: k }) => x > k.min.x - 0.25 && x < k.max.x + 0.25 && -y > k.min.z - 0.25 && -y < k.max.z + 0.25)) return false;
      if (binaYakin(x, y, (b) => Math.hypot(x - b.x, y - b.y) < Math.hypot(b.w, b.d) / 2 + 0.25)) return false;
      const yol = enYakinYol(x, y); // en pahalı denetim en sonda
      return !(yol && yol.d < 0.35);
    }
    function dik(x0, y0, boy, G, enR, bayir) {
      for (let r = enR || 0; r < (enR || 0) + 13; r += 0.45) for (let i = 0, n = Math.max(1, Math.round(r * 5)); i < n; i++) {
        const a = (i / n) * PI * 2 + r, x = x0 + Math.cos(a) * r, y = y0 + Math.sin(a) * r;
        if (bos(x, y, bayir)) { const b = { x, y: tepeKotu(x, y), z: -y, boy, G }; l.push(b); return b; }
      }
      return null;
    }
    const yer = (id) => { const v = IZ.YERLER.find((q) => q.id === id); return v ? v.konum : null; };
    // Kadifekale: şehrin her yanından görünen büyük bayrak, kale önündeki yamaçta
    const kaleYer = yer('kadifekale'), kale = dik(kaleYer[0] - 3, kaleYer[1] + 4, 8.5, 2.5, 4, true) || { x: kaleYer[0], y: 8, z: -kaleYer[1], boy: 8.5, G: 2.5 };
    // [yer, kaç bayrak, direk boyu, bez eni]: meydanlar, iskeleler, üniversiteler, garlar
    [['ataturk-aniti', 4, 4.4, 1.05], ['saat-kulesi', 4, 4, 0.95], ['cumhuriyet-agaci', 4, 4.4, 1.05], ['kulturpark', 3, 4, 0.95], ['pasaport', 1, 3.4, 0.8], ['karsiyaka-iskele', 2, 3.8, 0.9],
      ['bostanli', 1, 3.6, 0.85], ['ege-universitesi', 2, 3.8, 0.9], ['demokrasi-uni', 1, 3.8, 0.9], ['alsancak-gari', 1, 3.6, 0.85], ['folkart', 1, 3.8, 0.9], ['latife-kosku', 1, 3.4, 0.8], ['zubeyde-hanim', 2, 3.6, 0.85]
    ].forEach(([id, n, boy, G]) => { const k = yer(id); for (let i = 0; k && i < (BAYRAM ? n * 2 : n); i++) dik(k[0], k[1], boy, G); });
    // İlçe merkezleri ve büyük kavşaklar
    COG.semtler.forEach(([ad, x, y]) => { if (ad !== 'KÖRFEZ') for (let i = 0; i < (BAYRAM ? 3 : 1); i++) dik(x, y, 4.2, 1); });
    // Maske'nin iki yanı
    for (const s of [-1, 1]) dik(MASK.x + Math.cos(MASK.donus) * s * 8.2 + Math.sin(MASK.donus) * 2, MASK.y - (-Math.sin(MASK.donus) * s * 8.2 + Math.cos(MASK.donus) * 2), 4.6, 1.1, 0, true);
    // 29 Ekim donanması: kıyı boyunca bayrak direkleri, aralarında ipe dizili küçük bayraklar
    if (DONANMA) {
      let on = null;
      for (let y = -24; y <= 58; y += 2.6) {
        let x = -45;
        while (x < 60 && !karada(x, y, 0.4)) x += 0.4;
        let b = null;
        for (let r = 0.7; r < 3.4 && !b; r += 0.3) if (bos(x + r, y)) b = { x: x + r, y: tepeKotu(x + r, y), z: -y, boy: 3.3, G: 0.85 };
        if (b) l.push(b);
        const L = b && on ? Math.hypot(b.x - on.x, b.z - on.z) : 99;
        if (L < 6) for (let i = 1, n = Math.round(L / 0.55); i < n; i++) {
          const t = i / n;
          l.push({ x: on.x + (b.x - on.x) * t, y: 0, z: on.z + (b.z - on.z) * t, boy: 2.35 - 1.3 * t * (1 - t), G: 0.3, direksiz: true, yon: Math.atan2(-(b.z - on.z), b.x - on.x) });
        }
        on = b;
      }
    }
    // Hükümet Konağı: balkondaki gönder ve çatıdaki iki direk
    konak.updateMatrixWorld(true);
    [[KONAK.balkon, 0.8, 0.42], [[-0.72, 2.3, 0.35], 1.5, 0.5], [[0.72, 2.3, 0.35], 1.5, 0.5]].forEach(([q, boy, G]) => {
      const p = konak.localToWorld(V(q[0], q[1], q[2]));
      l.push({ x: p.x, y: p.y, z: p.z, boy, G });
    });
    const bayrak = bayraklar(l, sakin);
    scene.add(bayrak);

    let fuar = null;
    const fuarAc = () => (fuar = fuar || fuarKur(B, V(B.PARK[0], 0, -B.PARK[1]), sakin)), fuarKapat = () => { if (fuar && !FUAR_GUNU) { fuar.sil(); fuar = null; } };
    kurulan = { park: B.PARK, kale, sakin, fuarAc, fuarKapat };
    if (FUAR_GUNU) fuarAc(); // fuar günlerinde ışıklar kendiliğinden yanar
    const alay = KURTULUS || DONANMA ? tekneAlayi(B, sakin) : null;
    if (YAS) anmaKur();
    if (gun) setTimeout(gunNotu, 1200);
    IZ.gurur.durum = () => ({ bayrak: l.length, fuar: !!fuar, acik: !!acik, yarim: YAS, alay: !!alay });
    return {
      guncelle(dt, t, isik) {
        bayrak.userData.guncelle(t, isik);
        if (fuar) fuar.guncelle(t);
        if (alay) alay.guncelle(t, isik);
        maskGece.value = isik;
        if (yaziMat) yaziMat.emissiveIntensity = 0.5 * isik;
      }
    };
  };
})();
