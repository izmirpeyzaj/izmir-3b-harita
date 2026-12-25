// Son görüntü işleme: HDR çizim, ortam örtmesi (SSAO), parıltı (bloom), ton eşleme ve kalite ayarı.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  IZ.kur = IZ.kur || {};

  // Ton eşleme: ACES eğrisi, yarı yarıya parlaklık üzerinden uygulanarak renklerin solması ve kayması önlenir;
  // ardından hafif kontrast ve doygunluk. three'nin özel ton eşleme yuvasına konur, böylece ekrana doğrudan
  // çizimde (düşük kalite) malzemeler, son geçişte ise birleştirme gölgelendiricisi aynı işlevi kullanır.
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
    vec3 CustomToneMapping( vec3 color ) {
      const vec3 PARLAKLIK = vec3( 0.2126, 0.7152, 0.0722 );
      vec3 kanal = ACESFilmicToneMapping( color );
      float p = max( dot( color, PARLAKLIK ), 1e-4 );
      vec3 oranli = color * ( dot( ACESFilmicToneMapping( vec3( p ) ), PARLAKLIK ) / p );
      vec3 c = mix( kanal, min( oranli, vec3( 1.0 ) ), 0.3 );
      float g = dot( c, PARLAKLIK );
      c = saturate( mix( vec3( g ), c, 1.03 ) );
      c = mix( c, c * c * ( 3.0 - 2.0 * c ), 0.3 ); // hafif S eğrisi: koyular oturur, açıklar parlar
      return c * mix( vec3( 0.995, 0.995, 1.01 ), vec3( 1.015, 0.995, 0.975 ), smoothstep( 0.0, 0.45, g ) ); // soğuk gölge, sıcak ışık
    }`);

  const TAM_VS = 'varying vec2 vUv;\nvoid main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const gecisler = []; // açılışta önden derlenir (hazirla)
  const gecis = (uniforms, fs, ek) => gecisler[gecisler.push(new THREE.ShaderMaterial(Object.assign({ uniforms, vertexShader: TAM_VS, fragmentShader: 'varying vec2 vUv;\n' + fs, depthTest: false, depthWrite: false }, ek))) - 1];

  // piksel: en çok piksel oranı. Kare hızına göre otomatik kademe inişini sahne.js yönetir (kaliteIzle).
  // hafif: zayıf telefon. golgeAra: kaç karede bir gölge yenilenir; ayrinti: çizilen en küçük parçanın ekrandaki boyu;
  // agac: çizilen ağaç oranı; uzakMekan: bu boydan (piksel) küçük görünen katalog modelleri çizilmez.
  const KALITE = {
    yuksek: { piksel: 1.5, golge: 4096, ssao: true, parilti: true },
    orta: { piksel: 1.25, golge: 2048, ssao: false, parilti: true },
    dusuk: { piksel: 0.8, golge: 2048, ssao: false, parilti: false },
    hafif: { piksel: 1, golge: 1024, ssao: false, parilti: false, golgeAra: 18, ayrinti: 7, agac: 0.6, uzakMekan: 14 }
  };
  if (window.matchMedia('(pointer: coarse)').matches) KALITE.dusuk.piksel = 1; // telefonda ekran küçük, 0,8 bulanık kalır

  IZ.kur.goruntu = function (B) {
    const { scene, camera, renderer } = B;
    renderer.toneMapping = THREE.CustomToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.info.autoReset = false; // sayaçlar bütün geçişlerin toplamını göstersin
    const hdrVar = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));

    let kalite = 'yuksek', en = window.innerWidth, boy = window.innerHeight, h = null;
    // ---------- Geçiş gölgelendiricileri ----------
    const tamSahne = new THREE.Scene(), tamKamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const ucgen = new THREE.BufferGeometry();
    ucgen.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    const levha = new THREE.Mesh(ucgen, null);
    levha.frustumCulled = false;
    tamSahne.add(levha);
    function calistir(mat, hedef) {
      levha.material = mat;
      renderer.setRenderTarget(hedef);
      renderer.render(tamSahne, tamKamera);
    }

    // Ortam örtmesi: derinlikten görüş uzayı konumu ve normal, sarmal 8 örnek
    const ssao = gecis({ derinlik: { value: null }, piksel: { value: new THREE.Vector2() }, iz: { value: new THREE.Vector2() }, yakinUzak: { value: new THREE.Vector2() } }, `
      uniform sampler2D derinlik;
      uniform vec2 piksel, iz, yakinUzak;
      float z(vec2 uv) { float d = textureLod(derinlik, uv, 0.0).x; return yakinUzak.x * yakinUzak.y / max(1e-4, yakinUzak.y - d * (yakinUzak.y - yakinUzak.x)); }
      vec3 yer(vec2 uv) { float d = z(uv); return vec3((uv * 2.0 - 1.0) * iz * d, -d); }
      void main() {
        vec3 P = yer(vUv);
        float uzak = -P.z;
        if (uzak > 420.0) { gl_FragColor = vec4(1.0, uzak / 1200.0, 0.0, 1.0); return; }
        vec3 sa = yer(vUv + vec2(piksel.x, 0.0)) - P, so = P - yer(vUv - vec2(piksel.x, 0.0));
        vec3 yu = yer(vUv + vec2(0.0, piksel.y)) - P, as = P - yer(vUv - vec2(0.0, piksel.y));
        vec3 N = normalize(cross(abs(sa.z) < abs(so.z) ? sa : so, abs(yu.z) < abs(as.z) ? yu : as));
        float cap = clamp(uzak * 0.022, 0.7, 4.0);
        vec2 ekran = cap / (iz * uzak) * 0.5;
        float don = 6.2831 * fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
        float t = 0.0;
        for (int i = 0; i < 8; i++) {
          float k = (float(i) + 0.5) / 8.0, a = don + float(i) * 2.399963;
          vec3 v = yer(vUv + vec2(cos(a), sin(a)) * k * ekran) - P;
          float vv = dot(v, v);
          t += max(0.0, dot(v, N) - 0.012 * cap - uzak * 0.0006) / (vv + 0.02 * cap) * cap * smoothstep(cap * cap * 2.2, cap * cap * 0.6, vv);
        }
        float ortme = clamp(1.0 - t * 0.19, 0.0, 1.0);
        gl_FragColor = vec4(mix(ortme, 1.0, smoothstep(180.0, 420.0, uzak)), uzak / 1200.0, 0.0, 1.0);
      }`);
    const ssaoYumusat = gecis({ kaynak: { value: null }, adim: { value: new THREE.Vector2() } }, `
      uniform sampler2D kaynak;
      uniform vec2 adim;
      void main() {
        vec4 o = texture2D(kaynak, vUv);
        float t = 0.0, a = 0.0;
        for (int i = -2; i <= 2; i++) {
          vec4 s = textureLod(kaynak, vUv + adim * float(i), 0.0);
          float w = max(0.0, 1.0 - abs(s.y - o.y) / (0.0009 + o.y * 0.012));
          t += s.x * w; a += w;
        }
        gl_FragColor = vec4(t / a, o.y, 0.0, 1.0);
      }`);

    // Parıltı: yumuşak eşik, sonra küçülte küçülte ve büyülte büyülte bulanıklaştırma
    const esik = gecis({ kaynak: { value: null }, piksel: { value: new THREE.Vector2() }, sinir: { value: 1 } }, `
      uniform sampler2D kaynak;
      uniform vec2 piksel;
      uniform float sinir;
      vec4 al(vec2 o) {
        vec3 c = min(texture2D(kaynak, vUv + o * piksel).rgb, vec3(24.0));
        float p = max(c.r, max(c.g, c.b)), k = max(0.0, p - sinir);
        k = k * k / (k + 0.35);
        c *= k / max(p, 1e-4);
        float w = 1.0 / (1.0 + p); // tek parlak pikselin titremesini bastırır
        return vec4(c * w, w);
      }
      void main() {
        vec4 t = al(vec2(-1.0, -1.0)) + al(vec2(1.0, -1.0)) + al(vec2(-1.0, 1.0)) + al(vec2(1.0, 1.0));
        gl_FragColor = vec4(t.rgb / t.w, 1.0);
      }`);
    const kucult = gecis({ kaynak: { value: null }, piksel: { value: new THREE.Vector2() } }, `
      uniform sampler2D kaynak;
      uniform vec2 piksel;
      void main() {
        vec3 c = texture2D(kaynak, vUv).rgb * 4.0;
        c += texture2D(kaynak, vUv + piksel * vec2(-1.0, -1.0)).rgb + texture2D(kaynak, vUv + piksel * vec2(1.0, -1.0)).rgb;
        c += texture2D(kaynak, vUv + piksel * vec2(-1.0, 1.0)).rgb + texture2D(kaynak, vUv + piksel).rgb;
        gl_FragColor = vec4(c / 8.0, 1.0);
      }`);
    const buyult = gecis({ kaynak: { value: null }, piksel: { value: new THREE.Vector2() }, guc: { value: 1 } }, `
      uniform sampler2D kaynak;
      uniform vec2 piksel;
      uniform float guc;
      void main() {
        vec3 c = texture2D(kaynak, vUv + piksel * vec2(-1.0, 0.0)).rgb + texture2D(kaynak, vUv + piksel * vec2(1.0, 0.0)).rgb;
        c += texture2D(kaynak, vUv + piksel * vec2(0.0, -1.0)).rgb + texture2D(kaynak, vUv + piksel * vec2(0.0, 1.0)).rgb;
        c += 2.0 * (texture2D(kaynak, vUv + piksel * vec2(-0.5, -0.5)).rgb + texture2D(kaynak, vUv + piksel * vec2(0.5, -0.5)).rgb);
        c += 2.0 * (texture2D(kaynak, vUv + piksel * vec2(-0.5, 0.5)).rgb + texture2D(kaynak, vUv + piksel * vec2(0.5, 0.5)).rgb);
        gl_FragColor = vec4(c / 12.0 * guc, 1.0);
      }`, { blending: THREE.AdditiveBlending, transparent: true });

    const son = gecis({ kaynak: { value: null }, parilti: { value: null }, ortme: { value: null }, ortmeGuc: { value: 0 }, pariltiGuc: { value: 0 }, bolme: { value: 0 } }, `
      uniform sampler2D kaynak, parilti, ortme;
      uniform float ortmeGuc, pariltiGuc, bolme;
      void main() {
        vec3 c = texture2D(kaynak, vUv).rgb;
        float p = dot(c, vec3(0.2126, 0.7152, 0.0722));
        // Örtme gölgede belirgin, güneşte ve parlayan yüzeylerde hafif
        float o = mix(1.0, texture2D(ortme, vUv).x, ortmeGuc * mix(1.0, 0.7, smoothstep(0.4, 1.6, p)));
        c *= mix(vec3(o), vec3(1.0), 0.12 * vec3(1.0, 0.55, 0.3) * (1.0 - o));
        c += texture2D(parilti, vUv).rgb * pariltiGuc;
        vec2 k = vUv - 0.5;
        c *= 1.0 - 0.42 * dot(k, k); // vinyet
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Bölme çizgisinin solu (geçmiş): hafif solgun ve sıcak
        if (vUv.x < bolme) gl_FragColor.rgb = mix(gl_FragColor.rgb, dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)) * vec3(1.1, 1.0, 0.82), 0.4);
        // Yumuşak geçişlerde bantlaşmayı önleyen çok hafif kumlanma
        gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
      }`);
    const bos = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    bos.needsUpdate = true;

    // ---------- Çizim hedefleri ----------
    const ADIM = 5;
    function hedefleriSil() {
      if (!h) return;
      h.renk.depthTexture.dispose();
      [h.renk, h.oA, h.oB].concat(h.parilti).forEach((r) => r && r.dispose());
      h = null;
    }
    function hedefleriKur(w, y, ssaoVar) {
      // 32 bitlik HDR biçimi (saydamlık kanalı yok): 64 bitliğin yarı bant genişliği. Desteklenmezse RGBA yarım kayan nokta.
      const bicim = renderer.extensions.has('EXT_color_buffer_float') ? { type: THREE.HalfFloatType, format: 'RGB', internalFormat: 'R11F_G11F_B10F' } : { type: THREE.HalfFloatType };
      const hdr = Object.assign({ depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, bicim);
      const derinlik = new THREE.DepthTexture(w, y, THREE.UnsignedIntType);
      h = { renk: new THREE.WebGLRenderTarget(w, y, Object.assign({ samples: 4, depthTexture: derinlik }, bicim)), parilti: [], oA: null, oB: null };
      const yari = (v, k) => Math.max(1, Math.round(v / Math.pow(2, k)));
      for (let i = 1; i <= ADIM; i++) h.parilti.push(new THREE.WebGLRenderTarget(yari(w, i), yari(y, i), hdr));
      if (ssaoVar) {
        const o = { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
        h.oA = new THREE.WebGLRenderTarget(yari(w, 1), yari(y, 1), o);
        h.oB = h.oA.clone();
      }
    }
    function uygula() {
      const k = KALITE[kalite], p = Math.min(window.devicePixelRatio || 1, k.piksel);
      renderer.setPixelRatio(p);
      renderer.setSize(en, boy, false);
      B.gok.golgeBoyu(Math.min(k.golge, renderer.capabilities.maxTextureSize));
      B.gok.noktaOrani(Math.max(1, p));
      hedefleriSil();
      if (k.parilti && hdrVar) hedefleriKur(Math.max(1, Math.floor(en * p)), Math.max(1, Math.floor(boy * p)), k.ssao);
    }

    // Zaman yolculuğu (js/zaman.js) açıkken aynı kameradan iki dönem yan yana çizilir
    let bekle = 0; // malzemeler derlenirken çizim durur
    const sahneCiz = (hedef) => (IZ.ciftCizim ? IZ.ciftCizim.ciz(hedef) : renderer.render(scene, camera));

    function islemliCiz(isik) {
      const w = h.renk.width, y = h.renk.height, eskiTemizle = renderer.autoClear;
      renderer.setRenderTarget(h.renk);
      sahneCiz(h.renk);
      renderer.autoClear = false;
      if (h.oA) {
        const u = ssao.uniforms, ty = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
        u.derinlik.value = h.renk.depthTexture;
        u.piksel.value.set(1 / h.oA.width, 1 / h.oA.height);
        u.iz.value.set(ty * camera.aspect, ty);
        u.yakinUzak.value.set(camera.near, camera.far);
        calistir(ssao, h.oA);
        ssaoYumusat.uniforms.kaynak.value = h.oA.texture;
        ssaoYumusat.uniforms.adim.value.set(1 / h.oA.width, 0);
        calistir(ssaoYumusat, h.oB);
        ssaoYumusat.uniforms.kaynak.value = h.oB.texture;
        ssaoYumusat.uniforms.adim.value.set(0, 1 / h.oA.height);
        calistir(ssaoYumusat, h.oA);
      }
      const P = h.parilti;
      esik.uniforms.kaynak.value = h.renk.texture;
      esik.uniforms.piksel.value.set(1 / w, 1 / y);
      esik.uniforms.sinir.value = 1.5 - 0.75 * isik;
      calistir(esik, P[0]);
      for (let i = 1; i < P.length; i++) {
        kucult.uniforms.kaynak.value = P[i - 1].texture;
        kucult.uniforms.piksel.value.set(1 / P[i - 1].width, 1 / P[i - 1].height);
        calistir(kucult, P[i]);
      }
      for (let i = P.length - 1; i > 0; i--) {
        buyult.uniforms.kaynak.value = P[i].texture;
        buyult.uniforms.piksel.value.set(1 / P[i].width, 1 / P[i].height);
        buyult.uniforms.guc.value = 0.85;
        calistir(buyult, P[i - 1]);
      }
      const s = son.uniforms;
      s.kaynak.value = h.renk.texture;
      s.parilti.value = P[0].texture;
      s.pariltiGuc.value = 0.16 + 0.10 * isik;
      s.ortme.value = h.oA ? h.oA.texture : bos;
      s.ortmeGuc.value = h.oA ? 0.9 : 0;
      s.bolme.value = IZ.ciftCizim ? IZ.ciftCizim.bolme : 0;
      calistir(son, null);
      renderer.autoClear = eskiTemizle;
    }

    return {
      get kalite() { return kalite; },
      get ayar() { return Object.assign({ golgeAra: 6, ayrinti: 3.2, agac: 1, uzakMekan: 0 }, KALITE[kalite]); },
      kaliteSec: function (ad) {
        if (!KALITE[ad]) return;
        kalite = ad;
        uygula();
      },
      // Çizim hedefi değişiyorsa (parıltılı <-> parıltısız) bütün malzemeler yeni bir gölgelendirici ister. Hepsi arka planda derlenir,
      // geçiş ondan sonra olur; yoksa telefonda harita saniyelerce donar.
      kaliteGec: async function (ad) {
        if (!KALITE[ad] || !!(KALITE[ad].parilti && hdrVar) === !!h) { this.kaliteSec(ad); return; }
        const hedef = h ? null : new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), once = new Set(renderer.info.programs), eski = renderer.getRenderTarget();
        renderer.setRenderTarget(hedef);
        renderer.compile(scene, camera);
        renderer.setRenderTarget(eski);
        const yeni = renderer.info.programs.filter((p) => !once.has(p)), bas = performance.now();
        while (performance.now() - bas < 45000 && yeni.some((p) => p.isReady && !p.isReady())) await new Promise((r) => setTimeout(r, 120));
        if (hedef) hedef.dispose();
        this.kaliteSec(ad);
      },
      boyut: function (w, y) { en = w; boy = y; uygula(); },
      // Sahne malzemelerini ana iş parçacığını bekletmeden derler. Hedef, çizimdekiyle aynı olmalı: renk uzayı programa girer.
      hazirla: async function () {
        this.derle();
        renderer.setRenderTarget(h ? h.renk : null);
        const bitti = [renderer.compileAsync(scene, camera)];
        // Tam ekran geçişleri de önden derlenir; yoksa ilk kare hepsini tek tek bekler
        if (h) gecisler.forEach((m) => {
          levha.material = m;
          renderer.setRenderTarget(m === son ? null : h.parilti[0]);
          bitti.push(renderer.compileAsync(tamSahne, tamKamera));
        });
        renderer.setRenderTarget(null);
        await Promise.all(bitti);
      },
      // Malzemeler değişince (oyunlardaki saydamlaşma) yenileri arka planda derlenir; bu sırada son kare ekranda kalır, sayfa donmaz
      get mesgul() { return bekle > 0; },
      yenidenDerle: async function () {
        const once = new Set(renderer.info.programs);
        bekle++;
        try {
          this.derle();
          const yeni = renderer.info.programs.filter((p) => !once.has(p)), bas = performance.now();
          while (performance.now() - bas < 45000 && yeni.some((p) => p.isReady && !p.isReady())) await new Promise((r) => setTimeout(r, 60));
        } finally { bekle--; }
      },
      // O ana kadar sahneye konan malzemelerin derlemesini başlatır; sürücü, modeller kurulurken arka planda derler
      derle: function () {
        renderer.debug.checkShaderErrors = false; // hata sorgusu derlemeyi beklemeye zorlar
        const eski = renderer.getRenderTarget();
        renderer.setRenderTarget(h ? h.renk : null);
        renderer.compile(scene, camera);
        renderer.setRenderTarget(eski);
      },
      ciz: function (dt, t, isik) {
        if (bekle) return;
        renderer.info.reset();
        if (h) islemliCiz(isik); else { renderer.setRenderTarget(null); sahneCiz(null); }
      }
    };
  };
})();
