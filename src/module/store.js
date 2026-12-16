import { MODULE_ID, SETTING } from './constants.js';

/**
 * A mood, as stored (world setting) and as exported/imported (JSON):
 *
 *   id        stable key, used by macros: api.mood("cave")
 *   name      shown in lists and notifications
 *   img       icon path (optional)
 *   tag       free text, e.g. an area name other macros can read (optional)
 *   ambience  playlist name — environment channel, one at a time
 *   music     playlist name (optional) — stops whenever the mood changes
 *   layers    [{ playlist, sound }] — single sounds played on top (rain, wind, fire …)
 *   light     webhook URL called with POST when the mood starts (optional)
 *   weather   [{ kind: "particle"|"filter", type, options }] — FXMaster effects (optional)
 *   darkness  0..1, or null = the scene's own darkness
 *
 * Playlists and sounds are referenced by name so a mood file works in another world.
 */

const str = (v) => (typeof v === 'string' ? v.trim() : '');

export function slugify(s) {
  const slug = String(s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || foundry.utils.randomID(8);
}

function normLayer(l) {
  if (!l || typeof l !== 'object') return null;
  const playlist = str(l.playlist);
  const sound = str(l.sound);
  return playlist && sound ? { playlist, sound } : null;
}

function normWeather(w) {
  if (!w || typeof w !== 'object') return null;
  const type = str(w.type);
  if (!type) return null;
  const options = w.options && typeof w.options === 'object' ? foundry.utils.deepClone(w.options) : {};
  return { kind: w.kind === 'filter' ? 'filter' : 'particle', type, options };
}

function normDarkness(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : null;
}

export function normalizeMood(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = str(raw.name);
  if (!name) return null;
  return {
    id: str(raw.id) || slugify(name),
    name,
    img: str(raw.img),
    tag: str(raw.tag),
    ambience: str(raw.ambience),
    music: str(raw.music),
    layers: (Array.isArray(raw.layers) ? raw.layers : []).map(normLayer).filter(Boolean),
    light: str(raw.light),
    weather: (Array.isArray(raw.weather) ? raw.weather : []).map(normWeather).filter(Boolean),
    darkness: normDarkness(raw.darkness)
  };
}

export function getMoods() {
  let stored;
  try { stored = game.settings.get(MODULE_ID, SETTING.MOODS); } catch (_) { stored = null; }
  const list = Array.isArray(stored?.list) ? stored.list : [];
  return list.map(normalizeMood).filter(Boolean);
}

export function getMood(id) {
  return id ? getMoods().find(m => m.id === id) ?? null : null;
}

/** Save a list of moods; later duplicates of an id are dropped. */
export async function saveMoods(list) {
  const seen = new Set();
  const clean = [];
  for (const m of list.map(normalizeMood).filter(Boolean)) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    clean.push(m);
  }
  await game.settings.set(MODULE_ID, SETTING.MOODS, { list: clean });
  return clean;
}

/** Add moods; an incoming mood replaces an existing one with the same id. */
export async function mergeMoods(incoming) {
  const byId = new Map(getMoods().map(m => [m.id, m]));
  let added = 0;
  let replaced = 0;
  for (const m of incoming.map(normalizeMood).filter(Boolean)) {
    if (byId.has(m.id)) replaced++; else added++;
    byId.set(m.id, m);
  }
  await saveMoods([...byId.values()]);
  return { added, replaced };
}

export function getActiveId() {
  try { return game.settings.get(MODULE_ID, SETTING.ACTIVE) || null; } catch (_) { return null; }
}

export function setActiveId(id) {
  return game.settings.set(MODULE_ID, SETTING.ACTIVE, id ?? '');
}
