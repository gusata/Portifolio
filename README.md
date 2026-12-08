# Gustavo Sanches Galeazzi — Portfolio

Bilingual (EN/PT) portfolio built with Next.js, plain CSS and [Keystatic](https://keystatic.com) as the editor.

```bash
npm install
npm run dev     # site at http://localhost:3000, editor at /keystatic
npm run build
```

All content (home, about, projects, articles) is edited at `/keystatic` and stored in `content/`.
Setting up the online editor and its Google login: see [docs/EDITOR.md](docs/EDITOR.md).

## Code

- `app/[lang]/`: pages for `/en` and `/pt` (home, `work/[slug]`, `writing`, `writing/[slug]`, `rss.xml`).
- `app/keystatic`, `app/api/keystatic`: the editor.
- `proxy.ts`: sends `/` to `/en` or `/pt` from the saved choice or the browser language.
- `lib/content.ts`: reads and localizes content. `lib/i18n.ts`: interface text.
- `components/Shell.tsx`: header, language and theme switches, footer, cursor preview and animation loop.
- `app/globals.css`: all styles; light and dark tokens at the top.
