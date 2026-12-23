import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { once } from "node:events";
import path from "node:path";

const base="/macyans-lucky-draw/";
let upgrade=false, offline=false,server;
if(!process.env.LIVE){
  const dir=path.resolve(".pages/out");
  server=createServer(async(req,res)=>{
    if (offline) return req.socket.destroy();
    try {
      const pathname=new URL(req.url,"http://localhost").pathname;
      if (!pathname.startsWith(base)) throw Error();
      const file=path.resolve(dir,pathname.slice(base.length)+(pathname.endsWith("/")?"index.html":""));
      if (!file.startsWith(dir+path.sep)) throw Error();
      let data=await readFile(file);
      if (file.endsWith("sw.js") && upgrade)
        data=data.toString().replace('const BUILD="','const BUILD="upgraded-');
      const types={html:"text/html",css:"text/css",js:"application/javascript",webmanifest:"application/manifest+json",svg:"image/svg+xml",png:"image/png",webp:"image/webp",woff2:"font/woff2"};
      res.writeHead(200,{"Content-Type":types[file.split(".").pop()]||"text/plain"});
      res.end(data);
    }catch{res.writeHead(404);res.end()}
  }).listen(0,"127.0.0.1");
  await once(server,"listening");
}
const home=server?"http://127.0.0.1:"+server.address().port+base:"https://sajinct.github.io"+base;
let browser;
try{

  const context=browser=await chromium.launchPersistentContext("",{channel:"chrome",isMobile:true,hasTouch:true,viewport:{width:390,height:844},reducedMotion:"reduce"});
  const page=await context.newPage();
  page.setDefaultTimeout(14000);
  const cdp=await context.newCDPSession(page);
  await cdp.send("Page.enable");
  page.on("pageerror",err=>console.error(err.message));
  if(server)await context.route("https://*.supabase.co/**",route=>route.fulfill({
    json:{price:50,prizes:["Royal Enfield Bullet 350","iPhone 15 Pro","Apple Watch","Wireless Earbuds"],tickets:[],cash:[10,20,50,100,500,1000]}
  }));
  await page.goto(home,{waitUntil:"networkidle"});
  console.log("Release",await page.locator(".version").innerText());
  await page.waitForFunction(()=>!!navigator.serviceWorker?.controller);
  const manifest=await cdp.send("Page.getAppManifest");
  assert.equal(manifest.errors.length,0);
  const details=JSON.parse(manifest.data);
  assert.equal(new URL(details.start_url,manifest.url).href,home);
  assert.equal(details.display,"standalone");
  const {installabilityErrors}=await cdp.send("Page.getInstallabilityErrors");
  console.log("Installability",installabilityErrors);
  assert.deepEqual(installabilityErrors,[]);
  for (const width of [320,360,390,430,768]){
    await page.setViewportSize({width,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if (width===320||width===390)await page.screenshot({path:".pages/phone"+width+".jpg"});
    await page.click(".menu");
    await page.waitForSelector("nav.open .install");
    await page.click('nav a[href="#draw"]');
    await page.click(".hero .buy");
    assert.ok(await page.locator("#checkout").evaluate(el=>el.scrollWidth<=el.clientWidth));
    await page.click("#checkout [aria-label=Increase]");
    await page.click("dialog[open] .close");
    await page.click(".wallet");
    await page.click("dialog[open] .close");
    await page.click(".brand");
  }
  console.log("Five mobile widths and dialogs passed");
  const network=async offline=>{await context.setOffline(offline);await cdp.send("Network.overrideNetworkState",{offline,latency:0,downloadThroughput:offline?0:-1,uploadThroughput:offline?0:-1})};
  offline=true;
  await network(true);
  await page.reload({waitUntil:"networkidle"});
  await page.waitForSelector(".connection",{timeout:5500});
  assert.ok(await page.locator(".hero .buy").isDisabled());
  assert.ok(await page.locator(".card img").evaluateAll(els=>els.length===4&&els.every(img=>img.naturalWidth)));
  offline=false;
  await network(false);
  await page.waitForSelector(".hero .buy:enabled");
  console.log("Offline launch and reconnect passed");
  if(server){
    await page.click(".hero .buy");
    upgrade=true;
    await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update()});
    await page.waitForSelector(".connection",{timeout:5500});
    await page.waitForTimeout(2000);
    assert.ok(await page.locator("#checkout").isVisible());
    const load=page.waitForEvent("load");
    await page.click("dialog[open] .close");
    await load;
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    console.log("Update deferred during checkout and applied automatically");
  }
  await page.goto(home+"admin/",{waitUntil:"networkidle"});
  await page.waitForSelector("input[type=password]");
  for (const width of [320,360,390,430,768]){
    await page.setViewportSize({width,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if(width===320)await page.screenshot({path:".pages/admin-phone.jpg"});
  }
  const entries=await page.evaluate(async()=>{
    const names=(await caches.keys()).filter(n=>n.startsWith("macyans:"));
    const requests=await (await caches.open(names[0])).keys();
    return {names,urls:requests.map(r=>r.url)};
  });
  assert.equal(entries.names.length,1);
  assert.ok(entries.urls.every(u=>u.startsWith(home)&&!u.includes("/admin")&&!u.includes("/api")&&!u.includes("?")));
  console.log("Admin layout passed. Public cache only:",entries.urls.length);
}finally{await browser?.close();server?.close()}
