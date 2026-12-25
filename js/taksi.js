// İzmir Taksi: müşteriyi al, yetiştir, araya drift, sollama ve mistik olay sıkıştır. Süre bitene kadar sürer.
// Yol ağı js/taksiyol.js'ten, sesler js/taksises.js'ten, müşteriler, lezzetler, görevler ve olaylar js/izmirli.js'ten gelir.
(function () {
  const THREE = window.THREE, IZ = window.IZ, S = IZ.sahne;
  if (!S || !IZ.oyun || !IZ.taksiYol) return;
  const { hazirla, bitir, rekor, sonEkrani, kamerayiBirak, kutu, tuslar, temizleyici } = IZ.oyun.ortak;
  const V = THREE.Vector3, rast = Math.random, sec = (l) => l[Math.floor(rast() * l.length)], kis = THREE.MathUtils.clamp;
  const aciFark = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const yumusa = (hiz, dt) => 1 - Math.exp(-hiz * dt);
  // Dünya: 1 birim yaklaşık 4 metre; yön a için ileri (cos a, -sin a), sağ (sin a, cos a)
  const HIZ = 6.6, NITRO_HIZ = 10.4, KMS = 13, METRE = 60, YER = 0.05;
  const SURE_BAS = 75, SURE_COK = 95;
  const DINGIL = 0.65, TUTUS = 11.5; // dingil aralığı (birim), lastiğin taşıdığı yanal ivme
  const VITES = [0, 1.7, 3.1, 4.6, 6.1, 9.5]; // her vitesin en yüksek hızı, birim/sn
  const TUS = {
    KeyW: 'gaz', ArrowUp: 'gaz', KeyS: 'fren', ArrowDown: 'fren', KeyA: 'sol', ArrowLeft: 'sol', KeyD: 'sag', ArrowRight: 'sag',
    Space: 'el', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyH: 'korna', KeyC: 'kamera', KeyR: 'don', KeyP: 'dur', Escape: 'cik'
  };
  const UZAKLIK_RENK = ['#4fae5a', '#e9a92c', '#d9512f', '#3f8fe0']; // kısa, orta, uzun, şehir boyu
  const YOL_AD = ['kısa yol', 'orta yol', 'uzun yol', 'şehir boyu'], UZUN_YOL = 75; // bu uzunluğu (birim) geçen yolculukta süre binişte verilir
  const DOKUNMA = window.matchMedia('(pointer: coarse)').matches;
  // Nasıl oynanır: ilk açılışta ve her duraklatmada görünür
  const BILGI = [
    ['Nitro', DOKUNMA ? 'Şimşek düğmesi' : 'Shift', 'Basılı tut: araba fırlar. Mavi çubuk bitene kadar sürer.'],
    ['Drift', DOKUNMA ? 'Lastik izi düğmesi' : 'Boşluk', 'Hızlıyken dön ve bas. Nitroyu doldurur, para kazandırır.'],
    ['Kıl payı', '', 'Arabaların dibinden çarpmadan geç: nitro ve ek süre.'],
    ['Gevrek, boyoz, kumru', '', 'Yoldaki yiyecekleri topla: süre, nitro ya da para.'],
    ['Müşteri', '', 'Işıklı halkada dur. Yeşil kısa, sarı orta, kırmızı uzun yol; mavi şehir boyu gider, binince ek süre verir.']
  ].concat(DOKUNMA ? [] : [['Diğer tuşlar', 'W A S D', 'ya da oklarla sür. H korna, C kamera, R yola dön, P duraklat.']]);

  // ---------- Dokular ve malzemeler (oyun açıldıkça kurulur, sonra saklanır) ----------
  let gorsel = null;
  function gorseller() {
    if (gorsel) return gorsel;
    const leke = (f) => { const c = document.createElement('canvas'); c.width = c.height = 64; f(c.getContext('2d')); return new THREE.CanvasTexture(c); };
    const golge = leke((x) => { const g = x.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.55, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    // Far ışığı: iki farın üst üste binen, uzadıkça açılıp solan yumuşak izi
    const far = leke((x) => {
      const r = x.createImageData(64, 64);
      for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
        const u = i / 63, en = 0.07 + u * 0.3, iz = (m) => Math.exp(-Math.pow(((j - 31.5) / 32 - m) / en, 2) * 1.6), k = Math.min(1, u * 5) * Math.pow(1 - u, 1.3) * (iz(-0.16) + iz(0.16)) * 0.62, n = (j * 64 + i) * 4;
        r.data[n] = 255; r.data[n + 1] = 232; r.data[n + 2] = 184; r.data[n + 3] = Math.min(255, k * 255) * Math.min(1, Math.min(j, 63 - j) / 8);
      }
      x.putImageData(r, 0, 0);
    });
    // Yere serilen öğelerin derinliği kameraya doğru kaydırılır: kaldırım ve döşeme çıkıntılarının altında kalmazlar
    const one = (m, k) => { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n{ vec4 y = projectionMatrix * vec4(mvPosition.xyz * (1. - ${k} / max(1., length(mvPosition.xyz))), 1.); gl_Position.z = y.z / y.w * gl_Position.w; }`); }; m.customProgramCacheKey = () => 'one' + k; return m; };
    const duz = (renk, ek) => new THREE.MeshBasicMaterial(Object.assign({ color: renk, transparent: true, depthWrite: false }, ek));
    // Müşteri ve hedef işareti: yerde halka, kenarında yukarı doğru saydamlaşan ışık perdesi, ortasında ince sütun
    const p = [], r = [], d = [];
    const serit = (r0, y0, a0, r1, y1, a1) => { const n = p.length / 3; for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); p.push(c * r0, y0, s * r0, c * r1, y1, s * r1); r.push(1, 1, 1, a0, 1, 1, 1, a1); if (i) { const j = n + i * 2; d.push(j - 2, j - 1, j, j - 1, j + 1, j); } } };
    serit(0.86, 0.02, 0.15, 1, 0.02, 1); serit(1, 0.02, 1, 1.05, 0.02, 0); serit(1, 0.02, 0.5, 1, 0.75, 0); serit(0.05, 0.4, 0.45, 0.02, 26, 0);
    const isaretGeo = new THREE.BufferGeometry();
    isaretGeo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    isaretGeo.setAttribute('color', new THREE.Float32BufferAttribute(r, 4));
    isaretGeo.setIndex(d);
    return (gorsel = { golge, far, duz, one, isaretGeo, isaretMat: UZAKLIK_RENK.map((k) => duz(k, { vertexColors: true, side: THREE.DoubleSide, fog: false })) });
  }

  // Tek çizimlik parçacık havuzu: duman, kıvılcım, su, konfeti
  function parcacikHavuzu() {
    const N = 260, konum = new Float32Array(N * 3), renk = new Float32Array(N * 4), boy = new Float32Array(N), p = Array.from({ length: N }, () => ({ o: 0 })), g = new THREE.BufferGeometry(), c = new THREE.Color();
    g.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    g.setAttribute('renk', new THREE.BufferAttribute(renk, 4));
    g.setAttribute('boy', new THREE.BufferAttribute(boy, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { olcek: { value: 600 } },
      vertexShader: 'attribute vec4 renk; attribute float boy; varying vec4 r; uniform float olcek; void main(){ r = renk; vec4 k = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * k; gl_PointSize = min(160., boy * olcek / max(.2, -k.z)); }',
      fragmentShader: 'varying vec4 r; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(r.rgb, r.a * (1. - smoothstep(.35, 1., d)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    }));
    m.frustumCulled = false;
    m.renderOrder = 20;
    let sira = 0;
    return {
      nesne: m,
      // o: { renk, omur, boy, buyu, cek: yerçekimi, alfa }
      at(x, y, z, vx, vy, vz, o) { Object.assign(p[sira], { x, y, z, vx, vy, vz, o: o.omur, top: o.omur, b: o.boy, buyu: o.buyu || 0, cek: o.cek || 0, alfa: o.alfa || 1 }); c.set(o.renk); p[sira].r = c.r; p[sira].g = c.g; p[sira].m = c.b; sira = (sira + 1) % N; },
      sac(x, y, z, adet, guc, renkler, o) { for (let i = 0; i < adet; i++) { const a = rast() * 6.283, h = guc * (0.3 + rast()); this.at(x, y, z, Math.cos(a) * h, guc * (0.35 + rast() * 0.9), Math.sin(a) * h, Object.assign({ omur: 0.45 + rast() * 0.5, boy: 0.07, cek: 8, renk: sec(renkler) }, o)); } },
      guncelle(dt) {
        let var_ = false;
        p.forEach((q, i) => {
          if (q.o <= 0) { boy[i] = 0; return; }
          var_ = true;
          q.o -= dt; q.vy -= q.cek * dt; q.x += q.vx * dt; q.y = Math.max(0.05, q.y + q.vy * dt); q.z += q.vz * dt; q.b += q.buyu * dt;
          konum[i * 3] = q.x; konum[i * 3 + 1] = q.y; konum[i * 3 + 2] = q.z;
          renk[i * 4] = q.r; renk[i * 4 + 1] = q.g; renk[i * 4 + 2] = q.m; renk[i * 4 + 3] = q.alfa * Math.max(0, q.o / q.top); boy[i] = q.b;
        });
        m.visible = var_;
        if (var_) ['position', 'renk', 'boy'].forEach((a) => { g.attributes[a].needsUpdate = true; });
      }
    };
  }

  // Kamera ile taksinin arasına giren her şey (yapı, ağaç, direk) noktacıklı saydamlaşır; böylece kamera kaçmak zorunda kalmaz, yolu hep aynı açıdan gösterir.
  // xyz: taksinin göz uzayındaki yeri, w: açılan yolun yarıçapı (0 kapalı); tUst: göz uzayında yukarısı (zemin ve kaldırım hiç silinmez)
  const aralik = { value: new THREE.Vector4() }, ustYon = { value: new THREE.Vector3(0, 1, 0) }, SEYRELT = `#include <clipping_planes_fragment>
    if (tAralik.w > 0.) {
      vec3 tP = -vViewPosition; float tU = length(tAralik.xyz), tB = dot(tP, tAralik.xyz) / tU, tR = length(tP - tAralik.xyz * tB / tU);
      float tK = max(smoothstep(tAralik.w * .6, tAralik.w, tR), smoothstep(tU - .6, tU - .3, tB)) * smoothstep(.5, 1.1, length(tP));
      tK = max(tK, 1. - smoothstep(-.05, .2, dot(tP - tAralik.xyz, tUst)));
      if (tK < .98 && tK <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;
    }`;
  let seyrek = false;
  function seyreltmeKur() { // bir kez: harita malzemeleri yerinde değişir, oyun dışında etkisizdir
    if (seyrek) return;
    seyrek = true;
    const mat = new Set();
    const al = (n) => { if (n.isMesh) [].concat(n.material).forEach((m) => { if (m.isMeshStandardMaterial) mat.add(m); }); };
    S.scene.children.forEach(al);
    S.yerler.forEach((y) => { if (!y.veri.dis) y.grup.traverse(al); });
    S.duraklar.traverse(al);
    mat.forEach((m) => {
      const once = m.onBeforeCompile, ad = m.customProgramCacheKey();
      m.onBeforeCompile = function (g, r) {
        once.call(m, g, r);
        g.uniforms.tAralik = aralik; g.uniforms.tUst = ustYon;
        g.fragmentShader = 'uniform vec4 tAralik;\nuniform vec3 tUst;\n' + g.fragmentShader.replace('#include <clipping_planes_fragment>', SEYRELT);
      };
      m.customProgramCacheKey = () => ad + '-seyrek';
      m.needsUpdate = true;
    });
  }

  // Müşterilerin görünüşü (bkz. IZ.parca.yolcu); listede olmayan sade giyimlidir
  const GORUNUM = {
    gevrekci: { sapka: 'kasket', biyik: true, onluk: true, sac: '#3a2f28' }, boyozcu: { kadin: true, topuz: true, sac: '#5a3a24', canta: '#7a4a33', pantolon: '#3b4456' },
    sahil: { kadin: true, etek: true, sac: '#77563a', sapka: 'hasir', canta: '#d9c48f', ayakkabi: '#e8e4da' }, karsiyakali: { sac: '#231b16', atki: '#c8362c', pantolon: '#33373c', ayakkabi: '#e8e4da' },
    teyze: { kadin: true, yasli: true, etek: true, etekRenk: '#4b3f55', sapka: 'yazma', canta: '#5b7a4a' }, elektrikci: { sapka: 'baret', biyik: true, pantolon: '#2f4f7a', kisa: false },
    klorakci: { kadin: true, topuz: true, onluk: true, sac: '#32251e' }, marti: { sac: '#5a3a24', sakal: true, canta: '#2a2522', pantolon: '#7d7466' },
    damat: { sac: '#231b16', biyik: true, onluk: true, kisa: false, pantolon: '#2a2c33' }, kedici: { kadin: true, yasli: true, topuz: true, gozluk: true, etek: true, etekRenk: '#5b4a3a' },
    kumrucu: { sapka: 'kasket', sapkaRenk: '#f3efe6', onluk: true, biyik: true, sac: '#9b958d' }, turist: { sac: '#77563a', gozluk: true, sapka: 'hasir', canta: '#c26a2e', pantolon: '#a08f6c' },
    balikci: { yasli: true, sakal: true, sapka: 'kaptan', kisa: false, pantolon: '#27303f' }, homeros: { yasli: true, sakal: true, kaftan: true, sapka: 'bant', atki: '#efe8d8' },
    amazon: { kadin: true, etek: true, sac: '#40291c', sapka: 'bant', etekRenk: '#8a5a34', ayakkabi: '#8a5a34' }, ruyaci: { kaftan: true, sac: '#40291c', sakal: true },
    mektup: { kadin: true, yasli: true, topuz: true, gozluk: true, etek: true, canta: '#3b2f2a', kisa: false }, tarif: { yasli: true, biyik: true, onluk: true, sapka: 'kasket', sapkaRenk: '#f3efe6' },
    'marti-pasa': { kadin: true, sac: '#40291c', etek: true, etekRenk: '#f0ebe0' }, plak: { sac: '#231b16', sakal: true, gozluk: true, kisa: false, canta: '#7a4a33' }
  };

  // Araçların altındaki yumuşak gölge, tek ağda
  const tasiyici = new THREE.Object3D(), GIZLI = new THREE.Matrix4().makeScale(0, 0, 0);
  const ornekli = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, GIZLI); return m; };

  const HUD = '<div class="tUst"><div class="tPara"><b>0 ₺</b><small>0 yolcu</small><small class="tFark" hidden></small></div><div class="tSure"><b>' + SURE_BAS + '</b><small>saniye</small></div>' +
    '<div class="tDugme"><button type="button" data-d="kamera" aria-label="Kamerayı değiştir (C)" title="Kamera (C)"></button><button type="button" data-d="ses" aria-label="Sesi kapat ya da aç"></button><button type="button" data-d="dur" aria-label="Duraklat, nasıl oynanır" title="Duraklat, nasıl oynanır (P)"></button><button type="button" data-d="cik" aria-label="Oyundan çık"></button></div></div>' +
    '<div class="tHedef"><i></i><span><b></b><small></small></span></div>' +
    '<div class="tBalon" role="status" hidden><b></b><span></span></div><div class="tGorev" hidden><b></b><span></span><i><u></u></i></div>' +
    '<div class="tBuyuk" aria-hidden="true"></div><div class="tPop" aria-hidden="true"></div>' +
    '<canvas class="tHarita" width="300" height="300" aria-label="Küçük harita"></canvas>' +
    '<div class="tHiz"><span class="tKombo"><b>×1</b><i><u></u></i></span><b class="tKm">0</b><small>km/sa</small><span class="tVites" aria-hidden="true"><b>1</b><i><u></u></i></span><span class="tNitroAd"><span>Nitro</span>' + (DOKUNMA ? '' : '<kbd>Shift</kbd>') + '</span><i class="tNitro"><u></u></i></div>' +
    '<div class="tTul" hidden></div><div class="tDurak" hidden><div><b>Duraklatıldı</b><span>Taksimetre bekliyor, çay soğuyor.</span><dl>' +
    BILGI.map(([ad, tus, anlat]) => '<div><dt>' + ad + (tus ? ' <kbd>' + tus + '</kbd>' : '') + '</dt><dd>' + anlat + '</dd></div>').join('') + '</dl><button type="button">Devam et</button></div></div>';

  // ---------- Skor yarışı ----------
  // Sunucu yok: skorlar bu tarayıcıda durur, arkadaşa giden bağlantı yalnız tutarı ve kalkış ilçesinin sırasını taşır (#taksi=12450-5)
  const lira = (n) => Math.round(n).toLocaleString('tr') + '\u00a0₺'; // tutar satır sonunda bölünmez
  const DEPO = { skor: 'izmir-taksi-skorlar', ilce: 'izmir-taksi-ilce' };
  let meydan = 0, meydanIlce = ''; // arkadaşın skoru ve kalktığı ilçe; geçilene kadar oturum boyunca durur
  const depoOku = (ad) => { try { return localStorage.getItem(ad); } catch (e) { return null; } };
  const depoYaz = (ad, deger) => { try { localStorage.setItem(ad, deger); } catch (e) { /* saklama kapalı */ } };
  const ilceOku = () => { if (meydanIlce) return meydanIlce; const i = depoOku(DEPO.ilce); return IZ.ILCELER.includes(i) ? i : ''; };
  // Taksinin kalkabildiği ilçeler: yol ağı yalnız merkezdedir, dış ilçelere taksi gitmez
  const ilceYerleri = (ilce) => S.yerler.filter((y) => y.veri.hazir && !y.veri.dis && y.veri.ilce === ilce);
  const kalkisVar = (ilce) => ilceYerleri(ilce).length > 0;
  let kartGoruldu = false; // başlangıç kartı ziyarette bir kez açılır
  const haftaBasi = (d) => { const g = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return g.getTime(); };
  function skorlar() { // { enler: [{ p, t }], hafta: { b: haftanın başı, p } }
    let k = null;
    try { k = JSON.parse(depoOku(DEPO.skor)); } catch (e) { /* bozuk kayıt */ }
    const sayi = (n) => Number.isFinite(n) && n > 0, h = k && k.hafta;
    const enler = (k && Array.isArray(k.enler) ? k.enler : []).filter((s) => s && sayi(s.p) && sayi(s.t)).slice(0, 5);
    // Bu liste yokken yapılmış eski rekor da sıraya girer
    if (!enler.length && rekor.oku('taksi') > 0) enler.push({ p: rekor.oku('taksi'), t: 0 });
    return { enler, hafta: h && h.b === haftaBasi(new Date()) && sayi(h.p) ? h : { b: haftaBasi(new Date()), p: 0 } };
  }
  function skorEkle(para) {
    const k = skorlar(), yeni = { p: para, t: Date.now() };
    if (para > 0) {
      k.enler = k.enler.concat(yeni).sort((a, b) => b.p - a.p).slice(0, 5);
      k.hafta.p = Math.max(k.hafta.p, para);
      depoYaz(DEPO.skor, JSON.stringify(k));
    }
    return { enler: k.enler, hafta: k.hafta.p, yeni };
  }
  const ekleOge = (kap, ad, sinif, metin) => { const e = document.createElement(ad); if (sinif) e.className = sinif; if (metin !== undefined) e.textContent = metin; kap.appendChild(e); return e; };
  async function meydanOku(b, para) {
    const ilce = ilceOku(), metin = ('İzmir Taksi\'de ' + lira(para) + ' yaptım' + (ilce ? ' (' + ilce + ')' : '') + '. Geçebilir misin?').replace(/\u00a0/g, ' '), adres = IZ.kesfet.SITE + '#taksi=' + para + (kalkisVar(ilce) ? '-' + (IZ.ILCELER.indexOf(ilce) + 1) : '');
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'İzmir Taksi', text: metin, url: adres }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    if (await IZ.kesfet.kopyala(metin + ' ' + adres)) { IZ.kesfet.duyur(b, 'Bağlantı kopyalandı'); return; }
    // Pano kapalıysa bağlantı elle kopyalanır
    if (kutu.querySelector('.tBaglanti')) return;
    const g = document.createElement('input');
    g.className = 'tBaglanti'; g.readOnly = true; g.value = adres; g.setAttribute('aria-label', 'Meydan okuma bağlantısı');
    b.parentNode.after(g);
    g.select();
  }
  // Son ekrana eklenenler: sıralama, ilçe seçimi, meydan okuma
  function skorCiz(para, { enler, hafta, yeni }, rakip) {
    const alt = kutu.querySelector('.oyunAlt'), kap = document.createElement('div');
    kap.className = 'tSkor';
    alt.before(kap);
    if (enler.length) {
      const bas = ekleOge(kap, 'div', 'tSkorBas');
      ekleOge(bas, 'b', '', 'En iyi 5');
      if (hafta) ekleOge(bas, 'span', '', 'Bu haftanın en iyisi: ' + lira(hafta));
      const l = ekleOge(kap, 'ol');
      enler.forEach((s) => {
        const li = ekleOge(l, 'li', s === yeni ? 'yeni' : '');
        ekleOge(li, 'b', '', lira(s.p));
        ekleOge(li, 'span', '', s === yeni ? 'Bu tur' : s.t ? new Date(s.t).toLocaleDateString(document.documentElement.lang || 'tr', { day: 'numeric', month: 'long' }) : 'Önceki rekor');
      });
    }
    const e = ekleOge(kap, 'label', 'tIlce');
    ekleOge(e, 'span', '', 'İlçen');
    const s = ekleOge(e, 'select');
    ekleOge(s, 'option', '', 'Seçilmedi').value = '';
    IZ.ILCELER.forEach((i) => { ekleOge(s, 'option', '', i).value = i; });
    s.value = ilceOku();
    const bilgi = ekleOge(kap, 'small', 'tIlceNot'), not = () => { bilgi.textContent = !s.value || kalkisVar(s.value) ? 'Sonraki tur buradan başlar.' : 'Bu ilçeye taksi gitmiyor, tur Konak\'tan başlar.'; };
    s.addEventListener('change', () => { meydanIlce = ''; depoYaz(DEPO.ilce, s.value); not(); });
    not();
    if (para > 0) {
      const m = document.createElement('button');
      m.type = 'button'; m.className = 'tMeydan';
      ekleOge(m, 'span', '', rakip && para > rakip ? 'Şimdi sen ona meydan oku' : 'Arkadaşına meydan oku');
      m.addEventListener('click', () => meydanOku(m, para));
      alt.prepend(m);
    }
  }
  // Bağlantıyla gelen davet. Adres güvenilmezdir: yalnız 1-999999 arası tam sayı kabul edilir
  function davetBak() {
    const e = /^#taksi=(\d{1,6})(?:-(\d{1,2}))?$/.exec(location.hash), n = e ? Number(e[1]) : 0, ilce = (e && IZ.ILCELER[Number(e[2]) - 1]) || '';
    if (!n || S.oyunAktif) return;
    history.replaceState(null, '', location.pathname + location.search);
    IZ.oyun.bitir();
    S.kartiKapat();
    kutu.hidden = false;
    kutu.innerHTML = '<div class="oyunUst"><b>İzmir Taksi</b><span></span><button id="oyunCik" aria-label="Kapat">×</button></div><p class="tDavet"></p><p>Müşteriyi al, süre bitmeden yetiştir. Tek tur yeter.</p><div class="oyunAlt"><button id="oyunTekrar">Direksiyona geç</button></div>';
    kutu.querySelector('.tDavet').textContent = 'Arkadaşın ' + lira(n) + ' yaptı, geçebilir misin?';
    if (kalkisVar(ilce)) kutu.querySelectorAll('p')[1].textContent = 'Sen de ' + ilce + ' ilçesinden, onun kalktığı yerden başlayacaksın. Eşit şartlar, tek tur.';
    kutu.querySelector('#oyunCik').addEventListener('click', bitir);
    kutu.querySelector('#oyunTekrar').addEventListener('click', () => { meydan = n; meydanIlce = kalkisVar(ilce) ? ilce : ''; kartGoruldu = false; taksi(); });
    kutu.querySelector('#oyunTekrar').focus({ preventScroll: true });
  }

  let kusak = 0; // yarım kalan açılışları ayırt eder
  async function taksi() {
    hazirla('taksi');
    const no = ++kusak, dinleyiciler = [];
    const dinle = (hedef, olay, f, sec2) => { hedef.addEventListener(olay, f, sec2); dinleyiciler.push(() => hedef.removeEventListener(olay, f, sec2)); };
    const ses = IZ.taksiSes(); // tıklamanın içinde açılır, tarayıcı sese izin verir
    temizleyici(() => { kusak++; ses.kapat(); dinleyiciler.forEach((f) => f()); });
    kutu.innerHTML = '<div class="oyunUst"><b>İzmir Taksi</b><span></span><button id="oyunCik" aria-label="Kapat">×</button></div><p>Taksi ısınıyor, ara sokaklar açılıyor…</p><div class="tYukle"><i></i></div>';
    kutu.querySelector('button').addEventListener('click', bitir);
    const cubuk = kutu.querySelector('.tYukle i');
    seyreltmeKur();
    const A = await IZ.taksiYol.kur((oran) => { cubuk.style.width = oran * 100 + '%'; });
    if (no !== kusak) return;
    basla(A, ses, dinle, dinleyiciler);
  }

  function basla(A, ses, dinle, dinleyiciler) {
    const G = gorseller(), sahne = S.scene, kamera = S.camera, C = IZ.izmirli, azHareket = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const D = A.dugum, eskiKamera = { near: kamera.near, fov: kamera.fov };
    const eklenen = [], ekle = (n) => { sahne.add(n); eklenen.push(n); return n; };
    kutu.hidden = true;
    kutu.innerHTML = '';
    S.kameraSerbest = true;
    S.controls.enabled = false;
    S.tiklamaYakala = () => {};

    // ---------- Durum ----------
    const yonunu = (i) => { const k = D[i].k[0]; return k ? Math.atan2(-(D[k[0]].z - D[i].z), D[k[0]].x - D[i].x) : 0; };
    // Saat Kulesi'ne yakın, ama arabanın da arkasındaki kameranın da hiçbir yapının içinde kalmadığı yol noktası
    // İlçe seçildiyse o ilçenin en kalabalık köşesi, seçilmediyse Saat Kulesi
    function kalkisNoktasi(ilce) {
      const l = ilce ? ilceYerleri(ilce) : [], komsu = (y) => l.filter((q) => q.grup.position.distanceTo(y.grup.position) < 25).length;
      const yer = l.length ? l.reduce((a, b) => (komsu(b) > komsu(a) ? b : a)) : S.yerler.find((y) => y.veri.id === 'saat-kulesi');
      const kule = yer.grup.position;
      const kutular = S.yerler.filter((y) => !y.veri.dis && y.grup.position.distanceTo(kule) < 45).map((y) => new THREE.Box3().setFromObject(y.grup).expandByScalar(0.8));
      const bos = (x, z) => !kutular.some((q) => x > q.min.x && x < q.max.x && z > q.min.z && z < q.max.z) && !S.binalar.some((b) => Math.hypot(b.x - x, -b.y - z) < 1.5);
      const uygun = (i) => { const n = D[i], a = yonunu(i); return n.ana && [0, 1.5, 3, 4.5].every((g) => bos(n.x - Math.cos(a) * g, n.z + Math.sin(a) * g)); };
      const i = A.enYakinDugum(kule.x, kule.z, uygun);
      return i >= 0 && D[i] ? i : A.enYakinDugum(kule.x, kule.z, (n) => D[n].ana);
    }
    const bas = kalkisNoktasi(ilceOku());
    const o = {
      x: D[bas].x, z: D[bas].z, y: YER, vy: 0, a: 0, vx: 0, vz: 0, dumen: 0, havada: false, havaSure: 0, drift: 0, driftSay: 0, nitro: 0.5, nitroda: false,
      sure: SURE_BAS, gecen: 0, para: 0, teslim: 0, carpilan: 0, kombo: 0, enKombo: 1, komboSure: 0, sureHavuz: 4, yolcu: null, rota: null, rotaNo: 0, bitti: false, durakli: false, kontrol: {}, dusus: 0, takilma: 0,
      vites: 1, devir: 900, vitesBekle: 0, hasar: 0, uzunIvme: 0, binen: null
    };
    S.taksi = o; // sınama ve hata ayıklama için
    const yb = {}, basili = o.kontrol;
    o.a = yonunu(bas);
    const carpan = () => 1 + Math.min(9, Math.floor(o.kombo / 3));
    const seviye = () => o.teslim + Math.floor(o.gecen / 60);

    // ---------- Görüntü nesneleri ----------
    const arac = new THREE.Group(), govde = IZ.tasit.araba('taksi', undefined, { oyuncu: true });
    // Gece boya hafifçe kendinden ışır ki taksi karanlıkta kaybolmasın
    const boyalar = [];
    govde.traverse((n) => {
      n.castShadow = false;
      const m = n.material;
      if (!n.isMesh || m.vertexColors || m.userData.guc || !m.emissive) return;
      n.material = m.clone();
      n.material.onBeforeCompile = m.onBeforeCompile; n.material.customProgramCacheKey = m.customProgramCacheKey;
      n.material.emissive.copy(m.color);
      boyalar.push(n.material);
    });
    arac.add(govde);
    ekle(arac);
    ekle(IZ.taksiYol.servisModeli(A));
    const SOKAK = 14, golgeler = ekle(ornekli(new THREE.PlaneGeometry(1.35, 0.78).rotateX(-Math.PI / 2), G.duz('#ffffff', { map: G.golge, polygonOffset: true, polygonOffsetFactor: -2 }), SOKAK + 1));
    golgeler.renderOrder = 3;
    const far = ekle(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.9).rotateX(-Math.PI / 2).translate(2.2, 0.05, 0), G.one(G.duz('#ffffff', { map: G.far, blending: THREE.AdditiveBlending }), '.35')));
    // Rota: yolun üstünde akan parlak şerit
    const SERIT_N = 76, SERIT_ARA = 0.36, seritKonum = new Float32Array(SERIT_N * 6), seritGeo = new THREE.BufferGeometry();
    seritGeo.setAttribute('position', new THREE.BufferAttribute(seritKonum, 3));
    seritGeo.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: SERIT_N }, (_, i) => [i * SERIT_ARA, 0, i * SERIT_ARA, 1]).flat(), 2));
    seritGeo.setIndex(Array.from({ length: SERIT_N - 1 }, (_, i) => [0, 1, 3, 0, 3, 2].map((k) => i * 2 + k)).flat());
    const rotaSerit = ekle(new THREE.Mesh(seritGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, uzun: { value: SERIT_N * SERIT_ARA } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 k = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * k; vec4 y = projectionMatrix * vec4(k.xyz * (1. - .75 / max(1., length(k.xyz))), 1.); gl_Position.z = y.z / y.w * gl_Position.w; }',
      fragmentShader: 'varying vec2 u; uniform float t, uzun; void main(){ float e = abs(u.y - .5) * 2., ok = smoothstep(.0, .08, abs(fract(u.x * .8 - t * 1.6 + e * .32) - .5) - .22); vec3 r = mix(vec3(.95, .62, .16), vec3(1., .86, .5), ok); float a = (1. - smoothstep(.92, 1., e)) * smoothstep(0., .8, u.x) * (1. - smoothstep(uzun * .6, uzun, u.x)); gl_FragColor = vec4(r, a * .62);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    })));
    rotaSerit.frustumCulled = false;
    rotaSerit.renderOrder = 4;
    const seritKot = new Float32Array(SERIT_N);
    const seritNokta = Array.from({ length: SERIT_N }, () => [0, 0]);
    // Rota düğümleri boyunca eşit aralıklı noktalar; komşularıyla ortalanarak köşeler yumuşar
    function seritCiz() {
      rotaSerit.visible = !!o.rota && !o.bitti;
      if (!rotaSerit.visible) return;
      let px = o.x + Math.cos(o.a) * 0.7, pz = o.z - Math.sin(o.a) * 0.7, no = o.rotaNo + 1, kalan = 0;
      while (no < o.rota.length - 1 && (D[o.rota[no]].x - px) * Math.cos(o.a) - (D[o.rota[no]].z - pz) * Math.sin(o.a) < 0 && no < o.rotaNo + 3) no++;
      for (let i = 0; i < SERIT_N; i++) {
        seritNokta[i][0] = px; seritNokta[i][1] = pz;
        kalan = SERIT_ARA;
        while (no < o.rota.length && kalan > 0) { const d = D[o.rota[no]], L = Math.hypot(d.x - px, d.z - pz); if (L > kalan) { px += (d.x - px) * kalan / L; pz += (d.z - pz) * kalan / L; kalan = 0; } else { px = d.x; pz = d.z; kalan -= L; no++; } }
      }
      for (let k = 0; k < 3; k++) for (let i = 1; i < SERIT_N - 1; i++) for (const n of [0, 1]) seritNokta[i][n] = (seritNokta[i - 1][n] + seritNokta[i][n] * 2 + seritNokta[i + 1][n]) / 4;
      for (let i = 0; i < SERIT_N; i++) { const [x, z] = seritNokta[i]; seritKot[i] = Math.max(YER, A.kot(x, z)) + rampaKot(x, z) + 0.05; }
      for (let k = 0; k < 6; k++) for (let i = 1; i < SERIT_N - 1; i++) seritKot[i] = (seritKot[i - 1] + seritKot[i] * 2 + seritKot[i + 1]) / 4;
      let nx = 0, nz = 0;
      for (let i = 0; i < SERIT_N; i++) {
        const p = seritNokta[Math.max(0, i - 1)], q = seritNokta[Math.min(SERIT_N - 1, i + 1)], L = Math.hypot(q[0] - p[0], q[1] - p[1]), [x, z] = seritNokta[i], y = seritKot[i];
        if (L > 0.02) { nx = -(q[1] - p[1]) / L * 0.1; nz = (q[0] - p[0]) / L * 0.1; }
        seritKonum.set([x + nx, y, z + nz, x - nx, y, z - nz], i * 6);
      }
      seritGeo.attributes.position.needsUpdate = true;
      rotaSerit.material.uniforms.t.value = gt;
    }
    // Taksinin üstündeki yön oku
    const okSekil = new THREE.Shape([[-0.3, 0.075], [0.02, 0.075], [0.02, 0.19], [0.34, 0], [0.02, -0.19], [0.02, -0.075], [-0.3, -0.075]].map((q) => new THREE.Vector2(...q)));
    const ok = ekle(new THREE.Mesh(new THREE.ExtrudeGeometry(okSekil, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffb52e', emissive: '#ff8a14', emissiveIntensity: 0.55, roughness: 0.4 })));
    const P = parcacikHavuzu();
    ekle(P.nesne);
    const hedefIsaret = ekle(new THREE.Mesh(G.isaretGeo, G.isaretMat[1]));
    hedefIsaret.scale.set(1.25, 1.2, 1.25);
    hedefIsaret.visible = false;
    // Varılacak yapının çatısında dönen ok: durak yolun kenarındadır, asıl yer budur
    const yapiOku = ekle(new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 4).rotateX(Math.PI), new THREE.MeshStandardMaterial({ color: '#e0452c', emissive: '#c8321c', emissiveIntensity: 0.55, roughness: 0.45, flatShading: true })));
    yapiOku.visible = false;
    // Lastik izleri: halka tampon
    const IZ_N = 220, izKonum = new Float32Array(IZ_N * 12), izGeo = new THREE.BufferGeometry();
    izGeo.setAttribute('position', new THREE.BufferAttribute(izKonum, 3));
    izGeo.setIndex(Array.from({ length: IZ_N }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => i * 4 + k)).flat());
    const izler = ekle(new THREE.Mesh(izGeo, G.duz('#1a1a1c', { opacity: 0.42, side: THREE.DoubleSide })));
    izler.frustumCulled = false;
    izler.renderOrder = 2;
    let izSira = 0;
    const sonIz = [null, null];

    // ---------- Rampalar: düz ve sakin yollarda iki yönlü tümsek ----------
    const rampalar = [];
    D.forEach((d, i) => {
      if (!d.ana || d.k.length !== 2 || d.sinif === 'otoyol' || (i * 7919) % 5) return;
      const p = D[d.k[0][0]], q = D[d.k[1][0]], ux = q.x - p.x, uz = q.z - p.z, L = Math.hypot(ux, uz);
      if (p.k.length !== 2 || q.k.length !== 2 || L < 1.45 || rampalar.some((r) => Math.hypot(r.x - d.x, r.z - d.z) < 17) || Math.hypot(d.x - o.x, d.z - o.z) < 9) return;
      rampalar.push({ x: d.x, z: d.z, ux: ux / L, uz: uz / L });
    });
    const RB = 0.8, RE = 0.36, RH = 0.24; // yarı boy, yarı en, yükseklik
    const rampaKot = (x, z) => { for (const r of rampalar) { const dx = x - r.x, dz = z - r.z; if (dx * dx + dz * dz > 1) continue; const b = Math.abs(dx * r.ux + dz * r.uz), e = Math.abs(dz * r.ux - dx * r.uz); if (b < RB && e < RE) return RH * Math.min(1, (RB - b) / 0.62); } return 0; };
    {
      const s = new THREE.Shape([[-RB, 0], [-0.18, RH], [0.18, RH], [RB, 0]].map((q) => new THREE.Vector2(...q)));
      const g = new THREE.ExtrudeGeometry(s, { depth: RE * 2, bevelEnabled: false }).translate(0, 0, -RE), k = g.attributes.position, c = new Float32Array(k.count * 3), a = new THREE.Color('#e9b22e'), b = new THREE.Color('#2b2d31'), n = g.attributes.normal;
      for (let i = 0; i < k.count; i += 3) { const kr = Math.abs(n.getZ(i)) > 0.5 ? b : a; for (let j = 0; j < 3; j++) kr.toArray(c, (i + j) * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      const m = ekle(ornekli(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), rampalar.length)), sg = new THREE.PlaneGeometry(0.1, RE * 2 - 0.08).rotateX(-Math.PI / 2), cizgi = ekle(ornekli(sg, new THREE.MeshStandardMaterial({ color: '#2b2d31', roughness: 0.7 }), rampalar.length * 4));
      rampalar.forEach((r, i) => {
        tasiyici.position.set(r.x, YER - 0.01, r.z); tasiyici.rotation.set(0, Math.atan2(-r.uz, r.ux), 0); tasiyici.scale.setScalar(1); tasiyici.updateMatrix();
        m.setMatrixAt(i, tasiyici.matrix);
        const taban = tasiyici.matrix.clone(), y = new THREE.Matrix4();
        [-0.62, -0.38, 0.38, 0.62].forEach((b, j) => cizgi.setMatrixAt(i * 4 + j, y.makeRotationZ(b < 0 ? Math.atan2(RH, 0.62) : -Math.atan2(RH, 0.62)).setPosition(b, RH * (RB - Math.abs(b)) / 0.62 + 0.006, 0).premultiply(taban)));
      });
    }

    // ---------- Dubalar ----------
    const DUBA = 40, dubalar = Array.from({ length: DUBA }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, d: 0, w: 0, uc: 0 }));
    const dubaGeo = (() => { const g = new THREE.Group(); g.add(IZ.koy(IZ.kutu(0.17, 0.025, 0.17, '#2a2a2c', { doku: 'duz' }), 0, 0, 0), IZ.koy(IZ.silindir(0.018, 0.062, 0.25, 9, '#e0561d', { doku: 'duz', saf: true }), 0, 0.02, 0), IZ.koy(IZ.silindir(0.037, 0.05, 0.07, 9, '#f4f1ea', { doku: 'duz' }), 0, 0.1, 0)); IZ.birlestir(g); return g.children[0]; })();
    const dubaAg = ekle(ornekli(dubaGeo.geometry, dubaGeo.material, DUBA));
    function dubaKur(k) { // k: 5'li öbek
      const i = yakinYol(12, 34), d = D[i], q = D[d.k[0][0]], L = Math.hypot(q.x - d.x, q.z - d.z) || 1, ux = (q.x - d.x) / L, uz = (q.z - d.z) / L, yan = (rast() < 0.5 ? 1 : -1) * (d.g - 0.14);
      for (let j = 0; j < 5; j++) Object.assign(dubalar[k * 5 + j], { x: d.x + ux * j * 0.34 - uz * yan, z: d.z + uz * j * 0.34 + ux * yan, y: YER, vx: 0, vy: 0, vz: 0, d: 0, uc: 0 });
    }

    // ---------- Yakındaki yollardan rastgele düğüm ----------
    const anaDugum = D.map((d, i) => (d.ana ? i : -1)).filter((i) => i >= 0);
    function yakinYol(en, cok, ileri) {
      let son = anaDugum[0], enU = Infinity;
      for (let t = 0; t < 160; t++) {
        const i = sec(anaDugum), u = Math.hypot(D[i].x - o.x, D[i].z - o.z);
        if (u > en && u < cok && (!ileri || (D[i].x - o.x) * Math.cos(o.a) - (D[i].z - o.z) * Math.sin(o.a) > 0)) return i;
        const s = Math.abs(u - (en + cok) / 2);
        if (s < enU) { enU = s; son = i; }
      }
      return son;
    }

    // ---------- Ara sokak trafiği: taksinin çevresinde hep biraz hareket olsun ----------
    const TIP = [['hatchback', '#e4e2dc'], ['sedan', '#7f868c'], ['suv', '#26364c']].map(([tur, renk]) => {
      const m = IZ.tasit.araba(tur, renk), aglar = [];
      m.traverse((n) => { if (n.isMesh) aglar.push(ekle(ornekli(n.geometry, n.material, 5))); });
      aglar.forEach((a) => { a.receiveShadow = true; });
      return aglar;
    });
    const sokakci = Array.from({ length: SOKAK }, (_, i) => ({ tip: i % 3, no: Math.floor(i / 3), sira: i, boy: 0.95, en: 0.44, x: 0, z: -999, y: 0, aci: 0, hiz: 0, i: -1, j: -1, t: 0, savrul: 0, acik: false }));
    sokakci.forEach((s) => { s.carp = (vx, vz) => { s.savrul = s.savrul || 0.01; s.vx = vx * 0.75; s.vz = vz * 0.75; s.vy = 0.25 + rast() * 0.35; s.w = (rast() - 0.5) * 6.5; s.sy = 0; s.sil = 0; }; });
    function sokakKoy(s) {
      s.i = yakinYol(13, 32); s.j = sec(D[s.i].k)[0]; s.t = 0; s.savrul = 0; s.hiz = 2 + rast() * 1.6; s.taze = true;
      if (D[s.i].sinif === 'otoyol' || trafikYakin(D[s.i].x, D[s.i].z, 2.4, s)) { s.acik = false; s.z = -999; } else s.acik = true;
    }
    const trafikYakin = (x, z, r, haric) => sokakci.some((s) => s !== haric && s.acik && Math.hypot(s.x - x, s.z - z) < r) || S.tasitlar.trafik.some((s) => Math.hypot(s.x - x, s.z - z) < r);
    const mat4 = new THREE.Matrix4();
    function sokakGuncelle(dt) {
      const acikSayi = Math.min(SOKAK, 7 + seviye());
      sokakci.forEach((s, n) => {
        if (!s.acik) { if (n < acikSayi && rast() < dt * 1.5) sokakKoy(s); } else if (s.savrul) {
          s.savrul += dt;
          s.sy += s.vy * dt; s.vy -= 9 * dt;
          if (s.sy < 0) { s.sy = 0; s.vy = Math.abs(s.vy) > 1 ? -s.vy * 0.35 : 0; }
          const k = Math.exp(-dt * (s.sy > 0.02 ? 0.4 : 3)), nx = s.x + s.vx * dt, nz = s.z + s.vz * dt;
          if (A.engel(nx, nz)) { s.vx *= -0.4; s.vz *= -0.4; } else { s.x = nx; s.z = nz; }
          s.vx *= k; s.vz *= k; s.w *= k; s.aci += s.w * dt; s.hiz = 0;
          // Çarpılan araç yerinde kalır; kaputundan buhar tüter, taksi uzaklaşınca kaldırılır
          if (s.savrul > 1 && rast() < dt * 5) P.at(s.x + Math.cos(s.aci) * 0.35, 0.3, s.z - Math.sin(s.aci) * 0.35, 0, 0.4, 0, { renk: '#d8d6d0', omur: 0.9, boy: 0.1, buyu: 0.3, alfa: 0.3 });
          if (s.savrul > 4 && Math.hypot(s.x - o.x, s.z - o.z) > 11 || s.savrul > 10) s.acik = false;
        } else {
          const p = D[s.i], q = D[s.j], L = Math.hypot(q.x - p.x, q.z - p.z) || 0.1;
          // Öndeki taksiyi görünce yavaşlar
          const c = Math.cos(s.aci), si = Math.sin(s.aci), dx = o.x - s.x, dz = o.z - s.z, il = dx * c - dz * si, ya = Math.abs(dx * si + dz * c);
          const yol = il > 0 && il < 2.6 && ya < 0.5 ? kis((il - 1.15) / 1.2, 0, 1) : 1;
          // Yolu kapanan sürücü bir süre bekler, sonra kornaya basar
          s.bekler = yol < 0.15 ? (s.bekler || 0) + dt : 0;
          if (s.bekler > 1.4 + s.tip) { s.bekler = -4 - rast() * 5; ses.baskaKorna(kis(-(dx * si + dz * c) + (rast() - 0.5), -1, 1), Math.hypot(dx, dz)); }
          s.v = s.v === undefined || s.taze ? s.hiz : s.v + kis(s.hiz * yol - s.v, -9 * dt, 3 * dt);
          s.t += s.v * dt / L;
          if (s.t >= 1) {
            const on = s.i, dy = Math.atan2(q.z - p.z, q.x - p.x);
            const k = D[s.j].k.filter(([w]) => w !== on).map(([w]) => [Math.abs(aciFark(Math.atan2(D[w].z - q.z, D[w].x - q.x) - dy)) + rast() * 1.1, w]).filter((w) => w[0] < 2.6).sort((u, w) => u[0] - w[0])[0];
            s.i = s.j; s.t = 0;
            if (!k) { s.acik = Math.hypot(s.x - o.x, s.z - o.z) < 9; s.j = on; } else s.j = k[1];
          }
          const u = D[s.i], w = D[s.j], T = Math.hypot(w.x - u.x, w.z - u.z) || 1, ux = (w.x - u.x) / T, uz = (w.z - u.z) / T, hy = Math.atan2(-uz, ux), sx = u.x + (w.x - u.x) * s.t - uz * 0.27, sz = u.z + (w.z - u.z) * s.t + ux * 0.27;
          s.aci = s.taze ? hy : s.aci + aciFark(hy - s.aci) * yumusa(6, dt);
          s.x = s.taze ? sx : s.x + (sx - s.x) * yumusa(9, dt); s.z = s.taze ? sz : s.z + (sz - s.z) * yumusa(9, dt); s.taze = false; s.sy = 0;
          if (Math.hypot(s.x - o.x, s.z - o.z) > 38) s.acik = false;
        }
        if (s.acik) {
          s.y = Math.max(YER, A.kot(s.x, s.z)) + rampaKot(s.x, s.z);
          tasiyici.position.set(s.x, s.y + (s.sy || 0), s.z); tasiyici.rotation.set(s.savrul ? Math.sin(s.savrul * 9) * 0.07 * Math.min(1, Math.abs(s.w)) : 0, s.aci, 0); tasiyici.scale.setScalar(1); tasiyici.updateMatrix(); mat4.copy(tasiyici.matrix);
          tasiyici.position.y = s.y + 0.015; tasiyici.rotation.set(0, s.aci, 0); tasiyici.updateMatrix(); golgeler.setMatrixAt(n + 1, tasiyici.matrix);
        } else { mat4.copy(GIZLI); golgeler.setMatrixAt(n + 1, GIZLI); s.z = -999; }
        TIP[s.tip].forEach((m) => { m.setMatrixAt(s.no, mat4); m.instanceMatrix.needsUpdate = true; });
      });
    }

    // ---------- Müşteriler ----------
    const YERLER = S.yerler.filter((y) => y.veri.hazir && !y.veri.dis).map((y) => { const p = y.grup.position, i = A.enYakinDugum(p.x, p.z, (n) => D[n].ana); return { ad: y.veri.ad, id: y.veri.id, i, x: D[i].x, z: D[i].z, px: p.x, pz: p.z, uz: Math.hypot(D[i].x - p.x, D[i].z - p.z) }; }).filter((y) => y.uz < 13);
    // Durağı kendi yapısının dibinde olmayan ya da başka bir yapıya daha yakın düşen yerlere yolcu götürülmez: yanlış yere bırakılmış gibi görünür
    {
      const kutular = S.yerler.filter((y) => y.veri.hazir && !y.veri.dis).map((y) => { y.grup.updateWorldMatrix(true, true); return { id: y.veri.id, b: new THREE.Box3().setFromObject(y.grup) }; });
      const uzak = ({ b }, x, z) => Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z));
      YERLER.forEach((y) => {
        const k = kutular.find((q) => q.id === y.id), u = uzak(k, y.x, y.z);
        y.tepe = k.b.max.y;
        y.belli = u < 2.5 && kutular.every((q) => q === k || uzak(q, y.x, y.z) > u - 0.8);
      });
    }
    const bekleyen = Array.from({ length: 7 }, () => {
      const g = new THREE.Group(), kisi = new THREE.Group(), halka = new THREE.Mesh(G.isaretGeo, G.isaretMat[0]);
      halka.renderOrder = 10;
      g.add(halka, kisi);
      g.visible = false;
      ekle(g);
      return { g, kisi, halka, yer: null, hedef: null, tip: null };
    });
    hedefIsaret.renderOrder = 10;
    let tipSira = [];
    // Bölümlü hikâyeler (js/hikaye.js): aynı kişi yeniden biner, kaldığı yerden anlatır. İlerleme tarayıcıda saklanır
    const hikayeMat = G.duz('#e7b7ff', { vertexColors: true, side: THREE.DoubleSide, fog: false });
    let uzunSira = 1; // kaçıncı teslimden sonra şehir boyu giden bir müşteri mutlaka beklesin
    let hikayeSira = 1, sonHikaye = '';
    function hikayeSec(y) {
      const l = (IZ.TAKSI_HIKAYE || []).map((h) => ({ h, no: rekor.oku('hikaye-' + h.id) })).filter((k) => k.no < k.h.bolum.length);
      l.sort((p, q) => (p.h.id === sonHikaye) - (q.h.id === sonHikaye) || q.no - p.no);
      for (const { h, no } of l) {
        const d = h.bolum[no], hedef = YERLER.find((q) => q.id === d.hedef) || YERLER.find((q) => q.id === d.yedek);
        if (!hedef || Math.hypot(hedef.x - y.x, hedef.z - y.z) < 9 || !A.rota(y.i, hedef.i)) continue;
        return { h, no, hedef, tip: { id: h.id, ad: h.ad, tip: 'hikaye', renk: h.renk, sabir: 1.7, binis: [d.binis], yolda: d.yolda.slice(), carpma: ['Aman, hikâyenin ortasında!', 'Dikkat, daha sonunu anlatmadım!'], drift: ['Böyle dönünce lafımı unuttum.'], gec: ['Geç kaldık ama iyi ki anlattım.'], varis: [d.varis] } };
      }
      return null;
    }
    function musteriKoy(m) {
      const dolu = new Set(bekleyen.map((b) => b.yer)), uygun = YERLER.filter((y) => { const u = Math.hypot(y.x - o.x, y.z - o.z); return u > 7 && u < 48 && !dolu.has(y) && bekleyen.every((b) => !b.yer || Math.hypot(b.yer.x - y.x, b.yer.z - y.z) > 4); });
      if (!uygun.length) return;
      const y = uygun.sort((p, q) => Math.hypot(p.x - o.x, p.z - o.z) - Math.hypot(q.x - o.x, q.z - o.z))[Math.floor(rast() * rast() * uygun.length)];
      // Kısa, orta, uzun yolculuk karışık çıkar; arada bir de şehrin öbür ucuna giden bulunur
      const sirada = o.teslim >= uzunSira && !bekleyen.some((b) => b !== m && b.yer && b.sinif === 3), sinif = sirada ? 3 : sec([0, 0, 1, 1, 1, 2, 2, 3]), [en, cok] = [[14, 28], [28, 50], [50, 80], [80, 170]][sinif], h = YERLER.filter((q) => { const u = Math.hypot(q.x - y.x, q.z - y.z); return q.belli && u > en && u < cok; });
      // Çok dolambaçlı hedef verilmez
      let hedef = null;
      for (let i = 0; i < 6 && h.length && !hedef; i++) { const q = sec(h), r = A.rota(y.i, q.i, Math.hypot(q.x - y.x, q.z - y.z) * 1.9 + 10); if (r) hedef = q; }
      if (!hedef) return;
      if (!tipSira.length) tipSira = C.musteriler.slice().sort(() => rast() - 0.5);
      const hk = o.teslim >= hikayeSira && !bekleyen.some((b) => b.yer && b.hikaye) && hikayeSec(y);
      m.hikaye = hk || null;
      if (hk) hedef = hk.hedef;
      m.tip = hk ? hk.tip : tipSira.pop(); m.yer = y; m.hedef = hedef; m.sinif = hk ? [28, 50, 80, 1e9].findIndex((n) => Math.hypot(hedef.x - y.x, hedef.z - y.z) < n) : sinif;
      m.halka.material = hk ? hikayeMat : G.isaretMat[sinif];
      m.kisi.children.slice().forEach((n) => { m.kisi.remove(n); n.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); });
      m.canli = kisiKur(m.tip);
      m.kisi.add(m.canli);
      const d = D[y.i], q = D[d.k[0][0]], L = Math.hypot(q.x - d.x, q.z - d.z) || 1, yan = ((y.px - d.x) * -(q.z - d.z) + (y.pz - d.z) * (q.x - d.x)) > 0 ? 1 : -1;
      m.kisi.position.set(-(q.z - d.z) / L * (d.g + 0.16) * yan, 0, (q.x - d.x) / L * (d.g + 0.16) * yan);
      m.kisi.scale.setScalar(1.35);
      m.g.position.set(d.x, Math.max(YER, A.kot(d.x, d.z)), d.z);
      m.g.visible = true;
      m.faz = rast() * 6;
    }

    // ---------- Arayüz ----------
    const el = document.createElement('div');
    el.id = 'taksi';
    el.innerHTML = HUD;
    document.body.appendChild(el);
    const q = (s) => el.querySelector(s), oge = { para: q('.tPara b'), yolcu: q('.tPara small'), fark: q('.tFark'), sure: q('.tSure'), sureB: q('.tSure b'), hedef: q('.tHedef'), hedefOk: q('.tHedef i'), hedefAd: q('.tHedef b'), hedefAlt: q('.tHedef small'), balon: q('.tBalon'), gorev: q('.tGorev'), buyuk: q('.tBuyuk'), pop: q('.tPop'), km: q('.tKm'), nitro: q('.tNitro u'), komboK: q('.tKombo'), kombo: q('.tKombo b'), komboC: q('.tKombo u'), tul: q('.tTul'), durak: q('.tDurak') };
    const yaz = (e, m) => { if (e.sonYazi !== m) { e.sonYazi = m; e.textContent = m; } };
    let sozSure = 0, sozOncelik = 0;
    function soyle(ad, metin, renk, oncelik) {
      if (!metin || (sozSure > 0.6 && (oncelik || 0) < sozOncelik)) return;
      sozSure = Math.max(3.4, 1.4 + metin.length * 0.055); sozOncelik = oncelik || 0;
      oge.balon.hidden = false;
      oge.balon.style.setProperty('--renk', renk || 'var(--kiremit)');
      yaz(oge.balon.children[0], ad); yaz(oge.balon.children[1], metin);
    }
    const yolcuSoyle = (konu, oncelik) => { if (o.yolcu && o.yolcu.tip[konu]) soyle(o.yolcu.tip.ad, o.yolcu.hikaye && konu === 'yolda' ? o.yolcu.tip.yolda.shift() : sec(o.yolcu.tip[konu]), o.yolcu.tip.renk, oncelik); };
    function pop(metin, sinif) {
      const p = document.createElement('p');
      p.textContent = metin;
      if (sinif) p.className = sinif;
      oge.pop.appendChild(p);
      while (oge.pop.children.length > 3) oge.pop.firstChild.remove();
      p.omur = 1.5;
    }
    const nitroAd = q('.tNitroAd');
    let buyukSure = 0;
    function buyuk(metin, sinif, sn) { oge.buyuk.textContent = metin; oge.buyuk.className = 'tBuyuk ' + (sinif || ''); buyukSure = sn || 1.6; }
    // Kazanılan süre dakikalar geçtikçe azalır: oyun hep biraz daha sıkışır
    const sureCarpan = () => 1.05 / (1 + o.gecen / 420);
    const sureEkle = (sn) => { o.sure = Math.max(o.sure, Math.min(SURE_COK, o.sure + sn * sureCarpan())); }; // uzun yolun peşin süresi tavanı aşabilir
    // Beceri hareketi: para, kombo, nitro ve (sınırlı havuzdan) süre kazandırır
    function hareket(ad, para, nitro, sn) {
      o.kombo++; o.komboSure = 5.5; o.enKombo = Math.max(o.enKombo, carpan());
      const k = para * 0.5 * carpan();
      o.para += k;
      o.nitro = Math.min(1, o.nitro + nitro);
      const s = Math.min(o.sureHavuz, sn || 0);
      o.sureHavuz -= s;
      sureEkle(s / sureCarpan());
      pop(ad + '  +' + lira(k) + (s >= 0.5 ? '  +' + s.toFixed(1).replace('.', ',') + ' sn' : ''));
      if (o.yolcu && o.yolcu.tip.tip === 'macera') o.yolcu.bahsis += para * 0.5;
    }
    [['kamera', 'goz'], ['ses', ses.sessiz ? 'sessiz' : 'ses'], ['dur', 'duraklat'], ['cik', 'kapat']].forEach(([d, ad]) => q('[data-d=' + d + ']').appendChild(IZ.ikon(ad)));
    const sesDegis = () => { ses.sustur(!ses.sessiz); q('[data-d=ses]').replaceChildren(IZ.ikon(ses.sessiz ? 'sessiz' : 'ses')); };
    q('[data-d=ses]').addEventListener('click', sesDegis);
    q('[data-d=kamera]').addEventListener('click', () => kameraDegis());
    q('[data-d=dur]').addEventListener('click', () => duraklat(true));
    q('[data-d=cik]').addEventListener('click', bitir);
    q('.tDurak button').addEventListener('click', () => duraklat(false));
    function duraklat(d) {
      if (o.bitti || o.durakli === d) return;
      o.durakli = d;
      oge.durak.hidden = !d;
      tuslar.style.visibility = d ? 'hidden' : '';
      if (!d) { const e = q('.tKalkis'); if (e) e.remove(); q('.tDurak b').textContent = 'Duraklatıldı'; q('.tDurak span').textContent = 'Taksimetre bekliyor, çay soğuyor.'; q('.tDurak button').textContent = 'Devam et'; }
      Object.keys(basili).forEach((k) => { basili[k] = false; });
      tuslar.querySelectorAll('.basili').forEach((b) => b.classList.remove('basili'));
      ses.duraklat(d);
      if (d) q('.tDurak button').focus(); else if (document.activeElement) document.activeElement.blur();
    }

    // Küçük harita: bir kez çizilir, her karede taksiye göre döndürülerek kopyalanır
    const hc = q('.tHarita'), hx = hc.getContext('2d'), HK = 4, buyukHarita = document.createElement('canvas');
    buyukHarita.width = A.EN * HK; buyukHarita.height = A.BOY * HK;
    {
      const x = buyukHarita.getContext('2d');
      x.fillStyle = '#7fa9b8'; x.fillRect(0, 0, buyukHarita.width, buyukHarita.height);
      x.setTransform(HK, 0, 0, HK, -A.X0 * HK, -A.Z0 * HK);
      x.fillStyle = '#e9dfc6';
      IZ.COG.parcalar.forEach((p) => { x.beginPath(); p.halka.forEach((n, i) => x[i ? 'lineTo' : 'moveTo'](n[0], -n[1])); x.fill(); });
      x.lineCap = x.lineJoin = 'round';
      const ciz = (l, g, r) => { x.strokeStyle = r; x.lineWidth = g; l.forEach((z) => { x.beginPath(); z.forEach((n, i) => x[i ? 'lineTo' : 'moveTo'](n[0], n[1])); x.stroke(); }); };
      const hat = (s) => S.hatlar.filter((h) => s.includes(h.sinif)).map((h) => h.z.map((n) => [n[0], -n[1]]));
      ciz(A.servis, 1.1, '#fffaf0'); ciz(hat(['sokak', 'cadde']), 1.5, '#fffaf0'); ciz(hat(['otoyol']), 2, '#d9a24a');
    }
    function haritaCiz() {
      const N = hc.width, k = 3.1, g = (x, z) => [((x - o.x) * Math.sin(o.a) + (z - o.z) * Math.cos(o.a)) * k + N / 2, -((x - o.x) * Math.cos(o.a) - (z - o.z) * Math.sin(o.a)) * k + N * 0.6];
      hx.setTransform(1, 0, 0, 1, 0, 0);
      hx.fillStyle = '#7fa9b8'; hx.fillRect(0, 0, N, N);
      hx.translate(N / 2, N * 0.6); hx.rotate(o.a - Math.PI / 2); hx.scale(k / HK, k / HK);
      hx.drawImage(buyukHarita, -(o.x - A.X0) * HK, -(o.z - A.Z0) * HK);
      hx.setTransform(1, 0, 0, 1, 0, 0);
      const nokta = (x, z, r, renk, tut) => { let [a, b] = g(x, z); if (tut) { const dx = a - N / 2, dy = b - N / 2, u = Math.hypot(dx, dy), s = N / 2 - 16; if (u > s) { a = N / 2 + dx / u * s; b = N / 2 + dy / u * s; } } hx.beginPath(); hx.arc(a, b, r, 0, 7); hx.fillStyle = renk; hx.fill(); hx.lineWidth = 3; hx.strokeStyle = '#14263f'; hx.stroke(); };
      if (o.rota) { hx.beginPath(); for (let i = Math.max(0, o.rotaNo - 1); i < o.rota.length; i++) hx[i > Math.max(0, o.rotaNo - 1) ? 'lineTo' : 'moveTo'](...g(D[o.rota[i]].x, D[o.rota[i]].z)); hx.strokeStyle = '#c8452a'; hx.lineWidth = 7; hx.lineJoin = 'round'; hx.stroke(); }
      if (o.yolcu) nokta(o.yolcu.hedef.x, o.yolcu.hedef.z, 11, '#c8452a', true); else bekleyen.forEach((b) => { if (b.yer) nokta(b.yer.x, b.yer.z, 8, UZAKLIK_RENK[b.sinif], true); });
      if (mistik.kure.visible) nokta(mistik.x, mistik.z, 8, '#b79cf0', true);
      hx.translate(N / 2, N * 0.6);
      hx.beginPath(); hx.moveTo(0, -17); hx.lineTo(12, 13); hx.lineTo(0, 6); hx.lineTo(-12, 13); hx.closePath(); hx.fillStyle = '#ffc12e'; hx.fill(); hx.lineWidth = 3; hx.strokeStyle = '#14263f'; hx.stroke();
    }

    // ---------- Denetim ----------
    let kornaBekle = 0;
    function bas_(k) {
      if (k === 'korna') { if (kornaBekle <= 0) { ses.korna(); kornaBekle = 0.4; } } else if (k === 'kamera') kameraDegis(); else if (k === 'don') yolaDon(); else if (k === 'dur') duraklat(!o.durakli); else if (k === 'cik') bitir();
    }
    dinle(window, 'keydown', (e) => {
      const k = TUS[e.code];
      if (!k || o.bitti || e.ctrlKey || e.metaKey || e.altKey) { if (k === 'cik') bitir(); return; }
      if (e.target && e.target.closest && e.target.closest('button') && (e.code === 'Space')) return;
      e.preventDefault();
      if (o.durakli) { if (k === 'cik') bitir(); else if (k === 'dur') duraklat(false); return; }
      if (!e.repeat) bas_(k);
      basili[k] = true;
    });
    dinle(window, 'keyup', (e) => { if (TUS[e.code]) basili[TUS[e.code]] = false; });
    dinle(window, 'blur', () => duraklat(true));
    dinle(document, 'visibilitychange', () => { if (document.hidden) duraklat(true); });
    tuslar.hidden = false;
    tuslar.innerHTML = '<div><button data-t="sol" aria-label="Sola">◀</button><button data-t="sag" aria-label="Sağa">▶</button></div>' +
      '<div class="tSag"><button data-t="el" aria-label="El freni, drift">⟳</button><button data-t="nitro" aria-label="Nitro">⚡</button><button data-t="fren" aria-label="Fren ve geri">▼</button><button data-t="gaz" aria-label="Gaz">▲</button></div>';
    tuslar.querySelectorAll('button').forEach((b) => {
      const ayarla = (d) => (e) => { basili[b.dataset.t] = d; b.classList.toggle('basili', d); e.preventDefault(); };
      b.addEventListener('pointerdown', ayarla(true));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => b.addEventListener(n, ayarla(false)));
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    // ---------- Rota ----------
    function rotaKur(i) { const b = A.enYakinDugum(o.x, o.z, (n) => D[n].ana); o.rota = A.rota(b, i); o.rotaNo = 0; o.rotaDisi = 0; }
    function rotaIzle(dt) {
      if (!o.rota) return;
      let en = Infinity, no = o.rotaNo;
      for (let i = Math.max(0, o.rotaNo - 2); i < Math.min(o.rota.length, o.rotaNo + 14); i++) { const u = Math.hypot(D[o.rota[i]].x - o.x, D[o.rota[i]].z - o.z); if (u < en) { en = u; no = i; } }
      o.rotaNo = no;
      o.rotaDisi = en > 2.6 ? o.rotaDisi + dt : 0;
      if (o.rotaDisi > 0.7) rotaKur(o.rota[o.rota.length - 1]);
    }
    // Rota boyunca `ileri` birim ötedeki nokta
    function rotaNokta(ileri, c) {
      let px = o.x, pz = o.z;
      for (let i = o.rotaNo + 1; i < o.rota.length; i++) { const d = D[o.rota[i]], L = Math.hypot(d.x - px, d.z - pz); if (L >= ileri && L > 0) return c.set(px + (d.x - px) * ileri / L, 0, pz + (d.z - pz) * ileri / L); ileri -= L; px = d.x; pz = d.z; }
      return c.set(px, 0, pz);
    }

    // ---------- Müşteri al, bırak ----------
    const surat = 4.8; // rota süresi tahmini, birim/sn
    function bindir(m) {
      const y = { tip: m.tip, hedef: m.hedef, sinif: m.sinif, sure: 0, bahsis: 0, soz: m.hikaye ? 7 : 6, kirgin: 0, hikaye: m.hikaye };
      o.yolcu = y;
      rotaKur(m.hedef.i);
      y.uzunluk = o.rota ? o.rota.uzunluk : Math.hypot(m.hedef.x - o.x, m.hedef.z - o.z) * 1.4;
      const kat = Math.max(0.62, 1.12 - seviye() * 0.026);
      // Uzun yolda sürenin çoğu binişte verilir ki yolun ortasında bitmesin; kalanı varınca gelir
      const uzun = y.uzunluk > UZUN_YOL, pesin = uzun ? Math.round(y.uzunluk / 4 * Math.max(0.8, kat)) : 0;
      y.odulSure = uzun ? 10 + y.uzunluk / surat * 0.3 * kat : 5 + (y.uzunluk / surat) * kat;
      if (pesin) { o.sure = Math.min(240, o.sure + pesin); uzunSira = o.teslim + 3; }
      y.sabir = (6 + y.uzunluk / surat * 1.25) * y.tip.sabir;
      sureEkle(2);
      soyle(y.tip.ad, sec(y.tip.binis), y.tip.renk, 3);
      buyuk(m.hikaye ? m.hikaye.h.baslik + ' · ' + (m.hikaye.no + 1) + '/' + m.hikaye.h.bolum.length : 'Gidilecek yer: ' + m.hedef.ad, m.hikaye ? 'mistik' : 'yon', 3);
      if (m.hikaye) pop('Gidilecek yer: ' + m.hedef.ad);
      if (pesin) pop('Uzun yol süresi  +' + pesin + ' sn', 'lezzet');
      ses.al();
      m.g.visible = false; m.yer = null;
      bekleyen.forEach((b) => { b.g.visible = false; });
      hedefIsaret.position.set(m.hedef.x, Math.max(YER, A.kot(m.hedef.x, m.hedef.z)), m.hedef.z);
      hedefIsaret.material = G.isaretMat[2];
      hedefIsaret.visible = true;
      yapiOku.position.set(m.hedef.px, m.hedef.tepe + 1, m.hedef.pz); yapiOku.visible = true;
    }
    // Taksimetre: açılış ve gidilen yol; göstergede akar, varışta tahsil edilir
    const taksimetre = (y) => 50 + Math.max(y.uzunluk * 0.9, y.yol || 0) * 3.2;
    function indir() {
      const y = o.yolcu, zamaninda = y.sure < y.sabir;
      if (zamaninda) y.bahsis += (y.tip.tip === 'aceleci' ? 45 : 25) * (1 - y.sure / y.sabir) + 10;
      if (y.tip.tip === 'mistik') { y.bahsis *= 2; mistik.bekle = Math.min(mistik.bekle, 8); }
      const ucret = taksimetre(y) * Math.max(0.5, 1 - y.kirgin * 0.08), k = Math.round((ucret + y.bahsis) * (1 + (carpan() - 1) * 0.15));
      o.para += k; o.teslim++; o.kombo += 2; o.komboSure = 8; o.enKombo = Math.max(o.enKombo, carpan());
      sureEkle(y.odulSure);
      o.nitro = Math.min(1, o.nitro + 0.25);
      o.sureHavuz = Math.min(8, o.sureHavuz + 3);
      soyle(y.tip.ad, etkin && etkin.dizeler && etkin.dizeler.vardin ? sec(etkin.dizeler.vardin) : sec(zamaninda ? y.tip.varis : y.tip.gec), y.tip.renk, 4);
      buyuk('+' + lira(k) + '  +' + Math.round(y.odulSure * sureCarpan()) + ' sn', 'odul', 2);
      pop('Vardık: ' + y.hedef.ad);
      ses.teslim();
      ses.kapi(); inen(y);
      o.hasar = Math.max(0, o.hasar - 0.18);
      if (y.hikaye) hikayeBitti(y.hikaye);
      gorevIlerle('teslim', y.sure);
      o.yolcu = null; o.rota = null;
      hedefIsaret.visible = yapiOku.visible = false;
      S.tasitlar.trafikYogunluk(Math.min(2, 1.1 + seviye() * 0.09));
      bekleyen.forEach((b) => { if (b.yer && Math.hypot(b.yer.x - o.x, b.yer.z - o.z) > 42) b.yer = null; b.g.visible = !!b.yer; });
    }

    function hikayeBitti({ h, no }) {
      rekor.yaz('hikaye-' + h.id, no + 1);
      sonHikaye = h.id; hikayeSira = o.teslim + 2;
      const odul = 120 + no * 40;
      o.para += odul; sureEkle(6);
      if (IZ.ses) IZ.ses.tikla('rozet');
      pop('Hikâye bahşişi  +' + lira(odul), 'mistik');
      if (no + 1 === h.bolum.length) { o.sonHikaye = h; setTimeout(() => { if (!o.bitti && S.taksi === o) { buyuk('Hikâye tamamlandı: ' + h.baslik, 'mistik', 3.4); soyle(h.ad, h.son, h.renk, 6); } }, 5200); }
    }
    // Yolcu kaldırımdan arabaya yürür, varınca iner ve uzaklaşır
    let yaya = null;
    function kisiKur(tip) { return IZ.parca.yolcu(Object.assign({ renk: tip.renk }, GORUNUM[tip.id])); }
    function inen(y) {
      if (yaya) yayaSil();
      const s = Math.sin(o.a), c = Math.cos(o.a);
      yaya = { g: ekle(kisiKur(y.tip)), x: o.x + s * 0.34, z: o.z + c * 0.34, a: o.a - Math.PI / 2 + 0.5, t: 0 };
      yaya.g.scale.setScalar(1.35);
    }
    function yayaSil() { eklenen.splice(eklenen.indexOf(yaya.g), 1); sahne.remove(yaya.g); yaya.g.traverse((n) => { if (n.geometry) n.geometry.dispose(); }); yaya = null; }
    function yayaGuncelle(dt) {
      if (o.binen) {
        const { m } = o.binen; o.binen.t += dt / 0.95;
        const t = Math.min(1, o.binen.t), s = Math.sin(o.a), c = Math.cos(o.a), b = o.binen, k = m.kisi.position, yan = (b.x + m.g.position.x - o.x) * s + (b.z + m.g.position.z - o.z) * c > 0 ? 0.3 : -0.3;
        k.set(b.x + (o.x + s * yan - m.g.position.x - b.x) * t, 0, b.z + (o.z + c * yan - m.g.position.z - b.z) * t);
        m.kisi.rotation.y = Math.atan2(o.x - m.g.position.x - b.x, o.z - m.g.position.z - b.z);
        m.canli.userData.oynat(t * 11, null);
        if (t > 0.55 && !b.kapi) { b.kapi = true; ses.kapi(); }
        if (b.t >= 1.15) { o.binen = null; bindir(m); }
      }
      if (yaya) {
        yaya.t += dt;
        const nx = yaya.x + Math.cos(yaya.a) * dt * 0.55, nz = yaya.z - Math.sin(yaya.a) * dt * 0.55;
        if (!A.engel(nx, nz)) { yaya.x = nx; yaya.z = nz; }
        yaya.g.position.set(yaya.x, Math.max(YER, A.kot(yaya.x, yaya.z)), yaya.z);
        yaya.g.userData.oynat(yaya.t * 7.5, null);
        yaya.g.rotation.y = yaya.a + Math.PI / 2;
        if (yaya.t > 5) yayaSil();
      }
    }

    // ---------- Yol üstü lezzetler ----------
    const lezzet = Array.from({ length: 20 }, () => { const g = new THREE.Group(); g.visible = false; ekle(g); return { g, t: null, uc: 0 }; });
    let miknatis = 0, lezzetDolu = 0;
    function lezzetKoy(l, i, id) {
      const agir = { gevrek: 2, boyoz: 3, kumru: 2, cigdem: 2, dari: 2, domat: 2, sambali: 0.5 }, havuz = C.toplanacak.flatMap((t) => Array((agir[t.id] || 1) * 2).fill(t));
      l.t = id ? C.toplanacak.find((t) => t.id === id) : sec(havuz);
      l.g.clear();
      l.g.add(C.model(l.t.id));
      const d = D[i], yan = (rast() - 0.5) * d.g;
      l.x = d.x + yan; l.z = d.z + yan * 0.4; l.g.visible = true; l.uc = 0;
    }
    function lezzetEtki(t) {
      const e = t.etki, d = t.deger, sn = Math.max(1, Math.round(d * sureCarpan()));
      if (e === 'sure') sureEkle(d); else if (e === 'nitro') o.nitro = Math.min(1, o.nitro + d); else if (e === 'para') o.para += d * carpan(); else if (e === 'kombo') { o.kombo += d * 2; o.komboSure = Math.max(o.komboSure, 6); o.enKombo = Math.max(o.enKombo, carpan()); } else if (e === 'miknatis') miknatis = Math.max(miknatis, d);
      pop(t.ad + ({ sure: '  +' + sn + ' sn', nitro: '  nitro', para: '  +' + lira(d * carpan()), kombo: '  kombo', miknatis: '  mıknatıs' })[e], 'lezzet');
      if (rast() < 0.45) soyle(t.ad, t.soz, '#a8611f', 1);
      ses.kutu();
      gorevIlerle('topla', t.id);
    }
    function lezzetGuncelle(dt, t) {
      miknatis = Math.max(0, miknatis - dt);
      lezzetDolu -= dt;
      const cekim = miknatis > 0 ? 6.5 * (etkin && etkin.etki === 'miknatis' ? etkin.deger : 1) : 0, istenen = gorev && gorev.g.tur === 'topla' ? gorev.g.nesne : null;
      lezzet.forEach((l, n) => {
        if (!l.t) {
          if (lezzetDolu > 0) return;
          lezzetDolu = 0.35;
          // Çoğu rota üstüne dizilir
          const i = o.rota && rast() < 0.65 ? o.rota[Math.min(o.rota.length - 1, o.rotaNo + 8 + Math.floor(rast() * 30))] : yakinYol(7, 30);
          const u = Math.hypot(D[i].x - o.x, D[i].z - o.z);
          if (u > 5 && lezzet.every((k) => !k.t || Math.hypot(k.x - D[i].x, k.z - D[i].z) > 2.2)) lezzetKoy(l, i, istenen && rast() < 0.6 ? istenen : null);
          return;
        }
        const dx = o.x - l.x, dz = o.z - l.z, u = Math.hypot(dx, dz);
        if (u < cekim) { const k = Math.min(1, dt * 11 / Math.max(0.3, u)); l.x += dx * k; l.z += dz * k; }
        if (u < 0.62 && o.y < 0.9) { P.sac(l.x, 0.4, l.z, 10, 1.4, ['#ffd98a', '#c98a3a']); lezzetEtki(l.t); l.t = null; l.g.visible = false; return; }
        if (u > 40) { l.t = null; l.g.visible = false; return; }
        l.g.position.set(l.x, Math.max(YER, A.kot(l.x, l.z)) + rampaKot(l.x, l.z) + 0.1 + Math.sin(t * 3 + n) * 0.05, l.z);
        l.g.rotation.y = t * 2 + n;
        l.g.scale.setScalar(1.35);
      });
    }

    // ---------- Görevler ----------
    let gorev = null, gorevBekle = 24, gorevSira = [], mistikSayi = 0;
    const takip = { g: null, x: 0, z: 0, i: 0, j: 0, t: 0 };
    function gorevBasla() {
      if (!gorevSira.length) gorevSira = C.gorevler.slice().sort(() => rast() - 0.5);
      const g = gorevSira.pop();
      if (g.tur === 'takip') {
        takip.g = new THREE.Group();
        if (/mart/i.test(g.id)) { takip.marti = IZ.tasit.marti(); takip.marti.scale.setScalar(0.42); takip.g.add(IZ.koy(takip.marti, 0, 1.25, 0)); const h = C.model('gevrek'); h.scale.setScalar(0.8); takip.g.add(IZ.koy(h, 0.3, 1.05, 0)); } else {
          const a = new THREE.Group();
          a.add(IZ.koy(IZ.kutu(0.7, 0.05, 0.42, '#9a7148', { doku: 'ahsap' }), 0, 0.2, 0), IZ.koy(IZ.kutu(0.7, 0.03, 0.5, '#b5402c', { doku: 'duz' }), 0, 0.72, 0));
          for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) a.add(IZ.koy(IZ.kutu(0.025, 0.52, 0.025, '#7a5a3a', { doku: 'ahsap' }), x, 0.2, z), IZ.koy(IZ.kure(0.09, '#3c4a2e', { doku: 'duz' }), x * 0.5, 0.24, z * 0.5), IZ.koy(IZ.kure(0.06, '#222222', { doku: 'duz' }), x * 0.8, 0.02, z * 1.1));
          IZ.birlestir(a);
          takip.g.add(a);
        }
        const h = new THREE.Mesh(G.isaretGeo, G.isaretMat[1]);
        h.scale.set(0.55, 0.6, 0.55);
        takip.g.add(h);
        const i = o.rota ? o.rota[Math.min(o.rota.length - 1, o.rotaNo + 6)] : yakinYol(4, 10, true);
        Object.assign(takip, { i, j: sec(D[i].k)[0], t: 0, x: D[i].x, z: D[i].z });
        ekle(takip.g);
      }
      gorev = { g, ilerle: 0, sure: g.tur === 'sure' ? g.hedef + (/çarpma/.test(g.anlat) ? 0 : 40) : g.tur === 'mistik' ? 150 : 75 };
      if (g.tur === 'mistik') mistik.bekle = Math.min(mistik.bekle, 6);
      buyuk('Görev: ' + g.ad, 'gorev', 2);
      ses.kutu();
    }
    function gorevBitir(oldu) {
      if (oldu) { o.para += gorev.g.odul; sureEkle(8); soyle(gorev.g.ad, gorev.g.bitti, '#5d662b', 4); buyuk('Görev tamam  +' + lira(gorev.g.odul) + '  +' + Math.round(8 * sureCarpan()) + ' sn', 'odul', 2); ses.teslim(); } else pop('Görev kaçtı: ' + gorev.g.ad, 'kotu');
      if (takip.g) { const i = eklenen.indexOf(takip.g); eklenen.splice(i, 1); sahne.remove(takip.g); takip.g = takip.marti = null; }
      gorev = null;
      gorevBekle = 16 + rast() * 10;
    }
    // Olay bildirimi: 'topla' id | 'teslim' saniye | 'drift' saniye | 'mistik' id | 'carpma'
    function gorevIlerle(olay, deger) {
      if (olay === 'mistik') mistikSayi++;
      if (!gorev) return;
      const g = gorev.g;
      if (g.tur === 'topla' && olay === 'topla' && (!g.nesne || g.nesne === deger)) gorev.ilerle++;
      else if (g.tur === 'drift' && olay === 'drift') gorev.ilerle += deger;
      else if (g.tur === 'mistik' && olay === 'mistik' && (!g.olay || g.olay === deger)) gorev.ilerle++;
      else if (g.tur === 'sure' && olay === 'teslim' && !/çarpma/.test(g.anlat)) { if (deger <= g.hedef) gorev.ilerle = g.hedef; } else if (g.tur === 'sure' && olay === 'carpma' && /çarpma/.test(g.anlat)) { gorevBitir(false); return; } else return;
      if (gorev.ilerle >= g.hedef) gorevBitir(true);
    }
    function takipGuncelle(dt, t) {
      const k = takip, u = Math.hypot(k.x - o.x, k.z - o.z), p = D[k.i], h = D[k.j], L = Math.hypot(h.x - p.x, h.z - p.z) || 0.1;
      k.t += (u > 9 ? 1.6 : u < 3 ? 5.6 : 4) * dt / L;
      if (k.t >= 1) {
        const on = k.i;
        k.i = k.j; k.t = 0;
        const r = o.rota ? o.rota.indexOf(k.i) : -1, sonraki = r >= 0 && r + 1 < o.rota.length ? o.rota[r + 1] : null, l = D[k.i].k.filter(([w]) => w !== on);
        k.j = sonraki !== null && sonraki !== on ? sonraki : l.length ? sec(l)[0] : on;
      }
      const a = D[k.i], b = D[k.j], x = a.x + (b.x - a.x) * k.t, z = a.z + (b.z - a.z) * k.t;
      k.x += (x - k.x) * yumusa(8, dt); k.z += (z - k.z) * yumusa(8, dt);
      k.g.position.set(k.x, Math.max(YER, A.kot(k.x, k.z)), k.z);
      k.g.rotation.y += aciFark(Math.atan2(-(b.z - a.z), b.x - a.x) - k.g.rotation.y) * yumusa(7, dt);
      if (k.marti) k.marti.userData.cirp(t * 11, 0.55);
      if (u < 5.5) { gorev.ilerle += dt; if (gorev.ilerle >= gorev.g.hedef) gorevBitir(true); }
    }
    function gorevGuncelle(dt, t) {
      if (!gorev) { gorevBekle -= dt; if (gorevBekle <= 0 && !etkin) gorevBasla(); oge.gorev.hidden = true; return; }
      const g = gorev.g, carpmasiz = g.tur === 'sure' && /çarpma/.test(g.anlat);
      gorev.sure -= dt;
      if (g.tur === 'takip') { takipGuncelle(dt, t); if (!gorev) return; }
      if (carpmasiz) { gorev.ilerle += dt; if (gorev.ilerle >= g.hedef) { gorevBitir(true); return; } }
      if (gorev.sure <= 0) { gorevBitir(false); return; }
      oge.gorev.hidden = false;
      yaz(oge.gorev.children[0], g.anlat);
      yaz(oge.gorev.children[1], (g.tur === 'sure' && !carpmasiz ? '' : Math.floor(gorev.ilerle) + '/' + g.hedef + '  ·  ') + Math.ceil(gorev.sure) + ' sn');
      oge.gorev.querySelector('u').style.width = Math.min(100, gorev.ilerle / g.hedef * 100) + '%';
    }

    // ---------- Mistik olaylar: yola ışıklı bir küre iner, içinden geçince etkisi başlar ----------
    let etkin = null; // süren olay: { ...olay, kalan }
    const mistik = { bekle: 42, x: 0, z: 0, omur: 0, olay: null };
    mistik.kure = ekle(new THREE.Group());
    {
      const isik = (renk, ek) => G.duz(renk, Object.assign({ blending: THREE.AdditiveBlending, fog: false }, ek));
      mistik.mat = isik('#ffffff', { opacity: 0.8 }); mistik.isaretMat = isik('#ffffff', { vertexColors: true, side: THREE.DoubleSide });
      const cek = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 2), mistik.mat), h1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.014, 6, 40), mistik.mat), h2 = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.01, 6, 40), mistik.mat), s = new THREE.Mesh(G.isaretGeo, mistik.isaretMat);
      cek.position.y = h1.position.y = h2.position.y = 0.75;
      mistik.don = [h1, h2];
      mistik.kure.add(cek, h1, h2, s);
      mistik.kure.visible = false;
    }
    function mistikCagir() {
      const istek = gorev && gorev.g.olay, yakin = (m) => { const y = m.yer && S.yerler.find((n) => n.veri.id === m.yer); return y && Math.hypot(y.grup.position.x - o.x, y.grup.position.z - o.z) < 45; };
      const m = (istek && C.mistik.find((n) => n.id === istek)) || sec(C.mistik.flatMap((n) => Array(yakin(n) ? 4 : 1).fill(n)));
      const i = o.rota ? o.rota[Math.min(o.rota.length - 1, o.rotaNo + 14)] : yakinYol(8, 16, true);
      Object.assign(mistik, { olay: m, x: D[i].x, z: D[i].z, omur: 22 });
      mistik.mat.color.set(m.renk); mistik.isaretMat.color.set(m.renk);
      mistik.kure.position.set(mistik.x, Math.max(YER, A.kot(mistik.x, mistik.z)), mistik.z);
      mistik.kure.visible = true;
      pop('Bir ışık indi: ' + m.ad, 'mistik');
      ses.mistik();
    }
    function mistikBasla(m) {
      etkin = Object.assign({}, m, { kalan: m.sure, dize: 0 });
      mistik.kure.visible = false;
      mistik.bekle = gorev && gorev.g.tur === 'mistik' && gorev.g.hedef > 1 ? m.sure + 8 : 60 + rast() * 28; // efsane görevi sürerken olaylar sıklaşır
      soyle(m.ad, m.soz, m.renk, 5);
      buyuk(m.ad, 'mistik', 2.4);
      ses.mistik();
      oge.tul.hidden = false;
      oge.tul.style.setProperty('--renk', m.renk);
      P.sac(o.x, 0.8, o.z, 40, 2.6, [m.renk, '#ffffff'], { omur: 1.4, cek: 1 });
      if (m.etki === 'nitro') o.nitro = 1;
      if (m.etki === 'miknatis') miknatis = m.sure;
      if (m.etki === 'yavas') S.zamanOlcegi = m.deger;
      gorevIlerle('mistik', m.id);
    }
    function mistikBitir() { etkin = null; S.zamanOlcegi = 1; oge.tul.hidden = true; }
    const yv = new V();
    function mistikGuncelle(dt, t) {
      if (etkin) {
        etkin.kalan -= dt;
        if (rast() < dt * 14) P.at(o.x + (rast() - 0.5) * 0.8, o.y + 0.1, o.z + (rast() - 0.5) * 0.8, 0, 0.7 + rast(), 0, { renk: etkin.renk, omur: 0.8, boy: 0.09 });
        if (etkin.etki === 'nitro') o.nitro = 1;
        if (etkin.etki === 'yolac') S.tasitlar.trafik.concat(sokakci).forEach((c) => { // önündeki araçlar kenara çekilir
          const dx = c.x - o.x, dz = c.z - o.z, il = dx * Math.cos(o.a) - dz * Math.sin(o.a), ya = dx * Math.sin(o.a) + dz * Math.cos(o.a);
          if (il > 0.5 && il < 5 && Math.abs(ya) < 0.8 && t - (c.acildi || 0) > 3) { c.acildi = t; const y = ya < 0 ? -1 : 1; c.carp(Math.sin(o.a) * y * 3.4, Math.cos(o.a) * y * 3.4); }
        });
        if (etkin.etki === 'tarif' && o.rota) {
          etkin.dize -= dt;
          if (etkin.dize <= 0) { etkin.dize = 4.4; rotaNokta(6, yv); const f = aciFark(Math.atan2(-(yv.z - o.z), yv.x - o.x) - o.a), y = Math.abs(f) > 2.2 ? 'geri' : f > 0.3 ? 'sol' : f < -0.3 ? 'sag' : 'duz'; soyle(etkin.ad, sec(etkin.dizeler[y]), etkin.renk, 2); }
        }
        if (etkin.kalan <= 0) mistikBitir();
        return;
      }
      if (mistik.kure.visible) {
        mistik.omur -= dt;
        mistik.don[0].rotation.set(t * 2.1, t * 1.3, 0); mistik.don[1].rotation.set(-t * 1.4, 0, t * 1.9);
        if (Math.hypot(o.x - mistik.x, o.z - mistik.z) < 1) mistikBasla(mistik.olay);
        else if (mistik.omur <= 0) { mistik.kure.visible = false; mistik.bekle = 20; }
      } else { mistik.bekle -= dt; if (mistik.bekle <= 0) mistikCagir(); }
    }

    // ---------- Sürüş ----------
    let sarsinti = 0, duvarSes = 0;
    const donus = { x: 0, z: 0, t: -99, say: 0 }; // aynı yerde yinelenen dönüşler
    function yolaDon(ceza) {
      let i = A.enYakinDugum(o.x, o.z, (n) => D[n].ana);
      // Önü araçla kapanmışsa rotada ilerideki ilk boş noktaya konur
      const bos = (n) => ![...S.tasitlar.trafik].some((a) => Math.hypot(a.x - D[n].x, a.z - D[n].z) < 1.6);
      if (!ceza && !bos(i)) {
        const aday = (o.rota ? o.rota.slice(o.rotaNo) : D.map((_, n) => n).filter((n) => D[n].ana && Math.hypot(D[n].x - o.x, D[n].z - o.z) < 14).sort((p, r) => Math.hypot(D[p].x - o.x, D[p].z - o.z) - Math.hypot(D[r].x - o.x, D[r].z - o.z)))
          .find((n) => Math.hypot(D[n].x - o.x, D[n].z - o.z) > 2.2 && bos(n));
        if (aday !== undefined) i = aday;
      }
      // Üst üste aynı yerde sıkışılıyorsa her seferinde rotada biraz daha ileriye konur
      donus.say = o.gecen - donus.t < 12 && Math.hypot(donus.x - o.x, donus.z - o.z) < 7 ? donus.say + 1 : 0;
      donus.t = o.gecen;
      if (donus.say && o.rota) { const n = o.rota.slice(o.rotaNo).find((n) => Math.hypot(D[n].x - o.x, D[n].z - o.z) > 2.5 * donus.say && bos(n)); if (n !== undefined) i = n; }
      const d = D[i];
      donus.x = d.x; donus.z = d.z;
      let a = yonunu(i);
      const sonra = o.rota ? o.rota.slice(o.rota.indexOf(i) + 1).find((n) => Math.hypot(D[n].x - d.x, D[n].z - d.z) > 0.5) : undefined;
      if (o.rota && o.rota.includes(i) && sonra !== undefined) a = Math.atan2(-(D[sonra].z - d.z), D[sonra].x - d.x);
      else if (o.rota) { rotaNokta(4, yv); a = Math.abs(aciFark(Math.atan2(-(yv.z - d.z), yv.x - d.x) - a)) > 1.57 ? a + Math.PI : a; } else if (Math.abs(aciFark(o.a - a)) > 1.57) a += Math.PI;
      Object.assign(o, { x: d.x, z: d.z, y: 0.9, vy: 0, vx: 0, vz: 0, a, havada: true, havaSure: 0, dusus: 0, drift: 0, takilma: o.takilma + (ceza ? 0 : 1) });
      sonIz[0] = sonIz[1] = null;
      sokakci.forEach((s) => { if (s.savrul && Math.hypot(s.x - d.x, s.z - d.z) < 6) s.acik = false; });
    }
    function surus(dt) {
      if (o.dusus > 0) { // körfeze düştü: batar, martılar geri taşır
        o.dusus -= dt; o.y -= dt * 0.9; o.vx *= 0.92; o.vz *= 0.92; o.x += o.vx * dt; o.z += o.vz * dt;
        if (rast() < 0.5) P.at(o.x, 0, o.z, rast() - 0.5, 1 + rast(), rast() - 0.5, { renk: '#dff1f4', omur: 0.6, boy: 0.16, cek: 4 });
        if (o.dusus <= 0) yolaDon(true);
        return;
      }
      A.yol(o.x, o.z, yb);
      const yolda = yb.d < yb.g + 0.12, dumen = (basili.sol ? 1 : 0) - (basili.sag ? 1 : 0);
      // Direksiyon hızlandıkça ağırlaşır
      o.dumen += (dumen - o.dumen) * yumusa(dumen ? 8.5 - 2.5 * kis((o.il || 0) / HIZ, 0, 1) : 12, dt);
      let c = Math.cos(o.a), s = Math.sin(o.a), il = o.vx * c - o.vz * s;
      const kayiyor = !o.havada && Math.abs(il) > 1.4 && (basili.el && (Math.abs(dumen) > 0 || o.drift) || o.drift && Math.abs(o.vx * s + o.vz * c) > 0.7);
      o.drift = kayiyor ? o.drift + dt : 0;
      // Dönüş: düşük hızda dingil aralığı, yüksek hızda lastiğin tutuşu belirler (hızlı girilen viraj açılır)
      const hizi = Math.abs(il), donus = o.dumen * Math.min(2.7, hizi / DINGIL * 0.95, TUTUS * (yolda ? 1 : 0.72) / Math.max(0.5, hizi)) * (kayiyor ? 1.55 : 1) * Math.sign(il || 1) * (o.havada ? 0.25 : 1);
      o.a += donus * dt;
      // Şerit yardımı: direksiyon boşken burun yola hizalanır
      if (!dumen && !o.havada && yolda && il > 1.5 && !kayiyor) { const y = Math.atan2(-yb.uz, yb.ux); let f = aciFark(y - o.a); if (Math.abs(f) > 1.57) f = aciFark(f + Math.PI); if (Math.abs(f) < 0.6) o.a += f * yumusa(3.2, dt); }
      c = Math.cos(o.a); s = Math.sin(o.a);
      il = o.vx * c - o.vz * s;
      let ya = o.vx * s + o.vz * c;
      const nitro = basili.nitro && o.nitro > 0.01 && il > 0.5 && !o.durakta, enCok = (nitro ? NITRO_HIZ : HIZ) * (yolda ? 1 : 0.68) * (1 - 0.18 * kis(o.hasar - 0.3, 0, 0.7) / 0.7), oncekiIl = il;
      o.nitroda = nitro;
      if (nitro && !(etkin && etkin.etki === 'nitro')) o.nitro = Math.max(0, o.nitro - dt * 0.3);
      if (!o.havada) {
        const gaz = !o.binen && (basili.gaz || nitro);
        // Otomatik vites: geçişte çekiş kısa süre kesilir, düşük viteste daha güçlüdür
        o.vitesBekle = Math.max(0, o.vitesBekle - dt);
        if (!o.vitesBekle) {
          if (o.vites < 5 && il > VITES[o.vites] * 0.93) { o.vites++; o.vitesBekle = 0.2; ses.vites(); } else if (o.vites > 1 && il < VITES[o.vites - 1] * 0.62) { o.vites--; o.vitesBekle = 0.12; }
        }
        const cekis = (o.vitesBekle ? 0.35 : 1) * (1.32 - o.vites * 0.11);
        if (gaz && il < enCok) il += (il < 0 ? 13 : (nitro ? 11 : 7) * cekis * (1 - 0.6 * il / enCok)) * dt;
        else if (il > enCok) il = Math.max(enCok, il - (yolda ? 5 : 9) * dt);
        if (basili.fren) il = il > 0.25 ? Math.max(0, il - 12 * dt) : Math.max(-2.4, il - 4.5 * dt);
        else if (!gaz) il -= Math.sign(il) * Math.min(Math.abs(il), (o.durakta || o.binen ? 13 : 1.6 + Math.abs(il) * 0.12) * dt);
        if (basili.el) il -= Math.sign(il) * Math.min(Math.abs(il), (kayiyor ? 1.7 : 9) * dt);
        ya *= Math.exp(-dt * (kayiyor ? 1.9 : yolda ? 8.5 : 5));
      }
      o.uzunIvme += ((il - oncekiIl) / Math.max(dt, 0.001) - o.uzunIvme) * yumusa(9, dt);
      if (o.yolcu) o.yolcu.yol = (o.yolcu.yol || 0) + Math.abs(il) * dt;
      const oran = Math.max(0, Math.abs(il)) / VITES[o.vites], hedefDevir = o.vitesBekle ? 2100 : Math.max(basili.gaz && Math.abs(il) < 0.6 ? 2200 : 850, 700 + oran * 4900);
      o.devir += (hedefDevir - o.devir) * yumusa(11, dt);
      o.vx = il * c + ya * s; o.vz = -il * s + ya * c;
      o.il = il; o.ya = ya; o.yolda = yolda;
      // Bir yere sıkışıp kaldıysa kendiliğinden yola konur
      o.sikisma = (basili.gaz || basili.fren || nitro) && !o.havada && Math.hypot(o.x - (o.sx || 0), o.z - (o.sz || 0)) < 0.5 ? (o.sikisma || 0) + dt : 0;
      if (!o.sikisma) { o.sx = o.x; o.sz = o.z; }
      if (o.sikisma > 2.2) { o.sikisma = 0; yolaDon(); pop('Mahalleli el attı, yola çıktın'); return; }
      o.x = kis(o.x + o.vx * dt, A.X0 + 3, A.X0 + A.EN - 3); o.z = kis(o.z + o.vz * dt, A.Z0 + 3, A.Z0 + A.BOY - 3);

      // Yapılar: ön ve arka daire dışarı itilir, araç duvar boyunca kayar
      if (yb.d > yb.g - 0.1) for (const u of [0.3, -0.3]) {
        const px = o.x + c * u, pz = o.z - s * u;
        for (const b of A.yapilar(px, pz)) {
          const dx = px - b.x, dz = pz - b.z, lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
          if (Math.abs(lx) > b.w + 0.21 || Math.abs(lz) > b.d + 0.21) continue;
          let nx = lx - kis(lx, -b.w, b.w), nz = lz - kis(lz, -b.d, b.d), L = Math.hypot(nx, nz), it;
          if (L > 0.21) continue;
          if (L > 1e-4) { nx /= L; nz /= L; it = 0.21 - L; } else { const ex = b.w - Math.abs(lx), ez = b.d - Math.abs(lz); nx = ex < ez ? Math.sign(lx) : 0; nz = ex < ez ? 0 : Math.sign(lz); it = Math.min(ex, ez) + 0.21; }
          duvar(nx * b.c + nz * b.s, -nx * b.s + nz * b.c, it, u, px, pz);
        }
        if (yb.d > yb.g + 0.05 && !o.havada && A.engel(px, pz)) { // simge yapılar: boş yöne itilir
          let nx = 0, nz = 0;
          for (let k = 0; k < 12; k++) { const a = k * 0.5236, ax = Math.cos(a), az = Math.sin(a); if (!A.engel(px + ax * 0.32, pz + az * 0.32)) { nx += ax; nz += az; } }
          const L = Math.hypot(nx, nz);
          if (L > 0.01) duvar(nx / L, nz / L, 0.07, u, px, pz); else { const L2 = Math.hypot(yb.x - o.x, yb.z - o.z) || 1; o.x += (yb.x - o.x) / L2 * 2 * dt; o.z += (yb.z - o.z) / L2 * 2 * dt; }
        }
      }
      // Deniz
      if (yb.d > yb.g + 0.25 && A.deniz(o.x, o.z) && o.y < 0.4) {
        o.dusus = 1.5; ses.su(); P.sac(o.x, 0.1, o.z, 40, 2.6, ['#e8f6f8', '#a9d3da'], { boy: 0.15, omur: 1 });
        o.kombo = 0; o.sure = Math.max(1, o.sure - 3);
        buyuk('Körfeze park yasak!', 'kotu', 2); soyle('Martılar', 'Seni biz çıkardık, bir gevrek borcun var.', '#33658a', 5);
      }

      // Yükseklik, rampa, uçuş
      const zemin = Math.max(yolda ? YER : 0, A.kot(o.x, o.z)) + rampaKot(o.x, o.z);
      if (o.havada) {
        o.vy -= 10.5 * dt; o.y += o.vy * dt; o.havaSure += dt;
        if (o.y <= zemin) {
          o.y = zemin; o.havada = false;
          if (o.havaSure > 0.42) { hareket('Atlayış ' + o.havaSure.toFixed(1).replace('.', ',') + ' sn', 20 + o.havaSure * 30, 0.16, 1.2); P.sac(o.x, zemin + 0.05, o.z, 12, 1, ['#cfc8ba'], { boy: 0.2, cek: 1, alfa: 0.5 }); sars(0.35); ses.inis(); asili.b -= 0.9; }
          o.vy = 0;
        }
      } else {
        const tirman = (zemin - o.y) / dt, rampa = rampaKot(o.x, o.z);
        o.rampada = rampa > 0.02 ? 0.12 : Math.max(0, (o.rampada || 0) - dt); // yalnız rampadan uçulur, kaldırım ve bordür zıplatmaz
        if (zemin < o.y - 0.03 && il > 2.6 && o.egim > 0.15 && o.rampada > 0) { o.havada = true; o.havaSure = 0; o.vy = Math.min(4.2, 1.1 + il * 0.27); ses.ziplama(); } else o.y += kis(zemin - o.y, -4 * dt, 8 * dt);
        o.egim = tirman > 0.4 && rampa > 0.02 ? 0.3 : Math.max(0, (o.egim || 0) - dt * 1.4);
      }

      // Drift ödülü ve izler
      const kayma = !o.havada && Math.abs(ya) > 1 ? Math.min(1, Math.abs(ya) / 3.5) : 0;
      o.kayma = kayma;
      if (o.drift) { o.driftSay += dt; gorevIlerle('drift', dt); if (o.driftSay > 0.55) { o.driftSay = 0.01; hareket('Drift', 9, 0.1, 0.7); if (rast() < 0.3) yolcuSoyle('drift', 1); } } else o.driftSay = 0;
      for (const [n, u] of [[0, 0.18], [1, -0.18]]) {
        const px = o.x - c * 0.3 + s * u, pz = o.z + s * 0.3 + c * u;
        if (kayma < 0.15) { sonIz[n] = null; continue; }
        if (sonIz[n] && Math.hypot(px - sonIz[n][0], pz - sonIz[n][1]) > 0.12) {
          const [ax, az] = sonIz[n], L = Math.hypot(px - ax, pz - az), nx = -(pz - az) / L * 0.035, nz = (px - ax) / L * 0.035, k = izSira * 12, y = o.y + 0.02;
          izKonum.set([ax + nx, y, az + nz, ax - nx, y, az - nz, px - nx, y, pz - nz, px + nx, y, pz + nz], k);
          izSira = (izSira + 1) % IZ_N; izGeo.attributes.position.needsUpdate = true; sonIz[n] = [px, pz];
        } else if (!sonIz[n]) sonIz[n] = [px, pz];
        if (rast() < kayma * dt * 30) P.at(px, o.y + 0.05, pz, (rast() - 0.5) * 0.4, 0.35, (rast() - 0.5) * 0.4, { renk: '#e6e2d8', omur: 0.7, boy: 0.16, buyu: 0.5, alfa: 0.42 });
      }
      if (nitro && rast() < dt * 40) P.at(o.x - c * 0.52 + s * 0.1, o.y + 0.1, o.z + s * 0.52 + c * 0.1, o.vx * 0.3 - c, 0.15, o.vz * 0.3 + s, { renk: rast() < 0.25 ? '#ffb347' : '#9a9a9c', omur: 0.35, boy: 0.08, buyu: 0.4, alfa: 0.4 });
      if (o.hasar > 0.55 && rast() < dt * 26 * o.hasar) P.at(o.x + c * 0.42, o.y + 0.32, o.z - s * 0.42, o.vx * 0.3, 0.7, o.vz * 0.3, { renk: o.hasar > 0.85 ? '#4a4a4c' : '#c9c7c2', omur: 0.8, boy: 0.12, buyu: 0.45, alfa: 0.4 });
      if (!yolda && !o.havada && Math.abs(il) > 2 && rast() < dt * 18) P.at(o.x - c * 0.4, o.y + 0.05, o.z + s * 0.4, (rast() - 0.5) * 0.5, 0.4, (rast() - 0.5) * 0.5, { renk: '#b8a98a', omur: 0.6, boy: 0.17, buyu: 0.5, alfa: 0.4 });
    }
    const hasarAl = (n) => { const once = o.hasar; o.hasar = Math.min(1, o.hasar + n); if (once <= 0.55 && o.hasar > 0.55) pop('Kaput tütüyor, biraz nazik sür', 'kotu'); };
    const sars = (g) => { if (!azHareket) sarsinti = Math.max(sarsinti, g); };
    function duvar(nx, nz, it, u, px, pz) {
      o.x += nx * it; o.z += nz * it;
      const vn = o.vx * nx + o.vz * nz;
      if (vn >= 0) return;
      o.vx -= vn * nx * 1.15; o.vz -= vn * nz * 1.15;
      // Burun duvardan uzağa çevrilir ki araç yapışıp kalmasın
      const tx = -nz, tz = nx, yon = Math.cos(o.a) * tx - Math.sin(o.a) * tz < 0 ? -1 : 1;
      if (u > 0 && (o.il || 0) > 0) o.a += aciFark(Math.atan2(-tz * yon - nz * 0.25, tx * yon + nx * 0.25) - o.a) * 0.16;
      if (vn < -2 && duvarSes <= 0) { duvarSes = 0.3; if (vn < -3.2) { ses.carpma(Math.min(0.7, -vn / 9)); hasarAl(-vn * 0.012); } else ses.surtme(-vn / 6); sars(Math.min(0.5, -vn / 12)); P.sac(px, 0.25, pz, 9, 1.5, ['#ffd27a', '#fff3cf'], { boy: 0.05, omur: 0.35 }); }
    }

    // ---------- Trafik: çarpma ve kıl payı ----------
    const iliski = new Map();
    function trafikBak(dt, t) {
      const c = Math.cos(o.a), s = Math.sin(o.a);
      const bak = (a) => {
        const dx = a.x - o.x, dz = a.z - o.z, u = Math.hypot(dx, dz);
        let k = iliski.get(a);
        if (u > 3.2) { if (k) iliski.delete(a); return; }
        if (!k) iliski.set(a, (k = { carpti: -9, yakin: 9, once: u }));
        const ac = Math.cos(a.aci), as = Math.sin(a.aci), avx = a.savrul ? a.vx || 0 : ac * a.hiz, avz = a.savrul ? a.vz || 0 : -as * a.hiz, rx = o.vx - avx, rz = o.vz - avz, bagil = Math.hypot(rx, rz);
        if (o.y < 0.42 && o.dusus <= 0) for (const f of [0.3, -0.3]) {
          const px = o.x + c * f - a.x, pz = o.z - s * f - a.z, lx = px * ac - pz * as, lz = px * as + pz * ac, kx = kis(lx, -a.boy / 2, a.boy / 2), kz = kis(lz, -a.en / 2, a.en / 2);
          let nx = lx - kx, nz = lz - kz, L = Math.hypot(nx, nz);
          if (L > 0.2) continue;
          if (L < 1e-4) { nx = 0; nz = Math.sign(lz) || 1; L = 0; } else { nx /= L; nz /= L; }
          const wx = nx * ac + nz * as, wz = -nx * as + nz * ac, vn = rx * wx + rz * wz;
          o.x += wx * (0.2 - L) * 0.7; o.z += wz * (0.2 - L) * 0.7;
          if (vn > -0.7 || t - k.carpti < 0.55) { if (vn < 0) { o.vx -= vn * wx * 0.5; o.vz -= vn * wz * 0.5; } continue; }
          // Taksi üstüne gitmiyorsa kusur ötekinde: ne sayılır ne görevi bozar
          if (o.vx * wx + o.vz * wz > -0.6) { o.vx -= vn * wx * 0.4; o.vz -= vn * wz * 0.4; continue; }
          // Yolda kalan araca yeniden değmek yeni kaza sayılmaz, taksi onu kenara iter
          if (a.savrul > 0.8) { a.vx -= wx * -vn * 0.7; a.vz -= wz * -vn * 0.7; o.vx -= vn * wx * 0.35; o.vz -= vn * wz * 0.35; if (vn < -2) { k.carpti = t; ses.surtme(-vn / 8); } continue; }
          // Duran araca yavaşça yaslanmak kaza değildir
          if (vn > -1.5) { o.vx -= vn * wx; o.vz -= vn * wz; continue; }
          k.carpti = t;
          const otobus = a.tur === 'otobus' || a.tur === 'kamyonet', guc = Math.min(1, -vn / 8);
          a.carp(o.vx * 0.6 - wx * (0.8 + guc * 1.6), o.vz * 0.6 - wz * (0.8 + guc * 1.6));
          const kalkan = etkin && etkin.etki === 'kalkan';
          const kal = kalkan ? 0.97 : otobus ? 0.55 : 0.8;
          o.vx = o.vx * kal + wx * guc * (otobus ? 2.4 : 0.9); o.vz = o.vz * kal + wz * guc * (otobus ? 2.4 : 0.9);
          o.carpilan++;
          ses.carpma(0.35 + guc * 0.65);
          if (!(etkin && etkin.etki === 'kalkan')) hasarAl(0.05 + guc * 0.13);
          if (rast() < 0.6) setTimeout(() => ses.baskaKorna(rast() - 0.5, 2), 500);
          sars(0.25 + guc * 0.6);
          const kx2 = o.x + c * f, kz2 = o.z - s * f;
          P.sac(kx2, 0.25, kz2, 14, 2.6, ['#ffcf6a', '#fff1c4', '#ff9a3c'], { boy: 0.06 }); P.sac(kx2, 0.2, kz2, 5, 1, ['#8b8d90'], { boy: 0.22, buyu: 0.5, cek: 0, alfa: 0.45 });
          if (kalkan) { pop('Nazar kırıldı, tık yok!', 'mistik'); etkin.kalan = Math.min(etkin.kalan, 0.2); } else {
            hareket(otobus ? 'ESHOT\'a selam' : 'Çarptın', 6 + guc * 14, 0.05, 0.3);
            if (o.yolcu) { if (o.yolcu.tip.tip === 'sakin') o.yolcu.kirgin++; yolcuSoyle('carpma', 2); }
            gorevIlerle('carpma');
          }
        }
        // Kıl payı: çok yakından, hızla ve değmeden geçmek
        k.yakin = Math.min(k.yakin, u - (Math.abs(dx * c - dz * s) > 0.6 ? 0.2 : 0));
        if (u > k.once && !k.verildi && k.yakin < 0.98 && u > 1 && bagil > 4 && t - k.carpti > 2 && !o.havada) { k.verildi = true; hareket('Kıl payı', 12, 0.12, 0.6); }
        if (u < 1.5 && bagil > 4.5 && !k.gecti) { k.gecti = true; ses.gecis(kis(dx * s + dz * c, -1, 1), kis(bagil / 9, 0.3, 1)); }
        k.once = u;
      };
      S.tasitlar.trafik.forEach(bak);
      sokakci.forEach((a) => { if (a.acik) bak(a); });
    }
    function dubaGuncelle(dt) {
      for (let k = 0; k < DUBA / 5; k++) { const d = dubalar[k * 5]; if (d.y < -5 || Math.hypot(d.x - o.x, d.z - o.z) > 42 || dubalar[k * 5].uc > 6) dubaKur(k); }
      dubalar.forEach((d, i) => {
        if (!d.uc && Math.abs(d.x - o.x) < 0.7 && Math.abs(d.z - o.z) < 0.7 && o.y < 0.35) {
          const dx = d.x - o.x, dz = d.z - o.z, il = dx * Math.cos(o.a) - dz * Math.sin(o.a), ya = dx * Math.sin(o.a) + dz * Math.cos(o.a);
          if (Math.abs(il) < 0.6 && Math.abs(ya) < 0.29) { d.uc = 0.01; d.vx = o.vx * 1.15 + (rast() - 0.5) * 2; d.vz = o.vz * 1.15 + (rast() - 0.5) * 2; d.vy = 1.8 + rast() * 2; d.w = 6 + rast() * 8; o.para += 2; o.nitro = Math.min(1, o.nitro + 0.015); ses.tik(); }
        }
        if (d.uc) { d.uc += dt; d.vy -= 9 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.d += d.w * dt; if (d.y < YER) { d.y = YER; d.vy = Math.abs(d.vy) > 0.8 ? -d.vy * 0.4 : 0; d.vx *= 0.7; d.vz *= 0.7; d.w *= 0.6; } }
        tasiyici.position.set(d.x, d.y + (d.uc ? 0.06 : 0), d.z); tasiyici.rotation.set(d.d, d.d * 0.6, d.uc ? 1.4 : 0); tasiyici.scale.setScalar(d.uc > 5 ? Math.max(0.01, 6 - d.uc) : 1.15); tasiyici.updateMatrix(); dubaAg.setMatrixAt(i, tasiyici.matrix);
      });
      dubaAg.instanceMatrix.needsUpdate = true;
    }

    // ---------- Kamera ----------
    let yatis = 0, burun = 0, gozEgim = 0, aracY = o.y;
    const asili = { y: 0, v: 0, b: 0, bv: 0, yt: 0, yv: 0 }; // süspansiyon: yaylı gövde
    const kam = { a: o.a, yuk: 1.95, uzak: 3.2, y: 0, yV: 0, yer: 0, yerV: 0 }, bak = new V();
    // Yaylı yaklaşma: hızı da sürekli olduğundan hedef sıçrasa bile kamera sıçramaz. sn: yaklaşık varış süresi
    function yayla(ad, hedef, sn, dt) {
      const w = 2 / sn, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), f = kam[ad] - hedef, g = (kam[ad + 'V'] + w * f) * dt;
      kam[ad + 'V'] = (kam[ad + 'V'] - w * g) * e;
      kam[ad] = hedef + (f + g) * e;
    }
    let kameraKip = Math.min(2, rekor.oku('taksi-kamera'));
    const KIP = ['Uzak kamera', 'Yakın kamera', 'Sürücü gözü'];
    function kameraDegis() { kameraKip = (kameraKip + 1) % 3; rekor.yaz('taksi-kamera', kameraKip); pop(KIP[kameraKip]); }
    function kameraGuncelle(dt, ilk) {
      const kaput = kameraKip === 2 && o.dusus <= 0;
      if (kaput) { // camın ardından: gövdeyle birlikte yatar, virajda dönülen yere bakar
        kam.a = o.a; kam.yV = kam.yer = kam.yerV = 0; kam.yuk = 1.2; kam.uzak = 2; aralik.value.w = 0;
        // Göz, gövdenin titreşimini değil yalnız yolun iniş çıkışını izler: ufuk sabit kalır, baş dönmez
        const yer = Math.max(o.y, A.kot(o.x, o.z)); kam.y += (yer - kam.y) * (ilk || Math.abs(yer - kam.y) > 0.5 ? 1 : yumusa(9, dt)); gozEgim += (burun - gozEgim) * yumusa(4, dt);
        const c = Math.cos(o.a), s = Math.sin(o.a), y = kam.y + 0.47, d = o.dumen * 0.12, sr = sarsinti * sarsinti * 0.02;
        sarsinti = Math.max(0, sarsinti - dt * 2.4);
        kamera.position.set(o.x + c * 0.16, y + (rast() - 0.5) * sr, o.z - s * 0.16);
        bak.set(o.x + Math.cos(o.a + d) * 6, y - 0.55 + gozEgim * 2.4, o.z - Math.sin(o.a + d) * 6);
        kamera.lookAt(bak); kamera.rotateZ(-yatis * 0.15);
        const fov = (kamera.aspect < 0.8 ? 78 : 64) + kis((o.il || 0) / HIZ, 0, 1.2) * 4;
        if (Math.abs(fov - kamera.fov) > 0.05 || kamera.near !== 0.06) { kamera.near = 0.06; kamera.fov += (fov - kamera.fov) * (ilk ? 1 : yumusa(5, dt)); kamera.updateProjectionMatrix(); }
        S.controls.target.set(o.x + c * 6, 0, o.z - s * 6);
        P.nesne.material.uniforms.olcek.value = window.innerHeight * 0.9 * kamera.projectionMatrix.elements[5] / 2 * S.renderer.getPixelRatio();
        return;
      }
      const geri = (o.il || 0) < -0.6 && basili.fren;
      const donus = aciFark(o.a - kam.a);
      kam.a += ilk ? donus : kis(donus * yumusa(geri ? 2 : 5.2, dt), -3.2 * dt, 3.2 * dt); // savrulmada başı döndürmesin
      // Açı ve yükseklik sabittir; araya giren yapı saydamlaşır (SEYRELT). Kasis ve zıplamada kamera taksiyle birlikte hoplamaz
      const dik = kamera.aspect < 0.8, ykn = kameraKip === 1, k1 = ilk ? 1 : yumusa(1.6, dt);
      kam.yuk += ((ykn ? (dik ? 1.5 : 1.3) : dik ? 2.35 : 2.05) - kam.yuk) * k1;
      kam.uzak += ((ykn ? (dik ? 2.7 : 2.35) : dik ? 3.6 : 3.25) + kis((o.il || 0) / NITRO_HIZ, 0, 1) * 0.35 - kam.uzak) * k1;
      const c = Math.cos(kam.a), s = Math.sin(kam.a), x = o.x - c * kam.uzak, z = o.z + s * kam.uzak, tepe = Math.max(0, S.tepeKotu(o.x, -o.z));
      const yHedef = o.havada || o.dusus > 0 ? tepe + kis(o.y - tepe, 0, 2) * 0.3 : o.y;
      if (ilk || Math.abs(yHedef - kam.y) > 2.5) { kam.y = yHedef; kam.yV = 0; } else yayla('y', yHedef, 0.7, dt);
      const yer = Math.max(0, S.tepeKotu(x, -z) - kam.y);
      if (ilk) { kam.yer = yer; kam.yerV = 0; } else yayla('yer', yer, 0.8, dt);
      const y = kam.y + kam.yer + kam.yuk;
      sarsinti = Math.max(0, sarsinti - dt * 2.4);
      const sr = sarsinti * sarsinti * 0.07;
      kamera.position.set(x + (rast() - 0.5) * sr, y + (rast() - 0.5) * sr, z + (rast() - 0.5) * sr);
      const on = dik ? 1.5 : ykn ? 2 : 2.4; // taksinin önüne bakar: yol ekranın ortasında, taksi altta kalır
      bak.set(o.x + c * on, kam.y + 0.35, o.z - s * on);
      kamera.lookAt(bak);
      kamera.updateMatrixWorld();
      aralik.value.set(o.x, kam.y + 0.25, o.z, 1).applyMatrix4(kamera.matrixWorldInverse).setW(1.35);
      ustYon.value.set(0, 1, 0).transformDirection(kamera.matrixWorldInverse);
      const fov = (dik ? 66 : 54) + kis((o.il || 0) / HIZ, 0, 1) * 3 + (o.nitroda && !azHareket ? 4 : 0);
      if (Math.abs(fov - kamera.fov) > 0.05 || kamera.near !== 0.4 || ilk) { kamera.near = 0.4; kamera.fov += (fov - kamera.fov) * (ilk ? 1 : yumusa(2.5, dt)); kamera.updateProjectionMatrix(); }
      S.controls.target.set(o.x + c * 6, 0, o.z - s * 6);
      P.nesne.material.uniforms.olcek.value = window.innerHeight * 0.9 * kamera.projectionMatrix.elements[5] / 2 * S.renderer.getPixelRatio();
    }

    // ---------- Kare ----------
    const engel = { x: o.x, z: o.z, aci: o.a, boy: 1.02, en: 0.44 };
    S.tasitlar.engeller.push(engel);
    S.tasitlar.trafikYogunluk(1.1);
    let gt = 0, sonTik = 0, bitisSay = 0, tekerDon = 0, teneke = 0;
    const kn = new V();
    function kare(hamDt) {
      if (o.durakli) return;
      const dt = hamDt * (etkin && etkin.etki === 'yavas' ? 0.72 : 1);
      gt += dt;
      kornaBekle -= hamDt; duvarSes -= dt;
      if (!o.bitti) {
        o.gecen += hamDt;
        if (!o.binen) o.sure -= hamDt * (etkin && etkin.etki === 'yavas' ? etkin.deger : 1);
        o.sureHavuz = Math.min(8, o.sureHavuz + dt * 0.14);
        if (o.komboSure > 0) { o.komboSure -= dt; if (o.komboSure <= 0) o.kombo = 0; }
        if (o.nitro < 0.25) o.nitro += dt * 0.012;
        ipucuVer(hamDt);
        const n = Math.ceil(hamDt / 0.018);
        for (let i = 0; i < n; i++) surus(dt / n);
        trafikBak(dt, gt);
      } else { o.vx *= 0.9; o.vz *= 0.9; }
      Object.assign(engel, { x: o.x, z: o.z, aci: o.a });
      sokakGuncelle(dt * (S.zamanOlcegi < 1 ? S.zamanOlcegi : 1));
      dubaGuncelle(dt);
      lezzetGuncelle(dt, gt);
      P.guncelle(dt);
      if (!o.bitti) { mistikGuncelle(dt, gt); gorevGuncelle(dt, gt); rotaIzle(dt); }

      yayaGuncelle(dt);
      gunAkisi();

      // Müşteriler ve durak
      o.durakta = false;
      const hiz = Math.hypot(o.vx, o.vz);
      if (o.yolcu) {
        const y = o.yolcu, u = Math.hypot(y.hedef.x - o.x, y.hedef.z - o.z);
        const once = y.sure;
        y.sure += dt; y.soz -= dt;
        if (once < y.sabir && y.sure >= y.sabir) yolcuSoyle('gec', 3);
        else if (y.soz <= 0) { y.soz = 9 + rast() * 6; yolcuSoyle('yolda', 0); }
        if (u < 1.35 && !basili.gaz && !basili.nitro) o.durakta = true;
        if (u < 1.35 && hiz < 1.7 && !o.havada && !o.bitti) indir();
      } else bekleyen.forEach((m) => {
        if (o.binen && o.binen.m === m) return;
        if (!m.yer) { if (rast() < dt * 4) musteriKoy(m); return; }
        const u = Math.hypot(m.yer.x - o.x, m.yer.z - o.z);
        if (u > 62) { m.yer = null; m.g.visible = false; return; }
        const t = gt * 5 + m.faz;
        m.kisi.position.y = 0;
        m.kisi.rotation.y = Math.atan2(kamera.position.x - m.g.position.x, kamera.position.z - m.g.position.z);
        if (u < 25) m.canli.userData.oynat(null, t * 1.5);
        if (o.bitti || o.yolcu) return;
        if (u < 1.2 && !basili.gaz && !basili.nitro) o.durakta = true;
        if (u < 1.2 && hiz < 1.7 && !o.havada && !o.binen) o.binen = { m, t: 0, x: m.kisi.position.x, z: m.kisi.position.z };
      });

      // Araç görüntüsü
      const c = Math.cos(o.a), s = Math.sin(o.a), hv = S.tepeKotu(o.x, -o.z) > 0.03;
      const egim = o.havada ? kis(o.vy * 0.09, -0.35, 0.35) : hv ? Math.atan2(S.tepeKotu(o.x + c * 0.35, -(o.z - s * 0.35)) - S.tepeKotu(o.x - c * 0.35, -(o.z + s * 0.35)), 0.7) : o.egim > 0.2 ? 0.3 : 0;
      // Süspansiyon: gaz verince arka çöker, frende burun dalar, virajda gövde dışa yatar; hepsi yay gibi salınıp durulur
      const adim = Math.min(dt, 0.05), donusHizi = dt > 0 ? kis(aciFark(o.a - (o.eskiA === undefined ? o.a : o.eskiA)) / dt, -3, 3) : 0;
      o.eskiA = o.a;
      const puruz = o.yolda === false && !o.havada ? (rast() - 0.5) * hiz * 0.22 : (rast() - 0.5) * hiz * 0.03;
      for (let i = 0; i < 2; i++) {
        const h = adim / 2;
        asili.bv += ((kis(o.uzunIvme * 0.0052, -0.075, 0.05) - asili.b * 1) * 130 - asili.bv * 13) * h; asili.b += asili.bv * h;
        asili.yv += ((kis(donusHizi * (o.il || 0) * 0.0068, -0.085, 0.085) - asili.yt) * 120 - asili.yv * 12) * h; asili.yt += asili.yv * h;
        asili.v += (-asili.y * 220 - asili.v * 15 + puruz * 9) * h; asili.y = kis(asili.y + asili.v * h, -0.035, 0.05);
      }
      asili.b = kis(asili.b, -0.12, 0.12);
      burun += (egim - burun) * yumusa(10, dt);
      yatis = asili.yt;
      aracY = o.havada || Math.abs(o.y - aracY) > 0.4 ? o.y : aracY + (o.y - aracY) * yumusa(16, dt); // bordür basamağı yumuşar
      arac.position.set(o.x, aracY, o.z);
      arac.rotation.set(0, o.a, 0);
      govde.rotation.set(yatis, 0, burun + asili.b);
      govde.position.y = asili.y;
      tekerDon -= (o.il || 0) * dt / 0.07;
      (govde.userData.teker || []).forEach((k) => { if (k.on) k.yon.rotation.y = o.dumen * 0.5; k.don.rotation.z = tekerDon; });
      const fren = !!(basili.fren || basili.el);
      if (fren !== o.fren) { o.fren = fren; govde.userData.fren(fren); }
      tasiyici.position.set(o.x, Math.max(yb.d < yb.g ? YER : 0, A.kot(o.x, o.z)) + 0.016, o.z); tasiyici.rotation.set(0, o.a, 0); tasiyici.scale.setScalar(o.dusus > 0 ? 0.001 : Math.max(0.4, 1 - o.y * 0.4)); tasiyici.updateMatrix();
      golgeler.setMatrixAt(0, tasiyici.matrix); golgeler.instanceMatrix.needsUpdate = true;
      boyalar.forEach((m) => { m.emissiveIntensity = S.gokyuzu.isik * 0.42; });
      far.material.opacity = S.gokyuzu.isik * 0.6;
      far.visible = S.gokyuzu.isik > 0.1 && o.dusus <= 0;
      far.position.set(o.x, o.y, o.z); far.rotation.y = o.a;

      // Rota şeridi ve taksinin üstündeki ok
      let hx2 = null;
      seritCiz();
      if (o.rota) { rotaNokta(5, kn); hx2 = [kn.x, kn.z]; if (Math.hypot(kn.x - o.x, kn.z - o.z) < 1.5) hx2 = [o.yolcu.hedef.x, o.yolcu.hedef.z]; } else { let en = Infinity; bekleyen.forEach((m) => { if (!m.yer) return; const u = Math.hypot(m.yer.x - o.x, m.yer.z - o.z); if (u < en) { en = u; hx2 = [m.yer.x, m.yer.z]; o.enYakin = m; } }); if (en === Infinity) o.enYakin = null; }
      ok.visible = false; // yön, üstteki göstergeden okunur
      if (hx2) { const a = Math.atan2(-(hx2[1] - o.z), hx2[0] - o.x); ok.position.set(o.x, o.y + 0.82 + Math.sin(gt * 5) * 0.03, o.z); ok.rotation.y += aciFark(a - ok.rotation.y) * yumusa(9, dt); }
      if (hedefIsaret.visible) { hedefIsaret.rotation.y = gt; yapiOku.rotation.y = gt * 1.6; yapiOku.position.y = o.yolcu ? o.yolcu.hedef.tepe + 1 + Math.sin(gt * 3) * 0.2 : yapiOku.position.y; }

      if (!o.bitti) kameraGuncelle(dt); else { // son ekran: yükselip çatıların üstünden taksinin çevresinde döner
        kam.a += dt * 0.25; const k = yumusa(2, dt); kam.yuk += (9.5 - kam.yuk) * k; kam.uzak += (6.5 - kam.uzak) * k;
        kamera.position.set(o.x - Math.cos(kam.a) * kam.uzak, o.y + kam.yuk, o.z + Math.sin(kam.a) * kam.uzak); kamera.lookAt(o.x, o.y + 1.2, o.z);
      }
      ses.surus({ hiz: kis(Math.abs(o.il || 0) / HIZ, 0, 1.5), devir: o.bitti ? 850 : o.devir, gaz: !o.bitti && !o.vitesBekle && !!(basili.gaz || basili.nitro), kayma: o.bitti ? 0 : o.kayma || 0, nitro: o.nitroda && !o.bitti, yolda: o.yolda !== false });
      if (o.bitti) return;
      arayuz(hamDt, hiz);
      if (o.sure <= 0) {
        o.sure = 0;
        // Yolcu varsa ve durak burnunun dibindeyse birkaç saniye göz yumulur
        if (o.yolcu && Math.hypot(o.yolcu.hedef.x - o.x, o.yolcu.hedef.z - o.z) < 5 && bitisSay < 3) { bitisSay += hamDt; return; }
        bitis();
      } else bitisSay = 0;
    }
    let haritaBekle = 0, gecildi = false;
    const rakip = meydan; // meydan okuyan arkadaşın skoru, yoksa 0
    oge.fark.hidden = !rakip;
    const vitesB = q('.tVites b'), vitesC = q('.tVites u');
    // Vardiya ilerledikçe akşam olur: üç dakikada gün batımı, altıncıda gece. Oyun bitince eski saat geri gelir
    const modDugme = (m) => document.querySelector('#modlar [data-mod=' + m + ']'), eskiMod = (document.querySelector('#modlar .secili') || { dataset: { mod: 'gunduz' } }).dataset.mod;
    let saatAdim = 0;
    // Kullanılmayan hareketi sürerken hatırlatır; oyuncu bir kez yapınca susar
    let ipucuBekle = 9, ipucuSay = 0;
    function ipucuVer(dt) {
      if (o.nitroda) o.nitroAtti = true;
      if (o.drift) o.driftAtti = true;
      ipucuBekle -= dt;
      if (ipucuBekle > 0 || ipucuSay > 4 || (o.il || 0) < 2) return;
      const n = !o.nitroAtti && o.nitro > 0.35, r = o.nitroAtti && !o.driftAtti;
      if (!n && !r) return;
      ipucuBekle = 22; ipucuSay++;
      soyle('Durak', n ? (DOKUNMA ? 'Nitron dolu: şimşek düğmesine basılı tut!' : 'Nitron dolu: Shift tuşuna basılı tut!') : DOKUNMA ? 'Virajda lastik izine bas: drift nitroyu doldurur.' : 'Virajda Boşluk tuşuna bas: drift nitroyu doldurur.', 'var(--kiremit)', 3);
    }
    function gunAkisi() {
      if (eskiMod !== 'gunduz' || o.bitti) return;
      const a = o.gecen > 360 ? 2 : o.gecen > 180 ? 1 : 0;
      if (a === saatAdim) return;
      saatAdim = a;
      modDugme(a === 2 ? 'gece' : 'gunbatimi').click();
      pop(a === 2 ? 'Gece vardiyası başladı' : 'Gün batıyor, farlar yandı', 'mistik');
    }
    function arayuz(dt, hiz) {
      const sn = Math.ceil(o.sure);
      yaz(oge.sureB, String(sn));
      oge.sure.classList.toggle('az', sn <= 10);
      if (sn <= 10 && sn !== sonTik && sn > 0) { sonTik = sn; ses.tik(); } else if (sn > 10) sonTik = 0;
      yaz(oge.para, lira(o.para));
      yaz(oge.yolcu, o.yolcu ? 'Taksimetre ' + lira(taksimetre(o.yolcu)) : o.teslim + ' yolcu');
      if (rakip) {
        const kalan = rakip - Math.round(o.para);
        yaz(oge.fark, kalan >= 0 ? 'Geçmene ' + lira(kalan + 1) : 'Öndesin: ' + lira(-kalan));
        if (kalan < 0 && !gecildi) { gecildi = true; oge.fark.classList.add('onde'); buyuk('Arkadaşını geçtin!', 'odul', 2.2); ses.teslim(); }
      }
      yaz(vitesB, (o.il || 0) < -0.2 ? 'G' : String(o.vites));
      vitesC.style.transform = 'scaleX(' + kis(o.devir / 6000, 0, 1).toFixed(2) + ')';
      vitesC.style.background = o.hasar > 0.55 ? '#ff7a55' : '';
      yaz(oge.km, String(Math.round(hiz * KMS)));
      nitroAd.classList.toggle('dolu', o.nitro > 0.35);
      oge.nitro.style.transform = 'scaleX(' + o.nitro.toFixed(3) + ')';
      yaz(oge.kombo, '×' + carpan());
      oge.komboK.classList.toggle('var', o.kombo > 0);
      oge.komboC.style.transform = 'scaleX(' + kis(o.komboSure / 5.5, 0, 1).toFixed(3) + ')';
      const h = o.yolcu ? o.yolcu.hedef : o.enYakin && o.enYakin.yer;
      if (h) {
        const u = o.yolcu && o.rota ? (() => { let t = 0; for (let i = o.rotaNo; i < o.rota.length - 1; i++) t += Math.hypot(D[o.rota[i]].x - D[o.rota[i + 1]].x, D[o.rota[i]].z - D[o.rota[i + 1]].z); return t; })() : Math.hypot(h.x - o.x, h.z - o.z), m = u * METRE;
        yaz(oge.hedefAd, o.yolcu ? h.ad : 'Müşteri al · ' + YOL_AD[o.enYakin.sinif]);
        yaz(oge.hedefAlt, (m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(m / 50) * 50) + ' m') + (o.yolcu ? '' : ' · ' + h.ad));
        oge.hedefOk.style.transform = 'rotate(' + (-aciFark(ok.rotation.y - kam.a)).toFixed(2) + 'rad)';
      }
      oge.hedef.hidden = !h;
      if (sozSure > 0) { sozSure -= dt; if (sozSure <= 0) oge.balon.hidden = true; }
      if (buyukSure > 0) { buyukSure -= dt; if (buyukSure <= 0) oge.buyuk.textContent = ''; }
      [...oge.pop.children].forEach((p) => { p.omur -= dt; if (p.omur <= 0) p.remove(); });
      haritaBekle -= dt;
      if (haritaBekle <= 0) { haritaBekle = 0.05; haritaCiz(); }
    }
    function bitis() {
      o.bitti = true;
      aralik.value.w = 0;
      ses.bitti();
      if (etkin) mistikBitir();
      el.remove();
      tuslar.hidden = true;
      Object.keys(basili).forEach((k) => { basili[k] = false; });
      const para = Math.round(o.para), eski = rekor.oku('taksi'), dk = Math.floor(o.gecen / 60), sn = Math.round(o.gecen % 60);
      const skor = skorEkle(para);
      if (para > eski) rekor.yaz('taksi', para);
      if (o.teslim > rekor.oku('taksi-teslim')) rekor.yaz('taksi-teslim', o.teslim);
      kutu.hidden = false;
      const satir = [
        lira(para) + ' kazandın. ' + (para > eski ? 'Yeni rekor!' + (eski ? ' Önceki: ' + lira(eski) + '.' : '') : 'Rekorun: ' + lira(eski) + '.'),
        o.teslim + ' yolcu, en iyi kombo ×' + o.enKombo + ', çarpılan araç ' + o.carpilan + '.',
        'Direksiyonda ' + (dk ? dk + ' dakika ' : '') + sn + ' saniye. En çok yolcu: ' + rekor.oku('taksi-teslim') + '.'
      ];
      if (rakip) satir.unshift(para > rakip ? 'Kazandın! Arkadaşını ' + lira(para - rakip) + ' farkla geçtin.' : para === rakip ? 'Berabere! Arkadaşın da ' + lira(rakip) + ' yapmıştı.' : 'Kaybettin. Arkadaşın ' + lira(rakip) + ' yapmıştı, ' + lira(rakip - para) + ' eksik kaldı.');
      if (para > rakip) { meydan = 0; meydanIlce = ''; }
      sonEkrani('Taksimetre durdu', satir, taksi);
      if (rakip) kutu.querySelector('p').className = 'tSonuc ' + (para > rakip ? 'dogru' : para < rakip ? 'yanlis' : '');
      skorCiz(para, skor, rakip);
      S.kareler.push(kare); // arkada taksinin çevresinde yavaşça döner
    }

    temizleyici(() => {
      kusak++;
      ses.kapat();
      dinleyiciler.forEach((f) => f());
      el.remove();
      S.zamanOlcegi = 1;
      delete S.taksi;
      if (saatAdim) modDugme(eskiMod).click();
      hikayeMat.dispose();
      const i = S.tasitlar.engeller.indexOf(engel);
      if (i >= 0) S.tasitlar.engeller.splice(i, 1);
      S.tasitlar.trafikYogunluk(1);
      aralik.value.w = 0;
      kamera.near = eskiKamera.near; kamera.fov = eskiKamera.fov;
      kamera.updateProjectionMatrix();
      // Paylaşılan geometriler (işaret, lezzet kopyaları, filo araçları) saklanır
      const ortak = new Set([G.isaretGeo]);
      lezzet.forEach((l) => l.g.clear());
      if (takip.g) takip.g.clear();
      eklenen.forEach((n) => n.traverse((m) => { if (m.geometry && !ortak.has(m.geometry)) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); }));
      eklenen.forEach((n) => sahne.remove(n));
      [golgeler, far, rotaSerit, izler, ok, P.nesne].forEach((n) => n.material.dispose());
      boyalar.forEach((m) => m.dispose());
      mistik.mat.dispose(); mistik.isaretMat.dispose();
      kamerayiBirak(o.x, o.z);
    });
    for (let i = 0; i < DUBA / 5; i++) dubaKur(i);
    for (let i = 0; i < 5; i++) musteriKoy(bekleyen[i]);
    kameraGuncelle(0.016, true);
    buyuk('Müşteri bul, yetiştir!', 'yon', 2.4);
    soyle('Durak', 'Işıklı halkada dur, müşteri binsin.' + (DOKUNMA ? ' Göz düğmesi kamerayı değiştirir.' : ' C ile kamera, H ile korna.'), 'var(--kiremit)', 3);
    S.kareler.push(kare);
    o.kare = kare;
    if (!kartGoruldu) {
      kartGoruldu = true;
      duraklat(true);
      q('.tDurak b').textContent = 'Nasıl oynanır?';  q('.tDurak span').textContent = 'Müşteriyi al, süre bitmeden yetiştir. Süre sen başlayınca işler.'; q('.tDurak button').textContent = 'Başla';
      // Kalkış ilçesi: süre işlemeden önce değiştirilebilir, taksi oraya taşınır
      const e = document.createElement('label'), sc = document.createElement('select');
      e.className = 'tKalkis';
      ekleOge(e, 'span', '', 'Nereden başlayalım?');
      IZ.ILCELER.filter(kalkisVar).forEach((i) => { ekleOge(sc, 'option', '', i).value = i; });
      sc.value = kalkisVar(ilceOku()) ? ilceOku() : 'Konak';
      sc.disabled = !!meydanIlce; // meydan okumada kalkış yeri arkadaşınkiyle aynıdır
      sc.addEventListener('change', () => {
        depoYaz(DEPO.ilce, sc.value);
        const i = kalkisNoktasi(sc.value);
        Object.assign(o, { x: D[i].x, z: D[i].z, y: Math.max(YER, A.kot(D[i].x, D[i].z)), vx: 0, vz: 0, a: yonunu(i), eskiA: undefined });
        bekleyen.forEach((b) => { b.yer = null; b.g.visible = false; });
        bekleyen.slice(0, 5).forEach((b) => musteriKoy(b));
        o.enYakin = null;
        arac.position.set(o.x, o.y, o.z); arac.rotation.set(0, o.a, 0);
        kameraGuncelle(0.016, true);
      });
      e.append(sc);
      q('.tDurak dl').before(e);
      // Rekoru olan, oynamadan da arkadaşına meydan okuyabilir
      const enIyi = rekor.oku('taksi');
      if (enIyi > 0 && !rakip) {
        const m = document.createElement('button');
        m.type = 'button'; m.className = 'tMeydan';
        ekleOge(m, 'span', '', 'Rekorunla meydan oku: ' + lira(enIyi));
        m.addEventListener('click', (ev) => { ev.stopPropagation(); meydanOku(m, enIyi); });
        q('.tDurak dl').after(m);
      }
    }
    // Sınama kapısı: içerik tek tek tetiklenebilsin
    o.dene = { mistik: mistikBasla, lezzet: lezzetEtki, bindir, indir, musteri: musteriKoy, bekleyen, hikayeSec, kameraDegis, gorev: (g) => { if (gorev) gorevBitir(false); gorevSira = [g]; gorevBasla(); return gorev; }, gorevIlerle, takip, durum: () => ({ etkin: etkin && etkin.id, gorev: gorev && gorev.g.id, miknatis, tul: !oge.tul.hidden }) };
  }

  IZ.oyun.taksi = taksi;
  window.addEventListener('hashchange', davetBak);
  (function bekle() { if (document.body.classList.contains('hazir')) davetBak(); else setTimeout(bekle, 150); })();
})();
