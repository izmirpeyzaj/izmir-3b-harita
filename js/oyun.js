// Oyunlar: taksi (js/taksi.js), "Neresi?" bulmacası, martı uçuşu, vapur kaptanı ve tramvay vatmanı. Sahneye IZ.sahne üzerinden bağlanır.
(function () {
  const THREE = window.THREE, IZ = window.IZ, S = IZ.sahne;
  if (!S) return;
  const $ = (id) => document.getElementById(id);
  const kutu = $('oyun'), tuslar = $('ucusTuslari'), DOKUNMA = window.matchMedia('(pointer: coarse)').matches;

  kutu.removeAttribute('aria-live'); // sayaçlar okunmasın; yalnız soru ve sonuç duyurulur
  kutu.tabIndex = -1;
  // Oyun başlamadan açık duran menü ve seçim ekranları Escape ile kapanır (oyunların kendi dinleyicisi var)
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !kutu.hidden && !S.oyunAktif) bitir(); });

  // En iyi sonuçlar tarayıcıda saklanır; saklama kapalıysa oyun yine çalışır
  const rekor = {
    oku(ad) { try { return Number(localStorage.getItem('izmir-' + ad)) || 0; } catch (e) { return 0; } },
    yaz(ad, deger) { try { localStorage.setItem('izmir-' + ad, String(deger)); } catch (e) { /* yok say */ } }
  };
  const karistir = (dizi) => dizi.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((c) => c[1]);
  const BIRIM = 50; // bir harita birimi yaklaşık 50 metre (bisiklet oyunuyla aynı)
  const uzakYaz = (u) => { const m = Math.max(0, Math.round(u * BIRIM / 50) * 50); return m < 1000 ? m + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km'; };
  const sureYaz = (sn) => Math.floor(sn / 60) + ':' + String(Math.floor(sn % 60)).padStart(2, '0');

  let aktif = null; // çalışan oyunun temizleyicisi
  let kalici = null; // oyundan önce kayıtlı kare işlevleri (etkinlik katmanı gibi): oyun bitince korunur
  const kareleriGeriAl = () => { if (kalici) S.kareler.splice(0, S.kareler.length, ...kalici); };
  function bitir() {
    const acikti = !kutu.hidden || document.body.classList.contains('taksi');
    temizle();
    if (acikti && document.activeElement === document.body) $('oyunDugme').focus({ preventScroll: true }); // klavyeyle gezen kaldığı yerden sürdürür
  }
  function temizle() {
    if (aktif) aktif();
    aktif = null;
    S.oyunAktif = false;
    S.tiklamaYakala = null;
    kareleriGeriAl();
    kalici = null;
    document.body.classList.remove('oyun', 'ucus', 'taksi');
    kutu.hidden = true;
    kutu.classList.remove('soru', 'dar');
    kutu.innerHTML = '';
    tuslar.hidden = true;
    tuslar.innerHTML = '';
  }
  function hazirla(sinif) {
    temizle();
    S.hepsiniKur();
    kalici = S.kareler.slice();
    S.turDurdur();
    S.kartiKapat();
    S.oyunAktif = true;
    document.body.classList.add(sinif);
    kutu.hidden = false;
  }

  // ---------- Menü ----------
  function menu() {
    if (!kutu.hidden && !S.oyunAktif) { bitir(); return; }
    temizle();
    kutu.hidden = false;
    kutu.innerHTML = '<div class="oyunUst"><b>Oyunlar</b><span></span><button id="oyunCik" aria-label="Kapat">×</button></div>' +
      '<button class="oyunSecenek" id="oyunBilmece" hidden><b>Günün bilmecesi</b><small></small></button>' +
      '<button class="oyunSecenek" id="oyunTaksi"><b>İzmir Taksi</b><small>Müşteriyi al, yetiştir. Drift, nitro, gevrek ve biraz da efsane; süre bitene kadar.</small></button>' +
      '<button class="oyunSecenek" id="oyunNeresi"><b>Neresi?</b><small>İpucunu okuyun, haritada doğru yapıya dokunun. 10 soru ya da herkese aynı günün beşi.</small></button>' +
      '<button class="oyunSecenek" id="oyunMarti"><b>Martı uçuşu</b><small>Körfezin üstünde uçun, yapıların tepesindeki 20 gevreği toplayın.</small></button>' +
      '<button class="oyunSecenek" id="oyunKaptan"><b>Vapur kaptanı</b><small>Vapuru iskeleler arasında sürün, 3 dakikada en çok yolcuyu taşıyın.</small></button>' +
      '<button class="oyunSecenek" id="oyunVatman"><b>Tramvay ve İZBAN</b><small>Konak, Karşıyaka tramvayını ya da İZBAN\'ı gerçek durak sırasıyla sürün; platformda durun, kırmızıda bekleyin.</small></button>' +
      '<button class="oyunSecenek" id="oyunBisiklet"><b>Kordon\'da bisiklet</b><small>Gün batımında Konak\'tan Alsancak\'a sakin bir sürüş. Süre yok; gevrek toplayın, zil çalın.</small></button>';
    $('oyunCik').addEventListener('click', bitir);
    // Günün bilmecesi (js/gunluk.js) listenin başında, serisiyle durur
    if (IZ.gunluk && IZ.gunluk.bilmeceDurum) {
      const d = IZ.gunluk.bilmeceDurum(), b = $('oyunBilmece');
      b.hidden = false;
      b.querySelector('small').textContent = d.bitti ? (d.seri > 1 ? 'Bugünkü tamam, seriniz ' + d.seri + ' gün. Yarın yenisi var.' : 'Bugünkü tamam. Yarın yenisi var.') : 'Her gün herkese aynı yer, ' + d.hak + ' tahmin hakkı.' + (d.seri > 0 ? ' Seriniz ' + d.seri + ' gün.' : '');
      b.addEventListener('click', () => { bitir(); IZ.gunluk.bilmece(); });
    }
    $('oyunTaksi').addEventListener('click', () => IZ.oyun.taksi());
    $('oyunNeresi').addEventListener('click', neresiSec);
    $('oyunMarti').addEventListener('click', marti);
    $('oyunKaptan').addEventListener('click', kaptan);
    $('oyunVatman').addEventListener('click', vatman);
    $('oyunBisiklet').addEventListener('click', () => IZ.oyun.bisiklet());
    $('oyunTaksi').focus({ preventScroll: true });
  }
  function sonEkrani(baslik, satirlar, tekrar) {
    S.tiklamaYakala = null;
    kareleriGeriAl();
    kutu.classList.remove('soru', 'dar');
    kutu.innerHTML = '<div class="oyunUst"><b></b><span></span><button id="oyunCik" aria-label="Kapat">×</button></div>' +
      '<div role="status">' + satirlar.map(() => '<p></p>').join('') + '</div><div class="oyunAlt"><button id="oyunTekrar">Tekrar oyna</button><button id="oyunMenu">Diğer oyun</button></div>';
    kutu.querySelector('b').textContent = baslik;
    kutu.querySelectorAll('p').forEach((p, i) => { p.textContent = satirlar[i]; });
    $('oyunCik').addEventListener('click', bitir);
    $('oyunTekrar').addEventListener('click', tekrar);
    $('oyunMenu').addEventListener('click', () => { temizle(); menu(); });
    kutu.focus({ preventScroll: true });
  }
  // Oyundan kare: var olan kartpostal çizimi (js/etkinlik.js) o anki görüntüyü alır; dokunmatikte paylaşır, bilgisayarda indirir
  function fotoEkle(ad) {
    const E = IZ.kesfet;
    if (!E || !E.kartpostalCiz) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'oyunFoto';
    b.title = 'Bu andan kartpostal yap';
    b.innerHTML = '<svg class="ikon" aria-hidden="true"><use href="#i-kamera"/></svg><span class="gizliYazi">Bu andan kartpostal yap</span>';
    b.addEventListener('click', async () => {
      b.classList.add('oldu'); // dokunuş hemen belli olsun
      const boy = window.innerHeight > window.innerWidth ? 'dikey' : 'yatay';
      const kart = E.kartpostalCiz(E.kartKaresi(E.bakisAl(), ...E.KART_BOYLARI[boy]), { boy, cerceve: 'klasik', selam: 'selam' }, '');
      b.blur(); // boşluk tuşu oyunda kalsın
      const blob = await E.tuvalBlob(kart), dosya = 'izmirden-selam-' + ad + '.jpg';
      if (DOKUNMA && E.dosyaPaylasilir()) await E.resimPaylas(b, blob, dosya, "İzmir'den selam! " + E.SITE);
      else { E.indir(blob, dosya); E.duyur(b, 'İndirildi'); }
      b.classList.add('oldu');
      setTimeout(() => b.classList.remove('oldu'), 1600);
    });
    $('oyunCik').before(b);
  }

  // ---------- Neresi? ----------
  // Sorulan yerler yalnız simge yapılardır (restoran, bar, otel yok): [yer kimliği, ipucu], tanınandan zora üç kademe.
  // İpuçları yerin kendi kartındaki bilgilerden kısaltıldı; adı ele vermez.
  const SIMGE = [[
    ['saat-kulesi', '1901\'de açıldı, şehrin simgesi oldu. Çevresinde dört çeşme var.'],
    ['asansor', 'Yokuşun aşağısını yukarısına bağlar. Yapıldığında gücünü buhardan alıyordu.'],
    ['kadifekale', 'Pagos Tepesi\'nin surları. Efsaneye göre Büyük İskender burada bir rüya gördü.'],
    ['ataturk-aniti', 'Pietro Canonica\'nın 1932\'de açılan atlı heykeli. Eliyle denizi gösterir.'],
    ['kulturpark', '1922\'de yanan mahallelerin yerinde yeşerdi. 1936\'da fuarla birlikte açıldı.'],
    ['alsancak-gari', 'İlk trenler 1860\'ta buradan kalktı. Hattı Aydın\'a uzanıyordu.'],
    ['kemeralti', 'Dolan iç limanın yerinde büyüyen çarşı. Ana caddesi eski kıyının kıvrımını izler.'],
    ['karsiyaka-iskele', 'Vapurların kuzey kıyısındaki durağı. Tam karşısında bir çarşı başlar.'],
    ['konak-pier', 'Eski gümrük binası, bir ara balık haliydi. Bugün denizin üstünde bir alışveriş merkezi.'],
    ['pasaport', 'Kordon\'un tarihi vapur iskelesi. Adını eski bir resmî daireden alır.'],
    ['ataturk-maski', 'Yeşildere yamacında 42 metrelik dev bir yüz. 2009\'da açıldı.'],
    ['teleferik', '1974\'te açıldı. Dede Dağı\'na havadan çıkar.'],
    ['folkart', 'Bayraklı\'da 200 metrelik ikizler. Temelleri 2010\'da atıldı.'],
    ['efes', 'Celsus Kütüphanesi burada. 2015\'ten beri UNESCO Dünya Mirası.'],
    ['bergama-akropol', 'Bir krallığın 335 metrelik tepedeki başkenti. Antik dünyanın en dik tiyatrolarından biri burada.'],
    ['alacati', 'Taş evler, cumbalar, dar sokaklar. Tepesinde yel değirmenleri var.'],
    ['sirince', 'Yamaca dizilmiş beyaz evli bir köy. Eski adlarından biri Kırkınca.'],
    ['meryem-ana', 'Bülbüldağı\'nda küçük bir taş ev. İnanışa göre Hz. İsa\'nın annesi son yıllarını burada geçirdi.']
  ], [
    ['agora', 'Antik kentin pazar ve toplanma yeri. MS 178 depreminden sonra yeniden yapıldı.'],
    ['kizlaragasi', '1744\'te yapılan avlulu bir Osmanlı hanı. Alt katı ticaret, üst katı konaklama içindi.'],
    ['basmane-gari', 'Turgutlu demiryolunun ilk durağı. 1866\'da açıldı.'],
    ['ilk-kursun-aniti', 'Meydanda bir gazetecinin anısına dikildi. Heykeltıraşı Turgut Pura.'],
    ['cumhuriyet-agaci', 'Mermer bir dikmenin üstünde dörtnala tunç atlılar. 2003\'ten beri Gündoğdu Meydanı\'nda.'],
    ['hisar-camii', 'İzmir merkezindeki tarihi camilerin en büyüğü sayılır. Adını yanındaki eski kaleden alır.'],
    ['ataturk-muzesi', 'Kordon\'da eski bir halı tüccarının konağı. 1941\'de müze oldu.'],
    ['yali-camii', 'Meydanda sekizgen planlı küçük bir ibadet yeri. Tek kubbesi, tek minaresi var.'],
    ['elhamra', '1926\'da sinema olarak açıldı. Bugün opera ve bale izlenir.'],
    ['havagazi', '1864\'te sokak lambalarına yakıt vermeye başladı. Bugün bir kültür merkezi.'],
    ['latife-kosku', 'Uşakizade ailesinin yazlık evi. Zübeyde Hanım son günlerini burada geçirdi.'],
    ['foca', 'Marsilya\'yı kuran denizcilerin şehri. Kıyısında beş kemerli bir yapı var.'],
    ['cesme-kalesi', '1508\'de deniz akınlarına karşı yapıldı. Önünde bir paşa, yanında aslanıyla durur.'],
    ['sigacik-kalesi', 'Surlarının içinde bugün de evler var. Rodos Seferi hazırlığında onarıldı.'],
    ['deniz-muzesi', 'Bir firkateyn ile bir denizaltı gezilir. 2007\'de İnciraltı\'nda açıldı.'],
    ['kus-cenneti', 'Gediz Deltası\'nda geniş bir sulak alan. Flamingolarıyla tanınır.']
  ], [
    ['su-kemerleri', 'Meles Çayı\'nın vadisini aşar. Bir zamanlar Smyrna\'ya su taşıdı.'],
    ['polikarp', '1625\'te yapılan bir Katolik kilisesi. Adı, İzmir\'in 2. yüzyıldaki piskoposundan.'],
    ['kizil-avlu', 'Mısır tanrıları için yapılmış dev bir tuğla tapınak. Kulelerinden biri bugün cami.'],
    ['birgi', 'Bozdağ\'ın eteğinde, Aydınoğulları\'ndan kalma bir yerleşim. Çakırağa Konağı burada.'],
    ['teos', 'Şarap tanrısı Dionysos\'un şehri. Tapınağı zeytinliklerin arasında.'],
    ['claros', 'Antik çağda insanlar geleceği burada sorardı. Kutsal alan Apollon\'a adanmıştı.'],
    ['karabel', 'Kayaya oyulmuş üç bin yıllık bir savaşçı. Bir elinde yay, ötekinde mızrak var.'],
    ['yesilova', 'İzmir\'in bilinen en eski yerleşimi. 2003\'te bulundu.'],
    ['eski-smyrna-tepekule', 'MÖ 7. yüzyılda parlayan ilk kent. Kazılarını Ekrem Akurgal yönetti.'],
    ['metropolis', 'Adı Ana Tanrıça Kenti demek. Torbalı yakınında bir tepede kurulu.'],
    ['candarli-kalesi', 'Bir yarımadanın boynunda, kuleleri uzaktan seçilir. Bugünkü halini 15. yüzyılda bir sadrazam yaptırdı.'],
    ['camlik-buharli-lokomotif-muzesi', 'Otuz kadar buharlı tren burada dinleniyor. Eski Aydın hattının üstünde.'],
    ['urla-karantina-adasi', 'Osmanlı\'da gemi yolcuları burada muayene edilirdi. Karaya dar bir yolla bağlı.']
  ]];
  const NERESI_ADRES = 'https://izmir.cloud/#neresi', GUNLUK_DEPO = 'izmir-neresi-gun';
  // Gün İzmir saatiyle döner (UTC+3); sorular gün sayısından karıldığı için herkeste aynıdır
  const bugunNo = () => Math.floor((Date.now() + 3 * 3600000) / 86400000);
  function gununBesi(gun) {
    const l = SIMGE[0].slice();
    let t = gun * 2654435761 >>> 0;
    const rast = () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rast() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
    return l.slice(0, 5);
  }
  function gunlukOku() {
    try { const k = JSON.parse(localStorage.getItem(GUNLUK_DEPO)); return k && k.gun === bugunNo() ? k : null; } catch (e) { return null; }
  }

  // Normal oyun mu, günün beşi mi?
  function neresiSec() {
    temizle();
    S.turDurdur();
    S.kartiKapat();
    kutu.hidden = false;
    const oynandi = gunlukOku();
    kutu.innerHTML = '<div class="oyunUst"><b>Neresi?</b><span></span><button id="oyunCik" aria-label="Kapat">×</button></div>' +
      '<button class="oyunSecenek neresiSec" id="neresiNormal"><b>10 soru</b><small>Tanınan yapılardan başlar, gittikçe zorlaşır.</small></button>' +
      '<button class="oyunSecenek neresiSec" id="neresiGun"><b>Günün Neresi?\'si</b><small></small></button>';
    kutu.querySelector('#neresiGun small').textContent = oynandi ? 'Bugünü bitirdiniz. Sonucunuzu görün ve paylaşın.' : 'Bugün herkese aynı 5 simge yer. Bitince sonucunuzu paylaşın.';
    $('oyunCik').addEventListener('click', bitir);
    $('neresiNormal').addEventListener('click', () => neresi(false));
    $('neresiGun').addEventListener('click', () => (oynandi ? gunlukSonuc(oynandi) : neresi(true)));
    $('neresiNormal').focus({ preventScroll: true });
  }
  function gunlukSonuc(k) {
    const dogru = k.kare.filter((n) => n).length, tarih = new Date(k.gun * 86400000).toLocaleDateString(document.documentElement.lang || 'tr', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    const satir = 'Neresi? ' + tarih + ' · ' + dogru + '/5 · ' + k.puan + ' ' + ceviri('puan') + '\n' + k.kare.map((n) => ['🟥', '🟨', '🟩'][n]).join('');
    sonEkrani('Günün Neresi?\'si', ['5 sorudan ' + dogru + ' doğru, ' + k.puan + ' puan.', 'Yarın yeni sorular gelir.'], () => neresi(false));
    $('oyunTekrar').textContent = '10 soru oyna';
    kutu.querySelector('.oyunAlt').classList.add('paylasli');
    const p = document.createElement('p'), b = document.createElement('button');
    p.id = 'oyunSatir';
    p.textContent = satir;
    b.type = 'button';
    b.innerHTML = '<span>Sonucu paylaş</span>';
    b.addEventListener('click', async () => {
      if (navigator.share && DOKUNMA) {
        try { await navigator.share({ text: satir + '\n' + NERESI_ADRES }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const oldu = await IZ.kesfet.kopyala(satir + '\n' + NERESI_ADRES);
      b.firstChild.textContent = oldu ? 'Kopyalandı' : 'Kopyalanamadı';
      b.setAttribute('aria-live', 'polite');
      setTimeout(() => { b.firstChild.textContent = 'Sonucu paylaş'; }, 2600);
    });
    kutu.querySelector('.oyunAlt').before(p);
    kutu.querySelector('.oyunAlt').prepend(b);
  }
  const ceviri = (m) => (IZ.cevir ? IZ.cevir(m) : m);

  function neresi(gunluk) {
    hazirla('oyun');
    const SURE = 60, gun = bugunNo();
    const bul = ([id, soz]) => { const y = S.yerler.find((q) => q.veri.id === id); return y && { v: y.veri, soz }; };
    const sira = (gunluk ? gununBesi(gun) : [4, 3, 3].flatMap((n, i) => karistir(SIMGE[i]).slice(0, n))).map(bul).filter(Boolean), SORU = sira.length;
    const kare = []; // her soru: 2 ilk denemede, 1 yanlış ya da ipucundan sonra, 0 bilinemedi
    let tur = -1, puan = 0, sure = 0, yanlis = 0, ipucu = 0, durum = 'soru', bekle = 0, yazilan = '';
    kutu.innerHTML = '<div class="oyunUst"><b id="oyunBaslik"></b><span id="oyunPuan"></span><button id="oyunKucult" type="button" aria-label="Soruyu küçült ya da aç" aria-expanded="true">−</button><button id="oyunCik" aria-label="Oyundan çık">×</button></div>' +
      '<p id="oyunMetin" aria-live="polite"></p><p id="oyunIpucu" aria-live="polite"></p><div class="oyunAlt"><button id="oyunIpucuDugme">İpucu (−15 puan)</button><button id="oyunGec">Geç</button></div>' +
      '<details class="oyunGit"><summary>Haritada bir ilçeye git</summary><div class="oyunIlceler" id="oyunIlceler"></div></details>' +
      '<details class="oyunGit"><summary>Cevabı listeden seç</summary><div class="oyunCevap"><select aria-label="Cevap"></select><button type="button">Cevapla</button></div></details>';
    // Soru kutusu kenarda durur, haritanın ortası gezinmeye açık kalır; tek dokunuşla başlığa kadar küçülür
    kutu.classList.add('soru');
    const kucult = (d) => { kutu.classList.toggle('dar', d); $('oyunKucult').textContent = d ? '+' : '−'; $('oyunKucult').setAttribute('aria-expanded', String(!d)); };
    $('oyunKucult').addEventListener('click', () => kucult(!kutu.classList.contains('dar')));
    // İlçe düğmeleri: aramak için kamerayı o ilçeye götürür (puan düşmez)
    IZ.ILCELER.forEach((ilce) => {
      const b = document.createElement('button');
      b.textContent = ilce;
      b.addEventListener('click', () => { S.ilceyeGit(ilce); if (window.innerWidth < 700) kutu.querySelector('.oyunGit').open = false; });
      $('oyunIlceler').appendChild(b);
    });
    // Klavyeyle cevap: haritaya tıklayamayan da oynayabilsin
    const liste = kutu.querySelector('.oyunCevap select');
    SIMGE.flat().map(bul).filter(Boolean).sort((a, b) => a.v.ad.localeCompare(b.v.ad, 'tr')).forEach(({ v }) => { const s = document.createElement('option'); s.value = v.id; s.textContent = v.ad; liste.appendChild(s); });
    kutu.querySelector('.oyunCevap button').addEventListener('click', () => dene(bul([liste.value]).v));
    const metin = $('oyunMetin'), ipucuYazi = $('oyunIpucu');
    function ust() {
      const p = puan + ' puan · ' + Math.max(0, Math.ceil(SURE - sure)) + ' sn';
      if (p !== yazilan) $('oyunPuan').textContent = yazilan = p;
    }
    // "Kemeraltı" semti Kemeraltı Çarşısı'nı ele verir: adla ortak sözcüğü olan semt yazılmaz
    const adindaGecer = (v) => (v.semt || '').toLocaleLowerCase('tr').split(/[^\p{L}]+/u).some((k) => k.length > 3 && v.ad.toLocaleLowerCase('tr').includes(k.slice(0, 5)));
    function ipucuCiz() {
      const { v } = sira[tur], parca = [];
      if (ipucu >= 1) parca.push(IZ.KATEGORILER[v.kategori].ad + ', ' + v.ilce + ' ilçesinde');
      if (ipucu >= 2) parca.push([adindaGecer(v) ? '' : v.semt, v.yil].filter(Boolean).join(', '));
      ipucuYazi.textContent = parca.join(' · ');
      $('oyunIpucuDugme').disabled = ipucu >= 2;
    }
    function soru() {
      tur++;
      if (tur >= SORU) return son();
      sure = 0; yanlis = 0; ipucu = 0; durum = 'soru'; kutu.classList.remove('cevap');
      kucult(false); kutu.scrollTop = 0;
      S.kartiKapat();
      $('oyunBaslik').textContent = (gunluk ? 'Günün sorusu ' : 'Neresi? Soru ') + (tur + 1) + '/' + SORU;
      metin.className = '';
      metin.textContent = sira[tur].soz;
      ipucuCiz();
      ust();
    }
    function cevap(yazi, dogru) {
      durum = 'cevap'; kutu.classList.add('cevap');
      bekle = 3.4;
      kare.push(!dogru ? 0 : yanlis || ipucu ? 1 : 2);
      metin.className = dogru ? 'dogru' : 'yanlis';
      kucult(false);
      if (IZ.ses) IZ.ses.tikla(dogru ? 'dogru' : 'yanlis');
      metin.textContent = yazi;
      ipucuYazi.textContent = '';
      S.sec(sira[tur].v.id); // kamera doğru yere uçar (kart oyun sırasında gizlidir)
      ust();
    }
    function son() {
      S.kartiKapat(); kutu.classList.remove('cevap');
      if (gunluk) {
        const k = { gun, puan, kare };
        try { localStorage.setItem(GUNLUK_DEPO, JSON.stringify(k)); } catch (e) { /* saklama kapalı */ }
        gunlukSonuc(k);
        return;
      }
      const eski = rekor.oku('neresi');
      if (puan > eski) rekor.yaz('neresi', puan);
      sonEkrani('Neresi? Bitti', ['Toplam ' + puan + ' puan (en çok ' + SORU * 100 + ').', puan > eski ? 'Yeni rekor!' + (eski ? ' Önceki: ' + eski + '.' : '') : 'En iyi sonucunuz: ' + eski + ' puan.'], () => neresi(false));
    }
    function dene(veri) {
      if (durum !== 'soru' || !veri) return;
      const { v } = sira[tur];
      if (veri.id === v.id) {
        const k = Math.max(20, Math.round(100 - sure * 1.2 - yanlis * 15 - ipucu * 15));
        puan += k;
        cevap('Doğru: ' + v.ad + ' (+' + k + ' puan)', true);
      } else {
        yanlis++;
        ipucuYazi.textContent = 'Orası ' + veri.ad + '. Tekrar deneyin (−15 puan).';
      }
    }
    S.tiklamaYakala = dene;
    $('oyunCik').addEventListener('click', bitir);
    $('oyunIpucuDugme').addEventListener('click', () => { if (durum === 'soru' && ipucu < 2) { ipucu++; ipucuCiz(); } });
    $('oyunGec').addEventListener('click', () => { if (durum === 'soru') cevap('Geçildi. Cevap: ' + sira[tur].v.ad, false); });
    S.kareler.push((dt) => {
      if (durum === 'soru') {
        sure += dt;
        if (sure >= SURE) cevap('Süre doldu. Cevap: ' + sira[tur].v.ad, false);
        else ust();
      } else if (durum === 'cevap') {
        bekle -= dt;
        if (bekle <= 0) soru();
      }
    });
    const tus = (e) => { if (e.key === 'Escape') bitir(); };
    window.addEventListener('keydown', tus);
    aktif = () => { window.removeEventListener('keydown', tus); kutu.classList.remove('cevap'); };
    soru();
    kutu.focus({ preventScroll: true });
  }
  // izmir.cloud/#neresi bağlantısı seçim ekranını açar
  function neresiAdres() {
    if (location.hash !== '#neresi' || S.oyunAktif) return;
    history.replaceState(null, '', location.pathname + location.search);
    neresiSec();
  }
  window.addEventListener('hashchange', neresiAdres);
  (function bekle() { if (document.body.classList.contains('hazir')) neresiAdres(); else setTimeout(bekle, 150); })();

  // ---------- Ortak oyun parçaları ----------
  const YON_TUS = { ArrowLeft: 'sol', a: 'sol', A: 'sol', ArrowRight: 'sag', d: 'sag', D: 'sag', ArrowUp: 'yukari', w: 'yukari', W: 'yukari', ArrowDown: 'asagi', s: 'asagi', S: 'asagi', ' ': 'hiz' };
  // Klavye ve ekran düğmeleri; yonler: oyunun kullandığı yönler. { basili, kaldir } döndürür
  function denetim(yonler, dugmeler) {
    const basili = {};
    yonler.forEach((y) => { basili[y] = false; });
    const tusBas = (e) => {
      if (e.key === 'Escape') { bitir(); return; }
      if (YON_TUS[e.key] in basili) { basili[YON_TUS[e.key]] = true; e.preventDefault(); }
    };
    const tusBirak = (e) => { if (YON_TUS[e.key] in basili) basili[YON_TUS[e.key]] = false; };
    window.addEventListener('keydown', tusBas);
    window.addEventListener('keyup', tusBirak);
    tuslar.hidden = false;
    tuslar.innerHTML = dugmeler;
    tuslar.querySelectorAll('button').forEach((b) => {
      const ayarla = (durum) => (e) => { basili[b.dataset.t] = durum; b.classList.toggle('basili', durum); e.preventDefault(); };
      b.addEventListener('pointerdown', ayarla(true));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((olay) => b.addEventListener(olay, ayarla(false)));
    });
    return { basili, kaldir: () => { window.removeEventListener('keydown', tusBas); window.removeEventListener('keyup', tusBirak); } };
  }
  // Oyunun eklediği nesneleri sahneden ve ekran kartı belleğinden siler (ortak malzemeler kalır)
  function sil(nesneler) {
    nesneler.forEach((n) => {
      S.scene.remove(n);
      n.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); });
    });
  }
  // Kamera ile oyuncunun aracı arasına giren her şey (yapı, ağaç, direk) noktacıklı saydamlaşır; kamera kaçmak zorunda kalmaz (taksi ve raylı sürüş).
  // tAralik.xyz: aracın göz uzayındaki yeri, w: açılan yolun yarıçapı (0 kapalı); tUst.xyz: göz uzayında yukarısı (zemin hiç silinmez), w: araca kalan derinlik payı (eksi olursa aracın ötesi de)
  const aralik = { value: new THREE.Vector4(0, 0, 0, 0) }, ustYon = { value: new THREE.Vector4(0, 1, 0, 0.6) }, SEYRELT = `#include <clipping_planes_fragment>
    if (tAralik.w > 0.) {
      vec3 tP = -vViewPosition; float tU = length(tAralik.xyz), tB = dot(tP, tAralik.xyz) / tU, tR = length(tP - tAralik.xyz * tB / tU);
      float tK = max(smoothstep(tAralik.w * .6, tAralik.w, tR), smoothstep(tU - tUst.w, tU - tUst.w + .3, tB)) * smoothstep(.5, 1.1, length(tP));
      tK = max(tK, 1. - smoothstep(-.05, .2, dot(tP - tAralik.xyz, tUst.xyz)));
      if (tK < .98 && tK <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;
    }`;
  let seyrek = false;
  const ustV = new THREE.Vector3();
  const seyrelt = {
    get hazir() { return seyrek; },
    kur() { // bir kez: harita malzemeleri yerinde değişir, oyun dışında etkisizdir
      if (seyrek) return Promise.resolve();
      seyrek = true;
      const mat = new Set();
      const al = (n) => { if (n.isMesh) [].concat(n.material).forEach((m) => { if (m.isMeshStandardMaterial) mat.add(m); }); };
      S.scene.children.forEach(al);
      S.yerler.forEach((y) => { if (!y.veri.dis) y.grup.traverse(al); });
      S.duraklar.traverse(al);
      mat.forEach((m) => {
        const once = m.onBeforeCompile, ad = m.customProgramCacheKey();
        m.onBeforeCompile = function (g, r) {
          once.call(m, g, r);
          g.uniforms.tAralik = aralik; g.uniforms.tUst = ustYon;
          g.fragmentShader = 'uniform vec4 tAralik;\nuniform vec4 tUst;\n' + g.fragmentShader.replace('#include <clipping_planes_fragment>', SEYRELT);
        };
        m.customProgramCacheKey = () => ad + '-seyrek';
        m.needsUpdate = true;
      });
      return S.goruntu.yenidenDerle();
    },
    // Her karede, kamera yerleştikten sonra
    ac(x, y, z, yaricap, pay) {
      const M = S.camera.matrixWorldInverse;
      aralik.value.set(x, y, z, 1).applyMatrix4(M).setW(yaricap);
      ustV.set(0, 1, 0).transformDirection(M);
      ustYon.value.set(ustV.x, ustV.y, ustV.z, pay);
    },
    kapat() { aralik.value.w = 0; }
  };
  // Kamerayı serbest gezinmeye geri verir: oyunun bittiği yere yukarıdan bakar
  function kamerayiBirak(x, z) {
    S.controls.target.set(x, 0, z);
    S.camera.position.set(x - 30, 36, z + 30);
    S.kameraSerbest = false;
    S.controls.enabled = true;
    S.controls.update();
  }
  // Uzaktan görünen hedef ışını: yukarı doğru saydamlaşan ince sütun
  const isinMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  function isinSutunu(r, h, guc) {
    const g = new THREE.CylinderGeometry(r * 0.6, r, h, 16, 1, true).translate(0, h / 2, 0), n = g.attributes.position.count, c = new Float32Array(n * 4);
    const renk = new THREE.Color('#ffd58a');
    for (let i = 0; i < n; i++) c.set([renk.r, renk.g, renk.b, g.attributes.position.getY(i) > 1 ? 0 : guc * 0.45], i * 4);
    g.setAttribute('color', new THREE.BufferAttribute(c, 4));
    return new THREE.Mesh(g, isinMat);
  }
  // Simit: burularak örülmüş iki hamur şeridi, üstünde susam
  function simitGeometrisi() {
    const R = 0.86, r = 0.27, hamur = new THREE.TorusGeometry(R, r, 12, 60), p = hamur.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3();
    const burgu = (u, w) => 1 + 0.17 * Math.abs(Math.sin(w + u * 4.5)) - 0.08;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const u = Math.atan2(v.y, v.x);
      o.set(Math.cos(u) * R, Math.sin(u) * R, 0);
      v.sub(o);
      const w = Math.atan2(v.z, v.x * Math.cos(u) + v.y * Math.sin(u));
      v.multiplyScalar(burgu(u, w)).add(o);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    hamur.computeVertexNormals();
    const g = new THREE.Group();
    g.add(new THREE.Mesh(hamur, IZ.mat('#b06a26', { doku: 'duz', puruz: 0.5 })));
    const susam = IZ.mat('#f0d9a4', { doku: 'duz', puruz: 0.6 });
    for (let i = 0; i < 150; i++) {
      const u = i * 2.39996, w = ((i * 0.7548) % 1) * Math.PI * 2, k = r * burgu(u > Math.PI ? u - Math.PI * 2 * Math.round(u / Math.PI / 2) : u, w) + 0.008, d = R + Math.cos(w) * k;
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), susam);
      m.scale.set(1.5, 0.8, 0.8);
      m.position.set(Math.cos(u) * d, Math.sin(u) * d, Math.sin(w) * k);
      m.rotation.set(i, i * 1.7, i * 0.6);
      g.add(m);
    }
    IZ.birlestir(g);
    return g.children[0].geometry;
  }
  // Kısa ömürlü parçacıklar: patlat(yer) ile saçılır, yerçekimiyle düşerek küçülür
  function parcaciklar(renkler) {
    const ADET = 60, m = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.055, 0), new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: new THREE.Color('#ffb04a'), emissiveIntensity: 0.35 }), ADET);
    const p = Array.from({ length: ADET }, () => ({ omur: 0, yer: new THREE.Vector3(), hiz: new THREE.Vector3() })), n = new THREE.Object3D();
    p.forEach((_, i) => m.setColorAt(i, new THREE.Color(renkler[i % renkler.length])));
    m.frustumCulled = false;
    m.visible = false;
    S.scene.add(m);
    let sira = 0;
    return {
      nesne: m,
      patlat(yer) {
        for (let k = 0; k < 30; k++) {
          const o = p[sira++ % ADET], a = Math.random() * Math.PI * 2, y = Math.random() * 2 - 0.6, h = 3 + Math.random() * 4;
          o.omur = 0.7 + Math.random() * 0.6;
          o.yer.copy(yer);
          o.hiz.set(Math.cos(a) * h, y * 4 + 2, Math.sin(a) * h);
        }
      },
      guncelle(dt) {
        m.visible = p.some((o) => o.omur > 0);
        if (!m.visible) return;
        p.forEach((o, i) => {
          if (o.omur > 0) { o.omur -= dt; o.hiz.y -= 9 * dt; o.yer.addScaledVector(o.hiz, dt); }
          n.position.copy(o.yer);
          n.rotation.set(o.omur * 9 + i, o.omur * 7, 0);
          n.scale.setScalar(Math.max(0, Math.min(1.4, o.omur * 1.8)));
          n.updateMatrix();
          m.setMatrixAt(i, n.matrix);
        });
        m.instanceMatrix.needsUpdate = true;
      }
    };
  }

  // ---------- Martı uçuşu ----------
  function marti() {
    hazirla('ucus');
    S.kameraSerbest = true;
    S.controls.enabled = false;
    const sahne = S.scene, kamera = S.camera;
    const [KX0, KY0, KX1, KY1] = IZ.COG.kutu;

    const kus = new THREE.Group(), govde = IZ.tasit.marti();
    kus.add(govde);
    sahne.add(kus);

    // Simitler: rastgele 20 yapının tepesinde
    const ADET = 20;
    const simitGeo = simitGeometrisi(), simitMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: new THREE.Color('#c46a14'), emissiveIntensity: 0.3 });
    const simitler = karistir(S.yerler.filter((y) => !y.veri.dis)).slice(0, ADET).map((y) => {
      const v = y.veri, g = new THREE.Group();
      const yuk = (v.kot || 0) + v.boy + 2.6;
      const simit = new THREE.Mesh(simitGeo, simitMat);
      simit.castShadow = true;
      g.add(simit, isinSutunu(0.22, 70, 0.4));
      g.position.copy(S.D(v.konum[0], v.konum[1], yuk));
      sahne.add(g);
      return { g, ad: v.ad, alindi: false };
    });
    const kirinti = parcaciklar(['#b06a26', '#f0d9a4', '#d9983f']);

    kutu.innerHTML = '<div class="oyunUst"><b id="oyunBaslik">Martı uçuşu</b><span id="oyunPuan"></span><button id="oyunCik" aria-label="Oyundan çık">×</button></div>' +
      '<p id="oyunMetin"></p><p id="oyunIpucu">' + (DOKUNMA ? 'Sol düğmeler: yön · Sağ düğmeler: yüksel, alçal · Çift ok: hızlan' : 'Yön: ok tuşları ya da A/D · Yüksel/alçal: W/S · Hızlan: boşluk') + '</p>';
    $('oyunCik').addEventListener('click', bitir);
    fotoEkle('marti');

    const { basili, kaldir } = denetim(['sol', 'sag', 'yukari', 'asagi', 'hiz'], '<div><button data-t="sol" aria-label="Sola dön">◀</button><button data-t="sag" aria-label="Sağa dön">▶</button></div>' +
      '<div><button data-t="hiz" aria-label="Hızlan">⚡</button><button data-t="asagi" aria-label="Alçal">▼</button><button data-t="yukari" aria-label="Yüksel">▲</button></div>');

    // Başlangıç: körfezin üstünde, Konak'a dönük
    const konum = new THREE.Vector3(-42, 14, -18), bak = new THREE.Vector3(), kamHedef = new THREE.Vector3();
    let sonYon = 0, sonUzak = 0;
    let yon = 0.15, donus = 0, tirman = 0, cirpma = 0.4, evre = 0, sure = 0, toplanan = 0, mesaj = 0, bitti = false;
    kamera.position.set(konum.x - 12, konum.y + 5, konum.z);

    S.kareler.push((dt, t) => {
      kirinti.guncelle(dt);
      if (bitti) return;
      sure += dt;
      const hedefDonus = (basili.sag ? 1 : 0) - (basili.sol ? 1 : 0), hedefTirman = (basili.yukari ? 1 : 0) - (basili.asagi ? 1 : 0);
      donus += (hedefDonus - donus) * Math.min(1, dt * 6);
      tirman += (hedefTirman - tirman) * Math.min(1, dt * 5);
      yon += donus * 1.7 * dt;
      // Yönü bırakılan martı gevreklerden çok uzaklaşınca kendiliğinden şehre döner
      if (!hedefDonus && sonUzak > 26) yon += Math.max(-1, Math.min(1, Math.atan2(Math.sin(sonYon - yon), Math.cos(sonYon - yon)) * 2)) * 0.8 * dt;
      const hiz = basili.hiz ? 24 : 14;
      konum.x += Math.cos(yon) * hiz * dt;
      konum.z += Math.sin(yon) * hiz * dt;
      konum.y = Math.min(60, Math.max(1.4, konum.y + tirman * 10 * dt));
      // Harita kenarında geri döndür
      if (konum.x < KX0 + 6 || konum.x > KX1 - 6 || -konum.z < KY0 + 6 || -konum.z > KY1 - 6) {
        konum.x = Math.min(KX1 - 6, Math.max(KX0 + 6, konum.x));
        konum.z = -Math.min(KY1 - 6, Math.max(KY0 + 6, -konum.z));
        yon += 2.2 * dt;
      }
      kus.position.copy(konum);
      kus.rotation.y = -yon;
      govde.rotation.x = donus * 0.55;
      govde.rotation.z = tirman * 0.3;
      // Yükselirken ve hızlanırken kanat çırpar, alçalırken süzülür
      cirpma += ((basili.hiz ? 0.62 : 0.42) + tirman * 0.22 - cirpma) * Math.min(1, dt * 4);
      evre += dt * (basili.hiz ? 13 : 7.5);
      govde.userData.cirp(evre, Math.max(0.08, cirpma), basili.hiz ? 0.1 : 0);
      // Arkadan izleyen kamera
      kamHedef.set(konum.x - Math.cos(yon) * 11, konum.y + 4.2, konum.z - Math.sin(yon) * 11);
      kamera.position.lerp(kamHedef, 1 - Math.exp(-dt * 4));
      bak.set(konum.x + Math.cos(yon) * 6, konum.y + 0.5, konum.z + Math.sin(yon) * 6);
      kamera.lookAt(bak);
      S.controls.target.copy(bak);

      // Simit toplama ve en yakın simide ok
      let enYakin = null, enUzak = Infinity;
      simitler.forEach((s) => {
        if (s.alindi) return;
        s.g.children[0].rotation.set(0.35, t * 1.6, 0);
        const d = s.g.position.distanceTo(konum);
        if (d < 2.8) {
          s.alindi = true;
          sahne.remove(s.g);
          kirinti.patlat(s.g.position);
          toplanan++;
          mesaj = 2.5;
          $('oyunMetin').className = 'dogru';
          $('oyunMetin').textContent = 'Gevrek alındı: ' + s.ad;
        } else if (d < enUzak) { enUzak = d; enYakin = s; }
      });
      if (enYakin) { sonUzak = enUzak; sonYon = Math.atan2(enYakin.g.position.z - konum.z, enYakin.g.position.x - konum.x); }
      $('oyunPuan').textContent = toplanan + '/' + ADET + ' gevrek · ' + sureYaz(sure);
      if (mesaj > 0) mesaj -= dt;
      else if (enYakin) {
        const p = enYakin.g.position;
        const aci = sonYon - yon;
        const dy = p.y - konum.y;
        $('oyunMetin').className = '';
        $('oyunMetin').innerHTML = '<span id="oyunOk">➤</span> En yakın gevrek ' + uzakYaz(enUzak) + (dy > 2.5 ? ' · yüksel ▲' : dy < -2.5 ? ' · alçal ▼' : '');
        $('oyunOk').style.transform = 'rotate(' + aci + 'rad)';
      }
      if (toplanan >= ADET) {
        bitti = true;
        const eski = rekor.oku('marti');
        const yeni = !eski || sure < eski;
        if (yeni) rekor.yaz('marti', Math.round(sure * 10) / 10);
        tuslar.hidden = true;
        sonEkrani('Martı uçuşu bitti', ['20 gevrek ' + sureYaz(sure) + ' sürede toplandı.', yeni ? 'Yeni rekor!' + (eski ? ' Önceki: ' + sureYaz(eski) + '.' : '') : 'En iyi süreniz: ' + sureYaz(eski) + '.'], marti);
      }
    });

    aktif = () => {
      kaldir();
      sil([kus, kirinti.nesne].concat(simitler.map((s) => s.g)));
      simitMat.dispose();
      kirinti.nesne.material.dispose();
      kamerayiBirak(konum.x, konum.z);
    };
  }

  // ---------- Vapur kaptanı ----------
  // Yumuşak kenarlı köpük lekesi (bir kez çizilir)
  let kopukDoku = null;
  function kopukDokusu() {
    if (kopukDoku) return kopukDoku;
    const c = document.createElement('canvas'), N = 64;
    c.width = c.height = N;
    const x = c.getContext('2d');
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4, u = Math.sqrt(i / 46) * 22, r = 4 + (i % 5) * 1.6, px = N / 2 + Math.cos(a) * u, py = N / 2 + Math.sin(a) * u, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(255,255,255,' + (0.55 - u * 0.018) + ')');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, N, N);
    }
    return (kopukDoku = new THREE.CanvasTexture(c));
  }
  function kaptan() {
    hazirla('ucus');
    S.kameraSerbest = true;
    S.controls.enabled = false;
    const sahne = S.scene, kamera = S.camera, C = IZ.COG;
    const [KX0, KY0, KX1, KY1] = C.kutu;
    const SURE = 180;
    // İskeleler: İZDENİZ'in gerçek iskeleleri (belediye açık verisi); yanaşma noktası iskelenin açığındadır
    const iskeleler = (C.iskeleler || []).filter((i) => Math.hypot(i.x, i.y) < 100)
      .map((i) => ({ ad: i.ad, x: i.x + i.nx * i.uzak, y: i.y + i.ny * i.uzak, nx: i.nx, ny: i.ny }))
      .filter((i) => S.araziKodu(i.x, i.y) === 0);

    // Vapur: İZDENİZ katamaranı ve dümen suyu
    const vapur = new THREE.Group(), tekne = IZ.tasit.vapur('katamaran');
    vapur.add(tekne);
    const iz = IZ.tasit.kopukIzi(1);
    // Kıçta kabarıp dağılan köpük öbekleri
    const kopukler = Array.from({ length: 14 }, () => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e6eff0', map: kopukDokusu(), transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false;
      m.renderOrder = 12;
      sahne.add(m);
      return { m, omur: 0 };
    });
    // Hedef iskele işareti: şamandıra halkası, su üstünde parlayan çember ve ışık sütunu
    const isaret = new THREE.Group(), halka = new THREE.Group();
    const turuncu = { doku: 'duz', puruz: 0.45 };
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, s = new THREE.Group();
      s.add(IZ.torna([[0, -0.2], [0.24, -0.16], [0.34, 0], [0.32, 0.14], [0.2, 0.24], [0.13, 0.5]], 14, i % 2 ? '#d9662b' : '#e8e4da', turuncu));
      s.add(IZ.koy(IZ.silindir(0.13, 0.13, 0.08, 12, '#e8e4da', turuncu), 0, 0.5, 0), IZ.koy(IZ.kure(0.1, '#ffe2a0', { isik: '#ffb347', guc: 1.6 }), 0, 0.64, 0));
      halka.add(IZ.koy(s, Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6));
      const b = ((i + 1) / 12) * Math.PI * 2, orta = (a + b) / 2;
      halka.add(IZ.boru([[Math.cos(a) * 4.6, 0.05, Math.sin(a) * 4.6], [Math.cos(orta) * 4.42, -0.02, Math.sin(orta) * 4.42], [Math.cos(b) * 4.6, 0.05, Math.sin(b) * 4.6]], 0.035, '#8a7a5c', { doku: 'duz' }));
    }
    IZ.birlestir(halka);
    const cember = new THREE.Mesh(new THREE.RingGeometry(3.9, 4.35, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.4, depthWrite: false }));
    cember.renderOrder = 12;
    cember.position.y = -0.06;
    isaret.add(halka, cember, isinSutunu(0.45, 60, 0.45));
    sahne.add(vapur, iz, isaret);

    kutu.innerHTML = '<div class="oyunUst"><b id="oyunBaslik">Vapur kaptanı</b><span id="oyunPuan"></span><button id="oyunCik" aria-label="Oyundan çık">×</button></div>' +
      '<p id="oyunMetin"></p><p id="oyunIpucu">' + (DOKUNMA ? 'Sol düğmeler: dümen · Sağ düğmeler: gaz ve fren · Halkanın içinde durun' : 'Gaz: W ya da ↑ · Geri/fren: S ya da ↓ · Dümen: A/D ya da ←/→ · Halkanın içinde durun') + '</p>';
    $('oyunCik').addEventListener('click', bitir);
    fotoEkle('vapur');

    const { basili, kaldir } = denetim(['sol', 'sag', 'yukari', 'asagi'], '<div><button data-t="sol" aria-label="Sola dümen">◀</button><button data-t="sag" aria-label="Sağa dümen">▶</button></div>' +
      '<div><button data-t="asagi" aria-label="Geri ya da fren">▼</button><button data-t="yukari" aria-label="Gaz">▲</button></div>');

    // Durum: x, z dünya koordinatı (z = -harita y)
    const bas = iskeleler[0];
    // İskelenin biraz açığından, burnu denize dönük başlar (kamera iskele binasının içinde kalmasın)
    let x = bas.x + bas.nx * 9, z = -(bas.y + bas.ny * 9), yon = Math.atan2(-bas.ny, bas.nx), hiz = 0, donus = 0;
    let kalan = SURE, puan = 0, sefer = 0, yolcu = 0, hedef = null, seferSuresi = 0, yanasma = 0, mesaj = 0, ceza = 0, bitti = false, kopukSayac = 0;
    let simdiki = 0, binen = 0, takili = 0;
    const gecmis = []; // son açık su konumları: kıyıya oturan vapur buraya çekilir
    function yeniHedef() {
      let i;
      if (hedef === null) i = iskeleler.map((o, k) => [Math.hypot(o.x - bas.x, o.y - bas.y), k]).filter((o) => o[1] !== simdiki).sort((a, b) => a[0] - b[0])[0][1]; // ilk sefer en yakına
      else do { i = Math.floor(Math.random() * iskeleler.length); } while (i === simdiki);
      hedef = i;
      seferSuresi = 0;
      yanasma = 0;
      binen = 20 + Math.floor(Math.random() * 60);
      isaret.position.set(iskeleler[i].x, -0.45, -iskeleler[i].y);
    }
    yeniHedef();
    const bak = new THREE.Vector3(), kamHedef = new THREE.Vector3();
    kamera.position.set(x - Math.cos(yon) * 18, 10, z - Math.sin(yon) * 18);
    const metin = $('oyunMetin');

    S.kareler.push((dt, t) => {
      if (bitti) return;
      kalan -= dt;
      seferSuresi += dt;
      // Makine ve dümen: vapur ağırdır, yavaş hızlanır ve durur
      const gaz = (basili.yukari ? 1 : 0) - (basili.asagi ? 1 : 0);
      hiz += gaz * (gaz * hiz < 0 ? 9 : 5.5) * dt;
      hiz *= 1 - Math.min(1, 0.32 * dt);
      hiz = Math.min(13, Math.max(-4, hiz));
      const hedefDonus = (basili.sag ? 1 : 0) - (basili.sol ? 1 : 0);
      donus += (hedefDonus - donus) * Math.min(1, dt * 3);
      yon += donus * 0.95 * dt * Math.max(-1, Math.min(1, hiz / 5));
      const nx = x + Math.cos(yon) * hiz * dt, nz = z + Math.sin(yon) * hiz * dt;
      // Kara ve harita kenarı: burun ya da kıç karaya değerse vapur geri seker
      const uc = hiz >= 0 ? 3.4 : -3.0;
      const bx = nx + Math.cos(yon) * uc, bz = nz + Math.sin(yon) * uc;
      const disarida = bx < KX0 + 4 || bx > KX1 - 4 || -bz < KY0 + 4 || -bz > KY1 - 4;
      if (S.araziKodu(bx, -bz) !== 0 || S.araziKodu(nx, -nz) !== 0 || disarida) {
        if (Math.abs(hiz) > 2 && ceza <= 0 && !disarida) {
          puan = Math.max(0, puan - 15);
          ceza = 2.5;
          mesaj = 2.5;
          metin.className = 'yanlis';
          metin.textContent = 'Karaya çok yaklaştınız (−15 puan).';
        }
        hiz = -hiz * 0.35;
        if (gaz) takili = Math.max(0.01, takili);
      } else {
        x = nx; z = nz;
        const g = gecmis[gecmis.length - 1];
        if (!g || Math.hypot(g[0] - x, g[1] - z) > 1.5) { gecmis.push([x, z]); if (gecmis.length > 9) gecmis.shift(); if (Math.abs(hiz) > 2.6) takili = 0; }
      }
      // Kıyıya oturdu: önce ne yapacağı söylenir, gaza basmayı sürdürürse kılavuz kaptan açığa çeker
      if (takili && gaz) takili += dt; else if (takili && Math.abs(hiz) < 0.4) takili = Math.max(0, takili - dt); // gazı bırakanın sayacı geriler
      if (takili > 5.5) {
        [x, z] = gecmis[0] || [x, z];
        yon = Math.atan2(-iskeleler[hedef].y - z, iskeleler[hedef].x - x);
        gecmis.length = 0;
        hiz = takili = 0;
        mesaj = 3;
        metin.className = '';
        metin.textContent = 'Kılavuz kaptan sizi açığa çekti. Yol açık!';
      }
      if (ceza > 0) ceza -= dt;
      vapur.position.set(x, -0.72 + Math.sin(t * 1.5) * 0.05, z);
      vapur.rotation.y = -yon;
      tekne.rotation.x = donus * Math.min(1, Math.abs(hiz) / 8) * 0.12 + Math.sin(t * 0.9) * 0.015;
      tekne.rotation.z = Math.sin(t * 1.15) * 0.01 + Math.max(0, hiz) * 0.002;
      iz.userData.ayarla(0, x, -0.52, z, -yon, 1, Math.min(1, Math.max(0, hiz) / 5));
      // Köpük izi
      kopukSayac -= dt * Math.abs(hiz);
      if (kopukSayac <= 0) {
        kopukSayac = 1.1;
        const k = kopukler.find((o) => o.omur <= 0);
        if (k) { k.omur = 2.2; k.m.visible = true; k.m.position.set(x - Math.cos(yon) * 3 + (Math.random() - 0.5) * 0.8, -0.51, z - Math.sin(yon) * 3 + (Math.random() - 0.5) * 0.8); }
      }
      kopukler.forEach((k) => {
        if (k.omur > 0) { k.omur -= dt; k.m.scale.setScalar(0.8 + (2.2 - k.omur) * 0.7); k.m.material.opacity = Math.max(0, k.omur / 2.2) * 0.35; if (k.omur <= 0) k.m.visible = false; }
      });
      halka.rotation.y = t * 0.12;
      cember.material.opacity = 0.32 + Math.sin(t * 3) * 0.14;
      // Arkadan izleyen kamera
      kamHedef.set(x - Math.cos(yon) * 18, 9.5, z - Math.sin(yon) * 18);
      kamera.position.lerp(kamHedef, 1 - Math.exp(-dt * 3));
      bak.set(x + Math.cos(yon) * 7, 1, z + Math.sin(yon) * 7);
      kamera.lookAt(bak);
      S.controls.target.copy(bak);

      // Yanaşma: halkanın içinde, neredeyse durmuş halde kısa süre beklemek
      const h = iskeleler[hedef];
      const uzak = Math.hypot(h.x - x, -h.y - z);
      if (uzak < 4.6 && Math.abs(hiz) < 2.2) yanasma += dt;
      else yanasma = Math.max(0, yanasma - dt * 2);
      if (yanasma >= 1.3) {
        const k = 100 + Math.max(0, Math.round((70 - seferSuresi) * 2));
        puan += k;
        sefer++;
        yolcu += binen;
        simdiki = hedef;
        takili = 0;
        mesaj = 3;
        metin.className = 'dogru';
        metin.textContent = h.ad + ' İskelesi: ' + binen + ' yolcu indi (+' + k + ' puan).';
        yeniHedef();
      }
      $('oyunPuan').textContent = puan + ' puan · ' + sureYaz(Math.max(0, kalan));
      if (mesaj > 0) mesaj -= dt;
      else if (takili) {
        metin.className = 'yanlis';
        metin.textContent = DOKUNMA ? 'Kıyıya dayandınız: gazı bırakın, ▼ ile geri verin.' : 'Kıyıya dayandınız: gazı bırakın, S ya da ↓ ile geri verin.';
      } else {
        const aci = Math.atan2(-h.y - z, h.x - x) - yon;
        metin.className = '';
        metin.innerHTML = '<span id="oyunOk">➤</span> <b></b> İskelesi · ' + uzakYaz(uzak) + ' · hız ' + Math.abs(hiz).toFixed(0) + (uzak < 4.6 ? ' · yavaşlayın, yanaşıyor…' : '');
        metin.querySelector('b').textContent = h.ad;
        $('oyunOk').style.transform = 'rotate(' + aci + 'rad)';
      }
      if (kalan <= 0) {
        bitti = true;
        const eski = rekor.oku('kaptan');
        if (puan > eski) rekor.yaz('kaptan', puan);
        tuslar.hidden = true;
        sonEkrani('Vardiya bitti', [sefer + ' sefer, ' + yolcu + ' yolcu, ' + puan + ' puan.', puan > eski ? 'Yeni rekor!' + (eski ? ' Önceki: ' + eski + '.' : '') : 'En iyi sonucunuz: ' + eski + ' puan.'], kaptan);
      }
    });

    aktif = () => {
      kaldir();
      sil([vapur, iz, isaret].concat(kopukler.map((k) => k.m)));
      kopukler.forEach((k) => k.m.material.dispose());
      cember.material.dispose();
      kamerayiBirak(x, z);
    };
  }

  // ---------- Tramvay vatmanı ----------
  // Hatlar belediyenin açık verisindeki tramvay duraklarından, gerçek sıralarıyla kurulur. Ray parçaları
  // açık veride kesik kesik olduğu için yol durak noktalarından geçer; iki durak arasına düşen ray
  // noktaları da eklenir ki tramvay virajlarda gerçek hattı izlesin.
  const HATLAR = [
    { ad: 'Konak Tramvayı', tur: 'tramvay', renk: '#1f8f9a', duraklar: ['Halkapınar', 'Üniversite', 'Havagazı', 'Alsancak Stadyumu', 'Alsancak Gar', 'Atatürk Kapalı Spor Salonu', 'Hocazade Camii', 'Kültürpark', 'Gazi Bulvarı', 'Konak İskele', 'Karataş', 'Karantina', 'Köprü', 'Sadıkbey', 'Göztepe', 'Güzelyalı', 'Ahmet Adnan Saygun S.M.', 'Üçkuyular', 'Fahrettin Altay'] },
    { ad: 'Karşıyaka Tramvayı', tur: 'tramvay', renk: '#c9703f', duraklar: ['Alaybey', 'Karşıyaka İskele', 'Nikah Sarayı', 'Yunuslar', 'Bostanlı İskele', 'Çarşı', 'Vilayet Evi', 'Selçuk Yaşar', 'Atakent', 'Bilim Müzesi', 'Mustafa Kemal Spor Salonu', 'Mavişehir', 'Çevreyolu', 'Ataşehir'] },
    { ad: 'İZBAN Kuzey', tur: 'tren', renk: '#1d4f86', duraklar: ['Egekent 2', 'Ulukent', 'Egekent', 'Atasanayi', 'Çiğli', 'Mavişehir', 'Şemikler', 'Demirköprü', 'Nergiz', 'Karşıyaka', 'Alaybey', 'Naldöken', 'Turan', 'Bayraklı', 'Salhane', 'Halkapınar', 'Hilal'] },
    { ad: 'İZBAN Güney', tur: 'tren', renk: '#1d4f86', duraklar: ['Halkapınar', 'Hilal', 'Kemer', 'Şirinyer', 'Koşu', 'İnkılap', 'Semt Garajı', 'Esbaş', 'Gaziemir', 'Sarnıç', 'Adnan Menderes Havalimanı', 'Cumaovası'] }
  ];
  const TASIT_ADI = { metro: 'Metro', tren: 'İZBAN', tramvay: 'Tramvay' };
  const DURAK_ADI = { 'Ahmet Adnan Saygun S.M.': 'Ahmed Adnan Saygun Sanat Merkezi' };
  function hatKur(hat, tersine) {
    const C = IZ.COG;
    const sade = (ad) => ad.replace(/ \([^)]*\)| Sağ Peron| Sol Peron/g, '');
    const ist = (C.istasyonlar || []).filter((i) => i[0] === hat.tur);
    const duraklar = hat.duraklar.map((ad) => {
      const i = ist.find((o) => sade(o[1]) === ad);
      if (!i) return null;
      // Aktarma: başka türden bir istasyon çok yakınsa ya da aynı adı taşıyıp yakındaysa
      const aktarma = [...new Set((C.istasyonlar || []).filter((o) => {
        if (o[0] === hat.tur) return false;
        const u = Math.hypot(o[2] - i[2], o[3] - i[3]), a = sade(o[1]);
        return u < 4.6 || (u < 12 && (a.startsWith(ad) || ad.startsWith(a)));
      }).map((o) => TASIT_ADI[o[0]]))];
      return { ad: DURAK_ADI[ad] || ad, x: i[2], y: i[3], aktarma };
    }).filter(Boolean);
    if (tersine) duraklar.reverse();
    const ray = (C.yollar[hat.tur] || []).flat();
    let noktalar = [];
    duraklar.forEach((d, k) => {
      noktalar.push([d.x, d.y]);
      const e = duraklar[k + 1];
      if (!e) return;
      const dx = e.x - d.x, dy = e.y - d.y, L2 = dx * dx + dy * dy, L = Math.sqrt(L2);
      ray.map((p) => {
        const t = ((p[0] - d.x) * dx + (p[1] - d.y) * dy) / L2;
        return { p, t, yan: Math.abs((p[0] - d.x) * dy - (p[1] - d.y) * dx) / L };
      }).filter((o) => o.t > 0.08 && o.t < 0.92 && o.yan < Math.min(4, Math.max(1.5, L * 0.22)))
        .sort((a, b) => a.t - b.t)
        .forEach((o) => noktalar.push(o.p));
    });
    // Hattın kesintisiz güzergâhı biliniyorsa (js/hatlar.js) iki uç durak arasındaki bölümü aynen kullanılır
    const guz = (C.guzergah || []).filter((g) => g.tur === hat.tur).map((g) => {
      const enYakin = (d) => g.z.reduce((s, p, i) => { const u = Math.hypot(p[0] - d.x, p[1] - d.y); return u < s[0] ? [u, i] : s; }, [Infinity, 0]);
      const uc = [enYakin(duraklar[0]), enYakin(duraklar[duraklar.length - 1])];
      return { z: g.z, a: uc[0][1], b: uc[1][1], u: Math.max(uc[0][0], uc[1][0]) };
    }).sort((p, q) => p.u - q.u)[0];
    if (guz && guz.u < 6 && guz.a !== guz.b) {
      const p = guz.z.slice(Math.min(guz.a, guz.b), Math.max(guz.a, guz.b) + 1);
      if (guz.a > guz.b) p.reverse();
      noktalar = [[duraklar[0].x, duraklar[0].y], ...p, [duraklar[duraklar.length - 1].x, duraklar[duraklar.length - 1].y]];
    }
    // Birbirine çok yakın noktaları (iki yönün rayları) tek noktada topla, yol zikzak yapmasın
    const temiz = [];
    noktalar.forEach((p) => {
      const son = temiz[temiz.length - 1];
      if (son && Math.hypot(p[0] - son[0], p[1] - son[1]) < 1.4) { son[0] = (son[0] + p[0]) / 2; son[1] = (son[1] + p[1]) / 2; } else temiz.push(p.slice());
    });
    // Durak noktaları ortalamayla kaymış olabilir: yoldaki en yakın örnekle eşlenir
    const egri = new THREE.CatmullRomCurve3(temiz.map((p) => new THREE.Vector3(p[0], 0, -p[1])), false, 'centripetal');
    const toplam = egri.getLength();
    const N = Math.max(20, Math.ceil(toplam * 3));
    const ornek = egri.getSpacedPoints(N);
    const adim = toplam / N;
    duraklar.forEach((d) => {
      let en = 0, enU = Infinity;
      ornek.forEach((p, i) => { const u = Math.hypot(p.x - d.x, p.z + d.y); if (u < enU) { enU = u; en = i; } });
      d.s = en * adim;
    });
    // Sıra bozulmasın: her durak bir öncekinden ileride olmalı
    for (let k = 1; k < duraklar.length; k++) duraklar[k].s = Math.max(duraklar[k].s, duraklar[k - 1].s + 1.5);
    function yer(s) {
      const f = Math.min(N, Math.max(0, s / adim)), i = Math.min(N - 1, Math.floor(f)), t = f - i;
      const a = ornek[i], b = ornek[i + 1];
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yon: Math.atan2(b.z - a.z, b.x - a.x) };
    }
    return { ad: hat.ad, tur: hat.tur, renk: hat.renk, duraklar, toplam, ornek, adim, yer };
  }

  function vatman() {
    hazirla('oyun');
    kutu.innerHTML = '<div class="oyunUst"><b>Tramvay ve İZBAN</b><span></span><button id="oyunCik" aria-label="Kapat">×</button></div>' +
      '<p>Hangi hatta çalışacaksınız? Duraklar gerçek sırasıyla; her durakta platformda durun, kırmızıda bekleyin. Aktarma duraklarında yolcu çoktur.</p>' +
      HATLAR.map((h, i) => '<button class="oyunSecenek" data-hat="' + i + '"><b></b><small></small></button>').join('');
    kutu.querySelectorAll('[data-hat]').forEach((b) => {
      const h = HATLAR[+b.dataset.hat];
      b.querySelector('b').textContent = h.ad;
      b.querySelector('small').textContent = h.duraklar[0] + ' – ' + h.duraklar[h.duraklar.length - 1] + ' · ' + h.duraklar.length + ' durak (yön rastgele)';
      b.addEventListener('click', () => vatmanSur(+b.dataset.hat));
    });
    $('oyunCik').addEventListener('click', bitir);
    const tus = (e) => { if (e.key === 'Escape') bitir(); };
    window.addEventListener('keydown', tus);
    aktif = () => window.removeEventListener('keydown', tus);
    kutu.querySelector('[data-hat]').focus({ preventScroll: true });
  }

  function vatmanSur(hatNo) {
    hazirla('ucus');
    S.kameraSerbest = true;
    S.controls.enabled = false;
    const sahne = S.scene, kamera = S.camera;
    const H = hatKur(HATLAR[hatNo], Math.random() < 0.5);
    const D = H.duraklar;
    const TREN = H.tur === 'tren';
    const VMAX = TREN ? 14 : 9; // birim/sn; göstergede ×6 km/sa
    const PAY = TREN ? 2 : 1.5; // durma bölgesinin yarı boyu
    const eklenen = [];
    const ekle = (n) => { sahne.add(n); eklenen.push(n); return n; };

    // Ray yatağı (çimli tramvay yolu ya da balast) ve iki ray: hat boyunca şerit geometrisi
    function serit(ofs, gen, yuk, mat) {
      const p = H.ornek, konum = [], normal = [], idx = [];
      p.forEach((a, i) => {
        const b = p[Math.min(p.length - 1, i + 1)], o = p[Math.max(0, i - 1)];
        let dx = b.x - o.x, dz = b.z - o.z;
        const L = Math.hypot(dx, dz) || 1;
        dx /= L; dz /= L;
        const nx = -dz, nz = dx;
        konum.push(a.x + nx * (ofs - gen / 2), yuk, a.z + nz * (ofs - gen / 2), a.x + nx * (ofs + gen / 2), yuk, a.z + nz * (ofs + gen / 2));
        normal.push(0, 1, 0, 0, 1, 0);
        if (i) { const j = i * 2; idx.push(j - 2, j - 1, j, j - 1, j + 1, j); }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      return ekle(m);
    }
    const RAY = TREN ? 0.25 : 0.19, RAY_Y = 0.155; // rayın hat eksenine uzaklığı ve üst kotu
    serit(0, TREN ? 1.25 : 1.05, 0.115, TREN ? IZ.mat('#948b7d', { doku: 'moloz' }) : IZ.mat('#6d8350', { doku: 'cim' }));
    for (const o of [-RAY, RAY]) { serit(o, 0.11, 0.135, IZ.mat('#6f6a62', { doku: 'beton' })); serit(o, 0.045, RAY_Y, IZ.mat('#c3c9cd', { doku: 'metal', puruz: 0.35, metal: 0.5 })); }

    // Duraklar: peron, sarı çizgi, saçak, bank, camlı arkalık, tabela ve bekleyen yolcular
    const YOLCU_RENK = ['#8c3b32', '#4a6a86', '#c9b27c', '#5c6f5a', '#3f454d', '#d9d6cc'];
    D.forEach((d, k) => {
      const y = H.yer(d.s), g = new THREE.Group(), boy = TREN ? 7 : 3.4, z0 = TREN ? 0.4 : 0.34, celik = '#5f666d', sac = TREN ? 2.6 : 1.7;
      g.add(IZ.koy(IZ.pahli(boy, 0.24, 0.9, 0.02, '#cdc7b9', { doku: 'beton' }), 0, 0.02, z0 + 0.45));
      g.add(IZ.koy(IZ.kutu(boy - 0.1, 0.022, 0.07, '#d9ab36', { doku: 'duz' }), 0, 0.26, z0 + 0.12));
      for (const x of TREN ? [-1.6, 1.6] : [0]) {
        for (const s of [-1, 1]) g.add(IZ.koy(IZ.silindir(0.03, 0.035, 1.05, 9, celik, { doku: 'metal' }), x + s * sac * 0.42, 0.26, z0 + 0.74));
        const cati = IZ.pahli(sac, 0.06, 0.78, 0.025, H.renk, { doku: 'metal', puruz: 0.5 });
        cati.rotation.x = 0.07;
        g.add(IZ.koy(cati, x, 1.3, z0 + 0.52));
        g.add(IZ.koy(IZ.kutu(sac * 0.8, 0.62, 0.025, '#a9bcc4', { doku: 'cam', isik: '#ffe2a8', guc: 0.35, puruz: 0.15 }), x, 0.46, z0 + 0.8));
        g.add(IZ.koy(IZ.pahli(sac * 0.55, 0.045, 0.18, 0.012, '#9a7148', { doku: 'ahsap' }), x, 0.42, z0 + 0.66));
        for (const s of [-1, 1]) g.add(IZ.koy(IZ.kutu(0.04, 0.16, 0.14, celik, { doku: 'metal' }), x + s * sac * 0.2, 0.26, z0 + 0.66));
      }
      const tx = boy / 2 - 0.25;
      g.add(IZ.koy(IZ.silindir(0.025, 0.03, 1.5, 9, celik, { doku: 'metal' }), tx, 0.26, z0 + 0.7));
      g.add(IZ.koy(IZ.pahli(0.42, 0.3, 0.05, 0.015, H.renk, { doku: 'duz', isik: H.renk, guc: 0.7 }), tx, 1.5, z0 + 0.7));
      for (let i = 0; i < 2 + (d.aktarma.length ? 2 : 0); i++) IZ.parca.kisi(g, -boy / 2 + 0.35 + ((i * 1.37 + k * 0.53) % 1) * (boy - 0.9), 0.26, z0 + 0.32 + (i % 2) * 0.16, YOLCU_RENK[(i + k * 2) % YOLCU_RENK.length]);
      IZ.birlestir(g);
      g.position.set(y.x, 0, y.z);
      g.rotation.y = -y.yon;
      ekle(g);
    });
    // Sonraki durak işareti: durma bölgesini gösteren parlayan şerit ve ışık sütunu
    const isaret = new THREE.Group();
    const bolge = new THREE.Mesh(new THREE.PlaneGeometry(PAY * 2, 1.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.45, depthWrite: false }));
    bolge.position.y = 0.185;
    const sutun = isinSutunu(0.32, 50, 0.45);
    sutun.position.z = 1.2;
    isaret.add(bolge, sutun);
    ekle(isaret);

    // Trafik ışıkları: uzun aralıkların yarısında birer kavşak; lambalar gelen araca bakar
    const isiklar = [];
    for (let k = 0; k < D.length - 1; k++) {
      const L = D[k + 1].s - D[k].s;
      if (L < 12 || Math.random() > 0.5) continue;
      const s = D[k].s + L * (0.45 + Math.random() * 0.15);
      const y = H.yer(s), g = new THREE.Group(), KOYU = '#2a2e33', M = { doku: 'metal', puruz: 0.5 };
      g.add(IZ.koy(IZ.silindir(0.045, 0.06, 2.5, 10, '#4b5157', M), 0, 0.05, -0.85), IZ.koy(IZ.silindir(0.1, 0.12, 0.1, 10, '#8b8f90', { doku: 'beton' }), 0, 0.02, -0.85));
      g.add(IZ.koy(IZ.pahli(0.16, 0.86, 0.32, 0.03, KOYU, M), 0, 1.76, -0.85), IZ.koy(IZ.kutu(0.02, 0.98, 0.44, '#16191c', { doku: 'duz' }), -0.01, 1.7, -0.85));
      for (let i = 0; i < 3; i++) g.add(IZ.koy(IZ.pahli(0.12, 0.025, 0.24, 0.008, KOYU, M), -0.13, 2.55 - i * 0.26, -0.85)); // siperlik
      g.add(IZ.koy(IZ.kutu(0.14, 0.012, 1.1, '#eeece4', { doku: 'duz' }), 0, 0.165, 0));
      IZ.birlestir(g);
      const lamba = ['#e5332a', '#f0a429', '#3bb54a'].map((renk, i) => {
        const m = new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.3, emissive: new THREE.Color(renk), emissiveIntensity: 0 });
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 18).rotateZ(Math.PI / 2), m);
        l.position.set(-0.09, 2.44 - i * 0.26, -0.85);
        g.add(l);
        return m;
      });
      g.position.set(y.x, 0, y.z);
      g.rotation.y = -y.yon;
      ekle(g);
      const isik = { s, lamba, durum: 'yesil', sure: 0, tetik: false, ihlal: false };
      isiklarRenk(isik);
      isiklar.push(isik);
    }
    function isiklarRenk(i) {
      i.lamba[0].emissiveIntensity = i.durum === 'kirmizi' ? 3 : 0;
      i.lamba[1].emissiveIntensity = i.durum === 'sari' ? 2.6 : 0;
      i.lamba[2].emissiveIntensity = i.durum === 'yesil' ? 2.4 : 0;
    }

    // Haritadaki araçların aynısı, oyunda biraz daha iri; vagonlar hattın kıvrımını ayrı ayrı izler
    const OLCEK = TREN ? 1.15 : 1.25, YARI_BOY = TREN ? 4.9 : 2.55;
    const katar = (TREN ? IZ.tasit.tren({ vagon: 4 }) : IZ.tasit.tramvay({ renk: H.renk })).userData, moduller = katar.moduller;
    const BOY_OLCEK = (YARI_BOY * 2) / (katar.aralik * moduller.length), MODUL_ARA = katar.aralik * BOY_OLCEK;
    moduller.forEach((m) => { m.scale.set(BOY_OLCEK, OLCEK, OLCEK); ekle(m); });

    kutu.innerHTML = '<div class="oyunUst"><b id="oyunBaslik"></b><span id="oyunPuan"></span><button id="oyunCik" aria-label="Oyundan çık">×</button></div>' +
      '<p id="oyunMetin"></p><p id="oyunIpucu">' + (DOKUNMA ? 'Sağ düğme: hızlan · Sol düğme: fren' : 'Hızlan: W ya da ↑ · Fren: S ya da ↓') + ' · Turuncu bölgede durun, kapılar kendiliğinden açılır</p>';
    $('oyunBaslik').textContent = H.ad;
    const ISIK = TREN ? 'sinyal' : 'ışık';
    $('oyunCik').addEventListener('click', bitir);
    const metin = $('oyunMetin');

    const { basili, kaldir } = denetim(['yukari', 'asagi'], '<div><button data-t="asagi" aria-label="Fren">▼</button></div><div><button data-t="yukari" aria-label="Hızlan">▲</button></div>');

    let s = D[0].s, kalkis = s, hiz = 0, sonraki = 1, kapi = 2.2, bekleme = 0, sure = 0, araSure = 0, puan = 0, yolcu = 0, mesaj = 0;
    let isabetli = 0, kacan = 0, ihlal = 0, bitti = false;
    yolcu = 10 + Math.floor(Math.random() * 30);
    function yaz(yazi, sinif, sn) { metin.className = sinif || ''; metin.textContent = yazi; mesaj = sn || 2.8; }
    // İlk seferde malzemeler yeniden derlenir ve ekran birkaç saniye durur: önce yazı görünsün, sefer sonra başlasın
    let hazirlik = seyrelt.hazir ? 1 : 6;
    if (hazirlik > 1) yaz('Hat hazırlanıyor, birkaç saniye sürebilir…');
    function isaretKoy() {
      if (sonraki >= D.length) { isaret.visible = false; return; }
      const y = H.yer(D[sonraki].s);
      isaret.position.set(y.x, 0, y.z);
      isaret.rotation.y = -y.yon;
    }
    isaretKoy();
    function son() {
      bitti = true;
      const eski = rekor.oku('vatman');
      if (puan > eski) rekor.yaz('vatman', puan);
      tuslar.hidden = true;
      sonEkrani('Sefer tamam: ' + D[D.length - 1].ad, [
        H.ad + ', ' + D.length + ' durak, ' + sureYaz(sure) + '.',
        isabetli + ' durakta durdunuz, ' + kacan + ' durağı kaçırdınız' + (ihlal ? ', ' + ihlal + ' kez kırmızıda geçtiniz' : '') + '.',
        puan + ' puan. ' + (puan > eski ? 'Yeni rekor!' + (eski ? ' Önceki: ' + eski + '.' : '') : 'En iyi sonucunuz: ' + eski + ' puan.')
      ], vatman);
    }
    const bak = new THREE.Vector3(), kamHedef = new THREE.Vector3();
    // Kameranın yeri; hattın başında arkada ray olmadığından ilk doğrultu geriye uzatılır
    const DIK = kamera.aspect < 0.8, GERI = TREN ? 13 : 9, boyu = TREN ? 15 : 12;
    function kamYeri() {
      const y = H.yer(Math.max(0, s - GERI)), k = Math.max(0, GERI - s);
      return kamHedef.set(y.x - Math.cos(y.yon) * k, boyu, y.z - Math.sin(y.yon) * k);
    }
    kamera.position.copy(kamYeri());

    S.kareler.push((dt) => {
      if (bitti) return;
      if (hazirlik) {
        dt = 0;
        if (hazirlik === 4) { hazirlik = 3.5; seyrelt.kur().then(() => { hazirlik = 3; }); }
        if (hazirlik === 3.5) return; // derleme sürüyor
        hazirlik--;
        if (!hazirlik) yaz(D[0].ad + ': kapılar açık, ' + yolcu + ' yolcu bindi.', 'dogru');
      }
      sure += dt;
      araSure += dt;
      // Sürüş: kapılar açıkken araç kıpırdamaz
      if (kapi > 0) {
        kapi -= dt;
        hiz = 0;
        if (kapi <= 0) { araSure = 0; kalkis = s; if (sonraki >= D.length) { son(); return; } }
      } else {
        hiz += ((basili.yukari ? (TREN ? 3.6 : 3.2) : 0) - (basili.asagi ? 7.5 : 0) - 0.25) * dt;
        hiz = Math.min(VMAX, Math.max(0, hiz));
      }
      s = Math.min(H.toplam, s + hiz * dt);
      if (s >= H.toplam) hiz = 0; // hat sonu: tampon

      // Trafik ışıkları: tramvay yaklaşınca sarıya, sonra bir süre kırmızıya döner
      let onIsik = null;
      isiklar.forEach((i) => {
        const fark = i.s - s;
        if (!i.tetik && kapi <= 0 && hiz > 0.5 && fark < (TREN ? 24 : 17) && fark > 6) { i.tetik = true; i.durum = 'sari'; i.sure = 1.1; isiklarRenk(i); }
        if (i.durum !== 'yesil') {
          i.sure -= dt;
          if (i.sure <= 0) { i.durum = i.durum === 'sari' ? 'kirmizi' : 'yesil'; i.sure = 3 + Math.random() * 3; isiklarRenk(i); }
        }
        // Ön burun çizgiyi kırmızıda geçerse ceza
        const burun = s + YARI_BOY;
        if (!i.ihlal && i.durum === 'kirmizi' && burun > i.s && burun - hiz * dt <= i.s) {
          i.ihlal = true; ihlal++; puan = Math.max(0, puan - 40); yaz('Kırmızı ' + (TREN ? 'sinyalde' : 'ışıkta') + ' geçtiniz (−40 puan).', 'yanlis');
        }
        if (fark > -2.5 && fark < 22 && i.durum !== 'yesil' && !onIsik) onIsik = i;
      });

      // Durak: turuncu bölgede (±1,5 birim) durunca kapılar açılır
      if (kapi <= 0 && sonraki < D.length) {
        const d = D[sonraki], fark = s - d.s;
        if (Math.abs(fark) <= PAY && hiz < 0.3 && s - kalkis > 1) { // yerinden kıpırdamadan puan yok
          bekleme += dt;
          if (bekleme > 0.5) {
            const hedefSure = (d.s - D[sonraki - 1].s) / (TREN ? 9 : 6) + 3;
            const akt = d.aktarma.length ? 20 : 0;
            const k = 60 + akt + Math.round(40 * (1 - Math.abs(fark) / PAY)) + Math.max(-30, Math.min(40, Math.round((hedefSure - araSure) * 4)));
            const carpan = (TREN ? 2.5 : 1) * (d.aktarma.length ? 2.5 : 1);
            const inen = Math.min(yolcu, Math.floor(Math.random() * 25 * carpan)), binen = Math.floor((5 + Math.random() * 25) * carpan);
            yolcu += binen - inen;
            puan += k;
            isabetli++;
            yaz(d.ad + (d.aktarma.length ? ' (aktarma: ' + d.aktarma.join(', ') + ')' : '') + ': ' + inen + ' indi, ' + binen + ' bindi (+' + k + ' puan).', 'dogru', 3.4);
            hiz = 0;
            kapi = 2;
            bekleme = 0;
            sonraki++;
            isaretKoy();
          }
        } else bekleme = 0;
        if (fark > PAY && kapi <= 0) {
          kacan++;
          puan = Math.max(0, puan - 30);
          yaz(d.ad + ' durağını kaçırdınız (−30 puan). Yolcular bekliyordu.', 'yanlis', 3);
          sonraki++;
          isaretKoy();
          if (sonraki >= D.length) { son(); return; }
        }
      }
      if (s >= H.toplam && hiz === 0 && kapi <= 0 && sonraki >= D.length) { son(); return; }

      // Modüller hattın eğrisine göre ayrı ayrı döner
      moduller.forEach((m, i) => {
        const o = s + ((moduller.length - 1) / 2 - i) * MODUL_ARA, a = H.yer(o - MODUL_ARA * 0.3), b = H.yer(o + MODUL_ARA * 0.3);
        m.position.set((a.x + b.x) / 2, RAY_Y, (a.z + b.z) / 2);
        m.rotation.y = Math.atan2(a.z - b.z, b.x - a.x);
      });
      bolge.material.opacity = 0.35 + Math.sin(sure * 5) * 0.12;

      // Arkadan, epey yukarıdan izleyen kamera: hattın kenarındaki yapılar görüşü kapatmasın
      const b = H.yer(s + (DIK ? 0.5 : TREN ? 6 : 4)); // dik ekranda araç düğmelerin üstünde kalsın
      kamera.position.lerp(kamYeri(), 1 - Math.exp(-dt * 3));
      bak.set(b.x, 0.8, b.z);
      kamera.lookAt(bak);
      kamera.updateMatrixWorld();
      { const y = H.yer(s); seyrelt.ac(y.x, TREN ? 1.25 : 1.1, y.z, TREN ? 6 : 4, TREN ? -5 : -2.6); } // aracın tavanından yüksek her şey saydamlaşır
      sutun.visible = sonraki < D.length && D[sonraki].s - s > 6; // durağa girerken ışık aracı örtmesin
      S.controls.target.copy(bak);

      $('oyunPuan').textContent = puan + ' puan · ' + Math.round(hiz * 6) + ' km/sa · ' + sureYaz(sure);
      if (mesaj > 0) { mesaj -= dt; return; }
      if (sonraki >= D.length) return;
      const d = D[sonraki], kalan = d.s - s;
      let yazi = 'Sonraki durak: ' + d.ad + (d.aktarma.length ? ' ⇄ ' + d.aktarma.join(', ') : '') + ' (' + (sonraki + 1) + '/' + D.length + ') · ' + uzakYaz(Math.max(0, kalan));
      let sinif = '';
      if (onIsik && onIsik.durum === 'kirmizi' && onIsik.s - s > 0) { yazi = 'Kırmızı ' + ISIK + '! Çizginin önünde durun. ' + yazi; sinif = 'yanlis'; }
      else if (onIsik && onIsik.durum === 'sari') yazi = 'Sarı ' + ISIK + ', yavaşlayın. ' + yazi;
      else if (kalan < PAY && kalan > -PAY) yazi = hiz < 0.3 ? 'Kapılar açılıyor…' : 'Durun! ' + yazi;
      else if (hiz > 0.3 && kalan < hiz * hiz / 15 + 2) yazi = 'Fren yapın! ' + yazi;
      metin.className = sinif;
      metin.textContent = yazi;
    });

    aktif = () => {
      kaldir();
      seyrelt.kapat();
      sil(eklenen);
      bolge.material.dispose();
      const y = H.yer(s);
      kamerayiBirak(y.x, y.z);
    };
  }

  $('oyunDugme').addEventListener('click', menu);
  // ortak: kendi dosyasındaki oyunların (js/taksi.js) kullandığı parçalar
  IZ.oyun = {
    menu, neresi: neresiSec, marti, kaptan, vatman, bitir,
    ortak: { denetim, seyrelt, fotoEkle, sil, parcaciklar, simitGeometrisi, hazirla, bitir, rekor, sonEkrani, kamerayiBirak, kutu, tuslar, temizleyici: (f) => { aktif = f; } }
  };
})();
