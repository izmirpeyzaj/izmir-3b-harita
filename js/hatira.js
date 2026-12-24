// İzmir Hatıra Defteri: üye (js/topluluk.js) bir yere kısa anısını bırakır, onaylanınca Keşfet panelinde ve yerin kartında görünür.
// Sunucusu hatira/ klasöründedir. Sunucusu olmayan kopyalarda (file://, GitHub Pages) bölüm hiç eklenmez.
(function () {
  'use strict';
  const IZ = window.IZ, S = IZ && IZ.sahne, K = IZ && IZ.kesfet;
  if (!S || !K) return;
  IZ.AYAR = IZ.AYAR || {};
  const adres = IZ.AYAR.hatira !== undefined ? IZ.AYAR.hatira : location.hostname === 'izmir.cloud' ? '/hatira-api' : '';
  if (!adres) return;

  const { el, dugme, oku, yaz } = K, EN_COK = 500, GONDERDIM = 'izmir-hatiralarim';
  const yerler = S.yerler.map((y) => y.veri).sort((a, b) => a.ad.localeCompare(b.ad, 'tr')), adi = {};
  yerler.forEach((v) => { adi[v.id] = v.ad; });
  const benim = () => { try { const l = JSON.parse(oku('localStorage', GONDERDIM) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const benimYaz = (l) => yaz('localStorage', GONDERDIM, JSON.stringify(l.slice(-50)));

  async function iste(yol, veri) {
    let y, n;
    try {
      y = await fetch(adres + yol, veri ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(veri) } : { credentials: 'omit' });
      n = await y.json();
    } catch (e) { throw new Error('Deftere şu an ulaşılamıyor. Biraz sonra yeniden deneyin.'); }
    if (!y.ok) throw new Error(n.hata || 'Deftere şu an ulaşılamıyor. Biraz sonra yeniden deneyin.');
    return n;
  }
  let sayilar = {}, seciliYer = '';
  const AY = new Intl.DateTimeFormat(document.documentElement.lang === 'en' ? 'en' : 'tr', { month: 'long', year: 'numeric' });

  function satir(h, yerli) {
    const li = el('li', 'hatira'), alt = el('div', 'hatiraAlt'), kendi = benim().find((x) => x.id === h.id) || (IZ.uyelik && IZ.uyelik.benim(h.id) ? { id: h.id } : null);
    li.append(el('p', '', h.metin));
    alt.append(el('b', '', h.ad || 'İsimsiz bir İzmirli'));
    if (/^\d{4}-\d\d$/.test(h.ay || '')) alt.append(el('small', '', AY.format(new Date(h.ay + '-15'))));
    if (yerli && adi[h.yer]) alt.append(dugme(adi[h.yer], '', () => K.haritadaGoster(h.yer, 'Deftere dön')));
    if (kendi) alt.append(dugme('Hatıramı sil', '', async (b) => {
      if (!window.confirm('Hatıranız defterden silinsin mi? Geri alınamaz.')) return;
      b.disabled = true;
      try { await iste('/sil', { id: kendi.id, silme: kendi.silme }); benimYaz(benim().filter((x) => x.id !== h.id)); li.remove(); } catch (e) { b.disabled = false; K.duyur(b, 'Silinemedi, yeniden deneyin'); }
    }));
    li.append(alt);
    return li;
  }

  let formNo = 0;
  function form() {
    const f = el('form', 'hatiraForm'), no = ++formNo, hata = el('p', 'formHata');
    f.noValidate = true;
    const alan = (yazi, a, sinif) => { const e = el('label', 'alanAdi', yazi); a.className = 'alan ' + (sinif || ''); a.id = e.htmlFor = 'hatira' + sinif + no; a.setAttribute('aria-describedby', 'hatiraHata' + no); f.append(e, a); return a; };
    const yer = alan('Nerede?', el('select'), 'Yer'), ilk = el('option', '', 'Bir yer seçin');
    ilk.value = '';
    yer.append(ilk);
    yerler.forEach((v) => { const o = el('option', '', v.ad); o.value = v.id; yer.append(o); });
    yer.value = seciliYer in adi ? seciliYer : '';
    const metin = alan('Hatıranız', el('textarea'), 'Metin'), sayac = el('small', 'hatiraSayac', '0/' + EN_COK);
    metin.maxLength = EN_COK; metin.rows = 5; metin.placeholder = 'Dedemle ilk vapura burada binmiştik…';
    metin.addEventListener('input', () => { sayac.textContent = metin.value.length + '/' + EN_COK; });
    f.append(sayac);
    const tuzak = el('input', 'hatiraTuzak');
    tuzak.name = 'website'; tuzak.tabIndex = -1; tuzak.autocomplete = 'off'; tuzak.setAttribute('aria-hidden', 'true');
    const riza = el('label', 'riza'), kutu = el('input'), bilgi = el('p', 'kesfetKaynak'), metinBag = el('a', '', 'Aydınlatma metni'), is = el('div', 'kesfetIs'), gonder = el('button', 'ana', 'Deftere bırak');
    kutu.type = 'checkbox';
    riza.append(kutu, el('span', '', 'Hatıramın üye adımla bu sitede herkese açık yayımlanmasına ve aydınlatma metninde yazan sunucuda saklanmasına açık rıza veriyorum.'));
    metinBag.href = 'gizlilik.html'; metinBag.target = '_blank'; metinBag.rel = 'noopener';
    bilgi.append(metinBag, el('span', '', '. Hatıralar okunup onaylandıktan sonra görünür. Soyadı, telefon ve başkalarının özel bilgilerini yazmayın.'));
    hata.id = 'hatiraHata' + no; hata.setAttribute('role', 'alert');
    gonder.type = 'submit';
    is.append(gonder);
    f.append(tuzak, riza, hata, is, bilgi);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const kisa = metin.value.trim().length < 10, yanlis = !yer.value ? yer : kisa ? metin : !kutu.checked ? kutu : null;
      [yer, metin].forEach((a) => a.removeAttribute('aria-invalid'));
      hata.textContent = yanlis === yer ? 'Önce bir yer seçin.' : yanlis === metin ? 'Biraz daha anlatır mısınız? En az 10 harf olmalı.' : yanlis ? 'Göndermek için onay kutusunu işaretleyin.' : '';
      if (yanlis) { if (yanlis !== kutu) yanlis.setAttribute('aria-invalid', 'true'); yanlis.focus(); return; }
      gonder.disabled = true;
      try {
        const n = await iste('/gonder', { yer: yer.value, metin: metin.value, onay: true, tuzak: tuzak.value });
        if (n.id && IZ.uyelik) IZ.uyelik.hatiraEkle(n.id);
        K.olay('hatira');
        const son = el('div', 'bultenTamam'), p = el('p');
        son.tabIndex = -1;
        p.append(el('b', '', 'Hatıranız deftere düştü.'), el('span', '', ' Okunduktan sonra burada ve yerin kartında görünecek. Teşekkürler!'));
        son.append(IZ.ikon('onay'), p);
        f.replaceWith(son);
        son.focus();
        if (IZ.ses && IZ.ses.tikla) IZ.ses.tikla('rozet');
      } catch (x) { hata.textContent = x.message; gonder.disabled = false; }
    });
    return f;
  }

  function ciz(g) {
    const bas = el('div'), durum = el('p', 'hatiraBos', 'Hatıralar geliyor…'), liste = el('ul', 'hatiralar'), yer = seciliYer;
    bas.append(el('p', 'kesfetGiris', 'Bu şehrin asıl haritası hatıralarda. İlk vapur, ilk buluşma, dedenizin gevrekçisi: bir yere küçük bir anı bırakın.'));
    const yazdir = () => { if (!ac.isConnected) { K.ac('hatiralar'); return; } const f = form(); ac.replaceWith(f); f.querySelector(yer ? 'textarea' : 'select').focus(); };
    const ac = dugme('Bir hatıra bırak', 'defter', () => (IZ.uyelik ? IZ.uyelik.gerek(yazdir, 'Hatıra bırakmak için üye olun. Şifre yok; e-postanıza altı haneli bir kod göndeririz.') : yazdir()), 'zBasla');
    bas.append(ac);
    const baslik = el('h3', '', yer ? adi[yer] : 'Son hatıralar');
    g.append(bas, baslik);
    if (yer) g.append(dugme('Bütün hatıralar', 'geri', () => { seciliYer = ''; K.ac('hatiralar'); }, 'hatiraHepsi'));
    g.append(durum, liste);
    iste(yer ? '/yer?id=' + encodeURIComponent(yer) : '/ozet').then((n) => {
      const l = (n.liste || n.son || []).filter((h) => adi[h.yer]);
      if (n.sayilar) sayilar = n.sayilar;
      durum.textContent = l.length ? '' : yer ? 'Burada henüz hatıra yok. İlkini siz bırakın.' : 'Defterin ilk sayfası boş. İlk hatırayı siz bırakın.';
      durum.hidden = !!l.length;
      l.forEach((h) => liste.append(satir(h, !yer)));
    }).catch((e) => { durum.textContent = e.message; });
  }
  K.bolumEkle({ id: 'hatiralar', ad: 'Hatıra defteri', ciz }, 'bu-hafta');
  // Sekmeye elle dokunulunca bütün defter açılır
  document.getElementById('sekme-hatiralar').addEventListener('click', () => { if (seciliYer) { seciliYer = ''; K.ac('hatiralar'); } });

  function kartDugmesi(v, kutu) {
    const eski = kutu.querySelector('.hatiraDugme');
    if (eski) eski.remove();
    const n = sayilar[v.id];
    kutu.append(dugme(n ? 'Hatıralar (' + n + ')' : 'Bir hatıra bırak', 'defter', () => { seciliYer = v.id; K.ac('hatiralar'); }, 'hatiraDugme'));
  }
  const kartEkle = IZ.gurur.kartEkle;
  IZ.gurur.kartEkle = (v, kutu) => { kartEkle(v, kutu); kartDugmesi(v, kutu); };
  if (location.hash === '#hatiralar') K.ac('hatiralar'); // bu dosya, adres okunduktan sonra yüklenir
  const acikKart = () => { if (S.secili()) kartDugmesi(S.secili(), document.getElementById('kartBaglantilar')); };
  acikKart();
  iste('/ozet').then((n) => { sayilar = n.sayilar || {}; acikKart(); }).catch(() => { /* kart düğmesi sayısız kalır */ });
})();
