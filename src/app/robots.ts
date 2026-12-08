import type { MetadataRoute } from "next";
import { allowIndexing } from "@/lib/indexing";

export default function robots(): MetadataRoute.Robots {
  return allowIndexing
    ? { rules: { userAgent: "*", allow: "/", disallow: ["/auth/", "/api/"] } }
    : { rules: { userAgent: "*", disallow: "/" } };
}
