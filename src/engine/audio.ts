import { AmbientSoundscapeParams } from '../game/soundscape';

/**
 * Procedural Web Audio synthesizer for Bob's Galaxy Adventure.
 * Zero external audio assets — all SFX and planetary soundscapes synthesized via Web Audio API.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private unlocked = false;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous planetary ambient soundscape graph
  private ambientInit = false;
  private ambientDroneOsc: OscillatorNode | null = null;
  private ambientSubOsc: OscillatorNode | null = null;
  private ambientLfo: OscillatorNode | null = null;
  private ambientLfoGain: GainNode | null = null;
  private ambientDroneGain: GainNode | null = null;
  private ambientNoiseFilter: BiquadFilterNode | null = null;
  private ambientNoiseGain: GainNode | null = null;
  private ambientMasterGain: GainNode | null = null;
  private lastAmbienceParams: AmbientSoundscapeParams | null = null;
  private lastAmbienceActive = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || !this.unlocked) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sampleRate, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  private ensureAmbienceGraph(ctx: AudioContext) {
    if (this.ambientInit || !this.noiseBuffer) return;
    this.ambientInit = true;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.connect(ctx.destination);

    const droneOsc = ctx.createOscillator();
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(90, ctx.currentTime);

    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(45, ctx.currentTime);

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(320, ctx.currentTime);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.03, ctx.currentTime);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.2, ctx.currentTime);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(8, ctx.currentTime);
    lfo.connect(lfoGain).connect(droneOsc.frequency);

    droneOsc.connect(droneFilter);
    subOsc.connect(droneFilter);
    droneFilter.connect(droneGain).connect(master);

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.noiseBuffer;
    noiseSrc.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(350, ctx.currentTime);
    noiseFilter.Q.setValueAtTime(0.8, ctx.currentTime);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.015, ctx.currentTime);
    noiseSrc.connect(noiseFilter).connect(noiseGain).connect(master);

    droneOsc.start();
    subOsc.start();
    lfo.start();
    noiseSrc.start();

    this.ambientDroneOsc = droneOsc;
    this.ambientSubOsc = subOsc;
    this.ambientLfo = lfo;
    this.ambientLfoGain = lfoGain;
    this.ambientDroneGain = droneGain;
    this.ambientNoiseFilter = noiseFilter;
    this.ambientNoiseGain = noiseGain;
    this.ambientMasterGain = master;
  }

  public updateAmbience(params: AmbientSoundscapeParams, active: boolean) {
    this.lastAmbienceParams = params;
    this.lastAmbienceActive = active;

    if (this.muted || !active) {
      if (this.ctx && this.ambientMasterGain) {
        this.ambientMasterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
      }
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureAmbienceGraph(ctx);
    if (
      !this.ambientDroneOsc ||
      !this.ambientSubOsc ||
      !this.ambientLfo ||
      !this.ambientDroneGain ||
      !this.ambientNoiseFilter ||
      !this.ambientNoiseGain ||
      !this.ambientMasterGain
    ) {
      return;
    }

    const now = ctx.currentTime;
    this.ambientDroneOsc.type = params.waveform;
    this.ambientDroneOsc.frequency.setTargetAtTime(params.droneFreqHz, now, 0.45);
    this.ambientSubOsc.frequency.setTargetAtTime(params.subFreqHz, now, 0.45);
    this.ambientLfo.frequency.setTargetAtTime(params.lfoRateHz, now, 0.45);
    this.ambientDroneGain.gain.setTargetAtTime(params.droneGain, now, 0.45);
    this.ambientNoiseFilter.frequency.setTargetAtTime(params.filterCutoffHz, now, 0.45);
    this.ambientNoiseGain.gain.setTargetAtTime(params.noiseGain, now, 0.45);
    this.ambientMasterGain.gain.setTargetAtTime(1.0, now, 0.35);
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted && this.ctx && this.ambientMasterGain) {
      this.ambientMasterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    } else if (!muted && this.lastAmbienceParams && this.lastAmbienceActive) {
      this.updateAmbience(this.lastAmbienceParams, true);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock() {
    this.unlocked = true;
    this.ensureContext();
    if (this.lastAmbienceParams && this.lastAmbienceActive) {
      this.updateAmbience(this.lastAmbienceParams, true);
    }
  }

  public playBuildStructure() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [330, 440, 660];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playUiClick(pitch = 560) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.35, now + 0.06);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playPulseScan() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(280, now);
    osc1.frequency.exponentialRampToValueAtTime(840, now + 0.35);
    osc1.frequency.exponentialRampToValueAtTime(420, now + 0.85);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(560, now);
    osc2.frequency.exponentialRampToValueAtTime(1120, now + 0.4);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.92);
    osc2.stop(now + 0.92);
  }

  public playDiscoveryChime(count = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const base = 440 + Math.min(count, 6) * 35;
    const notes = [base, base * 1.25, base * 1.5];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  public playMiningTick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = 0.92 + Math.random() * 0.16;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(130 * jitter, now + 0.06);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playCrystalHarvest() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [660, 880, 1320];
    freqs.forEach((f, i) => {
      const t = now + i * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * (0.96 + Math.random() * 0.08), t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playWarpJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.65);
    osc.frequency.exponentialRampToValueAtTime(140, now + 1.25);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.6);
    filter.frequency.exponentialRampToValueAtTime(400, now + 1.25);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.32);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(400, now);
      nFilter.frequency.exponentialRampToValueAtTime(2000, now + 0.7);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.01, now);
      nGain.gain.linearRampToValueAtTime(0.1, now + 0.3);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      noise.connect(nFilter).connect(nGain).connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 1.22);
    }
  }

  public playDamageHit() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playCrashImpact(severity: 'scrape' | 'hard' | 'severe' = 'hard') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = severity === 'severe' ? 0.45 : severity === 'hard' ? 0.3 : 0.18;

    // Low chassis thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(severity === 'severe' ? 115 : 140, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + dur);
    gain.gain.setValueAtTime(severity === 'severe' ? 0.22 : 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    // Metallic scrape / explosion noise burst
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(severity === 'severe' ? 950 : 720, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + dur);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(severity === 'severe' ? 0.18 : 0.11, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter).connect(nGain).connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.02);
    }
  }

  public playRepairChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [392, 523.25, 659.25, 783.99];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playBoostBurst() {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(220, now + 0.25);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.26);
  }
}

export const soundEngine = new SoundEngine();
