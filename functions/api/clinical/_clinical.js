import {getCookie,digest,json,sameOrigin,clean} from "../_auth.js";

export async function requireStaff(request,env) {
  if(!env.FETCHVET_DB) return {error:json({error:"Clinical records are not configured."},503)};
  const token=getCookie(request,"fetchvet_session");
  if(!token) return {error:json({error:"Staff sign-in is required."},401)};
  try {
    const user=await env.FETCHVET_DB.prepare(
      "SELECT u.id,u.username,u.role FROM staff_sessions s JOIN staff_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1"
    ).bind(await digest(token),Date.now()).first();
    if(!user || !["admin","staff"].includes(user.role)) return {error:json({error:"Your staff session has expired."},401)};
    return {user};
  } catch { return {error:json({error:"Staff sign-in could not be verified."},503)}; }
}

export async function readJson(request,max=32000) {
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json") throw new Error("A JSON request is required.");
  const raw=await request.text();
  if(raw.length>max) throw new Error("The request is too large.");
  const body=JSON.parse(raw);
  if(!body || typeof body!=="object" || Array.isArray(body)) throw new Error("Invalid request.");
  return body;
}

export function validId(value) {
  return typeof value==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function writeGuard(request) {
  if(!sameOrigin(request)) return json({error:"Request origin is not allowed."},403);
  try { return await readJson(request); }
  catch(error) { return json({error:error.message||"Invalid request."},400); }
}

export async function appendClinicalEvent(db,caseId,eventType,actor,payload={}) {
  await db.prepare("INSERT INTO clinical_events (id,case_id,event_type,event_at,actor,payload_json) VALUES (?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),caseId,eventType,new Date().toISOString(),clean(actor,80),JSON.stringify(payload)).run();
}

export {json,clean};
