import {requireStaff,writeGuard,json,clean} from "../clinical/_clinical.js";

export async function onRequestGet({ request, env }) {
  if (!env.FETCHVET_DB) return json({ error: "Database binding is not configured." }, 503);
  const url = new URL(request.url);
  const limit = Math.min(100, Math.max(1, Number.parseInt(url.searchParams.get("limit") || "50", 10) || 50));
  try {
    const result = await env.FETCHVET_DB.prepare(
      "SELECT c.id,c.pet_name,c.pet_type,c.intake_source,c.submitted_at,c.status,COALESCE(cc.patient_status,c.status) AS patient_status,COALESCE(cc.triage_level,'not-assigned') AS triage_level,COALESCE(cc.location,'') AS location,COALESCE(cc.assigned_dvm,'') AS assigned_dvm,(SELECT COUNT(*) FROM treatment_orders o WHERE o.case_id=cc.id AND o.status IN ('ordered','due','in-progress')) AS pending_orders FROM checkins c LEFT JOIN clinical_cases cc ON cc.checkin_id=c.id WHERE c.status IN ('checked-in','in-treatment') ORDER BY c.submitted_at DESC LIMIT ?"
    ).bind(limit).all();
    return json({ checkins: result.results || [] });
  } catch {
    return json({ error: "Unable to load the whiteboard." }, 500);
  }
}


export async function onRequestPost({request,env}) {
  const auth=await requireStaff(request,env);
  if(auth.error) return auth.error;
  const body=await writeGuard(request);
  if(body instanceof Response) return body;
  const petName=clean(body.petName,100);
  const requestedType=clean(body.petType,20);
  const petType=["dog","cat","other"].includes(requestedType)?requestedType:"unknown";
  const ageText=clean(body.ageText,100);
  const presentingConcern=clean(body.presentingConcern,2000);
  const isStat=body.stat===true;
  if(!petName) return json({error:"Pet name is required to create a basic intake."},400);
  if(isStat&&!["dog","cat","other"].includes(requestedType)) return json({error:"Species is required to create a STAT emergency."},400);
  const id=crypto.randomUUID();
  const caseId=crypto.randomUUID();
  const now=new Date().toISOString();
  const cprRecord=JSON.stringify({
    patient:{petName,petType},
    decision:"unsure",
    consentVersion:null,
    statement:"",
    recordedAt:now,
    method:"staff_quick_entry_not_client_consent"
  });
  try{
    const statements=[
      env.FETCHVET_DB.prepare("INSERT INTO checkins (id,pet_name,pet_type,age_text,family_first_name,family_last_name,contact_method,contact_value,cpr_status,cpr_record_json,communication_consent_json,submitted_at,submission_key,intake_source) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,petName,petType,ageText,"","","in-person","","unsure",cprRecord,"null",now,crypto.randomUUID(),isStat?"stat":"staff"),
      env.FETCHVET_DB.prepare("INSERT INTO clinical_cases (id,checkin_id,triage_level,patient_status,presenting_concern,created_at,updated_at) VALUES (?,?,?,?,?,?,?)")
        .bind(caseId,id,isStat?"immediate":"not-assigned","checked-in",presentingConcern,now,now),
      env.FETCHVET_DB.prepare("INSERT INTO checkin_events (id,checkin_id,event_type,event_at,actor_type,payload_json) VALUES (?,?,?,?, 'staff',?)")
        .bind(crypto.randomUUID(),id,isStat?"stat_emergency_created":"staff_quick_intake_created",now,JSON.stringify({createdBy:auth.user.username,stat:isStat,providedFields:["pet_name",...(petType!=="unknown"?["pet_type"]:[]),...(ageText?["age_text"]:[]),...(presentingConcern?["presenting_concern"]:[])]})),
      env.FETCHVET_DB.prepare("INSERT INTO clinical_events (id,case_id,event_type,event_at,actor,payload_json) VALUES (?,?, 'clinical_case_created',?,?,?)")
        .bind(crypto.randomUUID(),caseId,now,auth.user.username,JSON.stringify({source:isStat?"stat_emergency":"staff_quick_intake",changedFields:["pet_name","pet_type","age_text","presenting_concern"],triageLevel:isStat?"immediate":"not-assigned"}))
    ];
    await env.FETCHVET_DB.batch(statements);
    return json({id,caseId,submittedAt:now,status:"checked-in",intakeSource:isStat?"stat":"staff"},201);
  }catch{
    return json({error:"Basic intake could not be saved. Please retry or use the standard check-in."},500);
  }
}
