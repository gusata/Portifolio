import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { Shell } from "@/components/Shell";
import { getProjects, getSite } from "@/lib/content";
import { dict, formatDate, isLocale, locales } from "@/lib/i18n";
import { siteUrl } from "@/lib/url";
import "../globals.css";

const geist = Geist({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-geist-mono" });

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const site = await getSite(lang);
  return {
    metadataBase: new URL(siteUrl),
    title: { default: site.seoTitle, template: `%s — ${site.name}` },
    description: site.seoDescription,
    authors: [{ name: site.name }],
    openGraph: {
      type: "profile",
      siteName: site.name,
      title: site.seoTitle,
      description: site.seoDescription,
      locale: lang === "pt" ? "pt_BR" : "en_US",
      images: site.shareImage ? [site.shareImage] : undefined,
    },
    twitter: { card: "summary_large_image" },
    alternates: {
      canonical: `/${lang}`,
      languages: { en: "/en", "pt-BR": "/pt", "x-default": "/en" },
      types: { "application/rss+xml": `/${lang}/rss.xml` },
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
  ],
};

// Runs before paint: applies the saved theme and hides the hero until the intro plays.
// First visit (or ?loader in the URL) also gets the 3D loader. The timeout is a safety net.
const boot = `(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem('theme')}catch(e){}
d.dataset.theme=t==='dark'?'dark':'light';
if(matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('reduce');
var p=location.pathname.replace(/[/]+$/,'');if(p==='/en'||p==='/pt'){d.classList.add('intro');
var seen=null;try{seen=localStorage.getItem('gsg-loader-seen')}catch(e){}
var l=!d.classList.contains('reduce')&&(!seen||/[?&]loader(=|&|$)/.test(location.search));if(l)d.classList.add('loader3d');
setTimeout(function(){d.classList.remove('intro','loader3d')},l?9000:5000)}})()`;

export default async function LangLayout({ children, params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const [site, projects] = await Promise.all([getSite(lang), getProjects(lang)]);
  const t = dict[lang];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    url: siteUrl,
    jobTitle: lang === "pt" ? "Desenvolvedor Full-Stack" : "Full-Stack Developer",
    email: `mailto:${site.email}`,
    sameAs: [site.github, site.linkedin].filter(Boolean),
    address: { "@type": "PostalAddress", addressLocality: "Diadema", addressRegion: "SP", addressCountry: "BR" },
    knowsLanguage: ["pt-BR", "en", "es"],
  };

  return (
    <html lang={lang === "pt" ? "pt-BR" : "en"} data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className={`${geist.variable} ${geistMono.variable}`}>
        <Shell
          lang={lang}
          t={t}
          site={{
            name: site.name,
            shortName: site.shortName,
            email: site.email,
            github: site.github,
            linkedin: site.linkedin,
            resume: site.resume,
            contactTitle: site.contactTitle,
          }}
          thumbs={projects.map((p) => ({ slug: p.slug, thumb: p.thumb, phone: p.phones[0] ?? null }))}
          lastUpdated={formatDate(new Date().toISOString().slice(0, 10), lang)}
        >
          {children}
        </Shell>
      </body>
    </html>
  );
}
