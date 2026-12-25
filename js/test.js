// "Ne kadar İzmirlisin?" testi: havuzdan 12 soru, cevaptan sonra haritadan kare, sonunda paylaşılabilir kart.
// Sorular bilgi kartlarındaki (js/veri.js, js/mekanlar.js) ve aşağıda anılan kaynaklardaki bilgilere dayanır. İlk şık her zaman doğrudur; ekranda karıştırılır.
(function () {
  const IZ = window.IZ, K = IZ.kesfet;
  if (!K) return;
  const { el, dugme } = K, SAYI = 12, ADRES = K.SITE + '#test';

  const SORULAR = [
    // Ağız. Kaynak: Yeni Asır "İzmirce" yazıları, Sözcü "İzmir Marşı 2", Vikipedi (Karşıyaka SK)
    { id: 'gevrek', k: 'agiz', s: 'Fırına girdiniz: "Bir gevrek!" Elinize ne tutuştururlar?', c: ['Susamlı halka: başka yerdeki adıyla simit', 'Bir paket mısır gevreği', 'İnce, kuru bir galeta', 'Kızarmış ekmek dilimi'], a: 'Gevrek o. Öteki kelimeyi fırında söylerseniz de verirler, ama önce bir bakarlar.', yer: 'zeynel-ergin-gevrek-firini' },
    { id: 'cigdem', k: 'agiz', s: 'Kordon\'da çimlere oturdunuz, arkadaşınız çiğdem uzattı. Ne yaparsınız?', c: ['Çitlerim, ay çekirdeği bu', 'Vazoya koyarım, çiçek bu', 'Dilimlerim, kavun bu', 'Demlerim, bitki çayı bu'], a: 'İzmir\'de ay çekirdeğinin adı çiğdemdir. Başlaması kolay, bırakması zordur.', yer: 'birinci-kordon' },
    { id: 'asfalya', k: 'agiz', s: '"Asfalya attı!" dendi. İlk iş ne yaparsınız?', c: ['Sigorta kutusuna bakarım', 'Yola asfalt dökülmüş mü bakarım', 'Hakeme itiraz ederim', 'Mutfağa koşarım, süt taşmıştır'], a: 'Asfalya, sigortadır. İnsanın da asfalyası atar; onun kutusu daha zor bulunur.', yer: 'havagazi' },
    { id: 'klorak', k: 'agiz', s: 'Market listesinde "klorak" yazıyor. Hangi reyona gidersiniz?', c: ['Temizlik: çamaşır suyu', 'Şarküteri: bir çeşit salam', 'Baharat: turşu tuzu', 'Bahçe: ot ilacı'], a: 'Klorak, çamaşır suyudur. Balkon yıkama mevsiminin baş kahramanı.' },
    { id: 'domat', k: 'agiz', s: 'Pazarcı "Domat bunlar, domat!" diye sesleniyor. Tezgâhta ne var?', c: ['Domates', 'Kırmızı biber', 'Nar', 'Kiraz'], a: 'Domatesin son hecesi körfezde yüzmeye gitmiştir. Fiyatı aynı, söylemesi kısa.', yer: 'bostanli-pazar-yeri' },
    { id: 'dari', k: 'agiz', s: 'Sahilde "süt darı" satılıyor. Közden ne çıkar?', c: ['Mısır', 'Kestane', 'Patates', 'Enginar'], a: 'İzmir\'de mısıra darı denir. Tuzu bol, yemesi bol manzaralı.', yer: 'karsiyaka-sahili' },
    { id: 'otuzbes', k: 'agiz', s: 'Biri gururla "Ben 35 buçukluyum" dedi. Nerelidir?', c: ['Karşıyakalı', 'Çeşmeli', 'Bornovalı', 'Urlalı'], a: '35 İzmir\'in plakası; buçuğu, Karşıyakalıların tatlı farkıdır.', yer: 'karsiyaka-iskele' },
    { id: 'imbat', k: 'deniz', s: 'Yazın öğleden sonra "imbat çıktı" denince ne olur?', c: ['Denizden serin bir esinti gelir', 'Vapur seferleri başlar', 'Pazar tezgâhları toplanır', 'Boyozlar fırından çıkar'], a: 'İmbat, yazın denizden karaya esen yeldir. İzmir\'in bedava kliması.', yer: 'pasaport' },
    // Yemek. Kaynak: bilgi kartları, TÜRKPATENT coğrafi işaret kayıtları
    { id: 'boyoz-koken', k: 'yemek', s: 'Boyoz İzmir\'e hangi mutfağın mirasıdır?', c: ['Sefarad mutfağı', 'Viyana mutfağı', 'Kafkas mutfağı', 'Venedik mutfağı'], a: 'Boyoz, Sefarad kökenli bir hamur işidir. İzmir sahiplendi, coğrafi işaretini de aldı.', yer: 'alsancak-dostlar-firini' },
    { id: 'boyoz-es', k: 'yemek', s: 'Boyozun yanındaki en sadık dostu kimdir?', c: ['Haşlanmış yumurta', 'Sucuk', 'Cacık', 'Turşu'], a: 'Boyoz, yumurta, çay. Üçü bir arada değilse kahvaltı değil, atıştırmadır.', yer: 'alsancak-dostlar-firini' },
    { id: 'kumru', k: 'yemek', s: '"Bir kumru alayım" diyen İzmirli ne bekliyordur?', c: ['Özel ekmeğinde bir sandviç', 'Fırında pişmiş kuş', 'Kuş biçiminde kurabiye', 'Bir kase çorba'], a: 'Kumru, kendi ekmeğiyle anılan sandviçtir. Uçmaz, ama elden ele uçar.', yer: 'kumrucu-omur' },
    { id: 'subye', k: 'yemek', s: 'Fırının buzdolabındaki "sübye" neyden yapılır?', c: ['Kavun çekirdeğinden', 'Badem kabuğundan', 'Nar suyundan', 'Mürekkep balığından'], a: 'Sübye, kavun çekirdeğinden yapılan serin bir içecektir. Atılacak şeyden lezzet çıkarmak da bir sanattır.', yer: 'alsancak-dostlar-firini' },
    { id: 'sambali', k: 'yemek', s: 'Kemeraltı\'nda şambali yiyorsunuz. Hamurunun temeli nedir?', c: ['İrmik', 'Nişasta', 'Kadayıf', 'Yufka'], a: 'İrmik, yoğurt ve şeker; üstü bademli, altı şerbetli. Kaymağı da unutmayın.', yer: 'hisaronu-sambalicisi' },
    { id: 'bomba', k: 'yemek', s: 'Alsancak\'ta "Bir bomba lütfen" dediniz. İçinden ne akar?', c: ['Çikolata', 'Bal', 'Vişne reçeli', 'Limon kreması'], a: 'İçi akışkan çikolatalı kurabiye. Sıcakken yenir, gömleğe akarsa hatıra kalır.', yer: 'celebi-bomba' },
    { id: 'kavacik', k: 'yemek', s: 'Karabağlar\'ın Kavacık köyü hangi ürünüyle coğrafi işaret aldı?', c: ['Üzüm', 'İncir', 'Zeytin', 'Kestane'], a: 'Kavacık üzümü 2019\'da coğrafi işaret aldı. Eylülde festivali de var.', yer: 'kavacik' },
    { id: 'urla', k: 'yemek', s: 'Urla\'nın baharda adına festival yaptığı sebze hangisidir?', c: ['Enginar', 'Bamya', 'Kereviz', 'Pırasa'], a: 'Enginar. Ayıklaması sabır ister, yemesi istemez.' },
    // Tarih
    { id: 'kule-yil', k: 'tarih', s: 'Saat Kulesi kaç yılında açıldı?', c: ['1901', '1881', '1923', '1936'], a: '1 Eylül 1901. O günden beri "Saat Kulesi\'nin önünde buluşalım" cümlesinin değişmez adresi.', yer: 'saat-kulesi' },
    { id: 'asansor', k: 'tarih', s: 'Tarihi Asansör\'e binmezseniz kaç basamak çıkarsınız?', c: ['155', '35', '500', '1.000'], a: '155 basamak. 1907\'de Nesim Levi Bayraklıoğlu asansörü yaptırınca dizler rahat etti.', yer: 'asansor' },
    { id: 'asansor-guc', k: 'tarih', s: 'Tarihi Asansör ilk yıllarında neyle çalışıyordu?', c: ['Buharla', 'Atla', 'Güneşle', 'Rüzgârla'], a: 'Önce buhar, sonra su gücü. Elektriğe 1985\'te geçti.', yer: 'asansor' },
    { id: 'anit', k: 'ata', s: 'Cumhuriyet Meydanı\'ndaki atlı Atatürk heykeli nereyi gösterir?', c: ['Denizi', 'Kadifekale\'yi', 'Saat Kulesi\'ni', 'Ankara\'yı'], a: '"Ordular, ilk hedefiniz Akdeniz\'dir, ileri!" Heykel, Pietro Canonica\'nın eseri; 1932\'de açıldı.', yer: 'ataturk-aniti' },
    { id: 'kulturpark', k: 'tarih', s: 'Kültürpark, 1936\'da hangi alanın üzerine kuruldu?', c: ['1922 yangınında yanan mahallelerin', 'Eski bir hipodromun', 'Doldurulmuş bir limanın', 'Bir zeytinliğin'], a: 'Yangın yerinden bir park doğdu. Belediye Başkanı Behçet Uz döneminde, fuarla birlikte açıldı.', yer: 'kulturpark' },
    { id: 'kemeralti', k: 'tarih', s: 'Kemeraltı\'nın ana caddesi neden kıvrım kıvrımdır?', c: ['Eski iç limanın kıyısını izler', 'Dere yatağına yapılmıştır', 'Surların üstünden geçer', 'Mimarı düz çizgi sevmezmiş'], a: 'Bugün kaybolduğunuz cadde, bir zamanlar deniz kıyısıydı.', yer: 'kemeralti' },
    { id: 'pagos', k: 'tarih', s: 'Efsaneye göre Büyük İskender hangi tepede uyuyup şehri rüyasında gördü?', c: ['Kadifekale (Pagos)', 'Yamanlar', 'Dede Dağı', 'Nif Dağı'], a: 'Efsane bu, ama en az bir gerçeği var: Kadifekale\'ye çıkınca insan şehir kurmak istiyor.', yer: 'kadifekale' },
    { id: 'yesilova', k: 'tarih', s: 'İzmir\'in bilinen en eski yerleşimi hangisidir?', c: ['Yeşilova Höyüğü', 'Smyrna Agorası', 'Kızlarağası Hanı', 'Alsancak Garı'], a: 'Bornova\'daki Yeşilova\'da yaşam yaklaşık 8.500 yıl öncesine uzanır. Komşuluk o zamandan kalma.', yer: 'yesilova' },
    { id: 'agora', k: 'tarih', s: 'MS 178 depreminde yıkılan Agora, hangi imparatorun desteğiyle ayağa kalktı?', c: ['Marcus Aurelius', 'Julius Caesar', 'Neron', 'Konstantin'], a: 'Marcus Aurelius. Faustina Kapısı\'nın kilit taşındaki portre de imparatoriçenindir.', yer: 'agora' },
    { id: 'elhamra', k: 'tarih', s: '1926\'da sinema olarak tamamlanan Elhamra bugün neye ev sahipliği yapıyor?', c: ['Opera ve baleye', 'Balık müzesine', 'Postaneye', 'Kapalı pazara'], a: 'İzmir Devlet Opera ve Balesi\'nin sahnesi. Kentteki ilk sesli film de bu salonda gösterildi.', yer: 'elhamra' },
    { id: 'havagazi', k: 'tarih', s: 'Tarihi Havagazı Fabrikası ne için kurulmuştu?', c: ['Sokakları aydınlatmak için', 'Balon şişirmek için', 'Vapurları yürütmek için', 'Buz yapmak için'], a: '1860\'larda sokak lambalarına gaz verdi. Bugün geceleri konserlerle aydınlatıyor.', yer: 'havagazi' },
    { id: 'narlidere', k: 'tarih', s: 'Narlıdere adını nereden alır?', c: ['Dere boyundaki nar ağaçlarından', 'Nar adlı bir kaptandan', 'Kırmızı toprağından', 'Nar biçimli bir çeşmeden'], a: 'Dere boyundaki narlardan. Bazen açıklama tam göründüğü kadar güzeldir.', yer: 'yukarikoy' },
    // Atatürk. Metinler bilgi kartlarındaki kaynaklı bilgilere dayanır; bu bölümde şaka yapılmaz.
    { id: 'ata-muze', k: 'ata', s: 'Atatürk\'ün İzmir ziyaretlerinde kaldığı, bugün Atatürk Müzesi olan konak nerededir?', c: ['Birinci Kordon', 'Kemeraltı', 'Balçova', 'Buca'], a: 'Belediye konağı 1926\'da satın alıp Atatürk\'e armağan etti. Kullandığı toplantı odası, yatak odası ve kütüphane bugün gezilebiliyor.', yer: 'ataturk-muzesi' },
    { id: 'ata-anne', k: 'ata', s: 'Atatürk\'ün annesi Zübeyde Hanım\'ın anıt mezarı hangi ilçemizdedir?', c: ['Karşıyaka', 'Konak', 'Bornova', 'Narlıdere'], a: 'Zübeyde Hanım 14 Ocak 1923\'te Karşıyaka\'da hayata veda etti. Her yıl 14 Ocak\'ta ve Anneler Günü\'nde burada anılır.', yer: 'zubeyde-hanim' },
    { id: 'ata-mezar', k: 'ata', s: 'Atatürk, annesinin anıt mezarı için hazırlanan gösterişli projeyi reddedip çevresinde ne olmasını istedi?', c: ['Bir çocuk parkı', 'Yüksek sütunlar', 'Büyük bir havuz', 'Bir zafer takı'], a: 'Yalnızca bir taş, kısa bir yazıt ve çevresinde çocuk parkı istedi. Bugünkü sade anıt bu isteğe uygundur.', yer: 'zubeyde-hanim' },
    { id: 'ata-eylul', k: 'ata', s: 'Kordon\'daki Atatürk Müzesi 11 Eylül 1941\'de açıldı. Bu tarih neden seçildi?', c: ['Atatürk\'ün İzmir\'e gelişinin yıl dönümü olduğu için', 'Fuarın açılış günü olduğu için', 'Binanın yapıldığı gün olduğu için', 'Cumhuriyet\'in ilan edildiği gün olduğu için'], a: 'Müze, Atatürk\'ün 1922 Eylülünde İzmir\'e gelişinin yıl dönümünde kapılarını açtı.', yer: 'ataturk-muzesi' },
    // Deniz
    { id: 'marti', k: 'deniz', s: 'Vapurun güvertesinde gevreğinizden bir parça uzattınız. Yanınıza ilk kim gelir?', c: ['Martı', 'Kaptan', 'Flamingo', 'Kumru'], a: 'Martı. Körfezin en dakik yolcusudur, turnikeden de geçmez.', yer: 'karsiyaka-iskele' },
    { id: 'kordon', k: 'deniz', s: 'Kordon\'da gün batımını izliyorsunuz. Güneş hangi yöne iner?', c: ['Körfeze, karşı kıyının ardına', 'Kadifekale\'nin arkasına', 'Bornova Ovası\'na', 'Alsancak Garı\'nın üstüne'], a: 'Kordon batıya bakar. Çimlere oturan herkes aynı filme bilet almış olur, bedava.', yer: 'birinci-kordon' },
    // Ulaşım
    { id: 'punta', k: 'ulasim', s: 'Alsancak Garı\'nın ilk adı neydi?', c: ['Punta Garı', 'Körfez Garı', 'Pagos Garı', 'Efes Garı'], a: 'Punta, Alsancak\'ın eski adlarındandır. Gar, İzmir\'den Aydın\'a giden hattın başıydı.', yer: 'alsancak-gari' },
    { id: 'basmane', k: 'ulasim', s: '1866\'da açılan Basmane Garı\'ndan kalkan ilk hat nereye gidiyordu?', c: ['Kasaba\'ya, yani Turgutlu\'ya', 'Bandırma\'ya', 'Denizli\'ye', 'Çeşme\'ye'], a: 'İzmir-Kasaba hattı. Turgutlu\'nun eski adı Kasaba\'dır.', yer: 'basmane-gari' },
    { id: 'pasaport', k: 'deniz', s: 'Pasaport İskelesi adını nereden alır?', c: ['Oradaki eski pasaport dairesinden', 'Pasaport şeklindeki binasından', 'Bir vapurun adından', 'İlk kaptanın lakabından'], a: 'Bir zamanlar pasaport işleri burada görülürdü. Bugün Karşıyaka\'ya geçmek için kart yeter.', yer: 'pasaport' },
    { id: 'vapur', k: 'deniz', s: 'Körfezde ilk düzenli vapur seferleri hangi yılda başladı?', c: ['1884', '1784', '1934', '1964'], a: 'Hamidiye Şirketi 1884\'te başlattı. Gevreğin yarısını martıya verme geleneği kayıtlara geçmemiş.', yer: 'karsiyaka-iskele' },
    { id: 'teleferik', k: 'ulasim', s: 'Balçova\'daki teleferik sizi hangi dağa çıkarır?', c: ['Dede Dağı', 'Yamanlar Dağı', 'Bozdağ', 'Spil Dağı'], a: 'Dede Dağı. 810 metrelik hat 1974\'te açıldı, yenilenip 2015\'te döndü.', yer: 'teleferik' },
    { id: 'izban', k: 'ulasim', s: 'İZBAN\'ın iki ucu hangi ilçelerdedir?', c: ['Aliağa ve Selçuk', 'Çeşme ve Ödemiş', 'Bergama ve Tire', 'Foça ve Seferihisar'], a: 'Aliağa\'dan Selçuk\'a 136 kilometre. Koltuk bulduysanız şanslı gününüzdesiniz.', yer: 'alsancak-gari' },
    { id: 'halkapinar', k: 'ulasim', s: 'Metro, İZBAN ve tramvay hangi durakta buluşur?', c: ['Halkapınar', 'Göztepe', 'Bostanlı', 'Balçova'], a: 'Halkapınar. Üç hat, bir kalabalık, ortak bir "Pardon, inecek var."', yer: 'mistral' },
    { id: 'havalimani', k: 'ulasim', s: 'Uçaktan indiniz. Havalimanının önünden hangi rayla şehre gelirsiniz?', c: ['İZBAN', 'Metro', 'Tramvay', 'Teleferik'], a: 'İZBAN istasyonu iç hatlar terminalinin hemen önünde.', yer: 'havalimani' },
    // Haritadan kareler
    { id: 'g-asansor', k: 'gorsel', s: 'Haritadan bir kare: burası neresi?', c: ['Tarihi Asansör', 'Saat Kulesi', 'Paraşüt Kulesi', 'Havagazı Fabrikası'], a: 'Karataş\'ın yamacındaki kule, üst mahalleyle alt mahalleyi birbirine bağlar.', yer: 'asansor' },
    { id: 'g-kemer', k: 'gorsel', s: 'Haritadan bir kare: bu taş kemerler hangi ilçede?', c: ['Buca', 'Çiğli', 'Narlıdere', 'Gaziemir'], a: 'Meles vadisindeki Kızılçullu Su Kemerleri. Smyrna\'ya su taşıdılar.', yer: 'su-kemerleri' },
    { id: 'g-kale', k: 'gorsel', s: 'Haritadan bir kare: bu surlar nerede?', c: ['Kadifekale', 'Agora', 'Yeşilova Höyüğü', 'Kültürpark'], a: 'Pagos Tepesi\'nde, bütün körfez ayağınızın altında.', yer: 'kadifekale' },
    { id: 'g-folkart', k: 'gorsel', s: 'Haritadan bir kare: bu ikiz kuleler hangi ilçede yükselir?', c: ['Bayraklı', 'Karabağlar', 'Balçova', 'Bornova'], a: 'Folkart Towers, Bayraklı. Her biri 200 metre.', yer: 'folkart' },
    { id: 'g-kus', k: 'gorsel', s: 'Haritadan bir kare: bu pembe hemşehriler nerede yaşar?', c: ['Gediz Deltası, Kuş Cenneti', 'Buca Gölet', 'İnciraltı', 'Homeros Vadisi'], a: 'Delta, flamingoların Türkiye\'deki iki üreme alanından biri.', yer: 'kus-cenneti' },
    { id: 'g-gar', k: 'gorsel', s: 'Haritadan bir kare: hangi garın önündeyiz?', c: ['Alsancak Garı', 'Basmane Garı', 'Şirinyer İstasyonu', 'Çiğli İstasyonu'], a: 'Alsancak Garı. Önünden tramvay, içinden İZBAN geçer.', yer: 'alsancak-gari' },
    { id: 'g-deniz', k: 'gorsel', s: 'Haritadan bir kare: karaya yakın bu gemiler nerede gezilir?', c: ['İnciraltı Deniz Müzesi', 'Pasaport', 'Bostanlı', 'Sahilevleri'], a: 'TCG Ege firkateyni ve Pirireis denizaltısı İnciraltı\'nda ziyaretçi bekler.', yer: 'deniz-muzesi' }
  ];
  const PAY = { ata: 1, deniz: 2, yemek: 3, agiz: 2, tarih: 2, ulasim: 1, gorsel: 1 };
  const TUR_ADI = { ata: 'Atatürk ve İzmir', deniz: 'Körfez', agiz: 'İzmirce', yemek: 'Sofra', tarih: 'Hafıza', ulasim: 'Yol', gorsel: 'Göz aşinalığı' };
  // [en az doğru, unvan, söz]
  const UNVANLAR = [
    [0, 'Körfeze Yeni Açılan Yelken', 'Rüzgâr senden yana. Bir gevrek al, haritada bir tur at, yeniden gel.'],
    [3, 'Gevrekçi Çırağı', 'Tepsiyi taşıyorsun ama susamlar biraz dökülüyor. Ustan umutlu.'],
    [5, 'Boyoz Kuyruğunun Müdavimi', 'Fırıncı yüzünü tanıyor, siparişini de tahmin ediyor.'],
    [7, 'Kemeraltı Pusulası', 'Çarşıda kaybolana yol gösterirsin; arada sen de kaybolursun, bilerek.'],
    [9, 'İmbatın Akrabası', 'Öğleden sonra geldiğinde ortalık ferahlıyor.'],
    [11, 'Saat Kulesi\'nin Yelkovanı', 'Herkes seninle buluşuyor. Bir soruyu da nezaketen kaçırdın.'],
    [12, 'Kordon\'un Sahibi', 'Tapu yok, gerek de yok. Çimler seni oturuşundan tanıyor.']
  ];

  const karistir = (d) => { d = d.slice(); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  let oyun = null, govde = null;

  // Son görülen sorular geride kalsın ki yeniden çözen yeni soru görsün
  function sec() {
    let gorulen = [];
    try { gorulen = JSON.parse(K.oku('localStorage', 'izmir-test-gorulen')) || []; } catch (e) { /* bozuk kayıt */ }
    if (!Array.isArray(gorulen)) gorulen = [];
    let liste = [];
    Object.keys(PAY).forEach((k) => {
      const yerler = new Set();
      const sira = karistir(SORULAR.filter((q) => q.k === k)).sort((a, b) => gorulen.includes(a.id) - gorulen.includes(b.id));
      // Bir soru, aynı testteki ötekinin cevabını göstermesin: aynı yer iki kez gelmez
      sira.forEach((q) => { if (yerler.size < PAY[k] && !yerler.has(q.yer || q.id) && !liste.some((x) => x.yer && x.yer === q.yer)) { yerler.add(q.yer || q.id); liste.push(q); } });
    });
    liste = karistir(liste);
    K.yaz('localStorage', 'izmir-test-gorulen', JSON.stringify(gorulen.concat(liste.map((q) => q.id)).slice(-26)));
    return liste.map((q) => ({ q, siklar: karistir(q.c), secim: null }));
  }
  const dogruSayisi = () => oyun.sorular.filter((s) => s.secim === s.q.c[0]).length;

  function giris() {
    govde.append(el('h3', 'testBaslik', 'Ne kadar İzmirlisin?'), el('p', 'kesfetGiris', '12 kısa soru: denizimiz, soframız, ağzımız, Atatürk\'ün İzmir\'i. Süre yok, küsmek yok. Doğma büyüme olmak da şart değil; İzmirlilik biraz da öğrenilir.'));
    const is = el('div', 'kesfetIs'), en = +K.oku('localStorage', 'izmir-test-en') || 0;
    is.append(dugme('Başlayalım', 'ileri', () => { oyun = { sorular: sec(), i: 0, bitti: false }; K.olay('test-basladi'); ciz(true); }, 'ana'));
    is.append(dugme('Arkadaşına gönder', 'paylas', (b) => paylasBaglanti(b, 'Ne kadar İzmirlisin? 12 soruda ölç:')));
    govde.append(is);
    if (en) govde.append(el('p', 'kesfetKaynak', 'Şimdiye kadarki en iyi sonucun: %' + en + '.'));
  }
  async function paylasBaglanti(b, metin) {
    if (navigator.share) { try { await navigator.share({ title: 'Ne kadar İzmirlisin?', text: metin, url: ADRES }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    K.duyur(b, (await K.kopyala(metin + ' ' + ADRES)) ? 'Kopyalandı' : 'Kopyalanamadı');
  }
  // Kare yalnız gerektiğinde alınır ve soruyla birlikte saklanır
  function kareEkle(s, kap) {
    if (!s.kare) s.kare = K.yerKaresi(s.q.yer, 960, 420);
    s.kare.className = 'testKare';
    s.kare.setAttribute('role', 'img');
    s.kare.setAttribute('aria-label', s.secim === null ? 'Haritadan bir yapı görüntüsü' : IZ.YERLER.find((v) => v.id === s.q.yer).ad);
    kap.append(s.kare);
  }
  function soruCiz(odakla) {
    const s = oyun.sorular[oyun.i], cevapli = s.secim !== null;
    const ilerleme = el('div', 'testIlerleme');
    oyun.sorular.forEach((x, i) => ilerleme.append(el('i', x.secim === null ? (i === oyun.i ? 'simdi' : '') : x.secim === x.q.c[0] ? 'dogru' : 'yanlis')));
    ilerleme.setAttribute('aria-hidden', 'true');
    const soru = el('h3', 'testSoru', s.q.s);
    soru.tabIndex = -1;
    govde.append(ilerleme, el('p', 'testTur', (oyun.i + 1) + ' / ' + SAYI + ' · ' + TUR_ADI[s.q.k]));
    if (s.q.k === 'gorsel') kareEkle(s, govde);
    govde.append(soru);
    const liste = el('div', 'testSiklar');
    s.siklar.forEach((c, i) => {
      const b = el('button', 'testSik');
      b.type = 'button';
      b.append(el('b', '', 'ABCD'[i]), el('span', '', c));
      if (cevapli) {
        b.disabled = true;
        const dogru = c === s.q.c[0];
        if (dogru) { b.classList.add('dogru'); b.append(IZ.ikon('onay'), el('span', 'gizliYazi', 'doğru cevap')); }
        else if (c === s.secim) { b.classList.add('yanlis'); b.append(IZ.ikon('kapat'), el('span', 'gizliYazi', 'sizin cevabınız, yanlış')); }
      } else b.addEventListener('click', () => { s.secim = c; ciz(); });
      liste.append(b);
    });
    govde.append(liste);
    if (cevapli) {
      const tamam = s.secim === s.q.c[0], kutu = el('div', 'testCevap'), p = el('p');
      p.setAttribute('role', 'status');
      p.append(el('b', tamam ? 'dogru' : 'yanlis', tamam ? 'Doğru. ' : s.q.k === 'ata' ? 'Doğru yanıt işaretli. ' : 'Olmadı, canın sağ olsun. '), s.q.a);
      kutu.append(p);
      if (s.q.yer && s.q.k !== 'gorsel') kareEkle(s, kutu);
      govde.append(kutu);
      const is = el('div', 'kesfetIs'), son = oyun.i === SAYI - 1;
      const ileri = dugme(son ? 'Sonucu gör' : 'Sıradaki soru', 'ileri', () => { if (son) bitir(); else oyun.i++; ciz(true); }, 'ana');
      is.append(ileri);
      if (s.q.yer) is.append(dugme('Haritada gör', 'genis', () => K.haritadaGoster(s.q.yer, 'Teste dön')));
      govde.append(is);
      ileri.focus({ preventScroll: true });
      ileri.scrollIntoView({ block: 'nearest' });
    } else if (odakla) soru.focus({ preventScroll: true });
  }
  function bitir() {
    oyun.bitti = true;
    const yuzde = Math.round((dogruSayisi() / SAYI) * 100);
    if (yuzde > (+K.oku('localStorage', 'izmir-test-en') || 0)) K.yaz('localStorage', 'izmir-test-en', String(yuzde));
    K.olay('test-bitti', { yuzde });
  }

  // ---------- Seni İzmirli yapan ne? ----------
  // Doğrusu yok: cevap araştırmanın sonucuyla yan yana konur. Cevap yalnız bu tarayıcıda durur.
  // Kaynak: İzmir Kalkınma Ajansı, İzmirlilik ve İzmir'de Yaşam Araştırması (30 ilçe, 26.816 kişi, 2022-2023)
  const NEDEN = [['yasam', 'Burada yaşamak', 75.6], ['dogum', 'Burada doğmak', 21.9], ['kayit', 'Nüfus kaydımın burada olması', 2.5]];
  function nedenSor() {
    const kap = el('section', 'testNeden'), bas = el('h4', '', 'Seni İzmirli yapan ne?');
    const cizNeden = (sec, yeni) => {
      kap.textContent = '';
      kap.append(bas);
      if (!NEDEN.some(([k]) => k === sec)) {
        kap.append(el('p', '', 'Bunun yanlış cevabı yok. Seç, araştırmaya katılanlar ne demiş gör.'));
        const l = el('div', 'testSiklar');
        NEDEN.forEach(([k, ad]) => { const b = el('button', 'testSik'); b.type = 'button'; b.append(el('span', '', ad)); b.addEventListener('click', () => { K.yaz('localStorage', 'izmir-neden', k); K.olay('neden-izmirli', { k }); cizNeden(k, true); }); l.append(b); });
        kap.append(l);
        return;
      }
      const l = el('ul', 'testOran');
      NEDEN.forEach(([k, ad, oran]) => {
        const li = el('li', k === sec ? 'secili' : ''), c = el('i');
        c.style.setProperty('--oran', oran + '%');
        li.append(el('span', '', ad), el('b', '', '%' + String(oran).replace('.', ',')), c);
        if (k === sec) li.append(el('small', '', 'Senin cevabın'));
        l.append(li);
      });
      const soz = el('p', '', 'Kendini İzmirli sayanların dörtte üçü aynı şeyi söylüyor: İzmirli doğulmaz, burada yaşaya yaşaya olunur.');
      soz.tabIndex = -1;
      const degis = el('button', 'testDegis', 'Cevabımı değiştir');
      degis.type = 'button';
      degis.addEventListener('click', () => { cizNeden(null); kap.querySelector('button').focus(); });
      kap.append(l, soz, el('p', 'kesfetKaynak', 'Kaynak: İzmir Kalkınma Ajansı, İzmirlilik ve İzmir\'de Yaşam Araştırması. 30 ilçe, 26.816 kişi, 2022-2023.'), degis);
      if (yeni) soz.focus({ preventScroll: true });
    };
    cizNeden(K.oku('localStorage', 'izmir-neden'));
    return kap;
  }

  // ---------- Sonuç kartı ----------
  function kartCiz(dik, dogru) {
    const W = dik ? 1080 : 1200, H = dik ? 1920 : 630, c = document.createElement('canvas'), g = c.getContext('2d');
    const yuzde = Math.round((dogru / SAYI) * 100), [, unvan, soz] = UNVANLAR.filter(([en]) => dogru >= en).pop();
    c.width = W;
    c.height = H;
    // Gün batımı: kireç gök, kiremit güneş, lacivert körfez
    const deniz = dik ? 1560 : 500, gok = g.createLinearGradient(0, 0, 0, deniz);
    gok.addColorStop(0, '#f8f3e8');
    gok.addColorStop(1, '#f1d3ae');
    g.fillStyle = gok;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#cf6a43';
    g.beginPath();
    if (dik) g.arc(W * 0.7, deniz - 60, 300, 0, Math.PI * 2); else g.arc(W * 0.8, deniz - 60, 210, 0, Math.PI * 2);
    g.fill();
    if (dik) K.siluetCiz(g, 0, deniz + 2, W, '#14263f'); else K.siluetCiz(g, W * 0.5, deniz + 2, W * 0.55, '#14263f');
    g.fillStyle = '#14263f';
    g.fillRect(0, deniz, W, H - deniz);
    g.strokeStyle = 'rgba(243,201,164,.35)';
    g.lineWidth = 3;
    for (let i = 1; i < 4; i++) {
      const y = deniz + i * (dik ? 34 : 24), yari = (dik ? 260 : 190) - i * 26, x = W * (dik ? 0.7 : 0.8) + (i % 2 ? 18 : -14);
      g.beginPath();
      g.moveTo(x - yari, y);
      g.lineTo(x + yari, y);
      g.stroke();
    }
    // Vapur ve martılar
    if (dik) { K.gemiCiz(g, 90, deniz + 108, 185, '#f8f3e8'); K.martiCiz(g, [[640, 1010, 120], [800, 930, 84], [905, 1040, 62]], '#14263f'); } else { K.gemiCiz(g, 630, deniz + 66, 104, '#f8f3e8'); K.martiCiz(g, [[770, 130, 82], [890, 84, 58], [1010, 150, 46]], '#14263f'); }
    const x = dik ? 84 : 64, en = dik ? W - 168 : 640;
    g.fillStyle = '#14263f';
    g.font = '600 ' + (dik ? 46 : 30) + 'px ' + K.GOVDE_YAZI;
    g.fillText('Ne kadar İzmirlisin?', x, dik ? 210 : 88);
    g.fillStyle = '#a8412a';
    g.font = '400 ' + (dik ? 400 : 200) + 'px ' + K.BASLIK_YAZI;
    g.fillText('%' + yuzde, x - 8, dik ? 580 : 268);
    g.fillStyle = '#14263f';
    g.textBaseline = 'top';
    let y = dik ? 660 : 300;
    y += K.yaziKutusu(g, unvan, x, y, en, dik ? 96 : 52, dik ? 2 : 1, K.BASLIK_YAZI, '700') + (dik ? 24 : 10);
    K.yaziKutusu(g, soz, x, y, dik ? en : 500, dik ? 46 : 25, 3, K.GOVDE_YAZI, '400');
    g.textBaseline = 'alphabetic';
    // 12 gevrek: dolu susamlı halka doğru, ince halka kaçan
    const adim = dik ? 77 : 38, r = dik ? 23 : 12, gy = H - (dik ? 200 : 66);
    oyun.sorular.forEach((s, i) => {
      const tamam = s.secim === s.q.c[0];
      g.beginPath();
      g.arc(x + r + i * adim, gy, r, 0, Math.PI * 2);
      g.lineWidth = tamam ? r * 0.62 : 2.5;
      g.strokeStyle = tamam ? '#e2a55e' : 'rgba(248,243,232,.5)';
      g.stroke();
    });
    g.fillStyle = '#f8f3e8';
    g.font = '600 ' + (dik ? 44 : 24) + 'px ' + K.GOVDE_YAZI;
    g.fillText(dogru + ' / ' + SAYI + ' doğru', x, H - (dik ? 92 : 22));
    g.textAlign = 'right';
    g.fillText('Sen de dene: izmir.cloud/#test', W - x, H - (dik ? 92 : 22));
    return c;
  }
  function sonuc() {
    const dogru = dogruSayisi(), yuzde = Math.round((dogru / SAYI) * 100), [, unvan, soz] = UNVANLAR.filter(([en]) => dogru >= en).pop();
    const bas = el('h3', 'testBaslik', '%' + yuzde + ' İzmirli: ' + unvan);
    bas.tabIndex = -1;
    const resimler = el('div', 'testKartlar'), dik = kartCiz(true, dogru), yatay = kartCiz(false, dogru);
    [dik, yatay].forEach((c, i) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', (i ? 'Yatay' : 'Dikey') + ' sonuç kartı: yüzde ' + yuzde + ', ' + unvan); resimler.append(c); });
    const metin = 'Testten %' + yuzde + ' İzmirli çıktım: ' + unvan + '. Sen kaçsın?', is = el('div', 'kesfetIs');
    const olay = (tur) => K.olay('test-paylas', { tur });
    if (K.dosyaPaylasilir()) is.append(dugme('Kartı paylaş', 'paylas', async (b) => { await K.resimPaylas(b, await K.tuvalBlob(dik), 'ne-kadar-izmirliyim.jpg', metin + ' ' + ADRES); olay('kart'); }, 'ana'));
    const ana = is.children.length ? '' : 'ana';
    is.append(
      dugme('Bağlantıyı kopyala', 'paylas', async (b) => { K.duyur(b, (await K.kopyala(metin + ' ' + ADRES)) ? 'Kopyalandı' : 'Kopyalanamadı'); olay('baglanti'); }, ana),
      dugme('Hikâye boyu indir', 'indir', async (b) => { K.indir(await K.tuvalBlob(dik), 'ne-kadar-izmirliyim-hikaye.jpg'); K.duyur(b, 'İndirildi'); olay('dikey'); }),
      dugme('Yatay indir', 'indir', async (b) => { K.indir(await K.tuvalBlob(yatay), 'ne-kadar-izmirliyim.jpg'); K.duyur(b, 'İndirildi'); olay('yatay'); }),
      dugme('Yeni sorularla dene', 'donSag', () => { oyun = { sorular: sec(), i: 0, bitti: false }; ciz(true); })
    );
    govde.append(bas, el('p', 'kesfetGiris', soz + ' (' + dogru + '/' + SAYI + ' doğru)'), resimler, is, nedenSor());
    const yanlislar = oyun.sorular.filter((s) => s.secim !== s.q.c[0]);
    if (yanlislar.length) {
      const d = el('details', 'katlanir'), ul = el('ul', 'testKacan');
      d.append(el('summary', '', 'Kaçanlar (' + yanlislar.length + ')'), ul);
      yanlislar.forEach((s) => { const li = el('li'); li.append(el('span', '', s.q.s), el('b', '', s.q.c[0])); ul.append(li); });
      govde.append(d);
    }
    IZ.bulten.davet('test', govde);
    bas.focus({ preventScroll: true });
  }
  function ciz(odakla) {
    govde.textContent = '';
    document.getElementById('kesfet').scrollTop = 0;
    if (!oyun) giris(); else if (oyun.bitti) sonuc(); else soruCiz(odakla);
  }
  K.bolumEkle({ id: 'test', ad: 'Test', ciz: (kap) => { govde = kap; ciz(); } }, 'kartpostal');
})();
