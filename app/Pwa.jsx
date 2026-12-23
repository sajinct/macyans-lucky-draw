"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Share, X } from "lucide-react";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const version = process.env.NEXT_PUBLIC_APP_VERSION;

// Update on launch, resume and periodically while the draw stays open.
export function useApp(busy) {
  const [online,setOnline]=useState(true);
  const [pending,setPending]=useState(false);
  const [installed,setInstalled]=useState(false);
  const prompt=useRef(null);
  const help=useRef(null);
  useEffect(()=>{
    const standalone=window.matchMedia("(display-mode: standalone)");
    const detect=()=>setInstalled(standalone.matches || !!navigator.standalone);
    const connection=()=>setOnline(navigator.onLine);
    const capture=event=>{ event.preventDefault();prompt.current=event; };
    const complete=()=>{prompt.current=null;setInstalled(true);help.current?.close()};
    detect();
    connection();
    window.addEventListener("online",connection);
    window.addEventListener("offline",connection);
    standalone.addEventListener("change",detect);
    window.addEventListener("beforeinstallprompt",capture);
    window.addEventListener("appinstalled",complete);

    let registration;
    const worker=navigator.serviceWorker;
    const controlled=!!worker?.controller;
    const changed=()=>{if(controlled)setPending(true)};
    const check=()=>{
      if(navigator.onLine && !document.hidden)registration?.update().catch(()=>{});
    };
    if(worker && process.env.NODE_ENV==="production"){
      worker.addEventListener("controllerchange",changed);
      worker.register(base+"/sw.js",{scope:base+"/",updateViaCache:"none"})
        .then(reg=>{registration=reg;check()})
        .catch(e=>console.warn("Offline mode unavailable",e.message));
    }
    const timer=setInterval(check,15*60*1000);
    document.addEventListener("visibilitychange",check);
    window.addEventListener("online",check);
    return ()=>{
      clearInterval(timer);
      worker?.removeEventListener("controllerchange",changed);
      document.removeEventListener("visibilitychange",check);
      window.removeEventListener("online",check);
      window.removeEventListener("online",connection);
      window.removeEventListener("offline",connection);
      standalone.removeEventListener("change",detect);
      window.removeEventListener("beforeinstallprompt",capture);
      window.removeEventListener("appinstalled",complete);
    };
  },[]);

  useEffect(()=>{
    if(!pending || !online || busy) return;
    const timer=setInterval(()=>{
      if(document.hidden || document.querySelector("dialog[open],input:focus,select:focus"))return;
      if([...document.querySelectorAll("#spin input")].some(el=>el.value.trim()))return;
      location.reload();
    },1500);
    return ()=>clearInterval(timer);
  },[pending,online,busy]);

  async function install(){
    const event=prompt.current;
    if(!event){help.current?.showModal();return}
    prompt.current=null;
    try{
      await event.prompt();
      if((await event.userChoice).outcome==="accepted")setInstalled(true);
    }catch{help.current?.showModal()}
  }
  const button=installed?null:<button className="install" onClick={install}><Download/>Install app</button>;
  const info=<>
    {!online&&<div className="connection" role="status">Offline · Reconnect for live prizes, coupons and spins.</div>}
    {pending&&online&&<div className="connection" role="status">Update ready. The app will refresh when idle.</div>}
    <dialog className="installHelp" ref={help} aria-labelledby="installTitle">
      <button className="close" aria-label="Close install instructions" onClick={()=>help.current.close()}><X/></button>
      <img src={base+"/icon-192.png"} width="64" height="64" alt=""/>
      <h2 id="installTitle">Install Macyans</h2>
      <p><b>iPhone or iPad</b><br/>In Safari, tap Share <Share/> and choose <b>Add to Home Screen</b>. Turn on Open as Web App if shown, then tap Add.</p>
      <p><b>Android or desktop</b><br/>Open this page in Chrome or Edge. Choose <b>Install app</b> or <b>Add to Home screen</b> in the browser menu if available.</p>
      <button className="green" onClick={()=>help.current.close()}>Got it</button>
    </dialog>
  </>;
  return {online,button,info,version};
}
