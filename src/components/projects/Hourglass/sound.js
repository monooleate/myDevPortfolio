/** The hiss of falling sand, and from near a soft tone for every birth and death. */
export function createSound() {
  const audio = new (window.AudioContext || window.webkitAudioContext)();
  const noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (0.55 + 0.45 * Math.random() ** 6);
  const source = audio.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const band = audio.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 5200;
  band.Q.value = 0.7;
  const hiss = audio.createGain();
  hiss.gain.value = 0;
  source.connect(band).connect(hiss).connect(audio.destination);
  source.start();
  return {
    level(v) { hiss.gain.setTargetAtTime(v, audio.currentTime, 0.4); },
    tone(kind) {
      const wave = audio.createOscillator();
      wave.frequency.value = kind === 'birth' ? 784 : 261.6;
      const gain = audio.createGain();
      const t = audio.currentTime;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(kind === 'birth' ? 0.035 : 0.055, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'birth' ? 0.7 : 1.3));
      wave.connect(gain).connect(audio.destination);
      wave.start(t);
      wave.stop(t + 1.4);
    },
    close: () => audio.close(),
  };
}
