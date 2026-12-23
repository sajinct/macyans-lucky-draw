import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { once } from "node:events";

export async function startPreview(port, adminPassword) {
  const key = randomUUID();
  const db = new PGlite();
  await db.exec(
    "create role anon;create role authenticated;create role service_role;",
  );
  await db.exec(
    readFileSync("supabase/migrations/20261222000100_draw.sql", "utf8"),
  );
  await db.exec("set role anon");
  await assert.rejects(
    db.query("select public.macyans_draw(null,null,null)"),
    /permission denied/,
  );
  await db.exec("set role service_role");
  // Only emulate the single PostgREST endpoint needed by supabase-js.
  const rpc = createServer(async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    if (req.url !== "/rest/v1/rpc/macyans_draw" || req.headers.apikey !== key) {
      res.writeHead(403);
      return res.end("{}");
    }
    try {
      let body = "";
      for await (const chunk of req) body += chunk;
      const { w, b, sector } = JSON.parse(body);
      const { rows } = await db.query(
        "select public.macyans_draw($1,$2,$3) as data",
        [w, JSON.stringify(b), sector],
      );
      res.end(JSON.stringify(rows[0].data));
    } catch (e) {
      res.writeHead(400);
      res.end(JSON.stringify({ code: e.code, message: e.message }));
    }
  }).listen(0, "127.0.0.1");
  await once(rpc, "listening");
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        SUPABASE_URL: "http://127.0.0.1:" + rpc.address().port,
        SUPABASE_SECRET_KEY: key,
        ADMIN_PASSWORD: adminPassword,
        MACYANS_PREVIEW: "1",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  );

  server.on("exit", () => rpc.close());
  return async () => {
    server.kill();
    rpc.close();
    await db.close();
  };
}
if (process.argv.includes("--preview")) {
  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    try {
      password = readFileSync(".admin-password", "utf8").trim();
    } catch {
      password = randomUUID();
      console.log("Preview admin password", password);
    }
  }
  console.log("In-memory PostgreSQL preview. All entries expire on restart.");
  await startPreview(3000, password);
}
