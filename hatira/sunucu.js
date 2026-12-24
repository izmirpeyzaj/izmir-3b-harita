// izmir.cloud'un topluluk sunucusu: üyelik (uye.js), sohbet (sohbet.js), hatıra defteri, bülten kaydı. Bağımlılığı yoktur: Node 24 ve içindeki SQLite.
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
  CREATE INDEX IF NOT EXISTS hatira_yer ON hatira (yer, durum, zaman);
  CREATE TABLE IF NOT EXISTS yasak (soz TEXT NOT NULL, bas INTEGER NOT NULL, PRIMARY KEY (soz, bas));`);
// Üyelikten önceki hatıraların uye alanı boştur; onlar gönderildikleri tarayıcıdaki silme anahtarıyla silinir
if (!vt.prepare('PRAGMA table_info(hatira)').all().some((k) => k.name === 'uye')) vt.exec('ALTER TABLE hatira ADD COLUMN uye INTEGER');
const S = {
  ekle: vt.prepare('INSERT INTO hatira (id, yer, ad, metin, zaman, silme, uye) VALUES (?, ?, ?, ?, ?, ?, ?)'),
  ayni: vt.prepare('SELECT 1 FROM hatira WHERE metin = ? LIMIT 1'),
  bekleyen: vt.prepare("SELECT count(*) AS n FROM hatira WHERE durum = 'bekliyor'"),
  son: vt.prepare("SELECT id, yer, ad, metin, zaman FROM hatira WHERE durum = 'onayli' ORDER BY zaman DESC LIMIT 30"),
  yer: vt.prepare("SELECT id, yer, ad, metin, zaman FROM hatira WHERE durum = 'onayli' AND yer = ? ORDER BY zaman DESC LIMIT 100"),
  sayilar: vt.prepare("SELECT yer, count(*) AS n FROM hatira WHERE durum = 'onayli' GROUP BY yer"),
  liste: vt.prepare('SELECT id, yer, ad, metin, zaman FROM hatira WHERE durum = ? ORDER BY zaman DESC LIMIT 200'),
  karar: vt.prepare('UPDATE hatira SET durum = ?, karar = ? WHERE id = ?'),
  sil: vt.prepare('DELETE FROM hatira WHERE id = ?'),
  kendiSil: vt.prepare('DELETE FROM hatira WHERE id = ? AND silme = ?'),
  uyeninSil: vt.prepare('DELETE FROM hatira WHERE id = ? AND uye = ?'), uyeyiSil: vt.prepare('DELETE FROM hatira WHERE uye = ?'), uyeninkiler: vt.prepare('SELECT id FROM hatira WHERE uye = ?'),
  yasaklar: vt.prepare('SELECT soz, bas FROM yasak ORDER BY soz'), yasakla: vt.prepare('INSERT OR IGNORE INTO yasak VALUES (?, ?)'), yasakKaldir: vt.prepare('DELETE FROM yasak WHERE soz = ? AND bas = ?'),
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
const { denetle, duzle, ILETI } = require('./suzgec');
const hava = require('./hava');
let yasaklar = S.yasaklar.all();
const suz = (m) => denetle(m, yasaklar);

class Hata extends Error { constructor(kod, ileti) { super(ileti); this.kod = kod; } }
const bulten = require('./bulten')({ vt, Hata, ozet, sayi, say, kok: KAYNAK[0] + '/hatira-api', rastgele: () => randomBytes(24).toString('base64url') });
const uye = require('./uye')({ vt, Hata, ozet, sayi, say, temiz, suz, bulten, rastgele: () => randomBytes(24).toString('base64url') });
const sohbet = require('./sohbet')({ vt, Hata, sayi, say, temiz, suz, ILETI, uye });
const saatlik = () => { bulten.temizle(); uye.temizle(); sohbet.temizle(); };
saatlik();
setInterval(saatlik, GUN / 24).unref();
const govde = (q, form) => new Promise((tamam, ret) => {
  if (!(form ? /^application\/x-www-form-urlencoded/ : /^application\/json/).test(q.headers['content-type'] || '')) return ret(new Hata(415, 'Biçim yanlış.'));
  let boy = 0; const p = [];
  q.on('data', (d) => { boy += d.length; if (boy > 8192) { ret(new Hata(413, 'Metin çok uzun.')); q.destroy(); } else p.push(d); });
  q.on('end', () => { if (form) return tamam(Object.fromEntries(new URLSearchParams(Buffer.concat(p).toString('utf8')))); try { const n = JSON.parse(Buffer.concat(p).toString('utf8')); if (!n || typeof n !== 'object') throw 0; tamam(n); } catch (e) { ret(new Hata(400, 'İstek okunamadı.')); } });
  q.on('error', ret);
});
const disari = (h) => ({ id: h.id, yer: h.yer, ad: h.ad, metin: h.metin, ay: new Date(h.zaman).toISOString().slice(0, 7) });

// Üye olmayan da adsız gönderebilir; silme anahtarı yalnız onun tarayıcısında durur
function gonder(b, u, kim) {
  const hak = 'g' + (u ? u.id : 'k' + kim);
  if (b.tuzak) return { tamam: true }; // görünmez alanı yalnız robotlar doldurur
  if (b.onay !== true) throw new Hata(400, 'Göndermek için onay kutusunu işaretleyin.');
  const yer = String(b.yer || ''), metin = temiz(b.metin, true);
  if (!/^[a-z0-9-]{1,60}$/.test(yer)) throw new Hata(400, 'Önce bir yer seçin.');
  if (metin.length < 10) throw new Hata(400, 'Biraz daha anlatır mısınız? En az 10 harf olmalı.');
  if (metin.length > 500) throw new Hata(400, 'En çok 500 harf yazılabilir.');
  const kotu = suz(metin);
  if (kotu) throw new Hata(400, ILETI[kotu]);
  if (sayi(hak) >= (u ? 5 : 3)) throw new Hata(429, 'Bugünlük bu kadar. Yarın yine bekleriz.');
  if (S.bekleyen.get().n >= EN_COK_BEKLEYEN) throw new Hata(503, 'Defter şu an çok dolu. Birkaç gün sonra yeniden deneyin.');
  if (S.ayni.get(metin)) throw new Hata(409, 'Bu hatıra zaten gönderilmiş.');
  say(hak, GUN);
  const id = randomBytes(9).toString('base64url'), silme = u ? '' : randomBytes(18).toString('base64url');
  S.ekle.run(id, yer, u && b.adsiz !== true ? u.ad : '', metin, Date.now(), silme && ozet(silme).toString('hex'), u ? u.id : null);
  return { tamam: true, id, silme: silme || undefined };
}

// Yönetim anahtarı "sahip"tir; yönetici yapılan üyeler kendi oturumlarıyla girer, e-posta adreslerini göremez ve yönetici atayamaz.
function yetki(q, kim) {
  if (sayi('y' + kim) >= 10) throw new Hata(429, 'Çok fazla yanlış deneme. 15 dakika sonra yeniden deneyin.');
  const v = /^Bearer (.+)$/.exec(q.headers.authorization || '');
  if (v) { if (timingSafeEqual(ozet(v[1]), ANAHTAR_OZET)) return { sahip: true }; say('y' + kim, 900000); throw new Hata(401, 'Anahtar yanlış.'); }
  const u = uye.kim(q);
  if (!u || !u.yonetici || uye.engelli(u)) throw new Hata(401, 'Yönetici girişi gerekiyor.');
  return { sahip: false, uye: u };
}
const maske = (p) => p.replace(/^(.).*(@.*)$/, '$1•••$2');

function yonet(is, b, u, y) {
  const sahipGerek = () => { if (!y.sahip) throw new Hata(403, 'Bunu yalnız site sahibi yapabilir.'); };
  switch (is) {
    case 'GET /ozet': { const n = uye.sayi(); return { sahip: y.sahip, bekleyen: S.bekleyen.get().n, bildirilen: sohbet.bildirilenSayi(), uye: n.n, engelli: n.e, sohbet: sohbet.acik() }; }
    case 'GET /liste': { const d = u.searchParams.get('durum'); return { bekleyen: S.bekleyen.get().n, liste: S.liste.all(['onayli', 'red'].includes(d) ? d : 'bekliyor') }; }
    case 'POST /karar': {
      const id = String(b.id || '');
      if (b.karar === 'sil') return { tamam: S.sil.run(id).changes > 0 };
      if (!['onayli', 'red', 'bekliyor'].includes(b.karar)) throw new Hata(400, 'Karar anlaşılmadı.');
      return { tamam: S.karar.run(b.karar, Date.now(), id).changes > 0 };
    }
    case 'GET /sohbet': return { acik: sohbet.acik(), liste: sohbet.liste(u.searchParams.get('tur') === 'bildirilen') };
    case 'POST /mesaj': if (b.is === 'geri') sohbet.geri(b.id); else if (b.is === 'sil') sohbet.kaldir(Number(b.id) || 0); else throw new Hata(400, 'İstek anlaşılmadı.'); return { tamam: true };
    case 'GET /uyeler': return { liste: uye.liste(temiz(u.searchParams.get('ara')).slice(0, 254), u.searchParams.get('engelli') === '1').map((x) => ({ id: x.id, ad: x.ad, posta: y.sahip ? x.posta : maske(x.posta), zaman: x.zaman, engelli: uye.engelli(x), engel: x.engel, neden: x.neden, yonetici: !!x.yonetici })) };
    case 'POST /uye': {
      const m = b.mesaj && sohbet.bul(b.mesaj), h = uye.bul(m ? m.uye : b.id);
      if (!h) throw new Hata(404, 'Üye bulunamadı.');
      if (b.is === 'yonetici') { sahipGerek(); uye.yoneticiYap(h, b.deger === true); return { tamam: true }; }
      if (h.yonetici) sahipGerek();
      if (b.is === 'engelle') { uye.engelle(h, String(b.sure), temiz(b.neden)); if (b.temizle === true) sohbet.uyeyiTemizle(h.id); } else if (b.is === 'ac') uye.engelAc(h); else throw new Hata(400, 'İstek anlaşılmadı.');
      return { tamam: true };
    }
    case 'GET /yasak': return { liste: yasaklar };
    case 'POST /yasak': {
      const ham = temiz(b.soz).slice(0, 60), bas = b.bas !== undefined ? (b.bas ? 1 : 0) : ham.endsWith('*') ? 1 : 0, soz = duzle(ham);
      if (b.is === 'sil') S.yasakKaldir.run(String(b.soz), bas); else { if (soz.length < 2) throw new Hata(400, 'En az iki harf yazın.'); S.yasakla.run(soz, bas); }
      yasaklar = S.yasaklar.all();
      return { liste: yasaklar };
    }
    case 'POST /ayar': sohbet.ayarla(b.sohbet === true); return { tamam: true };
    case 'GET /bulten': sahipGerek(); return { liste: bulten.liste() };
    case 'POST /bulten': sahipGerek(); return { silinen: bulten.aktarildi(Array.isArray(b.aktarilan) ? b.aktarilan : []) };
  }
  throw new Hata(404, 'Bulunamadı.');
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
    if (is === 'GET /hava') return bitir(200, await hava(), { 'Cache-Control': 'public, max-age=300' });
    if (is === 'GET /ozet') { const s = {}; S.sayilar.all().forEach((x) => { s[x.yer] = x.n; }); return bitir(200, { sayilar: s, son: S.son.all().map(disari) }, { 'Cache-Control': 'public, max-age=30' }); }
    if (is === 'GET /yer') return bitir(200, { liste: S.yer.all(String(u.searchParams.get('id') || '').slice(0, 60)).map(disari) }, { 'Cache-Control': 'public, max-age=30' });
    if (is === 'GET /uye/ben') { const u = uye.kim(q); return bitir(200, u ? { uye: { ad: u.ad, yonetici: !!u.yonetici, engel: uye.engelli(u) ? uye.engelYazi(u) : '' }, hatiralar: S.uyeninkiler.all(u.id).map((x) => x.id) } : { uye: null }); }
    if (is === 'POST /uye/kod') return bitir(200, await uye.kodIste(await govde(q), kim));
    if (is === 'POST /uye/gir') return bitir(200, ...uye.gir(await govde(q)));
    if (is === 'POST /uye/cik') return bitir(200, { tamam: true }, uye.cik(q));
    if (is === 'POST /uye/sil') {
      const u = uye.kim(q);
      if (!u) throw new Hata(401, 'Önce giriş yapın.');
      S.uyeyiSil.run(u.id); sohbet.uyeyiTemizle(u.id); uye.sil(u);
      return bitir(200, { tamam: true }, uye.cik(q));
    }
    if (is === 'GET /sohbet') return bitir(200, sohbet.son());
    if (is === 'GET /sohbet/akis') return sohbet.akis(q, r, kim);
    if (is === 'POST /sohbet/yaz') { const u = uye.yazabilen(q); return bitir(200, sohbet.yaz(await govde(q), u)); }
    if (is === 'POST /sohbet/sil') { const u = uye.kim(q); return bitir(200, u ? sohbet.kendiSil(await govde(q), u) : { tamam: false }); }
    if (is === 'POST /sohbet/bildir') { const u = uye.yazabilen(q); return bitir(200, sohbet.bildir(await govde(q), u)); }
    if (is === 'POST /gonder') { const u = uye.kim(q) && uye.yazabilen(q); return bitir(200, gonder(await govde(q), u, kim)); }
    if (is === 'POST /sil') { const b = await govde(q), u = uye.kim(q), id = String(b.id || ''); return bitir(200, { tamam: (u ? S.uyeninSil.run(id, u.id).changes : 0) + (b.silme ? S.kendiSil.run(id, ozet(String(b.silme)).toString('hex')).changes : 0) > 0 }); }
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
      const y = yetki(q, kim);
      return bitir(200, yonet(q.method + ' ' + p.slice(8), q.method === 'POST' ? await govde(q) : {}, u, y));
    }
    throw new Hata(404, 'Bulunamadı.');
  } catch (e) {
    if (!(e instanceof Hata)) console.error(e);
    if (!r.headersSent) bitir(e instanceof Hata ? e.kod : 500, { hata: e instanceof Hata ? e.message : 'Bir şeyler ters gitti. Biraz sonra yeniden deneyin.' });
  }
});
sunucu.requestTimeout = 15000;
sunucu.listen(Number(process.env.PORT) || 80, () => console.log('Topluluk sunucusu açık.'));
['SIGTERM', 'SIGINT'].forEach((s) => process.on(s, () => { sunucu.close(); vt.close(); process.exit(0); }));
