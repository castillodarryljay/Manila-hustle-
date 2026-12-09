import { RadioStationId } from './types';

export interface RadioStationMeta {
  id: RadioStationId;
  freq: string;
  name: string;
  genre: string;
  bpm: number;
  melody: number[]; // MIDI note numbers (0 = rest)
  bass: number[];
  wave: OscillatorType;
}

export const RADIO_STATIONS: RadioStationMeta[] = [
  {
    id: 'barangay_bit',
    freq: '97.1',
    name: 'BARANGAY BIT',
    genre: 'OPM 8-Bit Groove',
    bpm: 126,
    wave: 'square',
    melody: [72, 0, 76, 79, 81, 0, 79, 76, 74, 0, 76, 79, 76, 74, 72, 0],
    bass: [48, 48, 55, 48, 53, 53, 57, 53, 50, 50, 55, 50, 55, 52, 48, 43],
  },
  {
    id: 'edsa_lofi',
    freq: '101.5',
    name: 'EDSA LO-FI',
    genre: 'Night Commute Synth',
    bpm: 88,
    wave: 'triangle',
    melody: [69, 0, 72, 0, 76, 74, 72, 0, 67, 0, 71, 0, 74, 72, 69, 0],
    bass: [45, 0, 45, 48, 53, 0, 53, 50, 43, 0, 43, 47, 48, 0, 50, 43],
  },
  {
    id: 'taft_rock',
    freq: '89.9',
    name: 'TAFT ROCK FM',
    genre: 'Pinoy Indie Chiptune',
    bpm: 140,
    wave: 'sawtooth',
    melody: [64, 67, 71, 76, 74, 71, 67, 0, 69, 72, 76, 79, 76, 74, 71, 0],
    bass: [40, 40, 40, 43, 45, 45, 45, 43, 48, 48, 48, 50, 47, 47, 45, 43],
  },
  {
    id: 'radyo_balita',
    freq: '105.3',
    name: 'RADYO BALITA',
    genre: 'Traffic & Weather Pulse',
    bpm: 112,
    wave: 'square',
    melody: [76, 76, 0, 79, 0, 0, 76, 0, 74, 74, 0, 76, 0, 0, 72, 0],
    bass: [48, 0, 55, 0, 48, 0, 55, 0, 50, 0, 55, 0, 48, 0, 43, 0],
  },
  {
    id: 'off',
    freq: 'OFF',
    name: 'RADIO OFF',
    genre: 'City Ambience Only',
    bpm: 100,
    wave: 'sine',
    melody: [],
    bass: [],
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class ManilaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private station: RadioStationId = 'barangay_bit';
  private muted = false;
  private paused = false;
  private masterVol = 0.75;
  private musicVol = 0.55;
  private sfxVol = 0.8;
  private step = 0;
  private timerId: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVol * 0.6;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol * 0.44;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol * 0.7;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
    this.startLoop();
  }

  public applyVolumes(master: number, music: number, sfx: number, muted: boolean): void {
    this.masterVol = Math.max(0, Math.min(1, master));
    this.musicVol = Math.max(0, Math.min(1, music));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.muted = muted;
    if (this.ctx) {
      const t = this.ctx.currentTime;
      this.masterGain?.gain.setTargetAtTime(this.muted ? 0 : this.masterVol * 0.6, t, 0.02);
      this.musicGain?.gain.setTargetAtTime(this.musicVol * 0.44, t, 0.02);
      this.sfxGain?.gain.setTargetAtTime(this.sfxVol * 0.7, t, 0.02);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVol * 0.6, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.stopLoop();
    } else if (this.ctx) {
      this.startLoop();
    }
  }

  public getStation(): RadioStationId {
    return this.station;
  }

  public setStation(station: RadioStationId): void {
    this.station = station;
    this.step = 0;
    this.stopLoop();
    if (!this.paused && station !== 'off') {
      this.ensureContext();
      this.startLoop();
    }
  }

  public cycleStation(): RadioStationId {
    const idx = RADIO_STATIONS.findIndex((s) => s.id === this.station);
    const next = RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length];
    this.setStation(next.id);
    this.playRadioStatic();
    return next.id;
  }

  private startLoop(): void {
    if (this.timerId !== null || this.paused || this.station === 'off') return;
    const meta = RADIO_STATIONS.find((s) => s.id === this.station);
    if (!meta || meta.melody.length === 0) return;

    const stepMs = (60 / meta.bpm / 2) * 1000; // eighth-note steps
    this.timerId = window.setInterval(() => {
      if (this.paused || this.muted || this.station === 'off') return;
      this.tickMusic(meta);
    }, stepMs);
  }

  private stopLoop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private lastAudioTime = -1;

  private tickMusic(meta: RadioStationMeta): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    // Skip scheduling if audio clock isn't advancing (e.g. muted/headless audio backend)
    if (now === this.lastAudioTime) return;
    this.lastAudioTime = now;
    const len = meta.melody.length;
    const i = this.step % len;
    const dur = 60 / meta.bpm / 2;

    const melNote = meta.melody[i];
    if (melNote > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = meta.wave;
      osc.frequency.setValueAtTime(midiToFreq(melNote), now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.88);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + dur * 0.92);
    }

    const bassNote = meta.bass[i];
    if (bassNote > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(bassNote), now);
      gain.gain.setValueAtTime(0.26, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur * 0.92);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(now);
      osc.stop(now + dur * 0.95);
    }

    // Subtle 8-bit hi-hat pulse on offbeats
    if (i % 2 === 1 && meta.id !== 'radyo_balita') {
      this.playTickHat(now, 0.04);
    }

    this.step++;
  }

  private playTickHat(now: number, vol: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400 + (this.step % 3) * 180, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(now);
    osc.stop(now + 0.035);
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType,
    vol = 0.25,
    endFreq?: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const pitchJitter = 0.94 + Math.random() * 0.12;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * pitchJitter, t);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq * pitchJitter, t + duration);
    }
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(t);
    osc.stop(t + duration + 0.01);
  }

  public playClick(): void {
    this.tone(660, 0.05, 'square', 0.14, 880);
  }

  public playRadioStatic(): void {
    this.tone(320, 0.04, 'sawtooth', 0.12, 920);
    this.tone(540, 0.05, 'square', 0.1, 440, 0.045);
  }

  public playHorn(isJeepney = true): void {
    if (isJeepney) {
      // Classic Pinoy jeepney double-beep!
      this.tone(440, 0.1, 'sawtooth', 0.22);
      this.tone(554, 0.1, 'square', 0.18);
      this.tone(440, 0.14, 'sawtooth', 0.22, undefined, 0.13);
      this.tone(554, 0.14, 'square', 0.18, undefined, 0.13);
    } else {
      this.tone(620, 0.11, 'square', 0.18);
    }
  }

  public playEnterVehicle(): void {
    this.tone(180, 0.08, 'triangle', 0.26, 110);
    this.tone(140, 0.18, 'sawtooth', 0.16, 280, 0.08);
  }

  public playCashChime(): void {
    this.tone(784, 0.08, 'square', 0.18);
    this.tone(1046, 0.16, 'square', 0.2, undefined, 0.08);
  }

  public playBump(heavy = false): void {
    this.tone(heavy ? 110 : 150, heavy ? 0.18 : 0.1, 'sawtooth', heavy ? 0.3 : 0.18, 42);
  }

  public playAlert(): void {
    this.tone(587, 0.09, 'square', 0.2);
    this.tone(880, 0.14, 'square', 0.2, undefined, 0.1);
  }

  public playThunder(): void {
    this.tone(85, 0.45, 'sawtooth', 0.24, 34);
  }

  public playVictory(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.tone(n, 0.18, 'square', 0.2, undefined, idx * 0.12);
    });
  }

  public playDefeat(): void {
    const notes = [392, 349, 311, 261];
    notes.forEach((n, idx) => {
      this.tone(n, 0.22, 'sawtooth', 0.2, undefined, idx * 0.16);
    });
  }

  public playBrickClatter(intensity = 1): void {
    const vol = Math.min(0.28, 0.12 + intensity * 0.12);
    // Crisp high-frequency plastic ABS brick clicks
    this.tone(920, 0.045, 'triangle', vol, 480);
    this.tone(1340, 0.035, 'square', vol * 0.55, 760, 0.035);
    this.tone(680, 0.055, 'triangle', vol * 0.7, 320, 0.075);
  }

  public playStudPickup(): void {
    this.tone(1046, 0.06, 'sine', 0.18, 1318);
    this.tone(1568, 0.11, 'triangle', 0.2, undefined, 0.055);
  }
}

export const audioEngine = new ManilaAudioEngine();
