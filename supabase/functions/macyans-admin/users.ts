type Account = {
  id: string;
  email?: string;
  user_metadata?: { full_name?: string };
  app_metadata?: { macyans_admin?: boolean; macyans_owner?: boolean };
  last_sign_in_at?: string;
};
type Send = (body:unknown,status?:number)=>Response;

// Called only after validating the caller's access token and current admin role.
export async function manageUsers(url:string,key:string,actor:Account,body:Record<string,unknown>,send:Send){
  const owner = actor.app_metadata?.macyans_owner === true;
  const headers = {apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};
  const endpoint = url+"/auth/v1/admin/users";
  const account = (u:Account)=>({
    id:u.id, email:u.email||"", name:typeof u.user_metadata?.full_name==="string"?u.user_metadata.full_name:"",
    role:u.app_metadata?.macyans_owner===true?"Owner":u.app_metadata?.macyans_admin===true?"Admin":"User",
    self:u.id===actor.id, lastSignIn:u.last_sign_in_at||null
  });
  const denied=()=>send({error:"This account is protected."},409);
  const invalid=()=>send({error:"Check the account details and try again."},400);
  if(body.action==="users.list"){
    const page=Number(body.page);
    if(!Number.isSafeInteger(page)||page<1||page>100000) return invalid();
    const params=new URLSearchParams({page:String(page),per_page:"20"});
    if(typeof body.query==="string" && body.query.trim())params.set("filter",body.query.trim().slice(0,120));
    const res=await fetch(endpoint+"?"+params,{headers});
    if(!res.ok)return send({error:"Could not load users."},502);
    const {users}=await res.json();
    return send({users:users.map(account),owner,total:Number(res.headers.get("x-total-count")??users.length)});
  }
  const adding=body.action==="users.add";
  if(!adding && !["users.edit","users.password","users.delete"].includes(String(body.action)))return invalid();
  let target=endpoint;
  let current:Account|undefined;
  if(!adding){
    if(typeof body.id!=="string"||!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(body.id))return invalid();
    target+="/"+body.id;
    const response=await fetch(target,{headers});
    if(!response.ok)return send({error:"Account not found. Refresh the list."},404);
    const u:Account=await response.json();
    current=u;
    if(u.id!==body.id)return invalid();
    if(u.id===actor.id){
      // Personal passwords are changed via the user's own authenticated session.
      if(body.action!=="users.edit"||body.email!==u.email||body.role!==account(u).role)return denied();
    } else if(u.app_metadata?.macyans_owner===true || (!owner && u.app_metadata?.macyans_admin===true))return denied();
  }

  const fields:Record<string,unknown>={};
  if(adding || body.action==="users.edit"){
    if(typeof body.name!=="string"||!body.name.trim()||body.name.length>80||
       typeof body.email!=="string"||body.email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(body.email))return invalid();
    fields.user_metadata={full_name:body.name.trim()};
    if(current?.id!==actor.id){
      if(body.role!=="User" && body.role!=="Admin")return invalid();
      if(body.role==="Admin"&&!owner)return denied();
      fields.app_metadata={macyans_admin:body.role==="Admin"};
      if(adding||body.email!==current?.email){
        fields.email=body.email;
        fields.email_confirm=true;
      }
    }
  }
  if(adding || body.action==="users.password"){
    if(typeof body.password!=="string"||body.password.length<12||body.password.length>72 ||
       new TextEncoder().encode(body.password).length>72)
      return send({error:"Use at least 12 characters and no more than 72 bytes."},400);
    fields.password=body.password;
  }
  const deleting=body.action==="users.delete";
  if(deleting && (!current?.email||body.confirmEmail!==current.email))return invalid();
  const result=await fetch(target,{
    headers,method:adding?"POST":deleting?"DELETE":"PUT",
    body:JSON.stringify(deleting?{should_soft_delete:false}:fields)
  });
  if(!result.ok){
    const reason=await result.json().catch(()=>({}));
    const msg=["email_exists","user_already_exists"].includes(reason.error_code)?"That email is already registered.":
      ["weak_password","same_password"].includes(reason.error_code)?"Choose a different, stronger password.":
      "Could not save this account. Check the email and password requirements.";
    return send({error:msg},400);
  }
  return send({ok:true});
}
