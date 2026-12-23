import {manageUsers} from "./users.ts";
// No anonymous admin operations. Authenticate against Supabase Auth on
// each request and read the role from server-managed app_metadata only.
const origins = new Set(["https://sajinct.github.io", "http://127.0.0.1:3000", "http://localhost:3000"]);
Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (!origins.has(origin)) return new Response(null, {status:403});
  const headers = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "content-type, authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  };
  const send = (body:unknown,status=200) => Response.json(body,{headers,status});
  if (req.method === "OPTIONS") return new Response(null,{headers});
  if (req.method !== "POST" || req.headers.get("content-type") !== "application/json")
    return send({error:"Invalid request."},400);

  const authorization = req.headers.get("authorization");
  const denied = () => send({error:"Please sign in again."},401);
  if (!authorization?.startsWith("Bearer ")) return denied();
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!key || !url) return send({error:"Admin service unavailable."},503);
  try {
    const identity = await fetch(url+"/auth/v1/user",{
      headers:{apikey:key, Authorization:authorization}
    });
    if (!identity.ok) return denied();
    const user = await identity.json();
    if (!user.id || !user.email_confirmed_at || user.is_anonymous ||
        user.app_metadata?.macyans_admin !== true)
      return send({error:"This account does not have admin access."},403);

    const body = await req.json().catch(()=>null);
    if(typeof body?.action==="string" && body.action.startsWith("users.")){
      return await manageUsers(url,key,user,body,send);
    }
    const b:Record<string,unknown> = {action:"admin"};
    if (body?.action === "settings") {
      const {price,prizes} = body;
      if (!Number.isInteger(price) || price<1 || price>100000 ||
          !Array.isArray(prizes) || prizes.length!==4 ||
          !prizes.every(p=>typeof p==="string" && p.trim() && p.length<=40))
        return send({error:"Check the price and four prize names."},400);
      b.settings={price,prizes:prizes.map(p=>p.trim())};
    } else if (body?.action==="seller") {
      if (typeof body.seller!=="string" || !/^[\w-]{1,30}$/.test(body.seller) ||
          !Number.isInteger(body.quota) || body.quota<0 || body.quota>1000000)
        return send({error:"Check the seller ID and quota."},400);
      b.seller=body.seller;
      b.quota=body.quota;
    } else if (body?.action!=="load") return send({error:"Invalid action."},400);

    const rpc = async(name:string, args:Record<string,unknown>) => {
      const result = await fetch(url+"/rest/v1/rpc/"+name,{
        method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},
        body:JSON.stringify(args)
      });
      if (!result.ok) throw Error("Database unavailable");
      return result.json();
    };
    const summary = await rpc("macyans_demo_summary",{});
    const data=await rpc("macyans_draw",{w:user.id,b,sector:null});
    return send({...data,summary});
  } catch {
    return send({error:"Could not complete the request. Refresh and try again."},503);
  }
});
