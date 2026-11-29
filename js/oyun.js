// Oyunlar: "Neresi?" bulmacası, martı uçuşu, vapur kaptanı ve tramvay vatmanı. Sahneye IZ.sahne üzerinden bağlanır.
(function () {
  const THREE = window.THREE, IZ = window.IZ, S = IZ.sahne;
  if (!S) return;
  const $ = (id) => document.getElementById(id);
  const kutu = $('oyun'), tuslar = $('ucusTuslari');

  // En iyi sonuçlar tarayıcıda saklanır; saklama kapalıysa oyun yine çalışır
  const rekor = {
    oku(ad) { try { return Number(localStorage.getItem('izmir-' + ad)) || 0; } catch (e) { return 0; } },
    yaz(ad, deger) { try { localStorage.setItem('izmir-' + ad, String(deger)); } catch (e) { /* yok say */ } }
  };
  const karistir = (dizi) => dizi.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((c) => c[1]);
  const sureYaz = (sn) => Math.floor(sn / 60) + ':' + String(Math.floor(sn % 60)).padStart(2, '0');

  let aktif = null; // çalışan oyunun temizleyicisi
  function bitir() {
    if (aktif) aktif();
    aktif = null;
    S.oyunAktif = false;
    S.tiklamaYakala = null;
    S.kareler.length = 0;
    document.body.classList.remove('oyun', 'ucus');
    kutu.hidden = true;
    kutu.innerHTML = '';
    tuslar.hidden = true;
    tuslar.innerHTML = '';
  }
  function hazirla(sinif) {
    bitir();
    S.turDurdur();
    S.kartiKapat();
    S.oyunAktif = true;
    document.body.classList.add(sinif);
    kutu.hidden = false;
  }

  // ---------- Menü ----------
  function menu() {
    if (!kutu.hidden && !S.oyunAktif) { bitir(); return; }
    bitir();
    kutu.hidden = false;
    kutu.innerHTML = '<div class="oyunUst"><b>Oyunlar</b><span></span><button id="oyunCik" aria-label="Kapat">×</button></div>' +
      '<button class="oyunSecenek" id="oyunNeresi"><b>Neresi?</b><small>İpucunu okuyun, haritada doğru yapıya tıklayın. 10 soru.</small></button>' +
      '<button class="oyunSecenek" id="oyunMarti"><b>Martı uçuşu</b><small>Körfezin üstünde uçun, yapıların tepesindeki 20 simidi toplayın.</small></button>' +
      '<button class="oyunSecenek" id="oyunKaptan"><b>Vapur kaptanı</b><small>Vapuru iskeleler arasında sürün, 3 dakikada en çok yolcuyu taşıyın.</small></button>' +
      '<button class="oyunSecenek" id="oyunVatman"><b>Tramvay ve İZBAN</b><small>Konak, Karşıyaka tramvayını ya da İZBAN\'ı gerçek durak sırasıyla sürün; platformda durun, kırmızıda bekleyin.</small></button>';
    $('oyunCik').addEventListener('click', bitir);
    $('oyunNeresi').addEventListener('click', neresi);
    $('oyunMarti').addEventListener('click', marti);
    $('oyunKaptan').addEventListener('click', kaptan);
    $('oyunVatman').addEventListener('click', vatman);
  }
  function sonEkrani(baslik, satirlar, tekrar) {
    S.tiklamaYakala = null;
    S.kareler.length = 0;
    kutu.innerHTML = '<div class="oyunUst"><b></b><span></span><button id="oyunCik" aria-label="Kapat">×</button></div>' +
      satirlar.map(() => '<p></p>').join('') + '<div class="oyunAlt"><button id="oyunTekrar">Tekrar oyna</button><button id="oyunMenu">Diğer oyun</button></div>';
    kutu.querySelector('b').textContent = baslik;
    kutu.querySelectorAll('p').forEach((p, i) => { p.textContent = satirlar[i]; });
    $('oyunCik').addEventListener('click', bitir);
    $('oyunTekrar').addEventListener('click', tekrar);
    $('oyunMenu').addEventListener('click', () => { bitir(); menu(); });
  }

  // ---------- Neresi? ----------
  // Açıklamadan yerin adını gizler ki ipucu cevabı ele vermesin
  function maskele(v) {
    let m = v.aciklama;
    v.ad.split(/[\s,()]+/).filter((k) => k.length > 3 && !/^(İzmir|Anıtı|Camii|Garı|Kulesi|Müzesi|Köyü|Parkı|Hanım|Tarihi)$/.test(k)).forEach((k) => { m = m.split(k).join('▢▢▢'); });
    return m;
  }
  function neresi() {
    hazirla('oyun');
    const SORU = 10, SURE = 60;
    const sira = karistir(S.yerler.map((y) => y.veri)).slice(0, SORU);
    let tur = -1, puan = 0, sure = 0, yanlis = 0, ipucu = 0, durum = 'soru', bekle = 0;
    kutu.innerHTML = '<div class="oyunUst"><b id="oyunBaslik"></b><span id="oyunPuan"></span><button id="oyunCik" aria-label="Oyundan çık">×</button></div>' +
      '<p id="oyunMetin"></p><p id="oyunIpucu"></p><div class="oyunAlt"><button id="oyunIpucuDugme">İpucu (−15 puan)</button><button id="oyunGec">Geç</button></div>' +
      '<div class="oyunIlceler" id="oyunIlceler" aria-label="İlçeye git"></div>';
    // İlçe düğmeleri: aramak için kamerayı o ilçeye götürür (puan düşmez)
    IZ.ILCELER.forEach((ilce) => {
      const b = document.createElement('button');
      b.textContent = ilce;
      b.addEventListener('click', () => S.ilceyeGit(ilce));
      $('oyunIlceler').appendChild(b);
    });
    const metin = $('oyunMetin'), ipucuYazi = $('oyunIpucu');
    function ust() {
      $('oyunBaslik').textContent = 'Neresi? Soru ' + (tur + 1) + '/' + SORU;
      $('oyunPuan').textContent = puan + ' puan · ' + Math.max(0, Math.ceil(SURE - sure)) + ' sn';
    }
    function ipucuCiz() {
      const v = sira[tur];
      const parca = [];
      if (ipucu >= 1) parca.push(IZ.KATEGORILER[v.kategori].ad + ', ' + v.ilce + ' ilçesinde');
      if (ipucu >= 2) parca.push([v.semt, v.yil].filter(Boolean).join(', '));
      ipucuYazi.textContent = parca.join(' · ');
      $('oyunIpucuDugme').disabled = ipucu >= 2;
    }
    function soru() {
      tur++;
      if (tur >= sira.length) return son();
      sure = 0; yanlis = 0; ipucu = 0; durum = 'soru';
      S.kartiKapat();
      metin.className = '';
      metin.textContent = maskele(sira[tur]);
      ipucuCiz();
      ust();
    }
    function cevap(yazi, dogru) {
      durum = 'cevap';
      bekle = 3.4;
      metin.className = dogru ? 'dogru' : 'yanlis';
      metin.textContent = yazi;
      ipucuYazi.textContent = '';
      S.sec(sira[tur].id); // kamera doğru yere uçar (kart oyun sırasında gizlidir)
      ust();
    }
    function son() {
      const eski = rekor.oku('neresi');
      if (puan > eski) rekor.yaz('neresi', puan);
      S.kartiKapat();
      sonEkrani('Neresi? Bitti', ['Toplam ' + puan + ' puan (en çok ' + SORU * 100 + ').', puan > eski ? 'Yeni rekor!' + (eski ? ' Önceki: ' + eski + '.' : '') : 'En iyi sonucunuz: ' + eski + ' puan.'], neresi);
    }
    S.tiklamaYakala = (veri) => {
      if (durum !== 'soru' || !veri) return;
      const v = sira[tur];
      if (veri.id === v.id) {
        const k = Math.max(20, Math.round(100 - sure * 1.2 - yanlis * 15 - ipucu * 15));
        puan += k;
        cevap('Doğru: ' + v.ad + ' (+' + k + ' puan)', true);
      } else {
        yanlis++;
        ipucuYazi.textContent = 'Orası ' + veri.ad + '. Tekrar deneyin (−15 puan).';
      }
    };
    $('oyunCik').addEventListener('click', bitir);
    $('oyunIpucuDugme').addEventListener('click', () => { if (durum === 'soru' && ipucu < 2) { ipucu++; ipucuCiz(); } });
    $('oyunGec').addEventListener('click', () => { if (durum === 'soru') cevap('Geçildi. Cevap: ' + sira[tur].ad, false); });
    S.kareler.push((dt) => {
      if (durum === 'soru') {
        sure += dt;
        if (sure >= SURE) cevap('Süre doldu. Cevap: ' + sira[tur].ad, false);
        else ust();
      } else if (durum === 'cevap') {
        bekle -= dt;
        if (bekle <= 0) soru();
      }
    });
    const tus = (e) => { if (e.key === 'Escape') bitir(); };
    window.addEventListener('keydown', tus);
    aktif = () => window.removeEventListener('keydown', tus);
    soru();
  }

  // ---------- Martı uçuşu ----------
  function marti() {
    hazirla('ucus');
    S.kameraSerbest = true;
    S.controls.enabled = false;
    const sahne = S.scene, kamera = S.camera;
    const [KX0, KY0, KX1, KY1] = IZ.COG.kutu;

    // Martı: önü yerel +x
    const kus = new THREE.Group(), govde = new THREE.Group();
    const beyaz = new THREE.MeshStandardMaterial({ color: '#f7f7f4', flatShading: true }), gri = new THREE.MeshStandardMaterial({ color: '#aeb7bc', flatShading: true });
    const parca = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; govde.add(m); return m; };
    parca(1.1, 0.3, 0.34, beyaz, 0, 0, 0);
    parca(0.3, 0.26, 0.26, beyaz, 0.62, 0.08, 0);
    parca(0.22, 0.07, 0.09, new THREE.MeshStandardMaterial({ color: '#f0b429', flatShading: true }), 0.86, 0.05, 0);
    parca(0.4, 0.05, 0.3, gri, -0.7, 0.02, 0);
    const kanatlar = [-1, 1].map((yon) => {
      const k = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 1.3), gri);
      m.position.set(0, 0, yon * 0.65);
      m.castShadow = true;
      const uc = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.5), new THREE.MeshStandardMaterial({ color: '#3a3f45', flatShading: true }));
      uc.position.set(-0.05, 0, yon * 1.5);
      k.add(m, uc);
      k.position.set(0, 0.12, yon * 0.12);
      govde.add(k);
      return k;
    });
    kus.add(govde);
    sahne.add(kus);

    // Simitler: rastgele 20 yapının tepesinde
    const ADET = 20;
    const simitMat = new THREE.MeshStandardMaterial({ color: '#c98a3c', flatShading: true, emissive: new THREE.Color('#ffb347'), emissiveIntensity: 0.55 });
    const isinMat = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.22, depthWrite: false, fog: false });
    const simitler = karistir(S.yerler).slice(0, ADET).map((y) => {
      const v = y.veri, g = new THREE.Group();
      const yuk = (v.kot || 0) + v.boy + 2.6;
      g.add(new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.3, 6, 12), simitMat));
      const isin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 70, 6), isinMat);
      isin.position.y = 35;
      g.add(isin);
      g.position.copy(S.D(v.konum[0], v.konum[1], yuk));
      sahne.add(g);
      return { g, ad: v.ad, alindi: false };
    });

    kutu.innerHTML = '<div class="oyunUst"><b id="oyunBaslik">Martı uçuşu</b><span id="oyunPuan"></span><button id="oyunCik" aria-label="Oyundan çık">×</button></div>' +
      '<p id="oyunMetin"></p><p id="oyunIpucu">Yön: ok tuşları ya da A/D · Yüksel/alçal: W/S · Hızlan: boşluk</p>';
    $('oyunCik').addEventListener('click', bitir);

    // Denetimler: klavye ve ekran düğmeleri
    const basili = { sol: false, sag: false, yukari: false, asagi: false, hiz: false };
    const TUS = { ArrowLeft: 'sol', a: 'sol', A: 'sol', ArrowRight: 'sag', d: 'sag', D: 'sag', ArrowUp: 'yukari', w: 'yukari', W: 'yukari', ArrowDown: 'asagi', s: 'asagi', S: 'asagi', ' ': 'hiz' };
    const tusBas = (e) => {
      if (e.key === 'Escape') { bitir(); return; }
      if (TUS[e.key]) { basili[TUS[e.key]] = true; e.preventDefault(); }
    };
    const tusBirak = (e) => { if (TUS[e.key]) basili[TUS[e.key]] = false; };
    window.addEventListener('keydown', tusBas);
    window.addEventListener('keyup', tusBirak);
    tuslar.hidden = false;
    tuslar.innerHTML = '<div><button data-t="sol" aria-label="Sola dön">◀</button><button data-t="sag" aria-label="Sağa dön">▶</button></div>' +
      '<div><button data-t="hiz" aria-label="Hızlan">⚡</button><button data-t="asagi" aria-label="Alçal">▼</button><button data-t="yukari" aria-label="Yüksel">▲</button></div>';
    tuslar.querySelectorAll('button').forEach((b) => {
      const ayarla = (durum) => (e) => { basili[b.dataset.t] = durum; b.classList.toggle('basili', durum); e.preventDefault(); };
      b.addEventListener('pointerdown', ayarla(true));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((olay) => b.addEventListener(olay, ayarla(false)));
    });

    // Başlangıç: körfezin üstünde, Konak'a dönük
    const konum = new THREE.Vector3(-42, 14, -18), bak = new THREE.Vector3(), kamHedef = new THREE.Vector3();
    let yon = 0.15, donus = 0, tirman = 0, sure = 0, toplanan = 0, mesaj = 0, bitti = false;
    kamera.position.set(konum.x - 12, konum.y + 5, konum.z);

    S.kareler.push((dt, t) => {
      if (bitti) return;
      sure += dt;
      const hedefDonus = (basili.sag ? 1 : 0) - (basili.sol ? 1 : 0), hedefTirman = (basili.yukari ? 1 : 0) - (basili.asagi ? 1 : 0);
      donus += (hedefDonus - donus) * Math.min(1, dt * 6);
      tirman += (hedefTirman - tirman) * Math.min(1, dt * 5);
      yon += donus * 1.7 * dt;
      const hiz = basili.hiz ? 24 : 14;
      konum.x += Math.cos(yon) * hiz * dt;
      konum.z += Math.sin(yon) * hiz * dt;
      konum.y = Math.min(60, Math.max(1.4, konum.y + tirman * 10 * dt));
      // Harita kenarında geri döndür
      if (konum.x < KX0 + 6 || konum.x > KX1 - 6 || -konum.z < KY0 + 6 || -konum.z > KY1 - 6) {
        konum.x = Math.min(KX1 - 6, Math.max(KX0 + 6, konum.x));
        konum.z = -Math.min(KY1 - 6, Math.max(KY0 + 6, -konum.z));
        yon += 2.2 * dt;
      }
      kus.position.copy(konum);
      kus.rotation.y = -yon;
      govde.rotation.x = donus * 0.55;
      govde.rotation.z = tirman * 0.3;
      const cirpma = Math.sin(t * (basili.hiz ? 13 : 8)) * 0.55;
      kanatlar[0].rotation.x = -cirpma;
      kanatlar[1].rotation.x = cirpma;
      // Arkadan izleyen kamera
      kamHedef.set(konum.x - Math.cos(yon) * 11, konum.y + 4.2, konum.z - Math.sin(yon) * 11);
      kamera.position.lerp(kamHedef, 1 - Math.exp(-dt * 4));
      bak.set(konum.x + Math.cos(yon) * 6, konum.y + 0.5, konum.z + Math.sin(yon) * 6);
      kamera.lookAt(bak);
      S.controls.target.copy(bak);

      // Simit toplama ve en yakın simide ok
      let enYakin = null, enUzak = Infinity;
      simitler.forEach((s) => {
        if (s.alindi) return;
        s.g.children[0].rotation.y = t * 1.6;
        const d = s.g.position.distanceTo(konum);
        if (d < 2.8) {
          s.alindi = true;
          sahne.remove(s.g);
          toplanan++;
          mesaj = 2.5;
          $('oyunMetin').className = 'dogru';
          $('oyunMetin').textContent = 'Simit alındı: ' + s.ad;
        } else if (d < enUzak) { enUzak = d; enYakin = s; }
      });
      $('oyunPuan').textContent = toplanan + '/' + ADET + ' simit · ' + sureYaz(sure);
      if (mesaj > 0) mesaj -= dt;
      else if (enYakin) {
        const p = enYakin.g.position;
        const aci = Math.atan2(p.z - konum.z, p.x - konum.x) - yon;
        const dy = p.y - konum.y;
        $('oyunMetin').className = '';
        $('oyunMetin').innerHTML = '<span id="oyunOk">➤</span> En yakın simit ' + Math.round(enUzak) + ' birim' + (dy > 2.5 ? ' · yüksel ▲' : dy < -2.5 ? ' · alçal ▼' : '');
        $('oyunOk').style.transform = 'rotate(' + aci + 'rad)';
      }
      if (toplanan >= ADET) {
        bitti = true;
        const eski = rekor.oku('marti');
        const yeni = !eski || sure < eski;
        if (yeni) rekor.yaz('marti', Math.round(sure * 10) / 10);
        tuslar.hidden = true;
        sonEkrani('Martı uçuşu bitti', ['20 simit ' + sureYaz(sure) + ' sürede toplandı.', yeni ? 'Yeni rekor!' + (eski ? ' Önceki: ' + sureYaz(eski) + '.' : '') : 'En iyi süreniz: ' + sureYaz(eski) + '.'], marti);
      }
    });

    aktif = () => {
      window.removeEventListener('keydown', tusBas);
      window.removeEventListener('keyup', tusBirak);
      sahne.remove(kus);
      simitler.forEach((s) => sahne.remove(s.g));
      // Kamerayı serbest gezinmeye geri ver: martının bulunduğu yere yukarıdan bak
      S.controls.target.set(konum.x, 0, konum.z);
      kamera.position.set(konum.x - 30, 36, konum.z + 30);
      S.kameraSerbest = false;
      S.controls.enabled = true;
      S.controls.update();
    };
  }

  // ---------- Vapur kaptanı ----------
  function kaptan() {
    hazirla('ucus');
    S.kameraSerbest = true;
    S.controls.enabled = false;
    const sahne = S.scene, kamera = S.camera, C = IZ.COG;
    const [KX0, KY0, KX1, KY1] = C.kutu;
    const SURE = 180;
    // İskeleler: İZDENİZ'in gerçek iskeleleri (belediye açık verisi); yanaşma noktası iskelenin açığındadır
    const iskeleler = (C.iskeleler || [])
      .map((i) => ({ ad: i.ad, x: i.x + i.nx * i.uzak, y: i.y + i.ny * i.uzak, nx: i.nx, ny: i.ny }))
      .filter((i) => S.araziKodu(i.x, i.y) === 0);

    // Vapur: önü yerel +x
    const mat = (renk, isik) => new THREE.MeshStandardMaterial({ color: renk, flatShading: true, emissive: new THREE.Color(isik || '#000000'), emissiveIntensity: isik ? 0.5 : 0 });
    const vapur = new THREE.Group(), tekne = new THREE.Group();
    const parca = (w, h, d, m, x, y, z) => { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y + h / 2, z); k.castShadow = true; tekne.add(k); return k; };
    parca(5.6, 0.9, 1.9, mat('#f4f4f0'), 0, 0, 0);
    parca(1.0, 0.75, 1.3, mat('#f4f4f0'), 3.1, 0.1, 0);
    parca(5.66, 0.26, 1.96, mat('#c8402f'), 0, 0, 0);
    parca(3.8, 0.8, 1.6, mat('#ffffff'), -0.2, 0.9, 0);
    parca(3.84, 0.34, 1.64, mat('#35526b', '#ffd27a'), -0.2, 1.15, 0);
    parca(1.7, 0.65, 1.2, mat('#ffffff'), 0.7, 1.7, 0);
    parca(1.74, 0.26, 1.24, mat('#35526b', '#ffd27a'), 0.7, 1.92, 0);
    const baca = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.0, 6), mat('#e8a23a'));
    baca.position.set(-1.0, 2.2, 0);
    tekne.add(baca);
    parca(0.04, 1.0, 0.04, mat('#dddddd'), 2.6, 0.9, 0);
    parca(0.5, 0.3, 0.03, mat('#e30a17'), 2.33, 1.55, 0);
    vapur.add(tekne);
    sahne.add(vapur);
    // Dümen suyu köpükleri
    const kopukMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false });
    const kopukler = Array.from({ length: 14 }, () => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.5), kopukMat);
      m.visible = false;
      sahne.add(m);
      return { m, omur: 0 };
    });
    // Hedef iskele işareti: şamandıra halkası ve ışık sütunu
    const isaret = new THREE.Group();
    const halka = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.22, 5, 24), new THREE.MeshStandardMaterial({ color: '#e8872e', flatShading: true, emissive: new THREE.Color('#ff9b3d'), emissiveIntensity: 0.7 }));
    halka.rotation.x = Math.PI / 2;
    const isin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 60, 6), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.25, depthWrite: false, fog: false }));
    isin.position.y = 30;
    isaret.add(halka, isin);
    sahne.add(isaret);

    kutu.innerHTML = '<div class="oyunUst"><b id="oyunBaslik">Vapur kaptanı</b><span id="oyunPuan"></span><button id="oyunCik" aria-label="Oyundan çık">×</button></div>' +
      '<p id="oyunMetin"></p><p id="oyunIpucu">Gaz: W ya da ↑ · Geri/fren: S ya da ↓ · Dümen: A/D ya da ←/→ · Halkanın içinde durun</p>';
    $('oyunCik').addEventListener('click', bitir);

    const basili = { sol: false, sag: false, yukari: false, asagi: false };
    const TUS = { ArrowLeft: 'sol', a: 'sol', A: 'sol', ArrowRight: 'sag', d: 'sag', D: 'sag', ArrowUp: 'yukari', w: 'yukari', W: 'yukari', ArrowDown: 'asagi', s: 'asagi', S: 'asagi' };
    const tusBas = (e) => {
      if (e.key === 'Escape') { bitir(); return; }
      if (TUS[e.key]) { basili[TUS[e.key]] = true; e.preventDefault(); }
    };
    const tusBirak = (e) => { if (TUS[e.key]) basili[TUS[e.key]] = false; };
    window.addEventListener('keydown', tusBas);
    window.addEventListener('keyup', tusBirak);
    tuslar.hidden = false;
    tuslar.innerHTML = '<div><button data-t="sol" aria-label="Sola dümen">◀</button><button data-t="sag" aria-label="Sağa dümen">▶</button></div>' +
      '<div><button data-t="asagi" aria-label="Geri ya da fren">▼</button><button data-t="yukari" aria-label="Gaz">▲</button></div>';
    tuslar.querySelectorAll('button').forEach((b) => {
      const ayarla = (durum) => (e) => { basili[b.dataset.t] = durum; b.classList.toggle('basili', durum); e.preventDefault(); };
      b.addEventListener('pointerdown', ayarla(true));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((olay) => b.addEventListener(olay, ayarla(false)));
    });

    // Durum: x, z dünya koordinatı (z = -harita y)
    const bas = iskeleler[0];
    // İskelenin biraz açığından, burnu denize dönük başlar (kamera iskele binasının içinde kalmasın)
    let x = bas.x + bas.nx * 9, z = -(bas.y + bas.ny * 9), yon = Math.atan2(-bas.ny, bas.nx), hiz = 0, donus = 0;
    let kalan = SURE, puan = 0, sefer = 0, yolcu = 0, hedef = null, seferSuresi = 0, yanasma = 0, mesaj = 0, ceza = 0, bitti = false, kopukSayac = 0;
    let simdiki = 0, binen = 0;
    function yeniHedef() {
      let i;
      do { i = Math.floor(Math.random() * iskeleler.length); } while (i === simdiki);
      hedef = i;
      seferSuresi = 0;
      yanasma = 0;
      binen = 20 + Math.floor(Math.random() * 60);
      isaret.position.set(iskeleler[i].x, -0.45, -iskeleler[i].y);
    }
    yeniHedef();
    const bak = new THREE.Vector3(), kamHedef = new THREE.Vector3();
    kamera.position.set(x - Math.cos(yon) * 18, 10, z - Math.sin(yon) * 18);
    const metin = $('oyunMetin');

    S.kareler.push((dt, t) => {
      if (bitti) return;
      kalan -= dt;
      seferSuresi += dt;
      // Makine ve dümen: vapur ağırdır, yavaş hızlanır ve durur
      const gaz = (basili.yukari ? 1 : 0) - (basili.asagi ? 1 : 0);
      hiz += gaz * (gaz * hiz < 0 ? 9 : 5.5) * dt;
      hiz *= 1 - Math.min(1, 0.32 * dt);
      hiz = Math.min(13, Math.max(-4, hiz));
      const hedefDonus = (basili.sag ? 1 : 0) - (basili.sol ? 1 : 0);
      donus += (hedefDonus - donus) * Math.min(1, dt * 3);
      yon += donus * 0.95 * dt * Math.max(-1, Math.min(1, hiz / 5));
      const nx = x + Math.cos(yon) * hiz * dt, nz = z + Math.sin(yon) * hiz * dt;
      // Kara ve harita kenarı: burun ya da kıç karaya değerse vapur geri seker
      const uc = hiz >= 0 ? 3.4 : -3.0;
      const bx = nx + Math.cos(yon) * uc, bz = nz + Math.sin(yon) * uc;
      const disarida = bx < KX0 + 4 || bx > KX1 - 4 || -bz < KY0 + 4 || -bz > KY1 - 4;
      if (S.araziKodu(bx, -bz) !== 0 || S.araziKodu(nx, -nz) !== 0 || disarida) {
        if (Math.abs(hiz) > 2 && ceza <= 0 && !disarida) {
          puan = Math.max(0, puan - 15);
          ceza = 2.5;
          mesaj = 2.5;
          metin.className = 'yanlis';
          metin.textContent = 'Karaya çok yaklaştınız (−15 puan).';
        }
        hiz = -hiz * 0.35;
      } else { x = nx; z = nz; }
      if (ceza > 0) ceza -= dt;
      vapur.position.set(x, -0.72 + Math.sin(t * 1.5) * 0.05, z);
      vapur.rotation.y = -yon;
      tekne.rotation.x = donus * Math.min(1, Math.abs(hiz) / 8) * 0.12;
      // Köpük izi
      kopukSayac -= dt * Math.abs(hiz);
      if (kopukSayac <= 0) {
        kopukSayac = 1.1;
        const k = kopukler.find((o) => o.omur <= 0);
        if (k) { k.omur = 2.2; k.m.visible = true; k.m.position.set(x - Math.cos(yon) * 3 + (Math.random() - 0.5) * 0.8, -0.3, z - Math.sin(yon) * 3 + (Math.random() - 0.5) * 0.8); }
      }
      kopukler.forEach((k) => {
        if (k.omur > 0) { k.omur -= dt; k.m.scale.setScalar(0.8 + (2.2 - k.omur) * 0.45); if (k.omur <= 0) k.m.visible = false; }
      });
      halka.rotation.z = t * 0.4;
      // Arkadan izleyen kamera
      kamHedef.set(x - Math.cos(yon) * 18, 9.5, z - Math.sin(yon) * 18);
      kamera.position.lerp(kamHedef, 1 - Math.exp(-dt * 3));
      bak.set(x + Math.cos(yon) * 7, 1, z + Math.sin(yon) * 7);
      kamera.lookAt(bak);
      S.controls.target.copy(bak);

      // Yanaşma: halkanın içinde, neredeyse durmuş halde kısa süre beklemek
      const h = iskeleler[hedef];
      const uzak = Math.hypot(h.x - x, -h.y - z);
      if (uzak < 4.6 && Math.abs(hiz) < 2.2) yanasma += dt;
      else yanasma = Math.max(0, yanasma - dt * 2);
      if (yanasma >= 1.3) {
        const k = 100 + Math.max(0, Math.round((70 - seferSuresi) * 2));
        puan += k;
        sefer++;
        yolcu += binen;
        simdiki = hedef;
        mesaj = 3;
        metin.className = 'dogru';
        metin.textContent = h.ad + ' İskelesi: ' + binen + ' yolcu indi (+' + k + ' puan).';
        yeniHedef();
      }
      $('oyunPuan').textContent = puan + ' puan · ' + sureYaz(Math.max(0, kalan));
      if (mesaj > 0) mesaj -= dt;
      else {
        const aci = Math.atan2(-h.y - z, h.x - x) - yon;
        metin.className = '';
        metin.innerHTML = '<span id="oyunOk">➤</span> <b></b> İskelesi · ' + Math.round(uzak) + ' birim · hız ' + Math.abs(hiz).toFixed(0) + (uzak < 4.6 ? ' · yavaşlayın, yanaşıyor…' : '');
        metin.querySelector('b').textContent = h.ad;
        $('oyunOk').style.transform = 'rotate(' + aci + 'rad)';
      }
      if (kalan <= 0) {
        bitti = true;
        const eski = rekor.oku('kaptan');
        if (puan > eski) rekor.yaz('kaptan', puan);
        tuslar.hidden = true;
        sonEkrani('Vardiya bitti', [sefer + ' sefer, ' + yolcu + ' yolcu, ' + puan + ' puan.', puan > eski ? 'Yeni rekor!' + (eski ? ' Önceki: ' + eski + '.' : '') : 'En iyi sonucunuz: ' + eski + ' puan.'], kaptan);
      }
    });

    aktif = () => {
      window.removeEventListener('keydown', tusBas);
      window.removeEventListener('keyup', tusBirak);
      sahne.remove(vapur, isaret);
      kopukler.forEach((k) => sahne.remove(k.m));
      S.controls.target.set(x, 0, z);
      kamera.position.set(x - 30, 36, z + 30);
      S.kameraSerbest = false;
      S.controls.enabled = true;
      S.controls.update();
    };
  }

  // ---------- Tramvay vatmanı ----------
  // Hatlar belediyenin açık verisindeki tramvay duraklarından, gerçek sıralarıyla kurulur. Ray parçaları
  // açık veride kesik kesik olduğu için yol durak noktalarından geçer; iki durak arasına düşen ray
  // noktaları da eklenir ki tramvay virajlarda gerçek hattı izlesin.
  const HATLAR = [
    { ad: 'Konak Tramvayı', tur: 'tramvay', renk: '#1aa3a3', duraklar: ['Halkapınar', 'Üniversite', 'Havagazı', 'Alsancak Stadyumu', 'Alsancak Gar', 'Atatürk Kapalı Spor Salonu', 'Hocazade Camii', 'Kültürpark', 'Gazi Bulvarı', 'Konak İskele', 'Karataş', 'Karantina', 'Köprü', 'Sadıkbey', 'Göztepe', 'Güzelyalı', 'Ahmet Adnan Saygun S.M.', 'Üçkuyular', 'Fahrettin Altay'] },
    { ad: 'Karşıyaka Tramvayı', tur: 'tramvay', renk: '#e0703a', duraklar: ['Alaybey', 'Karşıyaka İskele', 'Nikah Sarayı', 'Yunuslar', 'Bostanlı İskele', 'Çarşı', 'Vilayet Evi', 'Selçuk Yaşar', 'Atakent', 'Bilim Müzesi', 'Mustafa Kemal Spor Salonu', 'Mavişehir', 'Çevreyolu', 'Ataşehir'] },
    { ad: 'İZBAN Kuzey', tur: 'tren', renk: '#1f5fa8', duraklar: ['Egekent 2', 'Ulukent', 'Egekent', 'Atasanayi', 'Çiğli', 'Mavişehir', 'Şemikler', 'Demirköprü', 'Nergiz', 'Karşıyaka', 'Alaybey', 'Naldöken', 'Turan', 'Bayraklı', 'Salhane', 'Halkapınar', 'Hilal'] },
    { ad: 'İZBAN Güney', tur: 'tren', renk: '#1f5fa8', duraklar: ['Halkapınar', 'Hilal', 'Kemer', 'Şirinyer', 'Koşu', 'İnkılap', 'Semt Garajı', 'Esbaş', 'Gaziemir', 'Sarnıç', 'Adnan Menderes Havalimanı', 'Cumaovası'] }
  ];
  const TASIT_ADI = { metro: 'Metro', tren: 'İZBAN', tramvay: 'Tramvay' };
  const DURAK_ADI = { 'Ahmet Adnan Saygun S.M.': 'Ahmed Adnan Saygun Sanat Merkezi' };
  function hatKur(hat, tersine) {
    const C = IZ.COG;
    const sade = (ad) => ad.replace(/ \([^)]*\)| Sağ Peron| Sol Peron/g, '');
    const ist = (C.istasyonlar || []).filter((i) => i[0] === hat.tur);
    const duraklar = hat.duraklar.map((ad) => {
      const i = ist.find((o) => sade(o[1]) === ad);
      if (!i) return null;
      // Aktarma: başka türden bir istasyon çok yakınsa ya da aynı adı taşıyıp yakındaysa
      const aktarma = [...new Set((C.istasyonlar || []).filter((o) => {
        if (o[0] === hat.tur) return false;
        const u = Math.hypot(o[2] - i[2], o[3] - i[3]), a = sade(o[1]);
        return u < 4.6 || (u < 12 && (a.startsWith(ad) || ad.startsWith(a)));
      }).map((o) => TASIT_ADI[o[0]]))];
      return { ad: DURAK_ADI[ad] || ad, x: i[2], y: i[3], aktarma };
    }).filter(Boolean);
    if (tersine) duraklar.reverse();
    const ray = (C.yollar[hat.tur] || []).flat();
    const noktalar = [];
    duraklar.forEach((d, k) => {
      noktalar.push([d.x, d.y]);
      const e = duraklar[k + 1];
      if (!e) return;
      const dx = e.x - d.x, dy = e.y - d.y, L2 = dx * dx + dy * dy, L = Math.sqrt(L2);
      ray.map((p) => {
        const t = ((p[0] - d.x) * dx + (p[1] - d.y) * dy) / L2;
        return { p, t, yan: Math.abs((p[0] - d.x) * dy - (p[1] - d.y) * dx) / L };
      }).filter((o) => o.t > 0.08 && o.t < 0.92 && o.yan < Math.min(4, Math.max(1.5, L * 0.22)))
        .sort((a, b) => a.t - b.t)
        .forEach((o) => noktalar.push(o.p));
    });
    // Birbirine çok yakın noktaları (iki yönün rayları) tek noktada topla, yol zikzak yapmasın
    const temiz = [];
    noktalar.forEach((p) => {
      const son = temiz[temiz.length - 1];
      if (son && Math.hypot(p[0] - son[0], p[1] - son[1]) < 1.4) { son[0] = (son[0] + p[0]) / 2; son[1] = (son[1] + p[1]) / 2; } else temiz.push(p.slice());
    });
    // Durak noktaları ortalamayla kaymış olabilir: yoldaki en yakın örnekle eşlenir
    const egri = new THREE.CatmullRomCurve3(temiz.map((p) => new THREE.Vector3(p[0], 0, -p[1])), false, 'centripetal');
    const toplam = egri.getLength();
    const N = Math.max(20, Math.ceil(toplam * 3));
    const ornek = egri.getSpacedPoints(N);
    const adim = toplam / N;
    duraklar.forEach((d) => {
      let en = 0, enU = Infinity;
      ornek.forEach((p, i) => { const u = Math.hypot(p.x - d.x, p.z + d.y); if (u < enU) { enU = u; en = i; } });
      d.s = en * adim;
    });
    // Sıra bozulmasın: her durak bir öncekinden ileride olmalı
    for (let k = 1; k < duraklar.length; k++) duraklar[k].s = Math.max(duraklar[k].s, duraklar[k - 1].s + 1.5);
    function yer(s) {
      const f = Math.min(N, Math.max(0, s / adim)), i = Math.min(N - 1, Math.floor(f)), t = f - i;
      const a = ornek[i], b = ornek[i + 1];
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yon: Math.atan2(b.z - a.z, b.x - a.x) };
    }
    return { ad: hat.ad, tur: hat.tur, renk: hat.renk, duraklar, toplam, ornek, adim, yer };
  }

  function vatman() {
    hazirla('oyun');
    kutu.innerHTML = '<div class="oyunUst"><b>Tramvay ve İZBAN</b><span></span><button id="oyunCik" aria-label="Kapat">×</button></div>' +
      '<p>Hangi hatta çalışacaksınız? Duraklar gerçek sırasıyla; her durakta platformda durun, kırmızıda bekleyin. Aktarma duraklarında yolcu çoktur.</p>' +
      HATLAR.map((h, i) => '<button class="oyunSecenek" data-hat="' + i + '"><b></b><small></small></button>').join('');
    kutu.querySelectorAll('[data-hat]').forEach((b) => {
      const h = HATLAR[+b.dataset.hat];
      b.querySelector('b').textContent = h.ad;
      b.querySelector('small').textContent = h.duraklar[0] + ' – ' + h.duraklar[h.duraklar.length - 1] + ' · ' + h.duraklar.length + ' durak (yön rastgele)';
      b.addEventListener('click', () => vatmanSur(+b.dataset.hat));
    });
    $('oyunCik').addEventListener('click', bitir);
    const tus = (e) => { if (e.key === 'Escape') bitir(); };
    window.addEventListener('keydown', tus);
    aktif = () => window.removeEventListener('keydown', tus);
  }

  function vatmanSur(hatNo) {
    hazirla('ucus');
    S.kameraSerbest = true;
    S.controls.enabled = false;
    const sahne = S.scene, kamera = S.camera;
    const H = hatKur(HATLAR[hatNo], Math.random() < 0.5);
    const D = H.duraklar;
    const TREN = H.tur === 'tren';
    const VMAX = TREN ? 14 : 9; // birim/sn; göstergede ×6 km/sa
    const PAY = TREN ? 2 : 1.5; // durma bölgesinin yarı boyu
    const eklenen = [];
    const ekle = (n) => { sahne.add(n); eklenen.push(n); return n; };

    // Ray yatağı: çimli tramvay yolu ve iki ray (şerit geometrisi)
    function serit(ofs, gen, yuk, renk) {
      const p = H.ornek, konum = [], idx = [];
      p.forEach((a, i) => {
        const b = p[Math.min(p.length - 1, i + 1)], o = p[Math.max(0, i - 1)];
        let dx = b.x - o.x, dz = b.z - o.z;
        const L = Math.hypot(dx, dz) || 1;
        dx /= L; dz /= L;
        const nx = -dz, nz = dx;
        konum.push(a.x + nx * (ofs - gen / 2), yuk, a.z + nz * (ofs - gen / 2), a.x + nx * (ofs + gen / 2), yuk, a.z + nz * (ofs + gen / 2));
        if (i) { const j = i * 2; idx.push(j - 2, j, j - 1, j - 1, j, j + 1); }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(konum, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: renk, flatShading: true, side: THREE.DoubleSide }));
      m.receiveShadow = true;
      return ekle(m);
    }
    if (TREN) serit(0, 2.0, 0.03, '#9a9285'); else serit(0, 1.5, 0.03, '#6f9a4f');
    serit(-0.32, 0.08, 0.07, '#8a8f96');
    serit(0.32, 0.08, 0.07, '#8a8f96');

    // Durak platformları ve tabelaları
    const platformMat = new THREE.MeshStandardMaterial({ color: '#d9d4c7', flatShading: true });
    const tenteMat = new THREE.MeshStandardMaterial({ color: H.renk, flatShading: true });
    D.forEach((d) => {
      const y = H.yer(d.s), g = new THREE.Group();
      const pl = new THREE.Mesh(new THREE.BoxGeometry(TREN ? 7 : 3.2, 0.22, 0.7), platformMat);
      pl.position.set(0, 0.11, 1.15);
      const tente = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.6), tenteMat);
      tente.position.set(0, 1.25, 1.25);
      const direk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.06), platformMat);
      direk.position.set(0, 0.7, 1.4);
      g.add(pl, tente, direk);
      g.position.set(y.x, 0, y.z);
      g.rotation.y = -y.yon;
      ekle(g);
    });
    // Sonraki durak işareti: durma bölgesini gösteren parlayan şerit ve ışık sütunu
    const isaret = new THREE.Group();
    const bolge = new THREE.Mesh(new THREE.BoxGeometry(PAY * 2, 0.03, 1.6), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.45, depthWrite: false }));
    bolge.position.y = 0.09;
    const sutun = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 50, 6), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.25, depthWrite: false, fog: false }));
    sutun.position.set(0, 25, 1.2);
    isaret.add(bolge, sutun);
    ekle(isaret);

    // Trafik ışıkları: uzun aralıkların yarısında birer kavşak
    const isiklar = [];
    for (let k = 0; k < D.length - 1; k++) {
      const L = D[k + 1].s - D[k].s;
      if (L < 12 || Math.random() > 0.5) continue;
      const s = D[k].s + L * (0.45 + Math.random() * 0.15);
      const y = H.yer(s), g = new THREE.Group();
      const direk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 6), new THREE.MeshStandardMaterial({ color: '#3a3f45', flatShading: true }));
      direk.position.set(0, 1.0, -1.0);
      const kasa = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 0.3), new THREE.MeshStandardMaterial({ color: '#23272b', flatShading: true }));
      kasa.position.set(0.05, 2.2, -1.0);
      const lamba = ['#e5332a', '#f0b429', '#3bb54a'].map((renk, i) => {
        const m = new THREE.MeshStandardMaterial({ color: '#333333', emissive: new THREE.Color(renk), emissiveIntensity: 0, flatShading: true });
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.17, 0.17), m);
        l.position.set(0.18, 2.44 - i * 0.24, -1.0);
        g.add(l);
        return m;
      });
      const cizgi = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 1.6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
      cizgi.position.set(0, 0.09, 0);
      g.add(direk, kasa, cizgi);
      g.position.set(y.x, 0, y.z);
      g.rotation.y = -y.yon;
      ekle(g);
      const isik = { s, lamba, durum: 'yesil', sure: 0, tetik: false, ihlal: false };
      isiklarRenk(isik);
      isiklar.push(isik);
    }
    function isiklarRenk(i) {
      i.lamba[0].emissiveIntensity = i.durum === 'kirmizi' ? 1.4 : 0;
      i.lamba[1].emissiveIntensity = i.durum === 'sari' ? 1.4 : 0;
      i.lamba[2].emissiveIntensity = i.durum === 'yesil' ? 1.2 : 0;
    }

    // Tramvay: üç modüllü Citadis benzeri araç, önü yerel +x
    const modulMat = (renk, isik) => new THREE.MeshStandardMaterial({ color: renk, flatShading: true, emissive: new THREE.Color(isik || '#000000'), emissiveIntensity: isik ? 0.6 : 0 });
    const beyaz = modulMat('#f4f4f0'), serM = modulMat(H.renk), cam = modulMat('#2b3a4a', '#ffe9b0'), koyu = modulMat('#3a3f45'), gri = modulMat('#c9ccd0');
    function modul(on, arka) {
      const g = new THREE.Group();
      const k = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y + h / 2, z); o.castShadow = true; g.add(o); return o; };
      k(1.62, 0.16, 0.78, koyu, 0, 0.04, 0);
      k(1.62, 0.78, 0.82, beyaz, 0, 0.2, 0);
      k(1.64, 0.14, 0.84, serM, 0, 0.26, 0);
      k(1.4, 0.32, 0.84, cam, 0, 0.58, 0);
      k(0.05, 0.5, 0.3, cam, 0.2, 0.3, 0.42);
      k(0.05, 0.5, 0.3, cam, -0.4, 0.3, 0.42);
      k(1.0, 0.12, 0.52, gri, 0, 0.98, 0);
      [-1, 1].forEach((u) => { if ((u > 0 && on) || (u < 0 && arka)) {
        k(0.28, 0.6, 0.78, beyaz, u * 0.92, 0.2, 0);
        k(0.05, 0.36, 0.7, cam, u * 1.07, 0.5, 0);
        k(0.05, 0.08, 0.14, modulMat('#fff6c8', '#fff2b0'), u * 1.07, 0.32, 0.26);
        k(0.05, 0.08, 0.14, modulMat('#fff6c8', '#fff2b0'), u * 1.07, 0.32, -0.26);
        k(0.3, 0.12, 0.84, serM, u * 0.92, 0.2, 0);
      } });
      return g;
    }
    const moduller = TREN ? [modul(true, false), modul(false, false), modul(false, false), modul(false, true)] : [modul(true, false), modul(false, false), modul(false, true)];
    if (TREN) moduller.forEach((m) => m.scale.set(1.45, 1.2, 1.2));
    // Pantograf orta modülün tavanında
    const pant = new THREE.Group();
    [[0.5, 0.03, 0.03, 0, 1.38, 0], [0.04, 0.32, 0.04, -0.1, 1.2, 0], [0.04, 0.32, 0.04, 0.1, 1.2, 0]].forEach(([w, h, d, x, y, z]) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), koyu);
      o.position.set(x, y, z);
      pant.add(o);
    });
    moduller[1].add(pant);
    const MODUL_ARA = TREN ? 2.45 : 1.7;
    moduller.forEach(ekle);

    kutu.innerHTML = '<div class="oyunUst"><b id="oyunBaslik"></b><span id="oyunPuan"></span><button id="oyunCik" aria-label="Oyundan çık">×</button></div>' +
      '<p id="oyunMetin"></p><p id="oyunIpucu">Hızlan: W ya da ↑ · Fren: S ya da ↓ · Turuncu bölgede durun, kapılar kendiliğinden açılır</p>';
    $('oyunBaslik').textContent = H.ad;
    const ISIK = TREN ? 'sinyal' : 'ışık';
    $('oyunCik').addEventListener('click', bitir);
    const metin = $('oyunMetin');

    const basili = { yukari: false, asagi: false };
    const TUS = { ArrowUp: 'yukari', w: 'yukari', W: 'yukari', ArrowDown: 'asagi', s: 'asagi', S: 'asagi' };
    const tusBas = (e) => {
      if (e.key === 'Escape') { bitir(); return; }
      if (TUS[e.key]) { basili[TUS[e.key]] = true; e.preventDefault(); }
    };
    const tusBirak = (e) => { if (TUS[e.key]) basili[TUS[e.key]] = false; };
    window.addEventListener('keydown', tusBas);
    window.addEventListener('keyup', tusBirak);
    tuslar.hidden = false;
    tuslar.innerHTML = '<div><button data-t="asagi" aria-label="Fren">▼</button><button data-t="yukari" aria-label="Hızlan">▲</button></div>';
    tuslar.querySelectorAll('button').forEach((b) => {
      const ayarla = (durum) => (e) => { basili[b.dataset.t] = durum; b.classList.toggle('basili', durum); e.preventDefault(); };
      b.addEventListener('pointerdown', ayarla(true));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((olay) => b.addEventListener(olay, ayarla(false)));
    });

    let s = D[0].s, hiz = 0, sonraki = 1, kapi = 2.2, bekleme = 0, sure = 0, araSure = 0, puan = 0, yolcu = 0, mesaj = 0;
    let isabetli = 0, kacan = 0, ihlal = 0, bitti = false;
    yolcu = 10 + Math.floor(Math.random() * 30);
    function yaz(yazi, sinif, sn) { metin.className = sinif || ''; metin.textContent = yazi; mesaj = sn || 2.8; }
    yaz(D[0].ad + ': kapılar açık, ' + yolcu + ' yolcu bindi.', 'dogru');
    function isaretKoy() {
      if (sonraki >= D.length) { isaret.visible = false; return; }
      const y = H.yer(D[sonraki].s);
      isaret.position.set(y.x, 0, y.z);
      isaret.rotation.y = -y.yon;
    }
    isaretKoy();
    function son() {
      bitti = true;
      const eski = rekor.oku('vatman');
      if (puan > eski) rekor.yaz('vatman', puan);
      tuslar.hidden = true;
      sonEkrani('Sefer tamam: ' + D[D.length - 1].ad, [
        H.ad + ', ' + D.length + ' durak, ' + sureYaz(sure) + '.',
        isabetli + ' durakta durdunuz, ' + kacan + ' durağı kaçırdınız' + (ihlal ? ', ' + ihlal + ' kez kırmızıda geçtiniz' : '') + '.',
        puan + ' puan. ' + (puan > eski ? 'Yeni rekor!' + (eski ? ' Önceki: ' + eski + '.' : '') : 'En iyi sonucunuz: ' + eski + ' puan.')
      ], vatman);
    }
    const bak = new THREE.Vector3(), kamHedef = new THREE.Vector3();
    { const y = H.yer(s - 9); kamera.position.set(y.x, 12, y.z); }

    S.kareler.push((dt) => {
      if (bitti) return;
      sure += dt;
      araSure += dt;
      // Sürüş: kapılar açıkken araç kıpırdamaz
      if (kapi > 0) {
        kapi -= dt;
        hiz = 0;
        if (kapi <= 0) { araSure = 0; if (sonraki >= D.length) { son(); return; } }
      } else {
        hiz += ((basili.yukari ? (TREN ? 3.6 : 3.2) : 0) - (basili.asagi ? 7.5 : 0) - 0.25) * dt;
        hiz = Math.min(VMAX, Math.max(0, hiz));
      }
      s = Math.min(H.toplam, s + hiz * dt);
      if (s >= H.toplam) hiz = 0; // hat sonu: tampon

      // Trafik ışıkları: tramvay yaklaşınca sarıya, sonra bir süre kırmızıya döner
      let onIsik = null;
      isiklar.forEach((i) => {
        const fark = i.s - s;
        if (!i.tetik && kapi <= 0 && hiz > 0.5 && fark < (TREN ? 24 : 17) && fark > 6) { i.tetik = true; i.durum = 'sari'; i.sure = 1.1; isiklarRenk(i); }
        if (i.durum !== 'yesil') {
          i.sure -= dt;
          if (i.sure <= 0) { i.durum = i.durum === 'sari' ? 'kirmizi' : 'yesil'; i.sure = 3 + Math.random() * 3; isiklarRenk(i); }
        }
        // Ön burun çizgiyi kırmızıda geçerse ceza
        const burun = s + MODUL_ARA * moduller.length / 2;
        if (!i.ihlal && i.durum === 'kirmizi' && burun > i.s && burun - hiz * dt <= i.s) {
          i.ihlal = true; ihlal++; puan = Math.max(0, puan - 40); yaz('Kırmızı ' + (TREN ? 'sinyalde' : 'ışıkta') + ' geçtiniz (−40 puan).', 'yanlis');
        }
        if (fark > -2.5 && fark < 22 && i.durum !== 'yesil' && !onIsik) onIsik = i;
      });

      // Durak: turuncu bölgede (±1,5 birim) durunca kapılar açılır
      if (kapi <= 0 && sonraki < D.length) {
        const d = D[sonraki], fark = s - d.s;
        if (Math.abs(fark) <= PAY && hiz < 0.3) {
          bekleme += dt;
          if (bekleme > 0.5) {
            const hedefSure = (d.s - D[sonraki - 1].s) / (TREN ? 9 : 6) + 3;
            const akt = d.aktarma.length ? 20 : 0;
            const k = 60 + akt + Math.round(40 * (1 - Math.abs(fark) / PAY)) + Math.max(-30, Math.min(40, Math.round((hedefSure - araSure) * 4)));
            const carpan = (TREN ? 2.5 : 1) * (d.aktarma.length ? 2.5 : 1);
            const inen = Math.min(yolcu, Math.floor(Math.random() * 25 * carpan)), binen = Math.floor((5 + Math.random() * 25) * carpan);
            yolcu += binen - inen;
            puan += k;
            isabetli++;
            yaz(d.ad + (d.aktarma.length ? ' (aktarma: ' + d.aktarma.join(', ') + ')' : '') + ': ' + inen + ' indi, ' + binen + ' bindi (+' + k + ' puan).', 'dogru', 3.4);
            hiz = 0;
            kapi = 2;
            bekleme = 0;
            sonraki++;
            isaretKoy();
          }
        } else bekleme = 0;
        if (fark > PAY && kapi <= 0) {
          kacan++;
          puan = Math.max(0, puan - 30);
          yaz(d.ad + ' durağını kaçırdınız (−30 puan). Yolcular bekliyordu.', 'yanlis', 3);
          sonraki++;
          isaretKoy();
          if (sonraki >= D.length) { son(); return; }
        }
      }
      if (s >= H.toplam && hiz === 0 && kapi <= 0 && sonraki >= D.length) { son(); return; }

      // Modüller hattın eğrisine göre ayrı ayrı döner
      moduller.forEach((m, i) => {
        const y = H.yer(s + ((moduller.length - 1) / 2 - i) * MODUL_ARA);
        m.position.set(y.x, 0.12, y.z);
        m.rotation.y = -y.yon;
      });
      bolge.material.opacity = 0.35 + Math.sin(sure * 5) * 0.12;

      // Arkadan, epey yukarıdan izleyen kamera: hattın kenarındaki yapılar görüşü kapatmasın
      const a = H.yer(s - (TREN ? 13 : 9)), b = H.yer(s + (TREN ? 7 : 5));
      kamHedef.set(a.x, TREN ? 15 : 12, a.z);
      kamera.position.lerp(kamHedef, 1 - Math.exp(-dt * 3));
      bak.set(b.x, 0.8, b.z);
      kamera.lookAt(bak);
      S.controls.target.copy(bak);

      $('oyunPuan').textContent = puan + ' puan · ' + Math.round(hiz * 6) + ' km/sa · ' + sureYaz(sure);
      if (mesaj > 0) { mesaj -= dt; return; }
      if (sonraki >= D.length) return;
      const d = D[sonraki], kalan = d.s - s;
      let yazi = 'Sonraki durak: ' + d.ad + (d.aktarma.length ? ' ⇄ ' + d.aktarma.join(', ') : '') + ' (' + (sonraki + 1) + '/' + D.length + ') · ' + Math.max(0, Math.round(kalan)) + ' birim';
      let sinif = '';
      if (onIsik && onIsik.durum === 'kirmizi' && onIsik.s - s > 0) { yazi = 'Kırmızı ' + ISIK + '! Çizginin önünde durun. ' + yazi; sinif = 'yanlis'; }
      else if (onIsik && onIsik.durum === 'sari') yazi = 'Sarı ' + ISIK + ', yavaşlayın. ' + yazi;
      else if (kalan < PAY && kalan > -PAY) yazi = hiz < 0.3 ? 'Kapılar açılıyor…' : 'Durun! ' + yazi;
      else if (kalan < hiz * hiz / 15 + 2) yazi = 'Fren yapın! ' + yazi;
      metin.className = sinif;
      metin.textContent = yazi;
    });

    aktif = () => {
      window.removeEventListener('keydown', tusBas);
      window.removeEventListener('keyup', tusBirak);
      eklenen.forEach((n) => sahne.remove(n));
      const y = H.yer(s);
      S.controls.target.set(y.x, 0, y.z);
      kamera.position.set(y.x - 30, 36, y.z + 30);
      S.kameraSerbest = false;
      S.controls.enabled = true;
      S.controls.update();
    };
  }

  $('oyunDugme').addEventListener('click', menu);
  IZ.oyun = { menu, neresi, marti, kaptan, vatman, bitir };
})();
