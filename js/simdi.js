// "İzmir'de şu an": hava ve rüzgâr, sıradaki vapurlar, nöbetçi eczaneler, günün pazarları, barajlar.
// Keşfet panelinin "Bugün" sekmesinin başında durur (js/gunluk.js çağırır); iskelelerin kartına sıradaki vapurları ekler.
// Canlı bilgi kendi sunucumuzdan gelir (hatira/simdi.js); sunucu yoksa yalnız pazarlar görünür (js/pazarlar.js).
(function () {
  'use strict';
  const IZ = window.IZ, K = IZ && IZ.kesfet;
  if (!K) return;
  const { el, oku, yaz } = K, ayar = IZ.AYAR || {}, EN = document.documentElement.lang === 'en';
  const adres = ayar.hatira !== undefined ? ayar.hatira : location.hostname === 'izmir.cloud' ? '/hatira-api' : '';
  const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'], BM = 'https://openapi.izmir.bel.tr';
  const RUZGAR = ['Yıldız', 'Poyraz', 'Gündoğusu', 'Keşişleme', 'Kıble', 'Lodos', 'Günbatısı', 'Karayel'], YON = ['kuzeyden', 'kuzeydoğudan', 'doğudan', 'güneydoğudan', 'güneyden', 'güneybatıdan', 'batıdan', 'kuzeybatıdan'];
  const yerel = () => new Date(Date.now() + 10800000), saat = () => yerel().toISOString().slice(11, 16), gunu = () => yerel().getUTCDay() || 7; // Türkiye saati, UTC+3
  const tarih = (t) => new Intl.DateTimeFormat(EN ? 'en' : 'tr', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(t.slice(0, 10) + 'T12:00:00Z'));
  const bag = (yazi, href, sinif) => { const a = el('a', sinif || '', yazi); a.href = href; if (/^http/.test(href)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(el('span', 'gizliYazi', ' (yeni sekmede açılır)')); } return a; };
  const yolTarifi = (k) => bag('Yol tarifi', 'https://www.google.com/maps/dir/?api=1&destination=' + k[0] + ',' + k[1]);
  const ozel = (e) => { e.classList.add('ceviriYok'); return e; };

  let son = null, an = 0, suren = null;
  function al() {
    if (!adres) return Promise.resolve(null);
    if (son && Date.now() - an < 300000) return Promise.resolve(son);
    suren = suren || fetch(adres + '/simdi', { credentials: 'omit' }).then((y) => { if (!y.ok) throw 0; return y.json(); }).then((v) => { son = v; an = Date.now(); return v; }, () => son).finally(() => { suren = null; });
    return suren;
  }

  // Varış iskelesi → bugün kalan ilk üç sefer
  function siradaki(v, iskele) {
    const s = saat(), cikan = new Map();
    ((v && v.gun === yerel().toISOString().slice(0, 10) && v.iskele[iskele]) || []).forEach(([k, nereye, araba]) => nereye.forEach((n) => { const l = cikan.get(n) || cikan.set(n, []).get(n); if (k >= s && l.length < 3) l.push([k, araba]); }));
    return [...cikan].sort((a, b) => (a[1][0] || ['99'])[0].localeCompare((b[1][0] || ['99'])[0]));
  }
  function seferler(kap, v, iskele) {
    const l = siradaki(v, iskele), ul = el('ul', 'simdiVapur');
    if (!l.some((x) => x[1].length)) { kap.append(el('p', '', l.length ? 'Bu iskeleden bugünkü seferler bitti.' : 'Bu iskeleden bugün sefer yok.')); return; }
    l.filter((x) => x[1].length).forEach(([n, s]) => { const li = el('li'); li.append(ozel(el('b', '', n)), ozel(el('span', '', s.map((x) => x[0]).join(', ')))); if (s[0][1]) li.append(el('small', '', 'arabalı')); ul.append(li); });
    const p = el('p', 'simdiNot', 'Tarifeye göre. Hava bozuksa seferler değişebilir: ');
    p.append(bag('İzdeniz sefer saatleri', 'https://www.izdeniz.com.tr/'));
    kap.append(ul, p);
  }

  let no = 0;
  function secim(ad, degerler, secili, degisti) {
    const k = el('p', 'simdiSec'), e = el('label', '', ad), s = el('select', 'alan');
    s.id = e.htmlFor = 'simdiSec' + ++no;
    degerler.forEach((d) => { const o = ozel(el('option', '', d)); o.value = d; s.append(o); });
    s.value = degerler.includes(secili) ? secili : degerler[0];
    s.addEventListener('change', () => degisti(s.value));
    k.append(e, s);
    return { kutu: k, s };
  }
  function bolum(kap, simge, baslik, ozet, ciz) {
    const d = el('details', 'simdiBolum'), s = el('summary'), y = el('span'), ic = el('div', 'simdiIc');
    y.append(el('b', '', baslik), ozet);
    s.append(IZ.ikon(simge), y, IZ.ikon('ileri'));
    d.append(s, ic);
    d.addEventListener('toggle', () => { if (d.open && !ic.childElementCount) ciz(ic); });
    kap.append(d);
  }
  const ILCEM = 'izmir-ilcem', ISKELEM = 'izmir-iskelem', sirala = (l) => [...new Set(l)].filter(Boolean).sort((a, b) => a.localeCompare(b, 'tr'));

  function havaYaz(p) {
    const o = IZ.hava && IZ.hava.olcum && IZ.hava.olcum();
    if (!o) return;
    p.replaceChildren(el('b', '', Math.round(o.derece) + '°'), ' ', el('span', '', IZ.hava.cevir(o).ad));
    if (typeof o.ruzgar !== 'number') return;
    const y = Math.round(o.yon / 45) % 8;
    p.append(' · ', el('span', '', o.ruzgar < 6 ? 'rüzgâr yok denecek kadar az' : RUZGAR[y] + ' esiyor'));
    if (o.ruzgar >= 6) p.append(' ', el('small', '', '(' + YON[y] + ' ' + Math.round(o.ruzgar) + ' km/sa)'));
    if (y === 5 && (o.ruzgar >= 30 || o.hamle >= 50)) p.append(el('span', 'simdiUyari', 'Lodos sert: vapur seferlerine bakmadan yola çıkmayın.'));
  }

  function vapurCiz(kap, v) {
    const l = Object.keys(v.iskele).filter((x) => v.iskele[x].length), ilk = l.includes(oku('localStorage', ISKELEM)) ? oku('localStorage', ISKELEM) : 'Konak', liste = el('div');
    const ciz = (x) => { liste.replaceChildren(); seferler(liste, v, x); };
    liste.setAttribute('aria-live', 'polite');
    kap.append(secim('Kalkış iskelesi', l, ilk, (x) => { yaz('localStorage', ISKELEM, x); ciz(x); }).kutu, liste);
    ciz(l.includes(ilk) ? ilk : l[0]);
  }
  const ilcesi = (x) => x.ilce || 'Diğer';
  function eczaneCiz(kap, v) {
    const l = sirala(v.liste.map(ilcesi)), liste = el('ul', 'simdiListe'), ilk = oku('localStorage', ILCEM);
    const ciz = (ilce) => liste.replaceChildren(...v.liste.filter((x) => ilcesi(x) === ilce).map((x) => {
      const li = el('li'), is = el('span', 'simdiIs');
      li.append(ozel(el('b', '', x.ad)), ozel(el('small', '', x.bolge + (x.not ? ' · ' + x.not : ''))), ozel(el('span', '', x.adres)));
      if (x.tel) is.append(ozel(bag(x.tel.replace(/^0?(\d{3})(\d{3})(\d\d)(\d\d)$/, '0$1 $2 $3 $4'), 'tel:+90' + x.tel.replace(/^0/, ''))));
      if (x.k) is.append(yolTarifi(x.k));
      li.append(is);
      return li;
    }));
    const s = secim('İlçeniz', l, l.includes(ilk) ? ilk : 'Konak', (x) => { yaz('localStorage', ILCEM, x); ciz(x); });
    liste.setAttribute('aria-live', 'polite');
    ciz(s.s.value);
    const p = el('p', 'simdiNot');
    p.append(el('span', '', tarih(v.bas) + ' saat 08.00\'de başlayan nöbet. Gitmeden önce telefonla sorun. Acil durumda '), bag('112', 'tel:112'), '.');
    // Seçili ilçenin nöbetçileri tek mesajda: ad, bölge, adres ve telefon. Liste uzun olduğu için düğme listenin üstünde durur.
    const g = gonder(() => {
      const ilce = s.s.value, c = IZ.cevir || ((x) => x);
      return [ilce === 'Diğer' ? c('Nöbetçi eczaneler') : ilce + ' ' + c('nöbetçi eczaneleri'), EN ? 'On duty from 08:00 on ' + tarih(v.bas) + '.' : tarih(v.bas) + ' saat 08.00\'de başlayan nöbet.']
        .concat(v.liste.filter((x) => ilcesi(x) === ilce).map((x) => '• ' + x.ad + (x.bolge ? ', ' + x.bolge : '') + (x.adres ? ': ' + x.adres : '') + (x.tel ? ' Tel: ' + x.tel.replace(/^0?(\d{3})(\d{3})(\d\d)(\d\d)$/, '0$1 $2 $3 $4') : '')), [c('Gitmeden önce telefonla sorun.')]).join('\n');
    }, 'eczane-whatsapp');
    g.classList.add('ust');
    kap.append(s.kutu, g, liste, p);
  }
  // "WhatsApp'tan gönder": listeyi düz yazı olarak, sonunda haritasız "Bugün İzmir'de" sayfasının (bugun/, araclar/yer_sayfalari.js) bağlantısıyla yollar
  function gonder(metin, olayAdi) {
    const k = el('div', 'kesfetIs simdiGonder');
    k.append(K.dugme('WhatsApp\'tan gönder', 'sohbet', () => { K.waGonder(metin() + '\n' + K.SITE + (EN ? '?dil=en#bugun' : 'bugun/')); K.olay(olayAdi); }));
    return k;
  }
  function pazarCiz(kap) {
    const P = IZ.PAZARLAR, l = sirala(P.map((x) => x[1])), liste = el('ul', 'simdiListe'), gunler = el('div', 'simdiGun'), ilk = oku('localStorage', ILCEM);
    let gun = gunu(), ilce = l.includes(ilk) ? ilk : 'Konak';
    function ciz() {
      const bu = P.filter((x) => x[1] === ilce && x[3].includes(gun));
      [...gunler.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === gun)));
      liste.replaceChildren(...bu.map((x) => { const li = el('li'), is = el('span', 'simdiIs'); is.append(yolTarifi([x[4], x[5]])); li.append(ozel(el('b', '', x[0])), is); return li; }));
      if (!bu.length) liste.append(el('li', '', 'Bu ilçede o gün için kayıtlı pazar yok.'));
    }
    GUNLER.forEach((g, i) => { const b = K.dugme(g, '', () => { gun = i + 1; ciz(); }); if (i + 1 === gunu()) b.append(el('small', '', 'bugün')); gunler.append(b); });
    gunler.setAttribute('role', 'group'); gunler.setAttribute('aria-label', 'Gün');
    liste.setAttribute('aria-live', 'polite');
    kap.append(secim('İlçeniz', l, ilce, (x) => { ilce = x; yaz('localStorage', ILCEM, x); ciz(); }).kutu, gunler, liste, gonder(() => {
      const c = IZ.cevir || ((x) => x), bu = P.filter((x) => x[1] === ilce && x[3].includes(gun));
      return [ilce + ', ' + c(GUNLER[gun - 1]) + ' ' + c('günü kurulan pazarlar')].concat(bu.length ? bu.map((x) => '• ' + x[0]) : [c('Bu ilçede o gün için kayıtlı pazar yok.')]).join('\n');
    }, 'pazar-whatsapp'), el('p', 'simdiNot', 'Kurulduğu gün belediyenin kaydında yazan pazarlar. Bayramda ve kötü havada değişebilir.'));
    ciz();
  }
  function barajCiz(kap, v) {
    const ul = el('ul', 'simdiBaraj');
    v.liste.forEach(([ad, n]) => { const li = el('li'), c = el('i'); c.style.setProperty('--n', Math.min(100, Math.max(0, n)) + '%'); c.setAttribute('aria-hidden', 'true'); li.append(ozel(el('b', '', ad)), ozel(el('span', '', (EN ? n.toFixed(1) + '%' : '%' + n.toFixed(1).replace('.', ',')))), c); ul.append(li); });
    kap.append(ul, el('p', 'simdiNot', tarih(v.gun) + ' ölçümü, doluluk oranı.'));
  }

  function ciz(kap) {
    const kutu = el('section', 'simdi'), hava = el('p', 'simdiHava'), govde = el('div'), durum = el('p', 'simdiNot', adres ? 'Belediyeden güncel bilgi geliyor…' : '');
    durum.setAttribute('role', 'status');
    kutu.append(el('h3', '', 'İzmir\'de şu an'), hava, govde, durum);
    kap.append(kutu);
    havaYaz(hava);
    const kur = (v) => {
      govde.replaceChildren(); durum.textContent = '';
      if (v && v.vapur && v.vapur.iskele) {
        const i = oku('localStorage', ISKELEM), k = v.vapur.iskele[i] && v.vapur.iskele[i].length ? i : v.vapur.iskele.Konak ? 'Konak' : Object.keys(v.vapur.iskele)[0], s = siradaki(v.vapur, k).find((x) => x[1].length), o = el('small');
        if (s) o.append(ozel(el('span', '', k + ' → ' + s[0] + ' ' + s[1][0][0]))); else o.textContent = 'Bugünkü seferler bitti';
        bolum(govde, 'vapur', 'Sıradaki vapur', o, (x) => vapurCiz(x, v.vapur));
      }
      if (v && v.eczane) bolum(govde, 'eczane', 'Nöbetçi eczane', el('small', '', v.eczane.liste.length + ' eczane nöbetçi'), (x) => eczaneCiz(x, v.eczane));
      if (IZ.PAZARLAR) bolum(govde, 'alisveris', 'Bugün kurulan pazarlar', el('small', '', IZ.PAZARLAR.filter((x) => x[3].includes(gunu())).length + ' semt pazarı'), pazarCiz);
      if (v && v.baraj) { const t = v.baraj.liste.find((x) => /Tahtalı/.test(x[0])) || v.baraj.liste[0]; bolum(govde, 'damla', 'Barajlar', ozel(el('small', '', t[0].replace(' Barajı', '') + ' ' + (EN ? t[1].toFixed(1) + '%' : '%' + t[1].toFixed(1).replace('.', ',')))), (x) => barajCiz(x, v.baraj)); }
      const p = el('p', 'simdiNot'); p.append('Kaynak: ', bag('İzmir Büyükşehir Belediyesi Açık Veri Portalı', 'https://acikveri.bizizmir.com/'), ' (CC BY 4.0)'); govde.append(p);
      if (adres && !v) durum.textContent = 'Güncel bilgi şu an alınamadı. Biraz sonra yeniden bakın.';
    };
    if (!adres) kur(null); else al().then((v) => { if (kutu.isConnected) { kur(v); havaYaz(hava); } });
  }

  // İskelelerin ve yanı başlarındaki yerlerin kartı
  const KART = { pasaport: 'Pasaport', 'karsiyaka-iskele': 'Karşıyaka', 'saat-kulesi': 'Konak', 'konak-pier': 'Konak', bostanli: 'Bostanlı' };
  function kart(v, kutu) {
    const govde = kutu.parentNode, eski = govde.querySelector('.kartVapur'), iskele = KART[v.id];
    if (eski) eski.remove();
    if (iskele) al().then((c) => {
      const s = IZ.sahne.secili();
      if (!c || !c.vapur || !s || s.id !== v.id || govde.querySelector('.kartVapur') || !siradaki(c.vapur, iskele).length) return;
      const k = el('section', 'kartVapur');
      k.append(el('h3', '', iskele + ' İskelesi\'nden sıradaki vapurlar'));
      seferler(k, c.vapur, iskele);
      kutu.before(k);
    });
  }
  const kartEkle = IZ.gurur.kartEkle;
  IZ.gurur.kartEkle = (v, kutu) => { kartEkle(v, kutu); kart(v, kutu); };
  IZ.simdi = { ciz, siradaki };
  if (IZ.sahne.secili()) kart(IZ.sahne.secili(), document.getElementById('kartBaglantilar')); // yer bağlantısıyla açılan kart bu dosyadan önce çizilir
})();
