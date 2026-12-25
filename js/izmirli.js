// İzmirli içerik: ağız, sokak lezzetleri, şakalar ve efsaneler.
// 1) Taksi oyununun kullandığı veriler ve küçük modeller (IZ.izmirli), 2) haritadaki kalıcı öğeler (IZ.kur.izmirli).
// Replikler kurgudur. "bilgi" satırları kaynaklardan doğrulanmıştır; efsane olan, efsane diye yazılır.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  IZ.kur = IZ.kur || {};
  const koy = IZ.koy;

  // ---------- Müşteriler ----------
  const musteriler = [
    {
      id: 'gevrekci', ad: 'Gevrekçi Tahsin', tip: 'aceleci', renk: '#b5651d', sabir: 0.85,
      binis: ['Bas gaza, tepsi soğuyor!', 'Simit deme, iner yürürüm.', 'Susamlar emniyet kemeri takmadı, dikkat.'],
      yolda: ['Sıcakken gevrek, soğuyunca hatıra.', 'Bak tepsi sola kaydı, sen de sola kay.', 'Bir tane al, torpidoya koyma ama.'],
      carpma: ['Susamlar döküldü! Tek tek sayacağım!', 'Gevrek kırıldı, adı yerinde yani.'],
      drift: ['Tepsi döndü, ben döndüm, gevrek zaten yuvarlak!', 'Vay, halka gibi döndün!'],
      gec: ['Bunlar artık peksimet oldu be ya.', 'Müşteri kahvaltıyı akşama erteledi.'],
      varis: ['Hâlâ sıcak! Al, bu senin payın.', 'Bereketli şoförmüşsün vallahi.']
    },
    {
      id: 'boyozcu', ad: 'Boyoz Bekleyen Nurten', tip: 'aceleci', renk: '#d9a441', sabir: 0.75,
      binis: ['Fırından tepsi çıkıyormuş, kokusunu aldım!', 'Yumurtayı ben haşladım, boyoza yetişelim.'],
      yolda: ['Boyozun yanında yumurta yoksa eksik kalırız.', 'Kat kat hamur gibi trafik be.', 'Cam açık kalsın, fırını burnumla bulurum.'],
      carpma: ['Yumurta çatladı! Neyse ki haşlanmıştı.', 'Hamur gibi yoğurdun bizi!'],
      drift: ['Böyle açılır işte boyozun hamuru!', 'Savur savur, incelsin!'],
      gec: ['Son tepsi gitti, bana kırıntısı kaldı.', 'Saat on oldu, boyozun hükmü geçti.'],
      varis: ['Dumanı tütüyor! Sana da iki tane sardım.', 'Yetiştik! Yumurtanın yarısı senin.']
    },
    {
      id: 'sahil', ad: 'Çim Kaptıran Defne', tip: 'sakin', renk: '#6b8f4e', sabir: 1.3,
      binis: ['Çabuk ol, çimde yerim soğumasın.', 'Örtü bende, çiğdem bende, sen yolu bul.'],
      yolda: ['Acele yok, gün batımı bizi bekler.', 'Arkadaş yer tutmuş ama terliğiyle.', 'İmbat çıktı mı, camı aç da gelsin.'],
      carpma: ['Aman! Çiğdemler koltuğa saçıldı.', 'Yavaş, çim kaçmıyor.'],
      drift: ['Hop! Örtü kendiliğinden serildi.', 'Bu dönüş gün batımına yakıştı.'],
      gec: ['Güneş battı, artık ayı bekleriz.', 'Yerimize başka örtü serilmiş.'],
      varis: ['Tam vaktinde! Otur, bir avuç çiğdem al.', 'Çimin en güzel yeri bu işte.']
    },
    {
      id: 'karsiyakali', ad: '35,5 Melih', tip: 'sakin', renk: '#2e7d4f', sabir: 1.1,
      binis: ['Karşıya geçmeyelim, karşı zaten biziz.', 'Taksimetre otuz beş buçuktan mı açılıyor?'],
      yolda: ['O buçuk var ya, manzara farkı.', 'Biz İzmir\'e gitmeyiz, İzmir\'e ineriz.', 'Vapur olsa çay da içerdik.'],
      carpma: ['Buçuğumuz düştü, dur alalım!', 'Tampon da buçuk kaldı.'],
      drift: ['Otuz beş buçuk derece açı, tam isabet!', 'Körfez vapuru böyle dönemez.'],
      gec: ['Yüzerek geçsem varmıştım.', 'Yarım saat değil, yarım buçuk saat oldu.'],
      varis: ['Üstü kalsın, buçuğu benden.', 'Sen de bizden oldun, en az buçuk kadar.']
    },
    {
      id: 'teyze', ad: 'Pazarcı Müzeyyen Teyze', tip: 'sakin', renk: '#a8487a', sabir: 1.2,
      binis: ['Domatları üstüne koyma, ezilir evladım.', 'Pazar arabam da biniyor, o da müşteri.'],
      yolda: ['Enginarı buldum ya, gerisi kolay.', 'Şevketibostan sordum, adres verdiler.', 'Yavaş git, maydanoz araba tutmasın.'],
      carpma: ['Domatlar salça oldu çocuğum!', 'Bi dur be ya, yumurta var bunda!'],
      drift: ['Ay! Pazar arabası bizi solladı.', 'Gençliğimde ben de böyle dönerdim.'],
      gec: ['Otlar soldu, ben soldum.', 'Akşam pazarına kaldık resmen.'],
      varis: ['Al sana iki domat, camın önüne koy kızarsın.', 'Ellerin dert görmesin evladım.']
    },
    {
      id: 'elektrikci', ad: 'Asfalyacı Rıza', tip: 'aceleci', renk: '#e0b020', sabir: 0.8,
      binis: ['Mahallenin asfalyası attı, yetiş!', 'Klimaları aynı anda açmışlar yine.'],
      yolda: ['Sigorta diyen fazladan öder, biz asfalya deriz.', 'Bir atmaya görsün, buz dolabı ağlar.', 'Kestirmeyi bilirim, kısa devre gibi.'],
      carpma: ['Şimdi benim asfalya attı!', 'Kıvılcım çıktı, elektrikçi benim ama!'],
      drift: ['Lastikten akım geçti!', 'Üç faz döndün, helal!'],
      gec: ['Mumla yemek yemişler, bir de memnunlar.', 'Buzluktaki darılar çözüldü.'],
      varis: ['Işık geldi! Senin de ışığın sönmesin.', 'Attığın asfalya olmasın, tur olsun.']
    },
    {
      id: 'klorakci', ad: 'Klorakçı Sevim', tip: 'aceleci', renk: '#5aa0c8', sabir: 0.9,
      binis: ['Klorak bitti, yarım kalan balkon var.', 'Koltuk temiz mi? Sorması ayıp değil.'],
      yolda: ['Şu paspas bir klorak görse kendine gelir.', 'Şişe kapalı, sen de sarsma.', 'Balkon yıkanmadan misafir gelmez.'],
      carpma: ['Şişe devrilse lacivert takım beyazlardı!', 'Bu lekeyi klorak bile çıkarmaz.'],
      drift: ['Asfaltı sildin, parlattın!', 'Paspası da böyle çeviririm ben.'],
      gec: ['Balkon beni beklemekten kurudu.', 'Misafir geldi, paspasa bastı!'],
      varis: ['Pırıl pırıl sürdün.', 'Al bu bahşişi, yıkanmış para.']
    },
    {
      id: 'marti', ad: 'Martı Fotoğrafçısı Ozan', tip: 'macera', renk: '#4a7fb5', sabir: 1,
      binis: ['Vapurun ardındaki martıya yetişelim!', 'Bir elimde makine, bir elimde gevrek.'],
      yolda: ['Martı poz vermez, gevrek verirsen düşünür.', 'Şu bulut kaçıyor, takip!', 'En iyi kare hep kapak kapalıyken gelir.'],
      carpma: ['Bulanık çıktı ama duygusu var.', 'Bunu çektim, sigortacı bayılacak!'],
      drift: ['Çektim! Lastik izi sanat oldu!', 'Bir daha dön, ışık güzel!'],
      gec: ['Martı doydu gitti, model kalmadı.', 'Altın saat bakıra döndü.'],
      varis: ['Yılın karesi! Yarısı senin eserin.', 'Martı da selam söyledi, sanırım.']
    },
    {
      id: 'damat', ad: 'Lokma Döktüren Kerim', tip: 'macera', renk: '#c26a2e', sabir: 0.95,
      binis: ['Lokma kazanı yandı, kuyruk oldu bile!', 'Şerbet bende, sakın ani fren yapma.'],
      yolda: ['Kuyruğu gören ne dağıtılıyor demeden girer.', 'Lokma yuvarlak ki herkese eşit düşsün.', 'Tarçın soran olursa ayrı kuyruk açarım.'],
      carpma: ['Şerbet döküldü, artık koltuğa yapıştık.', 'Kazan değil araba kızdı!'],
      drift: ['Kepçe gibi savurdun!', 'Kazanda lokma da böyle döner!'],
      gec: ['Kuyruk mahalleyi iki tur dönmüş.', 'Lokmalar soğudu, sohbet ısındı.'],
      varis: ['Sen kuyruğa girme, seninki ayrıldı.', 'Ağzın tatlı, yolun açık olsun.']
    },
    {
      id: 'kedici', ad: 'Kedi Muhtarı Asuman', tip: 'sakin', renk: '#8a6a4a', sabir: 1.25,
      binis: ['Elini çabuk tut, müvekkillerim acıkmış.', 'Sepette kedi yok. Miyav dediyse de yok.'],
      yolda: ['Sarı olan başkan, siyah olan sayman.', 'Sokaktaki her kedi beni tanır, selam ver.', 'Patilere yol ver, onların önceliği var.'],
      carpma: ['Sepet miyavladı! Yani radyo...', 'Kediler toplantıya çağırıldı, suçlu sensin.'],
      drift: ['Kuyruğunu kovalayan kedi gibi döndün!', 'Dört teker üstüne düştün, aferin.'],
      gec: ['Balık kapandı, kediler dilekçe yazıyor.', 'Bıyıklar düştü, geç kaldık.'],
      varis: ['Mırıltı eşliğinde tam puan!', 'Kediler seni onursal üye yaptı.']
    },
    {
      id: 'kumrucu', ad: 'Kumru Ustası Cemal', tip: 'macera', renk: '#cf5b36', sabir: 0.9,
      binis: ['Ekmek geldi, ben gelmedim, bas!', 'Kumru kuş değil evladım, uçarak götür ama.'],
      yolda: ['Sıcak mı soğuk mu? Hayat bu soruyla geçti.', 'Domatı ince keseceksin, dostluğu kalın.', 'Peynir eridi mi dertler de erir.'],
      carpma: ['Domat ön cama geçti!', 'Sandviç gibi sıkıştık araya!'],
      drift: ['Kumru kanatlandı!', 'Izgarada böyle çevirmem ben!'],
      gec: ['Kuyruktakiler tost yapmaya başlamış.', 'Kumru yuvadan uçtu.'],
      varis: ['İçi bol, yolu bol. Bu sana.', 'Tezgâh kurtuldu, usta şoför!']
    },
    {
      id: 'turist', ad: 'İlk Kez Gelen Ferhat', tip: 'macera', renk: '#7b68b0', sabir: 1,
      binis: ['Simit istedim, herkes bana baktı.', 'Çiğdem dediler, saksı bekledim.'],
      yolda: ['Domat ne, asfalya ne, sözlük var mı?', 'Darı dediler, mısır çıktı. Notumu aldım.', 'Bu saat hep saat kulesinden mi sorulur?'],
      carpma: ['Bu da mı yerel âdet?', 'Gezi yazımın başlığı çıktı.'],
      drift: ['Rehberde bu yazmıyordu!', 'Manzarayı üç yüz altmış derece gördüm!'],
      gec: ['Vapuru kaçırdım, martıya el salladım.', 'Turum tur bindirdi.'],
      varis: ['Gevrek aldım, gevrek dedim, oldum mu?', 'Dönüş biletini yaktım, kalıyorum.']
    },
    {
      id: 'balikci', ad: 'Oltacı Hayri Kaptan', tip: 'sakin', renk: '#33658a', sabir: 1.4,
      binis: ['Kova devrilmesin, içi umut dolu.', 'Balık yok ama hikâyesi var, uzun sür.'],
      yolda: ['Kaçan balık bu arabadan uzundu.', 'İmbat döndü, balık da döner.', 'Çipura dediğin sabır ister, trafik gibi.'],
      carpma: ['Olta tampona takıldı, büyük balık!', 'Kovadaki su benden önce indi.'],
      drift: ['Dümen kır! Alabanda!', 'Denizde böyle dönene kaptan derler.'],
      gec: ['Balık beklemekten vazgeçmiş, ben geçmem.', 'Kedi benden önce gelmiş.'],
      varis: ['Yanaştık! Halatı at.', 'İlk tuttuğum senin, belki seneye.']
    },
    {
      id: 'homeros', ad: 'Homeros\'um Diyen Yolcu', tip: 'mistik', renk: '#9a86c8', sabir: 1.2,
      binis: ['Söyle ey tanrıça, taksimetreyi...', 'Tez sür, bir dizem yarım kaldı.'],
      yolda: ['Şarap rengi değil bu deniz, imbat rengi.', 'On yıl süren yolu bilirim, sen kısa tut.', 'Kırmızı ışık: destanların en uzunu.'],
      carpma: ['Truva\'da bile böyle tampon görmedim!', 'Bu bölümü destana koymam.'],
      drift: ['Savruldu tekerlek, dile geldi asfalt!', 'İşte bir kahraman, dört lastikli!'],
      gec: ['Yirmi dördüncü bölüme geldik, hâlâ yoldayız.', 'Odysseus da böyle demişti: az kaldı.'],
      varis: ['Adın dizelere girdi, plakan da.', 'Destan bitti, bahşiş başladı.']
    },
    {
      id: 'amazon', ad: 'Atını Park Eden Smyrna', tip: 'mistik', renk: '#c0563f', sabir: 0.8,
      binis: ['Atım dinleniyor, sıra senin beygirlerde.', 'Şehre benim adım verilmiş derler, sür bakalım.'],
      yolda: ['Yüz beygir dedin, hiçbiri kişnemiyor.', 'Kalkanım camdan sarksa sorun olur mu?', 'Efsane trafikte beklemez!'],
      carpma: ['Güzel hamle! Ama o rakip değildi.', 'Miğferim boşuna değilmiş.'],
      drift: ['Atım bunu görse kıskanırdı!', 'İşte savaş arabası böyle döner!'],
      gec: ['Yaya kalkanla daha hızlıydım.', 'Atım beni burada geçti.'],
      varis: ['Şerefli sürüş! Kalkanıma adını kazırım.', 'Efsaneye bir satır daha eklendi.']
    },
    {
      id: 'ruyaci', ad: 'Pagos\'ta Uyuyakalan Yolcu', tip: 'mistik', renk: '#6f8fbf', sabir: 1.35,
      binis: ['Çınarın altında dalmışım, hangi çağdayız?', 'Rüyamda iki kişi adres verdi, not et.'],
      yolda: ['Biri sağa dön dedi, öteki de haklıydı.', 'Uyandırma, yolu rüyamda görüyorum.', 'Bu şehir önce rüyaymış, öyle anlatırlar.'],
      carpma: ['Uyandım! Yoksa hâlâ rüya mı?', 'Rüyada bu kasis yoktu.'],
      drift: ['Rüyam da tam böyle dönüyordu.', 'Bir yıldız kaydı, bir de biz.'],
      gec: ['Bir uyku daha çektim, sağ ol.', 'Kehanet gecikmeyi söylememişti.'],
      varis: ['Tam rüyamdaki kapı! Rengi bile aynı.', 'Üç dört kat mutlu ettin beni.']
    }
  ];

  // ---------- Yolda toplanacaklar ----------
  // etki: sure (saniye ekler), nitro (0-1 depo), para (lira), kombo (çarpana eklenir), miknatis (saniye boyunca çeker)
  const toplanacak = [
    { id: 'gevrek', ad: 'Gevrek', etki: 'sure', deger: 5, soz: 'Çıtır çıtır +5 saniye. Simit diyene eksi beş!' },
    { id: 'boyoz', ad: 'Boyoz', etki: 'nitro', deger: 0.35, soz: 'Fırından çıktı, motora girdi!' },
    { id: 'kumru', ad: 'Kumru', etki: 'para', deger: 40, soz: 'Uçmadı ama kazandırdı.' },
    { id: 'cigdem', ad: 'Çiğdem', etki: 'kombo', deger: 1, soz: 'Bir başladın mı bırakamazsın.' },
    { id: 'dari', ad: 'Darı', etki: 'para', deger: 25, soz: 'Közde darı, cepte para.' },
    { id: 'lokma', ad: 'Lokma', etki: 'miknatis', deger: 8, soz: 'Şerbetli! Her şey sana yapışıyor.' },
    { id: 'sambali', ad: 'Şambali', etki: 'sure', deger: 8, soz: 'Kaymaklı bir mola: +8 saniye.' },
    { id: 'domat', ad: 'Domat', etki: 'para', deger: 15, soz: 'Domates değil, domat. Fiyatı aynı.' },
    { id: 'klorak', ad: 'Klorak', etki: 'nitro', deger: 0.6, soz: 'Yolu pırıl pırıl sildin! (İçilmez.)' },
    { id: 'nazar', ad: 'Nazar boncuğu', etki: 'kombo', deger: 2, soz: 'Göz değmesin, seri bozulmasın.' }
  ];

  // ---------- Görevler ----------
  // hedef: sayı. topla görevlerinde "nesne" hangi toplanacağın sayılacağını söyler (yoksa hepsi); mistik görevlerinde "olay" olayın kimliğidir.
  const gorevler = [
    { id: 'kahvalti', ad: 'Körfez kahvaltısı', anlat: '5 gevrek topla.', tur: 'topla', nesne: 'gevrek', hedef: 5, odul: 100, bitti: 'Sofra kuruldu, çay senden.' },
    { id: 'sicak-tepsi', ad: 'Sıcak tepsi', anlat: '3 boyoz topla. Yumurta ikramdır.', tur: 'topla', nesne: 'boyoz', hedef: 3, odul: 90, bitti: 'Tepsi boş, depo dolu!' },
    { id: 'cigdem-molasi', ad: 'Çiğdem molası', anlat: '4 külah çiğdem topla.', tur: 'topla', nesne: 'cigdem', hedef: 4, odul: 80, bitti: 'Kabukları yere atmadın, aferin.' },
    { id: 'pazar-filesi', ad: 'Pazar filesi', anlat: 'Ne bulursan topla: 12 parça.', tur: 'topla', hedef: 12, odul: 150, bitti: 'File doldu, domatlar üstte.' },
    { id: 'lokma-kuyrugu', ad: 'Lokma kuyruğu', anlat: '3 lokma topla, sıranı kaptırma.', tur: 'topla', nesne: 'lokma', hedef: 3, odul: 110, bitti: 'Kuyruğun sonu tatlı bitti.' },
    { id: 'marti-takibi', ad: 'Martı takibi', anlat: 'Gevreği kapan martının izinde 20 saniye kal.', tur: 'takip', hedef: 20, odul: 180, bitti: 'Martı pes etti, gevreğin yarısını verdi.' },
    { id: 'pazar-arabasi', ad: 'Kaçan pazar arabası', anlat: 'Yokuş aşağı kaçan pazar arabasını 15 saniye izle.', tur: 'takip', hedef: 15, odul: 160, bitti: 'Araba yakalandı, enginarlar sağ.' },
    { id: 'halka', ad: 'Halka usulü', anlat: 'Toplam 10 saniye drift yap.', tur: 'drift', hedef: 10, odul: 140, bitti: 'Asfaltta kusursuz bir gevrek izi!' },
    { id: 'imbat-kaldirmadan', ad: 'İmbat dinmeden', anlat: 'Bir müşteriyi 45 saniyede yerine bırak.', tur: 'sure', hedef: 45, odul: 170, bitti: 'Rüzgâr daha saçını bozamadı.' },
    { id: 'son-vapur', ad: 'Son vapur', anlat: '60 saniye boyunca hiç çarpma.', tur: 'sure', hedef: 60, odul: 200, bitti: 'Vapur kalkmadan iskeledesin.' },
    { id: 'pagos-ruyasi', ad: 'Rüyanın adresi', anlat: 'Pagos rüyasını yakala.', tur: 'mistik', olay: 'pagos', hedef: 1, odul: 220, bitti: 'Uyandın, taksimetre hâlâ açık.' },
    { id: 'efsane-avcisi', ad: 'Efsane avcısı', anlat: '3 mistik olay yaşa.', tur: 'mistik', hedef: 3, odul: 300, bitti: 'Anlatsan kimse inanmaz, biz inandık.' }
  ];

  // ---------- Mistik olaylar ----------
  // etki: yavas (zaman "deger" katına iner), yolac (önündeki trafik kenara çekilir), tarif (dizelerle yön), nitro (dolar ve bedava akar),
  //       kalkan ("deger" çarpmayı siler), miknatis (toplanacakları çeker). sure: saniye. yer: olayın çıkacağı IZ.YERLER kimliği; null = her yer.
  const mistik = [
    { id: 'pagos', ad: 'Pagos rüyası', soz: 'İki Nemesis fısıldadı: "Yavaşla, şehir burada kurulacak."', etki: 'yavas', deger: 0.45, sure: 7, renk: '#9fc4ff', yer: 'kadifekale' },
    { id: 'amazon', ad: 'Amazon atlısı', soz: 'Smyrna at koşturuyor. Yol açılın, efsane geçiyor!', etki: 'yolac', deger: 1, sure: 9, renk: '#e08a5a', yer: null },
    {
      id: 'homeros', ad: 'Homeros\'un tarifi', soz: 'Meles\'in ozanı navigasyonu devraldı.', etki: 'tarif', deger: 1, sure: 18, renk: '#c9b6f2', yer: 'ege-perla',
      dizeler: {
        sag: ['Güneşin elini tut, sağa kıvrıl ey sürücü!', 'Sağda bekler talih, lastiğin sesiyle uyanır.'],
        sol: ['Yüreğinin yanına dön, sola, dalgalar gibi!', 'Sola kır dümeni, orada susar rüzgâr.'],
        duz: ['Ok gibi düz git, yayın gerilsin ufka!', 'Sapma yolundan, asfalt sana şarkı söyler.'],
        geri: ['Geri dön ey yolcu, her destan bir dönüştür!'],
        vardin: ['Vardın işte! Sussun lir, açılsın kapı.']
      }
    },
    { id: 'imbat', ad: 'İmbat perisi', soz: 'Körfezden bir üfledi, depo doldu.', etki: 'nitro', deger: 1, sure: 6, renk: '#8fe3e0', yer: 'pasaport' },
    { id: 'nazar', ad: 'Koca nazar boncuğu', soz: 'Göz değdi ama sana değmedi: bir çarpma benden.', etki: 'kalkan', deger: 1, sure: 30, renk: '#3f7fe0', yer: null },
    { id: 'denizkizi', ad: 'Körfezin ışıklı kızı', soz: 'Kuyruğunu çırptı, sokaktaki bütün gevrekler sana döndü.', etki: 'miknatis', deger: 1, sure: 10, renk: '#7ff0d0', yer: 'karsiyaka-iskele' },
    { id: 'tantalos', ad: 'Tantalos\'un sofrası', soz: 'Uzandıkça kaçan sofra bu kez sana yanaştı.', etki: 'miknatis', deger: 1.5, sure: 7, renk: '#f0c060', yer: null }
  ];

  // ---------- Küçük modeller ----------
  const DUZ = { doku: 'duz' };
  function halka(r, k, renk, o, dilim, kesit) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, k, kesit || 7, dilim || 18), IZ.mat(renk, o || DUZ));
    m.castShadow = true;
    return m;
  }
  const boya = (renk) => ({ doku: 'duz', saf: true, puruz: 0.6 });
  // Ayakta duran gevrek: burgulu halka, susam taneleri (merkez y = r + k)
  function gevrekHalka(ayrinti) {
    const g = new THREE.Group(), h = halka(0.145, 0.042, '#a8611f', boya(), ayrinti ? 20 : 12);
    g.add(koy(h, 0, 0.19, 0));
    if (ayrinti) for (let i = 0; i < 26; i++) {
      const a = i * 2.4, b = (i % 5) * 0.6 - 1.2 + (i % 2 ? Math.PI : 0), R = 0.145 + Math.cos(b) * 0.043;
      const s = new THREE.Mesh(new THREE.TetrahedronGeometry(0.011), IZ.mat('#f3dfae', boya()));
      s.scale.set(1.5, 0.9, 0.9);
      s.rotation.z = a;
      g.add(koy(s, Math.cos(a) * R, 0.19 + Math.sin(a) * R, Math.sin(b) * 0.043));
    }
    return g;
  }
  const MODELLER = {
    gevrek: () => gevrekHalka(true),
    boyoz() {
      const g = new THREE.Group();
      g.add(IZ.torna([[0, 0], [0.13, 0], [0.185, 0.05], [0.17, 0.12], [0.08, 0.165], [0, 0.15]], 14, '#cf8f3c', boya()));
      for (let i = 0; i < 3; i++) { const h = halka(0.145 - i * 0.045, 0.012, '#9a5a20', boya(), 12, 4); h.rotation.x = Math.PI / 2; g.add(koy(h, 0, 0.125 + i * 0.016, 0)); }
      return g;
    },
    kumru() {
      // İki ucu sivri, susamlı ekmek; arasında domat ve peynir
      const g = new THREE.Group(), P = [[0, 0], [0.05, 0.02], [0.1, 0.1], [0.11, 0.24], [0.1, 0.38], [0.05, 0.46], [0, 0.48]];
      for (const y of [0, 0.115]) {
        const e = IZ.torna(P, 10, y ? '#c07c35' : '#d9a765', boya());
        e.rotation.z = Math.PI / 2;
        e.scale.set(y ? 0.75 : 0.55, 1.12, 0.74);
        g.add(koy(e, 0.27, y + 0.06, 0));
      }
      g.add(koy(IZ.kutu(0.36, 0.02, 0.165, '#f1dfa0', boya()), 0, 0.105, 0));
      for (const x of [-0.09, 0.02, 0.12]) g.add(koy(IZ.silindir(0.062, 0.062, 0.024, 9, '#c8321f', boya()), x * 1.2, 0.122, 0.035));
      g.add(koy(IZ.kutu(0.38, 0.012, 0.172, '#6f9a3a', boya()), 0, 0.094, 0.01));
      return g;
    },
    cigdem() {
      // Kâğıt külahta ay çekirdeği
      const g = new THREE.Group();
      g.add(IZ.silindir(0.13, 0.035, 0.3, 10, '#efe6cf', boya()));
      g.add(koy(IZ.silindir(0.132, 0.118, 0.035, 10, '#a8412a', boya()), 0, 0.2, 0));
      for (let i = 0; i < 16; i++) {
        const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), IZ.mat(i % 3 ? '#26231f' : '#d9d2c0', boya()));
        s.scale.set(0.55, 1.2, 0.35);
        s.rotation.set(i * 1.1, i * 2.1, i * 0.7);
        const a = i * 2.4, r = 0.028 * Math.sqrt(i);
        g.add(koy(s, Math.cos(a) * r, 0.33 - r * 0.25, Math.sin(a) * r));
      }
      return g;
    },
    dari() {
      const g = new THREE.Group();
      g.add(koy(IZ.torna([[0, 0], [0.06, 0.01], [0.075, 0.1], [0.065, 0.24], [0.03, 0.33], [0, 0.35]], 10, '#e8b62c', boya()), 0, 0.07, 0));
      for (let i = 0; i < 5; i++) { const h = halka(0.07 - Math.max(0, i - 2) * 0.013, 0.012, '#d39a1c', boya(), 10, 4); h.rotation.x = Math.PI / 2; g.add(koy(h, 0, 0.13 + i * 0.052, 0)); }
      for (let i = 0; i < 4; i++) { const y = IZ.koni(0.06, 0.26, 4, '#7d9a45', boya()); y.scale.z = 0.35; y.rotation.set(0.35, 0, 0); const k = new THREE.Group(); k.add(koy(y, 0, 0.02, 0.055)); k.rotation.y = i * Math.PI / 2; g.add(k); }
      return g;
    },
    lokma() {
      const g = new THREE.Group();
      g.add(IZ.silindir(0.19, 0.13, 0.05, 10, '#f4efe2', boya()));
      const top = (x, y, z) => g.add(koy(new THREE.Mesh(new THREE.IcosahedronGeometry(0.058, 1), IZ.mat('#c4752a', { doku: 'duz', saf: true, puruz: 0.25 })), x, y, z));
      for (let i = 0; i < 5; i++) top(Math.cos(i * 1.257) * 0.095, 0.085, Math.sin(i * 1.257) * 0.095);
      top(0, 0.1, 0); top(0.04, 0.17, 0.03);
      return g;
    },
    sambali() {
      const g = new THREE.Group();
      g.add(IZ.kutu(0.36, 0.02, 0.26, '#e9e3d4', boya()));
      g.add(koy(IZ.kutu(0.3, 0.1, 0.2, '#b8702c', boya()), 0, 0.02, 0));
      g.add(koy(IZ.kutu(0.302, 0.02, 0.202, '#8c4a1b', { doku: 'duz', saf: true, puruz: 0.25 }), 0, 0.12, 0));
      g.add(koy(IZ.kure(0.05, '#fbf6ea', boya()), 0, 0.14, 0));
      g.add(koy(IZ.kure(0.022, '#e6cf9c', boya()), 0, 0.185, 0));
      return g;
    },
    domat() {
      const g = new THREE.Group();
      g.add(IZ.torna([[0, 0.01], [0.09, 0], [0.165, 0.08], [0.16, 0.17], [0.08, 0.235], [0, 0.215]], 14, '#c52f1c', { doku: 'duz', saf: true, puruz: 0.3 }));
      for (let i = 0; i < 5; i++) { const y = IZ.kutu(0.1, 0.012, 0.03, '#4f7a30', boya()), k = new THREE.Group(); y.rotation.z = -0.25; k.add(koy(y, 0.05, 0.232, 0)); k.rotation.y = i * 1.257; g.add(k); }
      g.add(koy(IZ.silindir(0.01, 0.014, 0.06, 5, '#4f7a30', boya()), 0, 0.225, 0));
      return g;
    },
    klorak() {
      const g = new THREE.Group();
      g.add(IZ.torna([[0, 0], [0.1, 0], [0.11, 0.03], [0.11, 0.22], [0.045, 0.31], [0.045, 0.34], [0, 0.34]], 12, '#f2f4f4', boya()));
      g.add(koy(IZ.silindir(0.052, 0.052, 0.05, 10, '#2563b0', boya()), 0, 0.335, 0));
      g.add(koy(IZ.silindir(0.1125, 0.1125, 0.11, 12, '#2f7fd1', boya()), 0, 0.07, 0));
      g.add(koy(IZ.kutu(0.1, 0.035, 0.01, '#ffffff', boya()), 0, 0.107, 0.11));
      return g;
    },
    nazar: () => nazarBoncugu(0.18)
  };
  // Cam boncuk: iç içe dört renk, iki yüzü de göz; tepesinde ip halkası (tabanı y=0)
  function nazarBoncugu(r, o) {
    const g = new THREE.Group(), cam = o || { doku: 'duz', saf: true, puruz: 0.18 };
    [[1, 0.3, '#16309a'], [0.66, 0.36, '#f5f7f8'], [0.45, 0.41, '#5bb4e6'], [0.23, 0.46, '#10131a']].forEach(([k, e, renk]) => {
      const d = IZ.torna([[0, 0], [r * k * 0.86, 0], [r * k, r * e * 0.3], [r * k, r * e * 0.7], [r * k * 0.86, r * e], [0, r * e]], r > 0.5 ? 32 : r > 0.1 ? 13 : 9, renk, cam);
      d.rotation.x = Math.PI / 2;
      g.add(koy(d, 0, r, -r * e / 2));
    });
    g.add(koy(halka(r * 0.13, r * 0.035, '#d8c9a4', DUZ, 8, 4), 0, r * 2.1, 0));
    return g;
  }
  // Bütün parçaları birleştirir, boşalan alt grupları atar
  function topla(g) {
    IZ.birlestir(g);
    g.children.slice().forEach((c) => { if (!c.isMesh) g.remove(c); });
    return g;
  }
  const kaliplar = {};
  // Oyunun çoğaltacağı kopyalar geometri ve malzemeyi paylaşır
  function model(id) {
    if (!kaliplar[id]) {
      kaliplar[id] = topla((MODELLER[id] || MODELLER.gevrek)());
    }
    return kaliplar[id].clone();
  }

  IZ.izmirli = { musteriler, toplanacak, gorevler, mistik, model };

  // ---------- Haritadaki kalıcı öğeler ----------
  IZ.kur.izmirli = function (B) {
    const { scene, camera, controls, D, COG, KX0, KY0, KX1, KY1, araziKodu, karada, yasaklar, agaclar, lambalar, yerKonum, enYakinYol, tepeKotu, binalar, yerKutulari } = B;
    const P = IZ.parca, sakin = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const RENKLER = ['#a94f3a', '#3f6c8f', '#d8c9a4', '#5d7a4a', '#8c5a7c', '#e3ddcf', '#c98a3a', '#46566b'];
    const lamba = { isik: '#ffc766', guc: 1.1, doku: 'cam', puruz: 0.3 }; // bütün ampul ve korlar tek malzeme
    const AMPUL = '#f3d9a2';

    // ---------- Yer bulma: yol, ray, yapı, ağaç ve duraklardan uzak en yakın boşluk ----------
    const konanlar = [];
    const XY = (o) => [o.x, o.y], agacYakin = B.izgara(agaclar, 4, XY), lambaYakin = B.izgara(lambalar, 2, (q) => [q.x, -q.z]), binaYakin = B.izgara(binalar, 8, XY);
    function binaUzakligi(b, x, y) {
      let ic = true, en = Infinity;
      for (let i = 0; i < 4; i++) {
        const p = b.k[i], q = b.k[(i + 1) % 4], ax = q[0] - p[0], ay = q[1] - p[1], L2 = ax * ax + ay * ay || 1;
        const t = Math.min(1, Math.max(0, ((x - p[0]) * ax + (y - p[1]) * ay) / L2));
        en = Math.min(en, Math.hypot(x - p[0] - ax * t, y - p[1] - ay * t));
        if ((ax * (y - p[1]) - ay * (x - p[0])) * (ax * (b.y - p[1]) - ay * (b.x - p[0])) < 0) ic = false;
      }
      return ic ? 0 : en;
    }
    function bos(x, y, r) {
      if (!karada(x, y, r + 0.2) || tepeKotu(x, y) > 0.03) return false;
      if (yasaklar.some((d) => d.r < 4 && Math.hypot(x - d.x, y - d.y) < Math.min(d.r, 2.4) + r * 0.8)) return false;
      if (konanlar.some((d) => Math.hypot(x - d.x, y - d.y) < d.r + r + 0.4)) return false;
      if (agacYakin(x, y, (a) => Math.hypot(x - a.x, y - a.y) < 0.55 * (a.s || 1) + r)) return false;
      if (lambaYakin(x, y, (l) => Math.hypot(x - l.x, y + l.z) < r + 0.1)) return false;
      if (yerKutulari.some(({ kutu: k }) => x > k.min.x - r && x < k.max.x + r && -y > k.min.z - r && -y < k.max.z + r)) return false;
      if (binaYakin(x, y, (b) => Math.hypot(x - b.x, y - b.y) < 7 && binaUzakligi(b, x, y) < r + 0.1)) return false;
      const yol = enYakinYol(x, y); // en pahalı denetim en sonda
      return !(yol && yol.d < r + 0.25);
    }
    // Önü açık yön: yola bakan taraftan başlar, 6 birim boyunca yapı olmayan ilk yönü döndürür
    function acikYuz(x, y, r) {
      const q = enYakinYol(x, y), a0 = q ? Math.atan2(q.x - x, y - q.y) : 0;
      return [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1].map((f) => a0 + f).find((a) => {
        for (let d = r + 0.5; d < 7; d += 0.8) for (const yan of [-0.8, 0.8]) {
          const px = x + Math.sin(a) * d + Math.cos(a) * yan, py = y - Math.cos(a) * d + Math.sin(a) * yan;
          if (yerKutulari.some(({ kutu: k }) => px > k.min.x && px < k.max.x && -py > k.min.z && -py < k.max.z) || binaYakin(px, py, (b) => Math.hypot(px - b.x, py - b.y) < 6 && binaUzakligi(b, px, py) < 0.3)) return false;
        }
        return true;
      });
    }
    function yerBul(x0, y0, r) {
      for (let d = 0; d < 26; d += 0.3) {
        const n = Math.max(1, Math.round(d * 9));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + d, x = x0 + Math.cos(a) * d, y = y0 + Math.sin(a) * d;
          if (!bos(x, y, r)) continue;
          const yuz = acikYuz(x, y, r);
          if (yuz !== undefined) { konanlar.push({ x, y, r }); return [x, y, yuz]; }
        }
      }
      return null;
    }
    // Denize bakan yön (dünya dönüşü): çevrede suya düşen örneklerin ortalaması
    function denizYonu(x, y, uzak) {
      let sx = 0, sy = 0;
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; if (!araziKodu(x + Math.cos(a) * uzak, y + Math.sin(a) * uzak)) { sx += Math.cos(a); sy += Math.sin(a); } }
      return Math.atan2(sx, -sy);
    }

    // ---------- Figürler ----------
    function kisi(g, x, z, renk, ry) { P.kisi(g, x, 0, z, renk); g.children[g.children.length - 1].rotation.y = ry; }
    function oturan(g, x, z, ry, renk, i) {
      const k = new THREE.Group(), ten = ['#d8b08c', '#c99c76', '#e2bf9e'][i % 3], alt = ['#2f3a4c', '#6e6152', '#56627a'][i % 3];
      for (const s of [-1, 1]) {
        const bacak = IZ.silindir(0.022, 0.03, 0.17, 5, alt, DUZ);
        bacak.rotation.x = Math.PI / 2 - 0.25; k.add(koy(bacak, s * 0.035, 0.035, 0.02));
        const kol = IZ.silindir(0.012, 0.016, 0.17, 4, renk, DUZ);
        kol.rotation.x = i % 2 ? -0.7 : 0.9; k.add(koy(kol, s * 0.065, i % 2 ? 0.02 : 0.13, i % 2 ? -0.1 : 0.02));
      }
      const govde = IZ.torna([[0, 0], [0.055, 0.005], [0.05, 0.08], [0.06, 0.17], [0.018, 0.21]], 6, renk, DUZ);
      govde.scale.z = 0.7; govde.rotation.x = i % 2 ? -0.28 : 0.08; k.add(govde);
      k.add(koy(new THREE.Mesh(new THREE.IcosahedronGeometry(0.034, 0), IZ.mat(ten, DUZ)), 0, 0.245, i % 2 ? -0.06 : 0.015));
      k.add(koy(IZ.kure(0.037, ['#231b16', '#40291c', '#77563a'][i % 3], DUZ, true), 0, 0.25, i % 2 ? -0.065 : 0.008));
      g.add(koy(k, x, 0.02, z, ry));
    }
    function kedi(g, x, z, ry, renk, yatan) {
      const k = new THREE.Group();
      const govde = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 1), IZ.mat(renk, DUZ));
      govde.scale.set(yatan ? 1.5 : 0.85, yatan ? 0.62 : 1.25, 0.8);
      k.add(koy(govde, 0, yatan ? 0.05 : 0.09, 0));
      const bx = yatan ? 0.12 : 0.045, by = yatan ? 0.085 : 0.21;
      k.add(koy(new THREE.Mesh(new THREE.IcosahedronGeometry(0.047, 1), IZ.mat(renk, DUZ)), bx, by, 0));
      for (const s of [-1, 1]) k.add(koy(IZ.koni(0.018, 0.04, 4, renk, DUZ), bx, by + 0.032, s * 0.026));
      k.add(IZ.boru(yatan ? [[-0.1, 0.04, 0], [-0.17, 0.025, 0.04], [-0.15, 0.02, 0.11]] : [[-0.05, 0.03, 0], [-0.13, 0.04, 0.02], [-0.16, 0.12, 0.03], [-0.13, 0.18, 0.02]], 0.012, renk, DUZ));
      g.add(koy(k, x, 0, z, ry));
    }
    const camMat = new THREE.MeshStandardMaterial({ color: '#cfe4ea', transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide });
    function camlik(g, w, h, d, x, y, z) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), camMat);
      g.add(koy(m, x, y + h / 2, z));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(koy(IZ.kutu(0.022, h, 0.022, '#e9e2d0', DUZ), x + sx * w / 2, y, z + sz * d / 2));
    }
    function teker(g, x, z, r) {
      const h = halka(r, 0.016, '#2c2a28', DUZ, 14);
      g.add(koy(h, x, r + 0.016, z));
      for (let i = 0; i < 3; i++) { const s = IZ.kutu(r * 2, 0.014, 0.014, '#b98d4e', DUZ), k = new THREE.Group(); k.add(koy(s, 0, -0.007, 0)); k.rotation.z = i * Math.PI / 3; g.add(koy(k, x, r + 0.016, z)); }
    }
    function ampuller(g, w, y, z, n) { for (let i = 0; i < n; i++) g.add(koy(new THREE.Mesh(new THREE.OctahedronGeometry(0.028), IZ.mat(AMPUL, lamba)), (i / (n - 1) - 0.5) * w, y, z)); }
    // Çizgili tente: öne eğik renkli dilimler
    function tente(g, w, d, y, z, a, b) {
      const k = new THREE.Group(), n = 8;
      for (let i = 0; i < n; i++) {
        k.add(koy(IZ.kutu(w / n, 0.022, d, i % 2 ? a : b, DUZ), (i + 0.5) * w / n - w / 2, 0, 0));
        k.add(koy(IZ.kutu(w / n, 0.08, 0.016, i % 2 ? a : b, DUZ), (i + 0.5) * w / n - w / 2, -0.075, d / 2));
      }
      k.rotation.x = 0.2;
      g.add(koy(k, 0, y, z));
    }
    const yatik = (nesne, x, y, z, ry, s) => { nesne.rotation.set(-Math.PI / 2, 0, ry || 0); nesne.scale.setScalar(s || 1); return koy2(nesne, x, y, z); };
    function koy2(n, x, y, z) { n.position.set(x, y, z); return n; }

    // ---------- Sahneler (yerel +z ön yüz) ----------
    const SAHNE = {
      gevrek(g) {
        g.add(koy(IZ.pahli(1.0, 0.3, 0.5, 0.03, '#b23a2a', { doku: 'ahsap' }), 0, 0.24, 0));
        g.add(koy(IZ.kutu(0.9, 0.05, 0.505, '#e8c26a', DUZ), 0, 0.42, 0), koy(IZ.kutu(1.04, 0.03, 0.54, '#efe6d0', DUZ), 0, 0.54, 0));
        for (const x of [-0.33, 0.33]) teker(g, x, 0.28, 0.17);
        camlik(g, 0.94, 0.36, 0.44, 0, 0.57, 0);
        g.add(koy(IZ.kutu(1.06, 0.035, 0.56, '#b23a2a', DUZ), 0, 0.93, 0), koy(IZ.kutu(0.86, 0.02, 0.36, '#c9a26a', { doku: 'ahsap' }), 0, 0.72, 0));
        for (let i = 0; i < 10; i++) g.add(yatik(gevrekHalka(false), -0.34 + (i % 5) * 0.17, 0.59 + (i > 4 ? 0.155 : 0), 0.19 - (i % 2) * 0.05, 0, 0.62));
        // Çatıdaki dev gevrek: uzaktan tanınsın
        const dev = gevrekHalka(true); dev.scale.setScalar(1.7); g.add(koy(dev, 0, 0.95, 0));
        ampuller(g, 0.9, 0.9, 0.29, 5);
        for (const s of [-1, 1]) { const k = IZ.silindir(0.014, 0.014, 0.3, 5, '#5b4632', DUZ); k.rotation.z = 1.35; g.add(koy(k, -0.5, 0.5, s * 0.18)); }
        kisi(g, -0.86, 0.05, '#f2ede0', 1.2); kisi(g, 0.2, 0.75, RENKLER[1], Math.PI); kisi(g, 0.62, 0.8, RENKLER[4], Math.PI + 0.5);
      },
      kumru(g) {
        g.add(IZ.pahli(1.5, 0.52, 0.55, 0.03, '#2d5f6b', { doku: 'ahsap' }), koy(IZ.kutu(1.58, 0.04, 0.64, '#d9d2c2', { doku: 'mermer' }), 0, 0.52, 0));
        for (let i = 0; i < 6; i++) g.add(koy(IZ.kutu(0.2, 0.3, 0.012, i % 2 ? '#377583' : '#e9dfc7', DUZ), -0.6 + i * 0.24, 0.1, 0.282));
        for (const x of [-0.74, 0.74]) for (const z of [-0.26, 0.26]) g.add(koy(IZ.silindir(0.018, 0.018, 0.78, 5, '#4a4f54', DUZ), x, 0.54, z));
        tente(g, 1.76, 0.95, 1.33, 0.1, '#c9502f', '#f6efdf');
        camlik(g, 0.8, 0.2, 0.3, -0.28, 0.56, 0.1);
        for (let i = 0; i < 4; i++) { const e = IZ.kure(0.06, '#c07c35', boya()); e.scale.set(0.7, 0.7, 1.9); g.add(koy(e, -0.58 + i * 0.19, 0.6, 0.1)); }
        g.add(koy(IZ.kutu(0.42, 0.06, 0.36, '#33373a', { doku: 'metal' }), 0.45, 0.56, 0), koy(IZ.kutu(0.36, 0.012, 0.3, AMPUL, lamba), 0.45, 0.62, 0));
        const dev = MODELLER.kumru(); dev.scale.setScalar(2); g.add(koy(dev, 0, 1.38, 0.05));
        ampuller(g, 1.5, 1.16, 0.5, 6);
        kisi(g, 0.1, -0.5, '#f2ede0', 0); kisi(g, -0.35, 0.95, RENKLER[0], Math.PI); kisi(g, 0.35, 1.0, RENKLER[3], Math.PI - 0.4);
      },
      boyoz(g) {
        // Kubbeli taş fırın, ağzında kor; önünde boyoz tepsisi ve yumurta
        g.add(IZ.pahli(1.5, 0.42, 1.15, 0.04, '#c9b48c', { doku: 'tas' }), koy(IZ.kutu(1.56, 0.05, 1.22, '#e3d7ba', DUZ), 0, 0.42, 0));
        const kubbe = IZ.torna([[0.62, 0], [0.62, 0.12], [0.55, 0.34], [0.36, 0.52], [0, 0.6]], 16, '#dcc9a2', { doku: 'siva' });
        kubbe.scale.z = 0.82; g.add(koy(kubbe, 0, 0.47, -0.04));
        g.add(koy(IZ.kemerli(0.66, 0.46, 0.16, 0.4, 0.33, '#a8553c', { doku: 'tugla' }), 0, 0.47, 0.47));
        g.add(koy(IZ.kutu(0.42, 0.3, 0.02, AMPUL, lamba), 0, 0.47, 0.43));
        g.add(koy(IZ.silindir(0.09, 0.11, 0.75, 8, '#a8553c', { doku: 'tugla' }), 0.32, 0.85, -0.25), koy(IZ.silindir(0.13, 0.13, 0.05, 8, '#8c8478', DUZ), 0.32, 1.6, -0.25));
        g.add(koy(IZ.kutu(0.8, 0.3, 0.34, '#8a623c', { doku: 'ahsap' }), -0.15, 0, 0.98), koy(IZ.kutu(0.74, 0.02, 0.3, '#5d6468', { doku: 'metal' }), -0.15, 0.3, 0.98));
        for (let i = 0; i < 8; i++) { const b = IZ.torna([[0, 0], [0.065, 0.005], [0.07, 0.035], [0, 0.055]], 8, '#cf8f3c', boya()); g.add(koy(b, -0.42 + (i % 4) * 0.155, 0.32, 0.91 + (i > 3 ? 0.14 : 0))); }
        for (let i = 0; i < 3; i++) { const y = IZ.kure(0.03, '#f6efe2', DUZ); y.scale.y = 1.3; g.add(koy(y, 0.2, 0.345, 0.88 + i * 0.08)); }
        const kurek = IZ.silindir(0.012, 0.012, 1.1, 5, '#b08d62', DUZ); kurek.rotation.x = -0.3; g.add(koy(kurek, 0.62, 0, 0.85));
        kisi(g, 0.42, 0.95, '#f2ede0', Math.PI); kisi(g, -0.4, 1.45, RENKLER[2], Math.PI); kisi(g, 0.05, 1.5, RENKLER[7], Math.PI - 0.3);
      },
      bomba(g) {
        // Altta tatlı tezgâhı; üstünde ikiye bölünmüş koca bir bomba: çıtır kabuk, içinden akan çikolata
        const HAMUR = '#c98d4e', CIKO = '#6b3a20', parlak = { doku: 'duz', puruz: 0.18 };
        g.add(koy(IZ.pahli(1.7, 0.42, 0.8, 0.04, '#8a4a3a', { doku: 'ahsap' }), 0, 0, 0), koy(IZ.kutu(1.78, 0.05, 0.88, '#f1ead9', DUZ), 0, 0.42, 0));
        const yari = (x, don, egim) => {
          const n = new THREE.Group(), kabuk = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 12, 0, Math.PI), IZ.mat(HAMUR, { doku: 'siva' })), kesit = IZ.silindir(0.46, 0.46, 0.012, 24, '#e3b679', DUZ), ic = IZ.silindir(0.34, 0.34, 0.03, 22, CIKO, parlak);
          kesit.rotation.x = ic.rotation.x = -Math.PI / 2; kabuk.castShadow = true;
          n.add(kabuk, kesit, ic); // kabuk +z yarısı, kesit yüzü -z
          n.scale.set(1, 0.8, 1); n.rotation.set(egim, don, 0); g.add(koy(n, x, 0.82, 0));
        };
        yari(0.34, Math.PI + 0.12, -0.12);
        const tam = IZ.kure(0.4, HAMUR, { doku: 'siva' }); tam.scale.y = 0.8; g.add(koy(tam, -0.5, 0.78, -0.08));
        for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.5; g.add(IZ.boru([[-0.5 + Math.sin(a) * 0.13, 1.085, -0.08 + Math.cos(a) * 0.13], [-0.5 + Math.sin(a + 0.12) * 0.29, 1.0, -0.08 + Math.cos(a + 0.12) * 0.29], [-0.5 + Math.sin(a - 0.05) * 0.385, 0.87, -0.08 + Math.cos(a - 0.05) * 0.385]], 0.008, '#8a5a30', DUZ)); }
        for (const [x, z, r] of [[0.34, 0.2, 0.26], [0.12, 0.29, 0.13], [0.55, 0.3, 0.12]]) { const l = IZ.silindir(r, r * 1.12, 0.035, 18, CIKO, parlak); g.add(koy(l, x, 0.465, z)); }
        for (const [x, y] of [[0.2, 0.16], [0.36, 0.05], [0.5, 0.22]]) g.add(koy(IZ.boru([[x, 0.485, 0.42], [x, 0.46, 0.455], [x, y + 0.06, 0.46], [x, y, 0.455]], 0.032, CIKO, parlak), 0, 0, 0), koy(IZ.kure(0.042, CIKO, parlak), x, y - 0.02, 0.455));
        for (let i = 0; i < 8; i++) { const b = IZ.kure(0.075, HAMUR, { doku: 'siva' }); b.scale.y = 0.75; g.add(koy(b, (i < 4 ? -0.8 : -0.42) + (i % 2) * 0.13, 0.52, 0.2 + ((i >> 1) % 2) * 0.15)); }
        kisi(g, 0, -0.62, '#f2ede0', 0); kisi(g, -0.62, 0.95, RENKLER[1], Math.PI - 0.2); kisi(g, 0.3, 1.05, RENKLER[5], Math.PI + 0.25);
      },
      cigdem(g) {
        g.add(koy(IZ.kutu(0.9, 0.24, 0.5, '#3d6b4f', { doku: 'ahsap' }), 0, 0.22, 0));
        for (const x of [-0.28, 0.28]) teker(g, x, 0.27, 0.15);
        const yigin = (x, renk) => { g.add(koy(IZ.kutu(0.26, 0.09, 0.4, '#d8c9a4', DUZ), x, 0.46, 0)); const t = IZ.koni(0.15, 0.13, 8, renk, { doku: 'moloz' }); t.scale.z = 1.25; g.add(koy(t, x, 0.54, 0)); };
        yigin(-0.29, '#2b2723'); yigin(0, '#d9cfb8'); yigin(0.29, '#b88445');
        const direk = IZ.silindir(0.016, 0.016, 1.05, 5, '#e9e2d0', DUZ); g.add(koy(direk, 0, 0.45, -0.24));
        for (let i = 0; i < 8; i++) { const d = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.24, 2, 1, true, i * Math.PI / 4, Math.PI / 4), IZ.mat(i % 2 ? '#f6efdf' : '#5d7a4a', DUZ)); d.castShadow = true; g.add(koy(d, 0, 1.52, -0.24)); }
        g.add(koy(new THREE.Mesh(new THREE.OctahedronGeometry(0.04), IZ.mat(AMPUL, lamba)), 0, 1.3, -0.2));
        for (let i = 0; i < 3; i++) { const k = MODELLER.cigdem(); k.scale.setScalar(0.5); g.add(koy2(k, -0.16 + i * 0.16, 0.46, 0.2)); }
        kisi(g, 0.6, -0.1, '#7a4a33', -0.9); kisi(g, -0.3, 0.75, RENKLER[5], Math.PI); kisi(g, 0.1, 0.8, RENKLER[6], Math.PI + 0.3);
      },
      lokma(g) {
        // Kazan ocakta, tezgâhta lokma, önünde kıvrılan kuyruk
        for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(koy(IZ.silindir(0.022, 0.03, 0.34, 5, '#3a3d40', DUZ), -0.45 + Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3)); }
        g.add(koy(IZ.silindir(0.2, 0.24, 0.07, 10, AMPUL, lamba), -0.45, 0.08, 0));
        g.add(koy(IZ.torna([[0, 0], [0.26, 0.02], [0.38, 0.14], [0.41, 0.26], [0.44, 0.27], [0.44, 0.3], [0.38, 0.3], [0.36, 0.24], [0, 0.23]], 18, '#a86a3a', { doku: 'metal', metal: 0.5, puruz: 0.4 }), -0.45, 0.3, 0));
        for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.085 * Math.sqrt(i); g.add(koy(new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), IZ.mat('#d08a35', boya())), -0.45 + Math.cos(a) * r, 0.55, Math.sin(a) * r)); }
        g.add(koy(IZ.kutu(0.8, 0.42, 0.42, '#f1ead9', { doku: 'ahsap' }), 0.45, 0, 0), koy(IZ.kutu(0.84, 0.03, 0.46, '#a8412a', DUZ), 0.45, 0.42, 0));
        for (let i = 0; i < 3; i++) { const x = 0.2 + i * 0.25;
          g.add(koy(IZ.silindir(0.11, 0.08, 0.03, 9, '#f4efe2', boya()), x, 0.45, 0.02));
          for (let j = 0; j < 5; j++) g.add(koy(new THREE.Mesh(new THREE.IcosahedronGeometry(0.036, 0), IZ.mat('#c4752a', boya())), x + (j < 4 ? Math.cos(j * 1.571) * 0.05 : 0), j < 4 ? 0.5 : 0.54, 0.02 + (j < 4 ? Math.sin(j * 1.571) * 0.05 : 0)));
        }
        kisi(g, -0.45, -0.55, '#f2ede0', 0); kisi(g, 0.45, -0.42, '#e3ddcf', 0);
        for (let i = 0; i < 9; i++) { // kuyruk
          const u = i * 0.33, x = 0.45 - Math.sin(u * 1.25) * 0.55 - i * 0.03, z = 0.5 + u * 0.92;
          kisi(g, x, z, RENKLER[i % 8], Math.PI + Math.cos(u * 1.25) * 0.5);
        }
      },
      cim(g) {
        // Kordon çimi: örtüler, oturanlar, ortada çiğdem ve gitar (yerel +z deniz)
        [[-0.95, '#a94f3a'], [0, '#d8c9a4'], [0.95, '#3f6c8f']].forEach(([x, renk], j) => {
          g.add(koy(IZ.kutu(0.66, 0.012, 0.46, renk, DUZ), x, 0.012, 0), koy(IZ.kutu(0.66, 0.014, 0.05, '#efe6d0', DUZ), x, 0.0125, 0.16));
          oturan(g, x - 0.18, -0.06, 0.25, RENKLER[(j * 3 + 1) % 8], j); oturan(g, x + 0.16, -0.08, -0.25, RENKLER[(j * 3 + 4) % 8], j + 1);
          const k = MODELLER.cigdem(); k.scale.setScalar(0.3); g.add(koy2(k, x, 0.025, 0.1));
        });
        const gitar = IZ.silindir(0.07, 0.07, 0.03, 10, '#b5742f', DUZ); gitar.rotation.x = 1.2; g.add(koy(gitar, 0.98, 0.12, 0.12));
        const sap = IZ.kutu(0.24, 0.014, 0.022, '#5b3a22', DUZ); sap.rotation.z = 0.3; g.add(koy(sap, 1.1, 0.16, 0.14));
        const termos = IZ.silindir(0.022, 0.026, 0.11, 7, '#2e7d6b', DUZ); g.add(koy(termos, -0.78, 0.02, 0.14));
        kedi(g, -0.48, 0.2, 0.6, '#c98a3a', true);
      },
      // Rıhtımda ayak sallayan ikili, suda bir yüzücü ile şamandırası
      deniz(g) {
        oturan(g, -0.16, 1.0, 0, '#d8c9a4', 0); oturan(g, 0.12, 1.0, 0, '#3f6c8f', 1); g.children.slice(-2).forEach((k) => { k.position.y = 0.13; });
        g.add(koy(IZ.kutu(0.3, 0.012, 0.16, '#c5573f', DUZ), 0.44, 0.02, 0.2, 0.3), koy(IZ.kutu(0.3, 0.014, 0.05, '#ece6d6', DUZ), 0.44, 0.02, 0.2, 0.3));
        for (const s of [0, 0.07]) g.add(koy(IZ.kutu(0.04, 0.018, 0.1, '#46566b', DUZ), -0.42 + s, 0.02, 0.18, 0.2));
        const y = new THREE.Group();
        y.add(koy(IZ.kure(0.075, '#c99c76', DUZ), 0, 0.05, 0), koy(IZ.kure(0.08, '#f0ead9', DUZ, true), 0, 0.06, -0.01), koy(IZ.kure(0.12, '#c99c76', DUZ, true), 0, -0.07, -0.08));
        y.add(IZ.boru([[0.1, -0.03, 0], [0.2, 0.1, 0.12], [0.16, 0.02, 0.3]], 0.03, '#c99c76', DUZ), IZ.boru([[-0.1, -0.03, 0], [-0.2, 0, -0.14], [-0.22, -0.05, -0.26]], 0.03, '#c99c76', DUZ));
        y.add(koy(IZ.kure(0.1, '#f08a2c', DUZ), 0.05, 0, -0.55), IZ.boru([[0, -0.04, -0.1], [0.03, -0.03, -0.45]], 0.008, '#ece6d6', DUZ));
        g.add(koy(y, 0.2, -0.42, 1.7, 0.9));
      },
      // Çimde uçurtma uçuran kız, yanında yere yatmış bisiklet
      ozgurluk(g) {
        kisi(g, -0.1, 0.1, '#e3ddcf', 0.5);
        const u = new THREE.Group(), renk = ['#c94f3d', '#f0ead9', '#3f6c8f', '#f0b545'], k = [[0, 0.34], [0.24, 0.06], [0, -0.34], [-0.24, 0.06]];
        k.forEach((p, i) => { const q = k[(i + 1) % 4], s = new THREE.Shape([[0, 0.06], p, q].map((e) => new THREE.Vector2(e[0], e[1]))); u.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), IZ.mat(renk[i], DUZ))); });
        u.add(IZ.boru([[0, -0.34, 0], [0.08, -0.55, 0], [-0.06, -0.78, 0.03], [0.07, -1.0, 0]], 0.009, '#ece6d6', DUZ));
        [[0.05, -0.55], [-0.03, -0.77], [0.06, -0.98]].forEach(([x, y], i) => u.add(koy(IZ.kutu(0.13, 0.035, 0.012, renk[i], DUZ), x, y, 0)));
        u.rotation.set(-0.35, 0, 0.3);
        g.add(koy(u, 0.75, 2.75, 1.1), IZ.boru([[-0.02, 0.34, 0.16], [0.3, 1.35, 0.55], [0.75, 2.8, 1.1]], 0.006, '#ece6d6', DUZ));
        const b = new THREE.Group();
        teker(b, -0.2, 0, 0.12); teker(b, 0.2, 0, 0.12);
        b.add(IZ.boru([[-0.2, 0.13, 0], [-0.07, 0.3, 0], [0.13, 0.31, 0], [0, 0.13, 0], [-0.07, 0.3, 0]], 0.013, '#c94f3d', DUZ), IZ.boru([[0.2, 0.13, 0], [0.12, 0.37, 0], [0.12, 0.38, 0.08]], 0.012, '#c94f3d', DUZ), koy(IZ.kutu(0.1, 0.025, 0.05, '#3b2f28', DUZ), -0.08, 0.31, 0));
        b.rotation.x = 0.22;
        g.add(koy(b, 0.45, 0, -0.1, 0.5));
      },
      kediler(g) {
        // Rıhtımda oltacı, kovası ve bekleyen heyet (yerel +z deniz)
        g.add(koy(IZ.kutu(0.2, 0.16, 0.2, '#8a623c', { doku: 'ahsap' }), 0, 0, 0));
        const k = new THREE.Group(); oturan(k, 0, 0, 0, '#3f6c8f', 0); g.add(koy(k, 0, 0.15, 0));
        g.add(koy(IZ.koni(0.06, 0.05, 8, '#d8c27a', DUZ), 0, 0.44, 0));
        g.add(IZ.boru([[0.06, 0.28, 0.08], [0.1, 0.62, 0.6], [0.12, 0.72, 1.05]], 0.009, '#7a4a28', DUZ));
        g.add(koy(IZ.silindir(0.085, 0.065, 0.14, 9, '#3a78a8', DUZ), 0.28, 0, 0.02));
        for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), IZ.mat('#b9c6cf', { doku: 'metal' })); b.scale.set(0.45, 1.5, 0.8); b.rotation.z = i * 0.4 - 0.4; g.add(koy(b, 0.26 + i * 0.025, 0.16, 0.02)); }
        kedi(g, 0.55, 0.05, Math.PI, '#c98a3a'); kedi(g, 0.5, -0.28, Math.PI * 0.8, '#2b2826'); kedi(g, -0.32, -0.2, -0.5, '#d9d4c8'); kedi(g, -0.5, 0.12, 0.4, '#7f7a70', true); kedi(g, 0.12, -0.42, -Math.PI * 0.55, '#e0d6c2');
      },
      homeros(g) {
        // Kaidede oturan ozan ve liri: kurgu bir anıt
        g.add(IZ.silindir(0.72, 0.78, 0.12, 20, '#cfc6ae', { doku: 'mermer' }), koy(IZ.pahli(0.7, 0.5, 0.7, 0.04, '#ddd5c2', { doku: 'mermer' }), 0, 0.12, 0));
        const m = { doku: 'mermer' }, t = '#efe9db';
        const etek = IZ.torna([[0, 0], [0.24, 0], [0.22, 0.2], [0.17, 0.42], [0.2, 0.62], [0.07, 0.74], [0, 0.75]], 12, t, m); etek.scale.z = 0.85; g.add(koy(etek, 0, 0.62, -0.05));
        g.add(koy(IZ.pahli(0.34, 0.2, 0.36, 0.05, t, m), 0, 0.62, 0.14), koy(IZ.kure(0.1, t, m), 0, 1.45, -0.03));
        g.add(koy(IZ.koni(0.075, 0.18, 7, '#e2dac8', m), 0, 1.3, 0.05), koy(halkaYatik(0.093, 0.013, '#8a7a3a'), 0, 1.575, -0.03));
        g.add(IZ.boru([[-0.19, 1.24, -0.03], [-0.26, 1.02, 0.1], [-0.12, 1.0, 0.27]], 0.04, t, m), IZ.boru([[0.19, 1.24, -0.03], [0.3, 1.05, 0.08], [0.24, 1.08, 0.24]], 0.04, t, m));
        g.add(IZ.boru([[0.1, 1.36, 0.28], [0.08, 1.12, 0.28], [0.18, 0.98, 0.28], [0.28, 1.12, 0.28], [0.26, 1.36, 0.28]], 0.02, '#b08d57', { doku: 'metal' }), koy(IZ.kutu(0.24, 0.022, 0.022, '#b08d57', { doku: 'metal' }), 0.18, 1.3, 0.28));
        for (let i = 0; i < 4; i++) g.add(koy(IZ.kutu(0.006, 0.28, 0.006, '#f4efe2', DUZ), 0.135 + i * 0.03, 1.02, 0.28));
        g.add(koy(IZ.kutu(0.4, 0.14, 0.02, '#b08d57', { doku: 'metal' }), 0, 0.3, 0.355));
        kisi(g, 0.75, 0.95, RENKLER[1], Math.PI + 0.7); kisi(g, -0.6, 1.05, RENKLER[4], Math.PI - 0.5);
      },
      nazar(g) {
        g.add(IZ.silindir(0.8, 0.88, 0.14, 20, '#d9d0bb', { doku: 'tas' }));
        for (const s of [-1, 1]) g.add(koy(IZ.pahli(0.13, 2.75, 0.16, 0.02, '#e9e2d0', { doku: 'mermer' }), s * 1.0, 0, 0));
        g.add(koy(IZ.pahli(2.3, 0.15, 0.2, 0.02, '#e9e2d0', { doku: 'mermer' }), 0, 2.75, 0), koy(IZ.silindir(0.016, 0.016, 0.36, 5, '#a8412a', DUZ), 0, 2.42, 0));
        g.add(koy(nazarBoncugu(0.86, { doku: 'cam', saf: true, puruz: 0.12 }), 0, 0.62, 0));
        for (let i = 0; i < 6; i++) { const b = nazarBoncugu(0.075), x = (i < 3 ? -0.62 - i * 0.12 : 0.38 + i * 0.12) + (i < 3 ? 0 : -0.12); g.add(koy(b, x, 2.3 - (i % 3) * 0.17, 0), koy(IZ.silindir(0.005, 0.005, 0.32 + (i % 3) * 0.17, 3, '#a8412a', DUZ), x, 2.44 - (i % 3) * 0.17, 0)); }
        kisi(g, 0.7, 1.0, RENKLER[6], Math.PI + 0.4); kisi(g, 0.45, 1.05, RENKLER[0], Math.PI + 0.2);
      },
      // Amazon anıtı: şehre adını verdiği söylenen Smyrna ve üç yoldaşı (Bayraklı'daki heykellerden esinli, serbest çizim)
      gavur(g) {
        const K = '#d9d2c2', T2 = '#5f4a2e', mermer = { doku: 'mermer' }, ton = ['#3d3022', '#86683f', '#d3b27a'].map((q) => new THREE.Color(q));
        g.add(IZ.silindir(1.25, 1.32, 0.12, 40, K, mermer), koy(IZ.silindir(0.95, 1.0, 0.16, 40, '#cfc6b2', mermer), 0, 0.12, 0), koy(IZ.silindir(0.36, 0.42, 0.42, 28, K, mermer), 0, 0.28, 0));
        const figur = g.userData.tunc = new THREE.Group(), cift = (f) => { f(-1); f(1); };
        // Baş kalıbı bir kez yoğrulur (1 birim, 0,34 ölçekle takılır): dalgalı saç, bant, arkada topuz, uzun boyun
        const H = IZ.heykel(62);
        H.boru([0, 0.06, -0.04], [0, -0.01, -0.03], 0.232, 0.215, 0.02, [0.93, 1.05, 1.04]).boru([0, -0.03, -0.24], [0, -0.08, -0.27], 0.1, 0.095, 0.05).boru([0, -0.18, -0.05], [0, -0.45, -0.06], 0.098, 0.115, 0.05);
        H.boru([0, 0.0, 0.06], [0, -0.09, 0.07], 0.172, 0.15, 0.012).boru([0, -0.13, 0.085], [0, -0.17, 0.1], 0.115, 0.085, 0.05); // yüz ve çene
        cift((t) => {
          H.zincir([[t * 0.02, 0.17, 0.14, 0.035], [t * 0.12, 0.13, 0.12, 0.045], [t * 0.18, 0.02, 0.05, 0.045], [t * 0.17, -0.08, -0.06, 0.05]], 0.012); // alından enseye toplanan saç
          H.zincir([[t * 0.025, 0.05, 0.222, 0.011], [t * 0.075, 0.062, 0.204, 0.012], [t * 0.12, 0.04, 0.165, 0.008]], 0.018);
          H.boru([t * 0.068, 0.015, 0.232], [t * 0.082, 0.014, 0.224], 0.028, 0.026, 0.018, [1.35, 0.8, 1], true).boru([t * 0.068, 0.012, 0.193], [t * 0.078, 0.011, 0.188], 0.024, 0.022, 0.004, [1.3, 0.8, 1]);
          H.boru([t * 0.004, -0.105, 0.209], [t * 0.036, -0.108, 0.196], 0.012, 0.006, 0.01).boru([t * 0.004, -0.127, 0.208], [t * 0.03, -0.125, 0.196], 0.014, 0.007, 0.01);
        });
        H.zincir([[0, 0.055, 0.212, 0.014], [0, -0.01, 0.234, 0.015], [0, -0.046, 0.247, 0.019]], 0.014).boru([-0.04, -0.117, 0.212], [0.04, -0.117, 0.212], 0.003, 0.003, 0.005, null, true);
        H.boru([0, 0.13, -0.03], [0, 0.13, -0.031], 0.222, 0.222, 0.006, [1, 0.13, 1.08]);
        const kalip = H.ag(0.0175, [-0.3, -0.46, -0.42, 0.3, 0.36, 0.32], ton.concat(1.1), 1900);
        const govdeTunc = (m) => IZ.heykelTunc(m, T2);
        // sol, sag: omuzdan sonraki [dirsek, el]; ekler: elde tutulan
        function amazon(yuva, x, y, z, ry, olcek, sol, sag, bak, ekler) {
          const n = new THREE.Group(), B = IZ.heykel(yuva);
          // Gövde: ağırlık sağ bacakta, sol diz hafif önde
          B.zincir([[0, 0.79, 0, 0.115], [0.01, 0.9, 0, 0.092], [0, 1.02, 0.005, 0.112], [0, 1.12, -0.005, 0.1]], 0.04, [1.12, 1, 0.8]).boru([0, 1.17, -0.01], [0, 1.25, -0.005], 0.044, 0.04, 0.03);
          cift((t) => { B.boru([t * 0.05, 1.05, 0.055], [t * 0.05, 1.03, 0.06], 0.05, 0.05, 0.05); });
          // Diz üstünde biten kiton: etekte kabarıklık ve derin kıvrımlar
          B.zincir([[0, 0.8, 0, 0.125], [0, 0.64, 0.01, 0.155], [0, 0.5, 0.02, 0.175]], 0.02, [1.08, 1, 0.84]).boru([0, 0.36, 0.02], [0, 0.31, 0.02], 0.165, 0.165, 0.008, [1.3, 1, 1.3], true);
          for (let i = 0; i < 13; i++) { const u = i / 13 * Math.PI * 2 + 0.2, a = Math.sin(u), b = Math.cos(u); B.zincir([[a * 0.135, 0.79, b * 0.1, 0.004], [a * 0.175, 0.63, 0.01 + b * 0.137, 0.012], [a * 0.198, 0.46, 0.02 + b * 0.158, 0.017]], 0.02, null, true); }
          // Bacaklar etekten sonra eklenir, etek ucunun oyuğu onları kesmez
          const ayak = { '-1': [-0.09, 0.09], '1': [0.075, -0.03] };
          cift((t) => { const [ax, az] = ayak[t]; B.zincir([[t * 0.062, 0.74, 0, 0.082], [ax * 0.95, 0.42, t < 0 ? 0.11 : 0.0, 0.055], [ax, 0.3, az * 0.9, 0.054], [ax, 0.1, az * 0.8 - 0.02, 0.032]], 0.02).zincir([[ax, 0.06, az * 0.8 - 0.03, 0.034], [ax * 1.08, 0.025, az * 0.8 + 0.09, 0.024]], 0.02); });
          B.boru([0, 0.885, 0], [0, 0.875, 0], 0.112, 0.114, 0.008, [1.12, 0.2, 0.86]);
          // Kollar
          [[-1, sol], [1, sag]].forEach(([t, [dr, el]]) => { B.zincir([[t * 0.125, 1.115, -0.005, 0.05], [...dr, 0.037], [...el, 0.026]], 0.02).boru(el, el.map((q, i) => q + (q - dr[i]) * 0.16), 0.031, 0.026, 0.012); });
          const g0 = B.ag(0.0185, [-0.46, 0, -0.26, 0.46, 1.66, 0.4], ton, 2200);
          const bas = kalip.clone(); bas.scale.setScalar(0.36); bas.rotation.set(0, bak, 0);
          n.add(g0, koy(bas, 0, 1.36, 0));
          ekler(n);
          n.scale.setScalar(olcek);
          figur.add(koy(n, x, y, z, ry));
          bas.rotation.y = bak;
        }
        const sap = (n, a, b, r) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), m = IZ.silindir(r, r, v.length(), 8, T2, DUZ); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); const m2 = new THREE.Group(); m2.position.set(...a); m2.quaternion.copy(m.quaternion); m.quaternion.identity(); m2.add(govdeTunc(m)); n.add(m2); };
        // Smyrna: elinde zeytin dalı
        amazon(63, 0, 0.7, 0, 0, 1.12, [[-0.25, 0.93, 0.0], [-0.15, 0.82, 0.09]], [[0.24, 1.26, 0.05], [0.24, 1.5, 0.1]], 0.25, (n) => {
          sap(n, [0.24, 1.44, 0.1], [0.3, 1.86, 0.12], 0.009);
          for (let i = 0; i < 9; i++) { const y = IZ.kure(0.042, '#74803a', DUZ), u = i / 8; y.scale.set(1.7, 0.4, 0.75); y.rotation.z = i % 2 ? 0.7 : 2.4; g.add(koy(y, (0.255 + u * 0.05 + (i % 2 ? 0.055 : -0.055)) * 1.12, 0.7 + (1.56 + u * 0.32) * 1.12, 0.125)); }
        });
        amazon(64, -0.72, 0.28, 0.22, -0.5, 0.92, [[-0.27, 0.98, 0.08], [-0.33, 1.02, 0.27]], [[0.23, 0.92, -0.02], [0.17, 0.72, 0.05]], -0.3, (n) => { // yay
          n.add(govdeTunc(IZ.boru([[-0.34, 1.5, 0.14], [-0.35, 1.3, 0.29], [-0.345, 1.04, 0.31], [-0.35, 0.78, 0.29], [-0.34, 0.56, 0.14]], 0.013, T2, DUZ)), govdeTunc(IZ.boru([[-0.34, 1.5, 0.14], [-0.34, 1.03, 0.14], [-0.34, 0.56, 0.14]], 0.004, T2, DUZ)));
        });
        amazon(65, 0.72, 0.28, 0.22, 0.5, 0.92, [[-0.25, 0.93, 0.02], [-0.21, 0.79, 0.12]], [[0.27, 1.0, 0.08], [0.3, 1.14, 0.2]], 0.3, (n) => { // mızrak, yanında hilal kalkan
          sap(n, [0.3, 0, 0.215], [0.3, 1.66, 0.215], 0.012); n.add(koy(govdeTunc(IZ.koni(0.03, 0.14, 8, T2, DUZ)), 0.3, 1.66, 0.215));
          const p = new THREE.Shape(); p.absarc(0, 0, 0.21, Math.PI * 0.86, Math.PI * 2.14, false); p.quadraticCurveTo(0.1, 0.0, 0.0, 0.05); p.quadraticCurveTo(-0.1, 0.0, -0.188, 0.09);
          const m = govdeTunc(new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: 0.02, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 20 }))); m.rotation.y = -0.75; n.add(koy(m, -0.27, 0.72, 0.13)); m.rotation.y = -0.75;
        });
        amazon(66, 0, 0.28, -0.7, Math.PI, 0.92, [[-0.26, 0.96, 0.05], [-0.27, 1.02, 0.2]], [[0.25, 0.93, 0.0], [0.16, 0.84, 0.09]], 0.15, (n) => { // çift ağızlı balta
          sap(n, [-0.275, 0.5, 0.215], [-0.275, 1.5, 0.215], 0.013);
          const p = new THREE.Shape(); p.moveTo(-0.02, 0.05); p.quadraticCurveTo(-0.08, 0.06, -0.15, 0.13); p.quadraticCurveTo(-0.2, 0, -0.15, -0.13); p.quadraticCurveTo(-0.08, -0.06, -0.02, -0.05); p.lineTo(0.02, -0.05); p.quadraticCurveTo(0.08, -0.06, 0.15, -0.13); p.quadraticCurveTo(0.2, 0, 0.15, 0.13); p.quadraticCurveTo(0.08, 0.06, 0.02, 0.05);
          n.add(koy(govdeTunc(new THREE.Mesh(new THREE.ExtrudeGeometry(p, { depth: 0.02, bevelEnabled: false, curveSegments: 8 }))), -0.275, 1.4, 0.205));
        });
        // Anıtın önünde yan yana duran İzmirliler
        kisi(g, -0.42, 1.55, RENKLER[1], Math.PI); kisi(g, -0.1, 1.62, RENKLER[4], Math.PI); kisi(g, 0.22, 1.6, RENKLER[0], Math.PI); kisi(g, 0.54, 1.52, RENKLER[6], Math.PI);
      }
    };
    function halkaYatik(r, k, renk) { const h = halka(r, k, renk, DUZ, 12); h.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(h); return g; }

    // ---------- Öğeler: söz (kurgu, şaka) ve bilgi (doğrulanmış) ----------
    const k = yerKonum;
    const ogeler = [
      {
        id: 'gavur', ad: 'Gâvur İzmir, Güzel İzmir', yer: k('eski-smyrna-tepekule'), r: 1.75, boy: 3,
        soz: ['"Gâvur" derler, alınmayız. Bizde komşunun bayramı da bayramdır.', 'İki lakabımız var: biriyle gurur duyarız, ötekine bayılırız.', 'Adımı bir Amazon\'dan, lakabımı kızlarımdan aldım.'],
        bilgi: 'Eskiden bize "Gâvur İzmir" derlerdi; şehirde Rum, Ermeni, Yahudi ve Levantenler de yaşadığı için söylendiği anlatılır. Bu sözden utanmayız. Dili, dini, kökeni ve mezhebi ne olursa olsun herkesin birbirine saygıyla, bir arada yaşamasından gurur duyarız. Ama İzmir\'in kızları sayesinde aldığımız "Güzel İzmir" adını daha çok severiz.',
        ek: 'Efsaneye göre Smyrna adı bir Amazon\'dan gelir. Bayraklı\'daki Smyrna Meydanı\'nda Amazon heykelleri vardır; haritadaki anıt bizim çizimimiz.'
      },
      {
        id: 'gevrek', ad: 'Gevrek arabası', yer: k('saat-kulesi'), r: 1.05, boy: 1.5,
        soz: ['Simit mi? O kim, tanımıyoruz.', 'Saat kulesinin altında randevu, gevreğin başında buluşma.', 'Ortası delik ki gözün denizi görsün.'],
        bilgi: 'İzmir\'de simide gevrek denir. İzmir Gevreği 2021\'de coğrafi işaretle tescillendi.'
      },
      {
        id: 'kumru', ad: 'Kumrucu', yer: k('alsancak-gari'), r: 1.15, boy: 1.9,
        soz: ['Uçmaz, konmaz; elinden de düşmez.', 'Sıcak mı soğuk mu? Dostluklar burada sınanır.'],
        bilgi: 'İzmir Kumrusu 2017\'de coğrafi işaretle tescillenmiş bir sandviçtir.'
      },
      {
        id: 'boyoz', ad: 'Boyoz fırını', yer: k('kemeralti'), r: 1.5, boy: 1.7,
        soz: ['Yumurtası yoksa o kahvaltı değil, provadır.', 'Saat ona kadar boyoz, ondan sonra pişmanlık.'],
        bilgi: 'Boyoz, Osmanlı döneminden beri yapılır ve Sefarad mutfağının İzmir\'e katkısı olarak anılır; coğrafi işareti vardır.'
      },
      {
        id: 'bomba', ad: 'İzmir bombası', yer: k('celebi-bomba'), r: 1.3, boy: 1.5,
        soz: ['Adı bomba, kendisi barışçıl. Yalnız beyaz gömlekle gelmeyin.', 'Isırmadan önce öne eğil; tecrübe konuşuyor.', 'Yarısını sana ayırdım derler, inanma.'],
        bilgi: 'İzmir bombası, dışı ince ve çıtır, içi akışkan çikolata dolu bir kurabiyedir. Sıcakken, çikolatası akarken yenir. Ortaya çıktığı yer olarak Kıbrıs Şehitleri Caddesi\'nin ucundaki Çelebi bilinir; anlatılana göre bir aile dostunun ziyareti için doğaçlama yapılmıştır.'
      },
      {
        id: 'cigdem', ad: 'Çiğdem satıcısı', yer: k('karsiyaka-iskele'), r: 0.95, boy: 1.7,
        soz: ['Bir avuç dedin, külahın dibini gördün.', 'Çiçekçi değiliz ama çiğdemimiz taze.', 'Buçuk külah olur mu? Burada olur.'],
        bilgi: 'İzmir ağzında ay çekirdeğinin adı çiğdemdir. "35,5" ise Karşıyakalıların il plakası üzerinden şakasıdır.'
      },
      {
        id: 'lokma', ad: 'Lokma kuyruğu', yer: k('bostanli'), r: 1.75, boy: 1, kaydir: 1.4,
        soz: ['Kuyruğun sebebini sonra sorarsın, önce sıraya gir.', 'Önündeki teyze "iki kişiyiz" dedi, sekiz kişiler.'],
        bilgi: 'İzmir\'de vefat, mevlit ve anma günlerinde lokma döktürülür; sokaktan geçen herkese dağıtılır.'
      },
      {
        id: 'cim', ad: 'Kordon çimi ahalisi', yer: k('ataturk-aniti'), r: 0.42, boy: 0.5, serit: true,
        soz: ['Beş dakika oturacaktık, güneş battı.', 'Yerimizi tut dedi, bir saattir çimi tutuyoruz.', 'İmbat gelsin diye üşümeyi göze aldık.'],
        bilgi: 'İmbat, yazın denizden karaya esen serin rüzgârdır; sahili iç kesimlerden 1-2 °C serin tutar.'
      },
      {
        id: 'deniz', ad: 'Deniz', yer: k('cumhuriyet-agaci'), r: 0.45, boy: 0.7, kiyi: true,
        soz: ['Adres tarifi burada başlar: "Denizi sağına al."', 'Bakmak bedava, ayak sallamak da.', 'Denizi görmeyen gün, eksik gündür.'],
        bilgi: 'İzmirlilik araştırmasında "İzmir" deyince akla ilk gelenler en çok doğa ve iklimle ilgili (%54,6). Öne çıkan ilk kelime de deniz. (İZKA, saha çalışması 2022-2023)'
      },
      {
        id: 'ozgurluk', ad: 'Özgürlük', yer: k('cumhuriyet-agaci'), r: 0.75, boy: 3,
        soz: ['Kimse kimseye karışmaz, yalnız uçurtmaların ipi karışır.', 'Nasıl istersen öyle otur; çim herkesin.', 'Rüzgâr nereye, biz oraya.'],
        bilgi: 'Aynı araştırmada boyoz, Saat Kulesi ve Kordon\'un yanında bir kelime daha öne çıkıyor: özgürlük. (İZKA, saha çalışması 2022-2023)'
      },
      {
        id: 'kediler', ad: 'Balıkçı kedileri', yer: k('pasaport'), r: 0.45, boy: 0.6, kiyi: true,
        soz: ['Olta ondan, balık bizden sorulur.', 'Kova sayımı yapıldı: bir balık eksik, tanık yok.', 'Beş kişilik kurul, tek maddelik gündem: istavrit.'],
        bilgi: 'Kordon\'un atlı faytonları 2019\'da kaldırıldı, atlar Doğal Yaşam Parkı\'na alındı. Kediler görevde.'
      },
      {
        id: 'homeros', ad: 'Homeros\'un molası', yer: k('ege-perla'), r: 1.15, boy: 1.7,
        soz: ['Destanı yazdım, şimdi taksi bekliyorum.', 'Söyle ey tanrıça, bu ışık kaç dakikada yeşil olur?'],
        bilgi: 'Homeros\'a "Meles\'in oğlu" anlamında Melesigenes denirdi. Meles\'in hangi dere olduğu tartışmalı; bu anıt bizim kurgumuz.'
      },
      {
        id: 'nazar', ad: 'Koca nazar boncuğu', yer: k('bahribaba-parki'), r: 1.25, boy: 3,
        soz: ['Maşallah diyen geçsin, demeyen iki kere geçsin.', 'Bu boyda boncuğa bu boyda göz gerekir.'],
        bilgi: 'Cam nazar boncuğu Kemalpaşa\'nın Nazarköy ve Menderes\'in Görece köylerinde ustalarca yapılır. Bu koca boncuk ise hayalî.'
      }
    ];
    const sabit = new THREE.Group(), dumanlar = [];
    ogeler.forEach((o) => {
      // Rıhtım öğeleri çim şeridine ya da su kenarına, ötekiler en yakın boş alana
      const y = o.serit ? seritte(o.yer, 2.5, 1.25, 0.3) : o.kiyi ? seritte(o.yer, 0.75, 0.6, 0.65) : yerBul(o.yer[0], o.yer[1], o.r);
      if (!y) return;
      const g = new THREE.Group();
      SAHNE[o.id](g);
      if (o.kaydir) g.children.forEach((c) => { c.position.z -= o.kaydir; });
      g.position.copy(D(y[0], y[1], o.serit ? 0.02 : 0.04));
      g.rotation.y = o.serit || o.kiyi ? denizYonu(y[0], y[1], 4) : y[2];
      sabit.add(g);
      if (g.userData.tunc) { const t = g.userData.tunc; t.position.copy(g.position); t.rotation.copy(g.rotation); t.name = 'amazonlar'; IZ.birlestirTunc(t); scene.add(t); } // tunç figürlerin malzemesi ayrıdır
      o.yon = g.rotation.y;
      o.nokta = g.position.clone().setY(o.boy / 2);
      o.yaricap = Math.max(o.r, o.boy / 2, o.serit ? 1.6 : 0);
      g.updateMatrixWorld();
      if (o.id === 'lokma') dumanlar.push(new THREE.Vector3(-0.45, 0.6, -o.kaydir).applyMatrix4(g.matrixWorld));
      if (o.id === 'boyoz') dumanlar.push(new THREE.Vector3(0.32, 1.65, -0.25).applyMatrix4(g.matrixWorld));
      if (o.id === 'kumru') dumanlar.push(new THREE.Vector3(0.45, 0.65, 0).applyMatrix4(g.matrixWorld));
    });
    // Kıyıdan içeri belirli uzaklıktaki şerit; yan taraflara da yer kalsın (boy: yarım uzunluk)
    function seritte(yer, ic, boy, lambaPayi) {
      for (let d = 2; d < 24; d += 0.4) for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2, x = yer[0] + Math.cos(a) * d, y = yer[1] + Math.sin(a) * d;
        if (araziKodu(x, y) === 0 || araziKodu(x, y) === 11) continue;
        const ry = denizYonu(x, y, 4), nx = Math.sin(ry), ny = -Math.cos(ry), uy = nx, ux = -ny;
        const suya = (px, py) => { let s = 0; while (s < 5 && araziKodu(px + nx * s, py + ny * s)) s += 0.05; return s; };
        if (konanlar.some((q) => Math.hypot(x - q.x, y - q.y) < q.r + boy + 0.3)) continue;
        if (![-1, 0, 1].every((s) => Math.abs(suya(x + ux * s * boy, y + uy * s * boy) - ic) < 0.32)) continue;
        const engel = (px, py, r) => agaclar.some((q) => Math.hypot(px - q.x, py - q.y) < r + 0.12) || lambalar.some((l) => Math.hypot(px - l.x, py + l.z) < lambaPayi) ||
          yerKutulari.some(({ kutu: q }) => px > q.min.x - r && px < q.max.x + r && -py > q.min.z - r && -py < q.max.z + r) || (COG.iskeleler || []).some((q) => Math.hypot(px - q.x, py - q.y) < 3.5);
        let uygun = true;
        for (let s = -boy; s <= boy + 0.01 && uygun; s += 0.4) { const yol = enYakinYol(x + ux * s, y + uy * s); if ((yol && yol.d < 0.3) || engel(x + ux * s, y + uy * s, 0.26)) uygun = false; }
        if (uygun) { konanlar.push({ x, y, r: boy }); return [x, y]; }
      }
      return null;
    }
    sabit.traverse((o) => { if (o.isMesh) o.castShadow = !o.material.userData.guc && o.material !== camMat; });
    topla(sabit);
    sabit.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    scene.add(sabit);

    // ---------- Duman ----------
    const TANE = 9;
    const zaman = { value: 0 }, gece = { value: 0 };
    const dumanGeo = new THREE.BufferGeometry();
    dumanGeo.setAttribute('position', new THREE.Float32BufferAttribute(dumanlar.flatMap((d) => Array.from({ length: TANE }, () => d.toArray()).flat()), 3));
    dumanGeo.setAttribute('faz', new THREE.Float32BufferAttribute(dumanlar.flatMap((_, j) => Array.from({ length: TANE }, (__, i) => i / TANE + j * 0.37)), 1));
    const duman = new THREE.Points(dumanGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: zaman, gece },
      vertexShader: `attribute float faz; uniform float t; varying float vA;
        void main(){ float u = fract(faz + t * .16); vA = sin(u * 3.1416) * .3; vec3 p = position + vec3(u * u * .5 + sin(faz * 40.) * .05, u * 1.1, sin(faz * 23. + u * 4.) * .08);
        vec4 m = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(60., (.12 + u * .3) * projectionMatrix[1][1] * 420. / -m.z); }`,
      fragmentShader: 'uniform float gece; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(.93), vec3(.3, .32, .38), gece), vA * smoothstep(1., .1, d)); }'
    }));
    duman.frustumCulled = false;
    if (dumanlar.length) scene.add(duman);

    // ---------- Gece görünenler: iki Nemesis ve körfezin ışıklı kızı ----------
    const isilti = (renk, guc, kuyruk) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: zaman, gece, renk: { value: new THREE.Color(renk) }, guc: { value: guc }, kuyruk: { value: kuyruk || 0 } },
      vertexShader: 'uniform float t, kuyruk; varying vec3 vN; varying vec3 vG; varying float vY; void main(){ vec3 p = position; p.y += sin(t * 4.5 + p.x * 1.5) * .34 * kuyruk * (1. - smoothstep(-3.2, -.5, p.x)); vec4 m = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vG = normalize(-m.xyz); vY = position.y; gl_Position = projectionMatrix * m; }',
      fragmentShader: `uniform vec3 renk; uniform float t, gece, guc, kuyruk; varying vec3 vN; varying vec3 vG; varying float vY;
        void main(){ float k = pow(1. - abs(dot(normalize(vN), normalize(vG))), 1.6); float dalga = .82 + .18 * sin(vY * 5. - t * 1.3);
        gl_FragColor = vec4(renk * (.16 + k) * dalga * guc * gece * (kuyruk > 0. ? smoothstep(-.5, .1, vY) : smoothstep(-.1, .7, vY)), 1.); }`
    });
    // Birleşik tek ağ: parçalar IZ.birlestir ile toplanır, malzemesi ışıltıyla değişir
    function ruhAgi(g, mat) {
      const m = topla(g).children[0];
      m.material = mat;
      m.castShadow = m.receiveShadow = false;
      m.visible = false;
      return m;
    }
    const tul = '#ffffff';
    function nemesis(g, x, ry, yon) {
      const n = new THREE.Group();
      const etek = IZ.torna([[0.02, 0], [0.62, 0], [0.5, 0.7], [0.32, 1.5], [0.3, 1.8], [0.4, 2.2], [0.36, 2.45], [0.12, 2.6], [0.1, 2.75]], 18, tul, DUZ);
      etek.scale.z = 0.72;
      n.add(etek, koy(IZ.kure(0.2, tul, DUZ), 0, 2.72, 0), koy(IZ.torna([[0.2, 0], [0.24, 0.05], [0.2, 0.2], [0.17, 0.2]], 14, tul, DUZ), 0, 2.98, 0));
      // Kanatlar, birinde ölçü çubuğu, ötekinde dizgin
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), IZ.mat(tul, DUZ)); t.scale.set(0.2, 1.25 - i * 0.2, 0.1); t.rotation.z = s * (0.3 + i * 0.28); n.add(koy(t, s * (0.45 + i * 0.19), 1.75 - i * 0.16, -0.24)); }
      n.add(IZ.boru([[-0.34, 2.32, 0], [-0.5, 1.9, 0.2], [-0.2, 2.1, 0.42]], 0.075, tul, DUZ), IZ.boru([[0.34, 2.32, 0], [0.62, 1.9, 0.12], [0.78, 1.72, 0.36]], 0.075, tul, DUZ));
      n.add(yon > 0 ? koy(IZ.silindir(0.03, 0.03, 1.5, 6, tul, DUZ), 0.78, 1.0, 0.36) : IZ.boru([[0.78, 1.72, 0.36], [0.86, 1.2, 0.4], [0.7, 0.9, 0.4], [0.58, 1.3, 0.38]], 0.025, tul, DUZ));
      g.add(koy(n, x, 0, 0, ry));
    }
    const kk = k('kadifekale'), kale = yerKutulari.find((q) => q.y.veri.id === 'kadifekale').kutu, nemG = new THREE.Group();
    nemesis(nemG, -1.25, 0.25, 1); nemesis(nemG, 1.25, -0.25, -1);
    const nemesisler = ruhAgi(nemG, isilti('#8fb6ff', 1.15));
    nemG.position.set(kk[0], kale.max.y - 1.1, -kk[1]);
    nemG.rotation.y = denizYonu(kk[0], kk[1], 60);
    nemG.scale.setScalar(1.6);
    scene.add(nemG);

    const kizG = new THREE.Group();
    // Yüzen gövde: +x ileri. Göğüs sudan çıkar, saçlar geriye akar, kuyruk arkada uzanır
    const Kz = IZ.heykel(67);
    Kz.zincir([[0.36, 0.98, 0, 0.25], [0.08, 0.68, 0, 0.21], [-0.2, 0.4, 0, 0.23], [-0.6, 0.14, 0, 0.31], [-1.15, 0, 0, 0.29], [-1.8, 0, 0, 0.21], [-2.4, 0.14, 0, 0.13], [-2.95, 0.38, 0, 0.07]], 0.12, [1, 1, 1.12]);
    Kz.boru([0.46, 1.16, 0], [0.58, 1.42, 0], 0.09, 0.085, 0.06).boru([0.64, 1.6, 0], [0.7, 1.52, 0], 0.19, 0.15, 0.05, [1, 1.12, 0.9]).boru([0.85, 1.55, 0], [0.86, 1.53, 0], 0.025, 0.03, 0.03);
    // Kollar: biri ileri uzanır, öteki suyu geriye iter
    Kz.zincir([[0.38, 1.04, 0.27, 0.095], [0.82, 0.84, 0.46, 0.07], [1.34, 0.95, 0.4, 0.05], [1.52, 0.97, 0.38, 0.045]], 0.05).zincir([[0.38, 1.04, -0.27, 0.095], [0.12, 0.62, -0.55, 0.07], [-0.3, 0.36, -0.7, 0.05], [-0.46, 0.33, -0.72, 0.045]], 0.05);
    for (const [z, y, u] of [[0, 0.16, 1], [0.12, 0.05, 0.86], [-0.12, 0.05, 0.92], [0.2, -0.08, 0.7], [-0.2, -0.08, 0.72]]) Kz.zincir([[0.62, 1.7, z * 0.5, 0.13], [0.36, 1.66 + y * 0.3, z, 0.13], [0.36 - 0.55 * u, 1.36 + y, z * 1.4, 0.1], [0.36 - 1.1 * u, 1.18 + y, z * 1.9, 0.06], [0.36 - 1.55 * u, 1.22 + y, z * 2.3, 0.02]], 0.05);
    // Çatal kuyruk yüzgeci ve sırt yüzgeci
    for (const q of [-1, 1]) Kz.zincir([[-2.9, 0.36, q * 0.04, 0.1], [-3.2, 0.5, q * 0.34, 0.15], [-3.5, 0.62, q * 0.68, 0.11], [-3.78, 0.68, q * 0.92, 0.03]], 0.06, [1.35, 0.32, 1]);
    const kiz = Kz.ag(0.045, [-4, -0.5, -1.15, 1.7, 2.05, 1.15], ['#ffffff', '#ffffff', '#ffffff'].map((q) => new THREE.Color(q)), 4200);
    kiz.material = isilti('#59f0cf', 1.25, sakin ? 0.001 : 1);
    kiz.castShadow = kiz.receiveShadow = kiz.visible = false;
    kizG.add(kiz);
    // Suda yakamoz halkası
    const hale = new THREE.Mesh(new THREE.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: zaman, gece, acik: { value: 1 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float t, gece, acik; varying vec2 vU;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
        void main(){ float d = length(vU), dal = .5 + .5 * sin(d * 24. - t * 1.6); vec2 q = floor(vU * 46.); float pir = step(.955, h(q)) * smoothstep(.45, .1, length(fract(vU * 46.) - .5)) * (.5 + .5 * sin(t * 2.4 + h(q + 7.) * 40.));
        gl_FragColor = vec4(vec3(.16, .8, .72) * gece * acik * smoothstep(1., .05, d) * (.16 + .16 * dal * (1. - d) + pir * .9), 1.); }`
    }));
    hale.visible = false;
    let kizYer = [-45, 34];
    for (let d = 0; d < 40; d += 2) { // çevresi 9 birim açık su olan en yakın yer
      const i = [...Array(16).keys()].find((j) => { const x = -45 + Math.cos(j * 0.3927) * d, y = 34 + Math.sin(j * 0.3927) * d; return [...Array(12).keys()].every((n) => !araziKodu(x + Math.cos(n * 0.5236) * 9, y + Math.sin(n * 0.5236) * 9)); });
      if (i !== undefined) { kizYer = [-45 + Math.cos(i * 0.3927) * d, 34 + Math.sin(i * 0.3927) * d]; break; }
    }
    kizG.scale.setScalar(1.35);
    scene.add(kizG, hale);
    // Deniz kızı gibi gezer: açık suda hedeften hedefe yüzer, arada sıçrar, arada dalıp başka yerden çıkar
    const acikSu = (x, y, pay) => x > KX0 + 14 && x < KX1 - 14 && y > KY0 + 14 && y < KY1 - 14 && [...Array(8).keys()].every((n) => !araziKodu(x + Math.cos(n * 0.7854) * pay, y + Math.sin(n * 0.7854) * pay));
    const yuzen = { x: kizYer[0], y: kizYer[1], yon: 0.6, hedef: null, evre: 'yuz', t: 0, sure: 14, derin: 0, egim: 0, sicra: 0 };
    function rotaSec() {
      let yedek = null;
      for (let i = 0; i < 60; i++) {
        const a = yuzen.yon + (Math.random() - 0.5) * (i < 35 ? 2.6 : 6.28), u = 14 + Math.random() * 34, n = Math.ceil(u / 2);
        let k = 1;
        while (k <= n && acikSu(yuzen.x + Math.cos(a) * u * k / n, yuzen.y + Math.sin(a) * u * k / n, 5)) k++;
        if (k > n) return [yuzen.x + Math.cos(a) * u, yuzen.y + Math.sin(a) * u];
        if (k > 3 && !yedek) yedek = [yuzen.x + Math.cos(a) * u * (k - 2) / n, yuzen.y + Math.sin(a) * u * (k - 2) / n];
      }
      return yedek || kizYer.slice();
    }
    function yuzdur(dt, secili) {
      const y = yuzen, fark = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      y.t += dt;
      if (vapur && y.evre === 'yuz' && Math.hypot(vapur.array[12] - y.x, -vapur.array[14] - y.y) < 9) { y.evre = 'dal'; y.t = 0; y.sure = 6; } // vapura yol verir
      else if (secili && y.evre === 'dal') { y.evre = 'yuz'; y.t = 0; y.sure = 12; }
      else if (y.t > y.sure) {
        y.t = 0;
        if (y.evre === 'yuz' && (secili || Math.random() < 0.5)) { y.evre = 'sicra'; y.sure = 2.1; } else if (y.evre === 'yuz') { y.evre = 'dal'; y.sure = 6 + Math.random() * 6; } else { y.evre = 'yuz'; y.sure = 9 + Math.random() * 9; }
      }
      if (!y.hedef || Math.hypot(y.hedef[0] - y.x, y.hedef[1] - y.y) < 6) y.hedef = rotaSec();
      const dalgin = y.evre === 'dal', hiz = dalgin ? 4.6 : y.evre === 'sicra' ? 3.4 : secili ? 1.3 : 2.1;
      const onu = acikSu(y.x + Math.cos(y.yon) * 4, y.y + Math.sin(y.yon) * 4, 2.5);
      if (!onu && !y.dar) y.hedef = rotaSec();
      y.dar = !onu;
      const don = fark(Math.atan2(y.hedef[1] - y.y, y.hedef[0] - y.x) - y.yon), enCok = dt * (onu ? (dalgin ? 1.3 : 0.7) : 3);
      y.yon += THREE.MathUtils.clamp(don, -enCok, enCok);
      const nx = y.x + Math.cos(y.yon) * hiz * dt, ny = y.y + Math.sin(y.yon) * hiz * dt;
      if (acikSu(nx, ny, 2)) { y.x = nx; y.y = ny; }
      const yaklas = Math.min(1, dt * 1.7), q = y.evre === 'sicra' ? y.t / y.sure : 0;
      y.derin += ((dalgin ? 4.6 : 0) - y.derin) * yaklas;
      y.sicra = Math.sin(q * Math.PI) * 3;
      const egim = y.evre === 'sicra' ? 0.8 - q * 1.7 : dalgin && y.t < 2 ? -0.8 : Math.sin(zaman.value * 1.6) * 0.09;
      y.egim += (egim - y.egim) * Math.min(1, dt * 5);
      kizG.position.set(y.x, -0.75 + Math.sin(zaman.value * 1.6) * 0.16 - y.derin + y.sicra, -y.y);
      kizG.rotation.set(0, y.yon, y.egim);
      hale.material.uniforms.acik.value = Math.max(0, 1 - y.derin / 2.2);
    }

    // ---------- Vapurun ardında gevrek kapan martılar ----------
    const MARTI = 8, ATIS = 3;
    const mg = new THREE.Group();
    const mb = IZ.torna([[0, 0], [0.03, 0.05], [0.075, 0.2], [0.08, 0.32], [0.045, 0.45], [0.048, 0.52], [0, 0.57]], 7, '#f4f4f0', DUZ); mb.rotation.z = -Math.PI / 2;
    const gaga = IZ.koni(0.017, 0.07, 4, '#dba032', DUZ); gaga.rotation.z = -Math.PI / 2;
    const kuyruk = IZ.kutu(0.14, 0.012, 0.12, '#e6e6e0', DUZ);
    mg.add(koy(mb, -0.28, 0, 0), koy(gaga, 0.28, 0, 0), koy(kuyruk, -0.32, 0, 0));
    topla(mg);
    const kanat = new THREE.BufferGeometry(); // omuzdan uca: gri, ucu siyah
    kanat.setAttribute('position', new THREE.Float32BufferAttribute([0.1, 0, 0, -0.08, 0, 0, 0.13, 0.05, 0.3, -0.06, 0.05, 0.3, 0.02, 0.02, 0.6, -0.07, 0.02, 0.56, -0.1, 0, 0.72], 3));
    kanat.setAttribute('color', new THREE.Float32BufferAttribute([0.62, 0.66, 0.69, 0.75, 0.77, 0.78, 0.62, 0.66, 0.69, 0.75, 0.77, 0.78, 0.4, 0.43, 0.45, 0.6, 0.62, 0.63, 0.04, 0.04, 0.05], 3));
    kanat.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
    kanat.computeVertexNormals();
    const toplu = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
    const govdeler = toplu(mg.children[0].geometry, IZ.duzMalzeme(), MARTI);
    const kanatlar = toplu(kanat, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 }), MARTI * 2);
    const gm = new THREE.Group(); gm.add(gevrekHalka(false)); topla(gm); gm.children[0].geometry.translate(0, -0.19, 0);
    const atilan = toplu(gm.children[0].geometry, IZ.duzMalzeme(), ATIS);
    // Vapurlar: tek örnekli, su kotunda duran uzun taşıtlar (js/tasitlar.js filoları)
    let vapur = null;
    const vk = new THREE.Vector3(), vOnce = new THREE.Vector3(), vYon = new THREE.Vector3(1, 0, 0), vOlc = new THREE.Vector3();
    function vapurBul() {
      scene.children.forEach((o) => {
        if (vapur || !o.isInstancedMesh || o.instanceMatrix.count !== 1) return;
        const e = o.instanceMatrix.array;
        if (e[13] > -0.3 || e[13] < -1.5) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        if (o.geometry.boundingBox.getSize(vOlc).x > 3.5) vapur = o.instanceMatrix;
      });
      if (vapur) vOnce.fromArray(vapur.array, 12);
    }
    const kukla = new THREE.Object3D(), ust = new THREE.Object3D();
    ust.rotation.order = 'YXZ';
    ust.add(kukla);
    const martiOge = { id: 'marti', ad: 'Vapur martıları', nokta: new THREE.Vector3(0, -50, 0), yaricap: 1.7, boy: 3.4, soz: ['Gevreği at, kolunu geri çek.', 'Bilet almadık, ikrama geldik.', 'Susamlısını ben kaparım, sade olan kuzene.'], bilgi: 'Vapurdan martıya gevrek atmak körfez geçişinin sevilen alışkanlığıdır; martının sağlığı için azı karar.' };
    function martiGuncelle(dt, t) {
      if (!vapur) { vapurBul(); if (!vapur) return; }
      vk.fromArray(vapur.array, 12);
      vOlc.copy(vk).sub(vOnce).setY(0);
      vOnce.copy(vk);
      if (vOlc.length() > 0.004) vYon.lerp(vOlc.normalize(), Math.min(1, dt * 1.2)).normalize();
      martiOge.nokta.copy(vk).addScaledVector(vYon, -3.6).setY(2.1);
      const gor = camera.position.distanceToSquared(martiOge.nokta) < 150 * 150;
      govdeler.visible = kanatlar.visible = gor;
      atilan.visible = gor && !sakin;
      if (!gor) return;
      const aci = Math.atan2(-vYon.z, vYon.x), yanX = -vYon.z, yanZ = vYon.x, s = sakin ? 0 : t;
      for (let i = 0; i < MARTI; i++) {
        const geri = 2.7 + (i % 4) * 0.62 + Math.sin(s * 0.5 + i * 1.9) * 0.5, yan = Math.sin(s * 0.37 + i * 2.3) * (0.7 + (i % 3) * 0.5), y = 1.5 + (i % 3) * 0.55 + Math.sin(s * 0.9 + i * 1.3) * 0.3;
        ust.position.set(vk.x - vYon.x * geri + yanX * yan, y, vk.z - vYon.z * geri + yanZ * yan);
        ust.rotation.set(Math.cos(s * 0.37 + i * 2.3) * 0.35, aci - Math.cos(s * 0.37 + i * 2.3) * 0.3, Math.cos(s * 0.9 + i * 1.3) * 0.15);
        ust.scale.setScalar(0.85);
        ust.updateMatrixWorld(true);
        govdeler.setMatrixAt(i, ust.matrixWorld);
        const cirp = 0.12 + Math.sin(s * (8 + i % 3) + i * 1.7) * (sakin ? 0 : 0.5) * THREE.MathUtils.smoothstep(Math.sin(s * 0.6 + i), -0.4, 0.4);
        for (const yon of [0, 1]) {
          kukla.position.set(0.04, 0.03, yon ? 0.03 : -0.03);
          kukla.rotation.set(yon ? -cirp : cirp, 0, 0);
          kukla.scale.set(1, 1, yon ? 1 : -1);
          kukla.updateMatrixWorld(true);
          kanatlar.setMatrixAt(i * 2 + yon, kukla.matrixWorld);
        }
      }
      govdeler.instanceMatrix.needsUpdate = kanatlar.instanceMatrix.needsUpdate = true;
      if (sakin) return;
      ust.rotation.set(0, 0, 0);
      for (let i = 0; i < ATIS; i++) { // kıçtan havaya atılan gevrekler tepe noktasını geçince kapılır
        const u = (t * 0.42 + i / ATIS) % 1, w = Math.min(1, u / 0.75);
        ust.position.set(vk.x - vYon.x * (1.8 + w * 1.7) + yanX * (i - 1) * w * 0.7, 0.9 + w * 2.7 - w * w * 1.7, vk.z - vYon.z * (1.8 + w * 1.7) + yanZ * (i - 1) * w * 0.7);
        ust.rotation.set(t * 5 + i, t * 3, 0);
        ust.scale.setScalar(u < 0.75 ? 0.62 : 0.0001);
        ust.updateMatrixWorld(true);
        atilan.setMatrixAt(i, ust.matrixWorld);
      }
      atilan.instanceMatrix.needsUpdate = true;
    }

    ogeler.push(martiOge,
      { id: 'nemesis', ad: 'Pagos\'un iki Nemesis\'i', gece: true, yon: nemG.rotation.y, nokta: nemG.position.clone().add(new THREE.Vector3(0, 2.6, 0)), yaricap: 3, boy: 5.6, soz: ['Biri "kur" dedi, öteki "park yerini unutma" dedi.', 'Rüyana gireriz ama randevuyla.'], bilgi: 'Efsaneye göre Büyük İskender Pagos\'ta bir çınarın altında uyurken rüyasında iki Nemesis ona yeni Smyrna\'yı kurmasını söyledi (Pausanias).' },
      { id: 'kiz', ad: 'Körfezin ışıklı kızı', gece: true, nokta: new THREE.Vector3(), yaricap: 3, boy: 3.6, soz: ['Son vapuru kaçırdım, yüzerek geçiyorum.', 'Fotoğrafımı çekme, saçım yakamoz içinde.'], bilgi: 'Bu deniz kızı bizim uydurmamız. Yakamoz ise gerçek: denizdeki tek hücreli canlılar geceleri mavi yeşil ışık saçar.' });
    const acikOgeler = ogeler.filter((o) => o.nokta), kizO = ogeler[ogeler.length - 1];

    // ---------- Baloncuk ve küçük tabelalar ----------
    const yap = (ad, sinif, ana, yazi) => { const e = document.createElement(ad); e.className = sinif; if (yazi) e.textContent = yazi; if (ana) ana.appendChild(e); return e; };
    const balon = yap('section', 'izmirliBalon panel', null);
    balon.hidden = true;
    balon.setAttribute('aria-live', 'polite');
    const baslik = yap('b', 'izmirliAd', balon), kapa = yap('button', 'izmirliKapat', balon, '×'), sozY = yap('p', 'izmirliSoz', balon), bilgiY = yap('p', 'izmirliBilgi', balon), siradaki = yap('button', 'izmirliSiradaki', balon, 'Başka ne var?');
    kapa.type = siradaki.type = 'button';
    kapa.setAttribute('aria-label', 'Kapat');
    document.body.appendChild(balon);
    const katman = document.getElementById('etiketler');
    acikOgeler.forEach((o) => {
      o.etiket = yap('button', 'izmirliEtiket', katman, o.ad);
      o.etiket.type = 'button';
      o.etiket.tabIndex = -1; // klavyeyle "Başka ne var?" ile gezilir
      o.etiket.hidden = true;
      o.gen = o.ad.length * 6.6 + 18;
      o.etiket.addEventListener('click', () => ac(o));
      o.sira = 0;
    });
    let acik = null, ucus = null, geriOdak = null;
    const gorunur = (o) => !o.gece || gece.value > 0.35;
    function ac(o) {
      if (!acik) geriOdak = document.activeElement;
      acik = o;
      baslik.textContent = o.ad;
      sozY.textContent = o.soz[o.sira++ % o.soz.length];
      bilgiY.textContent = o.bilgi;
      balon.hidden = false;
      balonYerlestir();
    }
    function kapat() {
      if (!acik) return;
      const icerde = balon.contains(document.activeElement);
      acik = null;
      balon.hidden = true;
      if (icerde && geriOdak && geriOdak.isConnected) geriOdak.focus({ preventScroll: true });
    }
    kapa.addEventListener('click', kapat);
    // Öğeye ön yüzünden, biraz yukarıdan bakar
    function goster(o) {
      IZ.sahne.turDurdur();
      IZ.sahne.kartiKapat();
      const yon = camera.position.clone().sub(controls.target).setY(0).normalize();
      if (o.yon !== undefined) yon.set(Math.sin(o.yon + 0.35), 0, Math.cos(o.yon + 0.35));
      yon.y = 0.7; yon.normalize();
      ucus = { t: 0, n0: controls.target.clone(), k0: camera.position.clone(), yon, o, u: Math.max(10, 6 + o.boy * 3) };
      ac(o);
    }
    siradaki.addEventListener('click', () => { const l = acikOgeler.filter(gorunur); goster(l[(l.indexOf(acik) + 1) % l.length]); });
    // Escape önce baloncuğu kapatır, açık bilgi kartına dokunmaz
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && acik) { kapat(); e.stopPropagation(); } }, true);
    ['pointerdown', 'wheel'].forEach((a) => window.addEventListener(a, (e) => { if (!(e.target instanceof Node && balon.contains(e.target))) ucus = null; }, { capture: true, passive: true }));

    const v = new THREE.Vector3(), W = () => window.innerWidth, H = () => window.innerHeight;
    function izdus(o, y) { v.copy(o.nokta); v.y += y; v.project(camera); return v.z < 1 && { x: (v.x + 1) / 2 * W(), y: (1 - v.y) / 2 * H() }; }
    function balonYerlestir() {
      const p = izdus(acik, acik.boy / 2 + 0.3), w = balon.offsetWidth, h = balon.offsetHeight;
      if (!p || p.x < -60 || p.x > W() + 60 || p.y < -60 || p.y > H() + 160) { if (!ucus) kapat(); return; }
      const ustte = p.y - h - 14 > 64, x = THREE.MathUtils.clamp(p.x - w / 2, 10, W() - w - 10);
      const alt = ustte ? p : izdus(acik, -acik.boy / 2) || p, y = THREE.MathUtils.clamp(ustte ? p.y - h - 14 : alt.y + 14, 10, H() - h - 10);
      balon.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      balon.style.setProperty('--uc', THREE.MathUtils.clamp(p.x - x, 18, w - 18).toFixed(1) + 'px');
      balon.classList.toggle('altta', !ustte);
    }
    // Tabelalar yalnız yakından görünür ve yer adlarının üstüne binmez
    function tabelalar(oyunda) {
      const yerler = IZ.sahne.yerler, yatan = [];
      acikOgeler.forEach((o) => {
        let p = !oyunda && o !== acik && gorunur(o) && !o.dalgin && camera.position.distanceTo(o.nokta) < (o.gece ? 130 : 62) && izdus(o, o.boy / 2 + 0.25);
        if (p) {
          const b = [p.x - o.gen / 2, p.y - 24, p.x + o.gen / 2, p.y], carp = (x0, y0, x1, y1) => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1];
          if (p.x < 0 || p.x > W() || p.y < 0 || p.y > H() || yatan.some((q) => carp(...q)) || yerler.some((q) => q.acik && carp(q.ex - q.gen / 2, q.ey - (q.veri.kucuk ? 20 : 38), q.ex + q.gen / 2, q.ey))) p = null;
          else yatan.push(b);
        }
        if (o.etiket.hidden !== !p) o.etiket.hidden = !p;
        if (p) o.etiket.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(-50%,-100%)';
      });
    }

    // Tıklama kancası: ışın bir öğeye değiyor ve önünde yapı yoksa baloncuğu açar, true döndürür
    const kure = new THREE.Sphere(), carpan = new THREE.Vector3();
    function tikla(isin) {
      let en = Infinity, bulunan = null;
      acikOgeler.forEach((o) => {
        if (!gorunur(o) || o.dalgin) return;
        kure.set(o.nokta, o.yaricap);
        if (!isin.ray.intersectSphere(kure, carpan)) return;
        const d = carpan.distanceTo(isin.ray.origin);
        if (d < en && d < (o.gece ? 200 : 95)) { en = d; bulunan = o; }
      });
      if (bulunan) {
        const onde = isin.intersectObjects(IZ.sahne.yerler.filter((y) => y.grup.visible).map((y) => y.grup), true)[0];
        if (onde && onde.distance < en - 0.2) bulunan = null;
      }
      if (bulunan) ac(bulunan); else kapat();
      return !!bulunan;
    }

    return {
      ogeler: acikOgeler, tikla, ac, kapat, goster, gorunur,
      guncelle(dt, t, isik) {
        zaman.value = sakin ? 0 : t;
        gece.value = isik;
        const karanlik = isik > 0.05;
        nemesisler.visible = kiz.visible = hale.visible = karanlik;
        if (karanlik) {
          if (sakin) kizG.position.set(kizYer[0], -0.75, -kizYer[1]); else yuzdur(Math.min(dt, 0.1), acik === kizO);
          hale.position.set(kizG.position.x, -0.36, kizG.position.z);
          // Baloncuğu açıkken kamera onu izler
          if (acik === kizO && !ucus) { v.set(kizG.position.x - kizO.nokta.x, 0, kizG.position.z - kizO.nokta.z); camera.position.add(v); controls.target.add(v); }
          kizO.nokta.set(kizG.position.x, 1, kizG.position.z);
          kizO.dalgin = yuzen.derin > 1.4;
          nemG.position.y = kale.max.y - 1.1 + Math.sin(zaman.value * 0.6) * 0.12;
        }
        martiGuncelle(dt, t);
        const s = IZ.sahne, oyunda = !s || s.oyunAktif || s.kameraSerbest;
        if (oyunda) { ucus = null; kapat(); }
        if (ucus) {
          ucus.t = Math.min(1, ucus.t + dt / (sakin ? 0.01 : 1.2));
          const q = ucus.t * ucus.t * (3 - 2 * ucus.t);
          controls.target.lerpVectors(ucus.n0, v.copy(ucus.o.nokta).setY(Math.max(0, ucus.o.nokta.y)), q);
          camera.position.lerpVectors(ucus.k0, v.addScaledVector(ucus.yon, ucus.u), q);
          if (ucus.t >= 1) ucus = null;
        }
        if (acik) balonYerlestir();
        if (s) tabelalar(oyunda);
      }
    };
  };
})();
