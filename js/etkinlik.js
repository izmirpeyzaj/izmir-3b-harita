// Keşfet paneli: bu haftanın etkinlikleri, yıllık İzmir takvimi, kartpostal ve bülten daveti.
// Etkinlik verisi: İzmir Büyükşehir Belediyesi Açık Veri Portalı, "Kültür ve Sanat Etkinlikleri" veri seti (CC BY 4.0).
// Gelen veri güvenilmez sayılır: yalnız textContent ile yazılır, bağlantılar denetlenmiş kimlikten kurulur.
(function () {
  const IZ = window.IZ, S = IZ.sahne, THREE = window.THREE;
  if (!S) return;
  const SITE = 'https://izmir.cloud/';
  const VERI = 'https://acikveriwapi.izmir.bel.tr/KulturSanat/EtkinlikleriGetir';
  const KULTUR_SANAT = 'https://kultursanat.izmir.bel.tr/';
  const VERI_SETI = 'https://acikveri.bizizmir.com/dataset/kultur-sanat-etkinlikleri';
  const GUN = 86400000;
  const $ = (id) => document.getElementById(id);

  // Haftalık bülten: kaydı hatira/ klasöründeki sunucu alır ve onay e-postasını yollar (araclar/BULTEN.md).
  // Sunucusu olmayan kopyalarda (file://, GitHub Pages) ya da acik false iken sitede hiçbir üyelik öğesi görünmez.
  IZ.AYAR = IZ.AYAR || {};
  IZ.AYAR.bulten = IZ.AYAR.bulten || { adres: location.hostname === 'izmir.cloud' ? '/hatira-api/bulten/kaydol' : '', acik: true };

  // Yıllık takvim. araclar/bulten.py bu listeyi buradan okur: iki işaret arası geçerli JSON kalmalı.
  // gun: her yıl aynı gün (AA-GG). tarih: açıklanmış gelecek tarih. son: en son bilinen dönem [başlangıç, bitiş]. aylar: genellikle yapıldığı aylar.
  IZ.TAKVIM = /*TAKVIM*/[
    { "id": "zubeyde-hanim", "ad": "Zübeyde Hanım'ı anma", "gun": "01-14", "aylar": [1], "yer": "zubeyde-hanim", "nerede": "Karşıyaka", "anlat": "Atatürk'ün annesi, 14 Ocak 1923'te hayata veda ettiği Karşıyaka'da, anıt mezarı başında anılır.", "kaynak": "https://tr.wikipedia.org/wiki/Z%C3%BCbeyde_Han%C4%B1m_An%C4%B1t_Mezar%C4%B1", "kaynakAd": "Vikipedi" },
    { "id": "nergis", "ad": "Karaburun Nergis Festivali", "aylar": [1], "son": ["2026-01-16", "2026-01-18"], "nerede": "Karaburun", "anlat": "Yarımadanın mis kokulu nergisi, kışın ortasında kendi festivaline kavuşur.", "kaynak": "https://www.istiklal.com.tr/editorun-sectikleri/karaburun-nergis-festivali-ne-zaman-nerede-2026-karaburun-nergis-1081422h", "kaynakAd": "İstiklal" },
    { "id": "caz", "ad": "İzmir Avrupa Caz Festivali", "aylar": [3], "son": ["2026-03-05", "2026-03-17"], "yer": "ahmed-adnan-saygun-sanat-merkezi", "nerede": "Ahmed Adnan Saygun Sanat Merkezi", "anlat": "Avrupa'nın dört yanından cazcılar baharı İzmir'de açar. 2026'da 33. kez yapıldı.", "kaynak": "https://iksev.org/?p=628", "kaynakAd": "İKSEV" },
    { "id": "maraton", "ad": "Maraton İzmir", "aylar": [4], "tarih": ["2027-04-11", "2027-04-11"], "nerede": "Kent merkezi ve sahil", "anlat": "İki yıllık aranın ardından geri dönüyor: 42 kilometre, yanında deniz.", "kaynak": "https://www.yenibakishaber.com/maraton-izmir-11-nisanda-kosulacak", "kaynakAd": "Yeni Bakış" },
    { "id": "ot", "ad": "Alaçatı Ot Festivali", "aylar": [4], "son": ["2025-04-17", "2025-04-20"], "nerede": "Alaçatı, Çeşme", "anlat": "Ege'nin otları baş tacı edilir; bir tarif sorarsınız, üç tarif alırsınız.", "kaynak": "https://www.ntv.com.tr/n-life/kultur-ve-sanat/alacati-ot-festivali-ne-zaman-2025-alacati-ot-festivali-tarihi,Voa5Th5wK0SpSRFg43XaFQ", "kaynakAd": "NTV" },
    { "id": "izkitap", "ad": "İZKİTAP İzmir Kitap Fuarı", "aylar": [4, 5], "ayYazi": "İlkbahar 2027", "son": ["2026-09-19", "2026-09-27"], "yer": "kulturpark", "nerede": "Kültürpark", "anlat": "Bir sonraki buluşmanın 2027 ilkbaharında yapılacağı duyuruldu; günü henüz açıklanmadı.", "kaynak": "https://www.yenibakishaber.com/izmirde-dokuz-gunluk-kitap-bulusmasi-sona-erdi", "kaynakAd": "Yeni Bakış" },
    { "id": "enginar", "ad": "Urla Enginar Festivali", "aylar": [4, 5], "ayYazi": "Nisan sonu, Mayıs başı", "son": ["2026-05-01", "2026-05-03"], "nerede": "Urla", "anlat": "Enginar başrolde, zeytinyağı yardımcı oyuncu.", "kaynak": "https://paradergi.com.tr/life-style/2026/05/11/sofra-dergisi-urla-enginar-festivalinde-gastronomi-tutkunlariyla-bulustu", "kaynakAd": "Para Dergi" },
    { "id": "cicek", "ad": "Bayındır Çiçek Festivali", "aylar": [4, 5], "ayYazi": "Nisan sonu, Mayıs başı", "son": ["2025-05-02", "2025-05-04"], "nerede": "Bayındır", "anlat": "Çiçek üreticilerinin ilçesi baharı sokakta karşılar.", "kaynak": "https://bayindircicekfestivali.izmir.bel.tr/en/index.html", "kaynakAd": "Festival sitesi" },
    { "id": "izmir-festivali", "ad": "Uluslararası İzmir Festivali", "aylar": [6, 7], "son": ["2026-06-04", "2026-07-08"], "nerede": "Kentin tarihi mekânları", "anlat": "Yaz akşamlarını klasik müzikle, operayla, dansla serinletir. 2026'da 39. kez yapıldı.", "kaynak": "https://iksev.org/?p=619", "kaynakAd": "İKSEV" },
    { "id": "ief", "ad": "İzmir Enternasyonal Fuarı", "aylar": [9], "ayYazi": "Ağustos sonu, Eylül", "son": ["2026-09-05", "2026-09-13"], "yer": "kulturpark", "nerede": "Kültürpark", "anlat": "Dedenin de torunun da bir fuar anısı vardır. 2026'da 95. kez açıldı.", "kaynak": "https://ief.izfas.com.tr/fuar-hakkinda-izmir-international-fair", "kaynakAd": "İZFAŞ" },
    { "id": "9-eylul", "ad": "9 Eylül: İzmir'in kurtuluşu", "gun": "09-09", "aylar": [9], "yer": "ataturk-aniti", "nerede": "Kentin her yerinde", "anlat": "Türk ordusunun 9 Eylül 1922'de İzmir'e girişi her yıl omuz omuza kutlanır.", "kaynak": "https://tr.wikipedia.org/wiki/%C4%B0zmir%27in_Kurtulu%C5%9Fu", "kaynakAd": "Vikipedi" },
    { "id": "kultur-yolu", "ad": "İzmir Kültür Yolu Festivali", "aylar": [10, 11], "ayYazi": "Ekim sonu", "son": ["2026-10-24", "2026-11-01"], "nerede": "Kentin birçok noktası", "anlat": "Kentin dört bir yanına yayılan dokuz günlük kültür sanat rotası.", "kaynak": "https://www.yenibakishaber.com/izmir-kultur-yolu-festivali-24-ekimde-basliyor", "kaynakAd": "Yeni Bakış" },
    { "id": "kisa-film", "ad": "İzmir Uluslararası Kısa Film Festivali", "aylar": [11], "son": ["2026-11-02", "2026-11-08"], "nerede": "İzmir", "anlat": "Filmler kısa, sohbeti uzun. 2026'da 27. kez yapıldı.", "kaynak": "https://www.yenibakishaber.com/27-izmir-uluslararasi-kisa-film-festivalinde-331-film-sinemaseverlerle-bulustu", "kaynakAd": "Yeni Bakış" },
    { "id": "mandalina", "ad": "Gümüldür Özdere Mandalina Festivali", "aylar": [11], "son": ["2026-11-20", "2026-11-21"], "nerede": "Gümüldür, Menderes", "anlat": "Kabuğu soyulunca bütün meydan kokar.", "kaynak": "https://www.yeniasir.com.tr/izmir/2026/11/21/izmir-mandalina-festivali-2026-izmir-9-gumuldur-ozdere-mandalina-festivali-nerede-ve-nasil-gidilir", "kaynakAd": "Yeni Asır" },
    { "id": "mizah", "ad": "İzmir Uluslararası Mizah Festivali", "aylar": [12], "son": ["2026-12-16", "2026-12-20"], "nerede": "Selçuk", "anlat": "Yılı gülerek kapatmak isteyenlere.", "kaynak": "https://www.yenibakishaber.com/izmir-uluslararasi-mizah-festivali-16-aralikta-basliyor", "kaynakAd": "Yeni Bakış" }
  ]/*TAKVIM*/;

  // ---------- Ortak yardımcılar ----------
  function el(etiket, sinif, yazi) {
    const e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (yazi !== undefined) e.textContent = yazi;
    return e;
  }
  function dugme(yazi, simge, islem, sinif) {
    const b = el('button', sinif || '');
    b.type = 'button';
    if (simge) b.appendChild(IZ.ikon(simge));
    b.appendChild(el('span', '', yazi));
    b.addEventListener('click', () => islem(b));
    return b;
  }
  function disBaglanti(yazi, adres) {
    const a = el('a', '', yazi);
    a.href = adres;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.appendChild(el('span', 'gizliYazi', ' (yeni sekmede açılır)'));
    return a;
  }
  // Kişisel veri içermeyen kullanım olayları; Umami yoksa sessizce geçer
  function olay(ad, veri) {
    try { if (window.umami && window.umami.track) window.umami.track(ad, veri); } catch (e) { /* yok say */ }
  }
  const oku = (depo, ad) => { try { return window[depo].getItem(ad); } catch (e) { return null; } };
  const yaz = (depo, ad, deger) => { try { window[depo].setItem(ad, deger); } catch (e) { /* saklama kapalı */ } };

  // Düğme yazısı kısa süre sonucu gösterir; ekran okuyucuya da duyurulur
  function duyur(b, yazi) {
    let s = b.querySelector('span');
    if (!s) { s = el('span', '', b.textContent); [...b.childNodes].forEach((n) => { if (n.nodeType === 3) n.remove(); }); b.append(s); } // yazısı çıplak düğme (js/gunluk.js)
    if (!b.dataset.yazi) b.dataset.yazi = s.textContent;
    s.textContent = yazi;
    durum.textContent = yazi;
    clearTimeout(b.zaman);
    b.zaman = setTimeout(() => { s.textContent = b.dataset.yazi; }, 2600);
  }
  async function kopyala(metin) {
    try { await navigator.clipboard.writeText(metin); return true; } catch (e) { /* file:// ya da izin yok */ }
    const t = el('textarea', 'gizliYazi');
    t.value = metin;
    panel.appendChild(t);
    t.select();
    let oldu = false;
    try { oldu = document.execCommand('copy'); } catch (e) { /* desteklenmiyor */ }
    t.remove();
    return oldu;
  }
  async function baglantiPaylas(b, baslik, metin, adres) {
    if (IZ.cevir) adres = adres.replace(/^(https:\/\/[^/]+\/)(?=#|$)/, '$1?dil=en'); // alan da İngilizce açsın
    if (navigator.share) {
      try { await navigator.share({ title: baslik, text: metin, url: adres }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    duyur(b, (await kopyala(metin + ' ' + adres)) ? 'Kopyalandı' : 'Kopyalanamadı');
  }
  // Düz yazıyı WhatsApp'a taşır: uygulama (bilgisayarda WhatsApp Web) açılır, kişi ya da grup orada seçilir
  function waGonder(metin) { window.open('https://wa.me/?text=' + encodeURIComponent(metin), '_blank', 'noopener'); }
  function indir(blob, ad) {
    const a = el('a'), u = URL.createObjectURL(blob);
    a.href = u;
    a.download = ad;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 10000);
  }
  const dosyaPaylasilir = () => {
    try { return !!navigator.canShare && navigator.canShare({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }); } catch (e) { return false; }
  };
  async function resimPaylas(b, blob, ad, metin) {
    try {
      await navigator.share({ files: [new File([blob], ad, { type: blob.type })], text: metin });
    } catch (e) {
      if (e.name === 'AbortError') return;
      indir(blob, ad);
      duyur(b, 'İndirildi');
    }
  }
  const tuvalBlob = (c) => new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));

  // ---------- Tarih ----------
  // Belediye saatleri İzmir saatidir (UTC+3); ziyaretçi başka ülkede de olsa doğru güne düşsün
  const bicim = (o) => { const f = new Intl.DateTimeFormat('tr-TR', Object.assign({ timeZone: 'Europe/Istanbul' }, o)); return (t) => f.format(t); };
  const gunAy = bicim({ day: 'numeric', month: 'long' }), gunAyYil = bicim({ day: 'numeric', month: 'long', year: 'numeric' });
  const haftaGunu = bicim({ weekday: 'long' }), saatYaz = bicim({ hour: '2-digit', minute: '2-digit' }), ayYaz = bicim({ month: 'long' });
  const DILIM = 3 * 3600000;
  const gunBasi = (t) => Math.floor((t + DILIM) / GUN) * GUN - DILIM;
  const gunden = (s) => Date.parse(s + 'T00:00:00+03:00');
  function aralik(a, b) {
    if (gunBasi(a) === gunBasi(b)) return gunAyYil(a);
    const ya = gunAyYil(a).split(' '), yb = gunAyYil(b).split(' ');
    if (ya[2] !== yb[2]) return ya.join(' ') + ' – ' + yb.join(' ');
    return ya[1] === yb[1] ? ya[0] + '–' + yb.join(' ') : ya[0] + ' ' + ya[1] + ' – ' + yb.join(' ');
  }

  // Takvim dosyası (.ics) tarayıcıda üretilir
  function ics(o) {
    const kac = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const utc = (t) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
    const gun = (t) => new Date(t + DILIM).toISOString().slice(0, 10).replace(/-/g, '');
    const satir = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//izmir.cloud//Izmir takvimi//TR', 'BEGIN:VEVENT', 'UID:' + o.id + '@izmir.cloud', 'DTSTAMP:' + utc(Date.now())];
    if (o.tumGun) satir.push('DTSTART;VALUE=DATE:' + gun(o.bas), 'DTEND;VALUE=DATE:' + gun(gunBasi(o.bit) + GUN));
    else satir.push('DTSTART:' + utc(o.bas), 'DTEND:' + utc(o.bit));
    if (o.yillik) satir.push('RRULE:FREQ=YEARLY');
    satir.push('SUMMARY:' + kac(o.ad), 'LOCATION:' + kac(o.nerede || 'İzmir'), 'DESCRIPTION:' + kac(o.anlat || ''), 'URL:' + o.adres, 'END:VEVENT', 'END:VCALENDAR');
    // Satırlar en çok 75 bayt; Türkçe harfler iki bayt tutar
    const kodla = new TextEncoder();
    const metin = satir.map((s) => {
      let cikti = '', n = 0;
      for (const h of s) {
        const b = kodla.encode(h).length;
        if (n + b > 73) { cikti += '\r\n '; n = 1; }
        cikti += h;
        n += b;
      }
      return cikti;
    }).join('\r\n') + '\r\n';
    indir(new Blob([metin], { type: 'text/calendar;charset=utf-8' }), o.id + '.ics');
    olay('takvime-ekle');
  }

  // ---------- Haritadaki yerle eşleştirme ----------
  const sade = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/\u0307/g, '').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/â/g, 'a').replace(/î/g, 'i').replace(/[’'"“”‘]/g, '').replace(/\s+/g, ' ').trim();
  // Daha özel olan önce gelir
  const TAKMA = [
    [/acikhava.*kulturpark|kulturpark.*acikhava/, 'kulturpark-acikhava-tiyatrosu'], [/ahme[dt] adnan saygun sanat|aassm/, 'ahmed-adnan-saygun-sanat-merkezi'],
    [/ismet inonu sanat/, 'ismet-inonu-sanat-merkezi'], [/elhamra sahnesi|elhamra sinemasi/, 'elhamra'], [/vukolos/, 'aziz-vukolos-kilisesi'], [/havagazi/, 'havagazi'],
    [/suat taser/, 'bostanli-suat-taser-acikhava-tiyatrosu'], [/kultur sanat fabrikasi/, 'izmir-kultur-sanat-fabrikasi'], [/apikam|ahmet piristina kent arsivi/, 'apikam'], [/fuar izmir/, 'fuar-izmir'],
    [/karsiyaka iskele/, 'karsiyaka-iskele'], [/kulturpark|gol gazinosu|pakistan pavyonu|atlas pavyon/, 'kulturpark']
  ];
  const adlar = IZ.YERLER.map((v) => [sade(v.ad.replace(/\s*\([^)]*\)/g, '')), v.id]).filter(([ad]) => ad.length > 11).sort((a, b) => b[0].length - a[0].length);
  const yerBul = (id) => IZ.YERLER.find((v) => v.id === id);
  function yerEsle(nerede) {
    const m = sade(nerede);
    const t = TAKMA.find(([k]) => k.test(m));
    if (t && yerBul(t[1])) return t[1];
    const a = adlar.find(([ad]) => m.includes(ad));
    return a ? a[1] : null;
  }

  // ---------- Etkinlik verisi ----------
  const ONBELLEK = 'izmir-etkinlik', TAZE = 30 * 60000, ESKI = 24 * 3600000;
  const kisalt = (s, n) => { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
  const tekBosluk = (s) => s.replace(/\s+/g, ' ').trim();
  const duzYazi = (h) => new DOMParser().parseFromString(String(h || '').slice(0, 20000).replace(/<\/p>|<br\s*\/?>/gi, ' $&'), 'text/html').body.textContent;
  const zaman = (s) => (/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s || '') ? Date.parse(s.slice(0, 16) + ':00+03:00') : NaN);
  // Ham kayıttan yalnız gösterilecek alanlar alınır; biçimi beklenmeyen kayıt atılır
  function ayikla(dizi) {
    if (!Array.isArray(dizi)) throw new Error('beklenmeyen yanıt');
    return dizi.slice(0, 300).map((h) => {
      if (!h || typeof h !== 'object') return null;
      const bas = zaman(h.sonrakiSeansBaslangic), ad = tekBosluk(kisalt(h.ad, 160));
      if (!ad || !isFinite(bas)) return null;
      const bitis = zaman(h.sonrakiSeansBitis), kisa = String(h.kisaAciklama || '').slice(0, 2000), uzun = tekBosluk(duzYazi(h.aciklama));
      const yerSatiri = /^\s*yer\s*:\s*(.+)$/im.exec(kisa);
      let nerede = yerSatiri ? kisalt(tekBosluk(yerSatiri[1]), 110) : '';
      const yer = yerEsle(nerede || ad + ' ' + kisa + ' ' + uzun.slice(0, 1500));
      if (!nerede && yer) nerede = yerBul(yer).ad;
      // Tarih, saat ve yer satırları ayrıca gösterilir; açıklamada yinelenmez
      const anlat = tekBosluk(kisa.split(/\r?\n/).filter((s) => !/^\s*(yer|saat)\s*:/i.test(s) && !/^\s*\d.*\b20\d\d\b[\s,.\p{L}]*$/u.test(s)).join(' '));
      const tur = Array.isArray(h.kategoriler) && h.kategoriler[0] ? kisalt(h.kategoriler[0].ad, 30) : '', yas = kisalt(h.yasSiniriAdi, 40);
      return {
        id: /^[\w-]{1,60}$/.test(h.id || '') ? h.id : '', ad, tur, bas, bit: isFinite(bitis) && bitis >= bas ? bitis : bas + 2 * 3600000,
        nerede, yer, anlat: kisalt(anlat.length > 24 ? anlat : uzun, 190), yas: /^genel/i.test(yas) ? '' : yas
      };
    }).filter(Boolean);
  }
  let istek = null;
  function etkinlikler() {
    let kayit = null;
    try { kayit = JSON.parse(oku('localStorage', ONBELLEK)); } catch (e) { /* bozuk kayıt */ }
    if (!kayit || !Array.isArray(kayit.liste) || !(Date.now() - kayit.zaman < ESKI)) kayit = null;
    if (kayit && Date.now() - kayit.zaman < TAZE) return Promise.resolve(kayit);
    if (istek) return istek;
    const kes = new AbortController(), sure = setTimeout(() => kes.abort(), 9000);
    istek = fetch(VERI, { signal: kes.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then((y) => { if (!y.ok) throw new Error('http ' + y.status); return y.json(); })
      .then((d) => {
        const yeni = { zaman: Date.now(), liste: ayikla(d) };
        yaz('localStorage', ONBELLEK, JSON.stringify(yeni));
        return yeni;
      })
      .catch((e) => { if (kayit) return Object.assign({ eski: true }, kayit); throw e; })
      .finally(() => { clearTimeout(sure); istek = null; });
    return istek;
  }

  // ---------- Panel ----------
  const panel = $('kesfet'), acan = $('kesfetDugme');
  const bolumler = []; // { id, ad, ciz(govde) }
  const ust = el('div', 'oyunUst'), sekmeler = el('div', 'sekmeler'), govde = el('div', 'kesfetGovde'), durum = el('p', 'gizliYazi');
  durum.setAttribute('role', 'status');
  sekmeler.setAttribute('role', 'tablist');
  sekmeler.setAttribute('aria-label', 'Keşfet bölümleri');
  govde.id = 'kesfetGovde';
  govde.setAttribute('role', 'tabpanel');
  govde.tabIndex = -1;
  const kapatDugme = el('button', '', '×');
  kapatDugme.type = 'button';
  kapatDugme.setAttribute('aria-label', 'Kapat');
  kapatDugme.addEventListener('click', kapa);
  ust.append(el('b', '', 'Keşfet'), el('span'), kapatDugme);
  // "İzmir'in Yüreği" yolculuğu (js/yurek.js) yüklüyse panelin en başında durur
  const yurek = dugme("İzmir'in Yüreği", 'ileri', () => { kapa(); IZ.yurek.baslat(); }, 'yurekDugme');
  yurek.append(el('small', '', 'Denizi, gevreği, martısı ve Atatürk sevgisiyle kısa bir yolculuk'));
  const filmAc = dugme('Açılışı izle', 'oynat', () => {
    const oyna = () => { if (S.oyunAktif) return; kapa(); IZ.film.izle(); };
    if (IZ.film) { oyna(); return; }
    const s = document.createElement('script');
    s.src = 'js/film.js?s=' + (IZ.SURUM || ''); s.onload = oyna; s.onerror = () => { s.remove(); duyur('Film yüklenemedi. Bağlantınızı denetleyip yeniden deneyin.'); };
    document.head.append(s);
  }, 'filmDugme');
  panel.append(ust, yurek, filmAc, sekmeler, govde, durum);
  let acikBolum = null;
  const gizliBolum = [];

  // Bölümler ayrı dosyalardan, yükleme sırasıyla gelir; görünen sıra buradadır. Burada olmayan bölümün (bülten) sekmesi yoktur, yalnız bağlantıyla açılır.
  const SIRA = ['bugun', 'zaman-yolculugu', 'bu-hafta', 'takvim', 'hatiralar', 'kartpostal'];
  function bolumEkle(b) {
    const sira = SIRA.indexOf(b.id), s = el('button', '', b.ad);
    if (sira < 0) { gizliBolum.push(b); return; }
    const yer = bolumler.findIndex((x) => SIRA.indexOf(x.id) > sira), sonraki = yer < 0 ? null : $('sekme-' + bolumler[yer].id);
    bolumler.splice(yer < 0 ? bolumler.length : yer, 0, b);
    s.type = 'button';
    s.id = 'sekme-' + b.id;
    s.setAttribute('role', 'tab');
    s.setAttribute('aria-controls', 'kesfetGovde');
    s.addEventListener('click', () => bolumAc(b.id));
    s.addEventListener('keydown', (e) => {
      const yon = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!yon) return;
      e.preventDefault();
      e.stopPropagation(); // ok tuşları haritayı kaydırmasın
      const k = bolumler[(bolumler.indexOf(b) + yon + bolumler.length) % bolumler.length];
      bolumAc(k.id);
      $('sekme-' + k.id).focus();
    });
    sekmeler.insertBefore(s, sonraki);
  }
  function bolumAc(id) {
    const b = [...bolumler, ...gizliBolum].find((x) => x.id === id) || bolumler[0], sekmeli = bolumler.includes(b);
    acikBolum = b.id;
    bolumler.forEach((x) => {
      const s = $('sekme-' + x.id), secili = x === b;
      s.setAttribute('aria-selected', String(secili));
      s.tabIndex = secili || (!sekmeli && x === bolumler[0]) ? 0 : -1;
    });
    if (sekmeli) { govde.setAttribute('aria-labelledby', 'sekme-' + b.id); govde.removeAttribute('aria-label'); } else { govde.removeAttribute('aria-labelledby'); govde.setAttribute('aria-label', b.ad); }
    govde.textContent = '';
    panel.scrollTop = 0;
    b.ciz(govde);
    olay('kesfet', { bolum: b.id });
  }
  function ac(id) {
    if (S.oyunAktif) return;
    if (IZ.oyun && IZ.oyun.bitir) IZ.oyun.bitir();
    if (IZ.gunluk) IZ.gunluk.kapat(); // rota açıkken bu paneli geri kapatırdı
    if (IZ.defter) IZ.defter.kapa();
    $('hakkinda').hidden = true;
    S.turDurdur();
    donus.hidden = true;
    yurek.hidden = !(IZ.yurek && IZ.yurek.baslat);
    panel.hidden = false;
    acan.setAttribute('aria-expanded', 'true');
    bolumAc(id || (bolumler.some((x) => x.id === acikBolum) ? acikBolum : bolumler[0].id));
    ($('sekme-' + acikBolum) || govde).focus({ preventScroll: true });
  }
  function kapa() {
    if (panel.hidden) return;
    const odak = panel.contains(document.activeElement);
    panel.hidden = true;
    acan.setAttribute('aria-expanded', 'false');
    if ([...bolumler, ...gizliBolum].some((b) => '#' + b.id === location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (odak) acan.focus({ preventScroll: true });
  }
  acan.addEventListener('click', () => (panel.hidden ? ac() : kapa()));
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') kapa(); });
  ['oyunDugme', 'defterDugme', 'hakkindaDugme'].forEach((id) => { if ($(id)) $(id).addEventListener('click', kapa, true); });

  // "Haritada göster": panel kapanır, yer açılır; küçük düğme aynı bölüme geri getirir
  const donus = dugme('', 'geri', () => ac(donus.dataset.bolum), 'panel kesfetDonus');
  donus.hidden = true;
  document.body.appendChild(donus);
  function haritadaGoster(yer, donusYazi) {
    donus.dataset.bolum = acikBolum;
    donus.querySelector('span').textContent = donusYazi;
    kapa();
    S.sec(yer);
    donus.hidden = false;
    donus.focus({ preventScroll: true });
  }
  // Oyun ya da bilmece başlayınca panel çekilir (S.kareler oyun bitince boşaltıldığı için sınıf değişimi izlenir)
  new MutationObserver(() => {
    if (['oyun', 'ucus', 'taksi', 'gunluk', 'yurek'].some((c) => document.body.classList.contains(c))) { donus.hidden = true; kapa(); }
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  // ---------- Bölüm: bu hafta ----------
  // Bağlantı gelen veriden değil, sabit adres ve denetlenmiş kimlikten kurulur
  const etkinlikAdresi = (e) => (e.id ? KULTUR_SANAT + 'event/etkinlik/' + e.id : KULTUR_SANAT);
  function etkinlikSatiri(e, simdi, surer) {
    const li = el('li', 'etkinlik'), sol = el('div', 'etkinlikSaat'), ne = el('div');
    if (surer) {
      const kalan = Math.round((gunBasi(e.bit) - gunBasi(simdi)) / GUN);
      sol.append(el('b', '', gunAy(e.bit)), el('small', '', kalan === 0 ? 'son gün' : kalan <= 7 ? 'son ' + (kalan + 1) + ' gün' : 'tarihine dek'));
    } else sol.append(el('b', '', saatYaz(e.bas)), el('small', '', e.tur || 'Etkinlik'));
    ne.append(el('h4', '', e.ad));
    const alt = [e.nerede || 'Yeri Ayrıntı sayfasında yazar', surer ? e.tur : '', e.yas].filter(Boolean);
    if (alt.length) { // her parça ayrı öğe: çeviri kalıbı satırın bütününü yutmasın
      const p = ne.appendChild(el('p', 'etkinlikYer'));
      alt.forEach((x, i) => p.append(i ? ' · ' : '', el('span', '', x)));
    }
    if (e.anlat) ne.append(el('p', '', e.anlat));
    if (surer) ne.append(el('p', 'etkinlikYer', 'Başlangıcı: ' + gunAyYil(e.bas)));
    const is = el('div', 'etkinlikIs'), ortak = { nerede: e.nerede, anlat: e.anlat, adres: etkinlikAdresi(e) };
    if (e.yer) is.append(dugme('Haritada göster', 'genis', () => haritadaGoster(e.yer, 'Etkinliklere dön')));
    is.append(dugme('Takvimime ekle', 'takvim', () => ics(Object.assign(ortak, surer
      ? { id: 'son-gun-' + (e.id || e.bit), ad: 'Son gün: ' + e.ad, bas: e.bit, bit: e.bit, tumGun: true }
      : Object.assign({ id: e.id || String(e.bas), ad: e.ad, bas: e.bas }, e.bit - e.bas > 20 * 3600000 ? { bit: e.bas + 2 * 3600000, anlat: gunAyYil(e.bit) + ' tarihine dek sürer. ' + e.anlat } : { bit: e.bit })))));
    is.append(dugme('Paylaş', 'paylas', (b) => {
      baglantiPaylas(b, e.ad, e.ad + ', ' + (surer ? gunAy(e.bit) + ' tarihine dek' : gunAy(e.bas) + ' ' + saatYaz(e.bas)) + (e.nerede ? ', ' + e.nerede : '') + '.', SITE + (IZ.cevir ? '#bu-hafta' : 'bu-hafta/')); // Türkçede haritasız hafif sayfa (araclar/yer_sayfalari.js)
      olay('etkinlik-paylas');
    }));
    is.append(disBaglanti('Ayrıntı', etkinlikAdresi(e)));
    ne.append(is);
    li.append(sol, ne);
    return li;
  }
  function listeYaz(kap, liste, simdi, surer) {
    const ul = el('ul', 'etkinlikler');
    liste.forEach((e) => ul.appendChild(etkinlikSatiri(e, simdi, surer)));
    kap.appendChild(ul);
  }
  function katlanir(kap, yazi, icerik) {
    const d = el('details', 'katlanir');
    d.append(el('summary', '', yazi));
    icerik(d);
    kap.appendChild(d);
  }
  function kaynakYaz(kap, zamani) {
    const p = el('p', 'kesfetKaynak');
    p.append('Kaynak: ', disBaglanti('İzmir Büyükşehir Belediyesi Açık Veri Portalı, Kültür ve Sanat Etkinlikleri', VERI_SETI), ' (', disBaglanti('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.tr'), '). ' + gunAy(zamani) + ' ' + saatYaz(zamani) + ' itibarıyla; metinler kısaltıldı. Gitmeden önce ayrıntı sayfasından doğrulayın.');
    kap.appendChild(p);
  }
  function siradakiler(kap) {
    kap.append(el('h3', '', 'Yıllık takvimde sırada'));
    takvimListesi(kap, takvimSirala(Date.now()).slice(0, 3));
  }
  function buHafta(kap) {
    const bekle = el('p', 'kesfetBilgi', 'Etkinlikler belediyeden isteniyor…');
    bekle.setAttribute('role', 'status');
    kap.append(bekle);
    etkinlikler().then((k) => { if (kap.contains(bekle)) { bekle.remove(); haftayiYaz(kap, k); } }, () => {
      if (!kap.contains(bekle)) return;
      bekle.textContent = (navigator.onLine === false ? 'İnternet bağlantısı yok; güncel etkinlikler alınamadı.' : 'Belediyenin etkinlik servisi şu an yanıt vermiyor.') + ' Eski listeyi yeniymiş gibi göstermiyoruz.';
      const is = el('div', 'kesfetIs'), site = disBaglanti('Belediyenin sitesinde bak', KULTUR_SANAT);
      is.append(dugme('Yeniden dene', 'donSag', () => { bolumAc('bu-hafta'); $('sekme-bu-hafta').focus(); }, 'ana'), site);
      kap.append(is);
      siradakiler(kap);
    });
  }
  // Çocuklara dönük olduğu adından ya da açıklamasından anlaşılanlar; yaş sınırı 10 ve üstüyse sayılmaz
  const cocukla = (e) => (/çocuk(?!lu)|masal|kukla|karagöz|minikler/.test((e.ad + ' ' + e.tur).toLocaleLowerCase('tr')) || /çocuklara |çocuklar için|çocuk (atölye|oyun|koro|tiyatro)/.test(e.anlat.toLocaleLowerCase('tr'))) && !(parseInt(e.yas, 10) >= 10);
  function haftayiYaz(kap, k, yalnizCocuk) {
    const simdi = Date.now(), bugun = gunBasi(simdi), hafta = bugun + 7 * GUN;
    const surenler = k.liste.filter((e) => e.bit >= simdi).sort((a, b) => a.bas - b.bas), cocuklar = surenler.filter(cocukla), canli = yalnizCocuk ? cocuklar : surenler;
    if (cocuklar.length) {
      const s = kap.appendChild(el('div', 'etkinlikSuz'));
      [['Hepsi', false], ['Çocukla', true]].forEach(([yazi, c]) => {
        const b = s.appendChild(dugme(yazi, '', () => { kap.innerHTML = ''; haftayiYaz(kap, k, c); kap.querySelector('.etkinlikSuz [aria-pressed="true"]').focus({ preventScroll: true }); }));
        b.setAttribute('aria-pressed', String(!!yalnizCocuk === c));
      });
    }
    const gunluk = canli.filter((e) => e.bas >= bugun && e.bas < hafta), suren = canli.filter((e) => e.bas < bugun).sort((a, b) => a.bit - b.bit), sonra = canli.filter((e) => e.bas >= hafta);
    if (k.eski) kap.append(el('p', 'kesfetBilgi', 'Servise şu an ulaşılamadı. Bu liste ' + gunAy(k.zaman) + ' ' + saatYaz(k.zaman) + ' tarihinde alınmıştı.'));
    const aralikYazi = gunAy(bugun) + ' – ' + gunAy(hafta - 1);
    if (yalnizCocuk) kap.append(el('p', 'kesfetGiris', 'Adında ya da açıklamasında çocuklara dönük olduğu yazan etkinlikler. Yaş sınırına Ayrıntı\'dan bakın.'));
    else if (gunluk.length) {
      kap.append(el('p', 'kesfetGiris', aralikYazi + ' arasında başlayan ' + gunluk.length + ' etkinlik var. "Bugün ne yapsak?" diyene gönderin.'));
      // Haftanın listesi düz yazı olarak tek mesajda gider: gün, saat, ad ve yer
      kap.appendChild(el('div', 'kesfetIs')).append(dugme('WhatsApp\'tan gönder', 'sohbet', () => {
        const c = IZ.cevir || ((s) => s), satir = [c('İzmir\'de bu hafta') + ' (' + aralikYazi + ')'], COK = 10;
        let g0 = null;
        gunluk.slice(0, COK).forEach((e) => {
          const g = gunBasi(e.bas), fark = Math.round((g - bugun) / GUN);
          if (g !== g0) { g0 = g; satir.push('', (fark === 0 ? c('Bugün') + ', ' : fark === 1 ? c('Yarın') + ', ' : '') + gunAy(g) + ' ' + haftaGunu(g)); }
          satir.push('• ' + saatYaz(e.bas) + ' ' + e.ad + (e.nerede ? ', ' + e.nerede : ''));
        });
        if (gunluk.length > COK) satir.push('', c('ve ' + (gunluk.length - COK) + ' etkinlik daha'));
        waGonder(satir.join('\n') + '\n\n' + SITE + (IZ.cevir ? '?dil=en#bu-hafta' : 'bu-hafta/'));
        olay('hafta-whatsapp');
      }, 'ana'));
    } else {
      const p = el('p', 'kesfetBilgi', 'Belediyenin açık verisinde ' + aralikYazi + ' arasında başlayan etkinlik görünmüyor. Kent sessiz demek değil; ');
      p.append(disBaglanti('kültür sanat sitesine', KULTUR_SANAT), ' de bakın.');
      kap.append(p);
    }
    if (document.documentElement.lang === 'en') kap.append(el('p', 'kesfetBilgi', 'Etkinlik adları ve açıklamaları belediyeden Türkçe gelir.'));
    let gun = null, grup = [];
    const grupYaz = () => { if (grup.length) listeYaz(kap, grup, simdi, false); };
    gunluk.forEach((e) => {
      const g = gunBasi(e.bas);
      if (g !== gun) {
        grupYaz();
        gun = g;
        grup = [];
        const fark = Math.round((g - bugun) / GUN), h = el('h3', 'gunBaslik', fark === 0 ? 'Bugün' : fark === 1 ? 'Yarın' : haftaGunu(g));
        h.append(el('small', '', gunAy(g) + (fark < 2 ? ' ' + haftaGunu(g) : '')));
        kap.append(h);
      }
      grup.push(e);
    });
    grupYaz();
    if (suren.length) katlanir(kap, 'Devam eden sergi ve programlar (' + suren.length + ')', (d) => listeYaz(d, suren, simdi, true));
    if (sonra.length) katlanir(kap, 'Sonraki haftalar (' + sonra.length + ')', (d) => {
      const ul = el('ul', 'kisaListe');
      sonra.forEach((e) => {
        const li = el('li');
        li.append(el('b', '', gunAy(e.bas)), disBaglanti(e.ad, etkinlikAdresi(e)));
        ul.append(li);
      });
      d.append(ul);
    });
    if (!gunluk.length && !yalnizCocuk) siradakiler(kap);
    kaynakYaz(kap, k.zaman);
    bultenGom(kap);
  }

  // ---------- Bölüm: yıllık takvim ----------
  function takvimSirala(simdi) {
    const bugun = gunBasi(simdi), yerel = new Date(simdi + DILIM), yil = yerel.getUTCFullYear(), ay = yerel.getUTCMonth() + 1;
    return IZ.TAKVIM.map((t) => {
      const o = { t, bas: null, bit: null };
      if (t.gun) {
        o.bas = gunden(yil + '-' + t.gun);
        if (o.bas < bugun) o.bas = gunden(yil + 1 + '-' + t.gun);
        o.bit = o.bas;
      } else if (t.tarih && gunden(t.tarih[1]) >= bugun) { o.bas = gunden(t.tarih[0]); o.bit = gunden(t.tarih[1]); }
      if (o.bas) { o.sira = o.bas; return o; }
      // Kesin tarihi olmayan, bir sonraki geldiği aya göre sıralanır; bu yılki dönemi geçtiyse gelecek yıla kayar
      const sonDonem = t.son || t.tarih, gecti = sonDonem && gunden(sonDonem[1]) < bugun && sonDonem[1].slice(0, 4) === String(yil);
      const y = t.aylar[t.aylar.length - 1] < ay || gecti ? yil + 1 : yil;
      o.sira = gunden(y + '-' + String(t.aylar[0]).padStart(2, '0') + '-15');
      return o;
    }).sort((a, b) => a.sira - b.sira);
  }
  // "İlkbahar 2027" gibi yıllı dönem yazısı o yılın yazında düşer; geriye ay adları kalır
  function ayAdlari(t) {
    const yil = /\d{4}/.exec(t.ayYazi || '');
    if (t.ayYazi && (!yil || Date.now() < gunden(yil[0] + '-06-15'))) return t.ayYazi;
    return t.aylar.map((a) => ayYaz(gunden('2026-' + String(a).padStart(2, '0') + '-15'))).join(', ');
  }
  function takvimListesi(kap, liste) {
    const ul = el('ul', 'etkinlikler takvim');
    liste.forEach(({ t, bas, bit }) => {
      const li = el('li', 'etkinlik'), sol = el('div', 'etkinlikSaat'), ne = el('div'), neZaman = bas ? gunAyYil(bas) : ayAdlari(t);
      sol.append(el('b', '', bas ? gunAy(bas) : neZaman), el('small', '', bas ? gunAyYil(bas).split(' ')[2] : 'günü açıklanmadı'));
      ne.append(el('h4', '', t.ad), el('p', 'etkinlikYer', t.nerede), el('p', '', t.anlat));
      const sonDonem = !bas && (t.son || t.tarih);
      if (sonDonem) ne.append(el('p', 'etkinlikYer', 'Bildiğimiz son tarih: ' + aralik(gunden(sonDonem[0]), gunden(sonDonem[1]))));
      const is = el('div', 'etkinlikIs');
      if (t.yer && yerBul(t.yer)) is.append(dugme('Haritada göster', 'genis', () => haritadaGoster(t.yer, acikBolum === 'takvim' ? 'Takvime dön' : 'Etkinliklere dön')));
      if (bas) is.append(dugme('Takvimime ekle', 'takvim', () => ics({ id: t.id, ad: t.ad, bas, bit, tumGun: true, yillik: !!t.gun, nerede: t.nerede + ', İzmir', anlat: t.anlat, adres: SITE + '#takvim' })));
      is.append(dugme('Paylaş', 'paylas', (b) => baglantiPaylas(b, t.ad, t.ad + ' (' + neZaman + ').', SITE + '#takvim')));
      is.append(disBaglanti('Kaynak: ' + t.kaynakAd, t.kaynak));
      ne.append(is);
      li.append(sol, ne);
      ul.append(li);
    });
    kap.append(ul);
  }
  function takvim(kap) {
    kap.append(el('p', 'kesfetGiris', 'İzmir\'in yılı böyle döner: nergisle başlar, enginarla coşar, fuarla olgunlaşır. Günü açıklanmayanlarda yalnız dönemi yazar.'));
    takvimListesi(kap, takvimSirala(Date.now()));
    kap.append(el('p', 'kesfetKaynak', 'Her kaydın kaynağı yanındadır. Tarihler değişebilir; yola çıkmadan düzenleyene danışın.'));
  }

  // ---------- Haritadan kare alma ----------
  // Çizim tamponu saklanmaz: aynı görev içinde yeniden çizilip hemen kopyalanır.
  function ekranKaresi() {
    S.goruntu.ciz(0, 0, S.gokyuzu.isik);
    return S.renderer.domElement;
  }
  // Kaynağı hedef kutuyu dolduracak biçimde ortadan kırpar
  function kapla(g, kaynak, x, y, w, h) {
    const o = Math.max(w / kaynak.width, h / kaynak.height), sw = w / o, sh = h / o;
    g.drawImage(kaynak, (kaynak.width - sw) / 2, (kaynak.height - sh) / 2, sw, sh, x, y, w, h);
  }
  let kutular = null; // yerlerin sınır kutuları; ilk karede bir kez hesaplanır
  // Bir yerin tanıtım karesi: kamera bir an oraya gider, kare alınır, kullanıcının görünümü geri konur.
  function yerKaresi(id, w, h) {
    const y = S.yerler.find((o) => o.veri.id === id), c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    if (!y) return c;
    S.hepsiniKur();
    kutular = kutular || S.yerler.map((o) => ({ y: o, kutu: new THREE.Box3().setFromObject(o.grup) }));
    const kam = S.camera, konum = kam.position.clone(), donme = kam.quaternion.clone(), gorunum = kam.view && kam.view.enabled ? Object.assign({}, kam.view) : null, gorunur = y.grup.visible;
    const kutu = kutular.find((k) => k.y === y).kutu, orta = kutu.getCenter(new THREE.Vector3()), olcu = kutu.getSize(new THREE.Vector3());
    // Kırpılınca kalan dikey görüşün yarısı
    const pencere = window.innerWidth / window.innerHeight, oran = w / h, tan = Math.tan((kam.fov * Math.PI) / 360), yari = pencere > oran ? tan : (tan * pencere) / oran;
    const genis = Math.hypot(olcu.x, olcu.z), uzaklik = Math.max(9, (Math.max(olcu.y * 0.6, (genis * 0.45) / oran) / yari) * 1.1 + genis * 0.3);
    const isin = new THREE.Ray(), carpma = new THREE.Vector3();
    let yon = null, az = Infinity;
    for (const derece of [28, -28, 0, 55, -55, 90, -90, 130, -130, 180]) {
      const a = (y.veri.donus || 0) + (derece * Math.PI) / 180, d = new THREE.Vector3(Math.sin(a), 0.42, Math.cos(a)).normalize();
      isin.set(orta, d);
      const engel = kutular.filter((k) => k.y !== y && isin.intersectBox(k.kutu, carpma) && carpma.distanceTo(orta) < uzaklik).length;
      if (engel < az) { az = engel; yon = d; }
      if (!engel) break;
    }
    y.grup.visible = true;
    kam.clearViewOffset();
    kam.position.copy(orta).addScaledVector(yon, uzaklik);
    kam.lookAt(orta);
    kam.updateMatrixWorld();
    IZ.ayrintiSec(y.aglar, 0);
    S.renderer.shadowMap.needsUpdate = true;
    kapla(c.getContext('2d'), ekranKaresi(), 0, 0, w, h);
    kam.position.copy(konum);
    kam.quaternion.copy(donme);
    if (gorunum) kam.setViewOffset(gorunum.fullWidth, gorunum.fullHeight, gorunum.offsetX, gorunum.offsetY, gorunum.width, gorunum.height);
    kam.updateMatrixWorld();
    y.grup.visible = gorunur;
    S.renderer.shadowMap.needsUpdate = true;
    ekranKaresi();
    return c;
  }

  // Kartlardaki süsler: sayfadaki silüet simgesi ve saat kulesi
  const BASLIK_YAZI = '"Palatino Linotype", Palatino, "Iowan Old Style", "Book Antiqua", Georgia, serif', GOVDE_YAZI = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
  function siluetCiz(g, x, y, w, renk) {
    const o = w / 900;
    g.save();
    g.translate(x, y - 200 * o);
    g.scale(o, o);
    g.fillStyle = g.strokeStyle = renk;
    g.lineWidth = 3;
    g.lineCap = 'round';
    document.querySelectorAll('#siluet path').forEach((p) => {
      const yol = new Path2D(p.getAttribute('d'));
      g.globalAlpha = +(p.getAttribute('opacity') || 1);
      if (p.closest('g').getAttribute('fill') === 'none') g.stroke(yol); else g.fill(yol, p.getAttribute('fill-rule') || 'nonzero');
    });
    g.restore();
  }
  function kuleCiz(g, x, y, boy, renk, saat) {
    g.save();
    g.translate(x, y);
    g.scale(boy / 28, boy / 28);
    g.translate(-16, -2);
    g.fillStyle = renk;
    g.fill(new Path2D('M9 28V16h1v-6h1V7c1-3 4-2 4.5-5h1c.5 3 3.5 2 4.5 5v3h1v6h1v12h-4v-5a3 3 0 0 0-6 0v5z'));
    g.fillStyle = saat;
    g.beginPath();
    g.arc(16, 13, 2.5, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  // Uçan martılar: [x, y, kanat açıklığı]
  function martiCiz(g, liste, renk) {
    g.save();
    g.fillStyle = renk;
    const yol = new Path2D('M0 0C-9-12-24-15-40-8c13-1 25 4 32 13 2 5 5 7 8 7s6-2 8-7c7-9 19-14 32-13C24-15 9-12 0 0z');
    liste.forEach(([x, y, en], i) => {
      g.save();
      g.translate(x, y);
      g.rotate(i % 2 ? 0.14 : -0.12);
      g.scale(en / 80, en / 80);
      g.fill(yol);
      g.restore();
    });
    g.restore();
  }
  // Sayfadaki vapur simgesi; (x, y) su çizgisinin sol ucu
  function gemiCiz(g, x, y, en, renk) {
    g.save();
    g.translate(x, y - en * 0.54);
    g.scale(en / 64, en / 64);
    g.fillStyle = renk;
    document.querySelectorAll('#gemi path').forEach((p) => g.fill(new Path2D(p.getAttribute('d')), 'evenodd'));
    g.restore();
  }
  function gevrekCiz(g, x, y, r) {
    g.save();
    g.lineWidth = r * 0.62;
    g.strokeStyle = '#c8823a';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#fff3d6';
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4, u = r * (0.82 + ((i * 7) % 5) * 0.09);
      g.beginPath();
      g.ellipse(x + Math.cos(a) * u, y + Math.sin(a) * u, r * 0.09, r * 0.045, a, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }
  function dalgaCiz(g, x, y, en, renk) {
    g.save();
    g.beginPath();
    g.moveTo(x, y);
    const n = Math.round(en / 60), a = en / n;
    for (let i = 0; i < n; i++) g.bezierCurveTo(x + (i + 0.35) * a, y - 16, x + (i + 0.65) * a, y - 16, x + (i + 1) * a, y);
    g.lineTo(x + en, y + 14);
    g.lineTo(x, y + 14);
    g.fillStyle = renk;
    g.fill();
    g.restore();
  }
  // Sığana dek küçülen, gerekirse satırlara bölünen yazı; kapladığı yüksekliği döndürür
  function yaziKutusu(g, metin, x, y, en, boyut, satirSayisi, yazi, stil) {
    if (IZ.cevir) metin = IZ.cevir(metin); // İngilizce görünüm: satırlara bölünmeden önce
    for (;;) {
      g.font = (stil || '') + ' ' + boyut + 'px ' + yazi;
      const satir = [''];
      metin.split(/\s+/).forEach((s) => {
        const son = satir[satir.length - 1], aday = son ? son + ' ' + s : s;
        if (son && g.measureText(aday).width > en) satir.push(s); else satir[satir.length - 1] = aday;
      });
      if ((satir.length <= satirSayisi && satir.every((s) => g.measureText(s).width <= en)) || boyut < 14) {
        satir.slice(0, satirSayisi).forEach((s, i) => g.fillText(s, x, y + i * boyut * 1.25));
        return Math.min(satir.length, satirSayisi) * boyut * 1.25;
      }
      boyut *= 0.94;
    }
  }

  // ---------- Bölüm: kartpostal ----------
  // Boy ne olursa olsun kare o boyda yeniden çizilir; ekran görüntüsü büyütülmez, yazı ve yapılar keskin kalır.
  const BOYLAR = { yatay: [1800, 1200], dikey: [1080, 1920] };
  const SELAMLAR = { selam: document.documentElement.lang === 'en' ? ['Greetings', 'from İzmir'] : ["İzmir'den", 'selam'], sevgi: ["İzmir'den", 'sevgiler'], merhaba: ['Körfezden', 'merhaba'], yok: null };
  const KAGIT = '#f8f3e8', LACIVERT = '#14263f', KIREMIT = '#a8412a', PAY = 36;
  // Alt satır her çerçevede aynı: adres solda, veri kaynağı sağda iki satır
  function ayakYaz(g, x, y, en, renk, soluk) {
    g.save();
    gevrekCiz(g, x + 20, y - 13, 15);
    g.textAlign = 'left';
    g.fillStyle = renk;
    g.font = '700 34px ' + GOVDE_YAZI;
    g.fillText('izmir.cloud', x + 50, y);
    g.textAlign = 'right';
    g.fillStyle = soluk;
    g.font = '400 21px ' + GOVDE_YAZI;
    g.fillText('Harita verisi: İzmir Büyükşehir Belediyesi Açık Veri', x + en, y - 25);
    g.fillText('Portalı (CC BY 4.0) · © OpenStreetMap', x + en, y + 2);
    g.restore();
  }
  function karart(g, x, y, w, h, ustten, koyu) {
    const d = g.createLinearGradient(0, ustten ? y + h : y, 0, ustten ? y : y + h);
    d.addColorStop(0, 'rgba(12,25,45,0)');
    d.addColorStop(1, 'rgba(12,25,45,' + koyu + ')');
    g.fillStyle = d;
    g.fillRect(x, y, w, h);
  }
  // Çini bordürü: beyaz zemin üstünde kobalt sekiz yapraklı çiçek, köşelerde turkuaz
  function ciniKaro(b) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), o = b / 2;
    c.width = c.height = b;
    g.fillStyle = '#f4f1e6';
    g.fillRect(0, 0, b, b);
    g.fillStyle = '#1f8f96';
    [[0, 0], [b, 0], [0, b], [b, b]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, b * 0.24, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = '#1d3f8c';
    for (let i = 0; i < 8; i++) { g.save(); g.translate(o, o); g.rotate((i * Math.PI) / 4); g.beginPath(); g.ellipse(0, -b * 0.23, b * 0.075, b * 0.17, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    g.fillStyle = '#c0392b';
    g.beginPath(); g.arc(o, o, b * 0.08, 0, Math.PI * 2); g.fill();
    return c;
  }
  const CERCEVELER = {
    klasik: { ad: 'Klasik', ciz(g, W, H, dik, kare, selam, not) {
      const alt = dik ? 330 : 236, w = W - 2 * PAY, h = H - PAY - alt, dip = PAY + h, b = dik ? 176 : 156;
      g.fillStyle = KAGIT;
      g.fillRect(0, 0, W, H);
      kapla(g, kare, PAY, PAY, w, h);
      g.fillStyle = KAGIT;
      if (selam) {
        karart(g, PAY, dip - h * 0.45, w, h * 0.45, false, 0.75);
        g.fillStyle = KAGIT;
        g.font = '400 ' + b + 'px ' + BASLIK_YAZI;
        g.fillText(selam[0], PAY + 44, dip - 50 - b * 0.96);
        g.fillText(selam[1], PAY + 44, dip - 50);
        martiCiz(g, [[PAY + 130, PAY + 110, 112], [PAY + 256, PAY + 72, 76], [PAY + 326, PAY + 138, 54]], KAGIT);
      }
      dalgaCiz(g, PAY, dip, w, KAGIT);
      const pw = 140, ph = 174, px = W - PAY - pw - 30, py = PAY + 30;
      g.fillRect(px, py, pw, ph);
      g.fillStyle = KIREMIT;
      g.fillRect(px + 10, py + 10, pw - 20, ph - 20);
      kuleCiz(g, px + pw / 2, py + 22, 102, KAGIT, LACIVERT);
      g.textAlign = 'center';
      g.font = '700 19px ' + GOVDE_YAZI;
      g.fillStyle = KAGIT;
      g.fillText('İZMİR 35', px + pw / 2, py + ph - 20);
      g.textAlign = 'left';
      if (not) { g.fillStyle = LACIVERT; g.textBaseline = 'top'; yaziKutusu(g, not, PAY + 6, dip + (dik ? 44 : 30), w - 12, dik ? 58 : 50, 2, BASLIK_YAZI, 'italic 400'); g.textBaseline = 'alphabetic'; }
      else { siluetCiz(g, PAY, H - 92, dik ? 700 : 560, '#d3c8ae'); gemiCiz(g, W - PAY - 220, H - 94, 210, LACIVERT); }
      ayakYaz(g, PAY + 4, H - 36, w - 8, KIREMIT, '#555f6c');
    } },
    afis: { ad: 'Afiş', ciz(g, W, H, dik, kare, selam, not) {
      kapla(g, kare, 0, 0, W, H);
      karart(g, 0, 0, W, H * 0.4, true, 0.72);
      karart(g, 0, H * 0.5, W, H * 0.5, false, 0.92);
      g.textAlign = 'center';
      g.fillStyle = KAGIT;
      // Harfler aralıklı: tarayıcının harf aralığı desteğine bağlı kalmadan tek tek dizilir
      const b = dik ? 250 : 240, ara = b * 0.1, harf = [...'İZMİR'], tepe = dik ? 380 : 290;
      g.font = '700 ' + b + 'px ' + BASLIK_YAZI;
      const en = harf.map((k) => g.measureText(k).width);
      let x = (W - en.reduce((t, k) => t + k + ara, -ara)) / 2;
      g.textAlign = 'left';
      harf.forEach((k, i) => { g.fillText(k, x, tepe); x += en[i] + ara; });
      g.textAlign = 'center';
      if (selam) { g.font = '400 ' + (dik ? 98 : 104) + 'px ' + BASLIK_YAZI; g.fillText(selam.join(' '), W / 2, H - (not ? (dik ? 370 : 296) : 190)); }
      if (not) { g.textBaseline = 'top'; yaziKutusu(g, not, W / 2, H - (dik ? 318 : 254), W - 180, dik ? 54 : 48, 2, BASLIK_YAZI, 'italic 400'); g.textBaseline = 'alphabetic'; }
      g.fillStyle = 'rgba(248,243,232,.6)';
      g.fillRect(60, H - 122, W - 120, 2);
      ayakYaz(g, 60, H - 54, W - 120, KAGIT, '#e6e0d2');
    } },
    pul: { ad: 'Pul', ciz(g, W, H, dik, kare, selam, not) {
      const k = dik ? 60 : 64, ust = dik ? 150 : 56, w = W - 2 * k, h = H - ust - (dik ? 500 : 290), ic = 40, serit = 128;
      g.fillStyle = KIREMIT;
      g.fillRect(0, 0, W, H);
      g.fillStyle = KAGIT;
      g.fillRect(k, ust, w, h);
      // Tırtık: kenar boyunca zemin renginde yarım daireler; iki kenarda da tam sayıya oturur
      g.fillStyle = KIREMIT;
      const nx = Math.round(w / 40), ny = Math.round(h / 40), daire = (x, y) => { g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill(); };
      for (let i = 0; i <= nx; i++) { daire(k + (i * w) / nx, ust); daire(k + (i * w) / nx, ust + h); }
      for (let i = 1; i < ny; i++) { daire(k, ust + (i * h) / ny); daire(k + w, ust + (i * h) / ny); }
      kapla(g, kare, k + ic, ust + ic, w - 2 * ic, h - ic - serit);
      const y = ust + h - 40;
      g.fillStyle = LACIVERT;
      g.font = '700 68px ' + BASLIK_YAZI;
      g.fillText('İZMİR', k + ic, y);
      kuleCiz(g, W / 2, ust + h - serit + 16, 92, KIREMIT, KAGIT);
      g.textAlign = 'right';
      g.fillText('35', k + w - ic, y);
      g.fillStyle = KAGIT;
      const alt = ust + h;
      g.textAlign = 'center';
      if (selam) { g.font = '400 ' + (dik ? 98 : 80) + 'px ' + BASLIK_YAZI; g.fillText(selam.join(' '), W / 2, alt + (dik ? 146 : 92)); }
      if (not) { g.textBaseline = 'top'; yaziKutusu(g, not, W / 2, alt + (selam ? (dik ? 192 : 118) : 50), W - 2 * k, dik ? 50 : 38, dik || !selam ? 2 : 1, BASLIK_YAZI, 'italic 400'); g.textBaseline = 'alphabetic'; }
      ayakYaz(g, k, H - 44, w, KAGIT, '#f3ddd0');
    } },
    cini: { ad: 'Çini', ciz(g, W, H, dik, kare, selam, not) {
      const b = 60, alt = dik ? 420 : 262, w = W - 2 * b, h = H - 2 * b;
      g.fillStyle = g.createPattern(ciniKaro(b), 'repeat');
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#1d3f8c';
      g.fillRect(b - 6, b - 6, w + 12, h + 12);
      g.fillStyle = '#f4f1e6';
      g.fillRect(b, b, w, h);
      kapla(g, kare, b + 14, b + 14, w - 28, h - alt - 14);
      const y = b + h - alt;
      g.textAlign = 'center';
      g.fillStyle = '#1d3f8c';
      if (selam) { g.font = '400 ' + (dik ? 98 : 84) + 'px ' + BASLIK_YAZI; g.fillText(selam.join(' '), W / 2, y + (dik ? 128 : 92)); }
      if (not) { g.fillStyle = LACIVERT; g.textBaseline = 'top'; yaziKutusu(g, not, W / 2, y + (selam ? (dik ? 170 : 114) : 46), w - 80, dik ? 50 : 38, dik || !selam ? 2 : 1, BASLIK_YAZI, 'italic 400'); g.textBaseline = 'alphabetic'; }
      ayakYaz(g, b + 24, H - b - 32, w - 48, '#1d3f8c', '#4b5666');
    } }
  };
  function kartpostalCiz(kare, sec, not) {
    const [W, H] = BOYLAR[sec.boy], c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = W;
    c.height = H;
    g.imageSmoothingQuality = 'high';
    CERCEVELER[sec.cerceve].ciz(g, W, H, H > W, kare, SELAMLAR[sec.selam], not);
    return c;
  }
  // Ziyaretçinin o anki bakışı: kamera yerinde durur, yalnız çizim boyu ve kadraj oranı değişir
  function bakisAl() {
    const k = S.camera;
    return { konum: k.position.clone(), donme: k.quaternion.clone() };
  }
  // Hazır manzaralar: [kamera, bakılan nokta], dünya koordinatı (x, yükseklik, z = -harita y)
  const MANZARA = { konak: [[-29, 9, 25], [-3, 8.2, 5]], kordon: [[2, 8, -36], [26, 4, -55]] };
  function manzara(ad, dikey) {
    let k, h;
    if (ad === 'vapur') {
      // Vapur önde, Saat Kulesi arkasında: suda duran ilk bakış seçilir
      const kule = S.yerler.find((y) => y.veri.id === 'saat-kulesi').grup.position, uygun = [];
      S.tasitlar.vapurlar().forEach((v) => {
        const a0 = Math.atan2(kule.z - v.z, kule.x - v.x), u = Math.hypot(kule.x - v.x, kule.z - v.z);
        [0.3, -0.3, 0.55, -0.55, 0.85, -0.85].forEach((s, i) => {
          const a = a0 + s, x = v.x - Math.cos(a) * 17, z = v.z - Math.sin(a) * 17;
          if ([0, 0.33, 0.66].every((t) => S.araziKodu(x + (v.x - x) * t, -(z + (v.z - z) * t)) === 0)) uygun.push([u + i * 12, [x, 4.6, z], [v.x + Math.cos(a0) * 12, dikey ? 4.5 : 2.6, v.z + Math.sin(a0) * 12]]);
        });
      });
      if (!uygun.length) return manzara('konak', dikey);
      [, k, h] = uygun.sort((a, b) => a[0] - b[0])[0];
    } else [k, h] = MANZARA[ad];
    const p = new THREE.PerspectiveCamera();
    p.position.fromArray(k);
    p.lookAt(new THREE.Vector3().fromArray(h));
    return { konum: p.position.clone(), donme: p.quaternion.clone() };
  }
  function kartKaresi(bakis, W, H) {
    const kam = S.camera, konum = kam.position.clone(), donme = kam.quaternion.clone(), oran = kam.aspect, fov = kam.fov;
    const gorunum = kam.view && kam.view.enabled ? Object.assign({}, kam.view) : null, c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    kam.clearViewOffset();
    kam.position.copy(bakis.konum);
    kam.quaternion.copy(bakis.donme);
    // Oran değişince görülen alan aynı kalsın: açı oranın kareköküyle, ölçülü sınırlar içinde değişir
    const kat = Math.min(1.3, Math.max(0.72, Math.sqrt(oran / (W / H))));
    kam.fov = (Math.atan(Math.tan((fov * Math.PI) / 360) * kat) * 360) / Math.PI;
    kam.aspect = W / H;
    kam.updateProjectionMatrix();
    kam.updateMatrixWorld();
    S.yerler.forEach((y) => { if (y.aglar) IZ.ayrintiSec(y.aglar, y.grup.position.distanceTo(bakis.konum) * S.goruntu.ayar.ayrinti / H); }); // ince parçalar bu bakışa göre
    try {
      const p = S.renderer.getPixelRatio();
      S.goruntu.boyut(W / p, H / p);
      kapla(c.getContext('2d'), ekranKaresi(), 0, 0, W, H);
    } finally {
      kam.position.copy(konum);
      kam.quaternion.copy(donme);
      kam.fov = fov;
      kam.aspect = oran;
      if (gorunum) kam.setViewOffset(gorunum.fullWidth, gorunum.fullHeight, gorunum.offsetX, gorunum.offsetY, gorunum.width, gorunum.height);
      kam.updateProjectionMatrix();
      kam.updateMatrixWorld();
      S.goruntu.boyut(window.innerWidth, window.innerHeight);
      ekranKaresi();
    }
    return c;
  }
  let kartNotu = '', kartNotuOneri = '', kartYeri = '';
  const kartSec = { boy: null, cerceve: 'klasik', selam: 'selam' };
  function kartpostal(kap) {
    // Yer kartından gelindiyse not yerin adıyla başlar; ziyaretçinin kendi yazdığı nota dokunulmaz, başka yoldan açılınca öneri kalkar
    if (kartNotu === kartNotuOneri) kartNotu = kartNotuOneri = kartYeri;
    kartYeri = '';
    if (!kartSec.boy) kartSec.boy = window.innerHeight > window.innerWidth ? 'dikey' : 'yatay';
    let bakis = bakisAl(), kare = null, secilenManzara = 'ben';
    kap.append(el('p', 'kesfetGiris', 'Haritada ne görüyorsanız kartpostalda o çıkar; ya da hazır manzaralardan birini seçin.'));
    const tuval = el('canvas', 'kartOnizleme');
    tuval.setAttribute('role', 'img');
    tuval.setAttribute('aria-label', "İzmir'den selam yazılı kartpostal önizlemesi");
    function tazele() {
      const c = kartpostalCiz(kare, kartSec, kartNotu.trim());
      tuval.width = c.width;
      tuval.height = c.height;
      tuval.classList.toggle('dikey', kartSec.boy === 'dikey');
      tuval.getContext('2d').drawImage(c, 0, 0);
    }
    function cek() { kare = kartKaresi(bakis, ...BOYLAR[kartSec.boy]); tazele(); }
    cek();
    // Seçenek satırı: [değer, yazı] düğmeleri; seçili olan basılı görünür
    const secenek = el('div', 'kartSecim');
    function satir(ad, liste, secili, sec) {
      const g = el('div'), etiket = el('span', '', ad);
      etiket.id = 'kartSecim-' + secenek.children.length;
      g.setAttribute('role', 'group');
      g.setAttribute('aria-labelledby', etiket.id);
      liste.forEach(([deger, yazi]) => {
        const b = dugme(yazi, null, () => { g.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); sec(deger); });
        b.setAttribute('aria-pressed', String(deger === secili));
        g.append(b);
      });
      secenek.append(etiket, g);
    }
    satir('Manzara', [['ben', 'Haritadaki'], ['konak', 'Konak'], ['kordon', 'Kordon'], ['vapur', 'Vapur']], 'ben', (d) => { secilenManzara = d; bakis = d === 'ben' ? bakisAl() : manzara(d, kartSec.boy === 'dikey'); cek(); });
    satir('Boy', [['yatay', 'Yatay'], ['dikey', 'Dikey (hikâye)']], kartSec.boy, (d) => { kartSec.boy = d; if (secilenManzara === 'vapur') bakis = manzara('vapur', d === 'dikey'); cek(); });
    satir('Çerçeve', Object.keys(CERCEVELER).map((k) => [k, CERCEVELER[k].ad]), kartSec.cerceve, (d) => { kartSec.cerceve = d; tazele(); });
    satir('Yazı', [['selam', "İzmir'den selam"], ['sevgi', "İzmir'den sevgiler"], ['merhaba', 'Körfezden merhaba'], ['yok', 'Yazısız']], kartSec.selam, (d) => { kartSec.selam = d; tazele(); });
    // Saat modu haritanın kendi düğmesiyle değişir; ışık oturunca aynı bakıştan yeniden çekilir
    const mod = document.querySelector('#modlar button[data-mod].secili');
    let isik = 0;
    satir('Işık', [['simdi', 'Şimdi'], ['gunduz', 'Gündüz'], ['gunbatimi', 'Gün batımı'], ['gece', 'Gece']], mod && mod.dataset.mod, (d) => {
      const m = document.querySelector('#modlar button[data-mod="' + d + '"]'), no = ++isik, son = Date.now() + 9000;
      if (m) m.click();
      (function bekle() {
        if (no !== isik || !kap.contains(tuval) || panel.hidden) return;
        if (S.gokyuzu.geciste && Date.now() < son) { setTimeout(bekle, 120); return; }
        cek();
      })();
    });
    const etiket = el('label', 'alanAdi', 'Notunuz (isteğe bağlı)'), not = el('input', 'alan');
    not.type = 'text';
    not.id = etiket.htmlFor = 'kartNot';
    not.maxLength = 110;
    not.placeholder = 'Gevrek sıcak, çay demli, bir sen eksiksin.';
    not.value = kartNotu;
    not.autocomplete = 'off';
    not.addEventListener('input', () => { kartNotu = not.value; tazele(); });
    const is = el('div', 'kesfetIs'), davetYeri = el('div');
    const ver = async (b, paylas) => {
      const blob = await tuvalBlob(tuval), ad = 'izmirden-selam-' + kartSec.boy + '.jpg';
      if (paylas) await resimPaylas(b, blob, ad, "İzmir'den selam! " + SITE);
      else { indir(blob, ad); duyur(b, 'İndirildi'); }
      olay('kartpostal', { notlu: !!kartNotu.trim(), paylasim: !!paylas, boy: kartSec.boy, cerceve: kartSec.cerceve });
      davet('kartpostal', davetYeri);
    };
    const paylasilir = dosyaPaylasilir();
    if (paylasilir) is.append(dugme('Paylaş', 'paylas', (b) => ver(b, true), 'ana'));
    is.append(dugme('İndir', 'indir', (b) => ver(b, false), paylasilir ? '' : 'ana'), dugme('Yeniden çek', 'donSag', () => { bakis = secilenManzara === 'ben' ? bakisAl() : manzara(secilenManzara, kartSec.boy === 'dikey'); cek(); }));
    kap.append(tuval, is, secenek, etiket, not, el('p', 'kesfetKaynak', 'Notunuz yalnız bu cihazda karta yazılır; bir yere gönderilmez.'), davetYeri);
  }
  const kartDugme = $('kartpostalDugme');
  if (kartDugme) {
    kartDugme.hidden = false;
    kartDugme.addEventListener('click', () => ac('kartpostal'));
  }
  // Yer kartındaki "Kartpostal yap": kart açıkken kamera o yere bakar, kartpostal aynı bakıştan çekilir (telefonda kart açıkken yandaki düğme görünmez)
  function kartaKartpostal(v, kutu) {
    if (!kutu || kutu.querySelector('.kartpostalYap')) return;
    kutu.append(dugme('Kartpostal yap', 'kamera', () => { kartYeri = v.ad.replace(/\s*\([^)]*\)/g, ''); olay('kartpostal-yer', { yer: v.id }); ac('kartpostal'); }, 'kartpostalYap'));
  }
  if (IZ.gurur && IZ.gurur.kartEkle) {
    const oncekiKartEkle = IZ.gurur.kartEkle;
    IZ.gurur.kartEkle = (v, kutu) => { oncekiKartEkle(v, kutu); kartaKartpostal(v, kutu); };
    if (S.secili && S.secili()) kartaKartpostal(S.secili(), $('kartBaglantilar')); // bu dosya yüklenmeden açılmış kart
  }

  // ---------- Bülten ----------
  const SUS = 'izmir-bulten-sus', TUR_SUS = 'izmir-bulten-tur-sus', GONDERILDI = 'izmir-bulten-gonderildi';
  const bultenAcik = () => { const a = IZ.AYAR.bulten; return !!(a && a.acik && a.adres); };
  const yeniMi = (ad) => Date.now() - (+oku('localStorage', ad) || 0) < 30 * GUN;
  const kayitli = () => Date.now() - (+oku('localStorage', GONDERILDI) || 0) < 365 * GUN; // kaydolana bir yıl sorulmaz
  function ornekBulten(kap) {
    katlanir(kap, 'Neye benziyor? Örneğe bakın', (d) => {
      const m = el('div', 'bultenOrnek'), ul = el('ul', 'kisaListe'), simdi = Date.now();
      m.append(el('small', '', 'Örnek bülten'), el('b', '', "İzmir'de bu hafta ne var?"), el('p', '', 'Selam İzmirli, çayını koy. Bu haftadan seçtiklerimiz:'), ul, el('p', '', 'Haftaya yine bir gevrek molasında görüşürüz.'));
      d.append(m);
      const satir = (sol, sag) => { const li = el('li'); li.append(el('b', '', sol), el('span', '', sag)); ul.append(li); };
      d.addEventListener('toggle', () => {
        etkinlikler().then((k) => k.liste.filter((e) => e.bas >= simdi).sort((a, b) => a.bas - b.bas).slice(0, 3).forEach((e) => satir(gunAy(e.bas), e.ad + (e.nerede ? ', ' + e.nerede : ''))), () => {}).then(() => {
          const s = takvimSirala(simdi)[0];
          satir(s.bas ? gunAy(s.bas) : ayAdlari(s.t), s.t.ad);
        });
      }, { once: true });
    });
  }
  let formNo = 0;
  function bultenForm(kaynak) {
    const f = el('form', 'bultenForm'), no = ++formNo, a = IZ.AYAR.bulten;
    f.noValidate = true; // iletiler aşağıda Türkçe yazılır
    const tuzak = el('input'); // yalnız robotlar doldurur
    tuzak.name = 'website'; tuzak.tabIndex = -1; tuzak.autocomplete = 'off'; tuzak.hidden = true;
    const etiket = el('label', 'alanAdi', 'E-posta adresiniz'), posta = el('input', 'alan'), hata = el('p', 'formHata');
    posta.type = 'email';
    posta.name = 'email';
    posta.id = etiket.htmlFor = 'bultenPosta' + no;
    posta.autocomplete = 'email';
    posta.maxLength = 254;
    posta.required = true;
    hata.id = 'bultenHata' + no;
    hata.setAttribute('role', 'alert');
    posta.setAttribute('aria-describedby', hata.id);
    const riza = el('label', 'riza'), kutu = el('input');
    kutu.type = 'checkbox';
    kutu.required = true;
    kutu.setAttribute('aria-describedby', hata.id);
    riza.append(kutu, el('span', '', 'E-posta adresimin haftalık İzmir bültenini göndermek için işlenmesine ve aydınlatma metninde yazan sunucularda saklanmasına açık rıza veriyorum.'));
    const bilgi = el('p', 'kesfetKaynak'), gonder = el('button', 'ana', 'Beni de yazın'), is = el('div', 'kesfetIs');
    bilgi.append(disBaglanti('Aydınlatma metni', 'gizlilik.html'), '. E-postanıza gelen bağlantıyla onaylamadan listeye girmezsiniz. Her bültenden tek dokunuşla çıkabilirsiniz.');
    gonder.type = 'submit';
    is.append(gonder);
    f.append(tuzak, etiket, posta, riza, hata, is, bilgi);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      posta.value = posta.value.trim();
      posta.removeAttribute('aria-invalid');
      const yanlis = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(posta.value) ? posta : !kutu.checked ? kutu : null;
      hata.textContent = yanlis === posta ? 'Bu adres eksik görünüyor. Bir harf kaçmış olabilir mi?' : yanlis ? 'Size yazabilmemiz için onay kutusunu işaretlemeniz gerekiyor.' : '';
      if (yanlis) {
        if (yanlis === posta) posta.setAttribute('aria-invalid', 'true');
        yanlis.focus();
        return;
      }
      gonder.disabled = true;
      try {
        const ulasilamadi = 'Bülten kaydına şu an ulaşılamıyor. Biraz sonra yeniden deneyin.';
        let y, n;
        try { y = await fetch(a.adres, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ posta: posta.value, onay: true, tuzak: tuzak.value }) }); n = await y.json(); } catch (h) { throw new Error(ulasilamadi); }
        if (!y.ok) throw new Error(n.hata || ulasilamadi);
        IZ.bulten.kaydoldu();
        olay('bulten', { kaynak });
        const son = el('div', 'bultenTamam'), metin = el('p');
        son.tabIndex = -1;
        metin.append(el('b', '', 'Son adım e-postanızda.'), ' Gelen onay bağlantısına dokununca listeye girersiniz. Birkaç dakikada gelmezse istenmeyen klasörüne bakın.');
        son.append(IZ.ikon('onay'), metin, dugme('Formu yeniden aç', '', () => { son.replaceWith(f); posta.focus(); }));
        f.replaceWith(son);
        son.focus();
      } catch (h) { hata.textContent = h.message; } finally { gonder.disabled = false; }
    });
    return f;
  }
  function bultenTanitim(kap, kaynak) {
    const h = el('h3', '', "Her perşembe: İzmir'de ne var?");
    kap.setAttribute('aria-label', 'Haftalık bülten');
    kap.append(h, el('p', '', 'Haftanın konseri, sergisi, şenliği tek e-postada. Bir gevrek molasında okunur, ücretsizdir.'));
    ornekBulten(kap);
    kap.append(bultenForm(kaynak));
  }
  // Etkinlik bölümünün sonundaki sabit form: okuyanın karşısına en altta çıkar, kendiliğinden açılmaz
  function bultenGom(kap) {
    if (!bultenAcik() || kayitli()) return;
    const k = el('section', 'bultenKutu');
    bultenTanitim(k, 'etkinlik');
    kap.append(k);
  }
  // Bülten hiçbir yoldan erken sorulmaz: ziyaretçi oturumda en az 3 ayrı yere bakmış olmalı ve oturumda yalnız bir kez sorulur
  const bakilan = new Set(), sorulabilir = () => bakilan.size >= 3 && !oku('sessionStorage', SUS), soruldu = () => yaz('sessionStorage', SUS, '1');
  new MutationObserver(() => { const v = S.secili(); if (v && !S.oyunAktif) bakilan.add(v.id); }).observe($('kartAd'), { childList: true, characterData: true, subtree: true });
  // Doğru anda çıkan küçük davet. kap verilirse onun içinde, verilmezse ekranın altında açılır.
  // Oturumda en çok bir kez; kapatılırsa ya da form gönderilirse 30 gün çıkmaz.
  let davetAcildi = false;
  function davet(kaynak, kap) {
    if (!bultenAcik() || davetAcildi || !sorulabilir() || yeniMi(SUS) || kayitli()) return false;
    davetAcildi = true;
    soruldu();
    const k = el('section', kap ? 'bultenKutu' : 'panel bultenDavet'), kapat = el('button', 'bultenKapat', '×');
    const tus = (e) => { if (e.key === 'Escape' && !kap) bitir(); };
    const bitir = () => {
      yaz('localStorage', SUS, String(Date.now()));
      window.removeEventListener('keydown', tus);
      k.remove();
    };
    kapat.type = 'button';
    kapat.setAttribute('aria-label', 'Daveti kapat');
    kapat.addEventListener('click', bitir);
    window.addEventListener('keydown', tus);
    k.append(kapat);
    bultenTanitim(k, kaynak);
    (kap || document.body).append(k);
    olay('bulten-davet', { kaynak });
    return true;
  }
  // Duyuru şeridi: bir süre gezene çıkar, kapatılırsa 30 gün görünmez. Oyun, tur, açık kart ya da sohbet sırasında ve bunlardan sonraki 30 saniyede bekler.
  let mesgul = 0;
  function duyuru() {
    if (yeniMi(SUS) || kayitli() || davetAcildi || oku('sessionStorage', SUS)) return;
    if (document.hidden || document.querySelector('.yDavet, .bultenDavet, #topluluk.acik, dialog[open], #kart:not([hidden]), #kesfet:not([hidden])') || S.oyunAktif || S.turda() || document.body.matches('.yurek, .bilmece, .yas, .gunluk, .taksi, .ucus, .oyun, .zaman')) mesgul = Date.now();
    if (!sorulabilir() || Date.now() - mesgul < 30000) { setTimeout(duyuru, 5000); return; }
    soruldu();
    const k = el('aside', 'panel yDavet bultenDuyuru'), kaldir = () => k.remove();
    k.setAttribute('aria-label', 'Bülten duyurusu');
    const kapat = el('button', '', '×');
    kapat.type = 'button'; kapat.setAttribute('aria-label', 'Duyuruyu kapat');
    kapat.addEventListener('click', () => { yaz('localStorage', SUS, String(Date.now())); kaldir(); });
    k.append(el('p', '', 'Haftalık bülten almak ister misiniz?'), dugme('Evet, isterim', '', () => { kaldir(); ac('bulten'); }, 'bultenEvet'), kapat);
    document.body.append(k);
    olay('bulten-davet', { kaynak: 'duyuru' });
  }
  // Turda üçüncü duraktan sonra ya da tur bitince sorulur; "Şimdi değil" denirse 30 gün sorulmaz
  function turSonu(nasil) {
    if (!bultenAcik() || !sorulabilir() || kayitli() || yeniMi(TUR_SUS) || document.querySelector('.bultenDavet')) return;
    if (S.oyunAktif || document.querySelector('dialog[open], #kesfet:not([hidden]), #oyun:not([hidden]), #defter:not([hidden]), #hakkinda:not([hidden]), #topluluk.acik') || document.body.matches('.yurek, .bilmece, .yas, .gunluk, .taksi, .ucus, .oyun, .zaman')) return;
    soruldu();
    const k = el('section', 'panel bultenDavet'), is = el('div', 'kesfetIs');
    const bitir = () => { yaz('localStorage', TUR_SUS, String(Date.now())); window.removeEventListener('keydown', tus); k.remove(); };
    const tus = (e) => { if (e.key === 'Escape') bitir(); };
    const kapat = el('button', 'bultenKapat', '×');
    kapat.type = 'button'; kapat.setAttribute('aria-label', 'Daveti kapat'); kapat.addEventListener('click', bitir);
    window.addEventListener('keydown', tus);
    k.setAttribute('aria-label', 'Haftalık bülten'); k.tabIndex = -1;
    is.append(dugme('Evet, abone olayım', '', () => { S.turDurdur(); k.replaceChildren(kapat); bultenTanitim(k, 'tur'); const p = k.querySelector('input[type=email]'); if (p) p.focus(); }, 'ana'), dugme('Şimdi değil', '', bitir));
    k.append(kapat, el('h3', '', nasil === 'bitti' ? 'Tur bitti, İzmir bitmedi' : 'Gezi hoşunuza gitti mi?'), el('p', '', 'Bültenimize abone olup İzmir etkinliklerinden haberdar olmak ister misiniz? Haftada bir e-posta, ücretsiz.'), is);
    document.body.append(k);
    if (nasil !== 'suruyor') k.focus({ preventScroll: true }); // süren turda klavye odağı yerinde kalır
    olay('bulten-davet', { kaynak: 'tur' });
  }
  // Sağ üstteki bülten simgesi: sade bir düğme. Rozet ve yanıp sönme yok; gelen bildirim sanılıyordu. Kaydolana görünmez.
  function zilTazele() {
    const z = $('bultenZil');
    if (z) z.hidden = !bultenAcik() || kayitli();
  }
  IZ.bulten = { davet, turSonu, kaydoldu: () => { yaz('localStorage', GONDERILDI, String(Date.now())); zilTazele(); } };
  if ($('bultenZil')) $('bultenZil').addEventListener('click', () => {
    document.querySelectorAll('.bultenDuyuru').forEach((e) => e.remove());
    ac('bulten');
  });
  const zilDar = window.matchMedia('(max-width: 720px) and (orientation: portrait)'), zilYer = () => { const z = $('bultenZil'); if (z) (zilDar.matches ? $('solBaslik').insertBefore(z, $('listeDugme')) : $('modlar').prepend(z)); };
  zilDar.addEventListener('change', zilYer); zilYer();
  zilTazele();
  if (bultenAcik()) setTimeout(duyuru, IZ.AYAR.bulten.duyuru || 40000);

  // ---------- Kurulum ----------
  bolumEkle({ id: 'bu-hafta', ad: 'Bu hafta', ciz: buHafta });
  if (bultenAcik()) {
    bolumEkle({ id: 'bulten', ad: 'Bülten', ciz: (kap) => bultenTanitim(kap.appendChild(el('section', 'bultenKutu')), 'baglanti') });
    const b = $('bultenDugme');
    if (b) { b.parentElement.hidden = false; b.addEventListener('click', () => ac('bulten')); }
  }
  bolumEkle({ id: 'takvim', ad: 'Takvim', ciz: takvim });
  bolumEkle({ id: 'kartpostal', ad: 'Kartpostal', ciz: kartpostal });
  IZ.kesfet = { ac, kapa, bolumEkle, el, dugme, duyur, olay, oku, yaz, waGonder, haritadaGoster, yerKaresi, bakisAl, kartKaresi, kartpostalCiz, KART_BOYLARI: BOYLAR, martiCiz, gemiCiz, siluetCiz, kuleCiz, yaziKutusu, kopyala, baglantiPaylas, indir, resimPaylas, dosyaPaylasilir, tuvalBlob, BASLIK_YAZI, GOVDE_YAZI, SITE };
  // izmir.cloud/#takvim gibi bağlantılar bölümü doğrudan açar
  function adrestenAc() {
    const id = location.hash.slice(1);
    if ([...bolumler, ...gizliBolum].some((b) => b.id === id)) ac(id);
  }
  window.addEventListener('hashchange', adrestenAc);
  (function bekle() { if (document.body.classList.contains('hazir')) adrestenAc(); else setTimeout(bekle, 150); })();
})();
