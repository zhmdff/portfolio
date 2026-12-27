import Image from "next/image";
import Link from "next/link";
import { useCallback, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { imageUrl, PortfolioListItem } from "@/lib/portfolio-api";

export function ProjectCardSkeleton() {
  return (
    <div className="block space-y-6" aria-hidden="true">
      <div className="relative aspect-video overflow-hidden border border-border bg-foreground/[0.03]">
        <div className="absolute inset-0 sm:inset-[2.5%] overflow-hidden">
          <div className="h-full w-full animate-pulse bg-foreground/[0.06]" />
        </div>
      </div>
      <div className="space-y-4">
        <div className="h-8 w-2/3 animate-pulse bg-foreground/[0.08]" />
        <div className="flex flex-wrap gap-2">
          <div className="h-6 w-16 animate-pulse border border-border bg-foreground/[0.04]" />
          <div className="h-6 w-20 animate-pulse border border-border bg-foreground/[0.04]" />
          <div className="h-6 w-12 animate-pulse border border-border bg-foreground/[0.04]" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-full animate-pulse bg-foreground/[0.05]" />
          <div className="h-4 w-4/5 animate-pulse bg-foreground/[0.05]" />
        </div>
      </div>
    </div>
  );
}

export default function ProjectCard({ project }: { project: PortfolioListItem }) {
  const { language, href } = useLanguage();
  const projectName = language === "en" ? project.NameEn : project.Name;
  const projectDescription = language === "en" ? project.DescriptionEn : project.Description;
  const [imageLoaded, setImageLoaded] = useState(false);
  const src = imageUrl(project.Image);

  const handleImageRef = useCallback((img: HTMLImageElement | null) => {
    if (img && img.complete && img.naturalWidth > 0) {
      setImageLoaded(true);
    }
  }, []);

  return (
    <Link href={href(`/projects/${project.Slug}`)} className="group block space-y-6">
      <div className="relative aspect-video overflow-hidden border border-border group-hover:border-foreground/20 transition-colors duration-300 bg-foreground/[0.03]">
        <div className="absolute inset-0 sm:inset-[2.5%] group-hover:inset-0 transition-all duration-500 ease-out overflow-hidden">
          {src && (
            <Image
              ref={handleImageRef}
              src={src}
              alt={projectName}
              fill
              sizes="(min-width: 1024px) 352px, (min-width: 768px) 50vw, 100vw"
              className={`object-cover transition-opacity duration-500 ${imageLoaded ? "opacity-100" : "opacity-0"}`}
              onLoad={() => setImageLoaded(true)}
            />
          )}
        </div>
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors duration-300 pointer-events-none" />
      </div>

      <div className="space-y-4">
        <div className="flex justify-between items-start">
          <h3 className="text-2xl font-light tracking-tight group-hover:translate-x-1 transition-transform duration-500">
            {projectName}
          </h3>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="w-5 h-5 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all duration-500">
            <path d="M7 17L17 7M17 7H7M17 7V17" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div className="flex flex-wrap gap-2">
          {project.Tags.map((tag) => (
            <span key={tag} className="text-[10px] uppercase tracking-widest text-foreground/60 px-2 py-1 border border-border">
              {tag}
            </span>
          ))}
        </div>

        {projectDescription && (
          <p className="text-sm text-foreground/60 line-clamp-2 font-light leading-relaxed group-hover:text-foreground/80 transition-colors">
            {projectDescription}
          </p>
        )}
      </div>
    </Link>
  );
}
