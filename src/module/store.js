import { MODULE_ID, SETTING, ROOM_EFFECTS, STRENGTH, RANDOM_EVERY, SLOTS, DEFAULT_SET, t } from './constants.js';

/**
 * A mood, as stored (world setting) and as exported/imported (JSON):
 *
 *   id        stable key, used by macros: api.mood("cave")
 *   name      shown in lists and notifications
 *   img       icon path (optional)
 *   folder    id of the folder it sits in, '' = no folder (organising only)
 *   combat    id of its combat set (combat music), '' = the Default set.
 *             Files from before 0.6 have tag ("Town") instead: read as combat set "town".
 *   ambience  playlist name — environment channel, one at a time
 *   music     playlist name (optional) — stops whenever the mood changes
 *   layers    [{ playlist, sound, volume, mode, every }] — single sounds on top (UI: "Sounds").
 *             volume 0..1 or null (the sound's own); mode "loop" or "random" (once every
 *             every[0]–every[1] seconds, a variant: "Thunder 1" … "Thunder 7"); flash = room light
 *             flashes first and the sound follows (lightning and thunder)
 *   room      { effect, color, brightness } room light, sent to the module's webhook; null = leave it
 *   light     legacy: a webhook URL of its own, called with POST (optional)
 *   weather   FXMaster effects (UI: "Effects"): { kind: "particle"|"filter", type, strength, options }
 *             — strength "light"|"medium"|"heavy", or null with options = set in FXMaster —
 *             or { saved: key } for a named effect from the library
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

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const num = (v) => (v === null || v === undefined || v === '' ? NaN : Number(v));

function normLayer(l) {
  if (!l || typeof l !== 'object') return null;
  const playlist = str(l.playlist);
  const sound = str(l.sound);
  if (!playlist || !sound) return null;
  const vol = num(l.volume);
  const mode = l.mode === 'random' ? 'random' : 'loop';
  let every = Array.isArray(l.every) ? l.every.map(Number) : RANDOM_EVERY;
  if (every.length !== 2 || !every.every(Number.isFinite)) every = RANDOM_EVERY;
  let [lo, hi] = every.map(n => clamp(Math.round(n), 1, 3600));
  if (hi < lo) [lo, hi] = [hi, lo];
  return { playlist, sound, volume: Number.isFinite(vol) ? clamp(vol, 0, 1) : null, mode, every: [lo, hi], flash: mode === 'random' && !!l.flash };
}

const DEFAULT_DENSITY = 0.5;  // FXMaster's base default for particles

/** Effect entry. Old files carried a density only: that becomes a strength. */
export function normEffect(w) {
  if (!w || typeof w !== 'object') return null;
  if (str(w.saved)) return { saved: str(w.saved) };
  const type = str(w.type);
  if (!type) return null;
  const kind = w.kind === 'filter' ? 'filter' : 'particle';
  let strength = Object.hasOwn(STRENGTH, w.strength) ? w.strength : null;
  let options = w.options && typeof w.options === 'object' ? foundry.utils.deepClone(w.options) : {};
  const keys = Object.keys(options);
  if (!strength && kind === 'particle' && keys.length === 1 && keys[0] === 'density' && Number.isFinite(Number(options.density))) {
    const r = Number(options.density) / DEFAULT_DENSITY;
    strength = r <= 0.75 ? 'light' : r <= 1.5 ? 'medium' : 'heavy';
    options = {};
  }
  if (!strength && kind === 'particle' && !keys.length) strength = 'medium';
  return strength ? { kind, type, strength } : { kind, type, strength: null, options };
}

function normRoom(r) {
  if (!r || typeof r !== 'object') return null;
  const effect = ROOM_EFFECTS.includes(r.effect) ? r.effect : 'steady';
  const color = /^#[0-9a-f]{6}$/i.test(str(r.color)) ? str(r.color).toLowerCase() : '#ffd9a8';
  const b = num(r.brightness);
  return { effect, color, brightness: Number.isFinite(b) ? clamp(Math.round(b), 1, 100) : 60 };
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
    folder: str(raw.folder),
    combat: Object.hasOwn(raw, 'combat') ? str(raw.combat) : (str(raw.tag) ? slugify(raw.tag) : ''),
    ambience: str(raw.ambience),
    music: str(raw.music),
    layers: (Array.isArray(raw.layers) ? raw.layers : []).map(normLayer).filter(Boolean),
    room: normRoom(raw.room),
    light: str(raw.light),
    weather: (Array.isArray(raw.weather) ? raw.weather : []).map(normEffect).filter(Boolean),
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

/* ---------- library: named effects copied from a scene ---------- */

function normSaved(e) {
  if (!e || typeof e !== 'object') return null;
  const name = str(e.name);
  const entries = (Array.isArray(e.entries) ? e.entries : []).map(x => {
    const type = str(x?.type);
    if (!type) return null;
    return { kind: x.kind === 'filter' ? 'filter' : 'particle', type,
      options: x.options && typeof x.options === 'object' ? foundry.utils.deepClone(x.options) : {} };
  }).filter(Boolean);
  if (!name || !entries.length) return null;
  return { key: str(e.key) || slugify(name), name, entries };
}

export function getLibrary() {
  let stored;
  try { stored = game.settings.get(MODULE_ID, SETTING.LIBRARY); } catch (_) { stored = null; }
  return (Array.isArray(stored?.list) ? stored.list : []).map(normSaved).filter(Boolean);
}

export function getSaved(key) {
  return key ? getLibrary().find(e => e.key === key) ?? null : null;
}

export async function saveLibrary(list) {
  const seen = new Set();
  const clean = [];
  for (const e of list.map(normSaved).filter(Boolean)) {
    if (seen.has(e.key)) continue;
    seen.add(e.key);
    clean.push(e);
  }
  await game.settings.set(MODULE_ID, SETTING.LIBRARY, { list: clean });
  return clean;
}

/** Save a named effect. The same name (any case) replaces the old one and keeps its key. */
export async function putSaved(name, entries) {
  const lib = getLibrary();
  const old = lib.find(e => e.name.toLowerCase() === String(name).trim().toLowerCase());
  const key = old?.key ?? uniqueKey(slugify(name), lib.map(e => e.key));
  const next = { key, name: String(name).trim(), entries };
  await saveLibrary(old ? lib.map(e => (e.key === key ? next : e)) : [...lib, next]);
  return key;
}

export async function mergeLibrary(incoming) {
  const byKey = new Map(getLibrary().map(e => [e.key, e]));
  for (const e of (incoming ?? []).map(normSaved).filter(Boolean)) byKey.set(e.key, e);
  await saveLibrary([...byKey.values()]);
}

export function uniqueKey(base, taken) {
  const set = new Set(taken);
  if (!set.has(base)) return base;
  let i = 2;
  while (set.has(`${base}-${i}`)) i++;
  return `${base}-${i}`;
}

/* ---------- folders (organising only) ---------- */

function normFolder(f) {
  const name = str(f?.name);
  if (!name) return null;
  const color = /^#[0-9a-f]{6}$/i.test(str(f.color)) ? str(f.color).toLowerCase() : '';
  return { id: str(f.id) || slugify(name), name, color };
}

export function getFolders() {
  let stored;
  try { stored = game.settings.get(MODULE_ID, SETTING.FOLDERS); } catch (_) { stored = null; }
  const seen = new Set();
  return (Array.isArray(stored?.list) ? stored.list : []).map(normFolder).filter(f => f && !seen.has(f.id) && seen.add(f.id));
}

export async function saveFolders(list) {
  const seen = new Set();
  const clean = list.map(normFolder).filter(f => f && !seen.has(f.id) && seen.add(f.id));
  await game.settings.set(MODULE_ID, SETTING.FOLDERS, { list: clean });
  return clean;
}

export async function mergeFolders(incoming) {
  const byId = new Map(getFolders().map(f => [f.id, f]));
  for (const f of (incoming ?? []).map(normFolder).filter(Boolean)) byId.set(f.id, f);
  await saveFolders([...byId.values()]);
}

/** Folder ids this user has closed (client setting). */
export function getCollapsed() {
  try { return new Set(game.settings.get(MODULE_ID, SETTING.COLLAPSED) ?? []); } catch (_) { return new Set(); }
}

export function setCollapsed(set) {
  return game.settings.set(MODULE_ID, SETTING.COLLAPSED, [...set]);
}

/* ---------- combat sets: combat music per area ---------- */

/**
 * A combat set names the playlist for each combat state:
 *   { id, name, tension, combat, boss, after }   playlist names, '' = use the Default set's
 * The set "default" always exists. Playlists are referenced by name, so a file works in
 * another world.
 */
function normSet(s) {
  const name = str(s?.name);
  if (!name) return null;
  const set = { id: str(s.id) || slugify(name), name };
  for (const k of SLOTS) set[k] = str(s[k]);
  return set;
}

// The Default set is stored as "Default" (playlists "Default - Combat" … fill it, and Home
// Assistant gets it as tag); setLabel() shows it in the user's language.
const DEFAULT_NAME = 'Default';

function withDefault(list) {
  if (list.some(s => s.id === DEFAULT_SET)) return list;
  return [{ id: DEFAULT_SET, name: DEFAULT_NAME, tension: '', combat: '', boss: '', after: '' }, ...list];
}

/** A combat set's name as shown to the user: the Default set is localised. */
export function setLabel(set) {
  if (!set) return t('Sets.Default');
  return set.id === DEFAULT_SET ? t('Sets.Default') : set.name;
}

function storedSets() {
  try { return game.settings.get(MODULE_ID, SETTING.COMBAT_SETS); } catch (_) { return null; }
}

export function getCombatSets() {
  const stored = storedSets();
  const seen = new Set();
  const list = (Array.isArray(stored?.list) ? stored.list : []).map(normSet).filter(s => s && !seen.has(s.id) && seen.add(s.id));
  const sets = withDefault(list);
  // Default first, the rest by name.
  return [sets.find(s => s.id === DEFAULT_SET), ...sets.filter(s => s.id !== DEFAULT_SET).sort((a, b) => a.name.localeCompare(b.name))];
}

export function getCombatSet(id) {
  return getCombatSets().find(s => s.id === (id || DEFAULT_SET)) ?? null;
}

export async function saveCombatSets(list) {
  const seen = new Set();
  const clean = withDefault(list.map(normSet).filter(s => s && !seen.has(s.id) && seen.add(s.id)));
  await game.settings.set(MODULE_ID, SETTING.COMBAT_SETS, { list: clean, init: true });
  return clean;
}

export async function mergeCombatSets(incoming) {
  const byId = new Map(getCombatSets().map(s => [s.id, s]));
  for (const s of (incoming ?? []).map(normSet).filter(Boolean)) byId.set(s.id, s);
  await saveCombatSets([...byId.values()]);
}

/** Old playlist names, kept so sets built from them fill in: "Town - Explore" is the After slot. */
const SLOT_WORDS = { tension: ['Tension'], combat: ['Combat'], boss: ['Boss'], after: ['After', 'Explore'] };

/** A set's slots, filled from music playlists named "<name> - Tension" … (only empty slots). */
export function autoFill(set) {
  const out = { ...set };
  const music = game.playlists?.filter?.(p => p.channel === 'music') ?? [];
  for (const k of SLOTS) {
    if (out[k]) continue;
    const hit = SLOT_WORDS[k].map(w => music.find(p => p.name.toLowerCase() === `${set.name} - ${w}`.toLowerCase())).find(Boolean);
    if (hit) out[k] = hit.name;
  }
  return out;
}

/**
 * First run (no sets stored yet): one set per area found in playlist names
 * ("Town - Combat" → set "Town"), plus Default from "Default - …". Returns true when saved.
 */
export async function initCombatSets() {
  if (storedSets()?.init) return false;
  const words = Object.values(SLOT_WORDS).flat().map(w => w.toLowerCase());
  const areas = new Map();
  for (const p of game.playlists ?? []) {
    if (p.channel !== 'music') continue;
    const i = p.name.lastIndexOf(' - ');
    if (i <= 0 || !words.includes(p.name.slice(i + 3).trim().toLowerCase())) continue;
    const area = p.name.slice(0, i).trim();
    areas.set(slugify(area), area);
  }
  const sets = [...areas].map(([id, name]) => autoFill({ id, name, tension: '', combat: '', boss: '', after: '' }));
  if (!sets.some(s => s.id === DEFAULT_SET)) sets.unshift(autoFill({ id: DEFAULT_SET, name: DEFAULT_NAME, tension: '', combat: '', boss: '', after: '' }));
  await saveCombatSets(sets);
  return true;
}
