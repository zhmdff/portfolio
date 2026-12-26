import type { Metadata } from "next";
import ProjectsPage, { projectsMetadata } from "./ProjectsPage";

export const revalidate = 300;
export const metadata: Metadata = projectsMetadata("az");

export default ProjectsPage;
