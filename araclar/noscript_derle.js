// index.html içindeki <noscript> yer listesini yer verisinden yeniden üretir (arama motorları ve betiksiz tarayıcılar için).
// Çalıştırma: node araclar/noscript_derle.js   Yer eklenince ya da adı değişince yeniden çalıştırın.
const fs = require('fs'), vm = require('vm'), yol = require('path');
const kok = yol.join(__dirname, '..'), dosya = yol.join(kok, 'index.html');
global.window = global;
global.IZ = {};
['mekanlar', 'veri', 'oteller', 'yeniyerler'].forEach((d) => vm.runInThisContext(fs.readFileSync(yol.join(kok, 'js', d + '.js'), 'utf8')));
const kac = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ilkCumle = (s) => (/^.*?[^\d\s]{3,}[.!?](?=\s|$)/.exec(s) || [s])[0];
const satir = [];
IZ.ILCELER.forEach((ilce) => {
  const l = IZ.YERLER.filter((v) => v.ilce === ilce);
  if (!l.length) return;
  satir.push('    <h2>' + kac(ilce) + '</h2>', '    <ul>');
  // Her ad kendi hafif sayfasına gider (yer/<id>/, araclar/yer_sayfalari.js yayın sırasında üretir)
  l.forEach((v) => satir.push('      <li><a href="yer/' + v.id + '/">' + kac(v.ad) + '</a>' + (v.kucuk ? '' : ': ' + kac(ilkCumle(v.aciklama))) + '</li>'));
  satir.push('    </ul>');
});
const html = fs.readFileSync(dosya, 'utf8'), sinir = /(<!-- YERLER -->)[\s\S]*?(<!-- \/YERLER -->)/;
if (!sinir.test(html)) throw new Error('index.html içinde YERLER işaretleri yok');
fs.writeFileSync(dosya, html.replace(sinir, (_, a, b) => a + '\n' + satir.join('\n') + '\n    ' + b));
console.log(IZ.YERLER.length + ' yer yazıldı');
