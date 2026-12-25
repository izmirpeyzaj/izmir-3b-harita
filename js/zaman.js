// "Zaman yolculuğu": Konak Meydanı ve Kordon'un 1900'lerin başındaki hâli ile bugünü, aynı kameradan yan yana.
// Bölme çizgisinin solu geçmiş, sağı bugündür. İki dönem aynı sahnede durur; js/goruntu.js her karede sahneyi iki kez,
// makasla (scissor) ayrılmış iki yarıya çizer. Geçmiş çizilirken bugünün yapıları yalnız o çizim boyunca gizlenir,
// bu yüzden kapanınca geri alınacak bir görünürlük kalmaz. 3B parçalar ilk açılışta kurulur, kapanınca bellekten silinir.
//
// Kaynaklar (her bilgi en az iki kaynakta):
// - Sarıkışla 1826-1829, yıkımı 1955: S. Karabulut, "Izmir Konak Square (1922-1970)", ÇTTAD XVI/33, 2016 (s. 261, 265);
//   Alpaslan ve Gülenç, "İzmir Sarıkışla'nın İnşa Evreleri", TÜBA-KED 19, 2019; Levantine Heritage, "Old photos of Smyrna".
// - Hükümet Konağı 1872, Saat Kulesi 1901: Karabulut (s. 261); İzmir İl Kültür ve Turizm Müdürlüğü; Levantine Heritage.
//   1970 yangını ve yeniden yapım: Karabulut; Yeni Asır, 9 Temmuz 2021; Levantine Heritage ("aynı üslupta yeniden yapıldı").
// - Gümrük, 1880: S. Kula Say, "Vallaury's Late Works", ODTÜ MFD, 2014 (Zandi-Sayek 2012'ye dayanarak); Yeni Asır, 15 Haziran 2026.
// - Rıhtım 1869-1875, 3,5 km uzunluk, 18,5 m genişlik: V. Hastaoglou-Martinidis, İTÜ A|Z, 2011; S. Zandi-Sayek, "Struggles over the
//   Shore: Building the Quay of Izmir, 1867-1875".
// - Atlı tramvay, 1880'ler, Konak-Punta: Karabulut (s. 263); Ege Üniversitesi, "İzmir Kentiçi Ulaşımda Raylı Sistemlerin Tarihi", 2022.
// - Yangın, 13 Eylül 1922: Karabulut (s. 262); F. Gadmer'in 1922-23 rıhtım fotoğrafları (Albert Kahn, Wikimedia Commons).
// Biçimler fotoğraflardan: Sébah ve Joaillier, Bonfils, Rubellin ve dönemin kartpostalları (levantineheritage.com: smyrna, clockt, sarikisla).
// Temsilî olanlar: ölçüler, evlerin tek tek yerleri ve sayısı, arka mahalle dokusu, tekneler, iskele ve insanlar.
(function () {
  const THREE = window.THREE, IZ = window.IZ, S = IZ.sahne, O = IZ.oyun && IZ.oyun.ortak;
  if (!S || !O || !IZ.kesfet) return;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), el = IZ.kesfet.el, PI = Math.PI, koy = IZ.koy;
  const sakin = window.matchMedia('(prefers-reduced-motion: reduce)');

  // [yıl, başlık, metin, kamera, hedef, çizginin önerilen yeri (ziyaretçi çizgiyi tutana kadar)]
  const DURAKLAR = [
    ['1905 dolayı', 'Konak Meydanı', 'Solda geçen yüzyılın başı, sağda bugün. Saat Kulesi ile Yalı Camii iki yanda da yerinde, çevreleri ise neredeyse baştan kuruldu.', [-33, 13.5, 1], [2, 2.2, 10], 0.58],
    ['1829-1955', 'Sarıkışla', 'Kentin en büyük yapılarından biri olan kışla 1829\'da tamamlandı. 1955\'te yıkıldı; yeri bugünkü Konak Meydanı\'nın bir parçası oldu.', [-34, 8.5, 5], [-7, 1.6, 23], 0.66],
    ['1872 ve 1901', 'Hükümet Konağı ve Saat Kulesi', 'Konak 1872\'de, kule 1901\'de tamamlandı. Konak 1970\'te yandı ve eski görünüşüne sadık kalınarak yeniden yapıldı.', [-19, 5.4, -4.5], [1.2, 3.6, 7.4], 0.68],
    ['19. yüzyıl sonu', 'Gümrük', 'Dussaud Kardeşler\'in kurduğu limanla birlikte bir gümrük binası da yapıldı; bitişi için kaynaklar 1880 ya da 1890 der. Büyüyüp değişen bu yer bugün Konak Pier.', [-17, 7.5, -37], [4, 0.8, -24.5], 0.58],
    ['1875 sonrası', 'Birinci Kordon', '3,5 kilometrelik rıhtım 1869 ile 1875 arasında denizin kıyısına kuruldu. Cumbalı evlerin önünden 1880\'lerde atlı tramvay geçmeye başladı.', [17.9, 1.75, -48.6], [8.6, 1.25, -36.2], 0.68],
    ['13 Eylül 1922 ve sonrası', 'Yangın ve yeniden kuruluş', '13 Eylül 1922\'de çıkan büyük yangın kentin önemli bir bölümünü ve rıhtım boyundaki pek çok yapıyı yok etti. Şehir yeniden kuruldu; bugünün Kordon\'u aynı kıyıda uzanıyor. Solda yangından önceki rıhtımı, sağda bugünü görüyorsunuz.', [-15, 15, -55], [15, 0, -34], 0.5]
  ];
  const YERLER = { 'saat-kulesi': 0, 'konak-pier': 3, 'birinci-kordon': 4, pasaport: 4 };
  const KAYNAK = [
    ['Çağdaş Türkiye Tarihi Araştırmaları Dergisi, 2016', 'https://dergipark.org.tr/tr/pub/cttad/issue/37013/424452'],
    ['TÜBA-KED, 2019 (Sarıkışla)', 'https://dergipark.org.tr/en/pub/tubaked/article/809940'],
    ['İzmir İl Kültür ve Turizm Müdürlüğü', 'https://izmir.ktb.gov.tr/EN-239231/government-house.html'],
    ['ODTÜ Mimarlık Fakültesi Dergisi, 2014 (gümrük)', 'https://open.metu.edu.tr/bitstream/handle/11511/50711/43-64.pdf'],
    ['İTÜ A|Z, 2011 (rıhtım)', 'https://www.az.itu.edu.tr/jfa/article/download/638/611/1777'],
    ['Levantine Heritage (fotoğraflar)', 'https://levantineheritage.com/old-smyrna-photos.html']
  ];
  // 1905'te de ayakta olan ve haritada özgün hâliyle duran yapılar
  const KALAN = new Set(['yali-camii', 'kizlaragasi', 'polikarp', 'hisar-camii', 'kestanepazari-camii', 'salepcioglu-camii', 'kadifekale', 'ataturk-muzesi', 'izmir-etnografya-muzesi', 'aziz-yuhanna-katedrali', 'aziz-vukolos-kilisesi']);

  // Bunlar da ayaktaydı ama sonradan eklenen parçaları (ay yıldızlar, bugünün trenleri: userData.yeni) olmadan yeniden kurulur
  const ESKILENEN = ['saat-kulesi', 'alsancak-gari', 'basmane-gari'];

  // ---------- Yerleşim (dünya konumu: x doğu, z güney) ----------
  // Rıhtım çizgisi güneyden kuzeye; bugünkü kıyının hemen açığından geçer ki yeni dolgu taş döşemenin altında kalsın
  const KIYI = [[-23, 41], [-22.6, 16], [-20.4, 7], [-13.4, -0.8], [-7.6, -6.6], [-6.2, -20.8], [7.4, -23.2], [7.4, -35.6], [22.2, -50.2], [31.5, -64.5], [38, -72]];
  const EV_BAS = 6, TAS = 0.1; // evler bu köşeden kuzeye dizilir; TAS: rıhtım döşemesinin kotu
  const kenarlar = KIYI.slice(1).map((b, i) => {
    const a = KIYI[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    return { a, b, L, ux, uz, nx: -uz, nz: ux, ry: Math.atan2(uz, -ux) }; // n: karaya bakan yön, ry: +z yüzünü denize çevirir
  });
  const uzerinde = (k, s, o) => [k.a[0] + k.ux * s + k.nx * o, k.a[1] + k.uz * s + k.nz * o];
  function kiyiya(x, z) { // [uzaklık, kara tarafında mı]
    let en = 1e9, ic = 1;
    kenarlar.forEach((k) => {
      const dx = x - k.a[0], dz = z - k.a[1], s = Math.min(k.L, Math.max(0, dx * k.ux + dz * k.uz)), d = Math.hypot(dx - k.ux * s, dz - k.uz * s);
      if (d < en - 1e-6) { en = d; ic = dx * k.nx + dz * k.nz; }
    });
    return [en, ic > 0];
  }
  const karma = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

  // ---------- Yapı parçaları ----------
  const SIVA = { doku: 'siva' }, DUZ = { doku: 'duz' }, TASD = { doku: 'tas' }, AHSAP = { doku: 'ahsap' }, KIREMIT = { doku: 'kiremit' }, CAM = { doku: 'cam', puruz: 0.25 };
  const CAM_R = '#3a464c', KIR = '#b06a4c', BEJ = '#e9e2d2';
  const K = (g, w, h, d, x, y, z, renk, o, ry) => { const m = koy(IZ.kutu(w, h, d, renk, o || DUZ), x, y, z, ry); g.add(m); return m; };
  // Kırma çatı: mahya x boyunca, saçak payı e
  function kirma(w, d, h, e, renk) {
    const a = w / 2 + e, b = d / 2 + e, m = Math.max(0.05, a - b), g = new THREE.BufferGeometry(), p = [];
    const dort = (q) => p.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
    dort([[-a, 0, b], [a, 0, b], [m, h, 0], [-m, h, 0]]); dort([[a, 0, -b], [-a, 0, -b], [-m, h, 0], [m, h, 0]]);
    p.push(a, 0, b, a, 0, -b, m, h, 0, -a, 0, -b, -a, 0, b, -m, h, 0);
    dort([[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]]); // saçak altı
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    const ag = new THREE.Mesh(g, IZ.mat(renk || KIR, KIREMIT));
    ag.castShadow = ag.receiveShadow = true;
    return ag;
  }
  // Pencere: söve, gömülü cam, kayıt, denizlik; istenirse yana açılmış panjur. Yüzü +z.
  function pencere(g, x, y, z, w, h, panjur, alinlik) {
    K(g, w + 0.1, h + 0.1, 0.05, x, y - 0.05, z, BEJ);
    K(g, w, h, 0.056, x, y, z, CAM_R, CAM);
    K(g, 0.02, h, 0.066, x, y, z, '#d8d0bf'); K(g, w, 0.02, 0.066, x, y + h * 0.66, z, '#d8d0bf');
    K(g, w + 0.16, 0.035, 0.12, x, y - 0.07, z + 0.02, BEJ);
    if (panjur) for (const s of [-1, 1]) K(g, w * 0.5, h, 0.03, x + s * (w * 0.75 + 0.04), y, z + 0.035, panjur, AHSAP);
    if (alinlik) K(g, w + 0.2, 0.05, 0.13, x, y + h + 0.07, z + 0.02, BEJ);
  }
  function kapi(g, x, z, w, h, renk) {
    g.add(koy(IZ.kemerli(w + 0.16, h + 0.12, 0.07, w, h, BEJ, DUZ), x, 0.08, z + 0.02));
    K(g, w, h - 0.03, 0.03, x, 0.08, z + 0.005, renk, AHSAP);
    K(g, 0.015, h * 0.8, 0.04, x, 0.08, z + 0.008, '#2b231c'); K(g, w + 0.2, 0.08, 0.26, x, 0, z + 0.08, '#cfc7b6', TASD);
  }
  // Kordon evi (Sébah ve Joaillier'nin 1890 dolayı rıhtım fotoğrafından): dar cephe, kemerli kapı, panjurlu uzun pencereler,
  // üst katta ahşap cumba ya da demir balkon, silme ve korkuluklu dam. Ön yüzü z = 0, derinlik -z.
  const KAT = 1.14;
  const CEPHE = ['#e6dcc6', '#d9c6a2', '#e3cfae', '#d8d3c5', '#cdb48e', '#e2c9b4', '#c9cdc0', '#dfd0a6'], PANJUR = ['#5d6f5c', '#6f7f86', '#7c5b43', '#8b8f80', '#4e5f58'];
  function kordonEvi(w, kat, i) {
    const g = new THREE.Group(), r = (k) => karma(i, k), D = 2.3, h = kat * KAT, renk = CEPHE[i % CEPHE.length], panjur = PANJUR[Math.floor(r(1) * 5)];
    K(g, w, h, D, 0, 0, -D / 2, renk, r(2) < 0.12 ? TASD : SIVA);
    K(g, w + 0.03, 0.26, 0.05, 0, 0, 0.01, '#b9ae98', TASD);
    for (const s of [-1, 1]) for (let y = 0; y < h - 0.2; y += 0.24) K(g, (y / 0.24) % 2 < 1 ? 0.14 : 0.1, 0.21, 0.035, s * (w / 2 - 0.06), y + 0.02, 0.008, BEJ, DUZ);
    for (let k = 1; k <= kat; k++) K(g, w + 0.04, 0.07, 0.1, 0, k * KAT - 0.1, 0.03, BEJ);
    const n = Math.max(2, Math.round((w - 0.2) / 0.66)), ara = (w - 0.16) / n, orta = n % 2 ? (n - 1) / 2 : Math.floor(r(3) * 2) + n / 2 - 1;
    const tur = Math.floor(r(4) * 3), giris = r(5) < 0.5 ? 0 : n - 1;
    for (let c = 0; c < n; c++) {
      const x = (c + 0.5) * ara - (w - 0.16) / 2;
      if (c === giris || (n > 3 && c === n - 1 - giris)) kapi(g, x, 0, 0.32, 0.86, c === giris ? '#4a3527' : '#5b4a38');
      else pencere(g, x, 0.36, 0, 0.23, 0.5, panjur, false);
      for (let k = 1; k < kat; k++) {
        const y = k * KAT;
        if (c === orta && k === 1 && tur < 2) continue;
        pencere(g, x, y + 0.2, 0, 0.23, 0.62, r(c + k * 7) < 0.8 ? panjur : null, k === 1);
      }
    }
    const x = (orta + 0.5) * ara - (w - 0.16) / 2;
    if (kat > 1 && tur < 2) {
      // Kapalı cumba: konsollar, çepeçevre pencere, saçak
      const cw = Math.min(0.74, w * 0.5), y = KAT - 0.02, ahsap = ['#8a7a63', '#a39a86', '#6d5b49', '#b9ad95'][Math.floor(r(6) * 4)];
      K(g, cw, 0.9, 0.36, x, y, 0.18, ahsap, AHSAP); K(g, cw + 0.08, 0.05, 0.42, x, y, 0.2, BEJ); K(g, cw + 0.14, 0.06, 0.46, x, y + 0.9, 0.2, BEJ);
      for (let j = 0; j < 3; j++) { const px = x + (j - 1) * (cw / 3 - 0.01); K(g, cw / 3 - 0.03, 0.54, 0.02, px, y + 0.28, 0.358, BEJ); K(g, cw / 3 - 0.08, 0.48, 0.03, px, y + 0.31, 0.36, CAM_R, CAM); K(g, cw / 3 - 0.08, 0.02, 0.04, px, y + 0.62, 0.36, BEJ); }
      for (const s of [-1, 1]) { K(g, 0.02, 0.5, 0.24, x + s * cw / 2, y + 0.3, 0.19, CAM_R, CAM); const kk = K(g, 0.05, 0.3, 0.05, x + s * cw * 0.36, y - 0.26, 0.04, '#4b4a46'); kk.rotation.x = 0.75; }
      g.add(koy(kirma(cw + 0.1, 0.4, 0.1, 0.02), x, y + 0.96, 0.18));
    } else if (kat > 1) {
      // Demir balkon
      const bw = Math.min(0.9, w * 0.6), y = KAT - 0.02;
      pencere(g, x, y + 0.08, 0, 0.27, 0.76, panjur, true);
      K(g, bw, 0.05, 0.36, x, y, 0.18, '#cfc7b6', TASD); K(g, bw, 0.02, 0.02, x, y + 0.32, 0.35, '#34383a');
      for (let j = 0; j <= 10; j++) K(g, 0.012, 0.3, 0.012, x + (j / 10 - 0.5) * (bw - 0.02), y + 0.04, 0.35, '#34383a');
      for (const s of [-1, 1]) { K(g, 0.02, 0.02, 0.34, x + s * (bw / 2 - 0.01), y + 0.32, 0.18, '#34383a'); K(g, 0.05, 0.14, 0.2, x + s * bw * 0.32, y - 0.13, 0.1, BEJ); }
    }
    // Saçak silmesi, damlık korkuluğu ya da kırma çatı
    K(g, w + 0.1, 0.09, 0.2, 0, h, 0.02, BEJ);
    for (let j = 0; j < w / 0.16; j++) K(g, 0.05, 0.05, 0.07, -w / 2 + 0.08 + j * 0.16, h - 0.05, 0.06, BEJ);
    if (r(7) < 0.62) {
      K(g, w, 0.04, 0.09, 0, h + 0.36, 0, BEJ);
      for (const s of [-1, 0, 1]) K(g, 0.12, 0.34, 0.12, s * (w / 2 - 0.06), h + 0.06, 0, renk, SIVA);
      for (let j = 0; j < w / 0.13 - 1; j++) K(g, 0.045, 0.28, 0.045, -w / 2 + 0.13 + j * 0.13, h + 0.08, 0, BEJ);
      K(g, w, 0.05, D, 0, h, -D / 2, '#b9ac95', { doku: 'beton' });
      if (r(8) < 0.6) { K(g, w * 0.45, 0.6, 0.9, w * 0.1, h, -1.3, renk, SIVA); g.add(koy(kirma(w * 0.45, 0.9, 0.24, 0.06), w * 0.1, h + 0.6, -1.3)); }
      if (r(9) < 0.4) { // alınlıklı orta parça ve gönder
        K(g, 0.62, 0.52, 0.12, x, h + 0.05, 0.01, renk, SIVA); K(g, 0.2, 0.34, 0.14, x, h + 0.1, 0.01, CAM_R, CAM);
        g.add(koy(IZ.besikCati(0.76, 0.2, 0.18, BEJ, DUZ), x, h + 0.57, 0.01)); g.add(koy(IZ.silindir(0.012, 0.02, 1.7, 5, '#d8d0bf', AHSAP), x, h + 0.6, -0.1));
      }
    } else g.add(koy(kirma(w, D, 0.55, 0.12), 0, h + 0.08, -D / 2));
    for (let j = 0; j < 2; j++) if (r(10 + j) < 0.75) { const bx = (r(12 + j) - 0.5) * w * 0.8, bz = -0.5 - r(14 + j) * 1.3; K(g, 0.16, 0.85, 0.2, bx, h, bz, '#a88d74', { doku: 'tugla' }); K(g, 0.22, 0.05, 0.26, bx, h + 0.85, bz, '#8d7a68'); }
    return g;
  }

  // Sarıkışla (Bonfils'in genel görünüşü, deniz tarafı fotoğrafı ve meydan kartpostalları): üç katlı, sarımsı kesme taş, sık pencereli
  // uzun kanatlar, kiremit kırma çatı; meydana bakan uçta üç katlı kemerli sofa, deniz köşesinde mazgal dişli çıkma.
  function kisla() {
    const g = new THREE.Group(), T = '#dcc68f', KT = 1.3, H = KT * 3;
    // u boyunca kanat: yüzleri ±z. a: dış yüz ayrıntılı
    function kanat(L, D, ayr) {
      const k = new THREE.Group();
      K(k, L, H, D, 0, 0, 0, T, TASD); K(k, L + 0.1, 0.3, D + 0.1, 0, 0, 0, '#bfae86', TASD);
      for (const y of [KT, KT * 2]) K(k, L + 0.06, 0.07, D + 0.08, 0, y, 0, '#eadcb6');
      K(k, L + 0.2, 0.12, D + 0.22, 0, H - 0.04, 0, '#eadcb6');
      k.add(koy(kirma(L, D, 0.95, 0.24), 0, H + 0.08, 0));
      const n = Math.round(L / 0.68);
      for (let kt = 0; kt < 3; kt++) for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const x = (i + 0.5) * (L / n) - L / 2, y = kt * KT + 0.4;
        if (s * ayr >= 0) { K(k, 0.36, 0.72, 0.05, x, y - 0.05, s * D / 2, '#eadcb6'); K(k, 0.42, 0.04, 0.12, x, y - 0.08, s * D / 2, '#eadcb6'); }
        K(k, 0.26, 0.62, 0.06, x, y, s * D / 2, CAM_R, CAM);
        if (s * ayr >= 0) K(k, 0.018, 0.62, 0.07, x, y, s * D / 2, '#d9d0ba');
      }
      for (let i = 0; i < L / 4; i++) K(k, 0.24, 0.8, 0.3, (i + 0.5) * 4 - L / 2, H + 0.5, (i % 2 ? 0.5 : -0.5), '#a88d74', { doku: 'tugla' });
      return k;
    }
    const kuzey = kanat(21, 3.3, -1), bati = kanat(22, 3.3, 1), dogu = kanat(22, 3.3, 0);
    g.add(koy(kuzey, -7, 0, 18.6)); g.add(koy(bati, -15.85, 0, 31.2, -PI / 2)); g.add(koy(dogu, 1.85, 0, 31.2, PI / 2));
    // Meydana bakan kapı: çıkma, kemer, alınlık
    K(g, 3.4, H + 0.15, 0.5, -7, 0, 16.9, T, TASD); g.add(koy(IZ.besikCati(3.7, 0.8, 0.7, '#eadcb6', TASD), -7, H + 0.15, 16.95));
    g.add(koy(IZ.kemerli(1.7, 2.1, 0.16, 1.1, 1.75, '#eadcb6', TASD), -7, 0, 16.6, PI)); K(g, 1.1, 1.7, 0.06, -7, 0, 16.64, '#4a3a2b', AHSAP);
    for (const y of [KT, KT * 2]) for (const x of [-1, 0, 1]) if (y > KT || x) { K(g, 0.44, 0.84, 0.06, -7 + x, y + 0.36, 16.64, '#eadcb6'); K(g, 0.3, 0.72, 0.07, -7 + x, y + 0.42, 16.64, CAM_R, CAM); }
    // Doğu ucu: üç katlı kemerli sofalar
    for (let kt = 0; kt < 3; kt++) for (const x of [0.4, 1.35, 2.3]) {
      g.add(koy(IZ.kemerli(0.95, KT - 0.08, 0.16, 0.66, 1.02, '#eadcb6', TASD), x, kt * KT + 0.05, 16.72, PI));
      K(g, 0.68, 0.98, 0.03, x, kt * KT + 0.06, 16.92, '#5a5145');
      if (kt) for (let j = 0; j < 6; j++) K(g, 0.02, 0.26, 0.02, x - 0.28 + j * 0.112, kt * KT + 0.06, 16.7, '#3b3a36');
    }
    // Deniz köşesindeki tek katlı yuvarlak çıkma: yüksek taş kaide, kemerli pencereler, mazgal dişleri
    const c = new THREE.Group();
    c.add(koy(IZ.silindir(2.05, 2.15, 1.1, 24, '#cdb988', TASD), 0, 0, 0), koy(IZ.silindir(1.9, 1.9, 1.75, 24, '#e2cf9e', TASD), 0, 1.1, 0), koy(IZ.silindir(2.05, 2.05, 0.12, 24, '#eadcb6', DUZ), 0, 1.05, 0), koy(IZ.silindir(2.1, 2, 0.16, 24, '#eadcb6', DUZ), 0, 2.8, 0));
    for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; K(c, 0.24, 0.3, 0.14, Math.sin(a) * 1.98, 2.94, Math.cos(a) * 1.98, '#eadcb6', TASD, a); }
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * PI * 2, p = new THREE.Group();
      p.add(koy(IZ.kemerli(0.56, 1.35, 0.1, 0.36, 1.12, '#eadcb6', DUZ), 0, 1.24, 1.9)); K(p, 0.36, 1.05, 0.05, 0, 1.26, 1.885, CAM_R, CAM); K(p, 0.02, 1.05, 0.07, 0, 1.26, 1.89, '#d9d0ba');
      p.rotation.y = a; c.add(p);
    }
    g.add(koy(c, -18.4, 0, 18.4));
    return g;
  }

  // Gümrük rıhtımı (Sébah ve Joaillier, Rubellin): taş mendirek üstünde kemerli taş ambar, ortada yüksek kısım, deniz tarafında demir sundurma
  function gumruk() {
    const g = new THREE.Group(), T = '#dcd2ba', L = 15.5;
    K(g, 9.4, 1.6, L + 1.6, 0.2, -1.5, 0, '#b8ad96', TASD); K(g, 9.6, 0.16, L + 1.8, 0.2, 0.02, 0, '#cbbfa6', { doku: 'parke' });
    K(g, 3.9, 1.75, L, 1.9, 0.1, 0, T, SIVA); K(g, 4.1, 0.12, L + 0.2, 1.9, 1.8, 0, BEJ); K(g, 4, 0.25, L + 0.1, 1.9, 0.1, 0, '#b5a88f', TASD);
    g.add(koy(kirma(L, 3.9, 0.75, 0.12, '#8f8b80'), 1.9, 1.92, 0, PI / 2));
    K(g, 1, 0.42, L * 0.7, 1.9, 2.35, 0, '#c9c2b0', SIVA); g.add(koy(IZ.besikCati(1.3, 0.24, L * 0.72, '#7f7c74', { doku: 'metal' }), 1.9, 2.77, 0));
    for (let i = 0; i < 18; i++) for (const s of [-1, 1]) K(g, 0.02, 0.22, 0.3, 1.9 + s * 0.5, 2.47, (i - 8.5) * 0.58, CAM_R, CAM);
    // Orta kısım
    K(g, 4.3, 2.7, 3, 1.9, 0.1, 0, T, SIVA); K(g, 4.55, 0.14, 3.25, 1.9, 2.8, 0, BEJ); g.add(koy(kirma(4.3, 3, 0.7, 0.16), 1.9, 2.94, 0)); g.add(koy(IZ.silindir(0.015, 0.03, 1.8, 5, '#d8d0bf', AHSAP), 1.9, 3.5, 0));
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) {
      const z = (i - 7) * 1.02, x = 1.9 + s * (Math.abs(z) < 1.4 ? 2.15 : 1.95), p = new THREE.Group(), kp = i % 3 === 1;
      p.add(koy(IZ.kemerli(0.72, kp ? 1.42 : 1.12, 0.08, 0.5, kp ? 1.3 : 0.86, BEJ, DUZ), 0, kp ? 0.1 : 0.42, 0)); K(p, 0.5, kp ? 1.22 : 0.8, 0.04, 0, kp ? 0.1 : 0.44, 0, kp ? '#54432f' : CAM_R, kp ? AHSAP : CAM);
      g.add(koy(p, x, 0, z, s * PI / 2));
      if (Math.abs(z) < 1.4) { K(g, 0.05, 0.6, 0.34, x, 1.9, z, CAM_R, CAM); }
    }
    // Sundurma: ince demir direkler, kemerli payandalar, eğik çatı
    for (let i = 0; i <= 10; i++) {
      const z = (i - 5) * (L / 10);
      g.add(koy(IZ.silindir(0.045, 0.06, 1.75, 6, '#3f4443', { doku: 'metal' }), -3.7, 0.1, z));
      g.add(IZ.boru([[-3.7, 1.2, z], [-3.2, 1.75, z], [-2.4, 2.02, z]], 0.025, '#3f4443', { doku: 'metal' }));
      if (i < 10) for (const s of [0, 1]) g.add(IZ.boru([[-3.7, 1.25, z + s * L / 10], [-3.7, 1.65, z + (s ? 0.75 : 0.25) * L / 10], [-3.7, 1.8, z + 0.5 * L / 10]], 0.02, '#3f4443', { doku: 'metal' }));
    }
    const cati = K(g, 4.2, 0.07, L + 0.6, -2.1, 2, 0, '#76746c', { doku: 'metal' }); cati.rotation.z = 0.075;
    // Yükler: balya, sandık, fıçı
    for (let i = 0; i < 46; i++) {
      const x = -3.1 + karma(i, 1) * 2.4, z = (karma(i, 2) - 0.5) * L, t = karma(i, 3);
      if (t < 0.4) K(g, 0.42, 0.3, 0.3, x, 0.18, z, '#b9a274', AHSAP, t * 9); else if (t < 0.75) K(g, 0.34, 0.28, 0.34, x, 0.18, z, '#8f7048', AHSAP, t * 9);
      else g.add(koy(IZ.silindir(0.12, 0.12, 0.34, 9, '#77573a', AHSAP), x, 0.18, z));
    }
    return g;
  }

  // ---------- Deniz: gövde çokgeni burun +x yönünde ----------
  const govde = (L, W) => [[L / 2, 0], [L * 0.34, W * 0.34], [L * 0.12, W * 0.5], [-L * 0.36, W * 0.46], [-L / 2, W * 0.26], [-L / 2, -W * 0.26], [-L * 0.36, -W * 0.46], [L * 0.12, -W * 0.5], [L * 0.34, -W * 0.34]];
  function kayik(renk, yelken) {
    const g = new THREE.Group();
    g.add(koy(IZ.kabarik(govde(1.35, 0.4), 0.13, renk, AHSAP), 0, -0.04, 0), koy(IZ.kabarik(govde(1.5, 0.48), 0.09, renk, AHSAP), 0, 0.09, 0), koy(IZ.kabarik(govde(1.36, 0.37), 0.012, '#4c3b2b', AHSAP), 0, 0.176, 0), koy(IZ.kabarik(govde(1.54, 0.5), 0.02, '#c8b48c', AHSAP), 0, 0.15, 0));
    for (const x of [-0.38, 0, 0.36]) K(g, 0.09, 0.025, 0.4, x, 0.185, 0, '#a98c62', AHSAP);
    if (yelken) {
      g.add(koy(IZ.silindir(0.014, 0.022, 1.5, 5, '#8a6c48', AHSAP), 0.15, 0.1, 0));
      const y = IZ.kabarik([[-0.62, 0.05], [0.2, 0.02], [0.5, 1.45]], 0.015, '#efe6d0', SIVA);
      y.rotation.x = -PI / 2; g.add(koy(y, 0, 0.25, 0.03));
    }
    return g;
  }
  function direk(g, x, h, serenler) {
    g.add(koy(IZ.silindir(0.02, 0.055, h, 6, '#7a5f42', AHSAP), x, 0.4, 0));
    serenler.forEach(([y, w]) => K(g, 0.03, 0.03, w, x, y, 0, '#5e4a35', AHSAP));
    for (const s of [-1, 1]) for (const dx of [-0.5, 0, 0.5]) g.add(IZ.boru([[x + dx, 0.62, s * 0.42], [x, h * 0.8 + 0.3, 0]], 0.008, '#4a443b', DUZ));
  }
  function brik() {
    const g = new THREE.Group();
    g.add(IZ.kabarik(govde(4.9, 1.05), 0.42, '#3a332c', AHSAP), koy(IZ.kabarik(govde(5.2, 1.15), 0.2, '#51483d', AHSAP), 0, 0.42, 0), koy(IZ.kabarik(govde(5.24, 1.18), 0.05, '#e6dcc4', DUZ), 0, 0.5, 0), koy(IZ.kabarik(govde(4.9, 0.98), 0.02, '#a48a62', AHSAP), 0, 0.61, 0));
    K(g, 0.8, 0.28, 0.5, -1.5, 0.6, 0, '#c9b78e', AHSAP);
    direk(g, 1, 4.1, [[2.1, 1.9], [3, 1.5], [3.7, 1.1]]); direk(g, -0.9, 3.8, [[2, 1.8], [2.9, 1.4]]);
    const c = IZ.silindir(0.02, 0.04, 1.5, 5, '#7a5f42', AHSAP); c.rotation.z = -1.25; g.add(koy(c, 2.3, 0.6, 0));
    g.add(IZ.boru([[3.7, 1.05, 0], [1, 4.4, 0], [-0.9, 4.1, 0], [-2.5, 0.7, 0]], 0.008, '#4a443b', DUZ));
    return g;
  }
  function buharli(L, carkli) {
    const g = new THREE.Group(), W = L * 0.17;
    g.add(IZ.kabarik(govde(L * 0.97, W * 0.92), L * 0.05, '#7c3327', { doku: 'metal' }), koy(IZ.kabarik(govde(L, W), L * 0.075, '#26282a', { doku: 'metal' }), 0, L * 0.05, 0), koy(IZ.kabarik(govde(L * 1.004, W * 1.03), 0.05, '#e9e2d0', DUZ), 0, L * 0.118, 0), koy(IZ.kabarik(govde(L * 0.96, W * 0.9), 0.02, '#a78d66', AHSAP), 0, L * 0.125, 0));
    const y = L * 0.13, kw = L * (carkli ? 0.5 : 0.3);
    K(g, kw, 0.42, W * 0.62, -L * 0.04, y, 0, '#ece5d4', AHSAP); K(g, kw + 0.3, 0.05, W * 0.86, -L * 0.04, y + 0.42, 0, '#cdbb94', AHSAP);
    for (let i = 0; i < kw / 0.3; i++) for (const s of [-1, 1]) K(g, 0.15, 0.2, 0.02, -L * 0.04 - kw / 2 + 0.16 + i * 0.3, y + 0.15, s * W * 0.312, CAM_R, CAM);
    K(g, 0.5, 0.34, 0.44, L * 0.08, y + 0.47, 0, '#8a6a48', AHSAP);
    g.add(koy(IZ.silindir(L * 0.021, L * 0.024, L * 0.2, 12, '#23211f', { doku: 'metal' }), -L * 0.05, y + 0.4, 0), koy(IZ.silindir(L * 0.0225, L * 0.0225, L * 0.03, 12, '#a8432c', { doku: 'metal' }), -L * 0.05, y + 0.4 + L * 0.13, 0));
    for (const x of [L * 0.32, -L * 0.33]) g.add(koy(IZ.silindir(0.02, 0.05, L * 0.36, 6, '#8a6c48', AHSAP), x, y, 0));
    g.add(IZ.boru([[L * 0.5, y, 0], [L * 0.32, y + L * 0.34, 0], [-L * 0.33, y + L * 0.34, 0], [-L * 0.48, y, 0]], 0.01, '#4a443b', DUZ));
    if (carkli) for (const s of [-1, 1]) { const c = IZ.silindir(L * 0.075, L * 0.075, 0.24, 18, '#e4dcc8', AHSAP); c.rotation.x = PI / 2; g.add(koy(c, -L * 0.04, L * 0.1, s * W * 0.56 - 0.12)); }
    return g;
  }

  // ---------- Sokak ----------
  function insan(i) {
    const kadin = karma(i, 1) < 0.35, r = Math.floor(karma(i, 2) * 6), ceket = (kadin ? ['#8d8a94', '#c9bfae', '#5e6a78', '#d9d0c0', '#7b5a56', '#40444c'] : ['#3b4050', '#5a4d3f', '#4a5563', '#6b5f4e', '#34383f', '#7d7058'])[r];
    return IZ.parca.yolcu({ sade: true, renk: ceket, kadin, kaftan: kadin, kisa: false, pantolon: '#2b2c30', sapka: !kadin && karma(i, 3) < 0.65 ? 'fes' : 'hasir', biyik: !kadin && karma(i, 4) < 0.6 });
  }
  function at(renk) {
    const g = new THREE.Group();
    g.add(koy(IZ.pahli(0.52, 0.21, 0.18, 0.06, renk, DUZ), 0, 0.27, 0));
    for (const x of [-0.2, 0.19]) for (const s of [-1, 1]) g.add(koy(IZ.silindir(0.03, 0.02, 0.3, 5, renk, DUZ), x + s * 0.02, 0, s * 0.055));
    const boyun = IZ.pahli(0.13, 0.3, 0.09, 0.03, renk, DUZ), bas = IZ.pahli(0.09, 0.22, 0.08, 0.025, renk, DUZ), kuyruk = IZ.silindir(0.012, 0.03, 0.26, 5, '#241d18', DUZ);
    boyun.rotation.z = -0.6; bas.rotation.z = -2.1; kuyruk.rotation.z = -2.7;
    g.add(koy(boyun, 0.22, 0.38, 0), koy(bas, 0.34, 0.68, 0), koy(kuyruk, -0.25, 0.46, 0)); K(g, 0.05, 0.25, 0.03, 0.27, 0.45, 0, '#241d18').rotation.z = -0.6;
    return g;
  }
  // Atlı tramvay: rıhtım fotoğrafındaki koyu ahşap kapalı araba, iki ucu sahanlıklı, fenerli dam. Yönü +x.
  function tramvay() {
    const g = new THREE.Group(), A = '#4b3a2a';
    K(g, 1.75, 0.07, 0.64, 0, 0.17, 0, '#2c2620', AHSAP); K(g, 1.15, 0.3, 0.62, 0, 0.24, 0, A, AHSAP); K(g, 1.17, 0.035, 0.64, 0, 0.42, 0, '#b8985a');
    K(g, 1.11, 0.36, 0.58, 0, 0.54, 0, CAM_R, CAM);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) K(g, 0.045, 0.38, 0.025, -0.55 + i * 0.183, 0.53, s * 0.3, A, AHSAP);
    K(g, 1.85, 0.05, 0.7, 0, 0.91, 0, '#d6cab0', AHSAP); K(g, 1.25, 0.11, 0.36, 0, 0.96, 0, A, AHSAP); K(g, 1.35, 0.03, 0.44, 0, 1.07, 0, '#cfc3a8', AHSAP);
    for (const x of [-0.84, 0.84]) for (const s of [-1, 1]) { K(g, 0.025, 0.68, 0.025, x, 0.24, s * 0.29, '#2c2620'); K(g, 0.025, 0.26, 0.3, x, 0.22, s * 0.15, A, AHSAP); }
    for (const x of [-0.36, 0.36]) for (const s of [-1, 1]) { const t = IZ.silindir(0.12, 0.12, 0.04, 12, '#33312e', { doku: 'metal' }); t.rotation.x = PI / 2; g.add(koy(t, x, 0.12, s * 0.24 - 0.02)); }
    g.add(koy(insan(5), 0.72, 0.24, 0)); for (let i = 0; i < 4; i++) g.add(koy(insan(20 + i), -0.4 + i * 0.26, 0.27, i % 2 ? 0.14 : -0.14, i));
    g.add(koy(at('#5a3d29'), 1.42, 0, 0.17), koy(at('#7d7268'), 1.42, 0, -0.17), IZ.boru([[0.9, 0.24, 0.17], [1.25, 0.34, 0.17]], 0.01, '#2c2620', DUZ), IZ.boru([[0.9, 0.24, -0.17], [1.25, 0.34, -0.17]], 0.01, '#2c2620', DUZ));
    return g;
  }
  function araba(i) {
    const g = new THREE.Group();
    K(g, 0.85, 0.06, 0.46, 0, 0.3, 0, '#7a5f42', AHSAP); for (const s of [-1, 1]) K(g, 0.85, 0.16, 0.025, 0, 0.34, s * 0.23, '#8f7048', AHSAP);
    for (let k = 0; k < 4; k++) K(g, 0.2, 0.2, 0.34, -0.3 + k * 0.2, 0.36, 0, ['#b9a274', '#a08a5e'][k % 2], AHSAP);
    for (const x of [-0.26, 0.28]) for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 4, 14), IZ.mat('#4a3a2a', AHSAP)); t.castShadow = true; g.add(koy(t, x, 0.16, s * 0.27)); for (let k = 0; k < 3; k++) { const c = K(g, 0.29, 0.014, 0.014, x, 0.155, s * 0.27, '#5e4a35', AHSAP); c.rotation.z = k * 1.05; } }
    g.add(koy(at(i % 2 ? '#6b4b33' : '#8a7f73'), 0.85, 0, 0));
    return g;
  }
  function fener() {
    const g = new THREE.Group(), D = '#2f3633', M = { doku: 'metal' };
    g.add(IZ.torna([[0.075, 0], [0.075, 0.09], [0.04, 0.16], [0.028, 0.5], [0.02, 1.25], [0.035, 1.28]], 8, D, M), koy(IZ.torna([[0.045, 0], [0.08, 0.2], [0, 0.2]], 4, '#dfe3d8', { doku: 'cam' }), 0, 1.28, 0), koy(IZ.koni(0.1, 0.11, 4, D, M), 0, 1.48, 0), koy(IZ.silindir(0.012, 0.012, 0.06, 4, D, M), 0, 1.58, 0));
    return g;
  }

  // Arka mahalleler: birkaç çeşit alçak ev, yüzlerce kez çoğaltılır (temsilî)
  function mahalleEvi(i) {
    const g = new THREE.Group(), w = [1.5, 1.8, 1.35, 2.1, 1.6][i], d = [1.5, 1.6, 1.7, 1.7, 1.4][i], kat = [2, 1, 2, 2, 1][i], kh = 0.92, h = kat * kh, r = ['#e8dfca', '#dccfb2', '#e2d2ba', '#d9d4c6', '#cfbd98'][i];
    K(g, w, h + 0.6, d, 0, -0.6, 0, r, i === 4 ? { doku: 'moloz' } : SIVA);
    if (kat > 1 && i !== 3) { K(g, w * 0.72, kh * 0.92, 0.3, 0, kh, d / 2 + 0.14, r, SIVA); K(g, w * 0.76, 0.05, 0.36, 0, kh - 0.03, d / 2 + 0.15, '#7a624a', AHSAP); }
    g.add(koy(kirma(w, d + (kat > 1 && i !== 3 ? 0.3 : 0), 0.5, 0.17), 0, h, kat > 1 && i !== 3 ? 0.12 : 0));
    K(g, 0.16, 0.6, 0.16, w * 0.25, h + 0.05, -d * 0.2, '#c5b69c', SIVA);
    for (const s of [-1, 1]) for (let k = 0; k < kat; k++) for (const x of [-0.27, 0.05, 0.33]) {
      if (k === 0 && x > 0.2) { if (s > 0) K(g, 0.28, 0.6, 0.03, x * w, 0, s * d / 2, '#5b4632', AHSAP); continue; }
      const z = s * d / 2 + (s > 0 && k && i !== 3 ? 0.29 : 0);
      K(g, 0.24, 0.42, 0.03, x * w, k * kh + 0.26, z, '#cbbda0'); K(g, 0.18, 0.36, 0.045, x * w, k * kh + 0.29, z, CAM_R, CAM);
    }
    for (const s of [-1, 1]) for (let k = 0; k < kat; k++) for (const z of [-0.22, 0.22]) K(g, 0.03, 0.4, 0.2, s * w / 2, k * kh + 0.27, z * d, CAM_R, CAM);
    IZ.birlestir(g);
    return g;
  }

  // ---------- 1905 sahnesi ----------
  function eskiKur() {
    const kok = new THREE.Group(), hareketli = [], kukla = new THREE.Object3D(), renk = new THREE.Color();
    const parca = (g, golge) => { IZ.birlestir(g); g.traverse((o) => { if (o.isMesh && golge === false) o.castShadow = false; }); kok.add(g); return g; };
    const cogalt = (geo, mat, liste, golge) => {
      const m = new THREE.InstancedMesh(geo, mat, liste.length);
      liste.forEach((p, i) => { kukla.position.set(p.x, p.y, p.z); kukla.rotation.set(0, p.ry || 0, 0); kukla.scale.setScalar(p.s || 1); kukla.updateMatrix(); m.setMatrixAt(i, kukla.matrix); if (p.renk) m.setColorAt(i, p.renk); });
      m.castShadow = golge !== false; m.receiveShadow = true;
      kok.add(m);
      return m;
    };
    const cokla = (model, liste, golge) => { IZ.birlestir(model); model.children.forEach((o) => { if (o.isMesh) cogalt(o.geometry, o.material, liste, golge); }); };

    // Rıhtım ve meydan döşemesi, kenar taşı, tramvay rayı
    const zemin = new THREE.Group();
    zemin.add(koy(IZ.kabarik(KIYI.concat([[44, -66], [37, -58], [27.5, -45.5], [14, -32], [13.4, -20], [6, -16], [8, -5], [16, 0], [16, 16], [5, 42]]), 1.4 + TAS, '#b7ab95', { doku: 'parke' }), 0, -1.4, 0));
    kenarlar.forEach((k) => {
      const [x, z] = uzerinde(k, k.L / 2, 0.2), a = Math.atan2(-k.uz, k.ux);
      K(zemin, k.L + 0.2, 1.52, 0.5, x, -1.4, z, '#cbbfa8', TASD, a);
      for (let s = 1.5; s < k.L; s += 3) { const [bx, bz] = uzerinde(k, s, 0.35); zemin.add(koy(IZ.torna([[0.07, 0], [0.055, 0.12], [0.08, 0.2], [0, 0.23]], 8, '#3b3d3b', { doku: 'metal' }), bx, 0.12, bz)); }
    });
    // Kışla talimhanesi: toprak avlu ve meydan; konağın bahçesi
    K(zemin, 14.4, 0.05, 22, -7, TAS - 0.02, 31.4, '#c4ae86', { doku: 'siva' });
    K(zemin, 4.4, 0.06, 9.8, 3.5, TAS - 0.01, 9.2, '#8c9160', { doku: 'cim' }); K(zemin, 4.4, 0.02, 1.3, 3.5, TAS + 0.05, 9.2, '#d5c7a4', { doku: 'siva' });
    for (const s of [-1, 1]) zemin.add(koy(IZ.silindir(0.85, 0.9, 0.1, 20, '#d9d0bd', TASD), 3.2, TAS + 0.04, 9.2 + s * 2.6), koy(IZ.silindir(0.72, 0.72, 0.01, 20, '#5f8a8c', { doku: 'cam' }), 3.2, TAS + 0.14, 9.2 + s * 2.6));
    for (let i = 0; i < 44; i++) { const z = 4.4 + i * 0.223; if (Math.abs(z - 9.2) > 0.7) K(zemin, 0.025, 0.5, 0.025, 1.25, TAS, z, '#3b3f3d'); }
    for (const s of [-1, 1]) { K(zemin, 0.03, 0.03, 4.1, 1.25, TAS + 0.42, 9.2 + s * 2.75, '#3b3f3d'); K(zemin, 0.16, 0.1, 4.2, 1.25, TAS, 9.2 + s * 2.75, '#cbbfa8', TASD); for (const q of [0.72, 4.9]) K(zemin, 0.2, 0.7, 0.2, 1.25, TAS, 9.2 + s * q, '#e6dcc6', TASD); }
    parca(zemin, false);

    // Ray ve tramvayın yolu: rıhtım kenarına koşut, köşeleri yumuşatılmış
    const RAY = 1.75, yol = new THREE.CatmullRomCurve3([[2, -3.5], [2.2, -9]].map(([x, z]) => V(x, 0, z)).concat([V(4.6, 0, -16), V(8.6, 0, -21.6)], kenarlar.slice(EV_BAS).flatMap((k) => [0.18, 0.5, 0.82].map((q) => { const [x, z] = uzerinde(k, k.L * q, RAY); return V(x, 0, z); }))), false, 'centripetal');
    const ray = new THREE.Group(), RN = 130, yolBoy = yol.getLength(), pt = V(0, 0, 0), tg = V(0, 0, 0);
    for (let i = 0; i < RN; i++) { yol.getPointAt((i + 0.5) / RN, pt); yol.getTangentAt((i + 0.5) / RN, tg); const a = Math.atan2(-tg.z, tg.x); for (const s of [-1, 1]) K(ray, yolBoy / RN + 0.03, 0.022, 0.035, pt.x - tg.z * s * 0.24, TAS, pt.z + tg.x * s * 0.24, '#5d5a54', { doku: 'metal' }, a); }
    parca(ray, false);

    // Simge yapılar
    parca(koy(kisla(), 0, TAS, 0));
    parca(koy(gumruk(), 2.6, TAS, -29.4));
    ESKILENEN.forEach((id) => {
      const y = S.yerler.find((q) => q.veri.id === id), m = IZ.yapilar[id](), yeni = [];
      m.traverse((o) => { if (o.userData.yeni) yeni.push(o); });
      yeni.forEach((o) => o.removeFromParent());
      m.position.copy(y.grup.position); m.quaternion.copy(y.grup.quaternion); m.scale.setScalar(y.taban);
      parca(m);
    });
    const bugunkuKonak = S.scene.getObjectByName('hukumet-konagi'), paylasilan = new Set();
    if (bugunkuKonak) {
      // Bugünkü yapı 1970'ten sonra eski görünüşüyle yeniden yapıldı: aynı model, kule ve camiyle oranı düzeltilmiş ölçekte
      const k = bugunkuKonak.clone();
      k.traverse((o) => { if (o.isMesh) paylasilan.add(o.geometry); });
      k.scale.setScalar(2.2); koy(k, 9.6, TAS, 9.2, -PI / 2); kok.add(k);
    }

    // Kordon evleri: rıhtımın 18,5 metrelik genişliği kadar geride
    const GERI = 4.7, evKutu = [];
    let no = 3;
    kenarlar.slice(EV_BAS).forEach((k, ki) => {
      const g = new THREE.Group();
      let s = ki ? 1.6 : 0.6;
      while (s < k.L - (ki ? 0.4 : 0.9)) {
        const w = 1.7 + karma(no, 21) * 1.3, kat = karma(no, 22) < 0.7 ? 2 : 3;
        if (s + w > k.L + 0.6) break;
        const [x, z] = uzerinde(k, s + w / 2, GERI);
        g.add(koy(kordonEvi(w, kat, no), x, TAS, z, k.ry));
        evKutu.push(uzerinde(k, s + w / 2, GERI + 1.2));
        s += w + (karma(no, 23) < 0.16 ? 0.7 : 0.02);
        no++;
      }
      parca(g);
    });

    // Mahalle dokusu
    const tepe = S.tepeKotu, cesit = [0, 1, 2, 3, 4].map(() => []), kutular = S.yerler.filter((y) => KALAN.has(y.veri.id)).map((y) => new THREE.Box3().setFromObject(y.grup));
    const dolu = (x, z) => {
      if (S.araziKodu(x, -z) !== 1) return true;
      const [d, ic] = kiyiya(x, z);
      if (!ic || d < (z < -20 ? 7.6 : 3.6)) return true;
      if (x < 14.9 && z > -2.6 && z < 16.5) return true; // meydan ve konak
      if (x < 5.2 && z > 13) return true; // kışla ve talimhane
      if (x < 6 && z > -6) return true;
      return kutular.some((b) => x > b.min.x - 1 && x < b.max.x + 1 && z > b.min.z - 1 && z < b.max.z + 1);
    };
    const ADIM = 2.12;
    for (let i = 0; i < 34; i++) for (let j = 0; j < 62; j++) {
      const n = i * 97 + j, x = -9 + i * ADIM + (karma(n, 1) - 0.5) * 0.34, z = -76 + j * ADIM + (karma(n, 2) - 0.5) * 0.34, uzak = Math.hypot((x - 16) / 1.05, (z + 16) / 1.35);
      if (uzak > 46 || karma(n, 3) > 0.93 - Math.max(0, uzak - 34) * 0.05 || i % 6 === 5 || j % 9 === 8 || dolu(x, z)) continue;
      const y = tepe(x, -z);
      if (y > 6) continue; // kale yamacının üstü açık
      const ton = 0.86 + karma(n, 4) * 0.2;
      cesit[Math.floor(karma(n, 5) * 5)].push({ x, y: y + 0.02, z, ry: Math.floor(karma(n, 6) * 4) * PI / 2 + (karma(n, 7) - 0.5) * 0.14 - (z < -34 ? 0.78 : 0), s: 0.92 + karma(n, 8) * 0.16, renk: renk.setRGB(ton, ton * (0.96 + karma(n, 9) * 0.05), ton * (0.9 + karma(n, 10) * 0.09)).clone() });
    }
    cesit.forEach((l, i) => cokla(mahalleEvi(i), l));

    // Serviler (eski mezarlıklar ve bahçeler), ağaçlar ve bölge dışındaki orman
    const selvi = new THREE.Group(), sl = [];
    IZ.parca.selvi(selvi, 0, 0, 0, 1);
    for (let i = 0; i < 150; i++) { const x = 9 + karma(i, 31) * 22, z = 34 + karma(i, 32) * 16; if (!dolu(x, z)) sl.push({ x, y: tepe(x, -z), z, ry: i, s: 0.8 + karma(i, 33) * 0.6 }); }
    for (let i = 0; i < 40; i++) { const x = 12 + karma(i, 34) * 34, z = -60 + karma(i, 35) * 78; if (!dolu(x, z)) sl.push({ x, y: tepe(x, -z), z, ry: i, s: 0.7 + karma(i, 36) * 0.5 }); }
    [[5.3, 5], [5.3, 13.4], [1.8, 5], [1.8, 13.4]].forEach(([x, z]) => sl.push({ x, y: TAS, z, s: 0.75 }));
    cokla(selvi, sl);
    const agac = new THREE.Group();
    IZ.parca.agac(agac, 0, 0, 1, '#6d7a4a');
    cokla(agac, [[2.4, 7.4], [4.6, 7.2], [2.4, 11.2], [4.6, 11.4], [-10.4, 14.9], [-3.4, 14.9], [0.4, -3.4], [-2.6, -6.4], [-3.6, -10.4], [-3.4, -14], [0.6, -17]].map(([x, z], i) => ({ x, y: TAS, z, ry: i, s: 0.95 + karma(i, 41) * 0.35 })));
    const M = new THREE.Matrix4(), P = V(0, 0, 0);
    S.scene.children.filter((o) => o.userData.orman).forEach((o) => {
      const l = [];
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); P.setFromMatrixPosition(M); if (P.y > 1.2 || Math.hypot(P.x - 14, P.z + 14) > 58) l.push(i); }
      if (!l.length || o.userData.orman === 'palmiye') return;
      const m = new THREE.InstancedMesh(o.geometry, o.material, l.length), r = new THREE.Color();
      paylasilan.add(o.geometry);
      l.forEach((i, k) => { o.getMatrixAt(i, M); m.setMatrixAt(k, M); if (o.instanceColor) { o.getColorAt(i, r); m.setColorAt(k, r); } });
      m.castShadow = m.receiveShadow = true;
      kok.add(m);
    });

    // Sokak hayatı
    const fl = [];
    kenarlar.forEach((k, i) => { for (let s = 2; s < k.L - 0.5; s += 5.5) if (i !== 5) { const [x, z] = uzerinde(k, s, 0.95); fl.push({ x, y: TAS, z }); } });
    cokla(fener(), fl);
    for (let i = 0; i < 9; i++) {
      const l = [];
      for (let j = 0; j < 17; j++) {
        const n = i * 40 + j, q = karma(n, 51);
        let x, z;
        if (q < 0.55) { const k = kenarlar[EV_BAS + Math.floor(karma(n, 52) * 3)]; [x, z] = uzerinde(k, karma(n, 53) * k.L, 0.8 + karma(n, 54) * 3.5); } else if (q < 0.85) { x = -14 + karma(n, 55) * 15; z = 12.4 + karma(n, 56) * 3.4 - (karma(n, 57) < 0.4 ? 13 : 0); } else { x = -13 + karma(n, 58) * 11; z = 24 + karma(n, 59) * 14; }
        const [d, ic] = kiyiya(x, z);
        if (ic && d > 0.7) l.push({ x, y: TAS, z, ry: karma(n, 60) * 6.28, s: 0.94 + karma(n, 61) * 0.14 });
      }
      cokla(insan(i + 1), l);
    }
    const sokak = new THREE.Group();
    [[-11, 3.2, 0.8], [-1.2, -4.6, 1.9], [10.6, -28, 1.6], [15.4, -39.6, 0.75], [-13.6, 13.6, 0.2], [24.8, -47.7, 0.8]].forEach(([x, z, a], i) => sokak.add(koy(araba(i), x, TAS, z, a)));
    parca(sokak);
    const tr = parca(tramvay());
    tr.userData.s = 0.62; tr.userData.yon = -1;
    const tramKoy = () => { const u = tr.userData; yol.getPointAt(u.s, pt); yol.getTangentAt(u.s, tg).multiplyScalar(u.yon); tr.position.set(pt.x, TAS + 0.02, pt.z); tr.rotation.y = Math.atan2(-tg.z, tg.x); };
    hareketli.push((dt) => { const u = tr.userData; u.s += (u.yon * dt * 0.75) / yolBoy; if (u.s > 0.93 || u.s < 0.05) { u.yon *= -1; u.s = Math.min(0.93, Math.max(0.05, u.s)); } tramKoy(); });
    tramKoy();

    // Pasaport önündeki ahşap iskele ve yolcu salı (temsilî): körfez vapurlarının yanaştığı yer
    const isk = new THREE.Group(), kd = kenarlar[EV_BAS + 1];
    K(isk, 5, 0.09, 1.3, 2.4, 0, 0, '#8d7452', AHSAP); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) isk.add(koy(IZ.silindir(0.06, 0.07, 1.4, 6, '#5e4a35', AHSAP), 0.4 + i, -1.3, s * 0.52));
    K(isk, 1.5, 0.95, 0.95, 3.4, 0.09, 0, '#d9cba8', AHSAP); isk.add(koy(kirma(1.5, 0.95, 0.4, 0.16), 3.4, 1.04, 0)); for (const x of [2.95, 3.4, 3.85]) for (const s of [-1, 1]) K(isk, 0.24, 0.55, 0.03, x, 0.26, s * 0.48, CAM_R, CAM);
    const [ix, iz] = uzerinde(kd, 3.2, 0);
    parca(koy(isk, ix, TAS - 0.02, iz, Math.atan2(kd.nz, -kd.nx)));

    // Tekneler: [model, x, z, yön, salınım]
    const SU = -0.55, tekne = (g, x, z, ry, k) => { parca(koy(g, x, SU, z, ry)); hareketli.push((dt, t) => { g.position.y = SU + Math.sin(t * 0.9 + x) * 0.02 * k; g.rotation.x = Math.sin(t * 0.8 + z) * 0.02 * k; }); return g; };
    const vapur = uzerinde(kd, 3.2, -4.4);
    tekne(buharli(5.4, true), vapur[0] - kd.ux * 2.6, vapur[1] - kd.uz * 2.6, Math.atan2(-kd.uz, kd.ux), 0.5);
    tekne(buharli(11, false), -13, -36.5, 1.35, 0.3); tekne(buharli(9.5, false), -39, -21, 0.5, 0.3);
    tekne(brik(), -3.6, -45.5, 2.5, 0.8); tekne(brik(), 4.5, -57, 0.6, 0.8); tekne(brik(), -28, -47, 2.9, 0.8); tekne(brik(), -31, 6, 1.2, 0.8);
    tekne(kayik('#8a5a3a', true), -13.6, -10.4, 0.7, 1.4); tekne(kayik('#4f6a72', true), 10.6, -44.4, 2.2, 1.4); tekne(kayik('#a5482f', true), -27, 13, 2, 1.4);
    ['#6d4a33', '#3f5560', '#8c7a55'].forEach((r, i) => {
      const l = [];
      kenarlar.forEach((k, ki) => { if (ki === 5) return; for (let s = 0.8 + i * 0.85; s < k.L; s += 2.55 + karma(ki * 9 + s, i) * 1.8) { const [x, z] = uzerinde(k, s, -0.75 - karma(s * 3 + ki, 71) * 1.3); if (Math.hypot(x - vapur[0], z - vapur[1]) > 3.8 && !(x > -3 && x < 8 && z < -20 && z > -38.4)) l.push({ x, y: SU, z, ry: k.ry + PI / 2 + (karma(s + ki, 72) - 0.5) * 0.9 }); } });
      cokla(kayik(r, false), l, false);
    });

    kok.visible = false;
    S.scene.add(kok);
    return {
      kok, guncelle: (dt, t) => hareketli.forEach((f) => f(dt, t)),
      sil() {
        S.scene.remove(kok);
        kok.traverse((o) => { if (!o.isMesh) return; if (!paylasilan.has(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
      }
    };
  }

  // ---------- İki dönemi aynı karede çizme (js/goruntu.js çağırır) ----------
  function ciftCizimKur(eski) {
    const R = S.renderer, sahne = S.scene, kamera = S.camera, gunes = sahne.children.find((o) => o.isDirectionalLight), golge = gunes.shadow, boy = new THREE.Vector2();
    const kalanlar = new Set(S.yerler.filter((y) => KALAN.has(y.veri.id)).map((y) => y.grup));
    const matris = new THREE.Matrix4(), sonYer = V(1e9, 0, 0), gizli = [];
    let harita = null, sayac = 0, bugunBayat = false;
    function yariya(hedef, x, w) {
      if (hedef) { hedef.scissor.set(x, 0, w, hedef.height); hedef.scissorTest = true; R.setRenderTarget(hedef); return; }
      const p = R.getPixelRatio();
      R.setScissor(x / p, 0, w / p, boy.y / p);
      R.setScissorTest(true);
    }
    const c = {
      bolme: 1, sonSure: 0,
      ciz(hedef) {
        R.getDrawingBufferSize(boy);
        const W = hedef ? hedef.width : boy.x, x = Math.round(W * c.bolme);
        if (x < W) {
          if (bugunBayat) { R.shadowMap.needsUpdate = true; bugunBayat = false; }
          yariya(hedef, x, W - x);
          R.render(sahne, kamera);
        } else if (R.shadowMap.needsUpdate) bugunBayat = true;
        if (x > 0) gecmis(hedef, x);
        if (hedef) hedef.scissorTest = false; else R.setScissorTest(false);
      },
      sil() { if (harita) harita.dispose(); harita = null; R.shadowMap.needsUpdate = true; }
    };
    // Geçmişin kendi gölge haritası vardır; güneş aynı, gölge düşürenler başkadır
    function gecmis(hedef, x) {
      sahne.children.forEach((o) => { if (o.visible && !o.isLight && !o.userData.her && !kalanlar.has(o) && o !== eski.kok && o !== gunes.target) { o.visible = false; gizli.push(o); } });
      eski.kok.visible = true;
      const bugunHarita = golge.map, bugunMatris = matris.clone().copy(golge.matrix);
      if (harita && harita.width !== golge.mapSize.x) { harita.dispose(); harita = null; }
      golge.map = harita;
      golge.matrix.copy(c.matris);
      R.shadowMap.needsUpdate = !harita || ++sayac % 6 === 3 || sonYer.distanceToSquared(gunes.position) > 1e-6;
      sonYer.copy(gunes.position);
      yariya(hedef, 0, x);
      R.render(sahne, kamera);
      R.shadowMap.needsUpdate = false;
      harita = golge.map;
      c.matris.copy(golge.matrix);
      golge.map = bugunHarita;
      golge.matrix.copy(bugunMatris);
      eski.kok.visible = false;
      gizli.forEach((o) => { o.visible = true; });
      gizli.length = 0;
    }
    c.matris = new THREE.Matrix4();
    return c;
  }

  // ---------- Açılış, kumanda, kapanış ----------
  let acik = null;
  function dugme(sinif, ad, ikon, yazi, is) {
    const b = el('button', sinif);
    b.type = 'button';
    if (ikon) b.append(IZ.ikon(ikon));
    if (yazi) b.append(el('span', '', yazi));
    if (ad) { b.setAttribute('aria-label', ad); b.title = ad; }
    b.addEventListener('click', is);
    return b;
  }
  const ETIKET = [['Saat Kulesi', -4.9, 15.4, 6.9], ['Hükümet Konağı', 9.6, 7.4, 9.2], ['Sarıkışla', -9, 6, 18.6], ['Yalı Camii', 4.8, 10.2, -1.2], ['Gümrük', 4.5, 4.9, -29.4], ['Atlı tramvay', 0, 0, 0]];

  function baslat(i, yerId) {
    if (acik) return;
    const kamera = S.camera, C = S.controls, h = C.target;
    if (IZ.gunluk) IZ.gunluk.kapat();
    IZ.defter.kapa();
    IZ.kesfet.kapa();
    document.getElementById('hakkinda').hidden = true;
    const onceki = {
      konum: kamera.position.clone(), hedef: h.clone(), en: C.minDistance, boy: C.maxDistance, aci: C.maxPolarAngle, imlec: C.zoomToCursor, kalite: S.goruntu.kalite, odak: document.activeElement,
      kaliteYazi: document.querySelector('#kaliteMenu small').textContent, gizli: S.yerler.filter((y) => !y.grup.visible)
    };
    O.hazirla('zaman');
    S.kameraSerbest = true; // kamerayı bu dosya yönetir; sürükleme ve yakınlaşma yine çalışır
    S.tiklamaYakala = () => {};
    Object.assign(C, { minDistance: 5, maxDistance: 62, maxPolarAngle: PI / 2.06, zoomToCursor: false });
    onceki.gizli.forEach((y) => { y.grup.visible = true; }); // açık süzgeç iki dönemi de eksiltmesin
    S.modKur('gunduz');

    // ---------- Ekran ----------
    const kok = el('div', '');
    kok.id = 'zaman';
    kok.setAttribute('role', 'dialog');
    kok.setAttribute('aria-label', 'Zaman yolculuğu');
    const ton = el('div', 'zTon'), etiketler = el('div', 'zEtiketler'), cizgi = el('div', 'zCizgi'), tutamac = el('button', 'zTutamac'), solYazi = el('span', 'zDonem', '1905'), sagYazi = el('span', 'zDonem zBugun', 'Bugün');
    etiketler.setAttribute('aria-hidden', 'true');
    tutamac.type = 'button';
    tutamac.setAttribute('role', 'slider');
    tutamac.setAttribute('aria-label', 'Geçmiş ile bugün arasındaki çizgi');
    tutamac.setAttribute('aria-valuemin', '0');
    tutamac.setAttribute('aria-valuemax', '100');
    tutamac.append(IZ.ikon('geri'), IZ.ikon('ileri'));
    cizgi.append(tutamac);
    const panel = el('section', 'zPanel'), yazi = el('div', 'zYazi'), alt = el('div', 'zAlt'), sayi = el('span', 'zSayi'), kaynak = el('details', 'zKaynak');
    yazi.setAttribute('aria-live', 'polite');
    const geri = dugme('', 'Önceki durak', 'geri', '', () => durak(acik.i - 1)), ileri = dugme('ana', 'Sonraki durak', 'ileri', '', () => (acik.i === DURAKLAR.length - 1 ? bitir() : durak(acik.i + 1)));
    kaynak.append(el('summary', '', 'Kaynaklar'), el('p', '', 'Temsilî canlandırma: yapılar dönem fotoğraflarına göre çizildi, yerleri ve ölçüleri haritaya uyarlandı.'));
    const liste = el('ul');
    KAYNAK.forEach(([ad, adres]) => { const li = el('li'), a = el('a', '', ad); Object.assign(a, { href: adres, target: '_blank', rel: 'noopener noreferrer' }); li.append(a); liste.append(li); });
    kaynak.append(liste);
    alt.append(geri, sayi, ileri);
    panel.append(yazi, kaynak, alt);
    const hazirlik = el('p', 'zHazirlik', '1905 hazırlanıyor…');
    kok.append(ton, etiketler, cizgi, solYazi, sagYazi, dugme('zKapat', 'Zaman yolculuğundan çık', 'kapat', 'Kapat', () => bitir()), panel, hazirlik);
    document.body.append(kok);
    const adlar = ETIKET.map(([ad]) => { const e = el('span', '', ad); etiketler.append(e); return e; }), gen = adlar.map((e) => e.offsetWidth / 2 + 6);

    acik = { i: -1, eski: null, cift: null, bol: 1, bolHedef: 0.5, elle: false, ucus: null, zaman: 0 };
    const A = acik;
    const dik = () => window.innerWidth < window.innerHeight;
    function bolYaz(v, elle) {
      A.bol = Math.min(1, Math.max(0, v));
      if (elle) { A.bolHedef = null; A.elle = true; }
      if (A.cift) A.cift.bolme = A.bol;
      kok.style.setProperty('--bol', (A.bol * 100).toFixed(2) + '%');
      solYazi.classList.toggle('gizle', A.bol < 0.14); sagYazi.classList.toggle('gizle', A.bol > 0.86);
      const yuzde = Math.round(A.bol * 100);
      tutamac.setAttribute('aria-valuenow', yuzde);
      tutamac.setAttribute('aria-valuetext', yuzde > 98 ? 'Yalnız 1905' : yuzde < 2 ? 'Yalnız bugün' : '1905: yüzde ' + yuzde);
    }
    bolYaz(0);
    const surukle = (e) => bolYaz(e.clientX / window.innerWidth, true);
    cizgi.addEventListener('pointerdown', (e) => { cizgi.setPointerCapture(e.pointerId); A.cekiliyor = true; surukle(e); tutamac.focus({ preventScroll: true }); e.preventDefault(); });
    cizgi.addEventListener('pointermove', (e) => { if (A.cekiliyor) surukle(e); });
    ['pointerup', 'pointercancel'].forEach((o) => cizgi.addEventListener(o, () => { A.cekiliyor = false; }));

    function durak(n) {
      if (n < 0 || n >= DURAKLAR.length) return;
      A.i = n;
      const [yil, bas, metin, k, b] = DURAKLAR[n], son = n === DURAKLAR.length - 1, k1 = V(...k), h1 = V(...b);
      yazi.replaceChildren(el('p', 'zYil', yil), el('h2', '', bas), el('p', '', metin));
      sayi.textContent = n + 1 + ' / ' + DURAKLAR.length;
      geri.disabled = !n;
      ileri.setAttribute('aria-label', son ? 'Bitir' : 'Sonraki durak'); ileri.title = ileri.getAttribute('aria-label');
      ileri.replaceChildren(IZ.ikon(son ? 'onay' : 'ileri'));
      if (!A.elle) { A.bolHedef = DURAKLAR[n][5]; if (sakin.matches && A.eski) { bolYaz(A.bolHedef); A.bolHedef = null; } }
      if (dik() && n !== 4) k1.sub(h1).multiplyScalar(n === 5 ? 1.25 : 1.45).add(h1);
      else if (dik()) h1.set(11.6, 1.5, -36.6); // dar ekranda evler de görünsün
      A.ucus = { t: 0, sure: Math.min(3.2, 1.2 + k1.distanceTo(kamera.position) * 0.03), k0: kamera.position.clone(), h0: h.clone(), k1, h1 };
      IZ.kesfet.olay('zaman-durak', { durak: n + 1 });
    }
    const surdur = () => { if (A.ucus && A.i >= 0) A.ucus = null; }; // elle gezinme uçuşu keser
    ['pointerdown', 'wheel'].forEach((o) => S.renderer.domElement.addEventListener(o, surdur, { passive: true }));

    const v = V(0, 0, 0), v2 = V(0, 0, 0);
    function kare(dt, t) {
      const u = A.ucus;
      if (u) {
        u.t = sakin.matches ? 1 : Math.min(1, u.t + dt / u.sure);
        const k = u.t * u.t * u.t * (u.t * (u.t * 6 - 15) + 10);
        kamera.position.lerpVectors(u.k0, u.k1, k);
        kamera.position.y += Math.sin(PI * k) * Math.min(9, u.k0.distanceTo(u.k1) * 0.13);
        h.lerpVectors(u.h0, u.h1, k);
        if (u.t >= 1) A.ucus = null;
        kamera.lookAt(h);
      } else {
        h.set(Math.min(34, Math.max(-24, h.x)), Math.min(8, Math.max(0, h.y)), Math.min(34, Math.max(-60, h.z)));
        C.update();
        if (kamera.position.y < 0.9) kamera.position.y = 0.9;
      }
      const en = window.innerWidth, boy = window.innerHeight;
      kamera.setViewOffset(en, boy, 0, boy * (dik() ? 0.13 : 0.05), en, boy); // panelin altında kalan yer kadar yukarı
      if (!A.eski) {
        // Yazı ekrana gelsin, sonra kurulsun
        if (++A.zaman < 3) return;
        const bas = performance.now();
        A.eski = eskiKur();
        A.kurulum = performance.now() - bas;
        IZ.ciftCizim = A.cift = ciftCizimKur(A.eski);
        A.cift.bolme = A.bol;
        if (S.goruntu.kalite === 'yuksek') S.goruntu.kaliteSec('orta'); // sahne iki kez çizilir
        hazirlik.remove();
        if (sakin.matches) { bolYaz(A.bolHedef); A.bolHedef = null; }
        return;
      }
      if (A.bolHedef !== null) { const y = A.bol + (A.bolHedef - A.bol) * (1 - Math.exp(-dt * 2.2)); bolYaz(Math.abs(y - A.bolHedef) < 0.002 ? A.bolHedef : y); if (A.bol === A.bolHedef) A.bolHedef = null; }
      if (!sakin.matches) A.eski.guncelle(dt, t);
      ton.hidden = !['dusuk', 'hafif'].includes(S.goruntu.kalite); // son işleme yoksa sıcak ton buradan gelir
      kamera.updateMatrixWorld();
      ETIKET.forEach(([ad, x, y, z], i) => {
        if (ad === 'Atlı tramvay') { const tr = A.eski.kok.children.find((o) => o.userData.yon); v.copy(tr.position).setY(1.75); } else v.set(x, y, z);
        const uzak = v.distanceTo(kamera.position);
        v.project(kamera);
        let ex = (v.x + 1) / 2 * en;
        const ey = (1 - v.y) / 2 * boy;
        if (ad === 'Hükümet Konağı') { // kule öne düşüyorsa etiket kulenin soluna, konağın açıkta kalan kanadına kayar
          v2.set(-4.9, 8, 6.9);
          const yari = 1.7 / v2.distanceTo(kamera.position) * kamera.projectionMatrix.elements[5] * boy / 2 + gen[i], kx = (v2.project(kamera).x + 1) / 2 * en;
          if (v2.z < 1 && Math.abs(ex - kx) < yari) ex = kx - yari;
        }
        const e = adlar[i], gor = v.z < 1 && uzak > 6 && uzak < (ad === 'Atlı tramvay' ? 26 : 46) && ex > gen[i] && ex < A.bol * en - gen[i] && ey > (dik() ? 134 : 64) && ey < boy * 0.72;
        e.classList.toggle('gor', gor);
        if (gor) e.style.transform = 'translate(' + ex.toFixed(1) + 'px,' + ey.toFixed(1) + 'px) translate(-50%,-100%)';
      });
    }

    function tus(e) {
      const bol = { ArrowLeft: -0.04, ArrowRight: 0.04 }[e.key], is = { Escape: () => bitir(), PageDown: () => durak(A.i + 1), PageUp: () => durak(A.i - 1), Home: () => bolYaz(0, true), End: () => bolYaz(1, true) }[e.key];
      if (bol) { bolYaz(A.bol + bol, true); e.preventDefault(); } else if (is) { is(); e.preventDefault(); }
      if (!['Tab', 'Enter', ' '].includes(e.key)) e.stopImmediatePropagation(); // harita kısayolları karışmasın
    }
    window.addEventListener('keydown', tus, true);

    // "Kapat", Escape ya da araya giren bir oyun buradan geçer
    O.temizleyici(() => {
      window.removeEventListener('keydown', tus, true);
      ['pointerdown', 'wheel'].forEach((o) => S.renderer.domElement.removeEventListener(o, surdur));
      kok.remove();
      IZ.ciftCizim = null;
      if (A.eski) A.eski.sil();
      if (A.cift) A.cift.sil();
      acik = null;
      document.body.classList.remove('zaman');
      onceki.gizli.forEach((y) => { y.grup.visible = false; });
      if (S.goruntu.kalite !== onceki.kalite) S.goruntu.kaliteSec(onceki.kalite);
      document.querySelector('#kaliteMenu small').textContent = onceki.kaliteYazi;
      S.modKur();
      kamera.clearViewOffset();
      Object.assign(C, { minDistance: onceki.en, maxDistance: onceki.boy, maxPolarAngle: onceki.aci, zoomToCursor: onceki.imlec });
      kamera.position.copy(onceki.konum);
      h.copy(onceki.hedef);
      S.kameraSerbest = false;
      C.update();
      if (location.hash === '#zaman') history.replaceState(null, '', location.pathname + location.search);
      if (yerId) setTimeout(() => { if (!S.oyunAktif) S.sec(yerId); }, 0); // açıldığı kart geri gelir
      else (onceki.odak && onceki.odak.offsetParent ? onceki.odak : document.getElementById('kesfetDugme')).focus({ preventScroll: true });
    });
    S.kareler.push(kare);
    durak(i || 0);
    IZ.kesfet.olay('zaman-basladi');
    tutamac.focus({ preventScroll: true });
  }
  function bitir() { if (acik) O.bitir(); }

  // ---------- Girişler: Keşfet bölümü, yer kartları, #zaman ----------
  IZ.kesfet.bolumEkle({
    id: 'zaman-yolculugu', ad: 'Zamanda yolculuk',
    ciz(g) {
      g.append(el('p', 'kesfetGiris', 'Konak Meydanı ile Kordon\'un 1900\'lerin başındaki hâlini bugünüyle yan yana görün. Çizgiyi kaydırın, iki dönem arasında gidip gelin.'));
      const l = el('ul', 'zDuraklar');
      DURAKLAR.forEach(([yil, ad], i) => { const li = el('li'), b = dugme('', '', '', ad, () => baslat(i)); b.prepend(el('small', '', yil)); li.append(b); l.append(li); });
      g.append(dugme('zBasla', '', 'oynat', '1905\'e git', () => baslat(0)), l);
    }
  });
  function kartDugmesi(v, kutu) {
    kutu = document.getElementById('kartEylem') || kutu;
    if (!(v.id in YERLER) || kutu.querySelector('.zamanDugme')) return;
    kutu.prepend(dugme('gururDugme zamanDugme', '', 'don', v.id === 'saat-kulesi' ? '1905\'te Konak' : v.id === 'konak-pier' ? '1905\'te Gümrük' : '1905\'te Kordon', () => baslat(YERLER[v.id], v.id)));
  }
  const kartEkle = IZ.gurur.kartEkle;
  IZ.gurur.kartEkle = (v, kutu) => { kartEkle(v, kutu); kartDugmesi(v, kutu); };
  if (S.secili()) kartDugmesi(S.secili(), document.getElementById('kartBaglantilar')); // bu dosya yüklenmeden açılmış kart

  IZ.zaman = { baslat, bitir, get durum() { return acik; } };
  const adrestenAc = () => { if (location.hash === '#zaman') baslat(0); };
  window.addEventListener('hashchange', adrestenAc);
  adrestenAc();
})();
