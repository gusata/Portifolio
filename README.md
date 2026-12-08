# Gustavo Sanches Galeazzi — Portfolio

> A personal portfolio built as an exhibition with two worlds: **Developer** and **Photographer**. Swiss-minimalist layout, editorial typography and cinematic motion.

**Live:** [gusata.dev.br](https://gusata.dev.br) (also deployed at [portifolio-orpin-seven.vercel.app](https://portifolio-orpin-seven.vercel.app))

The site opens on a split "choose your world" screen. The pointer pulls an elastic boundary between the two territories, and entering a world plays a cover/reveal transition. Each world keeps its own scroll position and the URL reflects it (`/?world=developer`, `/?world=photographer`).

## Features

- **Two worlds, one site**
  - *Developer:* an editorial project index (a restrained four-column table) with a full-screen case-study overlay per project, an about section with scroll-scrubbed text, and a contact section.
  - *Photographer:* a responsive photo grid that preserves original aspect ratios, loads progressively while scrolling and opens a full-screen viewer.
- **Zero-code photo management.** Drop images into `public/photos/portfolio/`; the server reads their dimensions (with `sharp`), builds the catalog and turns the filename into the title and alt text. Numeric prefixes control ordering, sub-folders become collections, and if the folder is empty the layout falls back to demo photos. See [`COMO-ADICIONAR.md`](public/photos/portfolio/COMO-ADICIONAR.md) (Portuguese).
- **Bilingual:** Portuguese and English with a language switch (the choice is remembered in `localStorage`; Portuguese is the default).
- **Motion with accessibility in mind:** Framer Motion spring and masked-text animations, scroll-driven effects, visible focus states, a skip-intro button and a reduced-motion mode that skips the intro and curtain.
- **Self-hosted fonts** (Archivo, JetBrains Mono, Newsreader — OFL licensed) and a design-system folder documenting the visual decisions in [`design-system/duality/`](design-system/duality/MASTER.md).

> **Note:** the photos currently shipped in `public/photos/portfolio/` are temporary Unsplash demo images, not my own work (sources and licenses in [`public/photos/demo/SOURCES.md`](public/photos/demo/SOURCES.md)). They are replaced automatically as soon as real photos are added.

## Featured projects (Developer world)

Project data lives in [`content/duality.ts`](content/duality.ts): **LEIA** (AI-powered code documentation), **Formazzi** (corporate training platform) and **Blitz** (AI-assisted document OCR workflow). Each entry carries bilingual copy, its stack and a short flow diagram.

## Tech stack

| Area | Technology |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 plus hand-written CSS per area (typography, motion, photo grid) |
| Motion | Framer Motion 12 |
| Images | `next/image`, `sharp` (server-side metadata) |
| Tooling | ESLint 9 |
| Hosting | Vercel |

## Architecture highlights

- **Filesystem-driven gallery** (`lib/photography.ts`): scans `public/photos/portfolio` recursively, ignores hidden files, sorts with a numeric-aware collator and reads EXIF orientation so rotated images keep correct proportions.
- **Typed content layer** (`content/duality.ts`) with PT/EN fields per project and photo; copy for the UI lives in `components/duality/locale.ts` and `components/LanguageProvider.tsx` (a `useSyncExternalStore`-based language store).
- **World state machine** (`components/duality/Experience.tsx`): `select → developer | photographer`, with history integration (`pushState`/`popstate`), per-world scroll restoration and a body scroll lock for overlays (`lib/body-scroll-lock.ts`).

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint
npm run build
```

## Tests

There is no automated test suite yet; the project is checked with ESLint and manual visual QA.

## License

No license has been chosen yet; all rights reserved by default. Font licenses are in [`public/fonts/`](public/fonts/).
