import {requireStaff,writeGuard,validId,appendClinicalEvent,json,clean} from "../../../_clinical.js";

const CATEGORIES=new Set(["medication","fluid","procedure","diagnostic","nursing","monitoring"]);
const STATUSES=new Set(["ordered","due","in-progress","completed","held","cancelled"]);

export async function onRequestPost({request,params,env}) {
  const auth=await requireStaff(request,env); if(auth.error) return auth.error;
  const body=await writeGuard(request); if(body instanceof Response) return body;
  const caseId=params.id||"";
  if(!validId(caseId)) return json({error:"Patient chart not found."},404);
  const category=clean(body.category,20), name=clean(body.name,160);
  if(!CATEGORIES.has(category)||!name) return json({error:"Choose an order category and enter an order name."},400);
  const now=new Date().toISOString();
  const dueAt=clean(body.dueAt,40), scheduledFor=clean(body.scheduledFor,40);
  if(dueAt && Number.isNaN(Date.parse(dueAt))) return json({error:"Enter a valid due date and time."},400);
  if(scheduledFor && Number.isNaN(Date.parse(scheduledFor))) return json({error:"Enter a valid scheduled date and time."},400);
  try {
    const clinicalCase=await env.FETCHVET_DB.prepare("SELECT id FROM clinical_cases WHERE id=?").bind(caseId).first();
    if(!clinicalCase) return json({error:"Patient chart not found."},404);
    const id=crypto.randomUUID();
    await env.FETCHVET_DB.prepare("INSERT INTO treatment_orders (id,case_id,category,name,instructions,dose,route,frequency,scheduled_for,status,due_at,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,'ordered',?,?,?,?)")
      .bind(id,caseId,category,name,clean(body.instructions,2000),clean(body.dose,120),clean(body.route,80),clean(body.frequency,120),scheduledFor,dueAt,auth.user.username,now,now).run();
    await appendClinicalEvent(env.FETCHVET_DB,caseId,"treatment_order_created",auth.user.username,{orderId:id,category,name});
    const order=await env.FETCHVET_DB.prepare("SELECT * FROM treatment_orders WHERE id=?").bind(id).first();
    return json({order},201);
  } catch { return json({error:"Treatment order could not be saved."},500); }
}
