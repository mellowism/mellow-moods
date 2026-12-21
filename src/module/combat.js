import { MODULE_ID, SETTING, DEFAULT_SET, t } from './constants.js';
import { mood as applyMoodSwitch } from './engine.js';
import { getMood, getActiveId, getCombatSets, getCombatSet, slugify, setLabel } from './store.js';
import { findPlaylist } from './sound.js';
import { sendRoom, webhookUrl } from './light.js';

/**
 * Combat music. Each mood picks a combat set (Moods tab → Combat music…), and the set
 * names a playlist for each state: Tension, Combat, Boss and After. An empty slot uses
 * the Default set's. With no mood active, the set named like the playing ambience's
 * first part ("Underground - Cave" → "Underground") is used, else Default.
 * Ambience and sounds play on; only music changes.
 *
 * With a room-light webhook set, the room light follows: candle for tension, fire for
 * the fight; End puts it back the way it was before the fight.
 */

export const COMBAT_STATES = ['tension', 'combat', 'boss', 'end'];
const SLOT = { tension: 'tension', combat: 'combat', boss: 'boss', end: 'after' };
const LIGHT = {
  tension: { effect: 'candle', color: '#ff6e14', brightness: 30, transition: 3 },
  combat: { effect: 'fire', color: '#ff1900', brightness: 70, transition: 1 },
  boss: { effect: 'fire', color: '#ff1900', brightness: 90, transition: 1 }
};

const isPlaying = (p) => p.playing || p.sounds.some(s => s.playing);

/** The combat set in use now: the active mood's, or (no mood) the one named like the ambience. */
export function combatSet() {
  const mood = getMood(getActiveId());
  if (mood) return getCombatSet(mood.combat) ?? getCombatSet(DEFAULT_SET);
  const amb = game.playlists.find(p => p.channel === 'environment' && isPlaying(p) && p.name.includes(' - '))
    ?? (canvas?.scene?.playlist?.name?.includes(' - ') ? canvas.scene.playlist : null);
  const area = amb ? slugify(amb.name.split(' - ')[0]) : '';
  return getCombatSets().find(s => s.id === area) ?? getCombatSet(DEFAULT_SET);
}

/**
 * @param {'tension'|'combat'|'boss'|'end'} state
 * @param {{ light?: object|null, quiet?: boolean }} options  light: room light for this
 *        state instead of the default, or null for none
 */
export async function combat(state, { light, quiet = false } = {}) {
  if (!game.user?.isGM) return ui.notifications.warn(t('Notify.GmOnly'));
  if (!COMBAT_STATES.includes(state)) return;
  const set = combatSet();
  const fallback = getCombatSet(DEFAULT_SET);
  const mood = getMood(getActiveId());
  const slot = SLOT[state];
  let pick = findPlaylist(set?.[slot]) ?? findPlaylist(fallback?.[slot]);
  if (!pick && state === 'end') pick = findPlaylist(mood?.music);   // back to the mood's own music, if it has one

  // Only stop other music when there is something to switch to (End without a playlist
  // still stops the combat music, as before).
  if (pick || state === 'end') {
    for (const p of game.playlists) {
      if (p.channel === 'music' && p !== pick && isPlaying(p)) await p.stopAll();
    }
  }
  if (pick && !isPlaying(pick)) await pick.playAll();

  const tag = set?.name ?? getCombatSet(DEFAULT_SET)?.name ?? 'Default';   // stored name, for Home Assistant and hooks
  const area = setLabel(set);                                                // shown to the user
  if (light !== null && webhookUrl()) {
    if (state === 'end') sendRoom({ restore: 'combat' });
    else sendRoom({ ...(light ?? LIGHT[state]), mood: mood?.id ?? '', tag, snapshot: 'combat' });
  }

  await setCombatState(state === 'end' ? '' : state);
  Hooks.callAll(`${MODULE_ID}.combat`, state, tag, pick?.name ?? null);
  if (quiet) return pick;
  if (pick) ui.notifications.info(t(`Combat.Done.${state}`, { area, list: pick.name }));
  else if (state !== 'end') ui.notifications.warn(t('Combat.Missing', { area, state: t(`Combat.State.${state}`), default: setLabel(fallback) }));
  return pick;
}

/** The combat state now: 'tension' | 'combat' | 'boss', or '' (none, or after End). */
export function combatState() {
  try { return game.settings.get(MODULE_ID, SETTING.COMBAT_STATE) || ''; } catch (_) { return ''; }
}

function setCombatState(v) {
  return combatState() === v ? null : game.settings.set(MODULE_ID, SETTING.COMBAT_STATE, v);
}

/**
 * Stop everything this module plays: combat music (if a combat state is on) and the mood.
 * The room light goes back to normal.
 */
export async function stopAll() {
  if (!game.user?.isGM) return ui.notifications.warn(t('Notify.GmOnly'));
  if (combatState()) {
    for (const p of game.playlists) if (p.channel === 'music' && isPlaying(p)) await p.stopAll();
    await setCombatState('');
  }
  return applyMoodSwitch(null);
}
