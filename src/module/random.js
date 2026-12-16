import { findLayer } from './sound.js';

/**
 * Sounds in "random" mode: played once every few seconds (a drip, a crow, far thunder)
 * instead of looping. Only the GM client that applied the mood runs the timers; each
 * play goes to every client through AudioHelper (environment channel), so the TV hears it.
 */

const timers = new Map();

export function stopRandom() {
  for (const id of timers.values()) clearTimeout(id);
  timers.clear();
}

export function startRandom(layers) {
  stopRandom();
  (layers ?? []).filter(l => l.mode === 'random').forEach((l, i) => schedule(`${i}:${l.playlist}:${l.sound}`, l));
}

function schedule(key, layer) {
  const [lo, hi] = layer.every;
  const ms = (lo + Math.random() * (hi - lo)) * 1000;
  timers.set(key, setTimeout(() => {
    playOnce(layer);
    if (timers.has(key)) schedule(key, layer);
  }, ms));
}

export function playOnce(layer) {
  const found = findLayer(layer);
  if (!found?.sound?.path) return;
  const volume = layer.volume ?? found.sound.volume ?? 0.5;
  try {
    foundry.audio.AudioHelper.play({ src: found.sound.path, volume, autoplay: true, loop: false, channel: 'environment' }, true);
  } catch (e) {
    console.warn('[mellow-moods] could not play random sound', e);
  }
}
