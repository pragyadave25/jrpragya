import type { Metadata, Viewport } from "next";
import { Mukta, Rozha_One } from "next/font/google";
import type { ReactNode } from "react";
import { AccountProvider } from "@/components/account";
import { Header } from "@/components/ui";
import { festivalLinks, passesUrl, siteUrl } from "@/lib/config";
import "./globals.css";

const display = Rozha_One({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-display" });
const body = Mukta({ weight: ["400", "600", "700"], subsets: ["latin", "latin-ext"], variable: "--font-body" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Jairangam 2026", template: "%s | Jairangam 2026" },
  description: "The Jairangam 2026 programme: save events, get reminders and find your way there.",
};
export const viewport: Viewport = { themeColor: "#21114a" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${body.variable}`}>
      <body>
        <AccountProvider>
          <a className="skip" href="#main">Skip to content</a>
          <Header />
          <main id="main">{children}</main>
          <footer>
            <p className="logo">Jairangam 2026</p>
            <p>Passes are available on <a href={passesUrl} target="_blank" rel="noreferrer">Skillbox</a>. Times can change, so check here before you set out.</p>
            <ul>{festivalLinks.map(([label, href]) => <li key={href}><a href={href} target="_blank" rel="noreferrer">{label}</a></li>)}</ul>
          </footer>
        </AccountProvider>
      </body>
    </html>
  );
}
