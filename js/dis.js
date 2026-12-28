// Merkez dışındaki İzmir: arazi ve dağlar, yerleşimler, ana yollar, tarla, bağ ve zeytinlikler, göller, il sınırı.
// Veri js/cografya-dis.js; merkez haritanın kutusu (COG.kutu) boş bırakılır, oradaki zemini js/zemin.js çizer.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  IZ.kur = IZ.kur || {};

  const ADIM = 1.5, BOLGE = 112; // arazi ızgarasının aralığı, çizim bölgesinin boyu (birim)

  function karma(i, j) {
    let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function gurultu(x, y) {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    return (karma(i, j) * (1 - u) + karma(i + 1, j) * u) * (1 - v) + (karma(i, j + 1) * (1 - u) + karma(i + 1, j + 1) * u) * v;
  }
  const gecis = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function parcayaUzaklik(x, y, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
  }

  IZ.kur.dis = function (B) {
    const { scene, camera, D, COG, KX0, KY0, KX1, KY1, kiyiUzakligi } = B, V = COG.dis, [DX0, DY0, DX1, DY1] = V.kutu;
    const isikDeg = { value: 0 }, bolgeler = new Map();
    const merkezde = (x, y) => x > KX0 && x < KX1 && y > KY0 && y < KY1;
    const bolgeNo = (x, y) => Math.floor((x - DX0) / BOLGE) + ',' + Math.floor((y - DY0) / BOLGE);
    function bolge(x, y) {
      const k = bolgeNo(x, y);
      if (!bolgeler.has(k)) bolgeler.set(k, { dizin: [], evler: [], kure: null });
      return bolgeler.get(k);
    }

    // ---------- Izgara eksenleri: merkez haritanın kenarları tam bir çizgiye denk gelir ----------
    function eksen(a, k0, k1, b) {
      const e = [];
      [[a, k0], [k0, k1], [k1, b]].forEach(([p, q]) => { const n = Math.round((q - p) / ADIM); for (let i = 0; i < n; i++) e.push(p + ((q - p) * i) / n); });
      e.push(b);
      return e;
    }
    const EX = eksen(DX0, KX0, KX1, DX1), EY = eksen(DY0, KY0, KY1, DY1), NX = EX.length, NY = EY.length;
    const sira = (e, v) => { let i = Math.min(e.length - 2, Math.max(0, Math.floor((v - e[0]) / ADIM))); while (i > 0 && e[i] > v) i--; while (i < e.length - 2 && e[i + 1] <= v) i++; return i; };

    // Yola uzaklık (en çok 6 birim): dağlar yol boyunca alçalır, evler yola taşmaz
    const yolaUz = new Float32Array(NX * NY).fill(9), yolNokta = [];
    Object.keys(V.yollar).forEach((s) => V.yollar[s].forEach((z) => {
      for (let i = 0; i < z.length - 1; i++) {
        const a = z[i], b = z[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L));
        for (let k = 0; k < n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n, ci = sira(EX, x), cj = sira(EY, y);
          yolNokta.push([x, y]);
          for (let j = Math.max(0, cj - 4); j <= Math.min(NY - 1, cj + 5); j++) for (let g = Math.max(0, ci - 4); g <= Math.min(NX - 1, ci + 5); g++) {
            const d = Math.hypot(EX[g] - x, EY[j] - y);
            if (d < yolaUz[j * NX + g]) yolaUz[j * NX + g] = d;
          }
        }
      }
    }));
    const yolda = B.izgara(yolNokta, 2.4, (p) => p);
    const yolYakin = (x, y, r) => yolda(x, y, (p) => Math.hypot(p[0] - x, p[1] - y) < r);

    // ---------- Yükseklik ----------
    // Yapının çevresi [x, y, yarıçap]: evler ve ağaçlar bu yarıçapın içine girmez. Kasabanın içinde duran küçük yer bunu katalogdaki `cevre` ile daraltır, ev sırası yanı başına kadar gelir.
    const yapilar = Object.values(V.konum).map((p) => [p[0], p[1], 6]).concat(IZ.YERLER.filter((v) => !COG.ilceler.includes(v.ilce) && !V.konum[v.id]).map((v) => [v.konum[0], v.konum[1], v.cevre || 6]));
    const duzlukler = yapilar.map(([x, y]) => [x, y, 6]).concat(V.yerlesim.map(([, x, y, , n]) => [x, y, Math.sqrt(n) * 1.05 + 1]));
    const ovalar = V.bolgeler.filter((b) => b[0] !== 'zeytin');
    const daglar = V.daglar.map(([m, g, z]) => [m, g < 9 ? g * 1.35 : g, z]).map(([m, g, z]) => ({ // dar sırtın eteği genişler: uzaktan sivri durmaz
      m: m * 0.0088, g: g * 1.3, z, x0: Math.min(...z.map((p) => p[0])) - g * 1.3, x1: Math.max(...z.map((p) => p[0])) + g * 1.3, y0: Math.min(...z.map((p) => p[1])) - g * 1.3, y1: Math.max(...z.map((p) => p[1])) + g * 1.3
    }));
    const kot = new Float32Array(NX * NY), kiyi = new Float32Array(NX * NY);
    const dizi = (v) => new Float32Array(NX * NY).fill(v), acik = dizi(1), ovalik = dizi(1), dagKot = dizi(0), dokular = { ova: dizi(0), bag: dizi(0), zeytin: dizi(0), kent: dizi(0) };
    // (x0..x1, y0..y1) içindeki, merkez dışında kalan ızgara köşelerini dolaşır
    function gez(x0, x1, y0, y1, f) {
      const i0 = sira(EX, x0), i1 = sira(EX, x1) + 1, j0 = sira(EY, y0), j1 = sira(EY, y1) + 1;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!merkezde(EX[i], EY[j])) f(j * NX + i, EX[i], EY[j]);
    }
    const daire = (x, y, r, f) => gez(x - r, x + r, y - r, y + r, (s, a, b) => { const u = Math.sqrt((a - x) * (a - x) + (b - y) * (b - y)); if (u < r) f(s, u); });
    duzlukler.forEach(([x, y, r]) => daire(x, y, r + 7, (s, u) => { acik[s] *= gecis(r, r + 7, u); }));
    ovalar.forEach(([, x, y, r]) => daire(x, y, r, (s, u) => { ovalik[s] *= gecis(r * 0.45, r, u); }));
    V.bolgeler.forEach(([t, x, y, r]) => daire(x, y, r, (s, u) => { dokular[t][s] = Math.max(dokular[t][s], gecis(r, r * 0.7, u)); }));
    V.yerlesim.forEach(([, x, y, , n]) => { const r = Math.sqrt(n); daire(x, y, r * 1.15 + 1, (s, u) => { dokular.kent[s] = Math.max(dokular.kent[s], gecis(r * 1.15 + 1, r * 0.75, u)); }); });
    daglar.forEach((m) => gez(m.x0, m.x1, m.y0, m.y1, (s, x, y) => {
      let u = 1e9;
      for (let k = 0; k < m.z.length - 1; k++) u = Math.min(u, parcayaUzaklik(x, y, m.z[k], m.z[k + 1]));
      if (u >= m.g) return;
      const e = 1 - (u / m.g) * (0.82 + 0.36 * gurultu(x * 0.16 + 3, y * 0.16));
      if (e > 0) dagKot[s] = Math.max(dagKot[s], m.m * gecis(0, 1, e));
    }));
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const x = EX[i], y = EY[j], s = j * NX + i;
      const ic = Math.min(x - KX0, KX1 - x, y - KY0, KY1 - y);
      if (ic > ADIM * 1.5) continue;
      const d = kiyi[s] = kiyiUzakligi(x, y);
      if (ic > 0.01 && d > 0.9) { kot[s] = -0.15; continue; } // merkez karasının altına giren dar etek: dikişten deniz görünmez
      if (d <= 0.9) { kot[s] = Math.max(-2.4, d * 0.62 - 0.55); continue; }
      // Merkez haritanın ve dış kutunun kenarında sıfıra iner: komşu yüzeylerle dikişsiz birleşir
      let ac = gecis(0, 11, Math.max(KX0 - x, x - KX1, KY0 - y, y - KY1)) * gecis(0, 14, Math.min(x - DX0, DX1 - x, y - DY0, DY1 - y)) * gecis(1, 9, d);
      ac *= acik[s];
      const ova = ovalik[s];
      if (ac <= 0) continue;
      const sirt = 1 - Math.abs(gurultu(x * 0.085 + 9, y * 0.085) * 2 - 1), ince = gurultu(x * 0.27, y * 0.27 + 5), iri = gurultu(x * 0.03 + 40, y * 0.03);
      let h = (0.35 + 3.6 * iri * iri * sirt * 1.6 + ince * 0.7) * (0.12 + 0.88 * ova);
      h += dagKot[s] * (0.69 + 0.25 * sirt + 0.14 * ince);
      kot[s] = h * ac * (0.22 + 0.78 * gecis(1, 6.5, yolaUz[s]));
    }
    // Göl: yatağı düzleşir, su yüzeyi üstüne oturur
    const golIci = ([gx, gy, a, b, der], x, y) => { const c = Math.cos(der * Math.PI / 180), s = Math.sin(der * Math.PI / 180), u = ((x - gx) * c + (y - gy) * s) / a, v = ((y - gy) * c - (x - gx) * s) / b; return Math.hypot(u, v); };
    function yukseklik(x, y) {
      if (merkezde(x, y)) return 0;
      const i = sira(EX, x), j = sira(EY, y), a = (x - EX[i]) / (EX[i + 1] - EX[i]), b = (y - EY[j]) / (EY[j + 1] - EY[j]), s = j * NX + i;
      const k00 = kot[s], k10 = kot[s + 1], k01 = kot[s + NX], k11 = kot[s + NX + 1];
      return a > b ? k00 + (k10 - k00) * a + (k11 - k10) * b : k00 + (k11 - k01) * a + (k01 - k00) * b; // üçgen köşegeni (0,0)-(1,1)
    }
    const goller = V.goller.map((g) => ({ g, h: Math.max(0.1, yukseklik(g[0], g[1]) * 0.8) }));
    goller.forEach(({ g, h }) => {
      for (let j = 0; j < NY; j++) { if (Math.abs(EY[j] - g[1]) > g[2] * 2 + 3) continue; for (let i = 0; i < NX; i++) { const s = j * NX + i, u = golIci(g, EX[i], EY[j]); if (u < 2.2 && kiyi[s] > 0.9 && !merkezde(EX[i], EY[j])) kot[s] = h - 0.25 + (Math.max(h, kot[s]) - h + 0.25) * gecis(1.15, 2.2, u); } }
    });

    // ---------- Arazi ağı ----------
    const nK = [], nN = [], nD = [], no = new Int32Array(NX * NY).fill(-1);
    const doku = (x, y, tur) => dokular[tur][sira(EY, y) * NX + sira(EX, x)];
    function kose(i, j) {
      const s = j * NX + i;
      if (no[s] >= 0) return no[s];
      const x = EX[i], y = EY[j], a = s - (i > 0 ? 1 : 0), b = s + (i < NX - 1 ? 1 : 0), c = s - (j > 0 ? NX : 0), d = s + (j < NY - 1 ? NX : 0);
      const nx = (kot[a] - kot[b]) / (2 * ADIM), ny = (kot[c] - kot[d]) / (2 * ADIM), L = Math.hypot(nx, ny, 1);
      nK.push(x, kot[s], -y);
      nN.push(nx / L, 1 / L, -ny / L);
      // Merkezin kenarında yalnız kır sürer: iki yandaki tarlalar birbirine uymaz
      const kent = dokular.kent[s], k = (1 - kent) * gecis(1, 9, Math.max(KX0 - x, x - KX1, KY0 - y, y - KY1));
      nD.push(dokular.ova[s] * k, dokular.bag[s] * k, dokular.zeytin[s] * k, kent, Math.min(20, kiyi[s]));
      return (no[s] = nK.length / 3 - 1);
    }
    for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) {
      const ox = (EX[i] + EX[i + 1]) / 2, oy = (EY[j] + EY[j + 1]) / 2;
      if (Math.min(ox - KX0, KX1 - ox, oy - KY0, KY1 - oy) > ADIM) continue;
      const s = j * NX + i;
      if (Math.max(kiyi[s], kiyi[s + 1], kiyi[s + NX], kiyi[s + NX + 1]) < -0.2) continue; // açık deniz
      const a = kose(i, j), b = kose(i + 1, j), c = kose(i + 1, j + 1), d = kose(i, j + 1);
      bolge(EX[i], EY[j]).dizin.push(a, b, c, a, c, d);
    }
    const araziMat = IZ.golgeleyici({}, {
      ad: 'dis', degisken: { zIsikD: isikDeg }, kose: 'attribute vec4 dokuA; attribute float kiyiA; varying vec4 vDok; varying float vKiyi;', koseIs: 'vDok = dokuA; vKiyi = kiyiA;',
      parca: `
        uniform float zIsikD; varying vec4 vDok; varying float vKiyi;
        vec3 zParsel(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 t = vec2(0.);
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 k = i + g;
            vec2 r = g + .15 + .7 * vec2(zKarma(k), zKarma(k + 41.)) - f; float d = max(abs(r.x) * 1.1, abs(r.y)) + .25 * (abs(r.x) + abs(r.y));
            if (d < a) { b = a; a = d; t = k; } else if (d < b) b = d; }
          return vec3(b - a, zKarma(t + 3.), zKarma(t + 77.)); }`,
      renk: `
        vec2 p = zKon.xz; float piksel = max(fwidth(p.x), fwidth(p.y)), yakin = 1. - smoothstep(.05, .3, piksel), uzak = smoothstep(.15, .7, piksel);
        float iri = zFbm(p * .11), orta = zFbm(p * .47 + 11.), ince = zGur(p * 5.3), kum = zKarma(floor(p * 14.)), yuksek = max(0., zKon.y), egim = 1. - normalize(zNor).y;
        // Kır: js/zemin.js ile aynı, merkezin kenarında dikiş görünmesin
        vec3 r = mix(zRenk(172., 158., 108.), zRenk(124., 138., 80.), smoothstep(.34, .62, iri));
        r = mix(r, zRenk(88., 106., 62.), smoothstep(.52, .72, orta) * .75);
        r = mix(r, zRenk(186., 156., 112.), smoothstep(.6, .74, zFbm(p * .23 + 57.)) * .7);
        r *= .9 + .2 * mix(.5, ince, yakin) + .08 * (mix(.5, kum, yakin) - .5);
        r = mix(r, r * zRenk(214., 208., 174.) / vec3(.66, .62, .5), .25);
        // Makilik ve çam ormanı: yükseldikçe koyulaşır, doruklarda kaya ve otlak
        float orman = smoothstep(.34, .54, zFbm(p * .19 + 23.) * .6 + orta * .3 + .12 * smoothstep(1., 7., yuksek)) * smoothstep(.5, 3., yuksek);
        r = mix(r, mix(zRenk(70., 88., 52.), zRenk(98., 112., 66.), ince * .6 + orta * .4), orman * .85);
        vec3 kaya = mix(zRenk(112., 106., 88.), zRenk(168., 158., 136.), zFbm(p * 1.1 + zKon.y * .4));
        r = mix(r, kaya, clamp(smoothstep(.36, .60, egim + (orta - .5) * .45) * .6 + smoothstep(12., 19., yuksek + (orta - .5) * 9.) * .55, 0., .8));
        float duz = 1. - smoothstep(.02, .10, egim);
        // Ova: parsel parsel tarlalar
        if (vDok.x > .02) {
          vec3 ps = zParsel(p * .15 + (orta - .5) * .12); float a = ps.y * 3.14, sira = dot(p, vec2(cos(a), sin(a))) * (5. + 4. * ps.z);
          vec3 ek = ps.y < .22 ? zRenk(190., 170., 114.) : ps.y < .44 ? zRenk(112., 130., 70.) : ps.y < .6 ? zRenk(152., 126., 96.) : ps.y < .8 ? zRenk(92., 114., 62.) : zRenk(166., 160., 108.);
          ek *= .88 + .2 * iri + .14 * (.5 + .5 * sin(sira * 1.3)) * (1. - smoothstep(.6, 2., piksel * 11.)); ek = mix(ek, zRenk(80., 94., 58.), 1. - smoothstep(.02, .06, ps.x));
          r = mix(r, ek, smoothstep(.3, .55, vDok.x + (iri - .5) * .5) * duz);
        }
        // Bağ: çubuk sıraları
        if (vDok.y > .02) {
          vec3 ps = zParsel(p * .26 + 9.); float a = ps.y * 3.14, s = dot(p, vec2(cos(a), sin(a))) / .42, w = piksel / .42, c = mix(1. - smoothstep(.18 - w, .24 + w, abs(fract(s) - .5)), .42, smoothstep(.3, .8, w));
          vec3 ek = mix(zRenk(178., 146., 108.) * (.9 + .2 * ince), zRenk(92., 112., 54.) * (.85 + .3 * ps.z), c); ek = mix(ek, zRenk(120., 122., 76.), 1. - smoothstep(.02, .07, ps.x));
          r = mix(r, ek, smoothstep(.3, .5, vDok.y + (iri - .5) * .5) * duz);
        }
        // Zeytinlik: sıralı ağaç tepeleri (yakındaki gerçek ağaçların arasını doldurur)
        if (vDok.z > .02) {
          vec2 q = mat2(.94, .34, -.34, .94) * p / .95, f = fract(q) - .5 - (vec2(zKarma(floor(q)), zKarma(floor(q) + 9.)) - .5) * .3; float w = piksel / .95;
          float t = mix(1. - smoothstep(.24 - w * .5, .32 + w * .5, length(f)), .27, smoothstep(.4, .9, w)) * step(.2, zKarma(floor(q) + 31.));
          vec3 ek = mix(mix(zRenk(176., 152., 114.), zRenk(150., 144., 96.), orta), zRenk(104., 114., 78.) * (.8 + .5 * smoothstep(-.2, .3, f.x - f.y)), t);
          r = mix(r, ek, smoothstep(.28, .5, vDok.z + (iri - .5) * .7) * (1. - smoothstep(.10, .22, egim)));
        }
        // Yerleşim: sokak ve avlu tonu
        r = mix(r, mix(zRenk(188., 178., 158.), zRenk(150., 142., 112.), smoothstep(.45, .6, orta)) * (.9 + .16 * ince), smoothstep(.2, .7, vDok.w + (orta - .5) * .5));
        // Kumsal ve kayalık kıyı
        float sahil = vKiyi + (orta - .5) * 1.1; vec3 kumR = mix(zRenk(172., 150., 112.), zRenk(226., 208., 166.), smoothstep(.1, .8, sahil)) * (.93 + .14 * mix(.5, kum, yakin));
        r = mix(r, mix(kumR, zRenk(156., 146., 126.), step(.52, zGur(p * .35 + 3.)) * .7), 1. - smoothstep(.8, 1.7, sahil));
        diffuseColor.rgb = r;
        zIsil = vec3(1., .62, .3) * zIsikD * vDok.w * .05;`
    });
    const kP = new THREE.Float32BufferAttribute(nK, 3), kN = new THREE.Float32BufferAttribute(nN, 3);
    const dA = new Float32Array((nD.length / 5) * 4), dK = new Float32Array(nD.length / 5);
    for (let i = 0; i < dK.length; i++) { for (let k = 0; k < 4; k++) dA[i * 4 + k] = nD[i * 5 + k]; dK[i] = nD[i * 5 + 4]; }
    const kA = new THREE.BufferAttribute(dA, 4), kK = new THREE.BufferAttribute(dK, 1);

    // ---------- Yerleşimler: sokak düzeninde sıralanmış evler ----------
    const SIVA = { beyaz: ['#f2efe6', '#ece7da', '#f5f2ea', '#e4ded0'], tas: ['#cdbb98', '#d8c8a6', '#c2ae8c', '#dccfb4'], kiremit: ['#e2d3b6', '#d9c3a0', '#e8dfcc', '#cfb18c'], apartman: ['#ded5c2', '#d2c4ac', '#e6e0d2', '#c8bba6'] };
    const doluluk = new Map(), camiler = [];
    const bos = (x, y, r) => { const a = Math.floor(x / 2), b = Math.floor(y / 2); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const h = doluluk.get(i * 4096 + j); if (h && h.some((q) => Math.hypot(q[0] - x, q[1] - y) < r)) return false; } return true; };
    V.yerlesim.forEach(([, mx, my, tur, n], y) => {
      const a = karma(y, 3) * 1.5, c = Math.cos(a), s = Math.sin(a), adaylar = [];
      for (let i = -11; i <= 11; i++) for (let j = -9; j <= 9; j++) {
        // Her ikinci sıra sokağa, her beşinci sütun ara sokağa bakar
        const u = i * 1.62 + Math.floor(i / 5) * 0.6 + (karma(i + y * 40, j) - 0.5) * 0.25, v = j * 1.72 + Math.floor(j / 2) * 0.75 + (karma(j + y * 40, i + 9) - 0.5) * 0.2;
        adaylar.push([mx + u * c - v * s, my + u * s + v * c, Math.hypot(u, v) * (0.85 + karma(i, j + y * 7) * 0.4), i, j]);
      }
      adaylar.sort((p, q) => p[2] - q[2]);
      let konan = 0;
      for (const [x, yy, , i, j] of adaylar) {
        if (konan >= n) break;
        if (kiyiUzakligi(x, yy) < 1.5 || (merkezde(x, yy) && !B.karada(x, yy, 1)) || yapilar.some((p) => Math.hypot(p[0] - x, p[1] - yy) < p[2]) || yolYakin(x, yy, 1.35) || !bos(x, yy, 1.35)) continue;
        if (merkezde(x, yy) && (B.caddeyeUzaklik(x, yy) < 1.1 || B.yasaklar.some((q) => Math.hypot(q.x - x, q.y - yy) < q.r + 0.8))) continue;
        const k = Math.floor(x / 2) * 4096 + Math.floor(yy / 2);
        if (!doluluk.has(k)) doluluk.set(k, []);
        doluluk.get(k).push([x, yy]);
        if (konan === 5 && tur !== 'beyaz') { camiler.push([x, yy, a]); konan++; continue; }
        const r = karma(i + y * 31, j * 7 + 1), apart = tur === 'apartman' && r < 0.45;
        bolge(x, yy).evler.push({ x, y: yy, a: a + (r < 0.5 ? 0 : Math.PI / 2), w: 1.05 + karma(i, y + 5) * 0.35, d: 0.95 + karma(j, y + 8) * 0.3, h: apart ? 1.5 + r * 2 : r < 0.6 ? 1.05 : 0.68,
          cati: tur === 'beyaz' ? (r < 0.75 ? 0 : 1) : apart ? (r < 0.25 ? 0 : 1) : 1, renk: SIVA[tur][Math.floor(karma(i * 5, j + y) * 4)], tohum: karma(x * 10, yy * 10) });
        konan++;
      }
    });
    // Ev: taban + çatı tek ağ; çatının biçimi örneğin `ev` özniteliğiyle seçilir (0 düz dam, 1 beşik çatı)
    const evGeo = (function () {
      const p = [], q = [];
      const dort = (a, b, c, d, k) => { p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) q.push(k); };
      const uc = (a, b, c, k) => { p.push(...a, ...b, ...c); q.push(k, k, k); };
      const e = 0.5, f = 0.56;
      dort([-e, 0, e], [e, 0, e], [e, 1, e], [-e, 1, e], 0); dort([e, 0, -e], [-e, 0, -e], [-e, 1, -e], [e, 1, -e], 0);
      dort([e, 0, e], [e, 0, -e], [e, 1, -e], [e, 1, e], 0); dort([-e, 0, -e], [-e, 0, e], [-e, 1, e], [-e, 1, -e], 0);
      dort([-f, 1, f], [f, 1, f], [f, 1.5, 0], [-f, 1.5, 0], 1); dort([f, 1, -f], [-f, 1, -f], [-f, 1.5, 0], [f, 1.5, 0], 1);
      uc([f, 1, f], [f, 1, -f], [f, 1.5, 0], 2); uc([-f, 1, -f], [-f, 1, f], [-f, 1.5, 0], 2);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('parca', new THREE.Float32BufferAttribute(q, 1));
      g.computeVertexNormals();
      return g;
    })();
    const evMat = new THREE.MeshStandardMaterial({ roughness: 0.92 });
    evMat.onBeforeCompile = (s) => {
      s.uniforms.zIsikD = isikDeg;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float parca; attribute vec2 ev; varying vec3 eKon; varying vec3 eNor; varying vec3 eOlc; flat varying vec3 eBil;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          eOlc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          if (parca > .5) { transformed.y = 1. + (position.y - 1.) * 2. * mix(.09, .42, ev.x) / eOlc.y; if (ev.x < .5) transformed.z = position.z * (position.y > 1.2 ? 1. : .9); }
          eKon = transformed * eOlc; eNor = normal; eBil = vec3(parca, ev);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float zIsikD; varying vec3 eKon; varying vec3 eNor; varying vec3 eOlc; flat varying vec3 eBil; float eK(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + eBil.z * 40.) * 43758.5453); }')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 eIsil = vec3(0.); float ePx = max(fwidth(eKon.x) + fwidth(eKon.z), fwidth(eKon.y));
          if (eBil.x > .5 && eBil.x < 1.5) {
            vec3 kir = mix(pow(vec3(.60, .37, .27), vec3(2.2)), pow(vec3(.70, .52, .40), vec3(2.2)), eBil.z);
            float oluk = mix(.5 + .5 * sin(eKon.x * 52.), .5, smoothstep(.02, .07, ePx));
            diffuseColor.rgb = eBil.y > .5 ? kir * (.78 + .34 * oluk) : diffuseColor.rgb * .9;
          } else {
            bool yanX = abs(eNor.x) > .5; float u = yanX ? eKon.z : eKon.x, W = yanX ? eOlc.z : eOlc.x, n = max(2., floor(W / .46)), cw = W / n, uu = u + W * .5, i = floor(uu / cw), x = (fract(uu / cw) - .5) * cw, f = floor(eKon.y / .36), y = eKon.y - f * .36;
            diffuseColor.rgb *= 1. - .22 * (1. - smoothstep(0., .22, eKon.y));
            float kapi = step(.5, eNor.z) * step(f, .5) * step(abs(i - floor(n * .5)), .5);
            vec2 q = vec2(abs(x) - mix(.075, .085, kapi), kapi > .5 ? y - .27 : abs(y - .19) - .09);
            float ac = (1. - smoothstep(-ePx, ePx, max(q.x, q.y))) * step(eKon.y, eOlc.y - .06) * step(eBil.x, .5); ac *= 1. - .55 * smoothstep(.06, .2, ePx);
            float h = eK(vec2(i, f) + eNor.xz * 7.); vec3 cam = mix(vec3(.05, .07, .09), vec3(.16, .2, .22), h);
            diffuseColor.rgb = mix(diffuseColor.rgb, kapi > .5 ? vec3(.12, .10, .09) + vec3(0., .05, .14) * step(.5, eBil.z) : cam, ac);
            eIsil = vec3(1., .66, .32) * ac * (1. - kapi) * step(.42, h) * zIsikD * (.5 + h);
          }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += eIsil;');
    };
    evMat.customProgramCacheKey = () => 'dis-ev';

    // ---------- Ağaçlar: zeytin, çam, selvi; bölgeye ilk yaklaşıldığında dikilir, yalnız yakındayken çizilir ----------
    function agacDik(bi, bj) {
      const l = [];
      for (let j = Math.floor((bj * BOLGE) / 2.1); j < ((bj + 1) * BOLGE) / 2.1; j++) for (let i = Math.floor((bi * BOLGE) / 2.1); i < ((bi + 1) * BOLGE) / 2.1; i++) {
        const x = DX0 + (i + karma(i, j)) * 2.1, y = DY0 + (j + karma(j, i + 77)) * 2.1;
        if (merkezde(x, y) || x > DX1 || y > DY1 || kiyiUzakligi(x, y) < 2) continue;
        const h = yukseklik(x, y), o = gurultu(x * 0.12 + 7, y * 0.12), r = karma(i * 3, j * 5);
        const tur = doku(x, y, 'zeytin') > 0.4 ? 'zeytin' : doku(x, y, 'ova') > 0.3 || doku(x, y, 'bag') > 0.3 ? (r < 0.04 ? 'selvi' : null) : h > 1.2 && o > 0.42 && h < 13 ? 'cam' : r < 0.10 ? (r < 0.03 ? 'selvi' : 'zeytin') : null;
        if (!tur || yolYakin(x, y, 1.1) || !bos(x, y, 1.1) || yapilar.some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2]) || goller.some(({ g }) => golIci(g, x, y) < 1.25)) continue;
        l.push({ x, y, h, tur, r });
      }
      return l;
    }
    const agacGeo = new THREE.IcosahedronGeometry(0.5, 1).translate(0, 0.5, 0);
    (function () { const p = agacGeo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.86 + karma(Math.round(p.getX(i) * 40), Math.round(p.getZ(i) * 40 + p.getY(i) * 90)) * 0.26; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); } agacGeo.computeVertexNormals(); })();
    const agacMat = IZ.mat('#ffffff', { doku: 'yaprak', puruz: 1 });
    const AGAC = { zeytin: [0.85, 0.75, ['#7d8a62', '#8a9470', '#6f7d58']], cam: [0.95, 1.35, ['#4d6440', '#587048', '#435a3a']], selvi: [0.4, 1.9, ['#3d5438', '#46603f', '#3a4f36']] };

    // ---------- Bölge ağları ----------
    const kukla = new THREE.Object3D(), renk = new THREE.Color(), agacAglari = [];
    bolgeler.forEach((b, k) => {
      if (b.dizin.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', kP); g.setAttribute('normal', kN); g.setAttribute('dokuA', kA); g.setAttribute('kiyiA', kK);
        g.setIndex(b.dizin);
        // Köşeler bölgeler arasında ortaktır: sınır küresi yalnız bu bölgenin üçgenlerinden
        const kutu = new THREE.Box3(), v = new THREE.Vector3();
        b.dizin.forEach((i) => kutu.expandByPoint(v.fromArray(nK, i * 3)));
        g.boundingBox = kutu; b.kure = g.boundingSphere = kutu.getBoundingSphere(new THREE.Sphere());
        const m = new THREE.Mesh(g, araziMat);
        m.receiveShadow = true;
        m.renderOrder = 1;
        m.userData.her = true; // userData.her: 1905 görünümünde de çizilir (js/zaman.js)
        scene.add(m);
      }
      if (b.evler.length) {
        const g = evGeo.clone(), ev = new Float32Array(b.evler.length * 2), m = new THREE.InstancedMesh(g, evMat, b.evler.length);
        b.evler.forEach((e, i) => {
          kukla.position.copy(D(e.x, e.y, yukseklik(e.x, e.y) - 0.04)); kukla.rotation.set(0, e.a, 0); kukla.scale.set(e.w, e.h, e.d); kukla.updateMatrix();
          m.setMatrixAt(i, kukla.matrix); m.setColorAt(i, renk.set(e.renk)); ev[i * 2] = e.cati; ev[i * 2 + 1] = e.tohum;
        });
        g.setAttribute('ev', new THREE.InstancedBufferAttribute(ev, 2));
        m.castShadow = m.receiveShadow = true;
        m.computeBoundingSphere();
        scene.add(m);
      }
      agacAglari.push({ kure: b.kure, no: k.split(',').map(Number), ag: null });
    });

    const orman = new THREE.Group();
    orman.userData.her = true;
    scene.add(orman);
    function agacKur(a) {
      const l = agacDik(...a.no), m = (a.ag = new THREE.InstancedMesh(agacGeo, agacMat, Math.max(1, l.length)));
      m.count = l.length;
      l.forEach((e, i) => {
        const [w, h, r] = AGAC[e.tur], k = 0.75 + e.r * 0.5;
        kukla.position.copy(D(e.x, e.y, e.h - 0.06)); kukla.rotation.set(0, e.r * 40, 0); kukla.scale.set(w * k, h * k, w * k); kukla.updateMatrix();
        m.setMatrixAt(i, kukla.matrix); m.setColorAt(i, renk.set(r[Math.floor(e.r * 977) % 3]));
      });
      m.castShadow = true;
      m.boundingSphere = a.kure;
      orman.add(m);
    }

    // Kasaba camileri: kubbe ve minare, hepsi tek çizim
    const cami = new THREE.Group();
    camiler.forEach(([x, y, a]) => {
      const g = new THREE.Group();
      g.add(IZ.kutu(1.25, 0.85, 1.25, '#e4dac4', { doku: 'tas' }), IZ.koy(IZ.kure(0.56, '#8f979b', { doku: 'kursun' }, true), 0, 0.85, 0));
      g.add(IZ.koy(IZ.silindir(0.1, 0.12, 2.3, 8, '#ece5d4', { doku: 'tas' }), 0.75, 0, 0.5), IZ.koy(IZ.silindir(0.17, 0.12, 0.12, 8, '#ece5d4', { doku: 'tas' }), 0.75, 1.75, 0.5), IZ.koy(IZ.koni(0.12, 0.5, 8, '#8f979b', { doku: 'kursun' }), 0.75, 2.3, 0.5));
      cami.add(IZ.koy(g, x, yukseklik(x, y), -y, a));
    });
    IZ.birlestir(cami);
    cami.userData.her = true;
    scene.add(cami);

    // ---------- Yollar ----------
    const yol = { konum: [], normal: [], bil: [], dizin: [] };
    Object.keys(V.yollar).forEach((sinif) => V.yollar[sinif].forEach((z) => {
      const g = sinif === 'otoyol' ? 0.62 : 0.42, n = [];
      let s = 0;
      z.forEach((p, i) => {
        if (!i) { n.push([p[0], p[1], 0]); return; }
        const a = z[i - 1], L = Math.hypot(p[0] - a[0], p[1] - a[1]), k = Math.max(1, Math.ceil(L / 0.9));
        for (let t = 1; t <= k; t++) n.push([a[0] + ((p[0] - a[0]) * t) / k, a[1] + ((p[1] - a[1]) * t) / k, s + (L * t) / k]);
        s += L;
      });
      let onceki = -1;
      n.forEach((p, i) => {
        // Merkez haritadaki uçta iç yolla birleşir; kısa bindirme dışında içeride çizilmez
        if (merkezde(p[0], p[1]) && B.caddeyeUzaklik(p[0], p[1]) < 0.1 && i > 3) { onceki = -1; return; }
        const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, no0 = yol.konum.length / 3;
        [-g, 0, g].forEach((o) => { const x = p[0] + nx * o, y = p[1] + ny * o; yol.konum.push(x, Math.max(yukseklik(x, y), yukseklik(p[0], p[1]) - 0.05, -0.1) + 0.085, -y); yol.normal.push(0, 1, 0); yol.bil.push(o, p[2], g); });
        if (onceki >= 0) for (let k = 0; k < 2; k++) yol.dizin.push(onceki + k + 1, onceki + k, no0 + k, onceki + k + 1, no0 + k, no0 + k + 1);
        onceki = no0;
      });
    }));
    const yolGeo = new THREE.BufferGeometry();
    yolGeo.setAttribute('position', new THREE.Float32BufferAttribute(yol.konum, 3));
    yolGeo.setAttribute('normal', new THREE.Float32BufferAttribute(yol.normal, 3));
    yolGeo.setAttribute('bil', new THREE.Float32BufferAttribute(yol.bil, 3));
    yolGeo.setIndex(yol.dizin);
    const yolAg = new THREE.Mesh(yolGeo, IZ.golgeleyici({ polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }, {
      ad: 'dis-yol', kose: 'attribute vec3 bil; varying vec3 vBil;', koseIs: 'vBil = bil;', parca: 'varying vec3 vBil;',
      renk: `
        float a = abs(vBil.x), f = fwidth(vBil.x) + 1e-4, oto = step(.5, vBil.z), fs = fwidth(vBil.y); vec3 r = mix(zRenk(136., 134., 130.), zRenk(106., 109., 114.), oto) * (.9 + .2 * zFbm(zKon.xz * .6));
        float kes = mix(step(.5, fract(vBil.y / .9)), .5, smoothstep(.2, .6, fs)), orta = (1. - smoothstep(.02, .02 + f, a)) * min(1., .05 / f) * mix(kes, 1., oto), yan = (1. - smoothstep(.02, .02 + f, abs(a - vBil.z + .09))) * min(1., .05 / f) * oto;
        r = mix(r, zRenk(236., 230., 212.), .8 * max(orta, yan)); r = mix(zRenk(172., 158., 126.), r, 1. - smoothstep(vBil.z - .04 - f, vBil.z - .03, a));
        diffuseColor.rgb = r;`
    }));
    yolAg.receiveShadow = true;
    yolAg.renderOrder = 1;
    scene.add(yolAg);

    // ---------- Göller ----------
    const golSekil = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), golMat = new THREE.MeshStandardMaterial({ color: '#3f6f7c', roughness: 0.12, metalness: 0.1 });
    const golAg = new THREE.InstancedMesh(golSekil, golMat, goller.length);
    goller.forEach(({ g, h }, i) => { kukla.position.copy(D(g[0], g[1], h + 0.02)); kukla.rotation.set(0, g[4] * Math.PI / 180, 0); kukla.scale.set(g[2] * 1.3, 1, g[3] * 1.3); kukla.updateMatrix(); golAg.setMatrixAt(i, kukla.matrix); });
    golAg.computeBoundingSphere();
    golAg.userData.her = true;
    scene.add(golAg);

    // ---------- İl sınırı: araziyi izleyen ince şerit, yalnız uzaktan ----------
    const sK = [], sD = [];
    V.sinir.forEach((z) => {
      const n = [];
      z.forEach((p, i) => { if (!i) { n.push(p); return; } const a = z[i - 1], k = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / 1.2)); for (let t = 1; t <= k; t++) n.push([a[0] + ((p[0] - a[0]) * t) / k, a[1] + ((p[1] - a[1]) * t) / k]); });
      n.forEach((p, i) => {
        const a = n[Math.max(0, i - 1)], b = n[Math.min(n.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, s = sK.length / 3;
        [-0.24, 0.24].forEach((o) => { const x = p[0] + nx * o, y = p[1] + ny * o; sK.push(x, yukseklik(x, y) + 0.3, -y); });
        if (i) sD.push(s - 1, s - 2, s, s - 1, s, s + 1);
      });
    });
    const sinirGeo = new THREE.BufferGeometry();
    sinirGeo.setAttribute('position', new THREE.Float32BufferAttribute(sK, 3));
    sinirGeo.setIndex(sD);
    const sinirMat = new THREE.MeshBasicMaterial({ color: '#8c3b27', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    const sinir = new THREE.Mesh(sinirGeo, sinirMat);
    sinir.renderOrder = 12;
    sinir.visible = false;
    scene.add(sinir);

    return {
      yukseklik,
      guncelle: function (dt, t, isik) {
        isikDeg.value = isik;
        const k = 0.8 * gecis(90, 170, camera.position.y);
        sinir.visible = k > 0.01;
        sinirMat.opacity = k;
        sinirMat.color.set(isik > 0.5 ? '#d98a5f' : '#8c3b27');
        let kurulan = false;
        agacAglari.forEach((a) => {
          if (!a.kure) return;
          const u = camera.position.distanceTo(a.kure.center) - a.kure.radius, yakin = u < (a.ag && a.ag.visible ? 46 : 40);
          if (a.ag) a.ag.visible = yakin;
          else if (yakin && !kurulan) { kurulan = true; agacKur(a); } // karede en çok bir bölge
        });
      }
    };
  };
})();
