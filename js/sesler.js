// Haritanın sesi: fonda İzmir ezgileri, kameranın yerine göre deniz, martı, kuş ve şehir; menü ve düğme sesleri.
// Tarayıcılar ilk dokunuştan önce ses çaldırmaz; bağlam ilk dokunuşta kurulur. Kayıtlar js/sesverisi.js'ten ilk dokunuşta yüklenir.
(function () {
  const IZ = window.IZ, S = IZ.sahne, Baglam = window.AudioContext || window.webkitAudioContext;
  const oku = (ad, ilk) => { try { const d = localStorage.getItem('izmir-ses-' + ad); return d === null ? ilk : Number(d); } catch (e) { return ilk; } };
  const yaz = (ad, d) => { try { localStorage.setItem('izmir-ses-' + ad, String(d)); } catch (e) { /* saklama kapalı */ } };
  // Kullanıcının düzeyleri 0..1; acik bütün sesi açıp kapatır
  // Ses kapalı başlar; ziyaretçi ses düğmesinden ya da açılış filmindeki "Sesi aç"tan açar, seçimi sonraki gelişte hatırlanır. Kayıtlar ancak açılınca iner
  const ayar = { acik: oku('acik', 0), muzik: oku('muzik', 0.5), ortam: oku('ortam', 0.6), menu: oku('menu', 0.6) };
  let b = null, ana, kanal = {}, tampon = {}, hazirSoz = null;

  function kur() {
    if (b || !Baglam) return b;
    try { b = new Baglam(); } catch (e) { return null; }
    ana = b.createGain();
    ana.gain.value = ayar.acik ? 1 : 0;
    const sinir = b.createDynamicsCompressor(); // üst üste binen sesler patlamasın
    sinir.threshold.value = -10; sinir.ratio.value = 8;
    ana.connect(sinir); sinir.connect(b.destination);
    ['muzik', 'ortam', 'menu', 'oyun'].forEach((k) => { const g = b.createGain(); g.gain.value = k === 'oyun' ? 1 : ayar[k]; g.connect(ana); kanal[k] = g; });
    return b;
  }
  // Kayıtları bir kez yükler ve çözer
  function hazir() {
    if (hazirSoz) return hazirSoz;
    if (!kur()) return Promise.resolve(false);
    hazirSoz = new Promise((tamam, olmadi) => {
      if (IZ.SES_VERI) return tamam();
      const s = document.createElement('script');
      s.src = 'js/sesverisi.js?s=' + (IZ.SURUM || ''); s.onload = tamam; s.onerror = olmadi;
      document.head.appendChild(s);
    }).then(() => Promise.all(Object.entries(IZ.SES_VERI).map(([ad, v]) => new Promise((tamam) => {
      const ikili = atob(v), d = new Uint8Array(ikili.length);
      for (let i = 0; i < d.length; i++) d[i] = ikili.charCodeAt(i);
      b.decodeAudioData(d.buffer, (t) => { tampon[ad] = t; tamam(); }, () => tamam());
    })))).then(() => { delete IZ.SES_VERI; yagmurKur(); dongule(); return true; }, () => { hazirSoz = null; return false; });
    return hazirSoz;
  }
  // Yağmur sesi kayıt değildir: süzülmüş gürültü, indirme gerektirmez
  function yagmurKur() {
    const n = b.sampleRate * 5, t = b.createBuffer(1, n, b.sampleRate), d = t.getChannelData(0);
    let a = 0, c = 0, damla = 0;
    for (let i = 0; i < n; i++) { const g = Math.random() * 2 - 1; a += (g - a) * 0.35; c += (a - c) * 0.02; if (Math.random() < 0.0012) damla = Math.random(); damla *= 0.985; d[i] = (a - c) * 0.32 + g * damla * 0.22; }
    tampon.yagmur = t;
  }
  // Döngü seslerinde baş ve son birbirine karıştırılır: ek yeri duyulmaz
  function dongule() {
    ['yagmur', 'marti', 'kus', 'deniz', 'sehir', 'cirpit', 'motor', 'rolanti', 'lastik'].forEach((ad) => {
      const t = tampon[ad];
      if (!t) return;
      const kenar = Math.floor(t.sampleRate * 0.06), k = Math.floor(t.sampleRate * (t.duration > 4.5 ? 0.7 : 0.3)), n = t.length - 2 * kenar - k, y = b.createBuffer(1, n, t.sampleRate), g = t.getChannelData(0), c = y.getChannelData(0);
      for (let i = 0; i < n; i++) { const a = i / k; c[i] = i < k ? g[kenar + i] * Math.sqrt(a) + g[kenar + n + i] * Math.sqrt(1 - a) : g[kenar + i]; }
      tampon[ad] = y;
    });
  }
  // o: { guc, hiz, yer: -1..1, dongu, kanal, gecikme }
  function cal(ad, o) {
    o = o || {};
    if (!b || !tampon[ad]) return null;
    const k = b.createBufferSource(), g = b.createGain(), p = b.createStereoPanner ? b.createStereoPanner() : null;
    k.buffer = tampon[ad]; k.loop = !!o.dongu; k.playbackRate.value = o.hiz || 1;
    g.gain.value = o.guc === undefined ? 1 : o.guc;
    k.connect(g);
    if (p) { p.pan.value = Math.max(-1, Math.min(1, o.yer || 0)); g.connect(p); p.connect(kanal[o.kanal || 'oyun']); } else g.connect(kanal[o.kanal || 'oyun']);
    k.start(b.currentTime + (o.gecikme || 0), o.dongu ? Math.random() * k.buffer.duration : 0);
    k.onended = () => { g.disconnect(); if (p) p.disconnect(); };
    return { kaynak: k, guc: g.gain, hiz: k.playbackRate, yer: p && p.pan, dur() { try { k.stop(); } catch (e) { /* durmuş */ } } };
  }

  // ---------- Tel sesi: menü ve düğme tınıları ----------
  const frekans = (n) => 440 * Math.pow(2, (n - 69) / 12), telBellek = new Map();
  // Tel sesi (Karplus-Strong): bir kez hesaplanır, saklanır
  function tel(n, sonum) {
    const ad = n + '/' + sonum;
    if (telBellek.has(ad)) return telBellek.get(ad);
    const o = b.sampleRate, L = Math.floor(o * 1.9), t = b.createBuffer(1, L, o), d = t.getChannelData(0), donem = o / frekans(n) - 0.5, N = Math.floor(donem), kesir = donem - N, h = new Float32Array(N + 1);
    let s = 0;
    for (let i = 0; i <= N; i++) { s += ((Math.random() * 2 - 1) - s) * 0.62; h[i] = s; }
    let i0 = 0, onceki = 0;
    for (let i = 0; i < L; i++) { const j = (i0 + 1) % (N + 1), v = h[i0] * kesir + h[j] * (1 - kesir); d[i] = h[i0]; h[i0] = (v * 0.5 + onceki * 0.5) * sonum; onceki = v; i0 = j; }
    let en = 0; for (let i = 0; i < L; i++) en = Math.max(en, Math.abs(d[i]));
    for (let i = 0; i < L; i++) d[i] *= Math.min(1, (L - i) / (o * 0.2)) / en;
    telBellek.set(ad, t);
    return t;
  }
  // ---------- Müzik: anonim İzmir ezgilerinin bu harita için yapılmış icraları (ses/muzik/, araclar/muzik.py) ----------
  // Yalnız çalan parça iner. guc: parçalar arası ses düzeyi eşitliği.
  const PARCALAR = [
    { id: 'izmir-marsi', ad: 'İzmir Marşı', guc: 0.4 }, { id: 'izmirin-kavaklari', ad: 'İzmir\'in Kavakları', guc: 0.56 }, { id: 'kordon-zeybegi', ad: 'Kordon Zeybeği', guc: 0.4 },
    { id: 'hos-gelisler-ola', ad: 'Hoş Gelişler Ola', guc: 0.41 }, { id: 'harmandali', ad: 'Harmandalı', guc: 0.57 }
  ];
  let secim = 'hepsi', sira = 0, calar = null, parcaGuc = null, ara = 0, hataSayisi = 0;
  try { secim = localStorage.getItem('izmir-parca') || 'hepsi'; } catch (e) { /* saklama kapalı */ }
  if (!PARCALAR.some((p) => p.id === secim)) secim = 'hepsi';
  const calan = () => PARCALAR.find((p) => p.id === secim) || PARCALAR[sira % PARCALAR.length];
  const duzeyMuzik = () => ayar.muzik * (kisik ? 0.22 : S && S.taksi ? 0.62 : 1);
  function calarKur() {
    if (calar) return;
    calar = new Audio();
    calar.preload = 'none';
    // Dosyadan açılan kopyada (file://) tarayıcı sesi bağlama vermez; orada düzey doğrudan ayarlanır
    if (location.protocol !== 'file:') { parcaGuc = b.createGain(); b.createMediaElementSource(calar).connect(parcaGuc); parcaGuc.connect(kanal.muzik); }
    calar.addEventListener('ended', () => { sira++; hataSayisi = 0; clearTimeout(ara); ara = setTimeout(parcaCal, 3500); });
    calar.addEventListener('error', () => { if (++hataSayisi < PARCALAR.length) { sira++; clearTimeout(ara); ara = setTimeout(parcaCal, 4000); } });
  }
  const calmali = () => !!(b && uyanik && ayar.acik && ayar.muzik && !document.hidden);
  function parcaCal() {
    if (!calmali()) return;
    const p = calan(), yol = 'ses/muzik/' + p.id + '.mp3?s=' + (IZ.SURUM || '');
    calarKur();
    if (calar.dataset.id !== p.id) { calar.dataset.id = p.id; calar.src = yol; }
    if (parcaGuc) parcaGuc.gain.value = p.guc; else calar.volume = Math.min(1, duzeyMuzik() * p.guc);
    calar.play().catch(() => { /* ilk dokunuş bekleniyor */ });
  }
  function muzikBasla() { if (!calar || (calar.paused && !calar.ended)) parcaCal(); else if (!parcaGuc) calar.volume = Math.min(1, duzeyMuzik() * calan().guc); }
  function muzikDur() { clearTimeout(ara); if (calar) calar.pause(); }
  function parcaSec(id) {
    secim = id; hataSayisi = 0;
    try { localStorage.setItem('izmir-parca', id); } catch (e) { /* saklama kapalı */ }
    clearTimeout(ara);
    if (id !== 'hepsi' && !ayar.muzik) ayarla('muzik', 0.5);
    parcaCal(); ciz();
  }

  // ---------- Ortam: kameranın baktığı yere ve yüksekliğine göre ----------
  let katman = null, sayac = 0, olay = 6;
  const hedefGuc = {};
  function ortamKur() {
    if (katman || !tampon.deniz) return;
    katman = {};
    [['deniz', -0.2], ['marti', 0.25], ['kus', -0.3], ['sehir', 0], ['cirpit', 0.2], ['yagmur', 0]].forEach(([ad, yer]) => { katman[ad] = cal(ad, { guc: 0, dongu: true, kanal: 'ortam', yer }); });
  }
  function ortamBak() {
    if (!katman || !S) return;
    const o = S.taksi, h = S.controls.target, x = o ? o.x : h.x, z = o ? o.z : h.z, uz = o ? 6 : S.camera.position.distanceTo(h);
    // Çevredeki sekiz noktanın kaçı deniz?
    let su = 0;
    for (let i = 0; i < 8; i++) { const a = i * 0.785, r = i % 2 ? 5 : 11; if (S.araziKodu(x + Math.cos(a) * r, -(z + Math.sin(a) * r)) === 0) su++; }
    su /= 8;
    const yakin = Math.max(0.12, Math.min(1, 1.25 - uz / 170)), gece = S.gokyuzu ? S.gokyuzu.isik : 0, kara = 1 - su, merkez = Math.hypot(x, z) < 90 ? 1 : 0.25;
    hedefGuc.deniz = Math.min(1, su * 1.6) * yakin * 0.85;
    hedefGuc.marti = Math.min(1, su * 1.7) * yakin * (1 - gece * 0.85) * 0.5;
    hedefGuc.kus = kara * yakin * (1 - gece) * 0.42;
    hedefGuc.sehir = kara * merkez * yakin * (1 - gece * 0.35) * (o ? 0.75 : 0.5);
    const yagmur = S.gokyuzu ? S.gokyuzu.yagmur || 0 : 0;
    hedefGuc.yagmur = yagmur * (0.35 + 0.25 * yakin);
    hedefGuc.cirpit = kara * yakin * gece * 0.4 * (1 - Math.min(1, yagmur * 2)); // yağmurda ağustos böceği ötmez
    hedefGuc.kus *= 1 - 0.7 * yagmur;
    const t = b.currentTime;
    Object.keys(hedefGuc).forEach((k) => { if (katman[k]) katman[k].guc.setTargetAtTime(hedefGuc[k], t, 0.6); });
    // Ara sıra uzaktan vapur düdüğü, tramvay çanı
    olay -= 0.25;
    if (olay <= 0) { olay = 24 + Math.random() * 30; if (su > 0.2 && Math.random() < 0.6) cal('vapur', { guc: 0.16 * yakin, yer: Math.random() - 0.5, kanal: 'ortam' }); else if (merkez === 1 && kara > 0.4) cal('tramvay', { guc: 0.14 * yakin, yer: Math.random() - 0.5, kanal: 'ortam' }); }
  }

  // ---------- Menü ve düğme sesleri: kısa, yumuşak tel tınıları ----------
  const MENU = { ac: [[69, 0], [76, 0.055], [81, 0.11]], kapat: [[76, 0], [69, 0.06]], tik: [[81, 0]], sec: [[72, 0], [76, 0.05]], dogru: [[69, 0], [73, 0.08], [76, 0.16], [81, 0.24]], yanlis: [[57, 0], [56, 0.12]], rozet: [[69, 0], [72, 0.07], [76, 0.14], [81, 0.21], [84, 0.3]] };
  let sonTik = 0;
  function tikla(ad) {
    if (!b || b.state !== 'running' || !ayar.acik || !MENU[ad]) return;
    const t = b.currentTime;
    if (ad === 'tik' && t - sonTik < 0.09) return;
    sonTik = t;
    MENU[ad].forEach(([n, g]) => { const k = b.createBufferSource(), c = b.createGain(); k.buffer = tel(n, 0.985); c.gain.value = ad === 'tik' ? 0.16 : 0.24; k.connect(c); c.connect(kanal.menu); k.start(t + g + 0.005); });
  }
  // Paneller açılıp kapandıkça kendiliğinden ses verir
  const paneller = ['kart', 'oyun', 'defter', 'kesfet', 'hakkinda', 'gunluk', 'kaliteMenu', 'sesMenu'].map((id) => document.getElementById(id)).filter(Boolean);
  const gizli = new Map(paneller.map((p) => [p, p.hidden]));
  const goz = new MutationObserver((l) => new Set(l.map((m) => m.target)).forEach((p) => { if (gizli.get(p) === p.hidden) return; gizli.set(p, p.hidden); if (!S.oyunAktif || p.id === 'oyun') tikla(p.hidden ? 'kapat' : 'ac'); }));
  paneller.forEach((p) => goz.observe(p, { attributes: true, attributeFilter: ['hidden'] }));
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('button, a, [role=button], summary') && !S.taksi) tikla('tik'); }, true);

  // ---------- Açma, kapama, kısma ----------
  let kisik = false, uyanik = false, sus = !!(IZ.film && IZ.film.suruyor); // açılış filmi kendi müziğiyle oynar
  function duzey() {
    if (!b) return;
    const t = b.currentTime;
    ana.gain.setTargetAtTime(ayar.acik && !sus ? 1 : 0, t, 0.05);
    kanal.muzik.gain.setTargetAtTime(duzeyMuzik(), t, 0.25);
    kanal.ortam.gain.setTargetAtTime(ayar.ortam * (kisik ? 0.35 : 1), t, 0.25);
    kanal.menu.gain.setTargetAtTime(ayar.menu, t, 0.05);
    if (ayar.muzik && ayar.acik && !sus) muzikBasla(); else muzikDur();
  }
  function uyandir() {
    if (!kur()) return;
    if (b.state === 'suspended' && !document.hidden) b.resume().catch(() => {});
    if (uyanik || !ayar.acik) return;
    uyanik = true;
    duzey();
    hazir().then((v) => { if (v) { ortamKur(); ortamBak(); } });
  }
  ['pointerup', 'keydown', 'touchend'].forEach((n) => window.addEventListener(n, uyandir, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!b) return; if (document.hidden) { muzikDur(); b.suspend().catch(() => {}); } else if (uyanik) { b.resume().catch(() => {}); duzey(); } });
  setInterval(() => { if (b && b.state === 'running' && ayar.acik) ortamBak(); }, 250);

  function ayarla(ad, d) {
    ayar[ad] = d; yaz(ad, d);
    if (ad === 'acik' && d) uyandir();
    duzey(); ciz();
  }

  // ---------- Üst çubuktaki ses düğmesi ve menüsü ----------
  const dugme = document.getElementById('sesDugme'), menu = document.getElementById('sesMenu'), parcaKutu = document.getElementById('sesParca');
  function ciz() {
    if (!dugme) return;
    const ad = document.createElement('span'); ad.textContent = 'Ses';
    dugme.replaceChildren(IZ.ikon(ayar.acik ? 'ses' : 'sessiz'), ad);
    dugme.title = ayar.acik ? 'Ses ve müzik' : 'Ses kapalı. Açmak için dokunun';
    dugme.setAttribute('aria-label', dugme.title);
    dugme.classList.toggle('sessiz', !ayar.acik);
    const a = menu.querySelector('[data-ses=acik]');
    a.textContent = ayar.acik ? 'Bütün sesi kapat' : 'Sesi aç';
    parcaKutu.value = secim; parcaKutu.disabled = !ayar.acik;
    menu.querySelectorAll('input').forEach((i) => { i.value = ayar[i.dataset.ses] * 100; i.disabled = !ayar.acik; });
  }
  if (dugme) {
    PARCALAR.forEach((p) => { const o = document.createElement('option'); o.value = p.id; o.textContent = p.ad; parcaKutu.append(o); });
    parcaKutu.addEventListener('change', () => parcaSec(parcaKutu.value));
    // Ses kapalıyken düğme tek dokunuşta açar, menü de ayar için açılır
    dugme.addEventListener('click', () => {
      const ac = !ayar.acik && menu.hidden;
      if (ac) { ayarla('acik', 1); if (IZ.kesfet && IZ.kesfet.olay) IZ.kesfet.olay('ses-ac'); }
      menu.hidden = ac ? false : !menu.hidden;
      dugme.setAttribute('aria-expanded', String(!menu.hidden));
    });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { menu.hidden = true; dugme.setAttribute('aria-expanded', 'false'); dugme.focus({ preventScroll: true }); e.stopImmediatePropagation(); } }, true);
    menu.querySelector('[data-ses=acik]').addEventListener('click', () => ayarla('acik', ayar.acik ? 0 : 1));
    menu.querySelectorAll('input').forEach((i) => i.addEventListener('input', () => ayarla(i.dataset.ses, i.value / 100)));
    document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && !dugme.contains(e.target)) { menu.hidden = true; dugme.setAttribute('aria-expanded', 'false'); } });
    ciz();
  }

  IZ.ses = {
    ayar, ayarla, uyandir, hazir, cal, tikla,
    kis(d) { kisik = d; duzey(); },
    sustur(d) { sus = d; duzey(); },
    yenile: duzey,
    get baglam() { return kur(); }, get cikis() { return kanal.oyun; }, get hazirMi() { return !!tampon.motor; },
    parcaSec, get parca() { return calar ? { id: calar.dataset.id, an: calar.currentTime, caliyor: !calar.paused } : null; }
  };
})();
