// js/yerkutu.js dosyasını üretir: harita açıldıktan sonra kurulan yerlerin (katalog ve dış ilçeler) kapladığı kutular.
// Bir yerin modeli, yeri ya da boyu değişince yeniden çalıştırın: node araclar/yer_kutusu.js [--denetle]
// puppeteer-core modülünün bulunduğu klasör PUPPETEER_YOLU ile verilebilir; Chrome'un yolu CHROME_YOLU ile.
const fs = require('fs'), http = require('http'), yol = require('path');
const KOK = yol.join(__dirname, '..'), HEDEF = yol.join(KOK, 'js', 'yerkutu.js');
const puppeteer = require(process.env.PUPPETEER_YOLU || 'puppeteer-core');
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
(async () => {
  const sunucu = http.createServer((q, y) => {
    const p = yol.join(KOK, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    // Eski kutular boş verilir: bütün yerler baştan kurulur ve gerçek ölçüleri alınır
    if (p === HEDEF) { y.writeHead(200, { 'Content-Type': 'text/javascript' }); return y.end(); }
    if (!p.startsWith(KOK) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { y.writeHead(404); return y.end(); }
    y.writeHead(200, { 'Content-Type': TUR[yol.extname(p)] || 'application/octet-stream' });
    y.end(fs.readFileSync(p));
  }).listen(0, '127.0.0.1');
  await new Promise((r) => sunucu.once('listening', r));
  const b = await puppeteer.launch({ executablePath: process.env.CHROME_YOLU || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const s = await b.newPage();
  await s.evaluateOnNewDocument(() => {
    const t = setInterval(() => {
      if (!window.IZ || !IZ.kur || !IZ.kur.izmirli) return;
      clearInterval(t);
      const f = IZ.kur.izmirli;
      IZ.kur.izmirli = (B) => { window.KUTULAR = B.yerKutulari.filter((k) => k.y.veri.kucuk || k.y.veri.dis).map(({ y, kutu: q }) => [y.veri.id, [q.min.x, q.min.y, q.min.z, q.max.x, q.max.y, q.max.z, y.veri.boy].map((n) => +n.toFixed(3))]); return f(B); };
    }, 1);
  });
  await s.goto('http://127.0.0.1:' + sunucu.address().port + '/', { waitUntil: 'domcontentloaded' });
  await s.waitForFunction('window.KUTULAR', { timeout: 60000 });
  const l = await s.evaluate(() => window.KUTULAR);
  await b.close();
  sunucu.close();
  const cikti = '// araclar/yer_kutusu.js üretti; elle değiştirmeyin. [en az x, y, z, en çok x, y, z, etiket yüksekliği]\n(window.IZ = window.IZ || {}).YER_KUTU = {\n' + l.map(([id, k]) => "  '" + id + "': [" + k.join(', ') + ']').join(',\n') + '\n};\n';
  if (process.argv.includes('--denetle')) {
    const ayni = fs.existsSync(HEDEF) && fs.readFileSync(HEDEF, 'utf8').replace(/\r\n/g, '\n') === cikti;
    console.log(ayni ? 'Kutular güncel.' : 'Kutular eski: node araclar/yer_kutusu.js çalıştırın.');
    process.exit(ayni ? 0 : 1);
  }
  fs.writeFileSync(HEDEF, cikti);
  console.log(l.length + ' yer yazıldı.');
})().catch((e) => { console.error(e.message); process.exit(1); });
