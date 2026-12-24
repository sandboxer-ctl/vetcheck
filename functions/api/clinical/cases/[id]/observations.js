import {requireStaff,writeGuard,validId,appendClinicalEvent,json,clean} from "../../../_clinical.js";

const KINDS=new Set(["vital","exam","note","diagnostic-result","handoff"]);

export async function onRequestPost({request,params,env}) {
  const auth=await requireStaff(request,env); if(auth.error) return auth.error;
  const body=await writeGuard(request); if(body instanceof Response) return body;
  const caseId=params.id||"";
  if(!validId(caseId)) return json({error:"Patient chart not found."},404);
  const kind=clean(body.kind,24), label=clean(body.label,120), value=clean(body.value,1000);
  if(!KINDS.has(kind)||!label||!value) return json({error:"Choose an observation type and enter its label and value."},400);
  const now=new Date().toISOString();
  try {
    const exists=await env.FETCHVET_DB.prepare("SELECT id FROM clinical_cases WHERE id=?").bind(caseId).first();
    if(!exists) return json({error:"Patient chart not found."},404);
    const id=crypto.randomUUID();
    await env.FETCHVET_DB.prepare("INSERT INTO clinical_observations (id,case_id,kind,label,value,unit,notes,recorded_at,recorded_by) VALUES (?,?,?,?,?,?,?,?,?)")
      .bind(id,caseId,kind,label,value,clean(body.unit,40),clean(body.notes,2000),clean(body.recordedAt,40)||now,auth.user.username).run();
    await appendClinicalEvent(env.FETCHVET_DB,caseId,"clinical_observation_recorded",auth.user.username,{observationId:id,kind,label});
    const observation=await env.FETCHVET_DB.prepare("SELECT * FROM clinical_observations WHERE id=?").bind(id).first();
    return json({observation},201);
  } catch { return json({error:"Clinical observation could not be saved."},500); }
}
