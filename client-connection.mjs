if (!location.hash) location.hash = Math.random().toString(36).slice(2, 12);
export const watching = new URLSearchParams(location.search).has("demo");
export const ws = new WebSocket(
  (location.protocol === "https:" ? "wss://" : "ws://") +
    location.host +
    "/" +
    (watching ? "?demo" : location.hash.slice(1)),
);
export const send = (a, i = 0) => ws.readyState === 1 && ws.send(i + ":" + a);

// Compare served sources so save files and ordinary game ticks never reload the room.
async function previewSource() {
  const response = await fetch("/source-version", { cache: "no-store" });
  if (!response.ok) throw new Error("Game source unavailable");
  return response.text();
}
let initialSource, pendingSource;
async function watchPreview() {
  try {
    const source = await previewSource();
    initialSource ??= source;
    if (
      ws.readyState === WebSocket.CLOSED ||
      (source !== initialSource && source === pendingSource)
    ) {
      location.reload();
      return;
    }
    pendingSource = source;
  } catch {
    // A server restart can briefly interrupt both HTTP and the game socket.
    pendingSource = undefined;
  }
  setTimeout(watchPreview, 1500);
}
if (/^#[a-z0-9-]{1,32}$/i.test(location.hash)) watchPreview();
