// Rasterize the app's vector mark at native resolution for install surfaces.
import {chromium} from "playwright";
import {readFileSync} from "node:fs";
const browser=await chromium.launch({channel:"chrome"});
try {
  const page=await browser.newPage();
  await page.setContent('<style>body{margin:0}svg{display:block;width:100%;height:auto}</style>'+readFileSync("public/icon.svg","utf8"));
  for (const size of [180,192,512]) {
    await page.setViewportSize({width:size,height:size});
    await page.screenshot({path:"public/icon-"+size+".png"});
  }
} finally {await browser.close()}
