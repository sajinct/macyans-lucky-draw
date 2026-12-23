import { useState } from "react";

export default function Admin({ request, onSave }) {
  const [password, setPassword] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = new FormData(form);
    let change = {};
    if (form.id === "settings")
      change = {
        settings: {
          price: Number(fields.get("price")),
          prizes: fields.getAll("prize"),
        },
      };
    if (form.id === "seller")
      change = {
        seller: fields.get("seller"),
        quota: Number(fields.get("quota")),
      };
    try {
      const result = await request("admin", { password, ...change });
      setError("");
      setData(result);
      onSave(result);
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <>
      <small role="alert">{error}</small>
      {!data ? (
        <form onSubmit={submit}>
          <label>
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="green">Sign in</button>
        </form>
      ) : (
        <>
          <form id="settings" onSubmit={submit}>
            <label>
              Price per coupon (₹)
              <input
                name="price"
                type="number"
                required
                min="1"
                max="100000"
                defaultValue={data.price}
              />
            </label>
            {data.prizes.map((p, i) => (
              <label key={i}>
                Prize {i + 1}
                <input name="prize" required maxLength="40" defaultValue={p} />
              </label>
            ))}
            <button className="green">Save changes</button>
          </form>
          <h3 className="row">Seller links</h3>
          {data.sellers.map((s) => (
            <p key={s.id}>
              {location.origin}/?seller={s.id} · {s.sold} / {s.quota} sold
            </p>
          ))}
          <form className="row" id="seller" onSubmit={submit}>
            <input
              name="seller"
              required
              placeholder="Seller ID"
              aria-label="Seller ID"
            />
            <input
              name="quota"
              required
              min="0"
              type="number"
              aria-label="Total quota"
              placeholder="Quota"
            />
            <button>Set quota</button>
          </form>
          <h3 className="row">Latest demo sales &amp; results</h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Buyer</th>
                  <th>Phone</th>
                  <th>Code</th>
                  <th>Seller</th>
                  <th>₹</th>
                  <th>Result</th>
                  <th>UTC</th>
                </tr>
              </thead>
              <tbody>
                {data.sales.map((t, i) => (
                  <tr key={i}>
                    {[
                      "name",
                      "phone",
                      "code",
                      "seller",
                      "price",
                      "result",
                      "created",
                    ].map((k) => (
                      <td key={k}>{t[k]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
