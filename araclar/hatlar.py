# -*- coding: utf-8 -*-
"""Raylı sistemleri ve karayollarını kesintisiz hatlar olarak kurar: js/hatlar.js

cografya.py bir yapıya rastlayan hattı kesiyordu; burada her hat baştan sona tek parçadır:
1) gerçek güzergâh (belediye açık verisi, yollar OpenStreetMap) istasyon sırasıyla ağ üzerinden yürünür,
2) harita düzlemine taşınır, 3) yapıların ayak izinden (araclar/ayak-izi.json) dolanan en ucuz yol bulunur,
4) istasyonlar kendi hatlarının üstüne, gerçek sırasıyla oturtulur.
js/hatlar.js, js/cografya.js'ten hemen sonra yüklenir ve COG.yollar, istasyonlar, iskeleler alanlarının yerini alır.

Gerekenler: numpy, scipy, scikit-image.   Çalıştırma:  python araclar/hatlar.py
"""
import io, json, math, os
import numpy as np
from scipy import ndimage, sparse
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from skimage.graph import MCP_Geometric
from skimage.draw import polygon as cokgen
import cografya as C

KOK = C.KOK
KENAR, ADIM = 226, 0.5
N = int(2 * KENAR / ADIM)
YARI = {'tren': 0.62, 'metro': 0.36, 'tramvay': 0.42, 'otoyol': 0.8, 'cadde': 0.575, 'sokak': 0.375}
METRO = ['KAYMAKAMLIK', '100. YIL', 'NARLIDERE', 'GÜZEL SANATLAR', 'DOKUZ EYL', 'ÇAĞDAŞ', 'BALÇOVA', 'FALTAY', 'POLİGON', 'GÖZTEPE', 'HATAY', 'İZMİRSPOR', 'ÜÇYOL',
         'KONAK', 'ÇANKAYA', 'BASMANE', 'HİLAL', 'HALKAPINAR', 'STADYUM', 'SANAYİ', 'BÖLGE', 'BORNOVA', 'ÜNİVERSİTE', 'EVKA']
IZBAN = ['Aliağa', 'Biçerova', 'Hatundere', 'Menemen', 'Egekent 2', 'Ulukent', 'Egekent', 'Atasanayi', 'Çiğli', 'Mavişehir', 'Şemikler', 'Demirköprü', 'Nergiz', 'Karşıyaka',
         'Alaybey', 'Naldöken', 'Turan', 'Bayraklı', 'Salhane', 'Halkapınar', 'Hilal', 'Kemer', 'Şirinyer', 'Koşu', 'İnkılap', 'Semt Garajı', 'Esbaş', 'Gaziemir', 'Sarnıç',
         'Adnan Menderes Havalimanı', 'Cumaovası', 'Develi', 'Tekeli', 'Pancar', 'Kuşçuburun', 'Torbalı', 'Tepeköy', 'Sağlık', 'Belevi', 'Selçuk']
BOL = {'tren': ['Menemen', 'Karşıyaka', 'Hilal', 'Semt Garajı', 'Cumaovası', 'Torbalı'], 'metro': ['Fahrettin Altay', 'Konak', 'Halkapınar']}  # katarların uç durakları


def acik(ad):
    return io.open(os.path.join(KOK, 'araclar', 'acikveri', ad), encoding='utf-8-sig')


def uzak(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def baslik(ad):
    kucuk = {'I': 'ı', 'İ': 'i'}
    return ' '.join(w[:1] + ''.join(kucuk.get(c, c.lower()) for c in w[1:]) for w in ad.strip().split())


def sikla(p, adim):
    c = [p[0]]
    for a, b in zip(p, p[1:]):
        n = max(1, int(math.ceil(uzak(a, b) / adim)))
        c += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(1, n + 1)]
    return c


def dp(p, e):
    if len(p) < 3:
        return list(p)
    a, b = p[0], p[-1]
    L = uzak(a, b)
    en, k = 0, 0
    for i in range(1, len(p) - 1):
        q = p[i]
        d = abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L if L > 1e-6 else uzak(a, q)
        if d > en:
            en, k = d, i
    return dp(p[:k + 1], e)[:-1] + dp(p[k:], e) if en > e else [a, b]


def alan(z):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(z, z[1:] + z[:1]))) / 2


def kancasiz(z):
    """Gidip aynı yerden dönen kısa çıkmazları atar."""
    i, c = 0, []
    while i < len(z):
        c.append(z[i])
        j = next((k for k in range(min(len(z) - 1, i + 26), i + 3, -1) if uzak(z[i], z[k]) < 0.75 and boy(z[i:k + 1]) > 2.0 and alan(z[i:k + 1]) < 0.3 * boy(z[i:k + 1])), None)
        i = j if j else i + 1
    if c[-1] != z[-1]:
        c.append(z[-1])
    return c


def boy(z):
    return sum(uzak(a, b) for a, b in zip(z, z[1:]))


def hucre(p):
    return (min(N - 1, max(0, int((p[1] + KENAR) / ADIM))), min(N - 1, max(0, int((p[0] + KENAR) / ADIM))))


def isaretle(m, z, deger=True):
    for q in sikla(z, 0.25):
        m[hucre(q)] = deger


# ---------- Gerçek ray ağı ----------
def ag_kur(dosya):
    """Açık verideki çizgileri düğüm ağına çevirir (düzlem: km); yakın uçlar birbirine bağlanır."""
    n, ia, ib, w, no = [], [], [], [], []
    for f in json.load(acik(dosya))['features']:
        g = f['geometry']
        for l in (g['coordinates'] if g['type'].startswith('Multi') else [g['coordinates']]):
            p = sikla([(q[0] * C.KX, q[1] * C.KY) for q in l], 0.03)
            b = len(n)
            n += p
            no += [len(no) and no[-1] + 1 or 1] * len(p)
            for i in range(len(p) - 1):
                ia.append(b + i); ib.append(b + i + 1); w.append(uzak(p[i], p[i + 1]) + 1e-6)
    t = cKDTree(n)
    for a, b in t.query_pairs(0.09):
        if no[a] != no[b]:
            ia.append(a); ib.append(b); w.append(uzak(n[a], n[b]) * 4 + 0.02)
    return n, t, sparse.csr_matrix((w, (ia, ib)), shape=(len(n), len(n)))


def guzergah(ag, duraklar):
    """Durakları sırayla ağ üzerinden bağlar; ağın ulaşmadığı yerde duraktan durağa yumuşak eğri çizer."""
    n, t, g = ag
    k = [(d[1] * C.KX, d[2] * C.KY) for d in duraklar]
    c, bos = [], []
    for i in range(len(k) - 1):
        (da, a), (db, b) = t.query(k[i]), t.query(k[i + 1])
        parca = None
        if da < 0.6 and db < 0.6 and a != b:
            L, once = dijkstra(g, directed=False, indices=a, return_predecessors=True, limit=60)
            if L[b] < 2.2 * uzak(k[i], k[i + 1]) + 1.2:
                parca, x = [n[b]], b
                while x != a:
                    x = once[x]
                    parca.append(n[x])
                parca.reverse()
        if parca is None:
            p0, p1, p2, p3 = k[max(0, i - 1)], k[i], k[i + 1], k[min(len(k) - 1, i + 2)]
            parca = []
            for s in range(13):
                u = s / 12
                parca.append(tuple(0.5 * (2 * p1[e] + (p2[e] - p0[e]) * u + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * u * u + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * u ** 3) for e in (0, 1)))
            bos.append(duraklar[i][0] + ' - ' + duraklar[i + 1][0])
        c += parca if not c else parca[1:]
    if bos:
        print('  açık veride çizgisi olmayan aralık (duraktan durağa):', len(bos), bos[:12])
    return [C.cog(q[0] / C.KX, q[1] / C.KY) for q in c]


# ---------- Yapılardan dolanma ----------
class Zemin:
    def __init__(self, cog):
        kara = np.zeros((N, N), bool)
        veri = json.load(io.open(os.path.join(KOK, 'ilceler.geojson'), encoding='utf-8'))
        for f in veri['features']:
            g = f['geometry']
            for h in ([g['coordinates'][0]] if g['type'] == 'Polygon' else [p[0] for p in g['coordinates']]):
                p = np.array([C.cog(*q) for q in C.yogunlastir([(q[0], q[1]) for q in h])])
                r, s = cokgen((p[:, 1] + KENAR) / ADIM, (p[:, 0] + KENAR) / ADIM, (N, N))
                kara[r, s] = True
        kara = ndimage.binary_closing(kara, iterations=2)
        self.su = ndimage.distance_transform_edt(kara) * ADIM  # kıyıya uzaklık
        iz = np.zeros((N, N), bool)
        for k, l in json.load(io.open(os.path.join(KOK, 'araclar', 'ayak-izi.json'), encoding='utf-8')).items():
            for q in l:
                i, j = map(int, q.split(','))
                iz[min(N - 1, max(0, j + 2 * KENAR)), min(N - 1, max(0, i + 2 * KENAR))] = True
        self.yapi = ndimage.distance_transform_edt(~iz) * ADIM
        self.tepe = np.zeros((N, N))
        Y, X = np.mgrid[0:N, 0:N] * ADIM - KENAR + ADIM / 2
        kale = cog['konum']['kadifekale']
        for x, y, r, _ in cog['tepeler'] + [[kale[0], kale[1], 21, 8]]:
            self.tepe = np.maximum(self.tepe, np.clip((r * 0.93 - np.hypot(X - x, Y - y)) / 2, 0, 1))
        self.dolu = {}

    def yolla(self, z, sinif, uclar=()):
        """Gerçek güzergâha en yakın, yapıya ve denize girmeyen yol."""
        z = sikla(z, 0.4)
        yari = YARI[sinif]
        i0, j0 = np.min([hucre(q) for q in z], 0) - 26
        i1, j1 = np.max([hucre(q) for q in z], 0) + 27
        i0, j0, i1, j1 = max(0, i0), max(0, j0), min(N, i1), min(N, j1)
        d = (slice(i0, i1), slice(j0, j1))
        iz = np.zeros((N, N), bool)
        isaretle(iz, z)
        u = ndimage.distance_transform_edt(~iz[d]) * ADIM
        m = 1 + np.minimum(u, 14) ** 1.5 * 1.1
        # Metro yeraltındadır: yapının altından geçebilir, yine de açığı yeğler
        m += np.clip(yari + (0.1 if sinif == 'metro' else 0.55) - self.yapi[d], 0, 1.2) * (9 if sinif == 'metro' else 90)
        m += np.where(self.su[d] < yari + 0.5, 45, 0) + self.tepe[d] * (4 if sinif == 'metro' else 30)
        for s, l in self.dolu.items():
            if s != sinif and not (sinif == 'tramvay' and s in ('cadde', 'otoyol')) and not (s == 'tramvay' and sinif in ('cadde', 'otoyol')):
                m += np.clip(yari + YARI[s] + 0.3 - l[d], 0, 1) * (2.5 if 'metro' in (s, sinif) and 'tren' not in (s, sinif) else 7)
        # Uzun hatlar, engelsiz ara noktalardan geçirilir: kestirme yapıp gerçek güzergâhtan sapamaz
        ara, son = [z[0]], 0.0
        durak = {}
        for q in uclar:
            k = min(range(len(z)), key=lambda i: uzak(z[i], q))
            if uzak(z[k], q) < 2.5:
                durak[k] = True
        for i, (a, b) in enumerate(zip(z, z[1:])):
            son += uzak(a, b)
            h = hucre(b)
            if durak.get(i + 1) and m[h[0] - i0, h[1] - j0] < 40 and son > 0.8:
                ara.append(b); son = 0.0
            elif son > (4 if sinif in ('tramvay', 'metro') else 7) and m[h[0] - i0, h[1] - j0] < 3:
                ara.append(b); son = 0.0
        if uzak(ara[-1], z[-1]) < (1 if uclar else 4) and len(ara) > 1:
            ara.pop()
        ara.append(z[-1])
        yol = []
        for a, b in zip(ara, ara[1:]):
            ha, hb = hucre(a), hucre(b)
            k0, l0 = max(i0, min(ha[0], hb[0]) - 26), max(j0, min(ha[1], hb[1]) - 26)
            mcp = MCP_Geometric(m[k0 - i0:max(ha[0], hb[0]) + 27 - i0, l0 - j0:max(ha[1], hb[1]) + 27 - j0])
            mcp.find_costs([(ha[0] - k0, ha[1] - l0)], [(hb[0] - k0, hb[1] - l0)])
            p = [((j + l0 + 0.5) * ADIM - KENAR, (i + k0 + 0.5) * ADIM - KENAR) for i, j in mcp.traceback((hb[0] - k0, hb[1] - l0))]
            p[0], p[-1] = a, b
            yol += p if not yol else p[1:]
        # Izgara basamakları yumuşatılır; yumuşatma yapıya sokuyorsa o nokta yerinde kalır
        def bedel(q):
            h = hucre(q)
            return self.yapi[h] < yari + 0.15 or self.su[h] < yari
        p = np.array(kancasiz(yol))
        for _ in range(9):
            y = p.copy()
            y[1:-1] = p[1:-1] * 0.4 + (p[:-2] + p[2:]) * 0.3
            for i in range(1, len(p) - 1):
                if bedel(y[i]) and not bedel(p[i]):
                    y[i] = p[i]
            p = y
        return [tuple(q) for q in p]

    def yerles(self, sinif, hatlar):
        iz = np.zeros((N, N), bool)
        for z in hatlar:
            isaretle(iz, z)
        u = ndimage.distance_transform_edt(~iz) * ADIM
        self.dolu[sinif] = np.minimum(self.dolu[sinif], u) if sinif in self.dolu else u


def izdusum(z, q, bas=0.0):
    """Hattın üstünde q'ya en yakın nokta: (hat boyunca uzunluk, nokta, uzaklık)."""
    en, s = (0.0, z[0], 1e9), 0.0
    for a, b in zip(z, z[1:]):
        L = uzak(a, b) or 1e-9
        t = min(1, max(0, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L ** 2))
        if s + t * L >= bas:
            n = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            d = uzak(n, q)
            if d < en[2]:
                en = (s + t * L, n, d)
        s += L
    return en


def hatta(z, s):
    for a, b in zip(z, z[1:]):
        L = uzak(a, b)
        if s <= L:
            t = s / (L or 1e-9)
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        s -= L
    return z[-1]


def dagit(z, duraklar, en_az):
    """Durakları hatta, sıraları korunarak ve üst üste binmeden oturtur."""
    s = [izdusum(z, C.cog(d[1], d[2]))[0] for d in duraklar]
    L = boy(z)
    en_az = min(en_az, L / (len(s) + 1))
    for _ in range(400):
        for i in range(len(s) - 1):
            f = en_az - (s[i + 1] - s[i])
            if f > 1e-4:
                s[i] -= f / 2; s[i + 1] += f / 2
        s = [min(L - 0.8, max(0.8, v)) for v in s]
    return [(d[0], hatta(z, v), v) for d, v in zip(duraklar, s)]


# ---------- Karayolları ----------
def karayollari(zemin, cog):
    x0, y0, x1, y1 = C.KUTU
    UZAK = {'sokak': 64.0, 'cadde': 134.0}
    ham = {}
    for sinif, pts in json.load(io.open(os.path.join(KOK, 'araclar', 'osm_yollar.json'), encoding='utf-8')):
        if sinif not in ('otoyol', 'cadde', 'sokak'):
            continue
        kosu = []
        for q in [C.cog(*q) for q in sikla([tuple(q) for q in pts], 0.003)] + [None]:
            if q and x0 + 1 < q[0] < x1 - 1 and y0 + 1 < q[1] < y1 - 1 and math.hypot(*q) < UZAK.get(sinif, 1e9) and zemin.su[hucre(q)] > 0.2:
                kosu.append(q)
            else:
                if len(kosu) > 1:
                    ham.setdefault(sinif, []).append(sikla(kosu, 0.35))
                kosu = []
    # Aynı sınıftan uç uca gelen parçalar önce zincirlenir (en düz devam seçilir), sonra ikiz şeritler elenir
    def zincirle(zs, esik):
        zs = [list(z) for z in zs]
        while True:
            uc = [(z[0], z[-1]) for z in zs]
            t = cKDTree([u for c in uc for u in c]) if zs else None
            aday = []
            for a, b in (t.query_pairs(esik) if t else ()):
                i, j = a // 2, b // 2
                if i == j:
                    continue
                def yon(k, son):
                    z = zs[k]; m = min(len(z) - 1, 6)
                    p, q = (z[-1 - m], z[-1]) if son else (z[m], z[0])
                    L = uzak(p, q) or 1
                    return ((q[0] - p[0]) / L, (q[1] - p[1]) / L)
                u, v = yon(i, a % 2), yon(j, b % 2)
                aday.append((u[0] * v[0] + u[1] * v[1], i, a % 2, j, b % 2))
            aday.sort()
            kullan, yeni = set(), []
            for k, i, ua, j, ub in aday:
                if k > -0.35 or i in kullan or j in kullan:
                    continue
                kullan |= {i, j}
                yeni.append((zs[i] if ua else zs[i][::-1]) + (zs[j][::-1] if ub else zs[j]))
            if not yeni:
                return zs
            zs = [z for i, z in enumerate(zs) if i not in kullan] + yeni
    sonuc, uk = {}, None
    for sinif, genis, kisa in (('otoyol', 1.5, 5.0), ('cadde', 1.35, 5.0), ('sokak', 1.2, 5.0)):
        secilen = []
        for z in sorted(zincirle(ham.get(sinif, []), 0.45), key=boy, reverse=True):
            if boy(z) < kisa:
                continue
            # Daha önce konan bir yola yapışık giden bölümler atılır; ayrılan bölüm, yapıştığı yola bağlanır
            ayri = [uk is None or uk[hucre(q)] > genis for q in z]
            i = 0
            while i < len(z):
                if not ayri[i]:
                    i += 1
                    continue
                j = i
                while j < len(z) and (ayri[j] or any(ayri[j:j + 9])):
                    j += 1
                p = z[max(0, i - 5):min(len(z), j + 5)]
                if boy(p) > kisa:
                    y = zemin.yolla(p, sinif)
                    secilen.append((y, i > 0, j < len(z)))
                    m = np.zeros((N, N), bool)
                    isaretle(m, y)
                    u = ndimage.distance_transform_edt(~m) * ADIM
                    uk = u if uk is None else np.minimum(uk, u)
                i = j
            
        sonuc[sinif] = [s[0] for s in secilen]
        zemin.yerles(sinif, sonuc[sinif]) if secilen else None
    # Açıkta kalan uçlar en yakın yola değer: ağ bağlantılı kalır
    hepsi = [(s, i) for s in sonuc for i in range(len(sonuc[s]))]
    for s, i in hepsi:
        for bas in (True, False):
            z = sonuc[s][i]
            e, en = z[0] if bas else z[-1], None
            for s2, k in hepsi:
                if (s2, k) != (s, i):
                    _, n, d = izdusum(sonuc[s2][k], e)
                    if en is None or d < en[1]:
                        en = (n, d)
            if en and 0.02 < en[1] < 3.2:
                sonuc[s][i] = [en[0]] + z if bas else z + [en[0]]
    return {s: sorted((dp(z, 0.14) for z in l), key=boy, reverse=True) for s, l in sonuc.items()}


def main():
    metin = io.open(os.path.join(KOK, 'js', 'cografya.js'), encoding='utf-8').read()
    cog = json.JSONDecoder().raw_decode(metin[metin.index('IZ.COG = ') + 9:])[0]
    zemin = Zemin(cog)
    metro = [(o['ISTASYON_ADI'], float(o['BOYLAM']), float(o['ENLEM'])) for o in json.load(acik('metro-istasyonlar.json')) if str(o.get('AKTIF_MI')) == 'True']
    DUZELT = {'FALTAY': 'Fahrettin Altay', 'EVKA3': 'Evka 3', 'EVKA-3': 'Evka 3', 'ÜNİVERSİTE': 'Ege Üniversitesi'}
    metro = [(DUZELT.get(o[0].strip(), baslik(o[0])),) + o[1:] for ad in METRO for o in metro if o[0].strip().startswith(ad)]
    izb = {o['IstasyonAdi'].strip(): (o['IstasyonAdi'].strip(), float(o['Boylam']), float(o['Enlem'])) for o in json.load(acik('izban-istasyonlar.json'))}
    def csv(ad):
        c = []
        for s in acik(ad).read().splitlines()[1:]:
            h = s.split(';')
            if len(h) >= 3 and h[1].strip() and 'Sol Peron' not in h[0] and 'Kara Taraf' not in h[0]:
                c.append((h[0].split(' (')[0].replace(' Sağ Peron', '').strip(), float(h[2].replace(',', '.')), float(h[1].replace(',', '.'))))
        return c
    kars, konak = csv('tramvay-karsiyaka.csv'), csv('tramvay-konak.csv')
    # Konak tramvayında gidiş ve dönüş Alsancak'ta ayrı caddelerden geçer; hat stadyum yönünü izler, Havagazı durağı ona oturur
    sira = ['Halkapınar', 'Üniversite', 'Havagazı', 'Alsancak Stadyumu']
    konak = [next(d for d in konak if d[0] == a) for a in sira] + [d for d in konak if d[0] not in sira]
    agI, agM, agT = ag_kur('izban.geojson'), ag_kur('metro.geojson'), ag_kur('tramvay.geojson')
    hatlar = [('İZBAN', 'tren', agI, [izb[a] for a in IZBAN]), ('İZBAN Alsancak', 'tren', agI, [izb['Hilal'], izb['Alsancak']]), ('Metro', 'metro', agM, metro),
              ('Konak Tramvayı', 'tramvay', agT, konak), ('Karşıyaka Tramvayı', 'tramvay', agT, kars)]
    yollar, istasyonlar, guz = {'tren': [], 'metro': [], 'tramvay': []}, [], []
    for ad, sinif, ag, dur in hatlar:
        yol_dur = [d for d in dur if d[0] != 'Havagazı']
        ham = guzergah(ag, yol_dur)
        z = zemin.yolla(ham, sinif, [C.cog(d[1], d[2]) for d in yol_dur] if sinif == 'tramvay' else ())
        zemin.yerles(sinif, [z])
        yer = dagit(z, dur, 3.0 if sinif != 'tramvay' else 2.6)
        sapma = [round(uzak(p, C.cog(d[1], d[2])), 1) for d, (_, p, _s) in zip(dur, yer)]
        print('%-20s %5.0f birim, %2d durak; durakların gerçek yerinden kayması ort %.1f en çok %.1f (%s)' % (ad, boy(z), len(dur), sum(sapma) / len(sapma), max(sapma), dur[sapma.index(max(sapma))][0]))
        # Katarların gidip geldiği bölümler; raylar uç uca kesintisizdir
        kes = [0.0] + [s for (a, _, s) in yer[1:-1] if a in BOL.get(sinif, [])] + [boy(z)]
        s0, bolum, k = 0.0, [], 1
        c = [z[0]]
        for a, b in zip(z, z[1:]):
            L = uzak(a, b)
            while k < len(kes) - 1 and s0 + L >= kes[k]:
                p = hatta([a, b], kes[k] - s0)
                bolum.append(c + [p]); c = [p]; k += 1
            c.append(b); s0 += L
        bolum.append(c)
        yollar[sinif] += [dp(q, 0.07 if sinif == 'metro' else 0.05) for q in bolum]
        guz.append({'ad': ad, 'tur': sinif, 'z': [[round(q[0], 2), round(q[1], 2)] for q in dp(z, 0.05)]})
        for a, p, _ in yer:
            if not (ad == 'İZBAN Alsancak' and a == 'Hilal'):
                istasyonlar.append([sinif, a, round(p[0], 2), round(p[1], 2)])
    yollar.update(karayollari(zemin, cog))
    # ---- İskeleler: belediyenin çalışan bütün iskeleleri kıyıya oturur ----
    iskeleler = [i for i in cog['iskeleler']]
    kiyi = np.argwhere((zemin.su > 0) & (zemin.su < 0.8))
    t = cKDTree(kiyi[:, ::-1] * ADIM - KENAR + ADIM / 2)
    for o in json.load(acik('iskeleler-api.json')):
        ad = baslik(o['Adi'])
        if not o.get('AktifMi', True) or any(i['ad'] == ad for i in iskeleler):
            continue
        x, y = C.cog(float(o['Boylam']), float(o['Enlem']))
        aday = []
        for k in t.query((x, y), k=400)[1]:
            q = t.data[k]
            if min([uzak(q, (i['x'], i['y'])) for i in iskeleler] + [99]) < 7 or zemin.yapi[hucre(q)] < 2.2:
                continue
            nx = ny = 0.0
            for e in range(24):
                r = e * math.pi / 12
                if all(zemin.su[hucre((q[0] + math.cos(r) * m, q[1] + math.sin(r) * m))] == 0 for m in (3, 6, 9)):
                    nx += math.cos(r); ny += math.sin(r)
            L = math.hypot(nx, ny)
            if L > 3:
                aday.append((uzak(q, (x, y)), q, nx / L, ny / L))
        if not aday or min(aday, key=lambda a: a[0])[0] > 12:
            print('  yer bulunamayan iskele:', ad)
            continue
        d, q, nx, ny = min(aday, key=lambda a: a[0])
        iskeleler.append({'ad': ad, 'x': round(float(q[0]), 1), 'y': round(float(q[1]), 1), 'nx': round(nx, 3), 'ny': round(ny, 3), 'uzak': 9, 'model': False, 'arabali': bool(o.get('ArabaliVapurIskelesiMi'))})
    print('iskeleler:', [i['ad'] for i in iskeleler])
    print('yollar:', {k: (len(v), round(sum(boy(z) for z in v))) for k, v in yollar.items()})
    veri = {'yollar': {k: [[[round(float(q[0]), 2), round(float(q[1]), 2)] for q in z] for z in v] for k, v in yollar.items()}, 'istasyonlar': istasyonlar, 'iskeleler': iskeleler, 'guzergah': guz}
    with io.open(os.path.join(KOK, 'js', 'hatlar.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Kesintisiz raylı sistem ve karayolu hatları, duraklar, iskeleler. araclar/hatlar.py üretir; elle düzenlemeyin.\n'
                'Object.assign(IZ.COG, ' + json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + ');\n')


if __name__ == '__main__':
    main()
