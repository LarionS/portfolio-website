# Playframe studio

Playframe’s site covers VR games, physical experiences, connected training, mobile products and seven Unreal Engine vehicle templates.

## Run locally

Use Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Run `npm run build:cloudflare && npm test` to check both production bundles, pre-rendered pages, media and navigation. Use `npm run preview` to inspect the built site with HTTP range support for video seeking.

## Site structure

- The studio starts at `index.html` and `src/studio/home.js`. The shared project dialog and film player live in `src/studio/viewer.html`. Vite includes them in both studio and personal pages.
- The interactive Hover the Edge model is defined in `src/studio/deck.js`. WebGL and the software renderer share its geometry. After changing the model, run `node scripts/export-hoverboard.mjs` to update the standalone GLB.
- The storefront and steering guide use React and TypeScript. The build pre-renders the catalog, seven product pages and guide for direct links. Edit `src/templates.json` for product content, demo links and Fab destinations. See [template collection notes](docs/VR_TEMPLATE_COLLECTION.md).
- The personal page is unlinked and excluded from the sitemap. Its robots directive requests that search engines skip it. Anyone with the URL can view it. Only its optimized portrait is included. Keep private references, source footage, original portraits, résumés and audit exports out of the deployed bundles.

## Publish

Pushing to `main` triggers GitHub Pages. The standard build writes `dist`. [Cloudflare deployment notes](docs/CLOUDFLARE_DEPLOYMENT.md) describe the second bundle in `dist-cloudflare` and media hosting.
