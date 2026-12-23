import { randomInt } from "node:crypto";

// Deliberately public demo. No cookies, admin operations or buyer details.
const origin = "https://sajinct.github.io";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "content-type, x-demo-wallet",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const fail = (error: string, status = 400) =>
  Response.json({error}, {status, headers});

Deno.serve(async (req) => {
  if (req.headers.get("origin") !== origin) return fail("Origin denied.",403);
  if (req.method === "OPTIONS") return new Response(null,{headers});
  if (req.method !== "POST" || req.headers.get("content-type") !== "application/json")
    return fail("Invalid request.");
  const w = req.headers.get("x-demo-wallet");
  if (!w || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(w))
    return fail("Invalid wallet.");
  const body = await req.json().catch(()=>null);
  const op = body?.action;
  if (!["load","buy","spin","bonus"].includes(op)) return fail("Invalid action.",403);
  if (op==="spin" && (typeof body.code!=="string" || !/^\d{5}$/.test(body.code)))
    return fail("Enter a five-digit coupon.");
  if (op==="buy" && (!Number.isInteger(body.qty) || body.qty<1 || body.qty>20 ||
      !Number.isInteger(body.price) || body.price<1 || body.price>100000))
    return fail("Invalid order.");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) return fail("Demo unavailable.",503);
  const result = await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/rpc/macyans_demo", {
    method:"POST",
    headers:{apikey:key, Authorization:"Bearer "+key, "Content-Type":"application/json"},
    body:JSON.stringify({w,op,qty:op==="buy"?body.qty:null,expected:op==="buy"?body.price:null,
      coupon:op==="spin"?body.code:null,sector:op==="spin"?randomInt(8):op==="bonus"?randomInt(6):null})
  });
  const data = await result.json();
  if (!result.ok) return data?.code==="P0001"?fail(data.message):fail("Demo unavailable.",503);
  return Response.json(data,{headers});
});
