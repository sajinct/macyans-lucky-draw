import { chromium } from "playwright";
import assert from "node:assert/strict";
import { startPreview } from "./preview.mjs";
const stop = await startPreview(3128, "test");
let browser;
try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch("http://127.0.0.1:3128/")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 2100 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:3128/");
  await page.waitForFunction(
    () =>
      document.querySelector("#bonusBtn") &&
      !document.querySelector("#bonusBtn").disabled,
  );
  await page.waitForTimeout(500);
  await page.screenshot({ path: "desk.jpg" });
  await page.setViewportSize({ width: 390, height: 850 });
  await page.screenshot({ path: "mobile.jpg" });
  const click = (s) => page.locator(s).first().click();
  await click(".hero .buy");
  await page.fill("#checkout [name=buyer]", "Sample");
  await page.fill("#checkout [name=phone]", "9876543210");
  for (let i = 0; i < 4; i++) await click("[aria-label=Increase]");
  await click("#checkout .red");
  await click("[data-use]");
  const code = await page.inputValue("[name=code]");
  await click("#spin .red");
  await page.waitForSelector("#content h3");
  await click("dialog[open] .close");
  await page.fill("[name=code]", code);
  await click("#spin .red");
  await page.waitForSelector("#spin small:not(:empty)");
  await click("#bonusBtn");
  await page.waitForSelector("#content h3");
  await click("dialog[open] .close");
  await page.reload();
  await page.waitForSelector("#bonusBtn:disabled");
  await click("#admin");
  await page.fill("[type=password]", "test");
  await click("dialog[open] .green");
  await page.waitForSelector("table");
  assert.equal(await page.locator("tr").count(), 7);
  const api = async (data) =>
    (await page.request.post("http://127.0.0.1:3128/api", { data })).json();
  await api({ action: "admin", password: "test", seller: "store", quota: 1 });
  assert.ok(
    (
      await api({
        action: "buy",
        seller: "store",
        name: "Sample",
        phone: "9876543210",
        price: 50,
        qty: 2,
      })
    ).error,
  );
  console.log("Tests passed");
} finally {
  await browser?.close();
  await stop();
}
