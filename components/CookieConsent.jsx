"use client";

import { useEffect } from "react";
import * as CC from "vanilla-cookieconsent";

// Wire consent to Google Consent Mode v2. gtag is called only if present, so
// this is a no-op until GA is added, and starts gating analytics the moment it is.
function applyConsent() {
  const analytics = CC.acceptedCategory("analytics");
  if (typeof window !== "undefined" && typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      analytics_storage: analytics ? "granted" : "denied",
    });
  }
}

const TR = {
  de: {
    consentModal: {
      title: "Wir verwenden Cookies",
      description:
        "GBScout nutzt technisch notwendige Cookies. Mit deiner Zustimmung setzen wir außerdem Analyse-Cookies, um die Seite zu verbessern.",
      acceptAllBtn: "Alle akzeptieren",
      acceptNecessaryBtn: "Nur notwendige",
      showPreferencesBtn: "Einstellungen",
      footer: '<a href="/privacy" hreflang="en">Datenschutzerklärung (Englisch)</a>',
    },
    preferencesModal: {
      title: "Cookie-Einstellungen",
      acceptAllBtn: "Alle akzeptieren",
      acceptNecessaryBtn: "Nur notwendige",
      savePreferencesBtn: "Auswahl speichern",
      closeIconLabel: "Schließen",
      sections: [
        {
          title: "Verwendung von Cookies",
          description: "Wir verwenden Cookies für die Grundfunktionen der Seite und um sie zu verbessern. Du kannst unten je Kategorie wählen.",
        },
        {
          title: "Technisch notwendig",
          description: "Für den Betrieb der Seite erforderlich. Kann nicht deaktiviert werden.",
          linkedCategory: "necessary",
        },
        {
          title: "Analyse",
          description: "Hilft uns zu verstehen, wie die Seite genutzt wird, damit wir sie verbessern können.",
          linkedCategory: "analytics",
        },
        {
          title: "Mehr Informationen",
          description: 'Fragen zu unseren Cookies? Lies die <a href="/privacy" hreflang="en">Datenschutzerklärung (Englisch)</a>.',
        },
      ],
    },
  },
  en: {
    consentModal: {
      title: "We use cookies",
      description:
        "GBScout uses strictly necessary cookies to function. With your consent we also set analytics cookies to improve the site.",
      acceptAllBtn: "Accept all",
      acceptNecessaryBtn: "Necessary only",
      showPreferencesBtn: "Manage preferences",
      footer: '<a href="/privacy">Privacy policy</a>',
    },
    preferencesModal: {
      title: "Cookie preferences",
      acceptAllBtn: "Accept all",
      acceptNecessaryBtn: "Necessary only",
      savePreferencesBtn: "Save preferences",
      closeIconLabel: "Close",
      sections: [
        {
          title: "Cookie usage",
          description:
            "We use cookies to run the core site features and to improve your experience. Choose per category below.",
        },
        {
          title: "Strictly necessary",
          description:
            "Required for the site to work. Cannot be disabled.",
          linkedCategory: "necessary",
        },
        {
          title: "Analytics",
          description:
            "Helps us understand how the site is used so we can improve it.",
          linkedCategory: "analytics",
        },
        {
          title: "More information",
          description:
            'Questions about our cookies? Read the <a href="/privacy">privacy policy</a>.',
        },
      ],
    },
  },
};

export default function CookieConsent({ lang = "en" }) {
  useEffect(() => {
    CC.run({
      guiOptions: {
        consentModal: { layout: "box", position: "bottom left" },
        preferencesModal: { layout: "box" },
      },
      categories: {
        necessary: { enabled: true, readOnly: true },
        analytics: {},
      },
      language: { default: lang, translations: TR },
      onFirstConsent: applyConsent,
      onConsent: applyConsent,
      onChange: applyConsent,
    });
  }, [lang]);

  return (
    <button
      type="button"
      className="gbs-cc-revisit"
      aria-label={lang === "de" ? "Cookie-Einstellungen" : "Cookie preferences"}
      onClick={() => CC.showPreferences()}
    >
      Cookies
    </button>
  );
}
