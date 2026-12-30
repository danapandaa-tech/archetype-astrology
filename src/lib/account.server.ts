import { createHash, randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { databaseUrl } from "./demo-limits.server";

const session = "__Host-aa-session";
const flow = "__Host-aa-flow";
const callback = "/api/astrologer";
const digest = (s: string) => createHash("sha256").update(s).digest("base64url");
const random = () => randomBytes(32).toString("base64url");
const cookie = (name: string, value: string, seconds: number) =>
  name + "=" + value + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + seconds;

function read(req: Request, name: string) {
  return req.headers.get("cookie")?.split(";").map(x => x.trim())
    .find(x => x.startsWith(name + "="))?.slice(name.length + 1) ?? "";
}

export function config() {
  const id = process.env["GOOGLE_CLIENT_ID"];
  const secret = process.env["GOOGLE_CLIENT_SECRET"];
  const origin = process.env["AUTH_ORIGIN"];
  if (!id || !secret || !origin || !databaseUrl()) return null;
  if (!URL.canParse(origin) || !origin.startsWith("https://") || new URL(origin).origin !== origin) return null;
  return { id, secret, origin };
}

export async function account(req: Request) {
  const token = read(req, session);
  if (config()?.origin !== new URL(req.url).origin || !/^[\w-]{43}$/.test(token)) return null;
  const sql = neon(databaseUrl());
  const rows = await sql`SELECT member FROM aa_sessions WHERE token_hash = ${digest(token)} AND expires > now()`;
  return typeof rows[0]?.["member"] === "string" ? rows[0]["member"] as string : null;
}

function redirect(location: string, cookies: string[]) {
  const headers = new Headers({ location, "cache-control": "no-store", "referrer-policy": "no-referrer" });
  for (const value of cookies) headers.append("set-cookie", value);
  return new Response(null, { status: 303, headers });
}

const failure = () => new Response("Sign-in failed. Return to Archetype and try again.", {
  status: 400, headers: { "cache-control": "no-store", "referrer-policy": "no-referrer" },
});

export async function auth(req: Request) {
  try {
    const settings = config();
    const url = new URL(req.url);
    if (!settings || url.origin !== settings.origin) return failure();
    const { id, secret, origin } = settings;
    const redirect_uri = origin + callback;
    const query = url.searchParams;
    if (req.method === "POST") {
      if (req.headers.get("origin") !== origin) return failure();
      const sql = neon(databaseUrl());
      await sql`DELETE FROM aa_sessions WHERE token_hash = ${digest(read(req, session))}`;
      return redirect("/astrologer", [cookie(session, "", 0)]);
    }
    if (query.has("login")) {
      const verifier = random();
      const state = random();
      const target = query.get("from") === "dreams" ? "dreams" : "astrologer";
      const params = new URLSearchParams({ client_id: id, redirect_uri, state, scope: "openid",
        response_type: "code", code_challenge_method: "S256", code_challenge: digest(verifier) });
      return redirect("https://accounts.google.com/o/oauth2/v2/auth?" + params,
        [cookie(flow, [state, verifier, target].join("."), 600)]);
    }
    const [state, verifier, target] = read(req, flow).split(".");
    const code = query.get("code");
    if (!state || !verifier || !code || state !== query.get("state")) return failure();
    const exchange = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({ client_id: id, client_secret: secret, code, code_verifier: verifier,
        redirect_uri, grant_type: "authorization_code" }),
    });
    if (!exchange.ok) return failure();
    const result = await exchange.json() as { access_token?: string };
    if (!result.access_token) return failure();
    const user = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: "Bearer " + result.access_token }, signal: AbortSignal.timeout(10000),
    });
    if (!user.ok) return failure();
    const { sub } = await user.json() as { sub?: string };
    if (!sub || typeof sub !== "string") return failure();
    const token = random();
    const sql = neon(databaseUrl());
    await sql`CREATE TABLE IF NOT EXISTS aa_sessions (
      token_hash text PRIMARY KEY, member text NOT NULL, expires timestamptz NOT NULL)`;
    await sql`DELETE FROM aa_sessions WHERE expires <= now()`;
    await sql`INSERT INTO aa_sessions VALUES (${digest(token)}, ${digest("google:" + sub)}, now() + interval '7 days')`;
    return redirect(target === "dreams" ? "/dreams" : "/astrologer",
      [cookie(flow, "", 0), cookie(session, token, 604800)]);
  } catch {
    return failure();
  }
}
