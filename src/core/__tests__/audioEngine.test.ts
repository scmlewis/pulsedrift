import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine } from '../audioEngine';

function installMockAudioContext() {
  const stopSpies: ReturnType<typeof vi.fn>[] = [];
  const disconnectSpies: ReturnType<typeof vi.fn>[] = [];

  class MockAudioContext {
    public currentTime = 0;
    public sampleRate = 8000;
    public state = 'running';
    public destination = {};
    resume = vi.fn(() => Promise.resolve());

    createGain() {
      const disconnect = vi.fn();
      disconnectSpies.push(disconnect);
      return {
        gain: {
          value: 1,
          setValueAtTime: vi.fn(),
          linearRampToValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
          setTargetAtTime: vi.fn(),
          cancelScheduledValues: vi.fn()
        },
        connect: vi.fn(),
        disconnect
      };
    }

    createOscillator() {
      const stop = vi.fn();
      const disconnect = vi.fn();
      stopSpies.push(stop);
      disconnectSpies.push(disconnect);
      return {
        type: 'sine',
        frequency: {
          value: 440,
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn()
        },
        connect: vi.fn(),
        disconnect,
        start: vi.fn(),
        stop
      };
    }

    createBiquadFilter() {
      const disconnect = vi.fn();
      disconnectSpies.push(disconnect);
      return {
        type: 'lowpass',
        frequency: { value: 1000 },
        Q: { value: 1 },
        connect: vi.fn(),
        disconnect
      };
    }

    createBuffer(_channels: number, length: number) {
      const data = new Float32Array(length);
      return { getChannelData: () => data };
    }

    createBufferSource() {
      const stop = vi.fn();
      const disconnect = vi.fn();
      stopSpies.push(stop);
      disconnectSpies.push(disconnect);
      return {
        buffer: null,
        loop: false,
        connect: vi.fn(),
        disconnect,
        start: vi.fn(),
        stop
      };
    }
  }

  (window as unknown as { AudioContext: unknown }).AudioContext = MockAudioContext;
  return { stopSpies, disconnectSpies };
}

describe('AudioEngine', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('plays procedural bells and tears down procedural ambient nodes cleanly', async () => {
    const { stopSpies, disconnectSpies } = installMockAudioContext();
    const engine = new AudioEngine();

    engine.playBell('singing-bowl', 1, false);
    await engine.startAmbient('waves', 100);
    expect(engine.isPlayingAmbient()).toBe(true);

    engine.stopAmbientImmediate();
    expect(engine.isPlayingAmbient()).toBe(false);
    expect(stopSpies.some((fn) => fn.mock.calls.length > 0)).toBe(true);
    expect(disconnectSpies.some((fn) => fn.mock.calls.length > 0)).toBe(true);
  });
});
