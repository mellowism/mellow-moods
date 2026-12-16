import { MODULE_ID, t } from './constants.js';
import { getMoods } from './store.js';

/**
 * One script macro per mood, for the hotbar or a Stream Deck.
 * A mood that already has a macro calling it is left alone — whatever its
 * name, icon or folder — so macros you set up yourself keep working.
 */

export function moodCommand(id) {
  return `game.modules.get("${MODULE_ID}")?.api?.mood(${JSON.stringify(id)});`;
}

function callsMood(macro, id) {
  const cmd = macro.command ?? '';
  return cmd.includes(`mood(${JSON.stringify(id)})`) || cmd.includes(`mood('${id}')`);
}

export async function createMacros() {
  let created = 0;
  let kept = 0;
  let folder = null;
  for (const m of getMoods()) {
    if (game.macros.some(x => x.type === 'script' && callsMood(x, m.id))) { kept++; continue; }
    folder ??= game.folders.find(f => f.type === 'Macro' && f.name === t('Macros.Folder'))
      ?? await Folder.create({ name: t('Macros.Folder'), type: 'Macro' });
    await Macro.create({
      name: t('Macros.Name', { name: m.name }),
      type: 'script',
      command: moodCommand(m.id),
      img: m.img || 'icons/svg/sound.svg',
      folder: folder.id
    });
    created++;
  }
  ui.notifications.info(t('Macros.Done', { created, kept }));
}
