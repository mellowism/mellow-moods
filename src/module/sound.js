/**
 * Sound for a mood switch.
 *
 * - Ambience is one at a time: every other playlist on the environment
 *   channel stops (layers included), except the sounds the new mood keeps.
 * - A mood's own music stops whenever the mood changes. If the new mood has
 *   music, all other music stops; if not, other music (e.g. combat) plays on.
 * - What already plays and is wanted again is left alone, so it doesn't restart.
 * - Sounds in "loop" mode play from their playlist; a volume set in the mood is
 *   written to the sound. "random" sounds are not played here (see random.js).
 * New sound starts before the old stops; the fades come from each playlist's own
 * Fade setting (Playlist → Edit), so give your ambience and music playlists a fade.
 */

const isPlaying = (p) => p.playing || p.sounds.some(s => s.playing);

export function findPlaylist(name) {
  return name ? game.playlists.getName(name) ?? null : null;
}

export function findLayer(layer) {
  const playlist = findPlaylist(layer?.playlist);
  const sound = playlist?.sounds.find(s => s.name === layer.sound) ?? null;
  return playlist && sound ? { playlist, sound } : null;
}

/**
 * @param {object|null} next     the mood to start, or null for "no mood"
 * @param {object|null} prev     the mood that was active
 * @param {string[]} missing     collects names that could not be found
 * @param {object|string|null} keep  a playlist never to stop (the scene's own)
 */
export async function applySound(next, prev, missing, keep = null) {
  const keepId = keep?.id ?? keep ?? null;
  const amb = findPlaylist(next?.ambience);
  if (next?.ambience && !amb) missing.push(next.ambience);
  const mus = findPlaylist(next?.music);
  if (next?.music && !mus) missing.push(next.music);
  const layers = [];
  for (const l of next?.layers ?? []) {
    const found = findLayer(l);
    if (!found) { missing.push(`${l.playlist} › ${l.sound}`); continue; }
    if (l.mode !== 'random') layers.push({ ...found, volume: l.volume });
  }
  const keepSounds = new Set(layers.map(l => l.sound.id));

  // Start the new sound first, then stop the old: with a fade on the playlists the two
  // overlap, so the room glides from one mood to the next instead of going quiet.
  if (amb && !isPlaying(amb)) await amb.playAll();
  if (mus && !isPlaying(mus)) await mus.playAll();
  for (const { playlist, sound, volume } of layers) {
    if (volume !== null && volume !== undefined && Math.abs((sound.volume ?? 0) - volume) > 0.001) await sound.update({ volume });
    if (!sound.playing) await playlist.playSound(sound);
  }

  if (next) {
    for (const p of game.playlists) {
      if (p.channel !== 'environment' || p === amb || p.id === keepId || !isPlaying(p)) continue;
      const keep = p.sounds.some(s => s.playing && keepSounds.has(s.id));
      if (!keep) { await p.stopAll(); continue; }
      for (const s of p.sounds) if (s.playing && !keepSounds.has(s.id)) await p.stopSound(s);
    }
    // The previous mood's own loop sounds, on any channel, unless the new mood keeps them.
    for (const l of (prev?.layers ?? []).filter(x => x.mode !== 'random')) {
      const found = findLayer(l);
      if (found?.sound.playing && !keepSounds.has(found.sound.id)) await found.playlist.stopSound(found.sound);
    }
    if (mus) {
      for (const p of game.playlists) if (p.channel === 'music' && p !== mus && p.id !== keepId && isPlaying(p)) await p.stopAll();
    } else {
      const prevMusic = findPlaylist(prev?.music);
      if (prevMusic && prevMusic.id !== keepId && isPlaying(prevMusic)) await prevMusic.stopAll();
    }
  } else if (prev) {
    // No mood: stop only what the previous mood started.
    for (const name of [prev.ambience, prev.music]) {
      const p = findPlaylist(name);
      if (p && p.id !== keepId && isPlaying(p)) await p.stopAll();
    }
    for (const l of prev.layers.filter(x => x.mode !== 'random')) {
      const found = findLayer(l);
      if (found?.sound.playing && found.playlist.id !== keepId) await found.playlist.stopSound(found.sound);
    }
  }

}
