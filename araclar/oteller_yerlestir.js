// Otelleri (js/oteller.js) haritadaki en yakın boş yere oturtur; var olan hiçbir yeri, yolu ya da rayı kıpırdatmaz.
// Çalıştırma: node araclar/oteller_yerlestir.js   Sonuç js/oteller.js içindeki YERLESIM bölümüne yazılır.
// 1. Gerçek koordinat, haritanın "balık gözü" dönüşümünden geçer (araclar/cografya.py, cog).
// 2. Yakındaki simge yapıların yer değiştirmesi (konum - hedef) uzaklığa göre ağırlıklanıp eklenir.
// 3. Yapıların ayak izi, yollar, raylar, duraklar, iskeleler, tepeler ve kıyıyla çakışmayan en yakın dikdörtgen aranır.
const fs = require('fs'), vm = require('vm'), yol = require('path');
const kok = yol.join(__dirname, '..'), oku = (d) => fs.readFileSync(yol.join(kok, d), 'utf8');
global.window = global;
global.IZ = {};
['mekanlar', 'veri', 'cografya', 'hatlar', 'cografya-dis'].forEach((d) => vm.runInThisContext(oku('js/' + d + '.js')));
const C = IZ.COG, eskiler = IZ.YERLER.map((v) => ({ id: v.id, kucuk: v.kucuk, konum: C.konum[v.id] || v.konum }));
vm.runInThisContext(oku('js/oteller.js'));

// Harita birimiyle taban ölçüsü (en, boy); üçüncü değer ön cephenin baktığı yer ('deniz' ya da bir yer kimliği), yoksa en yakın yol
const OLCU = {
  'buyuk-efes': [5.7, 4.2, 'ataturk-aniti'], 'eski-hilton': [3.0, 2.9], 'ege-palas': [2.3, 2.3], 'movenpick-izmir': [2.5, 2.3, 'ataturk-aniti'],
  'key-hotel': [2.6, 2.2], 'izmir-marriott': [2.6, 2.4], 'doubletree-izmir': [2.0, 2.3], 'kaya-izmir-termal': [5.4, 4.0],
  'altin-yunus': [5.6, 4.2, 'deniz'], 'swissotel-cesme': [4.8, 4.0, 'deniz']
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

const konan = [], sonuc = {};
function dolu(p, v) {
  if (v.dis) {
    const h = disHalka(v.ilce);
    if (!h.some((q) => icinde(p, q)) || h.some((q) => q.some((a, i) => parcaya(p, a, q[(i + 1) % q.length]) < 0.9))) return true;
    if (disYerler.some((q) => uzak(p, q.konum) < 4.6)) return true;
  } else {
    if (IZ.COG.ilceler[kod(p[0], p[1]) - 1] === undefined) return true;
    for (let k = 0; k < 8; k++) if (!kod(p[0] + Math.cos(k * Math.PI / 4) * 1.2, p[1] + Math.sin(k * Math.PI / 4) * 1.2)) return true;
    for (const [i, j] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) if (hucre.has(Math.floor((p[0] + i) * 2) + ',' + Math.floor((p[1] + j) * 2))) return true;
    if (MEYDAN.some(([m, q]) => uzak(p, m) < q)) return true;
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
IZ.OTELLER.forEach((v) => { // listedeki sırayla: önce simge oteller yer seçer
  const g = v.gercek, h = cog(g[0], g[1]), [W, D, bak] = OLCU[v.id];
  let kx = 0, ky = 0, t = 0;
  if (!v.dis) eskiler.forEach((q) => { const e = !q.kucuk && C.hedef[q.id]; if (!e) return; const a = 1 / (2 + uzak(h, e)) ** 3; kx += (q.konum[0] - e[0]) * a; ky += (q.konum[1] - e[1]) * a; t += a; });
  const ist = t ? [h[0] + kx / t, h[1] + ky / t] : h;
  parcalar = butun.filter(([a, b]) => parcaya(ist, a, b) < 22);
  let en = null;
  // Yer dar ise model biraz küçülür; her küçülme 2 birimlik kaymaya eşdeğer ceza alır
  for (const [no, k0] of [1, 0.9, 0.8, 0.7].entries()) { const w = W * k0, d = D * k0; for (let r = 0; r <= 15 && !(en && en.p < r + no * 2); r += 0.3) for (let k = 0, n = Math.max(1, Math.round(r * 14)); k < n; k++) {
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
IZ.OTELLER.forEach((v) => {
  if (!sonuc[v.id]) return;
  const l = duraklar.map(([t, ad, e, b]) => [t, ad, Math.round(Math.hypot((b - v.gercek[1]) * 87219, (e - v.gercek[0]) * 110570))]).filter((d) => d[2] <= 1600).sort((a, b) => a[2] - b[2]);
  sonuc[v.id].duraklar = l.filter((d, i) => l.findIndex((q) => q[0] === d[0]) === i).slice(0, 3);
});

const dosya = yol.join(kok, 'js/oteller.js'), metin = oku('js/oteller.js'), sinir = /(\/\/ <YERLESIM>[^\n]*\n)[\s\S]*?(\n *\/\/ <\/YERLESIM>)/;
if (!sinir.test(metin)) throw new Error('js/oteller.js içinde YERLESIM işaretleri yok');
fs.writeFileSync(dosya, metin.replace(sinir, (_, a, b) => a + '  const YERLESIM = {\n' + Object.keys(sonuc).map((k) => "    '" + k + "': { konum: [" + sonuc[k].konum.join(', ') + '], donus: ' + sonuc[k].donus + ', olcek: ' + sonuc[k].olcek + (sonuc[k].duraklar.length ? ', duraklar: ' + JSON.stringify(sonuc[k].duraklar).replace(/"/g, "'").replace(/,/g, ', ') : '') + ' }').join(',\n') + '\n  };' + b));
