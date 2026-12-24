// İzmir Taksi'nin sesleri. Motor, lastik, kapı, korna ve çarpma kayıttan (js/sesler.js) çalınır; kayıt yüklenmediyse kısa tınılar üretilir.
// Müzik ve çevre sesi haritanınkidir: oyun açılınca müzik kısılır, çevre sesi taksinin bulunduğu yere göre değişir.
(function () {
  const IZ = window.IZ;
  IZ.taksiSes = function () {
    const M = IZ.ses;
    let b = null, ana = null, motor = null, gurultu, yol, yolSuz, ruzgar, kapandi = false, sonGecis = 0, devir = 900;
    if (M) { M.uyandir(); b = M.baglam; }
    if (b) {
      ana = b.createGain(); ana.gain.value = 0.9; ana.connect(M.cikis);
      gurultu = b.createBuffer(1, b.sampleRate * 2, b.sampleRate);
      const d = gurultu.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // Yol uğultusu ve rüzgâr: hızla artar
      const hisirti = (tur, f, q) => { const k = b.createBufferSource(), s = b.createBiquadFilter(), g = b.createGain(); k.buffer = gurultu; k.loop = true; s.type = tur; s.frequency.value = f; s.Q.value = q; g.gain.value = 0; k.connect(s); s.connect(g); g.connect(ana); k.start(); return { k, s, g: g.gain }; };
      yol = hisirti('lowpass', 210, 0.4); ruzgar = hisirti('bandpass', 900, 0.5);
      M.hazir().then((v) => {
        if (!v || kapandi) return;
        // Yük altındaki motor, rölanti ve lastik kendi süzgecinden geçer
        const suz = b.createBiquadFilter(); suz.type = 'lowpass'; suz.frequency.value = 900; suz.connect(ana);
        const dongu = (ad, cikis) => { const s = M.cal(ad, { guc: 0, dongu: true }); if (!s) return null; const g = b.createGain(); g.gain.value = 0; s.kaynak.disconnect(); s.kaynak.connect(g); g.connect(cikis); return { k: s.kaynak, hiz: s.hiz, g: g.gain }; };
        motor = { suz, yuk: dongu('motor', suz), bos: dongu('rolanti', suz), lastik: dongu('lastik', ana) };
        if (!motor.yuk || !motor.bos || !motor.lastik) motor = null;
      });
    }
    const calisir = () => b && b.state === 'running' && !kapandi, simdi = () => b.currentTime;
    function nota(f, sure, guc, tur, gecikme, kay) {
      if (!calisir()) return;
      const t = simdi() + (gecikme || 0), o = b.createOscillator(), g = b.createGain();
      g.connect(ana);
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
      if (!calisir()) return;
      const t = simdi() + (gecikme || 0), k = b.createBufferSource(), f = b.createBiquadFilter(), g = b.createGain();
      k.buffer = gurultu; g.connect(ana);
      f.type = tur || 'lowpass'; f.frequency.value = frekans;
      g.gain.setValueAtTime(guc, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
      k.connect(f); f.connect(g); k.start(t, Math.random() * 0.5, sure + 0.05);
      k.onended = () => g.disconnect();
    }
    const kayit = (ad, o) => calisir() && M.cal(ad, o);
    return {
      get sessiz() { return !M || !M.ayar.acik; },
      sustur(durum) { if (M) M.ayarla('acik', durum ? 0 : 1); },
      // Her karede: d = { hiz 0..1,5, devir (dakikada), gaz, kayma 0..1, nitro, yolda }
      surus(d) {
        if (!calisir()) return;
        const t = simdi();
        devir += (d.devir - devir) * 0.35;
        const yuk = d.gaz ? 1 : 0.32, ust = Math.min(1, Math.max(0, (devir - 1000) / 900));
        yol.g.setTargetAtTime(d.hiz * (d.yolda ? 0.16 : 0.34), t, 0.1); yol.s.frequency.setTargetAtTime(d.yolda ? 180 + d.hiz * 160 : 420, t, 0.1);
        ruzgar.g.setTargetAtTime(d.hiz * d.hiz * 0.035, t, 0.15);
        if (!motor) return;
        motor.yuk.hiz.setTargetAtTime(Math.min(2.4, devir / 2700), t, 0.04);
        motor.bos.hiz.setTargetAtTime(Math.min(2.2, devir / 950), t, 0.04);
        motor.yuk.g.setTargetAtTime(ust * (0.16 + yuk * 0.3), t, 0.07);
        motor.bos.g.setTargetAtTime((1 - ust) * 0.4 + 0.03, t, 0.07);
        motor.suz.frequency.setTargetAtTime(420 + devir * 0.22 + (d.gaz ? 1300 : 0) + (d.nitro ? 1500 : 0), t, 0.07);
        motor.lastik.g.setTargetAtTime(d.kayma > 0.12 ? d.kayma * 0.42 : 0, t, 0.05);
        motor.lastik.hiz.setTargetAtTime(0.86 + d.hiz * 0.22, t, 0.08);
      },
      // Yanından geçen araç: yer -1 sol, 1 sağ
      gecis(yer, guc) { if (!b || simdi() - sonGecis < 0.5) return; sonGecis = simdi(); kayit('gecis', { yer, guc: 0.3 * guc, hiz: 0.9 + Math.random() * 0.35 }); },
      baskaKorna(yer, uzak) { kayit('korna', { yer, guc: Math.max(0.05, 0.4 - uzak * 0.03), hiz: 0.8 + Math.random() * 0.4 }); },
      kapi() { kayit('kapi', { guc: 0.8 }); },
      vites() { patirti(0.05, 0.05, 500); },
      duraklat(durum) { if (b && ana) ana.gain.setTargetAtTime(durum ? 0 : 0.9, simdi(), 0.04); },
      carpma(guc) { if (!kayit('carpma', { guc: 0.35 + guc * 0.6, hiz: 1.15 - guc * 0.25 })) patirti(0.3, 0.4, 1200); nota(95, 0.16, 0.25 * guc, 'sine', 0, 42); },
      surtme(guc) { patirti(0.22, 0.12 + guc * 0.2, 2600, 'bandpass'); },
      korna() { if (!kayit('korna', { guc: 0.7 })) [392, 494].forEach((f) => nota(f, 0.34, 0.12, 'square')); },
      al() { [587, 784].forEach((f, i) => nota(f, 0.14, 0.1, 'triangle', i * 0.08)); },
      kutu() { [880, 1319].forEach((f, i) => nota(f, 0.1, 0.08, 'triangle', i * 0.05)); },
      teslim() { [659, 784, 1047].forEach((f, i) => nota(f, 0.24, 0.12, 'triangle', i * 0.09)); patirti(0.12, 0.05, 5200, 'highpass', 0.1); },
      ziplama() { patirti(0.18, 0.12, 380); },
      inis() { patirti(0.2, 0.4, 240); nota(70, 0.14, 0.25, 'sine', 0, 40); },
      tik() { nota(1180, 0.04, 0.06, 'triangle'); },
      su() { if (!kayit('su', { guc: 0.9 })) patirti(0.8, 0.5, 700); },
      mistik() { [294, 311, 370, 392, 440, 466].forEach((f, i) => nota(f, 1.1, 0.07, 'sine', i * 0.13)); },
      bitti() { [523, 440, 349, 262].forEach((f, i) => nota(f, 0.35, 0.13, 'triangle', i * 0.17)); },
      kapat() {
        if (kapandi) return;
        kapandi = true;
        if (!b) return;
        ana.gain.setTargetAtTime(0, simdi(), 0.05);
        const l = [yol.k, ruzgar.k].concat(motor ? [motor.yuk.k, motor.bos.k, motor.lastik.k] : []);
        setTimeout(() => { l.forEach((k) => { try { k.stop(); } catch (e) { /* durmuş */ } }); ana.disconnect(); }, 300);
        setTimeout(() => M.yenile(), 50);
      }
    };
  };
})();
