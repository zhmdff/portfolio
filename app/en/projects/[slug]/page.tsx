import type { Metadata } from "next";
import ProjectDetailPage, { projectMetadata } from "@/app/projects/[slug]/ProjectDetailPage";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return projectMetadata("en", (await params).slug);
}

export default async function Page({ params }: PageProps) {
  return <ProjectDetailPage lang="en" slug={(await params).slug} />;
}
