import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
try {
  await db.exec("create role anon; create role authenticated; create role service_role");
  for (const file of readdirSync("supabase/migrations").sort()) {
    await db.exec(readFileSync("supabase/migrations/"+file,"utf8"));
  }
  const wallet=crypto.randomUUID(), stranger=crypto.randomUUID();
  const rpc=async(op,code=null,w=wallet,qty=5)=>(await db.query(
    "select public.macyans_demo($1,$2,$3,50,$4,0) as data",[w,op,qty,code])).rows[0].data;
  for (const role of ["anon","authenticated"]) {
    await db.exec("set role "+role);
    await assert.rejects(rpc("load"),/permission denied/);
    await assert.rejects(db.query("select public.macyans_demo_summary()"),/permission denied/);
  }
  await db.exec("set role service_role");
  await assert.rejects(rpc("admin"),/Invalid action/);
  const {tickets}=await rpc("buy");
  assert.equal(tickets.length,5);
  assert.equal((await rpc("load",null,stranger)).tickets.length,0);
  const code=tickets[0].code;
  await assert.rejects(rpc("spin",code,stranger),/unused/);
  assert.ok((await rpc("spin",code)).result);
  await assert.rejects(rpc("spin",code),/unused/);
  assert.equal((await rpc("bonus")).result,"₹10");
  await assert.rejects(rpc("bonus"),/already/);
  await assert.rejects(rpc("buy",null,wallet,21),/quantity/);
  const stats=await db.query("select public.macyans_demo_summary() as data");
  assert.deepEqual(stats.rows[0].data,{wallets:1,coupons:5,spins:1,bonuses:1});
  await db.exec("reset role");
  assert.equal((await db.query("select count(*)::int as n from macyans.tickets")).rows[0].n,0);
  console.log("Demo wallet isolation, roles, limits and redemption passed.");
} catch(e) { console.error(e.message);process.exitCode=1; } finally {await db.close()}
