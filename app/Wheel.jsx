export default function Wheel({ cash, angle }) {
  const n = cash ? 6 : 8,
    step = 360 / n,
    id = cash ? "b" : "a",
    gold = "url(#" + id + ")";
  return (
    <div className="arena">
      <div className="wheel">
        <svg
          viewBox="-205 -205 410 410"
          style={{ transform: "rotate(" + angle + "deg)" }}
        >
          <linearGradient id={id} x2="0.3" y2="1">
            {["#fff9bf", "#df9524", "#ffec92", "#b36b0c", "#ffe797"].map(
              (color, i) => (
                <stop key={color} offset={i / 4} stopColor={color} />
              ),
            )}
          </linearGradient>
          <circle r="203" fill={gold} />
          <circle r="197" fill="#8e2915" />
          <circle r="177" fill={gold} />
          {Array.from({ length: 32 }, (_, i) => (
            <g key={i} transform={"rotate(" + i * 11.25 + ")"}>
              <circle cy="-187" r="6" fill="#e79834" />
              <circle cy="-187" r="4" fill="#fffbbe" />
            </g>
          ))}
          {Array.from({ length: n }, (_, i) => {
            const x = 172 * Math.sin(Math.PI / n),
              y = -172 * Math.cos(Math.PI / n);
            const fill = (
              cash
                ? ["#b51928", "#fff1cc", "#07523a"]
                : ["#ba1822", "#fff3d3", "#07523a", "#fff3d3"]
            )[i % (cash ? 3 : 4)];
            const text = cash
              ? "₹" + cash[i]
              : ["1st", "Gift", "2nd", "Gift", "3rd", "Gift", "4th", "Gift"][i];

            return (
              <g key={i} transform={"rotate(" + i * step + ")"}>
                <path
                  stroke={gold}
                  strokeWidth="3"
                  fill={fill}
                  d={
                    "M0 0 L" +
                    -x +
                    " " +
                    y +
                    " A172 172 0 0 1 " +
                    x +
                    " " +
                    y +
                    "Z"
                  }
                />
                <text
                  y="-112"
                  textAnchor="middle"
                  fontFamily="Georgia"
                  fontWeight="bold"
                  fontSize="26"
                  fill={fill.startsWith("#fff") ? "#a21b20" : "#ffebac"}
                >
                  {text}
                </text>
                <text textAnchor="middle" y="-72" fill="#e2a432" fontSize="32">
                  ★
                </text>
              </g>
            );
          })}
          <circle r="43" fill={gold} />
          <circle r="35" fill="#a7620a" />
          <circle r="33" fill={gold} />
          <text
            textAnchor="middle"
            y="7"
            fontSize="19"
            fontWeight="900"
            fill="#813813"
          >
            SPIN
          </text>
        </svg>
      </div>
    </div>
  );
}
