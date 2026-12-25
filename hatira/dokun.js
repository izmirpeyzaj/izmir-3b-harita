// "İçime dokundu": üyelik istemeyen tek işaret. Her işaretin rastgele bir anahtarı olur; anahtar yalnız basanın tarayıcısında, özeti burada durur.
// Kimin bastığı tutulmaz; anahtar yalnız geri almaya yarar.
'use strict';
const { createHash, randomBytes } = require('node:crypto'), GUN = 86400000;

module.exports = ({ vt, Hata, sayi, say }) => {
  vt.exec(`CREATE TABLE IF NOT EXISTS dokunan (hatira TEXT NOT NULL, anahtar TEXT NOT NULL, PRIMARY KEY (hatira, anahtar)) WITHOUT ROWID;
    CREATE TRIGGER IF NOT EXISTS dokunan_sil AFTER DELETE ON hatira BEGIN DELETE FROM dokunan WHERE hatira = old.id; END`);
  const var_ = vt.prepare("SELECT 1 FROM hatira WHERE id = ? AND durum = 'onayli' AND ornek = 0"), n = vt.prepare('SELECT count(*) AS n FROM dokunan WHERE hatira = ?');
  const ekle = vt.prepare('INSERT INTO dokunan VALUES (?, ?)'), sil = vt.prepare('DELETE FROM dokunan WHERE hatira = ? AND anahtar = ?');
  const ozet = (s) => createHash('sha256').update(s).digest('base64url');
  return (b, kim) => {
    const id = String(b.id || '').slice(0, 60);
    if (b.geri !== undefined) { sil.run(id, ozet(String(b.geri))); return { n: n.get(id).n }; }
    if (!var_.get(id)) throw new Hata(404, 'Bu hatıra artık defterde yok.'); // örnek anılar da işaret almaz
    // Aynı evden ya da kafeden birkaç kişi basabilsin, sayı şişirilemesin
    const bu = 'd' + id + kim, gun = 'dg' + kim;
    if (sayi(bu) >= 20 || sayi(gun) >= 200) throw new Hata(429, 'Bu bağlantıdan bugün çok işaret geldi. Yarın yine bekleriz.');
    say(bu, GUN); say(gun, GUN);
    const anahtar = randomBytes(12).toString('base64url');
    ekle.run(id, ozet(anahtar));
    return { n: n.get(id).n, anahtar };
  };
};
