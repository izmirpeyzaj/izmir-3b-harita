// Zemin: ilçe karaları, tepeler, rıhtım ve Kordon, yollar, raylar, istasyonlar, iskeleler, duraklar.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  IZ.kur = IZ.kur || {};

  // ---------- Gürültü (JS tarafı: tepe biçimleri ve serpiştirme) ----------
  function karma(i, j) {
    let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function gurultu(x, y) {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
    const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    return (karma(i, j) * (1 - u) + karma(i + 1, j) * u) * (1 - v) + (karma(i, j + 1) * (1 - u) + karma(i + 1, j + 1) * u) * v;
  }
  const yumusakGecis = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- Ortak GLSL ----------
  const GLSL = `
    float zKarma(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    // Değer gürültüsü: ızgara değerleri dokudan, ara değerleri ekran kartının doğrusal süzgecinden (dört karma yerine tek okuma)
    uniform sampler2D zGurDoku;
    float zGur(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture2D(zGurDoku, (i + f + .5) / 256.).r; }
    float zFbm(vec2 p){ return zGur(p) * .5 + zGur(p * 2.13 + 7.1) * .29 + zGur(p * 4.37 + 3.7) * .21; }
    vec3 zRenk(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
    // Türevler dallanma dışında alınıp adim olarak verilir (koordinatın piksel adımı)
    // Karo deseni: x = derz (0..1), y = karonun kendi tonu; yakınlık azaldıkça söner
    vec2 zKaro(vec2 p, vec2 boy, vec2 adim){ vec2 q = p / boy; q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q), w = adim / boy + .001;
      vec2 k = min(f, 1. - f); float sonme = 1. - smoothstep(.12, .45, max(w.x, w.y));
      return vec2((1. - smoothstep(.04, .04 + w.x + w.y, min(k.x, k.y * boy.y / boy.x))) * sonme, mix(.5, zKarma(floor(q) + 5.), sonme)); }
  `;
  // zKarma'nın 256x256 ızgaradaki değerleri: desen eskisiyle aynı kalır, piksel başına hesap dokuya iner
  const gurDoku = (() => {
    const N = 256, d = new Uint8Array(N * N * 2), kes = (x) => x - Math.floor(x);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i < N / 2 ? i : i - N, y = j < N / 2 ? j : j - N;
      let a = kes(x * 0.1031), b = kes(y * 0.1031), c = a;
      const t = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
      a += t; b += t; c += t;
      // İkinci kanal aynı ızgaranın (37, 17) kaydırılmışı: üç boyutlu gürültü tek okumayla bulunur (js/sehir.js)
      d[(j * N + i) * 2] = d[(((j + N - 17) % N) * N + (i + N - 37) % N) * 2 + 1] = kes((a + b) * c) * 255;
    }
    const t = new THREE.DataTexture(d, N, N, THREE.RGFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.unpackAlignment = 1;
    t.needsUpdate = true;
    return { value: t };
  })();
  IZ.gurultuDokusu = gurDoku; // js/sehir.js cepheleri ve ağaçları da bunu okur
  // Köşe konumu zaten dünya konumudur (bu dosyadaki ağlar dünya eksenlerinde kurulur)
  function golgeleyici(ayar, tekil) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ color: '#ffffff', roughness: 0.95 }, ayar));
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { zGurDoku: gurDoku }, tekil.degisken || {});
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 zKon; varying vec3 zNor;' + tekil.kose)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nzKon = position; zNor = normal;' + (tekil.koseIs || ''));
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 zKon; varying vec3 zNor; float zPuruz; vec3 zIsil;' + GLSL + tekil.parca)
        .replace('#include <color_fragment>', '#include <color_fragment>\nzPuruz = .95; zIsil = vec3(0.);\n{' + tekil.renk + '}')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = zPuruz;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += zIsil;');
    };
    m.customProgramCacheKey = () => 'zemin-' + tekil.ad;
    return m;
  }
  IZ.golgeleyici = golgeleyici; // js/dis.js aynı araziyi merkezin dışında sürdürür

  IZ.kur.zemin = function (B) {
  const { scene, D, COG, KX0, KY0, KX1, KY1, araziKodu, icinde, karada, yasaklar, agaclar, lambalar, yerKonum, PARK, MEYDAN } = B;
  const isikDeg = { value: 0 };

  // ---------- Kıyı çizgisi: veri ızgara basamaklıdır, yumuşatılır ----------
  function halkaYumusat(h) {
    let c = h.slice();
    if (c.length > 1 && c[0][0] === c[c.length - 1][0] && c[0][1] === c[c.length - 1][1]) c.pop();
    for (let tur = 0; tur < 3; tur++) {
      const n = c.length;
      c = c.map((p, i) => {
        const a = c[(i + n - 1) % n], b = c[(i + 1) % n];
        // Uzun kenarların uçları (iskele, liman köşesi) keskin kalır
        const k = Math.min(1, 1.6 / Math.max(Math.hypot(a[0] - p[0], a[1] - p[1]), Math.hypot(b[0] - p[0], b[1] - p[1]), 0.01)) * 0.5;
        return [p[0] * (1 - k) + (a[0] + b[0]) * k / 2, p[1] * (1 - k) + (a[1] + b[1]) * k / 2];
      });
    }
    return c;
  }
  const parcalar = COG.parcalar.map((p) => ({ kod: p.kod, ad: p.ad, halka: halkaYumusat(p.halka) }));

  // ---------- Yol verisi ----------
  const yolNoktalari = []; // [x, y, yarı genişlik, yerleşim çeker mi]
  const yolParcasi = [];   // [ax, ay, ux, uy, L, yarı genişlik] (binaları hizalamak için)
  function yolParcalari(z, f) {
    for (let i = 0; i < z.length - 1; i++) {
      const a = z[i], b = z[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
      if (L > 0.05) f(a, b, dx / L, dy / L, L, Math.atan2(dy, dx));
    }
  }
  const GEN = { sokak: 0.75, cadde: 1.15, otoyol: 1.6, tren: 0.95, tramvay: 0.8 };
  Object.keys(GEN).forEach((sinif) => (COG.yollar[sinif] || []).forEach((z) => {
    let yol = 0;
    yolParcalari(z, (a, b, ux, uy, L) => {
      for (let t = 0; t < L; t += 1.2) yolNoktalari.push([a[0] + ux * t, a[1] + uy * t, GEN[sinif] / 2, sinif !== 'otoyol' && sinif !== 'tren']);
      yolParcasi.push([a[0], a[1], ux, uy, L, GEN[sinif] / 2, sinif]);
      if (sinif === 'cadde') for (let t = 7 - (yol % 7); t < L; t += 7) lambalar.push(D(a[0] + ux * t + uy * 0.78, a[1] + uy * t - ux * 0.78, 0.03));
      yol += L;
    });
  }));

  // Yola uzaklık için ızgara: dolgu binalar yolun üstüne gelmez, yerleşim cadde boylarında toplanır
  const yolIzgara = new Map(), kentIzgara = new Set();
  const hucre = (i, j) => (i + 2000) * 4096 + j + 2000; // hızlı arama için sayısal anahtar
  yolNoktalari.forEach((p) => {
    const k = hucre(Math.floor(p[0] / 2), Math.floor(p[1] / 2));
    if (!yolIzgara.has(k)) yolIzgara.set(k, []);
    yolIzgara.get(k).push(p);
    if (p[3]) {
      const ci = Math.floor(p[0] / 6), cj = Math.floor(p[1] / 6);
      for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) kentIzgara.add(ci + di + ',' + (cj + dj));
    }
  });
  // Yol kenarına uzaklık (en çok ~4 birim uzağa bakar)
  function caddeyeUzaklik(x, y) {
    let en = Infinity;
    const ci = Math.floor(x / 2), cj = Math.floor(y / 2);
    for (let di = -2; di <= 2; di++) {
      for (let dj = -2; dj <= 2; dj++) {
        const l = yolIzgara.get(hucre(ci + di, cj + dj));
        if (l) for (let i = 0; i < l.length; i++) {
          const p = l[i], dx = x - p[0], dy = y - p[1], d = Math.sqrt(dx * dx + dy * dy) - p[2];
          if (d < en) en = d;
        }
      }
    }
    return en;
  }
  // caddeyeUzaklik(x, y) < esik mi? Uzaklık birim başına en çok 1 değiştiği için yarım birimlik hücrenin ortası çoğu noktayı eler
  const ortaUzaklik = new Map();
  B.yolaDeger = function (x, y, esik) {
    const i = Math.floor(x * 2), j = Math.floor(y * 2), k = (i + 4000) * 16384 + j + 4000;
    let d = ortaUzaklik.get(k);
    if (d === undefined) ortaUzaklik.set(k, d = caddeyeUzaklik((i + 0.5) / 2, (j + 0.5) / 2));
    return d > esik + 0.36 ? false : d < esik - 0.36 ? true : caddeyeUzaklik(x, y) < esik;
  };
  const yolaYakin = (x, y) => kentIzgara.has(Math.floor(x / 6) + ',' + Math.floor(y / 6));
  // En yakın yol parçası: { x, y: yol üstündeki nokta, ux, uy: doğrultu, d: yol kenarına uzaklık }
  B.enYakinYol = function (x, y, tur) {
    let en = Infinity, s = null, sx = 0, sy = 0;
    for (let i = 0; i < yolParcasi.length; i++) {
      const p = yolParcasi[i];
      if (tur && p[6] !== tur) continue;
      let t = (x - p[0]) * p[2] + (y - p[1]) * p[3];
      t = t < 0 ? 0 : t > p[4] ? p[4] : t;
      const qx = p[0] + p[2] * t, qy = p[1] + p[3] * t, dx = x - qx, dy = y - qy, d = Math.sqrt(dx * dx + dy * dy) - p[5];
      if (d < en) { en = d; s = p; sx = qx; sy = qy; }
    }
    return s && { x: sx, y: sy, ux: s[2], uy: s[3], d: en, yari: s[5] };
  };

  // ---------- Tepeler ----------
  // Yükseklik, merkeze uzaklığın eğrisi ile sırt gürültüsünün çarpımıdır; ayakta sıfıra iner.
  const kale = yerKonum('kadifekale');
  const tepeler = COG.tepeler.map(([x, y, r, h], i) => ({ x, y, r: i ? r : r * 1.1, h: i ? h : h * 0.78, ust: i ? 0.05 : 0.2, tohum: i * 17 + 3 })); // ilki Yamanlar: yayvan ve yuvarlak
  tepeler.push({ x: kale[0], y: kale[1], r: 21, h: 8, ust: 0.44, tohum: 91, kale: true });
  tepeler.forEach((t) => yasaklar.push({ x: t.x, y: t.y, r: t.r * 0.92 }));
  function tepeYukseklik(t, x, y) {
    const dx = x - t.x, dy = y - t.y, d = Math.hypot(dx, dy) / t.r, a = Math.atan2(dy, dx);
    if (d >= 1) return 0;
    const cevre = gurultu(Math.cos(a) * 1.7 + t.tohum, Math.sin(a) * 1.7) * 0.6 + gurultu(Math.cos(a) * 4 + t.tohum, Math.sin(a) * 4 + 9) * 0.4;
    const kenar = t.kale ? 0.86 + cevre * 0.09 : 0.74 + cevre * 0.25;
    const k = Math.min(1, Math.max(0, (d - t.ust) / (kenar - t.ust)));
    if (k >= 1) return 0;
    if (k <= 0) return t.h;
    const e = 1 - k, profil = t.kale ? e * e * (3 - 2 * e) * 0.5 + e * 0.5 : Math.pow(0.5 - 0.5 * Math.cos(Math.PI * e), 1.15);
    // Sırtlar: ayağa doğru yelpaze gibi açılan vadiler
    const sirt = 1 - Math.abs(gurultu(Math.cos(a) * 3.1 + t.tohum * 2 + d * 0.8, Math.sin(a) * 3.1 + d * 0.8) * 2 - 1);
    const ince = gurultu(x * 0.55 + t.tohum, y * 0.55) - 0.5;
    const orta = Math.sin(k * Math.PI);
    return Math.max(0, t.h * (profil * (1 - orta * (t.ust === 0.2 ? 0.26 : 0.42) * (1 - sirt)) + orta * 0.09 * ince) * yumusakGecis(1, 0.86, k));
  }
  B.tepeKotu = (x, y) => tepeler.reduce((m, t) => Math.max(m, Math.hypot(x - t.x, y - t.y) < t.r ? tepeYukseklik(t, x, y) : 0), 0);

  // ---------- Zemin verisi dokusu: R kent, G kıyıya uzaklık, B tarla, A rıhtım ----------
  const MERKEZ_YER = IZ.YERLER.filter((v) => COG.ilceler.includes(v.ilce)); // dış ilçe yapıları kent zemini açmaz
  const zEn = COG.arazi.en, zBoy = COG.arazi.boy, zX = COG.arazi.x0, zY = COG.arazi.y0;
  const RIHTIM = { 1: 1, 3: 1, 4: 1, 9: 1, 10: 1 };
  const veriDoku = (function () {
    const n = zEn * zBoy, kent = new Float32Array(n), uz = new Float32Array(n), tarla = new Float32Array(n), rih = new Float32Array(n);
    for (let j = 0; j < zBoy; j += 2) {
      for (let i = 0; i < zEn; i += 2) {
        const x = zX + i + 1, y = zY + j + 1, kod = araziKodu(x, y);
        const k = kod !== 11 && kod && (Math.hypot(x, y) < 82 || yolaYakin(x, y) || MERKEZ_YER.some((v) => Math.hypot(x - B.dolguKonum(v)[0], y - B.dolguKonum(v)[1]) < 20)) ? 1 : 0;
        const t = kod === 2 || kod === 7 || (kod === 11 && y > 20) || (kod === 5 && x > 60) ? 1 : 0;
        for (const q of [0, 1]) for (const w of [0, 1]) {
          const s = Math.min(zBoy - 1, j + q) * zEn + Math.min(zEn - 1, i + w);
          kent[s] = k; tarla[s] = t; rih[s] = RIHTIM[kod] ? 1 : 0;
        }
      }
    }
    for (let j = 0; j < zBoy; j++) for (let i = 0; i < zEn; i++) uz[j * zEn + i] = araziKodu(zX + i + 0.5, zY + j + 0.5) ? 99 : 0;
    const bak = (s, d, i, j) => { if (i >= 0 && j >= 0 && i < zEn && j < zBoy) uz[s] = Math.min(uz[s], uz[j * zEn + i] + d); };
    for (let j = 0; j < zBoy; j++) for (let i = 0; i < zEn; i++) { const s = j * zEn + i; bak(s, 1, i - 1, j); bak(s, 1, i, j - 1); bak(s, 1.41, i - 1, j - 1); bak(s, 1.41, i + 1, j - 1); }
    for (let j = zBoy - 1; j >= 0; j--) for (let i = zEn - 1; i >= 0; i--) { const s = j * zEn + i; bak(s, 1, i + 1, j); bak(s, 1, i, j + 1); bak(s, 1.41, i + 1, j + 1); bak(s, 1.41, i - 1, j + 1); }
    function bulanik(d, r) {
      const g = new Float32Array(n);
      [[1, zEn, zBoy], [zEn, zBoy, zEn]].forEach(([adim, uzun, cok], yon) => {
        const kay = yon ? g.slice() : d;
        for (let c = 0; c < cok; c++) for (let i = 0; i < uzun; i++) {
          let t = 0;
          const bas = c * (yon ? 1 : zEn);
          for (let k = -r; k <= r; k++) t += kay[bas + Math.min(uzun - 1, Math.max(0, i + k)) * adim];
          g[bas + i * adim] = t / (2 * r + 1);
        }
      });
      return g;
    }
    const k2 = bulanik(kent, 4), t2 = bulanik(tarla, 3), r2 = bulanik(rih, 2), veri = new Uint8Array(n * 4);
    for (let s = 0; s < n; s++) {
      veri[s * 4] = k2[s] * 255;
      veri[s * 4 + 1] = Math.min(255, uz[s] * 32);
      veri[s * 4 + 2] = t2[s] * 255;
      veri[s * 4 + 3] = r2[s] * 255;
    }
    const d = new THREE.DataTexture(veri, zEn, zBoy, THREE.RGBAFormat);
    d.magFilter = d.minFilter = THREE.LinearFilter;
    d.needsUpdate = true;
    return d;
  })();

  const karaMat = golgeleyici({ vertexColors: true }, {
    ad: 'kara', degisken: { zVeri: { value: veriDoku }, zIsikD: isikDeg }, kose: '', parca: `
      uniform sampler2D zVeri; uniform float zIsikD;
      // Tarla parselleri: x = sınıra yakınlık, yz = parselin tohumu
      vec3 zParsel(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 t = vec2(0.);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 k = i + g;
          vec2 r = g + .15 + .7 * vec2(zKarma(k), zKarma(k + 41.)) - f; float d = max(abs(r.x) * 1.1, abs(r.y)) + .25 * (abs(r.x) + abs(r.y));
          if (d < a) { b = a; a = d; t = k; } else if (d < b) b = d; }
        return vec3(b - a, zKarma(t + 3.), zKarma(t + 77.)); }`,
    renk: `
      vec2 p = zKon.xz; vec4 veri = texture2D(zVeri, vec2((p.x - ${zX.toFixed(1)}) / ${zEn}., (-p.y - ${zY.toFixed(1)}) / ${zBoy}.));
      vec3 ton = diffuseColor.rgb; float iri = zFbm(p * .11), orta = zFbm(p * .47 + 11.), ince = zGur(p * 5.3), kum = zKarma(floor(p * 14.));
      float piksel = max(fwidth(p.x), fwidth(p.y)), fwDuvar = fwidth(zKon.y), yakin = 1. - smoothstep(.05, .3, piksel);
      float kent = smoothstep(.38, .62, veri.r + (orta - .5) * .5), kiyi = veri.g * 7.97;
      float yuksek = max(0., zKon.y), egim = 1. - zNor.y;
      // Kent: döşeli kaldırım ve avlular, aralarda yeşil ve toprak cepler
      float dokum = 1. - smoothstep(.008, .04, piksel), tane = dokum * (zGur(p * 47.) - .5); vec2 karo = zKaro(p, vec2(.18, .09), vec2(piksel));
      vec3 dose = ton * (.6 + .22 * iri + .06 * (karo.y - .5)); dose = mix(dose, dose * .84, karo.x * .5);
      dose = mix(dose, zRenk(158., 154., 147.) * (.9 + .2 * ince), .75 * smoothstep(.48, .5, orta + (ince - .5) * .05)); dose *= 1. - .16 * smoothstep(.5, .75, zFbm(p * 1.3 + 71.)) + .08 * yakin * (kum - .5);
      dose *= 1. + .3 * tane; float avluG = zFbm(p * .36 + 31.), avlu = smoothstep(.55, .57, avluG + ((ince - .5) * .06 + tane * .05) * yakin);
      vec3 avluR = mix(zRenk(158., 138., 106.), mix(zRenk(98., 116., 66.), zRenk(134., 142., 84.), ince * .6 + kum * .4 * yakin), smoothstep(.6, .68, avluG));
      vec3 kentR = mix(dose, avluR * (.88 + .24 * ince + .7 * tane), avlu * .85);
      // Kır: kuru ot, çayır, çalılık ve toprak
      vec3 kir = mix(zRenk(172., 158., 108.), zRenk(124., 138., 80.), smoothstep(.34, .62, iri));
      kir = mix(kir, zRenk(88., 106., 62.), smoothstep(.52, .72, orta) * .75);
      if (kent < 1.) kir = mix(kir, zRenk(186., 156., 112.), smoothstep(.6, .74, zFbm(p * .23 + 57.)) * .7);
      kir *= .9 + .2 * mix(.5, ince, yakin) + .08 * (mix(.5, kum, yakin) - .5) + .6 * tane;
      if (veri.b > .02 && yuksek < .05) {
        float kenar = min(min(p.x - (${KX0.toFixed(1)}), ${KX1.toFixed(1)} - p.x), min(-p.y - (${KY0.toFixed(1)}), ${KY1.toFixed(1)} + p.y));
        vec3 ps = zParsel(p * .105 + (orta - .5) * .12); float a = ps.y * 3.14, sira = dot(p, vec2(cos(a), sin(a))) * (5. + 4. * ps.z);
        vec3 ek = ps.y < .22 ? zRenk(182., 166., 112.) : ps.y < .42 ? zRenk(122., 134., 78.) : ps.y < .6 ? zRenk(150., 126., 98.) : ps.y < .8 ? zRenk(98., 116., 68.) : zRenk(164., 160., 112.);
        float cizgi = (.5 + .5 * sin(sira * 1.3)) * (1. - smoothstep(.6, 2., piksel * 11.));
        ek *= .88 + .2 * iri + .14 * cizgi; ek = mix(ek, zRenk(82., 96., 60.), 1. - smoothstep(.02, .06, ps.x));
        kir = mix(kir, ek, smoothstep(.45, .6, veri.b + (iri - .5) * .4) * smoothstep(1., 8., kenar + (iri - .5) * 12.)); // tarlalar harita kenarında biter, kır js/dis.js'te sürer
      }
      kir = mix(kir, kir * ton / vec3(.66, .62, .5), .25);
      vec3 r = mix(kir, kentR, kent);
      // Doğal kıyı: ıslak kum, kuru kum, çakıl
      float dogal = 1. - smoothstep(.3, .7, veri.a), sahil = kiyi + (orta - .5) * 1.6;
      vec3 kumR = mix(zRenk(176., 154., 116.), zRenk(228., 210., 166.), smoothstep(.2, 1.2, sahil)) * (.92 + .16 * mix(.5, kum, yakin));
      kumR = mix(kumR, zRenk(158., 152., 140.), step(.7, zGur(p * 3.1 + 5.)) * .55);
      r = mix(r, kumR, (1. - smoothstep(1.5, 2.5, sahil)) * dogal);
      // Tepe: maki, otlak ve dik yamaçta kaya
      if (yuksek > .001) {
        float t = smoothstep(.0, .9, yuksek);
        vec3 maki = mix(zRenk(142., 142., 90.), zRenk(80., 98., 58.), smoothstep(.36, .62, zFbm(p * .62 + 3.)));
        maki = mix(maki, zRenk(172., 154., 108.), smoothstep(.54, .72, iri) * .6) * (.86 + .28 * mix(.5, ince, yakin));
        vec3 kaya = mix(zRenk(122., 112., 96.), zRenk(172., 160., 138.), zFbm(vec2(p.x + p.y, zKon.y * 3.) * .9));
        r = mix(r, mix(maki, kaya, smoothstep(.27, .42, egim + (orta - .5) * .3) * .8), t);
      }
      // Kıyı duvarı: rıhtımda kesme taş, doğal kıyıda kaya
      if (zNor.y < .4) {
        float boyu = abs(zNor.x) > abs(zNor.z) ? p.y : p.x; vec2 tas = zKaro(vec2(boyu, zKon.y), vec2(.7, .27), vec2(max(piksel, fwDuvar)));
        vec3 blok = zRenk(200., 190., 168.) * (.8 + .35 * tas.y) * (1. - .4 * tas.x);
        r = mix(blok, zRenk(168., 150., 120.) * (.7 + .5 * zFbm(vec2(boyu, zKon.y * 2.) * 1.7)), dogal);
        r = mix(r, r * vec3(.5, .58, .46), smoothstep(-.25, -.6, zKon.y));
      }
      diffuseColor.rgb = r;
      zIsil = r * vec3(1., .62, .3) * zIsikD * kent * step(.5, zNor.y) * (.09 + .16 * smoothstep(.45, .7, iri));`
  });

  // Ağ toplayıcı: dünya konumlu üçgenleri tek geometride biriktirir
  function toplayici() {
    const konum = [], normal = [], renk = [];
    return {
      ekle(geo, r) {
        const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array;
        for (let i = 0; i < p.length; i++) { konum.push(p[i]); normal.push(n[i]); }
        for (let i = 0; i < p.length; i += 3) renk.push(r.r, r.g, r.b);
      },
      ag(mat, golge) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3));
        const m = new THREE.Mesh(g, mat);
        m.castShadow = !!golge;
        m.receiveShadow = true;
        m.renderOrder = 1; // yapılardan sonra çizilir: arkada kalan zemin pikselleri hesaplanmaz
        scene.add(m);
        return m;
      }
    };
  }

  // Her ilçe ayrı bir kara parçasıdır; komşu ilçeler hafifçe farklı tonda
  const karaRenk = ['#ded3bb', '#d3cab4', '#e3d8c2', '#d8ccb0', '#dccdb4'].map((r) => new THREE.Color(r)), disRenk = new THREE.Color('#d6d0ae');
  const kara = toplayici();
  parcalar.forEach((p) => {
    const s = new THREE.Shape(p.halka.map((q) => new THREE.Vector2(q[0], q[1])));
    const geo = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -1.6, 0);
    kara.ekle(geo, p.kod === 11 ? disRenk : karaRenk[p.kod % 5]);
  });
  // İlçe sınırlarındaki ince çatlakları örten iç kara tabanı
  COG.ic.forEach(([j, i0, i1]) => {
    const g = new THREE.PlaneGeometry(i1 - i0, 1).rotateX(-Math.PI / 2);
    g.translate(zX + (i0 + i1) / 2, -0.1, -(zY + j + 0.5));
    kara.ekle(g, karaRenk[0]);
  });
  kara.ag(karaMat, false).userData.her = true; // userData.her: 1905 görünümünde de çizilir (js/zaman.js)

  // Tepe ağları: kutupsal ızgara; normaller yükseklik fonksiyonundan
  const tepeAg = toplayici();
  tepeler.forEach((t) => {
    const ACI = 72, HALKA = 22, konum = [], normal = [], dizin = [];
    const kot = (x, y) => tepeYukseklik(t, x, y);
    for (let j = 0; j <= HALKA; j++) {
      const r = t.r * (j / HALKA);
      for (let i = 0; i < ACI; i++) {
        const a = (i / ACI) * Math.PI * 2, x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r, e = 0.25;
        const h = kot(x, y), nx = (kot(x - e, y) - kot(x + e, y)) / (2 * e), ny = (kot(x, y - e) - kot(x, y + e)) / (2 * e), L = Math.hypot(nx, ny, 1);
        konum.push(x, h > 0.001 ? h : -0.04, -y);
        normal.push(nx / L, 1 / L, -ny / L);
        if (j < HALKA) {
          const q = j * ACI + i, w = j * ACI + ((i + 1) % ACI);
          dizin.push(q, q + ACI, w + ACI, q, w + ACI, w);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setIndex(dizin);
    tepeAg.ekle(g, karaRenk[araziKodu(t.x, t.y) % 5]);
    // Yamaç örtüsü: çamlar kümelenir; kale tepesinde çevrede seyrek, düzlükte yok
    for (let i = 0; i < t.r * t.r * 1.5; i++) {
      const a = karma(i, t.tohum) * Math.PI * 2, d = Math.sqrt(karma(i + 500, t.tohum)) * t.r * 0.95;
      const x = t.x + Math.cos(a) * d, y = t.y + Math.sin(a) * d;
      if ((t.kale && d < t.r * 0.47) || gurultu(x * 0.28 + 40, y * 0.28) < (t.kale ? 0.55 : 0.4) || caddeyeUzaklik(x, y) < 0.9) continue;
      agaclar.push({ x, y, h: kot(x, y) - 0.05, s: 0.7 + karma(i, 7) * 0.5, tur: karma(i, 13) < 0.72 ? 'cam' : 'yaprakli' });
    }
  });
  tepeAg.ag(karaMat, true).userData.her = true;

  // ---------- Park ve meydan ----------
  function disk(x, y, r, renk, doku) {
    const m = IZ.silindir(r, r, 0.06, 48, renk, { doku });
    m.castShadow = false;
    m.position.copy(D(x, y));
    scene.add(m);
  }
  disk(PARK[0], PARK[1], 8.8, '#8fb86c', 'cim'); // Kültürpark
  disk(MEYDAN[0], MEYDAN[1], 6.8, '#efe7d4', 'parke'); // Konak Meydanı
  yasaklar.push({ x: MEYDAN[0], y: MEYDAN[1], r: 8 });

  // ---------- Şeritler: yol, kaldırım, rıhtım, ray yatağı tek gölgelendiriciyle çizilir ----------
  // sinif: 0 sokak, 1 cadde, 2 otoyol, 3 kaldırım, 4 yürüyüş yolu, 5 çim, 6 bisiklet yolu, 7 tramvay yatağı, 8 balast, 9 rıhtım taşı, 10 metro
  const seritMatTemel = {
    ad: 'serit', degisken: { zIsikD: isikDeg },
    kose: 'attribute vec4 yol; attribute vec2 kavsak; varying vec4 vYol; varying vec2 vKav;', koseIs: 'vYol = yol; vKav = kavsak;',
    parca: `
      uniform float zIsikD; varying vec4 vYol; varying vec2 vKav;
      // Çim: kuru ve taze öbekler, yakında ot sapları
      vec3 zCim(vec2 p, float f){ float y = 1. - smoothstep(.008, .04, f), t = zFbm(p * 1.9);
        vec3 r = mix(zRenk(88., 102., 54.), zRenk(134., 138., 82.), smoothstep(.3, .7, t)); r = mix(r, zRenk(158., 146., 98.), .55 * smoothstep(.55, .75, zFbm(p * 4.3 + 17.)));
        float sap = zGur(vec2(p.x * 58. + p.y * 21., p.y * 24.)) * .6 + zGur(vec2(p.x * 27., p.y * 71. - p.x * 19.)) * .4; return r * (.86 + .22 * zGur(p * 9.) + .8 * y * (sap - .5)); }
      // Pikselden ince çizgiler incelmek yerine solar: uzaktan titremez
      float zCizgi(float d, float w, float f){ f += 1e-4; return (1. - smoothstep(max(0., w - f), w + f, abs(d))) * min(1., 1.6 * w / f); }
      float zKesik(float s, float boy, float dolu, float f){ f /= boy; float q = abs(fract(s / boy) - .5); return mix(1. - smoothstep(dolu * .5 - f, dolu * .5 + f, q), dolu, smoothstep(.3, .8, f)); }`,
    renk: `
      vec2 p = zKon.xz; float o = vYol.x, s = vYol.y, g = vYol.z; int sinif = int(vYol.w + .5);
      float fo = fwidth(vYol.x), fs = fwidth(vYol.y), fk = fwidth(vKav.x); float a = abs(o), ince = zGur(p * 9.), iri = zFbm(p * .4), fp = max(fwidth(p.x), fwidth(p.y)), yakin = 1. - smoothstep(.03, .16, fp); vec3 r;
      if (sinif <= 2) {
// Asfalt: nötr gri zemin üstünde taş tanesi, cilalı teker izi, yağ, kılcal çatlak, dikdörtgen yama, tozlu kenar
        float leke = zFbm(p * .83 + 21.), tane = zGur(p * 64.), cok = 1. - smoothstep(.006, .03, fp), bos = smoothstep(.0, .25, vKav.x), serit = a - g * .5;
        r = sinif == 0 ? zRenk(134., 131., 125.) : sinif == 1 ? zRenk(110., 108., 104.) : zRenk(98., 98., 96.);
        r *= .87 + .2 * iri + .16 * (leke - .5) + .34 * cok * (tane - .5) + .1 * yakin * (ince - .5);
        float teker = exp(-pow((abs(serit) - .11) / .045, 2.)); r *= 1. - bos * (.13 * teker + .12 * exp(-serit * serit * 900.)) * (.5 + leke);
        vec2 yq = vec2(s / 2.7, o / g * 1.5), yf = abs(fract(yq) - .5); float yh = zKarma(floor(yq) + vec2(17., g * 40.)), fy = fo + fs * .3;
        vec2 yd = (vec2(.2 + .25 * fract(yh * 7.3), .3 + .15 * fract(yh * 13.7)) - yf) * vec2(2.7, g / 1.5); float yu = min(yd.x, yd.y), yv = step(.76, yh) * bos;
        r *= 1. - yv * (.17 * smoothstep(-fy, fy, yu) + .3 * zCizgi(yu, .008, fy));
        if (yakin > 0. && leke > .47) r *= 1. - .34 * yakin * zCizgi((zFbm(p * 1.7 + 5.) + .16 * (ince - .5) - .5) * .5, .0035, fp) * smoothstep(.47, .6, leke);
        r = mix(r, zRenk(128., 116., 98.) * (.75 + .4 * ince), .4 * bos * smoothstep(g - .15, g - .02, a)); r *= 1. - .5 * bos * smoothstep(g - .026 - fo, g - .01, a);
        vec2 kq = vec2((fract(s / 8.3) - .5) * 8.3, o - g * .44); float kr = length(kq); // rögar kapağı
        r = mix(r, zRenk(74., 72., 70.) * (.75 + .5 * step(.5, fract(kq.x * 45.)) * step(.5, fract(kq.y * 45.)) * cok), bos * (1. - smoothstep(.05, .056 + fp, kr))); r *= 1. - .4 * bos * zCizgi(kr - .058, .006, fp);
        float asinma = .42 + .58 * smoothstep(.28, .6, zGur(p * 11.) * .65 + tane * .35);
        float acik = bos * asinma; vec3 boya = zRenk(226., 221., 206.);
        if (sinif == 2) {
          r = mix(r, boya, acik * .9 * zCizgi(a - g + .09, .022, fo));
          r = mix(r, boya, acik * .85 * zCizgi(a - g * .52, .02, fo) * zKesik(s, 1.1, .5, fs));
          r = mix(r, zRenk(232., 190., 84.), acik * .8 * zCizgi(a - .075, .018, fo));
        } else {
          r = mix(r, boya, acik * .85 * zCizgi(o, sinif == 1 ? .024 : .016, fo) * zKesik(s, sinif == 1 ? 1. : .8, .5, fs));
          float gecit = vKav.y * smoothstep(.12, .16, vKav.x) * (1. - smoothstep(.56, .6, vKav.x)) * step(a, g - .06);
          r = mix(r, boya, .9 * asinma * gecit * zKesik(o + .07, .19, .55, fo));
          r = mix(r, boya, .8 * asinma * vKav.y * zCizgi(vKav.x - .74, .025, fk) * step(a, g - .05));
        }
        // Gece yol nemlidir: lamba ve ay ışığı göllenen yerlerde parlar
        float islak = smoothstep(.55, 1., zIsikD); zPuruz = mix(.94 - .05 * teker, mix(.78, .58, smoothstep(.45, .6, leke)), islak); r *= 1. - .3 * islak;
      } else if (sinif == 3) {
        // Kaldırım: küçük beton parke, sarı kılavuz çizgi, yola bakan kenarda granit bordür
        vec2 k = zKaro(vec2(s, o), vec2(.13, .065), vec2(fs, fo)); r = zRenk(188., 181., 167.) * (.84 + .22 * iri + .2 * (k.y - .5) + .1 * yakin * (ince - .5)) * (1. - .34 * k.x);
        float genis = step(g, 1.5), t = a - g + mix(.16, .5, genis); r *= 1. - .2 * smoothstep(.5, .72, zFbm(p * 1.4 + 9.));
        float kil = genis * zCizgi(t - .2, .026, fo); r = mix(r, zRenk(190., 160., 88.) * (.8 + .3 * ince) * (1. - .25 * yakin * step(.5, fract(s * 28.))), .8 * kil);
        float bor = 1. - smoothstep(.07 - fo, .07 + fo, t); vec3 tas = zRenk(196., 193., 186.) * (.86 + .16 * zKarma(vec2(floor(s / .38), g)) + .1 * (ince - .5));
        tas *= 1. - .45 * zCizgi((fract(s / .38) - .5) * .38, .006, fs); r = mix(r, tas, bor); r *= 1. - .4 * zCizgi(t - .072, .006, fo);
      } else if (sinif == 4) {
        // Kordon döşemesi: açık taş, dalga bordür
        vec2 k = zKaro(vec2(s, o), vec2(.22, .11), vec2(fs, fo)); r = mix(zRenk(214., 203., 182.), zRenk(194., 180., 156.), k.y * .7) * (.92 + .12 * iri) * (1. - .3 * k.x);
        float dalga = o - (g + .2 * sin(s * 1.6)); r = mix(r, zRenk(168., 124., 96.), .75 * zCizgi(dalga, .085, fo + fs * .3)); 
        r = mix(r, zRenk(120., 116., 110.), .55 * zCizgi(dalga + .19, .04, fo + fs * .3));
      } else if (sinif == 5) {
        r = zCim(p, fp);
      } else if (sinif == 6) {
        r = zRenk(92., 114., 130.) * (.82 + .22 * iri + .16 * yakin * (ince - .5) + .2 * (1. - smoothstep(.006, .03, fp)) * (zGur(p * 64.) - .5)); vec3 boya = zRenk(240., 240., 234.);
        r = mix(r, boya, .85 * zCizgi(a - g + .04, .015, fo)); r = mix(r, boya, .8 * zCizgi(o, .012, fo) * zKesik(s, .6, .5, fs));
      } else if (sinif == 7) {
        r = zCim(p, fp);
        float tas = max(1. - smoothstep(.05, .07, abs(a - .22)), smoothstep(g - .07, g - .05, a)); r = mix(r, zRenk(186., 180., 168.) * (.9 + .15 * ince), tas);
      } else if (sinif == 8) {
        float cakil = mix(.5, zKarma(floor(p * 22.)), yakin); r = zRenk(150., 142., 130.) * (.74 + .3 * cakil + .2 * iri); r = mix(r, zRenk(122., 104., 84.), .35 * (1. - smoothstep(.1, .34, a)));
      } else if (sinif == 9) {
        vec2 k = zKaro(vec2(s, o * 3.), vec2(.9, 3.), vec2(fs, fo * 3.)); r = zRenk(232., 224., 206.) * (.88 + .18 * k.y) * (1. - .4 * k.x); r *= .92 + .12 * ince;
      } else {
        r = mix(zRenk(206., 200., 188.), zRenk(200., 66., 50.), smoothstep(g - .11, g - .09, a)) * (.92 + .14 * ince);
      }
      diffuseColor.rgb = r;
      zIsil = r * vec3(1., .66, .34) * zIsikD * (sinif == 4 || sinif == 9 ? .2 : .13);`
  };
  const seritler = new Map();
  function seritDeposu(sinif) {
    if (!seritler.has(sinif)) seritler.set(sinif, { konum: [], normal: [], yol: [], kavsak: [], dizin: [] });
    return seritler.get(sinif);
  }
  // yol: [{x, y, s, nx, ny, kav, gec}] ; [o0, o1] eksene dik aralık (x=nx yönü); o0/o1 noktaya göre değişebilir
  function serit(yol, o0, o1, h, sinif, g, orta) {
    const d = seritDeposu(sinif), f = (o, p) => (typeof o === 'function' ? o(p) : o);
    let onceki = -1;
    yol.forEach((p) => {
      const a = f(o0, p), b = f(o1, p);
      if (b - a < 0.02) { onceki = -1; return; }
      const n = d.konum.length / 3;
      [a, b].forEach((o) => {
        d.konum.push(p.x + p.nx * o, h, -(p.y + p.ny * o));
        d.normal.push(0, 1, 0);
        d.yol.push(o - (orta || 0), p.s, g, sinif);
        d.kavsak.push(p.kav === undefined ? 9 : p.kav, p.gec || 0);
      });
      // Sıra, üst yüz yukarı bakacak biçimde (nx yönü yolun sağında ya da solunda olabilir)
      if (onceki >= 0) { if (yol.ters) d.dizin.push(onceki, onceki + 1, n, onceki + 1, n + 1, n); else d.dizin.push(onceki, n, onceki + 1, onceki + 1, n, n + 1); }
      onceki = n;
    });
  }
  // Yol ucuna yarım daire
  function uc(p, yon, g, h, sinif) {
    const d = seritDeposu(sinif), n = d.konum.length / 3, K = 8, tx = p.ny * yon, ty = -p.nx * yon;
    d.konum.push(p.x, h, -p.y); d.normal.push(0, 1, 0); d.yol.push(0, p.s, g, sinif); d.kavsak.push(-1, 0);
    for (let i = 0; i <= K; i++) {
      const a = (i / K) * Math.PI - Math.PI / 2, c = Math.cos(a) * g, o = Math.sin(a) * g;
      d.konum.push(p.x + tx * c + p.nx * o, h, -(p.y + ty * c + p.ny * o));
      d.normal.push(0, 1, 0); d.yol.push(sinif === 3 ? 0 : g * 0.3, p.s, g, sinif); d.kavsak.push(-1, 0);
      if (i) { if (yon > 0) d.dizin.push(n, n + i, n + i + 1); else d.dizin.push(n, n + i + 1, n + i); }
    }
  }
  // Çoklu çizgiyi yumuşatır (köşeler kısa eğriyle döner), sık örnekler ve gönye normallerini hesaplar
  function yolHazirla(z, adim, kapali) {
    const c = [z[0]];
    for (let i = 1; i < z.length; i++) {
      const s = c[c.length - 1], son = i === z.length - 1;
      if (Math.hypot(z[i][0] - s[0], z[i][1] - s[1]) > (son ? 0.05 : 0.45)) c.push(z[i]);
    }
    const q = [c[0]];
    for (let i = 1; i < c.length - 1; i++) {
      const a = c[i - 1], b = c[i], d = c[i + 1], L1 = Math.hypot(b[0] - a[0], b[1] - a[1]), L2 = Math.hypot(d[0] - b[0], d[1] - b[1]);
      const k = Math.min(1.1, L1 * 0.48, L2 * 0.48), p = [b[0] + (a[0] - b[0]) * k / L1, b[1] + (a[1] - b[1]) * k / L1], r = [b[0] + (d[0] - b[0]) * k / L2, b[1] + (d[1] - b[1]) * k / L2];
      for (let t = 0; t <= 5; t++) { const u = t / 5; q.push([(1 - u) * (1 - u) * p[0] + 2 * u * (1 - u) * b[0] + u * u * r[0], (1 - u) * (1 - u) * p[1] + 2 * u * (1 - u) * b[1] + u * u * r[1]]); }
    }
    if (c.length > 1) q.push(c[c.length - 1]);
    const nokta = [];
    let s = 0;
    for (let i = 0; i < q.length; i++) {
      if (i) {
        const a = q[i - 1], b = q[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.02) continue;
        const n = Math.max(1, Math.round(L / adim));
        for (let k = 1; k <= n; k++) nokta.push({ x: a[0] + (b[0] - a[0]) * k / n, y: a[1] + (b[1] - a[1]) * k / n, s: s + L * k / n });
        s += L;
      } else nokta.push({ x: q[0][0], y: q[0][1], s: 0 });
    }
    nokta.forEach((p, i) => {
      const a = nokta[Math.max(0, i - 1)], b = nokta[Math.min(nokta.length - 1, i + 1)];
      const L1 = Math.hypot(p.x - a.x, p.y - a.y) || 1, L2 = Math.hypot(b.x - p.x, b.y - p.y) || 1;
      let tx = (p.x - a.x) / L1 + (b.x - p.x) / L2, ty = (p.y - a.y) / L1 + (b.y - p.y) / L2;
      const T = Math.hypot(tx, ty) || 1;
      tx /= T; ty /= T;
      const cos = Math.max(0.6, i ? (tx * (p.x - a.x) + ty * (p.y - a.y)) / L1 : 1);
      p.nx = -ty / cos; p.ny = tx / cos;
    });
    nokta.uzunluk = s;
    return nokta;
  }

  // Kavşaklar: farklı yolların kesişme ve değme noktaları
  const YOL_SINIF = { sokak: [0, 0.05], cadde: [1, 0.06], otoyol: [2, 0.07] };
  const hatlar = [];
  Object.keys(YOL_SINIF).forEach((sinif) => (COG.yollar[sinif] || []).forEach((z) => { if (z.length > 1) hatlar.push({ sinif, z, g: GEN[sinif] / 2, kesisim: [] }); }));
  function enYakinNokta(a, b, x, y) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9, t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / L2));
    return [a[0] + dx * t, a[1] + dy * t];
  }
  hatlar.forEach((A, i) => hatlar.forEach((C, j) => {
    if (i === j) return;
    for (let p = 0; p < A.z.length - 1; p++) for (let q = 0; q < C.z.length - 1; q++) {
      const a = A.z[p], b = A.z[p + 1], c = C.z[q], d = C.z[q + 1];
      if (Math.max(a[0], b[0]) + 1.5 < Math.min(c[0], d[0]) || Math.max(c[0], d[0]) + 1.5 < Math.min(a[0], b[0]) || Math.max(a[1], b[1]) + 1.5 < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) + 1.5 < Math.min(a[1], b[1])) continue;
      const ux = b[0] - a[0], uy = b[1] - a[1], vx = d[0] - c[0], vy = d[1] - c[1], cap = ux * vy - uy * vx;
      const sin = Math.abs(cap) / ((Math.hypot(ux, uy) * Math.hypot(vx, vy)) || 1);
      const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / (cap || 1e-9), w = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / (cap || 1e-9);
      const kayit = (x, y) => A.kesisim.push({ x, y, yari: C.g / Math.max(0.5, sin), gec: sin > 0.5 && A.sinif !== 'otoyol' && (A.sinif === 'cadde' || C.sinif === 'cadde') ? 1 : 0 });
      if (sin > 0.05 && t >= 0 && t <= 1 && w >= 0 && w <= 1) kayit(a[0] + ux * t, a[1] + uy * t);
      else [c, d].forEach((e) => { const n = enYakinNokta(a, b, e[0], e[1]); if (Math.hypot(n[0] - e[0], n[1] - e[1]) < A.g + 0.15) kayit(n[0], n[1]); });
      [a, b].forEach((e) => { const n = enYakinNokta(c, d, e[0], e[1]); if (Math.hypot(n[0] - e[0], n[1] - e[1]) < C.g + 0.15) kayit(e[0], e[1]); });
    }
  }));
  const bariyer = [];
  // Veride birbirine değmeden biten komşu yolların uçları uzatılıp birleştirilir
  hatlar.forEach((A) => [0, A.z.length - 1].forEach((u) => {
    const e = A.z[u], g = A.z[u ? u - 1 : 1], L = Math.hypot(e[0] - g[0], e[1] - g[1]) || 1;
    let en = 2.4, hedef = null;
    hatlar.forEach((C) => { if (C !== A) for (let q = 0; q < C.z.length - 1; q++) { const n = enYakinNokta(C.z[q], C.z[q + 1], e[0], e[1]), d = Math.hypot(n[0] - e[0], n[1] - e[1]); if (d < 0.05) en = 0; if (d < en && ((n[0] - e[0]) * (e[0] - g[0]) + (n[1] - e[1]) * (e[1] - g[1])) / (L * d) > 0.7) { en = d; hedef = n; } } });
    if (hedef && en > 0.05) { A.z = u ? A.z.concat([hedef]) : [hedef].concat(A.z); A.kesisim.push({ x: hedef[0], y: hedef[1], yari: 0.6, gec: 0 }); }
  }));
  hatlar.forEach((A) => {
    const n = yolHazirla(A.z, 0.45), [kod, h] = YOL_SINIF[A.sinif];
    n.forEach((p) => {
      p.kav = 9;
      A.kesisim.forEach((k) => { const d = Math.hypot(p.x - k.x, p.y - k.y) - k.yari; if (d < p.kav) { p.kav = d; p.gec = k.gec; } });
    });
    const kal = A.g + (kod === 2 ? 0.16 : 0.5);
    serit(n, -kal, kal, 0.028, 3, kal);
    uc(n[0], -1, kal, 0.028, 3); uc(n[n.length - 1], 1, kal, 0.028, 3);
    serit(n, -A.g, A.g, h, kod, A.g);
    uc(n[0], -1, A.g, h, kod); uc(n[n.length - 1], 1, A.g, h, kod);
    if (kod === 2) bariyer.push(n);
  });

  // ---------- Kesitli ince parçalar (ray, tel, bariyer) ----------
  // Yol boyunca kutu kesit süpürür; sart(p) yanlışsa keser
  function kesit(depo, yol, o, gen, h0, h1, sart, ustsuz) {
    const y = gen / 2;
    for (let i = 1; i < yol.length; i++) {
      const a = yol[i - 1], b = yol[i];
      if (sart && !(sart(a) && sart(b))) continue;
      const k = (p, q, h) => [p.x + p.nx * q, h, -(p.y + p.ny * q)];
      [[k(a, o - y, h1), k(b, o - y, h1), k(b, o + y, h1), k(a, o + y, h1), [0, 1, 0]],
        [k(a, o - y, h0), k(b, o - y, h0), k(b, o - y, h1), k(a, o - y, h1), [-a.nx, 0, a.ny]],
        [k(b, o + y, h0), k(a, o + y, h0), k(a, o + y, h1), k(b, o + y, h1), [a.nx, 0, -a.ny]]].slice(ustsuz ? 1 : 0).forEach(([p, q, r, s, n]) => {
        depo.konum.push(...p, ...r, ...q, ...p, ...s, ...r);
        for (let t = 0; t < 6; t++) depo.normal.push(...n);
      });
    }
  }
  function kesitAg(depo, mat) {
    if (!depo.konum.length) return;
    const g = new THREE.BufferGeometry();
    // Yüzlerin sarım yönü normale göre düzeltilir
    const p = depo.konum, n = depo.normal;
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
      if ((ay * bz - az * by) * n[i] + (az * bx - ax * bz) * n[i + 1] + (ax * by - ay * bx) * n[i + 2] < 0) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    scene.add(m);
  }
  const depo = () => ({ konum: [], normal: [] });
  const rayDepo = depo(), telDepo = depo(), betonDepo = depo();
  bariyer.forEach((n) => {
    kesit(betonDepo, n, 0, 0.06, 0.07, 0.17, (p) => p.kav > 0.9);
    for (const o of [-0.88, 0.88]) kesit(rayDepo, n, o, 0.025, 0.15, 0.21, (p) => p.kav > 0.9 && icinde(p.x, p.y));
  });

  // ---------- Raylar: tren (İZBAN ve ana hat), tramvay, metro ----------
  const traversler = [], direkler = [];
  // Yol üzerinde s uzunluğundaki nokta ve doğrultu
  function yolda(n, s) {
    let i = 1;
    while (i < n.length - 1 && n[i].s < s) i++;
    const a = n[i - 1], b = n[i], t = (s - a.s) / ((b.s - a.s) || 1), L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, ux: (b.x - a.x) / L, uy: (b.y - a.y) / L };
  }
  (COG.yollar.tren || []).forEach((z) => {
    const n = yolHazirla(z, 0.8);
    serit(n, -0.62, 0.62, 0.055, 8, 0.62);
    serit(n, -0.44, 0.44, 0.085, 8, 0.44);
    for (const o of [-0.3, 0.3]) kesit(rayDepo, n, o, 0.045, 0.085, 0.13);
    for (let s = 0.2; s < n.uzunluk; s += 0.42) traversler.push(yolda(n, s));
    for (let s = 3; s < n.uzunluk; s += 6.5) direkler.push(Object.assign(yolda(n, s), { o: 0.72, kol: 0.8, boy: 1.62 }));
    kesit(telDepo, n, 0, 0.007, 1.5, 1.507);
  });
  (COG.yollar.tramvay || []).forEach((z) => {
    const n = yolHazirla(z, 0.8);
    serit(n, -0.42, 0.42, 0.082, 7, 0.42);
    for (const o of [-0.34, -0.1, 0.1, 0.34]) kesit(rayDepo, n, o, 0.032, 0.07, 0.1);
    for (let s = 4; s < n.uzunluk; s += 7) direkler.push(Object.assign(yolda(n, s), { o: 0.52, kol: 0.76, boy: 1.28 }));
    for (const o of [-0.22, 0.22]) kesit(telDepo, n, o, 0.006, 1.2, 1.206);
  });
  // Metro hattı (yeraltında; haritada kırmızı kenarlı yatakla gösterilir)
  (COG.yollar.metro || []).forEach((z) => {
    const n = yolHazirla(z, 0.8);
    serit(n, -0.36, 0.36, 0.092, 10, 0.36);
    for (const o of [-0.17, 0.17]) kesit(rayDepo, n, o, 0.032, 0.09, 0.12);
  });
  kesitAg(rayDepo, IZ.mat('#8f908f', { metal: 0.25, puruz: 0.78, doku: 'metal' }));
  kesitAg(telDepo, IZ.mat('#3a3f45', { doku: 'duz' }));
  kesitAg(betonDepo, IZ.mat('#cfcabd', { doku: 'beton' }));
  const kukla = new THREE.Object3D();
  function cogalt(geo, mat, liste, yerlestir, golge) {
    if (!liste.length) return;
    const m = new THREE.InstancedMesh(geo, mat, liste.length);
    liste.forEach((p, i) => {
      kukla.rotation.set(0, 0, 0);
      kukla.scale.set(1, 1, 1);
      yerlestir(p, i);
      kukla.updateMatrix();
      m.setMatrixAt(i, kukla.matrix);
    });
    m.castShadow = !!golge;
    m.receiveShadow = true;
    scene.add(m);
  }
  cogalt(new THREE.BoxGeometry(0.13, 0.035, 0.82), IZ.mat('#6f5d4a', { doku: 'ahsap' }), traversler, (p) => { kukla.position.copy(D(p.x, p.y, 0.088)); kukla.rotation.y = Math.atan2(p.uy, p.ux); });
  const direkMat = IZ.mat('#59636b', { doku: 'metal' });
  const direkKoy = (p) => { kukla.position.copy(D(p.x - p.uy * p.o, p.y + p.ux * p.o, 0)); kukla.rotation.y = Math.atan2(p.uy, p.ux); kukla.scale.set(1, p.boy, 1); };
  cogalt(new THREE.CylinderGeometry(0.025, 0.045, 1, 6).translate(0, 0.5, 0), direkMat, direkler, direkKoy, true);
  cogalt(new THREE.BoxGeometry(0.03, 0.035, 1).translate(0, 0, 0.5), direkMat, direkler, (p) => {
    direkKoy(p);
    kukla.position.y = p.boy - 0.06;
    kukla.scale.set(1, 1, p.kol);
  });

  // ---------- Kıyı: rıhtım taşı, yürüyüş yolu, Kordon'da çim şerit ve bisiklet yolu ----------
  // Kara parçasının denize bakan kenarları, halka sırasıyla kesintisiz zincirlere ayrılır
  function kiyiZincirleri(h) {
    const n = h.length, deniz = [];
    for (let i = 0; i < n; i++) {
      const a = h[i], b = h[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L;
      deniz.push(!icinde(mx + nx * 1.3, my + ny * 1.3) || !icinde(mx - nx * 1.3, my - ny * 1.3));
    }
    const c = [];
    let bas = deniz.indexOf(false);
    if (bas < 0) bas = 0;
    let z = null;
    for (let k = 1; k <= n; k++) {
      const i = (bas + k) % n;
      if (deniz[i]) { if (!z) { z = [h[i]]; c.push(z); } z.push(h[(i + 1) % n]); } else z = null;
    }
    return c.filter((q) => q.length > 3);
  }
  const KORDON = { Konak: 1, 'Karşıyaka': 1 }, YAYA = { Konak: 1, 'Karşıyaka': 1, 'Balçova': 1, 'Narlıdere': 1, 'Bayraklı': 1 };
  const yerdenUzak = (x, y, pay) => !IZ.YERLER.some((v) => Math.hypot(x - B.dolguKonum(v)[0], y - B.dolguKonum(v)[1]) < (v.alan || 7) * 0.72 + pay);
  const kayalar = [], babalar = [], banklar = [], rihtimDepo = depo();
  parcalar.forEach((p) => {
    if (!p.ad) return;
    kiyiZincirleri(p.halka).forEach((z) => {
      const n = yolHazirla(z, 0.8);
      if (n.length < 4) return;
      // Kara hangi yanda? Çoğunluk oyu
      let oy = 0;
      n.forEach((q) => { oy += (icinde(q.x + q.nx * 1.5, q.y + q.ny * 1.5) ? 1 : 0) - (icinde(q.x - q.nx * 1.5, q.y - q.ny * 1.5) ? 1 : 0); });
      if (oy < 0) { n.forEach((q) => { q.nx = -q.nx; q.ny = -q.ny; }); n.ters = true; }
      if (!YAYA[p.ad]) {
        for (let s = 0.3; s < n.uzunluk; s += 0.9) if (karma(s * 10, p.kod) < 0.55) { const q = yolda(n, s); kayalar.push([q.x + (karma(s * 9, 2) - 0.5) * 0.7, q.y + (karma(s * 9, 3) - 0.5) * 0.7, 0.18 + karma(s * 9, 4) * 0.3]); }
        return;
      }
      // Dar burunlarda (iskele, mendirek) şerit karanın dışına taşmaz
      n.forEach((q) => { q.en = 0; while (q.en < 3.6 && icinde(q.x + q.nx * (q.en + 0.35), q.y + q.ny * (q.en + 0.35))) q.en += 0.3; });
      n.forEach((q, i) => { q.en = Math.min(q.en, (n[i - 1] || q).en + 0.4); });
      for (let i = n.length - 2; i >= 0; i--) n[i].en = Math.min(n[i].en, n[i + 1].en + 0.4);
      const en = (o) => (q) => Math.min(o, q.en);
      serit(n, -0.05, 0.3, 0.1, 9, 0.3);
      serit(n, 0.3, en(2.0), 0.036, 4, 1.62);
      if (KORDON[p.ad]) {
        // Çim ve bisiklet şeridi yalnızca kesintisiz uzun parçalarda
        for (let i = 0; i < n.length;) { let j = i; while (j < n.length && n[j].en >= 3.4) j++; if (j - i < 12) for (let k = i; k < j; k++) n[k].en = 2; i = Math.max(j, i + 1); }
        serit(n, 2.0, (q) => (q.en >= 3.4 ? 2.95 : 0), 0.02, 5, 0.5, 2.5);
        serit(n, 2.95, (q) => (q.en >= 3.4 ? 3.4 : 0), 0.024, 6, 0.225, 3.175);
      }
      // Rıhtım taşının denize ve karaya bakan yüzleri
      kesit(rihtimDepo, n, 0.125, 0.35, -0.16, 0.1, null, true);
      for (let s = 1; s < n.uzunluk - 0.5; s += 0.5) {
        const k = Math.round(s * 2), q = yolda(n, s), nx = n.ters ? q.uy : -q.uy, ny = n.ters ? -q.ux : q.ux;
        const yer = (o) => [q.x + nx * o, q.y + ny * o];
        if (KORDON[p.ad]) {
          const l = yer(0.5), a = yer(2.45), b = yer(1.55);
          if (k % 11 === 3 && yerdenUzak(l[0], l[1], 0)) lambalar.push(D(l[0], l[1], 0.036));
          if (k % 7 === 0 && icinde(a[0], a[1]) && yerdenUzak(a[0], a[1], 0.4) && caddeyeUzaklik(a[0], a[1]) > 0.35) agaclar.push({ x: a[0], y: a[1], s: 0.85 + karma(k, 5) * 0.25, tur: 'palmiye' });
          if (k % 11 === 8 && icinde(b[0], b[1]) && yerdenUzak(b[0], b[1], 0)) banklar.push([b[0], b[1], Math.atan2(-nx, ny)]);
        } else if (k % 16 === 5) { const l = yer(0.5); if (yerdenUzak(l[0], l[1], 0)) lambalar.push(D(l[0], l[1], 0.036)); }
        if (k % 9 === 4) babalar.push(yer(0.13));
      }
    });
  });
  kesitAg(rihtimDepo, IZ.mat('#d8cfba', { doku: 'tas' }));
  cogalt(new THREE.IcosahedronGeometry(1, 0), IZ.mat('#b3a791', { doku: 'moloz' }), kayalar, ([x, y, r], i) => {
    kukla.position.copy(D(x, y, -0.32));
    kukla.rotation.set(i * 1.3, i * 2.1, i);
    kukla.scale.set(r * 1.3, r * 0.9, r);
  }, false);
  cogalt(new THREE.CylinderGeometry(0.075, 0.05, 0.16, 7).translate(0, 0.08, 0), IZ.mat('#3f464d', { doku: 'metal' }), babalar, ([x, y]) => kukla.position.copy(D(x, y, 0.1)));
  // Kordon bankları: yüzü denize
  cogalt(new THREE.BoxGeometry(0.62, 0.05, 0.2).translate(0, 0.17, 0), IZ.mat('#a5764a', { doku: 'ahsap' }), banklar, ([x, y, a]) => { kukla.position.copy(D(x, y, 0.036)); kukla.rotation.y = a; }, true);
  cogalt(new THREE.BoxGeometry(0.62, 0.16, 0.04).rotateX(-0.2).translate(0, 0.31, -0.12), IZ.mat('#a5764a', { doku: 'ahsap' }), banklar, ([x, y, a]) => { kukla.position.copy(D(x, y, 0.036)); kukla.rotation.y = a; }, true);
  cogalt(new THREE.BoxGeometry(0.5, 0.15, 0.12).translate(0, 0.075, 0), IZ.mat('#d9d2c2', { doku: 'beton' }), banklar, ([x, y, a]) => { kukla.position.copy(D(x, y, 0.036)); kukla.rotation.y = a; });

  // Şerit ağları: sınıf başına tek çizim; polygonOffset üst üste binen yüzeyleri uzaktan ayırır
  const KATMAN = { 5: 1, 3: 2, 6: 2, 4: 3, 9: 3, 0: 4, 1: 5, 2: 6, 8: 7, 7: 7, 10: 8 };
  seritler.forEach((d, sinif) => {
    const g = new THREE.BufferGeometry(), k = KATMAN[sinif];
    g.setAttribute('position', new THREE.Float32BufferAttribute(d.konum, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(d.normal, 3));
    g.setAttribute('yol', new THREE.Float32BufferAttribute(d.yol, 4));
    g.setAttribute('kavsak', new THREE.Float32BufferAttribute(d.kavsak, 2));
    g.setIndex(d.dizin);
    const m = new THREE.Mesh(g, golgeleyici({ polygonOffset: true, polygonOffsetFactor: -0.4 * k, polygonOffsetUnits: -2 * k }, seritMatTemel));
    m.receiveShadow = true;
    scene.add(m);
  });

  // ---------- İstasyonlar: metro kırmızı, İZBAN mavi, tramvay turkuaz tabelalı ----------
  const IST_RENK = { metro: '#c8402f', tren: '#1f5fa8', tramvay: '#1aa3a3' };
  const celik = '#6d747a', camO = { isik: '#ffd9a0', guc: 0.07, doku: 'cam', puruz: 0.25 }, isikSerit = { isik: '#ffe2ae', guc: 0.9, doku: 'duz' }; // gece camın kendisi değil, saçak altındaki ışık şeridi parlar
  const donat = new THREE.Group(); // durak ve istasyonların tümü tek toplulukta birleşir
  (COG.istasyonlar || []).forEach(([tur, ad, x, y]) => {
    const p = new THREE.Group(), renk = IST_RENK[tur], tram = tur === 'tramvay', boy = tram ? 2.0 : 2.8;
    const y0 = B.enYakinYol(x, y, tur);
    const hat = y0 && y0.d < 1.5 ? y0 : { x, y, ux: 1, uy: 0, yok: true };
    // Peron hattın yanında, doğrultusuna paralel; sarı güvenlik çizgisi raya bakar (yerel -z)
    p.add(IZ.kutu(boy, 0.16, 0.7, '#d9d2c2', { doku: 'beton' }));
    p.add(IZ.koy(IZ.kutu(boy, 0.02, 0.06, '#e8b93a', { doku: 'duz' }), 0, 0.16, -0.27));
    const n = tram ? 2 : 3;
    for (let i = 0; i < n; i++) p.add(IZ.koy(IZ.silindir(0.028, 0.036, 0.92, 6, celik), (i / (n - 1) - 0.5) * boy * 0.72, 0.16, 0.2));
    const ortu = IZ.kutu(boy * 0.86, 0.05, 0.66, renk);
    ortu.rotation.x = 0.13;
    p.add(IZ.koy(ortu, 0, 1.06, 0.04));
    p.add(IZ.koy(IZ.kutu(boy * 0.88, 0.05, 0.04, '#f2f2ee'), 0, 1.02, -0.29));
    p.add(IZ.koy(IZ.kutu(boy * 0.66, 0.5, 0.03, '#a9c7d6', camO), 0, 0.42, 0.24), IZ.koy(IZ.kutu(boy * 0.7, 0.025, 0.05, '#f4ead0', isikSerit), 0, 0.98, 0.0));
    p.add(IZ.koy(IZ.kutu(0.6, 0.05, 0.16, '#a5764a', { doku: 'ahsap' }), -boy * 0.16, 0.36, 0.1));
    p.add(IZ.koy(IZ.kutu(0.5, 0.2, 0.05, '#8c9298'), -boy * 0.16, 0.16, 0.1));
    // Tabela direği
    p.add(IZ.koy(IZ.silindir(0.03, 0.04, 1.6, 6, celik), boy * 0.5 - 0.12, 0.16, 0.24));
    p.add(IZ.koy(IZ.kutu(0.44, 0.44, 0.08, renk, { isik: renk, guc: 0.8 }), boy * 0.5 - 0.12, 1.6, 0.24));
    p.add(IZ.koy(IZ.kutu(0.26, 0.09, 0.1, '#ffffff', { doku: 'duz' }), boy * 0.5 - 0.12, 1.78, 0.24));
    if (!tram) {
      // Yolcu salonu / metro girişi: basamaklı ağız ve cam korkuluk
      p.add(IZ.koy(IZ.kutu(0.8, 0.03, 0.42, '#4d5359', { doku: 'duz' }), 0.55, 0.16, 0.1));
      for (let i = 0; i < 3; i++) p.add(IZ.koy(IZ.kutu(0.13, 0.03 + i * 0.012, 0.36, '#b8b2a4'), 0.28 + i * 0.2, 0.17, 0.1));
      for (const z of [-0.1, 0.3]) p.add(IZ.koy(IZ.kutu(0.8, 0.22, 0.025, '#a9c7d6', camO), 0.55, 0.18, z));
    }
    const ofs = hat.yok ? 0 : tram ? 0.86 : 1.02;
    p.position.copy(D(hat.x - hat.uy * -ofs, hat.y + hat.ux * -ofs, 0.03));
    p.rotation.y = Math.atan2(hat.uy, hat.ux);
    donat.add(p);
    yasaklar.push({ x, y, r: 1.7 });
  });

  // Vapur iskeleleri: kendi modeli olmayanlar için küçük iskele binası ve rıhtım (yerel +z deniz)
  (COG.iskeleler || []).filter((i) => !i.model).forEach((i) => {
    const g = new THREE.Group(), ahsap = { doku: 'ahsap' };
    // Ahşap döşemeli iskele, kazıklar, usturmaçalar
    g.add(IZ.koy(IZ.kutu(1.7, 0.16, 6.0, '#b08d62', ahsap), 0, -0.06, 3.0));
    for (const sx of [-0.8, 0.8]) g.add(IZ.koy(IZ.kutu(0.12, 0.22, 6.04, '#8a6a4a', ahsap), sx, -0.14, 3.0));
    for (let z = 0.5; z < 6; z += 1.1) for (const sx of [-0.7, 0.7]) g.add(IZ.koy(IZ.silindir(0.09, 0.11, 1.3, 7, '#7a5d40', ahsap), sx, -1.25, z));
    for (let z = 0.4; z < 6; z += 0.9) for (const sx of [-0.78, 0.78]) g.add(IZ.koy(IZ.silindir(0.02, 0.025, 0.48, 5, '#f2f2ee'), sx, 0.1, z));
    for (const h of [0.34, 0.56]) for (const sx of [-0.78, 0.78]) g.add(IZ.koy(IZ.kutu(0.025, 0.025, 5.6, '#f2f2ee'), sx, h, 3.1));
    for (const z of [4.6, 5.7]) for (const sx of [-0.9, 0.9]) g.add(IZ.koy(IZ.silindir(0.1, 0.1, 0.42, 8, '#2e3338'), sx, -0.36, z));
    // Bekleme salonu: taş kaide, pencere dizisi, saçak, kırma çatı, saat
    g.add(IZ.koy(IZ.kutu(3.0, 0.16, 2.0, '#cfc6ae', { doku: 'tas' }), 0, 0.03, -1.4));
    g.add(IZ.koy(IZ.kutu(2.7, 1.2, 1.7, '#f4ead4', { doku: 'siva' }), 0, 0.19, -1.4));
    for (const yz of [-1, 1]) {
      for (let k = -2; k <= 2; k++) {
        if (yz === 1 && k === 0) continue;
        g.add(IZ.koy(IZ.kutu(0.36, 0.64, 0.05, '#ffffff', { doku: 'duz' }), k * 0.5, 0.42, -1.4 + yz * 0.855));
        g.add(IZ.koy(IZ.kutu(0.28, 0.54, 0.05, '#36546d', { isik: '#ffd27a', doku: 'cam', puruz: 0.3 }), k * 0.5, 0.47, -1.4 + yz * 0.875));
      }
    }
    for (const sx of [-1, 1]) for (const z of [-1.8, -1.0]) g.add(IZ.koy(IZ.kutu(0.05, 0.54, 0.34, '#36546d', { isik: '#ffd27a', doku: 'cam', puruz: 0.3 }), sx * 1.36, 0.47, z));
    g.add(IZ.koy(IZ.kutu(0.46, 0.86, 0.06, '#7a5236', ahsap), 0, 0.19, -0.54));
    g.add(IZ.koy(IZ.kutu(3.16, 0.07, 2.16, '#fbf7ef', { doku: 'duz' }), 0, 1.39, -1.4));
    g.add(IZ.koy(IZ.piramit(3.1, 0.75, 2.1, '#b9553a', { doku: 'kiremit' }), 0, 1.46, -1.4));
    g.add(IZ.koy(IZ.kutu(1.5, 0.26, 0.06, '#1f5fa8', { isik: '#6fa8e8', guc: 0.5 }), 0, 1.1, -0.5));
    const saat = IZ.silindir(0.17, 0.17, 0.05, 14, '#fff8e4', { isik: '#ffeec0', guc: 0.8 });
    saat.rotation.x = Math.PI / 2;
    g.add(IZ.koy(IZ.kutu(0.5, 0.52, 0.3, '#f4ead4'), 0, 1.44, -0.62), IZ.koy(IZ.piramit(0.62, 0.24, 0.4, '#b9553a', { doku: 'kiremit' }), 0, 1.96, -0.62), IZ.koy(saat, 0, 1.7, -0.48));
    g.add(IZ.koy(IZ.silindir(0.025, 0.035, 2.4, 6, '#e6e6e2'), 1.6, 0.1, -0.35));
    g.add(IZ.koy(IZ.kutu(0.6, 0.38, 0.02, '#e30a17', { doku: 'duz' }), 1.92, 2.08, -0.35));
    IZ.birlestir(g);
    g.position.copy(D(i.x, i.y));
    g.rotation.y = Math.atan2(i.nx, i.ny * -1);
    scene.add(g);
    yasaklar.push({ x: i.x - i.nx * 1.5, y: i.y - i.ny * 1.5, r: 3.2 });
  });

  // Otobüs durakları: en uzun caddeler boyunca
  function durak(a, b, ileri, renk) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
    const x = a[0] + (dx / L) * ileri - (dy / L) * 1.05, y = a[1] + (dy / L) * ileri + (dx / L) * 1.05;
    if (!karada(x, y, 1.5) || yasaklar.some((d) => Math.hypot(x - d.x, y - d.y) < d.r + 1)) return;
    const g = new THREE.Group();
    g.add(IZ.kutu(1.8, 0.07, 0.62, '#d3cdbf', { doku: 'parke' }));
    for (const sx of [-0.72, 0.72]) {
      g.add(IZ.koy(IZ.silindir(0.025, 0.03, 1.0, 6, celik), sx, 0.07, 0.22));
      g.add(IZ.koy(IZ.kutu(0.03, 0.66, 0.34, '#a9c7d6', camO), sx, 0.26, 0.04));
    }
    const ortu = IZ.kutu(1.66, 0.05, 0.6, renk);
    ortu.rotation.x = 0.1;
    g.add(IZ.koy(ortu, 0, 1.04, 0.02));
    g.add(IZ.koy(IZ.kutu(1.4, 0.66, 0.03, '#a9c7d6', camO), 0, 0.26, 0.23), IZ.koy(IZ.kutu(1.3, 0.025, 0.05, '#f4ead0', isikSerit), 0, 1.0, 0.0));
    g.add(IZ.koy(IZ.kutu(0.9, 0.04, 0.18, '#a5764a', { doku: 'ahsap' }), -0.1, 0.26, 0.08));
    for (const sx of [-0.45, 0.25]) g.add(IZ.koy(IZ.kutu(0.04, 0.19, 0.14, '#8c9298'), sx, 0.07, 0.08));
    // Işıklı reklam panosu ve durak tabelası
    g.add(IZ.koy(IZ.kutu(0.05, 0.72, 0.42, '#f4e9c8', { isik: '#ffd890', guc: 0.4 }), 0.78, 0.22, 0.04));
    g.add(IZ.koy(IZ.silindir(0.02, 0.025, 1.45, 5, celik), 1.05, 0, -0.1));
    g.add(IZ.koy(IZ.kutu(0.3, 0.3, 0.03, renk), 1.05, 1.42, -0.1));
    g.add(IZ.koy(IZ.kutu(0.18, 0.1, 0.04, '#ffffff', { doku: 'duz' }), 1.05, 1.52, -0.1));
    g.position.copy(D(x, y, 0.02));
    g.rotation.y = Math.atan2(dy, dx) + Math.PI;
    donat.add(g);
    yasaklar.push({ x, y, r: 2.0 });
  }
  (COG.yollar.cadde || []).slice(0, 8).forEach((z) => {
    let yol = 12;
    yolParcalari(z, (a, b, ux, uy, L) => {
      yol += L;
      if (yol > 26 && L > 1.6) { durak(a, b, L / 2, '#1aa3a3'); yol = 0; }
    });
  });
  IZ.birlestir(donat);
  scene.add(donat);

  // hatlar: uçları birleştirilmiş araç yolları [{ sinif, z: [[x, y], ...], g: yarı genişlik }]
  return { caddeyeUzaklik, yolaYakin, hatlar, donat, guncelle: function (dt, t, isik) { isikDeg.value = isik; } };
  };
})();
