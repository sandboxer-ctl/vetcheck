import {json,getCookie,digest} from "../_auth.js";
export async function onRequestGet({request,env}) {
  const token=getCookie(request,"fetchvet_session");
  if(!token || !env.FETCHVET_DB) return json({authenticated:false},200);
  try {
    const user=await env.FETCHVET_DB.prepare("SELECT u.username,u.role,c.name AS clinic_name,c.email AS clinic_email FROM staff_sessions s JOIN staff_users u ON u.id=s.user_id JOIN clinics c ON c.id=u.clinic_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1").bind(await digest(token),Date.now()).first();
    return json(user?{authenticated:true,user}:{authenticated:false});
  } catch { return json({authenticated:false},503); }
}
