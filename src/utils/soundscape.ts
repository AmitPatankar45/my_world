export type SoundscapeMode = 'mountains' | 'waterfall' | 'ocean' | 'dusk';

export function getSoundscapeForContext(placeSlug: string, title = ''): {
  mode: SoundscapeMode;
  label: string;
} {
  const text = `${placeSlug} ${title}`.toLowerCase();
  if (text.includes('waterfall') || text.includes('ghat') || text.includes('nature')) {
    return { mode: 'waterfall', label: 'Monsoon Cascade' };
  }
  if (text.includes('beach') || text.includes('diveagar') || text.includes('coast')) {
    return { mode: 'ocean', label: 'Ocean Tide' };
  }
  if (
    text.includes('mountain') ||
    text.includes('trek') ||
    text.includes('pass') ||
    text.includes('fort') ||
    text.includes('lake')
  ) {
    return { mode: 'mountains', label: 'Mountain Wind' };
  }
  return { mode: 'dusk', label: 'Evening Breeze' };
}

class AmbientSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private activeMode: SoundscapeMode | null = null;

  public get currentMode(): SoundscapeMode | null {
    return this.activeMode;
  }

  public start(mode: SoundscapeMode): boolean {
    this.stop();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    // Create seamless 4-second brown/pink-filtered noise buffer
    const bufferSize = ctx.sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.025 * white) / 1.025;
      lastOut = output[i];
      output[i] *= 3.2;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const masterGain = ctx.createGain();

    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    if (mode === 'waterfall') {
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.55;
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 140;
      masterGain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 1.4);
    } else if (mode === 'ocean') {
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 210;
      masterGain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 1.6);
    } else if (mode === 'mountains') {
      filter.type = 'bandpass';
      filter.frequency.value = 410;
      filter.Q.value = 2.6;
      lfo.frequency.value = 0.09;
      lfoGain.gain.value = 170;
      masterGain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 1.5);
    } else {
      filter.type = 'lowpass';
      filter.frequency.value = 280;
      filter.Q.value = 1.1;
      lfo.frequency.value = 0.07;
      lfoGain.gain.value = 95;
      masterGain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 1.5);
    }

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    noise.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    noise.start();
    lfo.start();

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.lfoOsc = lfo;
    this.noiseSource = noise;
    this.activeMode = mode;
    return true;
  }

  public stop(): void {
    const ctx = this.ctx;
    const gain = this.masterGain;
    const noise = this.noiseSource;
    const lfo = this.lfoOsc;

    this.ctx = null;
    this.masterGain = null;
    this.noiseSource = null;
    this.lfoOsc = null;
    this.activeMode = null;

    if (!ctx) return;

    try {
      if (gain) {
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      }
      window.setTimeout(() => {
        try {
          noise?.stop();
          lfo?.stop();
          ctx.close().catch(() => {});
        } catch {
          // Ignore teardown errors
        }
      }, 380);
    } catch {
      // Ignore cleanup errors
    }
  }
}

export const soundscapeEngine = new AmbientSoundscapeEngine();
