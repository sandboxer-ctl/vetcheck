import {json,getCookie,digest,sameOrigin} from "../_auth.js";
export async function onRequestPost({request,env}) {
  if(!sameOrigin(request)) return json({error:"Request origin is not allowed."},403);
  const token=getCookie(request,"fetchvet_session");
  if(token && env.FETCHVET_DB) { try { await env.FETCHVET_DB.prepare("DELETE FROM staff_sessions WHERE token_hash=?").bind(await digest(token)).run(); } catch {} }
  return json({ok:true},200,{"set-cookie":"fetchvet_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"});
}
