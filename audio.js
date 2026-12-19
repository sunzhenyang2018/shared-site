// Eight bars in C major. Each row has a bass root, pad voicing and eighth-note melody.
const score = [
  [33, [52, 55, 60, 64], [76, 0, 0, 72, 0, 71, 0, 0]],
  [29, [52, 57, 60, 67], [69, 0, 0, 0, 0, 64, 67, 0]],
  [36, [52, 55, 59, 62], [0, 0, 67, 0, 71, 0, 0, 74]],
  [31, [50, 55, 59, 64], [71, 0, 0, 67, 0, 0, 0, 0]],
  [38, [53, 57, 60, 64], [76, 0, 0, 72, 0, 69, 0, 0]],
  [40, [55, 59, 62, 67], [71, 0, 0, 0, 0, 67, 0, 71]],
  [29, [52, 57, 60, 64], [72, 0, 0, 0, 76, 0, 0, 0]],
  [31, [50, 55, 59, 64], [0, 74, 0, 71, 0, 0, 0, 0]]
];
const whiteKeys = [0, 2, 4, 5, 7, 9, 11];
const eighth = 30 / 78;
const hz = midi => 440 * 2 ** ((midi - 69) / 12);

function gain(ctx, level, output) {
  const node = ctx.createGain();
  node.gain.value = level;
  node.connect(output);
  return node;
}

function envelope(output, time, volume, attack, length) {
  const node = gain(output.context, 0, output);
  node.gain.setValueAtTime(0, time);
  node.gain.linearRampToValueAtTime(volume, time + attack);
  node.gain.exponentialRampToValueAtTime(0.0001, time + length);
  return node;
}

function tone(output, time, frequency, type, length, slideTo) {
  const osc = output.context.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, time);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, time + 0.11);
  osc.connect(output);
  osc.start(time);
  osc.stop(time + length);
}

export class StudioAudio {
  constructor() {
    this.effects = { drive: false, delay: false, chorus: false };
    this.playing = false;
    this.onVisibility = () => {
      if (document.hidden) {
        this.stopLoop();
        this.ctx.suspend().catch(() => {});
      } else if (this.playing) {
        this.setMusic(true);
      }
    };
  }

  ready() {
    if (document.hidden || navigator.userActivation?.hasBeenActive === false) return false;
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      const ctx = this.ctx = new Context();
      document.addEventListener('visibilitychange', this.onVisibility);
      this.master = ctx.createDynamicsCompressor();
      this.master.threshold.value = -12;
      this.master.knee.value = 8;
      this.master.ratio.value = 5;
      this.master.connect(ctx.destination);

      // The instrument rack is independent of the backing track and UI sounds.
      const rack = gain(ctx, 1, this.master);
      this.echo = gain(ctx, 0, rack);
      const delay = ctx.createDelay();
      delay.delayTime.value = eighth;
      rack.connect(delay);
      delay.connect(this.echo);
      this.dry = gain(ctx, 1, rack);
      this.wet = gain(ctx, 0, rack);
      const drive = ctx.createWaveShaper();
      drive.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i - 512) / 48));
      drive.connect(this.wet);
      this.keys = gain(ctx, 1, this.dry);
      this.keys.connect(drive);
      this.updateRack();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    return true;
  }

  setEffect(name, enabled) {
    if (!Object.hasOwn(this.effects, name)) return;
    this.effects[name] = Boolean(enabled);
    if (this.ctx) this.updateRack();
  }

  updateRack() {
    const now = this.ctx.currentTime;
    this.echo.gain.setTargetAtTime(this.effects.delay ? 0.36 : 0, now, 0.015);
    this.dry.gain.setTargetAtTime(this.effects.drive ? 0 : 1, now, 0.015);
    this.wet.gain.setTargetAtTime(this.effects.drive ? 0.2 : 0, now, 0.015);
  }

  note(index, instrument = 'synth', sharp = false) {
    if (!Number.isInteger(index) || index < 0 || index > 13 || !this.ready()) return;
    const bass = instrument === 'bass';
    const pitch = hz((bass ? 36 : 60) + whiteKeys[index % 7] + Number(sharp) + (index >= 7 ? 12 : 0));
    const t = this.ctx.currentTime;
    const length = bass ? 1.35 : 1.9;
    const amp = envelope(this.keys, t, bass ? 0.22 : 0.13, 0.008, length);
    const filter = this.ctx.createBiquadFilter();
    filter.frequency.setValueAtTime(bass ? 1350 : 3450, t);
    filter.frequency.exponentialRampToValueAtTime(pitch * 1.4, t + 0.42);
    filter.connect(amp);
    tone(filter, t, pitch, 'triangle', length);
    tone(filter, t, pitch * 2.003, 'sawtooth', length);
    if (this.effects.chorus) {
      const voices = gain(this.ctx, 0.46, filter);
      tone(voices, t + 0.012, pitch * 1.007, 'triangle', length);
      tone(voices, t + 0.021, pitch * 0.994, 'triangle', length);
    }
  }

  click() {
    if (!this.ready()) return;
    const t = this.ctx.currentTime;
    tone(envelope(this.master, t, 0.03, 0.002, 0.065), t, 880, 'sine', 0.065, 440);
  }

  setMusic(enabled) {
    this.playing = Boolean(enabled);
    if (!enabled) return this.stopLoop();
    if (!this.ready() || this.music) return;
    const ctx = this.ctx;
    this.music = gain(ctx, 0, this.master);
    this.music.gain.setTargetAtTime(0.74, ctx.currentTime, 0.12);
    this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.2), ctx.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    // Schedule against the audio clock so render frames can't move the beat.
    let step = 0;
    let next = ctx.currentTime + 0.03;
    const schedule = () => {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.03;
      while (next < ctx.currentTime + 0.18) {
        this.beat(step, next + (step % 2) * 0.023);
        step = (step + 1) % (score.length * 8);
        next += eighth;
      }
    };
    schedule();
    this.interval = setInterval(schedule, 70);
  }

  beat(step, t) {
    const [root, chord, melody] = score[Math.floor(step / 8)];
    const i = step % 8;
    if (i === 0) {
      const pad = envelope(this.music, t, 0.032, 0.38, 4.6);
      for (const note of chord) {
        tone(pad, t, hz(note), 'triangle', 4.6);
        tone(pad, t, hz(note) * 0.997, 'sine', 4.6);
      }
    }
    if (i === 0 || i === 5) {
      const pitch = hz(root + (i === 5 ? 7 : 0));
      tone(envelope(this.music, t, 0.14, 0.022, 2), t, pitch, 'triangle', 2);
      tone(envelope(this.music, t, 0.16, 0.005, 0.48), t, 145, 'sine', 0.48, 46);
    }
    if (melody[i]) {
      const pitch = hz(melody[i]);
      tone(envelope(this.music, t, 0.055, 0.011, 1.9), t, pitch, 'sine', 1.9);
      tone(envelope(this.music, t, 0.011, 0.006, 0.27), t, pitch * 3.01, 'sine', 0.27);
    }
    if (i % 4 === 2 || i % 2) {
      const snare = i % 4 === 2;
      const brush = this.ctx.createBufferSource();
      brush.buffer = this.noise;
      const filter = this.ctx.createBiquadFilter();
      filter.type = snare ? 'bandpass' : 'highpass';
      filter.frequency.value = snare ? 1850 : 7400;
      brush.connect(filter);
      filter.connect(envelope(this.music, t, snare ? 0.058 : 0.017, 0.004, snare ? 0.2 : 0.09));
      brush.start(t);
    }
  }

  stopLoop() {
    if (!this.music) return;
    clearInterval(this.interval);
    this.music.gain.setTargetAtTime(0, this.ctx.currentTime, 0.038);
    this.music = null;
  }

  destroy() {
    this.setMusic(false);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}
