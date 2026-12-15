import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const { baseUrl } = JSON.parse(await readFile('data/site.json', 'utf8'));
const production = 'https://oasis-geci.vercel.app/';

// Keep the GitHub Pages sources intact and publish only the static site.
await mkdir('public', { recursive: true });
for (const file of ['index.html', '404.html', 'robots.txt', 'sitemap.xml']) {
  const source = await readFile(file, 'utf8');
  const output = source
    .replaceAll(baseUrl, production)
    .replace('<base href="/oasisGeci/">', '<base href="/">');
  await writeFile(`public/${file}`, output);
}

for (const asset of [
  'favicon.ico', 'favicon.svg', 'apple-touch-icon.png',
  'css/styles.css', 'css/fonts.css', 'js/main.js',
  'video/hero-optimized.mp4', 'fonts', 'images',
]) {
  await cp(asset, `public/${asset}`, { recursive: true });
}
