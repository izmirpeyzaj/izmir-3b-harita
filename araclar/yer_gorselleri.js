// Haritadaki her yer için 1200x630 paylaşım görseli (og:image) üretir: gorsel/yer/<kimlik>.jpg. Işık gün batımı, hava açık; altta yerin adı ile semti yazar.
// Bir yerin modeli, adı ya da çevresi değişince yeniden çalıştırın. Önce proje kökünde sunucu açık olmalı (python -m http.server 8765).
// Çalıştırma: PUPPETEER=<puppeteer-core yolu> node araclar/yer_gorselleri.js [--yer saat-kulesi,asansor] [--eksik] [--port 8766]
// Seçenek yoksa bütün yerler çekilir. --yer: yalnız sayılan kimlikler. --eksik: yalnız görseli olmayanlar. --port: sunucunun kapısı (yazılmazsa 8765).
// Sayfa bir kez yüklenir, yerler sırayla gezilir. Chrome'un yolu CHROME_YOLU ile verilebilir.
const p = require(process.env.PUPPETEER || 'puppeteer-core'), fs = require('fs'), yol = require('path');
const HEDEF = yol.join(__dirname, '..', 'gorsel', 'yer'), EN = 1200, BOY = 630, EN_COK = 140000; // bayt; kalite 80'den 70'e inerek bu boya sığdırılır
const secenek = (ad) => { const i = process.argv.indexOf('--' + ad); return i < 0 ? '' : process.argv[i + 1] || ''; };
const KAPI = +secenek('port') || 8765, KOK = 'http://localhost:' + KAPI + '/', istenen = secenek('yer').split(',').map((s) => s.trim()).filter(Boolean), eksik = process.argv.includes('--eksik');

// Sayfada çalışır: ışığı ve havayı sabitler, kamerayı ele alır; window.YG = { kur, hazir, cek }
function sayfaKur(EN, BOY, EN_COK) {
  const S = IZ.sahne, V = THREE.Vector3, RAD = Math.PI / 180, kam = S.camera;
  S.goruntu.kaliteSec('yuksek');
  S.hepsiniKur(); // sonraya bırakılan modeller de kurulsun
  // Işık hep gün batımı. Canlı hava yalnız "şimdi" modunu etkiler; ölçüm de boşaltılır ki yağmur, sis, bulut hiç karışmasın
  if (IZ.hava) IZ.hava.dene(null, 0);
  const isik = document.querySelector('#modlar [data-mod="gunbatimi"]');
  if (isik) isik.click();
  S.gokyuzu.modSec('gunbatimi', true);
  document.body.classList.remove('gece');
  const st = document.createElement('style');
  st.textContent = 'body>:not(#sahne){display:none!important}'; // görsel doğrudan tuvalden alınır; arayüz hiç çizilmesin
  document.head.append(st);
  const poz = { konum: kam.position.clone(), donme: kam.quaternion.clone() };
  S.kameraSerbest = true;
  S.kareler.push(() => { kam.position.copy(poz.konum); kam.quaternion.copy(poz.donme); });

  // Görüşü kapatabilecekler: öteki yerlerin kutuları, kent dokusunun binaları (4 birimlik ızgarada) ve tepeler
  const kutular = S.yerler.map((y) => { const kutu = new THREE.Box3().setFromObject(y.grup); return { y, kutu, orta: kutu.getCenter(new V()), r: kutu.getSize(new V()).length() / 2 }; });
  const HUCRE = 4, izgara = new Map();
  S.binalar.forEach((b) => {
    const r = Math.hypot(b.w, b.d) / 2, k = { x: b.x, y: b.y, w: b.w / 2, d: b.d / 2, s: Math.sin(b.ry), c: Math.cos(b.ry), tepe: S.tepeKotu(b.x, b.y) + b.kat * 0.72 + 1.2 };
    for (let i = Math.floor((b.x - r) / HUCRE); i <= Math.floor((b.x + r) / HUCRE); i++) for (let j = Math.floor((b.y - r) / HUCRE); j <= Math.floor((b.y + r) / HUCRE); j++) {
      const a = i + ',' + j;
      if (!izgara.has(a)) izgara.set(a, []);
      izgara.get(a).push(k);
    }
  });
  // Dış ilçelerin arazisi (js/dis.js) yüksekliğini dışarı vermez: ağları doku özniteliğinden tanınır, köşeleri 1,5 birimlik ızgaraya dizilir
  const arazi = new Map(), gorulen = new Set(), kose = new V(), AR = 1.5, arAd = (x, z) => Math.round(x / AR) * 100000 + Math.round(z / AR);
  S.scene.traverse((ag) => {
    const k = ag.isMesh && ag.geometry.getAttribute('dokuA') && ag.geometry.getAttribute('position');
    if (!k || gorulen.has(k)) return;
    gorulen.add(k);
    ag.updateMatrixWorld();
    for (let i = 0; i < k.count; i++) { kose.fromBufferAttribute(k, i).applyMatrix4(ag.matrixWorld); const a = arAd(kose.x, kose.z); if (!(arazi.get(a) >= kose.y)) arazi.set(a, kose.y); }
  });
  // Yerin kotu: merkezdeki tepeler ile dış arazinin en yakın köşeleri
  function kot(x, z) {
    let h = S.tepeKotu(x, -z);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = arazi.get(arAd(x + i * AR, z + j * AR)); if (a > h) h = a; }
    return h;
  }
  const binada = (x, y, h) => (izgara.get(Math.floor(x / HUCRE) + ',' + Math.floor(y / HUCRE)) || []).some((b) => h < b.tepe && Math.abs((x - b.x) * b.c + (y - b.y) * b.s) <= b.w && Math.abs((x - b.x) * b.s - (y - b.y) * b.c) <= b.d);
  const isin = new THREE.Ray(), carpma = new V();
  // Kameradan yerin bir noktasına giden görüş çizgisi kesiliyor mu
  function kapali(a, b, yakin) {
    const u = a.distanceTo(b), n = Math.ceil(u / 0.7);
    for (let i = 1; i < n - 2; i++) {
      const t = i / n, x = a.x + (b.x - a.x) * t, h = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
      if (binada(x, -z, h) || (i % 3 === 0 && kot(x, z) > h + 0.7)) return true;
    }
    isin.origin.copy(a);
    isin.direction.copy(b).sub(a).normalize();
    return yakin.some((k) => !k.kutu.containsPoint(b) && isin.intersectBox(k.kutu, carpma) && carpma.distanceTo(a) < u - 0.5); // kutusu yerinkiyle iç içe olan komşu engel sayılmaz
  }

  // Kadraj: yer ortada, biraz yukarıdan ve çapraz (js/sahne.js sec ile js/etkinlik.js yerKaresi mantığı). Yapının önünden başlanır;
  // önü kapalıysa yana dönülür ya da yükselinir. Uzaklık, kutu kadrajın yarısını dolduracak biçimde seçilir: çevresi de okunur.
  const TAN_D = Math.tan(kam.fov * RAD / 2), TAN_Y = TAN_D * EN / BOY, DOLU_Y = 0.46, DOLU_D = 0.5, EN_YAKIN = 18, KAYMA = 0.16;
  const ACILAR = [[28, 0], [-28, 0], [0, 0.15], [55, 0.25], [-55, 0.25], [90, 0.6], [-90, 0.6], [130, 1], [-130, 1], [180, 1.3]], EGIMLER = [[13, 0], [19, 0.25], [26, 0.6], [34, 1]];
  const GUNES = new V(-128, 0, 74).normalize(), DIK = new V(0, 1, 0), NOKTALAR = [[0, 0.7], [0, 0.1], [0, -0.5], [-0.6, 0.2], [0.6, 0.2], [-0.6, -0.5], [0.6, -0.5]];
  const gecici = new THREE.PerspectiveCamera();
  function aday(k, yon, enYakin) {
    const ileri = yon.clone().negate(), sag = new V().crossVectors(ileri, DIK).normalize(), ust = new V().crossVectors(sag, ileri), v = new V();
    let uzaklik = enYakin, yariEn = 0;
    for (let i = 0; i < 8; i++) {
      v.set(i & 1 ? k.kutu.max.x : k.kutu.min.x, i & 2 ? k.kutu.max.y : k.kutu.min.y, i & 4 ? k.kutu.max.z : k.kutu.min.z).sub(k.orta);
      const x = Math.abs(v.dot(sag)), y = Math.abs(v.dot(ust)), z = v.dot(ileri);
      yariEn = Math.max(yariEn, x);
      uzaklik = Math.max(uzaklik, x / (DOLU_Y * TAN_Y) - z, y / (DOLU_D * TAN_D) - z);
    }
    return { yon, sag, uzaklik, yariEn, konum: k.orta.clone().addScaledVector(yon, uzaklik) };
  }
  function kadraj(y) {
    const k = kutular.find((o) => o.y === y), d = y.veri, yariBoy = (k.kutu.max.y - k.kutu.min.y) / 2;
    // Kasaba evlerinin arasında duran küçük yer (katalogda cevre): evler ve istasyon engel sayılamadığı için yukarıdan ve yakından çekilir
    const evlerArasi = !!d.cevre, enYakin = evlerArasi ? 11 : EN_YAKIN, egimler = evlerArasi ? [[34, 0], [26, 0.3]] : EGIMLER;
    let enIyi = null;
    const dene = (yon, ceza) => {
      const a = aday(k, yon, enYakin), yakin = kutular.filter((o) => o !== k && o.orta.distanceTo(k.orta) < a.uzaklik + o.r + k.r);
      let engel = 0;
      NOKTALAR.forEach(([x, h]) => { if (kapali(a.konum, k.orta.clone().addScaledVector(a.sag, x * a.yariEn).addScaledVector(DIK, h * yariBoy), yakin)) engel++; });
      if (kot(a.konum.x, a.konum.z) > a.konum.y - 2) engel += NOKTALAR.length; // kamera yamacın içinde
      a.engel = engel;
      a.puan = (engel / NOKTALAR.length) * 6 + ceza + 0.35 * Math.max(0, -0.2 - yon.x * GUNES.x - yon.z * GUNES.z); // güneşe karşı bakış karanlık kalır
      if (!enIyi || a.puan < enIyi.puan) enIyi = a;
    };
    // Yalnız önden görülen anıt (bakis) ve kendi önünden bakılan model (onden) sitedeki yönüyle çekilir
    if (d.bakis) dene(new V(...d.bakis).normalize(), 0);
    else if (d.onden) dene(new V(...d.onden).applyQuaternion(y.grup.quaternion).normalize(), 0);
    else egimler.forEach(([egim, c1]) => ACILAR.forEach(([aci, c2]) => {
      const a = (d.donus || 0) + aci * RAD, e = egim * RAD;
      dene(new V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)), c1 + c2);
    }));
    gecici.position.copy(enIyi.konum);
    gecici.lookAt(k.orta);
    gecici.rotateX(-Math.atan(KAYMA * TAN_D)); // yer ortanın biraz üstünde dursun: altta yazı var
    return { konum: enIyi.konum, donme: gecici.quaternion.clone(), uzaklik: enIyi.uzaklik, engel: enIyi.engel, egim: Math.round(Math.asin(enIyi.yon.y) / RAD) };
  }

  // Yazı: ad tek satıra sığmazsa küçülür, yine sığmazsa iki dengeli satıra iner
  const BASLIK = '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif', GOVDE = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
  const KAGIT = '#f8f3e8', PAY = 56, tuval = document.createElement('canvas'), g = tuval.getContext('2d'), ortu = document.createElement('canvas'), o = ortu.getContext('2d');
  tuval.width = ortu.width = EN;
  tuval.height = ortu.height = BOY;
  // Altta soldan sağa hafifleyen lacivert geçiş (bir kez çizilir)
  (function () {
    const dikey = o.createLinearGradient(0, BOY - 340, 0, BOY), yatay = o.createLinearGradient(0, 0, EN, 0);
    [[0, 0], [0.4, 0.34], [0.72, 0.74], [1, 0.93]].forEach(([n, a]) => dikey.addColorStop(n, 'rgba(20,38,63,' + a + ')'));
    [[0, 1], [0.5, 0.8], [1, 0.3]].forEach(([n, a]) => yatay.addColorStop(n, 'rgba(0,0,0,' + a + ')'));
    o.fillStyle = dikey;
    o.fillRect(0, 0, EN, BOY);
    o.globalCompositeOperation = 'destination-in';
    o.fillStyle = yatay;
    o.fillRect(0, 0, EN, BOY);
  })();
  function adSigdir(ad, enCok) {
    const olc = (b, s) => { g.font = '400 ' + b + 'px ' + BASLIK; return g.measureText(s).width; };
    for (let b = 70; b >= 56; b -= 2) if (olc(b, ad) <= enCok) return { boy: b, satirlar: [ad] };
    const soz = ad.split(' ');
    for (let b = 58; b >= 30; b -= 2) {
      let iyi = null;
      for (let i = 1; i < soz.length; i++) {
        const satirlar = [soz.slice(0, i).join(' '), soz.slice(i).join(' ')], w = Math.max(olc(b, satirlar[0]), olc(b, satirlar[1]));
        if (w <= enCok && (!iyi || w < iyi.w)) iyi = { w, boy: b, satirlar };
      }
      if (iyi) return iyi;
      if (soz.length < 2 && olc(b, ad) <= enCok) return { boy: b, satirlar: [ad] };
    }
    return { boy: 30, satirlar: [ad] };
  }
  function yaz(d) {
    // Sitedeki kartla aynı kural: semt ilçenin adını zaten taşıyorsa ilçe yinelenmez
    const semt = (d.semt || '').trim(), altSatir = (semt ? semt + (d.ilce && !semt.includes(d.ilce) ? ', ' + d.ilce : '') : d.ilce || '') + (semt || d.ilce ? ' · ' : '') + 'İzmir';
    g.drawImage(ortu, 0, 0);
    g.textBaseline = 'alphabetic';
    g.shadowColor = 'rgba(8,16,30,.5)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 2;
    g.letterSpacing = '-0.6px';
    g.textAlign = 'left';
    g.fillStyle = KAGIT;
    const s = adSigdir(d.ad, EN - 2 * PAY - 140), alt = BOY - 50;
    g.font = '400 ' + s.boy + 'px ' + BASLIK;
    s.satirlar.forEach((satir, i) => g.fillText(satir, PAY - 2, alt - 54 - (s.satirlar.length - 1 - i) * s.boy * 1.06));
    g.letterSpacing = '0px';
    g.font = '400 29px ' + GOVDE;
    g.fillText(altSatir, PAY, alt);
    g.textAlign = 'right';
    g.fillStyle = '#f3c9a4';
    g.font = '600 25px ' + GOVDE;
    g.fillText('izmir.cloud', EN - PAY, alt);
    g.shadowColor = 'transparent';
  }

  window.YG = {
    kur(id) {
      const y = S.yerler.find((x) => x.veri.id === id);
      if (!y) return null;
      const k = kadraj(y);
      poz.konum.copy(k.konum);
      poz.donme.copy(k.donme);
      return { uzaklik: +k.uzaklik.toFixed(1), engel: k.engel, egim: k.egim };
    },
    // Birkaç kare çizilsin: ince parçalar, gölgeler ve ışık yeni bakışa göre kurulur
    hazir: (kare) => new Promise((bitti) => {
      let n = 0;
      const son = setTimeout(bitti, 4000);
      (function say() { if (++n > kare && !S.goruntu.mesgul) { clearTimeout(son); bitti(); } else requestAnimationFrame(say); })();
    }),
    // Kare aynı görev içinde çizilip kopyalanır (çizim tamponu saklanmaz); JPEG, boy sınırına sığana dek kalite düşürülerek yazılır
    cek(id) {
      const y = S.yerler.find((x) => x.veri.id === id);
      kam.position.copy(poz.konum);
      kam.quaternion.copy(poz.donme);
      kam.updateMatrixWorld();
      S.renderer.shadowMap.needsUpdate = true;
      S.goruntu.ciz(0, 0, S.gokyuzu.isik);
      g.imageSmoothingQuality = 'high';
      g.drawImage(S.renderer.domElement, 0, 0, EN, BOY);
      yaz(y.veri);
      let kalite = 0.8, veri = tuval.toDataURL('image/jpeg', kalite);
      while (veri.length * 0.75 > EN_COK && kalite > 0.705) { kalite -= 0.02; veri = tuval.toDataURL('image/jpeg', kalite); }
      return { veri: veri.slice(veri.indexOf(',') + 1), kalite: Math.round(kalite * 100) };
    }
  };
  return S.yerler.map((y) => y.veri.id);
}

(async () => {
  fs.mkdirSync(HEDEF, { recursive: true });
  const b = await p.launch({ executablePath: process.env.CHROME_YOLU || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio'] });
  const hatali = [], supheli = [], bas = Date.now();
  let yazilan = 0, toplam = 0, enBuyuk = ['', 0], cekim = 0;
  try {
    const s = await b.newPage();
    await s.setViewport({ width: EN, height: BOY, deviceScaleFactor: 1.5 }); // yüksek kalitenin piksel oranı: kare 1800x945 çizilip küçültülür
    // Sayfa yalnız kendi sunucusuyla konuşur: canlı hava (.../hava) ve ziyaret sayacı istenmez
    await s.setRequestInterception(true);
    s.on('request', (q) => { const u = q.url(); ((u.startsWith(KOK) && !/\/hava(\?|$)/.test(u)) || /^(data|blob):/.test(u) ? q.continue() : q.abort()).catch(() => {}); });
    // ?tarih: açılış filmi oynamaz, bayram günlerinin bayrak donanması da görsellere karışmaz (sıradan bir gün)
    await s.goto(KOK + 'index.html?tarih=2026-06-16', { waitUntil: 'domcontentloaded' });
    await s.waitForFunction("document.body.classList.contains('hazir')", { timeout: 90000 });
    const hepsi = await s.evaluate(sayfaKur, EN, BOY, EN_COK);
    istenen.filter((id) => !hepsi.includes(id)).forEach((id) => { console.error('Böyle bir yer yok: ' + id); hatali.push(id); });
    const liste = hepsi.filter((id) => (!istenen.length || istenen.includes(id)) && !(eksik && fs.existsSync(yol.join(HEDEF, id + '.jpg'))));
    await s.evaluate(() => YG.hazir(40)); // ışık geçişi, ortam yansıması ve yeni modellerin derlenmesi otursun
    for (const [i, id] of liste.entries()) {
      const t = Date.now();
      try {
        const k = await s.evaluate((x) => YG.kur(x), id);
        await s.evaluate(() => YG.hazir(4));
        const c = await s.evaluate((x) => YG.cek(x), id), veri = Buffer.from(c.veri, 'base64');
        if (veri.length < 20000) throw new Error('kare boş görünüyor (' + veri.length + ' bayt)');
        fs.writeFileSync(yol.join(HEDEF, id + '.jpg'), veri);
        if (veri.length < 60000 || k.engel > 3) supheli.push(id); // düz bir kare ya da önü kapalı bir yer: gözle bakılmalı
        yazilan++;
        toplam += veri.length;
        cekim += Date.now() - t;
        if (veri.length > enBuyuk[1]) enBuyuk = [id, veri.length];
        console.log((i + 1) + '/' + liste.length + ' ' + id + ' ' + Math.round(veri.length / 1024) + ' KB, kalite ' + c.kalite + ', uzaklık ' + k.uzaklik + ', eğim ' + k.egim + '°' + (k.engel ? ', önü kapalı nokta ' + k.engel + '/7' : ''));
      } catch (e) { hatali.push(id); console.error((i + 1) + '/' + liste.length + ' ' + id + ' HATA: ' + e.message); }
    }
  } finally { await b.close(); }
  console.log(yazilan + ' görsel yazıldı (' + HEDEF + '). Toplam ' + (toplam / 1048576).toFixed(1) + ' MB' + (yazilan ? ', en büyük ' + enBuyuk[0] + ' ' + Math.round(enBuyuk[1] / 1024) + ' KB, yer başına ' + (cekim / yazilan / 1000).toFixed(2) + ' sn' : '') + ', toplam süre ' + Math.round((Date.now() - bas) / 1000) + ' sn.');
  if (supheli.length) console.log('Gözle bakın (kare düz ya da yerin önü kapalı): ' + supheli.join(', '));
  if (hatali.length) { console.error('Hatalı ya da eksik: ' + hatali.join(', ')); process.exit(1); }
})().catch((e) => { console.error(e.message); process.exit(1); });
