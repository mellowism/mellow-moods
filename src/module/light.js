import { MODULE_ID, SETTING } from './constants.js';
import { hasLightning } from './weather.js';
import { getMood, getActiveId, getCombatSet } from './store.js';

/**
 * Room light. The module sends what the mood wants — effect, color, brightness —
 * to ONE webhook (module setting), e.g. a Home Assistant webhook automation made
 * from the blueprint in this module's repo. Home Assistant picks the lights.
 *
 * Sent as a form (application/x-www-form-urlencoded) with "no-cors": a browser may
 * send that to another server without CORS setup; Home Assistant reads it as
 * trigger.data. Fire and forget: the answer can't be read and isn't needed.
 *
 * Fields: mood, name, tag, effect (off|steady|candle|fire|pulse), color (#rrggbb),
 * brightness (1–100), lightning (1|0), transition (s); macros may add
 * snapshot ("combat") or restore ("combat"|"session").
 */

export function webhookUrl() {
  try { return String(game.settings.get(MODULE_ID, SETTING.WEBHOOK) ?? '').trim(); } catch (_) { return ''; }
}

/**
 * True when the browser will block the request as mixed content: Foundry is open over
 * https and the webhook is plain http on another machine. fetch with "no-cors" fails
 * silently then, so the lights never change. localhost / 127.0.0.1 / [::1] are allowed.
 */
export function isMixedContent(url = webhookUrl()) {
  if (globalThis.location?.protocol !== 'https:') return false;
  const u = String(url ?? '').trim();
  if (!/^http:/i.test(u)) return false;
  let host = '';
  try { host = new URL(u).hostname.toLowerCase(); } catch (_) { return true; }
  return !(host === 'localhost' || host.endsWith('.localhost') || host === '127.0.0.1' || host === '[::1]' || host === '::1');
}

function post(url, data) {
  if (!url) return false;
  try {
    const body = data ? new URLSearchParams(Object.entries(data).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)])) : undefined;
    fetch(url, { method: 'POST', mode: 'no-cors', body }).catch(() => {});
    return true;
  } catch (_) {
    return false;  // invalid URL
  }
}

export function sendRoom(data) {
  return post(webhookUrl(), data);
}

export function roomPayload(mood, room = mood?.room) {
  if (!room) return null;
  return {
    mood: mood?.id ?? '', name: mood?.name ?? '', tag: mood ? (getCombatSet(mood.combat)?.name ?? '') : '',
    effect: room.effect, color: room.color, brightness: room.brightness,
    // A sound with flash times the flashes itself (thunder follows); otherwise Home Assistant flashes on its own.
    lightning: hasLightning(mood?.weather) && !mood?.layers?.some(l => l.flash) ? 1 : 0, transition: 3
  };
}

/**
 * One lightning flash in the room. The running mood's light goes along, so Home Assistant
 * comes back to it (and keeps its own flashes going) after the flash.
 */
export function flashRoom() {
  const active = getMood(getActiveId());
  return sendRoom({ ...(active?.room ? roomPayload(active) : {}), flash: 1 });
}

/** Legacy: a mood with a webhook URL of its own. */
export function callLight(url) {
  post(url, null);
}

/**
 * Settings → Test: a short orange pulse to the URL in the field (saved or not),
 * then the lights go back — to the running mood's light, or to how they were.
 */
export function testWebhook(url) {
  if (!post(url, { mood: 'test', name: 'Test', effect: 'pulse', color: '#ff9a3c', brightness: 80, transition: 1 })) return false;
  setTimeout(() => {
    const active = getMood(getActiveId());
    post(url, active?.room ? roomPayload(active) : { restore: 'session' });
  }, 5000);
  return true;
}
