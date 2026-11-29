// Ember Clash — synthesised sound.
// Every sound is built with WebAudio oscillators and filtered noise, so the
// game ships no audio files and makes no network request. M toggles mute.

export function createSoundBank() {
  let ctx = null;
  let muted = false;
  const bank = {
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    ensure() {
      if (!ctx) {
        try {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch {
          ctx = null;
        }
      }
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return ctx;
    },
    play(name) {
      if (muted) return;
      const ac = this.ensure();
      if (!ac) return;
      const now = ac.currentTime;
      if (name === 'hit' || name === 'heavy') this.thud(ac, now, name === 'heavy');
      else if (name === 'block') this.clink(ac, now);
      else if (name === 'fireball') this.whoosh(ac, now);
      else if (name === 'jump') this.blip(ac, now, 320, 520, 0.09);
      else if (name === 'sweep') this.noise(ac, now, 0.14, 0.16, 1600);
      else if (name === 'bell') this.bell(ac, now);
      else if (name === 'ko') this.koBoom(ac, now);
      else if (name === 'select') this.blip(ac, now, 520, 760, 0.07);
    },
    thud(ac, now, heavy) {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(heavy ? 150 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + (heavy ? 0.22 : 0.12));
      gain.gain.setValueAtTime(heavy ? 0.5 : 0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.13));
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.26);
      this.noise(ac, now, heavy ? 0.16 : 0.09, heavy ? 0.35 : 0.2, 900);
    },
    clink(ac, now) {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1250, now);
      osc.frequency.exponentialRampToValueAtTime(700, now + 0.08);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    },
    whoosh(ac, now) {
      this.noise(ac, now, 0.35, 0.22, 2400);
      this.blip(ac, now, 180, 640, 0.28);
    },
    blip(ac, now, from, to, dur) {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(to, now + dur);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    bell(ac, now) {
      for (const [freq, vol, dur] of [[880, 0.22, 0.7], [1320, 0.12, 0.5], [660, 0.1, 0.8]]) {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain).connect(ac.destination);
        osc.start(now);
        osc.stop(now + dur);
      }
    },
    koBoom(ac, now) {
      this.thud(ac, now, true);
      this.bell(ac, now + 0.05);
      this.noise(ac, now, 0.5, 0.3, 500);
    },
    noise(ac, now, dur, vol, cutoff) {
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start(now);
    },
  };
  return bank;
}
