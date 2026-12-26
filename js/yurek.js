// "İzmir'in Yüreği": haritanın içinde sekiz sahnelik sinematik kamera yolculuğu. Biçimleri css/stil.css sonundadır.
// Keşfet panelindeki düğme (js/etkinlik.js), #yurek bağlantısı ve ilk gelişteki kısa davet buradan açılır.
(function () {
  const THREE = window.THREE, IZ = window.IZ, S = IZ.sahne, O = IZ.oyun && IZ.oyun.ortak;
  if (!S || !O || !IZ.kesfet) return;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), el = IZ.kesfet.el;
  const sakin = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DAVET = 'izmir-yurek-davet';

  // Kamera k0'dan k1'e, bakışı h0'dan h1'e süzülür (x doğu, y yukarı, z güney). sure: saniye.
  // Dar ekranda bakış "dikey" noktasına döner, kamera "uzak" kadar geri çekilir ki konu kadraja sığsın.
  // kes: önceki sahneden uçarak değil kısa kararmayla gelinir. gizle: yalnız bu sahnede görünmeyen yapılar (anıtın önünü kesen oteller).
  // Tarihler: Atatürk Ansiklopedisi (9 Eylül 1922, İktisat Kongresi), Kültür Portalı (anıt, 1932), İZFAŞ (Kültürpark, 1936),
  // Ege Üniversitesi (1955), İzmir Büyükşehir Belediyesi (Elhamra'da opera, 1982).
  const SAHNELER = [
    { yer: 'Kordon', sure: 11, mod: 'gunbatimi', k0: V(46, 11, -68), k1: V(34, 7.5, -61), h0: V(-10, 0, -40), h1: V(-10, 1, -34),
      soz: ['Bu şehirde gün, denize bakarak biter.', 'Kordon\'da yan yana oturur, güneşi birlikte uğurlarız.'] },
    { yer: 'Körfez vapuru', sure: 11, mod: 'gunbatimi', vapur: true,
      soz: ['Vapur kalkar, martılar peşine takılır.', 'Gevreğin yarısı bizim, yarısı onların.'] },
    { yer: 'Kemeraltı', sure: 11, mod: 'gunbatimi', k0: V(21.7, 9.5, 18.6), k1: V(22.4, 8.8, 16.8), h0: V(23.4, 0.6, 6), h1: V(23.8, 0.6, 4), sofra: true,
      soz: ['Kumru sıcak, boyoz çıtır, kahve köpüklü.', 'Kemeraltı\'na müşteri girer, tanıdık çıkarsın.'] },
    { yer: 'Cumhuriyet Meydanı', sure: 13, kes: true, mod: 'gunbatimi', gizle: ['movenpick-izmir', 'key-hotel', 'izmir-marriott'], k0: V(9.6, 1.5, -16), k1: V(11, 1.7, -17.6), h0: V(17.2, 4.9, -30.2), h1: V(17.8, 5, -29.9), dikey: V(19.4, 4.6, -29.6), uzak: 1.05,
      soz: ['9 Eylül 1922\'de özgürlük bu kıyıya ulaştı.', 'Atatürk, atının üstünde hâlâ denizi gösterir. Önünden her geçişte içimizden bir teşekkür geçer.'] },
    { yer: 'Kültürpark', sure: 13, kes: true, mod: 'gunbatimi', k0: V(37, 15, -40), k1: V(40, 16, -42), h0: V(50.5, 6.6, -27), h1: V(50.5, 6.6, -27),
      soz: ['Yangın yerine park kurduk, kapısını dünyaya açtık.', 'İzmir\'de aklı, bilimi ve sahneyi baş tacı ettik.'],
      yillar: [['1923', 'İktisat Kongresi'], ['1936', 'Kültürpark'], ['1955', 'Ege Üniversitesi'], ['1982', 'Elhamra\'da opera']] },
    { yer: 'Kordon akşamı', sure: 11, kes: true, mod: 'gece', k0: V(18, 5.4, -36.6), k1: V(16.6, 4.4, -34.6), h0: V(12.4, -0.4, -28.8), h1: V(12, -0.4, -28.4),
      soz: ['Akşam olunca sokak, hepimizin salonu olur.', 'Kıyıda sohbet, meydanda şenlik, sahnede oyun. Yabancı oturan, ahbap kalkar.'] },
    { yer: 'Kadifekale', sure: 11, mod: 'gece', k0: V(37, 21, 24), k1: V(32, 18.6, 19.4), h0: V(-6, -1, -13), h1: V(-8, -1, -16.5),
      soz: ['Kadifekale\'den bakınca körfez bir avuç ışık.', 'O ışıklardan biri mutlaka senin için yanıyor.'] },
    { yer: 'Körfez', sure: 9, mod: 'gece', k0: V(-46, 24, 6), k1: V(-58, 30, 10), h0: V(6, 3, -20), h1: V(8, 3, -22), son: true,
      soz: ['Sen de İzmirliysen…', 'Doğuştan ya da gönülden, yolun hep bu körfeze çıkar.'] }
  ];
  // Çimdekiler yollar değişince yer değiştirebilir (js/izmirli.js); kamera onların kara tarafından, denize doğru bakar
  const cim = ((S.izmirli && S.izmirli.ogeler) || []).find((o) => o.id === 'cim');
  if (cim && cim.yon !== undefined) {
    const s = SAHNELER.find((o) => o.yer === 'Kordon akşamı'), dx = Math.sin(cim.yon), dz = Math.cos(cim.yon);
    const yer = (geri, yan, h) => V(cim.nokta.x - dx * geri - dz * yan, h, cim.nokta.z - dz * geri + dx * yan);
    s.k0 = yer(4.6, 4.4, 3.6); s.k1 = yer(3.4, 3.2, 2.7); s.h0 = yer(-1.2, -0.6, 0.2); s.h1 = yer(-0.8, -0.3, 0.3);
  }
  const GECIS = 3.6, YAZI1 = 1.5, YAZI2 = 4;
  const ikon = (ad) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    s.setAttribute('class', 'ikon'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + ad);
    s.append(u);
    return s;
  };
  function dugme(sinif, ad, ikonAdi, yazi, is) {
    const b = el('button', sinif);
    b.type = 'button';
    if (ikonAdi) b.append(ikon(ikonAdi));
    if (yazi) b.append(el('span', '', yazi));
    if (ad) { b.setAttribute('aria-label', ad); b.title = ad; }
    b.addEventListener('click', is);
    return b;
  }

  // ---------- Ortam sesi: dalga ve martı (varsayılan kapalı, istenince üretilir) ----------
  function ortamSesi() {
    const Baglam = window.AudioContext || window.webkitAudioContext;
    if (!Baglam) return null;
    const b = new Baglam(), ana = b.createGain(), n = b.sampleRate * 4, tampon = b.createBuffer(1, n, b.sampleRate), d = tampon.getChannelData(0);
    ana.gain.value = 0;
    ana.connect(b.destination);
    let kahve = 0;
    for (let i = 0; i < n; i++) { kahve = (kahve + (Math.random() * 2 - 1) * 0.03) / 1.02; d[i] = kahve * 3.2; }
    for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); } // ek yeri duyulmasın
    // Kabarıp çekilen üç dalga katmanı: birbirine denk gelmeyen dönemler
    [[420, 0.5, 0.11], [1100, 0.22, 0.083], [2600, 0.07, 0.14]].forEach(([frekans, guc, donem], i) => {
      const k = b.createBufferSource(), f = b.createBiquadFilter(), g = b.createGain(), lfo = b.createOscillator(), derin = b.createGain();
      k.buffer = tampon; k.loop = true; k.loopEnd = (n - 4000) / b.sampleRate;
      f.type = 'lowpass'; f.frequency.value = frekans;
      g.gain.value = guc; lfo.frequency.value = donem; derin.gain.value = guc * 0.75;
      lfo.connect(derin); derin.connect(g.gain);
      k.connect(f); f.connect(g); g.connect(ana);
      k.start(0, i); lfo.start();
    });
    function marti() {
      let t = b.currentTime + 0.05;
      const adet = 2 + Math.floor(Math.random() * 3), ton = 1150 + Math.random() * 350, yer = b.createStereoPanner ? b.createStereoPanner() : b.createGain();
      if (yer.pan) yer.pan.value = Math.random() * 1.6 - 0.8;
      yer.connect(ana);
      for (let i = 0; i < adet; i++) {
        const o = b.createOscillator(), f = b.createBiquadFilter(), g = b.createGain(), s = 0.24 + Math.random() * 0.16;
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(ton * 0.8, t);
        o.frequency.linearRampToValueAtTime(ton * 1.15, t + s * 0.25);
        o.frequency.exponentialRampToValueAtTime(ton * 0.62, t + s);
        f.type = 'bandpass'; f.frequency.value = ton * 1.9; f.Q.value = 2.2;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.05, t + s * 0.2);
        g.gain.exponentialRampToValueAtTime(0.0001, t + s);
        o.connect(f); f.connect(g); g.connect(yer);
        o.start(t); o.stop(t + s + 0.02);
        t += s + 0.05 + Math.random() * 0.12;
      }
    }
    let bekle = 2.5;
    return {
      ayarla(acik) { b.resume(); ana.gain.setTargetAtTime(acik ? 0.5 : 0, b.currentTime, 0.35); },
      guncelle(dt, acik) { bekle -= dt; if (bekle <= 0) { bekle = 5 + Math.random() * 6; if (acik) marti(); } },
      kapat() { ana.gain.setTargetAtTime(0, b.currentTime, 0.12); setTimeout(() => b.close(), 600); }
    };
  }

  // ---------- Kemeraltı sofrası: kameranın önünden geçen küçük masa ----------
  function sofraKur() {
    const g = new THREE.Group(), koy = IZ.koy, duz = { doku: 'duz', saf: true, puruz: 0.35 };
    const ekle = (n, x, y, z, ry, olcek) => { n.rotation.y = ry || 0; n.scale.setScalar(olcek || 1); g.add(koy(n, x, y, z)); };
    const tabak = (r) => IZ.torna([[0, 0], [r * 0.6, 0], [r, 0.035], [r, 0.05], [r * 0.6, 0.02], [0, 0.02]], 28, '#f6f1e4', duz);
    g.add(IZ.torna([[0, -0.07], [1.02, -0.07], [1.05, -0.035], [1.02, 0], [0, 0]], 48, '#efe9dc', { doku: 'mermer', puruz: 0.3 }));
    g.add(koy(IZ.silindir(0.05, 0.05, 1.6, 12, '#2b2b2d', { doku: 'metal' }), 0, -1.67, 0));
    ekle(tabak(0.36), -0.42, 0, 0.3); ekle(IZ.izmirli.model('kumru'), -0.42, 0.03, 0.3, 0.5, 1.15);
    ekle(tabak(0.33), 0.36, 0, 0.42);
    [[0.24, 0.44], [0.47, 0.5], [0.36, 0.27]].forEach(([x, z], i) => ekle(IZ.izmirli.model('boyoz'), x, 0.03, z, i * 1.3, 0.62));
    const gevrek = IZ.izmirli.model('gevrek');
    gevrek.rotation.x = -Math.PI / 2;
    const yatik = new THREE.Group(); yatik.add(koy(gevrek, 0, 0.05, 0.27));
    ekle(yatik, -0.02, 0, -0.22, 0.4, 1.4);
    // Köpüklü Türk kahvesi
    ekle(tabak(0.17), 0.6, 0, -0.2);
    ekle(IZ.torna([[0, 0], [0.055, 0], [0.075, 0.03], [0.085, 0.13], [0.078, 0.13], [0.07, 0.105], [0, 0.105]], 22, '#fbf8f0', duz), 0.6, 0.02, -0.2);
    g.add(koy(IZ.silindir(0.073, 0.073, 0.006, 22, '#6b3c20', { doku: 'duz', saf: true, puruz: 0.6 }), 0.6, 0.122, -0.2));
    const kulp = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.011, 8, 16), IZ.mat('#fbf8f0', duz));
    g.add(koy(kulp, 0.71, 0.09, -0.2));
    g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; } });
    return g;
  }

  let y = null; // süren yolculuk

  function baslat() {
    if (y) return;
    if (IZ.gunluk) IZ.gunluk.kapat();
    IZ.defter.kapa();
    IZ.kesfet.kapa();
    document.getElementById('hakkinda').hidden = true;
    davetKapat();
    const kamera = S.camera, h = S.controls.target;
    const onceki = { konum: kamera.position.clone(), hedef: h.clone(), fov: kamera.fov, near: kamera.near, odak: document.activeElement };
    O.hazirla('yurek'); // başka oyun açıksa kapatır, kart ve turu bitirir
    S.kameraSerbest = true;
    S.controls.enabled = false;

    // ---------- Ekran ----------
    const kok = el('div', '');
    kok.id = 'yurek';
    kok.className = 'karart'; // perde arkasında başlar
    kok.setAttribute('role', 'dialog');
    kok.setAttribute('aria-modal', 'true');
    kok.setAttribute('aria-label', 'İzmir\'in Yüreği yolculuğu');
    const perde = el('div', 'yPerde'), ust = el('div', 'yBant yUst'), alt = el('div', 'yBant yAlt'), yazi = el('div', 'yYazi'), yer = el('p', 'yYer');
    yazi.setAttribute('aria-live', 'polite');
    ust.append(yer, dugme('yAtla', '', 'kapat', 'Atla', bitir));
    const noktalar = el('div', 'yNoktalar'), duraklat = dugme('', 'Duraklat', 'duraklat', '', () => dur(!y.dur)), sesDugme = dugme('', 'Dalga ve martı sesini aç', 'sessiz', '', sesDegis);
    const cizgiler = SAHNELER.map((s, i) => { const b = dugme('yNokta', (i + 1) + '. sahne: ' + s.yer, '', '', () => atla(i)); b.append(el('i')); noktalar.append(b); return b; });
    const geri = dugme('', 'Önceki sahne', 'geri', '', () => komsuya(-1)), ileri = dugme('', 'Sonraki sahne', 'ileri', '', () => komsuya(1)), kumanda = el('div', 'yKumanda');
    kumanda.append(geri, duraklat, ileri, sesDugme);
    alt.append(noktalar, kumanda);
    kok.append(el('div', 'yGolge'), perde, ust, yazi, alt);
    document.body.append(kok);

    const sofra = sofraKur();
    sofra.visible = false;
    S.scene.add(sofra);

    y = { i: -1, t: 0, dur: false, acik: false, ses: null, bas: { k: onceki.konum.clone(), h: onceki.hedef.clone(), vk: V(0, 0, 0), vh: V(0, 0, 0) } };
    const anKonum = onceki.konum.clone(), anHedef = onceki.hedef.clone(), sonKonum = anKonum.clone(), sonHedef = anHedef.clone();
    const hizK = V(0, 0, 0), hizH = V(0, 0, 0), pk = V(0, 0, 0), ph = V(0, 0, 0), g1 = V(0, 0, 0);

    // Vapurun ardındaki martıların noktası, vapuru da izletir
    const marti = S.izmirli.ogeler.find((o) => o.id === 'marti'), vapurYeri = marti.nokta.clone(), vapurYon = V(-0.3, 0, -1).normalize();
    function poz(s, t) {
      const dik = window.innerWidth < window.innerHeight;
      if (s.vapur) {
        // Yandan, su hizasına yakın; körfez tarafında kalır
        const acilma = (dik ? 15 : 11.5) - t * 0.22;
        pk.copy(vapurYeri).add(g1.set(-acilma, 2.2 + t * 0.08, 3.5 - t * 0.5));
        ph.copy(vapurYeri).addScaledVector(vapurYon, dik ? 3.2 : 2.6).setY(1.3);
        return;
      }
      const k = t / s.sure;
      pk.lerpVectors(s.k0, s.k1, k);
      ph.lerpVectors(s.h0, s.h1, k);
      if (dik && s.dikey) { ph.copy(s.dikey); pk.sub(ph).multiplyScalar(s.uzak).add(ph); }
    }
    let saklanan = []; // sahne boyunca gizlenen yapılar
    function gizle(adlar) {
      saklanan.forEach((q) => { q.grup.visible = true; });
      saklanan = S.yerler.filter((q) => (adlar || []).includes(q.veri.id) && q.grup.visible);
      saklanan.forEach((q) => { q.grup.visible = false; });
      S.renderer.shadowMap.needsUpdate = true;
    }
    function yazdir(ne) {
      yazi.append(ne);
      requestAnimationFrame(() => requestAnimationFrame(() => ne.classList.add('gor')));
    }
    // kesik: uçuş yok, kamera doğrudan sahnenin yolunda başlar
    function sahneAc(i, kesik) {
      const s = SAHNELER[i];
      y.i = i; y.t = kesik ? 0.8 : 0; y.evre = 0; y.durdu = false;
      y.bas = { k: anKonum.clone(), h: anHedef.clone(), vk: hizK.clone(), vh: hizH.clone() };
      y.kesik = kesik;
      yazi.textContent = '';
      yazi.className = 'yYazi' + (s.son ? ' ySon' : '');
      kok.classList.toggle('son', !!s.son);
      yer.textContent = s.yer;
      S.modKur(s.mod);
      gizle(s.gizle);
      if (kesik) S.gokyuzu.guncelle(2, 0); // ışık perde arkasında yerine otursun
      cizgiler.forEach((b, j) => { b.firstChild.style.transform = 'scaleX(' + (j < i ? 1 : 0) + ')'; if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      geri.disabled = i === 0;
      ileri.disabled = !!s.son;
      sofra.visible = !!s.sofra;
      if (s.sofra) {
        // Masa, yolun ortasındaki kameranın önünde ve sağ altında durur
        const orta = s.k0.clone().lerp(s.k1, 0.5), bak = s.h0.clone().lerp(s.h1, 0.5).sub(orta).normalize(), sag = g1.crossVectors(bak, V(0, 1, 0)).normalize(), dik = window.innerWidth < window.innerHeight;
        sofra.position.copy(orta).addScaledVector(bak, dik ? 3.7 : 3.3).addScaledVector(sag, dik ? 0.2 : 1.2);
        sofra.position.y -= dik ? 0.5 : 0.62;
        sofra.rotation.y = Math.atan2(-bak.x, -bak.z);
      }
      if (i > 0) IZ.kesfet.olay('yurek-sahne', { sahne: i + 1 });
    }
    const kesikAc = (i) => { y.bekleyen = undefined; sahneAc(i, true); requestAnimationFrame(() => requestAnimationFrame(() => kok.classList.remove('karart'))); };
    // Elle atlama: kısa kararmayla doğrudan yeni kadraja. Kararırken yeniden basılırsa hedef ilerler.
    function atla(i) {
      if (i < 0 || i >= SAHNELER.length) return;
      if (y.bekleyen === undefined) { kok.classList.add('karart'); y.zaman = setTimeout(() => kesikAc(y.bekleyen), 240); }
      y.bekleyen = i;
    }
    const komsuya = (yon) => atla((y.bekleyen === undefined ? y.i : y.bekleyen) + yon);
    // Kendi akışında sahneler arası süzülür; azaltılmış harekette ve anıtın üstünden geçmemek için bazı sahnelerde kararır
    const ilerle = () => (sakin.matches || SAHNELER[y.i + 1].kes ? atla(y.i + 1) : sahneAc(y.i + 1));
    function dur(d) {
      y.dur = d;
      duraklat.replaceChildren(ikon(d ? 'oynat' : 'duraklat'));
      duraklat.title = d ? 'Sürdür' : 'Duraklat';
      duraklat.setAttribute('aria-label', duraklat.title);
    }
    function sesDegis() {
      y.acik = !y.acik;
      if (y.acik && !y.ses) y.ses = ortamSesi();
      if (y.ses) y.ses.ayarla(y.acik);
      sesDugme.replaceChildren(ikon(y.acik ? 'ses' : 'sessiz'));
      sesDugme.title = y.acik ? 'Sesi kapat' : 'Dalga ve martı sesini aç';
      sesDugme.setAttribute('aria-label', sesDugme.title);
    }
    function sonSecenekler() {
      const is = el('div', 'ySecenek');
      is.append(
        dugme('ana', '', '', 'Zamanda yolculuk', () => { bitir(); IZ.zaman.baslat(0); }),
        dugme('', '', '', 'Taksiye bin', () => { bitir(); IZ.oyun.taksi(); }),
        dugme('', '', '', 'Haritayı gez', bitir)
      );
      yazdir(is);
      IZ.kesfet.olay('yurek-bitti');
    }

    function kare(dt) {
      if (marti.nokta.y > -10) {
        g1.copy(marti.nokta).sub(vapurYeri).setY(0);
        if (g1.lengthSq() > 25) vapurYeri.copy(marti.nokta); // ilk konum ya da hat başı
        else { if (g1.length() > dt * 0.8) vapurYon.lerp(g1.normalize(), Math.min(1, dt)).normalize(); vapurYeri.lerp(marti.nokta, 1 - Math.exp(-dt * 5)); }
      }
      const s = SAHNELER[y.i];
      if (!s) return;
      if (!y.dur && y.bekleyen === undefined) y.t += dt;
      if (y.ses) y.ses.guncelle(dt, y.acik);
      const t = Math.min(y.t, s.sure);
      if (sakin.matches) {
        // Azaltılmış hareket: kamera sahnenin orta noktasında durur
        if (!y.durdu) { poz(s, s.sure * 0.5); anKonum.copy(pk); anHedef.copy(ph); y.durdu = true; }
      } else {
        poz(s, t);
        const k = y.kesik ? 1 : Math.min(1, y.t / GECIS), w = k * k * k * (k * (k * 6 - 15) + 10), kac = Math.min(y.t, GECIS), b = y.bas;
        // Önceki sahnenin hızıyla sürer, yenisine karışır; araya mesafeye göre bir yay girer
        const yay = Math.min(24, pk.distanceTo(b.k) * 0.24) * Math.pow(Math.sin(Math.PI * Math.sqrt(w)), 2);
        anKonum.copy(b.k).addScaledVector(b.vk, kac).lerp(pk, w);
        anKonum.y += yay;
        anHedef.copy(b.h).addScaledVector(b.vh, kac).lerp(ph, w);
        if (y.kesik && y.t < 1) { hizK.set(0, 0, 0); hizH.set(0, 0, 0); }
        else if (!y.dur && dt > 0) { hizK.copy(anKonum).sub(sonKonum).divideScalar(dt).clampLength(0, 6); hizH.copy(anHedef).sub(sonHedef).divideScalar(dt).clampLength(0, 6); }
        sonKonum.copy(anKonum); sonHedef.copy(anHedef);
      }
      const en = window.innerWidth, boy = window.innerHeight, dik = en < boy;
      kamera.fov = dik ? 54 : 40;
      kamera.position.copy(anKonum);
      kamera.lookAt(anHedef);
      h.copy(anHedef);
      kamera.setViewOffset(en, boy, 0, boy * (dik ? 0.1 : 0.05), en, boy); // yazıya yer kalsın diye görüntü yukarı kayar

      cizgiler[y.i].firstChild.style.transform = 'scaleX(' + Math.min(1, y.t / s.sure) + ')';
      if (y.evre === 0 && y.t > YAZI1) { y.evre = 1; yazdir(el(s.son ? 'h2' : 'p', 'yBir', s.soz[0])); }
      if (y.evre === 1 && y.t > YAZI2 - (s.son ? 1 : 0)) {
        y.evre = 2;
        yazdir(el('p', 'yIki', s.soz[1]));
        if (s.yillar) { const ul = el('ul', 'yYillar'); s.yillar.forEach(([yil, ne]) => { const li = el('li'); li.append(el('b', '', yil), el('span', '', ne)); ul.append(li); }); yazdir(ul); }
        if (s.son) sonSecenekler();
      }
      if (y.t >= s.sure && !s.son && y.bekleyen === undefined) ilerle();
    }

    function tus(e) {
      const is = { Escape: bitir, ArrowRight: () => komsuya(1), ArrowLeft: () => komsuya(-1) }[e.key];
      if (is) { is(); e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (e.key === ' ' && !(e.target.closest && e.target.closest('button'))) { dur(!y.dur); e.preventDefault(); }
      if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ') e.stopImmediatePropagation(); // harita kısayolları karışmasın
    }
    window.addEventListener('keydown', tus, true);

    // Oyun bitirici: "Atla", Escape, son seçenekler ya da araya giren başka bir oyun buradan geçer
    O.temizleyici(() => {
      clearTimeout(y.zaman);
      if (y.ses) y.ses.kapat();
      y = null;
      window.removeEventListener('keydown', tus, true);
      kok.remove();
      S.scene.remove(sofra);
      sofra.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      document.body.classList.remove('yurek');
      gizle();
      S.modKur();
      kamera.clearViewOffset();
      kamera.fov = onceki.fov;
      kamera.updateProjectionMatrix();
      kamera.position.copy(onceki.konum);
      h.copy(onceki.hedef);
      S.kameraSerbest = false;
      S.controls.enabled = true;
      S.controls.update();
      if (location.hash === '#yurek') history.replaceState(null, '', location.pathname + location.search);
      const odak = onceki.odak && onceki.odak.offsetParent ? onceki.odak : document.getElementById('kesfetDugme');
      odak.focus({ preventScroll: true });
    });

    S.kareler.push(kare);
    IZ.kesfet.olay('yurek-basladi');
    kesikAc(0);
    duraklat.focus({ preventScroll: true });
    // Sınama kapısı: sahnenin istenen anına atlar
    IZ.yurek.dene = (i, t, ek) => { Object.assign(SAHNELER[i], ek); sahneAc(i, true); y.t = t; dur(true); };
  }
  function bitir() { if (y) O.bitir(); }

  // ---------- İlk gelişte davet ----------
  let davet = null;
  function davetKapat() { if (davet) { davet.remove(); davet = null; } }
  function davetEt(kez) {
    kez = kez || 0;
    if (IZ.kesfet.oku('localStorage', DAVET) || (!kez && location.hash.length > 1) || S.oyunAktif || y) return;
    // İlk gelişte ekranda tek çağrı kalsın: davet, ilk yer kartı açılıp kapandıktan sonra çıkar
    if (S.ilkKartBekliyor() || document.querySelector('#kart:not([hidden]), #kesfet:not([hidden]), dialog[open], #topluluk.acik')) { if (kez < 90) setTimeout(() => davetEt(kez + 1), 4000); return; }
    IZ.kesfet.yaz('localStorage', DAVET, '1');
    davet = el('aside', 'panel yDavet');
    davet.setAttribute('aria-label', 'Yolculuk daveti');
    const git = dugme('yDavetGit', '', 'oynat', 'İzmir\'in yüreğine yolculuk', baslat);
    git.append(el('small', '', '90 saniye'));
    davet.append(git, dugme('', 'Daveti kapat', 'kapat', '', davetKapat));
    document.body.append(davet);
    setTimeout(davetKapat, 30000);
  }

  IZ.yurek = { baslat, bitir };
  const adrestenAc = () => { if (location.hash === '#yurek') baslat(); };
  window.addEventListener('hashchange', adrestenAc);
  (function bekle() {
    if (!document.body.classList.contains('hazir')) { setTimeout(bekle, 150); return; }
    adrestenAc();
    setTimeout(() => davetEt(0), 5200); // açılış süzülüşü bitsin
  })();
})();
