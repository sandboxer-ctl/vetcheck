import {json} from "../_auth.js";
export async function onRequestGet({env}) {
  if(!env.FETCHVET_DB) return json({error:"Authentication storage is unavailable."},503);
  try {
    const row=await env.FETCHVET_DB.prepare("SELECT COUNT(*) AS count FROM staff_users WHERE role='admin' AND active=1").first();
    return json({setupRequired:!row || row.count===0});
  } catch { return json({error:"Unable to check account setup."},503); }
}
