// Günlük keşif: günün bilmecesi, keşif rotaları ve "Şaşırt beni". Rozet vitrini js/defter.js'tedir.
// Sürekli çalışan iş yoktur; her şey kullanıcının tıklamasıyla ilerler.
(function () {
  const IZ = window.IZ, S = IZ.sahne, DF = IZ.defter;
  if (!S || !DF) return;
  const NS = 'http://www.w3.org/2000/svg';
  const govde = document.body;
  const yer = Object.create(null);
  S.yerler.forEach((y) => { yer[y.veri.id] = y.veri; });
  const azHareket = window.matchMedia('(prefers-reduced-motion: reduce)');
  const depo = {
    oku(ad) { try { return JSON.parse(localStorage.getItem(ad) || 'null'); } catch (e) { return null; } },
    yaz(ad, n) { try { localStorage.setItem(ad, JSON.stringify(n)); } catch (e) { /* saklama kapalı: bu oturumda bellekte kalır */ } }
  };

  // ---------- Bilmeceler ----------
  // Günde bir tane, bu sırayla; liste bitince başa döner. Yeni bilmeceyi SONA ekleyin ki önceki günlerin sırası değişmesin.
  // Metinler yerin haritadaki açıklamasına dayanır.
  const ILK_GUN = Date.UTC(2026, 11, 23) / 864e5; // 1 numaralı bilmecenin günü
  const BILMECELER = [
    ['asansor', 'Elli metrelik yokuşu yorulmadan çıkarım. Önce buharla, sonra suyla çalıştım; şimdi elektrikliyim.'],
    ['izmir-etnografya-muzesi', 'Vebalılar için hastane olarak yapıldım. Şimdi gelin odası, eski eczane ve deve güreşi anlatıyorum.'],
    ['hipodrom', '1856\'dan beri bende herkes acele eder. Yaklaştığınızı nal sesinden anlarsınız.'],
    ['celebi-bomba', 'Adım ürkütücü ama patlamam, akarım: içimde çikolata var.'],
    ['kadifekale', 'Bir hükümdarın rüyasıyla anılırım. Sarnıcımda kırk sütun, eteğimde bütün bir şehir var.'],
    ['kus-cenneti', 'En gösterişli sakinlerim pembe giyer. Dürbününüzü alın, sessiz gelin.'],
    ['elhamra', 'Sinema olarak doğdum, şimdi perdem aryalara açılıyor. Kazancım bitişiğimdeki kütüphane içindi.'],
    ['buca-baptist-kilisesi', 'Köy şapeli olarak başladım, düğün salonu da oldum. Çatım Galler\'den geldi.'],
    ['birinci-kordon', 'Akşamüstü çimlerimde yer bulmak marifettir. Kökenim 1869\'da başlanan rıhtıma dayanır.'],
    ['yesilova', 'Kentin bilinen en yaşlı sakiniyim: yaklaşık 8.500 yaşındayım. 2003\'e kadar kimse fark etmedi.'],
    ['apikam', '2001\'e kadar içimden sirenle çıkılırdı. Artık kentin belgelerini ve fotoğraflarını saklıyorum.'],
    ['teleferik', 'Sekizer kişilik kabinlerle dağa çıkarım. İnen de çıkan da pencereden ayrılamaz.'],
    ['kizlaragasi', 'Eskiden altımda mal, üstümde misafir ağırlardım. Bugün avlumda kahve içiliyor.'],
    ['mistral', 'Birimiz çalışır, birimiz oturur. Yükseldikçe bir sağa bir sola kıvrılırız.'],
    ['aziz-vukolos-kilisesi', 'Kentin ilk arkeoloji müzesi benim çatımın altında açıldı. Adımı ilk piskopostan aldım.'],
    ['sahilevleri', 'Körfezin batı ucunda uzun bir kıyı yürüyüşüyüm. Olta da gelir, bisiklet de.'],
    ['ataturk-aniti', 'Atımdan hiç inmem, elim hep denizi gösterir.'],
    ['sevinc-pastanesi', '1957\'den beri torpilimle ünlüyüm, üstelik kimseyi kayırmam.'],
    ['homeros', 'Kilometrelerce uzarım, yirmi kadar küçük göletim var. Mağaramda bir şairin yaşadığına inanılır.'],
    ['kestanepazari-camii', 'Altımda dükkânlar, üstümde büyük bir kubbe var. Kitabemi Evliya Çelebi de kaydetmiş.'],
    ['alsancak-gari', '1860\'tan beri yolcu uğurlarım. Aydın hattı benden başladı, ilk adım Punta\'ydı.'],
    ['guntekin', 'Taş bir bağ eviyim. İçimde ünlü bir roman yazıldığı söylenir, bugün raflarım çocuklar için dolu.'],
    ['konak-pier', 'Gümrük oldum, balık hali oldum, şimdi vitrinlerim var. Eiffel\'in çizdiği söylenir ama belgesi yok.'],
    ['funtastic-aquarium-izmir', 'Bir alışveriş merkezinin içinde iki milyon litreden çok su saklıyorum. Köpek balıkları dahil.'],
    ['agora', 'Depremde yıkıldım, bir Roma imparatoru elimden tuttu. Bodrumumun duvarları hâlâ yazı dolu.'],
    ['rees-kosku', 'Bir demiryolcunun eviydim. Bugün öğretmen yetiştirenlerin dekanı bende çalışıyor.'],
    ['bostanli', 'Basamaklarıma oturan herkes aynı yöne bakar. Yanımdaki köprü derenin iki yakasını birleştirir.'],
    ['etz-hayim-sinagogu', 'Ortamda dört sütunlu bir teva durur. Kentin türündeki ilk ibadethanesi sayılırım.'],
    ['havalimani', 'Yılda milyonlarca kişi uğrar, kimse uzun kalmak istemez. Önümden tren geçer.'],
    ['izmir-kultur-sanat-fabrikasi', '2004\'e kadar tütün işledim, şimdi resim, heykel ve kitapla uğraşıyorum.'],
    ['polikarp', '1625\'ten beri buradayım. Duvarlarımı, meydandaki ünlü kulenin mimarı resimledi.'],
    ['buca-golet', 'Suyum insan yapımı, serinliğim gerçek. Sahneme iki büyük komedyenin adı verildi.'],
    ['kibris-sehitleri-caddesi', 'Arabadan çok ayak sesi duyarım: sabah boyoza, akşam mezeye.'],
    ['balcova-termal', 'Suyum antik çağdan beri sıcak. Truva\'da yaralananların bende iyileştiği anlatılır.'],
    ['ataturk-muzesi', 'Bir halı tüccarının eviydim. Şehir beni satın alıp en değerli konuğuna armağan etti.'],
    ['ege-universitesi-gozlemevi', 'Gündüz sakinim, gece işim başlar. Kubbelerim yaklaşık 800 metre yüksekte.'],
    ['hisar-camii', 'Adımı önünde durduğum bir liman kalesinden aldım. Merkezdeki tarihi benzerlerimin en büyüğü sayılırım.'],
    ['karsiyaka-carsisi', 'İskeleden çıkınca dört yüz metre yürüyün: araba yok, kuruyemişçi var.'],
    ['folkart', 'Aynı boydayız, yan yana dururuz. Alt katlarımızda beyaz dalgalar dolaşır.'],
    ['smyrna-antik-tiyatrosu', 'Yirmi bin kişilik yerim var ama gösteri için bekleyeceksiniz: hâlâ gün ışığına çıkarılıyorum.'],
    ['havagazi', 'Bir zamanlar sokak lambalarını ben beslerdim. Bacam duruyor, bahçemde artık konser var.'],
    ['kavacik', 'Merkeze 27 kilometre uzağım. Üzümümün kendi tescili, eylülde de festivali var.'],
    ['pasaport', 'Adımı bir devlet dairesinden aldım, işim karşı yakaya yolcu göndermek.'],
    ['izmir-mask-muzesi', 'Bende herkesin ikinci bir yüzü var.'],
    ['su-kemerleri', 'İki katlıyım ama içimde kimse oturmaz. İşim vadinin üstünden şehre su geçirmekti.'],
    ['ahmed-adnan-saygun-sanat-merkezi', 'Eskiden burada troleybüs onarılırdı, şimdi senfoni dinleniyor.'],
    ['zeynel-ergin-gevrek-firini', 'Kara fırınım, iri halkalarım var. Onlara simit derseniz hemen düzeltirler.'],
    ['latife-kosku', 'Yazlık bir evdim; bir annenin son günlerine tanık oldum. Sonra adliye ve dershane de oldum.'],
    ['st-mary-magdalene-anglikan-kilisesi', '1857\'de bir koca, eşinin anısına yaptırdı. Vitraylarım bir İngiliz atölyesinden.'],
    ['kulturpark', 'Yangın yerinden bahçe oldum. Yılda bir kez bütün şehir bana gelir.'],
    ['inciralti-kent-ormani', 'Moloz dökülen bir burundum, yirmi binden fazla ağaçla iyileştim. Komşum bir lagün.'],
    ['basmane-gari', 'Kasaba trenleri benden kalkardı. Eiffel\'in çizdiği söylenir, kaynaklar doğrulamaz.'],
    ['eski-smyrna-tepekule', 'Kentin ilk yerleşimlerinden biriyim. Athena\'nın tapınağı bende, Persler ise kötü bir hatıra.'],
    ['yasar-muzesi', 'Bir zamanlar un fabrikasıydım, şimdi tablo saklıyorum.'],
    ['dogal-yasam', 'Fillerim Asya\'dan, savanım Afrika\'dan, adresim Sasalı\'dan.'],
    ['yali-camii', 'Sekiz köşem, tek kubbem var. Kocaman bir meydanda küçücük kalırım.'],
    ['gursel-aksel-stadyumu', '26 Ocak 2020\'de yeniden doğdum. İlk konuğum Beşiktaş\'tı.'],
    ['hisaronu-sambalicisi', 'İrmik, yoğurt, şeker; üstüne badem. 1942\'den beri bir caminin arkasındayım.'],
    ['cumhuriyet-agaci', 'Dallarım var ama yaprak dökmem. Seksen yıllık bir kutlama için dikildim.'],
    ['ege-tabiat-tarihi-muzesi', 'Kuşlarım uçmaz, kemiklerim ders anlatır. Dört bin kadar parçam var.'],
    ['karsiyaka-iskele', '1884\'ten beri vapur beklerim. Arkamda çarşı, önümde bütün körfez var.'],
    ['umran-baradan-oyuncak-muzesi', 'En yaşlı sakinlerim 1800\'lerden kalma ama hâlâ oyun çağındalar.'],
    ['ege-perla', 'Çatım bir park, üstüne yürüyerek çıkılır. Yanımda boyları farklı iki kule durur.'],
    ['aziz-yuhanna-katedrali', 'Yapımıma Sultan Abdülaziz altın bağışladı, sunağım bir papanın hediyesi.'],
    ['hasanaga', 'Önce bir Levanten ailesinin bahçesiydim. Ödemişli yeni sahibim kapımı herkese açık tuttu.'],
    ['havra-sokagi', 'Dar bir sokağım: balık, peynir, turşu, ne ararsan. Adımı çevremdeki ibadethanelerden aldım.'],
    ['deniz-muzesi', 'Bir denizaltım ve bir firkateynim var ama sefere çıkmam.'],
    ['alsancak-dostlar-firini', '1983\'ten beri kat kat hamurla uğraşırım. Yanına yumurta ve kavun çekirdeğinden sübye iyi gider.'],
    ['saat-kulesi', 'Yirmi beş metre boyum, dört çeşmem var. Benimle fotoğraf çekilmeden dönen az olur.'],
    ['buyuk-park', '1920\'lere kadar mezarlıktım, 1934\'te bahçeye döndüm. Hıdırellez\'de beni bulursunuz.'],
    ['bet-israel-sinagogu', 'II. Abdülhamid\'in fermanıyla yapıldım, 1907\'de açıldım. Aynı yaşta ünlü bir komşum var.'],
    ['fuar-izmir', 'Dört büyük salonum var; bir hafta mermer konuşulur, bir hafta gelinlik.'],
    ['izmir-arkeoloji-muzesi', 'Bronz bir atletim, pişmiş toprak lahitlerim var. Karşı komşum da benim gibi müze.'],
    ['yukarikoy', 'Yaklaşık üç yüz yıl önce Tahtacı Türkmenleri kurdu. 122 yapımın yüzü yenilendi, yokuşum aynı.'],
    ['bornova-buz-sporlari-salonu', 'Ağustosta bile eldiven ister bende geçen kırk beş dakika.'],
    ['salepcioglu-camii', 'Dışım yeşil mermer ve taş, minarem incecik. Üç küçük kubbem girişe bakar.'],
    ['kumrucu-omur', '1962\'den beri kömürün başındayım. Adım kuş gibi, işim ekmek arası.'],
    ['ege-universitesi', '1955\'te iki fakülteyle başladım. Rektörüm "Büyük Ev" denen eski bir köşkte çalışır.'],
    ['kemeralti', 'Ana sokağım düz gitmez, çünkü eski limanın kıyısını izler. Girmesi kolay, eli boş çıkması zor.'],
    ['ege-universitesi-botanik-bahcesi', 'Tropik bitkiyle yüksek dağ bitkisi bende komşudur. Kurutulmuşlarını da dosyalarım.'],
    ['izmir-kadin-muzesi', 'Cumbalı, on üç odalı bir İzmir eviyim. Odalarımda öncülerin hikâyesi anlatılır.'],
    ['serbest-bolge', 'Girişim denetimli ama adım tersini söyler. İçimde çocuklar uzaya hazırlanır.'],
    ['izmir-marina', 'Vapur beklemeyin, bende yatlar durur. Yazın yelken ve kürek de öğretilir.'],
    ['kulturpark-acikhava-tiyatrosu', 'Damım yok, 3.150 koltuğum var. Fuar gecelerinin şarkıları bende kaldı.'],
    ['zubeyde-hanim', 'Gösterişli bir proje istenmedi; bir kaya ve kısa bir yazı yetti. Çevremde çocuklar oynar.'],
    ['arkas-sanat-merkezi', 'Konsolosluk binasıydım, 1922 yangınından sağ çıktım. Şimdi duvarlarımda bir koleksiyon asılı.'],
    ['balcova-terapi-ormani', 'Reçetem yürüyüş, ilacım ağaç. Tepemden bir baraj gölü görünür.'],
    ['mimar-kemalettin-moda-merkezi', '1922 yangınından sonra açılan ilk caddelerdenim. Kumaştan iyi anlarım.'],
    ['goztepe-sahili', 'Bugün yürüdüğünüz yer eskiden denizdi. Tramvay da iskele de yanı başımda.'],
    ['ciceklikoy-kahvalti', 'Hafta sonu erken gelin: gözleme, pişi, menemen ve ağaç gölgesi.']
  ].filter(([id]) => yer[id]);
  const HAK = 6;

  const bugun = () => Math.floor((Date.now() + 108e5) / 864e5) - ILK_GUN; // Türkiye saati (UTC+3), 0 = ilk gün
  const bilmece = (gun) => BILMECELER[((gun % BILMECELER.length) + BILMECELER.length) % BILMECELER.length];

  const BOS = { gun: null, tahmin: [], bitti: false, sonCozum: null, seri: 0, enSeri: 0, oynanan: 0, cozulen: 0, dagilim: [0, 0, 0, 0, 0, 0] };
  let D = Object.assign({}, BOS, depo.oku('izmir-bilmece'));
  if (!Array.isArray(D.tahmin) || !Array.isArray(D.dagilim)) D = Object.assign({}, BOS, { tahmin: [], dagilim: [0, 0, 0, 0, 0, 0] });
  const seriSimdi = () => (D.sonCozum !== null && D.sonCozum >= bugun() - 1 ? D.seri : 0);

  // ---------- Gerçek uzaklık ve yön (enlem, boylam) ----------
  const GERCEK = IZ.COG.gercek, RAD = Math.PI / 180;
  function uzaklik(a, b) { // metre
    const p = GERCEK[a], q = GERCEK[b], x = Math.sin((q[0] - p[0]) * RAD / 2), y = Math.sin((q[1] - p[1]) * RAD / 2);
    return 12742000 * Math.asin(Math.sqrt(x * x + Math.cos(p[0] * RAD) * Math.cos(q[0] * RAD) * y * y));
  }
  function yonAcisi(a, b) { // kuzeyden saat yönünde derece
    const p = GERCEK[a], q = GERCEK[b];
    return (Math.atan2((q[1] - p[1]) * Math.cos(p[0] * RAD), q[0] - p[0]) / RAD + 360) % 360;
  }
  const sekizde = (aci) => Math.round(aci / 45) % 8;
  const YON = ['kuzeyde', 'kuzeydoğuda', 'doğuda', 'güneydoğuda', 'güneyde', 'güneybatıda', 'batıda', 'kuzeybatıda'];
  const YON_OK = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
  const mesafe = (m) => (m < 975 ? Math.max(50, Math.round(m / 50) * 50) + ' m' : (m / 1000).toFixed(m < 9950 ? 1 : 0).replace('.', ',') + ' km');
  const kademe = (m) => (m <= 1000 ? 'yakin' : m <= 4000 ? 'orta' : 'uzak');

  // ---------- İpuçları ----------
  const sade = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/̇/g, '').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/[öô]/g, 'o').replace(/ü/g, 'u').replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u').replace(/\s+/g, ' ');
  function eleVerir(v, yazi) { // ipucu, yerin adındaki bir sözcüğü içeriyor mu
    const s = sade(yazi);
    return sade(v.ad).split(/[^a-z0-9]+/).some((k) => k.length > 3 && s.includes(k.slice(0, 5)));
  }
  const TASIT = { metro: 'metro', tren: 'İZBAN', tramvay: 'tramvay', vapur: 'vapur' };
  function ipuclari(v) {
    const l = [['Türü', IZ.KATEGORILER[v.kategori].ad]];
    l.push(v.yil ? ['Zamanı', v.yil] : ['İlgi alanı', v.ilgi.map((i) => IZ.ILGILER[i].ad).join(', ') || 'Şehir']);
    l.push(['İlçesi', v.ilce]);
    const durak = ((IZ.COG.ulasim || {})[v.id] || []).find(([, ad]) => !eleVerir(v, ad));
    if (v.semt && !eleVerir(v, v.semt)) l.push(['Semti', v.semt]);
    else if (durak) l.push(['Yakın durak', durak[1] + ' (' + TASIT[durak[0]] + ')']);
    else l.push(['Kartından', v.aciklama.split('. ').find((c) => !eleVerir(v, c)) || 'Haritada ' + v.ilce + ' tarafında']);
    const adlar = v.ad.replace(/\s*\([^)]*\)/g, '').split(' ');
    l.push(['Adı', adlar.map((k) => k[0] + '·'.repeat(Math.max(0, k.length - 1))).join('  '), adlar.map((k) => k[0] + ' ile başlayan ' + k.length + ' karakterlik sözcük').join(', ')]);
    return l;
  }

  // ---------- Rotalar ----------
  // Notlar yerlerin haritadaki kaynaklı açıklamalarından kısaltıldı. Durak: [yer, neden, önerilen süre, sonrakine nasıl gidilir]; son ikisi isteğe bağlı.
  // Restorasyondaki ya da halka kapalı yerler rotaya konmaz: Latife Hanım Köşkü,
  // Smyrna Antik Tiyatrosu ve Temmuz 2026'da bakıma alınan teleferik. Açıldıkları doğrulanınca eklenebilir.
  // gunler: { durak sırası: başlık }. ara: aramada rotayı bulduran öteki sözler
  const ROTALAR = [
    {
      id: 'gemiden', sure: 'yaklaşık 4-5 saat', ad: 'Gemiden inene İzmir', cizim: 'kaptan', gezi: true, anlat: 'Alsancak Limanı\'ndan çıkıp meydan, çarşı ve Kordon\'u görüp gemiye dönmek isteyene.', ara: 'gemi kruvaziyer liman cruise ship port shore excursion short kısa yarım gün',
      son: 'Meydanı, çarşıyı ve Kordon\'u gördünüz; gemi sizi bekliyor.',
      duraklar: [
        ['alsancak-gari', 'Limandan çıkınca ilk büyük durak tarihi gar. Önce dönüş saatinizi belirleyin; gemiye binişten önce en az bir saat pay bırakın.', '15 dk', 'Garın önünden Konak tramvayıyla Konak İskele durağına.'],
        ['saat-kulesi', 'Kentin buluşma noktası: 1901\'den beri çalışan kule ve güvercinli meydan.', '20 dk', 'Yürüyerek. Çarşının girişi meydanın kara tarafında.'],
        ['kemeralti', 'Yaşayan bir çarşı. Anafartalar Caddesi\'ni izlerseniz kaybolmazsınız. Pazar günleri dükkânların çoğu kapalıdır.', '1 saat', 'Çarşının içinden yürüyerek, birkaç dakika.'],
        ['kizlaragasi', '1744\'ten kalma hanın avlusunda bir Türk kahvesi. Geri dönüş saatine burada yeniden bakın.', '45 dk', 'Konak İskele durağından tramvayla ya da deniz kıyısından yürüyerek, yaklaşık yarım saat.'],
        ['birinci-kordon', 'Deniz, çimler ve kafeler. Vakit azaldıysa bu durağı kısaltın; liman yönü körfezi solunuza alınca tam karşınızda.', '45 dk', 'Kordon\'un sonundan limana doğru yürüyerek, yaklaşık yirmi dakika.'],
        ['alsancak-gari', 'Gara vardınız, liman kapısı yakınınızda. Vakit kaldıysa Kıbrıs Şehitleri Caddesi birkaç dakika uzakta.']
      ]
    },
    {
      id: 'carsi', sure: 'yaklaşık 2-3 saat', ad: 'Çarşının içinden', cizim: 'esnaf', gezi: true, anlat: 'Kemeraltı\'nda han avluları, camiler, Havra Sokağı ve şambali: hep yürüyerek.', ara: 'kemeraltı çarşı han hanlar bazaar market inns yürüyüş walking',
      son: 'Çarşının bir ucundan girip öbüründen çıktınız. Bir dahaki sefere kaybolmayı deneyin; en güzel hanlar öyle bulunur.',
      duraklar: [
        ['saat-kulesi', 'Çarşı pazar günü büyük ölçüde kapalıdır; hafta içi ya da cumartesi gelin. Kuleyi arkanıza alın, giriş kara tarafında.', '10 dk', 'Çarşının güney kenarından yürüyerek, birkaç dakika.'],
        ['salepcioglu-camii', '1897-1905 arasında yapıldı. Dış cephesindeki yeşil mermere yakından bakın.', '15 dk', 'Anafartalar Caddesi\'ne çıkıp yürüyerek.'],
        ['kemeralti', 'Ana caddenin kıvrımı, dolan eski iç limanın kıyısını izler: bir zamanlar gemilerin yanaştığı kenarda yürüyorsunuz.', '30 dk', 'Çarşının içinden yürüyerek, birkaç dakika.'],
        ['aysa-bosnak-borekcisi', 'Abacıoğlu Hanı\'nın avlusu. Boşnak böreği için ya da yalnız avluyu görmek için girin; öğlen kalabalıktır.', '30 dk', 'Çarşının içinden yürüyerek, birkaç dakika.'],
        ['havra-sokagi', 'Tarihi sinagogların çevrelediği yiyecek sokağı: balık, peynir, turşu, meyve.', '20 dk', 'Çarşının içinden yürüyerek, birkaç dakika.'],
        ['kestanepazari-camii', '17. yüzyıldan, büyük merkezi kubbeli bir cami. Mihrabının Selçuk\'taki İsa Bey Camii\'nden getirildiği aktarılır.', '10 dk', 'Çarşının içinden yürüyerek, birkaç dakika.'],
        ['hisar-camii', 'Kent merkezindeki tarihi camilerin en büyüğü sayılır. Namaz vakitlerinde içeriyi gezmeyi sonraya bırakın.', '15 dk', 'Caminin arka tarafına, 901. Sokak\'a yürüyerek.'],
        ['hisaronu-sambalicisi', 'İrmik ve yoğurtla yapılan şambali İzmir\'in kendi tatlısıdır. Kaymaklısını isteyin.', '15 dk', 'Hemen yanı başında.'],
        ['kizlaragasi', '1744\'ten kalma hanın avlusunda bir kahveyle bitirin.', '30 dk']
      ]
    },
    {
      id: 'hafta-sonu', sure: 'iki gün', ad: 'Hafta sonu İzmir', cizim: 'rehber', gezi: true, anlat: 'İlk gün çarşı ve Kordon, ikinci gün tepeler ve vapurla gün batımı.', ara: 'iki gün 2 gün iki günlük weekend two days 2 days haftasonu', gunler: { 0: '1. gün', 5: '2. gün' },
      son: 'İki gün, iki kıyı, bir teleferik, bir vapur. Kalan ilçeler bir sonraki gelişe.',
      duraklar: [
        ['saat-kulesi', 'Güne kentin buluşma noktasında başlayın. Çarşı pazar günü büyük ölçüde kapalıdır; bu yüzden ilk gün cumartesi olsun.', '20-30 dk', 'Yürüyerek. Çarşının girişi meydanın kara tarafında.'],
        ['kemeralti', 'Acele etmeyin; öğle yemeğini de çarşının esnaf lokantalarında yiyebilirsiniz.', '2 saat', 'Çarşının içinden yürüyerek, birkaç dakika.'],
        ['kizlaragasi', 'Hanın avlusu kahve molası için birebir. Hisar Camii hemen yanında.', '45 dk', 'Çarşının içinden Namazgâh yönüne yürüyerek.'],
        ['agora', 'Roma dönemi Smyrna\'sı. Bazilikanın bodrum kemerlerini atlamayın.', '1-1,5 saat', 'Konak\'a inip Konak tramvayıyla Alsancak yönüne.'],
        ['birinci-kordon', 'İlk günü Kordon\'da, güneşi körfeze indirerek bitirin.', 'Gün batımına kadar', 'İkinci sabah Konak tramvayıyla Karataş durağına.'],
        ['asansor', 'Sokaktan kabine binip tepeden körfeze bakın. Dario Moreno Sokağı girişte.', '45 dk', 'Konak tramvayıyla Fahrettin Altay\'a; oradan otobüs ya da taksiyle teleferiğe.'],
        ['teleferik', 'Balçova\'nın tepesinden bütün körfez. Rüzgârlı günde çalışmayabilir, çıkmadan bakın.', '1,5-2 saat', 'Taksi ya da otobüsle İnciraltı\'na.'],
        ['deniz-muzesi', 'Denizaltının ve firkateynin içine giriliyor. Kapanış saatine önceden bakın.', '1-1,5 saat', 'Otobüs ya da taksiyle Üçkuyular İskelesi\'ne, oradan arabalı vapurla Bostanlı\'ya.'],
        ['bostanli', 'Hafta sonunu ahşap basamaklarda, güneş batarken bitirin.', 'Gün batımına kadar']
      ]
    },
    {
      id: 'bir-gun', sure: 'yaklaşık 9-10 saat', ad: 'Bir günde İzmir', cizim: 'rehber', gezi: true, anlat: 'Meydandan çarşıya, Kordon\'dan vapurla karşı kıyıya: tek günde en çok İzmir.',
      son: 'Meydan, çarşı, antik kent, Kordon, vapur ve gün batımı. Bir güne ancak bu kadar İzmir sığar.',
      duraklar: [
        ['saat-kulesi', 'Güne kentin buluşma noktasında başlayın. Metro, tramvay ve vapur buraya çıkar.', '20-30 dk', 'Yürüyerek. Çarşının girişi meydanın kara tarafında.'],
        ['kemeralti', 'Dükkânlar yeni açılırken çarşı daha sakindir. Anafartalar Caddesi eski limanın kıyısını izler.', '1-1,5 saat', 'Çarşının içinden yürüyerek, birkaç dakika.'],
        ['kizlaragasi', '1744\'ten kalma hanın avlusu kahve molası için birebir. Hisar Camii hemen yanında.', '45 dk', 'Çarşının içinden Namazgâh yönüne yürüyerek.'],
        ['agora', 'Çarşıdan çıkıp Roma dönemi Smyrna\'sına girersiniz. Bazilikanın bodrum kemerlerini atlamayın.', '1-1,5 saat', 'Basmane üzerinden yürüyerek, yaklaşık yirmi dakika.'],
        ['kulturpark', 'Kentin ortasında gölgeli bir ara. Ağaçların altında oturup ayaklarınızı dinlendirin.', '45 dk', 'Alsancak yönüne yürüyerek ya da Kültürpark durağından Konak tramvayıyla Hocazade Camii durağına.'],
        ['birinci-kordon', 'Çimler, bisiklet yolu ve körfez. Karşıda bir sonraki durağınız görünür.', '1 saat', 'Alsancak İskelesi\'nden Karşıyaka vapuruyla.'],
        ['karsiyaka-iskele', 'Vapurdan inince çarşı tam karşınızda başlar. Bir şeyler atıştırmanın yeri burası.', '1 saat', 'Karşıyaka tramvayıyla Çarşı durağına; hava güzelse sahilden yürüyerek.'],
        ['bostanli', 'Günü ahşap basamaklarda, güneşi körfeze indirerek bitirin.', 'Gün batımına kadar']
      ]
    },
    {
      id: 'efes', sure: 'yaklaşık 6 saat, tren saatine bağlı', ad: '6 saatte Efes', cizim: 'kasif', gezi: true, anlat: 'Trenle Selçuk\'a, oradan antik kente ve geri: vakti az olana.',
      son: 'İki bin yıl geriye gidip akşama yetiştiniz.',
      duraklar: [
        ['basmane-gari', 'Bilet almadan önce gidiş ve dönüş trenlerine birlikte bakın; Selçuk\'ta en az üç saat kalsın. Uygun tren yoksa araç ya da tur daha güvenlidir.', '30 dk', 'Bölgesel trenle Selçuk\'a, yaklaşık bir buçuk saat. Ören yeri istasyondan yaklaşık 3 kilometre; taksiyle birkaç dakika.'],
        ['efes', 'Üst kapıdan girip aşağı yürürseniz yolun çoğu iniştir: Kuretler Caddesi, Celsus Kütüphanesi, tiyatro. Su ve şapka alın, gölge az.', '2-2,5 saat', 'Alt kapıdan taksi ya da minibüsle Selçuk Garı\'na, oradan trenle Basmane\'ye. Kruvaziyer yolcusuysanız gemiye dönüş için geniş pay bırakın.'],
        ['basmane-gari', 'Vaktiniz kaldıysa Kemeraltı buradan yürüme mesafesindedir.']
      ]
    },
    {
      id: 'cocukla', sure: 'yaklaşık 6-7 saat', ad: 'Çocukla İzmir', cizim: 'marti', gezi: true, anlat: 'Dinozor, deney, kumru, tramvay ve vapur; yürüyüşü az bir gün.',
      son: 'Bir günde iki müze, bir tramvay, bir vapur ve bir asansör. Uyku garantili.',
      duraklar: [
        ['karsiyaka-bilim-muzesi', 'Dokunması serbest 60\'tan fazla deney düzeneği. Okul gruplarına rastlamamak için hafta sonu daha uygun.', '1-1,5 saat', 'Aynı bulvar üzerinde, birkaç dakika yürüyerek.'],
        ['evrensel-cocuk-muzesi', 'Bahçede dinozorlar ve fosil kazı alanı, içeride gökevi var.', '1,5-2 saat', 'Bilim Müzesi durağından Karşıyaka tramvayıyla Yunuslar durağına.'],
        ['kumrucu-omur', '1962\'den beri kömür ızgarasında kumru. Acıkan çocuğun en hızlı çözümü.', '45 dk', 'Yunuslar durağından tramvayla Karşıyaka İskele durağına.'],
        ['karsiyaka-sahili', 'Çimler, oyun alanları ve deniz. Vapurdan önce enerji atma yeri.', '45 dk', 'Karşıyaka İskelesi\'nden Konak vapuruyla. Martılar yol boyunca eşlik eder.'],
        ['saat-kulesi', 'İskelenin yanı başında güvercinli meydan ve 1901\'den beri ayakta duran kule.', '30 dk', 'Konak İskele durağından tramvayla Karataş durağına.'],
        ['asansor', 'Sokaktan bir kabine binip tepeden körfeze bakmak günün finali.', '45 dk']
      ]
    },
    {
      id: 'yagmurlu', sure: 'yaklaşık 7 saat', ad: 'Yağmurlu gün', cizim: 'kapi', gezi: true, anlat: 'Damı olan yerler: müzeler, eski gümrük binası ve han.',
      son: 'Yağmur dinmediyse bir çay daha söyleyin.',
      duraklar: [
        ['izmir-kultur-sanat-fabrikasi', '1884\'ten kalma tütün fabrikasında arkeoloji, etnografya ve resim koleksiyonları. Yarım gün bile dolar.', '2 saat', 'Atatürk Kapalı Spor Salonu durağından Konak tramvayıyla Gazi Bulvarı durağına.'],
        ['apikam', 'Eski itfaiye binasında kentin belleği: fotoğraflar, kartpostallar, gazeteler.', '45 dk', 'Gazi Bulvarı durağından tramvayla Konak İskele durağına, oradan Bahribaba Parkı\'na yürüyerek.'],
        ['izmir-arkeoloji-muzesi', 'Bronz atlet, Klazomenai lahitleri ve Belevi kabartmaları.', '1 saat', 'Yolun karşısı.'],
        ['izmir-etnografya-muzesi', 'Eski eczane, gelin odası, nazar boncuğu ocağı: 19. yüzyıl İzmir\'i oda oda.', '45 dk', 'Meydandan geçip kıyıdan yürüyerek, yaklaşık on beş dakika.'],
        ['konak-pier', 'Eski gümrük binasında sinema, mağaza ve körfeze bakan pencereler.', '1 saat', 'Yürüyerek. Hanın girişi çarşının deniz tarafında.'],
        ['kizlaragasi', 'Kemerli koridorlarda el işi dükkânları. Yağmurun sesini kahveyle dinleyin.', '45 dk']
      ]
    },
    {
      id: 'ilk-kez', sure: 'bir tam gün', ad: 'İlk kez İzmir', cizim: 'palmiye', anlat: 'Şehre yeni gelenin de, misafir gezdirenin de ilk günü.',
      son: 'Şehrin ana hatlarını artık biliyorsunuz. Gerisi yürürken gelir.',
      duraklar: [
        ['asansor', 'Güne yukarıdan başlayın. 1907\'de yapılan kule, aşağıdaki caddeyi 50 metre yukarıdaki semte bağlar; terası körfeze bakar.'],
        ['saat-kulesi', '25 metrelik kule 1 Eylül 1901\'de açıldı. Çevresindeki dört çeşmeyle hâlâ kentin buluşma noktası.'],
        ['kemeralti', 'Ana caddesinin kıvrımı eski iç limanın kıyısını izler. Kaybolursanız denizin nerede olduğunu düşünün.'],
        ['kizlaragasi', '1744\'te yapılan hanın avlusunda Türk kahvesi molası. Eskiden alt kat ticaret, üst kat konaklama içindi.'],
        ['agora', 'Antik Smyrna\'nın pazar yeri. MS 178 depreminden sonra Marcus Aurelius\'un desteğiyle yeniden yapıldı.'],
        ['birinci-kordon', 'Akşamüstü çimlere oturun ve körfeze bakın. Buradaki en yaygın etkinlik tam olarak bu.'],
        ['karsiyaka-iskele', 'Günü vapurla kapatın. İlk iskele 1884\'te yapıldı; tam karşısında çarşı başlar.']
      ]
    },
    {
      id: 'lezzet', sure: 'yaklaşık 4-5 saat', ad: 'Lezzet turu', cizim: 'gevrek', gezi: true, anlat: 'Boyozdan şambaliye: sabah fırından başlayıp şerbetle biten bir yürüyüş.',
      son: 'Kahvaltı, börek, kahve ve tatlı tamam. Şimdi biraz yürümek iyi gelir.',
      duraklar: [
        ['zeynel-ergin-gevrek-firini', 'Kentin en eski gevrek fırını olarak anılır. Halkalar kara fırından iri ve bol susamlı çıkar; adı simit değil, gevrek.', '20 dk', 'Kıbrıs Şehitleri Caddesi\'ne doğru birkaç dakika yürüyerek.'],
        ['alsancak-dostlar-firini', 'Sefarad kökenli boyozun bilinen adreslerinden, 1983\'ten beri. Yanına haşlanmış yumurta ve sübye.', '30 dk', 'Cadde boyunca liman yönüne yürüyerek.'],
        ['celebi-bomba', 'Akışkan çikolatalı bombanın ortaya çıktığı yer olarak bilinir. Anlatılana göre bir dostun ziyareti için doğaçlama yapılmış.', '15 dk', 'Kıbrıs Şehitleri Caddesi boyunca geri yürüyerek, yaklaşık on dakika.'],
        ['sevinc-pastanesi', '1957\'den beri torpil, pavlova ve sakızlı paskalya çöreği.', '30 dk', 'Hocazade Camii durağından Konak tramvayıyla Gazi Bulvarı durağına, oradan çarşıya yürüyerek.'],
        ['havra-sokagi', 'Balık, peynir, turşu, sebze. Geçmişte İzmir Yahudi cemaatinin koşer gıda merkeziydi.', '30 dk', 'Çarşının içinden yürüyerek, birkaç dakika.'],
        ['aysa-bosnak-borekcisi', 'Abacıoğlu Hanı\'nın avlusunda Boşnak böreği ve mantısı. Öğlen erken davranın.', '45 dk', 'Çarşının içinden yürüyerek, birkaç dakika.'],
        ['kizlaragasi', 'Tatlıdan önce avluda bir Türk kahvesi.', '30 dk', 'Hisar Camii\'nin arkasına, bir iki dakika yürüyerek.'],
        ['hisaronu-sambalicisi', 'İrmik, yoğurt ve şeker; üstünde badem. 1942\'den beri, tercihen kaymaklı.', '15 dk']
      ]
    },
    {
      id: 'levanten', sure: 'bir tam gün', ad: 'Levantenlerin izinde', cizim: 'kosk', anlat: 'Bornova\'dan Buca\'ya, oradan Kordon\'a köşkler ve kiliseler.',
      son: 'Whittall, Rees, Aliotti: bu adları artık sokak aralarında da tanırsınız.',
      duraklar: [
        ['st-mary-magdalene-anglikan-kilisesi', 'Charlton Whittall 1857\'de eşinin anısına yaptırdı. Altı yıl sonra Sultan Abdülaziz de ziyaret etti.'],
        ['ege-universitesi', 'Rektörlük, Whittall ailesinin "Büyük Ev" denen köşkündedir. Kampüste başka Levanten köşkleri de var.'],
        ['rees-kosku', 'Bay Rees demiryolu şirketinde çalışıyordu; hattın Buca\'ya uzatılmasında payı oldu.'],
        ['buca-baptist-kilisesi', '1834\'te küçük bir köy şapeliydi. Arduvaz çatısı Rees ailesinin aracılığıyla Galler\'den geldi.'],
        ['hasanaga', 'Aliotti ailesinin bahçesiydi. Aliotti\'nin burada küçük bir hayvanat bahçesi kurduğu anlatılır.'],
        ['izmir-mask-muzesi', 'Levanten üslubunda restore edilmiş bir ev; bugün içinde dünya maskeleri var.'],
        ['arkas-sanat-merkezi', '1906 tarihli Fransız Konsolosluğu binası 1922 yangınından sağ çıktı. Bugün sergi mekânı.']
      ]
    },
    {
      id: 'efsane', sure: 'bir tam gün', ad: 'Efsaneler ve söylentiler', cizim: 'lir', anlat: 'Kesin olan, olmayan ve güzel anlatılan hikâyeler.',
      son: 'Hangisi doğru, hangisi söylenti? İkisini ayırmayı bilen iyi rehber olur.',
      duraklar: [
        ['kadifekale', 'Efsane: Büyük İskender bir rüya gördü ve şehir bu tepenin eteğine taşındı. Surlar onun ölümünden sonra yapıldı.'],
        ['homeros', 'Yerel inanış: Homeros bu vadideki bir mağarada yaşamış. Bugün yirmi kadar küçük göletiyle bir mesire yeri.'],
        ['balcova-termal', 'Rivayet: Agamemnon\'un Truva\'da yaralanan askerleri bu sıcak sularda iyileşti.'],
        ['saat-kulesi', 'Söylenti: saatin kendisi Alman İmparatoru II. Wilhelm\'in hediyesi.'],
        ['konak-pier', 'Tasarımı Gustave Eiffel\'e atfedilir ama belgelerle kesinleşmiş değil.'],
        ['basmane-gari', 'Burayı da Eiffel\'in tasarladığı söylenir. Kaynaklar doğrulamıyor.'],
        ['guntekin', 'Çalıkuşu\'nun bu evde yazıldığı kabul edilir; bazı kaynaklar ise "Dudaktan Kalbe" der. Mahallenin adı kararını vermiş: Çalıkuşu.']
      ]
    },
    {
      id: 'cumhuriyet', sure: 'yarım gün', ad: 'Cumhuriyet\'in izinde', cizim: 'bayrak', anlat: 'Kordon\'daki meydanlardan Karşıyaka\'ya.',
      son: 'Meydan, park, sahne ve bir annenin mezarı: yeni bir şehrin hikâyesi bu duraklardan geçiyor.',
      duraklar: [
        ['ataturk-aniti', 'Pietro Canonica\'nın bronz heykeli 1932\'de açıldı. Atatürk\'ün eli denizi, "ilk hedef"i gösterir.'],
        ['ataturk-muzesi', 'Belediye 1926\'da satın alıp Atatürk\'e armağan etti. Atatürk\'ün İzmir\'e gelişinin 19. yılında, 1941\'de müze oldu.'],
        ['cumhuriyet-agaci', 'Cumhuriyet\'in 80. yılı için dikildi. 9 Eylül ve 29 Ekim\'de meydan dolup taşar.'],
        ['kulturpark', '1922 yangınında yanan alan 1 Eylül 1936\'da fuarla birlikte park olarak açıldı.'],
        ['elhamra', '1926\'da tamamlandı. İzmir suikast davasının ilk duruşmaları ve kentin ilk sesli film gösterimi bu salonda yapıldı.'],
        ['zubeyde-hanim', 'Atatürk gösterişli projeyi istemedi. Anıt, yaklaşık 10 tonluk bir kaya ve kısa bir yazıttan oluşur.']
      ]
    },
    {
      id: 'ibadet', sure: 'yarım gün', ad: 'Kubbeler ve çanlar', cizim: 'kubbe', anlat: 'Camiler, sinagoglar ve kiliseler; çoğu birbirine yürüme mesafesinde.',
      son: 'Birkaç yüzyıl, üç din ve kısa yürüyüşler. Ziyaretlerde ibadet saatlerini gözetmeyi unutmayın.',
      duraklar: [
        ['salepcioglu-camii', '1905\'te tamamlandı. Yeşil mermer ve taş cephesiyle ötekilerden hemen ayrılır.'],
        ['kestanepazari-camii', 'Mihrabının Selçuk\'taki İsa Bey Camii\'nden getirildiği aktarılır. Alt katında dükkânlar var.'],
        ['hisar-camii', 'Merkezdeki tarihi camilerin en büyüğü sayılır. İtalyan etkisi taşıyan üçlü mihrabı az rastlanır türden.'],
        ['etz-hayim-sinagogu', 'İzmir\'in ilk sinagogu olduğu kabul edilir. Ortasında dört sütunlu bir teva bulunur.'],
        ['aziz-vukolos-kilisesi', '1887\'de açıldı, 1922 yangınından zarar görmeden kurtuldu. Kentin ilk arkeoloji müzesi de buradaydı.'],
        ['polikarp', '1625 tarihli kilisenin fresklerini Saat Kulesi\'nin mimarı Raymond Charles Péré yaptı.'],
        ['aziz-yuhanna-katedrali', 'Sultan Abdülaziz\'in inşaat için altın bağışladığı kaydedilir. 1874\'te açıldı.'],
        ['bet-israel-sinagogu', '1907\'de, komşusu Asansör ile aynı yılda açıldı. Kentin en büyük sinagogu olarak bilinir.']
      ]
    },
    {
      id: 'antik', sure: 'bir tam gün', ad: '8.500 yıl yürüyüşü', cizim: 'sutun', anlat: 'Neolitik köyden Roma su kemerlerine, zaman sırasıyla.',
      son: 'Aynı şehir birkaç kez yer değiştirdi, adını hep yanında taşıdı.',
      duraklar: [
        ['yesilova', 'İzmir\'in bilinen en eski yerleşimi. Yaklaşık 8.500 yıl önce kuruldu, ancak 2003\'te bulundu.'],
        ['eski-smyrna-tepekule', 'İlk kent. En parlak dönemi MÖ 7. yüzyıldı; MÖ 545\'te Persler yıktı.'],
        ['kadifekale', 'Şehir bu tepeye ve eteğine taşındı. İlk surlar Antigonos ve Lysimakhos döneminden.'],
        ['agora', '165 metrelik bazilikası, bilinen en büyük Roma bazilikaları arasında gösterilir.'],
        ['su-kemerleri', 'Vadinin iki yanını birleştirip Smyrna\'ya su taşıdı. Roma ya da Bizans dönemine tarihlenir.'],
        ['izmir-arkeoloji-muzesi', 'Kazılardan çıkanlar burada: bronz atlet, Klazomenai lahitleri, Tunç Çağı\'ndan Bizans\'a.']
      ]
    },
    {
      id: 'gunbatimi', sure: 'her durak için ayrı bir akşam', ad: 'Gün batımının peşinde', cizim: 'gunbatimi', anlat: 'Körfezin çevresinde, güneşe karşı oturulacak yerler.',
      son: 'Aynı güneş, altı ayrı manzara. Gün modunu "Gün batımı" yapıp yeniden dolaşmayı deneyin.',
      duraklar: [
        ['kus-cenneti', 'Gediz Deltası\'nda flamingolar. En zengin gözlem mevsimleri ilkbahar ve sonbahar.'],
        ['bostanli', 'Basamaklı ahşap teras 2016\'da açıldı. En kalabalık saatini adı söylüyor.'],
        ['birinci-kordon', 'Çimler, bisiklet yolu ve körfez. Akşamüstü en canlı zamanı.'],
        ['asansor', 'Dario Moreno Sokağı\'ndan girip terasa çıkın; burada en çok tercih edilen saat gün batımı.'],
        ['goztepe-sahili', '1980\'lerin dolgusuyla oluşan kıyıda ahşap iskeleler ve oturma alanları.'],
        ['sahilevleri', 'Körfezin batı ucu. Olta, bisiklet ve uzun bir gün sonu.']
      ]
    }
  ];
  // Durak notu yazılmamış hazır rotalar (js/yeniyerler.js, IZ.ROTALAR) aynı listeye katılır; not, yer açıklamasının ilk cümleleridir.
  function ilkCumleler(id) {
    const metin = IZ.cevir ? IZ.cevir(yer[id].aciklama) : yer[id].aciklama;
    let s = '';
    for (const c of metin.split(' ')) {
      s += (s ? ' ' : '') + c;
      if (s.length > 60 && /([^\d\s]{3}|\d{4})[.!?]$/.test(s)) break; // "6. yüzyıl" ve "II. Bayezid" cümle sonu sayılmaz
    }
    return s;
  }
  const HAZIR = {
    daragac: { sure: 'yarım gün', cizim: 'gezgin', son: 'İzmir\'in sanayi tarihini baştan sona yürüdünüz.' },
    'kara-tren': { sure: 'bir tam gün, araçla', cizim: 'vatman', son: 'Hat burada bitmiyor, Aydın\'a doğru sürüyor.' },
    yarimada: { sure: 'iki ya da üç gün', cizim: 'kaptan', son: 'Yarımadayı bir uçtan öbür uca geçtiniz.' }
  };
  (IZ.ROTALAR || []).forEach((r) => {
    if (HAZIR[r.id]) ROTALAR.push(Object.assign({ id: r.id, ad: r.ad, anlat: r.anlat, duraklar: r.yerler.filter((id) => yer[id]).map((id) => [id, ilkCumleler(id)]) }, HAZIR[r.id]));
  });
  ROTALAR.forEach((r) => {
    r.duraklar = r.duraklar.filter(([id]) => yer[id]);
    r.yol = r.duraklar.reduce((t, [id], i) => t + (i ? uzaklik(r.duraklar[i - 1][0], id) : 0), 0);
  });
  // Google Haritalar yön bağlantısı (anahtarsız): yer adı + ilçe + İzmir. Ara durak verilince bütün rota tek bağlantı olur.
  const HARITA_ADI = { 'karsiyaka-iskele': 'Karşıyaka Vapur İskelesi', kulturpark: 'Kültürpark' };
  const haritaAdi = (id) => KONUM[id] || (HARITA_ADI[id] || yer[id].ad.replace(/\s*\([^)]*\)/g, '')) + ', ' + yer[id].ilce + ', İzmir';
  const KONUM = { 'birinci-kordon': '38.4356,27.1394' }; // adıyla aranınca bir lokanta açılıyor
  function yolTarifi(idler) {
    const p = { api: 1, destination: haritaAdi(idler[idler.length - 1]) };
    if (idler.length > 1) { p.origin = haritaAdi(idler[0]); if (idler.length > 2) p.waypoints = idler.slice(1, -1).map(haritaAdi).join('|'); }
    return 'https://www.google.com/maps/dir/?' + Object.keys(p).map((k) => k + '=' + encodeURIComponent(p[k])).join('&');
  }
  // Rota kaydı: { kimlik: { d: kaldığı durak, b: bitirme zamanı } }
  const RK = depo.oku('izmir-rotalar') || {};

  DF.rozetEkle([
    { id: 'bilmece-ilk', grup: 'Günün bilmecesi', sekil: 'muhur', cizim: 'anahtar', ad: 'İlk anahtar', kosul: 'Bir bilmece çöz', durum: () => [D.cozulen, 1] },
    { id: 'bilmece-tek', grup: 'Günün bilmecesi', sekil: 'muhur', cizim: 'isabet', ad: 'On ikiden', kosul: 'İlk tahminde bil', durum: () => [D.dagilim[0], 1] },
    { id: 'bilmece-7', grup: 'Günün bilmecesi', sekil: 'muhur', cizim: 'yedi', ad: 'Yedi gün', kosul: '7 günlük seri', durum: () => [D.enSeri, 7] },
    { id: 'bilmece-30', grup: 'Günün bilmecesi', sekil: 'muhur', cizim: 'otuz', ad: 'Otuz bilmece', kosul: 'Toplam 30 çözüm', durum: () => [D.cozulen, 30] }
  ].concat(ROTALAR.map((r) => ({ id: 'rota-' + r.id, grup: 'Rotalar', sekil: 'yildiz', cizim: r.cizim, ad: r.ad, kosul: 'Rotayı bitir', durum: () => [RK[r.id] && RK[r.id].b ? 1 : 0, 1] }))));
  DF.rozetBak(true);

  // ---------- Panel ----------
  const panel = document.getElementById('gunluk');
  const canli = document.createElement('p'); // ekran okuyucuya sonuç bildirimi
  canli.className = 'gizliYazi';
  canli.setAttribute('role', 'status');
  panel.after(canli);

  function el(etiket, sinif, yazi) {
    const e = document.createElement(etiket);
    if (sinif) e.className = sinif;
    if (yazi !== undefined) e.textContent = yazi;
    if (etiket === 'button') e.type = 'button';
    return e;
  }
  function dugme(yazi, is, sinif, simge) {
    const b = el('button', sinif || '', yazi);
    if (simge) b.prepend(IZ.ikon(simge));
    b.addEventListener('click', is);
    return b;
  }
  function yolDugmesi(yazi, idler, sinif) {
    const a = el('a', sinif, yazi);
    a.href = yolTarifi(idler);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.prepend(IZ.ikon('dis'));
    a.append(el('span', 'gizliYazi', ' (Google Haritalar, yeni sekmede açılır)'));
    return a;
  }
  let gorunum = null, acan = null;
  const kucuk = document.getElementById('kucukHaritaCizim');
  let katman = null; // küçük haritadaki rota çizgisi ya da tahmin noktaları
  function haritayaCiz(idler, cizgi, etkin) {
    if (katman) katman.remove();
    katman = null;
    if (!idler || !idler.length) return;
    katman = document.createElementNS(NS, 'g');
    katman.setAttribute('class', 'gKatman');
    const nokta = idler.map((id) => [yer[id].konum[0], -yer[id].konum[1]]);
    if (cizgi) {
      const c = document.createElementNS(NS, 'polyline');
      c.setAttribute('points', nokta.map((n) => n.join(',')).join(' '));
      katman.appendChild(c);
    }
    nokta.forEach((n, i) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', n[0]);
      c.setAttribute('cy', n[1]);
      c.setAttribute('r', i === etkin ? 8 : 5.5);
      if (i === etkin) c.setAttribute('class', 'etkin');
      katman.appendChild(c);
    });
    kucuk.insertBefore(katman, kucuk.querySelector('.bakis'));
  }
  function ust(baslik, yan) {
    panel.innerHTML = '';
    const u = panel.appendChild(el('div', 'oyunUst')), b = u.appendChild(el('b', '', baslik));
    b.id = 'gunlukBaslik';
    b.tabIndex = -1;
    panel.setAttribute('aria-labelledby', 'gunlukBaslik');
    u.appendChild(el('span', '', yan || ''));
    const k = u.appendChild(dugme('×', kapat));
    k.setAttribute('aria-label', 'Kapat');
    return b;
  }
  function ac(ad) {
    if (S.oyunAktif) return false;
    const odak = document.activeElement, kesfet = document.getElementById('kesfet');
    if (!gorunum) acan = kesfet && kesfet.contains(odak) ? document.getElementById('kesfetDugme') : odak;
    if (IZ.kesfet) IZ.kesfet.kapa();
    S.turDurdur();
    if (IZ.oyun) IZ.oyun.bitir();
    DF.kapa();
    // Süzgeç açıksa kaldırılır: aranan yer haritada görünmeli
    const tumu = document.querySelector('#cipler .cip:not([data-ilgi])');
    if (tumu && !tumu.classList.contains('acik')) tumu.click();
    gorunum = ad;
    S.tiklamaYakala = ad === 'bilmece' ? haritadan : null;
    govde.classList.add('gunluk');
    govde.classList.toggle('bilmece', ad === 'bilmece');
    govde.classList.remove('gKart');
    panel.classList.remove('dar');
    panel.dataset.gorunum = ad;
    panel.hidden = false;
    return true;
  }
  function kapat() {
    if (!gorunum) return;
    gorunum = null;
    if (S.tiklamaYakala === haritadan) S.tiklamaYakala = null;
    govde.classList.remove('gunluk', 'bilmece', 'gKart');
    panel.hidden = true;
    haritayaCiz(null);
    if (/^#(bilmece$|rota-|liste=)/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (acan && acan.isConnected && acan.offsetParent) acan.focus({ preventScroll: true });
    acan = null;
  }
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) kapat(); });
  // Oyun ya da defter açılınca bu panel çekilir; oyun bitince yeni rekorların rozetine bakılır
  let oyunda = false;
  new MutationObserver(() => {
    const simdi = /(^|\s)(oyun|ucus|taksi)(\s|$)/.test(govde.className);
    if (simdi && gorunum) kapat();
    if (oyunda && !simdi) DF.rozetBak();
    oyunda = simdi;
  }).observe(govde, { attributes: true, attributeFilter: ['class'] });
  const ORTA = ['oyun', 'defter', 'kesfet'].filter((id) => document.getElementById(id));
  const gozcu = new MutationObserver(() => { if (gorunum && ORTA.some((id) => !document.getElementById(id).hidden)) kapat(); });
  ORTA.forEach((id) => gozcu.observe(document.getElementById(id), { attributes: true, attributeFilter: ['hidden'] }));

  function git(id) {
    const v = yer[id], h = S.controls.target, u = Math.hypot(v.konum[0] - h.x, -v.konum[1] - h.z);
    S.sec(id, azHareket.matches ? { sure: 0.01 } : { sure: Math.min(3.4, 1.4 + u / 70), yay: Math.min(55, u * 0.3) });
  }

  // Bülten daveti panelin sonunda durur ki sonucun ya da haritanın üstünü örtmesin
  function davetEt() {
    if (IZ.bulten && IZ.bulten.davet) IZ.bulten.davet('gunluk', panel.appendChild(el('div', 'gDavet')));
  }

  // ---------- Bilmece ekranı ----------
  let aday = null, adayKutu = null;
  function gunuAc() {
    const gun = bugun();
    const kayitli = depo.oku('izmir-bilmece');
    if (kayitli && Array.isArray(kayitli.tahmin) && Array.isArray(kayitli.dagilim)) D = Object.assign({}, BOS, kayitli); // başka sekmede oynanmış olabilir
    if (D.gun !== gun) { D.gun = gun; D.tahmin = []; D.bitti = false; }
    D.tahmin = D.tahmin.filter((id) => yer[id]);
  }
  function bilmeceAc() {
    gunuAc();
    if (D.bitti) { if (ac('sonuc')) { sonucCiz(); document.getElementById('gunlukBaslik').focus(); } return; }
    if (!ac('bilmece')) return;
    S.kartiKapat();
    history.replaceState(null, '', '#bilmece');
    bilmeceCiz();
    document.getElementById('gunlukBaslik').focus();
  }
  function tahminSatiri(id, hedef) {
    const li = el('li'), m = uzaklik(id, hedef), a = yonAcisi(id, hedef), dogru = id === hedef;
    li.className = dogru ? 'dogru' : kademe(m);
    li.appendChild(el('b', '', yer[id].ad));
    if (dogru) li.append(el('span', '', 'Doğru'), IZ.ikon('onay'));
    else {
      li.appendChild(el('span', '', mesafe(m) + ' ' + YON[sekizde(a)]));
      const ok = IZ.ikon('kuzey');
      ok.style.transform = 'rotate(' + Math.round(a) + 'deg)';
      li.appendChild(ok);
    }
    return li;
  }
  function tahminListesi(hedef) {
    const ol = el('ol', 'gTahmin');
    ol.setAttribute('aria-label', 'Tahminleriniz');
    D.tahmin.forEach((id) => ol.appendChild(tahminSatiri(id, hedef)));
    return ol;
  }
  function bilmeceCiz() {
    const [hedef, soru] = bilmece(D.gun), v = yer[hedef];
    aday = null;
    ust('Günün bilmecesi', D.tahmin.length ? D.tahmin.length + '/' + HAK + ' tahmin' : HAK + ' tahmin');
    panel.appendChild(el('p', 'gSoru', soru));
    if (D.tahmin.length) {
      const dl = panel.appendChild(el('dl', 'gIpucu'));
      ipuclari(v).slice(0, D.tahmin.length).forEach(([ad, yazi, okunus], i, l) => {
        const sat = dl.appendChild(el('div', i === l.length - 1 ? 'yeni' : ''));
        sat.appendChild(el('dt', '', ad));
        const dd = sat.appendChild(el('dd', ad === 'Adı' ? 'harf' : '', yazi));
        if (okunus) { dd.setAttribute('aria-label', okunus); dd.setAttribute('role', 'text'); }
      });
      panel.appendChild(tahminListesi(hedef));
    } else panel.appendChild(el('p', 'defterNot gYardim', 'Haritadaki yerlerden birini anlatıyor. Adını yazın ya da haritada bir yapıya tıklayın. Her yanlış tahminde gerçek uzaklık, yön ve yeni bir ipucu açılır.'));
    aramaCiz();
    haritayaCiz(D.tahmin, false);
  }
  function aramaCiz() {
    const kutu = panel.appendChild(el('div', 'gAra'));
    const g = kutu.appendChild(el('input'));
    kutu.prepend(IZ.ikon('ara'));
    Object.entries({ id: 'gunlukAra', type: 'text', placeholder: 'Tahmininizi yazın…', 'aria-label': 'Tahmin edilecek yeri ara', autocomplete: 'off', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'gunlukOneri', 'aria-autocomplete': 'list', enterkeyhint: 'search' }).forEach(([k, d]) => g.setAttribute(k, d));
    const oneri = panel.appendChild(el('ul', 'gOneri'));
    oneri.id = 'gunlukOneri';
    oneri.setAttribute('role', 'listbox');
    oneri.setAttribute('aria-label', 'Eşleşen yerler');
    oneri.hidden = true;
    adayKutu = panel.appendChild(el('div', 'gAday'));
    adayKutu.hidden = true;
    panel.appendChild(dugme('Haritada seç', () => { panel.classList.add('dar'); }, 'gDaralt', 'genis'));
    panel.appendChild(dugme('Bilmeceye dön', () => { panel.classList.remove('dar'); }, 'gGenislet', 'ok'));
    let sira = -1;
    const secenekler = () => Array.from(oneri.children).filter((o) => o.dataset.id);
    function oneriKapat() { oneri.hidden = true; sira = -1; g.setAttribute('aria-expanded', 'false'); g.removeAttribute('aria-activedescendant'); }
    function isaretle(i) {
      const l = secenekler();
      if (!l.length) return;
      sira = (i + l.length) % l.length;
      l.forEach((o, k) => o.setAttribute('aria-selected', String(k === sira)));
      g.setAttribute('aria-activedescendant', l[sira].id);
      l[sira].scrollIntoView({ block: 'nearest' });
    }
    function secili(id) { g.value = ''; oneriKapat(); adaySec(yer[id], true); }
    g.addEventListener('input', () => {
      const a = sade(g.value.trim());
      if (!a) { oneriKapat(); return; }
      const adi = (v) => sade(v.ad + ' ' + (v.arama || ''));
      const puan = (v) => { const s = sade(v.ad); return s.startsWith(a) ? 0 : s.includes(' ' + a) ? 1 : 2; };
      const l = Object.values(yer).filter((v) => adi(v).includes(a) && !D.tahmin.includes(v.id)).sort((x, y) => puan(x) - puan(y) || !!x.kucuk - !!y.kucuk).slice(0, 6);
      oneri.innerHTML = '';
      sira = -1;
      g.removeAttribute('aria-activedescendant');
      l.forEach((v, i) => {
        const o = oneri.appendChild(el('li'));
        o.id = 'gOneri' + i;
        o.dataset.id = v.id;
        o.setAttribute('role', 'option');
        o.setAttribute('aria-selected', 'false');
        o.append(v.ad, el('small', '', v.ilce));
        o.addEventListener('mousedown', (e) => e.preventDefault()); // odak kutudan çıkmasın
        o.addEventListener('click', () => secili(v.id));
      });
      if (!l.length) oneri.appendChild(el('li', 'bos', 'Haritada böyle bir yer yok.'));
      oneri.hidden = false;
      g.setAttribute('aria-expanded', 'true');
      if (panel.scrollHeight > panel.clientHeight) oneri.scrollIntoView({ block: 'nearest' });
    });
    g.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { isaretle(sira + (e.key === 'ArrowDown' ? 1 : sira < 0 ? 0 : -1)); e.preventDefault(); }
      else if (e.key === 'Enter') { const l = secenekler(); if (!oneri.hidden && l.length) { secili(l[Math.max(0, sira)].dataset.id); e.preventDefault(); } }
      else if (e.key === 'Escape' && !oneri.hidden) { oneriKapat(); e.preventDefault(); }
    });
    let kapanis = null;
    g.addEventListener('focus', () => { clearTimeout(kapanis); g.select(); });
    g.addEventListener('blur', () => { kapanis = setTimeout(oneriKapat, 150); });
  }
  function haritadan(v) { if (v && gorunum === 'bilmece') adaySec(v, false); }
  // Yanlış dokunuş hak götürmesin: önce aday olur, düğmeyle tahmin edilir
  function adaySec(v, odakla) {
    aday = v;
    adayKutu.innerHTML = '';
    adayKutu.hidden = false;
    const denendi = D.tahmin.includes(v.id);
    const y = adayKutu.appendChild(el('p'));
    y.append(el('small', '', denendi ? 'Bunu denediniz' : 'Seçiminiz'), el('b', '', v.ad), el('small', '', v.ilce));
    canli.textContent = 'Seçilen: ' + v.ad;
    if (denendi) return;
    const b = adayKutu.appendChild(dugme('Tahmin et', tahminEt, 'gAna'));
    adayKutu.scrollIntoView({ block: 'nearest' });
    if (odakla) b.focus({ preventScroll: true });
  }
  function tahminEt() {
    if (!aday || D.bitti || D.tahmin.includes(aday.id)) return;
    const [hedef] = bilmece(D.gun), id = aday.id, dogru = id === hedef;
    D.tahmin.push(id);
    if (!dogru && D.tahmin.length < HAK) {
      depo.yaz('izmir-bilmece', D);
      canli.textContent = yer[id].ad + ' değil. Aradığınız yer ' + mesafe(uzaklik(id, hedef)) + ' ' + YON[sekizde(yonAcisi(id, hedef))] + '. Yeni ipucu: ' + ipuclari(yer[hedef])[D.tahmin.length - 1].slice(0, 2).join(': ');
      panel.classList.remove('dar');
      bilmeceCiz();
      panel.scrollTop = 0;
      // Dokunmatikte klavye kendiliğinden açılmasın
      (window.matchMedia('(pointer: coarse)').matches ? document.getElementById('gunlukBaslik') : document.getElementById('gunlukAra')).focus({ preventScroll: true });
      return;
    }
    D.bitti = true;
    D.oynanan++;
    if (dogru) {
      D.cozulen++;
      D.dagilim[D.tahmin.length - 1]++;
      D.seri = D.sonCozum === D.gun - 1 ? D.seri + 1 : 1;
      D.enSeri = Math.max(D.enSeri, D.seri);
      D.sonCozum = D.gun;
    } else D.seri = 0;
    depo.yaz('izmir-bilmece', D);
    ac('sonuc');
    sonucCiz();
    canli.textContent = (dogru ? 'Doğru: ' : 'Cevap: ') + yer[hedef].ad;
    document.getElementById('gunlukBaslik').focus({ preventScroll: true });
    git(hedef); // kart açılır, yer deftere işlenir
    DF.rozetBak();
  }
  function paylasimMetni() {
    const [hedef] = bilmece(D.gun), cozdu = D.tahmin.includes(hedef), KARE = { yakin: '🟨', orta: '🟧', uzak: '🟥' };
    return 'Günün İzmir Bilmecesi ' + (D.gun + 1) + ' · ' + (cozdu ? D.tahmin.length : 'X') + '/' + HAK + '\n' +
      D.tahmin.map((id) => (id === hedef ? '🟩' : KARE[kademe(uzaklik(id, hedef))] + YON_OK[sekizde(yonAcisi(id, hedef))])).join(' ') + '\nhttps://izmir.cloud/#bilmece';
  }
  async function paylas(e) {
    const b = e.currentTarget, metin = paylasimMetni();
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ text: metin }); return; } catch (h) { if (h && h.name === 'AbortError') return; }
    }
    let oldu = false;
    try { await navigator.clipboard.writeText(metin); oldu = true; } catch (h) {
      const t = panel.appendChild(el('textarea', 'gizliYazi'));
      t.value = metin;
      t.select();
      try { oldu = document.execCommand('copy'); } catch (k) { /* aşağıda bildirilir */ }
      t.remove();
      b.focus();
    }
    b.lastChild.textContent = oldu ? 'Kopyalandı' : 'Kopyalanamadı';
    canli.textContent = oldu ? 'Sonuç panoya kopyalandı' : 'Sonuç kopyalanamadı';
  }
  function sonucCiz() {
    const [hedef] = bilmece(D.gun), v = yer[hedef], cozdu = D.tahmin.includes(hedef), n = D.tahmin.length;
    ust('Günün bilmecesi', cozdu ? n + '/' + HAK : '');
    const s = panel.appendChild(el('div', 'gSonuc'));
    s.appendChild(el('span', '', cozdu ? ['İlk tahminde!', 'İki tahminde bildiniz.', 'Üç tahminde bildiniz.', 'Dört tahminde bildiniz.', 'Beş tahminde bildiniz.', 'Son tahminde bildiniz.'][n - 1] : 'Bugünkü yer burasıydı:'));
    s.appendChild(el('b', '', v.ad));
    s.appendChild(el('small', '', [v.semt, v.ilce].filter((x, i, l) => x && l.indexOf(x) === i).join(', ')));
    panel.appendChild(tahminListesi(hedef));
    const alt = panel.appendChild(el('div', 'oyunAlt'));
    alt.append(dugme('Sonucu paylaş', paylas, 'gAna', 'dis'), dugme('Haritada göster', () => { acan = null; kapat(); git(hedef); }));
    const seri = seriSimdi(), ist = panel.appendChild(el('dl', 'gIst'));
    [[D.oynanan, 'oynanan'], [D.cozulen, 'çözülen'], [seri, 'günlük seri'], [D.enSeri, 'en uzun seri']].forEach(([sayi, ad]) => {
      const d = ist.appendChild(el('div'));
      d.append(el('dd', '', sayi), el('dt', '', ad));
    });
    if (D.cozulen > 1) {
      const enCok = Math.max(...D.dagilim), cub = panel.appendChild(el('ol', 'gDagilim'));
      cub.setAttribute('aria-label', 'Kaçıncı tahminde bildiniz');
      D.dagilim.forEach((k, i) => {
        const li = cub.appendChild(el('li', cozdu && i === n - 1 ? 'bugun' : '')), c = li.appendChild(el('i', '', k));
        c.style.width = 'calc(26px + ' + Math.round(80 * k / enCok) + '%)';
      });
    }
    panel.appendChild(el('p', 'defterNot', 'Yarın yeni bir bilmece var. Bugünlük şehirde dolaşmak isterseniz:'));
    const oner = panel.appendChild(el('div', 'oyunAlt'));
    oner.append(dugme('Keşif rotaları', rotalarAc), dugme('Şaşırt beni', sasirt));
    haritayaCiz([hedef], false, 0);
  }

  // ---------- Rota ekranları ----------
  let rota = null;
  function rotalarAc() {
    if (!ac('rotalar')) return;
    S.kartiKapat();
    rota = null;
    haritayaCiz(null);
    const biten = ROTALAR.filter((r) => RK[r.id] && RK[r.id].b).length;
    const b = ust('Keşif rotaları', biten ? biten + '/' + ROTALAR.length + ' bitti' : ROTALAR.length + ' rota');
    if (LISTEM.length) panel.appendChild(dugme('Listem (' + LISTEM.length + ' yer)', () => listeAc(), 'gListem', 'liste'));
    const ul = panel.appendChild(el('ul', 'gRotalar'));
    ROTALAR.forEach((r) => {
      const k = RK[r.id] || {}, d = ul.appendChild(el('li')).appendChild(dugme('', () => rotaBasla(r)));
      const z = d.appendChild(el('span', 'rozet' + (k.b ? ' kazanildi' : '')));
      z.appendChild(DF.rozetSvg(r.cizim, 'yildiz'));
      const y = d.appendChild(el('span', 'gRotaYazi'));
      y.append(el('b', '', r.ad), el('span', '', r.anlat), el('small', '', r.duraklar.length + ' durak · kuş uçuşu ' + mesafe(r.yol) + (k.d ? ' · ' + (k.d + 1) + '. durakta kaldınız' : k.b ? ' · tamamlandı' : '')), el('small', '', 'Süre: ' + r.sure));
    });
    b.focus();
  }
  function rotaBasla(r) {
    if (!ac('rota')) return;
    rota = r;
    durakGoster(Math.min((RK[r.id] || {}).d || 0, r.duraklar.length - 1));
  }
  // İlk ve son durakta bütün rota, arada kalan duraklar. Google bir bağlantıda en çok 11 yer alır; uzun rota bölünür.
  function kalanYol(r, i) {
    const EN_COK = 11, tum = r.duraklar.map((d) => d[0]), son = i === tum.length - 1, l = son ? tum : tum.slice(i);
    if (l.length <= EN_COK) return yolDugmesi(son || !i ? 'Bütün duraklar' : 'Kalan duraklar', l);
    return son ? yolDugmesi('Son ' + EN_COK + ' durak', l.slice(-EN_COK)) : yolDugmesi('Sonraki ' + (EN_COK - 1) + ' durak', l.slice(0, EN_COK));
  }
  function durakGoster(i) {
    const r = rota, [id, not, sure, gidis] = r.duraklar[i], v = yer[id], son = i === r.duraklar.length - 1;
    if (!r.liste) { RK[r.id] = Object.assign({}, RK[r.id], { d: i }); depo.yaz('izmir-rotalar', RK); }
    govde.classList.remove('gKart');
    const b = ust(r.ad, (i + 1) + '/' + r.duraklar.length);
    const iz = panel.appendChild(el('ol', 'gIz'));
    iz.setAttribute('aria-label', 'Duraklar');
    r.duraklar.forEach(([d], k) => {
      const li = iz.appendChild(el('li', k < i ? 'gecildi' : k === i ? 'etkin' : '')), t = li.appendChild(dugme(String(k + 1), () => durakGoster(k)));
      t.setAttribute('aria-label', (k + 1) + '. durak: ' + yer[d].ad);
      if (k === i) t.setAttribute('aria-current', 'step');
    });
    const gun = r.gunler && r.gunler[Object.keys(r.gunler).map(Number).filter((k) => k <= i).pop()];
    if (gun) panel.appendChild(el('p', 'gGun', gun));
    panel.appendChild(el('h3', 'gDurak', v.ad));
    panel.appendChild(el('p', 'gNot', not));
    if (sure) panel.appendChild(el('p', 'gSure')).append(el('b', '', 'Önerilen süre'), ' ', el('span', '', sure));
    if (!son) {
      const s = panel.appendChild(el('div', 'gSirada'));
      s.append(el('b', '', 'Sıradaki: ' + yer[r.duraklar[i + 1][0]].ad), el('small', '', 'Kuş uçuşu ' + mesafe(uzaklik(id, r.duraklar[i + 1][0]))));
      if (gidis) s.append(el('p', '', gidis));
    }
    const yol = panel.appendChild(el('div', 'gYol'));
    yol.append(yolDugmesi('Yol tarifi', [id]));
    yol.append(kalanYol(r, i));
    if (r.gezi && !i) yol.append(el('p', 'defterNot', 'Açılış saatleri, müzelerin kapalı günleri ve vapur seferleri değişir; yola çıkmadan bakın.'));
    yol.append(...paylasYazdir(r));
    const alt = panel.appendChild(el('div', 'oyunAlt'));
    if (i) alt.appendChild(dugme('Önceki', () => durakGoster(i - 1)));
    alt.appendChild(dugme('Bilgi kartı', () => govde.classList.add('gKart'), 'gKartDugme'));
    alt.appendChild(dugme(son ? (r.liste ? 'Listeye dön' : 'Rotayı bitir') : 'Sonraki durak', () => (son ? (r.liste ? listeAc() : rotaBitir()) : durakGoster(i + 1)), 'gAna'));
    haritayaCiz(r.duraklar.map((d) => d[0]), true, i);
    git(id);
    history.replaceState(null, '', rotaAdresi(r));
    canli.textContent = (i + 1) + '. durak: ' + v.ad;
    b.focus({ preventScroll: true });
  }
  function rotaBitir() {
    const r = rota, ilk = !(RK[r.id] && RK[r.id].b);
    RK[r.id] = { d: 0, b: (RK[r.id] && RK[r.id].b) || Date.now() };
    depo.yaz('izmir-rotalar', RK);
    ac('rotaSonu');
    const b = ust(r.ad, 'Tamamlandı');
    const s = panel.appendChild(el('div', 'gRotaSonu rozet kazanildi'));
    s.append(DF.rozetSvg(r.cizim, 'yildiz'), el('b', '', ilk ? 'Yeni rozetiniz Gezdiklerim\'de' : 'Rotayı yeniden tamamladınız'));
    panel.appendChild(el('p', 'gNot', r.son));
    panel.appendChild(el('p', 'defterNot', r.duraklar.length + ' durak, kuş uçuşu ' + mesafe(r.yol) + '.'));
    const alt = panel.appendChild(el('div', 'oyunAlt')), sirada = ROTALAR.find((x) => !(RK[x.id] && RK[x.id].b));
    alt.appendChild(dugme('Rozetlerim', () => { acan = null; kapat(); S.kartiKapat(); DF.ac('rozetler'); }));
    alt.appendChild(dugme(sirada ? sirada.ad : 'Bütün rotalar', () => (sirada ? rotaBasla(sirada) : rotalarAc()), 'gAna'));
    b.focus({ preventScroll: true });
    DF.rozetBak(true);
    davetEt();
  }
  // ---------- Paylaş, yazdır ----------
  const SITE = 'https://izmir.cloud/', rotaAdresi = (r) => (r.liste ? '#liste=' + r.duraklar.map((d) => d[0]).join(',') : '#rota-' + r.id);
  const paylasDugmesi = (yazi, baslik, metin, adres, sinif) => dugme(yazi, (e) => { const c = IZ.cevir || ((s) => s); IZ.kesfet.baglantiPaylas(e.currentTarget, c(baslik), c(metin), SITE + adres()); }, sinif || 'gBag', 'paylas');
  function paylasYazdir(r) {
    return [paylasDugmesi('Paylaş', r.ad, r.ad, () => rotaAdresi(r)), dugme('Yazdır', () => yazdir(r), 'gBag', 'yazdir')];
  }
  // Tek sayfalık plan: duraklar, süreler, yol notları ve bağlantı
  function yazdir(r) {
    const eski = document.getElementById('cikti'), c = el('article');
    if (eski) eski.remove();
    c.id = 'cikti';
    c.append(el('h1', '', r.ad), el('p', '', r.anlat));
    if (r.sure) { const p = c.appendChild(el('p', 'cSure')); p.append(el('b', '', 'Süre: '), el('span', '', r.sure)); }
    const ol = c.appendChild(el('ol'));
    r.duraklar.forEach(([id, not, sure, gidis], i) => {
      if (r.gunler && r.gunler[i]) ol.append(el('li', 'cGun', r.gunler[i]));
      const li = ol.appendChild(el('li'));
      li.append(el('h2', '', yer[id].ad), el('small', '', [yer[id].semt, yer[id].ilce].filter((x, k, l) => x && l.indexOf(x) === k).join(', ')));
      if (sure) li.append(el('small', 'cDurakSure', sure));
      if (not) li.append(el('p', '', not));
      if (gidis) { const p = li.appendChild(el('p', 'cYol')); p.append(el('b', '', 'Sonra: '), el('span', '', gidis)); }
    });
    c.append(el('p', 'cNot', 'Açılış saatleri, müzelerin kapalı günleri ve vapur seferleri değişir; yola çıkmadan bakın.'), el('p', 'cAdres ceviriYok', SITE.replace('https://', '') + (IZ.cevir ? '?dil=en' : '') + rotaAdresi(r)));
    govde.appendChild(c);
    govde.classList.add('yazdiriliyor');
    window.addEventListener('afterprint', () => { govde.classList.remove('yazdiriliyor'); c.remove(); }, { once: true });
    setTimeout(() => window.print(), 120); // İngilizce görünümde çeviri tamamlansın
  }

  // ---------- Listem: beğenilen yerler, yalnız bu tarayıcıda; bağlantıyla gönderilir ----------
  const EN_COK_LISTE = 30, gecerli = (l) => [...new Set((Array.isArray(l) ? l : []).filter((id) => typeof id === 'string' && yer[id]))].slice(0, EN_COK_LISTE);
  let LISTEM = gecerli(depo.oku('izmir-listem'));
  function listeYaz(l) { LISTEM = gecerli(l); depo.yaz('izmir-listem', LISTEM); document.querySelectorAll('.listeDugme').forEach(listeDugmesiYaz); }
  const listeRotasi = (l) => ({ id: 'listem', liste: true, ad: 'İzmir listem', anlat: 'Görmek istediğim yerler.', duraklar: l.map((id) => [id, ilkCumleler(id)]), yol: 0 });
  // İlk yerden başlayıp her seferinde en yakına
  function yakinaGore(l) {
    const kalan = l.slice(1), s = l.slice(0, 1);
    while (kalan.length) { const son = s[s.length - 1]; kalan.sort((a, b) => uzaklik(son, a) - uzaklik(son, b)); s.push(kalan.shift()); }
    return s;
  }
  // gelen: başkasının bağlantısıyla açılan liste; kaydedilmeden kendi listenize karışmaz
  function listeAc(gelen, odak) {
    if (!ac('liste')) return;
    S.kartiKapat();
    rota = null;
    const l = gelen || LISTEM, b = ust(gelen ? 'Size gönderilen liste' : 'Listem', l.length ? l.length + ' yer' : '');
    haritayaCiz(l.length ? l : null, true, -1);
    if (!l.length) {
      panel.append(el('p', 'gNot', 'Listeniz boş. Haritada beğendiğiniz yerin kartında "Listeme ekle"ye dokunun; burada sıralar, yazdırır, bağlantıyla gönderirsiniz.'), el('p', 'defterNot', 'Üyelik gerekmez; liste yalnız bu tarayıcıda durur.'));
      const alt = panel.appendChild(el('div', 'oyunAlt'));
      alt.append(dugme('Hazır rotalar', rotalarAc), dugme('Şaşırt beni', sasirt, 'gAna'));
      b.focus({ preventScroll: true });
      return;
    }
    // Kendi listenizin başında: plan tek dokunuşla gönderilir; açan kişi üye olmadan aynı yerleri aynı sırayla görür
    if (!gelen) {
      const g = panel.appendChild(el('div', 'gPlanGonder'));
      g.append(dugme('Planı gönder', (e) => {
        const c = IZ.cevir || ((s) => s);
        IZ.kesfet.olay('plan-gonder', { yer: l.length });
        IZ.kesfet.baglantiPaylas(e.currentTarget, c('İzmir planım'), c('İzmir planım') + ': ' + l.map((id) => yer[id].ad).join(', ') + '.', SITE + rotaAdresi(listeRotasi(l)));
      }, 'gAna', 'paylas'), el('small', '', 'Bağlantıyı açan, üye olmadan aynı yerleri aynı sırayla görür.'));
    }
    const ol = panel.appendChild(el('ol', 'gListe'));
    l.forEach((id, i) => {
      const li = ol.appendChild(el('li')), y = li.appendChild(dugme('', () => { git(id); if (gelen) history.replaceState(null, '', rotaAdresi(listeRotasi(l))); }, 'gListeYer'));
      y.append(el('b', '', yer[id].ad), el('small', '', yer[id].ilce));
      if (gelen) return;
      const is = (ad, simge, yeni, sinif) => { const d = li.appendChild(dugme('', () => { listeYaz(yeni()); listeAc(null, [Math.min(i + (sinif === 'yukari' ? -1 : sinif === 'asagi' ? 1 : 0), LISTEM.length - 1), sinif]); }, 'gListeIs ' + sinif, simge)); d.setAttribute('aria-label', yer[id].ad + ': ' + ad); d.title = ad; return d; };
      const tasi = (k) => () => { const n = l.slice(); [n[i], n[i + k]] = [n[i + k], n[i]]; return n; };
      is('yukarı taşı', 'ok', tasi(-1), 'yukari').disabled = !i;
      is('aşağı taşı', 'ok', tasi(1), 'asagi').disabled = i === l.length - 1;
      is('listeden çıkar', 'kapat', () => l.filter((x) => x !== id), 'cikar');
    });
    const r = listeRotasi(l), yol = panel.appendChild(el('div', 'gYol')), alt = panel.appendChild(el('div', 'oyunAlt'));
    yol.append(kalanYol(r, 0));
    if (!gelen && l.length > 2) yol.append(dugme('Yakına göre sırala', () => { listeYaz(yakinaGore(l)); listeAc(); canli.textContent = 'Liste yakınlığa göre sıralandı'; }, 'gBag', 'tur'));
    yol.append(...(gelen ? paylasYazdir(r) : paylasYazdir(r).slice(1))); // kendi listenizde paylaşma başta, "Planı gönder"de
    if (gelen) alt.appendChild(dugme('Listeme ekle', () => { listeYaz(LISTEM.concat(l)); listeAc(); }));
    alt.appendChild(dugme('Gezmeye başla', () => rotaBasla(r), 'gAna'));
    if (gelen) history.replaceState(null, '', rotaAdresi(r));
    const hedef = odak && ol.children[odak[0]] && ol.children[odak[0]].querySelector('.' + odak[1] + ':not(:disabled)');
    (hedef || b).focus({ preventScroll: !hedef });
  }
  function listeDugmesiYaz(b) {
    const var_ = LISTEM.includes(b.dataset.yer);
    b.setAttribute('aria-pressed', String(var_));
    b.querySelector('svg').replaceWith(IZ.ikon(var_ ? 'onay' : 'arti'));
    b.lastChild.textContent = var_ ? 'Listemde' : 'Listeme ekle';
    const ac_ = b.parentNode && b.parentNode.querySelector('.listeAc');
    if (ac_) { ac_.hidden = !var_; ac_.lastChild.textContent = 'Listemi aç (' + LISTEM.length + ')'; }
  }
  const oncekiKartEkle = IZ.gurur.kartEkle;
  IZ.gurur.kartEkle = (v, kutu) => { oncekiKartEkle(v, kutu); kartEkleListe(v, kutu); };
  function kartEkleListe(v, kutu) {
    kutu = document.getElementById('kartEylem') || kutu; // başlığın hemen altı
    if (kutu.querySelector('.listeDugme')) return;
    const b = dugme('Listeme ekle', () => {
      if (!LISTEM.includes(v.id) && LISTEM.length >= EN_COK_LISTE) { canli.textContent = ''; IZ.kesfet.duyur(b, 'Liste dolu (30 yer)'); return; }
      listeYaz(LISTEM.includes(v.id) ? LISTEM.filter((x) => x !== v.id) : LISTEM.concat(v.id));
    }, 'kartIs listeDugme', 'arti');
    b.dataset.yer = v.id;
    const paylas = dugme('Paylaş', (e) => { const [metin, adres] = yerMesaji(v); IZ.kesfet.olay('paylas-yer', { yer: v.id }); IZ.kesfet.baglantiPaylas(e.currentTarget, IZ.cevir ? IZ.cevir(v.ad) : v.ad, metin, adres); }, 'kartIs', 'paylas');
    const wa = dugme('WhatsApp\'tan gönder', () => { const [metin, adres] = yerMesaji(v); IZ.kesfet.olay('paylas-whatsapp', { yer: v.id }); IZ.kesfet.waGonder(metin + ' ' + adres); }, 'kartIs waDugme', 'sohbet');
    const is = [b, paylas, wa], cog = IZ.COG || {}, g = (cog.gercek || {})[v.id], d = ((cog.ulasim || {})[v.id] || [])[0];
    // Yol tarifi ve en yakın durak kartın başında durur; telefonda uzun yazının altında kalıyordu
    if (g) {
      const a = el('a', 'kartIs yolTarifi', 'Yol tarifi');
      a.href = 'https://www.google.com/maps/dir/?api=1&destination=' + g[0] + ',' + g[1]; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.append(IZ.ikon('dis'));
      a.addEventListener('click', () => IZ.kesfet.olay('yol-tarifi', { yer: v.id }));
      is.push(a);
    } else wa.classList.add('tek');
    if (d) {
      const p = el('p', 'kartDurak');
      p.append(el('b', '', 'En yakın durak:'), ' ', el('span', 'ceviriYok', d[1]), ' (', el('span', '', DURAK_TURU[d[0]] || ''), '), ', el('span', 'ceviriYok', '~' + (d[2] < 1000 ? Math.round(d[2] / 50) * 50 + ' m' : (d[2] / 1000).toFixed(1).replace('.', ',') + ' km')));
      is.push(p);
    }
    is.push(dugme('Listemi aç', () => listeAc(), 'kartIs listeAc', 'liste'));
    kutu.append(...is);
    listeDugmesiYaz(b);
  }
  // Kartın paylaşımı yer adı ve bir cümlesiyle, yerin kendi hafif sayfasına gider (yer/<id>/, araclar/yer_sayfalari.js üretir; önizlemesi o yerin görseliyle çıkar).
  // O sayfalar Türkçedir; İngilizce görünümde eskisi gibi haritanın bağlantısı gönderilir.
  const DURAK_TURU = { metro: 'Metro', tren: 'İZBAN', tramvay: 'Tramvay', vapur: 'Vapur' };
  const ilkCumle = (s) => (/^.*?[^\d\s]{3,}[.!?](?=\s|$)/.exec(s) || [s])[0];
  function yerOzeti(v) {
    const metin = (IZ.HIKAYE || {})[v.id] || v.aciklama, ilk = ilkCumle(metin), kalan = metin.slice(ilk.length).trim(), ikinci = kalan ? ilkCumle(kalan) : '';
    const s = ilk.length < 70 && ikinci && ilk.length + ikinci.length < 190 ? ilk + ' ' + ikinci : ilk;
    return s.length <= 200 ? s : s.slice(0, s.lastIndexOf(' ', 199)).replace(/[,;:]$/, '') + '…';
  }
  const yerMesaji = (v) => (IZ.cevir ? [IZ.cevir(v.ad + ', ' + v.ilce), SITE + '?dil=en#' + v.id] : [v.ad + ', ' + v.ilce + '. ' + yerOzeti(v), SITE + 'yer/' + v.id + '/']);
  // Yer bağlantısıyla açılan kart bu dosyadan önce çizilir: düğmeler ona da eklenir
  if (S.secili()) kartEkleListe(S.secili(), document.getElementById('kartBaglantilar'));
  // Paylaşılan bağlantılar: #rota-bir-gun, #liste=saat-kulesi,agora
  function adrestenRota() {
    let h = '';
    try { h = decodeURIComponent(location.hash); } catch (e) { return; }
    if (h.startsWith('#rota-')) { const r = ROTALAR.find((x) => x.id === h.slice(6)); if (r && rota !== r) rotaBasla(r); }
    else if (h.startsWith('#liste=')) { const l = gecerli(h.slice(7).split(',')); if (l.length && !(rota && rota.liste && rota.duraklar.map((d) => d[0]).join() === l.join())) listeAc(l.join() === LISTEM.join() ? null : l); }
  }
  window.addEventListener('hashchange', adrestenRota);
  if (/^#(rota-|liste=)/.test(location.hash)) {
    if (govde.classList.contains('hazir')) setTimeout(adrestenRota, 0);
    else { const bekle = new MutationObserver(() => { if (govde.classList.contains('hazir')) { bekle.disconnect(); adrestenRota(); } }); bekle.observe(govde, { attributes: true, attributeFilter: ['class'] }); }
  }
  document.getElementById('kartKapat').addEventListener('click', () => govde.classList.remove('gKart'));

  // ---------- Şaşırt beni ----------
  let sonSasirt = null;
  function sasirt() {
    if (S.oyunAktif) return;
    acan = null;
    kapat();
    DF.kapa();
    if (IZ.kesfet) IZ.kesfet.kapa();
    S.turDurdur();
    if (IZ.oyun) IZ.oyun.bitir();
    const tumu = document.querySelector('#cipler .cip:not([data-ilgi])');
    if (tumu && !tumu.classList.contains('acik')) tumu.click();
    // Bugünkü bilmecenin cevabı çözülmeden önce buradan çıkmasın
    const gizli = D.gun === bugun() && D.bitti ? null : bilmece(bugun())[0];
    let l = Object.keys(yer).filter((id) => id !== gizli && id !== sonSasirt);
    const yeni = l.filter((id) => !DF.gezildi(id));
    if (yeni.length) l = yeni;
    sonSasirt = l[Math.floor(Math.random() * l.length)];
    git(sonSasirt);
  }

  // Menü ve arama için: rotalar() bütün rotaların listesi, rotaAc(id) birini açar (oyun sürerken ya da kimlik yoksa false), rotalarAc() liste ekranı
  const rotalar = () => ROTALAR.map((r) => ({ id: r.id, ad: r.ad, anlat: r.anlat, sure: r.sure, ara: r.ara, durak: r.duraklar.length, yol: mesafe(r.yol), gezi: !!r.gezi, bitti: !!(RK[r.id] && RK[r.id].b), yerler: [...new Set(r.duraklar.map((d) => d[0]))] }));
  function rotaAc(id) {
    if (id === 'listem') { listeAc(); return true; }
    const r = ROTALAR.find((x) => x.id === id);
    if (r) rotaBasla(r);
    return !!r && rota === r;
  }
  IZ.gunluk = { gunBatimi, bilmece: bilmeceAc, bilmeceDurum: () => ({ bitti: D.bitti, seri: seriSimdi(), hak: HAK }), rotalar, rotaAc, rotalarAc, listeAc: () => listeAc(), sasirt, kapat };

  // ---------- Gün batımı: burada hesaplanır, dış servis yok ----------
  // NOAA güneş denklemleri; İzmir 38,42 K 27,14 D, ufuk -0,833 derece. Gün ve saat her zaman Türkiye saatidir (UTC+3).
  function gunBatimi(an) {
    const EN = 38.42 * RAD, BOY = 27.14, gun = Math.floor((an + 108e5) / 864e5); // 1970'ten bu yana Türkiye günü
    let dk = 1080, dek = 0; // UTC+3 dakikası; ikinci geçiş güneşin batış anındaki konumunu kullanır
    for (let i = 0; i < 3; i++) {
      const T = (gun + (dk - 180) / 1440 - 10957.5) / 36525; // J2000'den bu yana yüzyıl
      const L = (280.46646 + 36000.76983 * T) % 360, M = (357.52911 + 35999.05029 * T) * RAD, e = 0.016708634 - 0.000042037 * T;
      const C = (1.914602 - 0.004817 * T) * Math.sin(M) + 0.019993 * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
      const lam = (L + C - 0.00569) * RAD, eps = 23.43929 * RAD, y = Math.tan(eps / 2) ** 2, L2 = 2 * L * RAD;
      dek = Math.asin(Math.sin(eps) * Math.sin(lam));
      const zaman = 4 / RAD * (y * Math.sin(L2) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(L2) - 0.5 * y * y * Math.sin(2 * L2) - 1.25 * e * e * Math.sin(2 * M));
      const saat = Math.acos((Math.cos(90.833 * RAD) - Math.sin(EN) * Math.sin(dek)) / (Math.cos(EN) * Math.cos(dek))) / RAD;
      dk = 720 - 4 * BOY - zaman + 180 + 4 * saat;
    }
    const h = Math.round(dk), aci = 360 - Math.acos((Math.sin(dek) - Math.sin(EN) * Math.cos(90.833 * RAD)) / (Math.cos(EN) * Math.sin(90.833 * RAD))) / RAD;
    return { dakika: h, saat: Math.floor(h / 60) + '.' + String(h % 60).padStart(2, '0'), aci, gecti: Math.floor((an + 108e5) / 6e4) % 1440 >= h };
  }
  // Güneşin battığı yönde önü en açık yer: kıyı verisinden, her aday için o yöndeki su uzaklığına bakılarak seçildi
  function batimYeri(aci) {
    if (aci < 262) return ['bostanli', 'Bu mevsim güneş güneybatıya kayar; terasın önünde o yön açık denizdir.'];
    if (aci < 288) return ['birinci-kordon', 'Bu mevsim güneş neredeyse tam batıda; Kordon\'un karşısında körfez uzanır.'];
    return ['asansor', 'Yazın güneş kuzeybatıda batar; üst terastan körfezin üstüne inişi görünür.'];
  }
  function gunBatimiCiz(kap) {
    const g = gunBatimi(Date.now()), [id, neden] = batimYeri(g.aci), k = kap.appendChild(el('section', 'gBatim'));
    k.append(IZ.ikon('gunbatimi'));
    const y = k.appendChild(el('div'));
    y.append(el('b', '', 'Bugün gün batımı ' + g.saat), el('p', '', g.gecti ? 'Güneş battı; yarın için aynı yer hâlâ iyi bir seçim.' : 'İzleme yeri önerimiz: ' + yer[id].ad + '. ' + neden));
    y.append(dugme(yer[id].ad, () => {
      const m = document.querySelector('#modlar button[data-mod="gunbatimi"]');
      if (m) m.click();
      IZ.kesfet.haritadaGoster(id, 'Bugüne dön');
    }, '', 'kesfet'));
  }

  // Telefonda, site ana ekrana eklenmemişse: nasıl ekleneceğini iki adımda anlatan, kendiliğinden açılmayan satır
  function anaEkranCiz(kap) {
    if (!window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) return;
    const d = kap.appendChild(el('details', 'katlanir gAnaEkran')), elma = /iPhone|iPad|iPod/.test(navigator.userAgent), ol = el('ol');
    d.append(el('summary', '', 'Eczane ve vapur saatlerini ana ekranınıza ekleyin'));
    (elma ? ['Tarayıcının altındaki Paylaş düğmesine dokunun.', '"Ana Ekrana Ekle"yi seçin.'] : ['Tarayıcının sağ üstündeki üç noktaya dokunun.', '"Ana ekrana ekle"yi seçin.']).forEach((x) => ol.append(el('li', '', x)));
    d.append(ol);
    d.addEventListener('toggle', () => { if (d.open) IZ.kesfet.olay('ana-ekran'); }, { once: true });
  }

  // ---------- Girişler: Keşfet panelinin "Bugün" sekmesi (js/etkinlik.js) ----------
  function bugunCiz(kap) {
    if (IZ.simdi) IZ.simdi.ciz(kap);
    anaEkranCiz(kap);
    gunBatimiCiz(kap);
    gunuAc();
    const [hedef, soru] = bilmece(D.gun), n = D.tahmin.length;
    kap.append(el('h3', 'gBugun', 'Günün bilmecesi'), el('p', 'gSoru', soru));
    const is = kap.appendChild(el('div', 'kesfetIs'));
    is.append(dugme(D.bitti ? 'Sonucu gör' : n ? 'Devam et' : 'Neresi olduğunu bul', bilmeceAc, 'ana'));
    is.append(el('small', 'gBugunNot', D.bitti ? (D.tahmin.includes(hedef) ? n + '/' + HAK + ' tahminde bildiniz' : 'Bugünkü bitti') + ', yarın yenisi var' : n ? n + '/' + HAK + ' tahmin yapıldı' : 'Bugün herkese aynı yer, ' + HAK + ' tahmin'));
    const [k, t] = DF.rozetSayi(), biten = ROTALAR.filter((r) => RK[r.id] && RK[r.id].b).length, kalan = S.yerler.length - DF.sayi();
    const ul = kap.appendChild(el('ul', 'gGiris'));
    [['tur', 'Keşif rotaları', ROTALAR.length + ' temalı gezi' + (biten ? ', ' + biten + ' tanesi tamam' : ': lezzet, efsane, gün batımı ve ötesi'), rotalarAc],
      ['liste', 'Listem', LISTEM.length ? LISTEM.length + ' yer: sıralayın, yazdırın, gönderin' : 'Görmek istediğiniz yerleri kendi planınızda toplayın', () => listeAc()],
      ['genis', 'Şaşırt beni', kalan ? 'Henüz görmediğiniz ' + kalan + ' yerden birine uçun' : 'Rastgele bir yere uçun', sasirt],
      ['onay', 'Rozetler', k + '/' + t + ' kazanıldı', () => { IZ.kesfet.kapa(); DF.ac('rozetler'); }]
    ].forEach(([simge, ad, yazi, is2]) => {
      const b = ul.appendChild(el('li')).appendChild(dugme('', is2, '', simge)), y = b.appendChild(el('span'));
      y.append(el('b', '', ad), el('small', '', yazi));
      b.appendChild(IZ.ikon('ileri'));
    });
  }
  if (IZ.kesfet) IZ.kesfet.bolumEkle({ id: 'bugun', ad: 'Bugün', ciz: bugunCiz });

  // ---------- İlk ekranda tek satır: "Bugün" ----------
  // Her gün değişir: gün batımı saati ve günün bilmecesi. Dokununca Keşfet'in Bugün sekmesi açılır; kendiliğinden pencere açmaz.
  // Geniş ekranda sol panelde araç düğmelerinin altında, dik telefonda üst başlığın altında ince bir şerit olarak durur.
  if (IZ.kesfet) {
    const satir = el('button', ''), yazi = el('span'), genis = window.matchMedia('(min-width: 721px) and (min-height: 481px)');
    satir.id = 'bugunSatir';
    satir.append(el('b', '', 'Bugün'), yazi, IZ.ikon('ileri'));
    const yaz = () => {
      gunuAc();
      yazi.replaceChildren(el('span', '', 'Gün batımı ' + gunBatimi(Date.now()).saat), ' · ', el('span', '', D.bitti ? 'Bilmece tamam' : 'Günün bilmecesi'));
    };
    const yerlestir = () => { if (genis.matches) document.getElementById('araclar').after(satir); else document.body.append(satir); };
    satir.addEventListener('click', () => { IZ.kesfet.olay('bugun-satir'); IZ.kesfet.ac('bugun'); });
    yaz(); yerlestir();
    genis.addEventListener('change', yerlestir);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) yaz(); }); // ertesi gün açık kalan sekmede de doğru olsun
    new MutationObserver(yaz).observe(govde, { attributes: true, attributeFilter: ['class'] }); // bilmece kapanınca durum yenilenir
  }
  // Paylaşılan bağlantı: izmir.cloud/#bilmece
  if (location.hash === '#bilmece') {
    if (govde.classList.contains('hazir')) bilmeceAc();
    else {
      const bekle = new MutationObserver(() => { if (govde.classList.contains('hazir')) { bekle.disconnect(); bilmeceAc(); } });
      bekle.observe(govde, { attributes: true, attributeFilter: ['class'] });
    }
  }
})();
