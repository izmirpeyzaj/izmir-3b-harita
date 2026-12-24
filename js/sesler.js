// Haritanın sesi: fonda İzmir Marşı'nın ezgisi, kameranın yerine göre deniz, martı, kuş ve şehir; menü ve düğme sesleri.
// Tarayıcılar ilk dokunuştan önce ses çaldırmaz; bağlam ilk dokunuşta kurulur. Kayıtlar js/sesverisi.js'ten ilk dokunuşta yüklenir.
(function () {
  const IZ = window.IZ, S = IZ.sahne, Baglam = window.AudioContext || window.webkitAudioContext;
  const oku = (ad, ilk) => { try { const d = localStorage.getItem('izmir-ses-' + ad); return d === null ? ilk : Number(d); } catch (e) { return ilk; } };
  const yaz = (ad, d) => { try { localStorage.setItem('izmir-ses-' + ad, String(d)); } catch (e) { /* saklama kapalı */ } };
  // Kullanıcının düzeyleri 0..1; acik bütün sesi açıp kapatır
  const ayar = { acik: oku('acik', 1), muzik: oku('muzik', 0.5), ortam: oku('ortam', 0.6), menu: oku('menu', 0.6) };
  let b = null, ana, kanal = {}, tampon = {}, yanki, hazirSoz = null;

  function kur() {
    if (b || !Baglam) return b;
    try { b = new Baglam(); } catch (e) { return null; }
    ana = b.createGain();
    ana.gain.value = ayar.acik ? 1 : 0;
    const sinir = b.createDynamicsCompressor(); // üst üste binen sesler patlamasın
    sinir.threshold.value = -10; sinir.ratio.value = 8;
    ana.connect(sinir); sinir.connect(b.destination);
    ['muzik', 'ortam', 'menu', 'oyun'].forEach((k) => { const g = b.createGain(); g.gain.value = k === 'oyun' ? 1 : ayar[k]; g.connect(ana); kanal[k] = g; });
    // Salon yankısı: sönümlenen gürültüden
    const n = b.sampleRate * 2.2, r = b.createBuffer(2, n, b.sampleRate);
    for (let k = 0; k < 2; k++) { const d = r.getChannelData(k); let s = 0; for (let i = 0; i < n; i++) { s += ((Math.random() * 2 - 1) - s) * 0.45; d[i] = s * Math.pow(1 - i / n, 2.8); } }
    yanki = b.createConvolver(); yanki.buffer = r;
    const yk = b.createGain(); yk.gain.value = 0.32; yanki.connect(yk); yk.connect(kanal.muzik);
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
    })))).then(() => { delete IZ.SES_VERI; dongule(); return true; }, () => { hazirSoz = null; return false; });
    return hazirSoz;
  }
  // Döngü seslerinde baş ve son birbirine karıştırılır: ek yeri duyulmaz
  function dongule() {
    ['marti', 'kus', 'deniz', 'sehir', 'cirpit', 'motor', 'rolanti', 'lastik'].forEach((ad) => {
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

  // ---------- Müzik: "İzmir'in dağlarında çiçekler açar" ezgisi (anonim), kendi düzenlememiz ----------
  // Notalar MIDI numarası, süre sekizlik. la minör; dize başına on altı sekizlik.
  const _ = 0;
  const GIRIS = [[64, 2], [69, 2], [67, 1], [65, 1], [64, 1], [62, 1], [64, 1], [62, 1], [60, 1], [59, 1], [57, 4]];
  const DIZE1 = [[57, 2], [64, 1], [64, 1], [64, 1], [64, 1], [64, 1], [64, 1], [65, 1], [64, 1], [62, 1], [65, 1], [64, 4]];
  const DIZE1B = [[64, 2]].concat(DIZE1.slice(1));
  const DIZE2 = [[64, 2], [69, 2], [67, 1], [65, 1], [64, 1], [62, 1], [64, 1], [62, 1], [60, 1], [59, 1], [60, 4]];
  const DIZE3 = [[60, 2], [64, 2], [62, 1], [60, 1], [59, 1], [57, 1], [60, 1], [59, 1], [57, 1], [56, 1], [57, 4]];
  const AKOR = { Am: [45, 57, 60, 64], Dm: [38, 57, 62, 65], C: [48, 55, 60, 64], F: [41, 57, 60, 65], G: [43, 55, 59, 62], E: [40, 56, 59, 64] };
  const ESLIK = { g: ['Am', 'F', 'E', 'Am'], a: ['Am', 'Am', 'Dm', 'Am'], b: ['Am', 'Dm', 'G', 'C'], c: ['Am', 'G', 'E', 'Am'] };
  // Bölümler: ezgi, eşlik, çalgı, doku (0 yalın, 1 bas ve vurma, 2 bütün takım)
  const SIRA = [
    [GIRIS, 'g', 'kanun', 0], [DIZE1, 'a', 'kanun', 0], [DIZE1B, 'a', 'kanun', 0], [DIZE2, 'b', 'klarnet', 1], [DIZE3, 'c', 'klarnet', 1], [DIZE2, 'b', 'klarnet', 1], [DIZE3, 'c', 'kanun', 1],
    [GIRIS, 'g', 'kanun', 1], [DIZE1, 'a', 'klarnet', 1], [DIZE1B, 'a', 'klarnet', 1], [DIZE2, 'b', 'yayli', 2], [DIZE3, 'c', 'yayli', 2], [DIZE2, 'b', 'yayli', 2], [DIZE3, 'c', 'klarnet', 2],
    [[[_, 16]], 'a', 'kanun', 0], [[[_, 16]], 'c', 'kanun', 0]
  ];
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
  let mzk = null; // çalan müzik: { cikis, zaman, sira }
  function baglan(g, yankiPay) { g.connect(mzk.cikis); if (yankiPay) { const y = b.createGain(); y.gain.value = yankiPay; g.connect(y); y.connect(mzk.yankiGiris); } }
  function vurTel(n, t, guc, sonum, yer) {
    const k = b.createBufferSource(), g = b.createGain(); k.buffer = tel(n, sonum || 0.996); g.gain.value = guc; k.connect(g);
    if (yer && b.createStereoPanner) { const p = b.createStereoPanner(); p.pan.value = yer; g.connect(p); baglan(p, 0.5); } else baglan(g, 0.5);
    k.start(t);
  }
  function uzun(n, t, sure, guc, tur) { // klarnet ve yaylı: süzülmüş osilatörler, hafif titreşim
    const g = b.createGain(), f = b.createBiquadFilter(), lfo = b.createOscillator(), derin = b.createGain(), son = t + sure;
    f.type = 'lowpass'; f.frequency.setValueAtTime(tur === 'klarnet' ? 900 : 700, t); f.frequency.linearRampToValueAtTime(tur === 'klarnet' ? 2100 : 2400, t + 0.09); f.Q.value = 0.8;
    lfo.frequency.value = 5.2; derin.gain.setValueAtTime(0, t); derin.gain.linearRampToValueAtTime(frekans(n) * 0.006, t + Math.min(0.35, sure)); lfo.connect(derin);
    (tur === 'klarnet' ? [['square', 0, 0.5], ['triangle', 0, 0.5]] : [['sawtooth', -7, 0.33], ['sawtooth', 6, 0.33], ['sawtooth', 1200, 0.1]]).forEach(([dalga, akort, pay]) => {
      const o = b.createOscillator(), p = b.createGain(); o.type = dalga; o.frequency.value = frekans(n); o.detune.value = akort; p.gain.value = pay; derin.connect(o.frequency); o.connect(p); p.connect(f); o.start(t); o.stop(son + 0.25);
    });
    lfo.start(t); lfo.stop(son + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(guc, t + (tur === 'klarnet' ? 0.035 : 0.09)); g.gain.setValueAtTime(guc * 0.9, Math.max(t + 0.1, son - 0.05)); g.gain.linearRampToValueAtTime(0.0001, son + 0.18);
    f.connect(g); baglan(g, 0.6);
  }
  function vurma(t, guc, tiz) { // def ve asma davul
    if (tiz) { const k = b.createBufferSource(), f = b.createBiquadFilter(), g = b.createGain(); k.buffer = yanki.buffer; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 0.9; g.gain.setValueAtTime(guc, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); k.connect(f); f.connect(g); baglan(g, 0.2); k.start(t, 0, 0.12); return; }
    const o = b.createOscillator(), g = b.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.16); g.gain.setValueAtTime(guc, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34); o.connect(g); baglan(g, 0.25); o.start(t); o.stop(t + 0.36);
  }
  // Bir dizeyi (on altı sekizlik) verilen andan başlayarak yazar; süresini döndürür
  function dizeCal([ezgi, eslik, calgi, doku], t0, S8) {
    let t = t0;
    ezgi.forEach(([n, s]) => {
      if (n) {
        if (calgi === 'kanun') { vurTel(n + 12, t, 0.3, 0.9965, 0.15); vurTel(n, t + 0.012, 0.2, 0.997, 0.15); if (s >= 4) for (let i = 1; i < s * 2 - 1; i++) vurTel(n + 12, t + i * S8 / 2, 0.13, 0.994, 0.15); } else uzun(n + (calgi === 'yayli' ? 12 : 0), t, s * S8 * 0.96, calgi === 'yayli' ? 0.085 : 0.12, calgi);
        if (doku === 2) vurTel(n + 12, t, 0.13, 0.996, 0.3);
      }
      t += s * S8;
    });
    ESLIK[eslik].forEach((a, i) => {
      const n = AKOR[a], o = t0 + i * 4 * S8;
      for (let k = 0; k < 4; k++) { // ud: bas ve kırık akor
        if (doku || k === 0) { if (k % 2 === 0) vurTel(k ? n[0] + 7 : n[0], o + k * S8, 0.3, 0.9955, -0.12); }
        vurTel(n[1 + (k % 3)], o + k * S8, k % 2 ? 0.13 : 0.09, 0.993, -0.32);
        if (k % 2 && doku) vurTel(n[3], o + k * S8 + 0.018, 0.1, 0.992, -0.32);
      }
      if (doku) { vurma(o, 0.26); vurma(o + 2 * S8, 0.13); [1, 3].forEach((k) => vurma(o + k * S8, 0.05, true)); if (doku === 2) vurma(o + 3.5 * S8, 0.035, true); }
      if (doku === 2) [n[1], n[2], n[3]].forEach((m) => uzun(m, o, 4 * S8, 0.018, 'yayli'));
    });
    return t0 + 16 * S8;
  }
  function muzikBasla() {
    if (!b || mzk || !ayar.muzik) return;
    mzk = { cikis: b.createGain(), yankiGiris: b.createGain(), zaman: b.currentTime + 0.4, sira: 0 };
    mzk.cikis.connect(kanal.muzik); mzk.yankiGiris.connect(yanki);
    mzk.saat = setInterval(muzikYaz, 700); muzikYaz();
  }
  function muzikYaz() {
    if (!mzk || b.state !== 'running') return;
    if (mzk.zaman < b.currentTime) mzk.zaman = b.currentTime + 0.1; // arka plandan dönüş
    while (mzk.zaman < b.currentTime + 2.2) { mzk.zaman = dizeCal(SIRA[mzk.sira++ % SIRA.length], mzk.zaman, 0.285); }
  }
  function muzikDur() {
    if (!mzk) return;
    const m = mzk; mzk = null; clearInterval(m.saat);
    m.cikis.gain.setTargetAtTime(0, b.currentTime, 0.15); m.yankiGiris.gain.setTargetAtTime(0, b.currentTime, 0.15);
    setTimeout(() => { m.cikis.disconnect(); m.yankiGiris.disconnect(); }, 1500);
  }

  // ---------- Ortam: kameranın baktığı yere ve yüksekliğine göre ----------
  let katman = null, sayac = 0, olay = 6;
  const hedefGuc = {};
  function ortamKur() {
    if (katman || !tampon.deniz) return;
    katman = {};
    [['deniz', -0.2], ['marti', 0.25], ['kus', -0.3], ['sehir', 0], ['cirpit', 0.2]].forEach(([ad, yer]) => { katman[ad] = cal(ad, { guc: 0, dongu: true, kanal: 'ortam', yer }); });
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
    hedefGuc.cirpit = kara * yakin * gece * 0.4;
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
  let kisik = false, uyanik = false;
  function duzey() {
    if (!b) return;
    const t = b.currentTime;
    ana.gain.setTargetAtTime(ayar.acik ? 1 : 0, t, 0.05);
    kanal.muzik.gain.setTargetAtTime(ayar.muzik * (kisik ? 0.22 : S && S.taksi ? 0.62 : 1), t, 0.25);
    kanal.ortam.gain.setTargetAtTime(ayar.ortam * (kisik ? 0.35 : 1), t, 0.25);
    kanal.menu.gain.setTargetAtTime(ayar.menu, t, 0.05);
    if (ayar.muzik && ayar.acik) muzikBasla(); else muzikDur();
  }
  function uyandir() {
    if (!kur()) return;
    if (b.state === 'suspended' && !document.hidden) b.resume().then(() => { if (mzk) muzikYaz(); }, () => {});
    if (uyanik || !ayar.acik) return;
    uyanik = true;
    duzey();
    hazir().then((v) => { if (v) { ortamKur(); ortamBak(); } });
  }
  ['pointerup', 'keydown', 'touchend'].forEach((n) => window.addEventListener(n, uyandir, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!b) return; if (document.hidden) b.suspend().catch(() => {}); else if (uyanik) b.resume().catch(() => {}); });
  setInterval(() => { if (b && b.state === 'running' && ayar.acik) ortamBak(); }, 250);

  function ayarla(ad, d) {
    ayar[ad] = d; yaz(ad, d);
    if (ad === 'acik' && d) uyandir();
    duzey(); ciz();
  }

  // ---------- Üst çubuktaki ses düğmesi ve menüsü ----------
  const dugme = document.getElementById('sesDugme'), menu = document.getElementById('sesMenu');
  function ciz() {
    if (!dugme) return;
    dugme.replaceChildren(IZ.ikon(ayar.acik ? 'ses' : 'sessiz'));
    const a = menu.querySelector('[data-ses=acik]');
    a.textContent = ayar.acik ? 'Bütün sesi kapat' : 'Sesi aç';
    menu.querySelectorAll('input').forEach((i) => { i.value = ayar[i.dataset.ses] * 100; i.disabled = !ayar.acik; });
  }
  if (dugme) {
    dugme.addEventListener('click', () => { menu.hidden = !menu.hidden; dugme.setAttribute('aria-expanded', String(!menu.hidden)); });
    menu.querySelector('[data-ses=acik]').addEventListener('click', () => ayarla('acik', ayar.acik ? 0 : 1));
    menu.querySelectorAll('input').forEach((i) => i.addEventListener('input', () => ayarla(i.dataset.ses, i.value / 100)));
    document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !menu.contains(e.target) && !dugme.contains(e.target)) { menu.hidden = true; dugme.setAttribute('aria-expanded', 'false'); } });
    ciz();
  }

  IZ.ses = {
    ayar, ayarla, uyandir, hazir, cal, tikla,
    kis(d) { kisik = d; duzey(); },
    yenile: duzey,
    get baglam() { return kur(); }, get cikis() { return kanal.oyun; }, get hazirMi() { return !!tampon.motor; },
    // Sınama: müziği çevrimdışı çizer (araçlar ve ölçüm için)
    async dene(sn) { const eski = [b, ana, kanal, yanki, mzk]; telBellek.clear(); const c = new OfflineAudioContext(2, 44100 * sn, 44100), g = c.createGain(); g.connect(c.destination); b = c; kanal = { muzik: g }; yanki = c.createConvolver(); const r = c.createBuffer(2, 44100 * 2, 44100); for (let k = 0; k < 2; k++) { const d = r.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3) * 0.6; } yanki.buffer = r; const yk = c.createGain(); yk.gain.value = 0.32; yanki.connect(yk); yk.connect(g); mzk = { cikis: c.createGain(), yankiGiris: c.createGain() }; mzk.cikis.connect(g); mzk.yankiGiris.connect(yanki); let t = 0.1, i = 0; while (t < sn) t = dizeCal(SIRA[i++ % SIRA.length], t, 0.285); const s = c.startRendering(); [b, ana, kanal, yanki, mzk] = eski; telBellek.clear(); return s; }
  };
})();
