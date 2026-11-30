import { SITE } from "@/lib/site";

// Kleine, sobere byline voor E-E-A-T. Leeg-veilig: zonder auteursnaam rendert er niets.
// Geen verzonnen referenties -- enkel de naam en rol uit lib/site.js.
export default function Byline({ className = "" }) {
  const { name, role } = SITE.author || {};
  if (!name) return null;
  return (
    <p className={`text-sm text-stone-500 ${className}`}>
      Researched by {name}
      {role ? `, ${role}` : ""}.
    </p>
  );
}
