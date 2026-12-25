// Küfür, reklam ve yasaklı kelime süzgeci. Kesin değildir: kaçanı üyeler bildirir, yönetici siler.
// Yöneticinin eklediği kelimeler panelden gelir. "ı" ile "i" ayrı tutulur; yoksa "sık sık" gibi masum sözler takılır.
'use strict';
const KOK = ['orospu', 'orosbu', 'siktir', 'sikeyim', 'sikerim', 'sikece', 'sikik', 'siktig', 'yarrak', 'yarrag', 'amcik', 'amcık', 'amınak', 'aminak', 'pezeve', 'kahpe', 'ibne', 'gavat', 'kaltak', 'yavsak', 'dalyarak', 'tasak', 'tassak', 'serefsiz', 'surtuk', 'fahise', 'fuck', 'bitch', 'motherf', 'asshole', 'nigg', 'whore'];
const TAM = new Set(['amk', 'amq', 'aq', 'amına', 'amını', 'yarak', 'yaragi', 'yaragı', 'pust', 'pustlar', 'sikis', 'sikisme', 'siktim', 'gotveren', 'gotlek', 'shit', 'cunt', 'pussy']);
const HAM = new Set(['göt', 'götü', 'götün', 'götüne', 'götünü', 'götler', 'piç', 'piçi', 'piçler', 'piçlik', 'piçin', 'oç']);
const REKLAM = ['bahis', 'casino', 'kazino', 'iddaa', 'escort', 'eskort', 'whatsapp', 'watsap', 'telegram', 'onlyfans'], REKLAM_SOZ = ['deneme bonus', 'takipci sat', 'hızlı para', 'hizli para', 'ek gelir', 'kredi verilir', 'evden kazan'];
const BAGLANTI = /https?:|www\.|\bt\.me\b|\b[\w-]+\.(com|net|org|tr|io|cc|ru|xyz|info|me|co|site|online|shop|bet|club|link)\b|\S+@\S+\.\S+/i, TELEFON = /(?:\+?\d[\s().-]?){10,}/;
const RAKAM = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' }, HARF = { ş: 's', ç: 'c', ğ: 'g', ö: 'o', ü: 'u', â: 'a', î: 'i', û: 'u' };

const kucuk = (s) => s.normalize('NFC').toLocaleLowerCase('tr').replace(/[013457@$!](?=\p{L})|(?<=\p{L})[013457@$](?=\p{L}|\b)/gu, (c) => RAKAM[c]).replace(/(\p{L})\1{2,}/gu, '$1');
const sade = (s) => s.replace(/[şçğöüâîû]/g, (c) => HARF[c]);
const kelimeler = (s) => {
  const k = s.match(/\p{L}+/gu) || [], ek = [];
  // "s i k t i r" ya da "s.i.k.t.i.r": yan yana en az üç tek harf birleştirilir
  let b = '';
  for (const x of k.concat('--')) { if (x.length === 1) b += x; else { if (b.length > 2) ek.push(b); b = ''; } }
  return k.concat(ek);
};
const duzle = (s) => kelimeler(sade(kucuk(s))).join(' ');

// null, "kufur", "reklam" ya da "yasak". yasaklar: [{ soz, bas }] (bas: kelimenin başı yeter)
function denetle(metin, yasaklar = []) {
  if (BAGLANTI.test(metin) || TELEFON.test(metin)) return 'reklam';
  const ham = kucuk(metin), duz = duzle(metin), l = duz.split(' ');
  if (l.some((k) => TAM.has(k) || KOK.some((x) => k.startsWith(x))) || kelimeler(ham).some((k) => HAM.has(k)) || /(^| )am[ıi]na (k|s|c)/.test(duz)) return 'kufur';
  if (l.some((k) => REKLAM.some((x) => k.startsWith(x))) || REKLAM_SOZ.some((x) => duz.includes(x))) return 'reklam';
  if (yasaklar.some((y) => (' ' + duz + ' ').includes(' ' + y.soz + (y.bas ? '' : ' ')))) return 'yasak';
  return null;
}
const ILETI = { kufur: 'Bu söz burada olmaz. Daha güzel anlatabilirsiniz.', reklam: 'Bağlantı, e-posta, telefon ve reklam yazılamaz.', yasak: 'Yazınızda bu sitede kullanılmayan bir söz var.' };
// Aramada büyük/küçük harf ve Türkçe harf ayrımı yapılmaz ("ı" da "i" sayılır)
const aranir = (s) => sade(String(s == null ? '' : s).normalize('NFC').toLocaleLowerCase('tr')).replace(/ı/g, 'i').trim();
module.exports = { denetle, duzle, aranir, ILETI };
