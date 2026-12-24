export async function onRequestGet({ request, env }) {
  if (!env.FETCHVET_DB) return json({ error: "Database binding is not configured." }, 503);
  const url = new URL(request.url);
  const limit = Math.min(100, Math.max(1, Number.parseInt(url.searchParams.get("limit") || "50", 10) || 50));
  try {
    const result = await env.FETCHVET_DB.prepare(
      "SELECT id, pet_name, pet_type, submitted_at, status FROM checkins WHERE status IN ('checked-in', 'in-treatment') ORDER BY submitted_at DESC LIMIT ?"
    ).bind(limit).all();
    return json({ checkins: result.results || [] });
  } catch {
    return json({ error: "Unable to load the whiteboard." }, 500);
  }
}
