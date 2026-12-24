"""Siteyi denetler ve değişen dosyaları izmir.cloud'a yükler. GitHub kendisi çalıştırır (.github/workflows/yayin.yml).

  python araclar/yayinla.py --denetle   yalnız denetler, hiçbir yere bağlanmaz
  python araclar/yayinla.py             denetler, yükler, canlıyı doğrular

Yükleme şu ortam değişkenlerini ister: YAYIN_KULLANICI, YAYIN_SIFRE.
İsteğe bağlı: YAYIN_PANEL, YAYIN_SITE, YAYIN_KOK (paneldeki klasör).
Sunucudaki hiçbir dosyayı silmez.
"""
import base64
import http.client
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
TEK = ['index.html', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml']
KLASOR = ['css', 'js', 'gorsel', 'ses', 'vendor']
# Yalnız geliştirme için duran, sayfanın yüklemediği dosyalar
ATLA = ('vendor/addons/', 'vendor/three.module.min.js')
ANAHTAR = re.compile(rb'sk_[a-f0-9]{30,}|sk-[A-Za-z0-9_-]{30,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}'
                     rb'|github_pat_\w{20,}|BEGIN [A-Z ]*PRIVATE KEY')


def git(*a):
    return subprocess.run(['git', '-C', str(KOK), *a], capture_output=True, check=True).stdout


def dosyalar():
    """Depodaki yayımlanacak dosyalar; index.html en sonda, çünkü yeni sürümü o açar."""
    ad = [a for a in git('ls-files', '-z').decode().split('\0') if a]
    ad = [a for a in ad if (a in TEK or a.split('/')[0] in KLASOR and '/' in a) and not a.startswith(ATLA)]
    return sorted(ad, key=lambda a: (a == 'index.html', a))


def denetle(liste):
    hata = [f'{t} eksik' for t in TEK if t not in liste]
    for a in liste:
        veri = (KOK / a).read_bytes()
        if not veri:
            hata.append(f'{a} boş')
        if ANAHTAR.search(veri):
            hata.append(f'{a} içinde API anahtarına benzeyen bir metin var')
        if a.endswith('.js'):
            s = subprocess.run(['node', '--check', str(KOK / a)], capture_output=True, text=True, encoding='utf-8')
            if s.returncode:
                hata.append(f'{a} yazım hatası:\n{s.stderr[:600]}')
    sayfa = (KOK / 'index.html').read_text(encoding='utf-8')
    for a in sorted(set(re.findall(r'[\'"]((?:js|css|vendor|gorsel)/[\w./-]+\.\w+)', sayfa))):
        if a not in liste:
            hata.append(f'index.html {a} dosyasını istiyor ama depoda yok')
    if not re.search(r'var SURUM = \d+;', sayfa):
        hata.append('index.html içinde "var SURUM = sayı;" satırı yok')
    return hata


def icerik(a, damga):
    veri = (KOK / a).read_bytes()
    if a == 'index.html':
        # Tarayıcılar eski dosyaları kullanmasın diye sürüme değişikliğin kimliği eklenir.
        s = veri.decode('utf-8')
        s = re.sub(r'var SURUM = (\d+);', rf"var SURUM = '\1-{damga}';", s)
        s = re.sub(r'(\.css\?s=\d+)"', rf'\1-{damga}"', s)
        veri = s.encode('utf-8')
    return veri


def istek(url, basliklar=None, veri=None, deneme=3):
    for i in range(deneme):
        try:
            r = urllib.request.Request(url, data=veri, headers={'User-Agent': 'yayin-betigi', **(basliklar or {})})
            with urllib.request.urlopen(r, timeout=90) as y:
                return y.read()
        except urllib.error.HTTPError as h:
            if h.code < 500 or i == deneme - 1:
                raise
        except (OSError, http.client.HTTPException):
            if i == deneme - 1:
                raise
        time.sleep(3 * (i + 1))


def canli(site, a):
    try:
        return istek(f'{site}/{urllib.parse.quote(a)}?yoklama={time.time_ns()}')
    except urllib.error.HTTPError as h:
        if h.code == 404:
            return None
        raise


def main():
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    liste = dosyalar()
    hata = denetle(liste)
    if hata:
        sys.exit('Denetim geçmedi, siteye dokunulmadı:\n- ' + '\n- '.join(hata))
    print(f'Denetim tamam: {len(liste)} dosya.')
    if '--denetle' in sys.argv:
        return

    panel = (os.environ.get('YAYIN_PANEL') or 'https://panel.oncu.cc').rstrip('/')
    site = (os.environ.get('YAYIN_SITE') or 'https://izmir.cloud').rstrip('/')
    kok = '/' + (os.environ.get('YAYIN_KOK') or '/').strip('/')
    kim, sifre = os.environ.get('YAYIN_KULLANICI'), os.environ.get('YAYIN_SIFRE')
    if not kim or not sifre:
        sys.exit('YAYIN_KULLANICI ve YAYIN_SIFRE tanımlı değil; siteye dokunulmadı.')

    damga = git('rev-parse', '--short=8', 'HEAD').decode().strip()
    degisen = [(a, v) for a in liste for v in [icerik(a, damga)] if canli(site, a) != v]
    if not degisen:
        print('Canlı site zaten güncel.')
        return
    kimlik = base64.b64encode(f'{kim}:{sifre}'.encode()).decode()
    try:
        yanit = istek(f'{panel}/api/v2/user/token', {'Authorization': f'Basic {kimlik}'})
    except urllib.error.HTTPError as h:
        sys.exit(f'Panele girilemedi (kod {h.code}); siteye dokunulmadı.')
    jeton = json.loads(yanit)['access_token']
    for a, v in degisen:
        yol = urllib.parse.quote(f'{kok.rstrip("/")}/{a}', safe='')
        try:
            istek(f'{panel}/api/v2/user/files/upload?path={yol}&mkdir_parents=true',
                  {'Authorization': f'Bearer {jeton}', 'Content-Type': 'application/octet-stream'}, v)
        except urllib.error.HTTPError as h:
            sys.exit(f'{a} yüklenemedi (kod {h.code}). Bu dosyadan öncekiler yüklendi; yeniden çalıştırın.')
        print('yüklendi:', a)
    bozuk = [a for a, v in degisen if canli(site, a) != v]
    if bozuk:
        sys.exit('Canlıda beklenenden farklı: ' + ', '.join(bozuk))
    print(f'Yayında: {len(degisen)} dosya güncellendi, canlıda doğrulandı ({damga}).')


if __name__ == '__main__':
    main()
