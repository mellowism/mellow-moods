# Mellow Moods

One click sets the mood of the room: **ambience, music, sound layers, room lights, weather and scene darkness** together.

Made for in-person tables with a TV, a hotbar or a Stream Deck, but nothing here needs a TV. Works in any game system. Foundry v13–v14.

## What a mood does

Press a mood (macro, hotbar, Stream Deck, or ▶ in the Moods window) and it:

- **Ambience** — starts its environment playlist and stops the previous one (one ambience at a time).
- **Layers** — plays single sounds on top (rain, wind, fire …) from any environment playlist.
- **Music** (optional) — plays its own music. A mood's music always stops when the mood changes; other music (e.g. combat) keeps playing if the new mood has none.
- **Light** (optional) — sends a POST to a webhook URL, e.g. a Home Assistant webhook automation. No tokens are stored in Foundry.
- **Weather** (optional, needs [FXMaster](https://foundryvtt.com/packages/fxmaster)) — starts FXMaster effects on the active scene, and removes them when the mood changes. Weather you placed by hand stays.
- **Darkness** (optional) — glides the active scene's darkness to a level; a mood without darkness glides back to the scene's own.

Pressing the same mood again restarts nothing.

## A mood per scene

**Scene Config → Ambience → Mood.** When the scene is activated, its mood starts. A scene without a mood ends the active one. The scene's own playlist keeps playing.

With [Foundry Table Mode](https://github.com/mellowism/foundry-table-mode) (0.27.4+) the mood starts after Table Mode has stopped the old audio.

## Install

Add-on Modules → Install Module → paste the manifest URL:

```
https://raw.githubusercontent.com/mellowism/mellow-moods/main/module.json
```

## Use

**Settings → Mellow Moods → Moods…** lists your moods: ▶ plays one, **Stop** = no mood, **Import / Export** a moods file, **Macros** makes one macro per mood (moods that already have a macro calling them are skipped).

From a macro:

```js
game.modules.get("mellow-moods").api.mood("cave");   // switch
game.modules.get("mellow-moods").api.mood(null);     // no mood
```

Only a GM can change the mood.

## A moods file

Moods are edited as a JSON file for now (an editor inside Foundry is planned). Import it from the Moods window; a mood with the same `id` replaces the old one.

```json
{
  "moods": [
    {
      "id": "cave",
      "name": "Cave",
      "img": "icons/environment/wilderness/cave-entrance.webp",
      "tag": "Underground",
      "ambience": "Underground - Cave",
      "music": "",
      "layers": [{ "playlist": "Loops", "sound": "Water Drips" }],
      "light": "http://homeassistant.local:8123/api/webhook/mood_cave",
      "weather": [{ "kind": "particle", "type": "fog", "options": { "density": 0.3 } }],
      "darkness": 0.3
    }
  ]
}
```

| Field | |
|---|---|
| `id` | Stable key, used by macros. Made from the name if left out |
| `name`, `img` | Shown in the list and notifications |
| `tag` | Free text for your own macros (`api.current().tag`), e.g. an area name |
| `ambience`, `music` | Playlist **names** |
| `layers` | Playlist name + sound name |
| `light` | Webhook URL, called with POST |
| `weather` | FXMaster effects — the same `{ kind, type, options }` entries FXMaster writes when you turn weather into a macro, so you can copy them from there. Missing options use FXMaster's defaults |
| `darkness` | `0`–`1`, or `null` for the scene's own darkness |

Playlists and sounds are referenced by name, so a moods file works in another world with the same names.

## API

`game.modules.get("mellow-moods").api`

| | |
|---|---|
| `mood(id, { scene, quiet })` | Switch mood (`null` = none). Weather and darkness go to the active scene unless `scene` is given |
| `current()` | The active mood, or `null` |
| `list()` / `get(id)` | All moods / one mood |
| `open()` | Open the Moods window |
| `sceneMood(scene)` | Id of the mood set on a scene (default: the active scene), or `null` |

Hook: `mellow-moods.applied` `(next, prev)` after every switch.

## License

MIT
