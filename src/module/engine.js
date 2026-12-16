import { MODULE_ID, FLAG, t } from './constants.js';
import { getMood, getActiveId, setActiveId } from './store.js';
import { applySound } from './sound.js';
import { applyWeather } from './weather.js';
import { applyDarkness } from './darkness.js';
import { callLight } from './light.js';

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
 */

let queue = Promise.resolve();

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

async function applyMood(id, { scene = null, quiet = false, keep = null } = {}) {
  if (!game.user?.isGM) {
    ui.notifications.warn(t('Notify.GmOnly'));
    return null;
  }
  const next = id ? getMood(id) : null;
  if (id && !next) {
    ui.notifications.warn(t('Notify.Unknown', { id }));
    return null;
  }
  const prev = getMood(getActiveId());
  const target = scene ?? game.scenes?.active ?? canvas?.scene ?? null;
  const missing = [];

  await step('sound', () => applySound(next, prev, missing, keep));
  if (next?.light) callLight(next.light);
  // Same mood again on the same scene: keep its weather instead of restarting it.
  const fx = target?.getFlag?.(MODULE_ID, FLAG.FX);
  const keepWeather = !!next && next.id === prev?.id && fx?.mood === next.id;
  if (!keepWeather) await step('weather', () => applyWeather(target, next?.weather ?? [], next?.id ?? null));
  await step('darkness', () => applyDarkness(target, next?.darkness ?? null));
  await step('save', () => setActiveId(next?.id ?? null));

  Hooks.callAll(`${MODULE_ID}.applied`, next, prev);
  if (!quiet) ui.notifications.info(next ? t('Notify.Applied', { name: next.name }) : t('Notify.Cleared'));
  if (missing.length) ui.notifications.warn(t('Notify.Missing', { list: missing.join(', ') }));
  return next;
}
