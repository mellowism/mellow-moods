import { MODULE_ID, t } from './constants.js';
import { getMood, getActiveId } from './store.js';
import { findPlaylist } from './sound.js';
import { sendRoom, webhookUrl } from './light.js';

/**
 * Combat music by area. Playlists are found by name: "<area> - Tension",
 * "<area> - Combat", "<area> - Boss" and, after the fight, "<area> - Explore",
 * with "Default - …" as the fallback. The area is the active mood's tag; with no
 * mood, the first part of the ambience that plays ("Underground - Cave" → "Underground").
 * Ambience and sounds play on; only music changes.
 *
 * With a room-light webhook set, the room light follows: candle for tension, fire for
 * the fight; End puts it back the way it was before the fight.
 */

export const COMBAT_STATES = ['tension', 'combat', 'boss', 'end'];
const LIST = { tension: 'Tension', combat: 'Combat', boss: 'Boss', end: 'Explore' };
const LIGHT = {
  tension: { effect: 'candle', color: '#ff6e14', brightness: 30, transition: 3 },
  combat: { effect: 'fire', color: '#ff1900', brightness: 70, transition: 1 },
  boss: { effect: 'fire', color: '#ff1900', brightness: 90, transition: 1 }
};

const isPlaying = (p) => p.playing || p.sounds.some(s => s.playing);

export function combatArea() {
  const tag = getMood(getActiveId())?.tag;
  if (tag) return tag;
  const amb = game.playlists.find(p => p.channel === 'environment' && isPlaying(p) && p.name.includes(' - '))
    ?? (canvas?.scene?.playlist?.name?.includes(' - ') ? canvas.scene.playlist : null);
  return amb ? amb.name.split(' - ')[0].trim() : 'Default';
}

/**
 * @param {'tension'|'combat'|'boss'|'end'} state
 * @param {{ light?: object|null, quiet?: boolean }} options  light: room light for this
 *        state instead of the default, or null for none
 */
export async function combat(state, { light, quiet = false } = {}) {
  if (!game.user?.isGM) return ui.notifications.warn(t('Notify.GmOnly'));
  if (!COMBAT_STATES.includes(state)) return;
  const area = combatArea();
  const mood = getMood(getActiveId());
  let pick = findPlaylist(`${area} - ${LIST[state]}`);
  if (!pick && state !== 'end') pick = findPlaylist(`Default - ${LIST[state]}`);
  if (!pick && state === 'end') pick = findPlaylist(mood?.music);   // back to the mood's own music, if it has one

  for (const p of game.playlists) {
    if (p.channel === 'music' && p !== pick && isPlaying(p)) await p.stopAll();
  }
  if (pick && !isPlaying(pick)) await pick.playAll();

  if (light !== null && webhookUrl()) {
    if (state === 'end') sendRoom({ restore: 'combat' });
    else sendRoom({ ...(light ?? LIGHT[state]), mood: mood?.id ?? '', tag: area, snapshot: 'combat' });
  }

  Hooks.callAll(`${MODULE_ID}.combat`, state, area, pick?.name ?? null);
  if (quiet) return pick;
  if (pick) ui.notifications.info(t(`Combat.Done.${state}`, { area, list: pick.name }));
  else if (state !== 'end') ui.notifications.warn(t('Combat.Missing', { area, state: LIST[state] }));
  return pick;
}
