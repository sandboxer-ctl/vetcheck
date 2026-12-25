const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function clean(value, max = 250) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function validEmail(value) {
  return !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function validPhone(value) {
  return !value || /^[0-9+().\-\s]{7,24}$/.test(value);
}

export async function onRequestPost({ request, env }) {
  if (!env.FETCHVET_DB) return json({ error: "Online check-in is not configured yet." }, 503);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "A JSON request is required." }, 415);
  }
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return json({ error: "Request origin is not allowed." }, 403);

  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > 12000) return json({ error: "Check-in is too large." }, 413);

  let body;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 12000) return json({ error: "Check-in is too large." }, 413);
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: "Check-in details could not be read." }, 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid check-in." }, 400);
  if (clean(body.website, 200)) return json({ error: "Invalid check-in." }, 400);

  const submissionKey = clean(body.submissionKey, 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionKey)) return json({ error: "Check-in session is invalid. Please review and submit again." }, 400);

  const petName = clean(body.petName, 100);
  const petType = clean(body.petType, 80);
  const familyFirstName = clean(body.familyFirstName, 100);
  const familyLastName = clean(body.familyLastName, 100);
  const familyPhone = clean(body.familyPhone, 30);
  const familyEmail = clean(body.familyEmail, 254);
  const familyPronouns = clean(body.familyPronouns, 80);
  const petSize = clean(body.petSize, 40);
  const petHaircoat = clean(body.petHaircoat, 40);
  const petColor = clean(body.petColor, 80);
  const petGender = clean(body.petGender, 20);
  const petFixedStatus = clean(body.petFixedStatus, 20);
  const vaccinesStatus = clean(body.vaccinesStatus, 20);
  const monthlyPreventives = clean(body.monthlyPreventives, 20);
  const medicalConditions = clean(body.medicalConditions, 2000);
  const currentMedications = clean(body.currentMedications, 2000);
  const mailingAddress = clean(body.mailingAddress, 300);
  const contactMethod = clean(body.contactMethod, 20);
  const contactValue = clean(body.contactValue, 254);
  const cprStatus = clean(body.cprStatus, 20);
  const cprRecord = body.cprRecord && typeof body.cprRecord === "object" ? body.cprRecord : null;
  const communicationConsent = body.communicationConsent && typeof body.communicationConsent === "object" ? body.communicationConsent : null;

  if (!petName || !petType || !clean(body.ageText, 100) || !familyFirstName || !familyLastName || !familyPhone || !mailingAddress) return json({ error: "Pet and required family contact details are required." }, 400);
  if (!["phone", "email", "in-person"].includes(contactMethod)) return json({ error: "Choose a valid check-in contact method." }, 400);
  if (contactMethod !== "in-person" && !contactValue) return json({ error: "Contact information is required." }, 400);
  if (contactMethod === "phone" && !validPhone(contactValue)) return json({ error: "Enter a valid phone number." }, 400);
  if (contactMethod === "email" && !validEmail(contactValue)) return json({ error: "Enter a valid email address." }, 400);
  if (!validPhone(familyPhone) || !validEmail(familyEmail)) return json({ error: "Family contact information is invalid." }, 400);
  if (!["yes", "no", "unsure"].includes(cprStatus) || !cprRecord) return json({ error: "A confirmed CPR decision is required." }, 400);
  const cprDecision = clean(cprRecord.decision, 20);
  const expectedDecision = cprStatus === "no" ? "DNR" : cprStatus;
  if (cprDecision !== expectedDecision) return json({ error: "CPR decision details do not match the selected status." }, 400);

  try {
    const existing = await env.FETCHVET_DB.prepare("SELECT id, submitted_at, status FROM checkins WHERE submission_key = ?").bind(submissionKey).first();
    if (existing) return json({ id: existing.id, submittedAt: existing.submitted_at, status: existing.status, duplicate: true }, 200);
  } catch {
    return json({ error: "Check-in could not be checked for a previous submission." }, 500);
  }

  const remoteAddress = request.headers.get("cf-connecting-ip") || "unknown";
  const salt = env.INTAKE_RATE_LIMIT_SALT;
  if (!salt) return json({ error: "Online check-in security is not configured." }, 503);
  const ipHash = await sha256(salt + ":" + remoteAddress);
  const now = Date.now();
  const cutoff = now - 15 * 60 * 1000;
  try {
    const rate = await env.FETCHVET_DB.prepare(
      "INSERT INTO intake_rate_limits (ip_hash, window_started_at, request_count) VALUES (?, ?, 1) ON CONFLICT(ip_hash) DO UPDATE SET window_started_at = CASE WHEN window_started_at <= ? THEN ? ELSE window_started_at END, request_count = CASE WHEN window_started_at <= ? THEN 1 ELSE request_count + 1 END RETURNING request_count"
    ).bind(ipHash, now, cutoff, now, cutoff).first();
    if (!rate || rate.request_count > 20) return json({ error: "Too many check-in attempts. Please wait a few minutes or ask the front desk for help." }, 429);
    await env.FETCHVET_DB.prepare("DELETE FROM intake_rate_limits WHERE window_started_at < ?").bind(now - 24 * 60 * 60 * 1000).run();

    const id = crypto.randomUUID();
    const submittedAt = new Date(now).toISOString();
    const cprStatements = {
      yes: "by choosing yes, you agree that you understand the risks of CPR. you also agree that the veterinarian in charge of your pet’s care has the right to deny or end life-saving interventions as they see fit. your pet’s care team will begin CPR if you choose yes, then your veterinarian will talk you through the next recommended steps.",
      DNR: "by choosing yes, you confirm that you do not want CPR started if your pet experiences cardiac or respiratory arrest. you understand that your pet’s care team will not begin CPR, and that you may discuss or change this decision with a member of your pet’s care team."
    };
    const cprJson = JSON.stringify({
      patient: { petName, petType },
      decision: cprDecision,
      consentVersion: "cpr-v1-2026-12-24",
      statement: cprStatements[cprDecision] || "",
      recordedAt: submittedAt,
      method: cprDecision === "unsure" ? "client_unsure_selection" : "client_modal_confirmation"
    });
    const consentJson = JSON.stringify(communicationConsent ? {
      channels: {
        phone: communicationConsent.channels?.phone === true,
        email: communicationConsent.channels?.email === true
      },
      purpose: clean(communicationConsent.purpose, 200),
      decision: ["consented", "declined"].includes(clean(communicationConsent.decision, 20)) ? clean(communicationConsent.decision, 20) : "declined",
      recordedAt: clean(communicationConsent.recordedAt, 40),
      method: clean(communicationConsent.method, 100)
    } : null);
    const insert = env.FETCHVET_DB.prepare(
      "INSERT INTO checkins (id, pet_name, pet_type, breed, age_text, family_first_name, family_last_name, family_phone, family_email, mailing_address, contact_method, contact_value, cpr_status, cpr_record_json, communication_consent_json, submitted_at, pet_size, pet_haircoat, pet_color, family_pronouns, submission_key, pet_gender, pet_fixed_status, vaccines_status, monthly_preventives, medical_conditions, current_medications) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).bind(
      id, petName, petType, clean(body.breed, 120), clean(body.ageText, 100),
      familyFirstName, familyLastName, familyPhone, familyEmail, mailingAddress,
      contactMethod, contactValue, cprStatus, cprJson, consentJson, submittedAt,
      petSize, petHaircoat, petColor, familyPronouns, submissionKey, petGender, petFixedStatus
    );
    const event = env.FETCHVET_DB.prepare(
      "INSERT INTO checkin_events (id, checkin_id, event_type, event_at, actor_type, payload_json) VALUES (?, ?, 'checkin_submitted', ?, 'client', ?)"
    ).bind(crypto.randomUUID(), id, submittedAt, JSON.stringify({ contactMethod, cprStatus }));
    await env.FETCHVET_DB.batch([insert, event]);
    return json({ id, submittedAt, status: "checked-in" }, 201);
  } catch {
    return json({ error: "Check-in could not be saved. Please ask the front desk for help." }, 500);
  }
}
