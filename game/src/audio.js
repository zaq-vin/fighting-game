// Sound with no audio files: every hit, fireball and the music loop is
// synthesized with WebAudio. It stays silent until a first gesture, because
// browsers will not start audio before one.
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let nextNoteTime = 0;
  let step = 0;

  // A short driving loop: a bass line, a hat tick and a lead that wanders
  // over the ember scale. 132 bpm, 8th-note steps.
  const BPM = 132;
  const STEP_LEN = 60 / BPM / 2;
  const BASS = [55, 0, 55, 0, 65.41, 0, 49, 0, 55, 0, 55, 0, 73.42, 0, 65.41, 0];
  const LEAD = [220, 0, 261.63, 329.63, 0, 293.66, 0, 261.63, 220, 0, 246.94, 0, 293.66, 329.63, 0, 392];

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq, when = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function scheduleStep() {
    if (!ctx) return;
    while (nextNoteTime < ctx.currentTime + 0.25) {
      const i = step % 16;
      const bass = BASS[i];
      if (bass > 0) tone(bass, STEP_LEN * 0.9, 'triangle', 0.5, nextNoteTime - ctx.currentTime);
      if (i % 2 === 0) noise(0.03, 0.12, 6000, nextNoteTime - ctx.currentTime);
      const lead = LEAD[i];
      if (lead > 0) tone(lead, STEP_LEN * 0.8, 'square', 0.1, nextNoteTime - ctx.currentTime);
      nextNoteTime += STEP_LEN;
      step += 1;
    }
  }

  return {
    /** Call from a user gesture; starts the music loop. */
    ensure() {
      if (!ensure()) return;
      if (musicTimer !== null) return;
      nextNoteTime = ctx.currentTime + 0.1;
      step = 0;
      musicTimer = window.setInterval(scheduleStep, 90);
    },
    sfx(name) {
      if (!ctx) return;
      if (name === 'hit') {
        noise(0.09, 0.5, 900);
        tone(160, 0.1, 'sine', 0.6, 0, 60);
      } else if (name === 'heavy') {
        noise(0.14, 0.6, 500);
        tone(110, 0.18, 'sine', 0.7, 0, 45);
      } else if (name === 'block') {
        tone(1400, 0.05, 'square', 0.2);
        noise(0.04, 0.2, 3200);
      } else if (name === 'fireball') {
        noise(0.3, 0.4, 1400);
        tone(320, 0.3, 'sawtooth', 0.16, 0, 720);
      } else if (name === 'ko') {
        tone(70, 0.7, 'sine', 0.9, 0, 28);
        noise(0.5, 0.5, 300);
      } else if (name === 'round') {
        tone(392, 0.14, 'square', 0.25);
        tone(523.25, 0.2, 'square', 0.25, 0.14);
      } else if (name === 'jump') {
        tone(280, 0.12, 'sine', 0.18, 0, 520);
      }
    },
  };
}
