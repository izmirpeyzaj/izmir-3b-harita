# -*- coding: utf-8 -*-
"""Ses efektlerini (mp3) düzeylerini eşitleyip tek dosyada toplar: js/sesverisi.js. file:// ile açılınca da çalışsın diye base64.
Kullanım: python araclar/ses_derle.py <mp3 klasörü> <ffmpeg yolu>"""
import base64, os, subprocess, sys

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# ad: hedef ortalama düzey (LUFS), kısa seslerde uçtaki sessizlik kırpılır
SESLER = {'marti': -24, 'kus': -24, 'deniz': -24, 'sehir': -24, 'cirpit': -26, 'motor': -20, 'rolanti': -20, 'lastik': -20,
          'gecis': -20, 'carpma': -17, 'korna': -18, 'kapi': -19, 'vapur': -18, 'tramvay': -20, 'su': -18}
KISA = {'gecis', 'carpma', 'korna', 'kapi', 'vapur', 'tramvay', 'su'}


def main(klasor, ffmpeg):
    cikti = []
    for ad, duzey in SESLER.items():
        suz = ('silenceremove=start_periods=1:start_threshold=-45dB,' if ad in KISA else '') + 'loudnorm=I=%d:TP=-2:LRA=11' % duzey
        b = subprocess.run([ffmpeg, '-v', 'error', '-i', os.path.join(klasor, ad + '.mp3'), '-af', suz, '-ac', '1', '-ar', '44100', '-b:a', '56k', '-f', 'mp3', '-'],
                           stdout=subprocess.PIPE, check=True).stdout
        cikti.append("%s:'%s'" % (ad, base64.b64encode(b).decode()))
        print(ad, len(b))
    with open(os.path.join(KOK, 'js', 'sesverisi.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Bu dosya araclar/ses_derle.py tarafından üretilir; elle düzenlemeyin. Yapay zekâ ile üretilmiş ortam sesleri (mp3, base64).\n'
                'window.IZ=window.IZ||{};IZ.SES_VERI={' + ',\n'.join(cikti) + '};\n')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
