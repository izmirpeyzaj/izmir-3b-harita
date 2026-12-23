// Modelleme yardımcıları ve ortak malzeme. Tüm parçaların orijini taban merkezindedir.
(function () {
  const THREE = window.THREE;
  const IZ = (window.IZ = window.IZ || {});
  const onbellek = {};

  // Gece modunda parlayan malzemeler (pencereler, saat kadranı vb.)
  IZ.isikliMalzemeler = [];

  // ---------- Yordamsal dokular ----------
  // Bütün desenler açılışta tek bir doku dizisine çizilir: mip düzeyleri sayesinde uzakta yumuşayıp kaybolur, titremez.
  // Katman pikseli: RG = yüzey eğimi (normal), B = renk çarpanı (0,5 = 1), A = pürüz farkı (0,5 = 0).
  // [ad, karonun modeldeki boyu (birim; desenler gerçek ölçüye yakın), leke gücü, varsayılan pürüz, varsayılan metal]
  const DOKULAR = [
    ['duz', 1, 0, 0.9, 0], ['siva', 3, 0.2, 0.92, 0], ['tas', 1.2, 0.26, 0.88, 0], ['moloz', 1.3, 0.24, 0.92, 0],
    ['tugla', 0.8, 0.2, 0.9, 0], ['kiremit', 1, 0.3, 0.82, 0], ['mermer', 3, 0.1, 0.45, 0], ['ahsap', 0.9, 0.18, 0.75, 0],
    ['beton', 3, 0.26, 0.9, 0], ['metal', 2, 0.1, 0.42, 0.35], ['cam', 3, 0.12, 0.14, 0.1], ['kursun', 1, 0.24, 0.52, 0.25],
    ['cim', 2.5, 0.34, 0.96, 0], ['yaprak', 1, 0.2, 0.88, 0], ['asfalt', 2, 0.22, 0.94, 0], ['parke', 0.8, 0.2, 0.9, 0], ['kabuk', 0.6, 0.2, 0.95, 0]
  ];
  const DOKU_NO = {};
  DOKULAR.forEach((d, i) => { DOKU_NO[d[0]] = i; });
  const LEKE = DOKULAR.length; // son katman: geniş aralıklı leke gürültüsü

  function dokuDizisi() {
    // Küçük ekranda yarı çözünürlük: hazırlık süresi ve bellek dörtte bire iner
    const N = Math.min(window.innerWidth, window.innerHeight) < 600 ? 128 : 256, veri = new Uint8Array(N * N * 4 * (LEKE + 1));
    let tohum = 7;
    const rnd = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
    const adim = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const kalan = (a, n) => ((a % n) + n) % n;
    // Karo kenarında kesintisiz değer gürültüsü (px, py: karo başına hücre sayısı)
    function gurultu(px, py) {
      const k = new Float32Array(px * py).map(rnd);
      return (u, v) => {
        const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y);
        let a = x - i, b = y - j;
        a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const i0 = kalan(i, px), i1 = (i0 + 1) % px, j0 = kalan(j, py) * px, j1 = (kalan(j, py) + 1) % py * px;
        return (k[j0 + i0] * (1 - a) + k[j0 + i1] * a) * (1 - b) + (k[j1 + i0] * (1 - a) + k[j1 + i1] * a) * b;
      };
    }
    function katmanli(p) {
      const a = gurultu(p, p), b = gurultu(p * 2, p * 2), c = gurultu(p * 4, p * 4);
      return (u, v) => a(u, v) * 0.55 + b(u, v) * 0.3 + c(u, v) * 0.15;
    }
    // Düzensiz hücreler: [en yakın uzaklık, ikinciyle farkı, hücrenin rastgele değeri]
    function hucreler(px, py) {
      const k = new Float32Array(px * py * 3).map(rnd);
      return (u, v) => {
        const x = u * px, y = v * py, i = Math.floor(x), j = Math.floor(y);
        let d1 = 9, d2 = 9, r = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
          const n = (kalan(j + b, py) * px + kalan(i + a, px)) * 3;
          const d = Math.hypot(i + a + 0.12 + k[n] * 0.76 - x, j + b + 0.12 + k[n + 1] * 0.76 - y);
          if (d < d1) { d2 = d1; d1 = d; r = k[n + 2]; } else if (d < d2) d2 = d;
        }
        return [d1, d2 - d1, r];
      };
    }
    // Katmanların ortak kullandığı gürültüler piksel başına bir kez hesaplanır
    let U = 0, V = 0, SIRA = 0;
    function sakla(f) {
      const s = new Float32Array(N * N).fill(-1);
      return (u, v) => {
        if (u !== U || v !== V) return f(u, v);
        if (s[SIRA] < 0) s[SIRA] = f(u, v);
        return s[SIRA];
      };
    }
    const ince = sakla(gurultu(120, 120)), orta = sakla(gurultu(48, 48)), genis = sakla(katmanli(5)), rasgele = new Float32Array(4096).map(rnd);
    const sec = (a, b) => rasgele[(kalan(a, 64) * 64 + kalan(b, 64)) | 0];
    // Şaşırtmalı sıralar halinde bloklar: [derze uzaklık (birim), blok rengi 0-1]
    function orgu(u, v, boy, sutun, sira, oynak) {
      const y = v * sira, j = Math.floor(y), kay = (j % 2) * 0.5 + (oynak ? sec(j, 9) * 0.3 : 0), x = u * sutun + kay, i = Math.floor(x);
      const a = x - i, sol = oynak ? (sec(kalan(i, sutun), j + 20) - 0.5) * oynak : 0, sag = oynak ? (sec(kalan(i + 1, sutun), j + 20) - 0.5) * oynak : 0;
      const w = boy / sutun, h = boy / sira;
      const icerde = a >= sol && a <= 1 + sag;
      const dx = icerde ? Math.min(a - sol, 1 + sag - a) * w : (a < sol ? sol - a : a - 1 - sag) * w;
      const no = icerde ? i : a < sol ? i - 1 : i + 1;
      return [Math.min(dx, Math.min(y - j, 1 - y + j) * h), sec(kalan(no, sutun) + 7, j + 31)];
    }
    const catlakH = hucreler(4, 4), molozH = hucreler(7, 9), yaprakH = hucreler(18, 18), obekH = hucreler(5, 5), kabukH = hucreler(9, 4), cimH = hucreler(34, 34), cakil = hucreler(56, 56);
    const damarA = katmanli(3), damarB = katmanli(4), lif = gurultu(6, 110), lif2 = gurultu(3, 40), firca = gurultu(110, 4);
    // Her çizici [yükseklik (birim), renk çarpanı, pürüz farkı] döndürür
    const CIZ = {
      duz: () => [0, 1, 0],
      // Sıva: mala dalgası, kılcal çatlaklar, yer yer dökülmüş boya
      siva(u, v) {
        const c = catlakH(u + genis(u, v) * 0.12, v + genis(v, u) * 0.12), cat = c[2] > 0.55 ? 1 - adim(0.004, 0.022, c[1]) : 0;
        const dok = adim(0.66, 0.7, genis(u + 0.31, v + 0.17));
        return [orta(u, v) * 0.0022 + ince(u, v) * 0.0014 - cat * 0.004 - dok * 0.004, (0.95 + genis(u, v) * 0.1) * (1 - cat * 0.28) * (1 - dok * 0.12), dok * 0.05];
      },
      // Kesme taş: blok başına açıklık (B) ve sıcaklık (A) farkı, aşınmış kenar, gözenek
      tas(u, v) {
        const [d, r] = orgu(u, v, 2, 4, 8, 0.5), e = orta(u, v) * 0.012, ic = adim(0.004, 0.026, d + e - 0.006), r2 = (r * 7.31) % 1;
        const goz = adim(0.72, 0.9, ince(u, v)) * ic;
        return [ic * 0.013 + orta(u, v) * 0.004 + ince(u, v) * 0.0015 - goz * 0.004, (0.58 + 0.42 * ic) * (0.8 + r * 0.36) * (0.93 + orta(u, v) * 0.14) * (1 - goz * 0.16), (r2 - 0.5) * 0.34];
      },
      moloz(u, v) {
        const [d1, f, r] = molozH(u, v), ic = adim(0.03, 0.24, f);
        return [ic * 0.03 - d1 * 0.02 + ince(u, v) * 0.005, (0.52 + 0.48 * ic) * (0.76 + r * 0.44) * (0.92 + orta(u, v) * 0.16), (((r * 9.7) % 1) - 0.5) * 0.3];
      },
      tugla(u, v) {
        const [d, r] = orgu(u, v, 1.28, 6, 16, 0), ic = adim(0.003, 0.011, d);
        return [ic * 0.006 + ince(u, v) * 0.002, ic * (0.72 + r * 0.46) * (0.92 + orta(u, v) * 0.16) + (1 - ic) * 1.2, ic * (((r * 5.3) % 1) - 0.5) * 0.3];
      },
      kiremit(u, v) {
        const x = u * 8, y = v * 5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
        const sirt = Math.sqrt(Math.sin(Math.PI * a)), r = sec(i + 3, j + 12);
        const golge = adim(1, 0.82, b); // üst sıranın dudağının altı
        return [sirt * 0.06 + (1 - b) * 0.03, (0.42 + 0.64 * sirt) * (0.42 + 0.58 * golge) * (0.76 + r * 0.42) * (0.88 + orta(u, v) * 0.2) * (r > 0.93 ? 0.7 : 1), (((r * 8.9) % 1) - 0.5) * 0.34];
      },
      mermer(u, v) {
        const e = damarA(u, v), n = damarB(u + e * 0.35, v + damarA(v, u) * 0.35);
        const damar = Math.pow(1 - Math.abs(2 * n - 1), 14), d = Math.min(Math.abs(kalan(u * 3 + 0.5, 1) - 0.5), Math.abs(kalan(v * 3 + 0.5, 1) - 0.5));
        const derz = adim(0.004, 0.012, d);
        return [derz * 0.004, (1.03 - damar * 0.24) * (0.97 + e * 0.06) * (0.78 + 0.22 * derz), damar * 0.1];
      },
      ahsap(u, v) {
        const y = v * 8, j = Math.floor(y), a = y - j, x = u * 2 + sec(j, 3), d = Math.min(Math.min(a, 1 - a) * 0.2, Math.abs(kalan(x + 0.5, 1) - 0.5) * 0.8);
        const ic = adim(0.002, 0.014, d), damar = lif(u + sec(j, 5), v) * 0.6 + lif2(u, v) * 0.4;
        return [ic * 0.01 + damar * 0.004, (0.5 + 0.5 * ic) * (0.86 + sec(Math.floor(x) & 1, j + 40) * 0.2) * (0.86 + damar * 0.24), 0];
      },
      beton(u, v) {
        const x = u * 2, y = v * 4, d = Math.min(Math.abs(kalan(x + 0.5, 1) - 0.5) * 2, Math.abs(kalan(y + 0.5, 1) - 0.5));
        const derz = adim(0.004, 0.02, d), del = Math.hypot((kalan(x * 2, 1) - 0.5) * 1, (kalan(y, 1) - 0.5)), delik = adim(0.018, 0.034, del);
        return [derz * 0.006 + delik * 0.008 + ince(u, v) * 0.003, (0.84 + 0.16 * derz) * (0.75 + 0.25 * delik) * (0.94 + genis(u, v) * 0.12), 0];
      },
      metal(u, v) {
        const d = Math.abs(kalan(u * 4 + 0.5, 1) - 0.5) * 0.5, derz = adim(0.004, 0.014, d);
        return [derz * 0.004, (0.84 + 0.16 * derz) * (0.95 + firca(u, v) * 0.1), (firca(u, v) - 0.5) * 0.14];
      },
      cam: (u, v) => [0, 0.86 + genis(u, v) * 0.28, 0],
      // Kubbe kurşunu: bir karo dört dilim ve iki sıra levha
      kursun(u, v) {
        const a = Math.abs(kalan(u * 4 + 0.5, 1) - 0.5), b = Math.abs(kalan(v * 2 + 0.5 + (Math.floor(u * 4) % 2) * 0.5, 1) - 0.5);
        const kaburga = 1 - adim(0.03, 0.11, a), dikis = 1 - adim(0.01, 0.035, b);
        return [kaburga * 0.018 + dikis * 0.004, (1 - 0.16 * dikis) * (1 + 0.14 * kaburga - 0.2 * adim(0.2, 0.1, a) * (1 - kaburga)) * (0.92 + genis(u, v) * 0.16), genis(u, v) * 0.12 - 0.06];
      },
      cim(u, v) {
        const [d, , r] = cimH(u, v);
        return [(1 - d) * 0.02 + ince(u, v) * 0.012, (0.7 + r * 0.36) * (1.2 - d * 0.4) * (0.78 + genis(u, v) * 0.44), (genis(v, u) - 0.5) * 0.7];
      },
      yaprak(u, v) {
        const e = genis(u, v) * 0.16, [d, f, r] = yaprakH(u + e, v - e), [D, , R] = obekH(u - e, v + e);
        return [(1 - d) * 0.024 * (0.3 + r) - D * 0.045 + orta(u, v) * 0.008, (0.55 + 0.45 * adim(0, 0.35, f)) * (0.72 + r * 0.55) * (1.2 - D * 0.42) * (0.88 + R * 0.24), (r - 0.5) * 0.24];
      },
      // Ağaç kabuğu: düşey çatlaklar
      kabuk(u, v) {
        const [, f, r] = kabukH(u + genis(u, v) * 0.1, v), ic = adim(0.02, 0.3, f);
        return [ic * 0.02 + ince(u, v) * 0.004, (0.6 + 0.4 * ic) * (0.86 + r * 0.3), 0];
      },
      asfalt(u, v) {
        const [d, , r] = cakil(u, v);
        return [(1 - d) * 0.006, (0.88 + r * 0.22) * (0.94 + genis(u, v) * 0.12), 0];
      },
      // Hasır örgü kilit parke: 0,4 birimlik hücrelerde ikişer taş, yön dönüşümlü
      parke(u, v) {
        const x = u * 4, y = v * 4, i = Math.floor(x), j = Math.floor(y);
        let a = x - i, b = y - j;
        if ((i + j) % 2) { const t = a; a = b; b = t; }
        const n = b > 0.5 ? 1 : 0, bb = b * 2 - n, d = Math.min(Math.min(a, 1 - a) * 0.4, Math.min(bb, 1 - bb) * 0.2);
        const ic = adim(0.005, 0.02, d), r = sec(i * 2 + n + 5, j + 50);
        return [ic * 0.01 + ince(u, v) * 0.003, (0.55 + 0.45 * ic) * (0.82 + r * 0.32) * (0.92 + orta(u, v) * 0.16), (((r * 6.1) % 1) - 0.5) * 0.2];
      }
    };
    // Çizicilerin yükseklikleri bu karo boylarına göre yazıldı; eğim buradan hesaplanır
    const CIZIM_BOYU = { siva: 3, tugla: 1.28, kiremit: 1.6, mermer: 3, ahsap: 1.6, beton: 4, cim: 2.5, yaprak: 1.2, parke: 1.6, kabuk: 1 };
    const boya = new Float32Array(N * N), renk = new Float32Array(N * N), puruz = new Float32Array(N * N);
    const bayt = (x) => Math.max(0, Math.min(255, Math.round(x * 255)));
    DOKULAR.forEach(([ad], k) => {
      const ciz = CIZ[ad], bas = N * N * 4 * k;
      let top = 0;
      for (let j = 0, n = 0; j < N; j++) for (let i = 0; i < N; i++, n++) {
        U = (i + 0.5) / N; V = (j + 0.5) / N; SIRA = n;
        const [h, r, p] = ciz(U, V);
        boya[n] = h; renk[n] = r; puruz[n] = p; top += r;
      }
      const duzelt = (N * N) / top, bolen = (2 * (CIZIM_BOYU[ad] || 2)) / N; // desen ortalama rengi değiştirmesin
      for (let j = 0, n = 0; j < N; j++) for (let i = 0; i < N; i++, n++) {
        const ex = (boya[j * N + (i + 1) % N] - boya[j * N + (i + N - 1) % N]) / bolen;
        const ey = (boya[((j + 1) % N) * N + i] - boya[((j + N - 1) % N) * N + i]) / bolen;
        const t = bas + n * 4;
        veri[t] = bayt(0.5 - ex * 0.5); veri[t + 1] = bayt(0.5 - ey * 0.5);
        veri[t + 2] = bayt(renk[n] * duzelt * 0.5); veri[t + 3] = bayt(0.5 + puruz[n]);
      }
    });
    // Leke katmanı: R geniş leke, G renk kayması, B düşey akıntı, A orta leke
    const l1 = katmanli(4), l2 = katmanli(3), l3 = gurultu(60, 3), l4 = katmanli(12), yay = (x) => (x - 0.5) * 1.7 + 0.5;
    for (let j = 0, t = N * N * 4 * LEKE; j < N; j++) for (let i = 0; i < N; i++, t += 4) {
      const u = i / N, v = j / N;
      veri[t] = bayt(yay(l1(u, v))); veri[t + 1] = bayt(yay(l2(u, v))); veri[t + 2] = bayt(l3(u, v)); veri[t + 3] = bayt(yay(l4(u, v)));
    }
    const d = new THREE.DataArrayTexture(veri, N, N, LEKE + 1);
    d.wrapS = d.wrapT = THREE.RepeatWrapping;
    d.minFilter = THREE.LinearMipmapLinearFilter;
    d.magFilter = THREE.LinearFilter;
    d.generateMipmaps = true;
    d.anisotropy = 4;
    d.needsUpdate = true;
    return d;
  }

  const dokuDegeri = { value: dokuDizisi() };
  const glDizi = (i) => 'float[' + DOKULAR.length + '](' + DOKULAR.map((d) => d[i].toFixed(3)).join(',') + ')';

  const KOSE_BAS = `
    varying vec3 vDokuK;
    varying vec3 vDokuN;
    #ifdef DOKU_KOSE
      attribute vec4 doku; // x: doku no / 255, y: pürüz farkı, z: metal
      varying vec3 vDoku;
    #endif
    #include <common>`;
  const KOSE_SON = `
    #include <begin_vertex>
    vec3 dokuOlcek = vec3(1.0);
    #ifdef USE_INSTANCING
      dokuOlcek = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    #endif
    vDokuK = position * dokuOlcek;
    vDokuN = normal / max(dokuOlcek, vec3(1e-4));
    #ifdef USE_INSTANCING
      float dokuSira = float(gl_InstanceID % 977); // her örnek desenin başka yerini gösterir
      vDokuK.xz += vec2(fract(dokuSira * 0.618), fract(dokuSira * 0.755)) * 12.0;
    #endif
    #ifdef DOKU_KOSE
      vDoku = vec3(doku.x * 255.0, 0.9 - doku.y * 0.9, doku.z);
    #endif`;
  const PARCA_BAS = `
    precision highp sampler2DArray;
    uniform sampler2DArray dokuDizi;
    varying vec3 vDokuK;
    varying vec3 vDokuN;
    #ifdef DOKU_KOSE
      varying vec3 vDoku;
    #else
      uniform float dokuNo;
    #endif
    const float DOKU_BOY[${DOKULAR.length}] = ${glDizi(1)};
    const float DOKU_LEKE[${DOKULAR.length}] = ${glDizi(2)};
    #include <common>`;
  // Yüzey koordinatı: u yatay teğet, v yüzey boyunca yukarı. Yatay normal 16 yöne yuvarlanır; böylece kulelerde de desen kaymaz.
  const PARCA_RENK = `
    #include <color_fragment>
    vec3 dN = normalize(vDokuN);
    vec3 dPx = dFdx(vDokuK), dPy = dFdy(vDokuK), dNx = dFdx(vDokuN), dNy = dFdy(vDokuN);
    float dYatay = length(dN.xz);
    #ifdef DOKU_KOSE
      int dNo = int(vDoku.x + 0.5);
    #else
      int dNo = int(dokuNo + 0.5);
    #endif
    if (dNo == ${DOKU_NO.kiremit} && dN.y < 0.2) dNo = ${DOKU_NO.siva};
    if (dNo == ${DOKU_NO.cim} && dN.y < 0.5) dNo = ${DOKU_NO.yaprak};
    if ((dNo == ${DOKU_NO.parke} || dNo == ${DOKU_NO.asfalt}) && dN.y < 0.5) dNo = ${DOKU_NO.beton};
    vec4 dDesen = vec4(0.5);
    vec3 dT = vec3(1.0, 0.0, 0.0), dB = vec3(0.0, 0.0, -1.0);
    vec2 dGx = vec2(0.0), dGy = vec2(0.0);
    float dGuc = 0.0;
    if (dNo > 0) {
      vec2 dUv;
      if (dYatay < 0.17) {
        dUv = vec2(vDokuK.x, -vDokuK.z);
        dGx = vec2(dPx.x, -dPx.z); dGy = vec2(dPy.x, -dPy.z);
      } else {
        float dA = floor((atan(dN.x, dN.z) + 0.013) * 2.5464791 + 0.5) * 0.3926991;
        dT = vec3(cos(dA), 0.0, -sin(dA));
        dB = cross(dN, dT);
        float dE = 1.0 / dYatay;
        dUv = vec2(dot(vDokuK, dT), vDokuK.y * dE);
        dGx = vec2(dot(dPx, dT), dPx.y * dE); dGy = vec2(dot(dPy, dT), dPy.y * dE);
      }
      bool dKavis = dot(dNx, dNx) + dot(dNy, dNy) > 1e-9;
      if (dNo == ${DOKU_NO.yaprak} && dKavis) {
        // Taç: baskın eksenden izdüşüm, desen tepede sıkışmaz
        vec3 dM = abs(dN);
        if (dM.y > dM.x && dM.y > dM.z) { dT = vec3(1.0, 0.0, 0.0); dB = vec3(0.0, 0.0, -1.0); }
        else if (dM.x > dM.z) { dT = vec3(0.0, 0.0, -1.0); dB = vec3(0.0, 1.0, 0.0); }
        else { dT = vec3(1.0, 0.0, 0.0); dB = vec3(0.0, 1.0, 0.0); }
        dUv = vec2(dot(vDokuK, dT), dot(vDokuK, dB));
        dGx = vec2(dot(dPx, dT), dot(dPx, dB)); dGy = vec2(dot(dPy, dT), dot(dPy, dB));
      }
      vec2 dUvL = dUv, dGLx = dGx, dGLy = dGy;
      if (dNo == ${DOKU_NO.kursun} && dKavis && dYatay > 0.02) {
        // Kubbe: dilimler normalin yönünden bulunur, merkez bilgisi gerekmez
        float dE = 3.8197186 / dot(vDokuN.xz, vDokuN.xz);
        dUv = vec2(atan(dN.x, dN.z) * 0.95492966, acos(clamp(dN.y, -1.0, 1.0)) * 1.9);
        dGx = vec2((vDokuN.z * dNx.x - vDokuN.x * dNx.z) * dE * 0.25, length(dNx) * 1.9);
        dGy = vec2((vDokuN.z * dNy.x - vDokuN.x * dNy.z) * dE * 0.25, length(dNy) * 1.9);
        dGuc = smoothstep(0.05, 0.3, dYatay);
      } else {
        float dO = 1.0 / DOKU_BOY[dNo];
        dUv *= dO; dGx *= dO; dGy *= dO;
        dGuc = 1.0;
      }
      dDesen = textureGrad(dokuDizi, vec3(dUv, float(dNo)), dGx, dGy);
      vec4 dLeke = textureGrad(dokuDizi, vec3(dUvL * 0.09 + 0.37, ${LEKE}.0), dGLx * 0.09, dGLy * 0.09) - 0.5;
      float dDuvar = smoothstep(0.7, 0.3, abs(dN.y));
      float dL = DOKU_LEKE[dNo];
      vec3 dRenk = diffuseColor.rgb * mix(1.0, dDesen.b * 2.0, dGuc);
      dRenk *= 1.0 + (dDesen.a - 0.5) * dGuc * vec3(0.55, 0.05, -0.75);
      dRenk *= 1.0 + dL * (dLeke.r * 0.8 + dLeke.a * 0.6) + dL * dLeke.g * vec3(0.5, 0.05, -0.6);
      // Kir ve yağmur izi: duvarda düşey akıntı, her yerde koyu lekeler
      float dKir = smoothstep(0.08, 0.5, dLeke.r * 0.7 + dLeke.a * 0.3 + dLeke.b * dDuvar * 1.25);
      dRenk *= mix(vec3(1.0), vec3(0.62, 0.57, 0.5), dKir * min(1.0, dL * 2.6));
      if (dNo == ${DOKU_NO.kiremit}) {
        // Güneşte ağarma ve yer yer kararmış (yosunlu) kiremitler
        float dGri = dot(dRenk, vec3(0.3, 0.59, 0.11));
        dRenk = mix(dRenk, vec3(dGri) * vec3(1.32, 1.16, 0.98), 0.24 + 0.3 * smoothstep(-0.05, 0.4, dLeke.g));
        dRenk *= mix(vec3(1.0), vec3(0.6, 0.62, 0.55), smoothstep(0.12, 0.42, dLeke.a - dLeke.r * 0.5) * 0.6);
        dRenk *= 1.0 + (dDesen.a - 0.5) * vec3(0.9, 0.3, -0.1); // tek tek değişmiş, açık ve koyu kiremitler
      } else if (dNo == ${DOKU_NO.metal}) {
        // Pas: lekelerin kenarından aşağı süzülür
        float dPas = smoothstep(0.3, 0.5, dLeke.a + dLeke.b * dDuvar * 0.6);
        dRenk = mix(dRenk, vec3(0.2, 0.075, 0.03) * (0.6 + dDesen.b), dPas * 0.55);
        dDesen.a += dPas * 0.35;
      } else if (dNo == ${DOKU_NO.kursun}) {
        // Kurşun oksidi: açık, mat akıntılar
        float dOks = smoothstep(0.0, 0.4, dLeke.a + dLeke.b * 0.6);
        dRenk = mix(dRenk, vec3(dot(dRenk, vec3(0.33))) * 1.35 + 0.02, dOks * 0.45);
        dDesen.a += dOks * 0.2;
      } else if (dNo == ${DOKU_NO.yaprak}) {
        dRenk *= mix(vec3(0.5, 0.58, 0.6), vec3(1.2, 1.14, 0.92), dN.y * 0.5 + 0.5);
        // Taçların kenarı yaprak yaprak seyrelir (yalnız yuvarlak yüzeylerde)
        float dKenar = abs(dot(normalize(vNormal), normalize(vViewPosition)));
        if (dKavis && dKenar < 0.36 * smoothstep(0.38, 0.62, dDesen.b)) discard;
      }
      diffuseColor.rgb = max(dRenk, vec3(0.0));
    }
    #ifdef DOKU_KOSE
      // Sahte ortam kapanması: duvar dipleri ve saçak altları koyulaşır
      float dDip = mix(0.58, 1.0, smoothstep(0.0, 1.0, vDokuK.y + 0.08));
      diffuseColor.rgb *= mix(dDip, 1.0, smoothstep(0.3, 0.8, dN.y)) * mix(1.0, 0.6, smoothstep(0.4, 0.9, -dN.y));
    #endif`;
  const PARCA_NORMAL = `
    #include <normal_fragment_maps>
    if (dNo > 0) {
      vec3 dQ0 = cross(normal, dFdx(-vViewPosition)), dQ1 = cross(dFdy(-vViewPosition), normal);
      vec3 dVt = dQ1 * dGx.x + dQ0 * dGy.x, dVb = dQ1 * dGx.y + dQ0 * dGy.y;
      float dDet = max(dot(dVt, dVt), dot(dVb, dVb));
      vec2 dEgim = (dDesen.rg - 0.502) * 2.0 * dGuc;
      if (dNo == ${DOKU_NO.cam}) dEgim = (dDesen.b - 0.5) * vec2(0.5, 0.35); // hafif dalgalı cam: yansıma kırılır, tek ton durmaz
      if (dDet > 0.0) normal = normalize(normal + (dVt * dEgim.x + dVb * dEgim.y) * inversesqrt(dDet) * faceDirection);
    }`;
  // Çevre haritası yokken cam ve parlak yüzeyler göğü yansıtsın
  const PARCA_ISIK = `
    #include <lights_fragment_end>
    #if !defined( USE_ENVMAP ) && ( NUM_HEMI_LIGHTS > 0 )
      float dParlak = 1.0 - material.roughness;
      if (dParlak > 0.2) {
        vec3 dGok = getHemisphereLightIrradiance(hemisphereLights[0], reflect(-geometryViewDir, normal)) * RECIPROCAL_PI;
        float dF = pow(1.0 - saturate(dot(normal, geometryViewDir)), 4.0);
        reflectedLight.indirectSpecular += dGok * (material.specularColor + (1.0 - material.specularColor) * dF) * dParlak * dParlak * 1.6;
      }
    #endif`;

  // Bir MeshStandardMaterial'e yordamsal doku ekler. no verilmezse doku, pürüz ve metal köşe özniteliğinden okunur.
  function dokula(m, no) {
    const kose = no === undefined;
    m.defines = Object.assign({}, m.defines, kose ? { DOKU_KOSE: '' } : {});
    m.onBeforeCompile = function (g) {
      g.uniforms.dokuDizi = dokuDegeri;
      if (!kose) g.uniforms.dokuNo = { value: no };
      g.vertexShader = g.vertexShader.replace('#include <common>', KOSE_BAS).replace('#include <begin_vertex>', KOSE_SON);
      g.fragmentShader = g.fragmentShader
        .replace('#include <common>', PARCA_BAS)
        .replace('#include <color_fragment>', PARCA_RENK)
        .replace('#include <roughnessmap_fragment>', (kose ? 'float roughnessFactor = vDoku.y;' : '#include <roughnessmap_fragment>') + '\nroughnessFactor = clamp(roughnessFactor + dDesen.a - 0.5, 0.05, 1.0);')
        .replace('#include <normal_fragment_maps>', PARCA_NORMAL)
        .replace('#include <lights_fragment_end>', PARCA_ISIK);
      if (kose) {
        g.fragmentShader = g.fragmentShader
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vDoku.z;')
          // Gece projektörü aşağıdan vurur: yüzey rengiyle çarpılır, yukarı çıktıkça azalır
          .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= (diffuseColor.rgb * 2.6 + 0.06) * mix(1.25, 0.65, smoothstep(0.0, 12.0, vDokuK.y));');
      }
    };
    m.customProgramCacheKey = () => (kose ? 'iz-doku-kose' : 'iz-doku');
    return m;
  }

  // Doku adı verilmemişse renkten tahmin. bicim: 'cati', 'yuvarlak' ya da boş. Emin olunamayan renkler düz kalır.
  const hsl = { h: 0, s: 0, l: 0 }, renkGecici = new THREE.Color();
  function dokuTahmin(renk, o, bicim) {
    if (o.isik) return 'duz';
    if (o.metal > 0.2) return 'metal';
    renkGecici.set(renk).getHSL(hsl, THREE.SRGBColorSpace);
    const h = hsl.h * 360, s = hsl.s, l = hsl.l;
    if (bicim === 'cati' && h > 4 && h < 28 && s > 0.3 && l > 0.25 && l < 0.65) return 'kiremit';
    if (bicim === 'yuvarlak' && h >= 150 && h <= 235 && s < 0.45 && l > 0.3 && l < 0.75) return 'kursun';
    if (h >= 8 && h <= 20 && s > 0.35 && s <= 0.6 && l > 0.35 && l <= 0.52) return 'kiremit';
    if (h >= 75 && h <= 160 && s > 0.15 && s < 0.6 && l < 0.65) return bicim === 'yuvarlak' ? 'yaprak' : 'cim';
    if (h >= 16 && h <= 42 && s > 0.18 && s < 0.6 && l > 0.15 && l < 0.5) return 'ahsap';
    if (h >= 195 && h <= 215 && s > 0.2 && s < 0.45 && l < 0.4) return 'cam';
    if (l > 0.93 || (h >= 20 && h <= 62 && s > 0.08 && s < 0.75 && l > 0.58)) return 'siva';
    if (s < 0.1 && l > 0.4 && l < 0.85) return 'beton';
    return 'duz';
  }

  // Dış mekânda boya güneşte solar: aşırı doygun renkler gerçek malzeme aralığına çekilir (o.saf: true ise dokunulmaz)
  function solgun(renk, o, ad) {
    const c = new THREE.Color(renk);
    if (o.isik || o.saf) return c;
    c.getHSL(hsl, THREE.SRGBColorSpace);
    let s = hsl.s <= 0.42 ? hsl.s : 0.42 + (hsl.s - 0.42) * 0.5, l = Math.min(0.92, hsl.l), h = hsl.h;
    if (ad === 'cim' || ad === 'yaprak') {
      // Akdeniz yeşili: zeytine çalan, koyu ve mat. Çiçek ve sonbahar renkleri dışarıda kalır.
      if (h > 0.16 && h < 0.46) { h += (0.24 - h) * 0.35; s = Math.min(s, 0.28); l = Math.min(l, 0.46) * 0.86; }
    } else if (ad === 'cam') { s *= 0.5; l *= 0.72; } else if (ad === 'tugla' || ad === 'kiremit') s = Math.min(s, 0.4);
    return c.setHSL(h, s, l, THREE.SRGBColorSpace);
  }

  IZ.mat = function (renk, o, bicim) {
    o = o || {};
    const ad = o.doku || dokuTahmin(renk, o, bicim), no = DOKU_NO[ad] || 0;
    const anahtar = renk + ad + JSON.stringify(o);
    if (!onbellek[anahtar]) {
      const m = dokula(new THREE.MeshStandardMaterial({
        color: solgun(renk, o, ad),
        roughness: o.puruz === undefined ? DOKULAR[no][3] : o.puruz,
        metalness: o.metal === undefined ? DOKULAR[no][4] : o.metal
      }), no);
      m.userData.doku = no;
      if (o.isik) {
        m.emissive = new THREE.Color(o.isik);
        m.emissiveIntensity = 0;
        m.userData.guc = o.guc || 1;
        IZ.isikliMalzemeler.push(m);
      }
      onbellek[anahtar] = m;
    }
    return onbellek[anahtar];
  };

  function ag(geo, renk, o, bicim) {
    const m = new THREE.Mesh(geo, IZ.mat(renk, o, bicim));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Dönel yüzeylerde az kenar (<= 8) köşeli bir biçim demektir: yüzeyler düz gölgelenir.
  function kenarla(geo, kenar) {
    if (kenar > 8) return geo;
    const g = geo.toNonIndexed();
    g.computeVertexNormals();
    return g;
  }

  const KUTU = new THREE.BoxGeometry(1, 1, 1);
  IZ.kutu = function (w, h, d, renk, o) {
    // Birim kutunun dizileri kopyalanıp ölçeklenir: binlerce kutuda BoxGeometry kurmaktan çok daha ucuz
    const b = KUTU.attributes, k = b.position.array, p = new Float32Array(k.length), g = new THREE.BufferGeometry();
    for (let i = 0; i < k.length; i += 3) { p[i] = k[i] * w; p[i + 1] = k[i + 1] * h + h / 2; p[i + 2] = k[i + 2] * d; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(b.normal.array.slice(), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(b.uv.array.slice(), 2));
    g.setIndex(new THREE.BufferAttribute(KUTU.index.array.slice(), 1));
    return ag(g, renk, o);
  };

  // Kenarları pahlı kutu (44 üçgen). Pah yüzeyleri komşu yüzlerin normallerini taşır, kenar yuvarlak görünür.
  // Taban düz oturur: alt kenarda pah yoktur.
  IZ.pahli = function (w, h, d, pah, renk, o) {
    const p = Math.max(0.001, Math.min(pah, w * 0.49, h * 0.49, d * 0.49));
    const yari = [w / 2, h / 2, d / 2], konum = [], normal = [], dizin = [];
    // Köşe (sx, sy, sz) için üç yüzün noktası: no = köşe * 3 + eksen
    for (let k = 0; k < 8; k++) {
      const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1];
      for (let e = 0; e < 3; e++) {
        for (let i = 0; i < 3; i++) {
          const cek = i === e || (i === 1 && s[1] < 0) ? 0 : p;
          konum.push(s[i] * (yari[i] - cek) + (i === 1 ? h / 2 : 0));
          normal.push(i === e ? s[i] : 0);
        }
      }
    }
    const no = (k, e) => k * 3 + e;
    function ucgen(a, b, c, dis) {
      // Sarım yönünü dışa bakacak biçimde seç
      const v = (i) => new THREE.Vector3(konum[i * 3], konum[i * 3 + 1], konum[i * 3 + 2]);
      const n = v(b).sub(v(a)).cross(v(c).sub(v(a)));
      if (n.dot(dis) >= 0) dizin.push(a, b, c); else dizin.push(a, c, b);
    }
    const dis = new THREE.Vector3();
    for (let e = 0; e < 3; e++) {
      const u = 1 << ((e + 1) % 3), t = 1 << ((e + 2) % 3), eb = 1 << e;
      for (const s of [0, eb]) {
        dis.set(0, 0, 0).setComponent(e, s ? 1 : -1);
        ucgen(no(s, e), no(s | u, e), no(s | u | t, e), dis);
        ucgen(no(s, e), no(s | u | t, e), no(s | t, e), dis);
      }
      // e eksenine koşut dört kenarın pahı
      const e1 = (e + 1) % 3, e2 = (e + 2) % 3;
      for (const k of [0, u, t, u | t]) {
        dis.set(0, 0, 0).setComponent(e1, k & u ? 1 : -1).setComponent(e2, k & t ? 1 : -1);
        ucgen(no(k, e1), no(k, e2), no(k | eb, e2), dis);
        ucgen(no(k, e1), no(k | eb, e2), no(k | eb, e1), dis);
      }
    }
    for (let k = 0; k < 8; k++) {
      dis.set(k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1);
      ucgen(no(k, 0), no(k, 1), no(k, 2), dis);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setIndex(dizin);
    return ag(g, renk, o);
  };

  IZ.silindir = function (rUst, rAlt, h, kenar, renk, o) {
    const g = kenarla(new THREE.CylinderGeometry(rUst, rAlt, h, kenar), kenar);
    g.translate(0, h / 2, 0);
    return ag(g, renk, o);
  };

  IZ.koni = function (r, h, kenar, renk, o) {
    const g = kenarla(new THREE.ConeGeometry(r, h, kenar), kenar);
    g.translate(0, h / 2, 0);
    return ag(g, renk, o, 'yuvarlak');
  };

  // yarim = true ise kubbe (yarım küre). Bölüm sayısı yarıçapla artar; çok küçükler birkaç üçgendir.
  IZ.kure = function (r, renk, o, yarim) {
    const [en, boy] = r < 0.1 ? [5, 3] : r < 0.2 ? [6, 4] : r < 0.5 ? [10, 6] : r < 1.3 ? [16, 10] : r < 3 ? [24, 14] : [32, 18];
    const g = new THREE.SphereGeometry(r, en, yarim ? Math.ceil(boy / 2) : boy, 0, Math.PI * 2, 0, yarim ? Math.PI / 2 : Math.PI);
    return ag(g, renk, o, 'yuvarlak');
  };

  // Dönel yüzey: profil [[r, y], ...]. Profildeki keskin dönüşler köşeli, yumuşak dönüşler yuvarlak kalır.
  IZ.torna = function (profil, kenar, renk, o) {
    const n = Math.max(3, Math.round(kenar)), duz = n <= 8;
    let p = profil.filter((q, i) => !i || Math.hypot(q[0] - profil[i - 1][0], q[1] - profil[i - 1][1]) > 1e-5);
    // Eksenle kapatılan kesitin alanı eksi ise profil yukarıdan aşağı verilmiştir
    let alan = 0;
    const kapali = [[0, p[0][1]]].concat(p, [[0, p[p.length - 1][1]]]);
    kapali.forEach((q, i) => { const s = kapali[(i + 1) % kapali.length]; alan += q[0] * s[1] - s[0] * q[1]; });
    if (alan < 0) p = p.slice().reverse();
    const parcaN = [];
    for (let i = 0; i < p.length - 1; i++) {
      const dr = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1], L = Math.hypot(dr, dy);
      parcaN.push([dy / L, -dr / L]);
    }
    const yumusat = (a, b) => {
      if (!b || a[0] * b[0] + a[1] * b[1] < 0.78) return a;
      const x = a[0] + b[0], y = a[1] + b[1], L = Math.hypot(x, y);
      return [x / L, y / L];
    };
    const konum = [], normal = [], dizin = [];
    for (let i = 0; i < p.length - 1; i++) {
      const alt = p[i], ust = p[i + 1];
      const nAlt = yumusat(parcaN[i], parcaN[i - 1]), nUst = yumusat(parcaN[i], parcaN[i + 1]);
      for (let j = 0; j < n; j++) {
        const t = konum.length / 3, orta = ((j + 0.5) / n) * Math.PI * 2;
        for (let k = 0; k < 2; k++) {
          const a = ((j + k) / n) * Math.PI * 2, an = duz ? orta : a;
          konum.push(Math.sin(a) * alt[0], alt[1], Math.cos(a) * alt[0], Math.sin(a) * ust[0], ust[1], Math.cos(a) * ust[0]);
          normal.push(Math.sin(an) * nAlt[0], nAlt[1], Math.cos(an) * nAlt[0], Math.sin(an) * nUst[0], nUst[1], Math.cos(an) * nUst[0]);
        }
        if (alt[0] > 1e-6) dizin.push(t, t + 2, t + 3);
        if (ust[0] > 1e-6) dizin.push(t, t + 3, t + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setIndex(dizin);
    return ag(g, renk, o, 'yuvarlak');
  };

  // Taban çokgenini ([[x, z], ...]) h kadar yükseltir
  IZ.kabarik = function (noktalar, h, renk, o) {
    const s = new THREE.Shape(noktalar.map((q) => new THREE.Vector2(q[0], -q[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return ag(g, renk, o);
  };

  // İçinde yarım daire kemerli açıklık olan duvar (yüzü +z). acH, açıklığın kemer tepesine kadar yüksekliğidir.
  IZ.kemerli = function (w, h, d, acW, acH, renk, o) {
    const a = Math.min(acW, w - 0.02) / 2, tepe = Math.min(acH, h - 0.02), ry = Math.min(a, tepe * 0.95);
    const dilim = a < 0.3 ? 6 : a < 1 ? 10 : 16, omuz = tepe - ry;
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(-a, 0);
    for (let i = 0; i <= dilim; i++) {
      const t = Math.PI - (i / dilim) * Math.PI;
      s.lineTo(Math.cos(t) * a, omuz + Math.sin(t) * ry);
    }
    s.lineTo(a, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h);
    s.lineTo(-w / 2, h);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    return ag(g, renk, o);
  };

  // [[x, y, z], ...] noktalarından geçen yumuşak boru
  IZ.boru = function (noktalar, r, renk, o) {
    const egri = new THREE.CatmullRomCurve3(noktalar.map((q) => new THREE.Vector3(q[0], q[1], q[2])), false, 'centripetal');
    const dilim = noktalar.length < 3 ? 1 : (noktalar.length - 1) * (r < 0.05 ? 3 : 4);
    return ag(new THREE.TubeGeometry(egri, dilim, r, r < 0.05 ? 4 : r < 0.2 ? 6 : 10, false), renk, o);
  };

  // Beşik çatı: üçgen kesit x ekseninde, uzunluk z ekseninde
  IZ.besikCati = function (w, h, d, renk, o) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    return ag(g, renk, o, 'cati');
  };

  // Dört yüzlü piramit çatı
  IZ.piramit = function (w, h, d, renk, o) {
    let g = new THREE.ConeGeometry(w / Math.SQRT2, h, 4);
    g.rotateY(Math.PI / 4);
    g.scale(1, 1, d / w);
    g.translate(0, h / 2, 0);
    g = kenarla(g, 4);
    return ag(g, renk, o, 'cati');
  };

  IZ.koy = function (nesne, x, y, z, ry) {
    nesne.position.set(x, y, z);
    if (ry) nesne.rotation.y = ry;
    return nesne;
  };

  // Köşe renkli ortak malzeme: bütün modellerin sabit parçaları bunu paylaşır.
  // Geometride 'doku' özniteliği yoksa düz yüzey sayılır.
  let duzMat = null;
  IZ.duzMalzeme = function () {
    if (!duzMat) duzMat = dokula(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: new THREE.Color('#5c5142'), emissiveIntensity: 0 }));
    return duzMat;
  };

  // Bir modelin sabit parçalarını malzemeye göre tek ağda birleştirir (çizim çağrısı sayısını düşürür).
  // Renk, doku, pürüz ve metal köşelere yazılır; yalnızca ışıklı ve özel malzemeler ayrı kalır.
  // userData.canli = true olan alt nesneler (hareketli parçalar) olduğu gibi bırakılır.
  // Parça boyu: sınır kutusunun en büyük iki kenarının geometrik ortası. Uzun ama ince parçalar (korkuluk, tel) küçük sayılır.
  const AYRINTI = [0, 0.06, 0.1, 0.16, 0.25, 0.4, 0.6, 0.9]; // kademe başına çizilen en küçük parça boyu
  const boyV = new THREE.Vector3(), boyO = new THREE.Vector3();
  function parcaBoyu(o, mat) {
    if (o.material === duzMat) return Infinity; // önceden birleştirilmiş ağ: içi bitince parcalaraAyir ile dizilir
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    boyV.copy(o.geometry.boundingBox.max).sub(o.geometry.boundingBox.min).multiply(boyO.setFromMatrixScale(mat));
    const [, b, c] = [boyV.x, boyV.y, boyV.z].sort((p, q) => p - q);
    return Math.sqrt(b * c);
  }
  // Önceden birleştirilmiş ağ içeren kümelerde üçgenler, ortak köşeyle bağlı yüzeylere ayrılıp büyükten küçüğe dizilir
  function parcalaraAyir(konum, dizin, kademe) {
    const n = konum.length / 3, ata = new Uint32Array(n), kutu = new Float32Array(n * 6), adet = dizin.length / 3;
    for (let i = 0; i < n; i++) ata[i] = i;
    const kok = (i) => { while (ata[i] !== i) { ata[i] = ata[ata[i]]; i = ata[i]; } return i; };
    for (let i = 0; i < dizin.length; i += 3) {
      const a = kok(dizin[i]);
      ata[kok(dizin[i + 1])] = a;
      ata[kok(dizin[i + 2])] = a;
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { kutu[i * 6 + k] = Infinity; kutu[i * 6 + 3 + k] = -Infinity; }
    for (let i = 0; i < n; i++) {
      const r = kok(i) * 6;
      for (let k = 0; k < 3; k++) {
        const v = konum[i * 3 + k];
        if (v < kutu[r + k]) kutu[r + k] = v;
        if (v > kutu[r + 3 + k]) kutu[r + 3 + k] = v;
      }
    }
    const kova = AYRINTI.map(() => []);
    for (let i = 0; i < adet; i++) {
      const r = kok(dizin[i * 3]) * 6, x = kutu[r + 3] - kutu[r], y = kutu[r + 4] - kutu[r + 1], z = kutu[r + 5] - kutu[r + 2];
      const boy = Math.sqrt(Math.max(x * y, y * z, x * z));
      let k = AYRINTI.length - 1;
      while (k > 0 && boy < AYRINTI[k]) k--;
      kova[k].push(i);
    }
    const eski = dizin.slice();
    let d = 0;
    for (let k = AYRINTI.length - 1; k >= 0; k--) {
      kova[k].forEach((i) => { dizin[d++] = eski[i * 3]; dizin[d++] = eski[i * 3 + 1]; dizin[d++] = eski[i * 3 + 2]; });
      kademe[k] = d;
    }
  }
  // Modelin birleşik ağlarında `esik` boyundan küçük parçaları çizdirmez. Kademe değişmediyse iş yapmaz.
  IZ.ayrintiSec = function (aglar, esik) {
    let i = 0;
    while (i < AYRINTI.length - 1 && AYRINTI[i + 1] <= esik) i++;
    if (aglar.sonKademe === i) return;
    aglar.sonKademe = i;
    aglar.forEach((m) => { m.geometry.setDrawRange(0, i ? m.userData.kademe[i] : Infinity); });
  };

  IZ.birlestir = function (grup) {
    grup.updateMatrixWorld(true);
    const ters = grup.matrixWorld.clone().invert(), mat = new THREE.Matrix4(), nMat = new THREE.Matrix3(), v = new THREE.Vector3();
    const kumeler = new Map(), eski = [];
    (function gez(o) {
      if (o.userData.canli) return;
      if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material)) {
        const mt = o.material;
        const duz = mt === duzMat || mt.userData.doku !== undefined && !mt.userData.guc && !mt.transparent && !mt.vertexColors && !mt.map && mt.side === THREE.FrontSide;
        const anahtar = (duz ? 'duz' : mt.uuid) + (o.castShadow ? 'g' : '');
        if (!kumeler.has(anahtar)) kumeler.set(anahtar, { mat: duz ? IZ.duzMalzeme() : mt, duz, golge: o.castShadow, aglar: [], kose: 0, dizin: 0 });
        const k = kumeler.get(anahtar), geo = o.geometry;
        k.aglar.push(o);
        k.kose += geo.attributes.position.count;
        k.dizin += geo.index ? geo.index.count : geo.attributes.position.count;
        eski.push(o);
      }
      o.children.slice().forEach(gez);
    })(grup);
    const sonuc = [];
    kumeler.forEach((k) => {
      // Parçalar büyükten küçüğe dizilir: uzaktan bakınca yalnızca baştakiler çizilir (bkz. IZ.ayrintiSec)
      const boylar = new Map(k.aglar.map((o) => [o, parcaBoyu(o, mat.multiplyMatrices(ters, o.matrixWorld))])), kademe = AYRINTI.map(() => 0);
      k.aglar.sort((a, b) => boylar.get(b) - boylar.get(a));
      const ozel = !k.duz && k.mat.userData.doku === undefined; // haritalı özel malzemeler uv ve köşe rengini korur
      const uvli = ozel && k.aglar.every((o) => o.geometry.attributes.uv), renkli = k.duz || (k.mat.vertexColors && k.aglar.every((o) => o.geometry.attributes.color));
      const konum = new Float32Array(k.kose * 3), normal = new Int16Array(k.kose * 4), dizin = k.kose > 65535 ? new Uint32Array(k.dizin) : new Uint16Array(k.dizin);
      const renk = renkli ? new Uint16Array(k.kose * 4) : null, doku = k.duz ? new Uint8Array(k.kose * 4) : null, uv = uvli ? new Float32Array(k.kose * 2) : null;
      let n = 0, d = 0;
      k.aglar.forEach((o) => {
        const geo = o.geometry, mt = o.material, c = mt.color, hazir = mt === duzMat; // hazir: daha önce birleştirilmiş ağ
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const kn = geo.attributes.position, nr = geo.attributes.normal, bas = n;
        mat.multiplyMatrices(ters, o.matrixWorld);
        nMat.getNormalMatrix(mat);
        // Düz dizilerde yöntem çağrısı yerine doğrudan hesap: açılıştaki en sık döngü budur
        const m4 = mat.elements, m3 = nMat.elements;
        const kd = !kn.isInterleavedBufferAttribute && !kn.normalized && kn.itemSize === 3 ? kn.array : null, nd = !nr.isInterleavedBufferAttribute && !nr.normalized && nr.itemSize === 3 ? nr.array : null;
        const cr = c ? c.r * 65535 : 0, cg = c ? c.g * 65535 : 0, cb = c ? c.b * 65535 : 0;
        const al3 = (dz, oz, i, e) => (dz ? dz[i * 3 + e] : e === 0 ? oz.getX(i) : e === 1 ? oz.getY(i) : oz.getZ(i));
        for (let i = 0; i < kn.count; i++, n++) {
          let x = al3(kd, kn, i, 0), y = al3(kd, kn, i, 1), z = al3(kd, kn, i, 2);
          konum[n * 3] = m4[0] * x + m4[4] * y + m4[8] * z + m4[12]; konum[n * 3 + 1] = m4[1] * x + m4[5] * y + m4[9] * z + m4[13]; konum[n * 3 + 2] = m4[2] * x + m4[6] * y + m4[10] * z + m4[14];
          x = al3(nd, nr, i, 0); y = al3(nd, nr, i, 1); z = al3(nd, nr, i, 2);
          const nx = m3[0] * x + m3[3] * y + m3[6] * z, ny = m3[1] * x + m3[4] * y + m3[7] * z, nz = m3[2] * x + m3[5] * y + m3[8] * z, nb = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
          normal[n * 4] = nx * nb; normal[n * 4 + 1] = ny * nb; normal[n * 4 + 2] = nz * nb;
          if (hazir) {
            const r = geo.attributes.color, e = geo.attributes.doku;
            renk[n * 4] = r.getX(i) * 65535; renk[n * 4 + 1] = r.getY(i) * 65535; renk[n * 4 + 2] = r.getZ(i) * 65535; renk[n * 4 + 3] = 65535;
            if (e) { doku[n * 4] = e.array[i * 4]; doku[n * 4 + 1] = e.array[i * 4 + 1]; doku[n * 4 + 2] = e.array[i * 4 + 2]; }
          } else if (doku) {
            renk[n * 4] = cr; renk[n * 4 + 1] = cg; renk[n * 4 + 2] = cb; renk[n * 4 + 3] = 65535;
            doku[n * 4] = mt.userData.doku;
            doku[n * 4 + 1] = Math.max(0, (0.9 - mt.roughness) / 0.9) * 255;
            doku[n * 4 + 2] = mt.metalness * 255;
          } else if (renk) {
            const r = geo.attributes.color;
            renk[n * 4] = r.getX(i) * 65535; renk[n * 4 + 1] = r.getY(i) * 65535; renk[n * 4 + 2] = r.getZ(i) * 65535; renk[n * 4 + 3] = 65535;
          }
          if (uv) { uv[n * 2] = geo.attributes.uv.getX(i); uv[n * 2 + 1] = geo.attributes.uv.getY(i); }
        }
        // Aynalanmış parçalarda (eksi ölçek) üçgenlerin sarım yönü çevrilir
        const adet = geo.index ? geo.index.count : kn.count, ayna = mat.determinant() < 0, al = (i) => bas + (geo.index ? geo.index.getX(i) : i);
        for (let i = 0; i < adet; i += 3) {
          dizin[d++] = al(i); dizin[d++] = al(ayna ? i + 2 : i + 1); dizin[d++] = al(ayna ? i + 1 : i + 2);
        }
        AYRINTI.forEach((esik, i) => { if (boylar.get(o) >= esik) kademe[i] = d; });
      });
      if (k.aglar.some((o) => o.material === duzMat)) parcalaraAyir(konum, dizin, kademe);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true));
      if (renk) geo.setAttribute('color', new THREE.BufferAttribute(renk, 4, true));
      if (doku) geo.setAttribute('doku', new THREE.BufferAttribute(doku, 4, true));
      if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setIndex(new THREE.BufferAttribute(dizin, 1));
      const m = new THREE.Mesh(geo, k.mat);
      m.castShadow = k.golge;
      m.receiveShadow = true;
      if (!k.mat.userData.guc) m.userData.kademe = kademe; // ışıklı yazı ve pencereler uzakta da tam çizilir
      sonuc.push(m);
    });
    eski.forEach((o) => {
      // Altında hareketli parça taşıyan ağın yerini boş bir düğüm alır
      if (o.children.length) {
        const bos = new THREE.Group();
        bos.position.copy(o.position); bos.quaternion.copy(o.quaternion); bos.scale.copy(o.scale);
        o.children.slice().forEach((c) => bos.add(c));
        o.parent.add(bos);
      }
      o.parent.remove(o);
      o.geometry.dispose();
    });
    sonuc.forEach((m) => grup.add(m));
  };

  // Henüz modellenmemiş yerler için harita iğnesi
  IZ.igne = function (renk) {
    const g = new THREE.Group();
    const uc = IZ.koni(0.9, 2.4, 6, renk);
    uc.rotation.x = Math.PI;
    uc.position.y = 2.4;
    g.add(uc);
    g.add(IZ.koy(IZ.kure(1.15, renk), 0, 3.1, 0));
    g.add(IZ.koy(IZ.kure(0.45, '#ffffff'), 0, 3.1, 0.85));
    g.userData.igne = true;
    return g;
  };
})();
