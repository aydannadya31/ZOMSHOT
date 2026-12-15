import {
  getHordeAlarmProfile,
  getWeaponAcousticProfile,
  getZombieVocalProfile,
} from './soundProfiles';
import type { HunterId, ZombieArchetype, ZombieGender } from './types';

/**
 * Realistic zero-dependency Web Audio API acoustic & vocal-tract synthesizer for Zomshot.
 * Features formant-filtered guttural zombie vocalizations, layered firearms with urban echoes,
 * asphalt footsteps, V6 vehicle engine rumble, explosions, and stereo spatial panning.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;
  private throatCurve: Float32Array<ArrayBuffer> | null = null;
  private driveCurve: Float32Array<ArrayBuffer> | null = null;

  // Continuous low-volume vehicle engine hum nodes
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Subtle urban night wind ambience
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;

  // Atmospheric procedural dark-survival background music
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private adaptiveIntensity = 0;
  private adaptiveBossPhase2 = false;
  private adaptiveBlackout = false;

  // High-tempo tense Zombie Horde quarantine alarm loop
  private hordeAlarmActive = false;
  private hordeAlarmPhase: 'warning' | 'active' = 'warning';
  private hordeAlarmDanger = 0.5;
  private hordeAlarmWave = 1;
  private hordeAlarmStep = 0;
  private hordeAlarmTimer: number | null = null;

  private muted = false;
  private musicEnabled = true;
  private sfxEnabled = true;
  private lastGrowlTime = 0;
  private lastShotTime = 0;
  private lastHitTime = 0;
  private lastKillTime = 0;
  private lastTelegraphTime = 0;
  private lastCoinTime = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public isSfxEnabled(): boolean {
    return this.sfxEnabled;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.92, this.ctx.currentTime, 0.03);
    }
    this.updateMusicGain();
    if (m) {
      this.updateVehicleEngine(false, 0, 1);
      this.stopHordeAlarmTimer();
    } else if (this.hordeAlarmActive) {
      this.scheduleNextHordeAlarmBeat(true);
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    this.updateMusicGain();
    if (enabled && !this.muted && this.ctx && this.ctx.state === 'running') {
      this.ensureMusicLoop();
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (!enabled) {
      this.updateVehicleEngine(false, 0, 1);
      this.stopHordeAlarmTimer();
      if (this.windGain && this.ctx) {
        this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
      }
    } else if (this.hordeAlarmActive && !this.muted) {
      this.scheduleNextHordeAlarmBeat(true);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private updateMusicGain(): void {
    if (!this.musicGain || !this.ctx) return;
    const target = !this.muted && this.musicEnabled ? 0.16 : 0;
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  private ensureMusicLoop(): void {
    if (typeof window === 'undefined' || !this.ctx || !this.musicGain) return;
    if (this.musicTimer !== null) return;

    // Dark-survival D-minor cinematic chord cycle (Dm -> Bb -> Gm -> A7sus4)
    const chords: number[][] = [
      [146.83, 220.0, 293.66, 349.23],
      [116.54, 174.61, 233.08, 293.66],
      [98.0, 146.83, 196.0, 233.08],
      [110.0, 164.81, 220.0, 293.66],
    ];
    const bassNotes = [73.42, 58.27, 49.0, 55.0];

    const playMusicBar = () => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (this.muted || !this.musicEnabled) return;

      const now = this.ctx.currentTime;
      const barIdx = this.musicStep % chords.length;
      this.musicStep++;

      // Warm low-pass filtered pad chord modulated by adaptive tension
      const tension = Math.max(0, Math.min(1, this.adaptiveIntensity));
      const chord = chords[barIdx];
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      const baseCut = this.adaptiveBlackout ? 360 : 520 + tension * 620 + (this.adaptiveBossPhase2 ? 320 : 0);
      lp.frequency.setValueAtTime(baseCut, now);
      lp.frequency.linearRampToValueAtTime(baseCut + 280 + tension * 340, now + 1.5);
      lp.frequency.linearRampToValueAtTime(Math.max(280, baseCut - 100), now + 3.4);
      lp.connect(this.musicGain);

      chord.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        osc.type = this.adaptiveBossPhase2 && idx === 0 ? 'sawtooth' : idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(0.0001, now);
        const peak = (idx === 0 ? 0.22 : 0.12) * (1 + tension * 0.35);
        g.gain.linearRampToValueAtTime(peak, now + 0.5);
        g.gain.setTargetAtTime(0.0008, now + 2.4, 0.55);
        osc.connect(g);
        g.connect(lp);
        osc.start(now);
        osc.stop(now + 3.7);
      });

      // Adaptive pulse bass: 2 beats in calm patrol, 4-8 tense pulses in high danger / Boss Phase 2
      const bassHz = bassNotes[barIdx];
      const pulseOffsets = this.adaptiveBossPhase2
        ? [0, 0.45, 0.9, 1.35, 1.8, 2.25, 2.7, 3.15]
        : tension > 0.55
          ? [0, 0.9, 1.8, 2.7]
          : [0, 1.8];
      pulseOffsets.forEach((offset, pIdx) => {
        const sub = this.ctx!.createOscillator();
        sub.type = this.adaptiveBossPhase2 && pIdx % 2 === 1 ? 'triangle' : 'sine';
        sub.frequency.setValueAtTime(pIdx % 2 === 1 && this.adaptiveBossPhase2 ? bassHz * 1.5 : bassHz, now + offset);
        const sg = this.ctx!.createGain();
        sg.gain.setValueAtTime(0.0001, now + offset);
        const pulseAmp = 0.28 + tension * 0.16;
        sg.gain.linearRampToValueAtTime(pulseAmp, now + offset + 0.05);
        sg.gain.exponentialRampToValueAtTime(0.001, now + offset + (this.adaptiveBossPhase2 ? 0.38 : 1.15));
        sub.connect(sg);
        sg.connect(this.musicGain!);
        sub.start(now + offset);
        sub.stop(now + offset + (this.adaptiveBossPhase2 ? 0.42 : 1.25));
      });
    };

    playMusicBar();
    this.musicTimer = window.setInterval(playMusicBar, 3600);
  }

  public setAdaptiveIntensity(intensity01: number, isBossPhase2: boolean, isBlackout: boolean): void {
    this.adaptiveIntensity = Math.max(0, Math.min(1, intensity01));
    this.adaptiveBossPhase2 = isBossPhase2;
    this.adaptiveBlackout = isBlackout;
    if (this.musicGain && this.ctx && !this.muted && this.musicEnabled) {
      const target = 0.15 + this.adaptiveIntensity * 0.09 + (isBossPhase2 ? 0.05 : 0);
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.35);
    }
  }

  public dispose(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.setHordeAlarmActive(false);
    this.updateVehicleEngine(false, 0, 1);
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(14, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.92, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(!this.muted && this.musicEnabled ? 0.16 : 0, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      this.whiteNoiseBuffer = this.createWhiteNoiseBuffer(this.ctx, 1.2);
      this.pinkNoiseBuffer = this.createPinkNoiseBuffer(this.ctx, 1.8);
      this.brownNoiseBuffer = this.createBrownNoiseBuffer(this.ctx, 2.4);
      this.throatCurve = this.createSaturationCurve(2.4);
      this.driveCurve = this.createSaturationCurve(4.2);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (this.musicEnabled && !this.muted) {
            this.ensureMusicLoop();
          }
        })
        .catch(() => {});
    } else if (this.musicEnabled && !this.muted) {
      this.ensureMusicLoop();
    }
  }

  private getOutputNode(): AudioNode | null {
    return this.compressor ?? this.masterGain ?? (this.ctx ? this.ctx.destination : null);
  }

  private createPanNode(ctx: AudioContext, pan: number): AudioNode {
    const out = this.getOutputNode()!;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), ctx.currentTime);
      panner.connect(out);
      return panner;
    }
    return out;
  }

  private createSaturationCurve(amount: number): Float32Array<ArrayBuffer> {
    const samples = 512;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * amount);
    }
    return curve;
  }

  private createWhiteNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  private createBrownNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = Math.max(-1, Math.min(1, last * 3.4));
    }
    return buffer;
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.sfxEnabled) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  /**
   * Subtle post-apocalyptic urban wind bed while exploring the city.
   */
  public setAmbienceActive(active: boolean): void {
    if (!active || this.muted || !this.sfxEnabled) {
      if (this.windGain && this.ctx) {
        this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      }
      return;
    }
    const ctx = this.ready();
    if (!ctx || !this.brownNoiseBuffer) return;

    if (!this.windSource) {
      const src = ctx.createBufferSource();
      src.buffer = this.brownNoiseBuffer;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(195, ctx.currentTime);
      filter.Q.setValueAtTime(1.4, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode()!);
      src.start();

      this.windSource = src;
      this.windGain = gain;
    }

    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(0.028, ctx.currentTime, 0.5);
    }
  }

  /**
   * Multi-layered realistic firearm synthesis with distinct shotgun boom + pump rack
   * vs crisp marksman rifle crack + brass casing ping, plus urban concrete street echo.
   */
  public playShot(weaponLevel: number, hunterId: HunterId = 'male'): void {
    const ctx = this.ready();
    if (!ctx || !this.whiteNoiseBuffer || !this.pinkNoiseBuffer) return;

    const now = ctx.currentTime;
    if (now - this.lastShotTime < 0.045) return;
    this.lastShotTime = now;
    const prof = getWeaponAcousticProfile(hunterId, weaponLevel);
    const pitchVar = 0.94 + Math.random() * 0.12;
    const out = this.getOutputNode()!;

    // 1. Supersonic muzzle crack (sharp initial transient)
    const crack = ctx.createBufferSource();
    crack.buffer = this.whiteNoiseBuffer;
    const crackFilter = ctx.createBiquadFilter();
    crackFilter.type = 'highpass';
    crackFilter.frequency.setValueAtTime(prof.crackFreqHz * pitchVar, now);
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.28, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(out);
    crack.start(now, Math.random() * 0.3, 0.03);

    // 2. Main powder explosion body (waveshaped pink noise with downward spectral sweep)
    const blast = ctx.createBufferSource();
    blast.buffer = this.pinkNoiseBuffer;
    const blastFilter = ctx.createBiquadFilter();
    blastFilter.type = 'lowpass';
    blastFilter.frequency.setValueAtTime(prof.blastStartHz * pitchVar, now);
    blastFilter.frequency.exponentialRampToValueAtTime(prof.blastEndHz, now + prof.blastDurationSec);
    blastFilter.Q.setValueAtTime(0.85, now);

    const shaper = ctx.createWaveShaper();
    if (this.driveCurve) shaper.curve = this.driveCurve;

    const blastGain = ctx.createGain();
    blastGain.gain.setValueAtTime(0.36, now);
    blastGain.gain.exponentialRampToValueAtTime(0.001, now + prof.blastDurationSec);

    blast.connect(blastFilter);
    blastFilter.connect(shaper);
    shaper.connect(blastGain);
    blastGain.connect(out);
    blast.start(now, Math.random() * 0.5, prof.blastDurationSec + 0.02);

    // 3. Chest-punch sub-bass barrel thump
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(prof.subStartHz * pitchVar, now);
    sub.frequency.exponentialRampToValueAtTime(prof.subEndHz, now + 0.095);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.115);

    // 4. Urban concrete canyon slapback echo
    const echoTime = now + prof.tailDelaySec;
    const echo = ctx.createBufferSource();
    echo.buffer = this.pinkNoiseBuffer;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'bandpass';
    echoFilter.frequency.setValueAtTime(620 * pitchVar, echoTime);
    echoFilter.Q.setValueAtTime(0.7, echoTime);
    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(prof.tailGain, echoTime);
    echoGain.gain.exponentialRampToValueAtTime(0.001, echoTime + 0.24);
    echo.connect(echoFilter);
    echoFilter.connect(echoGain);
    echoGain.connect(out);
    echo.start(echoTime, Math.random() * 0.4, 0.25);

    // 5. Mechanical firearm foley (Shotgun pump-action slide OR Rifle brass casing clink)
    if (prof.hasPumpRack && Math.random() < 0.72) {
      const rackT = now + 0.16;
      [0, 0.055].forEach((offset, idx) => {
        const clack = ctx.createBufferSource();
        clack.buffer = this.whiteNoiseBuffer!;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(idx === 0 ? 1850 : 2450, rackT + offset);
        bp.Q.setValueAtTime(4.2, rackT + offset);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.055, rackT + offset);
        cg.gain.exponentialRampToValueAtTime(0.001, rackT + offset + 0.032);
        clack.connect(bp);
        bp.connect(cg);
        cg.connect(out);
        clack.start(rackT + offset, Math.random() * 0.3, 0.04);
      });
    } else if (prof.hasBrassPing) {
      const pingT = now + 0.22 + Math.random() * 0.06;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4200 + Math.random() * 480, pingT);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.022, pingT);
      pg.gain.exponentialRampToValueAtTime(0.0008, pingT + 0.055);
      osc.connect(pg);
      pg.connect(out);
      osc.start(pingT);
      osc.stop(pingT + 0.06);
    }
  }

  /**
   * Core organic zombie vocal-tract synthesizer:
   * Glottal pulse + vocal-fry rasp LFO + breathy throat noise routed through
   * 3 parallel formant resonators (F1/F2/F3) with natural jaw-opening sweeps.
   */
  private synthesizeZombieVocal(
    archetype: ZombieArchetype,
    gender: ZombieGender,
    mood: 'ambient' | 'aggro' | 'death',
    pan = 0,
    volume = 1
  ): void {
    const ctx = this.ready();
    if (!ctx || !this.pinkNoiseBuffer || volume <= 0.02) return;

    const now = ctx.currentTime;
    // Gentle polyphony throttle for ambient growls so sounds stay natural and uncluttered
    if (mood === 'ambient' && now - this.lastGrowlTime < 0.75) return;
    if (mood === 'ambient') this.lastGrowlTime = now;

    const prof = getZombieVocalProfile(archetype, gender, mood);
    const jitter = 0.91 + Math.random() * 0.18;
    const dur = prof.durationSec * (0.88 + Math.random() * 0.24);
    const baseF = prof.basePitchHz * jitter;
    const endF = prof.endPitchHz * jitter;
    const targetNode = this.createPanNode(ctx, pan);

    // Master envelope for this vocalization
    const voiceEnv = ctx.createGain();
    const peakGain = Math.min(0.32, prof.gain * volume);
    voiceEnv.gain.setValueAtTime(0.0001, now);
    const attack = mood === 'aggro' ? 0.045 : mood === 'death' ? 0.02 : 0.11;
    voiceEnv.gain.linearRampToValueAtTime(peakGain, now + attack);
    voiceEnv.gain.setTargetAtTime(peakGain * 0.65, now + attack + dur * 0.25, dur * 0.22);
    voiceEnv.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    // Subtle throat saturation
    const shaper = ctx.createWaveShaper();
    if (this.throatCurve) shaper.curve = this.throatCurve;
    shaper.connect(voiceEnv);
    voiceEnv.connect(targetNode);

    // Parallel 3-formant vocal tract filter bank
    const formants = [
      { f: prof.formant1Hz * jitter, q: 4.5, g: 1.0, endMul: mood === 'death' ? 0.74 : 0.88 },
      { f: prof.formant2Hz * jitter, q: 5.5, g: 0.72, endMul: mood === 'aggro' ? 1.15 : 0.82 },
      { f: prof.formant3Hz, q: 6.5, g: 0.34, endMul: 0.92 },
    ];
    const formantInputs: BiquadFilterNode[] = [];
    for (const fm of formants) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(fm.f, now);
      bp.frequency.exponentialRampToValueAtTime(Math.max(120, fm.f * fm.endMul), now + dur);
      bp.Q.setValueAtTime(fm.q, now);
      const fg = ctx.createGain();
      fg.gain.setValueAtTime(fm.g, now);
      bp.connect(fg);
      fg.connect(shaper);
      formantInputs.push(bp);
    }

    // Glottal vocal cords (primary sawtooth + slightly detuned sub-saw for thick throat texture)
    const glottis1 = ctx.createOscillator();
    glottis1.type = 'sawtooth';
    glottis1.frequency.setValueAtTime(baseF, now);
    if (mood === 'aggro') {
      glottis1.frequency.linearRampToValueAtTime(baseF * 1.18, now + dur * 0.28);
    }
    glottis1.frequency.exponentialRampToValueAtTime(Math.max(24, endF), now + dur);

    const glottis2 = ctx.createOscillator();
    glottis2.type = 'sawtooth';
    glottis2.frequency.setValueAtTime(baseF * 0.503, now);
    glottis2.frequency.exponentialRampToValueAtTime(Math.max(18, endF * 0.502), now + dur);

    // Organic guttural vocal-fry LFO modulating glottal pitch
    const raspLfo = ctx.createOscillator();
    raspLfo.type = 'triangle';
    raspLfo.frequency.setValueAtTime(prof.raspRateHz * (0.85 + Math.random() * 0.3), now);
    const raspGain = ctx.createGain();
    raspGain.gain.setValueAtTime(prof.raspDepth, now);
    raspLfo.connect(raspGain);
    raspGain.connect(glottis1.frequency);
    raspGain.connect(glottis2.frequency);

    const g1Gain = ctx.createGain();
    g1Gain.gain.setValueAtTime(0.65, now);
    const g2Gain = ctx.createGain();
    g2Gain.gain.setValueAtTime(0.45, now);

    glottis1.connect(g1Gain);
    glottis2.connect(g2Gain);

    // Breathy throat air / wet phlegm noise mixed into vocal tract
    const breath = ctx.createBufferSource();
    breath.buffer = this.pinkNoiseBuffer;
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(prof.breathNoiseMix, now);
    breath.connect(breathGain);

    for (const bp of formantInputs) {
      g1Gain.connect(bp);
      g2Gain.connect(bp);
      breathGain.connect(bp);
    }

    glottis1.start(now);
    glottis2.start(now);
    raspLfo.start(now);
    breath.start(now, Math.random() * 0.6, dur + 0.04);

    glottis1.stop(now + dur + 0.03);
    glottis2.stop(now + dur + 0.03);
    raspLfo.stop(now + dur + 0.03);
  }

  public playZombieAmbientGrowl(
    archetype: ZombieArchetype,
    gender: ZombieGender,
    pan = 0,
    volume = 0.75
  ): void {
    this.synthesizeZombieVocal(archetype, gender, 'ambient', pan, volume);
  }

  public playZombieAggroSnarl(
    archetype: ZombieArchetype,
    gender: ZombieGender,
    pan = 0,
    volume = 0.9
  ): void {
    this.synthesizeZombieVocal(archetype, gender, 'aggro', pan, volume);
  }

  public playZombieHit(archetype: ZombieArchetype = 'walker', pan = 0, volume = 0.9): void {
    const ctx = this.ready();
    if (!ctx || !this.pinkNoiseBuffer) return;
    const now = ctx.currentTime;
    if (now - this.lastHitTime < 0.055) return;
    this.lastHitTime = now;
    const target = this.createPanNode(ctx, pan);
    const v = Math.max(0.15, Math.min(1, volume));

    // Wet organic bullet flesh thud (lowpass burst + dull body thump)
    const flesh = ctx.createBufferSource();
    flesh.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(archetype === 'brute' ? 420 : 680 + Math.random() * 220, now);
    bp.Q.setValueAtTime(1.2, now);
    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.16 * v, now);
    fg.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    flesh.connect(bp);
    bp.connect(fg);
    fg.connect(target);
    flesh.start(now, Math.random() * 0.6, 0.075);

    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(archetype === 'brute' ? 115 : 155, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.055);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.14 * v, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    thump.connect(tg);
    tg.connect(target);
    thump.start(now);
    thump.stop(now + 0.065);
  }

  public playZombieKill(
    archetype: ZombieArchetype = 'walker',
    gender: ZombieGender = 'male',
    pan = 0,
    volume = 0.95
  ): void {
    const ctx = this.ready();
    if (!ctx || !this.brownNoiseBuffer) return;
    if (ctx.currentTime - this.lastKillTime < 0.075) return;
    this.lastKillTime = ctx.currentTime;
    // Dying throat rattle + wet exhale
    this.synthesizeZombieVocal(archetype, gender, 'death', pan, volume * 0.82);

    // Delayed heavy body slump onto asphalt
    const now = ctx.currentTime + 0.16;
    const target = this.createPanNode(ctx, pan);
    const slump = ctx.createBufferSource();
    slump.buffer = this.brownNoiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(210, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.14 * volume, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    slump.connect(lp);
    lp.connect(sg);
    sg.connect(target);
    slump.start(now, Math.random() * 0.5, 0.13);
  }

  public playFootstep(sprinting = false): void {
    const ctx = this.ready();
    if (!ctx || !this.pinkNoiseBuffer) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;

    // Subtle gritty asphalt/gravel boot scuff
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime((sprinting ? 820 : 640) + Math.random() * 240, now);
    bp.Q.setValueAtTime(1.1, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(sprinting ? 0.048 : 0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.start(now, Math.random() * 0.9, 0.065);
  }

  public playExplosion(pan = 0, volume = 1): void {
    const ctx = this.ready();
    if (!ctx || !this.brownNoiseBuffer || !this.whiteNoiseBuffer) return;
    const now = ctx.currentTime;
    const target = this.createPanNode(ctx, pan);

    // Deep sub-bass concussion drop
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.52);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.45 * volume, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    sub.connect(subG);
    subG.connect(target);
    sub.start(now);
    sub.stop(now + 0.58);

    // Roaring fire blast
    const roar = ctx.createBufferSource();
    roar.buffer = this.brownNoiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1250, now);
    lp.frequency.exponentialRampToValueAtTime(130, now + 0.78);
    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.44 * volume, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
    roar.connect(lp);
    lp.connect(rg);
    rg.connect(target);
    roar.start(now, 0, 0.85);

    // Debris crackle
    const crack = ctx.createBufferSource();
    crack.buffer = this.whiteNoiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2200, now + 0.03);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.16 * volume, now + 0.03);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    crack.connect(hp);
    hp.connect(cg);
    cg.connect(target);
    crack.start(now + 0.03, Math.random() * 0.2, 0.35);
  }

  public playCoin(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastCoinTime < 0.05) return;
    this.lastCoinTime = now;
    const out = this.getOutputNode()!;
    const base = 2150 + Math.random() * 220;
    // Realistic metallic coin ring overtones
    [1, 1.58, 2.32].forEach((mul, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * mul, now + idx * 0.008);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.055 / (idx + 1), now + idx * 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.14 - idx * 0.025);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now + idx * 0.008);
      osc.stop(now + 0.15);
    });
  }

  public playChestOpen(): void {
    const ctx = this.ready();
    if (!ctx || !this.whiteNoiseBuffer) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;

    // Metallic crate latch click
    const latch = ctx.createBufferSource();
    latch.buffer = this.whiteNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.Q.setValueAtTime(3.5, now);
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0.12, now);
    lg.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    latch.connect(bp);
    bp.connect(lg);
    lg.connect(out);
    latch.start(now, 0, 0.055);

    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + 0.03 + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playPlayerHurt(shieldAbsorbed: boolean): void {
    const ctx = this.ready();
    if (!ctx || !this.pinkNoiseBuffer) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;

    if (shieldAbsorbed) {
      // Tactical armor/energy shield deflection hum
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(135, now + 0.16);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      // Visceral bite / fabric tear + heavy chest thump
      const tear = ctx.createBufferSource();
      tear.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(920, now);
      bp.frequency.exponentialRampToValueAtTime(280, now + 0.14);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.24, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      tear.connect(bp);
      bp.connect(tg);
      tg.connect(out);
      tear.start(now, Math.random() * 0.4, 0.16);

      const thump = ctx.createOscillator();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(98, now);
      thump.frequency.exponentialRampToValueAtTime(34, now + 0.18);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.26, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      thump.connect(bg);
      bg.connect(out);
      thump.start(now);
      thump.stop(now + 0.21);
    }
  }

  public playTelegraphWarning(
    archetype: ZombieArchetype = 'walker',
    gender: ZombieGender = 'male',
    pan = 0,
    volume = 0.85
  ): void {
    const ctx = this.ready();
    if (!ctx) return;
    if (ctx.currentTime - this.lastTelegraphTime < 0.16) return;
    this.lastTelegraphTime = ctx.currentTime;
    // Organic aggressive zombie snarl instead of a synthetic warning beep!
    this.playZombieAggroSnarl(archetype, gender, pan, volume);
  }

  public playUpgradeBuy(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    [440, 554.37, 659.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playRoundComplete(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playGameOver(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    [293.66, 261.63, 220, 164.81].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      const t = now + i * 0.16;
      osc.frequency.setValueAtTime(freq, t);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public playVehicleEnter(): void {
    const ctx = this.ready();
    if (!ctx || !this.brownNoiseBuffer) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;

    // 1. Heavy steel car door slam
    const slam = ctx.createBufferSource();
    slam.buffer = this.brownNoiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.28, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    slam.connect(lp);
    lp.connect(sg);
    sg.connect(out);
    slam.start(now, 0, 0.12);

    // 2. Ignition rev-up into idle
    const revT = now + 0.08;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52, revT);
    osc.frequency.exponentialRampToValueAtTime(132, revT + 0.16);
    osc.frequency.exponentialRampToValueAtTime(66, revT + 0.42);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(290, revT);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, revT);
    gain.gain.exponentialRampToValueAtTime(0.001, revT + 0.44);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    osc.start(revT);
    osc.stop(revT + 0.46);
  }

  /**
   * Smoothly modulates continuous V6 car engine rumble based on driving speed & fuel.
   */
  public updateVehicleEngine(active: boolean, speedRatio: number, fuelRatio: number): void {
    if (!active || this.muted || !this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      }
      return;
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (!this.engineOsc) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(48, now);

      const sub = ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(24, now);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(185, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now);

      osc.connect(filter);
      sub.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutputNode()!);

      osc.start();
      sub.start();

      this.engineOsc = osc;
      this.engineSubOsc = sub;
      this.engineFilter = filter;
      this.engineGain = gain;
    }

    const clampedSpeed = Math.max(0, Math.min(1, speedRatio));
    const sputter = fuelRatio < 0.16 ? (Math.sin(now * 28) > 0 ? 1 : 0.45) : 1;
    const baseHz = 44 + clampedSpeed * 68;
    this.engineOsc.frequency.setTargetAtTime(baseHz, now, 0.06);
    this.engineSubOsc?.frequency.setTargetAtTime(baseHz * 0.5, now, 0.06);
    this.engineFilter?.frequency.setTargetAtTime(160 + clampedSpeed * 260, now, 0.06);
    this.engineGain?.gain.setTargetAtTime((0.036 + clampedSpeed * 0.044) * sputter, now, 0.06);
  }

  public playVehicleRam(pan = 0): void {
    const ctx = this.ready();
    if (!ctx || !this.pinkNoiseBuffer || !this.brownNoiseBuffer) return;
    const now = ctx.currentTime;
    const target = this.createPanNode(ctx, pan);

    // Metallic fender crunch
    const crunch = ctx.createBufferSource();
    crunch.buffer = this.pinkNoiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(580 + Math.random() * 180, now);
    filter.Q.setValueAtTime(1.4, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    crunch.connect(filter);
    filter.connect(nGain);
    nGain.connect(target);
    crunch.start(now, Math.random() * 0.4, 0.17);

    // Heavy chassis impact thump
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(112, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.16);
    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.32, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(oGain);
    oGain.connect(target);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playFuelEmpty(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    this.updateVehicleEngine(false, 0, 0);

    // Sputtering cylinder cough & stall
    [98, 72, 46].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      const t = now + i * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freq * 0.52), t + 0.095);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(240, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playMissionComplete(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.075;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /**
   * Subtle wooden shelter door latch & creak when entering/leaving a Safe-House interior.
   */
  public playHouseDoor(): void {
    const ctx = this.ready();
    if (!ctx || !this.brownNoiseBuffer) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;

    const latch = ctx.createOscillator();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(165, now);
    latch.frequency.exponentialRampToValueAtTime(72, now + 0.085);
    const lGain = ctx.createGain();
    lGain.gain.setValueAtTime(0.16, now);
    lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    latch.connect(lGain);
    lGain.connect(out);
    latch.start(now);
    latch.stop(now + 0.1);

    const creak = ctx.createBufferSource();
    creak.buffer = this.brownNoiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, now + 0.04);
    filter.frequency.linearRampToValueAtTime(220, now + 0.24);
    filter.Q.setValueAtTime(4.5, now + 0.04);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.09, now + 0.04);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    creak.connect(filter);
    filter.connect(cGain);
    cGain.connect(out);
    creak.start(now + 0.04, Math.random() * 0.6, 0.24);
  }

  /**
   * Warm major-9th acoustic chime for the heartfelt survivor kiss & stronger surprise gift.
   */
  public playKissReward(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    [392.0, 493.88, 587.33, 739.99, 880.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.13, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  }

  private stopHordeAlarmTimer(): void {
    if (this.hordeAlarmTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.hordeAlarmTimer);
      this.hordeAlarmTimer = null;
    }
  }

  private playHordeAlarmBeat(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    const profile = getHordeAlarmProfile(
      this.hordeAlarmPhase,
      this.hordeAlarmDanger,
      this.hordeAlarmWave
    );
    const step = this.hordeAlarmStep++;
    const isAccent = step % 2 === 0;
    const beatDur = Math.min(0.24, profile.pulseIntervalSec * 0.66);

    // 1. High-tempo industrial quarantine klaxon pulse (sawtooth + tritone tension harmonic)
    const klaxonOsc = ctx.createOscillator();
    klaxonOsc.type = 'sawtooth';
    const startHz = isAccent ? profile.sirenLowHz : profile.sirenHighHz * 0.88;
    const endHz = isAccent ? profile.sirenHighHz : profile.sirenLowHz * 0.94;
    klaxonOsc.frequency.setValueAtTime(startHz, now);
    klaxonOsc.frequency.exponentialRampToValueAtTime(Math.max(120, endHz), now + beatDur * 0.85);

    const tritoneOsc = ctx.createOscillator();
    tritoneOsc.type = 'square';
    tritoneOsc.frequency.setValueAtTime(startHz * profile.dissonanceRatio, now);
    tritoneOsc.frequency.exponentialRampToValueAtTime(
      Math.max(160, endHz * profile.dissonanceRatio),
      now + beatDur * 0.85
    );

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(profile.filterCutoffHz, now);
    bp.Q.setValueAtTime(2.4, now);

    const shaper = ctx.createWaveShaper();
    if (this.throatCurve) shaper.curve = this.throatCurve;

    const kGain = ctx.createGain();
    const peakKlaxon = profile.klaxonGain * (isAccent ? 1.0 : 0.72);
    kGain.gain.setValueAtTime(0.0008, now);
    kGain.gain.linearRampToValueAtTime(peakKlaxon, now + 0.016);
    kGain.gain.exponentialRampToValueAtTime(0.0008, now + beatDur);

    const triMix = ctx.createGain();
    triMix.gain.setValueAtTime(0.32, now);

    klaxonOsc.connect(bp);
    tritoneOsc.connect(triMix);
    triMix.connect(bp);
    bp.connect(shaper);
    shaper.connect(kGain);
    kGain.connect(out);

    klaxonOsc.start(now);
    tritoneOsc.start(now);
    klaxonOsc.stop(now + beatDur + 0.02);
    tritoneOsc.stop(now + beatDur + 0.02);

    // 2. Racing adrenaline sub-bass double-beat heartbeat ('lub-dub')
    if (isAccent) {
      [0, Math.min(0.14, profile.pulseIntervalSec * 0.38)].forEach((offset, idx) => {
        const t = now + offset;
        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(idx === 0 ? 92 : 76, t);
        sub.frequency.exponentialRampToValueAtTime(34, t + 0.11);
        const sg = ctx.createGain();
        sg.gain.setValueAtTime(0.001, t);
        sg.gain.linearRampToValueAtTime(
          profile.heartbeatGain * (idx === 0 ? 1 : 0.72),
          t + 0.012
        );
        sg.gain.exponentialRampToValueAtTime(0.0008, t + 0.13);
        sub.connect(sg);
        sg.connect(out);
        sub.start(t);
        sub.stop(t + 0.14);
      });
    } else {
      // 3. Sharp metallic off-beat tactical radar ping for relentless urgency
      const ping = ctx.createOscillator();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(profile.pingFreqHz, now);
      ping.frequency.exponentialRampToValueAtTime(profile.pingFreqHz * 0.86, now + 0.075);
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.0008, now);
      pg.gain.linearRampToValueAtTime(profile.klaxonGain * 0.42, now + 0.006);
      pg.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
      ping.connect(pg);
      pg.connect(out);
      ping.start(now);
      ping.stop(now + 0.095);
    }
  }

  private scheduleNextHordeAlarmBeat(immediate = false): void {
    if (typeof window === 'undefined' || !this.hordeAlarmActive || this.muted || !this.sfxEnabled) {
      this.stopHordeAlarmTimer();
      return;
    }
    this.stopHordeAlarmTimer();

    const runTick = () => {
      this.hordeAlarmTimer = null;
      if (!this.hordeAlarmActive || this.muted || !this.sfxEnabled) return;
      this.playHordeAlarmBeat();
      const profile = getHordeAlarmProfile(
        this.hordeAlarmPhase,
        this.hordeAlarmDanger,
        this.hordeAlarmWave
      );
      const delayMs = Math.max(240, Math.round(profile.pulseIntervalSec * 1000));
      this.hordeAlarmTimer = window.setTimeout(runTick, delayMs);
    };

    if (immediate) {
      runTick();
    } else {
      const profile = getHordeAlarmProfile(
        this.hordeAlarmPhase,
        this.hordeAlarmDanger,
        this.hordeAlarmWave
      );
      const delayMs = Math.max(240, Math.round(profile.pulseIntervalSec * 1000));
      this.hordeAlarmTimer = window.setTimeout(runTick, delayMs);
    }
  }

  /**
   * Starts, modulates, or cleanly stops the live high-tempo tense Zombie Horde alarm loop.
   */
  public setHordeAlarmActive(
    active: boolean,
    phase: 'warning' | 'active' = 'active',
    dangerIntensity = 0.5,
    waveNumber = 1
  ): void {
    this.hordeAlarmPhase = phase;
    this.hordeAlarmDanger = Math.max(0, Math.min(1, dangerIntensity));
    this.hordeAlarmWave = Math.max(1, waveNumber);

    if (!active) {
      this.hordeAlarmActive = false;
      this.stopHordeAlarmTimer();
      return;
    }

    const wasActive = this.hordeAlarmActive;
    this.hordeAlarmActive = true;
    if (!wasActive) {
      this.hordeAlarmStep = 0;
      // Delay first loop beat slightly so the initial breach/warning stinger hits cleanly first
      this.scheduleNextHordeAlarmBeat(false);
    } else if (this.hordeAlarmTimer === null && !this.muted && this.sfxEnabled) {
      this.scheduleNextHordeAlarmBeat(false);
    }
  }

  /**
   * High-tempo urgent quarantine breach alarm & distant undead surge roar when a Zombie Horde warning triggers.
   */
  public playHordeAlert(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;

    // Rapid 4-pulse rising emergency klaxon (165 BPM tension)
    [0, 0.22, 0.44, 0.66].forEach((offset, idx) => {
      const t = now + offset;
      const baseHz = 520 + idx * 55;
      const peakHz = 840 + idx * 80;

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseHz, t);
      osc.frequency.exponentialRampToValueAtTime(peakHz, t + 0.14);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 0.9, t + 0.19);

      const dissonance = ctx.createOscillator();
      dissonance.type = 'square';
      dissonance.frequency.setValueAtTime(baseHz * 1.414, t);
      dissonance.frequency.exponentialRampToValueAtTime(peakHz * 1.414, t + 0.14);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650 + idx * 140, t);
      filter.Q.setValueAtTime(2.5, t);

      const dMix = ctx.createGain();
      dMix.gain.setValueAtTime(0.35, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

      osc.connect(filter);
      dissonance.connect(dMix);
      dMix.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      osc.start(t);
      dissonance.start(t);
      osc.stop(t + 0.21);
      dissonance.stop(t + 0.21);

      // Tight low-end urgency thump synced to each alarm pulse
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(104, t);
      sub.frequency.exponentialRampToValueAtTime(38, t + 0.13);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.22, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      sub.connect(sg);
      sg.connect(out);
      sub.start(t);
      sub.stop(t + 0.15);
    });

    // Distant undead surge roar underneath the klaxon
    if (this.brownNoiseBuffer) {
      const roar = ctx.createBufferSource();
      roar.buffer = this.brownNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(210, now);
      bp.frequency.linearRampToValueAtTime(380, now + 0.55);
      bp.Q.setValueAtTime(2.2, now);
      const rGain = ctx.createGain();
      rGain.gain.setValueAtTime(0.001, now);
      rGain.gain.linearRampToValueAtTime(0.22, now + 0.22);
      rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      roar.connect(bp);
      bp.connect(rGain);
      rGain.connect(out);
      roar.start(now, 0, 0.98);
    }
  }

  /**
   * Dramatic high-tension red-alert breach stinger when the Zombie Horde wave erupts.
   */
  public playHordeBreachStinger(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;

    // Deep cinematic sub-bass breach drop
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.48);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.36, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    sub.connect(subG);
    subG.connect(out);
    sub.start(now);
    sub.stop(now + 0.54);

    // High-tempo double red-alert siren blast
    [0, 0.18].forEach((offset, idx) => {
      const t = now + offset;
      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(idx === 0 ? 740 : 880, t);
      osc1.frequency.exponentialRampToValueAtTime(idx === 0 ? 1120 : 620, t + 0.16);

      const osc2 = ctx.createOscillator();
      osc2.type = 'square';
      osc2.frequency.setValueAtTime((idx === 0 ? 740 : 880) * 1.414, t);
      osc2.frequency.exponentialRampToValueAtTime((idx === 0 ? 1120 : 620) * 1.414, t + 0.16);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2100, t);
      bp.Q.setValueAtTime(2.0, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);

      const m2 = ctx.createGain();
      m2.gain.setValueAtTime(0.35, t);

      osc1.connect(bp);
      osc2.connect(m2);
      m2.connect(bp);
      bp.connect(g);
      g.connect(out);

      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + 0.18);
      osc2.stop(t + 0.18);
    });
  }

  /**
   * Bright golden victory arpeggio when surviving a Zombie Horde and claiming extra gold.
   */
  public playHordeSurvived(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    [440.0, 554.37, 659.25, 880.0, 1108.73].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i >= 3 ? 'sine' : 'triangle';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  public playDash(): void {
    const ctx = this.ready();
    if (!ctx || !this.pinkNoiseBuffer) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + 0.17);
    bp.Q.setValueAtTime(1.8, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(now, Math.random() * 0.4, 0.2);
  }

  public playMeleeSlash(): void {
    const ctx = this.ready();
    if (!ctx || !this.whiteNoiseBuffer) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = this.whiteNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, now);
    bp.frequency.exponentialRampToValueAtTime(480, now + 0.14);
    bp.Q.setValueAtTime(2.6, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    whoosh.connect(bp);
    bp.connect(g);
    g.connect(out);
    whoosh.start(now, Math.random() * 0.3, 0.16);

    const clang = ctx.createOscillator();
    clang.type = 'triangle';
    clang.frequency.setValueAtTime(760, now);
    clang.frequency.exponentialRampToValueAtTime(190, now + 0.12);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.14, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    clang.connect(cg);
    cg.connect(out);
    clang.start(now);
    clang.stop(now + 0.14);
  }

  public playAirdropChime(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const out = this.getOutputNode()!;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(freq, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(g);
      g.connect(out);
      osc.start(t);
      osc.stop(t + 0.35);
    });
  }
}
