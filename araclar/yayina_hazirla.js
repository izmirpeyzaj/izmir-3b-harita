// Siteyi denetler; klasör verilirse yayımlanacak dosyaları oraya kopyalar. Yer sayfalarını (yer/<id>/) ve site haritasını da burada üretir.
//   node araclar/yayina_hazirla.js            yalnız denetler
//   node araclar/yayina_hazirla.js <klasör>   denetler ve kopyalar (Dockerfile bunu kullanır)
// Tarayıcılar eski dosyaları kullanmasın diye index.html içindeki sürüme içeriğin özeti eklenir.
'use strict';
const fs = require('fs'), yol = require('path'), { createHash } = require('crypto'), { spawnSync } = require('child_process');

const KOK = yol.resolve(__dirname, '..');
const TEK = ['index.html', 'gizlilik.html', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml'];
const KLASOR = ['css', 'js', 'gorsel', 'ses', 'video', 'vendor'];
const DOGRULAMA = /^([a-f0-9]{32}\.txt|yandex_[a-f0-9]+\.html)$/; // arama motorlarının site doğrulama dosyaları
const ATLA = /^vendor\/(addons\/|three\.module\.min\.js)/;         // sayfanın yüklemediği geliştirme dosyaları
const ANAHTAR = /sk_[a-f0-9]{30,}|sk-[A-Za-z0-9_-]{30,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{20,}|BEGIN [A-Z ]*PRIVATE KEY/;

const gez = (k) => fs.readdirSync(yol.join(KOK, k), { withFileTypes: true })
  .flatMap((d) => d.isDirectory() ? gez(k + '/' + d.name) : [k + '/' + d.name]);
const dosyalar = [...TEK, ...fs.readdirSync(KOK).filter((a) => DOGRULAMA.test(a)), ...KLASOR.flatMap(gez)].filter((a) => !ATLA.test(a)).sort();

const hata = [], ozet = createHash('sha256'), veri = {};
for (const a of dosyalar) {
  const tam = yol.join(KOK, a);
  if (!fs.existsSync(tam)) { hata.push(a + ' eksik'); continue; }
  const v = veri[a] = fs.readFileSync(tam);
  ozet.update(a + '\0').update(v);
  if (!v.length) hata.push(a + ' boş');
  if (ANAHTAR.test(v.toString('latin1'))) hata.push(a + ' içinde API anahtarına benzeyen bir metin var');
  if (a.endsWith('.js')) {
    const s = spawnSync(process.execPath, ['--check', tam], { encoding: 'utf8' });
    if (s.status) hata.push(a + ' yazım hatası:\n' + s.stderr.slice(0, 600));
  }
}
// Yer sayfaları (yer/<id>/index.html) ve site haritası depoda durmaz, yer verisinden burada üretilir (araclar/yer_sayfalari.js)
try {
  const uretilen = require('./yer_sayfalari.js').uret(KOK);
  for (const a of Object.keys(uretilen).sort()) {
    const v = veri[a] = Buffer.from(uretilen[a]);
    if (!dosyalar.includes(a)) dosyalar.push(a);
    ozet.update(a + '\0').update(v);
    if (!v.length) hata.push(a + ' boş');
    for (const [, d] of v.toString().matchAll(/(?:src|href)="\/((?:gorsel|ses|js)\/[^"]+)"/g)) if (!veri[d]) hata.push(a + ' ' + d + ' dosyasını istiyor ama yok');
  }
  if (Object.keys(uretilen).length < 3) hata.push('Yer sayfaları üretilmedi');
} catch (e) { hata.push('Yer sayfaları üretilemedi: ' + e.message); }
let sayfa = String(veri['index.html'] || '');
for (const [, a] of sayfa.matchAll(/['"]((?:js|css|vendor|gorsel)\/[\w./-]+\.\w+)/g)) if (!veri[a]) hata.push('index.html ' + a + ' dosyasını istiyor ama yok');
if (!/var SURUM = \d+;/.test(sayfa)) hata.push('index.html içinde "var SURUM = sayı;" satırı yok');
if (hata.length) { console.error('Denetim geçmedi:\n- ' + [...new Set(hata)].join('\n- ')); process.exit(1); }
console.log('Denetim tamam: ' + dosyalar.length + ' dosya.');

const hedef = process.argv[2];
if (hedef) {
  const damga = ozet.digest('hex').slice(0, 8);
  sayfa = sayfa.replace(/var SURUM = (\d+);/, `var SURUM = '$1-${damga}';`).replace(/(\.css\?s=\d+)"/g, `$1-${damga}"`);
  veri['index.html'] = Buffer.from(sayfa);
  for (const a of dosyalar) { const h = yol.join(hedef, a); fs.mkdirSync(yol.dirname(h), { recursive: true }); fs.writeFileSync(h, veri[a]); }
  console.log('Hazır: ' + hedef + ' (' + damga + ')');
}
