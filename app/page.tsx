import type { Metadata } from "next";
import HomePage, { homeMetadata } from "./HomePage";

export const revalidate = 300;
export const metadata: Metadata = homeMetadata("az");

export default HomePage;
