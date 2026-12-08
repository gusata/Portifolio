# Gustavo Sanches Galeazzi — Portfolio

Personal portfolio built with Next.js (App Router), React and plain CSS.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # static pages for / and /work/[slug]
```

## Where things live

- `lib/site.ts` — name, email and the GitHub / LinkedIn / Resume links.
- `lib/projects.ts` — every project, its case-study text, screenshots and links, plus the stack list.
- `components/Home.tsx` — hero, selected work, all projects and about.
- `components/CaseStudy.tsx` — the `/work/[slug]` page.
- `components/Shell.tsx` — header, theme toggle, footer, cursor preview and the shared animation loop.
- `app/globals.css` — all styles; light and dark tokens at the top.
- `public/assets/` — screenshots and the profile photo.

To add a project, put its screenshots in `public/assets/` and add an entry to `projects` in `lib/projects.ts`.
Set `featured: true` to show it as a large card in Selected work.
