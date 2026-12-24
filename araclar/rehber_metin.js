// Hikâyesi olmayan yerlerin kart açıklamalarını, seslendirme için JSON'a döker (oteller dahil; sayfanın kendi listesinden).
//   node araclar/rehber_metin.js <puppeteer-core klasörü> <sayfa adresi> <çıktı.json>
const pup = require(process.argv[2]);
(async () => {
  const b = await pup.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11', '--allow-file-access-from-files'] });
  try {
    const s = await b.newPage();
    await s.goto(process.argv[3], { waitUntil: 'domcontentloaded' });
    await s.waitForFunction("document.body.classList.contains('hazir') && window.IZ && IZ.HIKAYE", { timeout: 40000 });
    const m = await s.evaluate(() => Object.fromEntries(IZ.YERLER.filter((v) => !IZ.HIKAYE[v.id]).map((v) => [v.id, v.aciklama])));
    require('fs').writeFileSync(process.argv[4], JSON.stringify(m, null, 1));
    console.log(Object.keys(m).length + ' yer, ' + Object.values(m).join('').length + ' harf');
  } finally { await b.close(); }
})().catch((e) => { console.error(e.message); process.exit(1); });
