export const MODULE_ID = 'mellow-moods';

export const SETTING = {
  MOODS: 'moods',     // { list: Mood[] }
  ACTIVE: 'active'    // id of the active mood, '' when none
};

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
