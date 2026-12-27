// Sahne: zemin, körfez, dolgu şehir dokusu, ışık modları ve etkileşim.
// Kurulum adım adım yürür: adımlar arasında sayfa nefes alır (açılış canlandırması akar, telefon "yanıt vermiyor" demez).
(async function () {
  const THREE = window.THREE;
  const IZ = window.IZ;

  // Arayüz simgesi: index.html'deki <symbol id="i-..."> setinden
  const SVGNS = 'http://www.w3.org/2000/svg';
  IZ.ikon = function (ad) {
    const s = document.createElementNS(SVGNS, 'svg'), u = document.createElementNS(SVGNS, 'use');
    s.setAttribute('class', 'ikon');
    s.setAttribute('aria-hidden', 'true');
    u.setAttribute('href', '#i-' + ad);
    s.appendChild(u);
    return s;
  };

  // Soluk: ana iş parçacığını bir an bırakır. dolduMu: son soluktan beri 60 ms geçtiyse doğru
  const kanal = new MessageChannel(), bekleyenler = [];
  let solukT = performance.now();
  kanal.port1.onmessage = () => { solukT = performance.now(); const f = bekleyenler.shift(); if (f) f(); };
  const soluk = () => new Promise((r) => { bekleyenler.push(r); kanal.port2.postMessage(0); }), dolduMu = () => performance.now() - solukT > 60;

  // ---------- Temel kurulum ----------
  const tuval = document.getElementById('sahne');
  const renderer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // gölge haritası birkaç karede bir yenilenir (bkz. kare())

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#bfe6f7');
  scene.fog = new THREE.Fog('#bfe6f7', 330, 760);

  const camera = new THREE.PerspectiveCamera(40, 1, 1, 1200);
  const DAR_KAYMA = window.innerWidth * 5 <= window.innerHeight * 4 ? 24.5 : 0; // dik ekranda ilk bakış güneye kayar ki Saat Kulesi kadrajda kalsın (açılış filminin son karesi)
  camera.position.set(-88, 58, -12 + DAR_KAYMA);
  const controls = new window.OrbitControls(camera, tuval);
  controls.target.set(0, 0, -22 + DAR_KAYMA);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI / 2.15;
  controls.minDistance = 10;
  // Harita alışkanlığı: sol tuşla sürükleyince kaydırır, sağ tuşla döndürür; tekerlek imlecin altına yakınlaşır.
  // Dokunmatikte tek parmak kaydırır, iki parmak yakınlaştırır ve döndürür.
  controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
  controls.screenSpacePanning = false;
  controls.zoomToCursor = true;
  controls.panSpeed = 1.1;
  controls.update();

  let goruntu = null;
  function boyutla() {
    const w = window.innerWidth, h = window.innerHeight;
    if (goruntu) goruntu.boyut(w, h); else renderer.setSize(w, h, false);
    camera.aspect = w / h;
    controls.maxDistance = Math.max(620, 610 / camera.aspect); // bütün il kadraja sığar
    if (camera.view && camera.view.enabled) camera.setViewOffset(w, h, camera.view.offsetX, camera.view.offsetY, w, h);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', boyutla);
  boyutla();

  // Harita (x doğu, y kuzey) -> dünya koordinatı
  const D = (x, y, h) => new THREE.Vector3(x, h || 0, -y);
  // ---------- Kara ve körfez (gerçek coğrafyadan üretilen js/cografya.js) ----------
  const COG = IZ.COG;
  // Yerlerin konumu ve denize bakan modellerin dönüşü coğrafya verisinden gelir.
  // [modelin denize bakan yerel ekseni, kıyıdan denize doğru kaydırma]
  const DENIZ_EKSENI = {
    'konak-pier': ['-x', 7.6], 'pasaport': ['-x', 3.6], 'karsiyaka-iskele': ['+z', 0], 'bostanli': ['+z', 0], 'kus-cenneti': ['+z', 0],
    'deniz-muzesi': ['-z', 0], 'sahilevleri': ['-z', 0], 'ataturk-aniti': ['-z', 0], 'ataturk-muzesi': ['-z', 0], 'latife-kosku': ['-z', 0], 'zubeyde-hanim': ['-z', 0],
    'foca': ['+z', 1.5], 'cesme-kalesi': ['+z', 0], 'siren-kayaliklari': ['+z', 2.5], 'sigacik-kalesi': ['+z', 1], 'urla-klazomenai': ['+z', 1], 'candarli-kalesi': ['+z', 0]
  };
  // Tepenin eteğine yaslanan yerler: model en yakın tepeye doğru bu kadar kaydırılır, sırtını tepeye verir (ön yüzü yerel +z).
  // Dolgu yapılar ve kent zemini kaydırmadan önceki konuma göre kurulur (v.dolgu, bkz. dolguKonum); yeni çevresini js/sehir.js açar.
  const ETEKTE = { 'nasreddin-hoca-cocuk-kultur-bilim-merkezi': 3.9 };
  IZ.YERLER.forEach((v) => {
    const k = COG.konum[v.id];
    if (!k) return;
    v.konum = [k[0], k[1]];
    delete v.donus;
    const e = DENIZ_EKSENI[v.id] || (v.tur === 'sahil' || v.tur === 'marina' ? ['+z', 1.2] : null), n = COG.yon[v.id];
    if (e && n) {
      const wx = n[0], wz = -n[1]; // harita (x doğu, y kuzey) -> dünya (x, z = -y)
      v.donus = e[0] === '+z' ? Math.atan2(wx, wz) : e[0] === '-z' ? Math.atan2(-wx, -wz) : Math.atan2(wz, -wx);
      v.konum = [k[0] + n[0] * e[1], k[1] + n[1] * e[1]];
    }
    const kay = ETEKTE[v.id];
    if (kay && COG.tepeler.length) {
      const ayak = (t) => Math.hypot(t[0] - k[0], t[1] - k[1]) - t[2], t = COG.tepeler.reduce((a, b) => (ayak(b) < ayak(a) ? b : a));
      const L = Math.hypot(t[0] - k[0], t[1] - k[1]) || 1, ux = (t[0] - k[0]) / L, uy = (t[1] - k[1]) / L;
      v.dolgu = [k[0], k[1]];
      v.konum = [k[0] + ux * kay, k[1] + uy * kay];
      v.donus = Math.atan2(-ux, uy); // ön yüz tepeden öteye bakar
    }
  });
  const [KX0, KY0, KX1, KY1] = COG.kutu; // merkez harita: ayrıntılı kent, oyunlar
  const [DX0, DY0, DX1, DY1] = COG.dis.kutu; // bütün il: kamera, küçük harita, dış arazi (js/dis.js)
  // Arazi ızgarası (1 birimlik hücreler): 0 deniz, 1-10 ilçe (IZ.ILCELER sırası), 11 diğer kara
  const araziIzgara = COG.arazi.satir.map((s) => {
    const r = new Uint8Array(COG.arazi.en);
    let i = 0;
    s.replace(/(\d+)([a-l])/g, (_, n, k) => { r.fill(k.charCodeAt(0) - 97, i, i + +n); i += +n; return ''; });
    return r;
  });
  function araziKodu(x, y) {
    const i = Math.floor(x - COG.arazi.x0), j = Math.floor(y - COG.arazi.y0);
    return i >= 0 && j >= 0 && i < COG.arazi.en && j < COG.arazi.boy ? araziIzgara[j][i] : 0;
  }
  const icinde = (x, y) => araziKodu(x, y) > 0;
  // Çevresindeki 17x17 hücrenin tümü kara olan hücreler (birikimli toplamla): kıyıdan uzakta nokta nokta bakılmaz
  const IC = 8, icKara = (() => {
    const en = COG.arazi.en, boy = COG.arazi.boy, t = new Uint32Array((en + 1) * (boy + 1)), r = new Uint8Array(en * boy);
    for (let j = 0; j < boy; j++) for (let i = 0, s = 0; i < en; i++) { if (araziIzgara[j][i]) s++; t[(j + 1) * (en + 1) + i + 1] = t[j * (en + 1) + i + 1] + s; }
    const al = (i, j) => t[j * (en + 1) + i], tam = (2 * IC + 1) ** 2;
    for (let j = IC; j < boy - IC; j++) for (let i = IC; i < en - IC; i++) if (al(i + IC + 1, j + IC + 1) - al(i - IC, j + IC + 1) - al(i + IC + 1, j - IC) + al(i - IC, j - IC) === tam) r[j * en + i] = 1;
    return r;
  })();
  function karada(x, y, pay) {
    if (!icinde(x, y)) return false;
    if (pay <= IC && icKara[Math.floor(y - COG.arazi.y0) * COG.arazi.en + Math.floor(x - COG.arazi.x0)]) return true;
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      if (!icinde(x + Math.cos(a) * pay, y + Math.sin(a) * pay)) return false;
    }
    return true;
  }

  // ---------- Modüller ----------
  // B: modüllerin paylaştığı bağlam. Her modül IZ.kur.<ad>(B) ile kurulur ve { guncelle } döndürür.
  function rastgeleUret(tohum) {
    return function () {
      tohum |= 0; tohum = (tohum + 0x6d2b79f5) | 0;
      let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Yakındaki öğeler: listeyi kare hücrelere böler; dönen işlev (x, y) çevresinde en az `hucre` uzaklığa kadarkileri verir
  function izgara(liste, hucre, konum) {
    const m = new Map(), no = (i, j) => (i + 4096) * 8192 + j + 4096;
    liste.forEach((o) => { const [x, y] = konum(o), k = no(Math.floor(x / hucre), Math.floor(y / hucre)); if (m.has(k)) m.get(k).push(o); else m.set(k, [o]); });
    return (x, y, olur) => {
      const a = Math.floor(x / hucre), b = Math.floor(y / hucre);
      for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const h = m.get(no(i, j)); if (h && h.some(olur)) return true; }
      return false;
    };
  }
  const yasaklar = []; // dolgu binaların giremeyeceği daireler
  const agaclar = [], lambalar = [];
  const konumlar = new Map(IZ.YERLER.map((v) => [v.id, v.konum])), yerKonum = (id) => konumlar.get(id);
  // Kent dokusunun kurulduğu konum: eteğe kaydırılan yerlerde kaydırmadan önceki yer. Böylece dolgu yapıların rastgele düzeni değişmez
  const dolguKonum = (v) => v.dolgu || v.konum;
  const B = {
    scene, camera, controls, renderer, D, COG, KX0, KY0, KX1, KY1, araziKodu, icinde, karada, yasaklar, agaclar, lambalar, yerKonum, dolguKonum,
    izgara, PARK: yerKonum('kulturpark'), MEYDAN: yerKonum('saat-kulesi'), rnd: rastgeleUret(11), soluk, dolduMu
  };
  const gokyuzu = IZ.kur.gokyuzu(B);
  if (IZ.hava) IZ.hava.bagla(gokyuzu); // harita İzmir'in o anki saatiyle ve havasıyla açılır
  goruntu = IZ.kur.goruntu(B);
  boyutla();
  gokyuzu.guncelle(0.001, 0); // ortam haritası hazır olsun: gölgelendirici programları ona göre derlenir
  await soluk();
  const zemin = IZ.kur.zemin(B);
  await soluk();
  B.caddeyeUzaklik = zemin.caddeyeUzaklik;
  B.yolaYakin = zemin.yolaYakin;
  const su = IZ.kur.su(B);
  B.kiyiUzakligi = su.kiyiUzakligi;
  goruntu.derle();
  await soluk();
  IZ.gurur.yerAyir(yasaklar, agaclar); // Hükümet Konağı'nın yeri (js/gurur.js)
  // Kent dokusunun rastgele dizisi sabit bir yerden başlar: gökyüzü ya da su değişince binalar (ve taksi yol ağı) yer değiştirmesin
  B.rnd = rastgeleUret((11 + Math.imul(31005, 0x6d2b79f5)) | 0);
  const sehir = await IZ.kur.sehir(B);
  await soluk();
  const dis = IZ.kur.dis(B);
  await soluk();
  const tasitlar = IZ.kur.tasitlar(B);
  goruntu.derle();
  await soluk();

  // ---------- Yerler: modeller, iğneler, etiketler ----------
  const etiketKatmani = document.getElementById('etiketler');
  const semtler = COG.semtler.concat(COG.dis.semtler).map(([ad, x, y], i) => {
    const el = document.createElement('div');
    el.className = 'semt' + (ad === 'KÖRFEZ' ? ' su' : '');
    el.textContent = ad;
    etiketKatmani.appendChild(el);
    return { el, ad, dis: i >= COG.semtler.length, nokta: D(x, y, 0.5), acik: null, ex: 0, ey: 0, yx: NaN, yy: NaN };
  });
  // Küçük semt adları (js/semtler.js SEMT_ADLARI): her ad, haritada o semtte duran yerlerin ortasına yazılır
  (IZ.SEMT_ADLARI || []).forEach((ad) => {
    const l = IZ.YERLER.filter((y) => y.konum && String(y.semt || '').replace(/\s*\([^)]*\)/g, '').split(',')[0].trim() === ad);
    if (!l.length) return;
    const el = document.createElement('div'), yazi = ad.toLocaleUpperCase('tr'), orta = (i) => l.reduce((t, y) => t + y.konum[i], 0) / l.length;
    el.className = 'semt kucuk';
    el.textContent = yazi;
    etiketKatmani.appendChild(el);
    semtler.push({ el, ad: yazi, dis: false, kucuk: true, nokta: D(orta(0), orta(1), 0.5), acik: null, ex: 0, ey: 0, yx: NaN, yy: NaN });
  });
  const aydinlananlar = new Set();
  // Modeli kurar ve sahneye koyar: { grup, olcek, taban, aglar, golgeliler, golgeli, cizgide }
  function govdeKur(veri) {
    const kat = IZ.KATEGORILER[veri.kategori];
    const grup = IZ.yapilar[veri.id] ? IZ.yapilar[veri.id]() : veri.hazir ? IZ.mekanModeli(veri) : IZ.igne(kat.renk);
    if (veri.hazir) IZ.birlestir(grup);
    grup.position.copy(D(veri.konum[0], veri.konum[1], veri.kot || 0));
    grup.rotation.y = veri.donus || 0;
    // Etiket, modelin tepesinin biraz üstünde durur
    veri.boy = new THREE.Box3().setFromObject(grup).max.y - (veri.kot || 0) + 1.2;
    grup.userData.yerId = veri.id;
    scene.add(grup);
    // Gece simge yapılar hafifçe aydınlanır (projektör etkisi)
    grup.traverse((o) => {
      if (o.isMesh && !o.material.userData.guc && !aydinlananlar.has(o.material)) {
        if (!o.material.vertexColors) o.material.emissive.copy(o.material.color);
        o.material.emissiveIntensity = 0;
        aydinlananlar.add(o.material);
      }
    });
    // Katalogdaki yerlerin modelleri simge yapılardan biraz küçük çizilir (kalabalık merkezde sığsınlar)
    const taban = veri.kucuk ? 0.8 * ((COG.olcek || {})[veri.id] || 1) : 1;
    if (veri.kucuk) veri.boy = veri.boy * taban + 0.2;
    grup.scale.setScalar(taban);
    // Katalog modellerinin gölgesi yalnızca kadrajın yakınındayken hesaplanır (bkz. golgeSec)
    const golgeliler = [], aglar = [];
    grup.traverse((o) => { if (o.userData.kademe) aglar.push(o); });
    if (veri.kucuk) grup.traverse((o) => { if (o.isMesh && o.castShadow) golgeliler.push(o); });
    // Modelin duran parçalarının matrisi her karede yeniden hesaplanmaz (hareketliler: userData.canli)
    (function dondur(o) {
      if (o.userData.canli) return;
      o.updateMatrix();
      o.matrixAutoUpdate = false;
      o.children.forEach(dondur);
    })(grup);
    grup.updateMatrixWorld(true);
    return { grup, olcek: taban, taban, aglar, golgeliler, golgeli: true, cizgide: true };
  }
  // Açılışta uzaktan seçilmeyen yerler (katalog ve dış ilçeler) harita açıldıktan sonra kurulur. Kutuları js/yerkutu.js'ten bilinir:
  // bayraklar, bekçiler ve öteki öğeler onları şimdiden gözetir. Kutusu yazılmamış yer baştan kurulur.
  const KUTU = IZ.YER_KUTU || {}, sonraKur = (veri) => !!(KUTU[veri.id] && (veri.kucuk || veri.dis));
  function yerKur(veri) {
    const kat = IZ.KATEGORILER[veri.kategori];
    veri.hazir = !!IZ.yapilar[veri.id] || !!(veri.tur && IZ.mekanModeli);
    if (veri.kucuk && veri.donus === undefined) veri.donus = (((veri.konum[0] * 7.3 + veri.konum[1] * 3.1) % 4 + 4) % 4 | 0) * Math.PI / 2 + Math.PI;
    const sonra = sonraKur(veri);
    let govde;
    if (sonra) {
      const grup = new THREE.Group();
      grup.position.copy(D(veri.konum[0], veri.konum[1], veri.kot || 0));
      grup.rotation.y = veri.donus || 0;
      veri.boy = KUTU[veri.id][6];
      govde = { grup, olcek: 1, taban: 1, aglar: [], golgeliler: [], golgeli: true, cizgide: true };
    } else govde = govdeKur(veri);
    const etiket = document.createElement('button');
    etiket.className = 'etiket' + (veri.hazir ? '' : ' sirada') + (veri.kucuk ? ' kucuk' : '');
    etiket.appendChild(document.createElement('span')).textContent = veri.etiket || veri.ad;
    etiket.type = 'button';
    etiket.tabIndex = -1; // klavyeyle aynı yerlere soldaki listeden ulaşılır
    etiket.style.display = 'none';
    etiket.style.setProperty('--renk', kat.renk);
    etiket.addEventListener('click', () => (IZ.sahne.tiklamaYakala ? IZ.sahne.tiklamaYakala(veri) : sec(veri.id)));
    etiketKatmani.appendChild(etiket);

    return Object.assign({
      veri, etiket, sonra, capa: D(veri.konum[0], veri.konum[1], (veri.kot || 0) + veri.boy),
      gorunur: true, kadrajda: true, ekranda: false, acik: false, ex: 0, ey: 0, yx: NaN, yy: NaN, uzaklik: 0, gen: 0
    }, govde);
  }
  const yerler = [];
  for (const veri of IZ.YERLER) { yerler.push(yerKur(veri)); if (dolduMu()) await soluk(); }
  goruntu.derle();
  await soluk();
  const yerBul = (id) => yerler.find((y) => y.veri.id === id);

  // Sonraya bırakılan yerlerin modeli
  function doldur(y) {
    if (!y.sonra) return;
    y.sonra = false;
    const gorunur = y.grup.visible;
    Object.assign(y, govdeKur(y.veri));
    y.grup.visible = gorunur;
    sonIsik = -1; // yeni malzemeler de gece ışığını alsın
    renderer.shadowMap.needsUpdate = true;
  }
  const hepsiniKur = () => yerler.forEach(doldur); // oyunlar ve yolculuklar bütün yapıları bekler
  // Harita açılınca, bakılan yere yakın olandan başlayıp her karede birkaç tane
  function kalaniKur() {
    const kalan = yerler.filter((y) => y.sonra).sort((a, b) => b.capa.distanceTo(controls.target) - a.capa.distanceTo(controls.target));
    let onceki = performance.now();
    (function adim() {
      const bas = performance.now(), pay = Math.min(50, Math.max(7, (bas - onceki) * 0.4));
      onceki = bas;
      while (kalan.length && performance.now() - bas < pay) doldur(kalan.pop());
      if (kalan.length) requestAnimationFrame(adim);
    })();
  }

  // Gece ışıkları: pencereler, lambalar ve simge yapıların projektörleri
  let sonIsik = -1, sonIsikli = -1;
  function geceIsiklari(isikDuzeyi) {
    // Malzeme listesi oyunlar sırasında büyüyebilir; düzey de liste de aynıysa iş yok
    const sayi = IZ.isikliMalzemeler.size || IZ.isikliMalzemeler.length || 0;
    if (Math.abs(isikDuzeyi - sonIsik) < 0.0005 && sayi === sonIsikli) return;
    sonIsik = isikDuzeyi;
    sonIsikli = sayi;
    IZ.isikliMalzemeler.forEach((m) => (m.emissiveIntensity = isikDuzeyi * 1.6 * m.userData.guc));
    const projektor = Math.max(0, isikDuzeyi - 0.4) * 0.4;
    aydinlananlar.forEach((m) => (m.emissiveIntensity = projektor));
  }

  // ---------- Arayüz ----------
  // İlçe ve ilgi alanı süzgeçleri: dışarıda kalan yerler haritada ve listede gizlenir
  let seciliIlgi = null, seciliIlce = '', seciliRota = null;
  const ilceSecim = document.getElementById('ilceSec'), rotaSecim = document.getElementById('rotaSec'), turListe = document.getElementById('turListe');
  const cipler = document.getElementById('cipler');
  const ilceUyar = (v) => !seciliIlce || v.ilce === seciliIlce;
  const suzgecUyar = (v) => (seciliRota ? seciliRota.yerler.includes(v.id) : true) && ilceUyar(v) && (!seciliIlgi || v.ilgi.includes(seciliIlgi));
  function ilgiSec(anahtar) { suzgecSec(seciliIlgi === anahtar ? null : anahtar, seciliIlce); }
  // Hazır rota (js/yeniyerler.js) öteki süzgeçlerin yerine geçer
  function suzgecSec(ilgi, ilce, rota) {
    turDurdur();
    seciliRota = rota || null;
    rotaSecim.value = rota ? rota.id : '';
    // Seçilen ilçede o ilgi alanından yer yoksa alan süzgeci kalkar
    if (ilgi && !IZ.YERLER.some((v) => (!ilce || v.ilce === ilce) && v.ilgi.includes(ilgi))) ilgi = null;
    seciliIlgi = ilgi;
    seciliIlce = ilce;
    ilceSecim.value = ilce;
    cipler.querySelectorAll('.cip').forEach((b) => {
      const acik = (b.dataset.ilgi || null) === seciliIlgi;
      b.classList.toggle('acik', acik);
      b.setAttribute('aria-pressed', String(acik));
      const n = IZ.YERLER.filter((v) => ilceUyar(v) && (!b.dataset.ilgi || v.ilgi.includes(b.dataset.ilgi))).length;
      b.querySelector('small').textContent = n;
      b.hidden = !n;
      if (acik) cipler.scrollLeft = b.offsetLeft - cipler.offsetLeft - 40;
    });
    yerler.forEach((y) => { y.grup.visible = suzgecUyar(y.veri); });
    etiketKirli = true;
    renderer.shadowMap.needsUpdate = true;
    if (secili && !secili.grup.visible) kartiKapat();
    listeyiCiz();
  }
  [[null, { ad: 'Tümü' }]].concat(Object.entries(IZ.ILGILER)).forEach(([anahtar, ilgi]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cip' + (anahtar ? '' : ' acik');
    if (anahtar) b.dataset.ilgi = anahtar;
    const n = anahtar ? IZ.YERLER.filter((v) => v.ilgi.includes(anahtar)).length : IZ.YERLER.length;
    b.append(IZ.ikon(anahtar || 'tumu'), ilgi.ad);
    const sayi = document.createElement('small');
    sayi.textContent = n;
    b.appendChild(sayi);
    b.setAttribute('aria-pressed', String(!anahtar));
    b.addEventListener('click', () => ilgiSec(anahtar));
    cipler.appendChild(b);
  });

  IZ.ILCELER.forEach((ilce) => {
    const n = IZ.YERLER.filter((v) => v.ilce === ilce).length;
    if (n) ilceSecim.add(new Option(ilce + ' (' + n + ')', ilce));
  });
  ilceSecim.addEventListener('change', () => { suzgecSec(seciliIlgi, ilceSecim.value); if (seciliIlce) ilceyeGit(seciliIlce, true); });

  // Adım adım keşif rotaları (js/gunluk.js) sonradan yüklenir; menü ilk açıldığında eklenir
  function kesifRotalari() {
    if (!IZ.gunluk || !IZ.gunluk.rotalar || rotaSecim.querySelector('optgroup')) return;
    const g = document.createElement('optgroup');
    g.label = IZ.cevir ? IZ.cevir('Keşif rotaları') : 'Keşif rotaları';
    IZ.gunluk.rotalar().forEach((r) => g.append(new Option(r.ad, 'kesif:' + r.id)));
    rotaSecim.append(g);
  }
  ['pointerdown', 'focus'].forEach((o) => rotaSecim.addEventListener(o, kesifRotalari));
  rotaSecim.addEventListener('change', () => {
    if (rotaSecim.value.startsWith('kesif:')) { const id = rotaSecim.value.slice(6); rotaSecim.value = seciliRota ? seciliRota.id : ''; IZ.gunluk.rotaAc(id); return; }
    const r = IZ.ROTALAR.find((q) => q.id === rotaSecim.value);
    if (r) ara.value = '';
    suzgecSec(null, '', r);
    if (r) yerlereGit(yerler.filter((y) => r.yerler.includes(y.veri.id)), true);
  });

  const liste = document.getElementById('liste');
  const ara = document.getElementById('ara');
  const listeDurum = document.getElementById('listeDurum');
  ara.addEventListener('input', () => { listeyiCiz(); liste.scrollTop = 0; });
  // Enter ilk sonuca gider
  ara.addEventListener('keydown', (e) => {
    const ilk = e.key === 'Enter' && ara.value.trim() && liste.querySelector('button[data-id], button.rotaSonuc');
    if (ilk) { ara.blur(); kartGenislet(false); if (ilk.dataset.id) sec(ilk.dataset.id); else ilk.click(); }
  });
  function ilceyeGit(ilce, panelKalsin) { yerlereGit(yerler.filter((y) => y.veri.ilce === ilce), panelKalsin); }
  function yerlereGit(g, panelKalsin) {
    const orta = new THREE.Vector3();
    g.forEach((y) => orta.add(y.grup.position));
    orta.divideScalar(g.length).setY(0);
    const yayilim = Math.max(...g.map((y) => y.grup.position.distanceTo(orta)));
    const yon = camera.position.clone().sub(controls.target).normalize();
    if (yon.y < 0.55) { yon.y = 0.55; yon.normalize(); }
    turDurdur();
    kartiKapat();
    ucus = { t: 0, n0: controls.target.clone(), n1: orta, k0: camera.position.clone(), k1: orta.clone().addScaledVector(yon, THREE.MathUtils.clamp(yayilim * 2.4, 85, 260)) };
    if (darEkran.matches && !panelKalsin) solAyarla(false);
  }
  let listelenen = []; // listede o an görünen yerler, sırasıyla: süzgeçli tur bunları gezer
  const suzgecVar = () => !!(seciliRota || seciliIlgi || seciliIlce || ara.value.trim());
  // Aramada Türkçe harfler sadeleşir: "IZMIR", "izmir", "İzmir" ve "ızmır" aynı sonucu verir. Sözcük başından eşleşir ("han" Hanım'ı da bulur, "orhan"ı bulmaz).
  const sade = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/̇/g, '').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/[öô]/g, 'o').replace(/ü/g, 'u').replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u').replace(/\s+/g, ' ');
  const sozBasi = (metin, soz) => (' ' + metin).replace(/[^a-z0-9]+/g, ' ').includes(' ' + soz);
  // "Kestane Pazarı" ile "Kestanepazarı", "Küçük Park" ile "Küçükpark" aynı sayılır
  function bitisik(metin, soz) {
    const b = soz.replace(/ /g, ''), k = metin.replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
    if (b.length < 6) return false;
    return k.some((x, i) => { let t = x, j = i; while (t.length < b.length && ++j < k.length && b.startsWith(t)) t += k[j]; return t.startsWith(b); });
  }
  let aramaMetni = null;
  const esanlam = (id) => (IZ.ESANLAM || []).filter((e) => e.yerler.includes(id)).map((e) => e.ara.join(' ')).join(' ');
  // "izmir saat kulesi": yanında başka söz varken "izmir" aranmaz
  const aranacak = (soz) => { const s = sade(soz).replace(/[^a-z0-9]+/g, ' ').trim(), k = s.split(' ').filter((x) => x !== 'izmir').join(' '); return k || s; };
  function aramadakiler(soz) {
    aramaMetni = aramaMetni || new Map(yerler.map((y) => { const v = y.veri; return [y, [sade([v.ad, v.arama, (IZ.OTEKI_ADLAR || {})[v.id], esanlam(v.id), v.semt, v.ilce].filter(Boolean).join(' ') + ' ' + v.ilgi.map((i) => IZ.ILGILER[i].ad).join(' ')), sade(v.aciklama || '')]]; }));
    const gor = yerler.filter((y) => y.grup.visible), sozler = aranacak(soz).split(' '), bul = (i) => gor.filter((y) => sozler.every((s) => sozBasi(aramaMetni.get(y)[i], s)) || bitisik(aramaMetni.get(y)[i], sozler.join(' ')));
    const ilk = bul(0);
    if (!ilk.length) return bul(1); // adında, semtinde yoksa anlatısında aranır
    // Adı aranan sözle başlayan yer, ilçesiyle birlikte öne geçer
    const s = sozler.join(' '), tam = sade(soz).replace(/[^a-z0-9]+/g, ' ').trim(), puan = new Map(ilk.map((y) => [y, Math.min(adPuani(y, s), adPuani(y, tam))])), ilce = new Map();
    ilk.forEach((y) => ilce.set(y.veri.ilce, Math.min(puan.get(y), ilce.has(y.veri.ilce) ? ilce.get(y.veri.ilce) : 9)));
    const sira = [...ilce.keys()];
    return ilk.sort((a, b) => ilce.get(a.veri.ilce) - ilce.get(b.veri.ilce) || sira.indexOf(a.veri.ilce) - sira.indexOf(b.veri.ilce) || puan.get(a) - puan.get(b));
  }
  // Aynı sözle başlayan tarihi yer, dükkân ve alışveriş merkezinden önce gelir: "agora"
  const mekanMi = (id) => (IZ.MEKANLAR || []).some((m) => m.id === id);
  const adPuani = (y, s) => adEslesme(y, s) + (mekanMi(y.veri.id) ? 1 : 0);
  function adEslesme(y, s) { const ad = sade(y.veri.ad).replace(/[^a-z0-9]+/g, ' ').trim(); return ad === s ? 0 : ad.startsWith(s) ? 1 : sozBasi(ad, s) || bitisik(ad, s) ? 2 : 3; }
  // Keşif rotaları da aranır (js/gunluk.js); "rota", "gezi", "plan" yazan hepsini görür
  function rotadakiler(soz) {
    const s = aranacak(soz), l = IZ.gunluk && IZ.gunluk.rotalar ? IZ.gunluk.rotalar() : [], c = (t) => (IZ.cevir ? IZ.cevir(t) : t);
    if (s.length < 3) return [];
    if (/^(rota|rotalar|gezi|gezi plani|plan|route|routes|trip|itinerary)$/.test(s)) return l;
    return l.filter((r) => s.split(' ').every((k) => sozBasi(sade([r.ad, c(r.ad), r.ara || ''].join(' ')), k))).slice(0, 4);
  }
  function semttekiler(soz) { const s = aranacak(soz); return s.length < 3 ? [] : (IZ.SEMTLER || []).filter(([ad]) => sozBasi(sade(ad), s) || bitisik(sade(ad), s)).slice(0, 3); }
  function listeyiCiz() {
    // Yeniden çizimde kaydırma yeri ve klavye odağı korunur
    const kaydirma = liste.scrollTop, odak = liste.contains(document.activeElement) ? document.activeElement.dataset.id : null;
    liste.innerHTML = '';
    const aranan = ara.value.trim();
    const gorunen = aranan ? aramadakiler(aranan) : yerler.filter((y) => y.grup.visible), semtler = aranan ? semttekiler(aranan) : [], rotalar = aranan ? rotadakiler(aranan) : [];
    const rotalariYaz = () => rotalar.splice(0).forEach((r) => {
      const b = liste.appendChild(document.createElement('li')).appendChild(document.createElement('button'));
      b.type = 'button';
      b.className = 'semtSonuc rotaSonuc';
      b.append(IZ.ikon('tur'), r.ad);
      b.appendChild(document.createElement('small')).textContent = r.sure;
      b.addEventListener('click', () => { if (darEkran.matches) solAyarla(false); IZ.gunluk.rotaAc(r.id); });
    });
    const bosMu = !gorunen.length && !semtler.length && !rotalar.length;
    if (rotalar.length && !(gorunen.length && adPuani(gorunen[0], aranacak(aranan)) < 3)) rotalariYaz();
    if (seciliRota) gorunen.sort((a, b) => seciliRota.yerler.indexOf(a.veri.id) - seciliRota.yerler.indexOf(b.veri.id)); // rota kendi sırasıyla
    semtler.forEach(([ad, ilce, id]) => {
      const li = liste.appendChild(document.createElement('li')), b = li.appendChild(document.createElement('button')), yakin = yerBul(id);
      if (!yakin) { li.remove(); return; }
      b.type = 'button';
      b.className = 'semtSonuc';
      b.dataset.id = id;
      b.append(IZ.ikon('tumu'), ad + ', ' + ilce);
      b.appendChild(document.createElement('small')).textContent = yakin.veri.ad;
      b.addEventListener('click', () => sec(id));
    });
    if (bosMu) {
      const li = liste.appendChild(document.createElement('li')), b = document.createElement('button');
      li.className = 'bos';
      li.appendChild(document.createElement('span')).textContent = 'Eşleşen yer yok.';
      b.type = 'button';
      b.textContent = 'Aramayı ve süzgeçleri temizle';
      b.addEventListener('click', () => { ara.value = ''; suzgecSec(null, ''); ara.focus(); });
      li.appendChild(b);
    }
    listelenen = gorunen.map((y) => y.veri.id);
    turListe.hidden = !suzgecVar() || gorunen.length < 2;
    turListe.querySelector('span').textContent = gorunen.length + ' yeri sırayla gez';
    listeDurum.textContent = suzgecVar() ? gorunen.length + ' yer listeleniyor' : '';
    if (seciliRota) {
      const li = liste.appendChild(document.createElement('li'));
      li.className = 'rotaNot';
      li.textContent = seciliRota.anlat;
    }
    let sonIlce = null;
    gorunen.forEach((y) => {
      if (y.veri.ilce !== sonIlce) {
        sonIlce = y.veri.ilce;
        const bas = document.createElement('li');
        bas.className = 'ilceBas';
        const bb = document.createElement('button');
        bb.className = 'ilce';
        bb.type = 'button';
        bb.textContent = sonIlce;
        bb.appendChild(document.createElement('small')).textContent = gorunen.filter((g) => g.veri.ilce === y.veri.ilce).length;
        bb.title = sonIlce + ' ilçesine git';
        const ilce = sonIlce;
        bb.addEventListener('click', () => ilceyeGit(ilce));
        bas.appendChild(bb);
        liste.appendChild(bas);
      }
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.id = y.veri.id;
      if (y === secili) b.setAttribute('aria-current', 'true');
      b.innerHTML = '<i style="background:' + IZ.KATEGORILER[y.veri.kategori].renk + '"></i>';
      b.appendChild(document.createTextNode(y.veri.ad));
      if (!y.veri.hazir) b.classList.add('sirada');
      if (IZ.defter && IZ.defter.gezildi(y.veri.id)) {
        b.classList.add('gezildi');
        b.title = 'Gezdikleriniz arasında';
        b.appendChild(IZ.ikon('onay'));
      }
      b.addEventListener('click', () => sec(y.veri.id));
      li.appendChild(b);
      liste.appendChild(li);
    });
    rotalariYaz();
    liste.scrollTop = kaydirma;
    const odakli = odak && liste.querySelector('button[data-id="' + odak + '"]');
    if (odakli) odakli.focus({ preventScroll: true });
  }
  function listedeIsaretle() {
    liste.querySelectorAll('[aria-current]').forEach((b) => b.removeAttribute('aria-current'));
    const b = secili && liste.querySelector('button[data-id="' + secili.veri.id + '"]');
    if (b) b.setAttribute('aria-current', 'true');
  }

  const dikTelefon = window.matchMedia('(max-width: 720px) and (min-height: 481px)');
  IZ.geceMi = (mod) => (mod === 'simdi' && IZ.hava ? IZ.hava.durum().faz : mod) === 'gece';
  const modDugmeleri = document.querySelectorAll('#modlar button[data-mod]');
  // Işığı ve panel temasını birlikte kurar; ad verilmezse çubukta seçili moda döner (oyun ve yolculuklar bitince)
  function modKur(ad) {
    const mod = ad || document.querySelector('#modlar button[data-mod].secili').dataset.mod;
    gokyuzu.modSec(mod);
    document.body.classList.toggle('gece', IZ.geceMi(mod));
  }
  modDugmeleri.forEach((b) => {
    b.addEventListener('click', () => {
      // Dik telefonda yalnız seçili ışık görünür; ona dokununca ötekiler açılır
      const cubuk = document.getElementById('modlar');
      if (dikTelefon.matches && !cubuk.classList.contains('acik')) { cubuk.classList.add('acik'); etiketKirli = true; return; }
      cubuk.classList.remove('acik');
      modKur(b.dataset.mod);
      modDugmeleri.forEach((x) => {
        x.classList.toggle('secili', x === b);
        x.setAttribute('aria-pressed', String(x === b));
      });
    });
  });
  tuval.addEventListener('pointerdown', () => document.getElementById('modlar').classList.remove('acik'));
  // İlk kez geceleyin gelen, şehri gün batımında görür (index.html başındaki betik karar verir)
  const ilkGece = !!document.documentElement.dataset.ilkgece;
  if (ilkGece) {
    modDugmeleri.forEach((x) => { const s = x.dataset.mod === 'gunbatimi'; x.classList.toggle('secili', s); x.setAttribute('aria-pressed', String(s)); });
    gokyuzu.modSec('gunbatimi', true);
    document.body.classList.remove('gece');
  }

  // Görüntü kalitesi: seçim tarayıcıda saklanır. Otomatik, kare hızı düşük kalırsa bir kademe iner; geri çıkmaz ki gidip gelmesin.
  // Dokunmatikte ölçüm kısadır, çok yavaşsa iki kademe birden iner; belleği ya da çekirdeği az olan telefon en hafif kipte başlar.
  const KALITELER = ['yuksek', 'orta', 'dusuk', 'hafif'], KALITE_ADI = { yuksek: 'yüksek', orta: 'orta', dusuk: 'düşük', hafif: 'en hafif' };
  const DOKUNMATIK = window.matchMedia('(pointer: coarse)').matches, bellek = navigator.deviceMemory, cekirdek = navigator.hardwareConcurrency || 8;
  let baglamKoptu = false; // bu oturumda ekran belleği dolup görüntü durdu mu
  try { baglamKoptu = !!sessionStorage.getItem('izmir-baglam-koptu'); } catch (e) { /* saklama kapalı */ }
  const ILK_KALITE = baglamKoptu ? 'hafif' : !DOKUNMATIK ? 'yuksek' : (bellek ? bellek <= 4 || cekirdek <= 4 : cekirdek <= 2) ? 'hafif' : 'orta';
  let ayar = goruntu.ayar, ayarKirli = true;
  const kaliteDugme = document.getElementById('kaliteDugme'), kaliteMenu = document.getElementById('kaliteMenu');
  let kaliteTercihi = 'otomatik';
  try { kaliteTercihi = localStorage.getItem('izmir-kalite') || 'otomatik'; } catch (e) { /* saklama kapalı */ }
  if (!KALITELER.includes(kaliteTercihi)) kaliteTercihi = 'otomatik';
  const olcum = { bekle: 4, sure: 0, kare: 0, yavas: 0, hizli: 0 };
  const olcumBasla = (bekle) => Object.assign(olcum, { bekle, sure: 0, kare: 0, yavas: 0, hizli: 0 });
  let gecisteki = '';
  function kaliteUygula(ad, hazir) {
    if (!hazir) gecisteki = '';
    if (goruntu.kalite !== ad) goruntu.kaliteSec(ad);
    ayar = goruntu.ayar;
    ayarKirli = true;
    sehir.agacOrani(ayar.agac);
    kaliteMenu.querySelectorAll('[data-kalite]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kalite === kaliteTercihi)));
    kaliteMenu.querySelector('small').textContent = kaliteTercihi === 'otomatik' ? 'şu an ' + KALITE_ADI[ad] : '';
  }
  function kaliteTercihEt(tercih) {
    kaliteTercihi = tercih;
    olcumBasla(DOKUNMATIK ? 2.5 : 4);
    kaliteUygula(tercih !== 'otomatik' ? tercih : ILK_KALITE);
  }
  // Kendiliğinden geçişte yeni gölgelendiriciler önce arka planda derlenir; bu sırada harita eski kademede akar
  function kaliteYumusak(ad) {
    if (gecisteki) return;
    gecisteki = ad;
    goruntu.kaliteGec(ad).then(() => { const g = gecisteki; if (g === ad) kaliteUygula(ad, true); else kaliteUygula(kaliteTercihi !== 'otomatik' ? kaliteTercihi : goruntu.kalite); gecisteki = ''; olcumBasla(DOKUNMATIK ? 2 : 4); });
  }
  let ciktiMi = false;
  function kaliteIzle(gecen) {
    if (kaliteTercihi !== 'otomatik' || gecisteki || gecen > 0.5) return; // uzun duraklama: sekme arka plandaydı
    if (goruntu.mesgul) { olcum.bekle = 4; olcum.sure = olcum.kare = olcum.yavas = 0; return; } // oyun malzemeleri derleniyor: ölçüm yanıltır
    if (olcum.bekle > 0) { olcum.bekle -= gecen; return; }
    olcum.sure += gecen;
    olcum.kare++;
    if (olcum.sure < (DOKUNMATIK ? 1.5 : 3)) return;
    const hiz = olcum.kare / olcum.sure, i = KALITELER.indexOf(goruntu.kalite), cokYavas = DOKUNMATIK && hiz < 18;
    olcum.yavas = hiz < 32 ? olcum.yavas + 1 : 0;
    olcum.hizli = hiz > 54 ? olcum.hizli + 1 : 0;
    olcum.sure = olcum.kare = 0;
    // Hafif başlayan telefon rahatsa bir kez ortaya çıkar; oradan inerse bir daha denenmez
    if (goruntu.kalite === 'hafif' && !baglamKoptu && !ciktiMi && olcum.hizli > 3) { ciktiMi = true; kaliteYumusak('orta'); return; }
    // Masaüstü en çok "düşük"e iner; "en hafif" telefon içindir
    const son = DOKUNMATIK ? 3 : 2, alt = Math.min(son, i + (cokYavas ? 2 : 1));
    if (alt <= i || (olcum.yavas < 2 && !cokYavas)) return;
    kaliteYumusak(KALITELER[alt]);
  }
  function kaliteMenuAyarla(acik) {
    kaliteMenu.hidden = !acik;
    kaliteDugme.setAttribute('aria-expanded', String(acik));
  }
  kaliteTercihEt(kaliteTercihi);
  kaliteDugme.addEventListener('click', () => kaliteMenuAyarla(kaliteMenu.hidden));
  // "Bu harita hakkında" ayar menüsünden de açılır; listenin en altındaki bağlantı çoğu ziyaretçiye görünmüyordu
  const hakkindaMenu = document.getElementById('hakkindaMenu');
  if (hakkindaMenu) hakkindaMenu.addEventListener('click', () => { kaliteMenuAyarla(false); document.getElementById('hakkindaDugme').click(); });
  // Büyük yazı: menü, kart ve paneller birlikte büyür; seçim bu tarayıcıda hatırlanır
  const buyukYazi = document.getElementById('buyukYazi');
  // Aynı işi gören "Aa" düğmeleri: geniş ekranda üst çubukta, telefonda yazının okunduğu kartın başında
  const yaziDugmeleri = [buyukYazi, ...document.querySelectorAll('.yaziDugme')];
  function yaziAyarla(buyuk) { document.documentElement.classList.toggle('buyukYazi', buyuk); yaziDugmeleri.forEach((b) => b.setAttribute('aria-pressed', String(buyuk))); }
  try { yaziAyarla(localStorage.getItem('izmir-buyuk-yazi') === '1'); } catch (e) { /* saklama kapalı */ }
  yaziDugmeleri.forEach((b) => b.addEventListener('click', () => {
    const buyuk = !document.documentElement.classList.contains('buyukYazi');
    yaziAyarla(buyuk);
    try { localStorage.setItem('izmir-buyuk-yazi', buyuk ? '1' : '0'); } catch (e) { /* saklama kapalı */ }
    if (b !== buyukYazi && IZ.kesfet) IZ.kesfet.olay('buyuk-yazi', { acik: buyuk ? 1 : 0 });
  }));
  kaliteMenu.querySelectorAll('[data-kalite]').forEach((b) => b.addEventListener('click', () => {
    kaliteTercihEt(b.dataset.kalite);
    try { localStorage.setItem('izmir-kalite', kaliteTercihi); } catch (e) { /* saklama kapalı */ }
    kaliteMenuAyarla(false);
    kaliteDugme.focus();
  }));
  window.addEventListener('pointerdown', (e) => { if (!kaliteMenu.hidden && !e.target.closest('#modlar')) kaliteMenuAyarla(false); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') kaliteMenuAyarla(false); });

  // Bilgi kartındaki küçük harita: ilçelerin gerçek sınırları (stilize 3B haritadan farklı olarak coğrafi)
  const ilceYollari = {};
  (function () {
    const h = IZ.ILCE_HARITA, svg = document.getElementById('ilceHarita');
    if (!h) { document.getElementById('kartHarita').hidden = true; return; }
    svg.setAttribute('viewBox', '-6 -6 ' + (h.en + 12) + ' ' + (h.boy + 12));
    Object.keys(h.yol).forEach((ad) => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', h.yol[ad]);
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'title');
      t.textContent = ad;
      p.appendChild(t);
      p.addEventListener('click', () => { if (IZ.ILCELER.includes(ad)) ilceyeGit(ad); });
      svg.appendChild(p);
      ilceYollari[ad] = p;
    });
  })();
  function ilceHaritasiniGuncelle(ilce) {
    Object.keys(ilceYollari).forEach((ad) => ilceYollari[ad].classList.toggle('secili', ad === ilce));
    const n = yerler.filter((y) => y.veri.ilce === ilce).length;
    document.getElementById('ilceHaritaAd').innerHTML = '<b></b>Gerçek haritadaki yeri. Bu ilçeden ' + n + ' yer var.';
    document.querySelector('#ilceHaritaAd b').textContent = ilce;
  }

  const kart = document.getElementById('kart');
  let secili = null;
  let etiketKirli = true; // seçim, süzgeç ya da panel değişti: etiketler yeniden yerleşsin
  let ucus = null;
  // Yere bakan yön: şimdiki açıdan başlayıp yana dönerek, önünü başka bir yapının kapatmadığı ilk açıyı seçer
  const yerKutulari = yerler.map((y) => { const k = y.sonra && KUTU[y.veri.id]; return { y, kutu: k ? new THREE.Box3(new THREE.Vector3(k[0], k[1], k[2]), new THREE.Vector3(k[3], k[4], k[5])) : new THREE.Box3().setFromObject(y.grup) }; });
  // İzmirli öğeler (js/izmirli.js): boş yer ararken yapıları, yolları ve ağaçları gözetir
  const izmirli = IZ.kur.izmirli(Object.assign(B, { binalar: sehir.binalar, yerKutulari }));
  const gurur = IZ.kur.gurur(B); // bayraklar, Hükümet Konağı, Fuar akşamı (js/gurur.js)
  function acikYon(y, hedef, yon, uzaklik) {
    if (y.veri.bakis) return new THREE.Vector3(...y.veri.bakis).normalize(); // yalnız önden görülen anıt (js/gurur.js)
    if (y.veri.id === 'folkart') yon.set(-0.35, 0.45, 0.82).normalize(); // ikiz kuleler yan yana görünsün
    if (y.veri.onden) return new THREE.Vector3(...y.veri.onden).applyQuaternion(y.grup.quaternion).normalize(); // modelin kendi önünden
    if (yon.y < 0.45) { yon.y = 0.45; yon.normalize(); }
    const isinY = new THREE.Ray(), carpan = new THREE.Vector3();
    const olcu = yerKutulari.find((k) => k.y === y).kutu.getSize(new THREE.Vector3());
    const uzun = Math.max(olcu.x, olcu.z) > 1.4 * Math.min(olcu.x, olcu.z) ? (olcu.x > olcu.z ? 'x' : 'z') : null;
    let enIyi = yon, enAz = Infinity;
    for (const derece of [0, 25, -25, 50, -50, 80, -80, 115, -115, 150, -150, 180]) {
      const d = yon.clone().applyAxisAngle(THREE.Object3D.DEFAULT_UP, derece * Math.PI / 180);
      isinY.set(hedef, d);
      // Uzun yapıya ucundan bakmak da bir engel sayılır
      const engel = (uzun && Math.abs(d[uzun]) > 0.7 * Math.hypot(d.x, d.z) ? 1 : 0) + yerKutulari.filter((k) => k.y !== y && k.y.grup.visible && isinY.intersectBox(k.kutu, carpan) && carpan.distanceTo(hedef) < uzaklik).length;
      if (engel < enAz) { enAz = engel; enIyi = d; }
      if (!engel) break;
    }
    return enIyi;
  }
  // gidis (isteğe bağlı, js/gunluk.js): { sure, yay } uçuşun saniyesi ve havadaki kavis yüksekliği
  let ipucuGizle = () => {}; // kart açılınca kullanım ipucu kalkar
  // Bu tarayıcıda daha önce bir yer kartı açılmış mı (Gezdiklerim kaydı, js/defter.js). Açılmamışsa ilk gelişte tek çağrı gösterilir, öteki davetler ilk karttan sonraya kalır.
  let kartGormus = (() => { try { return Object.keys(JSON.parse(localStorage.getItem('izmir-defter') || '{}') || {}).length > 0; } catch (e) { return true; } })();
  function sec(id, gidis) {
    const y = yerBul(id);
    if (!y) return;
    if (y.sonra) doldur(y);
    if (!y.grup.visible) suzgecSec(null, ''); // süzgecin gizlediği bir yer başka bölümden açıldı
    secili = y;
    const kat = IZ.KATEGORILER[y.veri.kategori];
    document.getElementById('kartKat').textContent = kat.ad;
    kart.style.setProperty('--renk', kat.renk);
    document.getElementById('kartAd').textContent = y.veri.ad;
    document.getElementById('kartMeta').textContent = [y.veri.semt, (y.veri.semt || '').includes(y.veri.ilce) ? '' : y.veri.ilce, y.veri.yil].filter(Boolean).join(' · ');
    aciklamaYaz(y.veri.aciklama);
    document.getElementById('kartDurum').textContent = y.veri.hazir ? '' : '3B modeli sırada; şimdilik iğne ile gösteriliyor.';
    kartEkleri(y.veri);
    if (IZ.rehber && !IZ.sahne.oyunAktif) IZ.rehber.kart(y.veri); // hikâye ve sesli anlatım (js/hikaye.js)
    ilceHaritasiniGuncelle(y.veri.ilce);
    const yeniAcildi = kart.hidden, odak = document.activeElement;
    if (yeniAcildi) kartGenislet(false);
    kart.hidden = false;
    // Klavyeyle açılan kart odağı alır, kapanınca geldiği yere verir
    if (yeniAcildi && klavyede && turZaman === null && !IZ.sahne.oyunAktif) { kartAcan = odak && odak !== document.body ? odak : null; document.getElementById('kartAd').focus({ preventScroll: true }); }
    document.getElementById('kartGovde').scrollTop = 0;
    listedeIsaretle();
    etiketKirli = true;
    // Keşif defteri (js/defter.js): oyun dışında açılan her kart deftere işlenir
    if (IZ.sahne && IZ.sahne.yerSecildi && !IZ.sahne.oyunAktif) IZ.sahne.yerSecildi(y.veri);
    history.replaceState(null, '', '#' + id);
    document.title = (IZ.cevir ? IZ.cevir(y.veri.ad) : y.veri.ad) + ' · ' + SITE_BASLIK; // sekmede ve geçmişte yerin adı görünsün
    if (darEkran.matches) solAyarla(false);

    // Yüksek yapılar kadraja sığsın diye hedef yukarı kayar, uzaklık boyla artar
    const boy = y.veri.boy - 1.2, hedefNokta = y.grup.position.clone().setY((y.veri.kot || 0) + Math.max(3, boy * (darEkran.matches ? 0.5 : 0.4)));
    let uzaklik = y.veri.uzaklik ? y.veri.uzaklik * (camera.aspect < 1 ? 1.6 : 1) : Math.max(camera.aspect < 1 ? 58 : 46, boy * 2.3 + 14);
    // Dar ekranda yapının tamamı üst menü ile kart arasına sığar
    if (darEkran.matches && !y.veri.bakis) { bos = null; const b = bosAlan(); uzaklik = Math.max(uzaklik, (boy + 1.2) * 1.3 * window.innerHeight / (b.alt - b.ust) / (2 * Math.tan(camera.fov * Math.PI / 360))); }
    kartGormus = true;
    ipucuGizle();
    const yon = acikYon(y, hedefNokta, y.veri.dis ? new THREE.Vector3(Math.sin((y.veri.donus || 0) + 0.35), 0.62, Math.cos((y.veri.donus || 0) + 0.35)).normalize() : camera.position.clone().sub(controls.target).normalize(), uzaklik);
    ucus = { t: 0, n0: controls.target.clone(), n1: hedefNokta, k0: camera.position.clone(), k1: hedefNokta.clone().addScaledVector(yon, uzaklik), sure: gidis && gidis.sure, yay: gidis && gidis.yay };
  }
  // Kartın ilgi etiketleri, ulaşım bilgisi ve bağlantıları
  // Hikâyesi olan yerde uzun açıklama dört satırda durur; "Devamını oku" açar
  const aciklama = document.getElementById('kartAciklama'), devam = document.getElementById('kartDevam');
  function aciklamaYaz(metin) {
    aciklama.textContent = metin;
    aciklama.classList.remove('tam');
    devam.hidden = true;
    requestAnimationFrame(() => { devam.hidden = aciklama.classList.contains('tam') || aciklama.scrollHeight <= aciklama.clientHeight + 4; });
  }
  devam.addEventListener('click', () => { aciklama.classList.add('tam'); devam.hidden = true; });
  const TASIT = { metro: ['M', 'Metro'], tren: ['İZBAN', 'İZBAN'], tramvay: ['T', 'Tramvay'], vapur: ['', 'Vapur'] };
  const DUZELTME = (IZ.AYAR || {}).duzeltme || 'info@izmirpeyzaj.com.tr'; // "Yanlış mı var?" e-postasının gittiği adres: aydınlatma metnindeki iletişim adresi
  function kartEkleri(v) {
    const ilgiKutu = document.getElementById('kartIlgi');
    ilgiKutu.innerHTML = '';
    v.ilgi.forEach((i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.append(IZ.ikon(i), IZ.ILGILER[i].ad);
      b.title = 'Bu ilgi alanındaki yerleri göster';
      b.addEventListener('click', () => { if (seciliIlgi !== i) suzgecSec(i, ilceUyar(v) ? seciliIlce : ''); solAyarla(true); });
      ilgiKutu.appendChild(b);
    });
    const u = (COG.ulasim || {})[v.id] || [];
    const ulasim = document.getElementById('kartUlasim');
    ulasim.innerHTML = '';
    if (v.ulasim) {
      ulasim.appendChild(document.createElement('h3')).textContent = 'Nasıl gidilir';
      ulasim.appendChild(document.createElement('p')).textContent = v.ulasim;
    }
    if (u.length) {
      ulasim.appendChild(document.createElement('h3')).textContent = 'En yakın duraklar';
      const duraklar = ulasim.appendChild(document.createElement('ul'));
      u.forEach(([t, ad, m]) => {
        const li = duraklar.appendChild(document.createElement('li'));
        const hat = li.appendChild(document.createElement('span'));
        hat.className = 'hat ' + t;
        hat.title = TASIT[t][1];
        if (t === 'vapur') hat.appendChild(IZ.ikon('vapur'));
        else hat.textContent = TASIT[t][0];
        if (t !== 'tren') { // rozetteki kısaltmanın açılımı ekran okuyucuya
          const acik = li.appendChild(document.createElement('span'));
          acik.className = 'gizliYazi';
          acik.textContent = TASIT[t][1];
        }
        li.appendChild(document.createElement('span')).textContent = ad;
        li.appendChild(document.createElement('small')).textContent = '~' + (m < 1000 ? Math.round(m / 50) * 50 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km');
      });
    }
    const bag = document.getElementById('kartBaglantilar');
    bag.innerHTML = '';
    document.getElementById('kartEylem').innerHTML = '';
    function baglanti(yazi, adres, sinif) {
      const a = document.createElement('a');
      a.href = adres;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.append(yazi, IZ.ikon('dis'));
      if (sinif) a.className = sinif;
      bag.appendChild(a);
    }
    if (v.web) baglanti(v.webAd || (v.webTur === 'vikipedi' ? 'Vikipedi' : /instagram\.com/.test(v.web) ? 'Instagram' : 'Web sitesi'), v.web, 'ana');
    // Google Maps'te yerin kendi kaydı (saatler, yorumlar, fotoğraflar) ada göre aranarak açılır.
    const sorgu = [v.ad.replace(/\s*\([^)]*\)/g, ''), v.semt, v.ilce, 'İzmir'].filter(Boolean).join(', ');
    baglanti('Google Maps', 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(sorgu), v.web ? '' : 'ana');
    const g = (COG.gercek || {})[v.id];
    if (g) {
      baglanti('Yol tarifi', 'https://www.google.com/maps/dir/?api=1&destination=' + g[0] + ',' + g[1], 'yol'); // kartın başına da konur (js/gunluk.js); o varken bu gizlenir
    }
    IZ.gurur.kartEkle(v, bag); // "Fuarı yaşa", "9 Eylül 1922" (js/gurur.js)
    // Bilginin nereden derlendiği ve üyelik istemeyen düzeltme yolu: hazır konulu bir e-posta açılır
    const kaynak = document.getElementById('kartKaynak');
    if (kaynak) {
      const parca = (etiket, yazi) => { const e = document.createElement(etiket); e.textContent = yazi; return e; };
      const a = parca('a', 'Bildirin'), ad = v.ad.replace(/\s*\([^)]*\)/g, '');
      a.href = 'mailto:' + DUZELTME + '?subject=' + encodeURIComponent('İzmir haritası: ' + ad + ' için düzeltme') + '&body=' + encodeURIComponent('Yer: ' + ad + ' (https://izmir.cloud/yer/' + v.id + '/)\n\nYanlış olan bilgi:\n\nDoğrusu:\n');
      a.dataset.umamiEvent = 'yanlis-bildir';
      kaynak.replaceChildren(parca('span', 'Bilgiler resmi sitelerden ve Vikipedi\'den derlendi.'), ' ', parca('span', 'Yanlış mı var?'), ' ', a);
    }
  }

  // Gezinme: kapat, tüm harita, önceki/sonraki, otomatik tur
  const BAS_KAMERA = new THREE.Vector3(-88, 58, -12 + DAR_KAYMA), BAS_HEDEF = new THREE.Vector3(0, 0, -22 + DAR_KAYMA);

  // ---------- Gezinme: klavye, ekran düğmeleri, küçük harita ----------
  // Ok tuşları ya da WASD kaydırır, Q/E döndürür, + ve - yakınlaştırır. Ekran düğmeleri aynı işi yapar.
  const GEZ_TUS = {
    ArrowUp: 'ileri', w: 'ileri', W: 'ileri', ArrowDown: 'geri', s: 'geri', S: 'geri', ArrowLeft: 'sol', a: 'sol', A: 'sol', ArrowRight: 'sag', d: 'sag', D: 'sag',
    q: 'donSol', Q: 'donSol', e: 'donSag', E: 'donSag', '+': 'yakin', '=': 'yakin', '-': 'uzak', _: 'uzak'
  };
  const gezTus = { ileri: false, geri: false, sol: false, sag: false, donSol: false, donSag: false, yakin: false, uzak: false };
  const gezV = new THREE.Vector3(), gezYan = new THREE.Vector3(), gezOfs = new THREE.Vector3(), DIKEY = new THREE.Vector3(0, 1, 0);
  function gezinmeGuncelle(dt) {
    const t = gezTus;
    if (!(t.ileri || t.geri || t.sol || t.sag || t.donSol || t.donSag || t.yakin || t.uzak)) return;
    ucus = null;
    gezOfs.copy(camera.position).sub(controls.target);
    const uzaklik = gezOfs.length();
    // Kaydırma: kameranın baktığı yöne göre, yerde
    gezV.set(-gezOfs.x, 0, -gezOfs.z).normalize();
    gezYan.crossVectors(gezV, DIKEY);
    const hiz = Math.max(10, uzaklik * 0.5) * dt;
    const ileri = (t.ileri ? 1 : 0) - (t.geri ? 1 : 0), yan = (t.sag ? 1 : 0) - (t.sol ? 1 : 0);
    controls.target.addScaledVector(gezV, ileri * hiz).addScaledVector(gezYan, yan * hiz);
    // Döndürme ve yakınlaşma: kamera hedefin çevresinde
    const don = ((t.donSag ? 1 : 0) - (t.donSol ? 1 : 0)) * 1.0 * dt;
    if (don) gezOfs.applyAxisAngle(DIKEY, don);
    const yakinlas = (t.yakin ? 1 : 0) - (t.uzak ? 1 : 0);
    if (yakinlas) gezOfs.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, uzaklik * (1 - yakinlas * 0.75 * dt))));
    camera.position.copy(controls.target).add(gezOfs);
  }
  // Ekran düğmeleri: basılı tutunca sürer
  document.querySelectorAll('#gezinme button[data-g]').forEach((b) => {
    const ayarla = (durum) => (e) => { gezTus[b.dataset.g] = durum; if (durum) turDurdur(); e.preventDefault(); };
    b.addEventListener('pointerdown', ayarla(true));
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((olay) => b.addEventListener(olay, ayarla(false)));
  });
  // Kuzey yukarı: kamerayı hedefin güneyine alır
  document.getElementById('kuzey').addEventListener('click', () => {
    turDurdur();
    const ofs = camera.position.clone().sub(controls.target);
    const yatay = Math.hypot(ofs.x, ofs.z);
    ucus = { t: 0, n0: controls.target.clone(), n1: controls.target.clone(), k0: camera.position.clone(), k1: controls.target.clone().add(new THREE.Vector3(0, ofs.y, yatay)) };
  });

  // Küçük harita: tıklanan yere gider; nokta kameranın baktığı yeri, yelpaze gözün durduğu yerden görülen alanı, halka açık kartın yerini gösterir
  const kucuk = document.getElementById('kucukHaritaCizim');
  kucuk.setAttribute('viewBox', DX0 + ' ' + -DY1 + ' ' + (DX1 - DX0) + ' ' + (DY1 - DY0));
  const MERKEZ = new Set(COG.ilceler);
  COG.dis.komsu.map((halka) => ({ halka, kod: 11 })).concat(COG.dis.parcalar.filter((p) => !MERKEZ.has(p.ad)), COG.parcalar.filter((p) => p.ad)).forEach((p) => {
    const yol = document.createElementNS(SVGNS, 'path');
    yol.setAttribute('d', 'M' + p.halka.map((q) => q[0] + ' ' + -q[1]).join('L') + 'Z');
    if (p.kod === 11) yol.setAttribute('class', 'dis');
    else {
      const baslik = document.createElementNS(SVGNS, 'title');
      baslik.textContent = p.ad;
      yol.appendChild(baslik);
    }
    kucuk.appendChild(yol);
  });
  IZ.YERLER.forEach((v) => {
    const c = document.createElementNS(SVGNS, 'circle');
    c.setAttribute('cx', v.konum[0]);
    c.setAttribute('cy', -v.konum[1]);
    c.setAttribute('r', v.kucuk ? 1.8 : 3);
    c.setAttribute('fill', IZ.KATEGORILER[v.kategori].renk);
    kucuk.appendChild(c);
  });
  const bakis = document.createElementNS(SVGNS, 'path'), buradayim = document.createElementNS(SVGNS, 'circle'), seciliNokta = document.createElementNS(SVGNS, 'circle');
  bakis.setAttribute('class', 'bakis');
  buradayim.setAttribute('class', 'burada');
  buradayim.setAttribute('r', 7);
  seciliNokta.setAttribute('class', 'seciliYer');
  seciliNokta.setAttribute('r', 13);
  seciliNokta.style.display = 'none';
  kucuk.appendChild(bakis);
  kucuk.appendChild(seciliNokta);
  kucuk.appendChild(buradayim);
  function hedefeGit(x, z) {
    turDurdur();
    const ofs = camera.position.clone().sub(controls.target);
    const n1 = new THREE.Vector3(Math.min(DX1 - 4, Math.max(DX0 + 4, x)), 0, Math.min(-DY0 - 4, Math.max(-DY1 + 4, z)));
    ucus = { t: 0, n0: controls.target.clone(), n1, k0: camera.position.clone(), k1: n1.clone().add(ofs) };
  }
  kucuk.addEventListener('click', (e) => {
    const m = kucuk.getScreenCTM();
    if (!m) return;
    const n = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    hedefeGit(n.x, n.y); // SVG y = dünya z
  });
  function kucukHaritaGuncelle() {
    const h = controls.target, k = camera.position;
    buradayim.setAttribute('cx', h.x);
    buradayim.setAttribute('cy', h.z);
    const dx = h.x - k.x, dz = h.z - k.z, L = Math.hypot(dx, dz) || 1;
    // Yakında bile seçilsin diye yelpaze en az 46 birim; genişliği ekranın yatay görüşü kadar
    const boy = Math.max(46, L * 1.5), yari = Math.min(0.75, Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect)), yon = Math.atan2(dz, dx), x0 = h.x - (dx / L) * boy * 0.62, z0 = h.z - (dz / L) * boy * 0.62;
    const uc = (a) => (x0 + Math.cos(yon + a) * boy).toFixed(1) + ' ' + (z0 + Math.sin(yon + a) * boy).toFixed(1);
    bakis.setAttribute('d', 'M' + x0.toFixed(1) + ' ' + z0.toFixed(1) + 'L' + uc(-yari) + 'A' + boy.toFixed(1) + ' ' + boy.toFixed(1) + ' 0 0 1 ' + uc(yari) + 'Z');
    seciliNokta.style.display = secili ? '' : 'none';
    if (secili) { seciliNokta.setAttribute('cx', secili.veri.konum[0]); seciliNokta.setAttribute('cy', -secili.veri.konum[1]); }
  }
  const sol = document.getElementById('sol');
  // Telefon: dik (dar) ya da yatay (basık)
  const darEkran = window.matchMedia('(max-width: 720px), (max-height: 480px)'), yatayTelefon = window.matchMedia('(max-height: 480px)');
  const SITE_BASLIK = document.title; // kart açıkken başa yerin adı eklenir
  const listeDugme = document.getElementById('listeDugme');
  function solAyarla(acik) {
    sol.classList.toggle('kapali', !acik);
    listeDugme.setAttribute('aria-expanded', String(acik));
    // Telefonda arama da bu düğmenin içindedir: adı ve simgesi bunu söyler
    listeDugme.querySelector('span').textContent = !darEkran.matches ? 'Liste' : acik ? 'Kapat' : 'Ara';
    listeDugme.setAttribute('aria-label', listeDugme.querySelector('span').textContent);
    listeDugme.querySelector('use').setAttribute('href', darEkran.matches && !acik ? '#i-ara' : '#i-ok');
    etiketKirli = true;
  }
  // Harita sade açılır: başlık, araçlar ve arama. Liste açıldıysa sonraki gelişte de açık durur
  const LISTE_ACIK = 'izmir-liste';
  let listeAcikti = false;
  try { listeAcikti = localStorage.getItem(LISTE_ACIK) === '1'; } catch (e) { /* saklama kapalı */ }
  solAyarla(!darEkran.matches && listeAcikti);
  ara.addEventListener('focus', () => { if (!darEkran.matches) solAyarla(true); });
  if (window.ResizeObserver) new ResizeObserver(() => { document.body.style.setProperty('--solAlt', Math.round(sol.getBoundingClientRect().bottom) + 'px'); etiketKirli = true; }).observe(sol);
  listeyiCiz();
  listeDugme.addEventListener('click', () => {
    const acik = sol.classList.contains('kapali');
    solAyarla(acik);
    if (acik && darEkran.matches) ara.focus();
    if (!darEkran.matches) try { localStorage.setItem(LISTE_ACIK, acik ? '1' : '0'); } catch (e) { /* saklama kapalı */ }
  });
  // Harita sürüklenirken ikincil paneller çekilir
  let geziBitis = 0;
  controls.addEventListener('start', () => { clearTimeout(geziBitis); geziBitis = setTimeout(() => document.body.classList.add('geziyor'), 180); });
  controls.addEventListener('end', () => { clearTimeout(geziBitis); geziBitis = setTimeout(() => document.body.classList.remove('geziyor'), 500); });

  // Dar ekranda kart alttan açılan bir sayfadır: tutamaca dokununca ya da yukarı çekince büyür, aşağı çekince küçülür ve kapanır
  const tutamac = document.getElementById('kartTutamac');
  let cekis = null, cekildi = false;
  function kartGenislet(genis) {
    kart.classList.toggle('genis', genis);
    tutamac.setAttribute('aria-expanded', String(genis));
  }
  tutamac.addEventListener('pointerdown', (e) => { cekis = e.clientY; cekildi = false; tutamac.setPointerCapture(e.pointerId); });
  tutamac.addEventListener('pointermove', (e) => { if (cekis !== null) kart.style.transform = 'translateY(' + Math.max(0, e.clientY - cekis) + 'px)'; });
  tutamac.addEventListener('pointerup', (e) => {
    const fark = cekis === null ? 0 : e.clientY - cekis;
    cekis = null;
    kart.style.transform = '';
    cekildi = Math.abs(fark) > 30;
    if (fark < -30) kartGenislet(true);
    else if (fark > 30 && kart.classList.contains('genis')) kartGenislet(false);
    else if (fark > 30) { turDurdur(); kartiKapat(); }
  });
  tutamac.addEventListener('pointercancel', () => { cekis = null; kart.style.transform = ''; });
  tutamac.addEventListener('click', () => { if (!cekildi) kartGenislet(!kart.classList.contains('genis')); cekildi = false; });

  // Son işlem klavyeyle mi yapıldı? (odak yalnız o zaman taşınır, fareyle gezenin önüne çıkmaz)
  let klavyede = false, kartAcan = null;
  window.addEventListener('keydown', (e) => { if (/^(Tab|Enter| |Arrow.*|Page.*|Escape)$/.test(e.key)) klavyede = true; }, true);
  window.addEventListener('pointerdown', () => { klavyede = false; }, true);
  const odakVer = (o) => { const h = o && o.isConnected && o.offsetParent ? o : o && o.dataset && o.dataset.id ? liste.querySelector('button[data-id="' + o.dataset.id + '"]') : null; (h && h.offsetParent ? h : listeDugme).focus({ preventScroll: true }); };
  // Defter ve Hakkında: klavyeyle açılınca odak içeri girer, kapanınca açan düğmeye döner
  ['defter', 'hakkinda'].forEach((id) => {
    const p = document.getElementById(id);
    let acan = null;
    if (!p) return;
    p.tabIndex = -1;
    new MutationObserver(() => {
      if (!p.hidden) { if (klavyede && !p.contains(document.activeElement)) { acan = document.activeElement; p.focus({ preventScroll: true }); } } else { if (acan && (document.activeElement === document.body || p.contains(document.activeElement))) odakVer(acan); acan = null; }
    }).observe(p, { attributes: true, attributeFilter: ['hidden'] });
  });
  function kartiKapat() {
    if (IZ.rehber) IZ.rehber.sus();
    const icte = klavyede && kart.contains(document.activeElement);
    kart.hidden = true;
    if (icte) { odakVer(kartAcan); kartAcan = null; }
    secili = null;
    kucukHaritaGuncelle();
    listedeIsaretle();
    etiketKirli = true;
    history.replaceState(null, '', location.pathname + location.search);
    document.title = SITE_BASLIK;
  }
  function komsu(adim) {
    const g = suzgecVar() && listelenen.length > 1 ? listelenen.map(yerBul) : yerler.filter((y) => y.grup.visible);
    if (!g.length) return;
    const i = g.indexOf(secili);
    sec(g[i < 0 ? (adim > 0 ? 0 : g.length - 1) : (i + adim + g.length) % g.length].veri.id);
  }
  const turDugme = document.getElementById('tur');
  let turZaman = null, turYerleri = [], turSira = -1, turBekle = 7;
  function turYaz(calisiyor) {
    turDugme.querySelector('use').setAttribute('href', calisiyor ? '#i-dur' : '#i-tur');
    turDugme.querySelector('span').textContent = calisiyor ? 'Durdur ' + (turSira + 1) + '/' + turYerleri.length : 'Tur';
    turDugme.classList.toggle('calisiyor', calisiyor);
  }
  // Bülten sorusu: üçüncü durak görülünce, tur sürerken; üçüncüde kesilirse o an; daha kısa turun sonunda
  const turSor = (nasil) => { if (IZ.bulten && IZ.bulten.turSonu) IZ.bulten.turSonu(nasil); };
  function turDurdur() {
    if (turZaman === null) return;
    turZaman = null;
    if (turSira >= 2) setTimeout(() => { if (turZaman === null) turSor('kesildi'); }, 900);
    if (IZ.rehber) IZ.rehber.sus();
    controls.autoRotate = false;
    turYaz(false);
  }
  // Süzgeç ya da arama varsa tur yalnız listede görünenleri sırayla gezer, sonunda durur; yoksa hikâyesi olan yerleri gezer.
  // Ses açıksa her durakta anlatım bitince ilerler
  const TUR_SIRA = ['saat-kulesi', 'kemeralti', 'kizlaragasi', 'agora', 'kadifekale', 'asansor', 'pasaport', 'ataturk-aniti', 'buyuk-efes', 'eski-hilton', 'ataturk-muzesi', 'kulturpark', 'alsancak-gari', 'karsiyaka-iskele', 'bergama-akropol', 'alacati', 'efes', 'sirince'];
  function turAdim() {
    if (++turSira >= turYerleri.length) { turDurdur(); turSor('bitti'); return; }
    if (turSira === 3) turSor('suruyor');
    turZaman = 0;
    sec(turYerleri[turSira]);
    turYaz(true);
    const v = secili.veri, sesli = IZ.rehber && IZ.ses && IZ.ses.ayar.acik && IZ.rehber.anlat(v);
    turBekle = sesli ? 7 : Math.min(16, 6 + v.aciklama.length / 70); // sessiz turda kartı okuyacak kadar
  }
  function turBaslat() {
    turYerleri = suzgecVar() ? listelenen.slice() : TUR_SIRA.slice();
    if (!turYerleri.length) return;
    turSira = -1;
    turZaman = 0;
    controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotateSpeed = 1.2;
    turAdim();
  }
  turDugme.addEventListener('click', () => (turZaman === null ? turBaslat() : turDurdur()));
  turListe.addEventListener('click', () => { turDurdur(); turBaslat(); });
  document.getElementById('tumHarita').addEventListener('click', () => {
    turDurdur();
    kartiKapat();
    // Güneyden kuşbakışı bütün il
    const n1 = new THREE.Vector3(camera.aspect > 1.2 ? -22 : 8, 0, 20), k1 = n1.clone().addScaledVector(new THREE.Vector3(0, 0.86, 0.51), Math.min(controls.maxDistance, Math.max(600, 610 / camera.aspect)));
    ucus = { t: 0, n0: controls.target.clone(), n1, k0: camera.position.clone(), k1, sure: 1.8 };
  });
  document.getElementById('kartKapat').addEventListener('click', () => { turDurdur(); kartiKapat(); });
  document.getElementById('onceki').addEventListener('click', () => { turDurdur(); komsu(-1); });
  document.getElementById('sonraki').addEventListener('click', () => { turDurdur(); komsu(1); });
  window.addEventListener('keydown', (e) => {
    if (IZ.sahne.kameraSerbest) return; // uçuş ve vapur oyunları kendi tuşlarını dinler
    const oyunda = IZ.sahne.oyunAktif;
    if (e.ctrlKey || e.metaKey || e.altKey) return; // tarayıcının kendi kısayolları (büyütme, geri) çalışsın
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    // Klavyeyle bir panelin içinde gezene harita kısayolları karışmaz: oklar paneli kaydırır
    if (e.key !== 'Escape' && klavyede && e.target.closest && e.target.closest('#sol, #kart, #oyun, #defter, #kesfet, #hakkinda, #kaliteMenu, #sesMenu, #profilMenu, dialog') && !/^Page/.test(e.key)) return;
    if (e.key === 'Escape') { if (!document.querySelector('dialog[open], #hakkinda:not([hidden]), #defter:not([hidden]), #kesfet:not([hidden]), #sesMenu:not([hidden]), #kaliteMenu:not([hidden])')) { turDurdur(); kartiKapat(); } }
    else if (e.key === 'PageDown' && !oyunda) { turDurdur(); komsu(1); e.preventDefault(); }
    else if (e.key === 'PageUp' && !oyunda) { turDurdur(); komsu(-1); e.preventDefault(); }
    else if (GEZ_TUS[e.key]) { gezTus[GEZ_TUS[e.key]] = true; turDurdur(); e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => { if (GEZ_TUS[e.key]) gezTus[GEZ_TUS[e.key]] = false; });
  window.addEventListener('blur', () => { Object.keys(gezTus).forEach((k) => { gezTus[k] = false; }); });
  tuval.addEventListener('wheel', turDurdur, { passive: true });

  // Tıklama ve üzerine gelme
  const isin = new THREE.Raycaster();
  const fare = new THREE.Vector2();
  let basis = null, uzerinde = null;
  function yerYakala(e) {
    fare.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    isin.setFromCamera(fare, camera);
    const isabet = isin.intersectObjects(yerler.filter((y) => y.grup.visible).map((y) => y.grup), true)[0];
    if (!isabet) {
      let en = 34, bulunan = null;
      yerler.forEach((y) => {
        if (!y.ekranda || !y.grup.visible) return;
        const d = Math.hypot(e.clientX - y.ex, e.clientY - y.ey - 16);
        if (d < en) { en = d; bulunan = y; }
      });
      return bulunan;
    }
    let o = isabet.object;
    while (o && !o.userData.yerId) o = o.parent;
    return o ? yerBul(o.userData.yerId) : null;
  }
  tuval.addEventListener('pointerdown', (e) => { basis = [e.clientX, e.clientY]; turDurdur(); });
  tuval.addEventListener('pointerup', (e) => {
    if (!basis || Math.hypot(e.clientX - basis[0], e.clientY - basis[1]) > 5) return;
    const y = yerYakala(e);
    // Oyun sırasında tıklama oyuna gider
    if (IZ.sahne.tiklamaYakala) IZ.sahne.tiklamaYakala(y ? y.veri : null);
    else if (izmirli.tikla(isin)) return;
    else if (y) sec(y.veri.id);
  });
  // Işın izleme pahalıdır: son fare konumu saklanır, döngüde kare başına en çok bir kez bakılır
  let fareOlay = null;
  tuval.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') fareOlay = e; });
  tuval.addEventListener('pointerleave', () => { fareOlay = null; uzerindeSec(null); });
  function uzerindeSec(y) {
    if (y === uzerinde) return;
    uzerinde = y;
    etiketKirli = true;
    tuval.style.cursor = y ? 'pointer' : '';
  }
  function fareyeBak() {
    if (!fareOlay) return;
    if (!fareOlay.buttons && !IZ.sahne.kameraSerbest) uzerindeSec(yerYakala(fareOlay));
    fareOlay = null;
  }

  // ---------- Etiketler ----------
  // Konumlar kamera oynadıkça, çakışma hesabı en çok dört karede bir yenilenir; değişmeyen stil yazılmaz.
  const yazi = document.createElement('canvas').getContext('2d');
  function yaziGenisligi(oge, metin, harfArasi) {
    yazi.font = yaziTipi[oge.className] || (yaziTipi[oge.className] = getComputedStyle(oge).font);
    return yazi.measureText(metin).width + metin.length * (harfArasi || 0);
  }
  const yaziTipi = {}; // sınıf başına bir kez okunur
  yerler.forEach((y) => { y.gen = yaziGenisligi(y.etiket, y.veri.etiket || y.veri.ad) + (y.veri.kucuk ? 16 : 30); });
  semtler.forEach((s) => { s.gen = yaziGenisligi(s.el, s.ad, parseFloat(getComputedStyle(s.el).letterSpacing) || 0); });
  // Etiketler panellerin altında kalmasın
  const PANELLER = ['sol', 'modlar', 'kart', 'kucukHarita', 'gezinme', 'oyun', 'defter', 'gunluk', 'kesfet', 'hakkinda', 'not'].map((id) => document.getElementById(id));
  const kutuYap = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
  const cakisir = (a) => (b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  function goster(oge, dugum, acik) {
    if (oge.acik === acik) return;
    oge.acik = acik;
    dugum.style.display = acik ? '' : 'none';
  }
  function tasi(oge, dugum, sonek) {
    if (Math.abs(oge.ex - oge.yx) < 0.1 && Math.abs(oge.ey - oge.yy) < 0.1) return;
    oge.yx = oge.ex;
    oge.yy = oge.ey;
    dugum.style.transform = 'translate(' + oge.ex.toFixed(1) + 'px,' + oge.ey.toFixed(1) + 'px) ' + sonek;
  }
  // Uzaktan bakınca da adı görünsün istenenler: iki dünya mirası ve kentin simgesi
  const ONCELIK = { efes: 0.5, 'bergama-akropol': 0.5, 'saat-kulesi': 0.7, 'alacati': 0.75 };
  const sira = (y) => y.uzaklik * (y.acik ? 0.94 : 1) * (ONCELIK[y.veri.id] || 1);
  function etiketleriYerlestir() {
    const paneller = PANELLER.concat([...document.querySelectorAll('#topluluk .tKart')]).map((p) => p.getBoundingClientRect()).filter((r) => r.width).map((r) => kutuYap(r.left - 4, r.top - 4, r.right + 4, r.bottom + 4));
    const yerlesen = [], en = window.innerWidth;
    // Genel bakışta ekrana sığacak kadar, ilçe başına birkaç ad; yaklaşınca ya da süzgeç açıkken hepsi
    const genel = !seciliIlgi && !seciliIlce && camera.position.distanceTo(controls.target) > 70, enCok = genel ? Math.max(5, Math.min(14, Math.round(en * window.innerHeight / 85000))) : 999, ilceSayi = new Map();
    // Kameraya yakın olan kalır; açık etiketlere küçük bir öncelik verilir ki sınırda yanıp sönmesinler
    yerler.filter((y) => y.ekranda).sort((a, b) => sira(a) - sira(b)).forEach((y) => {
      const k = kutuYap(y.ex - y.gen / 2, y.ey - (y.veri.kucuk ? 20 : 38), y.ex + y.gen / 2, y.ey);
      const pay = y.acik ? 1 : 8, tasan = k.x0 < pay || k.x1 > en - pay; // açık etiketin payı küçüktür: kenarda yanıp sönmesin
      y.sigar = (y === secili || !tasan) && !yerlesen.some(cakisir(k)) && (y === secili || !paneller.some(cakisir(k)));
      // Atatürk Maskı seçiliyken arkadaki etiketler yüzün üstüne gelmesin
      if (secili && secili.veri.bakis && y !== secili && y.uzaklik > secili.uzaklik && Math.abs(y.ex - secili.ex) < 280 && y.ey > secili.ey - 20) y.sigar = false;
      // Seçili yapının önü boş kalsın: küçük yerlerin adları üstüne gelmesin
      if (secili && y !== secili && y.veri.kucuk && Math.abs(y.ex - secili.ex) < 110 && y.ey > secili.ey && y.ey < secili.ey + 200) y.sigar = false;
      if (y.sigar && y !== secili && genel) {
        const n = ilceSayi.get(y.veri.ilce) || 0;
        if (yerlesen.length >= enCok || n >= (en < 720 ? 3 : 5)) y.sigar = false; else ilceSayi.set(y.veri.ilce, n + 1);
      }
      if (y.sigar) yerlesen.push(k);
    });
    yerler.forEach((y) => {
      goster(y, y.etiket, y.ekranda && y.sigar);
      y.etiket.classList.toggle('secili', y === secili);
    });
    const ilceAdlari = []; // küçük semt adları görünen ilçe adlarının da üstüne binmez
    semtler.forEach((s) => {
      const k = kutuYap(s.ex - s.gen / 2, s.ey - 9, s.ex + s.gen / 2, s.ey + 9);
      const acik = s.ekranda && !yerlesen.some(cakisir(k)) && !paneller.some(cakisir(k)) && !(s.kucuk && ilceAdlari.some(cakisir(k)));
      goster(s, s.el, acik);
      if (acik && (s.dis || s.kucuk)) yerlesen.push(k); // sık dış ilçe adları ve küçük semt adları birbirine girmesin
      else if (acik) ilceAdlari.push(k);
    });
  }
  // Kadraj dışındaki ve çok uzaktaki katalog modelleri gölge haritasına çizilmez.
  // Kadraj payı gölgesi görünebilecekleri içeride tutar; uzaklık eşiğinin iki ayrı değeri sınırda gidip gelmeyi önler.
  function golgeSec(y, golgeli) {
    if (y.golgeli === golgeli) return;
    y.golgeli = golgeli;
    y.golgeliler.forEach((o) => { o.castShadow = golgeli; });
    if (golgeli) renderer.shadowMap.needsUpdate = true;
  }
  // Çok uzaktaki katalog modeli çizilmez (yalnız hafif kipte; bkz. goruntu.js uzakMekan). Görünürlük süzgecindir, katman kullanılır.
  function cizgiyeAl(y, cizgide) {
    if (y.cizgide === cizgide) return;
    y.cizgide = cizgide;
    y.grup.traverse((o) => { o.layers.mask = cizgide ? 1 : 0; });
  }
  // Dar ekranda kart açıkken görüntü yukarı, yatay telefonda sola kaydırılır: seçilen yapı kartın bıraktığı boşluğun ortasında kalır
  // Üst menü ile kart arasında kalan boşluk ölçülür; paneller değişince yenilenir
  let kadraj = 0, kadrajX = 0, bos = null;
  function bosAlan() {
    if (bos) return bos;
    const h = window.innerHeight, u = sol.getBoundingClientRect().bottom + 6, a = yatayTelefon.matches ? h : h - kart.offsetHeight;
    return (bos = a - u < 130 ? { ust: Math.max(0, a - 130), alt: a } : { ust: u, alt: a });
  }
  const bosYenile = () => { bos = null; };
  window.addEventListener('resize', bosYenile);
  if (window.ResizeObserver) { const g = new ResizeObserver(bosYenile); g.observe(kart); g.observe(sol); }
  function kadrajGuncelle(dt, w, h) {
    const acik = darEkran.matches && !kart.hidden && !IZ.sahne.oyunAktif;
    const b = acik && bosAlan(), istenen = acik ? h / 2 - (b.ust + b.alt) / 2 : 0, istenenX = acik && yatayTelefon.matches ? kart.offsetWidth / 2 : 0;
    if (kadraj === istenen && kadrajX === istenenX) return;
    const yaklas = (a, b) => (Math.abs(b - a) < 0.5 ? b : a + (b - a) * (1 - Math.exp(-dt * 6)));
    kadraj = yaklas(kadraj, istenen);
    kadrajX = yaklas(kadrajX, istenenX);
    if (kadraj || kadrajX) camera.setViewOffset(w, h, kadrajX, kadraj, w, h); else camera.clearViewOffset();
  }
  const sonKamera = new THREE.Matrix4(), sonIzdusum = new THREE.Matrix4();
  let etiketBorcu = true;
  function kameraOynadi() {
    if (sonKamera.equals(camera.matrixWorld) && sonIzdusum.equals(camera.projectionMatrix)) return false;
    sonKamera.copy(camera.matrixWorld);
    sonIzdusum.copy(camera.projectionMatrix);
    return true;
  }

  // ---------- Döngü ----------
  const saat = new THREE.Clock();
  const v = new THREE.Vector3();
  let kareSayisi = 0, filmYakin = 0, filmOran = 0; // geniş ekranda film kırpılarak dolar: harita aynı yakınlıkla başlayıp açılır
  let istek = 0, calisiyor = false, baglamYok = false;
  // Döngüyü başlatır ya da kaldığı yerden sürdürür; durduğu süre sahne saatine eklenmez
  function surdur() {
    if (!calisiyor || istek || baglamYok || document.hidden) return;
    const an = saat.elapsedTime;
    saat.getDelta();
    saat.elapsedTime = an;
    istek = requestAnimationFrame(kare);
  }
  document.addEventListener('visibilitychange', surdur);
  function kare() {
    istek = 0;
    if (baglamYok) return;
    const gecen = saat.getDelta(), dt = Math.min(gecen, 0.05);
    const t = saat.elapsedTime;
    // Film haritayı örterken çizim durur: video takılmaz, pil harcanmaz
    if (kareSayisi > 12 && IZ.film && IZ.film.oynuyor) { istek = requestAnimationFrame(kare); return; }
    if (filmYakin) { filmYakin = Math.max(0, filmYakin - Math.min(gecen, 0.1) / 2.2); camera.zoom = 1 + filmOran * filmYakin * filmYakin * (3 - 2 * filmYakin); camera.updateProjectionMatrix(); }

    gokyuzu.guncelle(dt, t);
    const isik = gokyuzu.isik;
    geceIsiklari(isik);
    su.guncelle(dt, t, isik, gokyuzu.suRenk);
    zemin.guncelle(dt, t, isik);
    sehir.guncelle(dt, t, isik);
    dis.guncelle(dt, t, isik);
    tasitlar.guncelle(dt * (IZ.sahne ? IZ.sahne.zamanOlcegi : 1), t, isik);
    izmirli.guncelle(dt, t, isik);
    gurur.guncelle(dt, t, isik);
    if (turZaman !== null) {
      turZaman += dt;
      if (turZaman > turBekle && !(IZ.rehber && IZ.rehber.konusuyor)) turAdim();
    }

    if (!IZ.sahne || !IZ.sahne.kameraSerbest) gezinmeGuncelle(dt);
    if (ucus && ucus.kure0) suzul(Math.min(gecen, 0.1));
    else if (ucus) {
      ucus.t = Math.min(1, ucus.t + dt / (ucus.sure || 1.1));
      const k = ucus.t < 0.5 ? 2 * ucus.t * ucus.t : 1 - Math.pow(-2 * ucus.t + 2, 2) / 2;
      controls.target.lerpVectors(ucus.n0, ucus.n1, k);
      camera.position.lerpVectors(ucus.k0, ucus.k1, k);
      if (ucus.yay) camera.position.y += Math.sin(Math.PI * k) * ucus.yay;
      if (ucus.t >= 1) ucus = null;
    }
    if (!(IZ.sahne && IZ.sahne.kameraSerbest)) {
      // Bakılan nokta haritanın dışına ve yerin altına kaçmasın
      const h = controls.target;
      h.set(Math.min(DX1 - 2, Math.max(DX0 + 2, h.x)), Math.min(30, Math.max(0, h.y)), Math.min(-DY0 - 2, Math.max(-DY1 + 2, h.z)));
      controls.update(); // uçuş oyununda kamerayı oyun yönetir
    }
    if (ucus && ucus.kure0) ucus.son = camera.position.clone();
    if (IZ.sahne) fareyeBak();

    const w = window.innerWidth, h = window.innerHeight;
    camera.updateMatrixWorld();
    if (IZ.sahne) kadrajGuncelle(dt, w, h);
    const oynadi = kameraOynadi();
    if (oynadi) kucukHaritaGuncelle();
    yerler.forEach((y) => {
      const hedefOlcek = (y === uzerinde || y === secili ? 1.08 : 1) * y.taban;
      if (y.olcek !== hedefOlcek) {
        y.olcek = Math.abs(hedefOlcek - y.olcek) < 0.0005 ? hedefOlcek : y.olcek + (hedefOlcek - y.olcek) * 0.2;
        y.grup.scale.setScalar(y.olcek);
        y.grup.updateMatrix();
        y.grup.matrixWorldNeedsUpdate = true;
      }
      if (y.grup.userData.igne) y.grup.position.y = (y.veri.kot || 0) + 0.5 + Math.sin(t * 2 + y.veri.konum[0]) * 0.25, y.grup.updateMatrix(), y.grup.matrixWorldNeedsUpdate = true;
      if (oynadi || etiketKirli || ayarKirli) {
        v.copy(y.capa).project(camera);
        const kameraUzak = y.capa.distanceTo(camera.position), ax = Math.abs(v.x), ay = Math.abs(v.y);
        y.kadrajda = kameraUzak < 45 || (v.z < 1 && ax < 1.5 && ay < 1.7);
        // Ekranda birkaç pikselin altında kalan parçalar çizilmez (eşik: goruntu.js ayrinti)
        IZ.ayrintiSec(y.aglar, kameraUzak * ayar.ayrinti / h);
        if (y.veri.kucuk) cizgiyeAl(y, y === secili || y.veri.boy * h * 1.37 > ayar.uzakMekan * kameraUzak);
        if (y.golgeliler.length) golgeSec(y, y.kadrajda && kameraUzak < (y.golgeli ? 235 : 215));
        y.ekranda = y.grup.visible && v.z < 1 && ax < 1.1 && ay < 1.1;
        if (y.veri.kucuk && y !== secili && y !== uzerinde && !seciliIlgi && kameraUzak > 78) y.ekranda = false;
        y.ex = ((v.x + 1) / 2) * w;
        y.ey = ((1 - v.y) / 2) * h;
        if (y === secili && y.ekranda && y.gen < w - 16) y.ex = Math.min(w - y.gen / 2 - 8, Math.max(y.gen / 2 + 8, y.ex)); // seçilenin adı hep bütün görünür
        y.uzaklik = y === secili ? -1 : kameraUzak + (y.veri.kucuk ? 25 : 0);
      }
      if (y.grup.userData.guncelle && y.grup.visible && y.kadrajda) y.grup.userData.guncelle(t);
    });
    ayarKirli = false;
    // Semt adları: yalnızca uzaktan bakarken görünür
    if (oynadi) {
      const uzaklik = camera.position.distanceTo(controls.target), uzak = uzaklik > 62, orta = uzaklik > 44 && uzaklik < 260, ilden = camera.position.y > 105; // dış ilçe adları yalnız yüksekten, küçük semt adları orta uzaklıkta
      semtler.forEach((s) => {
        v.copy(s.nokta).project(camera);
        s.ekranda = (s.dis ? ilden : s.kucuk ? orta : uzak) && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
        s.ex = ((v.x + 1) / 2) * w;
        s.ey = ((1 - v.y) / 2) * h;
      });
      etiketBorcu = true;
    }
    if (!document.body.classList.contains('oyun') && !document.body.classList.contains('taksi')) {
      if (etiketKirli || (etiketBorcu && kareSayisi % 4 === 0)) {
        etiketleriYerlestir();
        etiketKirli = etiketBorcu = false;
      }
      yerler.forEach((y) => { if (y.acik) tasi(y, y.etiket, 'translate(-50%,-100%)'); });
      semtler.forEach((s) => { if (s.acik) tasi(s, s.el, 'translate(-50%,-50%)'); });
    }

    if (IZ.sahne) IZ.sahne.kareler.forEach((f) => f(dt, t));
    // Gölgeler: gün modu değişirken her kare, diğer zamanlarda birkaç karede bir (goruntu.js golgeAra)
    kareSayisi++;
    if (kareSayisi < 4 || kareSayisi % ayar.golgeAra === 0 || gokyuzu.geciste) renderer.shadowMap.needsUpdate = true;
    goruntu.ciz(dt, t, isik);
    kaliteIzle(gecen);
    if (!document.hidden) istek = requestAnimationFrame(kare); // sekme gizliyken durur, dönünce surdur()
  }

  // ---------- Ekran kartı bağlamı koparsa ----------
  // Telefonda bellek dolunca ya da uygulama arkada kalınca tarayıcı WebGL bağlamını geri alabilir. Döngü durur, ileti çıkar;
  // bağlam dönerse three.js kaynakları yeniden yükler ve harita kaldığı yerden sürer.
  const baglamKutu = document.getElementById('baglam');
  document.getElementById('baglamYenile').addEventListener('click', () => location.reload());
  tuval.addEventListener('webglcontextlost', () => {
    baglamYok = true;
    cancelAnimationFrame(istek);
    istek = 0;
    if (!document.hidden) try { sessionStorage.setItem('izmir-baglam-koptu', '1'); } catch (e) { /* saklama kapalı */ }
    // Hemen geri gelen bağlam için ileti yanıp sönmesin
    setTimeout(() => { if (baglamYok) { baglamKutu.hidden = false; [...document.body.children].forEach((x) => { if (x !== baglamKutu) x.inert = true; }); document.getElementById('baglamYenile').focus({ preventScroll: true }); } }, 700);
  });
  tuval.addEventListener('webglcontextrestored', () => {
    baglamYok = false;
    baglamKutu.hidden = true;
    [...document.body.children].forEach((x) => { x.inert = false; });
    baglamKoptu = true;
    ayarKirli = true;
    if (kaliteTercihi === 'otomatik' && DOKUNMATIK) kaliteUygula('hafif'); else goruntu.kaliteSec(goruntu.kalite); // çizim hedefleri yeniden kurulur
    renderer.shadowMap.needsUpdate = true;
    surdur();
  });
  // Açılış süzülüşü: kamera körfezin üstünde, ufka bakarken başlar ve yükselerek başlangıç görünümüne gelir. Dokunma, tekerlek ya da tuş keser;
  // kamerayı başka biri (oyun, betik) oynatırsa da biter.
  const perdeAc = () => document.body.classList.remove('acilis'); // paneller kamera yerine otururken belirir
  function suzul(gecenSn) {
    if (IZ.sahne && (IZ.sahne.kameraSerbest || IZ.sahne.oyunAktif) || (ucus.son && ucus.son.distanceToSquared(camera.position) > 0.01)) { ucus = null; perdeAc(); return; }
    ucus.t = Math.min(1, ucus.t + gecenSn / 5.4);
    if (ucus.t > 0.72) perdeAc();
    const k = 1 - Math.pow(1 - ucus.t, 3), a = ucus.kure0, b = ucus.kure1;
    controls.target.lerpVectors(ucus.n0, ucus.n1, k);
    camera.position.setFromSphericalCoords(a.radius + (b.radius - a.radius) * k, a.phi + (b.phi - a.phi) * k, a.theta + (b.theta - a.theta) * k).add(controls.target);
    if (ucus.t >= 1) ucus = null;
  }
  // Adres çubuğundaki #yer-kimliği ile doğrudan bir yere açılır
  let acilisYeri = '';
  try { acilisYeri = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* bozuk adres */ }
  function suzulKur() {
    if (yerBul(acilisYeri) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Film oynadıysa kamera zaten yerindedir, süzülüş yinelenmez
    if (IZ.film && IZ.film.oynuyor) { document.body.classList.add('acilis'); IZ.film.kapanis = (oynadi, oran) => { if (oran > 1.02) { filmYakin = 1; filmOran = oran - 1; } setTimeout(perdeAc, 500); }; return; }
    const kure1 = new THREE.Spherical().setFromVector3(BAS_KAMERA.clone().sub(BAS_HEDEF));
    ucus = { t: 0, n0: BAS_HEDEF.clone(), n1: BAS_HEDEF.clone(), kure0: new THREE.Spherical(kure1.radius * 0.86, 1.349, kure1.theta), kure1 };
    document.body.classList.add('acilis');
    const kes = () => { perdeAc(); if (ucus && ucus.kure0) ucus = null; };
    ['pointerdown', 'wheel', 'keydown'].forEach((olay) => window.addEventListener(olay, kes, { capture: true, passive: true, once: true }));
  }
  // Açık sayfada adrese yapıştırılan yer bağlantısı da çalışır
  window.addEventListener('hashchange', () => {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
    const y = yerBul(id);
    if (y && y !== secili && !IZ.sahne.oyunAktif) { if (IZ.kesfet) IZ.kesfet.kapa(); sec(id); }
  });
  // Gölgelendiriciler yükleme ekranı canlıyken arka planda derlenir; çizim sonra başlar
  gokyuzu.guncelle(0.001, 0); // ortam haritası hazır olsun
  goruntu.hazirla().catch(() => {}).then(() => {
    saat.getDelta();
    calisiyor = true;
    suzulKur();
    kare();
    document.body.classList.add('hazir');
    kalaniKur();
    setTimeout(() => { if (!(IZ.film && IZ.film.suruyor)) perdeAc(); }, 9000);
    if (yerBul(acilisYeri)) sec(acilisYeri);
  });

  // Açılışta kısa bir gezinme ipucu; ilk dokunuşta ya da birkaç saniye sonra kaybolur
  (function () {
    const b = document.getElementById('bildirim');
    if (!b) return;
    if (ilkGece) b.dataset.gece = '1';
    b.textContent = ilkGece ? 'İzmir\'de şu an gece.' : darEkran.matches || DOKUNMATIK ? 'Tek parmak: kaydır · İki parmak: yakınlaş ve döndür' : 'Sürükle: kaydır · Sağ tuş: döndür · Tekerlek: yakınlaş · Ok tuşları da çalışır';
    if (ilkGece) {
      const g = document.createElement('button');
      g.type = 'button';
      g.textContent = 'Şimdiki hâlini göster';
      g.addEventListener('click', () => { b.hidden = true; document.getElementById('modlar').classList.add('acik'); document.querySelector('#modlar button[data-mod="simdi"]').click(); });
      b.append(' ', g);
    }
    // Yazıyı gösterir; süre dolunca ya da dönen işlev çağrılınca, ekranda hâlâ bu yazı duruyorsa kaldırır
    const goster = (sure) => {
      b.hidden = false;
      let yazi = null; // ekranda duran yazı (İngilizce görünümde çevrilmiş olabilir)
      requestAnimationFrame(() => { yazi = b.textContent; });
      const gizle = () => { if (yazi !== null && b.textContent === yazi) b.hidden = true; };
      setTimeout(gizle, sure);
      return gizle;
    };
    // İlk gelişte tek çağrı: hiç kart açmamış olana ne yapacağı söylenir; ilk kart açılınca ya da 40 saniye sonra kalkar, haritayı kaydırmak kaldırmaz
    const cagri = () => {
      if (kartGormus || !kart.hidden) return false;
      delete b.dataset.gece;
      b.textContent = darEkran.matches || DOKUNMATIK ? 'Bir yapının adına dokunun' : 'Bir yapının adına tıklayın';
      ipucuGizle = goster(40000);
      return true;
    };
    if (!ilkGece && cagri()) return;
    const gizle = goster(12000);
    // Gece notu kalkınca (süre, ilk dokunuş ya da ışık seçimi) sıra çağrıya gelir
    const bitir = () => { gizle(); if (ilkGece && b.hidden) cagri(); };
    ipucuGizle = gizle;
    if (ilkGece) setTimeout(bitir, 12100);
    modDugmeleri.forEach((x) => x.addEventListener('click', bitir, { once: true }));
    tuval.addEventListener('pointerdown', bitir, { once: true });
  })();

  // Dışa açılanlar: hata ayıklama ve oyunlar (js/oyun.js) için
  IZ.sahne = {
    scene, camera, controls, sec, yerler, ilkKartBekliyor: () => !kartGormus, turda: () => turZaman !== null, renderer, D, araziKodu, kiyiUzakligi: B.kiyiUzakligi, kartiKapat, turDurdur,
    ilceyeGit, kareler: [], tiklamaYakala: null, kameraSerbest: false, oyunAktif: false, gokyuzu, goruntu, modKur, hepsiniKur, listeyiCiz, yerSecildi: null, izmirli, secili: () => secili && secili.veri,
    zamanOlcegi: 1, tasitlar, binalar: sehir.binalar, hatlar: zemin.hatlar, duraklar: zemin.donat, tepeKotu: B.tepeKotu,
  };
})().catch((e) => { setTimeout(() => { throw e; }); }); // yükleme ekranındaki hata iletisi window.error ile çalışır
