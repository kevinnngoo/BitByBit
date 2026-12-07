import path from "node:path";
import type { NextConfig } from "next";

/**
 * STATIC_EXPORT=1 builds a fully static copy (out/) for previews and simple
 * hosting. Guest mode needs no server; cloud sync talks to Supabase directly.
 */
const staticExport = process.env.STATIC_EXPORT === "1";
const projectRoot = path.resolve(__dirname);

const nextConfig: NextConfig = {
  // Cache Components (partial prerendering) needs a server, so the static export opts out.
  ...(staticExport
    ? { output: "export" as const, trailingSlash: true }
    : {
        // Server-only routes (payments) are named `route.server.ts`, so the static export simply doesn't see them.
        pageExtensions: ["tsx", "ts", "jsx", "js", "server.ts"],
        cacheComponents: true,
        partialPrefetching: true,
        // The service worker must never be served stale, or app updates would be stuck behind it.
        async headers() {
          return [
            // Private beta: also covers files that have no meta tags (JSON, images).
            ...(process.env.NEXT_PUBLIC_ALLOW_INDEXING === "1"
              ? []
              : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]),
            {
              source: "/sw.js",
              headers: [
                { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
                { key: "Content-Type", value: "application/javascript; charset=utf-8" },
              ],
            },
          ];
        },
      }),
  // Pin the project root so a stray lockfile in a parent folder isn't picked up.
  outputFileTracingRoot: projectRoot,
  turbopack: {
    root: projectRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
