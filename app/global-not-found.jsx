import "./globals.css";
import "./_rim/site.css";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { sans, mono } from "@/lib/fonts";

// 404 voor URL's die bij geen route horen. Nodig omdat de site twee root-layouts heeft (Engels, Duits).
export const metadata = { title: "Page not found | GBScout", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="flex min-h-dvh flex-col bg-stone-50 font-sans text-stone-900 antialiased">
        <SiteHeader />
        <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-20">
          <h1 className="text-3xl font-semibold text-balance text-stone-900">Page not found</h1>
          <p className="mt-3 text-pretty text-stone-700">This page does not exist, or we do not have verified prices for it yet.</p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            Find an eSIM by destination
          </Link>
        </main>
      </body>
    </html>
  );
}
