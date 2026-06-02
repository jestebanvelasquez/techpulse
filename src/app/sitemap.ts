import type { MetadataRoute } from "next";
import { TOPICS } from "@/domain";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://techpulse.app";

  // Static pages + topic pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "hourly" as const,
      priority: 1,
    },
    ...TOPICS.map((topic) => ({
      url: `${baseUrl}/topic/${topic}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];

  return staticPages;
}
