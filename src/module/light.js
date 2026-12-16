/**
 * Room lights: POST to the mood's webhook URL (e.g. a Home Assistant webhook
 * trigger). Fire and forget — "no-cors", so it works for a server on another
 * origin; the response can't be read and isn't needed. No token is stored.
 */
export function callLight(url) {
  if (!url) return;
  try {
    fetch(url, { method: 'POST', mode: 'no-cors' }).catch(() => {});
  } catch (_) { /* invalid URL */ }
}
