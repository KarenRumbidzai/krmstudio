// Assembles the site into dist/: each page's <!-- include: name --> is replaced
// with partials/name.html. No dependencies. Run: npm run build
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('./', import.meta.url);
const dist = new URL('dist/', root);

await rm(dist, { recursive: true, force: true });
await mkdir(dist);
await cp(new URL('assets/', root), new URL('assets/', dist), { recursive: true });

const partials = {};
for (const f of await readdir(new URL('partials/', root))) {
  if (f.endsWith('.html')) {
    partials[f.slice(0, -5)] = (await readFile(new URL(`partials/${f}`, root), 'utf8')).trim();
  }
}

const pages = (await readdir(root)).filter(f => f.endsWith('.html'));
for (const page of pages) {
  const source = await readFile(new URL(page, root), 'utf8');
  const html = source.replace(/<!-- include: ([\w-]+) -->/g, (_, name) => {
    if (!(name in partials)) throw new Error(`${page}: partials/${name}.html not found`);
    // Highlight the current page in the main nav.
    return name === 'header'
      ? partials[name].replace(`<a href="${page}"`, `<a href="${page}" aria-current="page"`)
      : partials[name];
  });
  await writeFile(new URL(page, dist), html);
}
console.log(`Built ${pages.length} pages into dist/`);
