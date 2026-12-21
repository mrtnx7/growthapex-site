// Durable Object with SQLite: the activity log behind the team's numbers.
// Notion stays the source of truth for leads and clients; this keeps every call
// outcome so we can count dials, conversations, best hours and objections.
import { DurableObject } from 'cloudflare:workers';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS events (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     ts INTEGER NOT NULL, day TEXT NOT NULL, hour INTEGER NOT NULL,
     rep TEXT NOT NULL, lead_id TEXT, company TEXT, outcome TEXT NOT NULL,
     kind TEXT, objection TEXT, amount REAL, note TEXT)`,
  `CREATE INDEX IF NOT EXISTS ev_day ON events(day, rep)`,
  `CREATE INDEX IF NOT EXISTS ev_lead ON events(lead_id)`,
  `CREATE TABLE IF NOT EXISTS lead_state (
     lead_id TEXT PRIMARY KEY, no_start TEXT, voicemail INTEGER DEFAULT 0,
     takedown INTEGER DEFAULT 0, day7 INTEGER DEFAULT 0, day30 INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS claims (lead_id TEXT PRIMARY KEY, rep TEXT NOT NULL, ts INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS payouts (id INTEGER PRIMARY KEY AUTOINCREMENT, rep TEXT, amount REAL, ts INTEGER, note TEXT)`,
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS help_log (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, rep TEXT, q TEXT, ok INTEGER)`,
  `CREATE TABLE IF NOT EXISTS coach (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, rep TEXT, kind TEXT, scenario TEXT, score INTEGER, result TEXT, transcript TEXT)`,
];

export class OsStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    for (const s of SCHEMA) this.sql.exec(s);
  }

  q(query, params = []) {
    return this.sql.exec(query, ...params).toArray();
  }

  // Claim leads for a rep. Returns the ids this call actually won.
  claim(rep, ids) {
    const won = [];
    for (const id of ids) {
      const c = this.sql.exec('INSERT OR IGNORE INTO claims (lead_id, rep, ts) VALUES (?, ?, ?)', id, rep, Date.now());
      if (c.rowsWritten > 0) won.push(id);
    }
    return won;
  }

  state(leadId) {
    return this.sql.exec('SELECT * FROM lead_state WHERE lead_id = ?', leadId).toArray()[0] || { lead_id: leadId };
  }

  setState(leadId, patch) {
    const cur = this.state(leadId);
    const next = { no_start: null, voicemail: 0, takedown: 0, day7: 0, day30: 0, ...cur, ...patch };
    this.sql.exec(
      `INSERT INTO lead_state (lead_id, no_start, voicemail, takedown, day7, day30) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(lead_id) DO UPDATE SET no_start = excluded.no_start, voicemail = excluded.voicemail,
       takedown = excluded.takedown, day7 = excluded.day7, day30 = excluded.day30`,
      leadId, next.no_start, next.voicemail, next.takedown, next.day7, next.day30);
    return next;
  }

  log(e) {
    this.sql.exec(
      `INSERT INTO events (ts, day, hour, rep, lead_id, company, outcome, kind, objection, amount, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      e.ts, e.day, e.hour, e.rep, e.lead_id || null, e.company || null, e.outcome, e.kind || null,
      e.objection || null, e.amount ?? null, e.note || null);
  }
}
