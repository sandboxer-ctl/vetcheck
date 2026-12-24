import {json,clean,verifyPassword,createSession,sessionCookie,sameOrigin,digest} from "../_auth.js";
export async function onRequestPost({request,env}) {
  if(!env.FETCHVET_DB) return json({error:"Sign-in is unavailable."},503);
  if(!sameOrigin(request)) return json({error:"Request origin is not allowed."},403);
  let body; try { body=await request.json(); } catch { return json({error:"Enter your username and password."},400); }
  const username=clean(body.username,32).toLowerCase(), password=typeof body.password==="string"?body.password:"";
  if(!/^[a-z0-9._-]{3,32}$/.test(username) || !password || password.length>128) return json({error:"Username or password is incorrect."},401);
  const rateSalt=env.INTAKE_RATE_LIMIT_SALT;
  if(!rateSalt) return json({error:"Sign-in security is not configured."},503);
  const ip=request.headers.get("cf-connecting-ip")||"unknown";
  const now=Date.now(), cutoff=now-15*60*1000;
  try {
    const keys=await Promise.all([digest(rateSalt+":login-user:"+username),digest(rateSalt+":login-ip:"+ip)]);
    const attempts=await Promise.all(keys.map(key=>env.FETCHVET_DB.prepare(
      "INSERT INTO staff_login_attempts (attempt_key,window_started_at,attempt_count) VALUES (?,?,1) ON CONFLICT(attempt_key) DO UPDATE SET window_started_at=CASE WHEN window_started_at<=? THEN ? ELSE window_started_at END, attempt_count=CASE WHEN window_started_at<=? THEN 1 ELSE attempt_count+1 END RETURNING attempt_count"
    ).bind(key,now,cutoff,now,cutoff).first()));
    if(attempts.some(row=>!row || row.attempt_count>10)) return json({error:"Too many sign-in attempts. Wait 15 minutes and try again."},429);
    await env.FETCHVET_DB.prepare("DELETE FROM staff_login_attempts WHERE window_started_at<?").bind(now-24*60*60*1000).run();
    const user=await env.FETCHVET_DB.prepare("SELECT id,username,password_salt,password_hash,password_iterations,role,active FROM staff_users WHERE username=? COLLATE NOCASE LIMIT 1").bind(username).first();
    if(!user || !user.active || !await verifyPassword(password,user.password_salt,user.password_hash,user.password_iterations)) return json({error:"Username or password is incorrect."},401);
    const session=await createSession(env.FETCHVET_DB,user.id);
    return json({ok:true,user:{username:user.username,role:user.role}},200,{"set-cookie":sessionCookie(session.token)});
  } catch { return json({error:"Unable to sign in. Please try again."},503); }
}
