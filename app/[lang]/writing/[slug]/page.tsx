import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articleComponents } from "@/components/ArticleComponents";
import { PageFx } from "@/components/PageFx";
import { getPost, getPosts, getSite } from "@/lib/content";
import { dict, formatDate, locales, type Locale } from "@/lib/i18n";
import { compileArticle, makeImageResolver } from "@/lib/mdx";

type Props = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;
export async function generateStaticParams() {
  const out: { lang: string; slug: string }[] = [];
  for (const lang of locales) for (const p of await getPosts(lang)) out.push({ lang, slug: p.slug });
  // Next needs at least one path per segment to build the route.
  return out.length ? out : [{ lang: "en", slug: "_" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const post = await getPost(slug, lang as Locale);
  if (!post) return {};
  const { meta } = post;
  const image = meta.cover || (await getSite(lang as Locale)).shareImage;
  return {
    title: meta.title,
    description: meta.summary,
    openGraph: {
      type: "article",
      title: meta.title,
      description: meta.summary,
      publishedTime: meta.date,
      images: image ? [image] : undefined,
    },
    alternates: {
      canonical: `/${meta.lang}/writing/${slug}`,
      languages: { en: `/en/writing/${slug}`, "pt-BR": `/pt/writing/${slug}` },
    },
  };
}

export default async function Page({ params }: Props) {
  const { lang: l, slug } = await params;
  const lang = l as Locale;
  const post = await getPost(slug, lang);
  if (!post) notFound();
  const { meta, version, images, showToc, next } = post;
  const t = dict[lang];
  const { Content, toc } = await compileArticle(version.body, {
    format: version.format,
    images,
    where: `${slug} (${version.lang})`,
    lang: version.lang,
  });
  const components = articleComponents(lang, makeImageResolver(images));

  return (
    <main className="article-page">
      <PageFx id={`${lang}-${slug}`} />
      <div data-fade="" style={{ marginBottom: 20 }}>
        <Link href={`/${lang}/writing`} className="mono back">
          {t.allWriting}
        </Link>
      </div>
      <article lang={meta.lang === "pt" ? "pt-BR" : "en"}>
        <header data-fade="" className="case-header">
          <span className="mono">
            {formatDate(meta.date, lang)} · {t.readingTime.replace("{n}", String(meta.minutes))}
            {meta.lang !== lang && <> · {t.onlyIn}</>}
            {meta.draft && <> · {t.draft}</>}
          </span>
          <h1 className="case-title article-title">{meta.title}</h1>
          {meta.summary && <p className="case-one">{meta.summary}</p>}
        </header>
        {showToc && toc.length >= 3 && (
          <nav data-fade="" className="toc" aria-label={t.toc}>
            <span className="mono">{t.toc}</span>
            <ol>
              {toc.map((h) => (
                <li key={h.id} className={h.depth === 3 ? "toc-sub" : undefined}>
                  <a href={`#${h.id}`}>{h.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div data-fade="" className="article-body">
          <Content components={components} />
        </div>
      </article>

      {next && (
        <div style={{ marginTop: 96 }}>
          <Link data-fade="" href={`/${lang}/writing/${next.slug}`} className="next next-post">
            <div className="next-text">
              <span className="mono">{t.nextArticle}</span>
              <span className="next-title">{next.title}</span>
              <span className="next-sub">{formatDate(next.date, lang)}</span>
            </div>
          </Link>
        </div>
      )}
    </main>
  );
}
