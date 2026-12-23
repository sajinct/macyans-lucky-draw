import { useEffect, useState } from "react";
import { UserPlus, Pencil, KeyRound, Trash2, ArrowLeft } from "lucide-react";

export function PasswordFields({current=false}){
  return <>
    {current&&<label>Current password<input name="current" type="password" required autoComplete="current-password"/></label>}
    <label>New password<input name="password" type="password" required minLength={12} maxLength={72} autoComplete="new-password" placeholder="At least 12 characters"/></label>
    <label>Confirm password<input name="confirm" type="password" required minLength={12} maxLength={72} autoComplete="new-password"/></label>
  </>;
}
export function passwordFrom(form){
  const password=form.get("password");
  if(password!==form.get("confirm")) throw Error("The passwords do not match.");
  if(password.length<12||new TextEncoder().encode(password).length>72)
    throw Error("Use at least 12 characters and no more than 72 bytes.");
  return password;
}
const titles={add:"Add user",edit:"Edit user",password:"Change password",delete:"Delete user"};

export default function Users({request,changeOwn,refresh}){
  const [result,setResult]=useState(null);
  const [editor,setEditor]=useState(null);
  const [query,setQuery]=useState("");
  const [page,setPage]=useState(1);
  const [version,setVersion]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const mode=editor?.mode, user=editor?.user;
  useEffect(()=>{
    let active=true;
    setResult(null);setError("");
    const timer=setTimeout(async()=>{
      try{
        const data=await request({action:"users.list",page,query});
        if(!active||!data)return;
        if(!data.users.length&&page>1)setPage(page-1);
        else setResult(data);
      }catch(e){if(active)setError(e.message)}
    },query?250:0);
    return ()=>{active=false;clearTimeout(timer)};
  },[query,page,version,refresh]);

  function edit(mode,user={}){
    setError("");setMessage("");
    setEditor(mode?{mode,user}:null);
  }
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    const form=new FormData(e.currentTarget);
    setBusy(true);setError("");
    try{
      const body={action:"users."+mode,id:user.id};
      if(mode==="edit"||mode==="add"){
        body.name=form.get("name").trim();
        body.email=user.self?user.email:form.get("email").trim();
        body.role=user.self?user.role:form.get("role");
      }
      if(mode==="password"||mode==="add") body.password=passwordFrom(form);
      if(mode==="delete"){
        body.confirmEmail=form.get("confirmEmail").trim();
        if(body.confirmEmail!==user.email) throw Error("Enter the exact email address to confirm deletion.");
      }
      if(user.self&&mode==="password"){
        await changeOwn(form.get("current"),body.password);
      }else await request(body);
      setEditor(null);
      setMessage(({add:"User added.",edit:"User updated.",password:"Password changed.",delete:"User deleted."})[mode]);
      if(mode==="add"){setPage(1);setQuery("")}
      setVersion(v=>v+1);
    }catch(e){setError(e.message)}finally{setBusy(false)}
  }
  if(editor)return <div className="userEditor">
    <button className="back" disabled={busy} onClick={()=>edit(null)}><ArrowLeft/>All users</button>
    <h2>{titles[mode]}</h2>
    {user.email&&<p>{user.email}</p>}
    <form onSubmit={submit}>
      {(mode==="edit"||mode==="add")&&<>
        <label>Full name<input name="name" required maxLength={80} defaultValue={user.name} autoComplete="off"/></label>
        <label>Email address<input type="email" required name="email" defaultValue={user.email} readOnly={user.self} maxLength={254} autoComplete="off"/></label>
        <label>Role<select name="role" defaultValue={user.role||"User"} disabled={user.self}>
          <option>User</option>
          {(result?.owner||user.role==="Admin")&&<option>Admin</option>}
          {user.role==="Owner"&&<option>Owner</option>}
        </select></label>
        {!user.self&&<p>Only admins can access this dashboard. Verify the email before saving. No invitation will be sent.</p>}
      </>}
      {(mode==="add"||mode==="password")&&<PasswordFields current={user.self}/>}
      {mode==="delete"&&<>
        <p>This permanently deletes the Supabase account. This action cannot be undone.</p>
        <label>Type {user.email} to confirm<input name="confirmEmail" type="email" required autoComplete="off"/></label>
      </>}
      <small role="alert">{error}</small>
      <div className="row"><button className={mode==="delete"?"red":"green"} disabled={busy}>{busy?"Saving…":mode==="edit"?"Save changes":titles[mode]}</button>
        <button type="button" disabled={busy} onClick={()=>edit(null)}>Cancel</button></div>
    </form>
  </div>;

  return <>
    <div className="row usersHead"><h2>User management</h2><button className="green" onClick={()=>edit("add")} disabled={!result}><UserPlus/>Add user</button></div>
    <input type="search" aria-label="Search users" placeholder="Search by email" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);setMessage("")}}/>
    <small role="alert">{error}</small>
    {message&&<p role="status">{message}</p>}
    {!result&&!error&&<p role="status">Loading users…</p>}
    {result?.users.length===0&&<p>No matching users.</p>}
    {result?.users.map(u=>{
      const editable=u.self||u.role==="User"||(result.owner&&u.role==="Admin");
      return <article className="userLine" key={u.id}>
        <div><strong>{u.name||u.email}{u.self?" (you)":""}</strong>
          {u.name&&<div>{u.email}</div>}
          <span className="roleBadge">{u.role}</span>
        </div>
        {editable&&<div className="userActions">
          <button onClick={()=>edit("edit",u)}><Pencil/>Edit</button>
          <button onClick={()=>edit("password",u)}><KeyRound/>Change password</button>
          {!u.self&&<button className="danger" onClick={()=>edit("delete",u)}><Trash2/>Delete</button>}
        </div>}
      </article>})}
    {result&&(page>1||page*20<result.total)&&<div className="row">
      <button disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
      Page {page}
      <button disabled={page*20>=result.total} onClick={()=>setPage(page+1)}>Next</button>
    </div>}
  </>
}
