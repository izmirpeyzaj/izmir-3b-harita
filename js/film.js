// Açılış filmi: eski bir filmden bugüne yavaşlayarak gelen sekiz saniye (video/acilis-<ışık>[-dar].mp4). Yerelde Ashen ile çekildi.
// index.html uygun ziyarette bu dosyayı ilk betik olarak yükler; harita filmin altında hazırlanır. Keşfet'teki "Açılışı izle" de buradan oynatır.
// Son kare haritanın ilk bakışıdır (js/sahne.js BAS_KAMERA). Film gelmezse ya da takılırsa kendiliğinden çekilir, eski açılış sürer.
(function () {
  'use strict';
  const IZ = window.IZ = window.IZ || {};
  let f = null; // oynayan film

  const dugme = (yazi, islem) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = yazi; b.addEventListener('click', islem); return b; };
  const hazirMi = () => document.body.classList.contains('hazir');

  // o: { isik, tekrar, sesli }; biterken kapanis(oynadi) çağrılır
  function ac(o) {
    if (f) return;
    const dar = window.innerWidth * 5 <= window.innerHeight * 4, odak = document.activeElement;
    const kok = document.createElement('div'), v = document.createElement('video'), alt = document.createElement('div'), durum = document.createElement('p');
    f = { kok, v, o, odak, dar, oynadi: false, bitti: false, son: 0, takilma: 0 };
    kok.id = 'film'; kok.setAttribute('role', 'dialog'); kok.setAttribute('aria-modal', 'true'); kok.setAttribute('aria-label', 'Açılış filmi');
    v.muted = !o.sesli; v.defaultMuted = !o.sesli; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true;
    v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1;
    durum.setAttribute('role', 'status');
    alt.className = 'filmAlt';
    // İlk gelişte filmde verilen ses kararı haritaya da taşınır (js/sesler.js aynı anahtarı okur)
    const sesSakla = () => { if (o.tekrar) return; try { localStorage.setItem('izmir-ses-acik', v.muted ? '0' : '1'); } catch (e) { /* saklama kapalı */ } if (IZ.ses) IZ.ses.ayarla('acik', v.muted ? 0 : 1); };
    const ses = dugme('', () => { v.muted = !v.muted; sesYaz(); sesSakla(); }), atla = dugme('Atla', () => kapat(true));
    const sesYaz = () => { ses.textContent = v.muted ? 'Sesi aç' : 'Sesi kapat'; };
    sesYaz();
    alt.append(durum, ses, atla);
    kok.append(v, alt);
    v.addEventListener('playing', () => {
      f && (f.oynadi = true);
      kok.classList.add('oynuyor');
      if (!o.tekrar) try { sessionStorage.setItem('izmir-film', '1'); localStorage.setItem('izmir-film', '1'); } catch (e) { /* saklama kapalı */ }
    });
    v.addEventListener('error', () => kapat(false));
    v.addEventListener('ended', () => {
      if (!f) return;
      f.bitti = true;
      if (hazirMi()) kapat(true);
      else { ses.hidden = true; durum.textContent = 'Harita hazırlanıyor…'; } // son kare durur, harita gelince açılır
    });
    v.src = 'video/acilis-' + o.isik + (dar ? '-dar' : '') + '.mp4?s=' + (IZ.SURUM || '');
    document.body.append(kok);
    document.body.classList.add('filmde');
    atla.focus({ preventScroll: true });
    // Yavaş ağ: film başlamadıysa ya da yolda takıldıysa beklenmez. Sayfa meşgulken geciken sayaç filmi haksız yere kesmesin diye ilerleme de yoklanır.
    f.yokla = setInterval(() => {
      if (!f || document.hidden) return;
      if (f.bitti) { if (hazirMi()) kapat(true); return; }
      if (v.currentTime > f.son) { f.son = v.currentTime; f.takilma = 0; return; }
      if (++f.takilma > (f.oynadi ? 10 : 14)) kapat(false);
    }, 200);
    const s = v.play();
    if (s) s.catch(() => {
      if (!f || f.v !== v) return;
      if (!v.muted) { v.muted = true; sesYaz(); v.play().catch(() => kapat(false)); } else kapat(false); // sesli oynatma engellendi
    });
  }

  function kapat(gosterildi) {
    if (!f) return;
    const { kok, v, o, odak, oynadi, dar } = f;
    clearInterval(f.yokla);
    f = null;
    v.pause();
    document.body.classList.remove('filmde');
    if (oynadi && hazirMi()) document.getElementById('yukleniyor').style.display = 'none'; // filmin ardından yükleme yazısı bir daha görünmesin
    const kaldir = () => { v.removeAttribute('src'); v.load(); kok.remove(); }; // video yükü bırakılır
    // Harita hazırsa film onun üstünde erir; değilse alttaki yükleme ekranına dönülür
    if (oynadi) { kok.classList.add('eriyor'); kok.inert = true; setTimeout(kaldir, 900); } else kaldir();
    if (odak && odak !== document.body && odak.isConnected) odak.focus({ preventScroll: true });
    if (IZ.ses) { IZ.ses.sustur(false); if (IZ.ses.ayar.acik && navigator.userActivation && navigator.userActivation.hasBeenActive) IZ.ses.uyandir(); }
    if (IZ.film.kapanis && !o.tekrar) IZ.film.kapanis(oynadi && gosterildi, Math.max(1, window.innerWidth / window.innerHeight / (dar ? 9 / 16 : 16 / 9)));
  }

  // Film sürerken tuşlar haritaya gitmez; Tab iki düğme arasında döner, Escape atlar
  window.addEventListener('keydown', (e) => {
    if (!f) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') { e.preventDefault(); kapat(true); return; }
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const d = [...f.kok.querySelectorAll('button:not([hidden])')], i = d.indexOf(document.activeElement);
    d[(i + (e.shiftKey ? d.length - 1 : 1) + (i < 0 && e.shiftKey ? 1 : 0)) % d.length].focus();
  }, true);

  function izle() {
    const m = document.querySelector('#modlar button.secili'), ad = m && m.dataset.mod, S = IZ.sahne;
    const isik = /^(gunduz|gunbatimi|gece)$/.test(ad) ? ad : S && S.gokyuzu.isik > 0.6 ? 'gece' : S && S.gokyuzu.isik > 0.12 ? 'gunbatimi' : 'gunduz';
    if (IZ.ses) IZ.ses.sustur(true);
    ac({ isik, tekrar: true, sesli: !IZ.ses || !!IZ.ses.ayar.acik });
  }

  IZ.film = { ac, kapat, izle, kapanis: null, get suruyor() { return !!f; }, get oynuyor() { return !!f && f.oynadi; } };
})();
