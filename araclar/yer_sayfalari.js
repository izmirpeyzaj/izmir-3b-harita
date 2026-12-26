// Her yer için haritasız, hafif bir sayfa üretir: yer/<id>/index.html. Paylaşılan bağlantı WhatsApp'ta ve sosyal medyada
// yerin kendi adı, cümlesi ve görseliyle çıksın; dokunan kişi 3B haritayı beklemeden okusun, dinlesin diye.
// Her yerin bir de hatıra sayfası vardır: yer/<id>/hatira/index.html. "Büyüğünüze sorun" bağlantısı buraya gelir; iri yazılı tek soru,
// tek kutu ve tek düğmedir, 3B haritayı açmadan hatıra sunucusuna (hatira/) gönderir. Arama motorlarına kapalıdır, site haritasına girmez.
// Genel hatıra sayfası hatira/index.html aynı formdur, yeri sayfada seçilir: tek bağlantıyla herkese gönderilebilsin diye. Site haritasına girer.
// Bir de "Bugün İzmir'de" sayfası üretir: bugun/index.html. Nöbetçi eczaneler, sıradaki vapurlar ve bugün kurulan pazarlar 3B harita açılmadan okunur;
// canlı bilgi haritadaki "Bugün" sekmesiyle aynı yerden gelir (hatira/simdi.js, /hatira-api/simdi), pazarlar js/pazarlar.js dosyasından.
// "İzmir'de bu hafta" sayfası da buradadır: bu-hafta/index.html. Önümüzdeki yedi günün etkinliklerini belediyenin açık verisinden, gün gün gösterir;
// devam eden sergiler, çocuk süzgeci ve takvime ekleme haritadaki Keşfet bölümünde kalır (js/etkinlik.js).
// Sayfalar depoda tutulmaz: yayın sırasında araclar/yayina_hazirla.js bu dosyayı çağırır, çıktıyı siteye ekler.
//   node araclar/yer_sayfalari.js <klasör>   sayfaları ve site haritasını o klasöre yazar (yerelde bakmak için)
// Görseller gorsel/yer/<id>.jpg (araclar/yer_gorselleri.js üretir), sesler ses/rehber/<id>.mp3. Yer eklenince ikisi de üretilmelidir;
// görseli olmayan yerin sayfası genel paylaşım görseliyle çıkar.
'use strict';
const fs = require('fs'), vm = require('vm'), yol = require('path');
const SITE = 'https://izmir.cloud', SITE_ADI = 'İzmir 3B Şehir Haritası';

function veriOku(kok) {
  const s = { console };
  s.window = s;
  vm.createContext(s);
  for (const d of ['mekanlar', 'veri', 'ilceler', 'cografya', 'cografya-dis', 'oteller', 'yeniyerler', 'hikaye']) vm.runInContext(fs.readFileSync(yol.join(kok, 'js', d + '.js'), 'utf8'), s, { filename: d + '.js' });
  return s.IZ;
}

const kac = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// İlk cümle: noktadan önce en az üç harf arar; "II." ve "19." gibi kısaltmalarda bölmez (araclar/noscript_derle.js ile aynı kural)
const ilkCumle = (s) => (/^.*?[^\d\s]{3,}[.!?](?=\s|$)/.exec(s) || [s])[0];
const kirp = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,;:]$/, '') + '…');
// Önizleme cümlesi: hikâyesi varsa oradan, yoksa açıklamadan. İlk cümle kısaysa ikincisi de eklenir.
function ozet(metin) {
  const ilk = ilkCumle(metin), kalan = metin.slice(ilk.length).trim(), ikinci = kalan ? ilkCumle(kalan) : '';
  return kirp(ilk.length < 70 && ikinci && ilk.length + ikinci.length < 190 ? ilk + ' ' + ikinci : ilk, 200);
}
const uzaklik = (a, b) => { const x = (a[1] - b[1]) * Math.cos(a[0] * Math.PI / 180), y = a[0] - b[0]; return Math.sqrt(x * x + y * y) * 111; };
const metre = (m) => '~' + (m < 1000 ? Math.round(m / 50) * 50 + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km');
const TASIT = { metro: 'Metro', tren: 'İZBAN', tramvay: 'Tramvay', vapur: 'Vapur' };
const DUZELTME = 'info@izmirpeyzaj.com.tr'; // "Yanlış mı var?" e-postasının gittiği adres: aydınlatma metnindeki iletişim adresi (js/sahne.js ile aynı)
// Semt adı ilçeyi zaten söylüyorsa ("Konak Meydanı") ilçe yinelenmez; harita kartındaki kuralla aynı
const nerede = (v) => [v.semt, (v.semt || '').includes(v.ilce) ? '' : v.ilce].filter(Boolean).join(', ');
const GEZILIR = ['tarihi', 'antik', 'dini', 'anit', 'kultur', 'doga', 'modern'];

const STIL = `:root{--zemin:#f8f3e8;--zemin2:#ede5d3;--yazi:#14263f;--soluk:#555f6c;--kenar:rgba(20,38,63,.18);--kiremit:#a8412a;--govde:"Segoe UI Variable Text","Segoe UI",system-ui,-apple-system,Roboto,"Noto Sans",sans-serif;--baslik:"Palatino Linotype",Palatino,"Iowan Old Style","Book Antiqua","Noto Serif",Georgia,serif}
@media (prefers-color-scheme:dark){:root{--zemin:#101e34;--zemin2:#1b2c47;--yazi:#f1e9d8;--soluk:#b0b8c4;--kenar:rgba(241,233,216,.2);--kiremit:#ee8a66}}
*{box-sizing:border-box}
[hidden]{display:none!important}
body{margin:0;color:var(--yazi);background:var(--zemin);font:17px/1.62 var(--govde);-webkit-text-size-adjust:100%}
a{color:var(--kiremit);text-underline-offset:3px}
.ust{background:#14263f}
.ust a{display:flex;align-items:baseline;gap:10px;max-width:760px;margin:0 auto;padding:12px 20px;color:#f8f3e8;text-decoration:none;font:700 23px/1.2 var(--baslik)}
.ust span{font:400 13px/1.2 var(--govde);opacity:.82}
main{max-width:760px;margin:0 auto;padding:0 20px 44px}
figure{margin:0 -20px}
figure img{display:block;width:100%;height:auto;aspect-ratio:1200/630;background:#14263f}
.tur{margin:18px 0 0;font-size:14.5px;color:var(--soluk)}
h1{margin:2px 0 0;font:700 34px/1.15 var(--baslik);text-wrap:balance}
h2{margin:32px 0 0;font:700 22px/1.25 var(--baslik);text-wrap:balance}
h3{margin:18px 0 0;font:600 16px/1.3 var(--govde)}
p{margin:10px 0 0;text-wrap:pretty}
.eylem{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.dugme{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 18px;font:600 16px/1.2 var(--govde);color:var(--yazi);background:none;border:1px solid var(--kenar);border-radius:6px;text-decoration:none;cursor:pointer}
.dugme:hover{background:var(--zemin2)}
.eylem .dugme{flex:1 1 auto}
.dugme.ana{flex:1 1 100%;color:#fff;background:#a8412a;border-color:transparent}
.dugme.ana:hover{background:#933722}
.dinle{margin-top:18px;padding:12px 14px 14px;background:var(--zemin2);border-radius:6px}
.dinle b{display:block;font-size:14.5px}
audio{display:block;width:100%;margin-top:8px}
.bilgi{margin-top:22px;padding:2px 16px 14px;background:var(--zemin2);border-radius:6px}
.bilgi h2{margin-top:12px;font-size:18px;color:var(--kiremit)}
.kaynak{margin-top:10px;font-size:13.5px;color:var(--soluk)}
small{font-size:14px;color:var(--soluk)}
.bilgi small{display:block;margin-top:6px}
.durak{margin:8px 0 0;padding:0;list-style:none}
.durak li{display:flex;gap:8px;align-items:baseline;padding:5px 0;border-bottom:1px solid var(--kenar)}
.durak b{flex:none;min-width:74px;font-size:14px}
.durak small{margin-left:auto;white-space:nowrap}
.bag{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:14px}
.hatira{margin-top:34px;padding:4px 18px 18px;border:1px solid var(--kenar);border-radius:6px}
.hatira h2{margin-top:14px}
.yerler{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:0 18px;margin:8px 0 0;padding:0;list-style:none}
.yerler li{padding:7px 0;border-bottom:1px solid var(--kenar)}
.yerler a{font-weight:600;text-decoration:none}
.yerler a:hover{text-decoration:underline}
.yerler small{display:block}
footer{max-width:760px;margin:0 auto;padding:18px 20px 40px;border-top:1px solid var(--kenar);font-size:14.5px;color:var(--soluk)}
footer p{margin:0 0 6px}
:focus-visible{outline:3px solid var(--kiremit);outline-offset:2px}
@media (min-width:800px){figure{margin:20px 0 0}figure img{border-radius:6px}h1{font-size:40px}.dugme.ana{flex:0 1 auto}}
.sor main{max-width:640px}
.sor figure img{max-height:230px;object-fit:cover}
.sor h1{margin-top:6px;font-size:30px}
.sor main p{font-size:19px}
.sor .tur{font-size:16px}
.sor textarea{display:block;width:100%;min-height:180px;margin-top:16px;padding:14px;font:20px/1.5 var(--govde);color:var(--yazi);background:var(--zemin);border:2px solid var(--yazi);border-radius:8px;resize:vertical}
.sor #sayac{display:block;margin-top:4px;text-align:right}
.sor .riza{display:flex;gap:12px;align-items:flex-start;margin-top:14px;font-size:17px;line-height:1.45;cursor:pointer}
.sor .riza input{flex:none;width:26px;height:26px;margin:1px 0 0;accent-color:#a8412a}
.sor #hata{margin-top:12px;font-weight:600;color:var(--kiremit)}
.sor #hata:empty{display:none}
.sor form .dugme.ana,.sor .tamam .dugme{flex:1 1 100%;width:100%;min-height:60px;margin-top:16px;font-size:21px;text-align:center}
.sor .kaynak{font-size:15px}
.sor .tamam{margin-top:22px;padding:6px 18px 20px;background:var(--zemin2);border-radius:8px}
.sor .tamam h2{margin-top:14px}
.sor .ek{display:grid;grid-template-columns:1fr 1fr;gap:10px 14px;margin-top:14px}
.sor .yerSec{margin-top:14px}
.sor .ek label,.sor .yerSec label{display:block;margin-bottom:6px;font-size:17px;font-weight:600}
.sor .ek select,.sor .yerSec select{width:100%;min-height:52px;padding:0 10px;font:18px/1.2 var(--govde);color:var(--yazi);background:var(--zemin);border:2px solid var(--yazi);border-radius:8px}
.sor .yerSec small{display:block;margin-top:6px}
@media(max-width:440px){.sor .ek{grid-template-columns:1fr}}
.tuzak{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}
.sec{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-top:16px}
.sec label{font-weight:600}
.sec select{flex:1 1 180px;min-height:48px;padding:0 12px;font:600 17px/1.2 var(--govde);color:var(--yazi);background:var(--zemin);border:1px solid var(--kenar);border-radius:6px}
.liste{margin:10px 0 0;padding:0;list-style:none}
.liste li{padding:12px 0;border-bottom:1px solid var(--kenar)}
.liste b,.liste small{display:block}
.liste .is{display:flex;flex-wrap:wrap;gap:4px 22px;margin-top:4px}
.liste .is a{display:inline-flex;align-items:center;min-height:44px;font-weight:600}
.bugun .durak li{padding:9px 0}
.bugun .durak b{min-width:96px;font-size:16px}
.bugun .durak span{font-variant-numeric:tabular-nums}
h2 small{margin-left:8px;font:400 15px/1.3 var(--govde)}
.etkinlik li{display:flex;gap:14px}
.etkinlik .saat{flex:none;width:50px;font-variant-numeric:tabular-nums}
.etkinlik div{min-width:0}
#durum{color:var(--soluk)}
#durum:empty{display:none}
@media (min-width:800px){.sor h1{font-size:36px}}`;

const BETIK = `(function(){var k=document.getElementById('kopya'),a=location.origin+location.pathname;
if(k&&navigator.clipboard&&navigator.clipboard.writeText){k.hidden=false;k.addEventListener('click',function(){var e=k.textContent;navigator.clipboard.writeText(a).then(function(){k.textContent='Kopyalandı';setTimeout(function(){k.textContent=e},2000)},function(){})})}
var s=document.querySelector('audio');if(s)s.addEventListener('play',function(){if(window.umami&&umami.track)umami.track('yer-dinle')},{once:true})})();`;

// Hatıra sayfası: js/hatira.js ile aynı istek (POST /gonder) ve aynı kayıt (izmir-hatiralarim), üyelik çerezi gönderilmez; hatıra hep adsız gider
// Yer, yer sayfasından gelindiyse formun data-yer özniteliğindedir; genel sayfada (hatira/) #yer seçiminden okunur. Yıllar ve kimden seçimi isteğe bağlıdır
const BETIK_HATIRA = `(function(){var $=function(a){return document.getElementById(a)},f=$('hatiraForm'),m=$('metin'),o=$('onay'),h=$('hata'),s=$('sayac'),t=$('tamam'),ys=$('yer'),d=f.querySelector('button'),ev=location.hostname;
var adres=ev==='izmir.cloud'||ev==='localhost'||ev==='127.0.0.1'?'/hatira-api':'',YOK='Deftere şu an ulaşılamıyor. Biraz sonra yeniden deneyin.';
if(!adres){f.hidden=true;$('kapali').hidden=false;return}
m.addEventListener('input',function(){s.textContent=m.value.length+'/500'});
f.addEventListener('submit',function(e){e.preventDefault();
var yer=ys?ys.value:f.getAttribute('data-yer'),yil=$('yil').value,kimden=$('kimden').value,kisa=m.value.trim().length<10,yanlis=kisa?m:!yer?ys:!o.checked?o:null;
h.textContent=yanlis===m?'Biraz daha anlatır mısınız? En az 10 harf olmalı.':yanlis===o?'Göndermek için onay kutusunu işaretleyin.':yanlis?'Hatıranın geçtiği yeri seçin.':'';
if(yanlis){yanlis.focus();return}
d.disabled=true;
fetch(adres+'/gonder',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({yer:yer,metin:m.value,adsiz:false,onay:true,tuzak:f.website.value,yil:yil,kimden:kimden})})
.then(function(y){return y.json().then(function(n){if(!y.ok)throw {ileti:n.hata||YOK};return n})})
.then(function(n){try{var l=JSON.parse(localStorage.getItem('izmir-hatiralarim')||'[]');if(!Array.isArray(l))l=[];if(n.id){l.push({id:n.id,silme:n.silme,yer:yer,metin:m.value,zaman:Date.now(),yil:yil,kimden:kimden});localStorage.setItem('izmir-hatiralarim',JSON.stringify(l.slice(-50)))}}catch(x){}
if(n.bekliyor){t.querySelector('h2').textContent=n.neden;t.querySelector('p').textContent='Hatıranız yöneticiye gitti; olduğu gibi ya da bazı kelimeleri yıldızlanarak yayımlanabilir.'}
if(ys)t.querySelector('a').href='/yer/'+yer+'/';
f.hidden=true;t.hidden=false;t.focus();if(window.umami&&umami.track)umami.track(ys?'hatira-genel':'hatira-hafif')})
.catch(function(x){h.textContent=x&&x.ileti||YOK;d.disabled=false})})})();`;
// Hatıra formunun isteğe bağlı iki seçimi; değerler hatira/sunucu.js içindeki YILLAR ve KIMDEN ile aynıdır
const EK_SECIM = `<div class="ek">
<div><label for="yil">Hangi yıllardı?</label><select id="yil"><option value="">İsterseniz seçin</option><option value="1950">1950'ler ve öncesi</option><option value="1960">1960'lar</option><option value="1970">1970'ler</option><option value="1980">1980'ler</option><option value="1990">1990'lar</option><option value="2000">2000'ler</option><option value="2010">2010'lar</option><option value="2020">2020'ler</option></select></div>
<div><label for="kimden">Kim anlatıyor?</label><select id="kimden"><option value="">İsterseniz seçin</option><option value="kendi">Kendi hatıram</option><option value="ebeveyn">Annemden, babamdan dinledim</option><option value="buyuk">Dedemden, ninemden dinledim</option><option value="tanidik">Bir tanıdığımdan dinledim</option></select></div>
</div>`;

// "Bugün İzmir'de" sayfası: js/simdi.js ile aynı veri, aynı hesap (Türkiye saati, kalan ilk üç sefer), aynı kayıtlı ilçe ve iskele (izmir-ilcem, izmir-iskelem)
const BETIK_BUGUN = `(function(){
var $=function(a){return document.getElementById(a)},ev=location.hostname,adres=ev==='izmir.cloud'||ev==='localhost'||ev==='127.0.0.1'?'/hatira-api':'';
var SAYFA='${SITE}/bugun/',SATIR=String.fromCharCode(10);
var yerel=function(){return new Date(Date.now()+10800000)},gunu=function(){return yerel().getUTCDay()||7};
var tarih=function(t){return new Intl.DateTimeFormat('tr',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(t.slice(0,10)+'T12:00:00Z'))};
var oku=function(a){try{return localStorage.getItem(a)}catch(e){return null}},yaz=function(a,d){try{localStorage.setItem(a,d)}catch(e){}};
var el=function(t,s,y){var e=document.createElement(t);if(s)e.className=s;if(y)e.textContent=y;return e};
var bag=function(y,h){var a=el('a','',y);a.href=h;if(h.indexOf('http')===0){a.target='_blank';a.rel='noopener noreferrer'}return a};
var yol=function(k){return bag('Yol tarifi','https://www.google.com/maps/dir/?api=1&destination='+k[0]+','+k[1])};
var tel=function(t){return t.replace(/^0?([0-9]{3})([0-9]{3})([0-9]{2})([0-9]{2})$/,'0$1 $2 $3 $4')};
var sirala=function(l){return l.filter(function(x,i){return x&&l.indexOf(x)===i}).sort(function(a,b){return a.localeCompare(b,'tr')})};
var doldur=function(s,l,ilk){s.textContent='';l.forEach(function(d){var o=el('option','',d);o.value=d;s.appendChild(o)});s.value=l.indexOf(ilk)>=0?ilk:l.indexOf('Konak')>=0?'Konak':l[0]};
var P=(window.IZ&&IZ.PAZARLAR)||[],v=null,ilce=$('ilce'),iskele=$('iskele'),durum=$('durum'),ilcesi=function(x){return x.ilce||'Diğer'};
$('gun').textContent=new Intl.DateTimeFormat('tr',{day:'numeric',month:'long',weekday:'long',timeZone:'Europe/Istanbul'}).format(new Date());
function eczaneCiz(){
var kutu=$('eczaneListe'),g=$('eczaneGonder'),l=v.eczane.liste.filter(function(x){return ilcesi(x)===ilce.value});
kutu.textContent='';
l.forEach(function(x){var li=el('li'),is=el('span','is');
li.appendChild(el('b','',x.ad));li.appendChild(el('small','',(x.bolge||'')+(x.not?' · '+x.not:'')));li.appendChild(el('span','',x.adres||''));
if(x.tel)is.appendChild(bag(tel(x.tel),'tel:+90'+x.tel.replace(/^0/,'')));
if(x.k)is.appendChild(yol(x.k));
li.appendChild(is);kutu.appendChild(li)});
if(!l.length)kutu.appendChild(el('li','','Bu ilçe için nöbetçi eczane kaydı görünmüyor.'));
g.hidden=!l.length;
g.href='https://wa.me/?text='+encodeURIComponent([ilce.value==='Diğer'?'Nöbetçi eczaneler':ilce.value+' nöbetçi eczaneleri',tarih(v.eczane.bas)+" saat 08.00'de başlayan nöbet."].concat(l.map(function(x){return '• '+x.ad+(x.bolge?', '+x.bolge:'')+(x.adres?': '+x.adres:'')+(x.tel?' Tel: '+tel(x.tel):'')}),['Gitmeden önce telefonla sorun.',SAYFA]).join(SATIR))}
function pazarCiz(){
var kutu=$('pazarListe'),g=String(gunu()),l=P.filter(function(x){return x[1]===ilce.value&&x[3].indexOf(g)>=0});
kutu.textContent='';
l.forEach(function(x){var li=el('li'),is=el('span','is');li.appendChild(el('b','',x[0]));is.appendChild(yol([x[4],x[5]]));li.appendChild(is);kutu.appendChild(li)});
if(!l.length)kutu.appendChild(el('li','','Bu ilçede bugün için kayıtlı pazar yok.'))}
function vapurCiz(){
var kutu=$('vapurListe'),s=yerel().toISOString().slice(11,16),sira=[],sefer={};
kutu.textContent='';
((v.vapur.gun===yerel().toISOString().slice(0,10)&&v.vapur.iskele[iskele.value])||[]).forEach(function(k){k[1].forEach(function(n){if(!sefer[n]){sefer[n]=[];sira.push(n)}if(k[0]>=s&&sefer[n].length<3)sefer[n].push(k)})});
var kalan=sira.filter(function(n){return sefer[n].length}).sort(function(a,b){return sefer[a][0][0].localeCompare(sefer[b][0][0])});
kalan.forEach(function(n){var li=el('li');li.appendChild(el('b','',n));li.appendChild(el('span','',sefer[n].map(function(k){return k[0]}).join(', ')));if(sefer[n][0][2])li.appendChild(el('small','','arabalı'));kutu.appendChild(li)});
if(!kalan.length)kutu.appendChild(el('li','',sira.length?'Bu iskeleden bugünkü seferler bitti.':'Bu iskeleden bugün sefer yok.'))}
function ilceler(){doldur(ilce,sirala((v&&v.eczane?v.eczane.liste.map(ilcesi):[]).concat(P.map(function(x){return x[1]}))),ilce.value||oku('izmir-ilcem'))}
function ciz(){if(v&&v.eczane)eczaneCiz();pazarCiz()}
ilce.addEventListener('change',function(){yaz('izmir-ilcem',ilce.value);ciz()});
iskele.addEventListener('change',function(){yaz('izmir-iskelem',iskele.value);vapurCiz()});
ilceler();ciz();
if(!adres){durum.textContent='';return}
fetch(adres+'/simdi',{credentials:'omit'}).then(function(y){if(!y.ok)throw 0;return y.json()}).then(function(c){
v=c;durum.textContent='';
if(v.eczane&&v.eczane.liste){var n=$('eczaneNot');n.textContent=tarih(v.eczane.bas)+" saat 08.00'de başlayan nöbet. Gitmeden önce telefonla sorun. Acil durumda ";n.appendChild(bag('112','tel:112'));n.appendChild(document.createTextNode('.'));$('eczane').hidden=false}else v.eczane=null;
ilceler();ciz();
if(v.vapur&&v.vapur.iskele){var l=Object.keys(v.vapur.iskele).filter(function(x){return v.vapur.iskele[x].length});if(l.length){doldur(iskele,l,oku('izmir-iskelem'));$('vapur').hidden=false;vapurCiz();setInterval(vapurCiz,60000)}}
}).catch(function(){v=null;durum.textContent='Güncel bilgi şu an alınamadı. Biraz sonra yeniden bakın.'})})();`;

// "İzmir'de bu hafta" sayfası: js/etkinlik.js ile aynı kaynak ve aynı seçim (bugünden başlayarak yedi gün, başlangıç saatine göre); kayıttan yalnız ad, saat, yer ve tür alınır.
// Harita son yarım saatte listeyi aldıysa (izmir-etkinlik) o kayıt okunur, yeniden istenmez; bu sayfa o kayda yazmaz.
const BETIK_HAFTA = `(function(){
var $=function(a){return document.getElementById(a)},VERI='https://acikveriwapi.izmir.bel.tr/KulturSanat/EtkinlikleriGetir',KS='https://kultursanat.izmir.bel.tr/',SAYFA='${SITE}/bu-hafta/';
var GUN=86400000,DILIM=10800000,SATIR=String.fromCharCode(10),B=String.fromCharCode(9,32,160);
var BOSLUK=new RegExp('['+B+SATIR+String.fromCharCode(13)+']+','g'),YER=new RegExp('^['+B+']*yer['+B+']*:['+B+']*(.+)$','im');
var bicim=function(o){o.timeZone='Europe/Istanbul';var f=new Intl.DateTimeFormat('tr-TR',o);return function(t){return f.format(t)}};
var gunAy=bicim({day:'numeric',month:'long'}),haftaGunu=bicim({weekday:'long'}),saatYaz=bicim({hour:'2-digit',minute:'2-digit'});
var gunBasi=function(t){return Math.floor((t+DILIM)/GUN)*GUN-DILIM};
var zaman=function(s){return /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}/.test(s||'')?Date.parse(s.slice(0,16)+':00+03:00'):NaN};
var duz=function(s,n){s=String(s==null?'':s).replace(BOSLUK,' ').trim();return s.length>n?s.slice(0,n-1)+'…':s};
var el=function(t,s,y){var e=document.createElement(t);if(s)e.className=s;if(y)e.textContent=y;return e};
var bag=function(y,h){var a=el('a','',y);a.href=h;a.target='_blank';a.rel='noopener noreferrer';return a};
var durum=$('durum'),kutu=$('hafta'),E=window.YER_ESLE,TAKMA=E?E.takma.map(function(x){return [new RegExp(x[0]),x[1]]}):[];
var duzYazi=function(h){return new DOMParser().parseFromString(String(h||'').slice(0,20000).split('</p>').join(' </p>').split('<br').join(' <br'),'text/html').body.textContent};
function yerBul(m){m=E.sade(m);for(var i=0;i<TAKMA.length;i++)if(TAKMA[i][0].test(m))return TAKMA[i][1];for(i=0;i<E.adlar.length;i++)if(m.indexOf(E.adlar[i][0])>=0)return E.adlar[i][1];return ''}
function ayikla(d){
if(!Array.isArray(d))throw 0;
return d.slice(0,300).map(function(h){
if(!h||typeof h!=='object')return null;
var bas=zaman(h.sonrakiSeansBaslangic),ad=duz(h.ad,160);
if(!ad||!isFinite(bas))return null;
var bit=zaman(h.sonrakiSeansBitis),kisa=String(h.kisaAciklama||'').slice(0,2000),y=YER.exec(kisa),nerede=y?duz(y[1],110):'';
if(!nerede&&E)nerede=yerBul(ad+' '+kisa+' '+duz(duzYazi(h.aciklama),1e6).slice(0,1500));
return {id:/^[A-Za-z0-9_-]{1,60}$/.test(h.id||'')?h.id:'',ad:ad,bas:bas,bit:isFinite(bit)&&bit>=bas?bit:bas+7200000,nerede:nerede,tur:Array.isArray(h.kategoriler)&&h.kategoriler[0]?duz(h.kategoriler[0].ad,30):''}
}).filter(Boolean)}
function yaz(liste){
var simdi=Date.now(),bugun=gunBasi(simdi),hafta=bugun+7*GUN,aralik=gunAy(bugun)+' - '+gunAy(hafta-1);
var gunluk=liste.filter(function(e){return e.bit>=simdi&&e.bas>=bugun&&e.bas<hafta}).sort(function(a,b){return a.bas-b.bas});
$('aralik').textContent=aralik;
if(!gunluk.length){durum.textContent='Belediyenin açık verisinde '+aralik+' arasında başlayan etkinlik görünmüyor. ';durum.appendChild(bag('Belediyenin kültür sanat sitesine bakın',KS));return}
durum.textContent=aralik+' arasında başlayan '+gunluk.length+' etkinlik var.';
var g0=null,ul=null,satir=["İzmir'de bu hafta ("+aralik+')'],COK=10;
gunluk.forEach(function(e,i){
var g=gunBasi(e.bas),fark=Math.round((g-bugun)/GUN);
if(g!==g0){g0=g;var h=el('h2','',fark===0?'Bugün':fark===1?'Yarın':haftaGunu(g));h.appendChild(el('small','',gunAy(g)+(fark<2?' '+haftaGunu(g):'')));kutu.appendChild(h);ul=el('ul','liste etkinlik');kutu.appendChild(ul);
if(i<COK)satir.push('',(fark===0?'Bugün, ':fark===1?'Yarın, ':'')+gunAy(g)+' '+haftaGunu(g))}
if(i<COK)satir.push('• '+saatYaz(e.bas)+' '+e.ad+(e.nerede?', '+e.nerede:''));
var li=el('li'),ic=el('div'),is=el('span','is');
li.appendChild(el('b','saat',saatYaz(e.bas)));
ic.appendChild(el('b','',e.ad));ic.appendChild(el('small','',[e.nerede||'Yeri Ayrıntı sayfasında yazar',e.tur].filter(Boolean).join(' · ')));
is.appendChild(bag('Ayrıntı',e.id?KS+'event/etkinlik/'+e.id:KS));ic.appendChild(is);li.appendChild(ic);ul.appendChild(li)});
if(gunluk.length>COK)satir.push('','ve '+(gunluk.length-COK)+' etkinlik daha');
satir.push('',SAYFA);
$('haftaGonder').href='https://wa.me/?text='+encodeURIComponent(satir.join(SATIR));$('gonderKutu').hidden=false;$('kaynak').hidden=false}
try{var k=JSON.parse(localStorage.getItem('izmir-etkinlik'));if(k&&Array.isArray(k.liste)&&Date.now()-k.zaman<1800000){yaz(k.liste);return}}catch(e){}
var kes=window.AbortController?new AbortController():null,sure=setTimeout(function(){if(kes)kes.abort()},9000);
fetch(VERI,{signal:kes?kes.signal:undefined,credentials:'omit',referrerPolicy:'no-referrer'}).then(function(y){if(!y.ok)throw 0;return y.json()}).then(function(d){clearTimeout(sure);yaz(ayikla(d))}).catch(function(){
clearTimeout(sure);kutu.textContent='';
durum.textContent=(navigator.onLine===false?'İnternet bağlantısı yok; güncel etkinlikler alınamadı.':'Belediyenin etkinlik servisi şu an yanıt vermiyor.')+' ';durum.appendChild(bag('Belediyenin sitesinde bakın',KS))})})();`;

function uret(kok) {
  const IZ = veriOku(kok), Y = IZ.YERLER, COG = IZ.COG || {}, gercek = COG.gercek || {}, ulasim = COG.ulasim || {};
  const ana = fs.readFileSync(yol.join(kok, 'index.html'), 'utf8');
  const simge = (/<link rel="icon" href="[^"]+">/.exec(ana) || [''])[0], olcum = (/<script defer src="https:\/\/analiz\.oncu\.cc\/script\.js"[^>]*><\/script>/.exec(ana) || [''])[0];
  const varMi = (a) => fs.existsSync(yol.join(kok, a));
  const ilceSayi = IZ.ILCELER.filter((i) => Y.some((v) => v.ilce === i)).length;
  const bas = (o) => `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${kac(o.baslik)} · ${SITE_ADI}</title>
<meta name="description" content="${kac(o.tanim)}">
<link rel="canonical" href="${o.adres}">${o.dizinsiz ? '\n<meta name="robots" content="noindex, follow">' : ''}
<meta property="og:title" content="${kac(o.baslik)}">
<meta property="og:description" content="${kac(o.tanim)}">
<meta property="og:type" content="${o.tur || 'website'}">
<meta property="og:url" content="${o.adres}">
<meta property="og:locale" content="tr_TR">
<meta property="og:site_name" content="${SITE_ADI}">
<meta property="og:image" content="${o.gorsel}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${kac(o.gorselYazi)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${kac(o.baslik)}">
<meta name="twitter:description" content="${kac(o.tanim)}">
<meta name="twitter:image" content="${o.gorsel}">
<meta name="theme-color" content="#14263f">
${simge}
<style>${STIL}</style>${o.yapisal ? '\n<script type="application/ld+json">' + JSON.stringify(o.yapisal).replace(/</g, '\\u003c') + '</script>' : ''}
${olcum}
</head>
<body${o.sinif ? ' class="' + o.sinif + '"' : ''}>
<header class="ust"><a href="/">İzmir <span>3B Şehir Haritası</span></a></header>
`;
  const son = `<footer>
<p>İzmir'in üç boyutlu haritasında ${ilceSayi} ilçeden ${Y.length} yer var. <a href="/">Haritayı açın</a> ya da <a href="/yer/">bütün yerlere</a> bakın.</p>
<p>Bugün İzmir'de: <a href="/bugun/">nöbetçi eczaneler, vapur saatleri ve semt pazarları</a> · <a href="/bu-hafta/">Bu haftanın etkinlikleri</a></p>
<p>İzmir'de bir hatıranız mı var? <a href="/hatira/">Hatıra defterine yazın</a></p>
<p>Hazırlayan: <a href="https://oncu.cc" rel="noopener">oncu.cc</a> · <a href="/gizlilik.html">Aydınlatma metni</a></p>
</footer>
`;
  // Hatıra formlarının ortak sonu: robot tuzağı, açık rıza, hata satırı, düğme ve kısa bilgi
  const FORM_SONU = `<input class="tuzak" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<label class="riza"><input type="checkbox" id="onay"><span>Hatıramın bu sitede herkese açık yayımlanmasına ve aydınlatma metninde yazan sunucuda saklanmasına açık rıza veriyorum.</span></label>
<p id="hata" role="alert"></p>
<button class="dugme ana" type="submit">Gönder</button>
<p class="kaynak">Hatıranız "İsimsiz bir İzmirli" olarak görünür; üye olmanız gerekmez. Soyadı, e-posta, web adresi, telefon ve başkalarının özel bilgilerini yazmayın. 18 yaşından küçükseniz bir büyüğünüz göndersin. <a href="/gizlilik.html">Aydınlatma metni</a></p>`;

  const cikti = {};
  for (const v of Y) {
    const adres = SITE + '/yer/' + v.id + '/', hikaye = (IZ.HIKAYE || {})[v.id], bilgi = (IZ.BILGI || {})[v.id];
    const gorselVar = varMi('gorsel/yer/' + v.id + '.jpg'), sesVar = varMi('ses/rehber/' + v.id + '.mp3');
    const tanim = ozet(hikaye || v.aciklama), baslik = v.ad + ' · ' + v.ilce + ', İzmir', g = gercek[v.id], duraklar = ulasim[v.id] || [];
    const ustYazi = [(IZ.KATEGORILER[v.kategori] || {}).ad, nerede(v), v.yil].filter(Boolean).join(' · ');
    const mesaj = v.ad + ', ' + v.ilce + '. ' + tanim + ' ' + adres;
    const soruBasligi = v.ad + ' deyince aklınıza ne geliyor?', hatiraAdresi = adres + 'hatira/';
    const soru = soruBasligi + ' Bir hatıranızı yazar mısınız? ' + hatiraAdresi;
    const sadeAd = v.ad.replace(/\s*\([^)]*\)/g, ''), sorgu = [sadeAd, v.semt, v.ilce, 'İzmir'].filter(Boolean).join(', ');
    const yakin = (g ? Y.filter((x) => x !== v && gercek[x.id]).map((x) => [uzaklik(g, gercek[x.id]), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : Y.filter((x) => x !== v && x.ilce === v.ilce)).slice(0, 8);
    const baglar = [];
    if (g) baglar.push(`<a href="https://www.google.com/maps/dir/?api=1&amp;destination=${g[0]},${g[1]}" target="_blank" rel="noopener noreferrer" data-umami-event="yer-yol">Yol tarifi</a>`);
    baglar.push(`<a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(sorgu)}" target="_blank" rel="noopener noreferrer">Google Maps</a>`);
    if (v.web) baglar.push(`<a href="${kac(v.web)}" target="_blank" rel="noopener noreferrer">${kac(v.webAd || (v.webTur === 'vikipedi' ? 'Vikipedi' : /instagram\.com/.test(v.web) ? 'Instagram' : 'Web sitesi'))}</a>`);
    const yapisal = { '@context': 'https://schema.org', '@type': GEZILIR.includes(v.kategori) ? 'TouristAttraction' : 'Place', name: v.ad, description: tanim, url: adres,
      image: SITE + (gorselVar ? '/gorsel/yer/' + v.id + '.jpg' : '/gorsel/paylasim.jpg'), address: { '@type': 'PostalAddress', addressLocality: v.ilce, addressRegion: 'İzmir', addressCountry: 'TR' } };
    if (g) yapisal.geo = { '@type': 'GeoCoordinates', latitude: g[0], longitude: g[1] };

    cikti['yer/' + v.id + '/index.html'] = bas({ baslik, tanim, adres, tur: 'article', yapisal, gorsel: yapisal.image, gorselYazi: gorselVar ? v.ad + ', İzmir\'in üç boyutlu haritasından bir görünüm' : 'İzmir\'in üç boyutlu haritasından bir görünüm' }) + `<main>
${gorselVar ? `<figure><img src="/gorsel/yer/${v.id}.jpg" width="1200" height="630" alt="${kac(v.ad)}, İzmir'in üç boyutlu haritasından bir görünüm"></figure>\n` : ''}<p class="tur">${kac(ustYazi)}</p>
<h1>${kac(v.ad)}</h1>
<div class="eylem">
<a class="dugme ana" href="/#${v.id}" data-umami-event="yer-harita">Üç boyutlu haritada gör</a>
<a class="dugme" href="https://wa.me/?text=${encodeURIComponent(mesaj)}" target="_blank" rel="noopener noreferrer" data-umami-event="yer-whatsapp">WhatsApp'tan gönder</a>
<button class="dugme" id="kopya" type="button" hidden data-umami-event="yer-kopya">Bağlantıyı kopyala</button>
</div>
${sesVar ? `<div class="dinle"><b>Dinle</b><audio controls preload="none" src="/ses/rehber/${v.id}.mp3"></audio></div>\n` : ''}${hikaye ? `<h2>Hikâyesi</h2>\n<p>${kac(hikaye)}</p>\n<h2>Yer hakkında</h2>\n` : ''}<p>${kac(v.aciklama)}</p>
<p class="kaynak">Bilgiler resmi sitelerden ve Vikipedi'den derlendi. Yanlış mı var? <a href="mailto:${DUZELTME}?subject=${encodeURIComponent('İzmir haritası: ' + sadeAd + ' için düzeltme')}&amp;body=${encodeURIComponent('Yer: ' + sadeAd + ' (' + adres + ')\n\nYanlış olan bilgi:\n\nDoğrusu:\n')}" data-umami-event="yanlis-bildir">Bildirin</a></p>
${bilgi ? `<div class="bilgi"><h2>Biliyor muydunuz?</h2><p>${kac(bilgi[0])}</p><small>Kaynak: ${kac(bilgi[1])}</small></div>\n` : ''}<h2>Nasıl gidilir</h2>
${v.ulasim ? `<p>${kac(v.ulasim)}</p>\n` : ''}${duraklar.length ? `<h3>En yakın duraklar</h3>\n<ul class="durak">${duraklar.map(([t, ad, m]) => `<li><b>${TASIT[t] || ''}</b><span>${kac(ad)}</span><small>${metre(m)}</small></li>`).join('')}</ul>\n` : ''}<p class="bag">${baglar.join('')}</p>
<section class="hatira">
<h2>Burada bir hatıranız var mı?</h2>
<p>Kısa da olsa yazın. Okunup onaylandıktan sonra haritada bu yerin kartında görünür. Hatıra sizde yoksa bir büyüğünüze sorun.</p>
<div class="eylem">
<a class="dugme" href="/yer/${v.id}/hatira/" data-umami-event="yer-hatira">Bir hatıra bırak</a>
<a class="dugme" href="https://wa.me/?text=${encodeURIComponent(soru)}" target="_blank" rel="noopener noreferrer" data-umami-event="yer-sor">Büyüğünüze sorun</a>
</div>
</section>
${yakin.length ? `<h2>Yakınındaki yerler</h2>\n<ul class="yerler">${yakin.map((x) => `<li><a href="/yer/${x.id}/">${kac(x.ad)}</a><small>${kac(nerede(x))}</small></li>`).join('')}</ul>\n` : ''}</main>
${son}<script>${BETIK}</script>
</body>
</html>
`;

    // Hatıra sayfası: iri yazılı tek soru, tek kutu, tek düğme
    const gorselYazi = gorselVar ? v.ad + ', İzmir\'in üç boyutlu haritasından bir görünüm' : 'İzmir\'in üç boyutlu haritasından bir görünüm';
    cikti['yer/' + v.id + '/hatira/index.html'] = bas({ baslik: soruBasligi, tanim: 'Bir hatıranızı yazar mısınız? Kısa da olsa olur, üyelik gerekmez.', adres: hatiraAdresi, gorsel: yapisal.image, gorselYazi, dizinsiz: true, sinif: 'sor' }) + `<main>
${gorselVar ? `<figure><img src="/gorsel/yer/${v.id}.jpg" width="1200" height="630" alt="${kac(gorselYazi)}"></figure>\n` : ''}<p class="tur">İzmir Hatıra Defteri · ${kac(nerede(v))}</p>
<h1 id="soru">${kac(soruBasligi)}</h1>
<form id="hatiraForm" data-yer="${v.id}" novalidate>
<p>Kısa da olsa yazın. Okunup onaylandıktan sonra haritada bu yerin kartında görünür.</p>
<textarea id="metin" maxlength="500" rows="6" placeholder="İlk kez…" aria-labelledby="soru" aria-describedby="hata"></textarea>
<small id="sayac">0/500</small>
${EK_SECIM}
${FORM_SONU}
<p class="kaynak">Adınızla bırakmak isterseniz <a href="/#hatira=${v.id}">haritadaki hatıra defterinden</a> yazın.</p>
</form>
<div class="tamam" id="tamam" tabindex="-1" hidden>
<h2>Hatıranız deftere düştü.</h2>
<p>Okunduktan sonra haritada bu yerin kartında görünecek. Teşekkürler!</p>
<a class="dugme" href="/yer/${v.id}/">Bu yerin sayfasını aç</a>
</div>
<p id="kapali" hidden>Hatıra defteri bu kopyada kapalı. <a href="${hatiraAdresi}">izmir.cloud adresinden</a> yazabilirsiniz.</p>
</main>
${son}<script>${BETIK_HATIRA}</script>
</body>
</html>
`;
  }

  // Hatıra defterine yazma sayfası: hatira/index.html. Tek bağlantıyla herkese gönderilir; yer sayfada, ilçeleri alfabe sırasıyla dizilmiş listeden seçilir
  const yerSecenek = IZ.ILCELER.slice().sort((a, b) => a.localeCompare(b, 'tr')).map((ilce) => {
    const l = Y.filter((v) => v.ilce === ilce).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
    return l.length ? `<optgroup label="${kac(ilce)}">${l.map((v) => `<option value="${v.id}">${kac(v.ad)}</option>`).join('')}</optgroup>` : '';
  }).join('');
  cikti['hatira/index.html'] = bas({ baslik: 'İzmir\'de bir hatıranız var mı?', tanim: 'İlk vapur, ilk buluşma, dedenizin gevrekçisi. İzmir\'de bir yere küçük bir anı bırakın; kısa da olsa olur, üyelik gerekmez.', adres: SITE + '/hatira/', gorsel: SITE + '/gorsel/paylasim.jpg', gorselYazi: 'İzmir\'in üç boyutlu haritasından bir görünüm: Saat Kulesi ve Konak Meydanı', sinif: 'sor' }) + `<main>
<p class="tur">İzmir Hatıra Defteri</p>
<h1 id="soru">İzmir'de bir hatıranız var mı?</h1>
<form id="hatiraForm" novalidate>
<p>İlk vapur, ilk buluşma, dedenizin gevrekçisi. Kısa da olsa yazın; okunup onaylandıktan sonra haritada o yerin kartında görünür.</p>
<textarea id="metin" maxlength="500" rows="6" placeholder="İlk kez…" aria-labelledby="soru" aria-describedby="hata"></textarea>
<small id="sayac">0/500</small>
<div class="yerSec"><label for="yer">Nerede?</label><select id="yer" aria-describedby="hata"><option value="">Yer seçin</option>${yerSecenek}</select><small>Aradığınız yer listede yoksa en yakınını seçin, yerin adını yazınıza ekleyin.</small></div>
${EK_SECIM}
${FORM_SONU}
<p class="kaynak">Adınızla bırakmak isterseniz <a href="/#hatiralar">haritadaki hatıra defterinden</a> yazın.</p>
</form>
<div class="tamam" id="tamam" tabindex="-1" hidden>
<h2>Hatıranız deftere düştü.</h2>
<p>Okunduktan sonra haritada o yerin kartında görünecek. Teşekkürler!</p>
<a class="dugme" href="/yer/">Yerin sayfasını aç</a>
</div>
<p id="kapali" hidden>Hatıra defteri bu kopyada kapalı. <a href="${SITE}/hatira/">izmir.cloud adresinden</a> yazabilirsiniz.</p>
</main>
${son}<script>${BETIK_HATIRA}</script>
</body>
</html>
`;

  // Bütün yerler, ilçe ilçe: yer/index.html
  const liste = IZ.ILCELER.map((ilce) => {
    const l = Y.filter((v) => v.ilce === ilce);
    return l.length ? `<h2>${kac(ilce)}</h2>\n<ul class="yerler">${l.map((v) => `<li><a href="/yer/${v.id}/">${kac(v.ad)}</a>${v.semt && v.semt !== ilce ? '<small>' + kac(v.semt) + '</small>' : ''}</li>`).join('')}</ul>\n` : '';
  }).join('');
  cikti['yer/index.html'] = bas({ baslik: 'İzmir\'de ' + Y.length + ' yer, ilçe ilçe', tanim: 'İzmir\'in ' + ilceSayi + ' ilçesinden ' + Y.length + ' yer: her birinin kısa anlatımı, sesli anlatımı ve üç boyutlu haritadaki yeri.', adres: SITE + '/yer/', gorsel: SITE + '/gorsel/paylasim.jpg', gorselYazi: 'İzmir\'in üç boyutlu haritasından bir görünüm: Saat Kulesi ve Konak Meydanı' }) + `<main>
<p class="tur">${ilceSayi} ilçe · ${Y.length} yer</p>
<h1>İzmir'de ${Y.length} yer</h1>
<p>Her yerin kısa bir anlatımı ve sesli anlatımı var. Adına dokunun, okuyun, dinleyin; isterseniz üç boyutlu haritada görün.</p>
<div class="eylem"><a class="dugme ana" href="/">Üç boyutlu haritayı aç</a></div>
${liste}</main>
${son}</body>
</html>
`;

  // Bugün İzmir'de: bugun/index.html
  cikti['bugun/index.html'] = bas({ baslik: 'Bugün İzmir\'de: nöbetçi eczane, vapur saatleri, semt pazarları', tanim: 'İlçenizdeki nöbetçi eczaneler, iskelenizden sıradaki vapurlar ve bugün kurulan semt pazarları tek sayfada. Bilgiler İzmir Büyükşehir Belediyesi\'nin açık verisinden gelir.', adres: SITE + '/bugun/', gorsel: SITE + '/gorsel/paylasim.jpg', gorselYazi: 'İzmir\'in üç boyutlu haritasından bir görünüm: Saat Kulesi ve Konak Meydanı', sinif: 'bugun' }) + `<main>
<p class="tur" id="gun"></p>
<h1>Bugün İzmir'de</h1>
<p class="sec"><label for="ilce">İlçeniz</label><select id="ilce"></select></p>
<p id="durum" role="status">Belediyeden güncel bilgi geliyor…</p>
<section id="eczane" hidden>
<h2>Nöbetçi eczaneler</h2>
<div class="eylem"><a class="dugme" id="eczaneGonder" target="_blank" rel="noopener noreferrer" data-umami-event="eczane-whatsapp">WhatsApp'tan gönder</a></div>
<ul class="liste" id="eczaneListe" aria-live="polite"></ul>
<p class="kaynak" id="eczaneNot"></p>
</section>
<section>
<h2>Bugün kurulan pazarlar</h2>
<ul class="liste" id="pazarListe" aria-live="polite"></ul>
<p class="kaynak">Kurulduğu gün belediyenin kaydında yazan pazarlar. Bayramda ve kötü havada değişebilir.</p>
</section>
<section id="vapur" hidden>
<h2>Sıradaki vapurlar</h2>
<p class="sec"><label for="iskele">Kalkış iskelesi</label><select id="iskele"></select></p>
<ul class="durak" id="vapurListe" aria-live="polite"></ul>
<p class="kaynak">Tarifeye göre. Hava bozuksa seferler değişebilir: <a href="https://www.izdeniz.com.tr/" target="_blank" rel="noopener noreferrer">İzdeniz sefer saatleri</a></p>
</section>
<p class="kaynak">Kaynak: <a href="https://acikveri.bizizmir.com/" target="_blank" rel="noopener noreferrer">İzmir Büyükşehir Belediyesi Açık Veri Portalı</a> (CC BY 4.0)</p>
<div class="eylem"><a class="dugme ana" href="/#bugun" data-umami-event="bugun-harita">Üç boyutlu haritada aç</a></div>
</main>
${son}<script>window.IZ={};</script>
<script src="/js/pazarlar.js"></script>
<script>${BETIK_BUGUN}</script>
</body>
</html>
`;

  // İzmir'de bu hafta: bu-hafta/index.html
  // "Yer:" satırı olmayan etkinliğin yeri, haritadaki gibi adından ve açıklamasından bulunur. Eşleme kuralları tek yerde dursun diye
  // js/etkinlik.js içinden okunur (sade, TAKMA); okunamazsa sayfa yine üretilir, yer adı yalnız "Yer:" satırından gelir.
  let yerEsle = 'null';
  try {
    const kaynak = fs.readFileSync(yol.join(kok, 'js', 'etkinlik.js'), 'utf8').replace(/\r\n/g, '\n');
    const sadeKaynak = /\n  const sade = (\(s\) => [^\n]+);\n/.exec(kaynak)[1], takmaKaynak = /\n  const TAKMA = (\[[\s\S]*?\n  \]);\n/.exec(kaynak)[1];
    const sade = vm.runInNewContext('(' + sadeKaynak + ')'), adi = (id) => (Y.find((v) => v.id === id) || {}).ad;
    const takma = vm.runInNewContext('(' + takmaKaynak + ')').filter((t) => adi(t[1])).map((t) => [t[0].source, adi(t[1])]);
    const adlar = Y.map((v) => [sade(v.ad.replace(/\s*\([^)]*\)/g, '')), v.ad]).filter((a) => a[0].length > 11).sort((a, b) => b[0].length - a[0].length);
    if (!takma.length || adlar.length < 50 || sade('İzmir Çarşısı') !== 'izmir carsisi') throw new Error('beklenmeyen eşleme tablosu');
    yerEsle = '{sade:' + sadeKaynak + ',takma:' + JSON.stringify(takma) + ',adlar:' + JSON.stringify(adlar) + '}';
  } catch (e) { console.warn('bu-hafta: js/etkinlik.js içindeki yer eşleme kuralları okunamadı (' + e.message + '); yer adı yalnız "Yer:" satırından alınacak.'); }
  cikti['bu-hafta/index.html'] = bas({ baslik: 'İzmir\'de bu hafta: kültür sanat etkinlikleri', tanim: 'Önümüzdeki yedi günde İzmir\'de başlayan kültür sanat etkinlikleri gün gün, saati ve yeriyle. Liste İzmir Büyükşehir Belediyesi\'nin açık verisinden gelir.', adres: SITE + '/bu-hafta/', gorsel: SITE + '/gorsel/paylasim.jpg', gorselYazi: 'İzmir\'in üç boyutlu haritasından bir görünüm: Saat Kulesi ve Konak Meydanı', sinif: 'bugun' }) + `<main>
<p class="tur" id="aralik"></p>
<h1>İzmir'de bu hafta</h1>
<p id="durum" role="status">Etkinlikler belediyeden isteniyor…</p>
<div class="eylem" id="gonderKutu" hidden><a class="dugme" id="haftaGonder" target="_blank" rel="noopener noreferrer" data-umami-event="hafta-whatsapp">WhatsApp'tan gönder</a></div>
<div id="hafta"></div>
<p class="kaynak" id="kaynak" hidden>Kaynak: <a href="https://acikveri.bizizmir.com/dataset/kultur-sanat-etkinlikleri" target="_blank" rel="noopener noreferrer">İzmir Büyükşehir Belediyesi Açık Veri Portalı, Kültür ve Sanat Etkinlikleri</a> (CC BY 4.0). Gitmeden önce ayrıntı sayfasından doğrulayın.</p>
<p>Devam eden sergiler, çocuklara dönük etkinlikler ve takvime ekleme haritadaki Keşfet bölümünde.</p>
<div class="eylem"><a class="dugme ana" href="/#bu-hafta" data-umami-event="hafta-harita">Üç boyutlu haritada aç</a></div>
</main>
${son}<script>window.YER_ESLE=${yerEsle.replace(/</g, '\\u003c')};</script>
<script>${BETIK_HAFTA}</script>
</body>
</html>
`;

  // Site haritası: depodaki dosyanın girdileri korunur, yer sayfaları eklenir
  const harita = fs.readFileSync(yol.join(kok, 'sitemap.xml'), 'utf8');
  const ek = ['bugun/', 'bu-hafta/', 'hatira/', 'yer/'].concat(Y.map((v) => 'yer/' + v.id + '/')).filter((a) => !harita.includes('<loc>' + SITE + '/' + a + '</loc>')).map((a) => '  <url>\n    <loc>' + SITE + '/' + a + '</loc>\n  </url>\n').join('');
  cikti['sitemap.xml'] = harita.replace(/<\/urlset>\s*$/, ek + '</urlset>\n');
  return cikti;
}

module.exports = { uret };
if (require.main === module) {
  const hedef = process.argv[2];
  if (!hedef) { console.error('Kullanım: node araclar/yer_sayfalari.js <klasör>'); process.exit(1); }
  const cikti = uret(yol.resolve(__dirname, '..'));
  for (const a of Object.keys(cikti)) { const h = yol.join(hedef, a); fs.mkdirSync(yol.dirname(h), { recursive: true }); fs.writeFileSync(h, cikti[a]); }
  console.log(Object.keys(cikti).length + ' dosya yazıldı: ' + hedef);
}
