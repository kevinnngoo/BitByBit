/**
 * Post-release regression for the habit journal (PR #7), run against the real migrations and the real
 * save_state() in an in-process Postgres (PGlite). Each "device" is the app's own sync code
 * (reconcile/push + mergeStates) with its own local state, so these are end-to-end sync scenarios
 * without touching any real account.
 *
 * Optional: BITBYBIT_SNAPSHOT=<path to a v2 user_state JSON> also replays a real account copy.
 * Keep such snapshots outside the repo; they contain personal data.
 */
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { indexCompletions, levelOn } from "@/domain/completions";
import { effectiveCompletions } from "@/domain/credit";
import {
  addEntry,
  addSession,
  deleteEntry,
  deleteHabit,
  deleteSession,
  setManualCompletion,
  settleCredit,
  updateEntry,
  updateSession,
  type ActionContext,
  type EntryDraft,
} from "@/domain/state";
import type { AppState } from "@/domain/types";
import { computeXp } from "@/domain/xp";
import { parseStoredState } from "@/storage/local";
import { ConflictError, OutdatedAppError, push, reconcile, type CloudAdapter } from "@/sync/reconcile";

const MIGRATIONS = join(__dirname, "..", "migrations");
const V2_FIXTURE = readFileSync(join(__dirname, "..", "..", "src", "storage", "fixtures", "v2-state.json"), "utf8");
const TODAY = "2026-12-10";

let db: PGlite;

async function as<T>(user: string, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${user}', false); set role authenticated;`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role;");
  }
}

/** The app's CloudAdapter, backed by the real save_state() and RLS. */
function cloudFor(user: string): CloudAdapter {
  return {
    async load() {
      const rows = await as<{ state: unknown; revision: number }>(user, "select state, revision from public.user_state");
      return rows[0] ?? null;
    },
    async save(state, expected) {
      try {
        const [row] = await as<{ save_state: number }>(user, "select public.save_state($1::jsonb, $2)", [JSON.stringify(state), expected]);
        return row.save_state;
      } catch (e) {
        const code = (e as { code?: string }).code;
        if (code === "40001") throw new ConflictError();
        if (code === "22023") throw new OutdatedAppError();
        throw e;
      }
    },
  };
}

const parse = (raw: unknown) => {
  const r = parseStoredState(JSON.stringify(raw), `${TODAY}T12:00:00.000Z`, "UTC");
  return r.issue ? null : r.state;
};

/** One browser or phone: its own local copy, last-synced revision, device id and clock. */
class Device {
  rev = 0;
  /** The device's current local date. */
  today = TODAY;
  constructor(
    public state: AppState,
    private cloud: CloudAdapter,
    private id: string,
    private clockSkewDays = 0,
  ) {}
  ctx(today = this.today, time = "12:00:00"): ActionContext {
    const now = new Date(Date.parse(`${today}T${time}.000Z`) + this.clockSkewDays * 86_400_000).toISOString();
    return { today, now, newId: randomUUID, deviceId: this.id };
  }
  act(fn: (s: AppState, c: ActionContext) => AppState, today = this.today, time?: string) {
    this.state = fn(this.state, this.ctx(today, time));
  }
  async sync() {
    const r = await reconcile(this.state, this.rev, this.cloud, parse, (m) => settleCredit(m, this.ctx()));
    this.state = r.state;
    this.rev = r.revision;
  }
  async push() {
    const r = await push(this.state, this.rev, this.cloud, parse, (m) => settleCredit(m, this.ctx()));
    this.state = r.state;
    this.rev = r.revision;
  }
}

let users = 0;
async function newUser(): Promise<string> {
  const id = `00000000-0000-0000-0000-${String(++users).padStart(12, "0")}`;
  await db.exec(`insert into auth.users values ('${id}')`);
  return id;
}

/** A user whose cloud copy is still in the old (v2) format, as production was before the release. */
async function userWithV2Cloud(v2 = V2_FIXTURE): Promise<string> {
  const user = await newUser();
  await as(user, "select public.save_state($1::jsonb, 0)", [v2]);
  return user;
}

/** A browser that has never used BitByBit (empty localStorage). */
const fresh = () => parseStoredState(null, `${TODAY}T12:00:00.000Z`, "UTC").state;
const migrated = (v2 = V2_FIXTURE) => parse(JSON.parse(v2))!;
const habit = (s: AppState, category: string) => s.habits.find((h) => h.category === category)!;
const level = (s: AppState, habitId: string, date: string) => levelOn(indexCompletions(effectiveCompletions(s)), habitId, date);
const reading = (s: AppState, over: Partial<EntryDraft> = {}): EntryDraft => ({ habitId: habit(s, "reading").id, date: TODAY, quantity: 5, counts: "minimum", ...over });

/** Both devices hold the same data after syncing. */
function expectConverged(a: AppState, b: AppState) {
  const key = (s: AppState) => ({
    entries: [...s.entries].sort((x, y) => x.id.localeCompare(y.id)),
    sessions: [...s.sessions].sort((x, y) => x.id.localeCompare(y.id)),
    completions: [...s.completions].sort((x, y) => x.id.localeCompare(y.id)),
    tombstones: [...s.tombstones].sort((x, y) => `${x.kind}${x.key}`.localeCompare(`${y.kind}${y.key}`)),
    habits: s.habits.map((h) => h.id).sort(),
  });
  expect(key(a)).toEqual(key(b));
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated;
    alter default privileges in schema public grant usage on sequences to anon, authenticated;
  `);
  for (const file of readdirSync(MIGRATIONS).sort()) await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
}, 60_000);

describe("upgrading an existing account", () => {
  it("first sync on the new app migrates the v2 cloud copy without changing XP, answers or calendar", async () => {
    const user = await userWithV2Cloud();
    const before = migrated();
    const pc = new Device(fresh(), cloudFor(user), "pc"); // fresh browser, signs in
    await pc.sync();

    expect(computeXp(pc.state)).toEqual(computeXp(before));
    expect(pc.state.attempts).toEqual(before.attempts);
    for (const h of before.habits) for (const d of ["2026-12-01", "2026-12-02", "2026-12-03"]) expect(level(pc.state, h.id, d)).toBe(level(before, h.id, d));
    const [row] = await as<{ version: number }>(user, "select (state->>'version')::int as version from public.user_state");
    expect(row.version).toBe(3);
  });

  it("a device that already had the data locally merges with the cloud copy without double XP", async () => {
    const user = await userWithV2Cloud();
    const phone = new Device(migrated(), cloudFor(user), "phone"); // phone's own localStorage, migrated on load
    await phone.sync();
    expect(computeXp(phone.state).total).toBe(computeXp(migrated()).total);
  });

  it("an old app tab can't overwrite the upgraded copy", async () => {
    const user = await userWithV2Cloud();
    const pc = new Device(migrated(), cloudFor(user), "pc");
    await pc.sync();
    await expect(cloudFor(user).save(JSON.parse(V2_FIXTURE), pc.rev)).rejects.toBeInstanceOf(OutdatedAppError);
  });
});

describe("journal across two devices", () => {
  async function pair() {
    const user = await userWithV2Cloud();
    const pc = new Device(fresh(), cloudFor(user), "pc");
    await pc.sync();
    const phone = new Device(fresh(), cloudFor(user), "phone");
    await phone.sync();
    return { pc, phone, user };
  }

  it("several entries on one day sync both ways and sum toward the goal", async () => {
    const { pc, phone } = await pair();
    pc.act((s, c) => addEntry(s, reading(s, { quantity: 12, title: "Atomic Habits" }), c));
    await pc.push();
    phone.act((s, c) => addEntry(s, reading(s, { quantity: 8, note: "Make it obvious" }), c));
    await phone.push();
    await pc.sync();
    expect(pc.state.entries).toHaveLength(2);
    expect(level(pc.state, habit(pc.state, "reading").id, TODAY)).toBe("full");
    expectConverged(pc.state, phone.state);
  });

  it("the owner's scenario: offline phone edits five times, PC deletes, phone reconnects: the entry stays deleted", async () => {
    const { pc, phone } = await pair();
    pc.act((s, c) => addEntry(s, reading(s, { title: "Clean Code", note: "9am" }), c), TODAY, "09:00:00");
    await pc.push();
    await phone.sync();
    const id = pc.state.entries[0].id;

    for (let i = 0; i < 5; i++) phone.act((s, c) => updateEntry(s, id, reading(s, { title: "Clean Code", note: `offline edit ${i}` }), c), TODAY, "12:00:00");
    pc.act((s, c) => deleteEntry(s, id, c), TODAY, "13:00:00");
    await pc.push();
    await phone.sync(); // reconnect at 2pm

    expect(phone.state.entries).toEqual([]);
    await pc.sync();
    expect(pc.state.entries).toEqual([]);
    await phone.sync();
    await pc.sync(); // later rounds don't resurrect it either
    expect(phone.state.entries.concat(pc.state.entries)).toEqual([]);
    expectConverged(pc.state, phone.state);
  });

  it("a phone whose clock is days ahead still can't bring a deleted entry back", async () => {
    const user = await userWithV2Cloud();
    const pc = new Device(fresh(), cloudFor(user), "pc");
    await pc.sync();
    const phone = new Device(fresh(), cloudFor(user), "phone", 3);
    await phone.sync();
    pc.act((s, c) => addEntry(s, reading(s, { note: "skew" }), c));
    await pc.push();
    await phone.sync();
    const id = pc.state.entries[0].id;
    phone.act((s, c) => updateEntry(s, id, reading(s, { note: "edited with a fast clock" }), c));
    pc.act((s, c) => deleteEntry(s, id, c));
    await pc.push();
    await phone.sync();
    await pc.sync();
    expect(phone.state.entries.concat(pc.state.entries)).toEqual([]);
  });

  it("editing a month-old entry on one device never raises credit or XP on either", async () => {
    const { pc, phone } = await pair();
    pc.act((s, c) => addEntry(s, reading(s, { date: "2026-12-04", quantity: 5 }), c), "2026-12-04");
    await pc.push();
    await phone.sync();
    const xp = computeXp(pc.state).total;
    const id = pc.state.entries[0].id;
    pc.today = phone.today = "2027-01-05"; // a month later
    phone.act((s, c) => updateEntry(s, id, reading(s, { date: "2026-12-04", quantity: 50, counts: "full" }), c));
    await phone.push();
    await pc.sync();
    expect(level(pc.state, habit(pc.state, "reading").id, "2026-12-04")).toBe("minimum");
    expect(computeXp(pc.state).total).toBe(xp);
    expect(pc.state.entries[0].quantity).toBe(50);
  });

  it("Min/Full stays independent of journal entries across devices", async () => {
    const { pc, phone } = await pair();
    const id = habit(pc.state, "reading").id;
    pc.act((s, c) => setManualCompletion(s, id, TODAY, "minimum", c));
    await pc.push();
    phone.act((s, c) => addEntry(s, reading(s, { quantity: undefined, note: "Just a thought", counts: "none" }), c));
    await phone.push();
    await pc.sync();
    pc.act((s, c) => setManualCompletion(s, id, TODAY, null, c)); // undo Min
    await pc.push();
    await phone.sync();
    expect(phone.state.entries.map((e) => e.note)).toEqual(["Just a thought"]);
    expect(level(phone.state, id, TODAY)).toBeNull();
    phone.act((s, c) => setManualCompletion(s, id, TODAY, "full", c)); // re-log after undo
    await phone.push();
    await pc.sync();
    expect(level(pc.state, id, TODAY)).toBe("full");
    expectConverged(pc.state, phone.state);
  });

  it("deleting a habit on one device while the other adds an entry to it leaves neither behind", async () => {
    const { pc, phone } = await pair();
    const id = habit(pc.state, "reading").id;
    phone.act((s, c) => addEntry(s, reading(s, { note: "offline" }), c));
    pc.act((s, c) => deleteHabit(s, id, c));
    await pc.push();
    await phone.sync();
    await pc.sync();
    for (const s of [pc.state, phone.state]) {
      expect(s.habits.some((h) => h.id === id)).toBe(false);
      expect(s.entries).toEqual([]);
    }
  });

  it("coding sessions: an offline edit loses to a delete; XP and the coding day follow", async () => {
    const { pc, phone } = await pair();
    const coding = pc.state.habits.find((h) => h.track === "coding")!;
    pc.act((s, c) => addSession(s, { date: TODAY, durationMinutes: 50, activity: "project", language: "java", project: "BitByBit" }, c));
    await pc.push();
    await phone.sync();
    const id = pc.state.sessions.find((x) => x.date === TODAY)!.id;
    phone.act((s, c) => updateSession(s, id, { date: TODAY, durationMinutes: 60, activity: "project", language: "java", notes: "offline" }, c));
    pc.act((s, c) => deleteSession(s, id, c));
    await pc.push();
    await phone.sync();
    await pc.sync();
    for (const st of [phone.state, pc.state]) expect(st.sessions.some((x) => x.id === id)).toBe(false);
    expect(level(pc.state, coding.id, TODAY)).toBe(level(migrated(), coding.id, TODAY));
  });

  it("three devices editing and deleting converge to the same data", async () => {
    const { pc, phone, user } = await pair();
    const tablet = new Device(fresh(), cloudFor(user), "tablet");
    await tablet.sync();
    pc.act((s, c) => addEntry(s, reading(s, { note: "a" }), c));
    phone.act((s, c) => addEntry(s, reading(s, { note: "b" }), c));
    tablet.act((s, c) => addEntry(s, reading(s, { date: "2026-12-08", note: "c" }), c));
    await pc.push();
    await phone.push();
    await tablet.push();
    await pc.sync();
    await phone.sync();
    pc.act((s, c) => deleteEntry(s, s.entries.find((e) => e.note === "b")!.id, c));
    tablet.act((s, c) => {
      const e = s.entries.find((x) => x.note === "c")!;
      return updateEntry(s, e.id, reading(s, { date: e.date, note: "c edited" }), c);
    });
    for (const d of [pc, tablet, phone, pc, tablet, phone]) await d.sync();
    expectConverged(pc.state, phone.state);
    expectConverged(phone.state, tablet.state);
    expect(pc.state.entries.map((e) => e.note).sort()).toEqual(["a", "c edited"]);
  });
});

describe.skipIf(!process.env.BITBYBIT_SNAPSHOT)("real account copy (BITBYBIT_SNAPSHOT)", () => {
  it("upgrades, journals on two devices and deletes without changing earlier progress", async () => {
    const v2 = readFileSync(process.env.BITBYBIT_SNAPSHOT!, "utf8");
    const user = await userWithV2Cloud(v2);
    const before = migrated(v2);
    const pc = new Device(fresh(), cloudFor(user), "pc");
    await pc.sync();
    const phone = new Device(migrated(v2), cloudFor(user), "phone");
    await phone.sync();
    expect(computeXp(pc.state)).toEqual(computeXp(before));
    expect(computeXp(phone.state)).toEqual(computeXp(before));
    expect(phone.state.attempts).toEqual(before.attempts);

    pc.act((s, c) => addEntry(s, reading(s, { note: "test entry" }), c));
    await pc.push();
    await phone.sync();
    phone.act((s, c) => deleteEntry(s, s.entries[0].id, c));
    await phone.push();
    await pc.sync();
    expect(pc.state.entries).toEqual([]);
    for (const h of before.habits) for (const d of ["2026-12-08", "2026-12-09"]) expect(level(pc.state, h.id, d)).toBe(level(before, h.id, d));
  });
});
