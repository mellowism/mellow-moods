import { MODULE_ID, FLAG, STRENGTH } from './constants.js';
import { getSaved } from './store.js';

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

/** FXMaster's effect classes: { particles: {type: cls}, filters: {type: cls} }. */
export function fxCatalog() {
  const fx = CONFIG.fxmaster ?? {};
  return { particles: fx.particleEffects ?? {}, filters: fx.filterEffects ?? {} };
}

function defaultDensity(type) {
  const d = Number(fxCatalog().particles[type]?.default?.density);
  return Number.isFinite(d) && d > 0 ? d : 0.5;
}

/**
 * A mood's effects as FXMaster entries { kind, type, options }.
 * Strength scales FXMaster's default density (particles); filters use their defaults.
 * Named effects ({ saved }) come from the library; missing ones are reported.
 */
export function resolveEffects(list, missing = []) {
  const out = [];
  for (const e of list ?? []) {
    if (e.saved) {
      const saved = getSaved(e.saved);
      if (saved) out.push(...saved.entries.map(x => ({ kind: x.kind, type: x.type, options: foundry.utils.deepClone(x.options ?? {}) })));
      else missing.push(e.saved);
      continue;
    }
    let options = foundry.utils.deepClone(e.options ?? {});
    if (e.strength && e.kind === 'particle') {
      const d = defaultDensity(e.type) * (STRENGTH[e.strength] ?? 1);
      options = { density: Math.min(5, Math.max(0.1, Math.round(d * 10) / 10)) };
    } else if (e.strength) options = {};
    out.push({ kind: e.kind, type: e.type, options });
  }
  return out;
}

export function hasLightning(list) {
  return resolveEffects(list).some(e => e.kind === 'filter' && e.type === 'lightning');
}

/** What FXMaster shows on a scene now, as entries — for "Copy from scene". */
export function readSceneEffects(scene) {
  const out = [];
  const take = (obj, kind) => {
    for (const [key, info] of Object.entries(obj ?? {})) {
      if (key.startsWith('-=') || key.startsWith('==') || !info?.type) continue;
      out.push({ kind, type: info.type, options: foundry.utils.deepClone(info.options ?? {}) });
    }
  };
  take(scene?.getFlag?.('fxmaster', 'effects'), 'particle');
  take(scene?.getFlag?.('fxmaster', 'filters'), 'filter');
  return out;
}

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
