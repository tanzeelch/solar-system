/**
 * Procedural Web Audio API sound engine for SOLARIS.
 * Never autoplays without user interaction. Generates a subtle deep-space
 * ambient pad and soft UI telemetry chimes without external MP3 assets.
 */

class SolarisAudioEngine {
  private ctx: AudioContext | null = null;
  private ambientGain: GainNode | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private isAmbientRunning = false;
  private muted = true;

  private ensureContext(): AudioContext | null {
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
    return this.ctx;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (mute) {
      this.stopAmbient();
    } else {
      this.startAmbient();
      this.playChime('confirm');
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startAmbient(): void {
    if (this.isAmbientRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 1.8);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(240, ctx.currentTime);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(55, ctx.currentTime); // Deep A1 drone

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(82.41, ctx.currentTime); // Subtle fifth E2

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start();
    osc2.start();

    this.ambientGain = masterGain;
    this.osc1 = osc1;
    this.osc2 = osc2;
    this.isAmbientRunning = true;
  }

  public stopAmbient(): void {
    if (!this.isAmbientRunning || !this.ctx || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    try {
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(Math.max(0.0001, this.ambientGain.gain.value), now);
      this.ambientGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      const o1 = this.osc1;
      const o2 = this.osc2;
      setTimeout(() => {
        try {
          o1?.stop();
          o2?.stop();
        } catch {
          // Already stopped
        }
      }, 400);
    } catch {
      // Ignore cleanup race
    }
    this.osc1 = null;
    this.osc2 = null;
    this.ambientGain = null;
    this.isAmbientRunning = false;
  }

  public playChime(kind: 'tap' | 'select' | 'confirm' = 'tap'): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;

    const freqs: Record<typeof kind, [number, number]> = {
      tap: [520, 640],
      select: [440, 660],
      confirm: [587.33, 880],
    };
    const [fStart, fEnd] = freqs[kind];

    osc.type = 'sine';
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(fEnd, now + 0.09);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.035, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }
}

export const solarisAudio = new SolarisAudioEngine();
