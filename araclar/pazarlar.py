# js/pazarlar.js: kurulduğu gün belli olan semt pazarları. Kaynak: İzmir Büyükşehir Belediyesi Açık Veri Portalı (CC BY 4.0)
# Çalıştırma: python araclar/pazarlar.py   (yılda birkaç kez yeterli)
import json, re, urllib.request, os
G = ['pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi', 'pazar']
kucuk = lambda s: s.replace('İ', 'i').replace('I', 'ı').lower()
baslik = lambda s: ' '.join((('İ' if k[0] == 'i' else k[0].upper()) + k[1:]) if k else k for k in kucuk(re.sub(r'\s+', ' ', s).strip()).split(' '))
with urllib.request.urlopen('https://openapi.izmir.bel.tr/api/ibb/cbs/pazaryerleri', timeout=60) as y: v = json.load(y)
l, gorulen, gunsuz = [], set(), 0
for x in v['onemliyer']:
    a = re.sub(r'pazar yeri|(?<=günleri )pazar(?= kurul)', ' ', kucuk(re.sub(r'\s+', ' ', x.get('ACIKLAMA') or '')))  # "Kapalı Pazar Yeri" gün değildir
    gunler = [i + 1 for i, g in enumerate(G) if re.search(r'(?<![a-zçğıöşü])' + g + r'(?![a-zçğıöşü])', a)]
    if 'her gün' in a: gunler = [1, 2, 3, 4, 5, 6, 7]
    if not gunler: gunsuz += 1; continue
    ad = re.sub(r'\s+', ' ', x['ADI']).strip().replace('Beleriyesi', 'Belediyesi').replace('pazaryeri', 'Pazaryeri'); k = (kucuk(ad), x['ILCE'], tuple(gunler))
    if k in gorulen: continue
    gorulen.add(k); l.append([ad, baslik(x['ILCE']), baslik(x.get('MAHALLE') or ''), ''.join(map(str, gunler)), round(x['ENLEM'], 5), round(x['BOYLAM'], 5)])
l.sort(key=lambda x: (x[1], x[0]))
yol = os.path.join(os.path.dirname(__file__), '..', 'js', 'pazarlar.js')
with open(yol, 'w', encoding='utf-8', newline='\n') as f:
    f.write('// araclar/pazarlar.py üretti; elle değiştirmeyin. Kaynak: İzmir Büyükşehir Belediyesi Açık Veri Portalı (CC BY 4.0)\n// [ad, ilçe, mahalle, günler (1 pazartesi … 7 pazar), enlem, boylam]. Günü yazılmamış ' + str(gunsuz) + ' pazar yeri listede yoktur.\nwindow.IZ.PAZARLAR = [\n' + ',\n'.join('  ' + json.dumps(x, ensure_ascii=False) for x in l) + '\n];\n')
print(len(l), 'pazar,', gunsuz, 'tanesinin günü yok')
