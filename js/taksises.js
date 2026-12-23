// İzmir Taksi'nin sesleri: motor, lastik, çarpma, korna, darbuka. Hepsi WebAudio ile üretilir; oyun bitince bağlam kapanır.
(function () {
  const IZ = window.IZ;
  let sessiz = false;
  try { sessiz = localStorage.getItem('izmir-taksi-ses') === '0'; } catch (e) { /* saklama kapalı */ }

  IZ.taksiSes = function () {
    const Baglam = window.AudioContext || window.webkitAudioContext;
    let b = null, ana, motorA, motorB, motorKazanc, suzgec, lastik, nitroK, gurultu, ritimZaman = 0, vurus = 0;
    const surekli = []; // sürekli çalan kaynaklar
    const kazanc = (v, hedef) => { const g = b.createGain(); g.gain.value = v; g.connect(hedef || ana); return g; };
    if (Baglam) try {
      b = new Baglam();
      ana = kazanc(sessiz ? 0 : 0.55, b.destination);
      // Beyaz gürültü: lastik, çarpma, nitro
      gurultu = b.createBuffer(1, b.sampleRate, b.sampleRate);
      const d = gurultu.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      motorKazanc = kazanc(0);
      suzgec = b.createBiquadFilter();
      suzgec.type = 'lowpass';
      suzgec.frequency.value = 500;
      suzgec.connect(motorKazanc);
      [motorA, motorB] = ['sawtooth', 'square'].map((tur) => { const o = b.createOscillator(); o.type = tur; o.frequency.value = 50; o.connect(suzgec); o.start(); surekli.push(o); return o; });
      const hisirti = (tur, frekans, q) => {
        const k = b.createBufferSource(), f = b.createBiquadFilter(), g = kazanc(0);
        k.buffer = gurultu; k.loop = true;
        f.type = tur; f.frequency.value = frekans; f.Q.value = q;
        k.connect(f); f.connect(g); k.start(); surekli.push(k);
        return g;
      };
      lastik = hisirti('bandpass', 1900, 7);
      nitroK = hisirti('highpass', 2600, 0.7);
    } catch (e) { b = null; }
    const simdi = () => b.currentTime;
    function nota(f, sure, guc, tur, gecikme, kay) {
      if (!b) return;
      const t = simdi() + (gecikme || 0), o = b.createOscillator(), g = kazanc(0);
      o.type = tur || 'triangle';
      o.frequency.setValueAtTime(f, t);
      if (kay) o.frequency.exponentialRampToValueAtTime(kay, t + sure);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(guc, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
      o.connect(g); o.start(t); o.stop(t + sure + 0.02);
      o.onended = () => g.disconnect();
    }
    function patirti(sure, guc, frekans, tur, gecikme) {
      if (!b) return;
      const t = simdi() + (gecikme || 0), k = b.createBufferSource(), f = b.createBiquadFilter(), g = kazanc(0);
      k.buffer = gurultu;
      f.type = tur || 'lowpass'; f.frequency.value = frekans;
      g.gain.setValueAtTime(guc, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
      k.connect(f); f.connect(g); k.start(t, Math.random() * 0.5, sure + 0.05);
      k.onended = () => g.disconnect();
    }
    // 9/8 darbuka: düm . tek . düm . tek tek . (ağır roman); kombo arttıkça zil ve bas eklenir
    const DUM = [1, 0, 0, 0, 1, 0, 0, 0, 0], TEK = [0, 0, 1, 0, 0, 0, 1, 1, 1], BAS = [73.4, 0, 0, 87.3, 0, 0, 98, 0, 87.3];
    function ritim(hiz) {
      const adim = 0.2 / hiz.tempo;
      if (ritimZaman < simdi()) ritimZaman = simdi() + 0.05;
      while (ritimZaman < simdi() + 0.18) {
        const i = vurus++ % 9, g = ritimZaman - simdi();
        if (DUM[i]) nota(120, 0.2, 0.2, 'sine', g, 62);
        if (TEK[i]) patirti(0.05, 0.07, 1800, 'bandpass', g);
        if (hiz.kombo >= 3 && BAS[i]) nota(BAS[i], 0.17, 0.09, 'triangle', g);
        if (hiz.kombo >= 5) patirti(0.03, 0.022, 6500, 'highpass', g);
        ritimZaman += adim;
      }
    }
    return {
      get sessiz() { return sessiz; },
      sustur(durum) {
        sessiz = durum;
        try { localStorage.setItem('izmir-taksi-ses', durum ? '0' : '1'); } catch (e) { /* saklama kapalı */ }
        if (b) ana.gain.setTargetAtTime(durum ? 0 : 0.55, simdi(), 0.03);
      },
      // Her karede: hız oranı 0..1,5; gaz, kayma 0..1, nitro; ritim { tempo, kombo }
      surus(oran, gaz, kayma, nitro, r) {
        if (!b || b.state !== 'running') return;
        const vites = Math.min(4, Math.floor(oran * 4)), devir = 0.45 + (oran * 4 - vites) * 0.4 + (gaz ? 0.12 : 0), f = 46 + devir * 62 + vites * 6, t = simdi();
        motorA.frequency.setTargetAtTime(f, t, 0.05);
        motorB.frequency.setTargetAtTime(f * 0.503, t, 0.05);
        suzgec.frequency.setTargetAtTime(280 + devir * 620 + (gaz ? 380 : 0), t, 0.06);
        motorKazanc.gain.setTargetAtTime(gaz ? 0.1 : 0.055, t, 0.08);
        lastik.gain.setTargetAtTime(kayma * 0.22, t, 0.04);
        nitroK.gain.setTargetAtTime(nitro ? 0.09 : 0, t, 0.06);
        ritim(r);
      },
      duraklat(durum) { if (b && b.state !== 'closed') (durum ? b.suspend() : b.resume()).catch(() => {}); },
      carpma(guc) { patirti(0.16 + guc * 0.2, 0.3 + guc * 0.35, 900 + guc * 900); nota(130, 0.2, 0.3 * guc + 0.1, 'square', 0, 45); patirti(0.3, 0.1 * guc, 4200, 'highpass', 0.03); },
      korna() { [392, 494].forEach((f) => nota(f, 0.34, 0.12, 'square')); },
      al() { [587, 784, 988].forEach((f, i) => nota(f, 0.14, 0.16, 'triangle', i * 0.07)); },
      kutu() { [880, 1319].forEach((f, i) => nota(f, 0.1, 0.13, 'triangle', i * 0.05)); },
      teslim() { [523, 659, 784, 1047, 1319].forEach((f, i) => nota(f, 0.24, 0.17, 'triangle', i * 0.08)); patirti(0.5, 0.06, 6000, 'highpass', 0.3); },
      ziplama() { nota(240, 0.3, 0.12, 'sine', 0, 620); },
      tik() { nota(1180, 0.05, 0.1, 'square'); },
      su() { patirti(0.8, 0.5, 700); nota(300, 0.5, 0.15, 'sine', 0.1, 90); },
      mistik() { [294, 311, 370, 392, 440, 466].forEach((f, i) => nota(f, 1.1, 0.09, 'sine', i * 0.13)); },
      bitti() { [523, 440, 349, 262].forEach((f, i) => nota(f, 0.35, 0.18, 'triangle', i * 0.17)); },
      kapat() { if (!b) return; surekli.forEach((k) => { try { k.stop(); } catch (e) { /* durmuş */ } }); b.close().catch(() => {}); b = null; }
    };
  };
})();
