// "Seyret": bütün paneller çekilir, kamera İzmir'in üstünde ağır ağır dolaşır. Dokunuş, tuş ya da × bitirir; adına dokunulan yerin kartı açılır.
// Açan düğme gezinme çubuğunda (göz simgesi). Biçimleri css/kesfet.css sonundadır.
(function () {
  const THREE = window.THREE, IZ = window.IZ, S = IZ.sahne, O = IZ.oyun && IZ.oyun.ortak;
  if (!S || !O || !IZ.kesfet) return;
  const el = IZ.kesfet.el, sakin = window.matchMedia('(prefers-reduced-motion: reduce)'), SURE = 13, PERDE = 0.7;
  // [yer, uzaklık, yükselme açısı (derece), başlangıç yönü (derece, 0 güney), dönüş (derece)]
  const DURAKLAR = [
    ['saat-kulesi', 30, 24, -118, 34], ['karsiyaka-iskele', 48, 20, 200, -30], ['kadifekale', 58, 24, -140, 34], ['asansor', 34, 26, -120, 36], ['kulturpark', 44, 28, -100, -34],
    ['birinci-kordon', 46, 18, -110, 30], ['efes', 34, 26, 20, 36], ['alacati', 34, 26, -20, -34], ['bergama-akropol', 38, 24, 30, 36], ['sirince', 32, 28, 0, -36], ['foca', 40, 24, 170, 30], ['cesme-kalesi', 36, 26, -60, 34]
  ];
  const cubuk = document.getElementById('gezinme'), dugme = el('button', '');
  dugme.type = 'button'; dugme.id = 'seyretDugme'; dugme.title = 'Seyret: paneller çekilir, kamera şehri dolaşır';
  dugme.setAttribute('aria-label', dugme.title);
  dugme.append(IZ.ikon('goz'), el('span', '', 'Seyret'));
  cubuk.append(dugme);

  let suren = null;
  function baslat() {
    if (suren || S.oyunAktif) return;
    if (IZ.gunluk) IZ.gunluk.kapat();
    IZ.defter.kapa(); IZ.kesfet.kapa();
    document.getElementById('hakkinda').hidden = true;
    const kamera = S.camera, hedef = S.controls.target, onceki = { k: kamera.position.clone(), h: hedef.clone() };
    const duraklar = DURAKLAR.map((d) => ({ d, y: S.yerler.find((y) => y.veri.id === d[0]) })).filter((x) => x.y);
    O.hazirla('seyret');
    S.kameraSerbest = true; S.controls.enabled = false;
    const kok = el('div', 'karart'), ad = el('button', 'sAd'), cik = el('button', 'sCik'), perde = el('div', 'yPerde');
    kok.id = 'seyret'; kok.setAttribute('role', 'dialog'); kok.setAttribute('aria-modal', 'true'); kok.setAttribute('aria-label', 'Seyret');
    ad.type = cik.type = 'button';
    cik.append(IZ.ikon('kapat')); cik.title = 'Haritaya dön'; cik.setAttribute('aria-label', cik.title);
    kok.append(perde, ad, cik);
    document.body.append(kok);
    suren = { i: -1, t: SURE, gecis: false };
    const h = new THREE.Vector3(), kure = new THREE.Spherical();
    function durakAc(i) {
      const { y } = duraklar[i % duraklar.length], v = y.veri;
      suren.i = i % duraklar.length; suren.t = 0;
      ad.replaceChildren(el('b', '', v.ad), el('small', '', [v.semt, (v.semt || '').includes(v.ilce) ? '' : v.ilce].filter(Boolean).join(' · ')));
      ad.title = 'Kartını aç';
    }
    function kare(dt) {
      if (!suren) return;
      suren.t += dt;
      if (suren.t >= SURE && !suren.gecis) { suren.gecis = true; kok.classList.add('karart'); suren.zaman = setTimeout(() => { if (!suren) return; durakAc(suren.i + 1); suren.gecis = false; requestAnimationFrame(() => requestAnimationFrame(() => kok.classList.remove('karart'))); }, PERDE * 1000); }
      if (suren.i < 0) return;
      const { d, y } = duraklar[suren.i], k = sakin.matches ? 0.5 : Math.min(1.1, suren.t / SURE), dar = kamera.aspect < 1 ? 1.35 : 1;
      h.copy(y.grup.position).setY((y.veri.kot || 0) + Math.max(2.5, (y.veri.boy - 1.2) * 0.45));
      kure.set(d[1] * dar * (1.08 - 0.12 * k), THREE.MathUtils.degToRad(90 - d[2] + 3 * k), THREE.MathUtils.degToRad(d[3] + d[4] * k));
      kamera.position.setFromSpherical(kure).add(h);
      kamera.lookAt(h);
      hedef.copy(h);
    }
    const tus = (e) => { if (e.key === 'Tab' || ((e.key === 'Enter' || e.key === ' ') && e.target === ad)) return; e.preventDefault(); e.stopImmediatePropagation(); O.bitir(); };
    window.addEventListener('keydown', tus, true);
    kok.addEventListener('click', (e) => { if (!ad.contains(e.target)) O.bitir(); });
    ad.addEventListener('click', () => { const id = duraklar[Math.max(0, suren.i)].d[0]; O.bitir(); S.sec(id); });
    O.temizleyici(() => {
      clearTimeout(suren.zaman);
      suren = null;
      window.removeEventListener('keydown', tus, true);
      kok.remove();
      document.body.classList.remove('seyret');
      kamera.position.copy(onceki.k); hedef.copy(onceki.h);
      S.kameraSerbest = false; S.controls.enabled = true; S.controls.update();
      dugme.focus({ preventScroll: true });
    });
    S.kareler.push(kare);
    IZ.kesfet.olay('seyret');
    cik.focus({ preventScroll: true });
  }
  dugme.addEventListener('click', baslat);
  IZ.seyret = { baslat };
})();
