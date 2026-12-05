// Matchmaking for Lanternfall VS mode. Pairs two waiting players and passes the two
// connection descriptions between them; after that the browsers talk to each other directly.
import { getStore } from "@netlify/blobs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const WAIT_MS = 7000;   // a waiting player must have polled this recently to be matched
const MATCH_MS = 60000; // a made match is handed out for this long

export async function handle(req, store, now = Date.now()) {
  if (req.method !== "POST") return json({ ok: false }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ ok: false }, 400); }
  const id = typeof b?.id === "string" && UUID.test(b.id) ? b.id.toLowerCase() : null;
  if (!id) return json({ ok: false }, 400);

  if (b.op === "queue") {
    const name = typeof b.name === "string" ? b.name.trim().slice(0, 20) : "";
    const hero = Number.isInteger(b.hero) && b.hero >= 0 && b.hero < 20 ? b.hero : 0;
    if (!name) return json({ ok: false }, 400);
    if (b.fresh) await store.delete("m/" + id);
    else {
      const m = await store.get("m/" + id, { type: "json" });
      if (m && now - m.ts < MATCH_MS) return json({ room: m.room, role: m.role, peer: m.peer });
    }
    const w = await store.get("waiting", { type: "json" });
    if (w && w.id !== id && now - w.ts < WAIT_MS) {
      const room = crypto.randomUUID();
      await store.setJSON("m/" + w.id, { room, role: "offer", peer: { name, hero }, ts: now });
      await store.delete("waiting");
      return json({ room, role: "answer", peer: { name: w.name, hero: w.hero } });
    }
    await store.setJSON("waiting", { id, name, hero, ts: now });
    return json({ waiting: true });
  }

  if (b.op === "leave") {
    const w = await store.get("waiting", { type: "json" });
    if (w && w.id === id) await store.delete("waiting");
    await store.delete("m/" + id);
    return json({ ok: true });
  }

  const room = typeof b.room === "string" && UUID.test(b.room) ? b.room.toLowerCase() : null;
  const what = b.what === "offer" || b.what === "answer" ? b.what : null;
  if (!room || !what) return json({ ok: false }, 400);
  const key = "r/" + room + "/" + what;
  if (b.op === "put") {
    if (typeof b.sdp !== "string" || b.sdp.length > 20000) return json({ ok: false }, 400);
    await store.setJSON(key, { sdp: b.sdp, ts: now });
    return json({ ok: true });
  }
  if (b.op === "get") {
    const v = await store.get(key, { type: "json" });
    return json({ sdp: v && now - v.ts < MATCH_MS ? v.sdp : null });
  }
  return json({ ok: false }, 400);
}

export default (req) => handle(req, getStore({ name: "lanternfall-vs", consistency: "strong" }));
export const config = { path: "/api/vs" };
