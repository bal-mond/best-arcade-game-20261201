// All sound is synthesized with WebAudio: no audio files, nothing loaded.
// A tiny synth voice per effect, plus a quiet two-bar bass loop while playing.
export function createSoundBank() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  const BASS = [55, 0, 65.41, 0, 49, 0, 58.27, 73.42];

  return {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    unlock() { ensure(); },
    pickup(combo) {
      const base = 520 * Math.pow(1.059, Math.min(combo, 12));
      tone(base, 0.12, 'sine', 0.22, base * 1.5);
      tone(base * 2, 0.08, 'triangle', 0.08);
    },
    comet() {
      tone(880, 0.3, 'sine', 0.25, 1760);
      tone(1320, 0.22, 'triangle', 0.12, 660);
    },
    pulse() {
      tone(300, 0.22, 'sawtooth', 0.16, 70);
      noise(0.18, 0.14, 900);
    },
    hit() {
      tone(160, 0.4, 'square', 0.22, 45);
      noise(0.35, 0.3, 500);
    },
    wave() {
      tone(392, 0.14, 'triangle', 0.18);
      setTimeout(() => tone(523.25, 0.14, 'triangle', 0.18), 120);
      setTimeout(() => tone(659.25, 0.22, 'triangle', 0.18), 240);
    },
    gameOver() {
      tone(392, 0.3, 'triangle', 0.2, 370);
      setTimeout(() => tone(311, 0.3, 'triangle', 0.2, 294), 260);
      setTimeout(() => tone(233, 0.7, 'triangle', 0.22, 110), 520);
    },
    startMusic() {
      if (musicTimer !== null || muted) return;
      ensure();
      musicStep = 0;
      musicTimer = setInterval(() => {
        if (muted) return;
        const freq = BASS[musicStep % BASS.length];
        musicStep += 1;
        if (freq > 0) tone(freq, 0.32, 'sine', 0.07);
      }, 210);
    },
    stopMusic() {
      if (musicTimer !== null) {
        clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
