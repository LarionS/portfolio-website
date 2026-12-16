# Cloudflare Pages deployment

Build with `npm run build:cloudflare && npm test`, using Node.js 22 and
`dist-cloudflare` as the output directory. The ordinary `npm run build` output
in `dist` remains suitable for GitHub Pages and retains the original media.

The Cloudflare preparation step copies the production site, removes GitHub's
`CNAME` file, and checks the entire deployment against the free plan's file count
and 25 MiB individual asset limit. Unexpected oversized files fail the build.

## Original forklift MP4

`public/assets/templates/forklift-trailer.mp4` is an original 35,947,900-byte file.
It is preserved unchanged in the repository and standard build. The Cloudflare
bundle serves its existing URL through a 302 redirect to the immutable public
GitHub copy at commit `f9c9dbd976d2916ba355cdc1d69fca21a0241985`.
The on-page WebM trailer remains a normal local Cloudflare asset.

## Production domain

- Project: `playframe-studio`, in the `larion1@gmail.com` Cloudflare account.
- Canonical URL: https://playframe.studio/
- Cloudflare Pages URL: https://playframe-studio.pages.dev/
- Git source: `LarionS/portfolio-website`, production branch `main`.
- Build command: `npm run build:cloudflare && npm test`.
- Output: `dist-cloudflare`; build environment: `NODE_VERSION=22`.
- The GitHub integration is scoped to this repository only.

The initial migration-branch deployment passed all build checks. HTTPS checks
returned 200 for the home, templates, forklift, guide, privacy, and WebM URLs;
the original MP4 URL redirected to the unchanged 35,947,900-byte download.
Both studio MP4 previews loaded and played in Chrome without media errors.

The legacy website hostname `playframe.qd.je` uses GitHub Pages and deSEC. The
GitHub Pages workflow adds a browser redirect from each HTML page to the same
path, query and fragment at `playframe.studio`. Keep the legacy DNS records and
GitHub Pages deployment active for old website links, media and ImprovMX mail.
