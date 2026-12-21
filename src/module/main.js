import { MODULE_ID, SETTING } from './constants.js';
import { getMoods, getMood, getActiveId, initCombatSets, getCombatSets } from './store.js';
import { mood } from './engine.js';
import { MoodsTab, registerTab } from './tab.js';
import { registerSceneHooks, sceneMoodId } from './scene.js';
import { sendRoom, testWebhook, flashRoom, isMixedContent } from './light.js';
import { t } from './constants.js';
import { startRandom, playOnce } from './random.js';
import { combat, combatState, stopAll } from './combat.js';

/**
 * Mellow Moods — one click sets the mood: ambience, music, sounds, room light
 * (webhook), effects (FXMaster) and scene darkness. Edited in the Moods sidebar tab.
 *
 * API: game.modules.get("mellow-moods").api
 *   .mood(id)       switch to a mood; .mood(null) = no mood   (GM only)
 *   .current()      the active mood, or null
 *   .list()         all moods
 *   .get(id)        one mood
 *   .open()         show the Moods tab
 *   .sceneMood(s)   id of the mood set on a scene, or null
 *   .light(data)    send room-light fields to the webhook, e.g.
 *                   { effect: "fire", color: "#ff1900", brightness: 70, snapshot: "combat" }
 *                   or { restore: "combat" }   (for combat macros)
 *   .combat(state)  combat music: "tension" | "combat" | "boss" | "end" — the playlist the
 *                   active mood's combat set names (room light follows)
 *   .combatSets()   all combat sets
 *   .combatState()  'tension' | 'combat' | 'boss' while combat music plays, else ''
 *   .stop()         stop everything: the mood and the combat music (the tab's Stop)
 *   .flash(thunder) one lightning flash in the room; with { playlist, sound } a variant of
 *                   that sound follows 1–3 s later, e.g. { playlist: "Weather", sound: "Thunder 1" }
 * Hook: "mellow-moods.applied" (next, prev) after every switch.
 */

Hooks.once('init', () => {
  const refresh = () => MoodsTab.refresh();
  game.settings.register(MODULE_ID, SETTING.MOODS, { scope: 'world', config: false, type: Object, default: { list: [] }, onChange: refresh });
  game.settings.register(MODULE_ID, SETTING.ACTIVE, { scope: 'world', config: false, type: String, default: '', onChange: refresh });
  game.settings.register(MODULE_ID, SETTING.LIBRARY, { scope: 'world', config: false, type: Object, default: { list: [] }, onChange: refresh });
  game.settings.register(MODULE_ID, SETTING.FOLDERS, { scope: 'world', config: false, type: Object, default: { list: [] }, onChange: refresh });
  game.settings.register(MODULE_ID, SETTING.COMBAT_SETS, { scope: 'world', config: false, type: Object, default: { list: [] }, onChange: refresh });
  game.settings.register(MODULE_ID, SETTING.COMBAT_STATE, { scope: 'world', config: false, type: String, default: '', onChange: refresh });
  game.settings.register(MODULE_ID, SETTING.COLLAPSED, { scope: 'client', config: false, type: Array, default: [] });
  game.settings.register(MODULE_ID, SETTING.WEBHOOK, {
    name: 'MOODS.Settings.Webhook.Name', hint: 'MOODS.Settings.Webhook.Hint',
    scope: 'world', config: true, restricted: true, type: String, default: '', onChange: refresh
  });

  registerTab();

  const mod = game.modules.get(MODULE_ID);
  if (mod) {
    mod.api = {
      mood,
      current: () => getMood(getActiveId()),
      list: () => getMoods(),
      get: (id) => getMood(id),
      open: () => { ui.sidebar?.expand?.(); ui.sidebar?.changeTab?.(MODULE_ID, 'primary'); },
      sceneMood: (scene) => sceneMoodId(scene ?? game.scenes?.active),
      combat: (state, options) => combat(state, options),
      combatSets: () => getCombatSets(),
      combatState: () => combatState(),
      stop: () => stopAll(),
      light: (data) => sendRoom({ transition: 3, ...data }),
      flash: (thunder = null) => {
        const sent = flashRoom();
        if (thunder?.playlist && thunder?.sound) {
          setTimeout(() => playOnce({ playlist: thunder.playlist, sound: thunder.sound, volume: thunder.volume ?? null }), sent ? 1000 + Math.random() * 2000 : 0);
        }
        return sent;
      }
    };
  }
  registerSceneHooks();
});

Hooks.once('ready', () => {
  if (!game.user?.isGM) {
    // The tab is for GMs; hide its button if this Foundry version shows it anyway.
    const style = document.createElement('style');
    style.textContent = `#sidebar-tabs [data-tab="${MODULE_ID}"], #sidebar .tabs [data-tab="${MODULE_ID}"] { display: none !important; }`;
    document.head.appendChild(style);
    return;
  }
  // Random sounds run on a timer in the GM's browser: start them again after a reload.
  const gm = game.users?.activeGM;
  if (gm && !gm.isSelf) return;
  // First run of 0.6: combat sets from playlists named "<area> - Combat" …
  initCombatSets().catch(e => console.warn(`[${MODULE_ID}] combat sets`, e));
  const active = getMood(getActiveId());
  if (active?.layers.some(l => l.mode === 'random')) startRandom(active.layers);
});

Hooks.on('updateScene', (scene, change) => {
  if (change?.active === true || foundry.utils.hasProperty(change, `flags.${MODULE_ID}`)) MoodsTab.refresh();
});

// Configure Settings: a Test button next to the room-light webhook.
Hooks.on('renderSettingsConfig', (_app, html) => {
  const root = html instanceof HTMLElement ? html : html?.[0];
  const input = root?.querySelector(`[name="${MODULE_ID}.${SETTING.WEBHOOK}"]`);
  if (!input || input.parentElement?.querySelector('.mm-test')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'mm-test';
  button.style.flex = '0 0 auto';
  button.style.width = 'auto';
  button.innerHTML = `<i class="fa-solid fa-lightbulb"></i> ${t('Settings.Webhook.Test')}`;
  button.addEventListener('click', (ev) => {
    ev.preventDefault();
    const url = input.value.trim();
    if (!url) return ui.notifications.warn(t('Settings.Webhook.Empty'));
    const blocked = isMixedContent(url);
    if (testWebhook(url)) {
      if (blocked) ui.notifications.warn(t('Settings.Webhook.Blocked'));
      else ui.notifications.info(t('Settings.Webhook.Sent'));
    }
  });
  input.after(button);

  // https Foundry + http webhook: the browser blocks the request without a word. Say so here.
  const warning = document.createElement('p');
  warning.className = 'notes mm-mixed';
  warning.style.color = 'var(--color-level-warning, #ee9b3a)';
  warning.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${t('Settings.Webhook.Mixed')}`;
  const update = () => { warning.hidden = !isMixedContent(input.value); };
  update();
  input.addEventListener('input', update);
  const group = input.closest('.form-group');
  if (group) group.append(warning);
  else button.after(warning);
});
