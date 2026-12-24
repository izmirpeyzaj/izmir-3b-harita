"""Haritanın müzikleri: anonim İzmir ezgilerinin kendi düzenlemelerimiz. Çıktı: ses/muzik/<ad>.mp3
Her çalgı, tek notalık bir örnekten (yapay zekâ ile üretildi) perdesi ayarlanarak çalınır; notalar SymbTr derlemindeki
anonim ezgilerdendir ve koma değerleriyle kullanılır, yani makam perdeleri piyano perdelerine yuvarlanmaz.
Kullanım: python araclar/muzik.py <klasör: ornek/*.mp3 ve SymbTr *.txt> [parça adları]      (numpy ve imageio-ffmpeg ister)"""
import os, subprocess, sys
import numpy as np
import imageio_ffmpeg

SR, F = 44100, imageio_ffmpeg.get_ffmpeg_exe()
KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = np.random.default_rng(35)

# Örneklerin ölçülen perdesi (MIDI)
PERDE = {'kanun_a': 56.9, 'kanun_b': 62.0, 'kanun_c': 64.0, 'ud_a': 45.15, 'ud_b': 62.0, 'klarnet_b': 64.25, 'klarnet_g': 79.3, 'yayli_a': 69.0,
         'yayli_b': 56.9, 'yayli_c': 64.0, 'trompet_a': 70.0, 'trompet_c': 73.9, 'trombon_a': 57.0, 'zurna_a': 69.0}
CALGI = {'kanun': ['kanun_a', 'kanun_b', 'kanun_c'], 'ud': ['ud_a', 'ud_b'], 'klarnet': ['klarnet_b', 'klarnet_g'], 'yayli': ['yayli_b', 'yayli_c', 'yayli_a'],
         'trompet': ['trompet_a', 'trompet_c'], 'trombon': ['trombon_a'], 'zurna': ['zurna_a']}
UZUN = {'klarnet', 'yayli', 'trompet', 'trombon', 'zurna'}
YER = {'kanun': 0.28, 'ud': -0.3, 'klarnet': 0.05, 'yayli': -0.12, 'trompet': 0.15, 'trombon': -0.2, 'zurna': 0.1, 'vurma': 0.0}
ORNEK, HAZIR = {}, {}


def yukle(klasor, ad):
    if ad not in ORNEK:
        x = np.frombuffer(subprocess.run([F, '-v', 'error', '-i', os.path.join(klasor, 'ornek', ad + '.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                         capture_output=True, check=True).stdout, np.float32).astype(float)
        e = np.abs(x)
        x = x[max(0, int(np.argmax(e > e.max() * 0.08)) - 60):]
        k = 'kanun ud davul davul2 def_dum def_tek trampet zil'.split()
        if ad.split('_')[0] in ('kanun', 'ud') or ad in k:
            x = x / np.abs(x).max()
        else:
            x = x / (np.sqrt(np.mean(x[int(0.5 * SR):int(2 * SR)] ** 2)) * 4)
        ORNEK[ad] = x
    return ORNEK[ad]


def uzat(x, n):
    """Uzayan sesin ortasını yumuşak geçişle yineler."""
    a, z, g = int(0.55 * SR), len(x) - int(0.45 * SR), int(0.28 * SR)
    if n <= z:
        return x[:n]
    y, r = x[:z].copy(), np.linspace(0, np.pi / 2, g)
    while len(y) < n:
        y[-g:] = y[-g:] * np.cos(r) + x[a:a + g] * np.sin(r)
        y = np.concatenate([y, x[a + g:z]])
    return y[:n]


def ses(klasor, calgi, m, sure, bagli=False):
    ad = min(CALGI[calgi], key=lambda a: abs(PERDE[a] - m) + (2 if PERDE[a] > m else 0))
    x, hiz = yukle(klasor, ad), 2 ** ((m - PERDE[ad]) / 12)
    if calgi in UZUN:
        n = int((sure + 0.12) * SR)
        kay = int((0.10 if bagli else 0.0) * SR)
        v = uzat(x, int(n * hiz) + kay + 4)[kay:]
        y = np.interp(np.arange(n) * hiz, np.arange(len(v)), v)
        g = int((0.03 if bagli else 0.018 if calgi != 'yayli' else 0.07) * SR)
        y[:g] *= np.sin(np.linspace(0, np.pi / 2, g)) ** 2
        s = min(n, int(0.12 * SR))
        y[-s:] *= np.cos(np.linspace(0, np.pi / 2, s)) ** 2
        if sure > 0.5:  # uzun notada nefes: hafif kabarıp iner
            y *= 1 + 0.16 * np.sin(np.linspace(0, np.pi, n)) - 0.08
        return y
    n = min(int((sure + 1.1) * SR), int((len(x) - 2) / hiz))
    y = np.interp(np.arange(n) * hiz, np.arange(len(x)), x)
    b = R.uniform(0.1, 0.5)  # her vuruşun parlaklığı başka: aynı ses makine gibi yinelenmesin
    y = y * (1 - b) + np.convolve(y, np.hanning(9) / 4, 'same') * b
    s = min(n, int(0.35 * SR))
    y[-s:] *= np.linspace(1, 0, s) ** 1.5
    return y


class Kayit:
    def __init__(self, klasor, sn):
        self.k, self.kuru, self.salon = klasor, np.zeros((2, int((sn + 5) * SR))), np.zeros((2, int((sn + 5) * SR)))

    def koy(self, y, t, guc, yer, salon):
        i = max(0, int(t * SR)); n = min(len(y), self.kuru.shape[1] - i)
        if n <= 0:
            return
        a = (yer + 1) * np.pi / 4
        p = np.array([[np.cos(a)], [np.sin(a)]]) * y[:n] * guc
        self.kuru[:, i:i + n] += p
        self.salon[:, i:i + n] += p * salon

    def nota(self, calgi, m, t, sure, guc, bagli=False, salon=0.5):
        self.koy(ses(self.k, calgi, m, sure, bagli), t + (0 if bagli else R.normal(0, 0.008)), guc * R.uniform(0.93, 1.05), YER[calgi], salon)

    def vur(self, ad, t, guc, hiz=1.0):
        x = yukle(self.k, ad)
        hiz *= R.uniform(0.985, 1.015)
        self.koy(np.interp(np.arange(0, len(x) - 1, hiz), np.arange(len(x)), x), t + R.normal(0, 0.003), guc * R.uniform(0.85, 1.08), YER['vurma'] + (0.18 if ad == 'def_tek' else 0), 0.22)

    def bitir(self, sn, yol):
        # Salon: erken yansımalar ve tizi çabuk sönen kuyruk
        n = int(1.9 * SR); ir = np.zeros((2, n)); t = np.arange(n) / SR
        for k in range(2):
            g = R.normal(0, 1, n); kaba = np.convolve(g, np.hanning(24) / 12, 'same')
            ir[k] = (g * np.exp(-t * 9) * 0.35 + kaba * np.exp(-t * 3.4)) * np.minimum(1, t / 0.012)
            for g0, a in [(0.011, 0.9), (0.019, 0.7), (0.029, 0.55), (0.043, 0.4)]:
                ir[k, int((g0 + k * 0.0023) * SR)] += a * 6
        ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
        u = self.kuru.shape[1] + n; N = 1 << int(np.ceil(np.log2(u)))
        w = np.fft.irfft(np.fft.rfft(self.salon, N) * np.fft.rfft(ir, N), N)[:, :self.kuru.shape[1]]
        y = (self.kuru + w * 0.8)[:, :int((sn + 4.2) * SR)]
        F0 = np.fft.rfft(y, axis=1); f = np.fft.rfftfreq(y.shape[1], 1 / SR)
        y = np.fft.irfft(F0 * (1 / (1 + (38 / np.maximum(f, 1)) ** 4)) * (1 - 0.24 * np.exp(-((np.log2(np.maximum(f, 1) / 3400)) ** 2) * 1.5)) / np.sqrt(1 + (f / 11000) ** 4), y.shape[1], axis=1)
        guc = np.sqrt(np.mean(y ** 2)); y *= 0.125 / guc
        y = np.tanh(y * 1.05) * 0.92
        s = int(2.6 * SR); y[:, -s:] *= np.cos(np.linspace(0, np.pi / 2, s)) ** 2
        os.makedirs(os.path.dirname(yol), exist_ok=True)
        subprocess.run([F, '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '96k', '-map_metadata', '-1', yol], input=y.T.astype(np.float32).tobytes(), check=True)
        print(os.path.basename(yol), '%.0f sn' % (y.shape[1] / SR), '%.0f KB' % (os.path.getsize(yol) / 1024), 'tepe %.2f' % np.abs(y).max())


def symbtr(yol):
    """[(MIDI perde ya da None, süre sekizlik)]; süresi 0 olan süslemeler (perde, 0)."""
    o = []
    for s in open(yol, encoding='utf-8').read().splitlines()[1:]:
        a = s.split('\t'); kod, koma, p, q = a[1], int(a[5]), int(a[6]), int(a[7])
        if kod in ('51', '53', '54', '55') and koma <= 0:
            continue
        o.append((69 + (koma - 305) * 12 / 53 if koma > 0 else None, 8 * p / q if q else 0.0))
    return o


UYUM = {0: 3, 7: 2.2, 3: 1.2, 4: 1.5, 5: 0.2, 8: 0.6, 9: 0.9, 10: -0.4, 2: -0.8, 1: -2.5, 11: -2, 6: -2}


def dem(notalar, t0, t1, adaylar):
    """Bu aralıktaki ezgiye en iyi uyan pes ses."""
    puan = {a: 0.6 if i == 0 else 0 for i, a in enumerate(adaylar)}
    for m, t, s in notalar:
        ort = min(t1, t + s) - max(t0, t)
        if ort > 0:
            for a in adaylar:
                puan[a] += ort * UYUM[int(round(m - a)) % 12]
    return max(puan, key=puan.get)


def cirp(K, calgi, m, t, sure, g):
    """Kanunda uzun ses: önce çınlar, sonra kabarıp sönen bir çırpmayla sürer. Aralıklar ve güç insan eli gibi oynar."""
    if sure < 1.3:
        return
    u, i = t + 0.42, 0
    while u < t + sure - 0.12:
        k = (u - t) / sure
        K.nota(calgi, m + R.normal(0, 0.015), u, 0.2, g * 0.34 * np.sin(np.pi * k) * (1 if i % 2 else 0.72) * R.uniform(0.75, 1.15))
        u += R.uniform(0.105, 0.135); i += 1


def ezgiCal(K, notalar, birim, t0, kisimlar, olcu, vurus, adaylar, mars=False):
    """notalar: [(perde, başlangıç, süre)] sekizlik. kisimlar: [(başlangıç ölçüsü, [(çalgı, güç, sekizli)], doku)]"""
    toplam = max(t + s for _, t, s in notalar)
    kisim = lambda t: [k for k in kisimlar if k[0] * olcu <= t + 1e-6][-1]
    son = {}
    for i, (m, t, s) in enumerate(notalar):
        for calgi, guc, sek in kisim(t)[1]:
            bas = abs((t % olcu)) < 1e-6
            g = guc * (1.08 if bas else 1.0)
            if calgi in UZUN:
                K.nota(calgi, m + sek, t0 + t * birim, s * birim * (0.88 if mars else 1), g, bagli=abs(son.get(calgi, (-9, 0))[0] - t) < 1e-6 and son[calgi][1] != m, salon=0.58)
                son[calgi] = (t + s, m)
            else:
                K.nota(calgi, m + sek, t0 + t * birim, s * birim, g)
                cirp(K, calgi, m + sek, t0 + t * birim, s * birim, g)
    olcuSay = int(round(toplam / olcu))
    m, t, s = notalar[-1]
    for calgi, guc, sek in kisim(t)[1]:  # son ses, bas ve davulla birlikte açılıp kapanır
        K.nota(calgi, m + sek, t0 + toplam * birim, 2.6, guc * 0.9)
    for a in (0, 12):
        K.nota('yayli', dem([(m, 0, 1)], 0, 1, adaylar[:1]) + a, t0 + toplam * birim, 2.8, 0.12)
    K.nota('ud', adaylar[0], t0 + toplam * birim, 2.5, 0.3); K.vur('davul2', t0 + toplam * birim, 0.35)
    for o in range(olcuSay):
        doku, b = kisim(o * olcu)[2], t0 + o * olcu * birim
        for (v0, v1) in [(0, vurus['bol']), (vurus['bol'], olcu)]:
            a = dem(notalar, o * olcu + v0, o * olcu + v1, adaylar)
            if doku >= 1:
                for j, v in enumerate([x for x in vurus['ud'] if v0 <= x < v1]):
                    K.nota('ud', a - (0 if j % 2 == 0 else -7 if (a - 45) < 5 else 5), b + v * birim, 1.2, 0.26 if j == 0 else 0.17)
            if doku >= 2:
                K.nota('trombon' if mars else 'yayli', a + (0 if mars else 0), b + v0 * birim, (v1 - v0) * birim * 0.97, 0.16 if mars else 0.13, salon=0.4)
                K.nota('yayli', a + 12, b + v0 * birim, (v1 - v0) * birim * 0.97, 0.1, salon=0.45)
        if doku >= 1:
            for v, tur, g in vurus['kalip']:
                if doku == 1 and g < 0.5:
                    continue
                if tur == 'dum':
                    K.vur('def_dum', b + v * birim, 0.30 * g)
                    if doku >= 2:
                        K.vur('davul2', b + v * birim, 0.40 * g)
                else:
                    K.vur('trampet' if mars and doku >= 2 else 'def_tek', b + v * birim, (0.13 if mars else 0.12) * g)
        if mars and doku >= 3 and o % 4 == 0:
            K.vur('zil', b, 0.13)


def zamanla(ham, atla=0.0, son=None):
    o, t, sus = [], 0.0, []
    for m, s in ham:
        if s == 0:
            sus.append(m); continue
        if m is not None:
            if sus:  # çarpma: önceki notanın son anına sıkışır
                o.append((sus[-1], t, 0.18)); o.append((m, t + 0.18, s - 0.18))
            else:
                o.append((m, t, s))
        sus = []; t += s
    return [(m, t - atla, s) for m, t, s in o if t >= atla - 1e-6 and (son is None or t < son - 1e-6)]


def zeybek(klasor, dosya, ad, birim, olcu, kisimlar, adaylar, son, agir):
    n = zamanla(symbtr(os.path.join(klasor, dosya)), 0, son)
    k = 2 if agir else 1  # 9/4'te vuruş birimi dörtlük
    v = {'bol': 4 * k, 'ud': [x * k for x in (0, 2, 4, 6, 8)], 'kalip': [(0, 'dum', 1), (2 * k, 'tek', 0.7), (3 * k, 'tek', 0.45), (4 * k, 'dum', 0.85), (6 * k, 'tek', 0.8), (8 * k, 'tek', 0.65)] + ([(7 * k, 'tek', 0.35)] if agir else [])}
    K = Kayit(klasor, son * birim + 2)
    ezgiCal(K, n, birim, 0.5, kisimlar, olcu, v, adaylar)
    K.bitir(son * birim + 1.5, os.path.join(KOK, 'ses', 'muzik', ad + '.mp3'))


def harmandali(k):
    zeybek(k, 'hicaz--zeybek--agiraksak--harmandali--ege.txt', 'harmandali', 0.47, 18, [
        (0, [('kanun', 0.34, 0)], 1), (2, [('klarnet', 0.42, 0)], 1), (4, [('klarnet', 0.40, 0), ('kanun', 0.16, 0)], 2), (6, [('yayli', 0.34, 0), ('kanun', 0.17, 12)], 2), (8, [('klarnet', 0.40, 0), ('yayli', 0.18, 0), ('kanun', 0.14, 0)], 2)
    ], [45, 50, 43], 162, True)


def kavaklar(k):
    zeybek(k, 'segah--turku--aksak--izmirin_kavaklari--.txt', 'izmirin-kavaklari', 0.42, 9, [
        (0, [('kanun', 0.34, 0)], 1), (4, [('klarnet', 0.42, 0)], 1), (10, [('klarnet', 0.40, 0), ('kanun', 0.16, 0)], 2), (16, [('yayli', 0.34, 0), ('kanun', 0.17, 12)], 2), (20, [('klarnet', 0.40, 0), ('yayli', 0.18, 0)], 2)
    ], [43, 48, 50], 216, False)


def kordon(k):
    zeybek(k, 'rast--zeybek--agiraksak--kordon_zeybegi--.txt', 'kordon-zeybegi', 0.33, 18, [
        (0, [('klarnet', 0.42, 0)], 1), (2, [('kanun', 0.34, 0)], 1), (4, [('klarnet', 0.40, 0), ('kanun', 0.16, 0)], 2), (8, [('yayli', 0.34, 0), ('kanun', 0.17, 12)], 2), (12, [('klarnet', 0.40, 0), ('yayli', 0.18, 0), ('kanun', 0.14, 0)], 2)
    ], [43, 48, 50], 252, True)


def hosGelisler(k):
    birim, son = 0.235, 324
    n = zamanla(symbtr(os.path.join(k, 'rehavi--mars--ikizaksak--hos_gelisler--.txt')), 0, son)
    v = {'bol': 6, 'ud': [0, 3, 6, 9], 'kalip': [(0, 'dum', 1), (3, 'tek', 0.8), (5, 'tek', 0.4), (6, 'dum', 0.85), (9, 'tek', 0.8), (10, 'tek', 0.4), (11, 'tek', 0.45)]}
    K = Kayit(k, son * birim + 2)
    ezgiCal(K, n, birim, 0.4, [(0, [('trompet', 0.36, 0), ('klarnet', 0.22, 12)], 2), (6, [('klarnet', 0.40, 0), ('yayli', 0.16, 0)], 1), (11, [('trompet', 0.36, 0), ('yayli', 0.24, 12)], 3), (16, [('klarnet', 0.34, 0), ('yayli', 0.2, 0)], 2), (22, [('trompet', 0.37, 0), ('klarnet', 0.22, 12), ('yayli', 0.18, 0)], 3)],
            12, v, [43, 48, 50], mars=True)
    K.bitir(son * birim + 1.5, os.path.join(KOK, 'ses', 'muzik', 'hos-gelisler-ola.mp3'))


def izmirMarsi(k):
    _ = None
    G = [(64, 2), (69, 2), (67, 1), (65, 1), (64, 1), (62, 1), (64, 1), (62, 1), (60, 1), (59, 1), (57, 4)]
    A = [(57, 2), (64, 1), (64, 1), (64, 1), (64, 1), (64, 1), (64, 1), (65, 1), (64, 1), (62, 1), (65, 1), (64, 4)]
    A2 = [(64, 2)] + A[1:]
    B = [(64, 2), (69, 2), (67, 1), (65, 1), (64, 1), (62, 1), (64, 1), (62, 1), (60, 1), (59, 1), (60, 4)]
    C = [(60, 2), (64, 2), (62, 1), (60, 1), (59, 1), (57, 1), (60, 1), (59, 1), (57, 1), (56, 1), (57, 4)]
    AKOR = {'Am': [45, 57, 60, 64], 'Dm': [50, 57, 62, 65], 'C': [48, 55, 60, 64], 'F': [41, 57, 60, 65], 'G': [43, 55, 59, 62], 'E': [40, 56, 59, 64]}
    g, a, b, c = ['Am', 'F', 'E', 'Am'], ['Am', 'Am', 'Dm', 'Am'], ['Am', 'Dm', 'G', 'C'], ['Am', 'G', 'E', 'Am']
    kl, ky, ya, tr = [('klarnet', 0.40, 12)], [('kanun', 0.32, 12), ('kanun', 0.18, 0)], [('yayli', 0.34, 12), ('kanun', 0.16, 12)], [('trompet', 0.30, 0), ('klarnet', 0.26, 12), ('yayli', 0.2, 12)]
    sira = [(G, g, ky, 0), (A, a, kl, 1), (A2, a, kl, 1), (B, b, ya, 1), (C, c, ya, 1), (B, b, ya, 2), (C, c, ya, 2), (G, g, ky, 1), (A, a, kl + [('kanun', 0.15, 12)], 2), (A2, a, kl + [('kanun', 0.15, 12)], 2), (B, b, tr, 3), (C, c, tr, 3), (B, b, tr, 3), (C, c, tr, 3), (G, g, ky, 1)]
    birim, t0 = 0.29, 0.4
    K = Kayit(k, len(sira) * 16 * birim + 1)
    for no, (ezgi, akor, calgilar, doku) in enumerate(sira):
        b0, t = t0 + no * 16 * birim, 0
        for m, s in ezgi:
            for calgi, guc, sek in calgilar:
                K.nota(calgi, m + sek, b0 + t * birim, s * birim * (0.96 if calgi in UZUN else 1), guc * (1.07 if t % 8 == 0 else 1), bagli=calgi in UZUN and t > 0 and ezgi[max(0, [x for x in range(len(ezgi)) if sum(q[1] for q in ezgi[:x]) == t][0] - 1)][0] != m, salon=0.58)
                if calgi == 'kanun' and sek == 12 and s >= 4:
                    cirp(K, 'kanun', m + 12, b0 + t * birim, s * birim + 0.3, 0.3)
            t += s
        for i, ad in enumerate(akor):
            n, o = AKOR[ad], b0 + i * 4 * birim
            for j in range(4):
                if j % 2 == 0:
                    K.nota('ud', n[0] + (7 if j else 0), o + j * birim, 1.0, 0.27 if j == 0 else 0.18)
                K.nota('ud', n[1 + j % 3], o + j * birim + 0.01, 0.8, 0.12)
            if doku >= 2:
                for m in n[1:]:
                    K.nota('yayli', m, o, 4 * birim * 0.98, 0.075, salon=0.45)
            if doku >= 3:
                K.nota('trombon', n[0], o, 1.8 * birim, 0.2); K.nota('trombon', n[0] + 7, o + 2 * birim, 1.8 * birim, 0.16)
            if doku >= 1:
                for v, ad2, g2 in [(0, 'davul2', 0.34), (2, 'davul2', 0.2), (1, 'def_tek', 0.09), (3, 'def_tek', 0.10)] + ([(j * 0.5, 'trampet', 0.05 + 0.05 * (j % 2 == 0)) for j in range(2, 8)] if doku >= 3 and i == 3 else [(1, 'trampet', 0.09), (3, 'trampet', 0.1), (3.5, 'trampet', 0.05)] if doku >= 3 else []):
                    K.vur(ad2, o + v * birim, g2)
        if doku >= 3 and no in (10, 12):
            K.vur('zil', b0, 0.14)
    for m, calgi, g2 in [(45, 'ud', 0.3), (69, 'kanun', 0.3), (57, 'yayli', 0.14), (64, 'yayli', 0.1), (69, 'yayli', 0.14)]:
        K.nota(calgi, m, t0 + len(sira) * 16 * birim, 2.6, g2)
    K.bitir(len(sira) * 16 * birim + 1.5, os.path.join(KOK, 'ses', 'muzik', 'izmir-marsi.mp3'))


PARCA = {'izmir-marsi': izmirMarsi, 'harmandali': harmandali, 'izmirin-kavaklari': kavaklar, 'kordon-zeybegi': kordon, 'hos-gelisler-ola': hosGelisler}
if __name__ == '__main__':
    for ad in sys.argv[2:] or PARCA:
        PARCA[ad](sys.argv[1])
