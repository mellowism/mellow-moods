import { MODULE_ID, ROOM_EFFECTS, RANDOM_EVERY, DEFAULT_SET, t, escapeHtml as esc } from './constants.js';
import { getMoods, getMood, getActiveId, saveMoods, normalizeMood, getLibrary, putSaved, saveLibrary, uniqueKey, slugify,
  getFolders, saveFolders, getCollapsed, setCollapsed, getCombatSets } from './store.js';
import { openCombatSets } from './combat-sets.js';
import { mood } from './engine.js';
import { hasWeather, fxCatalog, readSceneEffects } from './weather.js';
import { webhookUrl, sendRoom, roomPayload } from './light.js';
import { importMoods, exportMoods } from './io.js';
import { createMacros } from './macros.js';
import { sceneMoodId } from './scene.js';
import { CSS } from './tab-css.js';
import { combat, COMBAT_STATES, combatState, stopAll } from './combat.js';

const { AbstractSidebarTab } = foundry.applications.sidebar;

const STRENGTHS = ['light', 'medium', 'heavy'];
const GROUPS = ['weather', 'ambient', 'animals', 'other'];
const clone = (x) => foundry.utils.deepClone(x);
const isPlaying = (p) => p.playing || p.sounds.some(s => s.playing);

/**
 * The Moods sidebar tab (GM only): the list of moods on top, the selected mood's
 * editor below. Edits stay in a draft until Save; ▶ in the editor tries the draft.
 */
export class MoodsTab extends AbstractSidebarTab {
  static tabName = MODULE_ID;

  static DEFAULT_OPTIONS = {
    id: MODULE_ID,
    classes: ['mellow-moods', 'mm-tab', 'directory'],
    window: { title: 'MOODS.Tab.Title', icon: 'fa-solid fa-masks-theater' },
    actions: {
      play: MoodsTab.#onPlay, combat: (_ev, el) => combat(el.dataset.v), stop: MoodsTab.#onStop, select: MoodsTab.#onSelect,
      newMood: MoodsTab.#onNew, importMoods: () => importMoods(), exportMoods: () => exportMoods(), macros: () => createMacros(),
      copyPlaying: MoodsTab.#onCopyPlaying, soundFlash: MoodsTab.#onSoundFlash, addSound: MoodsTab.#noop, removeSound: MoodsTab.#onRemoveSound, soundMode: MoodsTab.#onSoundMode,
      togglePicker: MoodsTab.#onTogglePicker, toggleEffect: MoodsTab.#onToggleEffect, removeEffect: MoodsTab.#onRemoveEffect,
      strength: MoodsTab.#onStrength, copyScene: MoodsTab.#onCopyScene, confirmCopy: MoodsTab.#onConfirmCopy, cancelCopy: MoodsTab.#onCancelCopy,
      roomEffect: MoodsTab.#onRoomEffect, dropLegacy: MoodsTab.#onDropLegacy, testLight: MoodsTab.#onTestLight, pickImg: MoodsTab.#onPickImg,
      save: MoodsTab.#onSave, tryDraft: MoodsTab.#onTry, copyMood: MoodsTab.#onCopyMood, deleteMood: MoodsTab.#onDelete,
      newFolder: MoodsTab.#onNewFolder, toggleFolder: MoodsTab.#onToggleFolder, collapseFolders: MoodsTab.#onCollapseAll, stopAll: () => stopAll(),
      combatSets: () => openCombatSets()
    }
  };

  /** Re-render if open. A dirty draft survives; a clean one is reloaded from the store. */
  static refresh() {
    const app = ui[MODULE_ID] ?? foundry.applications.instances?.get(MODULE_ID);
    if (app?.rendered) app.render();
  }

  selId = null;
  draft = null;
  dirty = false;
  picker = false;
  copying = null;   // { name, entries } while naming a copy from the scene
  search = '';      // the list filter (kept across renders)

  /* ---------- rendering ---------- */

  async _renderHTML() {
    injectCss();
    if (!game.user?.isGM) return `<div class="mm-body"><p class="mm-empty">${t('Notify.GmOnly')}</p></div>`;
    const moods = getMoods();
    if (this.selId && !moods.some(m => m.id === this.selId) && !this.dirty) { this.selId = null; this.draft = null; }
    if (this.selId && !this.dirty) this.draft = clone(getMood(this.selId));
    if (!this.selId && moods.length && !this.draft) { this.selId = moods[0].id; this.draft = clone(moods[0]); }
    return `<div class="mm-body">${this.#headerHtml()}${this.#topHtml(moods)}${this.#listHtml(moods)}${this.draft ? this.#editorHtml() : ''}</div>`;
  }

  _replaceHTML(html, content) {
    const scroll = content.scrollTop;
    content.innerHTML = html;
    content.scrollTop = scroll;
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const el = this.element;
    if (el.dataset.mmBound) return;
    el.dataset.mmBound = '1';
    el.addEventListener('change', (ev) => this.#onField(ev, true));
    el.addEventListener('input', (ev) => this.#onField(ev, false));
    el.addEventListener('dragstart', (ev) => {
      const row = ev.target.closest?.('.directory-item.entry[data-entry-id]');
      if (!row) return;
      ev.dataTransfer.setData('text/plain', `mellow-moods:${row.dataset.entryId}`);
      ev.dataTransfer.effectAllowed = 'move';
    });
    // Same feedback as Foundry's directories: the folder under the cursor gets "droptarget".
    const zone = (ev) => ev.target.closest?.('[data-drop]');
    const mark = (z) => el.querySelectorAll('.droptarget').forEach(x => x.classList.toggle('droptarget', x === z?.closest('.folder')));
    el.addEventListener('dragover', (ev) => {
      const z = zone(ev);
      if (!z) return;
      ev.preventDefault();
      mark(z);
      z.closest('.folder')?.classList.add('droptarget');
    });
    el.addEventListener('dragend', () => mark(null));
    el.addEventListener('drop', (ev) => {
      const z = zone(ev);
      mark(null);
      const data = ev.dataTransfer?.getData('text/plain') ?? '';
      if (!z || !data.startsWith('mellow-moods:')) return;
      ev.preventDefault();
      this.#moveMood(data.slice('mellow-moods:'.length), z.dataset.drop);
    });
    // Right-click a folder: Foundry's own context menu.
    const CM = foundry.applications.ux?.ContextMenu?.implementation ?? foundry.applications.ux?.ContextMenu;
    if (CM) {
      new CM(el, '.folder-header', [
        { label: 'MOODS.Folder.Edit', icon: icon('fa-solid fa-edit'), onClick: (_e, h) => this.#editFolder(h.dataset.folder),
          callback: (h) => this.#editFolder((h?.[0] ?? h).dataset.folder), name: 'MOODS.Folder.Edit' },
        { label: 'MOODS.Folder.Delete', icon: icon('fa-solid fa-trash'), onClick: (_e, h) => this.#deleteFolder(h.dataset.folder),
          callback: (h) => this.#deleteFolder((h?.[0] ?? h).dataset.folder), name: 'MOODS.Folder.Delete' }
      ], { jQuery: false, fixed: true });
    }
  }


  #headerHtml() {
    return `
      <header class="directory-header">
        <div class="header-actions action-buttons flexrow">
          <button type="button" class="create-entry" data-action="newMood" data-tooltip="${esc(t('Tab.NewFromPlaying'))}"><i class="fa-solid fa-masks-theater"></i><span>${t('Tab.CreateMood')}</span></button>
          <button type="button" class="create-folder" data-action="newFolder"><i class="fa-solid fa-folder"></i><span>${t('Folder.New')}</span></button>
        </div>
        <search>
          <i class="fa-solid fa-magnifying-glass" inert></i>
          <input type="search" data-field="search" value="${esc(this.search)}" placeholder="${esc(t('Tab.Search'))}" autocomplete="off" aria-label="${esc(t('Tab.Search'))}">
          <button type="button" class="inline-control icon fa-solid fa-folder-tree" data-action="collapseFolders" data-tooltip="${esc(t('Folder.CollapseAll'))}" aria-label="${esc(t('Folder.CollapseAll'))}"></button>
        </search>
      </header>`;
  }

  #topHtml(moods) {
    const scene = game.scenes?.active ?? canvas?.scene;
    const cur = sceneMoodId(scene) ?? '';
    const opts = [`<option value="">${t('Tab.None')}</option>`, ...moods.map(m => `<option value="${esc(m.id)}"${m.id === cur ? ' selected' : ''}>${esc(m.name)}</option>`)].join('');
    const active = getMood(getActiveId());
    const state = combatState();
    const on = !!(active || state);
    const what = active
      ? `<a class="mm-nowname" data-action="select" data-id="${esc(active.id)}" data-tooltip="${esc(t('Tab.EditThis'))}">${esc(active.name)}</a>`
      : `<span class="mm-nowname mm-dim">${t('Tab.NoMood')}</span>`;
    return `
      <div class="mm-now${on ? ' on' : ''}" role="status">
        <i class="fa-solid ${on ? 'fa-volume-high' : 'fa-volume-xmark'}"></i>
        ${what}${state ? `<span class="mm-nowstate">· ${t(`Combat.State.${state}`)}</span>` : ''}
        <button type="button" class="mm-small${on ? ' mm-running' : ''}" data-action="stopAll" data-tooltip="${esc(t('Tab.StopAll'))}" ${on ? '' : 'disabled'}><i class="fa-solid fa-stop"></i> ${t('Manager.Stop')}</button>
      </div>
      <div class="mm-combat" role="group" aria-label="${esc(t('Combat.Label'))}"><span>${t('Combat.Label')}</span>
        ${COMBAT_STATES.map(s => `<button type="button" class="mm-small${s === state ? ' mm-on' : ''}" data-action="combat" data-v="${s}" data-tooltip="${esc(t(`Combat.Hint.${s}`))}">${t(`Combat.State.${s}`)}</button>`).join('')}
        <button type="button" class="mm-small mm-gear" data-action="combatSets" data-tooltip="${esc(t('Sets.Title'))}" aria-label="${esc(t('Sets.Title'))}"><i class="fa-solid fa-gear"></i></button>
      </div>
      <label class="mm-line mm-scene" data-tooltip="${esc(t('Tab.SceneMoodHint', { scene: scene?.name ?? '—' }))}">${t('Tab.SceneMood')}
        <select data-field="sceneMood" ${scene ? '' : 'disabled'}>${opts}</select></label>`;
  }

  #rowHtml(m, active, sets) {
    const playing = m.id === active;
    return `
      <li class="directory-item entry document flexrow mm-row${m.id === this.selId ? ' active' : ''}${playing ? ' mm-playing' : ''}" draggable="true" data-entry-id="${esc(m.id)}" data-name="${esc(m.name.toLowerCase())}">
        ${m.img ? `<img class="thumbnail" src="${esc(m.img)}" alt="">` : '<i class="thumbnail mm-noimg fa-solid fa-masks-theater"></i>'}
        <a class="entry-name mm-pick" data-action="select" data-id="${esc(m.id)}">
          <strong>${esc(m.name)}${playing ? ` <em>${t('Tab.Playing')}</em>` : ''}</strong><span>${esc(summary(m, sets))}</span>
        </a>
        ${playing
          ? `<button type="button" class="mm-icon mm-running" data-action="stop" data-tooltip="${esc(t('Manager.Stop'))}" aria-label="${esc(t('Manager.Stop'))} ${esc(m.name)}"><i class="fa-solid fa-stop"></i></button>`
          : `<button type="button" class="mm-icon" data-action="play" data-id="${esc(m.id)}" aria-label="${esc(t('Manager.Play'))} ${esc(m.name)}"><i class="fa-solid fa-play"></i></button>`}
      </li>`;
  }

  #listHtml(moods) {
    const active = getActiveId();
    const sets = getCombatSets();
    const byName = (a, b) => a.name.localeCompare(b.name);
    const folders = getFolders().sort(byName);
    const ids = new Set(folders.map(f => f.id));
    const closed = getCollapsed();
    const q = this.search.trim().toLowerCase();
    const hit = (m) => !q || m.name.toLowerCase().includes(q);
    const sorted = [...moods].sort(byName);
    const blocks = folders.map(f => {
      const inside = sorted.filter(m => m.folder === f.id);
      const shown = inside.filter(hit);
      if (q && !shown.length && !f.name.toLowerCase().includes(q)) return '';
      const open = q ? true : !closed.has(f.id);
      return `
        <li class="directory-item folder flexcol${open ? ' expanded' : ''}" data-folder-id="${esc(f.id)}"${f.color ? ` style="--sidebar-folder-color: ${esc(f.color)}"` : ''}>
          <header class="folder-header flexrow" data-action="toggleFolder" data-folder="${esc(f.id)}" data-drop="${esc(f.id)}">
            <i class="fa-solid fa-folder-open fa-fw"></i>
            <strong class="folder-name">${esc(f.name)}</strong>
            <button type="button" class="create-button create-entry icon-plus" data-action="newMood" data-folder="${esc(f.id)}" data-tooltip="${esc(t('Tab.CreateMood'))}" aria-label="${esc(t('Tab.CreateMood'))}"><i class="fa-solid fa-masks-theater"></i></button>
          </header>
          <ol class="subdirectory" data-drop="${esc(f.id)}">${(q ? shown : inside).map(m => this.#rowHtml(m, active, sets)).join('')}</ol>
        </li>`;
    }).join('');
    const root = sorted.filter(m => !ids.has(m.folder) && hit(m)).map(m => this.#rowHtml(m, active, sets)).join('');
    const any = moods.length || folders.length;
    return `
      ${any ? `<ol class="directory-list" data-drop="">${blocks}${root}</ol>` : `<p class="mm-empty">${t('Manager.Empty')}</p>`}
      <div class="mm-bar">
        <button type="button" class="mm-icon" data-action="importMoods" data-tooltip="${esc(t('Manager.Import'))}" aria-label="${esc(t('Manager.Import'))}"><i class="fa-solid fa-file-import"></i></button>
        <button type="button" class="mm-icon" data-action="exportMoods" data-tooltip="${esc(t('Manager.Export'))}" aria-label="${esc(t('Manager.Export'))}"><i class="fa-solid fa-file-export"></i></button>
        <button type="button" class="mm-icon" data-action="macros" data-tooltip="${esc(t('Tab.CreateMacros'))}" aria-label="${esc(t('Tab.CreateMacros'))}"><i class="fa-solid fa-code"></i></button>
      </div>`;
  }

  #editorHtml() {
    const d = this.draft;
    return `
      <section class="mm-editor">
        <div class="mm-head">
          <button type="button" class="mm-img" data-action="pickImg" aria-label="${esc(t('Tab.Icon'))}">${d.img ? `<img src="${esc(d.img)}" alt="">` : '<i class="fa-solid fa-image"></i>'}</button>
          <div class="mm-col mm-grow">
            <label class="mm-line">${t('Tab.Name')}<input type="text" data-field="name" value="${esc(d.name)}"></label>
            <label class="mm-line" data-tooltip="${esc(t('Tab.CombatHint'))}">${t('Tab.Combat')}<select data-field="combat">${combatOptions(d.combat)}</select></label>
          </div>
        </div>
        ${this.#soundHtml(d)}
        ${hasWeather() ? this.#effectsHtml(d) : ''}
        ${this.#roomHtml(d)}
        ${this.#darkHtml(d)}
        <div class="mm-foot">
          <button type="button" class="mm-save${this.dirty ? ' dirty' : ''}" data-action="save" ${this.dirty ? '' : 'disabled'}><i class="fa-solid fa-floppy-disk"></i> ${this.dirty ? t('Tab.Save') : t('Tab.Saved')}</button>
          ${getActiveId() && getActiveId() === d.id
            ? `<button type="button" class="mm-icon mm-running" data-action="stop" data-tooltip="${esc(t('Manager.Stop'))}" aria-label="${esc(t('Manager.Stop'))}"><i class="fa-solid fa-stop"></i></button>`
            : `<button type="button" class="mm-icon" data-action="tryDraft" data-tooltip="${esc(t('Tab.Try'))}" aria-label="${esc(t('Tab.Try'))}"><i class="fa-solid fa-play"></i></button>`}
          <button type="button" data-action="copyMood"><i class="fa-solid fa-copy"></i> ${t('Tab.Copy')}</button>
          <button type="button" class="mm-icon mm-danger" data-action="deleteMood" data-tooltip="${esc(t('Tab.Delete'))}" aria-label="${esc(t('Tab.Delete'))}"><i class="fa-solid fa-trash"></i></button>
        </div>
      </section>`;
  }

  #soundHtml(d) {
    const env = game.playlists.filter(p => p.channel === 'environment');
    const mus = game.playlists.filter(p => p.channel === 'music');
    const sel = (list, value) => [`<option value="">${t('Tab.None')}</option>`, ...list.map(p => `<option value="${esc(p.name)}"${p.name === value ? ' selected' : ''}>${esc(p.name)}</option>`),
      ...(value && !list.some(p => p.name === value) ? [`<option value="${esc(value)}" selected>${esc(value)} (?)</option>`] : [])].join('');
    const rows = d.layers.map((l, i) => {
      const vol = Math.round((l.volume ?? soundVolume(l) ?? 0.5) * 100);
      const random = l.mode === 'random';
      return `
        <li class="mm-sound">
          <div class="mm-srow">
            <span class="mm-sname" data-tooltip="${esc(l.playlist)}">${esc(l.sound)}</span>
            <button type="button" class="mm-x" data-action="removeSound" data-i="${i}" aria-label="${esc(t('Tab.Remove'))}"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="mm-srow">
          <button type="button" class="mm-chip${random ? ' on' : ''}" data-action="soundMode" data-i="${i}" data-tooltip="${esc(random ? t('Tab.RandomHint') : t('Tab.LoopHint'))}">${random ? t('Tab.Random') : t('Tab.Loop')}</button>
          ${random ? `<button type="button" class="mm-chip${l.flash ? ' on' : ''}" data-action="soundFlash" data-i="${i}" data-tooltip="${esc(t('Tab.FlashHint'))}" aria-pressed="${l.flash}" aria-label="${esc(t('Tab.Flash'))}"><i class="fa-solid fa-bolt"></i></button>` : ''}
          ${random ? `<span class="mm-every"><input type="number" min="1" max="3600" data-field="everyLo" data-i="${i}" value="${l.every[0]}" aria-label="${esc(t('Tab.EveryMin'))}">–<input type="number" min="1" max="3600" data-field="everyHi" data-i="${i}" value="${l.every[1]}" aria-label="${esc(t('Tab.EveryMax'))}">s</span>` : ''}
          <input type="range" min="0" max="100" step="5" data-field="volume" data-i="${i}" value="${vol}" aria-label="${esc(t('Tab.Volume'))}">
          <span class="mm-num">${vol}%</span>
          </div>
        </li>`;
    }).join('');
    const taken = new Set(d.layers.map(l => `${l.playlist}\u0000${l.sound}`));
    const sources = game.playlists.filter(p => p.channel !== 'music');
    const add = sources.map(p => {
      const items = [...p.sounds].filter(s => !taken.has(`${p.name}\u0000${s.name}`)).map(s => `<option value="${esc(p.id)}.${esc(s.id)}">${esc(s.name)}</option>`).join('');
      return items ? `<optgroup label="${esc(p.name)}">${items}</optgroup>` : '';
    }).join('');
    return `
      <div class="mm-sec">
        <div class="mm-sechead"><h3>${t('Tab.Sound')}</h3>
          <button type="button" class="mm-small" data-action="copyPlaying"><i class="fa-solid fa-arrow-down"></i> ${t('Tab.CopyPlaying')}</button></div>
        <label class="mm-line">${t('Tab.Ambience')}<select data-field="ambience">${sel(env, d.ambience)}</select></label>
        <label class="mm-line">${t('Tab.Music')}<select data-field="music">${sel(mus, d.music)}</select></label>
        <div class="mm-col">
          <span class="mm-sublabel">${t('Tab.Sounds')}</span>
          ${rows ? `<ul class="mm-sounds">${rows}</ul>` : ''}
          <select data-field="addSound" class="mm-add"><option value="">+ ${t('Tab.Sound1')}</option>${add}</select>
        </div>
      </div>`;
  }

  #effectsHtml(d) {
    const cat = fxCatalog();
    const lib = getLibrary();
    const info = (e) => {
      const cls = (e.kind === 'filter' ? cat.filters : cat.particles)[e.type];
      return { label: cls?.label ? game.i18n.localize(cls.label) : e.type, icon: cls?.icon ?? null };
    };
    const iconHtml = (icon, fa) => (icon ? `<img class="mm-fxicon" src="${esc(icon)}" alt="">` : `<i class="mm-fxicon fa-solid ${fa}"></i>`);
    const rows = d.weather.map((e, i) => {
      if (e.saved) {
        const s = lib.find(x => x.key === e.saved);
        return `<li class="mm-fx">${iconHtml(null, 'fa-bookmark')}
          ${s ? `<input type="text" class="mm-fxname" data-field="savedName" data-key="${esc(s.key)}" value="${esc(s.name)}" aria-label="${esc(t('Tab.SavedName'))}">
          <span class="mm-note">${t('Tab.SavedNote', { n: s.entries.length })}</span>` : `<span class="mm-fxlabel">${esc(e.saved)}</span><span class="mm-note">${t('Tab.Missing')}</span>`}
          <button type="button" class="mm-x" data-action="removeEffect" data-i="${i}" aria-label="${esc(t('Tab.Remove'))}"><i class="fa-solid fa-xmark"></i></button></li>`;
      }
      const { label, icon } = info(e);
      const seg = e.kind === 'particle' && e.strength
        ? `<span class="mm-seg">${STRENGTHS.map(s => `<button type="button" class="${e.strength === s ? 'on' : ''}" data-action="strength" data-i="${i}" data-v="${s}">${t(`Tab.Strength.${s}`)}</button>`).join('')}</span>`
        : `<span class="mm-note">${e.strength ? '' : t('Tab.Custom')}</span>`;
      return `<li class="mm-fx">${iconHtml(icon, e.kind === 'filter' ? 'fa-wand-magic-sparkles' : 'fa-cloud')}<span class="mm-fxlabel">${esc(label)}</span>${seg}
        <button type="button" class="mm-x" data-action="removeEffect" data-i="${i}" aria-label="${esc(t('Tab.Remove'))}"><i class="fa-solid fa-xmark"></i></button></li>`;
    }).join('');

    let copy = '';
    if (this.copying) {
      const what = this.copying.entries.map(e => info(e).label).join(', ');
      copy = `<div class="mm-copy">
        <span>${t('Tab.OnScene', { list: esc(what) || '—' })}</span>
        <div class="mm-row2"><input type="text" data-field="copyName" value="${esc(this.copying.name)}" aria-label="${esc(t('Tab.Name'))}">
          <button type="button" data-action="confirmCopy" ${this.copying.entries.length ? '' : 'disabled'}>${t('Tab.Save')}</button>
          <button type="button" class="mm-icon" data-action="cancelCopy" aria-label="${esc(t('Tab.Cancel'))}"><i class="fa-solid fa-xmark"></i></button></div>
        <span class="mm-note">${t('Tab.SameNameReplaces')}</span></div>`;
    }

    let picker = '';
    if (this.picker) {
      const has = (kind, type) => d.weather.some(e => !e.saved && e.kind === kind && e.type === type);
      const tile = (on, attrs, icon, fa, label) => `<button type="button" class="mm-tile${on ? ' on' : ''}" data-action="toggleEffect" ${attrs} aria-pressed="${on}">${iconHtml(icon, fa)}<span>${esc(label)}</span></button>`;
      const groups = [];
      if (lib.length) groups.push([t('Tab.Group.saved'), lib.map(s => tile(d.weather.some(e => e.saved === s.key), `data-saved="${esc(s.key)}"`, null, 'fa-bookmark', s.name))]);
      for (const g of GROUPS) {
        const items = Object.entries(cat.particles).filter(([, cls]) => (GROUPS.includes(cls.group) ? cls.group : 'other') === g)
          .map(([type, cls]) => tile(has('particle', type), `data-kind="particle" data-type="${esc(type)}"`, cls.icon, 'fa-cloud', cls.label ? game.i18n.localize(cls.label) : type));
        if (items.length) groups.push([t(`Tab.Group.${g}`), items]);
      }
      const filters = Object.entries(cat.filters).map(([type, cls]) => tile(has('filter', type), `data-kind="filter" data-type="${esc(type)}"`, cls.icon, 'fa-wand-magic-sparkles', cls.label ? game.i18n.localize(cls.label) : type));
      if (filters.length) groups.push([t('Tab.Group.filters'), filters]);
      picker = `<div class="mm-picker">${groups.map(([name, items]) => `<div class="mm-group"><h4>${esc(name)}</h4><div class="mm-tiles">${items.join('')}</div></div>`).join('')}</div>`;
    }

    return `
      <div class="mm-sec">
        <div class="mm-sechead"><h3>${t('Tab.Effects')}</h3>
          <button type="button" class="mm-small" data-action="copyScene"><i class="fa-solid fa-arrow-down"></i> ${t('Tab.CopyScene')}</button></div>
        ${copy}
        ${rows ? `<ul class="mm-fxlist">${rows}</ul>` : ''}
        <button type="button" class="mm-small mm-add" data-action="togglePicker">${this.picker ? t('Tab.Done') : `+ ${t('Tab.Effect')}`}</button>
        ${picker}
      </div>`;
  }

  #roomHtml(d) {
    const r = d.room;
    const fx = ['none', ...ROOM_EFFECTS].map(e => `<button type="button" class="${(r?.effect ?? 'none') === e ? 'on' : ''}" data-action="roomEffect" data-v="${e}">${t(`Tab.Room.${e}`)}</button>`).join('');
    const on = r && r.effect !== 'off';
    const url = webhookUrl();
    return `
      <div class="mm-sec">
        <div class="mm-sechead"><h3>${t('Tab.RoomLight')}</h3>
          <button type="button" class="mm-small" data-action="testLight" ${r && url ? '' : 'disabled'}>${t('Tab.Test')}</button></div>
        <div class="mm-seg mm-wide">${fx}</div>
        ${on ? `<div class="mm-line mm-light"><input type="color" data-field="color" value="${esc(r.color)}" aria-label="${esc(t('Tab.Color'))}">
          <i class="fa-solid fa-sun"></i><input type="range" min="5" max="100" step="5" data-field="brightness" value="${r.brightness}" aria-label="${esc(t('Tab.Brightness'))}">
          <span class="mm-num">${r.brightness}%</span></div>` : ''}
        ${url ? '' : `<p class="mm-note">${t('Tab.NoWebhook')}</p>`}
        ${d.light ? `<p class="mm-note">${t('Tab.LegacyLight')} <button type="button" class="mm-small" data-action="dropLegacy">${t('Tab.Remove')}</button></p>` : ''}
      </div>`;
  }

  #darkHtml(d) {
    const own = d.darkness === null;
    const pct = Math.round((d.darkness ?? 0) * 100);
    return `
      <div class="mm-sec">
        <div class="mm-sechead"><h3>${t('Tab.Darkness')}</h3>
          <label class="mm-check"><input type="checkbox" data-field="ownDark" ${own ? 'checked' : ''}> ${t('Tab.ScenesOwn')}</label></div>
        ${own ? '' : `<div class="mm-line mm-dark"><input type="range" min="0" max="100" step="5" data-field="darkness" value="${pct}" aria-label="${esc(t('Tab.Darkness'))}"><span class="mm-num">${pct}%</span></div>`}
      </div>`;
  }

  /* ---------- editing ---------- */

  #change(fn, render = true) {
    if (!this.draft) return;
    fn(this.draft);
    this.dirty = true;
    if (render) this.render();
  }

  async #onField(ev, committed) {
    const el = ev.target;
    const field = el?.dataset?.field;
    if (!field) return;
    const i = Number(el.dataset.i);
    const v = el.type === 'checkbox' ? el.checked : el.value;

    if (field === 'search') {
      if (committed) return;
      this.search = String(v);
      return this.#renderKeepingSearch();
    }
    // Live labels while a slider moves; the draft is updated on "change".
    if (!committed) {
      if (el.type === 'range') el.nextElementSibling?.classList.contains('mm-num') && (el.nextElementSibling.textContent = `${v}%`);
      return;
    }
    switch (field) {
      case 'sceneMood': {
        const scene = game.scenes?.active ?? canvas?.scene;
        if (scene) await (v ? scene.setFlag(MODULE_ID, 'mood', v) : scene.unsetFlag(MODULE_ID, 'mood'));
        return this.render();
      }
      case 'name': return this.#change(d => { d.name = v; }, false), this.#markDirty();
      case 'combat': return this.#change(d => { d.combat = v === DEFAULT_SET ? '' : v; }, false), this.#markDirty();
      case 'ambience': return this.#change(d => { d.ambience = v; });
      case 'music': return this.#change(d => { d.music = v; });
      case 'addSound': {
        if (!v) return;
        const [pid, sid] = v.split('.');
        const p = game.playlists.get(pid);
        const s = p?.sounds.get(sid);
        if (!s) return;
        // Sounds from an effects playlist (not environment) start as Random: they are one-shots.
        const mode = p.channel === 'environment' ? 'loop' : 'random';
        return this.#change(d => { d.layers.push({ playlist: p.name, sound: s.name, volume: null, mode, every: [...RANDOM_EVERY], flash: false }); });
      }
      case 'volume': return this.#change(d => { d.layers[i].volume = Number(v) / 100; }, false), this.#markDirty();
      case 'everyLo': case 'everyHi': return this.#change(d => {
        const n = Math.min(3600, Math.max(1, Math.round(Number(v) || 1)));
        d.layers[i].every[field === 'everyLo' ? 0 : 1] = n;
        d.layers[i].every.sort((a, b) => a - b);
      });
      case 'savedName': {
        const key = el.dataset.key;
        const name = String(v).trim();
        if (!name) return this.render();
        await saveLibrary(getLibrary().map(e => (e.key === key ? { ...e, name } : e)));
        return;
      }
      case 'copyName': if (this.copying) this.copying.name = v; return;
      case 'color': return this.#change(d => { if (d.room) d.room.color = v; }, false), this.#markDirty();
      case 'brightness': return this.#change(d => { if (d.room) d.room.brightness = Number(v); }, false), this.#markDirty();
      case 'ownDark': return this.#change(d => { d.darkness = v ? null : 0.3; });
      case 'darkness': return this.#change(d => { d.darkness = Number(v) / 100; }, false), this.#markDirty();
    }
  }

  /** Light the Save button without re-rendering (keeps focus in text fields and sliders). */
  #markDirty() {
    const b = this.element?.querySelector('.mm-save');
    if (!b) return;
    b.disabled = false;
    b.classList.add('dirty');
    b.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> ${t('Tab.Save')}`;
  }

  async #confirmDiscard() {
    if (!this.dirty) return true;
    return foundry.applications.api.DialogV2.confirm({
      window: { title: t('Tab.Unsaved') }, content: `<p>${t('Tab.DiscardChanges', { name: esc(this.draft?.name ?? '') })}</p>`, rejectClose: false
    });
  }

  /* ---------- folders ---------- */

  async #moveMood(id, folder) {
    const list = getMoods();
    const m = list.find(x => x.id === id);
    if (!m || m.folder === folder) return;
    m.folder = folder;
    if (this.draft?.id === id) this.draft.folder = folder;
    await saveMoods(list);
  }

  /** Re-render while typing in the search box, keeping focus and the caret. */
  async #renderKeepingSearch() {
    await this.render();
    const input = this.element?.querySelector('input[data-field="search"]');
    if (input) { input.focus(); const n = input.value.length; input.setSelectionRange(n, n); }
  }

  /** Folder → Edit: name and color, as in Foundry's folder sheet. */
  async #editFolder(id) {
    const f = getFolders().find(x => x.id === id);
    if (!f) return;
    const result = await foundry.applications.api.DialogV2.prompt({
      window: { title: t('Folder.Edit'), icon: 'fa-solid fa-folder' },
      content: `<div class="form-group"><label>${t('Tab.Name')}</label><div class="form-fields"><input type="text" name="name" value="${esc(f.name)}" autofocus></div></div>
        <div class="form-group"><label>${t('Tab.Color')}</label><div class="form-fields"><input type="color" name="color" value="${esc(f.color || '#000000')}"></div></div>`,
      ok: { label: t('Tab.Save'), icon: 'fa-solid fa-check', callback: (_e, b) => ({ name: b.form.elements.name.value.trim(), color: b.form.elements.color.value }) },
      rejectClose: false
    });
    if (!result?.name) return;
    const color = result.color === '#000000' ? '' : result.color;
    await saveFolders(getFolders().map(x => (x.id === id ? { ...x, name: result.name, color } : x)));
  }

  /** Folder → Delete: the folder goes; its moods are kept and move out of it. */
  async #deleteFolder(id) {
    const f = getFolders().find(x => x.id === id);
    if (!f) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: t('Folder.Delete') }, content: `<p>${t('Folder.DeleteConfirm', { name: esc(f.name) })}</p>`, rejectClose: false
    });
    if (!ok) return;
    const moods = getMoods();
    if (moods.some(m => m.folder === id)) await saveMoods(moods.map(m => (m.folder === id ? { ...m, folder: '' } : m)));
    if (this.draft?.folder === id) this.draft.folder = '';
    await saveFolders(getFolders().filter(x => x.id !== id));
  }

  static async #onCollapseAll() {
    await setCollapsed(new Set(getFolders().map(f => f.id)));
    this.render();
  }

  static async #onNewFolder() {
    const name = await foundry.applications.api.DialogV2.prompt({
      window: { title: t('Folder.New'), icon: 'fa-solid fa-folder-plus' },
      content: `<div class="form-group"><label>${t('Tab.Name')}</label><div class="form-fields"><input type="text" name="name" value="${esc(t('Folder.NewName'))}" autofocus></div></div>`,
      ok: { label: t('Folder.Create'), callback: (_e, b) => b.form.elements.name.value.trim() },
      rejectClose: false
    });
    if (!name) return;
    const folders = getFolders();
    await saveFolders([...folders, { id: uniqueKey(slugify(name), folders.map(f => f.id)), name }]);
  }

  static async #onToggleFolder(_ev, el) {
    const closed = getCollapsed();
    const id = el.dataset.folder;
    if (closed.has(id)) closed.delete(id); else closed.add(id);
    await setCollapsed(closed);
    this.render();
  }

  /* ---------- actions ---------- */

  static #noop() {}
  static #onPlay(_ev, el) { mood(el.dataset.id); }
  static #onStop() { mood(null); }

  static async #onSelect(_ev, el) {
    const id = el.dataset.id;
    if (id === this.selId) return;
    if (!(await this.#confirmDiscard())) return;
    Object.assign(this, { selId: id, draft: clone(getMood(id)), dirty: false, picker: false, copying: null });
    this.render();
  }

  static async #onNew(_ev, el) {
    if (!(await this.#confirmDiscard())) return;
    const base = playingNow();
    const name = t('Tab.NewName');
    const folder = el?.dataset?.folder ?? '';
    const draft = normalizeMood({ ...base, id: uniqueKey(slugify(name), getMoods().map(m => m.id)), name, folder });
    Object.assign(this, { selId: draft.id, draft, dirty: true, picker: false, copying: null });
    this.render();
  }

  static #onCopyPlaying() {
    const now = playingNow();
    this.#change(d => { d.ambience = now.ambience; d.music = now.music; d.layers = now.layers; });
  }

  static #onRemoveSound(_ev, el) { this.#change(d => { d.layers.splice(Number(el.dataset.i), 1); }); }
  static #onSoundFlash(_ev, el) {
    this.#change(d => { const l = d.layers[Number(el.dataset.i)]; l.flash = !l.flash; });
  }

  static #onSoundMode(_ev, el) {
    this.#change(d => { const l = d.layers[Number(el.dataset.i)]; l.mode = l.mode === 'random' ? 'loop' : 'random'; });
  }

  static #onTogglePicker() { this.picker = !this.picker; this.render(); }

  static #onToggleEffect(_ev, el) {
    const { saved, kind, type } = el.dataset;
    this.#change(d => {
      const match = (e) => (saved ? e.saved === saved : !e.saved && e.kind === kind && e.type === type);
      if (d.weather.some(match)) d.weather = d.weather.filter(e => !match(e));
      else d.weather.push(saved ? { saved } : { kind, type, strength: 'medium' });
    });
  }

  static #onRemoveEffect(_ev, el) { this.#change(d => { d.weather.splice(Number(el.dataset.i), 1); }); }
  static #onStrength(_ev, el) { this.#change(d => { d.weather[Number(el.dataset.i)].strength = el.dataset.v; }); }

  static #onCopyScene() {
    const scene = game.scenes?.active ?? canvas?.scene;
    const entries = readSceneEffects(scene);
    const cat = fxCatalog();
    const label = (e) => { const c = (e.kind === 'filter' ? cat.filters : cat.particles)[e.type]; return c?.label ? game.i18n.localize(c.label) : e.type; };
    this.copying = { name: entries.map(label).join(' + ') || '', entries };
    this.render();
  }

  static async #onConfirmCopy() {
    const c = this.copying;
    const name = (c?.name ?? '').trim() || c?.entries.map(e => e.type).join(' + ');
    if (!c?.entries.length || !name) return;
    const key = await putSaved(name, c.entries);
    this.copying = null;
    this.#change(d => { if (!d.weather.some(e => e.saved === key)) d.weather.push({ saved: key }); });
  }

  static #onCancelCopy() { this.copying = null; this.render(); }

  static #onRoomEffect(_ev, el) {
    const v = el.dataset.v;
    this.#change(d => {
      if (v === 'none') d.room = null;
      else d.room = { effect: v, color: d.room?.color ?? '#ffd9a8', brightness: d.room?.brightness ?? 60 };
    });
  }

  static #onDropLegacy() { this.#change(d => { d.light = ''; }); }

  static #onTestLight() {
    const p = roomPayload(this.draft);
    if (p && sendRoom(p)) ui.notifications.info(t('Tab.LightSent'));
  }

  static #onPickImg() {
    const FP = foundry.applications.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
    new FP({ type: 'image', current: this.draft?.img ?? '', callback: (path) => this.#change(d => { d.img = path; }) }).render(true);
  }

  static async #onSave() {
    const d = normalizeMood(this.draft);
    if (!d) return ui.notifications.warn(t('Tab.NeedName'));
    const list = getMoods();
    const i = list.findIndex(m => m.id === this.selId);
    if (i >= 0) list[i] = d; else list.push(d);
    this.dirty = false;
    this.selId = d.id;
    this.draft = clone(d);
    await saveMoods(list);
    this.render();
  }

  static #onTry() {
    const d = normalizeMood(this.draft);
    if (d) mood(d.id, { draft: d });
  }

  static async #onCopyMood() {
    if (!(await this.#confirmDiscard())) return;
    const src = getMood(this.selId) ?? this.draft;
    const name = t('Tab.CopyName', { name: src.name });
    const draft = normalizeMood({ ...clone(src), id: uniqueKey(`${src.id}-copy`, getMoods().map(m => m.id)), name });
    Object.assign(this, { selId: draft.id, draft, dirty: true, picker: false, copying: null });
    this.render();
  }

  static async #onDelete() {
    const d = this.draft;
    if (!d) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: t('Tab.Delete') }, content: `<p>${t('Tab.DeleteConfirm', { name: esc(d.name) })}</p>`, rejectClose: false
    });
    if (!ok) return;
    Object.assign(this, { selId: null, draft: null, dirty: false, picker: false, copying: null });
    await saveMoods(getMoods().filter(m => m.id !== d.id));
    this.render();
  }
}

/* ---------- helpers ---------- */

/** Context-menu icon: v14 wants the classes, v13 an <i> element. */
function icon(cls) {
  return (game.release?.generation ?? 14) >= 14 ? cls : `<i class="${cls}"></i>`;
}

function soundVolume(l) {
  const p = game.playlists.getName(l.playlist);
  return p ? [...p.sounds].find(s => s.name === l.sound)?.volume ?? null : null;
}

/** What plays now, as mood fields: ambience, music and the single sounds with their volume. */
export function playingNow() {
  const playing = game.playlists.filter(isPlaying);
  const env = playing.filter(p => p.channel === 'environment');
  const all = (p) => [...p.sounds];
  const whole = env.find(p => p.mode !== -1 && all(p).length > 0 && all(p).every(s => s.playing)) ?? env.find(p => p.playing && p.mode !== -1);
  const music = playing.find(p => p.channel === 'music');
  const layers = [];
  for (const p of env) {
    if (p === whole) continue;
    for (const s of all(p)) if (s.playing) layers.push({ playlist: p.name, sound: s.name, volume: s.volume, mode: 'loop', every: [...RANDOM_EVERY] });
  }
  return { ambience: whole?.name ?? '', music: music?.name ?? '', layers };
}

function combatOptions(value) {
  const sets = getCombatSets();
  const cur = value || DEFAULT_SET;
  const opts = sets.map(s => `<option value="${esc(s.id)}"${s.id === cur ? ' selected' : ''}>${esc(s.name)}</option>`);
  if (!sets.some(s => s.id === cur)) opts.push(`<option value="${esc(cur)}" selected>${esc(cur)} (?)</option>`);
  return opts.join('');
}

function summary(m, sets = getCombatSets()) {
  const bits = [sets.find(s => s.id === (m.combat || DEFAULT_SET))?.name ?? `${m.combat} (?)`];
  if (m.music) bits.push(t('Tab.Sum.music'));
  if (m.layers.length) bits.push(t(m.layers.length === 1 ? 'Tab.Sum.sound' : 'Tab.Sum.sounds', { n: m.layers.length }));
  if (m.weather.length && hasWeather()) bits.push(t(m.weather.length === 1 ? 'Tab.Sum.effect' : 'Tab.Sum.effects', { n: m.weather.length }));
  if (m.room) bits.push(t(`Tab.Room.${m.room.effect}`).toLowerCase());
  if (m.darkness !== null) bits.push(t('Tab.Sum.dark', { n: Math.round(m.darkness * 100) }));
  return bits.join(' · ');
}

function injectCss() {
  if (document.getElementById(`${MODULE_ID}-css`)) return;
  const style = document.createElement('style');
  style.id = `${MODULE_ID}-css`;
  style.textContent = CSS;
  document.head.appendChild(style);
}

/** Add the tab to the sidebar, before Settings (call in init). */
export function registerTab() {
  CONFIG.ui[MODULE_ID] = MoodsTab;
  const Sidebar = CONFIG.ui.sidebar;
  if (!Sidebar?.TABS) return;
  const entry = { icon: 'fa-solid fa-masks-theater', tooltip: 'MOODS.Tab.Title', gmOnly: true };
  const settings = Sidebar.TABS.settings;
  if (settings) {
    delete Sidebar.TABS.settings;
    Sidebar.TABS[MODULE_ID] = entry;
    Sidebar.TABS.settings = settings;
  } else Sidebar.TABS[MODULE_ID] = entry;
}
