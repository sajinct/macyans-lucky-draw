import assert from "node:assert/strict";
import {manageUsers} from "../supabase/functions/macyans-admin/users.ts";

const owner={id:crypto.randomUUID(), email:"owner@example.com",app_metadata:{macyans_owner:true,macyans_admin:true}};
const admin={id:crypto.randomUUID(), email:"admin@example.com",app_metadata:{macyans_admin:true}};
const member={id:crypto.randomUUID(), email:"member@example.com",user_metadata:{macyans_owner:true}};
const users=[owner,admin,member];
const writes=[];
const original=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
  const target=users.find(u=>url.endsWith("/"+u.id));
  if(options.method)writes.push(JSON.parse(options.body));
  return Response.json(target??{users});
};
const run=(actor,body)=>manageUsers("https://example.invalid","test",actor,body,
  (data,status=200)=>({data,status}));
try{
  const list=await run(admin,{action:"users.list",page:1});
  assert.deepEqual(list.data.users.map(u=>u.role),["Owner","Admin","User"]);
  for(const actor of [owner,admin]){
    for(const u of [actor,owner]){
      assert.equal((await run(actor,{action:"users.delete",id:u.id,confirmEmail:u.email})).status,409);
      assert.equal((await run(actor,{action:"users.password",id:u.id})).status,409);
    }
  }
  const change={action:"users.edit",id:member.id,email:member.email,role:"Admin",name:"Example"};
  assert.equal((await run(admin,change)).status,409);
  assert.equal((await run(admin,{action:"users.delete",id:member.id,confirmEmail:"invalid"})).status,400);
  assert.equal(writes.length,0);
  assert.equal((await run(owner,{...change,app_metadata:{macyans_owner:true}})).status,200);
  assert.deepEqual(writes[0].app_metadata,{macyans_admin:true});
  console.log("Admin role, ownership and deletion protections passed.");
}finally{globalThis.fetch=original}
