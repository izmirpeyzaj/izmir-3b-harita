// Bülten kaydı: adres, gelen e-postadaki bağlantıyla onaylanana dek listeye girmez.
// Onaylananlar burada yalnız bekler; araclar/bulten-uyeler.py onları listmonk'a aktarınca silinir.
'use strict';
const { yolla, hazir } = require('./posta');
const POSTA = /^[a-z0-9._%+-]{1,64}@(?:[a-z0-9-]{1,63}\.)+[a-z]{2,24}$/, SURE = 2 * 86400000;

module.exports = ({ vt, Hata, ozet, sayi, say, kok, rastgele }) => {
  vt.exec(`CREATE TABLE IF NOT EXISTS bulten (posta TEXT PRIMARY KEY, anahtar TEXT NOT NULL, zaman INTEGER NOT NULL, onay INTEGER);
    CREATE UNIQUE INDEX IF NOT EXISTS bulten_anahtar ON bulten (anahtar);`);
  const S = {
    ekle: vt.prepare('INSERT INTO bulten (posta, anahtar, zaman) VALUES (?, ?, ?) ON CONFLICT (posta) DO UPDATE SET anahtar = excluded.anahtar, zaman = excluded.zaman WHERE onay IS NULL'),
    onayli: vt.prepare('SELECT 1 FROM bulten WHERE posta = ? AND onay IS NOT NULL'),
    bul: vt.prepare('SELECT posta, zaman, onay FROM bulten WHERE anahtar = ?'),
    onayla: vt.prepare('UPDATE bulten SET onay = ? WHERE anahtar = ? AND onay IS NULL'),
    liste: vt.prepare('SELECT posta, zaman, onay FROM bulten WHERE onay IS NOT NULL ORDER BY onay LIMIT 500'),
    sil: vt.prepare('DELETE FROM bulten WHERE posta = ? AND onay IS NOT NULL'),
    temizle: vt.prepare('DELETE FROM bulten WHERE onay IS NULL AND zaman < ?')
  };
  const temizle = () => S.temizle.run(Date.now() - SURE);
  const kisa = (s) => ozet(s).toString('hex');

  async function kaydol(b, kim) {
    if (b.tuzak) return { tamam: true };
    if (b.onay !== true) throw new Hata(400, 'Size yazabilmemiz için onay kutusunu işaretlemeniz gerekiyor.');
    const posta = String(b.posta || '').trim().toLowerCase();
    if (posta.length > 254 || !POSTA.test(posta)) throw new Hata(400, 'Bu adres eksik görünüyor. Bir harf kaçmış olabilir mi?');
    if (!hazir()) throw new Hata(503, 'Bülten kaydı şu an kapalı.');
    if (sayi('b' + kim) >= 5) throw new Hata(429, 'Bugünlük bu kadar. Yarın yeniden deneyin.');
    if (sayi('bulten') >= 1000) throw new Hata(503, 'Bugün çok kayıt geldi. Yarın yeniden deneyin.');
    say('b' + kim, 86400000);
    // Yanıt her durumda aynıdır; bir adresin listede olup olmadığı buradan anlaşılamaz. Aynı adrese günde en çok üç ileti gider.
    const p = 'p' + kisa(posta);
    if (sayi(p) >= 3 || S.onayli.get(posta)) return { tamam: true };
    say(p, 86400000); say('bulten', 86400000);
    const k = rastgele(), bag = `${kok}/bulten/onay?k=${k}`;
    S.ekle.run(posta, kisa(k), Date.now());
    const son = "Bu isteği siz yapmadıysanız hiçbir şey yapmanız gerekmez; onaylanmayan adres iki gün içinde silinir.";
    try {
      await yolla(posta, 'Bülten kaydınızı onaylayın',
        `Merhaba,\n\nİzmir'de Bu Hafta bültenine kaydolmak için bu adres yazıldı. Onaylamak için bağlantıyı açın:\n\n${bag}\n\nOnayladıktan sonra haftanın İzmir etkinlikleri e-postanıza gelir. İstediğiniz an çıkabilirsiniz.\n\n${son}\n\nİzmir 3B Şehir Haritası\nhttps://izmir.cloud\n`,
        `<!DOCTYPE html><html lang="tr"><body style="margin:0;background:#f7f2e6;font-family:Segoe UI,Arial,sans-serif;color:#14263f"><div style="max-width:520px;margin:0 auto;padding:32px 20px"><h1 style="margin:0 0 16px;font:700 26px Georgia,serif">İzmir'de Bu Hafta</h1><p style="font-size:16px;line-height:1.55">Merhaba, bültenimize kaydolmak için bu adres yazıldı. Siz yazdıysanız aşağıdan onaylayın; haftanın İzmir etkinlikleri e-postanıza gelsin.</p><p style="margin:24px 0"><a href="${bag}" style="display:inline-block;padding:14px 22px;background:#a8412a;color:#fff;text-decoration:none;border-radius:4px;font-size:16px;font-weight:600">Kaydımı onayla</a></p><p style="font-size:14px;line-height:1.5;color:#555f6c">Düğme çalışmazsa: <a href="${bag}" style="color:#a8412a;word-break:break-all">${bag}</a></p><p style="font-size:14px;line-height:1.5;color:#555f6c">${son}</p><p style="font-size:14px;color:#555f6c"><a href="https://izmir.cloud" style="color:#a8412a">izmir.cloud</a></p></div></body></html>`);
    } catch (e) {
      console.error('Onay e-postası gitmedi:', e.message);
      throw new Hata(503, 'Onay e-postası şu an gönderilemedi. Biraz sonra yeniden deneyin.');
    }
    return { tamam: true };
  }

  // Üye olurken adresini kodla doğrulamış kişi; ayrıca onay e-postası gerekmez
  function dogrudan(posta) { S.ekle.run(posta, kisa(rastgele()), Date.now()); vt.prepare('UPDATE bulten SET onay = ? WHERE posta = ? AND onay IS NULL').run(Date.now(), posta); }

  const sayfa = (baslik, metin, ic = '') => `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${baslik} · İzmir'de Bu Hafta</title><style nonce="NONCE">body{margin:0;background:#f7f2e6;color:#14263f;font:17px/1.55 Segoe UI,system-ui,sans-serif}main{max-width:520px;margin:0 auto;padding:48px 20px}h1{font:700 30px/1.2 Georgia,serif;margin:0 0 12px}button,.d{display:inline-block;min-height:48px;box-sizing:border-box;padding:12px 22px;border:0;border-radius:4px;background:#a8412a;color:#fff;font:600 17px/24px Segoe UI,system-ui,sans-serif;text-decoration:none;cursor:pointer}a:focus-visible,button:focus-visible{outline:3px solid #14263f;outline-offset:2px}</style></head><body><main><h1>${baslik}</h1><p>${metin}</p>${ic}</main></body></html>`;
  const donus = '<p><a class="d" href="https://izmir.cloud/">Haritaya dön</a></p>';
  // Posta tarayıcıları bağlantıları kendiliğinden açar; bu yüzden GET onaylamaz, düğme ister.
  const gecerli = (k) => { const v = /^[\w-]{20,60}$/.test(k) && S.bul.get(kisa(k)); return v && (v.onay || v.zaman > Date.now() - SURE) ? v : null; };
  const eski = () => [410, sayfa('Bu bağlantının süresi dolmuş', 'Onaylı bir kaydınız varsa bir şey yapmanız gerekmez. Yoksa haritadaki bülten formundan yeniden kaydolabilirsiniz.', donus)];
  const onaySor = (k) => gecerli(k) ? [200, sayfa('Son bir dokunuş', "Haftalık İzmir etkinlik bültenine kaydınızı onaylıyor musunuz?", `<form method="post"><input type="hidden" name="k" value="${k}"><button>Evet, kaydımı onayla</button></form>`)] : eski();
  function onayla(k) {
    if (!gecerli(k)) return eski();
    S.onayla.run(Date.now(), kisa(k));
    return [200, sayfa('Aramıza hoş geldiniz', 'Kaydınız tamam. Sıradaki bülten çıkınca e-postanızda olacak; çayınızı hazır tutun.', donus)];
  }
  return { kaydol, dogrudan, onaySor, onayla, temizle, liste: () => S.liste.all(), aktarildi: (l) => l.reduce((n, p) => n + S.sil.run(String(p)).changes, 0) };
};
