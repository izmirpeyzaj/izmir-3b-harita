// "Şimdi" modu: harita, İzmir'de o an saat ve hava nasılsa öyle açılır. Güneşin yüksekliği burada hesaplanır (ağ gerekmez);
// hava durumu kendi sunucumuzdan (hatira/hava.js) 15 dakikada bir gelen birkaç sayıdır. Sunucu yoksa hava açık sayılır.
(function () {
  const IZ = window.IZ, RAD = Math.PI / 180, dugme = document.querySelector('#modlar [data-mod=simdi]');
  // Güneşin İzmir'deki (38,42 K, 27,14 D) yüksekliği, derece
  function gunes(ms) {
    const g = ms / 86400000 - 10957.5, L = 280.46 + 0.9856474 * g, a = (357.528 + 0.9856003 * g) * RAD;
    const b = (L + 1.915 * Math.sin(a) + 0.02 * Math.sin(2 * a)) * RAD, e = 23.439 * RAD, D = Math.asin(Math.sin(e) * Math.sin(b)), S = Math.atan2(Math.cos(e) * Math.sin(b), Math.cos(b));
    const saat = (280.46062 + 360.98564737 * g + 27.14) * RAD - S;
    return Math.asin(Math.sin(38.42 * RAD) * Math.sin(D) + Math.cos(38.42 * RAD) * Math.cos(D) * Math.cos(saat)) / RAD;
  }
  // Dünya Meteoroloji Örgütü hava kodları
  function cevir(h) {
    if (!h) return { ad: '', kapali: 0, yagis: 0, kar: 0, sis: 0 };
    const k = h.kod, kar = (k >= 71 && k <= 77) || k === 85 || k === 86, yagmur = !kar && k >= 51, sis = k === 45 || k === 48, siddet = [55, 63, 81].includes(k) ? 0.75 : [65, 67, 75, 82, 86].includes(k) || k >= 95 ? 1 : 0.5;
    return {
      ad: k >= 95 ? 'fırtınalı' : kar ? 'karlı' : yagmur ? 'yağmurlu' : sis ? 'sisli' : h.bulut > 75 ? 'bulutlu' : h.bulut > 30 ? 'parçalı bulutlu' : 'açık',
      kapali: yagmur || kar ? Math.max(0.8, h.bulut / 100) : sis ? 0.7 : Math.max(0, (h.bulut - 30) / 70) * 0.85, yagis: yagmur || kar ? siddet : 0, kar: kar ? 1 : 0, sis: sis ? 1 : 0
    };
  }
  let son = null, saatFarki = 0, gok = null;
  function durum() {
    const y = gunes(Date.now() + saatFarki), faz = y > 7 ? 'gunduz' : y > -7 ? 'gunbatimi' : 'gece';
    return Object.assign({ faz }, cevir(son));
  }
  function uygula() {
    const d = durum();
    if (gok) gok.havaAyarla(d);
    if (!dugme) return;
    dugme.querySelector('svg').replaceWith(IZ.ikon(d.yagis ? 'yagmur' : d.kapali > 0.5 ? 'bulut' : d.faz));
    dugme.querySelector('small').textContent = son ? Math.round(son.derece) + '°' : '';
    dugme.title = 'İzmir şimdi' + (son ? ': ' + Math.round(son.derece) + '°, ' + d.ad : '');
    dugme.setAttribute('aria-label', dugme.title);
    if (dugme.classList.contains('secili')) document.body.classList.toggle('gece', d.faz === 'gece');
  }
  const ayar = IZ.AYAR || {}, adres = ayar.hatira !== undefined ? ayar.hatira : location.hostname === 'izmir.cloud' ? '/hatira-api' : '';
  let sonIstek = 0;
  function tazele() {
    if (document.hidden) return;
    if (adres && Date.now() - sonIstek > 14 * 60000) {
      sonIstek = Date.now();
      fetch(adres + '/hava', { credentials: 'omit' }).then((y) => (y.ok ? y.json() : null)).then((v) => { son = v && typeof v.kod === 'number' ? v : null; uygula(); }, () => { /* saat yine doğru */ });
    }
    uygula();
  }
  IZ.hava = {
    gunes, durum, cevir, olcum: () => son,
    bagla(g) { gok = g; uygula(); g.modSec('simdi', true); setTimeout(tazele, 0); setInterval(tazele, 300000); document.addEventListener('visibilitychange', tazele); },
    // Sınama: { kod, bulut, derece } ve saat kayması (saat)
    dene(v, saat) { son = v; saatFarki = (saat || 0) * 3600000; sonIstek = Date.now(); uygula(); }
  };
})();
