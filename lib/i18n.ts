import type { Metadata } from "next";
import type { Language } from "./translations";

// Azerbaijani lives at the root ("/projects"), English under "/en" ("/en/projects").
export const SITE_URL = "https://zhmdff.com";

export function langFromPath(pathname: string): Language {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "az";
}

export function stripLang(pathname: string): string {
  return langFromPath(pathname) === "en" ? pathname.slice(3) || "/" : pathname;
}

export function localizedPath(lang: Language, path: string): string {
  if (lang === "az") return path;
  return path === "/" ? "/en" : `/en${path}`;
}

export function localizedAlternates(lang: Language, path: string): Metadata["alternates"] {
  return {
    canonical: SITE_URL + localizedPath(lang, path),
    languages: {
      az: SITE_URL + localizedPath("az", path),
      en: SITE_URL + localizedPath("en", path),
      "x-default": SITE_URL + localizedPath("en", path),
    },
  };
}

export const ogLocale = (lang: Language) => (lang === "az" ? "az_AZ" : "en_US");
