// Şehir hikâyeleri: 1) bilgi kartındaki "Hikâyesi" bölümü ve sesli rehber, 2) taksideki bölümlü yolcu hikâyeleri.
// Yer hikâyelerindeki tarih ve adlar js/veri.js'teki doğrulanmış açıklamalara dayanır; söylence olan, söylence diye anlatılır.
// Taksideki kişiler ve olaylar kurgudur. Anlatımların ses dosyaları ses/rehber/ klasöründedir (yapay ses). Hikâyeler araclar/rehber_sesi.py, öteki yerlerin açıklamaları araclar/rehber_aciklama_sesi.py ile üretilir.
(function () {
  const IZ = (window.IZ = window.IZ || {});

  IZ.HIKAYE = {
    'saat-kulesi': 'İzmir\'de "Nerede buluşalım?" diye sorulmaz, cevap bellidir: Saat Kulesi\'nin altında. Bu zarif kule 1901 yılının ilk eylül gününde açıldı. Depremler gördü, yaralandı, onarıldı; ama meydanda bekleyenleri hiç yalnız bırakmadı. Geç kalan olursa kızmayın. Denize dönün, biraz imbat dinleyin.',
    asansor: 'Aşağıda Mithatpaşa Caddesi, yukarıda yamacın evleri; arada tam yüz elli beş basamak. 1907\'de Nesim Levi Bayraklıoğlu buraya bir asansör yaptırdı. Önce buharla çalıştı, sonra suyla, en son elektrikle. Yukarı çıkınca acele etmeyin. Güneş körfeze inerken bütün şehir bir anlığına susar.',
    kemeralti: 'Anafartalar Caddesi\'nin neden böyle kıvrıldığını hiç merak ettiniz mi? Çünkü siz aslında eski bir kıyıda yürüyorsunuz. Bir zamanlar burada iç liman vardı. Liman doldu, gemilerin yerini hanlar, tezgâhlar aldı. Ama cadde denizi unutmadı; hâlâ onun kıyısından dolanıyor.',
    kizlaragasi: 'Kervanlar gelir, yükler aşağıya iner, yolcular yukarıda uyurdu. Hacı Beşir Ağa bu hanı 1744\'te yaptırdığında liman hemen yakındaydı. Liman doldu, kervanlar bitti, han yoruldu; sonra yeniden ayağa kaldırıldı. Bugün avlusunda bir Türk kahvesi söyleyin. Üç yüz yıla yakın bir gürültüyü dinliyorsunuz.',
    agora: 'Yıl 178. Yer sarsıldı, Smyrna\'nın meydanı yıkıldı. İmparator Marcus Aurelius\'un desteğiyle şehir yeniden kuruldu; Faustina Kapısı\'nın taşında bugün hâlâ imparatoriçenin yüzü durur. Bodrumdaki duvarlarda ise sıradan insanların çizdikleri var. İmparatorlar taş bıraktı, halk karalama. İkisi de günümüze ulaştı.',
    kadifekale: 'Söylenceye göre Büyük İskender bu tepede bir ağacın altında uyuyakaldı. Rüyasında şehri buraya kurması söylendi. Surlar onun ölümünden sonra yükseldi. Bugün Kadifekale\'den bakınca körfezi, çarşıyı, bütün İzmir\'i tek bakışta görürsünüz. Rüya mıydı, bilinmez. Ama uyanınca görülen manzara gerçek.',
    'buyuk-efes': 'Bu beyaz otelin yerinde bir zamanlar İzmir\'in ilk fuarları kurulurdu. Büyük Efes 1964\'te açıldı. Bahçesindeki havuzun camından yüzenler görünürdü; çocuklar o cama burnunu dayayıp balık seyreder gibi insan seyretti. Bir şehir büyüdüğünü bazen böyle anlar.',
    'eski-hilton': '1992\'de açıldığında İzmir başını kaldırıp baktı: Kentin ilk gökdeleniydi. Otel 2020\'de kapandı ama aynı yılın depreminde kapılarını evsiz kalanlara açtı. Bugün ışıkları sönük. Yine de İzmirliler yön tarif ederken hâlâ onu gösterir: Hilton\'un oradan dön.',
    pasaport: 'Adını, bir zamanlar burada duran pasaport dairesinden alır. 1922 yangını iskeleyi de yaraladı; 1926\'da yeniden yapıldı. Şimdi kimse pasaport sormuyor. Bir çay, bir gevrek, bir de vapur. Martılar yolu biliyor, siz yalnızca karşıya bakın.',
    'ataturk-aniti': 'Atının üstünde, eli denize uzanmış. Heykeltıraş Pietro Canonica o tek hareketin içine bir emri sığdırdı: "Ordular, ilk hedefiniz Akdeniz\'dir, ileri!" Anıt 1932\'de, yangının küllerinden doğan bu meydanda açıldı. İzmirliler buradan her geçişte başını kaldırır. Bir teşekkür gibi.',
    kulturpark: '1922\'de burası bir yangın yeriydi. Belediye Başkanı Behçet Uz ve İzmirliler küllerin üstüne bina değil, ağaç dikti. 1 Eylül 1936\'da park, fuarla birlikte kapılarını açtı. O günden beri İzmir\'de yaz, fuar ışıkları yanmadan bitmiş sayılmaz.',
    'alsancak-gari': '30 Ekim 1858. İzmir ile Aydın\'ı bağlayacak demiryolunun ilk garı için temel atıldı; o zamanki adı Punta Garı\'ydı. İlk tren iki yıl sonra kalktı. İncir, üzüm, mektup, kavuşma, ayrılık... Hepsi bu perondan geçti. Bugün İZBAN\'a binenler çoğu zaman acele eder. Siz bir kez durun ve tavandaki ışığa bakın.',
    'karsiyaka-iskele': 'Vapur yanaşır, halat atılır ve karşının insanı evine döner. Karşıyaka\'nın ilk ahşap iskelesi 1884\'te yapıldı; körfezin düzenli vapur seferleri de o yıl başladı. Burada plaka otuz beş değil, otuz beş buçuktur. O buçuk, sevginin küsuratıdır.',
    'ataturk-muzesi': 'Kordon\'daki bu evi bir halı tüccarı yaptırmıştı. İzmir, onu 1926\'da eşyalarıyla birlikte Atatürk\'e armağan etti. Atatürk İzmir\'e geldiğinde burada kaldı, bu pencerelerden körfeze baktı. Odalar bugün o günlerin eşyalarıyla duruyor. İçeri girince sesinizi kendiliğinden alçaltırsınız.',
    efes: 'Bu mermer caddede bir akşamüstü yürüdüğünüzü düşünün. Tiyatrodan yirmi beş bin kişinin uğultusu geliyor. İleride, Aquila\'nın babası Celsus için yaptırdığı kütüphane; içinde binlerce rulo, altında ise Celsus\'un mezarı. Cephedeki dört heykel bilgeliği, bilgiyi, düşünceyi ve erdemi anlatır. Şehir sustu, onlar hâlâ konuşuyor.',
    'bergama-akropol': 'Krallar şehirlerini ovaya kurar; Bergama ise göğe kuruldu. Üç yüz otuz beş metrelik tepede, teras teras yükseldi. On bin kişilik tiyatrosu öyle diktir ki, en üst sırada oturunca sahneye değil, bütün Bakırçay Ovası\'na bakarsınız. Belki de asıl oyun oydu.',
    sirince: 'Bu köyde hiçbir evin ötekinin manzarasını kapatmadığı söylenir. Eskiden adı Çirkince\'ydi. Mübadeleyle gidenler oldu, Kavala köylerinden gelenler oldu. Cumhuriyet\'in ilk yıllarında adı değişti: Şirince. Bazen bir yerin gerçeğini anlatmak için adını değiştirmek yeter.',
    alacati: 'Önce rüzgâr vardı. Tepedeki değirmenler onunla döndü, taş evler ona göre dizildi, dar sokaklar onu gölgeye çağırdı. Bugün aynı rüzgâr koydaki sörfçüleri uçuruyor. Alaçatı\'da saate bakmayın. Rüzgâr dindiyse akşam olmuştur.'
  };

  // Karttaki "Biliyor muydunuz?" satırı: en az iki kaynakta geçen bilgiler. Envanter: İZKA, İzmir Endüstriyel Miras Envanteri (2021)
  IZ.BILGI = {
    asansor: ['Birinci Dünya Savaşı yıllarında bu kulenin alt katı kumarhane, orta katı fotoğrafhane, üst katı da sinema olarak kullanıldı.', 'İZKA Endüstriyel Miras Envanteri, Küre Ansiklopedi'],
    'basmane-gari': ['Semtin adının, burada bir zamanlar çalışan basma fabrikasından geldiği kabul edilir. Bir başka anlatı ise adı eski bir basımevine bağlar.', 'İZKA Endüstriyel Miras Envanteri, yerel basın'],
    havagazi: ['Fabrika için bilerek kentin en rüzgârlı yerlerinden biri seçildi: Kömür tozu birikmesin, esip gitsin diye.', 'İZKA Endüstriyel Miras Envanteri, Küre Ansiklopedi'],
    'konak-pier': ['Alışveriş merkezi olmadan önce, 1990\'ların ilk yarısında burası belediye otobüslerinin idaresiydi; ESHOT ofis olarak kullandı.', 'İZKA Endüstriyel Miras Envanteri, Vikipedi'],
    'alsancak-gari': ['Alsancak\'ın eski adı Punta\'dır. İtalyanca "burun" demektir; semt gerçekten de körfeze uzanan bir burunda kuruldu.', 'İZKA Endüstriyel Miras Envanteri, Vikipedi'],
    'birinci-kordon': ['Kordon\'da bir zamanlar atlı tramvay işlerdi. Kentte elektrikli tramvay 1928\'de, Konak ile Güzelyalı arasında başladı.', 'İZKA Endüstriyel Miras Envanteri, Vikipedi, Cumhuriyet'],
    'tuzakoglu-un-fabrikasi': ['Fabrika 1914\'e gelindiğinde İzmir\'in en büyük işletmelerinden biriydi.', 'İZKA Endüstriyel Miras Envanteri, Visit İzmir'],
    efes: ['Efes\'e trenle gelmek yeni bir fikir değil: İzmir\'den gelen demiryolu, o zamanki adı Ayasuluk olan Selçuk\'a Eylül 1862\'de ulaştı.', 'İZKA Endüstriyel Miras Envanteri, Vikipedi']
  };

  // ---------- Taksideki bölümlü hikâyeler ----------
  // Her kişi dört kez biner; bölüm bittikçe tarayıcıda saklanır. hedef: IZ.YERLER kimliği (yolcu oraya gider)
  IZ.TAKSI_HIKAYE = [
    {
      id: 'mektup', ad: 'Nermin Hanım', baslik: 'Kordon\'dan mektuplar', renk: '#b0476b', son: 'Nermin Hanım artık haritaya bakmadan geziyor. Torpidoda bir zarf kaldı: "Şoförüme."',
      bolum: [
        { hedef: 'pasaport', binis: 'Dedemin 1960\'ta yazdığı bir mektup buldum. "İlk gördüğüm yerde bekliyorum" diyor.', yolda: ['Kime yazdığını bilmiyorum. Zarfta yalnız bir N harfi var.', 'Pasaport İskelesi\'nden başlayalım, vapuru severmiş.'], varis: 'İskelede yaşlı bir çaycı dedemi hatırladı! "Asansör\'ü sor" dedi.' },
        { hedef: 'asansor', binis: 'Yine sen! Çaycı "Asansör" dedi. Bas kızım... yani oğlum... yani şoförüm.', yolda: ['Dedem yükseklikten korkardı, orada ne işi varmış?', 'Âşık olunca insan yüksekliği unutuyormuş demek.'], varis: 'Terasın görevlisi ikinci bir zarf verdi. Altmış yıldır kasadaymış.' },
        { hedef: 'kulturpark', binis: 'İkinci mektupta "Fuarın son gecesi, ışıkların altında" yazıyor.', yolda: ['Babaannem fuarı anlatırken hep susardı.', 'N harfi... Babaannemin adı Naciye. Ama o Karşıyakalıydı.'], varis: 'Fuar fotoğrafında ikisi yan yana! Arkasında bir adres var.' },
        { hedef: 'saat-kulesi', binis: 'Son mektup. Babaannem yanımda değil ama saati kolumda.', yolda: ['Saat dedemin ona ilk hediyesiymiş, hep beş dakika geri.', 'Beş dakika geç kalmış ilk buluşmaya. Bir ömür affettirmiş.'], varis: '"İlk gördüğüm yer" burasıymış. Hepimiz bu kuleye borçluyuz.' }
      ]
    },
    {
      id: 'tarif', ad: 'Usta Avram', baslik: 'Kayıp boyoz tarifi', renk: '#c98a2e', son: 'Fırının vitrininde yeni bir tabela: "Taksici usulü: hızlı ama yakmadan."',
      bolum: [
        { hedef: 'kemeralti', binis: 'Ustamın boyoz defteri kayboldu. Çarşıda bir sahafta görmüşler.', yolda: ['Tarifte bir satır eksikti, ustam hep "onu el bilir" derdi.', 'Hamuru inceltirken türkü söylenir. Yazmaz ama bilinir.'], varis: 'Defter burada! Ama son sayfası koparılmış.' },
        { hedef: 'kizlaragasi', binis: 'Son sayfa bir hancının çerçevesindeymiş. Hana gidiyoruz.', yolda: ['Kahveyle boyoz iyi gider mi? Yumurtaya ayıp olur.', 'Sayfanın kenarında yağ lekesi varsa gerçektir.'], varis: 'Sayfayı verdi, karşılığında ilk tepsiyi istedi. Hakkıdır.' },
        { hedef: 'alsancak-gari', binis: 'Un tamam, tahin tamam. Ustamın kızı trenle geliyor, karşılayalım.', yolda: ['On yıldır görüşmediler. Sebep: hamura maya konur mu tartışması.', 'Trene geç kalırsak on yıl daha küser.'], varis: 'Geldi! İlk sözü "Maya konmaz" oldu. Barıştılar.' },
        { hedef: 'konak-pier', binis: 'İlk tepsi arabada, deniz kenarında dağıtacağız. Fren yok, dua var.', yolda: ['Koku trafiği açıyor, fark ettin mi?', 'Eksik satır neymiş biliyor musun? "Yalnız yeme."'], varis: 'Tepsi iki dakikada bitti. Seninkini torpidoya sakladım.' }
      ]
    },
    {
      id: 'marti-pasa', ad: 'Küçük Deniz ve annesi', baslik: 'Martı Paşa\'nın dönüşü', renk: '#2f86b5', son: 'Pasaport\'ta tek ayağının üstünde duran martıya sorarsanız, adı Paşa.',
      bolum: [
        { hedef: 'dogal-yasam', yedek: 'karsiyaka-iskele', binis: 'Kutuda yaralı bir martı var! Adı Paşa. Lütfen sallama.', yolda: ['Kanadı incinmiş. Gevrek yedirdim, biraz da öğüt verdim.', 'Anne, martılar emniyet kemeri takar mı?'], varis: 'Bakacak bir abla bulduk. "Üç gün dinlensin" dedi.' },
        { hedef: 'bostanli', binis: 'Paşa iyileşmiş ama uçmak istemiyor. Rüzgârlı yere gidelim.', yolda: ['Bence yüksekten korkuyor. Ben de salıncaktan korkardım.', 'Uçmayı unutmuş olabilir mi? Bisikletten bile unutulmaz.'], varis: 'Üç kere zıpladı! Uçmadı ama niyeti belli.' },
        { hedef: 'karsiyaka-iskele', binis: 'Vapurun arkasındaki martıları görürse hatırlar belki.', yolda: ['Paşa cama yapıştı, vapuru gördü!', 'Kaptana el salladım, düdük çalacakmış.'], varis: 'Düdük çaldı, Paşa kanat açtı! Ama gelip yine omzuma kondu.' },
        { hedef: 'pasaport', binis: 'Bugün vedalaşacağız. Anne "sevmek bırakmaktır" dedi. Emin değilim.', yolda: ['Ona bir gevrek aldım. Yolluk.', 'Geri gelirse beni tanır mı sence?'], varis: 'Uçtu! Körfezin üstünde bir tur attı ve bizim gevreği çaldı.' }
      ]
    },
    {
      id: 'plak', ad: 'Müzisyen Kaan', baslik: 'Eksik nota', renk: '#6a55b8', son: 'Radyoda yeni bir şarkı çalıyor. Nakaratında bir taksi kornası var.',
      bolum: [
        { hedef: 'elhamra', binis: 'Akşama konserim var, bestenin son notası yok. Şehirde arayacağım.', yolda: ['Sinyal sesin re diyor, güzel. Ama o değil.', 'Operadakiler sessizlik de notadır derler.'], varis: 'Salon bomboşken dinledim. Yankı güzel, nota eksik.' },
        { hedef: 'agora', binis: 'Taşlar ses saklar derler. Bakalım iki bin yıl önce ne çalmışlar.', yolda: ['Kemerlerin altında rüzgâr fa çalıyor olmalı.', 'Duvara bir şey çizen ilk müzisyen kimdi acaba?'], varis: 'Rüzgâr gerçekten çaldı! Üç nota aldım, biri kaldı.' },
        { hedef: 'havagazi', binis: 'Prova başladı, son nota hâlâ yok. Hızlı ama ritmik sür.', yolda: ['Silecekler altı sekiz, motor iki dört. Biz düğün yaptık.', 'Bestenin adı "İmbat". Rüzgârsız olmuyor.'], varis: 'Provadan geldim, orkestra "sokağı dinle" dedi.' },
        { hedef: 'kulturpark', binis: 'Konser on dakika sonra. Olmadı, eksik çalacağım.', yolda: ['Dur... Şu korna! Bir daha bassana!', 'Buldum! Son nota sensin, İzmir taksisi!'], varis: 'Salon ayakta! Son notayı sen çaldın, afişe adını yazdırdım.' }
      ]
    }
  ];

  // ---------- Bilgi kartı ve sesli rehber ----------
  const S = IZ.sahne;
  if (!S) return;
  let calan = null, kimlik = null; // çalan ses ve yeri
  const kutu = document.getElementById('kartHikaye'), kok = 'ses/rehber/';
  const turkce = () => window.speechSynthesis && speechSynthesis.getVoices().find((v) => /^tr/i.test(v.lang));
  function dugmeYaz() {
    const b = kutu && kutu.querySelector('button');
    if (b) { b.replaceChildren(IZ.ikon(calan ? 'dur' : 'ses'), document.createTextNode(calan ? 'Durdur' : 'Dinle')); b.setAttribute('aria-pressed', String(!!calan)); }
  }
  function sus() {
    if (!calan) return;
    const c = calan; calan = null;
    c.durdur();
    if (IZ.ses) IZ.ses.kis(false);
    dugmeYaz();
  }
  // bitince: tur bir sonraki yere geçmek için bekler
  function anlat(v, bitince) {
    sus();
    const son = () => { if (calan !== ben) return; calan = null; if (IZ.ses) IZ.ses.kis(false); dugmeYaz(); if (bitince) bitince(); };
    let ben;
    const oku = () => { // kayıt yoksa cihazın Türkçe sesi okur
      const s = turkce();
      if (!s) return false;
      const m = new SpeechSynthesisUtterance(IZ.HIKAYE[v.id] || v.aciklama);
      m.voice = s; m.lang = s.lang; m.rate = 0.98; m.onend = m.onerror = son;
      ben.durdur = () => { m.onend = m.onerror = null; speechSynthesis.cancel(); };
      speechSynthesis.cancel(); speechSynthesis.speak(m);
      return true;
    };
    ben = calan = { durdur() {} };
    const a = new Audio(kok + v.id + '.mp3');
    ben.durdur = () => { a.onended = a.onerror = null; a.pause(); };
    a.onended = son;
    a.onerror = () => { if (calan === ben && !oku()) son(); };
    a.play().catch((e) => { if (calan === ben && e.name !== 'NotSupportedError') son(); }); // dosya yoksa onerror cihaz sesine geçer
    if (IZ.ses) IZ.ses.kis(true);
    dugmeYaz();
    return true;
  }
  function kart(v) {
    if (kimlik !== v.id) sus();
    kimlik = v.id;
    if (!kutu) return;
    const metin = IZ.HIKAYE[v.id];
    kutu.hidden = false;
    kutu.innerHTML = '';
    const b = document.createElement('button');
    b.type = 'button';
    b.addEventListener('click', () => (calan ? sus() : anlat(v)));
    if (metin) { kutu.appendChild(document.createElement('h3')).textContent = 'Hikâyesi'; kutu.appendChild(document.createElement('p')).textContent = metin; }
    kutu.appendChild(b);
    dugmeYaz();
    const bilgi = IZ.BILGI[v.id];
    if (bilgi) {
      const d = kutu.appendChild(document.createElement('div'));
      d.className = 'kartBilgi';
      d.appendChild(document.createElement('h3')).textContent = 'Biliyor muydunuz?';
      d.appendChild(document.createElement('p')).textContent = bilgi[0];
      d.appendChild(document.createElement('small')).textContent = 'Kaynak: ' + bilgi[1];
    }
  }
  IZ.rehber = { kart, anlat, sus, get konusuyor() { return !!calan; } };
  if (window.speechSynthesis) speechSynthesis.getVoices(); // tarayıcı ses listesini hazırlasın
  if (S.secili && S.secili()) kart(S.secili());
})();
