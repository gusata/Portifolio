import { collection, config, fields, singleton } from "@keystatic/core";

/* ---------- helpers ---------- */

/** A text field with an English and a Portuguese version side by side. */
const tr = (label: string, multiline = false, description?: string) =>
  fields.object(
    {
      en: fields.text({ label: "English", multiline }),
      pt: fields.text({ label: "Português", multiline }),
    },
    { label, description, layout: [6, 6] },
  );

const img = (label: string, directory: string, description?: string) =>
  fields.image({ label, description, directory: `public/assets/${directory}`, publicPath: `/assets/${directory}/` });

const phoneShot = (directory: string) =>
  fields.object(
    {
      image: img("Print", directory),
      dark: fields.checkbox({ label: "Tela escura", description: "Barra de status preta em vez de clara." }),
    },
    { label: "Print de celular" },
  );

const articleBody = (label: string) =>
  fields.object(
    {
      title: fields.text({
        label: "Título",
        description: "Vazio: usa o title do frontmatter do arquivo, se houver.",
      }),
      summary: fields.text({
        label: "Resumo",
        multiline: true,
        description: "Aparece na lista e no Google. Vazio: usa o summary do frontmatter.",
      }),
      file: fields.file({
        label: "Arquivo (.md ou .mdx)",
        description: "Opcional. Se tiver arquivo, ele substitui o texto abaixo nesta língua.",
        directory: "content/writing-files",
        publicPath: "/writing-files/",
      }),
      body: fields.mdx({
        label: "Texto",
        options: {
          image: { directory: "public/assets/writing", publicPath: "/assets/writing/" },
        },
      }),
    },
    {
      label,
      description: "Para não ter esta versão, deixe título e arquivo vazios.",
    },
  );

const sectionOptions = [
  { label: "Selected work (cards grandes)", value: "work" },
  { label: "Writing (artigos)", value: "writing" },
  { label: "All projects (lista)", value: "index" },
  { label: "About", value: "about" },
] as const;

/* ---------- config ---------- */

// Local files while developing. In production the editor commits to GitHub, once the
// GitHub App exists (its public slug is set). NEXT_PUBLIC_KEYSTATIC_STORAGE=github forces
// GitHub mode locally, which is how the GitHub App gets created the first time.
const useGithub =
  process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE === "github" ||
  (process.env.NODE_ENV === "production" && !!process.env.NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG);

export default config({
  storage: useGithub ? { kind: "github", repo: { owner: "gusata", name: "Portifolio" } } : { kind: "local" },

  ui: {
    brand: { name: "Portfólio" },
    navigation: {
      Página: ["home", "site"],
      Conteúdo: ["projects", "posts"],
    },
  },

  singletons: {
    home: singleton({
      label: "Home",
      path: "content/home",
      format: { data: "yaml" },
      schema: {
        sections: fields.array(fields.select({ label: "Seção", options: [...sectionOptions], defaultValue: "work" }), {
          label: "Seções da página",
          description: "Arraste para mudar a ordem. Remova uma seção para escondê-la.",
          itemLabel: (p) => sectionOptions.find((o) => o.value === p.value)?.label ?? p.value,
        }),
        available: fields.checkbox({ label: "Mostrar selo “Available for work”", defaultValue: true }),
        availableText: tr("Texto do selo"),
        lede: tr("Frase de apresentação", true),
        collagePhones: fields.array(phoneShot("home"), {
          label: "Colagem: celulares",
          description: "Até 3 prints, da esquerda para a direita.",
          validation: { length: { max: 3 } },
          itemLabel: (p) => p.fields.image.value?.filename ?? "Print",
        }),
        collageShots: fields.array(img("Imagem", "home"), {
          label: "Colagem: imagens de baixo",
          description: "Até 2 screenshots largos. Somem em telas estreitas.",
          validation: { length: { max: 2 } },
        }),
        workTitle: tr("Título de Selected work"),
        workRange: fields.text({ label: "Texto ao lado (ex: 2023 — 2026)" }),
        selectedWork: fields.array(fields.relationship({ label: "Projeto", collection: "projects" }), {
          label: "Projetos em destaque",
          description: "Os cards grandes, na ordem desta lista.",
          itemLabel: (p) => p.value ?? "Escolha um projeto",
        }),
        writingTitle: tr("Título de Writing"),
        writingCount: fields.integer({ label: "Quantos artigos mostrar na home", defaultValue: 5 }),
        indexTitle: tr("Título de All projects"),
        indexMode: fields.select({
          label: "Lista All projects",
          options: [
            { label: "Manual (a lista abaixo)", value: "manual" },
            { label: "Automática (todos, do mais novo ao mais antigo)", value: "auto" },
          ],
          defaultValue: "manual",
        }),
        indexList: fields.array(fields.relationship({ label: "Projeto", collection: "projects" }), {
          label: "Projetos da lista (modo manual)",
          description: "Arraste para ordenar. Também define o “Next project” dos case studies.",
          itemLabel: (p) => p.value ?? "Escolha um projeto",
        }),
      },
    }),

    site: singleton({
      label: "Site e Sobre",
      path: "content/site",
      format: { data: "yaml" },
      schema: {
        name: fields.text({ label: "Nome completo" }),
        shortName: fields.text({ label: "Nome curto (menu)" }),
        email: fields.text({ label: "Email" }),
        github: fields.url({ label: "GitHub" }),
        linkedin: fields.url({ label: "LinkedIn" }),
        resumeFile: fields.file({
          label: "Currículo (PDF)",
          directory: "public/files",
          publicPath: "/files/",
        }),
        resumeUrl: fields.url({ label: "…ou link do currículo", description: "Usado se não houver PDF." }),
        seoTitle: tr("Título no Google"),
        seoDescription: tr("Descrição no Google", true),
        shareImage: img(
          "Imagem de preview (LinkedIn, WhatsApp…)",
          "site",
          "Aparece quando alguém cola o link do site. Ideal: 1200×630 px. Projetos e artigos sem imagem própria também usam esta.",
        ),
        photo: img("Foto", "site"),
        aboutIntro: tr("Sobre: primeiro parágrafo", true),
        aboutMore: tr("Sobre: segundo parágrafo", true),
        jobs: fields.array(
          fields.object({
            title: tr("Cargo"),
            org: fields.text({ label: "Empresa" }),
            period: tr("Período", false, "Ex: 2024 — Present / 2024 — Atual"),
            items: fields.array(tr("Item", true), {
              label: "O que fiz",
              itemLabel: (p) => p.fields.en.value || p.fields.pt.value,
            }),
          }),
          { label: "Experiência", itemLabel: (p) => `${p.fields.title.fields.en.value} — ${p.fields.org.value}` },
        ),
        facts: fields.array(fields.object({ k: tr("Rótulo"), v: tr("Texto", true) }), {
          label: "Formação, prêmios, idiomas…",
          itemLabel: (p) => p.fields.k.fields.en.value,
        }),
        stack: fields.array(fields.object({ k: tr("Grupo"), v: fields.text({ label: "Ferramentas" }) }), {
          label: "Stack",
          itemLabel: (p) => p.fields.k.fields.en.value,
        }),
        contactTitle: tr("Título do rodapé"),
      },
    }),
  },

  collections: {
    projects: collection({
      label: "Projetos",
      path: "content/projects/*",
      slugField: "title",
      format: { data: "yaml" },
      columns: ["title", "year"],
      schema: {
        title: fields.slug({ name: { label: "Nome" }, slug: { label: "URL", description: "Usado em /work/…" } }),
        draft: fields.checkbox({ label: "Rascunho", description: "Rascunhos não aparecem no site." }),
        year: fields.text({ label: "Ano" }),
        category: tr("Categoria", false, "Ex: Mobile game / Jogo mobile"),
        summary: tr("Resumo em uma frase", true),
        tags: fields.array(fields.text({ label: "Tag" }), { label: "Tags", itemLabel: (p) => p.value }),
        stack: fields.array(fields.text({ label: "Tecnologia" }), { label: "Stack", itemLabel: (p) => p.value }),
        cover: fields.conditional(
          fields.select({
            label: "Tipo de capa",
            options: [
              { label: "Celulares", value: "phones" },
              { label: "Screenshot", value: "image" },
            ],
            defaultValue: "phones",
          }),
          {
            phones: fields.object({
              shots: fields.array(phoneShot("projects"), {
                label: "Prints",
                description: "1 a 3 telas. Com mais de uma, aparecem também em galeria no case study.",
                validation: { length: { min: 1, max: 3 } },
                itemLabel: (p) => p.fields.image.value?.filename ?? "Print",
              }),
              backdrop: img("Fundo desfocado (opcional)", "projects", "Normalmente o mesmo print, para jogos de tela escura."),
            }),
            image: fields.object({ image: img("Screenshot", "projects") }),
          },
        ),
        web: fields.array(img("Screenshot", "projects"), { label: "Screenshots de desktop" }),
        problem: tr("Problema", true),
        built: tr("O que construí", true),
        role: tr("Meu papel", true),
        outcome: fields.array(tr("Resultado", true), {
          label: "Resultados",
          itemLabel: (p) => p.fields.en.value || p.fields.pt.value,
        }),
        links: fields.array(
          fields.object({ label: fields.text({ label: "Nome" }), href: fields.url({ label: "URL" }) }),
          { label: "Links", itemLabel: (p) => p.fields.label.value },
        ),
      },
    }),

    posts: collection({
      label: "Artigos",
      path: "content/writing/*/",
      slugField: "slug",
      format: { data: "yaml" },
      columns: ["slug", "date"],
      entryLayout: "content",
      schema: {
        slug: fields.slug({
          name: { label: "Nome interno", description: "Só para você e para a URL." },
          slug: { label: "URL", description: "Usado em /writing/…" },
        }),
        date: fields.date({
          label: "Data",
          defaultValue: { kind: "today" },
          description: "Vazio: usa a date do frontmatter do arquivo.",
        }),
        draft: fields.checkbox({ label: "Rascunho", description: "Rascunhos não aparecem no site." }),
        toc: fields.checkbox({
          label: "Mostrar índice",
          description: "Lista os subtítulos no topo, quando o artigo tem 3 ou mais.",
          defaultValue: true,
        }),
        cover: img("Capa (opcional)", "writing", "Usada ao compartilhar no LinkedIn. Vazio: usa a cover do frontmatter."),
        images: fields.array(
          fields.object({
            name: fields.text({
              label: "Nome usado no arquivo",
              description: "Exatamente como aparece no .md, ex: foto.png (pastas são ignoradas).",
              validation: { length: { min: 1 } },
            }),
            image: img("Imagem", "writing"),
          }),
          {
            label: "Imagens do artigo",
            description: "Para arquivos enviados: suba aqui as imagens que o .md/.mdx usa, com o mesmo nome.",
            slugField: "name",
            itemLabel: (p) => p.fields.name.value || "Imagem",
          },
        ),
        en: articleBody("English"),
        pt: articleBody("Português"),
      },
    }),
  },
});
