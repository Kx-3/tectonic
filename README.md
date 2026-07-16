# Tectonic

A private, offline-first markdown editor for the browser. Write locally, autosave to your device, and export to PDF or DOCX — without accounts, cloud sync, or sending your text to a server.

## Features

- **Notion-like writing surface** — markdown renders in place as you edit each block
- **Floating format toolbar** — headings, bold/italic, lists, quotes, and code
- **Local autosave** — documents persist in `localStorage` and restore on revisit
- **Multi-document** — create, switch, and delete pages independently
- **Safe rendering** — `markdown-it` → `highlight.js` → `DOMPurify`
- **Export modal** — PDF, DOCX, HTML, or Markdown (libraries load on demand)
- **Themes** — light, dark, and system preference (persisted locally)
- **Keyboard shortcuts**
  - `Cmd/Ctrl + S` — force save
  - `Cmd/Ctrl + N` — new page
  - `Cmd/Ctrl + E` — open export

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router) |
| UI | React 19, TypeScript, Tailwind CSS v4 |
| Lint / format | Biome |
| Markdown | markdown-it |
| Sanitization | DOMPurify |
| Code highlighting | highlight.js |
| PDF export | jspdf (browser) |
| DOCX export | docx |
| Icons | lucide-react |

### Library notes

- **jspdf vs pdfkit** — `pdfkit` is excellent for Node streams but is not suitable for in-browser export. Tectonic keeps `pdfkit` in dependencies for stack parity with the reference ecosystem; **all in-app PDF export uses `jspdf` client-side** so document content never leaves the device.
- **react-icons** is available alongside lucide-react; the UI uses lucide-react for a consistent icon set.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build   # production build
npm run start   # run production server
npm run lint    # biome check
npm run format  # biome format
```

## Project structure

```
src/
  app/                 # Next.js layout, page, global styles
  components/          # Live editor, floating toolbar, export modal
  hooks/               # useDocument, useAutosave, useTheme
  lib/
    blocks.ts          # block split/join + format actions
    markdown.ts        # parse + sanitize + highlight
    storage.ts         # local persistence helpers
    download.ts        # browser download helper
    export/            # PDF / DOCX / HTML (lazy-loaded)
    types.ts
```

## Privacy model

- Editing, preview, autosave, and export all run in the browser
- Persistence uses `localStorage` under `tectonic:*` keys
- No authentication and no backend document API
- Clearing site data will remove local documents

## Accessibility

- Semantic landmarks (`header`, `main`, `footer`, labeled controls)
- Keyboard-reachable toolbar actions with visible focus rings
- Screen-reader labels on icon buttons
- Theme contrast tuned for both light and dark modes

## License

Private / capstone project unless otherwise noted.
