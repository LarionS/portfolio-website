import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [
    react(),
    {
      name: "playframe-shared-viewer",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          if (!html.includes("<!-- studio-viewer -->")) return html;
          return html.replace("<!-- studio-viewer -->", () => readFileSync("src/studio/viewer.html", "utf8"));
        },
      },
    },
    {
      name: "template-dev-routes",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          const request = req as typeof req & { url?: string };
          if (request.url?.split("?")[0].match(/^\/(?:templates|guides)(?:\/[^/.]+)?\/?$/))
            request.url = "/templates.html";
          if (request.url?.split("?")[0].match(/^\/privacy\/?$/)) request.url = "/privacy/index.html";
          next();
        });
      },
    },
  ],
  build: {
    target: "es2022",
    assetsInlineLimit: 4096,
    sourcemap: false,
    copyPublicDir: !isSsrBuild,
    rollupOptions: isSsrBuild
      ? undefined
      : {
          input: {
            main: "index.html",
            medical: "medical/index.html",
            medicalHebrew: "medical/he/index.html",
            personal: "portfolio/index.html",
            templates: "templates.html",
            therapists: "therapists/index.html",
            therapistsHebrew: "therapists/he/index.html",
            therapistsAbout: "therapists/about/index.html",
            therapistsAboutHebrew: "therapists/he/about/index.html",
            stillmere: "therapists/stillmere/index.html",
            stillmereHebrew: "therapists/stillmere/he/index.html",
            betweenUs: "therapists/between-us/index.html",
            betweenUsHebrew: "therapists/between-us/he/index.html",
            fieldline: "therapists/fieldline/index.html",
            fieldlineHebrew: "therapists/fieldline/he/index.html",
            stillmereAbout: "therapists/stillmere/about/index.html",
            stillmereAboutHebrew: "therapists/stillmere/he/about/index.html",
            betweenUsAbout: "therapists/between-us/about/index.html",
            betweenUsAboutHebrew: "therapists/between-us/he/about/index.html",
            fieldlineAbout: "therapists/fieldline/about/index.html",
            fieldlineAboutHebrew: "therapists/fieldline/he/about/index.html",
          },
        },
  },
}));
