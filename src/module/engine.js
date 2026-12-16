import { MODULE_ID, FLAG, t } from './constants.js';
import { getMood, getActiveId, setActiveId } from './store.js';
import { applySound } from './sound.js';
import { applyWeather, resolveEffects } from './weather.js';
import { applyDarkness } from './darkness.js';
import { callLight, sendRoom, roomPayload } from './light.js';
import { startRandom, stopRandom } from './random.js';

/**
 * api.mood(id) — switch to a mood; api.mood(null) — no mood.
 *
 * Order: sound → light → weather → darkness → remember as active.
 * Each step runs even if an earlier one failed. Calls are queued, so pressing
 * two mood keys quickly applies them one after the other, never interleaved.
 *
 * Weather and darkness go to the active scene (what the players see), or the
 * viewed scene when none is active; pass { scene } to choose another.
 * { keep } is a playlist that must not be stopped (the scene's own).
 * { keepRoom } leaves the room light alone when ending a mood (scene activation).
 * { draft } plays an unsaved mood (the editor's ▶).
 */

let queue = Promise.resolve();

// The mood last applied here, so an unsaved draft that was tried can be ended like any other.
let lastApplied = null;

export function mood(id = null, options = {}) {
  const run = queue.then(() => applyMood(id, options));
  queue = run.catch(() => {});
  return run;
}

async function step(name, fn) {
  try {
    await fn();
  } catch (e) {
    console.error(`[${MODULE_ID}] ${name} failed`, e);
  }
}

async function applyMood(id, { scene = null, quiet = false, keep = null, keepRoom = false, draft = null } = {}) {
  if (!game.user?.isGM) {
    ui.notifications.warn(t('Notify.GmOnly'));
    return null;
  }
  const next = draft ?? (id ? getMood(id) : null);
  if (id && !next) {
    ui.notifications.warn(t('Notify.Unknown', { id }));
    return null;
  }
  const activeId = getActiveId();
  const prev = lastApplied && lastApplied.id === activeId ? lastApplied : getMood(activeId);
  const target = scene ?? game.scenes?.active ?? canvas?.scene ?? null;
  const missing = [];

  await step('sound', () => applySound(next, prev, missing, keep));
  step('random', () => (next ? startRandom(next.layers) : stopRandom()));
  if (next?.room) sendRoom(roomPayload(next));
  // Stop: the room light always goes back to normal (also after a mood without room light,
  // so a lightning loop in Home Assistant ends too).
  else if (!next && !keepRoom) sendRoom({ restore: 'session' });
  if (next?.light) callLight(next.light);
  // Same mood again on the same scene: keep its weather instead of restarting it.
  const fx = target?.getFlag?.(MODULE_ID, FLAG.FX);
  const keepWeather = !!next && next.id === prev?.id && fx?.mood === next.id;
  if (!keepWeather) await step('weather', () => applyWeather(target, resolveEffects(next?.weather ?? [], missing), next?.id ?? null));
  await step('darkness', () => applyDarkness(target, next?.darkness ?? null));
  await step('save', () => setActiveId(next?.id ?? null));
  lastApplied = next;

  Hooks.callAll(`${MODULE_ID}.applied`, next, prev);
  if (!quiet) ui.notifications.info(next ? t('Notify.Applied', { name: next.name }) : t('Notify.Cleared'));
  if (missing.length) ui.notifications.warn(t('Notify.Missing', { list: missing.join(', ') }));
  return next;
}
