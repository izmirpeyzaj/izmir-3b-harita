// Üyelik: şifre yoktur, e-postaya gelen altı haneli kodla girilir. Oturum HttpOnly çerezde, veritabanında yalnız özeti durur.
'use strict';
const { randomInt } = require('crypto');
const { yolla, hazir } = require('./posta');
const POSTA = /^[a-z0-9._%+-]{1,64}@(?:[a-z0-9-]{1,63}\.)+[a-z]{2,24}$/, GUN = 86400000, OTURUM = 90 * GUN, KOD_SURE = 10 * 60000, CEREZ = 'izmir_uye';
const AYRILMIS = /^(admin|yonetici|yonetim|moderator|mod|destek|izmir|izmirharitasi|izmircloud|izmirpeyzaj|ataturk|mustafakemal\w*|sistem|belediye\w*|izmirbuyuksehir\w*|valilik|polis|isimsizbirizmirli)$/;
const SURELER = { saat: 3600000, gun: GUN, hafta: 7 * GUN, surekli: 0 };

module.exports = ({ vt, Hata, ozet, sayi, say, rastgele, temiz, suz, bulten, sayfali }) => {
  vt.exec(`CREATE TABLE IF NOT EXISTS uye (id INTEGER PRIMARY KEY AUTOINCREMENT, posta TEXT NOT NULL UNIQUE, ad TEXT NOT NULL, adk TEXT NOT NULL UNIQUE,
      zaman INTEGER NOT NULL, engel INTEGER NOT NULL DEFAULT 0, neden TEXT NOT NULL DEFAULT '', yonetici INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS oturum (anahtar TEXT PRIMARY KEY, uye INTEGER NOT NULL, bitis INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS engelli (posta TEXT PRIMARY KEY, engel INTEGER NOT NULL, neden TEXT NOT NULL);`);
  // uyari = 1: yönetici uyardı, üye henüz görmedi
  if (!vt.prepare('PRAGMA table_info(uye)').all().some((k) => k.name === 'uyari')) vt.exec('ALTER TABLE uye ADD COLUMN uyari INTEGER NOT NULL DEFAULT 0');
  const S = {
    uyari: vt.prepare('UPDATE uye SET uyari = ? WHERE id = ?'), sahipPosta: vt.prepare('SELECT posta FROM uye WHERE yonetici = 2'),
    posta: vt.prepare('SELECT * FROM uye WHERE posta = ?'), id: vt.prepare('SELECT * FROM uye WHERE id = ?'), ad: vt.prepare('SELECT 1 FROM uye WHERE adk = ?'),
    ekle: vt.prepare('INSERT INTO uye (posta, ad, adk, zaman, engel, neden) VALUES (?, ?, ?, ?, ?, ?)'), sil: vt.prepare('DELETE FROM uye WHERE id = ?'),
    engel: vt.prepare('UPDATE uye SET engel = ?, neden = ? WHERE id = ?'), yonetici: vt.prepare('UPDATE uye SET yonetici = ? WHERE id = ?'),
    oturumAc: vt.prepare('INSERT INTO oturum VALUES (?, ?, ?)'), oturum: vt.prepare('SELECT u.* FROM oturum o JOIN uye u ON u.id = o.uye WHERE o.anahtar = ? AND o.bitis > ?'),
    oturumKapat: vt.prepare('DELETE FROM oturum WHERE anahtar = ?'), hepsiniKapat: vt.prepare('DELETE FROM oturum WHERE uye = ?'), oturumTemizle: vt.prepare('DELETE FROM oturum WHERE bitis < ?'),
    eskiEngel: vt.prepare('SELECT engel, neden FROM engelli WHERE posta = ?'), engelSakla: vt.prepare('INSERT OR REPLACE INTO engelli VALUES (?, ?, ?)'), engelBirak: vt.prepare('DELETE FROM engelli WHERE posta = ? OR (engel > 0 AND engel < ?)'),
    // posta: tam adres (herkes) · parca: adresin parçası (yalnız site sahibi)
    liste: sayfali('*', "FROM uye WHERE (:hepsi = 1 OR instr(adk, :ad) OR posta = :posta OR (:parca <> '' AND instr(posta, :parca))) AND (:engelli = 0 OR engel < 0 OR engel > :t)", 'id DESC', 30),
    sahip: vt.prepare('SELECT 1 FROM uye WHERE yonetici = 2'), sahipSil: vt.prepare('UPDATE uye SET yonetici = 1 WHERE yonetici = 2'),
    sayi: vt.prepare('SELECT count(*) AS n, coalesce(sum(engel < 0 OR engel > ?), 0) AS e FROM uye')
  };
  const kisa = (s) => ozet(s).toString('hex'), kodlar = new Map(); // kodlar yalnız bellekte: adres -> { bit, top, ag: bağlantı -> { ozet, bit, deneme } }
  const temizle = () => { S.oturumTemizle.run(Date.now()); S.engelBirak.run('', Date.now()); kodlar.forEach((v, k) => { if (v.bit < Date.now()) kodlar.delete(k); }); };
  const cerez = (v, sure) => `${CEREZ}=${v}; Path=/hatira-api; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.round(sure / 1000)}`;
  const anahtar = (q) => (new RegExp('(?:^|; )' + CEREZ + '=([\\w-]{20,60})').exec(q.headers.cookie || '') || [])[1];
  const engelli = (u) => u.engel < 0 || u.engel > Date.now();
  // engel: -1 süresiz, 0 yok, yoksa bitiş zamanı
  const engelYazi = (u) => u.engel < 0 ? 'Yazmanız yönetici tarafından süresiz durduruldu.' : 'Yazmanız ' + new Intl.DateTimeFormat('tr', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(u.engel)) + ' tarihine kadar durduruldu.';
  const adAnahtari = (s) => s.normalize('NFKD').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/[^a-z0-9]/g, '');

  function postaOku(b) {
    const p = String(b.posta || '').trim().toLowerCase();
    if (p.length > 254 || !POSTA.test(p)) throw new Hata(400, 'Bu adres eksik görünüyor. Bir harf kaçmış olabilir mi?');
    return p;
  }
  async function kodIste(b, kim) {
    if (b.tuzak) return { tamam: true };
    const posta = postaOku(b), p = 'k' + kisa(posta);
    if (!hazir()) throw new Hata(503, 'Üyelik şu an kapalı.');
    // Sınır bağlantı başınadır: adresi bilen başkası, sahibinin kod hakkını tüketip girişini engelleyemesin
    if (sayi('kod' + kim) >= 12 || sayi(p + kim) >= 5 || sayi(p) >= 20) throw new Hata(429, 'Bugün çok sayıda kod istendi. Yarın yeniden deneyin.');
    if (sayi('kodlar') >= 2000) throw new Hata(503, 'Bugün çok kayıt geldi. Yarın yeniden deneyin.');
    say('kod' + kim, GUN); say(p, GUN); say(p + kim, GUN); say('kodlar', GUN);
    const kod = String(randomInt(1000000)).padStart(6, '0'), son = 'Kod 10 dakika geçerlidir. Bu isteği siz yapmadıysanız iletiyi silin ve kodu kimseyle paylaşmayın.';
    const k = kodlar.get(posta), kayit = k && k.bit > Date.now() ? k : { top: 0, ag: new Map() };
    kayit.bit = Date.now() + KOD_SURE;
    kayit.ag.set(kim, { ozet: kisa(posta + kod), bit: kayit.bit, deneme: 0 });
    kodlar.set(posta, kayit);
    try {
      await yolla(posta, 'Giriş kodunuz: ' + kod, `Merhaba,\n\nizmir.cloud giriş kodunuz: ${kod}\n\n${son}\n\nİzmir 3B Şehir Haritası\nhttps://izmir.cloud\n`,
        `<!DOCTYPE html><html lang="tr"><body style="margin:0;background:#f7f2e6;font-family:Segoe UI,Arial,sans-serif;color:#14263f"><div style="max-width:520px;margin:0 auto;padding:32px 20px"><h1 style="margin:0 0 16px;font:700 26px Georgia,serif">Giriş kodunuz</h1><p style="margin:0 0 20px;font:700 36px/1.2 Consolas,monospace;letter-spacing:6px">${kod}</p><p style="font-size:15px;line-height:1.55;color:#555f6c">${son}</p><p style="font-size:14px"><a href="https://izmir.cloud" style="color:#a8412a">izmir.cloud</a></p></div></body></html>`);
    } catch (e) { console.error('Kod e-postası gitmedi:', e.message); throw new Hata(503, 'E-posta şu an gönderilemedi. Biraz sonra yeniden deneyin.'); }
    return { tamam: true };
  }
  // Kod başka bağlantıdan da geçer (telefon kablosuzdan mobile düşebilir); yanlışlar bağlantı başına 5, adres başına toplam 60 ile sınırlıdır
  function gir(b, kim) {
    const posta = postaOku(b), kayit = kodlar.get(posta), simdi = Date.now();
    const gecerli = kayit ? [...kayit.ag.values()].filter((x) => x.ozet && x.bit > simdi) : [];
    if (kayit && !kayit.ag.has(kim)) kayit.ag.set(kim, { ozet: '', bit: 0, deneme: 0 });
    const k = kayit && kayit.ag.get(kim);
    if (!gecerli.length || k.deneme >= 5 || kayit.top >= 60) throw new Hata(410, 'Bu kodun süresi dolmuş. Yeni kod isteyin.');
    const girilen = kisa(posta + String(b.kod || '').replace(/\s/g, ''));
    if (!gecerli.some((x) => x.ozet === girilen)) { k.deneme++; kayit.top++; throw new Hata(400, k.deneme >= 5 ? 'Kod beş kez yanlış girildi. Yeni kod isteyin.' : 'Kod tutmadı. E-postadaki altı haneyi yeniden yazın.'); }
    let u = S.posta.get(posta);
    if (!u) {
      if (b.ad === undefined) return [{ yeni: true }];
      const ad = temiz(b.ad), adk = adAnahtari(ad);
      if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{1,18}[\p{L}\p{N}.]$/u.test(ad) || adk.length < 3) throw new Hata(400, 'Ad 3 ile 20 harf arasında olmalı.');
      if (AYRILMIS.test(adk) || suz(ad)) throw new Hata(400, 'Bu ad kullanılamaz. Başka bir ad deneyin.');
      if (S.ad.get(adk)) throw new Hata(409, 'Bu ad alınmış. Başka bir ad deneyin.');
      if (b.onay !== true) throw new Hata(400, 'Üye olmak için iki kutuyu da işaretleyin.');
      const e = S.eskiEngel.get(kisa(posta)) || { engel: 0, neden: '' };
      S.ekle.run(posta, ad, adk, Date.now(), e.engel, e.neden);
      if (b.bulten === true) bulten.dogrudan(posta);
      u = S.posta.get(posta);
    }
    kodlar.delete(posta);
    const o = rastgele();
    S.oturumAc.run(kisa(o), u.id, Date.now() + OTURUM);
    return [{ tamam: true }, { 'Set-Cookie': cerez(o, OTURUM) }];
  }
  const kim = (q) => { const o = anahtar(q); return o ? S.oturum.get(kisa(o), Date.now()) || null : null; };
  function yazabilen(q) {
    const u = kim(q);
    if (!u) throw new Hata(401, 'Yazmak için önce üye olun ya da giriş yapın.');
    if (engelli(u)) throw new Hata(403, engelYazi(u));
    return u;
  }
  function sil(u) { // hesap silinse de engel, geri çevrilemeyen adres özetiyle sürer
    if (engelli(u)) S.engelSakla.run(kisa(u.posta), u.engel, u.neden);
    S.hepsiniKapat.run(u.id); S.sil.run(u.id);
  }
  function engelle(u, sure, neden) {
    if (!(sure in SURELER)) throw new Hata(400, 'Süre anlaşılmadı.');
    S.engel.run(SURELER[sure] ? Date.now() + SURELER[sure] : -1, String(neden || '').slice(0, 120), u.id);
  }
  return {
    kodIste, gir, kim, yazabilen, sil, engelle, engelli, engelYazi, temizle, bul: (id) => S.id.get(Number(id) || 0),
    cik: (q) => { const o = anahtar(q); if (o) S.oturumKapat.run(kisa(o)); return { 'Set-Cookie': cerez('', 0) }; },
    engelAc: (u) => { S.engel.run(0, '', u.id); S.engelBirak.run(kisa(u.posta), 0); }, yoneticiYap: (u, v) => S.yonetici.run(v ? 1 : 0, u.id),
    uyar: (u, v) => S.uyari.run(v ? 1 : 0, u.id), sahipPosta: () => (S.sahipPosta.get() || {}).posta,
    // yonetici: 0 üye, 1 yönetici, 2 site sahibi (tek kişi)
    sahipVar: () => !!S.sahip.get(), sahipYap: (u) => { S.sahipSil.run(); S.yonetici.run(2, u.id); },
    liste: (ara, yalnizEngelli, sayfa, sahip) => { const a = adAnahtari(ara), k = ara.toLowerCase(); return S.liste(sayfa, { hepsi: ara ? 0 : 1, ad: a || '-', posta: k, parca: sahip ? k : '', engelli: yalnizEngelli ? 1 : 0, t: Date.now() }); },
    sayi: () => S.sayi.get(Date.now())
  };
};
