# İzmir 3B Şehir Haritası

İzmir'in otuz ilçesinden 274 yeri; simge yapıları, müzeleri, otelleri, lezzet duraklarını, alışveriş ve eğlence yerlerini gösteren, tarayıcıda çalışan ayrıntılı 3B harita.
Kurulum ve derleme gerektirmez; `index.html` dosyasını açmak yeterlidir.

## Özellikler

- Gerçek kıyı çizgisi, ilçe sınırları, yollar, raylı sistem hatları, istasyonlar ve vapur iskeleleri. Merkez büyütülmüştür; yönler ve komşuluklar gerçektir, uzaklıklar ölçekli değildir.
- İlgi alanına göre katalog: Tarih ve mimari, Müze ve sanat, Yeme-içme, Alışveriş, Eğlence ve spor, Doğa ve sahil, Çocuklarla; her birinde en az 20 yer. Ayrıca kentin tanınmış 10 oteli.
- Bilgi kartında genişletilmiş açıklama, resmi web sitesi, yol tarifi ve en yakın metro, İZBAN, tramvay ve vapur durakları.
- Gündüz, gün batımı ve gece modları; gerçek zamanlı gölgeler, dalgalı deniz, gece yanan pencereler.
- Görüntü kalitesi: otomatik, yüksek, orta, düşük. Otomatik ayar yavaş cihazlarda kaliteyi kendiliğinden düşürür. WebGL 2 gerekir.
- Merkezin çevresinde bütün il: Efes, Bergama, Alaçatı, Çeşme, Foça, Şirince, Birgi ve öteki ilçeler.
- Hareket eden vapurlar, tramvaylar, trenler, otobüsler ve arabalar.
- Beş oyun: süreye karşı taksicilik, "Neresi?" bulmacası, martı uçuşu, vapur kaptanı ve raylı sürüş (Konak ve Karşıyaka tramvayları, İZBAN kuzey ve güney; gerçek durak sırasıyla, aktarma duraklarıyla).
- Ses: fonda İzmir Marşı'nın ezgisi, kameranın bulunduğu yere ve saate göre deniz, martı, kuş ve şehir sesleri, menü tınıları. Üst çubuktaki hoparlörden ayrı ayrı kısılır; ses ilk dokunuştan sonra başlar.
- Sesli rehber: her yerin kartı "Dinle" ile dinlenir (yapay ses). On sekiz yerin ayrıca kısa hikâyesi vardır; "Tur" bu yerleri anlatarak gezer. İlçe, ilgi alanı ya da arama süzgeci açıksa tur yalnızca listede kalan yerleri sırayla gezer.
- Taksi: devirli ve vitesli motor, yaylanan gövde, taksimetre, üç kamera, vardiya ilerledikçe akşam ve gece, birkaç yolculuk süren dört hikâyeli yolcu. Seçilen merkez ilçeden başlar; uzun yolculuklarda süre binişte verilir.
- "İzmir'in Yüreği": sekiz sahnelik sinematik yolculuk. Günlük bilmece, haftanın etkinlikleri.
- Gevrekçi, kumrucu, boyozcu, Homeros, körfezin ışıklı kızı gibi haritaya saklanmış İzmirli öğeler; bayraklar, Atatürk Anıtı ve Atatürk Maskı.
- Keşif defteri: gezilen yerler ve rozetler tarayıcıda saklanır.

## Çalıştırma

`index.html` dosyasına çift tıklayın. Bir sunucu üzerinden açmak isterseniz (Python gerekir) `baslat.bat` dosyasını çalıştırın.

## Kodun düzeni

| Dosya | İçerik |
|---|---|
| `js/sahne.js` | Kurulum, yerler, arayüz ve çizim döngüsü |
| `js/yardimci.js`, `js/parcalar.js` | Geometri ve yordamsal malzeme dokuları; ağaç, insan, araba gibi ortak parçalar |
| `js/yapilar-*.js`, `js/mekanmodelleri.js` | Simge yapılar; katalogdaki yerlerin türe göre modelleri |
| `js/zemin.js`, `js/sehir.js` | Arazi, yollar, raylar; dolgu binalar ve ağaçlar |
| `js/gokyuzu.js`, `js/su.js`, `js/goruntu.js` | Işık ve gökyüzü; deniz; son görüntü işleme ve kalite |
| `js/tasitlar.js`, `js/oyun.js`, `js/defter.js` | Taşıtlar, oyunlar, keşif defteri |
| `js/taksi.js`, `js/taksiyol.js`, `js/taksises.js` | Taksi oyunu, yol ağı ve sesleri |
| `js/hava.js`, `hatira/hava.js` | İzmir'in o anki saati ve havası (Open-Meteo, sunucuda 15 dakika saklanır) |
| `ses/muzik/`, `araclar/muzik.py` | Fon müzikleri ve düzenlemeleri |
| `js/sesler.js`, `js/sesverisi.js`, `js/hikaye.js`, `ses/rehber/` | Müzik, çevre ve menü sesleri; ses kayıtları; yer ve taksi hikâyeleri; sesli anlatımlar |
| `js/yerkutu.js` | Harita açıldıktan sonra kurulan yerlerin kapladığı kutular; `node araclar/yer_kutusu.js` üretir, model ya da yer değişince yeniden çalıştırılır |
| `js/semtler.js`, `js/seyret.js` | Aramada ve hatıra yazarken tanınan semt adları; panelleri çekip kamerayı gezdiren Seyret kipi |
| `js/zaman.js` | Zaman yolculuğu: 1905'in Konak'ı ve Kordon'u ile bugünü yan yana (`#zaman`) |
| `js/simdi.js`, `hatira/simdi.js`, `js/pazarlar.js` | "İzmir'de şu an": vapur, nöbetçi eczane, semt pazarları, barajlar. Canlı bilgiyi sunucu belediyenin açık verisinden alıp saklar; pazar listesini `python araclar/pazarlar.py` yeniler |
| `js/topluluk.js`, `js/hatira.js`, `hatira/` | Üyelik, sohbet, hatıra defteri ve bülten kaydı: sitedeki bölümler ve ayrı çalışan küçük sunucusu (`izmir.cloud/hatira-api`). Yönetim paneli `/hatira-api/yonetim` (yönetici üyenin e-posta koduyla girilir), küfür ve reklam süzgeci `hatira/suzgec.js`; sınama: `node hatira/sinama.js` |
| `js/ingilizce.js`, `js/ingilizce-yerler.js` | İngilizce sürümün sözlükleri; yalnız İngilizce seçilince yüklenir (`?dil=en`). Yeni Türkçe metnin karşılığı buraya eklenir |
| `js/cografya.js`, `js/hatlar.js`, `js/cografya-dis.js` | Üretilen veri: arazi ve konumlar; yollar, raylar, duraklar, iskeleler; dış ilçeler |
| `js/dis.js`, `js/yapilar-ilceler.js` | Merkezin dışındaki arazi ve yerleşimler; dış ilçelerin simge yapıları |
| `js/oteller.js` | Otellerin bilgileri, konumları ve modelleri |
| `js/yeniyerler.js` | Endüstri mirası, İlk Kurşun Anıtı, Çeşme-Urla-Seferihisar yerleri ve hazır rotalar (`IZ.ROTALAR`) |
| `js/gurur.js`, `js/izmirli.js`, `js/yurek.js` | Bayraklar, Atatürk Maskı ve özel günler; İzmirli öğeler; sinematik yolculuk |
| `js/etkinlik.js`, `js/gunluk.js` | Keşfet paneli ve bülten formu; günlük bilmece |
| `js/anit-ag.js`, `js/ataturk-bust.js` | Önceden hesaplanmış ağlar: Atatürk Anıtı ve büst |

`araclar/onizleme.html?id=saat-kulesi,tur:cami` modelleri tek başına gösterir (sunucu açıkken).

## Katkı ve yayın

`main` dalına giren her değişiklik kendiliğinden [izmir.cloud](https://izmir.cloud) adresinde yayımlanır (Coolify, `Dockerfile` ile kurar). Değişikliğinizi ayrı bir dalda yapın ve pull request açın; denetim geçip değişiklik onaylanınca birkaç dakika içinde yayına girer. Göndermeden önce denetlemek için: `node araclar/yayina_hazirla.js`.

## Haritayı yeniden üretmek

Harita verisi (`js/cografya.js`) şu betikle üretilir:

```
python araclar/cografya.py
```

Yollar, raylar, duraklar ve iskeleler (`js/hatlar.js`) ayrı üretilir ve `cografya.js` içindekilerin yerine geçer. Hatlar gerçek ray ağı üzerinden durak sırasıyla yürütülür, sonra yapıların ayak izlerinin (`araclar/ayak-izi.json`) çevresinden dolandırılır:

```
python araclar/hatlar.py
```

Dış ilçeler (`js/cografya-dis.js`, `js/ilceler.js`): `python araclar/cografya_dis.py`. Atatürk Anıtı'nın modeli değişirse `node araclar/anit_pisir.js <puppeteer-core yolu>`. `js/yeniyerler.js`'e yer eklenince `node araclar/oteller_yerlestir.js yeni` (dış ilçelerde kıyı ve ayak izi ölçümü `araclar/ayak-izi-dis.json`'dan okunur). Oteller (`js/oteller.js`): `node araclar/oteller_yerlestir.js` yalnız otelleri boş yerlere oturtur, başka hiçbir şeyi kıpırdatmaz. Yer eklenince `node araclar/noscript_derle.js`. Açılış filmi (`video/acilis-*.mp4`, `js/film.js`) yerelde Ashen Core ile çekildi; son karesi `js/sahne.js`'teki `BAS_KAMERA` bakışıdır, o değişirse film yeniden çekilir. Açılış ve paylaşım görselleri: `araclar/acilis_gorseli.js`, `araclar/paylasim_gorseli.js`. Haftalık bülten: `araclar/BULTEN.md`. Ses kayıtları: `python araclar/ses_derle.py <mp3 klasörü> <ffmpeg>`; sesli anlatım: `python araclar/rehber_sesi.py <hikâyeler.json>` (ElevenLabs anahtarı ister).

Betik, simge yapıların koordinatlarını `araclar/koordinat.json`, katalogdaki yerleri `araclar/mekanlar.json`, yolları `araclar/osm_yollar.json` dosyasından okur.

Kataloğa yer eklemek için yeni yerleri `araclar/mekanlar.json` dosyasına (ya da ayrı bir JSON dizisine) yazın, sonra sırayla çalıştırın:

```
python araclar/mekanlar_derle.py [yeni-yerler.json]
python araclar/cografya.py
```

İlk betik yerleri denetler (koordinat on ilçeden birinde mi, tür ve ilgi alanı biliniyor mu) ve `js/mekanlar.js` dosyasını yazar. Yerlerin 3B modelleri türe göre `js/mekanmodelleri.js` dosyasında üretilir.
İlçe sınırlarını içeren `ilceler.geojson` (10 MB) bu depoda yoktur; yeniden üretim için portaldaki "İzmir Şehir Haritası" veri setinden indirilip proje klasörüne konmalıdır.

## Kaynaklar

- Atatürk büstü: tansusayiner, [Sketchfab](https://sketchfab.com/3d-models/ataturk-bustu-c065f9e7d834429693f69a3d46471af5), CC BY 4.0; hafifletilmiş ve duruşu değiştirilmiştir.
- Müzik: anonim ezgiler (İzmir Marşı, İzmir'in Kavakları, Kordon Zeybeği, Hoş Gelişler Ola, Harmandalı). Düzenlemeler `araclar/muzik.py` ile kuruldu; İzmir Marşı, Kordon Zeybeği ve Hoş Gelişler Ola'nın icrası Google Lyria 4 ile, ötekilerin çalgı sesleri ElevenLabs ile üretildi.
- Notalar: SymbTr Türk makam müziği derlemi; hava bilgisi: Open-Meteo (CC BY 4.0).
- Çevre sesleri ve sesli anlatım yapay zekâ ile (ElevenLabs) üretilmiştir.
- İlçe sınırları, metro, tramvay ve İZBAN hatları ile istasyonları, vapur iskeleleri: [İzmir Büyükşehir Belediyesi Açık Veri Portalı](https://acikveri.bizizmir.com/) (CC BY 4.0). İndirilen dosyalar `araclar/acikveri/` klasöründedir.
- Karayolu verisi © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıcıları (ODbL).
- 3B çizim: [three.js](https://threejs.org/) r160 (MIT), `vendor/` klasöründe.
- Yerlerin koordinatları Wikidata ve OpenStreetMap'ten derlenmiştir. Açıklamalar kurumların kendi siteleri, Vikipedi, belediye ve bakanlık sayfalarından derlenmiştir; işletme bilgileri değişebilir.
