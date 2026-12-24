import { GameSettings } from './types';

export class LunarAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;

  // Vacuum / cleaner continuous loop (airflow noise + electric turbine)
  private vacuumNode: AudioBufferSourceNode | null = null;
  private vacuumFilter: BiquadFilterNode | null = null;
  private vacuumGain: GainNode | null = null;
  private vacuumMotorOsc: OscillatorNode | null = null;
  private vacuumMotorGain: GainNode | null = null;

  // Rover / vehicle electric drivetrain loop
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // NASA Lunar Base proximity reactor hum
  private baseHumOsc: OscillatorNode | null = null;
  private baseHumGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private lastStepTime = 0;
  private stepParity = 0;
  private lastScrubTime = 0;
  private started = false;

  private settings: GameSettings = {
    masterVolume: 0.7,
    musicVolume: 0.45,
    sfxVolume: 0.85,
    muted: false,
    cameraSensitivity: 1,
    graphicsQuality: 'high',
    controlMode: 'auto',
    keyForward: 'KeyW',
    keyBackward: 'KeyS',
    keyLeft: 'KeyA',
    keyRight: 'KeyD',
    keyInteract: 'KeyE',
    keySprint: 'ShiftLeft',
    keyClean: 'Space',
  };

  public initOnGesture() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Pre-generate 2s pink-weighted regolith noise buffer
    const len = this.ctx.sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.15;
    }

    this.setupAmbientDrone();
    this.setupContinuousLoops();
    this.applySettings(this.settings);
    this.started = true;
  }

  private setupAmbientDrone() {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;

    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.18;

    this.ambientOsc1 = this.ctx.createOscillator();
    this.ambientOsc1.type = 'sine';
    this.ambientOsc1.frequency.value = 55; // A1

    this.ambientOsc2 = this.ctx.createOscillator();
    this.ambientOsc2.type = 'triangle';
    this.ambientOsc2.frequency.value = 82.41; // E2

    this.ambientOsc1.connect(filter);
    this.ambientOsc2.connect(filter);
    filter.connect(droneGain);
    droneGain.connect(this.musicGain);

    this.ambientOsc1.start();
    this.ambientOsc2.start();
  }

  private setupContinuousLoops() {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;

    // 1. Vacuum / cleaner continuous airflow + motor turbine hum
    this.vacuumNode = this.ctx.createBufferSource();
    this.vacuumNode.buffer = this.noiseBuffer;
    this.vacuumNode.loop = true;

    this.vacuumFilter = this.ctx.createBiquadFilter();
    this.vacuumFilter.type = 'bandpass';
    this.vacuumFilter.frequency.value = 460;
    this.vacuumFilter.Q.value = 1.8;

    this.vacuumGain = this.ctx.createGain();
    this.vacuumGain.gain.value = 0;

    this.vacuumNode.connect(this.vacuumFilter);
    this.vacuumFilter.connect(this.vacuumGain);
    this.vacuumGain.connect(this.sfxGain);
    this.vacuumNode.start();

    this.vacuumMotorOsc = this.ctx.createOscillator();
    this.vacuumMotorOsc.type = 'triangle';
    this.vacuumMotorOsc.frequency.value = 165;

    const motorFilter = this.ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.value = 420;

    this.vacuumMotorGain = this.ctx.createGain();
    this.vacuumMotorGain.gain.value = 0;

    this.vacuumMotorOsc.connect(motorFilter);
    motorFilter.connect(this.vacuumMotorGain);
    this.vacuumMotorGain.connect(this.sfxGain);
    this.vacuumMotorOsc.start();

    // 2. Rover / vehicle dual-oscillator electric drivetrain & chassis rumble
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 46;

    this.engineSubOsc = this.ctx.createOscillator();
    this.engineSubOsc.type = 'triangle';
    this.engineSubOsc.frequency.value = 92;

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 180;
    this.engineFilter.Q.value = 1.2;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc.connect(this.engineFilter);
    this.engineSubOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.sfxGain);
    this.engineOsc.start();
    this.engineSubOsc.start();

    // 3. NASA Lunar Base station hum
    this.baseHumOsc = this.ctx.createOscillator();
    this.baseHumOsc.type = 'sine';
    this.baseHumOsc.frequency.value = 110;

    const baseFilter = this.ctx.createBiquadFilter();
    baseFilter.type = 'lowpass';
    baseFilter.frequency.value = 160;

    this.baseHumGain = this.ctx.createGain();
    this.baseHumGain.gain.value = 0;

    this.baseHumOsc.connect(baseFilter);
    baseFilter.connect(this.baseHumGain);
    this.baseHumGain.connect(this.sfxGain);
    this.baseHumOsc.start();
  }

  public applySettings(settings: GameSettings) {
    this.settings = settings;
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const master = settings.muted ? 0 : settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, now, 0.05);
  }

  /**
   * Dual-layered astronaut footstep: low boot sole thump + gritty regolith dust crunch.
   */
  public playFootstep(sprinting: boolean) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = performance.now();
    const interval = sprinting ? 270 : 430;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;
    this.stepParity = 1 - this.stepParity;

    const t = this.ctx.currentTime;

    // Layer 1: Boot sole thud
    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    const basePitch = this.stepParity === 0 ? 112 : 102;
    thump.frequency.setValueAtTime(basePitch + (sprinting ? 14 : 0), t);
    thump.frequency.exponentialRampToValueAtTime(38, t + 0.085);

    const thumpGain = this.ctx.createGain();
    thumpGain.gain.setValueAtTime(sprinting ? 0.17 : 0.12, t);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    thump.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    thump.start(t);
    thump.stop(t + 0.095);

    // Layer 2: Regolith dust grit crunch
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = (this.stepParity === 0 ? 780 : 900) + Math.random() * 180;
    filter.Q.value = 1.1;

    const gritGain = this.ctx.createGain();
    gritGain.gain.setValueAtTime(sprinting ? 0.15 : 0.11, t);
    gritGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    src.connect(filter);
    filter.connect(gritGain);
    gritGain.connect(this.sfxGain);
    src.start(t, Math.random() * 0.9, 0.13);
  }

  public playJump() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(360, t + 0.16);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  public playLand(heavyTumble: boolean) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;

    const thump = this.ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(heavyTumble ? 140 : 95, t);
    thump.frequency.exponentialRampToValueAtTime(30, t + 0.18);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(heavyTumble ? 0.24 : 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

    thump.connect(g);
    g.connect(this.sfxGain);
    thump.start(t);
    thump.stop(t + 0.21);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 650;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(heavyTumble ? 0.18 : 0.1, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(this.sfxGain);
    src.start(t, Math.random() * 0.7, 0.24);
  }

  public updateCleaningSound(active: boolean, animStyle: string) {
    if (
      !this.ctx ||
      !this.vacuumGain ||
      !this.vacuumFilter ||
      !this.vacuumMotorOsc ||
      !this.vacuumMotorGain
    ) {
      return;
    }
    const t = this.ctx.currentTime;

    if (!active) {
      this.vacuumGain.gain.setTargetAtTime(0, t, 0.06);
      this.vacuumMotorGain.gain.setTargetAtTime(0, t, 0.06);
      return;
    }

    if (animStyle === 'scrub' || animStyle === 'sweep') {
      // Rhythmic brush scrape
      this.vacuumGain.gain.setTargetAtTime(0, t, 0.05);
      this.vacuumMotorGain.gain.setTargetAtTime(0, t, 0.05);
      const now = performance.now();
      if (now - this.lastScrubTime > 165) {
        this.lastScrubTime = now;
        this.playBrushStroke(animStyle === 'sweep' ? 540 : 900);
      }
    } else {
      // Layered vacuum airflow noise + electric turbine motor hum
      const airFreq =
        animStyle === 'spin'
          ? 360
          : animStyle === 'suction'
            ? 560
            : animStyle === 'plasma'
              ? 780
              : 310;
      const motorPitch =
        animStyle === 'spin'
          ? 135
          : animStyle === 'suction'
            ? 195
            : animStyle === 'plasma'
              ? 265
              : 155;

      this.vacuumFilter.frequency.setTargetAtTime(airFreq, t, 0.08);
      this.vacuumGain.gain.setTargetAtTime(0.17, t, 0.06);
      this.vacuumMotorOsc.frequency.setTargetAtTime(motorPitch, t, 0.08);
      this.vacuumMotorGain.gain.setTargetAtTime(0.055, t, 0.06);
    }
  }

  private playBrushStroke(freq: number) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = freq;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random() * 1.1, 0.12);
  }

  public updateVehicleMotor(inVehicle: boolean, speedRatio: number) {
    if (
      !this.ctx ||
      !this.engineGain ||
      !this.engineOsc ||
      !this.engineSubOsc ||
      !this.engineFilter
    ) {
      return;
    }
    const t = this.ctx.currentTime;
    if (!inVehicle) {
      this.engineGain.gain.setTargetAtTime(0, t, 0.08);
      return;
    }
    const ratio = Math.min(1.25, Math.abs(speedRatio));
    const rumbleFreq = 38 + ratio * 70;
    const whineFreq = 76 + ratio * 185;
    const cutoff = 150 + ratio * 380;
    const vol = 0.045 + ratio * 0.095;

    this.engineOsc.frequency.setTargetAtTime(rumbleFreq, t, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(whineFreq, t, 0.06);
    this.engineFilter.frequency.setTargetAtTime(cutoff, t, 0.07);
    this.engineGain.gain.setTargetAtTime(vol, t, 0.06);
  }

  public updateBaseProximity(distFromBase: number) {
    if (!this.ctx || !this.baseHumGain) return;
    const t = this.ctx.currentTime;
    const proximity = Math.max(0, 1 - distFromBase / 32);
    this.baseHumGain.gain.setTargetAtTime(proximity * 0.028, t, 0.15);
  }

  /**
   * Bright coin/bell harmonic chime arpeggio for selling dust, debris & level-ups.
   */
  public playCashChime() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];

    notes.forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const start = t + i * 0.055;

      // Warm bell fundamental
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;

      // Shimmering harmonic overtone
      const over = this.ctx.createOscillator();
      over.type = 'sine';
      over.frequency.value = freq * 2;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.14, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

      const overG = this.ctx.createGain();
      overG.gain.setValueAtTime(0.001, start);
      overG.gain.linearRampToValueAtTime(0.05, start + 0.01);
      overG.gain.exponentialRampToValueAtTime(0.001, start + 0.18);

      osc.connect(g);
      over.connect(overG);
      g.connect(this.sfxGain);
      overG.connect(this.sfxGain);

      osc.start(start);
      osc.stop(start + 0.3);
      over.start(start);
      over.stop(start + 0.2);
    });
  }

  public playRepairWeld() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.3);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.34);
  }

  public dispose() {
    try {
      this.ambientOsc1?.stop();
      this.ambientOsc2?.stop();
      this.vacuumNode?.stop();
      this.vacuumMotorOsc?.stop();
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      this.baseHumOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup issues
    }
  }
}
