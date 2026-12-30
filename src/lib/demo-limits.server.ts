import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { neon } from "@neondatabase/serverless";

export const VISITOR_DAILY_LIMIT = 3;
export const GLOBAL_DAILY_LIMIT = 50;
/** The owner has a separate allowance, so testing never uses up the visitors' readings. */
export const OWNER_DAILY_LIMIT = 30;
const OWNER_CODE_MIN_LENGTH = 16;
const DB_TIMEOUT_MS = 5_000;
/** Visitor keys are 64 hex characters, so this name can never collide with one. */
const GLOBAL_KEY = "global";
const OWNER_KEY = "owner";

export type Query = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
export type Reservation = { ok: true } | { ok: false; reason: "visitor" | "global" | "owner" };

const CREATE_TABLE = `CREATE TABLE IF NOT EXISTS ai_usage (
  day date NOT NULL,
  visitor_hash text NOT NULL,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, visitor_hash)
)`;

// PL/pgSQL rolls back the entire inner block on a cap exception. Every request
// locks counters in account, network, pool order. Unexpected errors fail closed.
const INSTALL_RESERVATION = `CREATE OR REPLACE FUNCTION aa_reserve_v1(
  usage_day date, account_key text, personal_limit int, pool_key text, pool_limit int, network_key text
) RETURNS text LANGUAGE plpgsql SECURITY INVOKER AS $fn$
DECLARE
  bucket text;
BEGIN
  FOREACH bucket IN ARRAY ARRAY[account_key, network_key, pool_key] LOOP
    INSERT INTO ai_usage AS u (day, visitor_hash, count) VALUES (usage_day, bucket, 1)
    ON CONFLICT (day, visitor_hash) DO UPDATE SET count = u.count + 1
      WHERE u.count < CASE WHEN bucket = pool_key THEN pool_limit ELSE personal_limit END;
    IF NOT FOUND THEN
      RAISE EXCEPTION USING ERRCODE = 'AA001';
    END IF;
  END LOOP;
  RETURN 'ok';
EXCEPTION WHEN SQLSTATE 'AA001' THEN
  RETURN CASE WHEN bucket = pool_key THEN 'global' ELSE 'visitor' END;
END;
$fn$`;

const RESERVE = `SELECT aa_reserve_v1($1::date,$2::text,$3::int,$4::text,$5::int,$6::text) AS result`;

const RESERVE_OWNER = `INSERT INTO ai_usage AS u (day, visitor_hash, count) VALUES ($1::date, $2, 1)
  ON CONFLICT (day, visitor_hash) DO UPDATE SET count = u.count + 1 WHERE u.count < $3::int
  RETURNING u.count`;

/** The owner's code may be saved under either name. */
const ownerCode = () => (process.env["OWNER_ACCESS_CODE"] || process.env["OWNER_ACCESS_KEY"] || "").trim();

/** True when the request carries the owner's code. A short code could be guessed, so it is ignored. */
export function isOwner(headers: Headers, code = ownerCode()) {
  const sent = headers.get("x-owner-code");
  if (!sent) return false;
  if (code.length < OWNER_CODE_MIN_LENGTH) {
    console.warn(code ? "The owner access code is under 16 characters, so it is ignored." : "No owner access code is set.");
    return false;
  }
  const digest = (value: string) => createHash("sha256").update(value).digest();
  // The browser percent-encodes the code, because headers cannot carry every character.
  return timingSafeEqual(digest(sent), digest(encodeURIComponent(code)));
}

export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

export function secondsUntilReset(now = new Date()) {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(1, Math.ceil((next - now.getTime()) / 1000));
}

/** Vercel sets these headers itself and discards any value the visitor sends. */
export function visitorIp(headers: Headers) {
  const raw = headers.get("x-vercel-forwarded-for") ?? headers.get("x-real-ip") ?? "";
  return raw.split(",")[0]!.trim().toLowerCase();
}

/** One IPv6 connection owns a whole /64, so count the network rather than each address in it. */
function visitorNetwork(ip: string) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(ip);
  if (mapped) return mapped[1]!;
  if (!ip.includes(":")) return ip || "unknown";
  const [head = "", tail] = ip.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  return [...left, ...Array<string>(zeros).fill("0"), ...right]
    .slice(0, 4)
    .map((part) => part.replace(/^0+(?=.)/, ""))
    .join(":");
}

/** Keyed hash of the visitor's network. It includes the day, so days cannot be linked. */
export function visitorHash(ip: string, day: string, secret: string) {
  const key = createHmac("sha256", secret).update("archetype-astrology/visitor-hash").digest();
  return createHmac("sha256", key).update(`${day}|${visitorNetwork(ip)}`).digest("hex");
}

export function createLimiter(query: Query) {
  let ready: Promise<unknown> | undefined;
  const ensureTable = () => {
    // Two first requests can race on CREATE TABLE IF NOT EXISTS; the loser succeeds on a retry.
    ready ??= query(CREATE_TABLE)
      .catch(() => query(CREATE_TABLE))
      .catch((error) => {
        ready = undefined;
        throw error;
      });
    return ready;
  };
  let installed: Promise<void> | undefined;
  async function installIfMissing() {
    const [row] = await query("SELECT to_regprocedure('aa_reserve_v1(date,text,integer,text,integer,text)') IS NOT NULL AS present");
    if (!row?.["present"]) {
      try { await query(INSTALL_RESERVATION); }
      catch (error) {
        // A simultaneous cold start may have finished installing the same version.
        const [retry] = await query("SELECT to_regprocedure('aa_reserve_v1(date,text,integer,text,integer,text)') IS NOT NULL AS present");
        if (!retry?.["present"]) throw error;
      }
    }
  }
  return {
    /** Counts one reading before the model is called. Throws if the count cannot be stored. */
    async reserve(hash: string, day: string, network = "network-" + hash): Promise<Reservation> {
      await ensureTable();
      installed ??= installIfMissing().catch(error => { installed = undefined; throw error; });
      await installed;
      const [row] = await query(RESERVE, [
        day,
        hash,
        VISITOR_DAILY_LIMIT,
        GLOBAL_KEY,
        GLOBAL_DAILY_LIMIT,
        network,
      ]);
      const result = row?.["result"];
      if (result === "global" || result === "visitor") return { ok: false, reason: result };
      if (result !== "ok") throw new Error("Could not verify quota reservation");
      return { ok: true };
    },
    /** Counts one owner reading. Throws if the count cannot be stored. */
    async reserveOwner(day: string): Promise<Reservation> {
      await ensureTable();
      const rows = await query(RESERVE_OWNER, [day, OWNER_KEY, OWNER_DAILY_LIMIT]);
      return rows.length ? { ok: true } : { ok: false, reason: "owner" };
    },
  };
}

export const databaseUrl = () =>
  process.env["DATABASE_URL"] || process.env["DATABASE_URL_UNPOOLED"] || "";

let limiter: ReturnType<typeof createLimiter> | undefined;

/** Reserves one live reading for the visitor behind this request. */
export async function reserveReading(headers: Headers, secret: string, member: string | null) {
  if (!limiter) {
    const url = databaseUrl();
    if (!url) throw new Error("DATABASE_URL is not set, so live readings cannot be counted.");
    const sql = neon(url);
    limiter = createLimiter((text, params) =>
      sql.query(text, params ?? [], {
        fetchOptions: { signal: AbortSignal.timeout(DB_TIMEOUT_MS) },
      }),
    );
  }
  const day = utcDay();
  if (isOwner(headers)) return limiter.reserveOwner(day);
  if (!member) throw new Error("Sign in before requesting a reading");
  const key = createHmac("sha256", secret).update(day + "|account|" + member).digest("hex");
  const ip = visitorIp(headers);
  return limiter.reserve(key, day, ip ? visitorHash(ip, day, secret) : "network-" + key);
}
