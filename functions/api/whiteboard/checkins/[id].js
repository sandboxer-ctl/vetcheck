const HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff"
};

export async function onRequestGet({ params, env }) {
  if (!env.FETCHVET_DB) return Response.json({ error: "Database binding is not configured." }, { status: 503, headers: HEADERS });
  const id = typeof params.id === "string" ? params.id : "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Check-in not found." }, { status: 404, headers: HEADERS });
  try {
    const record = await env.FETCHVET_DB.prepare(
      "SELECT id, pet_name, pet_type, breed, age_text, family_first_name, family_last_name, family_phone, family_email, mailing_address, contact_method, contact_value, cpr_status, cpr_record_json, communication_consent_json, submitted_at, status, pet_size, pet_haircoat, pet_color, family_pronouns, pet_gender, pet_fixed_status, vaccines_status, monthly_preventives, medical_conditions, current_medications, intake_source FROM checkins WHERE id = ?"
    ).bind(id).first();
    if (!record) return Response.json({ error: "Check-in not found." }, { status: 404, headers: HEADERS });
    return Response.json({
      checkin: {
        ...record,
        cpr_record: JSON.parse(record.cpr_record_json),
        communication_consent: JSON.parse(record.communication_consent_json)
      }
    }, { headers: HEADERS });
  } catch {
    return Response.json({ error: "Unable to load this check-in." }, { status: 500, headers: HEADERS });
  }
}
