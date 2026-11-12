/**
 * Utility Audio Alarm Peringatan Menggunakan Web Audio API (Zero External Asset / Pure Synthesizer)
 * Volume terkunci 100% (Gain 1.0) tanpa reduksi amplitudo.
 */

/**
 * Alarm Bilik Ujian Mahasiswa (Volume Fix 100%)
 * Membangkitkan nada alarm peringatan dua frekuensi tinggi (sawtooth 880Hz -> 987Hz)
 * dengan volume maksimal 100% tanpa slider/mute di antarmuka web.
 */
export function playViolationAlarmSound(): void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    // Beep 1: Nada tajam frekuensi 880Hz (A5) - Amplitudo Penuh 1.0 (100%)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(880, now);
    osc1.frequency.setValueAtTime(587.33, now + 0.08);
    gain1.gain.setValueAtTime(1.0, now); // 100% Volume
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.22);

    // Beep 2: Nada kedua 987.77Hz (B5) - Amplitudo Penuh 1.0 (100%)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(987.77, now + 0.25);
    osc2.frequency.setValueAtTime(659.25, now + 0.33);
    gain2.gain.setValueAtTime(1.0, now + 0.25); // 100% Volume
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.48);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.25);
    osc2.stop(now + 0.48);
  } catch (err) {
    console.warn('[AUDIO_ALARM] Web Audio API tidak diizinkan atau gagal:', err);
  }
}

/**
 * Alarm Layar Pengawas / Proctor Station (Volume Fix 100%)
 * Membunyikan alarm peringatan tegas di komputer pengawas ruangan saat ada peserta yang terdeteksi
 * meninggalkan tab atau melakukan pelanggaran di bilik ujian.
 */
export function playProctorViolationAlertSound(): void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;

    // Nada Keras Pengawas: 3 Pulsa Tegas (1046.5Hz / C6 -> 1318.5Hz / E6 -> 1046.5Hz)
    // Beep 1
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'square'; // Karakter suara square tegas seperti sirene pengawas
    osc1.frequency.setValueAtTime(1046.5, now);
    gain1.gain.setValueAtTime(1.0, now);
    gain1.gain.exponentialRampToValueAtTime(0.02, now + 0.15);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.15);

    // Beep 2
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(1318.51, now + 0.18);
    gain2.gain.setValueAtTime(1.0, now + 0.18);
    gain2.gain.exponentialRampToValueAtTime(0.02, now + 0.33);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.18);
    osc2.stop(now + 0.33);

    // Beep 3
    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'square';
    osc3.frequency.setValueAtTime(1046.5, now + 0.36);
    gain3.gain.setValueAtTime(1.0, now + 0.36);
    gain3.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
    osc3.connect(gain3);
    gain3.connect(ctx.destination);
    osc3.start(now + 0.36);
    osc3.stop(now + 0.55);
  } catch (err) {
    console.warn('[PROCTOR_ALARM] Web Audio API gagal:', err);
  }
}
