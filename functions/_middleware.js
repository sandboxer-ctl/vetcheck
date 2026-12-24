import {json,getCookie,digest} from "./api/_auth.js";
export async function onRequest({request,env,next}) {
  const url=new URL(request.url);
  const isStaffRead=request.method==="GET" && /^\/api\/whiteboard\/checkins(?:\/|$)/.test(url.pathname);
  const isClinicalApi=url.pathname.startsWith("/api/clinical/");
  if(!isStaffRead && !isClinicalApi) return next();
  if(!env.FETCHVET_DB) return json({error:"Staff authentication is not configured."},503);
  const token=getCookie(request,"fetchvet_session");
  if(!token) return json({error:"Please sign in with your clinic username and password."},401);
  try {
    const session=await env.FETCHVET_DB.prepare(
      "SELECT u.id,u.role,u.active FROM staff_sessions s JOIN staff_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?"
    ).bind(await digest(token),Date.now()).first();
    if(!session || !session.active || !["admin","staff"].includes(session.role)) return json({error:"Your session has expired. Please sign in again."},401);
    return next();
  } catch { return json({error:"Staff sign-in could not be verified."},503); }
}
