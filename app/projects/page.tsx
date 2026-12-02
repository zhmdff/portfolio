import type { Metadata } from "next";
import ProjectsPage, { projectsMetadata } from "./ProjectsPage";

export const metadata: Metadata = projectsMetadata("az");

export default ProjectsPage;
