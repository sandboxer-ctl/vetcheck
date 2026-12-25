const ITERATIONS = 600000;
const encoder = new TextEncoder();
export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: {
    "content-type":"application/json; charset=utf-8",
    "cache-control":"no-store",
    "x-content-type-options":"nosniff",
    ...extra
  }});
}
export function clean(value, max=120) {
  return typeof value === "string" ? value.trim().slice(0,max) : "";
}
export function b64(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
export function unb64(value) {
  const s=value.replace(/-/g,"+").replace(/_/g,"/");
  return Uint8Array.from(atob(s.padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0));
}
export async function digest(value) {
  return b64(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}
export async function hashPassword(password, salt, iterations=ITERATIONS) {
  const key=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:unb64(salt),iterations,hash:"SHA-256"},key,256);
  return b64(bits);
}
export async function verifyPassword(password, salt, expected, iterations) {
  const actual=await hashPassword(password,salt,iterations);
  const a=encoder.encode(actual), b=encoder.encode(expected);
  if(a.length!==b.length) return false;
  let diff=0; for(let i=0;i<a.length;i++) diff|=a[i]^b[i];
  return diff===0;
}
export async function createSession(db,userId) {
  const token=b64(crypto.getRandomValues(new Uint8Array(32)));
  const now=Date.now(), expires=now+12*60*60*1000;
  await db.prepare("INSERT INTO staff_sessions (token_hash,user_id,expires_at,created_at,last_activity_at) VALUES (?,?,?,?,?)")
    .bind(await digest(token),userId,expires,now,now).run();
  return {token,expires};
}
export function sessionCookie(token, maxAge=43200) {
  return "fetchvet_session="+token+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+maxAge;
}
export function getCookie(request,name) {
  const all=request.headers.get("cookie")||"";
  const match=all.split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="));
  return match ? match.slice(name.length+1) : "";
}
export function sameOrigin(request) {
  const origin=request.headers.get("origin");
  return !!origin && origin===new URL(request.url).origin;
}
export { ITERATIONS };
