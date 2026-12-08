export const locales = ["en", "pt"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

export function isLocale(v: string | undefined): v is Locale {
  return v === "en" || v === "pt";
}

export type Tr = { en?: string | null; pt?: string | null };

/** Pick the text for a language, falling back to the other one. */
export function L(t: Tr | null | undefined, lang: Locale): string {
  if (!t) return "";
  const other = lang === "en" ? "pt" : "en";
  return t[lang] || t[other] || "";
}

/** Interface text that is not content. */
export const dict = {
  en: {
    work: "Work",
    writing: "Writing",
    about: "About",
    contact: "Contact",
    toggleTheme: "Toggle dark mode",
    switchTo: "Ver em português",
    switchLabel: "PT",
    allWork: "← All work",
    allWriting: "← All writing",
    nextProject: "Next project",
    nextArticle: "Next article",
    problem: "Problem",
    built: "What I built",
    role: "My role",
    stack: "Stack",
    outcome: "Outcome",
    experience: "Experience",
    onDesktop: "on desktop",
    screenshot: "screenshot",
    lastUpdated: "Last updated",
    allArticles: "All articles",
    toc: "Contents",
    menu: "Menu",
    closeMenu: "Close menu",
    draft: "Draft",
    onlyIn: "Only in Portuguese",
    readingTime: "{n} min read",
    resume: "Resume",
    email: "Email",
  },
  pt: {
    work: "Trabalhos",
    writing: "Artigos",
    about: "Sobre",
    contact: "Contato",
    toggleTheme: "Alternar modo escuro",
    switchTo: "View in English",
    switchLabel: "EN",
    allWork: "← Todos os trabalhos",
    allWriting: "← Todos os artigos",
    nextProject: "Próximo projeto",
    nextArticle: "Próximo artigo",
    problem: "Problema",
    built: "O que construí",
    role: "Meu papel",
    stack: "Stack",
    outcome: "Resultado",
    experience: "Experiência",
    onDesktop: "no desktop",
    screenshot: "captura de tela",
    lastUpdated: "Atualizado em",
    allArticles: "Todos os artigos",
    toc: "Neste artigo",
    menu: "Menu",
    closeMenu: "Fechar menu",
    draft: "Rascunho",
    onlyIn: "Só em inglês",
    readingTime: "{n} min de leitura",
    resume: "Currículo",
    email: "Email",
  },
};

export type Dict = (typeof dict)["en"];

export function formatDate(iso: string, lang: Locale, style: "short" | "long" = "long") {
  const d = new Date(iso + "T12:00:00Z");
  return new Intl.DateTimeFormat(lang === "pt" ? "pt-BR" : "en-GB", {
    day: "numeric",
    month: style === "short" ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}
