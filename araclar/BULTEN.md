# Haftalık bülten

Üyeler ve gönderim listmonk'ta: https://bulten.oncu.cc (39 numaralı liste, gönderim Amazon SES, `eu-central-1`).
Buradaki betik yalnız **taslak** açar. E-posta göndermez; göndermeye panelde siz karar verirsiniz.

## Her hafta

0. Yeni üyeleri listeye alın: `python araclar/bulten-uyeler.py --aktar` (eksiz çalıştırılırsa yalnız sayıyı gösterir).
1. Bülteni hazırlayın: `araclar/bulten.py` (kullanımı dosyanın başında yazar).
2. Kuru çalıştırın. Bu adım internete bağlanmaz:

   ```
   python araclar/bulten-taslak.py CIKTI --gonderen "İzmir Haritası <bulten@izmir.cloud>"
   ```

   `CIKTI`, birinci adımın yazdığı dosya ya da klasördür. `--onizleme bak.html` eklerseniz gidecek HTML'i dosyaya yazar.
3. Doğruysa aynı komutun sonuna `--olustur` ekleyin. Betik taslağın panel adresini yazar.
4. Panelde önizleyin, kendinize bir deneme gönderin, tarihleri ve ayrılma bağlantısını denetleyin, sonra gönderin.

Aynı hafta için ikinci taslak açılmaz. Yenisi gerekiyorsa önce eskisini panelden silin.
Hafta yanlış anlaşıldıysa `--hafta 2026-W52` ekleyin.

## Bir kez yapılacaklar

**Anahtar.** listmonk'taki `siteler` kullanıcısının anahtarı `LISTMONK_SITELER_API_KEY` adlı Windows kullanıcı ortam
değişkeninden okunur. Kullanıcının kampanya oluşturma ve 39 numaralı listeyi yönetme yetkisi olmalı; fazlası gerekmez.

**Gönderen.** Her seferinde yazmamak için `IZMIR_BULTEN_GONDEREN` ortam değişkenine koyun. Betik gönderensiz
çalışmaz, çünkü listmonk'un genel göndereni başka bir markanın. Yanıtlar için bu posta kutusunun gerçekten olması iyidir.

**Şablon.** listmonk, şablon verilmezse varsayılan şablonunu kullanır; o da başka bir markanın görünümü olabilir.
Panelde *Campaigns → Templates* altında, içinde yalnız `{{ template "content" . }}` yazan bir şablon açın ve
numarasını `IZMIR_BULTEN_SABLON` ortam değişkenine (ya da `--sablon` ile) verin.

**izmir.cloud'un SES kaydı.** 25 Aralık 2026'da `eu-central-1` bölgesinde doğrulandı. DNS kayıtları Hostinger'da:
üç DKIM CNAME'i, `bounce.izmir.cloud` için MX ve TXT, `_dmarc.izmir.cloud`. Bunlar silinirse gönderim durur.

**Kayıt sunucusu.** Sitedeki formu `hatira/` klasöründeki sunucu alır ve onay e-postasını izmir.cloud adıyla yollar.
Coolify'daki `izmir-hatira` uygulamasında `SES_KULLANICI` ve `SES_PAROLA` tanımlı olmalı. listmonk anahtarı oraya
konmaz; onaylanan adresler sitede bekler, aşağıdaki aktarma adımıyla listeye girer.

AWS belgeleri: [alan adı doğrulama](https://docs.aws.amazon.com/ses/latest/dg/creating-identities.html),
[MAIL FROM](https://docs.aws.amazon.com/ses/latest/dg/mail-from.html),
[DMARC](https://docs.aws.amazon.com/ses/latest/dg/send-email-authentication-dmarc.html).

## KVKK ve İYS

E-posta adresi kişisel veridir; bülten, içeriğine göre ticari elektronik ileti de sayılabilir. Aydınlatma metni,
onayın nasıl alınıp saklanacağı ve İleti Yönetim Sistemi'ne kayıt gerekip gerekmediği için ilk gönderimden önce bir
uzmana danışın; [kvkk.gov.tr](https://www.kvkk.gov.tr) ve [iys.org.tr](https://iys.org.tr) kurumların kendi
kaynaklarıdır. Bu not hukuki görüş değildir.

## Sınama

`python araclar/test_bulten_taslak.py`, `python araclar/test_bulten_uyeler.py` ve `node hatira/sinama.js` dışarıya bağlanmaz.
