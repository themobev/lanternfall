// Matchmaking, lobby, invites and wins board for Dustdraw (the 3D duel at /duel/).
// Same rules as the Lanternfall duel lobby (vs.mjs) but with its own storage, so the two
// games never share a queue, an online list, a chat or a wins board.
import { getStore } from "@netlify/blobs";
import { handle } from "./vs.mjs";

export default (req) => handle(req, getStore({ name: "dustdraw-duel", consistency: "strong" }));
export const config = { path: "/api/duel" };
