import {requireStaff,writeGuard,validId,appendClinicalEvent,json,clean} from "../../_clinical.js";
const STATUSES=new Set(["ordered","due","in-progress","completed","held","cancelled"]);

export async function onRequestPatch({request,params,env}) {
  const auth=await requireStaff(request,env); if(auth.error) return auth.error;
  const body=await writeGuard(request); if(body instanceof Response) return body;
  const id=params.id||"", status=clean(body.status,20);
  if(!validId(id)) return json({error:"Treatment order not found."},404);
  if(!STATUSES.has(status)) return json({error:"Choose a valid treatment status."},400);
  const now=new Date().toISOString();
  try {
    const order=await env.FETCHVET_DB.prepare("SELECT id,case_id,status FROM treatment_orders WHERE id=?").bind(id).first();
    if(!order) return json({error:"Treatment order not found."},404);
    await env.FETCHVET_DB.prepare("UPDATE treatment_orders SET status=?,completed_at=?,updated_at=? WHERE id=?")
      .bind(status,status==="completed"?now:"",now,id).run();
    await appendClinicalEvent(env.FETCHVET_DB,order.case_id,"treatment_order_status_changed",auth.user.username,{orderId:id,from:order.status,to:status});
    const updated=await env.FETCHVET_DB.prepare("SELECT * FROM treatment_orders WHERE id=?").bind(id).first();
    return json({order:updated});
  } catch { return json({error:"Treatment status could not be updated."},500); }
}
