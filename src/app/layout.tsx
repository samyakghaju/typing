import type { Metadata } from "next";
import "./globals.css";

const favicon =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect x="1" y="1.5" width="14" height="13" rx="3.5" fill="#c2410c"/><rect x="3.5" y="3.5" width="9" height="7" rx="2" fill="#fdfbf7"/><rect x="5.5" y="8" width="5" height="1.25" rx="0.6" fill="#c2410c"/></svg>',
  );

export const metadata: Metadata = {
  title: "samyaktypes — typing practice",
  description:
    "A minimal typing test inspired by Monkeytype. Test yourself in various modes and track your speed.",
  icons: { icon: favicon },
  other: { "theme-color": "#f7f4ee" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
