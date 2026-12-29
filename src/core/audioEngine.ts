import type { AmbientSoundId, BellSoundId } from '../types';
import { getCustomAudioBlob } from './customAudioDb';

/**
 * Clean, self-contained Web Audio API engine for PulseDrift.
 * - Procedural bell synthesis (singing bowl, soft gong, temple bell)
 * - Procedural ambient soundscapes (rain, waves, forest, wind, zen, fire, brownNoise, chants)
 * - Persistent custom audio playback via IndexedDB Blobs
 * - Proper gain envelope fading & full node/timer cleanup (fixes legacy node leaks)
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private ambientStoppables: { stop: () => void }[] = [];
  private birdTimerId: ReturnType<typeof setTimeout> | null = null;
  private previewTimerId: ReturnType<typeof setTimeout> | null = null;
  private activeObjectUrl: string | null = null;
  private volume = 0.7;
  private isAmbientPlaying = false;
  private currentAmbient: AmbientSoundId = 'silence';

  public init(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public setVolume(vol: number): void {
    this.volume = Math.min(1, Math.max(0, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public isPlayingAmbient(): boolean {
    return this.isAmbientPlaying;
  }

  public playBell(bell: BellSoundId, volumeMultiplier = 1, isCompletion = false): void {
    if (bell === 'silence') return;
    const ctx = this.init();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    switch (bell) {
      case 'singing-bowl':
        this.synthSingingBowl(ctx, now, volumeMultiplier, isCompletion);
        break;
      case 'soft-gong':
        this.synthSoftGong(ctx, now, volumeMultiplier, isCompletion);
        break;
      case 'bell':
        this.synthTempleBell(ctx, now, volumeMultiplier, isCompletion);
        break;
    }
  }

  public async startAmbient(sound: AmbientSoundId, fadeMs = 2000): Promise<void> {
    this.clearPreviewTimeout();
    this.stopAmbientImmediate();

    if (sound === 'silence') return;

    const ctx = this.init();
    if (!ctx || !this.masterGain) return;

    this.currentAmbient = sound;
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.ambientGain.connect(this.masterGain);

    if (sound.startsWith('custom_')) {
      const id = sound.slice('custom_'.length);
      const blob = await getCustomAudioBlob(id);
      if (!blob || this.currentAmbient !== sound) {
        this.stopAmbientImmediate();
        return;
      }
      const url = URL.createObjectURL(blob);
      this.activeObjectUrl = url;
      const audio = new Audio(url);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';

      const source = ctx.createMediaElementSource(audio);
      source.connect(this.ambientGain);
      this.ambientNodes.push(source);
      this.ambientStoppables.push({
        stop: () => {
          audio.pause();
          audio.currentTime = 0;
        }
      });
      await audio.play().catch(() => {});
    } else {
      switch (sound) {
        case 'rain':
          this.synthRain(ctx, this.ambientGain);
          break;
        case 'waves':
          this.synthWaves(ctx, this.ambientGain);
          break;
        case 'forest':
          this.synthForest(ctx, this.ambientGain);
          break;
        case 'wind':
          this.synthWind(ctx, this.ambientGain);
          break;
        case 'zen':
          this.synthZen(ctx, this.ambientGain);
          break;
        case 'fire':
          this.synthFire(ctx, this.ambientGain);
          break;
        case 'brownNoise':
          this.synthBrownNoise(ctx, this.ambientGain);
          break;
        case 'chants':
          this.synthChants(ctx, this.ambientGain);
          break;
      }
    }

    this.isAmbientPlaying = true;
    const fadeSec = Math.max(0.05, fadeMs / 1000);
    this.ambientGain.gain.linearRampToValueAtTime(1, ctx.currentTime + fadeSec);
  }

  public previewAmbient(sound: AmbientSoundId, durationMs = 3500): void {
    void this.startAmbient(sound, 400);
    if (sound === 'silence') return;
    this.previewTimerId = setTimeout(() => {
      this.stopAmbient(1000);
      this.previewTimerId = null;
    }, durationMs);
  }

  public stopAmbient(fadeMs = 1200): void {
    this.clearPreviewTimeout();
    if (!this.isAmbientPlaying || !this.ctx || !this.ambientGain) {
      this.stopAmbientImmediate();
      return;
    }

    const ctx = this.ctx;
    const gain = this.ambientGain;
    const fadeSec = Math.max(0.05, fadeMs / 1000);

    try {
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + fadeSec);
    } catch {
      // ignore scheduling errors in mocks
    }

    // Stop bird timer right away so no new chirps fire during fade
    if (this.birdTimerId) {
      clearTimeout(this.birdTimerId);
      this.birdTimerId = null;
    }

    const stoppables = [...this.ambientStoppables];
    const nodes = [...this.ambientNodes];
    const objectUrl = this.activeObjectUrl;

    this.ambientStoppables = [];
    this.ambientNodes = [];
    this.ambientGain = null;
    this.activeObjectUrl = null;
    this.isAmbientPlaying = false;
    this.currentAmbient = 'silence';

    setTimeout(() => {
      this.teardownNodes(stoppables, nodes, gain, objectUrl);
    }, fadeMs + 60);
  }

  public stopAmbientImmediate(): void {
    this.clearPreviewTimeout();
    if (this.birdTimerId) {
      clearTimeout(this.birdTimerId);
      this.birdTimerId = null;
    }
    this.teardownNodes(
      this.ambientStoppables,
      this.ambientNodes,
      this.ambientGain,
      this.activeObjectUrl
    );
    this.ambientStoppables = [];
    this.ambientNodes = [];
    this.ambientGain = null;
    this.activeObjectUrl = null;
    this.isAmbientPlaying = false;
    this.currentAmbient = 'silence';
  }

  private clearPreviewTimeout(): void {
    if (this.previewTimerId) {
      clearTimeout(this.previewTimerId);
      this.previewTimerId = null;
    }
  }

  private teardownNodes(
    stoppables: { stop: () => void }[],
    nodes: AudioNode[],
    gain: GainNode | null,
    objectUrl: string | null
  ): void {
    for (const s of stoppables) {
      try {
        s.stop();
      } catch {
        // already stopped
      }
    }
    for (const n of nodes) {
      try {
        n.disconnect();
      } catch {
        // already disconnected
      }
    }
    if (gain) {
      try {
        gain.disconnect();
      } catch {
        // ignore
      }
    }
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }

  // ---- Bell Synthesizers ----

  private synthSingingBowl(
    ctx: AudioContext,
    now: number,
    volumeMultiplier: number,
    isCompletion: boolean
  ): void {
    const duration = isCompletion ? 8 : 5;
    const frequencies = isCompletion ? [220, 330, 440, 550] : [220, 330, 440];

    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.98, now + duration);

      const vibrato = ctx.createOscillator();
      const vibGain = ctx.createGain();
      vibrato.frequency.value = 4 + i;
      vibGain.gain.value = 2;
      vibrato.connect(vibGain);
      vibGain.connect(osc.frequency);
      vibrato.start(now);
      vibrato.stop(now + duration);

      const baseVol = 0.15 * volumeMultiplier * (1 - i * 0.2);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(baseVol, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + duration);
    });
  }

  private synthSoftGong(
    ctx: AudioContext,
    now: number,
    volumeMultiplier: number,
    isCompletion: boolean
  ): void {
    const duration = isCompletion ? 6 : 4;
    const freq = isCompletion ? 80 : 100;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.3 * volumeMultiplier, now + 0.01);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc1.connect(gain1);
    gain1.connect(this.masterGain!);
    osc1.start(now);
    osc1.stop(now + duration);

    [2, 3, 4.5].forEach((mult, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * mult, now);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime((0.1 * volumeMultiplier) / (i + 1), now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.7);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + duration);
    });
  }

  private synthTempleBell(
    ctx: AudioContext,
    now: number,
    volumeMultiplier: number,
    isCompletion: boolean
  ): void {
    const duration = isCompletion ? 5 : 3;
    const baseFreq = 800;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.95, now + duration);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.2 * volumeMultiplier, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + duration);

    [2, 2.4, 3].forEach((mult, i) => {
      const oscH = ctx.createOscillator();
      const gainH = ctx.createGain();
      oscH.type = 'sine';
      oscH.frequency.value = baseFreq * mult;
      gainH.gain.setValueAtTime(0, now);
      gainH.gain.linearRampToValueAtTime((0.08 * volumeMultiplier) / (i + 1), now + 0.002);
      gainH.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.5);
      oscH.connect(gainH);
      gainH.connect(this.masterGain!);
      oscH.start(now);
      oscH.stop(now + duration);
    });
  }

  // ---- Ambient Synthesizers ----

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown'): AudioBuffer {
    const bufferSize = 2 * ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'brown') {
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.5;
      } else if (type === 'pink') {
        data[i] = (lastOut + 0.05 * white) / 1.05;
        lastOut = data[i];
        data[i] *= 2;
      } else {
        data[i] = white;
      }
    }
    return buffer;
  }

  private synthRain(ctx: AudioContext, dest: AudioNode): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 'pink');
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;

    const gain = ctx.createGain();
    gain.gain.value = 0.55;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start();

    this.ambientStoppables.push(noise);
    this.ambientNodes.push(noise, filter, gain);
  }

  private synthWaves(ctx: AudioContext, dest: AudioNode): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 'pink');
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 400;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.1;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 280;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = ctx.createGain();
    gain.gain.value = 0.6;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    noise.start();
    lfo.start();
    this.ambientStoppables.push(noise, lfo);
    this.ambientNodes.push(noise, lfo, lfoGain, filter, gain);
  }

  private synthForest(ctx: AudioContext, dest: AudioNode): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 'pink');
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 750;
    const gain = ctx.createGain();
    gain.gain.value = 0.25;
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start();

    this.ambientStoppables.push(noise);
    this.ambientNodes.push(noise, filter, gain);

    const scheduleBird = () => {
      if (!this.isAmbientPlaying || this.currentAmbient !== 'forest') return;
      const now = ctx.currentTime;
      const baseFreq = 2800 + Math.random() * 1800;
      const chirps = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < chirps; i++) {
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, now + i * 0.2);
        osc.frequency.exponentialRampToValueAtTime(baseFreq + 700, now + i * 0.2 + 0.05);
        osc.frequency.exponentialRampToValueAtTime(baseFreq, now + i * 0.2 + 0.15);

        oscGain.gain.setValueAtTime(0, now + i * 0.2);
        oscGain.gain.linearRampToValueAtTime(0.18, now + i * 0.2 + 0.05);
        oscGain.gain.linearRampToValueAtTime(0, now + i * 0.2 + 0.15);

        osc.connect(oscGain);
        oscGain.connect(dest);
        osc.start(now + i * 0.2);
        osc.stop(now + i * 0.2 + 0.2);
      }
      this.birdTimerId = setTimeout(scheduleBird, 3500 + Math.random() * 5500);
    };
    this.birdTimerId = setTimeout(scheduleBird, 1200);
  }

  private synthWind(ctx: AudioContext, dest: AudioNode): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 'pink');
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 450;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.06;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 320;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const gain = ctx.createGain();
    gain.gain.value = 0.45;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    noise.start();
    lfo.start();
    this.ambientStoppables.push(noise, lfo);
    this.ambientNodes.push(noise, lfo, lfoGain, filter, gain);
  }

  private synthZen(ctx: AudioContext, dest: AudioNode): void {
    const now = ctx.currentTime;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1200;
    lowpass.connect(dest);

    const chord = [261.63, 329.63, 392.0, 523.25];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      osc.connect(gain);
      gain.connect(lowpass);
      osc.start(now);
      this.ambientStoppables.push(osc);
      this.ambientNodes.push(osc, gain);
    });
    this.ambientNodes.push(lowpass);
  }

  private synthFire(ctx: AudioContext, dest: AudioNode): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 'brown');
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    const gain = ctx.createGain();
    gain.gain.value = 0.7;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start();

    this.ambientStoppables.push(noise);
    this.ambientNodes.push(noise, filter, gain);
  }

  private synthBrownNoise(ctx: AudioContext, dest: AudioNode): void {
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 'brown');
    noise.loop = true;

    const gain = ctx.createGain();
    gain.gain.value = 0.55;

    noise.connect(gain);
    gain.connect(dest);
    noise.start();

    this.ambientStoppables.push(noise);
    this.ambientNodes.push(noise, gain);
  }

  private synthChants(ctx: AudioContext, dest: AudioNode): void {
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 600;
    filter.connect(dest);

    const drone = ctx.createOscillator();
    drone.type = 'sawtooth';
    drone.frequency.value = 65.41;

    const fifth = ctx.createOscillator();
    fifth.type = 'sine';
    fifth.frequency.value = 98.0;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.18;
    const fifthGain = ctx.createGain();
    fifthGain.gain.value = 0.12;

    drone.connect(droneGain);
    droneGain.connect(filter);
    fifth.connect(fifthGain);
    fifthGain.connect(filter);

    drone.start(now);
    fifth.start(now);

    this.ambientStoppables.push(drone, fifth);
    this.ambientNodes.push(drone, fifth, droneGain, fifthGain, filter);
  }
}

export const audioEngine = new AudioEngine();
