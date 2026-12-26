// İzmir Hatıra Defteri: ziyaretçi, adıyla (üye olarak) ya da adsız, bir yere kısa anısını bırakır, onaylanınca Keşfet panelinde ve yerin kartında görünür.
// Sunucusu hatira/ klasöründedir. Sunucusu olmayan kopyalarda (file://, GitHub Pages) bölüm hiç eklenmez.
(function () {
  'use strict';
  const IZ = window.IZ, S = IZ && IZ.sahne, K = IZ && IZ.kesfet;
  if (!S || !K) return;
  IZ.AYAR = IZ.AYAR || {};
  const adres = IZ.AYAR.hatira !== undefined ? IZ.AYAR.hatira : location.hostname === 'izmir.cloud' ? '/hatira-api' : '';
  if (!adres) return;

  const { el, dugme, oku, yaz } = K, EN_COK = 500, GONDERDIM = 'izmir-hatiralarim';
  // "Büyüğünüze sorun" bağlantısı: yerin haritasız, iri yazılı hatıra sayfası (araclar/yer_sayfalari.js). İngilizce görünümde eski yol, haritadaki form.
  const soruAdresi = (id) => K.SITE + (IZ.cevir ? '#sor=' + id : 'yer/' + id + '/hatira/');
  const yerler = S.yerler.map((y) => y.veri).sort((a, b) => a.ad.localeCompare(b.ad, 'tr')), adi = Object.create(null);
  yerler.forEach((v) => { adi[v.id] = v.ad; });
  const benim = () => { try { const l = JSON.parse(oku('localStorage', GONDERDIM) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const benimYaz = (l) => yaz('localStorage', GONDERDIM, JSON.stringify(l.slice(-50)));
  // Hatıranın isteğe bağlı iki seçimi (hatira/sunucu.js YILLAR, KIMDEN): formda sorulur, hatıranın altında yazılır
  const YILLAR = [['1950', "1950'ler ve öncesi"], ['1960', "1960'lar"], ['1970', "1970'ler"], ['1980', "1980'ler"], ['1990', "1990'lar"], ['2000', "2000'ler"], ['2010', "2010'lar"], ['2020', "2020'ler"]];
  const KIMDEN = [['kendi', 'Kendi hatıram', 'Kendi hatırası'], ['ebeveyn', 'Annemden, babamdan dinledim', 'Annesinden, babasından dinlemiş'], ['buyuk', 'Dedemden, ninemden dinledim', 'Dedesinden, ninesinden dinlemiş'], ['tanidik', 'Bir tanıdığımdan dinledim', 'Bir tanıdığından dinlemiş']];
  const yilKim = (h) => { const c = IZ.cevir || ((s) => s), y = YILLAR.find((x) => x[0] === h.yil), k = KIMDEN.find((x) => x[0] === h.kimden); return [y && c(y[1]), k && c(k[2])].filter(Boolean).join(' · '); };

  async function iste(yol, veri) {
    let y, n;
    try {
      y = await fetch(adres + yol, veri ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(veri) } : { credentials: 'omit' });
      n = await y.json();
    } catch (e) { throw new Error('Deftere şu an ulaşılamıyor. Biraz sonra yeniden deneyin.'); }
    if (!y.ok) throw new Error(n.hata || 'Deftere şu an ulaşılamıyor. Biraz sonra yeniden deneyin.');
    return n;
  }
  let sayilar = {}, ornekler = new Set(), seciliYer = '';
  const AY = new Intl.DateTimeFormat(document.documentElement.lang === 'en' ? 'en' : 'tr', { month: 'long', year: 'numeric' });

  // Tek işaret: "İçime dokundu". Üyelik istemez, geri alınır; örnek anılarda ve kendi hatıranızda çıkmaz
  const DOKUNDUM = 'izmir-dokundum';
  const dokunduklarim = () => { try { const o = JSON.parse(oku('localStorage', DOKUNDUM) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const benimMi = (h) => benim().some((x) => x.id === h.id) || !!(IZ.uyelik && IZ.uyelik.benim(h.id));
  function dokunma(h) {
    const kutu = el('div', 'dokunma'), sayi = el('small', 'dokunSayi');
    let n = h.dokunan || 0;
    sayi.setAttribute('role', 'status');
    const yazSayi = () => { sayi.textContent = n ? n + ' kişinin içine dokundu' : ''; };
    if (!h.ornek && !benimMi(h)) {
      let anahtar = dokunduklarim()[h.id];
      if (anahtar && !n) n = 1; // liste kısa süre önbellekte kalır
      const b = dugme('İçime dokundu', 'nazar', async () => {
        b.disabled = true;
        try {
          const c = await iste('/dokun', anahtar ? { id: h.id, geri: anahtar } : { id: h.id }), o = dokunduklarim();
          anahtar = c.anahtar; h.dokunan = n = c.n;
          if (anahtar) o[h.id] = anahtar; else delete o[h.id];
          yaz('localStorage', DOKUNDUM, JSON.stringify(Object.fromEntries(Object.entries(o).slice(-500))));
          ciz(); if (anahtar && IZ.ses && IZ.ses.tikla) IZ.ses.tikla();
        } catch (e) { sayi.textContent = e.message; }
        b.disabled = false; b.focus({ preventScroll: true });
      }, 'dokun'), ciz = () => { b.setAttribute('aria-pressed', String(!!anahtar)); yazSayi(); };
      ciz(); kutu.append(b);
    } else yazSayi();
    kutu.append(sayi);
    if (!benimMi(h)) kutu.append(dugme('Benim de bir hatıram var', '', () => IZ.hatira.yaz('', h.yer), 'benimDe'));
    return kutu;
  }

  function satir(h, yerli) {
    const li = el('li', 'hatira'), alt = el('div', 'hatiraAlt'), kendi = benim().find((x) => x.id === h.id) || (IZ.uyelik && IZ.uyelik.benim(h.id) ? { id: h.id } : null);
    li.append(el('p', h.ornek ? '' : 'ceviriYok', h.metin));
    alt.append(h.ornek ? el('b', 'ornekAni', 'Örnek anı, siteden') : el('b', '', h.ad || 'İsimsiz bir İzmirli'));
    if (/^\d{4}-\d\d$/.test(h.ay || '')) alt.append(el('small', '', AY.format(new Date(h.ay + '-15'))));
    if (yilKim(h)) alt.append(el('small', 'hatiraYil ceviriYok', yilKim(h)));
    if (yerli && adi[h.yer]) alt.append(dugme(adi[h.yer], '', () => K.haritadaGoster(h.yer, 'Deftere dön')));
    if (kendi) alt.append(dugme('Hatıramı sil', '', async (b) => {
      if (!window.confirm('Hatıranız defterden silinsin mi? Geri alınamaz.')) return;
      b.disabled = true;
      try { await iste('/sil', { id: kendi.id, silme: kendi.silme }); benimYaz(benim().filter((x) => x.id !== h.id)); li.remove(); } catch (e) { b.disabled = false; K.duyur(b, 'Silinemedi, yeniden deneyin'); }
    }));
    li.append(alt, dokunma(h));
    return li;
  }

  // Yazan, onay bekleyen hatırasını kendi tarayıcısında görür ve geri çekebilir
  const BEKLE = 14 * 86400000;
  function bekleyen(x) {
    const li = el('li', 'hatira bekleyen'), alt = el('div', 'hatiraAlt');
    alt.append(el('b', '', 'Onay bekliyor, yalnız siz görüyorsunuz'), el('small', '', adi[x.yer] || ''), ...(yilKim(x) ? [el('small', 'hatiraYil ceviriYok', yilKim(x))] : []), dugme('Geri çek', '', async (b) => {
      if (!window.confirm('Hatıranız defterden silinsin mi? Geri alınamaz.')) return;
      b.disabled = true;
      try { await iste('/sil', { id: x.id, silme: x.silme }); benimYaz(benim().filter((k) => k.id !== x.id)); li.remove(); } catch (e) { b.disabled = false; K.duyur(b, 'Silinemedi, yeniden deneyin'); }
    }));
    li.append(el('p', 'ceviriYok', x.metin), alt);
    return li;
  }

  // Yer seçici: yazdıkça süzülen liste. Ok tuşları ve Enter ile de seçilir.
  const duz = (t) => t.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const aranan = yerler.map((v) => ({ v, ad: duz(v.ad), alt: duz([v.semt, v.ilce, (IZ.OTEKI_ADLAR || {})[v.id]].filter(Boolean).join(' ')) }))
    .concat((IZ.SEMTLER || []).filter((s) => adi[s[2]]).map((s) => ({ v: { id: s[2], ad: s[0], semtAdi: s[0], ilce: adi[s[2]] }, ad: duz(s[0]), alt: '' }))); // haritada kendi yeri olmayan semtler en yakın yere bağlanır
  // Kutu boşken liste alfabeyle başlamaz: önce en son bakılan yerler (Gezdiklerim kaydından), sonra herkesin bildiği yerler gelir
  const BILINEN = ['birinci-kordon', 'kemeralti', 'saat-kulesi', 'karsiyaka-iskele', 'kulturpark', 'asansor', 'kadifekale', 'alsancak-gari', 'basmane-gari', 'bostanli', 'karsiyaka-carsisi', 'buyuk-park'];
  const sonBakilan = () => { try { const k = JSON.parse(oku('localStorage', 'izmir-defter') || '{}') || {}; return Object.keys(k).filter((id) => id in adi).sort((a, b) => k[b] - k[a]).slice(0, 3); } catch (e) { return []; } };
  function yerSecici(f, no, kutu, degisti) {
    const liste = el('ul', 'yerListe'), bos = el('p', 'yerBos', 'Bu adla bir yer bulunamadı. İlçe ya da semt adıyla da arayabilirsiniz.');
    let secili = '', semt = '', gorunen = [], imlec = -1;
    liste.id = 'hatiraYerListe' + no; liste.hidden = bos.hidden = true;
    liste.setAttribute('role', 'listbox'); liste.setAttribute('aria-label', 'Yerler'); bos.setAttribute('role', 'status');
    Object.assign(kutu, { type: 'search', placeholder: 'Yer, semt ya da ilçe yazın…', autocomplete: 'off' });
    for (const [a, d] of [['role', 'combobox'], ['aria-autocomplete', 'list'], ['aria-expanded', 'false'], ['aria-controls', liste.id]]) kutu.setAttribute(a, d);
    f.append(liste, bos);
    const kapat = () => { liste.hidden = bos.hidden = true; imlec = -1; kutu.setAttribute('aria-expanded', 'false'); kutu.removeAttribute('aria-activedescendant'); };
    const yazisi = () => (semt ? semt + ' (' + adi[secili] + ')' : adi[secili] || ''), sec = (id, s) => { secili = id; semt = s || ''; kutu.value = yazisi(); kutu.removeAttribute('aria-invalid'); kapat(); if (degisti) degisti(); };
    function imlecKoy(i) {
      if (imlec >= 0 && liste.children[imlec]) liste.children[imlec].setAttribute('aria-selected', 'false');
      imlec = i;
      const li = liste.children[i];
      if (!li) { kutu.removeAttribute('aria-activedescendant'); return; }
      li.setAttribute('aria-selected', 'true'); li.scrollIntoView({ block: 'nearest' });
      kutu.setAttribute('aria-activedescendant', li.id);
    }
    function goster(soz) {
      const s = duz(soz.trim());
      // Adı aranan sözle başlayanlar önce, sonra adında geçenler, en son semti ya da ilçesi tutanlar
      gorunen = aranan.map((a) => ({ a, p: !s || a.ad.startsWith(s) ? 0 : a.ad.includes(' ' + s) ? 1 : a.ad.includes(s) ? 2 : a.alt.includes(s) ? 3 : 9 })).filter((x) => x.p < 9 && (s || !x.a.v.semtAdi)).sort((x, y) => x.p - y.p).map((x) => x.a.v);
      if (!s) { const on = [...new Set(sonBakilan().concat(BILINEN))].map((id) => gorunen.find((v) => v.id === id)).filter(Boolean); gorunen = on.concat(gorunen.filter((v) => !on.includes(v))); }
      liste.replaceChildren(...gorunen.map((v, i) => { const li = el('li', '', v.ad); li.id = liste.id + '-' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false'); if (v.ilce) li.append(' ', el('small', '', v.ilce)); return li; }));
      liste.hidden = !gorunen.length; bos.hidden = !!gorunen.length; liste.scrollTop = 0;
      kutu.setAttribute('aria-expanded', String(!!gorunen.length));
      imlecKoy(s && gorunen.length ? 0 : -1);
    }
    kutu.addEventListener('input', () => { secili = semt = ''; goster(kutu.value); if (degisti) degisti(); });
    kutu.addEventListener('focus', () => { kutu.select(); if (liste.hidden) goster(secili ? '' : kutu.value); });
    kutu.addEventListener('click', () => { if (liste.hidden) goster(secili ? '' : kutu.value); });
    kutu.addEventListener('blur', () => { if (secili) kutu.value = yazisi(); else { const t = duz(kutu.value.trim()), a = t && aranan.find((x) => x.ad === t); if (a) return sec(a.v.id, a.v.semtAdi); } kapat(); });
    kutu.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (liste.hidden) goster(secili ? '' : kutu.value); if (gorunen.length) imlecKoy((imlec + (e.key === 'ArrowDown' ? 1 : -1) + gorunen.length) % gorunen.length); }
      else if (e.key === 'Enter') { e.preventDefault(); if (!liste.hidden && gorunen[imlec]) sec(gorunen[imlec].id, gorunen[imlec].semtAdi); }
      else if (e.key === 'Escape' && !liste.hidden) { e.preventDefault(); e.stopPropagation(); kapat(); }
    });
    liste.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') e.preventDefault(); }); // odak yazı alanında kalsın
    liste.addEventListener('mousedown', (e) => e.preventDefault());
    liste.addEventListener('click', (e) => { const li = e.target.closest('li'); if (li) { const v = gorunen[[...liste.children].indexOf(li)]; sec(v.id, v.semtAdi); } });
    return { kutu, sec, get value() { return secili; }, get semt() { return semt; } };
  }

  let formNo = 0;
  function form() {
    const f = el('form', 'hatiraForm'), no = ++formNo, hata = el('p', 'formHata');
    f.noValidate = true;
    const alan = (yazi, a, sinif) => { const e = el('label', 'alanAdi', yazi); a.className = 'alan ' + (sinif || ''); a.id = e.htmlFor = 'hatira' + sinif + no; a.setAttribute('aria-describedby', 'hatiraHata' + no); f.append(e, a); return a; };
    // Form hatırayı sorarak açılır: yazı kutusu en üsttedir, yer ondan sonra seçilir. Gönderilen bir soru yoksa kutunun adı sorunun kendisidir.
    const soruVar = !!soru, metin = alan('Hatıranız', el('textarea'), 'Metin'), metinAdi = f.querySelector('label'), sayac = el('small', 'hatiraSayac', '0/' + EN_COK);
    metin.maxLength = EN_COK; metin.rows = 5; metin.placeholder = 'İlk kez…';
    metin.addEventListener('input', () => { sayac.textContent = metin.value.length + '/' + EN_COK; });
    // Telefonda klavye açılınca yazı alanı görünür kalsın
    metin.addEventListener('focus', () => { if (window.matchMedia('(max-width: 720px)').matches) setTimeout(() => { if (document.activeElement === metin) metin.scrollIntoView({ block: 'center' }); }, 400); });
    f.append(sayac);
    const soruYaz = () => { if (!soruVar) metinAdi.textContent = yer.value ? adi[yer.value] + ' deyince aklınıza ne geliyor?' : 'İzmir deyince aklınıza ilk ne geliyor?'; };
    const yer = yerSecici(f, no, alan('Nerede?', el('input'), 'Yer'), () => soruYaz());
    // Karttan gelindiyse ya da haritada bir yer açıksa o yer seçili gelir
    const acikYer = S.secili(), ilkYer = seciliYer || soruYer || (acikYer && acikYer.id);
    if (ilkYer in adi) yer.sec(ilkYer);
    soruYaz();
    // İsteğe bağlı iki seçim: hatıranın geçtiği yıllar ve kimin anlattığı. Seçilmezse hatıra yine gider
    const ek = el('div', 'hatiraEk'), secim = (yazi, sinif, liste) => {
      const kap = el('div'), ad = el('label', 'alanAdi', yazi), s = el('select', 'alan');
      s.id = ad.htmlFor = 'hatira' + sinif + no;
      [['', 'İsterseniz seçin']].concat(liste).forEach(([deger, yazisi]) => { const o = el('option', '', yazisi); o.value = deger; s.append(o); });
      kap.append(ad, s); ek.append(kap);
      return s;
    };
    const yil = secim('Hangi yıllardı?', 'Yil', YILLAR), kimden = secim('Kim anlatıyor?', 'Kimden', KIMDEN);
    f.append(ek);
    const tuzak = el('input', 'hatiraTuzak');
    tuzak.name = 'website'; tuzak.tabIndex = -1; tuzak.autocomplete = 'off'; tuzak.setAttribute('aria-hidden', 'true');
    const riza = el('label', 'riza'), kutu = el('input'), bilgi = el('p', 'kesfetKaynak'), metinBag = el('a', '', 'Aydınlatma metni'), is = el('div', 'kesfetIs'), gonder = el('button', 'ana', 'Deftere bırak');
    kutu.type = 'checkbox';
    riza.append(kutu, el('span', '', 'Hatıramın bu sitede herkese açık yayımlanmasına ve aydınlatma metninde yazan sunucuda saklanmasına açık rıza veriyorum.'));
    metinBag.href = 'gizlilik.html'; metinBag.target = '_blank'; metinBag.rel = 'noopener';
    bilgi.append(metinBag, el('span', '', '. Hatıralar okunup onaylandıktan sonra görünür. Soyadı, e-posta, web adresi, telefon ve başkalarının özel bilgilerini yazmayın. 18 yaşından küçükseniz bir büyüğünüz göndersin.'));
    hata.id = 'hatiraHata' + no; hata.setAttribute('role', 'alert');
    gonder.type = 'submit';
    is.append(gonder);
    const kimlik = el('div', 'hatiraKim'), adsiz = el('input');
    adsiz.type = 'checkbox';
    function kimlikYaz() {
      kimlik.replaceChildren();
      if (IZ.uyelik && IZ.uyelik.kim()) { const l = el('label', 'riza'); l.append(adsiz, el('span', '', 'Adım görünmesin, hatıram adsız yayımlansın. (Adınızı yalnız site yöneticisi görür.)')); kimlik.append(l); return; }
      kimlik.append(el('p', '', 'Hatıranız "İsimsiz bir İzmirli" olarak görünür; üye olmanız gerekmez.'));
      if (IZ.uyelik) kimlik.append(dugme('Adımla bırakmak istiyorum', '', () => IZ.uyelik.gerek(kimlikYaz, 'Hatıranızda adınız görünsün diye üye olun. Yazdıklarınız burada bekler.'), 'hatiraAdimla'));
    }
    kimlikYaz();
    f.append(tuzak, kimlik, riza, hata, is, bilgi);
    // Hatırası olan başkasıysa: soru, o yerin formunu açan bağlantıyla gönderilir
    const sor = el('div', 'hatiraSor'), sorDugme = dugme('Büyüğünüze sorun', 'paylas', () => {
      if (!yer.value) { hata.textContent = 'Önce bir yer seçin.'; yer.kutu.focus(); return; }
      const c = IZ.cevir || ((s) => s);
      K.baglantiPaylas(sorDugme, c('Bir hatıranız var mı?'), c(adi[yer.value] + ' deyince aklınıza ne geliyor? Bir hatıranızı yazar mısınız?'), soruAdresi(yer.value));
    });
    sor.append(el('p', '', 'Asıl hatıra dedenizde, ninenizde mi? Bu yeri ona soran bir bağlantı gönderin.'), sorDugme);
    f.append(sor);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const kisa = metin.value.trim().length < 10, yanlis = kisa ? metin : !yer.value ? yer : !kutu.checked ? kutu : null;
      [yer.kutu, metin].forEach((a) => a.removeAttribute('aria-invalid'));
      hata.textContent = yanlis === yer ? 'Hatıranın geçtiği yeri seçin.' : yanlis === metin ? 'Biraz daha anlatır mısınız? En az 10 harf olmalı.' : yanlis ? 'Göndermek için onay kutusunu işaretleyin.' : '';
      if (yanlis) { const a = yanlis === yer ? yer.kutu : yanlis; if (a !== kutu) a.setAttribute('aria-invalid', 'true'); a.focus(); return; }
      gonder.disabled = true;
      // Semt seçildiyse adı yazının başında durur; harita kaydı en yakın yerdedir
      const s = yer.semt, yazi = s && !duz(metin.value).includes(duz(s)) && metin.value.length + s.length + 2 <= EN_COK ? s + ': ' + metin.value.trim() : metin.value;
      try {
        const n = await iste('/gonder', { yer: yer.value, metin: yazi, adsiz: adsiz.checked, onay: true, tuzak: tuzak.value, yil: yil.value, kimden: kimden.value });
        const kayit = { id: n.id, silme: n.silme, yer: yer.value, metin: yazi, zaman: Date.now(), yil: yil.value, kimden: kimden.value };
        if (n.id) benimYaz(benim().concat(kayit));
        if (!n.silme && n.id && IZ.uyelik) IZ.uyelik.hatiraEkle(n.id);
        K.olay('hatira');
        const son = el('div', 'bultenTamam'), p = el('p');
        son.tabIndex = -1;
        if (n.bekliyor) p.append(el('b', '', n.neden), ' ', el('span', '', 'Hatıranız yöneticiye gitti; olduğu gibi ya da bazı kelimeleri yıldızlanarak yayımlanabilir.'));
        else p.append(el('b', '', 'Hatıranız deftere düştü.'), el('span', '', ' Okunduktan sonra burada ve yerin kartında görünecek. Teşekkürler!'));
        son.append(IZ.ikon('onay'), p);
        f.replaceWith(son);
        document.querySelectorAll('.hatiraBos').forEach((e) => { e.hidden = true; });
        // Yazan kendi hatırasını hemen görür; metin onaylanana kadar yalnız kendi tarayıcısında durur
        const ul = document.querySelector('.hatiralar');
        if (ul && n.id) ul.prepend(bekleyen(kayit));
        son.focus();
        if (IZ.ses && IZ.ses.tikla) IZ.ses.tikla('rozet');
      } catch (x) { hata.textContent = x.message; gonder.disabled = false; }
    });
    return f;
  }

  function ciz(g) {
    const bas = el('div'), durum = el('p', 'hatiraBos', 'Hatıralar geliyor…'), liste = el('ul', 'hatiralar'), yer = seciliYer;
    bas.append(el('p', 'kesfetGiris', 'Bu şehrin asıl haritası hatıralarda. İlk vapur, ilk buluşma, dedenizin gevrekçisi: bir yere küçük bir anı bırakın.'));
    // Kimin hazırladığı ve hatıranın önce okunduğu, yazmaya başlamadan görünür
    const kim = el('p', 'kesfetKaynak hatiraKimden'), site = el('a', 'ceviriYok', 'oncu.cc');
    site.href = 'https://oncu.cc'; site.target = '_blank'; site.rel = 'noopener';
    kim.append(el('span', '', 'Hazırlayan:'), ' ', site, '. ', el('span', '', 'Her hatıra yayımlanmadan önce okunur.'));
    bas.append(kim);
    const ac = dugme('Bir hatıra bırak', 'defter', () => { const f = form(), y = seciliYer || soruYer || S.secili(), s = soru; soru = soruYer = ''; ac.replaceWith(f); if (s) f.prepend(el('h3', 'hatiraSoru ceviriYok', s)); f.querySelector('textarea').focus(); }, 'zBasla');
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
      if (l.some((h) => h.ornek)) durum.hidden = false, durum.textContent = 'Örnek anıları biz yazdık; ne bırakabileceğinizi göstermek için. Asıl defteri siz dolduracaksınız.';
      const cikan = new Set(l.map((h) => h.id));
      if (benim().some((x) => x.metin && (cikan.has(x.id) || Date.now() - x.zaman > BEKLE))) benimYaz(benim().map((x) => (x.metin && (cikan.has(x.id) || Date.now() - x.zaman > BEKLE) ? { id: x.id, silme: x.silme } : x)));
      benim().filter((x) => x.metin && (!yer || x.yer === yer)).reverse().forEach((x) => liste.append(bekleyen(x)));
      // Bütün defterde birkaç örnek yeter; ötekiler kendi yerlerinin kartında durur
      let ornek = 0;
      l.filter((h) => !h.ornek || yer || ornek++ < 6).forEach((h) => liste.append(satir(h, !yer)));
    }).catch((e) => { durum.textContent = e.message; });
    if (hemenYaz) { hemenYaz = false; setTimeout(() => { if (ac.isConnected) ac.click(); }, 0); }
  }
  let hemenYaz = false, soru = '', soruYer = '';
  K.bolumEkle({ id: 'hatiralar', ad: 'Hatıra defteri', ciz });
  // İlk ekrandaki "Hatıralar" düğmesi: defter yalnız sunucusu olan kopyada vardır, düğme de o zaman görünür
  const anaDugme = document.getElementById('hatiralarDugme');
  if (anaDugme) {
    anaDugme.hidden = false;
    anaDugme.addEventListener('click', () => {
      const acik = !document.getElementById('kesfet').hidden && document.getElementById('sekme-hatiralar').getAttribute('aria-selected') === 'true';
      if (acik) K.kapa(); else { seciliYer = ''; K.ac('hatiralar'); }
    });
  }
  // Sekmeye elle dokunulunca bütün defter açılır
  document.getElementById('sekme-hatiralar').addEventListener('click', () => { if (seciliYer) { seciliYer = ''; K.ac('hatiralar'); } });

  function kartDugmesi(v, kutu) {
    const eski = kutu.querySelector('.hatiraDugme');
    if (eski) eski.remove();
    const n = sayilar[v.id];
    // O yere bırakılmış bir hatıra varsa kartta alıntı olarak durur
    const govde = kutu.parentNode, onceki = govde.querySelector('.kartHatira');
    if (onceki) onceki.remove();
    if (n || ornekler.has(v.id)) iste('/yer?id=' + encodeURIComponent(v.id)).then((c) => {
      const h = c.liste[0], s = S.secili();
      if (!h || !s || s.id !== v.id || govde.querySelector('.kartHatira')) return;
      const q = el('figure', 'kartHatira'), kim = el('figcaption', h.ornek ? 'ornekAni' : '', h.ornek ? 'Örnek anı, siteden' : h.ad || 'İsimsiz bir İzmirli');
      q.append(el('blockquote', h.ornek ? '' : 'ceviriYok', h.metin), kim, dokunma(h));
      kutu.before(q);
    }).catch(() => { /* kart alıntısız kalır */ });
    // Hatırası olan çoğu zaman bir büyüktür: soru, o yerin formunu açan bağlantıyla gönderilir
    const eskiSor = kutu.querySelector('.hatiraSorDugme');
    if (eskiSor) eskiSor.remove();
    const sor = dugme('Büyüğünüze sorun', 'paylas', () => {
      const c = IZ.cevir || ((s) => s);
      K.olay('buyugune-sor', { yer: v.id });
      K.baglantiPaylas(sor, c('Bir hatıranız var mı?'), c(v.ad + ' deyince aklınıza ne geliyor? Bir hatıranızı yazar mısınız?'), soruAdresi(v.id));
    }, 'hatiraSorDugme');
    sor.title = 'Bu yeri annenize, dedenize soran bir bağlantı gönderir';
    kutu.prepend(dugme(n ? 'Hatıralar (' + n + ')' : 'Bir hatıra bırak', 'defter', () => { seciliYer = v.id; hemenYaz = !n; K.ac('hatiralar'); }, 'hatiraDugme'), sor);
  }
  const kartEkle = IZ.gurur.kartEkle;
  IZ.gurur.kartEkle = (v, kutu) => { kartEkle(v, kutu); kartDugmesi(v, kutu); };
  IZ.hatira = { ac: () => { seciliYer = ''; K.ac('hatiralar'); }, benim: (id) => benim().some((x) => x.id === id), yaz: (s, y) => { seciliYer = ''; soru = s || ''; soruYer = y in adi ? y : ''; hemenYaz = true; K.ac('hatiralar'); } };
  // #sor=saat-kulesi: birinin gönderdiği soru, o yerin formuyla açılır. #hatira=saat-kulesi: yer sayfasındaki "Bir hatıra bırak", soru başlığı olmadan aynı formu açar
  function sorudanAc() {
    const y = /^#(sor|hatira)=([\w-]+)$/.exec(location.hash);
    if (!y || !(y[2] in adi)) return;
    const c = IZ.cevir || ((s) => s);
    IZ.hatira.yaz(y[1] === 'sor' ? c('Size soruluyor: ' + adi[y[2]] + ' deyince aklınıza ne geliyor?') : '', y[2]);
    history.replaceState(null, '', location.pathname + location.search);
  }
  window.addEventListener('hashchange', sorudanAc);
  sorudanAc();
  if (location.hash === '#hatiralar') K.ac('hatiralar'); // bu dosya, adres okunduktan sonra yüklenir
  const acikKart = () => { if (S.secili()) kartDugmesi(S.secili(), document.getElementById('kartBaglantilar')); };
  acikKart();
  iste('/ozet').then((n) => { sayilar = n.sayilar || {}; ornekler = new Set((n.son || []).filter((h) => h.ornek).map((h) => h.yer)); S.yerler.forEach((y) => y.etiket.classList.toggle('hatirali', !!sayilar[y.veri.id])); acikKart(); }).catch(() => { /* kart düğmesi sayısız kalır */ });
})();
