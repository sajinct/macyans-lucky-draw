import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const { version } = JSON.parse(readFileSync("package.json","utf8"));
export const release = process.env.GITHUB_RUN_NUMBER
  ? version+"+"+process.env.GITHUB_RUN_NUMBER+"."+process.env.GITHUB_RUN_ATTEMPT
  : version;
export const icons = ["icon.svg","icon-180.png","icon-192.png","icon-512.png","manifest.webmanifest"];

export function generateWorker(dir, html, base) {
  const source = readFileSync("scripts/worker.js","utf8");
  const page = readFileSync(html,"utf8");
  const assets = new Set(["./",...icons,"dm.woff2","hero.webp",...Array.from({length:4},(_,i)=>"p"+i+".webp")]);
  // Only the prerendered public homepage's hashed scripts and styles.
  for (const [,path] of page.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (path.startsWith(base+"/_next/static/") && /\.(css|js)$/.test(path))
      assets.add(path.slice(base.length+1));
  }
  if (![...assets].some(p=>p.endsWith(".js"))) throw Error("Missing public app scripts");
  const digest=createHash("sha256").update(page).update(source);
  for (const asset of assets) {
    if (asset==="./") continue;
    const file=dir==="public" && asset.startsWith("_next/")?".next/"+asset.slice(6):dir+"/"+asset;
    if (!existsSync(file)) throw Error("Missing offline asset: "+file);
    digest.update(readFileSync(file));
  }
  const build=release+"-"+digest.digest("hex").slice(0,12);
  writeFileSync(dir+"/sw.js","const BUILD="+JSON.stringify(build)+
    ";\nconst FILES="+JSON.stringify([...assets])+";\n"+source);
  console.log("PWA",release,assets.size,"public resources");
}
if (pathToFileURL(process.argv[1]).href===import.meta.url)
  generateWorker("public",".next/server/app/index.html","");
