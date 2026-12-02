<p align="center">
  <img src="docs/images/banner.png" alt="Noodle, part of Toodls. Blocks in. Clean HTML out. Self-hosted page building with a live preview: Moodle HTML, no backend, runs on Docker or as static files, MIT licence. Moodle gets a Page or Label (page.html)." width="100%">
</p>

<p align="center">
  <a href="https://github.com/jonasster/noodle/actions/workflows/ci.yml"><img src="https://github.com/jonasster/noodle/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-ff5a36" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/output-Moodle%20HTML-2b4bff" alt="Output: Moodle HTML">
  <img src="https://img.shields.io/badge/no-backend-3ddbb0" alt="No backend">
  <img src="https://img.shields.io/badge/self--hosted-Docker%20%7C%20static%20files-ffc93c" alt="Self-hosted with Docker or as static files">
</p>

<p align="center">
  <a href="#quick-start-docker">Quick start</a> ·
  <a href="#themes">Themes</a> ·
  <a href="docs/SELF-HOSTING.md">Self-hosting</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="SECURITY.md">Security</a>
</p>

Noodle is a page builder for Moodle. Teachers and course designers compose a page from ready-made blocks, preview it the way learners will see it, and paste clean HTML into a Moodle **Page**, **Label** or any text area. There is no Moodle plugin to install: Moodle's own editor accepts the HTML.

It is one of the [Toodls](https://toodls.dev), visual authoring tools for Moodle, alongside [Scompose](https://github.com/jonasster/scompose) for short courses. It was built at Aalborg University and is shared under the [MIT license](LICENSE). Noodle runs entirely in the browser: pages, templates and images stay on the author's own machine, and the server only hands out static files.

<p align="center">
  <img src="docs/images/preview.jpg" alt="The builder: the list of blocks on the left and the page previewed in a Moodle-style frame on the right." width="100%">
  <br><sub>The builder: blocks on the left, the page as it will look in Moodle on the right.</sub>
</p>

## What you get

**Pages from blocks.** Hero banner, headings, rich text, callouts, cards, grids and column layouts, images, buttons, tables, timelines, learning objectives, profile cards, quotes, link cards, dividers and APA references. Drag them into order and edit them while the page takes shape.

**Preview and HTML side by side.** Switch between the preview, a split view and the raw HTML. What you copy is what you saw.

**Reusable teaching patterns.** Page templates (lecture overview, assignment, module introduction, weekly plan), saved snippets, presets, colour palettes and variables such as `{{course_name}}` that are filled in at export.

**Checks before publishing.** Missing alt text, placeholder links, empty blocks, skipped heading levels and unresolved variables are flagged before the page reaches Moodle.

**Import what you have.** Single-page HTML, Noodle project files, and Moodle course exports (IMS Common Cartridge `.imscc` or Moodle backup `.mbz`), turned into editable pages.

**Portable output.** Moodle-ready HTML as a fragment or a full document, or a self-contained `.noodle` project file with its images embedded, for handing a page to a colleague.

<p align="center">
  <img src="docs/images/split.jpg" alt="Split view: the page preview beside the HTML it generates." width="100%">
  <br><sub>Split view: the page beside the HTML it generates.</sub>
</p>

## Themes

A theme restyles every block on the page at once, so the same content can take on a different teaching mood.

| Theme | Character |
| --- | --- |
| Signal Serif | Cool editorial grid with cobalt accents |
| Dark Workshop | Terminal or IDE, with teal accents |
| Hard Press | Heavy block shadows, sharp edges |
| Soft System | Friendly UI cards, rounded and soft |
| Blueprint Grid | Technical schematic, precise lines |
| Poster System | Gallery poster layout, warm civic tones |
| Streamline | Dark, sleek, minimal polish |
| Clean Canvas | Warm and minimal |
| Aurora Glass | Luminous violet glass with a restrained glow |

Themes live in `src/lib/themes.ts`, and the HTML for each block is generated in `src/lib/html-generator.ts`.

## Quick start (Docker)

```bash
git clone https://github.com/jonasster/noodle.git
cd noodle
cp .env.example .env          # optional: links and search engine settings
docker compose pull           # the published image (ghcr.io/jonasster/noodle)
docker compose up -d          # or: docker compose up -d --build, to build it from source
```

Open http://localhost:8080. There are no accounts: each author's work is saved in their own browser. See [docs/SELF-HOSTING.md](docs/SELF-HOSTING.md) for HTTPS, updates, and serving the static files without Docker.

## Develop

Requires Node 22+ and npm.

```bash
npm install
npm run dev        # http://localhost:8080
```

```bash
npm run typecheck
npm run lint
npm test
npm run build      # static files in dist/
npm run readme:images  # recaptures the README screenshots (needs npm run dev and Chrome)
```

## Make it yours

| What | Where |
| --- | --- |
| Source code link in the builder's top bar | `SOURCE_URL` (empty hides it) |
| Link behind "Toodls" next to the Noodle name | `HUB_URL` (empty leaves the name unlinked) |
| Keep your copy out of search results | `NOINDEX=true` (an `X-Robots-Tag` header and a closed `robots.txt`) |
| Default colour swatches | `src/lib/default-colors.ts` |
| Themes | `src/lib/themes.ts` |
| Page templates | `src/lib/templates.ts` |

The three settings are read when the container starts and written to `/config.js`, so one image serves every install. Without Docker, edit `public/config.js` before building, or `config.js` in the built files.

## How it fits together

A page is **one project document**: an ordered list of blocks, a theme, an accent colour and variables. The builder edits it, and the same generator turns it into the preview and the exported HTML.

| Path | What |
| --- | --- |
| `src/lib/block-types.ts` | The block types and their defaults |
| `src/lib/html-generator.ts`, `export.ts`, `html-format.ts` | Turning a project into Moodle paste HTML or editable Noodle HTML |
| `src/lib/themes.ts` | The nine themes |
| `src/lib/projects.ts`, `assets.ts`, `storage-adapter.ts` | Saving projects in `localStorage` and images in IndexedDB |
| `src/lib/html-parser.ts`, `course-import.ts`, `project-file.ts` | Importing HTML, Moodle course packages and `.noodle` files |
| `src/lib/publish-checklist.ts`, `variables.ts` | Checks before publishing, and variables |
| `src/pages/Index.tsx` | The builder, the only screen |
| `deploy/nginx/` | The Nginx config and the start script that writes `config.js` |

### What Moodle receives

- **Moodle paste** (the default): HTML with inline styles, so the page needs no stylesheet or plugin in Moodle, and no requests to outside servers.
- **Noodle editable HTML**: the same page plus a `data-noodle-block` attribute on each block and a Google Fonts link, so it can be imported back into Noodle and edited later.

## Contributing

Issues and pull requests are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).
