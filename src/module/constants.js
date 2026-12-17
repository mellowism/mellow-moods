export const MODULE_ID = 'mellow-moods';

export const SETTING = {
  MOODS: 'moods',       // { list: Mood[] }
  ACTIVE: 'active',     // id of the active mood, '' when none
  LIBRARY: 'library',   // { list: SavedEffect[] } — named effects copied from a scene
  WEBHOOK: 'webhook',   // room-light webhook URL (one for all moods)
  FOLDERS: 'folders',   // { list: Folder[] } — folders in the Moods tab (organising only)
  COLLAPSED: 'collapsed', // client: ids of folders this user has closed
  COMBAT_SETS: 'combatSets', // { list: CombatSet[], init: true } — combat music per area
  COMBAT_STATE: 'combatState' // 'tension' | 'combat' | 'boss' while combat music plays, else ''
};

/** Combat music slots of a combat set, in order. */
export const SLOTS = ['tension', 'combat', 'boss', 'after'];

/** The combat set every mood falls back to. Always there, can't be deleted. */
export const DEFAULT_SET = 'default';

/** Room-light effects a mood can send. */
export const ROOM_EFFECTS = ['off', 'steady', 'candle', 'fire', 'pulse'];

/** Effect strength → multiplier on FXMaster's default density (particles). */
export const STRENGTH = { light: 0.5, medium: 1, heavy: 2 };

/** Random sounds: default gap between plays (seconds). */
export const RANDOM_EVERY = [10, 40];

export const FLAG = {
  FX: 'fx',                       // scene: FXMaster effect ids this module started
  BASE_DARKNESS: 'baseDarkness',  // scene: darkness before the first mood changed it
  SCENE_MOOD: 'mood'              // scene: id of the mood that starts with the scene
};

/** How long scene darkness takes to change (ms). */
export const DARKNESS_MS = 3000;

/** Localize `MOODS.<key>`, with format data when given. */
export function t(key, data) {
  const full = `MOODS.${key}`;
  return data ? game.i18n.format(full, data) : game.i18n.localize(full);
}

export function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
