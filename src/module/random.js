import { findLayer } from './sound.js';
import { flashRoom } from './light.js';

/**
 * Sounds in "random" mode: played once every few seconds (a drip, a crow, thunder)
 * instead of looping. Each time a variant is picked: sounds in the same playlist
 * named alike apart from a number ("Thunder 1" … "Thunder 7").
 * With flash on, the room light flashes first and the sound follows 1–3 s later.
 * Only the GM client that applied the mood runs the timers; each play goes to
 * every client through AudioHelper on the playlist's channel, so the TV hears it.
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
    if (layer.flash) flashRoom();
    const delay = layer.flash ? 1000 + Math.random() * 2000 : 0;
    setTimeout(() => playOnce(layer), delay);
    if (timers.has(key)) schedule(key, layer);
  }, ms));
}

const base = (name) => String(name).replace(/\s*\d+$/, '').trim().toLowerCase();

/** The sound, or a random variant of it. */
export function pickVariant(layer) {
  const found = findLayer(layer);
  if (!found) return null;
  const b = base(found.sound.name);
  const variants = [...found.playlist.sounds].filter(s => s.path && base(s.name) === b);
  const sound = variants.length > 1 ? variants[Math.floor(Math.random() * variants.length)] : found.sound;
  return { playlist: found.playlist, sound };
}

export function playOnce(layer) {
  const found = pickVariant(layer);
  if (!found?.sound?.path) return;
  const volume = layer.volume ?? found.sound.volume ?? 0.5;
  try {
    foundry.audio.AudioHelper.play({ src: found.sound.path, volume, autoplay: true, loop: false, channel: found.playlist.channel || 'environment' }, true);
  } catch (e) {
    console.warn('[mellow-moods] could not play random sound', e);
  }
}
