// Injected from the versioned bundle, so a CDN can't serve a stale stylesheet.
// Uses Foundry's own theme variables, so it follows the light and dark themes.
export const CSS = `
/* No display rule on the tab itself: Foundry hides inactive tabs, and that must win. */
.mm-tab { overflow-y: auto; }
.mm-tab .mm-body { display: flex; flex-direction: column; gap: 10px; padding: 8px; }
.mm-tab button { white-space: nowrap; }
.mm-tab .mm-empty { opacity: 0.8; margin: 4px 0; }
.mm-tab .mm-top { display: flex; align-items: flex-end; gap: 6px; }
.mm-tab .mm-scene { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; font-size: var(--font-size-12, 12px); }
.mm-tab .mm-top > button { flex: 0 0 auto; }
.mm-tab .mm-combat { display: flex; align-items: center; gap: 4px; font-size: var(--font-size-12, 12px); }
.mm-tab .mm-combat > span { flex: 1; }
.mm-tab .mm-combat .mm-small { padding: 0 7px; }
.mm-tab .mm-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
.mm-tab .mm-row { display: flex; align-items: center; gap: 4px; border-radius: 4px; border: 1px solid transparent; }
.mm-tab .mm-row.selected { border-color: var(--color-border-highlight, #ff6400); background: rgba(255, 255, 255, 0.04); }
.mm-tab .mm-pick { all: unset; cursor: pointer; flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; padding: 3px 4px; }
.mm-tab .mm-pick:focus-visible { outline: 2px solid var(--color-border-highlight, #ff6400); }
.mm-tab .mm-pick img, .mm-tab .mm-noimg { width: 34px; height: 34px; flex: 0 0 34px; border: 0; object-fit: contain; }
.mm-tab .mm-noimg { display: flex; align-items: center; justify-content: center; font-size: 18px; opacity: 0.5; }
.mm-tab .mm-text { min-width: 0; display: flex; flex-direction: column; }
.mm-tab .mm-text strong { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mm-tab .mm-text em { font-style: normal; font-weight: normal; color: var(--color-warm-2, #ff9a3c); font-size: var(--font-size-12, 12px); }
.mm-tab .mm-text > span { opacity: 0.75; font-size: var(--font-size-12, 12px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mm-tab .mm-icon { flex: 0 0 32px; width: 32px; padding: 0; justify-content: center; }
.mm-tab .mm-bar { display: flex; gap: 4px; }
.mm-tab .mm-bar > button:first-child { flex: 1; min-width: 0; }
.mm-tab .mm-editor { display: flex; flex-direction: column; gap: 12px; border-top: 1px solid var(--color-border, #444); padding-top: 10px; }
.mm-tab .mm-head { display: flex; align-items: flex-end; gap: 6px; }
.mm-tab .mm-grow { flex: 1; }
.mm-tab .mm-head .mm-line { grid-template-columns: 44px minmax(0, 1fr); }
.mm-tab .mm-head { align-items: center; }
.mm-tab .mm-img { flex: 0 0 48px; width: 48px; height: 48px; padding: 0; justify-content: center; border-style: dashed; }
.mm-tab .mm-img img { width: 44px; height: 44px; border: 0; object-fit: contain; }
.mm-tab .mm-sec { display: flex; flex-direction: column; gap: 6px; }
.mm-tab .mm-sechead { display: flex; align-items: center; gap: 6px; }
.mm-tab .mm-sechead h3 { flex: 1; margin: 0; border: 0; font-size: var(--font-size-14, 14px); font-weight: 600; }
.mm-tab .mm-small { flex: 0 0 auto; width: auto; height: 26px; line-height: 24px; padding: 0 8px; font-size: var(--font-size-12, 12px); }
.mm-tab .mm-add { align-self: flex-start; }
.mm-tab .mm-line { display: grid; grid-template-columns: 70px minmax(0, 1fr); align-items: center; gap: 6px; font-size: var(--font-size-13, 13px); }
.mm-tab .mm-top-align { align-items: start; }
.mm-tab .mm-top-align > span { padding-top: 6px; }
.mm-tab .mm-col { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.mm-tab .mm-sounds, .mm-tab .mm-fxlist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px; }
.mm-tab .mm-fx { display: flex; align-items: center; gap: 5px; min-height: 30px; padding: 0 2px 0 6px; border-radius: 4px; background: rgba(255, 255, 255, 0.04); }
.mm-tab .mm-sound { display: flex; flex-direction: column; gap: 2px; padding: 3px 2px 4px 6px; border-radius: 4px; background: rgba(255, 255, 255, 0.04); }
.mm-tab .mm-srow { display: flex; align-items: center; gap: 5px; min-width: 0; }
.mm-tab .mm-sublabel { font-size: var(--font-size-13, 13px); }
.mm-tab .mm-sname, .mm-tab .mm-fxlabel { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mm-tab .mm-sound input[type=range] { flex: 1; min-width: 50px; }
.mm-tab .mm-num { flex: 0 0 34px; text-align: right; font-size: var(--font-size-12, 12px); }
.mm-tab .mm-x { all: unset; cursor: pointer; flex: 0 0 22px; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; opacity: 0.7; }
.mm-tab .mm-x:hover, .mm-tab .mm-x:focus-visible { opacity: 1; }
.mm-tab .mm-chip { flex: 0 0 auto; width: auto; height: 22px; line-height: 20px; padding: 0 6px; font-size: var(--font-size-11, 11px); }
.mm-tab .mm-chip.on, .mm-tab .mm-seg button.on, .mm-tab .mm-tile.on { border-color: var(--color-border-highlight, #ff6400); background: rgba(255, 100, 0, 0.14); }
.mm-tab .mm-every { flex: 0 0 auto; display: flex; align-items: center; gap: 2px; font-size: var(--font-size-12, 12px); }
.mm-tab .mm-every input { width: 38px; height: 22px; padding: 0 2px; text-align: center; }
.mm-tab .mm-seg { display: flex; gap: 2px; }
.mm-tab .mm-seg button { flex: 1; width: auto; height: 24px; line-height: 22px; padding: 0 6px; font-size: var(--font-size-12, 12px); }
.mm-tab .mm-wide { flex-wrap: wrap; }
.mm-tab .mm-fxicon { width: 22px; height: 22px; flex: 0 0 22px; border: 0; object-fit: contain; display: flex; align-items: center; justify-content: center; }
.mm-tab .mm-fxname { flex: 1; min-width: 0; height: 24px; }
.mm-tab .mm-note { opacity: 0.75; font-size: var(--font-size-12, 12px); margin: 0; white-space: nowrap; }
.mm-tab p.mm-note { white-space: normal; }
.mm-tab .mm-copy { display: flex; flex-direction: column; gap: 4px; padding: 6px; border: 1px solid var(--color-border-highlight, #ff6400); border-radius: 4px; font-size: var(--font-size-12, 12px); }
.mm-tab .mm-row2 { display: flex; gap: 4px; }
.mm-tab .mm-row2 input { flex: 1; min-width: 0; }
.mm-tab .mm-row2 button { flex: 0 0 auto; width: auto; }
.mm-tab .mm-picker { display: flex; flex-direction: column; gap: 8px; padding: 6px; border: 1px solid var(--color-border, #444); border-radius: 4px; }
.mm-tab .mm-group h4 { margin: 0 0 4px; border: 0; font-size: var(--font-size-13, 13px); font-weight: 600; }
.mm-tab .mm-tiles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; }
.mm-tab .mm-tile { height: 56px; padding: 2px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; font-size: var(--font-size-11, 11px); line-height: 1.1; white-space: normal; text-align: center; }
.mm-tab .mm-tile .mm-fxicon { width: 26px; height: 26px; flex: 0 0 26px; }
.mm-tab .mm-light { grid-template-columns: auto auto minmax(0, 1fr) auto; }
.mm-tab .mm-dark { grid-template-columns: minmax(0, 1fr) auto; }
.mm-tab .mm-light input[type=color] { width: 36px; height: 26px; padding: 0; border: 0; }
.mm-tab .mm-check { display: flex; align-items: center; gap: 4px; font-size: var(--font-size-12, 12px); }
.mm-tab .mm-foot { display: flex; gap: 4px; border-top: 1px solid var(--color-border, #444); padding-top: 8px; }
.mm-tab .mm-foot .mm-save { flex: 1; }
.mm-tab .mm-save.dirty { border-color: var(--color-border-highlight, #ff6400); }
.mm-tab .mm-danger:hover { color: #ff8a7a; }
.mm-tab .mm-running { border-color: var(--color-border-highlight, #ff6400); color: var(--color-warm-2, #ff9a3c); }
.mm-tab p.mm-note .mm-small { margin-left: 4px; height: 22px; line-height: 20px; }
.mm-tab .mm-combat .mm-gear { padding: 0 6px; }
.mm-tab .mm-folder { list-style: none; display: flex; flex-direction: column; gap: 2px; }
.mm-tab .mm-folderhead { all: unset; cursor: pointer; display: flex; align-items: center; gap: 6px; padding: 4px 6px; border-radius: 4px; background: rgba(255, 255, 255, 0.06); font-weight: 600; }
.mm-tab .mm-folderhead span { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mm-tab .mm-folderhead small { opacity: 0.6; font-weight: normal; }
.mm-tab .mm-folderhead:focus-visible { outline: 2px solid var(--color-border-highlight, #ff6400); }
.mm-tab .mm-inner { padding-left: 10px; border-left: 1px solid var(--color-border, #444); margin-left: 8px; min-height: 8px; }
.mm-tab .mm-dropnote { list-style: none; opacity: 0.6; font-size: var(--font-size-12, 12px); padding: 4px; }
.mm-tab .mm-over { outline: 1px dashed var(--color-border-highlight, #ff6400); outline-offset: -1px; }
.mm-tab .mm-row[draggable=true] { cursor: grab; }
.mm-dlgline { display: flex; align-items: center; gap: 8px; }
.mm-dlgline input { flex: 1; }
.mm-sets .mm-sets-body { display: flex; flex-direction: column; gap: 8px; padding: 8px; }
.mm-sets table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.mm-sets th { text-align: left; font-size: var(--font-size-12, 12px); font-weight: 600; padding: 2px; }
.mm-sets th:first-child { width: 22%; }
.mm-sets th:last-child { width: 28px; }
.mm-sets td { padding: 2px; }
.mm-sets td select, .mm-sets td input { width: 100%; }
.mm-sets .mm-x { all: unset; cursor: pointer; display: flex; align-items: center; justify-content: center; width: 22px; height: 22px; opacity: 0.7; }
.mm-sets .mm-note { opacity: 0.75; font-size: var(--font-size-12, 12px); margin: 0; }
.mm-sets .mm-sets-foot { display: flex; gap: 6px; justify-content: space-between; }
.mm-sets .mm-sets-foot button { flex: 0 0 auto; width: auto; }
`;
