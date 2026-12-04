export type NatureSoundType = 'morning-forest' | 'wind' | 'rain' | 'ocean' | 'river-forest' | 'night';

/**
 * Procedural Web Audio engine generating multi-layered, non-repetitive
 * natural environmental soundscapes with smooth fade-in/fade-out.
 * Works offline across Android, iOS, and Desktop without external MP3 failures.
 */
export class NatureAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];
  private volume = 0.65;
  private muted = false;
  private running = false;

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private createLoopingNoise(ctx: AudioContext, buffer: AudioBuffer): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start(0, Math.random() * 2);
    this.activeNodes.push(src);
    return src;
  }

  private scheduleBirdChirps(ctx: AudioContext, dest: AudioNode) {
    const triggerBird = () => {
      if (!this.running || !this.ctx) return;

      const now = ctx.currentTime;
      const panner = ctx.createStereoPanner();
      panner.pan.value = (Math.random() - 0.5) * 1.4;
      panner.connect(dest);

      const notes = 2 + Math.floor(Math.random() * 3);
      const baseFreq = 2200 + Math.random() * 1400;

      for (let n = 0; n < notes; n++) {
        const start = now + n * (0.12 + Math.random() * 0.08);
        const dur = 0.07 + Math.random() * 0.06;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const f0 = baseFreq + (Math.random() - 0.5) * 350;
        osc.frequency.setValueAtTime(f0, start);
        osc.frequency.exponentialRampToValueAtTime(f0 * (1.15 + Math.random() * 0.2), start + dur * 0.6);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.92, start + dur);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.035 + Math.random() * 0.025, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        osc.connect(gain);
        gain.connect(panner);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      }

      const nextMs = 2200 + Math.random() * 4200;
      const tid = window.setTimeout(triggerBird, nextMs);
      this.activeTimers.push(tid);
    };

    const initialTid = window.setTimeout(triggerBird, 900);
    this.activeTimers.push(initialTid);
  }

  private addWindLayer(ctx: AudioContext, noiseBuf: AudioBuffer, dest: AudioNode, gainAmt = 0.35) {
    const src = this.createLoopingNoise(ctx, noiseBuf);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 1.6;

    // Slow organic wind gust LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 210;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const gain = ctx.createGain();
    gain.gain.value = gainAmt;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    this.activeNodes.push(lfo, filter, gain);
  }

  private addRainLayer(ctx: AudioContext, noiseBuf: AudioBuffer, dest: AudioNode) {
    // Steady soft rain wash
    const src = this.createLoopingNoise(ctx, noiseBuf);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 320;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.42;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(rainGain);
    rainGain.connect(dest);
    this.activeNodes.push(hp, lp, rainGain);

    // Occasional distant gentle thunder swell
    const triggerThunder = () => {
      if (!this.running || !this.ctx) return;
      const now = ctx.currentTime;
      const tSrc = ctx.createBufferSource();
      tSrc.buffer = noiseBuf;
      const tFilter = ctx.createBiquadFilter();
      tFilter.type = 'lowpass';
      tFilter.frequency.setValueAtTime(85, now);
      tFilter.frequency.exponentialRampToValueAtTime(38, now + 4.5);

      const tGain = ctx.createGain();
      tGain.gain.setValueAtTime(0.0001, now);
      tGain.gain.linearRampToValueAtTime(0.28, now + 0.9);
      tGain.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);

      tSrc.connect(tFilter);
      tFilter.connect(tGain);
      tGain.connect(dest);
      tSrc.start(now);
      tSrc.stop(now + 5.5);

      const tid = window.setTimeout(triggerThunder, 14000 + Math.random() * 14000);
      this.activeTimers.push(tid);
    };

    const initTid = window.setTimeout(triggerThunder, 4500);
    this.activeTimers.push(initTid);
  }

  private addOceanLayer(ctx: AudioContext, noiseBuf: AudioBuffer, dest: AudioNode) {
    const src = this.createLoopingNoise(ctx, noiseBuf);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const waveGain = ctx.createGain();
    waveGain.gain.value = 0.25;

    // 10-second gentle ocean wave swell
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.1;
    const lfoFreq = ctx.createGain();
    lfoFreq.gain.value = 340;
    const lfoAmp = ctx.createGain();
    lfoAmp.gain.value = 0.22;

    lfo.connect(lfoFreq);
    lfoFreq.connect(filter.frequency);
    lfo.connect(lfoAmp);
    lfoAmp.connect(waveGain.gain);
    lfo.start();

    src.connect(filter);
    filter.connect(waveGain);
    waveGain.connect(dest);
    this.activeNodes.push(lfo, filter, waveGain);
  }

  private addRiverLayer(ctx: AudioContext, noiseBuf: AudioBuffer, dest: AudioNode) {
    const src = this.createLoopingNoise(ctx, noiseBuf);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 780;
    bp.Q.value = 0.85;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.24;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);
    lfo.start();

    const gain = ctx.createGain();
    gain.gain.value = 0.36;

    src.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    this.activeNodes.push(lfo, bp, gain);
  }

  private scheduleNightCrickets(ctx: AudioContext, dest: AudioNode) {
    const triggerCricket = () => {
      if (!this.running || !this.ctx) return;
      const now = ctx.currentTime;
      const panner = ctx.createStereoPanner();
      panner.pan.value = (Math.random() - 0.5) * 1.2;
      panner.connect(dest);

      const pulses = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < pulses; i++) {
        const start = now + i * 0.09;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 3900 + Math.random() * 250;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.012, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
        osc.connect(gain);
        gain.connect(panner);
        osc.start(start);
        osc.stop(start + 0.07);
      }

      const tid = window.setTimeout(triggerCricket, 2500 + Math.random() * 3500);
      this.activeTimers.push(tid);
    };
    const initTid = window.setTimeout(triggerCricket, 1200);
    this.activeTimers.push(initTid);
  }

  public async start(soundType: NatureSoundType): Promise<void> {
    this.stopImmediate();
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    const targetGain = this.muted ? 0.0001 : this.volume * 0.85;
    masterGain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 1.6);
    masterGain.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = masterGain;
    this.running = true;

    const noiseBuf = this.createPinkNoiseBuffer(ctx, 6);

    switch (soundType) {
      case 'morning-forest':
        this.addWindLayer(ctx, noiseBuf, masterGain, 0.24);
        this.scheduleBirdChirps(ctx, masterGain);
        break;
      case 'wind':
        this.addWindLayer(ctx, noiseBuf, masterGain, 0.42);
        break;
      case 'rain':
        this.addRainLayer(ctx, noiseBuf, masterGain);
        break;
      case 'ocean':
        this.addOceanLayer(ctx, noiseBuf, masterGain);
        break;
      case 'river-forest':
        this.addRiverLayer(ctx, noiseBuf, masterGain);
        this.scheduleBirdChirps(ctx, masterGain);
        break;
      case 'night':
        this.addWindLayer(ctx, noiseBuf, masterGain, 0.22);
        this.scheduleNightCrickets(ctx, masterGain);
        break;
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.85, this.ctx.currentTime, 0.08);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const target = muted ? 0.0001 : this.volume * 0.85;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    }
  }

  public fadeOutAndStop() {
    this.running = false;
    this.activeTimers.forEach((id) => clearTimeout(id));
    this.activeTimers = [];

    if (this.masterGain && this.ctx) {
      const ctxRef = this.ctx;
      this.masterGain.gain.setTargetAtTime(0.0001, ctxRef.currentTime, 0.25);
      window.setTimeout(() => {
        ctxRef.close().catch(() => {});
      }, 650);
      this.ctx = null;
      this.masterGain = null;
      this.activeNodes = [];
    } else {
      this.stopImmediate();
    }
  }

  public stopImmediate() {
    this.running = false;
    this.activeTimers.forEach((id) => clearTimeout(id));
    this.activeTimers = [];
    this.activeNodes.forEach((node) => {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    });
    this.activeNodes = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
  }
}
