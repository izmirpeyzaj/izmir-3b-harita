// Atatürk Anıtı'nın yoğrulan yüzeylerini js/anit-ag.js dosyasına yazar; sayfa her açılışta yeniden hesaplamaz.
// Anıtın biçimi (js/yapilar-merkez.js, ataturkAniti) ya da Zübeyde Hanım heykeli (js/yapilar-alsancak.js) değişince yeniden çalıştırın:
//   node araclar/anit_pisir.js <puppeteer-core klasörü> [adres]
const fs = require('fs'), yol = require('path');
const pup = require(process.argv[2] || 'puppeteer-core'), adres = process.argv[3] || 'http://localhost:8765/index.html';
(async () => {
  const b = await pup.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--use-angle=d3d11'] });
  try {
    const s = await b.newPage();
    await s.setRequestInterception(true);
    s.on('request', (q) => (/js\/anit-ag\.js/.test(q.url()) ? q.respond({ status: 200, contentType: 'text/javascript', body: '' }) : q.continue()));
    await s.evaluateOnNewDocument(() => { window.IZ = { anitKaydi: [] }; });
    await s.goto(adres, { waitUntil: 'domcontentloaded' });
    await s.waitForFunction("document.body.classList.contains('hazir')", { timeout: 40000 });
    const l = await s.evaluate(() => IZ.anitKaydi.map((g) => ({ yuva: g.userData.yuva, k: Array.from(g.attributes.position.array), n: Array.from(g.attributes.normal.array), c: Array.from(g.attributes.color.array), d: Array.from(g.index.array) })));
    if (!l.length) throw new Error('anıt ağı yakalanamadı');
    // Hepsi tek ikili öbek: konum Int16 (ağ başına ölçekli), normal Int8, renk Uint8, dizin Uint16
    const parca = [], bas = []; let boy = 0;
    const ekle = (a) => { const t = Buffer.from(a.buffer, a.byteOffset, a.byteLength), dolgu = (4 - (t.length % 4)) % 4; parca.push(t, Buffer.alloc(dolgu)); const o = boy; boy += t.length + dolgu; return o; };
    for (const q of l) {
      const en = q.k.reduce((x, v) => Math.max(x, Math.abs(v)), 1e-6);
      bas[q.yuva] = [q.k.length, q.d.length, +en.toFixed(6), ekle(Int16Array.from(q.k, (v) => Math.round((v / en) * 32767))), ekle(Int8Array.from(q.n, (v) => Math.round(v * 127))), ekle(Uint8Array.from(q.c, (v) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v))) * 255))), ekle(Uint16Array.from(q.d))];
    }
    fs.writeFileSync(yol.join(__dirname, '..', 'js', 'anit-ag.js'), `// Atatürk Anıtı'nın hazır yüzeyleri. araclar/anit_pisir.js üretir; elle düzenlemeyin.
window.IZ = window.IZ || {};
(function () {
  const BAS = ${JSON.stringify(bas)};
  let ham = atob('${Buffer.concat(parca).toString('base64')}');
  const b = new Uint8Array(ham.length);
  for (let i = 0; i < ham.length; i++) b[i] = ham.charCodeAt(i);
  ham = null;
  IZ.ANIT_AG = {
    al: function (sira) {
      const q = BAS[sira];
      if (!q) return null;
      const [n, m, en, k, r, c, d] = q;
      return {
        konum: Float32Array.from(new Int16Array(b.buffer, k, n), (v) => (v / 32767) * en), normal: Float32Array.from(new Int8Array(b.buffer, r, n), (v) => v / 127),
        renk: Float32Array.from(new Uint8Array(b.buffer, c, n), (v) => (v / 255) * (v / 255)), dizin: new Uint16Array(b.buffer, d, m)
      };
    }
  };
})();
`);
    console.log(l.length + ' ağ, ' + l.reduce((t, q) => t + q.d.length / 3, 0) + ' üçgen, ' + Math.round(boy / 1024) + ' KB');
  } finally { await b.close(); }
})().catch((e) => { console.error(e.message); process.exit(1); });
