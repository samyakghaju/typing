import type { Metadata } from "next";
import "./globals.css";

const favicon =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect x="1" y="1.5" width="14" height="13" rx="3.5" fill="#4a7c6b"/><rect x="3.5" y="3.5" width="9" height="7" rx="2" fill="#fdfbf7"/><rect x="5.5" y="8" width="5" height="1.25" rx="0.6" fill="#4a7c6b"/></svg>',
  );

const TITLE = "samyaktypes — multiplayer typing race";
const DESCRIPTION =
  "A multiplayer typing race game: race your friends as real cars, or practice solo with a cozy typing test.";

export const metadata: Metadata = {
  // absolute base so the share image resolves; Render sets RENDER_EXTERNAL_URL, or set NEXT_PUBLIC_SITE_URL
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? process.env.RENDER_EXTERNAL_URL ?? "http://localhost:3000"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    url: "/",
    siteName: "samyaktypes",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "samyaktypes keyboard" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og.jpg"] },
  icons: { icon: favicon },
  other: { "theme-color": "#f2f1ea" },
};

const THEME_SCRIPT = `try{var p=JSON.parse(localStorage.getItem("samyaktypes:prefs")||"{}");var t=p.theme||(p.night===true?"dark":p.night===false?"light":"system");if(t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("night")}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
