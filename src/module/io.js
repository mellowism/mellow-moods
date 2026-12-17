import { MODULE_ID, t } from './constants.js';
import { getMoods, mergeMoods, getLibrary, mergeLibrary, getFolders, mergeFolders, getCombatSets, mergeCombatSets } from './store.js';

/** Download all moods (with their folders, combat sets and saved effects) as moods.json — for backup or to share. */
export function exportMoods() {
  const data = { module: MODULE_ID, version: game.modules.get(MODULE_ID)?.version ?? '', moods: getMoods(),
    folders: getFolders(), combatSets: getCombatSets(), library: getLibrary() };
  foundry.utils.saveDataToFile(JSON.stringify(data, null, 2), 'application/json', 'moods.json');
}

/**
 * Read a moods file. Accepts { moods: [...] } (what Export writes) or a bare array.
 * Moods with an id that already exists replace it; the rest are added.
 * Saved effects in the file ({ library: [...] }) are merged the same way, by key.
 */
export async function importMoods() {
  const file = await foundry.applications.api.DialogV2.prompt({
    window: { title: t('Import.Title'), icon: 'fas fa-file-import' },
    content: `<p>${t('Import.Hint')}</p><input type="file" name="file" accept=".json,application/json">`,
    ok: { label: t('Import.Ok'), callback: (_event, button) => button.form.elements.file?.files?.[0] ?? null },
    rejectClose: false
  });
  if (!file) return;

  let parsed;
  try {
    parsed = JSON.parse(await foundry.utils.readTextFromFile(file));
  } catch (_) {
    ui.notifications.error(t('Import.Bad'));
    return;
  }
  const list = Array.isArray(parsed) ? parsed : parsed?.moods;
  if (!Array.isArray(list) || !list.length) {
    ui.notifications.error(t('Import.Bad'));
    return;
  }
  if (Array.isArray(parsed?.library)) await mergeLibrary(parsed.library);
  if (Array.isArray(parsed?.folders)) await mergeFolders(parsed.folders);
  if (Array.isArray(parsed?.combatSets)) await mergeCombatSets(parsed.combatSets);
  const { added, replaced } = await mergeMoods(list);
  ui.notifications.info(t('Import.Done', { added, replaced }));
}
