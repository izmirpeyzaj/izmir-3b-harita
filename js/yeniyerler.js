// Endüstri mirası, İlk Kurşun Anıtı ve Yarımada (Çeşme, Urla, Seferihisar): bilgi kartı verisi, haritadaki yeri, modelleri ve hazır rotalar.
// Bilgiler resmî sayfalar, akademik yazılar ve basın haberlerinden derlendi; konumları araclar/oteller_yerlestir.js bulur (yeni).
// js/oteller.js'ten sonra yüklenir; modeller IZ.modelKurucu ile kurulur.
(function () {
  const IZ = (window.IZ = window.IZ || {});

  // <YERLESIM> araclar/oteller_yerlestir.js yeni yazar; elle düzenlemeyin. konum: harita (x doğu, y kuzey), donus: ön cephenin yönü, olcek: yer darsa küçültme
  const YERLESIM = {
    'cesme-marina': { konum: [-197.4, -26.3], donus: -1.31, olcek: 1 },
    'urla-karantina-adasi': { konum: [-155.5, -20.6], donus: -0.13, olcek: 1 },
    'ildiri': { konum: [-185.4, -13.2], donus: -1.83, olcek: 1 },
    'ilica-plaji': { konum: [-188.5, -27.1], donus: -1.44, olcek: 0.85 },
    'alacati-sorf': { konum: [-190.6, -54.8], donus: -1.05, olcek: 1 },
    'dalyankoy': { konum: [-195.6, -19.2], donus: 1.57, olcek: 1 },
    'ilk-kursun-aniti': { konum: [-1.9, -1.3], donus: -0.5, olcek: 1, duraklar: [['tramvay', 'Konak İskele', 118], ['metro', 'Konak', 210], ['vapur', 'Konak', 240]] },
    'izmir-elektrik-fabrikasi': { konum: [49.1, 50.6], donus: 0.88, olcek: 0.7, duraklar: [['tramvay', 'Havagazı', 196], ['tren', 'Alsancak', 707], ['metro', 'Halkapınar', 1211]] },
    'tmo-alsancak-silolari': { konum: [42, 52.3], donus: -0.04, olcek: 0.7, duraklar: [['tramvay', 'Alsancak Gar', 143], ['tren', 'Alsancak', 156], ['vapur', 'Alsancak', 672]] },
    'tuzakoglu-un-fabrikasi': { konum: [69.9, 33.4], donus: 0.01, olcek: 0.7, duraklar: [['tramvay', 'Üniversite', 343], ['metro', 'Halkapınar', 404], ['tren', 'Halkapınar', 407]] },
    'bomonti-nektar-bira-fabrikasi': { konum: [77.9, 35.3], donus: -1.55, olcek: 1, duraklar: [['tramvay', 'Üniversite', 448], ['tren', 'Halkapınar', 498], ['metro', 'Halkapınar', 504]] },
    'camlik-buharli-lokomotif-muzesi': { konum: [69.3, -179.7], donus: -2.83, olcek: 1 },
    'alacati-ot-festivali': { konum: [-182.3, -50.7], donus: 2.52, olcek: 1 },
    'germiyan': { konum: [-182.5, -55], donus: 2.64, olcek: 1 },
    'urla-sanat-sokagi': { konum: [-155.5, -50.4], donus: 1.82, olcek: 1 },
    'urla-bag-yolu': { konum: [-150.9, -73.1], donus: 1.8, olcek: 1 },
    'barbaros-koyu': { konum: [-175.7, -38.7], donus: 1.84, olcek: 1 },
    'necati-cumali-evi': { konum: [-150.1, -51], donus: -1.32, olcek: 1 },
    'seferihisar-cittaslow': { konum: [-116.3, -113.7], donus: -0.73, olcek: 1 },
    'akkum': { konum: [-134.5, -98], donus: 0.73, olcek: 1 }
  };
  // </YERLESIM>

  // gercek: [enlem, boylam]
  IZ.YENIYERLER = [
    {
      id: 'ilk-kursun-aniti', ad: 'İlk Kurşun Anıtı (Hasan Tahsin)', kategori: 'anit', tur: 'anit', ilce: 'Konak', semt: 'Konak Meydanı', yil: '1974', gercek: [38.4194, 27.1284], alan: 2.0,
      aciklama: 'Konak Meydanı\'ndaki bu anıt, asıl adı Osman Nevres olan gazeteci Hasan Tahsin\'in anısına dikildi. Hasan Tahsin, Yunan birliklerinin İzmir\'e çıktığı 15 Mayıs 1919\'da, işgalin ilk gününde Yunan askerlerince öldürüldü. İşgale karşı ilk kurşunu onun attığı kabul edilir; tarihçiler bu konuda aynı görüşte değildir. Heykeltıraş Turgut Pura\'nın eseri olan anıt, 15 Mayıs 1974\'te açıldı. Heykelin bir elinde silah, öbür elinde bayrak var. Kaidenin iki yanındaki kabartmalar Kurtuluş Savaşı\'nın insanlarını anlatır. Her 15 Mayıs\'ta burada anma töreni yapılır.',
      web: 'https://ktb.gov.tr/EN-118989/hasan-tahsin-recep.html', webTur: 'resmi', ilgi: ['tarih']
    },
    {
      id: 'izmir-elektrik-fabrikasi', ad: 'İzmir Elektrik Fabrikası', kategori: 'tarihi', tur: 'fabrika', ilce: 'Konak', semt: 'Umurbey (eski Darağaç), Alsancak liman arkası', yil: '1928', gercek: [38.4396, 27.156], alan: 3.2,
      aciklama: 'Bir zamanlar Darağaç denen liman arkasında duran bu fabrika, İzmir\'in sokaklarını ve tramvaylarını elektrikle buluşturdu. Yapımına 1926\'da Belçikalı Traction-Elektricite şirketi başladı, santral 1928\'de çalışmaya geçti. Uzun yıllar kente elektrik verdi, 1989\'da üretimi durdu. 1998\'de korunması gerekli kültür varlığı olarak tescillendi. Yapı bugün boş ve harap durumda, içi gezilemiyor. Geleceği ise hâlâ tartışılıyor.',
      web: 'https://www.cumhuriyet.com.tr/cumhuriyet-in-egesi/elektrik-fabrikasi-na-imar-tehdidi-2493906', webTur: 'site', ilgi: ['tarih']
    },
    {
      id: 'tmo-alsancak-silolari', ad: 'TMO Alsancak Siloları', kategori: 'modern', tur: 'fabrika', ilce: 'Konak', semt: 'Umurbey, Alsancak limanı', yil: '1958', gercek: [38.4409, 27.1481], alan: 3.2,
      aciklama: 'Alsancak Garı\'nın karşısında yan yana dizilen bu dev beton silindirler, Toprak Mahsulleri Ofisi\'nin tahıl silolarıdır. 1958\'de, demiryolu ile limanın buluştuğu yerde yapıldılar. İçeride otuz altı büyük silindir ve on sekiz küçük yıldız biçimli göz bulunur. Kuzeydeki on bir katlı kulede tahıl alınır, ayrılır ve boşaltılır. Burası gezilecek bir müze değil, tahıl deposudur, bu yüzden dışarıdan seyredilir.',
      web: 'https://www.visitizmir.org/tr/Destinasyon/262', webTur: 'site', ilgi: ['tarih']
    },
    {
      id: 'tuzakoglu-un-fabrikasi', ad: 'Tuzakoğlu Un Fabrikası (Meslek Fabrikası)', kategori: 'tarihi', tur: 'fabrika', ilce: 'Konak', semt: 'Halkapınar', yil: '20. yüzyıl başı (1908 deniyor)', gercek: [38.4354, 27.164], alan: 3.0,
      aciklama: 'Halkapınar\'daki bu taş yapı, 20. yüzyılın başlarında un fabrikası olarak çalışıyordu ve adını kurucularından Tuzakoğlu\'ndan aldı. Uzun süre boş kaldıktan sonra Büyükşehir Belediyesi onu onardı ve 2016\'da Meslek Fabrikası adıyla açtı. İzmirliler burada kurslara katılıp meslek öğrendi. Mülkiyeti Vakıflar\'a geçince kurslar Nisan 2026\'da durdu, bina boşaltıldı. Önündeki anıt, 9 Eylül 1922\'de burada şehit düşen süvarileri anar.',
      web: 'https://www.evrensel.net/haber/5986054/meslek-fabrikasinin-kapanmasi-780-kisinin-egitimi-yarim-kaldi', webTur: 'site', ilgi: ['tarih']
    },
    {
      id: 'bomonti-nektar-bira-fabrikasi', ad: 'Bomonti-Nektar (Aydın) Bira Fabrikası', kategori: 'tarihi', tur: 'fabrika', ilce: 'Konak', semt: 'Halkapınar', yil: '1912', gercek: [38.4336, 27.1631], alan: 3.0,
      aciklama: 'Bomonti ve Nektar şirketleri 1912\'de birleşti ve o yıllarda Halkapınar\'da Aydın Bira Fabrikası adıyla yeni bir tesis kurdu. Bira üretimi sona erince burada önce şarap, sonra 2004\'e kadar rakı yapıldı. Avlulu fabrikanın dokuz tarihi binası onarıldı. Bugün bu yapılar, yüksek kuleleriyle tanınan Mahall Bomonti projesinin içinde yer alıyor. Eski taş binalarla gökdelenler burada yan yana duruyor.',
      web: 'https://www.turkerler.com/proje/mahall-bomonti-izmir/122', webTur: 'site', ilgi: ['tarih']
    },
    {
      id: 'urla-karantina-adasi', ad: 'Urla Karantina Adası ve Tahaffuzhane', kategori: 'tarihi', tur: 'ada', ilce: 'Urla', semt: 'İskele', yil: '1860\'lar', gercek: [38.3725, 26.7874], alan: 3.4, dis: true,
      aciklama: 'Urla kıyısında, karaya dar bir yolla bağlanan bu ada, Osmanlı döneminin karantina merkeziydi. 1860\'larda kurulan tahaffuzhanede gemiyle gelen yolcular yıkanır, muayene edilir, eşyaları özel makinelerde buharla temizlenirdi. Hasta olanlar iyileşene kadar burada kalırdı. Ada 1950\'lerden sonra hastane olarak kullanıldı. Yapıların onarımı 2023 sonunda bitti. 2024 haberlerine göre ada serbest ziyarete kapalı, yalnız randevulu gruplar gezebiliyor. Müze olması planlanıyor.',
      web: 'https://www.istiklal.com.tr/foto-galeri/osmanli-mirasi-karantina-adasi-yenilendi-tam-3-yil-surdu-941447h', webTur: 'site', ilgi: ['tarih', 'doga']
    },
    {
      id: 'camlik-buharli-lokomotif-muzesi', ad: 'Çamlık Buharlı Lokomotif Müzesi', kategori: 'kultur', tur: 'acikmuze', ilce: 'Selçuk', semt: 'Çamlık', yil: '1997 (kuruluşu 1991)', gercek: [37.8843, 27.3817], alan: 3.2, dis: true,
      aciklama: 'Selçuk\'un Çamlık köyündeki bu açık hava müzesi eski İzmir-Aydın hattının üzerinde kuruldu. Müzede Almanya\'dan Amerika\'ya pek çok ülkede yapılmış otuz dolayında buharlı lokomotif var. Bir bölümü, lokomotifleri çevirmeye yarayan büyük döner köprünün etrafına dizilmiş. Atatürk\'ün kullandığı salon vagonu da burada. Müze, üç aylık bakımın ardından Temmuz 2026\'da yeniden ziyarete açıldı.',
      web: 'https://en.wikipedia.org/wiki/%C3%87aml%C4%B1k_Railway_Museum', webTur: 'vikipedi', ilgi: ['muze', 'tarih', 'cocuk']
    },
    {
      id: 'ildiri', ad: 'Ildırı ve Erythrai', kategori: 'antik', tur: 'koy', ilce: 'Çeşme', semt: 'Ildır', gercek: [38.3827, 26.4807], alan: 3.0, dis: true,
      aciklama: 'Ildırı, balıkçı tekneleri ve gün batımıyla sevilen sakin bir kıyı köyüdür. Köyün yanındaki tepede ise on iki İyon kentinden biri olan Erythrai uyur. Adının, toprağının kızıl renginden geldiği düşünülür; bu yüzden ona Kızıl Kent de denir. Tepenin kuzey yamacında MÖ 3. yüzyıldan kaldığı sanılan tiyatroyu, en yüksek düzlükte Athena Tapınağı\'nın kalıntılarını görürsünüz. Kenti bir zamanlar yaklaşık beş kilometrelik bir sur çevreliyordu. Erythrai, eski çağda kadın kâhini Sibyl ile de ün salmıştı.',
      web: 'https://izmir.ktb.gov.tr/EN-240331/erythrai-ildiri-cesme.html', webTur: 'site', ilgi: ['tarih', 'doga']
    },
    {
      id: 'ilica-plaji', ad: 'Ilıca Plajı ve Termal Suları', kategori: 'doga', tur: 'plaj', ilce: 'Çeşme', semt: 'Ilıca', gercek: [38.3092, 26.3725], alan: 3.0, dis: true,
      aciklama: 'Ilıca, adını sıcak su kaynaklarından alır. Bu kaynakların bir kısmı denizin içindedir; termal su dipten yükselip deniz suyuna karışır. Yalnızca Ilıca Koyu\'nda 250\'den fazla sıcak su kaynağı belirlenmiştir. Plajın kumu ince ve açık renkli, denizi turkuazdır. Su uzun süre sığ kalır, kıyıdan epeyce açığa kadar yürüyebilirsiniz. Semt, 19. yüzyılın sonlarında İzmirlilerin yazlık yeri olarak büyümeye başladı. Bugün de geniş kumsalıyla çocuklu ailelerin rahat ettiği bir kıyıdır.',
      ulasim: 'Fahrettin Altay\'daki ilçe terminalinden Çeşme yönüne otobüs kalkar; terminale metroyla gelinir. Ilıca\'ya uğrayan seferi seçin. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://tr.wikipedia.org/wiki/Ilıca,_Çeşme', webTur: 'vikipedi', ilgi: ['doga', 'cocuk', 'eglence']
    },
    {
      id: 'alacati-sorf', ad: 'Alaçatı Koyunda Rüzgâr Sörfü', kategori: 'eglence', tur: 'plaj', ilce: 'Çeşme', semt: 'Alaçatı', gercek: [38.2496, 26.385], alan: 3.0, dis: true,
      aciklama: 'Alaçatı\'nın güneyindeki bu koyda rüzgâr güçlü eser, su ise sakin kalır. Denizin çok sığ olması koyu rüzgâr sörfü için güvenli ve özel bir yer yapar. Yeni başlayanlar buradaki okullarda ilk adımlarını atar, ustalar aynı suda hız yapar. Rüzgârlı mevsim mayıstan ekime kadar sürer; yaz ortasında kuzey rüzgârı öne çıkar. Dünyanın birçok yerinden sörfçü bu dönemde buraya gelir. Sörf yapmasanız bile, turkuaz suda kayan renkli yelkenleri kıyıdan izlemek çok keyiflidir.',
      web: 'https://izmir.ktb.gov.tr/EN-348267/windsurf.html', webTur: 'site', ilgi: ['eglence', 'doga']
    },
    {
      id: 'alacati-ot-festivali', ad: 'Alaçatı Pazarı ve Ot Festivali', kategori: 'alisveris', tur: 'koy', ilce: 'Çeşme', semt: 'Alaçatı', yil: '2010', gercek: [38.2837, 26.3753], alan: 2.6, dis: true,
      aciklama: 'Alaçatı\'da cumartesi günleri kurulan pazarda çevreden gelen üreticiler sebze, meyve ve yöre otlarını tezgâha dizer. Mevsimine göre enginar, şevketi bostan ve deniz börülcesi bulursunuz. Bu kültürü yaşatmak için 2010\'da Alaçatı Ot Festivali doğdu. Festivalde sokaklar tezgâhlarla dolar, aşçılar ot yemekleri pişirir, söyleşilerde bitkiler tanıtılır. Amaçlardan biri de unutulmaya yüz tutmuş ot yemeklerini yeniden sofraya taşımaktır.',
      web: 'https://www.visitizmir.org/en/Destination/22873', webTur: 'site', ilgi: ['yeme', 'alisveris', 'eglence']
    },
    {
      id: 'cesme-marina', ad: 'Çeşme Marina', kategori: 'eglence', tur: 'yatlimani', ilce: 'Çeşme', semt: 'Çeşme merkez', yil: '2010', gercek: [38.3216, 26.3013], alan: 3.0, dis: true,
      aciklama: 'Çeşme Marina, ilçe merkezinin kıyısında 2010\'da açıldı. Denizde 400, karada 100 tekne alacak büyüklükte planlandı. Tasarımında, Fransa\'daki ünlü kıyı yerleşimi Port Grimaud\'ya da imza atan Atelier Xavier Bohl ile Ayyapı Mimarlık çalıştı. Rıhtım boyunca yürürken bir yanda yelkenli direklerini, öbür yanda kafeleri ve dükkânları görürsünüz. Marina yalnız yazın değil, on iki ay açık kalacak biçimde kuruldu. Çeşme Kalesi de yakındadır; ikisini aynı yürüyüşte gezebilirsiniz.',
      ulasim: 'Fahrettin Altay\'daki ilçe terminalinden Çeşme yönüne otobüs kalkar; terminale metroyla gelinir. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://www.yeniasir.com.tr/izmir/2010/07/28/cesme_marinayi_yildirim_acacak', webTur: 'site', ilgi: ['eglence', 'alisveris', 'yeme']
    },
    {
      id: 'dalyankoy', ad: 'Dalyanköy', kategori: 'yeme', tur: 'koy', ilce: 'Çeşme', semt: 'Dalyan', gercek: [38.3558, 26.3104], alan: 2.8, dis: true,
      aciklama: 'Dalyanköy, Çeşme\'nin kuzeyinde, korunaklı bir koyun kıyısında kurulmuş eski bir balıkçı köyüdür. Eskiden Rum balıkçıların yaşadığı köye, mübadeleyle Selanik ve çevresinden gelenler yerleşti. Köy bugünkü adını 1940\'ta aldı. Limanda balıkçı tekneleri ile yatlar yan yana bağlanır. Kıyı boyunca balık sofraları kurulur; masalar denize öyle yakındır ki tekneler yanı başında sallanır. Çeşme merkezine yalnızca dört kilometre uzaktadır, akşamüstü gezmesi için çok güzeldir.',
      web: 'https://tr.wikipedia.org/wiki/Dalyan,_Çeşme', webTur: 'vikipedi', ilgi: ['yeme', 'doga']
    },
    {
      id: 'germiyan', ad: 'Germiyan Köyü', kategori: 'kultur', tur: 'koy', ilce: 'Çeşme', semt: 'Germiyan', gercek: [38.3154, 26.4649], alan: 2.5, dis: true,
      aciklama: 'Germiyan\'da duvarlar çiçek açar. Köyün sakini Nuran Erden önce evindeki sandalyeleri boyadı, sonra fırçasını sokaklara taşıdı. Bugün beyaz duvarlarda, hatta elektrik direklerinde onun renkli çiçekleri ve ağaçları vardır. Köy, 2016\'da Türkiye\'nin ilk Slow Food köyü olarak tanıtıldı. Bunun ardında eski üretim yöntemlerini yaşatma ve sebzeyi kendi mevsiminde yetiştirme isteği yatar. Ekşi mayalı Germiyan ekmeği ve kopanisti peyniri yörenin en bilinen tatlarındandır.',
      web: 'https://hurriyetdailynews.com/turkeys-first-slow-food-neighborhood--99245', webTur: 'site', ilgi: ['yeme', 'alisveris']
    },
    {
      id: 'urla-sanat-sokagi', ad: 'Urla Sanat Sokağı', kategori: 'kultur', tur: 'koy', ilce: 'Urla', semt: 'Urla merkez', gercek: [38.322, 26.765], alan: 2.6, dis: true,
      aciklama: 'Urla\'nın merkezindeki bu taş döşeli sokakta sanatçılar hem üretir hem de yaptıklarını satar. Zafer Caddesi üzerindeki sokak bugün Sanat Sokağı adıyla tanınır. Eski evlerinin bir bölümü koruma altındadır; birçoğu onarılarak atölye, galeri ve kafeye dönüşmüştür. Kapılardan içeri bakarken seramikle, resimle ve el işleriyle karşılaşırsınız. Çok yakındaki Malgaca Pazarı da Urla\'nın en eski çarşı köşelerindendir. Burası içinden geçip gidilen bir yol değil, yavaş yavaş gezilecek bir yerdir.',
      ulasim: 'Metroyla Fahrettin Altay\'a, oradan ESHOT otobüsüyle Urla\'ya gidilir. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://dergipark.org.tr/tr/pub/dae/issue/73099/1138651', webTur: 'site', ilgi: ['alisveris', 'eglence', 'tarih']
    },
    {
      id: 'urla-bag-yolu', ad: 'Urla Bağ Yolu', kategori: 'doga', tur: 'bag', ilce: 'Urla', semt: 'Kuşçular çevresi', yil: '2016', gercek: [38.272, 26.744], alan: 2.8, dis: true,
      aciklama: 'Urla\'da bağcılık çok eskidir. Antik Klazomenai\'de üretilen ürünler, MÖ 7. yüzyıldan başlayarak kendine özgü amforalarla Karadeniz ve Batı Akdeniz kıyılarına gidiyordu. Bugün Urla Bağ Yolu, bu geçmişi yaşayan bağlarla buluşturur. Yol boyunca asma sıraları, zeytinlikler, çam ormanları ve taş kır evleri görürsünüz. Bir zamanlar kaybolmaya yüz tutan Urla Karası üzümü de bu topraklarda yeniden yetiştiriliyor. Bağların yeşili yazın, sonbahar renkleri ise hasattan sonra ayrı güzeldir.',
      web: 'https://goturkiye.com/vineyards/urla-vineyard-route', webTur: 'site', ilgi: ['doga', 'yeme', 'tarih']
    },
    {
      id: 'barbaros-koyu', ad: 'Barbaros Köyü ve Oyuklar', kategori: 'kultur', tur: 'koy', ilce: 'Urla', semt: 'Barbaros', gercek: [38.3236, 26.5803], alan: 2.5, dis: true,
      aciklama: 'Barbaros\'ta sizi ilk karşılayan bir korkuluk olabilir. Burada bostan korkuluğuna oyuk denir. Köylüler 2016\'da ilk Oyuk Festivali\'ni düzenledi; o günden beri el yapımı, rengârenk oyuklar sokakları süslüyor. Köyde Çat Kapı Evleri de vardır: bazı aileler evlerini konuklara açar ve ev yemekleri sunar. Çevrede göletler, eski su kuyuları ve bağlar uzanır. Barbaros, 2025\'te Birleşmiş Milletler Turizm Örgütü\'nün En İyi Turizm Köyleri arasına girdi.',
      web: 'https://tourism-villages.unwto.org/en/?p=23992', webTur: 'site', ilgi: ['eglence', 'yeme', 'cocuk']
    },
    {
      id: 'necati-cumali-evi', ad: 'Necati Cumalı Anı ve Kültür Evi', kategori: 'kultur', tur: 'ev', ilce: 'Urla', semt: 'Urla merkez', gercek: [38.3231, 26.764], alan: 2.3, dis: true,
      aciklama: 'Şair ve yazar Necati Cumalı\'nın ailesi, mübadeleyle gelip Urla\'ya yerleşti. Cumalı bu kasabada büyüdü, sonra bir süre Urla ve İzmir\'de avukatlık yaptı. Burada tanıdığı insanlar ve gördüğü davalar şiirlerine, öykülerine ve oyunlarına sızdı. Bahçe içindeki bu taş ev, ailesinin bağışıyla onun anısına ayrıldı. İçeride kişisel eşyaları, fotoğrafları ve eserleri sergilenir; alt katta bir de kitaplık odası vardır. Ev, Cumalı\'nın adını taşıyan caddenin üzerindedir.',
      ulasim: 'Metroyla Fahrettin Altay\'a, oradan ESHOT otobüsüyle Urla\'ya gidilir. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://tr.wikipedia.org/wiki/Necati_Cumalı', webTur: 'vikipedi', ilgi: ['muze', 'tarih']
    },
    {
      id: 'seferihisar-cittaslow', ad: 'Seferihisar, Sakin Şehir', kategori: 'kultur', tur: 'koy', ilce: 'Seferihisar', semt: 'Seferihisar merkez', yil: '2009', gercek: [38.1968, 26.8405], alan: 2.6, dis: true,
      aciklama: 'Seferihisar, 2009\'da Cittaslow ağına katılarak Türkiye\'nin ilk sakin şehri oldu. Simgesi salyangoz olan bu ağ, kentlerin kendi hızını, yerel üretimini ve doğasını korumasını önemser. Burada hayat biraz da mandalina kokar. Seferihisar mandalinası, 2019\'da coğrafi işaretle tescillenen satsuma tipi bir meyvedir; bahçeleri Sığacık\'tan Ürkmez\'e uzanır. Çarşıda acele etmeden dolaşın, mevsimindeyse bir mandalina soyun. Sakin şehir olmanın ne demek olduğunu en güzel böyle anlarsınız.',
      ulasim: 'Metroyla Fahrettin Altay\'a, oradan ESHOT otobüsüyle Seferihisar\'a gidilir. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://goturkiye.com/seferihisar', webTur: 'site', ilgi: ['yeme', 'doga', 'alisveris']
    },
    {
      id: 'akkum', ad: 'Akkum Plajı', kategori: 'doga', tur: 'plaj', ilce: 'Seferihisar', semt: 'Sığacık', gercek: [38.1907, 26.7727], alan: 2.9, dis: true,
      aciklama: 'Akkum, Sığacık\'a en yakın ve en sevilen plajdır. Geniş bir koyun içinde, turkuaz bir denize bakar. Koyda esen rüzgâr burayı rüzgâr sörfüne uygun kılar; dalış yapanlar da bu suları sever. Büyük Akkum\'un biraz kuzeyinde Küçük Akkum adlı ikinci bir kumsal vardır. Eylülde deniz, yaz aylarına göre biraz daha ılıktır; kalabalık sevmiyorsanız bunu aklınızda tutun. Plajda engelli ziyaretçiler için rampa ve ayrılmış şezlonglar da düşünülmüştür.',
      ulasim: 'Metroyla Fahrettin Altay\'a, oradan ESHOT otobüsüyle Seferihisar\'a gidilir. Seferihisar\'dan Sığacık\'a minibüs vardır. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://www.visitizmir.org/de/Destinasyon/22552', webTur: 'site', ilgi: ['doga', 'eglence', 'cocuk']
    }
  ];
  const OLCEK = 0.5; // modelin bir birimi haritada yarım birimdir
  IZ.YENIYERLER.forEach((o) => {
    const v = Object.assign({ boy: 6, kucuk: true }, o, YERLESIM[o.id] || {});
    delete v.gercek;
    if (IZ.COG) {
      if (!YERLESIM[o.id]) return; // henüz yerleştirilmedi
      IZ.COG.gercek[o.id] = o.gercek;
      IZ.COG.olcek[o.id] = OLCEK * v.olcek / 0.8; // js/sahne.js katalog modellerini 0,8 ile küçültür
      if (v.duraklar) IZ.COG.ulasim[o.id] = v.duraklar;
    }
    delete v.duraklar;
    delete v.olcek;
    IZ.YERLER.push(v);
  });
  IZ.YERLER.sort((a, b) => IZ.ILCELER.indexOf(a.ilce) - IZ.ILCELER.indexOf(b.ilce) || !!a.kucuk - !!b.kucuk);

  // Hazır rotalar: listede bu sırayla görünür, tur da bu sırayla gezer
  IZ.ROTALAR = [
    { id: 'daragac', ad: 'Darağaç Yürüyüşü', anlat: 'Limanın arkasındaki Darağaç, İzmir\'in ilk sanayi mahallesiydi. Gardan Halkapınar\'a uzanan bu yolda havagazı, elektrik, un ve bira üretilirdi. Bacalar sustu, taş ve tuğla hâlâ konuşuyor. Bazı yapılar kapalıdır; onları dışarıdan izleyin.', yerler: ['alsancak-gari', 'tmo-alsancak-silolari', 'havagazi', 'izmir-kultur-sanat-fabrikasi', 'izmir-elektrik-fabrikasi', 'tuzakoglu-un-fabrikasi', 'bomonti-nektar-bira-fabrikasi'] },
    { id: 'kara-tren', ad: 'Kara Tren', anlat: 'Anadolu\'nun ilk demiryolu 1860\'ta Alsancak\'tan yola çıktı, 1862\'de Selçuk\'a, 1866\'da Aydın\'a vardı. Aynı yolu izleyin: garın önündeki 97 numaralı kara trenden başlayın, ovayı geçin, Efes\'te mola verin, emekli lokomotiflerin yanında inin.', yerler: ['alsancak-gari', 'metropolis', 'efes', 'sirince', 'camlik-buharli-lokomotif-muzesi'] },
    { id: 'yarimada', ad: 'Yarımada Rotası', anlat: 'Seferihisar\'da mandalina kokusuyla başlar, Urla\'nın bağlarından geçer, Alaçatı\'nın rüzgârına karışır, Çeşme\'de günü batırır. Acele yok: burada en güzel şey yolda oyalanmaktır.', yerler: ['seferihisar-cittaslow', 'sigacik-kalesi', 'akkum', 'teos', 'urla-klazomenai', 'urla-karantina-adasi', 'urla-sanat-sokagi', 'necati-cumali-evi', 'urla-bag-yolu', 'barbaros-koyu', 'germiyan', 'ildiri', 'ilica-plaji', 'alacati', 'alacati-ot-festivali', 'alacati-sorf', 'cesme-marina', 'cesme-kalesi', 'dalyankoy'] }
  ];

  // ---------- Modeller ----------
  // js/oteller.js ile aynı ölçü: yerel birim yaklaşık bir kat, haritada yarım birim. Ön cephe +z.
  const M = {}, PI = Math.PI;
  const DUZ = { doku: 'duz' }, SIVA = { doku: 'siva' }, TAS = { doku: 'tas' }, TUGLA = { doku: 'tugla' }, MOLOZ = { doku: 'moloz' }, BETON = { doku: 'beton' }, AHSAP = { doku: 'ahsap' }, METAL = { doku: 'metal' }, MERMER = { doku: 'mermer' }, CIM = { doku: 'cim' }, PARKE = { doku: 'parke' };
  const KIREMIT = '#a65f48', KUM = '#e3d2a8';
  const koy = (...a) => IZ.koy(...a);
  // Beşik çatı: mahya x boyunca (yan = true ise z boyunca)
  function cati(K, x, y, z, w, h, d, renk, yan) { K.g.add(koy(yan ? IZ.besikCati(w, h, d, renk) : IZ.besikCati(d, h, w, renk), x, y, z, yan ? 0 : PI / 2)); }
  // Üçgen alınlıklı kütle: duvar rengi alınlıkta sürer, çatı azıcık taşar
  function alinlikli(K, x, z, w, h, d, tepe, duvar, doku, catiR, yan) {
    K.kutu(x, 0.12, z, w, h, d, duvar, doku);
    const [a, b] = yan ? [w, d] : [d, w];
    K.g.add(koy(IZ.besikCati(a, tepe, b, duvar, doku), x, 0.12 + h, z, yan ? 0 : PI / 2));
    const s = Math.hypot(a / 2, tepe) + 0.12, e = Math.atan2(tepe, a / 2);
    for (const q of [-1, 1]) {
      const l = IZ.kutu(s, 0.07, b + 0.2, catiR, catiR === KIREMIT ? { doku: 'kiremit' } : METAL), g = new window.THREE.Group();
      l.position.set(q * (a / 4 + 0.03), tepe / 2 - 0.01, 0); l.rotation.z = -q * e; g.add(l);
      K.g.add(koy(g, x, 0.12 + h, z, yan ? 0 : PI / 2));
    }
  }
  function tekne(K, x, y, z, b, ry, renk, yelken) {
    const t = new window.THREE.Group();
    t.add(IZ.kabarik([[-0.5 * b, -0.15 * b], [0.28 * b, -0.15 * b], [0.62 * b, 0], [0.28 * b, 0.15 * b], [-0.5 * b, 0.15 * b]], 0.13 * b, '#f4f2ec', DUZ), koy(IZ.kabarik([[-0.52 * b, -0.17 * b], [0.29 * b, -0.17 * b], [0.66 * b, 0], [0.29 * b, 0.17 * b], [-0.52 * b, 0.17 * b]], 0.045 * b, renk, DUZ), 0, 0.12 * b, 0));
    t.add(koy(IZ.kutu(0.36 * b, 0.15 * b, 0.19 * b, yelken ? '#a98a63' : '#eef0ee', DUZ), yelken ? 0 : -0.12 * b, 0.15 * b, 0));
    if (yelken) t.add(koy(IZ.silindir(0.013, 0.022, 1.75 * b, 5, '#d5d6d2', METAL), 0.08 * b, 0.16 * b, 0), koy(IZ.kutu(0.48 * b, 0.05, 0.05, '#e9e3d4', DUZ), -0.16 * b, 0.44 * b, 0));
    else t.add(koy(IZ.kutu(0.4 * b, 0.03 * b, 0.23 * b, renk, DUZ), -0.12 * b, 0.3 * b, 0));
    K.g.add(koy(t, x, y, z, ry));
  }
  function semsiye(K, x, y, z, renk) { K.g.add(koy(IZ.silindir(0.02, 0.02, 0.62, 5, '#b99b6d', AHSAP), x, y, z), koy(IZ.koni(0.42, 0.22, 10, renk, DUZ), x, y + 0.56, z)); }
  function tezgah(K, x, z, ry, renk, urun) {
    const t = new window.THREE.Group();
    t.add(koy(IZ.kutu(1.1, 0.34, 0.55, '#a98458', AHSAP), 0, 0, 0));
    for (const s of [-1, 1]) for (const q of [-1, 1]) t.add(koy(IZ.silindir(0.018, 0.018, 1.0, 4, '#6f5a43', AHSAP), s * 0.54, 0, q * 0.3));
    for (let i = 0; i < 5; i++) { const d = koy(IZ.kutu(0.24, 0.03, 0.8, i % 2 ? '#f0ebdd' : renk, DUZ), -0.48 + i * 0.24, 1.0, 0); d.rotation.x = 0.16; t.add(d); }
    urun.forEach((u, i) => { for (let k = 0; k < 4; k++) t.add(koy(IZ.kure(0.075, u, DUZ), -0.42 + i * (0.84 / Math.max(1, urun.length - 1)) + (k % 2) * 0.09 - 0.04, 0.37, -0.12 + (k >> 1) * 0.2)); });
    K.g.add(koy(t, x, 0.12, z, ry));
  }
  // Taş köy evi: panjurlu pencereler, kiremit çatı
  function ev(K, x, z, w, h, d, ry, duvar, panjur, doku, kirma) {
    const c = Math.cos(ry), q = Math.sin(ry), kat = Math.max(1, Math.round(h / 0.95));
    K.kutu(x, 0.12, z, w, h, d, duvar, doku || SIVA, ry);
    K.g.add(koy(kirma ? IZ.piramit(w + 0.3, Math.min(w, d) * 0.32, d + 0.3, KIREMIT) : IZ.besikCati(d + 0.3, d * 0.3, w + 0.3, KIREMIT), x, 0.12 + h, z, kirma ? ry : ry + PI / 2));
    for (const s of [1, -1]) {
      const ox = x + q * s * d / 2, oz = z + c * s * d / 2, yon = ry + (s < 0 ? PI : 0), n = Math.max(2, Math.round(w / 0.75));
      for (let k = 0; k < kat; k++) for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) / 2) * (w / n), px = ox + u * c, pz = oz - u * q, kapi = k === 0 && s > 0 && i === (n >> 1);
        if (kapi) { K.kutu(px + q * 0.02, 0.12, pz + c * 0.02, 0.3, 0.66, 0.05, panjur, AHSAP, ry); continue; }
        K.levha(K.r() < 0.6 ? 'oda' : 'sonuk', px + q * s * 0.03, 0.42 + k * 0.92, pz + c * s * 0.03, 0.22, 0.38, yon);
        for (const e of [-1, 1]) K.kutu(px + e * 0.175 * c + q * s * 0.02, 0.4 + k * 0.92, pz - e * 0.175 * q + c * s * 0.02, 0.11, 0.42, 0.05, panjur, AHSAP, ry);
      }
    }
  }
  const agaclar = (K, l, tur) => l.forEach(([x, z, s]) => K.P[tur || 'agac'](K.g, x, z, s));
  const palmiyeler = (K, l) => l.forEach(([x, z, s]) => K.P.palmiye(K.g, x, 0.12, z, s));
  // Deniz yüzeyi haritada -0,55'tedir; modelin kendi ölçüsünde kaç birim aşağıda kaldığı küçültmesine bağlıdır
  const denizY = (id) => -0.55 / (0.8 * (((IZ.COG || {}).olcek || {})[id] || 0.625));
  let sigMat = null;
  // Kıyının önündeki sığ su: iç içe saydam lekeler, açığa doğru haritanın denizine karışır
  function sigSu(K, y, z0, w, d, renk) {
    const THREE = window.THREE;
    sigMat = sigMat || {};
    const m = sigMat[renk || 0] = sigMat[renk || 0] || new THREE.MeshStandardMaterial({ color: renk || '#7fdcd2', roughness: 0.25, transparent: true, opacity: 0.3, depthWrite: false });
    for (let k = 0; k < 4; k++) {
      const u = 1 - k * 0.2, sh = new THREE.Shape(), n = 28;
      for (let i = 0; i <= n; i++) { const a = PI * i / n, r = 1 + Math.sin(a * 7 + k * 2) * 0.025, x = Math.cos(a), q = Math.sin(a); sh[i ? 'lineTo' : 'moveTo'](Math.sign(x) * Math.pow(Math.abs(x), 0.55) * (w / 2 + 0.3) * (0.82 + u * 0.18) * r, -(z0 + Math.pow(q, 0.7) * d * u * r)); }
      const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2);
      const l = new THREE.Mesh(g, m); l.position.y = y + 0.03 + k * 0.02; l.renderOrder = 2 + k; l.userData.canli = true; l.receiveShadow = true; K.g.add(l);
    }
  }
  // Karanın altı: denize kadar inen gövde
  function govde(K, w, z0, z1, y, renk) { K.kutu(0, y - 0.3, (z0 + z1) / 2, w, 0.3 - y, z1 - z0, renk || '#cdb98f', MOLOZ); }
  function plaj(K, w, d, kiyi, y, susuz) { // arkada kum, önde suya yumuşakça inen eğim ve sığ su
    const THREE = window.THREE, sh = new THREE.Shape(), b = Math.max(0.5, (0.14 - y) * 1.15), n = 8;
    sh.moveTo(d / 2, y - 0.3); sh.lineTo(d / 2, 0.14); // yerel x = -z
    for (let i = 0; i <= n; i++) { const u = i / n; sh.lineTo(-(kiyi - 0.35 + u * (b + 0.5)), 0.14 + (y - 0.24) * u * u * (2.4 - 1.4 * u)); }
    sh.lineTo(-(kiyi + b + 0.15), y - 0.3); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(PI / 2);
    const m = new THREE.Mesh(g, IZ.mat(KUM, SIVA)); m.receiveShadow = true; K.g.add(m);
    if (!susuz) sigSu(K, y, kiyi + b * 0.62, w, d / 2 - kiyi + 1.2);
  }

  // İlk Kurşun Anıtı: Turgut Pura'nın heykeli. Kırmızı granit kaide öne doğru genişler, yanlarında tunç kabartma
  M['ilk-kursun-aniti'] = function () {
    const K = IZ.modelKurucu(201), THREE = window.THREE, G = '#8d4436', GA = '#a85a4a', gran = { doku: 'mermer', puruz: 0.32 };
    K.kutu(0, 0, 0, 4.6, 0.12, 4.2, '#c3bbaa', PARKE);
    K.kutu(0, 0.12, 0.1, 3.3, 0.42, 2.9, G, gran);
    const yan = new THREE.Shape([[-1.15, 0], [0.55, 0], [0.98, 0.95], [0.72, 1.42], [-1.15, 1.42]].map((q) => new THREE.Vector2(q[0], q[1])));
    const geo = new THREE.ExtrudeGeometry(yan, { depth: 2.1, bevelEnabled: false }); geo.translate(0, 0, -1.05); geo.rotateY(-PI / 2);
    K.g.add(koy(new THREE.Mesh(geo, IZ.mat(GA, gran)), 0, 0.54, 0.25));
    for (const [x, h, z] of [[-0.62, 0.62, -0.5], [0.72, 0.44, -0.5], [-1.0, 0.24, -0.72]]) K.kutu(x, 1.96, z, 0.3, h, 0.42, G, gran);
    for (const [x, z] of [[-2.0, -1.8], [-1.0, -1.85], [0, -1.9], [1.0, -1.85], [2.0, -1.8]]) K.g.add(koy(IZ.kure(0.62, '#4f6b3c', { doku: 'yaprak' }), x, 0.55, z));
    // Tunç: figür, bayrak ve yan kabartmalar tek yüzeyde toplanır
    const T2 = '#4f6358', ton = ['#26352f', '#5d7a6c', '#a5bfb0'].map((q) => new THREE.Color(q)), t = new THREE.Group(), B = IZ.heykel(68);
    const cift = (f) => { f(-1); f(1); };
    // Baş ayrı kalıpta yoğrulur (1 birim): kısa taranmış saç, düz burun, belirgin çene
    const H = IZ.heykel(69);
    H.boru([0, 0.07, -0.05], [0, 0.0, -0.05], 0.222, 0.2, 0.02, [0.9, 1.06, 1.06]).boru([0, 0.02, 0.055], [0, -0.09, 0.06], 0.17, 0.158, 0.012, [0.96, 1, 1]).boru([0, -0.15, 0.085], [0, -0.195, 0.105], 0.125, 0.088, 0.04, [1.1, 1, 1]);
    H.boru([0, -0.17, -0.06], [0, -0.42, -0.07], 0.118, 0.13, 0.04);
    cift((t) => {
      H.zincir([[t * 0.02, 0.085, 0.218, 0.016], [t * 0.075, 0.092, 0.206, 0.02], [t * 0.13, 0.07, 0.16, 0.012]], 0.016); // kaş
      H.boru([t * 0.07, 0.04, 0.238], [t * 0.085, 0.039, 0.23], 0.032, 0.03, 0.016, [1.4, 0.85, 1], true).boru([t * 0.07, 0.036, 0.196], [t * 0.082, 0.035, 0.19], 0.026, 0.024, 0.004, [1.35, 0.85, 1]);
      H.boru([t * 0.1, -0.04, 0.165], [t * 0.12, -0.05, 0.14], 0.04, 0.035, 0.03); // elmacık
      H.boru([t * 0.205, 0.03, -0.03], [t * 0.208, -0.05, -0.02], 0.036, 0.024, 0.012, [0.55, 1.2, 1]); // kulak
      H.boru([t * 0.17, 0.08, 0.02], [t * 0.185, -0.02, 0.01], 0.05, 0.03, 0.02);
    });
    H.zincir([[0, 0.075, 0.218, 0.017], [0, 0.0, 0.25, 0.02], [0, -0.03, 0.262, 0.026]], 0.014).boru([-0.024, -0.036, 0.236], [0.024, -0.036, 0.236], 0.016, 0.016, 0.01);
    H.boru([-0.042, -0.1, 0.216], [0.042, -0.1, 0.216], 0.013, 0.013, 0.01).boru([-0.036, -0.128, 0.214], [0.036, -0.128, 0.214], 0.016, 0.016, 0.01).boru([-0.045, -0.114, 0.23], [0.045, -0.114, 0.23], 0.004, 0.004, 0.006, null, true);
    for (let k = 0; k < 7; k++) { const u = -0.15 + k * 0.05; H.zincir([[u, 0.212 - Math.abs(u) * 0.3, 0.112 - Math.abs(u) * 0.3, 0.026], [u * 1.05 + 0.015, 0.268 - Math.abs(u) * 0.4, 0.0, 0.034], [u * 1.05 + 0.015, 0.225 - Math.abs(u) * 0.4, -0.15, 0.04], [u * 0.85, 0.08, -0.24, 0.036]], 0.014); } // yana taranmış saç
    cift((t) => H.zincir([[t * 0.008, -0.068, 0.236, 0.015], [t * 0.042, -0.076, 0.222, 0.014], [t * 0.072, -0.094, 0.194, 0.007]], 0.01)); // bıyık
    for (let k = 0; k < 22; k++) { const a = k * 2.4, r = 0.055 + (k / 22) * 0.15, x = Math.cos(a) * r * 0.9, z = -0.06 + Math.sin(a) * r; H.boru([x, 0.3 - r * r * 2.6, z], [x + 0.015, 0.305 - r * r * 2.6, z + 0.012], 0.03, 0.026, 0.01); } // kıvırcık saç
    const kafa = H.ag(0.0165, [-0.3, -0.42, -0.34, 0.3, 0.36, 0.32], ton.concat(1.1), 2400);
    // Açık bacaklı duruş: sağ diz önde kırık, gövde hafif öne
    B.zincir([[-0.085, 0.82, 0.0, 0.1], [-0.2, 0.49, 0.13, 0.078], [-0.185, 0.3, 0.05, 0.068], [-0.17, 0.09, -0.01, 0.064]], 0.022).zincir([[0.085, 0.82, 0, 0.1], [0.13, 0.46, 0.05, 0.078], [0.1, 0.28, 0.07, 0.068], [0.06, 0.09, 0.1, 0.064]], 0.022);
    B.zincir([[-0.17, 0.045, -0.02, 0.046], [-0.185, 0.035, 0.09, 0.04], [-0.19, 0.03, 0.14, 0.03]], 0.014).zincir([[0.06, 0.045, 0.09, 0.046], [0.065, 0.035, 0.2, 0.04], [0.07, 0.03, 0.25, 0.03]], 0.014);
    [[-0.2, 0.42, 0.19], [0.13, 0.4, 0.115], [-0.19, 0.16, 0.06], [0.07, 0.15, 0.17]].forEach(([x, y, z]) => B.boru([x - 0.06, y, z], [x + 0.05, y + 0.03, z], 0.012, 0.01, 0.014, null, true)); // pantolon kırışıkları
    B.zincir([[0, 0.84, 0, 0.135], [0, 1.0, 0.0, 0.128], [0.005, 1.17, 0.015, 0.15], [0.01, 1.29, 0.015, 0.125]], 0.04, [1.2, 1, 0.76]).boru([-0.15, 1.315, 0.0], [0.17, 1.325, 0.0], 0.075, 0.075, 0.04).boru([0.012, 1.36, 0.015], [0.018, 1.42, 0.02], 0.062, 0.055, 0.02);
    // Önü açık ceket: iki yandan dökülen etek, yaka çizgileri ve gömlek
    cift((t) => {
      B.zincir([[t * 0.095, 1.24, 0.05, 0.05], [t * 0.12, 1.02, 0.068, 0.046], [t * 0.165, 0.82, 0.075, 0.046], [t * 0.22, 0.62, 0.04, 0.032]], 0.045, [1.25, 1, 0.8]).zincir([[t * 0.16, 1.05, -0.02, 0.06], [t * 0.2, 0.84, -0.04, 0.06], [t * 0.25, 0.62, -0.07, 0.035]], 0.03, [0.8, 1, 1.5]);
      B.zincir([[t * 0.044, 1.33, 0.12, 0.006], [t * 0.04, 1.2, 0.14, 0.007], [t * 0.05, 0.95, 0.135, 0.012], [t * 0.075, 0.84, 0.128, 0.014]], 0.014, null, true);
    });
    B.boru([-0.13, 0.885, 0.0], [0.13, 0.885, 0.0], 0.1, 0.1, 0.006, [1.1, 0.12, 1.02]);
    // Sağ kol: dirsek yanda kırık, önkol öne uzanır, tabanca karşıya doğrultulmuş
    B.zincir([[-0.165, 1.31, 0.0, 0.078], [-0.275, 1.12, 0.09, 0.068], [-0.2, 1.15, 0.26, 0.058], [-0.115, 1.215, 0.42, 0.046]], 0.022).zincir([[-0.1, 1.23, 0.45, 0.034], [-0.075, 1.25, 0.5, 0.042], [-0.068, 1.215, 0.505, 0.036]], 0.012);
    for (let k = 0; k < 3; k++) B.boru([-0.1, 1.262 - k * 0.03, 0.525], [-0.045, 1.258 - k * 0.03, 0.535], 0.016, 0.014, 0.006); // kabzayı saran parmaklar
    // Sol kol: bayrağı öne ve yukarı kaldırır
    B.zincir([[0.185, 1.32, 0.0, 0.078], [0.36, 1.33, 0.17, 0.064], [0.49, 1.43, 0.33, 0.054], [0.57, 1.51, 0.43, 0.042]], 0.022).boru([0.578, 1.52, 0.445], [0.605, 1.57, 0.475], 0.046, 0.042, 0.014);
    [[-0.26, 1.09, 0.14], [-0.17, 1.17, 0.32], [0.34, 1.3, 0.2], [0.47, 1.4, 0.34]].forEach(([x, y, z]) => B.boru([x - 0.03, y - 0.045, z], [x + 0.03, y + 0.06, z], 0.01, 0.009, 0.012, null, true));
    // Bayrak: gönderden sarkar, kolun altından geçip ceketin yanına toplanır
    const gonder = (u) => [0.2 + 0.52 * u, 0.42 + 1.48 * u, 0.16 + 0.44 * u];
    for (let k = 0; k < 9; k++) {
      const u = k / 8, a = gonder(0.76 - u * 0.44), dal = (k % 2 ? 0.035 : -0.02);
      B.zincir([[a[0], a[1], a[2], 0.034], [a[0] * 0.62 + 0.11, a[1] * 0.55 + 0.42 - u * 0.02, a[2] * 0.6 + 0.09 + dal, 0.034], [0.21 + u * 0.03, 1.1 - u * 0.42, 0.09 + dal * 0.6, 0.032]], 0.026);
    }
    for (let k = 0; k < 6; k++) { const a = gonder(0.8 + k * 0.028), b = gonder(0.815 + k * 0.028); B.boru(a, b, 0.034 - k * 0.002 + (k % 2) * 0.006, 0.03 - k * 0.002, 0.008); } // gönderin ucuna dolanan kumaş
    const govdesi = B.ag(0.0155, [-0.44, 0, -0.2, 0.8, 1.94, 0.66], ton, 6200);
    kafa.scale.setScalar(0.37); kafa.rotation.set(0.02, 0.06, 0);
    t.add(govdesi, koy(kafa, 0.022, 1.545, 0.045));
    const tn = (m) => IZ.heykelTunc(m, T2);
    const cubuk = (a, b, r, r2) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), m = IZ.silindir(r2 || r, r, v.length(), 12, T2, DUZ), g = new THREE.Group(); g.add(m); g.position.set(...a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); g.children[0].geometry = g.children[0].geometry.clone(); g.updateMatrix(); m.geometry.applyMatrix4(m.matrix); g.clear(); g.add(tn(m)); t.add(g); };
    cubuk(gonder(-0.02), gonder(1), 0.015);
    // Tabanca: namlu, top, gez, tetik korkuluğu ve kabza (uzaktan da seçilsin diye biraz iri)
    const el = [-0.07, 1.285, 0.5], yon = new THREE.Vector3(0.05, 0.2, 1).normalize(), ust = new THREE.Vector3(0, 1, -0.2).normalize(), nok = (i, y) => [el[0] + yon.x * i + ust.x * y, el[1] + yon.y * i + ust.y * y, el[2] + yon.z * i + ust.z * y];
    cubuk(nok(-0.06, 0.02), nok(0.225, 0.02), 0.02); cubuk(nok(0.0, 0.012), nok(0.085, 0.012), 0.034); cubuk(nok(0.07, -0.006), nok(0.185, -0.004), 0.011); cubuk(nok(0.208, 0.03), nok(0.208, 0.054), 0.007); cubuk(nok(-0.05, 0.03), nok(-0.075, 0.062), 0.009); cubuk(nok(-0.03, 0.01), nok(-0.075, -0.13), 0.026, 0.03);
    t.add(tn(IZ.boru([nok(0.0, -0.02), nok(0.02, -0.062), nok(0.065, -0.062), nok(0.085, -0.02)], 0.007, T2, DUZ)));
    // Gönderin ucunda ay yıldız
    const uc = gonder(1), ay = new THREE.Shape(); ay.absarc(0, 0, 0.055, 0.75, 2 * PI - 0.75, false); ay.absarc(0.018, 0, 0.043, 2 * PI - 0.95, 0.95, true); ay.closePath();
    const yildiz = new THREE.Shape([...Array(10)].map((_, i) => { const r = i % 2 ? 0.009 : 0.022, a = i * PI / 5; return new THREE.Vector2(0.04 + Math.cos(a) * r, Math.sin(a) * r); }));
    [ay, yildiz].forEach((q) => { const m = tn(new THREE.Mesh(new THREE.ExtrudeGeometry(q, { depth: 0.01, bevelEnabled: false, curveSegments: 18 }), IZ.mat(T2, DUZ))); t.add(koy(m, uc[0], uc[1] + 0.05, uc[2] - 0.005)); });
    // Yaka ve ceket kenarı keskin parçalardır: yoğrulan yüzeyde kaybolmasınlar
    const parca = (l, x, y, z, ry, kal) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(l.map((q) => new THREE.Vector2(q[0], q[1]))), { depth: kal || 0.012, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }), IZ.mat(T2, DUZ)); m.rotation.set(-0.1, ry, 0); t.add(koy(tn(m), 0, 0, 0)); const u = t.children[t.children.length - 1]; u.position.set(x, y, z); u.rotation.set(-0.1, ry, 0); };
    cift((q) => { const l = [[0.012, 0.1], [0.05, 0.13], [0.1, 0.05], [0.112, -0.03], [0.078, -0.045], [0.09, -0.07], [0.012, -0.22]].map(([x, y]) => [q * x, y]); parca(q < 0 ? l.reverse() : l, 0.01 + q * 0.012, 1.24, 0.128, q * 0.38); });
    cift((q) => { const l = [[0.004, 0.0], [0.05, 0.045], [0.066, 0.01], [0.04, -0.05]].map(([x, y]) => [q * x, y]); parca(q < 0 ? l.reverse() : l, 0.014, 1.355, 0.092, q * 0.45, 0.008); }); // açık gömlek yakası
    cift((q) => t.add(tn(IZ.boru([[0.01 + q * 0.024, 1.02, 0.138], [q * 0.05, 0.92, 0.14], [q * 0.095, 0.78, 0.13], [q * 0.17, 0.62, 0.075]], 0.007, T2, DUZ))));
    t.scale.setScalar(1.12);
    const kap = new THREE.Group();
    kap.add(koy(t, 0.02, 1.95, 0.48));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const h = 0.78 + (i % 2) * 0.16; kap.add(koy(tn(IZ.silindir(0.07, 0.11, h, 7, T2, DUZ)), s * 1.06, 0.68, -0.42 + i * 0.2), koy(tn(IZ.kure(0.075, T2, DUZ)), s * 1.08, 0.74 + h, -0.42 + i * 0.2)); }
    IZ.birlestirTunc(kap);
    K.bitir();
    K.g.add(kap);
    return K.g;
  };

  // Elektrik Fabrikası: çelik iskeletli tuğla salonlar yan yana, uzun dar camlar, kısmen boş çatı
  M['izmir-elektrik-fabrikasi'] = function () {
    const K = IZ.modelKurucu(211), T = '#93493a', C = '#5b3a33';
    K.taban(9.4, 7.2, '#a59a82'); K.cim(0, 2.6, 9, 1.8);
    const salon = (x, w, h, d, z, tepe, n) => {
      alinlikli(K, x, z, w, h, d, tepe, T, TUGLA, '#6d6964', true);
      for (const s of [1, -1]) {
        const f = z + s * (d / 2 + 0.02);
        for (let i = 0; i <= n; i++) K.kutu(x - w / 2 + (i / n) * w, 0.12, f, 0.09, h + (i === 0 || i === n ? 0 : tepe * (1 - Math.abs(i / n - 0.5) * 2)), 0.08, C, METAL);
        for (let k = 1; k < 5; k++) K.kutu(x, 0.12 + k * h / 5, f, w, 0.05, 0.07, C, METAL);
        for (let i = 0; i < n; i++) { const u = x - w / 2 + (i + 0.5) / n * w; K.pencereler(u, h * 0.22, f + s * 0.02, s > 0 ? 0 : PI, 0.5, 5, h * 0.13, 2, 0.17, h * 0.115, { yanan: 0.06 }); }
      }
      for (const s of [1, -1]) K.pencereler(x + s * w / 2, h * 0.3, z, s * PI / 2, d - 0.6, 3, h * 0.2, 6, 0.3, h * 0.16, { yanan: 0.05 });
    };
    salon(-3.1, 2.3, 3.0, 4.2, -0.6, 0.8, 3);
    salon(-0.5, 2.9, 4.4, 4.8, -0.5, 1.1, 3);
    salon(2.6, 3.2, 4.0, 4.6, -0.5, 1.3, 3);
    // Eski kazan dairesinin çıplak çelik iskeleti ve tek baca
    for (const x of [0.75, 1.45]) for (const z of [-2.7, -1.7]) K.kutu(x, 4.2, z, 0.08, 2.4, 0.08, C, METAL);
    for (let k = 0; k < 3; k++) for (const z of [-2.7, -1.7]) K.kutu(1.1, 4.9 + k * 0.8, z, 0.8, 0.06, 0.06, C, METAL);
    K.g.add(koy(IZ.silindir(0.24, 0.36, 7.6, 14, '#a3604c', TUGLA), 4.35, 0.12, -2.7), koy(IZ.silindir(0.28, 0.26, 0.16, 14, '#6d4238', TUGLA), 4.35, 7.6, -2.7));
    for (const [x, w] of [[-3.0, 1.9], [0.3, 1.5]]) { K.kutu(x, 0.12, 2.5, w, 0.75, 0.9, '#d6cbb5', SIVA); cati(K, x, 0.87, 2.5, w + 0.2, 0.32, 1.1, KIREMIT); K.pencereler(x, 0.35, 2.96, 0, w - 0.3, 1, 1, 3, 0.24, 0.32, { yanan: 0.1 }); }
    agaclar(K, [[3.6, 2.7, 1.25], [2.4, 3.1, 1.05], [-4.3, 3.0, 0.7]]);
    return K.bitir();
  };

  // TMO siloları: renkli dev silindirler, üstte bant katı, bir uçta on bir katlı kule
  M['tmo-alsancak-silolari'] = function () {
    const K = IZ.modelKurucu(221), R = ['#b5614f', '#d99a5b', '#5f9a78', '#3f8290', '#3f8290', '#3f8290', '#d3cd72', '#b9b9c4', '#a34f7c', '#6d86b4'], A = ['#c98a78', '#e2b98c', '#86b295', '#3f8290', '#3f8290', '#3f8290', '#e2dea0', '#d6d5dc', '#c07ba0', '#94a7ca'];
    K.taban(11, 4.8, '#b3aea2');
    const n = 10, r = 0.44, h = 8.2, x0 = -2.95;
    for (let i = 0; i < n; i++) for (const s of [1, -1]) {
      const x = x0 + i * 0.86, z = s * 0.86, k = s > 0 ? i : n - 1 - i;
      K.g.add(koy(IZ.silindir(r, r, h * 0.52, 18, A[k], BETON), x, 0.62, z), koy(IZ.silindir(r, r, h * 0.48, 18, R[k], BETON), x, 0.62 + h * 0.52, z), koy(IZ.silindir(r, r, h, 12, '#a9a79f', BETON), x, 0.62, 0));
      K.kutu(x, 0.12, z, 0.3, 0.5, 0.3, '#8f8d86', BETON);
    }
    // Üç mavi silindirde T M O
    const harf = { T: [[0, 0.5, 0.44, 0.1], [0, 0, 0.1, 0.55]], M: [[-0.19, 0, 0.09, 0.6], [0.19, 0, 0.09, 0.6], [-0.08, 0.3, 0.09, 0.24], [0.08, 0.3, 0.09, 0.24]], O: [[-0.17, 0, 0.09, 0.6], [0.17, 0, 0.09, 0.6], [0, 0, 0.3, 0.1], [0, 0.5, 0.3, 0.1]] };
    'TMO'.split('').forEach((c, i) => harf[c].forEach(([x, y, w, q]) => { for (const s of [1, -1]) { const k = s > 0 ? 3 + i : 6 - i; K.kutu(x0 + k * 0.86 + s * x, 6.9 + y, s * 1.28, w, q, 0.09, '#f3f1ea', DUZ); } }));
    K.kutu(x0 + 3.87, 0.62 + h, 0, 8.7, 0.12, 2.7, '#c9c6bc', BETON); K.kutu(x0 + 3.87, 0.74 + h, 0, 8.5, 0.75, 1.5, '#bdbab0', BETON);
    for (const s of [1, -1]) K.pencereler(x0 + 3.87, 0.95 + h, s * 0.75, s > 0 ? 0 : PI, 8.2, 1, 1, 14, 0.34, 0.3, { yanan: 0.1 });
    K.kutle(-4.45, 0.12, 0, 1.7, 11.0, 2.6, '#cbc8bd', BETON); K.kutu(-4.45, 11.1, 0, 1.85, 0.12, 2.75, '#dad7cd', BETON); K.kutle(-4.45, 11.2, 0.3, 1.0, 0.8, 1.2, '#b9b6ab', BETON);
    for (const s of [1, -1]) K.pencereler(-4.45, 0.7, s * 1.3, s > 0 ? 0 : PI, 1.5, 11, 0.94, 3, 0.3, 0.42, { yanan: 0.18 });
    K.pencereler(-5.3, 0.7, 0, -PI / 2, 2.3, 11, 0.94, 4, 0.32, 0.42, { yanan: 0.18 });
    // Önünde demiryolu ve iki tahıl vagonu
    for (const z of [1.78, 2.02]) K.kutu(0.2, 0.12, z, 10, 0.04, 0.04, '#7c6f66', METAL);
    for (let i = 0; i < 24; i++) K.kutu(-4.7 + i * 0.42, 0.11, 1.9, 0.1, 0.03, 0.46, '#6b5846', AHSAP);
    for (const x of [1.2, 2.9]) { K.kutle(x, 0.28, 1.9, 1.5, 0.6, 0.44, '#8a4a3a', METAL); K.kutu(x, 0.88, 1.9, 1.3, 0.08, 0.3, '#6d3a2f', METAL); for (const u of [-0.5, 0.5]) for (const s of [-0.13, 0.13]) { const t = IZ.silindir(0.09, 0.09, 0.05, 10, '#33302d', METAL); t.rotation.x = PI / 2; K.g.add(koy(t, x + u, 0.24, 1.9 + s)); } }
    return K.bitir();
  };

  // Tuzakoğlu Un Fabrikası: birbirinin eşi iki taş blok, arada cam örtülü geçit
  M['tuzakoglu-un-fabrikasi'] = function () {
    const K = IZ.modelKurucu(231), T = '#8f887b';
    K.taban(8.6, 7.2, '#b7ac97'); K.cim(-2.9, 2.7, 2.4, 1.6); K.cim(2.9, 2.7, 2.4, 1.6);
    for (const s of [-1, 1]) {
      const x = s * 2.0;
      alinlikli(K, x, -0.6, 3.0, 4.0, 5.0, 1.1, T, MOLOZ, KIREMIT, true);
      for (const [ry, ox, oz, w, n] of [[0, x, 1.9, 2.7, 4], [PI, x, -3.1, 2.7, 4], [s * PI / 2, x + s * 1.5, -0.6, 4.6, 7]]) {
        const c = Math.cos(ry), q = Math.sin(ry);
        for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) {
          const u = (i - (n - 1) / 2) * (w / n), px = ox + u * c, pz = oz - u * q;
          K.kutu(px + q * 0.01, 0.42 + k * 0.97, pz + c * 0.01, 0.42, 0.58, 0.05, '#b8693f', TUGLA, ry); // tuğla söve
          K.levha(K.r() < 0.4 ? 'oda' : 'sonuk', px + q * 0.045, 0.48 + k * 0.97, pz + c * 0.045, 0.29, 0.45, ry);
        }
      }
      K.kutu(x, 4.4, 1.93, 0.4, 0.4, 0.05, '#b8693f', TUGLA); K.levha('sonuk', x, 4.46, 1.965, 0.28, 0.28, 0);
    }
    for (let k = 1; k < 4; k++) K.kutu(0, 0.12 + k * 1.0, -1.4, 1.0, 0.08, 0.7, '#5d6468', METAL);
    for (let i = 0; i < 6; i++) K.kutu(0, 4.15 + 0.02 * i, -2.8 + i * 0.85, 1.08, 0.05, 0.06, '#59636a', METAL);
    K.kutu(0, 4.22, -0.7, 1.04, 0.04, 4.6, '#9fbcc4', { doku: 'cam' });
    // Dokuz Eylül Şehitler Abidesi
    K.kutu(0, 0.12, 2.9, 1.5, 0.14, 0.8, '#d8d2c4', MERMER); K.kutu(0, 0.26, 2.9, 0.5, 1.05, 0.34, '#e6e1d5', MERMER); K.kutu(0, 1.31, 2.9, 0.62, 0.08, 0.44, '#cfc8b8', MERMER);
    K.P.bayrak(K.g, 1.1, 2.9, 2.2);
    palmiyeler(K, [[-3.9, 2.6, 1.0], [3.9, 2.6, 1.05], [-1.7, 3.1, 0.85]]);
    return K.bitir();
  };

  // Bomonti: avlulu taş fabrika, arkasında Mahall kulesi
  M['bomonti-nektar-bira-fabrikasi'] = function () {
    const K = IZ.modelKurucu(241), T = '#a2937b', kat = 44, kh = 0.56;
    K.taban(9.2, 8.0, '#b5ab98'); K.cim(1.6, 1.8, 3.4, 2.4);
    K.kutle(-2.2, 0.12, -2.4, 3.6, 0.9, 3.0, '#5a5f60', { doku: 'cam' });
    K.kutu(-2.2, 1.0, -2.4, 2.5, kat * kh, 1.8, '#4b5355', { doku: 'cam' });
    for (let k = 0; k <= kat; k++) K.kutu(-2.2, 1.0 + k * kh, -2.4, 2.66, 0.1, 1.96, k % 11 === 0 ? '#8d7a62' : '#a59a87', DUZ);
    for (const x of [-3.5, -2.85, -1.55, -0.9]) for (const s of [1, -1]) K.kutu(x, 1.0, -2.4 + s * 0.97, 0.09, kat * kh, 0.07, '#8d7a62', DUZ);
    for (const s of [1, -1]) K.pencereler(-2.2, 1.12, -2.4 + s * 0.96, s > 0 ? 0 : PI, 2.4, kat, kh, 6, 0.28, 0.34, { yanan: 0.45 });
    K.kutu(-2.2, 1.0 + kat * kh, -2.4, 2.3, 0.7, 1.6, '#6b6558', DUZ);
    // Taş binalar
    const bina = (x, z, w, h, d, yan) => {
      alinlikli(K, x, z, w, h, d, 0.75, T, MOLOZ, KIREMIT, yan);
      for (const [ry, ox, oz, e] of [[0, x, z + d / 2, w], [PI, x, z - d / 2, w], [PI / 2, x + w / 2, z, d], [-PI / 2, x - w / 2, z, d]]) {
        const n = Math.max(2, Math.round(e / 0.62)), kt = Math.round(h / 1.05), c = Math.cos(ry), q = Math.sin(ry);
        for (let k = 0; k < kt; k++) for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * (e / n); K.kutu(ox + u * c, 0.38 + k * 1.02, oz - u * q, 0.36, 0.58, 0.05, '#d3c6a8', TAS, ry); K.levha(K.r() < 0.55 ? 'oda' : 'sonuk', ox + u * c + q * 0.035, 0.44 + k * 1.02, oz - u * q + c * 0.035, 0.24, 0.44, ry); }
      }
    };
    bina(1.4, -2.7, 3.2, 3.1, 1.7); bina(3.7, 0.2, 1.4, 2.1, 3.4, true); bina(-0.9, 2.6, 3.0, 2.1, 1.4); bina(-3.6, 1.5, 1.4, 1.1, 3.0, true);
    K.g.add(koy(IZ.silindir(0.2, 0.32, 5.4, 12, '#a5654d', TUGLA), 3.6, 0.12, -2.8));
    agaclar(K, [[0.6, 1.2, 0.75], [2.4, 2.6, 0.85], [2.2, 1.1, 0.6]]); K.insan(-0.2, 1.1, '#4d5f75'); K.insan(1.5, 2.1, '#c94f3d');
    return K.bitir();
  };

  // Karantina Adası: çamlı ada, kıyıya uzanan dar yol, uzun tahaffuzhane ve iskele
  M['urla-karantina-adasi'] = function () {
    const K = IZ.modelKurucu(251), D = '#e4d6bd';
    const ada = (r, n) => [...Array(n)].map((_, i) => { const a = i / n * PI * 2, q = r * (1 + Math.sin(a * 3 + 1) * 0.07 + Math.sin(a * 5) * 0.05); return [Math.cos(a) * q * 1.25, Math.sin(a) * q * 0.82]; });
    K.g.add(koy(IZ.kabarik(ada(4.6, 30), 0.9, '#cdb98f', MOLOZ), 0, -0.85, 0), koy(IZ.kabarik(ada(4.3, 30), 0.3, '#7d8a52', CIM), 0, -0.1, 0), koy(IZ.kabarik(ada(2.2, 22).map(([x, z]) => [x - 1.2, z - 1.1]), 0.4, '#6f7f49', CIM), 0, 0.15, 0));
    K.kutu(0, -0.8, 6.3, 0.62, 0.9, 7.0, '#bfae8b', MOLOZ); K.kutu(0, 0.1, 6.3, 0.44, 0.03, 7.0, '#8d8576', { doku: 'asfalt' });
    // Üç bölümlü büyük tahaffuzhane
    const y = 0.08;
    K.kutu(1.3, y, 0.9, 1.5, 1.25, 1.5, D, SIVA); K.g.add(koy(IZ.besikCati(1.7, 0.55, 1.7, KIREMIT), 1.3, y + 1.25, 0.9));
    for (const s of [-1, 1]) { K.kutu(1.3 + s * 1.65, y, 0.9, 1.8, 1.25, 1.3, D, SIVA); K.g.add(koy(IZ.piramit(2.0, 0.48, 1.5, KIREMIT), 1.3 + s * 1.65, y + 1.25, 0.9)); K.pencereler(1.3 + s * 1.65, 0.4, 1.55, 0, 1.6, 1, 1, 3, 0.28, 0.55, { yanan: 0.4 }); }
    K.pencereler(1.3, 0.3, 1.65, 0, 1.1, 1, 1, 3, 0.24, 0.8, { kume: 'salon' });
    for (let i = 0; i < 3; i++) { K.kutu(-3.6 + i * 0.9, y, 1.7, 0.85, 0.8, 1.2, '#dccaa9', SIVA); K.g.add(koy(IZ.besikCati(0.95, 0.38, 1.3, KIREMIT), -3.6 + i * 0.9, y + 0.8, 1.7)); K.levha('oda', -3.6 + i * 0.9, 0.3, 2.33, 0.3, 0.42, 0); }
    K.kutu(-1.3, 0.55, -1.2, 1.6, 0.85, 1.1, '#efe6d2', SIVA); K.g.add(koy(IZ.piramit(1.85, 0.45, 1.35, KIREMIT), -1.3, 1.4, -1.2)); K.pencereler(-1.3, 0.8, -0.64, 0, 1.4, 1, 1, 4, 0.2, 0.36, { yanan: 0.6 });
    K.g.add(koy(IZ.silindir(0.07, 0.07, 1.3, 6, '#6e6f6b', METAL), 0.2, 0.5, -1.8), koy(IZ.silindir(0.3, 0.3, 0.5, 12, '#b9b2a2', BETON), 0.2, 1.7, -1.8));
    K.kutu(4.6, -0.1, 2.4, 0.4, 0.1, 2.4, '#a3845e', AHSAP); tekne(K, 5.2, -0.62, 2.9, 1.2, 1.4, '#3f6c8f');
    for (let i = 0; i < 26; i++) { const a = K.r() * PI * 2, q = 1.6 + K.r() * 2.1, x = Math.cos(a) * q * 1.2, z = Math.sin(a) * q * 0.75; if (z < 0.1 && Math.hypot(x + 1.3, z + 1.2) > 1.15) K.P.cam(K.g, x, z, 0.55 + K.r() * 0.45); }
    return K.bitir();
  };

  // Çamlık: döner köprünün çevresine dizilmiş kara trenler
  function lokomotif(K, x, z, ry, b) {
    const t = new window.THREE.Group(), S = '#26282a', KR = '#b5382c', yat = (r, h, renk, px, py, pz) => { const m = IZ.silindir(r, r, h, 14, renk, METAL); m.rotation.z = -PI / 2; t.add(koy(m, px, py, pz)); };
    yat(0.23, 1.45, S, -0.35, 0.55, 0); yat(0.245, 0.06, '#3a3c3e', 1.05, 0.55, 0); yat(0.13, 0.03, '#d8d4c8', 1.12, 0.55, 0);
    for (const u of [0.0, 0.45, 0.85]) yat(0.24, 0.03, '#4a4c4e', u, 0.55, 0);
    t.add(koy(IZ.kutu(2.1, 0.09, 0.5, KR, METAL), 0.05, 0.26, 0), koy(IZ.kutu(0.62, 0.72, 0.56, S, METAL), -0.62, 0.32, 0), koy(IZ.kutu(0.74, 0.05, 0.66, '#3a3c3e', METAL), -0.62, 1.04, 0));
    t.add(koy(IZ.silindir(0.1, 0.075, 0.34, 10, S, METAL), 0.88, 0.74, 0), koy(IZ.silindir(0.09, 0.09, 0.17, 10, S, METAL), 0.42, 0.74, 0), koy(IZ.kure(0.09, S, METAL), 0.42, 0.91, 0), koy(IZ.silindir(0.075, 0.075, 0.13, 10, '#a98a4a', METAL), 0.08, 0.75, 0));
    t.add(koy(IZ.kutu(0.07, 0.16, 0.6, KR, METAL), 1.16, 0.2, 0)); for (const s of [-1, 1]) t.add(koy(IZ.kure(0.055, '#d8d4c8', METAL), 1.22, 0.29, s * 0.19), koy(IZ.kutu(0.3, 0.2, 0.02, '#8fa3a8', { doku: 'cam' }), -0.62, 0.72, s * 0.285));
    for (const s of [-1, 1]) { for (const [u, r] of [[-0.72, 0.17], [-0.32, 0.17], [0.08, 0.17], [0.48, 0.17], [0.88, 0.1]]) { const w = IZ.silindir(r, r, 0.045, 14, KR, METAL), l = IZ.silindir(r * 1.12, r * 1.12, 0.025, 14, '#d6d2c6', METAL); w.rotation.x = l.rotation.x = PI / 2; t.add(koy(w, u, r + 0.02, s * 0.25), koy(l, u, r + 0.02, s * 0.235)); } t.add(koy(IZ.kutu(1.25, 0.035, 0.03, '#c9c5b8', METAL), -0.12, 0.16, s * 0.31)); }
    t.add(koy(IZ.kutu(0.78, 0.46, 0.54, S, METAL), -1.5, 0.26, 0), koy(IZ.kutu(0.66, 0.1, 0.42, '#141414', DUZ), -1.5, 0.7, 0));
    for (const s of [-1, 1]) for (const u of [-1.75, -1.25]) { const w = IZ.silindir(0.12, 0.12, 0.05, 12, KR, METAL); w.rotation.x = PI / 2; t.add(koy(w, u, 0.14, s * 0.25)); }
    t.scale.setScalar(b); K.g.add(koy(t, x, 0.16, z, ry));
  }
  M['camlik-buharli-lokomotif-muzesi'] = function () {
    const K = IZ.modelKurucu(261);
    K.taban(9.6, 8.6, '#8f9a62'); K.cim(0, 0, 9.4, 8.4);
    K.g.add(koy(IZ.silindir(1.75, 1.75, 0.05, 36, '#c4b99f', BETON), 0, 0.15, 0), koy(IZ.silindir(1.5, 1.5, 0.03, 36, '#6f675a', MOLOZ), 0, 0.2, 0), koy(IZ.torna([[1.5, 0], [1.75, 0], [1.75, 0.12], [1.5, 0.12]], 36, '#d3cab4', BETON), 0, 0.2, 0));
    const ray = (x, z, ry, L) => { const c = Math.cos(ry), q = Math.sin(ry); for (const s of [-0.24, 0.24]) K.kutu(x + q * s, 0.17, z + c * s, L, 0.04, 0.035, '#7c6f66', METAL, ry); for (let i = 0; i < L / 0.3; i++) { const u = -L / 2 + 0.15 + i * 0.3; K.kutu(x + c * u, 0.15, z - q * u, 0.08, 0.025, 0.68, '#6b5846', AHSAP, ry); } };
    K.kutu(0, 0.22, 0, 3.1, 0.08, 0.66, '#8a5a3c', METAL, 0.35); ray(0, 0, 0.35, 3.1); for (const s of [-0.36, 0.36]) K.kutu(Math.sin(0.35) * s, 0.42, Math.cos(0.35) * s, 3.0, 0.02, 0.02, '#d6d2c6', METAL, 0.35);
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + 0.35; if (i === 0) { ray(Math.cos(a) * 3.2, -Math.sin(a) * 3.2, a, 2.9); continue; } const k = 3.35; ray(Math.cos(a) * k, -Math.sin(a) * k * 0.95, a, 2.9); lokomotif(K, Math.cos(a) * (k + 0.05), -Math.sin(a) * (k + 0.05) * 0.95, a + PI, 0.92 + (i % 3) * 0.06); }
    K.g.add(koy(IZ.silindir(0.08, 0.1, 1.3, 8, '#6e6f6b', METAL), 4.2, 0.12, -3.6), koy(IZ.silindir(0.42, 0.42, 0.7, 14, '#8a4a3a', METAL), 4.2, 1.4, -3.6), koy(IZ.koni(0.48, 0.24, 14, '#6d3a2f', METAL), 4.2, 2.1, -3.6));
    agaclar(K, [[-4.3, -3.7, 1.0], [-3.6, 3.9, 0.95], [4.3, 3.8, 0.9], [-4.5, 0.4, 0.8], [1.2, -4.0, 0.7]], 'cam'); K.insan(1.2, 2.0, '#c94f3d'); K.insan(-1.4, 1.7, '#4d5f75');
    return K.bitir();
  };

  // Ildırı: tepede tiyatro basamakları ve tapınak kalıntısı, altta taş köy, kıyıda balıkçı tekneleri
  M['ildiri'] = function () {
    const K = IZ.modelKurucu(271);
    const y = denizY('ildiri');
    K.kutu(0, 0, -0.7, 8.2, 0.12, 6.0, '#a39a63', CIM); govde(K, 8.2, -3.7, 2.3, y); K.kutu(0, y - 0.3, 2.45, 8.2, 0.34 - y * 0.5, 0.5, KUM, SIVA); sigSu(K, y, 2.4, 8.2, 2.6);
    [[3.3, 0.55, '#8f8a55'], [2.7, 0.55, '#978f5a'], [2.1, 0.5, '#8a8450'], [1.35, 0.45, '#97905c']].forEach(([r, h, c], i) => { const m = IZ.silindir(r * 0.9, r, h, 22, c, CIM); m.scale.z = 0.72; K.g.add(koy(m, -1.0, 0.12 + i * 0.5, -1.4)); });
    for (let k = 0; k < 6; k++) for (let i = 0; i < 9; i++) { const a = -0.35 + i * 0.48, r = 0.75 + k * 0.2; if ((i * 5 + k * 3) % 11 === 0) continue; K.kutu(-0.4 + Math.sin(a - 1.6) * r, 0.5 + k * 0.22, 0.05 - Math.cos(a - 1.6) * r * 0.85, 0.36 + k * 0.05, 0.22, 0.2, '#cfc3a5', TAS, -(a - 1.6)); }
    for (let i = 0; i < 4; i++) K.g.add(koy(IZ.silindir(0.075, 0.09, [0.9, 1.0, 0.45, 0.7][i], 10, '#d8cfb8', MERMER), -1.9 + i * 0.42, 2.0, -1.7));
    K.kutu(-1.28, 2.0, -1.7, 1.9, 0.08, 0.9, '#c5b998', TAS); K.kutu(-1.7, 3.0, -1.7, 0.62, 0.1, 0.2, '#d8cfb8', MERMER);
    [[2.0, -1.3, 1.2, 0.2], [3.2, -0.5, 1.1, -0.3], [1.7, 0.5, 1.3, 0.1], [3.1, 0.9, 1.1, 0.25], [2.8, -2.4, 1.2, -0.1]].forEach(([x, z, w, ry], i) => ev(K, x, z, w, i % 2 ? 1.0 : 1.7, 0.95, ry, ['#d9cdb2', '#e9e3d3', '#cbbc9c'][i % 3], ['#4b7f9b', '#5f7c56', '#7a5a3f'][i % 3], i % 3 ? SIVA : MOLOZ));
    K.kutu(1.2, y + 0.4, 3.0, 0.3, 0.1, 1.9, '#a3845e', AHSAP); for (const q of [2.7, 3.8]) K.kutu(1.2, y - 0.3, q, 0.24, 0.7, 0.08, '#7a5a3f', AHSAP); tekne(K, 0.5, y, 3.2, 1.0, 1.5, '#3f6c8f'); tekne(K, 1.95, y, 3.4, 0.95, 1.7, '#c5573f'); tekne(K, -1.8, y, 3.6, 1.0, 0.3, '#5f9a78');
    agaclar(K, [[-3.5, 1.4, 0.7], [-2.4, 1.7, 0.6], [0.6, 1.5, 0.6], [-3.6, -2.9, 0.7]]);
    return K.bitir();
  };

  // Ilıca: uzun açık renk kumsal, sığ su ve denizin içinden yükselen termal buhar
  M['ilica-plaji'] = function () {
    const K = IZ.modelKurucu(281), THREE = window.THREE;
    const y = denizY('ilica-plaji');
    plaj(K, 9.2, 7.0, -0.2, y);
    for (let i = 0; i < 12; i++) { const x = -4.0 + (i % 6) * 1.55, z = -0.95 - (i > 5 ? 1.15 : 0); semsiye(K, x, 0.14, z, ['#f0ead9', '#4f9fb2', '#e0a24a'][i % 3]); K.sezlong(x - 0.24, z + 0.3, 0); K.sezlong(x + 0.24, z + 0.3, 0); }
    palmiyeler(K, [[-4.2, -3.0, 0.95], [-2.1, -3.1, 1.05], [0.2, -3.0, 0.9], [2.3, -3.1, 1.05], [4.2, -3.0, 0.95]]);
    [[-1.6, 1.9], [-1.2, 2.3], [0.9, 1.8], [2.4, 2.7], [3.0, 2.0]].forEach(([x, z], i) => { K.P.kisi(K.g, x, y - 0.22 - i % 2 * 0.06, z, ['#c94f3d', '#f0b545', '#3f6c8f'][i % 3]); });
    K.g.add(koy(IZ.kure(0.16, '#e0573f', DUZ), 1.5, y + 0.1, 1.9)); K.kutu(-3.4, y - 0.2, 2.1, 1.3, 0.36, 0.5, '#8d8370', MOLOZ, 0.3); K.kutu(-2.9, y - 0.2, 2.5, 0.7, 0.44, 0.5, '#9b917d', MOLOZ, -0.4);
    K.bitir();
    // Termal kaynaktan yükselen ince buhar (canlandırma)
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.22, depthWrite: false }), l = [...Array(5)].map((_, i) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), m); b.userData.canli = true; K.g.add(b); return b; });
    K.g.userData.guncelle = (t) => l.forEach((b, i) => { const u = (t * 0.16 + i / 5) % 1; b.position.set(-2.9 + Math.sin(t * 0.5 + i) * 0.12 + u * 0.3, y + 0.15 + u * 1.5, 1.8); b.scale.setScalar((0.45 + u * 1.3) * Math.sin(u * PI)); });
    return K.g;
  };

  // Alaçatı koyu: sığ turkuaz suda kayan rüzgâr sörfçüleri
  M['alacati-sorf'] = function () {
    const K = IZ.modelKurucu(291), THREE = window.THREE, R = ['#e0573f', '#f0b545', '#3f8fb0', '#5fa36d', '#a34f7c', '#f3f1ea'];
    const su = denizY('alacati-sorf');
    plaj(K, 9.0, 7.6, -1.9, su);
    K.kutu(-2.9, 0.14, -3.1, 2.4, 0.9, 1.0, '#f1ece0', SIVA); K.kutu(-2.9, 1.04, -3.0, 2.7, 0.08, 1.4, '#a3845e', AHSAP); K.pencereler(-2.9, 0.4, -2.6, 0, 2.1, 1, 1, 4, 0.34, 0.44, { kume: 'salon' }); K.kutu(-1.2, 0.14, -2.6, 0.3, 0.06, 1.4, '#a3845e', AHSAP);
    for (let i = 0; i < 6; i++) { const b = IZ.kutu(0.16, 1.15, 0.04, R[i], DUZ); b.rotation.x = -0.25; K.g.add(koy(b, 0.2 + i * 0.32, 0.14, -3.2)); }
    semsiye(K, 2.8, 0.14, -2.8, '#e0a24a'); semsiye(K, 3.7, 0.14, -2.9, '#4f9fb2'); K.insan(1.0, -2.6, '#c94f3d', 0.14); K.insan(3.2, -2.5, '#4d5f75', 0.14);
    K.bitir();
    const sorf = R.slice(0, 5).map((renk, i) => {
      const s = new THREE.Group(), y = new THREE.Shape([[0, 0.12], [0.04, 1.55], [-0.2, 1.2], [-0.62, 0.62], [-0.66, 0.42]].map((q) => new THREE.Vector2(q[0], q[1])));
      s.add(IZ.kabarik([[-0.62, -0.13], [0.35, -0.15], [0.72, 0], [0.35, 0.15], [-0.62, 0.13]], 0.05, '#f3f1ea', DUZ));
      const yel = new THREE.Mesh(new THREE.ExtrudeGeometry(y, { depth: 0.02, bevelEnabled: false }), IZ.mat(renk, DUZ)), alt = IZ.kutu(0.66, 0.03, 0.03, '#33383c', DUZ);
      s.add(koy(yel, 0.12, 0.05, 0), koy(alt, -0.2, 0.55, 0.02), koy(IZ.silindir(0.014, 0.018, 1.6, 5, '#33383c', DUZ), 0.13, 0.05, 0));
      K.P.kisi(s, -0.18, 0.05, 0.24, ['#33383c', '#2f4a63'][i % 2]);
      s.rotation.x = 0.2; const d = new THREE.Group(); d.add(s); IZ.birlestir(d); d.userData.canli = true; K.g.add(d);
      return d;
    });
    K.g.userData.guncelle = (t) => sorf.forEach((d, i) => { const u = t * (0.26 + i * 0.03) + i * 1.7, x = Math.sin(u) * (2.6 + (i % 2) * 0.8); d.position.set(x, su + 0.04 + Math.sin(t * 2 + i) * 0.03, 0.7 + i * 0.9 + Math.sin(u * 2) * 0.22); d.rotation.y = (Math.cos(u) > 0 ? 0 : PI) + Math.cos(u * 2) * 0.2; });
    return K.g;
  };

  // Alaçatı pazarı ve Ot Festivali: taş meydanda ot, enginar ve çiçek tezgâhları
  M['alacati-ot-festivali'] = function () {
    const K = IZ.modelKurucu(301), OT = ['#5f8a3f', '#7fa24d', '#3f6b3a', '#94b368'];
    K.taban(7.8, 6.8, '#cfc3a8');
    ev(K, -2.5, -2.4, 2.3, 1.9, 1.3, 0, '#d8cbb0', '#5b93ae', MOLOZ); ev(K, 0.1, -2.5, 2.1, 2.1, 1.2, 0, '#eee7d8', '#4f8a7d'); ev(K, 2.6, -2.4, 2.2, 1.9, 1.3, 0, '#d1c2a2', '#6a86b0', MOLOZ);
    [[-2.6, -0.4, 0], [-1.0, -0.4, 0], [0.9, -0.4, 0], [2.6, -0.4, 0], [-2.6, 1.5, PI], [-0.9, 1.5, PI], [1.0, 1.5, PI], [2.7, 1.5, PI]].forEach(([x, z, ry], i) => tezgah(K, x, z, ry, ['#5f8a3f', '#4f9fb2', '#e0a24a', '#a8587c'][i % 4], i % 3 ? [OT[i % 4], OT[(i + 1) % 4], '#d9c25a'] : ['#7d9a5a', '#c5573f', '#a8587c']));
    for (let k = 0; k < 2; k++) for (let i = 0; i < 11; i++) { const u = i / 10, x = -3.5 + u * 7; K.g.add(koy(IZ.koni(0.1, 0.22, 4, ['#c94f3d', '#f0b545', '#5f8a3f', '#4f9fb2'][i % 4], DUZ), x, 1.95 - Math.sin(u * PI) * 0.35, 0.1 + k * 1.2)); }
    for (let i = 0; i < 9; i++) K.insan(-3 + (i * 1.37) % 6, 0.3 + (i % 3) * 0.32, ['#4d5f75', '#c94f3d', '#a88e5c', '#55706a'][i % 4]);
    for (const [x, z] of [[-3.5, 2.9], [3.5, 2.9], [0, 2.9]]) { K.g.add(koy(IZ.silindir(0.24, 0.18, 0.3, 10, '#b5694a', { doku: 'duz' }), x, 0.12, z)); for (let i = 0; i < 5; i++) K.g.add(koy(IZ.kure(0.12, i % 2 ? '#7d67a8' : '#5f8a3f', DUZ), x + Math.cos(i * 1.3) * 0.13, 0.48 + (i % 2) * 0.08, z + Math.sin(i * 1.3) * 0.13)); }
    return K.bitir();
  };

  // Çeşme Marina: yüzer iskelelerde yelkenliler, kıyıda pastel cepheli alçak çarşı
  M['cesme-marina'] = function () {
    const K = IZ.modelKurucu(311), P = ['#ead9b8', '#e3b79b', '#f1ece0', '#d9c79a', '#c9d2c4', '#e8cdb0'];
    const y = denizY('cesme-marina'), is = y + 0.3;
    K.kutu(0, 0, -2.5, 9.0, 0.2, 2.4, '#cbbfa4', PARKE); govde(K, 9.0, -3.7, -1.3, y, '#b3a68c'); sigSu(K, y, -1.4, 9.0, 5.6, '#4fb3bd');
    for (let i = 0; i < 6; i++) { const x = -3.7 + i * 1.48, h = 1.5 + (i % 3) * 0.42; K.kutu(x, 0.2, -2.9, 1.44, h, 1.2, P[i], SIVA); K.g.add(koy(IZ.besikCati(1.4, 0.34, 1.6, KIREMIT), x, 0.2 + h, -2.9, PI / 2)); K.pencereler(x, 1.15, -2.3, 0, 1.2, h > 1.8 ? 1 : 1, 0.8, 2, 0.26, 0.4, { yanan: 0.6 }); K.levha('salon', x, 0.32, -2.28, 1.0, 0.58, 0); const t = K.kutu(x, 0.96, -2.05, 1.2, 0.04, 0.5, ['#c5573f', '#4f7f9b', '#e0a24a'][i % 3], DUZ); t.rotation.x = 0.25; }
    palmiyeler(K, [[-4.1, -1.6, 0.8], [-1.4, -1.6, 0.85], [1.4, -1.6, 0.8], [4.1, -1.6, 0.85]]); [[-2.6, -1.7], [0.2, -1.65], [2.8, -1.7]].forEach(([x, z], i) => K.insan(x, z, ['#4d5f75', '#c94f3d', '#e9e4d8'][i], 0.2));
    for (const x of [-2.9, 0, 2.9]) { K.kutu(x, is, 1.1, 0.32, 0.1, 4.8, '#b39468', AHSAP); for (const q of [-0.6, 1.1, 3.0]) K.kutu(x, y - 0.3, q, 0.2, 0.62, 0.1, '#7a5a3f', AHSAP); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) if ((i + (s > 0 ? 1 : 0) + Math.round(x)) % 5) tekne(K, x + s * 0.72, y, -0.4 + i * 1.05, 0.85 + ((i * 3 + s) % 3) * 0.1, s > 0 ? 0 : PI, ['#2f4a63', '#c5573f', '#5f9a78', '#a98a63'][(i + (s > 0 ? 2 : 0)) % 4], (i + s) % 3 !== 0); }
    K.kutu(4.35, y - 0.3, 1.2, 0.45, 0.75, 5.0, '#a59c88', MOLOZ); K.g.add(koy(IZ.silindir(0.1, 0.14, 0.9, 10, '#c94f3d', DUZ), 4.35, y + 0.45, 3.4), koy(IZ.kure(0.1, '#f3f1ea', DUZ), 4.35, y + 1.37, 3.4));
    return K.bitir();
  };

  // Dalyanköy: korunaklı koy, balıkçı tekneleri, suyun dibinde beyaz örtülü masalar
  M['dalyankoy'] = function () {
    const K = IZ.modelKurucu(321);
    const y = denizY('dalyankoy');
    K.kutu(0, 0, -2.0, 8.4, 0.12, 3.2, '#cbbfa4', PARKE); govde(K, 8.4, -3.6, -0.4, y, '#b3a68c'); sigSu(K, y, -0.5, 8.4, 4.6, '#4fb3bd');
    [[-3.1, 1.5], [-1.5, 1.6], [0.2, 1.5], [1.9, 1.7], [3.4, 1.2]].forEach(([x, w], i) => ev(K, x, -2.7, w, i % 2 ? 1.0 : 1.8, 1.1, 0, ['#f1ece0', '#e4d6bd', '#f1ece0', '#d9cdb2'][i % 4], ['#3f7fa5', '#4f8a7d', '#3f7fa5'][i % 3]));
    for (let i = 0; i < 7; i++) { const x = -3.6 + i * 1.2; K.kutu(x, 0.12, -1.0, 0.42, 0.24, 0.42, '#f6f3ea', DUZ); for (const s of [-1, 1]) K.kutu(x + s * 0.34, 0.12, -1.0, 0.13, 0.18, 0.16, '#3f7fa5', AHSAP); if (i % 2) K.insan(x + 0.36, -0.85, ['#c94f3d', '#4d5f75', '#a88e5c'][i % 3]); }
    for (let i = 0; i < 9; i++) K.levha('ampul', -4 + i, 1.3 - Math.sin(i * 1.05) * 0.12, -0.72, 0.07, 0.07, 0); for (let i = 0; i < 5; i++) K.g.add(koy(IZ.silindir(0.02, 0.025, 1.3, 5, '#7a6148', AHSAP), -4 + i * 2, 0.12, -0.75));
    [[-3.0, 0.5, 1.2, 0.2, '#3f6c8f'], [-1.2, 0.7, 1.1, -0.2, '#c5573f'], [0.7, 0.5, 1.2, 0.15, '#5f9a78'], [2.6, 0.8, 1.15, 0.3, '#e0a24a'], [-2.0, 2.2, 1.0, 1.2, '#4f9fb2'], [1.6, 2.4, 1.4, 0.5, '#2f4a63']].forEach(([x, z, b, r, c], i) => tekne(K, x, y, z + 0.15, b, r, c, i === 5));
    K.kutu(-3.95, y - 0.3, 1.5, 0.5, 0.75, 4.0, '#a59c88', MOLOZ); for (let i = 0; i < 4; i++) K.g.add(koy(IZ.torna([[0.07, 0], [0.13, 0], [0.13, 0.06], [0.07, 0.06]], 10, i % 2 ? '#e0a24a' : '#3f7fa5', DUZ), 3.9 - i * 0.2, 0.12, -0.7 + (i % 2) * 0.2));
    agaclar(K, [[-4.0, -1.7, 0.6], [2.7, -1.75, 0.6]]);
    return K.bitir();
  };

  // Germiyan: beyaz duvarlarında kocaman çiçekler açan köy
  M['germiyan'] = function () {
    const K = IZ.modelKurucu(331);
    K.taban(7.4, 6.4, '#c2b593');
    // Boyalı çiçek: yaprak halkası, göbek, sap
    const cicek = (x, y, z, ry, r, renk) => { const c = Math.cos(ry), q = Math.sin(ry), nokta = (u, v, s, k, o) => { const m = IZ.silindir(s, s, 0.02, 10, k, DUZ); m.rotation.set(PI / 2, 0, 0); const g = new window.THREE.Group(); g.add(m); K.g.add(koy(g, x + u * c + q * (0.02 + o), y + v, z - u * q + c * (0.02 + o), ry)); };
      K.kutu(x + q * 0.015, y - r * 2.6, z + c * 0.015, 0.035, r * 2.4, 0.02, '#4f7f46', DUZ, ry); nokta(r * 0.55, -r * 1.6, r * 0.28, '#5f9a50', 0.004); nokta(-r * 0.5, -r * 1.2, r * 0.26, '#5f9a50', 0.004);
      for (let i = 0; i < 6; i++) nokta(Math.cos(i * PI / 3) * r * 0.62, Math.sin(i * PI / 3) * r * 0.62, r * 0.4, renk, 0.008); nokta(0, 0, r * 0.36, '#f0b545', 0.02); };
    ev(K, -2.0, -1.4, 2.8, 1.25, 1.6, 0.15, '#f4f0e6', '#3f7fa5'); ev(K, 1.7, -1.7, 2.6, 1.25, 1.5, -0.12, '#f4f0e6', '#4f8a7d'); ev(K, 2.7, 0.9, 1.7, 1.2, 1.4, -1.2, '#f4f0e6', '#3f7fa5');
    K.kutu(-1.6, 0.12, 1.5, 3.6, 0.95, 0.16, '#f6f2e9', SIVA); K.kutu(-1.6, 1.07, 1.5, 3.7, 0.07, 0.24, KIREMIT, { doku: 'kiremit' });
    [['#d8486f', -3.0], ['#4f7fc0', -2.15], ['#e0573f', -1.3], ['#8a5fb0', -0.45]].forEach(([r, x], i) => cicek(x, 0.78 + (i % 2) * 0.06, 1.58, 0, 0.2, r));
    [[-3.05, '#e0573f'], [-1.0, '#d8486f']].forEach(([x, r]) => cicek(x, 0.92, -0.56 - (x + 2) * 0.15, 0.15, 0.18, r)); [[0.7, '#4f7fc0'], [2.7, '#e08a3f']].forEach(([x, r]) => cicek(x, 0.92, -0.93 + (x - 1.7) * 0.12, -0.12, 0.18, r));
    // Taş fırın, ekmek tezgâhı ve boyalı direk
    K.g.add(koy(IZ.kure(0.5, '#d9c7a4', SIVA, true), 0.7, 0.12, 1.9)); K.kutu(0.7, 0.2, 2.36, 0.3, 0.24, 0.06, '#2c2521', DUZ); for (let i = 0; i < 4; i++) { const e = IZ.kure(0.11, '#b57d42', DUZ, true); e.scale.set(1.3, 0.9, 1); K.g.add(koy(e, 1.6 + (i % 2) * 0.3, 0.46, 2.2 + (i >> 1) * 0.24)); } K.kutu(1.75, 0.12, 2.3, 0.8, 0.34, 0.6, '#a98458', AHSAP);
    K.g.add(koy(IZ.silindir(0.05, 0.06, 2.4, 8, '#e9e4d8', DUZ), -3.4, 0.12, 2.3)); for (let i = 0; i < 6; i++) K.g.add(koy(IZ.kure(0.065, ['#d8486f', '#4f7fc0', '#f0b545'][i % 3], DUZ), -3.4 + Math.cos(i * 1.6) * 0.05, 0.4 + i * 0.26, 2.3 + Math.sin(i * 1.6) * 0.05));
    K.insan(0.0, 2.3, '#4d5f75'); K.insan(-0.3, 0.3, '#c94f3d'); agaclar(K, [[-3.3, 0.4, 0.65], [3.3, 2.6, 0.7], [0.0, -2.7, 0.75]]);
    return K.bitir();
  };

  // Urla Sanat Sokağı: taş döşeli dar sokak, atölyeler, kapı önünde tuvaller ve seramikler
  M['urla-sanat-sokagi'] = function () {
    const K = IZ.modelKurucu(341), R = ['#e4d6bd', '#d9a98c', '#cfd6cf', '#ead9b8', '#c9b79a', '#e9e3d3'];
    K.taban(7.6, 6.4, '#b9ae9a'); K.kutu(0, 0.12, 0.1, 7.4, 0.03, 1.7, '#8f887c', PARKE);
    for (let i = 0; i < 4; i++) { ev(K, -2.8 + i * 1.86, -1.7, 1.74, i % 2 ? 2.0 : 1.7, 1.4, 0, R[i], ['#4f8a7d', '#3f6c8f', '#7a5a3f'][i % 3], i === 1 ? MOLOZ : SIVA, i % 2); if (i !== 1) ev(K, -2.8 + i * 1.86, 2.1, 1.7, 1.1, 1.2, PI, R[(i + 3) % 6], ['#a34f3d', '#4f8a7d'][i % 2], i === 2 ? MOLOZ : SIVA); }
    const tuval = (x, z, ry, l) => { const t = new window.THREE.Group(); for (const s of [-0.12, 0.12]) { const b = IZ.kutu(0.025, 0.72, 0.025, '#8a6b48', AHSAP); b.rotation.x = -0.18; t.add(koy(b, s, 0, 0)); } const p = new window.THREE.Group(); p.add(IZ.kutu(0.46, 0.36, 0.03, '#f6f3ea', DUZ)); l.forEach((c, i) => p.add(koy(IZ.kutu(0.38 - i * 0.07, 0.09, 0.012, c, DUZ), (i % 2 ? 0.05 : -0.03), 0.03 + i * 0.1, 0.018))); p.rotation.x = -0.18; t.add(koy(p, 0, 0.3, 0.03)); K.g.add(koy(t, x, 0.15, z, ry)); };
    tuval(-2.3, -0.55, 0.2, ['#3f8fb0', '#e0a24a', '#c94f3d']); tuval(-0.3, -0.5, -0.2, ['#5f8a3f', '#f0b545', '#4f9fb2']); tuval(2.9, -0.5, 0.1, ['#8a5fb0', '#e0573f', '#f0b545']); tuval(-1.0, 1.15, PI, ['#2f4a63', '#4f9fb2', '#f3f1ea']);
    for (let i = 0; i < 7; i++) K.g.add(koy(IZ.torna([[0.05, 0], [0.11, 0.06], [0.12, 0.15], [0.06, 0.24], [0.075, 0.28]], 10, ['#b5694a', '#3f8290', '#e0a24a', '#7d67a8'][i % 4], DUZ), 0.7 + (i % 4) * 0.27, 0.15, -0.72 + (i >> 2) * 0.24));
    for (let i = 0; i < 12; i++) { const s = koy(IZ.koni(0.2, 0.13, 8, ['#c94f3d', '#f0b545', '#4f9fb2', '#5f8a3f', '#a34f7c'][i % 5], DUZ), -3.3 + i * 0.6, 2.05 + Math.sin(i * 1.4) * 0.1, 0.15 + (i % 2) * 0.35); K.g.add(s); } // sokağın üstünde renkli şemsiyeler
    K.insan(-1.6, 0.3, '#4d5f75'); K.insan(0.6, 0.5, '#c94f3d'); K.insan(2.0, 0.1, '#a88e5c'); K.insan(-3.1, 0.4, '#55706a'); agaclar(K, [[-0.95, 2.3, 0.75]]);
    return K.bitir();
  };

  // Urla Bağ Yolu: tepeye tırmanan asma sıraları, taş bağ evi, zeytinler
  M['urla-bag-yolu'] = function () {
    const K = IZ.modelKurucu(351);
    K.taban(8.4, 7.2, '#a8875c'); K.g.children[0].material = IZ.mat('#a8835a', { doku: 'cim' });
    for (let s = 0; s < 9; s++) {
      const z = 2.9 - s * 0.62, x0 = -3.9, x1 = s > 5 ? 0.4 : 1.4 + (s % 2) * 0.2;
      for (let x = x0; x < x1; x += 0.46) { K.g.add(koy(IZ.kutu(0.03, 0.36, 0.03, '#7a5a3f', AHSAP), x, 0.12, z)); const a = IZ.kure(0.2, ['#6f8a3c', '#7d9445', '#5f7c37', '#93993f'][Math.floor(K.r() * 4)], { doku: 'yaprak' }); a.scale.set(1.35, 0.8, 0.72); K.g.add(koy(a, x, 0.47, z)); if (K.r() < 0.35) K.g.add(koy(IZ.koni(0.055, 0.14, 6, '#4d2f52', DUZ), x + 0.1, 0.28, z + 0.13)); }
      K.kutu((x0 + x1) / 2, 0.46, z, x1 - x0, 0.012, 0.012, '#5d5a55', METAL);
    }
    ev(K, 2.7, -1.9, 2.5, 1.8, 1.7, -0.1, '#cbbc9c', '#6b4a34', MOLOZ); K.kutu(2.4, 0.12, -0.1, 2.2, 0.05, 1.5, '#c9bea4', PARKE); for (const x of [1.45, 3.35]) for (const z of [-0.7, 0.5]) K.kutu(x, 0.12, z, 0.07, 1.05, 0.07, '#7a5a3f', AHSAP); for (let i = 0; i < 6; i++) K.kutu(1.45 + i * 0.38, 1.17, -0.1, 0.06, 0.06, 1.5, '#7a5a3f', AHSAP);
    K.kutu(2.1, 0.17, -0.1, 0.8, 0.28, 0.42, '#a98458', AHSAP); for (let i = 0; i < 3; i++) { const v = IZ.silindir(0.2, 0.2, 0.46, 12, '#8a5f3c', AHSAP); v.rotation.x = PI / 2; K.g.add(koy(v, 3.4, 0.33 + (i === 2 ? 0.34 : 0), 1.1 + (i === 1 ? 0.46 : i === 2 ? 0.23 : 0), PI / 2)); }
    for (const [x, z, s] of [[2.6, 2.7, 0.8], [3.6, 2.2, 0.7], [1.0, -2.9, 0.75], [-0.6, -3.0, 0.7]]) K.P.agac(K.g, x, z, s, '#8a9468'); for (const [x, z] of [[3.95, -3.2], [1.3, -3.2]]) K.P.selvi(K.g, x, 0.12, z, 0.9);
    K.insan(1.7, 0.9, '#c94f3d'); K.insan(2.7, 0.35, '#4d5f75');
    return K.bitir();
  };

  // Barbaros: köy meydanında oyuklar, saman balyaları, kendirden saçlar
  M['barbaros-koyu'] = function () {
    const K = IZ.modelKurucu(361);
    K.taban(7.4, 6.6, '#bcab84');
    ev(K, -2.2, -2.1, 2.4, 1.2, 1.5, 0.08, '#efe8d8', '#4f8a7d'); ev(K, 1.8, -2.2, 2.6, 1.7, 1.4, -0.06, '#d5c7a6', '#7a5a3f', MOLOZ);
    const oyuk = (x, z, ry, renk, sapka, etek, boy) => {
      const t = new window.THREE.Group();
      t.add(koy(IZ.kutu(0.05, 1.25, 0.05, '#7a5a3f', AHSAP), 0, 0, 0), koy(IZ.kutu(1.0, 0.045, 0.045, '#7a5a3f', AHSAP), 0, 0.86, 0));
      t.add(koy(IZ.silindir(0.15, 0.19, 0.44, 8, renk, DUZ), 0, 0.52, 0)); if (etek) t.add(koy(IZ.silindir(0.17, 0.34, 0.42, 10, etek, DUZ), 0, 0.12, 0)); else for (const s of [-1, 1]) t.add(koy(IZ.silindir(0.075, 0.09, 0.42, 6, '#46566b', DUZ), s * 0.09, 0.12, 0));
      for (const s of [-1, 1]) { const k = IZ.silindir(0.075, 0.065, 0.4, 7, renk, DUZ); k.rotation.z = -s * PI / 2; t.add(koy(k, s * 0.1, 0.88, 0)); t.add(koy(IZ.koni(0.08, 0.17, 6, '#d9b868', DUZ), s * 0.55, 0.8, 0)); }
      t.add(koy(IZ.kure(0.16, '#ead7b0', DUZ), 0, 1.13, 0), koy(IZ.silindir(0.29, 0.29, 0.025, 12, sapka, DUZ), 0, 1.22, 0), koy(IZ.silindir(0.12, 0.16, 0.17, 10, sapka, DUZ), 0, 1.23, 0));
      for (const s of [-1, 1]) t.add(koy(IZ.kure(0.022, '#2c2521', DUZ), s * 0.055, 1.15, 0.145), koy(IZ.kutu(0.05, 0.22, 0.05, '#d9b868', DUZ), s * 0.14, 0.95, 0.03)); t.add(koy(IZ.kutu(0.09, 0.015, 0.02, '#a8412a', DUZ), 0, 1.075, 0.145), koy(IZ.koni(0.022, 0.05, 5, '#e0573f', DUZ), 0, 1.1, 0.16));
      t.scale.setScalar(boy); K.g.add(koy(t, x, 0.12, z, ry));
    };
    oyuk(-2.7, 0.7, 0.3, '#c94f3d', '#c9a24f', '#4f7fc0', 1.05); oyuk(-1.4, 0.2, 0.1, '#4f8a7d', '#5a4636', null, 1.15); oyuk(0.0, 0.7, 0, '#f0b545', '#c94f3d', '#a34f7c', 1.2); oyuk(1.4, 0.2, -0.15, '#3f6c8f', '#c9a24f', null, 1.1); oyuk(2.7, 0.7, -0.3, '#a34f7c', '#4f8a7d', '#e0a24a', 1.0);
    for (const [x, z, r] of [[-2.0, 1.7, 0.1], [-0.8, 1.9, -0.1], [2.0, 1.8, 0.2], [2.0, 2.1, 0.2]]) K.kutu(x, 0.12 + (z > 2 ? 0.38 : 0), z > 2 ? 1.8 : z, 0.85, 0.38, 0.45, '#d3b25e', { doku: 'duz' }, r);
    K.g.add(koy(IZ.torna([[0.26, 0], [0.34, 0], [0.34, 0.42], [0.26, 0.42]], 14, '#a89d86', MOLOZ), 0.7, 0.12, 2.4)); for (const s of [-1, 1]) K.kutu(0.7 + s * 0.3, 0.12, 2.4, 0.05, 1.0, 0.05, '#7a5a3f', AHSAP); K.kutu(0.7, 1.1, 2.4, 0.72, 0.05, 0.05, '#7a5a3f', AHSAP); // su kuyusu
    K.P.kisi(K.g, -0.2, 0.12, 2.6, '#4d5f75'); K.insan(3.1, 2.4, '#55706a'); agaclar(K, [[-3.2, 2.5, 0.8], [-0.2, -2.6, 0.8], [3.3, -0.9, 0.6]]);
    return K.bitir();
  };

  // Necati Cumalı Evi: iki katlı kesme taş ev, pembe panjurlar, avlu duvarı ve büst
  M['necati-cumali-evi'] = function () {
    const K = IZ.modelKurucu(371), T = '#bdb29c', P = '#dba0a8';
    K.taban(6.8, 6.2, '#c7bb9f'); K.cim(2.4, 1.6, 1.8, 2.6);
    ev(K, -0.5, -0.9, 3.2, 2.1, 2.4, 0, T, P, MOLOZ, true); for (const s of [-1, 1]) for (const z of [-1.4, -0.4]) for (const y of [0.42, 1.34]) { const x = -0.5 + s * 1.63; K.levha('oda', x, y, z, 0.22, 0.4, s * PI / 2); for (const e of [-0.17, 0.17]) K.kutu(x - s * 0.01, y - 0.02, z + e, 0.05, 0.44, 0.11, P, AHSAP); }
    K.kutu(-0.2, 2.5, -1.3, 0.28, 0.6, 0.28, '#a5654d', TUGLA);
    K.kutu(-2.7, 0.12, 0.3, 1.1, 1.0, 1.4, T, MOLOZ); K.g.add(koy(IZ.besikCati(1.6, 0.32, 1.3, KIREMIT), -2.7, 1.12, 0.3, PI / 2)); K.kutu(-2.7, 0.12, 1.02, 0.36, 0.7, 0.05, P, AHSAP);
    K.kutu(2.3, 0.12, -2.3, 2.0, 0.6, 0.16, '#a89d86', MOLOZ); K.kutu(3.2, 0.12, -0.4, 0.16, 0.6, 3.8, '#a89d86', MOLOZ);
    K.kutu(1.2, 0.12, 1.7, 0.42, 0.75, 0.42, '#eeeae0', MERMER); K.g.add(koy(IZ.torna([[0.02, 0], [0.17, 0.02], [0.13, 0.14], [0.06, 0.2], [0.055, 0.26], [0.1, 0.33], [0.1, 0.42], [0.01, 0.48]], 12, '#e9e5da', MERMER), 1.2, 0.87, 1.7));
    K.P.bayrak(K.g, 1.9, 0.7, 2.3); K.P.bank(K.g, 2.4, 0.16, 2.4, PI); K.insan(0.2, 1.4, '#4d5f75'); K.insan(0.5, 1.6, '#c94f3d');
    for (const [x, z, r] of [[-1.9, 1.7, '#d8486f'], [-1.5, 1.9, '#f0b545'], [2.0, 2.7, '#d8486f']]) { K.g.add(koy(IZ.kure(0.26, '#5f7c46', { doku: 'yaprak' }), x, 0.24, z)); for (let i = 0; i < 5; i++) K.g.add(koy(IZ.kure(0.05, r, DUZ), x + Math.cos(i * 1.26) * 0.2, 0.42, z + Math.sin(i * 1.26) * 0.2)); }
    agaclar(K, [[2.6, -1.3, 0.95], [-3.0, -1.9, 0.8]]); K.P.selvi(K.g, 1.8, 0.12, -2.7, 0.9);
    return K.bitir();
  };

  // Seferihisar: mandalina bahçesinin ortasında acele etmeyen bir salyangoz (Cittaslow simgesine selam; gerçek bir heykel değil)
  M['seferihisar-cittaslow'] = function () {
    const K = IZ.modelKurucu(381);
    K.taban(7.6, 6.8, '#b9ab84'); K.cim(0, 0, 7.4, 6.6); K.kutu(0, 0.15, 0.6, 7.4, 0.03, 0.9, '#cdbf9f', PARKE);
    const T = '#e08a3f', s = new window.THREE.Group(), kabuk = [];
    for (let i = 0; i <= 46; i++) { const a = i / 46 * PI * 4.6, r = 0.92 * Math.exp(-a * 0.115); kabuk.push([Math.cos(a - 1.2) * r, Math.sin(a - 1.2) * r, a * 0.012]); }
    for (let i = 0; i < 46; i++) { const r = 0.34 * Math.exp(-i / 46 * 1.55); s.add(koy(IZ.kure(r, i % 6 < 2 ? '#c96f2c' : T, DUZ), kabuk[i][0], kabuk[i][1] + 1.35, 0)); }
    s.add(IZ.boru([[-1.5, 0.12, 0], [-0.8, 0.2, 0], [0.3, 0.24, 0], [1.1, 0.3, 0], [1.5, 0.72, 0], [1.68, 1.15, 0]], 0.22, '#e8d2a6', DUZ), koy(IZ.kure(0.27, '#e8d2a6', DUZ), 1.72, 1.25, 0));
    for (const q of [-1, 1]) s.add(IZ.boru([[1.78, 1.4, q * 0.1], [1.92, 1.72, q * 0.17], [2.0, 1.9, q * 0.2]], 0.032, '#e8d2a6', DUZ), koy(IZ.kure(0.065, '#33302d', DUZ), 2.0, 1.93, q * 0.2));
    s.scale.setScalar(0.92); K.g.add(koy(s, -0.2, 0.36, 0.6, 0.12)); K.kutu(-0.1, 0.15, 0.6, 3.9, 0.22, 1.3, '#d8d0bd', TAS);
    for (const [x, z, b] of [[-3.0, -2.2, 0.9], [-1.6, -2.4, 1.0], [-0.1, -2.2, 0.95], [1.4, -2.4, 1.0], [2.9, -2.1, 0.9], [-3.0, 2.6, 0.85], [-1.4, 2.8, 0.8], [3.0, 2.6, 0.9]]) {
      K.P.agac(K.g, x, z, b, '#4f7a3a'); for (let i = 0; i < 11; i++) { const a = i * 2.4, y = Math.sin(i * 1.9) * 0.36, r = Math.sqrt(0.36 - y * y * 0.9) * b * 1.02; K.g.add(koy(IZ.kure(0.068, '#f0871f', DUZ), x + Math.cos(a) * r, (1.62 + y) * b, z + Math.sin(a) * r)); }
    }
    tezgah(K, 1.3, 2.7, PI, '#e08a3f', ['#f0871f', '#f0871f', '#f0a23f']); K.insan(0.4, 2.2, '#4d5f75'); K.insan(2.3, 1.7, '#c94f3d'); K.P.bank(K.g, -2.9, 0.15, 1.4, 0);
    return K.bitir();
  };

  // Akkum: tepelerin kucağında turkuaz koy
  M['akkum'] = function () {
    const K = IZ.modelKurucu(391);
    const y = 0.09; // haritada bu koyun denizi yok: kendi küçük koyuyla gelir
    const koyak = (r, z0) => { const l = []; for (let i = 0; i <= 32; i++) { const a = PI * i / 32, c = Math.cos(a), e = 1 + Math.sin(a * 5 + 0.6) * 0.035 + Math.sin(a * 11) * 0.015; l.push([Math.sign(c) * Math.pow(Math.abs(c), 0.62) * 4.5 * r * e, z0 + Math.pow(Math.sin(a), 0.72) * 4.4 * r * e]); } return l; };
    K.g.add(koy(IZ.kabarik(koyak(1.13, -0.6), 0.1, '#cdbb8c', SIVA), 0, 0, 0));
    [[1, '#3f97a6'], [0.8, '#55b0b6'], [0.6, '#74c6c4'], [0.38, '#93d6cf']].forEach(([r, c], k) => K.g.add(koy(IZ.kabarik(koyak(r, 0.1), 0.11 + k * 0.006, c, { doku: 'duz', puruz: 0.12, saf: true }), 0, 0, 0)));
    plaj(K, 8.8, 7.0, 0.1, y, true);
    for (const [x, z, r, h] of [[-3.7, -2.5, 1.5, 1.4], [-2.4, -3.1, 1.2, 0.9], [3.8, -2.6, 1.4, 1.2], [-4.0, -0.4, 0.8, 0.8]]) { const m = IZ.kure(r, '#8a8a55', CIM, true); m.scale.set(1, h / r, 0.8); K.g.add(koy(m, x, 0.05, z)); }
    for (let i = 0; i < 8; i++) { const x = -2.3 + (i % 4) * 1.4, z = -0.6 - (i > 3 ? 1.05 : 0); semsiye(K, x, 0.14, z, i % 2 ? '#d9c08a' : '#f0ead9'); K.sezlong(x + 0.26, z + 0.28, 0); }
    K.kutu(3.0, 0.14, -1.0, 0.5, 0.05, 2.1, '#a3845e', AHSAP); K.kutu(1.2, 0.14, -2.9, 1.9, 0.85, 0.8, '#f1ece0', SIVA); K.kutu(1.2, 0.99, -2.75, 2.2, 0.07, 1.2, '#b59a6a', AHSAP); K.pencereler(1.2, 0.4, -2.5, 0, 1.7, 1, 1, 3, 0.36, 0.4, { kume: 'salon' });
    [[-1.0, 1.7], [0.6, 2.0], [1.8, 1.5]].forEach(([x, z], i) => K.P.kisi(K.g, x, y - 0.24, z, ['#c94f3d', '#f0b545', '#3f6c8f'][i])); tekne(K, -1.8, y, 3.4, 1.3, 0.4, '#3f6c8f', true); tekne(K, 2.4, y, 3.2, 1.0, -0.4, '#c5573f');
    agaclar(K, [[-3.4, -1.2, 0.7], [3.5, -3.1, 0.75], [-1.2, -3.1, 0.65], [2.6, -3.2, 0.6]], 'cam');
    return K.bitir();
  };

  IZ.yapilar = Object.assign(IZ.yapilar || {}, M);
})();
