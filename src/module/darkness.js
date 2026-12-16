import { MODULE_ID, FLAG, DARKNESS_MS } from './constants.js';

/**
 * Scene darkness. The first time a mood changes it, the scene's own value is
 * remembered in a flag; a mood with no darkness (null) glides back to it.
 * Core animates the change on clients viewing the scene (animateDarkness).
 * Scenes with "Lock darkness" on are left alone.
 */
export async function applyDarkness(scene, target) {
  if (!scene || scene.environment?.darknessLock) return;
  const current = Number(scene.environment?.darknessLevel ?? 0);
  const base = scene.getFlag(MODULE_ID, FLAG.BASE_DARKNESS);
  const hasBase = typeof base === 'number';

  if (target === null) {
    if (!hasBase) return;
    if (Math.abs(current - base) > 0.001) {
      await scene.update({ 'environment.darknessLevel': base }, { animateDarkness: DARKNESS_MS });
    }
    await scene.unsetFlag(MODULE_ID, FLAG.BASE_DARKNESS);
    return;
  }

  if (!hasBase) await scene.setFlag(MODULE_ID, FLAG.BASE_DARKNESS, current);
  if (Math.abs(current - target) > 0.001) {
    await scene.update({ 'environment.darknessLevel': target }, { animateDarkness: DARKNESS_MS });
  }
}
