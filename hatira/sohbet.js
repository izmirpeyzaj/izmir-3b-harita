// Sohbet: herkes okur, üyeler yazar. Yeni iletiler Server-Sent Events ile akar; 30 günden eski iletiler silinir.
'use strict';
const GUN = 86400000, EN_COK = 300, BILDIRIM_SINIRI = 3;

module.exports = ({ vt, Hata, sayi, say, temiz, suz, ILETI, uye }) => {
  vt.exec(`CREATE TABLE IF NOT EXISTS mesaj (id INTEGER PRIMARY KEY AUTOINCREMENT, uye INTEGER NOT NULL, metin TEXT NOT NULL, yer TEXT NOT NULL, zaman INTEGER NOT NULL, durum TEXT NOT NULL DEFAULT 'acik');
    CREATE INDEX IF NOT EXISTS mesaj_uye ON mesaj (uye);
    CREATE TABLE IF NOT EXISTS sikayet (mesaj INTEGER NOT NULL, uye INTEGER NOT NULL, PRIMARY KEY (mesaj, uye));
    CREATE TABLE IF NOT EXISTS ayar (ad TEXT PRIMARY KEY, deger TEXT NOT NULL);`);
  const SEC = 'SELECT m.id, m.uye, m.metin, m.yer, m.zaman, m.durum, u.ad, u.yonetici FROM mesaj m JOIN uye u ON u.id = m.uye ';
  const S = {
    ekle: vt.prepare('INSERT INTO mesaj (uye, metin, yer, zaman) VALUES (?, ?, ?, ?)'), bul: vt.prepare(SEC + 'WHERE m.id = ?'),
    son: vt.prepare(SEC + "WHERE m.durum = 'acik' ORDER BY m.id DESC LIMIT 60"), hepsi: vt.prepare(SEC + 'ORDER BY m.id DESC LIMIT 200'),
    onceki: vt.prepare('SELECT metin, zaman FROM mesaj WHERE uye = ? ORDER BY id DESC LIMIT 1'),
    durum: vt.prepare('UPDATE mesaj SET durum = ? WHERE id = ?'), sil: vt.prepare('DELETE FROM mesaj WHERE id = ?'),
    uyeninkiler: vt.prepare('SELECT id FROM mesaj WHERE uye = ?'), uyeyiSil: vt.prepare('DELETE FROM mesaj WHERE uye = ?'),
    eski: vt.prepare('DELETE FROM mesaj WHERE zaman < ?'), sikayetTemizle: vt.prepare('DELETE FROM sikayet WHERE mesaj NOT IN (SELECT id FROM mesaj)'),
    bildir: vt.prepare('INSERT OR IGNORE INTO sikayet VALUES (?, ?)'), bildirim: vt.prepare('SELECT count(*) AS n FROM sikayet WHERE mesaj = ?'), bildirimSil: vt.prepare('DELETE FROM sikayet WHERE mesaj = ?'),
    bildirilen: vt.prepare(SEC.replace(' FROM', ', count(*) AS n FROM') + 'JOIN sikayet s ON s.mesaj = m.id GROUP BY m.id ORDER BY m.id DESC LIMIT 200'), bildirilenSayi: vt.prepare('SELECT count(DISTINCT mesaj) AS n FROM sikayet'),
    ayar: vt.prepare('SELECT deger FROM ayar WHERE ad = ?'), ayarla: vt.prepare('INSERT OR REPLACE INTO ayar VALUES (?, ?)')
  };
  const acik = () => (S.ayar.get('sohbet') || { deger: '1' }).deger === '1';
  const disari = (m) => ({ id: m.id, ad: m.ad, y: m.yonetici ? 1 : undefined, metin: m.metin, yer: m.yer || undefined, zaman: m.zaman });

  // ---------- Akış ----------
  const hatlar = new Map(); // yanıt → kim
  const yay = (o) => { const s = `data: ${JSON.stringify(o)}\n\n`; hatlar.forEach((_, r) => r.write(s)); };
  let sonKisi = -1;
  setInterval(() => { hatlar.forEach((_, r) => { if (r.writableLength > 262144) r.destroy(); else r.write(': \n\n'); }); }, 25000).unref();
  setInterval(() => { if (hatlar.size !== sonKisi) { sonKisi = hatlar.size; yay({ t: 'kisi', n: sonKisi }); } }, 5000).unref();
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
    if (metin.length > EN_COK) throw new Hata(400, 'En çok 300 harf yazılabilir.');
    if (yer && !YER.test(yer)) throw new Hata(400, 'Yer anlaşılmadı.');
    if ((son && t - son.zaman < 2000) || sayi('m' + u.id) >= 12) throw new Hata(429, 'Biraz yavaş, çay soğumasın. Birazdan yeniden yazın.');
    const kotu = suz(metin);
    if (kotu) {
      say('c' + u.id, 3600000);
      if (sayi('c' + u.id) >= 3 && !u.yonetici) { uye.engelle(u, 'saat', 'Otomatik: bir saatte üç kez ' + { kufur: 'küfür', reklam: 'reklam', yasak: 'yasaklı söz' }[kotu]); throw new Hata(403, 'Üst üste uygunsuz ileti yazdığınız için sohbete bir saat ara verildi.'); }
      throw new Hata(400, ILETI[kotu]);
    }
    if (son && son.metin === metin && t - son.zaman < 60000) throw new Hata(409, 'Bunu az önce yazdınız.');
    say('m' + u.id, 60000);
    const m = disari(S.bul.get(S.ekle.run(u.id, metin, yer, t).lastInsertRowid));
    yay({ t: 'mesaj', m });
    return { tamam: true, m };
  }
  function bildir(b, u) {
    const m = S.bul.get(Number(b.id) || 0);
    if (!m) throw new Hata(404, 'Bu ileti silinmiş.');
    if (m.uye === u.id) throw new Hata(400, 'Kendi iletinizi bildiremezsiniz.');
    if (sayi('s' + u.id) >= 20) throw new Hata(429, 'Bugünlük bu kadar bildirim yeter. Teşekkürler.');
    say('s' + u.id, GUN);
    S.bildir.run(m.id, u.id);
    if (m.durum === 'acik' && !m.yonetici && S.bildirim.get(m.id).n >= BILDIRIM_SINIRI) { S.durum.run('gizli', m.id); yay({ t: 'sil', id: [m.id] }); }
    return { tamam: true };
  }
  return {
    akis, yaz, bildir, acik, kaldir,
    son: () => ({ acik: acik(), kisi: hatlar.size, liste: S.son.all().reverse().map(disari) }),
    kendiSil: (b, u) => { const m = S.bul.get(Number(b.id) || 0); if (!m || m.uye !== u.id) return { tamam: false }; kaldir(m.id); return { tamam: true }; },
    bul: (id) => S.bul.get(Number(id) || 0),
    geri: (id) => { const m = S.bul.get(Number(id) || 0); if (!m) return; S.bildirimSil.run(m.id); if (m.durum !== 'acik') { S.durum.run('acik', m.id); yay({ t: 'mesaj', m: disari(m) }); } },
    uyeyiTemizle: (id) => { const l = S.uyeninkiler.all(id).map((x) => x.id); S.uyeyiSil.run(id); S.sikayetTemizle.run(); if (l.length) yay({ t: 'sil', id: l }); },
    ayarla: (v) => { S.ayarla.run('sohbet', v ? '1' : '0'); yay({ t: 'durum', acik: acik() }); },
    liste: (bildirilen) => (bildirilen ? S.bildirilen : S.hepsi).all(), bildirilenSayi: () => S.bildirilenSayi.get().n,
    temizle: () => { S.eski.run(Date.now() - 30 * GUN); S.sikayetTemizle.run(); }
  };
};
