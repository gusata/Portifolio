import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Shell } from "@/components/Shell";
import { site } from "@/lib/site";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-geist-mono" });

export const metadata: Metadata = {
  title: "Gustavo Sanches Galeazzi — Full-Stack Developer (React, Vue, Laravel, Python) · São Paulo, Brazil",
  description:
    "Gustavo Sanches Galeazzi is a full-stack developer in São Paulo, Brazil, building healthcare and telemedicine software, mobile apps and games with TypeScript, React, Vue, Laravel and Python. Open to remote work, including US hours.",
  keywords: [
    "full-stack developer",
    "Brazil",
    "São Paulo",
    "remote",
    "TypeScript",
    "React",
    "Next.js",
    "Vue",
    "Quasar",
    "Laravel",
    "Python",
    "FastAPI",
    "Capacitor",
    "Tauri",
    "Rust",
    "healthcare software",
    "telemedicine",
  ],
  authors: [{ name: site.name }],
  openGraph: {
    type: "profile",
    title: "Gustavo Sanches Galeazzi — Full-Stack Developer",
    description: "Full-stack developer in São Paulo, Brazil. Healthcare software, mobile apps and games. Open to remote work.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAFAFA" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0A" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: "Full-Stack Developer",
  worksFor: { "@type": "Organization", name: "Grupo DirectWeb" },
  address: { "@type": "PostalAddress", addressLocality: "Diadema", addressRegion: "SP", addressCountry: "BR" },
  alumniOf: [
    { "@type": "CollegeOrUniversity", name: "FATEC São Caetano do Sul" },
    { "@type": "EducationalOrganization", name: "ETEC Jorge Street" },
  ],
  knowsLanguage: ["pt-BR", "en", "es"],
  knowsAbout: ["TypeScript", "React", "Next.js", "Vue", "Laravel", "Python", "FastAPI", "OpenCV", "Capacitor", "Tauri", "Rust", "Telemedicine"],
  award: "1st place, 57th Excute",
};

// Runs before paint: applies the saved theme and hides the hero until the intro plays.
const boot = `(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem('theme')}catch(e){}
d.dataset.theme=t==='dark'?'dark':'light';
if(matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('reduce');
if(location.pathname==='/'){d.classList.add('intro');setTimeout(function(){d.classList.remove('intro')},4000)}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className={`${geist.variable} ${geistMono.variable}`}>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
