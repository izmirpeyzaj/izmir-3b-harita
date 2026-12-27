// Dolgu şehir dokusu: cadde boyunca bitişik nizam yapı adaları, cepheler, çatılar, ağaçlar, lambalar.
(function () {
  const THREE = window.THREE;
  const IZ = window.IZ;
  IZ.kur = IZ.kur || {};

  const KAT = 0.72, DUKKAN = 0.92; // kat ve dükkân katı yüksekliği
  // Yüzey türleri (cephe gölgelendiricisinin dalları)
  const Y = { duz: 0, cephe: 1, sagir: 2, kiremit: 3, dam: 4, cam: 5, oluklu: 6, tente: 7, korkuluk: 8, panel: 9, metal: 10, cim: 11, su: 12, parke: 13, asfalt: 14, kapi: 15, seracam: 16, tugla: 17 };
  // Pencere düzenleri; sıra gölgelendiricideki `duzen` ile aynıdır. Maske bitleri: 0-5 balkonlu sütun, 64 kapısız cephe, 128 dükkân katı
  const DUZEN = { apartman: 0, eski: 1, tas: 2, ev: 3, site: 4, sanayi: 5 }, KAPISIZ = 64, DUKKANLI = 128;
  const ARALIK = [0.62, 0.5, 0.64, 0.74, 0.56, 0.8];
  const sutunSayisi = (W, duzen) => Math.max(1, Math.floor((W - 0.16) / ARALIK[duzen] + 0.001));

  // ---------- Cephe gölgelendiricisi ----------
  const KOSE = `
    attribute vec4 cep; attribute vec4 kod; attribute vec4 renkS;
    varying vec2 cUv; varying vec3 cKon; varying vec3 cNor; varying vec3 cRenk; flat out vec4 cKod; flat out vec2 cSab;`;
  const PARCA = `
    varying vec2 cUv; varying vec3 cKon; varying vec3 cNor; varying vec3 cRenk; flat in vec4 cKod; flat in vec2 cSab;
    uniform float cIsik; vec2 cFw; float cPuruz; // cFw: cephe koordinatının piksel adımı (türevler dallanma dışında alınır)
    float cMetal; vec3 cIsil; float cYuk; vec2 cEgik;
    const float KAT = ${KAT}; const float DUKKAN = ${DUKKAN};
    float k1(float n){ return fract(sin(n * 12.9898) * 43758.5453); }
    float k2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    uniform sampler2D cGur; // değer gürültüsü tek doku okumasıdır (js/zemin.js'teki ızgara)
    float gur(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return texture2D(cGur, (i + f + .5) / 256.).r; }
    vec3 rk(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
    float in1(float a, float b, float x){ return 1. - smoothstep(a, b, x); }
    // Kutu maskesi: kenarları piksel boyuyla yumuşar
    float kutu(vec2 p, vec2 a, vec2 b, vec2 w){ vec2 q = smoothstep(a - w, a + w, p) * (1. - smoothstep(b - w, b + w, p)); return q.x * q.y; }
    float aralik(int d){ return d == 0 ? .62 : d == 1 ? .5 : d == 2 ? .64 : d == 3 ? .74 : d == 4 ? .56 : .8; }
    vec3 camRengi(vec3 bak, vec3 n, float h){
      vec3 r = reflect(-bak, n); float gok = smoothstep(-.1, .7, r.y + (h - .5) * .16), f = .14 + .6 * pow(1. - max(0., dot(bak, n)), 3.);
      cPuruz = .12; cEgik = vec2(h - .5, k1(h * 91.) - .5) * .05;
      return mix(rk(38., 46., 52.), mix(rk(92., 98., 96.), rk(150., 176., 194.), gok), f * (1. - .85 * cIsik));
    }
    vec3 siva(vec3 r, vec2 p, float tohum, float tepe){
      float iri = gur(p * .9 + tohum), ince = gur(p * 7. + tohum), akinti = gur(vec2(p.x * 9. + tohum, p.y * .7));
      r *= .9 + .13 * iri + .06 * ince;
      r *= 1. - .22 * smoothstep(.5, .85, akinti) * in1(0., 1.6, tepe - p.y); // damdan inen yağmur izi
      r = mix(r, r * vec3(.74, .7, .64), in1(0., .4, p.y) * (.45 + .4 * iri)); // etek kiri
      return mix(r, rk(190., 184., 172.), .4 * smoothstep(.78, .82, gur(p * 1.3 + tohum * 2.))); // yama
    }
    void pencereli(vec3 duvar, vec3 bak, out vec3 sonuc){
      sonuc = vec3(0.);
      vec2 p = cUv, w = cFw * .6 + 1e-4; float W = cSab.x, tohum = cSab.y; int duzen = int(cKod.y + .5);
      float maske = cKod.z, kat = cKod.w, z0 = maske >= 128. ? DUKKAN : 0.; maske = mod(maske, 128.); bool kapisiz = maske >= 64.; maske = mod(maske, 64.);
      float tepe = z0 + kat * KAT;
      vec3 r = siva(duvar, p, tohum, tepe);
      vec3 nn = normalize(cNor), uu = normalize(cross(vec3(0., 1., 0.), nn)); float vn = max(.12, dot(bak, nn));
      vec2 kay = -vec2(dot(bak, uu), bak.y) / vn; // gömülü yüzeylerin derinlik kayması
      if (duzen == 2) { // kesme taş duvar
        vec2 q = p / vec2(.42, .18); q.x += .5 * mod(floor(q.y), 2.); vec2 f = min(fract(q), 1. - fract(q)) * vec2(.42, .18); float s = in1(.02, .09, w.y);
        float derz = in1(.004, .012 + w.y, min(f.x, f.y)) * s; r *= mix(1., .9 + .2 * k2(floor(q) + tohum), s) * (1. - .2 * derz); cYuk -= derz * .003;
      }
      if (p.y < z0) { // dükkân katı
        float n = max(1., floor(W / 1.15 + .3)), cw = W / n, i = floor(p.x / cw), x = (fract(p.x / cw) - .5) * cw, h = k2(vec2(i + 3., tohum)), y = p.y;
        float acik = kutu(vec2(x, y), vec2(-cw * .5 + .07, .05), vec2(cw * .5 - .07, .6), w);
        vec2 q = vec2(x, y) + kay * .09; vec3 ic;
        if (h < .2) { ic = rk(150., 153., 152.) * (.82 + .14 * sin(y * 170.) * in1(.01, .03, w.y)); cPuruz = .5; } // inik kepenk
        else {
          float dograma = 1. - kutu(q, vec2(-cw * .5 + .1, .1), vec2(cw * .5 - .1, .57), w); dograma = max(dograma, in1(.01, .014 + w.x, abs(q.x - cw * (h - .5) * .4)));
// Camın arkası: yarısı raflı dükkân (raf çizgisi, dizili ürünler), yarısı sarkıt lambalı lokanta
          vec2 d = vec2(x, y) + kay * .3; float cins = k1(h * 11. + 1.), yk = in1(.015, .05, w.x), ry = d.y / .115, sira = floor(ry), u = d.x * 24. + k1(sira + h * 9.) * 5., e = k2(vec2(floor(u), sira + h * 40.)), fy = fract(ry);
          float mali = step(fy, .4 + .45 * e) * step(.14, fract(u)) * step(.2, e), rafi = step(.9, fy); vec3 arka = mix(rk(124., 112., 96.), rk(150., 128., 102.), cins) * (.45 + .6 * smoothstep(.0, .6, d.y));
          vec3 urun = mix(vec3(.12 + .3 * fract(e * 17.)), .2 + .2 * cos(6.283 * (e * 3. + vec3(0., .12, .3))), .4); vec3 mal = mix(arka, mix(arka * .5, urun, mali), yk); mal = mix(mal, rk(120., 92., 66.), rafi * yk);
          float raf = .55, top = 0.; if (cins > .5) { vec2 l = vec2((fract(d.x / .24 + h) - .5) * .24, d.y - .45); top = in1(.02, .034 + w.x, length(l)); float masa = step(d.y, .2) * step(.3, fract(d.x / .3 + h * 3.)); mal = mix(arka, arka * .3, masa * yk); raf = .4 + .3 * exp(-dot(l, l) * 60.); }
          vec3 c = mix(camRengi(bak, nn, h), mal, .4); ic = mix(c, rk(70., 72., 74.) * (.6 + h), dograma);
          cIsil += (mal * vec3(3.4, 2.5, 1.6) * raf + rk(255., 214., 160.) * (.06 + 1.6 * top)) * (.6 + .8 * h) * (1. - dograma) * acik * cIsik;
        }
        ic *= .5 + .5 * smoothstep(.0, .16, .62 - q.y);
        r = mix(r, ic, acik);
        // Tabela: solgun zemin, uzaktan okunmayan yazı izi
        float tab = kutu(vec2(x, y), vec2(-cw * .5 + .04, .65), vec2(cw * .5 - .04, .84), w); float t = k1(h * 37. + 2.);
        vec3 tr = t < .22 ? rk(134., 52., 44.) : t < .42 ? rk(48., 74., 98.) : t < .56 ? rk(62., 88., 70.) : t < .74 ? rk(224., 218., 204.) : t < .88 ? rk(58., 56., 54.) : rk(190., 150., 72.);
        // Harfe benzeyen işaretler: iki dikme ve üç yatay çizgi rastgele birleşir
        float hy = (y - .705) / .08, hs2 = x * 17., hh = k2(vec2(floor(hs2), h * 90.)), hx = fract(hs2) / .76, h1 = fract(hh * 7.), h2 = fract(hh * 13.), h3 = fract(hh * 29.);
        float harf = max(max(step(hx, .24), step(.76, hx) * step(.45, h1)), max(max(step(.8, hy) * step(.35, h2), step(abs(hy - .5), .11) * step(.4, h3)), step(hy, .2) * step(.5, hh))) * step(hx, 1.) * step(.1, hh);
        float yazi = kutu(vec2(x, y), vec2(-cw * .3, .705), vec2(cw * .3, .785), w) * mix(.45, harf, in1(.004, .014, w.x));
        vec3 yr = t > .56 && t < .74 ? rk(60., 50., 46.) : rk(240., 234., 220.); r = mix(r, mix(tr, yr, yazi * .85), tab);
        cIsil += mix(tr, yr, yazi) * tab * step(.35, h) * cIsik * .7;
        { sonuc = r * (1. - .45 * smoothstep(.84, .92, y)); return; }
      }
      if (p.y > tepe) { sonuc = r * (1. - .16 * in1(0., .05, p.y - tepe)); return; }
      float n = max(1., floor((W - .16) / aralik(duzen) + .001)), cw = (W - .16) / n, i = floor((p.x - .08) / cw), x = p.x - .08 - (i + .5) * cw;
      float f = floor((p.y - z0) / KAT), y = p.y - z0 - f * KAT;
      if (i < 0. || i >= n) { sonuc = r; return; }
      float h = k2(vec2(i * 7. + f * 31. + 1., tohum)), hs = k1(tohum * .37 + 5.), hb = k1(tohum * .71 + 2.);
      bool balkon = mod(floor(maske / exp2(i)), 2.) > .5 && (z0 > 0. || f > 0.);
      vec2 a, b; vec3 dog = hb < .62 ? rk(226., 224., 218.) : hb < .84 ? rk(112., 84., 62.) : rk(84., 86., 88.);
      if (duzen == 0) { float g = hs < .4 ? .17 : hs < .75 ? .22 : .13; a = vec2(-g, .2); b = vec2(g, .58); }
      else if (duzen == 1) { a = vec2(-.105, .17); b = vec2(.105, .6); dog = hb < .5 ? rk(120., 92., 70.) : rk(214., 208., 194.); }
      else if (duzen == 2) { a = vec2(-.125, .16); b = vec2(.125, .62); dog = rk(196., 190., 176.); }
      else if (duzen == 3) { a = vec2(-.15, .22); b = vec2(.15, .56); }
      else if (duzen == 4) { a = vec2(-.19, .2); b = vec2(.19, .57); }
      else { a = vec2(-.32, .42); b = vec2(.32, .62); dog = rk(110., 114., 116.); }
      if (balkon) { float g = min(.24, cw * .42); a = vec2(-g, .03); b = vec2(g, .57); }
      bool kapi = !kapisiz && z0 == 0. && f == 0. && i == floor(n * (.3 + .4 * hs)); // dükkânsız yapıda sokak kapısı
      if (kapi) { a = vec2(-.13, .0); b = vec2(.13, .57); }
      // Kemerli açıklık: üst köşeler yuvarlanır
      float kem = duzen == 2 ? max(0., y - (b.y - .125)) : 0.; float egri = kem > 0. ? .125 - sqrt(max(0., .0156 - kem * kem)) : 0.;
      float ax = abs(x), acik = kutu(vec2(ax + egri, y), vec2(-1., a.y), b, w);
      // Kat silmesi, söve ve denizlik
      float silme = kutu(vec2(0., y), vec2(-1., .0), vec2(1., .045), w); if (duzen < 2 || duzen == 4) r *= 1. + silme * (hs > .5 ? .1 : -.1); r *= 1. - .12 * smoothstep(KAT - .05, KAT, y);
      if (duzen == 1 || duzen == 2 || (duzen == 0 && hs > .72)) { float sov = kutu(vec2(ax + egri, y), vec2(-1., a.y - .03), b + .035, w); r = mix(r, mix(r, rk(222., 212., 192.), .6), sov); }
      if (!balkon && !kapi) {
        float iz = step(abs(ax - b.x), .03) * smoothstep(.0, .16, y - a.y + .19) * step(y, a.y - .03); r *= 1. - .3 * iz * gur(vec2(p.x * 40., p.y * 3.)); r *= 1. - .28 * kutu(vec2(ax, y), vec2(-1., a.y - .06), vec2(b.x + .03, a.y - .03), w);
        r = mix(r, rk(206., 200., 188.), .8 * kutu(vec2(ax, y), vec2(-1., a.y - .03), vec2(b.x + .03, a.y), w));
      }
      // Panjur kanatları (eski evler)
      if (duzen == 1 && hs > .45 && !kapi) { float kan = kutu(vec2(ax, y), vec2(b.x + .012, a.y), vec2(b.x + .1, b.y), w); vec3 pr = hb < .4 ? rk(92., 112., 98.) : hb < .7 ? rk(122., 92., 68.) : rk(98., 118., 132.); r = mix(r, pr * (.85 + .2 * sin(y * 190.) * in1(.01, .03, w.y)), kan); }
      if (acik > .001) {
        vec2 q = vec2(x, y) + kay * .06; float aq = abs(q.x) + egri; vec3 ic;
        if (aq > b.x) ic = r * .62;
        else if (q.y < a.y) ic = rk(200., 194., 182.) * .85;
        else if (q.y > b.y) ic = r * .34;
        else if (kapi) { vec2 t = fract(vec2(q.x * 7.7, q.y * 5.)); ic = (hb < .5 ? rk(104., 76., 54.) : rk(72., 84., 84.)) * (.8 + .25 * step(.15, t.x) * step(.15, t.y)); }
        else {
          vec2 m = vec2(b.x - aq, min(q.y - a.y, b.y - q.y)); float cerceve = in1(.02, .02 + w.x + w.y, min(m.x, m.y));
          float orta = duzen == 5 ? abs(fract(q.x * 6.) - .5) / 6. : b.x > .16 ? abs(q.x) : 1.; cerceve = max(cerceve, in1(.009, .009 + w.x * 1.5, orta));
          if (duzen == 1 || duzen == 2) cerceve = max(cerceve, in1(.007, .007 + w.y, abs(q.y - mix(a.y, b.y, .68))));
          vec3 cam = camRengi(bak, nn, h); float t = k1(h * 53.), perde = 0.;
          if (t < .55) { float kiv = .8 + .2 * sin(q.x * 120. + h * 9.) * in1(.006, .02, w.x); float yer = t < .3 ? 1. : smoothstep(.35, .4, abs(q.x) / b.x); perde = yer * .62; cam = mix(cam, mix(rk(214., 206., 190.), rk(186., 170., 150.), t) * kiv, perde); }
          float yanar = step(.46, k1(h * 17. + 3.)); vec3 sic = mix(rk(255., 188., 110.), rk(255., 226., 186.), k1(h * 71.));
          if (k1(h * 29.) > .93) sic = rk(170., 200., 255.) * .6; // televizyon ışığı
          vec3 yay = sic * yanar * (.45 + .75 * k1(h * 7.)) * mix(.75, 1., perde) * (.75 + .35 * smoothstep(a.y, b.y, q.y));
          // Stor: kısmen ya da tümüyle inik
          float pj = k1(h * 97. + 1.); float ind = duzen < 1 || duzen > 2 ? (pj < .16 ? 1. : pj < .42 ? .25 + pj : 0.) : 0.;
          float kap = step(b.y - ind * (b.y - a.y), q.y); cam = mix(cam, rk(204., 200., 190.) * (.86 + .12 * sin(q.y * 210.) * in1(.008, .025, w.y)), kap); if (kap > .5) { cPuruz = .8; yay *= .04; }
          ic = mix(cam, dog * (.8 + .2 * smoothstep(.0, .2, b.y - q.y)), cerceve); if (cerceve > .5) cPuruz = .6;
          cIsil += yay * (1. - cerceve) * acik * cIsik * 2.1;
          ic *= (.55 + .45 * smoothstep(.0, .13, b.y - q.y)) * (.82 + .18 * smoothstep(.0, .05, b.x - aq));
        }
        r = mix(r, ic, acik);
      }
      sonuc = r;
    }
    void yuzey(vec3 bak, out vec3 sonuc){
      sonuc = vec3(0.);
      int k = int(cKod.x + .5); vec2 p = cUv; vec3 r = cRenk; float px = max(cFw.x, cFw.y), tohum = cSab.y;
      if (k == 1) { pencereli(r, bak, sonuc); return; }
      if (k == 2) { sonuc = siva(r, p, tohum, cKod.w * .1); return; }
      if (k == 3) { // alaturka kiremit
        vec2 q = p / vec2(.115, .17); float s = in1(.25, .8, px / .115), a = fract(q.x), sirt = sqrt(max(0., sin(3.1416 * a))), h = k2(floor(q) + tohum);
        float dudak = smoothstep(.0, .16, fract(q.y)); cYuk += sirt * sirt * .022 * s;
        r *= mix(.84, (.52 + .5 * sirt) * (.66 + .34 * dudak) * (.84 + .32 * h), s); float yas = gur(p * 1.1 + tohum), yos = gur(p * 2.7 + tohum * 3.);
        r = mix(r, rk(202., 172., 146.), .34 * smoothstep(.4, .8, yas)); { sonuc = mix(r, rk(116., 98., 78.), .4 * smoothstep(.6, .85, yos)); return; }
      }
      if (k == 4) { r *= .82 + .22 * gur(p * 1.7 + tohum) + .1 * gur(p * 8.); r = mix(r, r * .7, .6 * smoothstep(.6, .75, gur(p * 1.1 + tohum * 5.))); { sonuc = r * (1. - .14 * in1(.01, .02 + px, abs(fract(p.x * .9 + .3) - .5))); return; } }
      if (k == 5) { // cam giydirme
        vec2 hc = vec2(.3, .36), q = p / hc, f = fract(q), w = cFw / hc; vec2 id = floor(q); float h = k2(id + tohum), s = in1(.35, 1., max(w.x, w.y));
        float kayit = 1. - kutu(f, vec2(.045, .03), vec2(.955, .97), w); float alin = step(f.y, .24);
        vec3 c = camRengi(bak, normalize(cNor), mix(.5, h, .6)); c = mix(c * r * 2.4, r * .5, .28); c = mix(c, c * .62 + r * .06, alin * s); c *= .9 + .2 * gur(vec2(p.x * .5, p.y * .25) + tohum);
        float kati = k2(vec2(floor(id.x / 5.), id.y) + tohum), yan = step(.52, mix(h, kati, .65)) * (1. - alin);
        cIsil += mix(rk(255., 206., 140.), rk(226., 234., 255.), step(.55, k1(kati * 9.))) * yan * mix(.4, .3 + .7 * h, s) * (1. - kayit * s) * cIsik * .9;
        cPuruz = .1; cMetal = .35; { sonuc = mix(c, rk(150., 158., 162.) * .8, kayit * s * .7); return; }
      }
      if (k == 6) { float s = in1(.02, .05, px), o = sin(p.x * 70.); cYuk += o * .006 * s; cPuruz = .55; r *= .92 + .07 * o * s; float pas = smoothstep(.62, .8, gur(p * .45 + tohum * 1.7)) * smoothstep(.45, .8, gur(vec2(p.x * 9., p.y * 1.1) + tohum)); r = mix(r, rk(142., 108., 84.), .38 * pas); { sonuc = r * (.88 + .2 * gur(p * .8)); return; } }
      if (k == 7) { float c = mix(step(.5, fract(p.x * 5.)), .5, smoothstep(.05, .12, px)); r = mix(r, rk(224., 214., 196.), c * step(.4, k1(tohum))); cIsil += r * cIsik * .12; { sonuc = r * (.82 + .24 * gur(p * 3. + tohum)); return; } }
      if (k == 8) { // demir korkuluk: çubuk araları balkon gölgesidir
        float c = in1(.01, .012 + px, abs(fract(p.x / .055) - .5) * .055); c = mix(c, .4, smoothstep(.015, .04, px)); float ray = step(.21, p.y) + step(p.y, .02); { sonuc = mix(rk(70., 66., 60.), r, max(min(1., ray), c)); return; } }
      if (k == 9) { vec2 f = fract(p * vec2(7., 3.)); cPuruz = .16; { sonuc = mix(rk(30., 38., 52.), rk(84., 92., 100.), .6 * min(1., step(f.x, .07) + step(f.y, .04)) * in1(.02, .06, px)); return; } }
      if (k == 10) { cPuruz = .42; cMetal = .4; { sonuc = r * (.88 + .18 * gur(p * 6. + tohum)); return; } }
      if (k == 11) { sonuc = mix(rk(112., 126., 70.), rk(156., 156., 98.), gur(p * 1.4 + tohum)) * (.8 + .35 * gur(p * 12.)); return; }
      if (k == 12) { cPuruz = .08; { sonuc = rk(86., 160., 172.) * (.9 + .2 * gur(p * 6.)); return; } }
      if (k == 13) { vec2 q = p / .12, f = min(fract(q), 1. - fract(q)); float s = in1(.1, .4, px / .12); { sonuc = r * (.86 + .2 * gur(p * 1.2 + tohum)) * mix(.95, (.9 + .16 * k2(floor(q))) * (1. - .3 * in1(.03, .07, min(f.x, f.y))), s); return; } }
      if (k == 14) { r = rk(136., 133., 128.) * (.84 + .2 * gur(cKon.xz * .8) + .12 * gur(cKon.xz * 6.)); { sonuc = mix(r, r * .76, .7 * smoothstep(.66, .7, gur(cKon.xz * .7 + 9.))); return; } }
      if (k == 15) { sonuc = r * (.8 + .2 * step(.1, fract(p.x * 4.)) * step(.1, fract(p.y * 3.))); return; }
      if (k == 16) { // camla kapatılmış balkon, bant pencere: doğrama, bazı gözlerde perde
        vec2 q = p * vec2(4.6, 1.92), f = fract(q), w = cFw * vec2(4.6, 1.92); float h = k2(floor(q) + tohum), pr = step(.55, h), ev = .15 + .85 * step(.5, k1(tohum * .13 + 1.)); vec3 c = camRengi(bak, normalize(cNor), h);
        c = mix(c, rk(206., 198., 180.) * (.82 + .16 * sin(p.x * 120.) * in1(.006, .02, cFw.x)), pr * .6); float dg = 1. - kutu(f, vec2(.07, .05), vec2(.93, .95), w);
        cIsil += rk(255., 206., 146.) * cIsik * ev * (.12 + .3 * pr + .12 * h) * (.55 + .6 * f.y) * (1. - dg); { sonuc = mix(mix(c, r, .12), rk(206., 204., 198.), dg); return; }
      }
      if (k == 17) { vec2 q = p / vec2(.17, .085); q.x += .5 * mod(floor(q.y), 2.); vec2 f = min(fract(q), 1. - fract(q)); float s = in1(.2, .6, px / .085); r = mix(r, rk(196., 186., 170.), .7 * s * in1(.04, .1, min(f.x * 2., f.y))); { sonuc = r * (.84 + .25 * mix(.5, k2(floor(q)), s)); return; } }
      sonuc = r * (.9 + .16 * gur(p * 4. + tohum));
    }`;

  function cepheMalzemesi(isikDeg) {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
    m.onBeforeCompile = (s) => {
      s.uniforms.cIsik = isikDeg;
      s.uniforms.cGur = IZ.gurultuDokusu;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + KOSE)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ncUv = cep.xy / 200.; cSab = vec2(cep.z / 200., cep.w * .01); cKod = kod; cKon = position; cNor = normal; cRenk = pow(renkS.rgb, vec3(2.2));');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PARCA)
        .replace('#include <color_fragment>', 'cFw = fwidth(cUv); cPuruz = .9; cMetal = 0.; cIsil = vec3(0.); cYuk = 0.; cEgik = vec2(0.);\nyuzey(normalize(cameraPosition - cKon), diffuseColor.rgb);')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cPuruz;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cMetal;')
        .replace('#include <normal_fragment_maps>', `
          normal = normalize(normal + vec3(cEgik, 0.));
          { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
            vec3 egim = sign(det) * (dFdx(cYuk) * r1 + dFdy(cYuk) * r2); normal = normalize(abs(det) * normal + egim); }`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += cIsil;');
    };
    m.customProgramCacheKey = () => 'sehir-cephe';
    return m;
  }

  // ---------- Ağ yazıcı: haritayı bölgelere ayırır, her bölge tek çizimdir ----------
  function agYazici(bolgeBoyu) {
    const bolgeler = new Map();
    let duzey = 0; // 0 ana kütle, 1 balkon ve tente, 2 küçük ayrıntı
    // Verilen kurucunun ürettiği yüzleri bir ayrıntı düzeyine yazar
    const ayrinti = (n, kur) => (...a) => { const eski = duzey; duzey = Math.max(eski, n); kur(...a); duzey = eski; };
    let b = null, ox = 0, oy = 0, oz = 0, c = 1, s = 0, tohum = 0;
    const renkOn = {};
    function rgb(r) {
      if (Array.isArray(r)) return r;
      if (!renkOn[r]) { const n = parseInt(r.slice(1), 16); renkOn[r] = [n >> 16, (n >> 8) & 255, n & 255]; }
      return renkOn[r];
    }
    // yok: yüzler hiçbir bölgeye yazılmaz. Çizilmeyecek yapı yine kurulur ki rastgele dizi kaymasın
    function basla(x, y, kot, ry, t, yok) {
      const k = Math.floor(x / bolgeBoyu) + ',' + Math.floor(y / bolgeBoyu);
      if (!bolgeler.has(k)) bolgeler.set(k, { konum: [], normal: [], cep: [], kod: [], renk: [], dizin: [[], [], []] });
      b = yok ? { konum: [], normal: [], cep: [], kod: [], renk: [], dizin: [[], [], []] } : bolgeler.get(k);
      ox = x; oy = kot; oz = -y; c = Math.cos(ry); s = Math.sin(ry); tohum = t;
    }
    // Dörtgen (p3 yoksa üçgen). Köşeler dışarıdan bakınca saat yönünün tersine. kod: [yüzey, düzen, maske, kat]
    function dort(p0, p1, p2, p3, renk, kod, W, u0, v0) {
      const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], q = p3 || p2, bx = q[0] - p0[0], by = q[1] - p0[1], bz = q[2] - p0[2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const L = Math.hypot(nx, ny, nz) || 1, U = Math.hypot(ax, ay, az) || 1;
      nx /= L; ny /= L; nz /= L;
      const ux = ax / U, uy = ay / U, uz = az / U, vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
      const n0 = b.konum.length / 3, r = rgb(renk);
      const dnx = Math.round((nx * c + nz * s) * 127), dny = Math.round(ny * 127), dnz = Math.round((-nx * s + nz * c) * 127);
      (p3 ? [p0, p1, p2, p3] : [p0, p1, p2]).forEach((p) => {
        const dx = p[0] - p0[0], dy = p[1] - p0[1], dz = p[2] - p0[2];
        b.konum.push(ox + p[0] * c + p[2] * s, oy + p[1], oz - p[0] * s + p[2] * c);
        b.normal.push(dnx, dny, dnz, 0);
        b.cep.push(Math.round((dx * ux + dy * uy + dz * uz + (u0 || 0)) * 200), Math.round((dx * vx + dy * vy + dz * vz + (v0 || 0)) * 200), Math.round((W || U) * 200), tohum);
        b.kod.push(kod[0], kod[1] || 0, kod[2] || 0, kod[3] || 0);
        b.renk.push(r[0], r[1], r[2], 255);
      });
      b.dizin[duzey].push(n0, n0 + 1, n0 + 2);
      if (p3) b.dizin[duzey].push(n0, n0 + 2, n0 + 3);
    }
    // Eksenlere paralel kutu; yuz harfleri: o ön (+z), a arka, s sağ (+x), l sol, e üst, t alt
    function kutu(x, y, z, w, h, d, renk, kod, yuz) {
      const a = x - w / 2, e = x + w / 2, f = z - d / 2, g = z + d / 2, t = y + h, k = kod || [Y.duz];
      yuz = yuz || 'oasle';
      if (yuz.includes('o')) dort([a, y, g], [e, y, g], [e, t, g], [a, t, g], renk, k);
      if (yuz.includes('a')) dort([e, y, f], [a, y, f], [a, t, f], [e, t, f], renk, k);
      if (yuz.includes('s')) dort([e, y, g], [e, y, f], [e, t, f], [e, t, g], renk, k);
      if (yuz.includes('l')) dort([a, y, f], [a, y, g], [a, t, g], [a, t, f], renk, k);
      if (yuz.includes('e')) dort([a, t, g], [e, t, g], [e, t, f], [a, t, f], renk, k);
      if (yuz.includes('t')) dort([a, y, f], [e, y, f], [e, y, g], [a, y, g], renk, k);
    }
    async function bitir(sahne, mat, B) {
      let ucgen = 0;
      for (const d of bolgeler.values()) {
        if (B.dolduMu()) await B.soluk();
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(d.konum, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(d.normal), 4, true));
        g.setAttribute('cep', new THREE.BufferAttribute(new Int16Array(d.cep), 4));
        g.setAttribute('kod', new THREE.BufferAttribute(new Uint8Array(d.kod), 4));
        g.setAttribute('renkS', new THREE.BufferAttribute(new Uint8Array(d.renk), 4, true));
        const dizin = d.dizin.flat(), ana = d.dizin[0].length, orta = ana + d.dizin[1].length;
        g.setIndex(new THREE.BufferAttribute(new Uint32Array(dizin), 1));
        g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mat);
        m.castShadow = m.receiveShadow = true;
        // Gölgeye yalnız ana kütleler girer; küçük ayrıntılar uzak bölgelerde çizilmez
        m.onBeforeShadow = () => g.setDrawRange(0, ana);
        m.onBeforeRender = (r, s, kamera) => {
          const u = kamera.position.distanceTo(g.boundingSphere.center) - g.boundingSphere.radius;
          g.setDrawRange(0, u < 60 ? dizin.length : u < 120 ? orta : ana);
        };
        sahne.add(m);
        ucgen += dizin.length / 3;
      }
      return { ucgen, cagri: bolgeler.size };
    }
    return { basla, dort, kutu, bitir, ayrinti };
  }

  // Adım adım kurulur: B.soluk() ana iş parçacığını bir an bırakır (js/sahne.js). Rastgele dizinin sırası adımlardan etkilenmez.
  IZ.kur.sehir = async function (B) {
  const { scene, D, COG, KX0, KY0, KX1, KY1, araziKodu, karada, yasaklar, agaclar, lambalar, yerKonum, dolguKonum, PARK, MEYDAN, rnd, caddeyeUzaklik, yolaYakin } = B;
  const isikDeg = { value: 0 }, zaman = { value: 0 };

  // ---------- Yerleşim yasakları ----------
  // Dış ilçelerin yapıları kent dokusunu etkilemez: merkezdeki binalar yerinde kalsın
  const MERKEZ_YER = IZ.YERLER.filter((v) => COG.ilceler.includes(v.ilce));
  MERKEZ_YER.forEach((y) => yasaklar.push({ x: dolguKonum(y)[0], y: dolguKonum(y)[1], r: y.alan || 7 }));
  yasaklar.push({ x: PARK[0], y: PARK[1], r: 9.6 });
  // Asansör yamacı güneye uzanır
  yasaklar.push({ x: yerKonum('asansor')[0], y: yerKonum('asansor')[1] - 8, r: 9 });
  const FOLKART = yerKonum('folkart');
  const SAZLIK_X = yerKonum('dogal-yasam')[0] + 18;
  const yakin = (x, y, id, r) => Math.hypot(x - yerKonum(id)[0], y - yerKonum(id)[1]) < r;
  const ar = (a, b) => a + rnd() * (b - a), sec = (d) => d[Math.floor(rnd() * d.length)], tam = (a, b) => a + Math.floor(rnd() * (b - a + 1));

  // ---------- İlçeye ve semte göre yapı tipi ----------
  // kat: kat sayısı (dükkân hariç); ara: yandaki yapıyla boşluk (0 = bitişik nizam); geri: kaldırımdan çekilme
  const TIP = {
    kule: () => ({ tur: 'kule', h: ar(6, 13), w: ar(2.0, 2.8), d: ar(2.0, 2.3), ara: 1.6 }),
    ofis: () => ({ tur: 'apartman', kat: tam(3, 5), w: ar(1.9, 2.7), d: ar(1.9, 2.25), ara: 0, dukkan: 0.9 }),
    eski: () => ({ tur: 'eski', kat: rnd() < 0.75 ? 1 : 2, w: ar(1.15, 1.75), d: ar(1.6, 2.1), ara: 0, dukkan: 0.8 }),
    apartman: () => ({ tur: 'apartman', kat: tam(4, 6), w: ar(1.7, 2.5), d: ar(1.9, 2.25), ara: 0, dukkan: 0.7 }),
    orta: () => ({ tur: 'apartman', kat: tam(2, 4), w: ar(1.6, 2.3), d: ar(1.8, 2.2), ara: rnd() < 0.8 ? 0 : 0.35, dukkan: 0.35 }),
    ev: () => ({ tur: 'ev', kat: tam(1, 2), w: ar(1.5, 2.1), d: ar(1.5, 2.0), ara: ar(0.15, 0.7), geri: ar(0, 0.25) }),
    kondu: () => ({ tur: 'kondu', kat: tam(1, 2), w: ar(1.25, 1.8), d: ar(1.3, 1.8), ara: ar(0, 0.45), geri: ar(0, 0.35) }),
    villa: () => ({ tur: 'villa', kat: 2, w: ar(1.6, 2.0), d: ar(1.4, 1.7), ara: ar(1.1, 1.5), geri: 0.45 }),
    tas: () => ({ tur: 'tas', kat: 2, w: ar(1.7, 2.2), d: ar(1.6, 1.9), ara: ar(0.4, 0.9), geri: 0.35 }),
    site: () => ({ tur: 'site', kat: tam(6, 9), w: ar(2.0, 2.6), d: ar(1.7, 2.0), ara: ar(1.1, 1.7), geri: 0.25 }),
    sanayi: () => ({ tur: 'sanayi', h: ar(1.0, 1.5), w: ar(2.6, 3.6), d: ar(2.0, 2.3), ara: ar(0.5, 0.9) })
  };
  function binaTipi(x, y, kod, merkeze) {
    const z = rnd();
    if (yakin(x, y, 'teleferik', 20)) return z < 0.6 ? TIP.ev() : TIP.villa(); // hattın görünümü kapanmasın
    if (Math.hypot(x - FOLKART[0], y - FOLKART[1]) < 17) return z < 0.3 ? TIP.kule() : TIP.ofis();
    if (kod === 1) { // Konak: Kemeraltı'nda eski doku, Alsancak'ta bitişik apartmanlar, yamaçlarda küçük evler
      if (yakin(x, y, 'kemeralti', 20) || yakin(x, y, 'agora', 16)) return TIP.eski();
      if (yakin(x, y, 'ataturk-muzesi', 26) || yakin(x, y, 'alsancak-gari', 24) || yakin(x, y, 'ataturk-aniti', 18)) return z < 0.9 ? TIP.apartman() : TIP.eski();
      if (merkeze < 46) return z < 0.7 ? TIP.orta() : z < 0.85 ? TIP.eski() : TIP.ev();
      return z < 0.2 ? TIP.orta() : z < 0.75 ? TIP.kondu() : TIP.ev();
    }
    if (kod === 3) return z < 0.75 ? TIP.apartman() : TIP.orta(); // Karşıyaka
    if (kod === 2) { // Çiğli: sanayi, kıyıya yakın siteler
      if (yakin(x, y, 'aosb', 26)) return z < 0.85 ? TIP.sanayi() : TIP.ev();
      return z < 0.3 ? TIP.site() : z < 0.7 ? TIP.orta() : TIP.ev();
    }
    if (kod === 4) return z < 0.65 ? TIP.orta() : z < 0.85 ? TIP.kondu() : TIP.ev(); // Bayraklı'nın kule dışı kesimi
    if (kod === 5) return z < 0.3 ? TIP.villa() : z < 0.75 ? TIP.orta() : TIP.ev(); // Bornova
    if (kod === 6) return z < 0.22 ? TIP.tas() : z < 0.55 ? TIP.ev() : TIP.orta(); // Buca: Levanten taş evler
    if (kod === 7) { // Gaziemir: depolar ve alçak konut
      if (yakin(x, y, 'serbest-bolge', 22) || yakin(x, y, 'havalimani', 26) || yakin(x, y, 'fuar-izmir', 20)) return z < 0.75 ? TIP.sanayi() : TIP.ev();
      return z < 0.45 ? TIP.orta() : TIP.ev();
    }
    if (kod === 8) return z < 0.55 ? TIP.kondu() : z < 0.75 ? TIP.ev() : TIP.orta(); // Karabağlar
    if (kod === 9) return z < 0.55 ? TIP.orta() : z < 0.8 ? TIP.villa() : TIP.site(); // Balçova
    if (kod === 10) return z < 0.35 ? TIP.site() : z < 0.75 ? TIP.villa() : TIP.orta(); // Narlıdere
    return TIP.ev();
  }

  // ---------- Yerleşim: yollara koşut sıralar halinde yapı adaları ----------
  const binalar = [], yerIzgara = new Map();
  const kose = (b, pay) => {
    const s = Math.sin(b.ry), c = Math.cos(b.ry), w = b.w / 2 + pay, d = b.d / 2 + pay;
    return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([lx, lz]) => [b.x + lx * c + lz * s, b.y + lx * s - lz * c]);
  };
  function carpisir(a, b) {
    for (const o of [a, b]) {
      const s = Math.sin(o.ry), c = Math.cos(o.ry);
      for (const [ex, ey] of [[c, s], [s, -c]]) {
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        a.k.forEach((p) => { const t = p[0] * ex + p[1] * ey; a0 = Math.min(a0, t); a1 = Math.max(a1, t); });
        b.k.forEach((p) => { const t = p[0] * ex + p[1] * ey; b0 = Math.min(b0, t); b1 = Math.max(b1, t); });
        if (a1 < b0 || b1 < a0) return false;
      }
    }
    return true;
  }
  const kentler = new Map();
  // Yerleşim yalnızca merkezde, cadde boylarında ve yerlerin çevresinde; gerisi ağaçlık
  function kentsel(x, y) {
    const k = (Math.round(x) + 2000) * 8192 + Math.round(y) + 2000;
    if (!kentler.has(k)) kentler.set(k, araziKodu(x, y) !== 11 && (Math.hypot(x, y) < 82 || yolaYakin(x, y) || MERKEZ_YER.some((v) => Math.hypot(x - dolguKonum(v)[0], y - dolguKonum(v)[1]) < 22)));
    return kentler.get(k);
  }
  const yasak = (x, y, pay) => {
    for (let i = 0; i < yasaklar.length; i++) {
      const d = yasaklar[i], dx = x - d.x, dy = y - d.y, r = d.r + (pay || 0);
      if (r > 0 && dx * dx + dy * dy < r * r) return true;
    }
    return false;
  };
  const yerUygun = (x, y) => karada(x, y, 6.6) && kentsel(x, y) && !yasak(x, y);
  // Yapıyı sığıyorsa yerleştirir; sığmazsa nedenini döndürür. Bitişik komşular ortak duvarda buluşur.
  function yerlestir(b) {
    if (!yerUygun(b.x, b.y)) return 'yer';
    b.k = kose(b, -0.03);
    for (let i = 0; i < 4; i++) {
      const p = b.k[i], q = b.k[(i + 1) % 4];
      if (B.yolaDeger(p[0], p[1], 0.42) || B.yolaDeger((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.42)) return 'yol';
    }
    const ci = Math.floor(b.x / 4), cj = Math.floor(b.y / 4);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of yerIzgara.get((ci + i) + ',' + (cj + j)) || []) if (Math.hypot(o.x - b.x, o.y - b.y) < 5 && carpisir(b, o)) return 'dolu';
    const k = ci + ',' + cj;
    if (!yerIzgara.has(k)) yerIzgara.set(k, []);
    yerIzgara.get(k).push(b);
    binalar.push(b);
    return null;
  }
  // Hat: yolun sık örneklenmiş, doğrultusu yumuşatılmış hali
  const hatlar = [], ADIM = 0.25;
  [['cadde', 0.575], ['sokak', 0.375], ['tramvay', 0.4], ['otoyol', 1.7], ['tren', 1.3]].forEach(([sinif, yari]) => (COG.yollar[sinif] || []).forEach((z) => {
    const n = [];
    let kalan = 0;
    for (let i = 1; i < z.length; i++) {
      const a = z[i - 1], b = z[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let t = kalan;
      for (; t < L; t += ADIM) n.push([a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L]);
      kalan = t - L;
    }
    if (n.length < 10) return;
    const yon = n.map((p, i) => { const a = n[Math.max(0, i - 7)], b = n[Math.min(n.length - 1, i + 7)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; });
    hatlar.push({ n, yon, yari, ada: 6.5 + ((hatlar.length * 7) % 5) * 0.6 });
  }));
  const agacBasi = agaclar.length;
  // Sıra düzeni: 0 yola bakar, 1 arka parsel (ara sokağa bakar), sonra ara sokak ve yinele
  const DERIN = 2.3, SOKAK = 1.25, CIFT = DERIN * 2 + 0.3 + SOKAK;
  const araSokak = []; // [x, y, ry, en, boy]
  for (let sira = 0; sira < 8; sira++) {
    const arka = sira % 2 === 1, bas = Math.floor(sira / 2) * CIFT + (arka ? DERIN + 0.3 : 0);
    if (B.dolduMu()) await B.soluk();
    hatlar.forEach((h) => [-1, 1].forEach((yan) => {
      let i = 1;
      while (i < h.n.length - 1) {
        const s = i * ADIM, ada = Math.floor(s / h.ada), kalan = s - ada * h.ada;
        // Ada başındaki dik sokak: aynı hattın bütün sıralarında aynı hizada
        if (kalan < 1.0) { i += Math.max(1, Math.ceil((1.0 - kalan) / ADIM)); continue; }
        const p = h.n[i], [ux, uy] = h.yon[i], nx = -uy * yan, ny = ux * yan, ic = h.yari + 0.6 + bas;
        const ox = p[0] + nx * (ic + 1.1), oy = p[1] + ny * (ic + 1.1);
        if (!yerUygun(ox, oy)) { i += 2; continue; }
        if (rnd() < 0.05) { // cep bahçe, boş parsel
          if (rnd() < 0.8 && caddeyeUzaklik(ox, oy) > 0.6) agaclar.push({ x: ox, y: oy, s: ar(0.55, 0.85), tur: rnd() < 0.15 ? 'selvi' : 'yaprakli' });
          i += 5;
          continue;
        }
        const b = binaTipi(ox, oy, araziKodu(ox, oy), Math.hypot(ox, oy)), geri = b.geri || 0;
        // Ön yüz doğrultusu f: yola (arka sırada ara sokağa) bakar
        const fx = arka ? nx : -nx, fy = arka ? ny : -ny;
        b.d = Math.min(b.d, DERIN - geri);
        b.ry = Math.atan2(fx, -fy);
        b.caddede = sira === 0;
        const uzak = ic + (arka ? DERIN - geri - b.d / 2 : geri + b.d / 2);
        let sonuc = 'dolu', deneme = 0;
        for (; sonuc === 'dolu' && deneme < 5; deneme++) {
          if ((i + deneme) * ADIM + b.w > (ada + 1) * h.ada + 0.1) { b.w -= 0.4; if (b.w < 1.15) break; }
          const q = h.n[Math.min(h.n.length - 1, i + deneme + Math.round(b.w / 2 / ADIM))];
          b.x = q[0] + nx * uzak; b.y = q[1] + ny * uzak;
          sonuc = yerlestir(b);
        }
        if (!sonuc) {
          if (sira > 0) araSokak.push([b.x + fx * (b.d / 2 + geri + SOKAK / 2), b.y + fy * (b.d / 2 + geri + SOKAK / 2), b.ry, b.w + b.ara + 0.3, SOKAK - 0.3]);
          i += Math.max(2, Math.ceil((b.w + b.ara) / ADIM) + deneme - 2);
        } else i += 2;
      }
    }));
  }
  // Yollardan uzakta kalan kent boşlukları: en yakın yola koşut seyrek yapılar; kırsalda bitki örtüsü
  const ormanlik = (x, y) => Math.sin(x * 0.13 + Math.sin(y * 0.09) * 2) + Math.sin(y * 0.17 - x * 0.05) + Math.sin((x + y) * 0.31) * 0.5;
  const yapiYakin = (x, y) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => (yerIzgara.get((Math.floor(x / 4) + i) + ',' + (Math.floor(y / 4) + j)) || []).some((o) => Math.hypot(o.x - x, o.y - y) < 1.5)));
  for (let gx = KX0 + 2; gx < KX1 - 2; gx += 2.6) {
    if (B.dolduMu()) await B.soluk();
    for (let gy = KY0 + 2; gy < KY1 - 2; gy += 2.6) {
      const x = gx + ar(-1.1, 1.1), y = gy + ar(-1.1, 1.1);
      if (!karada(x, y, 3) || yasak(x, y)) continue;
      const kod = araziKodu(x, y), m = Math.hypot(x, y);
      if (kentsel(x, y)) {
        if (rnd() < 0.5 && karada(x, y, 6.6)) {
          const b = binaTipi(x, y, kod, m), e = B.enYakinYol(x, y), yon = (e.x - x) * -e.uy + (e.y - y) * e.ux > 0 ? 1 : -1;
          Object.assign(b, { x, y, ry: Math.atan2(-e.uy * yon, -e.ux * yon) });
          if (!yerlestir(b)) continue;
        }
        // Avlu ve sokak ağaçları
        if (rnd() < 0.4 && caddeyeUzaklik(x, y) > 0.7 && !yapiYakin(x, y)) agaclar.push({ x, y, s: ar(0.45, 0.8), tur: rnd() < 0.12 ? 'selvi' : rnd() < 0.1 ? 'palmiye' : 'yaprakli' });
        continue;
      }
      if (caddeyeUzaklik(x, y) < 1) continue;
      // Kırsal bitki örtüsü: batı kıyısında sazlık, güneybatı yamaçlarında zeytinlik, dağlarda çamlık
      const o = ormanlik(x, y), bolge = kod === 2 && x < SAZLIK_X ? 'sazlik' : kod === 8 || kod === 9 || kod === 10 || (kod === 11 && x < -20 && y < 0) ? 'zeytin' : kod === 11 || m > 112 ? 'cam' : 'karisik';
      if (bolge === 'zeytin') {
        if (o > 0.1) { if (rnd() < 0.7) agaclar.push({ x: gx + ar(-0.25, 0.25), y: gy + ar(-0.25, 0.25), s: ar(0.6, 0.85), tur: 'zeytin' }); } // dikim sırası
        else if (o < -0.9 && rnd() < 0.7) agaclar.push({ x, y, s: ar(0.8, 1.2), tur: 'cam' });
      } else if (bolge === 'cam') {
        if (o > 0.45 && rnd() < 0.7) agaclar.push({ x, y, s: ar(0.85, 1.45), tur: 'cam' });
        else if (rnd() < 0.05) agaclar.push({ x, y, s: ar(0.7, 1.1), tur: 'yaprakli' });
      } else if (bolge === 'sazlik') {
        if (rnd() < 0.55) agaclar.push({ x, y, s: ar(0.7, 1.2), tur: 'saz' });
      } else if (rnd() < (o > 0.5 ? 0.6 : 0.08)) agaclar.push({ x, y, s: ar(0.7, 1.2), tur: 'yaprakli' });
    }
  }

  // ---------- Cumhuriyet Meydanı: anıtın çevresi açık ----------
  // Yapılar yerleştikten sonra boşaltılır ki kentin geri kalanındaki rastgele düzen değişmesin
  const ANIT = yerKonum('ataturk-aniti'), ANIT_YON = COG.yon['ataturk-aniti'], ANIT_ACIK = 12.5;
  const meydanda = (o) => Math.hypot(o.x - ANIT[0], o.y - ANIT[1]) < ANIT_ACIK;
  for (let i = binalar.length - 1; i >= 0; i--) if (meydanda(binalar[i])) binalar.splice(i, 1);
  for (let i = agaclar.length - 1; i >= agacBasi; i--) if (meydanda(agaclar[i])) agaclar.splice(i, 1);
  yasaklar.push({ x: ANIT[0], y: ANIT[1], r: ANIT_ACIK });

  // ---------- Tepenin eteğine alınan yerler: yeni çevresi açık ----------
  // Bu yerler eteğe kaydırılır (js/sahne.js, ETEKTE) ama kent ilk konumlarına göre kurulur. Yeni yerlerine düşen yapılar ve ağaçlar
  // listeden çıkarılmaz, yalnız çizilmez: rastgele dizi kaymaz, kentin geri kalanı olduğu gibi kalır.
  const ETEK_ACIK = 5.6;
  MERKEZ_YER.filter((v) => v.dolgu).forEach((v) => {
    const uzak = (o) => Math.hypot(o.x - v.konum[0], o.y - v.konum[1]);
    binalar.forEach((b) => { if (uzak(b) < ETEK_ACIK) b.yok = true; });
    agaclar.forEach((a) => { if (uzak(a) < (v.alan || 7) + 0.4) a.s = 0; });
    yasaklar.push({ x: v.konum[0], y: v.konum[1], r: ETEK_ACIK });
  });

  // ---------- Renkler: solgun sıva, ağarmış kiremit ----------
  const SIVA = ['#ddd3c0', '#d8c9ae', '#dcc6b0', '#cfc6b8', '#d9d6cd', '#c9cdca', '#d6bfa6', '#e0d6bd', '#c7b8a2', '#d2cfc6', '#cdb59c', '#e2ddd1'];
  const PALET = {
    kule: ['#6f8c9c', '#7f98a2', '#5f7f90', '#88979a'],
    eski: ['#d5c3a0', '#cdb48d', '#d9c8ac', '#c3a988', '#dcd2bd', '#c9b7a4', '#b9c0b6'],
    apartman: SIVA, ev: SIVA,
    kondu: ['#d6c8ab', '#c9a78f', '#b5c3c6', '#d3bd8c', '#c2c8b0', '#cba08c', '#d8d3c6', '#b9afa2'],
    villa: ['#e4dfd4', '#ddd3c0', '#d8c9b2', '#e6e3dc'],
    tas: ['#cbb891', '#bfae8a', '#d2c29f'],
    site: ['#d9d6cd', '#cfd2d0', '#d8ccb8', '#c5cbce', '#cfc0ae'],
    sanayi: ['#b3b9bb', '#a3a9aa', '#c4c5c0', '#a5b0b8', '#c6c0b0']
  };
  const KIREMIT = ['#ab6a50', '#a3624a', '#b57a5d', '#98604a', '#ad7f66', '#a06e57'], TENTE = ['#8d4a40', '#4f6b5c', '#b08a52', '#4c6178', '#a08f78', '#7c5a4c'];
  const DAM = ['#a59d90', '#b3a99a', '#968f85', '#ab9688', '#bcb5a8'], DEMIR = ['#5b5a57', '#84817a', '#c9c6be', '#6b5646'];
  const tonla = (r, k) => { const n = parseInt(r.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k)))); };

  // ---------- Yapı kurucular (yerel eksen: +z yola bakan ön yüz) ----------
  const ag = agYazici(48), q = ag.dort, kutu = ag.kutu;
  const sagir = (H) => [Y.sagir, 0, 0, Math.min(255, Math.round(H * 10))];
  function duvarlar(w, d, h, renk, on, yan, arka, sol) {
    const a = w / 2, b = d / 2;
    q([-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b], renk, on);
    q([a, 0, -b], [-a, 0, -b], [-a, h, -b], [a, h, -b], renk, arka);
    q([a, 0, b], [a, 0, -b], [a, h, -b], [a, h, b], renk, yan);
    q([-a, 0, -b], [-a, 0, b], [-a, h, b], [-a, h, -b], renk, sol || yan);
  }
  function parapet(w, d, y, renk, dam) {
    const a = w / 2, b = d / 2, e = 0.06, t = y + 0.17, ust = tonla(renk, 1.06), k = [Y.duz], ic = sagir(0.4), c = a - e, f = b - e;
    q([-a, t, b], [a, t, b], [c, t, f], [-c, t, f], ust, k); q([a, t, -b], [-a, t, -b], [-c, t, -f], [c, t, -f], ust, k);
    q([a, t, b], [a, t, -b], [c, t, -f], [c, t, f], ust, k); q([-a, t, -b], [-a, t, b], [-c, t, f], [-c, t, -f], ust, k);
    q([c, y, f], [-c, y, f], [-c, t, f], [c, t, f], renk, ic); q([-c, y, -f], [c, y, -f], [c, t, -f], [-c, t, -f], renk, ic);
    q([c, y, -f], [c, y, f], [c, t, f], [c, t, -f], renk, ic); q([-c, y, f], [-c, y, -f], [-c, t, -f], [-c, t, f], renk, ic);
    q([-c, y, f], [c, y, f], [c, y, -f], [-c, y, -f], dam, [Y.dam]);
  }
  // Kırma çatı: saçak kutusu (alın ve saçak altı) üstünde dört eğim
  function kirma(cx, cz, w, d, y, h, s, renk) {
    const a = w / 2 + s, b = d / 2 + s, k = [Y.kiremit], t = y + 0.045, m = t + h, P = (x, yy, z) => [cx + x, yy, cz + z];
    const uzunX = a >= b, r = Math.abs(a - b), A = uzunX ? P(-r, m, 0) : P(0, m, r), C = uzunX ? P(r, m, 0) : P(0, m, -r);
    if (uzunX) {
      q(P(-a, t, b), P(a, t, b), C, A, renk, k); q(P(a, t, -b), P(-a, t, -b), A, C, renk, k);
      q(P(a, t, b), P(a, t, -b), C, null, renk, k); q(P(-a, t, -b), P(-a, t, b), A, null, renk, k);
    } else {
      q(P(a, t, b), P(a, t, -b), C, A, renk, k); q(P(-a, t, -b), P(-a, t, b), A, C, renk, k);
      q(P(-a, t, b), P(a, t, b), A, null, renk, k); q(P(a, t, -b), P(-a, t, -b), C, null, renk, k);
    }
    kutu(cx, y, cz, a * 2, 0.045, b * 2, '#c9bfae', null, 'oaslt');
  }
  // Beşik çatı: mahya yola koşut; yan yüzler kalkan duvarıdır
  function besik(w, d, y, h, s, renk, duvar) {
    const a = w / 2, b = d / 2 + s, k = [Y.kiremit], t = y - h * s / (d / 2);
    q([-a, t, b], [a, t, b], [a, y + h, 0], [-a, y + h, 0], renk, k); q([a, t, -b], [-a, t, -b], [-a, y + h, 0], [a, y + h, 0], renk, k);
    for (const z of [1, -1]) {
      q([-a * z, t - 0.04, b * z], [a * z, t - 0.04, b * z], [a * z, t, b * z], [-a * z, t, b * z], '#b9ad9a', [Y.duz]);
      q([-a * z, t - 0.04, (b - s) * z], [a * z, t - 0.04, (b - s) * z], [a * z, t - 0.04, b * z], [-a * z, t - 0.04, b * z], '#8d8272', [Y.duz]);
    }
    q([a, y, d / 2], [a, y, -d / 2], [a, y + h - 0.01, 0], null, duvar, sagir(2)); q([-a, y, -d / 2], [-a, y, d / 2], [-a, y + h - 0.01, 0], null, duvar, sagir(2));
  }
  const baca = ag.ayrinti(2, (x, y, z, h) => { kutu(x, y, z, 0.13, h, 0.13, '#b7a28c', null, 'oasl'); kutu(x, y + h, z, 0.18, 0.035, 0.18, '#8d8274'); });
  // Güneş enerjili su ısıtıcısı: eğik panel, yatay depo, ayaklar
  const isitici = ag.ayrinti(2, (x, y, z) => {
    const w = 0.2, tepe = y + 0.3, a = [x - w, y + 0.05, z + 0.2], b = [x + w, y + 0.05, z + 0.2], c = [x + w, tepe, z - 0.12], d = [x - w, tepe, z - 0.12];
    q(a, b, c, d, '#2d3644', [Y.panel]); q(b, a, d, c, '#8c9092', [Y.metal]);
    const r = 0.065, my = tepe + 0.05, mz = z - 0.17, N = 6;
    for (let i = 0; i < N; i++) {
      const t0 = (i / N) * Math.PI * 2, t1 = ((i + 1) / N) * Math.PI * 2, y0 = my + Math.sin(t0) * r, z0 = mz + Math.cos(t0) * r, y1 = my + Math.sin(t1) * r, z1 = mz + Math.cos(t1) * r;
      q([x - 0.22, y0, z0], [x + 0.22, y0, z0], [x + 0.22, y1, z1], [x - 0.22, y1, z1], '#c4c7c6', [Y.metal]);
      q([x + 0.22, my, mz], [x + 0.22, y1, z1], [x + 0.22, y0, z0], null, '#aeb2b1', [Y.metal]);
    }
    for (const sx of [-0.17, 0.17]) kutu(x + sx, y, z - 0.17, 0.02, 0.3, 0.02, '#8c9092', [Y.metal], 'oa');
  });
  const canak = ag.ayrinti(2, (x, y, z) => {
    kutu(x, y, z, 0.02, 0.2, 0.02, '#777a7b', [Y.metal], 'oasl');
    const N = 7, M = [x, y + 0.22, z + 0.02], K = (i) => { const t = (i / N) * Math.PI * 2; return [x + Math.cos(t) * 0.1, y + 0.25 + Math.sin(t) * 0.09, z + 0.08]; };
    for (let i = 0; i < N; i++) { q(M, K(i), K(i + 1), null, '#c9cac6', [Y.duz]); q(M, K(i + 1), K(i), null, '#a9aaa6', [Y.duz]); }
  });
  const klima = ag.ayrinti(2, (x, y, z, yan) => (yan ? kutu(x + 0.045, y, z, 0.09, 0.13, 0.19, '#d3d2cc', [Y.metal], 'oaset') : kutu(x, y, z + 0.045, 0.19, 0.13, 0.09, '#d3d2cc', [Y.metal], 'oaslet')));
  function damEsyasi(w, d, y, renk, cok) {
    const a = w / 2 - 0.35, b = d / 2 - 0.35;
    if (cok && w > 1.6) { // merdiven ve asansör kulesi
      const x = ar(-a, a) * 0.5, z = -b * 0.6, kw = ar(0.5, 0.7), kd = ar(0.5, 0.65), kh = ar(0.42, 0.55), f = z + kd / 2 + 0.008;
      kutu(x, y, z, kw, kh, kd, renk, sagir(0.5), 'oasl');
      q([x - 0.1, y, f], [x + 0.1, y, f], [x + 0.1, y + 0.34, f], [x - 0.1, y + 0.34, f], '#77756f', [Y.kapi]);
      kutu(x, y + kh, z, kw + 0.12, 0.05, kd + 0.12, '#bdb4a5', [Y.dam], 'oaslet');
      if (rnd() < 0.5) canak(x + 0.1, y + kh + 0.05, z);
    }
    const n = cok ? tam(1, 3) : tam(0, 2);
    for (let i = 0; i < n; i++) isitici(-a * 0.8 + (i + 0.5) * (1.6 * a / n) + ar(-0.06, 0.06), y, b * 0.55 + ar(-0.12, 0.1));
    if (rnd() < 0.55) baca(ar(-a, a), y, -b - 0.05, ar(0.3, 0.42));
    if (rnd() < 0.4) canak(ar(-a, a), y, ar(-0.1, 0.2));
    if (rnd() < 0.25) kutu(ar(-a, a), y, -b * 0.2, 0.24, 0.26, 0.24, sec(['#c9ccca', '#6c7f8d', '#b8b3a6']), [Y.metal]); // su deposu
  }
  // Balkon çiçeği: korkuluğa asılı saksı, yeşillik ve sardunya. Kendi sayacıyla seçilir; rnd() sırası, yani şehrin düzeni değişmez
  const CICEK = ['#a8434a', '#b5637a', '#bd8292', '#94567c', '#d8d0c2'];
  let cicekSira = 0;
  const cicek = ag.ayrinti(2, (x, y, z, w, r) => {
    const n = w > 1 ? 2 : 1, en = Math.min(0.34, w * 0.55), renk = CICEK[Math.floor(r * 97) % CICEK.length];
    for (let i = 0; i < n; i++) {
      const cx = x + (n > 1 ? (i - 0.5) * w * 0.55 : (r - 0.17) * w * 0.4);
      kutu(cx, y, z, en, 0.07, 0.07, '#8f6450', null, 'osl');
      kutu(cx, y + 0.06, z, en * 1.05, 0.06, 0.1, '#66784f', null, 'osle');
      for (const [k, e] of [[-0.4, 0.01], [-0.16, -0.022], [0.1, 0.014], [0.38, -0.012]]) kutu(cx + en * k, y + 0.085 + e, z + 0.032, 0.036, 0.034, 0.05 + e, renk, null, 'ose');
    }
  });
  // Balkon: döşeme; dolu parapet, demir korkuluk ya da camla kapatılmış
  const balkon = ag.ayrinti(1, (x, y, z, w, der, renk, tip, demir) => {
    const a = w / 2, f = z + der, kd = tip === 'demir' ? [Y.korkuluk] : tip === 'cam' ? [Y.seracam] : [Y.duz], kr = tip === 'demir' ? demir : renk, h = tip === 'cam' ? 0.52 : 0.24, y0 = y + 0.01, t = y + h;
    kutu(x, y - 0.05, z + der / 2, w, 0.06, der, '#c9c2b4', null, tip === 'cam' ? 'oslt' : 'oslet');
    q([x - a, y0, f], [x + a, y0, f], [x + a, t, f], [x - a, t, f], kr, kd);
    q([x + a, y0, f], [x + a, y0, z], [x + a, t, z], [x + a, t, f], kr, kd);
    q([x - a, y0, z], [x - a, y0, f], [x - a, t, f], [x - a, t, z], kr, kd);
    if (tip === 'cam') { q([x - a, t, f], [x + a, t, f], [x + a, t, z], [x - a, t, z], '#b8b4aa', [Y.dam]); return; }
    const e = 0.035;
    q([x + a, y0, f - e], [x - a, y0, f - e], [x - a, t, f - e], [x + a, t, f - e], tonla(kr, 0.72), kd);
    q([x - a, t, f], [x + a, t, f], [x + a, t, f - e], [x - a, t, f - e], tonla(kr, 1.05), [Y.duz]);
    const r = Math.sin(++cicekSira * 12.9898) * 43758.5453, c = r - Math.floor(r);
    if (c < 0.34) cicek(x, y0 + 0.12, f + 0.04, w, c);
  });
  const tente = ag.ayrinti(1, (x, y, z, w, der, renk) => {
    const a = w / 2, k = [Y.tente], f = z + der;
    q([x - a, y - 0.13, f], [x + a, y - 0.13, f], [x + a, y, z], [x - a, y, z], renk, k);
    q([x + a, y - 0.13, f], [x - a, y - 0.13, f], [x - a, y, z], [x + a, y, z], tonla(renk, 0.6), k);
    q([x - a, y - 0.19, f], [x + a, y - 0.19, f], [x + a, y - 0.13, f], [x - a, y - 0.13, f], renk, k);
  });

  function apartman(b, renk, duzen) {
    const dk = b.dukkan && b.caddede && rnd() < b.dukkan ? 1 : 0, z0 = dk ? DUKKAN : 0, H = z0 + b.kat * KAT, U = H + 0.17, w = b.w, d = b.d, bitisik = b.ara === 0;
    const n = sutunSayisi(w, duzen), cw = (w - 0.16) / n, sx = (i) => -w / 2 + 0.08 + (i + 0.5) * cw, on = d / 2, cikma = bitisik && rnd() < 0.55 ? 0.13 : 0;
    // Balkon düzeni: tek sütun, iki kenar, boydan boya ya da yok
    const bd = rnd(), boydan = bd >= 0.7 && bd < 0.85 && duzen !== DUZEN.site;
    let maske = 0;
    if (duzen === DUZEN.site) maske = 1 | (1 << (n - 1));
    else if (bd < 0.35) maske = 1 << tam(0, n - 1);
    else if (bd < 0.7) maske = 1 | (1 << (n - 1));
    else if (boydan) maske = (1 << n) - 1;
    const onK = [Y.cephe, duzen, maske + dk * DUKKANLI, b.kat], pencereliYan = [Y.cephe, duzen, KAPISIZ, b.kat + dk], yanK = [b.sag, b.sol].map((k) => (k ? sagir(H) : pencereliYan)), arkaK = [Y.cephe, duzen, KAPISIZ, b.kat + dk];
    if (cikma) { // zemin kat geri çekik, üst katlar kaldırıma çıkma yapar
      const a = w / 2, f = on - cikma, v = dk ? z0 : KAT;
      q([-a, 0, f], [a, 0, f], [a, v, f], [-a, v, f], renk, onK);
      q([-a, v, on], [a, v, on], [a, U, on], [-a, U, on], renk, onK, w, 0, v);
      q([-a, v, f], [a, v, f], [a, v, on], [-a, v, on], '#a59b8c', [Y.duz]);
      q([a, 0, -on], [-a, 0, -on], [-a, U, -on], [a, U, -on], renk, arkaK);
      q([a, 0, f], [a, 0, -on], [a, U, -on], [a, U, f], renk, yanK[0]); q([a, v, on], [a, v, f], [a, U, f], [a, U, on], renk, sagir(H));
      q([-a, 0, -on], [-a, 0, f], [-a, U, f], [-a, U, -on], renk, yanK[1]); q([-a, v, f], [-a, v, on], [-a, U, on], [-a, U, f], renk, sagir(H));
    } else duvarlar(w, d, U, renk, onK, yanK[0], arkaK, yanK[1]);
    const tip = rnd() < 0.42 ? 'dolu' : 'demir', demir = sec(DEMIR), der = ar(0.24, 0.34), bRenk = rnd() < 0.5 ? renk : '#d8d4c9';
    for (let k = dk ? 0 : 1; k < b.kat; k++) {
      const y = z0 + k * KAT;
      if (boydan) balkon(0, y, on, w - 0.12, der, bRenk, tip, demir);
      else for (let i = 0; i < n; i++) if (maske & (1 << i)) balkon(sx(i), y, on, Math.min(cw * 1.02, 0.66), der, bRenk, rnd() < 0.1 ? 'cam' : tip, demir);
      // Klimalar: pencere yanında, düzensiz
      if (!boydan) for (let i = 0; i < n; i++) if (!(maske & (1 << i)) && rnd() < 0.24) klima(sx(i) + cw * 0.47 * (i === n - 1 ? -1 : 1), y + 0.05, on);
      if (rnd() < 0.2) klima(-w * 0.3, y + 0.05, -on - 0.09);
    }
    if (dk) { const m = Math.max(1, Math.floor(w / 1.15 + 0.3)), dw = w / m; for (let i = 0; i < m; i++) if (rnd() < 0.42) tente(-w / 2 + (i + 0.5) * dw, 0.65, on - cikma, dw * 0.86, ar(0.3, 0.4), sec(TENTE)); }
    const v0 = cikma ? z0 || KAT : 0;
    kutu(w / 2 - 0.05, v0, on + 0.02, 0.035, U - v0 - 0.1, 0.035, '#b5afa3', null, 'osl'); // yağmur oluğu
    if (rnd() < (b.kat <= 2 ? 0.5 : 0.24)) {
      if (bitisik) besik(w, d, U, 0.42, 0.12, sec(KIREMIT), renk); else kirma(0, 0, w, d, U, 0.5, 0.14, sec(KIREMIT));
      if (rnd() < 0.7) baca(ar(-0.4, 0.4), U + 0.1, -0.25, 0.5);
      if (rnd() < 0.45) isitici(ar(-0.3, 0.3), U + 0.16, d * 0.27);
    } else { parapet(w, d, H, renk, sec(DAM)); damEsyasi(w, d, H, renk, b.kat > 2); }
  }
  function eskiEv(b, renk) {
    const dk = b.caddede && rnd() < b.dukkan ? 1 : 0, z0 = dk ? DUKKAN : 0, kat = b.kat + 1 - dk, H = z0 + kat * KAT, w = b.w, d = b.d, on = d / 2;
    const arkaK = [Y.cephe, DUZEN.eski, KAPISIZ, kat + dk];
    duvarlar(w, d, H, renk, [Y.cephe, DUZEN.eski, dk * DUKKANLI, kat], b.sag ? sagir(H) : arkaK, arkaK, b.sol ? sagir(H) : arkaK);
    if (rnd() < 0.62) { // cumba: payandalı ahşap çıkma
      const v = z0 || KAT, ust = kat - 1 + dk, cw = w * ar(0.45, 0.7), a = cw / 2, der = 0.27, f = on + der, t = v + KAT * ust - 0.12, cr = rnd() < 0.5 ? renk : sec(['#a98f72', '#b7a68c', '#8f9d94', '#c9b698']);
      q([-a, v, f], [a, v, f], [a, t, f], [-a, t, f], cr, [Y.cephe, DUZEN.eski, KAPISIZ, ust]);
      q([a, v, f], [a, v, on], [a, t, on], [a, t, f], cr, sagir(2)); q([-a, v, on], [-a, v, f], [-a, t, f], [-a, t, on], cr, sagir(2));
      q([-a, v, on], [a, v, on], [a, v, f], [-a, v, f], '#7d6a55', [Y.duz]);
      kutu(0, t, on + der / 2 + 0.03, cw + 0.12, 0.05, der + 0.08, '#8b7258', null, 'oslet');
      for (const s of [-1, 1]) { const x = s * a * 0.82; q([x - 0.025, v - 0.24, on + 0.005], [x + 0.025, v - 0.24, on + 0.005], [x + 0.025, v, f - 0.05], [x - 0.025, v, f - 0.05], '#7d6a55', [Y.duz]); }
    } else if (dk && rnd() < 0.7) tente(0, 0.65, on, w * 0.88, 0.42, sec(TENTE));
    besik(w, d, H, ar(0.42, 0.58), 0.16, sec(KIREMIT), renk);
    if (rnd() < 0.7) baca(ar(-0.25, 0.25) * w, H + 0.1, -d * 0.2, 0.55);
    if (rnd() < 0.25) klima(w * 0.36, z0 + KAT * 0.1, on);
  }
  function ev(b, renk) {
    const H = b.kat * KAT + 0.06, w = b.w, d = b.d, yan = [Y.cephe, DUZEN.ev, KAPISIZ, b.kat];
    duvarlar(w, d, H, renk, [Y.cephe, DUZEN.ev, 0, b.kat], yan, yan);
    kutu(0, 0, 0, w + 0.05, 0.07, d + 0.05, '#a89c89', sagir(0.1)); // taş subasman
    if (b.kat > 1 && rnd() < 0.7) balkon(-w * 0.2, KAT, d / 2, w * 0.5, 0.3, renk, rnd() < 0.6 ? 'demir' : 'dolu', sec(DEMIR)); else tente(0, 0.66, d / 2, 0.5, 0.26, '#97644f');
    kirma(0, 0, w, d, H, ar(0.42, 0.55), 0.17, sec(KIREMIT));
    if (rnd() < 0.8) baca(w * 0.22, H + 0.1, -d * 0.16, 0.5);
    if (rnd() < 0.5) isitici(ar(-0.25, 0.25), H + 0.22, d * 0.22);
    if (rnd() < 0.3) klima(w / 2, 0.3, ar(-0.3, 0.3), true);
  }
  function kondu(b, renk) {
    const H = b.kat * KAT, w = b.w, d = b.d, dam = rnd() < 0.55, u = dam ? H + 0.17 : H, tuglali = rnd() < 0.22;
    duvarlar(w, d, u, renk, [Y.cephe, DUZEN.ev, 0, b.kat], sagir(H), [Y.cephe, DUZEN.ev, KAPISIZ, b.kat]);
    if (tuglali) { const a = w / 2 + 0.012, f = d / 2; q([a, 0, f], [a, 0, -f], [a, u, -f], [a, u, f], '#a07058', [Y.tugla]); q([-a, 0, -f], [-a, 0, f], [-a, u, f], [-a, u, -f], '#a07058', [Y.tugla]); } // sıvasız yan duvar
    if (dam) {
      parapet(w, d, H, renk, sec(DAM));
      if (rnd() < 0.45) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) kutu(sx * (w / 2 - 0.14), H, sz * (d / 2 - 0.14), 0.09, 0.42, 0.09, '#a9a298'); // çıkılmamış katın filizleri
      if (rnd() < 0.7) isitici(0, H, 0.1);
      if (rnd() < 0.5) canak(w * 0.25, H, -d * 0.2);
    } else { kirma(0, 0, w, d, H, ar(0.3, 0.42), 0.12, sec(KIREMIT)); baca(-w * 0.2, H + 0.06, -d * 0.18, 0.42); }
    if (b.kat > 1 && rnd() < 0.5) balkon(0, KAT, d / 2, w * 0.6, 0.26, renk, 'demir', sec(DEMIR));
  }
  function villa(b, renk) {
    const H = b.kat * KAT + 0.04, w = b.w, d = b.d, on = d / 2, yan = [Y.cephe, DUZEN.ev, KAPISIZ, b.kat], kr = sec(KIREMIT), gw = w + 1.0, gd = d + 0.8, kx = w * 0.24, kh = KAT * 1.02;
    // Bahçe: çim, taş yol, çit, bazılarında havuz
    q([-gw / 2, 0.035, gd / 2], [gw / 2, 0.035, gd / 2], [gw / 2, 0.035, -gd / 2], [-gw / 2, 0.035, -gd / 2], '#8c9a5e', [Y.cim]);
    q([-0.14, 0.055, gd / 2], [0.14, 0.055, gd / 2], [0.14, 0.055, on], [-0.14, 0.055, on], '#c5b99f', [Y.parke]);
    for (const [x, z, cw, cd] of [[-gw / 2, 0, 0.09, gd], [gw / 2, 0, 0.09, gd], [0, -gd / 2, gw, 0.09], [-gw / 4 - 0.1, gd / 2, gw / 2 - 0.2, 0.09], [gw / 4 + 0.1, gd / 2, gw / 2 - 0.2, 0.09]]) kutu(x, 0, z, cw, 0.24, cd, '#5f7046', [Y.cim]);
    if (rnd() < 0.35) { kutu(-w / 2 - 0.25, 0.02, 0, 0.42, 0.05, 0.95, '#d6cdb8', [Y.parke]); q([-w / 2 - 0.41, 0.09, 0.4], [-w / 2 - 0.09, 0.09, 0.4], [-w / 2 - 0.09, 0.09, -0.4], [-w / 2 - 0.41, 0.09, -0.4], '#6fb0ba', [Y.su]); }
    duvarlar(w, d, H, renk, [Y.cephe, DUZEN.ev, 0, b.kat], yan, yan);
    // Öne çıkan tek katlı kanat
    kutu(kx, 0, on + 0.16, w * 0.46, kh, 0.32, renk, [Y.cephe, DUZEN.ev, KAPISIZ, 1], 'osl'); kirma(kx, on + 0.16, w * 0.46, 0.32, kh, 0.16, 0.07, kr);
    balkon(-w * 0.25, KAT, on, w * 0.38, 0.28, '#d9d4c8', 'dolu', '#d9d4c8');
    kirma(0, 0, w, d, H, ar(0.46, 0.58), 0.2, kr);
    baca(-w * 0.25, H + 0.12, -d * 0.14, 0.5);
    if (rnd() < 0.6) isitici(w * 0.12, H + 0.24, d * 0.2);
  }
  function tasEv(b, renk) {
    const H = b.kat * KAT + 0.1, w = b.w, d = b.d, a = w / 2, on = d / 2, yan = [Y.cephe, DUZEN.tas, KAPISIZ, b.kat], kr = sec(KIREMIT), acik = tonla(renk, 1.13);
    duvarlar(w, d, H, renk, [Y.cephe, DUZEN.tas, 0, b.kat], yan, yan);
    kutu(0, 0, 0, w + 0.07, 0.1, d + 0.07, tonla(renk, 0.86), sagir(0.1));
    // Köşe taşları, kat silmesi, saçak kornişi
    for (const sx of [-1, 1]) kutu(sx * (a - 0.05), 0.1, on, 0.13, H - 0.18, 0.05, acik, [Y.parke], 'osl');
    kutu(0, KAT - 0.01, on, w, 0.05, 0.07, acik, null, 'oet'); kutu(0, H - 0.08, 0, w + 0.12, 0.08, d + 0.12, acik, null, 'oaslt');
    // Giriş: iki sütunlu portik, üstünde demir korkuluklu balkon
    for (const sx of [-0.29, 0.29]) kutu(sx, 0, on + 0.28, 0.07, KAT - 0.06, 0.07, '#d8d0bc', null, 'oasl');
    kutu(0, 0, on + 0.2, 0.8, 0.06, 0.36, '#c9bfa8'); balkon(0, KAT, on, 0.72, 0.36, '#d8d0bc', 'demir', '#4d4a45');
    kirma(0, 0, w, d, H, 0.5, 0.12, kr);
    if (rnd() < 0.5) { // üçgen alınlık
      const f = on + 0.13, y = H + 0.03;
      q([-0.42, y, f - 0.03], [0.42, y, f - 0.03], [0, y + 0.32, f - 0.03], null, renk, sagir(0.4));
      q([0.47, y - 0.02, f], [0.47, y - 0.02, 0.1], [0, y + 0.36, 0.1], [0, y + 0.36, f], kr, [Y.kiremit]); q([-0.47, y - 0.02, 0.1], [-0.47, y - 0.02, f], [0, y + 0.36, f], [0, y + 0.36, 0.1], kr, [Y.kiremit]);
    }
    for (const sx of [-0.3, 0.3]) baca(sx * w, H + 0.05, -d * 0.1, 0.62);
  }
  function sanayi(b, renk) {
    const w = b.w, d = b.d, h = b.h, a = w / 2, on = d / 2, sac = [Y.oluklu], dam = '#a7a9a5';
    duvarlar(w, d, h, renk, sac, sac, sac);
    kutu(0, 0, 0, w + 0.02, 0.28, d + 0.02, '#a39c90', sagir(0.3));
    // Yükleme kapıları, bant pencere ve saçak
    for (let x = -a + 0.5; x < a - 0.3; x += 0.95) q([x - 0.27, 0, on + 0.025], [x + 0.27, 0, on + 0.025], [x + 0.27, 0.58, on + 0.025], [x - 0.27, 0.58, on + 0.025], sec(['#8b9094', '#7c8a90', '#9a8f7c']), sac);
    kutu(0, 0.64, on + 0.16, w * 0.94, 0.04, 0.32, '#8d9294', [Y.metal], 'oslet');
    if (h > 1.05) kutu(0, 0.8, on, w * 0.9, 0.16, 0.03, '#9fb0b6', [Y.seracam], 'oet');
    if (rnd() < 0.62) { // şed çatı: dik yüz cam, eğik yüz sac
      const n = Math.max(3, Math.round(w / 0.8)), k = w / n, t = h + 0.4;
      for (let i = 0; i < n; i++) {
        const x0 = -a + i * k, x1 = x0 + k;
        q([x0, h, -on], [x0, h, on], [x0, t, on], [x0, t, -on], '#9fb0b6', [Y.seracam]); q([x1, h, on], [x1, h, -on], [x0, t, -on], [x0, t, on], dam, sac);
        q([x0, h, on], [x1, h, on], [x0, t, on], null, renk, sac); q([x1, h, -on], [x0, h, -on], [x0, t, -on], null, renk, sac);
      }
    } else {
      const t = h + 0.32, s = 0.05;
      q([-a - s, h, on + s], [a + s, h, on + s], [a + s, t, 0], [-a - s, t, 0], dam, sac); q([a + s, h, -on - s], [-a - s, h, -on - s], [-a - s, t, 0], [a + s, t, 0], dam, sac);
      q([a, h, on], [a, h, -on], [a, t, 0], null, renk, sac); q([-a, h, -on], [-a, h, on], [-a, t, 0], null, renk, sac);
      for (let i = -1; i <= 1; i++) kutu(i * w * 0.28, t - 0.04, 0, 0.14, 0.16, 0.14, '#9da3a5', [Y.metal]);
    }
    if (rnd() < 0.3) kutu(a - 0.3, h, -on + 0.3, 0.13, 1.1, 0.13, '#b2a698', [Y.tugla]);
  }
  function kule(b, renk) {
    const H = b.h, w = b.w / 2, d = b.d / 2, bicim = tam(0, 3), n = bicim === 3 ? 12 : 8, P = 0.3;
    // Kat planı: köşesi pahlı dikdörtgen ya da daire; yukarı doğru daralır, döner ya da kademelenir
    const plan = (o, don) => {
      const c = Math.cos(don), s = Math.sin(don);
      const k = n === 12 ? Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * Math.PI * 2) * w, Math.sin((i / 12) * Math.PI * 2) * d]) : [[w, -d + P], [w, d - P], [w - P, d], [-w + P, d], [-w, d - P], [-w, -d + P], [-w + P, -d], [w - P, -d]];
      return k.map(([x, z]) => [(x * c - z * s) * o, (x * s + z * c) * o]);
    };
    kutu(0, 0, 0, b.w + 0.5, 0.8, b.d + 0.4, '#c3c2bc', [Y.seracam], 'oasl'); kutu(0, 0.8, 0, b.w + 0.56, 0.08, b.d + 0.46, '#cfcbc0', [Y.dam]);
    const kat = [2, 8, 3, 2][bicim];
    let y0 = 0.86, p0 = plan(1, 0);
    for (let j = 1; j <= kat; j++) {
      const t = j / kat, y1 = 0.86 + (H - 0.86) * t, o = [1 - 0.18 * t, 1 - 0.1 * t, [1, 0.86, 0.68][j - 1], 1 - 0.08 * t * t][bicim];
      if (bicim === 2) p0 = plan(o, 0);
      const p1 = plan(o, bicim === 1 ? t * 0.7 : 0);
      let u = 0;
      p0.forEach((a, i) => { const m = (i + 1) % n, c = p0[m], e = p1[m], f = p1[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]); q([c[0], y0, c[1]], [a[0], y0, a[1]], [f[0], y1, f[1]], [e[0], y1, e[1]], renk, [Y.cam], L, u, y0); u += L; });
      if (bicim === 2 || j === kat) for (let i = 1; i < n - 1; i++) q([p1[0][0], y1, p1[0][1]], [p1[i + 1][0], y1, p1[i + 1][1]], [p1[i][0], y1, p1[i][1]], null, '#a9a8a2', [Y.dam]);
      y0 = y1; p0 = p1;
    }
    kutu(0, H, 0, w * 0.8, 0.4, d * 0.8, '#a7aaa9', [Y.metal]); kutu(w * 0.2, H + 0.4, 0, 0.05, 1.1, 0.05, '#c9c9c4', [Y.metal]);
  }
  const KUR = { apartman: (b, r) => apartman(b, r, DUZEN.apartman), site: (b, r) => apartman(b, r, DUZEN.site), eski: eskiEv, ev, kondu, villa, tas: tasEv, sanayi, kule };
  // Komşuya değen yan duvar sağır, açıkta kalan pencerelidir
  function komsuVar(b, yan) {
    const s = Math.sin(b.ry), c = Math.cos(b.ry), x = b.x + c * yan * (b.w / 2 + 0.25), y = b.y + s * yan * (b.w / 2 + 0.25), ci = Math.floor(x / 4), cj = Math.floor(y / 4);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of yerIzgara.get((ci + i) + ',' + (cj + j)) || []) {
      const os = Math.sin(o.ry), oc = Math.cos(o.ry), dx = x - o.x, dy = y - o.y;
      if (o !== b && Math.abs(dx * oc + dy * os) < o.w / 2 && Math.abs(dx * os - dy * oc) < o.d / 2) return true;
    }
    return false;
  }
  for (const b of binalar) {
    if (B.dolduMu()) await B.soluk();
    b.sag = komsuVar(b, 1); b.sol = komsuVar(b, -1);
    ag.basla(b.x, b.y, 0, b.ry, tam(1, 3000) * 10, b.yok);
    // Parsel kaldırımı: yapının eteği toprağa değil döşemeye oturur
    if (b.tur !== 'villa') { const a = b.w / 2 + 0.08, f = b.d / 2 + 0.3, g = -b.d / 2 - 0.12; q([-a, 0.034, f], [a, 0.034, f], [a, 0.034, g], [-a, 0.034, g], '#b5aea0', [Y.parke]); }
    KUR[b.tur](b, sec(PALET[b.tur]));
    if (b.tur === 'villa') agaclar.push({ x: b.x + Math.cos(b.ry) * (b.w / 2 + 0.3), y: b.y + Math.sin(b.ry) * (b.w / 2 + 0.3), s: ar(0.45, 0.65) * (b.yok ? 0 : 1), tur: sec(['selvi', 'yaprakli', 'zeytin']) });
  }
  for (let i = binalar.length - 1; i >= 0; i--) if (binalar[i].yok) binalar.splice(i, 1); // çizilmeyen yapı çarpışma listesinde de kalmaz
  araSokak.forEach(([x, y, ry, en, boy]) => {
    if (!karada(x, y, 2) || yasak(x, y, -0.5)) return;
    ag.basla(x, y, 0, ry, 10);
    q([-en / 2, 0.02, boy / 2], [en / 2, 0.02, boy / 2], [en / 2, 0.02, -boy / 2], [-en / 2, 0.02, -boy / 2], '#8d8a85', [Y.asfalt]);
  });
  // Meydanın döşemesi: iç içe taş halkalar, kara yanında dört çim parçası ve palmiyeler; denize bakan yan boş
  (function () {
    const ry = Math.atan2(-ANIT_YON[0], ANIT_YON[1]), N = 64, c = Math.cos(ry), s = Math.sin(ry); // yerel +z karaya bakar
    const harita = (r, a) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; return [ANIT[0] + x * c + z * s, ANIT[1] + x * s - z * c]; };
    ag.basla(ANIT[0], ANIT[1], 0, ry, 10);
    for (let r = 4; r < 12; r++) for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, [x, y] = harita(r + 0.5, (a0 + a1) / 2);
      if (!karada(x, y, 0.8) || caddeyeUzaklik(x, y) < 0.55) continue;
      const cim = r >= 7 && r < 10 && i > 1 && i < N / 2 - 2 && i % 8 > 0, h = cim ? 0.026 : 0.022, p = (q, a) => [Math.cos(a) * q, h, Math.sin(a) * q];
      q(p(r + 1, a1), p(r + 1, a0), p(r, a0), p(r, a1), cim ? '#7f9a5c' : r % 3 === 0 ? '#c9bda6' : '#ded4c0', [cim ? Y.cim : Y.parke]);
    }
    for (let i = 0; i < 4; i++) {
      const [x, y] = harita(8.5, ((i * 8 + 4.5) / N) * Math.PI * 2);
      if (karada(x, y, 1) && caddeyeUzaklik(x, y) > 0.7) agaclar.push({ x, y, s: 0.8, tur: 'palmiye' });
    }
  })();
  const doku = await ag.bitir(scene, cepheMalzemesi(isikDeg), B);
  await B.soluk();

  // ---------- Ağaçlar ----------
  // Kültürpark'ın iç ağaçları modelin kendisindedir; burada yalnızca çevre halkası
  for (let i = 0; i < 24; i++) {
    const a = ((i + rnd() * 0.6) / 24) * Math.PI * 2, r = ar(7.9, 8.7);
    agaclar.push({ x: PARK[0] + Math.cos(a) * r, y: PARK[1] + Math.sin(a) * r, s: ar(0.7, 1.0), tur: 'yaprakli' });
  }
  for (let i = 0; i < 7; i++) {
    const a = 0.4 + (i / 7) * Math.PI * 2;
    agaclar.push({ x: MEYDAN[0] + Math.cos(a) * 6.1, y: MEYDAN[1] - Math.sin(a) * 6.1, s: 0.85, tur: 'palmiye' });
  }
  // Ağaç geometrisi: konum, normal, uv ve `parca` (0 gövde; dalda 0,55-1: aşağıdan yukarıya aydınlanma)
  function agacYapici() {
    const konum = [], normal = [], parca = [], uv = [], mrk = [], yar = [];
    const ucgen = (p, n, v, t, m) => { for (let i = 0; i < 3; i++) { konum.push(...p[i]); normal.push(...n[i]); parca.push(v[i]); uv.push(...(t ? t[i] : [0, 0])); mrk.push(...(m ? m[0] : [0, 0, 0])); yar.push(...(m ? m[1] : [0, 0, 0])); } };
    return {
      govde(h, kenar) { // halkalar [x, y, z, r]
        const N = (k) => { const a = (k / kenar) * Math.PI * 2; return [Math.cos(a), 0, Math.sin(a)]; }, P = (o, k) => { const a = N(k); return [o[0] + a[0] * o[3], o[1], o[2] + a[2] * o[3]]; };
        for (let j = 1; j < h.length; j++) for (let i = 0; i < kenar; i++) {
          const a = P(h[j - 1], i), b = P(h[j - 1], i + 1), c = P(h[j], i + 1), d = P(h[j], i);
          ucgen([a, d, c], [N(i), N(i), N(i + 1)], [0, 0, 0]); ucgen([a, c, b], [N(i), N(i + 1), N(i + 1)], [0, 0, 0]);
        }
      },
      // Yaprak kümesi: yirmiyüzlü yalnız kılıftır; içindeki yumuşak yuvarı (merkez `mrk`, yarıçap `yar`) parça gölgelendiricisi çizer
      kume(x, y, z, rx, ry, rz) {
        const p = new THREE.IcosahedronGeometry(1, 0).attributes.position;
        for (let i = 0; i < p.count; i += 3) {
          const k = [], n = [], o = 1.26; // yüzlerin iç yarıçapı 1 olsun
          for (let j = i; j < i + 3; j++) {
            const a = p.getX(j), b = p.getY(j), c = p.getZ(j), L = Math.hypot(a / rx, b / ry, c / rz);
            k.push([x + a * rx * o, y + b * ry * o, z + c * rz * o]);
            n.push([a / rx / L, b / ry / L, c / rz / L]);
          }
          ucgen(k, n, [1, 1, 1], null, [[x, y, z], [rx, ry, rz]]);
        }
      },
      // Sarkan yaprak dalı (palmiye) ya da saz sapı
      dal(tepe, aci, boy, en, kalkis, sark, bol) {
        const c = Math.cos(aci), s = Math.sin(aci), P = [], up = [c * 0.35, 0.93, s * 0.35];
        for (let i = 0; i <= bol; i++) {
          const t = i / bol, r = boy * (t - 0.12 * t * t * sark), h = tepe[1] + kalkis * boy * t - sark * boy * t * t, e = en * (i === bol ? 0.12 : Math.sin(Math.PI * (0.22 + 0.72 * t))), x = tepe[0] + c * r, z = tepe[2] + s * r;
          P.push([[x - s * e, h - e * 0.35, z + c * e], [x, h, z], [x + s * e, h - e * 0.35, z - c * e], t]);
        }
        for (let i = 1; i <= bol; i++) for (const y of [0, 2]) {
          const a = P[i - 1], b = P[i], v0 = 0.65 + a[3] * 0.35, v1 = 0.65 + b[3] * 0.35, u = y - 1;
          ucgen([a[1], b[1], b[y]], [up, up, up], [v0, v1, v1], [[0, a[3]], [0, b[3]], [u, b[3]]]); ucgen([a[1], b[y], a[y]], [up, up, up], [v0, v1, v0], [[0, a[3]], [u, b[3]], [u, a[3]]]);
        }
      },
      bitir() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
        g.setAttribute('parca', new THREE.Float32BufferAttribute(parca, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        g.setAttribute('mrk', new THREE.Float32BufferAttribute(mrk, 3)); g.setAttribute('yar', new THREE.Float32BufferAttribute(yar, 3));
        return g;
      }
    };
  }
  const AGAC = {
    yaprakli(y) { y.govde([[0, 0, 0, 0.09], [0.02, 0.85, 0.01, 0.055]], 5); y.kume(-0.22, 1.07, 0.12, 0.47, 0.41, 0.45); y.kume(0.27, 1.2, -0.08, 0.45, 0.43, 0.47); y.kume(-0.02, 1.46, 0.02, 0.45, 0.4, 0.43); },
    cam(y) { y.govde([[0, 0, 0, 0.09], [0.05, 1.2, 0.03, 0.05]], 5); y.kume(-0.13, 1.0, 0.06, 0.56, 0.4, 0.52); y.kume(0.15, 1.27, -0.09, 0.5, 0.4, 0.5); y.kume(-0.02, 1.62, 0.04, 0.35, 0.46, 0.35); },
    selvi(y) { y.govde([[0, 0, 0, 0.06], [0, 0.3, 0, 0.05]], 5); y.kume(0, 0.95, 0, 0.23, 0.75, 0.23); y.kume(0, 1.7, 0, 0.16, 0.66, 0.16); },
    zeytin(y) { y.govde([[0, 0, 0, 0.13], [0.06, 0.5, 0.02, 0.07]], 5); y.kume(-0.24, 0.72, 0.05, 0.4, 0.3, 0.38); y.kume(0.26, 0.78, -0.1, 0.4, 0.32, 0.4); y.kume(0.02, 0.98, 0.08, 0.36, 0.26, 0.36); },
    palmiye(y) { y.govde([[0, 0, 0, 0.12], [0.03, 0.25, 0, 0.08], [0.06, 1.95, 0, 0.065]], 5); const t = [0.06, 1.92, 0]; for (let i = 0; i < 6; i++) y.dal(t, i * 1.047, 0.88, 0.17, 0.55, 0.85, 2); for (let i = 0; i < 5; i++) y.dal(t, 0.4 + i * 1.257, 0.7, 0.14, 1.0, 0.8, 1); },
    saz(y) { for (let i = 0; i < 9; i++) y.dal([Math.sin(i * 2.4) * 0.3, 0, Math.cos(i * 2.4) * 0.3], i * 0.9, 0.62, 0.05, 1.2, 0.25, 1); }
  };
  const YAPRAK = {
    yaprakli: ['#6f8250', '#7c8c58', '#62774a', '#88925e', '#758555'], cam: ['#5b7046', '#66794a', '#51663f', '#6f7f52'], selvi: ['#3a4c32', '#435538'],
    zeytin: ['#7f8968', '#8a9270', '#747f5e'], palmiye: ['#66763f', '#717f47', '#5b6b3a'], saz: ['#a39a63', '#8f9159', '#b0a670']
  };
  const dalli = (tur) => tur === 'palmiye' || tur === 'saz';
  function yaprakMalzemesi(dal) {
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, side: dal ? THREE.DoubleSide : THREE.FrontSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.zaman = zaman;
      s.uniforms.yGur = IZ.gurultuDokusu;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float parca; attribute vec3 mrk, yar; uniform float zaman; varying float yPar; varying vec3 yYer; varying vec2 yUv;' + (dal ? '' : ' varying vec3 yBirim, yBak, yOlcu; varying vec2 yDon;'))
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          yPar = parca; yYer = position; yUv = uv;
          #ifdef USE_INSTANCING${dal ? '' : `
            if (yar.x > 0.) { // bakış ışını, kümenin birim yuvar uzayında
              mat3 yM = mat3(instanceMatrix); yOlcu = yar; yBirim = (position - mrk) / yar; yDon = normalize(yM[0].xz);
              yBak = ((instanceMatrix * vec4(position, 1.)).xyz - cameraPosition) * yM / vec3(dot(yM[0], yM[0]), dot(yM[1], yM[1]), dot(yM[2], yM[2])) / yar;
            }`}
            vec2 yk = instanceMatrix[3].xz; yYer += instanceMatrix[3].xyz * 3.7; float yg = position.y * position.y * .012;
            float ye = sin(zaman * 1.3 + yk.x * .21 + yk.y * .17) + .5 * sin(zaman * 2.9 + yk.x * .7); transformed.x += ye * yg; transformed.z += ye * yg * .6;
            transformed += normal * step(.1, parca) * .012 * sin(zaman * 4. + position.x * 9. + yk.y);
          #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
          varying float yPar; varying vec3 yYer; varying vec2 yUv;${dal ? '' : '\n          varying vec3 yBirim, yBak, yOlcu; varying vec2 yDon; vec3 yNok = vec3(0.);'}
          uniform sampler2D yGur; // üç boyutlu gürültü: iki kanalda ardışık katmanlar, tek okuma
          float yg3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); vec2 t = texture2D(yGur, (i.xy + vec2(37., 17.) * i.z + f.xy + .5) / 256.).rg; return mix(t.x, t.y, f.z); }`)
        .replace('#include <color_fragment>', `
          float yYak = 1. - smoothstep(.04, .14, max(fwidth(yYer.x), max(fwidth(yYer.y), fwidth(yYer.z))));
          vec3 yP = yYer;${dal ? '' : `
          if (yPar > .1) { // ışının yuvara en yakın noktası, sonra yuvarın yüzü: köşeli kılıf görünmez
            vec3 yR = normalize(yBak), yE = yBirim - yR * dot(yBirim, yR); float yU = dot(yE, yE);
            yNok = yE - yR * sqrt(max(0., 1. - yU)); yP += (yNok - yBirim) * yOlcu;
            // Gürültülü siluet: öbek öbek dallar ve tek tek yapraklar
            vec3 yS = yYer + (yE * mix(1., .9 / sqrt(yU + 1e-4), .8) - yBirim) * yOlcu;
            if (sqrt(yU) > mix(.93, min(1., .56 + .36 * yg3(yS * 6. + 3.) + .42 * yg3(yS * 25. + 5.)), yYak)) discard;
          }`}
          float yN = mix(.5, ${dal ? 'yg3(yP * 13.) * .5 + yg3(yP * 37.) * .5' : 'smoothstep(.2, .8, yg3(yP * 15.) * .4 + yg3(yP * 46.) * .6)'}, yYak), yI = yg3(yP * 5.);
          if (yPar < .1) diffuseColor.rgb = vec3(.165, .125, .09) * (.75 + .5 * yN);
          else {
            #ifdef USE_COLOR
              diffuseColor.rgb = vColor;
            #endif
            ${dal ? `if (abs(yUv.x) > .16 && fract(yUv.y * 13. - abs(yUv.x) * 2.5) > .68 && yYak > .4) discard;
            diffuseColor.rgb *= (.75 + .5 * yN) * (.8 + .35 * yUv.y);` : `diffuseColor.rgb *= (.55 + .45 * smoothstep(-.9, .7, yNok.y)) * mix(1., .55 + yN, .85) * (.72 + .55 * yI); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.2, .8), smoothstep(.55, .9, yI));`}
          }`)
        .replace('#include <normal_fragment_maps>', `${dal ? '' : `if (yPar > .1) { vec3 yA = yNok / yOlcu; normal = normalize(mat3(viewMatrix) * vec3(yDon.x * yA.x - yDon.y * yA.z, yA.y, yDon.y * yA.x + yDon.x * yA.z)); }`}
          normal = normalize(normal + (vec3(yg3(yP * 13. + 9.), yg3(yP * 13. + 21.), .5) - .5) * ${dal ? '.2' : '1.1'} * yYak${dal ? '' : ' + (vec3(yg3(yP * 41. + 9.), yg3(yP * 41. + 21.), .5) - .5) * 1.3 * yYak'});`);
    };
    m.customProgramCacheKey = () => 'sehir-yaprak' + (dal ? 'd' : 'k');
    return m;
  }
  const kumeMat = yaprakMalzemesi(false), dalMat = yaprakMalzemesi(true);
  // Gölgeyi kılıf değil, içindeki yuvara yakın boydaki küme düşürür
  const kumeGolge = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  kumeGolge.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mrk, yar;').replace('#include <begin_vertex>', 'vec3 transformed = yar.x > 0. ? mix(mrk, position, .86) : position;'); };
  const kukla = new THREE.Object3D(), renkT = new THREE.Color();
  // Ağaçlar tür ve harita çeyreğine göre kümelenir (görüş dışı çeyrek çizilmez)
  const orman = new Map(), agacGeo = {}, ormanAglari = [];
  // Merkez kutusunun içine düşen dış ilçe yerleşimleri ve yapıları ormanın içinde kalmasın
  const kasabalar = IZ.YERLER.filter((v) => !COG.ilceler.includes(v.ilce)).map(({ konum: [x, y] }) => [x, y, 6]).concat(COG.dis.yerlesim.map(([, x, y, , n]) => [x, y, Math.sqrt(n) * 1.5 + 2])).filter(([x, y]) => x > KX0 && x < KX1 && y > KY0 && y < KY1);
  // Rayların ve yol şeritlerinin üstünde ağaç ya da lamba kalmaz (çizimden önce listeden çıkar)
  const yolda = (x, y, pay) => B.yolaDeger(x, y, 0.9) && (['tramvay', 'tren'].some((t) => { const e = B.enYakinYol(x, y, t); return e && e.d < pay; }) || B.enYakinYol(x, y).d < -0.1);
  for (let i = agaclar.length - 1; i >= 0; i--) if (yolda(agaclar[i].x, agaclar[i].y, 0.12)) agaclar.splice(i, 1);
  for (let i = lambalar.length - 1; i >= 0; i--) if (yolda(lambalar[i].x, -lambalar[i].z, 0.06)) lambalar.splice(i, 1);
  agaclar.forEach((a) => { if (araziKodu(a.x, a.y) === 11 && kasabalar.some(([x, y, r]) => Math.hypot(a.x - x, a.y - y) < r)) a.s = 0; }); // listeden çıkarılmaz: rastgele dizi kaymasın
  agaclar.forEach((a) => { const k = a.tur + (a.x < -20 ? 'b' : 'd') + (a.y < 0 ? 'g' : 'k'); if (!orman.has(k)) orman.set(k, []); orman.get(k).push(a); });
  let agacUcgen = 0;
  for (const liste of orman.values()) {
    if (B.dolduMu()) await B.soluk();
    const tur = liste[0].tur;
    if (!agacGeo[tur]) { const y = agacYapici(); AGAC[tur](y); agacGeo[tur] = y.bitir(); }
    const m = new THREE.InstancedMesh(agacGeo[tur], dalli(tur) ? dalMat : kumeMat, liste.length);
    // Sıra karıştırılır: hafif kipte yalnız ilk n ağaç çizilir, seyrelme her yere eşit dağılır
    const adim = [7919, 6841, 5741].find((p) => liste.length % p) || 1;
    liste.forEach((a, k) => {
      const i = (k * adim) % liste.length;
      kukla.position.copy(D(a.x, a.y, a.h || 0));
      kukla.rotation.set(ar(-0.04, 0.04), rnd() * 6.28, ar(-0.04, 0.04));
      kukla.scale.set(a.s * ar(0.9, 1.12), a.s * ar(0.88, 1.18), a.s * ar(0.9, 1.12));
      kukla.updateMatrix();
      m.setMatrixAt(i, kukla.matrix);
      m.setColorAt(i, renkT.set(sec(YAPRAK[tur])).multiplyScalar(ar(0.85, 1.15)));
    });
    m.castShadow = m.receiveShadow = true;
    if (!dalli(tur)) m.customDepthMaterial = kumeGolge;
    m.computeBoundingSphere(); // bütün ağaçlarla: sayı azalınca küre küçülmesin
    ormanAglari.push(m);
    scene.add(m);
    m.userData.orman = tur; // 1905 görünümü bölge dışındakileri kullanır (js/zaman.js)
    agacUcgen += liste.length * agacGeo[tur].attributes.position.count / 3;
  }

  // ---------- Sokak ve Kordon lambaları (gece yanar) ----------
  // Döküm direk: kaide, bilezik, ince gövde; iki kolda birer fener
  const egri = (n) => n.map(([r, h]) => new THREE.Vector2(r, h));
  function lambaAgi(geo, mat, adet) {
    const m = new THREE.InstancedMesh(geo, mat, lambalar.length * adet);
    lambalar.forEach((p, i) => {
      const e = B.enYakinYol(p.x, -p.z);
      for (let j = 0; j < adet; j++) {
        kukla.position.copy(p);
        kukla.rotation.set(0, Math.atan2(e.uy, e.ux) + Math.PI * (j + 0.5), 0);
        kukla.scale.set(1, 1, 1);
        kukla.updateMatrix();
        m.setMatrixAt(i * adet + j, kukla.matrix);
      }
    });
    scene.add(m);
    return m;
  }
  const demirMat = IZ.mat('#3c4144', { doku: 'metal' });
  lambaAgi(new THREE.LatheGeometry(egri([[0.075, 0], [0.075, 0.07], [0.045, 0.12], [0.035, 0.3], [0.045, 0.33], [0.022, 0.38], [0.016, 1.42], [0.03, 1.46], [0.004, 1.62]]), 6), demirMat, 1).castShadow = true;
  lambaAgi(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 1.36, 0], [0.12, 1.47, 0], [0.24, 1.44, 0], [0.25, 1.38, 0]].map((p) => new THREE.Vector3(...p))), 5, 0.011, 4), demirMat, 2);
  lambaAgi(new THREE.LatheGeometry(egri([[0.03, 1.22], [0.062, 1.3], [0.066, 1.34], [0.035, 1.385]]), 7).translate(0.25, 0, 0), IZ.mat('#f3ead2', { isik: '#ffd796', guc: 1.6, doku: 'duz' }), 2);
  // Lambanın yere düşen ışığı
  const hale = lambaAgi(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2).translate(0, 0.09, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20,
    uniforms: { guc: isikDeg },
    vertexShader: 'varying vec2 u; varying vec3 yer; varying vec3 fener; void main(){ u = uv * 2. - 1.; vec4 d = modelMatrix * instanceMatrix * vec4(position, 1.); yer = d.xyz; fener = (modelMatrix * instanceMatrix[3]).xyz + vec3(0., 1.32, 0.); gl_Position = projectionMatrix * viewMatrix * d; }',
    // Yayılan ışık ve nemli yerde fenerin bakana doğru uzayan yansıması
    fragmentShader: `varying vec2 u; varying vec3 yer; varying vec3 fener; uniform float guc; void main(){ float d = max(0., 1. - length(u)); vec3 v = normalize(yer - cameraPosition), l = normalize(fener - yer);
      float yan = (v.x * l.z - v.z * l.x) / (length(v.xz) * length(l.xz) + 1e-4), dik = -v.y - l.y, iz = step(0., dot(v.xz, l.xz)) * exp(-yan * yan * 90. - dik * dik * 2.2) * smoothstep(0., .45, d);
      gl_FragColor = vec4(vec3(1., .66, .33) * guc * (d * d * .42 + iz * guc * guc * .75), 1.); }`
  }), 1);
  hale.renderOrder = 2;

  scene.userData.sehir = { bina: binalar.length, binaUcgen: doku.ucgen, binaCagri: doku.cagri, agac: agaclar.length, agacUcgen, agacCagri: orman.size, lamba: lambalar.length }; // sayım (hata ayıklama)
  return {
    binalar, // dolgu yapıların taban kutuları (oyunlarda çarpışma için)
    agacOrani: function (k) { ormanAglari.forEach((m) => { m.count = Math.ceil(m.instanceMatrix.count * k); }); }, // görüntü kalitesi (js/sahne.js)
    guncelle: function (dt, t, isik) {
      isikDeg.value = isik;
      zaman.value = t;
      hale.visible = isik > 0.02;
    }
  };
  };
})();
