# Mellow Moods

One click sets the mood of the room: **ambience, music, sound layers, room lights, weather and scene darkness** together.

Made for in-person tables with a TV, a hotbar or a Stream Deck, but nothing here needs a TV. Works in any game system. Foundry v13–v14.

## What a mood does

Press a mood (▶ in the Moods tab, a macro, the hotbar or a Stream Deck) and it sets:

- **Sound**
  - **Ambience:** starts its environment playlist and stops the previous one. One ambience plays at a time.
  - **Music** (optional): plays its own music. A mood's music always stops when the mood changes. Other music, e.g. combat, keeps playing if the new mood has none.
  - **Sounds:** single sounds on top, from any playlist that isn't music, each with its own volume. A sound is either **Loop**, or **Random**: once every few seconds you choose, e.g. a drip or a crow. Random picks a variant each time (sounds named alike apart from a number: "Thunder 1" … "Thunder 7"). With **⚡ flash** the room light flashes first and the sound follows 1–3 s later: lightning and thunder.
- **Effects** (optional, needs [FXMaster](https://foundryvtt.com/packages/fxmaster)): particles and filters on the active scene, at Light, Medium or Heavy. Effects you placed by hand stay.
- **Room light** (optional): an effect, a color and a brightness, sent to one webhook such as Home Assistant (see below).
- **Darkness** (optional): the active scene's darkness glides to a level. A mood without darkness glides back to the scene's own.

Pressing the same mood again restarts nothing.

## The Moods tab

The masks icon in the sidebar (GM only) lists your moods. **This scene** sets the mood that starts with the active scene. Click a mood to edit it below the list: changes stay unsaved until **Save**, and ▶ next to Save tries them first.

- **New from what's playing:** a new mood with the ambience, music and sounds that play now.
- **Copy what's playing** (Sound): the same, into the mood you are editing.
- **Copy from scene** (Effects): set up effects in FXMaster with every option it has (color, speed …), then copy them into the mood under a name. Named effects appear under **Saved** in **+ Effect**, so other moods can use them. Copying again with the same name replaces it.
- Import, Export and Macros (one macro per mood) are the icons under the list.

## A mood per scene

**Scene Config → Ambience → Mood**, or **This scene** in the Moods tab. When the scene is activated, its mood starts. A scene without a mood ends the active one. The scene's own playlist keeps playing.

With [Foundry Table Mode](https://github.com/mellowism/foundry-table-mode) (0.27.4+) the mood starts after Table Mode has stopped the old audio.

## Room light

Moods send their room light to **one** webhook: *Configure Settings → Mellow Moods → Room light webhook*. Home Assistant is the easy way:

1. Import the blueprint: [`blueprints/mellow-moods-room-light.yaml`](blueprints/mellow-moods-room-light.yaml) (Settings → Automations → Blueprints → Import, paste the file's URL).
2. Make an automation from it and pick your lights (ceiling, a strip behind the TV …). WLED lights get real Candle and Fire effects; other lights get the color and brightness.
3. Put `http://<your home assistant>:8123/api/webhook/mellow_moods` in the module setting.

**Stop** sets a normal light (2700 K by default) — or, if you choose so in the automation, the lights as they were before the first mood. A mood with FXMaster's Lightning also flashes the room now and then.

The webhook gets a form post (`mood, name, tag, effect, color, brightness, lightning, transition`), so Node-RED, Homey or anything else that takes a webhook can use it too.

## Install

Add-on Modules → Install Module → paste the manifest URL:

```
https://raw.githubusercontent.com/mellowism/mellow-moods/main/module.json
```

## From a macro

```js
game.modules.get("mellow-moods").api.mood("cave");   // switch
game.modules.get("mellow-moods").api.mood(null);     // no mood
```

Only a GM can change the mood.

## A moods file

**Export** writes all moods and saved effects to `moods.json`; **Import** reads one back. A mood or saved effect with the same `id`/`key` replaces the old one.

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
      "layers": [
        { "playlist": "Loops", "sound": "Water Drips", "volume": 0.6, "mode": "random", "every": [10, 40] }
      ],
      "room": { "effect": "steady", "color": "#1e6e82", "brightness": 25 },
      "weather": [{ "kind": "particle", "type": "fog", "strength": "light" }],
      "darkness": 0.3
    }
  ],
  "library": []
}
```

| Field | |
|---|---|
| `id` | Stable key, used by macros. Made from the name if left out |
| `name`, `img` | Shown in the list and notifications |
| `tag` | Free text for your own macros (`api.current().tag`), e.g. an area name |
| `ambience`, `music` | Playlist **names** |
| `layers` | The Sounds: playlist name + sound name, `volume` 0–1 (or `null` = the sound's own), `mode` `loop` or `random`, `every` = shortest and longest gap in seconds |
| `room` | `effect` (`off`, `steady`, `candle`, `fire`, `pulse`), `color`, `brightness` 1–100. `null` = leave the lights |
| `weather` | The Effects: `{ kind, type, strength }` with strength `light`/`medium`/`heavy`; `{ kind, type, options }` with FXMaster's own options; or `{ saved: key }` for a saved effect |
| `darkness` | `0`–`1`, or `null` for the scene's own darkness |

Playlists and sounds are referenced by name, so a moods file works in another world with the same names.

## API

`game.modules.get("mellow-moods").api`

| | |
|---|---|
| `mood(id, { scene, quiet })` | Switch mood (`null` = none). Weather and darkness go to the active scene unless `scene` is given |
| `current()` | The active mood, or `null` |
| `list()` / `get(id)` | All moods / one mood |
| `open()` | Show the Moods tab |
| `sceneMood(scene)` | Id of the mood set on a scene (default: the active scene), or `null` |
| `flash(thunder)` | One lightning flash in the room, then back to the mood's light. With `{ playlist: "SFX - World", sound: "Thunder 1" }` a variant of that sound follows 1–3 s later |
| `light(data)` | Send room-light fields to the webhook, e.g. `{ effect: "fire", color: "#ff1900", brightness: 70, snapshot: "combat" }` before a fight and `{ restore: "combat" }` after it |

Hook: `mellow-moods.applied` `(next, prev)` after every switch.

## License

MIT
