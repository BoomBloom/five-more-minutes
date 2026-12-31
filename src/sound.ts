import { MAX_SPEED } from "./bike";

// All sounds are made here with simple tones and noise. There are no sound files.

export type Cue = "order" | "collected" | "delivered" | "problem" | "bad" | "tick" | "stars" | "end";
/** Notes as [frequency, start, length] in seconds. */
const CUES: Record<Cue, [number, number, number][]> = {
  order: [[784, 0, 0.12], [1047, 0.13, 0.12], [784, 0.3, 0.12], [1047, 0.43, 0.2]],
  collected: [[659, 0, 0.1], [988, 0.1, 0.18]],
  delivered: [[784, 0, 0.09], [988, 0.09, 0.09], [1319, 0.18, 0.3]],
  problem: [[587, 0, 0.16], [440, 0.18, 0.28]],
  bad: [[330, 0, 0.18], [247, 0.2, 0.34]],
  tick: [[1200, 0, 0.04]],
  stars: [[784, 0, 0.12], [988, 0.14, 0.12], [1175, 0.28, 0.12], [1568, 0.42, 0.4]],
  end: [[523, 0, 0.18], [392, 0.2, 0.34]],
};
const KEY = "five-more-minutes.sound";

export class Sound {
  on = true;
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private engine!: { a: OscillatorNode; b: OscillatorNode; beat: OscillatorNode; tone: BiquadFilterNode; gain: GainNode };
  private tyres!: GainNode;
  private street!: GainNode;
  private bumped = false;

  constructor() { try { this.on = localStorage.getItem(KEY) !== "off"; } catch { /* blocked storage is fine */ } }

  /** Browsers only allow sound after a tap or a key, so everything starts here. */
  wake() {
    if (!this.on) return;
    if (this.ctx) return void this.ctx.resume();
    try { this.build(new AudioContext()); } catch { this.ctx = null; }
  }
  toggle(): boolean {
    this.on = !this.on;
    try { localStorage.setItem(KEY, this.on ? "on" : "off"); } catch { /* not saved, still works */ }
    if (this.on) this.wake();
    if (this.ctx) this.out.gain.setTargetAtTime(this.on ? 0.5 : 0, this.ctx.currentTime, 0.03);
    return this.on;
  }
  /** Nothing should play while the page is hidden. */
  sleep() { void this.ctx?.suspend(); }

  private build(c: AudioContext) {
    this.ctx = c;
    this.out = c.createGain(); this.out.gain.value = 0.5;
    const safe = c.createDynamicsCompressor();
    this.out.connect(safe).connect(c.destination);

    const noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const hiss = (type: BiquadFilterType, frequency: number, q: number) => {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = frequency; f.Q.value = q; g.gain.value = 0;
      s.connect(f).connect(g).connect(this.out); s.start();
      return g;
    };
    this.street = hiss("lowpass", 320, 0.4);
    this.tyres = hiss("bandpass", 1500, 1.6);

    // Two tones, not too deep for small speakers, that beat quickly, like a small one-cylinder engine.
    const a = c.createOscillator(), b = c.createOscillator(), beat = c.createOscillator(), depth = c.createGain(), chop = c.createGain(), tone = c.createBiquadFilter(), gain = c.createGain();
    a.type = "sawtooth"; b.type = "square"; beat.type = "sine"; tone.type = "lowpass"; tone.Q.value = 0.8;
    chop.gain.value = 0.6; depth.gain.value = 0.4; gain.gain.value = 0;
    beat.connect(depth).connect(chop.gain);
    a.connect(chop); b.connect(chop); chop.connect(tone).connect(gain).connect(this.out);
    for (const o of [a, b, beat]) o.start();
    this.engine = { a, b, beat, tone, gain };
  }

  /** Call this for every picture. Without a ride, the engine is quiet. */
  ride(r: { speed: number; steer: number; brake: boolean; touching: boolean } | null) {
    const c = this.ctx;
    if (!c || !this.on) return;
    const set = (p: AudioParam, v: number, slow = 0.08) => p.setTargetAtTime(v, c.currentTime, slow), e = this.engine;
    set(this.street.gain, r ? 0.09 : 0, 0.3);
    if (!r) { set(e.gain.gain, 0, 0.12); set(this.tyres.gain, 0, 0.05); this.bumped = false; return; }
    const k = Math.min(1, r.speed / MAX_SPEED), hz = 88 + 92 * k;
    set(e.a.frequency, hz); set(e.b.frequency, hz * 0.5); set(e.beat.frequency, 11 + 17 * k);
    set(e.tone.frequency, 620 + 900 * k); set(e.gain.gain, 0.07 + 0.05 * k);
    set(this.tyres.gain, k > 0.25 ? (r.brake ? 0.09 * k : 0) + Math.max(0, Math.abs(r.steer) - 0.75) * 0.12 * k : 0, 0.05);
    if (r.touching && !this.bumped && k > 0.3) this.note(82, 0, 0.14, "sine", 0.4);
    this.bumped = r.touching;
  }

  play(cue: Cue) {
    if (!this.ctx || !this.on) return;
    for (const [hz, at, length] of CUES[cue]) this.note(hz, at, length, "triangle", cue === "tick" ? 0.1 : 0.22);
  }
  private note(hz: number, at: number, length: number, type: OscillatorType, loud: number) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
    o.type = type; o.frequency.value = hz;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + length + 0.12);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + length + 0.15);
  }
}
