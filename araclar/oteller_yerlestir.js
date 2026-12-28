// Otelleri (js/oteller.js) haritadaki en yakın boş yere oturtur; var olan hiçbir yeri, yolu ya da rayı kıpırdatmaz.
// Çalıştırma: node araclar/oteller_yerlestir.js   Sonuç js/oteller.js içindeki YERLESIM bölümüne yazılır.
//             node araclar/oteller_yerlestir.js yeni   js/yeniyerler.js'tekiler için; oteller yerinde kalır, dolu sayılır.
// 1. Gerçek koordinat, haritanın "balık gözü" dönüşümünden geçer (araclar/cografya.py, cog).
// 2. Yakındaki simge yapıların yer değiştirmesi (konum - hedef) uzaklığa göre ağırlıklanıp eklenir.
// 3. Yapıların ayak izi, yollar, raylar, duraklar, iskeleler, tepeler ve kıyıyla çakışmayan en yakın dikdörtgen aranır.
const fs = require('fs'), vm = require('vm'), yol = require('path');
const kok = yol.join(__dirname, '..'), oku = (d) => fs.readFileSync(yol.join(kok, d), 'utf8');
const YENI = process.argv[2] === 'yeni', DOSYA = YENI ? 'js/yeniyerler.js' : 'js/oteller.js';
global.window = global;
global.IZ = {};
['mekanlar', 'veri', 'cografya', 'hatlar', 'cografya-dis'].forEach((d) => vm.runInThisContext(oku('js/' + d + '.js')));
if (YENI) vm.runInThisContext(oku('js/oteller.js'));
const C = IZ.COG, eskiler = IZ.YERLER.map((v) => ({ id: v.id, kucuk: v.kucuk, tur: v.tur, konum: C.konum[v.id] || v.konum }));
vm.runInThisContext(oku(DOSYA));

// Harita birimiyle taban ölçüsü (en, boy); üçüncü değer ön cephenin baktığı yer ('deniz' ya da bir yer kimliği), yoksa en yakın yol
const OLCU = {
  'buyuk-efes': [5.7, 4.2, 'ataturk-aniti'], 'eski-hilton': [3.0, 2.9], 'ege-palas': [2.3, 2.3], 'movenpick-izmir': [2.5, 2.3, 'ataturk-aniti'],
  'key-hotel': [2.6, 2.2], 'izmir-marriott': [2.6, 2.4], 'doubletree-izmir': [2.0, 2.3], 'kaya-izmir-termal': [5.4, 4.0],
  'altin-yunus': [5.6, 4.2, 'deniz'], 'swissotel-cesme': [4.8, 4.0, 'deniz'],
  // js/yeniyerler.js. 'kiyi': önü denizde, arkası karada; 'ada': bütünüyle denizde, yolu karaya bakar
  'ilk-kursun-aniti': [2.4, 2.2, 'saat-kulesi'], 'izmir-elektrik-fabrikasi': [4.8, 3.7], 'tmo-alsancak-silolari': [5.6, 2.5], 'tuzakoglu-un-fabrikasi': [4.4, 3.7], 'bomonti-nektar-bira-fabrikasi': [4.7, 4.1],
  'urla-karantina-adasi': [6.0, 4.2, 'ada'], 'camlik-buharli-lokomotif-muzesi': [4.9, 4.4], 'ildiri': [4.2, 3.8, 'kiyi', 1.2], 'ilica-plaji': [4.7, 3.6, 'kiyi', 0.2], 'alacati-sorf': [4.6, 3.9, 'kiyi', -0.7], 'cesme-marina': [4.6, 3.8, 'kiyi', -0.6], 'dalyankoy': [4.3, 3.7, 'kiyi', -0.2], 'akkum': [4.8, 4.0, 'teos'],
  'alacati-ot-festivali': [4.0, 3.5], 'germiyan': [3.8, 3.3], 'urla-sanat-sokagi': [3.9, 3.3], 'urla-bag-yolu': [4.3, 3.7], 'barbaros-koyu': [3.8, 3.4], 'necati-cumali-evi': [3.5, 3.2], 'seferihisar-cittaslow': [3.9, 3.5],
  'ayasuluk-kalesi': [4.2, 3.2], 'st-jean-bazilikasi': [4.8, 3.4], 'isa-bey-camii': [3.7, 3.6], 'artemis-tapinagi': [4.3, 3.0], 'efes-muzesi': [4.7, 2.8]
};
// Selçuk'ta Ayasuluk Tepesi çevresindeki beş yer balık gözünde bir birimin içine düşer; en yakın boş yere bırakılırlarsa gerçekteki dizilişleri bozulur.
// Bu yüzden yerleri elle verilir: [x, y, pusula, olcek]. pusula ön cephenin baktığı yöndür (0 kuzey, 90 doğu, 180 güney). Bu modellerde kuzey arkadadır,
// 180 gerçekteki yönü verir; müzenin ön cephesi güneydoğuya (135) bakar. Diziliş gerçektekini izler: batıdan doğuya Artemis, İsa Bey Camii, bazilika;
// bazilikanın hemen kuzeyinde kale. İstasyonun kuzeybatısındaki boşluk dar olduğu için dördü 0,8 boydadır. Müze kasabanın evleri arasındadır:
// bazilikanın altındaki boşluğa ancak 0,65 boyda sığıyor, orada da istasyonla Efes'in kapısı arasında kayboluyor.
// Araç bunlara yer aramaz, yalnız denetler: biri dolu yere düşer ya da ötekine değerse hiçbir şey yazmadan durur.
const ELLE = {
  'artemis-tapinagi': [62.85, -167.05, 180, 0.8], 'isa-bey-camii': [66.38, -167.05, 180, 0.8], 'st-jean-bazilikasi': [70.05, -167.05, 180, 0.8],
  'ayasuluk-kalesi': [70.4, -164.1, 180, 0.8], 'efes-muzesi': [74.3, -176.6, 135, 0.7]
};
function cog(enlem, boylam) {
  const x = (boylam - 27.1287) * 111.32 * Math.cos(38.4189 * Math.PI / 180), y = (enlem - 38.4189) * 110.57, r = Math.hypot(x, y), f = r < 1e-9 ? 0 : 46 * Math.log(1 + r) / r;
  return [x * f, y * f];
}
const uzak = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const parcaya = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };

// ---------- Dolu alanlar ----------
const izler = JSON.parse(oku('araclar/ayak-izi.json')), hucre = new Set();
Object.values(izler).forEach((l) => l.forEach((h) => hucre.add(h)));
const disYerler = eskiler.filter((v) => C.dis.konum[v.id] || !izler[v.id]); // dış ilçelerin yapıları daire sayılır
const MEYDAN = [[C.konum['ataturk-aniti'], 5.6], [C.konum['saat-kulesi'], 8]]; // taş döşeli meydanlar açık kalır
const butun = []; let parcalar = butun;
const yolEkle = (yollar, yari) => Object.keys(yollar).forEach((t) => yollar[t].forEach((z) => { for (let i = 1; i < z.length; i++) butun.push([z[i - 1], z[i], yari[t] || 0.6]); }));
yolEkle(C.yollar, { cadde: 0.72, sokak: 0.52, tramvay: 0.6, otoyol: 1.8, tren: 1.4, metro: 0.7 });
yolEkle(C.dis.yollar, { otoyol: 1.0, cadde: 0.75 });
const noktalar = C.istasyonlar.map((i) => [i[2], i[3], 1.5]).concat(C.iskeleler.map((i) => [i.x, i.y, 3.4]));
const arazi = C.arazi.satir.map((s) => { const r = []; s.replace(/(\d+)([a-l])/g, (_, n, k) => { for (let i = 0; i < +n; i++) r.push(k.charCodeAt(0) - 97); return ''; }); return r; });
const kod = (x, y) => { const s = arazi[Math.floor(y - C.arazi.y0)]; return s ? s[Math.floor(x - C.arazi.x0)] || 0 : 0; };
const icinde = (p, h) => { let c = false; for (let i = 0, j = h.length - 1; i < h.length; j = i++) if ((h[i][1] > p[1]) !== (h[j][1] > p[1]) && p[0] < (h[j][0] - h[i][0]) * (p[1] - h[i][1]) / (h[j][1] - h[i][1]) + h[i][0]) c = !c; return c; };
const disHalka = (ilce) => C.dis.parcalar.filter((p) => p.ad === ilce).map((p) => p.halka);

// Yeniler için: dış ilçelerdeki eski yapıların ölçülmüş ayak izi ve sayfanın kendi kıyı çizgisi (0,5 birimlik kareler)
const olcum = YENI ? JSON.parse(oku('araclar/ayak-izi-dis.json')) : null, disHucre = new Set(olcum ? Object.values(olcum.iz).flat() : []);
const disDolu = ([x, y]) => [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([i, j]) => disHucre.has(Math.floor((x + i) * 2) + ',' + Math.floor((y + j) * 2)));
const konan = YENI ? eskiler.filter((v) => v.tur === 'otel').map((v) => ({ konum: v.konum, olcu: OLCU[v.id][0] })) : [], sonuc = {}, elle = [];
function dolu(p, v) {
  if (v.dis) {
    const h = disHalka(v.ilce);
    if (!h.some((q) => icinde(p, q)) || h.some((q) => q.some((a, i) => parcaya(p, a, q[(i + 1) % q.length]) < (YENI ? 0.2 : 0.9)))) return true;
    if (YENI ? disDolu(p) || !karada(p) : disYerler.some((q) => uzak(p, q.konum) < 4.6)) return true;
  } else {
    if (IZ.COG.ilceler[kod(p[0], p[1]) - 1] === undefined) return true;
    for (let k = 0; k < 8; k++) if (!kod(p[0] + Math.cos(k * Math.PI / 4) * 1.2, p[1] + Math.sin(k * Math.PI / 4) * 1.2)) return true;
    for (const [i, j] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) if (hucre.has(Math.floor((p[0] + i) * 2) + ',' + Math.floor((p[1] + j) * 2))) return true;
    if (MEYDAN.some(([m, q]) => uzak(p, m) < (v.id === 'ilk-kursun-aniti' ? 4.2 : q))) return true; // İlk Kurşun Anıtı meydanın içindedir
    if (C.tepeler.some((t) => uzak(p, t) < t[2] * 0.95)) return true;
  }
  return parcalar.some(([a, b, r]) => parcaya(p, a, b) < r) || noktalar.some((n) => uzak(p, n) < n[2]);
}
// Dikdörtgenin içindeki örnek noktalar; (ux, uy) ön cephenin baktığı yön
function ornekler(x, y, w, d, ux, uy) {
  const l = [], n = Math.ceil(w / 0.4), m = Math.ceil(d / 0.4);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n - 0.5) * w, b = (j / m - 0.5) * d; l.push([x + uy * a + ux * b, y - ux * a + uy * b]); }
  return l;
}
// Kıyıya oturanlar ile ada: en yakın kıyı noktasına göre dizilir
const karada = ([x, y]) => { const k = olcum.kara, s = k.satir[Math.floor((y - k.y0) * 2)], c = s && s[Math.floor((x - k.x0) * 2)]; return c === undefined ? C.dis.parcalar.some((z) => icinde([x, y], z.halka)) : c === '1'; };
// zk: modelin kendi kıyı çizgisinin ortaya uzaklığı (önde +)
function kiyiyaKoy(v, W, D, bak, h, zk) {
  for (let r = 0; r <= 26; r += 0.3) for (let k = 0, n = Math.max(1, Math.round(r * 10)); k < n; k++) {
    const x = h[0] + Math.cos(k / n * 2 * Math.PI) * r, y = h[1] + Math.sin(k / n * 2 * Math.PI) * r;
    if (v.id === 'ilica-plaji' && x < -192) continue; // Ilıca, Çeşme merkezinin doğusundadır
    if (disDolu([x, y]) || noktalar.some((q) => uzak([x, y], q) < q[2] + W / 2 + (bak === 'ada' ? 1.8 : 0)) || konan.some((q) => uzak([x, y], q.konum) < (W + q.olcu) / 2 + 0.2)) continue;
    let en = null;
    for (let q = 0; q < 48; q++) {
      const a = q * Math.PI / 24, c = Math.cos(a), s = Math.sin(a), nokta = (o, i) => [x + c * i - s * o, y + s * i + c * o];
      if (bak === 'ada') { if (!karada(nokta(0, 4.0)) || !karada(nokta(0, 4.6)) || karada(nokta(0, 2.4)) || ornekler(x, y, 6.2, 4.4, c, s).some((p) => karada(p) || disDolu(p))) continue; return { x, y, a, r }; }
      let puan = 0;
      for (const o of [-0.45, -0.2, 0, 0.2, 0.45]) { puan += karada(nokta(o * W, zk - 0.5)) + karada(nokta(o * W, -D / 2 + 0.2)) + !karada(nokta(o * W, zk + 0.7)) + !karada(nokta(o * W, D / 2)) + !karada(nokta(o * W, D / 2 + 1.5)); }
      if (puan < 24 || (en && en.puan >= puan)) continue;
      if (!disHalka(v.ilce).some((q) => icinde(nokta(0, -D / 2), q)) || ornekler(x, y, W, D + 0.6, c, s).some((p) => disDolu(p) || parcalar.some(([a, b, q]) => parcaya(p, a, b) < q * 0.8))) continue;
      en = { x, y, a, r, puan };
    }
    if (en) return en;
  }
  return null;
}
const ONCE = (v) => (v.id === 'cesme-marina' ? 2 : /kiyi|ada/.test(OLCU[v.id][2]) ? 1 : 0);
(YENI ? IZ.YENIYERLER.slice().sort((a, b) => ONCE(b) - ONCE(a)) : IZ.OTELLER).forEach((v) => { // listedeki sırayla: önce simge oteller (yenilerde kıyıdakiler) yer seçer
  const g = v.gercek, h = cog(g[0], g[1]), [W, D, bak] = OLCU[v.id];
  if (ELLE[v.id]) {
    const [x, y, pusula, k] = ELLE[v.id], a = (90 - pusula) * Math.PI / 180, kutu = { id: v.id, x, y, w: W * k, d: D * k, c: Math.cos(a), s: Math.sin(a) };
    const icte = (p, q) => { const dx = p[0] - q.x, dy = p[1] - q.y; return Math.abs(dx * q.s - dy * q.c) <= q.w / 2 + 0.25 && Math.abs(dx * q.c + dy * q.s) <= q.d / 2 + 0.25; };
    const ornek = (q) => ornekler(q.x, q.y, q.w, q.d, q.c, q.s);
    parcalar = butun.filter(([p, q]) => parcaya([x, y], p, q) < 22);
    if (ornek(kutu).some((p) => dolu(p, v))) throw new Error('ELLE: ' + v.id + ' dolu bir yere düşüyor');
    const degen = elle.find((q) => ornek(kutu).some((p) => icte(p, q)) || ornek(q).some((p) => icte(p, kutu))) || konan.find((q) => !q.elle && uzak([x, y], q.konum) < (Math.max(kutu.w, kutu.d) + q.olcu) / 2 + 0.3);
    if (degen) throw new Error('ELLE: ' + v.id + ' başka bir yere değiyor: ' + (degen.id || degen.konum));
    elle.push(kutu);
    konan.push({ konum: [x, y], olcu: kutu.w, elle: true });
    sonuc[v.id] = { konum: [x, y], donus: +Math.atan2(kutu.c, -kutu.s).toFixed(2), olcek: k };
    console.log(v.id.padEnd(20), 'elle', sonuc[v.id].konum.join(','), 'pusula', pusula, 'ölçek', k);
    return;
  }
  let kx = 0, ky = 0, t = 0;
  if (!v.dis) eskiler.forEach((q) => { const e = !q.kucuk && C.hedef[q.id]; if (!e) return; const a = 1 / (2 + uzak(h, e)) ** 3; kx += (q.konum[0] - e[0]) * a; ky += (q.konum[1] - e[1]) * a; t += a; });
  const ist = t ? [h[0] + kx / t, h[1] + ky / t] : h;
  parcalar = butun.filter(([a, b]) => parcaya(ist, a, b) < 22);
  if (bak === 'kiyi' || bak === 'ada') {
    parcalar = butun.filter(([a, b]) => parcaya(h, a, b) < 34);
    let q = null, kq = 1; // yer uzaksa küçülerek yakına sığmayı dener
    for (const k of bak === 'ada' ? [1] : [1, 0.85, 0.72]) { const z = kiyiyaKoy(v, W * k, D * k, bak, h, (OLCU[v.id][3] || 0) * k); if (z && (!q || z.r + (1 - k) * 8 < q.r + (1 - kq) * 8)) { q = z; kq = k; } }
    if (!q) { console.log('KIYI YOK', v.id, h); return; }
    konan.push({ konum: [q.x, q.y], olcu: W * kq });
    sonuc[v.id] = { konum: [+q.x.toFixed(1), +q.y.toFixed(1)], donus: +Math.atan2(Math.cos(q.a), -Math.sin(q.a)).toFixed(2), olcek: kq };
    console.log(v.id.padEnd(20), 'istenen', h.map((z) => z.toFixed(1)).join(','), 'konan', sonuc[v.id].konum.join(','), 'kayma', q.r.toFixed(1), 'kıyıda, ölçek', kq);
    return;
  }
  let en = null;
  // Yer dar ise model biraz küçülür; her küçülme 2 birimlik kaymaya eşdeğer ceza alır
  for (const [no, k0] of [1, 0.9, 0.8, 0.7].entries()) { const w = W * k0, d = D * k0; for (let r = 0; r <= (v.dis ? 22 : 15) && !(en && en.p < r + no * 2); r += 0.3) for (let k = 0, n = Math.max(1, Math.round(r * 14)); k < n; k++) {
    const x = ist[0] + Math.cos(k / n * 2 * Math.PI) * r, y = ist[1] + Math.sin(k / n * 2 * Math.PI) * r;
    if (dolu([x, y], v) || konan.some((q) => uzak([x, y], q.konum) < (Math.max(w, d) + q.olcu) / 2 + 0.3)) continue;
    // Ön cephe: istenen yere ya da en yakın yola bakar
    let hx, hy;
    if (C.konum[bak]) [hx, hy] = C.konum[bak];
    else if (bak === 'deniz') { let e = 99; for (let q = 0; q < 32; q++) for (let s = 1; s < 12 && s < e; s += 0.5) { const p = [x + Math.cos(q * Math.PI / 16) * s, y + Math.sin(q * Math.PI / 16) * s]; if (!C.dis.parcalar.some((z) => icinde(p, z.halka))) { e = s; [hx, hy] = p; } } } else {
      let e = 99;
      parcalar.forEach(([a, b]) => { const u = parcaya([x, y], a, b); if (u < e && u > 0.01) { e = u; const dx = b[0] - a[0], dy = b[1] - a[1], q = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); hx = a[0] + dx * q; hy = a[1] + dy * q; } });
    }
    if (hx === undefined) continue;
    const a0 = Math.atan2(hy - y, hx - x);
    for (const sap of [0, 12, -12, 24, -24, 40, -40, 60, -60, 90, -90]) {
      const p = r + no * 2 + Math.abs(sap) * 0.02, a = a0 + sap * Math.PI / 180;
      if (en && en.p <= p) break;
      if (!ornekler(x, y, w, d, Math.cos(a), Math.sin(a)).some((q) => dolu(q, v))) en = { p, r, sap, x, y, a, k0, w };
    }
  } }
  if (!en) { console.log('YER YOK', v.id, ist); return; }
  konan.push({ konum: [en.x, en.y], olcu: en.w });
  sonuc[v.id] = { konum: [+en.x.toFixed(1), +en.y.toFixed(1)], donus: +Math.atan2(Math.cos(en.a), -Math.sin(en.a)).toFixed(2), olcek: en.k0 };
  console.log(v.id.padEnd(20), 'istenen', ist.map((q) => q.toFixed(1)).join(','), 'konan', sonuc[v.id].konum.join(','), 'kayma', en.r.toFixed(1), 'sapma', en.sap, 'ölçek', en.k0);
});

// ---------- En yakın duraklar: gerçek uzaklık (metre), her taşıt türünden bir tane (araclar/cografya.py ile aynı kural) ----------
const acik = (d) => oku('araclar/acikveri/' + d).replace(/^\uFEFF/, ''), baslik = (s) => s.trim().toLocaleLowerCase('tr').replace(/(^|\s)(\S)/g, (_, a, b) => a + b.toLocaleUpperCase('tr'));
const duraklar = JSON.parse(acik('metro-istasyonlar.json')).map((o) => ['metro', baslik(o.ISTASYON_ADI), +o.ENLEM, +o.BOYLAM])
  .concat(JSON.parse(acik('izban-istasyonlar.json')).map((o) => ['tren', o.IstasyonAdi.trim(), +o.Enlem, +o.Boylam]))
  .concat(JSON.parse(acik('iskeleler-api.json')).filter((o) => o.AktifMi !== false).map((o) => ['vapur', baslik(o.Adi), +o.Enlem, +o.Boylam]));
['tramvay-konak.csv', 'tramvay-karsiyaka.csv'].forEach((d) => acik(d).split(/\r?\n/).slice(1).forEach((s) => { const h = s.split(';'); if (h.length > 2) duraklar.push(['tramvay', h[0].trim(), +h[1].replace(',', '.'), +h[2].replace(',', '.')]); }));
(YENI ? IZ.YENIYERLER : IZ.OTELLER).forEach((v) => {
  if (!sonuc[v.id]) return;
  const l = duraklar.map(([t, ad, e, b]) => [t, ad, Math.round(Math.hypot((b - v.gercek[1]) * 87219, (e - v.gercek[0]) * 110570))]).filter((d) => d[2] <= 1600).sort((a, b) => a[2] - b[2]);
  sonuc[v.id].duraklar = l.filter((d, i) => l.findIndex((q) => q[0] === d[0]) === i).slice(0, 3);
});

const dosya = yol.join(kok, DOSYA), metin = oku(DOSYA), sinir = /(\/\/ <YERLESIM>[^\n]*\n)[\s\S]*?(\n *\/\/ <\/YERLESIM>)/;
if (!sinir.test(metin)) throw new Error(DOSYA + ' içinde YERLESIM işaretleri yok');
fs.writeFileSync(dosya, metin.replace(sinir, (_, a, b) => a + '  const YERLESIM = {\n' + Object.keys(sonuc).map((k) => "    '" + k + "': { konum: [" + sonuc[k].konum.join(', ') + '], donus: ' + sonuc[k].donus + ', olcek: ' + sonuc[k].olcek + (sonuc[k].duraklar.length ? ', duraklar: ' + JSON.stringify(sonuc[k].duraklar).replace(/"/g, "'").replace(/,/g, ', ') : '') + ' }').join(',\n') + '\n  };' + b));
