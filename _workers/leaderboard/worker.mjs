
import { DurableObject } from "cloudflare:workers";

const day = 86_400_000;
const week = 7 * day;
const utcOffset = 8 * 3_600_000;
// Hidden browser tabs can run heartbeat timers only about once per minute.
const allowedGap = 90_000;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

export function startOfWeek(now) {
  const taipeiDay = Math.floor((now + utcOffset) / day);
  return (taipeiDay - (taipeiDay + 3) % 7) * day - utcOffset;
}

function cleanName(value) {
  if (typeof value !== "string" || /\p{C}/u.test(value) || value.length > 80) return "";
  const name = value.trim().replace(/\s+/gu, " ");
  return [...name].length <= 20 && /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(name) ? name : "";
}

export class StudyWeeklyLeaderboard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, nickname TEXT NOT NULL, folded TEXT UNIQUE NOT NULL, started INTEGER NOT NULL, updated INTEGER NOT NULL, ms INTEGER NOT NULL DEFAULT 0, tab TEXT, seen INTEGER)");
    this.sql.exec("CREATE INDEX IF NOT EXISTS ranking_order ON members(started, ms DESC, folded)");
    this.sql.exec("CREATE INDEX IF NOT EXISTS member_recency ON members(updated)");
  }

  list() {
    const start = startOfWeek(Date.now());
    const entries = this.sql.exec("SELECT nickname, ms FROM members WHERE started = ? AND ms >= 60000 ORDER BY ms DESC, folded ASC LIMIT 10", start).toArray();
    return { start, end: start + week, entries: entries.map(({nickname, ms}) => ({nickname, minutes: Math.floor(ms / 60000)})) };
  }

  join(id, nickname) {
    const now = Date.now(), start = startOfWeek(now);
    const folded = nickname.normalize("NFKC").toLowerCase();
    return this.ctx.storage.transactionSync(() => {
      this.sql.exec("DELETE FROM members WHERE updated < ?", now - 4 * week);
      if (this.sql.exec("SELECT 1 FROM members WHERE folded = ? AND id <> ?", folded, id).toArray().length) return false;
      this.sql.exec("INSERT INTO members (id,nickname,folded,started,updated) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET nickname=excluded.nickname,folded=excluded.folded,updated=excluded.updated",
        id, nickname, folded, start, now);
      return true;
    });
  }

  pulse(id, tab, active) {
    const now = Date.now(), start = startOfWeek(now);
    return this.ctx.storage.transactionSync(() => {
      const row = this.sql.exec("SELECT started, ms, tab, seen FROM members WHERE id = ?", id).toArray()[0];
      if (!row) return false;
      if (!active && row.tab !== tab) return true;
      const elapsed = row.seen === null ? Infinity : now - row.seen;
      // Keep a single heartbeat owner while other tabs continue reading in the background.
      if (row.tab && row.tab !== tab && elapsed >= 0 && elapsed <= allowedGap) return true;
      const credit = row.tab === tab && elapsed > 0 && elapsed <= allowedGap ? now - Math.max(start, row.seen) : 0;
      const total = (row.started === start ? row.ms : 0) + credit;
      this.sql.exec("UPDATE members SET started=?, updated=?, ms=?, tab=?, seen=? WHERE id=?",
        start, now, total, active ? tab : null, active ? now : null, id);
      return true;
    });
  }

  leave(id) {
    this.sql.exec("DELETE FROM members WHERE id = ?", id);
  }
}

const json = (value, headers, status = 200) => Response.json(value, { status, headers });
const invalid = headers => json({ error: "invalid" }, headers, 400);

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/weekly") return new Response(null, { status: 404 });
    const origin = request.headers.get("Origin");
    if (origin !== env.SITE_ORIGIN) return new Response(null, { status: 403 });
    const headers = { "Access-Control-Allow-Origin": origin, "Cache-Control": "no-store", "Vary": "Origin" };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: {
      ...headers, "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "3600"
    } });
    if (request.method !== "GET" && request.method !== "POST") return new Response(null, { status: 405, headers });
    const key = request.headers.get("CF-Connecting-IP") ?? "unknown";
    const rate = request.method === "GET" ? env.READ_LIMIT : env.WRITE_LIMIT;
    if (!(await rate.limit({ key })).success) return json({ error: "rate" }, headers, 429);
    const board = env.RANKING.getByName("weekly");
    try {
      if (request.method === "GET") return json(await board.list(), headers);
      if (Number(request.headers.get("Content-Length")) > 1024) return invalid(headers);
      const body = request.body?.getReader();
      if (!body) return invalid(headers);
      const bytes = new Uint8Array(1024);
      let size = 0;
      for (;;) {
        const { value, done } = await body.read();
        if (done) break;
        if (size + value.length > bytes.length) { await body.cancel(); return invalid(headers); }
        bytes.set(value, size);
        size += value.length;
      }
      let input;
      try { input = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size))); }
      catch { return invalid(headers); }
      if (!input || typeof input.key !== "string" || !uuid.test(input.key)) return invalid(headers);
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input.key));
      const id = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,"0")).join("");
      if (input.action === "join") {
        const nickname = cleanName(input.nickname);
        if (!nickname) return invalid(headers);
        if (!(await env.JOIN_LIMIT.limit({ key })).success) return json({ error: "rate" }, headers, 429);
        return await board.join(id, nickname)
          ? json({ nickname }, headers) : json({ error: "name_used" }, headers, 409);
      }
      if (input.action === "leave") {
        await board.leave(id);
        return json({ ok: true }, headers);
      }
      if (input.action !== "pulse" || typeof input.tab !== "string" || !uuid.test(input.tab) || typeof input.active !== "boolean") return invalid(headers);
      return await board.pulse(id, input.tab, input.active)
        ? json({ ok: true }, headers) : json({ error: "not_joined" }, headers, 404);
    } catch {
      return json({ error: "unavailable" }, headers, 503);
    }
  }
};
