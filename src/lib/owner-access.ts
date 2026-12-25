const KEY = "aa.ownerCode";

/** The owner's code stays in this browser. The server alone decides whether it is right. */
export function savedOwnerCode() {
  try { return window.localStorage.getItem(KEY) ?? ""; } catch { return ""; }
}
export function saveOwnerCode(code: string) {
  if (code) window.localStorage.setItem(KEY, code);
  else window.localStorage.removeItem(KEY);
}

/** Sent as a header, never in the address, so it stays out of history and access logs. */
export function ownerHeaders(code = savedOwnerCode()): Record<string, string> {
  return code ? { "x-owner-code": encodeURIComponent(code) } : {};
}

/** Asks the server about a code. Throws if the server cannot be reached. */
export async function checkOwnerCode(code: string) {
  const res = await fetch("/api/astrologer", { headers: ownerHeaders(code) });
  if (!res.ok) throw new Error("Could not check the code just now.");
  return ((await res.json()) as { owner?: unknown }).owner === true;
}
