import { fullDate } from "@/lib/format";
import { providerName } from "@/lib/providers";

// Shown when a page uses the last prices we could verify, because the provider's prices could not
// be fetched for a while (see lapsedSince in lib/data.js). `lapsed` = [{ provider, since }].
export default function LapsedNotice({ lapsed, className = "mt-4" }) {
  if (!lapsed?.length) return null;
  return (
    <div className={`${className} max-w-3xl rounded-xl border border-amber-300 bg-amber-50 px-5 py-3 text-sm text-pretty text-stone-800`}>
      {lapsed.map(({ provider, since }) => (
        <p key={provider}>
          We have not been able to refresh {providerName(provider)}&rsquo;s prices since {fullDate(since)}. The prices on this
          page are the last ones we checked. They do not count in our destination rankings until they update.
        </p>
      ))}
    </div>
  );
}
