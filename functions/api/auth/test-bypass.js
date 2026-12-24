import {json,clean,hashPassword,createSession,sessionCookie,ITERATIONS,b64,sameOrigin} from "../_auth.js";

export async function onRequestPost({request,env}) {
  const host=new URL(request.url).hostname;
  if(env.FETCHVET_TEST_MODE!=="true" || !host.endsWith(".fetchvet-preview.pages.dev") || host==="fetchvet-preview.pages.dev") {
    return json({error:"Preview test access is disabled."},404);
  }
  if(!sameOrigin(request)) return json({error:"Request origin is not allowed."},403);
  let body; try { body=await request.json(); } catch { return json({error:"Enter the clinic test code."},400); }
  if(clean(body.clinicName,120)!=="091811") return json({error:"The clinic test code is invalid."},403);
  if(!env.FETCHVET_DB) return json({error:"Test database is unavailable."},503);
  try {
    const clinic=await env.FETCHVET_DB.prepare("SELECT id,name,email FROM clinics WHERE id='primary'").first();
    if(clinic && clinic.name!=="091811") return json({error:"Test access is blocked because this preview database contains a non-test clinic."},409);
    if(!clinic) await env.FETCHVET_DB.prepare("INSERT INTO clinics (id,name,email,created_at) VALUES ('primary','091811','testing@fetchvet.invalid',?)").bind(new Date().toISOString()).run();
    let admin=await env.FETCHVET_DB.prepare("SELECT id,username FROM staff_users WHERE clinic_id='primary' AND role='admin' LIMIT 1").first();
    if(admin) await env.FETCHVET_DB.prepare("UPDATE staff_users SET active=1 WHERE id=?").bind(admin.id).run();
    if(!admin) {
      const userId=crypto.randomUUID(), username="preview-test-"+crypto.randomUUID().slice(0,8);
      const salt=b64(crypto.getRandomValues(new Uint8Array(16)));
      const randomPassword=b64(crypto.getRandomValues(new Uint8Array(32)));
      const passwordHash=await hashPassword(randomPassword,salt,ITERATIONS);
      await env.FETCHVET_DB.prepare("INSERT INTO staff_users (id,clinic_id,username,password_salt,password_hash,password_iterations,role,active,created_at) VALUES (?,'primary',?,?,?,?,'admin',1,?)")
        .bind(userId,username,salt,passwordHash,ITERATIONS,new Date().toISOString()).run();
      admin={id:userId,username};
    }
    const session=await createSession(env.FETCHVET_DB,admin.id);
    return json({ok:true,testMode:true,user:{username:admin.username,role:"admin",clinic_name:"091811",clinic_email:clinic?.email || "testing@fetchvet.invalid"}},200,{"set-cookie":sessionCookie(session.token)});
  } catch(error) { console.error("Preview test access failed.",error); return json({error:"Preview test access could not be created."},503); }
}
