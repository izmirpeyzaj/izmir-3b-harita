// İzmirlinin kullandığı semt ve yer adları: aramada ve hatıra yazarken geçerler. Her satır: ad, ilçe, haritada en yakın yer (uçulacak yer).
(function () {
  'use strict';
  window.IZ = window.IZ || {};
  IZ.SEMTLER = [
    ['Alaybey', 'Karşıyaka', 'karsiyaka-iskele'], ['Soğukkuyu', 'Karşıyaka', 'zubeyde-hanim'], ['Nergiz', 'Karşıyaka', 'zubeyde-hanim'], ['Bahariye', 'Karşıyaka', 'zubeyde-hanim'], ['Donanmacı', 'Karşıyaka', 'karsiyaka-carsisi'], ['Mavişehir', 'Karşıyaka', 'mavibahce'], ['Atakent', 'Karşıyaka', 'mavibahce'],
    ['Punta', 'Konak', 'alsancak-gari'], ['Gündoğdu', 'Konak', 'birinci-kordon'], ['Kahramanlar', 'Konak', 'kulturpark'], ['Dokuz Eylül Meydanı', 'Konak', 'basmane-gari'], ['Kapılar', 'Konak', 'basmane-gari'], ['Altınpark', 'Konak', 'basmane-gari'], ['Oteller Sokağı', 'Konak', 'basmane-gari'], ['Tilkilik', 'Konak', 'agora'], ['Namazgâh', 'Konak', 'agora'], ['Mezarlıkbaşı', 'Konak', 'agora'], ['İkiçeşmelik', 'Konak', 'agora'],
    ['Anafartalar Caddesi', 'Konak', 'kemeralti'], ['Başdurak', 'Konak', 'kemeralti'], ['Kavaflar Çarşısı', 'Konak', 'kemeralti'], ['Veysel Çıkmazı', 'Konak', 'kemeralti'], ['Mirkelam Hanı', 'Konak', 'kemeralti'], ['Kestelli', 'Konak', 'kemeralti'], ['Hisarönü', 'Konak', 'hisar-camii'], ['Varyant', 'Konak', 'izmir-arkeoloji-muzesi'], ['Bahribaba', 'Konak', 'bahribaba-parki'], ['Eşrefpaşa', 'Konak', 'kadifekale'], ['Ballıkuyu', 'Konak', 'kadifekale'], ['Karataş', 'Konak', 'asansor'], ['Karantina', 'Konak', 'asansor'], ['Hatay', 'Konak', 'goztepe-sahili'], ['Güzelyalı', 'Konak', 'goztepe-sahili'], ['Göztepe', 'Konak', 'goztepe-sahili'], ['Üçkuyular', 'Konak', 'izmir-marina'], ['Gültepe', 'Konak', 'halkapinar-spor-salonu'], ['Mersinli', 'Konak', 'halkapinar-spor-salonu'],
    ['Şirinyer', 'Buca', 'hipodrom'], ['Kızılçullu', 'Buca', 'su-kemerleri'], ['Bozyaka', 'Karabağlar', 'bozyaka-kapali-pazar'], ['Yeşilyurt', 'Karabağlar', 'bozyaka-kapali-pazar'],
    ['Evka 3', 'Bornova', 'ege-universitesi'], ['Evka 4', 'Bornova', 'ege-universitesi'], ['Dokuz Çeşmeler', 'Buca', 'buca-baptist-kilisesi'], ['Adatepe', 'Buca', 'inceoglu-pastanesi'], ['Manavkuyu', 'Bayraklı', 'folkart'], ['Salhane', 'Bayraklı', 'folkart'], ['Turan', 'Bayraklı', 'bayrakli-sahili']
  ];
  // Haritada ilçe adlarından küçük yazılan semt adları. Her ad, haritada o semtte duran yerlerin (semt alanı bu adla başlayanların)
  // ortasına yazılır (js/sahne.js); o semtte yer yoksa yazılmaz. Sıra önceliktir: sığmayan sondakiler gizlenir.
  IZ.SEMT_ADLARI = ['Göztepe', 'Bostanlı', 'Kemeraltı', 'Basmane', 'Karataş', 'Güzelyalı', 'Mavişehir', 'Şirinyer', 'Pasaport', 'Halkapınar', 'İnciraltı', 'Çankaya', 'Şemikler', 'Manavkuyu', 'Küçükpark', 'Evka 3', 'Çamdibi', 'Bozyaka', 'Yeşilyurt', 'Sasalı'];
  // Kataloğun adında geçmeyen, halk arasında bilinen adlar
  IZ.OTEKI_ADLAR = {
    kulturpark: 'fuar eski fuar lunapark enternasyonal', 'buyuk-efes': 'efes oteli swissotel', kemeralti: 'çarşı anafartalar', 'alsancak-gari': 'punta', 'saat-kulesi': 'konak meydanı', 'dogal-yasam': 'hayvanat bahçesi zoo',
    'birinci-kordon': 'kordonboyu', 'karsiyaka-carsisi': 'kemalpaşa caddesi', 'izmir-kultur-sanat-fabrikasi': 'tekel tütün fabrikası', 'kibris-sehitleri-caddesi': 'alsancak sokakları', 'havalimani': 'airport adb',
    'nasreddin-hoca-cocuk-kultur-bilim-merkezi': 'nasrettin hoca heykeli uzundere çocuk kültür bilim merkezi', 'gursel-aksel-stadyumu': 'göztepe stadı gürsel aksel stadı',
    'izmir-ataturk-stadyumu': 'atatürk stadı', 'ataturk-maski': 'atatürk büstü',
    'ayasuluk-kalesi': 'selçuk kalesi', 'st-jean-bazilikasi': 'aziz yuhanna kilisesi saint jean sen jan st john', 'isa-bey-camii': 'isabey camii',
    'artemis-tapinagi': 'artemision yedi harika seven wonders', 'efes-muzesi': 'efes arkeoloji müzesi selçuk müzesi'
  };
})();
