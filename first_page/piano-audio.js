// 十二平均律，A4 = 440 Hz。音高由琴键数据中的 MIDI 编号决定。
export function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

export function createPianoAudio({ volume = 0.494, contextFactory } = {}) {
  let context;
  let input;
  let output;
  let muted = false;
  const voices = new Set();

  function prepare(resume = true) {
    if (!context) {
      const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!contextFactory && !AudioContext) {
        throw new Error("当前浏览器不支持 Web Audio，无法演奏钢琴。");
      }
      context = contextFactory ? contextFactory() : new AudioContext({ latencyHint: "interactive" });

      input = context.createDynamicsCompressor();
      input.threshold.value = -14;
      input.knee.value = 18;
      input.ratio.value = 5;
      input.attack.value = 0.003;
      input.release.value = 0.15;

      output = context.createGain();
      output.gain.value = muted ? 0 : volume;
      input.connect(output);
      output.connect(context.destination);
    }

    // 在真实的按键手势中创建并恢复上下文，兼容浏览器的音频限制。
    if (resume && context.state === "suspended" && typeof context.resume === "function" && typeof context.startRendering !== "function") {
      context.resume().catch((error) => {
        stopAll();
        console.error("钢琴音频未能启动：", error);
      });
    }
    return context;
  }

  function noteOn(midi, velocity = 0.9, { when, holdSeconds } = {}) {
    if (!Number.isInteger(midi) || midi < 0 || midi > 127) {
      throw new RangeError("琴键 MIDI 音高必须是 0～127 的整数。");
    }
    const ctx = prepare();
    if (voices.size >= 32) voices.values().next().value.release(true);

    const frequency = midiToFrequency(midi);
    const strength = Math.max(0.05, Math.min(1, velocity));
    const start = Math.max(ctx.currentTime + 0.003, when ?? 0);
    const duration = Math.max(3, 9 - (midi - 36) * 0.09);
    const level = ctx.createGain();
    level.gain.value = 0.15 * strength ** 1.4;
    level.connect(input);

    const partials = [];
    let remaining = 0;
    let released = false;
    let ended = false;
    let stopTime = start + duration;

    function disconnect() {
      if (ended) return;
      ended = true;
      for (const { oscillator, gain } of partials) {
        oscillator.disconnect();
        gain.disconnect();
      }
      level.disconnect();
      voices.delete(voice);
    }

    const voice = {
      release(immediate = false, when = ctx.currentTime) {
        if (ended || (released && !immediate)) return;
        released = true;
        // 快速点击也保留短暂起音；松开后模拟制音器的自然衰减。
        const releaseAt = immediate ? ctx.currentTime : Math.max(when, start + 0.08);
        const gain = level.gain;
        if (typeof gain.cancelAndHoldAtTime === "function") {
          gain.cancelAndHoldAtTime(releaseAt);
        } else {
          const value = gain.value;
          gain.cancelScheduledValues(releaseAt);
          gain.setValueAtTime(Math.max(value, 0.00001), releaseAt);
        }
        gain.setTargetAtTime(0.00001, releaseAt, immediate ? 0.005 : 0.065);
        stopTime = Math.min(stopTime, releaseAt + (immediate ? 0.04 : 0.45));
        for (const { oscillator } of partials) oscillator.stop(stopTime);
      },
      disconnect
    };

    // 叠加基音与衰减更快的泛音，模拟钢琴的敲弦起音和余音。
    const weights = [1, 0.46, 0.27, 0.15, 0.1, 0.065, 0.04, 0.025];
    weights.forEach((weight, index) => {
      const harmonic = index + 1;
      const partialFrequency = frequency * harmonic * Math.sqrt((1 + 0.00008 * harmonic ** 2) / 1.00008);
      if (partialFrequency >= ctx.sampleRate * 0.45) return;

      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const peak = weight * (index ? 0.6 + strength * 0.4 : 1);
      const attack = index ? 0.002 : 0.004;
      const decay = Math.max(0.3, duration / (1 + index * 0.75));
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(partialFrequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak, start + attack);
      gain.gain.exponentialRampToValueAtTime(peak * 0.6, start + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.00001, start + decay);
      oscillator.connect(gain);
      gain.connect(level);
      partials.push({ oscillator, gain });
      remaining++;
      oscillator.onended = () => {
        remaining--;
        if (!remaining) disconnect();
      };
      oscillator.start(start);
      oscillator.stop(stopTime);
    });

    voices.add(voice);
    if (holdSeconds !== undefined) voice.release(false, start + holdSeconds);
    const release = () => voice.release();
    release.cancel = () => voice.release(true);
    return release;
  }

  function unlock() {
    const ctx = prepare(false);
    if (ctx.state === "running" || typeof ctx.startRendering === "function") return Promise.resolve();
    if (ctx.state === "closed") return Promise.reject(new Error("音频上下文已关闭。"));
    return ctx.resume();
  }

  function stopAll() {
    for (const voice of voices) voice.release(true);
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (!output || context.state === "closed") return;
    const now = context.currentTime;
    const gain = output.gain;
    if (typeof gain.cancelAndHoldAtTime === "function") {
      gain.cancelAndHoldAtTime(now);
    } else {
      const current = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(current, now);
    }
    gain.linearRampToValueAtTime(muted ? 0 : volume, now + 0.02);
  }

  async function dispose() {
    stopAll();
    for (const voice of [...voices]) voice.disconnect();
    if (context && context.state !== "closed" && typeof context.close === "function") {
      await context.close();
    }
  }

  return {
    noteOn, stopAll, dispose, unlock, setMuted,
    get muted() { return muted; },
    get currentTime() { return context?.currentTime ?? 0; },
    get state() { return context?.state ?? "uninitialized"; }
  };
}
