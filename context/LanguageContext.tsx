"use client";

import { createContext, useContext, ReactNode, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Language } from "@/lib/translations";
import { langFromPath, localizedPath } from "@/lib/i18n";

interface LanguageContextType {
  language: Language;
  /** Prefix an unlocalized path ("/projects") with the current language. */
  href: (path: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// The URL is the single source of truth, so server-rendered HTML is already in the right language.
export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = langFromPath(usePathname() ?? "/");

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, href: (path) => localizedPath(language, path) }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
