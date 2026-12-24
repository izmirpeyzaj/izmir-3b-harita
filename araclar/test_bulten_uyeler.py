"""python araclar/test_bulten_uyeler.py  (ağa çıkmaz)"""
import contextlib
import importlib.util
import io
import re
import unittest
from pathlib import Path

_t = importlib.util.spec_from_file_location('uyeler', Path(__file__).with_name('bulten-uyeler.py'))
uyeler = importlib.util.module_from_spec(_t)
_t.loader.exec_module(uyeler)


class Sahte:
    def __init__(self, bekleyen, kayitli=(), bozuk=False):
        self.bekleyen, self.bozuk = [{'posta': p, 'onay': 1766600000000} for p in bekleyen], bozuk
        self.uye = {p: {'id': i, 'email': p, 'status': d, 'lists': [{'id': 7, 'subscription_status': 'confirmed'}]}
                    for i, (p, d) in enumerate(kayitli, 1)}

    def site(self, y, yol, g=None):
        if y == 'GET':
            return 200, {'liste': list(self.bekleyen)}
        n = len(self.bekleyen)
        self.bekleyen = [b for b in self.bekleyen if b['posta'] not in g['aktarilan']]
        return 200, {'silinen': n - len(self.bekleyen)}

    def lm(self, y, yol, g=None):
        yeni = {'id': uyeler.LISTE, 'subscription_status': 'unconfirmed' if self.bozuk else 'confirmed'}
        if y == 'POST':
            assert g['lists'] == [39] and g['preconfirm_subscriptions'] is True
            self.uye[g['email']] = {'id': 99, 'email': g['email'], 'status': 'enabled', 'lists': [yeni]}
        elif y == 'PUT':
            assert (g['action'], g['target_list_ids'], g['status']) == ('add', [39], 'confirmed')
            next(u for u in self.uye.values() if u['id'] in g['ids'])['lists'].append(yeni)
        p = re.search(r'%27(.+)%27', yol)
        u = self.uye.get(p[1].replace('%40', '@')) if p else None
        return 200, {'data': {'results': [u] if u else []}}


def calis(s, *a):
    c = io.StringIO()
    with contextlib.redirect_stdout(c), contextlib.redirect_stderr(c):
        return uyeler.main(list(a), s.site, s.lm), c.getvalue()


class Sinama(unittest.TestCase):
    def test_kuru(self):
        s = Sahte(['a@x.co'])
        kod, c = calis(s)
        self.assertEqual((kod, len(s.bekleyen), s.uye), (0, 1, {}))
        self.assertNotIn('a@x.co', c)

    def test_aktarma(self):
        s = Sahte(['a@x.co', 'b@x.co', 'c@x.co'], [('b@x.co', 'enabled'), ('c@x.co', 'blocklisted')])
        kod, c = calis(s, '--aktar')
        self.assertEqual((kod, s.bekleyen), (0, []), c)
        self.assertRegex(c, r'üye: 1,.*eklenen: 1,.*alınmayan: 1')
        self.assertEqual([len(s.uye[p]['lists']) for p in ('a@x.co', 'b@x.co', 'c@x.co')], [1, 2, 1])

    def test_dogrulanmazsa_siteden_silinmez(self):
        s = Sahte(['a@x.co'], bozuk=True)
        self.assertEqual((calis(s, '--aktar')[0], len(s.bekleyen)), (2, 1))

    def test_kotu_adres(self):
        s = Sahte(["a'or'1@x.co"])
        self.assertEqual((calis(s, '--aktar')[0], s.uye), (2, {}))


if __name__ == '__main__':
    unittest.main()
