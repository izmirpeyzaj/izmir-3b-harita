// Amazon SES'e SMTP ile tek ileti yollar (TLS, 465). Bağımlılığı yoktur.
// Ortam: SES_KULLANICI, SES_PAROLA, SES_SUNUCU, BULTEN_GONDEREN. POSTA_DOSYA verilirse ağa çıkmaz, dosyaya yazar (sınama için).
'use strict';
const tls = require('tls'), fs = require('fs'), { randomBytes } = require('crypto');
const E = process.env, ALAN = 'izmir.cloud', ADRES = E.BULTEN_GONDEREN || 'bulten@' + ALAN;
const b64 = (s) => Buffer.from(s, 'utf8').toString('base64'), satirla = (s) => b64(s).replace(/.{1,76}/g, '$&\r\n');
const baslik = (s) => (s.match(/[\s\S]{1,18}/gu) || []).map((p) => `=?UTF-8?B?${b64(p)}?=`).join('\r\n ');

function ileti(kime, konu, duz, html) {
  const s = 'iz' + randomBytes(12).toString('hex');
  return [`From: ${baslik('İzmir Haritası')} <${ADRES}>`, `To: <${kime}>`, `Subject: ${baslik(konu)}`, `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${randomBytes(16).toString('hex')}@${ALAN}>`, 'Auto-Submitted: auto-generated', 'MIME-Version: 1.0', `Content-Type: multipart/alternative; boundary="${s}"`, '',
    `--${s}`, 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', satirla(duz),
    `--${s}`, 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64', '', satirla(html), `--${s}--`, ''].join('\r\n');
}

function yolla(kime, konu, duz, html) {
  if (E.POSTA_DOSYA) { fs.appendFileSync(E.POSTA_DOSYA, JSON.stringify({ kime, konu, duz, html, ham: ileti(kime, konu, duz, html) }) + '\n'); return Promise.resolve(); }
  return new Promise((tamam, ret) => {
    const adimlar = [[220, 'EHLO ' + ALAN], [250, 'AUTH LOGIN'], [334, b64(E.SES_KULLANICI)], [334, b64(E.SES_PAROLA)], [235, `MAIL FROM:<${ADRES}>`],
      [250, `RCPT TO:<${kime}>`], [250, 'DATA'], [354, ileti(kime, konu, duz, html) + '\r\n.'], [250, 'QUIT']];
    const sunucu = E.SES_SUNUCU || 'email-smtp.eu-central-1.amazonaws.com', b = tls.connect({ host: sunucu, port: 465, servername: sunucu });
    let i = 0, birikim = '', bitti = false;
    const son = (h) => { if (bitti) return; bitti = true; clearTimeout(sure); b.destroy(); if (h) ret(h); else tamam(); };
    const sure = setTimeout(() => son(new Error('SMTP zaman aşımı')), 12000);
    b.setEncoding('utf8');
    b.on('error', son).on('close', () => son(new Error('SMTP bağlantısı kapandı')));
    b.on('data', (d) => {
      birikim += d;
      let y;
      while (!bitti && (y = birikim.indexOf('\r\n')) >= 0) {
        const s = birikim.slice(0, y); birikim = birikim.slice(y + 2);
        if (s[3] === '-') continue; // çok satırlı yanıtın ara satırı
        // Sunucunun yanıtında alıcı adresi geçebilir; günlüğe yalnız kod ve adım yazılır
        if (+s.slice(0, 3) !== adimlar[i][0]) return son(new Error(`SMTP adım ${i}, yanıt ${s.slice(0, 3)}`));
        b.write(adimlar[i][1] + '\r\n');
        if (++i === adimlar.length) son();
      }
    });
  });
}
module.exports = { yolla, hazir: () => !!(E.POSTA_DOSYA || (E.SES_KULLANICI && E.SES_PAROLA)) };
