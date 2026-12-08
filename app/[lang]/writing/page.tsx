import type { Metadata } from "next";
import { PostRows } from "@/components/Home";
import { PageFx } from "@/components/PageFx";
import { getHome, getPosts } from "@/lib/content";
import { dict, type Locale } from "@/lib/i18n";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lang = (await params).lang as Locale;
  const home = await getHome(lang);
  return {
    title: home.writingTitle,
    alternates: { canonical: `/${lang}/writing`, languages: { en: "/en/writing", "pt-BR": "/pt/writing" } },
  };
}

export default async function Page({ params }: Props) {
  const lang = (await params).lang as Locale;
  const t = dict[lang];
  const [home, posts] = await Promise.all([getHome(lang), getPosts(lang)]);
  return (
    <main className="writing-page">
      <PageFx id={`writing-${lang}`} />
      <div data-fade="" className="section-head" style={{ margin: "0 0 28px" }}>
        <h1 className="h2">{home.writingTitle}</h1>
        <a href={`/${lang}/rss.xml`} className="mono back">
          RSS
        </a>
      </div>
      <div data-fade="">
        <PostRows posts={posts} lang={lang} t={t} />
      </div>
    </main>
  );
}
