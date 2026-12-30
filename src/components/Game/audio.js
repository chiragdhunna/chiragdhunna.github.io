import { useSyncExternalStore } from "react";

// A small synthesiser. Every station is composed here and played live, so
// there are no audio files and nothing to license. Silent until asked.

// Notes are semitones above A1 (55 Hz). Patterns have one entry per sixteenth.
export const STATIONS = [
  {
    id: "sunset",
    name: "Sunset 97.5",
    style: "Synthwave for the coast road",
    bpm: 96,
    chords: [[0, 12, 15, 19], [8, 12, 15, 20], [3, 10, 15, 19], [10, 14, 17, 22]],
    kick: "x...x...x...x...",
    snare: "....x.......x...",
    hat: "..x...x...x...x.",
    bass: "x.x.x.x.x.x.x.x.",
    lead: "0..2..3..2..1.2.",
    leadWave: "sawtooth",
    swing: 0,
  },
  {
    id: "monsoon",
    name: "Monsoon Lo-Fi",
    style: "Rain on the window, code on the screen",
    bpm: 76,
    chords: [[5, 12, 17, 20], [10, 14, 17, 20], [3, 14, 19, 22], [0, 12, 15, 22]],
    kick: "x.....x...x.....",
    snare: "....x.......x..x",
    hat: "x.x.x.x.x.x.x.x.",
    bass: "x.....x...x.....",
    lead: "..3.....2...1...",
    leadWave: "triangle",
    swing: 0.18,
  },
  {
    id: "overclock",
    name: "Overclock FM",
    style: "For chases and deadlines",
    bpm: 126,
    chords: [[0, 12, 19, 24], [0, 12, 19, 24], [8, 12, 20, 24], [10, 14, 17, 22]],
    kick: "x...x...x...x...",
    snare: "....x.......x.x.",
    hat: "x.xxx.xxx.xxx.xx",
    bass: "..x...x...x...xx",
    lead: "0.1.2.3.2.1.3.2.",
    leadWave: "square",
    swing: 0,
  },
];

let context = null;
let output = null;
let echo = null;
let noise = null;
let timer = 0;
let step = 0;
let nextTime = 0;
let state = { on: false, station: STATIONS[0].id };
const listeners = new Set();

const pitch = (semitones) => 55 * 2 ** (semitones / 12);
const stationNow = () => STATIONS.find(({ id }) => id === state.station) || STATIONS[0];

function start() {
  if (context) return true;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return false;
  context = new Audio();
  const limit = context.createDynamicsCompressor();
  output = context.createGain();
  output.gain.value = 0;
  output.connect(limit);
  limit.connect(context.destination);

  echo = context.createDelay(1);
  const feedback = context.createGain();
  feedback.gain.value = 0.34;
  echo.connect(feedback);
  feedback.connect(echo);
  echo.connect(output);

  noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return true;
}

function voice({ wave = "sine", from, to = from, at, length, level, cutoff, send = 0, detune = 0 }) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = wave;
  oscillator.detune.value = detune;
  oscillator.frequency.setValueAtTime(from, at);
  if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + Math.min(0.02, length / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  let last = oscillator;
  if (cutoff) {
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.4), at + length);
    last.connect(filter);
    last = filter;
  }
  last.connect(gain);
  gain.connect(output);
  if (send) {
    const amount = context.createGain();
    amount.gain.value = send;
    gain.connect(amount);
    amount.connect(echo);
  }
  oscillator.start(at);
  oscillator.stop(at + length + 0.02);
}

function hiss({ at, length, level, type = "highpass", frequency = 6000 }) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noise;
  filter.type = type;
  filter.frequency.value = frequency;
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(output);
  source.start(at);
  source.stop(at + length);
}

function playStep(station, index, at) {
  const i = index % 16;
  const chord = station.chords[Math.floor(index / 16) % station.chords.length];
  const beat = 60 / station.bpm;
  if (station.kick[i] === "x") voice({ from: 130, to: 42, at, length: 0.24, level: 0.7 });
  if (station.snare[i] === "x") {
    hiss({ at, length: 0.17, level: 0.24, type: "bandpass", frequency: 1900 });
    voice({ wave: "triangle", from: 210, to: 120, at, length: 0.1, level: 0.16 });
  }
  if (station.hat[i] === "x") hiss({ at, length: 0.045, level: 0.07 });
  if (station.bass[i] === "x") {
    voice({ wave: "sawtooth", from: pitch(chord[0]), at, length: beat * 0.45, level: 0.26, cutoff: 520 });
  }
  if (i === 0) {
    chord.slice(1).forEach((note) =>
      [-7, 7].forEach((detune) =>
        voice({
          wave: "sawtooth",
          from: pitch(note + 12),
          at,
          length: beat * 4,
          level: 0.032,
          cutoff: 1500,
          detune,
        }),
      ),
    );
  }
  const lead = station.lead[i];
  if (lead !== "." && Math.floor(index / 64) % 2 === 1) {
    voice({
      wave: station.leadWave,
      from: pitch(chord[Number(lead)] + 24),
      at,
      length: beat * 0.4,
      level: 0.06,
      cutoff: 2600,
      send: 0.5,
    });
  }
}

// Notes are booked a little ahead, so a busy page does not make them late.
function schedule() {
  const station = stationNow();
  const sixteenth = 15 / station.bpm;
  if (nextTime < context.currentTime - 0.3) nextTime = context.currentTime + 0.05;
  while (nextTime < context.currentTime + 0.16) {
    playStep(station, step, nextTime + (step % 2 ? sixteenth * station.swing : 0));
    nextTime += sixteenth;
    step += 1;
  }
}

function change(next) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function handleVisibility() {
  if (!context || !state.on) return;
  if (document.hidden) context.suspend();
  else context.resume();
}

/** Must be called from a click or key press: browsers block sound otherwise. */
export function playRadio(station = state.station) {
  if (!start()) return false;
  context.resume();
  window.clearInterval(timer);
  step = 0;
  nextTime = context.currentTime + 0.08;
  echo.delayTime.value = (60 / STATIONS.find(({ id }) => id === station).bpm) * 0.75;
  output.gain.cancelScheduledValues(context.currentTime);
  output.gain.setTargetAtTime(0.5, context.currentTime, 0.12);
  change({ on: true, station });
  timer = window.setInterval(schedule, 40);
  document.addEventListener("visibilitychange", handleVisibility);
  return true;
}

export function stopRadio() {
  window.clearInterval(timer);
  document.removeEventListener("visibilitychange", handleVisibility);
  if (context) output.gain.setTargetAtTime(0, context.currentTime, 0.05);
  change({ on: false });
}

const EFFECTS = {
  pickup: (at) => {
    voice({ wave: "square", from: 660, at, length: 0.09, level: 0.09 });
    voice({ wave: "square", from: 990, at: at + 0.07, length: 0.18, level: 0.09, send: 0.4 });
  },
  crash: (at) => {
    hiss({ at, length: 0.45, level: 0.6, type: "lowpass", frequency: 900 });
    voice({ from: 90, to: 32, at, length: 0.4, level: 0.6 });
  },
  nitro: (at) => {
    hiss({ at, length: 0.5, level: 0.22, type: "bandpass", frequency: 2600 });
    voice({ wave: "sawtooth", from: 90, to: 420, at, length: 0.9, level: 0.13, cutoff: 2400 });
  },
  trophy: (at) =>
    [12, 16, 19, 24].forEach((note, i) =>
      voice({ wave: "triangle", from: pitch(note + 24), at: at + i * 0.08, length: 0.5, level: 0.13, send: 0.5 }),
    ),
  move: (at) => voice({ wave: "triangle", from: 520, to: 620, at, length: 0.06, level: 0.08 }),
};

/** Sound effects follow the radio: a visitor who left it off hears nothing. */
export function playEffect(name) {
  if (state.on && context && context.state === "running") EFFECTS[name]?.(context.currentTime);
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useRadio = () => useSyncExternalStore(subscribe, () => state);
