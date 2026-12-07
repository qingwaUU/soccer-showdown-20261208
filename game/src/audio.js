// Soccer Showdown — sound. Every effect is synthesised with WebAudio
// oscillators and filtered noise: no audio files, no network, nothing to load.
window.SS = window.SS || {};
SS.audio = (function () {
  let ctx = null;
  let master = null;
  let muted = false;
  let crowdGain = null;
  let crowdSource = null;

  function ensureContext() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  // Called from the first user gesture so the browser allows sound.
  function unlock() {
    const c = ensureContext();
    if (c && c.state === 'suspended') c.resume();
    startCrowdBed();
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.2, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g);
    g.connect(master);
    osc.start();
    osc.stop(c.currentTime + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (muted) return;
    const c = ensureContext();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 900;
    filter.Q.value = 0.8;
    const g = c.createGain();
    g.gain.value = vol || 0.3;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start();
  }

  // A low crowd murmur that runs under play and swells after a goal.
  function startCrowdBed() {
    if (muted || crowdSource || !ctx) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    crowdSource = ctx.createBufferSource();
    crowdSource.buffer = buf;
    crowdSource.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.035;
    crowdSource.connect(filter);
    filter.connect(crowdGain);
    crowdGain.connect(master);
    crowdSource.start();
  }

  function setCrowdLevel(level) {
    if (crowdGain && ctx) crowdGain.gain.setTargetAtTime(0.03 + level * 0.12, ctx.currentTime, 0.4);
  }

  function kick() {
    tone(140, 0.09, 'sine', 0.35, 55);
    noiseBurst(0.06, 0.12, 500);
  }

  function pass() {
    tone(220, 0.07, 'triangle', 0.18, 160);
  }

  function whistle(blasts) {
    const c = ensureContext();
    if (!c || muted) return;
    for (let i = 0; i < blasts; i++) {
      setTimeout(() => tone(2350, 0.28, 'square', 0.12), i * 320);
    }
  }

  function goalCheer() {
    noiseBurst(1.8, 0.5, 1100);
    tone(523, 0.5, 'triangle', 0.15, 784);
    tone(659, 0.5, 'triangle', 0.12, 880);
    setCrowdLevel(1);
  }

  function click() {
    tone(660, 0.05, 'square', 0.08);
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }

  return { unlock, kick, pass, whistle, goalCheer, click, toggleMute, setCrowdLevel };
})();
