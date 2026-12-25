import {json,getCookie,digest,sameOrigin} from "../_auth.js";
const IDLE_MS=300000;
export async function onRequestPost({request,env}) {
 if(!sameOrigin(request))return json({error:"Request origin is not allowed."},403);const token=getCookie(request,"fetchvet_session");if(!token||!env.FETCHVET_DB)return json({authenticated:false},401);
 try{const hash=await digest(token),now=Date.now(),s=await env.FETCHVET_DB.prepare("SELECT last_activity_at FROM staff_sessions WHERE token_hash=? AND expires_at>?").bind(hash,now).first();
 if(!s||now-s.last_activity_at>IDLE_MS){await env.FETCHVET_DB.prepare("DELETE FROM staff_sessions WHERE token_hash=?").bind(hash).run();return json({authenticated:false},401,{"set-cookie":"fetchvet_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"});}
 await env.FETCHVET_DB.prepare("UPDATE staff_sessions SET last_activity_at=? WHERE token_hash=?").bind(now,hash).run();return json({authenticated:true});
 }catch{return json({error:"Unable to refresh the staff session."},503);}
}