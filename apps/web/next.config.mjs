import { execFileSync } from "node:child_process";
import { createMDX } from "fumadocs-mdx/next";

// The header shows the day of the newest commit.
const [, month, day] = execFileSync("git", ["log", "-1", "--format=%cs"], {
  encoding: "utf8",
})
  .trim()
  .split("-")
  .map(Number);
const siteUpdated = new Date(Date.UTC(2000, month - 1, day)).toLocaleDateString(
  "en-US",
  { month: "short", day: "numeric", timeZone: "UTC" },
);

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  env: { SITE_UPDATED: siteUpdated },
  output: "export",
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  basePath: "",
  images: { unoptimized: true },
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  serverExternalPackages: [
    "ts-morph",
    "typescript",
    "oxc-transform",
    "twoslash",
  ],
};

export default withMDX(config);
