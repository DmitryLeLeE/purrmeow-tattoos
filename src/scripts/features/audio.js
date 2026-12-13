/* WebAudio-ядро: общий контекст, мастер-гейн, анализатор, 8-бит клики и жужжание машинки.
   Синт (synth.js) пользуется тем же контекстом и анализатором, поэтому состояние
   «играет музыка» живёт здесь: playSfx ориентируется на него, когда SFX выключены. */

import { toast } from "./toast.js";

const finePointer = window.matchMedia("(pointer: fine)").matches;

let ctx = null;
let analyser = null;
let masterGain = null;
let freqData = null;
let synthPlaying = false;
let sfxOn = false;
let lastBuzzAt = 0;
let sfxBtn = null;

export function ensureAudio() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  analyser = ctx.createAnalyser();
  analyser.fftSize = 64;
  freqData = new Uint8Array(analyser.frequencyBinCount);
  masterGain = ctx.createGain();
  masterGain.gain.value = 0.085;
  masterGain.connect(analyser);
  analyser.connect(ctx.destination);
  return ctx;
}

export function getAudioContext() { return ctx; }
export function getAnalyser() { return analyser; }
export function getFreqData() { return freqData; }

export function setSynthPlaying(value) { synthPlaying = Boolean(value); }
export function isSynthPlaying() { return synthPlaying; }
export function isSfxOn() { return sfxOn; }

export function playTone(freq, durSec, type, gainVal) {
  if (!ctx || !masterGain || !freq) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + durSec);
  osc.connect(g);
  g.connect(masterGain);
  osc.start(now);
  osc.stop(now + durSec + 0.02);
}

function playMachineBuzz() {
  if (!sfxOn) return;
  const nowMs = Date.now();
  if (nowMs - lastBuzzAt < 650) return;
  lastBuzzAt = nowMs;
  if (!ensureAudio()) return;
  if (ctx.state === "suspended") ctx.resume();

  const now = ctx.currentTime;
  const dur = 0.165;
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = "sawtooth";
  osc1.frequency.setValueAtTime(112, now);
  osc1.frequency.linearRampToValueAtTime(118, now + dur * 0.5);
  osc1.frequency.linearRampToValueAtTime(106, now + dur);

  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(224, now);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(540, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.18, now + 0.022);
  gain.gain.setValueAtTime(0.16, now + dur - 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + dur + 0.02);
  osc2.stop(now + dur + 0.02);
}

export function playSfx(kind, arg) {
  if (kind === "buzz") { playMachineBuzz(); return; }
  if (!sfxOn && !synthPlaying) return;
  if (!ensureAudio()) return;
  if (ctx.state === "suspended") ctx.resume();

  if (kind === "click") {
    playTone(540, 0.032, "square", 0.16);
  } else if (kind === "tick") {
    playTone(260 + (Number(arg) || 0) * 26, 0.042, "square", 0.16);
  } else if (kind === "open") {
    playTone(440, 0.04, "triangle", 0.18);
    setTimeout(function () { playTone(660, 0.05, "triangle", 0.16); }, 38);
  } else if (kind === "stamp") {
    playTone(210 + Math.random() * 65, 0.045, "triangle", 0.24);
  } else if (kind === "win") {
    playTone(523.25, 0.06, "square", 0.18);
    setTimeout(function () { playTone(659.25, 0.06, "square", 0.18); }, 65);
    setTimeout(function () { playTone(783.99, 0.11, "square", 0.2); }, 130);
  } else if (kind === "meow") {
    playTone(640, 0.06, "triangle", 0.22);
    setTimeout(function () { playTone(880, 0.08, "triangle", 0.18); }, 60);
  }
}

export function setSfxState(on, announce) {
  sfxOn = Boolean(on);
  if (!sfxBtn) sfxBtn = document.getElementById("sfx-toggle");
  if (sfxBtn) {
    sfxBtn.classList.toggle("is-active", sfxOn);
    sfxBtn.setAttribute("aria-pressed", sfxOn ? "true" : "false");
    sfxBtn.textContent = sfxOn ? "♪ ON" : "♪ SFX";
  }
  if (announce) {
    if (sfxOn) {
      playSfx("open");
      toast("8-бит клики и звук машинки включены ♪");
    } else {
      toast("звуки интерфейса выключены");
    }
  }
}

export function initAudioUI() {
  sfxBtn = document.getElementById("sfx-toggle");
  if (sfxBtn) {
    sfxBtn.addEventListener("click", function () {
      setSfxState(!sfxOn, true);
    });
  }
  Array.prototype.slice.call(document.querySelectorAll('[data-buzz="1"]')).forEach(function (el) {
    if (finePointer) {
      el.addEventListener("mouseenter", function () { playSfx("buzz"); });
    }
    el.addEventListener("pointerdown", function () { playSfx("buzz"); });
  });
}
