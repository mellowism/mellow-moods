import { MODULE_ID, FLAG, t, escapeHtml } from './constants.js';
import { getMoods, getActiveId } from './store.js';
import { mood } from './engine.js';

/**
 * A mood per scene. Scene Config gets a "Mood" field (a scene flag); when the
 * scene is activated, its mood starts. A scene without a mood ends the active
 * mood, so the old mood's sound, weather and darkness don't linger.
 *
 * With Foundry Table Mode active (0.27.4+), Table Mode stops the old audio on
 * activation and then calls "tableMode.sceneAudioStopped"; the mood waits for
 * that hook, so Table Mode can't stop what the mood just started.
 */

const TABLE_MODE = 'foundry-table-mode';
const TABLE_MODE_HOOK_SINCE = '0.27.4';

export function sceneMoodId(scene) {
  const id = scene?.getFlag?.(MODULE_ID, FLAG.SCENE_MOOD);
  return typeof id === 'string' && id ? id : null;
}

/** Only one GM acts, even when several are connected. */
function isLeadGM() {
  const gm = game.users?.activeGM;
  return gm ? gm.isSelf : !!game.user?.isGM;
}

function tableModeHandlesActivation() {
  const tm = game.modules.get(TABLE_MODE);
  if (!tm?.active) return false;
  return !foundry.utils.isNewerVersion(TABLE_MODE_HOOK_SINCE, tm.version ?? '0');
}

function hasLeftovers(scene) {
  const fx = scene?.getFlag?.(MODULE_ID, FLAG.FX);
  const fxCount = (fx?.particles?.length ?? 0) + (fx?.filters?.length ?? 0);
  return fxCount > 0 || typeof scene?.getFlag?.(MODULE_ID, FLAG.BASE_DARKNESS) === 'number';
}

export async function onSceneActivated(scene) {
  if (!scene || !isLeadGM()) return;
  const keep = scene.playlist ?? null;
  const id = sceneMoodId(scene);
  if (id) return mood(id, { scene, keep });
  if (getActiveId() || hasLeftovers(scene)) return mood(null, { scene, keep, quiet: true, keepRoom: true });
}

function addMoodField(app, html) {
  if (!game.user?.isGM) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  const scene = app?.document;
  if (!root || !scene) return;
  const name = `flags.${MODULE_ID}.${FLAG.SCENE_MOOD}`;
  if (root.querySelector(`[name="${name}"]`)) return;

  const anchor = (root.querySelector('[name="playlistSound"]') ?? root.querySelector('[name="playlist"]'))?.closest('.form-group');
  const tab = root.querySelector('.tab[data-tab="ambience"]') ?? root.querySelector('.tab[data-tab="basics"]');
  if (!anchor && !tab) return;

  const current = sceneMoodId(scene) ?? '';
  const moods = getMoods();
  const opt = (value, label, sel) => `<option value="${escapeHtml(value)}"${sel ? ' selected' : ''}>${escapeHtml(label)}</option>`;
  const options = [opt('', t('Scene.None'), !current), ...moods.map(m => opt(m.id, m.name, m.id === current))];
  if (current && !moods.some(m => m.id === current)) options.push(opt(current, `${current} (?)`, true));

  // Its own group under Audio: a mood is more than sound (room light, effects, darkness).
  const set = document.createElement('fieldset');
  set.innerHTML = `<legend>${escapeHtml(t('Scene.Mood'))}</legend>
    <div class="form-group"><label>${escapeHtml(t('Scene.Mood'))}</label><div class="form-fields"><select name="${name}">${options.join('')}</select></div>
    <p class="hint">${escapeHtml(t('Scene.Hint'))}</p></div>`;
  const audio = anchor?.closest('fieldset');
  if (audio) audio.after(set); else if (anchor) anchor.after(set); else tab.append(set);
}

export function registerSceneHooks() {
  Hooks.on('updateScene', (scene, change) => {
    if (change?.active !== true || tableModeHandlesActivation()) return;
    onSceneActivated(scene);
  });
  Hooks.on('tableMode.sceneAudioStopped', (scene) => {
    if (tableModeHandlesActivation()) onSceneActivated(scene);
  });
  Hooks.on('renderSceneConfig', addMoodField);
}
