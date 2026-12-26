import type { Metadata } from "next";
import { fetchPortfolioList, PortfolioListItem } from "@/lib/portfolio-api";
import type { Language } from "@/lib/translations";
import { localizedAlternates } from "@/lib/i18n";
import ProjectsClient from "./ProjectsClient";

const SEO: Record<Language, { title: string; description: string }> = {
  az: { title: "Layihələr", description: "Mahmud Əhmədovun (zhmdff) web, proqram təminatı və paket layihələri." },
  en: { title: "Projects", description: "Web, software, and package projects by Mahmud Ahmadov (zhmdff)." },
};

export function projectsMetadata(lang: Language): Metadata {
  return {
    title: SEO[lang].title,
    description: SEO[lang].description,
    alternates: localizedAlternates(lang, "/projects"),
  };
}

export default async function ProjectsPage() {
  let projects: PortfolioListItem[] = [];
  try {
    projects = await fetchPortfolioList();
  } catch {
    projects = [];
  }
  return <ProjectsClient projects={projects} />;
}
