import { Home } from "@/components/Home";
import { getHome, getSite } from "@/lib/content";
import { dict, type Locale } from "@/lib/i18n";

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Locale;
  const [home, site] = await Promise.all([getHome(lang), getSite(lang)]);
  return <Home lang={lang} t={dict[lang]} home={home} site={site} />;
}
