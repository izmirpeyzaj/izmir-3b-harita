"""python araclar/test_bulten_taslak.py  (yalnız bu bilgisayardaki sahte listmonk'a bağlanır)"""
import contextlib
import datetime
import importlib.util
import io
import json
import os
import re
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

_t = importlib.util.spec_from_file_location('taslak', Path(__file__).with_name('bulten-taslak.py'))
taslak = importlib.util.module_from_spec(_t)
_t.loader.exec_module(taslak)
ANAHTAR = 'sahte-anahtar-123'
GONDEREN = 'İzmir Haritası <bulten@izmir.cloud>'


class Sahte(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def yanit(self, kod, v, **b):
        g = json.dumps(v).encode()
        self.send_response(kod)
        for a, d in b.items():
            self.send_header(a, d)
        self.send_header('Content-Length', str(len(g)))
        self.end_headers()
        self.wfile.write(g)

    def isle(self):
        s = self.server
        govde = self.rfile.read(int(self.headers.get('Content-Length') or 0))
        s.istekler.append((self.command, self.path, govde))
        if s.zorla:
            return self.yanit(*s.zorla[:2], **s.zorla[2])
        if self.headers.get('Authorization') != f'token siteler:{ANAHTAR}':
            return self.yanit(403, {'message': 'invalid API credentials'})
        if self.command == 'GET' and self.path.startswith('/api/campaigns?'):
            return self.yanit(200, {'data': {'results': s.kampanyalar, 'total': len(s.kampanyalar) + s.eksik}})
        if self.command == 'POST' and self.path == '/api/campaigns':
            k = json.loads(govde)
            k.update(id=len(s.kampanyalar) + 1, status=s.durum, lists=[{'id': i} for i in k['lists']])
            s.kampanyalar.append(k)
            return self.yanit(200, {'data': k})
        self.yanit(404, {'message': 'yok'})
    do_GET = do_POST = do_PUT = do_DELETE = isle


class Sinama(unittest.TestCase):
    def setUp(self):
        self.s = ThreadingHTTPServer(('127.0.0.1', 0), Sahte)
        self.s.istekler, self.s.kampanyalar, self.s.zorla, self.s.eksik, self.s.durum = [], [], None, 0, 'draft'
        threading.Thread(target=self.s.serve_forever, kwargs={'poll_interval': 0.01}, daemon=True).start()
        self.addCleanup(self.s.server_close)
        self.addCleanup(self.s.shutdown)
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.k = Path(t.name)
        self.html = self.k / 'bulten-2026-W52.html'
        self.html.write_text('<html><head><title>İzmir’de bu hafta</title></head><body><h1>Konser</h1>'
                             '<a href="https://ornek.test/a">Ayrıntı</a></body></html>', encoding='utf-8')

    def calis(self, *arg, gonderen=GONDEREN, anahtar=ANAHTAR):
        c = io.StringIO()
        with contextlib.redirect_stdout(c), contextlib.redirect_stderr(c):
            kod = taslak.main([str(self.html), *arg, *(['--gonderen', gonderen] if gonderen else [])],
                              f'http://127.0.0.1:{self.s.server_port}', lambda: anahtar)
        self.assertNotIn(ANAHTAR, c.getvalue())
        return kod, c.getvalue()

    def test_kuru_calistirma_aga_cikmaz(self):
        kod, c = self.calis()
        self.assertEqual((kod, self.s.istekler), (0, []))
        self.assertIn('KURU ÇALIŞTIRMA', c)

    def test_taslak_acilir_ikincisi_acilmaz(self):
        kod, c = self.calis('--olustur')
        self.assertEqual(kod, 0, c)
        self.assertEqual([(m, y.split('?')[0]) for m, y, _ in self.s.istekler],
                         [('GET', '/api/campaigns'), ('POST', '/api/campaigns')])
        g = json.loads(self.s.istekler[1][2])
        self.assertEqual((g['lists'], g['from_email'], g['type']), ([39], GONDEREN, 'regular'))
        self.assertNotIn('send_at', g)
        self.assertNotIn('status', g)
        self.assertNotIn('template_id', g)
        self.assertEqual(g['subject'], 'İzmir’de bu hafta')
        self.assertIn('<a href="{{ UnsubscribeURL }}">', g['body'])
        self.assertLess(g['body'].index('UnsubscribeURL'), g['body'].index('</body>'))
        self.assertIn('{{ UnsubscribeURL }}', g['altbody'])
        self.assertIn('https://ornek.test/a', g['altbody'])
        kod, c = self.calis('--olustur', '--konu', 'Başka konu')
        self.assertEqual(kod, 2)
        self.assertIn('zaten var', c)
        self.assertEqual(len(self.s.kampanyalar), 1)
        # Panelde adı değişse de etiketinden tanınır; başka hafta açılabilir.
        self.s.kampanyalar[0].update(name='Yeni ad', status='finished')
        self.assertEqual(self.calis('--olustur')[0], 2)
        self.assertEqual(self.calis('--olustur', '--hafta', '2026-W53', '--sablon', '7')[0], 0)
        self.assertEqual(self.s.kampanyalar[1]['template_id'], 7)

    def test_sablon_enjeksiyonu(self):
        kotu = 'A {{ .Subscriber.Email }} {{{ x }}} {{{{ https://k.test@TrackLink'
        g = taslak.kampanya(kotu, f'<p>{kotu}</p><a href="{{{{UnsubscribeURL}}}}">x</a>', kotu, '2026-W52', 'a@b.co')
        for alan in ('subject', 'body', 'altbody'):
            kalan = g[alan].replace(taslak.AYRIL, '')
            self.assertNotIn('{{', kalan, alan)
            self.assertNotIn('@TrackLink', kalan, alan)
        self.assertEqual(g['body'].count(taslak.AYRIL), 1)       # var olan bağlantı tanınır, ikinci eklenmez
        import html
        self.assertIn(html.escape(kotu, quote=False), html.unescape(g['body']))   # okur aynı metni görür
        # Ayrılma şablonunu çıkarınca yeni bir açılış doğmamalı
        for f, b in ((taslak.html_etkisiz, '&#123;'), (taslak.duz_etkisiz, '{ ')):
            self.assertTrue(f('{{{ UnsubscribeURL }}{{ x').startswith(b + taslak.AYRIL + b), f)

    def test_gonderen(self):
        os.environ.pop('IZMIR_BULTEN_GONDEREN', None)
        for g in (None, 'ad', 'a@b', 'A <a@b.co>\nBcc: c@d.co', '{{ .x }} <a@b.co>', 'A <a@b.co> <c@d.co>'):
            kod, c = self.calis('--olustur', gonderen=g)
            self.assertEqual(kod, 2, g)
        self.assertEqual(self.s.istekler, [])
        self.assertIn('izmir.cloud değil', self.calis(gonderen='a@baska.com')[1])

    def test_sunucu_hatalari(self):
        kod, c = self.calis('--olustur', anahtar='yanlis')
        self.assertEqual(kod, 2)
        self.assertIn('403', c)
        self.s.zorla = (302, {}, {'Location': f'http://127.0.0.1:{self.s.server_port}/baska'})
        self.s.istekler.clear()
        self.assertEqual(self.calis('--olustur')[0], 2)
        self.assertEqual(len(self.s.istekler), 1)                # yönlendirme izlenmedi
        for z in ((200, {'data': None}, {}), (200, {'data': {'results': [3]}}, {}), (200, [], {})):
            self.s.zorla = z
            self.assertEqual(self.calis('--olustur')[0], 2, z)
        self.s.zorla, self.s.eksik = None, 1
        self.assertEqual(self.calis('--olustur')[0], 2)
        self.assertEqual(self.s.kampanyalar, [])
        self.s.eksik, self.s.durum = 0, 'running'
        kod, c = self.calis('--olustur')
        self.assertEqual(kod, 2)
        self.assertIn('hemen panele bakın', c)

    def test_girdiler(self):
        oku = taslak.icerik_oku
        j = self.k / 'b.json'
        j.write_text(json.dumps({'konu': 'K', 'html': '<p>a</p>', 'duz': 'd', 'hafta': '2026-12-23'}), encoding='utf-8')
        self.assertEqual(oku(j), ('K', '<p>a</p>', 'd', '2026-W52'))
        self.assertEqual(oku(self.k)[3], '2026-W52')
        self.html.with_suffix('.txt').write_text('düz', encoding='utf-8')
        self.assertEqual(oku(self.html)[2], 'düz')
        b = self.k / 'x.html'
        b.write_text('<title>t</title><p>a</p>', encoding='utf-8')
        self.assertEqual(oku(b, bugun=datetime.date(2027, 1, 1))[3], '2026-W53')
        with self.assertRaises(taslak.Dur):
            oku(self.k)                                          # iki .html
        for ic in ('', '<title>t</title>', '<p>konusuz</p>'):
            b.write_text(ic, encoding='utf-8')
            with self.assertRaises(taslak.Dur):
                oku(b)
        for ic in ('[', '[]', '{"html": 3}'):
            j.write_text(ic, encoding='utf-8')
            with self.assertRaises(taslak.Dur):
                oku(j)
        with self.assertRaises(taslak.Dur):
            oku(self.html, hafta='2026-W60')

    def test_kodda_gonderme_yok(self):
        k = Path(taslak.__file__).read_text(encoding='utf-8')
        self.assertEqual(set(re.findall(r"/api/[\w/]+", k)), {'/api/campaigns'})
        for y in ('/status', '/test', 'send_at', "'PUT'"):
            self.assertNotIn(y, k)


if __name__ == '__main__':
    unittest.main()
