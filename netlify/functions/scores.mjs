// Leaderboard for Lanternfall: one stored record per player, holding their best run.
// GET  /api/scores?id=<player id>  -> top 50 runs, with "me" set on the caller's own row
// POST /api/scores {id,name,t,lv,k,d,h} -> keeps the run only if it beats that player's best
import { getStore } from "@netlify/blobs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const int = (v, max) => (Number.isFinite(+v) && +v >= 0 && +v <= max ? Math.floor(+v) : null);
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function handle(req, store) {
  if (req.method === "GET") {
    const id = new URL(req.url).searchParams.get("id") || "";
    const { blobs } = await store.list({ prefix: "p/" });
    const rows = (await Promise.all(blobs.slice(0, 500).map((b) => store.get(b.key, { type: "json" })))).filter(Boolean);
    rows.sort((a, b) => b.t - a.t || b.lv - a.lv);
    return json(rows.slice(0, 50).map((r) => ({ name: r.name, t: r.t, lv: r.lv, d: r.d, h: r.h, me: r.id === id })));
  }
  if (req.method === "POST") {
    let b;
    try { b = await req.json(); } catch { return json({ ok: false }, 400); }
    const name = typeof b?.name === "string" ? b.name.trim().slice(0, 20) : "";
    const run = { id: b?.id, name, t: int(b?.t, 86400), lv: int(b?.lv, 1e6), k: int(b?.k, 1e15) ?? 0, d: int(b?.d, 999) ?? 0, h: int(b?.h, 20) ?? 0, at: Date.now() };
    if (typeof run.id !== "string" || !UUID.test(run.id) || !name || !run.t || !run.lv) return json({ ok: false }, 400);
    const key = "p/" + run.id.toLowerCase();
    const old = await store.get(key, { type: "json" });
    const better = !old || run.t > old.t || (run.t === old.t && run.lv > old.lv);
    if (better) await store.setJSON(key, run);
    else if (old.name !== name) await store.setJSON(key, { ...old, name });
    return json({ ok: true, best: better });
  }
  return json({ ok: false }, 405);
}

export default (req) => handle(req, getStore({ name: "lanternfall-scores", consistency: "strong" }));
export const config = { path: "/api/scores" };
