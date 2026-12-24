import {json,clean,verifyPassword,createSession,sessionCookie,sameOrigin} from "../_auth.js";
export async function onRequestPost({request,env}) {
  if(!env.FETCHVET_DB) return json({error:"Sign-in is unavailable."},503);
  if(!sameOrigin(request)) return json({error:"Request origin is not allowed."},403);
  let body; try { body=await request.json(); } catch { return json({error:"Enter your username and password."},400); }
  const username=clean(body.username,32).toLowerCase(), password=typeof body.password==="string"?body.password:"";
  if(!/^[a-z0-9._-]{3,32}$/.test(username) || !password || password.length>128) return json({error:"Username or password is incorrect."},401);
  try {
    const user=await env.FETCHVET_DB.prepare("SELECT id,username,password_salt,password_hash,password_iterations,role,active FROM staff_users WHERE username=? COLLATE NOCASE LIMIT 1").bind(username).first();
    if(!user || !user.active || !await verifyPassword(password,user.password_salt,user.password_hash,user.password_iterations)) return json({error:"Username or password is incorrect."},401);
    const session=await createSession(env.FETCHVET_DB,user.id);
    return json({ok:true,user:{username:user.username,role:user.role}},200,{"set-cookie":sessionCookie(session.token)});
  } catch { return json({error:"Unable to sign in. Please try again."},503); }
}
