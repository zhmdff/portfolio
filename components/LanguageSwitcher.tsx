"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { localizedPath, stripLang } from "@/lib/i18n";

// Real links (not buttons) so crawlers can reach both language versions of every page.
export default function LanguageSwitcher() {
  const { language } = useLanguage();
  const path = stripLang(usePathname() ?? "/");

  return (
    <div className="flex items-center gap-4 text-[10px] uppercase tracking-widest font-medium">
      <Link
        href={localizedPath("az", path)}
        hrefLang="az"
        className={`transition-opacity hover:opacity-100 ${language === "az" ? "opacity-100 underline underline-offset-4" : "opacity-60"}`}
      >
        AZ
      </Link>
      <div className="w-px h-3 bg-foreground/20"></div>
      <Link
        href={localizedPath("en", path)}
        hrefLang="en"
        className={`transition-opacity hover:opacity-100 ${language === "en" ? "opacity-100 underline underline-offset-4" : "opacity-60"}`}
      >
        EN
      </Link>
    </div>
  );
}
