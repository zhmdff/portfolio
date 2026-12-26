import type { Metadata } from "next";
import { fetchPinnedPortfolioListServer } from "@/lib/portfolio-api";
import type { Language } from "@/lib/translations";
import { localizedAlternates } from "@/lib/i18n";
import HomeClient from "./HomeClient";

const DESCRIPTION: Record<Language, string> = {
  az: "Mahmud Əhmədov (zhmdff) C#, .NET, sistem arxitekturası və yüksək performanslı web və oyun sistemləri üzrə ixtisaslaşmış freelance software developerdir.",
  en: "Mahmud Ahmadov (zhmdff) is a freelance software developer specializing in C#, .NET, system architecture, and high-performance web and game systems.",
};

export function homeMetadata(lang: Language): Metadata {
  return {
    description: DESCRIPTION[lang],
    alternates: localizedAlternates(lang, "/"),
  };
}

export default async function HomePage() {
  const [webProjects, softwareProjects, packageProjects] = await Promise.all([
    fetchPinnedPortfolioListServer("web"),
    fetchPinnedPortfolioListServer("software"),
    fetchPinnedPortfolioListServer("package"),
  ]);
  return (
    <HomeClient
      webProjects={webProjects}
      softwareProjects={softwareProjects}
      packageProjects={packageProjects}
    />
  );
}
