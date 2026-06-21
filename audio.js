let audioCtx = null;
let master = null;
let humGain = null;
let lp = null;
let hp = null;
let flickerOsc = null;
let started = false;

function createNoiseBuffer(ctx, seconds = 2) {
  const bufferSize = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.42;
  }

  return buffer;
}

export async function startAudio() {
  if (started) return;
  started = true;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContextClass();

  master = audioCtx.createGain();
  master.gain.value = 0.0;
  master.connect(audioCtx.destination);

  lp = audioCtx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 520;
  lp.Q.value = 0.5;

  hp = audioCtx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 32;

  humGain = audioCtx.createGain();
  humGain.gain.value = 0.035;

  const oscA = audioCtx.createOscillator();
  const oscB = audioCtx.createOscillator();
  const oscC = audioCtx.createOscillator();
  oscA.type = "sine";
  oscB.type = "triangle";
  oscC.type = "sine";
  oscA.frequency.value = 58;
  oscB.frequency.value = 116;
  oscC.frequency.value = 29;

  const lfo = audioCtx.createOscillator();
  const lfoGain = audioCtx.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 0.17;
  lfoGain.gain.value = 42;
  lfo.connect(lfoGain);
  lfoGain.connect(lp.frequency);

  flickerOsc = audioCtx.createOscillator();
  const flickerGain = audioCtx.createGain();
  flickerOsc.type = "triangle";
  flickerOsc.frequency.value = 0.63;
  flickerGain.gain.value = 12;
  flickerOsc.connect(flickerGain);
  flickerGain.connect(humGain.gain);

  const noise = audioCtx.createBufferSource();
  noise.buffer = createNoiseBuffer(audioCtx, 2.0);
  noise.loop = true;

  const noiseGain = audioCtx.createGain();
  noiseGain.gain.value = 0.016;

  oscA.connect(lp);
  oscB.connect(lp);
  oscC.connect(lp);
  noise.connect(noiseGain).connect(lp);
  lp.connect(hp).connect(humGain).connect(master);

  oscA.start();
  oscB.start();
  oscC.start();
  noise.start();
  lfo.start();
  flickerOsc.start();

  await audioCtx.resume();
  master.gain.setTargetAtTime(0.8, audioCtx.currentTime, 0.15);
}

export function setHum(amount) {
  if (!audioCtx || !master || !humGain || !lp) return;

  const a = Math.max(0, Math.min(1, amount));
  const hum = 0.022 + a * 0.028;
  humGain.gain.setTargetAtTime(hum, audioCtx.currentTime, 0.06);
  lp.frequency.setTargetAtTime(430 + a * 180, audioCtx.currentTime, 0.08);
  master.gain.setTargetAtTime(0.75 + a * 0.18, audioCtx.currentTime, 0.08);
}
