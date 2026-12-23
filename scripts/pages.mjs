import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { icons, generateWorker, release } from "./pwa.mjs";
import { spawnSync } from "node:child_process";

const url = process.env.NEXT_PUBLIC_DEMO_URL;
const base = process.env.NEXT_PUBLIC_BASE_PATH || "/macyans-lucky-draw";
if (!/^https:\/\/[a-z0-9]{20}\.supabase\.co\/functions\/v1\/macyans-demo$/.test(url))
  throw Error("Set NEXT_PUBLIC_DEMO_URL to the public Supabase function URL.");
if (!/^\/[a-zA-Z0-9_-]+$/.test(base)) throw Error("Invalid project path");

// Build in an isolated directory. Never copy the server route or any env files.
for (const dir of ["app/admin","public"]) mkdirSync(".pages/"+dir,{recursive:true});
for (const file of ["layout.jsx","Pwa.jsx","page.jsx","Wheel.jsx","admin/page.jsx","admin/Users.jsx"])
  copyFileSync("app/"+file,".pages/app/"+file);
if (!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_"))
  throw Error("Missing Supabase publishable key.");
writeFileSync(".pages/app/admin/admin.css",readFileSync("app/admin/admin.css","utf8").replaceAll("url(/","url("+base+"/"));
writeFileSync(".pages/app/Admin.jsx","export default function Admin(){return null}");
for (const file of [...icons,"dm.woff2","hero.webp","p0.webp","p1.webp","p2.webp","p3.webp"])
  copyFileSync("public/"+file,".pages/public/"+file);
writeFileSync(".pages/app/globals.css",readFileSync("app/globals.css","utf8").replaceAll("url(/","url("+base+"/"));
writeFileSync(".pages/next.config.mjs",`export default {
  output: "export", basePath: "${base}", trailingSlash: true,
  webpack(config){config.cache=false;return config}
}`);
const result=spawnSync(process.execPath,["../node_modules/next/dist/bin/next","build","--webpack"],{
  cwd:".pages",stdio:"inherit",env:{...process.env,NEXT_PUBLIC_APP_VERSION:release,NEXT_PUBLIC_BASE_PATH:base,NEXT_PUBLIC_SUPABASE_URL:new URL(url).origin}
});
if (result.status!==0) process.exit(result.status||1);
writeFileSync(".pages/out/.nojekyll","");
generateWorker(".pages/out",".pages/out/index.html",base);
