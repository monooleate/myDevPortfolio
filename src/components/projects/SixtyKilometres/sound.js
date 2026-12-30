/** Wind over the road, waves, crickets and a deep hum in space; all from noise and sines. */
export function createSound() {
  const audio = new (window.AudioContext || window.webkitAudioContext)();
  const noise = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const out = audio.createGain();
  out.connect(audio.destination);
  const voice = (source, ...chain) => {
    const gain = audio.createGain();
    gain.gain.value = 0;
    [source, ...chain, gain, out].reduce((a, b) => a.connect(b));
    source.start();
    return gain.gain;
  };
  const hiss = () => {
    const s = audio.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    return s;
  };
  const filter = (type, f, q = 0.7) => {
    const b = audio.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  const sine = (f) => {
    const o = audio.createOscillator();
    o.frequency.value = f;
    return o;
  };
  // a slow or quick pulse on a volume
  const pulse = (rate, depth) => {
    const g = audio.createGain();
    g.gain.value = 1 - depth;
    const l = sine(rate);
    const d = audio.createGain();
    d.gain.value = depth;
    l.connect(d).connect(g.gain);
    l.start();
    return g;
  };
  const wind = voice(hiss(), filter('bandpass', 420, 0.5), pulse(0.13, 0.35));
  const sea = voice(hiss(), filter('lowpass', 700), pulse(0.11, 0.6));
  const bugs = voice(sine(4300), pulse(17, 0.5), pulse(0.9, 0.5));
  const space = [voice(sine(55), pulse(0.07, 0.3)), voice(sine(82.6), pulse(0.05, 0.4)), voice(sine(110.4), pulse(0.09, 0.5))];
  const set = (g, v) => g.setTargetAtTime(v, audio.currentTime, 0.5);
  return {
    mood(m, moving) {
      const near = 1 - 0.8 * m.fly;
      set(wind, (0.012 + (moving ? 0.045 : 0)) * near * (1 - m.space * 0.8) + 0.06 * m.lava + 0.12 * m.flash);
      set(sea, 0.075 * Math.max(m.seaL, m.seaR) * near);
      set(bugs, 0.006 * m.green * near * (1 - m.flash));
      space.forEach((g, i) => set(g, (0.05 - i * 0.012) * Math.max(m.space * m.road, m.ember, m.fly * 0.5)));
    },
    close: () => audio.close(),
  };
}
