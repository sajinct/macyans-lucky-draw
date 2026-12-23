"use client";
import {useEffect, useState} from "react";
import {createClient} from "@supabase/supabase-js";
import {Gift, ShieldCheck, Mail, LogOut, RefreshCw, ArrowLeft} from "lucide-react";
import "./admin.css";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Persist only the PKCE verifier for opening an email link in a second tab.
// Never persist session tokens on the shared github.io origin.
let client;
function auth() {
  if (!url || !key) throw Error("Supabase sign-in is not configured.");
  if (!client) {
    const memory = new Map();
    client = createClient(url,key,{auth:{
      flowType:"pkce", detectSessionInUrl:false, autoRefreshToken:true,
      storageKey:"macyans-admin-"+base,
      storage:{
        getItem:k=>k.endsWith("-code-verifier")?localStorage.getItem(k):memory.get(k)??null,
        setItem:(k,v)=>{if(k.endsWith("-code-verifier"))localStorage.setItem(k,v);else memory.set(k,v)},
        removeItem:k=>{if(k.endsWith("-code-verifier"))localStorage.removeItem(k);else memory.delete(k)}
      }
    }}).auth;
  }
  return client;
}

let callback;
function getSession() {
  if (callback) return callback;
  const search=new URLSearchParams(location.search);
  const code=search.get("code");
  if (search.has("error") || location.hash.includes("error=")) {
    history.replaceState(null,"",location.pathname);
    throw Error("This sign-in link is invalid or expired. Request another link.");
  }
  if (!code) return auth().getSession();
  history.replaceState(null,"",location.pathname);
  callback=auth().exchangeCodeForSession(code).finally(()=>{callback=null});
  return callback;
}

async function callAdmin(change) {
  const {data,error}=await getSession();
  if(error) throw Error("Open the newest link in the same browser where you requested it.");
  if(!data.session) return null;
  const res=await fetch(url+"/functions/v1/macyans-admin",{
    method:"POST",cache:"no-store",
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+data.session.access_token},
    body:JSON.stringify(change)
  });
  const info=await res.json();
  if (!res.ok) {
    if ([401,403].includes(res.status)) await auth().signOut({scope:"local"});
    throw Error(info.error || "Could not load admin data.");
  }
  return {...info,email:data.session.user.email};
}

export default function AdminPage(){
  const [data,setData]=useState(null);
  const [tab,setTab]=useState("Prizes");
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const [sent,setSent]=useState(false);
  const [filter,setFilter]=useState("");

  useEffect(()=>{
    let active=true;
    callAdmin({action:"load"}).then(d=>{if(active)setData(d)})
      .catch(e=>{if(active)setError(e.message)})
      .finally(()=>{if(active)setBusy(false)});
    const sub=client?.onAuthStateChange(event=>{
      if(event==="SIGNED_OUT"&&active){setData(null);setSent(false);setFilter("");setMessage("")}
    });
    const restore=event=>{if(event.persisted)location.reload()};
    window.addEventListener("pageshow",restore);
    return ()=>{active=false;sub?.data.subscription.unsubscribe();window.removeEventListener("pageshow",restore)};
  },[]);

  async function run(work){
    if(busy)return;
    setBusy(true);setError("");setMessage("");
    try{await work()}catch(e){setError(e.message)}finally{setBusy(false)}
  }
  function login(e){
    e.preventDefault();
    const email=e.currentTarget.elements.email.value.trim();
    run(async()=>{
      const {error}=await auth().signInWithOtp({email,options:{
        shouldCreateUser:false,emailRedirectTo:location.origin+base+"/admin/"
      }});
      if(error && error.status===429) throw Error("Sign-in limit reached. Please wait before requesting another link.");
      if(error && error.status!==422)throw Error("Unable to request a link. Check your email and try again.");
      setSent(true);
    });
  }
  function save(change){
    run(async()=>{
      const result=await callAdmin(change);
      setData(result);
      if(!result)throw Error("Please sign in again.");
      setMessage(change.action==="load"?"Dashboard refreshed.":"Changes saved.");
    });
  }
  function submit(e){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    save(tab==="Prizes"?{action:"settings",price:Number(form.get("price")),prizes:form.getAll("prize")}:
      {action:"seller",seller:form.get("seller"),quota:Number(form.get("quota"))});
  }
  const sales=data?.sales.filter(s=>[s.name,s.phone,s.seller,s.code,s.result].join(" ").toLowerCase().includes(filter.toLowerCase()));
  return <div className="management">
    <header><div className="wrap bar">
      <a className="brand" href={base+"/"}><Gift/>Macyans</a>
      <a className="back" href={base+"/"}><ArrowLeft/>Back to draw</a>
    </div></header>
    {!data?<main className="loginArea">
      <section className="loginCard">
        <div className="eyebrow"><ShieldCheck/>Admin access</div>
        <h1>{sent?"Check your email":"Admin sign in"}</h1>
        {busy&&!sent?<p role="status">Checking sign-in…</p>:sent?<><p role="status">If your email is registered, open the Supabase sign-in link in this browser. Only approved admins can access the dashboard.</p>
        <button className="link" onClick={()=>setSent(false)}>Use another email</button></>:<>
        <p>Enter your admin email to receive a one-time sign-in link from Supabase.</p>
        <form onSubmit={login}>
          <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>
          <button className="green" disabled={busy}><Mail/>Send sign-in link</button>
        </form></>}
        <small role="alert">{error}</small>
      </section>
    </main>:<main className="wrap dash">
      <div className="dashHead"><div><div className="eyebrow"><ShieldCheck/>Admin</div>
        <h1>Draw management</h1><p>{data.email}</p></div>
        <div className="actions"><button disabled={busy} onClick={()=>save({action:"load"})}><RefreshCw/>Refresh</button>
        <button className="green" disabled={busy} onClick={()=>run(async()=>{
          const {error}=await auth().signOut({scope:"local"});if(error)throw error;
          setData(null);setSent(false);
        })}><LogOut/>Sign out</button></div>
      </div>
      <h2>Public demo activity</h2>
      <div className="metrics">{Object.entries({Wallets:data.summary.wallets,Coupons:data.summary.coupons,Spins:data.summary.spins,"Bonus spins":data.summary.bonuses})
        .map(([label,value])=><article key={label}>{label}<strong>{value}</strong></article>)}</div>
      <div className="tabs">{["Prizes","Sellers","Sales"].map(t=><button key={t} disabled={busy} aria-pressed={tab===t} onClick={()=>{setTab(t);setMessage("");setError("")}}>{t}</button>)}</div>
      <section className="workspace">
        <small role="alert">{error}</small>
        {message&&<p role="status">{message}</p>}
        {tab==="Prizes"&&<form onSubmit={submit} key={JSON.stringify([data.price,data.prizes])}>
          <h2>Coupon price &amp; prizes</h2>
          <p>Updates appear on the draw page after a refresh. Prize images stay the same.</p>
          <label>Price per coupon (₹)<input name="price" type="number" required min="1" max="100000" defaultValue={data.price}/></label>
          <div className="prizeFields">{data.prizes.map((p,i)=><label key={i}>Prize {i+1}<input name="prize" required maxLength="40" defaultValue={p}/></label>)}</div>
          <button className="green" disabled={busy}>Save changes</button>
        </form>}
        {tab==="Sellers"&&<>
          <h2>Seller quotas</h2><p>Quotas apply to the local checkout. Public demo coupons are counted separately.</p>
          <form className="quota" onSubmit={submit}>
            <label>Seller ID<input name="seller" required pattern="[A-Za-z0-9_\-]+" maxLength="30"/></label>
            <label>Total quota<input name="quota" required type="number" min="0" max="1000000"/></label>
            <button className="green" disabled={busy}>Save quota</button>
          </form>
          {data.sellers.length?data.sellers.map(s=><div className="row" key={s.id}><strong>{s.id}</strong>{s.sold} / {s.quota} sold</div>):<p>No sellers yet.</p>}
        </>}
        {tab==="Sales"&&<>
          <h2>Sales &amp; results</h2><p>Latest 1,000 local checkout records. Public demo activity is excluded.</p>
          <input type="search" aria-label="Filter sales" placeholder="Find a buyer, coupon or seller" value={filter} onChange={e=>setFilter(e.target.value)}/>
          {sales.length?<div className="scroll"><table><thead><tr>{["Buyer","Mobile","Code","Seller","₹","Result","UTC"].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{sales.map((s,i)=><tr key={i}>{["name","phone","code","seller","price","result","created"].map(k=><td key={k}>{s[k]??"—"}</td>)}</tr>)}</tbody></table></div>:<p>No matching records.</p>}
        </>}
      </section>
    </main>}
  </div>
}
