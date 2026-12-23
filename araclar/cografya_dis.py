# -*- coding: utf-8 -*-
"""ilceler.geojson -> js/cografya-dis.js (IZ.COG.dis), js/ilceler.js

Merkez haritanın (js/cografya.js) dışında kalan bütün İzmir ili: kara maskesi, ilçe sınırları, yerleşimler,
ana yollar, dağlar ve dış ilçe simge yapılarının konumları. Merkez dosyasına dokunmaz.

İl sınırları gerçektir. Komşu iller ve Yunan adaları (KOMSU, ADALAR), yollar ve dağ sırtları
veride yoktur: enlem ve boylamdan elle, yaklaşık çizilmiştir; ad verilmez, yalnız çevre arazisidir.

Çalıştırma:  python araclar/cografya_dis.py [konum-ciktisi.json]
"""
import io, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from cografya import KOK, KUTU, ADLAR, ILCELER, cog, yogunlastir, temizle

DIS_KUTU = (-215, -207, 234, 234)
PAY, COZ = 20, 2                 # js/su.js ile aynı: kutunun dışına taşma ve birim başına örnek
KAPI = 0.4                       # sınır çizgisi sadeleştirme payı (birim)

ILCE_ADLARI = dict(ADLAR, **{
    'KİRAZ': 'Kiraz', 'ÖDEMİŞ': 'Ödemiş', 'BAYINDIR': 'Bayındır', 'TİRE': 'Tire', 'MENDERES': 'Menderes', 'URLA': 'Urla',
    'BERGAMA': 'Bergama', 'ÇEŞME': 'Çeşme', 'GÜZELBAHÇE': 'Güzelbahçe', 'KARABURUN': 'Karaburun', 'DİKİLİ': 'Dikili',
    'ALİAĞA': 'Aliağa', 'KINIK': 'Kınık', 'FOÇA': 'Foça', 'MENEMEN': 'Menemen', 'SELÇUK': 'Selçuk', 'SEFERİHİSAR': 'Seferihisar',
    'BEYDAĞ': 'Beydağ', 'TORBALI': 'Torbalı', 'KEMALPAŞA': 'Kemalpaşa'})

# Dış ilçe simge yapıları (js/yapilar-ilceler.js): boylam, enlem, istenen kıyı uzaklığı (None: kıyıda değil)
YERLER = {
    'efes': (27.3408, 37.9411, None), 'meryem-ana': (27.3336, 37.9117, None), 'sirince': (27.4325, 37.9430, None),
    'selcuk-kalesi': (27.3675, 37.9535, None), 'bergama-akropol': (27.1840, 39.1325, None), 'asklepion': (27.1650, 39.1190, None),
    'kizil-avlu': (27.1838, 39.1222, None), 'cesme-kalesi': (26.3027, 38.3233, 3.6), 'alacati': (26.3745, 38.2815, 5.2),
    'ildiri-erythrai': (26.4807, 38.3835, 4.5), 'foca': (26.7500, 38.6690, 4.5), 'siren-kayaliklari': (26.7180, 38.6750, 1.5),
    'sigacik-kalesi': (26.7850, 38.1940, 4.5), 'teos': (26.7850, 38.1770, None), 'urla-klazomenai': (26.7690, 38.3600, 4.5),
    'birgi': (28.0640, 38.2560, None), 'odemis': (27.9700, 38.2280, None), 'tire': (27.7350, 38.0890, None),
    'kemalpasa-nif': (27.4180, 38.4260, None), 'karaburun': (26.5130, 38.6380, 4.0), 'dikili': (26.8880, 39.0710, 4.5),
    'candarli-kalesi': (26.9350, 38.9330, 4.5), 'claros': (27.1930, 38.0050, None), 'gomuldur': (27.0050, 38.0720, 4.5),
    'bozdag': (28.0600, 38.3480, None)}
ARA = 9.4

# Anakaranın il dışındaki kıyısı: kuzeyden (Edremit Körfezi) güneye (Didim); arası il karasının içinden geçer
KOMSU = [(26.07, 41.00), (26.07, 39.48), (26.34, 39.485), (26.60, 39.54), (26.74, 39.565), (26.93, 39.58), (26.95, 39.54), (26.92, 39.50),
         (26.85, 39.455), (26.80, 39.40), (26.72, 39.36), (26.69, 39.32), (26.63, 39.27), (26.70, 39.24), (26.80, 39.22), (26.90, 39.18), (27.00, 39.10), (27.20, 38.90), (27.20, 38.70),
         (27.40, 38.50), (27.35, 38.20), (27.40, 38.05), (27.35, 37.93), (27.275, 37.90), (27.255, 37.86), (27.235, 37.82), (27.28, 37.76),
         (27.23, 37.715), (27.10, 37.69), (27.01, 37.655), (27.13, 37.63), (27.21, 37.585), (27.18, 37.53), (27.20, 37.35), (27.42, 37.33),
         (27.60, 37.25), (27.40, 37.00), (28.30, 36.60), (34.0, 36.0), (34.0, 41.0)]
ADALAR = [
    # Midilli
    [(25.83, 39.21), (25.93, 39.29), (26.17, 39.375), (26.31, 39.38), (26.39, 39.33), (26.42, 39.27), (26.50, 39.18), (26.56, 39.11), (26.61, 39.02), (26.50, 38.97),
     (26.37, 38.97), (26.19, 39.01), (26.10, 39.07), (26.24, 39.18), (26.17, 39.23), (26.07, 39.09), (25.93, 39.12)],
    # Sakız
    [(25.87, 38.53), (25.99, 38.60), (26.10, 38.58), (26.13, 38.48), (26.14, 38.37), (26.16, 38.30), (26.12, 38.25), (26.03, 38.16), (25.94, 38.19), (25.90, 38.27), (25.99, 38.35), (25.91, 38.46)],
    # Sisam
    [(26.57, 37.73), (26.62, 37.78), (26.70, 37.80), (26.83, 37.81), (26.98, 37.80), (27.07, 37.72), (26.94, 37.69), (26.80, 37.65), (26.65, 37.68)],
    # İkarya
    [(26.00, 37.54), (26.10, 37.63), (26.25, 37.67), (26.36, 37.68), (26.28, 37.60), (26.15, 37.55)],
    # Uzunada (İzmir Körfezi)
    [(26.700, 38.535), (26.725, 38.525), (26.735, 38.480), (26.725, 38.450), (26.700, 38.465), (26.695, 38.500)]]

# ad, boylam, enlem, doku, bina, etiket (il dışındakilerin etiketi yoktur). doku: tas, beyaz, kiremit, apartman
YERLESIM = [
    ('Çeşme', 26.306, 38.323, 'beyaz', 46), ('Alaçatı', 26.3745, 38.2815, 'tas', 42), ('Ilıca', 26.358, 38.310, 'beyaz', 18), ('Urla', 26.765, 38.323, 'tas', 44),
    ('Karaburun', 26.513, 38.638, 'beyaz', 24), ('Mordoğan', 26.625, 38.520, 'beyaz', 20), ('Seferihisar', 26.838, 38.197, 'kiremit', 34), ('Sığacık', 26.785, 38.194, 'tas', 18),
    ('Güzelbahçe', 26.890, 38.365, 'kiremit', 26), ('Menemen', 27.070, 38.607, 'apartman', 44), ('Foça', 26.755, 38.668, 'tas', 36), ('Yeni Foça', 26.840, 38.740, 'tas', 18),
    ('Aliağa', 26.972, 38.799, 'apartman', 44), ('Çandarlı', 26.935, 38.935, 'beyaz', 18), ('Dikili', 26.890, 39.072, 'beyaz', 32), ('Bergama', 27.178, 39.118, 'kiremit', 58),
    ('Kınık', 27.383, 39.087, 'kiremit', 28), ('Kemalpaşa', 27.418, 38.426, 'apartman', 40), ('Torbalı', 27.360, 38.155, 'apartman', 44), ('Menderes', 27.134, 38.252, 'apartman', 34),
    ('Selçuk', 27.368, 37.950, 'kiremit', 40), ('Şirince', 27.4325, 37.943, 'tas', 20), ('Gümüldür', 27.010, 38.075, 'beyaz', 18), ('Özdere', 27.130, 38.020, 'beyaz', 16),
    ('Bayındır', 27.648, 38.219, 'kiremit', 34), ('Tire', 27.735, 38.089, 'kiremit', 44), ('Ödemiş', 27.970, 38.228, 'apartman', 48), ('Birgi', 28.064, 38.256, 'tas', 20),
    ('Beydağ', 28.210, 38.085, 'kiremit', 20), ('Kiraz', 28.205, 38.230, 'kiremit', 24), ('Bozdağ', 28.060, 38.348, 'kiremit', 14),
    ('', 27.430, 38.615, 'apartman', 60), ('', 27.700, 38.500, 'apartman', 30), ('', 27.840, 38.920, 'apartman', 26), ('', 27.840, 37.850, 'apartman', 40),
    ('', 27.260, 37.850, 'beyaz', 36), ('', 27.410, 37.750, 'kiremit', 24), ('', 26.695, 39.320, 'tas', 26), ('', 27.610, 39.190, 'kiremit', 20)]

# Merkez haritanın kenarındaki yolların sürdüğü dış yollar (boylam, enlem); sayı ile başlayanlar cografya.js'teki uç noktadır
YOLLAR = {
    'otoyol': [
        # Çeşme otoyolu
        [('uc', -112, -45), (26.900, 38.350), (26.780, 38.318), (26.640, 38.300), (26.520, 38.290), (26.400, 38.297), (26.330, 38.310)],
        # Aydın otoyolu
        [('uc', 60, -141), (27.340, 38.180), (27.360, 38.080), (27.420, 37.985), (27.480, 37.930), (27.600, 37.880), (27.840, 37.875), (28.300, 37.930)],
        # Kuzey Ege otoyolu ve Çanakkale yolu
        [('uc', -46, 126), (27.040, 38.650), (27.010, 38.740), (26.990, 38.815), (27.020, 38.900), (26.960, 38.990), (26.930, 39.090), (26.870, 39.200), (26.780, 39.290), (26.860, 39.420), (26.980, 39.560), (26.700, 39.590)],
        # Ankara yolu: Kemalpaşa, Turgutlu
        [('uc', 127.9, 31.5), (27.440, 38.450), (27.560, 38.465), (27.700, 38.490), (28.140, 38.470)],
        # Manisa ve Akhisar
        [('uc', 126.8, 35.4), (27.355, 38.535), (27.420, 38.605), (27.600, 38.720), (27.840, 38.920)]],
    'cadde': [
        [(26.330, 38.310), (26.306, 38.323)], [(26.400, 38.297), (26.3745, 38.2815)],
        [(26.780, 38.318), (26.769, 38.355)], [(26.640, 38.300), (26.590, 38.380), (26.610, 38.500), (26.590, 38.590), (26.513, 38.636)],
        [(26.850, 38.335), (26.830, 38.270), (26.838, 38.197), (26.790, 38.190)], [(26.838, 38.197), (26.930, 38.100), (27.010, 38.080), (27.130, 38.025), (27.200, 38.020), (27.300, 37.990), (27.368, 37.950)],
        [(27.420, 37.985), (27.368, 37.950), (27.300, 37.900), (27.270, 37.855), (27.300, 37.770), (27.410, 37.750)], [(27.368, 37.950), (27.4325, 37.943)],
        [(27.360, 38.155), (27.500, 38.170), (27.648, 38.205), (27.800, 38.200), (27.970, 38.228), (28.100, 38.200), (28.205, 38.230)], [(27.500, 38.170), (27.620, 38.110), (27.735, 38.095), (27.970, 38.228)],
        [(27.970, 38.228), (28.064, 38.256), (28.060, 38.340)], [(28.100, 38.200), (28.210, 38.090)],
        [(26.960, 38.700), (26.840, 38.690), (26.760, 38.670)], [(27.010, 38.740), (26.840, 38.735)],
        [(27.000, 39.030), (27.178, 39.110), (27.383, 39.085), (27.610, 39.185)], [(26.960, 38.990), (26.935, 38.940)],
        [(27.134, 38.252), (27.080, 38.170), (27.010, 38.085)], [(27.418, 38.426), (27.440, 38.450)], [(26.780, 39.290), (26.700, 39.320)]]}

# Dağ sırtları: gerçek yükseklik (m), yarı genişlik (birim), sırt çizgisi
DAGLAR = [
    (2157, 12, [(27.72, 38.32), (27.90, 38.305), (28.10, 38.302), (28.35, 38.30), (28.60, 38.30)]),  # Bozdağlar
    (1650, 11, [(27.55, 37.97), (27.80, 37.99), (28.05, 37.98), (28.35, 37.995), (28.70, 38.00)]),    # Aydın Dağları
    (1510, 8, [(27.38, 38.545), (27.46, 38.565), (27.55, 38.55)]),                                      # Spil
    (1500, 8, [(27.42, 38.345), (27.50, 38.365), (27.62, 38.38)]),                                      # Nif, Mahmut Dağı
    (1090, 8, [(27.12, 38.70), (27.22, 38.72), (27.30, 38.70)]),                                        # Dumanlı Dağ
    (1070, 10, [(27.20, 38.86), (27.32, 38.90), (27.45, 38.93)]),                                       # Yunt Dağı
    (1340, 11, [(27.08, 39.27), (27.20, 39.35), (27.35, 39.38)]),                                       # Kozak, Madra Dağı
    (770, 6, [(26.93, 39.02), (26.98, 39.06)]),                                                         # Karadağ
    (1210, 7, [(26.47, 38.60), (26.50, 38.52), (26.54, 38.46)]),                                        # Karaburun, Akdağ
    (680, 7, [(26.80, 38.26), (26.70, 38.23), (26.62, 38.25)]),                                         # Urla güneyi, Kıran Dağları
    (700, 7, [(26.93, 38.22), (27.00, 38.17), (27.08, 38.12)]),                                         # Seferihisar doğusu
    (1230, 7, [(27.05, 37.665), (27.15, 37.665), (27.28, 37.66)]),                                      # Samsun Dağı
    (1360, 11, [(27.30, 37.52), (27.48, 37.50)]),                                                       # Beşparmak
    (1760, 15, [(26.55, 39.68), (26.85, 39.70), (27.10, 39.72)]),                                       # Kaz Dağı
    (1100, 14, [(27.70, 39.35), (28.10, 39.30)]), (1100, 12, [(27.75, 38.72), (28.15, 38.75)]),
    (960, 7, [(26.33, 39.32), (26.24, 39.33)]), (960, 6, [(26.36, 39.05), (26.45, 39.04)]), (1290, 6, [(25.98, 38.55), (26.06, 38.54)]), (700, 5, [(26.05, 38.40), (26.03, 38.27)]),
    (1430, 5, [(26.63, 37.73), (26.80, 37.74)]), (1040, 4, [(26.10, 37.58), (26.25, 37.63)])]

# Doku bölgeleri: tür, boylam, enlem, yarıçap (birim). ova: tarla, bag: üzüm bağı, zeytin: zeytinlik
BOLGELER = [
    ('ova', 27.02, 38.60, 17), ('ova', 26.93, 38.62, 13), ('ova', 27.20, 39.06, 13), ('ova', 27.05, 39.02, 10), ('ova', 27.45, 39.10, 12),
    ('ova', 27.42, 38.17, 20), ('ova', 27.62, 38.17, 15), ('ova', 27.82, 38.16, 13), ('ova', 28.05, 38.17, 11), ('ova', 28.25, 38.18, 7), ('ova', 27.33, 37.98, 9),
    ('ova', 27.55, 38.49, 13), ('ova', 27.75, 38.56, 16), ('ova', 27.65, 38.80, 15), ('ova', 27.90, 37.85, 14), ('ova', 27.40, 37.68, 9),
    ('bag', 26.76, 38.30, 9), ('bag', 26.68, 38.32, 7), ('bag', 26.40, 38.27, 6), ('bag', 27.62, 38.62, 12),
    ('zeytin', 26.85, 38.24, 12), ('zeytin', 26.88, 38.72, 11), ('zeytin', 26.60, 38.42, 8), ('zeytin', 26.96, 38.86, 9), ('zeytin', 26.90, 39.12, 10), ('zeytin', 26.75, 39.36, 10),
    ('zeytin', 27.50, 38.06, 11), ('zeytin', 27.60, 38.27, 10), ('zeytin', 27.25, 38.06, 12), ('zeytin', 27.45, 38.41, 7), ('zeytin', 26.98, 38.12, 10), ('zeytin', 27.55, 37.90, 9), ('zeytin', 26.50, 38.34, 6)]

# Göller: boylam, enlem, yarı eksenler (birim), dönüş (derece)
GOLLER = [
    (28.030, 38.308, 1.5, 0.9, 10),    # Gölcük (Ödemiş)
    (27.445, 38.020, 1.6, 0.9, 40),    # Belevi Gölü
    (27.095, 38.140, 3.2, 1.5, 60),    # Tahtalı Barajı (Menderes)
    (28.080, 38.620, 6.5, 2.6, 0)]     # Marmara Gölü (Manisa)

ETIKET_AD = {'Çeşme', 'Urla', 'Karaburun', 'Seferihisar', 'Güzelbahçe', 'Menemen', 'Foça', 'Aliağa', 'Dikili', 'Bergama', 'Kınık', 'Kemalpaşa', 'Torbalı', 'Menderes',
             'Selçuk', 'Bayındır', 'Tire', 'Ödemiş', 'Beydağ', 'Kiraz'}


def buyuk(ad):
    return ad.replace('i', 'İ').replace('ı', 'I').upper()


def main(konum_yolu=None):
    veri = json.load(io.open(os.path.join(KOK, 'ilceler.geojson'), encoding='utf-8'))
    ilceler = []
    for f in veri['features']:
        ad = ILCE_ADLARI[f['properties']['adi']]
        g = f['geometry']
        for p in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']):
            h = [(c[0], c[1]) for c in p[0]]
            ilceler.append((ad, h[:-1] if h[0] == h[-1] else h))
    assert len({a for a, _ in ilceler}) == 30, 'il 30 ilçedir'

    # ---- Kara maskesi: yarım birimlik hücreler ----
    X0, Y0 = DIS_KUTU[0] - PAY, DIS_KUTU[1] - PAY
    W, H = (DIS_KUTU[2] - DIS_KUTU[0] + 2 * PAY) * COZ, (DIS_KUTU[3] - DIS_KUTU[1] + 2 * PAY) * COZ
    KAT = 3
    resim = Image.new('L', (W * KAT, H * KAT), 0)
    ciz = ImageDraw.Draw(resim)
    def piksel(h, adim=0.004):
        return [((x - X0) * COZ * KAT, (y - Y0) * COZ * KAT) for x, y in (cog(*p) for p in yogunlastir(h, adim))]
    for h in [KOMSU] + ADALAR:
        ciz.polygon(piksel(h, 0.02), fill=255)
    for ad, h in ilceler:
        q = piksel(h)
        ciz.polygon(q, fill=255)
    maske = np.asarray(resim).reshape(H, KAT, W, KAT).mean(axis=(1, 3)) > 127
    # Denize bağlı olmayan boşluklar (ilçe sınırları arasındaki çatlaklar) karadır
    r = Image.fromarray(np.where(maske, 255, 0).astype(np.uint8)).copy()
    for lon, lat in ((26.0, 38.8), (26.4, 38.0), (26.9, 38.45)):
        x, y = cog(lon, lat)
        ImageDraw.floodfill(r, (int((x - X0) * COZ), int((y - Y0) * COZ)), 128)
    maske = np.asarray(r) != 128
    print('kara oranı: %.2f' % maske.mean())

    # Kıyıya işaretli uzaklık (birim), 24 birimle sınırlı
    def uzaklik(ic):
        n = 48
        g = np.where(ic, n, 0).astype(np.float32)
        for k in range(1, H):
            g[k] = np.minimum(g[k], g[k - 1] + 1)
        for k in range(H - 2, -1, -1):
            g[k] = np.minimum(g[k], g[k + 1] + 1)
        e = g * g
        c = e.copy()
        for d in range(1, n):
            c[:, d:] = np.minimum(c[:, d:], e[:, :-d] + d * d)
            c[:, :-d] = np.minimum(c[:, :-d], e[:, d:] + d * d)
        return np.sqrt(c) / COZ
    sdf = uzaklik(maske) - uzaklik(~maske)
    def denize(x, y):
        return float(sdf[min(H - 1, max(0, int((y - Y0) * COZ))), min(W - 1, max(0, int((x - X0) * COZ)))])

    # ---- Simge yapıların konumları: gerçek yönleri korunarak aralanır, kıyıda doğru tarafta kalır ----
    hedef = {k: cog(v[0], v[1]) for k, v in YERLER.items()}
    konum = dict(hedef)
    ids = sorted(YERLER)
    for tur in range(1500):
        for k in ids:
            x, y = konum[k]
            x += (hedef[k][0] - x) * 0.004
            y += (hedef[k][1] - y) * 0.004
            ist = YERLER[k][2]
            d = denize(x, y)
            gx, gy = denize(x + 1, y) - denize(x - 1, y), denize(x, y + 1) - denize(x, y - 1)
            L = math.hypot(gx, gy)
            pay = ist if ist is not None else 6.5
            if L > 1e-6 and (d < pay or (ist is not None and k != 'alacati' and d > pay + 0.8)):
                a = max(-0.6, min(0.6, pay - d))
                x += gx / L * a
                y += gy / L * a
            konum[k] = (x, y)
        for i, a in enumerate(ids):
            for b in ids[i + 1:]:
                (ax, ay), (bx, by) = konum[a], konum[b]
                d = math.hypot(bx - ax, by - ay)
                if d < ARA:
                    # aynı noktaya düşenler gerçek yönlerine göre ayrılır
                    ux, uy = (bx - ax, by - ay) if d > 0.05 else (hedef[b][0] - hedef[a][0], hedef[b][1] - hedef[a][1])
                    L = math.hypot(ux, uy) or 1
                    t = (ARA - d) / 2
                    konum[a] = (ax - ux / L * t, ay - uy / L * t)
                    konum[b] = (bx + ux / L * t, by + uy / L * t)
    en_yakin = min((math.hypot(konum[a][0] - konum[b][0], konum[a][1] - konum[b][1]), a, b) for i, a in enumerate(ids) for b in ids[i + 1:])
    print('en yakın çift: %.1f %s %s' % en_yakin)
    for k in ids:
        print('  %-18s %7.1f %7.1f  kayma %4.1f  kıyıya %5.1f' % (k, konum[k][0], konum[k][1], math.hypot(konum[k][0] - hedef[k][0], konum[k][1] - hedef[k][1]), denize(*konum[k])))
        assert denize(*konum[k]) > 0.5, k + ' denizde'
    yon = {}
    for k in ids:
        x, y = konum[k]
        gx, gy = denize(x - 2, y) - denize(x + 2, y), denize(x, y - 2) - denize(x, y + 2)
        L = math.hypot(gx, gy)
        if YERLER[k][2] is not None and k != 'alacati' and L > 0:
            yon[k] = [round(gx / L, 3), round(gy / L, 3)]
    yer = {k: [round(konum[k][0], 1), round(konum[k][1], 1)] for k in ids}
    if konum_yolu:
        json.dump(yer, io.open(konum_yolu, 'w', encoding='utf-8'), indent=1)

    # ---- İlçe sınırları (küçük harita ve sınır çizgisi) ----
    def dp(p, eps):
        tut, yigin = {0, len(p) - 1}, [(0, len(p) - 1)]
        while yigin:
            a, b = yigin.pop()
            if b <= a + 1:
                continue
            q = np.array(p[a + 1:b])
            dx, dy = p[b][0] - p[a][0], p[b][1] - p[a][1]
            L = math.hypot(dx, dy)
            d = np.abs((q[:, 0] - p[a][0]) * dy - (q[:, 1] - p[a][1]) * dx) / L if L > 1e-9 else np.hypot(q[:, 0] - p[a][0], q[:, 1] - p[a][1])
            m = int(d.argmax())
            if d[m] > eps:
                m += a + 1
                tut.add(m)
                yigin += [(a, m), (m, b)]
        return [p[i] for i in sorted(tut)]
    parcalar = []
    for ad, h in ilceler:
        q = dp([cog(*p) for p in yogunlastir(h)] , KAPI)
        parcalar.append({'ad': ad, 'halka': [[round(x, 1), round(y, 1)] for x, y in q]})
    # İl sınırı: yalnız bir ilçeye ait olan ve iki yanı da kara olan kenarlar
    ham = {}
    for ad, h in ilceler:
        for p in yogunlastir(h):
            x, y = cog(*p)
            ham.setdefault((round(x / 1.2), round(y / 1.2)), set()).add(ad)
    sinir = []
    for ad, h in ilceler:
        z = []
        q = [cog(*p) for p in yogunlastir(h)]
        def il_siniri(x, y):
            if denize(x, y) < 1.2 or math.hypot(x, y) < 140:
                return False
            i, j = round(x / 1.2), round(y / 1.2)
            return not any(ham.get((i + di, j + dj), set()) - {ad} for di in (-1, 0, 1) for dj in (-1, 0, 1))
        durum = [il_siniri(*p) for p in q]
        bas = durum.index(False) if False in durum else 0
        for k in range(1, len(q) + 1):
            i = (bas + k) % len(q)
            if durum[i]:
                z.append(q[i])
            elif z:
                if len(z) > 3 and sum(math.dist(z[t], z[t + 1]) for t in range(len(z) - 1)) > 12:
                    sinir.append([[round(x, 1), round(y, 1)] for x, y in dp(z, 0.3)])
                z = []
    print('il sınırı: %d parça, %.0f birim' % (len(sinir), sum(math.dist(z[i], z[i + 1]) for z in sinir for i in range(len(z) - 1))))

    # ---- Yollar ----
    merkez = io.open(os.path.join(KOK, 'js', 'cografya.js'), encoding='utf-8').read()
    merkez = json.loads(merkez[merkez.index('IZ.COG = ') + 9:merkez.rindex(';')])
    uclar = [z[i] for s in ('otoyol', 'cadde') for z in merkez['yollar'][s] for i in (0, -1)]
    bos = [(konum[k], 4.6) for k in ids]
    yollar = {}
    for sinif, zs in YOLLAR.items():
        for z in zs:
            q = []
            for p in z:
                q.append(tuple(min(uclar, key=lambda u: math.dist(u, p[1:]))) if p[0] == 'uc' else cog(*p))
            # Yumuşak eğri (Catmull-Rom), sonra yapılardan ve denizden uzak dur
            w = []
            for i in range(len(q) - 1):
                p0, p1, p2, p3 = q[max(0, i - 1)], q[i], q[i + 1], q[min(len(q) - 1, i + 2)]
                n = max(2, int(math.dist(p1, p2) / 1.5))
                for t in (k / n for k in range(n)):
                    w.append(tuple(0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t ** 3) for c in (0, 1)))
            w.append(q[-1])
            for tur in range(60):
                for i in range(1, len(w) - 1):
                    x, y = w[i]
                    d = denize(x, y)
                    if d < 2.2:
                        gx, gy = denize(x + 1, y) - denize(x - 1, y), denize(x, y + 1) - denize(x, y - 1)
                        L = math.hypot(gx, gy) or 1
                        x, y = x + gx / L * 0.4, y + gy / L * 0.4
                    for (kx, ky), r_ in bos:
                        d = math.hypot(x - kx, y - ky)
                        if d < r_:
                            x, y = x + (x - kx) / (d or 1) * 0.4, y + (y - ky) / (d or 1) * 0.4
                    w[i] = ((x * 2 + w[i - 1][0] + w[i + 1][0]) / 4, (y * 2 + w[i - 1][1] + w[i + 1][1]) / 4)
            # Yol, vardığı yapının dibinde değil önünde biter
            for uc in (0, -1):
                while len(w) > 4 and any(math.dist(w[uc], k_) < r_ for k_, r_ in bos):
                    w.pop(uc)
            islak = sum(denize(*p) < 0.3 for p in w)
            if islak:
                print('  denize giren yol:', sinif, z[0], islak, '/', len(w))
            yollar.setdefault(sinif, []).append([[round(x, 1), round(y, 1)] for x, y in dp(w, 0.12)])

    # ---- Çıktı ----
    satir = []
    for j in range(H):  # koşu uzunlukları, denizle başlar; 36 tabanı
        d = np.flatnonzero(np.diff(maske[j].astype(np.int8))) + 1
        s = [0] if maske[j][0] else []
        s += list(np.diff(np.concatenate(([0], d, [W]))))
        satir.append(' '.join(np.base_repr(int(v), 36).lower() for v in s))
    for j in range(H - 1, 0, -1):  # bir öncekiyle aynı satır boş yazılır
        if satir[j] == satir[j - 1]:
            satir[j] = ''
    nokta = lambda lon, lat: [round(v, 1) for v in cog(lon, lat)]
    for ad, lon, lat, doku, n in YERLESIM:
        assert denize(*cog(lon, lat)) > -1.5, ad + ' denizde'
    cikti = {
        'kutu': list(DIS_KUTU), 'parcalar': parcalar, 'sinir': sinir, 'konum': yer, 'yon': yon, 'yollar': yollar,
        'yerlesim': [[ad] + nokta(lon, lat) + [doku, n] for ad, lon, lat, doku, n in YERLESIM],
        'daglar': [[m, g, [nokta(*p) for p in z]] for m, g, z in DAGLAR],
        'bolgeler': [[t] + nokta(lon, lat) + [r_] for t, lon, lat, r_ in BOLGELER],
        'goller': [nokta(lon, lat) + [a, b, c] for lon, lat, a, b, c in GOLLER],
        'semtler': [[buyuk(ad)] + nokta(lon, lat) for ad, lon, lat, _, _ in YERLESIM if ad in ETIKET_AD],
        'komsu': [[[round(x, 1), round(y, 1)] for x, y in dp([cog(*p) for p in yogunlastir(h, 0.02)], 0.5)] for h in [KOMSU] + ADALAR],
        'gercek': {k: [YERLER[k][1], YERLER[k][0]] for k in ids},
        'maske': '|'.join(satir)}
    js = ('// Bu dosya araclar/cografya_dis.py tarafından üretilir; elle düzenlemeyin. Merkez dışındaki İzmir.\n'
          'IZ.COG.dis = ' + json.dumps(cikti, ensure_ascii=False, separators=(',', ':')) + ';\n'
          "['konum', 'yon', 'gercek'].forEach((k) => Object.assign(IZ.COG[k], IZ.COG.dis[k]));\n")
    io.open(os.path.join(KOK, 'js', 'cografya-dis.js'), 'w', encoding='utf-8', newline='\n').write(js)
    print('cografya-dis.js %.0f KB, maske %.0f KB' % (len(js) / 1024, len(cikti['maske']) / 1024))

    # ---- Bilgi kartındaki küçük harita: 30 ilçenin gerçek (dönüştürülmemiş) sınırları ----
    kx = math.cos(math.radians(38.6))
    xs = [p[0] * kx for _, h in ilceler for p in h]
    ys = [p[1] for _, h in ilceler for p in h]
    EN = 300
    bx, by = min(xs), max(ys)
    o = EN / (max(xs) - bx)
    yol = {}
    for ad, h in ilceler:
        q = [((p[0] * kx - bx) * o, (by - p[1]) * o) for p in h]
        # başlangıç noktasına en uzak köşede bölünür; kapalı halkada sadeleştirme böyle çalışır
        m = max(range(len(q)), key=lambda i: math.dist(q[i], q[0]))
        q = dp(q[:m + 1], 0.45)[:-1] + dp(q[m:] + [q[0]], 0.45)[:-1]
        yol[ad] = yol.get(ad, '') + 'M' + 'L'.join('%g %g' % (round(x, 1), round(y, 1)) for x, y in q) + 'Z'
    sira = ILCELER + sorted(a for a in yol if a not in ILCELER)
    js = ('// İlçelerin gerçek sınırları (araclar/cografya_dis.py, ilceler.geojson dosyasından sadeleştirir). Bilgi kartındaki küçük haritada kullanılır.\n'
          'window.IZ = window.IZ || {};\nIZ.ILCE_HARITA = ' + json.dumps({'en': EN, 'boy': round((by - min(ys)) * o), 'yol': {a: yol[a] for a in sira}}, ensure_ascii=False) + ';\n')
    io.open(os.path.join(KOK, 'js', 'ilceler.js'), 'w', encoding='utf-8', newline='\n').write(js)
    print('ilceler.js %.0f KB' % (len(js) / 1024))
    return sdf


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
