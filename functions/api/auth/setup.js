import {json,clean,hashPassword,createSession,sessionCookie,ITERATIONS,sameOrigin,b64} from "../_auth.js";
export async function onRequestPost({request,env}) {
  if(!env.FETCHVET_DB) return json({error:"Account setup is unavailable."},503);
  if(!sameOrigin(request)) return json({error:"Request origin is not allowed."},403);
  let body; try { body=await request.json(); } catch { return json({error:"Enter valid setup details."},400); }
  const clinicName=clean(body.clinicName,120), clinicEmail=clean(body.clinicEmail,254).toLowerCase();
  const username=clean(body.username,32).toLowerCase(), password=typeof body.password==="string"?body.password:"";
  if(!clinicName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clinicEmail)) return json({error:"Enter the clinic name and a valid clinic email."},400);
  if(!/^[a-z0-9._-]{3,32}$/.test(username)) return json({error:"Username must be 3–32 characters using letters, numbers, dots, underscores, or hyphens."},400);
  if(password.length<12 || password.length>128) return json({error:"Password must be at least 12 characters."},400);
  try {
    const exists=await env.FETCHVET_DB.prepare("SELECT id FROM staff_users WHERE role='admin' AND active=1 LIMIT 1").first();
    if(exists) return json({error:"Initial setup is already complete. Sign in instead."},409);
    const salt=b64(crypto.getRandomValues(new Uint8Array(16)));
    const passwordHash=await hashPassword(password,salt,ITERATIONS);
    const clinicId=crypto.randomUUID(), userId=crypto.randomUUID(), now=new Date().toISOString();
    await env.FETCHVET_DB.batch([
      env.FETCHVET_DB.prepare("INSERT INTO clinics (id,name,email,created_at) VALUES (?,?,?,?)").bind(clinicId,clinicName,clinicEmail,now),
      env.FETCHVET_DB.prepare("INSERT INTO staff_users (id,clinic_id,username,password_salt,password_hash,password_iterations,role,active,created_at) VALUES (?,?,?,?,?,?,'admin',1,?)").bind(userId,clinicId,username,salt,passwordHash,ITERATIONS,now)
    ]);
    const session=await createSession(env.FETCHVET_DB,userId);
    return json({ok:true,user:{username,role:"admin"},clinic:{name:clinicName,email:clinicEmail}},201,{"set-cookie":sessionCookie(session.token)});
  } catch { return json({error:"Initial account could not be created. If setup was already completed, sign in."},409); }
}
