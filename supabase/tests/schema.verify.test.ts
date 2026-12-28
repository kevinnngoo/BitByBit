/**
 * Runs the real migration in an in-process Postgres (PGlite) with a minimal
 * stand-in for Supabase's auth schema and roles, then checks row-level
 * security and the save_state concurrency rules.
 */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const MIGRATIONS = join(__dirname, "..", "migrations");
const ALICE = "00000000-0000-0000-0000-00000000000a";
const BOB = "00000000-0000-0000-0000-00000000000b";

let db: PGlite;

/** Run `sql` as a Supabase role, optionally as a signed-in user. */
async function as<T = Record<string, unknown>>(role: "anon" | "authenticated", user: string | null, sql: string, params: unknown[] = []) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${user ?? ""}', false); set role ${role};`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec("reset role;");
  }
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
    -- Same defaults as a real Supabase project, so a forgotten revoke fails here first.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant all on sequences to anon, authenticated;
    alter default privileges in schema public grant all on functions to anon, authenticated;
    insert into auth.users values ('${ALICE}'), ('${BOB}');
  `);
  for (const file of readdirSync(MIGRATIONS).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }
}, 60_000);

const doc = (n: number) => JSON.stringify({ version: 1, n });

describe("user_state", () => {
  it("lets a user create and update only their own state, with revision checks", async () => {
    const [{ save_state: r1 }] = await as<{ save_state: number }>("authenticated", ALICE, "select public.save_state($1::jsonb, 0)", [doc(1)]);
    expect(r1).toBe(1);
    const [{ save_state: r2 }] = await as<{ save_state: number }>("authenticated", ALICE, "select public.save_state($1::jsonb, 1)", [doc(2)]);
    expect(r2).toBe(2);
    // A stale device (still on revision 1) is rejected instead of overwriting.
    await expect(as("authenticated", ALICE, "select public.save_state($1::jsonb, 1)", [doc(99)])).rejects.toThrow(/revision conflict/);
    // A second "first save" is also a conflict.
    await expect(as("authenticated", ALICE, "select public.save_state($1::jsonb, 0)", [doc(99)])).rejects.toThrow(/revision conflict/);

    const rows = await as<{ state: { n: number } }>("authenticated", ALICE, "select state from public.user_state");
    expect(rows.map((r) => r.state.n)).toEqual([2]);
  });

  it("hides other users' state", async () => {
    await as("authenticated", BOB, "select public.save_state($1::jsonb, 0)", [doc(7)]);
    const aliceSees = await as<{ user_id: string }>("authenticated", ALICE, "select user_id from public.user_state");
    expect(aliceSees.map((r) => r.user_id)).toEqual([ALICE]);
    await expect(as("anon", null, "select * from public.user_state")).rejects.toThrow(/permission denied/);
  });

  it("blocks direct writes, even to your own row", async () => {
    await expect(as("authenticated", ALICE, `update public.user_state set revision = 50 where user_id = '${ALICE}'`)).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", ALICE, `delete from public.user_state where user_id = '${BOB}'`)).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", ALICE, `insert into public.user_state (user_id, state) values ('${BOB}', '{"version":1}')`)).rejects.toThrow(/permission denied/);
  });

  it("refuses documents over the size limit with the error the app recognises", async () => {
    // Random text doesn't compress, so this is well over the 2 MB stored-size limit.
    const big = JSON.stringify({ version: 3, blob: Array.from({ length: 300_000 }, () => Math.random().toString(36).slice(2)).join("") });
    const error = await as("authenticated", BOB, "select public.save_state($1::jsonb, 0)", [big]).then(() => null, (e: { code?: string; message: string }) => e);
    expect(error?.code).toBe("23514");
    expect(error?.message).toMatch(/state_size/);
  });

  it("rejects anonymous saves and malformed documents", async () => {
    await expect(as("anon", null, "select public.save_state($1::jsonb, 0)", [doc(1)])).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", BOB, "select public.save_state($1::jsonb, 1)", ['["not","an","object"]'])).rejects.toThrow(/violates check constraint/);
    await expect(as("authenticated", BOB, "select public.save_state($1::jsonb, 1)", ['{"no":"version"}'])).rejects.toThrow(/violates check constraint "state_has_version"/);
  });
});

describe("state version guard", () => {
  const CAROL = "33333333-3333-3333-3333-333333333333";
  beforeAll(async () => {
    await db.query(`insert into auth.users values ('${CAROL}')`);
  });
  afterAll(async () => {
    await db.query(`delete from auth.users where id = '${CAROL}'`);
  });
  it("rejects saving an older state version over a newer one", async () => {
    await as("authenticated", CAROL, "select public.save_state($1::jsonb, 0)", [JSON.stringify({ version: 3 })]);
    await expect(as("authenticated", CAROL, "select public.save_state($1::jsonb, 1)", [JSON.stringify({ version: 2 })])).rejects.toThrow(/state version downgrade/);
  });

  it("accepts the same or a newer version", async () => {
    const [{ save_state: r }] = await as<{ save_state: number }>("authenticated", CAROL, "select public.save_state($1::jsonb, 1)", [JSON.stringify({ version: 3, n: 2 })]);
    expect(r).toBe(2);
    const [{ save_state: r2 }] = await as<{ save_state: number }>("authenticated", CAROL, "select public.save_state($1::jsonb, 2)", [JSON.stringify({ version: 4 })]);
    expect(r2).toBe(3);
  });
});

describe("feedback", () => {
  it("accepts feedback only as yourself and never lets users read it back", async () => {
    await as("authenticated", ALICE, "insert into public.feedback (kind, message) values ('idea', 'More SQL questions')");
    await expect(
      as("authenticated", ALICE, `insert into public.feedback (user_id, kind, message) values ('${BOB}', 'bug', 'spoofed')`),
    ).rejects.toThrow(/permission denied/);
    await expect(as("anon", null, "insert into public.feedback (kind, message) values ('bug', 'x')")).rejects.toThrow(/row-level security|permission denied|null value/);
    await expect(as("authenticated", ALICE, "select * from public.feedback")).rejects.toThrow(/permission denied/);
  });

  it("won't take a made-up date, which would dodge the hourly limit", async () => {
    await expect(
      as("authenticated", ALICE, "insert into public.feedback (kind, message, created_at) values ('bug', 'x', '2001-01-01')"),
    ).rejects.toThrow(/permission denied/);
  });

  it("rate limits bursts", async () => {
    for (let i = 0; i < 19; i++) await as("authenticated", ALICE, "insert into public.feedback (kind, message) values ('bug', 'x')");
    await expect(as("authenticated", ALICE, "insert into public.feedback (kind, message) values ('bug', 'x')")).rejects.toThrow(/rate limit/);
  });

  it("keeps feedback insert-only and the rate-limit trigger off the API", async () => {
    await expect(as("authenticated", ALICE, "update public.feedback set message = 'edited'")).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", ALICE, "delete from public.feedback")).rejects.toThrow(/permission denied/);
    const [priv] = await as<{ anon: boolean; authed: boolean }>(
      "authenticated",
      ALICE,
      "select has_function_privilege('anon', 'public.feedback_rate_limit()', 'execute') as anon, has_function_privilege('authenticated', 'public.feedback_rate_limit()', 'execute') as authed",
    );
    expect(priv).toEqual({ anon: false, authed: false });
  });
});

describe("entitlements", () => {
  it("lets users read only their own plan and never write it", async () => {
    await db.exec(`insert into public.entitlements (user_id, plan, status) values ('${ALICE}', 'pro', 'active'), ('${BOB}', 'free', 'canceled')`);
    const aliceSees = await as<{ user_id: string; plan: string }>("authenticated", ALICE, "select user_id, plan from public.entitlements");
    expect(aliceSees).toEqual([{ user_id: ALICE, plan: "pro" }]);
    await expect(as("anon", null, "select * from public.entitlements")).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", BOB, `update public.entitlements set plan = 'pro' where user_id = '${BOB}'`)).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", BOB, `insert into public.entitlements (user_id, plan, status) values ('${BOB}', 'pro', 'active')`)).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", ALICE, `delete from public.entitlements where user_id = '${ALICE}'`)).rejects.toThrow(/permission denied/);
  });

  it("refuses to delete an account while its subscription is still billing", async () => {
    await expect(as("authenticated", ALICE, "select public.delete_my_account()")).rejects.toThrow(/active subscription/);
    // Bob's subscription is canceled, so the deletion suite below can delete him (and his entitlement cascades).
  });
});

describe("account deletion", () => {
  it("deletes only the caller and cascades their data", async () => {
    await as("authenticated", BOB, "select public.delete_my_account()");
    const users = await db.query<{ id: string }>("select id from auth.users order by id");
    expect(users.rows.map((r) => r.id)).toEqual([ALICE]);
    const states = await db.query<{ user_id: string }>("select user_id from public.user_state");
    expect(states.rows.map((r) => r.user_id)).toEqual([ALICE]);
    await expect(as("anon", null, "select public.delete_my_account()")).rejects.toThrow(/permission denied/);
  });
});

describe("beta telemetry", () => {
  const today = () => new Date().toISOString().slice(0, 10);

  it("counts known events per day for guests and users, and nobody can read them through the API", async () => {
    await as("anon", null, "select public.record_metric('active_day', $1::date)", [today()]);
    await as("authenticated", ALICE, "select public.record_metric('active_day', $1::date)", [today()]);
    // Dates far from today are ignored rather than stored.
    await as("anon", null, "select public.record_metric('active_day', '2001-01-01')");
    await expect(as("anon", null, "select public.record_metric('made_up', $1::date)", [today()])).rejects.toThrow(/check constraint/);

    const rows = await db.query<{ day: string; event: string; count: number }>("select day::text, event, count from public.metric_daily");
    expect(rows.rows).toEqual([{ day: today(), event: "active_day", count: 2 }]);

    await expect(as("anon", null, "select * from public.metric_daily")).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", ALICE, "select * from public.metric_daily")).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", ALICE, "update public.metric_daily set count = 0")).rejects.toThrow(/permission denied/);
  });

  it("de-duplicates error reports, truncates them, and keeps them unreadable", async () => {
    const call = "select public.report_client_error($1, $2, $3, $4, $5)";
    await as("anon", null, call, ["abc", "x".repeat(500), "/a.js:1:1", "/today", "dev"]);
    await as("authenticated", BOB, call, ["abc", "x", "/a.js:1:1", "/today", "dev"]);
    const rows = await db.query<{ count: number; len: number }>("select count, char_length(message) as len from public.client_errors");
    expect(rows.rows).toEqual([{ count: 2, len: 300 }]);
    await expect(as("anon", null, "select * from public.client_errors")).rejects.toThrow(/permission denied/);
    await expect(as("authenticated", BOB, "delete from public.client_errors")).rejects.toThrow(/permission denied/);
  });
});

describe("least privilege", () => {
  it("gives the browser roles exactly the table access the app uses", async () => {
    // The whole list on purpose: any new grant, on any table, has to be added here deliberately.
    const { rows } = await db.query<{ access: string }>(`
      select r.rolname || ' ' || p.priv || ' ' || c.relname as access
        from pg_class c
        cross join (values ('anon'), ('authenticated')) r(rolname)
        cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'), ('REFERENCES'), ('TRIGGER')) p(priv)
       where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v', 'm', 'p')
         and has_table_privilege(r.rolname, c.oid, p.priv)
       order by 1`);
    expect(rows.map((r) => r.access)).toEqual(["authenticated SELECT entitlements", "authenticated SELECT user_state"]);
    const columns = await db.query<{ access: string }>(`
      select grantee || ' ' || privilege_type || ' ' || table_name || '.' || column_name as access
        from information_schema.column_privileges
       where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type <> 'SELECT' order by 1`);
    expect(columns.rows.map((r) => r.access)).toEqual([
      "authenticated INSERT feedback.kind",
      "authenticated INSERT feedback.message",
      "authenticated INSERT feedback.question_id",
    ]);
  });

  it("lets the browser roles call only the functions meant for them", async () => {
    const { rows } = await db.query<{ access: string }>(`
      select r.rolname || ' ' || p.proname as access
        from pg_proc p cross join (values ('anon'), ('authenticated')) r(rolname)
       where p.pronamespace = 'public'::regnamespace and has_function_privilege(r.rolname, p.oid, 'EXECUTE') order by 1`);
    expect(rows.map((r) => r.access)).toEqual([
      "anon record_metric",
      "anon report_client_error",
      "anon submit_guest_feedback",
      "authenticated delete_my_account",
      "authenticated record_metric",
      "authenticated report_client_error",
      "authenticated save_state",
      "authenticated submit_guest_feedback",
    ]);
  });

  it("has row-level security on every table, and starts new tables closed", async () => {
    const open = await db.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity");
    expect(open.rows).toEqual([]);
    await db.exec("create table public.future_table (id int)");
    try {
      await expect(as("authenticated", ALICE, "select * from public.future_table")).rejects.toThrow(/permission denied/);
      await expect(as("anon", null, "truncate public.future_table")).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec("drop table public.future_table");
    }
  });
});

describe("guest feedback", () => {
  const CALL = "select public.submit_guest_feedback($1, $2, $3)";
  const send = (ip: string | null, message = "The timer is confusing", kind = "bug") =>
    db
      .exec(`select set_config('request.headers', '${JSON.stringify(ip === null ? {} : { "cf-connecting-ip": ip, "x-forwarded-for": "6.6.6.6" })}', false)`)
      .then(() => as("anon", null, CALL, [kind, message, null]));

  beforeAll(async () => {
    await db.exec("delete from public.feedback");
  });

  it("stores a guest's message with no user and no network address", async () => {
    await send("203.0.113.7", "  Trim me  ");
    const { rows } = await db.query<{ user_id: string | null; message: string }>("select user_id, message from public.feedback");
    expect(rows).toEqual([{ user_id: null, message: "Trim me" }]);
    const kept = JSON.stringify((await db.query("select * from public.guest_feedback_senders")).rows) + JSON.stringify((await db.query("select * from public.guest_feedback_days")).rows);
    expect(kept).not.toContain("203.0.113.7");
  });

  it("limits each network to 10 a day without blocking others", async () => {
    for (let i = 0; i < 9; i++) await send("203.0.113.7");
    await expect(send("203.0.113.7")).rejects.toThrow(/rate limit/);
    await send("203.0.113.8");
  });

  it("counts a whole IPv6 network as one sender, since one person can use millions of its addresses", async () => {
    for (let i = 1; i <= 10; i++) await send(`2001:db8:1:2::${i}`);
    await expect(send("2001:db8:1:2:ffff::1")).rejects.toThrow(/rate limit/);
    await send("2001:db8:1:3::1");
  });

  it("still works, under the overall cap, when the address is missing or nonsense", async () => {
    await send(null);
    await send("not-an-address");
  });

  it("stops at 200 a day overall", async () => {
    await db.exec("update public.guest_feedback_days set total = 200");
    await expect(send("198.51.100.1")).rejects.toThrow(/rate limit/);
    await db.exec("update public.guest_feedback_days set total = 20");
  });

  it("rejects empty, oversized and unknown kinds of message", async () => {
    await expect(send("198.51.100.2", "   ")).rejects.toThrow(/check constraint/);
    await expect(send("198.51.100.2", "x".repeat(2001))).rejects.toThrow(/check constraint/);
    await expect(send("198.51.100.2", "hi", "spam")).rejects.toThrow(/check constraint/);
  });

  it("forgets yesterday's senders and key", async () => {
    await db.exec(`
      delete from public.guest_feedback_days;
      insert into public.guest_feedback_days (day, total) values ((now() at time zone 'utc')::date - 1, 200);
      insert into public.guest_feedback_senders (day, sender, count) values ((now() at time zone 'utc')::date - 1, 'old', 10)`);
    await send("203.0.113.7");
    const { rows } = await db.query<{ n: number }>("select (select count(*) from public.guest_feedback_days)::int + (select count(*) from public.guest_feedback_senders)::int as n");
    expect(rows).toEqual([{ n: 2 }]);
  });

  it("keeps the table itself closed to guests", async () => {
    await expect(as("anon", null, "insert into public.feedback (kind, message) values ('bug', 'x')")).rejects.toThrow(/permission denied/);
    await expect(as("anon", null, "select * from public.guest_feedback_days")).rejects.toThrow(/permission denied/);
  });
});
