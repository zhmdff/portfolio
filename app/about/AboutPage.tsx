import type { Metadata } from "next";
import type { Language } from "@/lib/translations";
import { SITE_URL, localizedAlternates, localizedPath, ogLocale } from "@/lib/i18n";
import AboutClient from "./AboutClient";


const SEO: Record<Language, { title: string; description: string }> = {
  az: {
    title: "Mahmud Əhmədov (zhmdff) haqqında",
    description:
      "Mahmud Əhmədov (zhmdff) C# və .NET üzərində backend arxitekturası, sistem dizaynı və oyun sistemləri ilə məşğul olan freelance software developerdir. Zhmdff.Auth, dauclem və Clipber layihələrinin müəllifi.",
  },
  en: {
    title: "About Mahmud Ahmadov (zhmdff)",
    description:
      "Mahmud Ahmadov (zhmdff) is a freelance software developer working on backend architecture, system design and game systems in C# and .NET. Author of Zhmdff.Auth, dauclem and Clipber.",
  },
};

export function aboutMetadata(lang: Language): Metadata {
  const alternates = localizedAlternates(lang, "/about");
  return {
    title: { absolute: `${SEO[lang].title} | Mahmud Ahmadov` },
    description: SEO[lang].description,
    alternates,
    openGraph: {
      type: "profile",
      url: alternates?.canonical as string,
      locale: ogLocale(lang),
      title: SEO[lang].title,
      description: SEO[lang].description,
      siteName: "Mahmud Ahmadov Portfolio",
      images: [{ url: "/icon.jpg", width: 1200, height: 630, alt: "Mahmud Ahmadov" }],
    },
  };
}

export default function AboutPage({ lang }: { lang: Language }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: SITE_URL + localizedPath(lang, "/about"),
    inLanguage: lang,
    mainEntity: {
      "@type": "Person",
      name: "Mahmud Ahmadov",
      alternateName: ["Mahmud Əhmədov", "Mahmud Ehmedov", "zhmdff"],
      url: SITE_URL,
      jobTitle: "Software Developer",
      description: SEO[lang].description,
      knowsAbout: ["C#", ".NET", "ASP.NET Core", "System design", "Backend architecture", "Next.js", "Rust", "Game development"],
      sameAs: [
        "https://github.com/zhmdff",
        "https://linkedin.com/in/zhmdff",
        "https://twitter.com/zhmdff",
        "https://instagram.com/zhmdff",
      ],
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <AboutClient />
    </>
  );
}
