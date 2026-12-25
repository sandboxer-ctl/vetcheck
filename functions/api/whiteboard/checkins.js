import {json} from "../_auth.js";

export async function onRequestGet({ request, env }) {
  if (!env.FETCHVET_DB) return json({ error: "Database binding is not configured." }, 503);
  const url = new URL(request.url);
  const limit = Math.min(100, Math.max(1, Number.parseInt(url.searchParams.get("limit") || "50", 10) || 50));
  try {
    const result = await env.FETCHVET_DB.prepare(
      "SELECT c.id,c.pet_name,c.pet_type,c.submitted_at,c.status,COALESCE(cc.patient_status,c.status) AS patient_status,COALESCE(cc.triage_level,'not-assigned') AS triage_level,COALESCE(cc.location,'') AS location,COALESCE(cc.assigned_dvm,'') AS assigned_dvm,(SELECT COUNT(*) FROM treatment_orders o WHERE o.case_id=cc.id AND o.status IN ('ordered','due','in-progress')) AS pending_orders FROM checkins c LEFT JOIN clinical_cases cc ON cc.checkin_id=c.id WHERE c.status IN ('checked-in','in-treatment') ORDER BY c.submitted_at DESC LIMIT ?"
    ).bind(limit).all();
    return json({ checkins: result.results || [] });
  } catch {
    return json({ error: "Unable to load the whiteboard." }, 500);
  }
}
