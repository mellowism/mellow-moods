# Mellow Moods

**One click sets the whole room.** A mood switches ambience, music, sound effects, FXMaster weather, scene darkness and even your real room lights. A single **Stop** hands the table back to normal.

Made for in-person tables (a TV, a hotbar or a Stream Deck), but nothing here needs a TV. Any game system. Foundry v13–v14.

## Requirements

| | |
|---|---|
| **Needs** | Nothing beyond Foundry v13 or v14 |
| **Effects** | [FXMaster](https://foundryvtt.com/packages/fxmaster) (optional; without it the Effects part is hidden) |
| **Room light** | A webhook that sets your lights, e.g. Home Assistant with the blueprint in this repository (optional) |
| **Works with** | [Foundry Table Mode](https://github.com/mellowism/foundry-table-mode) (optional) |

## Install

Add-on Modules → Install Module → paste the manifest URL:

```
https://raw.githubusercontent.com/mellowism/mellow-moods/main/module.json
```

## Quick start

1. Turn the module on and open the **masks icon** in the sidebar (GM only).
2. Start some ambience and music in Playlists, then press **New** under the list: you get a mood with what plays now.
3. Name it, add effects, room light and darkness if you like, and **Save**.
4. Press ▶ on a mood to play it, ■ to stop. **Macros** (the `</>` icon) makes one macro per mood for the hotbar or a Stream Deck.

## What a mood does

- **Sound**
  - **Ambience:** its environment playlist starts and the previous one stops. One ambience plays at a time.
  - **Music** (optional): the mood's own music. It always stops when the mood changes. Other music, e.g. combat, keeps playing if the new mood has none.
  - **Sounds:** single sounds on top, from any playlist that isn't music, each with its own volume. A sound either **Loops**, or plays at **Random**: once every few seconds you choose, such as a drip or a crow. Random picks a variant each time (sounds named alike apart from a number: "Thunder 1" … "Thunder 7"). With **⚡** the room light flashes first and the sound follows 1–3 s later: lightning, then thunder.
- **Effects** (FXMaster): particles and filters on the active scene at Light, Medium or Heavy. Effects you placed by hand stay.
- **Room light:** an effect (Steady, Candle, Fire, Pulse or Off), a color and a brightness.
- **Darkness:** the active scene's darkness glides to a level. A mood without darkness glides back to the scene's own.

The new mood's sound starts before the old one stops. Give your ambience and music playlists a **Fade** (Playlist → Edit) and moods glide into each other. Pressing the same mood again restarts nothing.

## The Moods tab

- **Now playing** (top): the mood that plays and the combat state (Tension, Fight, Boss). Click the name to edit it. **Stop** ends both, and the room light goes back to normal.
- **Scene mood:** the mood that starts by itself when the active scene is activated.
- **Combat music:** Tension, Fight, Boss and End (see below). The gear sets up the combat sets.
- **The list:** ▶ plays a mood, ■ stops the one that plays. Click a mood to edit it underneath. Changes stay unsaved until **Save**; ▶ next to Save tries them first.
- **Create Mood** makes a mood from what plays now (the + on a folder makes it inside that folder); **Copy what's playing** does the same inside the mood you edit.
- **Copy from scene** (Effects): set up effects in FXMaster with every option it has (color, speed …), then copy them into the mood under a name. Named effects appear under **Saved** in **+ Effect** for other moods. Copying again with the same name replaces it.
- **Create Mood**, **Create Folder** and the search box work as in Foundry's own sidebar. Drag moods into a folder; click a folder to open or close it; right-click it to edit its name and color or delete it (its moods are kept). Folders only organise the list.
- Under the list: Import, Export and Macros.

## Combat music

A **combat set** names the music for each state. Set them up once with the gear next to the combat buttons (**Combat music**): one row per set, one playlist per state. Any music playlist works, whatever its name. Each mood picks its set in the editor (**Combat**).

| Button | Plays | Room light |
|---|---|---|
| **Tension** | the set's Tension playlist | dim candle |
| **Fight** | the set's Fight playlist | red fire |
| **Boss** | the set's Boss playlist | bright red fire |
| **End** | the set's After playlist, else the mood's own music | back to how it was before the fight |

An empty slot uses the **Default** set's playlist, and a mood without a set uses Default. With no mood playing, the set named like the ambience that plays is used (`Underground - Cave` → set *Underground*), else Default.

**Shortcut:** name your playlists `<area> - Tension`, `- Combat`, `- Boss`, `- Explore` and the sets fill themselves: the first time, one set per area is made from them, and a new set named like an area fills its empty slots.

Only music changes; ambience and sounds play on. **Macros** also makes "Combat: Tension" … "Combat: End".

## A mood per scene

Set it in **Scene mood**, or Scene Config → Ambience → **Mood**. When the scene is activated, its mood starts. A scene without a mood ends the active one. The scene's own playlist keeps playing.

With Foundry Table Mode (0.27.4+), the mood starts after Table Mode has stopped the old scene's audio.

## Room light (Home Assistant)

Every mood sends its room light to **one** webhook: *Configure Settings → Mellow Moods → Room light webhook*.

1. In Home Assistant: Settings → Automations → Blueprints → **Import**, and paste
   `https://github.com/mellowism/mellow-moods/blob/main/blueprints/mellow-moods-room-light.yaml`
2. Make an automation from it and pick your lights (ceiling, a strip behind the TV …). WLED lights get real Candle and Fire effects; other lights get the color and brightness.
3. Put `http://<your home assistant>:8123/api/webhook/mellow_moods` in the module setting and press **Test**: the lights pulse orange, then go back.

**Stop** sets a normal light (2700 K by default; *After Stop* in the automation). The webhook gets a form post (`mood, name, tag, effect, color, brightness, lightning, transition`, and `flash`, `snapshot`, `restore`; `tag` is the combat set's name), so Node-RED, Homey or anything else that takes a webhook can use it too.

## Macros and API

```js
const moods = game.modules.get("mellow-moods").api;
moods.mood("cave");          // switch mood
moods.mood(null);            // Stop
moods.combat("combat");      // "tension" | "combat" | "boss" | "end"
moods.flash({ playlist: "SFX - World", sound: "Thunder 1" });   // lightning, then thunder
```

| | |
|---|---|
| `mood(id, { scene, quiet })` | Switch mood; `null` = Stop. Effects and darkness go to the active scene unless `scene` is given |
| `combat(state, { light, quiet })` | Combat music from the active mood's combat set; `light: null` leaves the room light, or pass your own `{ effect, color, brightness }` |
| `current()` / `list()` / `get(id)` | The active mood / all moods / one mood |
| `combatSets()` | All combat sets |
| `combatState()` | `tension`, `combat` or `boss` while combat music plays, else `""` |
| `stop()` | Stop everything: the mood and the combat music (the tab's Stop) |
| `sceneMood(scene)` | Id of the mood set on a scene (default: the active scene) |
| `flash(thunder)` | One lightning flash in the room; with `{ playlist, sound }` a variant of that sound follows 1–3 s later |
| `light(data)` | Send room-light fields to the webhook yourself |
| `open()` | Show the Moods tab |

Hooks: `mellow-moods.applied` `(next, prev)` after every switch; `mellow-moods.combat` `(state, set name, playlist)`.

Only a GM can change the mood.

## A moods file

**Export** writes all moods, folders, combat sets and saved effects to `moods.json`; **Import** reads one back. A mood or saved effect with the same `id`/`key` replaces the old one. Playlists and sounds are referenced by **name**, so a moods file works in another world with the same names.

```json
{
  "moods": [
    {
      "id": "cave",
      "name": "Cave",
      "img": "icons/environment/wilderness/cave-entrance.webp",
      "folder": "",
      "combat": "underground",
      "ambience": "Underground - Cave",
      "music": "",
      "layers": [
        { "playlist": "Loops", "sound": "Water Drips 1", "volume": 0.6, "mode": "random", "every": [10, 40], "flash": false }
      ],
      "room": { "effect": "steady", "color": "#1e6e82", "brightness": 25 },
      "weather": [{ "kind": "particle", "type": "fog", "strength": "light" }],
      "darkness": 0.3
    }
  ],
  "folders": [{ "id": "dungeons", "name": "Dungeons" }],
  "combatSets": [
    { "id": "underground", "name": "Underground", "tension": "Underground - Tension", "combat": "Underground - Combat", "boss": "", "after": "Underground - Explore" }
  ],
  "library": []
}
```

| Field | |
|---|---|
| `id` | Stable key, used by macros. Made from the name if left out |
| `name`, `img` | Shown in the list and notifications |
| `folder` | Id of its folder, `""` = none |
| `combat` | Id of its combat set, `""` = Default. Files from before 0.6 have `tag` instead; it is read as the set of that name |
| `ambience`, `music` | Playlist names |
| `layers` | The Sounds: playlist + sound name, `volume` 0–1 (`null` = the sound's own), `mode` `loop` or `random`, `every` = shortest and longest gap in seconds, `flash` = lightning first |
| `room` | `effect` (`off`, `steady`, `candle`, `fire`, `pulse`), `color`, `brightness` 1–100; `null` = leave the lights |
| `weather` | The Effects: `{ kind, type, strength }` with `light`/`medium`/`heavy`, `{ kind, type, options }` with FXMaster's own options, or `{ saved: key }` |
| `darkness` | `0`–`1`, or `null` for the scene's own |

## License

MIT
