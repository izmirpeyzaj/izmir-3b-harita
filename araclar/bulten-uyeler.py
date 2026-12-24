"""Sitede e-postasını onaylayan yeni üyeleri listmonk'taki 39 numaralı listeye aktarır. Her bültenden önce çalıştırılır.

  python araclar/bulten-uyeler.py              kaç kişinin beklediğini gösterir, bir şey değiştirmez
  python araclar/bulten-uyeler.py --aktar      aktarır; aktarılan adres sitenin sunucusundan silinir

E-posta göndermez, adresleri ekrana yazmaz. Engellenmiş (blocklisted) adresler listeye alınmaz.
Ortam değişkenleri: IZMIR_HATIRA_ANAHTAR, LISTMONK_SITELER_API_KEY
"""
import argparse
import datetime
import importlib.util
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

_t = importlib.util.spec_from_file_location('taslak', Path(__file__).with_name('bulten-taslak.py'))
taslak = importlib.util.module_from_spec(_t)
_t.loader.exec_module(taslak)
Dur, LISTE = taslak.Dur, taslak.LISTE
SITE = 'https://izmir.cloud'
POSTA = re.compile(r"[a-z0-9._%+-]{1,64}@(?:[a-z0-9-]{1,63}\.)+[a-z]{2,24}")   # tırnak geçemez; sorguya güvenle yazılır


def anahtar_oku(ad):
    eski, taslak.ANAHTAR_ADI = taslak.ANAHTAR_ADI, ad
    try:
        return taslak.anahtar_oku()
    finally:
        taslak.ANAHTAR_ADI = eski


class Uc:
    def __init__(self, ad, kok, yetki):
        self.ad, self.kok, self.yetki = ad, kok, yetki
        self.ac = urllib.request.build_opener(taslak._YonlendirmeYok).open

    def __call__(self, yontem, yol, govde=None):
        """(kod, yanıt); 409 dışındaki hatalar durdurur."""
        r = urllib.request.Request(self.kok + yol, method=yontem, data=None if govde is None else json.dumps(govde).encode(),
                                   headers={'Authorization': self.yetki, 'Content-Type': 'application/json',
                                            'Origin': SITE, 'User-Agent': 'izmir-bulten-uyeler'})
        try:
            with self.ac(r, timeout=30) as y:
                return y.status, json.loads(y.read())
        except urllib.error.HTTPError as h:
            if h.code == 409:
                return 409, None
            raise Dur(f'{self.ad} {h.code} döndürdü') from None
        except (OSError, ValueError) as h:
            raise Dur(f'{self.ad} yanıtı alınamadı ({type(h).__name__})') from None


def bul(lm, posta):
    s = lm('GET', '/api/subscribers?' + urllib.parse.urlencode({'query': f"subscribers.email = '{posta}'", 'per_page': 2}))[1]
    s = s['data']['results'] or []
    return s[0] if len(s) == 1 and s[0]['email'].lower() == posta else None


def aktar(lm, uye):
    """'yeni', 'eklendi' ya da 'engelli'. Sonuç listmonk'tan okunup doğrulanır."""
    posta = uye['posta']
    if not POSTA.fullmatch(posta):
        raise Dur('Siteden beklenmeyen biçimde bir adres geldi')
    onay = datetime.datetime.fromtimestamp(uye['onay'] / 1000, datetime.timezone.utc).isoformat(timespec='seconds')
    k, sonuc = bul(lm, posta), 'eklendi'
    if not k:
        sonuc = 'yeni'
        lm('POST', '/api/subscribers', {'email': posta, 'name': posta.split('@')[0], 'status': 'enabled', 'lists': [LISTE],
                                        'preconfirm_subscriptions': True, 'attribs': {'izmir_cloud_onay': onay}})
    elif k['status'] == 'blocklisted':
        return 'engelli'
    else:
        lm('PUT', '/api/subscribers/lists', {'ids': [k['id']], 'action': 'add', 'target_list_ids': [LISTE], 'status': 'confirmed'})
    k = bul(lm, posta)
    if not k or not any(x['id'] == LISTE and x.get('subscription_status') == 'confirmed' for x in k['lists']):
        raise Dur('Bir üye listede onaylı görünmüyor; sitedeki kaydı silinmedi. Panele bakın.')
    return sonuc


def main(arg=None, site=None, lm=None):
    p = argparse.ArgumentParser(description="Onaylı yeni üyeleri listmonk'a aktarır; e-posta göndermez.")
    p.add_argument('--aktar', action='store_true')
    a = p.parse_args(arg)
    try:
        site = site or Uc('izmir.cloud', SITE, 'Bearer ' + anahtar_oku('IZMIR_HATIRA_ANAHTAR'))
        say = {'yeni': 0, 'eklendi': 0, 'engelli': 0}
        while True:
            liste = site('GET', '/hatira-api/yonetim/bulten')[1]['liste']
            if not a.aktar:
                print(f"Aktarılmayı bekleyen: {len(liste)}{' ya da daha çok' if len(liste) == 500 else ''}. Aktarmak için --aktar ekleyin.")
                return 0
            if not liste:
                break
            lm = lm or Uc('listmonk', taslak.ADRES, f'token {taslak.KULLANICI}:' + anahtar_oku(taslak.ANAHTAR_ADI))
            for uye in liste:
                say[aktar(lm, uye)] += 1
                if site('POST', '/hatira-api/yonetim/bulten', {'aktarilan': [uye['posta']]})[1]['silinen'] != 1:
                    raise Dur('Aktarılan kayıt siteden silinemedi')
        print(f"Yeni üye: {say['yeni']}, listmonk'ta zaten kayıtlı olup bu listeye eklenen: {say['eklendi']}, engelli olduğu için alınmayan: {say['engelli']}")
        return 0
    except Dur as h:
        print(f'Durduruldu: {h}', file=sys.stderr)
        return 2


if __name__ == '__main__':
    for akis in (sys.stdout, sys.stderr):
        akis.reconfigure(encoding='utf-8')
    sys.exit(main())
