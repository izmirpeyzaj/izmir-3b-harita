// Gezdiklerim (eski adıyla keşif defteri): bilgi kartı açılan her yer buraya işlenir; yer, ilçe, gece, oyun, bilmece ve rota rozetleri kazanılır.
// Ekrandaki adı "Gezdiklerim"dir; "Defter" denince hatıra defteri anlaşıldığı için değişti. Hatıra defteri js/hatira.js'tedir.
// Kayıt tarayıcıda saklanır; saklama kapalıysa defter yalnızca bu oturum için tutulur.
(function () {
  const IZ = window.IZ, S = IZ.sahne;
  if (!S) return;
  const $ = (id) => document.getElementById(id);
  const yerler = S.yerler.map((y) => y.veri);
  const TOPLAM = yerler.length;

  const nesneOku = (ad) => { try { return JSON.parse(localStorage.getItem(ad) || '{}') || {}; } catch (e) { return {}; } };
  const nesneYaz = (ad, n) => { try { localStorage.setItem(ad, JSON.stringify(n)); } catch (e) { /* saklama kapalı */ } };
  let kayit = nesneOku('izmir-defter');
  // Rozetler: { kazanilan: { kimlik: zaman }, gece: { yer: 1 } }
  const vitrin = Object.assign({ kazanilan: {}, gece: {} }, nesneOku('izmir-rozetler'));
  const sakla = () => { nesneYaz('izmir-defter', kayit); nesneYaz('izmir-rozetler', vitrin); };
  const gezildi = (id) => !!kayit[id];
  const sayi = () => yerler.filter((v) => kayit[v.id]).length;
  const ilceDurumu = (ilce) => {
    const l = yerler.filter((v) => v.ilce === ilce);
    return { hepsi: l, gezilen: l.filter((v) => kayit[v.id]).length };
  };
  const oku = (ad) => { try { return Number(localStorage.getItem('izmir-' + ad)) || 0; } catch (e) { return 0; } };

  // ---------- Rozetler ----------
  // Çizimler 56 birimlik ızgarada: madalyon + simge. c: çizgi, d: dolgu, v: vurgu dolgusu, vc: vurgu çizgisi (renkler css/stil.css .rozet)
  const MADALYON = {
    daire: '<circle cx="28" cy="28" r="26"/>',
    altigen: '<path d="M28 1.5 51 14.8v26.4L28 54.5 5 41.2V14.8z"/>',
    bilet: '<path d="M9 5h38a4 4 0 0 1 4 4v13a6 6 0 0 0 0 12v13a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V34a6 6 0 0 0 0-12V9a4 4 0 0 1 4-4z"/>',
    muhur: '<path d="M28 2l6.6 4.4 7.9-.6 3.4 7.2 7 3.7-.6 7.9L56 28l-3.7 6.4.6 7.9-7 3.7-3.4 7.2-7.9-.6L28 54l-6.6-1.4-7.9.6-3.4-7.2-7-3.7.6-7.9L0 28l3.7-3.4-.6-7.9 7-3.7 3.4-7.2 7.9.6z"/>',
    yildiz: '<path d="M28 1l8 8h11v11l8 8-8 8v11H36l-8 8-8-8H9V36l-8-8 8-8V9h11z"/>'
  };
  const CIZIM = {
    merakli: '<circle class="c" cx="25" cy="25" r="8.5"/><path class="c" d="m31.5 31.5 8 8"/><circle class="v" cx="25" cy="25" r="3.2"/>',
    gezgin: '<circle class="c" cx="28" cy="28" r="12.5"/><path class="v" d="m28 18.5 3.6 9.5h-7.2z"/><path class="d" d="m28 37.5 3.6-9.5h-7.2z"/>',
    kasif: '<path class="c" d="m27 30-6 12M29 30l6 12"/><path class="d" d="m14.5 27.5 18-9.5 3.4 6.6-18 9.4z"/><path class="v" d="m34 16 5.5-3 5 9.6-5.500 2.900z"/>',
    rehber: '<path class="c" d="M21 42V15"/><path class="v" d="M21 16h18l-5 6 5 6H21z"/><circle class="d" cx="21" cy="13.500" r="2.300"/>',
    kurt: '<path class="d" d="m15 14 8 6h10l8-6-1 15-6 5-6 9-6-9-6-5z"/><path class="v" d="m20 26 6 3-4.500 1.500zM36 26l-6 3 4.500 1.500zM26 38h4l-2 3z"/>',
    izmirli: '<path class="d" d="M19 43h18v-3H19zM21.500 39V28.500h13V39h-4.300v-4.500a2.200 2.200 0 0 0-4.400 0V39zM22.500 27.500V18.500h11v9zM23.500 17.500c0-5 3.500-5 4.500-8.500 1 3.500 4.500 3.500 4.500 8.500z"/><circle class="v" cx="28" cy="23" r="2.700"/>',
    kapi: '<path class="d" d="M17 42V23a11 11 0 0 1 22 0v19h-4V23a7 7 0 0 0-14 0v19z"/><path class="v" d="M23 42V23.500a5 5 0 0 1 10 0V42z"/><circle class="d" cx="30.500" cy="32" r="1.200"/>',
    muhtar: '<path class="d" d="M24 13h8a2.500 2.500 0 0 1 2.500 2.500c0 4.500-3.200 6.500-3.200 12.500h-6.600c0-6-3.200-8-3.200-12.500A2.500 2.500 0 0 1 24 13zM16.500 30h23v5.500h-23z"/><path class="v" d="M19 38h18v3.500H19z"/>',
    gece: '<path class="d" d="M37 34.500A13 13 0 1 1 24.500 14 11 11 0 0 0 37 34.500z"/><path class="v" d="m36 13 1.800 4.700 4.700 1.800-4.700 1.800L36 26l-1.800-4.700-4.700-1.800 4.700-1.800z"/>',
    neresi: '<path class="d" d="M28 43c7.500-8.500 11-13 11-18a11 11 0 0 0-22 0c0 5 3.500 9.500 11 18z"/><circle class="v" cx="28" cy="25" r="4.500"/>',
    marti: '<path class="d" d="M11 26c6.500-4.500 13-2 17 5.500C32 24 38.500 21.500 45 26c-6.500 1-10 4-12.500 10L28 39l-4.500-3C21 30 17.500 27 11 26z"/><circle class="vc" cx="28" cy="18" r="3.800"/>',
    kaptan: '<path class="c" d="M28 13v30M13 28h30M17.400 17.400l21.200 21.200M38.600 17.400 17.400 38.600"/><circle class="c" cx="28" cy="28" r="9"/><circle class="v" cx="28" cy="28" r="4"/>',
    vatman: '<path class="d" d="M19 17h18a3 3 0 0 1 3 3v17H16V20a3 3 0 0 1 3-3z"/><path class="v" d="M19 21h8v7h-8zM29 21h8v7h-8z"/><path class="c" d="M18 41h20M28 17l-4-4h8"/>',
    taksi: '<path class="d" d="M12 34v-6l5-1.500L21.500 19h13l4.500 7.500 5 1.500v6z"/><path class="v" d="M24 14h8v3.500h-8z"/><circle class="v" cx="20" cy="35" r="4"/><circle class="v" cx="36" cy="35" r="4"/>',
    anahtar: '<circle class="c" cx="21" cy="28" r="6.500"/><path class="c" d="M27.500 28H43M37.500 28v5.500M42 28v4"/><circle class="v" cx="21" cy="28" r="2.300"/>',
    isabet: '<circle class="c" cx="28" cy="28" r="13"/><circle class="c" cx="28" cy="28" r="7.500"/><circle class="v" cx="28" cy="28" r="3"/>',
    yedi: '<path class="c" d="M15 17h26v25H15zM21 12.500V19M35 12.500V19"/><path class="v" d="M23 24h10v2.800L28.500 38H25l4.500-11H23z"/>',
    otuz: '<path class="c" d="M15 17h26v25H15zM21 12.500V19M35 12.500V19M19.500 25.500h6v11h-6M20.500 31h5"/><path class="vc" d="M30.500 25.500h6v11h-6z"/>',
    palmiye: '<circle class="v" cx="38" cy="18" r="4.500"/><path class="c" d="M25 43c2-7 2-13 0-19M18 43h18"/><path class="d" d="M25 24c-4-5-9-5-12 0 4-1.500 8-1.500 12 0zM25 24c-4-1-8 2-8 7 2-3.500 4.500-6 8-7zM25 24c-2-5 0-9 4-11 .5 4-.5 8-4 11zM25 24c4-4 9-3 11 2-4-2-7-2.500-11-2zM25 24c4 1 6 4 5 9-1-4-2.500-7-5-9z"/>',
    gevrek: '<circle class="kalin" cx="28" cy="28" r="10"/><path class="vc" d="m18 24 1 1.500M22 19.500l1.600.800M28 17.500h1.600M34.500 20.500l1 1.400M37.500 27l.2 1.700M36 33.500l-1 1.300M30.500 37.800l-1.600.4M23.500 36.800l-1.400-1M19 32.500l-.6-1.500"/>',
    kosk: '<path class="d" d="M14.500 27 28 15l13.500 12H38v15h-6.500v-8a3.500 3.500 0 0 0-7 0v8H18V27z"/><path class="v" d="M20.500 28.500h4v3.500h-4zM31.500 28.500h4v3.500h-4zM26.300 21.500h3.400v3.500h-3.400z"/>',
    lir: '<path class="c" d="M18.500 14c-1.500 11-1 19 9.500 23 10.500-4 11-12 9.500-23M20 20h16"/><path class="vc" d="M24.500 20v14M28 20v16M31.500 20v14"/><path class="d" d="M24 38.500h8V42h-8z"/>',
    bayrak: '<path class="c" d="M17 43V13"/><path class="v" d="M18 15h23v16H18z"/><path class="d" d="M30.300 26.800a5 5 0 1 1 0-7.600 4 4 0 1 0 0 7.600zM35 20.200l.8 2 2.200.1-1.700 1.400.6 2.100-1.900-1.200-1.800 1.200.6-2.100-1.700-1.400 2.200-.1z"/>',
    kubbe: '<path class="c" d="M28 18v-6"/><path class="d" d="M15 42v-9a13 13 0 0 1 26 0v9z"/><path class="v" d="M24 42v-6a4 4 0 0 1 8 0v6z"/>',
    sutun: '<path class="v" d="M15 14h26v4H15z"/><path class="d" d="M18 19.500h20V23H18zM17 38.500h22V42H17z"/><path class="c" d="M21.500 23v15M28 23v15M34.500 23v15"/>',
    gunbatimi: '<path class="v" d="M17.500 30a10.500 10.500 0 0 1 21 0z"/><path class="c" d="M13 30h30M18 35h20M23 40h10M28 12.500v3M16.500 17l2 2M39.500 17l-2 2"/>'
  };
  function rozetSvg(cizim, sekil) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 56 56');
    s.setAttribute('class', 'madalya');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<g class="zemin">' + MADALYON[sekil] + '</g><g class="halka" transform="translate(28 28) scale(.88) translate(-28 -28)">' + MADALYON[sekil] + '</g><g transform="translate(28 28) scale(.86) translate(-28 -28)">' + CIZIM[cizim] + '</g>';
    return s;
  }

  // durum(): [ulaşılan, hedef]. js/gunluk.js bilmece ve rota rozetlerini rozetEkle ile getirir.
  const ROZETLER = [];
  const GRUPLAR = ['Keşif', 'Günün bilmecesi', 'Rotalar', 'Oyunlar'];
  function rozetEkle(liste) { ROZETLER.push(...liste); }
  rozetEkle([[5, 'merakli', 'Meraklı'], [15, 'gezgin', 'Gezgin'], [30, 'kasif', 'Kâşif'], [60, 'rehber', 'Rehber'], [100, 'kurt', 'Şehir kurdu'], [TOPLAM, 'izmirli', 'İzmirli']]
    .map(([esik, cizim, ad]) => ({ id: 'yer-' + cizim, grup: 'Keşif', sekil: 'daire', cizim, ad, kosul: esik === TOPLAM ? 'Bütün yerler' : esik + ' yer keşfet', durum: () => [sayi(), esik] })));
  rozetEkle([
    { id: 'on-ilce', grup: 'Keşif', sekil: 'altigen', cizim: 'kapi', ad: 'Otuz kapı', kosul: 'Her ilçeden bir yer', durum: () => [IZ.ILCELER.filter((i) => ilceDurumu(i).gezilen).length, IZ.ILCELER.length] },
    { id: 'muhtar', grup: 'Keşif', sekil: 'altigen', cizim: 'muhtar', ad: 'Muhtar', kosul: 'Bir ilçeyi tamamla', durum: () => [IZ.ILCELER.some((i) => { const d = ilceDurumu(i); return d.hepsi.length && d.gezilen === d.hepsi.length; }) ? 1 : 0, 1] },
    { id: 'gece', grup: 'Keşif', sekil: 'altigen', cizim: 'gece', ad: 'Gece gezgini', kosul: 'Geceleyin 10 yer', durum: () => [Object.keys(vitrin.gece).length, 10] },
    { id: 'neresi', grup: 'Oyunlar', sekil: 'bilet', cizim: 'neresi', ad: 'Adres ustası', kosul: 'Neresi? 600 puan', durum: () => [oku('neresi'), 600] },
    { id: 'marti', grup: 'Oyunlar', sekil: 'bilet', cizim: 'marti', ad: 'Körfez martısı', kosul: 'Martı uçuşunu bitir', durum: () => [oku('marti') ? 1 : 0, 1] },
    { id: 'kaptan', grup: 'Oyunlar', sekil: 'bilet', cizim: 'kaptan', ad: 'Süvari', kosul: 'Vapurda yolcu taşı', durum: () => [oku('kaptan') ? 1 : 0, 1] },
    { id: 'vatman', grup: 'Oyunlar', sekil: 'bilet', cizim: 'vatman', ad: 'Usta vatman', kosul: 'Tramvayda puan al', durum: () => [oku('vatman') ? 1 : 0, 1] },
    { id: 'taksi', grup: 'Oyunlar', sekil: 'bilet', cizim: 'taksi', ad: 'Taksici', kosul: 'Takside rekor yaz', durum: () => [oku('taksi') ? 1 : 0, 1] }
  ]);
  const kazanildi = (r) => !!vitrin.kazanilan[r.id];
  // Koşulu yeni sağlanan rozetleri işler ve döndürür; bir kez kazanılan rozet geri alınmaz
  function yeniRozetler() {
    const yeni = ROZETLER.filter((r) => { const [n, h] = r.durum(); return !kazanildi(r) && n >= h; });
    yeni.forEach((r) => { vitrin.kazanilan[r.id] = Date.now(); });
    if (yeni.length) sakla();
    return yeni;
  }
  function rozetBak(sessiz) {
    const yeni = yeniRozetler();
    if (yeni.length && !sessiz) bildir('Yeni rozet: ' + yeni.map((r) => r.ad).join(', '), 'onay');
    if (yeni.length && !panel.hidden) ciz();
    return yeni;
  }

  const panel = $('defter'), dugme = $('defterDugme'), bildirim = $('bildirim');
  let bildirimZaman = null, sekme = 'yerler';
  function bildir(yazi, simge) {
    bildirim.textContent = yazi;
    bildirim.prepend(IZ.ikon(simge));
    bildirim.hidden = false;
    clearTimeout(bildirimZaman);
    bildirimZaman = setTimeout(() => { bildirim.hidden = true; }, 4200);
  }
  function dugmeYaz() {
    dugme.style.setProperty('--dolan', (sayi() ? Math.max(4, sayi() / TOPLAM * 100) : 0) + '%'); // tek yer bile çizgide görünür
    dugme.title = 'Gezdiklerim: ' + sayi() + '/' + TOPLAM + ' yer';
    dugme.setAttribute('aria-label', 'Gezdiklerim: ' + sayi() + '/' + TOPLAM + ' yer');
  }

  function el(etiket, sinif, yazi) {
    const e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (yazi !== undefined) e.textContent = yazi;
    return e;
  }
  function rozetleriCiz() {
    GRUPLAR.forEach((grup) => {
      const l = ROZETLER.filter((r) => r.grup === grup);
      if (!l.length) return;
      panel.appendChild(el('h3', 'rozetGrup', grup));
      const ul = panel.appendChild(el('ul', 'defterRozetler'));
      l.forEach((r) => {
        const var_ = kazanildi(r), [n, h] = r.durum();
        const li = ul.appendChild(el('li', 'rozet' + (var_ ? ' kazanildi' : '')));
        li.appendChild(rozetSvg(r.cizim, r.sekil));
        li.appendChild(el('b', '', r.ad));
        li.appendChild(el('span', '', r.kosul));
        li.appendChild(el('small', '', var_ ? 'Kazanıldı · ' + new Date(vitrin.kazanilan[r.id]).toLocaleDateString('tr-TR') : h > 1 ? Math.min(n, h) + '/' + h : 'Henüz yok'));
      });
    });
    const parca = [['neresi', 'Neresi?', (p) => p + ' puan'], ['marti', 'Martı uçuşu', (p) => Math.floor(p / 60) + ':' + String(Math.floor(p % 60)).padStart(2, '0')], ['kaptan', 'Vapur kaptanı', (p) => p + ' puan'], ['vatman', 'Tramvay ve İZBAN', (p) => p + ' puan'], ['taksi', 'Taksi', (p) => p.toLocaleString('tr') + ' ₺']]
      .filter(([ad]) => oku(ad)).map(([ad, yazi, bicim]) => yazi + ': ' + bicim(oku(ad)));
    if (parca.length) panel.appendChild(el('p', 'defterNot', 'Oyun rekorları · ' + parca.join(' · ')));
  }
  function yerleriCiz(n) {
    panel.appendChild(el('p', 'defterNot', n === TOPLAM ? 'Bütün yerleri gezdiniz.' : 'Haritada bir yapının bilgi kartını açtığınızda o yer buraya işlenir.'));
    IZ.ILCELER.forEach((ilce) => {
      const d = ilceDurumu(ilce);
      if (!d.hepsi.length) return;
      const bolum = el('div', 'defterIlce');
      const baslik = el('div', 'defterIlceBaslik');
      baslik.appendChild(el('b', '', ilce));
      baslik.appendChild(el('span', '', d.gezilen + '/' + d.hepsi.length + (d.gezilen === d.hepsi.length ? ' · tamam' : '')));
      bolum.appendChild(baslik);
      const liste = el('div', 'defterYerler');
      d.hepsi.forEach((v) => {
        const b = el('button', gezildi(v.id) ? 'gezildi' : '', v.ad);
        if (gezildi(v.id)) b.prepend(IZ.ikon('onay'));
        b.title = gezildi(v.id) ? 'Gezildi: ' + new Date(kayit[v.id]).toLocaleDateString('tr-TR') : 'Henüz gezilmedi; gitmek için tıklayın';
        b.addEventListener('click', () => { kapa(); S.sec(v.id); });
        liste.appendChild(b);
      });
      bolum.appendChild(liste);
      panel.appendChild(bolum);
    });
    if (n > 0) {
      const alt = el('div', 'oyunAlt');
      const sifirla = el('button', '', 'Gezdiklerimi sıfırla');
      sifirla.addEventListener('click', () => {
        if (!window.confirm('Gezdiğiniz ' + n + ' yer ve keşif rozetleri silinsin mi? Bu geri alınamaz.')) return;
        kayit = {};
        vitrin.gece = {};
        ROZETLER.filter((r) => r.grup === 'Keşif').forEach((r) => { delete vitrin.kazanilan[r.id]; });
        sakla();
        dugmeYaz();
        S.listeyiCiz();
        ciz();
      });
      alt.appendChild(sifirla);
      panel.appendChild(alt);
    }
  }
  function ciz() {
    const n = sayi(), kaydirma = panel.scrollTop;
    panel.innerHTML = '';
    const ust = el('div', 'oyunUst');
    ust.appendChild(el('b', '', 'Gezdiklerim'));
    ust.appendChild(el('span', '', n + '/' + TOPLAM + ' yer'));
    const kapat = el('button', '', '×');
    kapat.setAttribute('aria-label', 'Kapat');
    kapat.addEventListener('click', () => { kapa(); dugme.focus(); });
    ust.appendChild(kapat);
    panel.appendChild(ust);

    const cubuk = el('div', 'defterCubuk');
    const dolu = el('i');
    dolu.style.width = Math.round((n / TOPLAM) * 100) + '%';
    cubuk.appendChild(dolu);
    panel.appendChild(cubuk);

    const sekmeler = panel.appendChild(el('div', 'defterSekme'));
    [['yerler', 'Yerler'], ['rozetler', 'Rozetler ' + ROZETLER.filter(kazanildi).length + '/' + ROZETLER.length]].forEach(([ad, yazi]) => {
      const b = sekmeler.appendChild(el('button', '', yazi));
      b.type = 'button';
      b.dataset.sekme = ad;
      b.setAttribute('aria-pressed', String(sekme === ad));
      b.addEventListener('click', () => { sekme = ad; ciz(); panel.scrollTop = 0; panel.querySelector('[data-sekme="' + ad + '"]').focus(); });
    });
    if (sekme === 'rozetler') rozetleriCiz(); else yerleriCiz(n);
    panel.scrollTop = kaydirma;
  }
  function ac(istenen) {
    if (S.oyunAktif) return;
    if (IZ.oyun) IZ.oyun.bitir(); // açık oyun menüsü varsa kapat
    if (istenen) sekme = istenen;
    yeniRozetler();
    ciz();
    panel.scrollTop = 0;
    panel.hidden = false;
  }
  function kapa() { panel.hidden = true; }
  dugme.addEventListener('click', () => (panel.hidden ? ac() : kapa()));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') kapa(); });

  // Sahne bir yerin kartını açtığında çağırır (oyun sırasında çağırmaz)
  S.yerSecildi = (v) => {
    if (document.body.classList.contains('gece')) { vitrin.gece[v.id] = 1; sakla(); }
    if (kayit[v.id]) { rozetBak(); return; }
    kayit[v.id] = Date.now();
    sakla();
    let yazi = 'Yeni keşif: ' + v.ad + ' (' + sayi() + '/' + TOPLAM + ')';
    const d = ilceDurumu(v.ilce);
    if (d.gezilen === d.hepsi.length) yazi += ' · ' + v.ilce + ' ilçesi tamamlandı';
    const rozet = yeniRozetler();
    if (rozet.length) yazi += ' · Rozet: ' + rozet.map((r) => r.ad).join(', ');
    bildir(yazi, 'onay');
    dugmeYaz();
    S.listeyiCiz();
    if (!panel.hidden) ciz();
  };

  IZ.defter = { gezildi, sayi, ac, kapa, bildir, rozetEkle, rozetBak, rozetSvg, rozetSayi: () => [ROZETLER.filter(kazanildi).length, ROZETLER.length] };
  rozetBak(true); // önceki ziyaretlerde hak edilenler sessizce işlenir
  dugmeYaz();
  S.listeyiCiz();
})();
