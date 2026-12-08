import type { MetadataRoute } from "next";
import { getPosts, getProjects } from "@/lib/content";
import { locales } from "@/lib/i18n";
import { siteUrl } from "@/lib/url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const out: MetadataRoute.Sitemap = [];
  for (const lang of locales) {
    out.push({ url: `${siteUrl}/${lang}` }, { url: `${siteUrl}/${lang}/writing` });
    for (const p of await getProjects(lang)) out.push({ url: `${siteUrl}/${lang}/work/${p.slug}` });
    for (const p of await getPosts(lang))
      if (!p.draft) out.push({ url: `${siteUrl}/${lang}/writing/${p.slug}`, lastModified: p.date });
  }
  return out;
}
