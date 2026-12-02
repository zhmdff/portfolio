import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import { fetchPortfolioDetail, downloadUrl, imageUrl, PortfolioDetail } from "@/lib/portfolio-api";
import type { Language } from "@/lib/translations";
import { SITE_URL, localizedAlternates, localizedPath, ogLocale } from "@/lib/i18n";
import DetailClient from "./DetailClient";

// Each language falls back to the other when its field is empty.
function texts(project: PortfolioDetail, lang: Language) {
  return lang === "en"
    ? { name: project.NameEn || project.Name, description: project.DescriptionEn || project.Description }
    : { name: project.Name || project.NameEn, description: project.Description || project.DescriptionEn };
}

export async function projectMetadata(lang: Language, slug: string): Promise<Metadata> {
  const project = await fetchPortfolioDetail(slug);
  if (!project) {
    return { title: lang === "en" ? "Project not found" : "Layihə tapılmadı" };
  }

  const { name: title, description: fullDescription } = texts(project, lang);
  const description =
    fullDescription.slice(0, 160) ||
    (lang === "en"
      ? `${title} — project by Mahmud Ahmadov (zhmdff).`
      : `${title} — Mahmud Əhmədovun (zhmdff) layihəsi.`);
  const alternates = localizedAlternates(lang, `/projects/${project.Slug}`);
  const ogImage = imageUrl(project.Image) ?? `${SITE_URL}/icon.jpg`;

  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "article",
      url: alternates?.canonical as string,
      locale: ogLocale(lang),
      title: `${title} | Mahmud Ahmadov`,
      description,
      siteName: "Mahmud Ahmadov Portfolio",
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Mahmud Ahmadov`,
      description,
      images: [ogImage],
      creator: "@zhmdff",
    },
    robots: { index: true, follow: true },
  };
}

export default async function ProjectDetailPage({ lang, slug }: { lang: Language; slug: string }) {
  const project = await fetchPortfolioDetail(slug);
  if (!project) notFound();

  const { name, description } = texts(project, lang);
  const image = imageUrl(project.Image);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": project.FileName ? "SoftwareApplication" : "CreativeWork",
    name,
    alternateName: project.Name !== project.NameEn ? [project.Name, project.NameEn] : undefined,
    description,
    inLanguage: lang,
    url: SITE_URL + localizedPath(lang, `/projects/${project.Slug}`),
    image: image ? [image] : undefined,
    keywords: project.Tags.length ? project.Tags.join(", ") : undefined,
    author: {
      "@type": "Person",
      name: "Mahmud Ahmadov",
      alternateName: "zhmdff",
      url: SITE_URL,
    },
    ...(project.FileName
      ? {
          applicationCategory: "DeveloperApplication",
          operatingSystem: project.Platform ?? undefined,
          softwareVersion: project.Version ?? undefined,
          downloadUrl: downloadUrl(project.Id),
        }
      : {}),
    ...(project.Url ? { sameAs: [project.Url] } : {}),
  };

  return (
    <>
      <Script
        id={`json-ld-project-${project.Slug}`}
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DetailClient project={project} downloadHref={downloadUrl(project.Id)} />
    </>
  );
}
