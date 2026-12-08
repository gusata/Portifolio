import { getPosts, getSite } from "@/lib/content";
import { locales, type Locale } from "@/lib/i18n";
import { siteUrl } from "@/lib/url";

export const dynamic = "force-static";
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Locale;
  const [site, posts] = await Promise.all([getSite(lang), getPosts(lang)]);
  const items = posts
    .filter((p) => !p.draft)
    .map((p) => {
      const url = `${siteUrl}/${lang}/writing/${p.slug}`;
      return `<item><title>${esc(p.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(p.date + "T12:00:00Z").toUTCString()}</pubDate><description>${esc(p.summary)}</description></item>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(site.name)}</title><link>${siteUrl}/${lang}/writing</link><description>${esc(site.seoDescription)}</description><language>${lang === "pt" ? "pt-BR" : "en"}</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
