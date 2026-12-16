import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// GitHub Pages serves the old hostname. Its static HTML can redirect visitors
// while keeping old asset URLs available and leaving the Cloudflare build alone.
const redirect = `<script id="legacy-site-redirect">
  if (location.hostname === "playframe.qd.je") {
    location.replace("https://playframe.studio" + location.pathname + location.search + location.hash);
  }
</script>`;

const pages = (await readdir("dist", { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith(".html"));

for (const page of pages) {
  const path = join(page.parentPath, page.name);
  const html = await readFile(path, "utf8");
  if (html.includes(redirect)) continue;
  const updated = html.replace(/<head\b[^>]*>/i, (head) => `${head}\n${redirect}`);
  if (updated === html) throw new Error(`Missing HTML head in ${path}`);
  await writeFile(path, updated);
}

console.log(`Prepared ${pages.length} legacy Playframe pages for browser redirects.`);
