import "./globals.css";
const base=process.env.NEXT_PUBLIC_BASE_PATH || "";
export const metadata = {
  title:"Macyans • Christmas Lucky Draw",
  description:"Explore the Christmas prizes and try the Macyans demo draw.",
  manifest:base+"/manifest.webmanifest",
  icons:{icon:base+"/icon-192.png",apple:base+"/icon-180.png"},
  appleWebApp:{capable:true,title:"Macyans",statusBarStyle:"default"},
};
export const viewport = { themeColor:"#094531",width:"device-width",initialScale:1 };
export default function Layout({ children }) {
  return <html lang="en-IN"><body id="home">{children}</body></html>;
}
