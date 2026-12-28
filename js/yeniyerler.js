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
    'ayasuluk-kalesi': { konum: [70.4, -164.1], donus: 0, olcek: 0.8, duraklar: [['tren', 'Selçuk', 634]] },
    'st-jean-bazilikasi': { konum: [70.05, -167.05], donus: 0, olcek: 0.8, duraklar: [['tren', 'Selçuk', 511]] },
    'isa-bey-camii': { konum: [66.38, -167.05], donus: 0, olcek: 0.8, duraklar: [['tren', 'Selçuk', 621]] },
    'artemis-tapinagi': { konum: [62.85, -167.05], donus: 0, olcek: 0.8, duraklar: [['tren', 'Selçuk', 813]] },
    'efes-muzesi': { konum: [74.3, -176.6], donus: 0.79, olcek: 0.7, duraklar: [['tren', 'Selçuk', 530]] },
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

  // gercek: [enlem, boylam]. cevre (isteğe bağlı): ilçe dışındaki yerde evlerin ve ağaçların yaklaşabileceği uzaklık; yoksa 6 birimdir (js/dis.js).
  // uzaklik (isteğe bağlı): kart açılınca kameranın duracağı uzaklık; küçültülmüş model yakından gösterilir (js/sahne.js)
  // bakis (isteğe bağlı): kart açılınca kameranın yapıya göre duracağı yön [doğu, yukarı, güney]; yoksa yapının önünden bakılır, önü kapalıysa çevresinde dönülür (js/sahne.js)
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
      id: 'ayasuluk-kalesi', ad: 'Ayasuluk Kalesi', kategori: 'tarihi', tur: 'kale', ilce: 'Selçuk', semt: 'Ayasuluk', yil: 'Bizans dönemi', gercek: [37.9552, 27.3683], alan: 2.2, cevre: 3.3, uzaklik: 28, dis: true,
      aciklama: 'Selçuk\'a tepeden bakan bu kale, Efes\'in en eski yerleşimlerinden birinin üstünde durur. Kazılar tepede Erken Tunç Çağı\'ndan beri yaşandığını gösterdi, Hititler döneminde Arzava\'nın başkenti olan Apasa\'nın da burası olduğu düşünülüyor. Bugün görülen surlar Bizans\'tan kalma. Ayasuluk sonradan Aydınoğulları\'nın başkenti oldu. Doğuda ve batıda birer kapısı var. Surların içinde Kale Camii ile sarnıçlar, bir de 2009\'daki kazıda ortaya çıkan Kale Köşkü bulunur. St. Jean Bazilikası hemen aşağıda, tepenin güney yamacında.',
      ulasim: 'Basmane Garı\'ndan bölgesel trenle Selçuk\'a gidin, yolculuk yaklaşık bir buçuk saattir. İZBAN\'la da gelinir, Tepeköy\'de tren değiştirilir. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://tr.wikipedia.org/wiki/Ayasuluk_Tepesi', webTur: 'vikipedi', ilgi: ['tarih']
    },
    {
      id: 'st-jean-bazilikasi', ad: 'St. Jean Bazilikası', kategori: 'tarihi', tur: 'bazilika', ilce: 'Selçuk', semt: 'Ayasuluk', yil: '6. yy', gercek: [37.9527, 27.3677], alan: 2.4, cevre: 3.5, uzaklik: 28, dis: true,
      aciklama: 'Ayasuluk Tepesi\'nin güney yamacındaki bu büyük kilise, Havari Yuhanna\'nın mezarı olduğuna inanılan yerin üstüne kuruldu. Mezarın üzerinde önce ahşap çatılı bir bazilika vardı. Bugün kalıntıları duran altı kubbeli, haç planlı yapıyı 6. yüzyılda İmparator Justinianus ile eşi Theodora yaptırdı. Boyu 130, eni 65 metreydi. 1304\'ten sonra bir bölümü cami olarak kullanıldı, 1365 ile 1370 arasındaki depremde yıkıldı. Haçın ortasında, dört sütunun arasındaki mermer platform mezarın yerini gösterir. Kuzeyinde sekizgen vaftizhane, güneyde iki kulenin arasından geçilen Takip Kapısı durur. Kazılar 1921\'de başladı, 2007\'den beri Pamukkale Üniversitesi yürütüyor. Kalıntılar 2015\'ten beri Efes\'le birlikte UNESCO Dünya Mirası Listesi\'nde.',
      ulasim: 'Basmane Garı\'ndan bölgesel trenle Selçuk\'a gidin, yolculuk yaklaşık bir buçuk saattir. İZBAN\'la da gelinir, Tepeköy\'de tren değiştirilir. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://en.wikipedia.org/wiki/Basilica_of_St._John', webTur: 'vikipedi', ilgi: ['tarih']
    },
    {
      id: 'isa-bey-camii', ad: 'İsa Bey Camii', kategori: 'dini', tur: 'cami', ilce: 'Selçuk', semt: 'Ayasuluk', yil: '1375', gercek: [37.9523, 27.3662], alan: 2.1, cevre: 3.3, uzaklik: 28, bakis: [-0.8, 0.5, 0.33], dis: true,
      aciklama: 'Ayasuluk Tepesi\'nin batı eteğindeki bu camiyi 1375\'te Aydınoğlu İsa Bey yaptırdı. Mimarı Şamlı Ali bin Müşeymeş\'tir. Kuzeyde üstü açık bir avlu, güneyde ibadet bölümü var. İbadet bölümünün ortasındaki iki kubbeyi dört granit sütun taşır. En gösterişli yanı batı cephesi: mermerle kaplı duvarda yüksek bir taçkapı, önünde kapıya çıkan iki kollu merdiven. İki minaresinden doğudaki yıkılmış, batıdaki tuğla minare şerefesine kadar ayakta. Yapı 19. yüzyılda kervansaray olarak kullanıldı, 1934\'te onarıldı. St. Jean Bazilikası hemen doğusunda, yamacın üstünde durur.',
      ulasim: 'Basmane Garı\'ndan bölgesel trenle Selçuk\'a gidin, yolculuk yaklaşık bir buçuk saattir. İZBAN\'la da gelinir, Tepeköy\'de tren değiştirilir. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://tr.wikipedia.org/wiki/İsa_Bey_Camii', webTur: 'vikipedi', ilgi: ['tarih']
    },
    {
      id: 'artemis-tapinagi', ad: 'Artemis Tapınağı', kategori: 'antik', tur: 'tapinak', ilce: 'Selçuk', semt: 'Selçuk', yil: 'MÖ 6. yy', gercek: [37.9497, 27.3639], alan: 2.2, cevre: 3.3, uzaklik: 28, bakis: [-0.62, 0.5, 0.6], dis: true,
      aciklama: 'Antik dünyanın yedi harikasından biri burada yükseliyordu. İlk mermer tapınak MÖ 560-550 yıllarında, Lidya kralı Kroisos zamanında yapıldı. Mimarları Khersiphron ile Metagenes\'ti. MÖ 356\'da Herostratos\'un çıkardığı yangında yandı, aynı temellerin üstüne yeniden yapıldı. Kültür ve Turizm Bakanlığı tapınağın ölçüsünü 55,10 metreye 115 metre olarak verir. MS 3. yüzyıldaki Got akınında yıkılan tapınağın yerini 1869\'da John Turtle Wood buldu. Bugün su birikmiş kazı çukurunda temel taşları ile parçalardan üst üste dikilmiş tek bir sütun duruyor. Sütunun arkasında İsa Bey Camii, bazilika ve kale aynı karede görünür. Artemis\'in iki ünlü heykeli Selçuk\'taki Efes Müzesi\'nde.',
      ulasim: 'Basmane Garı\'ndan bölgesel trenle Selçuk\'a gidin, yolculuk yaklaşık bir buçuk saattir. İZBAN\'la da gelinir, Tepeköy\'de tren değiştirilir. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://tr.wikipedia.org/wiki/Artemis_Tapınağı', webTur: 'vikipedi', ilgi: ['tarih']
    },
    {
      id: 'efes-muzesi', ad: 'Efes Müzesi', kategori: 'kultur', tur: 'muze', ilce: 'Selçuk', semt: 'Atatürk Mahallesi', yil: '1964', gercek: [37.94886, 27.3676], alan: 2.0, cevre: 3, uzaklik: 26, dis: true,
      aciklama: 'Efes\'te bulunan eserler burada sergilenir. Kültür Portalı\'na göre envanterde 64 bin dolayında eser var. Kazıların ilk yıllarında çıkanlar yurt dışına götürülmüştü: 1867-1905 arasındakiler British Museum\'a, 1905-1923 arasındakiler Viyana\'ya gitti. Selçuk\'ta 1929\'da bir depo kuruldu, müze 1964\'te açıldı, 1976\'da kuzeyine bir bölüm eklendi. Eserler bulundukları yere göre dizilir, sözgelimi Yamaç Evler\'den çıkanlar bir salonda, mezar buluntuları başka bir salondadır. En ünlüleri Büyük Artemis ile Güzel Artemis heykelleri. Yunuslu Eros, Sokrates başı, bir de fildişi friz bu müzede. Güneybatı ucundaki kubbeli yapı 16. yüzyıldan kalma Saadet Hatun Hamamı\'dır. Müze onu 1972\'de onarıp etnografya bölümüne kattı. 2012 sonunda yenileme için kapanan müze 2014\'ün sonunda yeniden açıldı.',
      ulasim: 'Basmane Garı\'ndan bölgesel trenle Selçuk\'a gidin, yolculuk yaklaşık bir buçuk saattir. İZBAN\'la da gelinir, Tepeköy\'de tren değiştirilir. Sefer saatlerine yola çıkmadan bakın.',
      web: 'https://www.kulturportali.gov.tr/turkiye/izmir/gezilecekyer/selcuk-efes-muzesi', webTur: 'resmi', ilgi: ['muze', 'tarih']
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

  // ---------- Selçuk: Ayasuluk Tepesi çevresi ----------
  // Modellerde kuzey -z yönündedir (müzede ön cephe güneydoğuya bakar); haritadaki yönlerini araclar/oteller_yerlestir.js içindeki ELLE çizelgesi verir.
  const S_MERMER = '#ddd6c6', S_TUGLA = '#a97a63', S_KIZIL = '#b0694c', S_TAS = '#c6b99c', S_KURSUN = '#8b9399', S_CIM = '#9b9a66', S_KOYU = '#463f37';
  // Mermer sütun: kaide, gövde, başlık (kirik ise başlıksız). Tepesinin yüksekliğini verir.
  function sutun(K, x, y, z, h, r, kirik, renk) {
    const c = renk || '#e6e2d8';
    K.g.add(koy(IZ.kutu(r * 2.8, r * 0.6, r * 2.8, c, MERMER), x, y, z), koy(IZ.silindir(r * 0.86, r, h, 10, c, MERMER), x, y + r * 0.6, z));
    if (!kirik) K.g.add(koy(IZ.kutu(r * 3, r * 0.9, r * 3, c, MERMER), x, y + r * 0.6 + h, z));
    return y + r * 0.6 + h + (kirik ? 0 : r * 0.9);
  }
  // Yıkık duvar: iki nokta arasında boyu parça parça değişen örgü
  function yikik(K, x0, z0, x1, z1, y, kalin, hMin, hMax, renkler, doku) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.42)), ry = Math.atan2(z0 - z1, x1 - x0);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, c = renkler[Math.floor(K.r() * renkler.length)];
      K.kutu(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, L / n + 0.02, hMin + K.r() * (hMax - hMin), kalin, c, c === S_TUGLA ? TUGLA : doku || TAS, ry);
    }
  }
  // Çimene saçılmış kalıntı blokları: [x, z, en]
  function bloklar(K, liste, y) {
    liste.forEach(([x, z, w], i) => K.kutu(x, y, z, w, 0.07 + K.r() * 0.1, w * (0.55 + K.r() * 0.3), i % 3 ? S_MERMER : '#cfc7b6', MERMER, K.r() * PI));
  }
  // Ortak ağaçlar 0,1 yüksekliğine basar; bu, ağacı verilen yüksekliğe oturtur
  function agacY(K, tur, x, z, s, y, renk) { const t = new window.THREE.Group(); K.P[tur](t, x, z, s, renk); t.position.y = y - 0.1; K.g.add(t); }
  // Kendi ekseninde dönmeyen parçayı (duvara yaslı kemer alınlığı gibi) bir grubun içinde çevirir
  function cevir(K, nesne, x, y, z, ry) { const q = new window.THREE.Group(); q.add(nesne); K.g.add(koy(q, x, y, z, ry)); }

  // St. Jean (Aziz Yuhanna) Bazilikası: haç planlı kalıntı, yeniden dikilen mermer sütunlar, tuğla ayaklar, güneyde Takip Kapısı
  M['st-jean-bazilikasi'] = function () {
    const K = IZ.modelKurucu(611), g = K.g, Y = 0.12, Z = -0.45, B = 1.25, yz = Y + 0.05, DOSEME = '#d9d1be';
    const X = [-2.475, -1.225, 0.025, 1.275, 2.525];
    K.kutu(0, 0, 0, 9.6, 0.12, 6.8, S_CIM, CIM);
    // Haç planlı döşeme: batı kolunda iki, öbür kollarda birer kubbe açıklığı
    K.kutu(0.025, Y, Z, 5.3, 0.05, B + 0.8, DOSEME, PARKE);
    K.kutu(0.65, Y, Z, B + 0.8, 0.05, 3 * B + 0.3, DOSEME, PARKE);
    // Dış duvarlar: kuzeyde yüksek, güneyde alçak kalıntı
    const a = B / 2 + 0.4, u = 1.5 * B + 0.15, xb = -2.65, xd = 2.7, x1 = 0.65 - a, x2 = 0.65 + a, DR = [S_TUGLA, S_TAS, '#bfb294', '#cdc1a6'], RS = 0.062, HS = 0.66;
    [[xb, -a, x1, -a], [x1, -a, x1, -u], [x1, -u, x2, -u], [x2, -u, x2, -a], [x2, -a, xd, -a], [xd, -a, xd, -0.5]].forEach(([p, q, r, s]) => yikik(K, p, Z + q, r, Z + s, Y, 0.16, 0.35, 0.95, DR));
    [[xb, a, x1, a], [x1, a, x1, u], [x1, u, x2, u], [x2, u, x2, a], [x2, a, xd, a], [xd, a, xd, 0.5]].forEach(([p, q, r, s]) => yikik(K, p, Z + q, r, Z + s, Y, 0.16, 0.12, 0.42, DR));
    yikik(K, xb, Z - a, xb, Z + a, Y, 0.16, 0.2, 0.5, DR);
    // Nartekse açılan üç kapının mermer söveleri
    for (const q of [-0.55, 0, 0.55]) { for (const s of [-1, 1]) K.kutu(xb, Y, Z + q + s * 0.15, 0.09, 0.62, 0.07, '#e6e2d8', MERMER); K.kutu(xb, Y + 0.62, Z + q, 0.1, 0.07, 0.42, '#e6e2d8', MERMER); }
    // Doğuda yarım daire apsis
    for (let i = 0; i < 6; i++) { const a0 = -PI / 2 + i * PI / 6, a1 = a0 + PI / 6; yikik(K, xd + Math.cos(a0) * 0.5, Z + Math.sin(a0) * 0.5, xd + Math.cos(a1) * 0.5, Z + Math.sin(a1) * 0.5, Y, 0.16, 0.5, 0.9, [S_TUGLA, S_TAS]); }
    // Kubbeleri taşıyan ayaklar: altı kesme taş, üstü tuğla
    const ayak = (x, z, h) => { const t = h > 1 ? Math.max(0.4, h * (0.55 + K.r() * 0.15)) : h; K.kutu(x, Y, z, 0.42, t, 0.42, '#cfc3a6', TAS); if (h > 1 && h > t + 0.08) { K.kutu(x, Y + t, z, 0.45, 0.04, 0.45, S_MERMER, MERMER); const b = h - t - 0.04; K.kutu(x, Y + t + 0.04, z, 0.38, b * 0.6, 0.38, S_TUGLA, TUGLA); K.kutu(x + (K.r() - 0.5) * 0.12, Y + t + 0.04 + b * 0.6, z + (K.r() - 0.5) * 0.12, 0.24, b * 0.4, 0.26, S_TUGLA, TUGLA); } };
    [1.3, 2.05, 2.15, 1.55, 1.1].forEach((h, i) => ayak(X[i], Z - B / 2, h));
    [0.55, 0.75, 0.9, 1.05, 0.7].forEach((h, i) => ayak(X[i], Z + B / 2, h));
    [[1.3, 1.5], [0.6, 0.75]].forEach((l, k) => l.forEach((h, i) => ayak(X[2 + i], Z + (k ? 1 : -1) * 1.5 * B, h)));
    // Orta nefin sütun dizileri: kuzeyde tuğla kemerleriyle iki kat yeniden dikilen bölüm
    const kemerler = (x0, y, z, h) => { for (let k = 0; k < 4; k++) g.add(koy(IZ.kemerli(B / 4, h, 0.15, B / 4 - 0.09, h - 0.06, S_TUGLA, TUGLA), x0 + B * (k + 0.5) / 4, y, z)); K.kutu(x0 + B / 2, y + h, z, B + 0.04, 0.035, 0.2, S_MERMER, MERMER); };
    for (let i = 0; i < 4; i++) for (let k = 1; k < 4; k++) {
      const x = X[i] + B * k / 4;
      if (i < 2) sutun(K, x, yz, Z - B / 2, HS, RS); else sutun(K, x, yz, Z - B / 2, 0.2 + K.r() * 0.35, RS, true);
      if (K.r() < 0.55) sutun(K, x, yz, Z + B / 2, HS, RS); else sutun(K, x, yz, Z + B / 2, 0.15 + K.r() * 0.3, RS, true);
    }
    const yk = yz + RS * 1.5 + HS, y2 = yk + 0.26 + 0.035;
    kemerler(X[0], yk, Z - B / 2, 0.26); kemerler(X[1], yk, Z - B / 2, 0.26);
    for (let k = 1; k < 4; k++) sutun(K, X[1] + B * k / 4, y2, Z - B / 2, 0.42, 0.05);
    kemerler(X[1], y2 + 0.05 * 1.5 + 0.42, Z - B / 2, 0.22);
    // Haçın ortasında Aziz Yuhanna'nın mezarı: mermer platform ve dört sütun
    K.kutu(0.65, yz, Z, 0.84, 0.07, 0.84, S_MERMER, MERMER); K.kutu(0.65, yz + 0.07, Z, 0.5, 0.06, 0.5, '#e8e2d5', MERMER);
    for (const p of [-1, 1]) for (const q of [-1, 1]) sutun(K, 0.65 + p * 0.33, yz + 0.07, Z + q * 0.33, 0.5, 0.04);
    // Batıda narteks ve sütunlu avlu (atrium)
    K.kutu(-2.86, Y, Z, 0.42, 0.04, 2 * a, DOSEME, PARKE); K.kutu(-3.85, Y, Z, 1.56, 0.03, 2 * a, '#cfc6b0', PARKE);
    yikik(K, -4.63, Z - a, -4.63, Z + a, Y, 0.14, 0.15, 0.4, DR); yikik(K, -4.63, Z - a, xb, Z - a, Y, 0.14, 0.2, 0.55, DR); yikik(K, -4.63, Z + a, xb, Z + a, Y, 0.14, 0.1, 0.3, DR);
    yikik(K, -3.07, Z - a, -3.07, Z + a, Y, 0.12, 0.1, 0.3, DR);
    const avlu = [];
    for (let i = 0; i < 4; i++) avlu.push([-4.3 + i * 0.36, Z - 0.72], [-4.3 + i * 0.36, Z + 0.72]);
    for (let i = 0; i < 3; i++) avlu.push([-4.3, Z - 0.36 + i * 0.36]);
    avlu.forEach(([x, z]) => { if (K.r() < 0.45) sutun(K, x, Y + 0.03, z, 0.55, 0.048); else sutun(K, x, Y + 0.03, z, 0.12 + K.r() * 0.3, 0.048, true); });
    // Kuzeyde sekizgen vaftizhane ve havuzu
    const bx = -1.5, bz = Z - a - 0.62;
    g.add(koy(IZ.silindir(0.5, 0.5, 0.04, 16, DOSEME, PARKE), bx, Y, bz));
    for (let i = 0; i < 8; i++) { const a0 = PI / 8 + i * PI / 4, a1 = a0 + PI / 4; yikik(K, bx + Math.cos(a0) * 0.54, bz + Math.sin(a0) * 0.54, bx + Math.cos(a1) * 0.54, bz + Math.sin(a1) * 0.54, Y, 0.13, 0.25, 0.6, [S_TUGLA, S_TAS]); }
    g.add(koy(IZ.silindir(0.18, 0.18, 0.07, 14, S_MERMER, MERMER), bx, Y + 0.04, bz), koy(IZ.silindir(0.12, 0.12, 0.075, 14, '#7f8f8b', DUZ), bx, Y + 0.04, bz));
    // Güneyde Takip Kapısı: iki kare kule arasında kemerli geçit, iki yanında sur
    const gx = -2.2, gz = 2.72, SUR = '#cdc2a6';
    for (const s of [-1, 1]) { K.kutle(gx + s * 0.74, Y, gz, 0.62, 1.5, 0.62, SUR, TAS); K.kutu(gx + s * 0.74, Y + 1.5, gz, 0.68, 0.06, 0.68, '#d9d1bb', TAS); }
    g.add(koy(IZ.kemerli(0.9, 1.28, 0.4, 0.48, 0.86, '#d3c8ac', TAS), gx, Y, gz)); K.kutu(gx, Y + 0.95, gz + 0.2, 0.62, 0.15, 0.03, '#e6e0d3', MERMER);
    yikik(K, gx - 1.05, gz, -4.75, gz, Y, 0.3, 0.5, 1.0, [SUR, '#bfb294']); yikik(K, gx + 1.05, gz, 1.6, gz, Y, 0.3, 0.3, 0.9, [SUR, '#bfb294']);
    K.kutu(gx, Y, 1.75, 0.5, 0.022, 1.6, '#cfc5ac', PARKE); K.kutu(-2.53, Y, 0.78, 1.16, 0.022, 0.4, '#cfc5ac', PARKE);
    bloklar(K, [[-0.9, 1.3, 0.3], [-0.3, 1.9, 0.26], [0.5, 2.4, 0.34], [1.4, 2.0, 0.28], [2.3, 2.6, 0.3], [3.0, 1.5, 0.26], [3.6, 2.2, 0.32], [3.5, 0.6, 0.24], [-1.2, 2.3, 0.22], [2.2, 1.3, 0.2], [3.9, -1.2, 0.3], [3.4, -2.2, 0.26], [-3.4, -2.3, 0.3], [-2.6, -2.7, 0.24]], Y);
    agacY(K, 'cam', 4.15, 2.75, 0.85, Y); agacY(K, 'cam', -4.2, -2.75, 0.9, Y); K.P.agac(g, 3.3, -2.9, 0.7, '#8a9468'); K.P.agac(g, 4.2, 0.2, 0.62, '#8a9468'); K.P.agac(g, -3.9, 1.75, 0.6, '#8a9468'); K.P.selvi(g, 1.9, Y, -3.0, 0.8); K.P.selvi(g, -0.2, Y, -3.05, 0.9);
    K.insan(gx, 1.6, '#c94f3d'); K.insan(-0.6, Z + 0.15, '#4d5f75', yz); K.insan(-0.25, Z - 0.1, '#d9b45a', yz); K.insan(1.5, Z + 0.3, '#5f7c56', yz);
    return K.bitir();
  };

  // İsa Bey Camii: kuzeyde üstü açık avlu, güneyde iki sahınlı harim, ortada iki kubbe, batıda mermer cephe ve şerefesine kadar ayakta tuğla minare
  M['isa-bey-camii'] = function () {
    const K = IZ.modelKurucu(617), g = K.g, Y = 0.12, W = 2.1, ZS = 2.3, ZH = 0.8, ZN = -2.5, H = 1.55, HA = 1.3, zo = (ZH + ZS) / 2, za = (ZN + ZH) / 2;
    const DUVAR = '#c4b79b', MER = '#e7e2d6';
    K.kutu(0, 0, 0, 7.4, 0.12, 7.2, S_CIM, CIM);
    K.kutu(-3.05, Y, 0, 1.3, 0.022, 7.2, '#cbc2ab', PARKE);
    // Harim ve iki paralel beşik çatısı
    K.kutu(0, Y, zo, 2 * W, H, ZS - ZH, DUVAR, TAS);
    K.kutu(-W - 0.012, Y, zo, 0.03, H, ZS - ZH, MER, MERMER);
    for (const s of [-1, 1]) for (const k of [0, 1]) {
      const z = ZH + 0.375 + k * 0.75;
      g.add(koy(IZ.besikCati(0.8, 0.3, 1.52, S_KURSUN, { doku: 'kursun' }), s * 1.29, Y + H, z, PI / 2));
      g.add(koy(IZ.besikCati(0.75, 0.34, 0.11, s < 0 ? MER : DUVAR, s < 0 ? MERMER : TAS), s * (W - 0.045), Y + H, z, PI / 2));
    }
    // Mihrap eksenindeki yüksek bölüm ve iki kubbe
    K.kutu(0, Y, zo, 1.08, H + 0.34, ZS - ZH + 0.02, DUVAR, TAS); K.kutu(0, Y + H + 0.34, zo, 1.14, 0.05, ZS - ZH + 0.08, '#d3c8ad', TAS);
    [[ZS - 0.4, 0.35], [ZH + 0.36, 0.3]].forEach(([z, r]) => {
      const y = Y + H + 0.39;
      g.add(koy(IZ.silindir(r, r * 1.04, 0.2, 8, S_TUGLA, TUGLA), 0, y, z, PI / 8), koy(IZ.kure(r * 0.97, S_KURSUN, { doku: 'kursun' }, true), 0, y + 0.2, z), koy(IZ.silindir(0.012, 0.02, 0.15, 5, '#b8923f', METAL), 0, y + 0.2 + r * 0.95, z));
    });
    // Pencere: mermer söve içinde koyu açıklık; ry duvarın baktığı yön
    const pencere = (x, y, z, w, h, ry) => { const c = Math.cos(ry), q = Math.sin(ry); K.kutu(x, y - 0.03, z, w + 0.07, h + 0.06, 0.02, '#d9d2c2', MERMER, ry); K.kutu(x + q * 0.008, y, z + c * 0.008, w, h, 0.02, S_KOYU, DUZ, ry); };
    for (const x of [-1.75, -1.3, -0.85, 0.85, 1.3, 1.75]) { pencere(x, Y + 0.3, ZS + 0.005, 0.16, 0.34, 0); pencere(x, Y + 0.95, ZS + 0.005, 0.14, 0.24, 0); }
    pencere(0, Y + 0.3, ZS + 0.015, 0.16, 0.34, 0); pencere(0, Y + 1.1, ZS + 0.015, 0.16, 0.3, 0);
    for (const k of [0, 1]) { const z = ZH + 0.375 + k * 0.75; pencere(W + 0.005, Y + 0.3, z, 0.16, 0.34, PI / 2); pencere(W + 0.005, Y + 0.95, z, 0.14, 0.24, PI / 2); pencere(-W - 0.03, Y + 0.3, z, 0.16, 0.34, -PI / 2); pencere(-W - 0.03, Y + 0.95, z, 0.14, 0.24, -PI / 2); }
    for (const x of [-1.5, -0.95, 0.95, 1.5]) { pencere(x, Y + 0.33, ZH - 0.005, 0.16, 0.34, PI); pencere(x, Y + 0.95, ZH - 0.005, 0.14, 0.24, PI); }
    // Avlu: üç yanında duvar, batısı mermer kaplı
    K.kutu(0, Y, za, 2 * W - 0.3, 0.03, ZH - ZN - 0.16, '#cdc5b0', PARKE);
    K.kutu(-W + 0.08, Y, za, 0.16, H, ZH - ZN, MER, MERMER); K.kutu(0, Y, ZN + 0.08, 2 * W, HA, 0.16, DUVAR, TAS); K.kutu(W - 0.08, Y, za, 0.16, HA, ZH - ZN, DUVAR, TAS);
    for (const z of [-2.05, -1.5, -0.95]) { pencere(-W - 0.005, Y + 0.3, z, 0.17, 0.36, -PI / 2); pencere(-W - 0.005, Y + 0.98, z, 0.14, 0.24, -PI / 2); pencere(W + 0.005, Y + 0.3, z, 0.16, 0.34, PI / 2); }
    pencere(-W - 0.005, Y + 0.98, -0.4, 0.14, 0.24, -PI / 2);
    // Batı taçkapısı: yüksek mermer niş, önünde çift kollu merdiven
    const PZ = 0.3, BASAMAK = '#dcd5c5';
    K.kutu(-W - 0.1, Y, PZ, 0.3, H + 0.3, 0.9, MER, MERMER);
    K.kutu(-W - 0.255, Y + 0.42, PZ, 0.02, 1.0, 0.46, S_KOYU, DUZ); cevir(K, K.P.alinlik(0.23, S_KOYU, DUZ), -W - 0.225, Y + 1.42, PZ, -PI / 2);
    K.kutu(-W - 0.262, Y + 0.42, PZ, 0.02, 0.5, 0.24, '#6b5a45', AHSAP);
    K.kutu(-W - 0.47, Y, PZ, 0.5, 0.42, 0.62, BASAMAK, MERMER); K.kutu(-W - 0.725, Y + 0.04, PZ, 0.02, 0.3, 0.26, S_KOYU, DUZ);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.kutu(-W - 0.47, Y, PZ + s * (0.41 + i * 0.2), 0.5, 0.42 * (4 - i) / 5, 0.2, BASAMAK, MERMER);
    // Batı minaresi: sekizgen kürsü, tuğla gövde, şerefe; üstü yok
    const mx = -W - 0.02, mz = PZ + 0.18, my = Y + H + 0.3;
    g.add(koy(IZ.silindir(0.2, 0.22, 0.3, 8, '#d6cdb8', TAS), mx, my, mz, PI / 8), koy(IZ.silindir(0.125, 0.14, 1.45, 12, S_KIZIL, TUGLA), mx, my + 0.3, mz), koy(IZ.silindir(0.22, 0.13, 0.12, 12, '#cdc1a6', TAS), mx, my + 1.75, mz), koy(IZ.silindir(0.235, 0.235, 0.08, 12, '#d9d0bb', TAS), mx, my + 1.87, mz), koy(IZ.silindir(0.1, 0.112, 0.22, 12, S_KIZIL, TUGLA), mx, my + 1.95, mz));
    // Doğu kapısı ve yıkılan doğu minaresinin kürsüsü, kuzey kapısı
    K.kutu(W + 0.05, Y, PZ, 0.2, H + 0.05, 0.62, '#cbbd9f', TAS); K.kutu(W + 0.155, Y, PZ, 0.02, 0.85, 0.3, S_KOYU, DUZ);
    g.add(koy(IZ.silindir(0.2, 0.22, 0.2, 8, '#c9bda2', TAS), W + 0.02, Y + H + 0.05, PZ + 0.18, PI / 8));
    K.kutu(0, Y, ZN - 0.02, 0.62, 1.1, 0.1, MER, MERMER); K.kutu(0, Y, ZN - 0.075, 0.28, 0.78, 0.02, S_KOYU, DUZ);
    // Harimin avluya açılan üç kemeri
    K.kutu(0, Y + 0.03, ZH - 0.012, 1.04, 1.1, 0.02, S_KOYU, DUZ);
    for (let i = -1; i <= 1; i++) g.add(koy(IZ.kemerli(0.36, 1.25, 0.07, 0.25, 1.02, MER, MERMER), i * 0.36, Y + 0.03, ZH - 0.055, PI));
    // Avluda revaklardan kalan on iki sütun ve sekizgen şadırvan
    [-1.95, -1.3, -0.65, 0.0].forEach((z, i) => { sutun(K, -W + 0.62, Y + 0.03, z, i === 1 ? 0.4 : 0.86, 0.068, i === 1); sutun(K, W - 0.62, Y + 0.03, z, i === 2 ? 0.3 : 0.86, 0.068, i === 2); });
    [-0.78, -0.26, 0.26, 0.78].forEach((x, i) => sutun(K, x, Y + 0.03, ZN + 0.62, i === 3 ? 0.5 : 0.86, 0.068, i === 3));
    g.add(koy(IZ.silindir(0.3, 0.33, 0.2, 8, MER, MERMER), 0, Y + 0.03, -0.95, PI / 8), koy(IZ.silindir(0.25, 0.25, 0.02, 8, '#6a9aa0', { doku: 'duz', puruz: 0.15, saf: true }), 0, Y + 0.225, -0.95, PI / 8));
    K.P.agac(g, 0.95, -0.3, 0.5); K.P.agac(g, -0.95, -1.25, 0.45);
    palmiyeler(K, [[-3.2, -2.7, 0.8], [-3.3, 2.6, 0.75]]); for (const [x, z, s] of [[3.1, 2.9, 0.85], [3.2, -0.6, 0.9], [3.05, -2.9, 0.8], [-1.2, 3.1, 0.8]]) K.P.selvi(g, x, Y, z, s);
    tezgah(K, -3.25, -1.4, PI / 2, '#b4533f', ['#c9a23f', '#3f7fa8', '#b4533f']);
    K.insan(-2.95, 1.5, '#c94f3d'); K.insan(-3.1, 0.2, '#4d5f75'); K.insan(0.5, -0.4, '#d9b45a', Y + 0.03); K.insan(-W - 0.5, PZ, '#5f7c56', Y + 0.42);
    return K.bitir();
  };

  // Ayasuluk Kalesi: tepenin üstünde burçlu sur halkası, içinde Kale Camii ve sarnıçlar, yamaçta zeytinler
  M['ayasuluk-kalesi'] = function () {
    const K = IZ.modelKurucu(619), g = K.g, THREE = window.THREE, Y = 0.12, A = 3.8, D = 2.75, HT = 1.5, KALE = '#cbb78f';
    const PROFIL = [[1, 0], [0.97, 0.04], [0.93, 0.14], [0.89, 0.3], [0.85, 0.5], [0.81, 0.7], [0.77, 0.86], [0.73, 0.95], [0.69, 0.99], [0.4, 1], [0, 1]];
    K.kutu(0, 0, 0, 8.4, 0.12, 6.4, S_CIM, CIM);
    const tepe = IZ.torna(PROFIL.map(([r, y]) => [r, y * HT]), 40, '#98975f', CIM); tepe.scale.set(A, 1, D); g.add(koy(tepe, 0, Y, 0));
    // Tepenin (x, z) noktasındaki yüksekliği
    const yuk = (x, z) => { const p = Math.hypot(x / A, z / D); for (let i = 0; i < PROFIL.length - 1; i++) { const a = PROFIL[i], b = PROFIL[i + 1]; if (p <= a[0] && p >= b[0]) return Y + HT * (a[1] + (b[1] - a[1]) * (a[0] - p) / ((a[0] - b[0]) || 1)); } return Y; };
    // Sur halkası: doğuda ve batıda birer kapı
    const RX = 2.45, RZ = 1.66, N = 14, yD = Y + HT * 0.9, HD = 0.64, yT = Y + HT;
    const kose = (i) => { const a = (i + 0.5) / N * PI * 2; return [Math.cos(a) * RX, Math.sin(a) * RZ, a]; };
    for (let i = 0; i < N; i++) {
      const [x0, z0] = kose(i), [x1, z1] = kose(i + 1), L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(z0 - z1, x1 - x0), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, renk = i % 2 ? KALE : '#c3ae86', kapi = i === 6 || i === N - 1;
      if (kapi) g.add(koy(IZ.kemerli(L, HD + 0.18, 0.17, 0.3, 0.52, renk, MOLOZ), xm, yD, zm, ry)); else K.kutu(xm, yD, zm, L, HD, 0.14, renk, MOLOZ, ry);
      const n = Math.floor(L / 0.19), ust = yD + HD + (kapi ? 0.18 : 0);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; K.kutu(x0 + (x1 - x0) * t, ust, z0 + (z1 - z0) * t, 0.1, 0.1, 0.16, renk, MOLOZ, ry); }
    }
    // Burçlar: kare ve çokgen; güneydeki büyük burçta bayrak
    for (let i = 0; i < N; i++) {
      const [x, z, a] = kose(i), buyuk = i === 3, kare = i % 3 !== 1, w = buyuk ? 0.54 : 0.4, h = 0.34 + HD + (buyuk ? 0.5 : 0.3), tx = x * 1.03, tz = z * 1.03, y0 = yD - 0.34, renk = i % 2 ? '#c6b189' : '#d0bc95';
      if (kare) K.kutu(tx, y0, tz, w, h, w, renk, MOLOZ, -a); else g.add(koy(IZ.silindir(0.25, 0.27, h, 6, renk, MOLOZ), tx, y0, tz, -a));
      const ust = y0 + h, c = Math.cos(a), q = Math.sin(a), e = w / 2 - 0.05, n = kare ? 8 : 6;
      for (let k = 0; k < n; k++) {
        const b = k / 6 * PI * 2 + PI / 6, [lx, lz] = kare ? [[-e, -e], [0, -e], [e, -e], [e, 0], [e, e], [0, e], [-e, e], [-e, 0]][k] : [Math.cos(b) * 0.2, Math.sin(b) * 0.2];
        K.kutu(tx + lx * c - lz * q, ust, tz + lx * q + lz * c, 0.1, 0.1, 0.1, renk, MOLOZ, -a);
      }
      if (buyuk) { const f = new THREE.Group(); K.P.bayrak(f, 0, 0, 0.95); f.scale.setScalar(0.62); g.add(koy(f, tx, ust - 0.062, tz)); }
    }
    // Kale Camii: kübik gövde, basık kubbe, kuzeybatısında yarım kalan tuğla minare
    K.kutu(0.75, yT - 0.03, 0.45, 0.46, 0.36, 0.46, '#c4b594', MOLOZ); K.kutu(0.75, yT + 0.33, 0.45, 0.5, 0.045, 0.5, S_TUGLA, TUGLA); K.kutu(0.75, yT - 0.03, 0.69, 0.14, 0.24, 0.02, S_KOYU, DUZ);
    const kub = IZ.kure(0.21, '#b9ad94', SIVA, true); kub.scale.y = 0.6;
    g.add(koy(kub, 0.75, yT + 0.375, 0.45), koy(IZ.silindir(0.062, 0.075, 0.66, 10, S_TUGLA, TUGLA), 0.49, yT - 0.03, 0.19));
    // Sarnıçlar ve tepedeki köşkün duvar kalıntıları
    [[-0.95, -0.4, 0.2], [-0.15, -0.8, -0.3]].forEach(([x, z, ry]) => { K.kutu(x, yT - 0.03, z, 0.56, 0.13, 0.3, '#bfb192', MOLOZ, ry); g.add(koy(K.P.tonoz(0.56, 0.15, 0.55, '#c8ba9c'), x, yT + 0.1, z, ry)); });
    [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(([p, q, r, s]) => yikik(K, -0.3 + p * 0.27, 0.25 + q * 0.25, -0.3 + r * 0.27, 0.25 + s * 0.25, yT - 0.03, 0.09, 0.12, 0.42, [KALE, '#bfae88'], MOLOZ));
    // Yamaçta zeytinler ve dağınık taşlar
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + 0.17, p = 0.85 + (i % 3) * 0.05, x = Math.cos(a) * p * A, z = Math.sin(a) * p * D; agacY(K, 'agac', x, z, 0.42 + K.r() * 0.12, yuk(x, z), '#8a9468'); }
    for (let i = 0; i < 22; i++) { const a = K.r() * PI * 2, p = 0.76 + K.r() * 0.22, x = Math.cos(a) * p * A, z = Math.sin(a) * p * D; K.kutu(x, yuk(x, z) - 0.03, z, 0.14 + K.r() * 0.16, 0.08 + K.r() * 0.08, 0.12 + K.r() * 0.1, i % 3 ? '#c9c2b2' : '#b3ab98', TAS, K.r() * PI); }
    agacY(K, 'agac', 1.35, -0.75, 0.45, yT, '#8a9468'); agacY(K, 'agac', -1.5, 0.4, 0.4, yT, '#7f8a58');
    K.insan(0.1, 0.9, '#c94f3d', yT); K.insan(-0.6, 0.75, '#4d5f75', yT); K.insan(1.3, -0.2, '#d9b45a', yT);
    K.P.selvi(g, 3.95, Y, 2.95, 0.8); K.P.selvi(g, -3.95, Y, -2.95, 0.85); agacY(K, 'cam', -3.9, 2.9, 0.8, Y); agacY(K, 'cam', 3.9, -2.85, 0.85, Y);
    return K.bitir();
  };

  // Artemis Tapınağı: kazı çukurunda sazlı su, temel blokları ve parçalardan üst üste dikilen tek sütun
  M['artemis-tapinagi'] = function () {
    const K = IZ.modelKurucu(623), g = K.g, Y = 0.12, YU = 0.32, MR = ['#d9d3c6', '#cfc8ba', '#e1dbcf', '#c7c0b1'];
    K.kutu(0, 0, 0, 8.6, 0.12, 6.0, '#8d945c', CIM);
    // Kazı çukurunun kenarı: çevre, tapınak düzleminden yüksekte kalır
    [[0, -2.6, 8.6, 0.8], [0, 2.65, 8.6, 0.7], [-3.95, 0.02, 0.7, 4.5], [3.95, 0.02, 0.7, 4.5]].forEach(([x, z, w, d]) => K.kutu(x, Y, z, w, YU - Y, d, S_CIM, CIM));
    [[0, -2.1, 7.2, 0.24], [0, 2.2, 7.2, 0.24], [-3.5, 0.05, 0.24, 4.1], [3.5, 0.05, 0.24, 4.1]].forEach(([x, z, w, d]) => K.kutu(x, Y, z, w, (YU - Y) / 2, d, '#959a61', CIM));
    // Taban suyu ve çevresindeki sazlık
    const kiyi = (a, f) => 1 + Math.sin(a * 3 + f) * 0.1 + Math.sin(a * 5 + f * 2) * 0.06;
    const golet = (cx, cz, rx, rz, f, saz) => {
      const cevre = (k, n) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2, p = kiyi(a, f) * k; return [cx + Math.cos(a) * rx * p, cz + Math.sin(a) * rz * p]; });
      g.add(koy(IZ.kabarik(cevre(1.17, 32), 0.012, '#7c8750', CIM), 0, Y, 0), koy(IZ.kabarik(cevre(1, 32), 0.02, '#5a8177', { doku: 'duz', puruz: 0.14, saf: true }), 0, Y + 0.004, 0));
      for (let i = 0; i < saz; i++) {
        const a = i / saz * PI * 2 + K.r() * 0.12, p = kiyi(a, f) * (0.94 + K.r() * 0.2), s = IZ.koni(0.022 + K.r() * 0.014, 0.3 + K.r() * 0.3, 4, ['#aab45e', '#cdc177', '#96a658'][i % 3], { doku: 'yaprak' });
        s.rotation.z = (K.r() - 0.5) * 0.4; g.add(koy(s, cx + Math.cos(a) * rx * p, Y, cz + Math.sin(a) * rz * p, K.r() * PI));
      }
      for (let i = 0; i < saz / 6; i++) { const a = K.r() * PI * 2, p = K.r() * 0.7; g.add(koy(IZ.silindir(0.07, 0.07, 0.006, 8, '#7d9a58', DUZ), cx + Math.cos(a) * rx * p, Y + 0.024, cz + Math.sin(a) * rz * p)); }
    };
    golet(-1.55, 0.65, 1.6, 1.05, 0.7, 66); golet(2.45, 1.35, 0.6, 0.4, 2.1, 22);
    // Tapınağın temel çerçevesi: düzensiz mermer bloklar
    const blok = (x, z, ry, y) => K.kutu(x + (K.r() - 0.5) * 0.05, y || Y, z + (K.r() - 0.5) * 0.05, 0.34 + K.r() * 0.12, 0.11 + K.r() * 0.07, 0.22 + K.r() * 0.08, MR[Math.floor(K.r() * 4)], MERMER, ry + (K.r() - 0.5) * 0.2);
    for (let x = -2.2; x <= 2.95; x += 0.43) { blok(x, -1.55, 0); if (K.r() < 0.4) blok(x, -1.55, 0, Y + 0.14); if (x > 0.5) blok(x, 0.85, 0); }
    for (let z = -1.15; z <= 0.5; z += 0.4) { blok(2.95, z, PI / 2); if (z < -0.5) blok(-2.3, z, PI / 2); }
    // Parçalardan üst üste dikilen tek sütun
    const cx = 1.2, cz = -0.45; let y = Y + 0.27;
    K.kutu(cx, Y, cz, 0.92, 0.13, 0.92, MR[1], MERMER); K.kutu(cx, Y + 0.13, cz, 0.68, 0.14, 0.68, MR[0], MERMER);
    for (let i = 0; i < 13; i++) { const h = 0.19 + K.r() * 0.07, r = 0.19 - i * 0.0025 + (K.r() - 0.5) * 0.02; g.add(koy(IZ.silindir(r - 0.004, r, h, 14, MR[(i * 3 + 1) % 4], MERMER), cx + (K.r() - 0.5) * 0.022, y, cz + (K.r() - 0.5) * 0.022, K.r() * PI)); y += h; }
    g.add(koy(IZ.silindir(0.175, 0.205, 0.1, 14, MR[2], MERMER), cx, y, cz));
    // Kaidesi üstünde yarım kalan ikinci sütun, blok yığınları ve yere yatmış tamburlar
    K.kutu(-1.45, Y, -0.95, 0.8, 0.16, 0.8, MR[3], MERMER); for (let i = 0; i < 3; i++) g.add(koy(IZ.silindir(0.2, 0.205, 0.2, 16, MR[i], MERMER), -1.45 + (i - 1) * 0.012, Y + 0.16 + i * 0.2, -0.95, i * 0.4));
    [[0.1, -0.9, 7], [2.3, 0.25, 6], [0.75, 0.3, 5], [-2.85, -1.15, 5], [2.5, -1.05, 4], [-0.55, -1.25, 4]].forEach(([px, pz, n]) => { for (let i = 0; i < n; i++) K.kutu(px + (K.r() - 0.5) * 0.8, Y + (i > n - 3 ? 0.1 : 0), pz + (K.r() - 0.5) * 0.5, 0.2 + K.r() * 0.2, 0.09 + K.r() * 0.09, 0.15 + K.r() * 0.13, MR[Math.floor(K.r() * 4)], MERMER, K.r() * PI); });
    [[0.5, -0.45, 0.4], [2.05, -0.35, 1.9], [-1.0, -1.35, 0.9], [3.0, 0.35, 2.6]].forEach(([x, z, ry], i) => { const d = IZ.silindir(0.16, 0.16, 0.24, 12, MR[i % 4], MERMER); d.rotation.z = PI / 2; g.add(koy(d, x, Y + 0.16, z, ry)); });
    // Çukurun kenarında ağaçlar, güneyden inen yol ve bilgi panosu
    [[-3.75, -2.65, 0.75], [-2.3, -2.7, 0.8], [-0.7, -2.62, 0.7], [1.1, -2.72, 0.85], [2.7, -2.65, 0.75], [3.95, -1.5, 0.7], [-3.95, 2.55, 0.65], [3.9, 2.6, 0.7]].forEach(([x, z, s], i) => agacY(K, 'agac', x, z, s, YU, i % 3 ? undefined : '#7f8f52'));
    K.P.selvi(g, 4.0, YU, -2.7, 0.8); K.P.selvi(g, -4.05, YU, -1.2, 0.75);
    K.kutu(0.9, Y, 2.62, 0.5, YU - Y + 0.012, 0.76, '#cdc3aa', PARKE); K.kutu(0.9, Y, 2.12, 0.5, (YU - Y) / 2 + 0.012, 0.4, '#cdc3aa', PARKE); K.kutu(0.9, Y, 1.4, 0.5, 0.02, 1.1, '#cdc3aa', PARKE);
    K.kutu(1.5, Y, 1.75, 0.04, 0.3, 0.04, '#6f5a43', AHSAP); K.kutu(1.5, Y + 0.26, 1.75, 0.4, 0.24, 0.03, '#e9e3d4', DUZ, -0.3);
    K.insan(0.9, 1.5, '#c94f3d'); K.insan(1.95, 0.2, '#4d5f75'); K.insan(0.35, -0.2, '#d9b45a');
    return K.bitir();
  };

  // Düşey kesit: [[x, y], ...] çokgeni z ekseninde `kalin` kadar geriye uzar (eğik çatılı kütleler için)
  function dikKesit(K, noktalar, x, y, z, kalin, renk, o) { const m = IZ.kabarik(noktalar, kalin, renk, o); m.rotation.x = -PI / 2; K.g.add(koy(m, x, y, z)); }

  // Selçuk Efes Müzesi: güneybatı ucunda kubbeli Saadet Hatun Hamamı, sokak boyunca alçak kanat, kare planlı bölüm, büyük salon, kuzeydoğu ucunda giriş
  M['efes-muzesi'] = function () {
    const K = IZ.modelKurucu(631), g = K.g, THREE = window.THREE, Y = 0.12, ZF = 0.6;
    const TERRA = '#c8734f', GRI = '#c9cdce', ACIK = '#dfe1e0', FRIZ = '#4f5659', BASAMAK = '#33383b', CATI = '#8a4c46', SIVALI = '#d9d0be', CERCEVE = '#6b4a3a', DEMIR = '#3b4144', YESIL = '#86965a';
    K.kutu(0, 0, 0, 9.4, 0.12, 5.6, '#d6cebb', PARKE);
    K.kutu(0, Y, -2.4, 9.4, 0.03, 0.8, YESIL, CIM); K.kutu(-3.15, Y, -1.1, 3.1, 0.03, 1.8, YESIL, CIM); K.kutu(1.25, Y, 2.575, 6.9, 0.03, 0.45, YESIL, CIM);
    // Saadet Hatun Hamamı: taş ve tuğla sıralı duvarlar, kurşun kubbeler, büyük kubbenin fenerinde leylek yuvası
    const almasik = (x, z, w, h, d) => {
      let y = Y, i = 0;
      while (y < Y + h - 0.001) { const t = Math.min(i % 2 ? 0.035 : 0.105, Y + h - y), e = i % 2 ? 0.008 : 0; K.kutu(x, y, z, w + e, t, d + e, i % 2 ? '#a9684f' : '#cfc2a6', i % 2 ? TUGLA : TAS); y += t; i++; }
      K.kutu(x, Y + h, z, w + 0.05, 0.035, d + 0.05, '#b0694c', TUGLA);
    };
    const hx = -3.59, hz = ZF - 0.2, kubbe = (x, y, z, r, bas, goz) => {
      const k = IZ.kure(r, S_KURSUN, { doku: 'kursun' }, true); k.scale.y = bas; g.add(koy(k, x, y, z));
      for (let i = 0; i < goz; i++) { const a = (i + 0.5) / goz * PI * 2, p = r * 0.64; g.add(koy(IZ.kure(0.017, '#e6eded', DUZ), x + Math.cos(a) * p, y + Math.sqrt(r * r - p * p) * bas - 0.006, z + Math.sin(a) * p)); }
    };
    almasik(hx, hz, 0.78, 0.95, 0.86); almasik(-2.965, hz + 0.01, 0.47, 0.68, 0.9); almasik(-4.145, hz, 0.33, 0.45, 0.8);
    K.kutu(-4.145, Y + 0.485, hz, 0.37, 0.035, 0.84, S_KURSUN, { doku: 'kursun' });
    g.add(koy(IZ.silindir(0.37, 0.39, 0.16, 8, '#c4b497', TAS), hx, Y + 0.985, hz, PI / 8), koy(IZ.silindir(0.395, 0.395, 0.03, 8, '#a9684f', TUGLA), hx, Y + 1.145, hz, PI / 8));
    const yk = Y + 1.175, yf = yk + 0.37 * 0.82 - 0.03;
    kubbe(hx, yk, hz, 0.37, 0.82, 8);
    g.add(koy(IZ.silindir(0.07, 0.076, 0.14, 8, '#b9a68b', SIVA), hx, yf, hz, PI / 8), koy(IZ.koni(0.097, 0.06, 8, S_KURSUN, { doku: 'kursun' }), hx, yf + 0.14, hz, PI / 8), koy(IZ.silindir(0.115, 0.085, 0.045, 9, '#5d4b37', AHSAP), hx, yf + 0.185, hz));
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; K.kutu(hx + Math.sin(a) * 0.071, yf + 0.035, hz + Math.cos(a) * 0.071, 0.034, 0.075, 0.012, S_KOYU, DUZ, a); }
    const leylek = new THREE.Group(), govde = IZ.kure(0.04, '#f3f1ea', DUZ); govde.scale.set(1.5, 1, 0.9);
    leylek.add(koy(govde, 0, 0.05, 0), koy(IZ.kutu(0.05, 0.03, 0.05, '#2b2b2b', DUZ), -0.055, 0.04, 0), koy(IZ.silindir(0.009, 0.012, 0.075, 5, '#f3f1ea', DUZ), 0.045, 0.06, 0), koy(IZ.kure(0.018, '#f3f1ea', DUZ), 0.047, 0.145, 0), koy(IZ.kutu(0.055, 0.008, 0.008, '#c8442f', DUZ), 0.086, 0.14, 0));
    g.add(koy(leylek, hx, yf + 0.215, hz, 0.6));
    for (const s of [-1, 1]) { g.add(koy(IZ.silindir(0.2, 0.21, 0.06, 8, '#c4b497', TAS), -2.965, Y + 0.715, hz + 0.01 + s * 0.225, PI / 8)); kubbe(-2.965, Y + 0.775, hz + 0.01 + s * 0.225, 0.2, 0.8, 6); }
    K.kutu(hx, Y, hz + 0.435, 0.17, 0.36, 0.02, S_KOYU, DUZ); K.kutu(hx, Y + 0.36, hz + 0.44, 0.23, 0.035, 0.03, '#d9d2c2', MERMER);
    for (let i = 0; i < 7; i++) K.kutu(-2.71 + i * 0.06, Y, ZF - 0.05, 0.012, 0.32, 0.012, DEMIR, DUZ);
    K.kutu(-2.53, Y + 0.3, ZF - 0.05, 0.38, 0.014, 0.014, DEMIR, DUZ);
    // Hamamın önündeki otopark
    K.kutu(-3.45, Y, 1.95, 2.3, 0.012, 1.6, '#8b8d8c', { doku: 'asfalt' });
    for (let i = 0; i < 5; i++) K.kutu(-4.3 + i * 0.5, Y + 0.012, 1.75, 0.015, 0.003, 0.82, '#e9e7df', DUZ);
    K.P.araba(g, -4.05, 1.75, '#b9433a', PI / 2); K.P.araba(g, -3.55, 1.8, '#e8e6e0', PI / 2); K.P.araba(g, -2.55, 1.72, '#3f6c8f', -PI / 2);
    // Sokak boyunca alçak, düz çatılı kanat
    K.kutu(-0.89, Y, ZF - 0.32, 2.9, 0.62, 0.64, SIVALI, SIVA); K.kutu(-0.89, Y, ZF + 0.005, 2.9, 0.1, 0.02, '#b9ad98', TAS); K.kutu(-0.89, Y + 0.62, ZF - 0.32, 2.96, 0.045, 0.7, '#ebe8e0', DUZ);
    for (let i = 0; i < 9; i++) K.kutu(-2.09 + i * 0.3, Y + 0.24, ZF + 0.004, 0.19, 0.25, 0.02, CERCEVE, AHSAP);
    K.pencereler(-0.89, Y + 0.265, ZF, 0, 2.7, 1, 1, 9, 0.14, 0.2, { yanan: 0.2 });
    // Kare planlı, ortası aydınlıklı kiremit çatılı bölüm
    const ax = -0.875, az = ZF - 1.38;
    K.kutu(ax, Y, az, 1.25, 0.52, 1.36, '#d9cdb6', SIVA); g.add(koy(IZ.piramit(1.37, 0.36, 1.48, KIREMIT), ax, Y + 0.52, az));
    K.kutu(ax, Y + 0.72, az, 0.44, 0.19, 0.48, '#e4dfd2', SIVA); K.kutu(ax, Y + 0.91, az, 0.14, 0.03, 0.14, '#4b555a', { doku: 'cam' });
    for (const dz of [-0.4, 0, 0.4]) K.kutu(ax + 0.63, Y, az + dz, 0.02, 0.36, 0.2, S_KOYU, DUZ);
    // İç bahçe: lahitler, sütun parçaları, güneş saati
    const bx = 0.155, bz = ZF - 1.045, yb = Y + 0.02;
    K.kutu(bx, Y, bz, 0.81, 0.02, 0.81, '#cbc3ae', MOLOZ);
    [[bx - 0.2, bz - 0.24, 0], [bx + 0.17, bz + 0.22, 0.5]].forEach(([x, z, ry]) => { K.kutu(x, yb, z, 0.3, 0.11, 0.13, '#e3ded2', MERMER, ry); g.add(koy(IZ.besikCati(0.15, 0.05, 0.32, '#d8d2c4', MERMER), x, yb + 0.11, z, ry + PI / 2)); });
    sutun(K, bx - 0.28, yb, bz + 0.26, 0.16, 0.04, true); sutun(K, bx - 0.05, yb, bz + 0.3, 0.09, 0.04, true); K.kutu(bx + 0.3, yb, bz - 0.05, 0.11, 0.07, 0.11, S_MERMER, MERMER, 0.4);
    K.kutu(bx + 0.2, yb, bz - 0.27, 0.19, 0.1, 0.08, '#d5cfc1', MERMER); const kadran = IZ.silindir(0.085, 0.085, 0.035, 12, '#e4dfd2', MERMER); kadran.rotation.x = PI / 2; g.add(koy(kadran, bx + 0.2, yb + 0.1, bz - 0.2875));
    [[bx - 0.33, bz - 0.02], [bx + 0.33, bz + 0.33]].forEach(([x, z]) => g.add(koy(IZ.silindir(0.05, 0.04, 0.06, 8, '#b0694c', DUZ), x, yb, z), koy(IZ.kure(0.07, '#5d7d48', { doku: 'yaprak' }), x, yb + 0.11, z)));
    // Büyük sergi salonu: kırmızı kahverengi çatı, ortasında ışıklık
    const sx = 1.61, sz = ZF - 1.07, sH = 1.05;
    K.kutu(sx, Y, sz, 2.1, sH, 2.14, TERRA, DUZ); K.kutu(0.3, Y, ZF - 1.795, 0.66, 0.9, 0.69, TERRA, DUZ); K.kutu(0.3, Y + 0.9, ZF - 1.795, 0.7, 0.05, 0.73, CATI, { doku: 'kiremit' });
    cati(K, sx - 0.055, Y + sH, sz, 2.09, 0.28, 2.24, CATI); K.kutu(sx + 0.15, Y + sH + 0.17, sz, 0.62, 0.13, 0.66, '#eef0ee', DUZ);
    K.bant(sx, Y, ZF, 0, 2.1, 0.14, 0.025, GRI); K.bant(sx, Y + sH - 0.09, ZF, 0, 2.1, 0.09, 0.025, GRI);
    for (const x of [0.6, 1.2935, 1.9265]) K.kutu(x, Y, ZF + 0.017, 0.07, sH, 0.04, ACIK, DUZ);
    K.pencereler(sx, Y + 0.62, ZF, 0, 1.9, 1, 1, 9, 0.13, 0.13, { yanan: 0.25 });
    K.kutu(0.553, Y, ZF - 1.0, 0.02, 0.4, 0.22, S_KOYU, DUZ);
    K.bant(sx, Y, sz - 1.07, PI, 2.1, 0.14, 0.025, GRI); K.bant(sx, Y + sH - 0.09, sz - 1.07, PI, 2.1, 0.09, 0.025, GRI); K.pencereler(sx, Y + 0.62, sz - 1.07, PI, 1.9, 1, 1, 6, 0.13, 0.13, { kume: 'sonuk' });
    // Kuzeydoğu ucu: giriş, saçağında kabartmalı koyu friz; sağında eğik çatılı gri ve kiremit rengi kütleler
    const ex = 3.09;
    K.kutu(3.44, Y, ZF - 0.835, 1.56, 0.86, 1.47, GRI, DUZ); K.kutu(3.44, Y + 0.86, ZF - 0.835, 1.6, 0.04, 1.51, '#8f9496', DUZ);
    K.kutu(ex, Y, ZF + 0.2, 0.98, 0.12, 0.6, BASAMAK, DUZ); K.kutu(ex, Y, ZF + 0.56, 0.98, 0.08, 0.12, BASAMAK, DUZ); K.kutu(ex, Y, ZF + 0.68, 0.98, 0.04, 0.12, BASAMAK, DUZ);
    K.levha('salon', ex, Y + 0.12, ZF - 0.088, 0.8, 0.54, 0);
    for (let i = 0; i < 5; i++) K.kutu(ex - 0.4 + i * 0.2, Y + 0.12, ZF - 0.082, 0.016, 0.54, 0.014, '#2c3135', DUZ);
    K.kutu(ex, Y + 0.66, ZF - 0.082, 0.82, 0.02, 0.014, '#2c3135', DUZ);
    K.kutu(ex, Y + 0.68, ZF + 0.07, 0.86, 0.23, 0.38, FRIZ, TAS);
    for (let i = 0; i < 6; i++) K.kutu(ex - 0.35 + i * 0.14 + (K.r() - 0.5) * 0.03, Y + 0.715 + K.r() * 0.03, ZF + 0.262, 0.07 + K.r() * 0.05, 0.1 + K.r() * 0.05, 0.012, '#7f8689', TAS);
    K.kutu(2.595, Y, ZF - 0.02, 0.13, 1.42, 0.3, ACIK, DUZ);
    K.kutu(3.115, Y + 0.9, ZF - 0.62, 0.91, 0.52, 0.8, TERRA, DUZ); K.kutu(3.115, Y + 0.96, ZF - 0.215, 0.91, 0.2, 0.012, ACIK, DUZ); K.kutu(3.115, Y + 1.42, ZF - 0.62, 0.95, 0.035, 0.84, GRI, DUZ);
    K.pencereler(3.115, Y + 1.0, ZF - 0.232, 0, 0.78, 1, 1, 4, 0.15, 0.11, { kume: 'sonuk' });
    dikKesit(K, [[-0.37, 0], [0.39, 0], [0.39, 1.21], [-0.37, 1.62]], 3.87, Y, ZF - 0.07, 1.23, TERRA, DUZ);
    dikKesit(K, [[-0.4, 1.636], [0.42, 1.194], [0.42, 1.254], [-0.4, 1.696]], 3.87, Y, ZF - 0.05, 1.27, GRI, DUZ);
    dikKesit(K, [[-0.39, 0], [0.39, 0], [0.39, 0.74], [-0.39, 1.24]], 3.91, Y, ZF + 0.25, 0.45, GRI, DUZ);
    for (const x of [3.78, 4.06]) { K.kutu(x, Y + 0.24, ZF + 0.255, 0.15, 0.22, 0.012, CERCEVE, AHSAP); K.levha('sonuk', x, Y + 0.26, ZF + 0.264, 0.11, 0.18, 0); }
    K.kutu(3.91, Y, ZF + 0.27, 0.8, 0.07, 0.06, BASAMAK, DUZ);
    // Kapıdaki heykel, bayraklar ve müzenin adını taşıyan koyu pano
    K.kutu(ex, Y + 0.12, ZF + 0.14, 0.11, 0.04, 0.1, S_MERMER, MERMER); K.kutu(ex, Y + 0.16, ZF + 0.14, 0.07, 0.27, 0.06, '#d9d2c2', MERMER); g.add(koy(IZ.kure(0.036, '#ddd6c6', MERMER), ex, Y + 0.455, ZF + 0.14));
    [[1.9, 0.3], [2.22, 0.44]].forEach(([x, dz]) => { const f = new THREE.Group(); K.P.bayrak(f, 0, 0, 1.9); f.scale.setScalar(0.5); g.add(koy(f, x, Y - 0.05, ZF + dz)); });
    K.kutu(4.45, Y, ZF + 0.6, 0.13, 0.72, 0.05, '#24282b', DUZ); K.kutu(4.475, Y + 0.12, ZF + 0.627, 0.012, 0.5, 0.004, '#e3b830', DUZ); K.kutu(4.43, Y + 0.3, ZF + 0.627, 0.02, 0.3, 0.004, '#e9e9e4', DUZ);
    // Arkadaki kiremit çatılı ek ve küçük yapı
    K.kutu(3.19, Y, ZF - 2.05, 1.06, 0.62, 0.9, '#e6dfcf', SIVA); g.add(koy(IZ.piramit(1.18, 0.3, 1.02, KIREMIT), 3.19, Y + 0.62, ZF - 2.05)); K.kutu(3.98, Y, ZF - 1.95, 0.45, 0.4, 0.6, '#eceae3', SIVA);
    // Girişin önünde kırmızı karolu döşeme, yaya yolu boyunca iki sıra ağaç
    for (const x of [2.54, 3.09, 3.64]) { K.kutu(x, Y, ZF + 1.2, 0.5, 0.012, 0.5, '#b4594a', PARKE); K.kutu(x, Y + 0.012, ZF + 1.2, 0.36, 0.004, 0.36, '#d9d1be', PARKE); K.kutu(x, Y + 0.016, ZF + 1.2, 0.16, 0.004, 0.16, '#b4594a', PARKE); }
    for (const x of [-1.9, -1.3, -0.7, -0.1, 0.5, 1.1, 1.7, 4.05]) K.P.agac(g, x, ZF + 1.62, 0.27, '#6f9a4e');
    for (const x of [-1.6, -0.4, 0.8]) K.P.agac(g, x, ZF + 0.92, 0.25, '#6f9a4e');
    K.P.agac(g, 4.42, ZF + 1.0, 0.34, '#4f7a3c');
    for (const x of [-1.25, 0.75, 2.25]) K.P.lamba(g, x, Y, ZF + 1.28, 0.8);
    K.P.bank(g, 0.2, Y, ZF + 1.62, PI); K.P.bank(g, 1.4, Y, ZF + 1.62, PI);
    // Hamamla kanat arasındaki ulu ağaç, arkada ve parkta ağaçlar
    K.P.agac(g, -2.2, ZF - 1.3, 1.15, '#4f7340');
    K.P.agac(g, -4.2, -1.3, 0.7); K.P.agac(g, -1.0, -2.4, 0.6); K.P.agac(g, 1.2, -2.45, 0.65); K.P.agac(g, 4.35, -2.3, 0.6); K.P.selvi(g, -3.3, Y, -2.3, 0.8); K.P.selvi(g, 2.2, Y, -2.4, 0.75);
    K.P.agac(g, -1.9, 2.58, 0.5); K.P.agac(g, 4.35, 2.58, 0.48);
    K.insan(3.32, ZF + 0.3, '#c94f3d', Y + 0.12); K.insan(2.85, ZF + 0.98, '#4d5f75'); K.insan(0.9, ZF + 1.25, '#d9b45a'); K.insan(-1.45, ZF + 1.3, '#5f7c56'); K.insan(0.02, ZF - 1.15, '#3f6c8f', yb); K.insan(-3.2, ZF + 0.62, '#b4533f');
    return K.bitir();
  };

  IZ.yapilar = Object.assign(IZ.yapilar || {}, M);
})();
