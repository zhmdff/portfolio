import { MetadataRoute } from "next";
import { fetchPortfolioList } from "@/lib/portfolio-api";
import { SITE_URL, localizedPath } from "@/lib/i18n";

// One entry per language for every page, each listing both language versions.
function entries(path: string, changeFrequency: "monthly" | "weekly", priority: number): MetadataRoute.Sitemap {
  const languages = { az: SITE_URL + localizedPath("az", path), en: SITE_URL + localizedPath("en", path) };
  return Object.values(languages).map((url) => ({
    url,
    lastModified: new Date(),
    changeFrequency,
    priority,
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries = [
    ...entries("/", "monthly", 1),
    ...entries("/about", "monthly", 0.9),
    ...entries("/projects", "weekly", 0.9),
  ];

  try {
    const projects = await fetchPortfolioList();
    return [...staticEntries, ...projects.flatMap((p) => entries(`/projects/${p.Slug}`, "monthly", 0.8))];
  } catch {
    return staticEntries;
  }
}
