// Işıklar, gökyüzü kubbesi, bulutlar, sis, gölge kamerası ve gün modları.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  IZ.kur = IZ.kur || {};

  // Gökyüzü rengi: kubbe, su yansıması ve sis aynı işlevi kullanır, böylece ufukta hepsi kaynaşır.
  // gokGunes: güneşe (gece aya) doğru birim vektör; gokHale: onun çevresindeki parıltı.
  const GOK_PARS = `
    uniform vec3 gokGunes;
    uniform vec3 gokHale;
    uniform vec4 gokHava; // xy: bulut gölgesinin kayması, z: gücü, w: yakın pusun yoğunluğu
    // Bulutların yere düşen geniş, yumuşak gölgesi: güneş ışığı çarpanı (dokusuz, yalnız birkaç sinüs)
    float bulutIsigi(vec2 p) {
      p = p * 0.026 + gokHava.xy;
      p += 0.9 * sin(p.yx * 1.31 + vec2(1.7, 0.4)) + 0.28 * sin(p.yx * 3.7 + vec2(0.3, 2.1));
      return 1.0 - gokHava.z * smoothstep(0.2, 0.95, sin(p.x) * sin(p.y * 1.13 + 0.6));
    }
    vec3 ufukHalesi(vec3 yon) {
      float a = max(0.0, dot(normalize(yon.xz + 1e-5), normalize(gokGunes.xz + 1e-5)));
      return gokHale * (0.12 * a * a + 0.3 * pow(a, 7.0));
    }`;
  const GOK_RENGI = GOK_PARS + `
    uniform vec3 gokUst;
    uniform vec3 gokOrta;
    uniform vec3 gokUfuk;
    vec3 gokRengi(vec3 yon) {
      float y = max(yon.y, 0.0);
      vec3 c = mix(gokOrta, gokUst, smoothstep(0.02, 0.5, y));
      c = mix(gokUfuk + ufukHalesi(yon), c, 1.0 - exp(-y * 8.0));
      float g = max(dot(yon, gokGunes), 0.0);
      return c + gokHale * (0.22 * pow(g, 6.0) + 0.5 * pow(g, 48.0)) * smoothstep(0.0, 0.16, y);
    }`;

  // Hava perspektifi: yere yakın ince mavi pus hemen başlar, uzakta ufuk rengine kavuşur; mavi ışık önce saçılır.
  // gokGunes ve gokHale tüm malzemelerde ortak dizilerdir (Float32Array kopyalanmaz, başvuru olarak paylaşılır).
  function sisiKur(ortak) {
    const C = THREE.ShaderChunk;
    C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vSisYon;\n#endif';
    C.fog_vertex = '#ifdef USE_FOG\n vSisYon = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;\n#endif';
    C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor;\n uniform float fogNear;\n uniform float fogFar;\n varying vec3 vSisYon;\n#ifndef GOK_VAR\n' + GOK_PARS + '\n#endif\n#endif';
    C.fog_fragment = `#ifdef USE_FOG
      float sisUzak = max( 0.0, length( vSisYon ) - fogNear ) / ( fogFar - fogNear );
      float sisYakin = length( vSisYon ) * gokHava.w * exp( -max( 0.0, cameraPosition.y + vSisYon.y ) * 0.012 );
      float sisKalin = 3.2 * pow( sisUzak, 1.35 );
      vec3 sisPay = 1.0 - exp( -( sisKalin + sisYakin ) * vec3( 0.84, 1.0, 1.22 ) );
      vec3 sisRenk = ( fogColor + ufukHalesi( vSisYon ) ) * mix( vec3( 0.76, 0.88, 1.03 ), vec3( 1.0 ), smoothstep( 0.0, 1.6, sisKalin ) );
      gl_FragColor.rgb = mix( gl_FragColor.rgb, sisRenk, sisPay );
    #endif`;
    Object.values(THREE.ShaderLib).concat([{ uniforms: THREE.UniformsLib.fog }]).forEach((s) => {
      if (s.uniforms.fogColor) { s.uniforms.gokGunes = { value: ortak.gunes }; s.uniforms.gokHale = { value: ortak.hale }; s.uniforms.gokHava = { value: ortak.hava }; }
    });
    // Bulut gölgesi yalnız güneşi keser; gökyüzünün dolgu ışığı kalır
    C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `$&
        #ifdef USE_FOG
        directLight.color *= bulutIsigi( cameraPosition.xz + vSisYon.xz );
        #endif`);
    // Yumuşak gölge: üç örnekli B-spline süzgeç (9 okuma; three'nin 16 okumalı süzgecinden ucuz ve daha pürüzsüz)
    C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/(#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \))[\s\S]*?(#elif defined\( SHADOWMAP_TYPE_VSM \))/, `$1
      vec2 ts = 1.0 / shadowMapSize, yer = shadowCoord.xy * shadowMapSize, orta = floor( yer ) + 0.5, f = yer - orta;
      vec2 w0 = 0.5 * ( 0.5 - f ) * ( 0.5 - f ), w1 = 0.75 - f * f, w2 = 0.5 * ( 0.5 + f ) * ( 0.5 + f );
      #define GOLGE_OKU( i, j ) texture2DCompare( shadowMap, ( orta + vec2( i, j ) ) * ts, shadowCoord.z )
      shadow = w0.y * ( w0.x * GOLGE_OKU( -1.0, -1.0 ) + w1.x * GOLGE_OKU( 0.0, -1.0 ) + w2.x * GOLGE_OKU( 1.0, -1.0 ) )
        + w1.y * ( w0.x * GOLGE_OKU( -1.0, 0.0 ) + w1.x * GOLGE_OKU( 0.0, 0.0 ) + w2.x * GOLGE_OKU( 1.0, 0.0 ) )
        + w2.y * ( w0.x * GOLGE_OKU( -1.0, 1.0 ) + w1.x * GOLGE_OKU( 0.0, 1.0 ) + w2.x * GOLGE_OKU( 1.0, 1.0 ) );
    $2`);
    // Gölge haritasının kenarı keskin bitmesin: son %12'de gölge yumuşakça kaybolur
    C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/return shadow;(\s*\}\s*vec2 cubeToUV)/, `vec2 kenar = abs( shadowCoord.xy * 2.0 - 1.0 );
      return mix( shadow, 1.0, smoothstep( 0.88, 0.99, max( kenar.x, kenar.y ) ) );$1`);
  }

  // Döşenebilir gürültü dokusu. R: yumuşak öbekler, G: pamuksu öbekler, B: ince ayrıntı, A: çok geniş öbekler
  function gurultuDokusu(N, rnd) {
    const veri = new Uint8Array(N * N * 4);
    const kat = (hucre) => {
      const a = new Float32Array(hucre * hucre).map(() => rnd()), s = new Float32Array(N * N);
      for (let j = 0; j < N; j++) {
        const y = (j / N) * hucre, y0 = Math.floor(y), fy = y - y0, ky = fy * fy * (3 - 2 * fy), sa = y0 * hucre, sb = ((y0 + 1) % hucre) * hucre;
        for (let i = 0; i < N; i++) {
          const x = (i / N) * hucre, x0 = Math.floor(x), fx = x - x0, kx = fx * fx * (3 - 2 * fx), x1 = (x0 + 1) % hucre;
          const u = a[sa + x0] + (a[sa + x1] - a[sa + x0]) * kx, w = a[sb + x0] + (a[sb + x1] - a[sb + x0]) * kx;
          s[j * N + i] = u + (w - u) * ky;
        }
      }
      return s;
    };
    const K = [4, 8, 16, 32, 64, 128].map(kat);
    for (let p = 0; p < N * N; p++) {
      const yum = K[0][p] * 0.5 + K[1][p] * 0.25 + K[2][p] * 0.13 + K[3][p] * 0.07 + K[4][p] * 0.05;
      let pam = 0;
      for (let k = 1; k < 5; k++) pam += (1 - Math.abs(K[k][p] * 2 - 1)) / (1 << k);
      veri[p * 4] = yum * 255;
      veri[p * 4 + 1] = Math.min(1, pam * 1.05) * 255;
      veri[p * 4 + 2] = (K[3][p] * 0.4 + K[4][p] * 0.35 + K[5][p] * 0.25) * 255;
      veri[p * 4 + 3] = (K[0][p] * 0.7 + K[1][p] * 0.3) * 255;
    }
    const d = new THREE.DataTexture(veri, N, N, THREE.RGBAFormat);
    d.wrapS = d.wrapT = THREE.RepeatWrapping;
    d.magFilter = THREE.LinearFilter;
    d.minFilter = THREE.LinearMipmapLinearFilter;
    d.generateMipmaps = true;
    d.needsUpdate = true;
    return d;
  }

  // ---------- Gün modları ----------
  // ust/orta/ufuk: gökyüzü renkleri; hale: güneş çevresi; gunesKonum: ışığın geldiği yön; bulut/bulutGolge: bulut renkleri
  const MODLAR = {
    gunduz: {
      ust: '#2f69b0', orta: '#82b0d8', ufuk: '#c9d8e2', gokGuc: 1.0, hale: '#ffeccb', haleGuc: 0.4, gunesKonum: [-78, 92, 66], gunes: '#ffe5c6', gunesSiddet: 3.45,
      hemiUst: '#c6d3e4', hemiAlt: '#b79f7c', hemiSiddet: 0.62, su: '#1b4f6e', bulut: '#fffaf2', bulutGolge: '#8496ae', bulutGuc: 0.96, ortam: 0.62, isik: 0, bulutKes: 0.32, pus: 0.0006
    },
    gunbatimi: {
      ust: '#3f69a6', orta: '#b0a7ae', ufuk: '#f0b47e', gokGuc: 0.82, hale: '#ff8d3e', haleGuc: 1.2, gunesKonum: [-128, 38, 74], gunes: '#ffb676', gunesSiddet: 3.5,
      hemiUst: '#b3bcd6', hemiAlt: '#a8866a', hemiSiddet: 0.88, su: '#28607f', bulut: '#ffc79c', bulutGolge: '#a08ea2', bulutGuc: 1.15, ortam: 0.74, isik: 0.4, bulutKes: 0.12, pus: 0.0004
    },
    gece: {
      ust: '#0a1328', orta: '#1a294b', ufuk: '#3f4a68', gokGuc: 0.8, hale: '#7d93cc', haleGuc: 0.3, gunesKonum: [96, 66, -84], gunes: '#aec2f2', gunesSiddet: 1.7,
      hemiUst: '#6d84b8', hemiAlt: '#4a4250', hemiSiddet: 1.45, su: '#1a3d55', bulut: '#6b7ba6', bulutGolge: '#1f2942', bulutGuc: 0.5, ortam: 0.9, isik: 1, bulutKes: 0, pus: 0.0006
    }
  };
  const RENKLER = ['ust', 'orta', 'ufuk', 'hale', 'gunes', 'hemiUst', 'hemiAlt', 'su', 'bulut', 'bulutGolge'];
  const SAYILAR = ['gunesSiddet', 'hemiSiddet', 'ortam', 'isik', 'bulutKes', 'pus', 'kapali', 'yagis', 'kar', 'sis'];
  // Renkler doğrusal uzayda, şiddetleriyle çarpılmış olarak ara değerlenir
  function modHazirla(m) {
    const s = { gunesYon: new THREE.Vector3().fromArray(m.gunesKonum).normalize() };
    RENKLER.forEach((k) => { s[k] = new THREE.Color(m[k]); });
    SAYILAR.forEach((k) => { s[k] = m[k] || 0; });
    ['ust', 'orta', 'ufuk'].forEach((k) => s[k].multiplyScalar(m.gokGuc));
    s.hale.multiplyScalar(m.haleGuc);
    s.bulut.multiplyScalar(m.bulutGuc);
    s.bulutGolge.multiplyScalar(m.bulutGuc);
    return s;
  }

  // Bulutlu, yağışlı ya da sisli hava: renkler grileşir, güneş kısılır, gökyüzünün dolgu ışığı artar
  function havaUygula(s, h) {
    const k = h.kapali, gri = (ad, pay, carp) => { const r = s[ad], p = r.r * 0.2126 + r.g * 0.7152 + r.b * 0.0722; r.lerp(new THREE.Color(p * 0.95, p, p * 1.07), pay * k).multiplyScalar(1 - (1 - carp) * k * (1 - 0.9 * s.isik)); }; // gece zaten karanlık, bir daha kararmaz
    gri('orta', 0.85, 0.72); gri('ufuk', 0.85, 0.7); gri('su', 0.55, 0.8); gri('hemiUst', 0.6, 1); gri('gunes', 0.7, 1); gri('bulut', 0.75, 0.68); gri('bulutGolge', 0.75, 0.75);
    s.ust.lerp(s.orta, 0.75 * k);
    s.hale.multiplyScalar(1 - 0.92 * k);
    s.gunesSiddet *= 1 - 0.68 * k; s.hemiSiddet *= 1 + 0.4 * k; s.bulutKes *= 1 - k;
    s.isik = Math.max(s.isik, 0.22 * k * (h.yagis ? 1 : 0)); // yağmurda ışıklar erken yanar
    s.pus += 0.0005 * h.yagis + 0.004 * h.sis;
    ['kapali', 'yagis', 'kar', 'sis'].forEach((a) => { s[a] = h[a]; });
    return s;
  }

  IZ.kur.gokyuzu = function (B) {
  const { scene, camera, renderer, D, KX0, KY0, KX1, KY1, rnd } = B;
  const hazir = {};
  Object.keys(MODLAR).forEach((ad) => { hazir[ad] = modHazirla(MODLAR[ad]); });
  const an = modHazirla(MODLAR.gunduz); // o anki (geçişte ara değerli) durum
  let hedef = hazir.gunduz, modAdi = 'gunduz';
  hazir.simdi = hazir.gunduz;

  const ortak = { gunes: new Float32Array(3), hale: new Float32Array(3), hava: new Float32Array(4) };
  sisiKur(ortak);
  scene.background = null;
  camera.far = 2600; // deniz ve dağlar ufukta kesilmesin
  // Pus yere yakındır: kamera yükseldikçe aradaki hava incelir, harita uzaktan da seçilir
  function sisGuncelle() {
    const h = Math.max(0, camera.position.y);
    const kis = 1 - 0.3 * an.yagis - 0.6 * an.sis;
    scene.fog.near = (110 + h * 1.5) * kis;
    scene.fog.far = (1050 + h * 5) * kis;
  }

  const gurultu = gurultuDokusu(256, rnd);
  // B.gok: su.js ve goruntu.js için gökyüzü bağlamı
  const gokUniform = {
    gokGunes: { value: ortak.gunes }, gokHale: { value: ortak.hale }, gokHava: { value: ortak.hava },
    gokUst: { value: an.ust }, gokOrta: { value: an.orta }, gokUfuk: { value: an.ufuk }
  };

  // ---------- Işıklar ----------
  const gok = new THREE.HemisphereLight('#ffffff', '#b9a98a', 1);
  scene.add(gok);
  const gunes = new THREE.DirectionalLight('#ffffff', 1);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(4096, 4096);
  scene.add(gunes, gunes.target);

  // ---------- Gölge kamerası ----------
  // Bakılan bölgeyi saran ortografik kutu. Kamera kutunun içinde gezinirken harita aynı kalır;
  // belirgin kayınca teksel ızgarasına oturtularak taşınır, böylece gölge kenarları titremez.
  const golge = { R: 0, merkez: new THREE.Vector3(1e9, 0, 0), yon: new THREE.Vector3() };
  const gV = new THREE.Vector3(), gM = new THREE.Vector3(), gX = new THREE.Vector3(), gY = new THREE.Vector3(), DIKEY = new THREE.Vector3(0, 1, 0);
  const haritaX = (KX0 + KX1) / 2, haritaZ = -(KY0 + KY1) / 2, haritaR = Math.max(KX1 - KX0, KY1 - KY0) * 0.68;
  function golgeGuncelle() {
    camera.getWorldDirection(gV);
    const yerde = gV.y < -0.03 ? camera.position.y / -gV.y : 1e9;
    const uzaklik = Math.min(yerde, 70 + camera.position.y * 2.2);
    let R = Math.pow(1.3, Math.ceil(Math.log(Math.max(26, uzaklik * 1.2)) / Math.log(1.3)));
    // Yakınlaşma sınırında gidip gelmesin
    if (golge.R && R < golge.R && uzaklik * 1.2 > (golge.R / 1.3) * 0.93) R = golge.R;
    if (R > haritaR * 0.85) { R = haritaR; gM.set(haritaX, 0, haritaZ); } else {
      gM.copy(camera.position).addScaledVector(gV, uzaklik).setY(0);
      gV.setY(0).normalize();
      gM.addScaledVector(gV, R * 0.25);
    }
    const donme = golge.yon.distanceToSquared(an.gunesYon) > 1e-7;
    if (R === golge.R && !donme && gM.distanceTo(golge.merkez) < R * 0.14) return;
    golge.R = R;
    golge.merkez.copy(gM);
    golge.yon.copy(an.gunesYon);

    const yon = an.gunesYon, c = gunes.shadow.camera, boy = gunes.shadow.mapSize.x;
    gX.crossVectors(DIKEY, yon).normalize();
    gY.crossVectors(yon, gX);
    const yariY = R * yon.y + 14 * Math.hypot(yon.x, yon.z); // yer düzlemi ışık yönünde basıklaşır
    const tx = (2 * R) / boy, ty = (2 * yariY) / boy;
    const kx = Math.round(gM.dot(gX) / tx) * tx, ky = Math.round(gM.dot(gY) / ty) * ty, kz = gM.dot(yon);
    gunes.target.position.set(0, 0, 0).addScaledVector(gX, kx).addScaledVector(gY, ky).addScaledVector(yon, kz);
    const geri = R + 90;
    gunes.position.copy(gunes.target.position).addScaledVector(yon, geri);
    c.left = -R; c.right = R; c.top = yariY; c.bottom = -yariY; c.near = 1; c.far = geri + R + 20;
    c.updateProjectionMatrix();
    gunes.shadow.bias = -0.03 / c.far;
    gunes.shadow.normalBias = Math.max(0.02, tx * 0.9);
    renderer.shadowMap.needsUpdate = true;
  }

  // ---------- Gökyüzü kubbesi ----------
  const kubbeUniform = Object.assign({
    gurultu: { value: gurultu }, zaman: { value: 0 }, gece: { value: 0 }, ortam: { value: 0 }, kapali: { value: 0 },
    bulutRenk: { value: an.bulut }, bulutGolge: { value: an.bulutGolge }, diskRenk: { value: an.gunes }
  }, gokUniform);
  const KUBBE_VS = `
    varying vec3 vYon;
    void main() {
      vYon = position;
      vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
      gl_Position = vec4(p.xy, p.w * 0.999999, p.w);
    }`;
  const KUBBE_FS = GOK_RENGI + `
    uniform sampler2D gurultu;
    uniform float zaman, gece, ortam, kapali;
    uniform vec3 bulutRenk, bulutGolge, diskRenk;
    varying vec3 vYon;
    float ortu(vec2 p) {
      vec4 a = texture2D(gurultu, p), b = texture2D(gurultu, p * 3.7 + 0.31);
      return a.r * 0.62 + a.a * 0.3 + (b.g - 0.5) * 0.24;
    }
    void main() {
      vec3 yon = normalize(vYon);
      vec3 c = gokRengi(yon);
      float g = dot(yon, gokGunes);
      if (ortam > 0.0) {
        // Yansıma haritası: ufkun altında yerin sıcak yansıması, disk yok
        vec3 yer = mix(gokUfuk * vec3(0.62, 0.55, 0.44), gokOrta * 0.3, 0.3);
        gl_FragColor = vec4(mix(c, yer, smoothstep(0.03, -0.12, yon.y)) * ortam, 1.0);
        return;
      }
      if (yon.y > 0.0) {
        // Samanyolu: eğik bir kuşak boyunca gürültülü ışıltı
        vec3 eksen = normalize(vec3(0.55, 0.42, -0.72));
        float kusak = exp(-pow(dot(yon, eksen) * 3.6, 2.0));
        vec2 sp = yon.xz / (yon.y + 0.5);
        float toz = texture2D(gurultu, sp * 0.9).r * 1.3 - texture2D(gurultu, sp * 2.3 + 0.4).g * 0.55;
        c += gece * (1.0 - kapali) * kusak * max(0.0, toz) * vec3(0.10, 0.11, 0.17) * smoothstep(0.05, 0.4, yon.y);

        // Güneş diski ya da ay
        float ay = smoothstep(0.6, 0.95, gece);
        vec3 yan = normalize(cross(gokGunes, vec3(0.0, 1.0, 0.0))), ust = cross(yan, gokGunes);
        vec2 dp = vec2(dot(yon, yan), dot(yon, ust)) / mix(0.030, 0.038, ay);
        float r = length(dp), disk = (1.0 - smoothstep(0.93, 1.0, r)) * step(0.0, g) * smoothstep(0.7, 0.2, kapali);
        float leke = smoothstep(0.42, 0.62, texture2D(gurultu, dp * 0.09 + 0.2).r);
        vec3 ayYuz = vec3(0.95, 0.96, 1.0) * (1.25 - 0.45 * leke) * (1.0 - 0.25 * r * r);
        c = mix(c, mix(diskRenk * 9.0, ayYuz, ay), disk);

        // Yüksek ince bulutlar: gürültü düzlemi, güneşe doğru yoğunluk farkıyla aydınlanır
        vec2 p = yon.xz / (yon.y + 0.16) * 0.105 + zaman * vec2(0.0009, 0.0004);
        float o = ortu(p);
        float d = smoothstep(0.50 - 0.42 * kapali, 0.74 - 0.30 * kapali, o);
        if (d > 0.0) {
          float o2 = ortu(p + normalize(gokGunes.xz) * 0.018);
          float aydin = clamp(0.62 + (o - o2) * 5.0 - d * 0.18, 0.0, 1.0);
          vec3 b = mix(bulutGolge, bulutRenk, aydin) + gokHale * pow(max(g, 0.0), 10.0) * (1.0 - d) * 1.2;
          c = mix(c, b, d * 0.82 * smoothstep(0.015, 0.2, yon.y));
        }
      }
      c *= 1.0 + 0.016 * (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5); // renk basamağı görünmesin
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const kubbeMat = new THREE.ShaderMaterial({ uniforms: kubbeUniform, vertexShader: KUBBE_VS, fragmentShader: KUBBE_FS, side: THREE.BackSide, depthWrite: false });
  const kubbeGeo = new THREE.SphereGeometry(10, 32, 20);
  const kubbe = new THREE.Mesh(kubbeGeo, kubbeMat);
  kubbe.frustumCulled = false;
  kubbe.renderOrder = 900; // opak nesnelerden sonra: yalnızca görünen gökyüzü pikselleri hesaplanır
  kubbe.userData.her = true; // userData.her: 1905 görünümünde de çizilir (js/zaman.js)
  scene.add(kubbe);

  // Yıldızlar: farklı parlaklık ve renkte noktalar, hafif kırpışma
  const yildizMat = new THREE.ShaderMaterial({
    uniforms: { gece: kubbeUniform.gece, kapali: kubbeUniform.kapali, zaman: kubbeUniform.zaman, oran: { value: 1 } },
    vertexShader: `
      attribute vec4 tur;
      uniform float zaman, oran;
      varying vec3 vRenk;
      void main() {
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
        gl_Position = vec4(p.xy, p.w * 0.999998, p.w);
        gl_PointSize = (1.0 + tur.x * 2.4) * oran;
        float ufuk = smoothstep(0.02, 0.3, position.y / 10.0);
        vRenk = mix(vec3(0.75, 0.85, 1.2), vec3(1.2, 0.95, 0.75), tur.y) * (0.4 + 2.2 * tur.x) * ufuk * (0.8 + 0.2 * sin(zaman * (1.0 + tur.z * 3.0) + tur.w * 40.0));
      }`,
    fragmentShader: `
      uniform float gece, kapali;
      varying vec3 vRenk;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(vRenk * smoothstep(1.0, 0.2, r) * smoothstep(0.5, 1.0, gece) * (1.0 - kapali), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  });
  const yildizKonum = [], yildizTur = [];
  for (let i = 0; i < 1500; i++) {
    const a = rnd() * Math.PI * 2, y = rnd() * 0.98 + 0.01, r = Math.sqrt(1 - y * y);
    yildizKonum.push(Math.cos(a) * r * 10, y * 10, Math.sin(a) * r * 10);
    yildizTur.push(Math.pow(rnd(), 5), rnd(), rnd(), rnd());
  }
  const yildizGeo = new THREE.BufferGeometry();
  yildizGeo.setAttribute('position', new THREE.Float32BufferAttribute(yildizKonum, 3));
  yildizGeo.setAttribute('tur', new THREE.Float32BufferAttribute(yildizTur, 4));
  const yildizlar = new THREE.Points(yildizGeo, yildizMat);
  yildizlar.frustumCulled = false;
  yildizlar.renderOrder = -10;
  yildizlar.userData.her = true;
  scene.add(yildizlar);

  // ---------- Kümülüs bulutlar ----------
  // Her bulut kameraya dönük tek yüzey. Gölgelendirici onu üst üste binen yumuşak kürelerden kurar: kürelerin normali
  // güneşi yakalayan tepeyi ve gölgede kalan tabanı verir, gürültü kenarı pamuklaştırır.
  const bulutYay = Math.max(1, haritaR / 190); // harita büyüdükçe bulutlar da dışarı açılır
  const kumeler = [[-80, -190, 52], [10, -230, 60], [84, -200, 50], [180, -170, 56], [-90, 200, 54], [20, 230, 62], [110, 190, 50], [215, 60, 58], [230, -50, 64], [-230, 90, 58], [-260, -60, 66]].map(([x, y, h]) => ({
    konum: D(x * bulutYay, y * bulutYay, h), hiz: 0.5 + rnd() * 0.5, en: 34 + rnd() * 34, tohum: rnd(), uzak: 0
  }));
  const bulutGeo = new THREE.InstancedBufferGeometry();
  bulutGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  bulutGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const bulutYer = new THREE.InstancedBufferAttribute(new Float32Array(kumeler.length * 4), 4).setUsage(THREE.DynamicDrawUsage); // xyz, yarı genişlik
  const bulutTohum = new THREE.InstancedBufferAttribute(new Float32Array(kumeler.length), 1).setUsage(THREE.DynamicDrawUsage);
  bulutGeo.setAttribute('yer', bulutYer);
  bulutGeo.setAttribute('tohum', bulutTohum);
  const bulutMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({
      gurultu: kubbeUniform.gurultu, zaman: kubbeUniform.zaman, bulutRenk: kubbeUniform.bulutRenk, bulutGolge: kubbeUniform.bulutGolge,
      fogColor: { value: new THREE.Color() }, fogNear: { value: 0 }, fogFar: { value: 1 }
    }, gokUniform),
    vertexShader: `
      attribute vec4 yer;
      attribute float tohum;
      varying vec2 vUv;
      flat varying float vTohum; // ara değerlenirse son basamağı oynar, aşağıdaki sin() bunu büyütüp bulutu titretir
      varying float vSaydam, vTepeden;
      #include <fog_pars_vertex>
      void main() {
        vUv = position.xy;
        vTohum = tohum;
        vec4 mvPosition = viewMatrix * vec4(yer.xyz, 1.0);
        vSaydam = smoothstep(60.0, 150.0, -mvPosition.z);
        vTepeden = smoothstep(0.1, 0.6, normalize(cameraPosition - yer.xyz).y); // yukarıdan bakınca taban düz kesilmez
        mvPosition.xy += position.xy * yer.w * vec2(1.0, 0.5);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <common>
      uniform sampler2D gurultu;
      uniform float zaman;
      uniform vec3 bulutRenk, bulutGolge;
      varying vec2 vUv;
      flat varying float vTohum;
      varying float vSaydam, vTepeden;
      #include <fog_pars_fragment>
      void main() {
        vec2 t = vec2(vTohum * 7.3, vTohum * 3.1) + zaman * 0.0005, u = vUv * vec2(1.0, 0.5);
        vec4 g1 = texture2D(gurultu, u * 0.42 + t), g2 = texture2D(gurultu, mat2(0.8, 0.6, -0.6, 0.8) * u * 1.35 + t.yx);
        vec2 p = u + (vec2(g1.r, g1.b) - 0.5) * 0.16 + (vec2(g2.g, g2.r) - 0.55) * 0.09;
        // Küreler: ortadakiler iri, kenardakiler küçük; hepsi aynı tabana oturur
        float dolu = 0.0, top = 0.0;
        vec3 N = vec3(0.0);
        for (int i = 0; i < 7; i++) {
          float k = float(i), h = fract(sin(k * 12.9898 + vTohum * 78.233) * 43758.5453), x = (k - 3.0) / 3.0;
          float r = (0.30 - 0.17 * x * x) * (0.72 + 0.56 * h);
          vec2 m = vec2(x * 0.66 + (h - 0.5) * 0.12, mix(-0.24 + r * 0.85, (h - 0.5) * 0.32, vTepeden));
          vec2 q = (p - m) / r;
          float i2 = max(0.0, 1.0 - dot(q, q)), w = i2 * i2;
          dolu += w; top += w * i2;
          N += vec3(q, sqrt(i2) + 0.15) * w * i2;
        }
        float ayrinti = (g2.g - 0.55) * 0.5 + (g1.b - 0.5) * 0.35;
        float d = dolu + ayrinti * 0.42 - 0.10 - (1.0 - vTepeden) * smoothstep(-0.17, -0.27, p.y) * 0.8;
        float a = smoothstep(0.0, 0.55, d) * smoothstep(1.0, 0.8, max(abs(vUv.x), abs(vUv.y)));
        if (a < 0.004) discard;
        vec3 L = (viewMatrix * vec4(gokGunes, 0.0)).xyz;
        N = normalize(N + vec3((vec2(g1.g, g2.g) - 0.55) * 0.5 * top, 0.02));
        float aydin = clamp(0.42 + 0.56 * dot(N, L) + ayrinti * 0.8 + u.y * 0.62 * (1.0 - vTepeden) - 0.10 * vTepeden, 0.0, 1.0);
        vec3 c = mix(bulutGolge, bulutRenk, smoothstep(0.05, 0.95, aydin));
        c += gokHale * pow(max(0.0, dot(normalize(vSisYon), gokGunes)), 8.0) * (1.0 - a) * 0.8; // ışığa karşı parlayan kenar
        gl_FragColor = vec4(c, a * vSaydam * 0.94);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true
  });
  const bulutlar = new THREE.Mesh(bulutGeo, bulutMat);
  bulutlar.frustumCulled = false;
  bulutlar.renderOrder = 5;
  bulutlar.userData.her = true;
  scene.add(bulutlar);
  function bulutGuncelle(dt) {
    kumeler.forEach((k) => {
      k.konum.x += dt * k.hiz;
      if (k.konum.x > 300 * bulutYay) k.konum.x = -320 * bulutYay;
      k.uzak = k.konum.distanceToSquared(camera.position);
    });
    kumeler.sort((a, b) => b.uzak - a.uzak); // saydamlık için uzaktan yakına
    kumeler.forEach((k, i) => {
      bulutYer.setXYZW(i, k.konum.x, k.konum.y, k.konum.z, k.en);
      bulutTohum.setX(i, k.tohum);
    });
    bulutYer.needsUpdate = bulutTohum.needsUpdate = true;
  }

  // ---------- Yağmur ve kar ----------
  // Kamerayla gezen bir kutuda düşen çizgiler: tek çizim, doku yok. Yağış yokken hiç çizilmez.
  const DAMLA = window.matchMedia('(pointer: coarse)').matches ? 1600 : 4200, damlaVeri = new Float32Array(DAMLA * 8);
  for (let i = 0; i < DAMLA; i++) { const a = [Math.random(), Math.random(), Math.random()]; damlaVeri.set([a[0], a[1], a[2], 0, a[0], a[1], a[2], 1], i * 8); }
  const yagisGeo = new THREE.BufferGeometry();
  yagisGeo.setAttribute('damla', new THREE.BufferAttribute(damlaVeri, 4));
  yagisGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DAMLA * 6), 3));
  const yagisMat = new THREE.ShaderMaterial({
    uniforms: { zaman: kubbeUniform.zaman, yagis: { value: 0 }, kar: { value: 0 }, renk: { value: an.hemiUst } },
    vertexShader: `
      attribute vec4 damla;
      uniform float zaman, kar;
      varying float vAlfa;
      void main() {
        const vec3 K = vec3(40.0, 26.0, 40.0);
        float hiz = mix(0.95, 0.09, kar) * (0.8 + 0.4 * fract(damla.x * 7.0 + damla.z * 3.0));
        vec3 p = fract(damla.xyz + vec3(zaman * mix(0.05, 0.02, kar), -zaman * hiz, 0.0)) - 0.5;
        p.x += kar * sin(zaman * 0.9 + damla.x * 40.0) * 0.012;
        p *= K;
        p += damla.w * mix(vec3(-0.03, 0.5, 0.0), vec3(0.05, 0.10, 0.05), kar);
        float u = length(p);
        vAlfa = smoothstep(2.5, 7.0, u) * smoothstep(20.0, 13.0, u) * mix(1.0 - damla.w * 0.85, 1.0, kar);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0);
      }`,
    fragmentShader: `
      uniform float yagis, kar;
      uniform vec3 renk;
      varying float vAlfa;
      void main() {
        gl_FragColor = vec4(renk * 1.15 + 0.12 + kar * 0.35, vAlfa * yagis * mix(0.42, 0.9, kar));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false
  });
  const yagisAg = new THREE.LineSegments(yagisGeo, yagisMat);
  yagisAg.frustumCulled = false; yagisAg.renderOrder = 950; yagisAg.visible = false;
  scene.add(yagisAg);

  // ---------- Ortam haritası (yansımalar) ----------
  // Gökyüzünden üretilir; açılışta ve mod geçişi sırasında aralıklı yenilenir.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const ortamSahne = new THREE.Scene();
  const ortamMat = kubbeMat.clone();
  ortamMat.uniforms = Object.assign({}, kubbeUniform, { ortam: { value: 1 } });
  const ortamKubbe = new THREE.Mesh(kubbeGeo, ortamMat);
  ortamKubbe.frustumCulled = false;
  ortamSahne.add(ortamKubbe);
  let ortamHedef = null, ortamBekle = 0, ortamEski = true;
  function ortamYenile() {
    ortamMat.uniforms.ortam.value = an.ortam;
    const yeni = pmrem.fromScene(ortamSahne, 0, 0.1, 50);
    scene.environment = yeni.texture;
    if (ortamHedef) ortamHedef.dispose();
    ortamHedef = yeni;
  }
  renderer.domElement.addEventListener('webglcontextrestored', () => { ortamEski = true; });

  const geciste = () => ['isik', 'kapali', 'yagis', 'sis'].some((k) => Math.abs(an[k] - hedef[k]) > 0.004);
  function modUygula() {
    an.gunesYon.toArray(ortak.gunes);
    an.hale.toArray(ortak.hale);
    ortak.hava[2] = an.bulutKes;
    scene.fog.color.copy(an.ufuk);
    gunes.color.copy(an.gunes);
    gunes.intensity = an.gunesSiddet;
    gok.color.copy(an.hemiUst);
    gok.groundColor.copy(an.hemiAlt);
    gok.intensity = an.hemiSiddet;
    kubbeUniform.gece.value = an.isik;
    kubbeUniform.kapali.value = an.kapali;
    yagisMat.uniforms.yagis.value = an.yagis; yagisMat.uniforms.kar.value = an.kar;
    yagisAg.visible = an.yagis > 0.02;
  }
  function modGecis(k) {
    RENKLER.forEach((ad) => an[ad].lerp(hedef[ad], k));
    SAYILAR.forEach((ad) => { an[ad] += (hedef[ad] - an[ad]) * k; });
    an.gunesYon.lerp(hedef.gunesYon, k).normalize();
    modUygula();
  }
  modUygula();

  B.gok = {
    glsl: GOK_RENGI, uniforms: gokUniform, gurultu,
    gunesRenk: gunes.color,
    get gunesSiddet() { return gunes.intensity; },
    get ortamRenk() { return gok.color; },
    // Kalite ayarı (goruntu.js) gölge haritasının çözünürlüğünü buradan değiştirir
    golgeBoyu: function (n) {
      if (gunes.shadow.mapSize.x === n) return;
      gunes.shadow.mapSize.set(n, n);
      if (gunes.shadow.map) { gunes.shadow.map.dispose(); gunes.shadow.map = null; }
      golge.R = 0;
    },
    noktaOrani: function (p) { yildizMat.uniforms.oran.value = p; }
  };

  let bitti = true;
  return {
    suRenk: an.su,
    get isik() { return an.isik; },
    // Mod geçişi sürüyor mu (gölge haritası her kare yenilensin diye)
    get geciste() { return geciste(); },
    get yagmur() { return an.yagis * (1 - an.kar); },
    // hemen: geçiş beklenmeden (açılışta)
    modSec: function (ad, hemen) { modAdi = ad; hedef = hazir[ad] || hazir.gunduz; bitti = false; if (hemen) modGecis(1); },
    // "Şimdi" modunun saati ve havası (js/hava.js): { faz, kapali, yagis, kar, sis }
    havaAyarla: function (h) { hazir.simdi = havaUygula(modHazirla(MODLAR[h.faz]), h); if (modAdi === 'simdi') { hedef = hazir.simdi; bitti = false; } },
    guncelle: function (dt, t) {
      kubbeUniform.zaman.value = t;
      ortak.hava[0] = -t * 0.012; ortak.hava[1] = t * 0.004;
      ortak.hava[3] = an.pus / (1 + Math.max(0, camera.position.y) * 0.006);
      if (!bitti) {
        const suruyor = geciste();
        modGecis(suruyor ? 1 - Math.exp(-dt * 3) : 1);
        ortamBekle -= dt;
        if (!suruyor) { bitti = true; ortamEski = true; } else if (ortamBekle <= 0) { ortamBekle = 0.25; ortamEski = true; }
      }
      if (ortamEski) { ortamEski = false; ortamYenile(); }
      sisGuncelle();
      golgeGuncelle();
      bulutGuncelle(dt);
    }
  };
  };
})();
