import { MODULE_ID, t, escapeHtml } from './constants.js';
import { getMoods, getActiveId } from './store.js';
import { mood } from './engine.js';
import { hasWeather } from './weather.js';
import { importMoods, exportMoods } from './io.js';
import { createMacros } from './macros.js';

/**
 * Settings → Foundry Moods → Moods… : the list of moods, ▶ to play one,
 * Stop for no mood, Import / Export / Macros. (Editing comes in a later version;
 * until then moods come from a file.)
 */
export class MoodManager extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: 'foundry-moods-manager',
    classes: ['foundry-moods'],
    window: { title: 'MOODS.Manager.Title', icon: 'fas fa-masks-theater', resizable: true },
    position: { width: 440, height: 'auto' },
    actions: {
      play: MoodManager.#onPlay,
      stop: MoodManager.#onStop,
      importMoods: MoodManager.#onImport,
      exportMoods: MoodManager.#onExport,
      macros: MoodManager.#onMacros
    }
  };

  /** Re-render the window if it is open (called when the moods or the active mood change). */
  static refresh() {
    const app = foundry.applications.instances?.get(MoodManager.DEFAULT_OPTIONS.id);
    if (app?.rendered) app.render();
  }

  async _renderHTML() {
    injectCss();
    const moods = getMoods();
    const active = getActiveId();
    const weather = hasWeather();
    const rows = moods.map(m => {
      const bits = [];
      if (m.tag) bits.push(escapeHtml(m.tag));
      if (m.music) bits.push('<i class="fas fa-music" title="Music"></i>');
      if (m.layers.length) bits.push(`<i class="fas fa-layer-group"></i> ${m.layers.length}`);
      if (m.light) bits.push('<i class="fas fa-lightbulb" title="Light"></i>');
      if (m.weather.length && weather) bits.push('<i class="fas fa-cloud-rain" title="Weather"></i>');
      if (m.darkness !== null) bits.push(`<i class="fas fa-moon"></i> ${Math.round(m.darkness * 100)}%`);
      const img = m.img ? `<img src="${escapeHtml(m.img)}" alt="">` : '<i class="fm-noimg fas fa-masks-theater"></i>';
      return `
        <li class="fm-row${m.id === active ? ' active' : ''}">
          ${img}
          <div class="fm-text"><strong>${escapeHtml(m.name)}</strong><span>${bits.join(' · ')}</span></div>
          <button type="button" data-action="play" data-id="${escapeHtml(m.id)}" data-tooltip="${escapeHtml(t('Manager.Play'))}">
            <i class="fas fa-play"></i></button>
        </li>`;
    }).join('');
    const list = moods.length ? `<ul class="fm-list">${rows}</ul>` : `<p class="fm-empty">${t('Manager.Empty')}</p>`;
    return `
      ${list}
      <footer class="fm-footer">
        <button type="button" data-action="stop" ${active ? '' : 'disabled'}><i class="fas fa-stop"></i> ${t('Manager.Stop')}</button>
        <button type="button" data-action="importMoods"><i class="fas fa-file-import"></i> ${t('Manager.Import')}</button>
        <button type="button" data-action="exportMoods" ${moods.length ? '' : 'disabled'}><i class="fas fa-file-export"></i> ${t('Manager.Export')}</button>
        <button type="button" data-action="macros" ${moods.length ? '' : 'disabled'}><i class="fas fa-code"></i> ${t('Manager.Macros')}</button>
      </footer>`;
  }

  _replaceHTML(html, content) {
    content.innerHTML = html;
  }

  static #onPlay(_event, target) { mood(target.dataset.id); }
  static #onStop() { mood(null); }
  static #onImport() { importMoods(); }
  static #onExport() { exportMoods(); }
  static #onMacros() { createMacros(); }
}

// Injected from the versioned bundle, so a CDN can't serve a stale stylesheet.
const CSS = `
.foundry-moods .fm-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.foundry-moods .fm-row { display: flex; align-items: center; gap: 10px; padding: 4px 6px; border-radius: 4px; border: 1px solid transparent; }
.foundry-moods .fm-row.active { border-color: var(--color-warm-2, #ff6400); background: rgba(255, 100, 0, 0.08); }
.foundry-moods .fm-row img, .foundry-moods .fm-noimg { width: 36px; height: 36px; flex: 0 0 36px; border: 0; object-fit: contain; }
.foundry-moods .fm-noimg { display: flex; align-items: center; justify-content: center; font-size: 20px; opacity: 0.5; }
.foundry-moods .fm-text { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.foundry-moods .fm-text strong { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.foundry-moods .fm-text span { opacity: 0.7; font-size: var(--font-size-12, 12px); }
.foundry-moods .fm-row button { flex: 0 0 32px; width: 32px; }
.foundry-moods .fm-empty { opacity: 0.8; }
.foundry-moods .fm-footer { display: flex; gap: 6px; margin-top: 10px; }
.foundry-moods .fm-footer button { flex: 1; white-space: nowrap; }
`;

function injectCss() {
  if (document.getElementById(`${MODULE_ID}-css`)) return;
  const style = document.createElement('style');
  style.id = `${MODULE_ID}-css`;
  style.textContent = CSS;
  document.head.appendChild(style);
}
