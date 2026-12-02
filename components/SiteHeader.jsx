import Link from "next/link";
import { SITE } from "@/lib/site";

export default function SiteHeader() {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="shrink-0 text-lg font-semibold text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
          {SITE.name}
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center justify-end gap-x-3 text-sm text-stone-600 sm:gap-x-5">
          <Link href="/esim" className="inline-flex min-h-11 items-center hover:text-stone-900">Destinations</Link>
          <Link href="/#compare" className="inline-flex min-h-11 items-center hover:text-stone-900">Compare</Link>
          <Link href="/methodology" className="inline-flex min-h-11 items-center hover:text-stone-900">Methodology</Link>
        </nav>
      </div>
    </header>
  );
}
