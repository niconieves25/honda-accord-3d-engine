// The car's voice, made here from the machine's own numbers: no recordings.
// One engine cycle is four exhaust pulses in firing order. It is written at five speeds, so the pipe keeps its own
// resonance as the revs climb, and the two nearest are mixed.
const AT = [650, 1200, 2200, 3800, 6000], TAU = Math.PI * 2;

function cycles(rate, rpm, pull) {
  const turns = Math.max(8, Math.round(rpm / 160)) * 2, gap = rate * 30 / rpm, n = Math.round(gap * turns * 2), out = new Float32Array(n);let seed = 7;const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  const uneven = [1, .9, 1.05, .93]; // no two cylinders sound alike
  for (let i = 0; i < turns * 2; i++) {
    const t0 = i * gap, a = uneven[i % 4] * (1 + rnd() * (pull ? .10 : .22)), long = rate * .09;
    for (let j = 0; j < long; j++) {
      const t = j / rate, k = Math.floor(t0 + j) % n, rise = Math.min(1, j / (rate * (pull ? .0009 : .0022)));
      out[k] += a * rise * (Math.exp(-t * 58) * Math.sin(TAU * 76 * t) * 1.1 + Math.exp(-t * 85) * Math.sin(TAU * 148 * t + .6) * .7 + Math.exp(-t * 130) * Math.sin(TAU * 310 * t) * (pull ? .5 : .16) + Math.exp(-t * 210) * Math.sin(TAU * 720 * t) * (pull ? .24 : .05) + Math.exp(-t * 260) * rnd() * (pull ? .5 : .22));
    }
  }
  let top = 0;for (const x of out) top = Math.max(top, Math.abs(x));for (let i = 0; i < n; i++) out[i] *= .8 / top;return out;
}
export function createSound() {
  let ctx = null, on = true, master, voices = [], noise, nodes = {};
  const gain = (to, v = 0) => { const g = ctx.createGain();g.gain.value = v;g.connect(to);return g; }, set = (p, v, t = .03) => p.setTargetAtTime(v, ctx.currentTime, t);
  function hiss(type, freq, q, to) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = gain(to);s.buffer = noise;s.loop = true;f.type = type;f.frequency.value = freq;f.Q.value = q;s.connect(f).connect(g);s.start();return {f: f.frequency, g: g.gain}; }
  function wake() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume();return; }
    const Audio = window.AudioContext ?? window.webkitAudioContext;if (!Audio) return;ctx = new Audio();
    const squeeze = ctx.createDynamicsCompressor(), floor = ctx.createBiquadFilter();floor.type = 'highpass';floor.frequency.value = 24;squeeze.connect(floor).connect(ctx.destination);master = gain(squeeze, on ? .8 : 0);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);{ const d = noise.getChannelData(0);for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const cabin = ctx.createBiquadFilter();cabin.type = 'lowpass';cabin.frequency.value = 900;cabin.connect(master);nodes.cabin = cabin.frequency;
    for (const rpm of AT) for (const pull of [0, 1]) { const data = cycles(ctx.sampleRate, rpm, pull), buf = ctx.createBuffer(1, data.length, ctx.sampleRate);buf.copyToChannel(data, 0);const s = ctx.createBufferSource(), g = gain(cabin);s.buffer = buf;s.loop = true;s.connect(g);s.start();voices.push({rpm, pull, g: g.gain, speed: s.playbackRate}); }
    nodes.intake = hiss('bandpass', 420, .8, cabin);nodes.tyre = hiss('lowpass', 260, .4, master);nodes.wind = hiss('bandpass', 900, .4, master);nodes.grind = hiss('bandpass', 1900, 2.5, master);
    const o = ctx.createOscillator(), whine = gain(cabin);o.type = 'sawtooth';o.frequency.value = 90;o.connect(whine);o.start();nodes.starter = {f: o.frequency, g: whine.gain};
  }
  function thump(freq, loud, long = .09) { if (!ctx) return;const o = ctx.createOscillator(), g = gain(master), t = ctx.currentTime;o.frequency.setValueAtTime(freq, t);o.frequency.exponentialRampToValueAtTime(freq * .45, t + long);g.gain.setValueAtTime(loud, t);g.gain.exponentialRampToValueAtTime(.0008, t + long);o.connect(g);o.start(t);o.stop(t + long + .02); }
  function rasp(long) { if (!ctx) return;const t = ctx.currentTime, p = nodes.grind.g;p.cancelScheduledValues(t);p.setValueAtTime(0, t);for (let i = 0; i < long * 34; i++) p.setValueAtTime(i % 2 ? .05 : .3, t + i / 34);p.setValueAtTime(0, t + long); }
  return {
    wake, get on() { return on; }, toggle() { on = !on;if (ctx) set(master.gain, on ? .8 : 0, .05);return on; },
    hush(quiet) { if (ctx) set(master.gain, quiet || !on ? 0 : .8, .1); },
    event(type) { if (type === 'shift') { thump(150, .3);setTimeout(() => thump(95, .22), 45); } if (type === 'grind') rasp(.42);if (type === 'locked') thump(230, .25, .05);if (type === 'stall') { thump(60, .7, .25);setTimeout(() => thump(48, .45, .2), 130); } if (type === 'key') thump(900, .06, .03); },
    update(s, rpm, outside) {
      if (!ctx) return;const live = Math.min(1, rpm / 420) * (s.running ? 1 : .35), pull = Math.min(1, Math.max(0, s.load * 1.25 - .12));set(nodes.cabin, outside ? 5200 : 520 + 1500 * pull + rpm * .16);
      for (const v of voices) {
        const i = AT.indexOf(v.rpm), lo = AT[i - 1] ?? v.rpm, hi = AT[i + 1] ?? v.rpm;let k = rpm <= v.rpm ? (i ? (rpm - lo) / (v.rpm - lo) : 1) : (i < AT.length - 1 ? (hi - rpm) / (hi - v.rpm) : 1);k = Math.sqrt(Math.max(0, k));
        set(v.speed, Math.max(.05, rpm / v.rpm), .012);set(v.g, k * live * (v.pull ? .75 * Math.sqrt(pull) : .5 * Math.sqrt(1 - pull)) * (.55 + rpm / 9000));
      }
      const go = Math.abs(s.v);set(nodes.intake.g, live * pull * .10 * (.3 + rpm / 5000));set(nodes.intake.f, 260 + rpm * .11);set(nodes.tyre.g, Math.min(.5, go * .013));set(nodes.tyre.f, 140 + go * 9);set(nodes.wind.g, Math.min(.14, (go / 45) ** 2 * .16));
      set(nodes.starter.g, s.cranking ? .07 * (1 + .5 * Math.sin(s.crankAngle * 2)) : 0, .01);set(nodes.starter.f, 60 + rpm * .75);
    },
  };
}
