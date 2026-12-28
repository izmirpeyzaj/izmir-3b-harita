# -*- coding: utf-8 -*-
"""Hikâyesi olmayan yerlerin açıklamalarını Cartesia ile seslendirir: ses/rehber/<id>.mp3.
Kullanım: node araclar/rehber_metin.js ... metin.json; python araclar/rehber_aciklama_sesi.py metin.json [--dene]
Metni değişmeyen kayıt yeniden alınmaz (araclar/rehber_sesleri.json metnin özetini tutar).
Anahtar CARTESIA_API_KEY ortam değişkeninden okunur, hiçbir yere yazılmaz."""
import concurrent.futures as cf, hashlib, json, os, re, sys, threading, time, urllib.error, urllib.request as r

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SES, MODEL = 'beb3d5b7-b6ce-48e8-a8f5-bc7bd1e1effc', 'sonic-3.6-2026-08-27'  # natalie tr
OZET = os.path.join(KOK, 'araclar', 'rehber_sesleri.json')
BIR = ' birinci ikinci üçüncü dördüncü beşinci altıncı yedinci sekizinci dokuzuncu'.split(' ')
BIRLER = ' bir iki üç dört beş altı yedi sekiz dokuz'.split(' ')
ONLAR = ' on yirmi otuz kırk elli altmış yetmiş seksen doksan'.split(' ')
ONUNCU = ' onuncu yirminci otuzuncu kırkıncı ellinci altmışıncı yetmişinci sekseninci doksanıncı'.split(' ')
ROMA = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5, 'VI': 6, 'VII': 7, 'VIII': 8, 'IX': 9, 'X': 10}
KISA = {'MÖ': 'milattan önce', 'MS': 'milattan sonra', 'TCG': 'tecege', 'TCDD': 'tecedede', 'AVM': 'aveme', 'DJ': 'dicey', 'GYO': 'geyeo',
        'DYO': 'deyeo', 'EGS': 'egeese', 'AŞ': 'anonim şirketi', 'AB': 'Avrupa Birliği', 'VIP': 'vi ay pi', 'DNA': 'de en a', 'FM': 'efem',
        'IMAX': 'aymaks', 'IKEA': 'ikea', 'TCONCEPT': 'ti konsept', 'NAR-KOOP': 'narkoop'}
# Türkçe yazıldığı gibi okununca bozulan yabancı adlar, söylendiği gibi yazılır
AD = {'St. Jean': 'Senjan', 'John Turtle Wood': 'Con Törtıl Vud', 'British Museum': 'Britiş Müzyum', 'Khersiphron': 'Kersifron', 'Theodora': 'Teodora'}


def sirali(n):
    if n == 100:
        return 'yüzüncü'
    if n > 100:
        return str(n) + '.'
    return (ONLAR[n // 10] + ' ' + BIR[n % 10]).strip() if n % 10 else ONUNCU[n // 10]


def okunus(m):
    m = re.sub(r'(?<!\d)(\d{1,3})\.(\d{3})(?!\d)', r'\1\2', m)                      # 2.500 -> 2500
    m = re.sub(r"(?<!\d)0?(\d{1,2})\.00(?!\d)", r'\1', m)                           # 23.00 -> 23
    m = re.sub(r'(\d{2})(\d{2})\s?[-–]\s?(\d{2})(?!\d)', r'\1\2 ile \1\3', m)      # 1591-92
    m = re.sub(r'(\d)\s?[-–]\s?(\d)', r'\1 ile \2', m)
    m = re.sub(r'(?<![\d,.])(\d+),(\d0)(?!\d)', r'\1 virgül \2', m)               # 55,10 -> 55 virgül 10 (ses sondaki sıfırı yutup "virgül bir" diyor)
    m = re.sub(r'(\d+)/(\d+)', r'\1 taksim \2', m)
    m = re.sub(r'(\w)–(\w)', r'\1, \2', m).replace(' & ', ' ve ')
    m = re.sub(r'\b([IVX]+)\. (?=\w)', lambda q: sirali(ROMA[q[1]]) + ' ' if q[1] in ROMA else q[0], m)
    m = re.sub(r"(?<![\d.,'])(?<!taksim )(\d{1,3})\. (?=[a-zçğıöşüA-ZÇĞİÖŞÜ])", lambda q: sirali(int(q[1])) + ' ', m)
    for k, v in KISA.items():
        m = re.sub(r'(?<!\w)' + k + r"(?!\w)'?", v, m)
    for k, v in AD.items():
        m = m.replace(k, v)
    return m


def anahtar(ad='CARTESIA_API_KEY'):
    if os.environ.get(ad):
        return os.environ[ad]
    import winreg
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as k:
        return winreg.QueryValueEx(k, ad)[0]


def main(yol, dene):
    metin = json.load(open(yol, encoding='utf-8'))
    ozet = json.load(open(OZET, encoding='utf-8')) if os.path.exists(OZET) else {}
    is_ = []
    for k, m in metin.items():
        o = okunus(m); h = hashlib.sha256((SES + MODEL + o).encode()).hexdigest()[:16]
        d = os.path.join(KOK, 'ses', 'rehber', k + '.mp3')
        if ozet.get(k) != h or not os.path.exists(d):
            is_.append((k, o, h, d))
    print(len(is_), 'kayıt,', sum(len(q[1]) for q in is_), 'harf', flush=True)
    if dene:
        for k, m in metin.items():
            a, b = m.split(), okunus(m).split()
            if a != b:
                print(k, '|', ' '.join(q for q in b if q not in a))
        return
    ank, dur, kilit = anahtar(), threading.Event(), threading.Lock()

    def al(q):
        k, m, h, d = q
        for deneme in range(6):
            if dur.is_set():
                return k, 'atlandı'
            g = json.dumps({'model_id': MODEL, 'transcript': m, 'voice': {'mode': 'id', 'id': SES}, 'language': 'tr',
                            'output_format': {'container': 'mp3', 'sample_rate': 44100, 'bit_rate': 64000}}).encode()
            try:
                b = r.urlopen(r.Request('https://api.cartesia.ai/tts/bytes', data=g, headers={
                    'Authorization': 'Bearer ' + ank, 'Cartesia-Version': '2026-08-14', 'Content-Type': 'application/json', 'User-Agent': 'python'}), timeout=120).read()
            except urllib.error.HTTPError as e:
                s = e.read()[:200].decode('utf-8', 'replace')
                if e.code in (429, 500, 502, 503, 504):
                    time.sleep(3 * (deneme + 1)); continue
                dur.set()
                return k, 'HATA %d %s' % (e.code, s)
            except OSError:
                time.sleep(3 * (deneme + 1)); continue
            sn = len(b) * 8 / 64000
            if not 8 < len(m) / sn < 24:  # yarım ya da takılmış kayıt
                continue
            open(d, 'wb').write(b)
            with kilit:
                ozet[k] = h
                json.dump(ozet, open(OZET, 'w', encoding='utf-8'), ensure_ascii=False, indent=0, sort_keys=True)
            return k, '%.1f sn' % sn
        return k, 'ALINAMADI'

    with cf.ThreadPoolExecutor(3) as h:
        for i, (k, s) in enumerate(h.map(al, is_)):
            if not s.endswith('sn') or i % 20 == 0:
                print(i + 1, k, s, flush=True)
    print('bitti:', sum(1 for q in is_ if ozet.get(q[0]) == q[2]), '/', len(is_), flush=True)


if __name__ == '__main__':
    main(sys.argv[1], '--dene' in sys.argv)
