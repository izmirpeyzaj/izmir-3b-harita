// Sunucuyu geçici bir veritabanıyla açıp baştan sona dener: node hatira/sinama.js
'use strict';
const { spawn } = require('child_process'), assert = require('assert'), fs = require('fs'), os = require('os'), yol = require('path');
const kl = fs.mkdtempSync(yol.join(os.tmpdir(), 'hatira-')), PORT = 18000 + process.pid % 2000, A = 'sinama-anahtari-sinama-anahtari', K = `http://127.0.0.1:${PORT}/hatira-api`;
// Hava servisinin yerine geçen küçük sunucu: gerçek servise sınamada gidilmez
let havaIstek = 0, simdiIstek = 0;
// Belediyenin açık verisi yerine geçen küçük sunucu
const bugun = new Date(Date.now() + 10800000).toISOString().slice(0, 10), dun = new Date(Date.now() - 75600000).toISOString().slice(0, 10);
function simdiS(q, r) {
  simdiIstek++;
  const e = (Adi, BolgeId, gun) => ({ Tarih: gun + 'T00:00:00', LokasyonX: '38.42', LokasyonY: '27.14', Adi, BolgeId, Bolge: 'BÖLGE', BolgeAciklama: '', Telefon: '02324619045', Adres: 'Bir <b>sokak</b>' });
  const s = (KalkisSaati, IptalMi) => ({ KalkisSaati, IptalMi, VarisYerleri: [{ iskeleAdi: 'Bostanlı' }], arabaliVapurSeferi: false });
  r.end(JSON.stringify(q.url.includes('eczane') ? [e('ESKİ ECZANE', 6, dun), e('BALÇOVA ECZANESİ', 6, bugun), e('YENİ BÖLGE', 9999, bugun)]
    : q.url.includes('baraj') ? { date: bugun, data: [{ occupancyRate: 38.73, damWellFacility: { name: 'Tahtalı Barajı' } }, { occupancyRate: null, damWellFacility: { name: 'Bozuk' } }] }
      : { seferler: q.url.includes('/1/') ? [s('00:45:00', null), s('08:00:00', true), s('23:59:00', null)] : [] }));
}
const havaS = require('http').createServer((q, r) => { if (q.url.startsWith('/s/')) return simdiS(q, r); havaIstek++; r.end(JSON.stringify({ current: { temperature_2m: 11.6, weather_code: 61, cloud_cover: 100 } })); }).listen(PORT + 1).unref();
const s = spawn(process.execPath, [yol.join(__dirname, 'sunucu.js')], { env: { ...process.env, HATIRA_ANAHTAR: A, HATIRA_VERI: yol.join(kl, 'a.db'), HATIRA_KAYNAK: 'https://izmir.cloud', POSTA_DOSYA: yol.join(kl, 'posta'), PORT, HAVA_ADRES: 'http://127.0.0.1:' + (PORT + 1) + '/', SIMDI_ADRES: 'http://127.0.0.1:' + (PORT + 1) + '/s', SIMDI_BARAJ: 'http://127.0.0.1:' + (PORT + 1) + '/s/baraj' }, stdio: ['ignore', 'pipe', 'inherit'] });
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
  { // İletişim bilgisi süzgeci
    const { denetle } = require('./suzgec'), kotu = ['ali@gmail.com', 'ali @ gmail . com', 'ali (at) gmail (nokta) com', 'ali gmail nokta com', 'GMAİL adresim ali35', 'www.site.com', 'SITE.INFO adresine bak', 'şarkım.com', 'bit.ly/abc', 'https://x.y', 'hxxp://abc', 'örnek . com', '0532 123 45 67', '05321234567', '0 5 3 2 1 2 3 4 5 6 7', '+90 (532) 123-45-67', '532 123 45 67', '5.3.2.1.2.3.4.5.6.7', 'o532 123 45 67', '0232 463 12 34', '463 12 34', '444 0 123', '+49 151 2345678', '0️⃣5️⃣3️⃣2️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣', '０５３２１２３４５６７', 'sıfır beş yüz otuz iki yüz yirmi üç kırk beş'];
    const iyi = ['1915, 1919 ve 1922 yıllarında', '09.09.1922 ile 29.10.1923 arası', '1950-1960-1970 yazları', '2019 2020 2021 2022', 'Nüfus 4479525 oldu', 'Saat 14:30 vapuru, 5 lira', 'Çok güzeldi. Net hatırlıyorum', 'Geldik. Site çok güzel', 'Dolmuş 35 kuruştu.Biz bindik', '1. Kordon, 1453. sokak no 12', '@Ali merhaba', 'Bir iki üç dört beş altı yedi', 'Dedem 1.500.000 lira verdi', '25.12.2023 13.00', 'nokta gibi görünen vapur', '50, 60, 70, 80, 90 yaşındakiler', 'Geldi.Top oynadık', 'Dün akşam 8.30-9.45 arası'];
    for (const m of kotu) assert(['eposta', 'web', 'telefon'].includes(denetle(m)), m); for (const m of iyi) assert.equal(denetle(m), null, m);
    const kpl = (...k) => new Set(k), D = (m, ...k) => denetle(m, [{ soz: 'lahana', bas: 0 }], kpl(...k));
    for (const m of ['ali@gmail.com', 'ali (at) gmail (nokta) com', 'ali @ gmail . com']) { assert.equal(D(m), 'eposta'); assert.equal(D(m, 'eposta'), null, m); assert.equal(D(m + ' ve www.site.com', 'eposta'), 'web'); }
    assert.equal(D('site.com', 'web'), null); assert.equal(D('ali@gmail.com', 'web'), 'eposta'); assert.equal(D('0532 123 45 67', 'telefon'), null); assert.equal(D('amk', 'kufur'), null); assert.equal(D('casino', 'reklam'), null); assert.equal(D('lahana'), 'yasak'); assert.equal(D('lahana', 'yasak'), null);
  }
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
  // Başkasının yanlış denemeleri ya da kod istekleri adresin sahibini kapıda bırakmamalı; kod başka bağlantıdan da geçmeli
  assert.deepEqual(await olmali(iste('/uye/gir', { posta: 'ayse@ornek.com', kod }, ip('9.9.9.1')), 200), { yeni: true });
  for (let i = 0; i < 6; i++) await iste('/uye/kod', { posta: 'ayse@ornek.com' }, ip('9.9.9.2'));
  await olmali(iste('/uye/kod', { posta: 'ayse@ornek.com' }, ip('9.9.9.2')), 429);
  await olmali(iste('/uye/kod', { posta: 'ayse@ornek.com' }, ip('9.9.9.3')), 200);
  const ayse = await uyeOl('ayse@ornek.com', 'Ayşe', { bulten: true }), ali = await uyeOl('ali@ornek.com', 'Ali');
  await olmali(iste('/uye/gir', { posta: 'x@ornek.com', kod: await kodAl('x@ornek.com'), ad: 'AYSE', onay: true }), 409, 'benzer ad');
  assert.equal((await iste('/uye/ben', null, ayse))[1].uye.ad, 'Ayşe'); assert.equal((await iste('/uye/ben'))[1].uye, null);
  assert.deepEqual((await iste('/yonetim/bulten', null, yon))[1].liste.map((x) => x.posta), ['ayse@ornek.com'], 'bülten yalnız isteyene'); await iste('/yonetim/bulten', { aktarilan: ['ayse@ornek.com'] }, yon);

  { // Sitenin örnek anıları: etiketli gelir, tarihi ve sayısı yoktur, gerçek hatıranın altında kalır, panelden silinen geri gelmez
    const o = (await iste('/ozet'))[1], n = require('./ornekler').length; assert.equal(o.son.length, n); assert(o.son.every((x) => x.ornek === 1 && !x.ay && !x.ad)); assert.deepEqual(o.sayilar, {});
    assert.equal(new Set(require('./ornekler').map((x) => x[0])).size, n); for (const [, , m] of require('./ornekler')) assert.equal(require('./suzgec').denetle(m, [], new Set()), null, m);
    await olmali(iste('/dokun', { id: 'ornek-saat' }), 404, 'örnek anı işaret almaz'); assert.equal((await iste('/yer?id=saat-kulesi'))[1].liste[0].ornek, 1); assert.equal((await iste('/sil', { id: 'ornek-saat', silme: '' }))[1].tamam, false, 'örneği ziyaretçi silememeli'); await olmali(iste('/yonetim/ornek', { tamam: true }), 401);
    const g = await olmali(iste('/gonder', h('Gerçek hatıra üstte durmalı'), { ...ali, ...ip('5.5.5.1') }), 200); await iste('/yonetim/karar', { id: g.id, karar: 'onayli' }, yon); assert.equal((await iste('/ozet'))[1].son[0].id, g.id); assert.equal((await iste('/ozet'))[1].son[0].ornek, undefined); await iste('/yonetim/karar', { id: g.id, karar: 'sil' }, yon);
    await olmali(iste('/yonetim/karar', { id: 'ornek-saat', karar: 'sil' }, yon), 200); assert.equal((await iste('/yer?id=saat-kulesi'))[1].liste.length, 0); assert.equal((await iste('/yonetim/ornek', { tamam: true }, yon))[1].silinen, n - 1); assert.equal((await iste('/ozet'))[1].son.length, 0);
  }
  { // İzmir'e soruyoruz: üyeliksiz oy, yalnız toplam sayı
    for (const s of require('./sorular')) { assert(s.soru.tr && s.soru.en && s.siklar.length === 2); for (const k of s.siklar) assert(k.tr.length <= 14 && k.en.length <= 14, k.tr); }
    const y = (await iste('/yoklama'))[1], oy = (v, e) => iste('/yoklama', { donem: y.donem, sik: 0, ...v }, { ...ip('7.7.7.7'), ...e }); assert(y.acik && y.biter > Date.now() && y.biter - Date.now() <= 3 * 86400000); assert.deepEqual(y.n, [0, 0]); assert.equal(y.onceki, null);
    assert.deepEqual((await olmali(oy(), 200)).n, [1, 0]); assert.deepEqual((await olmali(oy({ sik: 1 }), 200)).n, [1, 1]); for (const s of [2, -1, '0', 0.5, null]) await olmali(oy({ sik: s }), 400); await olmali(oy({ donem: y.donem - 1 }), 409); await olmali(oy({}, { Origin: 'https://kotu.example' }), 403);
    for (let i = 0; i < 18; i++) await olmali(oy(), 200); await olmali(oy(), 429); assert.deepEqual((await iste('/yoklama'))[1].n, [19, 1]);
    for (const [a, c] of [['2001:db8:1:2::1', 200], ['2001:db8:1:2:ffff::9', 200]]) await olmali(oy({}, ip(a)), c); for (let i = 0; i < 18; i++) await oy({}, ip('2001:db8:1:2::' + i)); await olmali(oy({}, ip('2001:db8:1:2:abcd::1')), 429, 'aynı evin IPv6 adresleri tek sayılmalı');
    for (let i = 1; i <= 20; i++) await oy({}, ip('2001:db8::' + i)); await olmali(oy({}, ip('2001:db8::99')), 429, 'kısa yazılmış IPv6');
    await olmali(iste('/yonetim/yoklama', { is: 'sifirla' }), 401); await olmali(iste('/yonetim/yoklama', { is: 'kapat' }, yon), 200); assert.equal((await iste('/yoklama'))[1].acik, false); await olmali(oy({}, ip('7.7.7.8')), 403); await iste('/yonetim/yoklama', { is: 'ac' }, yon); await iste('/yonetim/yoklama', { is: 'sifirla' }, yon); assert.deepEqual((await iste('/yoklama'))[1].n, [0, 0]);
  }

  { // İçime dokundu: üyeliksiz, geri alınır, örnekte ve onaysızda olmaz, hatırayla birlikte silinir
    const d = (v, e) => iste('/dokun', v, { ...ip('6.6.6.1'), ...e }), g = await olmali(iste('/gonder', h('Dokunulacak bir hatıra'), ip('6.6.6.9')), 200), son = async () => (await iste('/ozet'))[1].son.find((x) => x.id === g.id);
    await olmali(d({ id: g.id }), 404, 'onaysıza işaret'); await iste('/yonetim/karar', { id: g.id, karar: 'onayli' }, yon); assert.equal((await son()).dokunan, undefined);
    const a = await olmali(d({ id: g.id }), 200); assert.equal(a.n, 1); assert.equal((await son()).dokunan, 1); assert.equal((await iste('/yer?id=' + (await son()).yer))[1].liste.find((x) => x.id === g.id).dokunan, 1);
    assert.equal((await olmali(d({ id: g.id, geri: 'uydurma' }), 200)).n, 1, 'başkasının işareti geri alınamamalı'); assert.equal((await olmali(d({ id: g.id, geri: a.anahtar }), 200)).n, 0); assert.equal((await olmali(d({ id: g.id, geri: a.anahtar }), 200)).n, 0);
    for (let i = 0; i < 19; i++) await olmali(d({ id: g.id }), 200); await olmali(d({ id: g.id }), 429, 'aynı bağlantı sayıyı şişirememeli'); await olmali(d({ id: g.id }, ip('6.6.6.2')), 200); assert.equal((await son()).dokunan, 20);
    await olmali(d({ id: g.id }, { Origin: 'https://kotu.example' }), 403); await olmali(d({ id: 'yok' }), 404); await olmali(d({ id: g.id, geri: null }), 200);
    await iste('/yonetim/karar', { id: g.id, karar: 'sil' }, yon); assert.equal((await olmali(d({ id: g.id, geri: 'x' }), 200)).n, 0, 'hatıra silinince işaretleri de gitmeli');
  }

  { // İzmir'de şu an: yalnız geçerli nöbet, iptal ve gece yarısı seferleri dışarıda, bütün ziyaretçilere tek istek
    const [a] = await Promise.all([iste('/simdi'), iste('/simdi'), iste('/simdi')]), s = a[1], n = simdiIstek; await iste('/simdi'); assert.equal(simdiIstek, n, 'kaynak yeniden sorulmamalı'); assert.equal(n, 10);
    assert.deepEqual(s.eczane.liste.map((x) => [x.ad, x.ilce]), [['BALÇOVA ECZANESİ', 'Balçova'], ['YENİ BÖLGE', '']]); assert(!/[<>]/.test(JSON.stringify(s))); assert.deepEqual(s.eczane.liste[0].k, [38.42, 27.14]);
    assert.equal(s.vapur.gun, bugun); assert.deepEqual(s.vapur.iskele.Konak, [['23:59', ['Bostanlı']]]); assert.deepEqual(s.baraj, { gun: bugun, liste: [['Tahtalı Barajı', 38.73]] });
  }

  { // Yıllar ve kimden dinlendiği: seçilirse hatırayla birlikte çıkar, panelde de görünür; tanınmayan değer yok sayılır
    const a = await olmali(iste('/gonder', h('Dedem bu asansöre ilk kez çocukken binmiş', { yil: '1970', kimden: 'buyuk' }), ip('5.5.6.1')), 200), b = await olmali(iste('/gonder', h('Yılı uydurulmuş bir hatıra burada duruyor', { yil: '1066', kimden: ['kendi'] }), ip('5.5.6.2')), 200);
    const c = await olmali(iste('/gonder', h('Telefonum 0532 123 45 67 arayın, eski günleri anlatırım', { yil: '1980', kimden: 'kendi' }), ip('5.5.6.3')), 200); assert(c.bekliyor, 'telefon numarası takılmalı');
    const bek = (await iste('/yonetim/liste', null, yon))[1].liste, tak = (await iste('/yonetim/takilan', null, yon))[1].liste.find((x) => x.id === c.id);
    assert.equal(bek.find((x) => x.id === a.id).yil, '1970'); assert.equal(bek.find((x) => x.id === a.id).kimden, 'buyuk'); assert.equal(bek.find((x) => x.id === b.id).yil, undefined); assert.equal(bek.find((x) => x.id === b.id).kimden, undefined);
    assert.equal(tak.yil, '1980'); assert.equal(tak.kimden, 'kendi');
    for (const x of [a, b]) await olmali(iste('/yonetim/karar', { id: x.id, karar: 'onayli' }, yon), 200);
    const l = (await iste('/yer?id=asansor'))[1].liste, s = (await iste('/ozet'))[1].son, lb = l.find((x) => x.id === b.id);
    assert.equal(l.find((x) => x.id === a.id).yil, '1970'); assert.equal(s.find((x) => x.id === a.id).kimden, 'buyuk'); assert(!('yil' in lb) && !('kimden' in lb), 'tanınmayan değer yazılmamalı');
    for (const x of [a, b, c]) await olmali(iste('/yonetim/karar', { id: x.id, karar: 'sil' }, yon), 200);
    assert.equal((await iste('/ozet'))[1].son.length, 0);
  }

  // Hatıra defteri
  for (let i = 0; i < 3; i++) assert.deepEqual((await iste('/hava'))[1], { kod: 61, bulut: 100, derece: 11.6 }); assert.equal(havaIstek, 1, 'hava bir kez sorulup saklanmalı');
  const adsiz = await olmali(iste('/gonder', h('Üye olmadan gönderilen hatıra')), 200, 'adsız gönderim');
  await olmali(iste('/yonetim/karar', { id: adsiz.id, karar: 'onayli' }, yon), 200); assert.equal((await iste('/ozet'))[1].son[0].ad, '');
  assert.equal((await iste('/sil', { id: adsiz.id }))[1].tamam, false); assert.equal((await iste('/sil', { id: adsiz.id, silme: '' }, ali))[1].tamam, false); assert.equal((await iste('/sil', { id: adsiz.id, silme: adsiz.silme }))[1].tamam, true);
  for (let i = 0; i < 2; i++) await olmali(iste('/gonder', h('Adsız hatıra, sıra ' + i)), 200);
  await olmali(iste('/gonder', h('Adsız dördüncü hatıra')), 429);
  { const x = (await iste('/yonetim/liste', null, yon))[1].liste[0]; await olmali(iste('/yonetim/takilan', { tur: 'hatira', id: x.id, is: 'maskele', kelimeler: [0] }, yon), 200, 'takılmamış hatıra da yıldızlanabilmeli'); assert(/\*/.test((await iste('/ozet'))[1].son[0].metin)); await iste('/yonetim/karar', { id: x.id, karar: 'sil' }, yon); }
  for (const x of (await iste('/yonetim/liste', null, yon))[1].liste) await iste('/yonetim/karar', { id: x.id, karar: 'sil' }, yon);
  const ilk = await olmali(iste('/gonder', h('Dedemle ilk vapura\nburada bindik. <b>ğüşıöç</b>', { ad: 'Başkası' }), ayse), 200);
  assert.equal((await iste('/ozet'))[1].son.length, 0, 'onaysız hatıra görünmemeli');
  for (const [v, c] of [[h('kısa'), 400], [h('a b '.repeat(130)), 400], [h('Onaysız gönderilen hatıra', { onay: false }), 400], [h('Yeri olmayan bir hatıra', { yer: '../x' }), 400], [h('Dedemle ilk vapura\nburada bindik. <b>ğüşıöç</b>'), 409]]) await olmali(iste('/gonder', v, ayse), c, v.metin);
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
  { // Gizlenen ad yalnız site sahibine açılır; arama ve sayfa
    const l = (await iste('/yonetim/liste?ara=' + encodeURIComponent('AYSE'), null, yon))[1]; assert.equal(l.toplam, 4); assert.equal(l.liste[3].uyeAd, 'Ayşe'); assert.equal(l.liste[3].gizli, 1);
    assert.equal((await iste('/yonetim/liste?ara=yokboyle', null, yon))[1].toplam, 0); assert.equal((await iste('/yonetim/liste?sayfa=99', null, yon))[1].sayfa, 1);
  }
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
  assert((await olmali(iste('/sohbet/yaz', { metin: 'bu KÖTÜSÖZler' }, ali), 200)).bekliyor); await bekle(2050); assert((await olmali(iste('/sohbet/yaz', { metin: 'siktir' }, ali), 200)).bekliyor); await bekle(2050);
  await olmali(iste('/sohbet/yaz', { metin: 'www.reklam.com' }, ali), 403); await olmali(iste('/sohbet/yaz', { metin: 'Merhaba' }, ali), 403, 'ara verilen yazamamalı'); await olmali(iste('/gonder', h('Aradayken gönderilen hatıra'), ali), 403);
  const uyeler = (await iste('/yonetim/uyeler?ara=ali', null, yon))[1].liste; assert.equal(uyeler.length, 1); assert(uyeler[0].engelli && uyeler[0].posta === 'ali@ornek.com');
  await iste('/yonetim/uye', { id: uyeler[0].id, is: 'ac' }, yon); await bekle(2050); await olmali(iste('/sohbet/yaz', { metin: 'Merhaba' }, ali), 200);
  const top = await olmali(iste('/yonetim/yasak', { soz: 'Lahana\nlahana\nPırasa*, x\n  kara   lahana \n\n' + 'u'.repeat(61) }, yon), 200);
  assert.deepEqual([top.eklenen, top.vardi, top.olmayan], [3, 1, 2]); await olmali(iste('/yonetim/yasak', { soz: ' \n ' }, yon), 400);
  const cok = Array.from({ length: 2500 }, (_, i) => 'kelime' + [...String(i)].map((r) => 'abcdefghij'[r]).join('z')).join('\n'); assert(cok.length > 8192);
  assert.equal((await olmali(iste('/yonetim/yasak', { soz: cok }, yon), 200)).eklenen, 2500);
  const ys = (await iste('/yonetim/yasak?sayfa=2', null, yon))[1]; assert.deepEqual([ys.toplam, ys.sayfa, ys.sayfalar, ys.liste.length], [2504, 2, 26, 100]);
  assert.deepEqual((await iste('/yonetim/yasak?ara=LAHANA', null, yon))[1].liste.map((x) => x.soz), ['kara lahana', 'lahana']);
  assert((await olmali(iste('/gonder', h('Pırasacı amcanın dükkânı buradaydı'), ip('6.6.8.1')), 200)).bekliyor, 'toplu eklenen söz de takılmalı');
  for (let i = 0; i < 26; i++) for (const x of (await iste('/yonetim/yasak', null, yon))[1].liste) if (x.soz !== 'kotusoz') await iste('/yonetim/yasak', { ...x, is: 'sil' }, yon);
  await iste('/yonetim/yasak', { soz: 'kotusoz', bas: 1, is: 'sil' }, yon); assert.equal((await iste('/yonetim/yasak', null, yon))[1].liste.length, 0);
  { // Süzgece takılanlar: kimse görmez, panelde bekler; yönetici yayınlar, yıldızlar, reddeder, uyarır ya da engeller
    const al = async (e = yon) => (await olmali(iste('/yonetim/takilan', null, e), 200)).liste, karar = (x, is, ek, e = yon) => iste('/yonetim/takilan', { tur: x.tur, id: x.id, is, ...ek }, e);
    let l = await al(); assert.deepEqual(l.map((x) => [x.tur, x.takildi]), [['hatira', 'yasak'], ['sohbet', 'web'], ['sohbet', 'kufur'], ['sohbet', 'yasak']], JSON.stringify(l));
    const acikMi = async (m) => JSON.stringify([(await iste('/sohbet'))[1], (await iste('/ozet'))[1]]).includes(m);
    for (const m of ['reklam.com', 'siktir', 'KÖTÜSÖZ', 'Pırasacı']) assert(!(await acikMi(m)), m); assert(!JSON.stringify(olaylar).includes('siktir'));
    assert.equal((await iste('/yonetim/ozet', null, yon))[1].takilan, 4); assert.equal((await iste('/yonetim/liste', null, yon))[1].liste.some((x) => /Pırasacı/.test(x.metin)), false, 'takılan hatıra bekleyenlerde yinelenmemeli');
    await olmali(iste('/yonetim/takilan'), 401); await olmali(iste('/yonetim/takilan', null, ayse), 401); await olmali(iste('/yonetim/takilan', { tur: 'sohbet', id: l[1].id, is: 'yayinla' }, ali), 401);
    await iste('/sohbet/bildir', { id: l[1].id }, uc[2]); assert.equal((await iste('/yonetim/ozet', null, yon))[1].bildirilen, 0, 'yayımlanmamış ileti bildirilemez'); await iste('/yonetim/mesaj', { id: l[1].id, is: 'geri' }, yon); assert(!(await acikMi('reklam.com')));
    await olmali(karar(l[3], 'maskele', { kelimeler: [] }), 400); await olmali(karar(l[3], 'maskele', { kelimeler: [99] }), 400);
    await olmali(karar(l[3], 'maskele', { kelimeler: [1] }), 200); assert(await acikMi('"bu ***"')); await olmali(karar(l[3], 'yayinla'), 404, 'iki kez karar verilemez');
    await bekle(50); assert(olaylar.some((o) => o.t === 'mesaj' && o.m.metin === 'bu ***'));
    await olmali(karar(l[2], 'reddet', { uyar: true }), 200); assert.equal((await iste('/uye/ben', null, ali))[1].uye.uyari, 1); await iste('/uye/uyari', { tamam: true }, ali); assert.equal((await iste('/uye/ben', null, ali))[1].uye.uyari, undefined);
    await olmali(karar(l[1], 'reddet'), 200); await olmali(karar(l[0], 'yayinla'), 200); assert(await acikMi('Pırasacı')); assert.equal((await al()).length, 0);
    // Öneri: yalnız takılan kelimeler, aralıklı yazılanlar ve telefon bütünüyle
    const { maskeOner, yildizla, denetle } = require('./suzgec'), y = (m) => yildizla(m, maskeOner(m, (x) => denetle(x)));
    assert.equal(y('Selam siktir git amk\nneyse'), 'Selam *** git ***\nneyse'); assert.equal(y('Beni 0532 123 45 67 numaradan ara'), 'Beni *** *** *** *** numaradan ara'); assert.equal(y('hey s i k t i r oradan'), 'hey *** *** *** *** *** *** oradan'); assert.equal(y('Güzel gün'), 'Güzel gün');
    for (const m of ['www.a.com amk ali@gmail.com casino', 'a@b.co '.repeat(28)]) assert.equal(denetle(y(m)), null, y(m));
    // Yayımlanan hatırayı yıldızlama ve hatıradan engelleme
    await bekle(2050); const g = await olmali(iste('/gonder', h('Bu casino burada mıydı, hatırlayan var mı', { adsiz: true }), uc[2]), 200); assert(g.bekliyor);
    const [x] = await al(); assert.deepEqual([x.uyeAd, x.oneri], ['Fatma', [1]]); await olmali(iste('/yonetim/uye', { hatira: x.id, is: 'engelle', sure: 'saat' }, yon), 200); await olmali(iste('/sohbet/yaz', { metin: 'Deneme' }, uc[2]), 403);
    await iste('/yonetim/uye', { hatira: x.id, is: 'ac' }, yon); await olmali(karar(x, 'maskele', { kelimeler: x.oneri }), 200); assert(await acikMi('Bu *** burada')); assert.equal((await iste('/sil', { id: x.id }, uc[2]))[1].tamam, true);
    assert(!posta().some((m) => /kararınızı/.test(m.duz)), 'site sahibi yokken e-posta gitmemeli');
  }
  { // Profil fotoğrafı: ek bilgileri atılır, onaya dek sohbette görünmez, adını gizleyende hiç görünmez
    const par = (t, g) => { const b = Buffer.alloc(4 + g.length); b[0] = 255; b[1] = t; b.writeUInt16BE(g.length + 2, 2); g.copy(b, 4); return b; }, sof = (y, x) => { const b = Buffer.alloc(15); b[0] = 8; b.writeUInt16BE(y, 1); b.writeUInt16BE(x, 3); return b; };
    const jpg = (y = 192, x = 192) => Buffer.concat([Buffer.from([255, 216]), par(0xe1, Buffer.from('Exif GIZLIKONUM')), par(0xc0, sof(y, x)), par(0xda, Buffer.alloc(10)), Buffer.alloc(100, 7), Buffer.from([255, 217])]), yukle = (b, c, onay = true) => iste('/uye/foto', { foto: b.toString('base64'), onay }, c);
    await olmali(yukle(jpg()), 401); await olmali(yukle(jpg(), uc[2], false), 400); await olmali(yukle(jpg(5000, 5000), uc[2]), 400, 'ölçü'); await olmali(yukle(Buffer.from('<svg onload=1>'.repeat(20)), uc[2]), 400); await olmali(yukle(Buffer.alloc(120000, 65), uc[2]), 413).catch(() => {});
    const f = await olmali(yukle(jpg(), uc[2]), 200), al = async (k) => { const y = await fetch(K + '/foto?k=' + k); return [y.status, y.headers.get('content-type'), Buffer.from(await y.arrayBuffer()).toString('latin1')]; }; assert(f.bekliyor);
    const [st, tip, ic] = await al(f.foto); assert.equal(st, 200); assert.equal(tip, 'image/jpeg'); assert(!ic.includes('GIZLIKONUM'), 'ek bilgi atılmalı'); assert.equal((await al('yok'))[0], 404);
    await bekle(2050); await olmali(iste('/sohbet/yaz', { metin: 'Fotoğraflı selam' }, uc[2]), 200); const son = async () => (await iste('/sohbet'))[1].liste.at(-1); assert.equal((await son()).foto, undefined, 'onaysız foto görünmemeli');
    const x = (await iste('/yonetim/takilan', null, yon))[1].liste[0]; assert.deepEqual([x.tur, x.foto, x.ad], ['foto', f.foto, 'Fatma']);
    await olmali(iste('/yonetim/takilan', { tur: 'foto', id: x.id, foto: 'baska', is: 'yayinla' }, yon), 404, 'değişmiş foto onaylanmamalı'); await olmali(iste('/yonetim/takilan', { tur: 'foto', id: x.id, foto: x.foto, is: 'yayinla' }, yon), 200); assert.equal((await son()).foto, f.foto);
    await bekle(2050); await iste('/sohbet/yaz', { metin: 'Adsız ve fotoğrafsız', gizli: true }, uc[2]); assert.equal((await son()).foto, undefined, 'adını gizleyenin fotoğrafı görünmemeli'); for (const m of (await iste('/sohbet', null, uc[2]))[1].liste) if (m.b) await iste('/sohbet/sil', { id: m.id }, uc[2]);
    await olmali(iste('/yonetim/uye', { id: x.id, is: 'fotoSil' }, yon), 200); assert.equal((await al(f.foto))[0], 404); assert.equal((await iste('/uye/ben', null, uc[2]))[1].uye.foto, undefined); await bekle(50); olaylar.length = 0;
  }
  // Yönetici üye: engeller, ama adres göremez ve yönetici atayamaz
  const veli = (await iste('/yonetim/uyeler?ara=veli', null, yon))[1].liste[0].id;
  await olmali(iste('/yonetim/uye', { id: veli, is: 'yonetici', deger: true }, yon), 200);
  assert(!JSON.stringify((await iste('/yonetim/uyeler', null, uc[1]))[1]).includes('ali@')); await olmali(iste('/yonetim/bulten', null, uc[1]), 403);
  await olmali(iste('/yonetim/uye', { id: uyeler[0].id, is: 'yonetici', deger: true }, uc[1]), 403);
  await olmali(iste('/yonetim/uye', { mesaj: m1.id, is: 'engelle', sure: 'surekli', neden: 'Deneme', temizle: true }, uc[1]), 200);
  await olmali(iste('/sohbet/yaz', { metin: 'Ben yine geldim' }, ayse), 403); assert(!(await iste('/sohbet'))[1].liste.some((m) => m.ad === 'Ayşe'));
  await bekle(50); assert(olaylar.some((o) => o.t === 'sil' && o.id.includes(m1.id)));
  // Adını gizleyerek yazma: ziyaretçi, akış ve yönetici üye adı görmez, site sahibi görür
  await bekle(2100); const gz = (await olmali(iste('/sohbet/yaz', { metin: 'Adsız selam 😎', gizli: true }, uc[2]), 200)).m; assert.equal(gz.ad, ''); assert.equal(gz.b, 1);
  await bekle(50); assert(!JSON.stringify(olaylar).includes('Fatma')); assert(!JSON.stringify((await iste('/sohbet'))[1]).includes('Fatma'));
  assert.equal((await iste('/sohbet', null, uc[2]))[1].liste.at(-1).b, 1); assert.equal((await iste('/sohbet', null, ali))[1].liste.at(-1).b, undefined);
  assert.equal((await iste('/yonetim/sohbet?ara=fatma', null, yon))[1].liste[0].uyeAd, 'Fatma'); assert.equal((await iste('/yonetim/sohbet?ara=fatma', null, uc[1]))[1].toplam, 0, 'yönetici üye aramayla da bulamamalı');
  assert(!JSON.stringify((await iste('/yonetim/sohbet', null, uc[1]))[1]).includes('Fatma'));
  await bekle(2100); await olmali(iste('/sohbet/yaz', { metin: 'a '.repeat(101) + 'b' }, uc[2]), 400, '200 harf sınırı');
  // Hesap silinip yeniden açılsa da engel sürer
  await olmali(iste('/uye/sil', { tamam: 1 }, ayse), 200); assert.equal((await iste('/uye/ben', null, ayse))[1].uye, null);
  await olmali(iste('/sohbet/yaz', { metin: 'Yeni hesap' }, await uyeOl('ayse@ornek.com', 'Ayşe 2')), 403, 'engel hesapla silinmemeli');
  { // Son 50 ileti, sonra ellişer eskiler
    const { DatabaseSync } = require('node:sqlite'), v = new DatabaseSync(yol.join(kl, 'a.db')), e = v.prepare("INSERT INTO mesaj (uye, metin, yer, zaman) SELECT id, ?, '', ? FROM uye WHERE ad = 'Ali'");
    for (let i = 0; i < 120; i++) e.run('Eski ' + i, Date.now()); v.close();
    const a = (await iste('/sohbet'))[1], b = (await iste('/sohbet?once=' + a.liste[0].id))[1], c = (await iste('/sohbet?once=' + b.liste[0].id))[1];
    assert.equal(a.liste.length, 50); assert(a.dahasi); assert.equal(a.liste.at(-1).metin, 'Eski 119'); assert.equal(b.liste.length, 50); assert.equal(b.liste.at(-1).metin, 'Eski 69'); assert.equal(c.dahasi, false); assert.equal(c.liste.at(-1).metin, 'Eski 19');
    const s2 = (await iste('/yonetim/sohbet?tur=son&sayfa=2', null, yon))[1]; assert.equal(s2.sayfa, 2); assert.equal(s2.liste.length, 50);
  }
  { // Site sahibi atanınca anahtar paneli açmaz, yalnız bülten aktarımında geçer
    const fid = (await iste('/yonetim/uyeler?ara=fatma', null, yon))[1].liste[0].id, sh = uc[2];
    await olmali(iste('/yonetim/uye', { id: fid, is: 'sahip' }, uc[1]), 403); await olmali(iste('/yonetim/uye', { id: fid, is: 'sahip' }, yon), 200);
    for (const p of ['ozet', 'liste', 'uyeler', 'sohbet', 'yasak']) await olmali(iste('/yonetim/' + p, null, { ...yon, ...ip('6.6.6.6') }), 401, p);
    await olmali(iste('/yonetim/uye', { id: veli, is: 'sahip' }, { ...yon, ...ip('6.6.6.7') }), 401); await olmali(iste('/yonetim/bulten', null, yon), 200);
    assert.equal((await iste('/yonetim/ozet', null, sh))[1].sahip, true); assert.equal((await iste('/yonetim/ozet', null, uc[1]))[1].sahip, false); assert(JSON.stringify((await iste('/yonetim/uyeler', null, sh))[1]).includes('ali@ornek.com'));
    assert.equal((await iste('/yonetim/sohbet?ara=fatma', null, sh))[1].liste[0].uyeAd, 'Fatma'); await olmali(iste('/yonetim/bulten', null, uc[1]), 403);
    await olmali(iste('/yonetim/uye', { id: fid, is: 'engelle', sure: 'gun' }, uc[1]), 403); await olmali(iste('/yonetim/uye', { id: fid, is: 'yonetici', deger: false }, sh), 403); await olmali(iste('/yonetim/uye', { id: veli, is: 'sahip' }, sh), 403);
    const kural = (ad, deger, e = sh) => iste('/yonetim/yasak', { is: 'kural', ad, deger }, e), tel = () => iste('/gonder', h('Telefonum 0532 123 45 67 arayın, sıra ' + sira), { ...ip('6.6.7.' + ++sira) });
    assert.equal((await iste('/yonetim/yasak', null, sh))[1].kurallar.telefon, true); await olmali(kural('telefon', false, uc[1]), 403); await olmali(kural('olmayan', false), 400); const takildi = async (v, ad) => assert.equal(!!(await olmali(tel(), 200)).bekliyor, v, ad); await takildi(true);
    await olmali(kural('telefon', false), 200); await takildi(false, 'kural kapalıyken'); assert.equal((await iste('/yonetim/yasak', null, sh))[1].kurallar.telefon, false); await olmali(kural('telefon', true), 200); await takildi(true, 'yeniden açılınca');
    const haber = posta().filter((m) => /kararınızı bekliyor/.test(m.konu + m.duz)); assert.equal(haber.length, 1, 'saatte en çok bir haber'); assert.equal(haber[0].kime, 'f@ornek.com'); assert(!haber[0].duz.includes('0532'));
    assert.equal((await iste('/uye/ben', null, sh))[1].uye.bekleyen > 0, true); assert.equal((await iste('/uye/ben', null, ali))[1].uye.bekleyen, undefined); await olmali(kural('haber', false), 200); assert.equal((await iste('/yonetim/yasak', null, sh))[1].kurallar.haber, false);
    Object.keys(yon).forEach((x) => delete yon[x]); Object.assign(yon, sh); // buradan sonra yönetim sahibin oturumuyla
  }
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
  const bek = async () => (await iste('/yonetim/bulten', null, { Authorization: 'Bearer ' + A }))[1].liste;
  assert.equal((await iste('/yonetim/bulten', null, ip('4.4.4.4')))[0], 401);
  assert.equal((await bek()).length, 0);
  const g = await fetch(K + '/bulten/onay?k=' + bag); assert.equal(g.status, 200); assert(!(await g.text()).includes('NONCE')); assert.equal((await bek()).length, 0, 'bağlantıyı açmak onay sayılmamalı');
  const onayla = async (k, o = 'https://izmir.cloud') => (await fetch(K + '/bulten/onay', { method: 'POST', headers: { Origin: o }, body: new URLSearchParams({ k }) })).status;
  assert.equal(await onayla(bag, 'https://kotu.example'), 403); assert.equal(await onayla('x'.repeat(32)), 410); assert.equal(await onayla(bag), 200); assert.equal(await onayla(bag), 200);
  assert.deepEqual((await bek()).map((x) => x.posta), [P]);
  await iste('/bulten/kaydol', { posta: P, onay: true }, ip('3.3.3.3')); assert.equal(posta().length, 1, 'onaylı adrese yeniden ileti gitmemeli');
  assert.equal((await iste('/yonetim/bulten', { aktarilan: [P, 'yok@ornek.com'] }, { Authorization: 'Bearer ' + A }))[1].silinen, 1); assert.equal((await bek()).length, 0);
  for (let i = 0; i < 4; i++) await iste('/bulten/kaydol', { posta: 'b@ornek.com', onay: true }, ip('5.5.5.' + i));
  assert.equal(posta().filter((x) => x.kime === 'b@ornek.com').length, 3, 'bir adrese günde en çok üç ileti');
  for (let i = 0; i < 5; i++) await iste('/bulten/kaydol', { posta: `c${i}@ornek.com`, onay: true }, ip('6.6.6.6'));
  assert.equal((await iste('/bulten/kaydol', { posta: 'd@ornek.com', onay: true }, ip('6.6.6.6')))[0], 429);
  const y = await fetch(K + '/yonetim'); assert.equal(y.status, 200); assert(!(await y.text()).includes('NONCE'));
  console.log('Üyelik, sohbet, hatıra defteri ve bülten sınaması geçti.');
})().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { s.once('exit', () => fs.rmSync(kl, { recursive: true, force: true })); s.kill(); });
