// "İzmir'de şu an": nöbetçi eczaneler, günün vapurları ve barajlar. Büyükşehir Belediyesi'nin açık verisinden (CC BY 4.0)
// bütün ziyaretçiler için tek istekle alınır; ziyaretçinin adresi dışarı gitmez. Kaynak susarsa son bilgi, süresi dolana dek verilir.
'use strict';
const A = process.env.SIMDI_ADRES || 'https://openapi.izmir.bel.tr/api', B = process.env.SIMDI_BARAJ || 'https://acikveriwapi.izmir.bel.tr/AcikVeriIzsuApi/DamWaterStatus';
const DK = 60000, SA = 60 * DK, GUN = 24 * SA;
const ISKELE = { 1: 'Konak', 2: 'Karşıyaka', 3: 'Bostanlı', 4: 'Pasaport', 5: 'Alsancak', 6: 'Göztepe', 7: 'Üçkuyular', 1019: 'Karantina' };
// Nöbet bölgesi → ilçe (belediye bölge adını verir, ilçeyi vermez)
const ILCE = Object.fromEntries(Object.entries({
  Aliağa: [51, 76], Balçova: [6, 116], Bayındır: [53], Bayraklı: [9, 26, 117], Bergama: [54], Beydağ: [55], Bornova: [4, 10, 11, 12, 16, 39, 101, 106], Buca: [15, 23, 45, 46, 50], Çeşme: [19], Çiğli: [17], Dikili: [61, 89],
  Foça: [62, 63], Gaziemir: [22, 48], Güzelbahçe: [28], Karabağlar: [7, 14, 32, 44, 102], Karaburun: [64, 65], Karşıyaka: [77, 78, 79, 80], Kemalpaşa: [66], Kınık: [67], Kiraz: [68], Konak: [20, 25, 42, 43, 82, 83, 84, 103],
  Menderes: [58], Menemen: [69, 107], Narlıdere: [37], Ödemiş: [70], Seferihisar: [71, 111, 112], Selçuk: [72], Tire: [74], Torbalı: [52, 75], Urla: [109, 119, 120]
}).flatMap(([ad, l]) => l.map((id) => [id, ad])));
const temiz = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const al = async (adres) => { const y = await fetch(adres, { signal: AbortSignal.timeout(9000) }); if (!y.ok) throw new Error(String(y.status)); return y.json(); };
const yerel = (t) => new Date(t + 3 * SA).toISOString(); // Türkiye saati, UTC+3

// taze: bu süreden önce yeniden sorulmaz. omur: bundan eski bilgi gösterilmez
function kaynak(taze, omur, cek) {
  let deger = null, an = 0, denendi = 0, suren = null;
  return async (zorla) => { // zorla: eldeki bilgi artık geçmiyor, dakikada bir yeniden sorulur
    const t = Date.now(), sure = deger && deger.eksik ? Math.min(taze, 10 * DK) : taze;
    if (!suren && t - denendi > (deger && t - an < sure && !zorla ? sure : DK)) { denendi = t; suren = cek().then((d) => { if (d) { deger = d; an = Date.now(); } }, () => { /* bir sonraki denemede */ }).finally(() => { suren = null; }); }
    if (suren && (zorla || !(deger && t - an < omur))) await suren;
    return deger && Date.now() - an < omur ? deger : null;
  };
}

const nobetler = new Map(); // liste her gün 08.00'de değişir; sabaha dek bir önceki geçerlidir
const eczaneAl = kaynak(20 * DK, 26 * SA, async () => {
  const l = (await al(A + '/ibb/nobetcieczaneler')).map((x) => ({
    ad: temiz(x.Adi, 60), adres: temiz(x.Adres, 140), tel: temiz(x.Telefon, 20).replace(/\D/g, ''), ilce: ILCE[x.BolgeId] || '', bolge: temiz(x.Bolge, 40), not: temiz(x.BolgeAciklama, 80),
    k: [Number(x.LokasyonX), Number(x.LokasyonY)], bas: temiz(x.Tarih, 19) // kaynakta X enlem, Y boylamdır
  })).filter((x) => x.ad && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(x.bas));
  if (!l.length) return null;
  l.forEach((x) => { if (!(x.k[0] > 37 && x.k[0] < 40 && x.k[1] > 25 && x.k[1] < 29)) delete x.k; if (!/^0?\d{10}$/.test(x.tel)) delete x.tel; if (!x.not) delete x.not; });
  for (const b of new Set(l.map((x) => x.bas))) nobetler.set(b, l.filter((x) => x.bas === b).map(({ bas, ...x }) => x));
  [...nobetler.keys()].sort().slice(0, -3).forEach((b) => nobetler.delete(b));
  return true;
});
async function eczane() {
  if (!await eczaneAl()) return null;
  const gecen = () => { const simdi = yerel(Date.now()).slice(0, 19); return [...nobetler.keys()].sort().filter((x) => x <= simdi && Date.parse(simdi) - Date.parse(x) < GUN).pop(); };
  if (!gecen()) await eczaneAl(true); // 08.00'de liste değişti
  const uygun = gecen() || [...nobetler.keys()].sort().find((x) => x > yerel(Date.now()).slice(0, 19));
  return uygun ? { bas: uygun.slice(0, 16), liste: nobetler.get(uygun) } : null;
}

const gunler = new Map();
async function vapur() {
  const y = yerel(Date.now()).slice(0, 10), gun = new Date(y + 'T00:00:00Z').getUTCDay() || 7; // 1 pazartesi, 7 pazar
  if (!gunler.has(y)) {
    gunler.clear();
    gunler.set(y, kaynak(4 * SA, 20 * SA, async () => {
      let eksik = false; // yanıt vermeyen iskele listeye girmez, ötekiler görünür; on dakika sonra yeniden sorulur
      const l = await Promise.all(Object.entries(ISKELE).map(async ([id, ad]) => {
        const y = await al(`${A}/izdeniz/iskelesefersaatleri/${id}/${gun}`).catch(() => { eksik = true; });
        const s = ((y || {}).seferler || []).filter((x) => x.IptalMi !== true && /^\d\d:\d\d/.test(x.KalkisSaati) && x.KalkisSaati >= '05'); // gece yarısından sonrakilerin hangi güne yazıldığı belirsiz
        return [ad, s.map((x) => [x.KalkisSaati.slice(0, 5), (x.VarisYerleri || []).map((v) => temiz(v.iskeleAdi, 30)).filter((v) => v !== ad), ...(x.arabaliVapurSeferi ? [1] : [])]).filter((x) => x[1].length)];
      }));
      return l.some((x) => x[1].length) ? { gun: y, iskele: Object.fromEntries(l.filter((x) => x[1].length)), ...(eksik ? { eksik } : {}) } : null;
    }));
  }
  return gunler.get(y)();
}

const baraj = kaynak(3 * SA, 3 * GUN, async () => {
  const d = await al(B), l = (d.data || []).filter((x) => Number.isFinite(x.occupancyRate) && x.damWellFacility).map((x) => [temiz(x.damWellFacility.name, 40), x.occupancyRate]);
  return l.length && /^\d{4}-\d\d-\d\d$/.test(d.date) ? { gun: d.date, liste: l } : null;
});

module.exports = async () => { const [e, v, b] = await Promise.all([eczane(), vapur(), baraj()]); return { eczane: e, vapur: v, baraj: b }; };
