"use client";

// Mail-link op /get-listed. Stuurt een GA4-event als gtag aanwezig is (GBScout heeft nog geen GA;
// dan doet dit niets). Aanmeldingen zijn intussen te tellen aan het vaste onderwerp in de inbox.
export default function ApplyEmailLink({ email, className }) {
  return (
    <a
      href={`mailto:${email}?subject=Listing%20on%20GBScout`}
      className={className}
      onClick={() => {
        if (typeof window !== "undefined" && typeof window.gtag === "function") {
          window.gtag("event", "get_listed_email", { page_path: "/get-listed" });
        }
      }}
    >
      {email}
    </a>
  );
}
