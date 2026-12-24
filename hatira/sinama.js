// Sunucuyu geçici bir veritabanıyla açıp baştan sona dener: node hatira/sinama.js
'use strict';
const { spawn } = require('child_process'), assert = require('assert'), fs = require('fs'), os = require('os'), yol = require('path');
const kl = fs.mkdtempSync(yol.join(os.tmpdir(), 'hatira-')), PORT = 18000 + process.pid % 2000, A = 'sinama-anahtari-sinama-anahtari', K = `http://127.0.0.1:${PORT}/hatira-api`;
// Hava servisinin yerine geçen küçük sunucu: gerçek servise sınamada gidilmez
let havaIstek = 0;
const havaS = require('http').createServer((q, r) => { havaIstek++; r.end(JSON.stringify({ current: { temperature_2m: 11.6, weather_code: 61, cloud_cover: 100 } })); }).listen(PORT + 1).unref();
const s = spawn(process.execPath, [yol.join(__dirname, 'sunucu.js')], { env: { ...process.env, HATIRA_ANAHTAR: A, HATIRA_VERI: yol.join(kl, 'a.db'), HATIRA_KAYNAK: 'https://izmir.cloud', POSTA_DOSYA: yol.join(kl, 'posta'), PORT, HAVA_ADRES: 'http://127.0.0.1:' + (PORT + 1) + '/' }, stdio: ['ignore', 'pipe', 'inherit'] });
const iste = async (p, veri, ek = {}) => { const y = await fetch(K + p, { method: veri ? 'POST' : 'GET', headers: { Origin: 'https://izmir.cloud', 'Content-Type': 'application/json', 'X-Forwarded-For': '1.1.1.1', ...ek }, body: veri && JSON.stringify(veri) }); return [y.status, await y.json()]; };
const yon = { Authorization: 'Bearer ' + A }, h = (m, e) => ({ yer: 'asansor', metin: m, onay: true, ...e }), ip = (a) => ({ 'X-Forwarded-For': a });
const posta = () => fs.readFileSync(yol.join(kl, 'posta'), 'utf8').trim().split('\n').map((x) => JSON.parse(x)), bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const olmali = async (soz, kod, ad) => { const y = await soz; assert.equal(y[0], kod, (ad || '') + ' ' + JSON.stringify(y[1])); return y[1]; };
let sira = 0;
async function kodAl(p) { await olmali(iste('/uye/kod', { posta: p }, ip('7.0.0.' + ++sira)), 200); const m = posta().at(-1); assert.equal(m.kime, p); return /\b\d{6}\b/.exec(m.duz)[0]; }
async function uyeOl(p, ad, ek) {
  const kod = await kodAl(p), y = await fetch(K + '/uye/gir', { method: 'POST', headers: { Origin: 'https://izmir.cloud', 'Content-Type': 'application/json' }, body: JSON.stringify({ posta: p, kod, ad, onay: true, ...ek }) });
  const c = y.headers.get('set-cookie') || '';
  assert.equal(y.status, 200, await y.text()); assert(/HttpOnly; Secure; SameSite=Strict/.test(c));
  return { Cookie: c.split(';')[0] };
}
(async () => {
  await new Promise((r) => s.stdout.once('data', r));
  let k, n;
  // Üyelik
  await olmali(iste('/uye/kod', { posta: 'a@b.co\r\nRCPT TO:<x@y.co>' }), 400);
  let kod = await kodAl('ayse@ornek.com');
  const yanlis = kod === '000000' ? '000001' : '000000';
  await olmali(iste('/uye/gir', { posta: 'ayse@ornek.com', kod: yanlis }), 400);
  assert.deepEqual(await olmali(iste('/uye/gir', { posta: 'ayse@ornek.com', kod }), 200), { yeni: true });
  for (const [ad, c] of [['ab', 400], ['Admin', 400], ['Atatürk', 400], ['siktir', 400], ['<b>x</b>', 400]]) await olmali(iste('/uye/gir', { posta: 'ayse@ornek.com', kod, ad, onay: true }), c, ad);
  await olmali(iste('/uye/gir', { posta: 'ayse@ornek.com', kod, ad: 'Ayşe' }), 400, 'rızasız');
  for (let i = 0; i < 4; i++) await iste('/uye/gir', { posta: 'ayse@ornek.com', kod: yanlis });
  await olmali(iste('/uye/gir', { posta: 'ayse@ornek.com', kod, ad: 'Ayşe', onay: true }), 410, 'beş yanlıştan sonra doğru kod da geçmemeli');
  const ayse = await uyeOl('ayse@ornek.com', 'Ayşe', { bulten: true }), ali = await uyeOl('ali@ornek.com', 'Ali');
  await olmali(iste('/uye/gir', { posta: 'x@ornek.com', kod: await kodAl('x@ornek.com'), ad: 'AYSE', onay: true }), 409, 'benzer ad');
  assert.equal((await iste('/uye/ben', null, ayse))[1].uye.ad, 'Ayşe'); assert.equal((await iste('/uye/ben'))[1].uye, null);
  assert.deepEqual((await iste('/yonetim/bulten', null, yon))[1].liste.map((x) => x.posta), ['ayse@ornek.com'], 'bülten yalnız isteyene'); await iste('/yonetim/bulten', { aktarilan: ['ayse@ornek.com'] }, yon);

  // Hatıra defteri
  for (let i = 0; i < 3; i++) assert.deepEqual((await iste('/hava'))[1], { kod: 61, bulut: 100, derece: 11.6 }); assert.equal(havaIstek, 1, 'hava bir kez sorulup saklanmalı');
  const adsiz = await olmali(iste('/gonder', h('Üye olmadan gönderilen hatıra')), 200, 'adsız gönderim');
  await olmali(iste('/yonetim/karar', { id: adsiz.id, karar: 'onayli' }, yon), 200); assert.equal((await iste('/ozet'))[1].son[0].ad, '');
  assert.equal((await iste('/sil', { id: adsiz.id }))[1].tamam, false); assert.equal((await iste('/sil', { id: adsiz.id, silme: '' }, ali))[1].tamam, false); assert.equal((await iste('/sil', { id: adsiz.id, silme: adsiz.silme }))[1].tamam, true);
  for (let i = 0; i < 2; i++) await olmali(iste('/gonder', h('Adsız hatıra, sıra ' + i)), 200);
  await olmali(iste('/gonder', h('Adsız dördüncü hatıra')), 429);
  for (const x of (await iste('/yonetim/liste', null, yon))[1].liste) await iste('/yonetim/karar', { id: x.id, karar: 'sil' }, yon);
  const ilk = await olmali(iste('/gonder', h('Dedemle ilk vapura\nburada bindik. <b>ğüşıöç</b>', { ad: 'Başkası' }), ayse), 200);
  assert.equal((await iste('/ozet'))[1].son.length, 0, 'onaysız hatıra görünmemeli');
  for (const [v, c] of [[h('kısa'), 400], [h('a b '.repeat(130)), 400], [h('Şuraya bakın www.ornek.com çok iyi'), 400], [h('Beni arayın 0532 123 45 67 lütfen'), 400], [h('Bu amk şehri çok güzel'), 400], [h('Onaysız gönderilen hatıra', { onay: false }), 400], [h('Yeri olmayan bir hatıra', { yer: '../x' }), 400], [h('Dedemle ilk vapura\nburada bindik. <b>ğüşıöç</b>'), 409]]) await olmali(iste('/gonder', v, ayse), c, v.metin);
  await olmali(iste('/gonder', h('Başka siteden gelen istek'), { ...ayse, Origin: 'https://kotu.example' }), 403);
  await olmali(iste('/yonetim/liste'), 401); await olmali(iste('/yonetim/liste', null, ayse), 401, 'üye yönetici değildir');
  assert.equal((await iste('/yonetim/liste', null, yon))[1].bekleyen, 1);
  await olmali(iste('/yonetim/karar', { id: ilk.id, karar: 'onayli' }, yon), 200);
  [k, n] = await iste('/ozet'); assert.equal(n.sayilar.asansor, 1); assert.equal(n.son[0].ad, 'Ayşe'); assert(!('silme' in n.son[0]) && !('zaman' in n.son[0]) && !('uye' in n.son[0]));
  assert.equal((await iste('/yer?id=asansor'))[1].liste.length, 1); assert.equal((await iste('/yer?id=efes'))[1].liste.length, 0);
  assert.equal((await iste('/sil', { id: ilk.id }, ali))[1].tamam, false); assert.deepEqual((await iste('/uye/ben', null, ayse))[1].hatiralar, [ilk.id]);
  assert.equal((await iste('/sil', { id: ilk.id }, ayse))[1].tamam, true); assert.equal((await iste('/ozet'))[1].son.length, 0);
  for (let i = 0; i < 4; i++) await olmali(iste('/gonder', h('Bugünkü hatıram, sıra ' + i, { adsiz: i === 0 }), ayse), 200);
  assert.deepEqual((await iste('/yonetim/liste', null, yon))[1].liste.map((x) => x.ad), ['Ayşe', 'Ayşe', 'Ayşe', ''], 'üye adını gizleyebilmeli');
  await olmali(iste('/gonder', h('Bugünkü altıncı hatıram'), ayse), 429);
  for (let i = 0; i < 10; i++) await iste('/yonetim/liste', null, { Authorization: 'Bearer yok', 'X-Forwarded-For': '9.9.9.9, 2.2.2.2' });
  await olmali(iste('/yonetim/liste', null, { ...yon, 'X-Forwarded-For': '8.8.8.8, 2.2.2.2' }), 429, 'uydurma IP sınırı aşmamalı');

  // Sohbet
  const kes = new AbortController(), akis = await fetch(K + '/sohbet/akis', { signal: kes.signal }), olaylar = [];
  (async () => { let b = ''; for await (const p of akis.body.pipeThrough(new TextDecoderStream())) { b += p; let i; while ((i = b.indexOf('\n\n')) >= 0) { const m = /^data: (.*)$/m.exec(b.slice(0, i)); b = b.slice(i + 2); if (m) olaylar.push(JSON.parse(m[1])); } } })().catch(() => {});
  await olmali(iste('/sohbet/yaz', { metin: 'Selam' }), 401);
  const m1 = (await olmali(iste('/sohbet/yaz', { metin: 'Selam İzmir! <b>', yer: 'asansor' }, ayse), 200)).m;
  assert.equal(m1.ad, 'Ayşe'); await olmali(iste('/sohbet/yaz', { metin: 'hemen ardından' }, ayse), 429);
  await bekle(100); assert.deepEqual(olaylar.filter((o) => o.t === 'mesaj').map((o) => o.m.id), [m1.id]);
  assert.equal((await iste('/sohbet'))[1].liste[0].metin, 'Selam İzmir! <b>'); assert(!JSON.stringify((await iste('/sohbet'))[1]).includes('ornek.com'));
  assert.equal((await iste('/sohbet/sil', { id: m1.id }, ali))[1].tamam, false);
  await olmali(iste('/sohbet/bildir', { id: m1.id }, ayse), 400);
  const uc = [ali, await uyeOl('v@ornek.com', 'Veli'), await uyeOl('f@ornek.com', 'Fatma')];
  await iste('/sohbet/bildir', { id: m1.id }, ali); await iste('/sohbet/bildir', { id: m1.id }, ali); await iste('/sohbet/bildir', { id: m1.id }, uc[1]);
  assert.equal((await iste('/sohbet'))[1].liste.length, 1, 'aynı kişinin iki bildirimi bir sayılmalı');
  await iste('/sohbet/bildir', { id: m1.id }, uc[2]); assert.equal((await iste('/sohbet'))[1].liste.length, 0, 'üç bildirimde gizlenmeli');
  assert.equal((await iste('/yonetim/sohbet?tur=bildirilen', null, yon))[1].liste[0].n, 3);
  await iste('/yonetim/mesaj', { id: m1.id, is: 'geri' }, yon); assert.equal((await iste('/sohbet'))[1].liste.length, 1); assert.equal((await iste('/yonetim/ozet', null, yon))[1].bildirilen, 0);
  // Yasaklı söz, üç uygunsuz iletide bir saat ara
  await olmali(iste('/yonetim/yasak', { soz: 'Kötüsöz*' }, yon), 200);
  await olmali(iste('/sohbet/yaz', { metin: 'bu KÖTÜSÖZler' }, ali), 400); await olmali(iste('/sohbet/yaz', { metin: 'siktir' }, ali), 400);
  await olmali(iste('/sohbet/yaz', { metin: 'www.reklam.com' }, ali), 403); await olmali(iste('/sohbet/yaz', { metin: 'Merhaba' }, ali), 403, 'ara verilen yazamamalı'); await olmali(iste('/gonder', h('Aradayken gönderilen hatıra'), ali), 403);
  const uyeler = (await iste('/yonetim/uyeler?ara=ali', null, yon))[1].liste; assert.equal(uyeler.length, 1); assert(uyeler[0].engelli && uyeler[0].posta === 'ali@ornek.com');
  await iste('/yonetim/uye', { id: uyeler[0].id, is: 'ac' }, yon); await olmali(iste('/sohbet/yaz', { metin: 'Merhaba' }, ali), 200);
  await iste('/yonetim/yasak', { soz: 'kotusoz', bas: 1, is: 'sil' }, yon); assert.equal((await iste('/yonetim/yasak', null, yon))[1].liste.length, 0);
  // Yönetici üye: engeller, ama adres göremez ve yönetici atayamaz
  const veli = (await iste('/yonetim/uyeler?ara=veli', null, yon))[1].liste[0].id;
  await olmali(iste('/yonetim/uye', { id: veli, is: 'yonetici', deger: true }, yon), 200);
  assert(!JSON.stringify((await iste('/yonetim/uyeler', null, uc[1]))[1]).includes('ali@')); await olmali(iste('/yonetim/bulten', null, uc[1]), 403);
  await olmali(iste('/yonetim/uye', { id: uyeler[0].id, is: 'yonetici', deger: true }, uc[1]), 403);
  await olmali(iste('/yonetim/uye', { mesaj: m1.id, is: 'engelle', sure: 'surekli', neden: 'Deneme', temizle: true }, uc[1]), 200);
  await olmali(iste('/sohbet/yaz', { metin: 'Ben yine geldim' }, ayse), 403); assert(!(await iste('/sohbet'))[1].liste.some((m) => m.ad === 'Ayşe'));
  await bekle(50); assert(olaylar.some((o) => o.t === 'sil' && o.id.includes(m1.id)));
  // Hesap silinip yeniden açılsa da engel sürer
  await olmali(iste('/uye/sil', { tamam: 1 }, ayse), 200); assert.equal((await iste('/uye/ben', null, ayse))[1].uye, null);
  await olmali(iste('/sohbet/yaz', { metin: 'Yeni hesap' }, await uyeOl('ayse@ornek.com', 'Ayşe 2')), 403, 'engel hesapla silinmemeli');
  await iste('/yonetim/ayar', { sohbet: false }, yon); await olmali(iste('/sohbet/yaz', { metin: 'Kapalıyken' }, uc[2]), 403); await iste('/yonetim/ayar', { sohbet: true }, yon);
  await iste('/uye/cik', { tamam: 1 }, uc[2]); assert.equal((await iste('/uye/ben', null, uc[2]))[1].uye, null);
  kes.abort(); fs.rmSync(yol.join(kl, 'posta'));

  // Bülten: onaylanmadan listeye girmez, yalnız düğmeyle onaylanır, aktarılınca silinir
  const P = 'deneme@ornek.com';
  for (const v of [{ posta: P }, { posta: 'eksik@', onay: true }, { posta: 'a@b.co\r\nRCPT TO:<x@y.co>', onay: true }, { posta: 'a@b.co, c@d.co', onay: true }]) assert.equal((await iste('/bulten/kaydol', v, ip('3.3.3.3')))[0], 400);
  assert(!fs.existsSync(yol.join(kl, 'posta')));
  assert.equal((await iste('/bulten/kaydol', { posta: ' Deneme@Ornek.com ', onay: true }, ip('3.3.3.3')))[0], 200);
  const m = posta()[0], bag = /k=([\w-]+)/.exec(m.duz)[1];
  assert.equal(m.kime, P); assert(m.html.includes(bag)); assert(/^[\x20-\x7e\r\n]*$/.test(m.ham), 'ham ileti yalnız ASCII olmalı');
  const bek = async () => (await iste('/yonetim/bulten', null, yon))[1].liste;
  assert.equal((await iste('/yonetim/bulten', null, ip('4.4.4.4')))[0], 401);
  assert.equal((await bek()).length, 0);
  const g = await fetch(K + '/bulten/onay?k=' + bag); assert.equal(g.status, 200); assert(!(await g.text()).includes('NONCE')); assert.equal((await bek()).length, 0, 'bağlantıyı açmak onay sayılmamalı');
  const onayla = async (k, o = 'https://izmir.cloud') => (await fetch(K + '/bulten/onay', { method: 'POST', headers: { Origin: o }, body: new URLSearchParams({ k }) })).status;
  assert.equal(await onayla(bag, 'https://kotu.example'), 403); assert.equal(await onayla('x'.repeat(32)), 410); assert.equal(await onayla(bag), 200); assert.equal(await onayla(bag), 200);
  assert.deepEqual((await bek()).map((x) => x.posta), [P]);
  await iste('/bulten/kaydol', { posta: P, onay: true }, ip('3.3.3.3')); assert.equal(posta().length, 1, 'onaylı adrese yeniden ileti gitmemeli');
  assert.equal((await iste('/yonetim/bulten', { aktarilan: [P, 'yok@ornek.com'] }, yon))[1].silinen, 1); assert.equal((await bek()).length, 0);
  for (let i = 0; i < 4; i++) await iste('/bulten/kaydol', { posta: 'b@ornek.com', onay: true }, ip('5.5.5.' + i));
  assert.equal(posta().filter((x) => x.kime === 'b@ornek.com').length, 3, 'bir adrese günde en çok üç ileti');
  for (let i = 0; i < 5; i++) await iste('/bulten/kaydol', { posta: `c${i}@ornek.com`, onay: true }, ip('6.6.6.6'));
  assert.equal((await iste('/bulten/kaydol', { posta: 'd@ornek.com', onay: true }, ip('6.6.6.6')))[0], 429);
  const y = await fetch(K + '/yonetim'); assert.equal(y.status, 200); assert(!(await y.text()).includes('NONCE'));
  console.log('Üyelik, sohbet, hatıra defteri ve bülten sınaması geçti.');
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { s.once('exit', () => fs.rmSync(kl, { recursive: true, force: true })); s.kill(); });
