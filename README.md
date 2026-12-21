# Mellow Moods

**One click sets the whole room.** A mood switches ambience, music, sound effects, FXMaster weather, scene darkness and even your real room lights. A single **Stop** hands the table back to normal.

Made for in-person tables (a TV, a hotbar or a Stream Deck), but nothing here needs a TV. Any game system. Foundry v14.

## Requirements

| | |
|---|---|
| **Needs** | Foundry v14 (verified on 14.371) |
| **Effects** | [FXMaster](https://foundryvtt.com/packages/fxmaster) **8.0 or newer** (optional; without it the Effects part is hidden) |
| **Room light** | A webhook that sets your lights, e.g. Home Assistant with the blueprint in this repository (optional) |
| **Works with** | [Foundry Table Mode](https://github.com/mellowism/foundry-table-mode) (optional) |

## Install

Add-on Modules → Install Module → paste the manifest URL:

```
https://github.com/mellowism/mellow-moods/releases/latest/download/module.json
```

## Quick start

1. Turn the module on and open the **masks icon** in the sidebar (GM only).
2. Start some ambience and music in Playlists, then press **Create Mood** at the top of the tab: you get a mood with what plays now.
3. Name it, add effects, room light and darkness if you like, and **Save**.
4. Press ▶ on a mood to play it, ■ to stop. **Macros** (the `</>` icon) makes one macro per mood for the hotbar or a Stream Deck.

Want to see a few moods first? Import the [sample moods file](#sample-moods).

## Screenshots

<!-- Screenshots coming: the Moods tab, the mood editor and the Combat music window. -->

## What a mood does

- **Sound**
  - **Ambience:** its environment playlist starts and the previous one stops. One ambience plays at a time.
  - **Music** (optional): the mood's own music. It always stops when the mood changes. Other music, e.g. combat, keeps playing if the new mood has none.
  - **Sounds:** single sounds on top, from any playlist that isn't music, each with its own volume. A sound either **Loops**, or plays at **Random**: once every few seconds you choose, such as a drip or a crow. Random picks a variant each time (sounds named alike apart from a number: "Thunder 1" … "Thunder 7"). With **⚡** the room light flashes first and the sound follows 1–3 s later: lightning, then thunder. Random sounds run on timers **in the browser of the GM who started the mood** (after a reload, the active GM's): closing that tab stops them until the mood is played again.
- **Effects** (FXMaster): particles and filters on the active scene at Light, Medium or Heavy. Effects you placed by hand stay.
- **Room light:** an effect (Steady, Candle, Fire, Pulse or Off), a color and a brightness.
- **Darkness:** the active scene's darkness glides to a level. A mood without darkness glides back to the scene's own.

The new mood's sound starts before the old one stops. Give your ambience and music playlists a **Fade** (Playlist → Edit) and moods glide into each other. Pressing the same mood again restarts nothing.

## The Moods tab

- **Now playing** (top): the mood that plays and the combat state (Tension, Fight, Boss). Click the name to edit it. **Stop** ends both, and the room light goes back to normal.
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

Set it in Scene Config → Ambience → **Mood** (its own group, under Audio). When the scene is activated, its mood starts. A scene without a mood ends the active one. The scene's own playlist keeps playing.

With Foundry Table Mode (0.27.4+), the mood starts after Table Mode has stopped the old scene's audio.

## Room lights with Home Assistant

Every mood sends its room light to **one** webhook: *Configure Settings → Mellow Moods → Room light webhook*. Without a webhook the Room light part of the editor only shows where to set it.

**The request is sent from the GM's browser**, not from the Foundry server. So the computer the GM plays on must be able to reach Home Assistant (same network, or a URL it can open).

### Set it up

1. Import the blueprint into Home Assistant:

   [![Open your Home Assistant instance and show the blueprint import dialog with a specific blueprint pre-filled.](https://my.home-assistant.io/badges/blueprint_import.svg)](https://my.home-assistant.io/redirect/blueprint_import/?blueprint_url=https%3A%2F%2Fraw.githubusercontent.com%2Fmellowism%2Fmellow-moods%2Fmain%2Fblueprints%2Fmellow-moods-room-light.yaml)

   Or: Settings → Automations & scenes → Blueprints → **Import blueprint**, and paste
   `https://raw.githubusercontent.com/mellowism/mellow-moods/main/blueprints/mellow-moods-room-light.yaml`
2. Make an automation from it and pick your lights (ceiling, a strip behind the TV …). WLED lights get real Candle and Fire effects; other lights get the color and brightness.
3. Put `http://<your home assistant>:8123/api/webhook/mellow_moods` in the module setting and press **Test**: the lights pulse orange for a few seconds, then go back.

### Foundry over https, Home Assistant over http

If you open Foundry with `https://` and the webhook starts with `http://`, the browser **blocks the request without telling anyone** (mixed content). The module warns about this under the webhook setting, in the mood editor and when you press Test. Pick one of these:

1. **Open Foundry over http on your local network** (e.g. `http://192.168.1.20:30000`). The simplest, if your table is at home.
2. **Give Home Assistant a local https address** with a reverse proxy (NGINX Proxy Manager, Caddy, Traefik …) and use that `https://` URL as the webhook.
3. **Use Home Assistant's public or Nabu Casa URL** (`https://xxxx.ui.nabu.casa/api/webhook/...`). The blueprint only accepts local calls (`local_only: true`), so take control of the automation (⋮ → Take control) and set `local_only: false` in its trigger, **and** change the webhook ID to a long random one (e.g. `mellow_moods_8f3k2q9x7w`). Anyone who knows that URL can change your lights.

`localhost` and `127.0.0.1` are not blocked, so a Home Assistant on the GM's own machine works over http.

### What is sent

The webhook gets a form post with `mood, name, tag, effect, color, brightness, lightning, transition`, and sometimes `flash`, `snapshot` or `restore`. `tag` is the combat set's name.

| `effect` | The blueprint does |
|---|---|
| `steady` | the color and brightness (WLED: *Solid*) |
| `candle` | a calm flicker (WLED: *Candle Multi*) |
| `fire` | a stronger flicker (WLED: *Fire Flicker*) |
| `pulse` | slow breathing (WLED: *Breathe*) |
| `off` | lights off |

WLED effect names can be changed in the automation. `flash: 1` is one lightning flash; `lightning: 1` flashes now and then while the mood plays. **Stop** sends `restore: session`: a normal light (2700 K by default; *After Stop* in the automation). Node-RED, Homey or anything else that takes a webhook can use the same fields.

## Macros and API

```js
const moods = game.modules.get("mellow-moods").api;
moods.mood("cave");          // switch mood
moods.mood(null);            // Stop
moods.combat("combat");      // "tension" | "combat" | "boss" | "end"
moods.flash({ playlist: "Weather", sound: "Thunder 1" });   // lightning, then thunder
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

## Sample moods

[`examples/sample-moods.json`](examples/sample-moods.json) has four moods (Tavern, Forest, Cave, Storm) in a *Sample moods* folder, plus an *Underground* combat set. Download it and use **Import** under the list. Their ids start with `sample-`, so they replace none of yours.

They use generic playlist names: `Tavern`, `Tavern Music`, `Forest`, `Underground - Cave`, `Storm` and sounds `Nature` → `Crow 1`, `Water Drips 1`, `Weather` → `Thunder 1`. Rename your playlists to match, or open a mood and press **Copy what's playing**. A mood whose playlists are missing still plays the rest, and says what it could not find.

## Troubleshooting

**Nothing happens when I press a mood.**
Only a GM can play moods. Check the notification: "Mood: not found — …" lists playlists or sounds that don't exist in this world (names must match exactly). Open the browser console (F12) for errors starting with `[mellow-moods]`.

**The room lights don't change.**
1. Press **Test** next to the webhook in Configure Settings. If it says the test was probably blocked, see [Foundry over https](#foundry-over-https-home-assistant-over-http).
2. The GM's computer must reach Home Assistant: open `http://<home assistant>:8123` in the same browser.
3. In Home Assistant, open the automation's **Traces**. No trace = the call never arrived (URL, webhook ID, network or `local_only`). A trace with errors = check the lights you picked.
4. The mood needs a Room light other than *None*.

**Playlists or sounds are missing.**
Moods refer to playlists and sounds **by name**. After importing a moods file or renaming a playlist, play the mood: the notification lists what it could not find. In the editor a missing ambience or music playlist shows with `(?)`. Pick them again or press **Copy what's playing**, then **Save**. Ambience playlists must be on the *Environment* channel and music on the *Music* channel to show in the editor's lists.

**Random sounds stopped.**
They run in the browser of the GM who started the mood. If that tab was closed or reloaded on another GM, play the mood again.

**Effects don't show.**
Effects need FXMaster 8.0 or newer, active in this world. Without it the Effects part is hidden.

## License

MIT
