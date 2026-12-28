import type { GameEventType } from '../game/types';

/**
 * Pure Web Audio API procedural sound & sneaky nocturnal heist music engine.
 * Zero external audio files. Separate music and SFX gain buses.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private musicVolume = 0.45;
  private sfxVolume = 0.7;
  private isPaused = false;
  private isPlayingMusic = false;
  private musicStep = 0;
  private musicTimer: number | null = null;
  private lastStepSound = 0;

  // Sneaky minor-key jazzy night-heist bassline & marimba sparkle notes (Hz)
  private readonly bassLine = [110, 0, 130.81, 0, 146.83, 0, 138.59, 130.81, 110, 0, 98, 0, 82.41, 0, 98, 103.83];
  private readonly pluckLine = [0, 329.63, 0, 392.0, 0, 0, 311.13, 0, 0, 293.66, 0, 329.63, 0, 261.63, 0, 246.94];

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();

        this.musicGain.gain.value = this.musicVolume;
        this.sfxGain.gain.value = this.sfxVolume;
        this.masterGain.gain.value = 1;

        this.musicGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        return;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setVolumes(music: number, sfx: number): void {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (this.ctx && this.musicGain && this.sfxGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.setTargetAtTime(this.isPaused ? 0 : this.musicVolume, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (this.ctx && this.musicGain) {
      this.musicGain.gain.setTargetAtTime(paused ? 0 : this.musicVolume, this.ctx.currentTime, 0.06);
    }
  }

  public startMusic(): void {
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.musicStep = 0;

    const tick = () => {
      if (!this.isPlayingMusic) return;
      if (this.ctx && this.musicGain && !this.isPaused && this.ctx.state === 'running' && this.musicVolume > 0.01) {
        const now = this.ctx.currentTime;
        const bassFreq = this.bassLine[this.musicStep % this.bassLine.length];
        if (bassFreq > 0) {
          this.playMusicTone(bassFreq, 'triangle', 0.24, 0.22, now);
        }
        const pluckFreq = this.pluckLine[this.musicStep % this.pluckLine.length];
        if (pluckFreq > 0) {
          this.playMusicTone(pluckFreq, 'sine', 0.14, 0.11, now);
        }
      }
      this.musicStep += 1;
      this.musicTimer = window.setTimeout(tick, 240);
    };
    tick();
  }

  public stopMusic(): void {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    volume: number,
    startTime: number
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    type: OscillatorType,
    duration: number,
    volume: number,
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01 || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(duration: number, filterFreq: number, volume: number): void {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01 || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const length = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  public playUiClick(): void {
    this.unlock();
    this.playTone(520, 680, 'sine', 0.075, 0.14);
  }

  public playGameEvent(type: GameEventType): void {
    if (!this.ctx || this.sfxVolume <= 0.01 || this.ctx.state !== 'running') return;

    switch (type) {
      case 'cheese':
        this.playTone(587.33, 880, 'triangle', 0.14, 0.25, 0);
        this.playTone(880, 1174.66, 'sine', 0.22, 0.22, 0.07);
        break;
      case 'exitOpen':
        this.playTone(523.25, 523.25, 'triangle', 0.2, 0.24, 0);
        this.playTone(659.25, 659.25, 'triangle', 0.22, 0.24, 0.12);
        this.playTone(783.99, 1046.5, 'sine', 0.42, 0.28, 0.24);
        break;
      case 'jump':
        this.playTone(260, 560, 'sine', 0.12, 0.16);
        break;
      case 'land':
        this.playNoiseBurst(0.06, 260, 0.14);
        break;
      case 'step': {
        const now = performance.now();
        if (now - this.lastStepSound > 130) {
          this.lastStepSound = now;
          const jitter = 0.92 + Math.random() * 0.16;
          this.playNoiseBurst(0.032, 950 * jitter, 0.055);
        }
        break;
      }
      case 'sprintStep': {
        const now = performance.now();
        if (now - this.lastStepSound > 85) {
          this.lastStepSound = now;
          const jitter = 0.9 + Math.random() * 0.2;
          this.playNoiseBurst(0.038, 1280 * jitter, 0.095);
        }
        break;
      }
      case 'hideEnter':
        this.playTone(320, 220, 'sine', 0.1, 0.1);
        break;
      case 'hideExit':
        this.playTone(240, 340, 'sine', 0.1, 0.09);
        break;
      case 'trapSnap':
        this.playNoiseBurst(0.14, 1800, 0.42);
        this.playTone(420, 95, 'sawtooth', 0.18, 0.28);
        break;
      case 'caught':
        // Dramatic cat hiss + sting
        this.playNoiseBurst(0.28, 2800, 0.36);
        this.playTone(540, 210, 'sawtooth', 0.32, 0.26);
        break;
      case 'catSuspicious':
        this.playTone(340, 480, 'triangle', 0.16, 0.18);
        break;
      case 'catChase':
        this.playTone(440, 620, 'sawtooth', 0.12, 0.2, 0);
        this.playTone(620, 410, 'sawtooth', 0.24, 0.24, 0.1);
        break;
      case 'catLose':
        this.playTone(320, 190, 'sine', 0.22, 0.11);
        break;
      case 'win':
        this.playTone(523.25, 523.25, 'triangle', 0.16, 0.24, 0);
        this.playTone(659.25, 659.25, 'triangle', 0.16, 0.24, 0.12);
        this.playTone(783.99, 783.99, 'triangle', 0.18, 0.26, 0.24);
        this.playTone(1046.5, 1046.5, 'sine', 0.48, 0.28, 0.38);
        break;
      case 'gameOver':
        this.playTone(330, 311, 'triangle', 0.25, 0.24, 0);
        this.playTone(293.66, 261.63, 'triangle', 0.3, 0.24, 0.2);
        this.playTone(246.94, 174.61, 'sawtooth', 0.48, 0.2, 0.42);
        break;
    }
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
  }
}
