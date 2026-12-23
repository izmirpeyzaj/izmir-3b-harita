// Paylaşım görselini (1200x630) ve uygulama ikonlarını üretir; projenin gorsel/ klasörüne yazar.
// Modeller değişince yeniden çalıştırın (sunucu 8765'te açıkken): PUPPETEER=<puppeteer-core yolu> node araclar/paylasim_gorseli.js [--ikon]
const p = require(process.env.PUPPETEER || 'puppeteer-core'), yol = require('path');
const HEDEF = require('path').join(__dirname,'..','gorsel');
const KULE = 'M9 28V16h1v-6h1V7c1-3 4-2 4.5-5h1c.5 3 3.5 2 4.5 5v3h1v6h1v12h-4v-5a3 3 0 0 0-6 0v5z';
(async () => {
  const b = await p.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--hide-scrollbars'] });
  try {
    if (process.argv.includes('--ikon')) for (const [ad, boy, oran] of [['ikon-180', 180, 0.72], ['ikon-192', 192, 0.8], ['ikon-512', 512, 0.8], ['ikon-maske-512', 512, 0.6]]) {
      const s = await b.newPage();
      await s.setViewport({ width: boy, height: boy });
      await s.setContent('<body style="margin:0;background:#14263f;display:grid;place-items:center;height:100vh"><svg width="' + boy * oran + '" viewBox="1 0 30 30"><path fill="#f8f3e8" d="' + KULE + '"/><circle cx="16" cy="13" r="2.5" fill="#a8412a"/></svg>');
      await s.screenshot({ path: yol.join(HEDEF, ad + '.png') });
      await s.close();
    }
    const s = await b.newPage();
    await s.setViewport({ width: 1200, height: 630 });
    await s.goto('http://localhost:8765/index.html', { waitUntil: 'domcontentloaded' });
    await s.waitForFunction("document.body.classList.contains('hazir')", { timeout: 50000 });
    await s.evaluate(() => {
      const S = IZ.sahne;
      S.goruntu.kaliteSec('yuksek');
      document.querySelector('[data-mod="gunbatimi"]').click();
      const y = S.yerler.find((o) => o.veri.id === 'saat-kulesi').grup.position;
      S.kameraSerbest = true;
      S.kareler.push(() => { S.camera.position.set(y.x + 26, 13, y.z + 25); S.camera.lookAt(y.x - 9, 5, y.z - 3); }); // kule sağda, körfez arkada
      const st = document.createElement('style');
      st.textContent = 'body>:not(#sahne):not(#kapak){display:none!important}#kapak{position:fixed;inset:0;background:linear-gradient(90deg,rgba(12,25,45,.82),rgba(12,25,45,.5) 38%,rgba(12,25,45,0) 62%);color:#f8f3e8;padding:0 0 0 64px;display:flex;flex-direction:column;justify-content:center}#kapak b{font:400 170px/1 var(--baslik);letter-spacing:-.02em}#kapak p{margin:22px 0 0;max-width:470px;text-wrap:balance;font:400 33px/1.3 var(--govde)}#kapak small{margin-top:34px;font:600 27px/1 var(--govde);color:#f3c9a4}';
      document.head.append(st);
      const k = document.createElement('div');
      k.id = 'kapak';
      k.innerHTML = '<b>İzmir</b><p>Gün batımı, vapur, martı, gevrek. Hepsi üç boyutlu, hepsi bizim.</p><small>izmir.cloud</small>';
      document.body.append(k);
    });
    await new Promise((r) => setTimeout(r, 6000));
    await s.screenshot({ path: yol.join(HEDEF, 'paylasim.jpg'), type: 'jpeg', quality: 86 });
  } finally { await b.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
