import type { Metadata } from "next";
import HomePage, { homeMetadata } from "@/app/HomePage";

export const revalidate = 300;
export const metadata: Metadata = homeMetadata("en");

export default HomePage;
