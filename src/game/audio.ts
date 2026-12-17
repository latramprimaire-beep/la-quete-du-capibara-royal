import { HeroGender } from './types';

class GameAudio {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    delay = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playFootstep(): void {
    this.playTone(130 + Math.random() * 25, 0.06, 'sine', 0.04, 0, 80);
  }

  public playHeroVoice(gender: HeroGender): void {
    if (gender === 'chevalier') {
      this.playTone(210, 0.1, 'triangle', 0.12, 0, 290);
      this.playTone(280, 0.12, 'sine', 0.1, 0.07, 340);
    } else {
      this.playTone(340, 0.1, 'triangle', 0.12, 0, 460);
      this.playTone(440, 0.12, 'sine', 0.1, 0.07, 540);
    }
  }

  public playAttackHit(gender: HeroGender): void {
    this.playHeroVoice(gender);
    this.playTone(620, 0.11, 'sawtooth', 0.08, 0.02, 220);
    this.playTone(523.25, 0.16, 'triangle', 0.15, 0.08);
    this.playTone(783.99, 0.22, 'triangle', 0.14, 0.15);
  }

  public playShieldBounce(): void {
    // Gentle wooden bounce — encouraging, never harsh
    this.playTone(280, 0.14, 'sine', 0.13, 0, 170);
    this.playTone(210, 0.18, 'triangle', 0.1, 0.09, 140);
  }

  public playEnemyDefeat(): void {
    this.playTone(392, 0.12, 'triangle', 0.14, 0);
    this.playTone(523.25, 0.14, 'triangle', 0.15, 0.09);
    this.playTone(659.25, 0.16, 'triangle', 0.15, 0.18);
    this.playTone(783.99, 0.28, 'sine', 0.16, 0.27);
  }

  public playTrapDefuse(): void {
    this.playTone(440, 0.09, 'sine', 0.12, 0);
    this.playTone(587.33, 0.1, 'sine', 0.12, 0.08);
    this.playTone(880, 0.24, 'triangle', 0.15, 0.16);
  }

  public playKeyPickup(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.2, 'sine', 0.14, idx * 0.07);
    });
  }

  public playGateOpen(): void {
    this.playTone(140, 0.35, 'triangle', 0.14, 0, 220);
    this.playTone(440, 0.24, 'sine', 0.12, 0.2);
  }

  public playVictoryFanfare(): void {
    const melody = [
      { f: 523.25, d: 0.14, t: 0 },
      { f: 659.25, d: 0.14, t: 0.13 },
      { f: 783.99, d: 0.14, t: 0.26 },
      { f: 1046.5, d: 0.45, t: 0.4 },
      { f: 880, d: 0.16, t: 0.65 },
      { f: 1046.5, d: 0.6, t: 0.82 },
    ];
    melody.forEach((m) => this.playTone(m.f, m.d, 'triangle', 0.16, m.t));
  }

  public playPotionBuy(): void {
    this.playTone(523.25, 0.1, 'sine', 0.13, 0);
    this.playTone(659.25, 0.12, 'sine', 0.13, 0.08);
    this.playTone(880, 0.22, 'triangle', 0.14, 0.16);
  }

  public playGameOver(): void {
    this.playTone(330, 0.2, 'triangle', 0.14, 0, 290);
    this.playTone(261.63, 0.22, 'triangle', 0.14, 0.18, 220);
    this.playTone(196, 0.42, 'sine', 0.15, 0.36, 146);
  }
}

export const gameAudio = new GameAudio();
