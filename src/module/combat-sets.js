import { MODULE_ID, SLOTS, DEFAULT_SET, t, escapeHtml as esc } from './constants.js';
import { getCombatSets, saveCombatSets, autoFill, uniqueKey, slugify, getMoods, saveMoods, setLabel } from './store.js';

const { ApplicationV2 } = foundry.applications.api;

/**
 * Combat music… — one row per combat set, one playlist per state (Tension, Combat,
 * Boss, After). Any music playlist, whatever its name. A mood picks its set in the
 * editor; an empty slot uses the Default set's. Edits stay here until Save.
 */
export class CombatSetsApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-combat-sets`,
    classes: ['mellow-moods', 'mm-sets'],
    window: { title: 'MOODS.Sets.Title', icon: 'fa-solid fa-gear', resizable: true },
    position: { width: 900, height: 'auto' },
    actions: {
      add: CombatSetsApp.#onAdd,
      remove: CombatSetsApp.#onRemove,
      save: CombatSetsApp.#onSave
    }
  };

  sets = getCombatSets().map(s => ({ ...s }));

  async _renderHTML() {
    const music = game.playlists.filter(p => p.channel === 'music').map(p => p.name).sort((a, b) => a.localeCompare(b));
    const select = (i, slot, value) => {
      const opts = [`<option value="">—</option>`, ...music.map(n => `<option value="${esc(n)}"${n === value ? ' selected' : ''}>${esc(n)}</option>`)];
      if (value && !music.includes(value)) opts.push(`<option value="${esc(value)}" selected>${esc(value)} (?)</option>`);
      return `<select data-i="${i}" data-slot="${slot}" data-tooltip="${esc(value || '—')}" aria-label="${esc(t(`Sets.Slot.${slot}`))}">${opts.join('')}</select>`;
    };
    const rows = this.sets.map((s, i) => `
      <tr>
        <td>${s.id === DEFAULT_SET ? `<input type="text" value="${esc(setLabel(s))}" disabled aria-label="${esc(t('Tab.Name'))}">` : `<input type="text" data-i="${i}" data-slot="name" value="${esc(s.name)}" aria-label="${esc(t('Tab.Name'))}">`}</td>
        ${SLOTS.map(k => `<td>${select(i, k, s[k])}</td>`).join('')}
        <td>${s.id === DEFAULT_SET ? '' : `<button type="button" class="mm-x" data-action="remove" data-i="${i}" aria-label="${esc(t('Tab.Remove'))}"><i class="fa-solid fa-xmark"></i></button>`}</td>
      </tr>`).join('');
    return `
      <div class="mm-sets-body">
        <p class="mm-note">${t('Sets.Hint')}</p>
        <table>
          <thead><tr><th></th>${SLOTS.map(k => `<th>${t(`Sets.Slot.${k}`)}</th>`).join('')}<th></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="mm-sets-foot">
          <button type="button" data-action="add"><i class="fa-solid fa-plus"></i> ${t('Sets.New')}</button>
          <button type="button" data-action="save"><i class="fa-solid fa-floppy-disk"></i> ${t('Tab.Save')}</button>
        </div>
      </div>`;
  }

  _replaceHTML(html, content) {
    content.innerHTML = html;
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    if (this.element.dataset.mmBound) return;
    this.element.dataset.mmBound = '1';
    this.element.addEventListener('change', (ev) => {
      const el = ev.target;
      const i = Number(el.dataset?.i);
      const slot = el.dataset?.slot;
      if (!slot || !this.sets[i]) return;
      if (slot === 'name') {
        // A new name that matches playlists ("Sea" → "Sea - Tension" …) fills the empty slots.
        this.sets[i] = autoFill({ ...this.sets[i], name: el.value.trim() || this.sets[i].name });
        return this.render();
      }
      this.sets[i][slot] = el.value;
    });
  }

  static #onAdd() {
    const name = t('Sets.NewName');
    this.sets.push({ id: '', name, tension: '', combat: '', boss: '', after: '' });
    this.render();
  }

  static async #onRemove(_ev, el) {
    const s = this.sets[Number(el.dataset.i)];
    if (!s) return;
    const used = getMoods().filter(m => m.combat === s.id).map(m => m.name);
    if (used.length) {
      const ok = await foundry.applications.api.DialogV2.confirm({
        window: { title: t('Sets.Remove') }, content: `<p>${t('Sets.RemoveUsed', { name: esc(s.name), list: esc(used.join(', ')) })}</p>`, rejectClose: false
      });
      if (!ok) return;
    }
    this.sets.splice(Number(el.dataset.i), 1);
    this.render();
  }

  static async #onSave() {
    // New sets get an id from their name; existing ids never change (moods point at them).
    const taken = this.sets.filter(s => s.id).map(s => s.id);
    const list = this.sets.map(s => {
      if (s.id) return s;
      const id = uniqueKey(slugify(s.name), taken);
      taken.push(id);
      return { ...s, id };
    });
    const saved = await saveCombatSets(list);
    // Moods whose set was removed go back to Default.
    const ids = new Set(saved.map(s => s.id));
    const moods = getMoods();
    if (moods.some(m => m.combat && !ids.has(m.combat))) await saveMoods(moods.map(m => (m.combat && !ids.has(m.combat) ? { ...m, combat: '' } : m)));
    ui.notifications.info(t('Sets.Saved'));
    this.close();
  }
}

export function openCombatSets() {
  const open = foundry.applications.instances?.get(`${MODULE_ID}-combat-sets`);
  if (open) return open.bringToFront?.() ?? open.render(true);
  return new CombatSetsApp().render(true);
}
