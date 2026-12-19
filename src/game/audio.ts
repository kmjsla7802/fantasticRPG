/**
 * Pure Web Audio API procedural sound synthesizer for 환장 온라인.
 * Unlocks cleanly on first user interaction and respects mute preference.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopBgm();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    endFreq?: number,
    delay = 0
  ) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, volume = 0.06, cutoff = 900) {
    if (this.muted || !this.ctx) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  slash() {
    this.noiseBurst(0.09, 0.06, 1800);
    this.tone(360, 0.09, 'sawtooth', 0.05, 130);
  }

  fire() {
    this.noiseBurst(0.14, 0.05, 700);
    this.tone(240, 0.16, 'triangle', 0.07, 90);
    this.tone(480, 0.11, 'sine', 0.04, 210);
  }

  arrow() {
    this.tone(680, 0.07, 'triangle', 0.055, 290);
  }

  shield() {
    this.tone(320, 0.18, 'sine', 0.07, 540);
    this.tone(480, 0.22, 'triangle', 0.045, 720, 0.04);
  }

  fusion() {
    this.noiseBurst(0.16, 0.08, 1200);
    this.tone(280, 0.16, 'sawtooth', 0.06, 560);
    this.tone(520, 0.2, 'triangle', 0.07, 880, 0.05);
    this.tone(784, 0.25, 'sine', 0.06, 1046, 0.1);
  }

  dash() {
    this.noiseBurst(0.08, 0.045, 1400);
    this.tone(220, 0.08, 'sine', 0.04, 420);
  }

  hit(heavy = false) {
    if (heavy) {
      this.noiseBurst(0.11, 0.08, 600);
      this.tone(150, 0.12, 'square', 0.06, 60);
    } else {
      this.tone(210, 0.065, 'square', 0.035, 95);
    }
  }

  playerHurt() {
    this.noiseBurst(0.12, 0.09, 500);
    this.tone(180, 0.16, 'sawtooth', 0.08, 75);
  }

  pickup(isScroll = false) {
    if (isScroll) {
      this.tone(523, 0.1, 'triangle', 0.07, undefined, 0);
      this.tone(659, 0.12, 'triangle', 0.07, undefined, 0.07);
      this.tone(784, 0.18, 'sine', 0.08, undefined, 0.14);
      this.tone(1046, 0.26, 'sine', 0.08, undefined, 0.21);
    } else {
      this.tone(660, 0.06, 'sine', 0.045, 990);
    }
  }

  levelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, 0.16, 'triangle', 0.075, undefined, idx * 0.07);
    });
  }

  npcTalk() {
    this.tone(420 + Math.random() * 90, 0.06, 'triangle', 0.045, 500);
  }

  bossRoar() {
    this.noiseBurst(0.32, 0.1, 420);
    this.tone(125, 0.36, 'sawtooth', 0.08, 52);
    this.tone(180, 0.3, 'square', 0.04, 65, 0.06);
  }

  victory() {
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
    chord.forEach((n, idx) => {
      this.tone(n, 0.28, 'triangle', 0.08, undefined, idx * 0.09);
    });
  }

  gameOver() {
    const notes = [330, 293.66, 261.63, 196];
    notes.forEach((n, idx) => {
      this.tone(n, 0.25, 'sawtooth', 0.05, n * 0.92, idx * 0.14);
    });
  }

  startBgm() {
    if (this.muted || this.bgmTimer !== null || typeof window === 'undefined') return;
    // Gentle cozy medieval tavern pluck loop (low volume)
    const melody = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 392.0, 440.0];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const note = melody[this.bgmStep % melody.length];
      this.tone(note, 0.22, 'triangle', 0.016, note * 0.99);
      if (this.bgmStep % 4 === 0) {
        this.tone(note / 2, 0.35, 'sine', 0.018);
      }
      this.bgmStep += 1;
    }, 460);
  }

  stopBgm() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
