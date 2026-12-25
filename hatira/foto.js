// Profil fotoğrafı: üyenin tarayıcısı kareye kırpıp küçültür, sunucu yalnız küçük bir JPEG kabul eder ve içindeki ek bilgileri (konum, cihaz) atar.
// Yönetici onaylamadan başkası göremez; adresi tahmin edilemeyen bir anahtardır.
'use strict';
const EN_COK = 60000, KENAR = 400;

// Geçerli ve küçükse ek bilgileri atılmış JPEG'i, değilse null döner
function jpegTemiz(b) {
  if (b.length < 100 || b.length > EN_COK || b.readUInt16BE(0) !== 0xffd8 || b.readUInt16BE(b.length - 2) !== 0xffd9) return null;
  const p = [b.subarray(0, 2)];
  let i = 2, olcu = false;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const t = b[i + 1], boy = b.readUInt16BE(i + 2), son = i + 2 + boy;
    if (boy < 2 || son > b.length) return null;
    if (t === 0xda) { if (!olcu) return null; p.push(b.subarray(i)); return Buffer.concat(p); }
    if (t >= 0xc0 && t <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(t)) {
      if (boy < 8 || olcu) return null;
      const y = b.readUInt16BE(i + 5), g = b.readUInt16BE(i + 7);
      if (!y || !g || y > KENAR || g > KENAR) return null;
      olcu = true;
    }
    if (!((t >= 0xe1 && t <= 0xef) || t === 0xfe)) p.push(b.subarray(i, son));
    i = son;
  }
  return null;
}

module.exports = ({ vt, Hata, sayi, say, rastgele }) => {
  vt.exec("CREATE TABLE IF NOT EXISTS foto (uye INTEGER PRIMARY KEY, veri BLOB NOT NULL, anahtar TEXT NOT NULL UNIQUE, durum TEXT NOT NULL DEFAULT 'bekliyor', zaman INTEGER NOT NULL)");
  const S = {
    koy: vt.prepare('INSERT OR REPLACE INTO foto (uye, veri, anahtar, durum, zaman) VALUES (?, ?, ?, ?, ?)'), al: vt.prepare('SELECT veri, durum FROM foto WHERE anahtar = ?'),
    uyenin: vt.prepare('SELECT anahtar, durum FROM foto WHERE uye = ?'), sil: vt.prepare('DELETE FROM foto WHERE uye = ?'),
    onayla: vt.prepare("UPDATE foto SET durum = 'onayli' WHERE uye = ? AND anahtar = ? AND durum = 'bekliyor'"), reddet: vt.prepare("DELETE FROM foto WHERE uye = ? AND anahtar = ? AND durum = 'bekliyor'")
  };
  return {
    // Yöneticinin kendi fotoğrafı onay beklemez
    yukle(b, u) {
      if (b.onay !== true) throw new Hata(400, 'Yüklemek için onay kutusunu işaretleyin.');
      if (sayi('f' + u.id) >= 5) throw new Hata(429, 'Bugünlük bu kadar. Yarın yine bekleriz.');
      const veri = jpegTemiz(Buffer.from(String(b.foto || ''), 'base64'));
      if (!veri) throw new Hata(400, 'Bu dosya açılamadı. JPG ya da PNG seçin.');
      say('f' + u.id, 86400000);
      const durum = u.yonetici ? 'onayli' : 'bekliyor', anahtar = rastgele();
      S.koy.run(u.id, veri, anahtar, durum, Date.now());
      return { tamam: true, foto: anahtar, bekliyor: durum === 'bekliyor' };
    },
    al: (k) => S.al.get(k), uyenin: (id) => S.uyenin.get(id), sil: (id) => S.sil.run(id),
    karar: (id, k, onay) => (onay ? S.onayla : S.reddet).run(Number(id) || 0, String(k)).changes > 0
  };
};
