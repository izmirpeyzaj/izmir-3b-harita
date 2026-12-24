// İzmir'in o anki havası: Open-Meteo'dan 15 dakikada bir, bütün ziyaretçiler için tek istek. Ziyaretçinin adresi dışarı gitmez.
'use strict';
const ADRES = process.env.HAVA_ADRES || 'https://api.open-meteo.com/v1/forecast?latitude=38.42&longitude=27.14&current=temperature_2m,weather_code,cloud_cover&timezone=Europe%2FIstanbul';
const TAZE = 15 * 60000, ESKI = 2 * 3600000; // iki saatten eski bilgi gösterilmez
let son = null, denendi = 0, suren = null;
async function cek() {
  denendi = Date.now();
  try {
    const y = await fetch(ADRES, { signal: AbortSignal.timeout(6000) }), c = y.ok ? (await y.json()).current : null;
    if (c && [c.weather_code, c.cloud_cover, c.temperature_2m].every(Number.isFinite)) son = { kod: c.weather_code, bulut: c.cloud_cover, derece: c.temperature_2m, an: Date.now() };
  } catch (e) { /* bir sonraki denemede */ }
}
module.exports = async function hava() {
  if (Date.now() - denendi > (son ? TAZE : 60000) && !suren) suren = cek().finally(() => { suren = null; });
  if (!son && suren) await suren;
  return son && Date.now() - son.an < ESKI ? { kod: son.kod, bulut: son.bulut, derece: son.derece } : { kod: null };
};
