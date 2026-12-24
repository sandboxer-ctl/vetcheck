import {json} from "../_auth.js";
export async function onRequestGet({request,env}) {
  if(!env.FETCHVET_DB) return json({error:"Authentication storage is unavailable."},503);
  try {
    const row=await env.FETCHVET_DB.prepare("SELECT COUNT(*) AS count FROM staff_users WHERE role='admin'").first();
    const host=new URL(request.url).hostname;
    const testMode=env.FETCHVET_TEST_MODE==="true" && host.endsWith(".fetchvet-preview.pages.dev") && host!=="fetchvet-preview.pages.dev";
    return json({setupRequired:!row || row.count===0,setupEnabled:typeof env.FETCHVET_SETUP_CODE==="string" && env.FETCHVET_SETUP_CODE.length>=24,testMode});
  } catch { return json({error:"Unable to check account setup."},503); }
}
