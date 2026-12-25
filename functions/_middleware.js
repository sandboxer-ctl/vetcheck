import {json,getCookie,digest} from "./api/_auth.js";
const IDLE_MS=300000;
export async function onRequest({request,env,next}) {
 const url=new URL(request.url),isStaffRoute=/^\/api\/whiteboard\/checkins(?:\/|$)/.test(url.pathname),isClinicalApi=url.pathname.startsWith("/api/clinical/");
 if(!isStaffRoute&&!isClinicalApi)return next();if(!env.FETCHVET_DB)return json({error:"Staff authentication is not configured."},503);
 const token=getCookie(request,"fetchvet_session");if(!token)return json({error:"Please sign in with your clinic username and password."},401);
 try{const now=Date.now(),hash=await digest(token),s=await env.FETCHVET_DB.prepare("SELECT s.last_activity_at,u.role,u.active FROM staff_sessions s JOIN staff_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?").bind(hash,now).first();
 if(!s||!s.active||!["admin","staff"].includes(s.role))return json({error:"Your session has expired. Please sign in again."},401);
 if(now-s.last_activity_at>IDLE_MS){await env.FETCHVET_DB.prepare("DELETE FROM staff_sessions WHERE token_hash=?").bind(hash).run();return json({error:"Your session expired after 5 minutes of inactivity."},401,{"set-cookie":"fetchvet_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"});}
 await env.FETCHVET_DB.prepare("UPDATE staff_sessions SET last_activity_at=? WHERE token_hash=?").bind(now,hash).run();return next();
 }catch{return json({error:"Staff sign-in could not be verified."},503);}
}