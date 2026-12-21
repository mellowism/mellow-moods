# Changelog

All notable changes to Mellow Moods are documented here.

## [0.7.0] — 2026-12-21

Ready to share: clearer setup for newcomers and a warning for the most common room-light problem.

### Added
- **Warning when the browser blocks the room light.** If Foundry is open over https and the webhook is http, the browser silently refuses to send it. The module now says so under the webhook setting and in the mood editor, and **Test** says the test was probably blocked instead of "sent".
- **Sample moods file** (`examples/sample-moods.json`): four moods with generic playlist names to import and try.
- README: a full **Room lights with Home Assistant** guide (one-click blueprint import, three ways to fix https/http, the effect names), a **Troubleshooting** section, and notes on where random sounds run.
- Foundry Table Mode is listed as a recommended module.

### Changed
- **Needs Foundry v14** (verified on 14.371). v13 is no longer supported.
- FXMaster must be **8.0 or newer** for effects.
- The empty Moods tab now explains how to start: play some ambience or music, then press **Create Mood**.
- With no webhook set, the Room light part of the editor only shows where to set one.
- The Default combat set's name can be translated.
- Install and updates now use the manifest from the latest GitHub release, and each version downloads its own zip.
- Blueprint: explains that the request comes from the GM's browser, and asks for a random webhook ID if you allow calls from outside your network.

### Fixed
- Pressing Tension, Fight or Boss with no playlist set for it no longer stops the music that was playing. It only warns.

## [0.6.5] — 2026-12-17

### Fixed
- Right-clicking a folder no longer logs Foundry v14 deprecation warnings (`ContextMenuEntry#name`). The menu passes only the keys the running Foundry version expects.

## [0.6.4] — 2026-12-17

### Changed
- **Scene mood** is set in one place only: Scene Config, now in its own **Mood** group under Audio with a hint (a mood is more than sound). The field is gone from the Moods tab.

## [0.6.3] — 2026-12-17

### Added
- **Now playing** line at the top of the Moods tab: the mood that plays and the combat state, with one **Stop** that ends both (combat music too) and puts the room light back. Click the name to edit that mood. `api.stop()`, `api.combatState()`.
- The combat button for the current state is highlighted.

### Changed
- "This scene" is now **Scene mood**, under the combat buttons, with a hint: it is the mood that starts when the scene is activated, not what plays now.

### Fixed
- After Tension, Fight or Boss without a mood, Stop was greyed out and there was no way to stop the combat music from the tab.

## [0.6.2] — 2026-12-17

### Fixed
- Folder headers in the Moods tab had the wrong height, a centred name and the create button's "+" far from its icon: the tab now sets the same sidebar sizes as Foundry's own tabs.

## [0.6.1] — 2026-12-17

### Changed
- **The Moods tab looks and works like Foundry's own directories** (Scenes, Journal): *Create Mood* and *Create Folder* on top, a search box, *Collapse all folders*, Foundry's folder headers with a create button for a mood in that folder, and Foundry's right-click menu on folders (Edit: name and color; Delete).
- Moods and folders are sorted by name.
- **Combat music** window: wider, so playlist names fit; the full name shows on hover.

## [0.6.0] — 2026-12-17

### Added
- **Folders** in the Moods tab: the folder button makes one; drag moods in; click to open or close (remembered per user); right-click to rename or delete (the moods are kept). Folders only organise the list.
- **Combat sets** (gear next to the combat buttons): name the playlist for Tension, Fight, Boss and After yourself, any playlist whatever its name. Each mood picks its set; an empty slot uses the Default set. `api.combatSets()`.
- Export and Import carry folders and combat sets.

### Changed
- The mood's **Tag** field is now **Combat**, a list of your combat sets. Combat music no longer depends on playlist names.
- Upgrading: the first time, one set per area is made from playlists named `<area> - Tension/Combat/Boss/Explore`, and each mood's old tag becomes its set, so nothing changes at the table. A new set named like an area fills its empty slots from such playlists.

## [0.5.0] — 2026-12-16

### Added
- **Combat music** by area: Tension, Fight, Boss and End in the Moods tab, `api.combat(state)` and four "Combat:" macros. Playlists are found by name (`<tag> - Combat`, else `Default - Combat` …); the room light follows (candle, fire), and End puts it back.
- Hook `mellow-moods.combat` `(state, area, playlist)`.

### Changed
- **Smoother switching:** the new mood's sound starts before the old one stops, so playlists with a Fade overlap instead of going quiet in between.
- README rewritten for a first-time user; new module description.

## [0.4.1] — 2026-12-16

### Fixed
- **Stop** always tells the room light to go back to normal — also after a mood without room light — so lightning flashes in Home Assistant stop too.

### Changed
- Blueprint: Stop sets a **normal light** (2700 K, 80 % by default; *After Stop* in the automation), or the lights as they were before the first mood if you choose that. Before, a session that started with the lights off ended with them off. Re-import the blueprint to get it.

## [0.4.0] — 2026-12-16

### Added
- **Lightning and thunder.** A Random sound can **flash** (⚡): the room light flashes first and the sound follows 1–3 s later. With a thunder sound every 45–75 s you get a storm.
- **Random picks a variant** each time: sounds in the same playlist named alike apart from a number ("Thunder 1" … "Thunder 7").
- **`api.flash(thunder)`**: one flash in the room, then back to the mood's light; with `{ playlist, sound }` a variant of that sound follows.
- Sounds can come from any playlist that isn't music (e.g. an effects list). Sounds from a non-environment list start as Random.
- Blueprint: a `flash` call flashes once and goes back to how the lights were. Re-import the blueprint to get it.

### Changed
- Switching moods also stops the previous mood's loop sounds on other channels.
- A mood with a flashing sound times the room flashes itself, so Home Assistant doesn't flash on its own as well.

## [0.3.2] — 2026-12-16

### Changed
- ▶ turns into ■ Stop for the mood that is playing, in the list and in the editor.
- Sounds show their full name on a line of its own, with Loop/Random, volume and remove under it.
- Name and Tag sit on their own lines, so neither is cut short.
- The Macros icon's tooltip says what it does: "Create macros from moods".

### Added
- **Test** button next to the room-light webhook in Configure Settings: a short orange pulse, then the lights go back.
- A mood that still calls its own webhook from an older version can drop it (Remove, in Room light).

## [0.3.1] — 2026-12-16

### Fixed
- The Moods tab showed under every other sidebar tab: its layout rule overrode Foundry's rule that hides inactive tabs.
- The button row under the list no longer runs out of the sidebar ("New", with the full text as tooltip).

## [0.3.0] — 2026-12-16

### Added
- **Moods tab** in the sidebar (GM only), replacing the Moods… window: the list, **This scene**, and an editor for the selected mood with Save, try (▶), Copy and Delete. **New from what's playing** starts a mood from the current sound.
- **Sounds** (was "layers"): volume per sound, and **Random** mode, which plays a sound once every few seconds instead of looping. **Copy what's playing**.
- **Effects** (was "weather"): every FXMaster particle and filter, grouped as in FXMaster, at Light / Medium / Heavy. **Copy from scene** saves what FXMaster shows under a name; saved effects can be used in any mood and travel with Export.
- **Room light**: effect (Off, Steady, Candle, Fire, Pulse), color and brightness, sent to one webhook (module setting). A Home Assistant blueprint is in `blueprints/`. `api.light()` lets combat macros use the same lights.

### Changed
- Moods files from 0.2: a weather entry with only a density becomes a strength; a mood's own `light` URL still works.

## [0.2.0] — 2026-12-16

### Added
- **Mood per scene.** Scene Config → Ambience gets a **Mood** field. Activating the scene starts its mood; a scene without a mood ends the active one, so its sound, weather and darkness don't linger. The scene's own playlist is never stopped.
- Works with Foundry Table Mode (0.27.4+): the mood waits until Table Mode has stopped the old audio.
- `api.sceneMood(scene)` — id of the mood set on a scene.

### Fixed
- The same mood on another scene now starts its weather there too.

## [0.1.1] — 2026-12-16

### Changed
New name before anyone installed it: **Mellow Moods**, id `mellow-moods`, repo `github.com/mellowism/mellow-moods`. API: `game.modules.get("mellow-moods").api`, hook `mellow-moods.applied`.

## [0.1.0] — 2026-12-16

First release.

- **`api.mood(id)`** switches the mood: ambience (one at a time), sound layers, optional own music, light webhook, FXMaster weather and scene darkness. `api.mood(null)` = no mood. Same mood again restarts nothing; quick presses are queued.
- **Moods… window** (Settings): list with ▶ per mood, Stop, Import / Export (JSON), Macros (one per mood, existing ones kept).
- Works without FXMaster (weather is skipped) and in any game system.
