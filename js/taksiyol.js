// İzmir Taksi'nin yol ağı: haritadaki yollar tek ağda toplanır, kopuk semtler ve yollara uzak yerler yapıların arasından
// geçen servis yollarıyla bağlanır. Ayrıca yapıların yükseklik haritasını (çarpışma, kamera) çıkarır. Bir kez kurulur, saklanır.
(function () {
  const THREE = window.THREE, IZ = window.IZ, S = IZ.sahne;
  if (!S) return;
  const [KX0, KY0, KX1, KY1] = IZ.COG.kutu, X0 = KX0, Z0 = -KY1, EN = KX1 - KX0, BOY = KY1 - KY0;
  const H = 0.25, HE = Math.round(EN / H), HB = Math.round(BOY / H); // yükseklik haritası hücresi
  const R = 0.5, RE = Math.round(EN / R), RB = Math.round(BOY / R); // yol arama hücresi
  const SERVIS = 0.52; // servis yolunun yarı genişliği
  const MERKEZ = S.yerler.filter((y) => !y.veri.dis); // dış ilçelere taksi gitmez, yol ağı merkezde kalır
  const deniz = (x, z) => S.araziKodu(x, -z) === 0;

  let ag = null;
  // ilerleme(oran) her adımda çağrılır; işler küçük parçalara bölünür ki sayfa donmasın
  async function kur(ilerleme) {
    if (ag) return ag;
    const nefes = (oran) => { if (ilerleme) ilerleme(oran); return new Promise((r) => setTimeout(r, 0)); };
    const ust = new Uint8Array(HE * HB), taban = new Uint8Array(HE * HB); // ust: engel tepesi ×8; taban: basılabilir döşeme ×200
    // Kamera için simge yapıların kütlesi: yerden yükselen kısmın tepesi, üstteki saçak ya da köprünün altı ve tepesi (hepsi ×8)
    const kamDuvar = new Uint8Array(HE * HB), kamAlt = new Uint8Array(HE * HB), kamUst = new Uint8Array(HE * HB);
    const hucre = (x, z) => { const i = Math.floor((x - X0) / H), j = Math.floor((z - Z0) / H); return i < 0 || j < 0 || i >= HE || j >= HB ? -1 : j * HE + i; };
    const isle = (x, z, y0, y1) => {
      const k = hucre(x, z);
      if (k < 0) return;
      if (y1 < 0.27) { if (y1 > 0) taban[k] = Math.max(taban[k], y1 * 200); } else if (y0 < 1.1) ust[k] = Math.max(ust[k], Math.min(255, Math.ceil(y1 * 8)));
      else if (y0 < 4) ust[k] = Math.max(ust[k], 1); // geçit: araç altından geçer
    };
    const isleSimge = (x, z, y0, y1) => {
      isle(x, z, y0, y1);
      const k = hucre(x, z);
      if (k < 0 || y1 < 0.5) return;
      if (y0 < 1.1) kamDuvar[k] = Math.max(kamDuvar[k], Math.min(255, Math.ceil(y1 * 8)));
      else if (y0 < 8) { const a = Math.floor(y0 * 8); if (!kamUst[k] || a < kamAlt[k]) kamAlt[k] = a; kamUst[k] = Math.max(kamUst[k], Math.min(255, Math.ceil(y1 * 8))); }
    };
    // Dolgu yapılar (dönük dikdörtgen)
    const yapiIzgara = new Map();
    S.binalar.forEach((b) => {
      const c = Math.cos(b.ry), s = Math.sin(b.ry), h = 1.1 + b.kat * 0.72, r = Math.hypot(b.w, b.d) / 2;
      const o = { x: b.x, z: -b.y, c, s, w: b.w / 2, d: b.d / 2, h };
      for (let i = Math.floor((o.x - r - 1) / 4); i <= Math.floor((o.x + r + 1) / 4); i++) for (let j = Math.floor((o.z - r - 1) / 4); j <= Math.floor((o.z + r + 1) / 4); j++) {
        const k = i + ',' + j;
        if (!yapiIzgara.has(k)) yapiIzgara.set(k, []);
        yapiIzgara.get(k).push(o);
      }
      for (let u = -o.w; u <= o.w; u += 0.2) for (let v = -o.d; v <= o.d; v += 0.2) isle(o.x + u * c + v * s, o.z - u * s + v * c, 0, h);
    });
    // Simge yapılar, katalog modelleri ve duraklar: üçgenler yüzey yüzey örneklenir
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    let sayac = performance.now();
    const gruplar = MERKEZ.map((y) => y.grup).concat(S.duraklar);
    for (let n = 0; n < gruplar.length; n++) {
      const grup = gruplar[n], kot = grup.position.y;
      grup.updateMatrixWorld(true);
      grup.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.userData.canli) return;
        const p = o.geometry.attributes.position, d = o.geometry.index, m = o.matrixWorld, N = d ? d.count : p.count;
        for (let i = 0; i < N; i += 3) {
          a.fromBufferAttribute(p, d ? d.getX(i) : i).applyMatrix4(m);
          b.fromBufferAttribute(p, d ? d.getX(i + 1) : i + 1).applyMatrix4(m);
          c.fromBufferAttribute(p, d ? d.getX(i + 2) : i + 2).applyMatrix4(m);
          const y0 = Math.min(a.y, b.y, c.y) - kot, y1 = Math.max(a.y, b.y, c.y) - kot;
          const uzun = Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z), Math.abs(b.x - c.x), Math.abs(b.z - c.z), Math.abs(a.x - c.x), Math.abs(a.z - c.z));
          const k = Math.min(160, Math.ceil(uzun / 0.22));
          if (k <= 1) { isleSimge(a.x, a.z, y0, y1); continue; }
          for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) {
            const s = u / k, t = v / k, w = 1 - s - t;
            isleSimge(a.x * w + b.x * s + c.x * t, a.z * w + b.z * s + c.z * t, y0, y1);
          }
        }
      });
      if (performance.now() - sayac > 40) { await nefes(0.1 + 0.6 * n / gruplar.length); sayac = performance.now(); }
    }

    // ---------- Ağ: düğümler yol boyunca ~0,8 birim aralıklı ----------
    const dugum = [], dugumIzgara = new Map(), parcaIzgara = new Map();
    const kutula = (iz, x, z, v) => { const k = Math.floor(x / 4) + ',' + Math.floor(z / 4); if (!iz.has(k)) iz.set(k, []); const l = iz.get(k); if (l[l.length - 1] !== v) l.push(v); };
    function bagla(i, j) {
      if (i === j || dugum[i].k.some((q) => q[0] === j)) return;
      const w = Math.hypot(dugum[i].x - dugum[j].x, dugum[i].z - dugum[j].z);
      dugum[i].k.push([j, w]);
      dugum[j].k.push([i, w]);
    }
    const yakinlar = (iz, x, z, r) => {
      const l = [];
      for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++) for (let j = Math.floor((z - r) / 4); j <= Math.floor((z + r) / 4); j++) { const q = iz.get(i + ',' + j); if (q) l.push(...q); }
      return l;
    };
    function yolEkle(nokta, g, hat, sinif) {
      let on = -1;
      const ilk = dugum.length;
      for (let i = 0; i < nokta.length; i++) {
        const p = nokta[i], q = nokta[i + 1], L = q ? Math.hypot(q[0] - p[0], q[1] - p[1]) : 0, n = q ? Math.max(1, Math.round(L / 0.8)) : 1;
        if (q && L > 0.01) {
          const v = { x: p[0], z: p[1], ux: (q[0] - p[0]) / L, uz: (q[1] - p[1]) / L, L, g, sinif };
          for (let t = 0; t < L + 1; t++) { const e = Math.min(t, L); kutula(parcaIzgara, v.x + v.ux * e, v.z + v.uz * e, v); }
        }
        for (let k = 0; k < n; k++) {
          const x = q ? p[0] + (q[0] - p[0]) * k / n : p[0], z = q ? p[1] + (q[1] - p[1]) * k / n : p[1], no = dugum.length;
          if (on >= 0 && Math.hypot(dugum[on].x - x, dugum[on].z - z) < 0.05) continue;
          dugum.push({ x, z, k: [], g, hat, sinif });
          if (on >= 0) bagla(on, no);
          // Başka bir yolun düğümü değiyorsa kavşak
          let en = 0.95, es = -1;
          yakinlar(dugumIzgara, x, z, 1).forEach((o) => { if (dugum[o].hat === hat) return; const u = Math.hypot(dugum[o].x - x, dugum[o].z - z); if (u < en) { en = u; es = o; } });
          if (es >= 0) bagla(no, es);
          on = no;
        }
      }
      for (let i = ilk; i < dugum.length; i++) kutula(dugumIzgara, dugum[i].x, dugum[i].z, i);
    }
    S.hatlar.forEach((h, i) => yolEkle(h.z.map((p) => [p[0], -p[1]]), h.g, i, h.sinif));
    const enYakinDugum = (x, z, sart) => {
      for (const r of [3, 9, 30, 300]) {
        let en = r, es = -1;
        yakinlar(dugumIzgara, x, z, r).forEach((i) => { const u = Math.hypot(dugum[i].x - x, dugum[i].z - z); if (u < en && (!sart || sart(i))) { en = u; es = i; } });
        if (es >= 0) return es;
      }
      return -1;
    };
    await nefes(0.75);

    // ---------- Servis yolları ----------
    // Deniz ve tepeler kapalıdır. Geçiş maliyeti: açık alan 1, dar aralık 3, alçak engel (bank, çit) 6; 0 kapalı
    const gecis = new Uint8Array(RE * RB), N = RE * RB;
    for (let j = 0; j < RB; j++) for (let i = 0; i < RE; i++) {
      const x = X0 + (i + 0.5) * R, z = Z0 + (j + 0.5) * R, k = j * RE + i;
      const dolu = i < 3 || j < 3 || i > RE - 4 || j > RB - 4 || deniz(x, z) || deniz(x + 0.9, z) || deniz(x - 0.9, z) || deniz(x, z + 0.9) || deniz(x, z - 0.9) || S.tepeKotu(x, -z) > 0.02;
      if (dolu) continue;
      let m = 1;
      for (let u = -2; u <= 2 && m; u++) for (let v = -2; v <= 2; v++) {
        const q = hucre(x + u * 0.29, z + v * 0.29), e = q < 0 ? 0 : ust[q];
        if (e < 2) continue;
        if (Math.abs(u) === 2 || Math.abs(v) === 2) m = Math.max(m, 3); else if (e < 9) m = 6; else { m = 0; break; }
      }
      gecis[k] = m;
    }
    const hatSayisi = S.hatlar.length, kaynak = [];
    dugum.forEach((d, i) => { const k = Math.floor((d.z - Z0) / R) * RE + Math.floor((d.x - X0) / R); if (k >= 0 && k < N) { gecis[k] = 1; kaynak.push([k, d.hat, i]); } });
    // Yollara uzak yerler de ağa bağlanır
    MERKEZ.forEach((y, n) => {
      const p = y.grup.position, e = enYakinDugum(p.x, p.z);
      if (Math.hypot(dugum[e].x - p.x, dugum[e].z - p.z) < 6) return;
      let en = 9, es = -1;
      const ci = Math.floor((p.x - X0) / R), cj = Math.floor((p.z - Z0) / R);
      for (let u = -16; u <= 16; u++) for (let v = -16; v <= 16; v++) { const k = (cj + v) * RE + ci + u, d = Math.hypot(u, v) * R; if (d < en && k >= 0 && k < N && gecis[k]) { en = d; es = k; } }
      if (es >= 0) kaynak.push([es, hatSayisi + n, -1]);
    });
    await nefes(0.8);
    // Bütün kaynaklardan aynı anda yayılan en kısa yol taraması; iki yayılmanın karşılaştığı yer olası bağlantıdır
    const uz = new Float32Array(N).fill(Infinity), onceki = new Int32Array(N).fill(-1), et = new Int16Array(N).fill(-1), dug = new Int32Array(N).fill(-1);
    const kova = []; // maliyet kovaları (kova genişliği 0,25)
    const at = (k, d) => { const b = Math.floor(d * 4); (kova[b] = kova[b] || []).push(k); };
    kaynak.forEach(([k, h, i]) => { if (uz[k] > 0) { uz[k] = 0; et[k] = h; dug[k] = i; at(k, 0); } });
    const YON = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (let b = 0; b < kova.length; b++) {
      const l = kova[b];
      if (!l) continue;
      for (let q = 0; q < l.length; q++) {
        const k = l[q];
        if (Math.floor(uz[k] * 4) < b) continue;
        for (const [dx, dz] of YON) {
          const m = k + dz * RE + dx;
          if (!gecis[m] || (dx && dz && !(gecis[k + dx] && gecis[k + dz * RE]))) continue;
          const d = uz[k] + (dx && dz ? 0.7071 : 0.5) * gecis[m];
          if (d < uz[m] - 1e-4) { uz[m] = d; et[m] = et[k]; onceki[m] = k; at(m, d); }
        }
      }
      if (b % 40 === 0) await nefes(0.85);
    }
    const sinirlar = new Map();
    for (let k = RE; k < N - RE; k++) if (et[k] >= 0) for (const m of [k + 1, k + RE]) {
      if (et[m] < 0 || et[m] === et[k]) continue;
      const anahtar = Math.min(et[k], et[m]) + ',' + Math.max(et[k], et[m]), w = uz[k] + uz[m] + 0.5, e = sinirlar.get(anahtar);
      if (!e || w < e.w) sinirlar.set(anahtar, { w, k, m });
    }
    const adaylar = [...sinirlar.values()].sort((p, q) => p.w - q.w);
    // Birleşik kümeler: önce var olan kavşaklar, sonra en kısa bağlantılar
    const kume = Array.from({ length: hatSayisi + MERKEZ.length }, (_, i) => i);
    const bul = (i) => { while (kume[i] !== i) i = kume[i] = kume[kume[i]]; return i; };
    dugum.forEach((d) => d.k.forEach(([j]) => { kume[bul(d.hat)] = bul(dugum[j].hat); }));
    const maliyet = (x, z) => gecis[Math.floor((z - Z0) / R) * RE + Math.floor((x - X0) / R)] || 99;
    const acik = (p, q) => { // iki nokta arası doğrudan geçilebilir mi
      const sinir = Math.max(maliyet(...p), maliyet(...q)), L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / 0.2);
      for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[1] + (q[1] - p[1]) * i / n; if (maliyet(x, z) > sinir) return false; }
      return true;
    };
    const servis = [], uclar = new Map(); // yer kaynaklarının düğümü (ilk bağlantıda oluşur)
    function izle(k) { const l = []; let u = k; while (u >= 0) { l.push([X0 + (u % RE + 0.5) * R, Z0 + (Math.floor(u / RE) + 0.5) * R]); k = u; u = onceki[u]; } if (dug[k] >= 0) l[l.length - 1] = [dugum[dug[k]].x, dugum[dug[k]].z]; return l; }
    function servisAc(e) {
      const ham = izle(e.k).reverse().concat(izle(e.m)), yol = [ham[0]];
      for (let i = 0; i < ham.length - 1;) { let j = Math.min(ham.length - 1, i + 40); while (j > i + 1 && !acik(ham[i], ham[j])) j--; yol.push(ham[j]); i = j; }
      // Köşeler yumuşatılır
      const yum = [yol[0]];
      for (let i = 1; i < yol.length - 1; i++) {
        const p = yol[i - 1], q = yol[i], r = yol[i + 1], L1 = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, L2 = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1, k = Math.min(0.9, L1 * 0.45, L2 * 0.45);
        const s = [q[0] + (p[0] - q[0]) * k / L1, q[1] + (p[1] - q[1]) * k / L1], f = [q[0] + (r[0] - q[0]) * k / L2, q[1] + (r[1] - q[1]) * k / L2];
        for (let t = 0; t <= 4; t++) { const u = t / 4; yum.push([(1 - u) * (1 - u) * s[0] + 2 * u * (1 - u) * q[0] + u * u * f[0], (1 - u) * (1 - u) * s[1] + 2 * u * (1 - u) * q[1] + u * u * f[1]]); }
      }
      if (yol.length > 1) yum.push(yol[yol.length - 1]);
      if (yum.length < 2) return;
      const ilk = dugum.length;
      yolEkle(yum, SERVIS, 10000 + servis.length, 'servis');
      servis.push(yum);
      // Uçlar bağlandıkları düğüme (ya da aynı yerden çıkan öteki servis yoluna) eklenir
      [[e.k, ilk], [e.m, dugum.length - 1]].forEach(([u, no]) => { while (onceki[u] >= 0) u = onceki[u]; const h = et[u]; if (dug[u] >= 0) bagla(dug[u], no); else if (uclar.has(h)) bagla(uclar.get(h), no); else uclar.set(h, no); });
    }
    const kalan = [];
    adaylar.forEach((e) => { const p = bul(et[e.k]), q = bul(et[e.m]); if (p === q) { kalan.push(e); return; } kume[p] = q; servisAc(e); });
    await nefes(0.92);

    // ---------- Rota (A*, kovalı) ----------
    const ceza = { servis: 1.15, sokak: 1.05 };
    function rota(bas, son, enCok) {
      const D = new Float32Array(dugum.length).fill(Infinity), on = new Int32Array(dugum.length).fill(-1), kv = [];
      const hx = dugum[son].x, hz = dugum[son].z, h = (i) => Math.hypot(dugum[i].x - hx, dugum[i].z - hz);
      const koy = (i, d) => { const b = Math.floor((d + h(i)) * 2); (kv[b] = kv[b] || []).push(i); };
      D[bas] = 0;
      koy(bas, 0);
      for (let b = 0; b < kv.length; b++) {
        if (enCok && b > enCok * 2) return null;
        const l = kv[b];
        if (!l) continue;
        for (let q = 0; q < l.length; q++) {
          const i = l[q];
          if (i === son) { const yol = []; for (let u = son; u >= 0; u = on[u]) yol.push(u); yol.reverse(); yol.uzunluk = D[son]; return yol; }
          for (const [j, w] of dugum[i].k) { const d = D[i] + w * (ceza[dugum[j].sinif] || 1); if (d < D[j] - 1e-3) { D[j] = d; on[j] = i; koy(j, d); } }
        }
      }
      return null;
    }
    // Dolambacı çok kısaltan birkaç bağlantı daha: şehir çıkmaz sokaklardan oluşmasın
    let ek = 0;
    kalan.forEach((e) => {
      if (ek >= 130 || e.w < 1 || e.w > 34) return;
      const p = izle(e.k), q = izle(e.m), i = enYakinDugum(...p[p.length - 1]), j = enYakinDugum(...q[q.length - 1]);
      if (rota(i, j, e.w * 2 + 7)) return;
      servisAc(e);
      ek++;
    });
    // Ana ağa bağlı düğümler (müşteri ve hedefler yalnız bunların yanında durur)
    let ana = [];
    dugum.forEach((d, i) => {
      if (d.ana !== undefined) return;
      const l = [i];
      d.ana = false;
      for (let q = 0; q < l.length; q++) dugum[l[q]].k.forEach(([j]) => { if (dugum[j].ana === undefined) { dugum[j].ana = false; l.push(j); } });
      if (l.length > ana.length) ana = l;
    });
    ana.forEach((i) => { dugum[i].ana = true; });
    // Yol üstünde engel sayılmaz
    dugum.forEach((d) => { for (let u = -d.g; u <= d.g; u += 0.2) for (let v = -d.g; v <= d.g; v += 0.2) { const k = hucre(d.x + u, d.z + v); if (k >= 0 && u * u + v * v < d.g * d.g && ust[k] > 0) ust[k] = 1; } });

    // Yola en yakın parça: { x, z, ux, uz, d: eksene uzaklık, yan: işaretli kayma, g, sinif }
    function yol(x, z, son) {
      son = son || {};
      let en = 99;
      son.d = 99;
      const ci = Math.floor(x / 4), cj = Math.floor(z / 4);
      for (const r of [0, 1]) {
        for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
          if (r && !i && !j) continue;
          const l = parcaIzgara.get((ci + i) + ',' + (cj + j));
          if (l) for (const p of l) {
            const t = Math.min(p.L, Math.max(0, (x - p.x) * p.ux + (z - p.z) * p.uz)), qx = p.x + p.ux * t, qz = p.z + p.uz * t, d = Math.hypot(x - qx, z - qz);
            if (d - p.g < en) { en = d - p.g; son.x = qx; son.z = qz; son.ux = p.ux; son.uz = p.uz; son.d = d; son.yan = (x - qx) * -p.uz + (z - qz) * p.ux; son.g = p.g; son.sinif = p.sinif; }
          }
        }
        if (en < 0) break;
      }
      return son;
    }
    ag = {
      dugum, servis, rota, yol, enYakinDugum, SERVIS, deniz, X0, Z0, EN, BOY,
      yapilar: (x, z) => yapiIzgara.get(Math.floor(x / 4) + ',' + Math.floor(z / 4)) || [],
      // Kamera bu noktada bir yapının içinde mi (pay: duvardan uzaklık)
      dolu(x, y, z, pay) {
        const l = yapiIzgara.get(Math.floor(x / 4) + ',' + Math.floor(z / 4));
        if (l) for (const b of l) { if (y > b.h + pay) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.c - dz * b.s) < b.w + pay && Math.abs(dx * b.s + dz * b.c) < b.d + pay) return true; }
        const k = hucre(x, z);
        if (k < 0 || !kamDuvar[k] && !kamUst[k]) return false;
        const h = (y - S.tepeKotu(x, -z)) * 8, p = pay * 8;
        return h < kamDuvar[k] + p || kamUst[k] > 0 && h > kamAlt[k] - p && h < kamUst[k] + p;
      },
      // Engel tepesi (0 yok) ve basılan yerin kotu
      engel: (x, z) => { const k = hucre(x, z); return k < 0 || ust[k] < 3 ? 0 : ust[k] / 8; },
      kot: (x, z) => { const k = hucre(x, z), t = S.tepeKotu(x, -z); return Math.max(t, k < 0 ? 0 : taban[k] / 200); }
    };
    await nefes(1);
    return ag;
  }

  // Servis yollarının ağı: asfalt, kaldırım kenarı ve orta çizgi (yalnız oyun sırasında sahnededir)
  function servisModeli(a) {
    const g = new THREE.Group();
    const katman = (yari, y, mat, kesik) => {
      const p = [], n = [], d = [];
      const nokta = (x, z) => { p.push(x, y, z); n.push(0, 1, 0); return p.length / 3 - 1; };
      a.servis.forEach((z) => {
        let on = null, yol = 0;
        z.forEach((q, i) => {
          if (kesik) {
            const r = z[i + 1];
            if (!r) return;
            const T = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1, ux = (r[0] - q[0]) / T, uz = (r[1] - q[1]) / T;
            for (let t = (1 - yol % 1) % 1; t < T - 0.45; t += 1) {
              const k = [[t, -yari], [t, yari], [t + 0.42, yari], [t + 0.42, -yari]].map(([b, e]) => nokta(q[0] + ux * b - uz * e, q[1] + uz * b + ux * e));
              d.push(k[0], k[1], k[2], k[0], k[2], k[3]);
            }
            yol += T;
            return;
          }
          const o = z[Math.max(0, i - 1)], s = z[Math.min(z.length - 1, i + 1)], L = Math.hypot(s[0] - o[0], s[1] - o[1]) || 1, nx = -(s[1] - o[1]) / L, nz = (s[0] - o[0]) / L;
          const k = [nokta(q[0] - nx * yari, q[1] - nz * yari), nokta(q[0] + nx * yari, q[1] + nz * yari)];
          if (on) d.push(on[0], on[1], k[1], on[0], k[1], k[0]);
          on = k;
        });
        if (!kesik) [z[0], z[z.length - 1]].forEach((q) => { const m = nokta(q[0], q[1]); for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI * 2; nokta(q[0] + Math.cos(t) * yari, q[1] - Math.sin(t) * yari); if (i) d.push(m, m + i, m + i + 1); } });
      });
      // Üst yüzler yukarı baksın
      for (let i = 0; i < d.length; i += 3) {
        const [e, f, h] = [d[i] * 3, d[i + 1] * 3, d[i + 2] * 3];
        if ((p[f + 2] - p[e + 2]) * (p[h] - p[e]) - (p[f] - p[e]) * (p[h + 2] - p[e + 2]) < 0) { const t = d[i + 1]; d[i + 1] = d[i + 2]; d[i + 2] = t; }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      geo.setIndex(d);
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      g.add(m);
    };
    katman(a.SERVIS + 0.2, 0.026, IZ.mat('#a9a294', { doku: 'parke' }));
    katman(a.SERVIS, 0.042, IZ.mat('#5b5c5e', { doku: 'asfalt' }));
    katman(0.018, 0.05, IZ.mat('#d8d4c8', { doku: 'duz' }), true);
    return g;
  }
  IZ.taksiYol = { kur, servisModeli };
})();
