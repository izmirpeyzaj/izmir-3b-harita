// İzmir'in tanınmış otelleri: bilgi kartı verisi, haritadaki yeri ve yapıya özel modelleri.
// Bilgiler Vikipedi, Visit İzmir, otellerin kendi siteleri ve basın duyurularından derlendi; konumları araclar/oteller_yerlestir.js bulur.
// js/veri.js ile js/cografya-dis.js'ten sonra yüklenir. Modeller burada yalnız tanımlanır, js/sahne.js çağırınca kurulur.
(function () {
  const IZ = (window.IZ = window.IZ || {});

  // <YERLESIM> araclar/oteller_yerlestir.js yazar; elle düzenlemeyin. konum: harita (x doğu, y kuzey), donus: ön cephenin yönü, olcek: yer darsa küçültme
  const YERLESIM = {
    'buyuk-efes': { konum: [26.9, 27.9], donus: -1.77, olcek: 0.7, duraklar: [['tramvay', 'Gazi Bulvarı', 349], ['vapur', 'Pasaport', 378], ['metro', 'Çankaya', 532]] },
    'eski-hilton': { konum: [29.2, 7.8], donus: -1.96, olcek: 1, duraklar: [['tramvay', 'Gazi Bulvarı', 155], ['metro', 'Çankaya', 339], ['vapur', 'Pasaport', 532]] },
    'ege-palas': { konum: [38.5, 36.1], donus: 3.12, olcek: 1, duraklar: [['vapur', 'Alsancak', 301], ['tramvay', 'Hocazade Camii', 417], ['tren', 'Alsancak', 668]] },
    'movenpick-izmir': { konum: [14.6, 25], donus: 2.27, olcek: 1, duraklar: [['vapur', 'Pasaport', 149], ['tramvay', 'Gazi Bulvarı', 508], ['metro', 'Çankaya', 670]] },
    'key-hotel': { konum: [11.5, 18.5], donus: -1.93, olcek: 1, duraklar: [['metro', 'Çankaya', 503], ['tramvay', 'Gazi Bulvarı', 508], ['vapur', 'Pasaport', 575]] },
    'izmir-marriott': { konum: [14.7, 18.9], donus: 2.92, olcek: 1, duraklar: [['vapur', 'Pasaport', 414], ['tramvay', 'Gazi Bulvarı', 449], ['metro', 'Çankaya', 505]] },
    'doubletree-izmir': { konum: [37.6, 26.6], donus: 1.63, olcek: 1, duraklar: [['tramvay', 'Kültürpark', 283], ['metro', 'Çankaya', 560], ['vapur', 'Pasaport', 672]] },
    'kaya-izmir-termal': { konum: [-100, -42.4], donus: -3.08, olcek: 1, duraklar: [['metro', 'Dokuz Eylül Üniversitesi Hastanesi', 981]] },
    'altin-yunus': { konum: [-186.5, -33.3], donus: -1.46, olcek: 0.9 },
    'swissotel-cesme': { konum: [-184.4, -37.7], donus: -0.92, olcek: 0.7 }
  };
  // </YERLESIM>

  // gercek: [enlem, boylam]
  IZ.OTELLER = [
    {
      id: 'buyuk-efes', ad: 'Swissôtel Büyük Efes', ilce: 'Konak', semt: 'Cumhuriyet Meydanı', yil: '1964', gercek: [38.4273, 27.1365], alan: 3.6,
      aciklama: 'Cumhuriyet Meydanı\'nda, Atatürk Anıtı\'nın arkasındaki uzun beyaz otel. Yeri, ilk İzmir fuarlarının kurulduğu alandır. İlk tasarımı Alman mimar Paul Bonatz çizdi, projeyi Fatin Uran geliştirip uyguladı; Emekli Sandığı\'nın yaptırdığı otel 1964\'te açıldı. Balkonların ördüğü yalın cephesi, geniş bahçesi ve camından yüzenlerin göründüğü akvaryum havuzu bir kuşağın İzmir hatırasıdır. 2002\'de kapanıp yenilendi, 2008\'de bugünkü adıyla yeniden açıldı.',
      web: 'https://www.swissotel.com/hotels/izmir/', webTur: 'resmi', ilgi: ['otel', 'tarih']
    },
    {
      id: 'eski-hilton', ad: 'Eski Hilton İzmir', ilce: 'Konak', semt: 'İsmet Kaptan', yil: '1992', gercek: [38.42556, 27.13722], alan: 2.7,
      aciklama: 'Kentin ilk gökdeleni. Mimar Tanju Gültekin\'in tasarladığı 142 metrelik, 33 katlı kule 4 Temmuz 1992\'de Hilton İzmir adıyla açıldı ve 2014\'te Folkart Kuleleri bitene kadar İzmir\'in en yüksek yapısı olarak kaldı. Mermer kaplı gövdesi yukarı doğru incelir, tepesinde geri çekilen bir taç taşır. Otel 16 Ekim 2020\'de kapandı; kule aynı yılın İzmir depreminde ve 2023\'te depremzedelere kapısını açtı. Ekim 2026\'da hâlâ boştu, ne olacağı belirsizdi.',
      web: 'https://tr.wikipedia.org/wiki/Hilton_İzmir', webTur: 'vikipedi', ilgi: ['otel', 'tarih']
    },
    {
      id: 'ege-palas', ad: 'Ege Palas', ilce: 'Konak', semt: 'Alsancak', yil: '1993', gercek: [38.43621, 27.14147], alan: 2.2,
      aciklama: 'Alsancak\'ın alçak damları arasından tek başına yükselen 61 metrelik, 21 katlı kule. Yeşilimsi balkon şeritleriyle uzaktan hemen seçilir. 1989\'da iş insanı Mazhar Zorlu\'nun öncülüğünde yapımına başlandı; yüksekliği yıllarca belediye kararlarına ve davalara konu oldu. Bugün Alsancak siluetinin değişmez bir parçasıdır.',
      web: 'https://www.egepalas.com.tr/', webTur: 'resmi', ilgi: ['otel']
    },
    {
      id: 'movenpick-izmir', ad: 'Mövenpick İzmir', ilce: 'Konak', semt: 'Pasaport', yil: '2008', gercek: [38.42815, 27.13411], alan: 2.3,
      aciklama: 'Cumhuriyet Meydanı\'nın güney kenarında, mavi yeşil cam cephesiyle körfezin rengini yansıtan otel. 2008\'de açıldı. Meydanın öteki yanındaki Büyük Efes 1960\'ların beyaz betonunu, bu yapı ise 2000\'lerin cam cephelerini temsil eder; Atatürk Anıtı\'nın önünde durunca iki dönem yan yana görünür.',
      web: 'https://movenpick.accor.com/tr/europe/turkey/izmir/hotel-izmir.html', webTur: 'resmi', ilgi: ['otel']
    },
    {
      id: 'key-hotel', ad: 'Key Hotel (Eski Merkez Bankası)', ilce: 'Konak', semt: 'Pasaport', yil: '1950', gercek: [38.4235, 27.13127], alan: 2.2,
      aciklama: 'Kordon\'un başında, Merkez Bankası\'nın eski İzmir şubesi. 1950\'de açılan ulusal yarışmayı Orhan Bolak, Doğan Tekeli ve Ergun Unaran kazandı; Tekeli ile Unaran henüz öğrenci oldukları için projeyi Bolak\'ın adıyla vermişlerdi. Dönemin ağırbaşlı ulusal üslubundan ayrılan, ızgara cepheli modern bir yapı ortaya çıktı. Banka 1980\'lerde taşınınca uzun yıllar boş kaldı; onarılıp 2011\'de otele dönüştürüldü.',
      web: 'https://www.keyhotel.com/tarihce', webTur: 'resmi', ilgi: ['otel', 'tarih']
    },
    {
      id: 'izmir-marriott', ad: 'İzmir Marriott', ilce: 'Konak', semt: 'Pasaport', yil: '2021', gercek: [38.42489, 27.13196], alan: 2.3,
      aciklama: 'Gazi Bulvarı\'nın denizle buluştuğu köşede, açık renk taş cepheli otel. Ağustos 2021\'de açıldı ve markanın kentteki ilk oteli oldu. Sıra sıra dik pencereleri ve yumuşatılmış köşesiyle bulvarın ağırbaşlı taş yapılarına uyar. Kordon\'un başındaki eski Merkez Bankası şubesi, bugünkü Key Hotel, birkaç adım ötededir.',
      web: 'https://www.marriott.com/tr-tr/hotels/adbmc-izmir-marriott-hotel/overview/', webTur: 'resmi', ilgi: ['otel']
    },
    {
      id: 'doubletree-izmir', ad: 'DoubleTree İzmir Alsancak', ilce: 'Konak', semt: 'İsmet Kaptan', yil: '2014', gercek: [38.42697, 27.13992], alan: 2.0,
      aciklama: 'Büyük Efes\'in arka sokaklarında yükselen ince uzun, 21 katlı otel. Mayıs 2014\'te açıldı. Taş kaplı, silmeli cephesi dar bir parselin üstünde bıçak sırtı gibi durur; hava kararınca aşağıdan vuran sarı ışıklar katları tek tek ortaya çıkarır. Çatısındaki havuz ve teras, kent merkeziyle körfeze bakar.',
      web: 'https://www.hilton.com/en/hotels/izmiadi-doubletree-izmir-alsancak/', webTur: 'resmi', ilgi: ['otel']
    },
    {
      id: 'kaya-izmir-termal', ad: 'Kaya İzmir Termal', ilce: 'Narlıdere', semt: 'Ilıca', gercek: [38.38658, 27.03204], alan: 3.7,
      aciklama: 'Balçova sırtlarının eteğinde, çamların içindeki termal otel. Sıcak suyunu Agamemnon Kaplıcaları\'nın kaynaklarından alır; efsaneye göre Truva Savaşı\'nda yaralanan askerler bu sularda iyileşmişti. Açık renkli kanatları yamaca yaslanır, önündeki yüksek camlı salondan bahçe ve havuz görünür. Kongre merkezi de aynı bahçededir.',
      web: 'https://www.kayahotels.com/tr/oteller/kaya-izmir-thermal-convention', webTur: 'resmi', ilgi: ['otel', 'doga']
    },
    {
      id: 'altin-yunus', ad: 'Altın Yunus', ilce: 'Çeşme', semt: 'Boyalık', yil: '1974', gercek: [38.32417, 26.33916], alan: 3.9, dis: true, uzaklik: 24,
      aciklama: 'Çeşme\'yi tatil haritasına yazan otel. Yapımına 1972\'de başlandı, 1974 yazında açıldı; Türkiye\'nin ilk bin yataklı turizm tesisi olarak anılır. Adını bir deniz efsanesinden alır. Beyaz, alçak ve uzun blokları, yatların bağlandığı küçük koyu yay gibi sarar. Koydaki marina da 1974\'te açıldı ve Türkiye\'nin ilk marinası olarak tanıtılır.',
      web: 'https://www.visitizmir.org/tr/Destinasyon/10849', webTur: 'resmi', ilgi: ['otel', 'doga']
    },
    {
      id: 'swissotel-cesme', ad: 'Swissôtel Çeşme (Eski Sheraton)', ilce: 'Çeşme', semt: 'Ilıca', yil: '2023', gercek: [38.30625, 26.36867], alan: 3.6, dis: true, uzaklik: 24,
      aciklama: 'Ilıca plajının arkasında, uzun yıllar Sheraton Çeşme adıyla tanınan büyük otel. Yuvarlak köşeli balkonları gemi güverteleri gibi üst üste dizilir, denize doğru basamak basamak alçalır. Kapsamlı bir yenilemenin ardından 1 Kasım 2023\'te bugünkü adıyla açıldı. Ilıca, denizin içinden kaynayan sıcak sularıyla bilinen bir kıyıdır.',
      web: 'https://swissotel.accor.com/en/hotels/cesme/B8Z7.html', webTur: 'resmi', ilgi: ['otel', 'doga']
    }
  ];

  // ---------- Yer listesine katılım ----------
  IZ.KATEGORILER.otel = { ad: 'Otel', renk: '#5d6f94' };
  IZ.ILGILER.otel = { ad: 'Oteller', simge: '🏨' };
  IZ.TUR_KATEGORI.otel = 'otel';
  const OLCEK = 0.5; // modelin bir birimi haritada yarım birimdir
  IZ.OTELLER.forEach((o) => {
    const v = Object.assign({ tur: 'otel', kategori: 'otel', boy: 6, kucuk: true }, o, YERLESIM[o.id] || {});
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
  // Süzgeç simgesi (yatak); öteki simgeler index.html'deki sette
  if (window.document) {
    const set = document.querySelector('symbol[id^="i-"]');
    if (set) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'symbol'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      s.id = 'i-otel';
      s.setAttribute('viewBox', '0 0 24 24');
      p.setAttribute('d', 'M3 19V6M3 16h18M21 19v-5a3 3 0 0 0-3-3h-7v5M7 9.2a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8z');
      s.appendChild(p);
      set.parentNode.appendChild(s);
    }
  }

  // ---------- Model parçaları ----------
  // Yerel birim yaklaşık bir kattır (haritada yarım birim). Ön cephe +z.
  const PI = Math.PI, SIVA = { doku: 'siva' }, DUZ = { doku: 'duz' }, BETON = { doku: 'beton' }, MERMER = { doku: 'mermer' }, PARKE = { doku: 'parke' }, CIM = { doku: 'cim' }, AHSAP = { doku: 'ahsap' }, METAL = { doku: 'metal' };
  // Işıklı üç malzeme bütün otellerde ortaktır: oda penceresi, salon camı, ampul
  const ODA = ['#3e4d57', { isik: '#ffc67a', guc: 0.62, doku: 'cam', puruz: 0.25 }], SALON = ['#5c7480', { isik: '#ffd596', guc: 0.42, doku: 'cam', puruz: 0.22 }], AMPUL = ['#fff0cc', { isik: '#ffcf80', guc: 1.5, doku: 'duz' }];
  const SONUK = '#3a474f', SU = '#4f9fb2';

  // Bir otelin kurucusu: kutular doğrudan eklenir, pencereler tek ağda toplanır
  function kurucu(tohum) {
    const THREE = window.THREE, g = new THREE.Group(), koy = IZ.koy, P = IZ.parca, cam = { oda: [], sonuk: [], salon: [], ampul: [] };
    let s = tohum;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const K = {
      g, r, P,
      kutu(x, y, z, w, h, d, renk, o, ry) { const m = koy(IZ.kutu(w, h, d, renk, o || SIVA), x, y, z, ry); g.add(m); return m; },
      kutle(x, y, z, w, h, d, renk, o, ry) { const m = koy(IZ.pahli(w, h, d, 0.05, renk, o || SIVA), x, y, z, ry); g.add(m); return m; },
      levha(kume, x, y, z, w, h, ry) { cam[kume].push([x, y, z, w, h, ry || 0]); },
      // Duvardaki pencere ızgarası. (x, z) duvarın ortası, ry baktığı yön; yanan odalar gece ışıklıdır
      pencereler(x, y, z, ry, w, kat, katH, n, pw, ph, o) {
        o = o || {};
        const c = Math.cos(ry), q = Math.sin(ry), a = w / n;
        for (let k = 0; k < kat; k++) for (let i = 0; i < n; i++) {
          if (o.atla && o.atla(k, i)) continue;
          const u = (i - (n - 1) / 2) * a;
          K.levha(o.kume || (r() < (o.yanan === undefined ? 0.55 : o.yanan) ? 'oda' : 'sonuk'), x + u * c + q * 0.03, y + k * katH, z - u * q + c * 0.03, pw, ph, ry);
        }
      },
      // Uzun kat bandı, balkon döşemesi: duvardan `cik` kadar taşar
      bant(x, y, z, ry, w, h, cik, renk, o) { K.kutu(x + Math.sin(ry) * cik / 2, y, z + Math.cos(ry) * cik / 2, w, h, cik, renk, o || DUZ, ry); },
      taban(w, d, renk) { K.kutu(0, 0, 0, w, 0.12, d, renk || '#bdb5a4', PARKE); },
      cim(x, z, w, d) { K.kutu(x, 0.12, z, w, 0.04, d, '#6f8a4b', CIM); },
      havuz(noktalar) { g.add(koy(IZ.kabarik(noktalar.map(([x, z]) => [x * 1.09 - 0.045 * Math.sign(x), z]), 0.05, '#e6e0d2', MERMER), 0, 0.12, 0), koy(IZ.kabarik(noktalar, 0.09, SU, { doku: 'duz', puruz: 0.12, saf: true }), 0, 0.12, 0)); },
      // Ortak parçalar (insan, ağaç, araba) bu ölçekte biraz büyütülmüş çizilir
      insan(x, z, renk, y) { P.kisi(g, x, y || 0.12, z, renk); },
      sezlong(x, z, ry) { K.kutu(x, 0.2, z, 0.2, 0.05, 0.56, '#eae4d6', DUZ, ry); },
      tabela(x, y, z, ry, w, zemin) {
        const c = Math.cos(ry), q = Math.sin(ry), n = Math.max(4, Math.round(w / 0.24)), a = w * 0.86 / n;
        if (zemin) K.kutu(x, y, z, w, 0.42, 0.06, zemin, DUZ, ry);
        for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * a; K.levha('ampul', x + u * c + q * 0.05, y + 0.1, z - u * q + c * 0.05, a * (i % 3 ? 0.55 : 0.72), i % 4 === 1 ? 0.17 : 0.23, ry); }
      },
      cati(x, y, z, w, d, n) { for (let i = 0; i < n; i++) K.kutu(x + (r() - 0.5) * w, y, z + (r() - 0.5) * d, 0.35 + r() * 0.4, 0.2 + r() * 0.25, 0.3 + r() * 0.3, i % 2 ? '#a9aba8' : '#c2bfb6', METAL); },
      bitir() {
        const malz = { oda: ODA, salon: SALON, ampul: AMPUL, sonuk: [SONUK, { doku: 'cam', puruz: 0.25 }] };
        Object.keys(cam).forEach((k) => {
          if (!cam[k].length) return;
          const p = [], n = [], d = [];
          cam[k].forEach(([x, y, z, w, h, ry]) => {
            const c = Math.cos(ry) * w / 2, q = Math.sin(ry) * w / 2, b = p.length / 3;
            p.push(x - c, y, z + q, x + c, y, z - q, x + c, y + h, z - q, x - c, y + h, z + q);
            for (let i = 0; i < 4; i++) n.push(Math.sin(ry), 0, Math.cos(ry));
            d.push(b, b + 1, b + 2, b, b + 2, b + 3);
          });
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
          geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
          geo.setIndex(d);
          const m = new THREE.Mesh(geo, IZ.mat(malz[k][0], malz[k][1]));
          m.receiveShadow = true;
          g.add(m);
        });
        // Işıklılar gölge düşürmez, kalanların hepsi düşürür: gölge ayarı birleştirme kümesini bölmesin
        g.traverse((o) => { if (o.isMesh) o.castShadow = !o.material.userData.guc; });
        return g;
      }
    };
    return K;
  }
  IZ.modelKurucu = kurucu; // js/yeniyerler.js de kullanır

  // ---------- Modeller ----------
  const M = {};

  // Meydana bakan uzun balkonlu blok, arkada ona dik ikinci blok, arada bahçe ve havuz
  M['buyuk-efes'] = function () {
    const K = kurucu(11), B = '#ece9e0', G = '#c9cac4';
    K.taban(11.4, 8.4);
    K.cim(1.5, 1.2, 8.2, 5.4);
    // Bloklar arkada ve yanda durur: bahçe meydana açılır
    const blok = (x, z, ry, w, d, kat, n) => {
      const h = 0.9 + kat * 0.86, c = Math.cos(ry), q = Math.sin(ry), nokta = (u, v) => [x + u * c + v * q, z - u * q + v * c];
      K.kutu(x, 0.12, z, w - 0.3, 0.85, d - 0.3, '#55636a', { doku: 'cam' }, ry);
      K.kutu(x, 0.95, z, w, h - 0.85, d, B, SIVA, ry);
      [1, -1].forEach((s) => {
        const yon = ry + (s < 0 ? PI : 0), [ox, oz] = nokta(0, s * d / 2);
        K.pencereler(ox, 0.12, oz, yon, w - 0.4, 1, 1, Math.round(n * 0.7), 0.6, 0.74, { kume: 'salon' });
        K.pencereler(ox, 1.08, oz, yon, w - 0.3, kat, 0.86, n, (w - 0.3) / n * 0.74, 0.6, { yanan: 0.5 });
        // Cepheyi ören ızgara: kat döşemeleri ve ince dikmeler
        for (let k = 0; k <= kat; k++) K.bant(ox, 0.94 + k * 0.86, oz, yon, w, 0.1, 0.3, '#f4f2ea');
        for (let i = 0; i <= n; i++) { const [px, pz] = nokta((i / n - 0.5) * (w - 0.08), s * (d / 2 + 0.14)); K.kutu(px, 0.95, pz, 0.06, h - 0.85, 0.28, '#f4f2ea', DUZ, ry); }
        for (let k = 0; k < kat; k++) K.bant(...[ox + Math.sin(yon) * 0.25, 1.04 + k * 0.86, oz + Math.cos(yon) * 0.25], yon, w - 0.1, 0.2, 0.03, k % 3 === 1 ? '#b9cdd0' : '#c6d4d4', { doku: 'cam' });
      });
      // Geri çekilen çatı katı ve ince saçağı
      K.kutu(x, h + 0.14, z, w - 1.1, 0.62, d - 0.7, '#6c7a80', { doku: 'cam' }, ry);
      [1, -1].forEach((s) => { const [ox, oz] = nokta(0, s * (d / 2 - 0.35)); K.pencereler(ox, h + 0.2, oz, ry + (s < 0 ? PI : 0), w - 1.3, 1, 1, Math.round(n * 0.6), 0.55, 0.46, { kume: 'salon' }); });
      K.kutu(x, h + 0.76, z, w - 0.2, 0.09, d + 0.2, '#f1efe8', DUZ, ry);
      return h;
    };
    const h1 = blok(0.3, -2.9, 0, 9.8, 1.9, 8, 16);
    K.kutle(5.0, 0.12, -2.95, 0.9, h1 + 1.7, 2.1, '#f2f0e9'); // asansör kulesi
    for (let i = 0; i < 3; i++) K.levha('sonuk', 5.0 - 0.26 + i * 0.26, h1 + 1.2, -1.87, 0.14, 0.2, 0);
    K.cati(-1, h1 + 0.85, -2.9, 6, 0.8, 5);
    const h2 = blok(-4.4, 0.9, PI / 2, 5.0, 1.8, 5, 8);
    K.cati(-4.4, h2 + 0.85, 0.9, 0.7, 3, 3);
    // Bahçe salonu, saçaklı giriş, akvaryum havuzu
    K.kutle(0.6, 0.12, -1.2, 6.4, 0.95, 1.5, '#dcd6c8', SIVA); K.pencereler(0.6, 0.2, -0.45, 0, 6.2, 1, 1, 10, 0.54, 0.7, { kume: 'salon' }); K.kutu(0.6, 1.07, -1.05, 6.8, 0.08, 1.9, '#f1efe8', DUZ);
    K.havuz([[0.2, 0.9], [3.2, 0.7], [4.4, 1.5], [3.6, 2.7], [1.4, 2.9], [0.1, 2.1]]);
    K.g.add(IZ.koy(IZ.silindir(0.42, 0.48, 0.2, 10, '#cfc4ad', MERMER), 2.3, 0.12, 1.8)); K.P.palmiye(K.g, 2.3, 0.3, 1.8, 0.8);
    for (let i = 0; i < 6; i++) K.sezlong(0.6 + i * 0.5, 3.3, 0.1);
    [[-2.6, 3.4], [-0.9, 3.7], [1.2, 3.8], [3.0, 3.8], [4.8, 3.6], [5.2, 0.3]].forEach(([x, z], i) => K.P.palmiye(K.g, x, 0.12, z, 1.05 + (i % 3) * 0.12));
    [[-2.6, 0.6, 0.95], [-2.2, 2.2, 1.05], [4.9, 2.2, 0.9]].forEach(([x, z, s]) => K.P.agac(K.g, x, z, s, '#5f7a45'));
    K.insan(1.0, 3.6, '#a88e5c'); K.insan(-1.4, 0.4, '#4d5f75'); K.insan(-1.1, 0.5, '#8a4a42');
    K.tabela(0.3, h1 + 0.9, -1.8, 0, 2.6);
    return K.bitir();
  };

  // Yukarı doğru incelen mermer kule, altında ağır taban, tepede geri çekilen taç. Yapı boş durduğu için gece yalnız tepe feneri yanar
  M['eski-hilton'] = function () {
    const K = kurucu(23), B = '#d9d2c4', kat = 26, katH = 1.0, y0 = 4.6, H = kat * katH;
    K.taban(7.8, 7.4);
    K.kutle(0, 0.12, 0, 7.2, 2.5, 6.8, '#cfc7b7', MERMER); K.kutle(-0.3, 2.62, -0.2, 6.2, 2.0, 5.8, B, MERMER);
    K.kutu(0, 2.56, 0, 7.4, 0.14, 7.0, '#e4ddcf', MERMER);
    const yuz = (yari, y, w, f) => [0, 1, 2, 3].forEach((i) => { const a = i * PI / 2; f(Math.sin(a) * yari, y, Math.cos(a) * yari, a, w); });
    [[0, 3.4, 7.0], [PI / 2, 3.6, 6.4], [PI, 3.4, 7.0], [-PI / 2, 3.6, 6.4]].forEach(([a, u, w]) => { K.pencereler(Math.sin(a) * u, 0.3, Math.cos(a) * u, a, w - 0.4, 1, 1, 6, 0.8, 1.1, { kume: 'sonuk' }); K.pencereler(Math.sin(a) * u, 1.75, Math.cos(a) * u, a, w - 0.8, 1, 1, 8, 0.34, 0.4, { yanan: 0 }); });
    // Gövde: yarı eni tabanda 2,6, tepede 2,2; her katta dolu bant ve pencere şeridi
    const yariEn = (t) => 2.62 - 0.42 * t;
    for (let k = 0; k < kat; k++) {
      const a = yariEn(k / kat), y = y0 + k * katH;
      // Taş gövde; alt yarısı hafif taşan bant, üst yarısında koyu pencereler
      K.kutu(0, y, 0, a * 2 - 0.12, katH, a * 2 - 0.12, B, MERMER);
      K.kutu(0, y, 0, a * 2, 0.48, a * 2, k % 2 ? B : '#d4ccbd', MERMER);
      yuz(a - 0.06, y + 0.52, a * 2, (x, yy, z, ry, w) => K.pencereler(x, yy, z, ry, w - 0.4, 1, 1, 8, (w - 0.4) / 8 * 0.74, 0.42, { yanan: 0 }));
    }
    // Taç: camlı lokanta katı, geri çekilen kare başlık
    let y = y0 + H;
    K.kutu(0, y, 0, 4.5, 0.2, 4.5, '#e4ddcf', MERMER); K.kutu(0, y + 0.2, 0, 4.0, 1.1, 4.0, '#4b565b', { doku: 'cam' }); yuz(2.0, y + 0.3, 3.9, (x, yy, z, ry, w) => K.pencereler(x, yy, z, ry, w, 1, 1, 7, 0.46, 0.86, { kume: 'sonuk' }));
    y += 1.3;
    K.kutle(0, y, 0, 4.1, 2.3, 4.1, B, MERMER); yuz(2.05, y + 0.45, 3.8, (x, yy, z, ry, w) => K.pencereler(x, yy, z, ry, w, 1, 1, 5, 0.3, 0.34, { yanan: 0 }));
    K.kutu(0, y + 2.3, 0, 4.25, 0.12, 4.25, '#e4ddcf', MERMER); K.cati(0, y + 2.42, 0, 2.6, 2.6, 5);
    K.g.add(IZ.koy(IZ.silindir(0.03, 0.05, 2.2, 5, '#b9bcbc', METAL), 0.9, y + 2.4, 0.6));
    K.levha('ampul', 0.9 - 0.08, y + 4.55, 0.68, 0.16, 0.16, 0);
    // Giriş saçağı ve ağaçlar
    K.kutu(0, 1.45, 3.75, 2.6, 0.12, 0.8, '#e4ddcf', DUZ);
    [[-3.3, 3.45], [3.3, 3.45]].forEach(([x, z]) => K.P.palmiye(K.g, x, 0.12, z, 1.1));
    return K.bitir();
  };

  // Dar cepheli kule: ortada balkon sırası, iki yanda dolu şerit, tepede başlık
  M['ege-palas'] = function () {
    const K = kurucu(37), B = '#d8c4a8', kat = 18, katH = 0.92, y0 = 1.9, H = kat * katH, w = 3.9, d = 3.2;
    K.taban(4.7, 4.5);
    K.kutle(0, 0.12, 0, 4.4, 1.6, 4.1, '#cdb898', SIVA); K.kutu(0, 1.7, 0, 4.55, 0.14, 4.25, '#e6d9c2', DUZ);
    for (const [a, u, e] of [[0, 2.05, 4.0], [PI / 2, 2.2, 3.7], [PI, 2.05, 4.0], [-PI / 2, 2.2, 3.7]]) K.pencereler(Math.sin(a) * u, 0.25, Math.cos(a) * u, a, e, 1, 1, 5, 0.6, 1.15, { kume: 'salon' });
    K.kutu(0, y0, 0, w, H, d, B, SIVA);
    for (const s of [1, -1]) {
      const ry = s > 0 ? 0 : PI, z = s * d / 2;
      for (let k = 0; k < kat; k++) {
        const y = y0 + k * katH;
        K.bant(0, y, z, ry, 2.5, 0.07, 0.42, '#eadfca');
        K.bant(0, y + 0.07, z + s * 0.38, ry, 2.5, 0.28, 0.035, '#8fb5ad', { doku: 'cam' });
      }
      for (const u of [-1.29, 0, 1.29]) K.kutu(u, y0, z + s * 0.2, 0.09, H, 0.44, '#e2d2b8', SIVA);
      K.pencereler(0, y0 + 0.1, z, ry, 2.5, kat, katH, 4, 0.5, 0.7);
      for (const u of [-1.62, 1.62]) K.pencereler(u, y0 + 0.22, z, ry, 0.5, kat, katH, 1, 0.24, 0.46, { yanan: 0.4 });
    }
    for (const s of [1, -1]) { K.pencereler(s * w / 2, y0 + 0.2, 0, s * PI / 2, 2.7, kat, katH, 3, 0.44, 0.5); K.kutu(s * (w / 2 + 0.03), y0, 0, 0.08, H, 0.2, '#e2d2b8', SIVA); }
    const y = y0 + H;
    K.kutu(0, y, 0, w + 0.24, 0.16, d + 0.3, '#eadfca', DUZ); K.kutle(0, y + 0.16, 0, w - 0.3, 1.25, d - 0.3, B, SIVA); K.kutu(0, y + 1.4, 0, w - 0.1, 0.12, d - 0.1, '#eadfca', DUZ);
    K.tabela(0, y + 0.55, d / 2 - 0.13, 0, 2.6); K.tabela(0, y + 0.55, -d / 2 + 0.13, PI, 2.6);
    K.kutle(0.4, y + 1.52, -0.2, 1.7, 0.7, 1.4, '#cbb596'); K.cati(-0.9, y + 1.52, 0, 0.8, 1.8, 3);
    K.kutu(0, 1.3, 2.35, 1.6, 0.1, 0.7, '#8a4a3c', DUZ);
    for (const x of [-1.9, 1.9]) K.P.palmiye(K.g, x, 0.12, 2.1, 0.8);
    return K.bitir();
  };

  // Hafif kırık planlı cam gövde, iki ucunda açık renk taş şerit, üstte geri çekilen çatı katı
  M['movenpick-izmir'] = function () {
    const K = kurucu(41), CAM = '#5f959b', kat = 8, katH = 0.98, y0 = 1.35, H = kat * katH;
    K.taban(5.4, 5.0);
    const plan = [[-2.3, 1.55], [-1.3, 1.95], [1.3, 1.95], [2.3, 1.55], [2.3, -1.9], [-2.3, -1.9]];
    K.g.add(IZ.koy(IZ.kabarik(plan.map(([x, z]) => [x * 0.95, z * 0.95]), 1.25, '#49575d', { doku: 'cam' }), 0, 0.12, 0), IZ.koy(IZ.kabarik(plan, H, CAM, { doku: 'cam', puruz: 0.12, saf: true }), 0, y0, 0), IZ.koy(IZ.kabarik(plan.map(([x, z]) => [x * 1.04, z * 1.04]), 0.16, '#e9e5da', DUZ), 0, y0 + H, 0));
    for (let i = 0; i < 6; i++) {
      const a = plan[i], b = plan[(i + 1) % 6], w = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ry = Math.atan2(a[1] - b[1], b[0] - a[0]), n = Math.max(2, Math.round(w / 0.62));
      K.pencereler(mx * 0.95, 0.25, mz * 0.95, ry, w * 0.92, 1, 1, n, 0.5, 0.95, { kume: 'salon' });
      K.pencereler(mx, y0 + 0.24, mz, ry, w, kat, katH, n, w / n - 0.1, 0.6, { yanan: 0.45, atla: () => K.r() < 0.42 });
      for (let k = 0; k <= kat; k++) K.bant(mx, y0 + k * katH, mz, ry, w, 0.05, 0.05, '#b9d0d0');
      for (let j = 0; j <= n; j++) { const t = j / n; K.kutu(a[0] + (b[0] - a[0]) * t, y0, a[1] + (b[1] - a[1]) * t, 0.05, H, 0.07, '#a7c3c4', DUZ, ry); }
    }
    for (const s of [-1, 1]) K.kutu(s * 2.3, 0.12, -1.0, 0.34, H + 1.5, 1.9, '#e6e1d5', SIVA);
    const y = y0 + H + 0.16;
    K.kutle(0, y, -0.3, 3.7, 0.95, 2.6, '#e3dfd3'); K.pencereler(0, y + 0.15, 1.0, 0, 3.5, 1, 1, 6, 0.44, 0.6, { kume: 'salon' }); K.kutu(0, y + 0.95, -0.2, 4.1, 0.1, 3.1, '#efece2', DUZ); K.cati(0, y + 1.05, -0.4, 2.6, 1.4, 4);
    K.tabela(0, y0 + H - 0.5, 2.03, 0, 2.3, '#2f5a66');
    K.kutu(0, 1.25, 2.3, 2.4, 0.1, 0.8, '#efece2', DUZ);
    for (const x of [-2.2, 2.2]) K.P.palmiye(K.g, x, 0.12, 2.15, 0.85);
    K.insan(0.7, 2.35, '#3a3f45'); K.insan(-0.9, 2.3, '#a88e5c');
    return K.bitir();
  };

  // Sağır mermer taban üstünde pembe taş çerçeveli derin pencere ızgarası
  M['key-hotel'] = function () {
    const K = kurucu(53), B = '#e6dfd0', S = '#d8b59c', kat = 4, katH = 1.12, y0 = 2.0, H = kat * katH, w = 4.6, d = 3.6;
    K.taban(5.5, 4.7);
    K.kutle(0, 0.12, 0, w + 0.12, 1.75, d + 0.12, B, MERMER); K.kutu(0, 1.85, 0, w + 0.24, 0.16, d + 0.24, S, SIVA);
    K.kutu(0, y0, 0, w - 0.5, H, d - 0.5, '#39444a', { doku: 'cam' });
    for (const [a, u, e, n] of [[0, d / 2, w, 8], [PI, d / 2, w, 8], [PI / 2, w / 2, d, 6], [-PI / 2, w / 2, d, 6]]) {
      const sx = Math.sin(a), cz = Math.cos(a);
      K.pencereler(sx * (u - 0.25), y0 + 0.24, cz * (u - 0.25), a, e - 0.3, kat, katH, n, (e - 0.3) / n * 0.7, 0.8, { yanan: 0.6 });
      for (let k = 0; k <= kat; k++) K.kutu(sx * (u - 0.14), y0 + k * katH - (k === kat ? 0.06 : 0), cz * (u - 0.14), e, k ? 0.2 : 0.16, 0.28, B, SIVA, a);
      for (let i = 0; i <= n; i++) { const t = (i / n - 0.5) * (e - 0.3); K.kutu(sx * (u - 0.13) + t * cz, y0, cz * (u - 0.13) - t * sx, i % n ? 0.13 : 0.3, H, 0.3, S, SIVA, a); }
      if (a !== PI) K.pencereler(sx * (u + 0.06), 0.35, cz * (u + 0.06), a, e - 0.8, 1, 1, n - 2, 0.22, 0.5, { yanan: 0.8, atla: (k, i) => !a && Math.abs(i - (n - 3) / 2) < 1 });
    }
    const y = y0 + H + 0.14;
    K.kutu(0, y, 0, w + 0.2, 0.14, d + 0.2, B, SIVA);
    // Teras katı: geri çekilmiş cam oda ve gölgelik
    K.kutu(-0.4, y + 0.14, -0.3, 2.9, 0.8, 2.0, '#4b585e', { doku: 'cam' }); K.pencereler(-0.4, y + 0.2, 0.7, 0, 2.8, 1, 1, 6, 0.38, 0.64, { kume: 'salon' }); K.kutu(-0.3, y + 0.94, -0.1, 3.4, 0.08, 2.7, '#efeade', DUZ);
    // Kapı ve köşedeki dikey tabela
    K.kutu(0, 0.12, d / 2 + 0.1, 1.0, 1.35, 0.14, '#2b2d30', DUZ); K.levha('salon', 0, 0.2, d / 2 + 0.16, 0.76, 1.1, 0); K.kutu(0, 1.45, d / 2 + 0.3, 1.5, 0.08, 0.6, '#2b2d30', METAL);
    K.kutu(w / 2 + 0.08, 2.9, d / 2 - 0.1, 0.1, 1.5, 0.5, '#2b2d30', DUZ); for (let i = 0; i < 3; i++) K.levha('ampul', w / 2 + 0.12, 3.05 + i * 0.44, d / 2 - 0.1, 0.26, 0.28, PI / 2);
    K.P.palmiye(K.g, -2.3, 0.12, 2.05, 0.9); K.P.palmiye(K.g, 2.3, 0.12, 2.05, 0.9);
    K.insan(0.5, 2.15, '#4d5f75'); K.insan(1.3, 2.1, '#8a4a42');
    return K.bitir();
  };

  // Köşesi pahlı, sıra pencereli açık taş blok; üstte geri çekilen teras katı
  M['izmir-marriott'] = function () {
    const K = kurucu(67), B = '#d3c5ae', kat = 6, katH = 0.98, y0 = 1.75, H = kat * katH;
    K.taban(5.5, 5.1);
    const X = 2.35, Z = 2.1, c = 0.85, plan = [[-X, Z], [X - c, Z], [X, Z - c], [X, -Z], [-X, -Z]], buyut = (k) => plan.map(([x, z]) => [x * k, z * k]);
    K.g.add(IZ.koy(IZ.kabarik(plan, 1.55, '#b9a98f', SIVA), 0, 0.12, 0), IZ.koy(IZ.kabarik(buyut(1.03), 0.14, '#e2d7c3', DUZ), 0, 1.62, 0), IZ.koy(IZ.kabarik(plan, H, B, SIVA), 0, y0, 0), IZ.koy(IZ.kabarik(buyut(1.05), 0.2, '#e2d7c3', DUZ), 0, y0 + H, 0));
    for (let i = 0; i < 5; i++) {
      const a = plan[i], b = plan[(i + 1) % 5], w = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ry = Math.atan2(a[1] - b[1], b[0] - a[0]), n = Math.max(2, Math.round(w / 0.62)), s = Math.sin(ry), q = Math.cos(ry);
      K.pencereler(mx, 0.3, mz, ry, w - 0.2, 1, 1, Math.max(1, Math.round(n * 0.7)), 0.6, 1.1, { kume: 'salon' });
      K.pencereler(mx, y0 + 0.2, mz, ry, w - 0.2, kat, katH, n, (w - 0.2) / n * 0.6, 0.66);
      // Pencere aralarındaki düşey taş şeritler cepheye derinlik verir
      for (let j = 0; j <= n; j++) { const t = (j / n - 0.5) * (w - 0.2); K.kutu(mx + t * q + s * 0.05, y0, mz - t * s + q * 0.05, 0.16, H, 0.12, '#ddd0ba', SIVA, ry); }
      for (let k = 1; k < kat; k++) K.bant(mx, y0 + k * katH - 0.04, mz, ry, w, 0.09, 0.08, '#c4b59c', SIVA);
    }
    const y = y0 + H + 0.2;
    K.g.add(IZ.koy(IZ.kabarik(buyut(0.82), 0.95, '#8d8678', SIVA), 0, y, 0), IZ.koy(IZ.kabarik(buyut(0.92), 0.1, '#e2d7c3', DUZ), 0, y + 0.95, 0));
    K.pencereler(-0.35, y + 0.15, Z * 0.82, 0, 2.6, 1, 1, 5, 0.42, 0.65, { kume: 'salon' }); K.pencereler(X * 0.82, y + 0.15, -0.3, PI / 2, 2.6, 1, 1, 5, 0.42, 0.65, { kume: 'salon' });
    K.cati(-0.4, y + 1.05, -0.6, 2.4, 1.8, 4);
    K.tabela(-1.1, y0 + H - 0.42, Z + 0.1, 0, 1.4);
    const kx = X - c / 2, kz = Z - c / 2;
    K.kutu(kx + 0.3, 1.35, kz + 0.3, 1.5, 0.1, 0.7, '#7c2f2c', DUZ, PI / 4);
    for (const [x, z] of [[-2.2, 2.35], [-0.6, 2.35], [2.5, -0.6]]) K.P.palmiye(K.g, x, 0.12, z, 0.75);
    K.insan(2.3, 2.2, '#3a3f45');
    return K.bitir();
  };

  // Dar parselde ince uzun taş kule; yanında daha alçak omuz, gece aşağıdan aydınlanan silmeler
  M['doubletree-izmir'] = function () {
    const K = kurucu(71), B = '#c9ae86', kat = 17, katH = 0.94, y0 = 1.9, H = kat * katH;
    K.taban(4.2, 4.7);
    const govde = (x, w, d, k) => {
      const h = k * katH;
      K.kutu(x, 0.12, 0, w + 0.04, 1.7, d + 0.04, '#41403e', { doku: 'cam' }); K.kutu(x, y0, 0, w, h, d, B, SIVA);
      const kat1 = (y, t) => K.kutu(x, y, 0, w + t, 0.12, d + t, '#ddcaa8', DUZ);
      [y0 - 0.1, y0 + katH * 2, y0 + h - katH * 2].forEach((y) => kat1(y, 0.2)); kat1(y0 + h, 0.34);
    };
    govde(-0.45, 2.3, 3.9, kat); govde(1.25, 1.1, 3.6, 11);
    for (const s of [1, -1]) {
      const ry = s > 0 ? 0 : PI;
      K.pencereler(-0.45, y0 + 0.24, s * 1.95, ry, 2.1, kat, katH, 3, 0.36, 0.52); K.pencereler(1.25, y0 + 0.24, s * 1.8, ry, 0.9, 11, katH, 1, 0.4, 0.52);
      K.pencereler(0.05, 0.2, s * 1.99, ry, 3.0, 1, 1, 4, 0.6, 1.3, { kume: 'salon' });
      for (const u of [-1.5, -0.8, -0.1, 0.6]) K.kutu(u, y0, s * 1.98, 0.1, H, 0.12, '#d6c19c', SIVA);
    }
    K.pencereler(-1.6, y0 + 0.24, 0, -PI / 2, 3.7, kat, katH, 6, 0.34, 0.52); K.pencereler(0.7, y0 + 11 * katH + 0.5, 0, PI / 2, 3.4, 5, katH, 5, 0.34, 0.5); K.pencereler(1.8, y0 + 0.24, 0, PI / 2, 3.4, 11, katH, 5, 0.34, 0.52);
    for (let i = 0; i <= 6; i++) K.kutu(-1.63, y0, (i / 6 - 0.5) * 3.7, 0.12, H, 0.1, '#d6c19c', SIVA);
    // Silmelerin üstünden yukarı vuran ışık çizgileri
    [y0 + 0.03, y0 + katH * 2 + 0.13].forEach((y) => { for (let i = 0; i < 6; i++) K.levha('ampul', -1.68, y, ((i + 0.5) / 6 - 0.5) * 3.7, 0.16, 0.05, -PI / 2); for (let i = 0; i < 3; i++) K.levha('ampul', -0.45 + (i - 1) * 0.7, y, 2.05, 0.16, 0.05, 0); });
    // Çatı terası: cam korkuluk, havuz, gölgelik
    const y = y0 + H + 0.12;
    K.kutu(-0.45, y, -0.9, 1.9, 0.9, 1.6, '#b9a27e', SIVA); K.pencereler(-0.45, y + 0.12, -0.1, 0, 1.8, 1, 1, 3, 0.46, 0.62, { kume: 'salon' }); K.kutu(-0.45, y + 0.9, -0.7, 2.3, 0.08, 2.2, '#ddcaa8', DUZ);
    K.kutu(-0.45, y, 1.2, 1.5, 0.1, 0.8, SU, { doku: 'duz', puruz: 0.12, saf: true });
    K.kutu(-0.45, y, 1.98, 2.4, 0.3, 0.04, '#a9c0c2', { doku: 'cam' }); K.kutu(-1.62, y, 1.0, 0.04, 0.3, 1.9, '#a9c0c2', { doku: 'cam' });
    K.kutu(0.05, 1.6, 2.2, 2.6, 0.12, 0.5, '#2c2b2a', DUZ); K.tabela(0.05, 1.68, 2.42, 0, 1.8);
    K.P.agac(K.g, -1.75, 2.05, 0.6); K.P.agac(K.g, 1.75, 2.05, 0.6);
    return K.bitir();
  };

  // Çamların önünde V biçiminde iki kanat, ortada yüksek cam salon, önde havuz
  M['kaya-izmir-termal'] = function () {
    const K = kurucu(83), B = '#dccfb6';
    K.taban(10.8, 8.0, '#c6b99c'); K.cim(0, 0.2, 10.4, 7.4);
    const kanat = (x, z, ry, w, kat, n) => {
      const c = Math.cos(ry), q = Math.sin(ry), h = kat * 0.95 + 0.2, d = 1.8, on = [x + q * d / 2, z + c * d / 2], arka = [x - q * d / 2, z - c * d / 2];
      K.kutu(x, 0.12, z, w, h, d, B, SIVA, ry); K.kutu(x, h + 0.12, z, w + 0.2, 0.14, d + 0.3, '#efe6d3', DUZ, ry);
      K.pencereler(on[0], 0.35, on[1], ry, w - 0.2, kat, 0.95, n, (w - 0.2) / n * 0.62, 0.64); K.pencereler(arka[0], 0.35, arka[1], ry + PI, w - 0.2, kat, 0.95, n, (w - 0.2) / n * 0.5, 0.55);
      for (let k = 1; k < kat; k++) { K.bant(on[0], 0.2 + k * 0.95, on[1], ry, w, 0.07, 0.34, '#efe6d3'); K.bant(on[0] + q * 0.3, 0.27 + k * 0.95, on[1] + c * 0.3, ry, w, 0.24, 0.035, '#c9b999', DUZ); }
      for (let i = 0; i <= n; i += 2) { const u = (i / n - 0.5) * (w - 0.1); K.kutu(on[0] + u * c + q * 0.17, 0.12, on[1] - u * q + c * 0.17, 0.09, h, 0.34, '#e6dac2', SIVA, ry); }
      K.cati(x, h + 0.26, z, w * 0.5, 0.6, 3);
    };
    kanat(-2.95, -1.5, 0.42, 4.6, 5, 9); kanat(2.95, -1.5, -0.42, 4.6, 5, 9);
    // Orta gövde
    K.kutle(0, 0.12, -2.35, 2.3, 6.3, 2.2, '#e4d9c2'); K.pencereler(0, 0.4, -1.25, 0, 2.0, 6, 0.98, 3, 0.46, 0.7, { kume: 'salon' }); K.kutu(0, 6.42, -2.35, 2.6, 0.14, 2.5, '#efe6d3', DUZ);
    K.tabela(0, 6.6, -1.3, 0, 1.9);
    // Kavisli çatılı cam salon
    const salon = IZ.koy(IZ.silindir(1.55, 1.55, 3.6, 18, '#6f8d94', { doku: 'cam', puruz: 0.15 }), 0, 0, 0);
    salon.rotation.z = PI / 2; salon.scale.set(0.9, 1, 1); salon.position.set(2.0, 0.12, 0.35); K.g.add(salon);
    for (let i = 0; i <= 6; i++) { const t = new window.THREE.Mesh(new window.THREE.TorusGeometry(1.58, 0.045, 4, 14, PI), IZ.mat('#efe9da', DUZ)); t.rotation.y = PI / 2; t.scale.y = 0.9; K.g.add(IZ.koy(t, -1.6 + i * 0.6, 0.12, 0.35, PI / 2)); }
    for (let i = 0; i < 6; i++) K.levha('salon', -1.3 + i * 0.6, 0.14, 1.95, 0.5, 0.42, 0);
    K.havuz([[-4.2, 1.6], [-2.6, 1.2], [-1.9, 2.0], [-2.3, 3.1], [-3.8, 3.3], [-4.6, 2.5]]);
    K.havuz([[2.3, 2.6], [3.4, 2.3], [4.3, 2.8], [3.9, 3.5], [2.6, 3.5]]);
    for (let i = 0; i < 5; i++) K.sezlong(-0.9 + i * 0.44, 3.0, 0);
    [[-4.9, -2.6, 1.25], [-3.6, -3.4, 1.4], [-1.9, -3.6, 1.2], [1.9, -3.6, 1.35], [3.7, -3.4, 1.45], [4.9, -2.5, 1.2], [5.0, 0.6, 1.0], [-5.0, 0.4, 1.05], [4.9, 3.5, 0.9]].forEach(([x, z, s]) => K.P.cam(K.g, x, z, s));
    [[-1.2, 3.7], [1.4, 3.7]].forEach(([x, z]) => K.P.palmiye(K.g, x, 0.12, z, 0.85));
    K.insan(0.2, 2.4, '#d9d4c8'); K.insan(1.2, 3.1, '#8a4a42');
    return K.bitir();
  };

  // Marinayı yay gibi saran alçak beyaz bloklar
  M['altin-yunus'] = function () {
    const K = kurucu(97), B = '#f1eee6';
    K.taban(11.2, 8.4, '#d5cab2');
    // Koy: kıvrımlı rıhtım, su, ahşap iskeleler
    const yay = (R, n) => { const l = []; for (let i = 0; i <= n; i++) { const a = PI * i / n; l.push([Math.cos(a) * R, 3.9 - Math.sin(a) * R * 0.95]); } return l; };
    K.g.add(IZ.koy(IZ.kabarik(yay(3.75, 18), 0.05, '#efe9dc', MERMER), 0, 0.12, 0), IZ.koy(IZ.kabarik(yay(3.45, 18), 0.08, '#4a95ab', { doku: 'duz', puruz: 0.1, saf: true }), 0, 0.12, 0));
    // Bloklar: her biri kendi açısında, teras teras yükselir
    [[-4.35, 1.5, 1.22, 3.4, 3], [-2.75, -1.55, 0.62, 3.7, 4], [0.45, -2.75, 0, 3.4, 5], [3.4, -1.7, -0.62, 3.6, 4], [4.45, 1.5, -1.25, 3.2, 3]].forEach(([x, z, ry, w, kat], no) => {
      const c = Math.cos(ry), q = Math.sin(ry), d = 1.5, n = Math.round(w / 0.5);
      K.kutu(x, 0.12, z, w, 0.62, d + 0.5, '#dcd3c0', SIVA, ry);
      for (let k = 0; k < kat; k++) {
        const y = 0.74 + k * 0.84, ger = k * 0.09, ox = x - q * ger, oz = z - c * ger, D = d - ger * 0.6;
        K.kutu(ox, y, oz, w, 0.84, D, B, SIVA, ry);
        const fx = ox + q * D / 2, fz = oz + c * D / 2;
        K.pencereler(fx, y + 0.12, fz, ry, w - 0.2, 1, 1, n, 0.34, 0.6); K.pencereler(ox - q * D / 2, y + 0.28, oz - c * D / 2, ry + PI, w - 0.2, 1, 1, n, 0.22, 0.34, { yanan: 0.35 });
        K.bant(fx, y - 0.02, fz, ry, w, 0.3, 0.32, '#f7f5ee', SIVA); // dolu parapetli balkon
        for (let i = 0; i <= n; i += 1) { const u = (i / n - 0.5) * (w - 0.06); K.kutu(fx + u * c + q * 0.14, y, fz - u * q + c * 0.14, 0.06, 0.84, 0.28, '#f7f5ee', SIVA, ry); }
      }
      const h = 0.74 + kat * 0.84;
      K.kutu(x - q * 0.2, h, z - c * 0.2, w + 0.1, 0.16, d - 0.1, '#faf8f2', SIVA, ry);
      K.kutle(x + c * (w / 2 - 0.5) - q * 0.25, h + 0.1, z - q * (w / 2 - 0.5) - c * 0.25, 0.9, 0.75, 1.0, B, SIVA, ry); // merdiven kulesi
      if (no === 2) K.tabela(x - 0.4, h + 0.2, z + 0.55, 0, 1.7);
      K.pencereler(x + q * (d + 0.5) / 2, 0.2, z + c * (d + 0.5) / 2, ry, w - 0.4, 1, 1, 4, 0.6, 0.42, { kume: 'salon' });
    });
    // İskeleler ve bağlı tekneler
    const tekne = (x, z, ry, b, yelken) => {
      const t = new window.THREE.Group();
      t.add(IZ.kabarik([[-0.5 * b, -0.15 * b], [0.28 * b, -0.15 * b], [0.62 * b, 0], [0.28 * b, 0.15 * b], [-0.5 * b, 0.15 * b]], 0.16 * b, '#f4f2ec', DUZ), IZ.koy(IZ.kutu(0.42 * b, 0.12 * b, 0.19 * b, yelken ? '#a98a63' : '#46606e', DUZ), -0.05 * b, 0.16 * b, 0));
      if (yelken) t.add(IZ.koy(IZ.silindir(0.012, 0.02, 1.7 * b, 4, '#d5d6d2', METAL), 0.08 * b, 0.16 * b, 0), IZ.koy(IZ.kutu(0.46 * b, 0.05, 0.05, '#e9e3d4', DUZ), -0.16 * b, 0.42 * b, 0));
      K.g.add(IZ.koy(t, x, 0.2, z, ry));
    };
    K.kutu(0, 0.24, 2.3, 0.26, 0.06, 2.6, '#a3845e', AHSAP); K.kutu(-1.7, 0.24, 3.0, 0.22, 0.06, 1.7, '#a3845e', AHSAP); K.kutu(1.7, 0.24, 3.0, 0.22, 0.06, 1.7, '#a3845e', AHSAP);
    [[0.6, 1.6, 1, 1], [0.62, 2.2, 0.9, 0], [0.6, 2.8, 1, 1], [-0.6, 1.8, 1, 1], [-0.62, 2.4, 0.85, 0], [-0.6, 3.0, 1.05, 1], [2.25, 2.7, 0.8, 0], [2.3, 3.3, 0.9, 1], [-2.25, 2.7, 0.8, 1], [-2.3, 3.3, 0.85, 0]].forEach(([x, z, b, y]) => tekne(x, z, x > 0 ? 0 : PI, b, y));
    [[-3.3, 0.6], [-2.2, 0.1], [-0.9, -0.4], [1.0, -0.4], [2.2, 0.1], [3.3, 0.6], [-5.2, 3.7], [5.2, 3.7]].forEach(([x, z], i) => K.P.palmiye(K.g, x, 0.12, z, 0.72 + (i % 3) * 0.08));
    K.insan(-1.4, 0.2, '#4d5f75'); K.insan(1.5, 0.2, '#a88e5c');
    return K.bitir();
  };

  // Yuvarlak köşeli balkonlar gemi güvertesi gibi: bir kanat denize basamaklanır, öteki açıyla döner
  M['swissotel-cesme'] = function () {
    const K = kurucu(101), B = '#ddd6c0', kat = 9, katH = 0.86;
    K.taban(9.6, 8.0, '#cdbf9f'); K.cim(0, 1.6, 9.2, 4.6);
    // Uçları yuvarlak dikdörtgen plan: x0..x1 arası, derinlik d
    const oval = (x0, x1, d) => { const l = [], e = d / 2, n = 6; for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI * i / n; l.push([x1 - e + Math.cos(a) * e, Math.sin(a) * e]); } for (let i = 0; i <= n; i++) { const a = PI / 2 + PI * i / n; l.push([x0 + e + Math.cos(a) * e, Math.sin(a) * e]); } return l; };
    const kanat = (x, z, ry, w, basamak) => {
      const g2 = new window.THREE.Group(), c = Math.cos(ry), q = Math.sin(ry), d = 1.9;
      for (let k = 0; k < kat; k++) {
        const kis = basamak ? Math.max(0, k - 2) * 0.42 : 0, x0 = -w / 2 + kis, y = 0.95 + k * katH, orta = (x0 + w / 2) / 2, ww = w / 2 - x0, n = Math.max(2, Math.round((ww - 0.8) / 0.5));
        g2.add(IZ.koy(IZ.kabarik(oval(x0 + 0.22, w / 2 - 0.1, d - 0.3), katH, '#566168', { doku: 'cam' }), 0, y, 0), IZ.koy(IZ.kabarik(oval(x0, w / 2, d + 0.2), 0.36, k % 2 ? B : '#e4deca', SIVA), 0, y, 0));
        for (const s of [1, -1]) K.pencereler(x + orta * c + s * q * (d / 2 - 0.13), y + 0.38, z - orta * q + s * c * (d / 2 - 0.13), ry + (s < 0 ? PI : 0), ww - 0.9, 1, 1, n, 0.36, 0.42);
      }
      const x0 = -w / 2 + (basamak ? (kat - 3) * 0.42 : 0), y = 0.95 + kat * katH;
      g2.add(IZ.koy(IZ.kabarik(oval(x0, w / 2, d + 0.24), 0.2, '#ece7d7', DUZ), 0, y, 0));
      g2.add(IZ.koy(IZ.kabarik(oval(-w / 2 + 0.2, w / 2, d + 0.1), 0.85, '#6b747a', { doku: 'cam' }), 0, 0.12, 0));
      for (const s of [1, -1]) K.pencereler(x + s * q * (d / 2 + 0.05), 0.22, z + s * c * (d / 2 + 0.05), ry + (s < 0 ? PI : 0), w - 2, 1, 1, 5, 0.6, 0.66, { kume: 'salon' });
      K.g.add(IZ.koy(g2, x, 0, z, ry));
    };
    kanat(-1.8, -1.9, 0.28, 5.2, true); kanat(2.7, -1.6, -0.5, 3.7, false);
    // İki kanadın birleştiği taş kule
    K.kutle(0.95, 0.12, -2.35, 1.6, 10.0, 1.8, '#e2dbc6'); K.kutu(0.95, 10.1, -2.35, 1.8, 0.12, 2.0, '#ece7d7', DUZ); K.pencereler(0.95, 1.2, -1.45, 0, 1.2, 9, 0.92, 2, 0.3, 0.44); K.tabela(0.95, 9.45, -1.42, 0, 1.3); K.cati(0.95, 10.2, -2.35, 0.8, 0.9, 2);
    // Alçak giriş ve bahçe
    K.kutle(0.7, 0.12, -0.1, 3.4, 1.0, 1.5, '#e4deca'); K.pencereler(0.7, 0.25, 0.65, 0, 3.2, 1, 1, 6, 0.44, 0.68, { kume: 'salon' }); K.kutu(0.7, 1.12, 0, 3.8, 0.1, 1.9, '#ece7d7', DUZ);
    K.havuz([[-3.6, 1.6], [-1.8, 1.2], [0.6, 1.5], [1.6, 2.1], [0.6, 2.9], [-1.6, 2.6], [-3.4, 2.9], [-4.1, 2.2]]);
    for (let i = 0; i < 7; i++) K.sezlong(-3.2 + i * 0.62, 3.3, 0);
    for (const [x, z] of [[-3.0, 3.7], [-1.6, 3.7], [-0.2, 3.7]]) { K.g.add(IZ.koy(IZ.silindir(0.02, 0.02, 0.62, 4, '#8a6b48', AHSAP), x, 0.12, z), IZ.koy(IZ.koni(0.42, 0.26, 8, '#b59a6a', { doku: 'duz' }), x, 0.66, z)); }
    [[-4.4, 0.6], [-4.4, 3.5], [1.6, 3.4], [2.8, 2.6], [4.2, 1.4], [4.3, 3.3], [3.2, 0.9]].forEach(([x, z], i) => K.P.palmiye(K.g, x, 0.12, z, 0.95 + (i % 3) * 0.1));
    K.insan(1.9, 1.4, '#a88e5c'); K.insan(2.3, 1.6, '#4d5f75');
    return K.bitir();
  };

  IZ.yapilar = Object.assign(IZ.yapilar || {}, M);
})();
