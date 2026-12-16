import { MODULE_ID, FLAG } from './constants.js';

/**
 * Weather through FXMaster's API (8.x): effects.play({particles, filters, scene})
 * returns the ids it created; effects.stop({particles, filters, scene}) removes them.
 * Only effects this module started are stopped — weather placed by hand in
 * FXMaster stays. The ids live in a scene flag, so this survives a reload.
 */

function fxApi() {
  const mod = game.modules.get('fxmaster');
  return mod?.active ? mod.api?.effects ?? null : null;
}

export function hasWeather() {
  return typeof fxApi()?.play === 'function';
}

const EMPTY = { particles: [], filters: [] };

export async function applyWeather(scene, entries, moodId = null) {
  const api = fxApi();
  if (!api || !scene) return;
  const old = scene.getFlag(MODULE_ID, FLAG.FX) ?? EMPTY;
  const hadOld = (old.particles?.length ?? 0) + (old.filters?.length ?? 0) > 0;
  if (hadOld) {
    try {
      await api.stop({ particles: old.particles ?? [], filters: old.filters ?? [], scene });
    } catch (e) {
      console.warn(`[${MODULE_ID}] could not stop weather`, e);
    }
  }

  let ids = EMPTY;
  if (entries?.length) {
    const pick = (kind) => entries.filter(e => e.kind === kind).map(({ type, options }) => ({ type, options }));
    try {
      const result = await api.play({ particles: pick('particle'), filters: pick('filter'), scene });
      if (result && typeof result === 'object') ids = { particles: result.particles ?? [], filters: result.filters ?? [] };
    } catch (e) {
      console.warn(`[${MODULE_ID}] could not start weather`, e);
    }
  }

  const hasNew = ids.particles.length + ids.filters.length > 0;
  if (hadOld || hasNew) await scene.setFlag(MODULE_ID, FLAG.FX, { ...ids, mood: moodId });
}
