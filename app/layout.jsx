import "./globals.css";
export const metadata = { title: "Macyans • Christmas Lucky Draw" };
export default function Layout({ children }) {
  return (
    <html lang="en-IN">
      <body id="home">{children}</body>
    </html>
  );
}
