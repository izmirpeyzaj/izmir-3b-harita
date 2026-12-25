// Körfez suyu ve haritanın çevresi: ufka uzanan deniz, kıyıya uzaklık dokusu, çevredeki dağlar.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  IZ.kur = IZ.kur || {};

  const PAY = 20, COZ = 2; // il kutusunun dışına taşan bölge (birim), birim başına örnek; araclar/cografya_dis.py ile aynı

  // Bir boyutlu kareli uzaklık dönüşümü (Felzenszwalb)
  function uzaklik1B(f, n, d, v, z) {
    let k = 0;
    v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s;
      do {
        const r = v[k];
        s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r);
      } while (s <= z[k] && --k > -1);
      k++;
      v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  }
  function uzaklikAlani(maske, w, h, deger) {
    const g = new Float32Array(w * h), n = Math.max(w, h);
    const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let i = 0; i < w * h; i++) g[i] = maske[i] === deger ? 0 : 1e9;
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) f[y] = g[y * w + x];
      uzaklik1B(f, h, d, v, z);
      for (let y = 0; y < h; y++) g[y * w + x] = d[y];
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) f[x] = g[y * w + x];
      uzaklik1B(f, w, d, v, z);
      for (let x = 0; x < w; x++) g[y * w + x] = Math.sqrt(d[x]);
    }
    return g;
  }

  // Yumuşak, tekrarlanabilir değer gürültüsü (çevre arazisi için)
  function gurultu2(x, y) {
    const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  // Döşenebilir dalga dokusu: rastgele yönlü sinüslerin toplamı. RG: eğim, B: yükseklik
  function dalgaDokusu(N, rnd) {
    const eg = new Float32Array(N * N * 3), dalga = [];
    for (let k = 0; k < 44; k++) {
      const f = 1 + Math.pow(rnd(), 1.6) * 15, a = rnd() * Math.PI * 2;
      const kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f), L = Math.hypot(kx, ky);
      if (L) dalga.push([kx, ky, Math.pow(L, -1.25), rnd() * Math.PI * 2]);
    }
    const tablo = new Float32Array(N);
    let en = 0, enY = 0;
    dalga.forEach(([kx, ky, g, faz]) => {
      for (let i = 0; i < N; i++) tablo[i] = (i / N) * Math.PI * 2;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const o = tablo[i] * kx + tablo[j] * ky + faz, p = (j * N + i) * 3, c = Math.cos(o) * g;
        eg[p] += c * kx; eg[p + 1] += c * ky; eg[p + 2] += Math.sin(o) * g;
      }
    });
    for (let p = 0; p < eg.length; p += 3) { en = Math.max(en, Math.abs(eg[p]), Math.abs(eg[p + 1])); enY = Math.max(enY, Math.abs(eg[p + 2])); }
    const veri = new Uint8Array(N * N * 4);
    for (let p = 0, q = 0; p < eg.length; p += 3, q += 4) {
      veri[q] = 127.5 + (eg[p] / en) * 127; veri[q + 1] = 127.5 + (eg[p + 1] / en) * 127; veri[q + 2] = 127.5 + (eg[p + 2] / enY) * 127; veri[q + 3] = 255;
    }
    const d = new THREE.DataTexture(veri, N, N, THREE.RGBAFormat);
    d.wrapS = d.wrapT = THREE.RepeatWrapping;
    d.magFilter = THREE.LinearFilter;
    d.minFilter = THREE.LinearMipmapLinearFilter;
    d.generateMipmaps = true;
    d.anisotropy = 4;
    d.needsUpdate = true;
    return d;
  }

  IZ.kur.su = function (B) {
  const { scene, camera, COG, rnd, gok } = B, [KX0, KY0, KX1, KY1] = COG.dis.kutu;
  const haritaX = (KX0 + KX1) / 2, haritaZ = -(KY0 + KY1) / 2;

  // ---------- Kıyıya uzaklık (artı: kara, eksi: deniz) ----------
  const X0 = KX0 - PAY, Y0 = KY0 - PAY, EN = KX1 - KX0 + 2 * PAY, BOY = KY1 - KY0 + 2 * PAY;
  const W = EN * COZ, H = BOY * COZ;
  const kiyi = (function () {
    // Bütün il: js/cografya-dis.js'teki kara maskesi (satır başına, denizle başlayan koşu uzunlukları; boş satır bir öncekinin aynısı)
    const maske = new Uint8Array(W * H);
    COG.dis.maske.split('|').forEach((s, j) => {
      if (!s) { maske.copyWithin(j * W, (j - 1) * W, j * W); return; }
      let i = j * W, kara = 0;
      s.split(' ').forEach((n) => { const son = i + parseInt(n, 36); if (kara) maske.fill(1, i, son); i = son; kara ^= 1; });
    });
    // Merkez harita kendi kıyı çokgenlerinden, eskisi gibi
    const [MX0, MY0, MX1, MY1] = COG.kutu, w = (MX1 - MX0) * COZ, h = (MY1 - MY0) * COZ, tuval = document.createElement('canvas');
    tuval.width = w; tuval.height = h;
    const c = tuval.getContext('2d', { willReadFrequently: true });
    c.setTransform(COZ, 0, 0, COZ, -MX0 * COZ, -MY0 * COZ);
    COG.parcalar.forEach((p) => {
      c.beginPath();
      p.halka.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])));
      c.closePath();
      c.fill();
    });
    COG.ic.forEach(([j, i0, i1]) => c.fillRect(COG.arazi.x0 + i0, COG.arazi.y0 + j, i1 - i0, 1));
    const px = c.getImageData(0, 0, w, h).data, bas = ((MY0 - Y0) * W + (MX0 - X0)) * COZ;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) maske[bas + j * W + i] = px[(j * w + i) * 4 + 3] > 127 ? 1 : 0;
    const denize = uzaklikAlani(maske, W, H, 0), karaya = uzaklikAlani(maske, W, H, 1);
    for (let i = 0; i < W * H; i++) denize[i] = (denize[i] - karaya[i]) / COZ;
    return denize;
  })();
  function kiyiUzakligi(x, y) {
    const i = Math.min(W - 1, Math.max(0, Math.floor((x - X0) * COZ))), j = Math.min(H - 1, Math.max(0, Math.floor((y - Y0) * COZ)));
    return kiyi[j * W + i];
  }
  // Dokuda 0..1: denizde 0-25 birim uzaklık
  const kiyiVeri = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) kiyiVeri[i] = Math.min(255, Math.max(0, (1.5 - kiyi[i]) * 9.6));
  const kiyiDoku = new THREE.DataTexture(kiyiVeri, W, H, THREE.RedFormat);
  kiyiDoku.magFilter = kiyiDoku.minFilter = THREE.LinearFilter;
  kiyiDoku.unpackAlignment = 1;
  kiyiDoku.needsUpdate = true;

  // ---------- Deniz yüzeyi ----------
  const suMat = new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.lights, THREE.UniformsLib.fog]), {
      dalga: { value: dalgaDokusu(256, rnd) }, gurultu: { value: gok.gurultu }, kiyi: { value: kiyiDoku },
      kutu: { value: new THREE.Vector4(X0, Y0, W / COZ, H / COZ) }, zaman: { value: 0 }, gece: { value: 0 },
      derin: { value: new THREE.Color() }, gunesRenk: { value: new THREE.Color() }, ortamRenk: { value: new THREE.Color() }
    }, gok.uniforms),
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      #include <shadowmap_pars_vertex>
      varying vec3 vYer;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vYer = worldPosition.xyz;
        vec4 mvPosition = viewMatrix * worldPosition;
        vec3 transformedNormal = normalMatrix * vec3(0.0, 1.0, 0.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <shadowmap_vertex>
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #define GOK_VAR
      #include <common>
      #include <packing>
      ${gok.glsl}
      #include <fog_pars_fragment>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      uniform sampler2D dalga, gurultu, kiyi;
      uniform vec4 kutu;
      uniform float zaman, gece;
      uniform vec3 derin, gunesRenk, ortamRenk;
      varying vec3 vYer;
      void main() {
        vec2 p = vYer.xz;
        vec3 bak = cameraPosition - vYer;
        float uzak = length(bak);
        bak /= uzak;
        float d = texture2D(kiyi, (vec2(p.x, -p.y) - kutu.xy) / kutu.zw).r * 26.5 - 1.5; // kıyıya uzaklık

        // Dalgalar: üç ölçekte, farklı yönlere kayan eğimler. Uzakta sönümlenir, kıyıda küçülür.
        vec3 a = texture2D(dalga, p / 31.0 + zaman * vec2(0.010, 0.006)).rgb - 0.5;
        vec3 b = texture2D(dalga, mat2(0.8, 0.6, -0.6, 0.8) * p / 12.5 + zaman * vec2(-0.015, 0.018)).rgb - 0.5;
        vec3 c = texture2D(dalga, mat2(0.6, -0.8, 0.8, 0.6) * p / 4.3 + zaman * vec2(0.035, 0.022)).rgb - 0.5;
        // Kamera dibinde ince çırpıntı: alçaktan bakınca yüzey bulanık durmasın
        vec2 px = dFdx(p), py = dFdy(p);
        float dibi = smoothstep(42.0, 6.0, uzak);
        if (dibi > 0.0) { const mat2 M = mat2(0.36, 0.93, -0.93, 0.36) / 2.3; c = mix(c, c * 0.8 + (0.25 + 1.1 * smoothstep(-0.25, 0.35, a.z + b.z)) * (textureGrad(dalga, M * p + zaman * vec2(-0.05, 0.07), M * px, M * py).rgb - 0.5), dibi); }
        // İmbat: geniş esinti lekeleri ve rüzgâr boyunca uzayan durgun akıntı şeritleri
        vec4 genis = texture2D(gurultu, p / 290.0 + zaman * 0.0010);
        vec2 q = mat2(0.88, 0.47, -0.47, 0.88) * p + (genis.rb - 0.5) * 46.0;
        vec4 serit = texture2D(gurultu, q * vec2(1.0 / 520.0, 1.0 / 105.0) + zaman * vec2(0.0006, 0.0));
        float esinti = smoothstep(0.30, 0.72, genis.a * 0.65 + serit.r * 0.35);
        float durgun = smoothstep(0.56, 0.72, serit.a) * (1.0 - 0.6 * esinti);
        float ruzgar = (0.45 + 0.95 * esinti) * (1.0 - 0.6 * durgun);
        float yakin = 1.0 / (1.0 + uzak * 0.006);
        vec2 egim = (a.xy * 0.20 + b.xy * 0.26 + c.xy * 0.24 * yakin) * ruzgar * (0.28 + 0.72 * yakin) * mix(0.55, 1.0, smoothstep(0.0, 7.0, d));
        vec3 N = normalize(vec3(-egim.x, 1.0, -egim.y));

        float golge = getShadowMask() * bulutIsigi(p);
        float ince = c.z * 0.5 + b.z;
        vec3 gunesli = gunesRenk * golge * max(0.0, gokGunes.y);

        // Su kütlesi: kumlu sığlık, turkuaz sahanlık, açıkta lacivert. Sahanlığın genişliği dipteki engebeyle değişir.
        float dd = max(0.0, d + ince * 1.2);
        float dip = dd * mix(1.75, 0.60, smoothstep(0.35, 0.68, genis.b * 0.4 + serit.g * 0.6));
        vec3 sig = mix(vec3(0.36, 0.40, 0.29), vec3(0.075, 0.30, 0.31), smoothstep(0.0, 1.8, dd));
        sig = mix(sig, vec3(0.030, 0.185, 0.245), smoothstep(1.2, 7.0, dip));
        vec3 govde = mix(sig, derin * 1.15, 1.0 - exp(-max(0.0, dip - 0.6) * 0.15));
        govde *= mix(vec3(1.22, 1.16, 1.08), vec3(0.80, 0.86, 0.94), esinti); // rüzgârlı yer koyu, durgun yer sütlü
        govde *= 0.92 + 0.5 * (a.z * 0.6 + b.z) * yakin * ruzgar;
        vec3 isikli = ortamRenk * 0.55 + (gunesli * 0.88 + gunesRenk * max(0.0, gokGunes.y) * 0.12) * 0.32;

        // Gökyüzü yansıması; pürüzlü yüzey sıyırma açısında tam ayna olmaz ve göğün daha yükseğini gösterir
        float yuz = max(dot(N, bak), 0.0);
        float F = (0.02 + 0.98 * pow(1.0 - yuz, 5.0)) * mix(0.70, 0.92, durgun) + 0.035 * durgun;
        vec3 R = reflect(-bak, N);
        R.y = abs(R.y) + 0.03 + 0.09 * esinti;

        // Güneş / ay pırıltısı: geniş yumuşak yol ve keskin kıvılcımlar
        vec3 Y = normalize(gokGunes + bak);
        vec2 ip = (a.xy * mix(0.14, 0.30, gece) + b.xy * mix(0.34, 0.34 * smoothstep(260.0, 80.0, uzak), gece) + c.xy * 0.42 * yakin * mix(1.0, yakin * smoothstep(210.0, 60.0, uzak), gece)) * (0.4 + 0.6 * ruzgar); // pırıltıyı ince dalgalar kırar
        float nh = max(dot(normalize(vec3(-ip.x, 1.0, -ip.y)), Y), 0.0), uzakta = smoothstep(40.0, 420.0, uzak);
        float alcak = (1.0 - gece) * smoothstep(0.62, 0.30, gokGunes.y); // gün batımında güneşe doğru geniş, bakır bir yol
        float pirilti = pow(nh, mix(520.0, 120.0, uzakta)) * mix(0.8, 0.10, max(gece, uzakta * 0.6)) + pow(nh, 30.0) * mix(0.05, 0.17, alcak);
        pirilti *= 1.0 - 0.65 * gece * smoothstep(0.62, 0.30, serit.r); // ay yolu esinti şeritlerinde kırılır

        // Kıyıya yakın pikseller: kostik ve köpük (açık denizde okuma yapılmaz)
        float kopuk = 0.0;
        if (d < 9.0) {
          float ag = textureGrad(gurultu, p / 7.0 + egim * 0.35 + zaman * 0.01, px / 7.0, py / 7.0).g * textureGrad(gurultu, p / 5.3 - egim * 0.35 - zaman * 0.013, px / 5.3, py / 5.3).g;
          govde *= 1.0 + smoothstep(0.30, 0.62, ag) * exp(-dd * 0.45) * 0.8 * golge * (1.0 - gece);
          // Köpük: kıyı çizgisinde kırık bir şerit, yer yer açıktan gelen kısa dalga sırtları; korunaklı kıyıda azalır
          float leke = textureGrad(gurultu, p / 6.0 + zaman * vec2(0.008, -0.006), px / 6.0, py / 6.0).g, acik = textureGrad(gurultu, p / 38.0, px / 38.0, py / 38.0).r;
          float vuran = smoothstep(0.36, 0.62, acik);
          float kenar = smoothstep(0.62, 0.0, d + (leke - 0.5) * 1.3 + 0.14 * sin(zaman * 0.9 + acik * 30.0));
          float sirt = smoothstep(0.90, 1.0, sin(d * 1.9 + zaman * 0.55 + acik * 16.0)) * smoothstep(4.2, 0.8, d) * smoothstep(0.46, 0.74, leke);
          kopuk = clamp(kenar * (0.25 + leke * 0.8) * (0.35 + 0.65 * vuran) + sirt * 0.6 * vuran, 0.0, 0.85) * mix(1.0, 0.3, smoothstep(140.0, 380.0, uzak));
        }
        vec3 renk = mix(govde * isikli, gokRengi(normalize(R)), F);
        renk += gunesRenk * golge * pirilti * mix(1.0, 0.6, uzakta);
        renk = mix(renk, vec3(0.92, 0.96, 0.97) * (ortamRenk * 0.45 + gunesli * 0.30), kopuk);

        // Gece kent ışıkları kıyı suyuna düşer: kıyıda parlak, açığa doğru dalgaların kırdığı soluk izler
        renk += gece * mix(vec3(1.0, 0.50, 0.18), vec3(0.95, 0.72, 0.45), genis.b) * (exp(-max(d, 0.0) * 0.30) * 0.10 + exp(-max(d, 0.0) * 0.16) * smoothstep(22.0, 8.0, d) * 0.12 * smoothstep(-0.05, 0.40, b.z + c.z * 0.8)) * smoothstep(0.30, 0.62, serit.g);
        // Karşı kıyının ışıkları suda bakana doğru uzar; dalga sırtları izi kırar
        if (gece > 0.35 && d < 16.0 && d > 0.0) {
          vec2 yonu = normalize(p - cameraPosition.xz);
          float ileri = texture2D(kiyi, (vec2(p.x, -p.y) + vec2(yonu.x, -yonu.y) * 5.0 - kutu.xy) / kutu.zw).r * 26.5 - 1.5;
          float aci = atan(yonu.y, yonu.x);
          float lamba = smoothstep(0.44, 0.70, texture2D(gurultu, vec2(aci * 1.7, 0.37)).g * 0.5 + texture2D(gurultu, vec2(aci * 4.1, 0.71)).b * 0.5);
          float iz = lamba * smoothstep(0.5, 3.5, d - ileri) * exp(-d * 0.13) * smoothstep(16.0, 11.0, d) * (0.35 + 0.65 * smoothstep(-0.18, 0.30, b.z + c.z * 0.7));
          renk += smoothstep(0.35, 1.0, gece) * mix(vec3(1.0, 0.52, 0.18), vec3(1.0, 0.76, 0.46), genis.b) * iz * 0.42;
        }

        gl_FragColor = vec4(renk, 1.0);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    lights: true, fog: true
  });
  const suGeo = new THREE.CircleGeometry(3000, 64);
  suGeo.rotateX(-Math.PI / 2);
  const su = new THREE.Mesh(suGeo, suMat);
  su.position.set(haritaX, -0.55, haritaZ);
  su.receiveShadow = true;
  su.renderOrder = 10; // karanın altında kalan pikseller boşuna boyanmasın
  su.userData.her = true; // userData.her: 1905 görünümünde de çizilir (js/zaman.js)
  scene.add(su);

  // ---------- Çevre: haritanın kenarından ufka uzanan kıyılar ve dağlar ----------
  // İç kenarı haritanın kara parçalarının altına girer. Kamera haritanın dışına çıkınca aradaki tepeler alçalır.
  const cevreMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const cevreUniform = { kameraYon: { value: new THREE.Vector3() }, gurultu: { value: gok.gurultu } };
  cevreMat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, cevreUniform);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 kameraYon;\nvarying vec3 vYer;\nvarying float vDik;')
      .replace('#include <begin_vertex>', `vec3 transformed = position;
        vec2 cy = normalize(position.xz - vec2(${haritaX.toFixed(1)}, ${haritaZ.toFixed(1)}));
        float egil = kameraYon.z * smoothstep(0.35, 0.8, dot(cy, kameraYon.xy));
        if (position.y > 0.0) transformed.y *= 1.0 - 0.94 * egil;
        vYer = transformed;
        vDik = 1.0 - abs(normal.y);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gurultu;\nvarying vec3 vYer;\nvarying float vDik;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        // Ege yamacı: güneşte ağarmış kuru ot, çukurda maki, dik yerde kireç taşı, düzlükte tarla ve zeytinlik
        vec4 cA = texture2D(gurultu, vYer.xz / 170.0), cB = texture2D(gurultu, vYer.xz / 47.0 + 0.3), cC = texture2D(gurultu, vYer.xz / 13.0);
        float cYuksek = smoothstep(2.0, 16.0, vYer.y);
        float cYakin = smoothstep(420.0, 160.0, distance(cameraPosition, vYer)); // uzakta ince desen söner, kırpışmaz
        float cMaki = smoothstep(0.42, 0.60, cA.r * 0.45 + cB.r * 0.35 + mix(0.5, cC.b, 0.4 + 0.6 * cYakin) * 0.20 + cYuksek * 0.05);
        vec3 cYer = mix(vec3(0.39, 0.32, 0.17), vec3(0.27, 0.26, 0.12), cB.b);
        cYer = mix(cYer, mix(vec3(0.085, 0.115, 0.045), vec3(0.14, 0.155, 0.070), cC.r), cMaki * 0.85);
        // Tarlalar: yamuk ızgara, her parselin kendi tonu
        vec2 cT = mat2(0.91, 0.42, -0.42, 0.91) * vYer.xz / vec2(15.0, 10.0) + (cA.gb - 0.5) * 3.0, cK = floor(cT), cF = abs(fract(cT) - 0.5);
        float cR = fract(sin(dot(cK, vec2(12.9898, 78.233))) * 43758.5453);
        vec3 cTarla = cR < 0.3 ? vec3(0.42, 0.34, 0.18) : cR < 0.55 ? vec3(0.17, 0.21, 0.075) : cR < 0.8 ? vec3(0.25, 0.25, 0.12) : vec3(0.32, 0.22, 0.13);
        cTarla *= (0.86 + 0.28 * cC.b) * (1.0 - 0.45 * smoothstep(0.44, 0.49, max(cF.x, cF.y)) * cYakin);
        cYer = mix(cYer, cTarla, (1.0 - cYuksek) * smoothstep(0.50, 0.60, cA.a) * smoothstep(0.10, 0.03, vDik));
        cYer = mix(cYer, vec3(0.36, 0.32, 0.26) * (0.75 + 0.5 * cC.g), smoothstep(0.16, 0.42, vDik + (cB.g - 0.5) * 0.3) * 0.75);
        cYer *= 0.72 + 0.5 * cB.g; // dere yatakları ve sırtlar
        diffuseColor.rgb = mix(cYer, vec3(0.45, 0.38, 0.23), vColor.r);`);
  };
  (function () {
    const N = 480, halkalar = [-1.5, 0, 3, 7, 12, 18, 25, 33, 42, 52, 63, 75, 88, 102, 118, 136, 156, 178, 203, 231, 263, 300, 342, 390, 446, 512, 590, 690, 830, 1050, 1400];
    const kon = [], renk = [], ind = [], cevreBoy = 2 * (KX1 - KX0 + KY1 - KY0);
    for (let k = 0; k < N; k++) {
      // Harita dikdörtgeninin çevresinde bir nokta; dışa doğru merkezden uzaklaşır
      let s = (k / N) * cevreBoy, x, y;
      const w = KX1 - KX0, h = KY1 - KY0;
      if (s < w) { x = KX0 + s; y = KY0; } else if ((s -= w) < h) { x = KX1; y = KY0 + s; } else if ((s -= h) < w) { x = KX1 - s; y = KY1; } else { s -= w; x = KX0; y = KY1 - s; }
      const ox = x - haritaX, oy = y + haritaZ, L = Math.hypot(ox, oy);
      halkalar.forEach((u) => {
        const px = x + (ox / L) * u, py = y + (oy / L) * u, d = kiyiUzakligi(px, py);
        const tepe = gurultu2(px * 0.011 + 3, py * 0.011), sirt = 1 - Math.abs(gurultu2(px * 0.02, py * 0.02 + 7) * 2 - 1), ayr = gurultu2(px * 0.07, py * 0.07);
        const uz = Math.min(1, Math.max(0, (u - 6) / 170)), yuk = uz * uz * (3 - 2 * uz) * 48 * (0.3 + tepe * 0.7) * (0.5 + 0.35 * sirt + 0.25 * gurultu2(px * 0.045 + 11, py * 0.045)) + Math.min(1, Math.max(0, u - 4) / 30) * ayr * 3.5;
        const kara = Math.min(1, Math.max(0, (d + 1.5) / 3)), icte = Math.min(1, Math.max(0, (d - 2) / 45));
        const z = u <= 0 ? (d > 0 ? -0.06 : -3) : -3 + kara * 2.94 + yuk * icte;
        kon.push(px, z, -py);
        renk.push(d < 3 ? 0.7 : 0, 0, 0); // kırmızı kanal: kumluk (renk gölgelendiricide kurulur)
      });
    }
    const M = halkalar.length;
    for (let k = 0; k < N; k++) for (let j = 0; j < M - 1; j++) {
      const a = k * M + j, b = ((k + 1) % N) * M + j;
      ind.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(kon, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(renk, 3));
    geo.setIndex(ind);
    geo.computeVertexNormals();
    const cevre = new THREE.Mesh(geo, cevreMat);
    cevre.receiveShadow = true;
    cevre.userData.her = true;
    scene.add(cevre);
  })();

  return {
    kiyiUzakligi,
    // renk: gün modunun su rengi (THREE.Color), her karede verilir
    guncelle: function (dt, t, isik, renk) {
      const u = suMat.uniforms;
      if (renk) u.derin.value.copy(renk);
      u.zaman.value = t;
      u.gece.value = isik;
      u.gunesRenk.value.copy(gok.gunesRenk).multiplyScalar(gok.gunesSiddet);
      u.ortamRenk.value.copy(gok.ortamRenk);
      const dx = camera.position.x - haritaX, dz = camera.position.z - haritaZ, L = Math.hypot(dx, dz) || 1;
      const dis = Math.max(Math.abs(dx) - (KX1 - KX0) / 2, Math.abs(dz) - (KY1 - KY0) / 2);
      cevreUniform.kameraYon.value.set(dx / L, dz / L, Math.min(1, Math.max(0, (dis + 45) / 70)));
    }
  };
  };
})();
