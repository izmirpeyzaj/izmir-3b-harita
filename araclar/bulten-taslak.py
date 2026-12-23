"""Haftalık bülteni listmonk'ta TASLAK kampanya olarak açar.

  python araclar/bulten-taslak.py CIKTI              kuru çalıştırma: ağa çıkmaz, ne olacağını gösterir
  python araclar/bulten-taslak.py CIKTI --olustur    taslağı açar

Bu betik e-posta göndermez, kampanya başlatmaz, zamanlamaz; gönderme kararı listmonk panelinde verilir.

CIKTI (araclar/bulten.py'nin yazdığı) şunlardan biri olabilir:
  - .html (yanında aynı adla .txt varsa düz metin sürümü olarak alınır)
  - içinde tek bir .html bulunan klasör
  - {"konu", "html", "duz", "hafta"} alanlı .json (yalnız html zorunlu)
Konu: --konu, yoksa JSON'daki "konu", yoksa <title>.
Hafta: --hafta, yoksa JSON'daki "hafta", yoksa dosya adındaki 2026-W52 ya da 2026-12-23, yoksa bu hafta.
İçerikteki {{ UnsubscribeURL }} ayrılma bağlantısı olur; yoksa alta ayrılma satırı eklenir.
Öteki bütün "{{" işaretleri etkisizleştirilir, çünkü listmonk içeriği şablon olarak çalıştırır.

Ortam değişkenleri: LISTMONK_SITELER_API_KEY, IZMIR_BULTEN_GONDEREN, IZMIR_BULTEN_SABLON (isteğe bağlı)
"""
import argparse
import datetime
import html
import json
import os
import re
import sys
import urllib.error
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

ADRES = 'https://bulten.oncu.cc'
KULLANICI = 'siteler'
ANAHTAR_ADI = 'LISTMONK_SITELER_API_KEY'
LISTE = 39                                   # yalnız izmir.cloud listesi; bilerek ayarlanamaz
AYRIL = '{{ UnsubscribeURL }}'


class Dur(Exception):
    pass


# ---------- içerik ----------
class _Metin(HTMLParser):
    """HTML'den <title> ve okunur düz metin."""
    BLOK = {'p', 'div', 'br', 'li', 'tr', 'h1', 'h2', 'h3', 'h4', 'table', 'section', 'ul', 'ol'}

    def __init__(self):
        super().__init__()
        self.p, self.gizli, self.bag, self.baslik, self.baslikta = [], 0, [], '', False

    def handle_starttag(self, ad, oz):
        if ad == 'title':
            self.baslikta = True
        elif ad in ('style', 'script'):
            self.gizli += 1
        elif ad == 'a':
            self.bag.append(dict(oz).get('href') or '')
        if ad in self.BLOK:
            self.p.append('\n')

    def handle_endtag(self, ad):
        if ad == 'title':
            self.baslikta = False
        elif ad in ('style', 'script'):
            self.gizli = max(0, self.gizli - 1)
        elif ad == 'a' and self.bag:
            b = self.bag.pop()
            if b.startswith('http') or _AYRIL.fullmatch(b):
                self.p.append(f' ({b})')
        if ad in self.BLOK:
            self.p.append('\n')

    def handle_data(self, v):
        if self.baslikta:
            self.baslik += v
        elif not self.gizli:
            self.p.append(re.sub(r'\s+', ' ', v))

    def metin(self):
        t = re.sub(r' *\n *', '\n', ''.join(self.p))
        return re.sub(r'\n{3,}', '\n\n', t).strip()


_AYRIL = re.compile(r'\{\{\s*UnsubscribeURL\s*\}\}')


def _etkisiz(metin, suslu, at):
    """Ayrılma şablonu dışındaki şablon açılışlarını ve listmonk'un @TrackLink ekini bozar."""
    def boz(p):
        p = re.sub(r'\{(?=\{)', suslu, p)
        return p.replace('@TrackLink', at + 'TrackLink')
    *bas, son = _AYRIL.split(metin)
    # Şablonun hemen önündeki "{" onunla birleşip yeni bir açılış oluşturmasın.
    bas = [p[:-1] + suslu if p.endswith('{') else p for p in bas]
    return AYRIL.join(boz(p) for p in (*bas, son))


def html_etkisiz(metin):
    # Her "{"den sonra yine "{" geliyorsa ilki HTML koduna döner; okur aynı şeyi görür.
    return _etkisiz(metin, '&#123;', '&#64;')


def duz_etkisiz(metin):
    return _etkisiz(metin, '{ ', '@ ')


def hafta_bul(deger, ne='--hafta'):
    m = re.fullmatch(r'(\d{4})-?W(\d{2})', deger.strip(), re.I)
    try:
        if m:
            datetime.date.fromisocalendar(int(m[1]), int(m[2]), 1)
            return f'{m[1]}-W{m[2]}'
        y, h, _ = datetime.date.fromisoformat(deger.strip()).isocalendar()
        return f'{y}-W{h:02d}'
    except ValueError:
        raise Dur(f'{ne} 2026-W52 ya da 2026-12-23 biçiminde olmalı') from None


def icerik_oku(yol, konu=None, hafta=None, bugun=None):
    yol = Path(yol)
    if yol.is_dir():
        adaylar = sorted(yol.glob('*.html'))
        if len(adaylar) != 1:
            raise Dur(f'{yol} içinde tek bir .html olmalı ({len(adaylar)} var); dosyayı doğrudan verin')
        yol = adaylar[0]
    v, duz = {}, ''
    try:
        govde = yol.read_text(encoding='utf-8-sig')
        if yol.suffix.lower() == '.json':
            v = json.loads(govde)
            if not isinstance(v, dict) or any(not isinstance(v.get(a, ''), str) for a in ('konu', 'html', 'duz', 'hafta')):
                raise Dur('JSON bir nesne, "konu", "html", "duz" ve "hafta" metin olmalı')
            govde, duz = v.get('html', ''), v.get('duz', '')
        elif yol.with_suffix('.txt').exists():
            duz = yol.with_suffix('.txt').read_text(encoding='utf-8-sig')
    except (OSError, ValueError) as h:
        raise Dur(f'Bülten dosyası okunamadı: {h}') from None
    c = _Metin()
    c.feed(govde)
    c.close()
    if not c.metin():
        raise Dur('Bülten boş')
    konu = ' '.join((konu or v.get('konu') or c.baslik).split())
    if not konu:
        raise Dur('Konu yok; --konu ile verin')
    if len(konu) > 200 or not konu.isprintable():
        raise Dur('Konu 200 harfi aşmamalı ve görünmez işaret içermemeli')
    if not hafta:
        m = re.search(r'\d{4}-?W\d{2}(?!\d)|\d{4}-\d{2}-\d{2}', yol.stem, re.I)
        hafta = v.get('hafta') or (m and m[0]) or (bugun or datetime.date.today()).isoformat()
    return konu, govde, duz or c.metin(), hafta_bul(hafta)


def gonderen_dogrula(g):
    if not g:
        raise Dur('Gönderen yok: --gonderen "İzmir Haritası <ad@alan>" ya da IZMIR_BULTEN_GONDEREN verin. '
                  "Boş bırakılırsa listmonk başka bir markanın adresini kullanırdı.")
    g = g.strip()
    m = re.fullmatch(r'(?:[^<>{}"@]+ <([^<>\s]+)>|([^<>\s]+))', g)
    adres = m and (m[1] or m[2])
    if not adres or not g.isprintable() or not re.fullmatch(r'[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+', adres):
        raise Dur('Gönderen "Ad <adres@alan>" ya da "adres@alan" biçiminde olmalı')
    return g, adres.rpartition('@')[2].lower()


def kampanya(konu, govde, duz, hafta, gonderen, sablon=None):
    govde, duz = html_etkisiz(govde), duz_etkisiz(duz)
    if AYRIL not in govde:
        alt = ('<p style="max-width:600px;margin:0 auto;padding:20px 16px;font:13px/1.5 Segoe UI,Arial,sans-serif;'
               'color:#555f6c">Bu e-postayı izmir.cloud bültenine üye olduğunuz için aldınız. '
               f'<a href="{AYRIL}">Bültenden ayrıl</a></p>')
        # lower() kullanılmaz: "İ" küçülünce iki işaret olur, yer kayar.
        y = [m.start() for m in re.finditer(r'</body\s*>', govde, re.I)] or [len(govde)]
        govde = govde[:y[-1]] + alt + govde[y[-1]:]
    if AYRIL not in duz:
        duz = duz.rstrip() + f'\n\n--\nBültenden ayrılmak için: {AYRIL}\n'
    k = {'name': f'izmir.cloud haftalık {hafta}', 'subject': duz_etkisiz(konu), 'lists': [LISTE],
         'from_email': gonderen, 'type': 'regular', 'content_type': 'html', 'messenger': 'email',
         'body': govde, 'altbody': duz, 'tags': ['izmir-cloud', etiket(hafta)]}
    if sablon:
        k['template_id'] = sablon
    return k


def etiket(hafta):
    return f'izmir-cloud-{hafta.lower()}'


# ---------- listmonk ----------
class _YonlendirmeYok(urllib.request.HTTPRedirectHandler):
    """Yönlendirme izlenmez; anahtar başka bir adrese gitmesin."""
    def redirect_request(self, *a):
        return None


def anahtar_oku():
    d = os.environ.get(ANAHTAR_ADI)
    if not d and sys.platform == 'win32':     # değişken, terminal açıldıktan sonra eklenmiş olabilir
        import winreg
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as k:
                d = winreg.QueryValueEx(k, ANAHTAR_ADI)[0]
        except OSError:
            pass
    d = (d or '').strip()
    if not d:
        raise Dur(f'{ANAHTAR_ADI} ortam değişkeni yok')
    if not d.isascii() or not d.isprintable():
        raise Dur(f'{ANAHTAR_ADI} beklenmeyen işaret içeriyor')
    return d


class Listmonk:
    def __init__(self, anahtar, adres=ADRES):
        self._yetki, self.adres = f'token {KULLANICI}:{anahtar}', adres
        self.ac = urllib.request.build_opener(_YonlendirmeYok).open

    def _istek(self, yol, govde=None):
        r = urllib.request.Request(self.adres + yol, method='GET' if govde is None else 'POST',
                                   data=None if govde is None else json.dumps(govde).encode(),
                                   headers={'Authorization': self._yetki, 'Content-Type': 'application/json',
                                            'User-Agent': 'izmir-bulten-taslak'})
        try:
            with self.ac(r, timeout=30) as y:
                return json.loads(y.read())['data']
        except urllib.error.HTTPError as h:
            try:
                ileti = str(json.loads(h.read())['message'])[:300]
            except Exception:
                ileti = ''
            raise Dur(f'listmonk {h.code} döndürdü. {ileti}'.strip()) from None
        except (OSError, ValueError, KeyError, TypeError) as h:
            ek = '' if govde is None else ' Taslak açılmış olabilir; yeniden denemeden önce panele bakın.'
            raise Dur(f'listmonk yanıtı alınamadı ({type(h).__name__}).{ek}') from None

    def ayni_hafta(self, ad, etk):
        d = self._istek('/api/campaigns?per_page=all&no_body=true')
        try:
            s = d['results'] or []
            if d.get('total', len(s)) > len(s):
                raise Dur('listmonk kampanya listesini eksik verdi; aynı haftanın taslağı var mı bilinemiyor')
            return next((c for c in s if c['name'] == ad or etk in [t.lower() for t in c.get('tags') or []]), None)
        except (KeyError, TypeError, AttributeError):
            raise Dur('listmonk beklenmeyen bir kampanya listesi döndürdü') from None

    def taslak_ac(self, k):
        return self._istek('/api/campaigns', k)


def main(arg=None, adres=ADRES, anahtar=anahtar_oku):
    p = argparse.ArgumentParser(description="Haftalık bülteni listmonk'ta taslak olarak açar; göndermez.")
    p.add_argument('cikti', help='araclar/bulten.py çıktısı (.html, .json ya da klasör)')
    p.add_argument('--olustur', action='store_true', help='taslağı gerçekten aç (yoksa kuru çalıştırma)')
    p.add_argument('--konu')
    p.add_argument('--hafta', help='2026-W52 ya da o haftadan bir gün')
    p.add_argument('--gonderen', default=os.environ.get('IZMIR_BULTEN_GONDEREN'), help='"Ad <adres@alan>"')
    p.add_argument('--sablon', default=os.environ.get('IZMIR_BULTEN_SABLON'), help='listmonk şablon numarası')
    p.add_argument('--onizleme', help="listmonk'a gidecek HTML'i bu dosyaya yaz")
    a = p.parse_args(arg)
    try:
        if a.sablon and not re.fullmatch(r'[1-9][0-9]{0,8}', str(a.sablon)):
            raise Dur('Şablon numarası pozitif bir sayı olmalı')
        gonderen, alan = gonderen_dogrula(a.gonderen)
        konu, govde, duz, hafta = icerik_oku(a.cikti, a.konu, a.hafta)
        k = kampanya(konu, govde, duz, hafta, gonderen, int(a.sablon) if a.sablon else None)
        print(f"Kampanya: {k['name']}\nKonu    : {k['subject']}\nGönderen: {gonderen}\n"
              f"Liste   : {LISTE}\nŞablon  : {a.sablon or 'listmonk varsayılanı'}")
        if alan != 'izmir.cloud':
            print(f'DİKKAT: Gönderen alan adı {alan}, izmir.cloud değil.')
        if not a.sablon:
            print('DİKKAT: Şablon verilmedi; listmonk varsayılanı başka bir markanın görünümü olabilir. '
                  'Panelde önizleyin ya da --sablon verin.')
        if a.onizleme:
            Path(a.onizleme).write_text(k['body'], encoding='utf-8')
            print(f'Önizleme: {a.onizleme}')
        if not a.olustur:
            print(f"\n{k['altbody']}\nKURU ÇALIŞTIRMA: listmonk'a bağlanılmadı. Taslağı açmak için --olustur ekleyin.")
            return 0
        lm = Listmonk(anahtar(), adres)
        eski = lm.ayni_hafta(k['name'], etiket(hafta))
        if eski:
            raise Dur(f"{hafta} için kampanya zaten var: \"{eski['name']}\" (no {eski.get('id')}, durum "
                      f"{eski.get('status')}). Yenisini istiyorsanız önce panelden onu silin.")
        y = lm.taslak_ac(k)
        if not isinstance(y, dict) or y.get('status') != 'draft' or \
                [x.get('id') for x in y.get('lists') or []] != [LISTE]:
            raise Dur(f'Kampanya açıldı ama beklenen taslak değil; hemen panele bakın: {adres}/admin/campaigns')
        print(f"\nTaslak açıldı: {adres}/admin/campaigns/{y.get('id')}\n"
              'Hiçbir e-posta gönderilmedi. Panelde önizleyin; göndermeye orada siz karar verin.')
        return 0
    except Dur as h:
        print(f'Durduruldu: {h}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    for akis in (sys.stdout, sys.stderr):
        akis.reconfigure(encoding='utf-8')
    sys.exit(main())
