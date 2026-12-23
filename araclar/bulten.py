"""Haftalık İzmir bültenini hazırlar: HTML e-posta ve düz metin. Hiçbir şey göndermez.

  python araclar/bulten.py                          bugünden başlayan 7 gün, canlı açık veriyle
  python araclar/bulten.py --tarih 2026-12-24       başlangıç gününü seç
  python araclar/bulten.py --dosya veri.json        ağa çıkmadan, kaydedilmiş yanıtla
  python araclar/bulten.py --cikti D:/bulten        çıktı klasörü (varsayılan: bulunduğunuz klasör)

Çıktı (UTF-8), hafta başlangıç gününün ISO haftasıdır:
  bulten-2026-W52.html   konu <title> içinde; araclar/bulten-taslak.py bunu okur
  bulten-2026-W52.txt    aynı içeriğin düz metni
Ayrılma bağlantısının yerinde listmonk'un {{ UnsubscribeURL }} işareti durur.

Veri: İzmir Büyükşehir Belediyesi Açık Veri Portalı, Kültür ve Sanat Etkinlikleri (CC BY 4.0) ve js/etkinlik.js içindeki
yıllık takvim. Dışarıdan gelen her metin HTML için kaçışlanır; bağlantılar sabit adres ve denetlenmiş kimlikten kurulur.
O hafta yazacak bir şey yoksa dosya üretilmez, çıkış kodu 1 olur. Yalnız standart kütüphane kullanılır.
"""
import argparse
import datetime as dt
import html
import json
import re
import sys
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

VERI = 'https://acikveriwapi.izmir.bel.tr/KulturSanat/EtkinlikleriGetir'
ETKINLIK = 'https://kultursanat.izmir.bel.tr/event/etkinlik/'
SITE = 'https://izmir.cloud/'
AYRIL = '{{ UnsubscribeURL }}'
AYLAR = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split()
GUNLER = 'Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi Pazar'.split()
IZMIR = dt.timezone(dt.timedelta(hours=3))


class Duz(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parca, self.gizli = [], 0

    def handle_starttag(self, ad, oz):
        if ad in ('style', 'script'):
            self.gizli += 1
        self.parca.append(' ' if ad in ('p', 'br', 'div', 'li') else '')

    def handle_endtag(self, ad):
        if ad in ('style', 'script'):
            self.gizli = max(0, self.gizli - 1)

    def handle_data(self, v):
        if not self.gizli:
            self.parca.append(v)


def duz_yazi(h):
    a = Duz()
    a.feed(str(h or '')[:20000])
    a.close()
    return ' '.join(''.join(a.parca).split())


def kisalt(s, n):
    s = ' '.join(str(s or '').split())
    return s if len(s) <= n else (s[:n - 1].rsplit(' ', 1)[0]) + '…'


def zaman(s):
    try:
        return dt.datetime.fromisoformat(str(s)[:16])
    except ValueError:
        return None


def etkinlikler(ham):
    if not isinstance(ham, list):
        raise SystemExit('Etkinlik servisi beklenmeyen bir yanıt verdi; bülten hazırlanmadı.')
    liste = []
    for h in ham[:300]:
        if not isinstance(h, dict):
            continue
        ad, bas = kisalt(h.get('ad'), 160), zaman(h.get('sonrakiSeansBaslangic'))
        if not ad or not bas:
            continue
        kisa = str(h.get('kisaAciklama') or '')
        yer = re.search(r'^\s*yer\s*:\s*(.+)$', kisa, re.I | re.M)
        kimlik = str(h.get('id') or '')
        liste.append({
            'ad': ad, 'bas': bas, 'bit': zaman(h.get('sonrakiSeansBitis')) or bas,
            'yer': kisalt(yer[1], 110) if yer else '', 'anlat': kisalt(duz_yazi(h.get('aciklama')), 170),
            'adres': ETKINLIK + kimlik if re.fullmatch(r'[\w-]{1,60}', kimlik, re.A) else 'https://kultursanat.izmir.bel.tr/',
        })
    return sorted(liste, key=lambda e: e['bas'])


def gun_yaz(g):
    return f'{g.day} {AYLAR[g.month - 1]}'


def aralik_yaz(a, b):
    return f'{a.day}–{gun_yaz(b)}' if a.month == b.month else f'{gun_yaz(a)} – {gun_yaz(b)}'


def takvimden(bas, son):
    """Yıllık takvimde günü kesin olup bu haftaya düşenler."""
    kaynak = (Path(__file__).resolve().parent.parent / 'js' / 'etkinlik.js').read_text(encoding='utf-8')
    liste = []
    for t in json.loads(re.search(r'/\*TAKVIM\*/(\[.*?\])/\*TAKVIM\*/', kaynak, re.S)[1]):
        if t.get('gun'):
            adaylar = [(dt.date.fromisoformat(f'{y}-{t["gun"]}'),) * 2 for y in (bas.year, son.year)]
        elif t.get('tarih'):
            adaylar = [tuple(map(dt.date.fromisoformat, t['tarih']))]
        else:
            continue
        uyan = next((a for a in adaylar if a[0] <= son and a[1] >= bas), None)
        if uyan:
            liste.append({**t, 'bas': uyan[0], 'bit': uyan[1]})
    return sorted(liste, key=lambda t: t['bas'])


def derle(liste, bas):
    son = bas + dt.timedelta(days=6)
    hafta = [e for e in liste if bas <= e['bas'].date() <= son]
    suren = sorted((e for e in liste if e['bas'].date() < bas <= e['bit'].date()), key=lambda e: e['bit'])[:5]
    ozel = takvimden(bas, son)
    if not (hafta or suren or ozel):
        return None
    k = html.escape
    aralik = aralik_yaz(bas, son)
    konu = f"İzmir'de bu hafta: {aralik}"
    selam = 'Selam İzmirli, çayını koy, gevreğini böl.'
    giris = f'{aralik} arasında başlayan {len(hafta)} etkinlik bulduk.' if hafta else 'Bu hafta başlayan yeni etkinlik görünmüyor; süren işler ve takvim aşağıda.'
    h, d = [], [konu, '', selam, giris]

    def baslik(yazi):
        h.append(f'<h2 style="margin:28px 0 0;padding-bottom:6px;border-bottom:2px solid #14263f;font:700 20px/1.3 Georgia,serif;color:#14263f">{k(yazi)}</h2>')
        d.extend(['', yazi, '-' * len(yazi)])

    def satir(sol, ad, adres, alt, anlat=''):
        h.append('<p style="margin:14px 0 0;font:400 15px/1.5 Arial,sans-serif;color:#14263f">'
                 f'<b style="color:#a8412a">{k(sol)}</b> &nbsp;<a href="{k(adres)}" style="color:#14263f;font-weight:700">{k(ad)}</a>'
                 + (f'<br><span style="color:#555f6c">{k(alt)}</span>' if alt else '') + (f'<br>{k(anlat)}' if anlat else '') + '</p>')
        d.extend(['', f'{sol}  {ad}'] + [f'  {x}' for x in (alt, anlat, adres) if x])

    if ozel:
        baslik('Bu haftanın İzmir günü')
        for t in ozel:
            satir(gun_yaz(t['bas']) if t['bas'] == t['bit'] else aralik_yaz(t['bas'], t['bit']), t['ad'], t['kaynak'], t['nerede'], t['anlat'])
    gun = None
    for e in hafta:
        if e['bas'].date() != gun:
            gun = e['bas'].date()
            baslik(f'{GUNLER[gun.weekday()]}, {gun_yaz(gun)}')
        satir(e['bas'].strftime('%H.%M'), e['ad'], e['adres'], e['yer'], e['anlat'])
    if suren:
        baslik('Kaçırmadan: devam edenler')
        for e in suren:
            satir(f"{gun_yaz(e['bit'])} tarihine dek", e['ad'], e['adres'], e['yer'])

    kaynak = 'Etkinlik verisi: İzmir Büyükşehir Belediyesi Açık Veri Portalı (CC BY 4.0), kısaltılarak kullanıldı. Program değişebilir; gitmeden önce doğrulayın.'
    neden = 'Bu e-posta, izmir.cloud bültenine üye olup adresinizi onayladığınız için geldi.'
    d += ['', 'Haftaya yine bir gevrek molasında görüşürüz.', '', 'Haritada gez: ' + SITE, 'Ne kadar İzmirlisin? ' + SITE + '#test', '', '--', kaynak, neden, 'Ayrılmak için: ' + AYRIL, '']
    govde = f'''<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{k(konu)}</title>
</head>
<body style="margin:0;padding:0;background:#eee6d6">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eee6d6"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fffdf7">
<tr><td style="padding:26px 28px;background:#14263f;color:#f8f3e8">
<h1 style="margin:0;font:400 34px/1.2 Georgia,serif;color:#f8f3e8">İzmir'de bu hafta</h1>
<p style="margin:6px 0 0;font:400 16px/1.4 Arial,sans-serif;color:#f3c9a4">{k(aralik)}</p>
</td></tr>
<tr><td style="padding:22px 28px 28px">
<p style="margin:0;font:400 16px/1.5 Arial,sans-serif;color:#14263f">{k(selam)} {k(giris)}</p>
{chr(10).join(h)}
<p style="margin:30px 0 0;font:400 16px/1.5 Arial,sans-serif;color:#14263f">Haftaya yine bir gevrek molasında görüşürüz.</p>
<p style="margin:18px 0 0;font:700 15px/1.4 Arial,sans-serif"><a href="{SITE}" style="display:inline-block;padding:12px 18px;background:#a8412a;color:#ffffff;text-decoration:none">İzmir'i haritada gez</a> &nbsp; <a href="{SITE}#test" style="color:#a8412a">Ne kadar İzmirlisin?</a></p>
</td></tr>
<tr><td style="padding:16px 28px 22px;background:#f8f3e8;font:400 12.5px/1.5 Arial,sans-serif;color:#555f6c">{k(kaynak)}<br><br>{k(neden)} <a href="{AYRIL}" style="color:#14263f">Listeden ayrıl</a></td></tr>
</table>
</td></tr></table>
</body>
</html>
'''
    return govde, '\n'.join(d)


def main():
    a = argparse.ArgumentParser(description='Haftalık İzmir bültenini dosyaya yazar; göndermez.')
    a.add_argument('--tarih', type=dt.date.fromisoformat, default=dt.datetime.now(IZMIR).date())
    a.add_argument('--dosya', type=Path)
    a.add_argument('--cikti', type=Path, default=Path('.'))
    s = a.parse_args()
    try:
        if s.dosya:
            ham = json.loads(s.dosya.read_text(encoding='utf-8-sig'))
        else:
            with urllib.request.urlopen(urllib.request.Request(VERI, headers={'Accept': 'application/json'}), timeout=20) as y:
                ham = json.loads(y.read(20_000_000))
    except (OSError, ValueError) as h:
        raise SystemExit(f'Etkinlik verisi alınamadı ({h}); bülten hazırlanmadı.')
    sonuc = derle(etkinlikler(ham), s.tarih)
    if not sonuc:
        raise SystemExit('Bu hafta için yazılacak etkinlik yok; bülten hazırlanmadı.')
    y, w, _ = s.tarih.isocalendar()
    s.cikti.mkdir(parents=True, exist_ok=True)
    for uzanti, icerik in zip(('.html', '.txt'), sonuc):
        yol = s.cikti / f'bulten-{y}-W{w:02d}{uzanti}'
        yol.write_text(icerik, encoding='utf-8', newline='\n')
        print(yol)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
    main()
