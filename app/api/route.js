import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID, randomInt } from "node:crypto";

const fail = (error, status = 400) => NextResponse.json({ error }, { status });
export async function POST(req) {
  const origin = req.headers.get("origin");
  if (
    (origin && new URL(origin).host !== req.headers.get("host")) ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail("Invalid request.", 403);
  const b = await req.json().catch(() => null);
  if (!["load", "spin", "bonus", "buy", "admin"].includes(b?.action))
    return fail("Invalid action.");
  const preview = process.env.MACYANS_PREVIEW === "1" && process.env.SUPABASE_URL?.startsWith("http://127.0.0.1:");
  if (b.action === "admin") {
    if (!preview) return fail("Use Supabase admin sign-in.", 403);
    if (
      !process.env.ADMIN_PASSWORD ||
      b.password !== process.env.ADMIN_PASSWORD
    )
      return fail("Invalid admin password.", 403);
    delete b.password;
    if (b.settings !== undefined) {
      const { price, prizes } = b.settings || {};
      if (
        !Number.isInteger(price) ||
        price < 1 ||
        price > 100000 ||
        !Array.isArray(prizes) ||
        prizes.length !== 4 ||
        !prizes.every(
          (p) => typeof p === "string" && p.trim() && p.length <= 40,
        )
      )
        return fail("Check price and prize names.");
    }
    if (
      b.seller !== undefined &&
      (!/^[\w-]{1,30}$/.test(b.seller) ||
        !Number.isInteger(b.quota) ||
        b.quota < 0)
    )
      return fail("Check seller ID and quota.");
  } else if (b.action !== "load") {
    if (typeof b.phone !== "string" || !/^[6-9]\d{9}$/.test(b.phone))
      return fail("Enter a valid mobile number.");
    if (
      b.action === "buy" &&
      (typeof b.name !== "string" ||
        !b.name.trim() ||
        b.name.length > 60 ||
        !Number.isInteger(b.qty) ||
        b.qty < 1 ||
        b.qty > 20 ||
        !Number.isInteger(b.price))
    )
      return fail("Check name, price and quantity.");
  }
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return fail("Configure Supabase in .env.local.", 503);
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const session = req.cookies.get("draw")?.value;
  const w = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(session)
    ? session
    : randomUUID();
  const sector =
    b.action === "bonus"
      ? randomInt(6)
      : b.action === "spin"
        ? randomInt(8)
        : null;
  const { data, error } = await client.rpc("macyans_draw", { w, b, sector });
  if (error) {
    if (error.code === "P0001") return fail(error.message);
    console.error("Supabase draw request failed", error.code, error.message);
    return fail(
      "Unable to reach the draw database. Check Supabase and the migration.",
      503,
    );
  }
  const res = NextResponse.json({...data,preview});
  res.cookies.set("draw", w, {
    httpOnly: true,
    sameSite: "lax",
    secure: req.nextUrl.protocol === "https:",
    path: "/",
    maxAge: 31536000,
  });
  return res;
}
