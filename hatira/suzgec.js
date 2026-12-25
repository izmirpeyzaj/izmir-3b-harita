// Küfür, reklam ve yasaklı kelime süzgeci. Kesin değildir: kaçanı üyeler bildirir, yönetici siler.
// Yöneticinin eklediği kelimeler panelden gelir. "ı" ile "i" ayrı tutulur; yoksa "sık sık" gibi masum sözler takılır.
'use strict';
const KOK = ['orospu', 'orosbu', 'siktir', 'sikeyim', 'sikerim', 'sikece', 'sikik', 'siktig', 'yarrak', 'yarrag', 'amcik', 'amcık', 'amınak', 'aminak', 'pezeve', 'kahpe', 'ibne', 'gavat', 'kaltak', 'yavsak', 'dalyarak', 'tasak', 'tassak', 'serefsiz', 'surtuk', 'fahise', 'fuck', 'bitch', 'motherf', 'asshole', 'nigg', 'whore'];
const TAM = new Set(['amk', 'amq', 'aq', 'amına', 'amını', 'yarak', 'yaragi', 'yaragı', 'pust', 'pustlar', 'sikis', 'sikisme', 'siktim', 'gotveren', 'gotlek', 'shit', 'cunt', 'pussy']);
const HAM = new Set(['göt', 'götü', 'götün', 'götüne', 'götünü', 'götler', 'piç', 'piçi', 'piçler', 'piçlik', 'piçin', 'oç']);
const REKLAM = ['bahis', 'casino', 'kazino', 'iddaa', 'escort', 'eskort', 'whatsapp', 'watsap', 'telegram', 'onlyfans'], REKLAM_SOZ = ['deneme bonus', 'takipci sat', 'hızlı para', 'hizli para', 'ek gelir', 'kredi verilir', 'evden kazan'];
// İletişim bilgisi: e-posta, web adresi, telefon. "ali (at) gmail nokta com" ve "0 5 3 2 ..." gibi kaçamaklar da yakalanır.
const UZANTI = 'com|net|org|edu|gov|tr|io|cc|ru|xyz|info|me|co|site|online|shop|store|bet|club|link|app|dev|pro|tv|eu|uk|blog|live|web|ly|gg|vip|win|page|tech|cloud|ist|istanbul';
const WEB = [
  /h(tt|xx)ps?\b\s*:|www\s*\./, new RegExp('[\\p{L}\\p{N}_-]\\.(' + UZANTI + ')(?![\\p{L}\\p{N}])', 'u'),
  /[\p{L}\p{N}_-]\s*[[({]?\s*(?:\bnokta\b|\bdot\b)\s*[\])}]?\s*(com|net|org|info|co|tr)(?![\p{L}\p{N}])/u, /[\p{L}\p{N}_-](\s+\.\s*|\.\s+)(com|org)(?![\p{L}\p{N}])/u
];
const EPOSTA = [
  /\S@\S+\.\S/, /[\p{L}\p{N}]\s*[[({]\s*(at|et)\s*[\])}]\s*[\p{L}\p{N}]/u, /[\w.]\s*@\s*[\w-]+\s*\.\s*\w{2}/, /(?<!\p{L})(gmail|hotmail|outlook|icloud|protonmail)(?!\p{L}{4})/u
];
// E-posta serbestken adresin "gmail.com" bölümü web adresi sayılmasın
const POSTA_SOZ = /\S+\s*(?:@|[[({]\s*(?:at|et)\s*[\])}])\s*[\w-]+(?:\s*(?:\.|[[({]?\s*(?:nokta|dot)\s*[\])}]?)\s*[a-z]{2,})+/g;
const TELEFON = [ // aralara boşluk, tire, nokta, parantez konsa da; yıl ve tarih yazmak serbest
  /(?<!\d)(?:(?:\+|00)?90@*|0@*)[2-58](?:@*\d){9}/, /(?<!\d)5\d\d@*\d{3}@*\d{2}@*\d{2}(?!\d)/, /(?<!\d)5(?:@{1,3}\d){9}(?!\d)/, /\+\d(?:@*\d){7}/, /\d{10}/,
  /(?<!\d)[2-9]\d{2}[ .-]\d{2}[ .-]\d{2}(?!\d)/, /(?<!\d)444[ .-]?\d[ .-]?\d{3}(?!\d)/, /(?<!\d)444[ .-]?\d{2}[ .-]?\d{2}(?!\d)/
].map((r) => new RegExp(r.source.replaceAll('@', '[\\s().\\-_/*,+]')));
const SAYI = /(?<!\p{L})(sifir|zero)(\s+(sifir|bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|yirmi|otuz|kirk|elli|altmis|yetmis|seksen|doksan|yuz)){6}/u;
// null, "eposta", "web" ya da "telefon"
function iletisim(m, kapali) {
  const t = aranir(m.normalize('NFKC').replace(/[\ufe0f\u20e3]/g, '')), r = t.replace(/o(?=\s?\d)|(?<=\d)o/g, '0');
  if (!kapali.has('eposta') && EPOSTA.some((x) => x.test(t))) return 'eposta';
  if (!kapali.has('web')) { const w = kapali.has('eposta') ? t.replace(POSTA_SOZ, ' ') : t; if (WEB.some((x) => x.test(w))) return 'web'; }
  return !kapali.has('telefon') && (TELEFON.some((x) => x.test(r)) || SAYI.test(t)) ? 'telefon' : null;
}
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

// null ya da KURALLAR'dan biri. yasaklar: [{ soz, bas }] (bas: kelimenin başı yeter); kapali: site sahibinin panelden kapattığı kurallar
const KURALLAR = ['kufur', 'reklam', 'eposta', 'web', 'telefon', 'yasak'];
function denetle(metin, yasaklar = [], kapali = new Set()) {
  const b = iletisim(metin, kapali);
  if (b) return b;
  const ham = kucuk(metin), duz = duzle(metin), l = duz.split(' ');
  if (!kapali.has('kufur') && (l.some((k) => TAM.has(k) || KOK.some((x) => k.startsWith(x))) || kelimeler(ham).some((k) => HAM.has(k)) || /(^| )am[ıi]na (k|s|c)/.test(duz))) return 'kufur';
  if (!kapali.has('reklam') && (l.some((k) => REKLAM.some((x) => k.startsWith(x))) || REKLAM_SOZ.some((x) => duz.includes(x)))) return 'reklam';
  if (!kapali.has('yasak') && yasaklar.some((y) => (' ' + duz + ' ').includes(' ' + y.soz + (y.bas ? '' : ' ')))) return 'yasak';
  return null;
}
const ILETI = { kufur: 'Bu söz burada olmaz. Daha güzel anlatabilirsiniz.', reklam: 'Reklam yazılamaz.', eposta: 'E-posta adresi paylaşılamaz.', web: 'Web adresi paylaşılamaz.', telefon: 'Telefon numarası paylaşılamaz.', yasak: 'Yazınızda bu sitede kullanılmayan bir söz var.' };
// Aramada büyük/küçük harf ve Türkçe harf ayrımı yapılmaz ("ı" da "i" sayılır)
const aranir = (s) => sade(String(s == null ? '' : s).normalize('NFC').toLocaleLowerCase('tr')).replace(/ı/g, 'i').trim();
// Yıldızlanacak kelimeleri önerir: yazı süzgeçten geçene dek takılan en kısa kelime dizisi bulunup işaretlenir.
// Kelimeler boşlukla ayrılır; dönen sayılar onların sırasıdır. Son karar yöneticinindir.
const parcala = (m) => m.split(/(\s+)/);
const yildizla = (m, sira) => { const s = new Set(sira); return parcala(m).map((k, i) => (i % 2 || !k || !s.has(i / 2) ? k : '***')).join(''); };
function maskeOner(metin, suz) {
  const n = Math.ceil(parcala(metin).length / 2), sec = [], p = parcala(metin);
  const parca = (a, b) => suz(p.slice(a * 2, b * 2 + 1).map((k, i) => (i % 2 || !sec.includes(a + i / 2) ? k : '***')).join(''));
  for (let tur = 0; tur < 40 && parca(0, n - 1); tur++) {
    let a = 0, b = n - 1;
    for (let x = 0, y = b; x <= y;) { const o = (x + y) >> 1; if (parca(0, o)) { b = o; y = o - 1; } else x = o + 1; }
    for (let x = 0, y = b; x <= y;) { const o = (x + y) >> 1; if (parca(o, b)) { a = o; x = o + 1; } else y = o - 1; }
    const yeni = []; for (let i = a; i <= b; i++) if (!sec.includes(i)) yeni.push(i);
    if (!yeni.length) break;
    sec.push(...yeni);
  }
  return sec.sort((a, b) => a - b);
}
module.exports = { denetle, parcala, yildizla, maskeOner, KURALLAR, duzle, aranir, ILETI };
