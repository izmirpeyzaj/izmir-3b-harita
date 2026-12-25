// "İzmir'e soruyoruz": iki seçenekli, üyelik istemeyen soru. Yalnız toplam sayı saklanır; kimin ne seçtiği hiçbir yerde tutulmaz.
'use strict';
const SORULAR = require('./sorular'), SURE = 3, GUN = 86400000, ILK = Math.floor(20812 / SURE); // ILK: ilk sorunun dönemi (25 Aralık 2026)

module.exports = ({ vt, Hata, sayi, say, acik }) => {
  vt.exec('CREATE TABLE IF NOT EXISTS yoklama (donem INTEGER NOT NULL, sik INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (donem, sik)) WITHOUT ROWID');
  const al = vt.prepare('SELECT sik, n FROM yoklama WHERE donem = ?'), ekle = vt.prepare('INSERT INTO yoklama VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1'), sil = vt.prepare('DELETE FROM yoklama WHERE donem = ?');
  const simdi = () => Math.floor(Math.floor((Date.now() + 10800000) / GUN) / SURE); // Türkiye günü
  const oylar = (d) => { const n = [0, 0]; al.all(d).forEach((x) => { if (x.sik in n) n[x.sik] = x.n; }); return n; };
  const soru = (d) => SORULAR[(((d - ILK) % SORULAR.length) + SORULAR.length) % SORULAR.length];
  function durum() {
    const d = simdi(), o = d > ILK && { ...soru(d - 1), n: oylar(d - 1) };
    return { acik: acik(), donem: d, biter: (d + 1) * SURE * GUN - 10800000, ...soru(d), n: oylar(d), onceki: o && o.n[0] + o.n[1] >= 5 ? o : null };
  }
  function oy(b, kim) {
    if (!acik()) throw new Hata(403, 'Soru şu an kapalı.');
    if (!Number.isInteger(b.sik) || b.sik < 0 || b.sik > 1) throw new Hata(400, 'İstek anlaşılmadı.');
    if (b.donem !== simdi()) throw new Hata(409, 'Soru az önce değişti. Yenisi burada.');
    const a = 'o' + b.donem + kim; // sınır sorunun üç günü boyunca geçerli
    if (sayi(a) >= 20) throw new Hata(429, 'Bu bağlantıdan çok oy geldi. Sonucu yine görebilirsiniz.');
    say(a, SURE * GUN);
    ekle.run(b.donem, b.sik);
    return { tamam: true, n: oylar(b.donem) };
  }
  return { durum, oy, sifirla: () => { sil.run(simdi()); } };
};
