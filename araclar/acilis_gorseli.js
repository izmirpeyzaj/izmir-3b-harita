// Açılış ekranının arka planını (haritanın ilk karesi: ufka bakan alçak kamera) üç ışıkta yeniden çeker: gorsel/acilis-<ışık>[-dar].webp.
// Çalıştırma (sunucu açıkken): PUPPETEER=<puppeteer-core yolu> ADRES=http://localhost:8765/ node araclar/acilis_gorseli.js
const p = require(process.env.PUPPETEER || 'puppeteer-core'), H = require('path').join(__dirname, '..', 'gorsel'), bek = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await p.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
  await Promise.all([['', 1600, 900], ['-dar', 640, 1200]].map(async ([ek, w, h]) => {
    const s = await (await b.createBrowserContext()).newPage();
    await s.setViewport({ width: w, height: h });
    await s.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await s.goto(process.env.ADRES || 'http://localhost:8765/index.html', { waitUntil: 'domcontentloaded' });
    await s.waitForFunction("document.body.classList.contains('hazir')", { timeout: 45000 });
    await s.evaluate(() => {
      const S = IZ.sahne, c = S.camera, t = S.controls.target, k = new THREE.Spherical().setFromVector3(c.position.clone().sub(t));
      S.goruntu.kaliteSec('yuksek');
      c.position.setFromSphericalCoords(k.radius * 0.86, 1.349, k.theta).add(t); // js/sahne.js açılış süzülüşünün başı
      const st = document.createElement('style'); st.textContent = 'body>:not(#sahne){display:none!important}'; document.head.append(st);
    });
    for (const isik of ['gunduz', 'gunbatimi', 'gece']) {
      await s.evaluate((m) => IZ.sahne.gokyuzu.modSec(m, true), isik);
      await bek(2500);
      await s.screenshot({ path: H + '/acilis-' + isik + ek + '.webp', type: 'webp', quality: 46 });
    }
  }));
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
