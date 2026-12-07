// Sound effects, synthesised with WebAudio: no audio files to load, so the
// game stays fully offline. Created lazily on the first user gesture.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone(freq, duration, type, gainValue, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration);
  }

  kick() {
    this._tone(140, 0.12, 'sine', 0.25, 60);
  }

  pass() {
    this._tone(320, 0.08, 'triangle', 0.15, 420);
  }

  whistle(long) {
    this._tone(2300, long ? 0.9 : 0.25, 'square', 0.08);
    if (long) this._tone(2300, 0.5, 'square', 0.08);
  }

  goalCheer() {
    // Rising arpeggio under the crowd: a whistle, then three bright notes.
    this.whistle(false);
    this._tone(523, 0.18, 'triangle', 0.18);
    setTimeout(() => this._tone(659, 0.18, 'triangle', 0.18), 140);
    setTimeout(() => this._tone(784, 0.35, 'triangle', 0.2), 280);
  }
}
