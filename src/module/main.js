import { MODULE_ID, SETTING } from './constants.js';
import { getMoods, getMood, getActiveId } from './store.js';
import { mood } from './engine.js';
import { MoodManager } from './manager.js';
import { registerSceneHooks, sceneMoodId } from './scene.js';

/**
 * Mellow Moods — one click sets the mood: ambience, music, sound layers,
 * room lights (webhook), weather (FXMaster) and scene darkness.
 *
 * API: game.modules.get("mellow-moods").api
 *   .mood(id)       switch to a mood; .mood(null) = no mood   (GM only)
 *   .current()      the active mood, or null
 *   .list()         all moods
 *   .get(id)        one mood
 *   .open()         open the Moods window
 *   .sceneMood(s)   id of the mood set on a scene, or null
 * Hook: "mellow-moods.applied" (next, prev) after every switch.
 */

Hooks.once('init', () => {
  game.settings.register(MODULE_ID, SETTING.MOODS, {
    scope: 'world', config: false, type: Object, default: { list: [] },
    onChange: () => MoodManager.refresh()
  });
  game.settings.register(MODULE_ID, SETTING.ACTIVE, {
    scope: 'world', config: false, type: String, default: '',
    onChange: () => MoodManager.refresh()
  });
  game.settings.registerMenu(MODULE_ID, 'manager', {
    name: 'MOODS.Settings.Manager.Name',
    label: 'MOODS.Settings.Manager.Label',
    icon: 'fas fa-masks-theater',
    type: MoodManager,
    restricted: true
  });

  const mod = game.modules.get(MODULE_ID);
  if (mod) {
    mod.api = {
      mood,
      current: () => getMood(getActiveId()),
      list: () => getMoods(),
      get: (id) => getMood(id),
      open: () => new MoodManager().render(true),
      sceneMood: (scene) => sceneMoodId(scene ?? game.scenes?.active)
    };
  }
  registerSceneHooks();
});
