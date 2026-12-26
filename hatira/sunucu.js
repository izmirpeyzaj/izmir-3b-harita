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
// Hatıraya eklenebilen iki seçim. YILLAR: hatıranın geçtiği yıllar ('1950' = 1950'ler ve öncesi). KIMDEN: kendi hatırası mı, anne babasından, dedesinden ninesinden ya da bir tanıdığından mı dinledi
const YILLAR = ['1950', '1960', '1970', '1980', '1990', '2000', '2010', '2020'], KIMDEN = ['kendi', 'ebeveyn', 'buyuk', 'tanidik'];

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
// gizli = 1: üye adını gizledi ve adını site sahibinin göreceği ona yazıldı. Bu bilgi verilmeden önce adsız bırakılanlarda 0 kalır, adı panelde de çıkmaz
if (!vt.prepare('PRAGMA table_info(hatira)').all().some((k) => k.name === 'gizli')) vt.exec('ALTER TABLE hatira ADD COLUMN gizli INTEGER NOT NULL DEFAULT 0');
// takildi: süzgeçte takıldığı kural. Böyle bekleyenler panelde Takılanlar bölümünde durur
if (!vt.prepare('PRAGMA table_info(hatira)').all().some((k) => k.name === 'takildi')) vt.exec("ALTER TABLE hatira ADD COLUMN takildi TEXT NOT NULL DEFAULT ''");
// ornek = 1: sitenin kendi yazdığı örnek anı (ornekler.js). Her biri bir kez eklenir; panelden silinen yeniden gelmez
if (!vt.prepare('PRAGMA table_info(hatira)').all().some((k) => k.name === 'ornek')) vt.exec('ALTER TABLE hatira ADD COLUMN ornek INTEGER NOT NULL DEFAULT 0');
// yil ve kimden: yazanın isterse seçtiği yıllar ve hatırayı kimden dinlediği (YILLAR, KIMDEN). Seçilmediyse boştur
if (!vt.prepare('PRAGMA table_info(hatira)').all().some((k) => k.name === 'yil')) vt.exec("ALTER TABLE hatira ADD COLUMN yil TEXT NOT NULL DEFAULT ''");
if (!vt.prepare('PRAGMA table_info(hatira)').all().some((k) => k.name === 'kimden')) vt.exec("ALTER TABLE hatira ADD COLUMN kimden TEXT NOT NULL DEFAULT ''");
vt.exec('CREATE TABLE IF NOT EXISTS ornek (kod TEXT PRIMARY KEY)');
for (const [kod, yer, metin] of require('./ornekler')) if (vt.prepare('INSERT OR IGNORE INTO ornek VALUES (?)').run(kod).changes) vt.prepare("INSERT INTO hatira (id, yer, ad, metin, durum, zaman, silme, ornek) VALUES (?, ?, '', ?, 'onayli', ?, '', 1)").run('ornek-' + kod, yer, metin, Date.now());
const { KURALLAR, denetle, duzle, aranir, ILETI, parcala, yildizla, maskeOner } = require('./suzgec'), { yolla, hazir } = require('./posta');
vt.function('aranir', { deterministic: true }, aranir);
// Yönetim listeleri sayfa sayfa gelir; istenen sayfa kalmadıysa son sayfa verilir
function sayfali(sec, nereden, sira, boy) {
  let say, al; // ilk istekte hazırlanır: tablolar o zamana dek kurulmuş olur
  return (sayfa, deger) => { say = say || vt.prepare('SELECT count(*) AS n ' + nereden); al = al || vt.prepare(`SELECT ${sec} ${nereden} ORDER BY ${sira} LIMIT ${boy} OFFSET :atla`); const toplam = say.get(deger).n, sayfalar = Math.max(1, Math.ceil(toplam / boy)), s = Math.min(Math.max(1, Math.floor(Number(sayfa)) || 1), sayfalar); return { toplam, sayfa: s, sayfalar, liste: al.all({ ...deger, atla: (s - 1) * boy }) }; };
}
class Hata extends Error { constructor(kod, ileti) { super(ileti); this.kod = kod; } }
// Sınırlar yalnız bellekte: { sayı, bitiş }
const sayac = new Map();
setInterval(() => { const t = Date.now(); sayac.forEach((v, k) => { if (v.bit < t) sayac.delete(k); }); }, 60000).unref();
const sayi = (k) => { const v = sayac.get(k); return v && v.bit > Date.now() ? v.n : 0; };
const say = (k, sure) => { const v = sayac.get(k); if (v && v.bit > Date.now()) v.n++; else sayac.set(k, { n: 1, bit: Date.now() + sure }); };
const dokun = require('./dokun')({ vt, Hata, sayi, say });
const S = {
  ekle: vt.prepare('INSERT INTO hatira (id, yer, ad, metin, zaman, silme, uye, gizli, takildi, yil, kimden) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'),
  ayni: vt.prepare('SELECT 1 FROM hatira WHERE metin = ? LIMIT 1'),
  bekleyen: vt.prepare("SELECT count(*) AS n FROM hatira WHERE durum = 'bekliyor' AND takildi = ''"), hepBekleyen: vt.prepare("SELECT count(*) AS n FROM hatira WHERE durum = 'bekliyor'"),
  takilan: sayfali('*', `FROM (SELECT 'sohbet' AS tur, CAST(m.id AS TEXT) AS id, m.metin, m.yer, m.zaman, m.gizli, m.takildi, m.uye, u.ad AS uyeAd, u.engel, u.yonetici, '' AS yil, '' AS kimden FROM mesaj m JOIN uye u ON u.id = m.uye WHERE m.durum = 'bekliyor'
    UNION ALL SELECT 'hatira', h.id, h.metin, h.yer, h.zaman, h.gizli, h.takildi, h.uye, coalesce(u.ad, ''), coalesce(u.engel, 0), coalesce(u.yonetici, 0), h.yil, h.kimden FROM hatira h LEFT JOIN uye u ON u.id = h.uye WHERE h.durum = 'bekliyor' AND h.takildi <> ''
    UNION ALL SELECT 'foto', CAST(f.uye AS TEXT), f.anahtar, '', f.zaman, 0, 'foto', f.uye, u.ad, u.engel, u.yonetici, '', '' FROM foto f JOIN uye u ON u.id = f.uye WHERE f.durum = 'bekliyor')
    WHERE (:ara = '' OR instr(aranir(metin), :ara) OR instr(aranir(yer), replace(:ara, ' ', '-')) OR ((:sahip = 1 OR gizli = 0) AND instr(aranir(uyeAd), :ara)))`, 'zaman DESC, id', 20),
  takilanHatira: vt.prepare("SELECT * FROM hatira WHERE id = ? AND durum = 'bekliyor'"), hatiraYayinla: vt.prepare("UPDATE hatira SET metin = ?, durum = 'onayli', karar = ?, takildi = '' WHERE id = ?"), hatiraBul: vt.prepare('SELECT uye FROM hatira WHERE id = ?'),
  son: vt.prepare("SELECT id, yer, ad, metin, zaman, ornek, yil, kimden, (SELECT count(*) FROM dokunan d WHERE d.hatira = hatira.id) AS dokunan FROM hatira WHERE durum = 'onayli' ORDER BY ornek, zaman DESC, rowid LIMIT 40"), // örnekler hep gerçeklerin altında
  yer: vt.prepare("SELECT id, yer, ad, metin, zaman, ornek, yil, kimden, (SELECT count(*) FROM dokunan d WHERE d.hatira = hatira.id) AS dokunan FROM hatira WHERE durum = 'onayli' AND yer = ? ORDER BY ornek, zaman DESC LIMIT 100"),
  sayilar: vt.prepare("SELECT yer, count(*) AS n FROM hatira WHERE durum = 'onayli' AND ornek = 0 GROUP BY yer"), ornekSil: vt.prepare('DELETE FROM hatira WHERE ornek = 1'),
  // sahip = 1: gizlenen adda arama yalnız site sahibine açık
  liste: sayfali('h.id, h.yer, h.ad, h.metin, h.zaman, h.uye, h.gizli, h.ornek, h.yil, h.kimden, u.ad AS uyeAd', "FROM hatira h LEFT JOIN uye u ON u.id = h.uye WHERE h.durum = :durum AND (h.durum <> 'bekliyor' OR h.takildi = '') AND (:ara = '' OR instr(aranir(h.metin), :ara) OR instr(aranir(h.ad), :ara) OR instr(aranir(h.yer), replace(:ara, ' ', '-')) OR (:sahip = 1 AND h.gizli = 1 AND instr(aranir(coalesce(u.ad, '')), :ara)))", 'h.zaman DESC, h.id', 20),
  karar: vt.prepare("UPDATE hatira SET durum = ?, karar = ?, takildi = '' WHERE id = ?"),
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

const temiz = (s, satirli) => String(s == null ? '' : s).normalize('NFC')
  .replace(/\r\n?/g, '\n').replace(satirli ? /[^\S\n]+/g : /\s+/g, ' ')
  .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
  .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const hava = require('./hava'), simdi = require('./simdi');
const yasakOku = () => S.yasaklar.all().sort((a, b) => a.soz.localeCompare(b.soz, 'tr'));
let yasaklar = yasakOku();
let kapali = new Set(); // site sahibinin panelden kapattığı kurallar
const suz = (m) => denetle(m, yasaklar, kapali);

const bulten = require('./bulten')({ vt, Hata, ozet, sayi, say, kok: KAYNAK[0] + '/hatira-api', rastgele: () => randomBytes(24).toString('base64url') });
// Üye adlarında kurallar hep açıktır
const uye = require('./uye')({ vt, Hata, ozet, sayi, say, temiz, suz: (m) => denetle(m, yasaklar), bulten, sayfali, rastgele: () => randomBytes(24).toString('base64url') });
const foto = require('./foto')({ vt, Hata, sayi, say, rastgele: () => randomBytes(24).toString('base64url') });
const sohbet = require('./sohbet')({ vt, Hata, sayi, say, temiz, suz, ILETI, uye, sayfali, haberVer: () => haberVer() });
const yoklama = require('./yoklama')({ vt, Hata, sayi, say, acik: () => sohbet.ayarOku('yoklama') });
const takilanSayi = () => S.takilan(1, { ara: '', sahip: 0 }).toplam;
// Site sahibine e-posta: içinde yazının kendisi yoktur, yalnız sayı ve panel bağlantısı. En çok saatte bir gider
let haberSon = 0, haberVar = false;
function haberYolla() {
  const kime = uye.sahipPosta(), n = haberVar ? takilanSayi() + S.bekleyen.get().n : 0;
  if (!n) { haberVar = false; return; }
  if (!kime || !hazir() || !sohbet.ayarOku('haber') || Date.now() - haberSon < 3600000) return;
  haberSon = Date.now(); haberVar = false;
  const adres = KAYNAK[0] + '/hatira-api/yonetim', soz = n + ' yazı ya da fotoğraf kararınızı bekliyor.';
  yolla(kime, soz, `Merhaba,\n\n${soz} Siz bakana dek kimse görmez.\n\nPanel: ${adres}\n\nBu e-postayı panelde "Yasaklı kelimeler" bölümünden kapatabilirsiniz.\n`,
    `<!DOCTYPE html><html lang="tr"><body style="margin:0;background:#f7f2e6;font-family:Segoe UI,Arial,sans-serif;color:#14263f"><div style="max-width:520px;margin:0 auto;padding:32px 20px"><h1 style="margin:0 0 16px;font:700 24px Georgia,serif">${soz}</h1><p style="font-size:15px;line-height:1.55">Siz bakana dek kimse görmez.</p><p style="font-size:16px"><a href="${adres}" style="color:#a8412a">Yönetim panelini aç</a></p><p style="font-size:14px;line-height:1.55;color:#555f6c">Bu e-postayı panelde "Yasaklı kelimeler" bölümünden kapatabilirsiniz.</p></div></body></html>`).catch((e) => console.error('Haber e-postası gitmedi:', e.message));
}
const haberVer = () => { haberVar = true; haberYolla(); };
setInterval(haberYolla, 300000).unref();
const kuralOku = () => { kapali = new Set(KURALLAR.filter((k) => !sohbet.ayarOku('kural-' + k))); };
kuralOku();
const saatlik = () => { bulten.temizle(); uye.temizle(); sohbet.temizle(); };
saatlik();
setInterval(saatlik, GUN / 24).unref();
const govde = (q, form, enCok = 8192) => new Promise((tamam, ret) => {
  if (!(form ? /^application\/x-www-form-urlencoded/ : /^application\/json/).test(q.headers['content-type'] || '')) return ret(new Hata(415, 'Biçim yanlış.'));
  let boy = 0; const p = [];
  q.on('data', (d) => { boy += d.length; if (boy > enCok) { ret(new Hata(413, 'Metin çok uzun.')); q.destroy(); } else p.push(d); });
  q.on('end', () => { if (form) return tamam(Object.fromEntries(new URLSearchParams(Buffer.concat(p).toString('utf8')))); try { const n = JSON.parse(Buffer.concat(p).toString('utf8')); if (!n || typeof n !== 'object') throw 0; tamam(n); } catch (e) { ret(new Hata(400, 'İstek okunamadı.')); } });
  q.on('error', ret);
});
const disari = (h) => ({ id: h.id, yer: h.yer, ad: h.ad, metin: h.metin, ...(h.ornek ? { ornek: 1 } : { ay: new Date(h.zaman).toISOString().slice(0, 7), ...(h.dokunan && { dokunan: h.dokunan }), ...(h.yil && { yil: h.yil }), ...(h.kimden && { kimden: h.kimden }) }) });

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
  if (sayi(hak) >= (u ? 5 : 3)) throw new Hata(429, 'Bugünlük bu kadar. Yarın yine bekleriz.');
  if (S.hepBekleyen.get().n >= EN_COK_BEKLEYEN) throw new Hata(503, 'Defter şu an çok dolu. Birkaç gün sonra yeniden deneyin.');
  if (S.ayni.get(metin)) throw new Hata(409, 'Bu hatıra zaten gönderilmiş.');
  say(hak, GUN);
  const id = randomBytes(9).toString('base64url'), silme = u ? '' : randomBytes(18).toString('base64url');
  const gizli = u && b.adsiz === true;
  const yil = YILLAR.includes(b.yil) ? b.yil : '', kimden = KIMDEN.includes(b.kimden) ? b.kimden : ''; // tanınmayan değer yok sayılır; eski sayfalar bu iki alanı hiç göndermez
  S.ekle.run(id, yer, u && !gizli ? u.ad : '', metin, Date.now(), silme && ozet(silme).toString('hex'), u ? u.id : null, gizli ? 1 : 0, kotu || '', yil, kimden);
  haberVer();
  return { tamam: true, id, silme: silme || undefined, ...(kotu && { bekliyor: true, neden: ILETI[kotu] }) };
}

// Herkes panele kendi üyeliğiyle girer. Site sahibi (tek hesap) her şeyi görür; yönetici üyeler e-postaları ve gizlenen adları göremez, yönetici atayamaz.
// Yönetim anahtarı yalnız sahip atanana dek paneli açar; sonrasında yalnız bülten aktarımında (araclar/bulten-uyeler.py) geçer.
function yetki(q, kim, p) {
  if (sayi('y' + kim) >= 10) throw new Hata(429, 'Çok fazla yanlış deneme. 15 dakika sonra yeniden deneyin.');
  const v = /^Bearer (.+)$/.exec(q.headers.authorization || '');
  if (v) { if (timingSafeEqual(ozet(v[1]), ANAHTAR_OZET) && (p === '/yonetim/bulten' || !uye.sahipVar())) return { sahip: true, anahtar: true }; say('y' + kim, 900000); throw new Hata(401, 'Anahtar yanlış.'); }
  const u = uye.kim(q);
  if (!u || !u.yonetici || uye.engelli(u)) throw new Hata(401, 'Yönetici girişi gerekiyor.');
  return { sahip: u.yonetici === 2, uye: u };
}
const maske = (p) => p.replace(/^(.).*(@.*)$/, '$1•••$2');

// Adını gizleyenin adını yalnız site sahibi görür; yönetici üyeler yalnız gizlendiğini bilir
const kimlik = (x, y) => ({ gizli: x.gizli ? 1 : undefined, uyeAd: x.gizli && y.sahip ? x.uyeAd : undefined });
// IPv6 adresinin ilk 64 biti; kısa yazım (::) önce açılır, yoksa aynı ev her adresle ayrı sayılırdı
function agParcasi(ip) {
  const [a, b = ''] = ip.split('::'), x = a.split(':').filter(Boolean), y = b.split(':').filter(Boolean);
  if (ip.includes('::')) x.push(...Array(Math.max(0, 8 - x.length - y.length)).fill('0'), ...y);
  return x.slice(0, 4).map((p) => (parseInt(p, 16) || 0).toString(16)).join(':');
}
const EN_COK_YASAK = 20000;
function yasakEkle(ham) {
  const sozler = [...new Set(String(ham || '').split(/[\n\r,;\t]+/).map((s) => temiz(s)).filter(Boolean))], olmayan = [];
  if (!sozler.length) throw new Hata(400, 'Önce en az bir kelime yazın.');
  let eklenen = 0, vardi = 0, dolu = false;
  vt.exec('BEGIN');
  try {
    let n = yasaklar.length;
    for (const s of sozler) {
      const soz = duzle(s);
      if (soz.length < 2 || s.length > 60) { olmayan.push(s.slice(0, 40)); continue; }
      if (n >= EN_COK_YASAK) { dolu = true; break; }
      if (S.yasakla.run(soz, s.endsWith('*') ? 1 : 0).changes) { eklenen++; n++; } else vardi++;
    }
    vt.exec('COMMIT');
  } catch (e) { vt.exec('ROLLBACK'); throw e; }
  yasaklar = yasakOku();
  return { eklenen, vardi, dolu, olmayan: olmayan.length, ornek: olmayan.slice(0, 5) };
}
function yasakListe(ara, sayfa) {
  const BOY = 100, l = ara ? yasaklar.filter((x) => aranir(x.soz).includes(ara)) : yasaklar, sayfalar = Math.max(1, Math.ceil(l.length / BOY)), s = Math.min(Math.max(1, Math.floor(Number(sayfa)) || 1), sayfalar);
  return { toplam: l.length, hepsi: yasaklar.length, sayfa: s, sayfalar, liste: l.slice((s - 1) * BOY, s * BOY) };
}

// Süzgece takılan yazıya verilen karar: olduğu gibi yayınla, seçilen kelimeleri yıldızla ya da reddet
function takilanKarar(b, y) {
  if (b.tur === 'foto') {
    if (!['yayinla', 'reddet'].includes(b.is)) throw new Hata(400, 'İstek anlaşılmadı.');
    if (!foto.karar(b.id, b.foto, b.is === 'yayinla')) throw new Hata(404, 'Bu fotoğraf değişmiş ya da karar verilmiş.');
    const h = b.is === 'reddet' && b.uyar === true && uye.bul(b.id);
    if (h) uye.uyar(h, true);
    return { tamam: true };
  }
  const sohbetMi = b.tur === 'sohbet', x = sohbetMi ? sohbet.bul(b.id) : S.takilanHatira.get(String(b.id || ''));
  if (!x || x.durum !== 'bekliyor') throw new Hata(404, 'Bu yazıya zaten karar verilmiş.');
  if (b.is === 'reddet') {
    const h = b.uyar === true && uye.bul(x.uye);
    if (sohbetMi) sohbet.kaldir(x.id); else S.karar.run('red', Date.now(), x.id);
    if (h) uye.uyar(h, true);
    return { tamam: true };
  }
  let metin = x.metin;
  if (b.is === 'maskele') {
    const n = parcala(metin).length / 2, sira = Array.isArray(b.kelimeler) ? b.kelimeler.filter((i) => Number.isInteger(i) && i >= 0 && i < n) : [];
    if (!sira.length) throw new Hata(400, 'Önce en az bir kelime seçin.');
    metin = yildizla(metin, sira);
  } else if (b.is !== 'yayinla') throw new Hata(400, 'İstek anlaşılmadı.');
  if (sohbetMi) sohbet.yayinla(x.id, metin); else S.hatiraYayinla.run(metin, Date.now(), x.id);
  return { tamam: true };
}

function yonet(is, b, u, y) {
  const ara = aranir(temiz(u.searchParams.get('ara')).slice(0, 254)), sayfa = u.searchParams.get('sayfa');
  const sahipGerek = () => { if (!y.sahip) throw new Hata(403, 'Bunu yalnız site sahibi yapabilir.'); };
  switch (is) {
    case 'GET /ozet': { const n = uye.sayi(); return { sahip: y.sahip, bekleyen: S.bekleyen.get().n, takilan: takilanSayi(), bildirilen: sohbet.bildirilenSayi(), uye: n.n, engelli: n.e, sohbet: sohbet.acik() }; }
    case 'GET /liste': { const d = u.searchParams.get('durum'); const n = S.liste(sayfa, { durum: ['onayli', 'red'].includes(d) ? d : 'bekliyor', sahip: y.sahip ? 1 : 0, ara }); return { bekleyen: S.bekleyen.get().n, ...n, liste: n.liste.map((x) => ({ id: x.id, yer: x.yer, ad: x.ad, metin: x.metin, zaman: x.zaman, uye: x.uye ? 1 : undefined, ornek: x.ornek ? 1 : undefined, yil: x.yil || undefined, kimden: x.kimden || undefined, ...kimlik(x, y) })) }; }
    case 'POST /ornek': sahipGerek(); return { silinen: Number(S.ornekSil.run().changes) };
    case 'GET /takilan': {
      const n = S.takilan(sayfa, { sahip: y.sahip ? 1 : 0, ara });
      return { ...n, liste: n.liste.map((x) => ({ tur: x.tur, id: x.id, ad: x.gizli ? '' : x.uyeAd, metin: x.tur === 'foto' ? '' : x.metin, foto: x.tur === 'foto' ? x.metin : undefined, yer: x.yer, zaman: x.zaman, takildi: x.takildi, uye: x.uye ? 1 : undefined, yonetici: x.yonetici && (!x.gizli || y.sahip) ? x.yonetici : undefined, engelli: x.uye && uye.engelli(x) ? 1 : undefined, oneri: x.tur === 'foto' ? [] : maskeOner(x.metin, (m) => denetle(m, yasaklar)), yil: x.yil || undefined, kimden: x.kimden || undefined, ...kimlik(x, y) })) };
    }
    case 'POST /takilan': return takilanKarar(b, y);
    case 'POST /karar': {
      const id = String(b.id || '');
      if (b.karar === 'sil') return { tamam: S.sil.run(id).changes > 0 };
      if (!['onayli', 'red', 'bekliyor'].includes(b.karar)) throw new Hata(400, 'Karar anlaşılmadı.');
      return { tamam: S.karar.run(b.karar, Date.now(), id).changes > 0 };
    }
    case 'GET /sohbet': { const n = sohbet.liste(u.searchParams.get('tur') === 'bildirilen', sayfa, { sahip: y.sahip ? 1 : 0, ara }); return { acik: sohbet.acik(), yoklama: yoklama.durum(), ...n, liste: n.liste.map((x) => ({ id: x.id, ad: x.gizli ? '' : x.ad, metin: x.metin, yer: x.yer, zaman: x.zaman, durum: x.durum, n: x.n || undefined, ...kimlik({ gizli: x.gizli, uyeAd: x.ad }, y) })) }; }
    case 'POST /mesaj': if (b.is === 'geri') sohbet.geri(b.id); else if (b.is === 'sil') sohbet.kaldir(Number(b.id) || 0); else throw new Hata(400, 'İstek anlaşılmadı.'); return { tamam: true };
    case 'GET /uyeler': { const n = uye.liste(temiz(u.searchParams.get('ara')).slice(0, 254), u.searchParams.get('engelli') === '1', sayfa, y.sahip); return { ...n, liste: n.liste.map((x) => ({ id: x.id, ad: x.ad, posta: y.sahip ? x.posta : maske(x.posta), zaman: x.zaman, engelli: uye.engelli(x), engel: x.engel, neden: x.neden, yonetici: x.yonetici, foto: (foto.uyenin(x.id) || {}).anahtar })) }; }
    case 'POST /uye': {
      const m = b.mesaj && sohbet.bul(b.mesaj), ht = b.hatira && S.hatiraBul.get(String(b.hatira)), h = uye.bul(m ? m.uye : ht ? ht.uye : b.id);
      if (!h) throw new Hata(404, 'Üye bulunamadı.');
      if (b.is === 'sahip') { if (!y.anahtar) throw new Hata(403, 'Bu yapılamaz.'); uye.sahipYap(h); return { tamam: true }; }
      if (h.yonetici === 2) throw new Hata(403, 'Bu, site sahibinin hesabı; değiştirilemez.');
      if (b.is === 'yonetici') { sahipGerek(); uye.yoneticiYap(h, b.deger === true); return { tamam: true }; }
      if (h.yonetici) sahipGerek();
      if (b.is === 'fotoSil') { foto.sil(h.id); return { tamam: true }; }
      if (b.is === 'engelle') { uye.engelle(h, String(b.sure), temiz(b.neden)); if (b.temizle === true) sohbet.uyeyiTemizle(h.id); } else if (b.is === 'ac') uye.engelAc(h); else throw new Hata(400, 'İstek anlaşılmadı.');
      return { tamam: true };
    }
    case 'GET /yasak': return { ...yasakListe(ara, sayfa), kurallar: { ...Object.fromEntries(KURALLAR.map((k) => [k, !kapali.has(k)])), sustur: sohbet.ayarOku('sustur'), haber: sohbet.ayarOku('haber') } };
    case 'POST /yasak':
      if (b.is === 'kural') {
        sahipGerek();
        if (typeof b.deger !== 'boolean' || !(KURALLAR.includes(b.ad) || ['sustur', 'haber'].includes(b.ad))) throw new Hata(400, 'İstek anlaşılmadı.');
        sohbet.ayarYaz(KURALLAR.includes(b.ad) ? 'kural-' + b.ad : b.ad, b.deger); kuralOku();
        return { tamam: true };
      }
      if (b.is !== 'sil') return yasakEkle(b.soz);
      S.yasakKaldir.run(String(b.soz), b.bas ? 1 : 0);
      yasaklar = yasakOku();
      return { tamam: true };
    case 'POST /yoklama':
      sahipGerek();
      if (b.is === 'sifirla') yoklama.sifirla(); else if (b.is === 'ac' || b.is === 'kapat') sohbet.ayarYaz('yoklama', b.is === 'ac'); else throw new Hata(400, 'İstek anlaşılmadı.');
      return { tamam: true };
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
    const ip = String(q.headers['x-forwarded-for'] || q.socket.remoteAddress).split(',').pop().trim(), ag = ip.includes(':') && !ip.includes('.') ? agParcasi(ip) : ip, // IPv6'da bir evin adresleri ilk 64 bitte birleşir
      kim = createHash('sha256').update(TUZ + ag).digest('base64url').slice(0, 16);
    if (q.method === 'POST' && !KAYNAK.includes(q.headers.origin)) throw new Hata(403, 'Bu adresten gönderilemez.');
    if (is === 'GET /saglik') { S.bekleyen.get(); return bitir(200, { tamam: true }); }
    if (is === 'GET /hava') return bitir(200, await hava(), { 'Cache-Control': 'public, max-age=300' });
    if (is === 'GET /simdi') return bitir(200, await simdi(), { 'Cache-Control': 'public, max-age=120' });
    if (is === 'GET /ozet') { const s = {}; S.sayilar.all().forEach((x) => { s[x.yer] = x.n; }); return bitir(200, { sayilar: s, son: S.son.all().map(disari) }, { 'Cache-Control': 'public, max-age=30' }); }
    if (is === 'GET /yoklama') return bitir(200, yoklama.durum(), { 'Cache-Control': 'public, max-age=15' });
    if (is === 'POST /yoklama') return bitir(200, yoklama.oy(await govde(q), kim));
    if (is === 'POST /dokun') return bitir(200, dokun(await govde(q), kim));
    if (is === 'GET /yer') return bitir(200, { liste: S.yer.all(String(u.searchParams.get('id') || '').slice(0, 60)).map(disari) }, { 'Cache-Control': 'public, max-age=30' });
    if (is === 'GET /uye/ben') { const u = uye.kim(q); return bitir(200, u ? { uye: { ad: u.ad, yonetici: !!u.yonetici, engel: uye.engelli(u) ? uye.engelYazi(u) : '', uyari: u.uyari ? 1 : undefined, foto: (foto.uyenin(u.id) || {}).anahtar, fotoBekliyor: (foto.uyenin(u.id) || {}).durum === 'bekliyor' || undefined, bekleyen: u.yonetici && !uye.engelli(u) ? S.bekleyen.get().n + takilanSayi() + sohbet.bildirilenSayi() : undefined }, hatiralar: S.uyeninkiler.all(u.id).map((x) => x.id) } : { uye: null }); }
    if (is === 'POST /uye/kod') return bitir(200, await uye.kodIste(await govde(q), kim));
    if (is === 'POST /uye/gir') return bitir(200, ...uye.gir(await govde(q), kim));
    if (is === 'POST /uye/foto') { const u = uye.yazabilen(q), n = foto.yukle(await govde(q, false, 90000), u); if (n.bekliyor) haberVer(); return bitir(200, n); }
    if (is === 'POST /uye/foto-sil') { const u = uye.kim(q); if (u) foto.sil(u.id); return bitir(200, { tamam: true }); }
    if (is === 'GET /foto') {
      const f = foto.al(String(u.searchParams.get('k') || '').slice(0, 60));
      if (!f) throw new Hata(404, 'Bulunamadı.');
      r.writeHead(200, { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'", 'Cross-Origin-Resource-Policy': 'same-origin', 'Cache-Control': f.durum === 'onayli' ? 'public, max-age=3600' : 'private, no-store' });
      return r.end(Buffer.from(f.veri));
    }
    if (is === 'POST /uye/uyari') { const u = uye.kim(q); if (u) uye.uyar(u, false); return bitir(200, { tamam: true }); }
    if (is === 'POST /uye/cik') return bitir(200, { tamam: true }, uye.cik(q));
    if (is === 'POST /uye/sil') {
      const u = uye.kim(q);
      if (!u) throw new Hata(401, 'Önce giriş yapın.');
      S.uyeyiSil.run(u.id); sohbet.uyeyiTemizle(u.id); foto.sil(u.id); uye.sil(u);
      return bitir(200, { tamam: true }, uye.cik(q));
    }
    if (is === 'GET /sohbet') return bitir(200, sohbet.son(u.searchParams.get('once'), uye.kim(q)));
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
      return bitir(200, SAYFA.replaceAll('NONCE', n), { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': `default-src 'none'; connect-src 'self'; img-src 'self'; script-src 'nonce-${n}'; style-src 'nonce-${n}'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` });
    }
    if (p.startsWith('/yonetim/')) {
      const y = yetki(q, kim, p);
      return bitir(200, yonet(q.method + ' ' + p.slice(8), q.method === 'POST' ? await govde(q, false, p === '/yonetim/yasak' ? 1048576 : 8192) : {}, u, y));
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
