const ACCESS_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff"
};
let cachedKeys = null;
let cachedKeysAt = 0;

function deny(status, error) {
  return new Response(JSON.stringify({ error }), { status, headers: ACCESS_HEADERS });
}

async function accessKeys(teamDomain) {
  if (cachedKeys && Date.now() - cachedKeysAt < 60 * 60 * 1000) return cachedKeys;
  const response = await fetch("https://" + teamDomain + "/cdn-cgi/access/certs", { cf: { cacheTtl: 3600 } });
  if (!response.ok) throw new Error("Access signing keys unavailable");
  const data = await response.json();
  cachedKeys = data.keys || [];
  cachedKeysAt = Date.now();
  return cachedKeys;
}

function decodePart(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const isStaffRead = request.method === "GET" && /^\/api\/whiteboard\/checkins(?:\/|$)/.test(url.pathname);
  if (!isStaffRead) return next();

  const teamDomain = (env.CF_ACCESS_TEAM_DOMAIN || "").trim().replace(/^https?:\/\//, "").replace(/\/$/, "");
  const audience = (env.CF_ACCESS_AUD || "").trim();
  if (!teamDomain || !audience) return deny(503, "Staff access is not configured. Whiteboard data is protected.");

  const assertion = request.headers.get("cf-access-jwt-assertion");
  if (!assertion) return deny(401, "Staff sign-in is required.");
  try {
    const parts = assertion.split(".");
    if (parts.length !== 3) return deny(401, "Staff sign-in could not be verified.");
    const header = JSON.parse(new TextDecoder().decode(decodePart(parts[0])));
    const claims = JSON.parse(new TextDecoder().decode(decodePart(parts[1])));
    if (header.alg !== "RS256" || !header.kid) return deny(401, "Staff sign-in could not be verified.");
    const issuer = "https://" + teamDomain;
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    const now = Math.floor(Date.now() / 1000);
    if (claims.iss !== issuer || !audiences.includes(audience) || !claims.exp || claims.exp <= now || (claims.nbf && claims.nbf > now)) {
      return deny(401, "Staff sign-in could not be verified.");
    }
    const key = (await accessKeys(teamDomain)).find(item => item.kid === header.kid);
    if (!key) return deny(401, "Staff sign-in could not be verified.");
    const publicKey = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      publicKey,
      decodePart(parts[2]),
      new TextEncoder().encode(parts[0] + "." + parts[1])
    );
    if (!valid || !claims.email) return deny(401, "Staff sign-in could not be verified.");
    return next();
  } catch {
    return deny(401, "Staff sign-in could not be verified.");
  }
}
