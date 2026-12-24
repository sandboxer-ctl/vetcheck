import {requireStaff,writeGuard,validId,appendClinicalEvent,json,clean} from "../_clinical.js";

const TRIAGE=new Set(["not-assigned","immediate","emergent","urgent","standard","non-urgent"]);
const STATUS=new Set(["checked-in","triage","exam","in-treatment","monitoring","ready-for-discharge","discharged"]);

export async function onRequestGet({request,params,env}) {
  const auth=await requireStaff(request,env); if(auth.error) return auth.error;
  const checkinId=params.id||"";
  if(!validId(checkinId)) return json({error:"Patient record not found."},404);
  try {
    const checkin=await env.FETCHVET_DB.prepare("SELECT id,pet_name,pet_type,breed,age_text,pet_gender,pet_fixed_status,pet_size,pet_haircoat,pet_color,family_first_name,family_last_name,family_phone,family_email,mailing_address,cpr_status,cpr_record_json,submitted_at,status FROM checkins WHERE id=?").bind(checkinId).first();
    if(!checkin) return json({error:"Patient record not found."},404);
    const clinicalCase=await env.FETCHVET_DB.prepare("SELECT * FROM clinical_cases WHERE checkin_id=?").bind(checkinId).first();
    if(!clinicalCase) return json({checkin,clinicalCase:null,observations:[],orders:[],events:[]});
    const [observations,orders,events]=await Promise.all([
      env.FETCHVET_DB.prepare("SELECT * FROM clinical_observations WHERE case_id=? ORDER BY recorded_at DESC LIMIT 100").bind(clinicalCase.id).all(),
      env.FETCHVET_DB.prepare("SELECT * FROM treatment_orders WHERE case_id=? ORDER BY CASE status WHEN 'due' THEN 0 WHEN 'in-progress' THEN 1 WHEN 'ordered' THEN 2 ELSE 3 END, COALESCE(NULLIF(due_at,''),scheduled_for),created_at DESC LIMIT 200").bind(clinicalCase.id).all(),
      env.FETCHVET_DB.prepare("SELECT event_type,event_at,actor,payload_json FROM clinical_events WHERE case_id=? ORDER BY event_at DESC LIMIT 50").bind(clinicalCase.id).all()
    ]);
    return json({checkin,clinicalCase,observations:observations.results||[],orders:orders.results||[],events:events.results||[]});
  } catch { return json({error:"Clinical chart could not be loaded."},500); }
}

export async function onRequestPost({request,params,env}) {
  const auth=await requireStaff(request,env); if(auth.error) return auth.error;
  const body=await writeGuard(request); if(body instanceof Response) return body;
  const checkinId=params.id||"";
  if(!validId(checkinId)) return json({error:"Patient record not found."},404);
  const triage=body.triageLevel===undefined?null:clean(body.triageLevel,20);
  const status=body.patientStatus===undefined?null:clean(body.patientStatus,30);
  if(triage!==null&&!TRIAGE.has(triage)) return json({error:"Choose a valid triage level."},400);
  if(status!==null&&!STATUS.has(status)) return json({error:"Choose a valid patient status."},400);
  const fields={
    location:clean(body.location,100),
    presenting_concern:clean(body.presentingConcern,2000),
    weight_value:clean(body.weightValue,30),
    weight_unit:["kg","lb"].includes(clean(body.weightUnit,4))?clean(body.weightUnit,4):"kg",
    allergies:clean(body.allergies,2000),
    current_medications:clean(body.currentMedications,2000),
    medical_history:clean(body.medicalHistory,3000),
    assessment:clean(body.assessment,5000),
    plan:clean(body.plan,5000),
    assigned_dvm:clean(body.assignedDvm,120),
    primary_caretaker:clean(body.primaryCaretaker,120)
  };
  if(fields.weight_value && (!/^\\d+(?:\\.\\d{1,3})?$/.test(fields.weight_value) || Number(fields.weight_value)<=0)) return json({error:"Enter a positive weight using numbers only."},400);
  const now=new Date().toISOString();
  try {
    const exists=await env.FETCHVET_DB.prepare("SELECT id FROM checkins WHERE id=?").bind(checkinId).first();
    if(!exists) return json({error:"Patient record not found."},404);
    let clinicalCase=await env.FETCHVET_DB.prepare("SELECT * FROM clinical_cases WHERE checkin_id=?").bind(checkinId).first();
    if(!clinicalCase) {
      const id=crypto.randomUUID();
      await env.FETCHVET_DB.prepare("INSERT INTO clinical_cases (id,checkin_id,triage_level,patient_status,location,presenting_concern,weight_value,weight_unit,allergies,current_medications,medical_history,assessment,plan,assigned_dvm,primary_caretaker,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id,checkinId,triage||"not-assigned",status||"checked-in",fields.location,fields.presenting_concern,fields.weight_value,fields.weight_unit,fields.allergies,fields.current_medications,fields.medical_history,fields.assessment,fields.plan,fields.assigned_dvm,fields.primary_caretaker,now,now).run();
      clinicalCase=await env.FETCHVET_DB.prepare("SELECT * FROM clinical_cases WHERE id=?").bind(id).first();
      await appendClinicalEvent(env.FETCHVET_DB,id,"clinical_case_created",auth.user.username,{changedFields:Object.keys(fields)});
    } else {
      const next={...fields,triage_level:triage||clinicalCase.triage_level,patient_status:status||clinicalCase.patient_status};
      const changedFields=Object.keys(fields).filter(key=>String(fields[key]??"")!==String(clinicalCase[key]??""));
      if(next.triage_level!==clinicalCase.triage_level) changedFields.push("triage_level");
      if(next.patient_status!==clinicalCase.patient_status) changedFields.push("patient_status");
      await env.FETCHVET_DB.prepare("UPDATE clinical_cases SET triage_level=?,patient_status=?,location=?,presenting_concern=?,weight_value=?,weight_unit=?,allergies=?,current_medications=?,medical_history=?,assessment=?,plan=?,assigned_dvm=?,primary_caretaker=?,updated_at=? WHERE id=?")
        .bind(next.triage_level,next.patient_status,next.location,next.presenting_concern,next.weight_value,next.weight_unit,next.allergies,next.current_medications,next.medical_history,next.assessment,next.plan,next.assigned_dvm,next.primary_caretaker,now,clinicalCase.id).run();
      clinicalCase=await env.FETCHVET_DB.prepare("SELECT * FROM clinical_cases WHERE id=?").bind(clinicalCase.id).first();
      await appendClinicalEvent(env.FETCHVET_DB,clinicalCase.id,"clinical_case_updated",auth.user.username,{changedFields,triageLevel:next.triage_level,patientStatus:next.patient_status});
    }
    if(clinicalCase.patient_status==="in-treatment") await env.FETCHVET_DB.prepare("UPDATE checkins SET status='in-treatment' WHERE id=? AND status='checked-in'").bind(checkinId).run();
    if(clinicalCase.patient_status==="discharged") await env.FETCHVET_DB.prepare("UPDATE checkins SET status='discharged' WHERE id=?").bind(checkinId).run();
    return json({clinicalCase},200);
  } catch { return json({error:"Clinical chart could not be saved."},500); }
}
