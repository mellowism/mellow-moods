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

- **This scene:** the mood that starts when the active scene is activated.
- **Combat music:** Tension, Fight, Boss and End (see below).
- **The list:** ▶ plays a mood, ■ stops the one that plays. Click a mood to edit it underneath. Changes stay unsaved until **Save**; ▶ next to Save tries them first.
- **New** makes a mood from what plays now; **Copy what's playing** does the same inside the mood you edit.
- **Copy from scene** (Effects): set up effects in FXMaster with every option it has (color, speed …), then copy them into the mood under a name. Named effects appear under **Saved** in **+ Effect** for other moods. Copying again with the same name replaces it.
- Under the list: Import, Export and Macros.

## Combat music

Combat music is chosen by **area**: the active mood's **Tag** (e.g. a cave mood tagged `Underground`). Playlists are found by name:

| Button | Plays | Room light |
|---|---|---|
| **Tension** | `<area> - Tension`, else `Default - Tension` | dim candle |
| **Fight** | `<area> - Combat`, else `Default - Combat` | red fire |
| **Boss** | `<area> - Boss`, else `Default - Boss` | bright red fire |
| **End** | `<area> - Explore`, else the mood's own music | back to how it was before the fight |

Only music changes; ambience and sounds play on. **Macros** also makes "Combat: Tension" … "Combat: End".

## A mood per scene

Set it in **This scene**, or Scene Config → Ambience → **Mood**. When the scene is activated, its mood starts. A scene without a mood ends the active one. The scene's own playlist keeps playing.

With Foundry Table Mode (0.27.4+), the mood starts after Table Mode has stopped the old scene's audio.

## Room light (Home Assistant)

Every mood sends its room light to **one** webhook: *Configure Settings → Mellow Moods → Room light webhook*.

1. In Home Assistant: Settings → Automations → Blueprints → **Import**, and paste
   `https://github.com/mellowism/mellow-moods/blob/main/blueprints/mellow-moods-room-light.yaml`
2. Make an automation from it and pick your lights (ceiling, a strip behind the TV …). WLED lights get real Candle and Fire effects; other lights get the color and brightness.
3. Put `http://<your home assistant>:8123/api/webhook/mellow_moods` in the module setting and press **Test**: the lights pulse orange, then go back.

**Stop** sets a normal light (2700 K by default; *After Stop* in the automation). The webhook gets a form post (`mood, name, tag, effect, color, brightness, lightning, transition`, and `flash`, `snapshot`, `restore`), so Node-RED, Homey or anything else that takes a webhook can use it too.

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
| `combat(state, { light, quiet })` | Combat music by area; `light: null` leaves the room light, or pass your own `{ effect, color, brightness }` |
| `current()` / `list()` / `get(id)` | The active mood / all moods / one mood |
| `sceneMood(scene)` | Id of the mood set on a scene (default: the active scene) |
| `flash(thunder)` | One lightning flash in the room; with `{ playlist, sound }` a variant of that sound follows 1–3 s later |
| `light(data)` | Send room-light fields to the webhook yourself |
| `open()` | Show the Moods tab |

Hooks: `mellow-moods.applied` `(next, prev)` after every switch; `mellow-moods.combat` `(state, area, playlist)`.

Only a GM can change the mood.

## A moods file

**Export** writes all moods and saved effects to `moods.json`; **Import** reads one back. A mood or saved effect with the same `id`/`key` replaces the old one. Playlists and sounds are referenced by **name**, so a moods file works in another world with the same names.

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
        { "playlist": "Loops", "sound": "Water Drips 1", "volume": 0.6, "mode": "random", "every": [10, 40], "flash": false }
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
| `tag` | The area for combat music, and free for your own macros (`api.current().tag`) |
| `ambience`, `music` | Playlist names |
| `layers` | The Sounds: playlist + sound name, `volume` 0–1 (`null` = the sound's own), `mode` `loop` or `random`, `every` = shortest and longest gap in seconds, `flash` = lightning first |
| `room` | `effect` (`off`, `steady`, `candle`, `fire`, `pulse`), `color`, `brightness` 1–100; `null` = leave the lights |
| `weather` | The Effects: `{ kind, type, strength }` with `light`/`medium`/`heavy`, `{ kind, type, options }` with FXMaster's own options, or `{ saved: key }` |
| `darkness` | `0`–`1`, or `null` for the scene's own |

## License

MIT
