import {json,getCookie,digest} from "../_auth.js";
const IDLE_MS=300000;
export async function onRequestGet({request,env}) {
 const token=getCookie(request,"fetchvet_session");if(!token||!env.FETCHVET_DB)return json({authenticated:false},200);
 try{const hash=await digest(token),now=Date.now(),s=await env.FETCHVET_DB.prepare("SELECT s.last_activity_at,u.username,u.role,c.name AS clinic_name,c.email AS clinic_email FROM staff_sessions s JOIN staff_users u ON u.id=s.user_id JOIN clinics c ON c.id=u.clinic_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1").bind(hash,now).first();
 if(!s)return json({authenticated:false});if(now-s.last_activity_at>IDLE_MS){await env.FETCHVET_DB.prepare("DELETE FROM staff_sessions WHERE token_hash=?").bind(hash).run();return json({authenticated:false},200,{"set-cookie":"fetchvet_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"});}
 const {last_activity_at,...user}=s;return json({authenticated:true,user});
 }catch{return json({authenticated:false},503);}
}