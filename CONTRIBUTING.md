# Contributing

Thanks for helping. Bug reports, fixes, new blocks, themes and templates are all welcome.

## Before you open a pull request

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run build
```

- A new block type needs a type and defaults (`src/lib/block-types.ts`), an entry in the block menu (`src/components/builder/AddBlockMenu.tsx`), settings (`src/components/builder/BlockSettings.tsx`) and HTML for every theme (`src/lib/html-generator.ts`). If it holds text or images, teach the publish checks (`src/lib/publish-checklist.ts`) and the project file export (`src/lib/project-file.ts`) about it too.
- The **Moodle paste** export must keep working in Moodle's editor: inline styles only, and no requests to outside servers.
- Projects, snippets and templates are saved in people's browsers. If you change how they are stored, read the old format as well (see `src/lib/local-storage.ts` for a renamed key), so nobody loses their work.
- If a change alters how the builder looks, refresh the README screenshots with `npm run readme:images` (with `npm run dev` running).

## Reporting a security problem

Please do not open a public issue. See [SECURITY.md](SECURITY.md) for how to report it privately.
