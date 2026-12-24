// İzmir Hatıra Defteri'nin sunucusu. Bağımlılığı yoktur: Node 24 ve içindeki SQLite.
// Gelen her hatıra bekler; yönetim sayfasında onaylanmadan kimse göremez. IP adresi diske yazılmaz.
// Bülten kaydı bulten.js'te, onay e-postası posta.js'te.
// Ortam: HATIRA_ANAHTAR (yönetim, en az 24 harf), HATIRA_VERI (veritabanı yolu), HATIRA_KAYNAK (izinli site), PORT
'use strict';
const http = require('http'), fs = require('fs'), yol = require('path');
const { randomBytes, createHash, timingSafeEqual } = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const ANAHTAR = process.env.HATIRA_ANAHTAR || '';
if (ANAHTAR.length < 24) { console.error('HATIRA_ANAHTAR tanımlı değil ya da kısa.'); process.exit(1); }
const KAYNAK = (process.env.HATIRA_KAYNAK || 'https://izmir.cloud').split(',');
const GUN = 86400000, EN_COK_BEKLEYEN = 2000;

const vt = new DatabaseSync(process.env.HATIRA_VERI || '/veri/hatira.db');
vt.exec(`PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS hatira (
    id TEXT PRIMARY KEY, yer TEXT NOT NULL, ad TEXT NOT NULL, metin TEXT NOT NULL,
    durum TEXT NOT NULL DEFAULT 'bekliyor', zaman INTEGER NOT NULL, karar INTEGER, silme TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS hatira_durum ON hatira (durum, zaman);
  CREATE INDEX IF NOT EXISTS hatira_yer ON hatira (yer, durum, zaman);`);
const S = {
  ekle: vt.prepare('INSERT INTO hatira (id, yer, ad, metin, zaman, silme) VALUES (?, ?, ?, ?, ?, ?)'),
  ayni: vt.prepare('SELECT 1 FROM hatira WHERE metin = ? LIMIT 1'),
  bekleyen: vt.prepare("SELECT count(*) AS n FROM hatira WHERE durum = 'bekliyor'"),
  son: vt.prepare("SELECT id, yer, ad, metin, zaman FROM hatira WHERE durum = 'onayli' ORDER BY zaman DESC LIMIT 30"),
  yer: vt.prepare("SELECT id, yer, ad, metin, zaman FROM hatira WHERE durum = 'onayli' AND yer = ? ORDER BY zaman DESC LIMIT 100"),
  sayilar: vt.prepare("SELECT yer, count(*) AS n FROM hatira WHERE durum = 'onayli' GROUP BY yer"),
  liste: vt.prepare('SELECT id, yer, ad, metin, zaman FROM hatira WHERE durum = ? ORDER BY zaman DESC LIMIT 200'),
  karar: vt.prepare('UPDATE hatira SET durum = ?, karar = ? WHERE id = ?'),
  sil: vt.prepare('DELETE FROM hatira WHERE id = ?'),
  kendiSil: vt.prepare('DELETE FROM hatira WHERE id = ? AND silme = ?'),
  temizle: vt.prepare("DELETE FROM hatira WHERE durum = 'red' AND karar < ?")
};
const temizlik = () => S.temizle.run(Date.now() - 30 * GUN); // reddedilenler 30 gün sonra silinir
temizlik();
setInterval(temizlik, GUN / 4).unref();

const ozet = (s) => createHash('sha256').update(s).digest();
const ANAHTAR_OZET = ozet(ANAHTAR), TUZ = randomBytes(16).toString('hex'); // tuz her açılışta değişir, IP geri bulunamaz

// Sınırlar yalnız bellekte: { sayı, bitiş }
const sayac = new Map();
setInterval(() => { const t = Date.now(); sayac.forEach((v, k) => { if (v.bit < t) sayac.delete(k); }); }, 60000).unref();
const sayi = (k) => { const v = sayac.get(k); return v && v.bit > Date.now() ? v.n : 0; };
const say = (k, sure) => { const v = sayac.get(k); if (v && v.bit > Date.now()) v.n++; else sayac.set(k, { n: 1, bit: Date.now() + sure }); };

const temiz = (s, satirli) => String(s == null ? '' : s).normalize('NFC')
  .replace(/\r\n?/g, '\n').replace(satirli ? /[^\S\n]+/g : /\s+/g, ' ')
  .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
  .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const BAGLANTI = /https?:|www\.|\b[\w-]+\.(com|net|org|tr|io|cc|ru|xyz|info|me|co|site|online|shop)\b|\S+@\S+\.\S+/i, TELEFON = /(?:\+?\d[\s().-]?){10,}/;

class Hata extends Error { constructor(kod, ileti) { super(ileti); this.kod = kod; } }
const bulten = require('./bulten')({ vt, Hata, ozet, sayi, say, kok: KAYNAK[0] + '/hatira-api', rastgele: () => randomBytes(24).toString('base64url') });
bulten.temizle();
setInterval(bulten.temizle, GUN / 24).unref();
const govde = (q, form) => new Promise((tamam, ret) => {
  if (!(form ? /^application\/x-www-form-urlencoded/ : /^application\/json/).test(q.headers['content-type'] || '')) return ret(new Hata(415, 'Biçim yanlış.'));
  let boy = 0; const p = [];
  q.on('data', (d) => { boy += d.length; if (boy > 8192) { ret(new Hata(413, 'Metin çok uzun.')); q.destroy(); } else p.push(d); });
  q.on('end', () => { if (form) return tamam(Object.fromEntries(new URLSearchParams(Buffer.concat(p).toString('utf8')))); try { const n = JSON.parse(Buffer.concat(p).toString('utf8')); if (!n || typeof n !== 'object') throw 0; tamam(n); } catch (e) { ret(new Hata(400, 'İstek okunamadı.')); } });
  q.on('error', ret);
});
const disari = (h) => ({ id: h.id, yer: h.yer, ad: h.ad, metin: h.metin, ay: new Date(h.zaman).toISOString().slice(0, 7) });

function gonder(b, kim) {
  if (b.tuzak) return { tamam: true }; // görünmez alanı yalnız robotlar doldurur
  if (b.onay !== true) throw new Hata(400, 'Göndermek için onay kutusunu işaretleyin.');
  const yer = String(b.yer || ''), ad = temiz(b.ad).slice(0, 40), metin = temiz(b.metin, true);
  if (!/^[a-z0-9-]{1,60}$/.test(yer)) throw new Hata(400, 'Önce bir yer seçin.');
  if (metin.length < 10) throw new Hata(400, 'Biraz daha anlatır mısınız? En az 10 harf olmalı.');
  if (metin.length > 500) throw new Hata(400, 'En çok 500 harf yazılabilir.');
  if (BAGLANTI.test(metin + ' ' + ad) || TELEFON.test(metin + ' ' + ad)) throw new Hata(400, 'Bağlantı, e-posta adresi ve telefon numarası yazılamaz.');
  if (sayi('g' + kim) >= 5) throw new Hata(429, 'Bugünlük bu kadar. Yarın yine bekleriz.');
  if (S.bekleyen.get().n >= EN_COK_BEKLEYEN) throw new Hata(503, 'Defter şu an çok dolu. Birkaç gün sonra yeniden deneyin.');
  if (S.ayni.get(metin)) throw new Hata(409, 'Bu hatıra zaten gönderilmiş.');
  say('g' + kim, GUN);
  const id = randomBytes(9).toString('base64url'), silme = randomBytes(18).toString('base64url');
  S.ekle.run(id, yer, ad, metin, Date.now(), ozet(silme).toString('hex'));
  return { tamam: true, id, silme };
}

function yetki(q, kim) {
  if (sayi('y' + kim) >= 10) throw new Hata(429, 'Çok fazla yanlış deneme. 15 dakika sonra yeniden deneyin.');
  const v = /^Bearer (.+)$/.exec(q.headers.authorization || '');
  if (!v || !timingSafeEqual(ozet(v[1]), ANAHTAR_OZET)) { say('y' + kim, 900000); throw new Hata(401, 'Anahtar yanlış.'); }
}

const SAYFA = fs.readFileSync(yol.join(__dirname, 'yonetim.html'), 'utf8');
const sunucu = http.createServer(async (q, r) => {
  const bitir = (kod, veri, ek) => { r.writeHead(kod, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' }, ek)); r.end(typeof veri === 'string' ? veri : JSON.stringify(veri)); };
  try {
    const u = new URL(q.url, 'http://x'), p = u.pathname.replace(/^\/hatira-api(?=\/|$)/, '').replace(/\/$/, '') || '/', is = q.method + ' ' + p;
    // En sağdaki adresi bizim vekil sunucumuz yazar; soldakiler uydurulabilir
    const ip = String(q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',').pop().trim(), kim = createHash('sha256').update(TUZ + ip).digest('base64url').slice(0, 16);
    if (q.method === 'POST' && !KAYNAK.includes(q.headers.origin)) throw new Hata(403, 'Bu adresten gönderilemez.');
    if (is === 'GET /saglik') { S.bekleyen.get(); return bitir(200, { tamam: true }); }
    if (is === 'GET /ozet') { const s = {}; S.sayilar.all().forEach((x) => { s[x.yer] = x.n; }); return bitir(200, { sayilar: s, son: S.son.all().map(disari) }, { 'Cache-Control': 'public, max-age=30' }); }
    if (is === 'GET /yer') return bitir(200, { liste: S.yer.all(String(u.searchParams.get('id') || '').slice(0, 60)).map(disari) }, { 'Cache-Control': 'public, max-age=30' });
    if (is === 'POST /gonder') return bitir(200, gonder(await govde(q), kim));
    if (is === 'POST /sil') { const b = await govde(q); return bitir(200, { tamam: S.kendiSil.run(String(b.id || ''), ozet(String(b.silme || '')).toString('hex')).changes > 0 }); }
    if (is === 'POST /bulten/kaydol') return bitir(200, await bulten.kaydol(await govde(q), kim));
    if (p === '/bulten/onay' && (q.method === 'GET' || q.method === 'POST')) {
      const [kod, html] = q.method === 'GET' ? bulten.onaySor(String(u.searchParams.get('k') || '')) : bulten.onayla(String((await govde(q, true)).k || '')), n = randomBytes(12).toString('base64');
      // same-origin: no-referrer olsaydı tarayıcı form gönderirken Origin'i "null" yazardı
      return bitir(kod, html.replaceAll('NONCE', n), { 'Content-Type': 'text/html; charset=utf-8', 'Referrer-Policy': 'same-origin', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${n}'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'` });
    }
    if (is === 'GET /yonetim') {
      const n = randomBytes(12).toString('base64');
      return bitir(200, SAYFA.replaceAll('NONCE', n), { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': `default-src 'none'; connect-src 'self'; script-src 'nonce-${n}'; style-src 'nonce-${n}'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` });
    }
    if (p.startsWith('/yonetim/')) {
      yetki(q, kim);
      if (is === 'GET /yonetim/liste') { const d = u.searchParams.get('durum'); return bitir(200, { bekleyen: S.bekleyen.get().n, liste: S.liste.all(['onayli', 'red'].includes(d) ? d : 'bekliyor') }); }
      if (is === 'GET /yonetim/bulten') return bitir(200, { liste: bulten.liste() });
      if (is === 'POST /yonetim/bulten') { const b = await govde(q); return bitir(200, { silinen: bulten.aktarildi(Array.isArray(b.aktarilan) ? b.aktarilan : []) }); }
      if (is === 'POST /yonetim/karar') {
        const b = await govde(q), id = String(b.id || '');
        if (b.karar === 'sil') return bitir(200, { tamam: S.sil.run(id).changes > 0 });
        if (!['onayli', 'red', 'bekliyor'].includes(b.karar)) throw new Hata(400, 'Karar anlaşılmadı.');
        return bitir(200, { tamam: S.karar.run(b.karar, Date.now(), id).changes > 0 });
      }
    }
    throw new Hata(404, 'Bulunamadı.');
  } catch (e) {
    if (!(e instanceof Hata)) console.error(e);
    if (!r.headersSent) bitir(e instanceof Hata ? e.kod : 500, { hata: e instanceof Hata ? e.message : 'Bir şeyler ters gitti. Biraz sonra yeniden deneyin.' });
  }
});
sunucu.requestTimeout = 15000;
sunucu.listen(Number(process.env.PORT) || 80, () => console.log('Hatıra defteri açık.'));
['SIGTERM', 'SIGINT'].forEach((s) => process.on(s, () => { sunucu.close(); vt.close(); process.exit(0); }));
