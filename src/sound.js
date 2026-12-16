(function () {
  const MUTE_KEY = 'hd-muted';
  let ctx = null;
  let muted = false;
  try {
    muted = globalThis.localStorage && localStorage.getItem(MUTE_KEY) === '1';
  } catch (e) {
    muted = false;
  }

  function ac() {
    if (!ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freqStart, freqEnd, dur, type, gainPeak, delay) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.15, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gainPeak, delay, filterFreq) {
    if (muted) return;
    const c = ac();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 800;
    const gain = c.createGain();
    gain.gain.setValueAtTime(gainPeak || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  const SFX = {
    ping() {
      tone(980, 620, 0.28, 'sine', 0.12);
      tone(980, 620, 0.28, 'sine', 0.05, 0.32);
    },
    boom() {
      noise(0.35, 0.3, 0, 900);
      tone(160, 40, 0.3, 'sawtooth', 0.12);
    },
    splash() {
      noise(0.22, 0.14, 0, 1400);
      tone(500, 180, 0.18, 'sine', 0.05);
    },
    sink() {
      noise(0.7, 0.25, 0, 500);
      tone(220, 55, 0.65, 'triangle', 0.14);
    },
    isMuted() {
      return muted;
    },
    setMuted(value) {
      muted = !!value;
      try {
        localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
      } catch (e) {}
    },
    toggleMuted() {
      this.setMuted(!muted);
      return muted;
    },
  };

  globalThis.SFX = SFX;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SFX };
  }
})();
