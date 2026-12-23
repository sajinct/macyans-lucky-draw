"use client";
import { useEffect, useRef, useState } from "react";
import {
  Gift,
  Ticket,
  Snowflake,
  Menu,
  CirclePlay,
  RotateCw,
  Sparkles,
  Coins,
  X,
  Trophy,
  Crown,
} from "lucide-react";
import {useApp} from "./Pwa";
import Wheel from "./Wheel";
import Admin from "./Admin";
const demoUrl = process.env.NEXT_PUBLIC_DEMO_URL;
const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
function walletId() {
  const key = "macyans-demo:" + base;
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}
async function request(action, data = {}, signal) {
  const res = await fetch(demoUrl || "/api", {
    signal,
    method: "POST",
    headers: { "Content-Type": "application/json", ...(demoUrl ? {"X-Demo-Wallet":walletId()} : {}) },
    body: JSON.stringify({ ...data, action }),
  });
  const body = await res.json();
  if (!res.ok) throw Error(body.error);
  return body;
}

const initial = {
  price: 50,
  prizes: [
    "Royal Enfield Bullet 350",
    "iPhone 15 Pro",
    "Apple Watch",
    "Wireless Earbuds",
  ],
  tickets: [],
  cash: [10, 20, 50, 100, 500, 1000],
};
export default function Home() {
  const [state, setState] = useState(initial);
  const [phone, setPhone] = useState("");
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("home");
  const [title, setTitle] = useState("");
  const [qty, setQty] = useState(1);
  const [angles, setAngles] = useState({ spin: 0, bonus: 0 });
  const [error, setError] = useState({});
  const [busy, setBusy] = useState(false);
  const app=useApp(busy);
  const dialog = useRef(null),
    form = useRef(null);
  const phones = [...new Set(state.tickets.map((t) => t.phone))];
  const records = state.tickets.filter((t) => t.phone === phone);
  const count = Math.min(5, records.filter((t) => t.price).length);
  const won = records.find((t) => !t.price);

  function open(next) {
    setError({});
    setTitle(next);
    dialog.current.showModal();
    dialog.current.scrollTop = 0;
  }
  function buy() {
    setQty(1);
    open("Buy Coupons");
  }
  useEffect(() => {
    const controller = new AbortController();
    const sync = () => setActive(location.hash.slice(1) || "home");
    sync();
    window.addEventListener("hashchange", sync);
    if(app.online) request("load", {}, controller.signal)
      .then((data) => {
        setError({});
        setState(data);
        setPhone(data.tickets[0]?.phone || "");
      })
      .catch((e) => {
        if (!controller.signal.aborted && navigator.onLine) setError({ spin: e.message });
      });
    return () => {
      controller.abort();
      window.removeEventListener("hashchange", sync);
    };
  }, [app.online]);

  async function checkout(e) {
    e.preventDefault();
    const { buyer, phone } = e.currentTarget.elements;
    setBusy(true);
    try {
      const data = await request("buy", {
        qty,
        name: buyer?.value,
        phone: phone?.value,
        price: state.price,
        seller: demoUrl ? undefined : new URLSearchParams(location.search).get("seller") || "",
      });
      setState(data);
      setPhone(data.tickets[0].phone);
      open("Coupons ready!");
    } catch (e) {
      setError({ dialog: e.message });
    } finally {
      setBusy(false);
    }
  }
  function useTicket(ticket) {
    if (!demoUrl) form.current.elements.phone.value = ticket.phone;
    form.current.elements.code.value = ticket.code;
    setPhone(ticket.phone);
    setError({});
    dialog.current.close();
    location.hash = "draw";
    document.querySelector("#draw").scrollIntoView();
  }
  async function play(action) {
    if (busy) return;
    setBusy(true);
    setError({});
    const extra = action === "bonus",
      inputs = form.current.elements;
    const number = extra || demoUrl ? phone : inputs.phone.value;
    try {
      const data = await request(action, {
        phone: demoUrl ? undefined : number,
        code: inputs.code.value,
      });
      setAngles((prev) => ({
        ...prev,
        [action]:
          (Math.ceil(prev[action] / 360) + 6) * 360 -
          data.index * (extra ? 60 : 45),
      }));
      await new Promise((done) =>
        setTimeout(
          done,
          matchMedia("(prefers-reduced-motion: reduce)").matches ? 10 : 3450,
        ),
      );
      setState(data);
      setPhone(number);
      if (!extra) inputs.code.value = "";
      open("You won!");
    } catch (e) {
      setError({ [action]: e.message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {app.info}
      <header>
        <div className="wrap bar">
          <a className="brand" href="#home">
            <Gift />
            Macyans
          </a>
          <nav className={menu ? "open" : ""} onClick={() => setMenu(false)}>
            <a className={active === "home" ? "active" : ""} href="#home">
              Home
            </a>
            <a className={active === "prizes" ? "active" : ""} href="#prizes">
              Prizes
            </a>
            <a className={active === "draw" ? "active" : ""} href="#draw">
              Lucky Draw
            </a>
            <a className={active === "bonus" ? "active" : ""} href="#bonus">
              Bonus Spin
            </a>
            {app.button}
          </nav>
          <button disabled={!app.online} className="green wallet" onClick={() => open("My Coupons")}>
            <Ticket />
            My Coupons
          </button>
          <button
            className="menu"
            onClick={() => setMenu(!menu)}
            aria-label="Toggle navigation" aria-expanded={menu}
          >
            {menu?<X/>:<Menu/>}
          </button>
        </div>
      </header>
      <main>
        <section className="hero">
          <div className="wrap">
            <div className="eyebrow">
              <Snowflake /> Macyans presents <b>✦</b>
            </div>
            <h1>
              Christmas
              <br />
              <em>Lucky Draw</em>
            </h1>
            <p>{demoUrl ? "Try the demo draw. No real payments or prizes." : "Buy a coupon, spin the wheel & win prizes!"}</p>
            <div className="actions">
              <button className="red buy" onClick={buy} disabled={!app.online}>
                <Ticket />
                {demoUrl ? "Try Coupon" : "Buy Coupon"} <span>₹{state.price}</span>
              </button>
              <button className="how" onClick={() => open("How it works")}>
                <CirclePlay />
                How it works
              </button>
            </div>
          </div>
        </section>
        <section className="wrap" id="prizes">
          <h2 className="sectionTitle">
            <span>✦</span>Prizes to Win<span>✦</span>
          </h2>
          <div className="cards">
            {state.prizes.map((p, i) => (
              <article className="card" key={i}>
                <div>
                  <div className="rank">
                    {i ? <Trophy /> : <Crown />}
                    {["Bumper", "2nd", "3rd", "4th"][i]} Prize
                  </div>
                  <h3>{p}</h3>
                </div>
                <img alt="" src={base + "/p" + i + ".webp"} />
              </article>
            ))}
          </div>
        </section>
        <section className="wrap panel" id="draw">
          <Wheel angle={angles.spin} />
          <form
            id="spin"
            ref={form}
            onSubmit={(e) => {
              e.preventDefault();
              play("spin");
            }}
          >
            <div className="eyebrow">
              <Sparkles /> Lucky draw
            </div>
            <h2>Spin to Win</h2>
            <p>{demoUrl ? "Select a demo coupon in My Coupons or enter its code." : "Enter your purchase details to spin the wheel."}</p>
            {!demoUrl && (
            <label>
              Mobile number
              <div className="phone">
                <span>+91</span>
                <input
                  type="tel"
                  autoComplete="tel-national"
                  name="phone"
                  placeholder="Enter mobile number"
                  pattern="[6-9][0-9]{9}"
                  maxLength="10"
                  required
                />
              </div>
            </label>)}
            <label>
              5-digit coupon code
              <input
                name="code"
                inputMode="numeric"
                placeholder="Enter coupon code"
                pattern="[0-9]{5}"
                required
                maxLength="5"
              />
            </label>
            <small role="alert">{error.spin}</small>
            <button disabled={busy || !app.online} className="red">
              <RotateCw />
              Spin the Wheel
            </button>
            <button type="button" className="link buy" onClick={buy} disabled={!app.online}>
              Buy a coupon
            </button>
          </form>
        </section>
        <section className="wrap panel" id="bonus">
          <Wheel angle={angles.bonus} cash={state.cash} />
          <div className="bonusInfo">
            <div className="eyebrow">
              <Coins />
              Bonus spin
            </div>
            <h2>Win up to ₹1,000</h2>
            <p>
              Collect five coupons {demoUrl ? "in this browser" : "with the same mobile number"} to unlock one bonus cash spin.
            </p>
            <div id="progress">
              {!demoUrl && phones.length > 0 && (
                <select
                  aria-label="Bonus mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                >
                  {phones.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              )}
              <b>{count} of 5 coupons collected</b>
              <div className="slots">
                {[1, 2, 3, 4, 5].map((i) => (
                  <b key={i} className={i <= count ? "on" : ""}>
                    {i <= count ? "✓" : i}
                  </b>
                ))}
              </div>
            </div>
            <small role="alert">{error.bonus}</small>
            <button
              className="red"
              id="bonusBtn"
              disabled={!!won || busy || !app.online}
              onClick={count === 5 ? () => play("bonus") : buy}
            >
              {won
                ? "Bonus won · " + won.result
                : count === 5
                  ? "Spin for Cash"
                  : "Buy Coupons"}
            </button>
          </div>
        </section>
      </main>
      <footer className="wrap">
        <span>© 2026 Macyans · Demo draw <span className="version">v{app.version}</span></span>
        {app.button}
        <button className="how" onClick={() => open("How it works")}>
          How it works
        </button>
        {state.preview ? <button id="admin" onClick={() => open("Admin sign in")}>
          Admin
        </button> : <a id="admin" href={base+"/admin/"}>Admin</a>}
      </footer>

      <dialog aria-labelledby="title" ref={dialog} onClose={() => setTitle("")}>
        <button
          aria-label="Close"
          className="close"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        <div id="content">
          {!app.online&&<small role="status">Reconnect to use your coupons.</small>}
          <h2 id="title">{title}</h2>
          {title === "Buy Coupons" && (
            <form id="checkout" onSubmit={checkout}>
              {!demoUrl && <>
              <label>
                Full name
                <input
                  name="buyer"
                  placeholder="Enter full name"
                  required
                  maxLength="60"
                  autoComplete="name"
                  defaultValue={records[0]?.name}
                />
              </label>
              <label>
                Mobile number
                <div className="phone">
                  <span>+91</span>
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={phone}
                    placeholder="10-digit number"
                    required
                    maxLength="10"
                    pattern="[6-9][0-9]{9}"
                  />
                </div>
              </label></>}
              <div className="row">
                <b>₹{state.price} per coupon</b>
                <button
                  type="button"
                  aria-label="Decrease"
                  onClick={() => setQty(Math.max(1, qty - 1))}
                >
                  −
                </button>
                <strong>{qty}</strong>
                <button
                  type="button"
                  aria-label="Increase"
                  onClick={() => setQty(Math.min(20, qty + 1))}
                >
                  +
                </button>
              </div>
              <p className="notice">
                Demo checkout. No payment will be taken. {!demoUrl && "Use sample details."}
                Coupons are saved for this browser.
              </p>
              <button className="red" disabled={busy || !app.online}>
                {demoUrl ? "Get demo coupons" : <>Get coupons · ₹{qty * state.price}</>}
              </button>
            </form>
          )}
          {["My Coupons", "Coupons ready!"].includes(title) && (
            <>
              <p>
                {state.tickets.length
                  ? "Select an unused coupon to fill in your draw details."
                  : "Your coupons and spin results will appear here after checkout."}
              </p>
              {state.tickets.map((t) => (
                <div key={t.rowid} className="row coupon">
                  <div>
                    <b>{t.code || "Bonus"}</b>
                    <br />
                    {t.phone}
                  </div>
                  {t.result ? (
                    "Won " + t.result
                  ) : (
                    <button data-use={t.rowid} onClick={() => useTicket(t)}>
                      Use coupon
                    </button>
                  )}
                </div>
              ))}
              <button className="green" onClick={buy} disabled={!app.online}>
                Buy Coupons
              </button>
            </>
          )}
          {title === "How it works" && (
            <>
              <ol>
                <li>
                  {demoUrl ? "Get a free demo coupon. No payment or personal details are needed." : <>Buy a ₹{state.price} coupon using a name and mobile number.</>}
                </li>
                <li>
                  Choose Use coupon in My Coupons. Spin once per code for a
                  prize or a ₹50 gift voucher.
                </li>
                <li>
                  Collect five coupons {demoUrl ? "in this browser" : "on the same number"} to unlock one bonus
                  spin worth up to ₹1,000.
                </li>
              </ol>
              <p className="notice">
                Demo only. Use this browser to access your coupons. Clearing
                site data removes access.
              </p>
              <button className="red" onClick={buy} disabled={!app.online}>
                Buy Coupon
              </button>
            </>
          )}
          {title === "You won!" && (
            <>
              <h3>{state.result}</h3>
              <p>
                Demo result saved to My Coupons. No real prizes or payments.
              </p>
              <button className="green" onClick={() => open("My Coupons")}>
                My Coupons
              </button>
            </>
          )}
          {!process.env.NEXT_PUBLIC_DEMO_URL && title.startsWith("Admin") && (
            <Admin
              request={request}
              onSave={(data) => {
                setTitle("Admin · Draw management");
                setState((prev) => ({
                  ...prev,
                  price: data.price,
                  prizes: data.prizes,
                }));
              }}
            />
          )}
          <small role="alert">{error.dialog}</small>
        </div>
      </dialog>
    </>
  );
}
