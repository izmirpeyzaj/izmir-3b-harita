// Sohbet: herkes okur, üyeler yazar. Yeni iletiler Server-Sent Events ile akar; 30 günden eski iletiler silinir.
'use strict';
const GUN = 86400000, EN_COK = 200, SAYFA = 50, BILDIRIM_SINIRI = 3, BEKLEYEN_SINIRI = 20;

module.exports = ({ vt, Hata, sayi, say, temiz, suz, ILETI, uye, sayfali, haberVer }) => {
  vt.exec(`CREATE TABLE IF NOT EXISTS mesaj (id INTEGER PRIMARY KEY AUTOINCREMENT, uye INTEGER NOT NULL, metin TEXT NOT NULL, yer TEXT NOT NULL, zaman INTEGER NOT NULL, durum TEXT NOT NULL DEFAULT 'acik');
    CREATE INDEX IF NOT EXISTS mesaj_uye ON mesaj (uye);
    CREATE TABLE IF NOT EXISTS sikayet (mesaj INTEGER NOT NULL, uye INTEGER NOT NULL, PRIMARY KEY (mesaj, uye));
    CREATE TABLE IF NOT EXISTS ayar (ad TEXT PRIMARY KEY, deger TEXT NOT NULL);`);
  // gizli = 1: adı ziyaretçilere gönderilmez, yalnız site sahibi panelde görür
  if (!vt.prepare('PRAGMA table_info(mesaj)').all().some((k) => k.name === 'gizli')) vt.exec('ALTER TABLE mesaj ADD COLUMN gizli INTEGER NOT NULL DEFAULT 0');
  // takildi: süzgeçte hangi kurala takıldı. Durumu 'bekliyor' olan ileti yayımlanmaz, yöneticinin kararını bekler
  if (!vt.prepare('PRAGMA table_info(mesaj)').all().some((k) => k.name === 'takildi')) vt.exec("ALTER TABLE mesaj ADD COLUMN takildi TEXT NOT NULL DEFAULT ''");
  const ALAN = 'm.id, m.uye, m.metin, m.yer, m.zaman, m.durum, m.gizli, u.ad, u.yonetici, CASE WHEN m.gizli = 0 THEN (SELECT f.anahtar FROM foto f WHERE f.uye = m.uye AND f.durum = \'onayli\') END AS foto', ARA = "(:ara = '' OR instr(aranir(m.metin), :ara) OR instr(aranir(m.yer), replace(:ara, ' ', '-')) OR ((:sahip = 1 OR m.gizli = 0) AND instr(aranir(u.ad), :ara)))";
  const SEC = 'SELECT ' + ALAN + ' FROM mesaj m JOIN uye u ON u.id = m.uye ';
  const HEPSI = sayfali(ALAN, 'FROM mesaj m JOIN uye u ON u.id = m.uye WHERE ' + ARA, 'm.id DESC', SAYFA);
  const BILDIRILEN = sayfali(ALAN + ', (SELECT count(*) FROM sikayet s WHERE s.mesaj = m.id) AS n', 'FROM mesaj m JOIN uye u ON u.id = m.uye WHERE m.id IN (SELECT mesaj FROM sikayet) AND ' + ARA, 'm.id DESC', SAYFA);
  const S = {
    ekle: vt.prepare('INSERT INTO mesaj (uye, metin, yer, zaman, gizli) VALUES (?, ?, ?, ?, ?)'), beklet: vt.prepare("INSERT INTO mesaj (uye, metin, yer, zaman, gizli, durum, takildi) VALUES (?, ?, ?, ?, ?, 'bekliyor', ?)"),
    bekleyeni: vt.prepare("SELECT count(*) AS n FROM mesaj WHERE uye = ? AND durum = 'bekliyor'"), yayinla: vt.prepare("UPDATE mesaj SET metin = ?, durum = 'acik', takildi = '' WHERE id = ? AND durum = 'bekliyor'"), bul: vt.prepare(SEC + 'WHERE m.id = ?'),
    son: vt.prepare(SEC + "WHERE m.durum = 'acik' AND m.id < ? ORDER BY m.id DESC LIMIT " + (SAYFA + 1)),
    onceki: vt.prepare('SELECT metin, zaman FROM mesaj WHERE uye = ? ORDER BY id DESC LIMIT 1'),
    durum: vt.prepare('UPDATE mesaj SET durum = ? WHERE id = ?'), sil: vt.prepare('DELETE FROM mesaj WHERE id = ?'),
    uyeninkiler: vt.prepare('SELECT id FROM mesaj WHERE uye = ?'), uyeyiSil: vt.prepare('DELETE FROM mesaj WHERE uye = ?'),
    eski: vt.prepare('DELETE FROM mesaj WHERE zaman < ?'), sikayetTemizle: vt.prepare('DELETE FROM sikayet WHERE mesaj NOT IN (SELECT id FROM mesaj)'),
    bildir: vt.prepare('INSERT OR IGNORE INTO sikayet VALUES (?, ?)'), bildirim: vt.prepare('SELECT count(*) AS n FROM sikayet WHERE mesaj = ?'), bildirimSil: vt.prepare('DELETE FROM sikayet WHERE mesaj = ?'),
    bildirilenSayi: vt.prepare('SELECT count(DISTINCT mesaj) AS n FROM sikayet'),
    ayar: vt.prepare('SELECT deger FROM ayar WHERE ad = ?'), ayarla: vt.prepare('INSERT OR REPLACE INTO ayar VALUES (?, ?)')
  };
  const ayarOku = (ad) => (S.ayar.get(ad) || { deger: '1' }).deger === '1', acik = () => ayarOku('sohbet'); // yazılmamış ayar açıktır
  const disari = (m) => ({ id: m.id, ad: m.gizli ? '' : m.ad, y: m.yonetici && !m.gizli ? 1 : undefined, foto: m.foto || undefined, metin: m.metin, yer: m.yer || undefined, zaman: m.zaman });

  // ---------- Akış ----------
  const hatlar = new Map(); // yanıt → kim
  const yay = (o) => { const s = `data: ${JSON.stringify(o)}\n\n`; hatlar.forEach((_, r) => r.write(s)); };
  let sonKisi = -1;
  setInterval(() => { hatlar.forEach((_, r) => { if (r.writableLength > 262144) r.destroy(); else r.write(': \n\n'); }); }, 25000).unref();
  const kisi = () => new Set(hatlar.values()).size; // iki sekme açan bir kişidir
  setInterval(() => { if (kisi() !== sonKisi) { sonKisi = kisi(); yay({ t: 'kisi', n: sonKisi }); } }, 5000).unref();
  function akis(q, r, kim) {
    let n = 0;
    hatlar.forEach((k) => { if (k === kim) n++; });
    if (n >= 10 || hatlar.size >= 1500) throw new Hata(503, 'Sohbet şu an çok kalabalık.');
    r.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', 'X-Content-Type-Options': 'nosniff' });
    r.write('retry: 4000\n\n');
    hatlar.set(r, kim);
    r.on('close', () => hatlar.delete(r)).on('error', () => hatlar.delete(r));
  }

  function kaldir(id) { S.sil.run(id); S.bildirimSil.run(id); yay({ t: 'sil', id: [id] }); }
  const YER = /^[a-z0-9-]{1,60}$/;
  function yaz(b, u) {
    if (!acik()) throw new Hata(403, 'Sohbet şu an kapalı.');
    const metin = temiz(b.metin), yer = String(b.yer || ''), t = Date.now(), son = S.onceki.get(u.id);
    if (!metin) throw new Hata(400, 'Boş ileti gönderilemez.');
    if ([...metin].length > EN_COK) throw new Hata(400, 'En çok 200 harf yazılabilir.');
    if (yer && !YER.test(yer)) throw new Hata(400, 'Yer anlaşılmadı.');
    if ((son && t - son.zaman < 2000) || sayi('m' + u.id) >= 12) throw new Hata(429, 'Biraz yavaş, çay soğumasın. Birazdan yeniden yazın.');
    const kotu = suz(metin);
    if (kotu) {
      if (son && son.metin === metin) throw new Hata(409, 'Bunu az önce yazdınız.');
      say('m' + u.id, 60000); say('c' + u.id, 3600000);
      const yerVar = S.bekleyeni.get(u.id).n < BEKLEYEN_SINIRI;
      if (yerVar) { S.beklet.run(u.id, metin, yer, t, b.gizli === true ? 1 : 0, kotu); haberVer(); }
      if (sayi('c' + u.id) >= 3 && !u.yonetici && ayarOku('sustur')) { uye.engelle(u, 'saat', 'Otomatik: bir saatte üç kez ' + { kufur: 'küfür', reklam: 'reklam', eposta: 'e-posta adresi', web: 'web adresi', telefon: 'telefon numarası', yasak: 'yasaklı söz' }[kotu]); throw new Hata(403, 'Üst üste uygunsuz ileti yazdığınız için sohbete bir saat ara verildi.'); }
      if (!yerVar) throw new Hata(400, ILETI[kotu]);
      return { tamam: true, bekliyor: true, neden: ILETI[kotu], uyari: u.uyari ? 1 : undefined };
    }
    if (son && son.metin === metin && t - son.zaman < 60000) throw new Hata(409, 'Bunu az önce yazdınız.');
    say('m' + u.id, 60000);
    const m = disari(S.bul.get(S.ekle.run(u.id, metin, yer, t, b.gizli === true ? 1 : 0).lastInsertRowid));
    yay({ t: 'mesaj', m });
    return { tamam: true, m: { ...m, b: 1 }, uyari: u.uyari ? 1 : undefined };
  }
  function bildir(b, u) {
    const m = S.bul.get(Number(b.id) || 0);
    if (!m || m.durum === 'bekliyor') throw new Hata(404, 'Bu ileti silinmiş.');
    if (m.uye === u.id) throw new Hata(400, 'Kendi iletinizi bildiremezsiniz.');
    if (sayi('s' + u.id) >= 20) throw new Hata(429, 'Bugünlük bu kadar bildirim yeter. Teşekkürler.');
    say('s' + u.id, GUN);
    S.bildir.run(m.id, u.id);
    if (m.durum === 'acik' && !m.yonetici && S.bildirim.get(m.id).n >= BILDIRIM_SINIRI) { S.durum.run('gizli', m.id); yay({ t: 'sil', id: [m.id] }); }
    return { tamam: true };
  }
  return {
    akis, yaz, bildir, acik, kaldir,
    // Son 50 ileti; "once" verilirse ondan önceki 50. b: isteyenin kendi iletisi (adını gizlese de silebilsin)
    son: (once, u) => {
      const l = S.son.all(Number(once) > 0 ? Number(once) : Number.MAX_SAFE_INTEGER), dahasi = l.length > SAYFA;
      return { acik: acik(), kisi: kisi(), dahasi, liste: l.slice(0, SAYFA).reverse().map((m) => ({ ...disari(m), b: u && m.uye === u.id ? 1 : undefined })) };
    },
    kendiSil: (b, u) => { const m = S.bul.get(Number(b.id) || 0); if (!m || m.uye !== u.id) return { tamam: false }; kaldir(m.id); return { tamam: true }; },
    bul: (id) => S.bul.get(Number(id) || 0),
    // Süzgece takılan ileti, istenirse kelimeleri yıldızlanarak yayımlanır
    yayinla: (id, metin) => { if (!S.yayinla.run(metin, Number(id) || 0).changes) return false; yay({ t: 'mesaj', m: disari(S.bul.get(Number(id))) }); return true; },
    geri: (id) => { const m = S.bul.get(Number(id) || 0); if (!m || m.durum === 'bekliyor') return; S.bildirimSil.run(m.id); if (m.durum !== 'acik') { S.durum.run('acik', m.id); yay({ t: 'mesaj', m: disari(m) }); } },
    uyeyiTemizle: (id) => { const l = S.uyeninkiler.all(id).map((x) => x.id); S.uyeyiSil.run(id); S.sikayetTemizle.run(); if (l.length) yay({ t: 'sil', id: l }); },
    ayarOku, ayarYaz: (ad, v) => { S.ayarla.run(ad, v ? '1' : '0'); },
    ayarla: (v) => { S.ayarla.run('sohbet', v ? '1' : '0'); yay({ t: 'durum', acik: acik() }); },
    liste: (bildirilen, sayfa, deger) => (bildirilen ? BILDIRILEN : HEPSI)(sayfa, deger), bildirilenSayi: () => S.bildirilenSayi.get().n,
    temizle: () => { S.eski.run(Date.now() - 30 * GUN); S.sikayetTemizle.run(); }
  };
};
