# -*- coding: utf-8 -*-
"""js/hikaye.js'teki yer hikâyelerini seslendirir ve ses/rehber/ klasörüne yazar. Var olan dosyaya dokunmaz.
Kullanım: node ile hikâyeleri JSON'a dökün, sonra: python araclar/rehber_sesi.py hikaye.json
Anahtar ELEVENLABS_API_KEY ortam değişkeninden okunur, hiçbir yere yazılmaz."""
import json, os, sys, urllib.request as r

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SES = 'hy7OAv1nH3Eqqj96Aude'  # kütüphanedeki Türkçe masal anlatıcısı


def anahtar(ad='ELEVENLABS_API_KEY'):
    if os.environ.get(ad):
        return os.environ[ad]
    import winreg
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as k:
        return winreg.QueryValueEx(k, ad)[0]


def main(yol):
    hedef = os.path.join(KOK, 'ses', 'rehber')
    os.makedirs(hedef, exist_ok=True)
    for kimlik, metin in json.load(open(yol, encoding='utf-8')).items():
        dosya = os.path.join(hedef, kimlik + '.mp3')
        if os.path.exists(dosya):
            continue
        govde = json.dumps({'text': metin, 'model_id': 'eleven_multilingual_v2',
                            'voice_settings': {'stability': .5, 'similarity_boost': .75, 'style': .15, 'speed': .96}}).encode()
        q = r.urlopen(r.Request('https://api.elevenlabs.io/v1/text-to-speech/' + SES + '?output_format=mp3_44100_64', data=govde,
                                headers={'xi-api-key': anahtar(), 'content-type': 'application/json'}), timeout=120)
        b = q.read()
        open(dosya, 'wb').write(b)
        print(kimlik, len(metin), len(b), q.headers.get('character-cost'), flush=True)


if __name__ == '__main__':
    main(sys.argv[1])
