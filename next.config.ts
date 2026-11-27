import type { NextConfig } from "next";

/**
 * STATIC_EXPORT=1 builds a fully static copy (out/) for previews and simple
 * hosting. Guest mode needs no server; cloud sync talks to Supabase directly.
 */
const staticExport = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  // Cache Components (partial prerendering) needs a server, so the static export opts out.
  ...(staticExport
    ? { output: "export" as const, trailingSlash: true }
    : { cacheComponents: true, partialPrefetching: true }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
