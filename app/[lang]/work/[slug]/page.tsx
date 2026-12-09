import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/CaseStudy";
import { getProject, getProjects, getSite } from "@/lib/content";
import { dict, locales, type Locale } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;
export async function generateStaticParams() {
  const out: { lang: string; slug: string }[] = [];
  for (const lang of locales) for (const p of await getProjects(lang)) out.push({ lang, slug: p.slug });
  return out;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const r = await getProject(slug, lang as Locale);
  if (!r) return {};
  const p = r.project;
  const image = p.thumb || (await getSite(lang as Locale)).shareImage;
  return {
    title: p.title,
    description: p.one,
    openGraph: { title: p.title, description: p.one, images: image ? [image] : undefined },
    alternates: {
      canonical: `/${lang}/work/${slug}`,
      languages: { en: `/en/work/${slug}`, "pt-BR": `/pt/work/${slug}` },
    },
  };
}

export default async function Page({ params }: Props) {
  const { lang, slug } = await params;
  const r = await getProject(slug, lang as Locale);
  if (!r) notFound();
  return <CaseStudy p={r.project} next={r.next} lang={lang as Locale} t={dict[lang as Locale]} />;
}
