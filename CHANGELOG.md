# Changelog

All notable changes to Mellow Moods are documented here.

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
