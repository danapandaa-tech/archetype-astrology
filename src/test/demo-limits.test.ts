import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createLimiter,
  GLOBAL_DAILY_LIMIT,
  isOwner,
  OWNER_DAILY_LIMIT,
  secondsUntilReset,
  utcDay,
  visitorHash,
  visitorIp,
  VISITOR_DAILY_LIMIT,
  type Query,
} from "@/lib/demo-limits.server";

// A real Postgres, in process, so the limiter's SQL itself is under test.
const db = new PGlite();
const query: Query = async (text, params) =>
  (await db.query<Record<string, unknown>>(text, params)).rows;
const DAY = "2026-12-24";
const globalCount = async () =>
  (await query("SELECT count FROM ai_usage WHERE day = $1 AND visitor_hash = 'global'", [DAY]))[0]?.["count"];

// Starting Postgres can take longer than the default 10 seconds on a busy machine.
beforeEach(async () => { await db.exec("DROP TABLE IF EXISTS ai_usage"); }, 60_000);
afterAll(() => db.close());

describe("demo limiter", () => {
  it("holds the account cap when changing networks and the network cap across accounts", async () => {
    const limiter = createLimiter(query);
    for (let i = 0; i < 3; i++) expect((await limiter.reserve("alice", DAY, "shared")).ok).toBe(true);
    expect((await limiter.reserve("alice", DAY, "mobile")).ok).toBe(false);
    expect((await limiter.reserve("bob", DAY, "shared")).ok).toBe(false);
    expect((await query("SELECT count FROM ai_usage WHERE visitor_hash = 'bob'"))).toEqual([]);
    expect(await globalCount()).toBe(3);
  });
  it("creates its table and allows three readings a day, then refuses the visitor", async () => {
    const limiter = createLimiter(query);
    for (let i = 0; i < VISITOR_DAILY_LIMIT; i++) expect(await limiter.reserve("a", DAY)).toEqual({ ok: true });
    expect(await limiter.reserve("a", DAY)).toEqual({ ok: false, reason: "visitor" });
    expect(await limiter.reserve("b", DAY)).toEqual({ ok: true });
  });

  it("does not spend the shared budget on refused visitors", async () => {
    const limiter = createLimiter(query);
    for (let i = 0; i < 10; i++) await limiter.reserve("a", DAY);
    expect(await globalCount()).toBe(VISITOR_DAILY_LIMIT);
  });

  it("stops everyone at fifty readings a day", async () => {
    const limiter = createLimiter(query);
    for (let i = 0; i < GLOBAL_DAILY_LIMIT; i++) expect(await limiter.reserve(`v${i}`, DAY)).toEqual({ ok: true });
    expect(await limiter.reserve("late", DAY)).toEqual({ ok: false, reason: "global" });
    expect(await query("SELECT count FROM ai_usage WHERE visitor_hash = 'late'")).toEqual([]);
    expect(await globalCount()).toBe(GLOBAL_DAILY_LIMIT);
  });

  it("starts again the next day", async () => {
    const limiter = createLimiter(query);
    for (let i = 0; i < 4; i++) await limiter.reserve("a", DAY);
    expect(await limiter.reserve("a", "2026-12-25")).toEqual({ ok: true });
  });

  it("keeps counts across server restarts", async () => {
    for (let i = 0; i < VISITOR_DAILY_LIMIT; i++) await createLimiter(query).reserve("a", DAY);
    expect(await createLimiter(query).reserve("a", DAY)).toEqual({ ok: false, reason: "visitor" });
  });

  it("throws while the count cannot be stored, then recovers", async () => {
    const flaky = vi.fn(query).mockRejectedValueOnce(new Error("down")).mockRejectedValueOnce(new Error("down"));
    const limiter = createLimiter(flaky);
    await expect(limiter.reserve("a", DAY)).rejects.toThrow("down");
    expect(await limiter.reserve("a", DAY)).toEqual({ ok: true });
  });
});

describe("owner access", () => {
  it("allows thirty readings a day, separate from the visitors' budget", async () => {
    const limiter = createLimiter(query);
    const results = await Promise.all(Array.from({ length: OWNER_DAILY_LIMIT + 5 }, () => limiter.reserveOwner(DAY)));
    expect(results.filter((r) => r.ok)).toHaveLength(OWNER_DAILY_LIMIT);
    expect(await limiter.reserveOwner(DAY)).toEqual({ ok: false, reason: "owner" });
    expect(await globalCount()).toBeUndefined();
    expect(await limiter.reserve("a", DAY)).toEqual({ ok: true });
    expect(await limiter.reserveOwner("2026-12-25")).toEqual({ ok: true });
  });

  it("needs the exact code, and ignores a missing or short one", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const sent = (code: string) => new Headers({ "x-owner-code": code });
    expect(isOwner(sent("0123456789abcdef"), "0123456789abcdef")).toBe(true);
    expect(isOwner(sent("0123456789abcdeX"), "0123456789abcdef")).toBe(false);
    expect(isOwner(new Headers(), "0123456789abcdef")).toBe(false);
    expect(isOwner(sent("short"), "short")).toBe(false);
    expect(isOwner(sent("anything"), "")).toBe(false);
  });
});

describe("visitor identity", () => {
  it("hashes the address with the secret and the day, never exposing it", () => {
    const hash = visitorHash("203.0.113.7", DAY, "secret");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(visitorHash("203.0.113.7", DAY, "secret")).toBe(hash);
    expect(visitorHash("203.0.113.8", DAY, "secret")).not.toBe(hash);
    expect(visitorHash("203.0.113.7", "2026-12-25", "secret")).not.toBe(hash);
    expect(visitorHash("203.0.113.7", DAY, "other")).not.toBe(hash);
  });

  it("counts an IPv6 network once, however the address is written", () => {
    const hash = visitorHash("2001:db8:1:2::1", DAY, "s");
    expect(visitorHash("2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd", DAY, "s")).toBe(hash);
    expect(visitorHash("2001:db8:1:3::1", DAY, "s")).not.toBe(hash);
    expect(visitorHash("::ffff:203.0.113.7", DAY, "s")).toBe(visitorHash("203.0.113.7", DAY, "s"));
  });

  it("trusts only the headers Vercel sets", () => {
    expect(visitorIp(new Headers({ "x-forwarded-for": "1.1.1.1", "x-vercel-forwarded-for": "2.2.2.2", "x-real-ip": "3.3.3.3" }))).toBe("2.2.2.2");
    expect(visitorIp(new Headers({ "x-real-ip": "3.3.3.3" }))).toBe("3.3.3.3");
    expect(visitorIp(new Headers({ "x-forwarded-for": "1.1.1.1" }))).toBe("");
  });

  it("resets at midnight UTC", () => {
    const late = new Date("2026-12-24T23:59:30Z");
    expect(utcDay(late)).toBe(DAY);
    expect(secondsUntilReset(late)).toBe(30);
  });
});
