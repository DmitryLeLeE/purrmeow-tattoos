/* Мини-синт 2000-х (#synth): три чиптюн-трека и секретный четвёртый, плюс Canvas-эквалайзер.
   Звук идёт через общий WebAudio-контекст (audio.js), поэтому «играет музыка» отмечается там же. */

import {
  ensureAudio, getAudioContext, getAnalyser, getFreqData,
  playTone, playSfx, setSfxState, isSfxOn, setSynthPlaying
} from "./audio.js";
import { toast } from "./toast.js";

const TRACKS = [
  {
    name: "01. night_needle.xm",
    tempo: 210,
    wave: "square",
    lead: [440, 523.25, 659.25, 523.25, 493.88, 659.25, 783.99, 659.25,
           392, 493.88, 587.33, 493.88, 349.23, 440, 523.25, 659.25],
    bass: [110, 0, 110, 0, 98, 0, 98, 0, 87.31, 0, 87.31, 0, 82.41, 0, 98, 0]
  },
  {
    name: "02. saratov_rain.mod",
    tempo: 280,
    wave: "triangle",
    lead: [329.63, 0, 392, 493.88, 440, 0, 392, 329.63,
           293.66, 0, 349.23, 440, 392, 0, 329.63, 0],
    bass: [82.41, 0, 0, 82.41, 110, 0, 0, 110, 73.42, 0, 0, 73.42, 98, 0, 0, 98]
  },
  {
    name: "03. purr_lullaby.mid",
    tempo: 245,
    wave: "sine",
    lead: [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880, 739.99,
           659.25, 783.99, 987.77, 783.99, 523.25, 659.25, 783.99, 0],
    bass: [130.81, 0, 130.81, 0, 146.83, 0, 146.83, 0, 164.81, 0, 164.81, 0, 130.81, 0, 98, 0]
  }
];
const SECRET_TRACK = {
  name: "04. vampiric_club.xm",
  tempo: 185,
  wave: "sawtooth",
  lead: [440, 523.25, 659.25, 698.46, 659.25, 523.25, 415.30, 493.88,
         587.33, 659.25, 587.33, 493.88, 440, 392, 415.30, 440],
  bass: [110, 0, 110, 110, 103.83, 0, 103.83, 0, 98, 0, 98, 0, 82.41, 0, 103.83, 0]
};

let secretTrackAdded = false;
let trackIndex = 0;
let stepIndex = 0;
let stepTimer = null;
let eqFrame = null;
let playing = false;

let synthEl = null;
let synthPlayBtn = null;
let synthTrackEl = null;
let eqCtx = null;
let eqCanvas = null;

function setPlaying(value) {
  playing = Boolean(value);
  setSynthPlaying(playing);
}

export function unlockSecretTrack() {
  if (secretTrackAdded) return;
  secretTrackAdded = true;
  TRACKS.push(SECRET_TRACK);
}

function stepSynth() {
  if (!playing) return;
  const tr = TRACKS[trackIndex];
  const i = stepIndex % tr.lead.length;
  const dur = (tr.tempo / 1000) * 0.92;
  playTone(tr.lead[i], dur, tr.wave, 0.55);
  playTone(tr.bass[i], dur * 1.4, "sawtooth", 0.32);
  stepIndex++;
  stepTimer = setTimeout(stepSynth, tr.tempo);
}

function drawEq() {
  if (!eqCtx || !eqCanvas) return;
  const w = eqCanvas.width;
  const h = eqCanvas.height;
  eqCtx.fillStyle = "#0e0e12";
  eqCtx.fillRect(0, 0, w, h);

  const bars = 12;
  const bw = 4;
  const gap = 2;
  const analyser = getAnalyser();
  const freqData = getFreqData();
  if (playing && analyser && freqData) analyser.getByteFrequencyData(freqData);
  for (let i = 0; i < bars; i++) {
    const val = playing && freqData
      ? Math.max(0.12, (freqData[i + 1] || 0) / 220)
      : (0.14 + ((i * 7 + trackIndex * 3) % 4) * 0.08);
    const bh = Math.max(2, Math.round(val * (h - 2)));
    eqCtx.fillStyle = i % 3 === 0 ? "#ff8fc8" : (i % 2 === 0 ? "#fff54f" : "#39ff14");
    eqCtx.fillRect(2 + i * (bw + gap), h - bh - 1, bw, bh);
  }
  if (playing) eqFrame = window.requestAnimationFrame(drawEq);
}

function updateSynthUI() {
  if (synthEl) synthEl.classList.toggle("is-playing", playing);
  if (synthTrackEl) synthTrackEl.textContent = TRACKS[trackIndex].name;
  if (synthPlayBtn) {
    synthPlayBtn.textContent = playing ? "■ STOP" : "▶ PLAY";
    synthPlayBtn.setAttribute("aria-pressed", playing ? "true" : "false");
  }
}

function startSynth() {
  if (!ensureAudio()) { toast("браузер не поддерживает WebAudio"); return; }
  const ctx = getAudioContext();
  if (ctx.state === "suspended") ctx.resume();
  setPlaying(true);
  if (!isSfxOn()) setSfxState(true, false);
  clearTimeout(stepTimer);
  updateSynthUI();
  stepSynth();
  window.cancelAnimationFrame(eqFrame);
  drawEq();
  toast("играет: " + TRACKS[trackIndex].name);
}

function stopSynth() {
  setPlaying(false);
  clearTimeout(stepTimer);
  window.cancelAnimationFrame(eqFrame);
  updateSynthUI();
  drawEq();
}

function pickTrack(delta) {
  trackIndex = (trackIndex + delta + TRACKS.length) % TRACKS.length;
  stepIndex = 0;
  updateSynthUI();
  if (playing) {
    clearTimeout(stepTimer);
    stepSynth();
    toast("трек: " + TRACKS[trackIndex].name);
  } else {
    drawEq();
    playSfx("click");
    toast("выбран трек: " + TRACKS[trackIndex].name);
  }
}

/* Награда из книги секретов: открыть четвёртый трек и сразу включить его. */
export function playSecretTrack() {
  unlockSecretTrack();
  trackIndex = TRACKS.length - 1;
  stepIndex = 0;
  startSynth();
}

export function initSynth() {
  synthEl = document.getElementById("synth");
  synthPlayBtn = document.getElementById("synth-play");
  const prevBtn = document.getElementById("synth-prev");
  const nextBtn = document.getElementById("synth-next");
  synthTrackEl = document.getElementById("synth-track");
  eqCanvas = document.getElementById("synth-eq");
  eqCtx = eqCanvas ? eqCanvas.getContext("2d") : null;

  if (!synthPlayBtn) return;
  drawEq();
  synthPlayBtn.addEventListener("click", function () {
    if (playing) stopSynth();
    else startSynth();
  });
  if (prevBtn) prevBtn.addEventListener("click", function () { pickTrack(-1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { pickTrack(1); });
}
