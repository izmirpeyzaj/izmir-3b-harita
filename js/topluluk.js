// Topluluk: ana ekranın üstünde iki ayrı kutu (Son hatıralar ve Sohbet, son üçer yazıyla); sağ üstte profil resmi ve menüsü.
// Sunucusu hatira/ klasöründedir. Sunucusu olmayan kopyalarda (file://, GitHub Pages) hiçbiri eklenmez.
(function () {
  'use strict';
  const IZ = window.IZ, S = IZ && IZ.sahne, K = IZ && IZ.kesfet;
  if (!S || !K) return;
  IZ.AYAR = IZ.AYAR || {};
  const adres = IZ.AYAR.hatira !== undefined ? IZ.AYAR.hatira : location.hostname === 'izmir.cloud' ? '/hatira-api' : '';
  if (!adres) return;
  const { el, dugme, oku, yaz } = K, EN = document.documentElement.lang === 'en', EN_COK = 200, SON = 50, KUCUK = 'izmir-sohbet-kucuk', GIZLI = 'izmir-sohbet-adsiz';
  const adi = {};
  S.yerler.forEach((y) => { adi[y.veri.id] = y.veri.ad; });

  async function iste(yol, veri) {
    let y, n;
    try {
      y = await fetch(adres + yol, veri ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(veri) } : { cache: 'no-store' });
      n = await y.json();
    } catch (e) { throw new Error('Şu an ulaşılamıyor. Biraz sonra yeniden deneyin.'); }
    if (!y.ok) { if (y.status === 401 && ben) { ben = null; uyeYaz(); } throw new Error(n.hata || 'Şu an ulaşılamıyor. Biraz sonra yeniden deneyin.'); }
    return n;
  }

  // ---------- Üyelik ----------
  let ben = null, hatiralar = [], sonraki = null;
  const pencere = el('dialog'), uyeDugme = el('button');
  pencere.id = 'uyelik';
  pencere.setAttribute('aria-labelledby', 'uyelikBaslik');
  pencere.addEventListener('keydown', (e) => e.stopPropagation());
  pencere.addEventListener('click', (e) => { if (e.target === pencere) pencere.close(); });
  pencere.addEventListener('close', () => { sonraki = null; });
  document.body.append(pencere);
  // ---------- Profil resmi: sağ üstte, dil düğmesinin yanında; dik telefonda başlıkta ----------
  const rozet = el('i', 'pRozet'), menu = el('div', 'panel');
  uyeDugme.id = 'profilDugme'; uyeDugme.type = 'button'; menu.id = 'profilMenu'; menu.hidden = true;
  menu.setAttribute('role', 'group'); menu.setAttribute('aria-label', 'Profil');
  const fotoYolu = (k) => adres + '/foto?k=' + encodeURIComponent(k);
  // Fotoğraf yoksa adın baş harfi, ad da yoksa kişi simgesi
  function resim(ad, k, sinif) {
    const r = el('span', 'pResim ceviriYok ' + (sinif || ''));
    r.setAttribute('aria-hidden', 'true');
    const bos = () => { if (ad) { r.textContent = [...ad][0].toLocaleUpperCase('tr'); r.dataset.renk = [...ad].reduce((t, h) => t + h.codePointAt(0), 0) % 5; } else r.replaceChildren(IZ.ikon('kisi')); };
    if (!k) { bos(); return r; }
    const i = el('img'); i.alt = ''; i.src = fotoYolu(k); i.addEventListener('error', bos); r.append(i);
    return r;
  }
  function uyeYaz(yalnizSayi) {
    const n = ben && ben.bekleyen, ad = ben ? n ? 'Panelde kararınızı bekleyen yazılar var' : 'Profil ve ayarlar' : 'Üye olun ya da giriş yapın';
    rozet.textContent = n || ''; rozet.hidden = !n;
    uyeDugme.title = ad; uyeDugme.setAttribute('aria-label', ad);
    if (ben) uyeDugme.setAttribute('aria-expanded', String(!menu.hidden)); else { uyeDugme.removeAttribute('aria-expanded'); menuKapat(); }
    if (yalnizSayi) return;
    uyeDugme.replaceChildren(resim(ben && ben.ad, ben && ben.foto), rozet);
    yazmaYeri();
  }
  const dik = window.matchMedia('(max-width: 720px) and (orientation: portrait)');
  const profilYeri = () => { menuKapat(); if (dik.matches) document.getElementById('solBaslik').insertBefore(uyeDugme, document.getElementById('listeDugme')); else document.getElementById('dilDugme').after(uyeDugme); };
  function menuKapat() { menu.hidden = true; if (ben) uyeDugme.setAttribute('aria-expanded', 'false'); }
  function menuAc() {
    const hata = el('p', 'formHata'), bas = el('div', 'pBas'), ad = el('div'), satirlar = [];
    const islem = (yazi, simge, f, sinif) => dugme(yazi, simge, async (b) => { b.disabled = true; hata.textContent = ''; try { await f(); } catch (h) { hata.textContent = h.message; } b.disabled = false; }, sinif), cikildi = () => { ben = null; hatiralar = []; uyeYaz(); };
    ad.append(el('b', 'ceviriYok', ben.ad), el('small', '', ben.engel || (ben.fotoBekliyor ? 'Fotoğrafınız onay bekliyor; şimdilik yalnız siz görüyorsunuz.' : ben.yonetici ? 'Yönetici' : 'Üye')));
    bas.append(resim(ben.ad, ben.foto, 'buyuk'), ad);
    if (ben.yonetici) {
      const a = el('a'); a.href = adres + '/yonetim'; a.target = '_blank'; a.rel = 'noopener';
      a.append(IZ.ikon('ayar'), el('span', '', 'Yönetim panelini aç')); if (ben.bekleyen) a.append(el('i', 'pRozet', ben.bekleyen));
      satirlar.push(a);
    }
    satirlar.push(dugme(ben.foto ? 'Fotoğrafı değiştir' : 'Profil fotoğrafı ekle', 'kamera', () => { menuKapat(); fotoSec(); }));
    if (ben.foto) satirlar.push(islem('Fotoğrafı kaldır', 'kapat', async () => { await iste('/uye/foto-sil', { tamam: true }); ben.foto = ben.fotoBekliyor = undefined; uyeYaz(); menuAc(); tazele().catch(() => {}); }));
    satirlar.push(islem('Çıkış yap', 'dis', async () => { await iste('/uye/cik', { tamam: true }); cikildi(); }),
      islem('Üyeliğimi sil', '', async () => { if (!window.confirm('Üyeliğiniz, sohbet iletileriniz ve bütün hatıralarınız silinsin mi? Geri alınamaz.')) return; await iste('/uye/sil', { tamam: true }); cikildi(); }, 'pSil'));
    hata.setAttribute('role', 'alert');
    menu.replaceChildren(bas, ...satirlar, hata);
    const r = uyeDugme.getBoundingClientRect();
    menu.style.top = r.bottom + 10 + 'px'; menu.style.right = Math.max(8, Math.min(window.innerWidth - r.right, window.innerWidth - 288)) + 'px';
    menu.hidden = false; uyeDugme.setAttribute('aria-expanded', 'true');
  }
  uyeDugme.addEventListener('click', () => { if (!ben) uyelikAc(); else if (menu.hidden) menuAc(); else menuKapat(); });
  window.addEventListener('pointerdown', (e) => { if (!menu.hidden && !e.target.closest('#profilMenu, #profilDugme')) menuKapat(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { menuKapat(); uyeDugme.focus(); } });
  window.addEventListener('resize', menuKapat);
  // Fotoğraf tarayıcıda kareye kırpılıp küçültülür; asıl dosya hiçbir yere gitmez
  function fotoSec() {
    const g = el('input', 'pDosya'), tus = el('label', 'pSec', 'Fotoğraf seç'), kare = document.createElement('canvas'), [r, k] = tik('Fotoğrafımın, yönetici onayladıktan sonra sohbette adımın yanında herkese açık görünmesine ve aydınlatma metninde yazan sunucuda saklanmasına açık rıza veriyorum.');
    let hazirMi = false;
    kare.width = kare.height = 192; kare.className = 'pKare'; kare.hidden = true;
    g.type = 'file'; g.accept = 'image/*'; g.id = tus.htmlFor = 'profilDosya';
    const f = form([kare, g, tus, r], 'Fotoğrafı yükle', async () => {
      if (!hazirMi) throw new Error('Önce bir fotoğraf seçin.');
      if (!k.checked) throw new Error('Yüklemek için onay kutusunu işaretleyin.');
      const n = await iste('/uye/foto', { foto: kare.toDataURL('image/jpeg', 0.85).split(',')[1], onay: true });
      ben.foto = n.foto; ben.fotoBekliyor = n.bekliyor || undefined; uyeYaz(); tazele().catch(() => {});
      sayfa(n.bekliyor ? 'Fotoğrafınız yöneticide' : 'Fotoğrafınız hazır', el('p', '', n.bekliyor ? 'Onaylanınca sohbette adınızın yanında görünecek. O zamana dek yalnız siz görürsünüz.' : 'Artık sohbette adınızın yanında görünüyor.'), form([], 'Tamam', async () => pencere.close()));
    });
    g.addEventListener('change', async () => {
      const d = g.files[0], hata = f.querySelector('.formHata');
      if (!d) return;
      hata.textContent = '';
      try {
        const i = await createImageBitmap(d), b = Math.min(i.width, i.height), c = kare.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(0, 0, 192, 192); c.imageSmoothingQuality = 'high';
        c.drawImage(i, (i.width - b) / 2, (i.height - b) / 2, b, b, 0, 0, 192, 192); i.close();
        hazirMi = true; kare.hidden = false; tus.textContent = 'Başka fotoğraf seç';
      } catch (h) { hata.textContent = 'Bu dosya açılamadı. JPG ya da PNG seçin.'; }
    });
    sayfa('Profil fotoğrafınız', el('p', '', 'Kare biçiminde kırpılır. Yalnız size ait ya da kullanma hakkınız olan bir resim yükleyin.'), f, metinBagi());
  }
  async function benAl() { const n = await iste('/uye/ben'); ben = n.uye; hatiralar = n.hatiralar || []; uyeYaz(); if (hazir) tazele().catch(() => {}); if (ben && ben.uyari) uyar(); }
  // Yöneticinin düğmesinde, panelde bekleyenlerin sayısı durur
  setInterval(() => { if (ben && ben.yonetici && !document.hidden) iste('/uye/ben').then((n) => { if (ben && n.uye) { ben.bekleyen = n.uye.bekleyen; uyeYaz(true); } }, () => {}); }, 60000);
  function uyar() { // yöneticinin uyarısı bir kez gösterilir
    if (S.oyunAktif || pencere.open) return;
    sayfa('Yöneticiden bir uyarı', el('p', '', 'Yazdığınız bir söz kurallara uymadığı için yayımlanmadı. Yeniden olursa yazmanız durdurulabilir.'), form([], 'Anladım', async () => { await iste('/uye/uyari', { tamam: true }); ben.uyari = 0; pencere.close(); }));
  }
  function sayfa(baslik, ...ic) {
    const h = el('h2', '', baslik), kapat = el('button', 'uyelikKapat', '×');
    h.id = 'uyelikBaslik';
    kapat.type = 'button'; kapat.setAttribute('aria-label', 'Kapat'); kapat.addEventListener('click', () => pencere.close());
    pencere.replaceChildren(kapat, h, ...ic);
    if (!pencere.open) pencere.showModal();
  }
  let no = 0;
  function alan(yazi, ozellik) {
    const e = el('label', 'alanAdi', yazi), a = Object.assign(el('input', 'alan'), ozellik);
    a.id = e.htmlFor = 'uyelik' + ++no;
    return [e, a];
  }
  function tik(yazi) { const l = el('label', 'riza'), k = el('input'); k.type = 'checkbox'; l.append(k, el('span', '', yazi)); return [l, k]; }
  function form(parcalar, dugmeYazi, islem, ekDugme) {
    const f = el('form'), hata = el('p', 'formHata'), is = el('div', 'kesfetIs'), git = el('button', 'ana', dugmeYazi);
    f.noValidate = true; git.type = 'submit'; hata.setAttribute('role', 'alert');
    is.append(git); if (ekDugme) is.append(ekDugme);
    f.append(...parcalar, hata, is);
    f.addEventListener('submit', async (e) => { e.preventDefault(); if (git.disabled) return; hata.textContent = ''; git.disabled = true; try { await islem(); } catch (h) { hata.textContent = h.message; } git.disabled = false; });
    return f;
  }
  function metinBagi() { const p = el('p', 'kesfetKaynak'), a = el('a', '', 'Aydınlatma metni'); a.href = 'gizlilik.html'; a.target = '_blank'; a.rel = 'noopener'; p.append(a); return p; }
  function uyelikAc(neden) {
    if (ben) return menuAc();
    const [e, posta] = alan('E-posta adresiniz', { type: 'email', autocomplete: 'email', maxLength: 254 }), tuzak = el('input');
    tuzak.name = 'website'; tuzak.tabIndex = -1; tuzak.autocomplete = 'off'; tuzak.hidden = true;
    posta.value = uyelikAc.posta || '';
    // E-postanın ne için istendiği, adres yazılmadan önce görünür
    const bilgi = el('ul', 'uyeBilgi');
    ['E-postanıza yalnız giriş kodu gelir; bülteni ayrıca isterseniz o da gelir.', 'Adresiniz sitede görünmez.', 'Üyeliğinizi dilediğiniz an profil menüsünden silebilirsiniz.'].forEach((x) => bilgi.append(el('li', '', x)));
    sayfa('Üye olun ya da giriş yapın', el('p', '', neden || 'Şifre yok. E-postanıza altı haneli bir kod göndeririz, onu yazınca içeridesiniz.'), bilgi, form([e, posta, tuzak], 'Kod gönder', async () => {
      uyelikAc.posta = posta.value.trim();
      await iste('/uye/kod', { posta: uyelikAc.posta, tuzak: tuzak.value });
      kodSor();
    }), metinBagi());
    posta.focus();
  }
  async function girildi(yeni) {
    await benAl();
    K.olay(yeni ? 'uye-oldu' : 'giris');
    const git = sonraki;
    pencere.close();
    if (git) git(); else sohbetAc();
  }
  function kodSor() {
    const [e, kod] = alan('Altı haneli kod', { type: 'text', inputMode: 'numeric', autocomplete: 'one-time-code', maxLength: 7 }), p = el('p', '', ''), posta = uyelikAc.posta;
    kod.classList.add('kodAlani');
    p.append(el('b', 'ceviriYok', posta), el('span', '', ' adresine bir kod gönderdik. Birkaç dakikada gelmezse istenmeyen klasörüne bakın.'));
    sayfa('Kodunuz e-postanızda', p, form([e, kod], 'Devam et', async () => {
      const n = await iste('/uye/gir', { posta, kod: kod.value });
      if (n.yeni) adSor(posta, kod.value); else await girildi();
    }, dugme('Başka adres ya da yeni kod', '', () => uyelikAc())));
    kod.focus();
  }
  function adSor(posta, kod) {
    const [e, ad] = alan('Görünecek adınız', { type: 'text', autocomplete: 'nickname', maxLength: 20 }), kural = el('p', 'kesfetKaynak', 'Hatıralarınızda ve sohbette bu ad görünür. Soyadınızı yazmanız gerekmez.');
    const [r1, k1] = tik('Adımın, sohbet iletilerimin ve yayımlanan hatıralarımın bu sitede herkese açık görünmesine ve bilgilerimin aydınlatma metninde yazan sunucularda saklanmasına açık rıza veriyorum.');
    const [r2, k2] = tik('18 yaşından büyüğüm. Küfür, hakaret, reklam ve kişisel bilgi yazmayacağım; yazarsam engellenebileceğimi biliyorum.');
    const [r3, k3] = tik('Haftalık İzmir bültenini de istiyorum (isteğe bağlı).');
    sayfa('Aramıza hoş geldiniz', form([e, ad, kural, r1, r2, r3], 'Üyeliğimi tamamla', async () => {
      await iste('/uye/gir', { posta, kod, ad: ad.value, onay: k1.checked && k2.checked, bulten: k3.checked });
      if (k3.checked && IZ.bulten) IZ.bulten.kaydoldu();
      await girildi(true);
    }), metinBagi());
    ad.focus();
  }
  function gerek(islem, neden) { if (ben) return islem(); uyelikAc(neden); sonraki = islem; }

  // ---------- Kutu ----------
  let iletiler = [];
  const kutu = el('div'), hKart = el('section', 'panel tKart tHatiraKart'), sKart = el('section', 'panel tKart tSohbetKart'), bas = el('div', 'tBas'), onizleme = el('button', 'tOnizleme ceviriYok'), sohbet = el('div', 'tSohbet'), liste = el('ol', 'tListe ceviriYok'), alt = el('div', 'tAlt');
  kutu.id = 'topluluk';
  hKart.setAttribute('aria-label', 'Son hatıralar'); sKart.setAttribute('aria-label', 'Sohbet');
  const kisi = el('small', 'tKisi'), okunmamis = el('i', 'tYeni'), katla = dugme('Gizle', '', () => { if (kutu.classList.contains('acik')) kucult(); else katlaYaz(!kutu.classList.contains('kapali'), true); }, 'tKatla');
  const baslik = dugme('Sohbet', 'sohbet', () => { if (sKart.classList.contains('kapali') && !soruKutu.hidden && !(oyum && oyum.d === yok.donem)) { katlaYaz(false, true); const b = soruKutu.querySelector('button'); if (b) b.focus({ preventScroll: true }); } else sohbetAc(); }, 'tBaslik'); // kapalı kartta soru yazıyorsa dokununca oy düğmeleri çıkar
  okunmamis.hidden = true;
  baslik.append(okunmamis);
  bas.append(baslik, kisi, katla);
  onizleme.type = 'button';
  onizleme.addEventListener('click', () => sohbetAc());
  liste.setAttribute('role', 'log'); liste.setAttribute('aria-label', 'Sohbet'); liste.tabIndex = 0;
  sohbet.append(liste, alt);
  sohbet.hidden = true;
  sKart.append(bas, onizleme, sohbet);
  // Son hatıralar: kendi başlığı, kendi satırları, kendi "Gizle" düğmesi
  const dar = matchMedia('(max-width: 720px), (max-height: 480px)'); // telefonda aynı anda yalnız biri açık durur
  const hBas = el('div', 'tBas'), hListe = el('div', 'tOnizleme ceviriYok'), H_KUCUK = 'izmir-hatira-kucuk';
  const hKatla = dugme('Gizle', '', () => hKatlaYaz(!hKart.classList.contains('kapali'), true), 'tKatla'), hatirayaGit = () => { kucult(); if (IZ.hatira) IZ.hatira.ac(); else K.ac('hatiralar'); };
  function hKatlaYaz(kapali, kaydet) { hKart.classList.toggle('kapali', kapali); hKatla.querySelector('span').textContent = kapali ? 'Göster' : 'Gizle'; if (kaydet) { yaz('localStorage', H_KUCUK, kapali ? '1' : '0'); if (!kapali && dar.matches) katlaYaz(true, true); } }
  hBas.append(dugme('Son hatıralar', 'defter', hatirayaGit, 'tBaslik'), hKatla);
  hKart.append(hBas, hListe);
  // Defter boşken sitenin etiketli örnek anıları görünür; her gün başkaları. Gerçek hatıralar hep önce gelir.
  const SATIR = 3, GUN_NO = Math.floor((Date.now() + 10800000) / 86400000), DUYURULAN = 'izmir-hatira-yayinda';
  const H_SORULAR = [['İlk vapura kiminle bindiniz?', 'Who was with you on your first ferry ride?', 'karsiyaka-iskele'], ['Saat Kulesi\'nin altında kiminle buluştunuz?', 'Who did you meet under the Clock Tower?', 'saat-kulesi'], ['Eski Fuar\'dan aklınızda ne kaldı?', 'What do you remember of the old İzmir Fair?', 'kulturpark'],
    ['Kordon\'da hangi gün batımını unutamıyorsunuz?', 'Which sunset on the Kordon can\'t you forget?', 'birinci-kordon'], ['Kemeraltı\'na ilk kiminle gittiniz?', 'Who first took you to Kemeraltı?', 'kemeralti'], ['Basmane\'den ilk nereye gittiniz?', 'Where did your first train from Basmane take you?', 'basmane-gari'],
    // Semtlere, işe ve sofraya dair sorular; merkez dışındaki ilçeler de sorulur. Yeri boş olan soruda yeri yazan seçer.
    ['Karşıyaka Çarşısı\'nda en çok nereye uğrardınız?', 'Where did you always stop in Karşıyaka\'s market street?', 'karsiyaka-carsisi'], ['İlk maça kiminle gittiniz?', 'Who took you to your first match?', 'alsancak-mustafa-denizli-stadyumu'],
    ['Mahallenizin bakkalını nasıl hatırlıyorsunuz?', 'How do you remember your neighbourhood grocer?', ''], ['Ailenizden kim hangi fabrikada çalıştı?', 'Who in your family worked at which factory?', ''],
    ['Teleferiğe ilk bindiğiniz günü hatırlıyor musunuz?', 'Do you remember your first cable car ride?', 'teleferik'], ['Ekmeği hangi fırından alırdınız?', 'Which bakery did your bread come from?', ''],
    ['Bornova Büyük Park\'ta kimlerle otururdunuz?', 'Who did you sit with in Bornova\'s Büyük Park?', 'buyuk-park'], ['İzmir\'e ilk geldiğiniz gün nasıldı?', 'What was your first day in İzmir like?', ''],
    ['Tire Pazarı\'ndan eve ne götürürdünüz?', 'What did you bring home from the Tire market?', 'tire-pazari'], ['Foça\'da denize ilk nerede girdiniz?', 'Where did you first swim in Foça?', 'foca'],
    ['Bostanlı sahilinde akşamlar nasıl geçerdi?', 'What were evenings like on the Bostanlı shore?', 'bostanli'], ['Çeşme\'ye ilk kez nasıl gittiniz?', 'How did you first get to Çeşme?', 'cesme-kalesi'],
    ['Ege Üniversitesi\'nde ilk gününüz nasıldı?', 'What was your first day at Ege University like?', 'ege-universitesi']];
  const H_SORU = H_SORULAR[GUN_NO % H_SORULAR.length];
  const onSatir = (kim, metin, sinif) => { const p = el('span', 'tSatir ' + (sinif || '')); p.append(el('b', '', kim), ' ' + metin.replace(/\n/g, ' ')); return p; };
  const hOzet = el('small', 'tOzet ceviriYok', H_SORU[EN ? 1 : 0]), sOzet = el('small', 'tOzet ceviriYok');
  hBas.querySelector('.tBaslik').append(hOzet);
  const hatiraYaz = () => { kucult(); if (IZ.hatira) IZ.hatira.yaz(H_SORU[EN ? 1 : 0], H_SORU[2]); };
  const duyurulan = () => { try { return JSON.parse(oku('localStorage', DUYURULAN) || '[]'); } catch (e) { return []; } };
  function hatiraCiz(l) {
    const satir = (ic, islem) => { const b = el('button', 'tTek'); b.type = 'button'; b.append(ic); b.addEventListener('click', islem); return b; };
    l = l.filter((h) => adi[h.yer]);
    const gercek = l.filter((h) => !h.ornek), ornek = l.filter((h) => h.ornek), eski = duyurulan(), benimki = (h) => hatiralar.includes(h.id) || (IZ.hatira && IZ.hatira.benim(h.id));
    const yeni = gercek.find((h) => benimki(h) && !eski.includes(h.id)), sec = (yeni ? [yeni] : []).concat(gercek.filter((h) => h !== yeni)).slice(0, SATIR);
    for (let i = 0; sec.length < SATIR && i < ornek.length; i++) sec.push(ornek[(GUN_NO * SATIR + i) % ornek.length]);
    hListe.replaceChildren(...sec.map((h) => {
      const p = onSatir(adi[h.yer], h.ornek && IZ.cevir ? IZ.cevir(h.metin) : h.metin);
      if (h === yeni) p.querySelector('b').after(' ', el('i', 'tEtiket yeni', EN ? 'Your memory is live' : 'Hatıranız yayında')); else if (h.ornek) p.querySelector('b').after(' ', el('i', 'tEtiket', EN ? 'Example' : 'Örnek'));
      return satir(p, () => { if (h === yeni) yaz('localStorage', DUYURULAN, JSON.stringify(eski.concat(h.id).slice(-50))); kucult(); S.sec(h.yer); }); // yazının yerine uçar; hatıra kartta durur
    }), satir(el('span', 'tKatil', H_SORU[EN ? 1 : 0]), hatiraYaz));
    if (gercek.length) hOzet.textContent = adi[sec[0].yer] + ': ' + sec[0].metin.replace(/\n/g, ' ');
  }
  const hatiraAl = () => iste('/ozet').then((n) => hatiraCiz(n.son || []), () => {});
  hatiraCiz([]); setTimeout(hatiraAl, 0); setInterval(() => { if (!document.hidden) hatiraAl(); }, 300000);
  // ---------- İzmir'e soruyoruz: tek dokunuşluk, üyelik istemeyen soru ----------
  const soruKutu = el('div', 'tSoruKutu ceviriYok'), OY = 'izmir-soru', dilde = (x) => x[EN ? 'en' : 'tr'];
  let yok = null, oyum = null;
  try { oyum = JSON.parse(oku('localStorage', OY) || 'null'); } catch (e) { /* bozuk kayıt */ }
  soruKutu.hidden = true;
  baslik.append(sOzet);
  function soruCiz(odak, not) {
    soruKutu.hidden = !yok || !yok.acik; ozetYaz();
    if (soruKutu.hidden) return;
    const baslikS = el('b', 'tSoruAd', EN ? 'We ask İzmir' : 'İzmir\'e soruyoruz'), soru = el('p', '', dilde(yok.soru)), sik = el('div', 'tSiklar'), verdi = oyum && oyum.d === yok.donem, top = yok.n[0] + yok.n[1];
    baslikS.id = 'tSoruAd'; soruKutu.setAttribute('role', 'group'); soruKutu.setAttribute('aria-labelledby', 'tSoruAd');
    if (!verdi) sik.append(...yok.siklar.map((x, i) => { const b = el('button', '', dilde(x)); b.type = 'button'; b.addEventListener('click', () => oyVer(i, sik)); return b; }));
    else {
      sik.classList.add('sonuc'); sik.setAttribute('role', 'status'); sik.tabIndex = -1;
      sik.append(...yok.siklar.map((x, i) => { const s = el('span', oyum.s === i ? 'benim' : ''), pay = top ? yok.n[i] / top : 0; s.style.setProperty('--pay', Math.round(pay * 100) + '%'); s.append(el('span', '', (oyum.s === i ? '✓ ' : '') + dilde(x)), el('b', '', top >= 20 ? (EN ? '' : '%') + Math.round(pay * 100) + (EN ? '%' : '') : String(yok.n[i]))); return s; }));
    }
    const alti = el('small', '', not || (!verdi ? (EN ? 'No sign-up, one tap' : 'Üyelik gerekmez, bir dokunuş yeter') : top <= 1 ? (EN ? 'Yours is the first vote.' : 'İlk oy sizden.') : top + (EN ? ' votes' : ' oy')));
    if (verdi && !not) { const a = el('button', '', EN ? 'Tell us why in the chat' : 'Nedenini sohbette anlatın'); a.type = 'button'; a.addEventListener('click', () => { K.olay('soru-sohbet'); sohbetAc(true); }); alti.append(' · ', a);
      // Oy veren, aynı soruyu hazır mesajla bir arkadaşına sorar; bağlantı (#soru) bu kutuyu açar
      const s = el('button', '', EN ? 'Ask a friend' : 'Arkadaşınıza sorun'); s.type = 'button';
      s.addEventListener('click', () => { K.olay('soru-sor'); K.waGonder(dilde(yok.soru) + (EN ? ' I said "' + dilde(yok.siklar[oyum.s]) + '". You? ' : ' Ben "' + dilde(yok.siklar[oyum.s]) + '" dedim, sen? ') + K.SITE + (EN ? '?dil=en' : '') + '#soru'); });
      const sor = el('span', 'tSoruSor'); sor.append(s); alti.append(sor);
    }
    soruKutu.replaceChildren(baslikS, soru, sik, alti);
    if (odak) sik.focus({ preventScroll: true });
  }
  async function oyVer(i, sik) {
    sik.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    try { const n = await iste('/yoklama', { donem: yok.donem, sik: i }); yok.n = n.n; oyum = { d: yok.donem, s: i }; yaz('localStorage', OY, JSON.stringify(oyum)); soruCiz(true); K.olay('soru-oy'); if (IZ.ses && IZ.ses.tikla) IZ.ses.tikla('rozet'); }
    catch (h) { if (/değişti/.test(h.message)) await soruAl(); soruCiz(false, EN ? 'That did not go through. Please try again later.' : h.message); }
  }
  // #soru: bağlantıyla gelen için kapalı kart açılır, soru hazır olunca şıklara odaklanılır
  let soruAcilsin = false;
  function soruyuAc() {
    if (!yok) { soruAcilsin = true; return; }
    soruAcilsin = false;
    if (!yok.acik) return;
    if (sKart.classList.contains('kapali')) katlaYaz(false, true);
    const b = soruKutu.querySelector('.tSiklar button, .tSiklar.sonuc');
    if (b) b.focus({ preventScroll: true });
  }
  const soruAl = () => iste('/yoklama').then((n) => { yok = n; soruCiz(); if (soruAcilsin) soruyuAc(); }, () => {});
  // Kapalı şeritte yalnız son iki günün iletisi durur; eski ileti sessiz odayı boş gösterir
  function ozetYaz() { const m = iletiler[iletiler.length - 1], taze = m && Date.now() - m.zaman < 2 * 86400000; sOzet.textContent = yok && yok.acik && !(oyum && oyum.d === yok.donem) ? dilde(yok.soru) : taze ? (m.ad || YAZI.adsiz) + ': ' + m.metin.replace(/\n/g, ' ') : EN ? 'Say hello' : 'Bir selam verin'; }
  bas.after(soruKutu);
  kutu.append(hKart, sKart);
  if (window.ResizeObserver) new ResizeObserver(() => document.body.style.setProperty('--topluY', kutu.offsetHeight + 'px')).observe(kutu);
  kutu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (kutu.classList.contains('acik')) { kucult(); baslik.focus({ preventScroll: true }); } } else e.stopPropagation(); }); // yazarken harita kıpırdamasın
  document.body.append(kutu);

  let dahasi = false, eskiAcik = false, acik = true, hazir = false, yeniSayisi = 0;
  function katlaYaz(kapali, kaydet) {
    kutu.classList.toggle('kapali', kapali); sKart.classList.toggle('kapali', kapali);
    katla.querySelector('span').textContent = kapali ? 'Göster' : 'Gizle';
    if (kaydet) { yaz('localStorage', KUCUK, kapali ? '1' : '0'); if (!kapali && dar.matches) hKatlaYaz(true, true); }
    if (!kapali) sayacYaz(0);
  }
  function sayacYaz(n) { yeniSayisi = n; okunmamis.hidden = !n; okunmamis.textContent = n > 99 ? '99+' : n; }
  function onizlemeCiz() {
    const son = iletiler.slice(-SATIR);
    onizleme.replaceChildren(...son.map((m) => onSatir(m.ad || YAZI.adsiz, m.metin)), el('span', 'tKatil', EN ? 'Join the chat' : 'Sohbete katıl'));
    ozetYaz();
  }
  const saat = (t) => { const d = new Date(t), bugun = new Date().toDateString() === d.toDateString(); return d.toLocaleString(EN ? 'en-GB' : 'tr-TR', bugun ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
  const YAZI = EN ? { sil: 'Delete', bildir: 'Report', engelle: 'Block for a day', bildirildi: 'Reported, thank you', soru: 'Delete this message?', engelSoru: ' will not be able to write for a day. Continue?', y: 'Moderator', islem: 'Message options', adsiz: 'Anonymous', dahasi: 'Load older messages' }
    : { sil: 'Sil', bildir: 'Bildir', engelle: '1 gün engelle', bildirildi: 'Bildirildi, teşekkürler', soru: 'Bu ileti silinsin mi?', engelSoru: ' bir gün yazamayacak. Engellensin mi?', y: 'Yönetici', islem: 'İleti seçenekleri', adsiz: 'İsimsiz', dahasi: 'Daha fazla yükle' };
  function iletiSatiri(m) {
    const li = el('li'), u = el('div', 'tKim'), isler = el('div', 'tIs'), secenek = el('button', 'tSecenek', '⋯'), benimki = ben && (m.b || ben.ad === m.ad);
    li.dataset.id = m.id;
    li.classList.toggle('benim', !!benimki);
    u.append(resim(m.ad, m.foto, 'kucuk'), el('b', '', m.ad || YAZI.adsiz));
    if (m.y) u.append(el('em', '', YAZI.y));
    u.append(el('small', '', saat(m.zaman)), secenek);
    secenek.type = 'button'; secenek.setAttribute('aria-label', YAZI.islem); secenek.setAttribute('aria-expanded', 'false');
    isler.hidden = true;
    secenek.addEventListener('click', () => { isler.hidden = !isler.hidden; secenek.setAttribute('aria-expanded', String(!isler.hidden)); });
    const is = (yazi, islem) => isler.append(dugme(yazi, '', async (b) => { b.disabled = true; try { await islem(b); } catch (h) { iletiYaz(h.message); b.disabled = false; } }));
    if (benimki) is(YAZI.sil, async (b) => { if (window.confirm(YAZI.soru)) await iste('/sohbet/sil', { id: m.id }); else b.disabled = false; });
    else {
      is(YAZI.bildir, (b) => { b.disabled = false; return gerek(async () => { await iste('/sohbet/bildir', { id: m.id }); b.disabled = true; b.querySelector('span').textContent = YAZI.bildirildi; }); });
      if (ben && ben.yonetici) {
        is(YAZI.sil, () => iste('/yonetim/mesaj', { id: m.id, is: 'sil' }));
        if (!m.y) is(YAZI.engelle, async (b) => { if (window.confirm((m.ad || YAZI.adsiz) + YAZI.engelSoru)) { await iste('/yonetim/uye', { mesaj: m.id, is: 'engelle', sure: 'gun', neden: m.metin.slice(0, 80) }); await iste('/yonetim/mesaj', { id: m.id, is: 'sil' }); } else b.disabled = false; });
      }
    }
    li.append(u, el('p', '', m.metin));
    if (m.yer && adi[m.yer]) li.append(dugme(adi[m.yer], 'genis', () => { if (window.innerWidth <= 720) kucult(); S.sec(m.yer); }, 'tYer'));
    li.append(isler);
    return li;
  }
  const dipte = () => liste.scrollHeight - liste.scrollTop - liste.clientHeight < 60;
  // İlk açılışta son 50 ileti durur; eskiler istenince ellişer gelir
  const eskiDugme = dugme(YAZI.dahasi, '', async (b) => {
    if (!iletiler.length) return;
    b.disabled = true;
    try {
      const n = await iste('/sohbet?once=' + iletiler[0].id), var_ = new Set(iletiler.map((m) => m.id)), l = n.liste.filter((m) => !var_.has(m.id)), boy = liste.scrollHeight, yer = liste.scrollTop;
      eskiAcik = true; dahasi = n.dahasi; iletiler = l.concat(iletiler);
      eskiSatir.after(...l.map(iletiSatiri)); eskiSatir.hidden = !dahasi;
      liste.scrollTop = yer + liste.scrollHeight - boy; // okunan satır yerinde kalsın
      if (!dahasi) liste.focus({ preventScroll: true });
    } catch (h) { iletiYaz(h.message); }
    b.disabled = false;
  }), eskiSatir = el('li', 'tEski');
  eskiSatir.append(eskiDugme);
  function kirp() { if (iletiler.length <= SON) return; const giden = iletiler.slice(0, -SON); iletiler = iletiler.slice(-SON); dahasi = true; eskiSatir.hidden = false; giden.forEach((m) => { const li = liste.querySelector('li[data-id="' + m.id + '"]'); if (li) li.remove(); }); }
  function listeCiz() { eskiSatir.hidden = !dahasi; liste.replaceChildren(eskiSatir, ...iletiler.map(iletiSatiri)); if (!iletiler.length) liste.append(el('li', 'tBos', !hazir ? (EN ? 'The chat can\'t be reached right now. The rest of the map works as usual.' : 'Sohbete şu an ulaşılamıyor. Haritanın geri kalanı her zamanki gibi çalışır.') : EN ? 'No messages yet. Say hello to İzmir!' : 'Henüz ileti yok. İzmir\'e bir selam verin!')); liste.scrollTop = liste.scrollHeight; }
  function ekle(m) {
    const eski = iletiler.find((x) => x.id === m.id);
    if (eski) { // akış, gönderenin yanıtından önce gelebilir: kendi iletisi olduğunu yanıt söyler
      if (m.b && !eski.b) { eski.b = 1; const li = liste.querySelector('li[data-id="' + m.id + '"]'); if (li) li.replaceWith(iletiSatiri(eski)); if (!eskiAcik) kirp(); liste.scrollTop = liste.scrollHeight; }
      return;
    }
    if (iletiler.length && dahasi && m.id < iletiler[0].id) return; // sonradan onaylanan eski ileti: "eskiler" açılınca görünür
    const altta = dipte(), sirali = !iletiler.length || m.id > iletiler[iletiler.length - 1].id;
    iletiler.push(m);
    if (!sirali) iletiler.sort((a, b) => a.id - b.id);
    if (kutu.classList.contains('acik')) {
      if (!sirali || iletiler.length === 1) listeCiz(); else liste.append(iletiSatiri(m));
      if (!eskiAcik && (altta || m.b || (ben && m.ad === ben.ad))) kirp();
      if (altta || m.b || (ben && m.ad === ben.ad)) liste.scrollTop = liste.scrollHeight;
    } else { kirp(); if (kutu.classList.contains('kapali')) sayacYaz(yeniSayisi + 1); }
    onizlemeCiz();
    if (!kutu.classList.contains('acik') && sirali) { const s = onizleme.querySelectorAll('.tSatir'); if (s.length) s[s.length - 1].classList.add('geldi'); }
  }
  function sil(idler) {
    iletiler = iletiler.filter((m) => !idler.includes(m.id));
    idler.forEach((id) => { const li = liste.querySelector('li[data-id="' + id + '"]'); if (li) li.remove(); });
    onizlemeCiz();
  }

  // ---------- Yazma ----------
  const yazi = el('input', 'alan'), gonder = el('button', 'ana', 'Gönder'), yazForm = el('form', 'tYaz'), uyari = el('p', 'formHata'), yerSec = dugme('', 'genis', () => { yerli = !yerli; yerCiz(); }, 'tYerEkle');
  let yerli = false;
  yazi.type = 'text'; yazi.maxLength = EN_COK; yazi.placeholder = 'Bir şeyler yazın…'; yazi.autocomplete = 'off'; yazi.enterKeyHint = 'send'; yazi.setAttribute('aria-label', 'İletiniz');
  gonder.type = 'submit'; uyari.setAttribute('role', 'alert');
  // Yüzler: dokununca imlecin olduğu yere girer
  const YUZLER = [...'😀😄😂😊😍😎😮😢😡🤔😉😴👍👏🙏❤🎉🌊☀🌙🌹☕🐦🥯'], yuzler = el('div', 'tYuzler'), yuzDugme = el('button', 'tYuzAc', '🙂'), sayac = el('small', 'tSayac'), adsizL = el('label', 'tAdsiz'), adsiz = el('input');
  yuzler.hidden = true; yuzler.setAttribute('role', 'group'); yuzler.setAttribute('aria-label', 'Yüzler');
  yuzDugme.type = 'button'; yuzDugme.title = 'Yüz ekle'; yuzDugme.setAttribute('aria-label', 'Yüz ekle'); yuzDugme.setAttribute('aria-expanded', 'false');
  const yuzAc = (v) => { yuzler.hidden = !v; yuzDugme.setAttribute('aria-expanded', String(v)); };
  yuzDugme.addEventListener('click', () => yuzAc(yuzler.hidden));
  yuzler.append(...YUZLER.map((y) => {
    const b = el('button', '', /[❤☀]/.test(y) ? y + '\ufe0f' : y);
    b.type = 'button';
    b.addEventListener('click', () => { const i = yazi.selectionStart, j = yazi.selectionEnd, t = b.textContent; if (yazi.value.length - (j - i) + t.length > EN_COK) return; yazi.setRangeText(t, i, j, 'end'); sayacCiz(); if (matchMedia('(pointer: fine)').matches) yazi.focus(); });
    return b;
  }));
  const sayacCiz = () => { const n = yazi.value.length; sayac.textContent = n >= 150 ? n + '/' + EN_COK : ''; };
  yazi.addEventListener('input', sayacCiz);
  adsiz.type = 'checkbox'; adsiz.checked = oku('localStorage', GIZLI) === '1';
  adsiz.addEventListener('change', () => yaz('localStorage', GIZLI, adsiz.checked ? '1' : '0'));
  adsizL.append(adsiz, el('span', '', 'Adımı gizle'));
  adsizL.title = 'İletileriniz "İsimsiz" görünür. Adınızı yalnız site yöneticisi görür.';
  const altSatir = el('div', 'tAltSatir'), adsizNot = el('small', 'tAdsizNot', 'Adınızı yalnız site yöneticisi görür.');
  const notCiz = () => { adsizNot.hidden = !adsiz.checked; };
  adsiz.addEventListener('change', notCiz); notCiz();
  altSatir.append(adsizL, adsizNot, sayac);
  yazForm.append(yuzDugme, yazi, gonder);
  const iletiYaz = (t) => { uyari.textContent = t; };
  const seciliYer = () => { const v = S.secili(); return v && adi[v.id] ? v : null; };
  function yerCiz() {
    const v = seciliYer();
    yerSec.hidden = !v || !ben;
    if (!v) { yerli = false; return; }
    yerSec.classList.toggle('ceviriYok', true);
    yerSec.setAttribute('aria-pressed', String(yerli));
    yerSec.querySelector('span').textContent = (yerli ? '✓ ' : '+ ') + v.ad;
    yerSec.title = 'İletinize bu yeri ekler';
  }
  function yazmaYeri() {
    alt.replaceChildren();
    if (!acik) return alt.append(el('p', 'kesfetBilgi', 'Sohbet şu an kapalı. Yazılanları okuyabilirsiniz.'));
    if (ben && ben.engel) return alt.append(el('p', 'kesfetBilgi', ben.engel));
    if (!ben) return alt.append(el('p', '', 'Okumak herkese açık. Yazmak için üye olun, bir dakika sürer.'), dugme('Üye ol ve yaz', '', () => gerek(() => sohbetAc(true)), 'ana'), el('small', 'tYasNot', 'Üyelik ve sohbet 18 yaşından büyükler içindir.'));
    alt.append(yerSec, uyari, yuzler, yazForm, altSatir);
    yerCiz();
  }
  yazi.addEventListener('focus', yerCiz);
  yazForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const metin = yazi.value.trim(), v = yerli && seciliYer();
    if (!metin || gonder.disabled) return;
    gonder.disabled = true; iletiYaz('');
    try {
      const n = await iste('/sohbet/yaz', { metin, yer: v ? v.id : '', gizli: adsiz.checked });
      yazi.value = ''; yerli = false; yerCiz(); sayacCiz(); yuzAc(false);
      if (n.m) ekle(n.m);
      if (n.bekliyor) uyari.replaceChildren(el('span', '', n.neden), ' ', el('span', '', 'İletiniz yöneticiye gitti; uygun bulursa yayımlar.'));
      if (n.uyari) uyar();
      K.olay('sohbet');
    } catch (h) { iletiYaz(h.message); if (/ara verildi|durduruldu/.test(h.message)) benAl().catch(() => {}); }
    gonder.disabled = false;
    yazi.focus();
  });

  function sohbetAc(yazmaya) {
    if (S.oyunAktif) return;
    K.kapa();
    kutu.classList.add('acik');
    sohbet.hidden = false; onizleme.hidden = true;
    katla.querySelector('span').textContent = 'Küçült';
    sayacYaz(0);
    yazmaYeri(); listeCiz();
    if (yazmaya || (ben && matchMedia('(pointer: fine)').matches)) yazi.focus({ preventScroll: true }); else liste.focus({ preventScroll: true });
    K.olay('sohbet-ac');
  }
  function kucult() {
    if (!kutu.classList.contains('acik')) return;
    kutu.classList.remove('acik');
    eskiAcik = false; kirp(); yuzAc(false);
    sohbet.hidden = true; onizleme.hidden = false;
    katlaYaz(kutu.classList.contains('kapali'));
    if (location.hash === '#sohbet') history.replaceState(null, '', location.pathname + location.search);
  }
  // Telefonda klavye açılınca kutu görünen alana sığar
  if (window.visualViewport) {
    const sigdir = () => kutu.style.setProperty('--klavye', Math.max(0, window.innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px');
    visualViewport.addEventListener('resize', sigdir);
    visualViewport.addEventListener('scroll', sigdir);
  }

  // ---------- Akış ----------
  let hat = null, bekleyen = 0;
  async function tazele() {
    const n = await iste('/sohbet');
    hazir = true; acik = n.acik;
    // Yeniden bağlanınca okunan eski iletiler kaybolmasın
    if (eskiAcik && n.liste.length && iletiler.length && iletiler[0].id < n.liste[0].id && iletiler.some((m) => m.id >= n.liste[0].id)) iletiler = iletiler.filter((m) => m.id < n.liste[0].id).concat(n.liste); else { iletiler = n.liste; dahasi = n.dahasi; eskiAcik = false; }
    kisiYaz(n.kisi); onizlemeCiz(); yazmaYeri();
    if (kutu.classList.contains('acik')) listeCiz();
  }
  const kisiYaz = (n) => { kisi.textContent = n > 1 ? n + ' kişi burada' : ''; };
  function baglan() {
    clearTimeout(bekleyen);
    if (hat || document.hidden) return;
    hat = new EventSource(adres + '/sohbet/akis');
    hat.onopen = () => { tazele().catch(() => {}); };
    hat.onmessage = (e) => {
      let o; try { o = JSON.parse(e.data); } catch (h) { return; }
      if (o.t === 'mesaj') ekle(o.m); else if (o.t === 'sil') sil(o.id); else if (o.t === 'kisi') kisiYaz(o.n); else if (o.t === 'durum') { acik = o.acik; yazmaYeri(); }
    };
    hat.onerror = () => { if (hat && hat.readyState === 2) { kopar(); bekleyen = setTimeout(baglan, 30000); if (!hazir) tazele().catch(() => {}); } };
  }
  function kopar() { clearTimeout(bekleyen); if (hat) hat.close(); hat = null; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(bekleyen); bekleyen = setTimeout(kopar, 60000); } else baglan(); });
  window.addEventListener('pagehide', kopar);
  window.addEventListener('pageshow', (e) => { if (e.persisted) baglan(); });

  const kartEkle = IZ.gurur.kartEkle;
  IZ.gurur.kartEkle = (v, k) => { kartEkle(v, k); yerli = false; yerCiz(); };
  IZ.uyelik = { gerek, benim: (id) => hatiralar.includes(id), hatiraEkle: (id) => hatiralar.push(id), kim: () => ben };
  dik.addEventListener('change', profilYeri); document.body.append(menu); profilYeri();
  // İlk gelişte iki kutu da her ekranda tek satırdır, şehir görünsün; açan açar, seçimi hatırlanır
  const kapaliMi = (ad) => oku('localStorage', ad) !== '0';
  katlaYaz(kapaliMi(KUCUK)); hKatlaYaz(kapaliMi(H_KUCUK));
  onizlemeCiz(); uyeYaz(); soruAl(); setInterval(() => { if (!document.hidden) soruAl(); }, 600000);
  benAl().catch(() => {});
  baglan();
  const adresten = () => {
    if (location.hash === '#sohbet') sohbetAc();
    if (location.hash === '#soru') { history.replaceState(null, '', location.pathname + location.search); soruyuAc(); }
  };
  window.addEventListener('hashchange', adresten);
  adresten();
})();
